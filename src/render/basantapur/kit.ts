// The parts Basantapur is drawn from, after photographs of the real one: walls of brick and of white lime, carved windows, shutters and blind arches, black balconies, struts,
// red cloth, tiled roofs with straight slopes, and temples of any number of sides and roofs. Everything here is in "drawing units": the size the Kasthamandap of
// render/mandap.ts is drawn at. A block of the map is U of them.
import * as THREE from 'three';
import { Fr } from '../blocks';
import { Build } from '../art/shapes';
import { PAL } from '../art/palette';
import { bar } from '../bazaar';
import { bricks } from '../kathmandu';
import { course, face, jhya, slope, winged } from '../chowk';

export const U = 1.6;
export const BRICK = 0xbb6146, BRICK2 = 0xa9543d, LIME = 0xf1ece0, LIME2 = 0xdcd4c3, TIMBER = 0x38241a, WOOD = 0x5c3b27, CARVED = 0x7d5436, HOLLOW = 0x17110e, TILE = 0xa66b4e, RIDGE = 0x8d5539, METAL = 0x6d7468, GOLD = 0xe6ac3a, GOLD2 = 0xb57f24,
  STONE = 0x9a9182, STONE2 = 0x7f786c, CLOTH = 0xd8322b, HEM = 0xe0a83c, CREAM = 0xeadcc0, BLACK = 0x26211f, PAVER = 0xb8694c, LIT = PAL.windowLit;
export const rnd = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
export type P3 = [number, number, number];
const UP: P3 = [0, 1, 0], DOWN: P3 = [0, -1, 0];

/** One building being drawn: its own mesh, and the panes that are lit at night. */
export interface Ink { b: Build; lit: Build }
/** Where pigeons may sit: a roof's slope, by the frame of its side. */
export interface Perch { f: Fr; e: number; l: number; i: number; t: number; k: number }

/** A frame in the middle of something, looking out of side `q` of `n`: `a` along from the middle, `o` out from the middle. */
export const mid = (k: Ink, x: number, y: number, q: number, n = 4, turn = 0, up = 0) => { const h = (q * Math.PI * 2) / n + turn, c = Math.cos(h), s = Math.sin(h); return new Fr(k.b, k.lit, x, up, y, c, s, -s, c); };
/** The same laid on the wall, its nought at the wall's left end: `half` along and `out` from the middle. */
export const wallAt = (k: Ink, x: number, y: number, q: number, half: number, out: number, n = 4, turn = 0, up = 0) => { const h = (q * Math.PI * 2) / n + turn, c = Math.cos(h), s = Math.sin(h); return new Fr(k.b, k.lit, x - s * out - c * half, up, y + c * out - s * half, c, s, -s, c); };

// ---------------------------------------------------------------- walls
export type Hole = [a0: number, a1: number, high: number];
/** The parts of a wall that are left round its openings. */
const round = (L: number, y0: number, y1: number, holes: Hole[], put: (a0: number, a1: number, y0: number, y1: number) => void) => {
  let at = 0; for (const [a0, a1, h] of holes.slice().sort((p, q) => p[0] - q[0])) { if (y0 >= h) continue; if (a0 - at > 0.02) put(at, a0, y0, y1); if (y1 > h) put(a0, a1, h, y1); at = a1; } if (L - at > 0.02) put(at, L, y0, y1);
};
export const brick = (f: Fr, L: number, y0: number, y1: number, seed: number, holes: Hole[] = [], c = BRICK) => round(L, y0, y1, holes, (a0, a1, u, v) => bricks(f, a0, a1, u, v, c, seed));
export const lime = (f: Fr, L: number, y0: number, y1: number, holes: Hole[] = [], c = LIME) => round(L, y0, y1, holes, (a0, a1, u, v) => f.q(a0, u, a1, v, 0.004, c));
const free = (a: number, w: number, holes: Hole[], y: number) => !holes.some(([p, q, h]) => y < h + 0.2 && a + w / 2 > p - 0.12 && a - w / 2 < q + 0.12);

