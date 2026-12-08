// The city's fabric, grown instead of ruled: lanes that wander and fork, squares of any shape,
// and plots that are whatever ground lies nearest each of a scatter of points. Every plot is a
// convex polygon at its own angles, pressed against its neighbours, and becomes a free-form
// solid (a house). See docs/FREEFORM.md part 2.4.
import { Mat, TOP_FLAT, TOP_PLANE, TOP_TENT, Solid, inSolid, DIRX, DIRY } from '../sim/world';
import type { Rng } from '../sim/rng';
import { City, USE } from './city';
import { Nav, STEP, CLIMB } from '../sim/nav';

export interface Pt { x: number; y: number }
interface Seg { ax: number; ay: number; bx: number; by: number; hw: number }

/** Keep the part of a convex polygon on the side of the line through (ax, ay) that (nx, ny) points to. */
export function clipHalf(poly: Pt[], ax: number, ay: number, nx: number, ny: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const dp = (p.x - ax) * nx + (p.y - ay) * ny, dq = (q.x - ax) * nx + (q.y - ay) * ny;
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); }
  }
  return out;
}
export function polyArea(poly: Pt[]): number {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j].x * poly[i].y - poly[i].x * poly[j].y;
  return Math.abs(a) / 2;
}
const centroid = (poly: Pt[]): Pt => { let x = 0, y = 0; for (const p of poly) { x += p.x; y += p.y; } return { x: x / poly.length, y: y / poly.length }; };
/** Drop corners that sit almost on top of the one before (clipping leaves them). */
const tidyPoly = (poly: Pt[]) => poly.filter((p, i) => { const q = poly[(i + poly.length - 1) % poly.length]; return Math.hypot(p.x - q.x, p.y - q.y) > 0.12; });

export class Fabric {
  private segs: Seg[] = [];
  private grid = new Map<number, number[]>();
  private discs: { x: number; y: number; r: number }[] = [];
  private blocks: Pt[][] = [];
  private blockGrid = new Map<number, number[]>();
  /** The plan of every house built, and how many of them plots have already been told to keep off. */
  private built: Pt[][] = []; private builtOff = 0;
  group = 1;
  /** For tuning a map: how many points were scattered, and how many plots were given up (not on open ground, cut to nothing, too small). */
  seeds = 0; dropped = [0, 0, 0]; why = [0, 0, 0, 0];
  constructor(private c: City, private rng: Rng) {}

