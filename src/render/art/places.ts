// What says "this is a police station" or "this is a market" (docs/ART_REMAINING.md section
// 11): for each of the game's kinds of named place, a sign and a few things that belong to it.
// Each place has a building of its own, drawn with the same parts and care as the flats and the
// walk-ups (a plinth, framed windows with sills and lintels, a real door, courses, a cornice, a
// parapet, things on the roof, windows round the sides and back), and then what belongs to it.
// Each set is built on a lot about 7 wide and 6 deep, its front towards +z.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { board } from './street';
import { bricks } from './props';

const DK = 0x2b2f33, STEEL = 0x8d99a6, WOOD = 0x8a6b45, STONE = 0xcfc8ba, IRON = PAL.iron;
type Add = (o: THREE.Object3D, x: number, y: number, z: number, ry?: number) => void;

// ---- the kit: small things used by more than one place (x across, y up, z towards the front)
const K = {
  flag: (b: Build, x: number, z: number, c: number) => { b.prism(6, 0.06, 2.4, x, 1.2, z, STEEL).box(0.7, 0.42, 0.02, x + 0.38, 2.12, z, c).prism(6, 0.1, 0.06, x, 2.42, z, PAL.brass); },
  column: (b: Build, x: number, z: number, h = 1.6, y = 0) => { b.box(0.3, 0.1, 0.3, x, y + 0.05, z, STONE).prism(8, 0.22, h - 0.2, x, y + h / 2, z, STONE).box(0.32, 0.1, 0.32, x, y + h - 0.05, z, STONE); },
  canopy: (b: Build, x: number, z: number, w: number, d: number, h: number, c: number) => { b.box(w, 0.16, d, x, h, z, c).box(w + 0.06, 0.05, d + 0.06, x, h + 0.1, z, 0xf2efe6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.12, h, 0.12, x + sx * (w / 2 - 0.2), h / 2, z + sz * (d / 2 - 0.2), 0xe8e8e8); },
  pump: (b: Build, x: number, z: number) => { b.box(0.9, 0.1, 0.5, x, 0.05, z, 0x9a9da1).box(0.3, 0.7, 0.24, x, 0.45, z, 0xc0392b).box(0.26, 0.2, 0.25, x, 0.6, z, 0xf2efe6).box(0.32, 0.06, 0.26, x, 0.83, z, DK).box(0.03, 0.3, 0.03, x + 0.19, 0.5, z, DK); },
  clock: (b: Build, x: number, y: number, z: number) => { b.prism(8, 0.5, 0.06, x, y, z, 0xf2efe6, { rx: Math.PI / 2 }).box(0.03, 0.2, 0.02, x, y + 0.08, z + 0.035, DK).box(0.14, 0.03, 0.02, x + 0.06, y, z + 0.035, DK); },
  statue: (b: Build, x: number, z: number) => { b.box(0.5, 0.5, 0.5, x, 0.25, z, STONE).box(0.16, 0.36, 0.12, x, 0.68, z, 0x6f8f80).box(0.24, 0.3, 0.14, x, 1.0, z, 0x6f8f80).box(0.14, 0.14, 0.14, x, 1.22, z, 0x6f8f80).box(0.08, 0.3, 0.08, x + 0.16, 1.2, z, 0x6f8f80, { rz: -0.5 }); },
  cross: (b: Build, x: number, y: number, z: number, c = 0xf2efe6) => { b.box(0.08, 0.6, 0.08, x, y + 0.3, z, c).box(0.34, 0.08, 0.08, x, y + 0.42, z, c); },
  headstone: (b: Build, x: number, z: number, n: number) => { n % 3 === 2 ? K.cross(b, x, 0, z, 0xb8b2a6) : b.box(0.3, n % 3 ? 0.42 : 0.34, 0.08, x, n % 3 ? 0.21 : 0.17, z, 0xb8b2a6, { tx: n % 3 ? 0.7 : 1 }); b.box(0.34, 0.03, 0.7, x, 0.015, z + 0.4, 0x4a7a3a); },
  tyres: (b: Build, x: number, z: number, n = 3) => { for (let i = 0; i < n; i++) b.prism(8, 0.34, 0.11, x + (i % 2) * 0.02, 0.055 + i * 0.11, z, 0x16181b); },
  bunting: (b: Build, x0: number, x1: number, y: number, z: number) => { b.box(x1 - x0, 0.015, 0.015, (x0 + x1) / 2, y, z, DK); for (let x = x0 + 0.2, i = 0; x < x1; x += 0.3, i++) b.box(0.14, 0.14, 0.012, x, y - 0.08, z, [0xff6a2b, 0xf2efe6, 0x2471a3, 0xffd23f][i % 4], { tx: 0.1 }); },
  tallSign: (g: Add, b: Build, x: number, z: number, text: string, bg: string, h = 3) => { b.prism(6, 0.14, h, x, h / 2, z, STEEL); b.box(1.5, 0.74, 0.12, x, h + 0.3, z, DK); g(board(text, 1.4, 0.64, bg, '#ffffff', { lit: true }), x, h + 0.3, z + 0.062); },
  cabin: (b: Build, x: number, z: number, c = 0xd9a514) => { b.box(1.6, 0.9, 0.9, x, 0.55, z, c).box(1.66, 0.06, 0.96, x, 1.03, z, 0xe8e8e8).box(0.4, 0.3, 0.02, x - 0.4, 0.66, z + 0.455, PAL.glass).box(0.34, 0.66, 0.02, x + 0.4, 0.45, z + 0.455, 0x7a5a36); for (const sx of [-0.6, 0.6]) b.box(0.2, 0.1, 0.8, x + sx, 0.05, z, DK); },
  heap: (b: Build, x: number, z: number, c = 0xcdbb8a) => { b.prism(8, 1.3, 0.5, x, 0.25, z, c, { tx: 0.2, tz: 0.2 }); },
  skip: (b: Build, x: number, z: number) => { b.box(1.5, 0.5, 0.8, x, 0.3, z, 0xd9a514, { tx: 1.25, tz: 1.0 }).box(1.1, 0.02, 0.6, x, 0.552, z, 0x6b5a45); },
  transformer: (b: Build, x: number, z: number) => { b.box(0.8, 0.8, 0.6, x, 0.4, z, 0x7d8a99); for (let i = -1; i <= 1; i++) b.prism(6, 0.09, 0.3, x + i * 0.24, 0.95, z, 0x9c6b4a).box(0.02, 0.6, 0.62, x + i * 0.2, 0.4, z, 0x66727f); },
  stool: (b: Build, x: number, z: number) => { b.prism(6, 0.2, 0.05, x, 0.42, z, WOOD).prism(6, 0.05, 0.4, x, 0.2, z, DK); },
  parasol: (b: Build, x: number, z: number, c: number) => { b.prism(6, 0.05, 1.5, x, 0.75, z, 0xe8e8e8).prism(8, 1.5, 0.26, x, 1.5, z, c, { tx: 0.06, tz: 0.06 }); },
  lounger: (b: Build, x: number, z: number, c = 0xf2efe6) => { b.box(0.4, 0.06, 0.9, x, 0.16, z + 0.1, c).box(0.4, 0.06, 0.45, x, 0.3, z - 0.5, c, { rx: -0.7 }); for (const sz of [-0.3, 0.45]) b.box(0.36, 0.14, 0.04, x, 0.07, z + sz, DK); },
  towel: (b: Build, x: number, z: number, c: number) => { b.box(0.5, 0.012, 1.0, x, 0.006, z, c).box(0.5, 0.014, 0.1, x, 0.007, z - 0.3, 0xf2efe6).box(0.5, 0.014, 0.1, x, 0.007, z + 0.3, 0xf2efe6); },
  stall: (b: Build, x: number, z: number, c: number) => { b.box(1.4, 0.5, 0.7, x, 0.25, z, WOOD); for (const sx of [-0.66, 0.66]) b.box(0.05, 1.3, 0.05, x + sx, 0.65, z + 0.3, DK).box(0.05, 1.5, 0.05, x + sx, 0.75, z - 0.3, DK); for (let i = 0; i < 6; i++) b.box(0.25, 0.04, 0.95, x - 0.625 + i * 0.25, 1.42, z, i % 2 ? 0xf2efe6 : c, { rx: 0.2 }); for (let i = 0; i < 4; i++) b.box(0.26, 0.1, 0.4, x - 0.5 + i * 0.33, 0.55, z + 0.05, [0xe74c3c, 0xf1c40f, 0x2ecc71, 0xe67e22][i]); },
  hoop: (b: Build, x: number, z: number) => { b.prism(6, 0.08, 1.9, x, 0.95, z, STEEL).box(0.7, 0.5, 0.04, x, 1.8, z + 0.2, 0xf2efe6).box(0.26, 0.03, 0.26, x, 1.62, z + 0.36, 0xff6a2b); },
  rack: (b: Build, x: number, z: number) => { b.box(1.4, 0.04, 0.04, x, 0.4, z, STEEL); for (let i = 0; i < 5; i++) b.box(0.03, 0.4, 0.3, x - 0.6 + i * 0.3, 0.2, z, STEEL, { tz: 0.3 }); },
  fence: (b: Build, x0: number, x1: number, z: number, c = DK, h = 0.7) => { b.box(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, h, z, c).box(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, 0.1, z, c); for (let x = x0; x <= x1 + 0.01; x += 0.2) b.box(0.025, h + 0.06, 0.025, x, h / 2 + 0.03, z, c); },
  bulbs: (b: Build, x0: number, x1: number, y: number, z: number) => { for (let x = x0; x <= x1; x += 0.2) b.box(0.06, 0.06, 0.06, x, y, z, 0xfff2c0); },
};

