// How often does ordinary traffic run people over? Counts, per minute of play, the
// pedestrians and players knocked down by cars that nobody is driving on purpose.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, KIND_PED, KIND_PLAYER, KIND_COP } from '../src/sim/defs';
const id = process.argv[2] ?? 'saltmarsh';
const r = RECIPES.find(x => x.id === id)!; const bytes = encodeMap(r.title, r.build());
let mins = 0; const n = { 'pedestrians hit by traffic': 0, 'pedestrians hit by police': 0, 'pedestrians hit by players': 0, 'players hit by traffic': 0, 'officers hit by traffic': 0 };
const how: Record<string, number> = {};
for (const seed of [11, 22, 33]) {
  const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed });
  const hurt = sim.hurt.bind(sim);
  let ctx = '';
  sim.hurt = (c, dmg, by, cause) => {
    if (cause === 'roadkill' && !c.dead && c.invulnT <= 0) {
      // which car: the nearest moving one
      let best: any = null, bd = 9; for (const car of sim.cars) { const d = sim.distToCar(car, c.x, c.y); if (d < bd && Math.hypot(car.vx, car.vy) > 2) { bd = d; best = car; } }
      const traffic = best && best.npc && !best.cop, police = best && best.cop;
      if (c.kind === KIND_PED) { if (traffic) n['pedestrians hit by traffic']++; else if (police) n['pedestrians hit by police']++; else n['pedestrians hit by players']++; }
      else if (c.kind === KIND_PLAYER && traffic) n['players hit by traffic']++;
      else if (c.kind === KIND_COP && traffic) n['officers hit by traffic']++;
      if (c.kind === KIND_PED && traffic) {
        const a: any = c.ai, dr: any = best.drive;
        const onRoad = sim.world.laneDir[sim.world.i2(Math.floor(c.x), Math.floor(c.y))] >= 0;
        const k = `ped mode ${a?.mode}${a?.cross ? ' crossing' : ''}${c.stunT > 0 ? ' stunned' : ''} ${onRoad ? 'on road' : 'off road'}; car ${dr?.mode ?? '-'}${dr?.panicT > 0 ? ' panicking' : ''} speed ${Math.round(Math.hypot(best.vx, best.vy))}`;
        how[k] = (how[k] ?? 0) + 1;
      }
    }
    hurt(c, dmg, by, cause);
  };
  for (let i = 0; i < 240 * TICK; i++) { sim.step(); sim.events.length = 0; }
  mins += 4;
}
for (const k in n) console.log(`${(n as any)[k] / mins < 10 ? ' ' : ''}${((n as any)[k] / mins).toFixed(2)} a minute  ${k}`);
console.log('how pedestrians were hit by traffic:');
for (const k of Object.keys(how).sort((a, b) => how[b] - how[a]).slice(0, 12)) console.log(String(how[k]).padStart(4), k);
