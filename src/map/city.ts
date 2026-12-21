// City-building library for map recipes: terrain, parcels, building stamps,
// vertical links and automatic sockets. Roads come from RoadNet (roads.ts).
//
// A recipe lays out coast, roads and landmarks by hand, then asks for the
// parcels of free land between them and fills each from a district rule.
import { World, Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { Nav, P3 } from '../sim/nav';
import { Rng } from '../sim/rng';
import { RoadNet } from './roads';
import type { GameMap, ParkSpot, Spot } from '../sim/gamemap';
import { PropT } from '../sim/data/props';
import { PropPlace } from '../sim/defs';

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export const USE = { Free: 0, Road: 1, Water: 2, Built: 3, Walk: 4 };
const rw = (r: Rect) => r.x1 - r.x0 + 1, rh = (r: Rect) => r.y1 - r.y0 + 1;
export const inset = (r: Rect, m: number): Rect => ({ x0: r.x0 + m, y0: r.y0 + m, x1: r.x1 - m, y1: r.y1 - m });

function spread<T extends P3>(cands: T[], n: number, rng: Rng, avoid: P3[] = []): T[] {
  const out: T[] = [];
  if (!cands.length || n <= 0) return out;
  const md = new Float32Array(cands.length).fill(1e9);
  const upd = (p: P3) => {
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const d = Math.hypot(c.x - p.x, c.y - p.y) + Math.abs(c.z - p.z) * 2;
      if (d < md[i]) md[i] = d;
    }
  };
  for (const a of avoid) upd(a);
  if (!avoid.length) { const f = cands[rng.int(0, cands.length - 1)]; out.push(f); upd(f); }
  while (out.length < n) {
    let bi = -1, bd = 2.5;
    for (let i = 0; i < cands.length; i++) if (md[i] > bd) { bd = md[i]; bi = i; }
    if (bi < 0) break;
    out.push(cands[bi]);
    upd(cands[bi]);
  }
  return out;
}

export interface SocketCounts { spawns: number; street: number; roof: number; high: number; car: number }

export class City {
  w: World;
  net: RoadNet;
  rng: Rng;
  G: number;
  /** What each ground cell is used for (USE.*). */
  use: Uint8Array;
  /** Surface height of the land in each cell. */
  base: Uint8Array;
  parking: ParkSpot[] = [];
  private nextB = 1;
  /** Buildings that should get an outside ladder if a wall meets open ground. */
  private wantLadder = new Set<number>();
  /** Columns that must never get roof steps on or up to them (billboard posts). */
  noSteps = new Set<number>();
  /** Roofs that are public places: they get parapet rails on their street sides. */
  private roofId = new Set<number>();

  constructor(public W: number, public H: number, LV: number, seed: number, G = 3) {
    this.w = new World(W, H, LV, G);
    this.G = G;
    this.net = new RoadNet(this.w);
    this.rng = new Rng(seed);
    this.use = new Uint8Array(W * H).fill(USE.Water);
    this.base = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { this.w.set(x, y, 0, Shape.Cube, Mat.Dirt); this.w.set(x, y, 1, Shape.Slab, Mat.Water); }
  }

  i2(x: number, y: number) { return y * this.W + x; }
  each(r: Rect, f: (x: number, y: number) => void) {
    for (let y = Math.max(0, r.y0); y <= Math.min(this.H - 1, r.y1); y++) for (let x = Math.max(0, r.x0); x <= Math.min(this.W - 1, r.x1); x++) f(x, y);
  }
  clearAbove(x: number, y: number, from: number) {
    for (let l = from; l < this.w.lv; l++) { const i = this.w.idx(x, y, l); this.w.shape[i] = 0; this.w.mat[i] = 0; this.w.edgeMask[i] = 0; this.w.edgeType[i] = 0; }
  }
  newId(): number { return this.nextB++; }
  /** This building wants an outside ladder; its flat roof is a public place (it gets parapet rails). */
  needLadder(id: number) { this.wantLadder.add(id); }
  publicRoof(id: number) { this.roofId.add(id); }

