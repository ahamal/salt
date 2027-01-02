// On-foot navigation over the block world (stairs, roofs, drops) and
// road routing between intersections.
import { World, Shape, Mat, Edge, shapeTop, isSolidBox, DIRX, DIRY, vaulted } from './world';
import { MAX_GRADE_FOOT, SLIDE_GRADE } from './tuning';
import { MOVE } from './defs';

const JUMP_VZ = MOVE.sprintJumpVz, JUMP_SPEED = MOVE.sprintJumpSpeed;

const GR = { gx: 0, gy: 0 };

const EFX = [0.5, 0.999, 0.5, 0.001];
const EFY = [0.001, 0.5, 0.999, 0.5];
/** How high a character can step up without jumping (also used by the sim). */
export const STEP = 0.55;
/**
 * The most a character can rise in one stride without jumping. Slopes and stairs are
 * gentler than this; a half-height block (0.5) is not, and needs a jump. While in the
 * air the allowance is smaller, so a jump reaches a ledge only if it nearly clears it.
 */
export const CLIMB = 0.36, AIR_CLIMB = 0.15;

/** The most cells whose ways on are kept at once (a match server has little memory to spare). */
const LINKS_MAX = 30000;

export interface P3 { x: number; y: number; z: number; /** Set when this point is got to by a running jump from the one before: 1 + the direction jumped in. */ j?: number }

export class Nav {
  /** Whether each block can be stood on, and whether it was reached by the last flood. */
  ok: Uint8Array;
  reach: Uint8Array;
  /** True while `reach` holds what can be got to from the map's first start, as the map file gives it: nobody need flood the map again to know. */
  known = false;
  // What one search is using, and nothing for the cells it never touches (a city has millions, and a search goes through a few thousand): each cell it
  // comes to gets the next slot, and `slots` finds it again. A table of 2 to some power, probed one after another; `mark` says which search wrote a place in it.
  private slots = new Int32Array(1 << 15); private mark = new Uint32Array(1 << 15); private gen = 0; private used = 0;
  private id = new Int32Array(1 << 14); private g = new Float32Array(1 << 14); private f = new Float32Array(1 << 14); private from = new Int32Array(1 << 14); private closed = new Uint8Array(1 << 14);
  private heap: number[] = [];
  // scratch output of neighbours()
  private nb = new Int32Array(8);
  private nbCost = new Float32Array(8);
  /** For each link in the scratch list: 0 walked, or a running jump in direction d, as 1 + d. */
  private nbJ = new Uint8Array(8);
  /** How the best way found so far arrives at each node (as nbJ). */
  private via = new Uint8Array(1 << 14);
  private W: number; private H: number; private LV: number;
  /** Allow running jumps across one-block gaps (off for anything that cannot jump). */
  jumps = true;

  /** `kept`: what was worked out when the map was built (map/format.ts). Without it, all of it is worked out now. */
  constructor(public world: World, kept?: { ok: Uint8Array; reach: Uint8Array }) {
    this.W = world.w; this.H = world.h; this.LV = world.lv;
    const N = this.W * this.H * this.LV;
    if (kept) { this.ok = kept.ok; this.reach = kept.reach; this.known = true; return; }
    this.ok = new Uint8Array(N); this.reach = new Uint8Array(N);
    this.build();
  }
  /** The slot of a cell in this search, or -1 - (a new one for it), which has nothing in it yet. */
  private slot(id: number): number {
    const m = this.slots.length - 1; let h = (Math.imul(id, 0x9e3779b1) >>> 7) & m;
    while (this.mark[h] === this.gen) { const s = this.slots[h]; if (this.id[s] === id) return s; h = (h + 1) & m; }
    const s = this.used++;
    if (s >= this.id.length) this.more();
    if (this.used * 2 > this.slots.length) { this.wider(); h = (Math.imul(id, 0x9e3779b1) >>> 7) & (this.slots.length - 1); while (this.mark[h] === this.gen) h = (h + 1) & (this.slots.length - 1); }
    this.mark[h] = this.gen; this.slots[h] = s; this.id[s] = id; this.closed[s] = 0;
    return -1 - s;
  }
  private more() {
    const n = this.id.length * 2, grow = <T extends { length: number; set(a: T): void }>(a: T, make: (n: number) => T): T => { const b = make(n); b.set(a); return b; };
    this.id = grow(this.id, k => new Int32Array(k)); this.g = grow(this.g, k => new Float32Array(k)); this.f = grow(this.f, k => new Float32Array(k)); this.from = grow(this.from, k => new Int32Array(k)); this.closed = grow(this.closed, k => new Uint8Array(k)); this.via = grow(this.via, k => new Uint8Array(k));
  }
  private wider() {
    const n = this.slots.length * 2; this.slots = new Int32Array(n); this.mark = new Uint32Array(n); this.gen = 1;
    for (let s = 0; s < this.used - 1; s++) { let h = (Math.imul(this.id[s], 0x9e3779b1) >>> 7) & (n - 1); while (this.mark[h] === 1) h = (h + 1) & (n - 1); this.mark[h] = 1; this.slots[h] = s; }
  }

