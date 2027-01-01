// What the sellers of Kathmandu's streets sell from: cloths on the ground, stoves and stands, and a bicycle. Each stands before whoever keeps it: the seller is at
// the origin, facing +x, and the goods are in front.
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { BikeArt } from './vehicles';

const STILL = { speed: 0, steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false };
/** A fruit seller's bicycle: an open crate over the back wheel heaped with fruit, and a sling of more in the frame. Pushed, never ridden. */
export function makeFruitBicycle(color = 0x2f4a3f): BikeArt {
  const bike = new BikeArt(color, null, 'cycle'), b = new Build(), x = -0.36, y = 0.44;
  for (const s of [-1, 1]) b.tube(-0.335, 0.14, -0.36, y - 0.02, 0.022, PAL.iron, s * 0.05);
  // an open crate of wire, lined with sacking: a rim, a floor, bars between
  const W = 0.46, D = 0.44, H = 0.17, WIRE = 0x4a3528;
  b.box(D - 0.03, H - 0.02, W - 0.03, x, y + H / 2, 0, 0xc9bda0);
  for (const h of [0.012, H]) { for (const s of [-1, 1]) b.box(D + 0.02, 0.024, 0.024, x, y + h, (s * W) / 2, WIRE).box(0.024, 0.024, W, x + (s * D) / 2, y + h, 0, WIRE); }
  for (const s of [-1, 1]) for (const k of [-0.5, -0.17, 0.17, 0.5]) b.box(0.018, H, 0.018, x + k * D, y + H / 2, (s * W) / 2, WIRE).box(0.018, H, 0.018, x + (s * D) / 2, y + H / 2, k * W * 0.98, WIRE);
  // heaped with two or three fruits, each in its own place
  const heap = (cx: number, c: number, c2: number) => { for (const [i, k] of [[-0.05, -0.15], [0.05, -0.07], [-0.05, 0.01], [0.05, 0.08], [-0.05, 0.16]]) b.lump(0.13, 0.12, cx + i, y + H + 0.035, k, k > 0.05 ? c2 : c); for (const k of [-0.08, 0.05]) b.lump(0.13, 0.12, cx, y + H + 0.105, k, c, { tone: 1.06 }); };
  heap(x - 0.11, 0xe8a820, 0xe8a820); heap(x + 0.11, 0xb8322a, 0x7a9a3a);
  // and a cloth sling in the frame, bulging with more; a plastic bag tied on
  b.box(0.27, 0.19, 0.12, 0.035, 0.36, 0, 0xb9a47a, { tx: 1.15, tz: 1.1 }).lump(0.13, 0.1, -0.03, 0.47, 0, 0x7a9a3a).lump(0.13, 0.1, 0.08, 0.475, 0, 0x8aa848).box(0.08, 0.13, 0.03, x + 0.1, y + 0.02, W / 2 + 0.035, 0x3a78c8, { tx: 0.6 });
  const m = b.mesh(); bike.group.children[0].add(m); bike.tris += b.tris;
  bike.update(0, STILL); return bike;
}

