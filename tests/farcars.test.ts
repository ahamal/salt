// Traffic far from the player is sent at half rate. However late the client's
// acknowledgements run, a far vehicle must never be drawn stepping back along its own path.
//   npx tsx tests/farcars.test.ts
import { rig } from './nethelp';
import { THIN } from '../src/net/server';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

function run(delay: number) {
  const r = rig('saltmarsh');
  const c = r.join({ delay });
  const was = new Map<number, { x: number; y: number }>();
  let back = 0, steps = 0, worst = 0, peopleBack = 0, peopleSteps = 0;
  for (let t = 0; t < 2400; t++) {
    r.step();
    c.frame(0);
    const sim = c.sim, own = c.ownChar();
    if (!sim || !own || t < 600) continue;
    for (const car of sim.cars) {
      const p = was.get(car.id); was.set(car.id, { x: car.x, y: car.y });
      const sp = Math.hypot(car.vx, car.vy);
      if (!p || sp < 2 || Math.max(Math.abs(car.x - own.x), Math.abs(car.y - own.y)) <= THIN) continue;
      const along = ((car.x - p.x) * car.vx + (car.y - p.y) * car.vy) / sp;
      steps++;
      if (along < -0.05) { back++; worst = Math.min(worst, along); }
    }
    for (const ch of sim.chars) {
      if (ch.car >= 0 || ch === own) continue;
      const k = -1 - ch.id, p = was.get(k); was.set(k, { x: ch.x, y: ch.y });
      const sp = Math.hypot(ch.vx, ch.vy);
      if (!p || sp < 0.5 || Math.max(Math.abs(ch.x - own.x), Math.abs(ch.y - own.y)) <= THIN) continue;
      peopleSteps++;
      if (((ch.x - p.x) * ch.vx + (ch.y - p.y) * ch.vy) / sp < -0.01) peopleBack++;
    }
  }
  return { back, steps, worst, peopleBack, peopleSteps };
}

for (const delay of [0, 3, 6, 10]) {
  const m = run(delay);
  // (a car knocked back by a crash is drawn a moment in the past, still going the old way: a handful of those are expected.
  //  The fault this guards against had four steps in ten going backwards.)
  check(`${Math.round(delay * 1000 / 60)} ms each way: far traffic does not step backwards`, m.back < m.steps * 0.001 && m.steps > 500, `${m.back} backward of ${m.steps} steps, worst ${m.worst.toFixed(2)} blocks`);
  // (somebody who has just turned round is still drawn a moment in the past, going the old way: between 0.25% and 1.75% of steps in
  //  twelve runs, by how many happened to be turning. The fault this guards against had four in ten.)
  check(`${Math.round(delay * 1000 / 60)} ms each way: nor do people far off`, m.peopleBack < m.peopleSteps * 0.03 && m.peopleSteps > 500, `${m.peopleBack} backward of ${m.peopleSteps} steps`);
}
if (failed) { console.log(`\n${failed} failed`); process.exit(1); }
console.log('\nall passed');
