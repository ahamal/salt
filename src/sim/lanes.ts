// Lane graph v2. Roads are lane segments joined at junctions by connectors (the path a
// vehicle follows through the junction). Most segments are straight and square to the grid;
// a segment with `pts` follows a line of points instead, so a road can bend and curve.
// Segments carry heights, so a bridge can pass over a street.
import { DIRX, DIRY, DIRH } from './world';
import type { Rng } from './rng';

/** One block of lane, as produced by a map recipe before the graph is built. */
/** `wid`: the lane's width where it is not one block; `off`: how far its middle line lies to the left of the cell's middle, as it is driven. */
export interface LaneCell { x: number; y: number; z: number; dir: number; prio: number; off?: number; wid?: number }
/** One block of junction area. */
export interface JuncCell { x: number; y: number; z: number }

export interface LaneSeg {
  id: number; dir: number; len: number; prio: number;
  /** The lane's width, where it is not one block (a straight lane only): its line is then not down the middle of its cells. */
  wid?: number;
  ax: number; ay: number; az: number; bx: number; by: number; bz: number;
  /** Junction this segment leaves / arrives at, or -1 when it simply continues into another segment. */
  from: number; to: number;
  /** Junctions at the two ends of the unbroken road this segment is part of, and the driving distance from this segment's start to the far one. */
  fj: number; tj: number; clen: number;
  /** Connectors that start at this segment's end. */
  out: number[];
  /**
   * A bent or curved lane: its centre line as points from start to end. Absent for a straight
   * lane square to the grid. len is then the length along the points, and dir the compass
   * direction nearest its overall heading.
   */
  pts?: { x: number; y: number; z: number }[];
  /** At a signalled junction with a bent approach: which of the two phases this lane goes on (0 or 1). Absent where the compass direction decides. */
  grp?: number;
}
/** A lane's centre line as a map recipe gives it (already offset from the road's middle, in the direction of travel). */
export interface LanePoly { pts: { x: number; y: number; z: number }[]; prio: number; closed?: boolean }
/** Which signal phase a lane goes on: its group at a junction with bent approaches, else its compass direction. */
export const sigDir = (s: LaneSeg) => (s.grp !== undefined ? s.grp : s.dir);
const angd = (a: number, b: number) => { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); };
/** Heading of a lane where it starts and where it ends. */
const startH = (s: LaneSeg) => (s.pts ? Math.atan2(s.pts[1].y - s.pts[0].y, s.pts[1].x - s.pts[0].x) : DIRH[s.dir]);
const endH = (s: LaneSeg) => { const p = s.pts; return p ? Math.atan2(p[p.length - 1].y - p[p.length - 2].y, p[p.length - 1].x - p[p.length - 2].x) : DIRH[s.dir]; };
export const TURN_STRAIGHT = 0, TURN_RIGHT = 1, TURN_LEFT = 2, TURN_U = 3;
export interface Connector {
  /** junc is -1 for a plain continuation between two segments of the same road (a change of slope). */
  id: number; junc: number; from: number; to: number; turn: number;
  pts: { x: number; y: number }[];
  /** Must give way to traffic already in the junction (minor road, or a left turn). */
  yields: boolean;
}
export interface Junction {
  id: number; x0: number; y0: number; x1: number; y1: number; z: number; cx: number; cy: number;
  signal: boolean; phase: number; ins: number[]; outs: number[];
}
export interface LaneData { segs: LaneSeg[]; conns: Connector[]; juncs: Junction[] }

/** Two-phase signal: north-south green, all red, east-west green, all red. */
export function lightGreen(time: number, phase: number, dir: number): boolean {
  const t = (time + phase) % 18;
  return dir === 0 || dir === 2 ? t < 8 : t >= 9 && t < 17;
}

const zk = (z: number) => Math.round(z * 2);

