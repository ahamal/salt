// A wall to draw on, and the colours its parts are made of. In a file of its own, needing nothing but the shapes, because every drawing of a place uses it and blocks.ts
// in turn draws some of those places: were it in blocks.ts the files would go round in a ring, and a page that began anywhere but there would not start.
import * as THREE from 'three';
import type { Build } from './art/shapes';
import { PAL } from './art/palette';

export const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, DARK = 0x2b2f33, DOOR = 0x2a190e, GRAVEL = 0x7d7a73, TAR = 0x3f4247, METAL = 0x9aa7ad, WHITE = 0xf2efe6, STONE = 0xcfc8b8, STEP = 0x9e958a, IRON = 0x24282d;
export const LIT = PAL.windowLit;
export const tone = (c: number, k: number) => { const q = new THREE.Color(c); return new THREE.Color(Math.min(1, q.r * k), Math.min(1, q.g * k), Math.min(1, q.b * k)).getHex(); };
/** Doors are drawn this much smaller than they were first sized: people are four-fifths the size they were (sim/tuning.ts SIZE), and a door is as big as the people who use it. */
export const DOOR_K = 0.82;
export type P3 = [number, number, number];

/**
 * A wall seen from outside: `a` runs along it from its left end, `y` up from its foot, `o` out from its face.
 * Everything a front is made of is laid in these three, so one piece of drawing serves all four sides.
 */
export class Fr {
  constructor(readonly b: Build, readonly lit: Build, readonly ox: number, readonly oy: number, readonly oz: number, readonly ux: number, readonly uz: number, readonly nx: number, readonly nz: number) {}
  /**
   * A front drawn at a size of its own: `sa` along and `sy` up are how big one unit of the drawing is, in blocks (the same
   * number, so nothing is stretched). Where the storeys so drawn do not come to the wall's full height, what is left is
   * `lift`: a plain band of wall over the ground floor, with everything from the first floor up (y from liftAt) raised by it.
   */
  sa = 1; sy = 1; lift = 0; liftAt = 0.955;
  wx(a: number, o: number) { return this.ox + this.ux * a * this.sa + this.nx * o; }
  wz(a: number, o: number) { return this.oz + this.uz * a * this.sa + this.nz * o; }
  Y(y: number) { return this.oy + y * this.sy + (this.lift && y >= this.liftAt ? this.lift : 0); }
  /** Four corners, anticlockwise as seen from the side they face. */
  g(p0: P3, p1: P3, p2: P3, p3: P3, c: number, t = 1, bb = this.b) {
    bb.quad(this.wx(p0[0], p0[2]), this.Y(p0[1]), this.wz(p0[0], p0[2]), this.wx(p1[0], p1[2]), this.Y(p1[1]), this.wz(p1[0], p1[2]), this.wx(p2[0], p2[2]), this.Y(p2[1]), this.wz(p2[0], p2[2]), this.wx(p3[0], p3[2]), this.Y(p3[1]), this.wz(p3[0], p3[2]), c, t);
  }
  /** A flat rectangle on the wall, `o` proud of it. */
  q(a0: number, y0: number, a1: number, y1: number, o: number, c: number, t = 1, bb = this.b) { this.g([a0, y0, o], [a1, y0, o], [a1, y1, o], [a0, y1, o], c, t, bb); }
  /** The same by its middle and size. */
  p(a: number, y: number, sw: number, sh: number, c: number, o: number, bb = this.b) { this.q(a - sw / 2, y - sh / 2, a + sw / 2, y + sh / 2, o, c, 1, bb); }
  /** Something that stands out from the wall and is seen from above: its face, its top and its two ends. `ext` carries it round the corners of the block. */
  ledge(a0: number, a1: number, y0: number, y1: number, o: number, c: number, ext = false, o0 = 0) {
    if (ext) { a0 -= o / this.sa; a1 += o / this.sa; }
    this.q(a0, y0, a1, y1, o, c);
    this.g([a0, y1, o0], [a0, y1, o], [a1, y1, o], [a1, y1, o0], c);
    this.g([a1, y0, o0], [a1, y1, o0], [a1, y1, o], [a1, y0, o], c);
    this.g([a0, y0, o0], [a0, y0, o], [a0, y1, o], [a0, y1, o0], c);
  }
  /** A box, by its middle and its sizes along, up and out. */
  box(a: number, y: number, o: number, sa: number, sy: number, so: number, c: number, t = 1) {
    if (Math.abs(this.ux * this.uz) > 1e-6) { this.b.box(sa * this.sa, sy * this.sy, so, this.wx(a, o), this.Y(y), this.wz(a, o), c, { ry: Math.atan2(-this.uz, this.ux), tone: t }); return; } // (a wall at an angle)
    this.b.box(Math.abs(this.ux) * sa * this.sa + Math.abs(this.nx) * so, sy * this.sy, Math.abs(this.uz) * sa * this.sa + Math.abs(this.nz) * so, this.wx(a, o), this.Y(y), this.wz(a, o), c, t === 1 ? undefined : { tone: t });
  }
  /** A thin straight stroke on the wall from one point to another. */
  line(a0: number, y0: number, a1: number, y1: number, th: number, o: number, c: number) {
    const L = Math.hypot(a1 - a0, y1 - y0) || 1, px = (-(y1 - y0) / L) * th / 2, py = ((a1 - a0) / L) * th / 2;
    this.g([a0 - px, y0 - py, o], [a1 - px, y1 - py, o], [a1 + px, y1 + py, o], [a0 + px, y0 + py, o], c);
  }
  /** A flat disc on the wall. */
  disc(a: number, y: number, r: number, o: number, c: number, n = 12) {
    for (let i = 0; i < n; i++) { const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2; const p1: P3 = [a + Math.cos(t0) * r, y + Math.sin(t0) * r, o], p2: P3 = [a + Math.cos(t1) * r, y + Math.sin(t1) * r, o]; this.g([a, y, o], p1, p2, p2, c); }
  }

