// A public dhunge dhara (stone water spout), after Manga Hiti in Patan Durbar Square: a brick pit going down in terraces to a stone floor with
// stepped corners, three spouts pouring into a trough in the recess at its back, a broad stair opposite them between two open rest houses, a narrow
// stair in a back corner. This puts up what is solid and leaves a record of it; render/dhara.ts draws it from the same plan.
import type { City } from './city';
import { Mat, type Zone } from '../sim/world';
import { builder } from './chowk';

/** How wide the pit is, both ways, and how far below the street its bench, its terrace, its floor and its trough lie. */
export const DHARA = { size: 13, bench: -0.8, terrace: -1.1, floor: -1.65, trough: -1.85 };
/** One level piece of the pit: from u0 to u1 going east, from v0 to v1 going south, how high its top is, and what it is paved with. */
export interface Piece { u0: number; u1: number; v0: number; v1: number; top: number; kind: 'bench' | 'terrace' | 'step' | 'floor' | 'trough' | 'cheek' }
export const PLAN: Piece[] = (() => {
  const { bench: B, terrace: T, floor: F, trough: W } = DHARA, out: Piece[] = [], put = (kind: Piece['kind'], top: number, ...r: [number, number, number, number][]) => { for (const [u0, u1, v0, v1] of r) out.push({ u0, u1, v0, v1, top, kind }); };
  put('bench', B, [0.9, 13, 0, 0.9], [0, 0.9, 2.8, 12.1], [12.1, 13, 0.9, 12.1], [0, 4.6, 12.1, 13], [8.4, 13, 12.1, 13]);
  put('terrace', T, [0.9, 2.8, 0.9, 9.6], [10.2, 12.1, 0.9, 9.6], [2.8, 10.2, 0.9, 2], [2.8, 3.6, 2, 3.6], [9.4, 10.2, 2, 3.6], [3.6, 4.3, 2, 2.9], [8.7, 9.4, 2, 2.9], [0.9, 4.6, 9.6, 12.1], [4.6, 5, 9.6, 11.3], [8.4, 12.1, 9.6, 12.1], [8, 8.4, 9.6, 11.3], [5, 8, 10.6, 11.4]);
  put('floor', F, [2.8, 10.2, 3.6, 9.6], [3.6, 4.3, 2.9, 3.6], [8.7, 9.4, 2.9, 3.6], [4.3, 8.7, 3.1, 3.6], [5, 8, 9.6, 10.1]); put('trough', W, [4.3, 8.7, 2, 3.1]);
  put('cheek', 0, [4.6, 5, 11.3, 13], [8, 8.4, 11.3, 13], [0, 0.9, 0, 1.6]);
  for (let i = 0; i < 4; i++) put('step', -0.22 * (i + 1), [5, 8, 12.6 - i * 0.4, 13 - i * 0.4]); put('step', -1.375, [5, 8, 10.1, 10.6]);   // the broad stair
  for (let i = 0; i < 3; i++) put('step', -0.2 * (i + 1), [0, 0.9, 1.6 + i * 0.4, 2 + i * 0.4]);                                             // the narrow one, in the north-west corner
  return out;
})();
/** The spouts: how far east, and how big. The vat on the floor: its middle, half its width, its height. */
export const SPOUTS: [u: number, size: number][] = [[5.1, 1.02], [6.5, 1.32], [7.9, 1.02]], VAT = { u: 5.6, v: 6.7, r: 0.5, h: 0.42 };
/** The low wall round it: from and to, east and south. */
export const PARAPET: [number, number, number, number][] = [[0.9, 13.25, -0.25, 0], [-0.25, 0, 1.6, 13], [13, 13.25, 0, 13], [-0.25, 4.6, 13, 13.25], [8.4, 13.25, 13, 13.25]], PARAPET_H = 0.34;
/** The two rest houses either side of the stair: where their north-west corners are, their size, their floor, the underside of their roofs, how far those reach out and how high they rise. */
export const REST = { at: [[0.5, 13.6], [8.7, 13.6]] as [number, number][], wide: 3.8, deep: 2.8, floor: 0.3, under: 1.6, eave: 0.5, rise: 0.95 };
/** Where the posts of a rest house stand. */
export const restPosts = (): [number, number][] => [0.2, REST.wide / 3 + 0.06, (REST.wide * 2) / 3 - 0.06, REST.wide - 0.2].flatMap(a => [[a, 0.2], [a, REST.deep - 0.2]] as [number, number][]);
/** The little white chaitya behind it: its middle, and each of its steps (half as wide, how high). */
export const CHAITYA = { u: 6.5, v: -1.7, steps: [[0.85, 0.16], [0.68, 0.32], [0.52, 0.5]] as [number, number][], dome: 0.42 };

