// Draws Ason from the measures it was built with (map/ason.ts), after photographs of the square, that of 1920 above all: whitewash and brick under great tiled roofs, corner houses at the points, one old house with
// wooden galleries, three temples, and the market on the ground. Its people are render/basantapur/crowd.ts's. Heights and widths here are in drawing units, U to a block, as in basantapur/kit.ts.
import * as THREE from 'three';
import type { World, Zone } from '../sim/world';
import { Fr } from './wall';
import type { Build } from './art/shapes';
import { Build as Ground } from './art/shapes';
import { bricks, HOLLOW, jhya, LIT, mid, RIDGE, STONE, STONE2, temple, TILE, TIMBER, U, WOOD, type Ink, type P3 } from './basantapur/kit';
import { GILT, GILT3, lion } from './areas/parts';
import { putInto } from './areas/engine';
import { bar } from './bazaar';
import type { Wall } from '../map/packed';
import type { TileData } from '../map/tiles';
import { RIM, type Top } from '../map/rooftops';
import { crowd } from './basantapur/crowd';
import { add, dir, FIRE, FISH, FRUIT, ISLES, LAMPS, PECK, STONE as PLINTH, TEMPLES, WAITING, type Stall, type Trade, type XY } from '../map/ason';
import { bay, over, wares } from './asontrades';
import { palanquin, pigeonsOf, waiting } from './asonlife';

