// Free-form solids: buildings at any angle, ramps, domes and tent roofs, against people, cars,
// shots, the walking routes and the map file. See docs/archive/FREEFORM.md.
import { World, Shape, Mat, Solid, TOP_PLANE, TOP_DOME, TOP_TENT, inSolid } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Car, KIND_PLAYER, PK_BULLET } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { CHAR_R } from '../src/sim/tuning';
import { polyNear } from '../src/sim/collide';
import { encodeMap, decodeMap } from '../src/map/format';
import { City } from '../src/map/city';
import { mandap, MANDAP } from '../src/map/mandap';
import { dhara, DHARA, REST as DHARA_REST } from '../src/map/dhara';
import { chowk, CHOWK } from '../src/map/chowk';
import { Houses, VERANDA, STEP_UP, BALCONY } from '../src/map/houses';
import type { GameMap } from '../src/sim/gamemap';

const G = 3, N = 64;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const f = (n: number) => n.toFixed(3);
function world(build: (w: World) => void): World {
  const w = new World(N, N, 12, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  build(w); w.indexSolids();
  return w;
}
const mapOf = (w: World): GameMap => ({ world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 2.5, y: 2.5, z: G }], spots: [], paveCells: [], props: [] });
function make(build: (w: World) => void): Sim {
  const sim = new Sim(mapOf(world(build)), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
  sim.humanChar()!.invulnT = 0;
  return sim;
}
function put(sim: Sim, x: number, y: number, z = G): Char {
  const c = sim.humanChar()!;
  c.x = x; c.y = y; c.z = z; c.vx = c.vy = c.vz = 0; c.grounded = true; c.climb = 0; c.hp = 100; c.fallFrom = z;
  return c;
}
function driven(sim: Sim, type: number, x: number, y: number, h: number): { car: Car; d: Char } {
  const car = sim.addCar(type, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9;
  sim.enterCar(d, car);
  return { car, d };
}
/** A rectangle of length len and width wid, centred at (cx, cy), turned by ang. */
const rect = (cx: number, cy: number, len: number, wid: number, ang: number) => { const c = Math.cos(ang), s = Math.sin(ang), px: number[] = [], py: number[] = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { px.push(cx + (c * a * len) / 2 - (s * b * wid) / 2); py.push(cy + (s * a * len) / 2 + (c * b * wid) / 2); } return { px, py }; };
/** How far a point is inside a convex polygon (negative: outside). */
const depth = (s: Solid, x: number, y: number) => { let d = 1e9; const n = s.px.length; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = s.px[i] - s.px[j], ey = s.py[i] - s.py[j]; d = Math.min(d, (ex * (y - s.py[j]) - ey * (x - s.px[j])) / Math.hypot(ex, ey)); } return d; };
const deg = (a: number) => (a * Math.PI) / 180;

// ---- the shapes themselves
{
  const w = world(w2 => {
    w2.addSolid({ ...rect(12, 12, 6, 4, deg(27)), z0: G, z1: G + 3, mat: Mat.Brick });
    w2.addSolid({ ...rect(24, 12, 6, 2, deg(-40)), z0: G, z1: G, top: TOP_PLANE, a: Math.cos(deg(-40)) * 0.5, b: Math.sin(deg(-40)) * 0.5, cx: 24 - Math.cos(deg(-40)) * 3, cy: 12 - Math.sin(deg(-40)) * 3, mat: Mat.Stone });
    const cx = 40, cy = 14, R = 6, px: number[] = [], py: number[] = [];
    for (let k = 0; k < 24; k++) { px.push(cx + Math.cos((k / 24) * Math.PI * 2) * R); py.push(cy + Math.sin((k / 24) * Math.PI * 2) * R); }
    w2.addSolid({ px, py, z0: G, z1: G, top: TOP_DOME, cx, cy, r: R, h: R, mat: Mat.Whitewash });
    w2.addSolid({ ...rect(12, 30, 6, 4, deg(15)), z0: G, z1: G + 2, top: TOP_TENT, cx: 12, cy: 30, h: 1.5, mat: Mat.Tile });
  });
  const S = w.solids;
  check('a flat-topped solid at an angle: its top inside, the street outside, solid within', w.surface(12, 12, 11) === G + 3 && w.surface(16.5, 12, 11) === G && w.solidAt(12, 12, G + 1) && !w.solidAt(12, 12, G + 3.1) && !w.solidAt(16.5, 12, G + 1), `corners ${S[0].px.map(f).join(' ')}`);
  let worst = 0;
  for (let t = 0.05; t < 1; t += 0.1) { const x = 24 + Math.cos(deg(-40)) * (t * 6 - 3), y = 12 + Math.sin(deg(-40)) * (t * 6 - 3); worst = Math.max(worst, Math.abs(w.surface(x, y, 11) - (G + t * 3))); }
  check('a ramp in any direction rises evenly along itself', worst < 0.02, `worst error ${f(worst)}`);
  worst = 0;
  for (let k = 0; k < 200; k++) { const a = k * 2.399, d = (k % 20) * 0.28, x = 40 + Math.cos(a) * d, y = 14 + Math.sin(a) * d; worst = Math.max(worst, Math.abs(w.surface(x, y, 11.9) - (G + Math.sqrt(36 - d * d)))); }
  check('a dome is a true half sphere', worst < 0.01, `worst error ${f(worst)} over 200 points`);
  check('a tent roof rises from the walls to its point', Math.abs(w.surface(12, 30, 11) - (G + 3.5)) < 0.02 && Math.abs(w.surface(S[3].px[0] * 0.98 + 12 * 0.02, S[3].py[0] * 0.98 + 30 * 0.02, 11) - (G + 2)) < 0.06, `${f(w.surface(12, 30, 11))} at the point`);
  check('a map with no solids carries none', new World(8, 8, 4, 1).sN === null);
}

// ---- people against a building at an angle
for (const a of [17, 33, 61]) {
  const sim = make(w => { w.addSolid({ ...rect(32, 30, 14, 6, deg(a)), z0: G, z1: G + 3, mat: Mat.Brick }); });
  const s = sim.world.solids[0], c = put(sim, 32, 40);
  let deepest = -9;
  const start = { x: c.x, y: c.y };
  for (const [mx, my, secs] of [[0, -1, 3], [1, -1, 3], [-1, -0.2, 4], [1, 0.3, 3]] as const)
    for (let i = 0; i < secs * 60; i++) { c.input.mx = mx; c.input.my = my; c.input.face = Math.atan2(my, mx); sim.step(); sim.events.length = 0; deepest = Math.max(deepest, depth(s, c.x, c.y) + CHAR_R); }
  check(`a person never gets into a wall standing at ${a} degrees, and slides along it`, deepest < 0.012 && Math.hypot(c.x - start.x, c.y - start.y) > 2, `deepest ${f(deepest)}, moved ${f(Math.hypot(c.x - start.x, c.y - start.y))}`);
}
{
  const sim = make(w => { w.addSolid({ ...rect(32, 30, 14, 6, deg(33)), z0: G, z1: G + 3, mat: Mat.Brick }); });
  const s = sim.world.solids[0], c = put(sim, 32, 42);
  let hit: { x: number; y: number } | null = null;
  sim.addProj(PK_BULLET, c.x, c.y, G + 0.5, -Math.PI / 2, 24, 2, 10, 0, c.id, -1);
  for (let i = 0; i < 60 && !hit; i++) { sim.step(); for (const e of sim.events) if (e.t === 'hit') hit = e; sim.events.length = 0; }
  check('a bullet stops at the wall\'s face', !!hit && Math.abs(depth(s, hit.x, hit.y)) < 0.45, hit ? `${f(depth(s, hit.x, hit.y))} past the face` : 'no hit');
}

// ---- cars against a building at an angle
{
  let worst = -9, at = 0;
  for (let k = 0; k < 8; k++) {
    const a = 11 + k * 22;
    const sim = make(w => { w.addSolid({ ...rect(32, 28, 16, 6, deg(a)), z0: G, z1: G + 3, mat: Mat.Brick }); });
    const s = sim.world.solids[0];
    const { car, d } = driven(sim, 1, 32, 44, -Math.PI / 2 + (k % 3 - 1) * 0.4);
    const def = CARS[car.type];
    for (let i = 0; i < 240; i++) {
      d.input.throttle = 1; d.input.steer = i > 120 ? 0.5 : 0; sim.step(); sim.events.length = 0;
      for (let q = 0; q < 4; q++) {
        const sl = q & 1 ? 1 : -1, sw = q & 2 ? 1 : -1;
        const dd = depth(s, car.x + Math.cos(car.h) * sl * def.len / 2 - Math.sin(car.h) * sw * def.wid / 2, car.y + Math.sin(car.h) * sl * def.len / 2 + Math.cos(car.h) * sw * def.wid / 2);
        if (dd > worst) { worst = dd; at = a; }
      }
    }
  }
  check('a car driven at walls at eight angles does not sink into them', worst < 0.035, `deepest ${f(worst)}, at ${at} degrees`);
}
{
  // a row of twenty houses along a gently bending front, each sharing its side walls with the next
  const front = (x: number) => 20 + 1.6 * Math.sin(x * 0.11);
  const row = (w: World) => { for (let k = 0; k < 20; k++) { const x0 = 8 + k * 2.4, x1 = x0 + 2.4; w.addSolid({ px: [x0, x1, x1, x0], py: [front(x0) - 5, front(x1) - 5, front(x1), front(x0)], z0: G, z1: G + 3 + (k % 3), mat: Mat.Brick }); } };
  const scrape = (build: (w: World) => void, y0: number) => {
    const sim = make(build);
    const { car, d } = driven(sim, 1, 9.5, y0, 0);
    let low = 99, started = false, i = 0, worst = -9;
    for (; i < 1200 && car.x < 54; i++) {
      const sp = Math.hypot(car.vx, car.vy), want = Math.atan(1.6 * 0.11 * Math.cos((car.x + 1.5) * 0.11)) - 0.12;
      let err = (build === row ? want : -0.12) - car.h; err = Math.atan2(Math.sin(err), Math.cos(err));
      d.input.throttle = 1; d.input.steer = Math.max(-1, Math.min(1, err * 4)); sim.step(); sim.events.length = 0;
      if (sp > 3) started = true;
      if (started) low = Math.min(low, sp);
      for (const s of sim.world.solids) worst = Math.max(worst, depth(s, car.x + Math.cos(car.h), car.y + Math.sin(car.h)));
    }
    return { low: started ? low : 0, ok: car.x >= 54, worst };
  };
  const bent = scrape(row, front(9.5) + 0.75);
  const straight = scrape(w => { for (let x = 4; x < 60; x++) for (let l = G; l < G + 2; l++) w.set(x, 19, l, Shape.Cube, Mat.Wall, 2); }, 20.75);
  const shared = (() => { const w = world(row); let n = 0; for (const s of w.solids) for (const b of s.shared!) if (b) n++; return n; })();
  check('side walls between the houses of a row are known to be shared', shared >= 30, `${shared} shared sides`);
  check('a car scraping along a bending row of houses does not catch on the joins', bent.ok && straight.ok && bent.low > straight.low * 0.8 && bent.worst < 0.05, `slowest ${f(bent.low)} against ${f(straight.low)} along a straight wall`);
}

// ---- the veranda of a bazaar house: up its step, along under its balcony, and on top of that
{
  const c = new City(N, N, 12, 1, G), Y = 30; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) c.w.set(x, y, l, Shape.Cube, Mat.Stone);
  new Houses(c).row({ x: 41, y: Y, turn: 180, bazaar: true, lots: [['gable', 3, 4, 5], ['gable', 3, 4, 5]] }); c.w.indexSolids();
  const w = c.w, sim = new Sim(mapOf(w), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 }), mid = Y - VERANDA + 0.3;
  const go = (x: number, y: number, z: number, mx: number, my: number, steps: number) => { const p = put(sim, x, y, z); p.invulnT = 1e9; for (let i = 0; i < steps; i++) { p.input.mx = mx; p.input.my = my; sim.step(); sim.events.length = 0; } return p; };
  let p = go(39.5, Y + 1.5, G, 0, -1, 90); check('somebody walks in between the posts and up on to the step, as far as the shop', Math.abs(p.z - G - STEP_UP) < 0.02 && p.y < Y - 0.3 && p.y > Y - VERANDA, `at ${f(p.y - Y)} from the front, ${f(p.z - G)} up`);
  p = go(40.2, mid, G + STEP_UP, -1, 0, 100); check('and along it, from one house to the next', p.x < 34.5 && Math.abs(p.z - G - STEP_UP) < 0.02, `to x ${f(p.x)}`);
  p = go(39, mid, G + BALCONY, 0, 1, 60); check('on the balcony, the rail stops them', p.z > G + 1 && p.y < Y, `at ${f(p.y - Y)}, ${f(p.z - G)} up`);
  p = go(40, mid, G + BALCONY, 1, 0, 60); check('and the rail across its end', p.z > G + 1 && p.x < 41, `at x ${f(p.x)}, ${f(p.z - G)} up`);
}

