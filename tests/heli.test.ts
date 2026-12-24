// The helicopter: spin-up, lift, hover, climbing over buildings, landing on roofs, knocks, the gun, and coming down.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Car, KIND_PLAYER, KIND_COP } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { Wp } from '../src/sim/data/weapons';
import { Rng } from '../src/sim/rng';
import type { GameMap } from '../src/sim/gamemap';
const CAR_HELI = CARS.findIndex(c => c.name === 'Helicopter');

const G = 3, N = 60;
let fails = 0;
const f = (n: number) => n.toFixed(2);
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
function make(build: (w: World) => void = () => {}): Sim {
  const w = new World(N, N, 12, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Road);
  for (let i = 0; i < N; i++) for (const [x, y] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) for (let l = G; l < 12; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1);
  build(w);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 4.5, y: 4.5, z: G }], spots: [], paveCells: [], props: [] };
  return new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
}
function piloted(sim: Sim, x: number, y: number, h = 0): { car: Car; d: Char } {
  const car = sim.addCar(CAR_HELI, x, y, G, h);
  const d = sim.addChar(KIND_PLAYER, x, y, G); d.invulnT = 1e9; d.player = sim.human;
  sim.enterCar(d, car);
  return { car, d };
}
type In = { thr?: number; steer?: number; up?: boolean; down?: boolean; fire?: boolean; face?: number | null };
function fly(sim: Sim, d: Char, secs: number, i: In = {}, each?: () => void) {
  for (let k = 0; k < Math.round(secs * 60); k++) {
    d.input.throttle = i.thr ?? 0; d.input.steer = i.steer ?? 0; d.input.handbrake = !!i.up; d.input.special = !!i.down; d.input.fire = !!i.fire; d.input.face = i.face ?? null;
    sim.step(); sim.events.length = 0; each?.();
  }
}
const building = (x0: number, y0: number, x1: number, y1: number, h: number) => (w: World) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let l = G; l < G + h; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); };
function inWall(sim: Sim, car: Car): number {
  const def = CARS[car.type], c = Math.cos(car.h), s = Math.sin(car.h), w = sim.world; let worst = 0;
  for (let i = 0; i <= 10; i++) for (const [lx, ly] of [[def.len / 2 * (i / 5 - 1), def.wid / 2], [def.len / 2 * (i / 5 - 1), -def.wid / 2], [def.len / 2, def.wid / 2 * (i / 5 - 1)], [-def.len / 2, def.wid / 2 * (i / 5 - 1)]]) {
    const x = car.x + c * lx - s * ly, y = car.y + s * lx + c * ly;
    if (w.solidAt(x, y, car.z + 0.4)) worst = Math.max(worst, Math.min(x - Math.floor(x), Math.floor(x) + 1 - x, y - Math.floor(y), Math.floor(y) + 1 - y));
  }
  return worst;
}

