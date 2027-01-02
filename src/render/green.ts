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
export interface GreenTile { trees: [x: number, y: number, up: number, size: number, kind: number, seed: number][]; fields: { q: P[]; c: number }[] }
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
function draw(d: TileData, b: Build, far: boolean) { const p = d.p as GreenTile, k = new Build(); for (const t of p.trees) tree(k, t, far); for (const f of p.fields) field(k, f, far); b.absorb(k, 1, d.x, d.z, d.y); }
export const greenTile = (d: TileData, b: Build, shade: Build) => { draw(d, b, false); draw(d, shade, true); return 0; };
export const greenLight = (d: TileData) => { const b = new Build(); draw(d, b, true); return b; };

/** Put them on a map that is being built: as tiles, drawn when somebody comes near. X, Y: where their nought is. */
export function plant(map: GameMap, trees: Tree[], fields: Field[], X: number, Y: number) {
  const by = new Map<string, { a: number; b: number; p: GreenTile }>(), T = 24, r = (v: number) => Math.round(v * 100) / 100, of = (x: number, y: number) => { const a = Math.floor((x + X) / T) * T, b = Math.floor((y + Y) / T) * T, k = `${a},${b}`; let t = by.get(k); if (!t) by.set(k, t = { a, b, p: { trees: [], fields: [] } }); return t; };
  trees.forEach((t, i) => { const o = of(t.x, t.y); o.p.trees.push([r(t.x + X - o.a), r(t.y + Y - o.b), r(t.up ?? 0), r(t.size ?? 1), KINDS.indexOf(t.kind), i % 997]); });
  for (const f of fields) { const o = of(f.q[0][0], f.q[0][1]); o.p.fields.push({ q: f.q.map(p => [r(p[0] + X - o.a), r(p[1] + Y - o.b)]), c: CROPS.indexOf(f.crop) }); }
  for (const t of by.values()) addTile(map, { kind: 'green', x: t.a, y: t.b, z: map.world.ground, p: t.p }, t.a + T / 2, t.b + T / 2, T * 0.7);
}
/** What stops somebody: their trunks. */
export const trunks = (trees: Tree[]): PlanShape[] => trees.filter(t => t.kind !== 'bush').map((t, i) => ({ id: `t${i}`, kind: 'tree', x: Math.round(t.x * 64) / 64, y: Math.round(t.y * 64) / 64, w: 0, h: 0, skinned: true, ...(t.up ? { from: Math.round(t.up * 64) / 64 } : {}) }));