// ---- a chowk (docs/NEW_CHOWK.md): in through its passages, into its halls, round its court
{
  const c = new City(N, N, 16, 1, G); c.land({ x0: 0, y0: 0, x1: N - 1, y1: N - 1 }, G, Mat.Stone); chowk(c, { x0: 20, y0: 16, x1: 35, y1: 27 }); c.w.indexSolids(); const { sill } = CHOWK;
  const go = (x: number, y: number, z: number, mx: number, my: number, steps: number) => { const s = new Sim(mapOf(c.w), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 }), p = put(s, x, y, z); p.invulnT = 1e9; for (let i = 0; i < steps; i++) { p.input.mx = mx; p.input.my = my; s.step(); s.events.length = 0; } return p; };
  let p = go(28, 34, G, 0, -1, 200); check('chowk: in from the street by the passage under the front, across to the shrine', p.y < 23.5 && p.y > 22, `to y ${f(p.y)}`);
  p = go(33.8, 11, G, 0, 1, 120); check('and in by the one at the back', p.y > 17, `to y ${f(p.y)}`);
  p = go(33, 22, G, 1, 0, 90); check('up into the hall between its pillars, as far as its wall', p.x > 36.4 && p.x < 37 && Math.abs(p.z - G - sill) < 0.02, `to x ${f(p.x)}, ${f(p.z - G)} up`);
  p = go(36.6, 22, G + sill, 0, 1, 90); check('and along inside it', p.y > 23.8 && Math.abs(p.z - G - sill) < 0.02, `to y ${f(p.y)}`);
  p = go(24, 20, G, 0, -1, 90); check('nobody walks through a wall', p.y > 16 && p.y < 16.6, `to y ${f(p.y)}`);
}