// ---- the building a place stands in
const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, TRIM = 0xd9d2c4, STEP = 0x9e958a, TAR = 0x3f4247, METAL = 0x9aa7ad, WHITE = 0xf2efe6;
const tone = (c: number, k: number) => { const q = new THREE.Color(c); return new THREE.Color(Math.min(1, q.r * k), Math.min(1, q.g * k), Math.min(1, q.b * k)).getHex(); };
type Panel = (a: number, y: number, sw: number, sh: number, c: number, out: number) => void;
interface HallOpt {
  /** No building at all: an open place. */
  block?: boolean;
  /** Storeys; how wide; how high the ground storey is; how far the ground floor stands above the street (steps are drawn up to it). */
  st?: number; w?: number; G?: number; raise?: number; stepW?: number; land?: number;
  style?: 'stone' | 'brick' | 'render' | 'shed';
  /** The ground floor: a door between windows, a glazed front, or left bare for the place to fill. The floors above: tall sashes, arched windows, bands of glass, or none. */
  ground?: 'door' | 'glass' | 'bare'; gwin?: boolean; up?: 'sash' | 'arch' | 'ribbon' | 'none'; bays?: number;
  /** Where the name goes: on a board over the door, high on the front, or wherever the place puts it. */
  sign?: 'fascia' | 'top' | 'none';
  roof?: string[]; stripe?: number; doorC?: number; trim?: number;
}
/** What a place is told about its building, to hang its own things on it. */
interface Hall { top: number; G: number; F: number; y0: number; S: number; trim: number; wall: number; fp: Panel; sp: (s: number) => Panel; name: (x: number, y: number, z: number, wd: number, ht: number, ry?: number) => void }

