// How many people and cars are about, at spots of a map: a player is put there and half a minute goes by. No drawing.
//   npx tsx tools/about.ts amaravati 501,260 581,690
import { readFileSync } from 'node:fs';
import { decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';

const [id, ...at] = process.argv.slice(2), map = decodeMap(readFileSync(new URL(`../public/maps/${id}.map`, import.meta.url)));
for (const a of at) {
  const [x, y] = a.split(',').map(Number), sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: true, bots: 0, timeLimit: 1e9, fragLimit: 1e9, copCap: 0, seed: 7 }), h = sim.humanChar()!; let people = 0, cars = 0, n = 0;
  for (let i = 0; i < 40 * TICK; i++) { h.x = h.px = x; h.y = h.py = y; h.z = h.pz = map.world.surface(x, y, map.world.ground + 2); h.hp = 100; sim.step(); if (i > 15 * TICK && i % TICK === 0) { n++; people += sim.chars.filter(c => !c.dead && c !== h && Math.abs(c.x - x) < 13 && Math.abs(c.y - y) < 9).length; cars += sim.cars.filter(c => !c.dead && c.npc && Math.abs(c.x - x) < 13 && Math.abs(c.y - y) < 9).length; } }
  console.log(`${a}: ${(people / n).toFixed(1)} people and ${(cars / n).toFixed(1)} cars on the move on one screen`);
}
process.exit(0);
