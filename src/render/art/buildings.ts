// Buildings at the new level of detail (docs/ART_DIRECTION.md section 11.2). Six kinds, each
// built from a few settings (how wide, how deep, how many floors, which colour, a seed), so a
// street of them varies without anybody drawing each one. A building stands at its own middle
// with its front to +z, and one floor is one block high.
//
// The rule is the same as for vehicles: heavy plain shapes, and only parts that anybody would
// name at a glance: a door, a window, an awning, a balcony, a roller door, a chimney.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { bricks } from './props';

export type BuildingKind = 'office' | 'flats' | 'shops' | 'warehouse' | 'house' | 'villa';

export interface BuildingArt { group: THREE.Group; tris: number; /** The windows that are lit at night: shown only then. */ lit: THREE.Mesh; w: number; d: number }

const GLASS = 0x2c3f55, GLASS_PALE = 0x5d7c9c, DARK = 0x2b2f33, DOOR = 0x2a190e, GRAVEL = 0x7d7a73, TAR = 0x3f4247;
const WALLS: Record<BuildingKind, number[]> = {
  office: [0x7d8a99, 0x8fa3b5, 0x9aa7ad, 0x6e7f80],
  flats: [0xa8553f, 0xb9704f, 0xb07d62, 0x8a6f5a],
  shops: [0xb9a48c, 0xc2b280, 0xa8553f, 0x9c8f86],
  warehouse: [0x8d99a6, 0x9aa7ad, 0xa3856c, 0x7d8a99],
  house: [0xf5e6a3, 0xf7c59f, 0x9fe0c8, 0xa5d4f0, 0xf2efe6],
  villa: [0xf5f1e6, 0xf2efe6, 0xe8d4b0],
};
/** How big each kind is: width, depth, and the fewest and most floors. */
export const SIZES: Record<BuildingKind, { w: number; d: number; floors: [number, number] }> = {
  office: { w: 5, d: 5, floors: [5, 8] }, flats: { w: 5, d: 4, floors: [3, 5] }, shops: { w: 6, d: 3.5, floors: [2, 2] },
  warehouse: { w: 7, d: 5, floors: [2, 2] }, house: { w: 3.6, d: 3, floors: [1, 1] }, villa: { w: 5, d: 4, floors: [2, 2] },
};
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

