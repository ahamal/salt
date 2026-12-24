// Kathmandu Yard: the map the look and the play of Kathmandu are settled on. Checked for what a person, a car and a bot can do
// there: its high places and roofs are reached on foot, nobody stands on the steep part of the stupa's dome or ends up inside
// a wall, the posts at the mouths of the lanes let a bike through and stop a car, traffic flows, and bots fight without jamming.
import { kyard } from '../maps/kyard';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, Char, KIND_PLAYER } from '../src/sim/defs';
import { Shape, TOP_FLAT, inSolid } from '../src/sim/world';
import { DISTRICT_CLASS } from '../src/sim/data/districts';
import { CARS, CAR_MOTO, CAR_SCOOTER, CAR_BICYCLE, CAR_TEMPO, CAR_TOWNTAXI, CAR_MICROBUS } from '../src/sim/data/vehicles';
import { walkTo, newWalk } from '../src/sim/ai/walk';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const f = (n: number) => n.toFixed(2);
const bytes = encodeMap(kyard.title, kyard.build());
const load = () => decodeMap(bytes);
const map = load(), w = map.world, nav = map.nav, G = w.ground;
const alone = (o: object = {}) => new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5, ...o });

check('the map passes the validator', validateMap(map).length === 0, validateMap(map).slice(0, 2).join('; '));
{ const bad = w.zones.filter(z => z.type === 'district' && !DISTRICT_CLASS[z.name]).map(z => z.name); check('every district has a kind, for its people and traffic', !bad.length, bad.join(', ')); }

// ---- the places a player should be able to get to on foot. (Some are under an eave: the ground is looked for from just above where it should be.)
nav.flood(nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z));
type Goal = [string, number, number, number];
const goals: Goal[] = [
  ['the floor of the Kasthamandap, in under its roof', 26.5, 23.5, G + 0.3125], ["the stupa's top terrace", 67.5, 34.5, G + 2], ['the hidden court', 16.5, 40.5, G],
  ['the roof of the Tea House', 20.5, 13.5, G + 3], ['the roof of the Brass Shop, over the bridge', 30.5, 13.5, G + 3], ['the roof of the Mask Shop', 13.5, 31.5, G + 3], ['the roof of the East House', 38.5, 21.5, G + 3],
  ['the roof of the Lane Kitchen', 37.5, 40.5, G + 3], ['the roof of the Blue Yak Bar', 54.5, 21.5, G + 3], ['the roof of the Red Drum', 66.5, 21.5, G + 3], ['the roof of Sun Medical, over the back lane', 57.5, 13.5, G + 3], ["the workshops' roof", 52.5, 42.5, G + 2],
];
for (const [name, x, y, z] of goals) { const at = w.surface(x, y, z + 0.4), n = nav.nodeAt(x, y, at); check(`there is a way on foot to ${name}`, at === z && n >= 0 && nav.reach[n] === 1, `${at - G} above the street`); }

// ---- the crooked quarter: every roof is on the run, and it can be crossed from one corner to the other without coming down
{
  let up = 0, reached = 0; const lost: string[] = [];
  for (let l = G + 1; l < G + 6; l++) for (let y = 51; y < 79; y++) for (let x = 11; x < 41; x++) { const i = w.idx(x, y, l); if (!nav.ok[i]) continue; const p = nav.nodePos(i); if (p.z < G + 1.5) continue; up++; if (nav.reach[i]) reached++; else lost.push(`${x},${y}`); }
  check('every roof of the crooked quarter can be reached on foot', up > 300 && reached === up, `${reached} of ${up} places${lost.length ? ', not ' + lost.slice(0, 5).join(' ') : ''}`);
  for (const [name, from, x, y] of [['north-west to south-east', [13, 53], 38.5, 70], ['north-east to south-west', [31.5, 53], 19.5, 77]] as [string, [number, number], number, number][]) {
    const sim = alone(), c = sim.humanChar()!, st = newWalk(); c.invulnT = 1e9; c.x = from[0]; c.y = from[1]; c.z = G + 3; c.grounded = true;
    let t = 0, low = 9; for (; t < 40 * TICK; t++) { c.input.jump = false; c.input.roll = false; c.input.face = null; walkTo(sim, c, st, x, y, G + 3); sim.step(); sim.events.length = 0; low = Math.min(low, c.z - G); if (Math.hypot(c.x - x, c.y - y) < 0.7) break; }
    check(`a run over its roofs from ${name}, never touching the ground`, t < 40 * TICK && low > 1.8, `${f(t / TICK)} s, never lower than ${f(low)} above the street`);
  }
}