function hall(b: Build, lit: Build, add: Add, wall: number, sign: string, color: string, o: HallOpt): Hall {
  const st = o.st ?? 2, style = o.style ?? 'render', w = o.w ?? 6, D = 2, Bk = -2.5, zc = -1.5, G = o.G ?? 1.45, U = 1.0, S = w / 2, raise = o.raise ?? 0;
  const y0 = 0.02 + raise, top = y0 + G + (st - 1) * U, low = tone(wall, 0.72);
  const trim = o.trim ?? (style === 'render' ? tone(wall, 1.14) : style === 'shed' ? tone(wall, 1.22) : TRIM);
  // (brick is a skin that stands a little proud of the wall, and everything fixed to the wall stands on the skin)
  const skin = style === 'brick' ? 0.014 : 0, F = -0.5 + skin;
  const fp: Panel = (x, y, sw, sh, c, out) => { const t = out + 0.02; b.box(sw, sh, t, x, y, F + out - t / 2, c); };
  const bp: Panel = (x, y, sw, sh, c, out) => { const t = out + 0.02; b.box(sw, sh, t, x, y, Bk - out + t / 2, c); };
  const sp = (sd: number): Panel => (z, y, sw, sh, c, out) => { const t = out + 0.02; b.box(t, sh, sw, sd * (S + skin + out - t / 2), y, z, c); };
  const name = (x: number, y: number, z: number, wd: number, ht: number, ry = 0) => { if (sign) add(board(sign, wd, ht, color, '#ffffff', { lit: true }), x, y, z, ry); };

  // the walls, the base they stand on, and the steps up to it
  b.box(w, top - y0, D, 0, (top + y0) / 2, zc, wall);
  if (raise > 0) {
    const n = Math.max(1, Math.round(raise / 0.08)), sw = o.stepW ?? 1.7, land = o.land ?? 0, f0 = -0.5 + 0.07;
    b.box(w + 0.14, raise, D + 0.14, 0, 0.02 + raise / 2, zc, tone(wall, 0.66));
    if (land) b.box(sw, raise, land, 0, 0.02 + raise / 2, f0 + land / 2, STEP);
    for (let i = 0; i < n; i++) { const hh = raise * (i + 1) / n; b.box(sw, hh, 0.16, 0, 0.02 + hh / 2, f0 + land + (n - 1 - i) * 0.16 + 0.08, STEP, { tone: i % 2 ? 0.94 : 1 }); }
  }
  if (style === 'brick') { bricks(b, w, top - y0 - 0.18, 0.02, wall, 0, y0 + 0.18, -0.5 + 0.004, false, 0.25, 0.62); for (const sd of [-1, 1]) bricks(b, D, top - y0 - 0.18, 0.02, wall, sd * (S + 0.004), y0 + 0.18, zc, true, 0.25, 0.62); }
  if (style === 'shed') for (let x = -S + 0.3; x < S - 0.1; x += 0.3) fp(x, (top + y0) / 2 + 0.06, 0.03, top - y0 - 0.34, tone(wall, 0.86), 0.006);
  if (style === 'stone') for (let y = y0 + 0.42; y < y0 + G - 0.12; y += 0.21) fp(0, y, w - 0.02, 0.014, tone(wall, 0.84), 0.006);   // the joints of big stones on the ground floor
  b.box(w + 0.1, 0.18, D + 0.1, 0, y0 + 0.09, zc, low);
  if (st > 1) b.box(w + 0.12, 0.07, D + 0.12, 0, y0 + G, zc, trim);
  if (o.stripe !== undefined) b.box(w + 0.05, 0.12, D + 0.05, 0, top - 0.2, zc, o.stripe);
  // the top: a cornice, a parapet, the roof inside it and what stands on the roof
  b.box(w + 0.2, 0.1, D + 0.2, 0, top - 0.01, zc, trim);
  if (style === 'stone') b.box(w + 0.11, 0.05, D + 0.11, 0, top - 0.105, zc, tone(trim, 0.9));
  const pc = tone(wall, 0.92);
  for (const sd of [-1, 1]) b.box(w, 0.2, 0.14, 0, top + 0.14, zc + sd * (D / 2 - 0.07), pc).box(0.14, 0.2, D - 0.28, sd * (S - 0.07), top + 0.14, zc, pc);
  b.box(w - 0.28, 0.02, D - 0.28, 0, top + 0.05, zc, style === 'shed' ? 0x6a7178 : TAR);
  const ry = top + 0.06;
  (o.roof ?? []).forEach((what, i) => {
    const x = [-S * 0.6, S * 0.6, -S * 0.2, S * 0.25][i % 4], z = zc + (i % 2 ? 0.2 : -0.2);
    switch (what) {
      case 'air': b.box(0.7, 0.4, 0.5, x, ry + 0.2, z, METAL).box(0.5, 0.02, 0.34, x, ry + 0.41, z, DK); break;
      case 'hut': b.box(0.9, 0.7, 0.9, x, ry + 0.35, z, low).box(0.98, 0.05, 0.98, x, ry + 0.725, z, trim).box(0.4, 0.56, 0.03, x, ry + 0.28, z + 0.46, 0x2a190e); break;
      case 'vents': for (const q of [-0.18, 0.18]) b.prism(6, 0.14, 0.34, x + q, ry + 0.17, z, METAL).prism(6, 0.2, 0.05, x + q, ry + 0.365, z, DK); break;
      case 'skylight': b.box(0.96, 0.06, 0.66, x, ry + 0.03, z, trim).box(0.86, 0.07, 0.56, x, ry + 0.035, z, 0x9fd3e6); break;
      case 'aerial': b.box(0.03, 1.3, 0.03, x, ry + 0.65, z, DK); for (const q of [0.8, 1.05]) b.box(0.46 - (q - 0.8), 0.02, 0.02, x, ry + q, z, DK); break;
      case 'dish': b.box(0.05, 0.3, 0.05, x, ry + 0.15, z, DK).prism(8, 0.44, 0.04, x, ry + 0.36, z + 0.05, WHITE, { rx: 0.7 }); break;
    }
  });

  // a window: glass with a bar across it, a lintel over it and a sill under it (a frame all round on a smooth wall); arched ones have a keystone
  // (which windows are lit at night is settled by where they are, so that it is the same every time)
  let nth = Math.round(wall) % 7;
  const lamp = (a: number, yc: number, wd: number, ht: number) => { if ((nth = (nth * 5 + 3) % 7) < 3) { const t = 0.036; lit.box(wd, ht * 0.5 - 0.02, t, a, yc - ht / 4 - 0.005, F + 0.036 - t / 2, PAL.windowLit); lit.box(wd, ht * 0.5 - 0.02, t, a, yc + ht / 4 + 0.022, F + 0.036 - t / 2, PAL.windowLit); } };
  const win = (P: Panel, a: number, yc: number, wd = 0.44, ht = 0.56, arch = false) => {
    P(a, yc, wd, ht, GLASS, 0.03); P(a, yc + 0.02, wd, 0.03, trim, 0.04); if (P === fp) lamp(a, yc, wd, ht);
    if (style === 'render' || style === 'shed') { P(a, yc + ht / 2 + 0.03, wd + 0.12, 0.05, trim, 0.045); for (const q of [-1, 1]) P(a + q * (wd / 2 + 0.03), yc, 0.05, ht, trim, 0.045); }
    else P(a, yc + ht / 2 + 0.05, wd + 0.16, 0.09, trim, 0.055);
    if (arch) { P(a, yc + ht / 2 + 0.09, 0.12, 0.17, trim, 0.07); for (const q of [-1, 1]) P(a + q * (wd / 2 + 0.035), yc, 0.05, ht, trim, 0.045); }
    P(a, yc - ht / 2 - 0.03, wd + 0.14, 0.06, trim, 0.075);
  };
  const bays = o.bays ?? 6, bx = (i: number) => (i - (bays - 1) / 2) * ((w - 1.1) / (bays - 1)), up = o.up ?? 'sash', where = o.sign ?? 'fascia';
  for (let k = 1; k < st; k++) {
    const yc = y0 + G + (k - 1) * U + 0.5, named = where === 'top' && k === st - 1;
    if (up === 'sash' || up === 'arch') for (let i = 0; i < bays; i++) { if (!(named && Math.abs(bx(i)) < 1.6)) win(fp, bx(i), yc, 0.44, 0.56, up === 'arch'); }
    if (up === 'ribbon') for (const [x0, x1] of named ? [[-S + 0.45, -1.55], [1.55, S - 0.45]] : [[-S + 0.45, S - 0.45]]) {
      const l = x1 - x0, m = (x0 + x1) / 2, n = Math.max(1, Math.round(l / 0.56));
      fp(m, yc, l, 0.5, GLASS, 0.03); for (let i = 0; i <= n; i++) fp(x0 + (l * i) / n, yc, 0.04, 0.5, trim, 0.04);
      for (let i = 0; i < n; i++) if ((nth = (nth * 5 + 3) % 7) < 3) lit.box(l / n - 0.04, 0.5, 0.036, x0 + (l * (i + 0.5)) / n, yc, F + 0.018, PAL.windowLit);
      fp(m, yc + 0.27, l + 0.08, 0.04, trim, 0.045); fp(m, yc - 0.28, l + 0.1, 0.06, trim, 0.065);
    }
  }
  // round the sides and the back, plainer
  for (let k = 0; k < st; k++) {
    const yc = k ? y0 + G + (k - 1) * U + 0.5 : y0 + 0.68;
    for (const sd of [-1, 1]) for (const z of [-1.05, -1.95]) win(sp(sd), z, yc, 0.4, k ? 0.56 : 0.6);
    for (let i = 0; i < bays; i++) { bp(bx(i), yc, 0.44, 0.56, GLASS, 0.03); bp(bx(i), yc - 0.31, 0.58, 0.06, trim, 0.06); }
  }
  // the ground floor
  const g = o.ground ?? 'door';
  if (g === 'door') {
    const dc = o.doorC ?? 0x2a190e;
    fp(0, y0 + 0.52, 1.02, 1.04, trim, 0.03);
    for (const q of [-1, 1]) { fp(q * 0.21, y0 + 0.45, 0.4, 0.88, dc, 0.045); fp(q * 0.21, y0 + 0.57, 0.24, 0.4, GLASS_PALE, 0.055); fp(q * 0.05, y0 + 0.42, 0.03, 0.12, PAL.brass, 0.06); }
    fp(0, y0 + 0.96, 0.82, 0.1, GLASS_PALE, 0.045);
    for (const q of [-1, 1]) { fp(q * 0.68, y0 + 0.74, 0.05, 0.05, DK, 0.08); fp(q * 0.68, y0 + 0.84, 0.09, 0.16, 0xfff2c0, 0.1); }   // a lamp each side
    if (!raise) b.box(1.5, 0.05, 0.4, 0, y0 + 0.025, -0.5 + 0.2, STEP);
    if (o.gwin !== false) for (const x of S >= 3 ? [1.75, 2.5] : [1.6]) for (const q of [-1, 1]) win(fp, q * x, y0 + 0.68, 0.46, 0.62, up === 'arch');
  }
  if (g === 'glass') {
    // a glazed front: tall panes between thin posts on a low base, a rail across at door height, and a pair of doors in the middle
    const l = w - 0.9, n = Math.round(l / 0.7);
    fp(0, y0 + 0.57, l, 0.9, GLASS_PALE, 0.03); lit.box(l, 0.9, 0.036, 0, y0 + 0.57, F + 0.018, PAL.windowLit); fp(0, y0 + 0.1, l + 0.1, 0.1, low, 0.06); fp(0, y0 + 1.03, l + 0.1, 0.05, trim, 0.05); fp(0, y0 + 0.86, l, 0.03, trim, 0.04);
    for (let i = 0; i <= n; i++) fp(-l / 2 + (l * i) / n, y0 + 0.57, 0.05, 0.9, trim, 0.045);
    fp(0, y0 + 0.45, 0.9, 0.84, GLASS, 0.066); fp(0, y0 + 0.45, 0.03, 0.84, trim, 0.072); for (const q of [-1, 1]) { fp(q * 0.47, y0 + 0.45, 0.05, 0.9, DK, 0.072); fp(q * 0.1, y0 + 0.45, 0.02, 0.2, 0xc9d1d6, 0.078); }
    fp(0, y0 + 0.925, 0.99, 0.05, DK, 0.072);
  }
  if (where === 'fascia') { fp(0, y0 + 1.22, 2.56, 0.36, DK, 0.05); name(0, y0 + 1.22, F + 0.057, 2.44, 0.28); }
  if (where === 'top') { fp(0, top - 0.42, 2.9, 0.52, DK, 0.05); name(0, top - 0.42, F + 0.057, 2.76, 0.42); }
  return { top, G, F, y0, S, trim, wall, fp, sp, name };
}

