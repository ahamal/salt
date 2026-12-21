// Test room for world model v2: every new block shape and edge type, checked
// against the tables in docs/PHASE2_CITY_SPEC.md section 3.
import { World, Shape, Mat, Edge, gripOf } from '../src/sim/world';
import { SIZE } from '../src/sim/tuning';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, PropPlace } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';
import { CARS } from '../src/sim/data/vehicles';
import { PropT } from '../src/sim/data/props';
import type { GameMap } from '../src/sim/gamemap';
import { walkTo, newWalk } from '../src/sim/ai/walk';

const G = 3;
function room(build: (w: World) => void, props: PropPlace[] = []): Sim {
  const w = new World(32, 32, 8, G);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement);
  build(w);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 2.5, y: 2.5, z: G }], spots: [], paveCells: [], props };
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 });
  const c = sim.humanChar()!; c.invulnT = 0;
  return sim;
}
function put(sim: Sim, x: number, y: number, z = G): Char {
  const c = sim.humanChar()!;
  c.x = x; c.y = y; c.z = z; c.vx = c.vy = c.vz = 0; c.grounded = true; c.climb = 0; c.hp = 100; c.fallFrom = z;
  return c;
}
function walk(sim: Sim, mx: number, my: number, secs: number, jumpAt = -1) {
  const c = sim.humanChar()!;
  const n = Math.round(secs * 60);
  for (let i = 0; i < n; i++) {
    c.input.mx = mx; c.input.my = my; c.input.face = Math.atan2(my, mx); c.input.jump = jumpAt >= 0 && (i === jumpAt || i === jumpAt + 1);
    sim.step(); sim.events.length = 0;
  }
  c.input.mx = c.input.my = 0;
}
let fails = 0;
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
  if (!ok) fails++;
}
const f = (n: number) => n.toFixed(2);

// ---- slab and stair
{
  const sim = room(w => { for (let y = 8; y < 12; y++) { w.set(10, y, G, Shape.Slab, Mat.Plaza); w.set(14, y, G, Shape.StairE, Mat.Stairs); w.set(15, y, G, Shape.Cube, Mat.Plaza); } });
  let c = put(sim, 8.5, 9.5); walk(sim, 1, 0, 0.61);
  check('a half-height block is too tall to walk up', c.z === G && c.x < 10, `x ${f(c.x)} z ${f(c.z)}`);
  c = put(sim, 8.5, 9.5); walk(sim, 1, 0, 0.56, 12); c.vx = 0; walk(sim, 0, 0, 0.3);
  check('a jump gets you on to it', Math.abs(c.z - (G + 0.5)) < 0.02 && c.x > 10 && c.x < 11, `x ${f(c.x)} z ${f(c.z)}`);
  walk(sim, 1, 0, 0.7);
  check('character steps down off a slab', c.z === G && c.x > 11, `x ${f(c.x)} z ${f(c.z)}`);
  c = put(sim, 12.5, 9.5); walk(sim, 1, 0, 0.94);
  check('character climbs a stair block', Math.abs(c.z - (G + 1)) < 0.02 && c.x > 15, `x ${f(c.x)} z ${f(c.z)}`);
  // car and slab / stair
  const car = sim.addCar(1, 6, 10.5, G, 0); c = put(sim, 6, 11.5); sim.enterCar(c, car);
  for (let i = 0; i < 150; i++) { c.input.throttle = 1; sim.step(); }
  check('a car drives up a stair block as it would a ramp', car.x > 15, `x ${f(car.x)} z ${f(car.z)}`);
  const hi = (() => { const s2 = room(w => { for (let y = 8; y < 12; y++) for (let x = 10; x < 13; x++) w.set(x, y, G, Shape.Slab, Mat.Plaza); }); const cc = put(s2, 5, 11.5); const k = s2.addCar(1, 5, 10, G, 0); s2.enterCar(cc, k); let top = 0; for (let i = 0; i < 120; i++) { cc.input.throttle = 1; s2.step(); if (k.x > 10.5 && k.x < 12.5) top = Math.max(top, k.z); } return top; })();
  check('car mounts a slab (kerb hop)', hi >= G + 0.45, `max z on slab ${f(hi)}`);
}