{ // spin-up, lift-off, hover
  const sim = make(); const { car, d } = piloted(sim, 20, 20);
  fly(sim, d, 0.6, { up: true });
  check('it does not leave the ground until the rotor is up to speed', car.grounded && car.z === G, `rotor ${f(car.rotor)}`);
  fly(sim, d, 2.5, { up: true });
  check('with the rotor at speed, holding climb lifts it', !car.grounded && car.z > G + 2, `z ${f(car.z - G)} above the ground`);
  fly(sim, d, 0.6); // let the climb die away
  const z0 = car.z, x0 = car.x, y0 = car.y;
  fly(sim, d, 3);
  check('hands off, it hovers where it is', Math.abs(car.z - z0) < 0.05 && Math.hypot(car.x - x0, car.y - y0) < 0.2, `drifted ${f(car.z - z0)} up, ${f(Math.hypot(car.x - x0, car.y - y0))} across`);
  fly(sim, d, 2.5, { thr: 1 });
  const sp = Math.hypot(car.vx, car.vy);
  check('throttle flies it forward, fast', sp > 8 && sp < CARS[CAR_HELI].max + 0.6, `${f(sp)} blocks a second`);
  const h0 = car.h; fly(sim, d, 1, { steer: 1 });
  check('steering swings it round', Math.abs(car.h - h0) > 1.5, `turned ${f(car.h - h0)} rad`);
  fly(sim, d, 2); const zb = car.z;
  fly(sim, d, 5, { down: true });
  check('holding sink brings it down to a soft landing', car.grounded && Math.abs(car.z - G) < 0.01 && car.hp > CARS[CAR_HELI].hp - 12, `from ${f(zb - G)} up; health ${f(car.hp)} of ${CARS[CAR_HELI].hp}`);
}
{ // over a building and on to its roof
  const sim = make(building(28, 16, 35, 24, 4)); const { car, d } = piloted(sim, 20, 20, 0);
  fly(sim, d, 4.2, { up: true });
  check('it climbs higher than a four-storey building', car.z > G + 4.6, `z ${f(car.z - G)}`);
  // fly to the middle of the roof, stop over it, and come down
  for (let k = 0; k < 1500 && !(car.grounded && k > 10); k++) {
    const off = 31.5 - car.x, over = Math.abs(off) < 0.6 && Math.abs(car.vx) < 0.6;
    d.input.throttle = Math.max(-1, Math.min(1, off * 0.5 - car.vx * 0.45)); d.input.steer = 0;
    d.input.handbrake = false; d.input.special = over;
    sim.step(); sim.events.length = 0;
  }
  check('and lands on the roof', car.grounded && Math.abs(car.z - (G + 4)) < 0.01, `z ${f(car.z - G)} at x ${f(car.x)}`);
  const exit = () => { d.input.enter = true; sim.step(); d.input.enter = false; for (let k = 0; k < 40; k++) { sim.step(); sim.events.length = 0; } };
  d.input.special = false; exit();
  check('the pilot can get out on the roof', d.car < 0 && Math.abs(d.z - (G + 4)) < 0.3, `pilot z ${f(d.z - G)}`);
}
{ // walls
  let worst = 0, hurt = false;
  for (let k = 0; k < 8; k++) {
    const sim = make(building(30, 10, 34, 30, 8)); const { car, d } = piloted(sim, 20, 20, (k - 4) * 0.2);
    fly(sim, d, 2.6, { up: true });
    const hp = car.hp;
    fly(sim, d, 4, { thr: 1 }, () => { worst = Math.max(worst, inWall(sim, car)); });
    if (car.hp < hp || car.dead) hurt = true;
  }
  check('flown into the side of a tower it stops against it, not inside it', worst <= 0.04, `deepest ${f(worst)}`);
  check('and is damaged by the knock', hurt);
}
{ // ceiling
  const sim = make(); const { car, d } = piloted(sim, 20, 20);
  fly(sim, d, 12, { up: true });
  check('it cannot climb out of the top of the world', car.z <= sim.world.lv + 1.51, `z ${f(car.z)}, world is ${sim.world.lv} levels`);
  // bailing out up there
  d.invulnT = 0; d.input.handbrake = false;
  d.input.enter = true; sim.step(); d.input.enter = false;
  for (let k = 0; k < 400; k++) { sim.step(); sim.events.length = 0; }
  check('a pilot who jumps out at that height does not survive it', d.dead && d.car < 0);
  check('and the empty machine comes down by itself', car.grounded, `z ${f(car.z - G)}`);
}
{ // shot down
  const sim = make(); const { car, d } = piloted(sim, 20, 20);
  fly(sim, d, 4, { up: true });
  let booms = 0;
  sim.damageCar(car, 999, -1);
  for (let k = 0; k < 600; k++) { sim.step(); for (const e of sim.events) if (e.t === 'boom') booms++; sim.events.length = 0; }
  check('destroyed in the air, the wreck falls and goes up again where it lands', car.dead && car.grounded && Math.abs(car.z - G) < 0.01 && booms >= 2, `${booms} blasts, dead ${car.dead} grounded ${car.grounded} z ${f(car.z - G)} vz ${f(car.vz)} rotor ${f(car.rotor)}`);
}
{ // the nose gun
  const sim = make(); const { car, d } = piloted(sim, 20, 20, 0);
  const cop = sim.addChar(KIND_PLAYER, 27, 20.6, G); cop.hp = 1e6; cop.stunT = 1e9; // a stand-in enemy that stays put
  fly(sim, d, 3.2, { up: true });
  const hp = cop.hp, rounds = car.mg;
  fly(sim, d, 1.5, { fire: true, face: 0 });
  check('the nose gun tips down on to an enemy on the ground ahead', cop.hp < hp - 30 && car.mg < rounds, `from ${f(car.z - G)} up: ${Math.round(hp - cop.hp)} damage with ${rounds - car.mg} rounds`);
}
{ // shot at from the ground
  const sim = make(); const { car, d } = piloted(sim, 20, 20, 0);
  fly(sim, d, 2.6, { up: true }); fly(sim, d, 1);
  const me = sim.humanChar()!; me.x = 16; me.y = 20; me.z = G; me.invulnT = 1e9; me.wp = Wp.SMG; me.ammo[Wp.SMG] = 200;
  const hp = car.hp;
  for (let k = 0; k < 120; k++) { me.input.fire = true; me.input.face = 0; me.input.aimId = car.id; me.input.aimCar = true; d.input.handbrake = false; sim.step(); sim.events.length = 0; }
  check('somebody on the ground can lock on to it and hit it', car.hp < hp, `${f(car.z - G)} up: health ${f(hp)} -> ${f(car.hp)}`);
}
{ // a long random flight among buildings
  const rng = new Rng(5);
  const sim = make(w => { const r = new Rng(9); for (let k = 0; k < 40; k++) { const x = r.int(6, 50), y = r.int(6, 50); if (Math.abs(x - 20) < 4 && Math.abs(y - 20) < 4) continue; building(x, y, x + r.int(0, 3), y + r.int(0, 3), r.int(1, 7))(w); } });
  const { car, d } = piloted(sim, 20, 20);
  let worst = 0, nan = false, i: In = {};
  for (let k = 0; k < 60 * 180; k++) {
    if (k % 50 === 0) i = { thr: rng.chance(0.75) ? 1 : -1, steer: rng.range(-1, 1), up: rng.chance(0.4), down: rng.chance(0.3) };
    d.input.throttle = i.thr!; d.input.steer = i.steer!; d.input.handbrake = !!i.up; d.input.special = !!i.down;
    sim.step(); sim.events.length = 0;
    car.hp = CARS[CAR_HELI].hp; car.fireT = -1;
    if (!isFinite(car.x + car.y + car.z + car.h)) nan = true;
    worst = Math.max(worst, inWall(sim, car));
  }
  check('three minutes of random flying among buildings: never inside one, never lost', worst <= 0.05 && !nan && car.z >= G - 0.01, `deepest ${f(worst)}; ended at z ${f(car.z - G)}`);
}
{ // jumping out: the height decides
  const bail = (secsUp: number) => {
    const sim = make(); const { car, d } = piloted(sim, 20, 20);
    fly(sim, d, 1.5 + secsUp, { up: true }); fly(sim, d, 0.6);
    const h = car.z - G; d.invulnT = 0; d.hp = 100;
    d.input.enter = true; sim.step(); d.input.enter = false;
    for (let k = 0; k < 300; k++) { d.input.handbrake = false; sim.step(); sim.events.length = 0; }
    return { h, hp: d.hp, dead: d.dead, out: d.car < 0 };
  };
  const low = bail(0.2), mid = bail(0.75), high = bail(2.2);
  check('jumping out low is free', low.out && !low.dead && low.hp === 100, `from ${f(low.h)} up: health ${f(low.hp)}`);
  check('from higher it costs health', mid.out && !mid.dead && mid.hp < 95, `from ${f(mid.h)} up: health ${f(mid.hp)}`);
  check('and from high up it kills', high.out && high.dead, `from ${f(high.h)} up`);
}
{ // it does not take much to bring down
  const sim = make(); const { car, d } = piloted(sim, 20, 20, 0);
  fly(sim, d, 2.6, { up: true }); fly(sim, d, 1);
  const me = sim.humanChar()!; me.x = 16; me.y = 20; me.z = G; me.invulnT = 1e9; me.wp = Wp.SMG; me.ammo[Wp.SMG] = 200;
  let t = 0;
  while (!car.dead && car.fireT < 0 && t < 600) { me.input.fire = true; me.input.face = 0; me.input.aimId = car.id; me.input.aimCar = true; d.input.handbrake = false; sim.step(); sim.events.length = 0; t++; }
  check('a couple of seconds of SMG fire from the ground brings it down', t < 200, `${f(t / 60)} s to set it burning`);
}
{ // police shoot at it
  const sim = make(); sim.cfg.copCap = 3; const { car, d } = piloted(sim, 20, 20, 0);
  const p = sim.players[sim.human]; p.heat = 100; p.wanted = 2;
  sim.humanChar()!.dead = true; p.char = d.id; // the pilot is the wanted player
  fly(sim, d, 2.6, { up: true }); fly(sim, d, 0.5);
  const cops: Char[] = [];
  for (let i = 0; i < 2; i++) { const cop = sim.addChar(KIND_COP, 15 + i, 22, G); cop.speed = 2.95; cop.ai = { car: -1, target: p.idx, walk: { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }, err: 0, ret: false, bustT: 0 }; cops.push(cop); }
  const hp = car.hp; let shots = 0;
  for (let k = 0; k < 600 && !car.dead; k++) { p.heat = 100; d.input.handbrake = false; sim.step(); for (const e of sim.events) if (e.t === 'shot') shots++; sim.events.length = 0; }
  check('officers on the ground fire up at a helicopter and hit it', shots > 3 && (car.hp < hp || car.dead), `${shots} shots, health ${f(hp)} -> ${f(car.hp)}${car.dead ? ' (destroyed)' : ''}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