/** The way through a building at an opening: its sides and its ceiling, `deep` in. */
export function through(f: Fr, [a0, a1, h]: Hole, deep: number, c: number, seed = 1) {
  face(f, [[a0, h, 0], [a1, h, 0], [a1, h, -deep], [a0, h, -deep]], TIMBER, DOWN);
  for (const [a, s] of [[a0, 1], [a1, -1]]) face(f, [[a, 0, 0], [a, 0, -deep], [a, h, -deep], [a, h, 0]], c, [s, 0, 0], 0.94);
  for (let i = 1; i * 0.7 < deep; i++) f.box((a0 + a1) / 2, h - 0.05, -i * 0.7, a1 - a0, 0.1, 0.12, i % 2 ? WOOD : CARVED); void seed;
}

// ---------------------------------------------------------------- windows and doors
/** A tall window with white louvred shutters in a dark frame, as on the palace's white ranges. `open`: folded back, and dark inside. */
export function shutters(f: Fr, a: number, y: number, w: number, h: number, open: boolean, c = LIME, frame = BLACK) {
  f.p(a, y, w + 0.16, h + 0.14, frame, 0.024);
  if (open) {
    f.p(a, y, w, h, HOLLOW, 0.036); f.p(a, y, w - 0.06, h - 0.06, LIT, 0.042, f.lit); f.p(a, y, 0.04, h, frame, 0.05); f.p(a, y + h * 0.12, w, 0.035, frame, 0.054);
    for (const s of [-1, 1]) { const m = a + s * (w * 0.75 + 0.1); f.p(m, y, w * 0.46, h, frame, 0.03); f.p(m, y, w * 0.46 - 0.05, h - 0.05, c, 0.042, f.b); for (let i = 1; i < 7; i++) f.p(m, y - h / 2 + (h * i) / 7, w * 0.36, 0.016, LIME2, 0.05); }
  } else { for (const s of [-1, 1]) { f.p(a + s * w * 0.25, y, w * 0.5 - 0.035, h, c, 0.036); for (let i = 1; i < 8; i++) f.p(a + s * w * 0.25, y - h / 2 + (h * i) / 8, w * 0.38, 0.018, c === LIME ? LIME2 : BLACK, 0.044); } }
  f.ledge(a - w / 2 - 0.12, a + w / 2 + 0.12, y - h / 2 - 0.12, y - h / 2 - 0.06, 0.07, frame);
}
/** A half-round moulding on a plastered wall, with nothing in it: the old ranges have a row of them. */
export function blind(f: Fr, a: number, y0: number, w: number, h: number, c = LIME2) {
  const r = w / 2, y1 = y0 + h - r, n = 8; f.p(a, (y0 + y1) / 2, w * 0.86, y1 - y0, c, 0.008);
  for (let i = 0; i < n; i++) { const t0 = (Math.PI * i) / n, t1 = (Math.PI * (i + 1)) / n, p = (t: number, k: number, o: number): P3 => [a + Math.cos(t) * r * k, y1 + Math.sin(t) * r * k, o]; f.g([a, y1, 0.008], p(t0, 0.86, 0.008), p(t1, 0.86, 0.008), p(t1, 0.86, 0.008), c); f.g(p(t0, 0.9, 0.03), p(t0, 1.08, 0.03), p(t1, 1.08, 0.03), p(t1, 0.9, 0.03), 0xfbf8f0); }
  for (const s of [-1, 1]) f.p(a + s * r * 0.99, (y0 + y1) / 2, r * 0.18, y1 - y0, 0xfbf8f0, 0.03);
}
/** A round-headed opening, dark within, with its glazing and a moulding round it. */
export function arched(f: Fr, a: number, y0: number, w: number, h: number, inside: number, rim: number, bars = true) {
  const r = w / 2, y1 = y0 + h - r, n = 10; f.p(a, (y0 + y1) / 2, w, y1 - y0, inside, 0.02);
  for (let i = 0; i < n; i++) { const t0 = (Math.PI * i) / n, t1 = (Math.PI * (i + 1)) / n, p = (t: number, k: number, o: number): P3 => [a + Math.cos(t) * r * k, y1 + Math.sin(t) * r * k, o]; f.g([a, y1, 0.02], p(t0, 1, 0.02), p(t1, 1, 0.02), p(t1, 1, 0.02), inside); f.g(p(t0, 1, 0.06), p(t0, 1.16, 0.06), p(t1, 1.16, 0.06), p(t1, 1, 0.06), rim); }
  for (const s of [-1, 1]) f.p(a + s * r * 1.08, (y0 + y1) / 2, r * 0.16, y1 - y0, rim, 0.06);
  if (bars) { f.p(a, y1, w, 0.05, rim, 0.034); f.p(a, (y0 + y1 + r) / 2, 0.05, y1 - y0 + r, rim, 0.04); f.p(a, (y0 + y1) / 2 - 0.1, w, 0.035, rim, 0.034); }
}
/** The half-round board over a holy door (torana), carved, or gilded. */
export function torana(f: Fr, a: number, y: number, r: number, o: number, c: number, c2: number) {
  const fan = (k: number, e: number, q: number, m: number) => { for (let i = 0; i < m; i++) { const t0 = (Math.PI * i) / m, t1 = (Math.PI * (i + 1)) / m; f.g([a + Math.cos(t0) * r * k, y + Math.sin(t0) * r * k * 1.12, e], [a + Math.cos(t1) * r * k, y + Math.sin(t1) * r * k * 1.12, e], [a, y, e], [a, y, e], q, i % 2 ? 1 : 1.12); } };
  fan(1, o, c, 9); fan(0.7, o + 0.014, c2, 9); fan(0.34, o + 0.028, c, 6); f.box(a, y + r * 1.16, o, 0.1, 0.16, 0.05, c);
}
/** A pair of doors in a deep carved frame, with wings at its head, a torana over it if it is a god's. */
export function doors(f: Fr, a: number, y0: number, w: number, h: number, leaf: number, holy: 0 | 1 | 2 = 0) {
  const g = holy === 2 ? GOLD : CARVED; f.p(a, y0 + h / 2, w + 0.42, h + 0.06, TIMBER, 0.026); f.p(a, y0 + h / 2, w + 0.2, h, holy === 2 ? GOLD2 : WOOD, 0.04); f.p(a, y0 + h / 2 - 0.02, w, h - 0.06, leaf, 0.054); f.p(a, y0 + h / 2 - 0.02, 0.03, h - 0.06, TIMBER, 0.064);
  for (const s of [-1, 1]) { f.p(a + s * 0.09, y0 + h * 0.5, 0.05, 0.12, GOLD, 0.068); f.box(a + s * (w / 2 + 0.16), y0 + h / 2, 0.05, 0.07, h, 0.09, g); }
  winged(f, a, y0 + h + 0.05, w / 2 + 0.16, 0.3, 1); f.ledge(a - w / 2 - 0.3, a + w / 2 + 0.3, y0 - 0.05, y0 + 0.03, 0.14, STONE); if (holy) torana(f, a, y0 + h + 0.14, w * 0.62, 0.15, holy === 2 ? GOLD : CARVED, holy === 2 ? GOLD2 : WOOD);
}
/** A shop's mouth between timber posts: dark, warm further in, its goods hung and heaped; the shutters folded to either side. */
export function shop(f: Fr, a: number, y0: number, w: number, h: number, seed: number, paint = 0x24758a) {
  f.p(a, y0 + h / 2, w + 0.12, h, TIMBER, 0.02); f.p(a, y0 + h / 2, w, h - 0.1, HOLLOW, 0.032); f.p(a, y0 + h * 0.62, w - 0.1, h * 0.5, LIT, 0.038, f.lit);
  const G = [0xd8304e, 0xf0901e, 0x2a8cc8, 0xe8dcc0, 0x2f8f6b, 0x8a4fb0, 0xe0b23c, 0xc0392b], hung = Math.max(2, Math.round(w / 0.24));
  for (let i = 0; i < hung; i++) { const x = a - w / 2 + ((i + 0.5) * w) / hung, d = 0.22 + 0.24 * rnd(seed, i); f.p(x, y0 + h - 0.12 - d / 2, (w / hung) * 0.76, d, G[Math.floor(rnd(seed, i, 4) * 8)], 0.05); }
  f.box(a, y0 + 0.13, 0.13, w * 0.9, 0.26, 0.24, WOOD); for (let i = 0; i < hung; i++) f.box(a - w * 0.42 + ((i + 0.5) * w * 0.84) / hung, y0 + 0.3, 0.13, (w / hung) * 0.62, 0.1 + 0.1 * rnd(seed, i, 7), 0.18, G[Math.floor(rnd(seed, i, 9) * 8)]);
  for (const s of [-1, 1]) { f.p(a + s * (w / 2 - 0.09), y0 + h / 2, 0.16, h - 0.1, paint, 0.056); f.box(a + s * (w / 2 + 0.05), y0 + h / 2, 0.06, 0.1, h, 0.12, WOOD); }
  f.ledge(a - w / 2 - 0.16, a + w / 2 + 0.16, y0 + h - 0.05, y0 + h + 0.06, 0.13, TIMBER);
}
/** Timber posts before a dark aisle, with carved heads and a beam: the open ground floors. `c`: what the wall behind is. */
export function arcade(f: Fr, a0: number, a1: number, y0: number, h: number, c: number, post = WOOD, gap = 0.95) {
  f.q(a0, y0, a1, y0 + h, 0.012, HOLLOW); f.q(a0 + 0.1, y0 + 0.2, a1 - 0.1, y0 + h - 0.25, 0.02, LIT, 1, f.lit); const n = Math.max(1, Math.round((a1 - a0) / gap)), w = (a1 - a0) / n; void c;
  for (let i = 0; i < n; i++) f.p(a0 + w * (i + 0.5), y0 + h * 0.4, w * 0.5, h * 0.62, i % 2 ? 0x2b2018 : 0x3a2a1e, 0.026);
  for (let i = 0; i <= n; i++) { const a = Math.min(a1 - 0.08, Math.max(a0 + 0.08, a0 + w * i)); f.box(a, y0 + 0.06, 0.1, 0.24, 0.12, 0.22, STONE); f.box(a, y0 + h / 2, 0.1, 0.13, h, 0.13, post); f.box(a, y0 + h * 0.4, 0.1, 0.18, 0.14, 0.18, TIMBER); f.box(a, y0 + h - 0.2, 0.1, 0.5, 0.09, 0.15, CARVED); f.box(a, y0 + h - 0.11, 0.1, 0.72, 0.09, 0.15, WOOD); }
  f.ledge(a0 - 0.05, a1 + 0.05, y0 + h - 0.05, y0 + h + 0.12, 0.2, TIMBER);
}
/** A black balcony along a white wall: brackets under it, a rail of close bars, thin posts up to the eave. */
export function balcony(f: Fr, a0: number, a1: number, y: number, up: number, o = 0.5, c = BLACK, posts = true) {
  f.box((a0 + a1) / 2, y - 0.05, o / 2, a1 - a0, 0.1, o, c); const n = Math.max(1, Math.round((a1 - a0) / 0.95)), w = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) { const a = Math.min(a1 - 0.05, Math.max(a0 + 0.05, a0 + i * w)); bar(f, [a, y - 0.55, 0.02], [a, y - 0.08, o - 0.06], 0.06, c); f.box(a, y + (posts ? up : 0.5) / 2, o - 0.04, 0.06, posts ? up : 0.5, 0.06, c); if (posts) f.box(a, y + up - 0.12, o - 0.04, 0.34, 0.06, 0.06, c); }
  f.box((a0 + a1) / 2, y + 0.46, o - 0.04, a1 - a0, 0.06, 0.08, c); f.box((a0 + a1) / 2, y + 0.08, o - 0.04, a1 - a0, 0.04, 0.05, c); const m = Math.round((a1 - a0) / 0.15); for (let i = 0; i < m; i++) f.p(a0 + ((i + 0.5) * (a1 - a0)) / m, y + 0.27, 0.05, 0.36, c, o - 0.03);
}
/** A stone rail of little pillars along the top of a white building. */
export function balustrade(f: Fr, a0: number, a1: number, y: number, o = 0, c = LIME) {
  f.box((a0 + a1) / 2, y + 0.04, o - 0.1, a1 - a0, 0.08, 0.2, c); f.box((a0 + a1) / 2, y + 0.42, o - 0.1, a1 - a0, 0.08, 0.22, c); const m = Math.round((a1 - a0) / 0.26); for (let i = 0; i < m; i++) f.box(a0 + ((i + 0.5) * (a1 - a0)) / m, y + 0.23, o - 0.1, 0.1, 0.3, 0.1, i % 6 ? c : LIME2);
}

