// The game's buildings: the one place they are drawn (with kathmandu.ts for that city's). The lab
// shows these same ones (sample.ts). The simulation knows a building as a stack of solid cells;
// this draws each one fitted exactly to those cells: every wall that shows is skinned storey by storey and bay by
// bay (a cell is a bay, a level is a storey) with a plinth, windows in frames with sills and
// lintels, a door on the street, shop fronts, courses, a cornice, a parapet, and on roofs that
// are out of play the lab's roof furniture. Landmarks are drawn each for itself.
//
// A map says what each block is with a 'deco' zone of kind 'block' (maps/saltmarsh2.ts); blocks
// that have no record are given one from where they stand and how high they are.
//
// Rules kept here (docs/archive/ART_DIRECTION.md 17): nothing drawn stands more than a quarter of a
// block out from the solid unless it is well over head height; doors are at street level; a
// roof in play carries nothing but paint; where two colours share a face one is at least 0.012
// proud of the other.
import * as THREE from 'three';
import type { GameMap } from '../sim/gamemap';
import { World, Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { Build } from './art/shapes';
import { PAL } from './art/palette';
import { roofPart, WALLS } from './art/buildings';
import { brickFaces } from './art/props';
import { board } from './art/street';
import { isHouse, drawHouse } from './houses';
import { drawChowk } from './chowk';
import { drawDhara } from './dhara';
import { drawMandap } from './mandap';
import { drawAson } from './ason';
import { newari, concrete, tiledRoof, TILES, PAINT } from './kathmandu';

const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, DARK = 0x2b2f33, DOOR = 0x2a190e, GRAVEL = 0x7d7a73, TAR = 0x3f4247, METAL = 0x9aa7ad, WHITE = 0xf2efe6, STONE = 0xcfc8b8, STEP = 0x9e958a, IRON = 0x24282d;
const TRIM = 0xd9d2c4, CONC = 0xa9a59c, YELLOW = 0xd8b400, RED = 0xc0392b, TEAL = 0x16a085, LIT = PAL.windowLit;
const tone = (c: number, k: number) => { const q = new THREE.Color(c); return new THREE.Color(Math.min(1, q.r * k), Math.min(1, q.g * k), Math.min(1, q.b * k)).getHex(); };
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** A number from 0 to 1 settled by where something is, so that it is the same every time. */
const hsh = (a: number, b: number, c = 0, d = 0) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35) ^ Math.imul(d | 0, 0x27d4eb2f)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const pickH = <T,>(a: T[], h: number) => a[Math.min(a.length - 1, Math.floor(h * a.length))];

type CutMat = <T extends THREE.Material>(m: T) => T;
type P3 = [number, number, number];

export interface Rec {
  id: number; name: string; art: string; place: string; sign: string; storeys: number; front: number; play: boolean; seed: number;
  x0: number; y0: number; x1: number; y1: number; base: number;
  /** Kathmandu's houses (render/kathmandu.ts): the colour, by its number; how it is roofed ('x' or 'y' the way a tiled ridge runs, 'ring' round a court, 'flat'); its signs. */
  tint: number; roof: string; signs: string[];
  /** 0 nowhere in particular, 1 Old Town, 2 Glass Row, 3 Docklands, 4 Boardwalk. */
  quarter: number;
  /** A shed you can go into (a body shop, a depot): its roof is a slab the simulation makes of another stuff, and is drawn here with the walls. */
  hollow?: boolean;
}
/** A stretch of wall that shows: `n` cells along one side, from storey k0 up to k1, starting at cell (x, y) and running to the right as seen from outside. */
/** Doors are drawn this much smaller than they were first sized: people are four-fifths the size they were (sim/tuning.ts SIZE), and a door is as big as the people who use it. */
const DOOR_K = 0.82;
export interface Run { rec: Rec; d: number; x: number; y: number; n: number; k0: number; k1: number; inside: boolean; top: boolean; front: boolean; sign: boolean; blank: boolean[]; /** For a wall at any angle (houses.ts): how high what stands against each bay is; and where along it its gable comes to a point, and how high. */ cover?: number[]; ridge?: [number, number] }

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

// ------------------------------------------------------------------------------------------------ what each kind of block is dressed in
interface Style {
  /** The wall colour of each house along a front. */
  walls: number[]; brick: (c: number) => boolean;
  /** How many bays make a house (each house takes its own wall colour and its own door); 0: the whole wall is one. */
  houseW: number;
  low: number; plinth: number; trim: number;
  up: 'sash' | 'frame' | 'arch' | 'ribbon' | 'none';
  /** The ground floor on the street side. */
  ground: 'door' | 'doors' | 'shops' | 'glass' | 'rooms' | 'plain';
  corn: number; cornH: number; cornOut: number; brackets: boolean;
  courses: 'first' | 'all' | 'none';
  ac: number; joints: boolean; timber: boolean; hood: boolean; escape: boolean;
  doorC: number[]; cop: number; roof: number; things: string[];
  stripe?: number; signBg: number; signLit: boolean;
  extra?: (f: Fr, r: Run, doorA: number, H: number) => void;
}
const OLD_BRICK = [0xa8553f, 0x9a4a38, 0xb0603f, 0x8a4a36, 0xb07d62, 0x8a6f5a];
const isBrick = (c: number) => OLD_BRICK.includes(c) || c === 0xa58a6c || c === 0xa3856c || c === 0xb9704f;
const ACCENTS = [0x7a1f1f, 0x1e5631, 0x1b4f72, 0x5d4037, 0x2c3e50];
const BASE: Style = {
  walls: [0xb9a48c], brick: isBrick, houseW: 0, low: 0x8a8378, plinth: 0.16, trim: STONE, up: 'frame', ground: 'door', corn: TRIM, cornH: 0.1, cornOut: 0.08, brackets: false,
  courses: 'first', ac: 0, joints: false, timber: false, hood: false, escape: false, doorC: ACCENTS, cop: 0xa9a294, roof: TAR, things: ['air', 'vents', 'skylight', 'aerial'], signBg: DARK, signLit: false,
};

function styleOf(rec: Rec): Style {
  const pale = [0xcfc8ba, 0xd2cbbd, 0xdfe6e9], sea = [0xf5e6a3, 0x9fe0c8, 0xa5d4f0, 0xf7c59f, 0xf2efe6];
  const key = rec.art === 'hall' ? rec.place : rec.art;
  switch (key) {
    case 'tenement':
      // a New York walk-up: red brick, sash windows under stone lintels, a heavy dark cornice on brackets, a water tank on the roof
      return { ...BASE, walls: rec.quarter === 4 ? sea : rec.quarter === 2 ? pale : OLD_BRICK.slice(0, 5), houseW: 4, up: 'sash', corn: pickH([0x3a2a1c, 0x2b2f33, 0x4a3524], hsh(rec.seed, 3)), cornH: 0.14, cornOut: 0.12, brackets: true, ac: 0.28, escape: true, things: ['tank', 'hut', 'vents', 'skylight', 'aerial', 'tank'], timber: rec.quarter === 4 };
    case 'townhouse':
      return { ...BASE, walls: rec.quarter === 4 ? sea : [0xa8553f, 0xc2b280, 0x9c8f86, 0xb07d62, 0x8a6f5a, 0xb9a48c], houseW: 3, up: 'frame', corn: 0x3f352e, cornH: 0.12, cornOut: 0.11, brackets: true, courses: 'all', hood: true, things: ['chimney', 'skylight', 'aerial', 'chimney'], timber: rec.quarter === 4 };
    case 'shops':
      return rec.quarter === 2
        ? { ...BASE, walls: pale, houseW: 3, ground: 'shops', low: 0x8f959b, corn: TRIM, cornH: 0.12, cornOut: 0.1, courses: 'all', things: ['air', 'skylight', 'vents', 'air', 'dish'], cop: 0xbdb7aa }
        : { ...BASE, walls: [0xb9a48c, 0xc2b280, 0xa8553f, 0x9c8f86, 0xb07d62], houseW: 2, ground: 'shops', low: 0x6f675e, corn: 0xcfc6b4, cornH: 0.1, cornOut: 0.09, things: ['air', 'vents', 'skylight', 'aerial', 'dish'] };
    case 'diner':
      // a cafe: one floor, glass along the street, bands in an awning colour
      return { ...BASE, walls: [pickH([0xf5e6a3, 0xf2efe6, 0xe8d9b0], hsh(rec.seed, 5))], ground: 'glass', low: tone(pickH(PAL.awning.slice(0, 4), hsh(rec.seed, 6)), 0.7), corn: tone(pickH(PAL.awning.slice(0, 4), hsh(rec.seed, 6)), 0.7), cornH: 0.09, cornOut: 0.1, things: ['vents', 'air', 'skylight'], signBg: pickH(PAL.awning.slice(0, 4), hsh(rec.seed, 6)) };
    case 'office':
      // (the stone-grid office; the two glass ones are drawn for themselves)
      return { ...BASE, walls: [pickH(pale, hsh(rec.seed, 7))], up: 'frame', ground: 'doors', low: 0x9a958c, plinth: 0.2, corn: TRIM, cornH: 0.14, cornOut: 0.12, courses: 'all', doorC: [0x3a2a1c], cop: 0xbdb7aa, things: ['air', 'air', 'hut', 'vents', 'aerial', 'dish'] };
    case 'police':
      return { ...BASE, walls: [0xa58a6c], up: 'sash', ground: 'doors', trim: TRIM, corn: TRIM, cornOut: 0.1, doorC: [0x1f3a6b], things: ['aerial', 'air', 'vents', 'hut'], signBg: 0x1f4fd8, signLit: true,
        extra: (f, r, a) => { if (a < 0) return; for (const s of [-1, 1]) { f.box(a + s * 0.9, 0.62, 0.05, 0.06, 0.1, 0.1, IRON); f.box(a + s * 0.9, 0.76, 0.07, 0.16, 0.2, 0.14, 0x2255ff); } } };
    case 'cityhall':
      return { ...BASE, walls: [0xb9a48c], up: 'arch', ground: 'doors', trim: TRIM, corn: TRIM, cornH: 0.12, cornOut: 0.12, joints: true, plinth: 0.2, doorC: [0x3a2a1c], cop: 0xc4bba8, things: ['air', 'skylight', 'vents'], signBg: 0x2471a3, signLit: true,
        extra: (f, r, a, H) => {
          if (a < 0 || H < 3) return; // (on two storeys the name board is where the balcony would be)
          // a shallow balcony over the door, on brackets, with an iron rail
          f.ledge(a - 0.85, a + 0.85, 1.02, 1.08, 0.22, TRIM); for (const s of [-1, 1]) f.box(a + s * 0.7, 0.95, 0.08, 0.08, 0.14, 0.16, TRIM);
          f.box(a, 1.4, 0.2, 1.7, 0.03, 0.03, IRON); for (let x = -0.84; x <= 0.85; x += 0.21) f.box(a + x, 1.24, 0.2, 0.02, 0.32, 0.02, IRON);
        } };
    case 'bank':
      return { ...BASE, walls: [0xcfc8ba], up: 'arch', ground: 'doors', trim: TRIM, corn: TRIM, cornH: 0.12, cornOut: 0.12, joints: true, plinth: 0.2, doorC: [0x6b4a1c], cop: 0xc9c2b4, things: ['air', 'vents', 'skylight'], signBg: 0x1e6b3a, signLit: true,
        extra: (f, r, a, H) => {
          if (a < 0 || H < 2) return;
          // four flat columns the height of the front, carrying a beam and a low gable: a portico pressed against the wall
          const top = Math.min(H - 0.3, 2.2);
          for (const x of [-1.9, -0.95, 0.95, 1.9]) { f.ledge(a + x - 0.13, a + x + 0.13, 0.2, top, 0.1, STONE); f.ledge(a + x - 0.17, a + x + 0.17, top - 0.1, top, 0.13, TRIM); f.ledge(a + x - 0.17, a + x + 0.17, 0.2, 0.3, 0.13, TRIM); }
          f.ledge(a - 2.15, a + 2.15, top, top + 0.34, 0.14, STONE); f.ledge(a - 2.2, a + 2.2, top + 0.34, top + 0.39, 0.18, TRIM);
          if (H - top > 0.9) f.g([a - 2.1, top + 0.39, 0.1], [a + 2.1, top + 0.39, 0.1], [a, top + 0.85, 0.1], [a, top + 0.85, 0.1], STONE);
        } };
    case 'motel':
      return { ...BASE, walls: [0xf7c59f], up: 'frame', ground: 'rooms', trim: 0xfff4e4, corn: TEAL, cornH: 0.1, cornOut: 0.14, courses: 'all', low: 0xc9a27e, doorC: [TEAL, RED], cop: 0xe9dcc8, roof: GRAVEL, things: ['air', 'vents', 'solar', 'dish'], signBg: TEAL, signLit: true };
    case 'gas':
      return { ...BASE, walls: [0xf2efe6], ground: 'glass', low: 0x9a9da1, corn: RED, cornH: 0.12, cornOut: 0.06, stripe: RED, courses: 'none', things: ['air', 'vents'], signBg: RED, signLit: true };
    case 'flats':
      return { ...BASE, walls: WALLS.flats, houseW: 5, up: 'frame', corn: TRIM, cornH: 0.1, cornOut: 0.08, roof: GRAVEL, things: ['hut', 'tank', 'air', 'vents', 'aerial', 'dish', 'solar', 'skylight'] };
  }
  return { ...BASE };
}

/** Brick, or a plain colour, on a stretch of wall. */
function paint(f: Fr, a0: number, a1: number, y0: number, y1: number, c: number, brick: boolean, seed: number) {
  if (brick) brickFaces((b0, z0, b1, z1, out, cc, t) => f.q(b0, z0, b1, z1, out, cc, t), a0, a1, y0, y1, c, seed);
  else f.q(a0, y0, a1, y1, 0, c);
}

