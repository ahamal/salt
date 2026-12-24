// A chowk, after Mul Chowk and Keshav Narayan Chowk in Patan (docs/NEW_CHOWK.md): four long low wings joined at the corners round a square
// court, one tiled roof running all the way round, pillared halls in the middle of two of them, low passages in, and a pagoda of three
// roofs growing out of the wing with the shrine door. This puts up what is solid and leaves a record of it; render/chowk.ts draws it from the same measures.
import type { City } from './city';
import { Mat, TOP_PLANE, type Zone } from '../sim/world';

/**
 * The sizes of it: how thick a wing is; the ground floor's height and the wall's; how steep the roof is, and how far its eaves reach into the
 * court and out over the street; the step along the foot of the walls and how wide it is; the clear height of a hall or a passage.
 */
export const CHOWK = { thick: 4, ground: 1.25, wall: 2.8, pitch: 0.55, inner: 0.6, outer: 0.6, sill: 0.125, ledge: 0.7, clear: 1.13 };
/** A pillared hall: how wide, how many bays, how deep. A passage: how wide. */
export const HALL = { wide: 4.9, bays: 5, deep: 1 }, PASS = 1.8;
/** What rises out of the roof, tier by tier: half as wide as `half`, from z0 up to z1, under a roof that reaches out to `eave`, its low edge at `lip`; and the height of the point. */
interface Rise { tiers: { half: number; z0: number; z1: number; eave: number; lip: number }[]; top: number }
export const PAGODA: Rise = { tiers: [{ half: 1.3, z0: 3.2, z1: 5.1, eave: 2.3, lip: 4.6 }, { half: 0.92, z0: 5.35, z1: 6.55, eave: 1.75, lip: 6.15 }, { half: 0.58, z0: 6.8, z1: 7.75, eave: 1.25, lip: 7.45 }], top: 8.3 };
export const CORNER: Rise = { tiers: [{ half: 1.45, z0: 2.9, z1: 4.5, eave: 2.05, lip: 4.25 }], top: 5.35 };
/** The gilded shrine in the court: each of its steps (half as wide, how high), and its body. */
export const SHRINE = { steps: [[0.95, 0.22], [0.66, 0.44]], half: 0.36, top: 1.9 };

/** The court's cells: a chowk is given by them, and stands `CHOWK.thick` out from them on every side. */
export interface Court { x0: number; y0: number; x1: number; y1: number }
/** A wing as seen from the court: where its left end is, which way it runs (radians), how long it is, and what is in its ground floor: the middle of a hall, the middles of its passages. North, east, south, west. */
export interface Wing { x: number; y: number; h: number; L: number; hall?: number; pass: number[] }
export function wings(c: Court): Wing[] {
  const W = c.x1 - c.x0 + 1, D = c.y1 - c.y0 + 1, Q = Math.PI / 2;
  return [{ x: c.x0, y: c.y0, h: 0, L: W, pass: [W - 2.2] }, { x: c.x1 + 1, y: c.y0, h: Q, L: D, hall: D / 2, pass: [] }, { x: c.x1 + 1, y: c.y1 + 1, h: Math.PI, L: W, pass: [W / 2] }, { x: c.x0, y: c.y1 + 1, h: -Q, L: D, hall: D / 2, pass: [] }];
}
/** Where the ground floor of a wing is solid, from one end to the other, with its halls and passages left out. */
export function solids(w: Wing): [number, number][] {
  const gaps = [...w.pass.map(m => [m - PASS / 2, m + PASS / 2]), ...(w.hall !== undefined ? [[w.hall - HALL.wide / 2, w.hall + HALL.wide / 2]] : [])].sort((a, b) => a[0] - b[0]), out: [number, number][] = [];
  let at = 0; for (const [a, b] of gaps) { out.push([at, a]); at = b; } out.push([at, w.L]); return out;
}

