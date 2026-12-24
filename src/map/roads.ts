// Road-drawing library for map recipes. Roads are painted as rectangles of
// carriageway; where two roads on the same level cross, a junction appears.
// build() turns everything into a lane graph.
import { World, Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { LaneCell, JuncCell, LaneGraph, LanePoly, buildLaneData } from '../sim/lanes';

export type RoadKind = 'expressway' | 'avenue' | 'street' | 'oneway' | 'service' | 'ring';
const PRIO: Record<RoadKind, number> = { expressway: 3, ring: 3, avenue: 2, street: 1, oneway: 1, service: 0 };

export interface RoadOpts {
  /** Surface height; defaults to street level. Higher values make an elevated deck. */
  z?: number;
  /** Travel direction for one-way and ring roads (0 N, 1 E, 2 S, 3 W). */
  dir?: number;
  /** The width of a lane, where it is not one block (1.25 makes a road five blocks wide carry two lanes each way with no median: the lanes then share out the whole width, and each one's line is moved over from the middle of its cells to the middle of the lane). */
  lane?: number;
  /** Elevated decks get solid piers every this many blocks (0 for none). */
  piers?: number;
}

export class RoadNet {
  private lane = new Map<string, LaneCell>();
  private junc = new Map<string, JuncCell>();
  constructor(public world: World) {}

  private k(x: number, y: number, z: number) { return `${x},${y},${Math.round(z * 2)}`; }

  /** Axis (0 north-south, 1 east-west) of the road that owns each level carriageway cell, medians included. */
  private axis = new Map<string, number>();
  private foot = new Set<number>();

  /** The lane cells painted so far (for kerbside parking and similar passes). */
  laneCells(): LaneCell[] { return [...this.lane.values()]; }

  /** Every ground cell that carries a road, ramp or deck at any height. */
  footprint(): Set<number> { return this.foot; }

  /**
   * Mark one block of carriageway (dir -1 for a median strip). Where a road
   * crosses one running the other way on the same level, the cell becomes junction area.
   */
  private mark(x: number, y: number, z: number, dir: number, prio: number, flat: boolean, vert: boolean, off = 0, wid?: number) {
    const key = this.k(x, y, z);
    this.foot.add(y * this.world.w + x);
    if (flat) {
      if (this.junc.has(key)) return;
      const ax = vert ? 0 : 1;
      const old = this.axis.get(key);
      if (old !== undefined && old !== ax) {
        this.lane.delete(key);
        this.junc.set(key, { x, y, z });
        return;
      }
      this.axis.set(key, ax);
    }
    if (dir < 0) return;
    const prev = this.lane.get(key);
    this.lane.set(key, { x, y, z, dir, prio: prev ? Math.max(prev.prio, prio) : prio, ...(wid && wid !== 1 ? { off, wid } : {}) });
  }

  /**
   * A straight, level road covering the cell rectangle (x0,y0)-(x1,y1) inclusive.
   * The long side is the direction of travel; two-way roads keep right, and an
   * odd width leaves a median strip down the middle.
   */
  road(kind: RoadKind, x0: number, y0: number, x1: number, y1: number, opts: RoadOpts = {}) {
    const w = this.world;
    const z = opts.z ?? w.ground;
    const vert = opts.dir !== undefined ? opts.dir === 0 || opts.dir === 2 : y1 - y0 > x1 - x0;
    const width = vert ? x1 - x0 + 1 : y1 - y0 + 1;
    const oneWay = kind === 'oneway' || kind === 'ring';
    const half = Math.floor(width / 2);
    const median = !oneWay && width % 2 === 1 && width >= 3 ? half : -1;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const across = vert ? x - x0 : y - y0;
        // a median is paved differently, except where another road already crosses it
        const crossed = this.axis.get(this.k(x, y, z)) === (vert ? 1 : 0) || this.junc.has(this.k(x, y, z));
        w.set(x, y, z - 1, Shape.Cube, across === median && !crossed && !opts.lane ? Mat.Plaza : Mat.Road);
        for (let l = z; l < w.lv && l < z + 2; l++) if (w.getShape(x, y, l) && z === w.ground) w.set(x, y, l, Shape.Empty, 0);
        let dir: number;
        if (across === median) dir = -1;
        else if (oneWay) dir = opts.dir ?? (vert ? 2 : 1);
        else if (vert) dir = across < half ? 2 : 0;
        else dir = across < half ? 3 : 1;
        // (a lane wider than a block: how far this cell's middle is from the middle of the road, less how far its lane's should be)
        let off = 0;
        if (opts.lane && dir >= 0 && !oneWay) { const from = Math.abs(across + 0.5 - width / 2), j = Math.floor(from - (median >= 0 ? 0.5 : 0)); off = from - (j + 0.5) * opts.lane; }
        this.mark(x, y, z, dir, PRIO[kind], true, vert, off, opts.lane);
      }
    // piers under an elevated deck, kept clear of any lane below
    const every = opts.piers ?? 8;
    if (z > w.ground && every > 0) {
      const n = vert ? y1 - y0 + 1 : x1 - x0 + 1;
      for (let i = Math.floor(every / 2); i < n; i += every)
        for (const side of [0, width - 1]) {
          const x = vert ? x0 + side : x0 + i, y = vert ? y0 + i : y0 + side;
          let clear = true;
          for (let l = w.ground; l < z - 1; l++) if (this.lane.has(this.k(x, y, l)) || this.junc.has(this.k(x, y, l))) clear = false;
          if (this.lane.has(this.k(x, y, w.ground)) || this.junc.has(this.k(x, y, w.ground))) clear = false;
          // plain concrete, not a building wall with windows
          // (down to whatever is there to stand on: over water that is the bed, not the air above the surface)
          if (clear) for (let l = 1; l < z - 1; l++) if (w.getShape(x, y, l) !== Shape.Cube) w.set(x, y, l, Shape.Cube, Mat.Pavement);
        }
    }
  }

  /**
   * A two-way ramp road rising one level every two blocks in direction `up`,
   * starting at surface height zLow. The rectangle is its footprint.
   */
  ramp(kind: RoadKind, x0: number, y0: number, x1: number, y1: number, up: number, zLow: number) {
    const w = this.world;
    const vert = up === 0 || up === 2;
    const n = vert ? y1 - y0 + 1 : x1 - x0 + 1;
    const width = vert ? x1 - x0 + 1 : y1 - y0 + 1;
    const half = Math.floor(width / 2);
    for (let i = 0; i < n; i++) {
      const lvl = zLow + Math.floor(i / 2);
      const shape = (i % 2 === 0 ? Shape.LoN : Shape.HiN) + up;
      for (let a = 0; a < width; a++) {
        // i counts from the low end
        const along = up === 1 || up === 2 ? i : n - 1 - i;
        const x = vert ? x0 + a : x0 + along, y = vert ? y0 + along : y0 + a;
        for (let l = w.ground; l < lvl; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement); // solid concrete under the ramp
        w.set(x, y, lvl, shape, Mat.Road);
        for (let l = lvl + 1; l < w.lv && l < lvl + 3; l++) w.set(x, y, l, Shape.Empty, 0);
        const dir = vert ? (a < half ? 2 : 0) : a < half ? 3 : 1;
        this.mark(x, y, lvl + (i % 2 ? 0.75 : 0.25), dir, PRIO[kind], false, vert);
        // solid parapets down both sides, so nothing slides off the edge of the ramp
        // (put up when the map is finished, and only where there is a drop beside that stretch)
        if (a === 0) this.parapet.push({ x, y, l: lvl, d: vert ? 3 : 0, h: lvl + (i % 2 ? 0.75 : 0.25) });
        if (a === width - 1) this.parapet.push({ x, y, l: lvl, d: vert ? 1 : 2, h: lvl + (i % 2 ? 0.75 : 0.25) });
      }
    }
  }

  /**
   * A square roundabout: four one-way sides circulating with the island on the
   * driver's left. (x0,y0)-(x1,y1) is the outer edge of the ring.
   */
  roundabout(x0: number, y0: number, x1: number, y1: number, opts: RoadOpts = {}) {
    const w = this.world;
    this.road('ring', x0, y0, x1, y0, { ...opts, dir: 3 }); // north side, westbound
    this.road('ring', x0, y0, x0, y1, { ...opts, dir: 2 }); // west side, southbound
    this.road('ring', x0, y1, x1, y1, { ...opts, dir: 1 }); // south side, eastbound
    this.road('ring', x1, y0, x1, y1, { ...opts, dir: 0 }); // east side, northbound
    const z = opts.z ?? w.ground;
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) w.set(x, y, z - 1, Shape.Cube, Mat.Grass);
  }

  private polys: LanePoly[] = [];
  private nPath = 0;
  /**
   * A road along a line of points (any angles, any spacing), `width` blocks wide: it may bend
   * and curve. The points are joined by a smooth curve. The carriageway is every cell whose
   * middle lies within half the width of that curve; the lanes are the curve offset to each
   * side, one block a lane, driving on the right, or all one way for a one-way road (in the
   * order of the points). With opts.closed the last point joins back to the first.
   * Where it crosses another road on the same level, the shared cells become junction area.
   */
  path(kind: RoadKind, pts: { x: number; y: number }[], width: number, opts: RoadOpts & { closed?: boolean; smooth?: boolean } = {}): { x: number; y: number }[] {
    const w = this.world, z = opts.z ?? w.ground;
    const line = opts.smooth === false ? resample(pts, !!opts.closed) : spline(pts, !!opts.closed);
    // carriageway: cells within half the width of the line
    const half = width / 2, mine = 2 + this.nPath++;
    const t = tooTight(line, width); if (t) throw new Error(`road bends too tightly near ${t.x.toFixed(1)}, ${t.y.toFixed(1)}: radius ${t.rad.toFixed(1)} for a road ${width} wide (needs ${half + 2})`);
    const cells = new Set<number>();
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const x0 = Math.floor(Math.min(a.x, b.x) - half), x1 = Math.floor(Math.max(a.x, b.x) + half), y0 = Math.floor(Math.min(a.y, b.y) - half), y1 = Math.floor(Math.max(a.y, b.y) + half);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!w.inb(x, y) || cells.has(y * w.w + x)) continue;
        const ex = b.x - a.x, ey = b.y - a.y, t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * ex + (y + 0.5 - a.y) * ey) / (ex * ex + ey * ey || 1)));
        if (Math.hypot(x + 0.5 - a.x - ex * t, y + 0.5 - a.y - ey * t) <= half + 1e-6) cells.add(y * w.w + x);
      }
    }
    for (const c of [...cells].sort((p, q) => p - q)) {
      const x = c % w.w, y = Math.floor(c / w.w), key = this.k(x, y, z);
      w.set(x, y, z - 1, Shape.Cube, Mat.Road);
      for (let l = z; l < w.lv && l < z + 2; l++) if (w.getShape(x, y, l) && z === w.ground) w.set(x, y, l, Shape.Empty, 0);
      this.foot.add(c);
      // another road already here: the cell is junction area
      const old = this.axis.get(key);
      if (this.junc.has(key)) continue;
      if (old !== undefined && old !== mine) { this.lane.delete(key); this.junc.set(key, { x, y, z }); continue; }
      this.axis.set(key, mine);
    }
    // for the picture: the road's own line and width, so it is drawn as a smooth ribbon and not as whole cells
    w.zones.push({ type: 'deco', name: 'road', x0: 0, y0: 0, x1: 0, y1: 0, l0: z, l1: z, params: { kind: 'road', w: width, z, pts: line.filter((_, i) => i % 2 === 0 || i === line.length - 1).map(q => `${q.x.toFixed(2)},${q.y.toFixed(2)}`).join(';') } });
    // lanes: the line offset to the right of travel, half a block (or a whole one, past a median) plus one block a lane
    const oneWay = kind === 'oneway' || kind === 'ring';
    const n = oneWay ? Math.max(1, Math.floor(width)) : Math.max(1, Math.floor(width / 2));
    const first = oneWay ? -(n - 1) / 2 : width % 2 === 1 && width >= 3 ? 1 : 0.5;
    const offset = (src: { x: number; y: number }[], off: number) => src.map((q, i) => {
      const a = src[Math.max(0, i - 1)], b = src[Math.min(src.length - 1, i + 1)];
      let hx = b.x - a.x, hy = b.y - a.y;
      if (opts.closed && (i === 0 || i === src.length - 1)) { hx = src[1].x - src[src.length - 2].x; hy = src[1].y - src[src.length - 2].y; }
      const L = Math.hypot(hx, hy) || 1;
      return { x: q.x - (hy / L) * off, y: q.y + (hx / L) * off, z };
    });
    const back = line.slice().reverse();
    for (let i = 0; i < n; i++) {
      this.polys.push({ pts: offset(line, first + i), prio: PRIO[kind], closed: opts.closed });
      if (!oneWay) this.polys.push({ pts: offset(back, first + i), prio: PRIO[kind], closed: opts.closed });
    }
    return line;
  }

  /** Low rails along the open sides of an elevated or bridge road (not across lanes). */
  rails(x0: number, y0: number, x1: number, y1: number, z: number, type: number) {
    this.railReq.push({ x0, y0, x1, y1, z, type });
  }
  private railReq: { x0: number; y0: number; x1: number; y1: number; z: number; type: number }[] = [];
  private parapet: { x: number; y: number; l: number; d: number; h: number }[] = [];

  /**
   * Put up the rails and ramp parapets that were asked for, now that the ground is final. A
   * rail goes on an edge of the rectangle only where the deck is level there and the other
   * side is a drop: never across a road that carries on, never along a bank that is level
   * with the bridge. (The old rule guessed which way a bridge ran from its shape, and a
   * bridge wider than it was long got its rails across the carriageway.)
   */
  private fences() {
    const w = this.world;
    const top = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= w.w || y >= w.h ? -9 : w.surface(x + 0.5, y + 0.5, z + 0.45));
    for (const r of this.railReq)
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        if (x !== r.x0 && x !== r.x1 && y !== r.y0 && y !== r.y1) continue;
        if (w.getShape(x, y, r.z) || w.getShape(x, y, r.z - 1) !== Shape.Cube) continue; // only off a level deck
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          if (nx >= r.x0 && nx <= r.x1 && ny >= r.y0 && ny <= r.y1) continue;
          if (top(nx, ny, r.z) < r.z - 0.6) w.setEdge(x, y, r.z, d, r.type);
        }
      }
    for (const p of this.parapet) if (top(p.x + DIRX[p.d], p.y + DIRY[p.d], p.l + 0.6) < p.h - 0.45) w.setEdge(p.x, p.y, p.l, p.d, Edge.IronFence);
    this.railReq.length = 0; this.parapet.length = 0;
  }

  build(): LaneGraph {
    this.fences();
    const cells = [...this.lane.values()], jc = [...this.junc.values()];
    // stable order so builds are byte-identical
    const ord = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => a.z - b.z || a.y - b.y || a.x - b.x;
    cells.sort(ord); jc.sort(ord);
    return new LaneGraph(buildLaneData(cells, jc, this.world.w, this.polys), this.world.w);
  }
}

