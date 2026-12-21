// Things that lie about or fly about: pickups, projectiles and the weapons a car carries
// (docs/ART_REMAINING.md sections 3.2 and 5).
import * as THREE from 'three';
import { Build } from './shapes';
import { PAL } from './palette';
import { iconTexture, familyColor, PICKUP_PIC } from './icons';

let blotTex: THREE.Texture | null = null;
/** A soft round patch of light for the ground. */
export function glowBlot(color: number, size: number, strength = 0.5): THREE.Mesh {
  if (!blotTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); blotTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blotTex, color, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.y = 0.012;
  return m;
}

export interface PickupArt { group: THREE.Group; box: THREE.Group; tris: number }
/**
 * A pickup: a low dark box with the thing's picture on top and a rim in the colour of its
 * family, over a faint glow on the ground. `box` is the part that turns and bobs.
 */
export function makePickup(type: number): PickupArt {
  const s = type >= 20 ? 0.75 : 0.5, col = familyColor(type), g = new THREE.Group(), box = new THREE.Group();
  const b = new Build();
  b.box(s, 0.14, s, 0, 0.07, 0, 0x0f1826).box(s + 0.05, 0.035, s + 0.05, 0, 0.15, 0, col);
  box.add(b.mesh());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(s - 0.03, s - 0.03).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: iconTexture(PICKUP_PIC[type] ?? 'star', '#f3efe6') }));
  face.position.y = 0.172; box.add(face);
  g.add(box);
  if (type >= 20) g.add(glowBlot(col, s * 2.2, 0.55)); // (a weapon has no glow under it; health, armour and the rest keep theirs)
  return { group: g, box, tris: b.tris + 2 };
}

export type ShotKind = 'rocket' | 'shell' | 'grenade' | 'molotov';
/** Something in flight, pointing along +x. */
export function makeShot(kind: ShotKind): THREE.Mesh {
  const b = new Build(), R = { rz: -Math.PI / 2 };
  switch (kind) {
    case 'rocket':
      b.prism(6, 0.09, 0.24, 0, 0, 0, 0x5b6b2e, R).prism(6, 0.09, 0.08, 0.15, 0, 0, 0x2b2f17, { ...R, tx: 0.3, tz: 0.3 }).prism(6, 0.07, 0.03, -0.13, 0, 0, PAL.fire[1], R);
      b.box(0.08, 0.16, 0.012, -0.09, 0, 0, 0x2b2f17).box(0.08, 0.012, 0.16, -0.09, 0, 0, 0x2b2f17);   // four fins
      break;
    case 'shell': b.prism(6, 0.07, 0.14, 0, 0, 0, PAL.brass, R).prism(6, 0.07, 0.07, 0.1, 0, 0, 0x8a6a10, { ...R, tx: 0.25, tz: 0.25 }); break;
    case 'grenade': b.prism(6, 0.09, 0.09, 0, 0, 0, 0x35502a).box(0.04, 0.035, 0.04, 0, 0.06, 0, PAL.gunLight).box(0.025, 0.025, 0.025, 0, 0.09, 0, 0xff2b2b); break;
    case 'molotov': b.prism(6, 0.07, 0.11, 0, 0, 0, 0x3f7a4a).prism(6, 0.035, 0.05, 0, 0.08, 0, 0x3f7a4a).box(0.03, 0.05, 0.03, 0, 0.125, 0, 0xf5f1e6).box(0.04, 0.05, 0.04, 0, 0.17, 0, PAL.fire[2]); break;
  }
  return b.mesh();
}

/** A mine on the road: a dark studded disc with a red light in the middle (returned so that it can blink). */
export function makeMine(): { group: THREE.Group; lamp: THREE.Mesh } {
  const g = new THREE.Group(), b = new Build();
  b.prism(8, 0.36, 0.06, 0, 0.03, 0, 0x2b2f33).prism(8, 0.26, 0.03, 0, 0.07, 0, 0x3a3f45);
  for (let i = 0; i < 6; i++) b.box(0.035, 0.03, 0.035, Math.cos(i * 1.047) * 0.14, 0.072, Math.sin(i * 1.047) * 0.14, 0x8d99a6);
  g.add(b.mesh());
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6), new THREE.MeshBasicMaterial({ color: 0xff2b2b })); lamp.position.y = 0.1; g.add(lamp);
  return { group: g, lamp };
}

/** An oil slick: an irregular dark blot on the road with a pale sheen at one edge. */
export function makeOil(seed = 1): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  let s = seed * 9301 + 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blob = (r0: number, fill: string) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.283, r = r0 * (0.72 + 0.28 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2)); const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fillStyle = fill; g.fill(); };
  blob(58, 'rgba(120,140,170,0.35)'); blob(53, 'rgba(14,14,18,0.92)');
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(40 + rnd() * 48, 40 + rnd() * 48, 6 + rnd() * 8, 2 + rnd() * 3, rnd() * 3, 0, 6.283); g.fillStyle = ['rgba(180,120,220,0.25)', 'rgba(110,200,220,0.25)', 'rgba(230,210,120,0.22)'][i % 3]; g.fill(); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.position.y = 0.008;
  return m;
}

/** The machine gun a car can carry: two barrels on a low mount. It sits with its foot at 0, pointing along +x. */
export function makeCarGun(): THREE.Mesh {
  const b = new Build(), R = { rz: -Math.PI / 2 };
  b.box(0.2, 0.05, 0.24, 0, 0.025, 0, 0x2b2f33).box(0.1, 0.07, 0.1, 0, 0.085, 0, 0x3a3f45).box(0.22, 0.09, 0.2, -0.02, 0.165, 0, 0x2b2f33);
  for (const z of [-0.055, 0.055]) b.prism(6, 0.045, 0.34, 0.24, 0.165, z, PAL.gun, R).prism(6, 0.06, 0.05, 0.4, 0.165, z, PAL.gunLight, R);
  b.box(0.12, 0.1, 0.1, -0.06, 0.165, 0.15, 0x4a5320);   // the ammunition box on one side
  return b.mesh();
}