// ---- and somebody sent there gets there
function send(from: [number, number], [, x, y, z]: Goal, secs: number): { t: number; c: Char } {
  const sim = alone(), c = sim.humanChar()!, st = newWalk(); c.invulnT = 1e9;
  c.x = from[0]; c.y = from[1]; c.z = sim.world.surface(c.x, c.y, G + 0.5); c.grounded = true;
  let t = 0;
  for (; t < secs * TICK; t++) {
    c.input.jump = false; c.input.roll = false; c.input.face = null; c.input.sprint = false;
    walkTo(sim, c, st, x, y, z); sim.step(); sim.events.length = 0;
    if (Math.hypot(c.x - x, c.y - y) < 0.7 && Math.abs(c.z - z) < 0.6) break;
  }
  return { t: t / TICK, c };
}
for (const i of [0, 1, 2, 4, 10]) { const g = goals[i], r = send([41.5, 26.5], g, 60); check(`somebody sent from the main road to ${g[0]} arrives`, r.t < 60, `${f(r.t)} s, ended at ${f(r.c.x)}, ${f(r.c.y)}, ${f(r.c.z)}`); }

// ---- nobody stands on the steep part of the dome
{
  const sim = alone(), c = sim.humanChar()!; c.invulnT = 1e9;
  c.x = 69.5 + 2.0; c.y = 38 + 0.6; c.z = sim.world.surface(c.x, c.y, 17) + 0.01; c.grounded = true; const z0 = c.z;
  for (let i = 0; i < 300; i++) { sim.step(); sim.events.length = 0; }
  check("somebody put on the steep side of the stupa's dome slides off it", c.z < z0 - 0.5, `from ${f(z0 - G)} to ${f(c.z - G)} above the street`);
}

// ---- the posts at the mouths of the lanes
{
  const furthest = (type: number, y: number) => {
    const sim = alone({ steerAssist: false }), car = sim.addCar(type, 6.8, y, G, 0), d = sim.addChar(KIND_PLAYER, 6.8, y, G); d.invulnT = 1e9; sim.enterCar(d, car);
    let x = 0; for (let i = 0; i < 300; i++) { d.input.throttle = 0.6; d.input.steer = 0; sim.step(); sim.events.length = 0; x = Math.max(x, car.x); } return x;
  };
  for (const t of [CAR_MOTO, CAR_SCOOTER, CAR_BICYCLE]) { const x = Math.max(furthest(t, 25.68), furthest(t, 26.33)); check(`a ${CARS[t].name.toLowerCase()} goes between the posts into the old town`, x > 15, `as far as x ${f(x)}`); }
  // the four lanes into the crooked quarter: where each is entered from, and which way it runs
  const into = (type: number, x: number, y: number, h: number) => {
    const sim = alone({ steerAssist: false }), car = sim.addCar(type, x, y, G, h), d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9; sim.enterCar(d, car);
    let far = 0; for (let i = 0; i < 300; i++) { d.input.throttle = 0.6; d.input.steer = 0; sim.step(); sim.events.length = 0; far = Math.max(far, Math.hypot(car.x - x, car.y - y)); } return far;
  };
  for (const [name, x, y, h, offs] of [['north', 28.4, 47.5, Math.PI / 2, [-0.33, 0.33]], ['east', 44.6, 66.6, Math.PI, [-0.66, 0, 0.66]], ['south', 22.75, 82.6, -Math.PI / 2, [-0.66, 0, 0.66]], ['west', 7.4, 62.9, 0, [-0.56, 0, 0.56]]] as [string, number, number, number, number[]][]) {
    const best = (t: number, os: number[]) => Math.max(...os.map(o => (h === 0 || h === Math.PI ? into(t, x, y + o, h) : into(t, x + o, y, h)))), bike = best(CAR_MOTO, offs), cars = [CAR_TEMPO, CAR_TOWNTAXI, CAR_MICROBUS].map(t => best(t, [...offs, ...offs.map(o => o + 0.33)]));
    check(`the lane into the crooked quarter from the ${name} lets a motorbike in and no car`, bike > 6 && Math.max(...cars) < 4.4, `the bike ${f(bike)} blocks, the cars ${cars.map(f).join(', ')}`);
  }
  for (const t of [CAR_TEMPO, CAR_TOWNTAXI, CAR_MICROBUS]) { const x = Math.max(...[25.68, 26, 26.33].map(y => furthest(t, y))); check(`a ${CARS[t].name.toLowerCase()} does not`, x < 11.4, `as far as x ${f(x)}`); }
}

