// The houses of an old hill bazaar, as in Bandipur: narrow fronts shoulder to shoulder, each in a coat of its own (brick, ochre, cream,
// pink, red), three or four storeys under deep slate eaves on struts. Most have the ground floor set back behind posts on a stone step,
// with the shops in it, and over that either a balcony, in one of four styles of rail, or a sloping canopy; some come straight down to
// the street. The windows are tall and have dark shutters folded back. Laid on the same frame as every other front (Fr and Run in blocks.ts): a bay to a block, a storey to
// a level. What of it is solid (the step, the posts, the balcony and its rail) is put up by map/houses.ts from the same measures.
import type { Fr } from './wall';
import type { Run } from './blocks';
import { PAL } from './art/palette';
import { VERANDA as V, STEP_UP as F, UNDER, BALCONY as B, RAIL, PORCH, CANOPY, verandaPosts } from '../map/houses';
import { potted, lowPlant, climbing, LEAVES, BOUGAINVILLEA } from './art/pots';
import { bricks, lattice, tiles, type Text } from './kathmandu';

/** A house's coat: its wall (brick or plaster), what its windows, corners and floors are picked out in, its woodwork. `arch`: round-headed windows. `carved`: old carved timber in place of shutters. `pillar`: stout painted pillars in place of timber posts. */
interface Coat { wall: number; brick?: boolean; trim: number; band: number; wood: number; arch?: boolean; carved?: boolean; pillar?: number }
const DARK = 0x231f1d, UMBER = 0x5f3b24, IVORY = 0xf0e6cf, ROSSO = 0xb5472e;
export const COATS: Coat[] = [
  { wall: 0xc4694a, brick: true, trim: IVORY, band: IVORY, wood: 0x2c6e80, pillar: 0x2c6e80 },
  { wall: 0xf3e6c6, trim: 0xd9743f, band: 0xd9743f, wood: 0x3f7a52 },
  { wall: 0xa9553d, brick: true, trim: UMBER, band: UMBER, wood: UMBER, carved: true },
  { wall: 0xe5ab4a, trim: IVORY, band: IVORY, wood: 0x7a3426, pillar: ROSSO },
  { wall: 0xeab5a4, trim: 0xfbf4e6, band: 0xfbf4e6, wood: 0x33646e, arch: true },
  { wall: 0x8fbfb0, trim: IVORY, band: IVORY, wood: 0x6b3a26, arch: true },
];
/** Its roof of slates and old tiles, greyer than the old town's. */
export const SLATES = [0x8b7f76, 0x9c7560, 0xa8674e, 0x77757a];
const CLOTH = [0xf0e6cf, 0xd8604a, 0xf0c04a, 0x6fa8b8, 0, 0, 0], HOLLOW = 0x2a2422, STONE = 0xa39a8c, PLANK = 0x7a5236, LIT = PAL.windowLit;
/** A colour a little paler. */
const SHADE = (c: number) => [16, 8, 0].reduce((v, s) => v | (Math.min(255, ((c >> s) & 255) + 28) << s), 0);
const rnd = (a: number, b: number, c = 0, d = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + d * 19.3) * 43758.5453; return v - Math.floor(v); };

/** A bar from one point to another, each as [along, up, out]. */
export function bar(f: Fr, p: number[], q: number[], th: number, c: number) {
  const a = [f.wx(p[0], p[2]), f.Y(p[1]), f.wz(p[0], p[2])], b = [f.wx(q[0], q[2]), f.Y(q[1]), f.wz(q[0], q[2])], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
  f.b.box(L, th, th, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, { ry: -Math.atan2(dz, dx), rz: Math.asin(dy / L) });
}
/** A plant in a pot: a low flowering one, or a tall leafy one. */
const pot = (f: Fr, a: number, y: number, o: number, k: number, tall = false) => potted(f.b, f.wx(a, o), f.Y(y), f.wz(a, o), tall ? 0.2 : 0.17, tall ? 'shrub' : lowPlant(k), k);

