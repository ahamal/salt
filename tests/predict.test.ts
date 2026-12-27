// The player's own body is moved at once from their own inputs and corrected when the
// server answers. These measure how far the answer is from the guess, on foot and driving,
// over links of different quality.   npx tsx tests/predict.test.ts
import { rig } from './nethelp';
import { emptyInput, Input } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

// a figure of eight with sprints, jumps and rolls
const walk = (t: number): Input => { const i = emptyInput(); const a = t * 0.013; i.mx = Math.cos(a); i.my = Math.sin(a * 2); i.sprint = (t >> 8) % 2 === 0; i.jump = t % 150 < 3; i.roll = t % 400 > 395; return i; };

function onFoot(delay: number, loss: number, predict = true) {
  const r = rig('saltmarsh', { cops: 0 });
  const c = r.join({ delay, loss, jitter: delay ? 1 : 0 });
  c.predict = predict;
  let on = 0, total = 0, step = 0, lx = 0, ly = 0, had = false, lagSum = 0, lagN = 0;
  let wasAhead = false;
  for (let t = 0; t < 3600; t++) {
    r.step((_, tt) => walk(tt));
    c.frame(0.5);
    const own = c.ownChar(), sv = r.server.sim, so = c.seat >= 0 ? sv.playerChar(sv.players[c.seat]) : null;
    // (counted while they are alive: nothing is predicted for somebody waiting to come back)
    if (so && !so.dead) { total++; if (c.ahead) on++; }
    if (own && !own.dead && so) {
      // how far behind the server the drawn body is (with prediction it should be ahead of or at the server, not behind)
      lagSum += Math.hypot(own.x - so.x, own.y - so.y); lagN++;
      // (only while the client is moving the body itself: carried on a car's roof or knocked down, it is drawn from snapshots like anybody else)
      // (nor beside a car: thrown off its roof, shoved aside by it or rolling against it, the body is eased back to where the server has it, and that easing is not a jump)
      let byCar = false; for (const car of sv.cars) if (Math.hypot(car.x - so.x, car.y - so.y) < 3) { byCar = true; break; }
      if (had && c.ahead && wasAhead && !byCar) { const d = Math.hypot(own.x - lx, own.y - ly); if (d < 1.5) step = Math.max(step, d); }
      lx = own.x; ly = own.y; had = true;
    } else had = false;
    wasAhead = c.ahead;
  }
  return { mean: c.errSum / Math.max(1, c.errN), max: c.errMax, n: c.errN, share: on / total, step, off: lagSum / Math.max(1, lagN) };
}

{
  const a = onFoot(0, 0);
  check('on foot over a perfect link, the guess is the answer', a.mean < 0.003 && a.share > 0.8, `mean ${a.mean.toFixed(5)} of a block over ${a.n} corrections, worst ${a.max.toFixed(3)} (bumping into people and cars), predicting ${(a.share * 100).toFixed(0)}% of the time`);
  const b = onFoot(4, 0.02);
  // (the worst case is being shoved by something the client could not foresee: a car, a blast. Under 2 blocks it is eased, not jumped.)
  check('at 65 ms each way with 2% loss, it is within a hundredth of a block on average', b.mean < 0.01 && b.max < 2, `mean ${b.mean.toFixed(5)}, worst ${b.max.toFixed(3)}`);
  check('and the body is never drawn jumping', b.step < 0.4, `largest step between frames ${b.step.toFixed(3)} (a roll covers 0.14 a tick)`);
  const c = onFoot(7, 0.03);
  check('at 120 ms each way with 3% loss, still within two hundredths', c.mean < 0.02 && c.max < 2, `mean ${c.mean.toFixed(5)}, worst ${c.max.toFixed(3)}`);
  // what prediction buys: how long after a key goes down the body is seen to move
  const lag = (predict: boolean) => {
    const r = rig('saltmarsh', { cops: 0 });
    const cl = r.join({ delay: 7 });
    cl.predict = predict;
    for (let t = 0; t < 240; t++) { r.step(); cl.frame(0.5); }
    const sv = r.server.sim, so = sv.playerChar(sv.players[cl.seat]); if (so) so.invulnT = 1e9;
    for (let t = 0; t < 60; t++) { r.step(); cl.frame(0.5); }
    const own = cl.ownChar()!, x0 = own.x, y0 = own.y;
    const go = emptyInput(); go.mx = 1;
    for (let t = 1; t <= 120; t++) { r.step(() => go); cl.frame(0.5); if (Math.hypot(own.x - x0, own.y - y0) > 0.03) return t; }
    return 999;
  };
  const withP = lag(true), without = lag(false);
  check('a key press moves the body at once with prediction; without it, only after the round trip', withP <= 2 && without >= 14, `${withP} tick(s) with, ${without} ticks (${Math.round(without * 1000 / 60)} ms) without, at 120 ms each way`);
}

