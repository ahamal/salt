// The land between streets, divided among families again and again (docs/FINISH_KATHMANDU.md, part 2): a block is cut across its length into plots, and along it into a row for each street, until each piece is as wide and as deep as a house.
// So houses share walls and nothing is left over. Every cut runs square to the street it comes from, as near as the block allows, which is what keeps a house looking like a house. Used when a map is built, never in the game.
import { areaOf, common, cut, grow, join, plainer, type P, type Piece } from './outline';
import { neighbours } from './packed';

export interface Rule {
  /** How wide a house is on its street, from and to; how deep one likes to be, and the most it may be. */
  wide: [number, number]; deep: number; most: number;
  /** Ground smaller than this is no house: it goes to a neighbour, or is built over low. */
  least: number;
}
export const PACKED: Rule = { wide: [1.9, 2.9], deep: 3.4, most: 5, least: 3 };
export interface Plot { q: P[]; /** Too small or too shut in to be a house: built over low, behind the others. */ low?: boolean }

const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1]], len = (p: P) => Math.hypot(p[0], p[1]), dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1], X = (a: P, b: P) => a[0] * b[1] - a[1] * b[0], unit = (p: P): P => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; }, lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const A = (q: P[]) => Math.abs(areaOf(q)), rnd = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
/** The smallest box round an outline: its long way, and how long and how deep it is. */
function box(q: P[]) {
  let best = { u: [1, 0] as P, L: 1e9, S: 1e9, a0: 0, b0: 0 }, area = Infinity;
  q.forEach((a, i) => { const e = sub(q[(i + 1) % q.length], a); if (len(e) < 0.4) return; const u = unit(e), v: P = [-u[1], u[0]]; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const p of q) { const s = dot(p, u), t = dot(p, v); a0 = Math.min(a0, s); a1 = Math.max(a1, s); b0 = Math.min(b0, t); b1 = Math.max(b1, t); } const w = a1 - a0, h = b1 - b0; if (w * h < area - 1e-6) { area = w * h; best = w >= h ? { u, L: w, S: h, a0, b0 } : { u: v, L: h, S: w, a0: b0, b0: -a1 }; } });
  return { ...best, full: A(q) / (area || 1) };
}
/** Both sides of the line through c along d. */
function halve(q: P[], c: P, d: P): P[][] {
  const bent = q.some((p, i) => X(sub(p, q[(i + q.length - 1) % q.length]), sub(q[(i + 1) % q.length], p)) < -1e-6);
  if (bent) { const u = unit(d), v: P = [-u[1], u[0]], F = 400, at = (s: number, t: number): P => [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t], one: Piece[] = [{ out: q, holes: [] }]; return [[at(-F, 0), at(F, 0), at(F, F), at(-F, F)], [at(F, 0), at(-F, 0), at(-F, -F), at(F, -F)]].flatMap(h => common(one, [{ out: h, holes: [] }]).map(p => sun(p.out))); }
  const f = (p: P) => X(d, sub(p, c)), side = (s: 1 | -1) => q.flatMap((v, i): P[] => { const w = q[(i + 1) % q.length], a = f(v) * s, b = f(w) * s; return [...(a >= -1e-9 ? [v] : []), ...((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9) ? [lerp(v, w, a / (a - b))] : [])]; });
  return [side(1), side(-1)].filter(h => h.length > 2);
}
const inside = (q: P[], [x, y]: P) => { let h = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) h = !h; return h; };
const sun = (q: P[]) => (areaOf(q) < 0 ? q.slice().reverse() : q);
/** Without corners that do nothing. */
const tidy = (q0: P[]): P[] => { let q = q0.filter((p, i) => len(sub(p, q0[(i + 1) % q0.length])) > 0.02); for (;;) { const i = q.findIndex((p, k) => { const a = q[(k + q.length - 1) % q.length], b = q[(k + 1) % q.length]; return Math.abs(X(unit(sub(b, a)), sub(p, a))) < 0.02; }); if (i < 0 || q.length < 4) return q; q = q.filter((_, k) => k !== i); } };
/** How far from a house a piece is: thin points, skewed corners, too many of them, and what is missing of its box. */
function odd(q: P[]): number {
  if (q.length < 3) return 9; let bad = 0; const n = q.length;
  q.forEach((p, i) => { const a = sub(q[(i + n - 1) % n], p), b = sub(q[(i + 1) % n], p), g = (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b) || 1)))) * 180) / Math.PI; if (X(b, a) < 0) { bad += 0.5; return; } if (g < 62) bad += 1.2 + (62 - g) / 20; else if (g < 78) bad += (78 - g) / 22; if (len(b) < 0.6) bad += 0.35; });
  return bad + Math.max(0, n - 4) * 0.12 + (1 - box(q).full) * 1.6;
}