// ---- a public dhunge dhara: down its broad stair to the water, up again, out by the narrow stair in the corner, and into a rest house
{
  const c = new City(N, N, 16, 1, G); c.land({ x0: 0, y0: 0, x1: N - 1, y1: N - 1 }, G, Mat.Stone); dhara(c, 20, 16); c.w.indexSolids();
  const go = (x: number, y: number, z: number, mx: number, my: number, steps: number) => { const s = new Sim(mapOf(c.w), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 }), p = put(s, x, y, z); p.invulnT = 1e9; for (let i = 0; i < steps; i++) { p.input.mx = mx; p.input.my = my; s.step(); s.events.length = 0; } return p; };
  let p = go(27.6, 31, G, 0, -1, 160); check('dhunge dhara: down the broad stair, between the rest houses, to the stone floor', Math.abs(p.z - G - DHARA.floor) < 0.25 && p.y < 21, `at ${f(p.y - 16)}, ${f(p.z - G)} up`);
  p = go(27.6, 24, G + DHARA.floor, 0, 1, 160); check('and up it again to the street', Math.abs(p.z - G) < 0.02 && p.y > 29, `at ${f(p.y - 16)}, ${f(p.z - G)} up`);
  p = go(26.5, 27, G + DHARA.terrace, -1, 0, 60); check('off the landing of the stair on to the terrace', p.x < 24.5 && Math.abs(p.z - G - DHARA.terrace) < 0.02, `at ${f(p.x - 20)}, ${f(p.z - G)} up`);
  p = go(20.45, 22, G + DHARA.bench, 0, -1, 100); check('from the bench up the narrow stair in the corner to the street', p.z > G - 0.02 && p.y < 17.2, `at ${f(p.y - 16)}, ${f(p.z - G)} up`);
  p = go(26, 31, G, -1, 0, 60); check('on to the floor of a rest house', Math.abs(p.z - G - DHARA_REST.floor) < 0.02 && p.x < 24, `at ${f(p.x - 20)}, ${f(p.z - G)} up`);
}