// ---- in a match nobody is ever inside a wall
{
  const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 8, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 7 }), W = sim.world;
  const inside = (x: number, y: number, z: number) => {
    if (!W.inb(Math.floor(x), Math.floor(y))) return false;
    if (W.shape[W.idx(Math.floor(x), Math.floor(y), Math.floor(z + 0.4))] === Shape.Cube) return true;
    const c = Math.floor(y) * W.w + Math.floor(x);
    if (W.sN) for (let q = 0; q < W.sN[c]; q++) { const o = W.solids[W.sList![W.sAt![c] + q]]; if (o.top === TOP_FLAT && z < o.z1 - 0.3 && z > o.z0 - 0.5 && inSolid(o, x, y)) return true; }
    return false;
  };
  let people = 0, cars = 0, n = 0;
  for (let i = 0; i < 120 * TICK; i++) {
    sim.step(); sim.events.length = 0; if (i % 3) continue;
    for (const c of sim.chars) if (!c.dead && c.car < 0 && c.climb === 0 && !(c.mantleT > 0)) { n++; // (not while hauling themselves out of the water, up through the edge of the bank)
      if (inside(c.x, c.y, c.z)) people++; }
    for (const car of sim.cars) if (!car.dead && car.grounded && inside(car.x, car.y, car.z)) cars++;
  }
  check('in two minutes of a match nobody on foot is ever inside a wall', people === 0, `${people} of ${n} samples`); check('and no vehicle is', cars === 0, `${cars} times`);
}

// ---- traffic
{
  let total = 0, moving = 0, worst = 0;
  for (const seed of [2, 3, 4]) {
    const sim = new Sim(load(), { ...defaultCfg(), human: false, bots: 8, copCap: 0, timeLimit: 1e9, fragLimit: 999, seed }), still = new Map<number, number>(); sim.over = true; // (the bots stand still and only anchor the traffic)
    for (let i = 0; i < 180 * TICK; i++) {
      sim.step(); sim.events.length = 0; if (i % 60) continue;
      for (const car of sim.cars) { if (!car.npc || car.dead || !car.drive) continue; total++; if (Math.hypot(car.vx, car.vy) >= 0.3) { moving++; still.set(car.id, 0); } else { const s = (still.get(car.id) ?? 0) + 1; still.set(car.id, s); worst = Math.max(worst, s); } }
    }
  }
  check('traffic is not jammed: most of it is moving, and nothing stands for a minute', total > 300 && moving / total > 0.6 && worst < 60, `${f((moving / total) * 100)}% of ${total} samples; longest stop ${worst} s`);
}

// ---- bot matches: they fight, they use the roofs, nobody jams, and it is not slow
{
  let deaths = 0, stuck = 0, ms = 0, foot = 0, up = 0; const seeds = [11, 22, 33, 44];
  for (const seed of seeds) {
    const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 8, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed }), last = sim.players.map(() => ({ x: 0, y: 0, t: 0 })), t0 = Date.now();
    for (let i = 0; i < 300 * TICK; i++) {
      sim.step(); for (const e of sim.events) if (e.t === 'kill') deaths++; sim.events.length = 0;
      if (i % 60 === 0) for (const p of sim.players) {
        const c = sim.playerChar(p), l = last[p.idx]; if (!c) { l.t = 0; continue; }
        if (c.car < 0) { foot++; if (c.grounded && c.z > G + 1.5) up++; }
        if (Math.hypot(c.x - l.x, c.y - l.y) < 0.5) { l.t++; if (l.t === 12) { stuck++; if (process.env.DBG) console.log(`  stuck: ${p.name} at ${f(c.x)}, ${f(c.y)}, ${f(c.z)} car ${c.car} seed ${seed} t ${f(sim.time)}`); } } else { l.t = 0; l.x = c.x; l.y = c.y; }
      }
    }
    ms += Date.now() - t0;
  }
  const n = seeds.length, per = (300 * n) / Math.max(1, deaths), cost = ms / (n * 300 * TICK);
  check('bots fight here: a death at least every 10 s', per <= 10, `one every ${f(per)} s`);
  check('they go up on the roofs', up / foot > 0.02, `${f((up / foot) * 100)}% of their time on foot`);
  check('stuck for over 12 s: no more than 3 times a match', stuck / n <= 3, `${f(stuck / n)} a match`);
  // (the budget is 0.5 ms measured alone; the suites run side by side, so the check here allows for that)
  check('the simulation costs under 0.5 ms a tick, allowing for other suites running', cost < 0.9, `${cost.toFixed(3)} ms`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
