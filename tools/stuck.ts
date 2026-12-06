import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
const map = generateMap();
const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 9999, fragLimit: 999, pointLimit: 1e9, tagLimit: 1e9, copCap: 3 });
for (let i = 0; i < 125 * TICK; i++) { sim.step(); sim.events.length = 0; }
const p = sim.players.find(q => q.name === 'Moss')!;
const c = sim.playerChar(p)!; const b = p.brain; const w = sim.world;
for (let k = 0; k < 4; k++) {
  console.log(JSON.stringify({ x: c.x.toFixed(2), y: c.y.toFixed(2), z: c.z.toFixed(2), g: c.grounded, climb: c.climb, vx: c.vx.toFixed(2), vy: c.vy.toFixed(2), mx: c.input.mx.toFixed(2), my: c.input.my.toFixed(2), goal: b.goal, carId: b.carId, dodge: b.dodgeT.toFixed(2), path: b.walk.path ? b.walk.path.slice(b.walk.pi, b.walk.pi + 3) : null, pi: b.walk.pi }));
  for (let i = 0; i < 20; i++) { sim.step(); sim.events.length = 0; }
}
const cx = Math.floor(c.x), cy = Math.floor(c.y);
for (let yy = cy - 2; yy <= cy + 2; yy++) { let line = ''; for (let xx = cx - 3; xx <= cx + 3; xx++) { const t = w.topLevel(xx, yy); line += `${t}:${w.shape[w.idx(xx, yy, t)]} `.padEnd(6); } console.log(line); }
console.log('surface here', w.surface(c.x, c.y, c.z + 0.55), 'node', sim.nav.nodeAt(c.x, c.y, c.z));
const tc = sim.playerChar(sim.players[b.tgt]); console.log('target', tc && [tc.x.toFixed(1), tc.y.toFixed(1), tc.z.toFixed(1), tc.car]);
