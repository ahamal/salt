// The people of the city: who is where, how each kind takes a fright, the staff of places,
// officers on the beat, and the ambulance and fire engine. See docs/archive/CITY_LIFE.md parts 1 and 4.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { newPed } from '../src/sim/ai/spawn';
import { scarePeds } from '../src/sim/ai/people';
import { defaultCfg, Char, KIND_COP, KIND_PED, PK_WATER } from '../src/sim/defs';
import { CAR_AMBULANCE, CAR_FIRE } from '../src/sim/data/vehicles';
import { PEOPLE, ROLE } from '../src/sim/data/people';
let fails = 0;
const f = (n: number) => n.toFixed(2);
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const mapId = process.argv[2] ?? 'miami';
const bytes = (() => { const r = RECIPES.find(x => x.id === mapId)!; return encodeMap(r.title, r.build()); })();
const mk = (o: Partial<ReturnType<typeof defaultCfg>> = {}) => new Sim(decodeMap(bytes), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, fragLimit: 99, ...o });
const run = (sim: Sim, secs: number, each?: () => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { each?.(); sim.step(); sim.events.length = 0; } };
const G = 3;
/** Clear the street of everybody but the player, and put the player at a spot. */
const stage = (sim: Sim, x: number, y: number) => {
  for (const o of sim.chars) if (o.kind !== 0) sim.removeChar(o);
  for (const car of sim.cars) sim.removeCar(car);
  const c = sim.humanChar()!; c.x = c.px = x; c.y = c.py = y; c.z = c.pz = G; c.invulnT = 0;
  return c;
};
/** Come up to within a couple of streets of a spot, on dry land, as a player would: a place's people are set out before it is in sight. */
const approach = (sim: Sim, x: number, y: number) => {
  const c = sim.humanChar()!;
  for (const [dx, dy] of [[-24, 0], [24, 0], [0, -24], [0, 24], [-17, -17], [17, 17], [-17, 17], [17, -17]]) {
    const ax = x + dx, ay = y + dy;
    if (!sim.world.inb(Math.floor(ax), Math.floor(ay)) || Math.abs(sim.world.surface(ax, ay, G + 0.6) - G) > 0.05 || !sim.canStand(ax, ay, G) || sim.world.matAt(ax, ay, G) === 5 /* water */) continue;
    c.x = c.px = ax; c.y = c.py = ay; c.z = c.pz = G; c.invulnT = 1e9;
    break;
  }
  run(sim, 2.2);
  return sim.humanChar()!;
};
const roleOf = (c: Char) => (c.ai && c.ai.role != null ? c.ai.role : -1);

