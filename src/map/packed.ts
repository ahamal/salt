// Houses packed wall to wall, from nothing but their outlines on the ground (the outlines share their edges): it makes them ready to build on, and works out which walls stand open and which are shared. Their roofs are in
// rooftops.ts. Used when a map is built, never in the game.
import { areaOf, common, cut, grow, join, type P, type Piece } from './outline';

export type Side = 'street' | 'gully' | 'square' | 'back';
/** A piece of wall that can be seen, from a to b with the house on the right of the way it runs (y south). */
export interface Wall { a: P; b: P; on: Side }
export interface Packed { q: P[]; block: number; walls: Wall[] }

const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1]], len = (p: P) => Math.hypot(p[0], p[1]), unit = (p: P): P => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; }, add = (p: P, d: P, t: number): P => [p[0] + d[0] * t, p[1] + d[1] * t], X = (a: P, b: P) => a[0] * b[1] - a[1] * b[0], dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1], lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const one = (out: P[]): Piece[] => [{ out, holes: [] }], A = (q: P[]) => Math.abs(areaOf(q)), sun = (q: P[]) => (areaOf(q) < 0 ? q.slice().reverse() : q);
export const within = (p: P[], [x, y]: P) => { let h = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) h = !h; return h; };

/** For each outline, the others whose boxes come within `by` of its own, in their order: whoever asks what stands beside a house need not ask the whole town. */
export function neighbours(all: P[][], by = 0.4): number[][] {
  const B = all.map(boxOf), CELL = 8, grid = new Map<string, number[]>(), keys = (b: number[], f: (k: string) => void) => { for (let x = Math.floor((b[0] - by) / CELL); x <= Math.floor((b[2] + by) / CELL); x++) for (let y = Math.floor((b[1] - by) / CELL); y <= Math.floor((b[3] + by) / CELL); y++) f(`${x},${y}`); };
  B.forEach((b, i) => { if (all[i].length) keys(b, k => { const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }); });
  return B.map((b, i) => { const s = new Set<number>(); if (all[i].length) keys(b, k => { for (const j of grid.get(k) ?? []) if (j !== i && meet(B[j], b, by)) s.add(j); }); return [...s].sort((a, c) => a - c); });
}
const boxOf = (q: P[]) => { const x = q.map(p => p[0]), y = q.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }, meet = (a: number[], b: number[], by: number) => a[0] < b[2] + by && a[2] > b[0] - by && a[1] < b[3] + by && a[3] > b[1] - by;
/** A bite out of a wall too small to build round, such as the end of a gully leaves, is filled in again. */
const unbitten = (q0: P[]): P[] => { let q = q0; for (;;) { const n = q.length; if (n < 5) return q; const k = q.findIndex((p, i) => { const a = q[(i + n - 1) % n], c = q[(i + 1) % n], off = X(unit(sub(c, a)), sub(p, a)); return off > 0 && Math.min(len(sub(p, a)), len(sub(c, p))) < 0.7 && off < 0.5; }); if (k < 0) return q; q = q.filter((_, i) => i !== k); } };
/** The outlines made ready to build on: drawn back from the gullies and squares, so that somebody can pass, and with the slits closed that were left between two of them. */
export function ready(houses: { q: P[]; block: number }[], clear: Piece[]): { q: P[]; block: number }[] {
  const H = houses.map(h => { const c = cut(one(sun(h.q)), clear).sort((a, b) => A(b.out) - A(a.out))[0]; return { q: c ? unbitten(plain(c.out, 0.03)) : [], block: h.block }; }).filter(h => h.q.length > 2 && A(h.q) > 1.5);
  for (const b of new Set(H.map(h => h.block))) { const mine = H.filter(h => h.block === b), all = join(mine.map(h => h.q)), mass = cut(grow(grow(all, 0.24), -0.24), clear); for (const s of cut(mass, all)) { if (A(s.out) < 0.003) continue; const near = grow([s], 0.04), sb = boxOf(s.out), best = mine.filter(h => meet(boxOf(h.q), sb, 0.2)).map(h => ({ h, t: common(near, one(h.q)).reduce((n, k) => n + A(k.out), 0) })).sort((x, y) => y.t - x.t)[0]; if (!best || best.t <= 0) continue; const hb = boxOf(best.h.q), others = join(mine.filter(h => h !== best.h && (meet(boxOf(h.q), hb, 0.5) || meet(boxOf(h.q), sb, 0.5))).map(h => h.q)), l = grow(grow(cut(grow(join([best.h.q, s.out]), 0.02), others), -0.12), 0.1); if (l.length === 1 && !l[0].holes.length && Math.abs(A(l[0].out) - A(best.h.q)) < A(s.out) - s.holes.reduce((n, k) => n + A(k), 0) + 0.15) best.h.q = plain(l[0].out, 0.03); } }
  // (neighbours whose corners all but touch have the one corner between them; and a corner all but on a neighbour's wall is on it)
  for (const b of new Set(H.map(h => h.block))) { const mine = H.filter(h => h.block === b), all = mine.flatMap((h, i) => h.q.map((p, k) => ({ i, k, p }))), done = new Set<number>(); all.forEach((c, x) => { if (done.has(x)) return; const set = all.flatMap((d, y) => (!done.has(y) && len(sub(d.p, c.p)) < 0.31 ? [y] : [])); if (new Set(set.map(y => all[y].i)).size < 2) return; const m = set.reduce<P>((s, y) => [s[0] + all[y].p[0] / set.length, s[1] + all[y].p[1] / set.length], [0, 0]); for (const y of set) { done.add(y); mine[all[y].i].q[all[y].k] = m; } });
    for (const h of mine) h.q = h.q.filter((p, i) => len(sub(p, h.q[(i + 1) % h.q.length])) > 0.02);
    for (const h of mine) h.q = h.q.map((p): P => { for (const o of mine) if (o !== h && !o.q.some(r => len(sub(r, p)) < 0.01)) for (let i = 0; i < o.q.length; i++) { const a = o.q[i], e = sub(o.q[(i + 1) % o.q.length], a), s = dot(sub(p, a), e) / dot(e, e), f = add(a, e, s); if (s > 0 && s < 1 && len(sub(p, f)) < 0.27) return f; } return p; }); }
  // (a corner on a crossing that would stick out like a beak has its point cut off, wide enough for a door)
  const wide = grow(clear, 1.1), clearOf = (p: P) => wide.some(k => within(k.out, p)), shut = (p: P, but: { q: P[] }) => H.some(h => h !== but && within(h.q, p)); for (const h of H) { const g = angles(h.q); h.q = h.q.flatMap((p, i): P[] => { if (g[i] > 86 || clearOf(p)) return [p]; const n = h.q.length, a = h.q[(i + n - 1) % n], c = h.q[(i + 1) % n], u = unit(sub(a, p)), v = unit(sub(c, p)), out = add([0, 0], unit([u[0] + v[0], u[1] + v[1]]), -1); if (shut(add(p, out, 0.25), h) || shut(add(add(p, u, 0.9), [v[0] * -1, v[1] * -1], 0.2), h) || shut(add(add(p, v, 0.9), [u[0] * -1, u[1] * -1], 0.2), h)) return [p]; const d = Math.min(g[i] < 74 ? 0.95 : 0.6, len(sub(a, p)) * 0.3, len(sub(c, p)) * 0.3); return [add(p, u, d), add(p, v, d)]; }); }
  return H;
}
/** What each house shows: every stretch of its walls with open ground before it. */
export function walls(houses: { q: P[]; block: number }[], what: (p: P) => Side): Packed[] {
  const all = houses.map(h => sun(h.q)), by = neighbours(all); return houses.map((h, k) => { const q = all[k], out: Wall[] = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length], L = len(sub(b, a)), u = unit(sub(b, a)), n: P = [u[1], -u[0]], m = Math.max(2, Math.round(L / 0.12)); let from = -1, on: Side = 'back'; const close = (t0: number) => { const t = (1 - t0) * L < 0.28 ? 1 : t0; if (from > 0 && from * L < 0.28) from = 0; if (from >= 0 && (t - from) * L > 0.3) out.push({ a: lerp(a, b, from), b: lerp(a, b, t), on }); from = -1; };
      for (let s = 0; s < m; s++) { const p = add(lerp(a, b, (s + 0.5) / m), n, 0.16), shut = by[k].some(j => within(all[j], p)), w = shut ? 'back' : what(add(lerp(a, b, (s + 0.5) / m), n, 0.3)); if (from >= 0 && (shut || w !== on)) close(s / m); if (!shut && from < 0) { from = s / m; on = w; } } close(1); });
    // (a stretch too short to be a wall of its own belongs to the one before it)
    out.forEach((w, i) => { const v = out[i + 1]; if (v && len(sub(v.a, w.b)) < 0.31 && Math.abs(X(unit(sub(w.b, w.a)), unit(sub(v.b, v.a)))) < 0.02) w.b = v.a; });
    return { q, block: h.block, walls: out }; });
}
const angles = (q: P[]) => q.map((b, i) => { const a = unit(sub(q[(i + q.length - 1) % q.length], b)), c = unit(sub(q[(i + 1) % q.length], b)), g = (Math.acos(Math.max(-1, Math.min(1, dot(a, c)))) * 180) / Math.PI; return X(c, a) < 0 ? 360 - g : g; });
/** No corner that does nothing. */
const plain = (q0: P[], by = 0.09): P[] => { const q = sun(q0).slice(); for (;;) { let k = -1, least = by; const n = q.length; if (n < 4) return q; for (let i = 0; i < n; i++) { const a = q[(i + n - 1) % n], c = q[(i + 1) % n], off = Math.abs(X(unit(sub(c, a)), sub(q[i], a))); if (off < least) { least = off; k = i; } } if (k < 0) return q; q.splice(k, 1); } };