type P3 = [number, number, number];
type At = { x: number; y: number; h: number };
/** What puts up the solid parts of something drawn by its own code: `h` turns it, `a` is how far along its front and `d` how far in behind that, heights are over the street. */
export function builder(c: City) {
  const w = c.w, G = c.G, at = (p: At, a: number, d: number): [number, number] => [p.x + Math.cos(p.h) * a + Math.sin(p.h) * d, p.y + Math.sin(p.h) * a - Math.cos(p.h) * d];
  const box = (p: At, a0: number, a1: number, d0: number, d1: number, z0: number, z1: number, mat: number, small = false) => { const q = [at(p, a0, d0), at(p, a1, d0), at(p, a1, d1), at(p, a0, d1)]; w.addSolid({ px: q.map(v => v[0]), py: q.map(v => v[1]), z0: G + z0, z1: G + z1, mat, skinned: true, ...(small ? { roof: true } : {}) }); };
  /** A slope of tiles: its corners as [along, in, height], from z0 up. (It can be scrambled over, but no bot plans a route across one: there is no way down but to jump.) */
  const slope = (p: At, v: P3[], z0: number) => {
    const q = v.map(([a, d, z]) => [...at(p, a, d), z]), [A, B, C] = q, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], det = ux * vy - uy * vx;
    w.addSolid({ px: q.map(r => r[0]), py: q.map(r => r[1]), z0: G + z0, z1: G + A[2], top: TOP_PLANE, a: (uz * vy - vz * uy) / det, b: (ux * vz - vx * uz) / det, cx: A[0], cy: A[1], mat: Mat.Tile, skinned: true, roof: true });
  };
  return { box, slope };
}
/** Put a chowk up round these cells. */
export function chowk(c: City, court: Court) {
  const { w, G } = c, { thick: T, wall: H, pitch, sill, ledge, clear } = CHOWK, top = H + (pitch * T) / 2;
  const { box, slope } = builder(c);
  for (const g of wings(court)) {
    const { L } = g; box(g, L, L + T, 0, T, 0, clear, Mat.Brick);
    for (const [a, b] of solids(g)) if (b - a > 0.05) box(g, a, b, 0, T, 0, clear, Mat.Brick);
    if (g.hall !== undefined) {
      const l = g.hall - HALL.wide / 2; box(g, l, l + HALL.wide, HALL.deep, T, 0, clear, Mat.Brick); box(g, l, l + HALL.wide, 0, HALL.deep, 0, sill, Mat.Stone);
      for (let i = 1; i < HALL.bays; i++) { const a = l + (HALL.wide * i) / HALL.bays; box(g, a - 0.08, a + 0.08, 0.04, 0.2, sill, clear, Mat.Timber, true); }
    }
    box(g, 0, L, -ledge, 0, 0, sill, Mat.Stone); box(g, -T - 0.25, L + T + 0.25, T, T + 0.25, 0, sill, Mat.Stone);
    slope(g, [[0, 0, H], [L, 0, H], [L + T / 2, T / 2, top], [-T / 2, T / 2, top]], clear); slope(g, [[L + T, T, H], [-T, T, H], [-T / 2, T / 2, top], [L + T / 2, T / 2, top]], clear);
  }
  const rise = (x: number, y: number, r: Rise) => r.tiers.forEach((t, i) => {
    box({ x, y, h: 0 }, -t.half, t.half, -t.half, t.half, t.z0 - 0.4, t.z1, Mat.Brick, true); const n = r.tiers[i + 1], k = n ? n.half : 0, z = n ? n.z0 : r.top, e = t.eave;
    for (let q = 0; q < 4; q++) slope({ x, y, h: (q * Math.PI) / 2 }, k ? [[-e, -e, t.lip], [e, -e, t.lip], [k, -k, z], [-k, -k, z]] : [[-e, -e, t.lip], [e, -e, t.lip], [0, 0, z]], t.lip);
  });
  for (const [x, y, r] of rises(court)) rise(x, y, r);
  const mx = (court.x0 + court.x1 + 1) / 2, my = (court.y0 + court.y1 + 1) / 2, m = { x: mx, y: my, h: 0 };
  for (const [r, z] of SHRINE.steps) box(m, -r, r, -r, r, 0, z, Mat.Stone); box(m, -SHRINE.half, SHRINE.half, -SHRINE.half, SHRINE.half, 0, SHRINE.top, Mat.Stone, true);
  for (const s of [-1, 1]) box({ x: mx + s * 0.85, y: court.y0 + 0.4, h: 0 }, -0.14, 0.14, -0.14, 0.14, 0, sill + 0.5, Mat.Stone, true);   // the two beasts beside the shrine door
  c.paint(court, Mat.Brick);
  const x0 = court.x0 - T, y0 = court.y0 - T, x1 = court.x1 + T, y1 = court.y1 + T;
  c.each({ x0, y0, x1, y1 }, (x, y) => { if (x < court.x0 || x > court.x1 || y < court.y0 || y > court.y1) c.use[c.i2(x, y)] = 3; });
  const z: Zone = { type: 'deco', name: 'chowk', x0, y0, x1, y1, l0: G, l1: G + 9, params: { kind: 'chowk', ...{ cx0: court.x0, cy0: court.y0, cx1: court.x1, cy1: court.y1 } } }; w.zones.push(z);
}
/** What rises out of its roof, and where: the pagoda over the shrine door, and a square room at each end of the same wing. */
export const rises = (c: Court): [number, number, Rise][] => { const T = CHOWK.thick / 2; return [[(c.x0 + c.x1 + 1) / 2, c.y0 - T, PAGODA], [c.x0 - T, c.y0 - T, CORNER], [c.x1 + 1 + T, c.y0 - T, CORNER]]; };
