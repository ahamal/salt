// A grenade or a petrol bomb thrown by a player lands about as far off as they are aiming.
//   npx tsx tests/throws.test.ts
import { loadMap } from './nethelp';
import { defaultCfg } from '../src/sim/defs';
import { Sim } from '../src/sim/sim';
import { Wp } from '../src/sim/data/weapons';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

const sim = new Sim(loadMap('roadtest'), { ...defaultCfg(), human: false, bots: 1, seats: 1, copCap: 0, seed: 4, timeLimit: 1e9 });
for (let i = 0; i < 30; i++) sim.step();
const c = sim.chars.find(x => x.player >= 0)!;
/** Where a throw aimed `td` blocks off comes to rest or bursts: the middle one of eight directions (some of them have a wall in the way). */
const land = (wp: Wp, td: number, tz: number | null = null) => {
  c.wp = wp; c.vx = c.vy = 0; c.input.td = td; c.input.tz = tz;
  const all: number[] = [];
  for (let a = 0; a < 8; a++) { const p = sim.throwPath(c, a * Math.PI / 4, []), n = p.length; all.push(Math.hypot(p[n - 3] - c.x, p[n - 2] - c.y)); }
  return all.sort((x, y) => x - y)[4];
};
for (const wp of [Wp.Grenade, Wp.Molotov]) {
  const name = Wp[wp], got = [3, 4, 6, 8].map(td => land(wp, td));
  check(`${name}: lands within a block of where it was aimed, from 3 to 8 blocks`, got.every((d, i) => Math.abs(d - [3, 4, 6, 8][i]) < 1), got.map((d, i) => `${[3, 4, 6, 8][i]} → ${d.toFixed(1)}`).join(', '));
  check(`${name}: a throw at the feet is short, and the longest is not endless`, land(wp, 0.5) < 2.5 && land(wp, 60) < 12, `nearest ${land(wp, 0.5).toFixed(1)}, farthest ${land(wp, 60).toFixed(1)}`);
  // somebody who gives no distance (or a bot, which gives a height with it) throws as before
  check(`${name}: with no distance given the throw is the table's`, Math.abs(land(wp, 0) - land(wp, 5, 1)) < 0.01, `${land(wp, 0).toFixed(1)} blocks`);
}
sim.restoreWorld();
process.exit(failed ? 1 : 0);