// ---- the Kasthamandap: in up its steps, through under its roof between the corner rooms and out the other side
{
  const c = new City(N, N, 16, 1, G); c.land({ x0: 0, y0: 0, x1: N - 1, y1: N - 1 }, G, Mat.Stone); mandap(c, 26, 26); c.w.indexSolids(); const floor = MANDAP.steps[1][1];
  const go = (x: number, y: number, mx: number, my: number, steps: number) => { const s = new Sim(mapOf(c.w), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 }), p = put(s, x, y, G); p.invulnT = 1e9; let top = 0; for (let i = 0; i < steps; i++) { p.input.mx = mx; p.input.my = my; s.step(); s.events.length = 0; top = Math.max(top, p.z - G); } return { p, top }; };
  let r = go(26.75, 34, 0, -1, 260); check('kasthamandap: up its steps, past the shrine and out at the far side', r.p.y < 19.5 && Math.abs(r.top - floor) < 0.02, `to ${f(r.p.y - 26)}, highest ${f(r.top)}`);
  r = go(34, 25.25, -1, 0, 260); check('and across it the other way', r.p.x < 19.5, `to ${f(r.p.x - 26)}`);
  r = go(29.5, 34, 0, -1, 200); check('the corner rooms are not walked through', r.p.y > 30.8, `to ${f(r.p.y - 26)}`);
}