/** The first place where a road along this line would bend more tightly than it can: its inside lanes would be folded back on themselves. */
export function tooTight(line: { x: number; y: number }[], width: number): { x: number; y: number; rad: number } | null {
  for (let i = 4; i < line.length - 4; i++) {
    const a = line[i - 4], m = line[i], c = line[i + 4], cr = Math.abs((m.x - a.x) * (c.y - a.y) - (m.y - a.y) * (c.x - a.x));
    const rad = cr < 1e-9 ? 1e9 : (Math.hypot(m.x - a.x, m.y - a.y) * Math.hypot(c.x - m.x, c.y - m.y) * Math.hypot(c.x - a.x, c.y - a.y)) / (2 * cr);
    if (rad < width / 2 + 2) return { ...m, rad };
  }
  return null;
}
/** Points every half block along straight lines joining the given points. */
function resample(pts: { x: number; y: number }[], closed: boolean): { x: number; y: number }[] {
  const src = closed ? pts.concat([pts[0]]) : pts, out: { x: number; y: number }[] = [];
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[i], b = src[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 0.5));
    for (let k = 0; k < n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  out.push({ ...src[src.length - 1] });
  return out;
}
/** A smooth curve through the given points (Catmull-Rom), as points about half a block apart. */
export function spline(pts: { x: number; y: number }[], closed: boolean): { x: number; y: number }[] {
  const n = pts.length, at = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: { x: number; y: number }[] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const steps = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 0.5));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push({ ...at(last) });
  return out;
}

export { DIRX, DIRY };
