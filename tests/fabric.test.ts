// The Fabric Test map: a round stupa in a ring of thin houses, lanes leaving at odd angles,
// plots at every angle, roads that bend. Checked for what the free-form world promises: nothing
// lines up with the grid, every lane can be walked, and people, cars and bots get about.
import { fabrictest, STUPA } from '../maps/fabrictest';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, Char } from '../src/sim/defs';
import { Mat, TOP_FLAT, TOP_PLANE, inSolid } from '../src/sim/world';
import { walkTo, newWalk } from '../src/sim/ai/walk';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const f = (n: number) => n.toFixed(2);
const bytes = encodeMap(fabrictest.title, fabrictest.build());
const load = () => decodeMap(bytes);
const map = load(), w = map.world, nav = map.nav, G = w.ground;
check('the map passes the validator', validateMap(map).length === 0, validateMap(map).slice(0, 2).join('; '));

// ---- nothing lines up with the grid
{
  const houses = w.solids.filter(s => s.group && s.top !== TOP_PLANE);
  let total = 0, onAxis = 0;
  for (const s of houses) for (let i = 0, j = s.px.length - 1; i < s.px.length; j = i++) {
    const ex = s.px[i] - s.px[j], ey = s.py[i] - s.py[j], L = Math.hypot(ex, ey), a = Math.abs(Math.atan2(ey, ex)) % (Math.PI / 2), off = Math.min(a, Math.PI / 2 - a);
    total += L; if (off < (3 * Math.PI) / 180) onAxis += L;
  }
  const sides = new Map<number, number>();
  for (const s of houses) sides.set(s.px.length, (sides.get(s.px.length) ?? 0) + 1);
  check('there are a couple of hundred houses, of three to eight sides', houses.length > 150 && sides.size >= 3, `${houses.length} houses: ${[...sides].sort((a, b) => a[0] - b[0]).map(e => `${e[1]} of ${e[0]} sides`).join(', ')}`);
  check('under 15% of their wall length runs along the grid', onAxis / total < 0.15, `${f((onAxis / total) * 100)}% within 3 degrees of north-south or east-west`);
  const bent = map.lanes.segs.filter(s => s.pts).length;
  check('every traffic lane bends', bent === map.lanes.segs.length && bent > 0, `${bent} of ${map.lanes.segs.length}`);
}

// ---- every lane and yard can be walked to
nav.flood(nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z));
{
  let open = 0, cut = 0; const lost: string[] = [];
  for (let y = 3; y < w.h - 3; y++) for (let x = 3; x < w.w - 3; x++) {
    const i = w.idx(x, y, G - 1);
    if (!nav.ok[i]) continue;
    open++;
    if (!nav.reach[i]) { cut++; if (lost.length < 5) lost.push(`${x},${y}`); }
  }
  check('all but a few closed-in corners at street level can be walked to', cut <= open * 0.03, `${cut} of ${open} cut off${lost.length ? ': ' + lost.join(' ') : ''}`);
  let roofs = 0, reached = 0;
  for (const s of w.solids) { if (!s.group || s.top !== TOP_FLAT) continue; const cx = s.px.reduce((a, b) => a + b, 0) / s.px.length, cy = s.py.reduce((a, b) => a + b, 0) / s.py.length; const n = nav.nodeAt(cx, cy, s.z1); if (n < 0) continue; roofs++; if (nav.reach[n]) reached++; }
  check('some flat roofs can be reached on foot, by a house\'s own steps', reached >= 5, `${reached} of ${roofs} flat roofs`);
}

// ---- somebody sent there gets there
function send(from: [number, number], to: [number, number, number], secs: number): { t: number; c: Char } {
  const sim = new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5 });
  const c = sim.humanChar()!; c.invulnT = 1e9;
  c.x = from[0]; c.y = from[1]; c.z = sim.world.surface(c.x, c.y, 6); c.grounded = true;
  const st = newWalk();
  let t = 0;
  for (; t < secs * 60; t++) {
    c.input.jump = false; c.input.roll = false; c.input.face = null; c.input.sprint = false;
    walkTo(sim, c, st, to[0], to[1], to[2]);
    sim.step(); sim.events.length = 0;
    if (Math.hypot(c.x - to[0], c.y - to[1]) < 0.8 && Math.abs(c.z - to[2]) < 0.6) break;
  }
  return { t: t / 60, c };
}
{
  // the stupa's top terrace, at a point between two of its flights of steps
  const a = Math.PI / 4, tx = STUPA.x + Math.cos(a) * 6.2, ty = STUPA.y + Math.sin(a) * 6.2, tz = w.surface(tx, ty, 19);
  const sp = map.spawns[0];
  const r = send([sp.x, sp.y], [tx, ty, tz], 90);
  check('somebody sent from the edge of town to the stupa\'s top terrace arrives', r.t < 90 && tz === G + 3, `${f(r.t)} s; the terrace is ${tz - G} above the street; ended at ${f(r.c.x)}, ${f(r.c.y)}, ${f(r.c.z)}`);
  // a roof: the nearest flat roof to the stupa that the routes reach
  let best: { x: number; y: number; z: number } | null = null, bd = 1e9;
  for (const s of w.solids) { if (!s.group || s.top !== TOP_FLAT) continue; const cx = s.px.reduce((p, q) => p + q, 0) / s.px.length, cy = s.py.reduce((p, q) => p + q, 0) / s.py.length; const n = nav.nodeAt(cx, cy, s.z1); if (n < 0 || !nav.reach[n]) continue; const d = Math.hypot(cx - STUPA.x, cy - STUPA.y); if (d < bd) { bd = d; best = nav.nodePos(n); } }
  if (best) { const r2 = send([STUPA.x + 13.5, STUPA.y], [best.x, best.y, best.z], 90); check('and somebody sent up on to a roof arrives', r2.t < 90, `${f(r2.t)} s, to ${f(best.x)}, ${f(best.y)}, ${best.z - G} storeys up`); }
  else check('and somebody sent up on to a roof arrives', false, 'no roof can be reached');
}