/** A tall window with its shutters folded back: a frame, the dark of the room, a low balustrade across its foot. */
function shuttered(f: Fr, a: number, y0: number, h: number, c: Coat, on: boolean, arch: boolean, rail = true) {
  const w = 0.32, y = y0 + h / 2;
  if (arch) f.disc(a, y0 + h, w / 2 + 0.06, 0.024, c.trim, 14);
  f.p(a, y, w + 0.12, h + (arch ? 0.02 : 0.1), c.trim, 0.024);
  if (arch) f.disc(a, y0 + h, w / 2, 0.04, HOLLOW, 14);
  f.p(a, y, w, h, HOLLOW, 0.04); if (on) f.p(a, y, w - 0.02, h, LIT, 0.046, f.lit);
  const cloth = CLOTH[Math.floor(rnd(f.ox + a, f.oz, y0) * 7)]; if (cloth) for (const s of [-1, 1]) f.p(a + s * (w / 2 - 0.045), y, 0.09, h - 0.02, cloth, 0.05); // (curtains, in some)
  f.p(a, y0 + h * 0.7, w, 0.03, c.wood, 0.054); f.p(a, y0 + h * 0.84, 0.03, h * 0.3, c.wood, 0.06);
  if (rail) { for (const s of [-0.12, -0.04, 0.04, 0.12]) f.p(a + s, y0 + h * 0.17, 0.022, h * 0.34, c.wood, 0.054); f.p(a, y0 + h * 0.35, w, 0.03, c.wood, 0.064); }
  for (const s of [-1, 1]) { const x = a + s * (w / 2 + 0.085); f.ledge(x - 0.075, x + 0.075, y0, y0 + h, 0.06, c.wood); for (let q = 1; q < 6; q++) f.p(x, y0 + (h * q) / 6, 0.1, 0.018, SHADE(c.wood), 0.074); }
  f.ledge(a - w / 2 - 0.1, a + w / 2 + 0.1, y0 - 0.06, y0 - 0.01, 0.08, c.trim);
}
/** A rail from one point to another, each as [along, out], from y0 up to y1: thin iron bars, painted balusters, a carved panel, or crossed timbers. */
function rail(f: Fr, p: number[], q: number[], y0: number, y1: number, style: number) {
  const L = Math.hypot((q[0] - p[0]) * f.sa, q[1] - p[1]), at = (t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], ax = f.wx(p[0], p[1]), az = f.wz(p[0], p[1]), bx = f.wx(q[0], q[1]), bz = f.wz(q[0], q[1]), ry = -Math.atan2(bz - az, bx - ax), h = y1 - y0;
  /** A piece of it: from t0 to t1 along it, from a to b of the way up, so thick. */
  const put = (t0: number, t1: number, a: number, b: number, th: number, c: number) => { const m = at((t0 + t1) / 2); f.b.box(L * (t1 - t0), (b - a) * h, th, f.wx(m[0], m[1]), f.Y(y0 + ((a + b) / 2) * h), f.wz(m[0], m[1]), c, { ry }); };
  const C = [DARK, IVORY, UMBER, 0x7a4a2c][style], post = 0.05 / L, rods = (gap: number, w: number, a: number, b: number) => { const n = Math.max(1, Math.round((L - 0.1) / gap)); for (let i = 1; i < n; i++) put(i / n - w / 2 / L, i / n + w / 2 / L, a, b, w, C); };
  for (const t of [0, 1 - post]) put(t, t + post, 0, 1.03, 0.05, C);
  put(post, 1 - post, 0.9, 0.99, style === 1 ? 0.06 : 0.045, C); put(post, 1 - post, 0.06, 0.13, 0.034, C);
  if (style === 0) rods(0.13, 0.022, 0.13, 0.9);
  else if (style === 1) rods(0.17, 0.045, 0.13, 0.9);
  else if (style === 2) { put(post, 1 - post, 0.13, 0.78, 0.024, C); const n = Math.max(1, Math.round((L - 0.1) / 0.17)); for (let i = 0; i < n; i++) { const t0 = post + ((1 - 2 * post) * i) / n, w = (1 - 2 * post) / n; put(t0 + w * 0.16, t0 + w * 0.84, 0.24, 0.68, 0.04, 0x91603a); } }
  else { const n = Math.max(1, Math.round((L - 0.1) / 0.42)); for (let i = 0; i < n; i++) { const a = at(post + ((1 - 2 * post) * i) / n), b = at(post + ((1 - 2 * post) * (i + 1)) / n); if (i) put(i / n - 0.02 / L, i / n + 0.02 / L, 0.13, 0.9, 0.04, C); bar(f, [a[0], y0 + 0.14 * h, a[1]], [b[0], y0 + 0.88 * h, b[1]], 0.026, C); bar(f, [a[0], y0 + 0.88 * h, a[1]], [b[0], y0 + 0.14 * h, b[1]], 0.026, C); } }
}
/** A balcony on an upper floor, on brackets that come between the windows under it: its doors behind it, a rail round three sides, and in the old houses posts up to a beam. */
function balcony(f: Fr, n: number, k: number, a: number, wd: number, c: Coat, style: number) {
  const o = 0.36, y0 = k + 0.045, W = c.carved ? UMBER : c.wood, l = a - wd / 2, r = a + wd / 2;
  if (wd < n - 0.5) { f.p(a, k + 0.45, wd - 0.24, 0.68, HOLLOW, 0.034); for (const s of [-1, 0, 1]) f.p(a + s * (wd / 2 - 0.14), k + 0.45, 0.07, 0.7, W, 0.048); f.ledge(l + 0.08, r - 0.08, k + 0.78, k + 0.84, 0.07, W); }
  f.box(a, y0, o / 2 + 0.01, wd, 0.06, o, W);
  const q = o - 0.03; rail(f, [l + 0.03, q], [r - 0.03, q], y0 + 0.03, y0 + 0.36, style); for (const x of [l + 0.03, r - 0.03]) rail(f, [x, 0.03], [x, q - 0.03], y0 + 0.03, y0 + 0.36, style);
  if (c.carved && wd < n - 0.5) { for (const x of [l + 0.03, r - 0.03]) f.box(x, y0 + 0.52, q, 0.045, 0.32, 0.045, W); f.box(a, y0 + 0.69, q, wd, 0.045, 0.06, W); } // (under the eave of a house of three storeys)
  for (let x = Math.ceil(l + 0.05); x <= r - 0.05; x++) bar(f, [x, k - 0.24, 0.03], [x, k + 0.01, o - 0.08], 0.055, W);
}

