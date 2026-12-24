// More of the street (docs/archive/ART_REMAINING.md section 6): the props that were missing, the
// things the world itself puts up (traffic lights, billboards, signs), the six kinds of edge,
// and what each breakable prop looks like once it has been broken. Sizes are the simulation's
// (src/sim/data/props.ts) where it has one.
import * as THREE from 'three';
import { plant } from './pots';
import { Build, SOLID } from './shapes';
import { settleAll } from './settle';
import { PAL } from './palette';

export interface Thing { name: string; group: string; make: () => THREE.Object3D; sym?: boolean; note?: string; expect?: { L?: number; W?: number; top?: number }; wide?: number; /** made of pieces that lie apart on purpose */ loose?: boolean }

/** Words on a flat board: a plane with the text drawn on it, facing +z. */
export function board(text: string, w: number, h: number, bg: string, fg: string, opt: { font?: string; lit?: boolean; border?: string } = {}): THREE.Mesh {
  const c = document.createElement('canvas'), k = 96; c.width = Math.max(32, Math.round(w * k)); c.height = Math.max(32, Math.round(h * k));
  const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = c.height * 0.1; g.strokeRect(0, 0, c.width, c.height); }
  const lines = text.split('\n'); let size = (c.height * 0.72) / lines.length;
  g.font = `${opt.font ?? '900 italic'} ${size}px Arial, Helvetica, sans-serif`;
  const widest = Math.max(...lines.map(l => g.measureText(l).width)); if (widest > c.width * 0.9) { size *= (c.width * 0.9) / widest; g.font = `${opt.font ?? '900 italic'} ${size}px Arial, Helvetica, sans-serif`; }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height * ((i + 0.5) / lines.length) + size * 0.04));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), opt.lit ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t }));
}
const G = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); settleAll(g); return g; };
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const IRON = PAL.iron, DK = 0x2b2f33, STEEL = 0x8d99a6;