// ---- ramps and roofs
{
  const build = (w: World) => {
    w.addSolid({ ...rect(30, 30, 8, 6, deg(20)), z0: G, z1: G + 2, mat: Mat.Brick });
    // a stair against its west end, two blocks wide, rising along the building's own line
    const c = Math.cos(deg(20)), s = Math.sin(deg(20));
    w.addSolid({ ...rect(30 - c * 6, 30 - s * 6, 4, 2, deg(20)), z0: G, z1: G, top: TOP_PLANE, a: c * 0.5, b: s * 0.5, cx: 30 - c * 8, cy: 30 - s * 8, mat: Mat.Stone });
  };
  const sim = make(build);
  const c = put(sim, 30 - Math.cos(deg(20)) * 10, 30 - Math.sin(deg(20)) * 10);
  for (let i = 0; i < 400 && depth(sim.world.solids[0], c.x, c.y) < 1.5; i++) { c.input.mx = Math.cos(deg(20)); c.input.my = Math.sin(deg(20)); c.input.face = deg(20); sim.step(); sim.events.length = 0; }
  check('a person walks up a stair set at an angle and on to the roof', Math.abs(c.z - (G + 2)) < 0.02 && depth(sim.world.solids[0], c.x, c.y) > 0, `at ${f(c.x)}, ${f(c.y)}, height ${f(c.z)}`);
  const nav = sim.nav, p = nav.findPath(20, 40, G, 31, 30.4, G + 2);
  const e = p && p.length ? p[p.length - 1] : null;
  check('the walking routes lead up it', !!e && Math.abs(e.z - (G + 2)) < 0.05, e ? `ends at ${f(e.x)}, ${f(e.y)}, ${f(e.z)}` : 'no path');
  const s2 = make(build);
  const { car, d } = driven(s2, 12, 30 - Math.cos(deg(20)) * 12, 30 - Math.sin(deg(20)) * 12, deg(20));
  for (let i = 0; i < 240 && car.z < G + 1.9; i++) { d.input.throttle = 0.6; s2.step(); s2.events.length = 0; }
  check('and a motorbike rides up it', car.z > G + 1.9, `height ${f(car.z)}`);
}
{
  const dome = (w: World) => { const px: number[] = [], py: number[] = []; for (let k = 0; k < 24; k++) { px.push(32 + Math.cos((k / 24) * Math.PI * 2) * 6); py.push(32 + Math.sin((k / 24) * Math.PI * 2) * 6); } w.addSolid({ px, py, z0: G, z1: G, top: TOP_DOME, cx: 32, cy: 32, r: 6, h: 6, mat: Mat.Whitewash }); };
  const sim = make(dome);
  const c = put(sim, 22, 32);
  for (let i = 0; i < 300; i++) { c.input.mx = 1; c.input.my = 0; sim.step(); sim.events.length = 0; }
  check('nobody walks up the side of a dome', c.z < G + 0.4 && c.x < 26.3, `x ${f(c.x)} height ${f(c.z - G)}`);
  const c2 = put(sim, 26.5, 32, sim.world.surface(26.5, 32, 11.9));
  for (let i = 0; i < 300; i++) { c2.input.mx = 0; sim.step(); sim.events.length = 0; }
  check('and somebody set on its steep part slides off', c2.z < G + 0.05 && !c2.dead, `x ${f(c2.x)} height ${f(c2.z - G)}`);
  const s3 = make(dome);
  const { car, d } = driven(s3, 1, 20, 32, 0);
  let far = 0;
  for (let i = 0; i < 200; i++) { d.input.throttle = 1; s3.step(); s3.events.length = 0; far = Math.max(far, car.x + CARS[car.type].len / 2); }
  check('a car is stopped at its foot', far < 26.06 && car.z < G + 0.05, `nose reached ${f(far)}, the dome begins at 26`);
}

