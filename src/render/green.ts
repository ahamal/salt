// What grows in the city: trees of a few kinds, and the small fields behind the houses of its newer parts. Told in a few numbers each and drawn from those, tile by tile (map/tiles.ts). Sizes are in blocks.
import { Build } from './art/shapes';
import { addTile, type TileData } from '../map/tiles';
import type { GameMap } from '../sim/gamemap';
import type { PlanShape } from '../map/plan';

type P = [number, number];
/** round: a broad-leaved tree. pine. bloom: jacaranda, mauve, as along Durbar Marg. pipal: the great fig of squares and resting places. bush. */
export type Plant = 'round' | 'pine' | 'bloom' | 'pipal' | 'bush';
export interface Tree { x: number; y: number; /** How high the ground is there. */ up?: number; /** How large, 1 being as usual. */ size?: number; kind: Plant }
export type Crop = 'mustard' | 'paddy' | 'greens' | 'bare';
export interface Field { /** Four corners; the rows run from the first to the second. */ q: P[]; crop: Crop }
/** What stands about in a park: an iron rail with brick posts (from, to), a double lamp on a black post, a bench, a round or long bed of flowers in brick, a fountain, an arch grown over with bougainvillea, a white post with a chain, a bed of stones with a shrine under a tree. */
export type ThingKind = 'rail' | 'lamp' | 'bench' | 'bed' | 'fountain' | 'arch' | 'board' | 'platform' | 'hedge' | 'swing' | 'stripe' | 'pole' | 'boards' | 'washing' | 'tulsi' | 'hay' | 'pots' | 'pump';
/** Where, which way it lies (degrees), and how long or how large it is. */
export type Standing = [kind: ThingKind, x: number, y: number, lies?: number, size?: number];
/** A stair of stone: its middle, which way it climbs, how long and wide it is, from what height to what, and whether a rail runs up the middle of it. */
export type Steps = [x: number, y: number, climbs: number, long: number, wide: number, from: number, to: number, rail?: number];
export interface GreenTile { steps?: Steps[]; things?: [k: number, x: number, y: number, a: number, s: number][];  trees: [x: number, y: number, up: number, size: number, kind: number, seed: number][]; fields: { q: P[]; c: number }[] }
const KINDS: Plant[] = ['round', 'pine', 'bloom', 'pipal', 'bush'], CROPS: Crop[] = ['mustard', 'paddy', 'greens', 'bare'];
const LEAF = [[0x55803c, 0x648f45, 0x4a7436], [0x3f6a3c, 0x38603a, 0x487443], [0xa085c8, 0xb397d6, 0x8d73b8], [0x4c7a3a, 0x5b8a42, 0x416a33], [0x5f8a44, 0x6d9650, 0x537c3c]], BARK = 0x6b5340;
const some = (s: number, k: number) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
function tree(b: Build, [x, y, up, z, k, s]: GreenTile['trees'][number], far: boolean) {
  const C = LEAF[k], c = (i: number) => C[Math.floor(some(s, i) * 3)], ry = some(s, 1) * 6.28;
  if (k === 4) { b.lump(0.62 * z, 0.5 * z, x, up + 0.2 * z, y, c(2), { ry }); if (!far) b.lump(0.44 * z, 0.38 * z, x + 0.28 * z, up + 0.16 * z, y + 0.1 * z, c(3), { ry: ry + 1 }); return; }
  if (k === 1) { const h = 2.9 * z; if (!far) b.prism(5, 0.16 * z, h * 0.4, x, up + h * 0.18, y, BARK); for (let i = 0; i < (far ? 1 : 4); i++) { const t = far ? 1 : 1 - i * 0.2; b.prism(6, (1.5 - i * 0.32) * z, far ? h * 0.8 : 0.85 * z, x, up + (far ? h * 0.55 : 0.75 * z + i * 0.58 * z), y, c(i), { ry: ry + i, tx: far ? 0.1 : 0.25 * t, tz: far ? 0.1 : 0.25 * t }); } return; }
  const big = k === 3, tall = (big ? 1.5 : 1.15) * z, wide = (big ? 3.6 : 1.55) * z;
  b.prism(far ? 4 : 6, (big ? 0.5 : 0.17) * z, tall + 0.3 * z, x, up + tall / 2, y, BARK, { ry });
  if (far) { b.lump(wide * 1.1, wide * 0.72, x, up + tall + wide * 0.22, y, c(2), { ry }); return; }
  b.lump(wide * 0.86, wide * 0.7, x, up + tall + wide * 0.3, y, c(2), { ry });
  const n = big ? 7 : 4; for (let i = 0; i < n; i++) { const a = ry + (i / n) * 6.28, r = wide * (0.3 + 0.07 * some(s, i + 5)), d = wide * (0.5 + 0.16 * some(s, i + 9)); b.lump(d, d * 0.74, x + Math.cos(a) * r, up + tall + wide * (0.08 + 0.16 * some(s, i + 13)), y + Math.sin(a) * r, c(i + 3), { ry: a }); if (big && i % 2) b.prism(5, 0.16 * z, 1.1 * z, x + Math.cos(a) * r * 0.5, up + tall * 0.92, y + Math.sin(a) * r * 0.5, BARK, { rz: -Math.cos(a) * 0.7, rx: Math.sin(a) * 0.7 }); }
}
const THINGS: ThingKind[] = ['rail', 'lamp', 'bench', 'bed', 'fountain', 'arch', 'board', 'platform', 'hedge', 'swing', 'stripe', 'pole', 'boards', 'washing', 'tulsi', 'hay', 'pots', 'pump'], IRON = 0x2a2d30, FLOWERS = [0xd8304e, 0xf0a020, 0xf4efe2, 0xd8508a, 0xe8c22e];
function thing(b: Build, [k, x, y, a, s]: NonNullable<GreenTile['things']>[number], far: boolean) {
  const g = new Build(), what = THINGS[k]; if (far && what !== 'platform' && what !== 'hedge' && what !== 'arch' && what !== 'stripe' && what !== 'hay') return;
  if (what === 'rail') { const n = Math.max(1, Math.round(s / 1.5)); for (let i = 0; i <= n; i++) g.box(0.16, 0.62, 0.16, -s / 2 + (s * i) / n, 0.31, 0, 0xa9543d).box(0.2, 0.05, 0.2, -s / 2 + (s * i) / n, 0.64, 0, 0xd8d0c0); for (const h of [0.16, 0.5]) g.box(s, 0.035, 0.035, 0, h, 0, IRON); const m = Math.round(s / 0.16); for (let i = 0; i < m; i++) g.box(0.02, 0.36, 0.02, -s / 2 + (s * (i + 0.5)) / m, 0.33, 0, IRON); }
  else if (what === 'lamp') { g.prism(6, 0.16, 0.14, 0, 0.07, 0, IRON).prism(6, 0.06, 1.7, 0, 0.9, 0, IRON).box(0.62, 0.035, 0.035, 0, 1.66, 0, IRON); for (const e of [-1, 1]) g.prism(8, 0.15, 0.2, e * 0.3, 1.8, 0, 0xfff2cc).prism(8, 0.18, 0.05, e * 0.3, 1.92, 0, IRON, { tx: 0.4, tz: 0.4 }); }
  else if (what === 'stripe') g.box(s, 0.012, 0.36, 0, 0.024, 0, 0xf0ece0);
  else if (what === 'pole') { g.prism(6, 0.07, 3.2, 0, 1.6, 0, 0xe4e6e8).prism(6, 0.12, 0.1, 0, 3.24, 0, 0xe0b23c); }
  else if (what === 'boards') { const C = [0x1f5fa8, 0xc92a2a, 0x2b7f48, 0xf0c030, 0xf4efe2]; for (const e of [-1, 1]) g.box(0.08, 2.2, 0.08, e * s * 0.45, 1.1, 0, 0x6a7076); g.box(s, 1.1, 0.07, 0, 2, 0, C[Math.round(s * 7 + x) % 5]).box(s * 0.8, 0.12, 0.03, 0, 2.2, 0.05, 0xf4efe2).box(s * 0.56, 0.08, 0.03, 0, 1.95, 0.05, 0xf4efe2); }
  else if (what === 'washing') { const C = [0xc0392b, 0xf4efe2, 0x2a6fc0, 0xe0a82c, 0x7a2f6a, 0x2f7a5a, 0xd8508a]; for (const e of [-1, 1]) g.prism(5, 0.06, 1.15, e * 0.95, 0.57, 0, 0x8a6a44); g.box(1.9, 0.015, 0.015, 0, 1.1, 0, 0xd8d2c4); for (let i = 0; i < 5; i++) { const q = Math.round(x * 3 + y * 5 + i * 3), h = 0.34 + 0.1 * (q % 4); g.box(0.28, h, 0.025, -0.74 + i * 0.37, 1.09 - h / 2, 0, C[((q % 7) + 7) % 7], { rx: 0.08 * ((i % 3) - 1) }); } }
  else if (what === 'tulsi') g.box(0.62, 0.14, 0.62, 0, 0.07, 0, 0x9a958a).box(0.46, 0.42, 0.46, 0, 0.35, 0, 0xb5502f).box(0.54, 0.08, 0.54, 0, 0.58, 0, 0xf0c040).box(0.18, 0.22, 0.02, 0, 0.34, 0.24, 0x2a1a14).lump(0.1, 0.1, 0, 0.3, 0.25, 0xe0562a).lump(0.36, 0.4, 0, 0.82, 0, 0x4f8a3c).lump(0.24, 0.24, 0.1, 0.98, 0.04, 0x5f9a48);
  else if (what === 'hay') { g.prism(9, 1.2, 0.8, 0, 0.4, 0, 0xd8b45a, { tx: 1.05, tz: 1.05 }).prism(9, 1.34, 0.7, 0, 1.12, 0, 0xcba548, { tx: 0.12, tz: 0.12 }); if (!far) g.prism(5, 0.06, 0.4, 0, 1.55, 0, 0x6a4a30); }
  else if (what === 'pots') for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.36; g.prism(7, 0.24, 0.22, u, 0.11, 0, 0xa8553c, { tx: 1.2, tz: 1.2 }).lump(0.32, 0.3, u, 0.34, 0, i % 2 ? 0x4f8a3c : 0x5f9a48); if (i % 2) g.lump(0.12, 0.1, u + 0.05, 0.48, 0.04, FLOWERS[(i + Math.abs(Math.round(x))) % 5]); }
  else if (what === 'pump') g.box(0.9, 0.06, 0.9, 0, 0.03, 0, 0x9a958a).prism(7, 0.16, 0.7, 0, 0.38, 0, 0x2f6a4a).box(0.3, 0.06, 0.06, 0.15, 0.56, 0, 0x2f6a4a).box(0.05, 0.05, 0.6, -0.02, 0.8, -0.16, 0x3a3f44, { rx: -0.5 }).prism(8, 0.34, 0.26, 0.3, 0.19, 0, 0xc8782e, { tx: 1.2, tz: 1.2 });
  else if (what === 'bench') { for (let i = 0; i < 3; i++) g.box(0.9, 0.03, 0.07, 0, 0.24, -0.1 + i * 0.09, 0x8a5a34); g.box(0.9, 0.06, 0.03, 0, 0.36, -0.16, 0x8a5a34).box(0.9, 0.06, 0.03, 0, 0.45, -0.17, 0x8a5a34); for (const e of [-1, 1]) g.box(0.05, 0.24, 0.28, e * 0.38, 0.12, -0.02, IRON).box(0.05, 0.28, 0.04, e * 0.38, 0.36, -0.15, IRON); }
  else if (what === 'bed') { const n = 12; for (let i = 0; i < n; i++) { const t = (i / n) * 6.283; g.box(s * 0.56, 0.2, 0.14, Math.cos(t) * s, 0.1, Math.sin(t) * s, i % 2 ? 0xa9543d : 0xb5654a, { ry: -t + Math.PI / 2 }); } g.prism(12, s * 1.9, 0.14, 0, 0.07, 0, 0x5a4a34); for (let i = 0; i < 16; i++) { const t = i * 2.4, r = s * 0.8 * Math.sqrt(i / 16); g.lump(0.26, 0.2, Math.cos(t) * r, 0.2, Math.sin(t) * r, i % 3 ? FLOWERS[(i >> 1) % 5] : 0x4f8a3c); } }
  else if (what === 'fountain') { g.prism(14, s * 2, 0.34, 0, 0.17, 0, 0xd8d0c0).prism(14, s * 1.8, 0.02, 0, 0.345, 0, 0x4fa8b8).prism(10, s * 0.4, 0.5, 0, 0.5, 0, 0xe8e2d4).prism(12, s * 0.9, 0.1, 0, 0.78, 0, 0xe8e2d4, { tx: 1.2, tz: 1.2 }).prism(12, s * 0.9, 0.02, 0, 0.84, 0, 0x6fc0cc).prism(8, s * 0.2, 0.3, 0, 0.98, 0, 0xe8e2d4).lump(0.16, 0.3, 0, 1.24, 0, 0xd8f0f4); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; g.box(0.03, 0.4, 0.03, Math.cos(t) * s * 0.55, 0.62, Math.sin(t) * s * 0.55, 0xd8f0f4, { rz: Math.cos(t) * 0.3, rx: -Math.sin(t) * 0.3 }); } }
  else if (what === 'arch') { for (const e of [-1, 1]) g.box(0.3, 1.5, 0.3, (e * s) / 2, 0.75, 0, 0xe6ddc8).box(0.38, 0.1, 0.38, (e * s) / 2, 1.5, 0, 0xc8bda4); g.box(s + 0.3, 0.28, 0.24, 0, 1.68, 0, 0xe6ddc8); if (!far) { g.box(s * 0.7, 0.24, 0.04, 0, 1.68, 0.14, 0x1f4f8a).box(s * 0.56, 0.06, 0.02, 0, 1.69, 0.17, 0xf4efe2); for (let i = 0; i < 12; i++) g.lump(0.44, 0.3, -s / 2 + (s * i) / 11, 1.9 + 0.1 * Math.sin(i * 2), 0, i % 3 ? 0xd83a7a : 0x4f8a3c, { ry: i }); } }
  else if (what === 'board') g.box(0.05, 0.9, 0.05, -0.34, 0.45, 0, IRON).box(0.05, 0.9, 0.05, 0.34, 0.45, 0, IRON).box(0.9, 0.42, 0.05, 0, 0.9, 0, 0x1f4f8a).box(0.7, 0.05, 0.02, 0, 0.98, 0.035, 0xf4efe2).box(0.5, 0.04, 0.02, 0, 0.86, 0.035, 0xf4efe2);
  else if (what === 'platform') { for (let i = 0; i < 2; i++) g.prism(10, (s - i * 0.3) * 2, 0.22, 0, 0.11 + i * 0.2, 0, i ? 0xa9543d : 0x9a958a); if (!far) { g.prism(10, (s - 0.42) * 2, 0.03, 0, 0.425, 0, 0xb5b0a4); g.box(0.3, 0.42, 0.26, 0, 0.62, s * 0.62, 0xa9543d).box(0.16, 0.24, 0.02, 0, 0.6, s * 0.62 + 0.14, 0x2a1a14).lump(0.1, 0.12, 0, 0.56, s * 0.62 + 0.15, 0xe0562a).box(0.4, 0.05, 0.36, 0, 0.84, s * 0.62, 0xc8bda4); } }
  else if (what === 'hedge') g.box(s, 0.5, 0.42, 0, 0.25, 0, 0x4a7a3a, { tx: 0.98, tz: 0.8 }).box(s * 0.98, 0.06, 0.32, 0, 0.5, 0, 0x5b8c46);
  else { for (const e of [-1, 1]) g.box(0.06, 1.5, 0.06, e * 0.7, 0.72, 0.3, 0xd8502a, { rx: 0.35 }).box(0.06, 1.5, 0.06, e * 0.7, 0.72, -0.3, 0xd8502a, { rx: -0.35 }); g.box(1.5, 0.06, 0.06, 0, 1.4, 0, 0x2a6fc0); for (const e of [-1, 1]) g.box(0.02, 0.9, 0.02, e * 0.3 - 0.1, 0.95, 0, IRON).box(0.02, 0.9, 0.02, e * 0.3 + 0.1, 0.95, 0, IRON).box(0.26, 0.04, 0.14, e * 0.3, 0.48, 0, 0xe8b020); }
  const t = (-a * Math.PI) / 180, c = Math.cos(t), n = Math.sin(t), P = g.raw.pos; for (let i = 0; i < P.length; i += 3) { const u = P[i], v = P[i + 2]; P[i] = u * c + v * n; P[i + 2] = -u * n + v * c; } b.absorb(g, 1, x, 0, y);
}
function steps(b: Build, [x, y, a, L, W, lo, hi, rail]: Steps, far: boolean) {
  const g = new Build(), n = far ? 4 : Math.max(3, Math.round((hi - lo) / 0.13)); for (let i = 0; i < n; i++) { const h = ((hi - lo) * (i + 1)) / n; g.box(L / n + 0.01, h + (far ? 0 : 0.02), W, -L / 2 + (L * (i + 0.5)) / n, lo + h / 2, 0, i % 2 ? 0xb9b2a2 : 0xaaa393); }
  if (!far) { const up = Math.atan2(hi - lo, L), l = Math.hypot(L, hi - lo); for (const e of [-1, 1]) g.box(l, 0.22, 0.2, 0, (lo + hi) / 2 + 0.06, e * (W / 2 + 0.06), 0xd8d2c4, { rz: up }); if (rail) { g.box(l, 0.04, 0.04, 0, (lo + hi) / 2 + 0.52, 0, 0x8f989c, { rz: up }); const m = Math.round(L / 1.2); for (let i = 0; i <= m; i++) g.box(0.04, 0.5, 0.04, -L / 2 + (L * i) / m, lo + ((hi - lo) * i) / m + 0.27, 0, 0x8f989c); } }
  const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), P = g.raw.pos; for (let i = 0; i < P.length; i += 3) { const u = P[i], v = P[i + 2]; P[i] = u * c - v * s; P[i + 2] = u * s + v * c; } b.absorb(g, 1, x, 0, y);
}
const SOIL = [0x7d8a45, 0x7f9a4c, 0x7a6a4a, 0x8a7350], ROW = [0xe2c33a, 0x8fb455, 0x4f7f3c, 0x7a6244], ROW2 = [0xd4b02e, 0x9dbf5f, 0x5f8f48, 0x826a4a], HIGH = [0.3, 0.16, 0.2, 0.08], WIDE = [0.5, 0.3, 0.46, 0.5];
function field(b: Build, f: GreenTile['fields'][number], far: boolean) {
  const [A, B, C, D] = f.q, c = f.c, at = (u: number, v: number): P => { const p = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], q = [D[0] + (C[0] - D[0]) * u, D[1] + (C[1] - D[1]) * u]; return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]; }, long = Math.hypot(B[0] - A[0], B[1] - A[1]), deep = Math.hypot(D[0] - A[0], D[1] - A[1]), lie = -Math.atan2(B[1] - A[1], B[0] - A[0]);
  const plot = (u0: number, v0: number, u1: number, v1: number, z: number, col: number) => { const a = at(u0, v0), d = at(u0, v1), e = at(u1, v1), g = at(u1, v0); b.quad(a[0], z, a[1], d[0], z, d[1], e[0], z, e[1], g[0], z, g[1], col); };
  // (a low bank of earth round it, and the crop in rows)
  if (far) { const m = at(0.5, 0.5); b.box(long, HIGH[c] * 0.8, deep, m[0], HIGH[c] * 0.4, m[1], ROW[c], { ry: lie }); return; }
  plot(0, 0, 1, 1, 0.045, SOIL[c]); const n = Math.max(2, Math.floor((deep - 0.3) / WIDE[c]));
  for (let i = 0; i < n; i++) { const v = (0.15 + (i + 0.5) * ((deep - 0.3) / n)) / deep, m = at(0.5, v); b.box(long - 0.34, HIGH[c], WIDE[c] * 0.56, m[0], HIGH[c] / 2 + 0.03, m[1], i % 2 ? ROW[c] : ROW2[c], { ry: lie, tx: 1, tz: 0.55 }); }
  for (const [u, v, L, r] of [[0.5, 0, long, 0], [0.5, 1, long, 0], [0, 0.5, deep, 1], [1, 0.5, deep, 1]] as const) { const m = at(u, v); b.box(L + 0.12, 0.12, 0.16, m[0], 0.06, m[1], 0x7a6a4c, { ry: lie + (r ? Math.PI / 2 : 0), tx: 1, tz: 0.6 }); }
}
function draw(d: TileData, b: Build, far: boolean) { const p = d.p as GreenTile, k = new Build(); for (const t of p.trees) tree(k, t, far); for (const f of p.fields) field(k, f, far); for (const t of p.things ?? []) thing(k, t, far); for (const t of p.steps ?? []) steps(k, t, far); b.absorb(k, 1, d.x, d.z, d.y); }
export const greenTile = (d: TileData, b: Build, shade: Build) => { draw(d, b, false); draw(d, shade, true); return 0; };
export const greenLight = (d: TileData) => { const b = new Build(); draw(d, b, true); return b; };