// ---- nobody is ever inside a house; cars keep out of them too
{
  const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 7 });
  const S = sim.world.solids.filter(s => s.top === TOP_FLAT || s.group);
  const deep = (x: number, y: number, z: number) => { let worst = 0; const c = Math.floor(y) * w.w + Math.floor(x); if (x < 0 || y < 0 || x >= w.w || y >= w.h) return 0; for (let q = 0; q < sim.world.sN![c]; q++) { const o = sim.world.solids[sim.world.sList![sim.world.sAt![c] + q]]; if (o.top !== TOP_FLAT || z > o.z1 - 0.3 || z < o.z0 - 0.5 || !inSolid(o, x, y)) continue; let d = 1e9; for (let i = 0, j = o.px.length - 1; i < o.px.length; j = i++) { const ex = o.px[i] - o.px[j], ey = o.py[i] - o.py[j]; d = Math.min(d, (ex * (y - o.py[j]) - ey * (x - o.px[j])) / Math.hypot(ex, ey)); } worst = Math.max(worst, d); } return worst; };
  let wp = 0, wc = 0, samples = 0;
  for (let i = 0; i < 120 * TICK; i++) {
    sim.step(); sim.events.length = 0;
    if (i % 3) continue;
    for (const c of sim.chars) if (!c.dead && c.car < 0 && c.climb === 0) { samples++; wp = Math.max(wp, deep(c.x, c.y, c.z)); }
    for (const car of sim.cars) if (!car.dead && car.grounded) wc = Math.max(wc, deep(car.x, car.y, car.z));
  }
  void S;
  check('in two minutes of a match nobody on foot is ever inside a house wall', wp < 0.05, `deepest ${f(wp)} over ${samples} samples`);
  check('and no vehicle\'s middle is ever inside one', wc < 0.05, `deepest ${f(wc)}`);
}

