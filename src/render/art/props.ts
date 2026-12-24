// Street props and trees at the new level of detail (docs/archive/ART_DIRECTION.md section 12). Each
// stands on the ground at its own middle, and is one mesh. What it is like to hit is meant to
// show: slender things break, squat things stop a car, loose things slide, and only the fuel
// barrel is red with a yellow band.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';

export type PropKind = 'lamp' | 'bin' | 'bench' | 'hydrant' | 'bollard' | 'fuel' | 'cone' | 'crate';

export interface PropArt { group: THREE.Group; mesh: THREE.Mesh; tris: number; /** A lamp's head, which glows at night. */ glow?: THREE.Mesh }

export function makeProp(kind: PropKind): PropArt {
  const b = new Build(), g = new THREE.Group();
  let glow: THREE.Mesh | undefined;
  switch (kind) {
    case 'lamp':
      b.prism(6, 0.2, 0.12, 0, 0.06, 0, PAL.iron).prism(6, 0.1, 2.14, 0, 1.13, 0, PAL.iron, { tx: 0.6, tz: 0.6 })
        .box(0.32, 0.05, 0.05, 0.14, 2.2, 0, PAL.iron).box(0.28, 0.06, 0.15, 0.33, 2.18, 0, 0x2b2f33);
      glow = new THREE.Mesh(new Build().box(0.22, 0.02, 0.11, 0.33, 2.142, 0, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: 0xd9d4bd }));
      g.add(glow);
      break;
    case 'bin':
      b.prism(8, 0.3, 0.46, 0, 0.23, 0, 0x2e5a3a, { tx: 1.18, tz: 1.18 }).prism(8, 0.4, 0.04, 0, 0.47, 0, 0x1d3a26).prism(8, 0.34, 0.06, 0, 0.52, 0, 0x244a2f, { tx: 0.45, tz: 0.45 });
      break;
    case 'bench':
      for (const z of [-0.07, 0.09]) b.box(0.9, 0.04, 0.14, 0, 0.24, z, 0x7a5a36);
      b.box(0.9, 0.1, 0.03, 0, 0.36, -0.17, 0x7a5a36, { rx: -0.15 }).box(0.9, 0.1, 0.03, 0, 0.48, -0.19, 0x6a4c2c, { rx: -0.15 });
      // (two legs at each end with a bar between them under the seat, not a solid slab)
      for (const x of [-0.38, 0.38]) b.box(0.05, 0.22, 0.05, x, 0.11, 0.13, 0x2b2f33).box(0.05, 0.22, 0.05, x, 0.11, -0.14, 0x2b2f33).box(0.05, 0.04, 0.32, x, 0.2, -0.005, 0x2b2f33).box(0.05, 0.34, 0.04, x, 0.39, -0.18, 0x2b2f33, { rx: -0.15 });
      break;
    case 'hydrant':
      b.prism(8, 0.26, 0.05, 0, 0.025, 0, 0x8f2a20).prism(8, 0.18, 0.34, 0, 0.22, 0, 0xc0392b).prism(8, 0.21, 0.09, 0, 0.435, 0, 0xc0392b, { tx: 0.4, tz: 0.4 })
        .prism(6, 0.09, 0.32, 0, 0.29, 0, 0xe0e0e0, { rx: Math.PI / 2 }).prism(6, 0.07, 0.04, 0, 0.5, 0, 0xe0e0e0);
      break;
    case 'bollard':
      b.prism(8, 0.3, 0.06, 0, 0.03, 0, 0x6f7275).prism(8, 0.22, 0.56, 0, 0.34, 0, 0xd9a514, { tx: 0.85, tz: 0.85 }).prism(8, 0.215, 0.08, 0, 0.44, 0, 0x222222);
      break;
    case 'fuel':
      b.prism(8, 0.45, 0.7, 0, 0.35, 0, 0xd4421e).prism(8, 0.475, 0.04, 0, 0.16, 0, 0xa8321a).prism(8, 0.475, 0.04, 0, 0.56, 0, 0xa8321a)
        .prism(8, 0.465, 0.13, 0, 0.36, 0, 0xf1c40f).box(0.16, 0.012, 0.05, 0, 0.706, 0, 0x111111).box(0.05, 0.012, 0.16, 0, 0.707, 0, 0x111111);
      for (let k = 0; k < 4; k++) b.box(0.05, 0.132, 0.469, 0, 0.36, 0, 0x111111, { ry: (k * Math.PI) / 4 + 0.2 });
      break;
    case 'cone':
      b.box(0.28, 0.03, 0.28, 0, 0.015, 0, 0xff7a1a).prism(6, 0.2, 0.37, 0, 0.215, 0, 0xff7a1a, { tx: 0.25, tz: 0.25 }).prism(6, 0.14, 0.07, 0, 0.25, 0, 0xf2f2f2, { tx: 0.78, tz: 0.78 });
      break;
    case 'crate':
      b.box(0.58, 0.58, 0.58, 0, 0.3, 0, 0x9b7a4c);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.07, 0.6, 0.07, x * 0.27, 0.3, z * 0.27, 0x7a5a36);
      for (const y of [0.035, 0.565]) for (const s of [-1, 1]) b.box(0.6, 0.07, 0.05, 0, y, s * 0.28, 0x7a5a36).box(0.05, 0.07, 0.6, s * 0.28, y, 0, 0x7a5a36);
      for (const s of [-1, 1]) b.box(0.66, 0.06, 0.02, 0, 0.3, s * 0.295, 0x7a5a36, { rz: 0.72 * s });
      break;
  }
  const mesh = b.mesh(); g.add(mesh);
  return { group: g, mesh, tris: b.tris, glow };
}