/** Build segments, junctions and connectors from painted lane and junction cells. */
export function buildLaneData(cells: LaneCell[], jcells: JuncCell[], width: number, polys: LanePoly[] = []): LaneData {
  const key = (x: number, y: number) => y * width + x;
  const cellAt = new Map<number, LaneCell[]>();
  for (const c of cells) { const k = key(c.x, c.y); const a = cellAt.get(k); if (a) a.push(c); else cellAt.set(k, [c]); }
  const find = (x: number, y: number, z: number, dir: number): LaneCell | null => {
    const a = cellAt.get(key(x, y));
    if (!a) return null;
    for (const c of a) if (c.dir === dir && Math.abs(zk(c.z) - zk(z)) <= 1) return c;
    return null;
  };

  // junctions: flood-fill touching junction cells on the same level into rectangles
  const jAt = new Map<number, { c: JuncCell; id: number }[]>();
  for (const c of jcells) { const k = key(c.x, c.y); const a = jAt.get(k); const e = { c, id: -1 }; if (a) a.push(e); else jAt.set(k, [e]); }
  const jFind = (x: number, y: number, z: number) => {
    const a = jAt.get(key(x, y));
    if (!a) return null;
    for (const e of a) if (Math.abs(e.c.z - z) < 0.6) return e;
    return null;
  };
  const juncs: Junction[] = [];
  for (const c of jcells) {
    const e0 = jFind(c.x, c.y, c.z)!;
    if (e0.id >= 0) continue;
    const id = juncs.length;
    const j: Junction = { id, x0: c.x, y0: c.y, x1: c.x, y1: c.y, z: c.z, cx: 0, cy: 0, signal: false, phase: 0, ins: [], outs: [] };
    const stack = [e0];
    e0.id = id;
    while (stack.length) {
      const e = stack.pop()!;
      j.x0 = Math.min(j.x0, e.c.x); j.x1 = Math.max(j.x1, e.c.x); j.y0 = Math.min(j.y0, e.c.y); j.y1 = Math.max(j.y1, e.c.y);
      for (let d = 0; d < 4; d++) {
        const n = jFind(e.c.x + DIRX[d], e.c.y + DIRY[d], e.c.z);
        if (n && n.id < 0) { n.id = id; stack.push(n); }
      }
    }
    j.cx = (j.x0 + j.x1 + 1) / 2; j.cy = (j.y0 + j.y1 + 1) / 2;
    juncs.push(j);
  }

  // segments: maximal runs of lane cells in their own direction
  const segs: LaneSeg[] = [];
  const used = new Set<LaneCell>();
  // A run is split wherever the slope changes (level road meets ramp), so that
  // height can be interpolated along each segment.
  const links: [number, number][] = [];
  const run = (start: LaneCell) => {
    const d = start.dir, dx = DIRX[d], dy = DIRY[d];
    let first = start, prevSeg = -1;
    for (;;) {
      let end = first, n = 1, slope: number | null = null;
      used.add(first);
      let nextStart: LaneCell | null = null;
      for (;;) {
        const nx = find(end.x + dx, end.y + dy, end.z, d);
        if (!nx || used.has(nx)) break;
        const dz = nx.z - end.z;
        const sl = Math.abs(dz) < 0.3 ? 0 : Math.sign(dz) * 0.5;
        if (slope === null && n === 1 && Math.abs(dz) < 0.3) slope = 0;
        if (slope === null) slope = sl;
        // the first ramp block sits a quarter level above the flat road before it
        // also split where the road changes class (a street becoming a service road)
        if (sl !== slope || nx.prio !== first.prio) { nextStart = nx; break; }
        used.add(nx); end = nx; n++;
      }
      const sl = slope ?? 0;
      const fromJ = prevSeg < 0 ? jFind(first.x - dx, first.y - dy, first.z) : null;
      const toJ = nextStart ? null : jFind(end.x + dx, end.y + dy, end.z);
      const id = segs.length;
      // (a lane wider than its cells has its line moved over: to the left of travel is (dy, -dx))
      const ox = dy * (first.off ?? 0), oy = -dx * (first.off ?? 0);
      segs.push({
        id, dir: d, len: n, prio: first.prio,
        ax: first.x + 0.5 - dx * 0.5 + ox, ay: first.y + 0.5 - dy * 0.5 + oy, az: first.z - sl / 2,
        bx: end.x + 0.5 + dx * 0.5 + ox, by: end.y + 0.5 + dy * 0.5 + oy, bz: end.z + sl / 2,
        from: fromJ ? fromJ.id : -1, to: toJ ? toJ.id : -1, fj: -1, tj: -1, clen: 0, out: [],
        ...(first.wid ? { wid: first.wid } : {}),
      });
      if (prevSeg >= 0) links.push([prevSeg, id]);
      if (!nextStart) break;
      prevSeg = id; first = nextStart;
    }
  };
  for (const c of cells) {
    if (used.has(c)) continue;
    if (find(c.x - DIRX[c.dir], c.y - DIRY[c.dir], c.z, c.dir)) continue; // not the start of a run
    run(c);
  }
  for (const c of cells) if (!used.has(c)) run(c); // closed loops with no junction

  // Bent and curved lanes: each is cut where it passes through junction area, and the pieces
  // between are segments. polyJ: the junctions they touch, which get their connectors made
  // from headings instead of compass directions (below).
  const polyJ = new Set<number>();
  for (const P of polys) {
    let pts = P.pts;
    const jOf = (q: { x: number; y: number; z: number }) => { const e = jFind(Math.floor(q.x), Math.floor(q.y), q.z); return e ? e.id : -1; };
    let whole = false;
    if (P.closed) {
      // a loop: start the walk inside a junction, so no piece straddles the join
      pts = pts.slice(0, -1);
      const k = pts.findIndex(q => jOf(q) >= 0);
      if (k < 0) whole = true;
      else pts = pts.slice(k).concat(pts.slice(0, k));
      pts = pts.concat([pts[0]]);
    }
    const ids = pts.map(jOf);
    const piece = (a: number, b: number, from: number, to: number): number | undefined => {
      // (to 1/64 of a block, as the map file stores them, so a built map and a loaded one hold the same lane)
      const r64 = (v: number) => Math.round(v * 64) / 64;
      const pp = pts.slice(a, b).map(q => ({ x: r64(q.x), y: r64(q.y), z: r64(q.z) }));
      if (pp.length < 2) return undefined;
      let len = 0;
      for (let i = 1; i < pp.length; i++) len += Math.hypot(pp[i].x - pp[i - 1].x, pp[i].y - pp[i - 1].y);
      // (a short end left over where a road runs a little past the one it meets is not a lane: nothing can drive on to it or off it)
      if (len < 1 || ((from < 0) !== (to < 0) && len < 3)) return undefined;
      const A = pp[0], B = pp[pp.length - 1];
      const hd = Math.atan2(B.y - A.y, B.x - A.x);
      let dir = 0, bd = 9;
      for (let d = 0; d < 4; d++) { const e = Math.abs(angd(hd, DIRH[d])); if (e < bd) { bd = e; dir = d; } }
      const id = segs.length;
      segs.push({ id, dir, len, prio: P.prio, ax: A.x, ay: A.y, az: A.z, bx: B.x, by: B.y, bz: B.z, from, to, fj: -1, tj: -1, clen: 0, out: [], pts: pp });
      if (from >= 0) polyJ.add(from);
      if (to >= 0) polyJ.add(to);
      return id;
    };
    if (whole) {
      // a loop with no junction on it: two halves, each running on into the other
      const mid = pts.length >> 1, a = piece(0, mid + 1, -1, -1), b = piece(mid, pts.length, -1, -1);
      if (a !== undefined && b !== undefined) { links.push([a, b]); links.push([b, a]); }
      continue;
    }
    for (let i = 0; i < pts.length;) {
      if (ids[i] >= 0) { i++; continue; }
      const a = i;
      while (i < pts.length && ids[i] < 0) i++;
      piece(a, i, a > 0 ? ids[a - 1] : -1, i < pts.length ? ids[i] : -1);
    }
  }

  for (const s of segs) { if (s.to >= 0) juncs[s.to].ins.push(s.id); if (s.from >= 0) juncs[s.from].outs.push(s.id); }

  // connectors
  const conns: Connector[] = [];
  // plain continuations where a road changes slope
  for (const [a, b] of links) {
    const A = segs[a], B = segs[b];
    const hb = startH(B);
    const c: Connector = { id: conns.length, junc: -1, from: a, to: b, turn: TURN_STRAIGHT, yields: false,
      pts: B.pts ? [{ x: B.ax + Math.cos(hb) * 0.5, y: B.ay + Math.sin(hb) * 0.5 }, { x: B.ax + Math.cos(hb) * 1.2, y: B.ay + Math.sin(hb) * 1.2 }]
        : [{ x: B.ax + DIRX[B.dir] * 0.5, y: B.ay + DIRY[B.dir] * 0.5 }, { x: B.ax + DIRX[B.dir] * 1.2, y: B.ay + DIRY[B.dir] * 1.2 }] };
    conns.push(c);
    A.out.push(c.id);
  }
  // chains: which junctions an unbroken road runs between, and how far it is to the far one
  const nextOf = new Map<number, number>(), prevOf = new Map<number, number>();
  for (const [a, b] of links) { nextOf.set(a, b); prevOf.set(b, a); }
  for (const sg of segs) {
    let t = sg, len = sg.len, guard = 0;
    while (t.to < 0 && nextOf.has(t.id) && guard++ < 64) { t = segs[nextOf.get(t.id)!]; len += t.len; }
    sg.tj = t.to; sg.clen = len;
    let f = sg; guard = 0;
    while (f.from < 0 && prevOf.has(f.id) && guard++ < 64) f = segs[prevOf.get(f.id)!];
    sg.fj = f.from;
  }
  for (const j of juncs) {
    if (polyJ.has(j.id)) { bentJunction(j, segs, conns); continue; }
    const outDirs = new Set(j.outs.map(o => segs[o].dir));
    j.signal = outDirs.size >= 3 && (j.x1 - j.x0 + 1) * (j.y1 - j.y0 + 1) >= 16;
    j.phase = (j.id * 7.3 + (j.x0 * 0.37 + j.y0 * 0.11)) % 18;
    let maxPrio = 0;
    for (const i of j.ins) maxPrio = Math.max(maxPrio, segs[i].prio);
    for (const i of j.ins) {
      const a = segs[i];
      const back = (a.dir + 2) & 3;
      let dirs = [...outDirs].filter(d => d !== back);
      if (!dirs.length) dirs = [...outDirs];
      for (const d of dirs) {
        let best: LaneSeg | null = null, bd = 1e9;
        for (const o of j.outs) {
          const s = segs[o];
          if (s.dir !== d) continue;
          const dd = Math.hypot(s.ax - a.bx, s.ay - a.by);
          if (dd < bd) { bd = dd; best = s; }
        }
        if (!best) continue;
        const ex = best.ax + DIRX[d] * 0.5, ey = best.ay + DIRY[d] * 0.5;
        const pts: { x: number; y: number }[] = [];
        const turn = d === a.dir ? TURN_STRAIGHT : d === ((a.dir + 1) & 3) ? TURN_RIGHT : d === back ? TURN_U : TURN_LEFT;
        if (turn === TURN_RIGHT || turn === TURN_LEFT) {
          if (a.dir === 0 || a.dir === 2) pts.push({ x: a.bx, y: ey }); else pts.push({ x: ex, y: a.by });
        }
        pts.push({ x: ex, y: ey });
        pts.push({ x: ex + DIRX[d] * 1.2, y: ey + DIRY[d] * 1.2 });
        const c: Connector = { id: conns.length, junc: j.id, from: a.id, to: best.id, turn, pts, yields: !j.signal && (a.prio < maxPrio || ((turn === TURN_LEFT || turn === TURN_U) && j.ins.some(o => segs[o].dir === back))) };
        conns.push(c);
        a.out.push(c.id);
      }
    }
  }
  return { segs, conns, juncs };
}

