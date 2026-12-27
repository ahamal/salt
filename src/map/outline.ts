// Outlines and what is done with them: joined, cut from one another, grown and shrunk. For laying out a city and drawing its ground in true shapes
// (town.ts, groundplan.ts). Used when a map is built, never in the game. The sums are clipper-lib's, in whole numbers, so that a map comes out the same every time.
// @ts-expect-error (it has no types of its own)
import ClipperLib from 'clipper-lib';

export type P = [number, number];
/** One piece of ground: its outline, and the outlines of any holes in it. */
export interface Piece { out: P[]; holes: P[][] }
const K = 1024;
type I = { X: number; Y: number };
const up = (r: P[]): I[] => r.map(p => ({ X: Math.round(p[0] * K), Y: Math.round(p[1] * K) })), down = (r: I[]): P[] => r.map(p => [p.X / K, p.Y / K]);
/** Every ring of some pieces, holes and all: what the sums below take. */
export const rings = (ps: Piece[]): P[][] => ps.flatMap(p => [p.out, ...p.holes]);
export const areaOf = (r: P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
export const pieceArea = (p: Piece) => Math.abs(areaOf(p.out)) - p.holes.reduce((n, h) => n + Math.abs(areaOf(h)), 0);

function run(op: number, a: P[][], b: P[][]): Piece[] {
  const c = new ClipperLib.Clipper();
  if (a.length) c.AddPaths(a.map(up), ClipperLib.PolyType.ptSubject, true); if (b.length) c.AddPaths(b.map(up), ClipperLib.PolyType.ptClip, true);
  const tree = new ClipperLib.PolyTree(); c.Execute(op, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  return ClipperLib.JS.PolyTreeToExPolygons(tree).map((e: { outer: I[]; holes: I[][] }) => ({ out: down(e.outer), holes: e.holes.map(down) }));
}
/** Rings that may run either way round, each a shape of its own, joined. */
export const join = (a: P[][]): Piece[] => run(ClipperLib.ClipType.ctUnion, a.map(r => (areaOf(r) < 0 ? r.slice().reverse() : r)), []);
/** Pieces joined, holes and all. (Each outline runs one way round and each hole the other, so where one piece lies over another's hole it fills it.) */
export const merge = (...ps: Piece[][]): Piece[] => run(ClipperLib.ClipType.ctUnion, rings(ps.flat()), []);
export const cut = (a: Piece[], b: Piece[]): Piece[] => run(ClipperLib.ClipType.ctDifference, rings(a), rings(b));
export const common = (a: Piece[], b: Piece[]): Piece[] => run(ClipperLib.ClipType.ctIntersection, rings(a), rings(b));
/** Grown by d all round (or shrunk, if d is less than nothing). Corners stay corners, or are rounded off. */
export function grow(a: Piece[], d: number, round = false): Piece[] {
  if (!a.length) return [];
  const o = new ClipperLib.ClipperOffset(3, 0.03 * K); o.AddPaths(rings(a).map(up), round ? ClipperLib.JoinType.jtRound : ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon);
  const t = new ClipperLib.PolyTree(); o.Execute(t, d * K); return ClipperLib.JS.PolyTreeToExPolygons(t).map((e: { outer: I[]; holes: I[][] }) => ({ out: down(e.outer), holes: e.holes.map(down) }));
}
/** The strip that lies within `half` of a line. */
export function band(line: P[], half: number, loop = false): Piece[] {
  const o = new ClipperLib.ClipperOffset(3, 0.03 * K); o.AddPath(up(line), ClipperLib.JoinType.jtRound, loop ? ClipperLib.EndType.etClosedLine : ClipperLib.EndType.etOpenButt);
  const t = new ClipperLib.PolyTree(); o.Execute(t, half * K); return ClipperLib.JS.PolyTreeToExPolygons(t).map((e: { outer: I[]; holes: I[][] }) => ({ out: down(e.outer), holes: e.holes.map(down) }));
}
/** Pieces with every point left out that makes no difference to speak of. (A curve comes with a point every half block.) */
export const lighter = (ps: Piece[], by = 0.02): Piece[] => ps.map(p => ({ out: plainer(p.out, by), holes: p.holes.map(h => plainer(h, by)) }));
/** Every run of small squares, `Q` to a block, whose middles are within some rings (a ring inside another is a hole): row by row. */
export function fill(rs: P[][], Q: number, w: number, h: number, f: (y: number, x0: number, x1: number) => void) {
  const ys = rs.flat().map(p => p[1] * Q); let lo = Infinity, hi = -Infinity; for (const y of ys) { if (y < lo) lo = y; if (y > hi) hi = y; }
  const from = Math.max(0, Math.floor(lo)), rows: number[][] = [];
  for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    let [ax, ay] = r[j], [bx, by] = r[i]; if (ay === by) continue; if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay]; ax *= Q; ay *= Q; bx *= Q; by *= Q;
    for (let y = Math.max(from, Math.ceil(ay - 0.5)); y + 0.5 < by && y < h; y++) (rows[y - from] ??= []).push(ax + ((bx - ax) * (y + 0.5 - ay)) / (by - ay));
  }
  rows.forEach((xs, k) => { xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.max(0, Math.ceil(xs[i] - 0.5)), b = Math.min(w, Math.ceil(xs[i + 1] - 0.5)); if (b > a) f(k + from, a, b); } });
}
/** A ring with the points left out that lie within `by` of a straight line between their neighbours. */
export function plainer(r: P[], by: number): P[] {
  if (r.length < 4) return r;
  const far = (a: P, b: P, p: P) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t); };
  const thin = (q: P[]): P[] => { if (q.length < 3) return q; let k = 0, d = by; for (let i = 1; i < q.length - 1; i++) { const f = far(q[0], q[q.length - 1], q[i]); if (f > d) { d = f; k = i; } } return k ? [...thin(q.slice(0, k + 1)).slice(0, -1), ...thin(q.slice(k))] : [q[0], q[q.length - 1]]; };
  // (from its sharpest corner, and round by way of the point furthest from that)
  let s = 0, best = -1; r.forEach((b, i) => { const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, t = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / u / v * Math.min(u, v, 3); if (t > best) { best = t; s = i; } });
  const q = [...r.slice(s), ...r.slice(0, s)]; let m = 1; q.forEach((p, i) => { if (Math.hypot(p[0] - q[0][0], p[1] - q[0][1]) > Math.hypot(q[m][0] - q[0][0], q[m][1] - q[0][1])) m = i; });
  const out = [...thin(q.slice(0, m + 1)).slice(0, -1), ...thin([...q.slice(m), q[0]]).slice(0, -1)]; return out.length < 3 ? r : out;
}