// ---- lanes at any angle
for (const a of [0, 17, 33, 45]) {
  // two long buildings with a lane two blocks wide between them, the whole thing turned by a
  const c = Math.cos(deg(a)), s = Math.sin(deg(a));
  const w = world(w2 => { for (const side of [-1, 1]) w2.addSolid({ ...rect(32 - s * side * 4, 32 + c * side * 4, 30, 6, deg(a)), z0: G, z1: G + 3, mat: Mat.Brick }); });
  const nav = new Nav(w);
  const ax = 32 - c * 20, ay = 32 - s * 20, bx = 32 + c * 20, by = 32 + s * 20;
  const p = nav.findPath(ax, ay, G, bx, by, G);
  // a route through the lane is 40 blocks as the crow flies, more by the cells it steps through; round the outside is 12 or more longer
  let len = 0, inside = 0;
  if (p) { let lx = ax, ly = ay; for (const q of p) { len += Math.hypot(q.x - lx, q.y - ly); lx = q.x; ly = q.y; if (w.solids.some(o => inSolid(o, q.x, q.y))) inside++; } }
  const e = p && p.length ? p[p.length - 1] : null;
  check(`there is a way through a two-block lane at ${a} degrees`, !!e && Math.hypot(e.x - bx, e.y - by) < 1 && len < (Math.abs(c) + Math.abs(s)) * 40 + 4 && inside === 0, e ? `${f(len)} blocks long` : 'no path');
}

// ---- the map file
{
  const m = mapOf(world(w => { w.addSolid({ ...rect(20, 20, 7, 4, deg(23)), z0: G, z1: G + 3, mat: Mat.Brick, group: 4 }); w.addSolid({ ...rect(30, 30, 6, 4, deg(15)), z0: G, z1: G + 2, top: TOP_TENT, cx: 30, cy: 30, h: 1.5, mat: Mat.Tile, roof: true }); }));
  const a = encodeMap('solids', m), d = decodeMap(a), b = encodeMap('solids', d);
  const same = a.length === b.length && a.every((v, i) => v === b[i]);
  check('solids are saved, read back the same, and save again to the same bytes', same && d.world.solids.length === 2 && d.world.solids[1].roof === true && d.world.solids[0].group === 4 && JSON.stringify(d.world.solids[0].px) === JSON.stringify(m.world.solids[0].px), `${a.length} bytes`);
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
