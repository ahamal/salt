// What lies between the places of the city: its ordinary streets, and the plain houses on them. From a net of ways (each a line, how wide it is and what kind) and the ground that is taken already, this lays the floor, divides what land is
// left among houses (divide.ts), says how high each is and of what colour, and hands them out in tiles (render/plain.ts). Used when a map is built, never in the game.
import { areaOf, band, common, cut, grow, join, lighter, merge, pieceArea, type P, type Piece } from './outline';
import { blunt, divide, PACKED, type Rule } from './divide';
import { walls, within, type Side } from './packed';
import { heights, len, lerp, r64, rnd, short, sub, unit } from './quarter';
import { PITCH, RIM, SHEET } from './rooftops';
import { addTile } from './tiles';
import type { PlanShape, Surface } from './plan';
import type { Trade } from './ason';
import type { Field, Standing, Tree } from '../render/green';
import type { PlainHouse } from '../render/plain';
import type { GameMap } from '../sim/gamemap';

export interface Way { n: string; /** A road for cars, with pavements; a street of the old kind, walked and driven alike; a gully between houses. */ k: 'road' | 'street' | 'gully'; w: number; p: P[]; lanes?: 2 | 4; /** A street that traffic runs along all the same. */ traffic?: boolean; loop?: boolean }
/** How a quarter's ordinary streets are built. */
export interface Manner {
  /** The set of parts its houses are drawn with (render/plain.ts). */
  set: string; rule?: Rule;
  /** How many floors stand over the ground floor, drawn by lot; and how many at most on the south side of a street, where a house would hide whoever walks there. */
  floors: number[]; south?: number; /** How many of its houses in a hundred have tiles, and sheets of metal. */ tile: number; sheet: number;
  /** What its streets and its gullies are paved with. */ street: Surface; gully: Surface;
  /** How many wall colours its set has, and which come oftenest. */ colours: number; like: number[];
  /** The newer parts: houses stand in rows along the streets, each by itself or a few wall to wall, with somewhere to pass between them and green behind. How wide and deep they are, how wide it is between them, how many in a row stand wall to wall along a road and along a street, how many in a hundred spots are left green, and how many trees there are to a hundred squares of five blocks. */
  rows?: { wide: [number, number]; deep: [number, number]; gap: number; joined: [number, number]; spare: number; trees: number; /** How many of its open spots in a hundred are fields. */ fields?: number; /** What lies between them. */ ground?: Surface | 'grass' };
}
export interface Ground { ways: Way[]; /** Squares and courts, and what each is paved with. */ open: { q: P[]; paved: Surface }[]; /** Houses somebody has already set out, such as a ring of them that faces a stupa. */ set?: { q: P[]; manner: Manner; n: string; floors?: number }[]; /** Ground that is somebody else's: places, parks, water, great houses in their grounds. */ taken: Piece[]; /** The land that is to be built on, and the manner of each part of it: the first that holds a spot has it. */ quarters: { n: string; area: P[]; manner: Manner }[]; /** Of that ground, what lies open: houses show it a face, and those south of it are kept low. */ yards?: Piece[]; /** Rounds in which no house stands more than so many floors over its ground floor: before something worth seeing that they would hide. */ low?: [P, number, number][]; /** Where a resting place under a great tree is wanted, about: it is put where there is room by a street. */ rests?: P[]; /** Rounds in which a row of low houses is made one roof to run along, as level as can be, with a stair up its front. */ runs?: [P, number][]; /** What the shops at a spot sell, where a street has trades of its own. */ trades?: (p: P) => Trade[] | undefined; /** A number for the whole, so that nothing in it stands at the same number elsewhere. */ seed: number }