/** A wall in the manner of the lab's brick and stone buildings: walk-ups, townhouses, shops, halls. */
function masonry(f: Fr, r: Run, s: Style, text: (f: Fr, t: string, a: number, y: number, o: number, w: number, h: number, bg: number, fg: number, lit: boolean) => void) {
  const rec = r.rec, n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, front = r.front && street;
  const m = s.houseW ? Math.max(1, Math.round(n / s.houseW)) : 1, cutAt = (j: number) => Math.round((j * n) / m);
  const lights = (i: number, k: number) => hsh(r.x + i * DIRY[r.d] * -1 + r.d * 57, r.y + i * DIRX[r.d] + 13, k, rec.seed) < 0.4;
  const open = (i: number) => i >= 0 && i < n && !r.blank[i];
  let doorA = -1;
  /** A hall with a balcony over its door carries its name high on the front, in place of the top floor's middle windows. */
  const highSign = r.sign && !!rec.sign && front && rec.place === 'cityhall' && r.k0 === 0 && H >= 3;
  const midSign = r.sign && !!rec.sign && front && !highSign && s.ground !== 'shops' && rec.place !== 'bank' && r.k0 === 0 && H >= 2;
  /** On a parade of shops, the house in the middle carries the parade's name on a deep board in place of its first-floor windows, clear of the awning. */
  const signSpan = m >= 4 && n / m < 3 ? 2 : 1, signHouse = r.sign && !!rec.sign && front && s.ground === 'shops' && H >= 2 ? Math.floor((m - signSpan) / 2) : -1;
  /** Does a course run along the floor line under storey k of this wall? (Never on a wall of sash or arched windows: they have lintels and sills, and a course between the two is a third bar in a third of a block.) */
  const courseAt = (k: number) => k >= 1 && s.up !== 'sash' && s.up !== 'arch' && s.courses !== 'none' && !(front && s.ground === 'shops') && !(s.courses === 'first' && r.k0 + k !== 1);
  const putWin = (a: number, y: number, i: number, k: number, upper: boolean) => {
    const on = lights(i, k);
    // One level member between two rows of windows, and no more: under the cornice a window has no lintel of
    // its own (the cornice is its lintel), and where a course runs along the floor line a window has no sill (the course is its sill).
    const under = r.top && k === H - 1;
    if (s.up === 'sash') f.sash(a, y, on, upper && front && hsh(r.x + i, r.y - i, k, 91) < s.ac, s.trim, false, !under);
    else if (s.up === 'arch') f.sash(a, y, on, false, s.trim, true, !under);
    else if (s.up === 'frame' || s.up === 'none' || s.up === 'ribbon') f.win(a, y + (upper ? 0 : 0.02), 0.44, upper ? 0.56 : 0.6, s.trim, on, true, !courseAt(k));
  };
  for (let j = 0; j < m; j++) {
    const a0 = cutAt(j), a1 = cutAt(j + 1), len = a1 - a0;
    if (len <= 0) continue;
    const cx = r.x + (r.d === 2 ? a0 : r.d === 0 ? -a0 : 0), cy = r.y + (r.d === 3 ? a0 : r.d === 1 ? -a0 : 0);
    const wall = pickH(s.walls, hsh(cx, cy, rec.seed, 1)), brick = s.brick(wall) && !s.timber, rim = brick || s.joints ? s.trim : tone(wall, 1.16);
    const shopC = PAL.awning[Math.floor(hsh(cx, cy, rec.seed, 2) * 4)], shop = front && s.ground === 'shops';
    paint(f, a0, a1, shop ? 1 : 0, H, wall, brick, cx * 31 + cy);
    if (s.timber) for (let y = 0.125; y < H - 0.2; y += 0.125) f.q(a0, y, a1, y + 0.014, 0.012, wall, 0.86);     // boards laid one over the next
    if (s.joints && street) for (let y = 0.37; y < 0.95; y += 0.2) f.q(a0, y, a1, y + 0.014, 0.012, wall, 0.84);   // the joints of big stones on the ground floor
    if (j > 0 && s.houseW) f.q(a0 - 0.03, 0, a0 + 0.03, j > signHouse && j < signHouse + signSpan ? 1.08 : H - s.cornH, 0.06, IRON);                                   // a rainwater pipe between one house and the next
    if (s.stripe !== undefined) f.q(a0, H - 0.3, a1, H - 0.18, 0.024, s.stripe);
    // ---- the ground floor on the street
    const taken = new Set<number>();
    if (shop) {
      f.q(a0, 0, a1, 1, 0, s.low); f.ledge(a0, a1, 0.98, 1.03, 0.04, rim);
      f.shopFront(a0 + 0.08, a1 - 0.08, shopC, tone(s.low, 1.5), hsh(cx, cy, 5) < 0.5);
      f.q(a0, 0, a0 + 0.07, 0.98, 0.03, s.low, 0.8); f.q(a1 - 0.07, 0, a1, 0.98, 0.03, s.low, 0.8);
      f.awning(a0 + 0.1, a1 - 0.1, 0.9, 0.36, shopC, hsh(cx, cy, 6) < 0.5);
      if (H > 1 && !(r.sign && rec.sign && (signHouse >= 0 ? j >= signHouse && j < signHouse + signSpan : j === Math.floor(m / 2)))) f.nameBoard(a0 + 0.12, a1 - 0.12, 1.17, tone(shopC, 0.6), 3 + Math.floor(hsh(cx, cy, 7) * 3) + (len > 2 ? 2 : 0));
      for (let i = a0; i < a1; i++) taken.add(i);
    } else if (front && s.ground === 'glass') {
      // a glazed front: tall panes between thin posts on a low base, and a pair of doors in the middle
      const g0 = a0 + 0.4, g1 = a1 - 0.4, mid = (g0 + g1) / 2, np = Math.max(1, Math.round((g1 - g0) / 0.7));
      if (g1 - g0 > 0.5) {
        f.q(g0, 0.14, g1, 0.9, 0.03, GLASS_PALE); f.q(g0, 0.14, g1, 0.9, 0.036, LIT, 1, f.lit); f.q(g0 - 0.05, 0.9, g1 + 0.05, 0.95, 0.045, rim); f.q(g0, 0.74, g1, 0.77, 0.042, rim);
        for (let i = 0; i <= np; i++) f.p(g0 + ((g1 - g0) * i) / np, 0.52, 0.05, 0.76, rim, 0.048);
        if (g1 - g0 > 1.4) { const D = DOOR_K; f.p(mid, 0.42 * D, 0.9 * D, 0.84 * D, GLASS, 0.056); f.p(mid, 0.42 * D, 0.03, 0.84 * D, rim, 0.066); for (const q of [-1, 1]) f.p(mid + q * 0.47 * D, 0.42 * D, 0.05, 0.84 * D, DARK, 0.066); f.p(mid, 0.865 * D, 0.99 * D, 0.05, DARK, 0.066); f.box(mid, 0.02, 0.1, 1.2, 0.04, 0.2, STEP); doorA = mid; }
      }
      for (let i = a0; i < a1; i++) taken.add(i);
    } else if (front && s.ground === 'rooms') {
      // a motel: each room a door and a window
      for (let i = a0; i < a1; i++) { taken.add(i); if (!open(i)) continue; f.door(i + 0.3, s.doorC[i % s.doorC.length], s.trim, { wd: 0.4, ht: 0.8, fan: false }); f.win(i + 0.74, 0.56, 0.34, 0.4, s.trim, lights(i, 0), false); }
    } else if (front && (s.ground === 'door' || s.ground === 'doors')) {
      const dc = pickH(s.doorC, hsh(cx, cy, rec.seed, 8));
      if (s.ground === 'doors') {
        // one way in, in the middle of the front
        if (j === 0 && m === 1 && n >= 2) {
          let a = n / 2; if (!open(Math.floor(a - 0.01)) || !open(Math.floor(a))) { a = -1; for (let i = 0; i + 1 < n && a < 0; i++) if (open(i) && open(i + 1)) a = i + 1; }
          if (a > 0) { f.doors(a, dc, s.trim); doorA = a; taken.add(Math.floor(a - 0.6)); taken.add(Math.floor(a + 0.6)); taken.add(Math.floor(a - 0.01)); taken.add(Math.floor(a)); }
        }
      } else {
        // a door to each house, at one end of it
        const want = hsh(cx, cy, 9) < 0.5 ? a0 : a1 - 1, at = open(want) ? want : open(a0 + a1 - 1 - want) ? a0 + a1 - 1 - want : -1;
        if (at >= 0) { f.door(at + 0.5, dc, s.hood || brick ? STONE : rim, { hood: s.hood && !courseAt(1), fan: true }); taken.add(at); if (doorA < 0) doorA = at + 0.5; }
      }
    } else if (street && !front && len >= 2 && s.ground !== 'glass') {
      // round the back and the sides: a plainer door to each house (or one to a long plain wall), at street level, in a frame on a step
      const want = a0 + Math.floor(hsh(cx, cy, r.d, 61) * len);
      if ((s.houseW || j === 0) && open(want) && hsh(cx, cy, r.d, 62) < (s.houseW ? 0.7 : 1)) {
        f.door(want + 0.5, tone(pickH(s.doorC, hsh(cx, cy, rec.seed, 63)), 0.8), brick ? STONE : rim, { wd: 0.46, ht: 0.76, fan: false });
        taken.add(want);
      }
    }
    // ---- windows
    for (let i = a0; i < a1; i++) {
      if (!open(i)) continue;
      for (let k = 0; k < H; k++) {
        const g = r.k0 + k === 0;
        if (g && taken.has(i)) continue;
        if (g && !street) continue;
        if (g && !front && hsh(r.x + i * 7, r.y + i * 3, r.d, 44) < 0.25) continue;                                 // (a blank bay here and there round the back)
        if (signHouse >= 0 && j >= signHouse && j < signHouse + signSpan && r.k0 + k === 1) continue;
        if (highSign && r.k0 + k === H - 1 && Math.abs(i + 0.5 - (doorA > 0 ? doorA : n / 2)) < 1.9) continue;      // (the name goes here)
        if (midSign && r.k0 + k === 1 && Math.abs(i + 0.5 - (doorA > 0 ? doorA : n / 2)) < Math.min(n - 0.6, 2.6) / 2 + 0.3) continue; // (and here, on a lower front: a board across the bottoms of the windows is neither)
        if (s.up === 'ribbon' && !g) continue;
        if (s.up === 'none' && !g) continue;
        putWin(i + 0.5, k + 0.5, i, k, !g);
      }
    }
    // ---- a shallow iron landing with a rail across the middle of a walk-up's front, at the first floor: what is left of a fire escape when nothing may stand far out from the wall
    if (s.escape && street && H >= 2 && len >= 3 && open(a0 + 1) && open(a0 + len - 2)) {
      const e0 = a0 + 0.95, e1 = a1 - 0.95;
      f.box((e0 + e1) / 2, 1.105, 0.12, e1 - e0, 0.03, 0.24, IRON); f.box((e0 + e1) / 2, 1.5, 0.225, e1 - e0, 0.03, 0.03, IRON);
      for (let i = 0, q = Math.round((e1 - e0) / 0.22); i <= q; i++) f.box(e0 + 0.01 + ((e1 - e0 - 0.02) * i) / q, 1.3, 0.225, 0.02, 0.38, 0.02, IRON);
      for (const e of [e0, e1]) f.box(e, 1.5, 0.12, 0.03, 0.03, 0.24, IRON);
    }
  }
  // ---- what runs the length of the wall
  if (s.up === 'ribbon') for (let k = r.k0 ? 0 : 1; k < H; k++) {
    const g0 = 0.4, g1 = n - 0.4; if (g1 - g0 < 0.4) break;
    f.q(g0, k + 0.25, g1, k + 0.75, 0.03, GLASS); for (let i = 0; i <= n; i++) f.p(Math.max(g0, Math.min(g1, i)), k + 0.5, 0.04, 0.5, s.trim, 0.042);
    f.ledge(g0 - 0.05, g1 + 0.05, k + 0.19, k + 0.25, 0.06, s.trim); f.q(g0 - 0.04, k + 0.75, g1 + 0.04, k + 0.79, 0.042, s.trim);
    for (let i = 0; i < n; i++) if (lights(i, k)) f.q(Math.max(g0, i) + 0.02, k + 0.25, Math.min(g1, i + 1) - 0.02, k + 0.75, 0.036, LIT, 1, f.lit);
  }
  if (street) f.ledge(0, n, 0, s.plinth, 0.03, s.low, true);
  for (let k = 1; k < H; k++) if (courseAt(k)) f.ledge(0, n, k - 0.03, k + 0.025, 0.035, s.trim, true);
  if (r.top) {
    f.ledge(0, n, H - s.cornH, H, s.cornOut, s.corn, true);
    if (s.cornOut > 0.1) f.ledge(0, n, H - s.cornH - 0.1, H - s.cornH, s.cornOut * 0.5, s.corn, true);
    // (brackets on the bay lines, between the windows: one beside each window stood across its corner)
    if (s.brackets && front) for (let i = 0; i <= n; i++) { const a = Math.max(0.06, Math.min(n - 0.06, i)); f.ledge(a - 0.045, a + 0.045, H - s.cornH - 0.26, H - s.cornH - 0.1, s.cornOut * 0.8, s.corn); }
  }
  if (front && s.extra) s.extra(f, r, doorA, H);
  // ---- the name
  if (r.sign && rec.sign && front) {
    if (s.ground === 'shops' && signHouse >= 0) { const a0 = cutAt(signHouse), a1 = cutAt(signHouse + signSpan); f.ledge(a0 + 0.1, a1 - 0.1, 1.1, 1.66, 0.05, DARK); text(f, rec.sign, (a0 + a1) / 2, 1.38, 0.058, a1 - a0 - 0.34, 0.44, DARK, 0xf2efe6, false); }
    else if (s.ground === 'shops') { const j = Math.floor(m / 2), a0 = cutAt(j), a1 = cutAt(j + 1); f.ledge(a0 + 0.1, a1 - 0.1, 1.04, 1.3, 0.05, DARK); text(f, rec.sign, (a0 + a1) / 2, 1.17, 0.058, a1 - a0 - 0.3, 0.2, DARK, 0xf2efe6, false); }
    else if (highSign) { const a = doorA > 0 ? doorA : n / 2, wd = Math.min(n - 0.6, 3.2), y = H - 0.5; f.ledge(a - wd / 2 - 0.08, a + wd / 2 + 0.08, y - 0.22, y + 0.22, 0.05, DARK); text(f, rec.sign, a, y, 0.058, wd, 0.34, s.signBg, 0xffffff, s.signLit); }
    else if (rec.place === 'bank' && doorA > 0 && H >= 2) text(f, rec.sign, doorA, Math.min(H - 0.3, 2.2) + 0.17, 0.146, 3.4, 0.26, 0xcfc8b8, 0x3a332c, false);
    else {
      const a = doorA > 0 ? doorA : n / 2, wd = Math.min(n - 0.6, 2.6), y = H >= 2 ? 1.22 : H - 0.32;
      if (H < 2) f.ledge(a - wd / 2 - 0.06, a + wd / 2 + 0.06, H + 0.02, H + 0.5, 0.05, DARK, false, -0.06), text(f, rec.sign, a, H + 0.26, 0.058, wd, 0.4, s.signBg, 0xffffff, s.signLit);
      else { f.ledge(a - wd / 2 - 0.06, a + wd / 2 + 0.06, y - 0.18, y + 0.18, 0.05, DARK); text(f, rec.sign, a, y, 0.058, wd, 0.28, s.signBg, 0xffffff, s.signLit); }
    }
  }
}