export interface PlaceSet { kind: string; name: string; sign: string; color: string; make: () => THREE.Group }
/** One set: the place's building, if it has one, and whatever `dress` adds on it and in front of it. */
function set(kind: string, name: string, sign: string, color: string, wall: number, dress: (b: Build, add: Add, B: Hall) => void, opt: HallOpt = {}): PlaceSet {
  return { kind, name, sign, color, make: () => {
    const g = new THREE.Group(), b = new Build(), lit = new Build();
    const add: Add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
    b.box(7, 0.02, 6, 0, 0.01, 0.5, PAL.pavement);
    const B = opt.block !== false ? hall(b, lit, add, wall, sign, color, opt) : (null as unknown as Hall);
    dress(b, add, B);
    g.add(b.mesh());
    // the windows that are lit at night: shown only then
    if (opt.block !== false) { const m = new THREE.Mesh(lit.geometry(), new THREE.MeshBasicMaterial({ color: PAL.windowLit })); m.name = 'lit'; m.visible = false; g.add(m); }
    return g;
  } };
}
const CEMETERY = set('cemetery', 'Cemetery', '', '#000', 0, b => { b.box(6.6, 0.012, 5, 0, 0.026, 0.3, PAL.grass); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) K.headstone(b, -2.4 + i * 1.2, -1.6 + r * 1.5, i + r); K.fence(b, -3.3, -0.6, 2.9); K.fence(b, 0.6, 3.3, 2.9); for (const x of [-0.6, 0.6]) b.box(0.2, 1.1, 0.2, x, 0.55, 2.9, STONE); b.box(1.4, 0.12, 0.14, 0, 1.2, 2.9, DK); }, { block: false });
const SITE = set('site', 'Building site', '', '#000', 0, b => { for (let x = -3.2; x < 3.2; x += 0.4) b.box(0.38, 0.9, 0.04, x + 0.2, 0.47, 2.9, x % 0.8 < 0.4 ? 0xd9a514 : 0xcaa040); b.box(0.3, 4.2, 0.3, -2, 2.1, -1.2, 0xd9a514).box(4.4, 0.2, 0.2, -0.4, 4.1, -1.2, 0xd9a514).box(0.5, 0.4, 0.5, -2.9, 4.0, -1.2, 0x7d8a99).box(0.02, 1.6, 0.02, 1.2, 3.2, -1.2, DK).box(0.3, 0.3, 0.3, 1.2, 2.3, -1.2, 0x7d8a99); K.cabin(b, 1.9, -1.4); K.heap(b, -0.2, 1); K.heap(b, 1.1, 1.5, 0x9a958a); K.skip(b, -2.2, 1.4); for (let i = 0; i < 3; i++) b.box(1.6, 0.08, 0.14, 2.2, 0.04 + i * 0.08, 1.4 + (i % 2) * 0.1, 0xb9a48c); }, { block: false });
const SUBSTATION = set('substation', 'Substation', 'DANGER', '#d9a514', 0, (b, add) => { for (const x of [-1.6, 0, 1.6]) K.transformer(b, x, -0.6); for (const x of [-2.4, 2.4]) b.box(0.08, 2, 0.08, x, 1, -1.6, STEEL); b.box(4.9, 0.06, 0.06, 0, 1.9, -1.6, STEEL); K.fence(b, -3, 3, 1.2, STEEL, 1.0); add(board('⚡ DANGER', 0.9, 0.3, '#f1c40f', '#111111'), 0, 0.7, 1.22); }, { block: false });
const SKATE = set('skate', 'Skate park', '', '#000', 0, b => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(0.21, 0.06 + i * i * 0.0185, 3, s * (0.5 + i * 0.2), (0.06 + i * i * 0.0185) / 2 + 0.02, -0.6, 0x9a958a); for (const s of [-1, 1]) b.box(0.8, 1.26, 3, s * 2.7, 0.65, -0.6, 0x9a958a).box(0.05, 0.05, 3, s * 2.32, 1.3, -0.6, STEEL); b.box(1.8, 0.04, 0.04, -1.6, 0.4, 2, STEEL).box(0.04, 0.4, 0.04, -2.4, 0.2, 2, STEEL).box(0.04, 0.4, 0.04, -0.8, 0.2, 2, STEEL).box(1.4, 0.3, 0.6, 1.6, 0.17, 2, 0x9a958a).box(1.4, 0.03, 0.03, 1.6, 0.335, 1.72, 0xd9a514); }, { block: false });
const BEACHBAR = set('beachbar', 'Beach bar', 'TIKI BAR', '#d68910', 0, (b, add) => { b.box(7, 0.014, 6, 0, 0.027, 0.5, PAL.sand); b.box(2.6, 0.6, 1.2, 0, 0.32, -0.8, WOOD); for (const sx of [-1.2, 1.2]) for (const sz of [-1.3, -0.3]) b.prism(6, 0.1, 1.7, sx, 0.85, sz, 0x6f5536); b.prism(4, 4.6, 0.9, 0, 2.1, -0.8, 0xc9a55a, { tx: 0.15, tz: 0.15, ry: Math.PI / 4 }); for (const x of [-0.9, 0, 0.9]) K.stool(b, x, 0.2); add(board('TIKI BAR', 1.6, 0.3, '#5a3b24', '#ffd23f'), 0, 1.5, -0.14); K.parasol(b, -2.4, 1.6, 0xff6a2b); K.lounger(b, -2.4, 2.2); K.parasol(b, 2.4, 1.4, 0x2471a3); K.lounger(b, 2.7, 2.1); add(board('COLD\nDRINKS', 0.5, 0.6, '#16181b', '#f2efe6'), 1.9, 0.5, 0.3, -0.3); }, { block: false });
const GOLF = set('golf', 'Golf course', '', '#000', 0, b => { b.box(7, 0.012, 6, 0, 0.026, 0.5, 0x4f8a3c).prism(8, 3.4, 0.014, 0.6, 0.033, 0.2, 0x6fb04f).prism(8, 1.6, 0.016, -2.1, 0.034, 1.8, PAL.sand, { tz: 0.6 }).prism(8, 0.14, 0.02, 0.9, 0.04, 0, 0x16181b).box(0.03, 1.1, 0.03, 0.9, 0.55, 0, 0xf2efe6).box(0.4, 0.24, 0.02, 1.1, 0.96, 0, 0xc0392b, { tx: 0.1 }); for (const [x, z] of [[-0.2, 0.6], [1.6, 1.1]]) b.box(0.08, 0.08, 0.08, x, 0.07, z, 0xffffff); }, { block: false });
const MARKET = set('market', 'Market', '', '#000', 0, b => { K.stall(b, -2, -0.6, 0xc0392b); K.stall(b, 0, -0.6, 0x1e8449); K.stall(b, 2, -0.6, 0x2471a3); K.stall(b, -1, 1.7, 0xd68910); K.stall(b, 1.2, 1.7, 0x7d3c98); for (const [x, z] of [[-2.6, 1.6], [2.8, 1.5], [0.1, 0.6]]) b.box(0.4, 0.26, 0.3, x, 0.15, z, WOOD); }, { block: false });
const TOWER = set('tower', 'Radio tower', '', '#000', 0, b => {
    // a slender mast in red and white bands, narrowing as it rises, on a concrete foot, with stays and a red light
    b.box(1.0, 0.2, 1.0, 0, 0.12, -0.5, 0x9a9da1);
    for (let i = 0; i < 7; i++) { const w0 = 0.6 - i * 0.07; b.prism(4, w0 * 1.41, 0.9, 0, 0.67 + i * 0.9, -0.5, i % 2 ? 0xf2efe6 : 0xc0392b, { tx: (w0 - 0.07) / w0, tz: (w0 - 0.07) / w0, ry: Math.PI / 4 }); }
    for (const y of [2.5, 4.3]) b.box(1.1, 0.05, 0.05, 0, y, -0.5, STEEL).prism(8, 0.36, 0.1, 0.6, y, -0.5, 0xe8e8e8, { rz: Math.PI / 2 });
    b.box(0.05, 1.0, 0.05, 0, 7.0, -0.5, STEEL).box(0.12, 0.12, 0.12, 0, 7.56, -0.5, 0xff2b2b);
    K.cabin(b, 2, 0.6, 0x7d8a99); K.fence(b, -3, 3, 2.6, STEEL, 0.9);
  }, { block: false });
const RED = 0xc0392b, BLUE = 0x2471a3, ROOF = 0x5a4a42;
/** A tower standing up out of the roof at the front, with a clock on its face: the clock is set on the wall, not in front of it. */
function clockTower(b: Build, B: Hall, hgt: number, cap: 'spire' | 'dome') {
  const y = B.top, z = -1.17, f = z + 0.7;
  b.box(1.4, hgt, 1.4, 0, y + hgt / 2, z, B.wall).box(1.56, 0.1, 1.56, 0, y + hgt, z, B.trim).box(1.5, 0.06, 1.5, 0, y + 0.3, z, B.trim);
  b.prism(8, 0.74, 0.05, 0, y + hgt * 0.62, f + 0.025, B.trim, { rx: Math.PI / 2 }); K.clock(b, 0, y + hgt * 0.62, f + 0.06);
  for (const sd of [-1, 1]) b.box(0.03, 0.5, 0.4, sd * 0.705, y + hgt * 0.62, z, 0x3a332c);                  // louvres in the sides, where the bell is
  if (cap === 'spire') b.prism(4, 2.1, 1.0, 0, y + hgt + 0.55, z, 0x4a6a62, { tx: 0.04, tz: 0.04, ry: Math.PI / 4 });
  else b.prism(8, 1.3, 0.6, 0, y + hgt + 0.35, z, 0x4a8f8a, { tx: 0.25, tz: 0.25 }).box(0.04, 0.6, 0.04, 0, y + hgt + 0.95, z, STEEL).prism(6, 0.1, 0.06, 0, y + hgt + 1.26, z, PAL.brass);
}

