// The roofs of houses that stand wall to wall, each house its own, as in Kathmandu: never one roof over several, and hardly ever two at one height, so that the bare side of the taller shows over the lower.
// Three kinds, after photographs of the old city from above. `tile`: an old house, two plain slopes to a level ridge that runs along the street, a gable at either end. `flat`: a terrace with a low wall round it, and on
// some a stair room and a water tank. `sheet`: one slope of metal sheets. The outlines come from packed.ts. Used when a map is built, never in the game.
import { areaOf, type P } from './outline';
import { neighbours, within, type Packed } from './packed';

export type Kind = 'tile' | 'flat' | 'sheet';
/** How steep tiles and sheets lie, and how high the wall round a terrace is. */
export const PITCH = 0.5, SHEET = 0.12, RIM = 0.2;
/** A strip of wall over a neighbour or under a gable: from a to b, its foot and its top at either end. */
export interface Strip { a: P; b: P; za: number[]; zb: number[]; /** Over a neighbour: bare brick. */ party: boolean }
export interface Top {
  kind: Kind; q: P[]; /** Where its walls end. */ eave: number; /** The way in from its front. */ m: P;
  /** The sloping faces, those that reach out beyond the walls, and their edges: each corner [x, y, height]. */ slopes: number[][][]; outer: number[][][]; rims: { a: number[]; b: number[]; gable: boolean }[]; ridge?: number[][];
  strips: Strip[]; /** A terrace: its floor, inside the wall round it. */ floor?: P[]; /** Its stair room: middle, half its length along the front, half its depth. */ room?: { at: P; l: number; d: number }; tank?: { at: P; z: number };
}
const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1]], len = (p: P) => Math.hypot(p[0], p[1]), unit = (p: P): P => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; }, add = (p: P, d: P, t: number): P => [p[0] + d[0] * t, p[1] + d[1] * t], dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1], X = (a: P, b: P) => a[0] * b[1] - a[1] * b[0], lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const WORTH = { street: 3, square: 2.5, gully: 1, back: 0.2 }, hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 9.1) * 43758.5453; return v - Math.floor(v); };

interface Shape { kind: Kind; q: P[]; eave: number; m: P; lo: number; deep: number }
/** How high its roof is over a place, carried on beyond its walls. */
const over = (s: Shape, p: P) => { const t = dot(p, s.m) - s.lo; return s.kind === 'flat' ? s.eave + RIM : s.kind === 'sheet' ? s.eave + t * SHEET : s.eave + Math.min(t, s.deep - t) * PITCH; };
/** One side of a line. */
const side = (q: P[], f: (p: P) => number) => q.flatMap((v, i): P[] => { const w = q[(i + 1) % q.length], a = f(v), b = f(w); return [...(a >= -1e-9 ? [v] : []), ...((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9) ? [lerp(v, w, a / (a - b))] : [])]; });
/** Drawn in from every side by d. */
const inset = (q: P[], d: number) => q.map((p, i): P => { const n = q.length, a = unit(sub(p, q[(i + n - 1) % n])), b = unit(sub(q[(i + 1) % n], p)), A = add(p, [-a[1], a[0]], d), B = add(p, [-b[1], b[0]], d), x = X(a, b); return Math.abs(x) < 0.05 ? A : add(A, a, X(sub(B, A), b) / x); });

