// Block world v2: a grid of columns, each a stack of blocks one unit wide and tall.
// Sim coordinates: x east, y south, z up. Sizes are per map, not global.
//
// Besides blocks, a cell boundary can carry a thin "edge" (rail, fence, wall,
// ladder, door) that takes no floor space, and the map carries named zones.

export enum Shape {
  Empty = 0,
  Cube = 1,
  // Full ramps: surface rises one whole level towards the named direction.
  RampN = 2, RampE = 3, RampS = 4, RampW = 5,
  // Half ramps: two blocks make one level (low half then high half).
  LoN = 6, LoE = 7, LoS = 8, LoW = 9,
  HiN = 10, HiE = 11, HiS = 12, HiW = 13,
  /** Half-height platform (kerbs, loading docks, low cover, the water surface). */
  Slab = 14,
  /** Same surface as a full ramp, drawn as steps. */
  StairN = 15, StairE = 16, StairS = 17, StairW = 18,
  /** Solid to stand on, drawn as open metal mesh (fire-escape landings, catwalks). */
  Grate = 19,
  /** Solid until broken by a shot or a car. */
  Glass = 20,
  /**
   * Ground that slopes any way: the top surface is set by a height at each of the cell's four
   * corners (World.corner), and lies between them. Solid only where that surface is above the
   * cell's floor; elsewhere every query carries on down into the cell below.
   */
  Slope = 21,
  /** Diagonal walls: a full-height block cut corner to corner, the solid half named by its corner. */
  DiagNW = 22, DiagNE = 23, DiagSE = 24, DiagSW = 25,
}

export enum Mat {
  None = 0, Dirt, Road, Pavement, Grass, Water, Parking, Alley, Plaza,
  Wall, Stairs, Tree, Container, Wood, Ramp, Sand,
  Cobble, Gravel, MetalDeck, RoofTar, RoofGravel, Tile, Ballast, GrateMesh, GlassPane,
  Brick, Whitewash, Gilt, Timber, Stone,
  /** Shallow water in a basin: looks like water, harms nobody. */
  Pool,
}

/** Tyre grip multiplier by surface. */
const GRIP: number[] = [];
GRIP[Mat.Road] = 1; GRIP[Mat.Pavement] = 1; GRIP[Mat.Parking] = 1; GRIP[Mat.Alley] = 0.95; GRIP[Mat.Plaza] = 1;
GRIP[Mat.Cobble] = 0.9; GRIP[Mat.Wood] = 0.9; GRIP[Mat.MetalDeck] = 0.8; GRIP[Mat.GrateMesh] = 0.8; GRIP[Mat.Gravel] = 0.7;
GRIP[Mat.Dirt] = 0.65; GRIP[Mat.Grass] = 0.6; GRIP[Mat.Ballast] = 0.6; GRIP[Mat.Sand] = 0.5;
GRIP[Mat.Brick] = 0.9; GRIP[Mat.Whitewash] = 0.75; GRIP[Mat.Gilt] = 0.8; GRIP[Mat.Timber] = 0.9; GRIP[Mat.Stone] = 0.85; GRIP[Mat.Pool] = 0.6;
export function gripOf(mat: number): number {
  return GRIP[mat] ?? 1;
}

export enum Edge { None = 0, Rail = 1, Fence = 2, IronFence = 3, Wall = 4, Ladder = 5, Door = 6 }
/** Height of each edge type above the level it stands on. */
export const EDGE_H = [0, 0.5, 1, 1, 1, 1, 1];
/** Who is moving across an edge. */
export const MOVER_CHAR = 0, MOVER_CAR = 1, MOVER_SHOT = 2;

export type ZoneType = 'district' | 'neighbourhood' | 'traffic' | 'pedestrian' | 'interior' | 'novehicle' | 'hazard' | 'mode' | 'police' | 'audio'
  /** A building or yard that is something (a hospital, a body shop): params.kind says what. See docs/CITY_LIFE.md part 3. */
  | 'place'
  /** Something drawn that nothing collides with (a spire, prayer flags): params.kind says what. Kept out of reach: inside a solid, or above head height. */
  | 'deco';
export interface Zone {
  type: ZoneType; name: string;
  x0: number; y0: number; x1: number; y1: number; l0: number; l1: number;
  params?: Record<string, number | string>;
}

// Directions: 0 N (-y), 1 E (+x), 2 S (+y), 3 W (-x)
export const DIRX = [0, 1, 0, -1];
export const DIRY = [-1, 0, 1, 0];
export const DIRH = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