// ---- who is on the street, by district
{
  // stand in the middle of a district for a while and count who is put on its streets
  const tally = (name: string | null, secs: number) => {
    const sim = mk(); const c = sim.humanChar()!; c.invulnT = 1e9;
    const zn = name ? sim.world.zones.find(z => z.type === 'district' && z.name === name)! : null;
    if (zn) {
      const mx = (zn.x0 + zn.x1) / 2, my = (zn.y0 + zn.y1) / 2; let bd = 1e9;
      for (const i of sim.map.paveCells) { const x = (i % sim.world.w) + 0.5, y = Math.floor(i / sim.world.w) + 0.5, d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; c.x = c.px = x; c.y = c.py = y; } }
      c.z = c.pz = G;
      for (const o of sim.chars) if (o.kind === KIND_PED) sim.removeChar(o);
    }
    const n: Record<number, number> = {}; const ids = new Set<number>(); let pairs = 0, all = 0;
    for (let i = 0; i < 60 * secs; i++) {
      sim.step(); sim.events.length = 0;
      // (keep them coming: the ones counted are taken off the street)
      // (only those standing in the district itself: people are put down all round the player, and some of them are next door)
      if (i % 20 === 0) for (const o of sim.chars) if (o.kind === KIND_PED && !ids.has(o.id) && roleOf(o) >= 0 && !o.ai.staff && (!zn || (o.x >= zn.x0 && o.x <= zn.x1 + 1 && o.y >= zn.y0 && o.y <= zn.y1 + 1))) { ids.add(o.id); n[roleOf(o)] = (n[roleOf(o)] ?? 0) + 1; all++; if (o.ai.follow != null) pairs++; }
      if (i % 120 === 119) for (const o of sim.chars) if (o.kind === KIND_PED && !o.ai.staff) sim.removeChar(o);
    }
    return { n, all, pairs, share: (r: number) => (n[r] ?? 0) / Math.max(1, all) };
  };
  if (mapId === 'miami') {
    const dt = tally('Downtown', 60), sb = tally('South Beach', 60), port = tally('Wynwood', 60), lh = tally('Little Havana', 60);
    const seen = new Set<number>(); let pairs = 0, all = 0;
    for (const t of [dt, sb, port, lh]) { for (const k in t.n) seen.add(+k); pairs += t.pairs; all += t.all; }
    check('many kinds of people walk the streets', seen.size >= 13, `${seen.size} kinds among ${all} people: ${[...seen].sort((a, b) => a - b).map(r => PEOPLE[r].name).join(', ')}`);
    check('office workers downtown, dock workers where the work is, tourists on the Beach, old-timers in Little Havana',
      dt.share(ROLE.office) > 0.25 && dt.share(ROLE.office) > 2 * port.share(ROLE.office) && port.share(ROLE.docker) > 0.1 && port.share(ROLE.docker) > 3 * dt.share(ROLE.docker) && sb.share(ROLE.tourist) > 0.2 && sb.share(ROLE.tourist) > 2 * lh.share(ROLE.tourist) && lh.share(ROLE.old) > 0.1,
      `office: Downtown ${f(dt.share(ROLE.office))}, Wynwood ${f(port.share(ROLE.office))}; dock workers in Wynwood ${f(port.share(ROLE.docker))}; tourists: South Beach ${f(sb.share(ROLE.tourist))}, Little Havana ${f(lh.share(ROLE.tourist))}; old-timers in Little Havana ${f(lh.share(ROLE.old))}`);
    check('some go about in twos', pairs > 6, `${pairs} people walking at somebody's shoulder`);
  } else {
    const t = tally(null, 60);
    check('many kinds of people walk the streets', Object.keys(t.n).length >= 6, `${Object.keys(t.n).length} kinds among ${t.all} people: ${Object.keys(t.n).map(r => PEOPLE[+r].name).join(', ')}`);
  }
}