const add2 = (p: P, d: P, t: number): P => [p[0] + d[0] * t, p[1] + d[1] * t];
const inPiece = (k: Piece, p: P) => within(k.out, p) && !k.holes.some(h => within(h, p));
const sun = (q: P[]) => (areaOf(q) < 0 ? q.slice().reverse() : q), one = (q: P[]): Piece[] => [{ out: q, holes: [] }], size = (q: P[]) => Math.abs(areaOf(q)), mid = (q: P[]): P => q.reduce<P>((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]);
let n = 0;
/** An outline as a shape of the plan. */
export function outline(kind: PlanShape['kind'], where: string, pts: P[], more: Partial<PlanShape> = {}): PlanShape {
  const q = pts.map(([x, y]): P => [r64(x), r64(y)]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(0.01, Math.max(...xs) - x), h = Math.max(0.01, Math.max(...ys) - y);
  return { id: `i${++n}`, kind, in: where, x, y, w, h, pts: q.map(p => [(p[0] - x) / w, (p[1] - y) / h]), ...more };
}
/** A piece of ground as shapes, each a single outline: one with a hole is cut through it. */
export const laid = (where: string, ps: Piece[], more: Partial<PlanShape>): PlanShape[] => solid(ps).map(q => outline('square', where, q, more));
const solid = (ps: Piece[], deep = 0): P[][] => ps.flatMap(p => { if (Math.abs(areaOf(p.out)) < 0.02) return []; if (!p.holes.length || deep > 12) return [p.out]; const c = mid(p.holes[0]), F = 2000; return [[[c[0], -F], [F, -F], [F, F], [c[0], F]], [[-F, -F], [c[0], -F], [c[0], F], [-F, F]]].flatMap(h => solid(common([p], one(h as P[])), deep + 1)); });

/** A road's line with its corners rounded, as wide a bend as there is room for: a car has to get round it. */
export function rounded(l0: P[], r: number, loop = false): P[] {
  // (points closer together than a bend needs are one point; and along what comes out they are set evenly, since the road is drawn as a curve through them)
  const l = l0.filter((p, i) => !i || i === l0.length - 1 || len(sub(p, l0[i - 1])) > 1.5), n = l.length, even = (q: P[]): P[] => { const c = loop ? [...q, q[0]] : q, L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + len(sub(c[i], c[i - 1]))); const all = L[L.length - 1], k = Math.max(1, Math.round(all / 1.6)), out: P[] = []; for (let i = 0, j = 1; i < (loop ? k : k + 1); i++) { const s = (all * i) / k; while (j < L.length - 1 && L[j] < s) j++; out.push(lerp(c[j - 1], c[j], (s - L[j - 1]) / (L[j] - L[j - 1] || 1))); } return out; };
  return even(l.flatMap((p, i): P[] => {
    if (!loop && (!i || i === n - 1)) return [p]; const a = l[(i + n - 1) % n], b = l[(i + 1) % n], u = unit(sub(a, p)), v = unit(sub(b, p)), c = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])), turn = Math.PI - Math.acos(c); if (turn < 0.12) return [p];
    const t = Math.min(r * Math.tan(turn / 2), len(sub(a, p)) * 0.48, len(sub(b, p)) * 0.48), R = t / Math.tan(turn / 2), m = unit([u[0] + v[0], u[1] + v[1]]), d = R / Math.cos(turn / 2), o: P = [p[0] + m[0] * d, p[1] + m[1] * d], A: P = [p[0] + u[0] * t, p[1] + u[1] * t], B: P = [p[0] + v[0] * t, p[1] + v[1] * t], a0 = Math.atan2(A[1] - o[1], A[0] - o[0]); let da = Math.atan2(B[1] - o[1], B[0] - o[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const k = Math.max(1, Math.round((Math.abs(da) * R) / 1.2)); return Array.from({ length: k + 1 }, (_, e): P => [o[0] + Math.cos(a0 + (da * e) / k) * R, o[1] + Math.sin(a0 + (da * e) / k) * R]);
  }));
}

/** Which ground is what, asked many times over: kept as small squares, eight to a block. */
class Lie {
  private a: Uint8Array; private W: number; private H: number;
  constructor(private x0: number, private y0: number, x1: number, y1: number) { this.W = Math.ceil((x1 - x0) * 8); this.H = Math.ceil((y1 - y0) * 8); this.a = new Uint8Array(this.W * this.H); }
  paint(ps: Piece[], v: number) { for (const p of ps) { const rs = [p.out, ...p.holes], ys = p.out.map(q => q[1]), lo = Math.max(0, Math.floor((Math.min(...ys) - this.y0) * 8)), hi = Math.min(this.H - 1, Math.ceil((Math.max(...ys) - this.y0) * 8)); for (let y = lo; y <= hi; y++) { const Y = this.y0 + (y + 0.5) / 8, xs: number[] = []; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > Y !== r[j][1] > Y) xs.push(r[i][0] + ((r[j][0] - r[i][0]) * (Y - r[i][1])) / (r[j][1] - r[i][1])); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil((xs[k] - this.x0) * 8 - 0.5)); x < this.W && this.x0 + (x + 0.5) / 8 < xs[k + 1]; x++) this.a[y * this.W + x] = v; } } }
  at(p: P) { const x = Math.floor((p[0] - this.x0) * 8), y = Math.floor((p[1] - this.y0) * 8); return x < 0 || y < 0 || x >= this.W || y >= this.H ? 0 : this.a[y * this.W + x]; }
}
const BACK = 0, STREET = 1, GULLY = 2, SQUARE = 3, SIDES: Side[] = ['back', 'street', 'gully', 'square'], LETTER: Record<Side, string> = { street: 's', square: 'q', gully: 'g', back: 'b' }, LOW = 0.94;