/** Put one up, its pit the 13 by 13 cells from x0, y0 on; its stair is on the south, with the rest houses beyond that, 3.5 blocks more. */
export function dhara(c: City, x0: number, y0: number) {
  const { G } = c, { box, slope } = builder(c), p = { x: x0, y: y0, h: 0 }, n = DHARA.size, deep = -2, put = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, mat: number, small = false) => box(p, u0, u1, -v1, -v0, z0, z1, mat, small);
  c.land({ x0, y0, x1: x0 + n - 1, y1: y0 + n - 1 }, G + deep, Mat.Stone);
  for (const q of PLAN) put(q.u0, q.u1, q.v0, q.v1, deep, q.top, q.kind === 'terrace' ? Mat.Brick : Mat.Stone);
  for (const [a, b, d, e] of PARAPET) put(a, b, d, e, 0, PARAPET_H, Mat.Brick);
  for (const [u, k] of SPOUTS) { put(u - 0.26 * k, u + 0.26 * k, 1.82, 2, deep, DHARA.terrace + 0.75 * k, Mat.Stone, true); put(u - 0.11 * k, u + 0.11 * k, 2, 2 + 0.68 * k, deep, DHARA.terrace, Mat.Stone, true); }
  { const ring = Array.from({ length: 10 }, (_, k) => ((k + 0.5) / 10) * Math.PI * 2); c.w.addSolid({ px: ring.map(a => x0 + VAT.u + Math.cos(a) * VAT.r), py: ring.map(a => y0 + VAT.v + Math.sin(a) * VAT.r), z0: G + deep, z1: G + DHARA.floor + VAT.h, mat: Mat.Stone, skinned: true, roof: true }); }
  for (const [u, v] of REST.at) {
    const { wide: W, deep: D, floor, under: z, eave: e, rise } = REST, m = D / 2, top = z + rise, s = { x: x0 + u, y: y0 + v + D, h: 0 };
    box(s, 0, W, 0, D, 0, floor, Mat.Brick); for (const [a, d] of restPosts()) box(s, a - 0.08, a + 0.08, d - 0.08, d + 0.08, floor, z, Mat.Timber, true);
    slope(s, [[-e, -e, z], [W + e, -e, z], [W - m, m, top], [m, m, top]], z); slope(s, [[W + e, D + e, z], [-e, D + e, z], [m, m, top], [W - m, m, top]], z); slope(s, [[W + e, -e, z], [W + e, D + e, z], [W - m, m, top]], z); slope(s, [[-e, D + e, z], [-e, -e, z], [m, m, top]], z);
  }
  for (const [r, h] of CHAITYA.steps) put(CHAITYA.u - r, CHAITYA.u + r, CHAITYA.v - r, CHAITYA.v + r, 0, h, Mat.Whitewash); { const r = CHAITYA.dome; put(CHAITYA.u - r * 0.8, CHAITYA.u + r * 0.8, CHAITYA.v - r * 0.8, CHAITYA.v + r * 0.8, 0, 1.6, Mat.Whitewash, true); }
  const z: Zone = { type: 'deco', name: 'dhara', x0: x0 - 1, y0: y0 - 3, x1: x0 + n, y1: y0 + n + 3, l0: G + deep, l1: G + 3, params: { kind: 'dhara', x: x0, y: y0 } }; c.w.zones.push(z);
  c.each({ x0, y0, x1: x0 + n - 1, y1: y0 + n + 3 }, (x, y) => { c.use[c.i2(x, y)] = 3; });
}
