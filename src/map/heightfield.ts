// Sloping ground from a height function: the one tool that domes, hip roofs, hills and
// terraces are all made with. Works on a bare World, so the tests can use it without a City.
import { World, Shape, SLOPE_Q } from '../sim/world';

export interface FieldOpts {
  /** Top material, and (if different) the material of what is filled in underneath. */
  mat: number; tint?: number; side?: number;
  /** Fill the column under the surface with blocks, from this level up (default 0). False for an eave, which has air under it. */
  under?: number | false;
  /** Leave whatever already stands above the surface (default: clear it). */
  keepAbove?: boolean;
  /** Cells whose surface is nowhere above this height are left exactly as they are (so a hill fades into the street without repaving it). */
  floor?: number;
  /** Only where this says so. */
  where?: (x: number, y: number) => boolean;
  /** Told of every cell that was changed, with the level its surface tops out in. */
  each?: (x: number, y: number, top: number) => void;
}

/**
 * Raise the ground (or a roof) over the cells x0..x1, y0..y1 to the height h(x, y), sampled
 * at every cell corner and rounded to 1/32 of a block. Neighbouring cells share their corner
 * samples, so the surface has no cracks. Under the surface the column is solid; the cells the
 * surface passes through are slope cells, all holding the same four corners.
 */
export function heightfield(w: World, x0: number, y0: number, x1: number, y1: number, h: (x: number, y: number) => number, o: FieldOpts) {
  const nx = x1 - x0 + 2, ny = y1 - y0 + 2;
  const lat = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) lat[j * nx + i] = Math.round(h(x0 + i, y0 + j) * SLOPE_Q) / SLOPE_Q;
  const side = o.side ?? o.mat, tint = o.tint ?? 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!w.inb(x, y) || (o.where && !o.where(x, y))) continue;
      const i = (y - y0) * nx + (x - x0);
      const a = lat[i], b = lat[i + 1], c = lat[i + nx + 1], d = lat[i + nx];
      const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
      if (o.floor !== undefined && hi <= o.floor) continue;
      // the levels the surface passes through
      const l0 = Math.max(0, Math.floor(lo)), l1 = Math.min(w.lv - 1, Math.ceil(hi) - 1);
      if (o.under !== false) for (let l = o.under ?? 0; l < l0; l++) w.set(x, y, l, Shape.Cube, side, tint);
      for (let l = l0; l <= l1; l++) {
        if (lo >= l + 1) w.set(x, y, l, Shape.Cube, l === l1 ? o.mat : side, tint);
        else w.setSlope(x, y, l, a - l, b - l, c - l, d - l, o.mat, tint);
      }
      if (!o.keepAbove) for (let l = Math.max(l1 + 1, 0); l < w.lv; l++) if (w.shape[w.idx(x, y, l)]) w.set(x, y, l, Shape.Empty, 0);
      o.each?.(x, y, l1);
    }
}