// ---------------------------------------------------------------- props
const PLATES: [string, string, string, string, number, number][] = [
  ['Stop', 'STOP', '#c0392b', '#ffffff', 0.34, 0.34], ['No entry', '—', '#c0392b', '#ffffff', 0.34, 0.34], ['One way', 'ONE WAY →', '#16181b', '#ffffff', 0.5, 0.18],
  ['Parking', 'P', '#2471a3', '#ffffff', 0.3, 0.34], ['Street name', 'SALT ST', '#1e6b3a', '#ffffff', 0.56, 0.16],
];
/** A sign: a thin post with a plate that reads the same from both sides. */
export function makeSign(n: number): THREE.Group {
  const [, text, bg, fg, w, h] = PLATES[n % PLATES.length], b = new Build();
  b.prism(6, 0.08, 1.4, 0, 0.7, 0, STEEL).box(0.02, h + 0.03, w + 0.03, 0, 1.4 - h / 2 - 0.02, 0, 0xe8e8e8);
  const g = G(b.mesh());
  for (const s of [-1, 1]) g.add(at(board(text, w, h, bg, fg), s * 0.0115, 1.4 - h / 2 - 0.02, 0, s * Math.PI / 2));
  settleAll(g);
  return g;
}
export function makePlanter(): THREE.Group {
  const b = new Build();
  b.box(0.58, 0.34, 0.58, 0, 0.17, 0, 0x8f9296, { tx: 1.0, tz: 1.0 }).box(0.62, 0.05, 0.62, 0, 0.345, 0, 0xa3a6aa).box(0.5, 0.02, 0.5, 0, 0.375, 0, 0x4a3524);
  plant(b, 0, 0.385, 0, 0.15, 'shrub', 1); for (const [i, [x, z]] of [[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]].entries()) plant(b, x, 0.385, z, 0.11, i % 2 ? 'geranium' : 'daisy', i + 1);
  return G(b.mesh());
}
export function makeBarrel(): THREE.Group {
  const b = new Build();
  b.prism(8, 0.45, 0.7, 0, 0.35, 0, 0x55606a).prism(8, 0.475, 0.04, 0, 0.2, 0, 0x3f474f).prism(8, 0.475, 0.04, 0, 0.5, 0, 0x3f474f).prism(8, 0.4, 0.012, 0, 0.706, 0, 0x3f474f).box(0.07, 0.02, 0.07, 0.1, 0.716, 0, DK);
  return G(b.mesh());
}
export function makeDumpster(): THREE.Group {
  const b = new Build(), C = 0x2f6f4f, D = 0x245640;
  b.box(1.5, 0.52, 0.8, 0, 0.36, 0, C, { tx: 1.0, tz: 1.0 });
  for (const s of [-1, 1]) { b.box(0.72, 0.03, 0.82, s * 0.375, 0.71, 0, D, { rx: 0.2 }); b.box(0.06, 0.4, 0.84, s * 0.6, 0.38, 0, D); b.box(0.2, 0.06, 0.05, s * 0.5, 0.5, 0.425, DK); }
  b.box(1.52, 0.06, 0.82, 0, 0.6, 0, D).box(1.3, 0.04, 0.03, 0, 0.3, 0.415, D);
  for (const x of [-0.6, 0.6]) for (const z of [-0.3, 0.3]) b.prism(6, 0.1, 0.06, x, 0.05, z, 0x111111, { rx: Math.PI / 2 });
  return G(b.mesh());
}
/** A traffic light: a post at the corner, an arm over the road, a head of three lamps. `lamps` are returned red, amber, green so that they can be lit. */
export function makeTrafficLight(): { group: THREE.Group; lamps: THREE.Mesh[] } {
  const b = new Build();
  b.prism(6, 0.24, 0.14, 0, 0.07, 0, IRON).prism(6, 0.11, 2.5, 0, 1.39, 0, IRON).box(0.07, 0.07, 1.56, 0, 2.55, 0.78, IRON).box(0.2, 0.56, 0.2, 0, 2.3, 1.6, 0x1a1c1f).box(0.24, 0.03, 0.26, 0, 2.6, 1.6, 0x1a1c1f);
  b.box(0.16, 0.3, 0.16, 0, 1.6, 0.14, 0x1a1c1f);   // the small head for people on foot
  const g = G(b.mesh()), lamps: THREE.Mesh[] = [];
  [0xff3b30, 0xffc233, 0x2bff5e].forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0.105, 2.47 - i * 0.17, 1.6); m.userData.on = c; g.add(m); lamps.push(m); });
  return { group: g, lamps };
}
export function makeBillboard(text = 'SALT COLA', bg = '#ff6a2b', fg = '#0b1320'): THREE.Group {
  const b = new Build();
  for (const z of [-1.1, 1.1]) b.box(0.12, 2.2, 0.12, 0, 1.1, z, IRON).box(0.5, 0.06, 0.06, 0.12, 1.5, z, IRON, { rz: 0.9 });
  b.box(0.1, 1.3, 3.0, 0, 2.6, 0, 0x22252b).box(0.5, 0.04, 3.0, 0.3, 1.93, 0, IRON);
  for (const z of [-1, 0, 1]) b.box(0.1, 0.05, 0.14, 0.5, 1.98, z, 0x111111);   // the lamps that light it from below
  return G(b.mesh(), at(board(text, 2.86, 1.16, bg, fg), 0.052, 2.6, 0, Math.PI / 2));
}
/** The name over the door of a named place: the word on a band in the place's colour. */
export function makePlaceSign(text: string, bg: string, fg = '#ffffff', w = 2.4): THREE.Group {
  const b = new Build(); b.box(0.08, 0.44, w + 0.08, 0, 0.22, 0, 0x22252b);
  return G(b.mesh(), at(board(text, w, 0.36, bg, fg), 0.042, 0.22, 0, Math.PI / 2));
}
export function makeBusStop(): THREE.Group {
  const b = new Build();
  b.prism(6, 0.07, 1.7, 0, 0.85, -1.0, STEEL).prism(8, 0.34, 0.03, 0, 1.6, -1.0, 0x2471a3, { rz: Math.PI / 2 });
  for (const z of [-0.7, 0.7]) b.box(0.06, 1.4, 0.06, -0.3, 0.7, z, IRON);
  b.box(0.7, 0.05, 1.7, 0, 1.42, 0, 0x2b3a4a, { rz: -0.08 }).box(0.03, 1.2, 1.4, -0.31, 0.7, 0, 0x7d99ad).box(0.34, 0.04, 1.2, -0.125, 0.26, 0, 0x7a5a36);
  for (const z of [-0.5, 0.5]) b.box(0.3, 0.24, 0.04, -0.125, 0.12, z, IRON);
  return G(b.mesh(), at(board('BUS', 0.26, 0.2, '#2471a3', '#ffffff'), 0.018, 1.6, -1.0, Math.PI / 2));
}
export function makeMeter(): THREE.Group { const b = new Build(); b.prism(6, 0.06, 0.8, 0, 0.4, 0, STEEL).box(0.12, 0.2, 0.14, 0, 0.9, 0, 0x3a3f45).box(0.02, 0.08, 0.1, 0.062, 0.93, 0, 0x9fd3e6).prism(6, 0.14, 0.05, 0, 1.01, 0, 0x3a3f45, { tx: 0.5, tz: 0.5 }); return G(b.mesh()); }
export function makePostBox(): THREE.Group { const b = new Build(); b.box(0.34, 0.66, 0.34, 0, 0.39, 0, 0x2471a3).box(0.36, 0.1, 0.36, 0, 0.77, 0, 0x1d5c85, { tx: 0.7, tz: 0.9 }).box(0.02, 0.04, 0.22, 0.172, 0.6, 0, 0x0b1320); for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) b.box(0.05, 0.06, 0.05, x, 0.03, z, DK); return G(b.mesh()); }
export function makePhoneBox(): THREE.Group {
  const b = new Build(), C = 0x9fb4c0;
  b.box(0.5, 0.06, 0.5, 0, 0.03, 0, DK).box(0.54, 0.1, 0.54, 0, 1.35, 0, 0x2471a3).box(0.03, 1.24, 0.46, -0.235, 0.68, 0, C);
  for (const z of [-1, 1]) b.box(0.46, 1.24, 0.03, 0, 0.68, z * 0.235, C);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.05, 1.28, 0.05, x * 0.235, 0.68, z * 0.235, 0x2471a3);
  b.box(0.1, 0.26, 0.2, -0.16, 0.85, 0, DK);
  return G(b.mesh(), at(board('PHONE', 0.44, 0.08, '#2471a3', '#ffffff'), 0.272, 1.35, 0, Math.PI / 2));
}
export function makeNewsBox(): THREE.Group { const b = new Build(); b.box(0.3, 0.5, 0.34, 0, 0.37, 0, 0xc0392b).box(0.02, 0.26, 0.26, 0.152, 0.46, 0, 0x9fd3e6).box(0.1, 0.12, 0.1, 0, 0.06, 0, DK).box(0.32, 0.04, 0.36, 0, 0.64, 0, 0x8f2a20); return G(b.mesh()); }
/** A sun lounger lying along x, its back raised at the -x end. */
export function makeLounger(c = 0xf2efe6): THREE.Group { const b = new Build(); b.box(0.5, 0.06, 0.4, 0.14, 0.16, 0, c).box(0.42, 0.06, 0.4, -0.3, 0.27, 0, c, { rz: -0.6 }); for (const x of [-0.3, 0.3]) b.box(0.04, 0.14, 0.36, x, 0.07, 0, DK); return G(b.mesh()); }
/** A lifeguard's tower: a hut on four legs with a ramp down one side and a flag. About 1.5 square and 2.1 to the roof; its door faces +z. */
export function makeLifeguardTower(): THREE.Group {
  const b = new Build(), W = 0x8a6b45;
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) b.box(0.1, 1.1, 0.1, sx, 0.55, sz, W, { tone: 0.8 });
  b.box(1.4, 0.08, 1.4, 0, 1.14, 0, W).box(1.1, 0.8, 0.9, 0, 1.58, -0.2, 0xf2efe6).box(1.3, 0.08, 1.2, 0, 2.03, -0.15, 0xc0392b, { rx: 0.1 }).box(0.6, 0.4, 0.02, 0, 1.6, 0.26, PAL.glass);
  b.box(0.03, 0.9, 0.03, -0.6, 2.4, -0.55, STEEL).box(0.4, 0.26, 0.02, -0.38, 2.7, -0.55, 0xc0392b);
  return G(b.mesh());
}
/** A cover in the road: round for a manhole, a slotted square for a drain at the kerb. */
export function makeCover(drain: boolean): THREE.Group {
  const b = new Build();
  if (drain) { b.box(0.44, 0.012, 0.3, 0, 0.006, 0, PAL.cover); for (let i = -2; i <= 2; i++) b.box(0.03, 0.014, 0.24, i * 0.08, 0.008, 0, 0x111214); }
  else { b.prism(8, 0.5, 0.012, 0, 0.006, 0, PAL.cover).prism(8, 0.4, 0.014, 0, 0.008, 0, 0x34373c).box(0.3, 0.016, 0.03, 0, 0.009, 0, PAL.cover).box(0.03, 0.016, 0.3, 0, 0.009, 0, PAL.cover); }
  return G(b.mesh(undefined, false));
}

