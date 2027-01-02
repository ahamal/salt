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
  /** A shape of a plan that nothing is drawn on yet: one flat colour, picked by the tint (PLAIN). */
  Plain,
}
/** The colours of a plain shape: each one's tint, and the colour itself. */
export const PLAIN = { house: [0, 0xb9a88f], brick: [1, 0xa8654c], white: [2, 0xe6e0d2], wood: [3, 0x7b5a3e], stone: [4, 0x9b9a94], roof: [5, 0x84452f], gold: [6, 0xe0b23c], grey: [7, 0x8d949c], green: [8, 0x5c8a4a], purple: [9, 0x8f3f86], glass: [10, 0x6fb3c4], lawn: [11, 0x6f8f52] } as const;

/** Tyre grip multiplier by surface. */
const GRIP: number[] = [];
GRIP[Mat.Road] = 1; GRIP[Mat.Pavement] = 1; GRIP[Mat.Parking] = 1; GRIP[Mat.Alley] = 0.95; GRIP[Mat.Plaza] = 1;
GRIP[Mat.Cobble] = 0.9; GRIP[Mat.Wood] = 0.9; GRIP[Mat.MetalDeck] = 0.8; GRIP[Mat.GrateMesh] = 0.8; GRIP[Mat.Gravel] = 0.7;
GRIP[Mat.Dirt] = 0.65; GRIP[Mat.Grass] = 0.6; GRIP[Mat.Ballast] = 0.6; GRIP[Mat.Sand] = 0.5;
GRIP[Mat.Brick] = 0.9; GRIP[Mat.Whitewash] = 0.75; GRIP[Mat.Gilt] = 0.8; GRIP[Mat.Timber] = 0.9; GRIP[Mat.Stone] = 0.85; GRIP[Mat.Pool] = 0.6; GRIP[Mat.Plain] = 0.9;
export function gripOf(mat: number): number {
  return GRIP[mat] ?? 1;
}

/**
 * Thin things that stand on the line between two cells. Posts are a row of bollards: people and shots
 * pass between them, no car does, and none can be broken. A low wall is waist high: it is vaulted like
 * a rail, stops a shot fired from its own level, and stops every car.
 */
export enum Edge { None = 0, Rail = 1, Fence = 2, IronFence = 3, Wall = 4, Ladder = 5, Door = 6, Posts = 7, Low = 8 }
/** Height of each edge type above the level it stands on. */
export const EDGE_H = [0, 0.5, 1, 1, 1, 1, 1, 1, 0.6];
/** Edges a person gets over at the top of a jump, or by rolling. */
export const vaulted = (t: number) => t === Edge.Rail || t === Edge.Low;
/** Who is moving across an edge. */
export const MOVER_CHAR = 0, MOVER_CAR = 1, MOVER_SHOT = 2;

export type ZoneType = 'district' | 'neighbourhood' | 'traffic' | 'pedestrian' | 'interior' | 'novehicle' | 'hazard' | 'mode' | 'police' | 'audio'
  /** A building or yard that is something (a hospital, a body shop): params.kind says what. See docs/archive/CITY_LIFE.md part 3. */
  | 'place'
  /** Something drawn that nothing collides with (a spire, prayer flags): params.kind says what. Kept out of reach: inside a solid, or above head height. */
  | 'deco';
export interface Zone {
  type: ZoneType; name: string;
  x0: number; y0: number; x1: number; y1: number; l0: number; l1: number;
  params?: Record<string, number | string>;
}

/** How a free-form solid's top is shaped. */
export const TOP_FLAT = 0, TOP_PLANE = 1, TOP_DOME = 2, TOP_TENT = 3;
/**
 * A free-form solid: a convex polygon in plan (any angles, corners in order going clockwise
 * as seen on the map, where y runs south), solid from z0 up to its top. The top is flat at
 * z1; or a tilted plane (z1 at the point (cx, cy), rising a per block east and b per block
 * south); or a dome (a spheroid of radius r and height h over (cx, cy), standing on z1); or a
 * tent (rising from z1 at the walls to z1 + h at the point (cx, cy)). See docs/archive/FREEFORM.md.
 */