// ---- rail, fence, iron fence, wall edges
{
  const sim = room(w => {
    for (let y = 4; y < 28; y++) { w.setEdge(10, y, G, 1, Edge.Rail); w.setEdge(14, y, G, 1, Edge.Fence); w.setEdge(18, y, G, 1, Edge.Wall); w.setEdge(22, y, G, 1, Edge.IronFence); }
  });
  let c = put(sim, 9.5, 9.5); walk(sim, 1, 0, 1.0);
  check('rail blocks a walking character', c.x < 11, `x ${f(c.x)}`);
  c = put(sim, 9.5, 9.5); walk(sim, 1, 0, 1.0, 16);
  check('a jump clears a rail', c.x > 11.2, `x ${f(c.x)}`);
  c = put(sim, 13.5, 9.5); walk(sim, 1, 0, 1.0, 16);
  check('a jump does not clear a fence', c.x < 15, `x ${f(c.x)}`);
  // bullets
  const shoot = (x: number) => { const cc = put(sim, x, 12.5); const t = sim.addChar(0, x + 3, 12.5, G); t.hp = 500; cc.input.face = 0; cc.h = 0; cc.wp = Wp.Pistol; cc.cd = 0; cc.input.fire = true; for (let i = 0; i < 40; i++) { sim.step(); } cc.input.fire = false; const hit = t.hp < 500; sim.removeChar(t); (sim as any).cleanup(); return hit; };
  check('bullets pass through a rail', shoot(9.5));
  check('bullets pass through a fence', shoot(13.5));
  check('bullets are stopped by a wall edge', !shoot(17.5));
  // cars
  const drive = (x0: number, speedTicks: number, y: number) => { const cc = put(sim, x0, y + 1); const k = sim.addCar(3, x0, y, G, 0); sim.enterCar(cc, k); let sp = 0; for (let i = 0; i < speedTicks; i++) { cc.input.throttle = 1; sim.step(); sp = Math.max(sp, Math.hypot(k.vx, k.vy)); } cc.input.throttle = 0; const r = { x: k.x, hp: k.hp, sp }; sim.exitCar(cc, k); sim.removeCar(k); (sim as any).cleanup(); return r; };
  let r = drive(9.0, 60, 16.5);
  check('rail stops a slow car', r.x < 10.6, `x ${f(r.x)} top speed ${f(r.sp)}`);
  r = drive(3.0, 140, 20.5);
  check('a fast car smashes through a rail and pays for it', r.x > 11.5 && r.hp < CARS[3].hp && sim.world.edgeAt(10, 20, G, 1) === 0, `x ${f(r.x)} hp ${f(r.hp)} speed ${f(r.sp)}`);
  // after the rail at row 20 is gone the same run continues into the fence at x=14 and may break it too; the iron fence must hold
  const s3 = room(w => { for (let y = 4; y < 28; y++) w.setEdge(22, y, G, 1, Edge.IronFence); });
  const cc = put(s3, 10, 21.5); const k = s3.addCar(3, 10, 20.5, G, 0); s3.enterCar(cc, k);
  for (let i = 0; i < 200; i++) { cc.input.throttle = 1; s3.step(); }
  check('iron fence stops a fast car', k.x < 22.9 && s3.world.edgeAt(22, 20, G, 1) === Edge.IronFence, `x ${f(k.x)}`);
}