  /**
   * A cell that a free-form solid touches. The node is whatever is stood on at the cell's
   * middle (the ground, or a solid's top), at the level that height falls in, and only if a
   * body fits there: nothing rising more than a stride within reach of the middle, headroom above.
   */
  private nodeOkSolid(x: number, y: number, l: number): number {
    const w = this.world, mx = x + 0.5, my = y + 0.5;
    const h = w.surface(mx, my, l + 1);
    const o = w.hitSolid;
    if (o) { if (Math.floor(h - 1e-6) !== l || o.roof) return 0; }
    else {
      if (w.hitL !== l) return 0;
      const m = w.hitMat;
      if (m === Mat.Water || m === Mat.Tree || (w.hitI >= 0 && w.shape[w.hitI] === Shape.Slope && m === Mat.Tile)) return 0;
    }
    if (w.hitSloped() && w.gradAt(mx, my, l + 1, GR) > SLIDE_GRADE) return 0;
    for (let d = 0; d < 4; d++) if (w.surface(mx + DIRX[d] * 0.22, my + DIRY[d] * 0.22, h + STEP) > h + CLIMB) return 0;
    if (w.ceiling(mx, my, h) < h + 0.9) return 0;
    return 1;
  }
  private nodeOk(x: number, y: number, l: number): number {
    const w = this.world;
    if (w.sN !== null && w.sN[y * this.W + x]) return this.nodeOkSolid(x, y, l);
    const i = w.idx(x, y, l);
    const s = w.shape[i];
    if (!s) return 0;
    if (s >= Shape.Slope) {
      // sloping ground is stood on where its surface is in this cell at the middle, and is not too steep to stay on
      if (s !== Shape.Slope || w.topAt(i, 0.5, 0.5) < 0) return 0;
      // (a tiled roof can be scrambled over, but no route is ever planned across one: there is no way down but to jump)
      if (w.mat[i] === Mat.Tile) return 0;
      if (w.gradAt(x + 0.5, y + 0.5, l + 0.999, GR) > SLIDE_GRADE) return 0;
    }
    if (l + 1 < this.LV) {
      const j = w.idx(x, y, l + 1), up = w.shape[j];
      // (a slope above whose surface does not reach the middle of the cell leaves this one open)
      if (up && !(up === Shape.Slope && w.topAt(j, 0.5, 0.5) < 0)) return 0;
    }
    const m = w.mat[i];
    return m === Mat.Water || m === Mat.Tree ? 0 : 1;
  }
  /** Recompute which blocks in a column can be stood on (after a block changes). */
  refreshColumn(x: number, y: number) {
    this.world.edits++;
    for (let l = 0; l < this.LV; l++) this.ok[this.world.idx(x, y, l)] = this.nodeOk(x, y, l);
  }

