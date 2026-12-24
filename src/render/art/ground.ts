// The ground (docs/archive/ART_REMAINING.md sections 7 and 8): every surface the game has, each with
// its colour and a faint pattern of thin lines; a junction with all its marks; the shapes the
// world is built from (stairs, ramps, slopes, a bend, a bridge); and plants, water and a beach.
import * as THREE from 'three';
import { plant } from './pots';
import { Build } from './shapes';
import { PAL } from './palette';

const G = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
function rng(seed: number) { let s = seed * 9301 + 49297; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const LINE = 0.004;

export interface Surface { name: string; color: number; pattern: string; note?: string }
export const SURFACES: Surface[] = [
  { name: 'Road', color: PAL.road, pattern: 'patch' }, { name: 'Pavement', color: PAL.pavement, pattern: 'joints' }, { name: 'Parking', color: 0x4a4c52, pattern: 'bays' },
  { name: 'Alley', color: 0x6d6a66, pattern: 'stain' }, { name: 'Plaza', color: 0xb5ab98, pattern: 'slabs' }, { name: 'Cobble', color: 0x8b7d6b, pattern: 'cobble' },
  { name: 'Gravel', color: 0x9a958a, pattern: 'speckle' }, { name: 'Grass', color: PAL.grass, pattern: 'tufts' }, { name: 'Sand', color: PAL.sand, pattern: 'wet' },
  { name: 'Dirt', color: 0x6b5a45, pattern: 'speckle' }, { name: 'Wood deck', color: 0x8a6b45, pattern: 'planks' }, { name: 'Metal deck', color: 0x6f7b85, pattern: 'plates' },
  { name: 'Roof tar', color: 0x3f4247, pattern: '' }, { name: 'Roof gravel', color: 0x7d7a73, pattern: 'speckle' }, { name: 'Tile', color: 0xa9573f, pattern: 'rows' },
  { name: 'Ballast', color: 0x5e5a55, pattern: 'speckle' }, { name: 'Grate', color: 0x55606a, pattern: 'grate' }, { name: 'Glass', color: 0x9fd3e6, pattern: 'glass' },
  { name: 'Brick', color: 0xb9704f, pattern: 'courses' }, { name: 'Whitewash', color: 0xf2efe6, pattern: 'courses' }, { name: 'Gilt', color: 0xc99a2e, pattern: 'rows' },
  { name: 'Timber', color: 0x5a3b24, pattern: 'planks' }, { name: 'Stone', color: 0x9e958a, pattern: 'slabs' }, { name: 'Pool', color: 0x3f8fb5, pattern: 'pool' },
  { name: 'Water', color: PAL.water, pattern: 'water' }, { name: 'Container', color: 0xb03a2e, pattern: 'ribs' },
];

/** A square of one surface, `n` blocks across, 0.3 thick, its top at 0. */
export function makeSwatch(s: Surface, n = 3): THREE.Group {
  const b = new Build(), r = rng(s.name.length * 7 + s.color % 97), c = s.color, h = n / 2, dk = tone(c, 0.88), lt = tone(c, 1.1);
  const line = (x: number, z: number, lx: number, lz: number, col = dk, y = LINE) => b.box(lx, y, lz, x, y / 2, z, col);
  const container = s.pattern === 'ribs', grate = s.pattern === 'grate';
  if (container) b.box(n, 1.0, 1.0, 0, 0.5, 0, c); else if (!grate) b.box(n, 0.3, n, 0, -0.15, 0, c);
  switch (s.pattern) {
    case 'joints': for (let i = 1; i < n; i++) { line(-h + i, 0, 0.025, n); line(0, -h + i, n, 0.025); } break;
    case 'slabs': for (let i = 0.5; i < n; i += 0.5) { line(-h + i, 0, 0.02, n); line(0, -h + i, n, 0.02); } break;
    case 'patch': line(-0.4, 0.3, 1.1, 0.8, PAL.roadPatchDark); line(0.7, -0.6, 0.7, 0.5, PAL.roadPatchLight); line(-0.9, -0.8, 0.4, 0.3, PAL.roadPatchDark); break;
    case 'stain': for (let i = 0; i < 6; i++) line((r() - 0.5) * (n - 0.6), (r() - 0.5) * (n - 0.6), 0.2 + r() * 0.5, 0.15 + r() * 0.3, tone(c, 0.8 + i * 0.012), LINE + i * 0.0008); break;
    case 'bays': for (let i = 0; i <= 3; i++) line(-h + 0.2 + i * 0.86, -0.3, 0.05, n - 1, PAL.paint); line(-h + 0.2 + 1.29, -h + 0.22, 2.63, 0.05, PAL.paint); break;
    case 'cobble': for (let z = 0; z < n * 5; z++) for (let x = 0; x < n * 5; x++) if ((x + z) % 2 === 0) line(-h + 0.1 + x * 0.2 + (z % 2) * 0.05, -h + 0.1 + z * 0.2, 0.16, 0.16, r() < 0.5 ? lt : dk); break;
    case 'speckle': for (let i = 0; i < n * n * 16; i++) line((r() - 0.5) * (n - 0.1), (r() - 0.5) * (n - 0.1), 0.05, 0.05, r() < 0.5 ? lt : dk); break;
    case 'tufts': for (let i = 0; i < 7; i++) line((r() - 0.5) * (n - 0.9), (r() - 0.5) * (n - 0.9), 0.4 + r() * 0.5, 0.3 + r() * 0.4, r() < 0.5 ? tone(c, 1.12) : tone(c, 0.9), LINE + i * 0.0008); break; // (each patch a hair higher than the last, so that two that overlap do not lie on one surface)
    case 'wet': line(0, h - 0.4, n, 0.8, 0xb5a374); for (let i = 0; i < 5; i++) line(-h + 0.3 + i * 0.6 + r() * 0.2, h - 0.05, 0.4, 0.06, PAL.foam, 0.006); break;
    case 'planks': for (let i = 0; i < n * 5; i++) line(0, -h + 0.1 + i * 0.2, n, 0.02); for (let i = 1; i < n; i++) line(-h + i + 0.3, 0, 0.02, n); break;
    case 'plates': for (let i = 1; i < n; i++) { line(-h + i, 0, 0.03, n); line(0, -h + i, n, 0.03); } for (let x = 0.12; x < n; x += 0.38) for (let z = 0.12; z < n; z += 0.38) line(-h + x, -h + z, 0.04, 0.04, lt, 0.008); break;
    case 'rows': for (let i = 0; i < n * 4; i++) line(0, -h + 0.125 + i * 0.25, n, 0.03); break;
    case 'courses': for (let i = 0; i < n * 4; i++) { line(0, -h + 0.125 + i * 0.25, n, 0.02); for (let x = (i % 2) * 0.25; x < n; x += 0.5) line(-h + x + 0.01, -h + i * 0.25 + 0.01, 0.02, 0.22); } break;
    case 'grate': for (let i = 0; i <= n * 5; i++) { b.box(0.03, 0.04, n, -h + i * 0.2, -0.02, 0, c); b.box(n, 0.04, 0.03, 0, -0.021, -h + i * 0.2, c); } b.box(n, 0.5, n, 0, -0.29, 0, 0x1c1e22); break;
    case 'glass': line(-0.3, 0, 0.25, n * 0.9, 0xdff3fb); line(0.25, 0.1, 0.08, n * 0.7, 0xdff3fb); for (let i = 1; i < n; i++) line(-h + i, 0, 0.04, n, 0x6f8fa0); break;
    case 'pool': line(0, 0, n, n, 0xf2efe6, 0.01); line(0, 0, n - 0.4, n - 0.4, c, 0.012); line(-0.3, -0.2, 0.9, 0.05, 0x8fc6e0, 0.014); line(0.4, 0.5, 0.7, 0.05, 0x8fc6e0, 0.014); break;
    case 'water': line(-0.5, -0.4, 1.0, 0.05, PAL.waterShallow); line(0.5, 0.3, 0.8, 0.05, PAL.waterShallow); line(-0.2, 0.9, 0.6, 0.05, PAL.waterShallow); break;
    case 'ribs': for (let x = -h + 0.1; x < h; x += 0.2) for (const sg of [-1, 1]) b.box(0.07, 0.9, 0.02, x, 0.5, sg * 0.505, tone(c, 0.86)); b.box(0.02, 0.9, 0.44, h + 0.008, 0.5, -0.24, tone(c, 0.92)).box(0.02, 0.9, 0.44, h + 0.008, 0.5, 0.24, tone(c, 0.92)); for (const z of [-0.3, -0.1, 0.1, 0.3]) b.box(0.03, 0.86, 0.03, h + 0.025, 0.5, z, 0x8d99a6); break;
  }
  return G(b.mesh(undefined, false));
}

/** A turn arrow painted on the road, pointing along +x; `turn` bends its head to the left (-1) or right (1). */
function arrow(b: Build, x: number, z: number, h: number, turn = 0) {
  const c = Math.cos(h), s = Math.sin(h), put = (lx: number, lz: number, ox: number, oz: number, o: object = {}) => b.box(lx, LINE, lz, x + ox * c - oz * s, LINE / 2 + 0.001, z + ox * s + oz * c, PAL.paint, { ry: -h, ...o });
  put(0.7, 0.1, -0.2, 0);
  if (!turn) b.prism(3, 0.34, LINE, x + 0.3 * c, LINE / 2 + 0.001, z + 0.3 * s, PAL.paint, { ry: -h - Math.PI / 6 });
  // (a turn arrow is kept inside its lane: its head reached over the kerb)
  else { put(0.1, 0.22, 0.2, turn * 0.06); b.prism(3, 0.28, LINE, x + 0.2 * c - turn * 0.24 * s, LINE / 2 + 0.001, z + 0.2 * s + turn * 0.24 * c, PAL.paint, { ry: -h - turn * Math.PI / 2 - Math.PI / 6 }); }
}

/** A four-way junction with everything painted on it. Roads `rw` wide, arms `arm` long. Its middle is at 0. */
export function makeJunction(rw = 4, arm = 9): THREE.Group {
  const b = new Build(), R = rw / 2, E = R + arm, K = 0.08;
  b.box(2 * E, 0.3, 2 * E, 0, -0.151, 0, PAL.pavement);
  b.box(2 * E, 0.3, rw, 0, -0.154, 0, PAL.road).box(rw, 0.3, 2 * E, 0, -0.154, 0, PAL.road);
  // (the roads lie 0.004 under the pavement's top, as the kerb would have them; marks sit on the road)
  const y = -0.003;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // kerbs round each corner block, and joints in the pavement
    b.box(arm, 0.008, K, sx * (R + arm / 2), 0.004, sz * (R + K / 2), PAL.kerb).box(K, 0.008, arm, sx * (R + K / 2), 0.004, sz * (R + arm / 2), PAL.kerb);
    for (let i = 1; i < arm; i++) b.box(0.025, LINE, arm - 0.2, sx * (R + i), LINE / 2, sz * (R + arm / 2), PAL.pavementLine).box(arm - 0.2, LINE, 0.025, sx * (R + arm / 2), LINE / 2 + 0.0005, sz * (R + i), PAL.pavementLine);
  }
  for (let a = 0; a < 4; a++) {
    const h = (a * Math.PI) / 2, c = Math.round(Math.cos(h)), s = Math.round(Math.sin(h));
    const P = (lx: number, lz: number, ox: number, oz: number, col: number) => b.box(c ? lx : lz, LINE, c ? lz : lx, ox * c - oz * s, y + LINE / 2, ox * s + oz * c, col);
    // a crossing of broad stripes, a stop line behind it on the side traffic arrives, a double centre line, lane dashes
    for (let i = 0; i < 8; i++) P(1.0, 0.26, R + 0.8, -R + 0.25 + i * (rw - 0.5) / 7, PAL.paint);
    // (traffic keeps to the right: the lanes that arrive at the junction are on the -z side of each arm as it is built here)
    P(0.14, R - 0.1, R + 1.6, -R / 2, PAL.paint);
    for (const o of [-0.05, 0.05]) P(arm - 1.9, 0.035, R + 1.9 + (arm - 1.9) / 2, o, PAL.paintYellow);
    for (let x = R + 2.2; x < E - 0.5; x += 1.3) for (const o of [-R / 2, R / 2]) P(0.6, 0.05, x, o, PAL.paint);
    arrow(b, (R + 3.1) * c + (R * 0.26) * s, (R + 3.1) * s - (R * 0.26) * c, h + Math.PI, 0);
    arrow(b, (R + 3.1) * c + (R * 0.7) * s, (R + 3.1) * s - (R * 0.7) * c, h + Math.PI, 1);
  }
  // parking bays along one arm, a yellow no-parking kerb on another, red at the hydrant
  for (let i = 0; i < 5; i++) b.box(0.05, LINE, 0.55, R + 4.2 + i * 1.0, y + LINE / 2, -R + 0.28, PAL.paint);
  b.box(4.05, LINE, 0.05, R + 6.2, y + LINE / 2, -R + 0.55, PAL.paint);
  b.box(arm - 1.6, 0.009, K + 0.004, -(R + 1.6 + (arm - 1.6) / 2), 0.0045, R + K / 2, PAL.kerbYellow).box(1.2, 0.009, K + 0.004, R + 2.4, 0.0045, R + K / 2, 0xc0392b);
  return G(b.mesh(undefined, false));
}