  // ---------------------------------------------------------------- terrain
  /** Solid ground with its surface at height z. */
  land(r: Rect, z = this.G, mat: number = Mat.Pavement) {
    this.each(r, (x, y) => {
      for (let l = 0; l < z - 1; l++) this.w.set(x, y, l, Shape.Cube, Mat.Dirt);
      this.w.set(x, y, z - 1, Shape.Cube, mat);
      this.clearAbove(x, y, z);
      this.use[this.i2(x, y)] = USE.Free;
      this.base[this.i2(x, y)] = z;
    });
  }
  water(r: Rect) {
    this.each(r, (x, y) => {
      this.w.set(x, y, 0, Shape.Cube, Mat.Dirt);
      this.w.set(x, y, 1, Shape.Slab, Mat.Water);
      this.clearAbove(x, y, 2);
      this.use[this.i2(x, y)] = USE.Water;
      this.base[this.i2(x, y)] = 0;
    });
  }
  /** Change the surface material of flat ground without changing its use. */
  paint(r: Rect, mat: number) {
    // never over a carriageway: a park or plaza laid across a street leaves the road showing
    this.each(r, (x, y) => { const z = this.base[this.i2(x, y)]; if (z > 0 && this.use[this.i2(x, y)] !== USE.Road) this.w.set(x, y, z - 1, Shape.Cube, mat); });
  }
  /** Walkable ground that parcels will not build on (paths, towpaths, promenades). */
  walk(r: Rect, mat: number = Mat.Pavement, z?: number) {
    if (z !== undefined) this.land(r, z, mat); else this.paint(r, mat);
    this.each(r, (x, y) => { if (this.use[this.i2(x, y)] !== USE.Road) this.use[this.i2(x, y)] = USE.Walk; });
  }
  reserve(r: Rect) {
    this.each(r, (x, y) => { if (this.use[this.i2(x, y)] === USE.Free) this.use[this.i2(x, y)] = USE.Built; });
  }
  /** One flight of steps rising a level towards dir, standing on ground at height z. */
  stair(x: number, y: number, dir: number, z: number) {
    for (let l = 0; l < z; l++) if (!this.w.getShape(x, y, l)) this.w.set(x, y, l, Shape.Cube, Mat.Dirt);
    this.w.set(x, y, z, Shape.StairN + dir, Mat.Stairs);
    this.clearAbove(x, y, z + 1);
    this.use[this.i2(x, y)] = USE.Built;
  }
  tree(x: number, y: number) {
    const z = this.base[this.i2(x, y)];
    if (z <= 0 || this.w.getShape(x, y, z)) return;
    // solid only where the trunk is: an eight-sided post in the middle of the cell, tall enough that nobody lands on it
    const px: number[] = [], py: number[] = [], R = 0.14;
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; px.push(x + 0.5 + Math.cos(a) * R); py.push(y + 0.5 + Math.sin(a) * R); }
    this.w.addSolid({ px, py, z0: z, z1: z + 2, mat: Mat.Tree });
  }

  /** After all roads are drawn: mark them, and lay pavements along them. */
  afterRoads(pave = 1) {
    const road = this.net.footprint();
    for (const i of road) this.use[i] = USE.Road;
    for (const i of road) {
      const x = i % this.W, y = Math.floor(i / this.W);
      for (let dy = -pave; dy <= pave; dy++)
        for (let dx = -pave; dx <= pave; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) continue;
          const j = this.i2(nx, ny);
          if (this.use[j] !== USE.Free) continue;
          this.use[j] = USE.Walk;
          this.w.set(nx, ny, this.base[j] - 1, Shape.Cube, Mat.Pavement);
        }
    }
  }

  /** Rectangles of free land at one height, in a stable order. */
  parcels(minSize = 3): Rect[] {
    const taken = new Uint8Array(this.W * this.H);
    const out: Rect[] = [];
    for (let y = 0; y < this.H; y++)
      for (let x = 0; x < this.W; x++) {
        const i = this.i2(x, y);
        if (this.use[i] !== USE.Free || taken[i]) continue;
        const b = this.base[i];
        let x1 = x;
        while (x1 + 1 < this.W && this.use[this.i2(x1 + 1, y)] === USE.Free && !taken[this.i2(x1 + 1, y)] && this.base[this.i2(x1 + 1, y)] === b) x1++;
        let y1 = y;
        for (;;) {
          if (y1 + 1 >= this.H) break;
          let ok = true;
          for (let xx = x; xx <= x1; xx++) { const j = this.i2(xx, y1 + 1); if (this.use[j] !== USE.Free || taken[j] || this.base[j] !== b) { ok = false; break; } }
          if (!ok) break;
          y1++;
        }
        for (let yy = y; yy <= y1; yy++) for (let xx = x; xx <= x1; xx++) taken[this.i2(xx, yy)] = 1;
        if (x1 - x + 1 >= minSize && y1 - y + 1 >= minSize) out.push({ x0: x, y0: y, x1, y1 });
        else this.each({ x0: x, y0: y, x1, y1 }, (xx, yy) => { this.use[this.i2(xx, yy)] = USE.Walk; });
      }
    return out;
  }

  /** Cut a parcel into lots, optionally leaving alleys between them, and call fill for each. */
  lots(r: Rect, o: { min: number; max: number; alley: number; alleyMat?: number }, fill: (lot: Rect) => void) {
    const bw = rw(r), bh = rh(r);
    if ((bw <= o.max && bh <= o.max) || Math.max(bw, bh) < o.min * 2) { fill(r); return; }
    const vert = bw > bh || (bw === bh && this.rng.chance(0.5));
    const len = vert ? bw : bh;
    const gap = len >= o.min * 2 + 2 && this.rng.chance(o.alley) ? 2 : 0;
    const cut = this.rng.int(o.min, len - o.min - gap);
    const a: Rect = vert ? { x0: r.x0, y0: r.y0, x1: r.x0 + cut - 1, y1: r.y1 } : { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y0 + cut - 1 };
    const g: Rect = vert ? { x0: r.x0 + cut, y0: r.y0, x1: r.x0 + cut + gap - 1, y1: r.y1 } : { x0: r.x0, y0: r.y0 + cut, x1: r.x1, y1: r.y0 + cut + gap - 1 };
    const b: Rect = vert ? { x0: r.x0 + cut + gap, y0: r.y0, x1: r.x1, y1: r.y1 } : { x0: r.x0, y0: r.y0 + cut + gap, x1: r.x1, y1: r.y1 };
    if (gap) this.walk(g, o.alleyMat ?? Mat.Alley);
    this.lots(a, o, fill);
    this.lots(b, o, fill);
  }

  // ---------------------------------------------------------------- stamps
  private zOf(r: Rect) { return this.base[this.i2(r.x0, r.y0)]; }
  private solid(r: Rect, z: number, storeys: number, mat: number, tint: number, id: number) {
    this.each(r, (x, y) => {
      for (let l = z; l < z + storeys && l < this.w.lv; l++) this.w.set(x, y, l, Shape.Cube, mat, tint);
      this.w.bId[this.i2(x, y)] = id;
      this.use[this.i2(x, y)] = USE.Built;
    });
  }

  /**
   * A plain building. Low ones may get an outside staircase built into a strip of
   * the lot; taller ones are marked for a ladder. Returns the building id.
   */
  building(r: Rect, storeys: number, tint: number, o: { access?: 'auto' | 'none'; yard?: number; roof?: boolean } = {}): number {
    const z = this.zOf(r);
    const fp: Rect = { ...r };
    const id = this.newId();
    const bw = rw(r), bh = rh(r);
    let stair: { x: number; y: number; dir: number } | null = null;
    const access = o.access ?? 'auto';
    if (access === 'auto' && storeys <= 3 && this.rng.chance(0.55)) {
      const opts: number[] = [];
      if (bw >= storeys + 2 && bh >= 4) opts.push(0, 2);
      if (bh >= storeys + 2 && bw >= 4) opts.push(1, 3);
      if (opts.length) {
        const side = this.rng.pick(opts);
        const yard = o.yard ?? Mat.Alley;
        if (side === 0) { fp.y0++; stair = { x: r.x0 + this.rng.int(0, bw - storeys - 1), y: r.y0, dir: 1 }; this.walk({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y0 }, yard); }
        else if (side === 2) { fp.y1--; stair = { x: r.x1 - this.rng.int(0, bw - storeys - 1), y: r.y1, dir: 3 }; this.walk({ x0: r.x0, y0: r.y1, x1: r.x1, y1: r.y1 }, yard); }
        else if (side === 3) { fp.x0++; stair = { x: r.x0, y: r.y0 + this.rng.int(0, bh - storeys - 1), dir: 2 }; this.walk({ x0: r.x0, y0: r.y0, x1: r.x0, y1: r.y1 }, yard); }
        else { fp.x1--; stair = { x: r.x1, y: r.y1 - this.rng.int(0, bh - storeys - 1), dir: 0 }; this.walk({ x0: r.x1, y0: r.y0, x1: r.x1, y1: r.y1 }, yard); }
      }
    }
    this.solid(fp, z, storeys, Mat.Wall, tint, id);
    if (stair) {
      // a straight flight along the wall, then a landing level with the roof
      for (let i = 0; i <= storeys; i++) {
        const cx = stair.x + DIRX[stair.dir] * i, cy = stair.y + DIRY[stair.dir] * i;
        const top = z + Math.min(i, storeys);
        for (let l = z; l < top; l++) this.w.set(cx, cy, l, Shape.Cube, Mat.Stairs);
        if (i < storeys) this.w.set(cx, cy, top, Shape.StairN + stair.dir, Mat.Stairs);
        this.use[this.i2(cx, cy)] = USE.Built;
      }
    } else if (access === 'auto' && storeys <= 4) this.wantLadder.add(id);
    if (o.roof !== false && storeys <= 4) this.roofId.add(id);
    return id;
  }

  /** A wide low podium with a tall tower set back on top of it. */
  tower(r: Rect, podium: number, total: number, tint: number): number {
    const z = this.zOf(r);
    const id = this.newId();
    this.solid(r, z, podium, Mat.Wall, tint, id);
    this.wantLadder.add(id);
    this.roofId.add(id);
    const m = Math.max(2, Math.floor(Math.min(rw(r), rh(r)) / 4));
    const t = inset(r, m);
    if (rw(t) >= 3 && rh(t) >= 3) {
      const id2 = this.newId();
      this.each(t, (x, y) => { for (let l = z + podium; l < z + total && l < this.w.lv; l++) this.w.set(x, y, l, Shape.Cube, Mat.Wall, tint); this.w.bId[this.i2(x, y)] = id2; });
    }
    return id;
  }

  /** A hollow shed you can walk and drive through: walls, a roof one level up, wide doors at both ends. */
  warehouse(r: Rect, tint: number, name = 'Warehouse'): number {
    const z = this.zOf(r);
    const id = this.newId();
    const long = rw(r) >= rh(r);
    this.each(r, (x, y) => {
      const edge = x === r.x0 || x === r.x1 || y === r.y0 || y === r.y1;
      const mid = long ? Math.abs(y - (r.y0 + r.y1) / 2) <= 1.5 : Math.abs(x - (r.x0 + r.x1) / 2) <= 1.5;
      const door = edge && mid && (long ? x === r.x0 || x === r.x1 : y === r.y0 || y === r.y1);
      this.w.set(x, y, z - 1, Shape.Cube, Mat.Parking);
      if (edge && !door) this.w.set(x, y, z, Shape.Cube, Mat.Wall, tint);
      this.w.set(x, y, z + 1, Shape.Cube, Mat.Wall, tint);
      this.w.bId[this.i2(x, y)] = id;
      this.use[this.i2(x, y)] = USE.Built;
    });
    this.wantLadder.add(id);
    this.w.zones.push({ type: 'interior', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: z, l1: z + 1, params: { radius: Math.max(7, Math.max(rw(r), rh(r)) / 2 + 2) } });
    return id;
  }

  /** A row of low sheds or garages with gaps between them. */
  sheds(r: Rect, tint: number) {
    const z = this.zOf(r);
    this.walk(r, Mat.Alley);
    const long = rw(r) >= rh(r);
    const n = long ? rw(r) : rh(r);
    for (let i = 0; i + 2 < n; i += 4) {
      const s: Rect = long ? { x0: r.x0 + i, y0: r.y0, x1: r.x0 + i + 2, y1: Math.min(r.y1, r.y0 + 2) } : { x0: r.x0, y0: r.y0 + i, x1: Math.min(r.x1, r.x0 + 2), y1: r.y0 + i + 2 };
      const id = this.newId();
      this.solid(s, z, 1, Mat.Wall, tint, id);
      this.roofId.add(id);
    }
  }

  /** Shipping containers one to three high in rows, with clear lanes between. */
  containers(r: Rect, ground: number = Mat.Wood) {
    const z = this.zOf(r);
    this.walk(r, ground);
    for (let cy = r.y0 + 1; cy <= r.y1 - 1; cy += 3)
      for (let cx = r.x0 + 1; cx + 2 <= r.x1 - 1; cx += 5) {
        if (!this.rng.chance(0.72)) continue;
        const hgt = this.rng.chance(0.25) ? 3 : this.rng.chance(0.45) ? 2 : 1;
        const tint = this.rng.int(1, 5);
        const id = this.newId();
        for (let x = cx; x < cx + 3; x++) { for (let l = z; l < z + hgt; l++) this.w.set(x, cy, l, Shape.Cube, Mat.Container, tint); this.w.bId[this.i2(x, cy)] = id; this.use[this.i2(x, cy)] = USE.Built; }
        this.roofId.delete(id);
        if (hgt === 1 && cx - 1 >= r.x0 && this.rng.chance(0.6)) { this.w.set(cx - 1, cy, z, Shape.StairE, Mat.Stairs); this.use[this.i2(cx - 1, cy)] = USE.Built; }
      }
  }

  /** A house in a fenced garden with a shed. */
  house(r: Rect, tint: number) {
    const z = this.zOf(r);
    this.walk(r, Mat.Grass);
    const h = inset(r, rw(r) >= 7 && rh(r) >= 7 ? 2 : 1);
    if (rw(h) >= 3 && rh(h) >= 3) {
      const id = this.newId();
      this.solid(h, z, this.rng.chance(0.4) ? 2 : 1, Mat.Wall, tint, id);
      this.wantLadder.add(id);
    }
    // wooden fence round the lot with a gate in the middle of each side
    const gx = Math.floor((r.x0 + r.x1) / 2), gy = Math.floor((r.y0 + r.y1) / 2);
    for (let x = r.x0; x <= r.x1; x++) if (Math.abs(x - gx) > 0) { this.w.setEdge(x, r.y0, z, 0, Edge.Fence); this.w.setEdge(x, r.y1, z, 2, Edge.Fence); }
    for (let y = r.y0; y <= r.y1; y++) if (Math.abs(y - gy) > 0) { this.w.setEdge(r.x0, y, z, 3, Edge.Fence); this.w.setEdge(r.x1, y, z, 1, Edge.Fence); }
    if (this.rng.chance(0.5)) this.tree(r.x0, r.y1);
  }

  carpark(r: Rect, fill = 0.5) {
    const z = this.zOf(r);
    this.walk(r, Mat.Parking);
    for (let y = r.y0 + 1; y <= r.y1 - 1; y += 4)
      for (let x = r.x0 + 1; x <= r.x1 - 1; x += 2)
        if (this.rng.chance(fill)) this.parking.push({ x: x + 0.5, y: y + 0.5, z, h: this.rng.chance(0.5) ? Math.PI / 2 : -Math.PI / 2 });
  }

  /** A raised parking deck with a car ramp, and a second smaller tier if there is room. */
  deckPark(r: Rect) {
    const z = this.zOf(r);
    if (rw(r) < 14 || rh(r) < 8) { this.carpark(r); return; }
    this.walk(r, Mat.Parking);
    const id = this.newId();
    const my = Math.floor((r.y0 + r.y1) / 2);
    const d1: Rect = { x0: r.x0 + 4, y0: r.y0, x1: r.x1, y1: r.y1 };
    this.solid(d1, z, 1, Mat.Parking, 0, id);
    for (const y of [my, my + 1]) { this.w.set(r.x0 + 2, y, z, Shape.LoE, Mat.Ramp); this.w.set(r.x0 + 3, y, z, Shape.HiE, Mat.Ramp); this.use[this.i2(r.x0 + 2, y)] = USE.Built; this.use[this.i2(r.x0 + 3, y)] = USE.Built; }
    if (rw(d1) >= 12) {
      const d2: Rect = { x0: d1.x0 + 7, y0: r.y0, x1: r.x1, y1: r.y1 };
      this.each(d2, (x, y) => this.w.set(x, y, z + 1, Shape.Cube, Mat.Parking));
      for (const y of [my, my + 1]) { this.w.set(d2.x0 - 2, y, z + 1, Shape.LoE, Mat.Ramp); this.w.set(d2.x0 - 1, y, z + 1, Shape.HiE, Mat.Ramp); }
      for (let x = d2.x0 + 1; x < r.x1; x += 2) this.parking.push({ x: x + 0.5, y: r.y0 + 1, z: z + 2, h: Math.PI / 2 });
    }
    for (let x = d1.x0 + 1; x < d1.x0 + 5 && x < r.x1; x += 2) { this.parking.push({ x: x + 0.5, y: r.y0 + 1, z: z + 1, h: Math.PI / 2 }); this.parking.push({ x: x + 0.5, y: r.y1, z: z + 1, h: -Math.PI / 2 }); }
  }

  park(r: Rect, trees = 0.07) {
    this.walk(r, Mat.Grass);
    this.each(inset(r, 1), (x, y) => { if (this.rng.chance(trees)) this.tree(x, y); });
  }
  plaza(r: Rect, mat: number = Mat.Plaza) {
    this.walk(r, mat);
  }
  /** Open square with market stalls: low coloured boxes to fight around and climb on. */
  market(r: Rect) {
    const z = this.zOf(r);
    this.walk(r, Mat.Cobble);
    for (let y = r.y0 + 1; y <= r.y1 - 1; y += 3)
      for (let x = r.x0 + 1; x + 1 <= r.x1 - 1; x += 4)
        if (this.rng.chance(0.7)) {
          const id = this.newId();
          const tint = this.rng.int(1, 5);
          for (let xx = x; xx <= x + 1; xx++) { this.w.set(xx, y, z, Shape.Slab, Mat.Container, tint); this.w.bId[this.i2(xx, y)] = id; this.use[this.i2(xx, y)] = USE.Built; }
        }
  }
  /** A two-block car ramp rising one level towards dir (a stunt launch). */
  kicker(x: number, y: number, dir: number, width = 2) {
    const z = this.base[this.i2(x, y)];
    const px = dir === 0 || dir === 2 ? 1 : 0, py = px ? 0 : 1;
    for (let a = 0; a < width; a++) {
      const lx = x + px * a, ly = y + py * a;
      const hx = lx + DIRX[dir], hy = ly + DIRY[dir];
      this.w.set(lx, ly, z, Shape.LoN + dir, Mat.Ramp); this.use[this.i2(lx, ly)] = USE.Built;
      this.w.set(hx, hy, z, Shape.HiN + dir, Mat.Ramp); this.use[this.i2(hx, hy)] = USE.Built;
    }
  }
  /** A ladder up the face of the column next to (x,y) in direction dir, from the ground to its top. */
  ladder(x: number, y: number, dir: number) {
    const nx = x + DIRX[dir], ny = y + DIRY[dir];
    const z = this.base[this.i2(x, y)];
    const top = this.w.topLevel(nx, ny);
    for (let l = z; l <= top; l++) this.w.setEdge(x, y, l, dir, Edge.Ladder);
  }

  /** Parked cars along the kerb of ordinary streets: the pavement cell becomes a parking bay. */
  kerbParking(chance: number) {
    const w = this.w, DIRH = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
    const cells = this.net.laneCells().filter(c => c.prio <= 1 && c.z === this.G).sort((a, b) => a.y - b.y || a.x - b.x);
    const lane = new Set(cells.map(c => this.i2(c.x, c.y)));
    for (const c of cells) {
      if (!this.rng.chance(chance)) continue;
      const dx = DIRX[c.dir], dy = DIRY[c.dir];
      const rx = -dy, ry = dx; // kerb is on the right of the direction of travel
      const k1x = c.x + rx, k1y = c.y + ry, k2x = k1x + dx, k2y = k1y + dy;
      const ok = (x: number, y: number) => this.use[this.i2(x, y)] === USE.Walk && this.base[this.i2(x, y)] === this.G && w.topLevel(x, y) === this.G - 1 && w.mat[w.idx(x, y, this.G - 1)] === Mat.Pavement;
      if (!ok(k1x, k1y) || !ok(k2x, k2y)) continue;
      // and not across a narrow way in: a gate in a fence, a gap between buildings. Where the
      // ground behind the kerb is open only under the car, a car parked there shuts it to
      // everybody on foot. (Beside a park or a plaza, open all along, there is room round it.)
      const rd = [0, 1, 2, 3].find(d => DIRX[d] === rx && DIRY[d] === ry)!;
      const open = (kx: number, ky: number) => {
        const bx = kx + rx, by = ky + ry;
        if (!w.inb(bx, by) || w.getShape(bx, by, this.G) || this.base[this.i2(bx, by)] !== this.G || w.edgeAt(kx, ky, this.G, rd)) return false;
        const m = w.mat[w.idx(bx, by, this.G - 1)];
        return m !== Mat.Water && this.use[this.i2(bx, by)] !== USE.Road;
      };
      const under = open(k1x, k1y) || open(k2x, k2y), round = open(k1x - dx, k1y - dy) || open(k2x + dx, k2y + dy);
      if (under && !round) continue;
      // nor across the front of a place that cars drive into (a body shop, a gas station, a fire
      // station's bays): where its forecourt meets the kerb, it is a driveway
      const drive = (kx: number, ky: number) => {
        const bx = kx + rx, by = ky + ry;
        if (!w.inb(bx, by) || w.getShape(bx, by, this.G) || w.mat[w.idx(bx, by, this.G - 1)] !== Mat.Parking) return false;
        return w.zones.some(z => z.type === 'place' && bx >= z.x0 && bx <= z.x1 && by >= z.y0 && by <= z.y1);
      };
      if (drive(k1x, k1y) || drive(k2x, k2y)) continue;
      // not near a junction: the lane must run on for three cells both ways
      let clear = true;
      for (let k = -3; k <= 4; k++) if (!lane.has(this.i2(c.x + dx * k, c.y + dy * k))) clear = false;
      if (!clear) continue;
      w.set(k1x, k1y, this.G - 1, Shape.Cube, Mat.Parking); w.set(k2x, k2y, this.G - 1, Shape.Cube, Mat.Parking);
      this.use[this.i2(k1x, k1y)] = USE.Built; this.use[this.i2(k2x, k2y)] = USE.Built;
      this.parking.push({ x: k1x + 0.5 + dx * 0.5, y: k1y + 0.5 + dy * 0.5, z: this.G, h: DIRH[c.dir] });
    }
  }

  // ---------------------------------------------------------------- finishing passes
  private roofTop(x: number, y: number): number {
    const t = this.w.topLevel(x, y);
    return t >= 0 && this.w.shape[this.w.idx(x, y, t)] === Shape.Cube ? t : -1;
  }

  /** Short ramps between neighbouring roofs that differ by one level. */
  private roofRamps() {
    const w = this.w;
    const pairs = new Map<number, { x: number; y: number; d: number; l: number }[]>();
    for (let y = 1; y < this.H - 1; y++)
      for (let x = 1; x < this.W - 1; x++) {
        const a = w.bId[this.i2(x, y)];
        if (!a) continue;
        const ta = this.roofTop(x, y);
        if (ta < this.base[this.i2(x, y)] || ta >= w.lv - 1) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          const b = w.bId[this.i2(nx, ny)];
          if (!b || b === a || this.roofTop(nx, ny) !== ta + 1) continue;
          const key = a * 65536 + b;
          let arr = pairs.get(key);
          if (!arr) pairs.set(key, (arr = []));
          arr.push({ x, y, d, l: ta + 1 });
        }
      }
    for (const arr of pairs.values()) {
      if (!this.rng.chance(0.85)) continue;
      const c = this.rng.pick(arr);
      // (not on a billboard's post, nor up on to one: decided after the draws, so the steps everywhere else stay as they were)
      if (this.noSteps.has(this.i2(c.x, c.y)) || this.noSteps.has(this.i2(c.x + DIRX[c.d], c.y + DIRY[c.d]))) continue;
      if (w.getShape(c.x, c.y, c.l) === Shape.Empty) w.set(c.x, c.y, c.l, Shape.StairN + c.d, Mat.Stairs);
    }
  }

  /** Grate planks across two-block alleys between roofs of the same height. */
  private planks() {
    const w = this.w;
    const done = new Set<number>();
    for (let y = 1; y < this.H - 4; y++)
      for (let x = 1; x < this.W - 4; x++) {
        const a = w.bId[this.i2(x, y)];
        if (!a) continue;
        const ta = this.roofTop(x, y);
        const z0 = this.base[this.i2(x, y)];
        if (ta < z0 + 1 || ta > z0 + 3) continue; // 2 to 4 storeys
        for (const d of [1, 2]) {
          const g1x = x + DIRX[d], g1y = y + DIRY[d], g2x = x + DIRX[d] * 2, g2y = y + DIRY[d] * 2, bx = x + DIRX[d] * 3, by = y + DIRY[d] * 3;
          const b = w.bId[this.i2(bx, by)];
          if (!b || b === a || this.roofTop(bx, by) !== ta) continue;
          if (w.topLevel(g1x, g1y) >= z0 || w.topLevel(g2x, g2y) >= z0) continue;
          if (this.use[this.i2(g1x, g1y)] === USE.Road || this.use[this.i2(g2x, g2y)] === USE.Road) continue;
          const key = Math.min(a, b) * 65536 + Math.max(a, b);
          if (done.has(key) || !this.rng.chance(0.12)) continue;
          done.add(key);
          w.set(g1x, g1y, ta, Shape.Grate, Mat.GrateMesh);
          w.set(g2x, g2y, ta, Shape.Grate, Mat.GrateMesh);
        }
      }
  }

  /** One outside ladder for each building that asked for one. */
  private ladders() {
    const w = this.w;
    const done = new Set<number>();
    const cand = new Map<number, { x: number; y: number; d: number }[]>();
    for (let y = 1; y < this.H - 1; y++)
      for (let x = 1; x < this.W - 1; x++) {
        const i = this.i2(x, y);
        if (this.use[i] !== USE.Walk) continue;
        const z = this.base[i];
        if (w.topLevel(x, y) !== z - 1) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          const b = w.bId[this.i2(nx, ny)];
          if (!b || !this.wantLadder.has(b) || this.base[this.i2(nx, ny)] !== z) continue;
          const t = this.roofTop(nx, ny);
          if (t < z || t > z + 3) continue;
          let solid = true;
          for (let l = z; l <= t; l++) if (w.shape[w.idx(nx, ny, l)] !== Shape.Cube) solid = false;
          if (!solid) continue;
          let arr = cand.get(b);
          if (!arr) cand.set(b, (arr = []));
          arr.push({ x, y, d });
        }
      }
    for (const [b, arr] of cand) {
      if (done.has(b)) continue;
      done.add(b);
      const c = this.rng.pick(arr);
      this.ladder(c.x, c.y, c.d);
    }
  }

  /** Rails along roof edges that drop two or more levels to a street or pavement. */
  private parapets() {
    const w = this.w;
    for (let y = 1; y < this.H - 1; y++)
      for (let x = 1; x < this.W - 1; x++) {
        const id = w.bId[this.i2(x, y)];
        if (!id || !this.roofId.has(id)) continue;
        const t = this.roofTop(x, y);
        if (t < 0) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          const u = this.use[this.i2(nx, ny)];
          if (u !== USE.Road && u !== USE.Walk) continue;
          if (w.topLevel(nx, ny) > t - 2) continue; // not a real drop
          // leave the top of a ladder open
          if (w.edgeAt(nx, ny, t, (d + 2) & 3) === Edge.Ladder) continue;
          w.setEdge(x, y, t + 1, d, Edge.Rail);
        }
      }
  }

  /**
   * Open up closed pockets of street-level ground. Where houses stand shoulder to shoulder, a
   * lane or a yard can end up walled in on every side: nobody can walk in, and anybody who
   * drops in off a roof cannot walk out. Each such pocket gets a covered passage one block
   * high cut through the thinnest wall between it and the open street (where `cut` allows:
   * never through a temple or a place with its own plan), or, if no wall is thin enough, is
   * built over. Returns how many passages were cut and how many pockets were built over.
   */
  openPockets(cut: (x: number, y: number) => boolean, maxWall = 4): { cut: number; filled: number } {
    const w = this.w, G = this.G, W = this.W, H = this.H;
    const open = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && this.base[this.i2(x, y)] === G && this.use[this.i2(x, y)] !== USE.Water && w.topLevel(x, y) === G - 1 && w.mat[w.idx(x, y, G - 1)] !== Mat.Water;
    const seen = new Uint8Array(W * H);
    const flood = (start: number[]) => { const q = start.slice(); for (const i of q) seen[i] = 1; while (q.length) { const i = q.pop()!, x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (!open(nx, ny) || seen[this.i2(nx, ny)] || w.edgeAt(x, y, G, d)) continue; seen[this.i2(nx, ny)] = 1; q.push(this.i2(nx, ny)); } } };
    const roads: number[] = [];
    for (let i = 0; i < W * H; i++) if (this.use[i] === USE.Road && open(i % W, (i / W) | 0)) roads.push(i);
    flood(roads);
    const out = { cut: 0, filled: 0 };
    for (let y0 = 0; y0 < H; y0++) for (let x0 = 0; x0 < W; x0++) {
      if (!open(x0, y0) || seen[this.i2(x0, y0)]) continue;
      // one pocket: gather it (without marking it reached yet)
      const cells = [this.i2(x0, y0)], inP = new Set(cells);
      for (let h = 0; h < cells.length; h++) { const i = cells[h], x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d], j = this.i2(nx, ny); if (open(nx, ny) && !inP.has(j) && !w.edgeAt(x, y, G, d)) { inP.add(j); cells.push(j); } } }
      // the thinnest wall between it and ground that is already open to the street
      let best: { x: number; y: number; d: number; n: number } | null = null;
      for (const i of cells) { const x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { for (let n = 1; n <= maxWall + 1; n++) { const nx = x + DIRX[d] * n, ny = y + DIRY[d] * n; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) break; if (open(nx, ny)) { if (seen[this.i2(nx, ny)] && n > 1 && (!best || n < best.n)) best = { x, y, d, n }; break; } if (w.getShape(nx, ny, G) !== Shape.Cube || !cut(nx, ny)) break; } } }
      if (best) {
        for (let n = 1; n < best.n; n++) { const nx = best.x + DIRX[best.d] * n, ny = best.y + DIRY[best.d] * n; w.set(nx, ny, G, Shape.Empty, 0); w.set(nx, ny, G - 1, Shape.Cube, Mat.Brick); for (let d = 0; d < 4; d++) w.setEdge(nx, ny, G, d, Edge.None); }
        const ax = best.x + DIRX[best.d], ay = best.y + DIRY[best.d], bx = best.x + DIRX[best.d] * (best.n - 1), by = best.y + DIRY[best.d] * (best.n - 1);
        w.zones.push({ type: 'interior', name: 'Passage', x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by), l0: G, l1: G, params: { radius: 4 } });
        out.cut++;
      } else {
        for (const i of cells) { const x = i % W, y = (i / W) | 0; for (let l = G; l < G + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Brick); this.use[i] = USE.Built; }
        out.filled++;
      }
      flood(cells.filter(i => open(i % W, (i / W) | 0)));
    }
    return out;
  }

  /** Where yards hold crates and barrels instead of benches and bins (set by the recipe). */
  industrial: (x: number, y: number) => boolean = () => false;

  /**
   * Street furniture and loose objects, placed by rule: lamp posts along kerbs,
   * planters on avenue medians, bins, hydrants and signs on pavements, benches on
   * plazas, crates, barrels and dumpsters in yards and alleys.
   */
  private scatterProps(keepClear: P3[]): PropPlace[] {
    const w = this.w, G = this.G, out: PropPlace[] = [];
    const lane = new Map<number, number>();
    for (const c of this.net.laneCells()) if (c.z === G) lane.set(this.i2(c.x, c.y), c.dir);
    const clear = (x: number, y: number) => { for (const p of keepClear) if (Math.abs(p.x - x) < 1.6 && Math.abs(p.y - y) < 1.6) return false; return true; };
    const open = (x: number, y: number) => w.topLevel(x, y) === this.base[this.i2(x, y)] - 1 && w.ceiling(x + 0.5, y + 0.5, this.base[this.i2(x, y)]) === Infinity;
    for (let y = 2; y < this.H - 2; y++)
      for (let x = 2; x < this.W - 2; x++) {
        const i = this.i2(x, y);
        const z = this.base[i];
        if (z < G || !open(x, y)) continue;
        const m = w.mat[w.idx(x, y, z - 1)];
        const u = this.use[i];
        const cx = x + 0.5, cy = y + 0.5;
        if (u === USE.Road) {
          // avenue median: a solid planter every few blocks
          if (m === Mat.Plaza && !lane.has(i) && (x + y) % 8 === 0) out.push({ type: PropT.Planter, x: cx, y: cy, z, h: 0 });
          continue;
        }
        if (!clear(cx, cy)) continue;
        if (u === USE.Walk && m === Mat.Pavement && z === G) {
          // kerb cells: find the lane beside this pavement cell
          let side = -1;
          for (let d = 0; d < 4; d++) if (lane.has(this.i2(x + DIRX[d], y + DIRY[d]))) side = d;
          if (side < 0) continue;
          const ox = -DIRX[side] * 0.3, oy = -DIRY[side] * 0.3; // stand back from the kerb
          // (a lamp's arm, and a sign's face, turned to the road)
          const face = Math.atan2(DIRY[side], DIRX[side]);
          if ((x * 3 + y * 5) % 9 === 0) out.push({ type: PropT.Lamp, x: cx + ox, y: cy + oy, z, h: face });
          else { const r = this.rng.next(); if (r < 0.018) out.push({ type: PropT.Hydrant, x: cx + ox, y: cy + oy, z, h: 0 }); else if (r < 0.04) out.push({ type: PropT.Bin, x: cx + ox, y: cy + oy, z, h: 0 }); else if (r < 0.052) out.push({ type: PropT.Sign, x: cx + ox, y: cy + oy, z, h: 0 }); }
          continue;
        }
        if (u !== USE.Walk) continue;
        const r = this.rng.next();
        const ind = this.industrial(x, y);
        if (m === Mat.Plaza && !ind) { if (r < 0.012) out.push({ type: PropT.Bench, x: cx, y: cy, z, h: this.rng.chance(0.5) ? 0 : Math.PI / 2 }); else if (r < 0.02) out.push({ type: PropT.Bollard, x: cx, y: cy, z, h: 0 }); }
        else if (m === Mat.Alley || m === Mat.Cobble) { if (r < 0.014) out.push({ type: PropT.Dumpster, x: cx, y: cy, z, h: this.rng.chance(0.5) ? 0 : Math.PI / 2 }); else if (r < 0.03) out.push({ type: PropT.Bin, x: cx, y: cy, z, h: 0 }); else if (r < 0.042) out.push({ type: PropT.Crate, x: cx, y: cy, z, h: 0 }); }
        else if (ind && (m === Mat.Parking || m === Mat.Dirt || m === Mat.Wood)) { if (r < 0.022) out.push({ type: PropT.Crate, x: cx, y: cy, z, h: this.rng.range(0, 1.5) }); else if (r < 0.036) out.push({ type: PropT.Barrel, x: cx, y: cy, z, h: 0 }); else if (r < 0.043) out.push({ type: PropT.FuelBarrel, x: cx, y: cy, z, h: 0 }); else if (r < 0.05) out.push({ type: PropT.Cone, x: cx, y: cy, z, h: 0 }); }
      }
    return out;
  }

  /** Run the finishing passes, build the lane graph and navigation, and place sockets. */
  finish(n: SocketCounts, extraSpots: Spot[] = []): GameMap {
    const w = this.w, G = this.G;
    w.indexSolids();
    this.roofRamps();
    this.planks();
    this.ladders();
    this.parapets();
    const lanes = this.net.build();
    const nav = new Nav(w);
    // flood from a ground-level lane so "reachable" means reachable from the street
    const s0 = lanes.segs.find(s => Math.abs(s.az - G) < 0.1)!;
    nav.flood(nav.nodeAt(s0.ax + DIRX[s0.dir] * 0.5, s0.ay + DIRY[s0.dir] * 0.5, G));
    const street: Spot[] = [], roof: Spot[] = [], high: Spot[] = [], car: Spot[] = [];
    const pave: P3[] = [];
    const paveCells: number[] = [];
    for (let l = 1; l < w.lv; l++)
      for (let y = 2; y < this.H - 2; y++)
        for (let x = 2; x < this.W - 2; x++) {
          const i = w.idx(x, y, l);
          if (!nav.reach[i] || (w.shape[i] !== Shape.Cube && w.shape[i] !== Shape.Grate)) continue;
          const m = w.mat[i];
          const z0 = this.base[this.i2(x, y)];
          const p = { x: x + 0.5, y: y + 0.5, z: l + 1 };
          const u = this.use[this.i2(x, y)];
          if (l + 1 === z0) {
            if (u === USE.Road) continue;
            if (w.ceiling(x + 0.5, y + 0.5, l + 1) !== Infinity) { if (m === Mat.Parking) car.push({ ...p, cat: 'car' }); continue; }
            if (m === Mat.Alley || m === Mat.Plaza || m === Mat.Grass || m === Mat.Wood || m === Mat.Dirt || m === Mat.Cobble || m === Mat.Sand || m === Mat.Brick || m === Mat.Stone) street.push({ ...p, cat: 'street' });
            if (m === Mat.Parking) car.push({ ...p, cat: 'car' });
            if (m === Mat.Pavement) { pave.push(p); if (z0 === G) paveCells.push(this.i2(x, y)); }
          } else if (l + 1 > z0 && m !== Mat.Stairs && w.bId[this.i2(x, y)]) {
            if (m === Mat.Parking) { car.push({ ...p, cat: 'car' }); continue; }
            if (l + 1 - z0 >= 3) high.push({ ...p, cat: 'high' });
            else roof.push({ ...p, cat: 'roof' });
          }
        }
    const spots: Spot[] = [...extraSpots];
    const hi = spread(high, n.high, this.rng, extraSpots);
    spots.push(...hi);
    spots.push(...spread(roof, n.roof, this.rng, [...hi, ...extraSpots]));
    spots.push(...spread(street, n.street, this.rng));
    spots.push(...spread(car, n.car, this.rng));
    const spawns = spread(pave, n.spawns, this.rng);
    // drop parking sockets that scenery landed on or that cannot be reached
    for (let i = this.parking.length - 1; i >= 0; i--) {
      const p = this.parking[i];
      const node = nav.nodeAt(p.x, p.y, p.z);
      if (node < 0 || !nav.reach[node]) this.parking.splice(i, 1);
    }
    const props = this.scatterProps([...spawns, ...spots, ...this.parking]);
    return { world: w, nav, lanes, parking: this.parking, spawns, spots, paveCells, props };
  }
}
