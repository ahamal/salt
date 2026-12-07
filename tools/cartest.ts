// Car physics: walls, thin edges, shoves between cars, ground following, and a random-driving fuzz.
import { World, Shape, Mat, Edge } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Car, CARS, KIND_PLAYER, CAR_MOTO, CAR_BICYCLE } from '../src/sim/defs';
import { Rng } from '../src/sim/rng';
import type { GameMap } from '../src/sim/mapgen';

const G = 3;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
const f = (n: number) => n.toFixed(2);
function make(build: (w: World) => void = () => {}, size = 48): Sim {
  const w = new World(size, size, 8, G);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  build(w);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 2.5, y: 2.5, z: G }], spots: [], paveCells: [], props: [] };
  return new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
}
/** A car with a driver we control directly. */
function driven(sim: Sim, type: number, x: number, y: number, h: number): { car: Car; d: Char } {
  const car = sim.addCar(type, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9; // a driver with no AI of its own
  sim.enterCar(d, car);
  return { car, d };
}
function drive(sim: Sim, d: Char, secs: number, thr: number, steer: number, hb = false) {
  for (let i = 0; i < Math.round(secs * 60); i++) { d.input.throttle = thr; d.input.steer = steer; d.input.handbrake = hb; sim.step(); sim.events.length = 0; }
}

// ---- alongside a wall: can you steer away from it?
for (const type of [1, 3, 7]) {
  const sim = make(w => { for (let x = 5; x < 40; x++) for (let l = G; l < G + 2; l++) w.set(x, 20, l, Shape.Cube, Mat.Wall, 1); });
  // drive at the wall at a shallow angle so the car ends up scraping along it, then steer away
  const { car, d } = driven(sim, type, 10, 22.2, -0.25);
  drive(sim, d, 1.5, 1, 0);
  const yScrape = car.y, hScrape = car.h;
  drive(sim, d, 1.5, 0.6, 1);
  check(`${CARS[type].name}: scraping a wall, steering away gets you off it`, car.y > yScrape + 1, `y ${f(yScrape)} -> ${f(car.y)}, heading ${f(hScrape)} -> ${f(car.h)}`);
}
// ---- nose against a wall: reversing out works, and so does reversing with lock on
{
  const sim = make(w => { for (let y = 5; y < 40; y++) for (let l = G; l < G + 2; l++) w.set(30, y, l, Shape.Cube, Mat.Wall, 1); });
  const { car, d } = driven(sim, 1, 24, 20.5, 0.3);
  drive(sim, d, 2.0, 1, 0);
  const xw = car.x;
  drive(sim, d, 1.5, -1, 1);
  check('nose in a wall at an angle: reverse with steering backs you out', car.x < xw - 0.8, `x ${f(xw)} -> ${f(car.x)}`);
}
// ---- thin edges
{
  const fence = (t: number) => (w: World) => { for (let y = 5; y < 40; y++) w.setEdge(25, y, G, 1, t); };
  let sim = make(fence(Edge.IronFence));
  let { car, d } = driven(sim, 1, 18, 20.5, 0);
  drive(sim, d, 3, 1, 0);
  check('an iron fence stops a car at full speed', car.x < 26 - CARS[1].len / 2 + 0.1, `x ${f(car.x)}`);
  drive(sim, d, 2, -1, 0);
  check('and it can reverse away afterwards', car.x < 23, `x ${f(car.x)}`);
  // astride an edge (as after a landing or a shove): it must be able to drive off, either way
  for (const dir of [1, -1]) {
    sim = make(fence(Edge.IronFence));
    ({ car, d } = driven(sim, 1, 26.0, 20.5, 0));
    drive(sim, d, 2.5, dir, 0);
    check(`a car left astride an iron fence can drive off it (${dir > 0 ? 'forwards' : 'backwards'})`, Math.abs(car.x - 26) > 1.6, `x ${f(car.x)}`);
  }
  sim = make(fence(Edge.Fence));
  ({ car, d } = driven(sim, 1, 14, 20.5, 0));
  drive(sim, d, 3, 1, 0);
  check('a light fence gives way to a fast car', car.x > 27, `x ${f(car.x)}`);
  sim = make(fence(Edge.Fence));
  ({ car, d } = driven(sim, 1, 24.4, 20.5, 0));
  drive(sim, d, 1.2, 0.35, 0);
  check('but holds a slow one', car.x < 26 - CARS[1].len / 2 + 0.1, `x ${f(car.x)}`);
}
// ---- one car cannot shove another through an iron fence or a wall
{
  const sim = make(w => { for (let y = 5; y < 40; y++) w.setEdge(25, y, G, 1, Edge.IronFence); });
  const parked = sim.addCar(1, 26 - CARS[1].len / 2 - 0.05, 20.5, G, 0);
  const { car, d } = driven(sim, 8, 16, 20.5, 0); // a truck
  drive(sim, d, 4, 1, 0);
  check('a truck cannot ram a parked car through an iron fence', parked.x < 26 - CARS[1].len / 2 + 0.15, `parked car x ${f(parked.x)}, truck x ${f(car.x)}`);
}
// ---- the collision shape is the drawn body: cars pressed together do not sink into each other
{
  /** Deepest any point on B's outline sits inside A's body, in blocks (0 if none). */
  const sink = (A: Car, B: Car) => {
    const da = CARS[A.type], db = CARS[B.type]; let worst = 0;
    const ca = Math.cos(A.h), sa = Math.sin(A.h), cb = Math.cos(B.h), sb = Math.sin(B.h);
    for (let k = 0; k < 80; k++) {
      const u = (k % 20) / 19 * 2 - 1, side = Math.floor(k / 20);
      const lx = side === 0 ? u * db.len / 2 : side === 1 ? u * db.len / 2 : side === 2 ? db.len / 2 : -db.len / 2;
      const ly = side === 0 ? db.wid / 2 : side === 1 ? -db.wid / 2 : u * db.wid / 2;
      const px = B.x + cb * lx - sb * ly, py = B.y + sb * lx + cb * ly;
      const ax = (px - A.x) * ca + (py - A.y) * sa, ay = -(px - A.x) * sa + (py - A.y) * ca;
      const inside = Math.min(da.len / 2 - Math.abs(ax), da.wid / 2 - Math.abs(ay));
      if (inside > worst) worst = inside;
    }
    return worst;
  };
  const cases: [string, number, number, number][] = [['nose into a side', 30, 26, -Math.PI / 2], ['corner into a corner', 31.6, 25, -2.2], ['a glancing angle along the side', 26, 22.2, -0.35], ['nose to tail', 24, 20.5, 0]];
  for (const [name, x, y, h] of cases) {
    const sim = make();
    const parked = sim.addCar(1, 30, 20.5, G, 0);
    const { car, d } = driven(sim, 1, x, y, h);
    let worst = 0;
    for (let i = 0; i < 240; i++) { d.input.throttle = 0.8; sim.step(); sim.events.length = 0; worst = Math.max(worst, sink(parked, car), sink(car, parked)); }
    // corners are rounded by 0.2 for collisions, so a sharp drawn corner pressed into a flat side can show up to 0.2 x (sqrt 2 - 1) = 0.08 of overlap
    check(`${name}: the two bodies do not sink into each other`, worst < 0.11, `deepest ${f(worst)} blocks`);
  }
  // and a person pushed by a car's corner stays outside the body
  const sim = make(); const h = sim.humanChar()!; h.invulnT = 1e9;
  const { car, d } = driven(sim, 1, 24, 20.5, 0.5);
  h.x = 27.2; h.y = 22.3; h.z = G; let deep = 0;
  for (let i = 0; i < 200; i++) {
    d.input.throttle = 0.25; sim.step(); sim.events.length = 0;
    const c0 = Math.cos(car.h), s0 = Math.sin(car.h), lx = (h.x - car.x) * c0 + (h.y - car.y) * s0, ly = -(h.x - car.x) * s0 + (h.y - car.y) * c0;
    const gapX = Math.abs(lx) - CARS[1].len / 2, gapY = Math.abs(ly) - CARS[1].wid / 2;
    const dist = gapX > 0 || gapY > 0 ? Math.hypot(Math.max(gapX, 0), Math.max(gapY, 0)) : Math.max(gapX, gapY);
    deep = Math.max(deep, 0.2 - dist);
  }
  check('a person shoved by a slow car stays outside its body, corners included', deep < 0.06, `deepest ${f(deep)} blocks into the car's outline`);
}
// ---- spin from collisions
{
  // a parked sedan pointing east at (30, 20.5); another car drives north into it from below
  const hitAt = (offset: number, speed = 1) => {
    const sim = make();
    const parked = sim.addCar(1, 30, 20.5, G, 0);
    const { car, d } = driven(sim, 1, 30 + offset, 27, -Math.PI / 2);
    let peak = 0;
    for (let i = 0; i < 260; i++) { d.input.throttle = i < 120 ? speed : 0; d.input.handbrake = i >= 120; sim.step(); sim.events.length = 0; if (Math.abs(parked.w) > Math.abs(peak)) peak = parked.w; }
    return { turn: parked.h, peak, moved: Math.hypot(parked.x - 30, parked.y - 20.5), rammer: car.h + Math.PI / 2 };
  };
  const tail = hitAt(-0.75), nose = hitAt(0.75), mid = hitAt(0);
  check('a car hit on the tail swings round', Math.abs(tail.turn) > 0.35, `turned ${f(tail.turn)} rad, peak spin ${f(tail.peak)} rad/s`);
  check('hit on the nose it swings the other way', Math.abs(nose.turn) > 0.35 && Math.sign(nose.turn) === -Math.sign(tail.turn), `turned ${f(nose.turn)} rad`);
  check('hit square in the middle it is shoved, hardly turned', Math.abs(mid.turn) < 0.12 && mid.moved > 0.5, `turned ${f(mid.turn)} rad, moved ${f(mid.moved)}`);
  check('the car that did the hitting is turned too', Math.abs(tail.rammer) > 0.05, `turned ${f(tail.rammer)} rad`);
  const slow = hitAt(-0.75, 0.12);
  check('a gentle bump turns nothing', Math.abs(slow.turn) < 0.02, `turned ${f(slow.turn)} rad`);
  // the spin dies away and the car comes to rest
  const sim = make(); const p = sim.addCar(1, 30, 20.5, G, 0); p.w = 4; p.sleeping = false;
  for (let i = 0; i < 240; i++) { sim.step(); sim.events.length = 0; }
  check('spin dies away and the car settles', p.w === 0 && p.sleeping && Math.abs(p.h) > 0.5, `turned ${f(p.h)} rad, asleep ${p.sleeping}`);
}
// ---- ground following
{
  const sim = make(w => {
    for (let y = 18; y < 23; y++) { w.set(20, y, G, Shape.LoE, Mat.Road); w.set(21, y, G, Shape.HiE, Mat.Road); for (let x = 22; x < 30; x++) w.set(x, y, G, Shape.Cube, Mat.Road); }
    for (let y = 30; y < 35; y++) for (let x = 20; x < 24; x++) w.set(x, y, G, Shape.Slab, Mat.Plaza);
  });
  let { car, d } = driven(sim, 1, 15, 20.5, 0);
  drive(sim, d, 2.2, 0.7, 0);
  check('a car climbs a half-ramp pair on to a deck', Math.abs(car.z - (G + 1)) < 0.05 && car.grounded && car.x > 22, `x ${f(car.x)} z ${f(car.z)}`);
  ({ car, d } = driven(sim, 1, 15, 32.5, 0));
  let minZ = 99; for (let i = 0; i < 240; i++) { d.input.throttle = 0.8; sim.step(); sim.events.length = 0; minZ = Math.min(minZ, car.z); }
  check('a car crosses a kerb-height slab and never dips below the road', minZ > G - 0.01 && car.x > 24, `lowest ${f(minZ)} x ${f(car.x)}`);
}
// ---- fuzz: an arena of walls, fences, slabs, ramps and other cars, driven at random
{
  const sim = make(w => {
    const r = new Rng(3);
    for (let i = 0; i < 26; i++) { const x = 6 + Math.floor(r.next() * 36), y = 6 + Math.floor(r.next() * 36); for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); }
    for (let i = 0; i < 16; i++) { const x = 6 + Math.floor(r.next() * 36), y = 6 + Math.floor(r.next() * 36); w.set(x, y, G, Shape.Slab, Mat.Plaza); }
    for (let i = 0; i < 6; i++) { const x = 8 + Math.floor(r.next() * 30), y = 8 + Math.floor(r.next() * 30); if (!w.getShape(x, y, G) && !w.getShape(x + 1, y, G) && !w.getShape(x + 2, y, G)) { w.set(x, y, G, Shape.LoE, Mat.Road); w.set(x + 1, y, G, Shape.HiE, Mat.Road); } }
    for (let i = 0; i < 90; i++) w.setEdge(6 + Math.floor(r.next() * 36), 6 + Math.floor(r.next() * 36), G, Math.floor(r.next() * 4), [Edge.Rail, Edge.Fence, Edge.IronFence, Edge.Wall][Math.floor(r.next() * 4)]);
    for (let i = 0; i < 48; i++) for (let l = G; l < G + 2; l++) { w.set(i, 0, l, Shape.Cube, Mat.Wall); w.set(i, 47, l, Shape.Cube, Mat.Wall); w.set(0, i, l, Shape.Cube, Mat.Wall); w.set(47, i, l, Shape.Cube, Mat.Wall); }
  });
  const r = new Rng(Number(process.env.SEED ?? 41));
  const cars: { car: Car; d: Char; type: number }[] = [];
  for (const type of [0, 1, 3, 5, 6, 8, 9]) {
    for (let tries = 0; tries < 200; tries++) {
      const x = 4 + r.next() * 40, y = 4 + r.next() * 40;
      const probe = sim.addCar(type, x, y, G, 0);
      const ok = sim.carFits(probe, x, y, 0, G) && cars.every(o => Math.hypot(o.car.x - x, o.car.y - y) > 3.5);
      sim.removeCar(probe); probe.deadT = 99;
      if (ok) { cars.push({ ...driven(sim, type, x, y, 0), type }); break; }
    }
  }
  let under = 0, bad = 0, inside = 0, airMax = 0; let note = '';
  const air = new Map<number, number>();
  const lastMove = cars.map(c => ({ x: c.car.x, y: c.car.y, t: 0 }));
  let wedged = 0;
  for (let t = 0; t < 60 * 60 * 5; t++) {
    for (let k = 0; k < cars.length; k++) {
      const { car, d } = cars[k];
      if (car.dead) continue;
      car.hp = CARS[car.type].hp; car.fireT = -1; // keep them running: this is about movement
      // like any driver: after two seconds going nowhere, back up with some lock on for a couple of seconds
      const lm = lastMove[k];
      if (lm.t > 120 && lm.t % 240 < 150) { d.input.throttle = -1; d.input.steer = (k + Math.floor(lm.t / 240)) % 2 ? 1 : -1; d.input.handbrake = false; }
      else if (t % 45 === (k * 7) % 45) { d.input.throttle = r.next() < 0.2 ? -1 : 1; d.input.steer = Math.round(r.next() * 2 - 1) * (r.next() < 0.7 ? 1 : 0); d.input.handbrake = r.next() < 0.08; }
    }
    sim.step(); sim.events.length = 0;
    for (let k = 0; k < cars.length; k++) {
      const { car, d: d0 } = cars[k];
      if (car.dead) continue;
      if (!Number.isFinite(car.x + car.y + car.z + car.h + car.vx + car.vy)) { bad++; if (!note) note = `not a number, car ${k}`; }
      if (car.z < G - 0.05) { under++; if (!note) note = `${CARS[car.type].name} below the road at ${f(car.x)},${f(car.y)} z ${f(car.z)} t ${(t / 60).toFixed(1)}s`; }
      if (car.grounded && !sim.carFits(car, car.x, car.y, car.h, car.z)) inside++;
      const a = car.grounded ? 0 : (air.get(k) ?? 0) + 1; air.set(k, a); airMax = Math.max(airMax, a);
      // wedged: ten seconds without moving a quarter of a block, including attempts to back out
      const lm = lastMove[k];
      if (Math.hypot(car.x - lm.x, car.y - lm.y) > 0.25) { lm.x = car.x; lm.y = car.y; lm.t = 0; }
      else if (++lm.t === 600) { if (process.env.DBG) { const w = sim.world; const cx = Math.floor(car.x), cy = Math.floor(car.y); for (let yy = cy - 2; yy <= cy + 2; yy++) { let row = ''; for (let xx = cx - 3; xx <= cx + 3; xx++) { const i = w.idx(xx, yy, G); row += (w.shape[i] ? 'S' + w.shape[i] : '..').padEnd(4) + (w.edgeMask[i] ? `e${w.edgeMask[i]}t${w.edgeType[i]}` : '    ') + ' '; } console.log(row); } for (const [nm, ddx, ddy] of [['back', -Math.cos(car.h) * 0.02, -Math.sin(car.h) * 0.02], ['fwd', Math.cos(car.h) * 0.02, Math.sin(car.h) * 0.02], ['backX', -0.02, 0], ['S', 0, 0.02], ['N', 0, -0.02]] as [string, number, number][]) console.log(nm, 'fits', sim.carFits(car, car.x + ddx, car.y + ddy, car.h, car.z), 'edge', (sim as any).carEdgeBlocked(car, car.x + ddx, car.y + ddy, car.h, 0)); console.log('car', car.x, car.y, car.h, car.z, 'v', car.vx, car.vy, 'w', car.w, 'grounded', car.grounded, 'in', d0.input.throttle, d0.input.steer, d0.input.handbrake); } wedged++; if (!note) note = `${CARS[car.type].name} wedged at ${f(car.x)},${f(car.y)} heading ${f(car.h)} t ${(t / 60).toFixed(1)}s; fits ${sim.carFits(car, car.x, car.y, car.h, car.z)}; others ${cars.filter(o => o.car !== car && Math.hypot(o.car.x - car.x, o.car.y - car.y) < 3).map(o => `${CARS[o.type].name}@${f(o.car.x)},${f(o.car.y)}`).join(' ')}`; }
    }
  }
  check('five minutes of seven cars driven at random: none falls through the road', under === 0, under ? note : '');
  check('no position ever becomes not-a-number', bad === 0, note);
  check('no car is left embedded in a wall', inside < 30, `${inside} car-ticks inside something`);
  check('no car is airborne for more than three seconds', airMax < 180, `longest ${(airMax / 60).toFixed(1)} s`);
  check('no car is wedged for ten seconds, backing-out attempts included', wedged === 0, wedged ? `${wedged} times; first: ${note}` : '');
}
// ---- the flank of a staircase is a wall to a car; its foot is a way up
{
  const build = (w: World) => { for (const x of [24, 25]) { w.set(x, 20, G, Shape.StairN, Mat.Pavement); for (let y = 16; y < 20; y++) w.set(x, y, G, Shape.Cube, Mat.Pavement); } };
  const sim = make(build);
  const { car, d } = driven(sim, 1, 21, 20.5, 0);
  let nose = 0;
  for (let i = 0; i < 180; i++) { d.input.throttle = 1; d.input.steer = 0; sim.step(); sim.events.length = 0; nose = Math.max(nose, car.x + CARS[car.type].len / 2); }
  check('a car driven at the side of a staircase stops against it', nose < 24.12, `nose reached x ${f(nose)}, stair starts at 24`);
  const s2 = make(build);
  const up = driven(s2, 1, 25, 23.5, -Math.PI / 2);
  let foot = 99;
  for (let i = 0; i < 180; i++) { up.d.input.throttle = 1; up.d.input.steer = 0; s2.step(); s2.events.length = 0; foot = Math.min(foot, up.car.y - CARS[up.car.type].len / 2); }
  check('driven at its foot, it stops there too: stairs are for feet', foot > 20.9, `nose reached y ${f(foot)}, foot of the stair is at 21`);
  // over the top and down again is allowed, and does not leave the car stuck half way
  const s3 = make(build);
  const dn = driven(s3, 1, 25, 18, Math.PI / 2); dn.car.z = G + 1; dn.d.z = G + 1;
  for (let i = 0; i < 240; i++) { dn.d.input.throttle = 0.6; dn.d.input.steer = 0; s3.step(); s3.events.length = 0; }
  check('a car driven off the top comes down the flight and out at the bottom', dn.car.y > 22 && dn.car.z < G + 0.1, `y ${f(dn.car.y)} z ${f(dn.car.z)}`);
}
// ---- a road ramp several lanes wide is driven up anywhere across its width, and at an angle
{
  // rises north over two blocks (low half then high half) to a deck one level up, four cells wide
  const build = (w: World) => { for (let x = 22; x < 26; x++) { w.set(x, 21, G, Shape.LoN, Mat.Road); w.set(x, 20, G, Shape.HiN, Mat.Road); for (let y = 10; y < 20; y++) w.set(x, y, G, Shape.Cube, Mat.Road); } };
  for (const [x, h, name] of [[24.0, -Math.PI / 2, 'straddling two lanes'], [23.5, -Math.PI / 2, 'in one lane'], [23.2, -Math.PI / 2 + 0.3, 'at an angle']] as [number, number, string][]) {
    for (const type of [1, 7]) {
      const sim = make(build);
      const { car, d } = driven(sim, type, x, 25, h);
      let top = 0;
      for (let i = 0; i < 180; i++) { d.input.throttle = 1; d.input.steer = 0; sim.step(); sim.events.length = 0; if (car.y < 19.5) top = Math.max(top, car.z); }
      check(`${CARS[type].name} climbs a wide road ramp ${name}`, top > G + 0.9, `reached z ${f(top)}`);
    }
  }
}
// ---- bikes: quick, fragile, and the rider is in the open
{
  const speedAfter = (type: number) => { const sim = make(); const { car, d } = driven(sim, type, 6, 24, 0); drive(sim, d, 2.5, 1, 0); return Math.hypot(car.vx, car.vy); };
  const moto = speedAfter(CAR_MOTO), sedan = speedAfter(1), bicycle = speedAfter(CAR_BICYCLE);
  check('a motorbike out-accelerates a sedan, and a bicycle is the slowest thing on the road', moto > sedan + 1 && bicycle < sedan - 1, `after 2.5 s: motorbike ${f(moto)}, sedan ${f(sedan)}, bicycle ${f(bicycle)}`);
  {
    const sim = make(); const { car, d } = driven(sim, CAR_MOTO, 20, 24, 0); d.invulnT = 0;
    sim.damageCar(car, 10, -1);
    check('shooting a bike hurts its rider', d.hp < 100 && d.car === car.id, `rider hp ${f(d.hp)}`);
    sim.damageCar(car, 200, -1);
    check('a rider killed in the saddle falls off rather than vanishing', d.dead && d.car < 0);
  }
  {
    const sim = make(w => { for (let y = 18; y < 30; y++) for (let l = G; l < G + 2; l++) w.set(30, y, l, Shape.Cube, Mat.Wall, 1); });
    const { car, d } = driven(sim, CAR_MOTO, 12, 24, 0); d.invulnT = 0;
    let off = -1;
    for (let i = 0; i < 240 && off < 0; i++) { d.input.throttle = 1; sim.step(); sim.events.length = 0; if (d.car < 0) off = i; }
    check('riding flat out into a wall throws the rider off, hurt and dazed', off > 0 && d.hp < 100 && d.stunT > 0 && car.driver < 0, `off after ${f(off / 60)} s, hp ${f(d.hp)}`);
    const s2 = make(w => { for (let y = 18; y < 30; y++) for (let l = G; l < G + 2; l++) w.set(30, y, l, Shape.Cube, Mat.Wall, 1); });
    const slow = driven(s2, CAR_MOTO, 27.5, 24, 0); slow.d.invulnT = 0;
    for (let i = 0; i < 90; i++) { slow.d.input.throttle = 0.35; s2.step(); s2.events.length = 0; }
    check('a gentle bump against the wall does not', slow.d.car === slow.car.id, `hp ${f(slow.d.hp)}`);
  }
  {
    const sim = make(); const { car, d } = driven(sim, CAR_BICYCLE, 20, 24, 0); d.invulnT = 1e9;
    let boom = false;
    sim.damageCar(car, 999, -1, true);
    for (let i = 0; i < 180; i++) { sim.step(); for (const e of sim.events) if (e.t === 'boom') boom = true; sim.events.length = 0; }
    check('a wrecked bicycle folds up without exploding, and the rider is off it', car.dead && !boom && d.car < 0 && !d.dead);
  }
  {
    const sim = make(); const { car, d } = driven(sim, CAR_MOTO, 20, 24, 0);
    const hp0 = car.hp; let shots = 0;
    for (let i = 0; i < 60; i++) { d.input.fire = true; d.input.face = 0; sim.step(); for (const e of sim.events) if (e.t === 'shot') shots++; sim.events.length = 0; }
    check('the rider can fire a pistol from the saddle without hitting their own bike', shots >= 2 && car.hp === hp0, `${shots} shots, bike hp ${car.hp}/${hp0}`);
  }
  {
    const sim = make(); const car = sim.addCar(CAR_BICYCLE, 20, 24, G, 0);
    const c = sim.addChar(KIND_PLAYER, 20, 24.6, G); c.grounded = true;
    c.input.enter = true; sim.step(); c.input.enter = false;
    let t = 1; while (c.car < 0 && t < 120) { sim.step(); sim.events.length = 0; t++; }
    check('getting on a bike is quicker than getting into a car, but not instant', c.car === car.id && t > 3 && t < 22, `${f(t / 60)} s`);
  }
}
// ---- stunts: rolls and flips in the air, and what happens when the landing is wrong
{
  const launch = (type = 1, vz = 9) => { const sim = make(); const { car, d } = driven(sim, type, 10, 24, 0); d.player = sim.human; car.vx = 6; car.grounded = false; car.vz = vz; car.z = G + 0.05; return { sim, car, d }; };
  const fly = (sim: Sim, car: Car, d: Char, hold: number, steer: number, thr: number) => {
    const msgs: string[] = [];
    for (let i = 0; i < 400 && (i < 3 || !car.grounded); i++) {
      const on = i < hold;
      d.input.handbrake = on; d.input.steer = on ? steer : 0; d.input.throttle = on ? thr : 0;
      sim.step(); for (const e of sim.events) if (e.t === 'msg') msgs.push(e.text); sim.events.length = 0;
    }
    return msgs;
  };
  {
    const { sim, car, d } = launch();
    fly(sim, car, d, 0, 0, 0);
    check('an ordinary jump with hands off lands level and drives on', car.over === 0 && Math.abs(car.roll) < 0.3 && Math.abs(car.pitch) < 0.6, `roll ${f(car.roll)} pitch ${f(car.pitch)}`);
  }
  {
    // steering without the handbrake does nothing in the air: nobody rolls by accident
    const { sim, car, d } = launch();
    for (let i = 0; i < 400 && (i < 3 || !car.grounded); i++) { d.input.steer = 1; d.input.throttle = 1; sim.step(); sim.events.length = 0; }
    check('steering in the air without the handbrake does not roll the car', car.over === 0 && Math.abs(car.roll) < 0.3, `roll ${f(car.roll)}`);
  }
  {
    let roll = '', flip = '';
    for (let hold = 20; hold <= 60 && (!roll || !flip); hold += 2) {
      if (!roll) { const { sim, car, d } = launch(); const m = fly(sim, car, d, hold, 1, 0); if (car.over === 0 && m.some(x => x.includes('BARREL ROLL'))) roll = `held ${hold} ticks`; }
      if (!flip) { const { sim, car, d } = launch(); const m = fly(sim, car, d, hold, 0, -1); if (car.over === 0 && m.some(x => x.includes('FLIP'))) flip = `held ${hold} ticks`; }
    }
    check('handbrake and steering in the air rolls the car right round to a clean landing', !!roll, roll);
    check('handbrake and brake in the air flips it end over end to a clean landing', !!flip, flip);
  }
  {
    const { sim, car, d } = launch();
    car.roll = Math.PI * 0.95; // upside down in mid-air with nothing done about it
    fly(sim, car, d, 0, 0, 0);
    const hp = car.hp;
    check('still upside down at the ground, it comes down on its roof', car.over === 1 && hp < CARS[1].hp, `over ${car.over}, roll ${f(car.roll)}, hp ${f(hp)}`);
    const x0 = car.x;
    drive(sim, d, 1, 1, 0);
    check('a car on its roof cannot be driven', Math.abs(car.x - x0) < 2.5 && Math.hypot(car.vx, car.vy) < 0.5, `moved ${f(car.x - x0)}`);
    drive(sim, d, 1.2, 0, 0);
    check('and it catches fire', car.fireT >= 0 || car.dead);
  }
  {
    const { sim, car, d } = launch(CAR_MOTO); d.invulnT = 0;
    fly(sim, car, d, 22, 1, 0);
    check('a bike that lands wrong throws its rider and stays rideable', d.car < 0 && car.over === 0 && !car.dead, `rider off ${d.car < 0}, hp ${f(d.hp)}`);
  }
  {
    const sim = make(); const { car } = driven(sim, 1, 20, 24, 0);
    sim.explode(20, 25.2, G + 0.3, 2.6, 30, -1, 'test');
    check('a blast beside a car throws it into the air, turning over', !car.grounded && car.vz > 1 && Math.abs(car.rollV) > 1, `vz ${f(car.vz)} roll rate ${f(car.rollV)}`);
    const bus = driven(sim, 7, 30, 30, 0).car;
    sim.explode(30, 31.3, G + 0.3, 2.6, 30, -1, 'test');
    check('a bus stays on the road', bus.grounded);
  }
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