export function makeBuilding(kind: BuildingKind, seed = 1): BuildingArt {
  // (a generator that gives quite different runs for seeds that are next to each other, so that two buildings of a kind do not come out alike)
  let sd = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const size = SIZES[kind], w = size.w, d = size.d, floors = size.floors[0] + Math.floor(rnd() * (size.floors[1] - size.floors[0] + 1));
  const wall = pick(WALLS[kind]), rim = tone(wall, 1.16), low = tone(wall, 0.78), F = d / 2, S = w / 2;
  const b = new Build(), lit = new Build();
  // a window on one of the four faces: 'f' the front (+z), 'b' the back, 'l' and 'r' the ends. `a` is how far along the face it is.
  const win = (face: 'f' | 'b' | 'l' | 'r', a: number, y: number, wd: number, ht: number, on = false, sill = true) => {
    const side = face === 'l' || face === 'r', sgn = face === 'f' || face === 'r' ? 1 : -1, out = (side ? S : F) + 0.012;
    const at = (t: number, y2: number, sw: number, sh: number, c: number, bb: Build = b) => { if (side) bb.box(t, sh, sw, sgn * (out + t / 2 - 0.02), y2, a, c); else bb.box(sw, sh, t, a, y2, sgn * (out + t / 2 - 0.02), c); };
    at(0.04, y, wd, ht, GLASS);
    if (sill) at(0.07, y - ht / 2 - 0.025, wd + 0.1, 0.05, rim);
    if (on) at(0.05, y, wd, ht, PAL.windowLit, lit);
  };
  /** A rim round a flat roof. */
  const parapet = (y: number, pw: number, pd: number, x = 0, c = rim, h = 0.2) => {
    for (const s of [-1, 1]) { b.box(pw, h, 0.15, x, y + h / 2, s * (pd / 2 - 0.075), c); b.box(0.15, h, pd - 0.3, x + s * (pw / 2 - 0.075), y + h / 2, 0, c); }
  };
  /** Things that stand on a flat roof: an air unit, the hut the stairs come up in, a water tank on legs. */
  const airUnit = (x: number, y: number, z: number) => { b.box(0.7, 0.4, 0.5, x, y + 0.2, z, 0x9aa7ad).box(0.5, 0.02, 0.34, x, y + 0.41, z, DARK); };
  const stairHut = (x: number, y: number, z: number) => { b.box(0.9, 0.8, 0.9, x, y + 0.4, z, low).box(0.96, 0.05, 0.96, x, y + 0.825, z, rim).box(0.04, 0.6, 0.4, x - 0.47, y + 0.3, z, DOOR); };
  const waterTank = (x: number, y: number, z: number) => {
    b.prism(8, 0.7, 0.6, x, y + 0.75, z, 0x6f5a3a).prism(8, 0.74, 0.05, x, y + 1.075, z, 0x5a4830, { tx: 0.3, tz: 0.3 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, 0.46, 0.06, x + sx * 0.24, y + 0.23, z + sz * 0.24, DARK);
  };
  const door = (x: number, wd = 0.55, ht = 0.85, c = DOOR) => { b.box(wd, ht, 0.05, x, ht / 2, F + 0.02, c).box(wd + 0.1, 0.06, 0.07, x, ht + 0.03, F + 0.03, rim); };
  /** Brick on the four faces between two heights. */
  const brickSkin = (y0: number, y1: number) => {
    for (const s of [-1, 1]) { bricks(b, w, y1 - y0, 0.02, wall, 0, y0, s * (F - 0.01), false, 0.25, 0.62); bricks(b, d - 0.04, y1 - y0, 0.02, wall, s * (S - 0.01), y0, 0, true, 0.25, 0.62); }
  };
  let H = floors;

  switch (kind) {
    case 'office': {
      // a tower: bands of glass all the way round, one to a floor, between corner piers; a glass lobby under a canopy
      b.box(w, H, d, 0, H / 2, 0, wall);
      b.box(w + 0.04, 0.14, d + 0.04, 0, 0.07, 0, low);
      b.box(w + 0.03, 0.72, d + 0.03, 0, 0.52, 0, GLASS);                                                      // the lobby
      for (let k = 1; k < H; k++) b.box(w + 0.03, 0.52, d + 0.03, 0, k + 0.5, 0, GLASS);                       // a band of glass to each floor
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.34, H, 0.34, sx * (S - 0.14), H / 2, sz * (F - 0.14), wall); // corner piers
      const ex = (rnd() < 0.5 ? -1 : 1) * 0.8;
      b.box(1.1, 0.8, 0.05, ex, 0.4, F + 0.03, GLASS_PALE).box(0.04, 0.8, 0.06, ex, 0.4, F + 0.035, rim);      // the doors
      b.box(1.8, 0.07, 0.8, ex, 0.96, F + 0.4, DARK);                                                          // and a canopy over them
      for (let k = 1; k < H; k++) for (const [face, len] of [['f', w], ['r', d], ['l', d], ['b', w]] as ['f' | 'r' | 'l' | 'b', number][]) {
        if (rnd() < 0.55) { const a = (rnd() - 0.5) * (len - 2.2); const side = face === 'l' || face === 'r', sgn = face === 'f' || face === 'r' ? 1 : -1, o = (side ? S : F) + 0.02; if (side) lit.box(0.02, 0.5, 1.2, sgn * o, k + 0.5, a, PAL.windowLit); else lit.box(1.2, 0.5, 0.02, a, k + 0.5, sgn * o, PAL.windowLit); }
      }
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d);
      airUnit(-1.2, H, -1); airUnit(0.2, H, -1.2); stairHut(1.4, H, 1.1);
      break;
    }
    case 'flats': {
      // a block of flats: brick, a window to each room, balconies up the front, a door under a small canopy
      b.box(w - 0.02, H, d - 0.02, 0, H / 2, 0, wall); brickSkin(1, H);
      b.box(w + 0.03, 1, d + 0.03, 0, 0.5, 0, low).box(w + 0.06, 0.05, d + 0.06, 0, 1.02, 0, rim);
      const dx = (rnd() < 0.5 ? -1 : 1) * 1.8;
      door(dx); b.box(0.9, 0.05, 0.4, dx, 0.98, F + 0.2, DARK);
      for (const x of [-dx, -dx / 3, dx / 3]) win('f', x, 0.55, 0.5, 0.5, rnd() < 0.4);
      for (let k = 1; k < H; k++) {
        for (let q = 0; q < 4; q++) { const x = -1.8 + q * 1.2, bal = q === 1 || q === 2; win('f', x, k + 0.5, bal ? 0.6 : 0.5, bal ? 0.7 : 0.55, rnd() < 0.4, !bal); win('b', x, k + 0.5, 0.5, 0.55, rnd() < 0.4); }
        for (let q = 0; q < 3; q++) for (const f of ['l', 'r'] as const) win(f, -1.2 + q * 1.2, k + 0.5, 0.5, 0.55, rnd() < 0.3);
        // a balcony across the two middle windows: a slab, and a rail round it
        b.box(2.0, 0.06, 0.42, 0, k + 0.12, F + 0.21, rim).box(2.0, 0.24, 0.03, 0, k + 0.27, F + 0.405, DARK);
        for (const s of [-1, 1]) b.box(0.03, 0.24, 0.4, s * 0.985, k + 0.27, F + 0.21, DARK);
      }
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, GRAVEL); parapet(H, w, d);
      stairHut(1.5, H, 0.9); if (rnd() < 0.7) waterTank(-1.4, H, -0.9); else airUnit(-1.4, H, -0.9);
      break;
    }
    case 'shops': {
      // a row of three shops: each a window, a door, an awning and a board above it, with rooms over them
      b.box(w - 0.02, H, d - 0.02, 0, H / 2, 0, wall); brickSkin(1, H);
      b.box(w + 0.03, 1, d + 0.03, 0, 0.5, 0, low);
      const aw = Math.floor(rnd() * 4);
      for (let q = 0; q < 3; q++) {
        const x = (q - 1) * 2, c = PAL.awning[(aw + q * (1 + Math.floor(rnd() * 2))) % 4], flip = rnd() < 0.5 ? -1 : 1;
        b.box(1.15, 0.6, 0.05, x - flip * 0.3, 0.5, F + 0.02, GLASS).box(1.25, 0.07, 0.08, x - flip * 0.3, 0.16, F + 0.03, rim);   // the shop window
        b.box(0.4, 0.82, 0.05, x + flip * 0.62, 0.41, F + 0.02, DOOR);                                                               // its door
        b.box(1.8, 0.04, 0.6, x, 0.96, F + 0.27, c, { rx: 0.32 });                                                                  // the awning
        b.box(1.8, 0.24, 0.05, x, 1.2, F + 0.03, tone(c, 0.6));                                                                     // the board with the shop's name on it
        lit.box(1.15, 0.6, 0.02, x - flip * 0.3, 0.5, F + 0.05, PAL.windowLit);
        for (const o of [-0.45, 0.45]) win('f', x + o, 1.58, 0.45, 0.5, rnd() < 0.4);
      }
      for (let q = 0; q < 5; q++) win('b', -2.4 + q * 1.2, 1.55, 0.45, 0.5, rnd() < 0.3);
      for (const f of ['l', 'r'] as const) win(f, 0, 1.55, 0.5, 0.5);
      b.box(w - 0.3, 0.02, d - 0.3, 0, H + 0.01, 0, TAR); parapet(H, w, d);
      airUnit((rnd() < 0.5 ? -1 : 1) * 1.8, H, -0.6);
      break;
    }
    case 'warehouse': {
      // a shed: ribbed metal walls, one big roller door under a canopy, a small door beside it, a saw-tooth roof with glass in its upright faces
      H = 2;
      b.box(w, H, d, 0, H / 2, 0, wall).box(w + 0.03, 0.2, d + 0.03, 0, 0.1, 0, low);
      const rib = tone(wall, 0.86);
      for (let x = -S + 0.5; x < S - 0.01; x += 0.5) for (const s of [-1, 1]) b.box(0.05, H - 0.2, 0.02, x, H / 2 + 0.1, s * (F + 0.006), rib);
      for (let z = -F + 0.5; z < F - 0.01; z += 0.5) for (const s of [-1, 1]) b.box(0.02, H - 0.2, 0.05, s * (S + 0.006), H / 2 + 0.1, z, rib);
      const rx = (rnd() < 0.5 ? -1 : 1) * 1.6;
      b.box(2.3, 1.5, 0.06, rx, 0.75, F + 0.02, 0x3a3f45);                                                    // the roller door,
      for (let k = 1; k < 6; k++) b.box(2.3, 0.02, 0.07, rx, k * 0.25, F + 0.022, 0x55606a);                   // its slats,
      b.box(2.7, 0.07, 0.8, rx, 1.6, F + 0.4, DARK);                                                          // and the canopy over it
      b.box(0.45, 0.85, 0.05, -rx * 1.05, 0.425, F + 0.02, DOOR);
      // the saw-tooth roof: three wedges, each with a row of glass in its upright face
      const tw = w / 3;
      for (let k = 0; k < 3; k++) {
        const x = -S + tw * (k + 0.5);
        b.box(tw, 0.6, d, x, H + 0.3, 0, tone(wall, 0.82), { drop: 0.6 });
        b.box(0.03, 0.4, d - 0.6, x - tw / 2 - 0.005, H + 0.32, 0, GLASS_PALE);
        lit.box(0.02, 0.4, d - 0.6, x - tw / 2 - 0.025, H + 0.32, 0, PAL.windowLit);
      }
      break;
    }
    case 'house': {
      // a house: one floor under a pitched roof, a door between two windows, a chimney
      H = 1.25;
      b.box(w, H, d, 0, H / 2, 0, wall).box(w + 0.03, 0.14, d + 0.03, 0, 0.07, 0, low);
      const dx = (rnd() < 0.5 ? -1 : 1) * 0.1;
      door(dx, 0.5, 0.82, pick([0x7a1f1f, 0x1e5631, 0x2a190e, 0x1b4f72])); b.box(0.8, 0.06, 0.3, dx, 0.03, F + 0.15, 0x9e958a);   // the door, and its step
      for (const s of [-1, 1]) win('f', dx + s * 1.15, 0.68, 0.6, 0.5, rnd() < 0.5);
      for (const f of ['l', 'r'] as const) win(f, 0, 0.68, 0.6, 0.5, rnd() < 0.4);
      win('b', -0.9, 0.68, 0.6, 0.5); win('b', 0.9, 0.68, 0.6, 0.5, rnd() < 0.4);
      // the roof: two tiled slopes meeting at a ridge, on gable ends in the wall's colour
      const rh = 0.95, run = F + 0.18, ang = Math.atan2(rh, run), sl = Math.hypot(rh, run) + 0.04, tile = pick([0xa9573f, 0x8a4a36, 0x5d6d7e, 0x7b5a3a]);
      for (const s of [-1, 1]) {
        b.box(F, rh, w, 0, H + rh / 2, s * F / 2, wall, { ry: s * -Math.PI / 2, drop: rh });                    // a gable wedge
        b.box(w + 0.36, 0.07, sl, 0, H + rh / 2 + 0.045, s * run / 2, tile, { rx: s * ang });                  // and the slope of tiles over it
      }
      b.box(w + 0.36, 0.06, 0.16, 0, H + rh + 0.06, 0, tone(tile, 0.8));                                       // the ridge
      const cx = (rnd() < 0.5 ? -1 : 1) * 1.0;
      b.box(0.34, 1.0, 0.34, cx, H + 0.6, -0.5, 0xa8553f).box(0.4, 0.06, 0.4, cx, H + 1.13, -0.5, 0x6f4a3a);   // the chimney
      H += rh;
      break;
    }
    case 'villa': {
      // a villa: white, flat-roofed, an upper floor over part of it and a terrace over the rest, big panes of glass, a garage, a pool on the patio
      const m = seed % 2 ? 1 : -1, uw = w * 0.6, ux = m * (uw - w) / 2;
      b.box(w, 1, d, 0, 0.5, 0, wall).box(uw, 1, d, ux, 1.5, 0, wall).box(w + 0.03, 0.12, d + 0.03, 0, 0.06, 0, low);
      b.box(w + 0.06, 0.05, d + 0.06, 0, 1.0, 0, rim);
      b.box(1.9, 0.66, 0.05, ux, 0.48, F + 0.02, GLASS); lit.box(1.9, 0.66, 0.02, ux, 0.48, F + 0.05, PAL.windowLit);            // a wall of glass downstairs
      b.box(1.7, 0.6, 0.05, ux, 1.5, F + 0.02, GLASS); if (rnd() < 0.6) lit.box(1.7, 0.6, 0.02, ux, 1.5, F + 0.05, PAL.windowLit); // and another upstairs
      const gx = m * (S - 0.95); // (the garage is under the terrace, at the other end from the two-storey part)
      b.box(1.4, 0.8, 0.05, gx, 0.4, F + 0.02, 0xbfc5ca);                                                     // the garage door,
      for (let k = 1; k < 4; k++) b.box(1.4, 0.02, 0.06, gx, k * 0.2, F + 0.022, 0x9aa0a6);                    // and its panels
      win('l', 0, 0.55, 0.9, 0.5, rnd() < 0.5, false); win('r', 0, 0.55, 0.9, 0.5, false, false); win('b', ux, 1.5, 1.2, 0.5, rnd() < 0.4, false); win('b', 0, 0.55, 1.4, 0.5, false, false);
      // the terrace over the garage: a rail round it
      const tw = w - uw, tx = m * (S - tw / 2);
      b.box(tw - 0.1, 0.02, d - 0.2, tx, 1.035, 0, 0xb5ab98);
      for (const s of [-1, 1]) b.box(tw, 0.26, 0.04, tx, 1.18, s * (F - 0.02), DARK);
      b.box(0.04, 0.26, d, m * (S - 0.02), 1.18, 0, DARK);
      b.box(uw - 0.3, 0.02, d - 0.3, ux, 2.01, 0, GRAVEL); parapet(2, uw, d, ux, rim, 0.16);
      // the patio in front, and the pool in it
      b.box(w, 0.04, 1.9, 0, 0.02, F + 0.95, 0xb5ab98).box(2.4, 0.03, 1.1, ux * 0.4, 0.045, F + 1.0, 0xf2efe6).box(2.2, 0.03, 0.9, ux * 0.4, 0.052, F + 1.0, 0x3f8fb5);
      H = 2;
      break;
    }
  }
  const g = new THREE.Group(), mesh = b.mesh(); mesh.receiveShadow = true; g.add(mesh);
  const litMesh = new THREE.Mesh(lit.geometry(), new THREE.MeshBasicMaterial({ color: PAL.windowLit })); litMesh.visible = false; g.add(litMesh);
  return { group: g, tris: b.tris, lit: litMesh, w, d };
}
