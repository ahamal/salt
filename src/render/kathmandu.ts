// How Kathmandu's buildings are dressed: the brick houses of the old town and the painted concrete of the new. Each front is
// laid on the same frame as every other building's (Fr and Run in blocks.ts), a cell a bay and a level a storey, and keeps
// the same rules: nothing low stands more than a quarter of a block out from the solid, and where two colours share a face one
// is at least 0.012 proud of the other.
import type { Fr } from './wall';
import type { Run } from './blocks';
import { PAL } from './art/palette';
import type { Build } from './art/shapes';
import { windowBox } from './art/pots';

export type Text = (f: Fr, t: string, a: number, y: number, o: number, w: number, h: number, bg: number, fg: number, lit: boolean) => void;

export const NEWARI_BRICK = [0xc0674a, 0xb05a40, 0xc9775a, 0xa65440];
const TIMBER = 0x5f3b24, TIMBER_LIGHT = 0x91603a, HOLLOW = 0x1c120c, TILE = 0x7a4a3c, STONE = 0x9e958a;
const LIT = PAL.windowLit;

/** The painted fronts: the wall, and the colour its frames and rails are picked out in. */
export const PAINT: [number, number][] = [[0xe79a8b, 0xf5ead6], [0x7fc4b0, 0xf5ead6], [0x86b6d8, 0xf5f1e6], [0xe9c46a, 0x8a3b2a], [0xc79bd0, 0xf5f1e6], [0xe6dcc6, 0x3d7f86]];
const SIGNS: [number, number][] = [[0xd7263d, 0xfff4d6], [0x0f7c8a, 0xfff4d6], [0xf2b705, 0x23180c], [0x6a2c91, 0xffe9f5], [0x1b7f4c, 0xfff4d6], [0xe8590c, 0xfff4d6]];
const SLAB = 0xbdb6a8, RAW_BRICK = 0xa8644c, SHUTTER = [0x4d7f9e, 0x7d8a8f, 0x5a8f6d, 0xa35b45];

const rnd = (a: number, b: number, c = 0, d = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + d * 19.3) * 43758.5453; return v - Math.floor(v); };
/** A wall of small bricks, kept quiet: one colour, a thin line at each course, and here and there a brick fired paler or darker. */
export function bricks(f: Fr, a0: number, a1: number, y0: number, y1: number, c: number, seed: number) {
  const rows = Math.max(1, Math.round((y1 - y0) * 6)), h = (y1 - y0) / rows, L = 0.34;
  f.q(a0, y0, a1, y1, 0.004, c);
  for (let r = 1; r < rows; r++) f.q(a0, y0 + r * h - 0.009, a1, y0 + r * h + 0.009, 0.008, c, 0.84);
  for (let r = 0; r < rows; r++) for (let a = a0 + (r % 2 ? L / 2 : 0), i = 0; a + L <= a1; a += L, i++) { const v = rnd(seed % 997, r, i); if (v < 0.2) f.q(a, y0 + r * h + 0.012, a + L - 0.02, y0 + (r + 1) * h - 0.012, 0.012, c, v < 0.1 ? 0.86 : 1.12); }
}
/** Limewash and paint over the brick of the upper storeys, on some of the old town's houses; and the paint on its doors. */
const LIME = [0xf0dfba, 0xe3a94f, 0xe8b29c, 0x9cc4b2, 0xf0dfba], DOORS = [TIMBER, 0x2b7288, 0x3f7a52, 0xa3342b, 0xd08a2a];
/** What the upper storeys of an old house are: its own brick, or a coat of paint. (The palaces round a court keep their brick.) */
export const newariWall = (rec: { tint: number; seed: number; roof: string }) => (rec.roof !== 'ring' && rec.seed % 5 < 2 ? LIME[(rec.seed >> 2) % 5] : NEWARI_BRICK[rec.tint % 4]);

