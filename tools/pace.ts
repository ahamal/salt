// Bot Deathmatch pace over several seeds: deaths per 5 minutes and cause mix.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
const id = process.argv[2] ?? 'legacy';
const bots = Number(process.argv[3] ?? 6);
const r = RECIPES.find(x => x.id === id)!;
const bytes = encodeMap(r.title, r.build());
let total = 0; const causes: Record<string, number> = {}; let stuck = 0, high = 0, kills = 0; let ms = 0;
const seeds = [11, 22, 33, 44];
for (const seed of seeds) {
  const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), mode: 'dm', human: false, bots, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed });
  const last = sim.players.map(() => ({ x: 0, y: 0, t: 0 }));
  const t0 = Date.now();
  for (let i = 0; i < 300 * TICK; i++) {
    sim.step();
    for (const e of sim.events) if (e.t === 'kill') {
      total++; causes[e.cause] = (causes[e.cause] ?? 0) + 1;
      if (e.killer >= 0) { kills++; const k = sim.playerChar(sim.players[e.killer]); const v = sim.charMap.get(sim.players[e.victim].char); const g = sim.world.ground; if ((k && k.z > g + 0.6) || (v && v.z > g + 0.6)) high++; }
    }
    sim.events.length = 0;
    if (i % 60 === 0) for (const p of sim.players) {
      const c = sim.playerChar(p); const l = last[p.idx];
      if (!c) { l.t = 0; continue; }
      if (Math.hypot(c.x - l.x, c.y - l.y) < 0.5) { l.t++; if (l.t === 12) { stuck++; if (process.env.STUCK) console.log(`  stuck: ${p.name} at ${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(2)} ${c.car >= 0 ? 'in a car' : 'on foot'}${c.grounded ? '' : ' in the air'} seed ${seed} t ${sim.time.toFixed(0)}`); } } else { l.t = 0; l.x = c.x; l.y = c.y; }
    }
  }
  ms += Date.now() - t0;
}
const n = seeds.length;
console.log(`${id}, ${bots} bots, ${n} seeds x 5 min: ${(total / n).toFixed(1)} deaths per match (one every ${(300 * n / total).toFixed(1)} s), ${(high / Math.max(1, kills) * 100).toFixed(0)}% of kills involve height, stuck-over-12s events ${(stuck / n).toFixed(1)} per match, ${(ms / (n * 300 * 60)).toFixed(3)} ms/tick`);
console.log('causes', JSON.stringify(causes));