/** The roofs: `want` says what kind a house has and how high its walls are. A house too deep, or not plain enough, for tiles has a terrace, as such plots do. */
export function rooftops(houses: Packed[], want: (i: number) => { kind: Kind; eave: number }): Top[] {
  const S = houses.map((h, i): Shape => {
    const w = want(i), q = h.q, sides = h.walls.filter(v => len(sub(v.b, v.a)) > 0.8).sort((a, b) => len(sub(b.b, b.a)) * WORTH[b.on] - len(sub(a.b, a.a)) * WORTH[a.on]), f = sides[0] ?? { a: q[0], b: q[1] }, u = unit(sub(f.b, f.a)), m: P = [-u[1], u[0]], t = q.map(p => dot(p, m)), lo = Math.min(...t), deep = Math.max(...t) - lo;
    const bent = q.some((p, k) => X(sub(p, q[(k + q.length - 1) % q.length]), sub(q[(k + 1) % q.length], p)) < -0.06), kind = w.kind === 'tile' && (bent || deep > 5.4 || deep < 1.4) ? 'flat' : w.kind === 'sheet' && bent ? 'flat' : w.kind; return { kind, q, eave: w.eave, m, lo, deep };
  });
  const by = neighbours(S.map(s => s.q));
  return S.map((s, i): Top => {
    const { q, m } = s, n = q.length, h = houses[i], z = (p: P) => over(s, p), at = (p: P) => [p[0], p[1], z(p)], mid = (p: P) => dot(p, m) - s.lo - s.deep / 2, out: Top = { kind: s.kind, q, eave: s.eave, m, slopes: [], outer: [], rims: [], strips: [] };
    /** The neighbour just beyond a place on the wall, and how high it is there. */
    const beside = (p: P, o: P) => { const e = add(p, o, 0.07), j = by[i].find(k => within(S[k].q, e)) ?? -1; return j < 0 ? 0 : over(S[j], p); };
    // the walls that are not open: from the neighbour's roof up, where this house is the taller
    const reach: number[] = [];
    q.forEach((a, k) => {
      const b = q[(k + 1) % n], L = len(sub(b, a)); if (L < 0.01) { reach.push(0); return; } const u = unit(sub(b, a)), o: P = [u[1], -u[0]], open = h.walls.filter(w => Math.abs(X(u, sub(w.a, a))) < 0.03 && Math.abs(X(u, sub(w.b, a))) < 0.03 && dot(unit(sub(w.b, w.a)), u) > 0.99).map(w => [dot(sub(w.a, a), u), dot(sub(w.b, a), u)]), cuts = [...new Set([...Array.from({ length: Math.max(4, Math.ceil(L / 0.06)) + 1 }, (_, e, N = Math.max(4, Math.ceil(L / 0.06))) => (e / N) * L), ...open.flat().filter(t => t > 0 && t < L)])].sort((x, y) => x - y).filter((t, e, l) => !e || t - l[e - 1] > 1e-6), M = cuts.length - 1;
      const isOpen = (t: number) => open.some(([x, y]) => t > x && t < y); let low = 0, n0 = 0;
      const P0 = cuts.map(t => add(a, u, t)), seg = Array.from({ length: M }, (_, e) => { const t = (cuts[e] + cuts[e + 1]) / 2, c = add(a, u, t), free = isOpen(t); if (free || beside(c, o) < z(c) - 0.12) low++; n0++; const foot = (p: P) => (free ? Math.min(z(p), s.kind === 'flat' ? s.eave + RIM : s.eave) : beside(add(p, sub(c, p), 0.02), o)); return { free, w: cuts[e + 1] - cuts[e], fa: foot(P0[e]), fb: foot(P0[e + 1]), ta: z(P0[e]), tb: z(P0[e + 1]) }; });
      for (let e = 0; e < M; ) { let f = e; const g = seg[e], df = (g.fb - g.fa) / g.w, dt = (g.tb - g.ta) / g.w; while (f + 1 < M && seg[f + 1].free === g.free && Math.abs(seg[f + 1].fa - seg[f].fb) < 0.004 && Math.abs((seg[f + 1].fb - seg[f + 1].fa) / seg[f + 1].w - df) < 0.03 && Math.abs((seg[f + 1].tb - seg[f + 1].ta) / seg[f + 1].w - dt) < 0.03) f++; const l = seg[f]; if (g.ta - g.fa > 0.012 || l.tb - l.fb > 0.012) { const sink = g.free ? 0 : 0.05; out.strips.push({ a: P0[e], b: P0[f + 1], za: [Math.min(g.fa, g.ta) - sink, Math.max(g.fa, g.ta)], zb: [Math.min(l.fb, l.tb) - sink, Math.max(l.fb, l.tb)], party: !g.free }); } e = f + 1; }
      const share = low / n0, anyOpen = open.length > 0; reach.push(s.kind === 'flat' || share < 0.98 ? 0 : Math.abs(dot(o, m)) > 0.75 ? (anyOpen ? 0.26 : 0.12) : 0.1);
    });
    if (s.kind === 'flat') {
      const f = inset(q, 0.1); out.floor = f; const u: P = [m[1], -m[0]], fits = (c: P, l: number, d: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([x, y]) => within(f, add(add(c, u, x * l), m, y * d))), spot = (l: number, d: number, back: boolean) => { let best: P | undefined, top = -1e9; const T = q.map(p => dot(p, m)), W = q.map(p => dot(p, u)); for (let x = Math.min(...W); x < Math.max(...W); x += 0.1) for (let y = Math.min(...T); y < Math.max(...T); y += 0.1) { const c: P = add(add([0, 0], u, x), m, y), v = (back ? y : -y) * 2 + x * (hash(i) < 0.5 ? 1 : -1); if (v > top && fits(c, l, d)) { top = v; best = c; } } return best; };
      const big = Math.abs(areaOf(q)); if (big > 5 && hash(i, 1) < 0.7) { const c = spot(0.62, 0.5, true); if (c) out.room = { at: c, l: 0.55, d: 0.43 }; }
      if (hash(i, 2) < 0.5) { if (out.room) out.tank = { at: out.room.at, z: s.eave + 0.95 }; else { const c = spot(0.35, 0.35, true); if (c) out.tank = { at: c, z: s.eave + 0.02 }; } } return out;
    }
    const halves = s.kind === 'sheet' ? [q] : [side(q, p => -mid(p)), side(q, mid)]; for (const c of halves) if (c.length > 2 && Math.abs(areaOf(c)) > 0.01) out.slopes.push(c.map(at));
    // beyond the walls the slopes run on: two sides that meet at a corner meet in one line
    const far = (k: number, end: boolean): P => { const a = q[k], b = q[(k + 1) % n], u = unit(sub(b, a)), o: P = [u[1], -u[0]], p = end ? b : a, r = reach[k], j = end ? (k + 1) % n : (k + n - 1) % n, r2 = reach[j], v = unit(sub(q[(j + 1) % n], q[j])), o2: P = [v[1], -v[0]], x = X(u, v), from = add(p, o, r); if (!r2 || Math.abs(x) < 0.05) return from; const t = X(sub(add(p, o2, r2), from), v) / x; return Math.abs(t) > 0.8 ? from : add(from, u, t); };
    q.forEach((a, k) => { if (!reach[k]) return; const b = q[(k + 1) % n], A = far(k, false), B = far(k, true), u = unit(sub(b, a)), strip = [a, A, B, b]; for (const c of s.kind === 'sheet' ? [strip] : [side(strip, p => -mid(p)), side(strip, mid)]) if (c.length > 2 && Math.abs(areaOf(c)) > 0.002) out.outer.push(c.map(at)); const ga = mid(A), gb = mid(B), gable = Math.abs(dot(u, m)) > 0.66, cutAt = s.kind === 'tile' && ga * gb < 0 ? lerp(A, B, ga / (ga - gb)) : undefined; for (const [x, y] of cutAt ? [[A, cutAt], [cutAt, B]] : [[A, B]]) out.rims.push({ a: at(x), b: at(y), gable }); });
    if (s.kind === 'tile') { const c: P[] = []; q.forEach((a, k) => { const b = q[(k + 1) % n], x = mid(a), y = mid(b); if (x * y < 0) { const p = lerp(a, b, x / (x - y)), g = reach[k] && Math.abs(dot(unit(sub(b, a)), m)) > 0.66 ? reach[k] : 0, u = unit(sub(b, a)); c.push(add(p, [u[1], -u[0]], g)); } }); if (c.length === 2) out.ridge = c.map(at); }
    return out;
  });
}
/** What is wrong with some roofs, in words. A map does not build while this has anything to say. */
export function faults(tops: Top[]): string[] {
  const out: string[] = []; tops.forEach((t, i) => { const at = `house ${i} at ${t.q[0].map(v => v.toFixed(1)).join()}`, a = Math.abs(areaOf(t.q)), c = t.kind === 'flat' ? a : t.slopes.reduce((n, s) => n + Math.abs(areaOf(s.map((p): P => [p[0], p[1]]))), 0); if (Math.abs(a - c) > 0.1) out.push(`${at}: its roof leaves ${(a - c).toFixed(1)} uncovered`); if (t.floor && (Math.abs(areaOf(t.floor)) > a || areaOf(t.floor) * areaOf(t.q) < 0)) out.push(`${at}: its terrace is turned inside out`); if (t.kind === 'tile' && !t.ridge) out.push(`${at}: no ridge`); }); return out;
}