/** A carved window: a dark hollow behind a lattice, in a heavy timber frame whose head and sill run out past it on both sides like wings. */
export function lattice(f: Fr, a: number, y: number, wd: number, ht: number, on: boolean, wing = 0.14) {
  f.p(a, y, wd + 0.14, ht + 0.12, TIMBER, 0.026); f.p(a, y, wd, ht, HOLLOW, 0.04);
  if (on) f.p(a, y, wd, ht, LIT, 0.046, f.lit);
  const nx = Math.max(2, Math.round(wd / 0.13)), ny = Math.max(2, Math.round(ht / 0.15));
  for (let i = 1; i < nx; i++) f.p(a - wd / 2 + (wd * i) / nx, y, 0.025, ht, TIMBER_LIGHT, 0.054);
  for (let i = 1; i < ny; i++) f.p(a, y - ht / 2 + (ht * i) / ny, wd, 0.025, TIMBER_LIGHT, 0.06);
  f.ledge(a - wd / 2 - wing, a + wd / 2 + wing, y + ht / 2 + 0.03, y + ht / 2 + 0.1, 0.09, TIMBER);
  f.ledge(a - wd / 2 - wing * 0.8, a + wd / 2 + wing * 0.8, y - ht / 2 - 0.09, y - ht / 2 - 0.03, 0.08, TIMBER);
}
/** The great window of the main room: three lattices side by side, standing out from the wall on a sill, under a little tiled roof of its own. */
function bayWindow(f: Fr, a: number, k: number, wd: number, on: boolean) {
  const y0 = k + 0.2, y1 = k + 0.76, o = 0.18, n = 3, w = wd / n;
  f.ledge(a - wd / 2 - 0.12, a + wd / 2 + 0.12, y0 - 0.09, y0, 0.22, TIMBER_LIGHT);
  f.ledge(a - wd / 2, a + wd / 2, y0, y1, o, TIMBER);
  for (let i = 0; i < n; i++) {
    const x = a - wd / 2 + w * (i + 0.5);
    f.p(x, (y0 + y1) / 2, w - 0.12, 0.42, HOLLOW, o + 0.014); if (on) f.p(x, (y0 + y1) / 2, w - 0.12, 0.42, LIT, o + 0.02, f.lit);
    for (let q = 1; q < 4; q++) f.p(x - (w - 0.12) / 2 + ((w - 0.12) * q) / 4, (y0 + y1) / 2, 0.025, 0.42, TIMBER_LIGHT, o + 0.028);
    for (let q = 1; q < 3; q++) f.p(x, (y0 + y1) / 2 - 0.21 + 0.14 * q, w - 0.12, 0.025, TIMBER_LIGHT, o + 0.034);
  }
  // its roof: a short slope of tiles
  const b0 = a - wd / 2 - 0.14, b1 = a + wd / 2 + 0.14, t0 = y1 + 0.13, t1 = y1 + 0.01, q = 0.25;
  f.g([b0, t0, 0.02], [b0, t1, q], [b1, t1, q], [b1, t0, 0.02], TILE); f.q(b0, t1 - 0.04, b1, t1, q, TILE, 0.7);
  f.g([b1, t1 - 0.04, 0.02], [b1, t0, 0.02], [b1, t1, q], [b1, t1 - 0.04, q], TILE, 0.7); f.g([b0, t1 - 0.04, 0.02], [b0, t1 - 0.04, q], [b0, t1, q], [b0, t0, 0.02], TILE, 0.7);
}

