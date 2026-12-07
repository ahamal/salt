// Wanted system: stars are shed by wrecking the police cars that are chasing you.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { PROBATION } from '../src/sim/tuning';
import { CAR_COP } from '../src/sim/data/vehicles';
import { Car, defaultCfg } from '../src/sim/defs';
import type { GameMap } from '../src/sim/gamemap';

const G = 3;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
function make(): Sim {
  const w = new World(64, 32, 8, G);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 4.5, y: 16.5, z: G }], spots: [], paveCells: [], props: [] };
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 3, traffic: 0, peds: 0, timeLimit: 1e9 } as any);
  return sim;
}
function run(sim: Sim, secs: number) { for (let i = 0; i < secs * 60; i++) { sim.step(); sim.events.length = 0; } }
/** A parked police car that is counted as chasing player 0 (its crew already out). */
function pursuer(sim: Sim, x: number, y: number, target = 0): Car {
  const car = sim.addCar(CAR_COP, x, y, G, 0);
  car.cop = { target, state: 'wait', crew: 0, out: [], t: -1e9 };
  return car;
}
function wanted(sim: Sim, stars: number) {
  const p = sim.players[0];
  p.heat = [0, 25, 80, 160][stars]; p.wanted = stars; p.wrecks = 0; p.probT = 0;
  sim.humanChar()!.invulnT = 1e9;
}

// ---- three wrecks at three stars shed one star; two more shed the next
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 3);
  for (let i = 0; i < 2; i++) { sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2); }
  check('two wrecks at three stars: still three stars, counter at 2', p.wanted === 3 && p.wrecks === 2, `stars ${p.wanted} wrecks ${p.wrecks}`);
  sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2);
  check('the third wreck sheds a star and starts probation', p.wanted === 2 && p.wrecks === 0 && p.probT > 0, `stars ${p.wanted} probation ${p.probT.toFixed(1)}`);
  for (let i = 0; i < 2; i++) { sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2); }
  check('two more wrecks shed the second star (ramming is no crime)', p.wanted === 1, `stars ${p.wanted} heat ${p.heat.toFixed(0)}`);
  sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2);
  check('one wreck at one star clears the wanted level', p.wanted === 0 && p.heat === 0, `stars ${p.wanted}`);
}
// ---- a shot cruiser does not count and raises heat
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 2); const h0 = p.heat;
  sim.damageCar(pursuer(sim, 12, 16.5), 999, 0); run(sim, 2);
  check('a cruiser destroyed by gunfire does not count', p.wrecks === 0 && p.wanted >= 2, `wrecks ${p.wrecks}`);
  check('and it raises heat', p.heat > h0, `${h0} -> ${p.heat.toFixed(0)}`);
}
// ---- a pursuer that crashes by itself counts for the nearest wanted player within 8 blocks
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 2);
  sim.damageCar(pursuer(sim, 10, 16.5), 999, -1, true); run(sim, 2);
  check('a pursuer crashing by itself nearby counts', p.wrecks === 1, `wrecks ${p.wrecks}`);
  sim.damageCar(pursuer(sim, 30, 16.5), 999, -1, true); run(sim, 2);
  check('but not when it is more than 8 blocks away', p.wrecks === 1, `wrecks ${p.wrecks}`);
}
// ---- probation
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 2);
  for (let i = 0; i < 2; i++) { sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2); }
  const was = p.wanted;
  p.heat += 6; run(sim, 0.5);
  check('a crime during probation restores the star', was === 1 && p.wanted === 2, `${was} -> ${p.wanted}`);
  for (let i = 0; i < 2; i++) { sim.damageCar(pursuer(sim, 9, 16.5), 999, 0, true, 6); run(sim, 2); }
  run(sim, PROBATION + 1);
  const st = p.wanted; p.heat += 6; run(sim, 0.5);
  check('after probation a small crime does not', p.probT <= 0 && p.wanted <= st, `stars ${p.wanted}`);
}
// ---- hiding works at one star only
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 2); run(sim, 60);
  check('two stars do not fade by hiding', p.wanted === 2, `stars ${p.wanted} heat ${p.heat.toFixed(0)}`);
  wanted(sim, 1); run(sim, 30);
  check('one star fades by hiding', p.wanted === 0, `stars ${p.wanted}`);
}
// ---- slow bumps are forgiven
{
  const sim = make(); const p = sim.players[0];
  const patrol = sim.addCar(CAR_COP, 12, 16.5, G, 0);
  sim.damageCar(patrol, 5, 0, true, 2);
  check('a bump on a police car under 3 blocks/s adds no heat', p.heat === 0, `heat ${p.heat}`);
  sim.damageCar(patrol, 5, 0, true, 5);
  check('a harder hit on a patrol car does', p.heat > 0, `heat ${p.heat.toFixed(1)}`);
}
// ---- a real ram: drive into a parked pursuer until it is wrecked
{
  const sim = make(); const p = sim.players[0];
  wanted(sim, 1);
  const c = sim.humanChar()!;
  const mine = sim.addCar(2, 6, 16.5, G, 0);
  sim.enterCar(c, mine);
  const cop = pursuer(sim, 30, 16.5);
  let rams = 0, t = 0, back = 0, lastHp = cop.hp;
  for (; t < 60 * 60 && p.wanted > 0 && !mine.dead; t++) {
    if (cop.hp < lastHp - 1) { rams++; back = 110; } lastHp = cop.hp;
    c.input.throttle = back-- > 0 ? -1 : 1; c.input.steer = 0;
    sim.step(); sim.events.length = 0;
  }
  check('ramming a pursuer wrecks it and clears one star', p.wanted === 0 && !mine.dead, `${rams} rams, ${(t / 60).toFixed(1)} s, own car hp ${mine.hp.toFixed(0)}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