// ---------------------------------------------------------------- roofs
/** Red cloth in pleats under an edge, hemmed in yellow. */
export function cloth(f: Fr, half: number, l: number, out: number, long = 0.24) {
  const n = Math.max(3, Math.round((half * 2) / 0.22)), w = (half * 2) / n;
  for (let k = 0; k < n; k++) { const a = -half + k * w, y1 = l - 0.08, y = y1 - long - 0.02 * Math.sin(k * 1.3), o = out - 0.02, u = k % 2 ? 0 : -0.025, v = k % 2 ? -0.025 : 0; f.g([a, y, o + u], [a + w, y, o + v], [a + w, y1, o - 0.01], [a, y1, o - 0.01], CLOTH, k % 2 ? 0.86 : 1.08); f.g([a, y - 0.03, o + u], [a + w, y - 0.03, o + v], [a + w, y, o + v], [a, y, o + u], HEM, k % 2 ? 0.86 : 1.05); }
}
/** A carved strut leaning from a wall out to the eave. `own`: the wall is not on the frame's nought but this far out. */
export function strut(f: Fr, a: number, y0: number, y1: number, o0: number, o1: number, c = CARVED) { bar(f, [a, y0, o0 + 0.05], [a, y1, o1], 0.085, c); const m = (q: number): P3 => [a, y0 + (y1 - y0) * q, o0 + 0.05 + (o1 - o0 - 0.05) * q]; bar(f, m(0.25), m(0.7), 0.125, WOOD); f.box(a, y0 - 0.02, o0 + 0.05, 0.15, 0.1, 0.12, TIMBER); }
/** The little gilded bell and spike on the top of a temple; or white, on a white foot. */
export function gajur(k: Ink, x: number, y: number, up: number, s: number, white = false) {
  const c = white ? LIME : GOLD, d = white ? LIME2 : GOLD2; k.b.box(0.5 * s, 0.12 * s, 0.5 * s, x, up + 0.04 * s, y, d).prism(10, 0.44 * s, 0.1 * s, x, up + 0.14 * s, y, c).prism(10, 0.34 * s, 0.26 * s, x, up + 0.31 * s, y, c, { tx: 0.62, tz: 0.62 }).prism(8, 0.3 * s, 0.05 * s, x, up + 0.46 * s, y, d).prism(8, 0.18 * s, 0.2 * s, x, up + 0.57 * s, y, c, { tx: 0.6, tz: 0.6 }).prism(6, 0.1 * s, 0.34 * s, x, up + 0.82 * s, y, GOLD, { tx: 0.1, tz: 0.1 });
}
/** A long roof over a range, sloping down on all four sides from one straight ridge; `hx`, `hy` are half the walls' size. Straight slopes, a plain level eave, a heavy ridge. */
export function hip(k: Ink, x: number, y: number, hx: number, hy: number, turn: number, lip: number, eave: number, rise: number, c = TILE, o: { cloth?: boolean; perch?: Perch[]; gable?: boolean; /** What the end walls of a gabled roof are. */ end?: number } = {}) {
  const long = hx >= hy, r = long ? (o.gable ? hx + eave - 0.2 : hx - hy) : o.gable ? hy + eave - 0.2 : hy - hx, top = lip + rise;
  for (let q = 0; q < 4; q++) {
    const f = mid(k, x, y, q, 4, turn), A = (q % 2 ? hy : hx) + eave, O = (q % 2 ? hx : hy) + eave, W = q % 2 ? hx : hy, side = long === !(q % 2);
    if (!o.gable || side) f.q(-(A - eave), lip - 0.02, A - eave, lip + (rise * (eave - 0.02)) / (side ? O : Math.max(0.1, O - r)), O - eave, TIMBER); // (the wall goes up to the boards of the roof)
    if (side) { slope(f, -A, A, lip, O, -r, r, top, 0, W, c); o.perch?.push({ f, e: A, l: lip, i: O, t: top, k: 0 }); } else if (o.gable) { const w = A - eave; f.g([-w, lip - 0.02, O - eave + 0.03], [w, lip - 0.02, O - eave + 0.03], [0, lip + (rise * w) / (w + eave), O - eave + 0.03], [0, lip + (rise * w) / (w + eave), O - eave + 0.03], o.end ?? WOOD); continue; } else slope(f, -A, A, lip, O, 0, 0, top, r, W, c);
    if (o.cloth) cloth(f, A, lip, O); if (!o.gable) bar(f, side ? [A, lip + 0.06, O] : [A, lip + 0.06, O], side ? [r, top + 0.04, 0] : [0, top + 0.04, r], 0.13, RIDGE);
  }
  const g = mid(k, x, y, long ? 0 : 1, 4, turn); if (r > 0.05) g.box(0, top + 0.05, 0, r * 2 + 0.16, 0.14, 0.2, RIDGE);
}