/**
 * A house on a bend is wider towards the street than at its wall, or narrower, by the same at both ends (`flare`, a block out). What stands
 * out from the wall is spread to match: this gives where along the wall `a` comes, `o` out from it.
 */
const spread = (f: Fr, n: number, flare: number) => (a: number, o: number) => n / 2 + (a - n / 2) * (1 + (2 * o * flare) / (n * f.sa));

/** One wall of such a house. The front has the storeys over the balcony; what is behind the posts is `veranda`. */
export function bazaar(f: Fr, r: Run, flare: number, porch: number, style: number, plain: boolean) {
  const rec = r.rec, n = r.n, H = r.k1, c = COATS[rec.tint % COATS.length], front = r.front, seed = rec.seed, cover = r.cover ?? [];
  const open = (i: number, k: number) => i >= 0 && i < n && cover[i] < k + 0.12, on = (i: number, k: number) => rnd(r.x + i, r.y - i, k) < 0.4;
  if (c.brick) bricks(f, 0, n, 0, H, c.wall, r.x * 31 + r.y); else f.q(0, 0, n, H, 0, c.wall);
  for (let k = front && porch !== PORCH.flush ? 2 : 1; k < H; k++) f.ledge(0, n, k - 0.06, k + 0.03, 0.05, front ? c.band : c.wall);
  if (!front) {
    // the sides, with a small plain window here and there; and the back, with a window to a bay, a door and a stone foot
    const back = r.d === 0, da = back ? seed % n : -1, rim = c.carved ? UMBER : c.trim;
    for (let i = 0; i < n; i++) if (open(i, 0)) f.ledge(i, i + 1, 0, 0.14, 0.04, STONE);
    if (back && open(da, 0)) { f.p(da + 0.5, 0.42, 0.6, 0.84, rim, 0.05); f.p(da + 0.5, 0.41, 0.46, 0.76, c.wood, 0.062); f.p(da + 0.5, 0.41, 0.02, 0.76, HOLLOW, 0.074); f.box(da + 0.5, 0.04, 0.13, 0.7, 0.08, 0.2, STONE, 1.1); }
    for (let k = 0; k < H; k++) for (let i = 0; i < n; i++) if (open(i, k) && !(k === 0 && i === da) && (back && k ? true : (i + k) % 2)) f.win(i + 0.5, k + 0.5, 0.3, k ? 0.42 : 0.34, rim, on(i, k), true);
  } else {
    const y1 = porch === PORCH.balcony ? B + 0.03 : porch === PORCH.canopy ? CANOPY[1] + 0.07 : 1.19;          // (the sills of the first floor, over whatever is below them)
    if (!c.carved) for (const a of [0.075, n - 0.075]) f.ledge(a - 0.075, a + 0.075, porch === PORCH.flush ? 0.14 : y1 - 0.03, H - 0.1, 0.035, c.trim);           // a pale strip down each edge of the front
    // an upper balcony on some: over the middle bays, or right across. (Not where a creeper comes up: it would be in it)
    const tier = plain || H < 3 || n < 3 ? 0 : c.carved ? 1 + (seed % 2) : [1, 0, 2, 0, 0][seed % 5], wd = tier === 2 ? n - 0.3 : n % 2 ? 1.3 : 2.24;
    for (let k = 1; k < H; k++) for (let i = 0; i < n; i++) {
      const a = i + 0.5, top = k === H - 1 && H > 3; if (tier === 1 && k === 2 && Math.abs(a - n / 2) < wd / 2) continue;
      if (c.carved && k > 1) lattice(f, a, k + 0.46, 0.34, top ? 0.36 : 0.46, on(i, k), 0.08);
      else shuttered(f, a, k === 1 ? y1 : k + 0.19, k === 1 ? (c.arch ? 1.65 : 1.79) - y1 : top ? 0.36 : c.arch ? 0.42 : 0.5, c, on(i, k), !!c.arch, k > 1 || porch !== PORCH.balcony);
    }
    if (tier) balcony(f, n, 2, n / 2, wd, c, c.carved && tier === 1 ? 2 : (style + 1) % 4);
  }
  if (!r.top) return;
  if (r.ridge) { const [ra, top] = r.ridge; f.g([0, H, 0], [n, H, 0], [ra, top, 0], [ra, top, 0], c.wall, 0.94); f.line(0, H, ra, top, 0.12, 0.05, UMBER); f.line(ra, top, n, H, 0.12, 0.05, UMBER); return; }
  // the eaves: the roof goes on down over the street, on struts that lean out from the wall
  const o = front ? 0.66 : 0.34, y0 = H - o / 2, S = SLATES[seed % 4], X = spread(f, n, front ? flare : -flare), n1 = X(n, o), n0 = X(0, o);
  const e = 0.012, W = (a: number, y: number, z: number) => [f.wx(a, z), f.Y(y), f.wz(a, z)]; tiles(f.b, [W(n0 + e, y0, o), W(n1 - e, y0, o), W(n - e, H, 0), W(e, H, 0)], S); // (a hair short at each end, clear of the next house's)
  f.q(n0 + e, y0 - 0.05, n1 - e, y0, o, UMBER); f.g([n0, y0 - 0.05, o], [0, H - 0.05, 0], [n, H - 0.05, 0], [n1, y0 - 0.05, o], UMBER, 0.7);
  f.g([n, H - 0.05, 0], [n, H, 0], [n1, y0, o], [n1, y0 - 0.05, o], UMBER); f.g([0, H - 0.05, 0], [n0, y0 - 0.05, o], [n0, y0, o], [0, H, 0], UMBER);
  if (front) for (let q = 0; q <= n; q++) { const a = Math.max(0.06, Math.min(n - 0.06, q)); bar(f, [a, H - 0.62, 0.05], [X(a, o), y0 - 0.01, o - 0.12], 0.06, c.carved ? 0x91603a : c.wood); } // (between the windows)
}