// ---- ladder
{
  const build = (w: World) => {
    for (let y = 10; y < 14; y++) for (let x = 12; x < 16; x++) { w.set(x, y, G, Shape.Cube, Mat.Wall, 1); w.set(x, y, G + 1, Shape.Cube, Mat.Wall, 1); }
    // ladder on the west face of the building, in the open cell at x=11
    w.setEdge(11, 11, G, 1, Edge.Ladder); w.setEdge(11, 11, G + 1, 1, Edge.Ladder);
  };
  const sim = room(build);
  let c = put(sim, 10.5, 11.5); walk(sim, 1, 0, 2.6);
  check('pushing into a ladder climbs to the roof', Math.abs(c.z - (G + 2)) < 0.02 && c.x > 12, `x ${f(c.x)} z ${f(c.z)} hp ${c.hp}`);
  walk(sim, -1, 0, 2.2);
  check('stepping off above a ladder climbs down unhurt', c.z === G && c.hp === 100 && c.x < 12, `x ${f(c.x)} z ${f(c.z)} hp ${c.hp}`);
  c = put(sim, 13.5, 12.5, G + 2); walk(sim, 0, 1, 1.2);
  check('stepping off a two-storey roof with no ladder lands unhurt', c.z === G && c.hp === 100, `hp ${f(c.hp)}`);
  const up = sim.nav.findPath(8.5, 11.5, G, 13.5, 11.5, G + 2);
  check('navigation routes up the ladder', !!up && up.length > 0 && up[up.length - 1].z === G + 2, `steps ${up?.length}`);
  const down = sim.nav.findPath(13.5, 11.5, G + 2, 8.5, 11.5, G);
  check('navigation routes down the ladder', !!down && down.some(p => p.x === 11.5 && p.y === 11.5), `steps ${down?.length}`);
}

// ---- glass
{
  const build = (w: World) => { for (let y = 4; y < 28; y++) w.set(12, y, G, Shape.Glass, Mat.GlassPane); };
  let sim = room(build);
  let c = put(sim, 10.5, 9.5); walk(sim, 1, 0, 1.0);
  check('glass blocks a character', c.x < 12, `x ${f(c.x)}`);
  c = put(sim, 10.5, 9.5); c.h = 0; c.input.face = 0; c.wp = Wp.Pistol; c.input.fire = true;
  for (let i = 0; i < 30; i++) sim.step();
  c.input.fire = false;
  check('a shot breaks glass', sim.world.getShape(12, 9, G) === Shape.Empty);
  walk(sim, 1, 0, 1.6);
  check('the gap is walkable afterwards', c.x > 13, `x ${f(c.x)}`);
  sim = room(build);
  c = put(sim, 4, 16.5); const car = sim.addCar(1, 4, 15.5, G, 0); sim.enterCar(c, car);
  for (let i = 0; i < 150; i++) { c.input.throttle = 1; sim.step(); }
  check('a car at speed drives through glass', car.x > 13.5 && sim.world.getShape(12, 15, G) === Shape.Empty, `x ${f(car.x)}`);
  sim = room(build);
  sim.explode(11, 20.5, G + 0.3, 2.5, 100, -1, 'grenade');
  check('an explosion breaks nearby glass', sim.world.getShape(12, 20, G) === Shape.Empty && sim.world.getShape(12, 26, G) === Shape.Glass);
}

// ---- sprint, roll, vault
{
  const sim = room(w => { for (let y = 4; y < 28; y++) w.setEdge(14, y, G, 1, Edge.Rail); });
  const c = put(sim, 12.5, 9.5);
  // vault: roll at a rail from either side
  c.input.mx = 1; c.input.my = 0; c.input.face = 0; c.input.roll = true; sim.step(); c.input.roll = false;
  for (let i = 0; i < 40; i++) sim.step();
  check('a roll vaults a rail', c.x > 15.2, `x ${f(c.x)}`);
  for (let i = 0; i < 90; i++) { c.input.mx = 0; sim.step(); }
  c.input.mx = -1; c.input.face = Math.PI; c.input.roll = true; sim.step(); c.input.roll = false;
  for (let i = 0; i < 40; i++) sim.step();
  check('and back again from the other side', c.x < 14.8, `x ${f(c.x)}`);
  c.input.mx = 0;
  // extinguish
  put(sim, 6.5, 20.5); c.burnT = 2.5; c.rollCd = 0; c.stamina = 1;
  c.input.roll = true; sim.step(); c.input.roll = false;
  check('a roll puts out fire', c.burnT === 0);
  // dodge: a burst fired at a character who rolls sideways part-way through
  const run = (roll: boolean) => {
    const s2 = room(() => {});
    const me = put(s2, 10.5, 16.5); me.rollCd = 0; me.stamina = 1;
    const foe = s2.addChar(0, 5.5, 16.5, G); foe.h = 0; foe.input.face = 0; foe.wp = Wp.SMG; foe.ammo[Wp.SMG] = 90; foe.cd = 0;
    for (let i = 0; i < 60; i++) {
      foe.input.fire = true;
      me.input.mx = 0; me.input.my = roll ? 1 : 0; me.input.roll = roll && i === 12;
      s2.step();
    }
    return me.hp;
  };
  const stand = run(false), dodge = run(true);
  check('rolling out of a burst takes less damage than standing in it', dodge > stand + 15, `hp standing ${f(stand)}, rolling ${f(dodge)}`);
}