  // ---- the lab's parts (src/render/art/buildings.ts), laid as faces
  /** A tall sash window under a stone lintel, on a stone sill. */
  sash(a: number, y: number, on: boolean, ac: boolean, trim = STONE, arch = false, lintel = true) {
    this.p(a, y, 0.42, 0.54, GLASS, 0.03); this.p(a, y + 0.02, 0.42, 0.03, trim, 0.045);
    if (lintel) this.ledge(a - 0.29, a + 0.29, y + 0.275, y + 0.365, 0.05, trim);
    this.ledge(a - 0.28, a + 0.28, y - 0.33, y - 0.27, 0.075, trim);
    if (arch) { this.p(a, y + 0.36, 0.12, 0.17, trim, 0.065); for (const s of [-1, 1]) this.p(a + s * 0.245, y, 0.05, 0.54, trim, 0.045); }
    if (ac) this.box(a, y - 0.17, 0.09, 0.34, 0.2, 0.18, METAL);
    if (on) this.p(a, y + 0.155, 0.42, 0.23, LIT, 0.036, this.lit);
  }
  /** A window in a paler frame with a sill, and a bar down it. */
  win(a: number, y: number, wd: number, ht: number, rim: number, on: boolean, bars = true, sill = true) {
    this.p(a, y, wd + 0.1, ht + 0.1, rim, 0.022); this.p(a, y, wd, ht, GLASS, 0.034);
    if (bars) this.p(a, y, 0.03, ht, rim, 0.046);
    if (sill) this.ledge(a - wd / 2 - 0.08, a + wd / 2 + 0.08, y - ht / 2 - 0.075, y - ht / 2 - 0.025, 0.07, rim);
    if (on) this.p(a, y, wd, ht, LIT, 0.04, this.lit);
  }
  /** A door at street level: a leaf in a frame, a light over it, a step. */
  door(a: number, c: number, rim: number, o: { wd?: number; ht?: number; fan?: boolean; hood?: boolean; pane?: boolean } = {}) {
    const wd = (o.wd ?? 0.5) * DOOR_K, ht = (o.ht ?? 0.78) * DOOR_K, fan = o.fan !== false;
    this.p(a, (ht + (fan ? 0.16 : 0.04)) / 2, wd + 0.12, ht + (fan ? 0.16 : 0.04), rim, 0.026); this.p(a, ht / 2, wd, ht, c, 0.04);
    this.p(a + wd / 2 - 0.08, ht * 0.5, 0.03, 0.06, PAL.brass, 0.052);
    if (o.pane) this.p(a, ht * 0.66, wd * 0.56, ht * 0.4, GLASS_PALE, 0.052);
    if (fan) this.p(a, ht + 0.075, wd, 0.09, GLASS_PALE, 0.04);
    if (o.hood) { this.ledge(a - wd / 2 - 0.17, a + wd / 2 + 0.17, ht + 0.17, ht + 0.24, 0.2, STONE); for (const s of [-1, 1]) this.box(a + s * (wd / 2 + 0.08), ht + 0.09, 0.06, 0.08, 0.16, 0.12, STONE); }
    this.box(a, 0.025, 0.11, wd + 0.3, 0.05, 0.22, STEP);
  }
  /** A pair of doors with a light over them and a lamp each side: the way in to a public building. */
  doors(a: number, c: number, rim: number) {
    const D = DOOR_K;
    this.p(a, 0.47 * D, 1.02 * D, 0.94 * D, rim, 0.026);
    for (const s of [-1, 1]) { this.p(a + s * 0.21 * D, 0.4 * D, 0.4 * D, 0.8 * D, c, 0.04); this.p(a + s * 0.21 * D, 0.52 * D, 0.24 * D, 0.36 * D, GLASS_PALE, 0.052); this.p(a + s * 0.05 * D, 0.38 * D, 0.03, 0.12 * D, PAL.brass, 0.058); }
    this.p(a, 0.87 * D, 0.82 * D, 0.09 * D, GLASS_PALE, 0.04);
    for (const s of [-1, 1]) { this.box(a + s * 0.66 * D, 0.7 * D, 0.04, 0.05, 0.05, 0.08, DARK); this.box(a + s * 0.66 * D, 0.79 * D, 0.05, 0.09, 0.14, 0.1, 0xfff2c0); }
    this.box(a, 0.025, 0.14, 1.5 * D, 0.05, 0.28, STEP);
  }
  /** A sloping awning over a shop: high at the wall, low at its outer edge, plain or striped, with a valance. */
  awning(a0: number, a1: number, y: number, out: number, c: number, striped: boolean) {
    const n = striped ? Math.max(2, Math.round((a1 - a0) / 0.3)) : 1, yh = y + 0.16;
    for (let i = 0; i < n; i++) { const b0 = a0 + ((a1 - a0) * i) / n, b1 = a0 + ((a1 - a0) * (i + 1)) / n, cc = i % 2 ? WHITE : c; this.g([b0, yh, 0.02], [b0, y, out], [b1, y, out], [b1, yh, 0.02], cc); this.q(b0, y - 0.07, b1, y, out, cc, 0.86); }
    this.g([a1, y - 0.07, 0.02], [a1, yh, 0.02], [a1, y, out], [a1, y - 0.07, out], c, 0.8); this.g([a0, y - 0.07, 0.02], [a0, y - 0.07, out], [a0, y, out], [a0, yh, 0.02], c, 0.8);
  }
  /** A shop's front between a0 and a1: its window with bars down it, and its door with a pane in it at one end. */
  shopFront(a0: number, a1: number, c: number, rim: number, doorAtEnd: boolean) {
    const dx = doorAtEnd ? a1 - 0.3 : a0 + 0.3, w0 = doorAtEnd ? a0 + 0.1 : a0 + 0.6, w1 = doorAtEnd ? a1 - 0.6 : a1 - 0.1;
    this.q(w0 - 0.05, 0.16, w1 + 0.05, 0.86, 0.022, rim); this.q(w0, 0.21, w1, 0.81, 0.034, GLASS); this.q(w0, 0.21, w1, 0.81, 0.04, LIT, 1, this.lit);
    for (let i = 1, m = Math.max(1, Math.round((w1 - w0) / 0.7)); i < m; i++) this.p(w0 + ((w1 - w0) * i) / m, 0.51, 0.03, 0.6, rim, 0.046);
    this.p(dx, 0.41 * DOOR_K, 0.4 * DOOR_K, 0.82 * DOOR_K, tone(c, 0.55), 0.034); this.p(dx, 0.55 * DOOR_K, 0.26 * DOOR_K, 0.3 * DOOR_K, GLASS_PALE, 0.046);
    this.q(dx - 0.2 * DOOR_K, 0.82 * DOOR_K, dx + 0.2 * DOOR_K, 0.86, 0.03, rim); // (the frame carries on over the door to the head of the window beside it)
    this.box(dx, 0.02, 0.09, 0.56, 0.04, 0.18, STEP);
  }
  /** The board over a shop: a coloured board with a row of pale letters. */
  nameBoard(a0: number, a1: number, y: number, c: number, letters: number) {
    this.ledge(a0, a1, y - 0.13, y + 0.13, 0.05, c);
    for (let i = 0; i < letters; i++) this.p((a0 + a1) / 2 + (i - (letters - 1) / 2) * 0.17, y, 0.1, 0.13, WHITE, 0.062);
  }
  /** A roller door, down. */
  roller(a: number, wd: number, ht: number, rim: number, c = 0x3a3f45) {
    this.q(a - wd / 2 - 0.06, 0, a + wd / 2 + 0.06, ht + 0.06, 0.022, rim); this.q(a - wd / 2, 0, a + wd / 2, ht, 0.034, c);
    for (let y = 0.18; y < ht - 0.05; y += 0.18) this.q(a - wd / 2, y, a + wd / 2, y + 0.025, 0.046, 0x55606a);
  }
}
