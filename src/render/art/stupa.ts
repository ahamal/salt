// The stupa of a Kathmandu neighbourhood, on the plan the great ones have: two square terraces with their corners stepped in, stone
// steps up the middle of each side, a wall of prayer wheels round the foot, a low white dome with saffron arcs thrown over it, and
// on top the gilded box with the eyes, a square spire of thirteen steps and a parasol. The wheels turn.
//   Its middle is at the origin, y up, standing on y = 0. The solids under it are Kathmandu.stupa's (src/map/kathmandu.ts): both
//   are made from the sizes in STUPA (src/map/kathmandu.ts), so what is drawn and what stops you cannot part.
import * as THREE from 'three';
import { STUPA as S } from '../../map/kathmandu';
import { Build, SOLID } from './shapes';

export interface StupaArt { group: THREE.Group; update(time: number): void }

const WHITE = 0xf3ecdc, COPING = 0xd8cbb2, PAVING = 0xb7a88f, FOOT = 0x8d8374, STEP = 0xa99c87, NOSING = 0xcfc3ad, RED = 0x8e2f25, TIMBER = 0x4a2f1c, GOLD = 0xd9a62e, DARK = 0x2a1d18, BRASS = 0xc98a2b;

/** The dome's whitewash, with a double row of saffron arcs thrown over it and a gold band where it meets the crown. */
function domePicture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!, n = 12, w = 1024 / n;
  g.fillStyle = '#f6efdf'; g.fillRect(0, 0, 1024, 256);
  g.lineCap = 'round';
  for (const [top, dip, wide, col, off] of [[92, 78, 17, '#e3a32c', 0], [66, 62, 9, '#c9702a', 0.5]] as [number, number, number, string, number][]) {
    g.strokeStyle = col; g.lineWidth = wide;
    for (let i = -1; i <= n; i++) { const x = (i + off) * w; g.beginPath(); g.moveTo(x, top); g.bezierCurveTo(x + w * 0.12, top + dip * 1.3, x + w * 0.88, top + dip * 1.3, x + w, top); g.stroke(); }
  }
  g.fillStyle = '#d9a62e'; g.fillRect(0, 0, 1024, 34); g.fillStyle = '#8e2f25'; g.fillRect(0, 34, 1024, 7); g.fillRect(0, 240, 1024, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
/** One face of the crown: level brows, half-closed eyes, and the curl between them. */
function eyesPicture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8e2f25'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e0ae38'; g.fillRect(12, 12, 232, 232);
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const X = (x: number) => 128 + s * x;
    g.fillStyle = '#fbf6e8'; g.beginPath(); g.moveTo(X(18), 122); g.quadraticCurveTo(X(58), 104, X(104), 116); g.quadraticCurveTo(X(62), 160, X(18), 122); g.fill();
    g.save(); g.clip(); g.fillStyle = '#2458a6'; g.beginPath(); g.arc(X(58), 120, 19, 0, 7); g.fill(); g.fillStyle = '#10141f'; g.beginPath(); g.arc(X(58), 120, 9, 0, 7); g.fill(); g.restore();
    g.strokeStyle = '#1a1512'; g.lineWidth = 9; g.beginPath(); g.moveTo(X(16), 122); g.quadraticCurveTo(X(58), 101, X(106), 115); g.stroke();
    g.strokeStyle = '#8e2f25'; g.lineWidth = 12; g.beginPath(); g.moveTo(X(14), 88); g.quadraticCurveTo(X(56), 52, X(108), 84); g.stroke();
  }
  g.strokeStyle = '#8e2f25'; g.lineWidth = 9; g.beginPath(); g.moveTo(130, 142); g.bezierCurveTo(100, 168, 106, 212, 134, 208); g.bezierCurveTo(156, 204, 150, 178, 134, 184); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function makeStupa(): StupaArt {
  const group = new THREE.Group(), b = new Build();
  const { low, high, notch, stairs, run, drum, dome, crown } = S, quarter = Math.PI / 2;
  /** A square with stepped corners, `half` from its middle to its sides, from y0 up to y1. */
  const square = (half: number, y0: number, y1: number, c: number, out = 0) => {
    for (const [p, q] of [[0, 2], [2, 0], [1, 1]]) b.box((half - p * notch + out) * 2, y1 - y0, (half - q * notch + out) * 2, 0, (y0 + y1) / 2, 0, c);
  };
  /** A box placed `u` out from the middle towards side `a` (an angle), `v` along it. */
  const at = (a: number, sx: number, sy: number, sz: number, u: number, y: number, v: number, c: number, o: object = {}) => b.box(sx, sy, sz, u * Math.cos(a) - v * Math.sin(a), y, u * Math.sin(a) + v * Math.cos(a), c, { ry: -a, ...o });

  // ---- the two terraces: a stone foot, a white wall, a red line under a pale coping, and paving
  for (const [half, y] of [[low, 0], [high, 1]]) {
    square(half, y, y + 0.12, FOOT, 0.05); square(half, y + 0.12, y + 0.84, WHITE); square(half, y + 0.84, y + 0.9, RED, 0.03); square(half, y + 0.9, y + 1, COPING, 0.07); square(half, y + 0.95, y + 1.008, PAVING, -0.16);
  }

  // ---- the steps: each tread as high as the slope that carries you is at its middle, between two white cheeks, a lion at the foot of each
  const n = 10, deep = (run * 2) / n;
  for (let q = 0; q < 4; q++) {
    const a = q * quarter, end = low + run;
    for (let k = 0; k < n; k++) {
      const top = (k + 0.5) * (2 / n), out = end - k * deep;
      at(a, out - high + 0.1, 0.2, stairs * 2, (out + high - 0.1) / 2, top - 0.1, 0, STEP); at(a, 0.05, 0.012, stairs * 2, out - 0.025, top + 0.003, 0, NOSING);
    }
    for (const s of [-1, 1]) {
      at(a, run * 2, 2.12, 0.16, high + run, 1.06, s * (stairs + 0.08), WHITE, { drop: 2 });
      const u = end - 0.18, v = s * (stairs + 0.34);
      at(a, 0.4, 0.42, 0.36, u, 0.21, v, FOOT); at(a, 0.44, 0.06, 0.4, u, 0.45, v, COPING);
      // (sitting up, facing out)
      at(a, 0.26, 0.2, 0.22, u - 0.03, 0.58, v, STEP, { tx: 0.7 }); at(a, 0.14, 0.24, 0.2, u + 0.05, 0.68, v, STEP); at(a, 0.2, 0.18, 0.24, u + 0.05, 0.86, v, NOSING); at(a, 0.1, 0.09, 0.13, u + 0.18, 0.83, v, STEP); at(a, 0.07, 0.16, 0.18, u + 0.12, 0.56, v, STEP);
    }
    // ---- the prayer wheels, in a red recess either side of the steps, under a little shelf of a roof
    const from = stairs + 0.62, to = low - notch * 2 - 0.12, mid = (from + to) / 2, long = to - from;
    for (const s of [-1, 1]) {
      at(a, 0.06, 0.6, long, low + 0.01, 0.47, s * mid, RED); at(a, 0.06, 0.5, long - 0.12, low + 0.018, 0.47, s * mid, DARK);
      at(a, 0.3, 0.05, long + 0.1, low + 0.14, 0.8, s * mid, TIMBER, { drop: 0.03 }); at(a, 0.28, 0.05, long + 0.06, low + 0.13, 0.15, s * mid, FOOT);
    }
    // ---- a gilded shrine against the drum, at the head of the steps
    at(a, 0.3, 0.86, 0.8, drum + 0.03, 2.43, 0, RED); at(a, 0.3, 0.62, 0.5, drum + 0.05, 2.38, 0, DARK); at(a, 0.32, 0.12, 0.94, drum + 0.05, 2.9, 0, GOLD); at(a, 0.26, 0.26, 0.66, drum + 0.05, 3.08, 0, GOLD, { tz: 0.2 });
    at(a, 0.12, 0.2, 0.28, drum + 0.17, 2.2, 0, GOLD, { tz: 0.75 }); at(a, 0.1, 0.18, 0.15, drum + 0.17, 2.39, 0, GOLD); at(a, 0.1, 0.12, 0.1, drum + 0.17, 2.54, 0, GOLD);
  }

  // ---- the drum, with a small seated figure in a niche every few steps round it
  b.prism(32, drum * 2, 0.94, 0, 2.47, 0, WHITE).prism(32, drum * 2 + 0.12, 0.12, 0, 2.06, 0, FOOT).prism(32, drum * 2 + 0.1, 0.08, 0, 2.96, 0, COPING);
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) continue; // (a shrine stands there)
    const a = (i / 20) * Math.PI * 2;
    at(a, 0.08, 0.56, 0.36, drum, 2.47, 0, RED); at(a, 0.08, 0.44, 0.25, drum + 0.012, 2.46, 0, DARK); at(a, 0.07, 0.16, 0.19, drum + 0.035, 2.33, 0, GOLD, { tz: 0.7 }); at(a, 0.06, 0.15, 0.1, drum + 0.035, 2.48, 0, GOLD);
  }

  // ---- the dome
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = (i / 14) * quarter; pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(t) * dome.r), Math.sin(t) * dome.h)); }
  const cap = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshLambertMaterial({ map: domePicture() }));
  cap.position.y = 3; cap.castShadow = true; cap.name = 'dome'; group.add(cap); // (it casts a shadow and takes none: a curve that shades itself comes out in blotches)

  // ---- the crown: the box with the eyes, its cornice, thirteen square steps, the parasol and the point
  const c0 = 3 + dome.h - 0.45, c1 = c0 + crown.h, side = crown.half * 2;
  b.box(side, crown.h, side, 0, (c0 + c1) / 2, 0, GOLD).box(side + 0.16, 0.07, side + 0.16, 0, c1 + 0.035, 0, RED).box(side + 0.34, 0.09, side + 0.34, 0, c1 + 0.115, 0, GOLD);
  let y = c1 + 0.16; for (let i = 0; i < 13; i++) { const s = (crown.half - 0.08) * 2 * (1 - (i / 13) * 0.8), h = 0.155; b.box(s, h, s, 0, y + h / 2, 0, i % 2 ? 0xb98423 : GOLD, { tx: 0.95, tz: 0.95 }); y += h; }
  b.prism(12, 0.86, 0.1, 0, y + 0.12, 0, RED).prism(12, 0.94, 0.05, 0, y + 0.2, 0, GOLD, { tx: 0.9, tz: 0.9 }).prism(8, 0.2, 0.2, 0, y + 0.32, 0, GOLD).prism(8, 0.3, 0.12, 0, y + 0.48, 0, GOLD, { tx: 0.4, tz: 0.4 }).prism(8, 0.1, 0.42, 0, y + 0.72, 0, GOLD, { tx: 0.1, tz: 0.1 });
  const face = new THREE.MeshLambertMaterial({ map: eyesPicture() });
  for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(side - 0.06, crown.h - 0.5), face), a = q * quarter, r = crown.half + 0.012; m.position.set(Math.cos(a) * r, (c0 + 0.5 + c1) / 2 - 0.02, Math.sin(a) * r); m.rotation.y = quarter - a; m.name = 'eyes'; group.add(m); }

  const solid = b.mesh(); solid.receiveShadow = true; group.add(solid);

  // ---- the wheels themselves: brass drums with red bands, each turning at its own pace
  const w = new Build().prism(8, 0.21, 0.42, 0, 0, 0, BRASS).prism(8, 0.225, 0.05, 0, 0.13, 0, RED).prism(8, 0.225, 0.05, 0, -0.13, 0, RED).prism(6, 0.05, 0.58, 0, 0, 0, TIMBER);
  for (let k = 0; k < 4; k++) { const a = k * quarter + 0.39; w.box(0.012, 0.13, 0.05, Math.cos(a) * 0.099, 0, Math.sin(a) * 0.099, 0xf3dc8e, { ry: -a }); }
  const spots: [number, number][] = [], from = stairs + 0.62, to = low - notch * 2 - 0.12, per = Math.max(1, Math.floor((to - from - 0.06) / 0.42));
  for (let q = 0; q < 4; q++) for (const s of [-1, 1]) for (let k = 0; k < per; k++) { const a = q * quarter, u = low + 0.166, v = s * (from + ((k + 0.5) / per) * (to - from)); spots.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]); }
  const wheels = new THREE.InstancedMesh(w.geometry(), SOLID, spots.length), M = new THREE.Matrix4(); wheels.name = 'prayer wheels'; group.add(wheels);
  const update = (time: number) => { spots.forEach(([x, z], i) => { M.makeRotationY(-time * (0.7 + ((i * 7) % 5) * 0.16) + i * 1.3); M.setPosition(x, 0.475, z); wheels.setMatrixAt(i, M); }); wheels.instanceMatrix.needsUpdate = true; };
  update(0); wheels.computeBoundingSphere();
  return { group, update };
}