// ---- props
{
  const P = (type: number, x: number, y: number): PropPlace => ({ type, x, y, z: G, h: 0 });
  const driveAt = (type: number, ticks: number, startX: number, thr = 1) => {
    const sim = room(() => {}, [P(type, 16.5, 10.5)]);
    const c = put(sim, startX, 11.5); const car = sim.addCar(1, startX, 10.5, G, 0); sim.enterCar(c, car);
    let top = 0;
    for (let i = 0; i < ticks; i++) { c.input.throttle = thr; sim.step(); top = Math.max(top, Math.hypot(car.vx, car.vy)); }
    return { car, prop: sim.props[0], top };
  };
  let r = driveAt(PropT.Lamp, 150, 6);
  check('a fast car knocks down a lamp post and keeps going', r.prop.st === 1 && r.car.x > 17 && r.car.hp < CARS[1].hp, `car x ${f(r.car.x)} hp ${f(r.car.hp)} top speed ${f(r.top)}`);
  r = driveAt(PropT.Lamp, 140, 14.6, 0.12);
  check('a slow car is stopped by a lamp post', r.prop.st === 0 && r.car.x < 16.4, `car x ${f(r.car.x)} top speed ${f(r.top)}`);
  r = driveAt(PropT.Planter, 150, 6);
  check('a planter stops a fast car and damages it', r.prop.st === 0 && r.car.x < 16.2 && r.car.hp < CARS[1].hp, `car x ${f(r.car.x)} hp ${f(r.car.hp)}`);
  r = driveAt(PropT.Dumpster, 150, 6);
  check('a dumpster is shoved along', r.prop.st === 0 && r.prop.x > 17.3, `dumpster x ${f(r.prop.x)}`);
  r = driveAt(PropT.FuelBarrel, 150, 6);
  check('a fuel barrel hit at speed explodes', r.prop.st === 2 && r.car.hp < CARS[1].hp - 20, `car hp ${f(r.car.hp)}`);
  // shooting
  const shootAt = (type: number) => {
    const sim = room(() => {}, [P(type, 13.5, 16.5)]);
    const c = put(sim, 10.5, 16.5); const t = sim.addChar(0, 15.2, 16.5, G); t.hp = 500;
    c.h = 0; c.input.face = 0; c.wp = Wp.Pistol; c.cd = 0; c.input.fire = true;
    for (let i = 0; i < 45; i++) sim.step();
    return { prop: sim.props[0], target: t, me: c };
  };
  let q = shootAt(PropT.FuelBarrel);
  check('a shot fuel barrel explodes and hurts those near it', q.prop.st === 2 && q.target.hp < 500, `bystander hp ${f(q.target.hp)}`);
  q = shootAt(PropT.Dumpster);
  check('a dumpster is cover: bullets do not pass', q.target.hp === 500);
  q = shootAt(PropT.Lamp);
  check('bullets pass a lamp post', q.target.hp < 500);
  // walking
  const sim = room(() => {}, [P(PropT.Planter, 13.5, 20.5)]);
  const c = put(sim, 11.5, 20.5); walk(sim, 1, 0, 1.4);
  check('a character cannot walk through a planter', c.x < 13.5 - 0.5 * SIZE + 0.1 || Math.abs(c.y - 20.5) > 0.5 * SIZE - 0.02, `x ${f(c.x)} y ${f(c.y)}`);
}

