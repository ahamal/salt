// Sloping ground: slope cells under people, cars, shots, props, the walking routes and the map file.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Car, KIND_PLAYER, PropPlace, PK_BULLET } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { PropT } from '../src/sim/data/props';
import { Rng } from '../src/sim/rng';
import { heightfield } from '../src/map/heightfield';
import { encodeMap, decodeMap } from '../src/map/format';
import type { GameMap } from '../src/sim/gamemap';

const G = 3, N = 48;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const f = (n: number) => n.toFixed(3);
function world(build: (w: World) => void): World {
  const w = new World(N, N, 12, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  build(w);
  return w;
}
function mapOf(w: World, props: PropPlace[] = []): GameMap {
  return { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 2.5, y: 2.5, z: G }], spots: [], paveCells: [], props };
}
function make(build: (w: World) => void, props: PropPlace[] = []): Sim {
  const sim = new Sim(mapOf(world(build), props), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
  sim.humanChar()!.invulnT = 0;
  return sim;
}
function put(sim: Sim, x: number, y: number, z = G): Char {
  const c = sim.humanChar()!;
  c.x = x; c.y = y; c.z = z; c.vx = c.vy = c.vz = 0; c.grounded = true; c.climb = 0; c.hp = 100; c.fallFrom = z;
  return c;
}
function walk(sim: Sim, mx: number, my: number, secs: number) {
  const c = sim.humanChar()!;
  for (let i = 0; i < Math.round(secs * 60); i++) { c.input.mx = mx; c.input.my = my; c.input.face = Math.atan2(my, mx); sim.step(); sim.events.length = 0; }
  c.input.mx = c.input.my = 0;
}
function driven(sim: Sim, type: number, x: number, y: number, h: number): { car: Car; d: Char } {
  const car = sim.addCar(type, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9;
  sim.enterCar(d, car);
  return { car, d };
}
/** A slope rising east from x = 20 at the given grade to `top` blocks above the street, then level; across the whole room. */
const bank = (grade: number, top: number) => (w: World) => heightfield(w, 20, 4, 43, 43, x => G + Math.max(0, Math.min(top, (x - 20) * grade)), { mat: Mat.Grass, floor: G });
const DOME_R = 6, DOME_H = 4;
const domeH = (x: number, y: number) => { const d = Math.hypot(x - 24, y - 24) / DOME_R; return G + (d < 1 ? DOME_H * Math.sqrt(1 - d * d) : 0); };
const dome = (w: World) => heightfield(w, 16, 16, 31, 31, domeH, { mat: Mat.Whitewash, floor: G });

// ---- 1, 2: one cell
{
  const w = world(w2 => w2.setSlope(10, 10, G, 0.25, 0.5, 1, 0.125, Mat.Grass));
  let worst = 0, solidOk = true;
  for (let j = 0; j < 5; j++) for (let k = 0; k < 5; k++) {
    const fx = 0.1 + k * 0.2, fy = 0.1 + j * 0.2;
    const want = G + 0.25 * (1 - fx) * (1 - fy) + 0.5 * fx * (1 - fy) + 1 * fx * fy + 0.125 * (1 - fx) * fy;
    worst = Math.max(worst, Math.abs(w.surface(10 + fx, 10 + fy, G + 2) - want));
    if (!w.solidAt(10 + fx, 10 + fy, want - 0.01) || w.solidAt(10 + fx, 10 + fy, want + 0.01)) solidOk = false;
  }
  check('a slope cell\'s surface lies between its four corners', worst < 1e-9, `worst error ${worst.toExponential(1)}`);
  check('it is solid just under the surface and open just over it', solidOk);
}

// ---- 3: a dome taller than one level is one unbroken surface
{
  const w = world(dome);
  const r = new Rng(5);
  // what the height field should be: the samples at the cell corners, joined up
  const q = (v: number) => Math.round(v * 32) / 32;
  let worst = 0, worstSphere = 0, n = 0;
  for (let k = 0; k < 400; k++) {
    const a = r.next() * Math.PI * 2, d = r.next() * 5.95;
    const x = 24 + Math.cos(a) * d, y = 24 + Math.sin(a) * d;
    const cx = Math.floor(x), cy = Math.floor(y), fx = x - cx, fy = y - cy;
    const want = q(domeH(cx, cy)) * (1 - fx) * (1 - fy) + q(domeH(cx + 1, cy)) * fx * (1 - fy) + q(domeH(cx + 1, cy + 1)) * fx * fy + q(domeH(cx, cy + 1)) * (1 - fx) * fy;
    const got = w.surface(x, y, 11.9);
    worst = Math.max(worst, Math.abs(got - want));
    if (d < 4) { worstSphere = Math.max(worstSphere, Math.abs(got - domeH(x, y))); n++; }
  }
  check('a dome four levels high is one surface, with no steps where it crosses a level', worst < 1e-6, `worst error ${worst.toExponential(1)} over 400 points`);
  check('and it follows the true dome closely away from its rim', worstSphere < 0.06, `worst ${f(worstSphere)} over ${n} points`);
}

// ---- 4, 5, 6: people
{
  const sim = make(bank(0.5, 3));
  const c = put(sim, 18.5, 24.5);
  walk(sim, 1, 0, 6);
  check('a person walks up a slope of 1 in 2 to the top', c.x > 27 && Math.abs(c.z - (G + 3)) < 0.02, `x ${f(c.x)} z ${f(c.z)}`);
}
{
  const sim = make(bank(1.3, 4));
  const c = put(sim, 18.5, 24.5);
  walk(sim, 1, 0, 5);
  check('a person cannot walk up a slope steeper than a stair', c.x < 20.3 && c.z < G + 0.4, `x ${f(c.x)} z ${f(c.z)}`);
}
{
  const sim = make(bank(1.4, 5));
  const c = put(sim, 22.5, 24.5, G + 3.5);
  walk(sim, 0, 0, 4);
  check('somebody set down on a slope too steep to stand on slides to its foot', c.x < 20.3 && Math.abs(c.z - G) < 0.3 && !c.dead, `x ${f(c.x)} z ${f(c.z)}`);
}

// ---- 7, 8, 9: cars
{
  const sim = make(bank(0.5, 2));
  const { car, d } = driven(sim, 1, 14, 24.5, 0);
  for (let i = 0; i < 600 && car.x < 30; i++) { d.input.throttle = 0.5; sim.step(); sim.events.length = 0; }
  check('a car drives up a slope of 1 in 2 and over its top', car.x >= 30 && Math.abs(car.z - (G + 2)) < 0.05, `x ${f(car.x)} z ${f(car.z)}`);
}
for (const deg of [0, 30, 60]) {
  const sim = make(bank(1.3, 5));
  const h = (deg * Math.PI) / 180;
  const { car, d } = driven(sim, 1, 15, 24.5, h);
  const def = CARS[car.type];
  let deepest = -9, maxZ = 0;
  for (let i = 0; i < 180; i++) {
    d.input.throttle = 1; sim.step(); sim.events.length = 0;
    // the body's furthest reach east, past the foot of the slope
    const reach = car.x + Math.abs(Math.cos(car.h)) * def.len / 2 + Math.abs(Math.sin(car.h)) * def.wid / 2 - 20;
    if (reach > deepest) deepest = reach;
    if (car.z > maxZ) maxZ = car.z;
  }
  check(`a car is stopped by a slope too steep to drive, head on at ${deg} degrees`, deepest < 0.04 && maxZ < G + 0.1, `deepest ${f(deepest)} highest ${f(maxZ - G)}`);
}
{
  // a broad gentle hill, crossed corner to corner
  const sim = make(w => heightfield(w, 8, 8, 40, 40, (x, y) => G + 2.4 * Math.max(0, 1 - Math.hypot(x - 24, y - 24) / 12), { mat: Mat.Grass, floor: G }));
  const { car, d } = driven(sim, 1, 8, 10, Math.atan2(26, 30));
  let top = 0, low = 99, started = false, peak = 0;
  for (let i = 0; i < 1200 && car.x < 38; i++) {
    const sp = Math.hypot(car.vx, car.vy);
    d.input.throttle = sp < 3 ? 1 : 0.0001; sim.step(); sim.events.length = 0;
    if (sp >= 2.9) started = true;
    if (started) { top = Math.max(top, sp); low = Math.min(low, sp); }
    peak = Math.max(peak, car.z);
  }
  check('a car crosses a gentle hill without catching on the joins in it', started && low > top * 0.9 && car.x >= 38 && peak > G + 1.5, `speed ${f(low)} to ${f(top)}, climbed ${f(peak - G)}`);
}

// ---- 10, 11, 12: falling, shots, props
{
  const sim = make(dome);
  const c = put(sim, 26.2, 25.1, G + 8);
  c.grounded = false; c.fallFrom = c.z; c.invulnT = 1e9;
  let landed = -1;
  for (let i = 0; i < 240 && landed < 0; i++) { sim.step(); sim.events.length = 0; if (c.grounded) landed = Math.abs(c.z - sim.world.surface(c.x, c.y, c.z + 0.5)); }
  check('somebody dropped on to a dome lands on its surface', landed >= 0 && landed < 0.02, `off by ${f(landed)}`);
}
{
  const sim = make(dome);
  const c = put(sim, 12.5, 24.5);
  let hit: { x: number; y: number; z: number } | null = null;
  sim.addProj(PK_BULLET, c.x + 0.4, c.y, G + 1.5, 0, 24, 2, 10, 0, c.id, -1);
  for (let i = 0; i < 120 && !hit; i++) { sim.step(); for (const e of sim.events) if (e.t === 'hit') hit = e; sim.events.length = 0; }
  // the true dome at that height: where a level line 1.5 up meets it
  const want = 24 - DOME_R * Math.sqrt(1 - (1.5 / DOME_H) ** 2);
  check('a bullet fired at a dome stops at its surface', !!hit && Math.abs(hit.x - want) < 0.45, hit ? `hit at x ${f(hit.x)}, the dome is at ${f(want)}` : 'no hit');
}
{
  const sim = make(bank(0.2, 2), [{ type: PropT.Barrel, x: 24.5, y: 24.5, z: G + 3, h: 0 }]);
  const p = sim.props[0];
  p.vz = -0.01;
  for (let i = 0; i < 300; i++) { sim.step(); sim.events.length = 0; }
  const g = sim.world.surface(p.x, p.y, p.z + 0.4);
  check('a barrel dropped on a gentle slope comes to rest on it', Math.abs(p.z - g) < 0.02 && Math.hypot(p.vx, p.vy) < 0.01, `z ${f(p.z)} ground ${f(g)}`);
}
{
  const sim = make(bank(0.5, 3), [{ type: PropT.Barrel, x: 24.5, y: 24.5, z: G + 2.25, h: 0 }]);
  const p = sim.props[0];
  for (let i = 0; i < 600; i++) { sim.step(); sim.events.length = 0; }
  check('a barrel on a steep slope rolls to the bottom', p.x < 20.6 && Math.abs(p.z - G) < 0.3, `x ${f(p.x)} z ${f(p.z)}`);
}

// ---- 13: walking routes
{
  const w = world(w2 => {
    heightfield(w2, 8, 8, 20, 20, (x, y) => G + 3 * Math.max(0, 1 - Math.hypot(x - 14, y - 14) / 6), { mat: Mat.Grass, floor: G }); // 1 in 2
    heightfield(w2, 28, 8, 40, 20, (x, y) => G + Math.min(4, 9 * Math.max(0, 1 - Math.hypot(x - 34, y - 14) / 6)), { mat: Mat.Grass, floor: G }); // 3 in 2, flat on top
  });
  const nav = new Nav(w);
  const top1 = w.surface(14.5, 14.5, 11), top2 = w.surface(34.5, 14.5, 11);
  const p1 = nav.findPath(4.5, 14.5, G, 14.5, 14.5, top1), p2 = nav.findPath(24.5, 14.5, G, 34.5, 14.5, top2);
  const end = (p: { x: number; y: number; z: number }[] | null) => (p && p.length ? p[p.length - 1] : null);
  const e1 = end(p1), e2 = end(p2);
  check('there is a way on foot to the top of a gentle hill', !!e1 && Math.abs(e1.x - 14.5) < 0.6 && Math.abs(e1.z - top1) < 0.3, e1 ? `ends at ${f(e1.x)}, ${f(e1.y)}, ${f(e1.z)}` : 'no path');
  check('and none up one too steep to climb', !e2 || e2.z < top2 - 1, e2 ? `ends at z ${f(e2.z)}, the top is ${f(top2)}` : 'no path');
}

// ---- 14: seeing and shooting across a hillside
{
  const sim = make(bank(0.5, 4));
  const a = put(sim, 21.5, 24.5, G + 0.75);
  const b = sim.addChar(KIND_PLAYER, 24.5, 24.5, G + 2.25); b.invulnT = 0; b.hp = 100;
  check('two people on a hillside a level and a half apart see each other', sim.sees(a.x, a.y, a.z, b.x, b.y, b.z), `heights ${f(a.z)} and ${f(b.z)}`);
  for (let i = 0; i < 90; i++) { a.input.face = 0; a.input.fire = true; sim.step(); sim.events.length = 0; }
  check('and a shot fired up the slope reaches the one above', b.hp < 100, `hp ${b.hp}`);
  const sim2 = make(w => heightfield(w, 18, 18, 30, 30, (x, y) => G + 3 * Math.max(0, 1 - Math.hypot(x - 24, y - 24) / 6), { mat: Mat.Grass, floor: G }));
  const s2 = sim2.world;
  const za = s2.surface(20.5, 24.5, 11), zb = s2.surface(27.5, 24.5, 11);
  check('but not through the hill between them', !sim2.sees(20.5, 24.5, za, 27.5, 24.5, zb), `both at ${f(za)}, the top is ${f(s2.surface(24, 24, 11))}`);
}

// ---- 15: the map file
{
  const m = mapOf(world(w => { dome(w); w.set(40, 40, G, Shape.DiagNE, Mat.Wall, 2); }));
  const a = encodeMap('slopes', m), b = encodeMap('slopes', m);
  const same = (p: ArrayLike<number>, q: ArrayLike<number>) => { if (p.length !== q.length) return false; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return false; return true; };
  const d = decodeMap(a);
  check('a map with slopes encodes to the same bytes twice', same(a, b), `${a.length} bytes`);
  check('and reads back with every corner as it was', same(m.world.shape, d.world.shape) && !!d.world.corner && same(m.world.corner!, d.world.corner) && d.world.diag);
  const flat = mapOf(world(() => {}));
  check('a map without slopes carries no slope data', !decodeMap(encodeMap('flat', flat)).world.corner);
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