  build() {
    const { W, H, LV } = this;
    for (let l = 0; l < LV; l++)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (!this.solidAt(x, y)) this.ok[this.world.idx(x, y, l)] = this.nodeOk(x, y, l);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.solidAt(x, y)) this.solidColumn(x, y);
  }
  private solidAt(x: number, y: number): boolean { const w = this.world; return w.sN !== null && w.sN[y * this.W + x] > 0; }
  /** A column that a free-form solid touches, from the top down. What is stood on under one level is stood on under every level between: those are passed over. */
  private solidColumn(x: number, y: number) {
    const w = this.world;
    for (let l = this.LV - 1; l >= 0;) {
      const h = w.surface(x + 0.5, y + 0.5, l + 1), at = w.hitSolid ? Math.floor(h - 1e-6) : w.hitL;
      if (at >= l) { this.ok[w.idx(x, y, l)] = this.nodeOkSolid(x, y, l); l--; continue; }
      for (; l > at && l >= 0; l--) this.ok[w.idx(x, y, l)] = 0;
    }
  }

  nodeAt(x: number, y: number, z: number): number {
    const w = this.world;
    const h = w.surface(x, y, z + STEP);
    if (h > z + STEP + 0.01 || w.hitL < 0) return -1;
    const id = this.own(w.idx(Math.floor(x), Math.floor(y), w.hitL));
    if (this.ok[id]) return id;
    // Standing where there is no node: on the fringe of ground too steep to be one (the foot of a
    // dome), or in the open part of a cell that a building's wall cuts through. The node is the
    // nearest neighbouring cell's, at about this height.
    const cx = Math.floor(x), cy = Math.floor(y);
    if (w.shape[id] === Shape.Slope || (w.sN !== null && w.sN[cy * this.W + cx])) {
      let best = -1, bd = 1e9;
      // (up to three cells off: somebody who has run on to a tiled roof, where there are no nodes at all, is still within reach of the roof beside it)
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy, far = Math.max(Math.abs(dx), Math.abs(dy)) > 1;
        if (nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) continue;
        const g = w.surface(nx + 0.5, ny + 0.5, h + (far ? 1.2 : STEP));
        if (w.hitL < 0 || g > h + (far ? 1.2 : STEP) || Math.abs(g - h) > (far ? 1.2 : 1)) continue;
        const n = this.own(w.idx(nx, ny, w.hitL));
        let dd = Math.abs(g - h) + Math.hypot(nx + 0.5 - x, ny + 0.5 - y) + (far ? 2 : 0);
        if (!this.ok[n] || dd >= bd) continue;
        // (one with a wall in the way is a last resort: it is the one that will be walked to)
        if (!this.openLine(x, y, h, nx + 0.5, ny + 0.5)) dd += 6;
        if (dd < bd) { bd = dd; best = n; }
      }
      return best;
    }
    return -1;
  }
  /** Whether a straight walk from a point to another meets nothing taller than a stride. */
  private openLine(x: number, y: number, z: number, tx: number, ty: number): boolean {
    const w = this.world, k = Math.ceil(Math.hypot(tx - x, ty - y) / 0.25);
    let cur = z;
    for (let i = 1; i <= k; i++) {
      const h = w.surface(x + (tx - x) * i / k, y + (ty - y) * i / k, cur + STEP);
      if (h > cur + CLIMB) return false;
      cur = h;
    }
    return true;
  }
  /**
   * The cell that stands for a column of sloping ground. A steep slope runs through a stack of
   * slope cells, and the one that is the node is the one the surface is in at the middle of
   * the cell: a point off to one side may be in the cell above or below it.
   */
  private own(id: number): number {
    if (this.ok[id] || this.world.shape[id] !== Shape.Slope) return id;
    const lay = this.W * this.H, sh = this.world.shape;
    for (let k = id - lay; k >= 0 && sh[k] === Shape.Slope; k -= lay) if (this.ok[k]) return k;
    for (let k = id + lay; k < sh.length && sh[k] === Shape.Slope; k += lay) if (this.ok[k]) return k;
    return id;
  }

  nodePos(id: number): P3 {
    const { W, H } = this;
    const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
    if (this.world.sN !== null && this.world.sN[y * W + x]) return { x: x + 0.5, y: y + 0.5, z: this.world.surface(x + 0.5, y + 0.5, l + 1) };
    return { x: x + 0.5, y: y + 0.5, z: l + Math.max(0, this.world.topAt(id, 0.5, 0.5)) };
  }

  /**
   * A link between two neighbouring cells where free-form solids are about: the line from one
   * middle to the other is walked in short paces, and at each the ground must be within a
   * stride (or a hop, or a harmless drop) with room for a body's width. Adds the link to the
   * scratch list if there is one; returns the new count.
   */
  private solidLink(x: number, y: number, l: number, d: number, nx: number, ny: number, n: number): number {
    const w = this.world, W = this.W;
    let cur = w.surface(x + 0.5, y + 0.5, l + 1);
    const zA = cur, et = w.edgeAt(x, y, Math.floor(zA + 0.05), d);
    if (et === Edge.Fence || et === Edge.IronFence || et === Edge.Wall || et === Edge.Ladder) return n;
    if (vaulted(et) && !this.jumps) return n;
    const dx = DIRX[d], dy = DIRY[d];
    let cost = 1.1 + (vaulted(et) ? 1.5 : 0), fell = 0;
    for (let k = 1; k <= 5; k++) {
      const px = x + 0.5 + dx * k * 0.2, py = y + 0.5 + dy * k * 0.2;
      const h = w.surface(px, py, cur + STEP);
      if (h > cur + STEP) return n;                       // a wall
      if (h > cur + CLIMB) { if (!this.jumps || h > cur + 0.68) return n; cost += 1.3; }   // a hop up (no higher than the walker will try, which is short of what a jump clears)
      else if (w.hitSloped() && h > cur + 0.02) { w.gradAt(px, py, cur + STEP, GR); if (GR.gx * dx + GR.gy * dy > MAX_GRADE_FOOT) return n; }
      // room for the body either side of the line
      if (w.surface(px - dy * 0.2, py + dx * 0.2, h + STEP) > h + CLIMB || w.surface(px + dy * 0.2, py - dx * 0.2, h + STEP) > h + CLIMB) return n;
      if (h < cur - STEP - 0.02) fell += cur - h;
      cur = h;
    }
    if (fell > 2.05) return n;
    if (fell > 1.45) cost = 4.5; else if (fell > 0) cost = 2.5;
    w.surface(nx + 0.5, ny + 0.5, cur + 0.05);
    if (w.hitL < 0) return n;
    const nid = this.own(w.idx(nx, ny, w.hitL));
    if (!this.ok[nid] || w.ceiling(nx + 0.5 - dx * 0.5, ny + 0.5 - dy * 0.5, Math.max(zA, cur)) < Math.max(zA, cur) + 0.9) return n;
    if (w.mat[nid] === Mat.Road) cost += 0.6;
    this.nb[n] = nid; this.nbCost[n] = cost;
    void W;
    return n + 1;
  }

  /**
   * A running jump from one roof to another across a lane. From the middle of a cell on a
   * free-form roof, out along one of the four directions: the roof ends, there is a real gap,
   * and across it another roof at about this height or lower, which goes on for as far as the
   * jump carries. A sprinting jump is always the same throw (JUMP_SPEED for as long as the
   * fall takes), so the roof to land on is the one under where that comes down, give or take
   * what can be steered in the air. Adds the link if there is one; returns the new count.
   */
  private jumpLink(x: number, y: number, l: number, d: number, n: number): number {
    const w = this.world, W = this.W, H = this.H;
    const zA = w.surface(x + 0.5, y + 0.5, l + 1);
    const from = w.hitSolid;
    if (!from || from.top !== 0) return n;
    const dx = DIRX[d], dy = DIRY[d];
    let e0 = -1, e1 = -1, zT = 0;
    // the edge left from, and the edge landed on
    for (let k = 1; k <= 36; k++) {
      const t = k * 0.1, px = x + 0.5 + dx * t, py = y + 0.5 + dy * t;
      if (px < 1 || py < 1 || px >= W - 1 || py >= H - 1) return n;
      const h = w.surface(px, py, zA + 0.4);
      if (h > zA + 0.15) return n;                                   // something standing in the way
      if (e0 < 0) { if (h < zA - 0.6) { if (t > 1.05) return n; e0 = t; } else if (h < zA - 0.2) return n; continue; }
      if (h < zA - 1.6) continue;                                    // still over the lane
      const o = w.hitSolid;
      if (!o || o.roof || o.top !== 0) return n;                     // a ledge, a tiled roof, a flight of steps: not somewhere to come down
      e1 = t; zT = h; break;
    }
    if (e1 < 0 || e1 - e0 < 0.5) return n;
    // where the jump comes down
    const air = (JUMP_VZ + Math.sqrt(JUMP_VZ * JUMP_VZ + 30 * (zA - zT))) / 15, far = JUMP_SPEED * air;
    const t0 = e0 - 0.2;
    if (e1 + 0.3 > t0 + far + 0.2) return n;                         // too wide
    // the cell to make for: the first whose middle is on that roof and no more than can be steered short of the throw
    let tc = -1;
    for (let k = Math.ceil(e1 + 0.3 - 1e-6); k <= 5; k++) { if (k >= t0 + far - 0.9) { tc = k; break; } }
    if (tc < 0 || tc > t0 + far + 0.35) return n;
    // that roof all the way from its edge to there, with room for a body either side
    for (let t = e1 + 0.1; t <= tc + 0.25; t += 0.15) {
      const px = x + 0.5 + dx * t, py = y + 0.5 + dy * t;
      for (let sd = -1; sd <= 1; sd++) {
        if (sd !== 0 && t < e1 + 0.3) continue;
        const h = w.surface(px - dy * sd * 0.25, py + dx * sd * 0.25, zA + 0.4);
        if (Math.abs(h - zT) > 0.3 || !w.hitSolid || w.hitSolid.roof) return n;
      }
    }
    // (and nothing to either side of the way over that a shoulder would catch)
    for (let t = e0; t < e1; t += 0.3) for (let sd = -1; sd <= 1; sd += 2) if (w.surface(x + 0.5 + dx * t - dy * sd * 0.25, y + 0.5 + dy * t + dx * sd * 0.25, zA + 0.4) > zA + 0.15) return n;
    if (w.ceiling(x + 0.5 + dx * (e0 + e1) * 0.5, y + 0.5 + dy * (e0 + e1) * 0.5, zA) < zA + 1.9) return n;
    const fx = x + dx * tc, fy = y + dy * tc;
    const nid = w.idx(fx, fy, Math.floor(zT - 1e-6));
    if (!this.ok[nid]) return n;
    this.nb[n] = nid; this.nbCost[n] = 2.6 + tc * 0.4; this.nbJ[n] = 1 + d;
    return n + 1;
  }

  // The ways on from a cell, kept once worked out: they are the same until something is broken, and bots going the same way ask again and again.
  // Each is three numbers a way: the cell it leads to, what it costs, and how it is gone (as nbJ).
  private links = new Map<number, number[]>(); private linksOf = -1;
  private waysOn(id: number): number[] {
    if (this.linksOf !== this.world.edits || this.links.size > LINKS_MAX) { this.links.clear(); this.linksOf = this.world.edits; }
    const key = id * 2 + (this.jumps ? 1 : 0);
    let a = this.links.get(key);
    if (!a) { a = []; const n = this.neighbours(id); for (let k = 0; k < n; k++) a.push(this.nb[k], this.nbCost[k], this.nbJ[k]); this.links.set(key, a); }
    return a;
  }

  private neighbours(id: number): number {
    const w = this.world;
    const { W, H, LV } = this;
    const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
    const s = w.shape[id];
    let n = 0;
    this.nbJ.fill(0);
    for (let d = 0; d < 4; d++) {
      const nx = x + DIRX[d], ny = y + DIRY[d];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (w.sN !== null && (w.sN[y * W + x] || w.sN[ny * W + nx]) && w.edgeAt(x, y, l + 1, d) !== Edge.Ladder) {
        const n0 = n;
        n = this.solidLink(x, y, l, d, nx, ny, n);
        // (where the roof ends, or the only way on is a drop into the lane: the roof across the lane, at a run)
        if (this.jumps && w.sN[y * W + x] && (n === n0 || this.nbCost[n0] >= 2.5)) n = this.jumpLink(x, y, l, d, n);
        continue;
      }
      const hA = s === Shape.Slope ? w.surface(x + EFX[d], y + EFY[d], l + 0.999) : l + shapeTop(s, EFX[d], EFY[d]);
      const od = (d + 2) & 3;
      // thin edges on the shared boundary
      const el = Math.floor(hA + 0.05);
      const et = w.edgeAt(x, y, el, d);
      if (et === Edge.Ladder) {
        // climb: the ladder runs up the face of the neighbouring column
        let top = el;
        while (top < LV && w.edgeAt(x, y, top, d) === Edge.Ladder) top++;
        const tl = top - 1;
        if (tl >= 0 && tl < LV && isSolidBox(w.shape[w.idx(nx, ny, tl)])) {
          const nid = w.idx(nx, ny, tl);
          if (this.ok[nid]) { this.nb[n] = nid; this.nbCost[n] = 1 + (top - el) * 2; n++; }
        }
        continue;
      }
      if (et === Edge.Fence || et === Edge.IronFence || et === Edge.Wall) continue;
      let cost = -1, nid = -1;
      const hB = w.surface(nx + EFX[od], ny + EFY[od], hA + STEP);
      if (hB <= hA + STEP && w.hitL >= 0) {
        nid = this.own(w.idx(nx, ny, w.hitL));
        let drop = hA - hB;
        // On sloping ground the two cells meet at one height, so the edge says nothing: it is the
        // rise from middle to middle that tells a walkable slope from one too steep.
        let steepUp = false;
        if (this.ok[nid] && (s === Shape.Slope || w.shape[nid] === Shape.Slope)) {
          const rise = Math.floor(nid / (W * H)) + Math.max(0, w.topAt(nid, 0.5, 0.5)) - (l + Math.max(0, w.topAt(id, 0.5, 0.5)));
          // (and nowhere on the way may the climb, in the direction walked, be steeper than a person manages)
          const up = (px: number, py: number, pz: number) => { w.gradAt(px, py, pz + 0.3, GR); return GR.gx * DIRX[d] + GR.gy * DIRY[d]; };
          if (rise > MAX_GRADE_FOOT + 0.02 || up(x + 0.5, y + 0.5, l + Math.max(0, w.topAt(id, 0.5, 0.5))) > MAX_GRADE_FOOT || up(x + EFX[d], y + EFY[d], hA) > MAX_GRADE_FOOT || up(nx + 0.5, ny + 0.5, hB + rise * 0.5 + 0.5) > MAX_GRADE_FOOT) steepUp = true;
          else if (-rise > MAX_GRADE_FOOT + 0.02) drop = Math.max(drop, -rise, STEP + 0.05);
        }
        if (!this.ok[nid] || steepUp) nid = -1;
        // a rise too tall to walk up (a half-height block) is hopped on to, by those who can jump
        else if (-drop > CLIMB) cost = this.jumps && !vaulted(et) ? 2.4 : -1;
        else if (drop <= STEP + 0.02) cost = vaulted(et) && !this.jumps ? -1 : (s === Shape.Cube ? 1 : 1.2) + (vaulted(et) ? 1.5 : 0); // a rail is rolled over
        else if (vaulted(et)) cost = -1;
        else if (drop <= 1.45) cost = 2.5;
        // a two-level drop does no harm (MOVE.fallSafe), but is taken only when there is no better way down
        else if (drop <= 2.05) cost = 4.5;
        else {
          // a ladder on the face below lets us climb down
          const bl = Math.floor(hB + 0.05);
          if (w.edgeAt(nx, ny, Math.floor(hA - 0.5), od) === Edge.Ladder && w.edgeAt(nx, ny, bl, od) === Edge.Ladder) cost = 1 + drop * 1.5;
        }
        // jump link: the next cell is a real gap (a drop, or water) but the one beyond it is a
        // surface at our own height, with clear air between. Offered as well as the drop into
        // the gap when that drop is a harmless one: the jump keeps the height.
        if (this.jumps && s !== Shape.Empty && drop > 1.45) {
          const fx = x + DIRX[d] * 2, fy = y + DIRY[d] * 2;
          if (fx >= 0 && fy >= 0 && fx < W && fy < H) {
            const hC = w.surface(fx + 0.5, fy + 0.5, hA + STEP);
            const far = w.hitL >= 0 ? w.idx(fx, fy, w.hitL) : -1;
            const fe = w.edgeAt(fx, fy, Math.floor(hC + 0.05), od);
            if (far >= 0 && this.ok[far] && Math.abs(hC - hA) <= 0.3 && fe !== Edge.Fence && fe !== Edge.IronFence && fe !== Edge.Wall && w.ceiling(nx + 0.5, ny + 0.5, hA) > hA + 1) {
              if (cost >= 0 && nid >= 0) { this.nb[n] = nid; this.nbCost[n] = cost + (w.mat[nid] === Mat.Road ? 0.6 : 0); n++; }
              nid = far; cost = 3.4;
            }
          }
        }
      }
      if (cost < 0 || nid < 0) continue;
      if (w.mat[nid] === Mat.Road) cost += 0.6; // prefer pavements
      this.nb[n] = nid;
      this.nbCost[n] = cost;
      n++;
    }
    return n;
  }

  /** Mark every node reachable on foot from the given node. */
  flood(start: number) {
    this.known = false;
    this.reach.fill(0);
    const q = [start];
    this.reach[start] = 1;
    while (q.length) {
      const id = q.pop()!;
      const n = this.neighbours(id);
      for (let k = 0; k < n; k++) {
        const nid = this.nb[k];
        if (!this.reach[nid]) {
          this.reach[nid] = 1;
          q.push(nid);
        }
      }
    }
  }

  private push(id: number) {
    const h = this.heap, f = this.f;
    let i = h.length;
    h.push(id);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f[h[p]] <= f[id]) break;
      h[i] = h[p];
      i = p;
    }
    h[i] = id;
  }
  private pop(): number {
    const h = this.heap, f = this.f;
    const top = h[0];
    const last = h.pop()!;
    const n = h.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && f[h[c + 1]] < f[h[c]]) c++;
        if (f[h[c]] >= f[last]) break;
        h[i] = h[c];
        i = c;
      }
      h[i] = last;
    }
    return top;
  }

  /**
   * A* over walkable surfaces. Returns waypoints (cell centres). If the goal
   * cannot be reached within the budget, returns a path towards the closest
   * explored node. Null if the start is not on a walkable node.
   */
  findPath(sx: number, sy: number, sz: number, tx: number, ty: number, tz: number, budget = 4000): P3[] | null {
    const start = this.nodeAt(sx, sy, sz);
    if (start < 0) return null;
    let goal = this.nodeAt(tx, ty, tz);
    // (standing where there is no node, the route starts at the node next door: walk to that first)
    const off = start % (this.W * this.H) !== Math.floor(sy) * this.W + Math.floor(sx);
    const gx = Math.floor(tx), gy = Math.floor(ty);
    this.gen++; this.used = 0;
    this.heap.length = 0;
    const { W, H } = this;
    const hf = (id: number) => {
      const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
      return Math.abs(x - gx) + Math.abs(y - gy) + Math.abs(l + 1 - tz) * 1.5;
    };
    // (from here on a node is its slot in this search, not its cell)
    const first = -1 - this.slot(start);
    this.g[first] = 0; this.from[first] = -1; this.via[first] = 0;
    this.f[first] = hf(start);
    this.push(first);
    let best = first, bestH = hf(start);
    let found = -1;
    while (this.heap.length && budget-- > 0) {
      const at = this.pop();
      if (this.closed[at]) continue;
      this.closed[at] = 1;
      const id = this.id[at];
      if (id === goal) { found = at; break; }
      const hh = hf(id);
      if (hh < bestH) { bestH = hh; best = at; }
      const ways = this.waysOn(id);
      for (let k = 0; k < ways.length; k += 3) {
        const nid = ways[k];
        let n = this.slot(nid); const fresh = n < 0; if (fresh) n = -1 - n;
        if (this.closed[n]) continue;
        const ng = this.g[at] + ways[k + 1];
        if (fresh || ng < this.g[n]) {
          this.g[n] = ng;
          this.from[n] = at;
          this.via[n] = ways[k + 2];
          this.f[n] = ng + hf(nid);
          this.push(n);
        }
      }
    }
    if (found < 0) found = best;
    const out: P3[] = [];
    let cur = found;
    while (cur >= 0 && cur !== first) {
      const q = this.nodePos(this.id[cur]);
      if (this.via[cur]) q.j = this.via[cur];
      out.push(q);
      cur = this.from[cur];
    }
    if (off) out.push(this.nodePos(start));
    out.reverse();
    return out;
  }
}