/** A flight of stairs one level (1 block) high and 2 long, with a rail on one side. */
export function makeStairs(): THREE.Group {
  const b = new Build(), n = 8;
  for (let i = 0; i < n; i++) b.box(2 / n, (i + 1) / n, 1.0, -1 + (i + 0.5) * (2 / n), (i + 1) / (2 * n), 0, i % 2 ? 0x7a7f87 : 0x858a92);
  b.box(2.0, 1.0, 2.0, 2, 0.5, 0, 0xa9acb0);
  for (const x of [-1, 0, 1]) b.box(0.04, 0.5, 0.04, x, (x + 1) / 2 + 0.25, 0.48, 0x8d99a6);
  b.box(2.3, 0.04, 0.04, 0, 1.0, 0.48, 0x8d99a6, { rz: Math.atan2(1, 2) });
  return G(b.mesh());
}
/** A straight ramp one level high and 3 long, its edges painted yellow, up to a deck. */
export function makeRamp(): THREE.Group {
  const b = new Build(), a = Math.atan2(1, 3), L = Math.hypot(3, 1);
  b.box(L, 0.1, 1.6, 0, 0.45, 0, 0x55585e, { rz: a }).box(L, 0.012, 0.08, -0.012, 0.51, 0.74, PAL.paintYellow, { rz: a }).box(L, 0.012, 0.08, -0.012, 0.51, -0.74, PAL.paintYellow, { rz: a });
  b.box(2.4, 1.0, 2.4, 2.7, 0.5, 0, 0xa9acb0).box(0.3, 0.5, 1.6, 0.9, 0.25, 0, 0x4a4c52).box(0.3, 0.2, 1.6, -0.3, 0.1, 0, 0x4a4c52);
  return G(b.mesh());
}
/** A smooth hump of ground: what slope cells make. `hip` gives a four-sided roof instead. */
export function makeMound(hip = false): THREE.Mesh {
  const n = 12, size = hip ? 3 : 5, pos: number[] = [], idx: number[] = [], col: number[] = [], c = new THREE.Color(hip ? 0xa9573f : PAL.grass);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1;
    const y = hip ? 1.0 * (1 - Math.max(Math.abs(u), Math.abs(v))) : 1.1 * Math.max(0, Math.cos(Math.min(1, Math.hypot(u, v)) * Math.PI / 2)) ** 2;
    pos.push((u * size) / 2, y, (v * size) / 2); const k = hip ? 1 : 0.9 + 0.2 * ((i * 7 + j * 13) % 5) / 5; col.push(c.r * k, c.g * k, c.b * k);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  let g: THREE.BufferGeometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  if (hip) g = g.toNonIndexed();
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; m.receiveShadow = true;
  return m;
}
/** A quarter bend of road, its centre line and lane dashes following it. */
export function makeBend(r = 5, rw = 3.4): THREE.Group {
  const b = new Build(), n = 14;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI / 2, seg = (r + rw / 2) * (Math.PI / 2 / n) + 0.02, x = Math.cos(a) * r, z = Math.sin(a) * r;
    b.box(seg, 0.02, rw, x, 0.01, z, PAL.road, { ry: -(a + Math.PI / 2) });
    b.box(seg * 0.9, LINE, 0.04, x, 0.02 + LINE / 2, z, PAL.paintYellow, { ry: -(a + Math.PI / 2) });
    for (const o of [-1, 1]) { const rr = r + o * (rw / 2 - 0.04); b.box(rr * (Math.PI / 2 / n) + 0.01, 0.03, 0.08, Math.cos(a) * rr, 0.015, Math.sin(a) * rr, PAL.kerb, { ry: -(a + Math.PI / 2) }); }
    if (i % 2) for (const o of [-1, 1]) { const rr = r + o * rw / 4; b.box(0.45, LINE, 0.05, Math.cos(a) * rr, 0.02 + LINE / 2, Math.sin(a) * rr, PAL.paint, { ry: -(a + Math.PI / 2) }); }
  }
  return G(b.mesh(undefined, false));
}
/** A road carried over another on a deck with rails. */
export function makeBridge(): THREE.Group {
  const b = new Build();
  b.box(8, 0.02, 3.4, 0, 0.01, 0, PAL.road);                                   // the road underneath
  b.box(3.4, 0.24, 9, 0, 1.38, 0, 0x6b6e73).box(3.0, 0.012, 9, 0, 1.506, 0, PAL.road).box(0.04, LINE, 9, 0, 1.512 + LINE / 2, 0, PAL.paintYellow);
  for (const s of [-1, 1]) { b.box(0.12, 0.34, 9, s * 1.64, 1.67, 0, 0x8f9296); for (const z of [-2.6, 2.6]) b.box(0.4, 1.26, 0.5, s * 1.45, 0.63, z, 0x7d8085); }
  for (const s of [-1, 1]) b.box(3.4, 0.1, 3.2, 0, 0.9, s * 6, 0x6b6e73, { rx: -s * Math.atan2(1.4, 3) }).box(3.0, 0.012, 3.2, 0, 0.958, s * 6, PAL.road, { rx: -s * Math.atan2(1.4, 3) });
  return G(b.mesh());
}

