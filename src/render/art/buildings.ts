// Buildings at the new level of detail (docs/ART_DIRECTION.md section 11.2 and 17.10). Nine
// kinds, each in one to three styles, each built from settings and a seed, so that a street
// varies without anybody drawing each building. A building stands at its own middle with its
// front to +z, and one floor is one block high.
//
// Walls stay in quiet colours, so that a building reads as background. The life is in parts
// anybody would name at a glance: a framed window with a sill, shutters, a balcony with its
// rail and door, a fire escape, an awning, a shop's name board, a chimney, a water tank.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { bricks } from './props';

export type BuildingKind = 'office' | 'flats' | 'tenement' | 'townhouse' | 'shops' | 'diner' | 'warehouse' | 'house' | 'villa';
export const BUILDING_KINDS: BuildingKind[] = ['office', 'flats', 'tenement', 'townhouse', 'shops', 'diner', 'warehouse', 'house', 'villa'];
export const BUILDING_NAMES: Record<BuildingKind, string> = { office: 'Office', flats: 'Flats', tenement: 'New York walk-up', townhouse: 'Townhouse', shops: 'Shops', diner: 'Cafe', warehouse: 'Warehouse', house: 'House', villa: 'Villa' };
/** The styles each kind comes in: a seed's style is the seed's remainder by how many there are. */
export const STYLES: Record<BuildingKind, string[]> = {
  office: ['ribbon glass', 'stone grid', 'glass tower'], flats: ['balconies', 'shutters'], tenement: ['fire escape', 'fire escape over a shop'], townhouse: ['stoop', 'bay window'],
  shops: ['parade', 'single storey'], diner: ['corner cafe'], warehouse: ['saw-tooth', 'loading dock'], house: ['gable', 'hip and porch', 'garage and dormer'], villa: ['terrace', 'pergola'],
};

export interface BuildingArt { group: THREE.Group; tris: number; /** The windows that are lit at night: shown only then. */ lit: THREE.Mesh; w: number; d: number; style: string }

const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, DARK = 0x2b2f33, DOOR = 0x2a190e, GRAVEL = 0x7d7a73, TAR = 0x3f4247, METAL = 0x9aa7ad, WHITE = 0xf2efe6, PATIO = 0xb5ab98, STONE = 0xcfc8b8, STEP = 0x9e958a;
export const WALLS: Record<BuildingKind, number[]> = {
  office: [0x7d8a99, 0x8fa3b5, 0x9aa7ad, 0x6e7f80, 0xb9a48c],
  flats: [0xb9704f, 0xb07d62, 0x8a6f5a, 0x9c8f86, 0xc2b280],
  tenement: [0xa8553f, 0x9a4a38, 0xb0603f, 0x8a4a36],
  townhouse: [0xa8553f, 0xc2b280, 0x9aa7ad, 0xb07d62, 0xf7c59f, 0x9fe0c8],
  shops: [0xb9a48c, 0xc2b280, 0xa8553f, 0x9c8f86],
  diner: [0xf5e6a3, 0xf2efe6, 0x9fe0c8, 0xf7c59f],
  warehouse: [0x8d99a6, 0x9aa7ad, 0xa3856c, 0x7d8a99],
  house: [0xf5e6a3, 0xf7c59f, 0x9fe0c8, 0xa5d4f0, 0xf2efe6],
  villa: [0xf5f1e6, 0xf2efe6, 0xe8d4b0],
};
const ACCENTS = [0x7a1f1f, 0x1e5631, 0x1b4f72, 0x5d4037, 0x2c3e50], TILES = [0xa9573f, 0x8a4a36, 0x5d6d7e, 0x7b5a3a];
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
type Face = 'f' | 'b' | 'l' | 'r';

/**
 * One of the things that stand on a flat roof, its foot at height y: an air unit, a stair hut, a water tank, vents, a skylight, an aerial, a dish, solar panels, a hoarding.
 * `low` and `rim` are the building's darker and paler tones (the hut is made of them). Shared with the game's blocks (src/render/blocks.ts).
 */
