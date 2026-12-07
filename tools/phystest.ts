// Character physics: thin edges never trap you, shoves respect them, jumps reach car roofs.
import { World, Shape, Mat, Edge } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, CAR_TANK, CARS, KIND_COP, PropT, PropPlace } from '../src/sim/defs';
import { Rng } from '../src/sim/rng';
import type { GameMap } from '../src/sim/mapgen';

const G = 3;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
function make(build: (w: World) => void = () => {}, props: PropPlace[] = []): { sim: Sim; c: Char } {
  const w = new World(40, 40, 8, G);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement);
  build(w);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 20.5, y: 20.5, z: G }], spots: [], paveCells: [], props };
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 });
  const c = sim.humanChar()!; c.invulnT = 0;
  return { sim, c };
}
function put(c: Char, x: number, y: number) { c.x = x; c.y = y; c.z = G; c.vx = c.vy = c.vz = 0; c.grounded = true; c.hp = 100; c.rollT = 0; c.rollCd = 0; c.stamina = 1; }
function step(sim: Sim, c: Char, secs: number, mx = 0, my = 0, opt: { jumpAt?: number; rollAt?: number } = {}) {
  for (let i = 0; i < Math.round(secs * 60); i++) {
    c.input.mx = mx; c.input.my = my; c.input.face = mx || my ? Math.atan2(my, mx) : null;
    c.input.jump = opt.jumpAt !== undefined && (i === opt.jumpAt || i === opt.jumpAt + 1);
    c.input.roll = opt.rollAt !== undefined && (i === opt.rollAt || i === opt.rollAt + 1);
    sim.step(); sim.events.length = 0;
  }
  c.input.mx = c.input.my = 0;
}
const f = (n: number) => n.toFixed(2);
/** Can the character get to a spot clear of every edge by walking in some direction? */
function canLeave(sim: Sim, c: Char): boolean {
  for (let a = 0; a < 16; a++) { const ang = (a / 16) * Math.PI * 2; if (sim.canMove(c, c.x + Math.cos(ang) * 0.05, c.y + Math.sin(ang) * 0.05)) return true; }
  return false;
}

