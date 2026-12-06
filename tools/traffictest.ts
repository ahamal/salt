import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, CARS } from '../src/sim/defs';
import { lightGreen } from '../src/sim/ai';
const map = generateMap();
const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 0 });
const still = new Map<number, number>();
let samples = 0, slow = 0, total = 0, sumSp = 0;
for (let i = 0; i < 240 * TICK; i++) {
  sim.step(); sim.events.length = 0;
  if (i % 60 === 0) {
    for (const car of sim.cars) {
      if (!car.npc || car.dead || car.cop) continue;
      const sp = Math.hypot(car.vx, car.vy);
      total++; sumSp += sp;
      if (sp < 0.3) { slow++; still.set(car.id, (still.get(car.id) ?? 0) + 1); } else still.set(car.id, 0);
    }
    samples++;
  }
}
console.log('avg traffic speed', (sumSp / total).toFixed(2), 'share stopped', (slow / total).toFixed(2));
const stuck = sim.cars.filter(c => c.npc && !c.dead && (still.get(c.id) ?? 0) > 12);
console.log('cars stopped >12s at end:', stuck.length, 'of', sim.cars.filter(c => c.npc && !c.dead).length);
for (const c of stuck.slice(0, 12)) {
  const d = c.drive!; const w = sim.world; const ci = w.i2(Math.floor(c.x), Math.floor(c.y));
  console.log(` ${CARS[c.type].name} @${c.x.toFixed(1)},${c.y.toFixed(1)} h${c.h.toFixed(2)} mode ${d.mode} dir ${d.dir} lane ${w.laneDir[ci]} inter ${w.interId[ci]} blockT ${d.blockT.toFixed(1)} still ${still.get(c.id)}s thr ${c.thr} hp ${c.hp.toFixed(0)}`);
}
