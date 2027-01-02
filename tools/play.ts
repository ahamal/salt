// Bots playing by themselves on a map, or on one ground of it: do they get about, or stand somewhere for good? No drawing, so it is quick.
//   npx tsx tools/play.ts amaravati 120            two minutes of a match, bots starting wherever they do
//   npx tsx tools/play.ts amaravati 120 350,250,420,320   with every start inside that part
import { readFileSync } from 'node:fs';
import { decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';

const [id, secs = '120', part] = process.argv.slice(2), map = decodeMap(readFileSync(new URL(`../public/maps/${id}.map`, import.meta.url)));
if (part) { const [a, b, c, d] = part.split(',').map(Number), l = map.spawns.filter(s => s.x >= a && s.x <= c && s.y >= b && s.y <= d); if (l.length < 2) { console.log('fewer than two starts there'); process.exit(1); } map.spawns = l; }
const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: 8, timeLimit: 1e9, fragLimit: 1e9, copCap: 2, seed: 5 }), at = new Map<number, { x: number; y: number; t: number; far: number }>(), stuck = new Map<string, number>(); let worst = 0, slow = 0; const t0 = Date.now();
for (let i = 0; i < +secs * TICK; i++) {
  const t = performance.now(); sim.step(); const d = performance.now() - t; if (i > 60) worst = Math.max(worst, d); if (d > 8) slow++; sim.events.length = 0;
  if (i % TICK) continue; for (const c of sim.chars) { if (c.player < 0 || c.dead) continue; const car = c.car >= 0 ? sim.charCar(c) : null, x = car ? car.x : c.x, y = car ? car.y : c.y, o = at.get(c.player); if (!o) { at.set(c.player, { x, y, t: sim.time, far: 0 }); continue; } const m = Math.hypot(x - o.x, y - o.y); if (m > 2.5) { o.far += m; o.x = x; o.y = y; o.t = sim.time; } else if (sim.time - o.t > 14) { const k = `${x.toFixed(0)},${y.toFixed(0)}${car ? ' in a car' : ''}`; stuck.set(k, (stuck.get(k) ?? 0) + 1); } }
}
console.log(`${secs} s of play in ${((Date.now() - t0) / 1000).toFixed(1)} s; longest tick ${worst.toFixed(1)} ms, ${slow} over 8 ms; kills ${sim.players.reduce((a, p) => a + p.kills, 0)}; each went ${[...at.values()].map(o => Math.round(o.far)).join(', ')} blocks`);
console.log(stuck.size ? `stood for 14 s or more: ${[...stuck].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} (${n} s)`).join('  ')}` : 'nobody stood still for 14 s');
