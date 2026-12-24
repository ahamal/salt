// Flowers, for every city: pots, window boxes, garden beds, climbers. There can be hundreds in sight and each is a few dots on the screen, so they are
// made to be cheap: a leaf is two triangles folded along its middle, a flower head a low open cone of five or six, and nothing is drawn that the
// camera, which is always above, would not see. A pot with its plant is about a hundred triangles, a window box about as many.
import type { Build } from './shapes';

const CLAY = [0xb5633f, 0xc27850, 0xa65334, 0x3f7f8c, 0xe0d2b4], SOIL = 0x3d2a1e, GREEN = [0x4f8a3c, 0x3f7a35, 0x62994a, 0x77a854];
/** What can grow in one: marigolds, geraniums, daisies, a fern, and a tall leafy shrub. */
export type Plant = 'marigold' | 'geranium' | 'daisy' | 'fern' | 'shrub';
const LOW: Plant[] = ['marigold', 'geranium', 'daisy', 'fern'];
/** The low plant that goes with a number. */
export const lowPlant = (k: number): Plant => LOW[Math.abs(Math.floor(k)) % 4];
const rnd = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A leaf from x, y, z, `len` long in direction `a`: its two sides `up` high at their widest, its point at `tip`. */
function leaf(b: Build, x: number, y: number, z: number, a: number, len: number, up: number, tip: number, wide: number, c: number, t = 1) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (u: number, v: number, h: number) => [x + ca * u - sa * v, y + h, z + sa * u + ca * v], p = at(0, 0, 0), e = at(len, 0, tip);
  b.tri(p, at(len * 0.5, wide / 2, up), e, c, t).tri(p, e, at(len * 0.5, -wide / 2, up), c, t * 0.82);
}
/** An open cone, point up: n faces, every other one a little darker. Flat, it is a disc. */
function cone(b: Build, x: number, y: number, z: number, r: number, h: number, n: number, c: number, turn = 0, dark = 0.86) {
  const at = (i: number) => { const a = turn + (i * Math.PI * 2) / n; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) b.tri([x, y + h, z], at(i + 1), at(i), c, i % 2 ? dark : 1);
}
/** The upright side of something round: r0 across at y0, r1 at y1. */
function side(b: Build, x: number, z: number, r0: number, y0: number, r1: number, y1: number, n: number, c: number, t = 1) {
  const at = (i: number, r: number, y: number) => { const a = (i * Math.PI * 2) / n; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { const p = at(i + 1, r0, y0), q = at(i, r0, y0), u = at(i, r1, y1), v = at(i + 1, r1, y1); b.quad(p[0], p[1], p[2], q[0], q[1], q[2], u[0], u[1], u[2], v[0], v[1], v[2], c, t); }
}
/** The plant itself, out of soil at x, y, z; `r` is how far it spreads. `full`: in a pot of its own, not one of a row. */
export function plant(b: Build, x: number, y: number, z: number, r: number, kind: Plant, k: number, full = true) {
  const R = (i: number, j = 0) => rnd(k * 3.7 + i, x * 5.3 + z * 9.1 + j), ring = (n: number, h: number, len: number, up: number, tip: number, wide: number, q: number) => { for (let i = 0; i < n; i++) leaf(b, x, y + h, z, (i * Math.PI * 2) / n + q + R(i, q) * 0.4, len * (0.88 + 0.26 * R(i, q + 1)), up, tip, wide, GREEN[(k + i + q) % 4]); };
  if (kind === 'shrub') { for (let q = 0; q < 3; q++) { const s = r * (1.25 - q * 0.25), h = r * (0.35 + q * 0.75); ring(6, h, s, s * 0.45, s * 0.05, s * 0.75, q); } cone(b, x, y + r * 1.95, z, r * 0.42, r * 0.7, 5, GREEN[k % 3]); return; }
  if (kind === 'fern') { ring(full ? 9 : 5, 0, r * 1.35, r * 0.75, -r * 0.3, r * 0.3, 0); if (full) ring(4, 0, r * 0.8, r * 0.9, r * 0.95, r * 0.26, 2); return; }
  cone(b, x, y, z, r * 0.62, r * 0.7, 5, GREEN[k % 3], k, 0.8); ring(full ? 7 : 4, r * 0.05, r * 1.12, r * 0.6, -r * 0.05, r * 0.66, 0);
  const m = full ? 5 : 3; for (let i = 0; i < m; i++) {
    const a = i * 2.4 + k, d = i ? r * (0.6 + 0.2 * R(i, 3)) : 0, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, fy = y + r * (i ? 0.85 + 0.25 * R(i, 4) : 1.15), s = r * (full ? 0.36 : 0.44);
    if (kind === 'marigold') { const c = (i + k) % 3 ? 0xf0901e : 0xf7bf33; cone(b, fx, fy, fz, s, s * 0.7, 6, c, i, 0.8); }
    else if (kind === 'geranium') { const c = [0xd8203a, 0xea4f86, 0xe8563a][k % 3]; for (let j = 0; j < (full ? 3 : 2); j++) cone(b, fx + Math.cos(j * 2.1 + i) * s * 0.5, fy + (j ? 0 : s * 0.3), fz + Math.sin(j * 2.1 + i) * s * 0.5, s * 0.62, s * 0.7, 4, c, j + i, 0.78); }
    else { cone(b, fx, fy, fz, s * 1.05, -s * 0.12, 5, [0xf7f1e4, 0xc79be0, 0xf5d0dc][k % 3], i + k, 0.84); cone(b, fx, fy, fz, s * 0.36, s * 0.4, 3, 0xf2b632, i); }
  }
}
/** A pot `d` across at its rim and as high, standing at x, y, z, with what grows in it. `clay`: its colour, if it is not to be any of five. */
export function potted(b: Build, x: number, y: number, z: number, d: number, kind: Plant, k: number, clay?: number) {
  const c = clay ?? CLAY[Math.floor(rnd(k, 7) * 5)], n = 7, lip = y + d * 0.78, top = y + d;
  side(b, x, z, d * 0.31, y, d * 0.43, lip, n, c, 0.94); side(b, x, z, d * 0.5, lip, d * 0.5, top, n, c, 1.1); cone(b, x, top, z, d * 0.5, 0, n, c, 0, 1); cone(b, x, top + 0.006, z, d * 0.38, 0, n, SOIL, 0, 1);
  plant(b, x, top + 0.006, z, d * (kind === 'shrub' ? 0.8 : 0.78), kind, k);
}
/** A box of flowers `w` long under a window: its middle at x, y (its foot), z; `ry` turns it, as a box of the Build's own. */
export function windowBox(b: Build, x: number, y: number, z: number, w: number, ry: number, k: number) {
  const c = CLAY[k % 5], d = 0.12, h = 0.1, o = { ry }, ca = Math.cos(ry), sa = Math.sin(ry), n = Math.max(3, Math.round(w / 0.14)), kind = LOW[k % 3];
  b.box(w, h, d, x, y + h / 2, z, c, { ...o, tx: 1.05, tz: 1.12 }).box(w - 0.03, 0.012, d - 0.02, x, y + h, z, SOIL, o);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5; plant(b, x + ca * u * (w - 0.04), y + h + 0.007, z - sa * u * (w - 0.04), 0.085, i % 3 === 2 && n > 3 ? 'fern' : kind, k + (i % 2), false); }
}
/** One of a climber's: a leafy clump, or a flower of three petals (bougainvillea), facing out along nx, nz and a little up. */
export function climbing(b: Build, x: number, y: number, z: number, r: number, nx: number, nz: number, c: number, flower: boolean, turn: number) {
  const N = [nx * 0.82, 0.57, nz * 0.82], T = [-nz, 0, nx], S = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], n = flower ? 3 : 5, tip = [x + N[0] * r * 0.6, y + N[1] * r * 0.6, z + N[2] * r * 0.6];
  const at = (i: number) => { const a = turn + (i * Math.PI * 2) / n, u = Math.cos(a) * r, v = Math.sin(a) * r; return [x + T[0] * u + S[0] * v, y + T[1] * u + S[1] * v, z + T[2] * u + S[2] * v]; };
  for (let i = 0; i < n; i++) b.tri(tip, at(i), at(i + 1), c, [1.08, 0.9, 0.78][i % 3]);
}
/** A clump of leaves or flowers has its colours here. */
export const LEAVES = GREEN, BOUGAINVILLEA = [0xe0244a, 0xc2183f, 0xf0527e];
