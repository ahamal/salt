// What says "this is a police station" or "this is a market" (docs/ART_REMAINING.md section
// 11): for each of the game's kinds of named place, a sign and a few things that belong to it.
// The building itself comes from the level's own pack; here a plain quiet block stands in for
// it. Each set is built on a lot about 7 wide and 6 deep, its front towards +z.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { board } from './street';

const DK = 0x2b2f33, STEEL = 0x8d99a6, WOOD = 0x8a6b45, STONE = 0xcfc8ba, IRON = PAL.iron;
type Add = (o: THREE.Object3D, x: number, y: number, z: number, ry?: number) => void;

// ---- the kit: small things used by more than one place (x across, y up, z towards the front)
const K = {
  flag: (b: Build, x: number, z: number, c: number) => { b.prism(6, 0.06, 2.4, x, 1.2, z, STEEL).box(0.7, 0.42, 0.02, x + 0.38, 2.12, z, c).prism(6, 0.1, 0.06, x, 2.42, z, PAL.brass); },
  column: (b: Build, x: number, z: number, h = 1.6) => { b.box(0.3, 0.1, 0.3, x, 0.05, z, STONE).prism(8, 0.22, h - 0.2, x, h / 2, z, STONE).box(0.32, 0.1, 0.32, x, h - 0.05, z, STONE); },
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

export interface PlaceSet { kind: string; name: string; sign: string; color: string; make: () => THREE.Group }
/** One set: the stand-in block with its sign over the door, then whatever `dress` adds in front of it and on it. */
function set(kind: string, name: string, sign: string, color: string, wall: number, dress: (b: Build, add: Add, W: number) => void, opt: { block?: boolean; h?: number } = {}): PlaceSet {
  return { kind, name, sign, color, make: () => {
    const g = new THREE.Group(), b = new Build(), W = 6, h = opt.h ?? 1.6;
    const add: Add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
    b.box(W + 1, 0.02, 6, 0, 0.01, 0.5, PAL.pavement);
    if (opt.block !== false) {
      b.box(W, h, 2, 0, h / 2 + 0.02, -1.5, wall).box(W + 0.1, 0.1, 2.1, 0, h + 0.07, -1.5, new THREE.Color(wall).multiplyScalar(0.8).getHex()).box(0.7, 0.9, 0.04, 0, 0.47, -0.485, 0x3a2a1c);
      for (const x of [-2.2, -1.2, 1.2, 2.2]) b.box(0.5, 0.5, 0.03, x, 0.85, -0.49, PAL.glass);
      b.box(2.5, 0.42, 0.06, 0, h - 0.3, -0.47, DK); add(board(sign, 2.4, 0.34, color, '#ffffff', { lit: true }), 0, h - 0.3, -0.438);   // (lit, so that it can be read at night)
    }
    dress(b, add, W);
    g.add(b.mesh());
    return g;
  } };
}

export const PLACES: PlaceSet[] = [
  set('police', 'Police station', 'POLICE', '#1f4fd8', 0x9aa7ad, b => { b.prism(6, 0.07, 1.3, -0.6, 0.65, -0.3, IRON).box(0.2, 0.26, 0.2, -0.6, 1.4, -0.3, 0x2255ff); K.flag(b, 2.6, 0.2, 0x1f4fd8); for (const x of [-2.4, -1.5]) b.box(0.05, 0.012, 1.6, x, 0.026, 2, PAL.paint); }),
  set('hospital', 'Hospital', 'HOSPITAL', '#d22b2b', 0xf2efe6, b => { K.canopy(b, 0, 0.8, 3, 2.2, 1.3, 0xf2efe6); K.cross(b, 0, 1.75, -0.6, 0xd22b2b); b.box(2.6, 0.012, 0.08, 0, 0.026, 2.2, 0xd22b2b); }),
  set('fire', 'Fire station', 'FIRE', '#c0392b', 0xa8553f, b => { for (const x of [-1.7, 1.7]) { b.box(1.9, 1.0, 0.05, x, 0.52, -0.475, 0xc0392b); for (let y = 0.25; y < 1.0; y += 0.25) b.box(1.9, 0.02, 0.056, x, y, -0.473, 0x8f2a20); } b.box(0.9, 3.2, 0.9, 2.5, 1.6, -1.6, 0x9a4a36).box(1.0, 0.1, 1.0, 2.5, 3.25, -1.6, 0x7a3a2a).prism(8, 0.3, 0.26, 0, 1.85, -0.9, PAL.brass, { tx: 0.5, tz: 0.5 }); }),
  set('school', 'School', 'SCHOOL', '#d68910', 0xc2b280, b => { K.hoop(b, 2.4, 1.2); K.flag(b, -2.7, 0.2, 0xd68910); b.box(2.2, 0.012, 0.05, 2.2, 0.026, 2.4, PAL.paint).box(3, 0.012, 0.9, -1.2, 0.026, 2.5, PAL.paintYellow); K.fence(b, -3.2, 3.2, 3.3, 0x6f7b85, 0.5); }),
  set('university', 'University', 'UNIVERSITY', '#6c3483', 0xb9a48c, b => { b.box(5, 0.012, 2, 0, 0.026, 1.6, PAL.grass); K.clock(b, 0, 2.2, -0.45); b.box(1.2, 1.0, 1.0, 0, 2.1, -1.5, 0xb9a48c); K.rack(b, 2, 0.1); K.statue(b, -1.6, 1.6); }, { h: 1.6 }),
  set('bank', 'Bank', 'BANK', '#1e6b3a', 0xcfc8ba, b => { for (const x of [-1.5, -0.6, 0.6, 1.5]) K.column(b, x, -0.2); b.box(3.6, 0.2, 0.5, 0, 1.72, -0.2, STONE).box(0.4, 0.7, 0.2, 2.4, 0.45, -0.38, DK).box(0.24, 0.2, 0.02, 2.4, 0.6, -0.27, 0x9fd3e6); }),
  set('court', 'Court', 'COURT', '#5d4037', 0xcfc8ba, b => { for (let i = 0; i < 4; i++) b.box(4.4 - i * 0.3, 0.1, 1.6 - i * 0.36, 0, 0.07 + i * 0.1, 0.4 - i * 0.18, STONE); for (const x of [-1.6, -0.55, 0.55, 1.6]) K.column(b, x, -0.25, 1.7); b.box(4, 0.3, 0.6, 0, 1.87, -0.25, STONE, { tz: 0.2 }); }),
  set('cityhall', 'City hall', 'CITY HALL', '#2471a3', 0xb9a48c, b => { b.box(1.3, 1.3, 1.3, 0, 2.3, -1.5, 0xb9a48c).prism(8, 1.1, 0.5, 0, 3.2, -1.5, 0x4a8f8a, { tx: 0.2, tz: 0.2 }); K.clock(b, 0, 2.4, -0.82); K.flag(b, -2.4, 0.4, 0x2471a3); K.flag(b, 2.4, 0.4, 0xff6a2b); b.box(5, 0.012, 2.4, 0, 0.026, 1.7, 0xb5ab98); }),
  set('museum', 'Museum', 'MUSEUM', '#7d3c98', 0xcfc8ba, (b) => { for (const x of [-2.4, 2.4]) { b.box(0.06, 1.5, 0.06, x, 0.75, -0.3, DK).box(0.5, 1.2, 0.02, x, 0.85, -0.3, x < 0 ? 0x7d3c98 : 0xff6a2b); } K.statue(b, 0, 1.6); for (let i = 0; i < 3; i++) b.box(3 - i * 0.2, 0.08, 1 - i * 0.26, 0, 0.06 + i * 0.08, 0.1 - i * 0.13, STONE); }),
  set('church', 'Church', 'ST SALT', '#5d4037', 0xcfc8ba, b => { b.box(1.2, 2.4, 1.2, 0, 2.2, -1.5, 0xcfc8ba).prism(4, 1.5, 1.2, 0, 4.0, -1.5, 0x5a4a42, { tx: 0.05, tz: 0.05, ry: Math.PI / 4 }); K.cross(b, 0, 4.6, -1.5); b.prism(8, 0.26, 0.24, 0, 2.6, -0.85, PAL.brass, { tx: 0.5, tz: 0.5 }); for (const x of [-2, 2]) b.box(0.4, 0.9, 0.03, x, 0.75, -0.488, 0x2f5f8a, { tx: 0.4 }); }),
  set('cemetery', 'Cemetery', '', '#000', 0, b => { b.box(6.6, 0.012, 5, 0, 0.026, 0.3, PAL.grass); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) K.headstone(b, -2.4 + i * 1.2, -1.6 + r * 1.5, i + r); K.fence(b, -3.3, -0.6, 2.9); K.fence(b, 0.6, 3.3, 2.9); for (const x of [-0.6, 0.6]) b.box(0.2, 1.1, 0.2, x, 0.55, 2.9, STONE); b.box(1.4, 0.12, 0.14, 0, 1.2, 2.9, DK); }, { block: false }),
  set('gas', 'Gas station', 'GAS', '#c0392b', 0xf2efe6, (b, add) => { K.canopy(b, 0, 1.5, 5, 2.4, 1.5, 0xc0392b); K.pump(b, -1.2, 1.5); K.pump(b, 1.2, 1.5); K.tallSign(add, b, 3.1, 2.6, 'GAS\n2.49', '#c0392b', 2.2); }, { h: 1.1 }),
  set('bodyshop', 'Body shop', 'BODY SHOP', '#d68910', 0x8a8f96, b => { for (const x of [-1.6, 1.6]) { b.box(2.2, 1.2, 0.05, x, 0.62, -0.475, DK); for (let y = 0.2; y < 1.2; y += 0.2) b.box(2.2, 0.02, 0.055, x, y, -0.473, 0x3f474f); } K.tyres(b, -2.9, 0.1, 4); K.tyres(b, -2.4, 0.3, 2); for (const x of [0.9, 2.1]) b.box(0.12, 0.9, 0.12, x, 0.45, 1.4, 0xd9a514); b.box(1.5, 0.08, 1.9, 1.5, 0.7, 1.4, 0x55606a).box(0.9, 0.3, 1.5, 1.5, 0.9, 1.4, 0x9b1c1c); }),
  set('dealer', 'Car dealer', 'AUTOS', '#2471a3', 0xdfe6e9, b => { b.box(5.4, 1.1, 0.04, 0, 0.6, -0.48, 0x9fd3e6); for (const x of [-2.7, 2.7]) b.prism(6, 0.06, 2.2, x, 1.1, 2.4, STEEL); K.bunting(b, -2.7, 2.7, 2.15, 2.4); for (const x of [-1.8, 0, 1.8]) b.box(0.8, 0.26, 1.6, x, 0.24, 1.5, [0xc0392b, 0xf2efe6, 0x2471a3][Math.round(x / 1.8) + 1]).box(0.7, 0.2, 0.8, x, 0.46, 1.4, PAL.glass, { tx: 0.9, tz: 0.7 }); }, { h: 1.3 }),
  set('mall', 'Mall', 'SALT MALL', '#7d3c98', 0xdfe6e9, (b, add) => { b.box(3, 1.4, 0.05, 0, 0.72, -0.475, 0x9fd3e6); for (const x of [-0.75, 0, 0.75]) b.box(0.04, 1.4, 0.06, x, 0.72, -0.47, DK); K.canopy(b, 0, 0.3, 3.4, 1.4, 1.55, 0x7d3c98); K.tallSign(add, b, -3, 2.5, 'SALT\nMALL', '#7d3c98', 2.6); for (let i = 0; i < 4; i++) b.box(0.3, 0.3 - i * 0.012, 0.44 - i * 0.012, 2.2 + i * 0.14, 0.25 + i * 0.004, 1.2, STEEL, { tone: 1 - i * 0.05 }); K.fence(b, 2, 3.1, 1.6, STEEL, 0.4); }, { h: 2 }),
  set('motel', 'Motel', 'MOTEL', '#16a085', 0xf7c59f, (b, add) => { for (let i = 0; i < 5; i++) { const x = -2.4 + i * 1.2; b.box(0.4, 0.86, 0.03, x, 0.45, -0.488, [0x16a085, 0xc0392b][i % 2]).box(0.3, 0.3, 0.03, x + 0.45, 0.8, -0.488, PAL.glass); } b.box(6.2, 0.06, 0.9, 0, 1.1, -0.1, 0x16a085); K.tallSign(add, b, 2.9, 2.4, 'MOTEL\nVACANCY', '#16a085', 2.8); b.box(1.8, 0.02, 1.1, -1.6, 0.03, 1.8, 0xf2efe6).box(1.5, 0.024, 0.8, -1.6, 0.032, 1.8, 0x3f8fb5); K.lounger(b, -0.2, 1.9); }, { h: 1.3 }),
  set('site', 'Building site', '', '#000', 0, b => { for (let x = -3.2; x < 3.2; x += 0.4) b.box(0.38, 0.9, 0.04, x + 0.2, 0.47, 2.9, x % 0.8 < 0.4 ? 0xd9a514 : 0xcaa040); b.box(0.3, 4.2, 0.3, -2, 2.1, -1.2, 0xd9a514).box(4.4, 0.2, 0.2, -0.4, 4.1, -1.2, 0xd9a514).box(0.5, 0.4, 0.5, -2.9, 4.0, -1.2, 0x7d8a99).box(0.02, 1.6, 0.02, 1.2, 3.2, -1.2, DK).box(0.3, 0.3, 0.3, 1.2, 2.3, -1.2, 0x7d8a99); K.cabin(b, 1.9, -1.4); K.heap(b, -0.2, 1); K.heap(b, 1.1, 1.5, 0x9a958a); K.skip(b, -2.2, 1.4); for (let i = 0; i < 3; i++) b.box(1.6, 0.08, 0.14, 2.2, 0.04 + i * 0.08, 1.4 + (i % 2) * 0.1, 0xb9a48c); }, { block: false }),
  set('substation', 'Substation', 'DANGER', '#d9a514', 0, (b, add) => { for (const x of [-1.6, 0, 1.6]) K.transformer(b, x, -0.6); for (const x of [-2.4, 2.4]) b.box(0.08, 2, 0.08, x, 1, -1.6, STEEL); b.box(4.9, 0.06, 0.06, 0, 1.9, -1.6, STEEL); K.fence(b, -3, 3, 1.2, STEEL, 1.0); add(board('⚡ DANGER', 0.9, 0.3, '#f1c40f', '#111111'), 0, 0.7, 1.22); }, { block: false }),
  set('depot', 'Bus depot', 'BUS DEPOT', '#2471a3', 0x8a8f96, b => { for (let i = 0; i < 3; i++) { const x = -2.2 + i * 2.2; b.box(0.06, 0.012, 2.6, x - 0.9, 0.026, 1.7, PAL.paint).box(0.06, 0.012, 2.6, x + 0.9, 0.026, 1.7, PAL.paint).box(1.0, 0.012, 0.3, x, 0.026, 0.8, PAL.paintYellow); } K.canopy(b, 0, 0.1, 6, 1, 1.4, 0x2471a3); b.box(0.9, 0.9, 0.7, 2.9, 0.47, 2.4, 0xf2efe6).box(0.5, 0.3, 0.02, 2.9, 0.6, 2.76, PAL.glass); }),
  set('skate', 'Skate park', '', '#000', 0, b => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(0.21, 0.06 + i * i * 0.0185, 3, s * (0.5 + i * 0.2), (0.06 + i * i * 0.0185) / 2 + 0.02, -0.6, 0x9a958a); for (const s of [-1, 1]) b.box(0.8, 1.26, 3, s * 2.7, 0.65, -0.6, 0x9a958a).box(0.05, 0.05, 3, s * 2.32, 1.3, -0.6, STEEL); b.box(1.8, 0.04, 0.04, -1.6, 0.4, 2, STEEL).box(0.04, 0.4, 0.04, -2.4, 0.2, 2, STEEL).box(0.04, 0.4, 0.04, -0.8, 0.2, 2, STEEL).box(1.4, 0.3, 0.6, 1.6, 0.17, 2, 0x9a958a).box(1.4, 0.03, 0.03, 1.6, 0.335, 1.72, 0xd9a514); }, { block: false }),
  set('tower', 'Radio tower', '', '#000', 0, b => {
    // a slender mast in red and white bands, narrowing as it rises, on a concrete foot, with stays and a red light
    b.box(1.0, 0.2, 1.0, 0, 0.12, -0.5, 0x9a9da1);
    for (let i = 0; i < 7; i++) { const w0 = 0.6 - i * 0.07; b.prism(4, w0 * 1.41, 0.9, 0, 0.67 + i * 0.9, -0.5, i % 2 ? 0xf2efe6 : 0xc0392b, { tx: (w0 - 0.07) / w0, tz: (w0 - 0.07) / w0, ry: Math.PI / 4 }); }
    for (const y of [2.5, 4.3]) b.box(1.1, 0.05, 0.05, 0, y, -0.5, STEEL).prism(8, 0.36, 0.1, 0.6, y, -0.5, 0xe8e8e8, { rz: Math.PI / 2 });
    b.box(0.05, 1.0, 0.05, 0, 7.0, -0.5, STEEL).box(0.12, 0.12, 0.12, 0, 7.56, -0.5, 0xff2b2b);
    K.cabin(b, 2, 0.6, 0x7d8a99); K.fence(b, -3, 3, 2.6, STEEL, 0.9);
  }, { block: false }),
  set('beachbar', 'Beach bar', 'TIKI BAR', '#d68910', 0, (b, add) => { b.box(7, 0.014, 6, 0, 0.027, 0.5, PAL.sand); b.box(2.6, 0.6, 1.2, 0, 0.32, -0.8, WOOD); for (const sx of [-1.2, 1.2]) for (const sz of [-1.3, -0.3]) b.prism(6, 0.1, 1.7, sx, 0.85, sz, 0x6f5536); b.prism(4, 4.6, 0.9, 0, 2.1, -0.8, 0xc9a55a, { tx: 0.15, tz: 0.15, ry: Math.PI / 4 }); for (const x of [-0.9, 0, 0.9]) K.stool(b, x, 0.2); add(board('TIKI BAR', 1.6, 0.3, '#5a3b24', '#ffd23f'), 0, 1.5, -0.14); K.parasol(b, -2.4, 1.6, 0xff6a2b); K.lounger(b, -2.4, 2.2); K.parasol(b, 2.4, 1.4, 0x2471a3); K.lounger(b, 2.7, 2.1); add(board('COLD\nDRINKS', 0.5, 0.6, '#16181b', '#f2efe6'), 1.9, 0.5, 0.3, -0.3); }, { block: false }),
  set('golf', 'Golf course', '', '#000', 0, b => { b.box(7, 0.012, 6, 0, 0.026, 0.5, 0x4f8a3c).prism(8, 3.4, 0.014, 0.6, 0.033, 0.2, 0x6fb04f).prism(8, 1.6, 0.016, -2.1, 0.034, 1.8, PAL.sand, { tz: 0.6 }).prism(8, 0.14, 0.02, 0.9, 0.04, 0, 0x16181b).box(0.03, 1.1, 0.03, 0.9, 0.55, 0, 0xf2efe6).box(0.4, 0.24, 0.02, 1.1, 0.96, 0, 0xc0392b, { tx: 0.1 }); for (const [x, z] of [[-0.2, 0.6], [1.6, 1.1]]) b.box(0.08, 0.08, 0.08, x, 0.07, z, 0xffffff); }, { block: false }),
  set('club', 'Night club', 'CLUB SALT', '#e84393', 0x2c2c34, b => { K.canopy(b, 0, 0.3, 1.8, 1.4, 1.3, 0x7d3c98); b.box(1.2, 0.012, 2.2, 0, 0.026, 1.3, 0x9b1c1c); for (const x of [-0.8, 0.8]) for (const z of [0.9, 2.2]) b.prism(6, 0.06, 0.6, x, 0.3, z, PAL.brass).prism(6, 0.12, 0.04, x, 0.02, z, PAL.brass); for (const x of [-0.8, 0.8]) b.box(0.03, 0.03, 1.3, x, 0.52, 1.55, 0x9b1c1c); K.bulbs(b, -1.2, 1.2, 1.56, -0.42); }),
  set('diner', 'Diner', 'DINER', '#c0392b', 0xdfe6e9, b => { b.box(5.6, 0.6, 0.04, 0, 0.9, -0.48, PAL.glass).box(6.1, 0.14, 0.2, 0, 0.5, -0.42, 0xc0392b); for (const x of [-1.8, 1.8]) { b.prism(8, 0.6, 0.04, x, 0.42, 1.3, 0xf2efe6).prism(6, 0.06, 0.4, x, 0.2, 1.3, DK); K.stool(b, x - 0.5, 1.3); K.stool(b, x + 0.5, 1.3); K.parasol(b, x, 1.3, x < 0 ? 0xc0392b : 0xf2efe6); } }, { h: 1.3 }),
  set('market', 'Market', '', '#000', 0, b => { K.stall(b, -2, -0.6, 0xc0392b); K.stall(b, 0, -0.6, 0x1e8449); K.stall(b, 2, -0.6, 0x2471a3); K.stall(b, -1, 1.7, 0xd68910); K.stall(b, 1.2, 1.7, 0x7d3c98); for (const [x, z] of [[-2.6, 1.6], [2.8, 1.5], [0.1, 0.6]]) b.box(0.4, 0.26, 0.3, x, 0.15, z, WOOD); }, { block: false }),
  set('cinema', 'Cinema', 'CINEMA', '#c0392b', 0x7b241c, (b, add) => { b.box(3.6, 0.6, 1.0, 0, 1.5, 0, 0xf2efe6); add(board('NOW SHOWING\nSALT CITY', 3.4, 0.5, '#f2efe6', '#16181b', { lit: true }), 0, 1.5, 0.502); K.bulbs(b, -1.7, 1.7, 1.16, 0.5); K.bulbs(b, -1.7, 1.7, 1.84, 0.5); for (const x of [-2.4, 2.4]) { b.box(0.7, 1.0, 0.04, x, 0.7, -0.478, DK); add(board('★', 0.6, 0.9, x < 0 ? '#2471a3' : '#d68910', '#ffffff'), x, 0.7, -0.456); } }, { h: 2.1 }),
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
