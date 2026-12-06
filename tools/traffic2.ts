import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, CARS } from '../src/sim/defs';
const map = generateMap();
const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 0 });
const why: Record<string, number> = {};
for (let i = 0; i < 200 * TICK; i++) {
  sim.step(); sim.events.length = 0;
  if (i % 60 === 0 && i > 600) {
    for (const car of sim.cars) {
      if (!car.npc || car.dead || car.cop || !car.drive) continue;
      const sp = Math.hypot(car.vx, car.vy);
      const d = car.drive;
      let k = 'moving';
      if (sp < 0.3) {
        const w = sim.world; const ci = w.i2(Math.floor(car.x), Math.floor(car.y));
        k = d.revT > 0 ? 'reversing' : d.blockT > 0.05 ? `blocked-${d.mode}${w.interId[ci] >= 0 ? '-inInter' : ''}` : car.hb ? `braking-${d.mode}` : `other-${d.mode}-thr${car.thr}`;
      }
      why[k] = (why[k] ?? 0) + 1;
    }
  }
}
const tot = Object.values(why).reduce((a, b) => a + b, 0);
for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(28), (v / tot * 100).toFixed(1) + '%');