// ---- astride a rail
{
  const rails = (w: World) => { for (let y = 15; y < 26; y++) w.setEdge(22, y, G, 1, Edge.Rail); };
  for (const off of [-0.15, -0.05, 0, 0.05, 0.15]) {
    const { sim, c } = make(rails);
    put(c, 23 + off, 20.5);
    const wantSide = off < 0 ? -1 : 1;
    step(sim, c, 0.6, wantSide, 0);
    check(`placed ${off >= 0 ? '+' : ''}${off} from a rail: walks off it`, Math.abs(c.x - 23) > 0.25, `x ${f(c.x)}`);
  }
  const { sim, c } = make(rails);
  put(c, 23.05, 20.5); step(sim, c, 1.0);
  check('standing astride a rail, you are eased out of it', Math.abs(c.x - 23) >= 0.19, `x ${f(c.x)}`);
  put(c, 22.2, 20.5); step(sim, c, 1.0, 1, 0);
  check('walking at a rail still stops you', c.x < 22.85 && c.x > 22.7, `x ${f(c.x)}`);
  put(c, 22.2, 20.5); step(sim, c, 1.2, 1, 0, { rollAt: 18 });
  check('a roll still vaults it', c.x > 23.2, `x ${f(c.x)}`);
  put(c, 21.9, 20.5); step(sim, c, 1.2, 1, 0, { jumpAt: 8 });
  check('a jump still clears it', c.x > 23.2, `x ${f(c.x)}`);
  // round the end of a rail and back
  put(c, 23.1, 26.3); step(sim, c, 0.4, 0, -1); step(sim, c, 0.5, -1, 0);
  const stuckAt = `x ${f(c.x)} y ${f(c.y)}`;
  step(sim, c, 0.6, 1, 0);
  check('coming round the end of a rail does not trap you', c.x > 23.2, `was at ${stuckAt}, now x ${f(c.x)}`);
}
// ---- fences and walls hold, from both sides, and corners do not leak
{
  const { sim, c } = make(w => { for (let y = 15; y < 26; y++) { w.setEdge(22, y, G, 1, Edge.Fence); w.setEdge(26, y, G, 3, Edge.Wall); } for (let x = 23; x < 26; x++) w.setEdge(x, 15, G, 0, Edge.Fence); });
  put(c, 22.2, 20.5); step(sim, c, 1.0, 1, 0, { jumpAt: 6 });
  check('a fence stops a jumping character', c.x < 22.85, `x ${f(c.x)}`);
  put(c, 24.5, 20.5); step(sim, c, 1.0, -1, 0, { rollAt: 6 });
  check('and a rolling one, from the other side', c.x > 23.15, `x ${f(c.x)}`);
  put(c, 24.5, 20.5); step(sim, c, 1.0, 1, 0);
  check('a wall edge stops a character', c.x < 25.85, `x ${f(c.x)}`);
  put(c, 24.5, 16.5); step(sim, c, 1.5, -0.7, -0.7);
  check('running into a fenced corner leaves you inside it', c.x > 23.15 && c.y > 15.15, `x ${f(c.x)} y ${f(c.y)}`);
}
// ---- a car shoves you up to a fence, never through it
{
  const { sim, c } = make(w => { for (let y = 15; y < 26; y++) w.setEdge(22, y, G, 1, Edge.Fence); });
  put(c, 22.6, 20.5);
  const car = sim.addCar(1, 19.5, 20.5, G, 0);
  const drv = sim.addChar(KIND_COP, 19.5, 20.5, G); drv.ai = { car: -1, target: -1, walk: { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }, err: 0, ret: false, bustT: 0 };
  sim.enterCar(drv, car);
  for (let i = 0; i < 90; i++) { drv.input.throttle = 0.5; c.hp = 100; c.stunT = 0; sim.step(); sim.events.length = 0; }
  check('a car pushing you against a fence does not push you through', c.x < 22.85, `x ${f(c.x)} car ${f(car.x)}`);
}
// ---- fuzz: nothing in a yard full of rails, fences and walls ever traps a character
{
  const { sim, c } = make(w => {
    const r = new Rng(7);
    for (let i = 0; i < 260; i++) w.setEdge(12 + Math.floor(r.next() * 16), 12 + Math.floor(r.next() * 16), G, Math.floor(r.next() * 4), [Edge.Rail, Edge.Rail, Edge.Fence, Edge.Wall, Edge.IronFence][Math.floor(r.next() * 5)]);
  });
  const r = new Rng(99);
  let trapped = 0, where = '', moved = 0, lx = c.x, ly = c.y;
  put(c, 20.5, 20.5);
  for (let t = 0; t < 60 * 60 * 6; t++) {
    if (t % 25 === 0) { const a = r.next() * Math.PI * 2; c.input.mx = Math.cos(a); c.input.my = Math.sin(a); c.input.face = a; }
    c.input.roll = r.next() < 0.02; c.input.jump = r.next() < 0.02; c.input.sprint = r.next() < 0.3;
    c.hp = 100; c.stamina = 1; c.winded = false;
    sim.step(); sim.events.length = 0;
    moved += Math.hypot(c.x - lx, c.y - ly); lx = c.x; ly = c.y;
    if (c.grounded && c.rollT <= 0 && !canLeave(sim, c)) { trapped++; if (!where) where = `${f(c.x)},${f(c.y)}`; }
    if (c.x < 8 || c.x > 32 || c.y < 8 || c.y > 32) put(c, 20.5, 20.5);
  }
  check('six minutes of random running, rolling and jumping: never trapped', trapped === 0, trapped ? `${trapped} ticks, first at ${where}` : `covered ${moved.toFixed(0)} blocks`);
}
// ---- jumping and car roofs
{
  const { sim, c } = make();
  put(c, 20.5, 20.5);
  let peak = 0; c.input.jump = true; for (let i = 0; i < 60; i++) { sim.step(); c.input.jump = false; peak = Math.max(peak, c.z - G); }
  check('a standing jump rises about 0.8 of a block', peak > 0.75 && peak < 0.9, `peak ${f(peak)}`);
  const car = sim.addCar(1, 24, 20.5, G, Math.PI / 2); // a parked sedan, side on
  const roof = G + 0.14 + CARS[1].hgt;
  put(c, 21.6, 20.5); step(sim, c, 0.72, 1, 0, { jumpAt: 14 }); c.vx = 0; step(sim, c, 0.5);
  check('a running jump lands on a parked car\'s roof', Math.abs(c.z - roof) < 0.02 && c.grounded && c.onCar === car.id, `z ${f(c.z)} roof ${f(roof)} x ${f(c.x)}`);
  put(c, 22.6, 20.5); step(sim, c, 0.6, 1, 0);
  check('walking into a car does not climb it', c.z === G && c.x < 23.5, `x ${f(c.x)} z ${f(c.z)}`);
  // ride it
  put(c, 24, 20.5); c.z = roof; car.vx = 0; car.vy = 3; const y0 = c.y;
  for (let i = 0; i < 30; i++) { car.vy = 3; sim.step(); sim.events.length = 0; }
  check('a moving car carries the person on its roof', c.y - y0 > 1 && c.onCar === car.id && Math.abs(c.z - (car.z + 0.14 + CARS[1].hgt)) < 0.05, `carried ${f(c.y - y0)} z ${f(c.z)}`);
  step(sim, c, 0.8, 1, 0);
  check('walking off the roof drops you to the ground', c.z === G && c.onCar === -1, `z ${f(c.z)}`);
}
{
  // an oncoming car: stand still and you are run over; jump and you are not
  const run = (lead: number) => {
    const { sim, c } = make();
    put(c, 26, 20.5);
    const car = sim.addCar(1, 14, 20.5, G, 0);
    const drv = sim.addChar(KIND_COP, 14, 20.5, G); drv.ai = { car: -1, target: -1, walk: { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }, err: 0, ret: false, bustT: 0 };
    sim.enterCar(drv, car);
    let onRoof = false;
    for (let i = 0; i < 200; i++) {
      drv.input.throttle = 1;
      const gap = c.x - car.x - CARS[1].len / 2;
      c.input.jump = lead > 0 && gap < Math.hypot(car.vx, car.vy) * lead && gap > 0;
      sim.step(); sim.events.length = 0;
      if (c.onCar === car.id) onRoof = true;
    }
    return { hp: c.hp, onRoof };
  };
  const hit = run(0);
  check('standing in front of a speeding car gets you run over', hit.hp < 100, `hp ${hit.hp.toFixed(0)}`);
  const leads = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(l => ({ l, ...run(l) }));
  check('jumping as it arrives leaves you unhurt, whatever the timing within half a second', leads.filter(r => r.l <= 0.5).every(r => r.hp === 100), leads.map(r => `${r.l}s:${r.hp.toFixed(0)}${r.onRoof ? ' roof' : ''}`).join('  '));
  check('and at the right moment you land on its roof', leads.some(r => r.onRoof && r.hp === 100));
}
// ---- props are solid over their whole shape, and running into one slides you round it
{
  const { sim, c } = make(() => {}, [{ type: PropT.Dumpster, x: 24, y: 20.5, z: G, h: 0 }, { type: PropT.Planter, x: 24, y: 25.5, z: G, h: 0 }]);
  // nearest the character's centre gets to the dumpster's centre line (a bar from x 23.65 to 24.35) and to the planter
  const track = (secs: number, mx: number, my: number) => {
    let bar = 9, pl = 9;
    for (let i = 0; i < Math.round(secs * 60); i++) {
      step(sim, c, 1 / 60, mx, my);
      bar = Math.min(bar, Math.hypot(c.x - Math.max(23.65, Math.min(24.35, c.x)), c.y - 20.5));
      pl = Math.min(pl, Math.hypot(c.x - 24, c.y - 25.5));
    }
    return { bar, pl };
  };
  put(c, 21.5, 20.5); let m = track(2.0, 1, 0);
  check('running at the end of a dumpster: never inside it', m.bar > 0.58, `closest ${f(m.bar)} (body 0.2 + half-width 0.4)`);
  check('and you slide round it and carry on', c.x > 25, `x ${f(c.x)}`);
  put(c, 24.1, 19.0); m = track(2.0, 0, 1);
  check('running at its side: never inside it, and round you go', m.bar > 0.58 && c.y > 21.2, `closest ${f(m.bar)} y ${f(c.y)}`);
  put(c, 24, 23.5); m = track(2.0, 0, 1);
  check('a planter is never walked on to or through', c.z === G && m.pl > 0.48, `closest ${f(m.pl)} z ${f(c.z)}`);
  put(c, 24, 23.5); step(sim, c, 1.5);
  check('standing beside a prop does not move you', Math.abs(c.x - 24) < 0.01 && Math.abs(c.y - 23.5) < 0.01);
}
// ---- falls
{
  const drop = (blocks: number) => { const { sim, c } = make(); put(c, 20.5, 20.5); c.z = G + blocks; c.grounded = false; c.fallFrom = c.z; step(sim, c, 2.5); return c; };
  const hp = [2, 3, 4, 5, 6].map(b => drop(b).hp);
  check('a two-block fall does no harm', hp[0] === 100, `hp ${hp[0]}`);
  check('three to six blocks hurt more and more but are survivable', hp[1] < 100 && hp[1] > hp[2] && hp[2] > hp[3] && hp[3] > hp[4] && hp[4] > 0, `hp after 3, 4, 5, 6 blocks: ${hp.slice(1).map(h => h.toFixed(0)).join(', ')}`);
  check('seven blocks is fatal', drop(7).dead);
}
// ---- vehicles: no target marker, and the tank's turret
{
  const { sim, c } = make();
  const cop = sim.addChar(KIND_COP, 23.5, 20.5, G); cop.stunT = 1e9; cop.hp = 1e6; cop.ai = { car: -1, target: -1, walk: { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }, err: 0, ret: false, bustT: 0 };
  c.input.face = 0; c.input.aimId = cop.id; c.input.aimCar = false; sim.step();
  const before = c.candId;
  const tank = sim.addCar(CAR_TANK, 20.5, 18.5, G, 0);
  sim.enterCar(c, tank); sim.step();
  check('the target marker goes away once you are in a vehicle', before === cop.id && c.candId === -1 && c.lockId === -1, `before ${before} after ${c.candId}`);
  for (let i = 0; i < 90; i++) { c.input.face = Math.PI / 2; c.input.throttle = 0; sim.step(); sim.events.length = 0; }
  check('the tank turret swings round to the aim while the hull stays put', Math.abs(tank.turret - Math.PI / 2) < 0.02 && Math.abs(tank.h) < 0.02, `turret ${f(tank.turret)} hull ${f(tank.h)}`);
  c.input.fire = true; sim.step(); c.input.fire = false;
  const shell = sim.projs[sim.projs.length - 1];
  check('and the shell flies where the turret points', !!shell && Math.abs(Math.atan2(shell.vy, shell.vx) - Math.PI / 2) < 0.02, shell ? `heading ${f(Math.atan2(shell.vy, shell.vx))}` : 'no shell');
  for (let i = 0; i < 120; i++) { c.input.face = null; sim.step(); sim.events.length = 0; }
  check('with no aim the turret settles along the hull', Math.abs(tank.turret - tank.h) < 0.02);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
