import { RECIPES } from '../maps/index';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
import { lightGreen } from '../src/sim/lanes';
const map = RECIPES.find(r => r.id === (process.argv[2] ?? 'saltmarsh'))!.build();
const sim = new Sim(map, { ...defaultCfg(), human: false, bots: 8, copCap: 0, timeLimit: 1e9, fragLimit: 999 });
sim.over = true;
const g = map.lanes;
const why: Record<string, number> = {}; const where: Record<string, number> = {};
let wrong: string[] = [];
for (let i = 0; i < 600 * TICK; i++) {
  sim.step(); sim.events.length = 0;
  if (i % 60 !== 0 || i < 1200) continue;
  for (const car of sim.cars) {
    if (!car.npc || car.dead || !car.drive) continue;
    const d = car.drive; const sp = Math.hypot(car.vx, car.vy);
    let k = 'moving';
    if (sp < 0.3) {
      const seg = d.seg >= 0 ? g.segs[d.seg] : null;
      const c = d.next >= 0 ? g.conns[d.next] : null; const j = c && c.junc >= 0 ? g.juncs[c.junc] : null;
      const rem = seg ? seg.len - g.along(seg, car.x, car.y) : 99;
      k = d.revT > 0 ? 'reversing' : d.blockT > 0.05 ? `blocked-${d.mode}` : j && rem < 3 && j.signal && !lightGreen(sim.time, j.phase, seg!.dir) ? 'red-light' : c && c.yields && rem < 3 ? 'yielding' : `other-${d.mode}-thr${car.thr}`;
      if (k.startsWith('blocked') || k === 'yielding') { const key = `${k}@${Math.round(car.x / 6) * 6},${Math.round(car.y / 6) * 6}`; where[key] = (where[key] ?? 0) + 1; }
    }
    why[k] = (why[k] ?? 0) + 1;
    if (car.x >= 24 && car.x < 26 && car.y > 10 && car.y < 30 && car.vy < -1) wrong.push(`S-lane car ${car.id} vy ${car.vy.toFixed(1)} mode ${d.mode} rev ${d.revT.toFixed(1)} h ${car.h.toFixed(2)} y ${car.y.toFixed(1)}`);
    if (car.x >= 28 && car.x < 30 && car.y > 10 && car.y < 30 && car.vy > 1) wrong.push(`N-lane car ${car.id} vy ${car.vy.toFixed(1)} mode ${d.mode} rev ${d.revT.toFixed(1)} h ${car.h.toFixed(2)} y ${car.y.toFixed(1)}`);
  }
}
const tot = Object.values(why).reduce((a, b) => a + b, 0);
for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(26), (v / tot * 100).toFixed(1) + '%');
console.log('top stop locations:', Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} x${v}`).join('  '));
console.log('wrong way:', wrong.slice(0, 6).join(' | '));
