// Road-drawing library for map recipes. Roads are painted as rectangles of
// carriageway; where two roads on the same level cross, a junction appears.
// build() turns everything into a lane graph.
import { World, Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { LaneCell, JuncCell, LaneGraph, buildLaneData } from '../sim/lanes';

export type RoadKind = 'expressway' | 'avenue' | 'street' | 'oneway' | 'service' | 'ring';
const PRIO: Record<RoadKind, number> = { expressway: 3, ring: 3, avenue: 2, street: 1, oneway: 1, service: 0 };

export interface RoadOpts {
  /** Surface height; defaults to street level. Higher values make an elevated deck. */
  z?: number;
  /** Travel direction for one-way and ring roads (0 N, 1 E, 2 S, 3 W). */
  dir?: number;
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
  private mark(x: number, y: number, z: number, dir: number, prio: number, flat: boolean, vert: boolean) {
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
    this.lane.set(key, { x, y, z, dir, prio: prev ? Math.max(prev.prio, prio) : prio });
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
        w.set(x, y, z - 1, Shape.Cube, across === median && !crossed ? Mat.Plaza : Mat.Road);
        for (let l = z; l < w.lv && l < z + 2; l++) if (w.getShape(x, y, l) && z === w.ground) w.set(x, y, l, Shape.Empty, 0);
        let dir: number;
        if (across === median) dir = -1;
        else if (oneWay) dir = opts.dir ?? (vert ? 2 : 1);
        else if (vert) dir = across < half ? 2 : 0;
        else dir = across < half ? 3 : 1;
        this.mark(x, y, z, dir, PRIO[kind], true, vert);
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
          if (clear) for (let l = w.ground; l < z - 1; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement);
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
        if (a === 0) w.setEdge(x, y, lvl, vert ? 3 : 0, Edge.IronFence);
        if (a === width - 1) w.setEdge(x, y, lvl, vert ? 1 : 2, Edge.IronFence);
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

  /** Low rails along the open sides of an elevated or bridge road (not across lanes). */
  rails(x0: number, y0: number, x1: number, y1: number, z: number, type: number) {
    const w = this.world;
    const vert = y1 - y0 > x1 - x0;
    if (vert) for (let y = y0; y <= y1; y++) { w.setEdge(x0, y, z, 3, type); w.setEdge(x1, y, z, 1, type); }
    else for (let x = x0; x <= x1; x++) { w.setEdge(x, y0, z, 0, type); w.setEdge(x, y1, z, 2, type); }
  }

  build(): LaneGraph {
    const cells = [...this.lane.values()], jc = [...this.junc.values()];
    // stable order so builds are byte-identical
    const ord = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => a.z - b.z || a.y - b.y || a.x - b.x;
    cells.sort(ord); jc.sort(ord);
    return new LaneGraph(buildLaneData(cells, jc, this.world.w), this.world.w);
  }
}

export { DIRX, DIRY };