// ---------------------------------------------------------------- plants
export function makeConifer(): THREE.Group {
  const b = new Build();
  b.prism(6, 0.16, 0.5, 0, 0.25, 0, 0x5b3d22).prism(6, 1.0, 0.75, 0, 0.8, 0, 0x2f6b2a, { tx: 0.25, tz: 0.25 }).prism(6, 0.8, 0.7, 0, 1.3, 0, 0x357a30, { tx: 0.2, tz: 0.2 }).prism(6, 0.55, 0.6, 0, 1.78, 0, 0x3d8836, { tx: 0.05, tz: 0.05 });
  return G(b.mesh());
}
export function makeShrub(size: number): THREE.Group {
  const b = new Build(), k = [0.5, 0.75, 1.05][size];
  b.lump(0.6 * k, 0.5 * k, 0, 0.22 * k, 0, 0x3f7a35).lump(0.42 * k, 0.36 * k, 0.2 * k, 0.17 * k, 0.12 * k, 0x4f8a3c).lump(0.4 * k, 0.34 * k, -0.2 * k, 0.16 * k, -0.1 * k, 0x356b2e);
  return G(b.mesh());
}
export function makeFlowerBed(): THREE.Group {
  const b = new Build(), r = rng(5);
  b.box(1.97, 0.1, 0.6, 0, 0.05, 0, 0x8f9296).box(1.9, 0.04, 0.5, 0, 0.11, 0, 0x4a3524);
  for (let i = 0; i < 9; i++) { const x = -0.8 + i * 0.2, z = (r() - 0.5) * 0.28; plant(b, x, 0.13, z, 0.14, (['marigold', 'geranium', 'daisy'] as const)[i % 3], i, false); }
  return G(b.mesh());
}