// ---- how each kind takes a shot fired near them
{
  const sim = mk({ copCap: 3 });
  const X = 37.5, Y = 44.5;
  const me = stage(sim, X, Y); const p = sim.players[sim.human];
  const put = (role: number, dx: number, dy: number) => { const c = newPed(sim, X + dx, Y + dy, role); c.ai.tx = c.x; c.ai.ty = c.y; return c; };
  const local = put(ROLE.local, 5, 0), old = put(ROLE.old, 0, 5), tourist = put(ROLE.tourist, -5, 0.5), clerk = put(ROLE.office, 4, 4), medic = put(ROLE.medic, -4, 4);
  const at = (c: Char) => Math.hypot(c.x - X, c.y - Y);
  const d0 = [local, old, tourist, clerk].map(at), o0 = { x: old.x, y: old.y };
  const h0 = p.heat;
  scarePeds(sim, X, Y, 9, p.idx);
  const h1 = p.heat;
  const modes = [local, old, tourist, clerk, medic].map(c => c.ai.mode);
  run(sim, 2.5);
  check('a local runs from a shot', local.ai.mode === 'flee' && at(local) > d0[0] + 2, `${f(d0[0])} away, then ${f(at(local))}`);
  check('an old-timer gets down where they are', modes[1] === 'cower' && Math.hypot(old.x - o0.x, old.y - o0.y) < 0.3, `mode ${modes[1]}, moved ${f(Math.hypot(old.x - o0.x, old.y - o0.y))}`);
  check('a tourist backs off a little and watches', modes[2] === 'gawk' && at(tourist) >= d0[2] && at(tourist) < 9 && Math.abs(Math.atan2(Y - tourist.y, X - tourist.x) - tourist.h) < 0.5, `${f(d0[2])} away, then ${f(at(tourist))}, facing it`);
  check('an office worker runs and reports it', modes[3] === 'flee' && h1 > h0, `heat ${f(h0)} to ${f(h1)}`);
  check('a doctor ducks, then is back on their feet', modes[4] === 'cower' && medic.ai.mode !== 'cower', `then ${medic.ai.mode}`);
  run(sim, 8);
  check('when it is quiet they go back to what they were doing', [local, old, tourist, clerk].every(c => c.dead || c.ai.mode === 'walk'), [local, old, tourist, clerk].map(c => c.ai.mode).join(' '));
}
// ---- the armed ones
{
  const sim = mk();
  const X = 37.5, Y = 44.5;
  const me = stage(sim, X, Y); const p = sim.players[sim.human];
  const tough = newPed(sim, X + 4.5, Y, ROLE.tough); tough.ai.tx = tough.x; tough.ai.ty = tough.y;
  run(sim, 1);
  check('a tough minds his own business', tough.ai.mode === 'walk' && me.hp === 100);
  scarePeds(sim, X, Y, 9, p.idx);
  // (his aim wanders a little: at four paces most shots miss, so give him long enough to land one)
  let shots = 0, hit = false;
  run(sim, 10, () => { if (me.hp < 100) hit = true; me.hp = 100; for (const e of sim.events) if (e.t === 'shot') shots++; });
  let fired = 0; { const s2 = mk(); const m2 = stage(s2, X, Y); const t2 = newPed(s2, X + 4.5, Y, ROLE.tough); t2.ai.tx = t2.x; t2.ai.ty = t2.y; scarePeds(s2, X, Y, 9, 0); for (let i = 0; i < 300; i++) { s2.step(); for (const e of s2.events) if (e.t === 'shot') fired++; s2.events.length = 0; m2.hp = 100; } }
  check('but shoots back at whoever fires near him', tough.ai.mode === 'fight' && fired > 3 && hit, `${fired} shots in five seconds; ${hit ? 'you were hit' : 'none hit you'} in ten`);
  // out of sight and out of range, he gives it up
  me.x = me.px = X + 40; me.y = me.py = Y;
  run(sim, 1);
  check('and gives it up once you are gone', tough.dead || tough.ai.mode !== 'fight', tough.ai.mode);
  // a guard at the bank holds his post
  const bank = sim.places('bank')[0];
  if (bank) {
    const gx = bank.params!.gx as number, gy = bank.params!.gy as number;
    const sim = mk(); const p = sim.players[sim.human];
    const c = approach(sim, gx, gy);
    const guards = sim.chars.filter(o => !o.dead && roleOf(o) === ROLE.guard && Math.hypot(o.x - gx, o.y - gy) < 4);
    check('a guard stands at the bank', guards.length === 1, `${guards.length} within four blocks of its door`);
    if (guards.length) {
      const g = guards[0]; const gp = { x: g.x, y: g.y };
      // stand a few paces off on the level, in plain sight of him (trying round him: a planter may be in the line of fire)
      c.invulnT = 0;
      let hit = false;
      for (let k = 0; k < 24 && !hit; k++) {
        const an = k * Math.PI / 12, x = g.x + Math.cos(an) * 4.2, y = g.y + Math.sin(an) * 4.2;
        if (Math.abs(sim.world.surface(x, y, G + 0.6) - G) > 0.05 || !sim.canStand(x, y, G) || !sim.world.los(g.x, g.y, G, x, y, G)) continue;
        c.x = c.px = x; c.y = c.py = y; c.z = c.pz = G; c.vx = c.vy = 0;
        sim.hurt(g, 1, p.idx, 'shot'); g.hp = 80;
        run(sim, 2.5, () => { if (c.hp < 100) hit = true; c.hp = 100; });
      }
      check('hurt, he shoots back without leaving his post', g.ai.mode === 'fight' && hit && Math.hypot(g.x - gp.x, g.y - gp.y) < 3, `mode ${g.ai.mode}, hit ${hit}, dead ${g.dead}, moved ${f(Math.hypot(g.x - gp.x, g.y - gp.y))}, you ${f(c.x)},${f(c.y)},${f(c.z)} he ${f(g.x)},${f(g.y)}`);
    }
  }
}
// ---- the people who belong to places
if (mapId === 'miami') {
  const sim = mk({ copCap: 3 });
  const near = (kind: string, role: number, r = 5, pt: 'r' | 'p' | 'g' | 'c' = 'r') => {
    const zn = sim.places(kind)[0]; if (!zn) return { n: -1, list: [] as Char[] };
    const P = zn.params!;
    const x = pt === 'c' ? (zn.x0 + zn.x1 + 1) / 2 : (P[pt + 'x'] as number), y = pt === 'c' ? (zn.y0 + zn.y1 + 1) / 2 : (P[pt + 'y'] as number);
    // come up to within a couple of streets, as a player would: they are set out before the place is in sight
    approach(sim, x, y);
    const list = sim.chars.filter(o => !o.dead && roleOf(o) === role && (pt === 'c' ? o.x >= zn.x0 && o.x <= zn.x1 + 1 && o.y >= zn.y0 && o.y <= zn.y1 + 1 : Math.hypot(o.x - x, o.y - y) < r));
    return { n: list.length, list };
  };
  const b = near('police', ROLE.beat, 10);
  check('officers walk a beat by the police station', b.n === 2 && b.list.every(o => o.kind === KIND_COP), `${b.n} there`);
  check('doctors at the hospital door', near('hospital', ROLE.medic).n === 2);
  check('a firefighter at the fire station', near('fire', ROLE.fire).n === 1);
  check('students outside the school and the university', near('school', ROLE.student, 5, 'p').n >= 3 && near('university', ROLE.student, 5, 'p').n >= 4);
  { const a = near('bodyshop', ROLE.mechanic, 5, 'p').n, b2 = near('site', ROLE.builder, 5, 'p').n, c2 = near('church', ROLE.priest, 5, 'p').n;
    check('a mechanic at the body shop, builders on the site, a priest at the church', a >= 1 && b2 === 2 && c2 === 1, `${a}, ${b2}, ${c2}`); }
  const sand = near('beach', ROLE.beach, 0, 'c');
  check('people on the sand at South Beach, sitting on towels, and a lifeguard', sand.n >= 6 && sand.list.every(o => o.ai.sit) && sand.list.filter(o => o.ai.towel > 0).length >= 6 && sim.chars.some(o => !o.dead && roleOf(o) === ROLE.lifeguard), `${sand.n} sunbathers, ${sand.list.filter(o => o.ai.sit).length} sitting, ${sand.list.filter(o => o.ai.towel > 0).length} on towels, lifeguards ${sim.chars.filter(o => !o.dead && roleOf(o) === ROLE.lifeguard).length}`);
  const dom = near('tables', ROLE.old, 0, 'c');
  check('old-timers sit in Domino Park', dom.n >= 3 && dom.list.every(o => o.ai.sit), `${dom.n} of them`);
  // they stay where they belong
  const p0 = dom.list.map(o => ({ x: o.x, y: o.y }));
  run(sim, 10);
  check('and stay there', dom.list.every((o, i) => Math.hypot(o.x - p0[i].x, o.y - p0[i].y) < 0.3));
}
// ---- an officer on the beat sees a crime
if (mapId === 'miami') {
  const sim = mk({ copCap: 3 }); const p = sim.players[sim.human];
  const zn = sim.places('police')[0], x = zn.params!.rx as number, y = zn.params!.ry as number;
  const c = approach(sim, x, y);
  const cop = sim.chars.find(o => !o.dead && o.kind === KIND_COP && o.ai.beat)!;
  c.x = c.px = cop.x - 3; c.y = c.py = cop.y; c.z = c.pz = sim.world.surface(c.x, c.y, G + 0.6);
  run(sim, 3);
  check('an officer on the beat leaves you alone', p.wanted === 0 && cop.ai.target < 0, `stars ${p.wanted}`);
  const d0 = Math.hypot(cop.x - c.x, cop.y - c.y);
  run(sim, 0.3, () => { c.input.fire = true; c.input.face = Math.PI; });
  c.input.fire = false;
  run(sim, 1.5);
  check('until you fire a gun in front of them: then you are wanted and they are after you', p.wanted >= 1 && cop.ai.target === p.idx, `stars ${p.wanted}, officer ${f(d0)} away then ${f(Math.hypot(cop.x - c.x, cop.y - c.y))}`);
}
// ---- the ambulance
{
  const sim = mk({ viewRange: 19 }); const p = sim.players[sim.human];
  const c = sim.humanChar()!; c.invulnT = 1e9;
  // on Biscayne Boulevard; on Saltmarsh, in Glass Row, well away from the infirmary and its doctors
  const X = mapId === 'miami' ? 86.5 : 155.5, Y = mapId === 'miami' ? 50.5 : 52.5;
  { let bd = 1e9; for (const k of sim.map.paveCells) { const x = (k % sim.world.w) + 0.5, y = Math.floor(k / sim.world.w) + 0.5, d = Math.hypot(x - X + 3, y - Y + 3); if (d < bd) { bd = d; c.x = c.px = x; c.y = c.py = y; } } c.z = c.pz = G; }
  run(sim, 1);
  const lanes = sim.map.lanes.nearby(c.x, c.y, G, 8);
  const vx = lanes.length ? lanes[0].x + 2.2 : c.x + 2, vy = lanes.length ? lanes[0].y + 2.2 : c.y + 2;
  const v = newPed(sim, c.x, c.y, ROLE.local); v.x = v.px = c.x + 0.6;
  sim.kill(v, -1, 'shot');
  let amb = false, medics = 0, kneel = false, t = 0;
  for (; t < 60 * 60 && v.dead; t++) {
    sim.step(); sim.events.length = 0; v.deadT = Math.min(v.deadT, 10);
    for (const car of sim.cars) if (car.type === CAR_AMBULANCE && car.svc) amb = true;
    let m = 0; for (const o of sim.chars) if (!o.dead && o.ai && o.ai.para != null) { m++; if (o.ai.kneel) kneel = true; } medics = Math.max(medics, m);
  }
  void vx; void vy;
  check('an ambulance comes to somebody who is down', amb, amb ? `on the scene; ${medics} paramedics got out` : 'none came');
  check('and its crew bring them round', !v.dead && kneel && v.hp > 0, v.dead ? 'still down after a minute' : `on their feet after ${f(t / 60)} s with ${v.hp} health`);
  run(sim, 25);
  const left = sim.chars.filter(o => !o.dead && o.ai && o.ai.para != null).length;
  check('then they get back aboard and it drives off', left === 0 && !sim.cars.some(car => car.type === CAR_AMBULANCE && car.svc), `${left} paramedics still out`);
}
// ---- the fire engine
{
  const sim = mk(); const c = sim.humanChar()!; c.invulnT = 1e9;
  if (mapId === 'miami') { c.x = c.px = 83.5; c.y = c.py = 47.5; c.z = c.pz = sim.world.surface(c.x, c.y, G + 0.6); }
  run(sim, 1);
  let engine = false, water = 0, t = 0, out = -1;
  const fx = c.x + 2, fy = c.y + 1;
  for (; t < 60 * 70; t++) {
    // keep a fire alight on the ground until the hose gets to it
    if (out < 0 && t % 60 === 0 && !sim.fires.some(q => Math.hypot(q.x - fx, q.y - fy) < 1)) { if (water > 0) out = t; else sim.fires.push({ x: fx, y: fy, z: c.z, r: 1.15, life: 30, by: -1 }); }
    sim.step(); sim.events.length = 0;
    for (const car of sim.cars) if (car.type === CAR_FIRE && car.svc) engine = true;
    for (const q of sim.projs) if (q.k === PK_WATER) water++;
    if (out >= 0 && !sim.cars.some(car => car.type === CAR_FIRE && car.svc)) break;
  }
  check('a fire engine comes to a fire', engine);
  check('turns its water cannon on it and puts it out', water > 0 && out >= 0, out >= 0 ? `out after ${f(out / 60)} s` : `water ${water}, fire still burning`);
  check('and drives off when it is done', !sim.cars.some(car => car.type === CAR_FIRE && car.svc));
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
