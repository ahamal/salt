// Lane graph v2. Roads are straight, axis-aligned lane segments joined at
// junctions by connectors (the path a vehicle follows through the junction).
// Segments carry heights, so a bridge can pass over a street.
import { DIRX, DIRY } from './world';
import type { Rng } from './rng';

/** One block of lane, as produced by a map recipe before the graph is built. */
export interface LaneCell { x: number; y: number; z: number; dir: number; prio: number }
/** One block of junction area. */
export interface JuncCell { x: number; y: number; z: number }

export interface LaneSeg {
  id: number; dir: number; len: number; prio: number;
  ax: number; ay: number; az: number; bx: number; by: number; bz: number;
  /** Junction this segment leaves / arrives at, or -1 when it simply continues into another segment. */
  from: number; to: number;
  /** Junctions at the two ends of the unbroken road this segment is part of, and the driving distance from this segment's start to the far one. */
  fj: number; tj: number; clen: number;
  /** Connectors that start at this segment's end. */
  out: number[];
}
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
export function buildLaneData(cells: LaneCell[], jcells: JuncCell[], width: number): LaneData {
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
      segs.push({
        id, dir: d, len: n, prio: first.prio,
        ax: first.x + 0.5 - dx * 0.5, ay: first.y + 0.5 - dy * 0.5, az: first.z - sl / 2,
        bx: end.x + 0.5 + dx * 0.5, by: end.y + 0.5 + dy * 0.5, bz: end.z + sl / 2,
        from: fromJ ? fromJ.id : -1, to: toJ ? toJ.id : -1, fj: -1, tj: -1, clen: 0, out: [],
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

  for (const s of segs) { if (s.to >= 0) juncs[s.to].ins.push(s.id); if (s.from >= 0) juncs[s.from].outs.push(s.id); }

  // connectors
  const conns: Connector[] = [];
  // plain continuations where a road changes slope
  for (const [a, b] of links) {
    const A = segs[a], B = segs[b];
    const c: Connector = { id: conns.length, junc: -1, from: a, to: b, turn: TURN_STRAIGHT, yields: false,
      pts: [{ x: B.ax + DIRX[B.dir] * 0.5, y: B.ay + DIRY[B.dir] * 0.5 }, { x: B.ax + DIRX[B.dir] * 1.2, y: B.ay + DIRY[B.dir] * 1.2 }] };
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

export class LaneGraph {
  segs: LaneSeg[];
  conns: Connector[];
  juncs: Junction[];
  totalLen = 0;
  private segIndex = new Map<number, number[]>();
  private juncIndex = new Map<number, number[]>();
  private cum: number[] = [];

  constructor(public data: LaneData, private width: number) {
    this.segs = data.segs; this.conns = data.conns; this.juncs = data.juncs;
    for (const s of this.segs) {
      for (let i = 0; i < s.len; i++) {
        const k = Math.floor(s.ay + DIRY[s.dir] * (i + 0.5)) * width + Math.floor(s.ax + DIRX[s.dir] * (i + 0.5));
        const a = this.segIndex.get(k);
        if (a) a.push(s.id); else this.segIndex.set(k, [s.id]);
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

  /** Distance travelled along a segment at a position (can be outside 0..len). */
  along(s: LaneSeg, x: number, y: number): number {
    return (x - s.ax) * DIRX[s.dir] + (y - s.ay) * DIRY[s.dir];
  }
  /** Signed sideways offset from the lane centre line. */
  lateral(s: LaneSeg, x: number, y: number): number {
    return s.dir === 0 || s.dir === 2 ? x - s.ax : y - s.ay;
  }
  zAt(s: LaneSeg, along: number): number {
    const t = along <= 0 ? 0 : along >= s.len ? 1 : along / s.len;
    return s.az + (s.bz - s.az) * t;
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
    for (const id of a) { const s = this.segs[id]; if (Math.abs(this.zAt(s, this.along(s, x, y)) - z) < 0.9) return s; }
    return null;
  }
  juncAt(x: number, y: number, z: number): Junction | null {
    const a = this.juncIndex.get(Math.floor(y) * this.width + Math.floor(x));
    if (!a) return null;
    for (const id of a) if (Math.abs(this.juncs[id].z - z) < 0.9) return this.juncs[id];
    return null;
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
  randomPoint(rng: Rng): { seg: LaneSeg; x: number; y: number; z: number } {
    const r = rng.next() * this.totalLen;
    let lo = 0, hi = this.cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < r) lo = m + 1; else hi = m; }
    let s = this.segs[lo];
    // service roads (yards, the island causeway) get no ambient traffic of their own
    for (let tries = 0; s.prio === 0 && tries < 8; tries++) s = this.segs[Math.floor(rng.next() * this.segs.length)];
    const a = Math.floor(rng.next() * s.len) + 0.5;
    return { seg: s, x: s.ax + DIRX[s.dir] * a, y: s.ay + DIRY[s.dir] * a, z: this.zAt(s, a) };
  }
}