/** An office in bands of glass, one to a floor, between piers; or all glass in a grid of pale bars on a stone base. */
function glassOffice(f: Fr, r: Run, tower: boolean, wall: number) {
  const n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, rec = r.rec, lights = (i: number, k: number) => hsh(r.x * 3 + i + r.d * 17, r.y * 5 - i, k, rec.seed) < (tower ? 0.5 : 0.4);
  if (tower) {
    const GT = 0x3d5a78;
    f.q(0, 0, n, H, 0, GT);
    for (let k = 1; k < H; k++) f.q(0, k - 0.02, n, k + 0.02, 0.014, WHITE);
    for (let i = 0; i <= n; i++) f.q(Math.max(0, i - 0.02), street ? 0.5 : 0, Math.min(n, i + 0.02), H, 0.014, WHITE);
    for (let i = 0; i < n; i += 1) for (let k = street ? 1 : 0; k < H; k++) if (lights(i, k)) f.q(i + 0.03, k + 0.03, i + 0.97, k + 0.97, 0.008, LIT, 1, f.lit);
    if (street) f.ledge(0, n, 0, 0.5, 0.035, wall, true);
    if (r.top) f.ledge(0, n, H - 0.1, H, 0.05, wall, true);
  } else {
    f.q(0, 0, n, H, 0, wall);
    for (let k = 0; k < H; k++) {
      const y0 = k + (street && k === 0 ? 0.16 : 0.24), y1 = k + (street && k === 0 ? 0.86 : 0.76);
      f.q(0.3, y0, n - 0.3, y1, 0.018, GLASS);
      for (let i = 1; i < n; i++) f.q(i - 0.03, y0, i + 0.03, y1, 0.03, wall);
      for (let i = 0; i < n; i++) if (lights(i, k)) f.q(Math.max(0.3, i + 0.04), y0, Math.min(n - 0.3, i + 0.96), y1, 0.024, LIT, 1, f.lit);
      if (k > 0) f.ledge(0, n, k - 0.02, k + 0.03, 0.03, tone(wall, 1.12), true);
    }
    if (street) f.ledge(0, n, 0, 0.14, 0.03, tone(wall, 0.78), true);
    if (r.top) f.ledge(0, n, H - 0.1, H, 0.08, tone(wall, 1.16), true);
  }
  // the way in: glass doors under a thin canopy well over head height
  if (r.front && street && r.sign && n >= 3) {
    const a = Math.floor(n / 2) + 0.5;
    f.q(a - 0.6, 0, a + 0.6, 0.86, 0.04, GLASS_PALE); f.p(a, 0.43, 0.04, 0.86, WHITE, 0.052); for (const s of [-1, 1]) f.p(a + s * 0.6, 0.43, 0.05, 0.86, DARK, 0.052);
    f.ledge(a - 0.9, a + 0.9, 0.93, 1.0, 0.24, DARK); f.box(a, 0.02, 0.1, 1.5, 0.04, 0.2, STEP);
  }
}

/** A warehouse: ribbed metal or brick, a roller door or two on the street, a row of high windows, its name painted high on the wall. */
function warehouse(f: Fr, r: Run, wall: number, sign: string, text: (f: Fr, t: string, a: number, y: number, o: number, w: number, h: number, bg: number, fg: number, lit: boolean) => void, stripe = -1) {
  const n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, low = tone(wall, 0.72), rim = tone(wall, 1.18), brick = isBrick(wall), rec = r.rec;
  if (r.inside) {
    // the inside of a shed you can go into, seen when its roof is cut away: paler, ribbed, a yellow line along the foot
    f.q(0, 0, n, H, 0, wall, 1.14);
    for (let a = 0.25; a < n; a += 0.5) f.q(a - 0.025, 0.12, a + 0.025, H, 0.012, wall, 0.98);
    f.q(0, 0, n, 0.12, 0.014, YELLOW);
    return;
  }
  paint(f, 0, n, 0, H, wall, brick, r.x * 31 + r.y);
  if (!brick) for (let a = 0.25; a < n; a += 0.5) f.q(a - 0.025, street ? 0.2 : 0, a + 0.025, H - 0.08, 0.012, wall, 0.86);
  if (street) f.ledge(0, n, 0, 0.2, 0.03, low, true);
  if (r.top) f.ledge(0, n, H - 0.08, H, 0.04, low, true);
  if (stripe >= 0) f.q(0, H - 0.3, n, H - 0.16, 0.024, stripe);
  const taken = new Set<number>();
  if (r.front && street) {
    // roller doors two bays wide, as many as the wall has room for with a pier between; a canopy over each, well over head height
    const dh = H >= 2 ? 1.3 : 0.84;
    for (let i = 1; i + 2 <= n - 1; i += 4) {
      if (r.blank[i] || r.blank[i + 1]) continue;
      f.roller(i + 1, 1.8, dh, low); taken.add(i); taken.add(i + 1);
      if (H >= 2) f.ledge(i - 0.15, i + 2.15, dh + 0.12, dh + 0.19, 0.24, DARK);
      for (const s of [-1, 1]) f.q(i + 1 + s * 0.99 - 0.04, 0, i + 1 + s * 0.99 + 0.04, 0.5, 0.046, YELLOW);
    }
    const at = n - 1; if (n >= 2 && !taken.has(at) && !r.blank[at]) { f.door(at + 0.5, pickH(ACCENTS, hsh(rec.seed, 12)), rim, { wd: 0.45, fan: false }); taken.add(at); }
  } else if (street && !r.inside && n >= 4) {
    // round the back: a plain door, and on a long wall a roller door as well
    const at = 1 + Math.floor(hsh(r.x, r.y, r.d, 13) * (n - 2));
    if (!r.blank[at]) { f.door(at + 0.5, tone(pickH(ACCENTS, hsh(rec.seed, 12)), 0.8), rim, { wd: 0.45, fan: false }); taken.add(at); }
    if (n >= 8 && H >= 2) { const q = at < n / 2 ? n - 3 : 2; if (!r.blank[q - 1] && !r.blank[q]) { f.roller(q, 1.6, 1.2, low); taken.add(q - 1); taken.add(q); } }
  }
  // rainwater pipes down the wall, every so often
  if (r.top && H >= 2) for (let a = 0.07; a < n; a += n > 9 ? 6 : n - 0.14) { const ai = Math.floor(a); if (r.blank[ai] || taken.has(ai)) continue; f.q(a - 0.03, street ? 0.2 : 0, a + 0.03, H - 0.08, 0.05, IRON); f.q(a - 0.06, H - 0.2, a + 0.06, H - 0.08, 0.06, IRON); }
  // high windows
  const wy = H >= 2 ? 1.52 : 0.62;
  for (let i = 0; i < n; i++) {
    if (r.blank[i] || (H < 2 && taken.has(i))) continue;
    if (!r.front && i % 2) continue;
    if (r.k0 > 0 && H < 2) { f.win(i + 0.5, 0.5, 0.6, 0.3, rim, hsh(r.x + i, r.y, 3) < 0.4, false, false); continue; }
    if (r.sign && sign && r.front && H >= 2 && Math.abs(i + 0.5 - n / 2) < 2.2) continue;
    f.win(i + 0.5, wy, 0.6, 0.3, rim, hsh(r.x + i, r.y, 3) < 0.4, false, false);
  }
  if (r.sign && sign && r.front && H >= 2) { const wd = Math.min(n - 0.8, 4); text(f, sign, n / 2, 1.56, 0.02, wd, 0.36, wall, 0xf2efe6, false); }
  else if (r.sign && sign && r.front) text(f, sign, n / 2, H - 0.42, 0.03, Math.min(n - 0.6, 2.6), 0.26, DARK, 0xffffff, false);
}

/** The lab's diner: a long low car of a building, a band of windows over a red band, bright metal above, a door at one end. */
function dinerCar(f: Fr, r: Run) {
  const n = r.n, H = r.k1 - r.k0, street = r.k0 === 0 && !r.inside, M = 0xc9d1d6;
  f.q(0, 0, n, H, 0, 0xdfe6e9);
  f.q(0, 0.3, n, 0.46, 0.024, RED); f.ledge(0, n, 0.46, 0.51, 0.045, M, true); f.q(0, H - 0.3, n, H - 0.18, 0.024, RED); f.ledge(0, n, H - 0.1, H, 0.07, M, true);
  if (street) f.ledge(0, n, 0, 0.14, 0.03, 0x8f959b, true);
  const door = r.front && street && n >= 3 && !r.blank[n - 1] ? n - 1 : -1;
  const g0 = 0.3, g1 = door >= 0 ? n - 1.15 : n - 0.3;
  f.q(g0, 0.51, g1, 0.9, 0.03, GLASS_PALE); f.q(g0, 0.51, g1, 0.9, 0.036, LIT, 1, f.lit); f.q(g0 - 0.04, 0.9, g1 + 0.04, 0.95, 0.045, M);
  for (let i = 0, m = Math.max(1, Math.round((g1 - g0) / 0.58)); i <= m; i++) f.p(g0 + ((g1 - g0) * i) / m, 0.705, 0.04, 0.39, M, 0.042);
  if (door >= 0) { const D = DOOR_K; f.p(door + 0.5, 0.45 * D, 0.52 * D, 0.9 * D, M, 0.05); f.p(door + 0.5, 0.43 * D, 0.42 * D, 0.86 * D, RED, 0.062); f.p(door + 0.5, 0.58 * D, 0.26 * D, 0.36 * D, GLASS_PALE, 0.074); f.box(door + 0.5, 0.02, 0.09, 0.8, 0.04, 0.18, STEP); }
}

// ------------------------------------------------------------------------------------------------ landmarks, each drawn for itself
function clockTower(f: Fr, r: Run) {
  const n = r.n, H = r.k1 - r.k0, wall = 0xb9a48c, mid = n / 2;
  f.q(0, 0, n, H, 0, wall);
  for (let y = 0.4; y < 1.9; y += 0.25) f.q(0, y, n, y + 0.016, 0.012, wall, 0.84);
  f.ledge(0, n, 0, 0.3, 0.05, tone(wall, 0.72), true);
  for (const y of [2, H - 2.2, H - 0.25]) f.ledge(0, n, y - 0.05, y + 0.05, 0.07, TRIM, true);
  f.ledge(0, n, H - 0.14, H, 0.14, TRIM, true);
  for (const a of [0.12, n - 0.12]) f.q(a - 0.12, 0.3, a + 0.12, H - 0.25, 0.022, wall, 1.1);                      // corner piers
  if (r.front && r.k0 === 0) { f.p(mid, 0.5, 1.1, 1.0, TRIM, 0.03); for (const s of [-1, 1]) { f.p(mid + s * 0.23, 0.45, 0.44, 0.9, 0x3a2a1c, 0.042); f.p(mid + s * 0.06, 0.42, 0.03, 0.14, PAL.brass, 0.054); } f.g([mid - 0.55, 1.0, 0.03], [mid + 0.55, 1.0, 0.03], [mid, 1.3, 0.03], [mid, 1.3, 0.03], TRIM); f.box(mid, 0.025, 0.14, 1.6, 0.05, 0.28, STEP); }
  else if (r.k0 === 0) f.sash(mid, 0.6, false, false, TRIM, true);
  // slit windows up the shaft, two to a floor
  for (let k = Math.max(1, 1 - r.k0); k < H - 2.4; k++) for (const a of [mid - 0.75, mid + 0.75]) { f.p(a, k + 0.55, 0.26, 0.56, GLASS, 0.03); f.ledge(a - 0.2, a + 0.2, k + 0.2, k + 0.25, 0.06, TRIM); f.p(a, k + 0.86, 0.36, 0.06, TRIM, 0.04); if (hsh(r.d, k, a * 10) < 0.4) f.p(a, k + 0.55, 0.26, 0.56, LIT, 0.036, f.lit); }
  // the belfry: louvres where the bell is; and the clock over it
  const by = H - 3.0;
  if (by > 1) { f.p(mid, by + 0.4, 1.7, 0.66, TRIM, 0.024); f.p(mid, by + 0.4, 1.5, 0.5, 0x3a332c, 0.036); for (let y = by + 0.2; y < by + 0.62; y += 0.1) f.p(mid, y, 1.5, 0.03, 0x5a5048, 0.048); }
  const cy = H - 1.2, R = Math.min(0.86, n / 2 - 0.4);
  f.disc(mid, cy, R + 0.12, 0.03, TRIM, 16); f.disc(mid, cy, R, 0.045, 0xf2efe6, 16);
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; f.line(mid + Math.cos(t) * R * 0.8, cy + Math.sin(t) * R * 0.8, mid + Math.cos(t) * R * 0.94, cy + Math.sin(t) * R * 0.94, i % 3 ? 0.03 : 0.06, 0.058, DARK); }
  f.line(mid, cy, mid - R * 0.42, cy + R * 0.3, 0.08, 0.064, DARK); f.line(mid, cy, mid + R * 0.5, cy + R * 0.52, 0.05, 0.064, DARK); f.disc(mid, cy, 0.07, 0.07, PAL.brass, 8);
}

function needle(f: Fr, r: Run) {
  const n = r.n, H = r.k1 - r.k0, GT = 0x3d5a78, stone = 0xd2cbbd, street = r.k0 === 0;
  f.q(0, 0, n, H, 0, GT);
  for (let k = 1; k < H; k++) f.q(0.2, k - 0.015, n - 0.2, k + 0.015, 0.014, 0xdfe6e9);
  for (let i = 1; i < n; i++) f.q(i - 0.03, street ? 0.6 : 0, i + 0.03, H - 0.3, 0.02, WHITE);
  // stone piers up the corners, a stone base and a crown
  for (const a of [0.1, n - 0.1]) f.ledge(a - 0.1, a + 0.1, 0, H, 0.04, stone);
  if (street) { f.ledge(0, n, 0, 0.6, 0.05, stone, true); f.q(0, 0.5, n, 0.6, 0.062, stone, 0.88); }
  f.ledge(0, n, H - 0.3, H, 0.06, stone, true);
  for (let i = 0; i < n; i++) for (let k = street ? 1 : 0; k < H; k++) if (hsh(r.d * 13 + i, k, 77) < 0.42) f.q(i + (i === 0 ? 0.22 : 0.05), k + 0.03, i + (i === n - 1 ? 0.78 : 0.95), k + 0.97, 0.008, LIT, 1, f.lit);
  if (!r.front && street && n >= 4 && !r.blank[Math.floor(n / 2)]) {
    // a side way in: a glass door in a stone surround, with a lamp each side
    const a = n / 2; f.q(a - 0.5, 0, a + 0.5, 0.98, 0.066, stone); f.q(a - 0.38, 0, a + 0.38, 0.86, 0.074, GLASS_PALE); f.p(a, 0.43, 0.03, 0.86, WHITE, 0.082);
    for (const s of [-1, 1]) { f.box(a + s * 0.68, 0.74, 0.08, 0.05, 0.05, 0.08, DARK); f.box(a + s * 0.68, 0.82, 0.1, 0.09, 0.14, 0.1, 0xfff2c0); }
    f.box(a, 0.02, 0.15, 1.2, 0.04, 0.2, STEP);
  }
  if (r.front && street) { const a = n / 2; f.q(a - 0.9, 0, a + 0.9, 0.9, 0.062, GLASS_PALE); for (const s of [-0.9, -0.3, 0.3, 0.9]) f.p(a + s, 0.45, 0.04, 0.9, WHITE, 0.074); f.ledge(a - 1.2, a + 1.2, 0.95, 1.02, 0.24, DARK); f.box(a, 0.02, 0.12, 2.2, 0.04, 0.24, STEP); }
}

function crane(f: Fr, r: Run) {
  const n = r.n, H = r.k1 - r.k0, Y = 0xd9a514, core = 0x30343a;
  f.q(0, 0, n, H, 0, core);
  // a lattice mast: corner posts, a rail at every storey, and braces crossing between
  for (const a of [0.09, n - 0.09]) f.q(a - 0.09, 0, a + 0.09, H, 0.02, Y);
  for (let k = r.k0 === 0 ? 1 : 0; k <= H; k++) f.q(0, Math.max(0, k - 0.06), n, Math.min(H, k + 0.06), 0.02, Y);
  for (let k = r.k0 === 0 ? 1 : 0; k < H; k++) { f.line(0.14, k + 0.06, n - 0.14, k + 0.94, 0.09, 0.014, Y); f.line(n - 0.14, k + 0.06, 0.14, k + 0.94, 0.09, 0.014, Y); }
  if (r.k0 === 0) {
    // a concrete foot with warning stripes, and on the front the door to the ladder inside
    f.ledge(0, n, 0, 1, 0.04, CONC, true);
    for (let a = 0; a < n - 0.01; a += 0.25) f.q(a, 0.82, a + 0.125, 0.96, 0.054, YELLOW); f.q(0, 0.82, n, 0.96, 0.048, DARK);
    if (r.front) f.door(n / 2, 0x55606a, DARK, { wd: 0.44, ht: 0.74, fan: false });
  }
}

