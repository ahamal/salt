// Street props and trees at the new level of detail (docs/ART_DIRECTION.md section 12). Each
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
      for (const x of [-0.38, 0.38]) b.box(0.05, 0.22, 0.34, x, 0.11, 0, 0x2b2f33).box(0.05, 0.34, 0.04, x, 0.39, -0.18, 0x2b2f33, { rx: -0.15 });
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
      for (let k = 0; k < 4; k++) b.box(0.05, 0.132, 0.48, 0, 0.36, 0, 0x111111, { ry: (k * Math.PI) / 4 + 0.2 });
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
    tb.prism(6, 0.17, 0.75, 0, 0.375, 0, 0x7a6248, { tx: 0.85, tz: 0.85 }).prism(6, 0.145, 0.75, 0.05, 1.1, 0, 0x7a6248, { tx: 0.85, tz: 0.85, dx: 0.06 }).prism(6, 0.12, 0.7, 0.14, 1.8, 0, 0x7a6248, { dx: 0.06 });
    top.position.set(0.2, 2.15, 0);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + 0.2; cb.box(0.78, 0.025, 0.2, Math.cos(a) * 0.36, -0.07, -Math.sin(a) * 0.36, k % 2 ? 0x3f8f3a : 0x2f7a33, { ry: a, rz: -0.38, tx: 1, tz: 1 }); }
    cb.lump(0.2, 0.16, 0, 0, 0, 0x5b3a1e);
  }
  g.add(tb.mesh()); top.add(cb.mesh()); g.add(top);
  return { group: g, top, tris: tb.tris + cb.tris };
}
