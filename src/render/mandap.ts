// Draws the Kasthamandap from the measures it was put up with (map/mandap.ts), after photographs of it in Kathmandu: great low roofs of orange tile with thick
// ridges that turn up at their ends, red cloth under every edge, dark timber posts and leaning rails, a pale band of wall between; and its pigeons.
import * as THREE from 'three';
import type { World, Zone } from '../sim/world';
import { Fr } from './blocks';
import { Build } from './art/shapes';
import { PAL } from './art/palette';
import { bar } from './bazaar';
import { bricks } from './kathmandu';
import { face, slope, BRICK } from './chowk';
import { pigeons } from './art/pigeons';
import { MANDAP, PORCH } from '../map/mandap';

const TILE = 0xb9734d, RIDGE = 0xa3603f, WOOD = 0x6b4029, DARK = 0x3d251a, SLAT = 0x8f5c39, CLOTH = 0xe2382f, HEM = 0xe0a83c, CREAM = 0xeadcc0, STONE = 0x9a9182, PAVER = 0xb8694c, HOLLOW = 0x17110e, GOLD = 0xe6ac3a, LIT = PAL.windowLit;
const rnd = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Draws it; its pigeons go into `into`, painted with `mat`, and what comes back moves them. */
export function drawMandap(w: World, z: Zone, into0: Build, lit0: Build, into: THREE.Group, mat: THREE.Material): (time: number) => void {
  // (gathered at its full size round nought, then taken in at the size it stands)
  const Z = z.params as Record<string, number>, K = Z.k, b = new Build(), lit = new Build(), X = 0, Y = 0, G = 0, M = MANDAP, { room: R, post: P, shrine: S, balcony: B, loft: T, roofs } = M;
  /** One side: as seen from outside, `a` along it from its middle, `o` out from the middle of the building. */
  const sideOf = (q: number, cx = 0, cy = 0) => { const h = (q * Math.PI) / 2, c = Math.cos(h), s = Math.sin(h); return new Fr(b, lit, X + cx, G, Y + cy, c, s, -s, c); };
  /** The same, its nought on the wall itself, `half` out: for what is laid on a wall. */
  const wallOf = (q: number, half: number, cx = 0, cy = 0) => { const h = (q * Math.PI) / 2, c = Math.cos(h), s = Math.sin(h); return new Fr(b, lit, X + cx - s * half - c * half, G, Y + cy + c * half - s * half, c, s, -s, c); };
  const block = (half: number, y0: number, y1: number, c: number, cx = 0, cy = 0, tone = 1) => b.box(half * 2, y1 - y0, half * 2, X + cx, G + (y0 + y1) / 2, Y + cy, c, { tone });
  /** A rail that leans out as it rises, slatted, between two beams. */
  const rail = (f: Fr, half: number, y0: number, y1: number, o: number, lean: number) => {
    const h1 = half + lean, at = (a: number, t: number, e: number): [number, number, number] => [a * (1 + (lean * t) / half), y0 + (y1 - y0) * t, o + lean * t + e], n = Math.round(half * 2 * 6);
    f.g(at(-half, 0, 0), at(half, 0, 0), at(half, 1, 0), at(-half, 1, 0), DARK); f.g(at(half, 0, -0.05), at(-half, 0, -0.05), at(-half, 1, -0.05), at(half, 1, -0.05), WOOD, 0.8);
    for (let i = 0; i < n; i++) { const a = -half + ((i + 0.5) * half * 2) / n, d = half / n * 0.5; f.g(at(a - d, 0.12, 0.012), at(a + d, 0.12, 0.012), at(a + d, 0.84, 0.012), at(a - d, 0.84, 0.012), SLAT, i % 2 ? 0.94 : 1.06); }
    f.box(0, y1, o + lean - 0.01, h1 * 2 + 0.08, 0.075, 0.1, WOOD); f.box(0, y0 + 0.02, o, half * 2 + 0.06, 0.08, 0.09, WOOD);
  };
  const post = (u: number, v: number, half: number, y0: number, y1: number, arm: number) => {
    block(half * 1.5, y0, y0 + 0.1, STONE, u, v); block(half, y0 + 0.1, y1 - 0.12, WOOD, u, v); block(half * 1.35, y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.36 + half * 1.3, DARK, u, v); block(half * 1.35, y1 - 0.32, y1 - 0.24, SLAT, u, v);
    b.box(arm * 2, 0.08, half * 1.7, X + u, G + y1 - 0.09, Y + v, SLAT).box(half * 1.7, 0.08, arm * 2, X + u, G + y1 - 0.085, Y + v, WOOD);
  };

  // ---- the platform: brick, edged in stone, paved
  M.steps.forEach(([r, h], i) => { for (let q = 0; q < 4; q++) bricks(wallOf(q, r), 0, r * 2, i ? M.steps[i - 1][1] : 0, h - 0.05, BRICK, q + i); block(r + 0.03, h - 0.05, h, STONE); });
  { const r = M.steps[1][0] - 0.18, y = M.steps[1][1] + 0.01, n = 12, s = (r * 2) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = X - r + i * s, v = Y - r + j * s; b.quad(u + 0.012, G + y, v + 0.012, u + 0.012, G + y, v + s - 0.012, u + s - 0.012, G + y, v + s - 0.012, u + s - 0.012, G + y, v + 0.012, PAVER, 0.9 + 0.16 * rnd(i, j)); } }

  // ---- the ground floor: the corner rooms, the posts, the shrine
  const base = M.steps[1][1], under = roofs[0].lip, mid = (R.from + R.to) / 2, half = (R.to - R.from) / 2;
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const cx = u * mid, cy = v * mid; for (let q = 0; q < 4; q++) { bricks(wallOf(q, half - 0.04, cx, cy), 0, half * 2 - 0.08, base, R.floor - 0.06, BRICK, q * 3 + u + v); rail(sideOf(q, cx, cy), half - 0.05, R.floor + 0.02, R.rail, half - 0.05, 0.12); }
    block(half - 0.02, R.floor - 0.06, R.floor, WOOD, cx, cy);
    for (const [a, d] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) post(cx + a * (half - 0.16), cy + d * (half - 0.16), 0.07, R.floor, under + 0.02, 0.22);
    post(u * P.at, v * P.at, P.half, base, under + 0.04, 0.5);
  }
  for (let q = 0; q < 4; q++) { const f = sideOf(q); for (const [a, o] of PORCH) post((f.wx(a, o) - X), (f.wz(a, o) - Y), 0.08, base, under + 0.02, 0.3); f.box(0, under + 0.06, 4.75, 9.7, 0.12, 0.16, DARK); f.box(0, under + 0.07, P.at, 9.6, 0.12, 0.2, DARK); }
  b.box(S.half * 2 + 0.16, 0.12, S.half * 2 + 0.16, X, G + base + 0.06, Y, STONE).box(S.half * 1.7, 0.62, S.half * 1.7, X, G + base + 0.43, Y, WOOD).box(S.half * 2, 0.07, S.half * 2, X, G + base + 0.77, Y, GOLD).box(S.half * 1.6, 0.2, S.half * 1.6, X, G + base + 0.9, Y, CLOTH, { tx: 0.4, tz: 0.4 }).prism(8, 0.14, 0.14, X, G + base + 1.05, Y, GOLD, { tx: 0.3, tz: 0.3 });
  for (let q = 0; q < 4; q++) { const g = wallOf(q, S.half * 0.85), L = S.half * 1.7; g.p(L / 2, base + 0.4, L * 0.6, 0.46, GOLD, 0.014); g.p(L / 2, base + 0.38, L * 0.42, 0.4, HOLLOW, 0.026); }

  // ---- the roofs: tiles, a thick ridge down each corner that turns up at its end, a row of cap tiles along the top, cloth in pleats under the edge
  roofs.forEach((r, i) => {
    for (let q = 0; q < 4; q++) {
      const f = sideOf(q), { eave: e, lip: l, in: n, top: t } = r, pl = Math.round((e * 2) / 0.2), pw = (e * 2) / pl;
      slope(f, -e, e, l, e, -n, n, t, n, i ? (i > 1 ? T.wall : B.wall) : 4.8, TILE);
      for (let k = 0; k < pl; k++) { const a = -e + k * pw, y1 = l - 0.08, drop = 0.24 + 0.025 * Math.sin(k * 1.3), o = e - 0.02, d = 0.025; f.g([a, y1 - drop, o + (k % 2 ? 0 : -d)], [a + pw, y1 - drop, o + (k % 2 ? -d : 0)], [a + pw, y1, o - 0.01], [a, y1, o - 0.01], CLOTH, k % 2 ? 0.86 : 1.08); f.g([a, y1 - drop - 0.03, o + (k % 2 ? 0 : -d)], [a + pw, y1 - drop - 0.03, o + (k % 2 ? -d : 0)], [a + pw, y1 - drop, o + (k % 2 ? -d : 0)], [a, y1 - drop, o + (k % 2 ? 0 : -d)], HEM, k % 2 ? 0.86 : 1.05); }
      bar(f, [e - 0.02, l + 0.07, e - 0.02], [n, t + 0.05, n], 0.19 - i * 0.02, RIDGE); bar(f, [e - 0.1, l + 0.1, e - 0.1], [e + 0.14, l + 0.33, e + 0.14], 0.13, RIDGE); if (i < 2) f.box(0, t + 0.03, n + 0.06, n * 2 + 0.2, 0.12, 0.17, RIDGE);
    }
  });

  // ---- between the first roof and the second: a pale band with small windows, joists, the balcony and its rail, posts before a dark wall
  const y0 = roofs[0].top, band = roofs[0].in - 0.03;
  for (let q = 0; q < 4; q++) {
    const g = wallOf(q, band), f = sideOf(q), L = band * 2, k = wallOf(q, B.wall), K = B.wall * 2;
    g.q(0, y0 - 0.1, L, B.floor - 0.1, 0, CREAM); for (const s of [-0.36, -0.12, 0.12, 0.36]) { const a = L / 2 + s * L; g.p(a, y0 + 0.3, 0.42, 0.24, WOOD, 0.014); g.p(a, y0 + 0.3, 0.28, 0.15, HOLLOW, 0.026); g.p(a, y0 + 0.44, 0.62, 0.05, DARK, 0.028); }
    for (let i = 0; i < 18; i++) f.box(-3.75 + (i * 7.5) / 17, B.floor - 0.12, (band + B.half) / 2, 0.09, 0.1, B.half - band, SLAT, i % 2 ? 0.9 : 1);
    f.box(0, B.floor - 0.02, B.half - 0.02, B.half * 2 + 0.06, 0.1, 0.14, WOOD); rail(f, B.half, B.floor + 0.03, B.rail, B.half, 0.18); face(f, [[-B.half, B.floor, B.half], [B.half, B.floor, B.half], [B.wall, B.floor, B.wall], [-B.wall, B.floor, B.wall]], SLAT, [0, 1, 0], 0.8);
    bricks(k, 0, K, B.floor, roofs[1].lip + 0.3, BRICK, q + 20); for (const s of [-0.3, 0, 0.3]) { const a = K / 2 + s * K; k.p(a, B.floor + 0.62, 1.2, 1.06, DARK, 0.02); k.p(a, B.floor + 0.62, 1.04, 0.92, HOLLOW, 0.032); k.p(a, B.floor + 0.68, 0.98, 0.7, LIT, 0.04, lit); for (const d of [-0.26, 0, 0.26]) k.p(a + d, B.floor + 0.62, 0.05, 0.92, WOOD, 0.05); }
    for (let i = 0; i < 6; i++) { const a = -3.7 + i * 1.48; if (i < 5) f.box(a, (B.floor + roofs[1].lip) / 2 + 0.1, 3.7, 0.11, roofs[1].lip - B.floor + 0.2, 0.11, WOOD); if (i < 5) f.box(a, roofs[1].lip + 0.02, 3.7, 0.5, 0.08, 0.13, SLAT); }
    f.box(0, roofs[1].lip + 0.12, 3.7, 7.6, 0.1, 0.14, DARK);
    // ---- the top storey: a low band, a small rail, lattices leaning out to the eave, struts between them
    const t = wallOf(q, T.half), y = roofs[1].top; t.q(0, y - 0.05, T.half * 2, y + 0.16, 0, CREAM); rail(f, T.half + 0.02, y + 0.18, T.rail, T.half + 0.02, 0.1); const d = wallOf(q, T.wall); d.q(0, y + 0.1, T.wall * 2, roofs[2].lip + 0.6, 0, HOLLOW); d.q(0.2, T.rail - 0.1, T.wall * 2 - 0.2, roofs[2].lip + 0.1, 0.01, LIT, 1, lit);
    for (let i = 0; i <= 5; i++) { const s = -1 + (i * 2) / 5; bar(f, [s * (T.half + 0.04), T.rail - 0.02, T.half + 0.04], [s * 2.75, roofs[2].lip - 0.02, 2.75], 0.075, SLAT); if (i === 5) continue; for (let j = 1; j < 5; j++) { const c = s + (j * 0.4) / 5; bar(f, [c * (T.half + 0.02), T.rail, T.half + 0.02], [c * 2.68, roofs[2].lip - 0.03, 2.68], 0.022, WOOD); } }
  }
  block(T.half, roofs[1].top + 0.1, roofs[1].top + 0.16, WOOD);
  // ---- the spire: a small white bell on a square foot, ringed in dark metal, tipped with gold
  { const t = G + roofs[2].top; block(0.34, roofs[2].top - 0.06, roofs[2].top + 0.1, CREAM); b.prism(12, 0.6, 0.1, X, t + 0.15, Y, CREAM).prism(12, 0.5, 0.24, X, t + 0.32, Y, CREAM, { tx: 0.72, tz: 0.72 }).prism(12, 0.36, 0.16, X, t + 0.52, Y, CREAM, { tx: 0.45, tz: 0.45 }); for (let i = 0; i < 6; i++) b.prism(8, 0.22 - i * 0.022, 0.055, X, t + 0.64 + i * 0.07, Y, i % 2 ? GOLD : 0x4a4438); b.prism(8, 0.13, 0.16, X, t + 1.13, Y, GOLD, { tx: 0.6, tz: 0.6 }).prism(6, 0.05, 0.18, X, t + 1.28, Y, GOLD, { tx: 0.1, tz: 0.1 }); }

  // ---- the pigeons. Where one may come down (from three numbers of its own): mostly on the lowest roof, more of them on its south side; now and then on the one over it, or on the ground before it
  into0.absorb(b, K, Z.x, w.ground, Z.y); lit0.absorb(lit, K, Z.x, w.ground, Z.y);
  const put = (x: number, y: number, z2: number): [number, number, number] => [Z.x + x * K, w.ground + y * K, Z.y + z2 * K];
  const flock = pigeons(Math.round(92 * K), (a, c, d) => {
    if (a > 0.87) return put((c - 0.5) * 9, 0.03 / K, 6.8 + d * 1.6);
    const r = roofs[a > 0.7 ? 1 : 0], f = sideOf(a > 0.7 ? Math.floor((a - 0.7) * 23.5) : a < 0.3 ? 0 : Math.floor((a - 0.3) * 10)), u = 0.1 + 0.76 * d, o = r.eave + (r.in - r.eave) * u, along = (c * 2 - 1) * (o - 0.45);
    return put(f.wx(along, o), r.lip + (r.top - r.lip) * u + 0.045, f.wz(along, o));
  }, Z.x, Z.y, mat); into.add(flock.group); return flock.update;
}