/**
 * Connectors, signal and right of way for a junction that a bent lane runs into or out of.
 * Here compass directions say too little, so everything goes by heading: the ways out are
 * grouped by the heading they leave on, each way in gets one curved connector to the nearest
 * lane of each group (not back the way it came, unless that is the only way), and a turn is
 * named by how far the heading swings.
 */
function bentJunction(j: Junction, segs: LaneSeg[], conns: Connector[]) {
  const groups: { h: number; outs: LaneSeg[] }[] = [];
  for (const o of j.outs) {
    const s = segs[o], h = startH(s);
    const g = groups.find(q => Math.abs(angd(q.h, h)) < 0.6);
    if (g) g.outs.push(s); else groups.push({ h, outs: [s] });
  }
  let maxPrio = 0;
  for (const i of j.ins) maxPrio = Math.max(maxPrio, segs[i].prio);
  // Lights at any big junction, and wherever a road meets an avenue or better: without them a
  // side street waits for a gap in the avenue's traffic that never comes, and queues back.
  const area = (j.x1 - j.x0 + 1) * (j.y1 - j.y0 + 1);
  j.signal = groups.length >= 3 && (area >= 16 || (area >= 8 && maxPrio >= 2));
  j.phase = (j.id * 7.3 + (j.x0 * 0.37 + j.y0 * 0.11)) % 18;
  // the two signal phases: lanes running the same way as the first approach, or against it, go together
  if (j.ins.length) {
    const h0 = endH(segs[j.ins[0]]);
    for (const i of j.ins) { const d = Math.abs(angd(endH(segs[i]), h0)); segs[i].grp = d < Math.PI / 4 || d > (3 * Math.PI) / 4 ? 0 : 1; }
  }
  for (const i of j.ins) {
    const a = segs[i], ha = endH(a);
    let gs = groups.filter(g => Math.abs(angd(g.h, ha)) < 2.6);
    if (!gs.length) gs = groups;
    for (const g of gs) {
      let best: LaneSeg | null = null;
      // Lane for lane: the rightmost lane in takes the rightmost lane out, the next takes the next,
      // so two lanes turning together do not both swing into the same one.
      const rightOf = (x: number, y: number, h: number) => x * -Math.sin(h) + y * Math.cos(h);
      const mine = rightOf(a.bx, a.by, ha);
      let rank = 0;
      for (const o of j.ins) { const t = segs[o]; if (t !== a && Math.abs(angd(endH(t), ha)) < 0.6 && rightOf(t.bx, t.by, ha) > mine + 0.2) rank++; }
      const order = g.outs.slice().sort((p, q) => rightOf(q.ax, q.ay, g.h) - rightOf(p.ax, p.ay, g.h));
      best = order[Math.min(rank, order.length - 1)] ?? null;
      if (!best) continue;
      const hb = startH(best), sw = angd(hb, ha);
      const turn = Math.abs(sw) > 2.6 ? TURN_U : Math.abs(sw) < 0.5 ? TURN_STRAIGHT : sw > 0 ? TURN_RIGHT : TURN_LEFT;
      // a smooth curve from the end of the way in to just inside the way out
      const ex = best.ax + Math.cos(hb) * 0.5, ey = best.ay + Math.sin(hb) * 0.5;
      const gap = Math.hypot(ex - a.bx, ey - a.by), k = gap * 0.4;
      const c1x = a.bx + Math.cos(ha) * k, c1y = a.by + Math.sin(ha) * k, c2x = ex - Math.cos(hb) * k, c2y = ey - Math.sin(hb) * k;
      const n = Math.max(1, Math.ceil(gap / 0.7));
      const pts: { x: number; y: number }[] = [];
      for (let q = 1; q <= n; q++) {
        const t = q / n, u = 1 - t;
        pts.push({ x: u * u * u * a.bx + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex, y: u * u * u * a.by + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey });
      }
      pts.push({ x: ex + Math.cos(hb) * 1.2, y: ey + Math.sin(hb) * 1.2 });
      const oncoming = j.ins.some(o => Math.abs(angd(endH(segs[o]), ha)) > 2.6);
      const c: Connector = { id: conns.length, junc: j.id, from: a.id, to: best.id, turn, pts, yields: !j.signal && (a.prio < maxPrio || ((turn === TURN_LEFT || turn === TURN_U) && oncoming)) };
      conns.push(c);
      a.out.push(c.id);
    }
  }
}