export function isRamp(shape: number): boolean {
  return (shape >= Shape.RampN && shape <= Shape.HiW) || (shape >= Shape.StairN && shape <= Shape.StairW);
}
export function isSolidBox(shape: number): boolean {
  return shape === Shape.Cube || shape === Shape.Grate || shape === Shape.Glass;
}

export function isSlope(shape: number): boolean {
  return shape === Shape.Slope;
}
export function isDiag(shape: number): boolean {
  return shape >= Shape.DiagNW && shape <= Shape.DiagSW;
}
/** Is the local point (fx, fy) in the solid half of a diagonal wall? */
export function diagIn(shape: number, fx: number, fy: number): boolean {
  return shape === Shape.DiagNW ? fx + fy < 1 : shape === Shape.DiagNE ? fy < fx : shape === Shape.DiagSE ? fx + fy > 1 : fy > fx;
}
/** Corner heights are stored in 32nds of a block, as a byte offset by this much, so they run from -4 to just under +4 blocks from the cell's floor. */
export const SLOPE_Q = 32, SLOPE_BIAS = 128;

/** Direction (0..3) a ramp or stair rises towards. */
export function rampDir(shape: number): number {
  return shape >= Shape.StairN ? (shape - Shape.StairN) & 3 : (shape - 2) & 3;
}

/** Height (0..1) of a ramp surface inside its block at local position fx,fy. */
export function rampT(shape: number, fx: number, fy: number): number {
  const d = rampDir(shape);
  const t = d === 0 ? 1 - fy : d === 1 ? fx : d === 2 ? fy : 1 - fx;
  if (shape <= Shape.RampW || shape >= Shape.StairN) return t;
  if (shape <= Shape.LoW) return 0.5 * t;
  return 0.5 + 0.5 * t;
}

/** Top-surface height (0..1) of any non-empty block at a local position. */
export function shapeTop(shape: number, fx: number, fy: number): number {
  if (shape === Shape.Slab) return 0.5;
  if (isRamp(shape)) return rampT(shape, fx, fy);
  return 1;
}

export class World {
  readonly w: number;
  readonly h: number;
  readonly lv: number;
  /** Height of the street surface. */
  readonly ground: number;
  shape: Uint8Array;
  /** Top material: what you walk or drive on. */
  mat: Uint8Array;
  /** Side kit index for walls (0 = derive from the top material). */
  kit: Uint8Array;
  tint: Uint8Array;
  /** Edge presence per block: bit d set means an edge on side d. */
  edgeMask: Uint8Array;
  /** Edge type per block (one type for all of a block's edges). */
  edgeType: Uint8Array;
  /** Lane direction per ground cell (0..3) or -1. */
  laneDir: Int8Array;
  /** Intersection id per ground cell or -1. */
  interId: Int16Array;
  /** Building id per ground cell (0 = none). */
  bId: Uint16Array;
  zones: Zone[] = [];
  /**
   * Corner heights of slope cells, four bytes packed NW, NE, SE, SW from the low byte up (see
   * SLOPE_Q). Null until the first slope is set, so a map with none carries nothing extra.
   */
  corner: Uint32Array | null = null;
  /** True once the map has any diagonal wall (so maps with none skip the tests for them). */
  diag = false;

  // Outputs of the last surface() call.
  hitMat = 0;
  hitL = 0;
  /** Index of the cell the last surface() or stackTop() answer came from, or -1. */
  hitI = -1;
  // Output of the last edgeBlocks() call that returned non-zero.
  hitEdge = { x: 0, y: 0, l: 0, d: 0 };

  constructor(w: number, h: number, lv: number, ground: number) {
    this.w = w; this.h = h; this.lv = lv; this.ground = ground;
    const n = w * h * lv;
    this.shape = new Uint8Array(n);
    this.mat = new Uint8Array(n);
    this.kit = new Uint8Array(n);
    this.tint = new Uint8Array(n);
    this.edgeMask = new Uint8Array(n);
    this.edgeType = new Uint8Array(n);
    this.laneDir = new Int8Array(w * h).fill(-1);
    this.interId = new Int16Array(w * h).fill(-1);
    this.bId = new Uint16Array(w * h);
  }

