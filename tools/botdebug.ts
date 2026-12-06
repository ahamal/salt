import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Mode, TICK, CARS } from '../src/sim/defs';
const map = generateMap();
const mode = (process.argv[2] ?? 'dm') as Mode;
const cfg = { ...defaultCfg(), mode, human: false, bots: 6, timeLimit: 9999, fragLimit: 999, pointLimit: 1e9, tagLimit: 1e9, copCap: 3 };
const sim = new Sim(map, cfg);
const secs = Number(process.argv[3] ?? 60);
for (let i = 0; i < secs * TICK; i++) {
  sim.step();
  for (const e of sim.events) if (e.t === 'kill') console.log(`  t=${sim.time.toFixed(1)} KILL ${e.killer >= 0 ? sim.players[e.killer].name : e.killer} -> ${sim.players[e.victim].name} (${e.cause})`);
  sim.events.length = 0;
  if (i % (TICK * 3) === 0) {
    console.log(`t=${sim.time.toFixed(0)} ` + sim.players.map(p => {
      const c = sim.playerChar(p); if (!c) return `${p.name}:dead`;
      const b = p.brain; const car = sim.charCar(c);
      const tc = b && b.tgt >= 0 ? sim.playerChar(sim.players[b.tgt]) : null;
      const d = tc ? Math.hypot(tc.x - c.x, tc.y - c.y).toFixed(0) : '-';
      return `${p.name}:${b?.goal ?? '?'}${car ? `[${CARS[car.type].name} ${Math.hypot(car.vx, car.vy).toFixed(1)} ${b.drive.mode}${b.exit ? ' EXIT' : ''}]` : b?.carId >= 0 ? '(->car)' : ''} d${d} @${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)} hp${c.hp.toFixed(0)} w${c.wp}`;
    }).join(' | '));
  }
}