// ---------------------------------------------------------------- edges (each one block long, along x)
export type EdgeKind = 'rail' | 'fence' | 'mesh' | 'iron' | 'wall' | 'hedge' | 'ladder' | 'door' | 'doorOpen' | 'railing' | 'posts' | 'low';
/**
 * A row of the lab's bollards (art/props.ts: yellow, a black head), two to a block, as one light mesh: the game stands
 * a great many of them along every line a car may not cross, so each is six sides and a cap and nothing else.
 */
function bollards(len: number): THREE.Mesh {
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), n = Math.max(1, Math.round(len * 2)), K = 0.6; // (slim and knee high: a row of them reads as a gap that is closed, not a fence)
  const ring = (x: number, r: number, y: number) => Array.from({ length: 6 }, (_, k) => [x + Math.cos((k * Math.PI) / 3) * r, y, Math.sin((k * Math.PI) / 3) * r]);
  const tri = (a: number[], b2: number[], d: number[], hex: number) => { c.setHex(hex); for (const q of [a, b2, d]) { pos.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); } };
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + ((i + 0.5) * len) / n, r0 = ring(x, 0.11 * K, 0), r1 = ring(x, 0.098 * K, 0.46 * 0.75), r2 = ring(x, 0.108 * K, 0.46 * 0.75), r3 = ring(x, 0.1 * K, 0.62 * 0.75);
    for (let k = 0; k < 6; k++) {
      const j = (k + 1) % 6;
      tri(r0[k], r1[k], r1[j], 0x4a4e54); tri(r0[k], r1[j], r0[j], 0x4a4e54);
      tri(r2[k], r3[k], r3[j], 0x8d939a); tri(r2[k], r3[j], r2[j], 0x8d939a);
    }
    for (let k = 1; k < 5; k++) tri(r3[0], r3[k + 1], r3[k], 0x8d939a);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, SOLID); m.castShadow = true; m.userData.tris = pos.length / 9;
  return m;
}
export function makeEdge(kind: EdgeKind, len = 1): THREE.Group {
  const b = new Build(), n = Math.max(1, Math.round(len));
  switch (kind) {
    case 'rail': for (let i = 0; i <= n; i++) b.box(0.05, 0.5, 0.05, -len / 2 + (i * len) / n, 0.25, 0, STEEL); b.box(len, 0.04, 0.04, 0, 0.48, 0, STEEL).box(len, 0.03, 0.03, 0, 0.26, 0, STEEL); break;
    case 'fence': for (let x = -len / 2 + 0.07; x < len / 2; x += 0.14) b.box(0.125, 1.0 - (Math.round(x * 7) % 2 ? 0.03 : 0), 0.03, x, 0.5, 0, 0x8a6b45, { tone: 0.94 + (Math.abs(Math.round(x * 13)) % 3) * 0.04 }); for (const y of [0.25, 0.8]) b.box(len, 0.06, 0.03, 0, y, -0.03, 0x6f5536); break;
    case 'mesh': for (let i = 0; i <= n; i++) b.box(0.05, 1.0, 0.05, -len / 2 + (i * len) / n, 0.5, 0, STEEL); b.box(len, 0.03, 0.03, 0, 0.985, 0, STEEL).box(len, 0.03, 0.03, 0, 0.04, 0, STEEL); for (let i = 0; i < len * 8; i++) b.box(0.012, 1.3, 0.012, -len / 2 + (i + 0.5) / 8, 0.5, 0, 0x9aa3ab, { rz: i % 2 ? 0.75 : -0.75 }); break;
    case 'iron': for (let x = -len / 2 + 0.0625; x < len / 2; x += 0.125) b.box(0.025, 0.96, 0.025, x, 0.48, 0, DK).box(0.045, 0.07, 0.045, x, 0.985, 0, DK, { tx: 0.1, tz: 0.1 }); for (const y of [0.12, 0.86]) b.box(len, 0.035, 0.035, 0, y, 0, DK); break;
    case 'wall': b.box(len, 0.94, 0.2, 0, 0.47, 0, 0xa8553f).box(len, 0.06, 0.26, 0, 0.965, 0, 0x9e958a); for (let y = 0.12; y < 0.9; y += 0.12) b.box(len + 0.004, 0.012, 0.204, 0, y, 0, 0x8a4533); break;
    case 'hedge': b.box(len, 0.9, 0.34, 0, 0.45, 0, 0x356b2e, { tx: 1, tz: 0.82 }); for (let x = -len / 2 + 0.2; x < len / 2; x += 0.3) b.lump(0.3, 0.2, x, 0.9, (Math.round(x * 9) % 2) * 0.05, 0x3f7a35); break;
    case 'ladder': for (const z of [-0.16, 0.16]) b.box(0.04, 1.3, 0.04, 0, 0.65, z, STEEL); for (let y = 0.12; y < 1.0; y += 0.16) b.box(0.03, 0.03, 0.32, 0, y, 0, STEEL); for (const z of [-0.16, 0.16]) b.box(0.3, 0.04, 0.04, -0.13, 1.28, z, STEEL); for (const y of [0.3, 0.9]) b.box(0.1, 0.03, 0.03, -0.05, y, 0.16, STEEL).box(0.1, 0.03, 0.03, -0.05, y, -0.16, STEEL); break;
    // an iron railing, the height of the rail (it is vaulted the same): a post at each end, a hand rail, a foot rail and bars between
    case 'railing': for (const sg of [-1, 1]) b.box(0.06, 0.5, 0.06, sg * (len / 2 - 0.03), 0.25, 0, DK); b.box(len - 0.12, 0.045, 0.045, 0, 0.47, 0, DK).box(len - 0.12, 0.03, 0.03, 0, 0.1, 0, DK); for (let x = -len / 2 + 1 / 6 + 1 / 6; x < len / 2 - 0.2; x += 1 / 3) b.box(0.024, 0.34, 0.024, x, 0.285, 0, DK); break;
    // a row of bollards on the line between two cells: people and shots pass between, cars do not
    case 'posts': return G(bollards(len));
    // a low wall, waist high (0.6): brick in courses under a stone coping; it is vaulted, and it stops a shot
    case 'low': b.box(len, 0.54, 0.18, 0, 0.27, 0, 0xa8553f).box(len, 0.06, 0.24, 0, 0.57, 0, 0x9e958a); for (let y = 0.11; y < 0.5; y += 0.11) b.box(len + 0.004, 0.012, 0.184, 0, y, 0, 0x8a4533); break;
    case 'door': case 'doorOpen': {
      b.box(0.08, 1.0, 0.08, -0.34, 0.5, 0, 0x5b4630).box(0.08, 1.0, 0.08, 0.34, 0.5, 0, 0x5b4630).box(0.76, 0.08, 0.08, 0, 0.96, 0, 0x5b4630);
      const open = kind === 'doorOpen', leaf = new Build().box(0.6, 0.9, 0.04, 0.3, 0.46, 0, 0x7a4a2b).box(0.5, 0.3, 0.045, 0.3, 0.66, 0, 0x8a5733).box(0.05, 0.05, 0.08, 0.52, 0.45, 0, PAL.brass).mesh();
      leaf.position.set(-0.3, 0, 0); leaf.rotation.y = open ? 1.35 : 0;
      return G(b.mesh(), leaf);
    }
  }
  return G(b.mesh());
}

