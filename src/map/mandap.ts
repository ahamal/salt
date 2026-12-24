// The Kasthamandap of Kathmandu, the great wooden pavilion the city is named after (docs/ART.md): a low brick platform, an open ground floor of timber posts with
// a raised, railed room in each corner and four aisles between them to walk through, and three tiled roofs one over another, with a railed balcony under the
// second. This puts up what is solid and leaves a record of it; render/mandap.ts draws it from the same measures.
import type { City } from './city';
import { Mat, type Zone } from '../sim/world';
import { builder } from './chowk';

/** All of it is square and measured from its middle: half how wide, and heights over the street. */
export const MANDAP = {
  /** The platform's two steps. */
  steps: [[5.75, 0.15625], [5.4, 0.3125]] as [number, number][],
  /** The corner rooms: from where to where, their floor, the top of their rails. */
  room: { from: 2.1, to: 4.9, floor: 0.76, rail: 1.12 },
  /** The four great posts, and the shrine in the middle. */
  post: { at: 1.35, half: 0.16 }, shrine: { half: 0.42, top: 1.25 },
  /** The three roofs: how far each reaches out and the height of its edge; how wide it is where it ends and how high. */
  roofs: [{ eave: 6.4, lip: 2.2, in: 3.35, top: 3.7 }, { eave: 4.7, lip: 5.85, in: 2.1, top: 7.1 }, { eave: 3, lip: 8.1, in: 0.3, top: 9.4 }],
  /** The balcony under the second roof: its floor, the wall behind it, the top of its rail. */
  balcony: { half: 4.05, floor: 4.35, wall: 3, rail: 4.82 }, loft: { half: 2.05, rail: 7.62, wall: 1.5 }, tip: 10.7,
};
/** Where the lesser posts of the ground floor stand, on one side of it: along, and out from the middle. */
export const PORCH: [number, number][] = [[-0.95, 4.75], [0.95, 4.75]];

/** Put one up with its middle at x, y. `k`: its size against the one drawn. */
export function mandap(c: City, x: number, y: number, k = 1) {
  const b = builder(c), p = { x, y, h: 0 }, M = MANDAP, { room: R, post: P, shrine: S, balcony: B, loft: T } = M;
  const box = (q: typeof p, a0: number, a1: number, d0: number, d1: number, z0: number, z1: number, mat: number, small = false) => b.box(q, a0 * k, a1 * k, d0 * k, d1 * k, z0 * k, z1 * k, mat, small);
  const sq = (r: number, z0: number, z1: number, mat: number, small = false) => box(p, -r, r, -r, r, z0, z1, mat, small);
  for (const [r, z] of M.steps) sq(r, 0, z, Mat.Brick);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const a = u < 0 ? [-R.to, -R.from] : [R.from, R.to], d = v < 0 ? [-R.to, -R.from] : [R.from, R.to]; box(p, a[0], a[1], d[0], d[1], 0, R.rail, Mat.Brick, true); box(p, u * P.at - P.half, u * P.at + P.half, v * P.at - P.half, v * P.at + P.half, 0, 3.3, Mat.Timber, true); }
  sq(S.half, 0, S.top, Mat.Stone, true);
  for (let q = 0; q < 4; q++) for (const [a, o] of PORCH) box({ x, y, h: (q * Math.PI) / 2 }, a - 0.08, a + 0.08, -o - 0.08, -o + 0.08, 0, M.roofs[0].lip + 0.3, Mat.Timber, true);
  for (const r of M.roofs) for (let q = 0; q < 4; q++) b.slope({ x, y, h: (q * Math.PI) / 2 }, [[-r.eave, -r.eave, r.lip], [r.eave, -r.eave, r.lip], [r.in, -r.in, r.top], [-r.in, -r.in, r.top]].map(([a, d, z]) => [a * k, d * k, z * k]), r.lip * k);
  sq(M.roofs[0].in, M.roofs[0].lip, B.floor, Mat.Brick, true); sq(B.half + 0.1, B.floor - 0.12, B.rail, Mat.Timber, true); sq(B.wall, B.rail, M.roofs[1].lip, Mat.Brick, true);
  sq(T.half, M.roofs[1].lip, T.rail, Mat.Timber, true); sq(T.wall, T.rail, M.roofs[2].lip, Mat.Timber, true); sq(0.3, M.roofs[2].lip, M.tip - 0.5, Mat.Stone, true);
  const e = Math.ceil(M.roofs[0].eave * k), high = Math.ceil(11 * k), z: Zone = { type: 'deco', name: 'mandap', x0: Math.floor(x) - e, y0: Math.floor(y) - e, x1: Math.floor(x) + e, y1: Math.floor(y) + e, l0: c.G, l1: c.G + high, params: { kind: 'mandap', x, y, k } }; c.w.zones.push(z);
  const s = M.steps[0][0] * k, r = { x0: Math.floor(x - s), y0: Math.floor(y - s), x1: Math.ceil(x + s) - 1, y1: Math.ceil(y + s) - 1 }; c.each(r, (a, b) => { c.use[c.i2(a, b)] = 3; });
  c.w.zones.push({ type: 'place', name: 'Kasthamandap', ...r, l0: c.G, l1: c.G + high, params: { kind: 'temple' } });
}