/** How wide a gully is that had to be let in, so that the houses in the middle of a deep block have a way to their doors. */
const GULLY = 1.6;
/** One block, divided. `seed`: any number, the same each time for the same block. `free`: is this open ground? `gullies`: those let in are put here. */
export function divide(block: Piece, rule: Rule, seed: number, free: (p: P) => boolean = () => false, gullies: P[][] = []): Plot[] {
  const done: P[][] = []; let turn = 0;
  // (a block with a hole in it, a court or a place, is first cut through there)
  const whole = (p: Piece, deep = 0): P[][] => { if (!p.holes.length || deep > 8) return [sun(plainer(p.out, 0.16))]; const h = p.holes[0], c = h.reduce<P>((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]), u = box(p.out).u, v: P = [-u[1], u[0]], F = 400, at = (s: number, t: number): P => [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t]; return [[at(0, -F), at(F, -F), at(F, F), at(0, F)], [at(-F, -F), at(0, -F), at(0, F), at(-F, F)]].flatMap(k => common([p], [{ out: k, holes: [] }]).flatMap(q => whole(q, deep + 1))); };
  const go = (q0: P[], depth: number) => {
    const q = tidy(q0); if (q.length < 3 || A(q) < 0.02) return; const b = box(q), k = ++turn, v: P = [-b.u[1], b.u[0]], like = rule.wide[0] + (rule.wide[1] - rule.wide[0]) * rnd(seed, k), at = (s: number, t: number): P => [b.u[0] * (b.a0 + s) + v[0] * (b.b0 + t), b.u[1] * (b.a0 + s) + v[1] * (b.b0 + t)];
    if (depth > 24 || A(q) < rule.least * 1.25 || (b.S <= rule.most && b.L <= Math.max(rule.wide[1] * 1.15, like * 1.4)) || (b.L <= rule.most && b.S <= rule.wide[1] * 1.3)) { done.push(q); return; }
    // too deep for two rows: a gully between them, straight along the middle, in from whichever end is open and as far as the last houses; and if neither end is, in from the side
    if (b.S > rule.most * 2.1 && b.L > 6 && depth < 12) {
      const near = (s: number, t: number) => [0.5, 1, 1.5].some(e => free(at(s < 0 ? s - e + 0.6 : s + e - 0.6, t))), ends = (t: number) => [-0.1, b.L + 0.1].map(s => near(s, t)), sides = (s: number) => [free(at(s, -0.5)), free(at(s, b.S + 0.5))]; let strip: P[] | undefined;
      const rect = (s0: number, s1: number, t0: number, t1: number): P[] => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], back = rule.deep + 0.6;
      for (const t of [0.5, 0.44, 0.56, 0.38, 0.62]) { const m = b.S * t, [a, c] = ends(m); if (a || c) { strip = rect(a ? -2 : back, c ? b.L + 2 : b.L - back, m - GULLY / 2, m + GULLY / 2); break; } }
      if (!strip) for (const s of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) { const m = b.L * s, [a, c] = sides(m); if (a || c) { strip = rect(m - GULLY / 2, m + GULLY / 2, a ? -2 : back, c ? b.S + 2 : b.S - back); break; } }
      if (strip) { const own = common([{ out: q, holes: [] }], join([strip])); if (own.length) { for (const p of own) gullies.push(p.out); const left = cut([{ out: q, holes: [] }], own), old = free; free = p => old(p) || own.some(g => inside(g.out, p)); for (const p of left) for (const r of whole(p)) go(r, depth + 1); return; } }
    }
    const tries: { s: number; h: P[][] }[] = [], put = (c: P, d: P, off: number) => { const h = halve(q, c, d).map(tidy).filter(p => p.length > 2 && A(p) > 0.02); if (h.length < 2) return; const small = h.reduce((n, p) => n + (A(p) < rule.least ? 1.5 : 0) + Math.max(0, 1.7 - box(p).S) * 4, 0); /* (a sliver is the worst of all) */ tries.push({ s: Math.max(...h.map(odd)) + h.reduce((n, p) => n + odd(p), 0) * 0.3 + small + off, h }); };
    // the ways a cut may run: with the box, or square to (or along) any long side of the block
    const ways: P[] = [b.u]; q.forEach((p, i) => { const e = sub(q[(i + 1) % q.length], p); if (len(e) < 1.6) return; const u = unit(e); for (const w of [u, [-u[1], u[0]] as P]) if (!ways.some(o => Math.abs(X(o, w)) < 0.05)) ways.push(w); });
    const along = ways.filter(w => Math.abs(dot(w, b.u)) > 0.86), across = [v, ...ways.filter(w => Math.abs(dot(w, b.u)) < 0.5)];
    if (b.S > rule.most) {
      // too deep for one row: a row to each side; and where that leaves too much, what is between is for whoever can reach it, or is built over low
      const rows = b.S <= rule.most * 2 ? [0.5, 0.45, 0.55, 0.4, 0.6] : b.S < rule.most * 3 ? [rule.deep / b.S, 1 - rule.deep / b.S] : [rule.deep / b.S, 1 - rule.deep / b.S, 0.5];
      for (const t of rows) for (const w of along) put(at(b.L / 2, b.S * t), w, Math.abs(t - 0.5) * 0.3);
      // (or, where it is as deep as it is long, across)
      if (b.L < b.S * 1.5) for (const t of [0.5, 0.42, 0.58]) for (const w of across) put(at(b.L * t, b.S / 2), w, 0.25);
    } else {
      const n = Math.max(2, Math.round(b.L / like)), m = Math.max(1, Math.min(n - 1, Math.round(n / 2 + (rnd(seed, k + 500) - 0.5) * 1.2))); for (const e of [0, -0.12, 0.12, -0.25, 0.25]) for (const w of across) put(at((b.L * (m + e)) / n, b.S / 2), w, Math.abs(e) * 0.8);
      // (a block that bends is cut at its bend, from the corner inwards)
      q.forEach((p, i) => { const a = sub(p, q[(i + q.length - 1) % q.length]), c = sub(q[(i + 1) % q.length], p); if (X(a, c) < -0.05 * len(a) * len(c)) for (const w of [v, unit([-c[1], c[0]]), unit([-a[1], a[0]])]) put(p, w, 0.05); });
    }
    if (b.S > rule.most) q.forEach((p, i) => { const a = sub(p, q[(i + q.length - 1) % q.length]), c = sub(q[(i + 1) % q.length], p); if (X(a, c) < -0.25 * len(a) * len(c)) for (const w of [unit([-c[1], c[0]]), unit([-a[1], a[0]]), unit(a), unit(c)]) put(p, w, 0.1); });
    const best = tries.sort((x, y) => x.s - y.s)[0]; if (!best) { done.push(q); return; } for (const h of best.h) go(h, depth + 1);
  };
  for (const q of whole(block)) go(q, 0);
  return settle(done, rule);
}
/** What is too small to be a house goes to whichever neighbour stays the most like one with it; what nobody can take is built over low. */
function settle(all: P[][], rule: Rule): Plot[] {
  const q = all.map(p => tidy(p)), gone = new Set<number>(), by = neighbours(q, 0.05);
  const order = q.map((p, i) => i).filter(i => A(q[i]) < rule.least || box(q[i]).S < 1.15).sort((a, b) => A(q[a]) - A(q[b]));
  for (const i of order) {
    let best: { j: number; q: P[]; s: number } | undefined;
    for (const j of by[i]) { if (gone.has(j)) continue; const u = grow(grow(join([q[i], q[j]]), 0.02), -0.02); if (u.length !== 1 || u[0].holes.length || A(u[0].out) < A(q[i]) + A(q[j]) - 0.05) continue; const m = tidy(sun(plainer(u[0].out, 0.03))), b = box(m); if (b.S > rule.most * 1.1 || b.L > rule.most * 1.35) continue; const s = odd(m) - odd(q[j]); if (s < 1.3 && (!best || s < best.s)) best = { j, q: m, s }; }
    if (best) { q[best.j] = best.q; gone.add(i); }
  }
  // (what is left over and still too small is taken in by the neighbour it shares most of its side with, whatever that does to its back wall: a thin strip is never a house by itself)
  for (const i of q.map((_, i) => i).filter(i => !gone.has(i) && q[i].length > 2 && (A(q[i]) < rule.least * 0.62 || box(q[i]).S < 1.15 || A(q[i]) / box(q[i]).L < 1)).sort((a, b) => A(q[a]) - A(q[b]))) {
    let best: { j: number; q: P[]; s: number } | undefined; for (const j of by[i]) { if (gone.has(j) || j === i) continue; const u = grow(grow(join([q[i], q[j]]), 0.03), -0.03); if (u.length !== 1 || u[0].holes.length) continue; const m = tidy(sun(plainer(u[0].out, 0.03))), b = box(m); if (b.L > rule.most * 1.9) continue; const s = odd(m) + b.L * 0.2; if (!best || s < best.s) best = { j, q: m, s }; }
    if (best) { q[best.j] = best.q; gone.add(i); }
  }
  // (no spikes and no slits, which would come out as a house that is drawn and not solid)
  q.forEach((p, i) => { if (gone.has(i) || p.length < 3) return; const c = grow(grow([{ out: p, holes: [] }], -0.07), 0.07).sort((a, b) => A(b.out) - A(a.out))[0]; q[i] = c ? tidy(sun(plainer(c.out, 0.05))) : []; });
  return q.flatMap((p, i): Plot[] => (gone.has(i) || p.length < 3 || A(p) < 0.03 ? [] : [A(p) < rule.least * 0.62 || box(p).S < 0.95 || odd(p) > 4 ? { q: p, low: true } : { q: p }]));
}
/** A corner where two streets meet that would stick out like a beak has its point cut off, wide enough for a door. `free`: is this open ground? */
export function blunt(q: P[], free: (p: P) => boolean): P[] {
  const n = q.length; return q.flatMap((p, i): P[] => { const a = q[(i + n - 1) % n], c = q[(i + 1) % n], u = unit(sub(a, p)), v = unit(sub(c, p)), g = (Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180) / Math.PI; if (g > 80 || X(v, u) < 0) return [p]; const m = unit([u[0] + v[0], u[1] + v[1]]), out: P = [p[0] - m[0] * 0.25, p[1] - m[1] * 0.25], s1: P = [p[0] + u[0] * 0.6 - v[0] * 0.2, p[1] + u[1] * 0.6 - v[1] * 0.2], s2: P = [p[0] + v[0] * 0.6 - u[0] * 0.2, p[1] + v[1] * 0.6 - u[1] * 0.2]; if (!free(out) || !free(s1) || !free(s2)) return [p]; const d = Math.min(g < 62 ? 1 : 0.6, len(sub(a, p)) * 0.35, len(sub(c, p)) * 0.35); return [[p[0] + u[0] * d, p[1] + u[1] * d], [p[0] + v[0] * d, p[1] + v[1] * d]]; });
}
