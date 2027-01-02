// The ordinary houses of the city: most of what one passes, and nothing one stops at. A house is told in one short line (its outline, which sides can be seen and from where, how high, how many floors, its colour), and drawn from that
// with one small set of parts to a quarter (SETS). About a thousand triangles near, some fifty from afar. Sizes are in drawing units, U to a block.
import * as THREE from 'three';
import { Fr } from './wall';
import { Build } from './art/shapes';
import { U, type Ink } from './basantapur/kit';
import type { TileData } from '../map/tiles';
import type { XY } from '../map/ason';
import { PITCH, RIM, SHEET } from '../map/rooftops';
import type { Trade } from '../map/ason';
import { front as trading } from './ason';
import { bay, over } from './asontrades';

/** `on`: a letter to each side of its outline, for the wall from that corner to the next: s a street, q a square, g a gully, b seen only from behind, . not seen at all. `m`: the way in from its front. `r`: its roof, flat unless it says t for tiles or m for metal sheets. */
export interface PlainHouse { q: XY[]; on: string; h: number; f: number; c: number; s: number; m: XY; r?: 't' | 'm'; /** Something on its roof: a stair room, or a stair room and a tank. */ up?: 1 | 2; /** What its shop sells, where a street has its own trades: then its front is drawn as Ason's are (ason.ts). */ t?: Trade }
export interface PlainTile { set: string; houses: PlainHouse[] }
/** What the houses of a quarter are made of: wall colours, the frames of windows, what is behind them, the line under each floor, doors, shop boards and awnings, tiles, terraces, sheets. `tall`: how high a floor is. */
export interface Set_ { walls: number[]; frame: number; pane: number[]; line: number; door: number[]; board: number[]; awning: number[]; tile: number[]; deck: number[]; sheet: number[]; tall: number; wide: number; high: number; gap: number; arcade?: boolean; /** Brick laid in courses and carved windows, where its shops have trades of their own. */ carved?: boolean }
const OLD: Set_ = { walls: [0xb9694e, 0xe9e0cd, 0xd9b98a, 0x9c5640, 0x9fb3a6], frame: 0x4a3022, pane: [0x241a14, 0x2f5f58], line: 0x5c3b27, door: [0x5a3424, 0x2f5f58], board: [0x2f5f58, 0xb5452f, 0xf0e2c4, 0x3f4f7a], awning: [0xe0952f, 0xb5452f, 0xf0e2c4], tile: [0x9a6248, 0xa9704f, 0x8f5a44], deck: [0xb9ae9c, 0xc2b6a2, 0xaea596, 0xb89c82], sheet: [0x8795a0, 0x7d8b95, 0x9a7460], tall: 1.4, wide: 0.5, high: 0.74, gap: 1.25, carved: true };
/** Painted concrete and new brick, as round Thamel and along the newer streets: wider windows, flat roofs. */
const PAINTED: Set_ = { ...OLD, carved: false, walls: [0xdf9f86, 0xe6d8b6, 0xb5b1a7, 0xdc8450, 0xe4e0d6, 0xecd08a, 0xb0604a, 0xcf918c], frame: 0xefe6d4, pane: [0x2c3e48, 0x34505c], line: 0xd6cdbb, door: [0x6a4a34, 0x3f5a68], board: [0x1f5fa8, 0xc92a2a, 0x2b7f48, 0xf0c030, 0x5a2f8a], awning: [0xb83a2c, 0x2f6a4a, 0x3f6fa8], deck: [0xb5aea2, 0xa9a399, 0xbfb6a6], sheet: [0x6c8fb4, 0x8f979c, 0xa5503f], wide: 0.72, high: 0.78, gap: 1.45 };
/** New Road's fronts: white and cream, of one height near enough, with plain bands. */
const WHITE: Set_ = { ...PAINTED, walls: [0xe9e4d6, 0xe3d8bf, 0xd9d6cf, 0xe8dcc8], frame: 0xf6f2e8, line: 0xf6f2e8, pane: [0x33444e, 0x3c4f58], board: [0x8a1f24, 0x1f3f7a, 0x26262a, 0xc8922a], awning: [0x8a1f24, 0xc8922a, 0x2f5a4a], gap: 1.35, arcade: true };
/** Patan: redder brick than the old town's, little plaster, tiles on most roofs. */
const PATAN: Set_ = { ...OLD, walls: [0xa8553c, 0xb9694e, 0xc07a58, 0xe2d3b8], line: 0x4e2f20, tile: [0x9a5a42, 0xa9684c, 0x8a503c], door: [0x4a2c1e, 0x5a3424], board: [0x6a3a22, 0x8a5a2a, 0x2f5f58] };
/** Round the two great stupas: houses in the colours monasteries are painted in. */
const STUPA: Set_ = { ...PAINTED, walls: [0xf0e2c0, 0xe8b45a, 0xe9e4d6, 0xc9624a, 0xdba06a], frame: 0x8a2f28, line: 0xc8862a, board: [0x8a1f24, 0x1f4f8a, 0xc8922a], awning: [0xc8922a, 0x8a1f24, 0x2f6a8a] };
/** The newer parts on every side: houses in gardens, paler than round Thamel. */
const GARDEN: Set_ = { ...PAINTED, walls: [0xe8dcc4, 0xdcb49a, 0xd3d0c6, 0xe6cf9a, 0xc98a68, 0xb9c4b4] };
export const SETS: Record<string, Set_> = { old: OLD, painted: PAINTED, white: WHITE, patan: PATAN, stupa: STUPA, garden: GARDEN };

