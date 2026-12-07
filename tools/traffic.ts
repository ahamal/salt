// Ambient traffic alone (bots standing still): average speed, the share stopped, and the cars
// stopped longest at the end, with what their drivers were doing. npx tsx tools/traffic.ts <map> [bots]
import { RECIPES } from '../maps/index';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
const mapId = process.argv[2] ?? 'legacy';
const map = RECIPES.find(r => r.id === mapId)!.build();
const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: Number(process.argv[3] ?? 6), timeLimit: 1e9, fragLimit: 999, copCap: 0 });
sim.over = true; // bots stand still; this measures traffic alone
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
  console.log(` ${CARS[c.type].name} @${c.x.toFixed(1)},${c.y.toFixed(1)} h${c.h.toFixed(2)} mode ${d.mode} seg ${d.seg} conn ${d.conn} blockT ${d.blockT.toFixed(1)} still ${still.get(c.id)}s thr ${c.thr} hp ${c.hp.toFixed(0)}`);
}
