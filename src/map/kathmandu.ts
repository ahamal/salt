// What Kathmandu's streets are made of, for any map of the city: its houses, a stupa, stalls, sleeping cows, a tree on its
// stone seat, a water spout, poles and their wires, lights, washing, kites. Each call puts up both what is solid and the record that
// says how it is drawn (render/kathmandu.ts, render/deco.ts). Rows of houses at an angle are in houses.ts.
import { Shape, Mat, Edge, DIRX, DIRY, TOP_PLANE, TOP_DOME } from '../sim/world';
import { heightfield } from './heightfield';
import { USE, type City, type Rect } from './city';
import type { Shapes } from './shapes';

/**
 * A building: where, storeys, its art, the side its front is on (0 north, 1 east, 2 south, 3 west), its colour (a number into
 * the art's own list), its roof ('x': tiled, the ridge running east and west; 'y': north and south; 'flat'), and its signs.
 */
export interface Building { name: string; r: Rect; h: number; art: 'newari' | 'concrete'; front: number; tint: number; roof: 'x' | 'y' | 'flat'; play?: boolean; signs?: string }

/**
 * The stupa's sizes, in blocks, for what is solid (below) and what is drawn (render/art/stupa.ts): from its middle to the sides of
 * the lower and the upper terrace, each a level high; how far each step in at their corners is; half the width of the steps, and how
 * far they run for each level; the drum, the dome on it, and the gilded box on that.
 */
export const STUPA = { low: 5.3, high: 4, notch: 0.5, stairs: 1, run: 1.3, drum: 2.6, dome: { r: 2.45, h: 2.1 }, crown: { half: 0.72, h: 1.5 } };

