// Diagonal walls: blocks cut corner to corner, against people, cars, shots and the walking routes.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Car, KIND_PLAYER, PK_BULLET } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { CHAR_R } from '../src/sim/tuning';
import type { GameMap } from '../src/sim/gamemap';

const G = 3, N = 48;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const f = (n: number) => n.toFixed(3);
function world(build: (w: World) => void): World {
  const w = new World(N, N, 8, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  build(w);
  return w;
}
function make(build: (w: World) => void): Sim {
  const w = world(build);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 2.5, y: 2.5, z: G }], spots: [], paveCells: [], props: [] };
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
  sim.humanChar()!.invulnT = 0;
  return sim;
}
function put(sim: Sim, x: number, y: number): Char {
  const c = sim.humanChar()!;
  c.x = x; c.y = y; c.z = G; c.vx = c.vy = c.vz = 0; c.grounded = true; c.climb = 0; c.hp = 100; c.fallFrom = G;
  return c;
}
function driven(sim: Sim, type: number, x: number, y: number, h: number): { car: Car; d: Char } {
  const car = sim.addCar(type, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9;
  sim.enterCar(d, car);
  return { car, d };
}
/**
 * A long wall running north-west to south-east through (20, 20): everything north-east of the
 * line y = x is solid, two levels high. The cells on the line are diagonal walls.
 */
const slant = (w: World) => { for (let k = 0; k < 16; k++) for (let l = G; l < G + 2; l++) { w.set(20 + k, 20 + k, l, Shape.DiagNE, Mat.Wall, 2); for (let x = 21 + k; x < 40; x++) w.set(x, 20 + k, l, Shape.Cube, Mat.Wall, 2); } };
/** How far a point is past the wall's face (positive: inside the wall). */
const past = (x: number, y: number) => (x - y) / Math.SQRT2;

// ---- the shape itself
{
  const w = world(w2 => { w2.set(10, 10, G, Shape.DiagNW, Mat.Wall); w2.set(12, 10, G, Shape.DiagNE, Mat.Wall); w2.set(14, 10, G, Shape.DiagSE, Mat.Wall); w2.set(16, 10, G, Shape.DiagSW, Mat.Wall); });
  const inS = (x: number, fx: number, fy: number) => w.solidAt(x + fx, 10 + fy, G + 0.5);
  const ok = inS(10, 0.2, 0.2) && !inS(10, 0.8, 0.8) && inS(12, 0.8, 0.2) && !inS(12, 0.2, 0.8) && inS(14, 0.8, 0.8) && !inS(14, 0.2, 0.2) && inS(16, 0.2, 0.8) && !inS(16, 0.8, 0.2);
  check('each diagonal wall is solid in the half its name says, open in the other', ok);
  check('standing height: the solid half is a level up, the open half is the street', w.surface(10.2, 10.2, G + 2) === G + 1 && w.surface(10.8, 10.8, G + 2) === G);
}

// ---- people
{
  const sim = make(slant);
  const c = put(sim, 24.5, 28.5);
  let deepest = -9;
  const x0 = c.x;
  // push straight at the wall (north-east), then along it both ways
  for (const [mx, my, secs] of [[1, -1, 2], [1, 0, 2], [0, -1, 3]] as const) {
    for (let i = 0; i < secs * 60; i++) { c.input.mx = mx; c.input.my = my; c.input.face = Math.atan2(my, mx); sim.step(); sim.events.length = 0; deepest = Math.max(deepest, past(c.x, c.y) + CHAR_R); }
  }
  check('a person never gets into a diagonal wall', deepest < 0.012, `deepest ${f(deepest)}`);
  check('and pushing east or north against it slides them along it', c.x > x0 + 1.2 || c.y < 26, `ended at ${f(c.x)}, ${f(c.y)}`);
}

// ---- cars
for (const deg of [-45, -20, 0, -70]) {
  const sim = make(slant);
  const h = (deg * Math.PI) / 180;
  const { car, d } = driven(sim, 1, 22, 31, h);
  const def = CARS[car.type];
  let deepest = -9;
  for (let i = 0; i < 240; i++) {
    d.input.throttle = 1; sim.step(); sim.events.length = 0;
    for (let k = 0; k < 4; k++) {
      const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
      const px = car.x + Math.cos(car.h) * sl * def.len / 2 - Math.sin(car.h) * sw * def.wid / 2, py = car.y + Math.sin(car.h) * sl * def.len / 2 + Math.cos(car.h) * sw * def.wid / 2;
      deepest = Math.max(deepest, past(px, py));
    }
  }
  check(`a car driven at a diagonal wall at ${deg} degrees does not sink into it`, deepest < 0.035, `deepest ${f(deepest)}`);
}
{
  // Along the wall, holding the nose a little into it: it must scrape along as it would along a
  // straight wall, not catch on each block. The same run along a straight wall is the yardstick.
  const scrape = (build: (w: World) => void, x: number, y: number, along: number, far: (c: Car) => boolean) => {
    const sim = make(build);
    const { car, d } = driven(sim, 1, x, y, along);
    let low = 99, started = false, i = 0;
    for (; i < 900 && !far(car); i++) {
      const sp = Math.hypot(car.vx, car.vy);
      let err = along - 0.12 - car.h; err = Math.atan2(Math.sin(err), Math.cos(err));
      d.input.throttle = 1; d.input.steer = Math.max(-1, Math.min(1, err * 4)); sim.step(); sim.events.length = 0;
      if (sp > 3) started = true;
      if (started) low = Math.min(low, sp);
    }
    return { low: started ? low : 0, ok: far(car), secs: i / 60 };
  };
  const straight = scrape(w => { for (let x = 4; x < 44; x++) for (let l = G; l < G + 2; l++) w.set(x, 19, l, Shape.Cube, Mat.Wall, 2); }, 8, 20.8, 0, c => c.x > 24);
  const diag = scrape(slant, 21, 22.2, Math.PI / 4, c => c.x > 32);
  check('a car scraping along a diagonal wall does not catch on the joins', diag.ok && straight.ok && diag.low > straight.low * 0.85, `slowest ${f(diag.low)} against ${f(straight.low)} along a straight wall; ${f(diag.secs)} s and ${f(straight.secs)} s`);
}

// ---- shots
{
  const sim = make(slant);
  const c = put(sim, 22.5, 30.5);
  let hit: { x: number; y: number } | null = null;
  sim.addProj(PK_BULLET, c.x, c.y, G + 0.5, -Math.PI / 4, 24, 2, 10, 0, c.id, -1);
  for (let i = 0; i < 60 && !hit; i++) { sim.step(); for (const e of sim.events) if (e.t === 'hit') hit = e; sim.events.length = 0; }
  check('a bullet stops at the slanting face', !!hit && Math.abs(past(hit.x, hit.y)) < 0.35, hit ? `${f(past(hit.x, hit.y))} past the face` : 'no hit');
}

// ---- walking routes
{
  const w = world(slant);
  const nav = new Nav(w);
  let nodes = 0;
  for (let k = 0; k < 16; k++) for (let l = 0; l < 8; l++) if (nav.ok[w.idx(20 + k, 20 + k, l)]) nodes++;
  check('nobody is routed through a diagonal wall\'s cell', nodes === 0, `${nodes} nodes`);
  const p = nav.findPath(18.5, 30.5, G, 30.5, 24.5, G + 2);
  const e = p && p.length ? p[p.length - 1] : null;
  check('and no route leads up on to the wall', !e || e.z < G + 1, e ? `ends at ${f(e.x)}, ${f(e.y)}, ${f(e.z)}` : 'no path');
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