/** A brick house of the old town. */
export function newari(f: Fr, r: Run, text: Text) {
  const rec = r.rec, n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, front = r.front && street, wall = NEWARI_BRICK[rec.tint % 4], seed = r.x * 31 + r.y + r.d * 7;
  const upper = r.inside ? wall : newariWall(rec), y0 = upper === wall ? H : r.k0 === 0 ? Math.min(1, H) : 0;
  if (y0 > 0) bricks(f, 0, n, 0, y0, wall, seed);
  if (y0 < H) f.q(0, y0, n, H, 0.004, upper);
  if (r.inside) return; // (the sides of the low passage)
  const lights = (i: number, k: number) => rnd(r.x + i, r.y - i, k, r.d) < 0.4, open = (i: number, k = 0) => i >= 0 && i < n && (r.cover ? r.cover[i] < k + 0.12 && !(r.ridge && k >= H) : !r.blank[i]);
  /** Whether the storey `k` of this wall may have openings: the bottom of a wall that rises over a lower roof stands behind that roof's slope. */
  const clear = (k: number) => r.k0 === 0 || k > 0 || H === 1 && n === 1;
  // a carved timber course at each floor, with a row of beam ends under it
  for (let k = 1; k < H; k++) {
    f.ledge(0, n, k - 0.05, k + 0.03, 0.06, TIMBER, street);
    if (street) for (let a = 0.12; a < n; a += 0.25) f.p(a, k - 0.08, 0.09, 0.05, TIMBER_LIGHT, 0.045);
  }
  if (street) f.ledge(0, n, 0, 0.14, 0.05, STONE, true);
  // ---- the ground floor
  const signs = rec.signs, taken = new Set<number>(), leaf = DOORS[(rec.seed >> 1) % 5];
  if (front && n >= 4) {
    // an open shop behind timber posts, its goods set out on the step; and beside it the low carved door of the house
    const left = rec.seed % 2 === 0, s0 = left ? 1.35 : 0.3, s1 = left ? n - 0.3 : n - 1.35, da = left ? 0.72 : n - 0.72;
    let ok = open(Math.floor(da)); for (let i = Math.floor(s0); i < s1; i++) if (!open(i)) ok = false;
    if (ok && rec.roof !== 'ring') {
      f.q(s0, 0.14, s1, 0.8, 0.024, HOLLOW); f.q(s0 + 0.1, 0.3, s1 - 0.1, 0.78, 0.03, LIT, 1, f.lit);
      const np = Math.max(2, Math.round((s1 - s0) / 0.95));
      for (let i = 0; i <= np; i++) { const a = s0 + ((s1 - s0) * i) / np; f.box(a, 0.47, 0.05, 0.1, 0.66, 0.1, TIMBER_LIGHT); f.box(a, 0.75, 0.06, 0.26, 0.09, 0.12, TIMBER); }
      f.ledge(s0 - 0.1, s1 + 0.1, 0.8, 0.88, 0.12, TIMBER);
      const GOODS = rec.name.includes('Brass') ? [0xc99a2e, 0xd9b34a, 0xa8781f] : rec.name.includes('Pot') ? [0xb5633f, 0x9c4d37, 0xc77a52] : [0xe0a02f, 0xc0392b, 0x2f7d5b, 0xe8dcc0, 0x7a3f8f];
      f.box((s0 + s1) / 2, 0.16, 0.12, s1 - s0 - 0.1, 0.06, 0.22, TIMBER_LIGHT);
      for (let a = s0 + 0.24, i = 0; a < s1 - 0.15; a += 0.2, i++) f.box(a, 0.245, 0.12, 0.14, 0.08 + 0.06 * rnd(i, seed), 0.16, GOODS[Math.floor(rnd(i, seed, 2) * GOODS.length)]);
      for (let i = Math.floor(s0); i < Math.ceil(s1); i++) taken.add(i);
      door(f, da, leaf); taken.add(Math.floor(da));
      if (signs[0]) { f.ledge((s0 + s1) / 2 - 1.05, (s0 + s1) / 2 + 1.05, 1.02, 1.32, 0.1, TIMBER); text(f, signs[0], (s0 + s1) / 2, 1.17, 0.112, 1.96, 0.24, 0x7a1f1f, 0xf3d27a, false); }
    }
  }
  if (street && !taken.size && n >= 3) { const i = Math.floor(rnd(r.x, r.y, r.d, 5) * n); if (open(i)) { door(f, i + 0.5, leaf); taken.add(i); } }
  if (street) for (let i = 0; i < n; i++) if (open(i) && !taken.has(i) && (i + rec.seed) % 2) lattice(f, i + 0.5, 0.52, 0.3, 0.3, lights(i, 0), 0.1);
  // ---- upstairs: small windows on the first floor, and above it the great one in the middle of the front
  for (let k = r.k0 === 0 ? 1 : 0; k < H; k++) {
    if (!clear(k)) continue;
    const great = front && k === 2 && n >= 4 && open(Math.floor(n / 2), k), gw = Math.min(2.4, n - 1.8);
    if (great) bayWindow(f, n / 2, k, gw, lights(9, k));
    for (let i = 0; i < n; i++) {
      if (!open(i, k)) continue;
      const a = i + 0.5;
      if (great && Math.abs(a - n / 2) < gw / 2 + 0.36) continue;
      if (signs[0] && taken.size > 2 && k === 1 && front) { lattice(f, a, k + 0.6, 0.3, 0.26, lights(i, k), 0.1); continue; }
      if (!front && (i + k) % 2 && n > 2) continue; // (fewer windows at the sides and the back)
      lattice(f, a, k + 0.5, 0.36, 0.4, lights(i, k));
      if (front && rnd(r.x + i, r.y, k, 9) < 0.3) windowBox(f.b, f.wx(a, 0.13), f.Y(k + 0.275), f.wz(a, 0.13), 0.4, Math.atan2(-f.uz, f.ux), rec.seed + i);  // (a box of flowers)
    }
  }
  // ---- the eaves
  if (!r.top) return;
  const eave = rec.roof === 'ring' || (rec.roof === 'x' ? r.d % 2 === 0 : rec.roof === 'y' ? r.d % 2 === 1 : false);
  if (r.ridge) {
    // a gable whose point is where the roof's own ridge meets this wall
    const [ra, top] = r.ridge; f.g([0, H, 0], [n, H, 0], [ra, top, 0], [ra, top, 0], upper, 0.96);
    if (n > 2 && top - H > 0.7 && open(Math.floor(ra), H)) lattice(f, ra, H + 0.34, 0.28, 0.26, false, 0.07);
    f.line(0, H, ra, top, 0.12, 0.05, TIMBER); f.line(ra, top, n, H, 0.12, 0.05, TIMBER); return;
  }
  if (rec.roof === 'flat') { f.ledge(0, n, H - 0.14, H, 0.09, TIMBER, true); f.ledge(0, n, H - 0.2, H - 0.14, 0.05, TIMBER_LIGHT, true); return; }
  if (eave) {
    // deep eaves, well over head height: the tiles carry on out past the wall, on struts that lean out from it
    const o = 0.5, y0 = H - 0.25;
    const at = (a: number, y: number, q: number) => [f.wx(a, q), f.Y(y), f.wz(a, q)]; tiles(f.b, [at(0, y0, o), at(n, y0, o), at(n, H, 0), at(0, H, 0)], TILES[rec.tint % 4]); f.q(0, y0 - 0.05, n, y0, o, TIMBER);
    f.g([n, y0 - 0.05, 0], [n, H, 0], [n, y0, o], [n, y0 - 0.05, o], TIMBER); f.g([0, y0 - 0.05, 0], [0, y0 - 0.05, o], [0, y0, o], [0, H, 0], TIMBER);
    for (let a = 0.5; a < n; a += 1) f.g([a - 0.045, H - 0.62, 0.03], [a + 0.045, H - 0.62, 0.03], [a + 0.045, y0 - 0.02, o - 0.06], [a - 0.045, y0 - 0.02, o - 0.06], TIMBER_LIGHT);
  } else {
    // a gable: brick up to the ridge, and a board along each slope
    const p = Math.min(0.5, 1.5 / (n / 2)), top = H + p * (n / 2);
    f.g([0, H, 0.012], [n, H, 0.012], [n / 2, top, 0.012], [n / 2, top, 0.012], upper, 0.96);
    if (n > 3) lattice(f, n / 2, H + 0.36, 0.3, 0.3, false, 0.08);
    for (const s of [0, n]) f.line(s, H, n / 2, top, 0.12, 0.04, TIMBER);
  }
}
/** A low double door, its frame carved and its head wide, over a stone step. */
function door(f: Fr, a: number, leaf: number) {
  f.p(a, 0.35, 0.6, 0.7, TIMBER_LIGHT, 0.03); f.p(a, 0.31, 0.42, 0.62, leaf, 0.044); f.p(a, 0.31, 0.02, 0.62, HOLLOW, 0.056);
  for (const s of [-1, 1]) f.p(a + s * 0.05, 0.32, 0.03, 0.05, PAL.brass, 0.06);
  f.ledge(a - 0.44, a + 0.44, 0.68, 0.77, 0.1, TIMBER); f.box(a, 0.03, 0.11, 0.7, 0.06, 0.22, STONE);
}

