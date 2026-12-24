// City life: the rules that places, people and special vehicles add. See docs/archive/CITY_LIFE.md.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, KIND_COP, KIND_PED } from '../src/sim/defs';
import { CAR_ARMOURED, CAR_AMBULANCE, CAR_FIRE, CAR_ICECREAM, CAR_POLICEBIKE } from '../src/sim/data/vehicles';
import { CARS, CAR_CONVERTIBLE, CAR_TANKER } from '../src/sim/data/vehicles';
import { Wp } from '../src/sim/data/weapons';
const CAR_GUNTRUCK = CARS.findIndex(c => c.name === 'Gun truck');
let fails = 0;
const f = (n: number) => n.toFixed(2);
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const bytes = (() => { const r = RECIPES.find(x => x.id === 'miami')!; return encodeMap(r.title, r.build()); })();
const mk = (o: Partial<ReturnType<typeof defaultCfg>> = {}) => new Sim(decodeMap(bytes), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, fragLimit: 99, doorSpawn: true, arrests: true, ...o });
const run = (sim: Sim, secs: number, each?: () => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { each?.(); sim.step(); sim.events.length = 0; } };
const G = 3;

// ---- every place the plan lists is on the map
{
  const sim = mk();
  const want: Record<string, number> = { police: 3, hospital: 2, fire: 2, school: 1, university: 1, bank: 1, court: 1, cityhall: 1, museum: 1, church: 1, cemetery: 1, gas: 3, bodyshop: 2, dealer: 1, mall: 1, site: 1, substation: 1, depot: 1, motel: 1, skate: 1, tower: 1, beachbar: 2, golf: 1 };
  const missing = Object.keys(want).filter(k => sim.places(k).length < want[k]);
  check('every kind of place in the plan stands on Miami', missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : `${Object.keys(want).length} kinds, ${sim.world.zones.filter(z => z.type === 'place').length} places`);
}
// ---- wasted: back at a hospital; busted: back at a police station
{
  const sim = mk(); const p = sim.players[sim.human];
  let c = sim.humanChar()!; c.invulnT = 0;
  c.x = 60.5; c.y = 100.5; c.z = G; // on Calle Ocho, by I-95
  sim.hurt(c, 999, -1, 'shot');
  run(sim, 4);
  c = sim.humanChar()!;
  const hs = sim.places('hospital').map(z => ({ n: z.name, d: Math.hypot(c.x - (z.params!.rx as number), c.y - (z.params!.ry as number)), far: Math.hypot(60.5 - (z.params!.rx as number), 100.5 - (z.params!.ry as number)) }));
  const at = hs.find(h => h.d < 2), nearest = hs.slice().sort((a, b) => a.far - b.far)[0];
  check('killed, you come back at the door of the nearest hospital', !!at && at.n === nearest.n, at ? `${at.n}, ${f(at.d)} from its door` : `at ${f(c.x)},${f(c.y)}`);
  c.x = 150.5; c.y = 120.5; c.z = sim.world.surface(150.5, 120.5, 9); // out by Fisher Island's water? no: anywhere will do
  c.x = 30.5; c.y = 150.5; c.z = G; c.invulnT = 0;
  sim.bust(p); run(sim, 6);
  c = sim.humanChar()!;
  const ps = sim.places('police').map(z => ({ n: z.name, d: Math.hypot(c.x - (z.params!.rx as number), c.y - (z.params!.ry as number)), far: Math.hypot(30.5 - (z.params!.rx as number), 150.5 - (z.params!.ry as number)) }));
  const pa = ps.find(h => h.d < 2), pn = ps.slice().sort((a, b) => a.far - b.far)[0];
  check('arrested, you come back at the nearest police station', !!pa && pa.n === pn.n, pa ? `${pa.n}, ${f(pa.d)} from its door` : `at ${f(c.x)},${f(c.y)}`);
}
// ---- the hospital cross
{
  const sim = mk(); const c = sim.humanChar()!; const z = sim.places('hospital')[0];
  c.x = z.params!.hx as number; c.y = z.params!.hy as number; c.z = G; c.hp = 40; c.invulnT = 0;
  run(sim, 2);
  check('standing on the cross by the hospital door mends you', c.hp > 65 && c.hp < 75, `40 -> ${f(c.hp)} in two seconds`);
  c.x += 6; const hp = c.hp; run(sim, 1);
  check('and only there', c.hp === hp);
}
// ---- the body shop
{
  const bay = (sim: Sim) => { const z = sim.places('bodyshop')[0].params!; return [((z.bx0 as number) + (z.bx1 as number) + 1) / 2, ((z.by0 as number) + (z.by1 as number) + 1) / 2]; };
  {
    const sim = mk({ copCap: 3 }); const p = sim.players[sim.human], c = sim.humanChar()!; c.invulnT = 1e9;
    const [bx, by] = bay(sim);
    const car = sim.addCar(1, bx - 20, by, G, 0); sim.enterCar(c, car);
    car.hp = 30; const col = car.color; p.heat = 30; p.wanted = 1;
    run(sim, 0.5, () => { p.heat = 30; });
    check('outside the shop nothing happens', car.hp === 30 && p.wanted === 1);
    car.x = bx; car.y = by; car.vx = car.vy = 0;
    run(sim, 0.5);
    check('driven into a body shop, the car is mended and resprayed', car.hp === CARS[1].hp && car.color !== col, `health ${car.hp}`);
    check('and with no police watching, your stars are gone', p.wanted === 0 && p.heat === 0);
    car.hp = 20; run(sim, 1);
    check('it will not serve you again straight away', car.hp === 20);
  }
  {
    const sim = mk({ copCap: 3 }); const p = sim.players[sim.human], c = sim.humanChar()!; c.invulnT = 1e9;
    const [bx, by] = bay(sim);
    const car = sim.addCar(1, bx, by, G, 0); sim.enterCar(c, car);
    car.hp = 30; p.heat = 30; p.wanted = 1;
    const z = sim.places('bodyshop')[0].params!;
    const cop: Char = sim.addChar(KIND_COP, z.px as number, (z.py as number), G); cop.stunT = 1e9; cop.hp = 1e6; cop.ai = { car: -1, target: -1, walk: { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }, err: 0, ret: false, bustT: 0 };
    // stand the officer in the doorway, in plain sight
    cop.x = bx; cop.y = (z.by0 as number) > by ? by + 1.5 : (sim.places('bodyshop')[0].y0 === (z.by0 as number) - 2 ? (z.by0 as number) - 0.5 : by - 1.6);
    run(sim, 0.5, () => { p.heat = Math.max(p.heat, 30); });
    check('with an officer looking on, the car is mended but the stars stay', car.hp === CARS[1].hp && p.wanted >= 1, `health ${car.hp}, stars ${p.wanted}`);
  }
}
// ---- and it can really be driven into, through its door, from the street
{
  for (const zn of mk().places('bodyshop')) {
    const sim = mk({ copCap: 3 }); const p = sim.players[sim.human], c = sim.humanChar()!; c.invulnT = 1e9;
    const q = zn.params!, bx = ((q.bx0 as number) + (q.bx1 as number) + 1) / 2, by = ((q.by0 as number) + (q.by1 as number) + 1) / 2;
    // the door is on the side the forecourt is: start three blocks outside it, pointing in
    const north = zn.y0 < (q.by0 as number) - 1;
    const car = sim.addCar(1, bx, north ? zn.y0 - 2.5 : zn.y1 + 3.5, G, north ? Math.PI / 2 : -Math.PI / 2); sim.enterCar(c, car);
    car.hp = 30; p.heat = 30; p.wanted = 1;
    let done = -1;
    for (let i = 0; i < 300 && done < 0; i++) { c.input.throttle = Math.hypot(car.vx, car.vy) < 2.2 ? 0.6 : 0; sim.step(); sim.events.length = 0; if (car.hp === CARS[1].hp) done = i; }
    check(`${zn.name} at ${zn.x0},${zn.y0}: a car driven at its door from the street goes in and is served`, done > 0, done > 0 ? `after ${f(done / 60)} s` : `car stopped at ${f(car.x)},${f(car.y)}`);
  }
}
// ---- vehicles that do something
{
  const flat = () => { const sim = mk(); const c = sim.humanChar()!; c.invulnT = 0; c.x = 30.5; c.y = 42.5; c.z = G; return { sim, c }; }; // the airport runway: flat and empty
  const inert = () => ({ mode: 'walk', dir: 0, tx: 0, ty: 0, t: 0, fx: 0, fy: 0, off: 0, skin: 0, cross: 0 });
  {
    const { sim, c } = flat();
    const conv = sim.addCar(CAR_CONVERTIBLE, 30, 44, G, 0); sim.enterCar(c, conv); c.hp = 100;
    sim.damageCar(conv, 10, -1);
    const open = 100 - c.hp;
    sim.exitCar(c, conv); const sedan = sim.addCar(1, 36, 44, G, 0); sim.enterCar(c, sedan); c.hp = 100;
    sim.damageCar(sedan, 10, -1);
    check('a shot that hits a convertible hurts its driver; in a sedan it does not', open > 5 && c.hp === 100, `convertible driver lost ${f(open)}`);
  }
  {
    const hit = (type: number) => { const { sim, c } = flat(); const car = sim.addCar(type, 36, 42.5, G, Math.PI / 2); c.wp = Wp.SMG; c.ammo[Wp.SMG] = 200; const hp = car.hp; run(sim, 1.5, () => { c.input.fire = true; c.input.face = 0; c.input.aimId = car.id; c.input.aimCar = true; }); return hp - car.hp; };
    const van = hit(6), arm = hit(CAR_ARMOURED);
    check('an armoured van lets a quarter of a bullet through', arm > 0 && arm < van * 0.35, `${f(arm)} damage against ${f(van)} to a plain van`);
  }
  {
    const { sim } = flat(); const van = sim.addCar(CAR_ARMOURED, 36, 42.5, G, 0); const n0 = sim.pickups.length;
    sim.explodeCar(van);
    const loot = sim.pickups.slice(n0).filter(k => k.temp && Math.hypot(k.x - 36, k.y - 42.5) < 3);
    check('wrecked, it spills what it was carrying', loot.length === 4, `${loot.length} pickups on the road`);
  }
  {
    const { sim } = flat(); const t = sim.addCar(CAR_TANKER, 36, 42.5, G, 0); let r = 0;
    sim.explodeCar(t); for (const e of sim.events) if (e.t === 'boom') r = Math.max(r, e.r);
    check('a tanker goes up with a bigger blast and leaves the road burning', r > 4 && sim.fires.length >= 4, `blast radius ${f(r)}, ${sim.fires.length} fires`);
  }
  {
    const { sim, c } = flat(); const amb = sim.addCar(CAR_AMBULANCE, 30, 44, G, 0);
    c.hp = 30; sim.enterCar(c, amb); const first = c.hp;
    sim.exitCar(c, amb); c.hp = 30; sim.enterCar(c, amb);
    check('getting into an ambulance patches you up, the once', first === 70 && c.hp === 30, `30 -> ${first}, then 30 -> ${c.hp}`);
  }
  {
    const { sim, c } = flat(); const gt = sim.addCar(CAR_GUNTRUCK, 30, 44, G, 0); sim.enterCar(c, gt); c.invulnT = 1e9;
    const m0 = gt.mg; let ang = 9;
    run(sim, 1.2, () => { c.input.fire = true; c.input.face = Math.PI / 2; const p = sim.projs[sim.projs.length - 1]; if (p) ang = Math.atan2(p.vy, p.vx); });
    check('the gun truck\'s gun fires where it is aimed, not where the truck points, and uses its belt', Math.abs(ang - Math.PI / 2) < 0.15 && gt.mg < m0 && Math.abs(gt.h) < 0.01, `shots heading ${f(ang)}, ${m0 - gt.mg} rounds`);
  }
  {
    const { sim, c } = flat(); const fe = sim.addCar(CAR_FIRE, 30, 44, G, 0); sim.enterCar(c, fe); c.invulnT = 1e9;
    const ped = sim.addChar(KIND_PED, 34.5, 44, G); ped.ai = inert(); ped.hp = 40; ped.burnT = 5; ped.burnBy = -1;
    const burning = sim.addCar(1, 30, 49, G, 0); burning.hp = 0; burning.fireT = 9;
    const x0 = ped.x;
    run(sim, 0.8, () => { c.input.fire = true; c.input.face = 0; ped.ai = inert(); });
    const hpAfterHose = ped.hp, out = ped.burnT <= 0, pushed = ped.x - x0, down = ped.stunT > 0;
    run(sim, 1.5, () => { c.input.fire = true; c.input.face = Math.PI / 2; });
    check('the water cannon knocks a person down and along, and puts them out', out && pushed > 0.5 && down && !ped.dead, `pushed ${f(pushed)}, health ${f(hpAfterHose)} (was 40, less what the fire took first)`);
    check('and puts out a burning car, which keeps a sliver of health', burning.fireT < 0 && !burning.dead && burning.hp > 0, `fire ${burning.fireT}, health ${burning.hp}`);
  }
  {
    const { sim, c } = flat(); const van = sim.addCar(CAR_ICECREAM, 30, 44, G, 0); sim.enterCar(c, van); c.invulnT = 1e9;
    const ped = sim.addChar(KIND_PED, 37.5, 44, G); ped.ai = inert(); ped.ai.tx = 37.5; ped.ai.ty = 44;
    const d0 = Math.hypot(ped.x - van.x, ped.y - van.y);
    run(sim, 3, () => { c.input.horn = true; });
    const d1 = Math.hypot(ped.x - van.x, ped.y - van.y);
    check('an ice-cream van\'s jingle brings people over', d1 < d0 - 1.5 && !ped.dead, `from ${f(d0)} away to ${f(d1)}`);
  }
}
// ---- traffic says where you are, and the police sometimes come by bike
{
  const sim = mk({ human: false, bots: 6, copCap: 3 });
  const seen = new Set<number>(); const by: Record<string, Record<string, number>> = {}; let bikes = 0;
  const ids = new Set<number>();
  for (let i = 0; i < 60 * 240; i++) {
    sim.step(); sim.events.length = 0;
    if (i % 30 === 0) for (const car of sim.cars) {
      if (ids.has(car.id)) continue; ids.add(car.id);
      if (car.cop && car.type === CAR_POLICEBIKE) bikes++;
      if (!car.npc || car.cop) continue;
      seen.add(car.type);
      const cls = sim.districtClass(car.x, car.y) ?? 'none'; (by[cls] ??= {})[CARS[car.type].name] = ((by[cls] ??= {})[CARS[car.type].name] ?? 0) + 1;
    }
  }
  const fresh = [...seen].filter(t => t >= 15).map(t => CARS[t].name);
  check('the new vehicles turn up in traffic', fresh.length >= 8, `${fresh.length} of them in four minutes: ${fresh.join(', ')}`);
  // stand in a district for a while and count what drives by
  const tally = (name: string) => {
    const s2 = mk(); const h = s2.humanChar()!; h.invulnT = 1e9;
    const zn = s2.world.zones.find(z => z.type === 'district' && z.name === name)!;
    const mx = (zn.x0 + zn.x1) / 2, my = (zn.y0 + zn.y1) / 2; let bd = 1e9;
    for (const k of s2.map.paveCells) { const x = (k % s2.world.w) + 0.5, y = Math.floor(k / s2.world.w) + 0.5, d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; h.x = h.px = x; h.y = h.py = y; } }
    h.z = h.pz = G;
    for (const car of s2.cars) if (car.npc) s2.removeCar(car);
    const n: Record<string, number> = {}; const got = new Set<number>(); let all = 0;
    for (let i = 0; i < 60 * 90; i++) { s2.step(); s2.events.length = 0; if (i % 30 === 0) for (const car of s2.cars) if (car.npc && !car.cop && !car.svc && !got.has(car.id)) { got.add(car.id); n[CARS[car.type].name] = (n[CARS[car.type].name] ?? 0) + 1; all++; } }
    return (...names: string[]) => names.reduce((a, k) => a + (n[k] ?? 0), 0) / Math.max(1, all);
  };
  const ind = tally('Wynwood'), bch = tally('South Beach');
  check('and differ by district: lorries where the work is, convertibles on the Beach', ind('Box truck', 'Truck') > bch('Box truck', 'Truck') && bch('Convertible') > ind('Convertible'), `lorries: Wynwood ${f(ind('Box truck', 'Truck'))} against ${f(bch('Box truck', 'Truck'))} on South Beach; convertibles ${f(bch('Convertible'))} against ${f(ind('Convertible'))}`);
  // (one response in three at one or two stars: over a short spell there may be none, so look at a second match before judging)
  if (!bikes) { const s2 = mk({ human: false, bots: 6, copCap: 3, seed: 7 }); const got = new Set<number>(); for (let i = 0; i < 60 * 240; i++) { s2.step(); s2.events.length = 0; if (i % 30 === 0) for (const car of s2.cars) if (car.cop && car.type === CAR_POLICEBIKE && !got.has(car.id)) { got.add(car.id); bikes++; } } }
  check('some of the police who come are on motorbikes', bikes > 0, `${bikes} police bikes`);
}
// ---- boats
{
  const sim = mk(); const c = sim.humanChar()!; c.invulnT = 0;
  const boats = sim.cars.filter(car => CARS[car.type].boat);
  run(sim, 3);
  check('boats lie at their moorings and stay afloat', boats.length >= 6 && boats.every(b => !b.dead && b.sinkT === 0 && Math.abs(b.z - 1.5) < 0.05), `${boats.length} boats`);
  // the one by the first jetty of the South Beach marina: stand on the jetty above it
  const b = boats.slice().sort((p, q) => Math.hypot(p.x - 145, p.y - 37) - Math.hypot(q.x - 145, q.y - 37))[0];
  c.x = c.px = Math.floor(b.x) + 0.5; c.y = c.py = Math.floor(b.y) - 0.5; c.z = c.pz = sim.world.surface(c.x, c.y, G + 0.6);
  const onJetty = Math.abs(c.z - G) < 0.05 && sim.canStand(c.x, c.y, c.z);
  run(sim, 0.3);
  run(sim, 0.1, () => { c.input.enter = true; }); c.input.enter = false;
  run(sim, 0.3);
  check('from the jetty you hop down into one', onJetty && c.car === b.id && b.driver === c.id, `on the jetty ${onJetty}, aboard ${c.car === b.id}`);
  const x0 = b.x, y0 = b.y;
  b.h = b.ph = Math.PI; // out into the bay
  run(sim, 4, () => { c.input.throttle = 1; c.input.steer = 0; });
  c.input.throttle = 0;
  const went = Math.hypot(b.x - x0, b.y - y0);
  check('it runs over the water and does not sink', went > 8 && !b.dead && b.sinkT === 0 && Math.abs(b.z - 1.5) < 0.05 && !c.dead, `${f(went)} blocks in four seconds, at height ${f(b.z)}`);
  // out on open water there is nowhere to get out
  run(sim, 1.5); // coasting to a stop, well out from the jetty
  run(sim, 0.1, () => { c.input.enter = true; }); c.input.enter = false;
  run(sim, 1);
  check('out on open water you cannot get out', c.car === b.id && !c.dead, c.car === b.id ? 'still aboard' : `out at ${f(c.x)},${f(c.y)},${f(c.z)} dead ${c.dead}`);
  // back beside the jetty: out on to it
  b.x = b.px = x0; b.y = b.py = y0; b.h = b.ph = 0; b.vx = b.vy = 0;
  run(sim, 0.5);
  run(sim, 0.1, () => { c.input.enter = true; }); c.input.enter = false;
  run(sim, 1.5);
  check('beside a jetty you step out on to dry footing', c.car < 0 && !c.dead && c.z >= G - 0.55 && sim.world.matAt(c.x, c.y, c.z) !== 5 && c.drownT === 0, `at ${f(c.x)},${f(c.y)},${f(c.z)}; boat ${f(b.x)},${f(b.y)} moored at ${f(x0)},${f(y0)}`);
  // and a car still sinks
  const car = sim.addCar(0, b.x - 12, b.y, 1.5, 0); car.vx = 2;
  run(sim, 3);
  check('a car in the water still sinks', car.dead || car.sinkT > 0);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