// ---------------------------------------------------------------- temples
export interface Tier { /** Half the roof's breadth at its edge, and the height of that edge. */ e: number; l: number; /** Half the breadth of what stands on it, and the height where that begins. */ i: number; t: number }
export interface Temple {
  x: number; y: number; n?: number; turn?: number; /** Each step, from the lowest: half its breadth, and its top. */ steps: [number, number][]; half: number; tiers: Tier[];
  body: 'brick' | 'posts' | 'carved' | 'none'; face?: number; upper?: 'brick' | 'cream'; tile?: number; cloth?: boolean; top?: 'gold' | 'white'; topSize?: number; struts?: number; from?: number; doorsOn?: number[]; leaf?: number; perch?: Perch[]; stair?: number; gilt?: boolean; ring?: number; /** The room behind the posts; carved arches between the posts; a row of little bells under every eave. */ room?: number; arches?: boolean; bells?: boolean; edge?: number;
}
export function temple(k: Ink, o: Temple) {
  const n = o.n ?? 4, t = Math.tan(Math.PI / n), turn = o.turn ?? 0, base = o.steps.length ? o.steps[o.steps.length - 1][1] : o.from ?? 0, tile = o.tile ?? TILE, seed = Math.round(o.x * 7 + o.y * 13), every = Array.from({ length: n }, (_, q) => q), up = o.struts ?? (n > 4 ? 2 : 4);
  const M = (q: number) => mid(k, o.x, o.y, q, n, turn), W = (q: number, half: number) => wallAt(k, o.x, o.y, q, half * t, half, n, turn);
  const deck = (r: number, y: number, c: number) => { for (const q of every) { const f = M(q); f.g([-r * t, y, r], [r * t, y, r], [0, y, 0], [0, y, 0], c); } };
  // the steps: brick, edged in stone, paved on top
  o.steps.forEach(([r, h], i) => { const y0 = i ? o.steps[i - 1][1] : o.from ?? 0; for (const q of every) { const f = W(q, r); bricks(f, 0, r * 2 * t, y0, h - 0.06, i % 2 ? BRICK2 : BRICK, seed + q + i); f.ledge(0, r * 2 * t, h - 0.07, h, 0.04, STONE, true); } deck(r + 0.03, h, i === o.steps.length - 1 ? PAVER : 0xa8654c); });
  if (o.stair !== undefined && o.steps.length) { // a stair straight up them, between white kerbs
    const f = M(o.stair), [r0] = o.steps[0], [r1] = o.steps[o.steps.length - 1], m = Math.max(4, Math.round(base / 0.16)), run = r0 - r1 + 0.5; for (let i = 0; i < m; i++) f.box(0, ((i + 0.5) * base) / m / 1 - 0.0, r0 + 0.5 - (run * (i + 0.5)) / m, 0.9, base / m + 0.02, run / m + 0.02, STONE, i % 2 ? 0.96 : 1.05);
    for (let i = 0; i < m; i++) f.box(0, (i * base) / m / 2, r0 + 0.5 - (run * (i + 0.5)) / m, 0.88, (i * base) / m, run / m, STONE2); for (const s of [-1, 1]) bar(f, [s * 0.54, 0.1, r0 + 0.5], [s * 0.54, base + 0.12, r1], 0.16, LIME);
  }
  const H = o.half, first = o.tiers[0], roof0 = first.l;
  if (o.body !== 'none') for (const q of every) {
    const L = H * 2 * t, on = !o.doorsOn || o.doorsOn.includes(q), m = M(q);
    if (o.body === 'posts') { // an open aisle round a white room, under a deep carved beam
      const w = H - 0.42, f = W(q, w), l = w * 2 * t; f.q(0, base, l, roof0 + 0.4, 0, o.room ?? CREAM); if (on) doors(f, l / 2, base + 0.03, Math.min(0.62, l * 0.3), 1.15, 0x6b2a20, 1); if (n === 4 && !o.room) for (const s of [-1, 1]) blind(f, l / 2 + s * l * 0.33, base + 0.3, 0.34, 0.8, 0xd9c8a6);
      const c = o.arches ? Math.max(4, Math.round(L / 0.62) + 1) : Math.max(2, Math.round(L / 0.85)); for (let i = 0; i < c; i++) { const a = -H * t + 0.1 + ((L - 0.2) * i) / (c - 1 || 1); m.box(a, base + 0.07, H - 0.08, 0.26, 0.14, 0.26, STONE); m.box(a, (base + roof0) / 2, H - 0.08, 0.13, roof0 - base, 0.13, WOOD); m.box(a, base + 0.6, H - 0.08, 0.18, 0.2, 0.18, TIMBER); m.box(a, roof0 - 0.36, H - 0.08, 0.56, 0.1, 0.16, CARVED); m.box(a, roof0 - 0.26, H - 0.08, 0.78, 0.1, 0.17, WOOD); }
      if (o.arches) for (let i = 0; i + 1 < c; i++) { const W = (L - 0.2) / (c - 1), a = -H * t + 0.1 + W * (i + 0.5); m.p(a, roof0 - 0.34, W, 0.24, CARVED, H - 0.05); torana(m, a, roof0 - 0.5, W * 0.42, H - 0.04, CARVED, WOOD); for (const s of [-1, 1]) m.p(a + s * W * 0.4, roof0 - 0.56, W * 0.14, 0.24, CARVED, H - 0.03); }
      m.box(0, roof0 - 0.12, H - 0.07, L + 0.1, 0.2, 0.22, CARVED); m.box(0, roof0 + 0.03, H - 0.05, L + 0.2, 0.12, 0.3, TIMBER); const d = Math.round(L / 0.16); for (let i = 0; i < d; i++) m.box(-L / 2 + ((i + 0.5) * L) / d, roof0 - 0.05, H + 0.06, 0.07, 0.07, 0.06, WOOD);
    } else {
      const f = W(q, H); bricks(f, 0, L, base, roof0 + 0.5, BRICK, seed + q * 5); course(f, 0, L, roof0 - 0.5); f.ledge(0, L, base, base + 0.1, 0.06, STONE);
      if (o.body === 'carved') { // three doors side by side in one carved front, a panel at each end
        const w = Math.min(0.62, L / 5.4); for (const s of [-1, 0, 1]) doors(f, L / 2 + s * (w + 0.5), base + 0.12, s ? w * 0.8 : w, s ? 1.0 : 1.16, s ? 0x8a3a28 : o.leaf ?? 0x5c3b27, s ? 0 : 1); for (const s of [-1, 1]) if (L / 2 - w * 1.5 - 1 > 0.3) { f.p(L / 2 + s * (L / 2 - 0.3), base + 0.72, 0.34, 0.6, TIMBER, 0.03); f.p(L / 2 + s * (L / 2 - 0.3), base + 0.72, 0.22, 0.46, CARVED, 0.044); f.box(L / 2 + s * (L / 2 - 0.3), base + 0.66, 0.07, 0.12, 0.26, 0.07, STONE); }
      } else if (on) { const w = Math.min(0.56, L * 0.34); doors(f, L / 2, base + 0.08, w, Math.min(1.1, roof0 - base - 0.62), o.leaf ?? 0x5c3b27, o.gilt ? 2 : 1); if (L > 2.2) for (const s of [-1, 1]) jhya(f, L / 2 + s * (L * 0.34), base + 0.72, 0.36, 0.42, rnd(seed, q, s) < 0.6, 0.1); } else jhya(f, L / 2, base + 0.72, Math.min(0.5, L * 0.36), 0.44, true, 0.14);
    }
  }
  if (o.ring) for (const q of every) balcony(W(q, H), 0, H * 2 * t, o.ring, 0, 0.3, WOOD, false);
  // the roofs, and what stands between them
  o.tiers.forEach((r, i) => {
    const next = o.tiers[i + 1], wall = i ? o.tiers[i - 1].i : H;
    for (const q of every) {
      const f = M(q); slope(f, -r.e * t, r.e * t, r.l, r.e, -r.i * t, r.i * t, r.t, r.i, wall, tile); o.perch?.push({ f, e: r.e * t, l: r.l, i: r.i, t: r.t, k: r.e }); if (o.cloth !== false) cloth(f, r.e * t, r.l, r.e, i ? 0.19 : 0.24); if (o.bells) { const c = Math.round((r.e * 2 * t) / 0.24); for (let j = 0; j < c; j++) { const a = -r.e * t + ((j + 0.5) * r.e * 2 * t) / c; f.p(a, r.l - 0.13, 0.012, 0.1, 0x4a4038, r.e - 0.03); f.box(a, r.l - 0.2, r.e - 0.03, 0.055, 0.065, 0.055, j % 2 ? 0xcfc6ae : 0xb8a878); } }
      const edge = o.edge ?? RIDGE; bar(f, [r.e * t, r.l + 0.05, r.e], [r.i * t, r.t + 0.03, r.i], n > 6 ? 0.08 : 0.12, edge); if (n === 4) f.box(r.e * t - 0.02, r.l + 0.09, r.e - 0.02, 0.13, 0.13, 0.13, edge); // (only a small tip at the corner)
      const s = Math.max(1, Math.min(up, Math.round((wall * 2 * t) / 0.7) + 1)), y1 = r.l + ((r.t - r.l) * 0.16 * (r.e - 0.2)) / r.e, low = Math.min(0.85, (r.e - wall) * 0.95); for (let j = 0; j < s; j++) { const a = s === 1 ? 0 : -wall * t + 0.12 + ((wall * 2 * t - 0.24) * j) / (s - 1); strut(f, a * 1.0, r.l - low, y1 - 0.04, wall, r.e - 0.24, j % 2 ? CARVED : 0x8a4a30); }
      if (n === 4) bar(f, [wall * t, r.l - low, wall], [r.e * t - 0.3, y1 - 0.04, r.e - 0.3], 0.11, WOOD);
      if (!next) continue; const w = W(q, r.i), l = r.i * 2 * t, y0 = r.t, h = next.l - r.t; if (o.upper === 'cream') w.q(0, y0 - 0.15, l, next.l + 0.4, 0, CREAM); else bricks(w, 0, l, y0 - 0.15, next.l + 0.4, BRICK, seed + q + i * 11); w.ledge(0, l, y0 + 0.02, y0 + 0.14, 0.07, TIMBER);
      const m = Math.max(1, Math.round(l / 1.1)); for (let j = 0; j < m; j++) { const a = (l * (j + 0.5)) / m, hh = Math.min(0.34, h * 0.42); if (hh > 0.12) { w.p(a, y0 + 0.2 + hh / 2 + 0.05, Math.min(0.42, (l / m) * 0.6) + 0.1, hh + 0.08, TIMBER, 0.02); w.p(a, y0 + 0.2 + hh / 2 + 0.05, Math.min(0.42, (l / m) * 0.6), hh, HOLLOW, 0.032); w.p(a, y0 + 0.2 + hh / 2 + 0.05, Math.min(0.42, (l / m) * 0.6), hh, LIT, 0.038, w.lit); for (const d of [-0.1, 0, 0.1]) w.p(a + d, y0 + 0.25 + hh / 2, 0.025, hh, CARVED, 0.046); } }
    }
  });
  const last = o.tiers[o.tiers.length - 1]; if (o.top !== undefined || o.topSize !== 0) gajur(k, o.x, o.y, last.t, o.topSize ?? 0.9, o.top === 'white'); return k;
}
/** The roofs of a temple by a few numbers: the lowest's half breadth and the height of its edge, how much narrower each is than the one under it, how high each climbs and how high the wall is to the next. */
export const roofs = (count: number, e: number, l: number, by: number, wall: number, o: { pitch?: number; gap?: number } = {}): Tier[] => { const out: Tier[] = []; let E = e, L = l; for (let i = 0; i < count; i++) { const last = i === count - 1, inn = last ? 0.12 : E * wall, t = L + (E - inn) * (o.pitch ?? 0.56); out.push({ e: E, l: L, i: inn, t }); L = t + (o.gap ?? 0.75) * Math.pow(0.86, i); E *= by; } return out; };
export const mesh = (k: Ink, group: THREE.Group, name: string, mat: THREE.Material, glow: THREE.Material) => { const b = new Build(), l = new Build(); b.absorb(k.b, 1 / U, 0, 0, 0); l.absorb(k.lit, 1 / U, 0, 0, 0); const m = b.mesh(mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); if (l.tris) { const g = new THREE.Mesh(l.geometry(), glow); g.name = 'lit'; g.visible = false; group.add(g); } return b.tris; };
export { UP, DOWN, face, bar, course, jhya, slope, winged, bricks };