export const PLACES: PlaceSet[] = [
  set('police', 'Police station', 'POLICE', '#1f4fd8', 0xa58a6c, (b, _a, B) => {
    for (const x of [-1.0, 1.0]) b.prism(6, 0.07, 1.3, x, 0.67, -0.05, IRON).box(0.2, 0.26, 0.2, x, 1.42, -0.05, 0x2255ff);                 // the blue lamps
    for (const x of [-2.5, -1.75, 1.75, 2.5]) for (const q of [-0.13, 0, 0.13]) B.fp(x + q, B.y0 + 0.68, 0.025, 0.62, DK, 0.05);           // bars on the ground floor
    K.flag(b, 2.9, 0.3, 0x1f4fd8); for (const x of [-2.6, -1.5, -0.4]) b.box(0.05, 0.012, 1.7, x, 0.026, 2.2, PAL.paint);
    b.box(2.3, 0.012, 0.05, -1.5, 0.026, 1.38, PAL.paint);
  }, { style: 'brick', up: 'sash', roof: ['aerial', 'air', 'vents'], doorC: 0x1f3a6b }),
  set('hospital', 'Hospital', 'HOSPITAL', '#d22b2b', 0xeeeae0, (b, _a, B) => {
    K.canopy(b, 0, 0.7, 3, 2.2, 1.25, WHITE); b.box(2.7, 0.38, 0.08, 0, 1.565, 1.74, 0xd22b2b); B.name(0, 1.565, 1.786, 2.56, 0.3);
    // a red cross on a white board on the roof, and where the ambulance stops
    for (const x of [-0.3, 0.3]) b.box(0.06, 0.3, 0.06, x, B.top + 0.21, -0.75, DK);
    b.box(0.9, 0.9, 0.08, 0, B.top + 0.8, -0.75, WHITE).box(0.6, 0.18, 0.02, 0, B.top + 0.8, -0.7, 0xd22b2b).box(0.18, 0.6, 0.02, 0, B.top + 0.8, -0.699, 0xd22b2b);
    b.box(2.8, 0.012, 0.08, 0, 0.026, 2.4, 0xd22b2b).box(0.08, 0.012, 1.2, -1.4, 0.026, 2.95, 0xd22b2b).box(0.08, 0.012, 1.2, 1.4, 0.026, 2.95, 0xd22b2b);
  }, { st: 3, style: 'render', up: 'ribbon', ground: 'glass', sign: 'none', stripe: 0xd22b2b, roof: ['hut', 'air', 'vents'] }),
  set('fire', 'Fire station', 'FIRE', '#c0392b', 0xa8553f, (b, _a, B) => {
    for (const x of [-1.72, 1.72]) {
      // an engine door: red, in sections, with a row of panes
      B.fp(x, B.y0 + 0.5, 2.02, 1.02, TRIM, 0.03); B.fp(x, B.y0 + 0.49, 1.9, 0.98, RED, 0.05);
      for (const y of [0.25, 0.5, 0.94]) B.fp(x, B.y0 + y, 1.9, 0.02, 0x8f2a20, 0.056);
      for (let i = 0; i < 5; i++) B.fp(x - 0.68 + i * 0.34, B.y0 + 0.72, 0.26, 0.16, GLASS_PALE, 0.056);
      for (let i = 0; i < 4; i++) b.box(0.07, 0.012, 1.5, x - 0.7 + i * 0.47, 0.026, 0.5, PAL.paintYellow, { ry: 0.5 });                       // keep clear
    }
    // the hose tower rising behind, with slits and a cap; a bell over the name; a flag
    b.box(0.95, B.top + 1.5, 0.95, 2.4, (B.top + 1.5) / 2 + 0.02, -1.95, tone(B.wall, 0.92)).box(1.08, 0.1, 1.08, 2.4, B.top + 1.55, -1.95, TRIM).prism(4, 1.5, 0.4, 2.4, B.top + 1.8, -1.95, ROOF, { tx: 0.05, tz: 0.05, ry: Math.PI / 4 });
    for (const y of [0.5, 1.0]) b.box(0.16, 0.34, 0.03, 2.4, B.top + y, -1.465, 0x2a2420);
    b.prism(8, 0.26, 0.22, 0, B.y0 + B.G + 0.42, B.F + 0.14, PAL.brass, { tx: 0.5, tz: 0.5 }).box(0.06, 0.06, 0.16, 0, B.y0 + B.G + 0.55, B.F + 0.08, DK);
    K.flag(b, -3.1, 0.4, RED);
  }, { style: 'brick', ground: 'bare', up: 'sash', roof: ['vents', 'air'] }),
  set('school', 'School', 'SCHOOL', '#d68910', 0xb08d62, (b, _a, B) => {
    // a bell turret on the roof
    b.box(0.6, 0.6, 0.6, 0, B.top + 0.36, -1.5, B.wall).box(0.3, 0.3, 0.03, 0, B.top + 0.4, -1.19, 0x2a2420).box(0.7, 0.06, 0.7, 0, B.top + 0.69, -1.5, TRIM).prism(4, 1.0, 0.45, 0, B.top + 0.94, -1.5, ROOF, { tx: 0.05, tz: 0.05, ry: Math.PI / 4 });
    K.hoop(b, 2.4, 1.2); K.flag(b, -3.0, 0.3, 0xd68910); b.box(2.2, 0.012, 0.05, 2.2, 0.026, 2.4, PAL.paint).box(3, 0.012, 0.9, -1.2, 0.026, 2.5, PAL.paintYellow); K.fence(b, -3.2, 3.2, 3.3, 0x6f7b85, 0.5);
  }, { style: 'brick', up: 'sash', bays: 7, roof: ['vents', 'skylight'], doorC: 0x1e5631 }),
  set('university', 'University', 'UNIVERSITY', '#6c3483', 0xb9a48c, (b, _a, B) => {
    clockTower(b, B, 1.5, 'spire');
    b.box(2.0, 0.012, 2, -1.9, 0.026, 1.7, PAL.grass).box(2.0, 0.012, 2, 1.9, 0.026, 1.7, PAL.grass); K.rack(b, 2, 0.35); K.statue(b, -1.9, 1.7);
  }, { style: 'stone', up: 'arch', roof: ['skylight', 'vents'] }),
  set('bank', 'Bank', 'BANK', '#1e6b3a', 0xcfc8ba, (b, _a, B) => {
    // a portico: four columns on the landing carrying a beam with the name on it and a gable over that
    const z = B.F + 0.4, y = B.y0 + B.G;
    for (const x of [-1.6, -0.75, 0.75, 1.6]) K.column(b, x, z, B.G, B.y0);
    b.box(3.8, 0.4, 0.62, 0, y + 0.2, z, STONE).box(3.9, 0.05, 0.7, 0, y + 0.425, z, TRIM).box(3.8, 0.5, 0.56, 0, y + 0.7, z, STONE, { tx: 0.03 });
    B.name(0, y + 0.2, z + 0.316, 2.3, 0.28);
    for (const x of [-2.6, 2.6]) b.box(0.5, 0.3, 0.5, x, 0.17, 0.2, STONE).lump(0.5, 0.36, x, 0.48, 0.2, 0x3f8f3a);                                // clipped shrubs in stone tubs
  }, { style: 'stone', up: 'arch', sign: 'none', raise: 0.16, stepW: 3.9, land: 0.7, doorC: 0x6b4a1c, roof: ['air'] }),
  set('court', 'Court', 'COURT', '#5d4037', 0xd2cbbd, (b, _a, B) => {
    // broad steps, and four columns the full height of the front carrying a beam with the name and a gable
    const z = B.F + 0.45, hh = B.top - B.y0 - 0.1;
    for (const x of [-1.75, -0.65, 0.65, 1.75]) K.column(b, x, z, hh, B.y0);
    b.box(4.2, 0.42, 0.66, 0, B.top + 0.11, z, STONE).box(4.3, 0.05, 0.74, 0, B.top + 0.345, z, TRIM).box(4.2, 0.6, 0.6, 0, B.top + 0.67, z, STONE, { tx: 0.03 });
    B.name(0, B.top + 0.11, z + 0.336, 2.3, 0.28);
    for (const x of [-2.7, 2.7]) { b.box(0.4, 0.5, 0.4, x, 0.27, 0.9, STONE); b.prism(6, 0.05, 0.7, x, 0.87, 0.9, IRON).box(0.16, 0.18, 0.16, x, 1.3, 0.9, 0xfff2c0); }   // lamps on stone posts
  }, { style: 'stone', up: 'arch', sign: 'none', raise: 0.32, stepW: 4.6, land: 0.8, doorC: 0x3a2a1c }),
  set('cityhall', 'City hall', 'CITY HALL', '#2471a3', 0xb9a48c, (b, _a, B) => {
    clockTower(b, B, 1.3, 'dome');
    // a balcony over the door, on brackets, with a rail
    const y = B.y0 + B.G + 0.05, z = B.F + 0.22;
    b.box(1.7, 0.06, 0.44, 0, y, z, TRIM); for (const x of [-0.7, 0.7]) b.box(0.08, 0.16, 0.3, x, y - 0.1, z - 0.06, TRIM);
    b.box(1.7, 0.03, 0.03, 0, y + 0.33, z + 0.2, IRON); for (let x = -0.84; x <= 0.85; x += 0.14) b.box(0.02, 0.3, 0.02, x, y + 0.18, z + 0.2, IRON);
    K.flag(b, -2.6, 0.6, BLUE); K.flag(b, 2.6, 0.6, 0xff6a2b); b.box(5, 0.012, 2.2, 0, 0.026, 2.0, 0xb5ab98);
  }, { style: 'stone', up: 'arch', raise: 0.16, stepW: 2.2, roof: ['air'] }),
  set('museum', 'Museum', 'MUSEUM', '#7d3c98', 0xcfc8ba, (b, _a, B) => {
    // no windows above: tall banners hang between flat piers, under a carved band
    const y = B.y0 + B.G + 0.5;
    for (const x of [-2.6, -1.3, 1.3, 2.6]) B.fp(x, y, 0.2, 0.9, tone(B.wall, 1.07), 0.04);
    [0x7d3c98, 0xff6a2b].forEach((c, i) => { const x = i ? 1.95 : -1.95; B.fp(x, y, 0.56, 0.74, c, 0.05); B.fp(x, y + 0.35, 0.66, 0.04, DK, 0.07); B.fp(x, y - 0.2, 0.3, 0.06, WHITE, 0.056); });
    for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) B.fp(-2.4 + i * 0.6, B.top - 0.26, 0.34, 0.12, tone(B.wall, 0.86), 0.02);
    B.fp(0, y, 1.5, 0.6, tone(B.wall, 0.88), 0.02); B.fp(0, y, 1.1, 0.34, GLASS, 0.03); B.fp(0, y, 1.1, 0.03, B.trim, 0.04);                          // one long window over the door
    // two columns at the door carrying a beam with the name on it
    for (const x of [-1.5, 1.5]) K.column(b, x, B.F + 0.3, 1.07, B.y0);
    b.box(3.4, 0.36, 0.5, 0, B.y0 + 1.25, B.F + 0.3, STONE); B.name(0, B.y0 + 1.25, B.F + 0.556, 2.3, 0.27);
    K.statue(b, 0, 2.3);
  }, { style: 'stone', up: 'none', sign: 'none', raise: 0.24, stepW: 3.2, land: 0.5, roof: ['skylight', 'skylight', 'air'] }),
  set('church', 'Church', 'ST SALT', '#5d4037', 0, (b, add) => {
    // a nave with a steep roof and its gable to the street, a tower at the corner with a spire, pointed windows
    const wall = 0xcfc8ba, tr = TRIM, nx = 0.7, fz = 0.1, P: Panel = (x, y, sw, sh, c, out) => { const t = out + 0.02; b.box(sw, sh, t, x, y, fz + out - t / 2, c); };
    b.box(3.4, 1.6, 2.6, nx, 0.82, -1.2, wall).box(3.5, 0.16, 2.7, nx, 0.1, -1.2, tone(wall, 0.72));
    b.box(3.7, 1.15, 2.5, nx, 2.195, -1.25, ROOF, { tx: 0.02 }).box(3.4, 1.08, 0.1, nx, 2.16, 0.05, wall, { tx: 0.02 }).box(3.74, 0.06, 2.6, nx, 1.65, -1.22, tr);
    P(nx, 0.52, 0.74, 1.0, tr, 0.03); P(nx, 0.45, 0.56, 0.86, 0x3a2a1c, 0.045); P(nx, 0.45, 0.02, 0.86, 0x1f1610, 0.05); b.box(0.56, 0.3, 0.06, nx, 1.03, fz + 0.02, 0x3a2a1c, { tx: 0.1 });
    b.box(1.2, 0.05, 0.4, nx, 0.045, fz + 0.2, STEP);
    b.prism(8, 0.8, 0.04, nx, 1.85, fz + 0.02, tr, { rx: Math.PI / 2 }).prism(8, 0.62, 0.04, nx, 1.85, fz + 0.03, 0x2f5f8a, { rx: Math.PI / 2 }); P(nx, 1.85, 0.62, 0.03, tr, 0.055); P(nx, 1.85, 0.03, 0.62, tr, 0.055);
    for (const q of [-1.1, 1.1]) { P(nx + q, 0.8, 0.3, 0.7, 0x2f5f8a, 0.03); b.box(0.3, 0.2, 0.05, nx + q, 1.25, fz + 0.005, 0x2f5f8a, { tx: 0.1 }); P(nx + q, 0.42, 0.4, 0.05, tr, 0.06); }
    for (const z of [-2.0, -1.2, -0.4]) {
      b.box(0.05, 0.7, 0.3, nx + 1.705, 0.85, z, 0x2f5f8a).box(0.07, 0.05, 0.4, nx + 1.72, 0.47, z, tr).box(0.22, 1.2, 0.2, nx + 1.8, 0.62, z + 0.4, tone(wall, 0.9), { tx: 0.5 });   // windows and buttresses down the side
    }
    const tx = -1.65, tz = -0.55, th = 3.3;
    b.box(1.3, th, 1.3, tx, th / 2 + 0.02, tz, wall).box(1.4, 0.16, 1.4, tx, 0.1, tz, tone(wall, 0.72)).box(1.42, 0.07, 1.42, tx, 1.7, tz, tr).box(1.46, 0.1, 1.46, tx, th + 0.02, tz, tr);
    for (const [dx, dz, lx, lz] of [[0, 0.655, 0.4, 0.03], [0.655, 0, 0.03, 0.4], [-0.655, 0, 0.03, 0.4]] as number[][]) b.box(lx, 0.6, lz, tx + dx, 2.6, tz + dz, 0x3a332c);    // where the bell is
    b.box(0.26, 0.5, 0.03, tx, 1.1, tz + 0.655, 0x2f5f8a);
    b.prism(4, 1.9, 1.6, tx, th + 0.87, tz, ROOF, { tx: 0.03, tz: 0.03, ry: Math.PI / 4 }); K.cross(b, tx, th + 1.6, tz);
    // the notice board by the path, and a little grass
    b.box(2.2, 0.012, 1.6, 2.2, 0.026, 1.6, PAL.grass);
    for (const x of [1.5, 2.9]) b.box(0.07, 0.9, 0.07, x, 0.47, 1.4, 0x3a2a1c); b.box(1.5, 0.5, 0.06, 2.2, 0.7, 1.4, DK);
    add(board('ST SALT', 1.4, 0.4, '#5d4037', '#ffffff', { lit: true }), 2.2, 0.7, 1.436);
  }, { block: false }),
  CEMETERY,
  set('gas', 'Gas station', 'GAS', '#c0392b', 0xf2efe6, (b, add) => { K.canopy(b, 0, 1.6, 5, 2.4, 1.75, RED); K.pump(b, -1.2, 1.6); K.pump(b, 1.2, 1.6); K.tallSign(add, b, 3.1, 2.8, 'GAS\n2.49', '#c0392b', 2.4); b.box(0.5, 0.5, 0.4, -1.9, 0.27, -0.2, 0x4a6a8a).box(0.5, 0.06, 0.4, -1.9, 0.55, -0.2, WHITE); },
    { st: 1, w: 4.4, style: 'render', ground: 'glass', stripe: RED, roof: ['air'] }),
  set('bodyshop', 'Body shop', 'BODY SHOP', '#d68910', 0x8a8f96, (b, _a, B) => {
    for (const x of [-1.75, 1.75]) { B.fp(x, B.y0 + 0.58, 2.12, 1.16, B.trim, 0.03); B.fp(x, B.y0 + 0.56, 2.0, 1.1, DK, 0.056); for (let y = 0.2; y < 1.0; y += 0.18) B.fp(x, B.y0 + y, 2.0, 0.02, 0x4a525a, 0.062); }
    B.fp(0, B.y0 + 0.46, 0.5, 0.92, B.trim, 0.03); B.fp(0, B.y0 + 0.44, 0.4, 0.86, 0x3f474f, 0.056); B.fp(0, B.y0 + 0.62, 0.24, 0.26, GLASS_PALE, 0.066);
    K.tyres(b, -2.9, 0.1, 4); K.tyres(b, -2.4, 0.3, 2); for (const x of [0.9, 2.1]) b.box(0.12, 0.9, 0.12, x, 0.45, 1.6, 0xd9a514); b.box(1.5, 0.08, 1.9, 1.5, 0.7, 1.6, 0x55606a).box(0.9, 0.3, 1.5, 1.5, 0.9, 1.6, 0x9b1c1c);
  }, { st: 1, G: 1.75, style: 'shed', ground: 'bare', sign: 'top', roof: ['vents', 'vents'] }),
  set('dealer', 'Car dealer', 'AUTOS', '#2471a3', 0xdfe6e9, b => {
    for (const x of [-3.0, 3.0]) b.prism(6, 0.06, 2.2, x, 1.1, 2.6, STEEL); K.bunting(b, -3.0, 3.0, 2.15, 2.6);
    for (const x of [-1.9, 0, 1.9]) b.box(0.8, 0.26, 1.6, x, 0.24, 1.7, [RED, WHITE, BLUE][Math.round(x / 1.9) + 1]).box(0.7, 0.2, 0.8, x, 0.46, 1.6, PAL.glass, { tx: 0.9, tz: 0.7 });
  }, { st: 1, G: 1.6, style: 'render', ground: 'glass', stripe: BLUE }),
  set('mall', 'Mall', 'SALT MALL', '#7d3c98', 0xdfe6e9, (b, add, B) => {
    const y = B.y0 + B.G + 0.5;
    for (const x of [-2.7, -2.2, -1.7, 1.7, 2.2, 2.7]) B.fp(x, y, 0.14, 0.86, tone(B.wall, 0.84), 0.05);                                           // fins on the blank wall above
    K.canopy(b, 0, 0.3, 3.4, 1.4, 1.3, 0x7d3c98); K.tallSign(add, b, -3.1, 2.6, 'SALT\nMALL', '#7d3c98', 2.6);
    for (let i = 0; i < 4; i++) b.box(0.3, 0.3 - i * 0.012, 0.44 - i * 0.012, 2.2 + i * 0.14, 0.25 + i * 0.004, 1.4, STEEL, { tone: 1 - i * 0.05 }); K.fence(b, 2, 3.1, 1.8, STEEL, 0.4);
  }, { st: 2, style: 'render', ground: 'glass', up: 'none', sign: 'top', stripe: 0x7d3c98, roof: ['air', 'air', 'skylight'] }),
  set('motel', 'Motel', 'MOTEL', '#16a085', 0xf7c59f, (b, add, B) => {
    // two floors of rooms, each a door and a window, the upper ones reached by a gallery with a rail and a stair
    const teal = 0x16a085, fy = B.y0 + B.G;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) {
      const x = -2.62 + i * 1.12, y = k ? fy + 0.045 : B.y0;
      B.fp(x, y + 0.45, 0.48, 0.9, B.trim, 0.03); B.fp(x, y + 0.43, 0.4, 0.86, [teal, RED][(i + k) % 2], 0.045); B.fp(x + 0.13, y + 0.42, 0.03, 0.05, PAL.brass, 0.055);
      B.fp(x + 0.55, y + 0.58, 0.46, 0.46, B.trim, 0.03); B.fp(x + 0.55, y + 0.58, 0.36, 0.36, GLASS, 0.04); B.fp(x + 0.55, y + 0.37, 0.5, 0.05, B.trim, 0.06);
    }
    b.box(6.3, 0.09, 0.8, 0, fy, B.F + 0.4, 0xd9d2c4).box(6.3, 0.07, 0.95, 0, B.top + 0.02, B.F + 0.42, teal);
    b.box(6.3, 0.03, 0.03, 0, fy + 0.45, B.F + 0.78, WHITE); for (let x = -3.1; x <= 3.11; x += 0.2) b.box(0.02, 0.42, 0.02, x, fy + 0.24, B.F + 0.78, WHITE);
    for (const x of [-3.05, -1.5, 0, 1.5, 3.05]) b.box(0.07, B.top - 0.02, 0.07, x, B.top / 2 + 0.01, B.F + 0.78, WHITE);
    for (let i = 0; i < 7; i++) b.box(0.2, 0.05 + i * 0.2, 0.6, 3.05 - i * 0.2, (0.05 + i * 0.2) / 2 + 0.02, B.F + 1.16, 0xb5ab98, { tone: i % 2 ? 0.92 : 1 });   // the stair, along the front
    K.tallSign(add, b, -3.0, 2.9, 'MOTEL\nVACANCY', '#16a085', 2.8);
    b.box(1.8, 0.02, 1.1, -0.9, 0.03, 2.5, WHITE).box(1.5, 0.024, 0.8, -0.9, 0.032, 2.5, 0x3f8fb5); K.lounger(b, 0.5, 2.6);
  }, { st: 2, G: 1.1, style: 'render', ground: 'bare', up: 'none', sign: 'none' }),
  SITE,
  SUBSTATION,
  set('depot', 'Bus depot', 'BUS DEPOT', '#2471a3', 0x8a8f96, (b, _a, B) => {
    for (let i = 0; i < 3; i++) {
      const x = -2.0 + i * 2.0;
      B.fp(x, B.y0 + 0.66, 1.72, 1.32, B.trim, 0.03); B.fp(x, B.y0 + 0.64, 1.6, 1.26, 0x1c1f23, 0.056);                                        // an open bay, dark inside
      b.box(0.06, 0.012, 2.4, x - 0.8, 0.026, 1.5, PAL.paint).box(0.06, 0.012, 2.4, x + 0.8, 0.026, 1.5, PAL.paint).box(1.0, 0.012, 0.3, x, 0.026, 0.6, PAL.paintYellow);
    }
    // a bus nosing out of the middle bay
    b.box(1.3, 1.02, 0.7, 0, 0.6, -0.2, BLUE).box(1.16, 0.4, 0.02, 0, 0.82, 0.16, PAL.glass).box(0.9, 0.12, 0.02, 0, 1.03, 0.16, 0xffb020).box(1.34, 0.1, 0.06, 0, 0.16, 0.16, DK);
    for (const q of [-0.5, 0.5]) b.box(0.16, 0.1, 0.02, q, 0.4, 0.16, 0xfff2c0);
    b.box(0.9, 0.9, 0.7, 2.9, 0.47, 2.6, WHITE).box(0.5, 0.3, 0.02, 2.9, 0.6, 2.96, PAL.glass).box(1.0, 0.06, 0.8, 2.9, 0.95, 2.6, BLUE);
  }, { st: 1, G: 1.95, style: 'shed', ground: 'bare', sign: 'top', roof: ['vents', 'vents', 'air'] }),
  SKATE,
  TOWER,
  BEACHBAR,
  GOLF,
  set('club', 'Night club', 'CLUB SALT', '#e84393', 0x2c2c34, (b, _a, B) => {
    // no windows: strips of neon across the front and up its corners, two lit panes above, posters by the door, a rope and a carpet
    const pink = 0xe84393, y = B.y0 + B.G;
    for (const q of [0.26, 0.76]) B.fp(0, y + q, 5.2, 0.04, pink, 0.03); for (const x of [-2.75, 2.75]) B.fp(x, (B.top + B.y0) / 2, 0.04, B.top - B.y0 - 0.5, 0x8e44ad, 0.03);
    for (const x of [-1.5, 1.5]) { B.fp(x, y + 0.5, 0.56, 0.4, 0x16161c, 0.03); B.fp(x, y + 0.5, 0.44, 0.28, 0x8e44ad, 0.04); }
    for (const x of [-1.7, 1.7]) { B.fp(x, B.y0 + 0.62, 0.6, 0.8, DK, 0.03); B.fp(x, B.y0 + 0.62, 0.48, 0.68, x < 0 ? 0x2471a3 : 0xd68910, 0.04); B.fp(x, B.y0 + 0.74, 0.3, 0.1, WHITE, 0.046); }
    b.box(1.2, 0.012, 2.4, 0, 0.026, 1.1, 0x9b1c1c);
    for (const x of [-0.8, 0.8]) for (const z of [0.5, 2.0]) b.prism(6, 0.06, 0.6, x, 0.3, z, PAL.brass).prism(6, 0.12, 0.04, x, 0.02, z, PAL.brass);
    for (const x of [-0.8, 0.8]) b.box(0.03, 0.03, 1.5, x, 0.52, 1.25, 0x9b1c1c);
    K.bulbs(b, -1.2, 1.2, B.y0 + 1.0, B.F + 0.09);
  }, { style: 'render', up: 'none', gwin: false, doorC: 0x16161c, roof: ['air', 'vents'] }),
  set('diner', 'Diner', 'DINER', '#c0392b', 0xdfe6e9, (b, _a, B) => {
    // a long low car of a building: a band of windows over a red band, bright metal above, a door at one end, its name on the roof
    B.fp(-0.4, B.y0 + 0.74, 4.6, 0.46, GLASS_PALE, 0.03); for (let x = -2.7; x <= 1.91; x += 0.575) B.fp(x, B.y0 + 0.74, 0.04, 0.46, 0xc9d1d6, 0.04);
    B.fp(0, B.y0 + 0.4, 5.9, 0.16, RED, 0.04); B.fp(0, B.y0 + 1.04, 5.9, 0.07, 0xc9d1d6, 0.045); B.fp(-0.4, B.y0 + 0.49, 4.7, 0.05, 0xc9d1d6, 0.06);
    B.fp(2.45, B.y0 + 0.47, 0.52, 0.94, 0xc9d1d6, 0.056); B.fp(2.45, B.y0 + 0.45, 0.42, 0.86, RED, 0.066); B.fp(2.45, B.y0 + 0.6, 0.26, 0.36, GLASS_PALE, 0.076);
    b.box(0.8, 0.05, 0.35, 2.45, 0.045, B.F + 0.18, STEP);
    for (const x of [-1.2, 1.2]) b.box(0.06, 0.3, 0.06, x, B.top + 0.21, -1.0, DK); b.box(2.9, 0.56, 0.1, 0, B.top + 0.62, -1.0, DK); B.name(0, B.top + 0.62, -0.944, 2.76, 0.44);
    for (const x of [-1.8, 1.0]) { b.prism(8, 0.6, 0.04, x, 0.42, 1.5, WHITE).prism(6, 0.06, 0.4, x, 0.2, 1.5, DK); K.stool(b, x - 0.5, 1.5); K.stool(b, x + 0.5, 1.5); K.parasol(b, x, 1.5, x < 0 ? RED : WHITE); }
  }, { st: 1, G: 1.3, style: 'render', ground: 'bare', sign: 'none', stripe: RED, roof: ['vents', 'air'] }),
  MARKET,
  set('cinema', 'Cinema', 'CINEMA', '#c0392b', 0x7b241c, (b, add, B) => {
    // a row of glass doors under a lit canopy edged with bulbs, posters each side, flat piers above and the name on a blade that stands out from the front
    for (const x of [-0.69, -0.23, 0.23, 0.69]) { B.fp(x, B.y0 + 0.46, 0.46, 0.92, DK, 0.03); B.fp(x, B.y0 + 0.45, 0.36, 0.84, GLASS_PALE, 0.04); B.fp(x + 0.12, B.y0 + 0.45, 0.02, 0.2, 0xc9d1d6, 0.05); }
    b.box(3.6, 0.46, 1.0, 0, 1.36, 0.02, WHITE); add(board('NOW SHOWING\nSALT CITY', 3.4, 0.38, '#f2efe6', '#16181b', { lit: true }), 0, 1.36, 0.526);
    K.bulbs(b, -1.7, 1.7, 1.1, 0.52); K.bulbs(b, -1.7, 1.7, 1.62, 0.52);
    for (const x of [-2.3, 2.3]) { B.fp(x, B.y0 + 0.7, 0.74, 1.0, DK, 0.03); add(board('★', 0.62, 0.88, x < 0 ? '#2471a3' : '#d68910', '#ffffff'), x, B.y0 + 0.7, B.F + 0.036); }
    const y = B.y0 + B.G + 0.5;
    for (const x of [-2.6, -1.6, 1.6, 2.6]) B.fp(x, y, 0.22, 0.9, tone(B.wall, 1.2), 0.04);
    for (const x of [-2.1, 2.1]) { B.fp(x, y, 0.5, 0.6, tone(B.wall, 0.8), 0.02); B.fp(x, y, 0.3, 0.4, 0xd9a514, 0.03); }
    b.box(2.4, 0.34, 0.3, 0, B.top + 0.41, B.F - 0.15, tone(B.wall, 0.92)).box(2.5, 0.05, 0.36, 0, B.top + 0.6, B.F - 0.15, B.trim);                 // the parapet steps up in the middle
    B.name(0, B.top + 0.41, B.F + 0.006, 2.2, 0.28);
    b.box(0.14, 1.5, 0.56, 0, 2.5, B.F + 0.28, DK);
    for (const q of [-1, 1]) add(board('C\nI\nN\nE\nM\nA', 0.44, 1.4, '#c0392b', '#ffffff', { lit: true }), q * 0.076, 2.5, B.F + 0.28, q * Math.PI / 2);
  }, { st: 2, style: 'render', ground: 'bare', up: 'none', sign: 'none', trim: 0xe8d9b0, roof: ['air'] }),
];