const near = (q: number, l: number[]) => l[((q % l.length) + l.length) % l.length];
function front(f: Fr, L: number, H: number, h: PlainHouse, S: Set_, on: string, z: number, main: boolean) {
  const c = near(h.c, S.walls), G = 1.62; f.q(0, 0, L, H, 0, c);
  if (h.t && on === 's' && L > 1.5 && h.f > 0 && S.carved) { trading({ b: f.b, lit: f.b }, f, L, H, h.f, c, h.s, h.t); return; }
  const n = Math.max(1, Math.floor(L / S.gap)), s = L / n, shop = on === 's' && L > 1.3 && h.f > 0, pane = near(h.s, S.pane);
  if (shop) {
    // a shop: dark inside, a counter of goods, a board over it, and on some an awning
    const k = Math.max(1, Math.round(L / 2)), w = L / k; if (h.t) { f.q(0, 0, L, G, 0.01, 0x5f3c2a); for (let i = 0; i < k; i++) bay({ b: f.b, lit: f.b }, f, w * (i + 0.5), w, h.t, h.s, i); for (let i = 0; i <= k; i++) f.box(Math.min(L - 0.07, Math.max(0.07, w * i)), G / 2, 0.05, 0.14, G, 0.14, S.frame); over(f, L, G, h.t, h.s); } else {
    f.q(0.1, 0, L - 0.1, G - 0.34, 0.02, 0x2c231f);
    for (let i = 0; i < k; i++) { const x = w * (i + 0.5), hot = near(h.s + i * 3, S.board); f.box(x, 0.34, 0.14, w * 0.8, 0.5, 0.24, near(h.s + i, [0xc89a5a, 0xb5765a, 0x8a9a6a, 0xd8c08a])); f.p(x, 1, w * 0.72, 0.42, near(h.s * 3 + i, [0xe8c078, 0xd9a860, 0xf2d9a0]), 0.032); void hot; }
    for (let i = 0; i <= k; i++) f.box(Math.min(L - 0.07, Math.max(0.07, w * i)), (G - 0.3) / 2, 0.05, 0.14, G - 0.3, 0.14, S.frame);
    f.box(L / 2, G - 0.16, 0.07, L - 0.1, 0.3, 0.1, near(h.s, S.board)); if (h.s % 3 === 0) { const a = near(h.s >> 2, S.awning); f.g([0.1, G - 0.5, 0.95], [L - 0.1, G - 0.5, 0.95], [L - 0.1, G - 0.3, 0.1], [0.1, G - 0.3, 0.1], a); f.q(0.1, G - 0.6, L - 0.1, G - 0.5, 0.95, a, 0.85); } }
    // (a walk before the shops, under a slab on square white pillars)
    if (S.arcade && L > 1.6 && h.f > 1) { f.box(L / 2, G + 0.06, 0.42, L, 0.14, 0.84, S.line); f.box(L / 2, G + 0.16, 0.8, L, 0.2, 0.08, S.frame); for (let i = 0; i <= k; i++) f.box(Math.min(L - 0.1, Math.max(0.1, w * i)), G / 2, 0.74, 0.2, G, 0.2, S.frame); }
  } else if (on !== 'b' || main) {
    const x = n > 1 ? s * 0.5 : L / 2; if (main && L > 0.8) { f.p(x, 0.74, 0.82, 1.48, S.frame, 0.02); f.p(x, 0.72, 0.62, 1.4, near(h.s, S.door), 0.034); f.box(x, 0.05, 0.1, 0.96, 0.1, 0.22, 0x99907f); }
    for (let j = main ? 1 : 0; j < n && L > 1.1; j++) { const y = 0.95; f.p(s * (j + 0.5), y, S.wide + 0.14, S.high * 0.9, S.frame, 0.02); f.p(s * (j + 0.5), y, S.wide - 0.04, S.high * 0.9 - 0.18, pane, 0.034); }
  }
  if (L < 0.9) return;
  for (let t = 0; t < h.f; t++) {
    const y = G + 0.84 + t * S.tall; if (y + S.high / 2 > H - 0.1) break;
    f.ledge(0, L, y - 0.76, y - 0.67, 0.07, S.line);
    for (let j = 0; j < n; j++) { const x = s * (j + 0.5); f.p(x, y, S.wide + 0.16, S.high + 0.16, S.frame, 0.02); f.p(x, y, S.wide, S.high, pane, 0.034); if (on !== 'b') f.ledge(x - S.wide * 0.72, x + S.wide * 0.72, y - S.high / 2 - 0.15, y - S.high / 2 - 0.07, 0.11, S.frame); }
  }
  void z;
}
/** How high a pitched roof is over a place. */
function slope(h: PlainHouse) { const t = (p: XY) => p[0] * h.m[0] + p[1] * h.m[1], all = h.q.map(t), lo = Math.min(...all), hi = Math.max(...all); return { t, lo, hi, at: (p: XY) => (h.r === 't' ? h.h + Math.min(t(p) - lo, hi - t(p)) * PITCH : h.r === 'm' ? h.h + (t(p) - lo) * SHEET : h.h) }; }
const cutBy = (q: XY[], f: (p: XY) => number) => q.flatMap((v, i): XY[] => { const w = q[(i + 1) % q.length], a = f(v), b = f(w); return [...(a >= -1e-9 ? [v] : []), ...((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9) ? [[v[0] + ((w[0] - v[0]) * a) / (a - b), v[1] + ((w[1] - v[1]) * a) / (a - b)] as XY] : [])]; });
const lid = (b: Build, q: XY[], z: (p: XY) => number, c: number, t = 1) => { if (q.length < 3) return; for (const g of q.length === 3 ? [[0, 1, 2]] : THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(p[0], p[1])), [])) { const [x, y, w] = g.map(i => [q[i][0] * U, z(q[i]) * U, q[i][1] * U]), up = (y[0] - x[0]) * (w[2] - x[2]) - (w[0] - x[0]) * (y[2] - x[2]) < 0; b.tri(x, up ? y : w, up ? w : y, c, t); } };
function roof(b: Build, h: PlainHouse, S: Set_, full: boolean) {
  const { t, lo, hi, at } = slope(h), c = near(h.c, S.walls), n = h.q.length;
  if (!h.r) {
    const rim = 0.11, z = h.h - RIM * 0 - 0.02, mx = h.q.reduce((a, p) => a + p[0] / n, 0), my = h.q.reduce((a, p) => a + p[1] / n, 0), into = h.q.map((p): XY => { const d = Math.hypot(p[0] - mx, p[1] - my) || 1, k = Math.max(0.5, 1 - (rim * 1.4) / d); return [mx + (p[0] - mx) * k, my + (p[1] - my) * k]; }), top = h.h + RIM;
    lid(b, full ? into : h.q, () => (full ? z : top), near(h.s, S.deck)); if (!full) return;
    h.q.forEach((a, i) => { const e = h.q[(i + 1) % n], x = into[i], y = into[(i + 1) % n]; lid(b, [a, e, y, x], () => top, c, 1.08); b.tri([x[0] * U, z * U, x[1] * U], [y[0] * U, z * U, y[1] * U], [y[0] * U, top * U, y[1] * U], c, 0.86).tri([x[0] * U, z * U, x[1] * U], [y[0] * U, top * U, y[1] * U], [x[0] * U, top * U, x[1] * U], c, 0.86); });
    if (h.up) { const r = Math.atan2(h.m[0], h.m[1]), X = (mx + h.m[0] * 0.35) * U, Y = (my + h.m[1] * 0.35) * U; b.box(1.5, 1.3, 1.1, X, h.h * U + 0.62, Y, c, { ry: r }).box(1.66, 0.1, 1.26, X, h.h * U + 1.31, Y, 0xc4b9a6, { ry: r }).box(0.5, 0.95, 0.04, X - h.m[0] * 0.57, h.h * U + 0.46, Y - h.m[1] * 0.57, near(h.s, S.door), { ry: r }); if (h.up === 2) b.prism(8, 0.62, 0.62, X, h.h * U + 1.67, Y, 0x25282b); }
    return;
  }
  const col = near(h.s, h.r === 't' ? S.tile : S.sheet), half = (lo + hi) / 2, out = full && h.r === 't' ? 0.16 : 0, faces = h.r === 't' ? [cutBy(h.q, p => half - t(p)), cutBy(h.q, p => t(p) - half)] : [h.q];
  // (the gables: what is left of each wall between the eaves and the roof)
  h.q.forEach((a, i) => { const e = h.q[(i + 1) % n], ta = t(a) - half, te = t(e) - half, pts: XY[] = h.r === 't' && ta * te < -1e-6 ? [a, [a[0] + ((e[0] - a[0]) * ta) / (ta - te), a[1] + ((e[1] - a[1]) * ta) / (ta - te)], e] : [a, e]; for (let k = 0; k + 1 < pts.length; k++) { const p = pts[k], w = pts[k + 1], zp = at(p), zw = at(w); if (Math.max(zp, zw) < h.h + 0.02) continue; const A = [p[0] * U, h.h * U, p[1] * U], B = [w[0] * U, h.h * U, w[1] * U], C = [w[0] * U, zw * U, w[1] * U], D = [p[0] * U, zp * U, p[1] * U]; if (zw > h.h + 0.01) b.tri(B, A, C, c); if (zp > h.h + 0.01) b.tri(A, D, C, c); } });
  faces.forEach((q, i) => {
    if (q.length < 3) return; const way = h.r === 't' && i ? -1 : 1, low = h.r === 't' && i ? hi : lo, zOf = (p: XY) => h.h + (way > 0 ? t(p) - low : low - t(p)) * (h.r === 't' ? PITCH : SHEET);
    // (drawn out over the eave, and in courses, so that it reads as tiles)
    const w = out ? q.map((p): XY => (Math.abs(t(p) - low) < 0.02 ? [p[0] - h.m[0] * out * way, p[1] - h.m[1] * out * way] : p)) : q; if (!full) { lid(b, w, p => zOf(p) + 0.02, col); return; }
    const deep = Math.abs(half - low) + out, k = h.r === 't' ? Math.max(2, Math.min(7, Math.round(deep / 0.3))) : 1, u = (p: XY) => (way > 0 ? t(p) - low : low - t(p)) + out; for (let j = 0; j < k; j++) lid(b, cutBy(cutBy(w, p => u(p) - (deep * j) / k), p => (j === k - 1 ? 1 : (deep * (j + 1)) / k - u(p))), p => zOf(p) + 0.03, col, j % 2 ? 0.92 : 1.04);
  });
}
/** A plain body, for the sun: a little inside the walls, so that a house never shades itself. */
function body(b: Build, h: PlainHouse, inset = 0.06) {
  const n = h.q.length, mx = h.q.reduce((a, p) => a + p[0] / n, 0), my = h.q.reduce((a, p) => a + p[1] / n, 0), q = h.q.map((p): XY => { const d = Math.hypot(p[0] - mx, p[1] - my) || 1, k = Math.max(0.5, 1 - inset / d); return [mx + (p[0] - mx) * k, my + (p[1] - my) * k]; }), s = { ...h, q }, { at } = slope(s), e = 0.06;
  q.forEach((a, i) => { const w = q[(i + 1) % n], za = at(a) - e, zw = at(w) - e; b.quad(w[0] * U, 0, w[1] * U, a[0] * U, 0, a[1] * U, a[0] * U, za * U, a[1] * U, w[0] * U, zw * U, w[1] * U, 0); });
  if (h.r === 't') { const { t, lo, hi } = slope(s), half = (lo + hi) / 2; lid(b, cutBy(q, p => half - t(p)), p => at(p) - e, 0); lid(b, cutBy(q, p => t(p) - half), p => at(p) - e, 0); } else lid(b, q, p => at(p) - e, 0);
}
export function plainTile(d: TileData, b: Build, lit: Build, shade: Build): number {
  const k: Ink = { b: new Build(), lit: new Build() }, s = new Build(), { set, houses } = d.p as PlainTile, S = SETS[set];
  for (const h of houses) {
    const n = h.q.length, H = h.h * U, sides = h.q.map((a, i) => { const e = h.q[(i + 1) % n]; return { a, e, on: h.on[i], L: Math.hypot(e[0] - a[0], e[1] - a[1]) * U }; }), worth = { s: 300, q: 200, g: 100, b: 0, '.': -100 } as Record<string, number>, best = sides.slice().sort((x, y) => worth[y.on] + y.L - worth[x.on] - x.L)[0];
    sides.forEach((w, i) => { if (w.on === '.' || w.L < 0.05) return; const ux = ((w.a[0] - w.e[0]) * U) / w.L, uz = ((w.a[1] - w.e[1]) * U) / w.L; front(new Fr(k.b, k.lit, w.e[0] * U, 0, w.e[1] * U, ux, uz, -uz, ux), w.L, H + (h.r ? 0 : RIM * U), h, S, w.on, h.s + i, w === best); });
    // (a side nobody was meant to see is only closed, in case its neighbour is lower)
    for (const w of sides) if (w.on === '.') k.b.quad(w.e[0] * U, 0, w.e[1] * U, w.a[0] * U, 0, w.a[1] * U, w.a[0] * U, H, w.a[1] * U, w.e[0] * U, H, w.e[1] * U, near(h.c, S.walls), 0.9);
    roof(k.b, h, S, true); body(s, h);
  }
  b.absorb(k.b, 1 / U, d.x, d.z, d.y); lit.absorb(k.lit, 1 / U, d.x, d.z, d.y); shade.absorb(s, 1 / U, d.x, d.z, d.y); return 0;
}