export class Kathmandu {
  constructor(private c: City, private sh: Shapes) {}
  private get G() { return this.c.G; }
  private round(x: number, y: number, r: number, z0: number, z1: number) { return { x0: x - r, y0: y - r, x1: x + r, y1: y + r, z0: this.G + z0, z1: this.G + z1 }; }
  private along(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number) { return { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1) + 0.01, y1: Math.max(y0, y1) + 0.01, z0: this.G + z0, z1: this.G + z1 }; }

  /** Say how a building is drawn. */
  record(name: string, r: Rect, h: number, params: Record<string, string | number>) {
    this.c.w.zones.push({ type: 'deco', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: this.G, l1: this.G + h, params: { kind: 'block', storeys: h, seed: (r.x0 * 31 + r.y0 * 17) % 97, ...params } });
  }
  building(b: Building) {
    const { r } = b, top = this.G + b.h;
    this.c.building(r, b.h, b.tint, { access: 'none', roof: !!b.play });
    if (b.roof !== 'flat') {
      // a tiled roof: up from both long sides to a ridge
      const x = b.roof === 'x', span = x ? r.y1 - r.y0 + 1 : r.x1 - r.x0 + 1, p = Math.min(0.5, 1.5 / (span / 2));
      heightfield(this.c.w, r.x0, r.y0, r.x1, r.y1, (px, py) => top + p * (x ? Math.min(py - r.y0, r.y1 + 1 - py) : Math.min(px - r.x0, r.x1 + 1 - px)), { mat: Mat.Tile, floor: top, under: top, keepAbove: true });
    }
    this.record(b.name, r, b.h, { art: b.art, front: b.front, tint: b.tint, roof: b.roof, play: b.play ? 1 : 0, ...(b.signs ? { signs: b.signs } : {}) });
  }
  /**
   * A stupa, 13 blocks across the feet of its steps: two terraces to walk round, a drum and a dome (STUPA, below). It is drawn whole by
   * render/art/stupa.ts. What comes back hangs its prayer flags, from under the parasol to a pole at each corner of the lower terrace.
   */
  stupa(x: number, y: number, name: string) {
    const { w } = this.c, G = this.G, { low, high, notch, stairs, run, drum, dome, crown } = STUPA, end = low + run, white = { mat: Mat.Whitewash, skinned: true };
    const box = (hx: number, hy: number, z1: number, cx = x, cy = y) => w.addSolid({ px: [cx - hx, cx + hx, cx + hx, cx - hx], py: [cy - hy, cy - hy, cy + hy, cy + hy], z0: G, z1, ...white });
    const ring = (r: number, n: number) => { const px: number[] = [], py: number[] = []; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; px.push(x + Math.cos(a) * r); py.push(y + Math.sin(a) * r); } return { px, py }; };
    for (const [half, z] of [[low, G + 1], [high, G + 2]]) for (const [p, q] of [[0, 2], [2, 0], [1, 1]]) box(half - p * notch, half - q * notch, z);
    for (let q = 0; q < 4; q++) {
      // the steps: one even climb, meeting the edge of each terrace at its top; and the two lions at their foot
      const ux = [1, 0, -1, 0][q], uy = [0, 1, 0, -1][q], P = (u: number, v: number): [number, number] => [x + ux * u - uy * v, y + uy * u + ux * v], hw = stairs + 0.16, c = [P(end, -hw), P(end, hw), P(high, hw), P(high, -hw)], [cx, cy] = P(end, 0);
      w.addSolid({ px: c.map(p => p[0]), py: c.map(p => p[1]), z0: G, z1: G, top: TOP_PLANE, a: -ux / run, b: -uy / run, cx, cy, mat: Mat.Stone, skinned: true });
      for (const s of [-1, 1]) { const [lx, ly] = P(end - 0.18, s * (stairs + 0.34)); box(0.2, 0.2, G + 0.95, lx, ly); }
    }
    w.addSolid({ ...ring(drum, 24), z0: G, z1: G + 3, ...white });
    w.addSolid({ ...ring(dome.r, 32), z0: G, z1: G + 3, top: TOP_DOME, cx: x, cy: y, r: dome.r, h: dome.h, ...white });
    const top = 3 + dome.h - 0.45 + crown.h; box(crown.half, crown.half, G + top);
    this.c.each({ x0: Math.floor(x - low), y0: Math.floor(y - low), x1: Math.ceil(x + low) - 1, y1: Math.ceil(y + low) - 1 }, (px, py) => { if (w.inb(px, py)) this.c.use[this.c.i2(px, py)] = USE.Built; });
    this.sh.deco('stupa', this.round(x, y, end, 0, top + 3.2), { x, y, z: G });
    const h = low - notch * 2; // (the square inside its stepped corners)
    w.zones.push({ type: 'place', name, x0: Math.floor(x - h), y0: Math.floor(y - h), x1: Math.ceil(x + h) - 1, y1: Math.ceil(y + h) - 1, l0: G, l1: Math.ceil(G + top + 3), params: { kind: 'stupa', cx: x, cy: y, top: G + top + 3, rTop: high, zTop: G + 2 } });
    return () => { for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + sx * (low - notch - 0.2), py = y + sy * (low - notch - 0.2); this.post(px, py, 0.06, 3.9, Mat.Timber); this.sh.flags(x + sx * 0.3, y + sy * 0.3, G + top + 2.2, px, py, G + 3.9, 13); } };
  }

  post(x: number, y: number, rad: number, h: number, mat: number, n = 8) {
    const px: number[] = [], py: number[] = [];
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; px.push(x + Math.cos(a) * rad); py.push(y + Math.sin(a) * rad); }
    this.c.w.addSolid({ px, py, z0: this.G, z1: this.G + h, mat, roof: true });
  }
  /** A market stall under its awning: a counter you can jump, railed so that a car cannot. */
  stall(r: Rect) {
    const { c, G } = this, { w } = c;
    w.zones.push({ type: 'deco', name: 'stall', x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: G, l1: G + 1, params: { kind: 'cover', art: 'stall' } });
    c.each(r, (x, y) => { w.set(x, y, G, Shape.Slab, Mat.Container, 2); c.use[c.i2(x, y)] = 3; for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx < r.x0 || nx > r.x1 || ny < r.y0 || ny > r.y1) w.setEdge(x, y, G, d, Edge.Low); } });
  }
  /** Asleep, and solid: what is drawn is laid closely over what is solid. */
  cow(x: number, y: number, h: number) {
    const ca = Math.cos(h), sa = Math.sin(h), q = [[-0.28, -0.11], [0.28, -0.11], [0.28, 0.11], [-0.28, 0.11]];
    this.c.w.addSolid({ px: q.map(([u, v]) => x + u * ca - v * sa), py: q.map(([u, v]) => y + u * sa + v * ca), z0: this.G, z1: this.G + 0.26, mat: Mat.Stone, roof: true, skinned: true });
    this.sh.deco('cow', { x0: x - 0.5, y0: y - 0.5, x1: x + 0.5, y1: y + 0.5, z0: this.G, z1: this.G + 0.6 }, { x, y, z: this.G, h });
  }
  /** An old tree with a stone seat all round it. */
  pipal(x: number, y: number) {
    const px: number[] = [], py: number[] = []; for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; px.push(x + Math.cos(a) * 1.2); py.push(y + Math.sin(a) * 1.2); }
    this.c.w.addSolid({ px, py, z0: this.G, z1: this.G + 0.5, mat: Mat.Stone, skinned: true }); this.post(x, y, 0.16, 3, Mat.Tree);
    this.sh.deco('pipal', this.round(x, y, 1.2, 0, 1), { x, y, z: this.G });
  }
  /** A water spout: a stone wall with three spouts, its tank on the side it faces (`h`). */
  hiti(x: number, y: number, h: number) {
    const ca = Math.cos(h), sa = Math.sin(h), q = [[-0.2, -1], [0.2, -1], [0.2, 1], [-0.2, 1]];
    this.c.w.addSolid({ px: q.map(([u, v]) => x + u * ca - v * sa), py: q.map(([u, v]) => y + u * sa + v * ca), z0: this.G, z1: this.G + 1, mat: Mat.Stone, roof: true, skinned: true });
    this.sh.deco('hiti', this.round(x, y, 1, 0, 1.3), { x, y, z: this.G, h });
  }
  /** An ornate old street lamp with four lanterns. */
  lamp(x: number, y: number) { this.c.w.addSolid({ px: [x - 0.1, x + 0.1, x + 0.1, x - 0.1], py: [y - 0.1, y - 0.1, y + 0.1, y + 0.1], z0: this.G, z1: this.G + 1.9, mat: Mat.Stone, roof: true, skinned: true }); this.sh.deco('lamp', this.round(x, y, 0.45, 0, 2.3), { x, y, z: this.G }); }
  /** A cafe table and its chairs, turned to `h`; every other one (`k`) under a sunshade. */
  cafe(x: number, y: number, h: number, k: number) {
    const ca = Math.cos(h), sa = Math.sin(h), put = (u: number, v: number, r: number, z: number) => { const q = [[-r, -r], [r, -r], [r, r], [-r, r]]; this.c.w.addSolid({ px: q.map(([a, b]) => x + (u + a) * ca - (v + b) * sa), py: q.map(([a, b]) => y + (u + a) * sa + (v + b) * ca), z0: this.G, z1: this.G + z, mat: Mat.Timber, roof: true, skinned: true }); };
    put(0, 0, 0.17, 0.28); for (const [u, v] of [[-0.34, 0], [0.34, 0], [0, 0.34]]) put(u, v, 0.09, 0.3);
    this.sh.deco('cafe', this.round(x, y, 0.65, 0, 1.4), { x, y, z: this.G, h, k });
  }
  /** Poles, and the wires strung from each to the next. */
  poles(pts: [number, number][]) {
    const G = this.G;
    pts.forEach(([x, y], i) => {
      this.post(x, y, 0.08, 3.4, Mat.Stone); this.sh.deco('pole', { x0: x - 0.4, y0: y - 0.4, x1: x + 0.4, y1: y + 0.4, z0: G + 2.4, z1: G + 3.5 }, { x, y, z: G + 3.4, k: i });
      if (i) { const [ax, ay] = pts[i - 1]; this.sh.deco('wires', this.along(ax, ay, x, y, 2.2, 3.5), { x0: ax, y0: ay, x1: x, y1: y, z: G + 3.2, k: i }); }
    });
  }
  /** A string of coloured lights over a street, from a roof edge at y0 to a post at y1. */
  lights(x: number, y0: number, y1: number, k: number) {
    const G = this.G; this.post(x, y1, 0.06, 3.1, Mat.Timber);
    this.sh.deco('lights', { x0: x - 0.1, y0: Math.floor(y0), x1: x + 0.1, y1: y1 + 0.08, z0: G + 2.3, z1: G + 3.2 }, { x0: x, y0, z0: G + 2.9, x1: x, y1, z1: G + 3.05, k });
  }
  /** A line of washing across a lane, from wall to wall. */
  washing(x0: number, y0: number, x1: number, y1: number, k: number) { this.sh.deco('washing', this.along(x0, y0, x1, y1, 2.2, 2.9), { x0, y0, z0: this.G + 2.85, x1, y1, z1: this.G + 2.8, k }); }
  /** A kite `z` blocks up, its string going down to somebody's roof. */
  kite(x: number, y: number, z: number, sx: number, sy: number, k: number) { this.sh.deco('kite', this.round(x, y, 0.8, z - 1, z + 0.5), { x, y, z: this.G + z, sx, sy, sz: this.G + 3.9, k }); }
}
