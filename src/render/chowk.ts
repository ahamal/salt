// Draws a chowk (docs/NEW_CHOWK.md) from the measures it was put up with (map/chowk.ts). What makes it one: long low walls of plain brick;
// timber nearly black; windows wider than they are high, few, their heads and sills running far out to both sides like wings; a deep eave all
// the way round on close slanting struts, with the shadow under it; gold on the shrine and its door and nowhere else. The modern hand
// shows only in what is left out: every carved part is one plain shape of the same size.
import type { World, Zone } from '../sim/world';
import { Fr } from './blocks';
import type { Build } from './art/shapes';
import { PAL } from './art/palette';
import { windowBox } from './art/pots';
import { bar } from './bazaar';
import { bricks, tiles } from './kathmandu';
import { CHOWK, HALL, PASS, SHRINE, wings, solids, rises, type Court } from '../map/chowk';

export const BRICK = 0xc4664a, TIMBER = 0x38241a, WOOD = 0x5c3b27, LATTICE = 0x7d5436, HOLLOW = 0x17110e, TILE = 0x8c6a54, RIDGE = 0x6e4a3a, GOLD = 0xe6ac3a, GOLD_DARK = 0xb57f24, STONE = 0x99907f, CREAM = 0xe8d7b6, FLOOR = 0xb8694c, LIT = PAL.windowLit;
/** Doors and shop shutters: sindoor, peacock, leaf, marigold. */
const PAINT = [0xb8362c, 0x24758a, 0x3f7a52, 0xd8932c];
const rnd = (a: number, b: number, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
type P = [number, number, number];
/** A four-cornered face, each corner [along, up, out], turned to be seen from `look`. */
export function face(f: Fr, p: [P, P, P, P], c: number, look: P, t = 1) {
  const u = p[1].map((v, i) => v - p[0][i]), d = p[2].map((v, i) => v - p[0][i]), n = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  if (n[0] * look[0] + n[1] * look[1] + n[2] * look[2] >= 0) f.g(p[0], p[1], p[2], p[3], c, t); else f.g(p[3], p[2], p[1], p[0], c, t);
}
const UP: P = [0, 1, 0], DOWN: P = [0, -1, 0], OUTWARD: P = [1, 0, 1];
const pt = (f: Fr, a: number, y: number, o: number) => [f.wx(a, o), f.Y(y), f.wz(a, o)];

/** A head or a sill: a heavy timber that runs out past its window on both sides, and a shorter one laid on it. */
export function winged(f: Fr, a: number, y: number, half: number, wing: number, up: number) { f.ledge(a - half - wing, a + half + wing, y - 0.045, y + 0.045, 0.1, TIMBER); f.ledge(a - half - wing * 0.45, a + half + wing * 0.45, y + up * 0.075 - 0.032, y + up * 0.075 + 0.032, up > 0 ? 0.14 : 0.075, WOOD); }
/** A lattice window (tikijhya), its middle at a, y. */
export function jhya(f: Fr, a: number, y: number, w: number, h: number, on: boolean, wing = 0.26) {
  f.p(a, y, w + 0.18, h + 0.14, TIMBER, 0.026); f.p(a, y, w, h, HOLLOW, 0.038); if (on) f.p(a, y, w, h, LIT, 0.045, f.lit);
  const n = Math.round(w / 0.11), m = Math.round(h / 0.12); for (let i = 1; i < n; i++) f.p(a - w / 2 + (w * i) / n, y, 0.026, h, LATTICE, 0.053); for (let i = 1; i < m; i++) f.p(a, y - h / 2 + (h * i) / m, w, 0.026, LATTICE, 0.061);
  winged(f, a, y + h / 2 + 0.1, w / 2 + 0.09, wing, 1); winged(f, a, y - h / 2 - 0.1, w / 2 + 0.09, wing * 0.8, -1);
  for (const s of [-1, 1]) f.p(a + s * (w / 2 + 0.09 + wing * 0.3), y + h / 2 - 0.01, wing * 0.6, 0.13, TIMBER, 0.05);
}
/** The great window (sanjhya): three lattices side by side in one heavy frame that leans out over the court as it rises. */
export function sanjhya(f: Fr, a: number, y0: number, y1: number, wide: number) {
  const lo = 0.1, hi = 0.36, l = a - wide / 2, r = a + wide / 2, at = (x: number, t: number, e: number): P => [x, y0 + (y1 - y0) * t, lo + (hi - lo) * t + e], sheet = (p: number, q: number, s: number, t: number, e: number, c: number, b = f.b) => f.g(at(p, s, e), at(q, s, e), at(q, t, e), at(p, t, e), c, 1, b);
  sheet(l, r, 0, 1, 0, TIMBER); for (const [x, s] of [[l, -1], [r, 1]]) face(f, [[x, y0, 0], at(x, 0, 0), at(x, 1, 0), [x, y1, 0]], WOOD, [s, 0, 0]); face(f, [[l, y0, 0], [r, y0, 0], at(r, 0, 0), at(l, 0, 0)], TIMBER, DOWN);
  const w = wide / 3; for (let i = 0; i < 3; i++) {
    const p = l + w * i + 0.09, q = l + w * (i + 1) - 0.09; sheet(p, q, 0.12, 0.9, 0.012, HOLLOW); sheet(p, q, 0.12, 0.9, 0.019, LIT, f.lit);
    for (let k = 1; k < 6; k++) { const x = p + ((q - p) * k) / 6; sheet(x - 0.014, x + 0.014, 0.12, 0.9, 0.027, LATTICE); } for (let k = 1; k < 5; k++) { const t = 0.12 + (0.78 * k) / 5; sheet(p, q, t - 0.018, t + 0.018, 0.035, LATTICE); }
    sheet(p, q, 0.12, 0.34, 0.043, WOOD); // (a solid panel to lean on)
  }
  for (let i = 0; i <= 3; i++) { const x = l + w * i; sheet(Math.max(l, x - 0.045), Math.min(r, x + 0.045), 0, 1, 0.05, WOOD); }
  f.ledge(l - 0.42, r + 0.42, y1, y1 + 0.09, hi + 0.06, TIMBER); f.ledge(l - 0.34, r + 0.34, y0 - 0.1, y0, lo + 0.08, TIMBER); f.ledge(l - 0.1, r + 0.1, y0 - 0.17, y0 - 0.1, lo, WOOD);
}
/** The timber course at a floor: a heavy beam with the ends of the joists in a row under it. */
export function course(f: Fr, a0: number, a1: number, y: number) { f.ledge(a0, a1, y - 0.05, y + 0.05, 0.09, TIMBER); const n = Math.round((a1 - a0) / 0.22); for (let i = 0; i < n; i++) f.p(a0 + ((a1 - a0) * (i + 0.5)) / n, y - 0.09, 0.1, 0.07, LATTICE, 0.05); }
/** One slope of a roof, from its low edge (a0 to a1, at height y0, o0 out) up to b0..b1 at y1, o1 out: tiles, a dark board along the edge, dark boards under it as far as the wall. */
export function slope(f: Fr, a0: number, a1: number, y0: number, o0: number, b0: number, b1: number, y1: number, o1: number, wall: number, c: number) {
  tiles(f.b, [pt(f, a0, y0, o0), pt(f, a1, y0, o0), pt(f, b1, y1, o1), pt(f, b0, y1, o1)], c); const t = (o0 - wall) / (o0 - o1), th = 0.08;
  face(f, [[a0, y0 - th, o0], [a1, y0 - th, o0], [a1 + (b1 - a1) * t, y0 + (y1 - y0) * t - th, wall], [a0 + (b0 - a0) * t, y0 + (y1 - y0) * t - th, wall]], WOOD, DOWN, 0.8); f.q(a0, y0 - th, a1, y0 + 0.03, o0, c === GOLD ? GOLD_DARK : TIMBER);
}
/** A strut (tunal), leaning out from the wall to the eave: a foot, a long timber, thicker in its middle. */
export function strut(f: Fr, a: number, y0: number, y1: number, o: number) { bar(f, [a, y0, 0.05], [a, y1, o], 0.075, LATTICE); const m = (q: number): P => [a, y0 + (y1 - y0) * q, 0.05 + (o - 0.05) * q]; bar(f, m(0.3), m(0.62), 0.11, WOOD); f.box(a, y0 - 0.02, 0.05, 0.13, 0.1, 0.1, TIMBER); }

export function drawChowk(w: World, z: Zone, b: Build, lit: Build) {
  const Z = z.params as Record<string, number>, G = w.ground, court: Court = { x0: Z.cx0, y0: Z.cy0, x1: Z.cx1, y1: Z.cy1 }, { thick: T, ground, wall: H, pitch, inner, outer, sill, ledge, clear } = CHOWK, top = H + (pitch * T) / 2;
  const frame = (x: number, y: number, h: number) => new Fr(b, lit, x, G, y, Math.cos(h), Math.sin(h), -Math.sin(h), Math.cos(h));
  const flowers = (f: Fr, a: number, y: number, k: number) => windowBox(b, f.wx(a, 0.17), f.Y(y), f.wz(a, 0.17), 0.46, Math.atan2(-f.uz, f.ux), k);
  /** Plain double doors in a timber frame with a winged head. */
  const door = (f: Fr, a: number, c: number, foot: number) => { const h = 0.78; f.p(a, foot + h / 2, 0.76, h, TIMBER, 0.026); f.p(a, foot + h / 2 - 0.02, 0.56, h - 0.08, c, 0.04); f.p(a, foot + h / 2 - 0.02, 0.025, h - 0.08, TIMBER, 0.052); for (const s of [-1, 1]) f.p(a + s * 0.06, foot + 0.38, 0.03, 0.09, GOLD, 0.054); winged(f, a, foot + h + 0.045, 0.38, 0.24, 1); };
  /** The mouth of a passage: posts, and a long winged beam. */
  const mouth = (f: Fr, a: number) => { for (const s of [-1, 1]) f.box(a + s * (PASS / 2 + 0.03), clear / 2, 0.03, 0.14, clear, 0.12, TIMBER); f.ledge(a - PASS / 2 - 0.45, a + PASS / 2 + 0.45, clear - 0.09, clear + 0.01, 0.13, TIMBER); };

  wings(court).forEach((g, q) => {
    const { L } = g, f = frame(g.x, g.y, g.h), O = L + 2 * T, cos = Math.cos(g.h), sin = Math.sin(g.h), at = (a: number, d: number) => [g.x + cos * a + sin * d, g.y + sin * a - cos * d], back = (() => { const [x, y] = at(L + T, T); return frame(x, y, g.h + Math.PI); })(), flip = (a: number) => L + T - a, S = q * 7 + 3, on = (i: number) => rnd(i, S) < 0.5;
    // ---- towards the court
    for (const [a0, a1] of solids(g)) if (a1 - a0 > 0.05) { bricks(f, a0, a1, 0, ground, BRICK, S); f.ledge(a0, a1, sill, sill + 0.13, 0.05, STONE); }
    bricks(f, 0, L, ground, H, BRICK, S + 1); course(f, 0, L, ground);
    f.box(L / 2, sill / 2, ledge / 2, L, sill, ledge, STONE); { const n = Math.round(L / 0.5); for (let i = 0; i < n; i++) f.box((L * (i + 0.5)) / n, sill + 0.006, ledge / 2 - 0.05, L / n - 0.03, 0.012, ledge - 0.22, FLOOR, 1.02 + 0.08 * rnd(i, q)); }
    const n = Math.max(3, Math.round((L - 1) / 1.7)) | 1, gap = (L - 1) / n, big = g.hall !== undefined;
    for (let i = 0; i < n; i++) {
      const a = L / 2 + (i - (n - 1) / 2) * gap; if (!(big && Math.abs(a - L / 2) < 1.75)) { jhya(f, a, 1.86, 0.52, 0.42, on(i)); if (rnd(i, S, 5) < 0.3) flowers(f, a, 1.6, i); }
      for (const s of i === n - 1 ? [-0.5, 0.5] : [-0.5]) { const e = a + s * gap; for (const d of [-0.13, 0.13]) if (e + d > 0.7 && e + d < L - 0.7) strut(f, e + d, H - 0.8, H - pitch * inner - 0.06, inner - 0.12); }
    }
    if (big) sanjhya(f, L / 2, 1.5, 2.3, 2.7);
    if (g.hall !== undefined) {
      // the pillared hall: a cream wall in the shade, squat dark pillars with wide heads, a beam
      const l = g.hall - HALL.wide / 2, r = l + HALL.wide, [bx, by] = at(0, HALL.deep), k = frame(bx, by, g.h); k.q(l, sill, r, clear, 0.004, CREAM, 0.94); door(k, g.hall, PAINT[q % 4], sill); for (const s of [-1.45, 1.45]) jhya(k, g.hall + s, 0.68, 0.46, 0.34, true, 0.18);
      face(f, [[l, sill + 0.004, 0], [r, sill + 0.004, 0], [r, sill + 0.004, -HALL.deep], [l, sill + 0.004, -HALL.deep]], STONE, UP, 0.95); face(f, [[l, clear, 0], [r, clear, 0], [r, clear, -HALL.deep], [l, clear, -HALL.deep]], TIMBER, DOWN);
      for (const [a, s] of [[l, 1], [r, -1]]) face(f, [[a, sill, 0], [a, sill, -HALL.deep], [a, clear, -HALL.deep], [a, clear, 0]], BRICK, [s, 0, 0]);
      f.box(g.hall, clear - 0.05, -0.12, HALL.wide, 0.12, 0.2, TIMBER); f.box(g.hall, clear + 0.03, -0.02, HALL.wide + 0.5, 0.07, 0.22, WOOD);
      for (let i = 0; i <= HALL.bays; i++) { const a = l + (HALL.wide * i) / HALL.bays, e = i === 0 ? a + 0.07 : i === HALL.bays ? a - 0.07 : a; f.box(e, sill + 0.05, -0.12, 0.24, 0.1, 0.24, STONE); f.box(e, 0.55, -0.12, 0.14, 0.72, 0.14, WOOD); f.box(e, 0.5, -0.12, 0.18, 0.12, 0.18, TIMBER); for (const [y, wd] of [[0.9, 0.3], [0.97, 0.52]]) f.box(i === 0 ? l + wd / 2 : i === HALL.bays ? r - wd / 2 : e, y, -0.12, wd, 0.07, 0.16, i % 2 ? WOOD : LATTICE); }
    } else if (q === 0) {
      // the shrine door: gilded, under a half-round of gold, between its two beasts
      const a = L / 2; f.box(a, sill + 0.045, 0.16, 1.3, 0.09, 0.32, STONE, 1.08); f.box(a, 0.63, 0.06, 0.94, 0.84, 0.12, GOLD); f.p(a, 0.62, 0.62, 0.74, GOLD_DARK, 0.132); f.p(a, 0.62, 0.03, 0.74, TIMBER, 0.144); for (const s of [-1, 1]) { f.p(a + s * 0.16, 0.78, 0.2, 0.26, GOLD, 0.146); f.p(a + s * 0.16, 0.45, 0.2, 0.26, GOLD, 0.146); }
      f.ledge(a - 0.66, a + 0.66, 1.04, 1.12, 0.17, GOLD); const fan = (r: number, o: number, c: number, m: number) => { for (let i = 0; i < m; i++) { const t0 = (Math.PI * i) / m, t1 = (Math.PI * (i + 1)) / m; f.g([a + Math.cos(t0) * r, 1.12 + Math.sin(t0) * r, o], [a + Math.cos(t1) * r, 1.12 + Math.sin(t1) * r, o], [a, 1.12, o], [a, 1.12, o], c, i % 2 ? 1 : 1.1); } }; fan(0.5, 0.15, GOLD, 12); fan(0.36, 0.163, GOLD_DARK, 12); fan(0.2, 0.176, GOLD, 8); b.prism(6, 0.12, 0.2, f.wx(a, 0.15), f.Y(1.68), f.wz(a, 0.15), GOLD, { tx: 0.2, tz: 0.2 });
      for (const s of [-1, 1]) { const x = a + s * 0.85; f.box(x, sill + 0.09, 0.4, 0.3, 0.18, 0.3, STONE); f.box(x, sill + 0.28, 0.38, 0.17, 0.22, 0.2, STONE, 1.1); f.box(x, sill + 0.43, 0.45, 0.16, 0.15, 0.17, STONE, 1.18); jhya(f, a + s * 1.95, 0.72, 0.42, 0.3, true, 0.2); }
      for (const s of [-4.2]) door(f, a + s, PAINT[1], sill); jhya(f, a + 3.55, 0.72, 0.42, 0.3, false, 0.2); jhya(f, 1.6, 0.72, 0.42, 0.3, true, 0.2);
    } else for (const s of [-1, 1]) { door(f, L / 2 + s * 2.6, PAINT[s < 0 ? 2 : 3], sill); jhya(f, L / 2 + s * 4.6, 0.72, 0.46, 0.32, s < 0, 0.22); jhya(f, L / 2 + s * 6.5, 0.72, 0.46, 0.32, s > 0, 0.22); }
    if (big) for (const s of [-1, 1]) jhya(f, L / 2 + s * 4.3, 0.72, 0.46, 0.32, on(s + 9), 0.22);
    // ---- the passages
    for (const m of g.pass) {
      mouth(f, m); mouth(back, flip(m)); face(f, [[m - PASS / 2, clear, 0], [m + PASS / 2, clear, 0], [m + PASS / 2, clear, -T], [m - PASS / 2, clear, -T]], TIMBER, DOWN); face(f, [[m - PASS / 2, 0.02, 0], [m + PASS / 2, 0.02, 0], [m + PASS / 2, 0.02, -T], [m - PASS / 2, 0.02, -T]], STONE, UP, 0.92);
      for (const s of [-1, 1]) face(f, [[m + (s * PASS) / 2, 0, 0], [m + (s * PASS) / 2, 0, -T], [m + (s * PASS) / 2, clear, -T], [m + (s * PASS) / 2, clear, 0]], BRICK, [-s, 0, 0]);
    }
    // ---- towards the street
    let at0 = 0; for (const m of [...g.pass.map(flip).sort((a, c2) => a - c2), O + PASS / 2]) { const e = Math.min(O, m - PASS / 2); bricks(back, at0, e, 0, ground, BRICK, S + 2); back.ledge(at0, e, 0, 0.16, 0.06, STONE); back.box((at0 + e) / 2, sill / 2, 0.125, e - at0, sill, 0.25, STONE, 0.94); at0 = m + PASS / 2; }
    bricks(back, 0, O, ground, H, BRICK, S + 3); course(back, 0, O, ground);
    const k = Math.round((O - 1) / 1.8) | 1, bg = (O - 1) / k, mid = q === 2 ? 1.8 : -1;
    for (let i = 0; i < k; i++) { const a = O / 2 + (i - (k - 1) / 2) * bg; if (Math.abs(a - O / 2) > mid) { jhya(back, a, 1.86, 0.52, 0.42, on(i + 20)); if (rnd(i, S, 6) < 0.3) flowers(back, a, 1.6, i); } if (i) for (const d of [-0.13, 0.13]) strut(back, a - bg / 2 + d, H - 0.8, H - pitch * outer - 0.06, outer - 0.12); }
    if (q === 2) {
      // the front: shops behind timber posts either side of the way in, their goods set out on the step, the great window over it
      sanjhya(back, O / 2, 1.5, 2.3, 2.7);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a = O / 2 + s * (2.75 + i * 2.35), hw = 0.92, c = PAINT[(i + (s > 0 ? 2 : 0)) % 4]; back.p(a, 0.58, hw * 2 + 0.12, 0.88, TIMBER, 0.02); back.p(a, 0.6, hw * 2, 0.76, HOLLOW, 0.032); back.p(a, 0.72, hw * 2 - 0.1, 0.4, LIT, 0.04, lit);
        for (const e of [-1, 1]) back.p(a + e * (hw - 0.17), 0.6, 0.3, 0.76, c, 0.05); for (const x of [-hw, -0.02, hw]) back.box(a + x, 0.6, 0.07, 0.1, 0.84, 0.1, WOOD); winged(back, a, 1.04, hw + 0.05, 0.14, 1);
        for (let r = 0; r < 2; r++) for (let j = 0; j < 5; j++) back.p(a - 0.44 + j * 0.22, 0.52 + r * 0.24, 0.15, 0.13 + 0.05 * rnd(j, r, i), [0xc9962e, 0xb5633f, 0xe8dcc0, 0xc0392b, 0x2f8f6b][Math.floor(rnd(j, i, r + S) * 5)], 0.052);
        back.box(a, sill + 0.06, 0.13, 1.5, 0.12, 0.2, WOOD); for (let j = 0; j < 7; j++) back.box(a - 0.6 + j * 0.2, sill + 0.16, 0.13, 0.15, 0.08 + 0.07 * rnd(j, i, 3), 0.16, [0xf0901e, 0xc9962e, 0xc0392b, 0x2f8f6b, 0xe8dcc0][Math.floor(rnd(j, i, s) * 5)]);
      }
    } else for (let i = 0; i < k; i++) { const a = O / 2 + (i - (k - 1) / 2) * bg; if (g.pass.some(m => Math.abs(flip(m) - a) < 1.7)) continue; if (i % 4 === 1) door(back, a, PAINT[(i + q) % 4], sill); else if (i % 2 === 0) jhya(back, a, 0.72, 0.42, 0.3, on(i + 40), 0.2); }
    // ---- the roof: one slope down to the court, one to the street, the ridge between them, mitred at the corners
    const yi = H - pitch * inner, yo = H - pitch * outer; slope(f, inner, L - inner, yi, inner, -T / 2, L + T / 2, top, -T / 2, 0, TILE); slope(back, -outer, O + outer, yo, outer, T / 2, O - T / 2, top, -T / 2, 0, TILE);
    f.box(L / 2, top + 0.05, -T / 2, L + T, 0.13, 0.2, RIDGE); bar(back, [O + outer, yo + 0.07, outer], [O - T / 2, top + 0.05, -T / 2], 0.13, RIDGE); face(back, [[O + outer - 0.02, yo - 0.06, outer - 0.02], [O + outer + 0.2, yo + 0.16, outer + 0.2], [O + outer - 0.12, yo + 0.08, outer - 0.02], [O + outer - 0.02, yo + 0.08, outer - 0.12]], TIMBER, OUTWARD);
  });

  // ---- the pagoda, and the two corner rooms
  for (const [x, y, R] of rises(court)) {
    const tall = R.tiers.length > 1;
    R.tiers.forEach((t, i) => {
      const n = R.tiers[i + 1], k = n ? n.half : 0, zt = n ? n.z0 : R.top, h = t.half, e = t.eave, gilt = tall && !n;
      for (let q = 0; q < 4; q++) {
        const ang = (q * Math.PI) / 2, c = Math.cos(ang), s = Math.sin(ang), g = frame(x - s * h - c * h, y + c * h - s * h, ang), m = frame(x, y, ang), Lw = h * 2; bricks(g, 0, Lw, t.z0 - 0.5, t.z1, BRICK, i + q);
        if (tall) { jhya(g, h, t.z0 + (i ? 0.42 : 0.72), Lw * 0.34, i ? 0.32 : 0.5, true, Lw * 0.14); course(g, 0, Lw, t.z1 - 0.62 + (i ? 0.1 : 0)); }
        else { const o = 0.62; for (const v of [-o, 0, o]) { g.p(h + v, t.z0 + 0.72, 0.5, 0.62, TIMBER, 0.03); g.p(h + v, t.z0 + 0.72, 0.36, 0.48, HOLLOW, 0.042); g.p(h + v, t.z0 + 0.72, 0.36, 0.48, LIT, 0.049, lit); for (const u of [-0.09, 0, 0.09]) g.p(h + v + u, t.z0 + 0.72, 0.024, 0.48, LATTICE, 0.057); } winged(g, h, t.z0 + 1.08, 0.9, 0.2, 1); winged(g, h, t.z0 + 0.36, 0.9, 0.14, -1); }
        slope(m, -e, e, t.lip, e, -k, k, zt, k, h, gilt ? GOLD : TILE); const ns = tall ? 3 - (i > 1 ? 1 : 0) : 3; for (let j = 0; j < ns; j++) strut(g, (Lw * (j + 0.5)) / ns, t.lip - 0.42 + (tall ? 0 : 0.05), t.lip - 0.02 + ((zt - t.lip) * 0.2) / (e - k), e - h - 0.16);
        bar(m, [e, t.lip + 0.07, e], [k, zt + 0.05, k], 0.11, gilt ? GOLD_DARK : RIDGE); bar(m, [e - 0.02, t.lip + 0.04, e - 0.02], [e + 0.13, t.lip + 0.2, e + 0.13], 0.06, GOLD); // (its corners turn up)
      }
    });
    const y0 = G + R.top; if (tall) b.prism(8, 0.3, 0.14, x, y0 + 0.02, y, GOLD).prism(8, 0.34, 0.2, x, y0 + 0.18, y, GOLD, { tx: 0.5, tz: 0.5 }).prism(8, 0.16, 0.26, x, y0 + 0.4, y, GOLD, { tx: 1.5, tz: 1.5 }).prism(8, 0.3, 0.05, x, y0 + 0.55, y, GOLD_DARK).prism(8, 0.13, 0.4, x, y0 + 0.77, y, GOLD, { tx: 0.1, tz: 0.1 }); else b.prism(8, 0.22, 0.16, x, y0 + 0.05, y, GOLD_DARK).prism(8, 0.16, 0.26, x, y0 + 0.24, y, GOLD, { tx: 0.15, tz: 0.15 });
  }

  // ---- the court: a field of brick in a border of stone, and the gilded shrine in the middle of it
  const W = court.x1 - court.x0 + 1, D = court.y1 - court.y0 + 1, f = frame(court.x0, court.y1 + 1, 0), flat = (a0: number, a1: number, d0: number, d1: number, u: number, c: number, t: number) => face(f, [[a0, u, -d0], [a1, u, -d0], [a1, u, -d1], [a0, u, -d1]], c, UP, t);
  flat(0, W, 0, D, 0.008, FLOOR, 0.78);
  for (let d = 0; d < D; d++) for (let a = 0; a < W; a++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const s = i / 4 + 0.01, e = (i + 1) / 4 - 0.01, u = j / 2 + 0.01, v = (j + 1) / 2 - 0.01, t = 0.95 + 0.1 * rnd(a * 4 + i, d * 2 + j); if ((a + d) % 2) flat(a + s, a + e, d + u, d + v, 0.014, FLOOR, t); else flat(a + u, a + v, d + s, d + e, 0.014, FLOOR, t); }
  const B = ledge + 0.35, bw = 0.3; for (const [a0, a1, d0, d1] of [[B, W - B, B, B + bw], [B, W - B, D - B - bw, D - B], [B, B + bw, B + bw, D - B - bw], [W - B - bw, W - B, B + bw, D - B - bw]]) flat(a0, a1, d0, d1, 0.024, STONE, 1);
  const cx = court.x0 + W / 2, cy = court.y0 + D / 2; SHRINE.steps.forEach(([r, h], i) => { const y0 = i ? SHRINE.steps[i - 1][1] : 0; b.box(r * 2, h - y0, r * 2, cx, G + (h + y0) / 2, cy, i ? BRICK : STONE).box(r * 2 + 0.08, 0.05, r * 2 + 0.08, cx, G + h - 0.025, cy, STONE, { tone: 1.12 }); });
  const base = G + SHRINE.steps[1][1], h = SHRINE.half; b.box(h * 1.5, 0.66, h * 1.5, cx, base + 0.36, cy, HOLLOW).box(h * 2.1, 0.08, h * 2.1, cx, base + 0.04, cy, GOLD_DARK).box(h * 2.5, 0.1, h * 2.5, cx, base + 0.76, cy, GOLD).box(h * 2.1, 0.08, h * 2.1, cx, base + 0.85, cy, GOLD_DARK);
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.box(0.15, 0.66, 0.15, cx + u * (h - 0.05), base + 0.38, cy + v * (h - 0.05), GOLD); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.box(u ? 0.1 : h * 1.7, 0.14, v ? 0.1 : h * 1.7, cx + u * (h - 0.05), base + 0.64, cy + v * (h - 0.05), GOLD, { tone: 1.05 });
  b.prism(8, h * 1.9, 0.3, cx, base + 1.03, cy, GOLD, { tx: 1.12, tz: 1.12 }).prism(8, h * 2.13, 0.3, cx, base + 1.33, cy, GOLD, { tx: 0.42, tz: 0.42 }).prism(8, 0.4, 0.08, cx, base + 1.5, cy, GOLD_DARK).prism(8, 0.26, 0.5, cx, base + 1.78, cy, GOLD, { tx: 0.2, tz: 0.2 });
}
