// Headless soak test: run bot-only matches in every mode and report stats.
import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Mode, TICK, KIND_PED, KIND_COP } from '../src/sim/defs';

const map = generateMap();
const secs = Number(process.argv[2] ?? 240);
for (const mode of ['dm', 'points', 'tag'] as Mode[]) {
  const cfg = { ...defaultCfg(), mode, human: false, bots: 6, timeLimit: secs, fragLimit: 999, pointLimit: 1e9, tagLimit: 1e9, copCap: 3 };
  const sim = new Sim(map, cfg);
  const causes: Record<string, number> = {};
  let msgs = 0, booms = 0, maxWanted = 0, busts = 0;
  const t0 = Date.now();
  const moved = sim.players.map(() => 0);
  const last = sim.players.map(() => ({ x: 0, y: 0 }));
  let inCarTicks = 0, aliveTicks = 0;
  for (let i = 0; i < secs * TICK; i++) {
    sim.step();
    for (const e of sim.events) {
      if (e.t === 'kill') causes[e.cause] = (causes[e.cause] ?? 0) + 1;
      else if (e.t === 'msg') { msgs++; if (e.text === 'BUSTED') busts++; }
      else if (e.t === 'boom') booms++;
    }
    sim.events.length = 0;
    for (const p of sim.players) {
      maxWanted = Math.max(maxWanted, p.wanted);
      const c = sim.playerChar(p);
      if (!c) continue;
      aliveTicks++;
      if (c.car >= 0) inCarTicks++;
      if (!Number.isFinite(c.x + c.y + c.z)) throw new Error('NaN char ' + p.name);
      const l = last[p.idx];
      const d = Math.hypot(c.x - l.x, c.y - l.y);
      if (d < 5) moved[p.idx] += d;
      l.x = c.x; l.y = c.y;
    }
    for (const car of sim.cars) if (!Number.isFinite(car.x + car.y + car.z + car.h)) throw new Error('NaN car');
    if (sim.over) break;
  }
  const ms = Date.now() - t0;
  const peds = sim.chars.filter(c => c.kind === KIND_PED && !c.dead).length;
  const cops = sim.chars.filter(c => c.kind === KIND_COP && !c.dead).length;
  console.log(`\n== ${mode}: ${sim.time.toFixed(0)}s simulated in ${ms}ms (${(ms / (sim.time * 60)).toFixed(3)} ms/tick)`);
  console.log('scores', sim.players.map(p => `${p.name}:${mode === 'tag' ? p.tagT.toFixed(0) : sim.score(p)} k${p.kills}/d${p.deaths}`).join('  '));
  console.log('death causes', JSON.stringify(causes), 'booms', booms, 'busts', busts, 'maxWanted', maxWanted);
  console.log('distance moved', moved.map(m => m.toFixed(0)).join(' '), 'in-car share', (inCarTicks / aliveTicks).toFixed(2));
  console.log('cars', sim.cars.length, 'npc', sim.cars.filter(c => c.npc).length, 'peds', peds, 'cops', cops, 'projs', sim.projs.length, 'pickups active', sim.pickups.filter(p => p.active).length, '/', sim.pickups.length);
}