// ---------------------------------------------------------------- broken
export type BrokenKind = 'lamp' | 'sign' | 'bin' | 'bench' | 'hydrant' | 'crate' | 'fuel';
export function makeBroken(kind: BrokenKind): THREE.Group {
  const b = new Build();
  switch (kind) {
    case 'lamp': // snapped off above the foot; the post lies along the way it was hit
      b.prism(6, 0.2, 0.12, 0, 0.06, 0, IRON).prism(6, 0.1, 0.24, 0, 0.22, 0, IRON, { tx: 0.8, tz: 0.6, dx: 0.03 });
      b.prism(6, 0.08, 1.85, 1.15, 0.05, 0.1, IRON, { rz: -Math.PI / 2 + 0.0, ry: 0.1 }).box(0.28, 0.06, 0.15, 2.2, 0.04, 0.2, DK).box(0.32, 0.05, 0.05, 2.05, 0.06, 0.12, IRON);
      break;
    case 'sign': b.prism(6, 0.08, 0.14, 0, 0.07, 0, STEEL).prism(6, 0.08, 1.2, 0.62, 0.05, 0, STEEL, { rz: -Math.PI / 2 }).box(0.34, 0.02, 0.34, 1.1, 0.07, 0, 0xc0392b).box(0.3, 0.022, 0.07, 1.1, 0.072, 0, 0xffffff); break;
    case 'bin': // tipped on its side, the lid off, litter round it
      b.prism(8, 0.33, 0.46, 0.1, 0.17, 0, 0x2e5a3a, { rz: -Math.PI / 2 }).prism(8, 0.4, 0.04, -0.4, 0.02, 0.3, 0x1d3a26);
      [[0.5, 0.2, 0xf5f1e6], [0.62, -0.12, 0xd9a514], [0.44, -0.3, 0x9fd3e6], [0.75, 0.08, 0xc0392b], [0.56, 0.36, 0xf5f1e6]].forEach(([x, z, c], i) => b.box(0.09, 0.03, 0.07, x, 0.015, z, c, { ry: i * 1.3 }));
      break;
    case 'bench': // two halves, the slats loose, all flat on the ground
      b.box(0.42, 0.04, 0.14, -0.3, 0.03, 0.05, 0x7a5a36, { ry: 0.2 }).box(0.42, 0.04, 0.14, 0.3, 0.05, -0.02, 0x7a5a36, { ry: -0.3 }).box(0.5, 0.03, 0.1, 0.1, 0.015, -0.34, 0x6a4c2c, { ry: 0.5 }).box(0.44, 0.04, 0.14, -0.05, 0.02, 0.36, 0x7a5a36, { ry: 0.9 });
      for (const x of [-0.46, 0.46]) b.box(0.22, 0.05, 0.05, x, 0.025, 0.1, DK, { ry: x * 2 }).box(0.3, 0.04, 0.05, x * 1.2, 0.02, -0.16, DK, { ry: 1.1 - x });
      break;
    case 'hydrant': b.prism(8, 0.26, 0.05, 0, 0.025, 0, 0x8f2a20).prism(8, 0.18, 0.06, 0, 0.08, 0, 0xc0392b).prism(8, 0.18, 0.3, 0.5, 0.09, 0.2, 0xc0392b, { rz: -Math.PI / 2, ry: 0.5 }).prism(8, 0.21, 0.09, 0.7, 0.1, 0.3, 0xc0392b, { rz: -Math.PI / 2, ry: 0.5, tx: 0.4, tz: 0.4 }); break;
    case 'crate': [[0, 0, 0], [0.3, 0.18, 0.7], [-0.28, 0.1, 2.1], [0.1, -0.34, 1.2], [-0.2, -0.26, 2.9], [0.36, -0.14, 0.3]].forEach(([x, z, r], i) => b.box(0.56, 0.035, 0.11, x, 0.02 + i * 0.012, z, i % 2 ? 0x9b7a4c : 0x7a5a36, { ry: r })); break;
    case 'fuel': b.prism(8, 0.45, 0.3, 0, 0.15, 0, PAL.burnt, { tx: 1.2, tz: 0.9 }).prism(8, 0.36, 0.1, 0.05, 0.33, 0.02, PAL.burntTop, { tx: 0.6, tz: 1.3 }).box(0.3, 0.02, 0.18, 0.5, 0.01, 0.3, PAL.burnt, { ry: 0.6 }); break;
  }
  return G(b.mesh());
}

