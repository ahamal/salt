// The standard sizes of a street, in blocks: the one place that says them. A map draws its streets with City.street(), which
// uses these, and a recipe marked `standard` is checked against them when it is compiled. If a size is changed here, every
// such map that has not been laid out afresh to match fails to compile and says where: the buildings along a street are
// placed by each map, and do not move by themselves.
import type { GameMap } from '../sim/gamemap';
import { Mat, DIRX, DIRY } from '../sim/world';

/** The carriageway: two lanes each way. */
export const ROAD_W = 4;
/** The pavement along each side of it. */
export const PAVE_W = 1;

/** What on a map is not standard, as a list of faults with where each is. */
export function checkStandard(map: GameMap): string[] {
  const w = map.world, faults: string[] = [], ground = (x: number, y: number, z: number) => (w.inb(x, y) ? w.mat[w.idx(x, y, z - 1)] : -1);
  for (const s of map.lanes.segs) {
    if (s.len < 3 || s.pts) continue;
    const x = Math.floor((s.ax + s.bx) / 2), y = Math.floor((s.ay + s.by) / 2), z = Math.round(s.az), side = (s.dir + 1) & 3;
    let wide = 1;
    for (const d of [side, (side + 2) & 3]) {
      let k = 1; while (k < 40 && ground(x + DIRX[d] * k, y + DIRY[d] * k, z) === Mat.Road) k++;
      wide += k - 1;
      for (let p = 0; p < PAVE_W; p++) { const px = x + DIRX[d] * (k + p), py = y + DIRY[d] * (k + p); if (!w.inb(px, py) || !ground(px, py, z) || w.getShape(px, py, z)) { faults.push(`the street at ${x}, ${y} has less than ${PAVE_W} of pavement beside it at ${px}, ${py}`); break; } }
    }
    if (wide !== ROAD_W) faults.push(`the street at ${x}, ${y} is ${wide} wide, and the standard is ${ROAD_W}`);
  }
  return [...new Set(faults)];
}