function container(f: Fr, r: Run, cols: number[]) {
  const n = r.n, H = r.k1 - r.k0;
  for (let k = 0; k < H; k++) {
    const c = cols[(r.k0 + k) % cols.length], dk = tone(c, 0.72), end = n <= 2;
    f.q(0, k, n, k + 1, 0, c);
    f.q(0, k, n, k + 0.07, 0.024, dk); f.q(0, k + 0.93, n, k + 1, 0.024, dk); f.q(0, k, 0.08, k + 1, 0.024, dk); f.q(n - 0.08, k, n, k + 1, 0.024, dk);
    for (const a of [0.07, n - 0.07]) for (const y of [0.06, 0.94]) f.p(a, k + y, 0.14, 0.12, 0x3a3f45, 0.036);                  // the corner castings
    if (!end) {
      for (let a = 0.2; a < n - 0.12; a += 0.2) f.q(a - 0.035, k + 0.07, a + 0.035, k + 0.93, 0.012, c, 0.82);                     // ribs
      f.p(n - 0.9, k + 0.68, 0.8, 0.16, WHITE, 0.03); f.p(n - 1.05, k + 0.46, 0.5, 0.08, WHITE, 0.03);                             // the owner's mark
    } else if (r.d === 1) {
      // the door end: two leaves, each with two locking bars and their handles
      f.p(n / 2, k + 0.5, 0.03, 0.86, dk, 0.03);
      for (const a of [0.3, 0.68, n - 0.68, n - 0.3]) { f.p(a, k + 0.5, 0.035, 0.84, 0xc9d1d6, 0.036); f.p(a + 0.05, k + 0.42, 0.12, 0.03, 0xc9d1d6, 0.036); }
      f.p(n * 0.75, k + 0.74, 0.3, 0.14, WHITE, 0.03);
    } else for (let a = 0.25; a < n - 0.12; a += 0.25) f.q(a - 0.04, k + 0.07, a + 0.04, k + 0.93, 0.012, c, 0.82);
  }
}

function trailer(f: Fr, r: Run, c: number) {
  const n = r.n, body = 0xe9e7df, end = n <= 2;
  f.q(0, 0, n, 0.3, 0, 0x202226); f.q(0, 0.3, n, 1, 0, body);
  f.q(0, 0.3, n, 0.36, 0.024, 0x9aa0a6); f.q(0, 0.94, n, 1, 0.024, 0x9aa0a6);
  if (!end) {
    for (let a = 0.25; a < n - 0.1; a += 0.25) f.q(a - 0.012, 0.36, a + 0.012, 0.94, 0.012, body, 0.86);
    f.q(0.5, 0.52, n - 0.5, 0.74, 0.024, c); f.q(0.5, 0.46, n - 0.5, 0.49, 0.024, c);
    // the wheels are at the east end, and the legs it stands on at the west
    const rear = r.d === 2 ? n - 1 : 1, s = r.d === 2 ? -1 : 1;
    for (const a of [rear - s * 0.25, rear + s * 0.35]) { f.disc(a, 0.2, 0.2, 0.03, 0x111111, 10); f.disc(a, 0.2, 0.09, 0.042, 0x8d99a6, 8); }
    f.q(Math.min(rear - s * 0.6, rear + s * 0.7), 0.3, Math.max(rear - s * 0.6, rear + s * 0.7), 0.42, 0.02, 0x16181b);
    const leg = r.d === 2 ? 0.9 : n - 0.9; f.p(leg, 0.17, 0.07, 0.3, 0x8d99a6, 0.03); f.p(leg, 0.03, 0.2, 0.05, 0x8d99a6, 0.03);
  } else if (r.d === 1) {
    // the back: two doors with their locking bars, lamps, a bumper bar
    f.p(n / 2, 0.65, 0.03, 0.58, 0x9aa0a6, 0.03); for (const a of [0.45, n - 0.45]) f.p(a, 0.65, 0.03, 0.56, 0x8d99a6, 0.036);
    for (const a of [0.2, n - 0.2]) f.p(a, 0.2, 0.2, 0.08, 0xc0392b, 0.03);
    f.ledge(0.1, n - 0.1, 0.06, 0.12, 0.05, 0x8d99a6);
  } else f.p(n / 2, 0.66, 1.0, 0.3, c, 0.024);
}

function kiosk(f: Fr, r: Run, c: number, hatch: boolean) {
  const n = r.n;
  for (let i = 0, m = Math.round(n / 0.25); i < m; i++) f.q((i * n) / m, 0, ((i + 1) * n) / m, 1, 0, i % 2 ? WHITE : c);
  f.ledge(0, n, 0, 0.12, 0.03, tone(c, 0.6), true); f.ledge(0, n, 0.9, 1, 0.05, tone(c, 0.7), true);
  for (let a = 0.12; a < n; a += 0.25) f.p(a, 0.95, 0.07, 0.05, 0xfff2c0, 0.062);                                              // a row of bulbs
  if (hatch && n >= 2) {
    // the hatch things are sold from: a dark opening with a shelf under it and a small awning over it
    f.q(0.35, 0.42, n - 0.35, 0.8, 0.024, tone(c, 0.5)); f.q(0.4, 0.46, n - 0.4, 0.78, 0.036, 0x1c1f23); f.q(0.4, 0.46, n - 0.4, 0.78, 0.042, LIT, 1, f.lit);
    f.ledge(0.3, n - 0.3, 0.4, 0.45, 0.12, 0x8a6b45); f.awning(0.3, n - 0.3, 0.84, 0.22, c, true);
    for (const a of [0.7, 1.0, 1.3]) f.p(a, 0.56, 0.14, 0.18, [0xffd23f, 0xe84393, 0x4ecdc4][Math.round(a * 10) % 3], 0.048);     // prizes on the shelf behind
  } else f.door(n / 2, tone(c, 0.5), WHITE, { wd: 0.44, ht: 0.76, fan: false });
}

function stadium(f: Fr, r: Run, kind: 'out' | 'gate' | 'pitch') {
  const n = r.n, H = r.k1 - r.k0, wall = 0xb8b4aa, team = TEAL;
  if (kind === 'out') {
    f.q(0, 0, n, H, 0, wall);
    f.ledge(0, n, 0, 0.2, 0.04, tone(wall, 0.7), true); f.ledge(0, n, H - 0.12, H, 0.08, tone(wall, 1.1), true);
    f.q(0, H - 0.5, n, H - 0.2, 0.024, team); f.q(0, H - 0.56, n, H - 0.52, 0.024, WHITE);
    for (let i = 0; i <= n; i += 2) f.ledge(Math.max(0, i - 0.1), Math.min(n, i + 0.1), 0.2, H - 0.12, 0.05, tone(wall, 0.9));     // ribs of concrete
    for (let i = 0; i < n; i++) if (!r.blank[i]) { f.p(i + 0.5, 0.62, 0.5, 0.2, 0x3a3f45, 0.024); if (H >= 2) f.p(i + 0.5, 1.05, 0.5, 0.14, 0x3a3f45, 0.024); }
  } else if (kind === 'gate') {
    // the sides of a way in: the team's colour, a pale frame, a turnstile's bar painted on
    f.q(0, 0, n, H, 0, team); f.q(0, 0, n, 0.2, 0.024, tone(team, 0.6)); f.q(0, H - 0.3, n, H - 0.1, 0.024, WHITE);
    for (let i = 0; i < n; i++) f.p(i + 0.5, 0.55, 0.6, 0.5, tone(team, 0.75), 0.024);
  } else if (r.k0 === 0) {
    // the wall round the pitch: boards
    f.q(0, 0, n, H, 0, wall, 0.9);
    const cols = [0xf2efe6, 0x2471a3, 0xd68910, 0xc0392b, 0x1e8449, 0xf2efe6];
    for (let i = 0; i + 2 <= n; i += 2) { const c = cols[Math.floor(hsh(r.x + i * 5, r.y - i, r.d) * cols.length)]; f.q(i + 0.06, 0.12, i + 1.94, 0.62, 0.024, c); f.p(i + 0.7, 0.37, 0.9, 0.16, c === 0xf2efe6 ? 0x2b2f33 : 0xf2efe6, 0.036); f.p(i + 1.55, 0.37, 0.24, 0.24, c === 0xf2efe6 ? 0xc0392b : 0xf2efe6, 0.036); }
    f.ledge(0, n, H - 0.08, H, 0.04, WHITE, true);
  } else {
    // the riser between the two tiers: rows of seat backs
    f.q(0, 0, n, H, 0, wall, 0.8);
    for (let i = 0; i < n; i++) for (let row = 0; row < 3; row++) { const c = (Math.floor((r.x + r.y + i) / 3) + row) % 2 ? team : 0xf2efe6; for (let q = 0; q < 4; q++) f.p(i + 0.125 + q * 0.25, 0.2 + row * 0.28, 0.19, 0.17, c, 0.024); }
    f.ledge(0, n, H - 0.06, H, 0.03, YELLOW, true);
  }
}

function carpark(f: Fr, r: Run) {
  const n = r.n, H = r.k1 - r.k0, c = 0xb4b0a6;
  f.q(0, 0, n, H, 0, c);
  // a parking deck seen from the street: a dark band you look into between the base and the deck's edge, with a pier at every bay
  f.q(0, 0.22, n, H - 0.36, 0.014, 0x1c1f23);
  for (let i = 0; i <= n; i++) f.ledge(Math.max(0, i - 0.09), Math.min(n, i + 0.09), 0, H - 0.36, 0.035, c, false);
  f.ledge(0, n, 0, 0.22, 0.03, tone(c, 0.8), true); f.ledge(0, n, H - 0.36, H, 0.05, tone(c, 1.08), true); f.q(0, H - 0.2, n, H - 0.14, 0.062, YELLOW);
}

function shed(f: Fr, r: Run, wall: number) {
  const n = r.n, H = r.k1 - r.k0;
  if (r.inside) {
    // the inside of the walls, seen when the roof is cut away: paler metal, ribbed, a yellow line along the foot
    f.q(0, 0, n, H, 0, wall, 1.16);
    for (let a = 0.25; a < n; a += 0.5) f.q(a - 0.025, 0.12, a + 0.025, H, 0.012, wall, 0.98);
    f.q(0, 0, n, 0.12, 0.014, YELLOW);
    return;
  }
  f.q(0, 0, n, H, 0, wall);
  const foot = r.k0 === 0 ? 0.78 : 0.24;
  for (let a = 0.125; a < n; a += 0.25) f.q(a - 0.02, foot, a + 0.02, H - 0.1, 0.012, wall, 0.86);
  if (r.k0 === 0) {
    // a brick base to knee height under a concrete coping, and the steel frame showing through the cladding: a stanchion every four blocks with a lamp on it
    f.ledge(0, n, 0, 0.2, 0.035, CONC, true); paint(f, 0, n, 0.2, 0.72, 0x8a4a36, true, r.x * 31 + r.y); f.ledge(0, n, 0.72, 0.78, 0.03, CONC, true);
    for (let a = 4; a < n - 0.5; a += 4) {
      if (r.sign && Math.abs(a - n / 2) < 3.3) continue;
      f.ledge(a - 0.08, a + 0.08, 0.78, H - 0.1, 0.05, 0x55606a);
      if (H >= 2) { f.box(a, 1.12, 0.1, 0.1, 0.06, 0.14, DARK); f.box(a, 1.06, 0.15, 0.16, 0.08, 0.12, 0xfff2c0); }
    }
    // a second row of high windows under the eaves
    if (H >= 3 && n > 6) for (let i = 1; i < n - 1; i += 2) f.win(i + 0.5, H - 0.55, 0.7, 0.24, tone(wall, 1.2), hsh(i, r.d, 6) < 0.4, false, false);
  }
  else {
    // over a doorway: the box a roller door winds up into, and a warning edge under it
    f.ledge(0, n, 0, 0.24, 0.07, 0x3a3f45, false); for (let a = 0; a < n - 0.01; a += 0.25) f.q(a, 0, a + 0.125, 0.07, 0.082, YELLOW);
  }
  if (r.top) f.ledge(0, n, H - 0.1, H, 0.05, tone(wall, 0.74), true);
  // a row of small high windows along the long walls
  if (r.k0 === 0 && H >= 2 && n > 6) for (let i = 1; i < n - 1; i += 2) if (!r.sign || Math.abs(i + 0.5 - n / 2) > 3.6) f.win(i + 0.5, 1.5, 0.7, 0.24, tone(wall, 1.2), hsh(i, r.d, 5) < 0.4, false, false);
}

// ------------------------------------------------------------------------------------------------ the whole map
export interface BlockSkins {
  group: THREE.Group;
  /** Whether a cell's walls and roof are drawn here, and so are not to be drawn as plain blocks. */
  owns(x: number, y: number, l: number): boolean;
  update(time: number): void;
  /** Show or hide the windows that are lit at night. */
  setNight(on: boolean): void;
  tris: number; meshes: number;
}

const PATCH = 48;