export interface Solid {
  px: number[]; py: number[];
  z0: number; z1: number; top: number;
  a: number; b: number; cx: number; cy: number; r: number; h: number;
  mat: number; tint: number;
  /** Solids of one building share a group number (0: none). */
  group: number;
  /** Nobody is routed over its top (a roof with no way off but to jump). */
  roof?: boolean;
  /** Drawn by something that knows more about it (render/houses.ts), and so not as a plain block. */
  skinned?: boolean;
  /** Worked out by World.indexSolids: highest point, bounding box, and for each side whether it backs on to another solid from the ground up past the height of a vehicle (so nothing driving along ever meets it). */
  zmax?: number; x0?: number; y0?: number; x1?: number; y1?: number; shared?: boolean[];
  /** For a tent: how far the middle point is from each side. */
  ed?: number[];
}
/** Is (x, y) inside the solid's plan? */
export function inSolid(s: Solid, x: number, y: number): boolean {
  if (x < s.x0! || x > s.x1! || y < s.y0! || y > s.y1!) return false;
  const px = s.px, py = s.py, n = px.length;
  for (let i = 0, j = n - 1; i < n; j = i++) if ((px[i] - px[j]) * (y - py[j]) - (py[i] - py[j]) * (x - px[j]) < 0) return false;
  return true;
}
/** Height of the solid's top at (x, y), which should be inside its plan. */
export function solidTop(s: Solid, x: number, y: number): number {
  if (s.top === TOP_FLAT) return s.z1;
  // (a plane rises no higher than h above z1, if h is given: a flight of steps stops at the floor it leads to)
  if (s.top === TOP_PLANE) { const z = Math.max(s.z0, s.z1 + s.a * (x - s.cx) + s.b * (y - s.cy)); return s.h > 0 && z > s.z1 + s.h ? s.z1 + s.h : z; }
  if (s.top === TOP_DOME) { const d = Math.hypot(x - s.cx, y - s.cy) / s.r; return d >= 1 ? s.z1 : s.z1 + s.h * Math.sqrt(1 - d * d); }
  // a tent: each side's share of the way to the middle point, and the least of them is where we are
  const px = s.px, py = s.py, n = px.length, ed = s.ed!;
  let t = 1;
  for (let i = 0, j = n - 1; i < n; j = i++) { const ex = px[i] - px[j], ey = py[i] - py[j], d = (ex * (y - py[j]) - ey * (x - px[j])) / Math.hypot(ex, ey) / ed[i]; if (d < t) t = d; }
  return s.z1 + s.h * Math.max(0, t);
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
  /** Free-form solids (see Solid), and for each ground cell which of them touch it: sAt[cell] is where its list starts in sList, sN[cell] how many. Null on a map with none. */
  solids: Solid[] = [];
  sAt: Int32Array | null = null; sN: Uint8Array | null = null; sList: Uint32Array | null = null;
  /** The solid the last surface() answer came from, or null if it came from the grid. */
  hitSolid: Solid | null = null;

  /** Add a free-form solid. Call indexSolids() when all are in. */
  addSolid(s: Partial<Solid> & { px: number[]; py: number[]; z0: number; z1: number; mat: number }): Solid {
    const o: Solid = { top: TOP_FLAT, a: 0, b: 0, cx: 0, cy: 0, r: 0, h: 0, tint: 0, group: 0, ...s };
    // (everything to 1/64 of a block, as the map file keeps it, so a built map and a loaded one are the same solids)
    const r64 = (v: number) => Math.round(v * 64) / 64;
    o.px = o.px.map(r64); o.py = o.py.map(r64); o.z0 = r64(o.z0); o.z1 = r64(o.z1); o.a = Math.round(o.a * 4096) / 4096; o.b = Math.round(o.b * 4096) / 4096; o.cx = r64(o.cx); o.cy = r64(o.cy); o.r = r64(o.r); o.h = r64(o.h);
    // corners must run clockwise on the map: turn them round if they were given the other way
    let area = 0; const n = o.px.length;
    for (let i = 0, j = n - 1; i < n; j = i++) area += o.px[j] * o.py[i] - o.px[i] * o.py[j];
    if (area < 0) { o.px = o.px.slice().reverse(); o.py = o.py.slice().reverse(); }
    this.solids.push(o);
    return o;
  }
  /** Work out each solid's box, top and shared sides, and which cells each touches. */
  indexSolids() {
    const S = this.solids;
    if (!S.length) { this.sAt = this.sN = null; this.sList = null; return; }
    const cells: number[][] = [];
    for (let k = 0; k < S.length; k++) {
      const s = S[k], n = s.px.length;
      s.x0 = Math.min(...s.px); s.x1 = Math.max(...s.px); s.y0 = Math.min(...s.py); s.y1 = Math.max(...s.py);
      if (s.top === TOP_TENT) { s.ed = []; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = s.px[i] - s.px[j], ey = s.py[i] - s.py[j]; s.ed[i] = Math.max(1e-6, (ex * (s.cy - s.py[j]) - ey * (s.cx - s.px[j])) / Math.hypot(ex, ey)); } }
      s.zmax = s.top === TOP_FLAT ? s.z1 : s.top === TOP_DOME || s.top === TOP_TENT ? s.z1 + s.h : Math.max(...s.px.map((x, i) => solidTop(s, x, s.py[i])));
      for (let y = Math.max(0, Math.floor(s.y0)); y <= Math.min(this.h - 1, Math.floor(s.y1)); y++)
        for (let x = Math.max(0, Math.floor(s.x0)); x <= Math.min(this.w - 1, Math.floor(s.x1)); x++) (cells[y * this.w + x] ??= []).push(k);
    }
    this.sAt = new Int32Array(this.w * this.h); this.sN = new Uint8Array(this.w * this.h);
    const list: number[] = [];
    for (let c = 0; c < this.w * this.h; c++) { const a = cells[c]; if (!a) continue; if (a.length > 255) throw new Error(`${a.length} solids in the one block at ${c % this.w}, ${Math.floor(c / this.w)}: it holds 255`); this.sAt[c] = list.length; this.sN[c] = Math.min(255, a.length); for (let q = 0; q < a.length && q < 255; q++) list.push(a[q]); }
    this.sList = Uint32Array.from(list);
    // a side is shared where, just outside its middle, another solid stands from the same footing to above a vehicle's height
    for (const s of S) {
      const n = s.px.length; s.shared = [];
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ex = s.px[i] - s.px[j], ey = s.py[i] - s.py[j], L = Math.hypot(ex, ey) || 1;
        const mx = (s.px[i] + s.px[j]) / 2 + (ey / L) * 0.03, my = (s.py[i] + s.py[j]) / 2 - (ex / L) * 0.03;
        let sh = false;
        const c = Math.floor(my) * this.w + Math.floor(mx);
        if (mx >= 0 && my >= 0 && mx < this.w && my < this.h) for (let q = 0; q < this.sN[c] && !sh; q++) { const o = S[this.sList[this.sAt[c] + q]]; if (o !== s && o.z0 <= s.z0 + 0.01 && inSolid(o, mx, my) && solidTop(o, mx, my) >= Math.min(s.z1, s.z0 + 1.5) - 0.01) sh = true; }
        s.shared[i] = sh;
      }
    }
  }
  /**
   * The highest free-form solid top at (x, y) that a probe coming down from zTop meets, if it
   * is above `best` (the grid's own answer). A solid whose underside is above the probe is
   * overhead, not underfoot. Sets hitMat, hitL and hitSolid when a solid wins.
   */
  private solidSurface(x: number, y: number, zTop: number, best: number): number {
    const c = Math.floor(y) * this.w + Math.floor(x), n = this.sN![c], at = this.sAt![c];
    for (let q = 0; q < n; q++) {
      const s = this.solids[this.sList![at + q]];
      if (s.z0 > zTop || s.zmax! <= best || !inSolid(s, x, y)) continue;
      const t = solidTop(s, x, y);
      if (t > best) { best = t; this.hitMat = s.mat; this.hitL = Math.floor(t - 1e-6); this.hitI = -1; this.hitSolid = s; }
    }
    return best;
  }
  /** Is the ground the last surface() or gradAt() found sloping ground (a slope cell, or a solid whose top is not flat)? */
  hitSloped(): boolean { return this.hitSolid ? this.hitSolid.top !== TOP_FLAT : this.hitI >= 0 && this.shape[this.hitI] === Shape.Slope; }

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
    const o = this.hitSolid;
    if (o) {
      if (o.top === TOP_PLANE) { out.gx = o.a; out.gy = o.b; }
      else if (o.top === TOP_DOME) { const dx = x - o.cx, dy = y - o.cy, d = Math.hypot(dx, dy), u = d / o.r; if (d > 1e-6 && u < 1) { const k = (-o.h * u) / (o.r * Math.sqrt(Math.max(1e-4, 1 - u * u))) / d; out.gx = dx * k; out.gy = dy * k; } }
      else if (o.top === TOP_TENT) {
        // the side we are nearest to (as a share of the way to the middle) is the face we are on
        const px = o.px, py = o.py, n = px.length; let t = 9, bi = 0, bj = 0;
        for (let i2 = 0, j = n - 1; i2 < n; j = i2++) { const ex = px[i2] - px[j], ey = py[i2] - py[j], d = (ex * (y - py[j]) - ey * (x - px[j])) / Math.hypot(ex, ey) / o.ed![i2]; if (d < t) { t = d; bi = i2; bj = j; } }
        const ex = px[bi] - px[bj], ey = py[bi] - py[bj], L = Math.hypot(ex, ey), k = o.h / o.ed![bi];
        out.gx = (-ey / L) * k; out.gy = (ex / L) * k;
      }
      return Math.hypot(out.gx, out.gy);
    }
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
    if (this.sN === null) return this.gridSurface(x, y, zTop);
    this.hitSolid = null;
    const g = this.gridSurface(x, y, zTop);
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.sN[Math.floor(y) * this.w + Math.floor(x)] ? this.solidSurface(x, y, zTop, g) : g;
  }
  /** surface(), looking at the blocks only. */
  gridSurface(x: number, y: number, zTop: number): number {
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
    if (this.sN !== null) { const c = cy * this.w + cx, n = this.sN[c]; for (let q = 0; q < n; q++) { const o = this.solids[this.sList![this.sAt![c] + q]]; if (z >= o.z0 && z < o.zmax! && inSolid(o, x, y) && z < solidTop(o, x, y)) return true; } }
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
    let low = Infinity;
    if (this.sN !== null) { const c = cy * this.w + cx, n = this.sN[c]; for (let q = 0; q < n; q++) { const o = this.solids[this.sList![this.sAt![c] + q]]; if (o.z0 > z + 0.05 && o.z0 < low && inSolid(o, x, y)) low = o.z0; } }
    for (let l = Math.max(0, Math.floor(z + 0.05) + 1); l < this.lv && l < low; l++) {
      const i = (l * this.h + cy) * this.w + cx, s = this.shape[i];
      if (s && (s < Shape.Slope || this.topAt(i, x - cx, y - cy) >= 0)) return l;
    }
    return low;
  }

  // ---------------------------------------------------------------- edges
  /** Goes up whenever a rail or a pane is broken or put back, so that what was worked out from the map before (nav.ts) can be let go. */
  edits = 0;
  setEdge(x: number, y: number, l: number, dir: number, type: number) {
    if (!this.inb(x, y) || l < 0 || l >= this.lv) return;
    this.edits++;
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
    if (type === Edge.Posts) return mover === MOVER_CAR && z < base + 1;
    if (mover === MOVER_SHOT) return type === Edge.Wall || type === Edge.Door || (type === Edge.Low && z < base + EDGE_H[Edge.Low]);
    if (mover === MOVER_CAR) return z < base + EDGE_H[type];
    if (type === Edge.Door) return false;
    // characters clear a rail at the top of a jump, never a fence or wall
    return z < base + (vaulted(type) ? 0.25 : EDGE_H[type]);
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
