// Block world: a W x H grid of columns, LV levels high. Each block is 1x1x1.
// Sim coordinates: x east, y south, z up. Street level surface is z = GROUND.

export const W = 128;
export const H = 128;
export const LV = 8;
export const GROUND = 2;

export enum Shape {
  Empty = 0,
  Cube = 1,
  // Full ramps: surface rises one whole level towards the named direction.
  RampN = 2, RampE = 3, RampS = 4, RampW = 5,
  // Half ramps: two blocks make one level (low half then high half).
  LoN = 6, LoE = 7, LoS = 8, LoW = 9,
  HiN = 10, HiE = 11, HiS = 12, HiW = 13,
}

export enum Mat {
  None = 0, Dirt, Road, Pavement, Grass, Water, Parking, Alley, Plaza,
  Wall, Stairs, Tree, Container, Wood, Ramp, Sand,
}

// Directions: 0 N (-y), 1 E (+x), 2 S (+y), 3 W (-x)
export const DIRX = [0, 1, 0, -1];
export const DIRY = [-1, 0, 1, 0];
export const DIRH = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

/** Height (0..1) of a ramp surface inside its block at local position fx,fy. */
export function rampT(shape: number, fx: number, fy: number): number {
  const d = (shape - 2) & 3;
  const t = d === 0 ? 1 - fy : d === 1 ? fx : d === 2 ? fy : 1 - fx;
  if (shape <= Shape.RampW) return t;
  if (shape <= Shape.LoW) return 0.5 * t;
  return 0.5 + 0.5 * t;
}

export function rampDir(shape: number): number {
  return (shape - 2) & 3;
}

export class World {
  shape = new Uint8Array(W * H * LV);
  mat = new Uint8Array(W * H * LV);
  tint = new Uint8Array(W * H * LV);
  /** Lane direction per ground cell (0..3) or -1. */
  laneDir = new Int8Array(W * H).fill(-1);
  /** Intersection id per ground cell or -1. */
  interId = new Int16Array(W * H).fill(-1);
  /** Building id per ground cell (0 = none). */
  bId = new Uint16Array(W * H);

  // Outputs of the last surface() call.
  hitMat = 0;
  hitL = 0;

  idx(x: number, y: number, l: number): number {
    return (l * H + y) * W + x;
  }
  i2(x: number, y: number): number {
    return y * W + x;
  }
  inb(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < W && y < H;
  }
  set(x: number, y: number, l: number, shape: number, mat: number, tint = 0) {
    if (!this.inb(x, y) || l < 0 || l >= LV) return;
    const i = this.idx(x, y, l);
    this.shape[i] = shape;
    this.mat[i] = mat;
    this.tint[i] = tint;
  }
  getShape(x: number, y: number, l: number): number {
    if (!this.inb(x, y) || l < 0 || l >= LV) return 0;
    return this.shape[this.idx(x, y, l)];
  }
  /** Highest non-empty level in a column, or -1. */
  topLevel(x: number, y: number): number {
    for (let l = LV - 1; l >= 0; l--) if (this.shape[this.idx(x, y, l)]) return l;
    return -1;
  }

  /**
   * Height of the first surface found scanning down from zTop at (x,y).
   * If the returned height is greater than zTop the position is inside solid
   * (a wall for the caller). Sets hitMat and hitL.
   */
  surface(x: number, y: number, zTop: number): number {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) {
      this.hitMat = Mat.Wall; this.hitL = LV - 1;
      return 99;
    }
    let l = Math.floor(zTop);
    if (l >= LV) l = LV - 1;
    for (; l >= 0; l--) {
      const i = (l * H + cy) * W + cx;
      const s = this.shape[i];
      if (!s) continue;
      this.hitMat = this.mat[i];
      this.hitL = l;
      if (s === Shape.Cube) return l + 1;
      return l + rampT(s, x - cx, y - cy);
    }
    this.hitMat = Mat.None; this.hitL = -1;
    return 0;
  }

  /** True if the point is inside a solid block. */
  solidAt(x: number, y: number, z: number): boolean {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return true;
    const l = Math.floor(z);
    if (l < 0) return true;
    if (l >= LV) return false;
    const s = this.shape[(l * H + cy) * W + cx];
    if (!s) return false;
    if (s === Shape.Cube) return true;
    return z < l + rampT(s, x - cx, y - cy);
  }

  /** Fraction (0..1) along the segment at which a solid is first hit; 1 if clear. */
  raycast(x0: number, y0: number, x1: number, y1: number, z: number): number {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return 1;
    const n = Math.ceil(len / 0.2);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (this.solidAt(x0 + dx * t, y0 + dy * t, z)) return (i - 1) / n;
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
}