/** Brick, whitewash, yellow wash, dark brick and grey-green. */
const WALLS = [0xb9694e, 0xe9e0cd, 0xd9b98a, 0x9c5640, 0x9fb3a6], PALE = [WALLS[1], WALLS[2], WALLS[4]], GREEN = 0x2f5f58, SAFF = 0xe0952f, RED = 0xb5452f, CREAM = 0xf0e2c4;
/** One front, w wide and H high: a shop below (what it sells is in asontrades.ts), carved windows over it; or, on an old wooden house, galleries. */
export function front(k: Ink, f: Fr, w: number, H: number, floors: number, c: number, z: number, trade: Trade, wood = false) {
  const G = 1.62, m = w / 2, isBrick = !PALE.includes(c), n = Math.max(1, Math.round(w / 2)), s = w / n;
  if (isBrick) bricks(f, 0, w, G, H, c, 5 + z); else f.q(0, G, w, H, 0, c); f.q(0, 0, w, G, 0, 0x5f3c2a);
  for (let i = 0; i < n; i++) bay(k, f, s * (i + 0.5), s, trade, z, i);
  for (let i = 0; i <= n; i++) f.box(Math.min(w - 0.08, Math.max(0.08, s * i)), G / 2, 0.06, 0.16, G, 0.16, WOOD);
  over(f, w, G, trade, z);
  if (wood) {
    for (let t = 0; t < floors; t++) {
      const y = G + 0.3 + t * 1.4, p = Math.max(2, Math.round(w / 0.95)), g = w / p; f.q(0, y, w, y + 1.4, 0.012, 0x4a3022);
      f.box(m, y + 0.05, 0.3, w + 0.5, 0.12, 0.66, 0x5c3b27); f.box(m, y + 0.3, 0.58, w + 0.5, 0.42, 0.06, 0x7a5034); f.box(m, y + 0.54, 0.58, w + 0.54, 0.07, 0.12, 0x4a3022); f.box(m, y + 1.3, 0.56, w + 0.5, 0.14, 0.1, 0x5c3b27);
      for (let i = 0; i <= p; i++) f.box(Math.min(w - 0.03, Math.max(0.03, g * i)), y + 0.9, 0.56, 0.11, 0.8, 0.11, 0x6b4430); for (let i = 0; i < p; i++) { f.p(g * (i + 0.5), y + 0.3, g * 0.7, 0.26, 0x4a3022, 0.62); f.p(g * (i + 0.5), y + 0.86, g * 0.6, 0.8, i % 2 ? 0x241a14 : GREEN, 0.03); }
    } return;
  }
  for (let t = 0; t < floors; t++) {
    const y = G + 0.98 + t * 1.4;
    if ((z + t) % 3 !== 1 && w > 2.6) { jhya(f, m, y, Math.min(1.9, w * 0.42), 0.68, true, 0.24); for (const e of [-1, 1]) { f.p(m + e * w * 0.36, y, 0.42, 0.62, TIMBER, 0.02); f.p(m + e * w * 0.36, y, 0.28, 0.48, isBrick ? 0x241a14 : GREEN, 0.034); } }
    else { const q = w > 3 ? 3 : 2; for (let i = 0; i < q; i++) { const x = (w * (i + 0.5)) / q; f.p(x, y, 0.56, 0.78, TIMBER, 0.02); f.p(x, y, 0.38, 0.6, 0x241a14, 0.034); f.ledge(x - 0.36, x + 0.36, y - 0.5, y - 0.41, 0.12, 0x5c3b27); } }
    if (t) f.ledge(0, w, y - 0.72, y - 0.62, 0.1, 0x5c3b27);
  }
  f.ledge(0, w, G + 0.28, G + 0.38, 0.08, 0x5c3b27);
}
interface Shown { walls: Wall[]; high: number; floors: number; seed: number; colour: number; trade?: Trade; wood?: boolean }
/** The walls of one house that can be seen (map/packed.ts): a shop on a street, a door on a gully or a square, windows on the rest. */
function walls(k: Ink, h: Shown) {
  const H = h.high * U, c = WALLS[h.colour], isBrick = !PALE.includes(c), best = h.walls.slice().sort((a, b) => rank(b) - rank(a))[0];
  // (a post at every corner, so that no light shows between two walls)
  for (const w of h.walls) for (const [x, y] of [w.a, w.b]) k.b.box(0.045, H - 0.12, 0.045, x * U, (H - 0.12) / 2, y * U, c, { ry: 0.4, tone: 0.92 });
  h.walls.forEach((w, i) => {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) * U, ux = ((w.a[0] - w.b[0]) * U) / L, uz = ((w.a[1] - w.b[1]) * U) / L, f = new Fr(k.b, k.lit, w.b[0] * U, 0, w.b[1] * U, ux, uz, -uz, ux);
    if (w.on === 'street' && L > 1.7) { front(k, f, L, H, h.floors, c, h.seed, h.trade ?? 'cloth', h.wood); return; }
    if (isBrick) bricks(f, 0, L, 0, H, c, h.seed + i); else f.q(0, 0, L, H, 0, c); if (L < 0.9) return; const door = w === best, n = Math.max(1, Math.floor(L / 1.9)), s = L / n;
    for (let t = 0; t < h.floors; t++) for (let j = 0; j < n; j++) { const x = s * (j + 0.5), y = 2.6 + t * 1.4; f.p(x, y, 0.62, 0.8, TIMBER, 0.02); f.p(x, y, 0.44, 0.62, w.on === 'back' ? 0x241a14 : GREEN, 0.034); f.ledge(x - 0.4, x + 0.4, y - 0.52, y - 0.43, 0.1, 0x5c3b27); }
    if (door) { const x = n > 1 ? s * 0.5 : L / 2; f.p(x, 0.76, 0.94, 1.52, TIMBER, 0.02); f.p(x, 0.74, 0.7, 1.42, 0x5a3424, 0.034); f.p(x, 0.74, 0.05, 1.42, 0x3a2014, 0.046); f.box(x, 0.06, 0.12, 1.1, 0.12, 0.26, STONE); if (n > 1) { f.p(s * 1.5, 0.95, 0.66, 0.74, TIMBER, 0.02); f.p(s * 1.5, 0.95, 0.46, 0.54, 0x241a14, 0.034); } }
    if (L > 1.4) f.ledge(0, L, 1.86, 1.95, 0.05, 0x5c3b27);
  });
}
const rank = (w: Wall) => ({ street: 300, square: 200, gully: 100, back: 0 })[w.on] + Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
/** A roof as it was worked out (map/rooftops.ts): tiles in courses, with a ridge and pale edges to the gables; metal sheets; or a terrace with its low wall, its stair room and its water tank. And the bare bricks over a lower neighbour. */
export function roofed(k: Ink, r: Top & { seed: number; colour: number }, paint = WALLS, pale = PALE, deck = [0xb9ae9c, 0xc2b6a2, 0xaea596, 0xb89c82], sheets = [0x8795a0, 0x7d8b95, 0x9a7460]) {
  const c = paint[r.colour], v = (p: number[]): P3 => [p[0] * U, p[2] * U, p[1] * U], flat = (q: number[][]) => THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(p[0], p[1])), []);
  const face = (q: number[][], col: number, t = 1, under = false) => { for (const g of flat(q)) { const [a, b, d] = g.map(i => v(q[i])), up = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]) < 0; k.b.tri(a, up ? b : d, up ? d : b, col, t); if (under) k.b.tri(a, up ? d : b, up ? b : d, TIMBER, 0.8); } };
  const band = (q: number[][], h: number, above: boolean) => q.flatMap((p, i) => { const w = q[(i + 1) % q.length], a = (p[2] - h) * (above ? 1 : -1), b = (w[2] - h) * (above ? 1 : -1); return [...(a >= 0 ? [p] : []), ...((a > 0 && b < 0) || (a < 0 && b > 0) ? [p.map((x, j) => x + ((w[j] - x) * a) / (a - b))] : [])]; });
  const rod = (a: number[], b: number[], w: number, h: number, up: number, col: number) => { const A = v(a), B = v(b), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d); if (L > 0.08) k.b.box(L, h, w, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + up, (A[2] + B[2]) / 2, col, { ry: -Math.atan2(d[2], d[0]), rz: Math.asin(d[1] / L) }); };
  for (const s of r.strips) { const A = [s.a[0] * U, s.a[1] * U], B = [s.b[0] * U, s.b[1] * U], col = s.party ? [0xa55f48, 0xad6a50, 0x9c5942][r.seed % 3] : c, p: P3[] = [[B[0], s.zb[0] * U, B[1]], [A[0], s.za[0] * U, A[1]], [A[0], s.za[1] * U, A[1]], [B[0], s.zb[1] * U, B[1]]]; k.b.tri(p[0], p[1], p[2], col).tri(p[0], p[2], p[3], col); }
  if (r.kind === 'flat') {
    const f = r.floor!, n = r.q.length, top = r.eave + RIM, cap = pale.includes(c) ? c : 0xc9bda8, low = r.eave - 0.02; face(f.map(p => [p[0], p[1], low]), deck[r.seed % deck.length]);
    r.q.forEach((a, i) => { const b = r.q[(i + 1) % n], x = f[i], y = f[(i + 1) % n]; face([[...a, top], [...b, top], [...y, top], [...x, top]], cap); const X = v([...x, low]), Y = v([...y, low]), Z = v([...y, top]), W = v([...x, top]); k.b.tri(X, Y, Z, c, 0.86).tri(X, Z, W, c, 0.86); });
    const turn = Math.atan2(r.m[0], r.m[1]); if (r.room) { const { at, l, d } = r.room, H = 0.9 * U; k.b.box(l * 2 * U, H, d * 2 * U, at[0] * U, r.eave * U + H / 2 - 0.03, at[1] * U, pale.includes(c) ? c : 0xb0664c, { ry: turn }).box(l * 2 * U + 0.2, 0.1, d * 2 * U + 0.2, at[0] * U, r.eave * U + H, at[1] * U, 0xc4b9a6, { ry: turn }); const e = d * U + 0.02; k.b.box(0.5, 1, 0.04, (at[0] - r.m[0] * 0) * U - r.m[0] * e, r.eave * U + 0.5, at[1] * U - r.m[1] * e, GREEN, { ry: turn }); }
    if (r.tank) { const { at, z } = r.tank; k.b.prism(10, 0.62, 0.62, at[0] * U, z * U + 0.33, at[1] * U, 0x25282b).prism(10, 0.3, 0.1, at[0] * U, z * U + 0.68, at[1] * U, 0x33373b); } return;
  }
  const tile = r.kind === 'tile', col = tile ? [TILE, 0x9a6248, 0xa9704f, 0x8f5a44][r.seed % 4] : sheets[r.seed % sheets.length], step = tile ? 0.15 : 0.1;
  const mute = (h: number) => new THREE.Color(h).multiplyScalar(0.8).getHex();
  for (const s of r.slopes) { const zs = s.map(p => p[2]), a = Math.min(...zs), e = Math.max(...zs); for (let h = a, i = 0; h < e - 1e-4; h += step, i++) { const q = band(band(s, h, true), h + step, false); if (q.length > 2) face(q, col, i % 2 ? 0.95 : 1.03); } }
  for (const s of r.outer) face(s, col, 0.99, true);
  for (const e of r.rims) if (e.gable && tile) rod(e.a, e.b, 0.12, 0.11, 0.02, 0xd9ccb2); else rod(e.a, e.b, 0.06, 0.12, -0.05, tile ? 0x5c3b27 : mute(col));
  if (r.ridge) rod(r.ridge[0], r.ridge[1], 0.14, 0.1, 0.03, 0x8a5540);
}
const FLAG = [0x9f9482, 0x989082, 0xa69a84, 0x938e84, 0xa89d88, 0x9d907b, 0x8b8882, 0xa2967f], CURB = [0x77736c, 0x6d6b68, 0x827c72], CLAY = [0xa9624a, 0x9c5843, 0xb56d52, 0x925140];
/** A stone of the floor, as it was cut (map/paving.ts). */
export function stone(k: Ink, s: number[], flags = FLAG) { const of = Math.floor(s[0] / 100), n = s[0] % 100, l = [flags, CURB, CLAY][of], c = l[n % l.length], t = 0.96 + 0.08 * ((n * 37) % 100) / 100, y = 0.035, P = (i: number): P3 => [(s[1 + i * 2] * U) / 100, y, (s[2 + i * 2] * U) / 100], m = (s.length - 1) / 2; for (let i = 1; i + 1 < m; i++) { const a = P(0), b = P(i), d = P(i + 1), up = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]) < 0; k.b.tri(a, up ? b : d, up ? d : b, c, t); } }
export interface Bricks { out: XY[]; holes: XY[][]; lie: number; deep: number; long: number }
/** Small bricks over a piece of ground, each row half a brick along from the last, on a darker bed that shows between them. */
export function bricked(k: Ink, g: Bricks) {
  const a = (g.lie * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), R = g.out.map(p => [p[0] * c + p[1] * n, -p[0] * n + p[1] * c]), y0 = Math.min(...R.map(p => p[1])), y1 = Math.max(...R.map(p => p[1])), x0 = Math.min(...R.map(p => p[0])), x1 = Math.max(...R.map(p => p[0])), J = 0.008, rings = [g.out, ...g.holes], inside = (x: number, y: number) => { let h = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h; };
  const all = rings.flat(), at = (x: number, y: number, h: number): P3 => [(x * c - y * n) * U, h, (x * n + y * c) * U]; for (const t of THREE.ShapeUtils.triangulateShape(g.out.map(p => new THREE.Vector2(p[0], p[1])), g.holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))))) { const [p, q, r] = t.map(i => [all[i][0] * U, 0.03, all[i][1] * U] as P3), up = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]) < 0; k.b.tri(p, up ? q : r, up ? r : q, 0x6d5146); }
  for (let j = Math.floor(y0 / g.deep); j * g.deep < y1; j++) for (let i = Math.floor(x0 / g.long) - 1; i * g.long < x1; i++) { const u = (i + (j % 2 ? 0.5 : 0)) * g.long, v = j * g.deep, x = u + g.long / 2, y = v + g.deep / 2; if (!inside(x * c - y * n, x * n + y * c)) continue; const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, h = 0.042, [A, B, C, D] = [at(u + J, v + J, h), at(u + J, v + g.deep - J, h), at(u + g.long - J, v + g.deep - J, h), at(u + g.long - J, v + J, h)]; k.b.quad(...A, ...B, ...C, ...D, CLAY[Math.floor(r * 4)], 0.95 + 0.1 * ((r * 7) % 1)); }
}
/** The lamps before Annapurna: an iron tray on legs under a little tin roof, full of small flames. */
function lamps(k: Ink) { const h = FIRE.half * U; k.b.box(h * 2, 0.34, 0.66, 0, 0.56, 0, 0x3a2c28).box(h * 2 - 0.1, 0.02, 0.56, 0, 0.735, 0, 0x6a4a34); for (const x of [-1, 1]) for (const y of [-1, 1]) k.b.box(0.07, 1.3, 0.07, x * (h - 0.05), 0.65, y * 0.3, 0x2a2422); for (const e of [-1, 1]) k.b.box(h * 2, 0.05, 0.05, 0, 1.3, e * 0.3, 0x2a2422).box(0.05, 0.05, 0.6, e * (h - 0.05), 1.3, 0, 0x2a2422); for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { if ((i * 7 + j * 5) % 9 === 0) continue; const x = -h + 0.14 + ((h * 2 - 0.28) * i) / 10, y = -0.21 + j * 0.14; for (const to of [k.b, k.lit]) to.box(0.11, 0.24, 0.11, x, 0.89, y, (i + j) % 3 ? 0xffc21a : 0xfff08a, { tx: 0.15, tz: 0.15, tone: 1.25 }); k.b.box(0.09, 0.04, 0.09, x, 0.76, y, 0xb5803a); } }
/** A seller's mat; over every third an umbrella. */
function mat(k: Ink, i: number, brolly: boolean) {
  wares(k, i);
  if (!brolly) return; k.b.box(0.07, 2, 0.07, 0.9, 1, 0.7, WOOD); for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4, b = a + Math.PI / 4, r = 1.3, c = q % 2 ? CREAM : i % 2 ? RED : SAFF, P = (t: number): P3 => [0.9 + Math.cos(t) * r, 1.8, 0.7 + Math.sin(t) * r], T: P3 = [0.9, 2.25, 0.7]; k.b.tri(P(b), P(a), T, c).tri(P(a), P(b), T, c, 0.7); }
}
function square(k: Ink, stalls: Stall[]) {
  const put = (x: number, y: number, turn: number, draw: (k: Ink) => void) => { const g = { b: new Ground(), lit: new Ground() }, a = (turn * Math.PI) / 180; draw(g); putInto(k.b, g.b, x * U, 0, y * U, a); putInto(k.lit, g.lit, x * U, 0, y * U, a); }, T = TEMPLES;
  put(T.annapurna.x, T.annapurna.y, T.annapurna.turn, g => { temple(g, { x: 0, y: 0, steps: [[2.15, 0.2]], half: 1.25, body: 'posts', room: 0x8a4a34, arches: true, tile: 0xc9983c, edge: GILT3, cloth: false, bells: true, tiers: [{ e: 2.5, l: 2.1, i: 1.05, t: 2.85 }, { e: 1.75, l: 3.45, i: 0.75, t: 4.05 }, { e: 1.15, l: 4.55, i: 0.1, t: 5.35 }], struts: 4, topSize: 1.1 }); for (const e of [-1, 1]) lion(mid(g, 0, 0, 0), e * 0.9, 2.6, 0.75, 0xb8ae9a, 0x9a8f7a, STONE); });
  put(T.ganesh.x, T.ganesh.y, T.ganesh.turn, g => temple(g, { x: 0, y: 0, steps: [[1.3, 0.2]], half: 0.78, body: 'brick', gilt: true, tile: 0xc9983c, edge: GILT3, cloth: true, tiers: [{ e: 1.5, l: 1.75, i: 0.58, t: 2.3 }, { e: 0.95, l: 2.85, i: 0.08, t: 3.4 }], struts: 3, topSize: 0.7 }));
  put(T.narayan.x, T.narayan.y, T.narayan.turn, g => temple(g, { x: 0, y: 0, steps: [[1.35, 0.24], [1.1, 0.46]], half: 0.68, body: 'brick', cloth: true, tiers: [{ e: 1.35, l: 1.95, i: 0.5, t: 2.45 }, { e: 0.98, l: 2.95, i: 0.36, t: 3.35 }, { e: 0.66, l: 3.8, i: 0.06, t: 4.25 }], struts: 3, topSize: 0.6 }));
  // the fish that fell from the sky: on a stone with a step and a low rail of four posts, red with powder, a garland round it
  put(FISH[0], FISH[1], 8, g => { const H = PLINTH.high * U, r = PLINTH.half * U, D = 0x5b564e; g.b.box(r * 2, H * 0.7, r * 2, 0, H * 0.35, 0, 0x8f877a).box(r * 1.8, H * 0.3, r * 1.8, 0, H * 0.85, 0, 0xaaa08e); for (const x of [-1, 1]) for (const y of [-1, 1]) g.b.box(0.14, 0.34, 0.14, x * r * 0.84, H + 0.17, y * r * 0.84, 0x7d766a).prism(4, 0.18, 0.12, x * r * 0.84, H + 0.4, y * r * 0.84, 0x9a9182, { tx: 0.2, tz: 0.2, ry: Math.PI / 4 });
    const fish = (l: number, h: number, w: number, x: number, y: number, c: number, o = {}) => g.b.box(l * 1.35, h, w * 1.35, x * 1.35, H + h / 2, y * 1.35, c, o); fish(0.62, 0.17, 0.34, -0.04, 0, D, { tx: 0.86, tz: 0.6 }); fish(0.3, 0.15, 0.24, 0.36, 0, D, { tx: 0.6, tz: 0.5 }); fish(0.16, 0.12, 0.14, -0.42, 0, D); for (const e of [-1, 1]) { fish(0.3, 0.1, 0.12, -0.56, e * 0.13, D, { ry: e * 0.6 }); fish(0.16, 0.09, 0.14, 0.02, e * 0.22, D, { ry: e * 0.5 }); } fish(0.08, 0.17, 0.08, 0.38, 0, 0xd8202c); fish(0.2, 0.19, 0.06, -0.04, 0, 0xd8202c);
    for (let q = 0; q < 22; q++) { const a = (q / 22) * Math.PI * 2; g.b.lump(0.11, 0.09, Math.cos(a) * 0.74, H + 0.04, Math.sin(a) * 0.56, q % 3 ? 0xf28c1d : 0xf5c030); } });
  for (const [x, y] of LAMPS) put(x, y, 0, g => { g.b.box(0.4, 0.4, 0.4, 0, 0.2, 0, STONE).box(0.14, 1.5, 0.14, 0, 1.1, 0, STONE2).box(0.5, 0.5, 0.5, 0, 2, 0, 0x3a2a1c).box(0.6, 0.2, 0.6, 0, 2.3, 0, GILT, { tx: 0.2, tz: 0.2 }); g.lit.box(0.54, 0.4, 0.54, 0, 2, 0, LIT); });
  for (const s of stalls) put(s.x, s.y, s.a + 90, g => mat(g, s.seed, s.brolly));
  put(FIRE.x, FIRE.y, FIRE.turn, lamps);
}
/** The people: at the stalls and before Annapurna, and along the streets. They are only seen: nobody meets them. */
function people(X: number, Y: number, up: number, into: THREE.Group, stalls: Stall[], lines: XY[][], sills: number[][]) {
  const g = new THREE.Group(); g.position.set(X, up, Y); into.add(g); const c = crowd(g, []), L = ['man', 'kurta_woman', 'student', 'sari_woman', 'newar_woman', 'old_man', 'trekker', 'man', 'old_woman', 'porter', 'office_worker', 'coat_woman', 'monk', 'kurta_woman'], road = (i: number, back = false) => { const l = lines[i].filter(p => Math.hypot(p[0], p[1]) < 32); return back ? l.slice().reverse() : l; };
  // (in by one street, across the square, and out by another)
  ([[3, [-3.4, 1.7], [0.4, 0.9], [4, -1.2], 0], [5, [-2.9, -2.6], [-2.3, 0.5], [3, 2.6], 2], [4, [-3.8, -2], [-2.2, 0.5], [3.4, 1.2], 1], [3, [-3.2, 2.2], [-2.4, -2.2], [-2, -4], 5]] as [number, XY, XY, XY, number][]).forEach(([a, p, q, r, e], i) => c.walk([...road(a, true), p, q, r, ...road(e)], [...L.slice(i * 3), ...L.slice(0, i * 3)], false, 2));
  const sell = ['veg_seller', 'newar_woman', 'shopkeeper', 'sari_woman', 'old_woman']; let n = 0;
  for (const [x, y, a, m] of ISLES) { const d = dir(a + 90), o = dir(a); for (let i = 0; i < m; i++) { const p = add([x, y], d, (i - (m - 1) / 2) * 1.45), b = add(p, o, 0.8), f = add(p, o, -0.9 - 0.2 * (i % 2)); c.add(sell[n++ % 5], b[0], b[1], Math.atan2(o[1], -o[0]), 0, 'cross'); c.add(L[(n * 5) % 12], f[0], f[1], Math.atan2(-o[1], o[0])); if (n % 2) { const h = add(f, d, 0.55); c.add(L[(n * 3 + 1) % 12], h[0], h[1], Math.atan2(-o[1], o[0]) + 0.3); } } }
  for (const s of stalls.slice(ISLES.reduce((a, q) => a + q[3], 0))) { const o = dir(s.a), b = add([s.x, s.y], o, 0.72), f = add([s.x, s.y], o, -0.85); c.add(sell[n++ % 5], b[0], b[1], Math.atan2(o[1], -o[0]), 0, 'cross'); if (n % 2) c.add(L[(n * 5) % 12], f[0], f[1], Math.atan2(-o[1], o[0])); }
  for (const [x, y] of [[-1.9, 1.8], [-1.2, 1.5], [-0.5, 1.8], [-1.6, 1], [-0.9, 0.9], [-2.4, 1.2]]) c.add(['worshipper', 'sari_woman', 'kurta_woman', 'old_woman'][n++ % 4], x, y + 0.5, -Math.PI / 2, 0, '', 'pray');
  c.ticks.push(pigeonsOf(g, X, Y, sills), ...waiting(g)); c.ticks.push(palanquin(g, c, lines));
  c.add('old_man', -4.5, 1, 0, 0, 'cross'); c.add('old_man', -4.5, 0.2, 0, 0, 'cross'); return c.done();
}
/** Draws one tile of it (drawtile.ts). */
export function asonTile(d: TileData, b: Build, lit: Build): undefined {
  const p = d.p as { mats?: Stall[]; square?: boolean; stalls?: Stall[]; walls?: Shown[]; stones?: number[][]; bricks?: Bricks[]; tops?: (Top & { seed: number; colour: number })[] }, k: Ink = { b: new Ground(), lit: new Ground() };
  for (const s of p.mats ?? []) { const g = { b: new Ground(), lit: new Ground() }; mat(g, s.seed, s.brolly); putInto(k.b, g.b, s.x * U, 0, s.y * U, ((s.a + 90) * Math.PI) / 180); }
  if (p.square) square(k, p.stalls!); for (const s of p.stones ?? []) stone(k, s); for (const g of p.bricks ?? []) bricked(k, g); for (const h of p.walls ?? []) walls(k, h); for (const r of p.tops ?? []) roofed(k, r);
  b.absorb(k.b, 1 / U, d.x, d.z, d.y); lit.absorb(k.lit, 1 / U, d.x, d.z, d.y);
}
/** Its people. What comes back moves them. */
export function asonPeople(w: World, z: Zone, into: THREE.Group): (time: number) => void {
  const p = z.params as unknown as { x: number; y: number; stalls: Stall[]; lines: XY[][]; sills: number[][] }, c = people(p.x, p.y, w.ground, into, p.stalls, p.lines, p.sills); let last = -1; return t => { const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t; c.update(dt, t); };
}