export interface TreeArt { group: THREE.Group; top: THREE.Object3D; tris: number }

export function makeTree(kind: 'round' | 'palm'): TreeArt {
  const g = new THREE.Group(), top = new THREE.Group(), tb = new Build(), cb = new Build();
  if (kind === 'round') {
    tb.prism(6, 0.2, 0.8, 0, 0.4, 0, 0x5b3a1e, { tx: 0.7, tz: 0.7 });
    top.position.y = 0.75;
    cb.lump(1.05, 0.8, 0, 0.35, 0, 0x2f6b2a).lump(0.72, 0.62, 0.16, 0.78, -0.1, 0x3f8f3a);
  } else {
    // (a trunk in three lengths, each starting where the one below ends, so that it leans without a step)
    tb.prism(6, 0.17, 0.75, 0, 0.375, 0, 0x7a6248, { tx: 0.85, tz: 0.85, dx: 0.05 }).prism(6, 0.145, 0.75, 0.05, 1.125, 0, 0x7a6248, { tx: 0.85, tz: 0.85, dx: 0.07 }).prism(6, 0.123, 0.7, 0.12, 1.85, 0, 0x7a6248, { dx: 0.08 });
    top.position.set(0.2, 2.15, 0);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + 0.2; cb.box(0.78, 0.025, 0.2, Math.cos(a) * 0.36, -0.07, -Math.sin(a) * 0.36, k % 2 ? 0x3f8f3a : 0x2f7a33, { ry: a, rz: -0.38, tx: 1, tz: 1 }); }
    cb.lump(0.2, 0.16, 0, 0, 0, 0x5b3a1e);
  }
  g.add(tb.mesh()); top.add(cb.mesh()); g.add(top);
  return { group: g, top, tris: tb.tris + cb.tris };
}

export type FenceKind = 'picket' | 'rail' | 'wall' | 'mesh';
/** Half a block: low enough to be jumped (a jump clears 0.8). */
export const FENCE_H = 0.5;

/** A wall of bricks laid in courses, each brick a shade of its own: texture from colour, with no image. It runs along x, centred, standing on y = y0. */
export function bricks(b: Build, len: number, h: number, thick: number, color: number, x = 0, y0 = 0, z = 0, alongZ = false, course = 0.2, brick = 0.5) {
  let seed = Math.round(len * 977 + h * 131 + x * 71 + z * 37) | 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) & 0xffff) / 0xffff; };
  const rows = Math.max(1, Math.round(h / course)), ch = h / rows;
  b.box(alongZ ? thick - 0.012 : len - 0.004, h, alongZ ? len - 0.004 : thick - 0.012, x, y0 + h / 2, z, color, { tone: 0.62 }); // the mortar
  for (let r = 0; r < rows; r++) {
    let at = -len / 2 - (r % 2 ? brick / 2 : 0);
    while (at < len / 2 - 0.001) {
      const a = Math.max(at, -len / 2), e = Math.min(at + brick, len / 2), l = e - a, mid = (a + e) / 2;
      // (each brick stops a little short of its neighbours, so the darker mortar behind shows between them)
      const g = 0.016, ll = l - g;
      if (ll > 0.02) b.box(alongZ ? thick : ll, ch - g, alongZ ? ll : thick, alongZ ? x : x + mid, y0 + (r + 0.5) * ch, alongZ ? z + mid : z, color, { tone: 0.84 + rnd() * 0.26 });
      at += brick;
    }
  }
}