/** A painted concrete building of the new town. Its front is its best side: the sides and back are the frame with bare brick between. */
export function concrete(f: Fr, r: Run, text: Text) {
  const rec = r.rec, n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, front = r.front && !r.inside, [paint, trim] = PAINT[rec.tint % PAINT.length], signs = rec.signs;
  const lights = (i: number, k: number) => rnd(r.x + i, r.y - i, k, r.d) < 0.5, open = (i: number) => i >= 0 && i < n && !r.blank[i];
  if (front) f.q(0, street ? 0.98 : 0, n, H, 0, paint); else bricks(f, 0, n, 0, H, RAW_BRICK, r.x * 31 + r.y);
  const bays = Math.max(1, Math.round(n / 2)), bw = n / bays;
  for (let k = 1; k <= H; k++) f.ledge(0, n, k - 0.1, k, front ? 0.06 : 0.04, front ? trim : SLAB, true);
  if (!front) {
    for (let i = 0; i <= bays; i++) { const a = Math.max(0.09, Math.min(n - 0.09, i * bw)); f.ledge(a - 0.09, a + 0.09, 0, H, 0.03, SLAB); }
    for (let k = 0; k < H; k++) for (let i = 0; i < bays; i++) {
      const a = (i + 0.5) * bw; if (!open(Math.floor(a)) || rnd(i, k, r.x, r.d) < 0.35) continue;
      if (street && k === 0) { if (i === Math.floor(bays / 2)) f.door(a, 0x4d6f7e, SLAB, { fan: false }); else f.win(a, 0.58, 0.42, 0.36, SLAB, lights(i, k)); } else f.win(a, k + 0.46, 0.46, 0.46, SLAB, lights(i, k));
    }
    return;
  }
  // ---- the street: a shop to a bay, some with the shutter half down, each under its own board
  if (street) {
    f.q(0, 0, n, 0.98, 0, 0xa79f90);
    for (let i = 0; i < bays; i++) {
      const a0 = i * bw + 0.12, a1 = (i + 1) * bw - 0.12, a = (a0 + a1) / 2, h = rnd(r.x + i * 3, r.y, 7), sc = SHUTTER[Math.floor(h * 97) % 4];
      let ok = true; for (let q = Math.floor(a0); q < a1; q++) if (!open(q)) ok = false;
      if (!ok) continue;
      f.q(a0, 0, a1, 0.8, 0.02, 0x241f1d);
      if (h < 0.25) { f.q(a0, 0, a1, 0.8, 0.034, sc); for (let y = 0.08; y < 0.78; y += 0.09) f.q(a0, y, a1, y + 0.02, 0.046, sc, 0.72); }
      else {
        // open: shelves of goods inside, a lit ceiling, the shutter rolled up over it
        for (const y of [0.16, 0.36]) for (let x = a0 + 0.12, j = 0; x < a1 - 0.1; x += 0.17, j++) f.p(x, y + 0.06, 0.13, 0.13, [0xe0a02f, 0xc0392b, 0x2f8f6b, 0xe8dcc0, 0x3b78b5, 0xd76b98][Math.floor(rnd(j, i + r.x, y * 10) * 6)], 0.034);
        f.q(a0, 0.62, a1, 0.7, 0.034, 0xffe9b8); f.q(a0, 0.12, a1, 0.7, 0.04, LIT, 1, f.lit);
        f.ledge(a0, a1, 0.72, 0.8, 0.07, sc);
      }
      f.box(a, 0.025, 0.1, a1 - a0, 0.05, 0.2, STONE);
      const name = signs[1 + ((i + (rec.seed % 2)) % Math.max(1, signs.length - 1))];
      const [bg, fg] = SIGNS[(rec.tint * 2 + i * 3 + 1) % SIGNS.length];
      if (i !== 0 || bays === 1 || signs.length > 1) { f.ledge(a0 - 0.02, a1 + 0.02, 0.84, 1.14, 0.12, bg); if (name) text(f, name, a, 0.99, 0.132, a1 - a0, 0.27, bg, fg, true); }
    }
  }
  // ---- upstairs: a balcony along every other floor, wide windows on the rest
  const first = r.k0 === 0 ? 1 : 0;
  for (let k = first; k < H; k++) {
    const big = k === first && r.sign && !!signs[0];
    if (big) { const wd = Math.min(n - 0.5, 4.2), [bg, fg] = SIGNS[(rec.tint * 2 + 2) % SIGNS.length]; f.ledge(n / 2 - wd / 2 - 0.06, n / 2 + wd / 2 + 0.06, k + 0.24, k + 0.84, 0.16, 0x23262a); text(f, signs[0], n / 2, k + 0.54, 0.172, wd, 0.5, bg, fg, true); continue; }
    for (let i = 0; i < bays; i++) {
      const a = (i + 0.5) * bw;
      if ((k + rec.seed) % 2) { f.p(a - 0.42, k + 0.38, 0.4, 0.7, trim, 0.022); f.p(a - 0.42, k + 0.36, 0.3, 0.64, 0x5a3a2a, 0.034); f.win(a + 0.3, k + 0.48, 0.5, 0.4, trim, lights(i, k), true, false); }
      else f.win(a, k + 0.48, 1.1, 0.5, trim, lights(i, k));
    }
    if ((k + rec.seed) % 2) {
      // the balcony: a slab and a rail of thin bars in the trim's colour
      f.ledge(0.15, n - 0.15, k - 0.1, k + 0.02, 0.25, trim); f.box(n / 2, k + 0.4, 0.235, n - 0.3, 0.035, 0.03, rec.tint % 2 ? 0x2f6f73 : 0x8a3b2a);
      for (let a = 0.17; a < n - 0.14; a += (n - 0.34) / Math.round((n - 0.34) / 0.2)) f.box(a, k + 0.21, 0.235, 0.02, 0.38, 0.02, rec.tint % 2 ? 0x2f6f73 : 0x8a3b2a);
      // washing hung over it, here and there
      for (let i = 0; i < n - 1; i++) if (rnd(i, k, r.x, 3) < 0.3) f.p(i + 0.6, k + 0.27, 0.34, 0.3, [0xe8dcc0, 0xc0392b, 0x3b78b5, 0xe0a02f, 0x7a3f8f][Math.floor(rnd(i, k, 4) * 5)], 0.262);
    }
  }
  // a sign standing out over the street from the corner of the first floor up, read by whoever is coming along it
  if (r.sign && H >= 3) { const [bg, fg] = SIGNS[(rec.tint * 2 + 4) % SIGNS.length], a = rec.seed % 2 ? 0.3 : n - 0.3; f.box(a, 2.32, 0.4, 0.1, 1.0, 0.56, bg); f.box(a, 2.32, 0.4, 0.112, 0.86, 0.42, fg); f.box(a, 2.32, 0.4, 0.124, 0.7, 0.28, bg); f.box(a, 2.86, 0.4, 0.14, 0.08, 0.6, 0x23262a); }
}

