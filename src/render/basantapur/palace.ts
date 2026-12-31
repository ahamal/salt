// The palace of Hanuman Dhoka: its plan is the real outline (OpenStreetMap) turned straight, at one scale (a block is about 3.6 metres), and what each side looks like is from photographs
// of that side. Plan measures here are in blocks, as in maps/durbar.ts; heights and how far things stick out are in drawing units (kit.ts).
import { bar, balcony, balustrade, arcade, arched, blind, brick, bricks, BLACK, BRICK, CARVED, CLOTH, course, CREAM, doors, face, gajur, GOLD, GOLD2, hip, HOLLOW, jhya, lime, LIME, LIME2, LIT, METAL, mid, RIDGE, rnd, shop, shutters, slope, STONE, STONE2, strut, temple, through, TILE, TIMBER, torana, U, wallAt, winged, WOOD, DOWN, type Hole, type Ink, type P3, type Perch } from './kit';
import { sanjhya } from '../chowk';
import type { Fr } from '../blocks';

/** A straight block by its corners on the plan: its middle and half sizes in drawing units, and the frame of each side (0 south, 1 west, 2 north, 3 east), as long as `L`. */
export function block(k: Ink, x0: number, y0: number, x1: number, y1: number, up = 0) {
  const x = ((x0 + x1) / 2) * U, y = ((y0 + y1) / 2) * U, hx = ((x1 - x0) / 2) * U, hy = ((y1 - y0) / 2) * U;
  return { x, y, hx, hy, side: (q: number) => ({ f: wallAt(k, x, y, q, q % 2 ? hy : hx, q % 2 ? hx : hy, 4, 0, up), L: (q % 2 ? hy : hx) * 2 }), roof: (lip: number, eave: number, rise: number, c = TILE, o = {}) => hip(k, x, y, hx, hy, 0, lip, eave, rise, c, o) };
}
type Floor = { y0: number; y1: number; as: 'shut' | 'blind' | 'mixed' | 'small' | 'none' };
/** A front of white lime: a stone foot, a moulding at each floor, and a row of shuttered windows or blind arches to each. */
export function white(f: Fr, L: number, H: number, floors: Floor[], seed: number, o: { holes?: Hole[]; gap?: number; plinth?: number } = {}) {
  const holes = o.holes ?? [], clear = (a: number, y: number, w = 0.4) => !holes.some(([p, q, h]) => y < h + 0.45 && a + w > p && a - w < q); lime(f, L, 0, H, holes);
  { let at = 0; for (const [a0, a1] of [...holes.slice().sort((p, q) => p[0] - q[0]), [L, L] as [number, number]]) { if (a0 - at > 0.05) f.ledge(at, a0, 0, o.plinth ?? 0.2, 0.1, STONE); at = a1; } }
  for (const s of floors) {
    if (s.y1 < H - 0.1) { let at = 0; for (const [a0, a1] of [...holes.filter(h => h[2] > s.y1 - 0.05).sort((p, q) => p[0] - q[0]), [L, L] as [number, number]]) { if (a0 - at > 0.05) { f.ledge(at, a0, s.y1 - 0.07, s.y1 + 0.03, 0.07, 0xfbf8f0); f.q(at, s.y1 - 0.2, a0, s.y1 - 0.14, 0.02, LIME2); } at = a1; } }
    if (s.as === 'none') continue; const n = Math.max(1, Math.round((L - 0.4) / (o.gap ?? 1.35))), w = (L - 0.4) / n, h = s.y1 - s.y0;
    for (let i = 0; i < n; i++) {
      const a = 0.2 + w * (i + 0.5), y = s.y0 + h * 0.52; if (!clear(a, s.y0)) continue; const v = rnd(seed, i, s.y0);
      if (s.as === 'blind' || (s.as === 'mixed' && i % 2)) blind(f, a, s.y0 + h * 0.16, Math.min(0.72, w * 0.7), h * 0.62); else if (s.as === 'small') shutters(f, a, y, 0.36, Math.min(0.42, h * 0.5), v < 0.5); else shutters(f, a, y, Math.min(0.46, w * 0.36), Math.min(0.84, h * 0.58), v < 0.42);
    }
  }
}
/** A front of brick with carved windows: a course of joist ends at each floor, wings to every window, struts up to the eave. `great`: where the great window is, and which floor it is on. */
export function old(f: Fr, L: number, H: number, floors: number[], seed: number, o: { holes?: Hole[]; gap?: number; great?: [a: number, w: number, y: number]; eave?: number; low?: boolean; plinth?: boolean } = {}) {
  const holes = o.holes ?? []; brick(f, L, 0, H, seed, holes); if (o.plinth !== false) { let at = 0; for (const [a0, a1] of [...holes.slice().sort((p, q) => p[0] - q[0]), [L, L] as [number, number]]) { if (a0 - at > 0.05) f.ledge(at, a0, 0, 0.22, 0.16, STONE); at = a1; } }
  floors.forEach((y0, i) => {
    const y1 = floors[i + 1] ?? H, h = y1 - y0; if (i) course(f, 0, L, y0); const n = Math.max(1, Math.round((L - 0.5) / (o.gap ?? 1.55))), w = (L - 0.5) / n;
    for (let j = 0; j < n; j++) { const a = 0.25 + w * (j + 0.5), y = y0 + h * 0.55; if (holes.some(([p, q, t]) => y0 < t + 0.3 && a + 0.45 > p && a - 0.45 < q) || (o.great && Math.abs(a - o.great[0]) < o.great[1] / 2 + 0.55 && y0 + 0.1 < o.great[2] + 0.9 && y1 > o.great[2])) continue; jhya(f, a, y, i ? 0.44 : 0.36, Math.min(i ? 0.46 : 0.34, h * 0.38), rnd(seed, j, i) < 0.5, 0.2); }
  });
  if (o.great) sanjhya(f, o.great[0], o.great[2], o.great[2] + 0.82, o.great[1]);
  if (o.eave) { const n = Math.max(2, Math.round(L / 0.75)); for (let i = 0; i < n; i++) strut(f, (L * (i + 0.5)) / n, H - 0.72, H - 0.02, 0, o.eave - 0.16, i % 2 ? CARVED : WOOD); }
}
/** A storey of dark lattice that leans out as it rises, as on the palace's towers: from `h0` half wide at y0 to `h1` at y1. */
export function flare(k: Ink, x: number, y: number, n: number, h0: number, y0: number, h1: number, y1: number, turn = 0) {
  const t = Math.tan(Math.PI / n); for (let q = 0; q < n; q++) {
    const f = mid(k, x, y, q, n, turn), at = (s: number, v: number, e: number): P3 => { const h = h0 + (h1 - h0) * v; return [s * h * t, y0 + (y1 - y0) * v, h + e]; }, sheet = (s0: number, s1: number, v0: number, v1: number, e: number, c: number, b = f.b) => f.g(at(s0, v0, e), at(s1, v0, e), at(s1, v1, e), at(s0, v1, e), c, 1, b);
    sheet(-1, 1, 0, 1, 0, TIMBER); const m = Math.max(2, Math.round((h1 * 2 * t) / 0.62)); for (let i = 0; i < m; i++) { const a = -1 + (2 * i) / m, b = -1 + (2 * (i + 1)) / m, g = 0.16 / m; sheet(a + g, b - g, 0.2, 0.84, 0.014, HOLLOW); sheet(a + g, b - g, 0.24, 0.8, 0.02, LIT, f.lit); for (let j = 1; j < 4; j++) { const c = a + g + ((b - a - 2 * g) * j) / 4; sheet(c - 0.012, c + 0.012, 0.2, 0.84, 0.028, CARVED); } sheet(a + g, b - g, 0.5, 0.54, 0.034, CARVED); }
    for (let i = 0; i <= m; i++) { const a = -1 + (2 * i) / m; sheet(Math.max(-1, a - 0.05 / m - 0.02), Math.min(1, a + 0.05 / m + 0.02), 0, 1, 0.045, WOOD); } sheet(-1, 1, 0, 0.12, 0.055, WOOD); sheet(-1, 1, 0.9, 1, 0.055, WOOD);
    const d = Math.round((h0 * 2 * t) / 0.2); for (let i = 0; i < d; i++) f.box((-1 + (2 * (i + 0.5)) / d) * h0 * t, y0 - 0.06, h0 + 0.02, 0.09, 0.1, 0.1, CARVED);
  }
}
/** Steps up to a door or along a wall, in dark stone. */
const steps = (f: Fr, a: number, w: number, n: number, rise = 0.12, deep = 0.22) => { for (let i = 0; i < n; i++) f.box(a, (rise * (n - i)) / 2, deep * (i + 0.5), w, rise * (n - i), deep, i % 2 ? STONE : STONE2); };
/** A painted lion sitting up by a door. */
export function lion(f: Fr, a: number, o: number, s: number, c: number, mane: number, base = STONE) {
  f.box(a, 0.14 * s, o, 0.62 * s, 0.28 * s, 0.72 * s, base); f.box(a, 0.32 * s, o, 0.54 * s, 0.08 * s, 0.64 * s, STONE2); f.box(a, 0.62 * s, o - 0.08 * s, 0.34 * s, 0.5 * s, 0.36 * s, c); f.box(a, 0.48 * s, o - 0.16 * s, 0.42 * s, 0.26 * s, 0.34 * s, c); f.box(a, 1.02 * s, o + 0.02 * s, 0.44 * s, 0.42 * s, 0.34 * s, mane); f.box(a, 1.04 * s, o + 0.14 * s, 0.32 * s, 0.32 * s, 0.26 * s, c); f.box(a, 0.96 * s, o + 0.29 * s, 0.22 * s, 0.16 * s, 0.12 * s, c); f.box(a, 0.94 * s, o + 0.352 * s, 0.17 * s, 0.05 * s, 0.02, 0xa82a22);
  for (const e of [-1, 1]) { f.box(a + e * 0.1 * s, 0.58 * s, o + 0.18 * s, 0.11 * s, 0.46 * s, 0.13 * s, c); f.box(a + e * 0.08 * s, 1.1 * s, o + 0.276 * s, 0.05 * s, 0.05 * s, 0.02, 0x141210); f.box(a + e * 0.15 * s, 1.26 * s, o + 0.06 * s, 0.08 * s, 0.1 * s, 0.08 * s, mane); }
}

