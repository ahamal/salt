// On-foot navigation over the block world (stairs, roofs, drops) and
// road routing between intersections.
import { World, W, H, LV, Shape, Mat, rampT, DIRX, DIRY } from './world';

const EFX = [0.5, 0.999, 0.5, 0.001];
const EFY = [0.001, 0.5, 0.999, 0.5];
const N = W * H * LV;

export interface P3 { x: number; y: number; z: number }

export class Nav {
  ok = new Uint8Array(N);
  reach = new Uint8Array(N);
  private g = new Float32Array(N);
  private f = new Float32Array(N);
  private from = new Int32Array(N);
  private stamp = new Uint32Array(N);
  private closed = new Uint32Array(N);
  private gen = 0;
  private heap: number[] = [];
  // scratch output of neighbours()
  private nb = new Int32Array(4);
  private nbCost = new Float32Array(4);

  constructor(public world: World) {
    this.build();
  }

  build() {
    const w = this.world;
    this.ok.fill(0);
    for (let l = 0; l < LV; l++)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = w.idx(x, y, l);
          if (!w.shape[i]) continue;
          if (l + 1 < LV && w.shape[w.idx(x, y, l + 1)]) continue;
          const m = w.mat[i];
          if (m === Mat.Water || m === Mat.Tree) continue;
          this.ok[i] = 1;
        }
  }

  nodeAt(x: number, y: number, z: number): number {
    const w = this.world;
    const h = w.surface(x, y, z + 0.35);
    if (h > z + 0.36 || w.hitL < 0) return -1;
    const id = w.idx(Math.floor(x), Math.floor(y), w.hitL);
    return this.ok[id] ? id : -1;
  }

  nodePos(id: number): P3 {
    const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
    const s = this.world.shape[id];
    const z = s === Shape.Cube ? l + 1 : l + rampT(s, 0.5, 0.5);
    return { x: x + 0.5, y: y + 0.5, z };
  }

  private neighbours(id: number): number {
    const w = this.world;
    const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
    const s = w.shape[id];
    let n = 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DIRX[d], ny = y + DIRY[d];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const hA = s === Shape.Cube ? l + 1 : l + rampT(s, EFX[d], EFY[d]);
      const od = (d + 2) & 3;
      const hB = w.surface(nx + EFX[od], ny + EFY[od], hA + 0.3);
      if (hB > hA + 0.3 || w.hitL < 0) continue;
      const nid = w.idx(nx, ny, w.hitL);
      if (!this.ok[nid]) continue;
      const drop = hA - hB;
      let cost: number;
      if (drop <= 0.32) cost = s === Shape.Cube ? 1 : 1.2;
      else if (drop <= 1.45) cost = 2.5;
      else continue;
      const m = w.mat[nid];
      if (m === Mat.Road) cost += 0.6; // prefer pavements
      this.nb[n] = nid;
      this.nbCost[n] = cost;
      n++;
    }
    return n;
  }

  /** Mark every node reachable on foot from the given node. */
  flood(start: number) {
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
    const gx = Math.floor(tx), gy = Math.floor(ty);
    this.gen++;
    const gen = this.gen;
    this.heap.length = 0;
    this.g[start] = 0;
    this.stamp[start] = gen;
    this.from[start] = -1;
    const hf = (id: number) => {
      const x = id % W, y = Math.floor(id / W) % H, l = Math.floor(id / (W * H));
      return Math.abs(x - gx) + Math.abs(y - gy) + Math.abs(l + 1 - tz) * 1.5;
    };
    this.f[start] = hf(start);
    this.push(start);
    let best = start, bestH = hf(start);
    let found = -1;
    while (this.heap.length && budget-- > 0) {
      const id = this.pop();
      if (this.closed[id] === gen) continue;
      this.closed[id] = gen;
      if (id === goal) { found = id; break; }
      const hh = hf(id);
      if (hh < bestH) { bestH = hh; best = id; }
      const n = this.neighbours(id);
      // copy since neighbours() scratch is reused
      for (let k = 0; k < n; k++) {
        const nid = this.nb[k];
        if (this.closed[nid] === gen) continue;
        const ng = this.g[id] + this.nbCost[k];
        if (this.stamp[nid] !== gen || ng < this.g[nid]) {
          this.stamp[nid] = gen;
          this.g[nid] = ng;
          this.from[nid] = id;
          this.f[nid] = ng + hf(nid);
          this.push(nid);
        }
      }
    }
    if (found < 0) found = best;
    const out: P3[] = [];
    let cur = found;
    while (cur >= 0 && cur !== start) {
      out.push(this.nodePos(cur));
      cur = this.from[cur];
    }
    out.reverse();
    return out;
  }
}
