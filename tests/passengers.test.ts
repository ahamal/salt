// Riding beside a team-mate who is driving, and shooting from the seat.
//   npx tsx tests/passengers.test.ts
import { loadMap, rig } from './nethelp';
import { Sim } from '../src/sim/sim';
import { defaultCfg, emptyInput, Char, Car } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';
import { Mat } from '../src/sim/world';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const map = loadMap('roadtest');

/** Open level ground: room for a car and people round it. */
function ground(sim: Sim) {
  const w = sim.world;
  for (let y = 8; y < w.h - 8; y += 2) for (let x = 8; x < w.w - 14; x += 2) {
    const z = w.surface(x + 0.5, y + 0.5, w.ground + 0.6);
    if (Math.abs(z - w.ground) > 0.01) continue;
    let ok = true;
    for (let dx = -4; dx <= 8 && ok; dx++) for (let dy = -5; dy <= 5 && ok; dy++) if (Math.abs(w.surface(x + 0.5 + dx, y + 0.5 + dy, z + 0.6) - z) > 0.01 || w.hitMat === Mat.Water || !sim.canStand(x + 0.5 + dx, y + 0.5 + dy, z)) ok = false;
    if (ok) return { x: x + 0.5, y: y + 0.5, z };
  }
  throw new Error('no open ground');
}
/** Four players alone: A and B on one side (in a team match), E on the other. A is at the wheel of a car; B stands at its far door. */
function scene(mode: 'tdm' | 'dm') {
  const sim = new Sim(map, { ...defaultCfg(), mode, human: false, bots: 4, seats: 4, copCap: 0, seed: 3, timeLimit: 1e9, fragLimit: 99, quiet: true });
  for (let i = 0; i < 4; i++) sim.seatTake(i, 'ABCE'[i]);
  const S = ground(sim);
  const [A, B, , E] = sim.players.map(p => sim.playerChar(p)!);
  const C = sim.playerChar(sim.players[2])!; C.x = S.x - 3; C.y = S.y + 4; C.z = S.z;
  const car = sim.addCar(1, S.x, S.y, S.z, 0);
  A.x = S.x; A.y = S.y; A.z = S.z; sim.enterCar(A, car);
  const [dx, dy] = sim.doorPoint(car, -1);
  B.x = dx; B.y = dy; B.z = S.z; B.invulnT = 0;
  E.x = S.x + 0.5; E.y = S.y - 5; E.z = S.z; E.invulnT = 0;
  const idle = () => { for (const p of sim.players) { const c = sim.playerChar(p); if (c) c.input = emptyInput(); } };
  const run = (n: number, f?: (t: number) => void) => { for (let t = 0; t < n; t++) { idle(); f?.(t); sim.step(); sim.events.length = 0; } };
  return { sim, S, A, B, E, car, run };
}
const press = (c: Char, t: number) => { c.input.enter = t < 3; };

