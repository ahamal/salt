// Measures the numbers that decide "feel": car acceleration, braking, turning,
// jumps on foot, the canal stunt jump, and weapon time-to-kill.
import { generateMap } from '../src/map/island';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, DT, MOVE } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
import { WDEF, Wp } from '../src/sim/data/weapons';
const map = generateMap();
const mk = () => new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 });

console.log('CAR            top  0-80%  brake  turnR@70%  hbTurn(deg/s)');
for (let t = 0; t < CARS.length; t++) {
  const def = CARS[t];
  // straight line on the long north ring road, heading east
  let sim = mk(); let c = sim.humanChar()!; c.invulnT = 1e9;
  for (const o of sim.cars) sim.removeCar(o);
  (sim as any).cleanup?.();
  let car = sim.addCar(t, 14, 10.5, 3, 0); sim.enterCar(c, car);
  let t80 = -1, top = 0;
  for (let i = 0; i < 6 * TICK; i++) {
    c.input.throttle = 1; sim.cars = sim.cars.filter(o => o === car); sim.chars = sim.chars.filter(o => o === c);
    sim.step();
    const sp = Math.hypot(car.vx, car.vy); top = Math.max(top, sp);
    if (t80 < 0 && sp >= def.max * 0.8) t80 = i * DT;
  }
  const x0 = car.x; let bd = 0;
  for (let i = 0; i < 4 * TICK; i++) { c.input.throttle = -1; sim.cars = [car]; sim.chars = [c]; sim.step(); if (car.vx <= 0.3) { bd = car.x - x0; break; } }
  // turning circle at 70% speed in the big plaza-free area: use the wide road, measure yaw rate
  sim = mk(); c = sim.humanChar()!; c.invulnT = 1e9;
  car = sim.addCar(t, 14, 10.5, 3, 0); sim.enterCar(c, car);
  let yaw = 0, sp70 = 0;
  for (let i = 0; i < 5 * TICK; i++) {
    sim.cars = [car]; sim.chars = [c];
    const sp = Math.hypot(car.vx, car.vy);
    if (sp < def.max * 0.7) { c.input.throttle = 1; c.input.steer = 0; sim.step(); continue; }
    const h0 = car.h; c.input.steer = 1; c.input.throttle = 0.4; sim.step(); yaw = (car.h - h0) / DT; sp70 = sp; break;
  }
  // handbrake turn rate at 70%
  const h1 = car.h; c.input.handbrake = true; c.input.steer = 1; sim.cars = [car]; sim.chars = [c]; sim.step();
  const hb = (car.h - h1) / DT;
  console.log(`${def.name.padEnd(12)} ${top.toFixed(1).padStart(5)} ${t80.toFixed(2).padStart(6)} ${bd.toFixed(1).padStart(6)} ${(sp70 / yaw).toFixed(2).padStart(9)} ${(hb * 57.3).toFixed(0).padStart(8)}`);
}

// jump distance on foot
{
  const sim = mk(); const c = sim.humanChar()!; c.invulnT = 1e9; sim.cars = []; sim.chars = [c];
  c.x = 14; c.y = 10.5; c.z = 3; c.h = 0;
  for (let i = 0; i < 40; i++) { c.input.mx = 1; c.input.face = 0; sim.chars = [c]; sim.cars = []; sim.step(); }
  const x0 = c.x; let peak = 0, air = 0;
  c.input.jump = true; sim.step(); c.input.jump = false;
  while (!c.grounded && air < 200) { sim.chars = [c]; sim.cars = []; sim.step(); peak = Math.max(peak, c.z - 3); air++; }
  console.log(`\nJUMP running: distance ${(c.x - x0).toFixed(2)} blocks, peak ${peak.toFixed(2)}, air ${(air * DT).toFixed(2)}s, run speed ${c.speed}`);
}

// sprint, stamina, sprint jump, roll
{
  const sim = mk(); const c = sim.humanChar()!; c.invulnT = 1e9;
  const only = () => { sim.chars = [c]; sim.cars = []; };
  c.x = 14; c.y = 10.5; c.z = 3; c.h = 0; only();
  let t = 0, top = 0;
  while (!c.winded && t < 20) { c.input.mx = 1; c.input.face = 0; c.input.sprint = true; only(); sim.step(); t += DT; top = Math.max(top, Math.hypot(c.vx, c.vy)); }
  const sprintSecs = t;
  c.input.sprint = false; c.input.mx = 0; t = 0;
  while (c.stamina < 1 && t < 20) { only(); sim.step(); t += DT; }
  console.log(`SPRINT: top speed ${top.toFixed(2)} (run ${MOVE.run}), lasts ${sprintSecs.toFixed(1)}s, full refill ${t.toFixed(1)}s after stopping`);
  c.x = 14; c.y = 10.5; c.vx = c.vy = 0;
  for (let i = 0; i < 40; i++) { c.input.mx = 1; c.input.face = 0; c.input.sprint = true; only(); sim.step(); }
  const x0 = c.x; let air = 0, peak = 0;
  c.input.jump = true; sim.step(); c.input.jump = false;
  while (!c.grounded && air < 200) { only(); sim.step(); peak = Math.max(peak, c.z - 3); air++; }
  console.log(`SPRINT JUMP: distance ${(c.x - x0).toFixed(2)} blocks, peak ${peak.toFixed(2)}, air ${(air * DT).toFixed(2)}s`);
  c.input.sprint = false; c.input.mx = 0;
  for (let i = 0; i < 240; i++) { only(); sim.step(); }
  const r0 = c.x; c.h = 0; c.input.face = 0; c.input.roll = true; sim.step(); c.input.roll = false;
  let rt = 0; while (c.rollT > 0) { only(); sim.step(); rt += DT; }
  for (let i = 0; i < 20; i++) { only(); sim.step(); }
  console.log(`ROLL: distance ${(c.x - r0).toFixed(2)} blocks in ${rt.toFixed(2)}s, bullets pass for the first ${MOVE.rollImmune}s, cooldown ${MOVE.rollCooldown}s, costs ${MOVE.rollCost * 100}% stamina`);
}