/**
 * The same wall as `bricks`, as flat faces: a skin laid over a wall that is already there (the game's blocks, src/render/blocks.ts), at a
 * sixth of the triangles. `face` lays one rectangle from a0 to a1 along the wall and from y0 to y1 up it, standing `out` proud of it.
 */
export function brickFaces(face: (a0: number, y0: number, a1: number, y1: number, out: number, color: number, tone: number) => void, a0: number, a1: number, y0: number, y1: number, color: number, seed = 1, course = 0.25, brick = 0.62) {
  let sd = (Math.round(a0 * 977 + y0 * 131 + (a1 - a0) * 71) + seed * 7919) | 0;
  const rnd = () => { sd = (sd * 1664525 + 1013904223) | 0; return ((sd >>> 8) & 0xffff) / 0xffff; };
  const rows = Math.max(1, Math.round((y1 - y0) / course)), ch = (y1 - y0) / rows, g = 0.02;
  face(a0, y0, a1, y1, 0.004, color, 0.62); // the mortar
  for (let r = 0; r < rows; r++) {
    let at = a0 - (r % 2 ? brick / 2 : 0);
    while (at < a1 - 0.001) {
      const a = Math.max(at, a0), e = Math.min(at + brick, a1);
      if (e - a - g > 0.03) face(a + g / 2, y0 + r * ch + g / 2, e - g / 2, y0 + (r + 1) * ch - g / 2, 0.012, color, 0.86 + rnd() * 0.22);
      at += brick;
    }
  }
}

/** A low fence of a given length, running along x and centred. */
export function makeFence(kind: FenceKind, len: number): PropArt {
  const b = new Build(), g = new THREE.Group(), H = FENCE_H;
  switch (kind) {
    case 'picket': {
      const W = 0xf2efe6, n = Math.round(len / 0.14);
      for (const x of [-len / 2 + 0.04, 0, len / 2 - 0.04]) b.box(0.07, H, 0.07, x, H / 2, -0.02, 0xd9d4c8);
      for (const y of [0.15, 0.35]) b.box(len, 0.04, 0.03, 0, y, 0.012, 0xd9d4c8);
      for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); b.box(0.085, 0.4, 0.022, x, 0.22, 0.036, W).box(0.085, 0.07, 0.022, x, 0.455, 0.036, W, { tx: 0.15 }); }
      break;
    }
    case 'rail': {
      const I = 0x24282d, n = Math.max(2, Math.round(len / 0.8) + 1);
      for (let i = 0; i < n; i++) { const x = -len / 2 + 0.04 + (i * (len - 0.08)) / (n - 1); b.prism(6, 0.06, H, x, H / 2, 0, I).lump(0.09, 0.09, x, H + 0.03, 0, I); }
      for (const y of [0.14, 0.42]) b.box(len - 0.06, 0.03, 0.03, 0, y, 0, I);
      // (the upright bars are spaced evenly between the end posts, and none stands outside them)
      { const m = Math.floor((len - 0.24) / 0.16); for (let i = 0; i <= m; i++) b.box(0.02, 0.28, 0.02, -len / 2 + 0.12 + (i * (len - 0.24)) / m, 0.28, 0, I); }
      break;
    }
    case 'wall':
      bricks(b, len, H - 0.04, 0.18, 0xb9704f, 0, 0, 0, false, 0.115, 0.3);
      b.box(len + 0.04, 0.04, 0.24, 0, H - 0.02, 0, 0x9e958a);
      break;
    case 'mesh': {
      const P = 0x8d99a6;
      for (const x of [-len / 2 + 0.03, 0, len / 2 - 0.03]) b.prism(6, 0.05, H + 0.04, x, (H + 0.04) / 2, 0, P);
      b.box(len, 0.03, 0.03, 0, H, 0, P).box(len, 0.02, 0.02, 0, 0.04, 0, P);
      const n = Math.round(len / 0.13);
      for (let i = 2; i <= n - 2; i++) { const x = -len / 2 + i * (len / n); for (const s of [-1, 1]) b.box(0.012, 0.62, 0.012, x, H / 2 + 0.01, 0, 0xaab4bd, { rz: s * 0.78 }); }
      break;
    }
  }
  const mesh = b.mesh(); g.add(mesh);
  return { group: g, mesh, tris: b.tris };
}