export function roofPart(b: Build, what: string, x: number, y: number, z: number, low: number, rim: number, boardC = 0xd9a514) {
  switch (what) {
    case 'air': b.box(0.7, 0.4, 0.5, x, y + 0.2, z, METAL).box(0.5, 0.02, 0.34, x, y + 0.41, z, DARK); break;
    case 'hut': b.box(0.9, 0.8, 0.9, x, y + 0.4, z, low).box(0.96, 0.05, 0.96, x, y + 0.825, z, rim).box(0.04, 0.6, 0.4, x - 0.47, y + 0.3, z, DOOR); break;
    case 'tank':
      b.prism(8, 0.7, 0.6, x, y + 0.75, z, 0x6f5a3a).prism(8, 0.74, 0.05, x, y + 1.075, z, 0x5a4830, { tx: 0.3, tz: 0.3 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, 0.46, 0.06, x + sx * 0.24, y + 0.23, z + sz * 0.24, DARK);
      break;
    case 'vents': for (const q of [-0.18, 0.18]) b.prism(6, 0.14, 0.34, x + q, y + 0.17, z, METAL).prism(6, 0.2, 0.05, x + q, y + 0.365, z, DARK); break;
    case 'skylight': b.box(0.96, 0.06, 0.66, x, y + 0.03, z, rim).box(0.86, 0.07, 0.56, x, y + 0.035, z, 0x9fd3e6); break;
    case 'aerial': b.box(0.03, 1.1, 0.03, x, y + 0.55, z, DARK); for (const q of [0.7, 0.9]) b.box(0.4 - (q - 0.7), 0.02, 0.02, x, y + q, z, DARK); break;
    case 'dish': b.box(0.05, 0.3, 0.05, x, y + 0.15, z, DARK).prism(8, 0.44, 0.04, x, y + 0.36, z + 0.05, WHITE, { rx: 0.7 }); break;
    case 'solar': for (const q of [-0.5, 0, 0.5]) b.box(0.44, 0.03, 0.6, x + q, y + 0.16, z, 0x1b2a4a, { rx: 0.38 }).box(0.04, 0.24, 0.04, x + q, y + 0.12, z - 0.2, DARK).box(0.04, 0.08, 0.04, x + q, y + 0.04, z + 0.22, DARK); break;
    case 'board': // a hoarding on legs, facing the street
      for (const q of [-0.6, 0.6]) b.box(0.07, 0.5, 0.07, x + q, y + 0.25, z, DARK);
      b.box(1.7, 0.8, 0.07, x, y + 0.9, z, DARK).box(1.56, 0.66, 0.02, x, y + 0.9, z + 0.04, boardC).box(0.9, 0.14, 0.02, x - 0.2, y + 1.0, z + 0.05, WHITE).box(0.5, 0.1, 0.02, x - 0.4, y + 0.78, z + 0.05, WHITE);
      break;
  }
}

export function makeBuilding(kind: BuildingKind, seed = 1): BuildingArt {
  // (a generator that gives quite different runs for seeds that are next to each other, so that two buildings of a kind do not come out alike)
  let sd = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], flip = () => (rnd() < 0.5 ? -1 : 1), int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const shuffle = <T,>(a: T[]) => a.map(v => [rnd(), v] as [number, T]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const lights = () => rnd() < 0.4;
  const style = Math.abs(seed | 0) % STYLES[kind].length;
  const wall = pick(WALLS[kind]), rim = tone(wall, 1.16), low = tone(wall, 0.78), accent = pick(ACCENTS);
  const b = new Build(), lit = new Build();
  let w = 5, d = 4, S = 2.5, F = 2, shiftX = 0;
  /** How far the ground floor stands above the street. A house with steps up to its door has its whole floor up there, not only the door: it is drawn with its floor at 0 and lifted, and its base and steps are drawn below 0. */
  let raise = 0;
  const size = (ww: number, dd: number) => { w = ww; d = dd; S = w / 2; F = d / 2; };

  // ------------------------------------------------------------ the parts buildings are made of
  /** A flat panel on one of the four faces, its outer face standing `out` from the wall. `a` is how far along the face it is. */
  const panel = (face: Face, a: number, y: number, sw: number, sh: number, c: number, out: number, bb: Build = b) => {
    const side = face === 'l' || face === 'r', sgn = face === 'f' || face === 'r' ? 1 : -1, t = out + 0.02, at = sgn * ((side ? S : F) + out - t / 2);
    if (side) bb.box(t, sh, sw, at, y, a, c); else bb.box(sw, sh, t, a, y, at, c);
  };
  interface WinOpt { on?: boolean; frame?: boolean; sill?: boolean; bars?: boolean; shutters?: number; ac?: boolean; flowers?: boolean }
  /** A window: glass in a paler frame, with a sill, and whatever else the style gives it. */
  const win = (face: Face, a: number, y: number, wd: number, ht: number, o: WinOpt = {}) => {
    if (o.frame !== false) panel(face, a, y, wd + 0.1, ht + 0.1, rim, 0.02);
    panel(face, a, y, wd, ht, GLASS, 0.035);
    if (o.bars) panel(face, a, y, 0.03, ht, rim, 0.045);
    if (o.sill !== false) panel(face, a, y - ht / 2 - 0.05, wd + 0.16, 0.05, rim, 0.07);
    if (o.shutters !== undefined) for (const s of [-1, 1]) panel(face, a + s * (wd / 2 + 0.11), y, 0.16, ht + 0.06, o.shutters, 0.04);
    if (o.flowers) { panel(face, a, y - ht / 2 - 0.13, wd + 0.1, 0.09, 0x6b4a2b, 0.13); panel(face, a, y - ht / 2 - 0.05, wd, 0.07, 0x3f8f3a, 0.12); } // (the plants stand a little above the sill, not level with it)
    if (o.ac) panel(face, a, y - ht / 2 + 0.1, 0.34, 0.2, METAL, 0.17);
    if (o.on) panel(face, a, y, wd, ht, PAL.windowLit, 0.05, lit);
  };
  /** A tall sash window with a pale stone lintel over it and a stone sill under it, as on an old brick walk-up. */
  const sash = (face: Face, a: number, y: number, on: boolean, ac: boolean) => {
    // (0.54 high on a floor of 1: a good band of brick is left between one window and the next above, or they run together into a stripe)
    panel(face, a, y, 0.42, 0.54, GLASS, 0.035); panel(face, a, y + 0.02, 0.42, 0.03, STONE, 0.045);
    panel(face, a, y + 0.32, 0.58, 0.09, STONE, 0.06); panel(face, a, y - 0.3, 0.56, 0.06, STONE, 0.08);
    if (ac) panel(face, a, y - 0.17, 0.34, 0.2, METAL, 0.18);
    if (on) panel(face, a, y + 0.15, 0.42, 0.24, PAL.windowLit, 0.05, lit);
  };
  /** A door on the front: a leaf in a frame, on a step, with a light over it if it has one. */
  const door = (x: number, o: { wd?: number; ht?: number; c?: number; fan?: boolean; step?: boolean } = {}) => {
    const wd = o.wd ?? 0.5, ht = o.ht ?? 0.82;
    panel('f', x, (ht + 0.06) / 2, wd + 0.12, ht + 0.06, rim, 0.026); panel('f', x, ht / 2, wd, ht, o.c ?? DOOR, 0.04); // (the frame stands a little proud of the plinth it crosses)
    if (o.fan) { panel('f', x, ht + 0.14, wd + 0.12, 0.2, rim, 0.02); panel('f', x, ht + 0.14, wd, 0.13, GLASS_PALE, 0.035); }
    if (o.step !== false) b.box(wd + 0.3, 0.06, 0.26, x, 0.03, F + 0.13, STEP);
  };
  /** Steps up from the street to a door that is above it, with an iron rail each side. `rise` is how high the door stands. */
  const stoop = (x: number, c: number, run = 0.22, hood = false) => {
    const n = Math.round(raise / 0.1), y0 = -raise, len = run * n;
    for (let i = 0; i < n; i++) b.box(0.8, 0.1, run * (n - i), x, y0 + 0.05 + i * 0.1, F + (run / 2) * (n - i), STEP);
    panel('f', x, 0.47, 0.62, 0.94, STONE, 0.026); panel('f', x, 0.38, 0.5, 0.76, c, 0.04); panel('f', x, 0.84, 0.5, 0.1, GLASS, 0.035);
    if (hood) { b.box(0.84, 0.07, 0.2, x, 0.985, F + 0.1, STONE); for (const s of [-1, 1]) b.box(0.08, 0.16, 0.12, x + s * 0.33, 0.87, F + 0.06, STONE); } // a stone hood over the door, on two brackets
    for (const s of [-1, 1]) b.box(0.04, 0.3, 0.04, x + s * 0.38, y0 + 0.25, F + len - 0.06, DARK).box(0.04, 0.3, 0.04, x + s * 0.38, 0.25, F + 0.06, DARK).box(0.04, 0.04, len, x + s * 0.38, y0 + raise / 2 + 0.4, F + len / 2, DARK, { rx: Math.atan2(raise, len - 0.12) });
  };
  /** A small barred window in the base of a raised house, under a window of the main floor. */
  const cellar = (x: number) => { panel('f', x, -raise / 2 + 0.01, 0.4, raise * 0.48, GLASS, 0.04); for (const q of [-0.1, 0, 0.1]) panel('f', x + q, -raise / 2 + 0.01, 0.02, raise * 0.48, DARK, 0.05); };
  /** A low iron fence along the street from x0 to x1 in front of a raised house, turning back to the wall at x1. */
  const areaFence = (x0: number, x1: number) => {
    const fz = F + 0.55, len = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    b.box(len, 0.025, 0.025, cx, -raise + 0.3, fz, DARK).box(len, 0.02, 0.02, cx, -raise + 0.07, fz, DARK);
    for (let i = 0, n = Math.round(len / 0.16); i <= n; i++) b.box(0.018, 0.3, 0.018, x0 + ((x1 - x0) * i) / n, -raise + 0.16, fz, DARK);
    b.box(0.025, 0.025, 0.55, x1, -raise + 0.3, F + 0.275, DARK).box(0.02, 0.02, 0.55, x1, -raise + 0.07, F + 0.275, DARK);
  };
  /** A balcony on the front at a floor: a glazed door, a slab to stand on, and a rail of thin bars round it. */
  const balcony = (x: number, k: number, wd: number, R: number, on: boolean) => {
    panel('f', x, k + 0.46, 0.64, 0.84, rim, 0.02); panel('f', x, k + 0.46, 0.54, 0.76, GLASS, 0.035); panel('f', x, k + 0.46, 0.03, 0.76, rim, 0.045);
    if (on) panel('f', x, k + 0.46, 0.54, 0.76, PAL.windowLit, 0.05, lit);
    b.box(wd, 0.05, 0.4, x, k + 0.035, F + 0.2, rim);
    b.box(wd, 0.03, 0.03, x, k + 0.36, F + 0.385, R).box(wd, 0.02, 0.02, x, k + 0.1, F + 0.385, R);
    const n = Math.max(3, Math.round(wd / 0.13));
    for (let i = 0; i <= n; i++) b.box(0.02, 0.3, 0.02, x - wd / 2 + 0.01 + (i * (wd - 0.02)) / n, k + 0.21, F + 0.385, R);
    for (const s of [-1, 1]) b.box(0.03, 0.03, 0.38, x + s * (wd / 2 - 0.015), k + 0.36, F + 0.2, R).box(0.02, 0.3, 0.02, x + s * (wd / 2 - 0.015), k + 0.21, F + 0.2, R);
  };
  /**
   * A fire escape up the front, as on a New York walk-up: at each floor an iron landing with a rail of thin bars,
   * a stair with a handrail zig-zagging from each landing to the next, and a ladder hanging from the lowest.
   */
  const fireEscape = (x: number, k0: number, k1: number, wd: number) => {
    const z = F + 0.46, I = 0x24282d;
    for (let k = k0; k <= k1; k++) {
      b.box(wd, 0.035, 0.46, x, k + 0.02, F + 0.23, I);
      b.box(wd, 0.03, 0.03, x, k + 0.44, z - 0.015, I).box(wd, 0.02, 0.02, x, k + 0.24, z - 0.015, I);
      const n = Math.round(wd / 0.15);
      for (let i = 0; i <= n; i++) b.box(0.02, 0.42, 0.02, x - wd / 2 + 0.01 + (i * (wd - 0.02)) / n, k + 0.23, z - 0.015, I);
      for (const s of [-1, 1]) { b.box(0.03, 0.03, 0.44, x + s * (wd / 2 - 0.015), k + 0.44, F + 0.23, I); for (const q of [0.12, 0.28]) b.box(0.02, 0.42, 0.02, x + s * (wd / 2 - 0.015), k + 0.23, F + q, I); }
      if (k < k1) {
        // the stair to the next landing: a stringer with treads on it, and a handrail above
        const s = (k - k0) % 2 ? -1 : 1, x0 = x - s * (wd / 2 - 0.3), x1 = x + s * (wd / 2 - 0.3);
        b.tube(x0, k + 0.04, x1, k + 1.0, 0.05, I, F + 0.2).tube(x0, k + 0.36, x1, k + 1.32, 0.025, I, F + 0.3);
        for (let i = 1; i < 6; i++) b.box(0.12, 0.02, 0.2, x0 + ((x1 - x0) * i) / 6, k + 0.06 + (0.96 * i) / 6, F + 0.2, I);
      }
    }
    for (const q of [-0.1, 0.1]) b.box(0.03, k0 - 0.3, 0.03, x - wd / 2 + 0.25 + q, k0 / 2 + 0.15, z - 0.06, I);
    for (let y = 0.45; y < k0; y += 0.18) b.box(0.2, 0.02, 0.02, x - wd / 2 + 0.25, y, z - 0.06, I);
  };
  /** A rim round a flat roof. */
  const parapet = (y: number, pw: number, pd: number, x = 0, c = rim, h = 0.2) => {
    for (const s of [-1, 1]) { b.box(pw, h, 0.15, x, y + h / 2, s * (pd / 2 - 0.075), c); b.box(0.15, h, pd - 0.3, x + s * (pw / 2 - 0.075), y + h / 2, 0, c); }
  };
  /** A ledge that runs right round the building at a height. */
  const band = (y: number, out = 0.04, h = 0.05, c = rim) => { b.box(w + out * 2, h, d + out * 2, 0, y, 0, c); };
  /** Rainwater pipes down the front corners. */
  const pipes = (h: number) => { for (const s of [-1, 1]) b.box(0.05, h - 0.06, 0.05, s * (S - 0.16), h / 2, F + 0.035, DARK); };
  /** Brick on the four faces between two heights. */
  const brickSkin = (y0: number, y1: number) => {
    for (const s of [-1, 1]) { bricks(b, w, y1 - y0, 0.02, wall, 0, y0, s * (F - 0.01), false, 0.25, 0.62); bricks(b, d - 0.04, y1 - y0, 0.02, wall, s * (S - 0.01), y0, 0, true, 0.25, 0.62); }
  };
  /** A sloping awning over a shop front, plain or striped. */
  const awning = (x: number, wd: number, c: number, striped: boolean) => {
    b.box(wd, 0.04, 0.6, x, 0.96, F + 0.27, c, { rx: 0.32 });
    if (striped) { const n = Math.round(wd / 0.36); for (let i = 0; i < n; i++) b.box(wd / n / 2, 0.045, 0.61, x - wd / 2 + (i + 0.5) * (wd / n), 0.961, F + 0.27, WHITE, { rx: 0.32 }); }
  };
  /** A shop's front: its window with a bar down it, and its door with a pane in it. */
  const shopFront = (x: number, wd: number, c: number, f: number) => {
    const ww = wd - 0.75, wx = x - f * 0.33;
    panel('f', wx, 0.5, ww + 0.1, 0.72, rim, 0.02); panel('f', wx, 0.52, ww, 0.6, GLASS, 0.035); panel('f', wx, 0.52, 0.03, 0.6, rim, 0.045);
    panel('f', x + f * (wd / 2 - 0.28), 0.41, 0.4, 0.82, tone(c, 0.55), 0.04); panel('f', x + f * (wd / 2 - 0.28), 0.55, 0.26, 0.3, GLASS_PALE, 0.045);
    panel('f', wx, 0.52, ww, 0.6, PAL.windowLit, 0.05, lit);
  };
  /** The board over a shop with its name on it: a coloured board and a row of pale letters. */
  const nameBoard = (x: number, y: number, wd: number, c: number) => {
    panel('f', x, y, wd, 0.26, c, 0.05);
    const n = int(4, 6); for (let i = 0; i < n; i++) panel('f', x + (i - (n - 1) / 2) * 0.17, y, 0.1, 0.13, WHITE, 0.062);
  };
  // ---- things that stand on a flat roof
  const roofThing = (what: string, x: number, y: number, z: number) => roofPart(b, what, x, y, z, low, rim, what === 'board' ? pick([0xd9a514, 0x1e8449, 0x2471a3, 0xc0392b]) : 0);
  /** A flat roof in a colour, with a rim, and a few things scattered over it, one to each quarter. */
  const flatRoof = (y: number, c: number, things: string[]) => {
    b.box(w - 0.3, 0.02, d - 0.3, 0, y + 0.01, 0, c); parapet(y, w, d);
    const slots = shuffle([[-1, -1], [1, -1], [-1, 1], [1, 1]]);
    things.slice(0, 4).forEach((t, i) => roofThing(t, slots[i][0] * w * 0.24, y, slots[i][1] * d * 0.22));
  };

  let H = 1;
  switch (kind) {
    // ====================================================================== office
    case 'office': {
      size(5, 5); H = int(5, 8);
      if (style === 0) {
        // bands of glass all the way round, one to a floor, between corner piers; a glass lobby under a canopy
        b.box(w, H, d, 0, H / 2, 0, wall); band(0.07, 0.02, 0.14, low);
        b.box(w + 0.03, 0.72, d + 0.03, 0, 0.52, 0, GLASS);
        for (let k = 1; k < H; k++) { b.box(w + 0.03, 0.52, d + 0.03, 0, k + 0.5, 0, GLASS); for (let x = -1.5; x <= 1.5; x += 1) for (const f of ['f', 'b', 'l', 'r'] as Face[]) panel(f, x, k + 0.5, 0.05, 0.52, wall, 0.03); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.34, H, 0.34, sx * (S - 0.14), H / 2, sz * (F - 0.14), wall);
        for (let k = 1; k < H; k++) for (const f of ['f', 'r', 'l', 'b'] as Face[]) if (rnd() < 0.5) panel(f, int(-2, 1) + 0.5, k + 0.5, 0.9, 0.5, PAL.windowLit, 0.022, lit);
      } else if (style === 1) {
        // stone, with a grid of framed windows, a ledge at every floor, a heavy cornice, and columns at the door
        b.box(w, H, d, 0, H / 2, 0, wall); band(0.1, 0.03, 0.2, low);
        for (let k = 1; k < H; k++) band(k, 0.035, 0.05);
        band(H - 0.06, 0.12, 0.12); band(H - 0.18, 0.06, 0.06);
        for (let k = 0; k < H; k++) for (const f of ['f', 'b', 'l', 'r'] as Face[]) for (let q = -2; q <= 2; q++) { if (k === 0 && f === 'f' && Math.abs(q) < 1) continue; win(f, q * 0.95, k + 0.52, 0.5, k === 0 ? 0.6 : 0.56, { on: lights(), bars: true }); }
        for (const s of [-1, 1]) b.prism(8, 0.18, 0.9, s * 0.55, 0.45, F + 0.22, rim).box(0.26, 0.05, 0.26, s * 0.55, 0.92, F + 0.22, rim);
        b.box(1.6, 0.12, 0.5, 0, 1.0, F + 0.24, rim);
      } else {
        // all glass, in a grid of pale bars, on a stone base, the top floors set back, a mast on the roof
        const top = Math.min(2, H - 3), hb = H - top, GT = 0x3d5a78;
        b.box(w, hb, d, 0, hb / 2, 0, GT).box(w - 1, top, d - 1, 0, hb + top / 2, 0, GT);
        band(0.3, 0.03, 0.6, wall); band(hb - 0.02, 0.05, 0.06, wall); // (its top is the ledge, a hair above the glass block so the two do not lie on one surface)
        for (let k = 1; k < hb; k++) band(k, 0.012, 0.03, WHITE);
        for (let x = -2; x <= 2; x++) for (const f of ['f', 'b', 'l', 'r'] as Face[]) panel(f, x, hb / 2 + 0.3, 0.03, hb - 0.6, WHITE, 0.012);
        for (let k = 1; k < hb; k++) for (const f of ['f', 'r', 'l', 'b'] as Face[]) if (rnd() < 0.6) panel(f, int(-2, 1) + 0.5, k + 0.5, 0.94, 0.94, PAL.windowLit, 0.008, lit);
        // (the set-back floors carry the same grid of pale bars)
        for (let k = hb + 1; k < H; k++) b.box(w - 1 + 0.024, 0.03, d - 1 + 0.024, 0, k, 0, WHITE);
        for (let x = -1.5; x <= 1.5; x++) for (const sg of [-1, 1]) { b.box(0.03, top, 0.02, x, hb + top / 2, sg * (F - 0.5 + 0.002), WHITE); b.box(0.02, top, 0.03, sg * (S - 0.5 + 0.002), hb + top / 2, x, WHITE); }
        b.box(w - 1.3, 0.02, d - 1.3, 0, H + 0.01, 0, TAR);
        for (const s of [-1, 1]) { b.box(w - 1, 0.14, 0.15, 0, H + 0.07, s * (F - 0.575), wall); b.box(0.15, 0.14, d - 1.3, s * (S - 0.575), H + 0.07, 0, wall); }
        b.box(0.05, 1.6, 0.05, 0.6, H + 0.8, -0.6, DARK).box(0.3, 0.03, 0.03, 0.6, H + 1.3, -0.6, DARK).box(0.08, 0.08, 0.08, 0.6, H + 1.62, -0.6, 0xc0392b);
        roofThing('air', -0.8, H, 0.6);
      }
      // the way in: glass doors under a canopy, or a wooden door between the columns
      if (style !== 1) { const ex = flip() * 0.8; b.box(1.1, 0.8, 0.05, ex, 0.4, F + 0.03, GLASS_PALE).box(0.04, 0.8, 0.06, ex, 0.4, F + 0.035, rim).box(1.8, 0.07, 0.8, ex, 0.96, F + 0.4, DARK); }
      else door(0, { wd: 0.7, ht: 0.84, c: 0x3a2a1c });
      if (style !== 2) flatRoof(H, TAR, shuffle(['air', 'air', 'hut', 'vents', 'aerial', 'dish', 'board']).slice(0, 4));
      break;
    }
    // ====================================================================== flats
    case 'flats': {
      size(5, 4); H = int(3, 5);
      const railC = pick([DARK, WHITE, 0x24282d]), shut = pick([0x1e5631, 0x1b4f72, 0x7a1f1f, 0x5d4037]);
      b.box(w - 0.02, H, d - 0.02, 0, H / 2, 0, wall); brickSkin(1, H);
      b.box(w + 0.03, 1, d + 0.03, 0, 0.5, 0, low); band(1.02, 0.03, 0.05); band(H - 0.05, 0.08, 0.1);
      const dx = flip() * 1.8;
      door(dx, { fan: true, c: accent }); b.box(0.9, 0.05, 0.4, dx, 1.12, F + 0.2, DARK);
      for (const x of [-dx, -dx / 3, dx / 3]) win('f', x, 0.55, 0.5, 0.5, { on: lights(), bars: true });
      for (let k = 1; k < H; k++) {
        for (let q = 0; q < 4; q++) {
          const x = -1.8 + q * 1.2;
          if (style === 0 && (q === 0 || q === 3)) balcony(x, k, 0.9, railC, lights());            // a balcony to each of the end rooms
          else win('f', x, k + 0.5, 0.5, 0.56, { on: lights(), bars: true, shutters: style === 1 ? shut : undefined, flowers: style === 1 && rnd() < 0.5 });
          win('b', x, k + 0.5, 0.5, 0.56, { on: lights() });
        }
        for (let q = 0; q < 3; q++) for (const f of ['l', 'r'] as const) win(f, -1.2 + q * 1.2, k + 0.5, 0.5, 0.56, { on: rnd() < 0.3 });
      }
      pipes(H);
      flatRoof(H, GRAVEL, shuffle(['hut', 'tank', 'air', 'vents', 'aerial', 'dish', 'solar', 'skylight']).slice(0, 4));
      break;
    }
    // ====================================================================== tenement
    case 'tenement': {
      // a New York walk-up: red brick, tall sash windows under stone lintels, a heavy dark cornice on brackets, air units
      // hanging out of windows, a fire escape zig-zagging up the middle of the front, and a water tank on the roof
      size(4.2, 4); H = int(4, 5);
      const CORN = pick([0x3a2a1c, 0x2b2f33, 0x4a3524]), m = seed % 4 < 2 ? 1 : -1, xs = [-1.5, -0.5, 0.5, 1.5];
      b.box(w - 0.02, H, d - 0.02, 0, H / 2, 0, wall); brickSkin(0, H);
      band(H - 0.07, 0.16, 0.14, CORN); band(H - 0.21, 0.08, 0.1, CORN); band(H - 0.36, 0.03, 0.05, CORN);
      for (let x = -S + 0.2; x <= S - 0.19; x += 0.42) b.box(0.09, 0.2, 0.14, x, H - 0.24, F + 0.07, CORN);              // the brackets under the cornice
      for (let k = 1; k < H; k++) for (const x of xs) sash('f', x, k + 0.5, lights(), rnd() < 0.35);
      for (let k = 1; k < H; k++) { for (const x of [-1.2, 0, 1.2]) sash('b', x, k + 0.5, lights(), false); for (const f of ['l', 'r'] as const) sash(f, 0, k + 0.5, false, false); }
      if (style === 1) {
        // a shop on the ground floor: its window and door under an awning and a name board, and the door to the flats beside it
        const c = pick(PAL.awning.slice(0, 4));
        b.box(w + 0.03, 1, d + 0.03, 0, 0.5, 0, low); band(1.02, 0.04, 0.06, STONE);
        shopFront(-m * 0.55, 2.5, c, -m); awning(-m * 0.55, 2.6, c, rnd() < 0.5); nameBoard(-m * 0.55, 1.2, 2.6, tone(c, 0.6));
        door(m * 1.5, { c: accent, fan: true });
      } else {
        // steps up to the door, with tall windows beside it, and a ledge over the ground floor
        // (the whole ground floor is raised, as on the townhouse: a darker base with barred windows, a long stoop, a stone hood, an iron fence)
        raise = 0.5; band(1.0, 0.03, 0.05, STONE); b.box(w + 0.06, raise + 0.05, d + 0.06, 0, -raise / 2 + 0.025, 0, low);
        stoop(m * 1.5, accent, 0.16, true);
        for (const x of xs) if (Math.abs(x - m * 1.5) > 0.2) { sash('f', x, 0.56, lights(), false); cellar(x); }
        areaFence(m * 1.1, -m * (S - 0.03));
      }
      fireEscape(0, 1, H - 1, 1.9);
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d, 0, tone(wall, 0.9), 0.14);
      roofThing('tank', -m * 1.0, H, -0.9); roofThing('hut', m * 0.9, H, -0.8); roofThing(rnd() < 0.5 ? 'vents' : 'skylight', -m * 0.6, H, 0.7);
      break;
    }
    // ====================================================================== townhouse
    case 'townhouse': {
      // a narrow house in a terrace: steps up to its door, tall windows, a cornice; in one style a bay window up the front
      // (after the New York brownstone: the main floor stands half a storey above the street on a darker base with small
      //  barred windows; a long stoop climbs to the door, which has a stone hood; an iron fence closes the strip beside the steps)
      size(2.8, 4); H = 3; raise = 0.5;
      b.box(w, H, d, 0, H / 2, 0, wall); b.box(w + 0.06, raise + 0.05, d + 0.06, 0, -raise / 2 + 0.025, 0, low);
      if (wall === 0xa8553f || wall === 0xb07d62) brickSkin(0.05, H);
      { const CORN = tone(wall, 0.42); band(H - 0.06, 0.13, 0.12, CORN); band(H - 0.19, 0.06, 0.08, CORN); for (let x = -S + 0.2; x <= S - 0.19; x += 0.4) b.box(0.08, 0.17, 0.11, x, H - 0.2, F + 0.055, CORN); }
      for (let k = 1; k < H; k++) band(k + 0.02, 0.03, 0.04);
      const m = seed % 4 < 2 ? 1 : -1, dx = m * 0.85, wx = -m * 0.85, bays = [0, wx];
      stoop(dx, accent, 0.16, true);
      // the base: a small barred window under each of the main floor's, and the iron fence
      if (style !== 1) for (const x of bays) cellar(x);
      areaFence(dx - m * 0.4, -m * (S - 0.03));
      if (style === 1) {
        // a bay: the two windows beside the door stand out from the front, from the street up two floors, glazed on three sides
        const bx = wx / 2, bw = 1.5;
        b.box(bw, 2 + raise, 0.3, bx, 1 - raise / 2, F + 0.15, wall).box(bw + 0.06, raise + 0.05, 0.33, bx, -raise / 2 + 0.025, F + 0.165, low).box(bw + 0.1, 0.06, 0.36, bx, 2.03, F + 0.18, rim).box(bw + 0.1, 0.05, 0.36, bx, 1.02, F + 0.18, rim);
        for (const k of [0, 1]) {
          // (each of the bay's windows in a paler frame with a sill and a bar down the middle, like the windows on the wall)
          for (const x of [bx - 0.36, bx + 0.36]) {
            b.box(0.54, 0.76, 0.02, x, 0.52 + k, F + 0.305, rim).box(0.44, 0.66, 0.02, x, 0.52 + k, F + 0.318, GLASS).box(0.03, 0.66, 0.02, x, 0.52 + k, F + 0.326, rim).box(0.6, 0.05, 0.06, x, 0.13 + k, F + 0.33, rim);
            if (lights()) lit.box(0.44, 0.66, 0.02, x, 0.52 + k, F + 0.33, PAL.windowLit);
          }
          for (const sd of [-1, 1]) b.box(0.02, 0.76, 0.26, bx + sd * (bw / 2 + 0.004), 0.52 + k, F + 0.16, rim).box(0.02, 0.66, 0.18, bx + sd * (bw / 2 + 0.012), 0.52 + k, F + 0.16, GLASS);
        }
        win('f', dx, 1.5, 0.42, 0.6, { on: lights(), bars: true }); for (const x of [dx, ...bays]) win('f', x, 2.46, 0.42, 0.54, { on: lights(), bars: true });
      } else {
        // tall windows on the main floor, shorter ones on each floor above
        for (const x of bays) win('f', x, 0.52, 0.42, 0.7, { on: lights(), bars: true });
        for (const x of [dx, ...bays]) { win('f', x, 1.5, 0.42, 0.6, { on: lights(), bars: true }); win('f', x, 2.46, 0.42, 0.54, { on: lights(), bars: true }); }
      }
      for (let k = 0; k < 3; k++) for (const x of [-0.6, 0.6]) win('b', x, k + 0.55, 0.46, 0.56, { on: lights() });
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d, 0, tone(wall, 0.42), 0.1);
      b.box(0.34, 0.5, 0.5, m * 0.9, H + 0.25, -1.0, 0xa8553f).box(0.4, 0.05, 0.56, m * 0.9, H + 0.52, -1.0, 0x6f4a3a); for (const q of [-0.13, 0.13]) b.prism(6, 0.1, 0.14, m * 0.9, H + 0.6, -1.0 + q, 0x8a4a36);
      roofThing(rnd() < 0.5 ? 'skylight' : 'aerial', -m * 0.5, H, 0.5);
      break;
    }
    // ====================================================================== shops
    case 'shops': {
      size(6, 3.5); H = style === 0 ? 2 : 1.3;
      b.box(w - 0.02, H, d - 0.02, 0, H / 2, 0, wall);
      if (style === 0) { brickSkin(1, H); b.box(w + 0.03, 1, d + 0.03, 0, 0.5, 0, low); band(H - 0.05, 0.08, 0.1); }
      else b.box(w + 0.03, 0.14, d + 0.03, 0, 0.07, 0, low);
      const a0 = int(0, 3);
      for (let q = 0; q < 3; q++) {
        const x = (q - 1) * 2, c = PAL.awning[(a0 + q * int(1, 2)) % 4];
        shopFront(x, 1.9, c, flip());
        if (style === 0) {
          awning(x, 1.8, c, rnd() < 0.5); nameBoard(x, 1.22, 1.8, tone(c, 0.6));
          for (const o of [-0.45, 0.45]) win('f', x + o, 1.6, 0.42, 0.46, { on: lights(), bars: true });
        } else {
          // single storey: each shop's name board stands up above the roof line
          awning(x, 1.7, c, true);
          b.box(1.9, 0.5, 0.1, x, H + 0.1, F - 0.03, tone(c, 0.6)); for (let i = 0, n = int(4, 6); i < n; i++) b.box(0.11, 0.15, 0.02, x + (i - (n - 1) / 2) * 0.19, H + 0.12, F + 0.026, WHITE);
        }
        if (q < 2) panel('f', x + 1, H / 2, 0.1, H, low, 0.03);
      }
      for (let q = 0; q < 5; q++) win('b', -2.4 + q * 1.2, H > 1.5 ? 1.55 : 0.75, 0.45, 0.5, { on: rnd() < 0.3 });
      b.box(0.5, 0.82, 0.05, 1.6, 0.41, -F - 0.02, DOOR);
      pipes(H);
      flatRoof(H, TAR, shuffle(['air', 'vents', 'skylight', 'aerial', 'dish']).slice(0, 3));
      break;
    }
    // ====================================================================== cafe
    case 'diner': {
      // a cafe on a corner: one floor, glass round two sides, a big sign on the roof, tables under parasols on a terrace in front
      size(4, 3.5); H = 1.2;
      const c = pick(PAL.awning.slice(0, 4));
      b.box(w, H, d, 0, H / 2, 0, wall); band(0.1, 0.03, 0.2, tone(c, 0.7)); band(H - 0.04, 0.14, 0.08, tone(c, 0.7));
      panel('f', -0.5, 0.62, 2.3, 0.72, rim, 0.02); panel('f', -0.5, 0.64, 2.2, 0.6, GLASS, 0.035); for (const q of [-1.05, -0.5, 0.05]) panel('f', q, 0.64, 0.03, 0.6, rim, 0.045);
      panel('f', -0.5, 0.64, 2.2, 0.6, PAL.windowLit, 0.05, lit);
      door(1.35, { c: tone(c, 0.6) });
      panel('r', 0, 0.62, 2.3, 0.72, rim, 0.02); panel('r', 0, 0.64, 2.2, 0.6, GLASS, 0.035); panel('r', 0, 0.64, 2.2, 0.6, PAL.windowLit, 0.05, lit);
      win('l', 0, 0.66, 0.6, 0.5); win('b', -1, 0.66, 0.5, 0.5); b.box(0.5, 0.82, 0.05, 1.0, 0.41, -F - 0.02, DOOR);
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d, 0, rim, 0.12);
      // the sign: a long board on two feet at the roof's front edge, with the cafe's name on it
      b.box(2.6, 0.5, 0.1, -0.4, H + 0.37, F - 0.2, c).box(0.08, 0.14, 0.08, -1.4, H + 0.07, F - 0.2, DARK).box(0.08, 0.14, 0.08, 0.6, H + 0.07, F - 0.2, DARK);
      for (let i = 0; i < 6; i++) b.box(0.2, 0.26, 0.02, -1.35 + i * 0.38, H + 0.37, F - 0.144, WHITE);
      roofThing('vents', 1.2, H, -0.6); roofThing('air', -1.0, H, -0.7);
      // the terrace: three tables, each under a parasol, with two stools
      b.box(w + 0.4, 0.04, 1.8, 0, 0.02, F + 0.9, PATIO);
      for (let q = 0; q < 3; q++) {
        const x = -1.4 + q * 1.4, z = F + 0.95, pc = q % 2 ? WHITE : c;
        b.prism(6, 0.05, 0.36, x, 0.22, z, DARK).prism(8, 0.42, 0.03, x, 0.405, z, WHITE);
        b.box(0.03, 0.72, 0.03, x, 0.77, z, DARK).prism(8, 1.0, 0.2, x, 1.2, z, pc, { tx: 0.06, tz: 0.06 });
        for (const s of [-1, 1]) b.prism(6, 0.16, 0.22, x + s * 0.36, 0.15, z + 0.1, 0x6b4a2b);
      }
      break;
    }
    // ====================================================================== warehouse
    case 'warehouse': {
      size(7, 5); H = 2;
      b.box(w, H, d, 0, H / 2, 0, wall); band(0.1, 0.02, 0.2, low); band(H - 0.04, 0.03, 0.08, low);
      const rib = tone(wall, 0.86);
      for (let x = -S + 0.5; x < S - 0.01; x += 0.5) for (const s of [-1, 1]) b.box(0.05, H - 0.3, 0.02, x, H / 2 + 0.06, s * (F + 0.006), rib);
      for (let z = -F + 0.5; z < F - 0.01; z += 0.5) for (const s of [-1, 1]) b.box(0.02, H - 0.3, 0.05, s * (S + 0.006), H / 2 + 0.06, z, rib);
      const roller = (x: number, y0: number) => { b.box(2.02, 1.34, 0.03, x, y0 + 0.67, F + 0.012, low).box(1.9, 1.3, 0.06, x, y0 + 0.65, F + 0.02, 0x3a3f45); for (let k = 1; k < 6; k++) b.box(1.9, 0.02, 0.07, x, y0 + k * 0.22, F + 0.022, 0x55606a); };
      const m = flip();
      if (style === 0) {
        // one big roller door under a canopy, a small door, a row of high windows, a saw-tooth roof with glass in its upright faces
        roller(m * 1.7, 0); b.box(2.4, 0.07, 0.8, m * 1.7, 1.5, F + 0.4, DARK);
        door(-m * 2.6, { wd: 0.45, c: accent, step: false });
        for (let q = 0; q < 3; q++) win('f', -m * (0.4 + q * 0.9), 1.5, 0.6, 0.3, { sill: false, on: lights() });
        const tw = w / 3;
        for (let k = 0; k < 3; k++) { const x = -S + tw * (k + 0.5); b.box(tw, 0.6, d, x, H + 0.3, 0, tone(wall, 0.82), { drop: 0.6 }).box(0.03, 0.4, d - 0.6, x - tw / 2 - 0.005, H + 0.32, 0, GLASS_PALE); lit.box(0.02, 0.4, d - 0.6, x - tw / 2 - 0.025, H + 0.32, 0, PAL.windowLit); }
      } else {
        // a loading dock along the front: a raised platform with a yellow edge, two roller doors opening on to it, steps at one end, a canopy on posts over all
        const cx = m * 0.9;
        b.box(4.8, 0.3, 0.9, cx, 0.15, F + 0.45, STEP).box(4.8, 0.05, 0.06, cx, 0.285, F + 0.9, 0xd8b400);
        for (let i = 0; i < 3; i++) b.box(0.26, 0.1 * (3 - i), 0.9, cx - m * (2.53 + i * 0.26), 0.05 * (3 - i), F + 0.45, STEP);
        roller(cx - 1.15, 0.3); roller(cx + 1.15, 0.3);
        b.box(5.0, 0.07, 1.0, cx, 1.82, F + 0.5, DARK); for (const q of [-2.3, 2.3]) b.box(0.05, 1.5, 0.05, cx + q, 1.05, F + 0.86, DARK);
        door(-m * 2.9, { wd: 0.45, c: accent, step: false }); win('f', -m * 2.3, 1.4, 0.5, 0.36, { on: lights() });
        b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d, 0, low, 0.16);
        for (let q = 0; q < 4; q++) roofThing('vents', -2.4 + q * 1.6, H, -1.2);
        roofThing('board', m * 1.2, H, F - 0.5); roofThing('skylight', -m * 1.6, H, 0.3);
      }
      for (const f of ['l', 'r'] as const) for (const q of [-1.2, 1.2]) win(f, q, 1.45, 0.7, 0.32, { sill: false });
      break;
    }
    // ====================================================================== house
    case 'house': {
      size(style === 2 ? 3.4 : 3.6, 3); H = 1.25;
      const tile = pick(TILES), dx = flip() * 0.1, rh = 0.95, shut = rnd() < 0.5 ? accent : undefined;
      b.box(w, H, d, 0, H / 2, 0, wall); band(0.07, 0.02, 0.14, low);
      door(dx, { c: accent, wd: 0.5 });
      for (const s of [-1, 1]) win('f', dx + s * 1.1, 0.68, 0.56, 0.5, { on: lights(), bars: true, shutters: shut, flowers: rnd() < 0.4 });
      for (const f of ['l', 'r'] as const) win(f, 0, 0.68, 0.6, 0.5, { on: lights(), bars: true });
      win('b', -0.9, 0.68, 0.6, 0.5, { bars: true }); win('b', 0.9, 0.68, 0.6, 0.5, { on: lights(), bars: true });
      if (style === 1) {
        // a hipped roof, sloping on all four sides, and a porch on two posts over the door
        b.box(w + 0.44, 0.05, d + 0.44, 0, H + 0.025, 0, tone(tile, 0.8)).box(w + 0.4, rh * 0.85, d + 0.4, 0, H + 0.05 + rh * 0.425, 0, tile, { tx: 0.42, tz: 0.06 });
        b.box(1.5, 0.07, 0.7, dx, 1.02, F + 0.35, tile, { rx: 0.12 }); for (const s of [-1, 1]) b.box(0.06, 0.96, 0.06, dx + s * 0.66, 0.48, F + 0.62, WHITE);
        b.box(1.5, 0.05, 0.7, dx, 0.025, F + 0.35, STEP);
      } else {
        // two tiled slopes meeting at a ridge, on gable ends in the wall's colour
        const run = F + 0.18, ang = Math.atan2(rh, run), sl = Math.hypot(rh, run) + 0.04;
        for (const s of [-1, 1]) { b.box(F, rh, w, 0, H + rh / 2, s * F / 2, wall, { ry: s * -Math.PI / 2, drop: rh }); b.box(w + 0.36, 0.07, sl, 0, H + rh / 2 + 0.045, s * run / 2, tile, { rx: s * ang }); }
        b.box(w + 0.36, 0.06, 0.16, 0, H + rh + 0.06, 0, tone(tile, 0.8));
      }
      const cx = flip() * 1.0;
      b.box(0.34, 1.0, 0.34, cx, H + 0.5, -0.5, 0xa8553f).box(0.4, 0.06, 0.4, cx, H + 1.03, -0.5, 0x6f4a3a);          // the chimney
      let gw = w;
      if (style === 2) {
        // a garage built on at one end, with a flat roof; and a dormer window in the roof
        const m = seed % 4 < 2 ? 1 : -1, gx = m * (S + 0.85);
        b.box(1.7, 1.0, d - 0.6, gx, 0.5, 0.1, wall).box(1.76, 0.06, d - 0.54, gx, 1.03, 0.1, rim);
        b.box(1.3, 0.78, 0.05, gx, 0.39, F - 0.2 + 0.02, WHITE); for (let k = 1; k < 4; k++) b.box(1.3, 0.02, 0.06, gx, k * 0.195, F - 0.2 + 0.022, 0xbfc5ca);
        b.box(0.6, 0.5, 0.5, -m * 0.6, H + 0.5, F * 0.5, wall).box(0.4, 0.3, 0.03, -m * 0.6, H + 0.52, F * 0.5 + 0.255, GLASS).box(0.76, 0.07, 0.62, -m * 0.6, H + 0.78, F * 0.5, tile);
        gw = w; w += 1.7; shiftX = -m * 0.85; // (the garage makes the house wider on one side: the whole is moved over so that it still stands at its own middle)
      }
      // a strip of garden in front, behind a low picket fence with a gap at the path
      b.box(gw + 0.2, 0.03, 1.0, 0, 0.015, F + 0.5, 0x4f8a3c).box(0.6, 0.035, 1.0, dx, 0.018, F + 0.5, STEP);
      for (const s of [-1, 1]) { const x0 = dx + s * 0.4, x1 = s * (gw / 2 + 0.05), len = Math.abs(x1 - x0), n = Math.round(len / 0.16); b.box(len, 0.03, 0.03, (x0 + x1) / 2, 0.2, F + 0.98, WHITE); for (let i = 0; i <= n; i++) b.box(0.06, 0.3, 0.025, x0 + (i * (x1 - x0)) / n, 0.18, F + 0.98, WHITE); }
      H += rh;
      break;
    }
    // ====================================================================== villa
    case 'villa': {
      // white, flat-roofed, an upper floor over one end and a terrace over the other, walls of glass, a garage under the terrace, a patio with a pool
      size(5, 4);
      const m = seed % 4 < 2 ? 1 : -1, uw = w * 0.6, ux = m * (uw - w) / 2, tw = w - uw, tx = m * (S - tw / 2), gx = m * (S - 0.95);
      b.box(w, 1, d, 0, 0.5, 0, wall).box(uw, 1, d, ux, 1.5, 0, wall); band(0.06, 0.02, 0.12, low); band(1.0, 0.05, 0.06);
      panel('f', ux, 0.5, 2.0, 0.76, rim, 0.02); panel('f', ux, 0.5, 1.9, 0.66, GLASS, 0.035); for (const q of [-0.48, 0.48]) panel('f', ux + q, 0.5, 0.03, 0.66, rim, 0.045); panel('f', ux, 0.5, 1.9, 0.66, PAL.windowLit, 0.05, lit);
      panel('f', ux, 1.5, 1.8, 0.7, rim, 0.02); panel('f', ux, 1.5, 1.7, 0.6, GLASS, 0.035); panel('f', ux, 1.5, 0.03, 0.6, rim, 0.045); if (lights()) panel('f', ux, 1.5, 1.7, 0.6, PAL.windowLit, 0.05, lit);
      panel('f', gx, 0.4, 1.4, 0.8, 0xbfc5ca, 0.04); for (let k = 1; k < 4; k++) panel('f', gx, k * 0.2, 1.4, 0.02, 0x9aa0a6, 0.05);     // the garage door and its panels
      win('l', 0, 0.55, 0.9, 0.5, { on: lights(), sill: false }); win('r', 0, 0.55, 0.9, 0.5, { sill: false }); win('b', ux, 1.5, 1.2, 0.5, { on: lights(), sill: false }); win('b', 0, 0.55, 1.4, 0.5, { sill: false });
      // the terrace over the garage, with a rail of thin bars round it
      b.box(tw - 0.1, 0.02, d - 0.2, tx, 1.04, 0, PATIO);
      for (const s of [-1, 1]) b.box(tw, 0.03, 0.03, tx, 1.31, s * (F - 0.02), DARK); b.box(0.03, 0.03, d, m * (S - 0.02), 1.31, 0, DARK);
      for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) b.box(0.02, 0.28, 0.02, tx - tw / 2 + 0.02 + (i * (tw - 0.04)) / 6, 1.165, s * (F - 0.02), DARK);
      for (let i = 0; i <= 10; i++) b.box(0.02, 0.28, 0.02, m * (S - 0.02), 1.165, -F + 0.02 + (i * (d - 0.04)) / 10, DARK);
      if (style === 1) {
        // a pergola on the terrace: four posts and a row of slats
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, 0.82, 0.06, tx + sx * (tw / 2 - 0.25), 1.44, sz * 1.0, WHITE);
        for (const sx of [-1, 1]) b.box(0.06, 0.06, 2.2, tx + sx * (tw / 2 - 0.25), 1.86, 0, WHITE);
        for (let i = 0; i < 7; i++) b.box(tw - 0.3, 0.04, 0.06, tx, 1.91, -0.96 + i * 0.32, WHITE);
      }
      b.box(uw - 0.3, 0.02, d - 0.3, ux, 2.01, 0, GRAVEL); parapet(2, uw, d, ux, rim, 0.16); roofThing('solar', ux, 2, -0.6); roofThing(rnd() < 0.5 ? 'dish' : 'skylight', ux - m * 0.5, 2, 0.9);
      // the patio in front, the pool in it, and a parasol beside the pool
      b.box(w, 0.04, 1.9, 0, 0.02, F + 0.95, PATIO).box(2.4, 0.03, 1.1, ux * 0.4, 0.045, F + 1.0, WHITE).box(2.2, 0.03, 0.9, ux * 0.4, 0.052, F + 1.0, 0x3f8fb5);
      b.box(0.03, 1.0, 0.03, gx * 0.9, 0.54, F + 1.1, DARK).prism(8, 1.1, 0.2, gx * 0.9, 1.12, F + 1.1, pick([0xf2a7b8, 0xf5e6a3, 0x9fe0c8, WHITE]), { tx: 0.06, tz: 0.06 });
      H = 2;
      break;
    }
  }
  const g = new THREE.Group(), mesh = b.mesh(); mesh.receiveShadow = true; mesh.position.set(shiftX, raise, 0); g.add(mesh);
  const litMesh = new THREE.Mesh(lit.geometry(), new THREE.MeshBasicMaterial({ color: PAL.windowLit })); litMesh.visible = false; litMesh.position.set(shiftX, raise, 0); g.add(litMesh);
  return { group: g, tris: b.tris, lit: litMesh, w, d, style: STYLES[kind][style] };
}