/** Put them on a map that is being built: as tiles, drawn when somebody comes near. X, Y: where their nought is. */
export function plant(map: GameMap, trees: Tree[], fields: Field[], X: number, Y: number, things: Standing[] = [], stairs: Steps[] = []) {
  const by = new Map<string, { a: number; b: number; p: GreenTile }>(), T = 24, r = (v: number) => Math.round(v * 100) / 100, of = (x: number, y: number) => { const a = Math.floor((x + X) / T) * T, b = Math.floor((y + Y) / T) * T, k = `${a},${b}`; let t = by.get(k); if (!t) by.set(k, t = { a, b, p: { trees: [], fields: [] } }); return t; };
  trees.forEach((t, i) => { const o = of(t.x, t.y); o.p.trees.push([r(t.x + X - o.a), r(t.y + Y - o.b), r(t.up ?? 0), r(t.size ?? 1), KINDS.indexOf(t.kind), i % 997]); });
  for (const f of fields) { const o = of(f.q[0][0], f.q[0][1]); o.p.fields.push({ q: f.q.map(p => [r(p[0] + X - o.a), r(p[1] + Y - o.b)]), c: CROPS.indexOf(f.crop) }); }
  for (const [k, x, y, a = 0, size = 1] of things) { const o = of(x, y); (o.p.things ??= []).push([THINGS.indexOf(k), r(x + X - o.a), r(y + Y - o.b), a, size]); }
  for (const [x, y, ...q] of stairs) { const o = of(x, y); (o.p.steps ??= []).push([r(x + X - o.a), r(y + Y - o.b), ...q.map(v => r(v!))] as unknown as Steps); }
  for (const t of by.values()) addTile(map, { kind: 'green', x: t.a, y: t.b, z: map.world.ground, p: t.p }, t.a + T / 2, t.b + T / 2, T * 0.7);
}
/** What stops somebody: their trunks. */
export const trunks = (trees: Tree[]): PlanShape[] => trees.filter(t => t.kind !== 'bush').map((t, i) => ({ id: `t${i}`, kind: 'tree', x: Math.round(t.x * 64) / 64, y: Math.round(t.y * 64) / 64, w: 0, h: 0, skinned: true, ...(t.up ? { from: Math.round(t.up * 64) / 64 } : {}) }));
/** And what stands in the parks: a rail bars the way, a bench and a bed are climbed over. */
const HIGH_: Partial<Record<ThingKind, number>> = { rail: 0.62, bench: 0.24, bed: 0.2, fountain: 0.5, hedge: 0.5, platform: 0.42, lamp: 1.8, board: 0.9, pole: 3, tulsi: 0.6, hay: 1.2, pump: 0.6 };
export const inTheWay = (things: Standing[]): PlanShape[] => things.flatMap(([k, x, y, a = 0, s = 1], i): PlanShape[] => { const high = HIGH_[k]; if (!high) return []; const [w, h] = k === 'rail' || k === 'hedge' ? [s, k === 'rail' ? 0.16 : 0.4] : k === 'bench' ? [0.9, 0.3] : k === 'lamp' || k === 'pole' ? [0.14, 0.14] : k === 'board' ? [0.9, 0.1] : k === 'tulsi' || k === 'pump' ? [0.5, 0.5] : k === 'hay' ? [1, 1] : [s * 1.8, s * 1.8]; return [{ id: `th${i}`, kind: 'building', in: 'Parks', x: x - w / 2, y: y - h / 2, w, h, turn: a, high, colour: 'stone', skinned: true, top: k === 'platform' || k === 'bench' || k === 'bed' ? 'walk' : 'off' }]; });