/** The ground floor of the front, and what stands before it: the shops, the step, the posts, the balcony over them. Out from the wall it reaches V. */
export function veranda(f: Fr, r: Run, text: Text, flare: number, porch: number, style: number, railed: number) {
  const rec = r.rec, n = r.n, c = COATS[rec.tint % COATS.length], seed = rec.seed, da = seed % 2 ? 0 : n - 1, R = (i: number, k: number) => rnd(seed + i * 3, k, rec.tint), flush = porch === PORCH.flush, foot = flush ? 0.02 : F;
  const X = spread(f, n, flare), lf = X(0, V), rt = X(n, V), len = (o: number) => X(n, o) - X(0, o), wide = n * f.sa + 2 * V * flare, posts = verandaPosts(wide, n).map(q => X((q / wide) * n, V - 0.12)); // (its ends at the street, its posts)
  /** Whether bay i is an open shop, and whether it hangs things from the beam. */
  const kind = (i: number) => (i === da ? 2 : i === (da ? 0 : n - 1) || R(i, 1) < (flush ? 0.3 : 0.6) ? 0 : 1), hangs = (i: number) => !flush && i >= 0 && i < n && kind(i) === 0 && R(i, 4) < 0.6;
  // ---- the back of it, bay by bay: one is the door of the house, the rest are shops, open or shut up behind their boards
  f.q(0, foot, n, UNDER - 0.02, 0.02, c.brick ? c.wall : 0x8f5a42, 0.8);
  for (let i = 0; i < n; i++) {
    const a = i + 0.5, k = kind(i);
    f.p(a, 0.55, 0.86, 0.74, UMBER, 0.034);
    if (k === 2) { f.p(a, 0.53, 0.5, 0.68, PLANK, 0.048); f.p(a, 0.53, 0.02, 0.68, HOLLOW, 0.06); for (const s of [-1, 1]) f.p(a + s * 0.06, 0.52, 0.03, 0.05, PAL.brass, 0.066); continue; }
    if (k === 1 && flush) { for (let q = 0; q < 6; q++) f.p(a - 0.33 + q * 0.132, 0.31, 0.11, 0.26, PLANK, 0.05, f.b); for (const x of [-0.21, 0.21]) { f.p(a + x, 0.68, 0.34, 0.36, HOLLOW, 0.048); f.p(a + x, 0.68, 0.03, 0.36, PLANK, 0.06); f.p(a + x, 0.7, 0.34, 0.03, PLANK, 0.066); } f.ledge(a - 0.43, a + 0.43, 0.445, 0.49, 0.07, UMBER); continue; } // (boards below, small panes above)
    if (k === 1) { for (let q = 0; q < 5; q++) f.p(a - 0.32 + q * 0.16, 0.54, 0.14, 0.66, PLANK, 0.048 + (q % 2) * 0.012); continue; }
    f.p(a, 0.55, 0.76, 0.68, HOLLOW, 0.048); f.p(a, 0.74, 0.72, 0.2, LIT, 0.054, f.lit);
    const G = [[0xe0a02f, 0xc0392b, 0x2f8f6b, 0x3b78b5, 0xd76b98], [0xc99a2e, 0xb5633f, 0xe8dcc0, 0x8a5a36, 0xd9b34a]][(seed + i) % 2];
    for (const y of [0.32, 0.52]) for (let q = 0; q < 5; q++) f.p(a - 0.28 + q * 0.14, y + 0.05, 0.11, 0.08 + 0.05 * R(q, y * 10), G[Math.floor(R(q + i * 5, y * 7) * 5)], 0.06);
    // what is set out on the step, and what hangs from the beam
    f.box(a, foot + 0.06, 0.13, 0.7, 0.12, 0.2, PLANK); for (let q = 0; q < 4; q++) f.box(a - 0.25 + q * 0.165, foot + 0.155, 0.13, 0.13, 0.07, 0.17, G[(q + i) % 5]);
    if (hangs(i)) for (let q = 0; q < 3; q++) f.box(X(a - 0.22 + q * 0.22, V - 0.12), 0.8 - (q % 2) * 0.05, V - 0.12, 0.12, 0.17 + (q % 2) * 0.06, 0.09, [0x1fa58a, 0xd8335a, 0xe0a02f, 0x3b78b5][(q + seed + i) % 4]);
  }
  const board = (y: number, o: number) => { if (!rec.signs[0]) return; const wd = Math.min(1.7, n - 0.8), a = n / 2 + (seed % 2 ? 0.25 : -0.25), bg = [0x23408f, 0x7a1f1f, 0xe0a81e, 0x1b6b4c][seed % 4]; f.box(a, y, o, wd + 0.06, 0.32, 0.05, DARK); text(f, rec.signs[0], a, y, o + 0.032, wd, 0.26, bg, seed % 4 === 2 ? 0x23180c : 0xfff4d6, true); };
  if (flush) {
    // straight down to the street: a course of stone at its foot, a step at the door, and a long shelf over the shopfront on blocks of timber
    f.ledge(0, n, 0, 0.14, 0.05, STONE); f.box(da + 0.5, 0.045, 0.14, 0.7, 0.09, 0.18, STONE, 0.94);
    f.ledge(0.01, n - 0.01, 0.97, 1.03, 0.2, UMBER); for (let q = 0; q <= n; q++) f.box(Math.max(0.08, Math.min(n - 0.08, q)), 0.92, 0.08, 0.09, 0.09, 0.14, 0x91603a);
    if (rec.signs[0]) board(1.03 + 0.17, 0.14); return;
  }
  // ---- the step it all stands on, and one more up to it before the door
  f.g([lf, F, V], [rt, F, V], [n, F, 0.02], [0, F, 0.02], STONE); f.q(lf, 0, rt, F, V, STONE, 0.78); f.g([rt, 0, V], [n, 0, 0], [n, F, 0], [rt, F, V], STONE, 0.8); f.g([0, 0, 0], [lf, 0, V], [lf, F, V], [0, F, 0], STONE, 0.8);
  f.box(n / 2, F - 0.02, V - 0.02, len(V) - 0.03, 0.05, 0.12, STONE, 1.14); for (let a = 0.6; a < n - 0.2; a += 0.85) f.g([a, F + 0.012, V - 0.09], [a + 0.025, F + 0.012, V - 0.09], [a + 0.025, F + 0.012, 0.03], [a, F + 0.012, 0.03], STONE, 0.74);
  f.box(da + 0.5, 0.045, V + 0.1, 0.8, 0.09, 0.2, STONE, 0.94);
  // ---- posts and the beam on them
  for (const a of posts) {
    if (c.pillar !== undefined) { f.box(a, (F + UNDER) / 2, V - 0.12, 0.17, UNDER - F, 0.17, c.pillar); f.box(a, F + 0.06, V - 0.12, 0.23, 0.12, 0.23, c.pillar, 0.86); f.box(a, 0.91, V - 0.12, 0.23, 0.07, 0.23, c.pillar, 1.12); }
    else { f.box(a, (F + UNDER) / 2, V - 0.12, 0.09, UNDER - F, 0.09, c.wood); f.box(a, F + 0.04, V - 0.12, 0.17, 0.08, 0.17, STONE, 0.9); f.box(a, 0.91, V - 0.12, 0.22, 0.06, 0.12, c.wood); f.box(a, 0.85, V - 0.12, 0.15, 0.06, 0.12, c.wood); }
  }
  f.box(n / 2, UNDER - 0.045, V - 0.12, len(V - 0.12) - 0.03, 0.09, 0.13, c.wood);
  for (const [i, a] of posts.entries()) if (i && !hangs(i - 1) && R(i, 8) < 0.6) pot(f, a - 0.25, F, V - 0.14, i + seed, true);
  if (porch === PORCH.canopy) {
    // ---- a canopy: slates, or sheets of tin, sloping down from the wall over the posts
    const tin = seed % 2 === 0, [e0, e1] = CANOPY, c0 = tin ? [0x6f8f7b, 0x8f5b42, 0x7d8f9a][seed % 3] : SLATES[(seed >> 1) % 4], o = V + 0.05, l = X(0, o) + 0.012, m = X(n, o) - 0.012, y = e0 - 0.02, P = (a: number, h: number, q: number) => [f.wx(a, q), f.Y(h), f.wz(a, q)];
    if (tin) { f.g([l, y + 0.012, o], [m, y + 0.012, o], [n - 0.012, e1 + 0.012, 0], [0.012, e1 + 0.012, 0], c0); const k = Math.round(n / 0.16); for (let i = 1; i < k; i++) { const a = (n * i) / k, b = X(a, o); f.g([b - 0.014, y + 0.026, o], [b + 0.014, y + 0.026, o], [a + 0.014, e1 + 0.026, 0], [a - 0.014, e1 + 0.026, 0], c0, i % 2 ? 0.76 : 1.18); } }
    else tiles(f.b, [P(l, y, o), P(m, y, o), P(n - 0.012, e1, 0), P(0.012, e1, 0)], c0);
    f.q(l, y - 0.07, m, y + 0.012, o, UMBER); f.g([0.012, UNDER, 0], [n - 0.012, UNDER, 0], [m, y - 0.07, o], [l, y - 0.07, o], PLANK, 0.6);
    f.g([m, y - 0.07, o], [n - 0.012, UNDER, 0], [n - 0.012, e1 + 0.012, 0], [m, y + 0.012, o], UMBER); f.g([0.012, UNDER, 0], [l, y - 0.07, o], [l, y + 0.012, o], [0.012, e1 + 0.012, 0], UMBER);
    board(e0 + 0.17, V + 0.03); return;
  }
  // ---- the balcony: its floor, its rail along the street and across any end where nothing stands against it, the pots on it, and perhaps the shop's name
  f.g([lf + 0.01, B, V], [rt - 0.01, B, V], [n - 0.01, B, 0], [0.01, B, 0], PLANK, 0.9); f.g([0.01, UNDER, 0], [n - 0.01, UNDER, 0], [rt - 0.01, UNDER, V], [lf + 0.01, UNDER, V], PLANK, 0.6);
  f.g([rt - 0.01, UNDER, V], [n - 0.01, UNDER, 0], [n - 0.01, B, 0], [rt - 0.01, B, V], PLANK, 0.8); f.g([0.01, UNDER, 0], [lf + 0.01, UNDER, V], [lf + 0.01, B, V], [0.01, B, 0], PLANK, 0.8); f.q(lf + 0.01, UNDER, rt - 0.01, B, V, PLANK, 0.8);
  f.box(n / 2, B - 0.05, V + 0.01, len(V) - 0.03, 0.09, 0.06, c.pillar ?? c.band);
  const q = V - 0.045; rail(f, [X(0, q) + 0.012, q], [X(n, q) - 0.012, q], B, RAIL, style);
  if (railed & 1) rail(f, [0.045, 0.03], [X(0, q - 0.03) + 0.045, q - 0.03], B, RAIL, style); if (railed & 2) rail(f, [n - 0.045, 0.03], [X(n, q - 0.03) - 0.045, q - 0.03], B, RAIL, style);
  for (let i = 0; i < n * 2; i++) if (R(i, 6) < 0.55) pot(f, X(0.25 + i * 0.5, V - 0.2), B, V - 0.2, Math.floor(R(i, 7) * 12));
  board(B + 0.2, V + 0.015);
}

