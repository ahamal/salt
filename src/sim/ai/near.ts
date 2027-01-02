// Where people and traffic can be put near the players, on a map so large that a spot drawn from the whole of it would hardly ever be near anybody: every such spot, kept by the sixteen blocks square it lies in.
import type { Sim } from '../sim';
import type { GameMap } from '../gamemap';
import type { LaneSeg } from '../lanes';

const CELL = 16;
interface Spots { nx: number; walk: Uint8Array; people: number[][]; roads: { seg: LaneSeg; a: number }[][] }
const known = new WeakMap<GameMap, Spots>();
/** Maps of more than about 600 blocks square; smaller ones are drawn from whole, as they always were. */
export const vast = (m: GameMap) => m.world.w * m.world.h > 360000;
export function spotsOf(m: GameMap): Spots {
  let s = known.get(m); if (s) return s; const w = m.world, nx = Math.ceil(w.w / CELL), n = nx * Math.ceil(w.h / CELL); s = { nx, walk: new Uint8Array(w.w * w.h), people: Array.from({ length: n }, () => []), roads: Array.from({ length: n }, () => []) };
  for (const i of m.paveCells) { s.walk[i] = 1; s.people[Math.floor(Math.floor(i / w.w) / CELL) * nx + Math.floor((i % w.w) / CELL)].push(i); }
  for (const seg of m.lanes.segs) if (seg.prio !== 0) for (let a = 0.5; a < seg.len; a += 1) { const p = m.lanes.spot(seg, a), k = Math.floor(p.y / CELL) * nx + Math.floor(p.x / CELL); s.roads[k]?.push({ seg, a }); }
  known.set(m, s); return s;
}
/** One of those within `far` of a player drawn by lot; none there: null. */
function near<T>(sim: Sim, lists: T[][], far: number): T | null {
  const all = sim.players.map(p => sim.playerChar(p)).filter(c => c); if (!all.length) return null; const c = all[sim.rng.int(0, all.length - 1)]!, { nx } = spotsOf(sim.map), ny = lists.length / nx;
  const x0 = Math.max(0, Math.floor((c.x - far) / CELL)), x1 = Math.min(nx - 1, Math.floor((c.x + far) / CELL)), y0 = Math.max(0, Math.floor((c.y - far) / CELL)), y1 = Math.min(ny - 1, Math.floor((c.y + far) / CELL));
  let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) n += lists[y * nx + x].length; if (!n) return null;
  let k = sim.rng.int(0, n - 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const l = lists[y * nx + x]; if (k < l.length) return l[k]; k -= l.length; }
  return null;
}
export const footNear = (sim: Sim, far: number) => near(sim, spotsOf(sim.map).people, far);
export const laneNear = (sim: Sim, far: number) => near(sim, spotsOf(sim.map).roads, far);