  private bucket(x: number, y: number) { return Math.floor(y / 8) * 64 + Math.floor(x / 8); }
  /** A street or lane along a line of points, `width` wide: plots keep off it. (Nothing is painted.) */
  corridor(pts: Pt[], width: number) {
    // (taken in pieces about two blocks long: house fronts along it are then a few straight walls, not a curve of slivers)
    const coarse: Pt[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) if (i === pts.length - 1 || Math.hypot(pts[i].x - coarse[coarse.length - 1].x, pts[i].y - coarse[coarse.length - 1].y) >= 2) coarse.push(pts[i]);
    pts = coarse;
    for (let i = 0; i < pts.length - 1; i++) {
      const s: Seg = { ax: pts[i].x, ay: pts[i].y, bx: pts[i + 1].x, by: pts[i + 1].y, hw: width / 2 }, k = this.segs.length;
      this.segs.push(s);
      const r = s.hw + 1;
      for (let y = Math.floor((Math.min(s.ay, s.by) - r) / 8); y <= Math.floor((Math.max(s.ay, s.by) + r) / 8); y++)
        for (let x = Math.floor((Math.min(s.ax, s.bx) - r) / 8); x <= Math.floor((Math.max(s.ax, s.bx) + r) / 8); x++) { const b = y * 64 + x; let a = this.grid.get(b); if (!a) this.grid.set(b, (a = [])); a.push(k); }
    }
  }
  /** Open round ground (a square, the walk round a stupa): plots keep off it. */
  disc(x: number, y: number, r: number, mat?: number) {
    this.discs.push({ x, y, r });
    if (mat !== undefined) this.paintWhere(x - r, y - r, x + r, y + r, (px, py) => Math.hypot(px - x, py - y) <= r, mat);
  }
  /**
   * Ground of any (convex) shape that plots keep off: a square, a park, a building with its
   * own plan. With a material it is paved in it and made open ground.
   */
  keepOff(poly: Pt[], mat?: number) {
    let ar = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) ar += poly[j].x * poly[i].y - poly[i].x * poly[j].y;
    if (ar < 0) poly = poly.slice().reverse();
    const k = this.blocks.length;
    this.blocks.push(poly);
    { const xs = poly.map(p => p.x), ys = poly.map(p => p.y); for (let y = Math.floor((Math.min(...ys) - 1) / 8); y <= Math.floor((Math.max(...ys) + 1) / 8); y++) for (let x = Math.floor((Math.min(...xs) - 1) / 8); x <= Math.floor((Math.max(...xs) + 1) / 8); x++) { const b = y * 64 + x; let a = this.blockGrid.get(b); if (!a) this.blockGrid.set(b, (a = [])); a.push(k); } }
    if (mat !== undefined) { const xs = poly.map(p => p.x), ys = poly.map(p => p.y); this.paintWhere(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => this.outOf(poly, x, y) <= 0, mat); }
  }
  /** How far outside a kept-off shape a point is (negative: inside), and which side it is nearest to beyond. */
  private side = 0;
  private outOf(poly: Pt[], x: number, y: number): number {
    let best = -1e9;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const ex = poly[i].x - poly[j].x, ey = poly[i].y - poly[j].y, d = -(ex * (y - poly[j].y) - ey * (x - poly[j].x)) / Math.hypot(ex, ey); if (d > best) { best = d; this.side = i; } }
    return best;
  }
  private paintWhere(x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, mat: number) {
    const c = this.c;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(c.H - 1, Math.floor(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(c.W - 1, Math.floor(x1)); x++) {
      const i = c.i2(x, y);
      if (!inside(x + 0.5, y + 0.5) || (c.use[i] !== USE.Free && c.use[i] !== USE.Walk)) continue;
      c.paint({ x0: x, y0: y, x1: x, y1: y }, mat); c.use[i] = USE.Walk;
    }
  }
  /** How far (x, y) is from the edge of the nearest street, lane or open disc: negative inside one. */
  clear(x: number, y: number): number {
    let best = 1e9;
    const b = this.bucket(x, y);
    for (const k of [b, b - 1, b + 1, b - 64, b + 64, b - 65, b - 63, b + 63, b + 65]) for (const i of this.grid.get(k) ?? []) {
      const s = this.segs[i], ex = s.bx - s.ax, ey = s.by - s.ay, t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (y - s.ay) * ey) / (ex * ex + ey * ey || 1)));
      const d = Math.hypot(x - s.ax - ex * t, y - s.ay - ey * t) - s.hw;
      if (d < best) best = d;
    }
    for (const o of this.discs) { const d = Math.hypot(x - o.x, y - o.y) - o.r; if (d < best) best = d; }
    for (const i of this.blockGrid.get(b) ?? []) { const d = this.outOf(this.blocks[i], x, y); if (d < best) best = d; }
    return best;
  }

  /** A lane for people along a line of points: paved, and kept clear of plots. */
  lane(pts: Pt[], width = 2, mat: number = Mat.Brick) {
    this.corridor(pts, width);
    const hw = width / 2 + 0.15;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ex = b.x - a.x, ey = b.y - a.y;
      this.paintWhere(Math.min(a.x, b.x) - hw, Math.min(a.y, b.y) - hw, Math.max(a.x, b.x) + hw, Math.max(a.y, b.y) + hw, (x, y) => { const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - a.x - ex * t, y - a.y - ey * t) <= hw; }, mat);
    }
  }
  /**
   * Grow a lane from a point: it sets off on a heading, wanders a little at every pace, forks
   * now and then, and stops where it meets another street, leaves the district, or has gone far
   * enough. Returns every lane grown (this one and its forks).
   */
  grow(from: Pt, heading: number, o: { inside: (x: number, y: number) => boolean; width?: number; maxLen?: number; wander?: number; fork?: number; mat?: number; depth?: number }): Pt[][] {
    const c = this.c, width = o.width ?? 2, step = 2, out: Pt[][] = [];
    const pts: Pt[] = [from], forks: { p: Pt; h: number }[] = [];
    let h = heading, len = 0, p = from;
    const blocked = (x: number, y: number) => { if (x < 2 || y < 2 || x >= c.W - 2 || y >= c.H - 2) return true; const u = c.use[c.i2(Math.floor(x), Math.floor(y))]; return u === USE.Water || u === USE.Built; };
    for (let n = 0; n < 200; n++) {
      h += this.rng.range(-(o.wander ?? 0.3), o.wander ?? 0.3);
      const q = { x: p.x + Math.cos(h) * step, y: p.y + Math.sin(h) * step };
      if (blocked(q.x, q.y)) break;
      // into another street: join it and stop (the first few paces are leaving the one it started from)
      if (len > 4 && this.clear(q.x, q.y) < 0.4) { pts.push(q); break; }
      if (!o.inside(q.x, q.y)) { pts.push(q); break; }
      pts.push(q); p = q; len += step;
      if (len >= (o.maxLen ?? 40)) break;
      if (len > 6 && (o.depth ?? 2) > 0 && this.rng.chance(o.fork ?? 0.12)) forks.push({ p: q, h: h + (this.rng.chance(0.5) ? 1 : -1) * this.rng.range(1.0, 1.9) });
    }
    if (pts.length < 2) return out;
    this.lane(pts, width, o.mat ?? Mat.Brick);
    out.push(pts);
    for (const fk of forks) out.push(...this.grow(fk.p, fk.h, { ...o, depth: (o.depth ?? 2) - 1, maxLen: (o.maxLen ?? 40) * 0.6 }));
    return out;
  }

  /**
   * Scatter points over the free ground of a district, `spacing` apart, and give each the
   * ground nearer to it than to any other, cut back from every street and square. Each plot is
   * handed to `build` (with how many there have been), which makes of it what it will.
   */
  plots(box: { x0: number; y0: number; x1: number; y1: number }, inside: (x: number, y: number) => boolean, spacing: number, build: (poly: Pt[], seed: Pt, n: number) => void, o: { setback?: number; minArea?: number } = {}) {
    const c = this.c, rng = this.rng, setback = o.setback ?? 0.05;
    const free = (x: number, y: number) => x >= 0 && y >= 0 && x < c.W && y < c.H && c.use[c.i2(Math.floor(x), Math.floor(y))] === USE.Free;
    // (a plot's corners may reach on to paving beside a lane, which is cut to cells; never on to a road, water or anything built)
    const open = (x: number, y: number) => { if (x < 0 || y < 0 || x >= c.W || y >= c.H) return false; const u = c.use[c.i2(Math.floor(x), Math.floor(y))]; return u === USE.Free || u === USE.Walk; };
    // the points: thrown at random, kept where they have room
    const seeds: Pt[] = [], cell = new Map<number, number[]>(), ck = (x: number, y: number) => Math.floor(y / spacing) * 4096 + Math.floor(x / spacing);
    const tries = Math.ceil(((box.x1 - box.x0) * (box.y1 - box.y0)) / (spacing * spacing) * 60);
    for (let t = 0; t < tries; t++) {
      const x = rng.range(box.x0, box.x1), y = rng.range(box.y0, box.y1);
      if (!inside(x, y)) { this.why[0]++; continue; } if (!free(x, y)) { this.why[1]++; continue; } if (this.clear(x, y) < Math.min(1.1, spacing * 0.25)) { this.why[2]++; continue; }
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) for (const k of cell.get(ck(x + dx * spacing, y + dy * spacing)) ?? []) if (Math.hypot(seeds[k].x - x, seeds[k].y - y) < spacing * 0.78) { ok = false; break; }
      if (!ok) { this.why[3]++; continue; }
      const b = ck(x, y); let a = cell.get(b); if (!a) cell.set(b, (a = [])); a.push(seeds.length);
      seeds.push({ x, y });
    }
    let made = 0;
    this.seeds += seeds.length;
    for (const s of seeds) {
      // start from an eight-sided limit round the point, then cut it down
      const lim = spacing * 1.25;
      let poly: Pt[] = [];
      for (let k = 0; k < 8; k++) poly.push({ x: s.x + Math.cos((k + 0.5) * Math.PI / 4) * lim, y: s.y + Math.sin((k + 0.5) * Math.PI / 4) * lim });
      // by its neighbours: the line halfway to each
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) for (const k of cell.get(ck(s.x + dx * spacing, s.y + dy * spacing)) ?? []) {
        const q = seeds[k]; if (q === s) continue;
        const ex = q.x - s.x, ey = q.y - s.y, d = Math.hypot(ex, ey);
        if (d > lim * 2) continue;
        poly = clipHalf(poly, (s.x + q.x) / 2, (s.y + q.y) / 2, -ex / d, -ey / d);
      }
      // by the streets near it: back to their edge
      const b = this.bucket(s.x, s.y), done = new Set<number>();
      for (const k of [b, b - 1, b + 1, b - 64, b + 64, b - 65, b - 63, b + 63, b + 65]) for (const i of this.grid.get(k) ?? []) {
        if (done.has(i)) continue; done.add(i);
        const sg = this.segs[i], ex = sg.bx - sg.ax, ey = sg.by - sg.ay, L = Math.hypot(ex, ey) || 1;
        const t = Math.max(0, Math.min(1, ((s.x - sg.ax) * ex + (s.y - sg.ay) * ey) / (L * L)));
        const qx = sg.ax + ex * t, qy = sg.ay + ey * t, d = Math.hypot(s.x - qx, s.y - qy);
        if (d > lim + sg.hw || d < 1e-6) continue;
        // the side of the street this point is on: square to the street along its length, round its ends
        const nx = (s.x - qx) / d, ny = (s.y - qy) / d;
        poly = clipHalf(poly, qx + nx * (sg.hw + setback), qy + ny * (sg.hw + setback), nx, ny);
      }
      for (const dsc of this.discs) { const d = Math.hypot(s.x - dsc.x, s.y - dsc.y); if (d > dsc.r + lim || d < 1e-6) continue; const nx = (s.x - dsc.x) / d, ny = (s.y - dsc.y) / d; poly = clipHalf(poly, dsc.x + nx * (dsc.r + setback), dsc.y + ny * (dsc.r + setback), nx, ny); }
      const seenB = new Set<number>();
      for (const kb of [b, b - 1, b + 1, b - 64, b + 64, b - 65, b - 63, b + 63, b + 65]) for (const bi of this.blockGrid.get(kb) ?? []) {
        if (seenB.has(bi)) continue; seenB.add(bi);
        const blk = this.blocks[bi];
        const d = this.outOf(blk, s.x, s.y); if (d <= 0 || d > lim) continue;
        const i = this.side, j = (i + blk.length - 1) % blk.length, ex = blk[i].x - blk[j].x, ey = blk[i].y - blk[j].y, L = Math.hypot(ex, ey), nx = ey / L, ny = -ex / L;
        poly = clipHalf(poly, blk[j].x + nx * setback, blk[j].y + ny * setback, nx, ny);
      }
      // and it must lie on free ground, clear of every street: drawn in towards its point until it does, or given up
      let ok = false;
      for (let shrink = 0; shrink < 4 && poly.length >= 3; shrink++) {
        ok = true;
        for (let i = 0; i < poly.length && ok; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; for (const [x, y] of [[p.x, p.y], [(p.x + q.x) / 2, (p.y + q.y) / 2]]) { const ix = x + (s.x - x) * 0.04, iy = y + (s.y - y) * 0.04; if (!open(ix, iy) || !inside(ix, iy) || this.clear(ix, iy) < -0.02) { ok = false; break; } } }
        if (ok) break;
        poly = poly.map(p => ({ x: s.x + (p.x - s.x) * 0.8, y: s.y + (p.y - s.y) * 0.8 }));
      }
      poly = tidyPoly(poly);
      if (!ok || poly.length < 3 || polyArea(poly) < (o.minArea ?? spacing * spacing * 0.28)) { this.dropped[!ok ? 0 : poly.length < 3 ? 1 : 2]++; continue; }
      build(poly, s, made++);
    }
  }

  /**
   * A ring of houses facing something round (a stupa's walk): thin wedges pressed side to
   * side between two radii, left open at each of the angles in `gaps` where a lane leaves.
   */
  ring(cx: number, cy: number, r1: number, r2: number, gaps: number[], o: { plot?: number; storeys?: [number, number]; lane?: number } = {}) {
    const n = Math.max(8, Math.round((Math.PI * 2 * ((r1 + r2) / 2)) / (o.plot ?? 3))), half = Math.asin(((o.lane ?? 2) / 2 + 0.15) / r1);
    const [lo, hi] = o.storeys ?? [3, 5];
    for (let k = 0; k < n; k++) {
      let a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, skip = false;
      for (const g of gaps) {
        const d0 = Math.atan2(Math.sin(a0 - g), Math.cos(a0 - g)), d1 = Math.atan2(Math.sin(a1 - g), Math.cos(a1 - g));
        // a wedge the lane passes through is narrowed to one side of it, or left out
        if (d0 < half && d1 > -half) { if (-half - d0 > d1 - half) a1 = g - half; else a0 = g + half; if (a1 - a0 < (0.9 / r1)) skip = true; }
      }
      if (skip) continue;
      // (each house a little deeper or shallower than the next, so the backs are ragged as they are in life)
      const back = r2 + this.rng.range(-0.8, 0.8);
      const poly = [{ x: cx + Math.cos(a0) * r1, y: cy + Math.sin(a0) * r1 }, { x: cx + Math.cos(a1) * r1, y: cy + Math.sin(a1) * r1 }, { x: cx + Math.cos(a1) * back, y: cy + Math.sin(a1) * back }, { x: cx + Math.cos(a0) * back, y: cy + Math.sin(a0) * back }];
      this.house(poly, this.rng.int(lo, hi), { roof: this.rng.chance(0.5) ? 'tile' : 'flat' });
    }
    // the ring itself is a wall to anything growing towards it from outside, except where a lane leaves
    this.discs.push({ x: cx, y: cy, r: r2 + 0.9 });
  }

  /**
   * Close off what the houses have walled in. Where plots meet, a scrap of ground can be left
   * with houses all round it: nobody can walk in, and anybody who dropped in off a roof could
   * not walk out. Each such cell is built over (a blind infill as tall as the tallest houses,
   * with a roof nobody stands on). Call when every house is in; returns how many cells.
   */
  seal(from: Pt, height = 5): number {
    const c = this.c, w = c.w, G = c.G;
    // what can be walked to from the street, and what can be walked back from (the same links, run backwards)
    const N = w.w * w.h * w.lv;
    const survey = (jumps = true) => {
      w.indexSolids();
      const nav = new Nav(w), nv = nav as unknown as { nb: Int32Array; neighbours(id: number): number };
      const start = nav.nodeAt(from.x, from.y, G);
      const fwd = new Uint8Array(N), back = new Uint8Array(N);
      if (start < 0) return { nav, fwd, back };
      nav.jumps = jumps; nav.flood(start); fwd.set(nav.reach);
      const rev = new Map<number, number[]>();
      for (let i = 0; i < N; i++) { if (!nav.ok[i] || !fwd[i]) continue; const k = nv.neighbours(i); for (let q = 0; q < k; q++) { const j = nv.nb[q]; let a = rev.get(j); if (!a) rev.set(j, (a = [])); a.push(i); } }
      const queue = [start]; back[start] = 1;
      while (queue.length) { const j = queue.pop()!; for (const i of rev.get(j) ?? []) if (!back[i]) { back[i] = 1; queue.push(i); } }
      return { nav, fwd, back };
    };
    /** The route nodes on a flat roof: how many can be reached but not left, and how many can be both reached and left. */
    const roofNodes = (s: Solid, sv: ReturnType<typeof survey>): [number, number] => {
      let n = 0, good = 0;
      const l = Math.floor(s.z1 - 1e-6);
      for (let y = Math.floor(s.y0!); y <= Math.floor(s.y1!); y++) for (let x = Math.floor(s.x0!); x <= Math.floor(s.x1!); x++) {
        if (x < 0 || y < 0 || x >= w.w || y >= w.h || !inSolid(s, x + 0.5, y + 0.5)) continue;
        const i = w.idx(x, y, l);
        if (!sv.nav.ok[i]) continue;
        // (a spot on the roof that nothing leads to does no harm; one that can be got to and not left does)
        if (sv.fwd[i] && sv.back[i]) good++; else if (sv.fwd[i]) n++;
      }
      return [n, good];
    };
    // Roofs. Every flat roof starts as somewhere a route may go; any that cannot be reached, or
    // can be dropped on to but not left, is taken out of the routes (it can still be run across),
    // and that is repeated until what is left is a set of roofs joined to the street both ways:
    // by a house's own steps, across to its neighbours of the same height, over a lane at a
    // running jump, down to lower ones that are low enough to step off.
    // (Twice over: counting the running jumps, which is what joins most roofs up; and not
    // counting them, because a roof that can be walked on to must be one that can be walked
    // off, by somebody out of breath or who has not thought of jumping.)
    const prune = (first: boolean): number => {
      let total = 0;
      for (let pass = 0; pass < 8; pass++) {
        const sj = survey(), sw = survey(false);
        let cut = 0;
        for (const s of this.flats) {
          if (s.roof) continue;
          const [n, good] = roofNodes(s, sj), [nw] = roofNodes(s, sw);
          if (n > 0 || good === 0 || nw > 0) { s.roof = true; cut++; if (first && pass === 0) this.pruned[n > 0 || nw > 0 ? 1 : 0]++; }
        }
        total += cut;
        if (!cut) break;
      }
      return total;
    };
    prune(true);
    let sv = survey();
    // What a scrap is built over with. Between houses with flat roofs it is brought up level
    // with the tallest of them: more roof, a way across where the roofs match, and nothing
    // standing in the way of a jump. Among tiled roofs only, a blind pillar taller than any of
    // them, with a top nobody stands on.
    const plug = (x0: number, y0: number, x1: number, y1: number) => {
      let top = 0, flat = false, mat: number = Mat.Brick, tint = 0;
      for (let k = 0; k < 8; k++) {
        const u = [0, 0.5, 1, 1, 1, 0.5, 0, 0][k], v = [0, 0, 0, 0.5, 1, 1, 1, 0.5][k];
        w.surface(x0 - 0.3 + (x1 - x0 + 0.6) * u, y0 - 0.3 + (y1 - y0 + 0.6) * v, 99);
        const o = w.hitSolid;
        if (!o || o.z0 > G + 0.5) continue;
        if (o.top === TOP_FLAT) flat = true;
        if (o.z1 > top) { top = o.z1; mat = o.mat; tint = o.tint ?? 0; }
      }
      if (flat) this.flats.push(w.addSolid({ px: [x0, x1, x1, x0], py: [y0, y0, y1, y1], z0: G, z1: top, mat, tint }));
      else w.addSolid({ px: [x0, x1, x1, x0], py: [y0, y0, y1, y1], z0: G, z1: G + height, top: TOP_TENT, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: Math.min(0.8, (x1 - x0) * 2), mat: Mat.Brick, roof: true });
    };
    // The ground. A scrap that cannot be walked to, or only dropped into, is built over.
    // (walked, not jumped: a pocket that takes a hop to get out of is a pocket)
    sv = survey(false);
    let n = 0;
    for (let y = 2; y < c.H - 2; y++) for (let x = 2; x < c.W - 2; x++) {
      const i = w.idx(x, y, G - 1);
      if (!sv.nav.ok[i] || (sv.fwd[i] && sv.back[i]) || c.use[c.i2(x, y)] === USE.Water || c.use[c.i2(x, y)] === USE.Road) continue;
      plug(x, y, x + 1, y + 1);
      c.use[c.i2(x, y)] = USE.Built;
      n++;
    }
    // Slits. Where two houses do not quite meet there can be a gap a body fits in with no
    // route node in it: too tight for one, or off the middle of its cell. Whoever falls into
    // one off a roof cannot walk out. So the ground is gone over at a quarter of a block: every
    // spot a body can stand, spreading from the spots the street reaches, and whatever is
    // left over is built over too.
    {
      if (n) sv = survey(false);
      const SW = w.w * 4, SH = w.h * 4;
      // 1 open ground, 2 with room for a body to walk; 3 and 4 the same, where the street reaches.
      // (Only where there is room to walk does the reach spread, but it takes in the open ground
      // right beside: somebody wedged at the edge of a lane can shuffle back out. A pocket a body
      // has dropped into is open ground with no such neighbour.)
      const st = new Uint8Array(SW * SH);
      const fits = (px: number, py: number): number => {
        const h = w.surface(px, py, G + 0.3);
        if (Math.abs(h - G) > 0.05 || w.hitSolid || w.hitMat === Mat.Water) return 0;
        for (let d = 0; d < 4; d++) if (w.surface(px + DIRX[d] * 0.2, py + DIRY[d] * 0.2, G + STEP) > G + CLIMB) return 1;
        return 2;
      };
      const good = (x: number, y: number) => { const i = w.idx(x, y, G - 1); return sv.nav.ok[i] && sv.fwd[i] && sv.back[i]; };
      const queue: number[] = [];
      for (let y = 2; y < c.H - 2; y++) for (let x = 2; x < c.W - 2; x++) {
        const touched = w.sN !== null && w.sN[y * w.w + x] > 0, g = good(x, y);
        if (!touched && !g) continue;
        for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
          const k = (y * 4 + sy) * SW + x * 4 + sx;
          if (!touched) { st[k] = 4; queue.push(k); continue; }
          const f = fits(x + 0.125 + sx * 0.25, y + 0.125 + sy * 0.25);
          // (the middle of a cell the street reaches is where its node is)
          if (f && g && (sx === 1 || sx === 2) && (sy === 1 || sy === 2)) { st[k] = 4; queue.push(k); } else st[k] = f;
        }
      }
      while (queue.length) { const k = queue.pop()!; for (const o of [k - 1, k + 1, k - SW, k + SW]) { if (st[o] === 2) { st[o] = 4; queue.push(o); } else if (st[o] === 1) st[o] = 3; } }
      let slits = 0;
      for (let y = 2; y < c.H - 2; y++) for (let x = 2; x < c.W - 2; x++) {
        if (c.use[c.i2(x, y)] === USE.Water || c.use[c.i2(x, y)] === USE.Road) continue;
        let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
        for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (st[(y * 4 + sy) * SW + x * 4 + sx] === 1 || st[(y * 4 + sy) * SW + x * 4 + sx] === 2) { x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
        if (x1 < 0) continue;
        const f = { x0: x + x0 * 0.25, y0: y + y0 * 0.25, x1: x + (x1 + 1) * 0.25, y1: y + (y1 + 1) * 0.25 };
        plug(f.x0, f.y0, f.x1, f.y1);
        slits++;
      }
      n += slits; this.slits = slits;
    }
    // (the infill may have closed a way between two roofs: look once more, and remember which roofs are left)
    if (n) prune(false);
    // (what goes on a roof goes on one that can be walked to: the survey above counts the running jumps between roofs, this one does not)
    sv = survey(false);
    this.roofs = [];
    for (const s of this.flats) {
      if (s.roof) continue;
      const cx = s.px.reduce((a, b) => a + b, 0) / s.px.length, cy = s.py.reduce((a, b) => a + b, 0) / s.py.length;
      const node = sv.nav.nodeAt(cx, cy, s.z1);
      if (node >= 0 && sv.fwd[node] && sv.back[node] && polyArea(s.px.map((x, k) => ({ x, y: s.py[k] }))) >= 8) { const p = sv.nav.nodePos(node); if (Math.abs(p.z - s.z1) < 0.05) this.roofs.push({ x: p.x, y: p.y, z: s.z1 }); }
    }
    return n;
  }
  /** After seal(): a spot on each flat roof that can be walked to and left again, for putting things on. */
  roofs: { x: number; y: number; z: number }[] = [];
  private flats: Solid[] = [];
  /** For tuning: flat roofs taken out of the routes on the first look, because nothing reached them, or because a spot on them could be reached and not left. */
  pruned = [0, 0];
  /** For tuning: gaps between houses, too tight for a route, that seal() built over. */
  slits = 0;

  /**
   * Scatter again, closer together, over whatever ground the first scatter left: the gaps at
   * the backs of blocks and beside lanes, where a full-sized plot would not fit. The houses
   * already built are kept off like any other obstacle.
   */
  infill(box: { x0: number; y0: number; x1: number; y1: number }, inside: (x: number, y: number) => boolean, spacing: number, build: (poly: Pt[], seed: Pt, n: number) => void) {
    for (; this.builtOff < this.built.length; this.builtOff++) this.keepOff(this.built[this.builtOff]);
    this.plots(box, inside, spacing, build, { setback: 0 });
  }

  /** Mark the ground a polygon stands on as built, so nothing else is put there. */
  claim(poly: Pt[]) {
    const c = this.c, xs = poly.map(p => p.x), ys = poly.map(p => p.y);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.floor(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.floor(Math.max(...xs)); x++) {
      if (x < 0 || y < 0 || x >= c.W || y >= c.H) continue;
      let inside = true;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const cr = (poly[i].x - poly[j].x) * (y + 0.5 - poly[j].y) - (poly[i].y - poly[j].y) * (x + 0.5 - poly[j].x); if (cr < 0) { inside = false; break; } }
      const i = c.i2(x, y);
      if (inside && (c.use[i] === USE.Free || c.use[i] === USE.Walk)) c.use[i] = USE.Built;
    }
  }
  /**
   * A house on a plot: walls on the plot's own edges, `storeys` high, with a flat roof or a
   * tiled one rising to a point. With `stair`, a strip along its longest side is a flight of
   * steps up to the (flat) roof. Returns the house's solid.
   */
  house(poly: Pt[], storeys: number, o: { mat?: number; tint?: number; roof?: 'flat' | 'tile'; stair?: boolean } = {}): Solid {
    const w = this.c.w, G = this.c.G, group = this.group++;
    // (corners clockwise on the map, the way the stair's cut below expects)
    let ar = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) ar += poly[j].x * poly[i].y - poly[i].x * poly[j].y;
    if (ar < 0) poly = poly.slice().reverse();
    let body = poly, stairs = false;
    if (o.stair && o.roof !== 'tile') {
      // the side on the street: the one nearest a street or lane
      let bi = -1, bc = 1.2;
      for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if (Math.hypot(q.x - p.x, q.y - p.y) < 1) continue; const cl = this.clear((p.x + q.x) / 2, (p.y + q.y) / 2); if (cl < bc) { bc = cl; bi = i; } }
      if (bi >= 0) {
        const p = poly[bi], q = poly[(bi + 1) % poly.length], bl = Math.hypot(q.x - p.x, q.y - p.y), ex = (q.x - p.x) / bl, ey = (q.y - p.y) / bl;
        // inward from that side (the inside is on the right of a side, going clockwise)
        const nx = -ey, ny = ex, wd = 2.2;
        const strip = tidyPoly(clipHalf(poly, p.x + nx * wd, p.y + ny * wd, -nx, -ny)), rest = tidyPoly(clipHalf(poly, p.x + nx * wd, p.y + ny * wd, nx, ny));
        // The flight runs the whole width of the plot along that side, from the ground at one end
        // to the roof at the other, if that is no steeper than a stair.
        let t0 = 1e9, t1 = -1e9;
        for (const v of strip) { const t = (v.x - p.x) * ex + (v.y - p.y) * ey; if (t < t0) t0 = t; if (t > t1) t1 = t; }
        // (the last block and a bit of it is a level landing at the roof's height, so there is always a place to step across from)
        // A house too tall for its plot's width to carry steps to its roof is built a storey or two lower, down to two.
        const fit = Math.floor((t1 - t0 - 1.3) * 0.95);
        if (fit < storeys && fit >= 2) storeys = fit;
        const g = storeys / Math.max(0.1, t1 - t0 - 1.3);
        if (strip.length >= 3 && rest.length >= 3 && polyArea(rest) > 4 && g <= 0.95) {
          body = rest; stairs = true;
          w.addSolid({ px: strip.map(v => v.x), py: strip.map(v => v.y), z0: G, z1: G, top: TOP_PLANE, a: ex * g, b: ey * g, cx: p.x + ex * t0, cy: p.y + ey * t0, h: storeys, mat: Mat.Stone, group });
        }
      }
    }
    const cen = centroid(body);
    const s = w.addSolid({ px: body.map(v => v.x), py: body.map(v => v.y), z0: G, z1: G + storeys, mat: o.mat ?? Mat.Brick, tint: o.tint ?? 0, group,
      // (which flat roofs the routes may cross is settled in seal(), when every house is in)
      ...(o.roof === 'tile' ? { top: TOP_TENT, cx: cen.x, cy: cen.y, h: Math.min(2, Math.sqrt(polyArea(body)) * 0.3), roof: true } : {}) });
    if (o.roof !== 'tile') this.flats.push(s);
    void stairs;
    this.claim(poly);
    this.built.push(poly);
    return s;
  }
}