export function drawPalace(piece: (name: string, draw: (k: Ink) => void) => void, perch: Perch[]) {
  // ---------------------------------------------------------------- Gaddi Baithak: the white hall of columns
  piece('Gaddi Baithak', k => {
    const H = 5.5, g = block(k, 24.6, 37.3, 35.9, 40.9), S = g.side(0), N = g.side(2), E = g.side(3), W = g.side(1), foot = 1.45;
    for (const s of [S, N, E, W]) { lime(s.f, s.L, 0, H); s.f.ledge(0, s.L, 0, 0.3, 0.12, LIME2, true); s.f.ledge(0, s.L, foot - 0.08, foot + 0.06, 0.16, 0xfbf8f0, true); s.f.ledge(0, s.L, H - 0.5, H - 0.36, 0.14, 0xfbf8f0, true); s.f.ledge(0, s.L, H - 0.16, H, 0.26, LIME, true); const n = Math.round(s.L / 0.3); for (let i = 0; i < n; i++) s.f.p(((i + 0.5) * s.L) / n, H - 0.24, 0.14, 0.12, LIME2, 0.15); }
    // the south front: columns in pairs with tall arched windows between them, and at the east end a plain bay under a gable
    { const { f, L } = S, bay = 3.6, l = L - bay, n = 6, w = l / n; for (let i = 0; i < n; i++) { const a = w * (i + 0.5); arched(f, a, foot + 0.2, w * 0.42, 2.5, 0x2c4650, 0xfbf8f0); f.p(a, foot + 2.4, w * 0.3, 0.5, LIT, 0.045, f.lit); f.p(a, 0.76, 0.5, 0.86, 0x3f5d68, 0.03); f.p(a, 0.76, 0.03, 0.86, LIME, 0.04); f.ledge(a - 0.42, a + 0.42, 1.2, 1.28, 0.1, LIME); }
      for (let i = 0; i <= n; i++) for (const d of i === 0 ? [0.16] : [-0.15, 0.15]) { const x = w * i + d, c = [f.wx(x, 0.3), f.wz(x, 0.3)]; f.box(x, foot / 2, 0.24, 0.3, foot, 0.48, LIME); k.b.prism(10, 0.26, 3.0, c[0], foot + 1.56, c[1], LIME, { tx: 0.86, tz: 0.86 }); f.box(x, foot + 0.1, 0.3, 0.32, 0.12, 0.32, 0xfbf8f0); f.box(x, foot + 3.12, 0.3, 0.34, 0.14, 0.34, 0xfbf8f0); }
      f.box(l / 2, H - 0.56, 0.26, l + 0.3, 0.3, 0.5, LIME); f.box(l / 2, H - 0.36, 0.28, l + 0.36, 0.1, 0.58, 0xfbf8f0); balustrade(f, 0, l, H, 0.3);
      const m = l + bay / 2; f.box(m, H / 2, 0.16, bay, H, 0.32, LIME); for (const y of [foot, H - 0.5]) f.box(m, y, 0.2, bay + 0.1, 0.12, 0.42, 0xfbf8f0); const at = (a: number, y: number, o = 0.4): P3 => [m + a, y, o]; f.g(at(-bay / 2 - 0.1, H), at(bay / 2 + 0.1, H), at(0, H + 0.86), at(0, H + 0.86), LIME); for (const s of [-1, 1]) bar(f, [m + s * (bay / 2 + 0.16), H + 0.02, 0.4], [m, H + 0.92, 0.4], 0.14, 0xfbf8f0); f.box(m, H + 0.02, 0.36, bay + 0.36, 0.13, 0.2, 0xfbf8f0); f.g([m - bay / 2, H, 0.36], [m, H + 0.86, 0.36], [m, H + 0.86, -1.2], [m - bay / 2, H, -1.2], LIME2); f.g([m, H + 0.86, 0.36], [m + bay / 2, H, 0.36], [m + bay / 2, H, -1.2], [m, H + 0.86, -1.2], LIME2);
      for (const [y, h] of [[0.8, 0.8], [2.35, 1.0], [3.9, 0.9]]) for (const s of [-1, 1]) { const q = (a: number, sw: number, sh: number, c: number, o: number) => f.p(m + s * a, y, sw, sh, c, 0.32 + o); q(0.82, 0.62, h + 0.12, LIME2, 0.012); q(0.82, 0.48, h, 0x3f5d68, 0.024); q(0.82, 0.03, h, LIME, 0.036); } for (const s of [-1, 0, 1]) f.box(m + s * 1.62, H / 2 + 0.5, 0.36, 0.22, H - 1.7, 0.1, 0xfbf8f0); }
    // the west front: the porch the kings looked out from, up its own stone stage, with urns along the top
    { const { f, L } = W, l = L; for (let i = 0; i < 3; i++) { const a = l / 2 + (i - 1) * 1.12; arched(f, a, foot + 0.1, 0.78, 2.7, 0x26343a, 0xfbf8f0); f.p(a, foot + 0.8, 0.44, 1.2, 0x3f5d68, 0.034); f.p(a, foot + 0.8, 0.03, 1.2, LIME, 0.05); f.p(a, foot + 2.1, 0.5, 0.5, LIT, 0.05, f.lit); }
      f.box(l / 2, foot / 2, 0.8, l + 0.5, foot, 1.6, LIME); f.box(l / 2, foot + 0.02, 0.82, l + 0.62, 0.1, 1.7, 0xfbf8f0); f.box(l / 2, 0.14, 0.86, l + 0.62, 0.28, 1.8, LIME2); balustrade(f, -0.2, l + 0.2, foot + 0.06, 1.62);
      for (const x of [0.12, 0.5, 1.7, 2.02 + 1.1, l - 1.7, l - 0.5, l - 0.12].filter((v, i, a) => a.findIndex(u => Math.abs(u - v) < 0.2) === i)) { k.b.prism(12, 0.32, 3.1, f.wx(x, 0.72), foot + 1.6, f.wz(x, 0.72), LIME, { tx: 0.86, tz: 0.86 }); f.box(x, foot + 0.16, 0.72, 0.4, 0.2, 0.4, 0xfbf8f0); f.box(x, foot + 3.16, 0.72, 0.42, 0.16, 0.42, 0xfbf8f0); }
      f.box(l / 2, H - 0.44, 0.6, l + 0.4, 0.42, 1.1, LIME); f.box(l / 2, H - 0.18, 0.62, l + 0.56, 0.14, 1.26, 0xfbf8f0); f.box(l / 2, H + 0.24, 0.9, l + 0.3, 0.7, 0.3, LIME); f.box(l / 2, H + 0.6, 0.9, l + 0.44, 0.1, 0.42, 0xfbf8f0); for (let i = 0; i < 9; i++) f.p(l / 2 + (i - 4) * 0.62, H - 0.42, 0.34, 0.08, LIME2, 1.156);
      for (let i = 0; i < 6; i++) { const a = 0.1 + ((l - 0.2) * i) / 5, x = f.wx(a, 0.9), z = f.wz(a, 0.9); k.b.prism(8, 0.16, 0.14, x, H + 0.72, z, LIME).prism(8, 0.2, 0.26, x, H + 0.92, z, LIME, { tx: 1.5, tz: 1.5 }).prism(8, 0.3, 0.14, x, H + 1.12, z, LIME, { tx: 0.3, tz: 0.3 }); }
      for (const a of [-0.45, l + 0.45]) { const x = f.wx(a, 1.95), z = f.wz(a, 1.95); k.b.box(0.34, 0.3, 0.34, x, 0.15, z, STONE).prism(6, 0.09, 1.7, x, 1.1, z, BLACK); for (const [u, v, h] of [[0, 0, 2.24], [0.24, 0, 2.0], [-0.24, 0, 2.0], [0, 0.24, 2.0], [0, -0.24, 2.0]]) { k.b.box(Math.abs(u) + 0.04, 0.05, Math.abs(v) + 0.04, x + u / 2, 1.84, z + v / 2, BLACK).lump(0.2, 0.2, x + u, h, z + v, 0xf4efdc); k.lit.lump(0.21, 0.21, x + u, h, z + v, LIT); } } }
    { const { f, L } = N; white(f, L, H - 0.6, [{ y0: 0.3, y1: 1.4, as: 'small' }, { y0: 1.5, y1: 3.2, as: 'shut' }, { y0: 3.2, y1: 4.8, as: 'shut' }], 5, { gap: 1.7 }); } { const { f, L } = E; balustrade(f, 0, L, H, 0.1); white(f, L, H - 0.6, [{ y0: 1.5, y1: 3.1, as: 'shut' }, { y0: 3.1, y1: 4.8, as: 'shut' }], 6, { gap: 1.7 }); }
    hip(k, g.x + 0.2, g.y - 0.1, g.hx - 0.3, g.hy - 0.35, 0, H + 0.02, 0.06, 1.35, 0x8e4238, { gable: false });
  });

  // ---------------------------------------------------------------- the white wing beside it on the street, with the arch, and a terrace on top
  piece('White wing', k => {
    const g = block(k, 23.7, 31.9, 25.7, 37.3), { f, L } = g.side(1), H = 3.7, a = 6.3; lime(f, L, 0, H); f.ledge(0, L, 0, 0.18, 0.08, STONE); f.ledge(0, L, H - 0.12, H + 0.02, 0.12, 0xfbf8f0); f.ledge(0, L, 2.55, 2.63, 0.06, 0xfbf8f0); balustrade(f, 0, L, H, 0.02);
    arched(f, a, 0.02, 1.15, 1.95, HOLLOW, 0xfbf8f0, false); for (let i = 0; i < 6; i++) f.p(a - 0.45 + i * 0.18, 0.75, 0.035, 1.4, LIME2, 0.04); f.p(a, 0.75, 1.1, 0.04, LIME2, 0.046);
    f.p(4.7, 0.62, 0.62, 1.2, TIMBER, 0.03); f.p(4.7, 0.62, 0.44, 1.06, 0x8c2a22, 0.044); jhya(f, 4.7, 1.72, 0.5, 0.34, true, 0.3); sanjhya(f, 4.7, 2.35, 3.0, 1.7); for (const x of [1.0, 7.8]) { jhya(f, x, 0.85, 0.5, 0.26, true, 0.34); shutters(f, x, 1.75, 0.34, 0.36, true); shutters(f, x, 2.95, 0.34, 0.36, false); } blind(f, 2.6, 0.45, 0.9, 1.5);
    for (const q of [0, 2, 3]) { const s = g.side(q); white(s.f, s.L, H, [{ y0: 0.2, y1: 1.8, as: 'blind' }, { y0: 1.8, y1: H, as: 'shut' }], 30 + q); balustrade(s.f, 0, s.L, H, 0.02); }
    k.b.box(g.hx * 2, 0.04, g.hy * 2, g.x, H + 0.01, g.y, LIME2); const u = block(k, 24.35, 32.4, 25.5, 36.9, H); for (let q = 0; q < 4; q++) { const s = u.side(q); lime(s.f, s.L, 0, 1.05); if (q === 1) for (let i = 0; i < 5; i++) shutters(s.f, 0.75 + i * 1.42, 0.56, 0.86, 0.3, true); s.f.ledge(0, s.L, 0.98, 1.08, 0.14, 0xfbf8f0, true); } k.b.box(u.hx * 2 + 0.2, 0.05, u.hy * 2 + 0.2, u.x, H + 1.1, u.y, LIME2);
    { const x = g.x + 0.1, y = 32.9 * U; temple(k, { x, y, steps: [], from: H + 1.1, half: 0.42, tiers: [{ e: 0.85, l: H + 1.75, i: 0.1, t: H + 2.2 }], body: 'brick', cloth: false, topSize: 0.5, struts: 2 }); }
    for (let i = 0; i < 6; i++) { const x = f.wx(5.5 + i * 0.32 - (i > 2 ? -1.0 : 0.95), 0.3), z = f.wz(5.5 + i * 0.32 - (i > 2 ? -1.0 : 0.95), 0.3); k.b.prism(7, 0.2, 0.2, x, 0.1, z, 0xb5613c, { tx: 1.2, tz: 1.2 }).lump(0.3, 0.26, x, 0.32, z, i % 2 ? 0x4c8a42 : 0x5f9a48); }
  });

  // ---------------------------------------------------------------- the old shops that slant along the street, two storeys of brick; the middle house is the tallest and has a great window
  piece('Shops on the street', k => {
    const A = [26.75, 24.35], B = [23.35, 31.55], long = Math.hypot(B[0] - A[0], B[1] - A[1]), turn = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2, deep = 1.85;
    for (const [u0, u1, H, i] of [[0, 0.36, 2.75, 0], [0.36, 0.68, 3.15, 1], [0.68, 1, 2.6, 2]]) {
      const m = (u0 + u1) / 2, x = (A[0] + (B[0] - A[0]) * m) * U, y = (A[1] + (B[1] - A[1]) * m) * U, hy = ((u1 - u0) * long * U) / 2 - 0.02, hx = (deep * U) / 2;
      for (let q = 0; q < 4; q++) { const f = wallAt(k, x, y, q, q % 2 ? hy : hx, q % 2 ? hx : hy, 4, turn), L = (q % 2 ? hy : hx) * 2; bricks(f, 0, L, 0, H, i === 1 ? BRICK : 0xb0593f, 40 + i * 4 + q); if (!(q % 2)) continue; course(f, 0, L, 1.62);
        const n = q === 1 ? 3 : 2, w = L / n; for (let j = 0; j < n; j++) { if (q === 1) shop(f, w * (j + 0.5), 0.08, w * 0.72, 1.36, i * 9 + j, [0x24758a, 0x3f7a52, 0x8c3a2a][(i + j) % 3]); if (!(i === 1 && q === 1)) jhya(f, w * (j + 0.5), 2.12, 0.46, 0.42, rnd(i, j, q) < 0.6, 0.18); } if (i === 1 && q === 1) sanjhya(f, L / 2, 1.95, 2.75, L * 0.74); for (let j = 0; j < 6; j++) strut(f, (L * (j + 0.5)) / 6, H - 0.5, H + 0.02, 0, 0.5); }
      hip(k, x, y, hx, hy, turn, H, 0.62, 1.05, i === 1 ? 0x9c6248 : TILE, { gable: true, end: i === 1 ? BRICK : 0xb0593f, perch });
    }
  });

  // ---------------------------------------------------------------- the corner by the great lattice: Sweta Bhairav behind it, and an upper room at the corner
  piece('Sweta Bhairav', k => {
    const g = block(k, 26.5, 21.9, 30.8, 24.4), H = 2.8; for (let q = 0; q < 4; q++) { const { f, L } = g.side(q); old(f, L, H, q === 2 ? [0] : [0, 1.55], 60 + q, { gap: q === 2 ? 99 : 1.4, eave: 0.6 });
      if (q === 2) { const a = L * 0.4, w = 2.5; f.p(a, 1.2, w + 0.4, 2.1, TIMBER, 0.05); f.p(a, 1.2, w, 1.9, HOLLOW, 0.064); // the lattice the god is kept behind: opened for one week of the year, and on this day too
        f.p(a, 0.95, 0.8, 0.9, GOLD, 0.075); f.p(a, 0.7, 0.62, 0.2, 0x9c1f1c, 0.09); for (const s of [-1, 1]) { f.p(a + s * 0.2, 1.12, 0.16, 0.14, 0xf4efe2, 0.09); f.p(a + s * 0.2, 1.12, 0.07, 0.08, 0x141210, 0.1); f.p(a + s * 0.2, 0.62, 0.07, 0.16, 0xf4efe2, 0.1); } f.p(a, 1.46, 0.9, 0.18, 0xc92d2a, 0.09);
        for (let i = 0; i < 18; i++) { const x = a - w / 2 + ((i + 0.5) * w) / 18; if (Math.abs(x - a) > 0.46) f.p(x, 1.2, 0.045, 1.9, 0xa86a4a, 0.1); else f.p(x, 1.9, 0.045, 0.5, 0xa86a4a, 0.1); } for (let i = 0; i < 9; i++) { const y = 0.3 + i * 0.22; if (y > 1.62) f.p(a, y, w, 0.045, 0xa86a4a, 0.11); else for (const s of [-1, 1]) f.p(a + s * (w / 4 + 0.24), y, w / 2 - 0.48, 0.045, 0xa86a4a, 0.11); }
        f.ledge(a - w / 2 - 0.4, a + w / 2 + 0.4, 2.2, 2.32, 0.2, TIMBER); for (let i = 0; i < 9; i++) f.p(a - w / 2 + ((i + 0.5) * w) / 9, 2.12, w / 9 - 0.02, 0.2, CLOTH, 0.16 + (i % 2) * 0.014); lion(f, a - 1.75, 0.35, 0.55, STONE2, STONE); lion(f, a + 1.75, 0.35, 0.55, STONE2, STONE); shop(f, L * 0.86, 0.08, 1.2, 1.4, 77, 0x8c3a2a); } }
    g.roof(H, 0.72, 1.0, TILE, { cloth: true, perch }); const u = block(k, 26.7, 22.1, 28.7, 24.2, H + 0.2); for (let q = 0; q < 4; q++) { const { f, L } = u.side(q); bricks(f, 0, L, 0, 1.35, BRICK, 70 + q); for (let i = 0; i < 2; i++) jhya(f, L * (0.28 + 0.44 * i), 0.92, 0.5, 0.4, true, 0.1); for (let i = 0; i < 4; i++) strut(f, (L * (i + 0.5)) / 4, 0.85, 1.36, 0, 0.5); } hip(k, u.x, u.y, u.hx, u.hy, 0, H + 1.55, 0.66, 1.0, TILE, { perch });
  });

  // ---------------------------------------------------------------- Degutale: a tall plain tower of brick, and over its parapet a temple of three dark roofs
  piece('Degutale', k => {
    const g = block(k, 30.8, 21.3, 34.9, 25.3), H = 5.0; for (let q = 0; q < 4; q++) { const { f, L } = g.side(q); old(f, L, H, [0, 1.7, 3.3], 80 + q, { gap: 2.0 }); if (q === 2) doors(f, L / 2, 0.24, 0.6, 1.0, 0x9c3a2a, 0); const n = 9; for (let i = 0; i < n; i++) strut(f, (L * (i + 0.5)) / n, H - 0.5, H + 0.02, 0, 0.42); const M = mid(k, g.x, g.y, q), A = (q % 2 ? g.hy : g.hx), O = (q % 2 ? g.hx : g.hy); slope(M, -A - 0.6, A + 0.6, H, O + 0.6, -A + 0.5, A - 0.5, H + 0.56, O - 0.5, O, TILE); bar(M, [A + 0.6, H + 0.06, O + 0.6], [A - 0.5, H + 0.6, O - 0.5], 0.13, RIDGE); }
    k.b.box(g.hx * 2 - 0.9, 0.1, g.hy * 2 - 0.9, g.x, H + 0.54, g.y, 0xa8654c);
    temple(k, { x: g.x, y: g.y, steps: [], from: H + 0.5, half: 1.7, tiers: [{ e: 3.0, l: H + 2.1, i: 1.2, t: H + 3.15 }, { e: 2.1, l: H + 3.95, i: 0.82, t: H + 4.72 }, { e: 1.35, l: H + 5.35, i: 0.12, t: H + 6.15 }], body: 'brick', tile: 0x6f5647, cloth: false, struts: 6, topSize: 1.1, perch });
  });

  // ---------------------------------------------------------------- the white ranges: three storeys to the north, over the street of the gate, and between the courts
  piece('North range', k => {
    const g = block(k, 34.9, 22.5, 44.6, 26), H = 4.75, N = g.side(2), S = g.side(0), E = g.side(3), fl: Floor[] = [{ y0: 0.2, y1: 1.75, as: 'none' }, { y0: 1.75, y1: 3.15, as: 'shut' }, { y0: 3.15, y1: 4.35, as: 'shut' }];
    // on the street: an open ground floor of twisted green posts, a black balcony, a painted band under the eave
    { const { f, L } = N; white(f, L, H, fl, 90, { gap: 1.45 }); arcade(f, 2.6, L - 0.6, 0.36, 1.32, LIME, 0x2f5f4a, 1.1); f.box(L / 2 + 1, 0.18, 0.3, L - 3.2, 0.36, 0.6, STONE2); f.box(L / 2 + 1, 0.09, 0.72, L - 3.2, 0.18, 0.26, STONE); balcony(f, 0, L, 3.08, 0, 0.46, BLACK, false); for (let i = 0; i < 12; i++) { f.p(((i + 0.5) * L) / 12, 4.52, (L / 12) * 0.62, 0.22, [0xb5533c, 0x3f6a7a, 0xc9962e][i % 3], 0.02); } const n = Math.round(L / 0.7); for (let i = 0; i < n; i++) strut(f, ((i + 0.5) * L) / n, H - 0.55, H + 0.02, 0, 0.56, BLACK); }
    white(S.f, S.L, H, fl.map((q, i) => (i ? q : { ...q, as: 'small' as const })), 91); { const { f, L } = E; white(f, L, H, [{ y0: 0.2, y1: 1.75, as: 'none' }, ...fl.slice(1)], 92, { gap: 2.4 }); balcony(f, 0, L, 2.7, 0, 0.42, BLACK, false); }
    g.roof(H, 0.72, 1.75, TILE, { perch }); for (const x of [37.5, 40.4]) { const u = block(k, x - 0.45, 22.75, x + 0.45, 23.7, H + 0.35); for (let q = 1; q < 4; q++) { const { f, L } = u.side(q); lime(f, L, 0, 0.85); if (q === 2) shutters(f, L / 2, 0.55, 0.5, 0.36, true); } hip(k, u.x, u.y, u.hx, u.hy, 0, H + 1.2, 0.2, 0.42, TILE); }
  });
  piece('Tribhuvan range', k => {
    const g = block(k, 40.1, 25.6, 43.1, 37.6), H = 4.75, fl: Floor[] = [{ y0: 0.3, y1: 1.7, as: 'mixed' }, { y0: 1.7, y1: 3.2, as: 'shut' }, { y0: 3.3, y1: 4.5, as: 'shut' }]; { const { f, L } = g.side(3); white(f, L, H, fl, 93, { gap: 1.25 }); f.ledge(0, L, 0, 0.4, 0.42, STONE2); for (const [a, c] of [[4.2, 0x3a2218], [L - 3.0, 0x3a2218]]) { f.p(a, 1.0, 0.86, 1.2, TIMBER, 0.05); f.p(a, 0.98, 0.64, 1.1, c, 0.064); f.p(a, 0.98, 0.03, 1.1, HOLLOW, 0.076); steps(mid(k, g.x, g.y, 3), a - L / 2, 1.3, 3, 0.13, 0.24); f.box(a, 0.2, g.hx * 0 + 0.55, 1.3, 0.4, 0.3, STONE); }
      { const a = L / 2 + 0.6; f.box(a, 2.45, 0.2, 2.1, 1.1, 0.4, TIMBER); for (let i = 0; i < 4; i++) { f.p(a - 0.75 + i * 0.5, 2.5, 0.38, 0.78, LIME, 0.414); for (let j = 1; j < 6; j++) f.p(a - 0.75 + i * 0.5, 2.11 + j * 0.13, 0.3, 0.018, LIME2, 0.424); } f.ledge(a - 1.2, a + 1.2, 3.0, 3.1, 0.52, BLACK); } // the closed wooden window over the court
      { const M = mid(k, g.x, g.y, 3), A = g.hy, O = g.hx; slope(M, -A + 2.0, A - 1.2, 3.18, O + 0.55, -A + 2.0, A - 1.2, 3.42, O + 0.01, O, TILE); for (let i = 0; i < 14; i++) bar(f, [1.4 + i * 1.15, 2.85, 0.03], [1.4 + i * 1.15, 3.14, 0.46], 0.05, BLACK); } }
    white(g.side(1).f, g.side(1).L, H, fl, 94); g.roof(H, 0.62, 1.55, TILE, { perch }); for (const y of [28.4, 33.2]) { const u = block(k, 41.9, y - 0.45, 42.75, y + 0.45, H + 0.3); for (const q of [0, 2, 3]) { const { f, L } = u.side(q); lime(f, L, 0, 0.8); if (q === 3) shutters(f, L / 2, 0.5, 0.5, 0.36, true); } hip(k, u.x, u.y, u.hx, u.hy, 0, H + 1.08, 0.2, 0.42, TILE); }
  });
  piece('Ranges between the courts', k => {
    const a = block(k, 27.8, 31.4, 40.2, 34.3), fl: Floor[] = [{ y0: 0.25, y1: 1.65, as: 'mixed' }, { y0: 1.65, y1: 3.2, as: 'shut' }]; for (const q of [0, 1, 2]) { const { f, L } = a.side(q); white(f, L, 3.3, fl, 100 + q); } a.roof(3.3, 0.6, 1.5, TILE, { perch });
    const u = block(k, 28.3, 31.9, 30.3, 33.7, 3.5); for (let q = 0; q < 4; q++) { const { f, L } = u.side(q); lime(f, L, 0, 1.3); for (let i = 0; i < 2; i++) shutters(f, L * (0.3 + 0.4 * i), 0.8, 0.42, 0.5, i === 0); } hip(k, u.x, u.y, u.hx, u.hy, 0, 4.8, 0.45, 0.8, TILE);
    const b = block(k, 29.7, 34.2, 34.8, 37.4); for (const q of [1, 3]) { const { f, L } = b.side(q); white(f, L, 3.0, fl.map(s => ({ ...s, y1: Math.min(s.y1, 2.95) })), 104 + q); } hip(k, b.x, b.y, b.hx, b.hy, 0, 3.02, 0.35, 1.1, 0x77736c, {});
    const c = block(k, 32.3, 25.2, 33.9, 31.5); for (let q = 0; q < 4; q++) { const { f, L } = c.side(q); white(f, L, 1.9, [{ y0: 0.2, y1: 1.85, as: q % 2 ? 'mixed' : 'none' }], 108 + q); } c.roof(1.9, 0.3, 0.75, 0xa8443a);
    k.b.box(1.1, 0.3, 1.1, 29.9 * U, 0.15, 28.6 * U, STONE).box(0.9, 0.2, 0.9, 29.9 * U, 0.4, 28.6 * U, 0xa8654c); temple(k, { x: 29.9 * U, y: 28.6 * U, steps: [], from: 0.5, half: 0.4, tiers: [{ e: 0.85, l: 1.35, i: 0.1, t: 1.8 }], body: 'brick', topSize: 0.5, struts: 2 });
  });
  piece('South range', k => {
    // (towards the square: three rows of shuttered windows and a tiled skirt between the second and the third; and the way through, from Nasal Chowk out to the square)
    const g = block(k, 35.9, 37.3, 46.9, 40.7), H = 4.5, way: [number, number] = [43.6, 45.4], S = g.side(0), N = g.side(2), E = g.side(3), hS: Hole = [(way[0] - 35.9) * U, (way[1] - 35.9) * U, 1.95], hN: Hole = [(46.9 - way[1]) * U, (46.9 - way[0]) * U, 1.95], fl: Floor[] = [{ y0: 0.2, y1: 1.6, as: 'shut' }, { y0: 1.6, y1: 3.0, as: 'shut' }, { y0: 3.35, y1: 4.4, as: 'small' }];
    white(S.f, S.L, H, fl, 110, { holes: [hS], gap: 1.15 }); white(N.f, N.L, H, fl, 111, { holes: [hN], gap: 1.3 }); white(E.f, E.L, H, fl, 112); through(S.f, hS, g.hy * 2, LIME); for (const [f, h] of [[S.f, hS], [N.f, hN]] as [Fr, Hole][]) { for (const a of [h[0], h[1]]) f.box(a, h[2] / 2, 0.06, 0.2, h[2], 0.2, WOOD); f.ledge(h[0] - 0.4, h[1] + 0.4, h[2], h[2] + 0.16, 0.18, TIMBER); f.ledge(h[0] - 0.3, h[1] + 0.3, h[2] + 0.16, h[2] + 0.26, 0.22, CARVED); torana(f, (h[0] + h[1]) / 2, h[2] + 0.26, 0.5, 0.16, CARVED, WOOD); }
    { const M = mid(k, g.x, g.y, 0); slope(M, -g.hx - 0.1, g.hx + 0.2, 3.02, g.hy + 0.6, -g.hx - 0.1, g.hx + 0.2, 3.32, g.hy + 0.01, g.hy, TILE); const n = 16; for (let i = 0; i < n; i++) bar(S.f, [((i + 0.5) * S.L) / n, 2.7, 0.03], [((i + 0.5) * S.L) / n, 3.0, 0.5], 0.05, WOOD); } g.roof(H, 0.62, 1.5, TILE, { perch });
  });

  // ---------------------------------------------------------------- by the gate: two white storeys under a long balcony, a court within (Mohan Chowk), Agamchhen's three roofs standing up out of it
  piece('Hanuman Dhoka gate', k => {
    const g = block(k, 42.5, 8.7, 45.3, 22.4), H = 3.5, W = g.side(1), gate: Hole = [(20.55 - 8.7) * U, (21.75 - 8.7) * U, 1.62], fl: Floor[] = [{ y0: 0.25, y1: 1.72, as: 'blind' }, { y0: 1.95, y1: H, as: 'mixed' }];
    { const { f, L } = W; white(f, L, H, fl, 120, { holes: [gate], gap: 0.95, plinth: 0.16 }); f.ledge(0, gate[0] - 0.7, 0, 0.16, 0.24, 0xa8443a); for (const a of [2.4, 7.0, 11.4]) shutters(f, a, 1.12, 0.36, 0.7, true); balcony(f, 0, gate[0] - 0.62, 1.9, H - 1.9, 0.5, BLACK, true); // (it stops short of the gate, so that the gods over it are seen)
      // the gate: gilded doors standing open in a blue frame painted with eyes and gods, three figures in the arches over it
      const a = (gate[0] + gate[1]) / 2, w = gate[1] - gate[0]; through(f, gate, 2.8, LIME2); for (const s of [-1, 1]) { f.box(a + s * (w / 2 + 0.05), 0.8, 0.06, 0.14, 1.62, 0.16, GOLD); f.box(a + s * (w / 2 + 0.27), 0.86, 0.05, 0.3, 1.72, 0.12, 0x3f7fa8); for (const y of [0.45, 0.95, 1.4]) f.p(a + s * (w / 2 + 0.27), y, 0.16, 0.22, y === 0.95 ? LIME : 0xc9962e, 0.118); f.p(a + s * (w / 2 + 0.27), 0.95, 0.07, 0.08, 0x1d3550, 0.126); f.box(a + s * (w / 2 - 0.07), 0.78, -0.42, 0.06, 1.5, 0.66, GOLD2); }
      f.box(a, 1.7, 0.08, w + 0.9, 0.16, 0.22, GOLD2); for (let i = 0; i < 7; i++) f.p(a - 0.72 + i * 0.24, 1.7, 0.15, 0.12, 0xb5332a, 0.196); f.box(a, 2.12, 0.06, w + 0.86, 0.72, 0.12, 0x3f7fa8); for (let i = 0; i < 3; i++) { const x = a + (i - 1) * 0.6; f.p(x, 2.08, 0.46, 0.54, 0x2f6488, 0.126); f.p(x, 2.02, i === 1 ? 0.26 : 0.18, 0.4, i === 1 ? 0xb5533c : GOLD2, 0.14); f.p(x, 2.26, 0.11, 0.1, 0xd6a078, 0.15); torana(f, x, 2.36, 0.24, 0.14, CARVED, GOLD2); } for (const s of [-0.9, -0.3, 0.3, 0.9]) f.box(a + s, 2.1, 0.1, 0.07, 0.74, 0.1, TIMBER);
      lion(f, a - 1.12, 0.62, 0.86, LIME, 0xe0a83c); lion(f, a + 1.12, 0.62, 0.86, LIME, 0x3f9a7a); for (const s of [-1, 1]) { f.p(a + s * 1.12, 0.9, 0.3, 0.08, 0xf0901e, 0.62 + 0.23); f.box(a + s * 1.12, 1.22, 0.56, 0.2, 0.24, 0.2, s < 0 ? 0x3f7fa8 : 0xd8322b); f.box(a + s * 1.12, 1.4, 0.56, 0.14, 0.14, 0.14, 0xd6a078); }
      // Hanuman beside it: red from head to foot, on his tall red block, under his umbrella
      { const x = f.wx(gate[0] - 2.5, 0.95), z = f.wz(gate[0] - 2.5, 0.95); k.b.box(0.8, 0.16, 0.8, x, 0.08, z, STONE).box(0.6, 1.0, 0.6, x, 0.62, z, 0xa32620).box(0.76, 0.12, 0.76, x, 1.16, z, 0x7e1c18).box(0.5, 0.44, 0.46, x, 1.42, z, 0xf08a24, { tx: 0.7, tz: 0.7 }).box(0.3, 0.3, 0.3, x, 1.76, z, 0xd8301f).box(0.34, 0.12, 0.34, x, 1.94, z, 0xf0901e, { tx: 0.4, tz: 0.4 }); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.b.box(0.045, 2.5, 0.045, x + u * 0.42, 1.25, z + v * 0.42, 0x4a4440); k.b.prism(12, 1.24, 0.24, x, 2.42, z, CLOTH).prism(12, 1.3, 0.32, x, 2.68, z, 0x77747a, { tx: 0.12, tz: 0.12 }).prism(12, 1.26, 0.05, x, 2.29, z, 0xe0a83c); gajur(k, x, z, 2.82, 0.3); } }
    for (const q of [0, 2, 3]) { const { f, L } = g.side(q); white(f, L, H, fl, 121 + q); if (q === 2) balcony(f, 0, L, 1.9, H - 1.9, 0.5, BLACK, true); } g.roof(H, 0.74, 1.35, TILE, { perch });
    { const x = 44.35 * U, y = 15.2 * U, B = H + 0.55; for (let q = 0; q < 4; q++) bricks(wallAt(k, x, y, q, 1.45, 1.45), 0, 2.9, B - 0.4, B + 0.95, BRICK, 130 + q); temple(k, { x, y, steps: [], from: B + 0.4, half: 1.2, tiers: [{ e: 2.15, l: B + 1.85, i: 0.95, t: B + 2.65 }, { e: 1.6, l: B + 3.25, i: 0.68, t: B + 3.85 }, { e: 1.08, l: B + 4.35, i: 0.12, t: B + 4.98 }], body: 'brick', struts: 4, topSize: 0.9, perch }); }
    for (const [x0, y0, x1, y1] of [[45.3, 8.9, 50, 11.2], [47.8, 11.2, 50, 19.6]]) { const u = block(k, x0, y0, x1, y1); for (let q = 0; q < 4; q++) { const { f, L } = u.side(q); white(f, L, 3.0, [{ y0: 0.2, y1: 1.6, as: 'blind' }, { y0: 1.6, y1: 3.0, as: 'shut' }], 134 + q); } u.roof(3.0, 0.5, 1.15, TILE, { perch }); }
    { const u = block(k, 47.9, 9.0, 49.4, 10.6, 3.2); for (let q = 0; q < 4; q++) { const { f, L } = u.side(q); lime(f, L, 0, 1.5); shutters(f, L / 2, 0.95, 0.5, 0.6, q < 2); } hip(k, u.x, u.y, u.hx, u.hy, 0, 4.7, 0.4, 0.8, TILE); gajur(k, u.x, u.y, 5.5, 0.5); }
  });
  piece('Nasal Chowk, north side', k => {
    // (green shutters over a hall of yellow pillars; a black gallery over that; and the way in from the gate at its west end)
    const g = block(k, 45.0, 19.6, 49.9, 22.4), H = 3.5, S = g.side(0), door: Hole = [0.12, 1.75, 1.7]; { const { f, L } = S; white(f, L, H, [{ y0: 0.2, y1: 1.75, as: 'none' }, { y0: 1.75, y1: 2.5, as: 'none' }, { y0: 2.5, y1: H, as: 'none' }], 140, { holes: [door] }); through(f, door, 1.5, LIME2); f.box((door[0] + door[1]) / 2, door[2] + 0.08, 0.1, 1.9, 0.18, 0.24, GOLD2);
      const a0 = 2.0, a1 = L - 1.5; arcade(f, a0, a1, 0.36, 1.18, CREAM, 0xe0b34a, 0.72); f.box((a0 + a1) / 2, 0.18, 0.3, a1 - a0 + 0.3, 0.36, 0.6, STONE2); f.box((a0 + a1) / 2, 0.09, 0.74, a1 - a0 + 0.3, 0.18, 0.28, STONE); f.q(a0, 1.72, a1, 2.42, 0.05, 0x24463a); const n = 7; for (let i = 0; i < n; i++) shutters(f, a0 + ((i + 0.5) * (a1 - a0)) / n, 2.06, 0.32, 0.5, false, LIME, 0x24463a); f.ledge(a0 - 0.1, a1 + 0.1, 1.6, 1.7, 0.34, 0x3a4a46);
      balcony(f, 0, L, 2.5, H - 2.5, 0.42, BLACK, true); for (let i = 0; i < 6; i++) f.p(0.7 + i * ((L - 1.4) / 5), 2.98, 0.5, 0.74, HOLLOW, 0.02); f.p(L - 0.72, 1.0, 0.6, 1.1, TIMBER, 0.03); f.p(L - 0.72, 0.98, 0.42, 1.0, HOLLOW, 0.044); for (let i = 0; i < 9; i++) { const x = f.wx(a0 + 0.3 + i * 0.5, 0.52), z = f.wz(a0 + 0.3 + i * 0.5, 0.52); k.b.prism(6, 0.14, 0.13, x, 0.42, z, 0xb5613c).lump(0.22, 0.2, x, 0.57, z, i % 3 ? 0x4c8a42 : 0xe08a2a); } }
    for (const q of [2, 3]) { const { f, L } = g.side(q); white(f, L, H, [{ y0: 0.2, y1: 1.75, as: 'blind' }, { y0: 1.75, y1: H, as: 'shut' }], 141 + q); } g.roof(H, 0.7, 1.3, TILE, { perch });
  });
  piece('Panch Mukhi Hanuman', k => {
    // five round roofs one over another, each edged in red, on a white drum
    const x = 51.05 * U, y = 20.9 * U, n = 14, b = block(k, 49.9, 19.7, 52.1, 22.3); for (let q = 0; q < 4; q++) { const { f, L } = b.side(q); white(f, L, 3.4, [{ y0: 0.2, y1: 1.75, as: 'blind' }, { y0: 1.75, y1: 3.4, as: 'shut' }], 150 + q); f.ledge(0, L, 3.3, 3.44, 0.1, 0xfbf8f0, true); } k.b.box(b.hx * 2, 0.08, b.hy * 2, b.x, 3.42, b.y, LIME2).prism(16, 3.1, 0.7, x, 3.75, y, LIME).prism(16, 3.2, 0.1, x, 4.06, y, 0xfbf8f0);
    temple(k, { x, y, n, steps: [], from: 4.1, half: 1.4, tiers: [{ e: 2.15, l: 4.75, i: 1.2, t: 5.4 }, { e: 1.85, l: 5.95, i: 1.02, t: 6.5 }, { e: 1.55, l: 7.0, i: 0.84, t: 7.48 }, { e: 1.25, l: 7.92, i: 0.66, t: 8.32 }, { e: 0.95, l: 8.72, i: 0.12, t: 9.3 }], body: 'none', upper: 'cream', struts: 1, topSize: 0.8, top: 'gold', perch }); for (let q = 0; q < n; q++) { const t = Math.tan(Math.PI / n), w = wallAt(k, x, y, q, 1.4 * t, 1.4, n); w.q(0, 4.0, 2.8 * t, 5.2, 0, CREAM); w.p(1.4 * t, 4.5, 0.26, 0.3, q % 2 ? HOLLOW : 0x8c3a2a, 0.02); }
  });

  // ---------------------------------------------------------------- Mul Chowk: low, long roofs of old tile round a court
  piece('Mul Chowk', k => {
    const X0 = 50.2, Y0 = 22.3, X1 = 59.7, Y1 = 29.2, T = 2.2, H = 2.35, W: Hole = [(24.7 - Y0) * U, (26.3 - Y0) * U, 1.7];
    const w = block(k, X0, Y0, X0 + T, Y1), e = block(k, X1 - T, Y0, X1, Y1), n = block(k, X0 + T, Y0, X1 - T, Y0 + 1.9), s = block(k, X0 + T, Y1 - 1.6, X1 - T, Y1); old(w.side(1).f, w.side(1).L, H, [0], 160, { holes: [W], eave: 0.55, gap: 1.3 }); through(w.side(1).f, W, w.hx * 2, BRICK); { const f = w.side(1).f; arcade(f, 7.4, 10.6, 0.24, 1.3, BRICK, WOOD, 0.8); f.ledge(W[0] - 0.4, W[1] + 0.4, 1.7, 1.86, 0.2, TIMBER); }
    old(w.side(3).f, w.side(3).L, H, [0], 161, { holes: [[(Y1 - 26.3) * U, (Y1 - 24.7) * U, 1.7]], eave: 0.45 }); old(w.side(0).f, w.side(0).L, H, [0], 162); old(w.side(2).f, w.side(2).L, H, [0], 163); for (const [b, q] of [[e, 1], [e, 3], [e, 2], [n, 0], [n, 2], [s, 2]] as [ReturnType<typeof block>, number][]) old(b.side(q).f, b.side(q).L, H, [0], 164 + q, { eave: 0.45 });
    doors(s.side(2).f, s.side(2).L / 2, 0.2, 0.7, 1.05, GOLD2, 2); for (const b of [w, e]) b.roof(H, 0.62, 1.2, TILE, { perch }); hip(k, n.x, n.y, n.hx + 1.2, n.hy, 0, H, 0.62, 1.1, TILE, {}); hip(k, s.x, s.y, s.hx + 1.2, s.hy, 0, H, 0.5, 1.0, TILE, {});
    temple(k, { x: 54.95 * U, y: 28.4 * U, steps: [], from: H + 0.7, half: 0.6, tiers: [{ e: 1.2, l: H + 1.7, i: 0.46, t: H + 2.2 }, { e: 0.78, l: H + 2.6, i: 0.1, t: H + 3.05 }], body: 'brick', tile: 0xb98a3a, topSize: 0.6, struts: 2 });
    { const x = 49.55 * U, y = 28.3 * U; k.b.box(1.0, 0.3, 1.0, x, 0.15, y, STONE2).box(0.8, 0.9, 0.8, x, 0.75, y, LIME).box(0.98, 0.12, 0.98, x, 1.24, y, 0xfbf8f0).box(0.76, 0.24, 0.76, x, 1.42, y, LIME, { tx: 0.8, tz: 0.8 }).prism(8, 0.62, 0.4, x, 1.7, y, LIME, { tx: 0.4, tz: 0.4 }).box(0.04, 0.5, 0.3, x - 0.405, 0.65, y, HOLLOW); }
  });

  // ---------------------------------------------------------------- Lohan Chowk: brick and black timber, two skirts of tile all the way round, a different tower at each corner
  piece('Lohan Chowk', k => {
    const X0 = 50.6, Y0 = 29.5, X1 = 61, Y1 = 40.3, T = 2.7, H1 = 3.1, H2 = 4.75, way: Hole = [(34.0 - Y0) * U, (35.6 - Y0) * U, 1.8], o = block(k, X0, Y0, X1, Y1), i = block(k, X0 + T, Y0 + T, X1 - T, Y1 - T);
    for (let q = 0; q < 4; q++) {
      const { f, L } = o.side(q), holes = q === 1 ? [way] : []; old(f, L, H1, [0, 1.6], 170 + q, { holes, gap: 1.5, eave: 0.85, great: q === 0 ? [L * 0.36, 2.9, 1.86] : q === 1 ? [L * 0.4, 2.6, 1.98] : q === 3 ? [L * 0.5, 2.6, 1.86] : undefined }); if (q === 1) { through(f, way, T * U, BRICK); for (const a of [way[0], (way[0] + way[1]) / 2, way[1]]) f.box(a, 0.9, 0.08, 0.16, 1.8, 0.2, WOOD); f.ledge(way[0] - 0.5, way[1] + 0.5, 1.8, 1.96, 0.2, TIMBER); }
      const M = mid(k, o.x, o.y, q), A = q % 2 ? o.hy : o.hx, O = q % 2 ? o.hx : o.hy; slope(M, -A - 1.0, A + 1.0, H1, O + 1.0, -A + 0.35, A - 0.35, H1 + 0.72, O - 0.35, O, TILE); bar(M, [A + 1.0, H1 + 0.06, O + 1.0], [A - 0.35, H1 + 0.76, O - 0.35], 0.13, RIDGE); perch.push({ f: M, e: A + 0.9, l: H1, i: O - 0.35, t: H1 + 0.72, k: O + 1 });
      const u = wallAt(k, o.x, o.y, q, A - 0.35, O - 0.35), l = (A - 0.35) * 2; bricks(u, 0, l, H1 + 0.5, H2, BRICK, 180 + q); course(u, 0, l, H1 + 0.85); const n = Math.round(l / 1.5); for (let j = 0; j < n; j++) { jhya(u, (l * (j + 0.5)) / n, H1 + 1.2, 0.46, 0.34, rnd(q, j, 8) < 0.5, 0.16); strut(u, (l * (j + 0.95)) / n - 0.1, H2 - 0.5, H2 + 0.02, 0, 0.5); }
      const c = wallAt(k, i.x, i.y, (q + 2) % 4, q % 2 ? i.hy : i.hx, -(q % 2 ? i.hx : i.hy)), cl = (q % 2 ? i.hy : i.hx) * 2; old(c, cl, H2, [0, 1.6, 3.2], 190 + q, { holes: q === 1 ? [[(i.y / U + i.hy / U - 35.6) * U, (i.y / U + i.hy / U - 34.0) * U, 1.8]] : [], gap: 1.5, great: [cl / 2, 2.4, 1.9], plinth: true }); if (q !== 1) arcade(c, 0.6, cl - 0.6, 0.22, 1.24, BRICK, WOOD, 0.9);
      { const N = mid(k, i.x, i.y, (q + 2) % 4), O2 = -(q % 2 ? i.hx : i.hy); void N; void O2; }
    }
    // (the upper roof: a slope outward and one inward from a ridge over the middle of each range)
    for (let q = 0; q < 4; q++) { const M = mid(k, o.x, o.y, q), A = q % 2 ? o.hy : o.hx, O = q % 2 ? o.hx : o.hy, d = (T * U) / 2, e = 0.3; slope(M, -A - e, A + e, H2, O + e, -A + d, A - d, H2 + 0.95, O - d, O - 0.35, TILE); const B = mid(k, o.x, o.y, (q + 2) % 4), AI = A - T * U, OI = O - T * U; slope(B, -AI + 0.5, AI - 0.5, H2, -OI + 0.5, -A + d, A - d, H2 + 0.95, -(O - d), -OI, TILE); M.box(0, H2 + 1.0, O - d, (A - d) * 2, 0.13, 0.2, RIDGE); bar(M, [A + e, H2 + 0.06, O + e], [A - d, H2 + 1.0, O - d], 0.13, RIDGE); }
    // north-west, Kirtipur's: a room of lattice under a great curved roof of copper
    { const x = 52.2 * U, y = 31.1 * U, B = H2; for (let q = 0; q < 4; q++) { const f = wallAt(k, x, y, q, 2.1, 2.1), M = mid(k, x, y, q); bricks(f, 0, 4.2, B - 0.2, B + 1.55, BRICK, 200 + q); for (const a of [0.9, 2.1, 3.3]) jhya(f, a, B + 1.0, 0.5, 0.36, true, 0.1); slope(M, -2.75, 2.75, B + 1.6, 2.75, -1.9, 1.9, B + 2.05, 1.9, 2.1, TILE); bar(M, [2.75, B + 1.66, 2.75], [1.9, B + 2.1, 1.9], 0.11, RIDGE); for (let i = 0; i < 6; i++) strut(f, 0.35 + i * 0.7, B + 1.15, B + 1.6, 0, 0.48); }
      flare(k, x, y, 4, 1.8, B + 2.05, 2.05, B + 3.15); const P = [[2.75, 0], [2.6, 0.42], [2.2, 0.82], [1.55, 1.14], [0.75, 1.32], [0.05, 1.38]]; for (let q = 0; q < 4; q++) { const M = mid(k, x, y, q); for (let i = 0; i < P.length - 1; i++) { const [r0, h0] = P[i], [r1, h1] = P[i + 1]; for (let j = 0; j < 4; j++) { const s0 = -1 + j / 2, s1 = s0 + 0.5; M.g([s0 * r0, B + 3.1 + h0, r0], [s1 * r0, B + 3.1 + h0, r0], [s1 * r1, B + 3.1 + h1, r1], [s0 * r1, B + 3.1 + h1, r1], METAL, 0.96 + 0.08 * ((i + j) % 2)); } bar(M, [r0, B + 3.13 + h0, r0], [r1, B + 3.13 + h1, r1], 0.09, 0x4f564c); } face(M, [[-2.75, B + 3.08, 2.75], [2.75, B + 3.08, 2.75], [2.0, B + 3.2, 2.0], [-2.0, B + 3.2, 2.0]], WOOD, DOWN); M.q(-2.75, B + 3.02, 2.75, B + 3.12, 2.75, TIMBER); M.box(2.8, B + 3.02, 2.8, 0.14, 0.2, 0.14, 0x4f564c); } gajur(k, x, y, B + 4.46, 0.5); }
    // north-east, Bhaktapur's: eight sides
    { const x = 59.3 * U, y = 31.2 * U, B = H2, t = Math.tan(Math.PI / 8); for (let q = 0; q < 8; q++) { const f = wallAt(k, x, y, q, 1.9 * t, 1.9, 8); bricks(f, 0, 3.8 * t, B - 0.2, B + 1.3, BRICK, 210 + q); jhya(f, 1.9 * t, B + 0.95, 0.44, 0.3, true, 0.08); } flare(k, x, y, 8, 1.95, B + 1.3, 2.1, B + 2.25); temple(k, { x, y, n: 8, steps: [], from: B + 2.2, half: 2.0, tiers: [{ e: 2.8, l: B + 2.35, i: 0.12, t: B + 3.75 }], body: 'none', cloth: false, struts: 1, topSize: 0.8, perch }); }
    // south-east, Lalitpur's: a wide room of lattice under one broad roof
    { const x = 59.3 * U, y = 38.6 * U, B = H2; for (let q = 0; q < 4; q++) { const f = wallAt(k, x, y, q, 2.15, 2.15); bricks(f, 0, 4.3, B - 0.2, B + 1.5, BRICK, 220 + q); for (const a of [0.8, 2.15, 3.5]) jhya(f, a, B + 0.95, 0.44, 0.36, true, 0.12); } flare(k, x, y, 4, 2.2, B + 1.5, 2.45, B + 2.75); temple(k, { x, y, steps: [], from: B + 2.7, half: 2.4, tiers: [{ e: 3.35, l: B + 2.85, i: 0.12, t: B + 4.65 }], body: 'none', cloth: false, struts: 1, topSize: 1.0, perch }); }
  });
  // south-west, over the square: the great tower, nine storeys, four roofs
  piece('Basantapur tower', k => {
    const g = block(k, 47.1, 36.6, 51.2, 40.7), { x, y } = g; for (let q = 0; q < 4; q++) { const { f, L } = g.side(q); old(f, L, 5.0, [0, 1.65, 3.3], 230 + q, { gap: 1.6, eave: 1.05, great: [L / 2, 3.4, 3.55] }); if (q === 0) doors(f, L / 2, 0.24, 0.8, 1.05, 0x6b2a20, 1); }
    const T4 = [{ e: 4.45, l: 5.0, i: 2.75, t: 6.0 }, { e: 4.0, l: 7.25, i: 2.4, t: 8.15 }, { e: 3.55, l: 9.3, i: 2.05, t: 10.15 }, { e: 3.1, l: 11.3, i: 0.7, t: 12.65 }]; temple(k, { x, y, steps: [], from: 3, half: 3.28, tiers: T4, body: 'none', cloth: false, struts: 7, topSize: 0, perch });
    for (const [i, h0, y0, y1] of [[0, 2.78, 6.35, 7.2], [1, 2.42, 8.45, 9.25], [2, 2.08, 10.45, 11.25]]) { void i; flare(k, x, y, 4, h0, y0, h0 + 0.42, y1); } k.b.box(1.6, 0.34, 1.6, x, 12.75, y, 0x6b4a38).box(1.8, 0.08, 1.8, x, 12.95, y, RIDGE); for (const s of [-0.5, 0, 0.5]) gajur(k, x + s, y, 12.98, s ? 0.55 : 0.75);
  });

  // ---------------------------------------------------------------- in Nasal Chowk: the low stage kings were crowned on, and flowers in pots round a bed
  piece('In Nasal Chowk', k => {
    const x = 47 * U, y = 30.2 * U; k.b.box(3.6, 0.16, 3.6, x, 0.08, y, STONE2).box(3.3, 0.14, 3.3, x, 0.23, y, 0xa8654c).box(3.36, 0.03, 3.36, x, 0.29, y, STONE); k.b.box(2.2, 0.3, 1.0, 48.9 * U, 0.15, 35.2 * U, STONE2); for (let i = 0; i < 12; i++) { const u = 48.9 * U - 0.95 + (i % 6) * 0.38, v = 35.2 * U + (i < 6 ? -0.32 : 0.32); k.b.prism(6, 0.2, 0.18, u, 0.39, v, 0xb5613c).lump(0.3, 0.3, u, 0.6, v, i % 3 ? 0x4c8a42 : i % 2 ? 0xe0a030 : 0xc93a4a); }
  });
}
export { winged };
