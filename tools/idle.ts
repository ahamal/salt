// How quickly do bots find and kill a human who stands still?
import { generateMap } from '../src/map/island';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Mode, TICK } from '../src/sim/defs';
const map = generateMap();
for (const mode of ['dm', 'tag'] as Mode[]) for (const seed of [1, 2, 3]) {
  const sim = new Sim(map, { ...defaultCfg(), mode, human: true, bots: 5, timeLimit: 1e9, fragLimit: 999, tagLimit: 1e9, seed });
  const deaths: string[] = [];
  const t0 = Date.now();
  for (let i = 0; i < 180 * TICK; i++) {
    sim.step();
    for (const e of sim.events) if (e.t === 'kill' && e.victim === 0) deaths.push(`${sim.time.toFixed(0)}s:${e.cause}`);
    sim.events.length = 0;
  }
  console.log(mode, 'seed', seed, 'human deaths', deaths.length, deaths.join(' '), '| cars', sim.cars.length, 'chars', sim.chars.length, `${((Date.now() - t0) / (180 * 60)).toFixed(3)} ms/tick`);
}