const cloth = (b: Build, x: number, l: number, w: number, c: number) => b.box(l, 0.012, w, x, 0.008, 0, c).box(l + 0.03, 0.006, w + 0.03, x, 0.004, 0, c, { tone: 0.75 });
const WICKER = 0xb98a4e;
const STALLS: Record<string, (b: Build) => void> = {
  // garlands of marigolds in coils and hanging from a rail, and a tray of loose flowers
  flowers(b) {
    cloth(b, 0.55, 0.6, 0.95, 0x7a5a86);
    for (const [x, z, c] of [[0.42, -0.3, 0xf28c1d], [0.42, 0.0, 0xf5b82e], [0.42, 0.3, 0xf28c1d], [0.68, -0.18, 0xf5b82e], [0.68, 0.16, 0xe8701a]]) b.prism(8, 0.22, 0.05, x, 0.04, z, c).prism(8, 0.15, 0.05, x, 0.085, z, c, { tone: 1.08 }).prism(6, 0.05, 0.02, x, 0.12, z, 0x4f7a42);
    b.prism(8, 0.2, 0.04, 0.7, 0.03, 0.4, WICKER).lump(0.08, 0.06, 0.67, 0.07, 0.37, 0xc8242e).lump(0.08, 0.06, 0.74, 0.07, 0.42, 0xf2ead8).lump(0.08, 0.06, 0.69, 0.07, 0.45, 0xd84f8a);
    for (const z of [-0.52, 0.52]) b.box(0.03, 0.72, 0.03, 0.88, 0.36, z, 0x8a6540); b.box(0.03, 0.03, 1.08, 0.88, 0.71, 0, 0x8a6540);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(0.05, 0.36 + (i % 2) * 0.08, 0.045, 0.88, 0.5 - (i % 2) * 0.04, -0.42 + i * 0.14 + s * 0.026, i % 3 === 1 ? 0xf5b82e : i % 3 ? 0xe8701a : 0xf28c1d);
  },
  // low, spread out and untidy: gourds, long beans, heaps of leaves and tomatoes on sacking, bags beside them, and a scale with a pan
  vegetables(b) {
    cloth(b, 0.66, 0.82, 1.25, 0xc4b593);
    for (const [i, [x, z]] of [[0.42, -0.42], [0.45, -0.34], [0.41, -0.26], [0.47, -0.19]].entries()) b.box(0.3, 0.07, 0.07, x, 0.05 + (i % 2) * 0.012, z, i % 2 ? 0xb4cc86 : 0xa3c072, { nose: 0.7, ry: (i - 1.5) * 0.12 }).box(0.05, 0.03, 0.03, x - 0.17, 0.055, z + (i - 1.5) * 0.02, 0x6a8a44);
    for (const [x, z, h] of [[0.42, 0.02, 0], [0.52, 0.0, 0], [0.47, 0.1, 0], [0.38, 0.1, 0], [0.46, 0.05, 0.07]]) b.lump(0.1, 0.09, x, 0.055 + h, z, 0xd8482e);
    for (const [x, z, d] of [[0.45, 0.36, 0.24], [0.62, 0.42, 0.26], [0.5, 0.5, 0.2], [0.82, 0.16, 0.24], [0.88, 0.3, 0.22]]) b.lump(d, 0.13, x, 0.06, z, x > 0.7 ? 0x4f8a42 : 0x6aa04a).lump(d * 0.6, 0.12, x + 0.02, 0.1, z - 0.02, 0x7fb45a);
    for (let i = 0; i < 6; i++) b.box(0.34, 0.022, 0.022, 0.8, 0.028 + (i % 2) * 0.02, -0.46 + i * 0.03, 0x7a9a4a, { ry: 0.08 * (i % 3) });
    for (const [x, z] of [[0.78, -0.12], [0.88, -0.05], [0.8, 0.0]]) b.lump(0.15, 0.12, x, 0.065, z, 0xf2ead4).lump(0.18, 0.06, x, 0.04, z, 0x5f9644);
    b.box(0.16, 0.08, 0.16, 0.2, 0.05, 0.62, 0x5a6a7a).prism(8, 0.22, 0.02, 0.2, 0.1, 0.62, 0xd2d6d9);
    for (const [x, z, c] of [[0.1, -0.62, 0xe8a0bc], [0.28, -0.68, 0xf09a4a], [-0.06, -0.55, 0xf4f0e6]]) b.box(0.16, 0.17, 0.14, x, 0.09, z, c, { tx: 0.55, tz: 0.5 });
  },
  // a tray of maize in small cups, and what has been thrown
  grain(b) {
    b.box(0.3, 0.05, 0.42, 0.42, 0.13, 0, 0xc9ced2).box(0.26, 0.2, 0.36, 0.42, 0.04, 0, 0x8a6540, { tone: 0.8 });
    for (const x of [0.34, 0.42, 0.5]) for (const z of [-0.13, -0.045, 0.045, 0.13]) b.prism(6, 0.06, 0.045, x, 0.175, z, 0xe8dcc2).lump(0.055, 0.04, x, 0.2, z, 0xf0c23a);
    for (let i = 0; i < 16; i++) b.box(0.03, 0.012, 0.03, 0.8 + ((i * 0.37) % 1) * 0.6, 0.008, -0.5 + ((i * 0.61) % 1), 0xe0b840);
  },
  // a counter with a stove: a kettle, a tower of steamers, glasses, a bench
  tea(b) {
    b.box(0.42, 0.4, 1.3, 0.52, 0.2, 0, 0x9a6a42).box(0.48, 0.035, 1.36, 0.52, 0.415, 0, 0xc9ced2).box(0.02, 0.3, 1.2, 0.735, 0.2, 0, 0x3f7f86);
    b.prism(8, 0.24, 0.07, 0.5, 0.465, -0.42, 0x4a4540).prism(8, 0.2, 0.14, 0.5, 0.57, -0.42, 0xd2d6d9, { tx: 0.8, tz: 0.8 }).prism(6, 0.06, 0.04, 0.5, 0.66, -0.42, 0x4a4540).box(0.12, 0.03, 0.03, 0.62, 0.59, -0.42, 0xd2d6d9, { rz: 0.6 });
    for (let i = 0; i < 3; i++) b.prism(8, 0.34, 0.1, 0.5, 0.49 + i * 0.115, 0.0, 0xd2d6d9).prism(8, 0.36, 0.02, 0.5, 0.54 + i * 0.115, 0.0, 0x9aa3aa); b.prism(8, 0.34, 0.08, 0.5, 0.81, 0, 0xd2d6d9, { tx: 0.45, tz: 0.45 }).prism(6, 0.05, 0.04, 0.5, 0.87, 0, 0x4a4540);
    for (const [x, z] of [[0.42, 0.34], [0.52, 0.34], [0.62, 0.34], [0.42, 0.44], [0.52, 0.44]]) b.prism(6, 0.06, 0.09, x, 0.475, z, 0xb8763f);
    b.box(0.2, 0.04, 1.1, 1.12, 0.24, 0, 0xa87a4a); for (const z of [-0.45, 0.45]) b.box(0.16, 0.22, 0.04, 1.12, 0.11, z, 0x7a5636);
    for (const z of [-0.68, 0.68]) b.box(0.035, 1.2, 0.035, 0.76, 0.6, z, 0x7a5636); b.box(1.0, 0.03, 1.5, 0.42, 1.24, 0, 0x3f78b0, { rz: -0.12 }); for (const z of [-0.5, 0, 0.5]) b.box(1.0, 0.034, 0.22, 0.42, 1.242, z, 0xe8e2d2, { rz: -0.12 });
  },
  // a round basket on a stand of crossed canes: puffed rice, lemons, chillies, a pot to shake it in
  snacks(b) {
    for (const a of [0, 1, 2, 3, 4, 5]) b.box(0.025, 0.46, 0.025, 0.42 + Math.cos(a * 1.05) * 0.11, 0.22, Math.sin(a * 1.05) * 0.11, 0xb98a4e, { rx: Math.sin(a * 1.05) * 0.5, rz: -Math.cos(a * 1.05) * 0.5 });
    b.prism(8, 0.62, 0.07, 0.42, 0.45, 0, WICKER, { tx: 1.12, tz: 1.12 }).prism(8, 0.62, 0.012, 0.42, 0.488, 0, 0xc8443a);
    b.lump(0.26, 0.16, 0.45, 0.53, -0.1, 0xf2e6c4).lump(0.2, 0.17, 0.5, 0.54, 0.04, 0xc48a48).lump(0.14, 0.12, 0.42, 0.55, 0.06, 0xd09a56).lump(0.09, 0.07, 0.3, 0.52, 0.12, 0xe8d53a).lump(0.09, 0.07, 0.36, 0.52, 0.19, 0xe8d53a).lump(0.09, 0.07, 0.52, 0.52, 0.2, 0xc8242e).lump(0.09, 0.07, 0.6, 0.52, 0.13, 0x6aa84a);
    b.prism(8, 0.13, 0.12, 0.27, 0.55, -0.03, 0xd2d6d9); for (const z of [-0.2, -0.13]) b.prism(6, 0.05, 0.13, 0.62, 0.55, z, 0xf2efe6, { tx: 1.6, tz: 1.6 });
  },
  // a black umbrella on a pole over a sack, a last, a box of polish and a row of shoes
  cobbler(b) {
    cloth(b, 0.4, 0.5, 0.8, 0x8a7a5a); b.box(0.025, 1.02, 0.025, -0.12, 0.51, -0.34, 0x5a4636).prism(8, 1.25, 0.16, -0.02, 1.06, -0.12, 0x34313a, { tx: 0.12, tz: 0.12, rz: -0.12 }).prism(6, 0.03, 0.08, 0.0, 1.17, -0.12, 0x5a4636);
    b.box(0.05, 0.16, 0.05, 0.3, 0.09, 0, 0x4a4f55).box(0.14, 0.03, 0.05, 0.32, 0.18, 0, 0x4a4f55).box(0.16, 0.12, 0.2, 0.36, 0.07, 0.28, 0x7a5636).box(0.05, 0.03, 0.05, 0.36, 0.145, 0.25, 0x2a2420).box(0.05, 0.03, 0.05, 0.36, 0.145, 0.32, 0x8a3a2a);
    for (const [i, c] of [0x5a3a24, 0x2e2a28, 0x8a5a36].entries()) for (const s of [-1, 1]) b.box(0.15, 0.045, 0.055, 0.58, 0.035, -0.3 + i * 0.2 + s * 0.035, c).box(0.06, 0.05, 0.05, 0.54, 0.07, -0.3 + i * 0.2 + s * 0.035, c, { tone: 0.8 });
  },
  // the front of a small shop: a counter of jars, sacks, and packets hung in strings
  shop(b) {
    b.box(0.3, 0.38, 1.2, 0.5, 0.19, 0, 0x8a6a42).box(0.36, 0.035, 1.26, 0.5, 0.395, 0, 0xa8845a);
    for (const [z, c] of [[-0.45, 0xd98a3a], [-0.28, 0xc8443a], [-0.11, 0xe8d53a]] as const) b.prism(6, 0.13, 0.16, 0.5, 0.495, z, 0xd8e4e6).prism(6, 0.11, 0.1, 0.5, 0.48, z, c).prism(6, 0.12, 0.03, 0.5, 0.59, z, 0xc8443a);
    b.box(0.16, 0.1, 0.24, 0.5, 0.46, 0.3, 0x5a6a7a).prism(8, 0.13, 0.015, 0.46, 0.53, 0.3, 0xd2d6d9);
    for (const [z, c, t] of [[-0.42, 0xd8cba8, 0xf2ead8], [0, 0xcfc0a0, 0xe0a83a], [0.42, 0xd8cba8, 0x9a4a2a]] as const) b.box(0.28, 0.24, 0.3, 0.86, 0.12, z, c, { tx: 1.08, tz: 1.08 }).box(0.24, 0.03, 0.26, 0.86, 0.25, z, t);
    for (const z of [-0.6, 0.6]) b.box(0.035, 1.25, 0.035, 0.62, 0.62, z, 0x7a5636); b.box(0.035, 0.035, 1.24, 0.62, 1.24, 0, 0x7a5636);
    for (const i of [0, 1, 6, 7]) for (let j = 0; j < 5; j++) b.box(0.02, 0.09, 0.1, 0.62, 1.16 - j * 0.105, -0.5 + i * 0.143, [0xe5484d, 0xf2c53d, 0x3e8fd8, 0x5cb85c][(i + j) % 4]);
  },
  // an airport trolley: a television in a blanket, a suitcase tied with rope, a carton
  trolley(b) {
    for (const z of [-0.2, 0.2]) b.box(0.62, 0.03, 0.03, 0.62, 0.1, z, 0xb4bcc4).prism(8, 0.08, 0.03, 0.88, 0.04, z, 0x3a3f45, { rx: Math.PI / 2 }).prism(8, 0.08, 0.03, 0.38, 0.04, z, 0x3a3f45, { rx: Math.PI / 2 }).box(0.03, 0.42, 0.03, 0.31, 0.3, z, 0xb4bcc4, { dx: -0.06 }); b.box(0.035, 0.035, 0.44, 0.25, 0.51, 0, 0xd8443a).box(0.6, 0.015, 0.4, 0.62, 0.12, 0, 0x9aa3aa);
    b.box(0.5, 0.2, 0.38, 0.62, 0.23, 0, 0x4a6a9a).box(0.51, 0.206, 0.03, 0.62, 0.23, -0.08, 0xe4c878).box(0.03, 0.206, 0.39, 0.7, 0.23, 0, 0xe4c878).box(0.36, 0.17, 0.3, 0.6, 0.42, 0.02, 0xc49a62).box(0.365, 0.03, 0.05, 0.6, 0.45, 0.02, 0xf0e6cf); b.box(0.07, 0.4, 0.66, 0.9, 0.36, 0, 0xc8605a, { rz: -0.08 }).box(0.075, 0.06, 0.67, 0.9, 0.42, 0, 0xf0d8b0, { rz: -0.08 });
  },
  // a café: a counter with a coffee machine, cakes under glass, and a small round table out in front
  cafe(b) {
    b.box(0.36, 0.42, 1.2, 0.5, 0.21, 0, 0x2f4f4a).box(0.42, 0.03, 1.26, 0.5, 0.435, 0, 0xd8a870).box(0.012, 0.2, 0.7, 0.685, 0.24, 0, 0xf4efe4);
    b.box(0.2, 0.2, 0.36, 0.46, 0.55, -0.34, 0xe4e8ea).box(0.21, 0.05, 0.37, 0.46, 0.64, -0.34, 0xc8443a).box(0.08, 0.03, 0.24, 0.59, 0.56, -0.34, 0x3a3f45); for (const z of [-0.42, -0.26]) b.prism(6, 0.05, 0.06, 0.6, 0.48, z, 0xffffff); for (let i = 0; i < 4; i++) b.prism(6, 0.05, 0.05, 0.42, 0.69, -0.46 + i * 0.08, 0xffffff);
    b.box(0.22, 0.17, 0.44, 0.52, 0.535, 0.26, 0xcfe3ea).box(0.24, 0.02, 0.46, 0.52, 0.63, 0.26, 0xd8a870); for (const [i, c] of [0xe8a0b4, 0x8a5236, 0xf4e4b8].entries()) b.prism(8, 0.1, 0.07, 0.59, 0.49, 0.12 + i * 0.14, c).prism(8, 0.06, 0.03, 0.59, 0.54, 0.12 + i * 0.14, 0xffffff);
    b.prism(8, 0.42, 0.025, 1.3, 0.34, 0.1, 0xd8a870).box(0.04, 0.32, 0.04, 1.3, 0.17, 0.1, 0x3a3f45).prism(8, 0.26, 0.03, 1.3, 0.02, 0.1, 0x3a3f45);
    for (const [x, z] of [[1.18, 0.18], [1.4, 0.04]]) b.prism(6, 0.055, 0.05, x, 0.375, z, 0xffffff).prism(6, 0.045, 0.01, x, 0.4, z, 0x7a4a2e); for (const z of [-0.32, 0.52]) b.prism(8, 0.22, 0.03, 1.3, 0.22, z, 0x2f6a60).box(0.035, 0.2, 0.035, 1.3, 0.11, z, 0x3a3f45);
    b.prism(8, 0.18, 0.18, 0.82, 0.09, -0.6, 0xf4efe4, { tx: 1.2, tz: 1.2 }).lump(0.3, 0.34, 0.82, 0.32, -0.6, 0x4f9a5a);
  },
};
export const STALL_NAMES = Object.keys(STALLS);
export function makeStall(name: string): THREE.Group { const b = new Build(), g = new THREE.Group(); STALLS[name](b); g.add(b.mesh()); return g; }
