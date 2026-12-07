// Solidity: nothing drawn may sink into anything solid.
// Drives cars and walks people at walls, corners, containers, fences, ramps and each other from
// every angle, and measures each tick how far the DRAWN outline is inside something it should not be.
import { World, Shape, Mat, Edge } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { bucket } from '../src/sim/props';
import { defaultCfg, Char, Car, KIND_PLAYER, KIND_PED } from '../src/sim/defs';
import { CARS, CAR_MOTO, CAR_TANK } from '../src/sim/data/vehicles';
import { PropT } from '../src/sim/data/props';
import { Rng } from '../src/sim/rng';
import type { GameMap } from '../src/sim/gamemap';

const G = 3, N = 56;
let fails = 0;
const f = (n: number) => n.toFixed(3);
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
function make(build: (w: World) => void): Sim {
  const w = new World(N, N, 8, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  // a wall round the whole arena, so nothing leaves it
  for (let i = 0; i < N; i++) for (const [x, y] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1);
  build(w);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 3.5, y: 3.5, z: G }], spots: [], paveCells: [], props: [] };
  return new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
}
function driven(sim: Sim, type: number, x: number, y: number, h: number): { car: Car; d: Char } {
  const car = sim.addCar(type, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9;
  sim.enterCar(d, car);
  return { car, d };
}
/** Is this point inside a block that stands as a wall to something whose wheels or feet are at z? Returns how deep. */
function wallDepth(w: World, x: number, y: number, z: number): number {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (!w.inb(cx, cy)) return 0;
  const l = Math.floor(z + 0.75); // well above anything that can be stepped on to
  const s = w.getShape(cx, cy, l);
  if (s !== Shape.Cube) return 0;
  // also solid the level below that, or it is a deck overhead rather than a wall
  if (w.getShape(cx, cy, Math.floor(z + 0.3)) !== Shape.Cube && Math.floor(z + 0.3) !== l) return 0;
  return Math.min(x - cx, cx + 1 - x, y - cy, cy + 1 - y);
}
/** Deepest point of a car's drawn rectangle inside a wall. */
function carDepth(sim: Sim, car: Car): number {
  const def = CARS[car.type], c = Math.cos(car.h), s = Math.sin(car.h);
  let worst = 0;
  const hl = def.len / 2, hw = def.wid / 2;
  for (let i = 0; i <= 20; i++) {
    const t = -1 + i / 10;
    for (const [lx, ly] of [[hl * t, hw], [hl * t, -hw], [hl, hw * t], [-hl, hw * t]]) {
      const d = wallDepth(sim.world, car.x + c * lx - s * ly, car.y + s * lx + c * ly, car.z);
      if (d > worst) worst = d;
    }
  }
  return worst;
}
/** Deepest point of a person's drawn body (0.17 across the shoulders from the middle) inside a wall. */
function charDepth(sim: Sim, c: Char): number {
  let worst = 0;
  for (let a = 0; a < 16; a++) { const d = wallDepth(sim.world, c.x + Math.cos(a * Math.PI / 8) * 0.17, c.y + Math.sin(a * Math.PI / 8) * 0.17, c.z); if (d > worst) worst = d; }
  return worst;
}
const TOL = 0.03;

// ---- one car at a wall, from every angle, at every speed
{
  const types = [0, 1, 3, 6, 7, CAR_MOTO, CAR_TANK];
  let worst = 0, where = '';
  for (const type of types) for (let deg = 0; deg <= 85; deg += 5) for (const thr of [1, 0.4]) for (const steer of [0, 0.6, -0.6]) {
    const sim = make(w => { for (let x = 6; x < 50; x++) for (let l = G; l < G + 2; l++) w.set(x, 20, l, Shape.Cube, Mat.Wall, 1); });
    const a = -Math.PI / 2 + (deg * Math.PI) / 180;
    const { car, d } = driven(sim, type, 20, 27, a);
    for (let i = 0; i < 240; i++) {
      d.input.throttle = thr; d.input.steer = i > 60 ? steer : 0; sim.step(); sim.events.length = 0;
      const dep = carDepth(sim, car);
      if (dep > worst) { worst = dep; where = `${CARS[type].name} at ${deg} deg, throttle ${thr}, steer ${steer}, tick ${i}`; }
    }
  }
  check('a car driven at a wall from any angle never sinks into it', worst <= TOL, `deepest ${f(worst)} blocks: ${where}`);
}
// ---- the outside corner of a building, and a container yard
{
  let worst = 0, where = '';
  for (const type of [1, 3, 7, CAR_MOTO]) for (let k = 0; k < 24; k++) {
    const sim = make(w => { for (let x = 24; x < 30; x++) for (let y = 14; y < 20; y++) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); });
    const a = (k / 24) * Math.PI * 2;
    // aimed to clip the south-west corner at (24, 20)
    const { car, d } = driven(sim, type, 24 - Math.cos(a) * 6 + Math.sin(a) * 0.35, 20 - Math.sin(a) * 6 - Math.cos(a) * 0.35, a);
    if (carDepth(sim, car) > 0) continue; // that start is already against the building
    for (let i = 0; i < 200; i++) { d.input.throttle = 1; d.input.steer = 0; sim.step(); sim.events.length = 0; const dep = carDepth(sim, car); if (dep > worst) { worst = dep; where = `${CARS[type].name} heading ${f(a)}, tick ${i}`; } }
  }
  check('nor into the corner of a building', worst <= TOL, `deepest ${f(worst)}: ${where}`);
}
{
  const rng = new Rng(7);
  const sim = make(w => { const r = new Rng(3); for (let k = 0; k < 90; k++) { const x = r.int(6, 49), y = r.int(6, 49); if (Math.abs(x - 28.5) < 5 && Math.abs(y - 29) < 6) continue; for (let l = G; l < G + r.int(1, 2); l++) w.set(x, y, l, Shape.Cube, Mat.Container, 1); } });
  const cars: { car: Car; d: Char }[] = [];
  const types = [0, 1, 3, 4, 5, 6, 7, 8, CAR_MOTO, 1, 3, CAR_TANK];
  for (let i = 0; i < types.length; i++) cars.push(driven(sim, types[i], 26 + (i % 4) * 1.4, 26 + Math.floor(i / 4) * 2.2, rng.range(-3, 3)));
  let worst = 0, where = '', over = 0, n = 0, nan = false;
  for (let i = 0; i < 60 * 180; i++) {
    for (const c of cars) if (i % 45 === 0) { c.d.input.throttle = rng.chance(0.2) ? -1 : 1; c.d.input.steer = rng.range(-1, 1); c.d.input.handbrake = rng.chance(0.1); }
    sim.step(); sim.events.length = 0;
    for (const c of cars) {
      if (c.car.dead) { c.car.dead = false; c.car.hp = 100; c.car.fireT = -1; c.car.over = 0; c.car.driver = c.d.id; c.d.car = c.car.id; c.d.dead = false; c.d.hp = 100; }
      c.car.hp = CARS[c.car.type].hp; c.car.fireT = -1;
      if (!isFinite(c.car.x + c.car.y + c.car.z + c.car.h)) nan = true;
      const dep = carDepth(sim, c.car); n++;
      if (dep > TOL) over++;
      if (dep > worst) { worst = dep; where = `${CARS[c.car.type].name} at ${f(c.car.x)},${f(c.car.y)} tick ${i}`; }
    }
  }
  check('twelve vehicles driven at random round a container yard for three minutes: none sinks into a container', worst <= 0.06 && !nan, `deepest ${f(worst)}: ${where}; ${(100 * over / n).toFixed(2)}% of car-ticks over ${TOL}`);
}
// ---- people
{
  let worst = 0, where = '';
  for (let k = 0; k < 32; k++) for (const sprint of [false, true]) {
    const sim = make(w => { for (let x = 24; x < 30; x++) for (let y = 14; y < 20; y++) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); });
    const c = sim.humanChar()!; c.invulnT = 1e9;
    const a = (k / 32) * Math.PI * 2;
    c.x = 24 - Math.cos(a) * 4 + Math.sin(a) * 0.1; c.y = 20 - Math.sin(a) * 4 - Math.cos(a) * 0.1; c.z = G;
    if (c.x > 23.5 && c.x < 30.5 && c.y > 13.5 && c.y < 20.5) continue; // that start would be inside the building
    for (let i = 0; i < 150; i++) { c.input.mx = Math.cos(a); c.input.my = Math.sin(a); c.input.sprint = sprint; c.input.roll = i === 40; sim.step(); sim.events.length = 0; const dep = charDepth(sim, c); if (dep > worst) { worst = dep; where = `heading ${f(a)} sprint ${sprint} tick ${i}`; } }
  }
  check('a person run or rolled at a wall or its corner never sinks into it', worst <= TOL, `deepest ${f(worst)}: ${where}`);
}
// ---- a thin wall (an edge, not a block): nothing crosses it
{
  let worst = 0, where = '';
  for (const type of [1, 3, 7, CAR_MOTO]) for (let deg = 0; deg <= 80; deg += 10) {
    const sim = make(w => { for (let x = 6; x < 50; x++) w.setEdge(x, 20, G, 0, Edge.Wall); }); // along the line y = 20
    const a = -Math.PI / 2 + (deg * Math.PI) / 180;
    const { car, d } = driven(sim, type, 20, 26, a);
    const def = CARS[type];
    for (let i = 0; i < 240; i++) {
      d.input.throttle = 1; d.input.steer = i > 80 ? 0.5 : 0; sim.step(); sim.events.length = 0;
      const c = Math.cos(car.h), s = Math.sin(car.h);
      for (const [lx, ly] of [[def.len / 2, def.wid / 2], [def.len / 2, -def.wid / 2], [-def.len / 2, def.wid / 2], [-def.len / 2, -def.wid / 2]]) {
        const py = car.y + s * lx + c * ly;
        if (20 - py > worst) { worst = 20 - py; where = `${def.name} at ${deg} deg tick ${i}`; }
      }
    }
  }
  check('a car driven at a thin wall never pokes through it', worst <= TOL, `furthest through ${f(worst)}: ${where}`);
}
// ---- a car pushed by another car, and by a blast, into a wall
{
  let worst = 0, where = '';
  for (const type of [1, 0, CAR_MOTO]) for (const pusher of [7, 8, CAR_TANK]) {
    const sim = make(w => { for (let x = 6; x < 50; x++) for (let l = G; l < G + 2; l++) w.set(x, 20, l, Shape.Cube, Mat.Wall, 1); });
    const v = sim.addCar(type, 20, 21 + CARS[type].wid / 2 + 0.3, G, 0); // parked along the wall
    const { d } = driven(sim, pusher, 20, 28, -Math.PI / 2);
    for (let i = 0; i < 300; i++) { d.input.throttle = 1; sim.step(); sim.events.length = 0; v.hp = 999; v.fireT = -1; const dep = carDepth(sim, v); if (dep > worst) { worst = dep; where = `${CARS[type].name} pushed by ${CARS[pusher].name} tick ${i}`; } }
  }
  check('a car crushed against a wall by a heavier one is not pushed into the wall', worst <= 0.06, `deepest ${f(worst)}: ${where}`);
  worst = 0;
  for (let k = 0; k < 12; k++) {
    const sim = make(w => { for (let x = 6; x < 50; x++) for (let l = G; l < G + 3; l++) w.set(x, 20, l, Shape.Cube, Mat.Wall, 1); });
    const v = sim.addCar([1, 0, 3, CAR_MOTO][k % 4], 20 + k * 0.1, 22.1 + (k % 3) * 0.3, G, k * 0.5);
    sim.explode(20 + (k % 2) * 0.6, 24.3, G + 0.3, 2.6, 5, -1, 'test');
    for (let i = 0; i < 240; i++) { sim.step(); sim.events.length = 0; v.hp = 999; v.fireT = -1; const dep = carDepth(sim, v); if (dep > worst) { worst = dep; where = `case ${k} tick ${i} z ${f(v.z)}`; } }
  }
  check('nor is a car thrown at a wall by a blast', worst <= 0.06, `deepest ${f(worst)}: ${where}`);
}
// ---- a blast throws what is near it
{
  const inert = () => ({ mode: 'walk', dir: 0, tx: 0, ty: 0, t: 0, fx: 0, fy: 0, off: 0, skin: 0, cross: 0 });
  const sim = make(() => {});
  const props: any[] = [{ type: PropT.Barrel, x: 21.2, y: 20.9, z: G, h: 0 }, { type: PropT.Barrel, x: 19.1, y: 21.0, z: G, h: 0 }];
  for (const pp of props) { const p = { ...pp, id: sim.props.length, st: 0, vx: 0, vy: 0, vz: 0, hx: pp.x, hy: pp.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false }; sim.props.push(p); bucket(sim, p); }
  const ped = sim.addChar(KIND_PED, 18.9, 20, G); ped.ai = inert(); ped.stunT = 1e9; ped.hp = 1e6; ped.grounded = true;
  const body = sim.addChar(KIND_PED, 20, 18.8, G); body.ai = inert(); body.dead = true; body.deadT = 1; body.grounded = true;
  const car = sim.addCar(1, 20.2, 21.7, G, 0);
  const wreck = sim.addCar(0, 21.7, 19.2, G, 1); wreck.dead = true; wreck.deadT = 1;
  const start = { ped: [ped.x, ped.y], body: [body.x, body.y], wreck: [wreck.x, wreck.y], crate: [sim.props[0].x, sim.props[0].y] };
  sim.explode(20, 20, G + 0.3, 2.6, 20, -1, 'test');
  const peak = { ped: 0, body: 0, car: 0, wreck: 0, crate: 0, barrel: 0 };
  for (let i = 0; i < 240; i++) {
    sim.step(); sim.events.length = 0; car.hp = 999; car.fireT = -1;
    peak.ped = Math.max(peak.ped, ped.z - G); peak.body = Math.max(peak.body, body.z - G); peak.car = Math.max(peak.car, car.z - G); peak.wreck = Math.max(peak.wreck, wreck.z - G);
    peak.crate = Math.max(peak.crate, sim.props[0].z - G); peak.barrel = Math.max(peak.barrel, sim.props[1].z - G);
  }
  const moved = (a: number[], x: number, y: number) => Math.hypot(a[0] - x, a[1] - y);
  check('a blast throws a person off their feet, and they come down again', peak.ped > 0.3 && Math.abs(ped.z - G) < 0.01 && moved(start.ped, ped.x, ped.y) > 0.5, `rose ${f(peak.ped)}, moved ${f(moved(start.ped, ped.x, ped.y))}`);
  check('a body lying there is thrown too', peak.body > 0.3 && moved(start.body, body.x, body.y) > 0.5 && body.grounded, `rose ${f(peak.body)}, moved ${f(moved(start.body, body.x, body.y))}`);
  check('a car leaves the ground', peak.car > 0.2, `rose ${f(peak.car)}`);
  check('a wreck is thrown and comes to rest', peak.wreck > 0.2 && moved(start.wreck, wreck.x, wreck.y) > 0.3 && wreck.grounded && wreck.vx === 0, `rose ${f(peak.wreck)}, moved ${f(moved(start.wreck, wreck.x, wreck.y))}`);
  check('loose barrels fly', peak.crate > 0.4 && peak.barrel > 0.4 && moved(start.crate, sim.props[0].x, sim.props[0].y) > 1, `one rose ${f(peak.crate)}, the other ${f(peak.barrel)}`);
}
// ---- a dumpster shoved at a wall stops against it
{
  const sim = make(w => { for (let x = 6; x < 50; x++) for (let l = G; l < G + 2; l++) w.set(x, 20, l, Shape.Cube, Mat.Wall, 1); });
  const pp = { type: PropT.Dumpster, x: 20, y: 23, z: G, h: 0 };
  const p: any = { ...pp, id: 0, st: 0, vx: 0, vy: -9, vz: 0, hx: pp.x, hy: pp.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false }; sim.props.push(p); bucket(sim, p);
  let closest = 9;
  for (let i = 0; i < 180; i++) { sim.step(); sim.events.length = 0; closest = Math.min(closest, p.y - 21); }
  check('a dumpster thrown at a wall stops with its body against it, not half inside', closest > 0.4, `its middle came within ${f(closest)} of the wall; its body is 0.45 across from the middle`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
