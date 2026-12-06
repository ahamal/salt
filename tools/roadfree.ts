import { roadtest } from '../maps/roadtest';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
const map = roadtest.build();
const sim = new Sim(map, { ...defaultCfg(), human: false, bots: 6, copCap: 0, timeLimit: 1e9, fragLimit: 999 });
sim.over = true;
const g = map.lanes;
const prev = new Map<number, { mode: string; seg: number; conn: number; x: number; y: number }>();
const tally: Record<string, number> = {};
let shown = 0;
for (let i = 0; i < 300 * TICK; i++) {
  sim.step(); sim.events.length = 0;
  for (const car of sim.cars) {
    if (!car.npc || car.dead || !car.drive) continue;
    const d = car.drive; const p = prev.get(car.id);
    if (p && p.mode !== 'free' && d.mode === 'free') {
      const ps = p.seg >= 0 ? g.segs[p.seg] : null;
      const key = `${Math.round(car.x)},${Math.round(car.y)}`;
      tally[key] = (tally[key] ?? 0) + 1;
      if (car.x > 83 && car.y > 70 && car.y < 82 && shown++ < 10) console.log(`t=${sim.time.toFixed(1)} car ${car.id} -> free at ${car.x.toFixed(2)},${car.y.toFixed(2)},${car.z.toFixed(2)} h ${car.h.toFixed(2)} sp ${Math.hypot(car.vx, car.vy).toFixed(1)}; was ${p.mode} seg ${p.seg}${ps ? ` (dir ${ps.dir} a ${ps.ax},${ps.ay} len ${ps.len} to ${ps.to} out ${ps.out.length})` : ''} conn ${p.conn}; junc here ${g.juncAt(car.x, car.y, car.z)?.id ?? '-'}`);
    }
    prev.set(car.id, { mode: d.mode, seg: d.seg, conn: d.conn, x: car.x, y: car.y });
  }
}
console.log('free transitions by place:', Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} x${v}`).join('  '));