// ---------------------------------------------------------------- water's edge
/** A strip of beach running into the sea: sand, a wet band, broken foam, deeper water further out. `w` wide, the sea to +z. */
export function makeBeach(w = 20): THREE.Group {
  const b = new Build(), r = rng(11);
  // (the water lies only a hair under the sand: seen from above, the step would not show, and it must stay above the ground round it)
  b.box(w, 0.3, 6, 0, -0.15, -3, PAL.sand).box(w, 0.3, 1.2, 0, -0.154, 0.6, 0xb5a374).box(w, 0.3, 3, 0, -0.158, 2.7, PAL.waterShallow).box(w, 0.3, 6, 0, -0.162, 7.2, PAL.water);
  for (let x = -w / 2 + 0.4; x < w / 2 - 0.6; x += 0.5 + r() * 0.9) b.box(0.3 + r() * 0.7, LINE, 0.07, x, -0.004 + LINE / 2, 1.05 + r() * 0.14, PAL.foam);
  for (let i = 0; i < 12; i++) b.box(0.5 + r() * 0.8, LINE, 0.04, (r() - 0.5) * (w - 2), -0.008 + LINE / 2, 2 + r() * 2, 0x5a9cc0);
  return G(b.mesh(undefined, false));
}
/** A wooden pier on posts out over the water, with a rail and a lamp at its end. It runs along +z, its deck at 0.3. */
export function makePier(len = 7): THREE.Group {
  const b = new Build();
  b.box(1.6, 0.08, len, 0, 0.3, len / 2, 0x8a6b45);
  for (let z = 0.1; z < len; z += 0.22) b.box(1.6, LINE, 0.02, 0, 0.34 + LINE / 2, z, 0x6f5536);
  for (let z = 0.5; z < len; z += 1.5) for (const s of [-1, 1]) b.prism(6, 0.16, 1.0, s * 0.7, -0.14, z, 0x5a3b24);
  for (const s of [-1, 1]) { b.box(0.04, 0.04, len, s * 0.76, 0.82, len / 2, 0x6f5536); for (let z = 0.2; z <= len; z += 1.36) b.box(0.05, 0.5, 0.05, s * 0.76, 0.59, z, 0x6f5536); }
  b.prism(6, 0.07, 1.3, 0, 0.99, len - 0.2, PAL.iron).box(0.16, 0.12, 0.16, 0, 1.7, len - 0.2, 0xfff2c0);
  return G(b.mesh());
}
/** A swimming pool in a white rim with a ladder, sunk into a paved patio. */
export function makePool(): THREE.Group {
  const b = new Build();
  b.box(5, 0.3, 3.6, 0, -0.15, 0, 0xb5ab98).box(3.6, 0.02, 2.2, 0, 0.01, 0, 0xf2efe6).box(3.2, 0.024, 1.8, 0, 0.012, 0, 0x3f8fb5).box(0.9, 0.028, 0.05, -0.5, 0.014, -0.3, 0x8fc6e0).box(0.7, 0.028, 0.05, 0.6, 0.014, 0.4, 0x8fc6e0);
  for (const z of [-0.14, 0.14]) b.box(0.03, 0.4, 0.03, 1.6, 0.2, z, 0x8d99a6).box(0.24, 0.03, 0.03, 1.7, 0.39, z, 0x8d99a6);
  return G(b.mesh());
}
/** A stone bank with a rail along a canal. */
export function makeCanal(len = 8): THREE.Group {
  const b = new Build();
  b.box(len, 0.3, 2, 0, -0.15, -1.6, PAL.pavement).box(len, 0.9, 0.5, 0, -0.45, -0.35, 0x9e958a).box(len, 0.06, 0.6, 0, 0.03, -0.35, 0xb0a79c).box(len, 0.3, 3, 0, -0.75, 1.4, PAL.water);
  for (let x = -len / 2 + 0.5; x < len / 2; x += 1) b.box(0.02, 0.9, 0.508, x, -0.45, -0.35, 0x8a8177);
  for (let x = -len / 2; x <= len / 2; x += 1) b.box(0.05, 0.5, 0.05, x, 0.31, -0.2, PAL.iron); b.box(len, 0.04, 0.04, 0, 0.55, -0.2, PAL.iron).box(len, 0.03, 0.03, 0, 0.3, -0.2, PAL.iron);
  for (let i = 0; i < 5; i++) b.box(0.8, LINE, 0.05, -len / 2 + 1 + i * 1.6, -0.6 + LINE / 2, 1 + (i % 3) * 0.6, PAL.waterShallow);
  return G(b.mesh());
}

