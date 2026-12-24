// Two things about buildings. First, what stands on their roofs and the colours of some walls: blocks.ts, which draws every
// building in the game, takes both from here. Second, two designs that no map has used yet, a house and a villa. They are shown
// in the lab as such. (Every other kind is drawn once, by blocks.ts, and the lab shows the game's own: src/render/sample.ts.)
import * as THREE from 'three';
import { potted, lowPlant } from './pots';
import { Build } from './shapes';
import { PAL } from './palette';

/** The kinds a wall colour is kept for (blocks.ts reads these), and the two that are drawn only here. */
export type BuildingKind = 'office' | 'flats' | 'house' | 'villa';
export const UNBUILT = ['house', 'villa'] as const;
export type Unbuilt = (typeof UNBUILT)[number];
export const UNBUILT_NAMES: Record<Unbuilt, string> = { house: 'House', villa: 'Villa' };
/** The styles each kind comes in: a seed's style is the seed's remainder by how many there are. */
export const STYLES: Record<Unbuilt, string[]> = { house: ['gable', 'hip and porch', 'garage and dormer'], villa: ['terrace', 'pergola'] };

export interface BuildingArt { group: THREE.Group; tris: number; /** The windows that are lit at night: shown only then. */ lit: THREE.Mesh; w: number; d: number; style: string }

const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, DARK = 0x2b2f33, DOOR = 0x2a190e, GRAVEL = 0x7d7a73, TAR = 0x3f4247, METAL = 0x9aa7ad, WHITE = 0xf2efe6, PATIO = 0xb5ab98, STONE = 0xcfc8b8, STEP = 0x9e958a;
export const WALLS: Record<BuildingKind, number[]> = {
  office: [0x7d8a99, 0x8fa3b5, 0x9aa7ad, 0x6e7f80, 0xb9a48c],
  flats: [0xb9704f, 0xb07d62, 0x8a6f5a, 0x9c8f86, 0xc2b280],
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
    // ---- Kathmandu's roofs: a black water tank on a stand, a solar water heater, washing on a line, the top of the stairs, plants in pots
    case 'blacktank': b.box(0.7, 0.3, 0.7, x, y + 0.15, z, 0xa8644c).prism(8, 0.62, 0.62, x, y + 0.61, z, 0x1d1f22).prism(8, 0.62, 0.12, x, y + 0.98, z, 0x1d1f22, { tx: 0.45, tz: 0.45 }).prism(8, 0.2, 0.05, x, y + 1.06, z, 0x34373b); break;
    case 'heater':
      b.box(0.86, 0.03, 0.62, x, y + 0.24, z, 0x1b2a4a, { rx: 0.5 }); for (let q = -3; q <= 3; q++) b.box(0.03, 0.035, 0.6, x + q * 0.12, y + 0.248, z, 0x5d7c9c, { rx: 0.5 });
      b.prism(8, 0.24, 0.96, x, y + 0.5, z - 0.32, 0xe4e7ea, { rz: Math.PI / 2 }); for (const q of [-0.36, 0.36]) b.box(0.04, 0.42, 0.04, x + q, y + 0.21, z - 0.32, DARK); break;
    case 'laundry': {
      for (const q of [-0.8, 0.8]) b.box(0.05, 0.9, 0.05, x + q, y + 0.45, z, 0x6b4a2b); b.box(1.6, 0.015, 0.015, x, y + 0.86, z, 0xd8d8d8);
      const C = [0xf2efe6, 0xc0392b, 0x3b78b5, 0xe0a02f, 0x2f8f6b]; C.forEach((c, i) => b.box(0.22, i % 2 ? 0.44 : 0.34, 0.02, x - 0.58 + i * 0.29, y + 0.85 - (i % 2 ? 0.22 : 0.17), z, c)); break;
    }
    case 'stairhead': b.box(0.96, 0.86, 0.96, x, y + 0.43, z, low).box(1.16, 0.06, 1.16, x, y + 0.89, z, rim).box(0.04, 0.62, 0.4, x - 0.49, y + 0.31, z, DOOR); break;
    case 'pots': for (const [i, [q, s]] of [[-0.35, -0.2], [0, 0.15], [0.35, -0.1], [-0.2, 0.35], [0.3, 0.38]].entries()) potted(b, x + q, y, z + s, 0.2, i === 1 ? 'shrub' : lowPlant(i), i); break;
    case 'board': // a hoarding on legs, facing the street
      for (const q of [-0.6, 0.6]) b.box(0.07, 0.5, 0.07, x + q, y + 0.25, z, DARK);
      b.box(1.7, 0.8, 0.07, x, y + 0.9, z, DARK).box(1.56, 0.66, 0.02, x, y + 0.9, z + 0.04, boardC).box(0.9, 0.14, 0.02, x - 0.2, y + 1.0, z + 0.05, WHITE).box(0.5, 0.1, 0.02, x - 0.4, y + 0.78, z + 0.05, WHITE);
      break;
  }
}

export function makeUnbuilt(kind: Unbuilt, seed = 1): BuildingArt {
  // (a generator that gives quite different runs for seeds that are next to each other, so that two buildings of a kind do not come out alike)
  let sd = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], flip = () => (rnd() < 0.5 ? -1 : 1), int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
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
  /** A door on the front: a leaf in a frame, on a step, with a light over it if it has one. */
  const door = (x: number, o: { wd?: number; ht?: number; c?: number; fan?: boolean; step?: boolean } = {}) => {
    const wd = o.wd ?? 0.5, ht = o.ht ?? 0.82;
    panel('f', x, (ht + 0.06) / 2, wd + 0.12, ht + 0.06, rim, 0.026); panel('f', x, ht / 2, wd, ht, o.c ?? DOOR, 0.04); // (the frame stands a little proud of the plinth it crosses)
    if (o.fan) { panel('f', x, ht + 0.14, wd + 0.12, 0.2, rim, 0.02); panel('f', x, ht + 0.14, wd, 0.13, GLASS_PALE, 0.035); }
    if (o.step !== false) b.box(wd + 0.3, 0.06, 0.26, x, 0.03, F + 0.13, STEP);
  };
  /** A rim round a flat roof. */
  const parapet = (y: number, pw: number, pd: number, x = 0, c = rim, h = 0.2) => {
    for (const s of [-1, 1]) { b.box(pw, h, 0.15, x, y + h / 2, s * (pd / 2 - 0.075), c); b.box(0.15, h, pd - 0.3, x + s * (pw / 2 - 0.075), y + h / 2, 0, c); }
  };
  /** A ledge that runs right round the building at a height. */
  const band = (y: number, out = 0.04, h = 0.05, c = rim) => { b.box(w + out * 2, h, d + out * 2, 0, y, 0, c); };
  // ---- things that stand on a flat roof
  const roofThing = (what: string, x: number, y: number, z: number) => roofPart(b, what, x, y, z, low, rim, what === 'board' ? pick([0xd9a514, 0x1e8449, 0x2471a3, 0xc0392b]) : 0);

  let H = 1;
  switch (kind) {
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