// ---- from afar
export type Light = Build;
/** Walls and a lid to each house of a tile of any kind. */
export function lightOf(d: TileData): Light {
  const k = new Build(), out = new Build(), p = d.p as PlainTile & { tops?: { q: XY[]; eave: number; m: XY; kind: string; colour: number; seed: number }[]; walls?: { shed?: XY[]; high: number }[] };
  const S = SETS[p.set] ?? OLD, set: Set_ = d.kind === 'thamel' ? { ...OLD, walls: [0xdb8040, 0xdf9f86, 0xe6d8b6, 0xd6dc62, 0xb5b1a7, 0xecd08a, 0xe4e0d6, 0xcf918c, 0xdc8450, 0xcd6f4a, 0xb0604a] } : S;
  const all: PlainHouse[] = p.houses ?? (p.tops ?? []).map(t => ({ q: t.q, on: '', h: t.eave, f: 0, c: t.colour, s: t.seed, m: t.m, ...(t.kind === 'tile' ? { r: 't' as const } : t.kind === 'sheet' ? { r: 'm' as const } : {}) }));
  for (const w of p.walls ?? []) if (w.shed) all.push({ q: w.shed, on: '', h: w.high, f: 0, c: 0, s: 1, m: [1, 0] });
  for (const h of all) { const n = h.q.length, c = near(h.c, set.walls), H = (h.h + (h.r ? 0 : RIM)) * U; h.q.forEach((a, i) => { const e = h.q[(i + 1) % n]; k.quad(e[0] * U, 0, e[1] * U, a[0] * U, 0, a[1] * U, a[0] * U, H, a[1] * U, e[0] * U, H, e[1] * U, c); }); roof(k, h, set, false); }
  out.absorb(k, 1 / U, d.x, d.z, d.y); return out;
}
