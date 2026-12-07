// City life: the rules that places, people and special vehicles add. See docs/CITY_LIFE.md.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, CARS, Char, KIND_COP } from '../src/sim/defs';
let fails = 0;
const f = (n: number) => n.toFixed(2);
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const bytes = (() => { const r = RECIPES.find(x => x.id === 'miami')!; return encodeMap(r.title, r.build()); })();
const mk = (o: Partial<ReturnType<typeof defaultCfg>> = {}) => new Sim(decodeMap(bytes), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, fragLimit: 99, ...o });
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
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
