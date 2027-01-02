// The real houses of an accurate area (render/areas), a tile at a time, by the very code that draws them on /places.html: for the places that stand whole in the city (map/whole.ts). Measures are in metres from the middle of the area.
import { Build } from './art/shapes';
import { B, M, inPoly, modern } from './areas/engine';
import { town } from './basantapur/square';
import { plain } from './patan/square';
import { rnd, U } from './basantapur/kit';
import type { TileData } from '../map/tiles';
import * as THREE from 'three';

/** `k`: new and large, new, old, or old and plain. `i`: its number in the area, which says what it looks like. `z`: how high it stands, in drawing units. */
export interface RealHouse { p: number[][]; f: number; i: number; k: 'W' | 'm' | 't' | 'p'; n: boolean; z?: number; /** Storeys' height in drawing units and colour, where the area says so itself. */ H?: number; c?: string }
export interface RealTile { h: RealHouse[]; /** Outlines of what stands next to them. */ by: number[][][] }
export const highOf = (h: RealHouse) => h.H ?? (h.k === 'W' || h.k === 'm' ? h.f * 1.4 + 0.5 : h.f * 1.42 + 0.1);
export function realTile(d: TileData, b: Build, lit: Build): number {
  const p = d.p as RealTile, all = [...p.h.map(h => h.p), ...p.by], built = (x: number, y: number) => all.some(q => inPoly(q, x, y)), builtB = (x: number, y: number) => built(x / B, y / B);
  for (const h of p.h) {
    const t = { b: new Build(), lit: new Build() }, sd = h.i * 7 + 3, q = h.p.map(v => [v[0] * B, v[1] * B]);
    if (h.k === 'W' || h.k === 'm') modern(t, h.p, h.f, sd, built, h.n, h.k === 'W', true); else if (h.k === 't') town(t, { p: q, h: 0, c: h.c ?? ['brick', 'white', 'brick', 'house', 'house', 'brick'][h.i % 6] }, h.i, builtB, { H: highOf(h), tiled: rnd(h.i, 8) < 0.5 }); else plain(t, q, highOf(h), sd, builtB);
    b.absorb(t.b, 1 / U, d.x, d.z + (h.z ?? 0) / U, d.y); lit.absorb(t.lit, 1 / U, d.x, d.z + (h.z ?? 0) / U, d.y);
  }
  return 0;
}
const WALL: Record<string, number> = { brick: 0xa9583f, white: 0xe6dfd0, house: 0xc8a07a }, PAINT = [0xe8dcc4, 0xd9c3a4, 0xf0ebe0, 0xe6c3a0, 0xcfd8cc, 0xe0b8a8, 0xb7694e, 0xc77a5a, 0xd8d2c6, 0xe9d39a, 0xc9d3dc, 0xb7694e];
export function realLight(d: TileData): Build {
  const k = new Build(); for (const h of (d.p as RealTile).h) { const H = highOf(h), z = h.z ?? 0, c = h.k === 't' ? WALL[h.c ?? ['brick', 'white', 'brick', 'house', 'house', 'brick'][h.i % 6]] ?? 0xb08a6a : h.k === 'p' ? 0xa9684e : PAINT[(h.i * 7 + 3) % 12], a = THREE.ShapeUtils.area(h.p.map(q => new THREE.Vector2(q[0], q[1]))), p = a > 0 ? h.p.slice().reverse() : h.p;
    p.forEach((q, i) => { const r = p[(i + 1) % p.length]; k.quad(q[0] * M, z, q[1] * M, r[0] * M, z, r[1] * M, r[0] * M, z + H, r[1] * M, q[0] * M, z + H, q[1] * M, c); });
    for (const t of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), [])) { const P = t.map(i => [p[i][0] * M, z + H, p[i][1] * M]), up = (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) > 0; k.tri(P[0], up ? P[1] : P[2], up ? P[2] : P[1], h.k === 't' && rnd(h.i, 8) < 0.5 ? 0xa05c42 : 0xaaa396); } }
  const o = new Build(); o.absorb(k, 1 / U, d.x, d.z, d.y); return o;
}