/** The beach set: what Miami's shore is dressed with. On a strip of sand 12 wide. */
export function makeBeachSet(): THREE.Group {
  const b = new Build(), g = new THREE.Group();
  b.box(13, 0.02, 6, 0, 0.01, 0.5, PAL.sand);
  K.towel(b, -5.2, 1, 0xff6b6b); K.towel(b, -4.4, 1.2, 0x4ecdc4); K.parasol(b, -4.8, 0.3, 0xffd166);
  K.lounger(b, -3, 1.2); K.lounger(b, -2.3, 1.2, 0x74b9ff); K.parasol(b, -2.65, 0.6, 0xff6a2b);
  // a lifeguard's tower: a hut on legs with a ramp and a flag
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) b.box(0.1, 1.1, 0.1, sx, 0.55, -1 + sz, WOOD, { tone: 0.8 });
  b.box(1.4, 0.08, 1.5, 0, 1.14, -1, WOOD).box(1.1, 0.8, 0.9, 0, 1.58, -1.25, 0xf2efe6).box(1.3, 0.08, 1.2, 0, 2.02, -1.2, 0xc0392b, { rx: 0.1 }).box(0.6, 0.4, 0.02, 0, 1.6, -0.79, PAL.glass).box(0.5, 0.06, 1.4, 0.95, 0.56, -0.1, WOOD, { rx: -0.82 });
  b.box(0.03, 0.9, 0.03, -0.6, 2.4, -1.6, STEEL).box(0.4, 0.26, 0.02, -0.38, 2.7, -1.6, 0xc0392b);
  // a volleyball net, boards stood in the sand, a shower post
  for (const x of [2, 5]) b.prism(6, 0.07, 1.4, x, 0.7, 1.2, STEEL); b.box(3, 0.5, 0.02, 3.5, 1.1, 1.2, 0xf2efe6).box(3, 0.04, 0.03, 3.5, 1.36, 1.2, 0xf2efe6); for (let x = 2.15; x < 5; x += 0.3) b.box(0.012, 0.5, 0.024, x, 1.1, 1.2, 0x9aa3ab);
  [0xff6a2b, 0x4ecdc4, 0xffd166].forEach((c, i) => b.box(0.34, 1.5, 0.05, 2.4 + i * 0.5, 0.74, -1.6, c, { tx: 0.3, rx: -0.12 }).box(0.04, 1.3, 0.052, 2.4 + i * 0.5, 0.74, -1.6, 0xf2efe6, { rx: -0.12 }));
  b.box(3.4, 0.05, 0.05, 2.9, 0.9, -1.9, WOOD).box(0.06, 0.9, 0.06, 1.3, 0.45, -1.9, WOOD).box(0.06, 0.9, 0.06, 4.5, 0.45, -1.9, WOOD);
  b.prism(6, 0.07, 1.7, 5.8, 0.85, -0.8, STEEL).box(0.3, 0.05, 0.05, 5.92, 1.68, -0.8, STEEL).prism(6, 0.14, 0.05, 6.06, 1.63, -0.8, STEEL).prism(8, 0.6, 0.02, 5.8, 0.03, -0.8, 0x9a9da1);
  g.add(b.mesh());
  return g;
}