{
  const { sim, A, B, E, car, run } = scene('tdm');
  run(90, t => press(B, t));
  check('pressing enter at the far door of a team-mate\'s car takes the other seat', car.rider === B.id && car.driver === A.id && B.car === car.id && A.car === car.id && A.stunT <= 0, `driver ${car.driver === A.id ? 'A' : '?'}, rider ${car.rider === B.id ? 'B' : car.rider}`);
  // the driver pulls away: the passenger goes with the car
  run(120, () => { A.input.throttle = 1; });
  // (like the driver, they are where the car was at the start of the tick)
  check('the passenger is carried with the car', Math.hypot(B.x - car.x, B.y - car.y) < 0.2 && Math.hypot(car.vx, car.vy) > 2, `car at ${car.x.toFixed(1)},${car.y.toFixed(1)}, doing ${Math.hypot(car.vx, car.vy).toFixed(1)}`);
  // stop, and shoot the enemy from the seat
  run(120, () => { A.input.handbrake = true; });
  E.x = car.x + 0.5; E.y = car.y - 4; E.hp = 30; E.invulnT = 0; E.z = car.z;
  B.wp = Wp.Pistol;
  const kills = sim.players[1].kills, hpA = A.hp;
  run(240, () => { A.input.handbrake = true; E.x = car.x + 0.5; E.y = car.y - 4; B.input.face = Math.atan2(E.y - B.y, E.x - B.x); B.input.fire = true; });
  check('the passenger shoots from the seat and scores', sim.players[1].kills === kills + 1 && E.dead, `B has ${sim.players[1].kills} kill(s); enemy ${E.dead ? 'dead' : 'at ' + E.hp.toFixed(0)}`);
  check('without hurting the driver or the car they sit in', A.hp === hpA && !A.dead && car.hp > 0 && !car.dead, `driver ${A.hp}, car ${car.hp.toFixed(0)}`);
  // out again
  run(60, t => { A.input.handbrake = true; press(B, t); });
  check('enter again and the passenger gets out; the driver stays', B.car < 0 && car.rider < 0 && car.driver === A.id && !B.dead && Math.hypot(B.x - car.x, B.y - car.y) < 2.2, `B is ${Math.hypot(B.x - car.x, B.y - car.y).toFixed(2)} from the car`);
  sim.restoreWorld();
}
{
  // the car is wrecked with both aboard
  const { sim, A, B, car, run } = scene('tdm');
  run(90, t => press(B, t));
  const riding = car.rider === B.id;
  sim.explodeCar(car);
  run(5);
  check('when the car blows up the driver dies and the passenger is thrown clear', riding && A.dead && !B.dead && B.car < 0 && B.hp < 100 && B.stunT > 0, `driver ${A.dead ? 'dead' : 'alive'}, passenger at ${B.hp.toFixed(0)} hp, ${Math.hypot(B.x - car.x, B.y - car.y).toFixed(1)} blocks off`);
  sim.restoreWorld();
}
{
  // an enemy takes the car: both come out
  const { sim, A, B, E, car, run } = scene('tdm');
  run(90, t => press(B, t));
  const [dx, dy] = sim.doorPoint(car, 1);
  E.x = dx; E.y = dy;
  run(120, t => press(E, t));
  check('an enemy who takes the car puts both of them out on the road', car.driver === E.id && A.car < 0 && B.car < 0 && car.rider < 0 && !A.dead && !B.dead, `at the wheel: ${car.driver === E.id ? 'E' : '?'}`);
  sim.restoreWorld();
}
{
  // outside a team match nobody rides: getting into somebody's car is taking it
  const { sim, A, B, car, run } = scene('dm');
  run(120, t => press(B, t));
  check('in a match without teams, the same key takes the car', car.driver === B.id && A.car < 0 && car.rider < 0, `at the wheel: ${car.driver === B.id ? 'B' : car.driver === A.id ? 'A' : '?'}`);
  sim.restoreWorld();
}
{
  // a bot rides with a team-mate who stops beside it, and shoots from the seat
  const sim = new Sim(map, { ...defaultCfg(), mode: 'tdm', human: false, bots: 4, seats: 4, copCap: 0, seed: 5, timeLimit: 1e9, fragLimit: 99, quiet: true });
  sim.seatTake(0, 'A');
  const S = ground(sim);
  const A = sim.playerChar(sim.players[0])!, bot = sim.playerChar(sim.players[1])!;
  const car: Car = sim.addCar(1, S.x, S.y, S.z, 0);
  A.x = S.x; A.y = S.y; A.z = S.z; sim.enterCar(A, car); A.invulnT = 1e9;
  let rode = false, shots = 0;
  for (let t = 0; t < 900; t++) {
    A.input = emptyInput(); A.input.handbrake = true;
    if (!rode) { const [dx, dy] = sim.doorPoint(car, -1); if (bot.car < 0 && bot.door === 0 && t % 120 === 0) { bot.x = dx; bot.y = dy - 0.3; bot.z = S.z; } }
    for (const p of sim.players) if (p.idx >= 2) { const e = sim.playerChar(p); if (e) { e.x = S.x + 2 + p.idx; e.y = S.y - 5; e.z = S.z; e.hp = 100; } }
    sim.step();
    if (car.rider === bot.id) rode = true;
    for (const e of sim.events) if (e.t === 'shot' && rode && bot.car === car.id) shots++;
    sim.events.length = 0;
  }
  check('a bot gets into a team-mate\'s car that is standing beside it', rode, `rode ${rode}`);
  check('and fires from the seat at an enemy in sight', shots > 3, `${shots} shots`);
  sim.restoreWorld();
}
{
  // online: the passenger's client sees itself in the car and does not try to drive it
  const r = rig('roadtest', { mode: 'tdm', seats: 4, cops: 0 });
  const a = r.join(), b = r.join({ delay: 3 });
  for (let t = 0; t < 60; t++) r.step();
  const sv = r.server.sim, S = ground(sv);
  sv.cfg.still = true; // (the two bots on the other side stand where they are)
  const A = sv.playerChar(sv.players[a.seat])!, B = sv.playerChar(sv.players[b.seat])!;
  const car = sv.addCar(1, S.x, S.y, S.z, 0);
  A.x = S.x; A.y = S.y; A.z = S.z; sv.enterCar(A, car); A.invulnT = B.invulnT = 1e9;
  const [dx, dy] = sv.doorPoint(car, -1); B.x = dx; B.y = dy; B.z = S.z;
  let top = 0, drove = false;
  for (let t = 0; t < 240; t++) {
    r.step((i, tt) => { const inp = emptyInput(); if (i === 1) inp.enter = t < 3; if (i === 0 && t > 90) inp.throttle = 1; void tt; return inp; });
    a.frame(0.5); b.frame(0.5);
    top = Math.max(top, Math.hypot(car.vx, car.vy)); if (a.ahead && Math.hypot(car.vx, car.vy) > 2) drove = true;
  }
  const own = b.ownChar(), rc = b.sim!.carMap.get(car.id);
  check('online, the passenger\'s own copy has them in the car, carried and not predicted', car.rider === B.id && !!own && own.car === car.id && !!rc && rc.rider === own.id && !b.ahead && Math.hypot(own.x - rc.x, own.y - rc.y) < 0.2, `own.car ${own?.car}, ahead ${b.ahead}`);
  check('and the driver\'s copy still drives it ahead of the server', drove, `driver predicting ${a.ahead}, car reached ${top.toFixed(1)} blocks a second`);
  r.server.close();
}
process.exit(failed ? 1 : 0);
