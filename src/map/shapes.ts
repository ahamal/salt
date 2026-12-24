// Small stamps for any map: a wayside shrine, a line of prayer flags, and the record that says how something merely drawn is drawn (deco). Each is
// laid through the City and leaves a zone saying what it is. A shrine is built to last: no glass, no rails, nothing that breaks, and no building
// id, so the passes that put ladders, roof steps and pickups on buildings leave it alone.
import { Shape, Mat } from '../sim/world';
import { City, Rect, USE } from './city';

export class Shapes {
  constructor(private c: City) {}
  private get w() { return this.c.w; }
  private own(x: number, y: number, use = USE.Built) { if (this.w.inb(x, y)) this.c.use[this.c.i2(x, y)] = use; }
  private place(kind: string, name: string, r: Rect, l0: number, l1: number, more: Record<string, number | string> = {}) {
    this.w.zones.push({ type: 'place', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0, l1, params: { kind, ...more } });
  }
  /** Something drawn and never collided with. Its box is what the audit checks is out of reach. */
  deco(kind: string, box: { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number }, p: Record<string, number | string> = {}) {
    this.w.zones.push({ type: 'deco', name: kind, x0: Math.floor(box.x0), y0: Math.floor(box.y0), x1: Math.floor(box.x1 - 1e-6), y1: Math.floor(box.y1 - 1e-6), l0: Math.floor(box.z0), l1: Math.floor(box.z1), params: { kind, bx0: box.x0, by0: box.y0, bx1: box.x1, by1: box.y1, bz0: box.z0, bz1: box.z1, ...p } });
  }
  /** A wayside shrine: a small white stupa one block square on a stone step. */
  shrine(x: number, y: number, name = 'Shrine') {
    const w = this.w, z = this.c.base[this.c.i2(x, y)];
    w.set(x, y, z, Shape.Cube, Mat.Whitewash); this.c.clearAbove(x, y, z + 1); this.own(x, y);
    this.deco('spire', { x0: x + 0.2, y0: y + 0.2, x1: x + 0.8, y1: y + 0.8, z0: z + 1, z1: z + 2.3 }, { x: x + 0.5, y: y + 0.5, z: z + 1, h: 1.3, r: 0.3, dome: 1 });
    this.place('shrine', name, { x0: x, y0: y, x1: x, y1: y }, z, z + 2);
  }

  /** A line of prayer flags on a sagging string between two points. */
  flags(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.5))) {
    const sag = Math.min(0.8, Math.hypot(x1 - x0, y1 - y0) * 0.035);
    this.deco('flags', { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1) + 0.01, y1: Math.max(y0, y1) + 0.01, z0: Math.min(z0, z1) - sag - 0.3, z1: Math.max(z0, z1) }, { x0, y0, z0, x1, y1, z1, n, sag });
  }
}