export function buildBlocks(map: GameMap, cutMat: CutMat): BlockSkins | null {
  const w: World = map.world, W = w.w, HH = w.h, LV = w.lv, G = w.ground;
  const own = new Uint16Array(W * HH), recs: Rec[] = [];
  const cubeAt = (x: number, y: number, l: number) => w.inb(x, y) && l >= 0 && l < LV && w.shape[w.idx(x, y, l)] === Shape.Cube && w.mat[w.idx(x, y, l)] !== Mat.Tree;
  const quarterAt = (x: number, y: number) => { for (const z of w.zones) if (z.type === 'district' && x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return z.name === 'Old Town' ? 1 : z.name === 'Glass Row' ? 2 : z.name === 'Docklands' ? 3 : z.name === 'Boardwalk' ? 4 : 0; return 0; };
  const wallMat = (m: number, art: string, hollow = false) => m === Mat.Wall || (art === 'carpark' && m === Mat.Parking) || ((art === 'container' || hollow) && m === Mat.Container);

  // ---- the blocks a map names
  for (const z of w.zones) {
    if (z.type !== 'deco' || !z.params) continue;
    const p = z.params, cover = p.kind === 'cover' && (p.art === 'trailer' || p.art === 'kiosk');
    if (p.kind !== 'block' && !cover) continue;
    const rec: Rec = { id: recs.length, name: z.name, art: String(p.art), place: String(p.place ?? ''), sign: String(p.sign ?? ''), storeys: Number(p.storeys ?? 1), front: Number(p.front ?? 2), play: !!p.play, seed: Number(p.seed ?? z.x0 * 31 + z.y0 * 17), x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1, base: G, tint: Number(p.tint ?? 0), roof: String(p.roof ?? ''), signs: p.signs ? String(p.signs).split('|') : [], quarter: quarterAt((z.x0 + z.x1) >> 1, (z.y0 + z.y1) >> 1) };
    let any = false;
    for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) {
      if (!w.inb(x, y) || own[w.i2(x, y)]) continue;
      let mine = false; for (let l = G; l < LV && !mine; l++) mine = cubeAt(x, y, l) && wallMat(w.mat[w.idx(x, y, l)], rec.art);
      if (mine) { own[w.i2(x, y)] = rec.id + 1; any = true; }
    }
    if (any) recs.push(rec);
  }
  // ---- the blocks it does not: every other building, taken as it stands, is given a record from where it is and how high
  {
    const seen = new Uint8Array(W * HH), lowest = (x: number, y: number) => { for (let l = G; l < LV; l++) if (cubeAt(x, y, l) && w.mat[w.idx(x, y, l)] === Mat.Wall) return l; return -1; };
    for (let y0 = 0; y0 < HH; y0++) for (let x0 = 0; x0 < W; x0++) {
      if (seen[w.i2(x0, y0)] || own[w.i2(x0, y0)] || lowest(x0, y0) < 0) continue;
      const cells: number[] = [], stack = [x0, y0]; seen[w.i2(x0, y0)] = 1;
      let bx0 = x0, bx1 = x0, by0 = y0, by1 = y0, base = LV, top = 0;
      while (stack.length) {
        const y = stack.pop()!, x = stack.pop()!; cells.push(x, y);
        bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); base = Math.min(base, lowest(x, y));
        for (let l = LV - 1; l > top; l--) if (cubeAt(x, y, l) && w.mat[w.idx(x, y, l)] === Mat.Wall) { top = l; break; }
        for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (w.inb(nx, ny) && !seen[w.i2(nx, ny)] && !own[w.i2(nx, ny)] && lowest(nx, ny) >= 0) { seen[w.i2(nx, ny)] = 1; stack.push(nx, ny); } }
      }
      const storeys = top + 1 - base, cx = (bx0 + bx1) >> 1, cy = (by0 + by1) >> 1, quarter = quarterAt(cx, cy), seed = (bx0 * 31 + by0 * 17) % 97;
      // what it is: a place's own look if it is one; else by the quarter it stands in, or failing that by its height
      const zone = w.zones.find(z => z.type === 'place' && z.params && cx >= z.x0 && cx <= z.x1 && cy >= z.y0 && cy <= z.y1);
      const kind = zone ? String(zone.params!.kind) : '';
      let art = quarter === 1 ? 'tenement' : quarter === 2 ? 'office' : quarter === 3 ? 'warehouse' : quarter === 4 ? 'townhouse' : storeys >= 5 ? 'office' : storeys <= 1 ? (seed % 2 ? 'shops' : 'warehouse') : ['tenement', 'townhouse', 'flats', 'shops', 'tenement', 'flats'][seed % 6];
      let place = '', sign = '';
      if (kind === 'bodyshop' || kind === 'depot' || kind === 'dealer') { art = 'warehouse'; sign = zone!.name.toUpperCase(); }
      else if (kind === 'gas') { art = 'hall'; place = 'gas'; sign = 'GAS'; }
      else if (['police', 'cityhall', 'bank', 'motel', 'diner'].includes(kind)) { art = 'hall'; place = kind; sign = zone!.name.toUpperCase(); }
      else if (kind === 'court' || kind === 'museum' || kind === 'university' || kind === 'school' || kind === 'hospital' || kind === 'fire') { art = 'hall'; place = kind === 'school' || kind === 'fire' ? 'police' : kind === 'hospital' ? 'gas' : 'bank'; }
      // its front: the side its place says, or the side with most road along it
      let front = zone && typeof zone.params!.face === 'number' ? Number(zone.params!.face) : -1;
      if (front < 0) {
        const side = [0, 0, 0, 0], road = (x: number, y: number) => (w.inb(x, y) && base > 0 && (w.mat[w.idx(x, y, base - 1)] === Mat.Road || w.mat[w.idx(x, y, base - 1)] === Mat.Pavement) && !w.shape[w.idx(x, y, base)] ? 1 : 0);
        for (let x = bx0; x <= bx1; x++) for (let q = 1; q <= 2; q++) { side[0] += road(x, by0 - q); side[2] += road(x, by1 + q); }
        for (let y = by0; y <= by1; y++) for (let q = 1; q <= 2; q++) { side[3] += road(bx0 - q, y); side[1] += road(bx1 + q, y); }
        const per = side.map((v, d) => v / (d % 2 ? by1 - by0 + 1 : bx1 - bx0 + 1));
        front = per.indexOf(Math.max(...per));
      }
      const rec: Rec = { id: recs.length, name: zone ? zone.name : '', art, place, sign, storeys, front, play: storeys <= 4, seed, x0: bx0, y0: by0, x1: bx1, y1: by1, base, quarter, tint: 0, roof: '', signs: [] };
      // (whether its roof can be reached is not known, so it is treated as in play whenever it has a rail or is low: nothing stands on it)
      for (let i = 0; i < cells.length; i += 2) own[w.i2(cells[i], cells[i + 1])] = rec.id + 1;
      if (kind === 'bodyshop' || kind === 'depot') {
        // its roof: the cells inside its walls that have a slab over them
        rec.hollow = true;
        for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (!own[w.i2(x, y)]) for (let l = base; l < LV; l++) if (cubeAt(x, y, l) && w.mat[w.idx(x, y, l)] === Mat.Container) { own[w.i2(x, y)] = rec.id + 1; break; }
      }
      recs.push(rec);
    }
  }
  const angled = w.zones.filter(isHouse), modern = w.zones.filter(z => z.type === 'deco' && (z.params?.kind === 'chowk' || z.params?.kind === 'dhara' || z.params?.kind === 'mandap' || z.params?.kind === 'ason'));
  if (!recs.length && !angled.length && !modern.length) return null;

  const recOf = (x: number, y: number) => (w.inb(x, y) ? own[w.i2(x, y)] - 1 : -1);
  const mine = (rec: Rec, x: number, y: number, l: number) => recOf(x, y) === rec.id && l >= rec.base && cubeAt(x, y, l) && wallMat(w.mat[w.idx(x, y, l)], rec.art, rec.hollow);
  const owns = (x: number, y: number, l: number) => { const id = recOf(x, y); return id >= 0 && mine(recs[id], x, y, l); };

  // ---- one mesh of walls and one of lit windows to each patch of the map
  const group = new THREE.Group();
  const patches = new Map<string, { b: Build; lit: Build; g: THREE.Group }>();
  /** What casts a solid building's shadow: a plain box inside each of its volumes. Never drawn. (The walls are a shell of single faces, and light got through the seams between them.) */
  const shade = new Build();
  const patchOf = (rec: Rec) => {
    const key = Math.floor((rec.x0 + rec.x1) / 2 / PATCH) + ':' + Math.floor((rec.y0 + rec.y1) / 2 / PATCH);
    let p = patches.get(key); if (!p) { p = { b: new Build(), lit: new Build(), g: new THREE.Group() }; p.g.userData.at = [(rec.x0 + rec.x1) / 2, (rec.y0 + rec.y1) / 2]; patches.set(key, p); group.add(p.g); } // (worldmesh.ts puts each with its own patch of the map, by `at`)
    return p;
  };
  const texts: THREE.Mesh[] = [];
  let into: THREE.Group = group;
  const text = (f: Fr, t: string, a: number, y: number, o: number, wd: number, ht: number, bg: number, fg: number, lit: boolean) => {
    if (!t || wd < 0.5) return;
    const m = board(t, wd * f.sa, ht * f.sy, css(bg), css(fg), { lit, font: '900' });
    cutMat(m.material as THREE.Material);
    m.position.set(f.wx(a, o), f.Y(y), f.wz(a, o)); m.rotation.y = Math.atan2(f.nx, f.nz);
    into.add(m); texts.push(m);
  };
  /** Words lying flat on a roof, read from the south. */
  const flatText = (t: string, x: number, y: number, z: number, wd: number, ht: number, bg: number, fg: number) => {
    const m = board(t, wd, ht, css(bg), css(fg), { font: '900' });
    cutMat(m.material as THREE.Material); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); into.add(m); texts.push(m);
  };
  const moving: ((time: number) => void)[] = [];

  for (const rec of recs) {
    const P = patchOf(rec), b = P.b, lit = P.lit; into = P.g;
    const B = rec.base;
    // ---- the walls that show, gathered into runs
    const runs: Run[] = [];
    for (let d = 0; d < 4; d++) {
      const nx = DIRX[d], ny = DIRY[d], ux = ny, uy = -nx;
      const lines = nx ? rec.x1 - rec.x0 + 1 : rec.y1 - rec.y0 + 1, len = nx ? rec.y1 - rec.y0 + 1 : rec.x1 - rec.x0 + 1;
      for (let li = 0; li < lines; li++) {
        let open: Run[] = [], key = '';
        for (let t = 0; t < len; t++) {
          const x = nx ? rec.x0 + li : ux > 0 ? rec.x0 + t : rec.x1 - t, y = ny ? rec.y0 + li : uy > 0 ? rec.y0 + t : rec.y1 - t;
          const spans: number[] = []; let k0 = -1;
          const inside = recOf(x + nx, y + ny) === rec.id;
          for (let l = B; l <= LV; l++) {
            const show = l < LV && mine(rec, x, y, l) && !cubeAt(x + nx, y + ny, l);
            if (show && k0 < 0) k0 = l - B;
            if (!show && k0 >= 0) { spans.push(k0, l - B); k0 = -1; }
          }
          const k = spans.join(',') + (inside ? 'i' : 'o');
          if (!spans.length) { open = []; key = ''; continue; }
          if (k !== key) { open = []; key = k; for (let i = 0; i < spans.length; i += 2) { const r: Run = { rec, d, x, y, n: 0, k0: spans[i], k1: spans[i + 1], inside, top: !mine(rec, x, y, B + spans[i + 1]), front: d === rec.front && !inside, sign: false, blank: [] }; open.push(r); runs.push(r); } }
          for (const r of open) {
            r.n++;
            // (nothing is drawn behind a ladder or beside a flight of steps)
            let blank = false;
            for (let l = B + r.k0; l < B + r.k1 && !blank; l++) { const j = w.inb(x + nx, y + ny) ? w.idx(x + nx, y + ny, l) : -1; if (j >= 0 && ((w.edgeMask[j] & (1 << ((d + 2) & 3)) && w.edgeType[j] === Edge.Ladder) || (w.shape[j] >= Shape.StairN && w.shape[j] <= Shape.StairW) || w.shape[j] === Shape.Grate)) blank = true; }
            r.blank.push(blank);
          }
        }
      }
    }
    // the run that carries the name and the main door: the longest on the front at street level
    { let best: Run | null = null; for (const r of runs) if (r.k0 === 0 && !r.inside && (!best || (r.front ? 1000 : 0) + r.n > (best.front ? 1000 : 0) + best.n)) best = r; if (best) { best.sign = true; best.front = true; } }

    // ---- the roofs: for each height, the cells that end there, cut into rectangles
    const topOf = (x: number, y: number) => { let t = -1; for (let l = B; l < LV; l++) if (mine(rec, x, y, l)) t = l + 1 - B; return t; };
    const tops = new Map<number, number>();
    for (let y = rec.y0; y <= rec.y1; y++) for (let x = rec.x0; x <= rec.x1; x++) { const t = topOf(x, y); if (t > 0 && !cubeAt(x, y, B + t)) tops.set(y * W + x, t); }
    const rects: { x0: number; y0: number; x1: number; y1: number; h: number }[] = [];
    { const done = new Set<number>();
      for (let y = rec.y0; y <= rec.y1; y++) for (let x = rec.x0; x <= rec.x1; x++) {
        const h = tops.get(y * W + x); if (h === undefined || done.has(y * W + x)) continue;
        let x1 = x; while (x1 + 1 <= rec.x1 && tops.get(y * W + x1 + 1) === h && !done.has(y * W + x1 + 1)) x1++;
        let y1 = y; grow: for (;;) { if (y1 + 1 > rec.y1) break; for (let q = x; q <= x1; q++) if (tops.get((y1 + 1) * W + q) !== h || done.has((y1 + 1) * W + q)) break grow; y1++; }
        for (let yy = y; yy <= y1; yy++) for (let q = x; q <= x1; q++) done.add(yy * W + q);
        rects.push({ x0: x, y0: y, x1: x1 + 1, y1: y1 + 1, h });
      } }
    if (!rec.hollow) for (const q of rects) shade.box(q.x1 - q.x0 - 0.04, q.h - 0.02, q.y1 - q.y0 - 0.04, (q.x0 + q.x1) / 2, B + (q.h - 0.02) / 2, (q.y0 + q.y1) / 2, 0);
    /** Cells of a roof that have roof of the same height on all four sides: where something can stand clear of the edge. */
    const inner: number[][] = [];
    for (const [key, h] of tops) { const x = key % W, y = (key - x) / W; if ([0, 1, 2, 3].every(d => tops.get((y + DIRY[d]) * W + x + DIRX[d]) === h)) inner.push([x, y, h]); }
    // (nothing stands where the place's name board stands: the two rows of cells along the roof's front that it lies over)
    { const zn = w.zones.find(z => z.type === 'place' && z.params && typeof z.params.sx === 'number' && (z.params.sx as number) >= rec.x0 && (z.params.sx as number) <= rec.x1 + 1 && (z.params.sy as number) >= rec.y0 && (z.params.sy as number) <= rec.y1 + 1);
      if (zn) { const sx = zn.params!.sx as number, sy = zn.params!.sy as number, face = typeof zn.params!.face === 'number' ? (zn.params!.face as number) : 2, alongX = face === 0 || face === 2;
        for (let i = inner.length - 1; i >= 0; i--) { const dx = Math.abs(inner[i][0] + 0.5 - sx), dy = Math.abs(inner[i][1] + 0.5 - sy); if (alongX ? dy < 1.6 && dx < 3.2 : dx < 1.6 && dy < 3.2) inner.splice(i, 1); } } }
    inner.sort((p, q) => hsh(p[0], p[1], rec.seed) - hsh(q[0], q[1], rec.seed));
    const roofQuad = (x0: number, z0: number, x1: number, z1: number, y: number, c: number, t = 1) => b.quad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0, c, t);
    const frame = (r: Run) => { const nx = DIRX[r.d], ny = DIRY[r.d], ux = ny, uy = -nx; return new Fr(b, lit, r.x + 0.5 + nx * 0.5 - ux * 0.5, B + r.k0, r.y + 0.5 + ny * 0.5 - uy * 0.5, ux, uy, nx, ny); };
    /** Scatter roof furniture over the cells that are clear of the edge: one thing to about every `per` cells, none touching another. */
    const furnish = (things: string[], low: number, rim: number, per = 4, most = 30) => {
      const put: number[][] = [], want = Math.min(most, Math.ceil(inner.length / per));
      for (const c of inner) { if (put.length >= want) break; if (put.some(p => Math.abs(p[0] - c[0]) < 2 && Math.abs(p[1] - c[1]) < 2)) continue; put.push(c); }
      put.forEach((c, i) => {
        const what = things[i % things.length], x = c[0] + 0.5, z = c[1] + 0.5, y = B + c[2];
        if (what === 'chimney') { b.box(0.34, 0.5, 0.5, x, y + 0.25, z, 0xa8553f).box(0.4, 0.05, 0.56, x, y + 0.52, z, 0x6f4a3a); for (const q of [-0.13, 0.13]) b.prism(6, 0.1, 0.14, x, y + 0.6, z + q, 0x8a4a36); }
        else roofPart(b, what, x, y, z, low, rim);
      });
    };
    /**
     * The paint on a flat roof, so that no roof is a bare field of tar: the seams of the sheets it is laid in, a few patches
     * where it has been mended, a paler strip of flashing round its edge, a drain at the middle of each edge, and on a roof
     * in play a hatch laid flat. All of it flat (a roof in play carries nothing but paint), each layer at least 0.004 over the
     * one below: patches 0.004, seams 0.008, flashing 0.014, drains and the hatch 0.02.
     */
    const roofPaint = (c: number, hatch: boolean) => {
      const seam = tone(c, 0.7), patchC = [tone(c, 1.24), tone(c, 0.82)], flash = tone(c, 1.7);
      for (const q of rects) {
        const y = B + q.h, wx = q.x1 - q.x0, wz = q.y1 - q.y0;
        // patches where it has been mended, on the bigger roofs
        const laid: number[][] = [];
        for (let i = 0, m = Math.floor((wx * wz) / 14); i < m; i++) {
          const pw = 0.8 + hsh(q.x0, q.y0, i, 1) * 1.4, pd = 0.7 + hsh(q.x0, q.y0, i, 2) * 1.0;
          if (wx < pw + 0.9 || wz < pd + 0.9) continue;
          const px = q.x0 + 0.45 + hsh(q.x0, q.y0, i, 3) * (wx - pw - 0.9), pz = q.y0 + 0.45 + hsh(q.x0, q.y0, i, 4) * (wz - pd - 0.9);
          // (two patches never share ground: they lie at the same height, and where they overlapped the two colours flickered)
          if (laid.some(o => px < o[2] + 0.1 && px + pw > o[0] - 0.1 && pz < o[3] + 0.1 && pz + pd > o[1] - 0.1)) continue;
          laid.push([px, pz, px + pw, pz + pd]);
          roofQuad(px, pz, px + pw, pz + pd, y + 0.004, patchC[i % 2]);
        }
        // the seams, a block apart, running the long way
        if (wx >= wz) { for (let z = q.y0 + 1; z < q.y1 - 0.5; z += 1) roofQuad(q.x0 + 0.3, z - 0.02, q.x1 - 0.3, z + 0.02, y + 0.008, seam); }
        else for (let x = q.x0 + 1; x < q.x1 - 0.5; x += 1) roofQuad(x - 0.02, q.y0 + 0.3, x + 0.02, q.y1 - 0.3, y + 0.008, seam);
      }
      for (const r of runs) {
        if (!r.top || r.inside) continue;
        const f = frame(r), H = r.k1 - r.k0, o0 = rec.play ? -0.1 : -0.15;
        f.g([0, H + 0.014, o0 - 0.24], [0, H + 0.014, o0], [r.n, H + 0.014, o0], [r.n, H + 0.014, o0 - 0.24], flash);
        if (r.n >= 3) { const a = Math.floor(r.n / 2) + 0.5; f.g([a - 0.1, H + 0.02, o0 - 0.46], [a - 0.1, H + 0.02, o0 - 0.28], [a + 0.1, H + 0.02, o0 - 0.28], [a + 0.1, H + 0.02, o0 - 0.46], DARK); }
      }
      if (hatch && inner.length) {
        // a hatch, laid flat: a steel lid in a darker frame
        const h = inner[0], x = h[0] + 0.5, z = h[1] + 0.5, y = B + h[2];
        roofQuad(x - 0.42, z - 0.42, x + 0.42, z + 0.42, y + 0.014, 0x4a4f55); roofQuad(x - 0.34, z - 0.34, x + 0.34, z + 0.34, y + 0.02, 0x7f868c);
        for (const s of [-0.15, 0.15]) roofQuad(x + s - 0.015, z - 0.3, x + s + 0.015, z + 0.3, y + 0.026, 0x5f666c);
      }
    };
    /** A flat roof: its surface, and along every edge a parapet (or, on a roof in play, a painted line: the rail is drawn with the edges). */
    const flatRoof = (c: number, cop: number, ph = 0.2) => {
      for (const q of rects) roofQuad(q.x0, q.y0, q.x1, q.y1, B + q.h, c);
      for (const r of runs) { if (!r.top || r.inside) continue; const f = frame(r), H = r.k1 - r.k0; if (rec.play) f.g([0, H + 0.012, -0.1], [0, H + 0.012, 0], [r.n, H + 0.012, 0], [r.n, H + 0.012, -0.1], cop); else f.box(r.n / 2, H + ph / 2, -0.075, r.n, ph, 0.15, cop); }
      roofPaint(c, rec.play);
    };

    const art = rec.art, style = styleOf(rec);
    const officeKind = art === 'office' ? rec.seed % 3 : -1, officeWall = pickH(rec.quarter === 2 || rec.quarter === 0 ? [0xcfc8ba, 0xd2cbbd, 0xc4c9cc] : WALLS.office, hsh(rec.seed, 21));
    const whWall = art === 'warehouse' ? (rec.quarter === 1 ? pickH([0x9a4a38, 0x8a4a36, 0xa3856c], hsh(rec.seed, 22)) : rec.place || rec.name.includes('Body') ? 0x8a8f96 : pickH([0x8d99a6, 0x9aa7ad, 0x7d8a99, 0xa3856c], hsh(rec.seed, 22))) : 0;
    const BOX = [0xb03a2e, 0x2471a3, 0x239b56, 0xd68910, 0x7d3c98, 0xcaa20c], boxCols = [BOX[rec.seed % 6], BOX[(rec.seed * 5 + 2) % 6]];
    const fair = pickH([0xc0392b, 0x2471a3, 0xd68910, 0xe84393, 0x16a085, 0x7d3c98], hsh(rec.x0, rec.y0, 31));
    const SHED = 0x7d8a99;
    for (const r of runs) {
      const f = frame(r);
      switch (art) {
        case 'clocktower': clockTower(f, r); break;
        case 'needle': needle(f, r); break;
        case 'crane': crane(f, r); break;
        case 'container': container(f, r, boxCols); break;
        case 'trailer': trailer(f, r, fair); break;
        case 'kiosk': kiosk(f, r, fair, r.d === rec.front || r.d === ((rec.front + 1) & 3)); break;
        case 'wheel': break; // (drawn whole, below)
        case 'stadium': {
          const ox = r.x + DIRX[r.d], oy = r.y + DIRY[r.d], ring = Math.min(ox - rec.x0, rec.x1 - ox, oy - rec.y0, rec.y1 - oy);
          stadium(f, r, ring < 0 ? 'out' : ring < 2 && r.k0 === 0 ? 'gate' : 'pitch'); break;
        }
        case 'carpark': {
          carpark(f, r);
          if (!r.sign) break;
          // the name on the deck's edge, in the longest stretch with nothing in front of it (not behind the steps)
          let b0 = 0, b1 = 0;
          for (let i = 0, s = 0; i <= r.n; i++) { if (i === r.n || r.blank[i]) { if (i - s > b1 - b0) { b0 = s; b1 = i; } s = i + 1; } }
          if (b1 - b0 >= 3) text(f, rec.sign, (b0 + b1) / 2, r.k1 - r.k0 - 0.18, 0.07, Math.min(2.6, b1 - b0 - 0.6), 0.26, 0x2471a3, 0xffffff, false);
          break;
        }
        case 'shed':
          shed(f, r, SHED);
          if (r.sign && !r.inside && rec.sign) text(f, rec.sign, r.n / 2, 1.42, 0.02, 6, 0.9, SHED, 0xf2efe6, false);
          break;
        case 'newari': newari(f, r, text); break;
        case 'concrete': concrete(f, r, text); break;
        case 'warehouse': warehouse(f, r, whWall, rec.sign, text, rec.name.includes('Body') ? 0xd68910 : -1); break;
        case 'office': if (officeKind === 1) masonry(f, r, style, text); else glassOffice(f, r, officeKind === 2, officeWall); break;
        default:
          if (art === 'hall' && rec.place === 'diner') { dinerCar(f, r); break; }
          // (a gas station's canopy is a roof on posts: its edge is a plain band with the stripe round it, not a storey of windows)
          if (rec.place === 'gas' && r.k0 > 0) { const H = r.k1 - r.k0; f.q(0, 0, r.n, H, 0, 0xf2efe6); f.ledge(0, r.n, H * 0.3, H * 0.7, 0.03, RED, true); break; }
          masonry(f, r, style, text);
      }
    }

    // ---- roofs, and what stands on them
    const top = Math.max(0, ...rects.map(q => q.h)), big = rects.reduce((p, q) => ((q.x1 - q.x0) * (q.y1 - q.y0) > (p ? (p.x1 - p.x0) * (p.y1 - p.y0) : 0) ? q : p), rects[0]);
    const cx = (rec.x0 + rec.x1 + 1) / 2, cz = (rec.y0 + rec.y1 + 1) / 2, yT = B + top;
    switch (art) {
      case 'clocktower': {
        flatRoof(0x8a8378, TRIM, 0.24);
        const side = Math.min(rec.x1 - rec.x0, rec.y1 - rec.y0) + 1;
        // a spire, a pinnacle at each corner, and a brass ball at the top
        b.prism(4, (side - 0.5) * 1.414, 3.4, cx, yT + 1.7, cz, 0x4a6a62, { tx: 0.03, tz: 0.03, ry: Math.PI / 4 }).box(side - 0.3, 0.12, side - 0.3, cx, yT + 0.06, cz, 0x3f5a54);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.prism(4, 0.5, 0.9, cx + sx * (side / 2 - 0.2), yT + 0.69, cz + sz * (side / 2 - 0.2), TRIM, { tx: 0.05, tz: 0.05, ry: Math.PI / 4 });
        b.box(0.05, 0.7, 0.05, cx, yT + 3.7, cz, DARK).prism(8, 0.22, 0.22, cx, yT + 3.5, cz, PAL.brass);
        break;
      }
      case 'needle': {
        flatRoof(TAR, 0xd2cbbd, 0.24);
        const side = Math.min(rec.x1 - rec.x0, rec.y1 - rec.y0) + 1, GT = 0x3d5a78;
        // a crown stepping in twice, and a mast with a red light
        // each step: glass in a grid of pale bars, a stone coping round its top, and a roof of tar inside the coping
        const step = (s: number, y0: number, h: number) => {
          b.box(s, h, s, cx, y0 + h / 2, cz, GT);
          for (let q = -s / 2 + 0.5; q < s / 2 - 0.2; q += 0.5) for (const e of [-1, 1]) { b.box(0.03, h - 0.12, 0.02, cx + q, y0 + h / 2, cz + e * (s / 2 + 0.008), WHITE); b.box(0.02, h - 0.12, 0.03, cx + e * (s / 2 + 0.008), y0 + h / 2, cz + q, WHITE); }
          b.box(s + 0.02, 0.03, s + 0.02, cx, y0 + h / 2, cz, WHITE);
          roofQuad(cx - s / 2 + 0.12, cz - s / 2 + 0.12, cx + s / 2 - 0.12, cz + s / 2 - 0.12, y0 + h + 0.004, TAR);
          for (const e of [-1, 1]) { b.box(s + 0.08, 0.12, 0.16, cx, y0 + h + 0.06, cz + e * (s / 2 - 0.04), 0xd2cbbd); b.box(0.16, 0.12, s - 0.24, cx + e * (s / 2 - 0.04), y0 + h + 0.06, cz, 0xd2cbbd); }
        };
        step(side - 1.6, yT, 1.3); step(side - 3.4, yT + 1.3, 1.0);
        b.prism(6, 0.3, 1.2, cx, yT + 2.9, cz, METAL, { tx: 0.5, tz: 0.5 }).prism(6, 0.12, 3.2, cx, yT + 5.04, cz, 0xe8e8e8, { tx: 0.4, tz: 0.4 }).box(0.7, 0.04, 0.04, cx, yT + 4.24, cz, DARK).box(0.04, 0.04, 0.7, cx, yT + 4.74, cz, DARK).box(0.14, 0.14, 0.14, cx, yT + 6.7, cz, 0xff2b2b);
        roofPart(b, 'air', cx - side / 2 + 0.7, yT, cz + side / 2 - 0.55, DARK, WHITE); roofPart(b, 'air', cx + side / 2 - 0.7, yT, cz - side / 2 + 0.55, DARK, WHITE);
        break;
      }
      case 'crane': {
        // the top of a dock crane: a turntable, the driver's cab, a jib reaching out over the yard, a shorter arm behind with its weight, a king post and stays
        const Y = 0xd9a514, y = yT, L = 8.6, Lb = 3.2;
        roofQuad(rec.x0, rec.y0, rec.x1 + 1, rec.y1 + 1, y, 0x30343a);
        b.prism(8, 1.9, 0.26, cx, y + 0.13, cz, 0x55606a).box(1.5, 1.0, 1.3, cx - 0.1, y + 0.76, cz, Y).box(1.56, 0.06, 1.36, cx - 0.1, y + 1.29, cz, 0xb8860b);
        b.box(0.7, 0.6, 0.9, cx + 1.0, y + 0.5, cz + 0.5, Y).box(0.04, 0.34, 0.7, cx + 1.36, y + 0.56, cz + 0.5, GLASS).box(0.5, 0.34, 0.04, cx + 1.05, y + 0.56, cz + 0.96, GLASS);
        for (const s of [-1, 1]) {
          b.box(L, 0.09, 0.09, cx + 0.6 + L / 2, y + 1.0, cz + s * 0.26, Y); b.box(Lb, 0.09, 0.09, cx - 0.8 - Lb / 2, y + 1.0, cz + s * 0.26, Y);
          for (let i = 0; i < 9; i++) { const x0 = cx + 0.7 + (i * (L - 0.2)) / 9, x1 = x0 + (L - 0.2) / 9; b.tube(x0, y + 1.0, (x0 + x1) / 2, y + 1.48, 0.05, Y, cz + s * 0.13).tube((x0 + x1) / 2, y + 1.48, x1, y + 1.0, 0.05, Y, cz + s * 0.13); }
        }
        b.box(L, 0.09, 0.09, cx + 0.6 + L / 2, y + 1.5, cz, Y);
        for (let i = 0; i <= 9; i++) b.box(0.05, 0.05, 0.56, cx + 0.7 + (i * (L - 0.2)) / 9, y + 1.0, cz, Y);
        for (let i = 0; i <= 3; i++) b.box(0.05, 0.05, 0.56, cx - 0.9 - (i * (Lb - 0.2)) / 3, y + 1.0, cz, Y);
        b.box(1.3, 0.8, 0.9, cx - 0.8 - Lb + 0.75, y + 0.62, cz, 0x8f9296).box(1.34, 0.1, 0.94, cx - 0.8 - Lb + 0.75, y + 0.3, cz, 0x6f7275);       // the weight
        b.box(0.14, 2.3, 0.14, cx, y + 2.4, cz, Y); for (const s of [-1, 1]) b.tube(cx, y + 3.5, cx, y + 1.3, 0.07, Y, cz + s * 0.2);
        b.tube(cx, y + 3.5, cx + L * 0.62, y + 1.52, 0.035, DARK, cz).tube(cx, y + 3.5, cx + L + 0.4, y + 1.52, 0.035, DARK, cz).tube(cx, y + 3.5, cx - Lb - 0.4, y + 1.05, 0.035, DARK, cz);
        b.box(0.12, 0.12, 0.12, cx, y + 3.62, cz, 0xff2b2b);
        // the trolley, its cable and the hook's block, hanging well over head height
        const tx = cx + L * (0.45 + 0.3 * hsh(rec.x0, rec.y0, 3));
        b.box(0.6, 0.14, 0.66, tx, y + 0.9, cz, 0x3a3f45).box(0.03, 2.3, 0.03, tx, y - 0.32, cz, DARK).box(0.3, 0.26, 0.2, tx, y - 1.55, cz, Y).box(0.06, 0.2, 0.06, tx, y - 1.78, cz, DARK);
        break;
      }
      case 'container':
      case 'trailer': {
        const c = art === 'trailer' ? 0xe9e7df : tone(boxCols[(top - 1) % 2], 0.84), longX = rec.x1 - rec.x0 >= rec.y1 - rec.y0;
        for (const q of rects) {
          roofQuad(q.x0, q.y0, q.x1, q.y1, B + q.h, c);
          // ribs across the top, as paint: a container's roof may be stood on
          if (longX) for (let x = q.x0 + 0.25; x < q.x1; x += 0.25) roofQuad(x - 0.03, q.y0 + 0.08, x + 0.03, q.y1 - 0.08, B + q.h + 0.012, c, 0.84);
          else for (let z = q.y0 + 0.25; z < q.y1; z += 0.25) roofQuad(q.x0 + 0.08, z - 0.03, q.x1 - 0.08, z + 0.03, B + q.h + 0.012, c, 0.84);
          const e = tone(c, 0.7); roofQuad(q.x0, q.y0, q.x1, q.y0 + 0.07, B + q.h + 0.014, e); roofQuad(q.x0, q.y1 - 0.07, q.x1, q.y1, B + q.h + 0.014, e); roofQuad(q.x0, q.y0, q.x0 + 0.07, q.y1, B + q.h + 0.014, e); roofQuad(q.x1 - 0.07, q.y0, q.x1, q.y1, B + q.h + 0.014, e);
        }
        break;
      }
      case 'kiosk': {
        // a tent of a roof in stripes, with a ball on its point
        const sx = rec.x1 - rec.x0 + 1, sz = rec.y1 - rec.y0 + 1, y = yT;
        roofQuad(rec.x0, rec.y0, rec.x1 + 1, rec.y1 + 1, y, tone(fair, 0.7));
        const ap: P3 = [cx, y + 0.62, cz], e = 0.1, cs: P3[] = [[rec.x0 - e, y, rec.y0 - e], [rec.x0 - e, y, rec.y0 + sz + e], [rec.x0 + sx + e, y, rec.y0 + sz + e], [rec.x0 + sx + e, y, rec.y0 - e]];
        for (let s = 0; s < 4; s++) {
          const p = cs[s], q = cs[(s + 1) % 4], N = 6;
          for (let i = 0; i < N; i++) { const a: P3 = [p[0] + ((q[0] - p[0]) * i) / N, y, p[2] + ((q[2] - p[2]) * i) / N], c2: P3 = [p[0] + ((q[0] - p[0]) * (i + 1)) / N, y, p[2] + ((q[2] - p[2]) * (i + 1)) / N]; b.quad(a[0], a[1], a[2], c2[0], c2[1], c2[2], ap[0], ap[1], ap[2], ap[0], ap[1], ap[2], i % 2 ? WHITE : fair); }
        }
        b.box(0.04, 0.3, 0.04, cx, y + 0.72, cz, DARK).lump(0.16, 0.16, cx, y + 0.9, cz, PAL.brass);
        break;
      }
      case 'wheel': {
        // A big wheel standing in the line of its base. The simulation has a wall here, the full height: so the wheel is
        // panelled between its spokes, in sectors of two colours, and reads as something a shot will not pass.
        const longZ = rec.y1 - rec.y0 >= rec.x1 - rec.x0, len = (longZ ? rec.y1 - rec.y0 : rec.x1 - rec.x0) + 1, R = Math.min(len / 2 - 0.25, (top - 0.8) / 2), HUB = R + 0.75, T = 0.42;
        // the base: a striped hoarding with the way on to the wheel, and the legs that carry the axle
        const st = new Build();
        for (const s of [-1, 1]) {
          for (let i = 0, m = Math.round(len / 0.5); i < m; i++) st.box(len / m, 0.7, 0.03, -len / 2 + (i + 0.5) * (len / m), 0.35, s * 0.485, i % 2 ? WHITE : RED);
          st.box(len, 0.08, 0.05, 0, 0.74, s * 0.49, 0xffd23f);
          for (const e of [-1, 1]) st.tube(e * (len / 2 - 0.3), 0, 0, HUB, 0.16, 0xe8e8e8, s * 0.56);
          st.prism(8, 0.7, 0.14, 0, HUB, s * 0.56, 0xffd23f, { rx: Math.PI / 2 });
        }
        for (const e of [-1, 1]) st.box(0.03, 0.7, 1, e * (len / 2 - 0.015), 0.35, 0, RED);
        const stand = st.mesh(cutMat(new THREE.MeshLambertMaterial({ vertexColors: true })));
        const wb = new Build(), N = 12, cols = [0xffd23f, 0xe84393, 0x4ecdc4, 0xf2efe6];
        for (let i = 0; i < N; i++) {
          const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2, x0 = Math.cos(t0), y0 = Math.sin(t0), x1 = Math.cos(t1), y1 = Math.sin(t1), ri = R * 0.78;
          for (const s of [-1, 1]) {
            wb.tube(x0 * R, y0 * R, x1 * R, y1 * R, 0.14, 0xe8e8e8, s * T); wb.tube(0, 0, x0 * R, y0 * R, 0.07, 0xe8e8e8, s * T);
            wb.tube(x0 * R * 0.55, y0 * R * 0.55, x1 * R * 0.55, y1 * R * 0.55, 0.06, 0xe8e8e8, s * T);
            // the panel in this sector, on each face
            const c = cols[i % 2 ? 1 : 2], z = s * 0.3;
            if (s > 0) wb.quad(0, 0, z, x0 * ri, y0 * ri, z, x1 * ri, y1 * ri, z, x1 * ri, y1 * ri, z, i % 2 ? c : cols[0]); else wb.quad(0, 0, z, x1 * ri, y1 * ri, z, x0 * ri, y0 * ri, z, x0 * ri, y0 * ri, z, i % 2 ? c : cols[0]);
          }
          wb.box(0.07, 0.07, T * 2, x0 * R, y0 * R, 0, 0xe8e8e8);
        }
        wb.prism(8, 0.9, T * 2 + 0.1, 0, 0, 0, 0xc0392b, { rx: Math.PI / 2 });
        const wheel = wb.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
        // the cars hang from the rim and stay upright as it turns
        const cb = new Build(); cb.box(0.5, 0.34, 0.62, 0, -0.34, 0, 0xffffff).box(0.56, 0.06, 0.68, 0, -0.14, 0, 0xdddddd).box(0.04, 0.16, 0.04, 0, -0.06, 0, 0x888888);
        const cars = new THREE.InstancedMesh(cb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), N), col = new THREE.Color();
        for (let i = 0; i < N; i++) cars.setColorAt(i, col.setHex([0xc0392b, 0x2471a3, 0xffd23f, 0x16a085][i % 4]));
        cars.castShadow = wheel.castShadow = true; cars.frustumCulled = false;
        const g = new THREE.Group(), spin = new THREE.Group(); spin.add(wheel); spin.position.y = HUB; g.add(stand, spin, cars);
        g.position.set(cx, B, cz); if (longZ) g.rotation.y = -Math.PI / 2;
        into.add(g);
        const m4 = new THREE.Matrix4();
        const turn = (time: number) => { const a = time * 0.12; spin.rotation.z = a; for (let i = 0; i < N; i++) { const t = a + (i / N) * Math.PI * 2; cars.setMatrixAt(i, m4.makeTranslation(Math.cos(t) * R, HUB + Math.sin(t) * R, 0)); } cars.instanceMatrix.needsUpdate = true; };
        turn(0); moving.push(turn);
        break;
      }
      case 'stadium': {
        const conc = 0xb8b4aa, team = TEAL;
        for (const q of rects) roofQuad(q.x0, q.y0, q.x1, q.y1, B + q.h, q.h >= 2 ? tone(conc, 1.04) : tone(conc, 0.92));
        // rows of seats painted on the tiers (they are walked on), and a yellow line along the outer wall's edge
        for (const [key, h] of tops) {
          const x = key % W, z = (key - x) / W, ring = Math.min(x - rec.x0, rec.x1 - x, z - rec.y0, rec.y1 - z), ew = x - rec.x0 === ring || rec.x1 - x === ring, ns = z - rec.y0 === ring || rec.y1 - z === ring;
          if (ew === ns) continue;
          const y = B + h + 0.012, c = Math.floor((ew ? z : x) / 3) % 2 ? team : 0xf2efe6;
          for (const q of h >= 2 ? [0.6] : [0.2, 0.5, 0.8]) { if (ew) roofQuad(x + q - 0.09, z + 0.04, x + q + 0.09, z + 0.96, y, h >= 2 ? YELLOW : c); else roofQuad(x + 0.04, z + q - 0.09, x + 0.96, z + q + 0.09, y, h >= 2 ? YELLOW : c); }
        }
        // the pitch: mown in bands, with its lines
        const px0 = rec.x0 + 3, px1 = rec.x1 - 2, pz0 = rec.y0 + 3, pz1 = rec.y1 - 2, y = B + 0.012, yl = B + 0.024, L = 0xf2efe6, t = 0.07;
        if (px1 - px0 > 6 && pz1 - pz0 > 6) {
          const bands = Math.round((px1 - px0) / 2); for (let i = 0; i < bands; i++) roofQuad(px0 + ((px1 - px0) * i) / bands, pz0, px0 + ((px1 - px0) * (i + 1)) / bands, pz1, y, i % 2 ? 0x4f8a3c : 0x5a9a44);
          const mx = (px0 + px1) / 2, mz = (pz0 + pz1) / 2, a = 0.5;
          const rectL = (x0: number, z0: number, x1: number, z1: number) => { roofQuad(x0, z0, x1, z0 + t, yl, L); roofQuad(x0, z1 - t, x1, z1, yl, L); roofQuad(x0, z0, x0 + t, z1, yl, L); roofQuad(x1 - t, z0, x1, z1, yl, L); };
          rectL(px0 + a, pz0 + a, px1 - a, pz1 - a); roofQuad(mx - t / 2, pz0 + a, mx + t / 2, pz1 - a, yl, L);
          for (let i = 0; i < 20; i++) { const t0 = (i / 20) * Math.PI * 2, t1 = ((i + 1) / 20) * Math.PI * 2, r0 = 1.7, r1 = 1.7 + t; b.quad(mx + Math.cos(t0) * r0, yl, mz - Math.sin(t0) * r0, mx + Math.cos(t1) * r0, yl, mz - Math.sin(t1) * r0, mx + Math.cos(t1) * r1, yl, mz - Math.sin(t1) * r1, mx + Math.cos(t0) * r1, yl, mz - Math.sin(t0) * r1, L); }
          roofQuad(mx - 0.12, mz - 0.12, mx + 0.12, mz + 0.12, yl, L);
          for (const s of [-1, 1]) { const ex = s < 0 ? px0 + a : px1 - a; rectL(Math.min(ex, ex - s * 2.4), mz - 3, Math.max(ex, ex - s * 2.4), mz + 3); rectL(Math.min(ex, ex - s * 0.9), mz - 1.4, Math.max(ex, ex - s * 0.9), mz + 1.4); roofQuad(ex - s * 1.7 - 0.09, mz - 0.09, ex - s * 1.7 + 0.09, mz + 0.09, yl, L); }
        }
        // a floodlight mast hard against each outer corner, its head of lamps leaning in over the pitch
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const mx = sx < 0 ? rec.x0 - 0.13 : rec.x1 + 1.13, mz = sz < 0 ? rec.y0 - 0.13 : rec.y1 + 1.13, hgt = top + 4.6;
          b.prism(6, 0.22, hgt, mx, B + hgt / 2, mz, 0x8d99a6, { tx: 0.6, tz: 0.6 }).prism(6, 0.34, 0.2, mx, B + 0.1, mz, 0x6f7275);
          const hx = mx - sx * 0.5, hz = mz - sz * 0.5, ry = Math.atan2(-sx, -sz);
          b.box(1.5, 0.9, 0.12, hx, B + hgt + 0.1, hz, 0x3a3f45, { ry, rx: 0 }).box(0.1, 0.1, 0.8, mx - sx * 0.25, B + hgt - 0.1, mz - sz * 0.25, 0x8d99a6, { ry });
          for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box(0.26, 0.26, 0.05, hx - sx * 0.07 + Math.cos(ry) * (i - 1.5) * 0.34, B + hgt - 0.1 + j * 0.4, hz - sz * 0.07 - Math.sin(ry) * (i - 1.5) * 0.34, 0xfff2c0, { ry });
        }
        break;
      }
      case 'carpark': {
        const deck = 0x4a4c52;
        for (const q of rects) roofQuad(q.x0, q.y0, q.x1, q.y1, B + q.h, deck);
        roofPaint(deck, false);
        // a low kerb round the deck, left open where the ramp and the steps come up
        for (const r of runs) { if (!r.top) continue; const f = frame(r), H = r.k1 - r.k0; for (let i = 0; i < r.n; i++) if (!r.blank[i]) { const ox = r.x + DIRY[r.d] * i + DIRX[r.d], oy = r.y - DIRX[r.d] * i + DIRY[r.d]; if (w.inb(ox, oy) && w.shape[w.idx(ox, oy, B + r.k0)]) continue; f.box(i + 0.5, H + 0.035, -0.06, 1, 0.07, 0.12, 0xc9c5ba); } }
        // bays painted along the two long edges, and arrows down the middle
        if (big) {
          const q = big, y = B + q.h + 0.026, L = 0xd8d8d8, longX = q.x1 - q.x0 >= q.y1 - q.y0;
          if (!longX) { for (let z = q.y0 + 2; z < q.y1 - 1.5; z += 1) { roofQuad(q.x1 - 2.2, z - 0.03, q.x1 - 0.2, z + 0.03, y, L); } roofQuad(q.x1 - 2.23, q.y0 + 2, q.x1 - 2.17, Math.floor(q.y1 - 1.5), y, L); }
          for (let x = q.x0 + 0.5; x < q.x1 - 0.4; x += 2) { roofQuad(x - 0.03, q.y0 + 0.2, x + 0.03, q.y0 + 2.2, y, L); if (longX) roofQuad(x - 0.03, q.y1 - 2.2, x + 0.03, q.y1 - 0.2, y, L); }
          const mz = (q.y0 + q.y1) / 2;
          for (let x = q.x0 + 1.5; x < q.x1 - 3; x += 3) { roofQuad(x, mz - 0.06, x + 1, mz + 0.06, y, YELLOW); b.quad(x + 1, y, mz - 0.22, x + 1, y, mz + 0.22, x + 1.4, y, mz, x + 1.4, y, mz, YELLOW); }
        }
        break;
      }
      case 'newari':
        // (a tiled roof is ground the simulation knows, and is drawn with it; a flat one is a terrace laid in brick tiles)
        if (rec.roof === 'flat') flatRoof(0xb59a7c, 0xd8bfa0, 0.2);
        else tiledRoof(b, rec.roof, rec.x0, rec.y0, rec.x1 + 1, rec.y1 + 1, B + top, TILES[rec.tint % 4]);
        break;
      case 'concrete': {
        flatRoof(0x9f9a8f, PAINT[rec.tint % PAINT.length][0], 0.26);
        if (rec.play) break;
        furnish(['blacktank', 'heater', 'laundry', 'stairhead', 'blacktank', 'pots', 'dish'], PAINT[rec.tint % PAINT.length][0], 0xbdb6a8, 3);
        // the next storey, not built yet: the ends of its columns, with the bars left standing
        for (const q of rects) for (const x of [q.x0 + 0.28, q.x1 - 0.28]) for (const z of [q.y0 + 0.28, q.y1 - 0.28]) {
          b.box(0.24, 0.34, 0.24, x, B + q.h + 0.17, z, 0xb3ac9e);
          for (const sx of [-0.07, 0.07]) for (const sz of [-0.07, 0.07]) b.box(0.022, 0.46, 0.022, x + sx, B + q.h + 0.57, z + sz, 0x6b3f2c);
        }
        break;
      }
      case 'shed': {
        const c = 0x6a7178, longX = rec.x1 - rec.x0 >= rec.y1 - rec.y0, y = yT;
        for (const q of rects) roofQuad(q.x0, q.y0, q.x1, q.y1, B + q.h, c);
        // a ribbed roof: a rib every half block along its length, a ridge, and two rows of roof lights
        const x0 = rec.x0, x1 = rec.x1 + 1, z0 = rec.y0, z1 = rec.y1 + 1;
        if (longX) { for (let z = z0 + 0.5; z < z1; z += 0.5) b.box(x1 - x0 - 0.1, 0.05, 0.06, cx, y + 0.025, z, c, { tone: 1.16 }); b.box(x1 - x0, 0.1, 0.24, cx, y + 0.05, cz, tone(c, 0.8)); }
        else { for (let x = x0 + 0.5; x < x1; x += 0.5) b.box(0.06, 0.05, z1 - z0 - 0.1, x, y + 0.025, cz, c, { tone: 1.16 }); b.box(0.24, 0.1, z1 - z0, cx, y + 0.05, cz, tone(c, 0.8)); }
        const along = longX ? x1 - x0 : z1 - z0, across = longX ? z1 - z0 : x1 - x0;
        for (let a = 2.5; a + 2 < along - 1; a += 4.5) for (const s of [-1, 1]) { const o = s * across * 0.3; if (longX) roofQuad(x0 + a, cz + o - 0.45, x0 + a + 2, cz + o + 0.45, y + 0.062, 0x9fd3e6); else roofQuad(cx + o - 0.45, z0 + a, cx + o + 0.45, z0 + a + 2, y + 0.062, 0x9fd3e6); }
        for (const r of runs) if (r.top && !r.inside) { const f = frame(r), H = r.k1 - r.k0; f.box(r.n / 2, H + 0.04, -0.06, r.n, 0.08, 0.12, tone(c, 0.8)); }
        // ventilators along the ridge
        for (let a = 2; a < along - 1.5; a += 3.5) { const vx = longX ? x0 + a : cx, vz = longX ? cz : z0 + a; b.prism(8, 0.5, 0.3, vx, y + 0.25, vz, 0x8d99a6).prism(8, 0.62, 0.06, vx, y + 0.43, vz, 0x55606a, { tx: 0.4, tz: 0.4 }); }
        if (rec.sign) flatText(rec.sign, cx, y + 0.075, cz + (longX ? across * 0.13 : 0), Math.min(along - 4, 9), 1.5, c, 0xe9e7df);
        // ---- inside, on the floor (seen when the roof is cut away): a lane from door to door between yellow lines, and bays marked along each wall
        const yf = B + 0.014, floor = (px: number, pz: number) => recOf(Math.floor(px), Math.floor(pz)) === rec.id && !cubeAt(Math.floor(px), Math.floor(pz), B);
        const mark = (ax: number, az: number, bx: number, bz: number, col: number) => { if (floor((ax + bx) / 2, (az + bz) / 2)) roofQuad(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), yf, col); };
        const P2 = (a: number, o: number, a2: number, o2: number, col: number) => (longX ? mark(x0 + a, cz + o, x0 + a2, cz + o2, col) : mark(cx + o, z0 + a, cx + o2, z0 + a2, col));
        for (let a = 0; a < along; a += 1) for (const s of [-1, 1]) P2(a, s * 2 - 0.05, a + 1, s * 2 + 0.05, YELLOW);
        for (let a = 1.5; a < along - 1.5; a += 2) P2(a, -0.05, a + 1, 0.05, 0xd8d8d8);
        for (const s of [-1, 1]) {
          const e = s * (across / 2 - 1.15), i = s * 3.2;
          for (let a = 1.5; a <= along - 1.5; a += 2.5) P2(a - 0.04, Math.min(e, i), a + 0.04, Math.max(e, i), 0xd8d8d8);
          for (let a = 1.5; a < along - 1.5; a += 1) P2(a, i - 0.04, a + 1, i + 0.04, 0xd8d8d8);
        }
        // keep-clear hatching just inside each big door
        for (const end of [1.2, along - 2.2]) for (let q = -1.8; q < 1.7; q += 0.5) P2(end, q, end + 1, q + 0.22, YELLOW);
        break;
      }
      case 'warehouse': {
        const low = tone(whWall, 0.72), rc = isBrick(whWall) ? 0x5d5f63 : tone(whWall, 0.8);
        if (rec.play) { flatRoof(rc, tone(whWall, 1.1)); break; }
        flatRoof(rc, low, 0.16);
        // a saw-tooth roof over the widest part: each tooth two blocks wide, glass in its upright face
        if (big && big.x1 - big.x0 >= 4 && big.y1 - big.y0 >= 4) {
          const q = big, y = B + q.h, longX = q.x1 - q.x0 >= q.y1 - q.y0, n = Math.floor(((longX ? q.x1 - q.x0 : q.y1 - q.y0) - 0.6) / 2), o0 = (longX ? q.x0 : q.y0) + ((longX ? q.x1 - q.x0 : q.y1 - q.y0) - n * 2) / 2, wd = (longX ? q.y1 - q.y0 : q.x1 - q.x0) - 0.6;
          for (let i = 0; i < n; i++) {
            const m = o0 + i * 2 + 1;
            // standing seams down each slope, half a block apart, 0.012 over it
            { const zc = longX ? (q.y0 + q.y1) / 2 : (q.x0 + q.x1) / 2, at = (t: number) => y + 0.6 - t * 0.28 + 0.012, sc = tone(whWall, 0.72);
              for (let s = -wd / 2 + 0.25; s < wd / 2 - 0.1; s += 0.5) {
                const s0 = zc + s - 0.025, s1 = zc + s + 0.025, t0 = 0.06, t1 = 1.96;
                if (longX) b.quad(m - 1 + t0, at(t0), s0, m - 1 + t0, at(t0), s1, m - 1 + t1, at(t1), s1, m - 1 + t1, at(t1), s0, sc);
                else b.quad(s0, at(t0), m - 1 + t0, s0, at(t1), m - 1 + t1, s1, at(t1), m - 1 + t1, s1, at(t0), m - 1 + t0, sc);
              } }
            if (longX) { b.box(2, 0.6, wd, m, y + 0.3, (q.y0 + q.y1) / 2, tone(whWall, 0.84), { drop: 0.56 }); b.box(0.03, 0.4, wd - 0.4, m - 1.005, y + 0.34, (q.y0 + q.y1) / 2, GLASS_PALE); lit.box(0.02, 0.4, wd - 0.4, m - 1.03, y + 0.34, (q.y0 + q.y1) / 2, LIT); }
            else { b.box(2, 0.6, wd, (q.x0 + q.x1) / 2, y + 0.3, m, tone(whWall, 0.84), { drop: 0.56, ry: -Math.PI / 2 }); b.box(wd - 0.4, 0.4, 0.03, (q.x0 + q.x1) / 2, y + 0.34, m - 1.005, GLASS_PALE); lit.box(wd - 0.4, 0.4, 0.02, (q.x0 + q.x1) / 2, y + 0.34, m - 1.03, LIT); }
          }
        } else furnish(['vents', 'skylight', 'vents', 'air'], low, tone(whWall, 1.16), 4);
        break;
      }
      case 'office':
        if (officeKind === 1) { flatRoof(style.roof, style.cop); if (!rec.play) furnish(style.things, tone(style.walls[0], 0.78), TRIM); break; }
        flatRoof(TAR, officeKind === 2 ? officeWall : tone(officeWall, 1.1), 0.2);
        if (!rec.play) {
          furnish(officeKind === 2 ? ['hut', 'air', 'air', 'vents', 'dish', 'air'] : ['air', 'hut', 'vents', 'air', 'aerial', 'dish', 'skylight'], tone(officeWall, 0.78), tone(officeWall, 1.16), 5);
          // a mast on the glass tower
          if (officeKind === 2 && inner.length > 12) { const c = inner[inner.length - 1]; b.box(0.05, 1.8, 0.05, c[0] + 0.5, B + c[2] + 0.9, c[1] + 0.5, DARK).box(0.3, 0.03, 0.03, c[0] + 0.5, B + c[2] + 1.4, c[1] + 0.5, DARK).box(0.08, 0.08, 0.08, c[0] + 0.5, B + c[2] + 1.82, c[1] + 0.5, 0xc0392b); }
        }
        break;
      default: {
        const diner = art === 'hall' && rec.place === 'diner';
        flatRoof(diner ? 0x6a7178 : style.roof, diner ? 0xc9d1d6 : style.cop, art === 'tenement' ? 0.14 : 0.2);
        if (rec.play) break;
        furnish(diner ? ['vents', 'air', 'vents'] : style.things, tone(style.walls[0], 0.78), TRIM, art === 'tenement' || art === 'townhouse' ? 4 : 5);
        const fr = runs.find(r => r.sign);
        if (art === 'hall' && rec.place === 'cityhall' && fr && big && big.x1 - big.x0 >= 5 && big.y1 - big.y0 >= 5) {
          // the clock tower on the roof at the front, under a dome (the lab's city hall)
          const f = frame(fr), H = fr.k1 - fr.k0, a = fr.n / 2, hgt = 1.6, wall = style.walls[0];
          f.box(a, H + hgt / 2, -1.1, 1.6, hgt, 1.6, wall); f.box(a, H + hgt, -1.1, 1.76, 0.1, 1.76, TRIM); f.box(a, H + 0.3, -1.1, 1.7, 0.06, 1.7, TRIM);
          const tx = f.wx(a, -1.1), tz = f.wz(a, -1.1);
          b.prism(8, 1.5, 0.7, tx, B + H + hgt + 0.4, tz, 0x4a8f8a, { tx: 0.25, tz: 0.25 }).box(0.04, 0.6, 0.04, tx, B + H + hgt + 1.0, tz, 0x8d99a6).prism(6, 0.12, 0.08, tx, B + H + hgt + 1.32, tz, PAL.brass);
          for (let d = 0; d < 4; d++) { const cf = new Fr(b, lit, tx + DIRX[d] * 0.8 - DIRY[d] * 0.8, B + H, tz + DIRY[d] * 0.8 + DIRX[d] * 0.8, DIRY[d], -DIRX[d], DIRX[d], DIRY[d]); cf.disc(0.8, hgt * 0.6, 0.5, 0.012, TRIM, 12); cf.disc(0.8, hgt * 0.6, 0.4, 0.024, 0xf2efe6, 12); cf.line(0.8, hgt * 0.6, 0.8, hgt * 0.6 + 0.3, 0.05, 0.036, DARK); cf.line(0.8, hgt * 0.6, 0.98, hgt * 0.6, 0.05, 0.036, DARK); }
          // and a flag at each end of the front
          for (const e of [0.6, fr.n - 0.6]) { f.box(e, H + 1.0, -0.4, 0.05, 2.0, 0.05, 0x8d99a6); f.box(e + 0.36, H + 1.76, -0.4, 0.66, 0.4, 0.02, e < 1 ? 0x2471a3 : 0xff6a2b); }
        }
        if (diner && fr && rec.sign) {
          // its name on the roof, on a board on two feet at the front edge
          const f = frame(fr), H = fr.k1 - fr.k0, a = fr.n / 2, wd = Math.min(fr.n - 1, 3.4);
          for (const s of [-1, 1]) f.box(a + s * wd * 0.4, H + 0.195, -0.5, 0.09, 0.39, 0.09, DARK); // (from the roof itself up into the board: they used to start a tenth of a block above it)
          f.box(a, H + 0.68, -0.5, wd + 0.14, 0.62, 0.1, DARK); into = P.g; text(f, rec.sign, a, H + 0.68, -0.444, wd, 0.5, RED, 0xffffff, true);
        }
        if (art === 'hall' && rec.place === 'motel' && fr && rec.sign) {
          // a tall sign standing on the roof's front corner
          const f = frame(fr), H = fr.k1 - fr.k0;
          f.box(0.8, H + 0.6, -0.5, 0.1, 1.2, 0.1, 0x8d99a6); f.box(0.8, H + 1.5, -0.5, 1.5, 0.74, 0.12, DARK); text(f, rec.sign, 0.8, H + 1.5, -0.438, 1.4, 0.64, TEAL, 0xffffff, true);
        }
        if (art === 'diner' && fr && rec.sign) {
          // the cafe's sign: a long board on two feet at the roof's front edge
          const f = frame(fr), H = fr.k1 - fr.k0, a = fr.n / 2, wd = Math.min(fr.n - 1, 2.8);
          for (const s of [-1, 1]) f.box(a + s * wd * 0.38, H + 0.17, -0.4, 0.09, 0.34, 0.09, DARK);
          f.box(a, H + 0.57, -0.4, wd + 0.12, 0.5, 0.1, style.signBg); text(f, rec.sign, a, H + 0.57, -0.344, wd, 0.4, style.signBg, 0xffffff, false);
        }
      }
    }
  }

  // ---- houses at any angle
  for (const z of angled) { const P = patchOf(z as unknown as Rec); into = P.g; drawHouse(w, z, P.b, P.lit, text); }
  for (const z of modern) { const P = patchOf(z as unknown as Rec); if (z.params!.kind === 'chowk') drawChowk(w, z, P.b, P.lit); else if (z.params!.kind === 'ason') { const f = drawAson(w, z, P.b, P.lit, P.g); if (f) moving.push(f); } else if (z.params!.kind === 'mandap') moving.push(drawMandap(w, z, P.b, P.lit, P.g, cutMat(new THREE.MeshLambertMaterial({ vertexColors: true })))); else moving.push(drawDhara(w, z, P.b, P.lit, P.g)); }

  // ---- the meshes
  const solid = cutMat(new THREE.MeshLambertMaterial({ vertexColors: true })), glow = cutMat(new THREE.MeshBasicMaterial({ color: LIT }));
  // (the shadows are cut away with the roofs: under the Shed's roof, a player sees the floor in daylight, not striped by the shadows of a roof that is not drawn)
  const depth = cutMat(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const lits: THREE.Mesh[] = [];
  let tris = 0, meshes = texts.length;
  for (const p of patches.values()) {
    if (p.b.tris) { const m = p.b.mesh(solid); m.receiveShadow = true; m.castShadow = true; m.customDepthMaterial = depth; p.g.add(m); tris += p.b.tris; meshes++; }
    if (p.lit.tris) { const m = new THREE.Mesh(p.lit.geometry(), glow); m.name = 'lit'; m.visible = false; p.g.add(m); lits.push(m); }
  }
  if (shade.tris) { const m = shade.mesh(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; group.add(m); }
  for (const t of texts) tris += 2;
  return { group, owns, update: time => { for (const m of moving) m(time); }, setNight: on => { for (const m of lits) m.visible = on; }, tris, meshes };
}