  idx(x: number, y: number, l: number): number {
    return (l * this.h + y) * this.w + x;
  }
  i2(x: number, y: number): number {
    return y * this.w + x;
  }
  inb(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  set(x: number, y: number, l: number, shape: number, mat: number, tint = 0, kit = 0) {
    if (!this.inb(x, y) || l < 0 || l >= this.lv) return;
    const i = this.idx(x, y, l);
    if (shape >= Shape.DiagNW) this.diag = true;
    this.shape[i] = shape;
    this.mat[i] = mat;
    this.tint[i] = tint;
    this.kit[i] = kit;
  }
  getShape(x: number, y: number, l: number): number {
    if (!this.inb(x, y) || l < 0 || l >= this.lv) return 0;
    return this.shape[this.idx(x, y, l)];
  }
  /**
   * Make a cell a slope whose top is at nw, ne, se, sw above its floor at those corners (in
   * blocks; they may be below the floor or above the cell's top, where the cells below and
   * above take over). Neighbours that share a corner must be given the same height there.
   */
  setSlope(x: number, y: number, l: number, nw: number, ne: number, se: number, sw: number, mat: number, tint = 0, kit = 0) {
    if (!this.inb(x, y) || l < 0 || l >= this.lv) return;
    if (!this.corner) this.corner = new Uint32Array(this.w * this.h * this.lv);
    const q = (v: number) => Math.max(0, Math.min(255, Math.round(v * SLOPE_Q) + SLOPE_BIAS));
    const i = this.idx(x, y, l);
    this.shape[i] = Shape.Slope; this.mat[i] = mat; this.tint[i] = tint; this.kit[i] = kit;
    this.corner[i] = (q(nw) | (q(ne) << 8) | (q(se) << 16) | (q(sw) << 24)) >>> 0;
  }
  /** Height of corner k (0 NW, 1 NE, 2 SE, 3 SW) of a slope cell above its floor, in blocks. */
  cornerH(i: number, k: number): number {
    return (((this.corner![i] >>> (k * 8)) & 255) - SLOPE_BIAS) / SLOPE_Q;
  }
  /** Height of a slope cell's surface above its floor at local (fx, fy), not limited to the cell: 0 or less means it is not here, 1 or more that it carries on in the cell above. */
  slopeT(i: number, fx: number, fy: number): number {
    const c = this.corner![i];
    const a = (c & 255) - SLOPE_BIAS, b = ((c >>> 8) & 255) - SLOPE_BIAS, cc = ((c >>> 16) & 255) - SLOPE_BIAS, d = (c >>> 24) - SLOPE_BIAS;
    return (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + cc * fx * fy + d * (1 - fx) * fy) / SLOPE_Q;
  }
  /** Top of cell i above its floor (0..1) at a local point, for any shape; -1 where the cell has nothing at that point. */
  topAt(i: number, fx: number, fy: number): number {
    const s = this.shape[i];
    if (!s) return -1;
    if (s === Shape.Slope) { const t = this.slopeT(i, fx, fy); return t <= 0 ? -1 : t < 1 ? t : 1; }
    if (s >= Shape.DiagNW) return diagIn(s, fx, fy) ? 1 : -1;
    return shapeTop(s, fx, fy);
  }
  /**
   * Which way and how steeply the surface found by surface(x, y, zTop) rises: out.gx, out.gy
   * are the rise per block east and south. Returns the grade (their length). Flat ground is 0.
   */
  gradAt(x: number, y: number, zTop: number, out: { gx: number; gy: number }): number {
    out.gx = 0; out.gy = 0;
    this.surface(x, y, zTop);
    const i = this.hitI;
    if (i < 0) return 0;
    const s = this.shape[i];
    if (s === Shape.Slope) {
      const fx = x - Math.floor(x), fy = y - Math.floor(y);
      const a = this.cornerH(i, 0), b = this.cornerH(i, 1), c = this.cornerH(i, 2), d = this.cornerH(i, 3);
      out.gx = (1 - fy) * (b - a) + fy * (c - d); out.gy = (1 - fx) * (d - a) + fx * (c - b);
      return Math.hypot(out.gx, out.gy);
    }
    if (isRamp(s)) {
      const k = (s >= Shape.LoN && s <= Shape.HiW) ? 0.5 : 1, dd = rampDir(s);
      out.gx = DIRX[dd] * k; out.gy = DIRY[dd] * k;
      return k;
    }
    return 0;
  }

  /** Highest non-empty level in a column, or -1. */
  topLevel(x: number, y: number): number {
    for (let l = this.lv - 1; l >= 0; l--) if (this.shape[this.idx(x, y, l)]) return l;
    return -1;
  }

  /**
   * Height of the first surface found scanning down from zTop at (x,y).
   * If the returned height is greater than zTop the position is inside solid
   * (a wall for the caller). Sets hitMat and hitL.
   */
  surface(x: number, y: number, zTop: number): number {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) {
      this.hitMat = Mat.Wall; this.hitL = this.lv - 1; this.hitI = -1;
      return 99;
    }
    let l = Math.floor(zTop);
    if (l >= this.lv) l = this.lv - 1;
    for (; l >= 0; l--) {
      const i = (l * this.h + cy) * this.w + cx;
      const s = this.shape[i];
      if (!s) continue;
      if (s >= Shape.Slope) {
        // a slope or a diagonal wall is only there over part of its cell: elsewhere, look below
        const t = this.topAt(i, x - cx, y - cy);
        if (t < 0) continue;
        this.hitMat = this.mat[i]; this.hitL = l; this.hitI = i;
        return l + t;
      }
      this.hitMat = this.mat[i];
      this.hitL = l; this.hitI = i;
      if (s === Shape.Cube || s === Shape.Grate || s === Shape.Glass) return l + 1;
      if (s === Shape.Slab) return l + 0.5;
      return l + rampT(s, x - cx, y - cy);
    }
    this.hitMat = Mat.None; this.hitL = -1; this.hitI = -1;
    return 0;
  }