/** Many pieces, kept so that those near a spot are found without looking at the rest. */
export class Near {
  private cells = new Map<number, { p: Piece; b: number[] }[]>();
  constructor(ps: Piece[] = []) { for (const p of ps) this.add(p); }
  private static box(r: P[]) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }
  private over(b: number[], f: (k: number) => void) { for (let y = Math.floor(b[1] / 12); y <= Math.floor(b[3] / 12); y++) for (let x = Math.floor(b[0] / 12); x <= Math.floor(b[2] / 12); x++) f(y * 1000 + x); }
  add(p: Piece) { const e = { p, b: Near.box(p.out) }; this.over(e.b, k => { const l = this.cells.get(k); if (l) l.push(e); else this.cells.set(k, [e]); }); }
  /** Those whose box meets the box round a ring. */
  by(r: P[]): Piece[] { const b = Near.box(r), got = new Set<Piece>(); this.over(b, k => { for (const e of this.cells.get(k) ?? []) if (e.b[0] < b[2] && e.b[2] > b[0] && e.b[1] < b[3] && e.b[3] > b[1]) got.add(e.p); }); return [...got]; }
}
/** Large pieces as many small ones, square by square, for Near: halved, and each half again, so that no small square is cut from the whole. */
export function diced(ps: Piece[], by = 24): Piece[] {
  return ps.flatMap(p => {
    const xs = p.out.map(q => q[0]), ys = p.out.map(q => q[1]), x0 = Math.floor(Math.min(...xs) / by), x1 = Math.ceil(Math.max(...xs) / by), y0 = Math.floor(Math.min(...ys) / by), y1 = Math.ceil(Math.max(...ys) / by);
    const box = (a: number, b: number, c: number, d: number): Piece[] => [{ out: [[a * by, b * by], [c * by, b * by], [c * by, d * by], [a * by, d * by]], holes: [] }];
    const part = (q: Piece[], a: number, b: number, c: number, d: number): Piece[] => {
      if (!q.length || (c - a <= 1 && d - b <= 1)) return q; const wide = c - a >= d - b, m = wide ? (a + c) >> 1 : (b + d) >> 1;
      return wide ? [...part(common(q, box(a, b, m, d)), a, b, m, d), ...part(common(q, box(m, b, c, d)), m, b, c, d)] : [...part(common(q, box(a, b, c, m)), a, b, c, m), ...part(common(q, box(a, m, c, d)), a, m, c, d)];
    };
    return part([p], x0, y0, x1, y1);
  });
}
