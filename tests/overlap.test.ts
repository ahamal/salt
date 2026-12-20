// Nothing starts a match (or joins it later) on top of something else.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { PROPS, PropT } from '../src/sim/data/props';
const id = process.argv[2] ?? 'saltmarsh';
const r = RECIPES.find(x => x.id === id)!;
const bytes = encodeMap(r.title, r.build());
let fails = 0;
export function audit(sim: Sim, since = 0): Record<string, number> {
  const n: Record<string, number> = { 'car on car': 0, 'car on prop': 0, 'prop on prop': 0, 'person in car': 0, 'person in prop': 0, 'person on person': 0, 'pickup in prop': 0 };
  const cars = sim.cars.filter(c => !c.dead), chars = sim.chars.filter(c => !c.dead && c.car < 0), props = sim.props.filter(p => p.st === 0 && p.type !== PropT.Cone);
  const fresh = (o: { id: number }) => o.id >= since;
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!(fresh(a) || fresh(b)) || Math.abs(a.z - b.z) > 0.8 || Math.hypot(a.x - b.x, a.y - b.y) > 4) continue;
    if (sim.distToCar(a, b.x, b.y) < CARS[b.type].wid / 2 - 0.05) n['car on car']++;
  }
  for (const a of cars) for (const p of props) if (Math.abs(a.z - p.z) < 0.8 && sim.pointInCar(a, p.x, p.y, PROPS[p.type].r * 0.5)) n['car on prop']++;
  for (let i = 0; i < props.length; i++) for (let j = i + 1; j < props.length; j++) { const a = props[i], b = props[j]; if (Math.abs(a.z - b.z) < 0.6 && Math.hypot(a.x - b.x, a.y - b.y) < (PROPS[a.type].r + PROPS[b.type].r) * 0.6) n['prop on prop']++; }
  for (const c of chars) {
    if (!fresh(c)) continue;
    // (a rider thrown off a bike starts where the bike is, which is as intended)
    // (nor is a car that is on the move: it drove into them in the tick they appeared, which is a collision and not a bad placing)
    for (const a of cars) if (!CARS[a.type].bike && Math.abs(a.z - c.z) < 0.8 && (since === 0 || Math.hypot(a.vx, a.vy) < 1) && sim.pointInCar(a, c.x, c.y, 0.1)) n['person in car']++;
    for (const p of props) if (Math.abs(p.z - c.z) < 0.6 && Math.hypot(p.x - c.x, p.y - c.y) < PROPS[p.type].r + 0.1) n['person in prop']++;
    // (nor is a rider thrown off a bike on top of whoever was standing at it: they start where the bike is, as above)
    if (since > 0 && sim.cars.some(a => CARS[a.type].bike && Math.abs(a.z - c.z) < 0.8 && Math.hypot(a.x - c.x, a.y - c.y) < 0.8)) continue;
    for (const o of chars) if (o.id < c.id && Math.abs(o.z - c.z) < 0.7 && Math.hypot(o.x - c.x, o.y - c.y) < 0.3) n['person on person']++; // (well inside each other: two people squeezed beside a car can touch closer than they stand apart)
  }
  for (const k of sim.pickups) for (const p of props) if (Math.abs(p.z - k.z) < 0.6 && Math.hypot(p.x - k.x, p.y - k.y) < PROPS[p.type].r + 0.1) n['pickup in prop']++;
  return n;
}
const tot: Record<string, number> = {};
for (const seed of [1, 2, 3, 4, 5, 6]) {
  const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), human: false, bots: 7, seed, timeLimit: 1e9, fragLimit: 999 });
  const a = audit(sim);
  for (const k in a) tot[k] = (tot[k] ?? 0) + a[k];
}
for (const k in tot) { console.log(`${tot[k] ? 'FAIL' : 'PASS'}  at the start of a match: no ${k}  (${tot[k]} over 6 seeds)`); if (tot[k]) fails++; }
// things that join later: traffic, pedestrians, police, respawns, drivers thrown out of cars
{
  const late: Record<string, number> = {};
  for (const seed of [1, 2]) {
    const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), human: false, bots: 7, seed, copCap: 3, timeLimit: 1e9, fragLimit: 999 });
    for (let i = 0; i < 120 * 60; i++) {
      const before = sim.nextId;
      sim.step(); sim.events.length = 0;
      if (sim.nextId !== before) { const a = audit(sim, before); for (const k of ['car on car', 'person in car', 'person in prop', 'person on person']) late[k] = (late[k] ?? 0) + a[k]; }
    }
  }
  for (const k in late) { console.log(`${late[k] ? 'FAIL' : 'PASS'}  joining later: no ${k}  (${late[k]} in 2 x 2 min)`); if (late[k]) fails++; }
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