export interface Infill { shapes: PlanShape[]; draw(map: GameMap, X: number, Y: number): void; houses: number; /** Every way as it is once the places have had theirs. */ free: Piece[]; /** What grows there (render/green.ts). */ trees: Tree[]; fields: Field[]; /** The stairs up to roofs: where each begins and ends, and how high it goes. */ stairs: { a: P; b: P; high: number }[]; /** What stands in the yards of its newer houses; and the resting places that were found room for. */ things: Standing[]; rests: P[] }
export function infill(g0: Ground): Infill {
  // (where only the ends of roads meet each runs on through the other, or its lanes would stop short of the crossing)
  const isRoad = (w: Way) => w.k === 'road' || !!w.traffic, through = (w: Way): P[] => { const l = w.p.slice(), n = l.length; if (w.loop) return l; for (const [i, j] of [[0, 1], [n - 1, n - 2]]) { const e = w.p[i], o = g0.ways.filter(v => v !== w && isRoad(v) && v.p.some(p => len(sub(p, e)) < 0.6)); if (!o.length) continue; const u = unit(sub(e, w.p[j])), by = Math.max(...o.map(v => (v.lanes ?? 2) / 2)) + 0.4; l[i] = [e[0] + u[0] * by, e[1] + u[1] * by]; } return l; };
  const g: Ground = { ...g0, ways: g0.ways.map(w => (w.k === 'road' || w.traffic ? { ...w, p: rounded(through(w), (w.lanes ?? 2) / 2 + 3.4, w.loop) } : w)) };
  const S: PlanShape[] = [], bandOf = (w: Way) => band(w.p, w.w / 2, w.loop), taken = merge(g.taken);
  let drawn: Piece[], squares: Piece[]; const roads = cut(merge(...g.ways.filter(w => w.k === 'road').map(bandOf)), taken), streets = cut(merge(...g.ways.filter(w => w.k === 'street').map(bandOf)), taken); drawn = cut(merge(...g.ways.filter(w => w.k === 'gully').map(bandOf)), taken); squares = cut(join(g.open.map(o => o.q)), taken);
  // (a gully or a court that no street leads to any more, since a place took the ground between, is let go and built over)
  const led = merge(roads, streets), joined = merge(grow(merge(drawn, squares), 0.05), grow(led, 0.05)), lost = merge(drawn, squares).filter(p => { const c = p.out[0], k = joined.filter(j => inPiece(j, c)); return !k.some(j => common([j], led).length); }); drawn = cut(drawn, lost); squares = cut(squares, lost);
  const open0 = merge(roads, streets, drawn, squares), all = g.quarters.flatMap(q => q.area), x0 = Math.min(...all.map(p => p[0])) - 12, y0 = Math.min(...all.map(p => p[1])) - 12, x1 = Math.max(...all.map(p => p[0])) + 12, y1 = Math.max(...all.map(p => p[1])) + 12;
  const lie = new Lie(x0, y0, x1, y1); lie.paint(drawn, GULLY); lie.paint(merge(streets, roads), STREET); lie.paint(squares, SQUARE); if (g.yards) lie.paint(cut(g.yards, merge(streets, roads, drawn)), SQUARE);
  const free = (p: P) => lie.at(p) !== BACK;
  // ---- the land, quarter by quarter, and the houses on it
  interface Lot { q: P[]; low: boolean; m: Manner; n: string; f?: number }
  const letIn: P[][] = [], lots: Lot[] = []; let before: Piece[] = [], k = g.seed;
  // (who has each spot, for those whose houses stand by themselves)
  const loose = g.quarters.some(q => q.manner.rows), who = new Lie(x0, y0, loose ? x1 : x0 + 1, loose ? y1 : y0 + 1), full = new Lie(x0, y0, loose ? x1 : x0 + 1, loose ? y1 : y0 + 1); if (loose) { for (let i = g.quarters.length - 1; i >= 0; i--) who.paint(one(sun(g.quarters[i].area)), i + 1); who.paint(taken, 255); }
  const fixed = g.set ?? [], trees: Tree[] = [], fields: Field[] = [], things: Standing[] = [], rests: P[] = []; for (const f of fixed) { lots.push({ q: sun(f.q), low: false, m: f.manner, n: f.n, f: f.floors }); if (loose) full.paint(grow(one(sun(f.q)), 1.1), 1); }
  const clear = (q: P[], i: number, by: number) => { const [a, b, c, d] = q, w = len(sub(b, a)), h = len(sub(d, a)), U = unit(sub(b, a)), V = unit(sub(d, a)), nx = Math.ceil((w + 2 * by) / 0.45), ny = Math.ceil((h + by) / 0.45); void c; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { const u = -by + ((w + 2 * by) * x) / nx, v = 0.1 + ((h + by - 0.1) * y) / ny, p: P = [a[0] + U[0] * u + V[0] * v, a[1] + U[1] * u + V[1] * v]; if (who.at(p) !== i + 1) return false; const on = u > 0.05 && u < w - 0.05 && v < h; if (on ? lie.at(p) !== BACK || full.at(p) : lie.at(p) !== BACK && v > h) return false; } return true; };
  if (loose) {
    const run = g.ways.slice().sort((a, b) => +(b.k === 'road') - +(a.k === 'road') || b.w - a.w); let no = 0;
    for (const w of run) for (const side of [1, -1]) {
      const l = w.loop ? [...w.p, w.p[0]] : w.p, L = [0]; for (let i = 1; i < l.length; i++) L.push(L[i - 1] + len(sub(l[i], l[i - 1]))); const all = L[L.length - 1], at = (d: number): { p: P; u: P } => { let i = 1; while (i < l.length - 1 && L[i] < d) i++; return { p: lerp(l[i - 1], l[i], (d - L[i - 1]) / (L[i] - L[i - 1] || 1)), u: unit(sub(l[i], l[i - 1])) }; };
      let d = 0.6, left = 0, last: { q: P[]; u: P } | undefined, mine: P[][] = [];
      while (d < all - 1.6) {
        const e = at(d), i = who.at([e.p[0] + e.u[1] * -side * (w.w / 2 + 0.8), e.p[1] + e.u[0] * side * (w.w / 2 + 0.8)]) - 1, R = g.quarters[i]?.manner.rows; if (!R) { d += 1.5; last = undefined; continue; }
        no++; const r = (k: number) => rnd(no, k + g.seed), W = R.wide[0] + (R.wide[1] - R.wide[0]) * r(1), D = R.deep[0] + (R.deep[1] - R.deep[0]) * r(2), e1 = at(Math.min(all, d + W)), chord = unit(sub(e1.p, e.p)), N: P = [-chord[1] * side, chord[0] * side], o = w.w / 2, wall = left > 0 && last && last.u[0] * chord[0] + last.u[1] * chord[1] > 0.99995;
        if (!wall && last) { last = undefined; for (const m of mine) full.paint(grow(one(sun(m)), R.gap), 1); mine = []; }
        if (!wall && r(3) * 100 < R.spare) { d += W; continue; }
        const bulge = Math.abs((at(d + W / 2).p[0] - e.p[0]) * chord[1] - (at(d + W / 2).p[1] - e.p[1]) * chord[0]); if (bulge > 0.12) { d += 0.7; continue; }
        const A: P = wall ? last!.q[1] : [e.p[0] + N[0] * o, e.p[1] + N[1] * o], B: P = [A[0] + chord[0] * W, A[1] + chord[1] * W], q: P[] = [A, B, [B[0] + N[0] * D, B[1] + N[1] * D], [A[0] + N[0] * D, A[1] + N[1] * D]];
        if (!clear(q, i, 0.5)) { d += 0.6; left = 0; continue; }
        lots.push({ q: sun(q), low: false, m: g.quarters[i].manner, n: g.quarters[i].n }); mine.push(q); last = { q, u: chord }; d += W; const most = R.joined[w.k === 'road' ? 0 : 1]; if (!wall) left = 1 + Math.floor(r(4) * most); if (--left <= 0) { left = 0; d += R.gap; }
      }
      for (const m of mine) { const i = who.at(mid(m)) - 1; full.paint(grow(one(sun(m)), g.quarters[i]?.manner.rows?.gap ?? 1.2), 1); }
    }
    const open = (p: P, i: number) => who.at(p) === i + 1 && lie.at(p) === BACK && !full.at(p);
    for (const c of g.rests ?? []) { let best: P | null = null, least = 1e9; for (let b = -16; b <= 16; b++) for (let a = -16; a <= 16; a++) { const p: P = [c[0] + a, c[1] + b], i = who.at(p) - 1, far = Math.hypot(a, b); if (i < 0 || far > 16 || far >= least) continue; let ok = true; for (let k = 0; ok && k < 12; k++) for (const r of [0, 1.1, 2.1]) if (!open([p[0] + Math.cos(k * 0.5236) * r, p[1] + Math.sin(k * 0.5236) * r], i)) { ok = false; break; } if (!ok) continue; let by = false; for (let k = 0; k < 12 && !by; k++) { const q = lie.at([p[0] + Math.cos(k * 0.5236) * 3.4, p[1] + Math.sin(k * 0.5236) * 3.4]); by = q === STREET || q === GULLY; } if (!by) continue; best = p; least = far; } if (!best) { console.log(`  no room for a resting place about ${c}`); continue; } rests.push(best); full.paint(one(Array.from({ length: 12 }, (_, k): P => [best![0] + Math.cos(k * 0.5236) * 2.6, best![1] + Math.sin(k * 0.5236) * 2.6])), 1); }
    // (behind a house or beside it something of those who live there)
    lots.forEach((l, k) => { if (!l.m.rows || l.f !== undefined) return; const q = l.q, c = mid(q), dice = rnd(k, 51); if (dice > 0.62) return; for (let e = 0; e < 4; e++) { const a = q[(e + Math.floor(rnd(k, 52) * 4)) % 4], b = q[(e + 1 + Math.floor(rnd(k, 52) * 4)) % 4], m = lerp(a, b, 0.5), n = unit(sub(m, c)), wall = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, kind = dice < 0.15 ? 'washing' : dice < 0.3 ? 'pots' : dice < 0.4 ? 'tulsi' : dice < 0.47 ? 'hay' : dice < 0.52 ? 'pump' : 'pots', out = kind === 'pots' ? 0.3 : kind === 'hay' ? 1.5 : 1.1, p = add2(m, n, out), i = who.at(add2(m, n, 1.2)) - 1; if (i < 0 || lie.at(p) !== BACK || lie.at(add2(m, n, out + 0.8)) !== BACK || who.at(p) !== i + 1) continue; const u = unit(sub(b, a)); if (kind !== 'pots' && ![-0.9, 0, 0.9].every(t => { const s = add2(p, u, t); return lie.at(s) === BACK && !lots.some((o, j) => j !== k && Math.abs(mid(o.q)[0] - s[0]) < 5 && Math.abs(mid(o.q)[1] - s[1]) < 5 && within(o.q, s)); })) continue; things.push([kind, r64(p[0]), r64(p[1]), Math.round(wall), 1]); full.paint(one([add2(add2(p, u, -1), n, -0.7), add2(add2(p, u, 1), n, -0.7), add2(add2(p, u, 1), n, 0.7), add2(add2(p, u, -1), n, 0.7)]), 1); break; } });
    // (fields: a few side by side, lying the way the nearest street runs)
    for (let y = y0 + 4; y < y1; y += 11) for (let x = x0 + 4; x < x1; x += 11) {
      const s = Math.round(x) + Math.round(y) * 977, c: P = [x + 5 * rnd(s, 31), y + 5 * rnd(s, 32)], i = who.at(c) - 1, R = g.quarters[i]?.manner.rows; if (!R?.fields || rnd(s, 33) * 100 > R.fields) continue; let least = 1e9, u: P = [1, 0]; for (const w of g.ways) for (let k = 1; k < w.p.length; k += 1) { const m = lerp(w.p[k - 1], w.p[k], 0.5), d = Math.abs(m[0] - c[0]) + Math.abs(m[1] - c[1]); if (d < least) { least = d; u = unit(sub(w.p[k], w.p[k - 1])); } }
      const v: P = [-u[1], u[0]], L = 3.4 + 2.6 * rnd(s, 34), D = 2.2 + 1.2 * rnd(s, 35), n = 2 + Math.floor(2 * rnd(s, 36)), crop = (['mustard', 'paddy', 'greens', 'mustard', 'bare', 'greens'] as const)[Math.floor(6 * rnd(s, 37))];
      for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * (D + 0.35), at = (a: number, b: number): P => [c[0] + u[0] * a + v[0] * (b + o), c[1] + u[1] * a + v[1] * (b + o)], q = [at(-L / 2, -D / 2), at(L / 2, -D / 2), at(L / 2, D / 2), at(-L / 2, D / 2)]; let ok = true; for (let a = -1; ok && a <= 1.01; a += 0.25) for (let b = -1; b <= 1.01; b += 0.33) if (!open(at(a * (L / 2 + 0.5), b * (D / 2 + 0.5)), i)) { ok = false; break; } if (!ok) continue; fields.push({ q, crop: k % 2 && crop !== 'bare' ? 'greens' : crop }); full.paint(one(sun(q)), 1); }
    }
    for (let y = y0 + 2; y < y1; y += 5) for (let x = x0 + 2; x < x1; x += 5) { const a = Math.round(x), b = Math.round(y), p: P = [x + 3 * rnd(a + b * 977, 3), y + 3 * rnd(a + b * 977, 4)], i = who.at(p) - 1, R = g.quarters[i]?.manner.rows; if (!R || rnd(a + b * 977, 5) * 100 > R.trees) continue; if (![[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([u, v]) => { const q: P = [p[0] + u, p[1] + v]; return who.at(q) === i + 1 && lie.at(q) === BACK && !full.at(q); })) continue; const r = rnd(a + b * 977, 6); trees.push({ x: p[0], y: p[1], kind: r < 0.62 ? 'round' : r < 0.78 ? 'pine' : r < 0.95 ? 'bush' : 'bloom', size: 0.9 + 0.6 * rnd(a + b * 977, 7) }); }
  }
  for (const q of g.quarters) { if (q.manner.rows) { before = merge(before, one(sun(q.area))); continue; } const land = cut(common(one(sun(q.area)), one(sun(q.area))), merge(open0, taken, before)); before = merge(before, one(sun(q.area))); for (const b of land) { k++; if (pieceArea(b) < 0.3) continue; for (const p of divide(b, q.manner.rule ?? PACKED, k, free, letIn)) lots.push({ q: blunt(p.q, free), low: !!p.low, m: q.manner, n: q.n }); } }
  lie.paint(join(letIn), GULLY); const gullies = merge(drawn, join(letIn)), open = merge(open0, gullies);
  const built = walls(lots.map((l, i) => ({ q: l.q, block: i })), p => SIDES[lie.at(p)]);
  // (each side cut where what can be seen of it begins or ends)
  const shown = built.map(h => { const q: P[] = []; let on = ''; h.q.forEach((a, i) => { const b = h.q[(i + 1) % h.q.length], L = len(sub(b, a)), u = unit(sub(b, a)), mine = h.walls.map(w => ({ s: (w.a[0] - a[0]) * u[0] + (w.a[1] - a[1]) * u[1], e: (w.b[0] - a[0]) * u[0] + (w.b[1] - a[1]) * u[1], off: Math.abs((w.a[0] - a[0]) * u[1] - (w.a[1] - a[1]) * u[0]) + Math.abs((w.b[0] - a[0]) * u[1] - (w.b[1] - a[1]) * u[0]), on: w.on })).filter(w => w.off < 0.03 && w.e > 0.05 && w.s < L - 0.05 && w.e - w.s > 0.3).sort((x, y) => x.s - y.s); let t = 0; const put = (to: number, c: string) => { if (to - t < 0.02) return; q.push(t ? lerp(a, b, t / L) : a); on += c; t = to; }; for (const w of mine) { if (w.s - t > 0.25) put(w.s, '.'); put(Math.min(L, L - w.e < 0.25 ? L : w.e), LETTER[w.on]); } put(L, '.'); }); return { q, on }; });
  const facing = built.map(h => h.walls.slice().sort((a, b) => worth(b) - worth(a))[0]);
  function worth(w: { a: P; b: P; on: Side }) { return { street: 300, square: 250, gully: 100, back: 0 }[w.on] + len(sub(w.b, w.a)); }
  /** Does it stand on the south side of a street or a square? Then it is kept low, so that whoever is there can be seen. */
  const southern = built.map(h => h.walls.some(w => { const d = sub(w.b, w.a), l = len(d); return (w.on === 'street' || w.on === 'square') && l > 1 && d[0] / l > 0.45; }));
  const floors = lots.map((l, i) => { if (l.f !== undefined) return l.f; const low = g.low?.find(([c, r]) => len(sub(mid(l.q), c)) < r); if (low) return Math.min(low[2], l.m.floors[i % l.m.floors.length]); const f = l.m.floors[Math.floor(rnd(i, 21 + g.seed) * l.m.floors.length)]; return southern[i] ? Math.min(f, l.m.south ?? 1) : f; });
  // (a row to run along: the longest chain of houses on the south side of a street, each front going on from the last, that lies in the round)
  const level = new Set<number>(), stairs: Infill['stairs'] = [], UP = r64(2.25);
  for (const [c, r] of g.runs ?? []) {
    const near = lots.map((_, i) => i).filter(i => { const w = facing[i]; return southern[i] && w && (w.on === 'street' || w.on === 'square') && !lots[i].low && len(sub(mid(lots[i].q), c)) < r; }), next = new Map<number, number>(); for (const i of near) for (const j of near) if (i !== j && len(sub(facing[i].b, facing[j].a)) < 0.35 && (() => { const u = unit(sub(facing[i].b, facing[i].a)), v = unit(sub(facing[j].b, facing[j].a)); return u[0] * v[0] + u[1] * v[1] > 0.93; })()) next.set(i, j);
    let best: number[] = []; for (const i of near) { const l = [i]; while (next.has(l[l.length - 1]) && l.length < 9 && !l.includes(next.get(l[l.length - 1])!)) l.push(next.get(l[l.length - 1])!); if (l.length > best.length) best = l; }
    if (best.length < 3) { console.log(`  no row of houses to run along at ${c}`); continue; } best.forEach(i => level.add(i));
    // the stair goes up the front of the row from one end, a pace out from the wall, and lands beside its roof
    const at = (d: number): { p: P; u: P } | null => { for (const i of best) { const w = facing[i], L = len(sub(w.b, w.a)); if (d <= L) return { p: lerp(w.a, w.b, d / L), u: unit(sub(w.b, w.a)) }; d -= L; } return null; }, high = UP + RIM, long = high / 0.62, all = best.reduce((n, i) => n + len(sub(facing[i].b, facing[i].a)), 0);
    let found = false; for (let s0 = 0.2; !found && s0 < all - long - 0.3; s0 += 0.4) { const A = at(s0), B = at(s0 + long); if (!A || !B) break; const n: P = [-A.u[1], A.u[0]], side = free(add2(A.p, n, 0.4)) ? 1 : -1, u = unit(sub(B.p, A.p)), m: P = [-u[1] * side, u[0] * side], a = add2(A.p, m, 0.5), b = add2(a, u, long); let ok = true; for (let d = -0.5; ok && d < long; d += 0.25) for (const o of [0.2, 0.9, 1.6]) if (!free(add2(add2(A.p, u, d), m, o))) { ok = false; break; } for (let d = long * 0.8; ok && d < long; d += 0.2) if (free(add2(add2(A.p, u, d), m, -0.2))) ok = false; if (ok) { stairs.push({ a, b, high }); found = true; } }
    if (!found) console.log(`  no room for a stair to the roofs at ${c}`);
  }
  const eaves = heights(lots.map(l => ({ q: l.q })), i => floors[i], Math.max(...lots.map(l => l.m.colours), 1), i => lots[i].m.like[Math.floor(rnd(i, 12) * lots[i].m.like.length)]);
  // (not what the shop beside it sells)
  const sells: (Trade | undefined)[] = []; { const at: P[] = []; facing.forEach((w, i) => { const c: P = w ? lerp(w.a, w.b, 0.5) : [1e6, 1e6], l = w?.on === 'street' ? g.trades?.(c) : undefined; if (!l) { sells.push(undefined); at.push(c); return; } const k = Math.floor(rnd(i, 3) * l.length), turned = l.map((_, j) => l[(k + j) % l.length]), gap = (t: Trade) => { let d = 9; for (let j = Math.max(0, i - 400); j < i; j++) if (sells[j] === t) d = Math.min(d, len(sub(at[j], c))); return d; }; sells.push(turned.map(t => [gap(t), t] as const).sort((a, b) => b[0] - a[0])[0][1]); at.push(c); }); }
  const houses: PlainHouse[] = lots.map((l, i) => {
    const w = facing[i], q = l.q, u = w ? unit(sub(w.b, w.a)) : unit(sub(q[1], q[0])), m: P = [-u[1], u[0]], t = q.map(p => p[0] * m[0] + p[1] * m[1]), deep = Math.max(...t) - Math.min(...t), bent = q.some((p, j) => { const a = sub(p, q[(j + q.length - 1) % q.length]), b = sub(q[(j + 1) % q.length], p); return (a[0] * b[1] - a[1] * b[0]) / (len(a) * len(b) || 1) < -0.06; });
    const plain = { q: shown[i].q, on: shown[i].on, c: eaves[i].colour, s: Math.floor(rnd(i, 7 + g.seed) * 997), m, ...(sells[i] ? { t: sells[i] } : {}) };
    if (level.has(i)) return { ...plain, h: UP, f: 1 };
    if (l.low) return { ...plain, h: LOW, f: 0, ...(bent ? {} : { r: 'm' as const }) };
    const dice = rnd(i, 8 + g.seed) * 100, tile = !bent && deep < 5.2 && deep > 1.5 && q.length < 6 && dice < l.m.tile, sheet = !tile && !bent && dice > 100 - l.m.sheet; return { ...plain, h: eaves[i].high, f: floors[i], ...(tile ? { r: 't' as const } : sheet ? { r: 'm' as const } : size(q) > 5.5 && rnd(i, 9) < 0.34 ? { up: (rnd(i, 10) < 0.5 ? 2 : 1) as 1 | 2 } : {}) };
  });
  houses.forEach((h, i) => {
    const q = lots[i].q; S.push(outline('building', 'Houses', q, { high: r64(h.h + (h.r ? 0 : RIM)), colour: 'white', skinned: true, ...(h.r ? { roof: h.r === 't' ? PITCH : SHEET, rises: h.r === 't' ? [h.m, [-h.m[0], -h.m[1]]] as P[] : [h.m] } : {}) }));
    if (h.up) { const c = mid(h.q), o: P = [c[0] + h.m[0] * 0.35, c[1] + h.m[1] * 0.35], u: P = [h.m[1], -h.m[0]]; S.push(outline('building', 'Houses', ([[-0.47, -0.34], [0.47, -0.34], [0.47, 0.34], [-0.47, 0.34]] as P[]).map(([a, b]): P => [o[0] + u[0] * a + h.m[0] * b, o[1] + u[1] * a + h.m[1] * b]), { from: r64(h.h), high: r64(h.h + 0.82), colour: 'brick', skinned: true })); }
  });
  // ---- the floor: under everything what the streets of a quarter are paved with, gullies and squares over it
  const allGullies = merge(gullies, squares);
  for (const q of g.quarters) { const mine = one(sun(q.area)); const R = q.manner.rows; // (under the places as well: they lay their own over it, and nothing shows between)
    if (R) { if ((R.ground ?? 'grass') === 'grass') for (const p of solid(lighter(mine, 0.02))) S.push(outline('grass', q.n, p, { layer: 1 })); else S.push(...laid(q.n, lighter(mine, 0.02), { surface: R.ground as Surface, layer: 2, plain: true })); S.push(...laid(q.n, lighter(common(cut(streets, roads), mine), 0.02), { surface: q.manner.street, layer: 3, plain: true }), ...laid(q.n, lighter(common(cut(allGullies, merge(streets, roads)), mine), 0.02), { surface: q.manner.gully, layer: 3, plain: true })); continue; }
    S.push(...laid(q.n, lighter(mine, 0.02), { surface: q.manner.street, layer: 2, plain: true })); if (q.manner.gully !== q.manner.street) S.push(...laid(q.n, lighter(common(cut(gullies, merge(streets, roads, squares)), one(sun(q.area))), 0.02), { surface: q.manner.gully, layer: 3, plain: true })); }
  for (const o of g.open) S.push(...laid('Square', cut(common(one(sun(o.q)), squares), roads), { surface: o.paved, layer: 4 }));
  // (a road is as wide as its houses stand apart: what its pavements leave is paved like them)
  S.push(...laid('Roadside', lighter(roads, 0.02), { surface: 'paving', layer: 5 }));
  for (const w of g.ways) if (w.k === 'road' || w.traffic) S.push({ ...outline('road', w.n, w.p, { name: w.n, lanes: w.lanes ?? 2, ...(w.loop ? { loop: true } : {}), ...(w.k === 'road' ? {} : { bare: true }) }) });
  return {
    shapes: S, houses: houses.length, free: open, trees, fields, stairs, things, rests,
    draw: (map, X, Y) => {
      const by = new Map<string, { set: string; l: PlainHouse[]; c: P }>(); houses.forEach((h, i) => { const c = mid(h.q), a = Math.floor((c[0] + X) / 12), b = Math.floor((c[1] + Y) / 12), key = `${a},${b},${lots[i].m.set}`; let t = by.get(key); if (!t) by.set(key, t = { set: lots[i].m.set, l: [], c: [a * 12 - X, b * 12 - Y] }); t.l.push(h); });
      // (streets of asphalt are laid as Thamel's are: mended many times over, with a broken kerb along the houses)
      const tar = g.quarters.filter(q => q.manner.street === 'tar'), ends = [...tar.length ? g.ways.filter(w => w.k === 'street').flatMap(w => [w.p[0], w.p[w.p.length - 1]]) : []];
      if (tar.length) { let left = streets; for (const q of g.quarters) { const mine = common(left, one(sun(q.area))); left = cut(left, one(sun(q.area))); if (q.manner.street !== 'tar') continue; for (const k of mine) { const xs = k.out.map(p => p[0]), ys = k.out.map(p => p[1]); for (let a = Math.floor(Math.min(...xs) / 12); a <= Math.max(...xs) / 12; a++) for (let b = Math.floor(Math.min(...ys) / 12); b <= Math.max(...ys) / 12; b++) for (const p of common([k], one([[a * 12, b * 12], [a * 12 + 12, b * 12], [a * 12 + 12, b * 12 + 12], [a * 12, b * 12 + 12]]))) if (pieceArea(p) > 0.3) addTile(map, { kind: 'thamel', x: X, y: Y, z: map.world.ground, p: { roads: [short({ out: p.out, holes: p.holes, ends: ends.filter(e => Math.abs(e[0] - a * 12 - 6) < 9 && Math.abs(e[1] - b * 12 - 6) < 9) })] } }, X + a * 12 + 6, Y + b * 12 + 6, 7); } } }
      const r3 = (v: number) => Math.round(v * 1000) / 1000;
      for (const t of by.values()) addTile(map, { kind: 'plain', x: t.c[0] + X, y: t.c[1] + Y, z: map.world.ground, p: { set: t.set, houses: t.l.map(h => ({ ...h, h: r3(h.h), m: [r3(h.m[0]), r3(h.m[1])], q: h.q.map(p => [r3(p[0] - t.c[0]), r3(p[1] - t.c[1])]) })) } }, t.c[0] + X + 6, t.c[1] + Y + 6, 7);
    },
  };
}