/** A point on a lane: where, and which way the lane runs there (a unit vector). */
export interface LanePt { x: number; y: number; z: number; hx: number; hy: number }

export class LaneGraph {
  segs: LaneSeg[];
  conns: Connector[];
  juncs: Junction[];
  totalLen = 0;
  private segIndex = new Map<number, number[]>();
  private juncIndex = new Map<number, number[]>();
  private cum: number[] = [];
  /** For a bent lane: the distance along it at each of its points. */
  private arc: (Float64Array | undefined)[] = [];
  // the last bent-lane lookup, kept because along() and lateral() are nearly always asked together
  private mS = -1; private mX = NaN; private mY = NaN; private mA = 0; private mL = 0;

  constructor(public data: LaneData, private width: number) {
    this.segs = data.segs; this.conns = data.conns; this.juncs = data.juncs;
    for (const s of this.segs) {
      if (s.pts) {
        const P = s.pts, A = new Float64Array(P.length);
        for (let i = 1; i < P.length; i++) A[i] = A[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
        this.arc[s.id] = A;
        s.len = A[P.length - 1];
        // every cell the lane passes within half a block of
        const seen = new Set<number>(), o: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
        for (let d = 0; d <= s.len; d += 0.25) {
          this.pointAt(s, d, o);
          for (const side of [0, -0.45, 0.45]) {
            const k = Math.floor(o.y + o.hx * side) * width + Math.floor(o.x - o.hy * side);
            if (seen.has(k)) continue;
            seen.add(k);
            const a = this.segIndex.get(k);
            if (a) a.push(s.id); else this.segIndex.set(k, [s.id]);
          }
        }
        this.totalLen += s.len;
        this.cum.push(this.totalLen);
        continue;
      }
      // every cell the lane covers: its own, and for a lane wider than a block the ones its edges reach into
      const hw = s.wid ? s.wid / 2 - 1e-6 : 0, px = DIRY[s.dir], py = -DIRX[s.dir];
      for (let i = 0; i < s.len; i++) {
        const mx = s.ax + DIRX[s.dir] * (i + 0.5), my = s.ay + DIRY[s.dir] * (i + 0.5), seen: number[] = [];
        for (const o of hw ? [0, -hw, hw] : [0]) {
          const k = Math.floor(my + py * o) * width + Math.floor(mx + px * o);
          if (seen.includes(k)) continue; seen.push(k);
          const a = this.segIndex.get(k);
          if (a) a.push(s.id); else this.segIndex.set(k, [s.id]);
        }
      }
      this.totalLen += s.len;
      this.cum.push(this.totalLen);
    }
    for (const j of this.juncs)
      for (let y = j.y0; y <= j.y1; y++)
        for (let x = j.x0; x <= j.x1; x++) {
          const k = y * width + x;
          const a = this.juncIndex.get(k);
          if (a) a.push(j.id); else this.juncIndex.set(k, [j.id]);
        }
  }

  /** A bent lane: the nearest point of its centre line to (x, y), as a distance along (mA) and a signed distance to the right of it (mL). */
  private project(s: LaneSeg, x: number, y: number) {
    if (this.mS === s.id && this.mX === x && this.mY === y) return;
    const P = s.pts!, A = this.arc[s.id]!, n = P.length;
    let best = 1e18;
    for (let i = 0; i < n - 1; i++) {
      const px = P[i].x, py = P[i].y, ex = P[i + 1].x - px, ey = P[i + 1].y - py, L2 = ex * ex + ey * ey;
      let t = ((x - px) * ex + (y - py) * ey) / L2;
      // (the ends run on straight, so a position before the start or past the end still has a place)
      if (t < 0 && i > 0) t = 0;
      if (t > 1 && i < n - 2) t = 1;
      const qx = px + ex * t - x, qy = py + ey * t - y, d2 = qx * qx + qy * qy;
      if (d2 < best) { best = d2; const L = Math.sqrt(L2); this.mA = A[i] + t * L; this.mL = ((x - px) * -ey + (y - py) * ex) / L; }
    }
    this.mS = s.id; this.mX = x; this.mY = y;
  }
  /** Distance travelled along a segment at a position (can be outside 0..len). */
  along(s: LaneSeg, x: number, y: number): number {
    if (s.pts) { this.project(s, x, y); return this.mA; }
    return (x - s.ax) * DIRX[s.dir] + (y - s.ay) * DIRY[s.dir];
  }
  /** Signed sideways offset from the lane centre line. (On a bent lane, positive is to the right of travel.) */
  lateral(s: LaneSeg, x: number, y: number): number {
    if (s.pts) { this.project(s, x, y); return this.mL; }
    return s.dir === 0 || s.dir === 2 ? x - s.ax : y - s.ay;
  }
  zAt(s: LaneSeg, along: number): number {
    const t = along <= 0 ? 0 : along >= s.len ? 1 : along / s.len;
    return s.az + (s.bz - s.az) * t;
  }
  /** The point a given distance along a lane, and the lane's heading there. Beyond either end the lane runs on straight. */
  pointAt(s: LaneSeg, along: number, out: LanePt): LanePt {
    if (!s.pts) {
      out.hx = DIRX[s.dir]; out.hy = DIRY[s.dir];
      out.x = s.ax + out.hx * along; out.y = s.ay + out.hy * along; out.z = this.zAt(s, along);
      return out;
    }
    const P = s.pts, A = this.arc[s.id]!, n = P.length;
    let lo = 0, hi = n - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= along) lo = m; else hi = m - 1; }
    const L = A[lo + 1] - A[lo], t = (along - A[lo]) / L;
    out.hx = (P[lo + 1].x - P[lo].x) / L; out.hy = (P[lo + 1].y - P[lo].y) / L;
    out.x = P[lo].x + (P[lo + 1].x - P[lo].x) * t; out.y = P[lo].y + (P[lo + 1].y - P[lo].y) * t;
    out.z = P[lo].z + (P[lo + 1].z - P[lo].z) * Math.max(0, Math.min(1, t));
    return out;
  }
  private hp: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
  /** The heading (radians) of a lane a given distance along it. */
  headingAt(s: LaneSeg, along: number): number {
    if (!s.pts) return DIRH[s.dir];
    this.pointAt(s, along, this.hp);
    return Math.atan2(this.hp.hy, this.hp.hx);
  }
  onSeg(s: LaneSeg, x: number, y: number, z: number, tol: number): boolean {
    const a = this.along(s, x, y);
    // a car may still be finishing its turn in the junction behind the segment's start
    return a > -6 && a < s.len + 0.7 && Math.abs(this.lateral(s, x, y)) < tol && Math.abs(this.zAt(s, a) - z) < 0.6;
  }

  /** Lane segment under a position, or null. */
  segAt(x: number, y: number, z: number): LaneSeg | null {
    const a = this.segIndex.get(Math.floor(y) * this.width + Math.floor(x));
    if (!a) return null;
    let near: LaneSeg | null = null, nd = 0.75;
    for (const id of a) {
      const s = this.segs[id];
      if (Math.abs(this.zAt(s, this.along(s, x, y)) - z) >= 0.9) continue;
      if (!s.pts && !s.wid) return s;
      // bent lanes, and lanes wider than a block, share cells with their neighbours: the one whose centre line is nearest
      const d = Math.abs(this.lateral(s, x, y));
      if (s.wid && d > s.wid / 2 + 1e-6) continue;
      if (d < nd) { nd = d; near = s; }
    }
    return near;
  }
  juncAt(x: number, y: number, z: number): Junction | null {
    const a = this.juncIndex.get(Math.floor(y) * this.width + Math.floor(x));
    if (!a) return null;
    for (const id of a) if (Math.abs(this.juncs[id].z - z) < 0.9) return this.juncs[id];
    return null;
  }

  /**
   * Where the traffic lights stand: at each junction with signals, one post for each way traffic arrives, on the kerb
   * to the right of the rightmost lane, just short of the junction. (ux, uy) is the way that traffic is going.
   */
  signalPoles(): { x: number; y: number; z: number; ux: number; uy: number; inter: number; seg: number; bent: boolean }[] {
    const out: { x: number; y: number; z: number; ux: number; uy: number; inter: number; seg: number; bent: boolean }[] = [];
    const LP: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
    for (const j of this.juncs) {
      if (!j.signal) continue;
      if (j.ins.some(o => this.segs[o].pts)) {
        // a junction with a bent approach: by the heading each lane arrives on
        const head = (t: LaneSeg) => { this.pointAt(t, t.len - 0.01, LP); return [LP.hx, LP.hy]; };
        const done: number[][] = [];
        for (const sid of j.ins) {
          const sg = this.segs[sid], [ux, uy] = head(sg);
          if (done.some(q => q[0] * ux + q[1] * uy > 0.9)) continue;
          done.push([ux, uy]);
          let right = sg;
          for (const o of j.ins) { const t = this.segs[o], [tx, ty] = head(t); if (tx * ux + ty * uy <= 0.9) continue; if ((t.bx - right.bx) * -uy + (t.by - right.by) * ux > 0) right = t; }
          out.push({ x: right.bx - uy * 0.8 - ux * 0.2, y: right.by + ux * 0.8 - uy * 0.2, z: right.bz, ux, uy, inter: j.id, seg: sg.id, bent: true });
        }
        continue;
      }
      const seen = new Set<number>();
      for (const sid of j.ins) {
        const sg = this.segs[sid];
        if (seen.has(sg.dir)) continue;
        let right = sg;
        const rx = -DIRY[sg.dir], ry = DIRX[sg.dir];
        for (const o of j.ins) { const t = this.segs[o]; if (t.dir !== sg.dir) continue; if ((t.bx - right.bx) * rx + (t.by - right.by) * ry > 0) right = t; }
        seen.add(sg.dir);
        out.push({ x: right.bx + rx * 0.8 - DIRX[sg.dir] * 0.2, y: right.by + ry * 0.8 - DIRY[sg.dir] * 0.2, z: right.bz, ux: DIRX[sg.dir], uy: DIRY[sg.dir], inter: j.id, seg: sg.id, bent: false });
      }
    }
    return out;
  }
  /** Nearest lane point within a radius: used to get an off-road car back onto a lane. */
  nearby(x: number, y: number, z: number, radius: number): { seg: LaneSeg; x: number; y: number; d: number }[] {
    const out: { seg: LaneSeg; x: number; y: number; d: number }[] = [];
    const cx = Math.floor(x), cy = Math.floor(y);
    for (let yy = cy - radius; yy <= cy + radius; yy++)
      for (let xx = cx - radius; xx <= cx + radius; xx++) {
        const a = this.segIndex.get(yy * this.width + xx);
        if (!a || xx < 0 || xx >= this.width) continue;
        for (const id of a) {
          const s = this.segs[id];
          if (Math.abs(this.zAt(s, this.along(s, xx + 0.5, yy + 0.5)) - z) > 1.2) continue;
          if (s.pts) {
            // (the point of the lane itself nearest the middle of this cell, not the middle of the cell)
            const q = this.pointAt(s, Math.max(0, Math.min(s.len, this.along(s, xx + 0.5, yy + 0.5))), this.hp);
            out.push({ seg: s, x: q.x, y: q.y, d: Math.hypot(q.x - x, q.y - y) });
            continue;
          }
          out.push({ seg: s, x: xx + 0.5, y: yy + 0.5, d: Math.hypot(xx + 0.5 - x, yy + 0.5 - y) });
        }
      }
    out.sort((p, q) => p.d - q.d);
    return out;
  }

  nearestJunc(x: number, y: number): number {
    let best = -1, bd = 1e9;
    for (const j of this.juncs) { const d = Math.abs(j.cx - x) + Math.abs(j.cy - y); if (d < bd) { bd = d; best = j.id; } }
    return best;
  }

  /** Driving distance from every junction to a target junction (respects one-way roads). */
  routeDist(target: number): Float32Array {
    const dist = new Float32Array(this.juncs.length).fill(1e9);
    if (target < 0) return dist;
    dist[target] = 0;
    const done = new Uint8Array(this.juncs.length);
    for (;;) {
      let u = -1, best = 1e9;
      for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      // relax backwards: any segment arriving at u gives its origin a route
      for (const s of this.segs) {
        // only the first segment of each road counts, so a road is one edge
        if (s.tj !== u || s.from < 0) continue;
        if (dist[u] + s.clen + 3 < dist[s.from]) dist[s.from] = dist[u] + s.clen + 3;
      }
    }
    return dist;
  }

  /** A random point on the lane network, uniform by length. */
  randomPoint(rng: Rng): { seg: LaneSeg; x: number; y: number; z: number; h: number } {
    const r = rng.next() * this.totalLen;
    let lo = 0, hi = this.cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < r) lo = m + 1; else hi = m; }
    let s = this.segs[lo];
    // service roads (yards, the island causeway) get no ambient traffic of their own
    for (let tries = 0; s.prio === 0 && tries < 8; tries++) s = this.segs[Math.floor(rng.next() * this.segs.length)];
    return this.spot(s, Math.floor(rng.next() * s.len) + 0.5);
  }
  /** The spot so far along a lane, and the way one faces there. */
  spot(s: LaneSeg, a: number): { seg: LaneSeg; x: number; y: number; z: number; h: number } {
    if (s.pts) { const q = this.pointAt(s, Math.min(a, s.len - 0.1), this.hp); return { seg: s, x: q.x, y: q.y, z: q.z, h: Math.atan2(q.hy, q.hx) }; }
    return { seg: s, x: s.ax + DIRX[s.dir] * a, y: s.ay + DIRY[s.dir] * a, z: this.zAt(s, a), h: DIRH[s.dir] };
  }
}