/** The tiles of the old town's roofs, each house's its own: weathered browns, darker than the brick, so that a roof is told from a wall and from the ground. */
export const TILES = [0xa85f45, 0x94523f, 0xb56f4c, 0x8a5c4a];
/**
 * Tiles laid on one slope: the slope's four corners as [x, height, z], the low edge first (from its left end as seen from below
 * it) and then the high edge from the right. Courses of tiles, each one's lower edge lying over the course below it, every other course set
 * half a tile over; as many as fit, so that a tile is one size on every roof.
 */
export function tiles(b: Build, p: number[][], c: number) {
  const [p0, p1, p2, p3] = p, mix = (a: number[], d: number[], t: number) => a.map((v, i) => v + (d[i] - v) * t), far = (a: number[], d: number[]) => Math.hypot(d[0] - a[0], d[2] - a[2]);
  const m = mix(p0, p1, 0.5), rows = Math.max(2, Math.round(far(m, mix(p3, p2, 0.5)) * 3.6)), cols = Math.max(2, Math.round((far(p0, p1) + far(p3, p2)) * 1.25)), k0 = Math.round(p0[0] * 13 + p0[2] * 7);
  const at = (s: number, t: number, o: number) => { const q = mix(mix(p0, p1, s), mix(p3, p2, s), t); q[1] += o; return q; };
  const quad = (a: number[], d: number[], e: number[], f: number[], t: number) => b.quad(a[0], a[1], a[2], d[0], d[1], d[2], e[0], e[1], e[2], f[0], f[1], f[2], c, t);
  quad(at(0, 0, 0.012), at(1, 0, 0.012), at(1, 1, 0.012), at(0, 1, 0.012), 0.74);
  for (let r = 0; r < rows; r++) {
    const t0 = r / rows, t1 = (r + 1) / rows;
    quad(at(0, t0, 0.013), at(1, t0, 0.013), at(1, t0, 0.05), at(0, t0, 0.05), 0.6);   // the shadow under the course's edge
    for (let i = r % 2 ? -0.5 : 0; i < cols; i++) {
      const s0 = Math.max(0, i / cols), s1 = Math.min(1, (i + 1) / cols), g = 0.018 / cols, v = rnd(k0, r, i);
      quad(at(s0 + (s0 ? g : 0), t0, 0.05), at(s1 - (s1 < 1 ? g : 0), t0, 0.05), at(s1 - (s1 < 1 ? g : 0), t1, 0.022), at(s0 + (s0 ? g : 0), t1, 0.022), 0.95 + 0.1 * v + (v > 0.93 ? 0.1 : 0));
    }
  }
}
/** The tiled roof of a house (or of the ring round a court), laid over the slopes the simulation has there. */
export function tiledRoof(b: Build, roof: string, x0: number, z0: number, x1: number, z1: number, y: number, c: number) {
  const RIDGE = 0xa8674e;
  if (roof === 'ring') {
    // four slopes out to the street, a level walk along the top, four slopes in to the court (three blocks deep: a slope, a flat and a slope)
    const box = (i: number) => [[x0 + i, z0 + i], [x1 - i, z0 + i], [x1 - i, z1 - i], [x0 + i, z1 - i]];
    const band = (i: number, j: number, hi: number, hj: number) => { const A = box(i), Z = box(j); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4, lo = [[A[r][0], y + hi, A[r][1]], [A[q][0], y + hi, A[q][1]], [Z[q][0], y + hj, Z[q][1]], [Z[r][0], y + hj, Z[r][1]]]; tiles(b, lo, c); } };
    band(0, 1, 0, 0.5); band(1, 2, 0.5, 0.5); band(2, 3, 0.5, 0);
    // (at the court's four corners the ground's own slope is a curved one, and rises a little over the two flat slopes that meet there: it is followed)
    for (const [cx, cz, sx, sz] of [[x0 + 3, z0 + 3, -1, -1], [x1 - 3, z0 + 3, 1, -1], [x1 - 3, z1 - 3, 1, 1], [x0 + 3, z1 - 3, -1, 1]]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const at = (u: number, v: number) => [cx + sx * u, y + 0.5 * (u + v - u * v) + 0.034, cz + sz * v], q = [at(i / 4, j / 4), at(i / 4, (j + 1) / 4), at((i + 1) / 4, (j + 1) / 4), at((i + 1) / 4, j / 4)];
      if (sx * sz < 0) q.reverse();
      b.quad(q[0][0], q[0][1], q[0][2], q[1][0], q[1][1], q[1][2], q[2][0], q[2][1], q[2][2], q[3][0], q[3][1], q[3][2], c);
    }
    return;
  }
  const alongX = roof === 'x', span = alongX ? z1 - z0 : x1 - x0, len = alongX ? x1 - x0 : z1 - z0, p = Math.min(0.5, 1.5 / (span / 2)), half = Math.floor(span / 2), rise = Math.round(p * half * 32) / 32;
  if (alongX) { tiles(b, [[x0, y, z1], [x1, y, z1], [x1, y + rise, z1 - half], [x0, y + rise, z1 - half]], c); tiles(b, [[x1, y, z0], [x0, y, z0], [x0, y + rise, z0 + half], [x1, y + rise, z0 + half]], c); }
  else { tiles(b, [[x1, y, z1], [x1, y, z0], [x1 - half, y + rise, z0], [x1 - half, y + rise, z1]], c); tiles(b, [[x0, y, z0], [x0, y, z1], [x0 + half, y + rise, z1], [x0 + half, y + rise, z0]], c); }
  // the ridge: a row of cap tiles
  const w = span - 2 * half + 0.22, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  b.box(alongX ? len : w, 0.09, alongX ? w : len, mx, y + rise + 0.02, mz, RIDGE);
}