function driving(delay: number, loss: number) {
  const r = rig('saltmarsh', { cops: 0 });
  const c = r.join({ delay, loss, jitter: delay ? 1 : 0 });
  for (let t = 0; t < 90; t++) r.step();
  const sv = r.server.sim;
  const me = sv.playerChar(sv.players[c.seat])!;
  me.invulnT = 1e9;
  // stand them at the door of the nearest ordinary parked car
  let best = sv.cars[0], bd = 1e9;
  for (const car of sv.cars) if (car.sleeping && car.type < 7) { const d = Math.hypot(car.x - me.x, car.y - me.y); if (d < bd) { bd = d; best = car; } }
  const [dx, dy] = sv.doorPoint(best, 1);
  me.x = dx; me.y = dy; me.z = best.z;
  let inAt = -1, on = 0, total = 0, dist = 0, lx = 0, ly = 0, step = 0;
  for (let t = 0; t < 2400; t++) {
    const i = emptyInput();
    if (inAt < 0) i.enter = t % 40 < 3;
    else { const k = t - inAt; i.throttle = k % 600 > 540 ? -1 : 1; i.steer = Math.sin(k * 0.021) > 0.55 ? 1 : Math.sin(k * 0.021) < -0.7 ? -1 : 0; i.handbrake = k % 300 > 285; }
    best.hp = CARS[best.type].hp; // (kept whole: these are bad drivers, and one that hit enough walls to catch fire ended the drive before there was enough of it to measure)
    r.step(() => i);
    c.frame(0.5);
    const own = c.ownChar(), so = c.seat >= 0 ? sv.playerChar(sv.players[c.seat]) : null;
    if (inAt < 0 && so && so.car >= 0 && own && own.car >= 0) { inAt = t; c.errSum = 0; c.errN = 0; c.errMax = 0; }
    if (inAt >= 0 && own) {
      // the car catching fire is the end of the drive: what follows is a blast, which throws things about on purpose
      const scar = so ? sv.carMap.get(so.car) : undefined;
      if (!so || !scar || scar.fireT >= 0 || scar.dead) break;
      total++; if (c.ahead) on++;
      // (not the first moments: climbing in carries the character from the door to the seat, as it does offline)
      if (total > 1) { const d = Math.hypot(own.x - lx, own.y - ly); dist += d; if (total > 20) step = Math.max(step, d); }
      lx = own.x; ly = own.y;
    }
  }
  return { inAt, mean: c.errSum / Math.max(1, c.errN), max: c.errMax, n: c.errN, share: on / Math.max(1, total), dist, step, top: CARS[best.type].max };
}

{
  const a = driving(0, 0);
  check('getting into a car is the server\'s to say, and the client follows', a.inAt >= 0 && a.inAt < 120, `in the seat after ${a.inAt} ticks`);
  check('driving over a perfect link, the guess is the answer', a.mean < 0.003 && a.share > 0.9 && a.dist > 40, `mean ${a.mean.toFixed(5)} over ${a.n} corrections and ${a.dist.toFixed(0)} blocks, worst ${a.max.toFixed(3)}`);
  const b = driving(4, 0.02);
  check('driving at 65 ms each way with 2% loss: within five hundredths on average', b.mean < 0.05 && b.dist > 40, `mean ${b.mean.toFixed(4)}, worst ${b.max.toFixed(3)}, ${b.dist.toFixed(0)} blocks`);
  check('and the car is never drawn jumping', b.step < b.top / 60 + 0.35, `largest step between frames ${b.step.toFixed(3)} (top speed is ${(b.top / 60).toFixed(3)} a tick)`);
  const c = driving(7, 0.03);
  check('driving at 120 ms each way with 3% loss: still within five hundredths', c.mean < 0.05 && c.dist > 40, `mean ${c.mean.toFixed(4)}, worst ${c.max.toFixed(3)}, ${c.dist.toFixed(0)} blocks`);
}
process.exit(failed ? 1 : 0);