// ---- bot traversal course: stairs, a one-block gap, a rail
{
  const sim = room(w => {
    // roof A (2 storeys) with a staircase up its west side; roof B across a one-block gap; a rail across roof B
    for (let y = 10; y < 14; y++) { for (let x = 8; x < 12; x++) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); for (let x = 13; x < 20; x++) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 2); }
    w.set(6, 11, G, Shape.StairE, Mat.Stairs); w.set(7, 11, G, Shape.Cube, Mat.Stairs); w.set(7, 11, G + 1, Shape.StairE, Mat.Stairs);
    for (let y = 10; y < 14; y++) w.setEdge(15, y, G + 2, 1, Edge.Rail);
  });
  const c = put(sim, 3.5, 11.5);
  const st = newWalk();
  let jumped = false, rolled = false, t = 0, minZ = 99;
  const goal = { x: 18.5, y: 12.5, z: G + 2 }; // on the far roof, past the rail: the only way is over
  for (; t < 40 * 60; t++) {
    c.input.jump = false; c.input.roll = false; c.input.face = null;
    walkTo(sim, c, st, goal.x, goal.y, goal.z);
    if (c.input.jump) jumped = true;
    if (c.input.roll) rolled = true;
    sim.step(); sim.events.length = 0;
    if (c.x > 12 && c.x < 13) minZ = Math.min(minZ, c.z);
    if (process.env.TRACE && t % 10 === 0) console.log(t, f(c.x), f(c.y), f(c.z), c.hp, c.input.jump, f(c.input.mx), f(c.input.my));
    if (Math.hypot(c.x - goal.x, c.y - goal.y) < 0.6) break;
  }
  const path = sim.nav.findPath(3.5, 11.5, G, goal.x, goal.y, goal.z)!;
  check('the route goes over the roofs (stairs, gap, rail)', path.some(p => p.z === G + 2 && p.x > 13), `steps ${path.length}`);
  check('a bot completes the course', Math.hypot(c.x - goal.x, c.y - goal.y) < 0.6 && c.hp === 100, `reached in ${(t / 60).toFixed(1)}s at ${f(c.x)},${f(c.y)},${f(c.z)} hp ${c.hp}`);
  check('it jumped the gap without falling in', jumped && minZ > G + 1.5, `lowest height over the gap ${f(minZ)}`);
  check('it rolled over the rail', rolled);
}

// ---- grate, ceiling, zones, grip
{
  const sim = room(w => {
    for (let y = 10; y < 13; y++) for (let x = 10; x < 13; x++) w.set(x, y, G + 2, Shape.Grate, Mat.GrateMesh);
    w.zones.push({ type: 'interior', name: 'Test shed', x0: 10, y0: 10, x1: 12, y1: 12, l0: G, l1: G + 2 });
    w.set(20, 20, G - 1, Shape.Cube, Mat.Grass);
  });
  const w = sim.world;
  const c = put(sim, 8.5, 11.5); walk(sim, 1, 0, 1.6);
  check('character walks under a grate two levels up', c.x > 11.5 && c.z === G, `x ${f(c.x)} z ${f(c.z)}`);
  check('ceiling() finds the grate overhead', w.ceiling(11.5, 11.5, G) === G + 2, String(w.ceiling(11.5, 11.5, G)));
  check('ceiling() is open sky elsewhere', w.ceiling(5.5, 5.5, G) === Infinity);
  check('a grate can be stood on', w.surface(11.5, 11.5, G + 3.4) === G + 3);
  check('zoneAt() finds the interior zone', w.zoneAt(11.5, 11.5, G, 'interior')?.name === 'Test shed' && w.zoneAt(5, 5, G, 'interior') === null);
  check('grip table: road > grass > sand', gripOf(Mat.Road) > gripOf(Mat.Grass) && gripOf(Mat.Grass) > gripOf(Mat.Sand), `${gripOf(Mat.Road)} ${gripOf(Mat.Grass)} ${gripOf(Mat.Sand)}`);
  check('matAt() reads the top material', w.matAt(20.5, 20.5, G) === Mat.Grass);
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