// ---- traffic, the walk round the stupa, and bot matches
{
  const sim = new Sim(load(), { ...defaultCfg(), human: false, bots: 6, copCap: 0, timeLimit: 1e9, fragLimit: 999, seed: 3 });
  sim.over = true;
  let total = 0, moving = 0;
  const turn = new Map<number, number>(), last = new Map<number, number>();
  for (let i = 0; i < 150 * TICK; i++) {
    sim.step(); sim.events.length = 0;
    if (i % 30 === 0) for (const o of sim.chars) if (o.ai && o.ai.kora && !o.dead) { const a = Math.atan2(o.y - STUPA.y, o.x - STUPA.x), p = last.get(o.id); if (p !== undefined) { const d = a - p; turn.set(o.id, (turn.get(o.id) ?? 0) + Math.atan2(Math.sin(d), Math.cos(d))); } last.set(o.id, a); }
    if (i % 60 === 0) for (const car of sim.cars) { if (!car.npc || car.dead || !car.drive) continue; total++; if (Math.hypot(car.vx, car.vy) >= 0.3) moving++; }
  }
  // (how well it flows in any one match depends on where the players happen to be standing: taken over four)
  for (const seed of [2, 4, 5]) {
    const s2 = new Sim(load(), { ...defaultCfg(), human: false, bots: 6, copCap: 0, timeLimit: 1e9, fragLimit: 999, seed });
    s2.over = true;
    for (let i = 0; i < 150 * TICK; i++) { s2.step(); s2.events.length = 0; if (i % 60 === 0) for (const car of s2.cars) { if (!car.npc || car.dead || !car.drive) continue; total++; if (Math.hypot(car.vx, car.vy) >= 0.3) moving++; } }
  }
  check('traffic keeps moving on the bending roads', total > 1200 && moving / total > 0.75, `${f((moving / total) * 100)}% of ${total} samples in four matches`);
  const turns = [...turn.values()].map(v => v / (Math.PI * 2));
  check('people walk round the stupa clockwise, if any are near enough to be there', turns.every(t => t > 0), `${turns.length} walkers: ${turns.map(f).join(' ')}`);
}
{
  let deaths = 0, stuck = 0, ms = 0;
  const seeds = [11, 22];
  for (const seed of seeds) {
    const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed });
    const lastP = sim.players.map(() => ({ x: 0, y: 0, t: 0 }));
    const t0 = Date.now();
    for (let i = 0; i < 300 * TICK; i++) {
      sim.step();
      for (const e of sim.events) if (e.t === 'kill') deaths++;
      sim.events.length = 0;
      if (i % 60 === 0) for (const p of sim.players) {
        const c = sim.playerChar(p), l = lastP[p.idx];
        if (!c) { l.t = 0; continue; }
        if (Math.hypot(c.x - l.x, c.y - l.y) < 0.5) { l.t++; if (l.t === 12) { stuck++; if (process.env.DBG) console.log(`  stuck: ${p.name} at ${f(c.x)}, ${f(c.y)}, ${f(c.z)} ${c.car >= 0 ? 'in a car' : 'on foot'} seed ${seed} t ${f(sim.time)}`); } } else { l.t = 0; l.x = c.x; l.y = c.y; }
      }
    }
    ms += Date.now() - t0;
  }
  const n = seeds.length, per = (300 * n) / Math.max(1, deaths), cost = ms / (n * 300 * 60);
  console.log(`bot matches: a death every ${f(per)} s, ${f(stuck / n)} stuck-over-12-s events a match, ${cost.toFixed(3)} ms a tick`);
  check('bots fight here: a death at least every 15 s', per <= 15, `one every ${f(per)} s`);
  check('stuck for over 12 s: no more than 3 times a match', stuck / n <= 3, `${f(stuck / n)} a match`);
  // (the budget is 0.5 ms measured alone; the suites run side by side, so the check here allows for that)
  check('the simulation costs under 0.5 ms a tick, allowing for other suites running', cost < 0.9, `${cost.toFixed(3)} ms`);
}

// ---- roofs: across the lanes at a running jump, and bots that go up to them
{
  const nv = nav as unknown as { ok: Uint8Array; nb: Int32Array; nbJ: Uint8Array; neighbours(id: number): number; nodePos(id: number): { x: number; y: number; z: number } };
  const links: { a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number } }[] = [];
  for (let i = 0; i < nv.ok.length; i++) { if (!nv.ok[i]) continue; const k = nv.neighbours(i); for (let q = 0; q < k; q++) if (nv.nbJ[q]) links.push({ a: nv.nodePos(i), b: nv.nodePos(nv.nb[q]) }); }
  check('there are roofs joined by a jump across a lane', links.length >= 10, `${links.length} jumps`);
  const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: true, bots: 0, timeLimit: 1e9, fragLimit: 999, copCap: 0, seed: 5 });
  const c = sim.playerChar(sim.players[0])!;
  let landed = 0;
  for (const { a, b } of links) {
    c.x = a.x; c.y = a.y; c.z = a.z; c.vx = c.vy = c.vz = 0; c.grounded = true; c.hp = 100; c.dead = false; c.stamina = 1; c.winded = false; c.climb = 0;
    const st = newWalk();
    for (let t = 0; t < 240; t++) {
      c.input.jump = false; c.input.fire = false;
      walkTo(sim, c, st, b.x, b.y, b.z);
      c.input.sprint = st.jm === 2;
      sim.step();
      if (c.grounded && Math.hypot(c.x - b.x, c.y - b.y) < 0.4 && Math.abs(c.z - b.z) < 0.3) { landed++; break; }
    }
  }
  check('a walker sent over each one lands on the far roof', landed === links.length, `${landed} of ${links.length}`);

  // a match: time spent up on the roofs, and jumps made on the way
  const m = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 8, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 11 });
  let foot = 0, up = 0, jumps = 0;
  const was = m.players.map(() => false);
  for (let i = 0; i < 240 * TICK; i++) {
    m.step(); m.events.length = 0;
    for (const p of m.players) {
      const ch = m.playerChar(p), br = p.brain as { walk: { air?: unknown } } | null;
      if (!ch || !br || ch.car >= 0) { was[p.idx] = false; continue; }
      foot++;
      if (ch.grounded && ch.z > G + 1.5) up++;
      const air = !!br.walk.air;
      if (air && !was[p.idx]) jumps++;
      was[p.idx] = air;
    }
  }
  check('bots spend some of a match on the roofs', up / foot > 0.05, `${f((up / foot) * 100)}% of their time on foot`);
  check('and jump from roof to roof', jumps >= 3, `${jumps} jumps in four minutes`);
}
void Mat;
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