  /** Shape of the block the last stackTop() call ended on (0 if none). */
  hitShape = 0;
  /**
   * Like surface(), but a probe that starts inside a wall climbs to the top of the whole
   * wall instead of reporting the one block it started in. A probe in open air above the
   * ground reports the ground, so a deck overhead is never mistaken for a wall.
   * Sets hitL, hitMat and hitShape to the block the answer comes from.
   */
  stackTop(x: number, y: number, zProbe: number): number {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) { this.hitMat = Mat.Wall; this.hitL = this.lv - 1; this.hitShape = Shape.Cube; this.hitI = -1; return 99; }
    let l = Math.floor(zProbe);
    if (l >= this.lv) l = this.lv - 1;
    const col = cy * this.w + cx, lay = this.w * this.h;
    const start = l;
    const fx = x - cx, fy = y - cy;
    // (t: the top of the cell at this point above its floor, for the shapes that are not there all over)
    let t = 0;
    for (; l >= 0; l--) {
      const s0 = this.shape[l * lay + col];
      if (!s0) continue;
      if (s0 < Shape.Slope) break;
      t = this.topAt(l * lay + col, fx, fy);
      if (t >= 0) break;
    }
    if (l < 0) { this.hitMat = Mat.None; this.hitL = -1; this.hitShape = 0; this.hitI = -1; return 0; }
    let s = this.shape[l * lay + col];
    // started inside a full block: climb while there is more on top
    if (l === start) while ((s === Shape.Cube || s === Shape.Grate || s === Shape.Glass || (s >= Shape.Slope && t >= 1)) && l + 1 < this.lv && this.shape[(l + 1) * lay + col]) {
      const sn = this.shape[(l + 1) * lay + col];
      if (sn >= Shape.Slope) { const tn = this.topAt((l + 1) * lay + col, fx, fy); if (tn < 0) break; t = tn; }
      l++; s = sn;
    }
    this.hitMat = this.mat[l * lay + col]; this.hitL = l; this.hitShape = s; this.hitI = l * lay + col;
    if (s === Shape.Cube || s === Shape.Grate || s === Shape.Glass) return l + 1;
    if (s === Shape.Slab) return l + 0.5;
    if (s >= Shape.Slope) return l + t;
    return l + rampT(s, x - cx, y - cy);
  }

  /** True if the point is inside a solid block. */
  solidAt(x: number, y: number, z: number): boolean {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return true;
    const l = Math.floor(z);
    if (l < 0) return true;
    if (l >= this.lv) return false;
    const s = this.shape[(l * this.h + cy) * this.w + cx];
    if (!s) return false;
    if (s === Shape.Cube || s === Shape.Grate || s === Shape.Glass) return true;
    if (s === Shape.Slab) return z < l + 0.5;
    if (s >= Shape.Slope) return z < l + this.topAt((l * this.h + cy) * this.w + cx, x - cx, y - cy);
    return z < l + rampT(s, x - cx, y - cy);
  }

  /** Height of the underside of the first solid above a point, or Infinity if open sky. */
  ceiling(x: number, y: number, z: number): number {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return Infinity;
    for (let l = Math.max(0, Math.floor(z + 0.05) + 1); l < this.lv; l++) {
      const i = (l * this.h + cy) * this.w + cx, s = this.shape[i];
      if (s && (s < Shape.Slope || this.topAt(i, x - cx, y - cy) >= 0)) return l;
    }
    return Infinity;
  }

  // ---------------------------------------------------------------- edges
  setEdge(x: number, y: number, l: number, dir: number, type: number) {
    if (!this.inb(x, y) || l < 0 || l >= this.lv) return;
    const i = this.idx(x, y, l);
    if (type === Edge.None) { this.edgeMask[i] &= ~(1 << dir); if (!this.edgeMask[i]) this.edgeType[i] = 0; return; }
    this.edgeMask[i] |= 1 << dir;
    this.edgeType[i] = type;
  }
  /** Edge type on side `dir` of cell (x,y) at level l, looking at both cells that share the boundary. */
  edgeAt(x: number, y: number, l: number, dir: number): number {
    if (l < 0 || l >= this.lv) return 0;
    if (this.inb(x, y)) {
      const i = this.idx(x, y, l);
      if (this.edgeMask[i] & (1 << dir)) { this.hitEdge.x = x; this.hitEdge.y = y; this.hitEdge.l = l; this.hitEdge.d = dir; return this.edgeType[i]; }
    }
    const nx = x + DIRX[dir], ny = y + DIRY[dir], od = (dir + 2) & 3;
    if (this.inb(nx, ny)) {
      const i = this.idx(nx, ny, l);
      if (this.edgeMask[i] & (1 << od)) { this.hitEdge.x = nx; this.hitEdge.y = ny; this.hitEdge.l = l; this.hitEdge.d = od; return this.edgeType[i]; }
    }
    return 0;
  }

  edgeStops(type: number, base: number, z: number, mover: number): boolean {
    if (!type || type === Edge.Ladder) return false;
    if (mover === MOVER_SHOT) return type === Edge.Wall || type === Edge.Door;
    if (mover === MOVER_CAR) return z < base + EDGE_H[type];
    if (type === Edge.Door) return false;
    // characters clear a rail at the top of a jump, never a fence or wall
    return z < base + (type === Edge.Rail ? 0.25 : EDGE_H[type]);
  }

  /**
   * Edge type that stops a move from (x0,y0) to (x1,y1) at height z, or 0.
   * For shots z is the bullet height; for characters and cars it is the feet / wheels.
   * On a hit, hitEdge names the block that owns the edge.
   */
  edgeBlocks(x0: number, y0: number, x1: number, y1: number, z: number, mover: number): number {
    const ax = Math.floor(x0), ay = Math.floor(y0), bx = Math.floor(x1), by = Math.floor(y1);
    if (ax === bx && ay === by) return 0;
    const l = Math.floor(z + 0.05);
    if (ax !== bx) {
      const d = bx > ax ? 1 : 3;
      let t = this.edgeAt(ax, ay, l, d);
      if (this.edgeStops(t, l, z, mover)) return t;
      if (ay !== by) { t = this.edgeAt(ax, by, l, d); if (this.edgeStops(t, l, z, mover)) return t; }
    }
    if (ay !== by) {
      const d = by > ay ? 2 : 0;
      let t = this.edgeAt(ax, ay, l, d);
      if (this.edgeStops(t, l, z, mover)) return t;
      if (ax !== bx) { t = this.edgeAt(bx, ay, l, d); if (this.edgeStops(t, l, z, mover)) return t; }
    }
    return 0;
  }

  // ---------------------------------------------------------------- rays and queries
  /** Fraction (0..1) along the segment at which a solid or a shot-stopping edge is first hit; 1 if clear. */
  raycast(x0: number, y0: number, x1: number, y1: number, z: number): number {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return 1;
    const n = Math.ceil(len / 0.2);
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const qx = x0 + dx * t, qy = y0 + dy * t;
      if (this.solidAt(qx, qy, z) || this.edgeBlocks(px, py, qx, qy, z, MOVER_SHOT)) return (i - 1) / n;
      px = qx; py = qy;
    }
    return 1;
  }

  los(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    if (Math.abs(z0 - z1) > 0.9) return false;
    return this.raycast(x0, y0, x1, y1, Math.max(z0, z1) + 0.5) >= 1;
  }

  matAt(x: number, y: number, z: number): number {
    this.surface(x, y, z + 0.3);
    return this.hitMat;
  }

  /** First zone of a type containing the point, or null. */
  zoneAt(x: number, y: number, z: number, type: ZoneType): Zone | null {
    for (const zn of this.zones) {
      if (zn.type !== type) continue;
      if (x >= zn.x0 && x < zn.x1 + 1 && y >= zn.y0 && y < zn.y1 + 1 && z >= zn.l0 && z <= zn.l1 + 1) return zn;
    }
    return null;
  }
}