/** Bougainvillea: a crooked stem out of a big pot by the step, up past the balcony and over the front, red with flower. */
export function creeper(f: Fr, n: number, seed: number, H: number, porch: number) {
  // (at the end of the front away from the door, up between two windows, and never as high as the eave)
  const s = seed % 2 ? -1 : 1, a0 = s > 0 ? 0.42 : n - 0.42, top = H - 0.62, over = porch === PORCH.canopy ? CANOPY[0] + 0.16 : RAIL + 0.06, P = [[a0, 0.2, V + 0.15], [a0 + s * 0.05, 0.7, V + 0.12], [a0, over - 0.1, V + 0.1], [a0 + s * 0.16, over + 0.08, V - 0.02], [a0 + s * 0.5, over + (top - over) * 0.5, 0.32], [a0 + s * 0.62, top, 0.2]];
  potted(f.b, f.wx(a0, V + 0.15), f.Y(0), f.wz(a0, V + 0.15), 0.26, 'fern', seed);
  for (let i = 0; i + 1 < P.length; i++) bar(f, P[i], P[i + 1], 0.06 - i * 0.007, 0x6b5138);
  const at = (t: number) => { const q = Math.min(P.length - 1.001, t * (P.length - 1)), i = Math.floor(q); return P[i].map((v, k) => v + (P[i + 1][k] - v) * (q - i)); };
  for (let i = 0; i < 190; i++) {
    const t = 0.3 + 0.7 * rnd(i, seed, 1), p = at(t), w = 0.62 - Math.abs(t - 0.62) * 0.7, d = 0.1 + 0.12 * rnd(i, seed, 2), a = p[0] + (rnd(i, seed, 3) + rnd(i, seed, 6) - 0.8) * 1.05 * w * s, y = p[1] + (rnd(i, seed, 4) - 0.55) * w * 0.9;
    let o = p[2] + (rnd(i, seed, 5) - 0.4) * w * 0.6;
    // (outside the wall, outside the balcony or the canopy and its rail where it is beside them, and clear of the eave over it)
    const beside = y < over && y > UNDER - d ? V + 0.05 : 0; o = Math.max(o, beside + d * 0.55);
    if (y < 0.95 || y + d * 0.6 > H - 0.14 - o * 0.5 || a < d || a > n - d) continue;
    const leafy = i % 4 === 0; climbing(f.b, f.wx(a, o), f.Y(y), f.wz(a, o), d * (leafy ? 0.75 : 0.62), f.nx, f.nz, leafy ? LEAVES[i % 3] : BOUGAINVILLEA[i % 3], !leafy, i);
  }
}