/** A marina: a pier with fingers off it, mooring posts, and beside it a concrete slip running down into the water. Water is to +z; the quay's edge is at z = 0. */
export function makeMarina(): THREE.Group {
  const b = new Build(), g = makePier(9);
  for (const [z, s] of [[3, 1], [3, -1], [6.5, 1], [6.5, -1]] as [number, number][]) {
    b.box(3.2, 0.08, 0.9, s * 2.4, 0.3, z, 0x8a6b45); for (let x = 0.2; x < 3.2; x += 0.22) b.box(0.02, LINE, 0.9, s * (0.8 + x), 0.34 + LINE / 2, z, 0x6f5536);
    for (const x of [1.6, 3.9]) b.prism(6, 0.16, 1.3, s * x, 0.05, z + 0.5, 0x5a3b24).prism(6, 0.2, 0.05, s * x, 0.72, z + 0.5, 0xf2efe6);
  }
  // the slip: ribbed concrete going down under the water, with a rail post either side at the top
  b.box(3, 0.1, 5, 8, 0.0, 2.2, 0x9a9da1, { rx: 0.1 });
  for (let z = 0.3; z < 4.6; z += 0.4) b.box(3, 0.02, 0.06, 8, 0.07 - z * 0.1, z, 0x7d8085, { rx: 0.1 });
  for (const s of [-1, 1]) b.box(0.12, 0.5, 0.12, 8 + s * 1.6, 0.25, 0.1, PAL.kerbYellow);
  g.add(b.mesh());
  return g;
}
/** What is seen past the edge of the map: the sea going paler and hazier to a horizon, and a line of low hills. The map's own edge is at z = 0, the distance to -z. */
export function makeHorizon(w = 40): THREE.Group {
  const b = new Build(), tones = [PAL.water, 0x2b6c98, 0x3a7ba4, 0x4c8bb0, 0x6199ba];
  tones.forEach((c, i) => b.box(w, 0.02, 4 + i * 2, 0, 0.01 - i * 0.001, -(i * (i + 3)) - 2 - i, c));
  for (let i = 0; i < 7; i++) { const x = -w / 2 + 3 + i * (w - 6) / 6, hgt = 1.2 + ((i * 37) % 5) * 0.5; b.prism(6, 9 + (i % 3) * 3, hgt, x, hgt / 2, -42 - (i % 2) * 3, i % 2 ? 0x7f9fb3 : 0x6f8fa6, { tx: 0.35, tz: 0.5 }); }
  return G(b.mesh(undefined, false));
}