/** Every item of this file, for the lab to lay out and for the check sheet. */
export const STREET: Thing[] = [
  ...PLATES.map((p, i): Thing => ({ name: 'Sign: ' + p[0].toLowerCase(), group: 'Prop', make: () => makeSign(i), sym: true, expect: { top: 1.4 } })),
  { name: 'Planter', group: 'Prop', make: makePlanter, expect: { L: 0.58, W: 0.58 } },
  { name: 'Barrel', group: 'Prop', make: makeBarrel, sym: false, expect: { top: 0.7 }, note: 'a bung to one side of the lid' },
  { name: 'Dumpster', group: 'Prop', make: makeDumpster, expect: { L: 1.5, W: 0.8, top: 0.8 }, note: 'lifting bar and handles on the front' },
  { name: 'Traffic light', group: 'Prop', make: () => makeTrafficLight().group, note: 'the arm reaches over the road to one side', wide: 2 },
  { name: 'Billboard', group: 'Prop', make: () => makeBillboard(), note: 'it faces one way', wide: 3.4 },
  { name: 'Place sign', group: 'Prop', make: () => makePlaceSign('POLICE', '#1f4fd8'), note: 'it faces one way', wide: 2.8 },
  { name: 'Bus stop', group: 'Prop', make: makeBusStop, note: 'the post stands at one end', wide: 2.4 },
  { name: 'Parking meter', group: 'Prop', make: makeMeter, note: 'its window faces the kerb' },
  { name: 'Post box', group: 'Prop', make: makePostBox, note: 'the slot is on the front' },
  { name: 'Phone box', group: 'Prop', make: makePhoneBox, note: 'open on the front' },
  { name: 'Newspaper box', group: 'Prop', make: makeNewsBox, note: 'its window is on the front' },
  { name: 'Manhole cover', group: 'Prop', make: () => makeCover(false), sym: true },
  { name: 'Drain', group: 'Prop', make: () => makeCover(true), sym: true },
  { name: 'Rail (can be jumped)', group: 'Edge', make: () => makeEdge('rail', 2), expect: { L: 2, top: 0.5 }, wide: 2.2 },
  { name: 'Board fence', group: 'Edge', make: () => makeEdge('fence', 2), expect: { top: 1.0 }, note: 'rails on the back', wide: 2.2 },
  { name: 'Mesh fence', group: 'Edge', make: () => makeEdge('mesh', 2), expect: { top: 1.0 }, wide: 2.2 },
  { name: 'Iron fence', group: 'Edge', make: () => makeEdge('iron', 2), expect: { L: 2 }, wide: 2.2 },
  { name: 'Wall', group: 'Edge', make: () => makeEdge('wall', 2), expect: { L: 2, top: 1.0 }, wide: 2.2 },
  { name: 'Hedge', group: 'Edge', make: () => makeEdge('hedge', 2), wide: 2.2 },
  { name: 'Ladder', group: 'Edge', make: () => makeEdge('ladder'), note: 'it stands off a wall on one side' },
  { name: 'Door, shut', group: 'Edge', make: () => makeEdge('door'), note: 'handle on one side' },
  { name: 'Door, open', group: 'Edge', make: () => makeEdge('doorOpen'), note: 'the leaf swings to one side' },
  ...(['lamp', 'sign', 'bin', 'bench', 'hydrant', 'crate', 'fuel'] as BrokenKind[]).map((k): Thing => ({ name: 'Broken: ' + ({ lamp: 'lamp post', sign: 'sign', bin: 'bin', bench: 'bench', hydrant: 'hydrant', crate: 'crate', fuel: 'fuel barrel' })[k], group: 'Broken', make: () => makeBroken(k), note: 'lying where it fell', loose: true, wide: k === 'lamp' ? 3 : 1.6 })),
];