// steering assist: a hands-off car, nudged off line, should come back to its lane
{
  for (const on of [true, false]) {
    const sim = mk(); sim.cfg.steerAssist = on; sim.players[sim.human].opts.steerAssist = on;
    const c = sim.humanChar()!; c.invulnT = 1e9;
    for (const o of sim.cars) sim.removeCar(o);
    const car = sim.addCar(1, 16, 10.9, 3, 0.1); sim.enterCar(c, car); // eastbound lane centre is y = 10.5
    let maxOff = 0, end = 0;
    for (let i = 0; i < 6 * TICK; i++) { c.input.throttle = car.x < 60 ? 0.6 : 0; c.input.steer = 0; sim.cars = [car]; sim.chars = [c]; sim.step(); if (car.x > 20) maxOff = Math.max(maxOff, Math.abs(car.y - 10.5)); end = Math.abs(car.y - 10.5); }
    console.log(`STEERING AID ${on ? 'on ' : 'off'}: started 0.4 off-centre and 6 degrees askew; after ${(car.x - 16).toFixed(0)} blocks it is ${end.toFixed(2)} from the lane centre (worst ${maxOff.toFixed(2)})`);
  }
  const yaw = (on: boolean) => { const sim = mk(); sim.cfg.steerAssist = on; sim.players[sim.human].opts.steerAssist = on; const c = sim.humanChar()!; c.invulnT = 1e9; const car = sim.addCar(1, 16, 10.5, 3, 0); sim.enterCar(c, car); for (let i = 0; i < 120; i++) { c.input.throttle = 1; sim.cars = [car]; sim.chars = [c]; sim.step(); } const h0 = car.h; c.input.steer = 1; sim.cars = [car]; sim.chars = [c]; sim.step(); return (car.h - h0) * 60; };
  console.log(`STEERING AID: yaw rate on a full turn is ${yaw(true).toFixed(2)} rad/s with it on and ${yaw(false).toFixed(2)} with it off`);
}

// canal stunt jump with each car (ramp at x=98..99, rows 82-83, heading east; canal x=100..103)
console.log('\nCANAL JUMP (run-up from x=67)');
for (const t of [0, 1, 3, 4, 5, 6]) {
  const sim = mk(); const c = sim.humanChar()!; c.invulnT = 1e9;
  const car = sim.addCar(t, 68, 83, 3, 0); sim.enterCar(c, car);
  let res = 'timeout', maxZ = 0, spAt = 0;
  for (let i = 0; i < 12 * TICK; i++) {
    c.input.throttle = 1; c.input.steer = 0; sim.cars = sim.cars.filter(o => o === car); sim.chars = [c];
    sim.step();
    maxZ = Math.max(maxZ, car.z);
    if (car.x > 97.5 && !spAt) spAt = Math.hypot(car.vx, car.vy);
    if (car.sinkT > 0 || car.dead) { res = `SPLASH at x=${car.x.toFixed(1)}`; break; }
    if (car.x > 104.5 && car.grounded) { res = `landed x=${car.x.toFixed(1)} hp ${car.hp.toFixed(0)}/${CARS[t].hp}`; break; }
  }
  console.log(`${CARS[t].name.padEnd(10)} speed at ramp ${spAt.toFixed(1)}  peak z ${maxZ.toFixed(2)}  ${res}`);
}

// time to kill a 100 hp target at point blank, all shots landing
console.log('\nWEAPON     dps    ttk(100hp)  shots');
for (let w = 0; w < WDEF.length; w++) {
  const d = WDEF[w];
  if (w === Wp.Electro) { console.log(`${d.name.padEnd(9)} ${d.dmg.toFixed(0).padStart(5)} ${(100 / d.dmg).toFixed(2).padStart(9)}s  beam`); continue; }
  if (w === Wp.Molotov) { console.log(`${d.name.padEnd(9)}  burn 26/s for 2.5s after leaving the fire`); continue; }
  const per = d.dmg * d.pellets, shots = Math.ceil(100 / per);
  console.log(`${d.name.padEnd(9)} ${(per / Math.max(d.cd, DT)).toFixed(0).padStart(5)} ${((shots - 1) * d.cd).toFixed(2).padStart(9)}s  ${shots}`);
}
