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
/**
 * A closed wooden crate for a weapon to hang over: pine boards, a darker lid proud of them, two iron straps over it
 * and down the front and back, a rope handle at each end. `tris` is added to.
 */
function weaponCrate(count: { tris: number }): THREE.Mesh {
  const c = new Build(), WOOD = 0xa67c4e, LID = 0x8f6a40, IRON = 0x4a3a28, L = 0.74, D = 0.46, H = 0.2;
  c.box(L, H, D, 0, H / 2, 0, WOOD).box(L + 0.04, 0.045, D + 0.04, 0, H + 0.0225, 0, LID);
  for (const x of [-0.3, 0.3]) c.box(0.05, 0.012, D + 0.05, x, H + 0.051, 0, IRON).box(0.05, H + 0.04, 0.012, x, (H + 0.04) / 2, D / 2 + 0.026, IRON).box(0.05, H + 0.04, 0.012, x, (H + 0.04) / 2, -D / 2 - 0.026, IRON);
  for (const s of [-1, 1]) c.box(0.03, 0.05, 0.16, s * (L / 2 + 0.012), 0.11, 0, 0xcfc3a0);
  // the boards the sides are made of: a dark line between each
  for (const y of [0.07, 0.135]) for (const s of [-1, 1]) c.box(L + 0.004, 0.008, 0.004, 0, y, s * (D / 2 + 0.001), 0x7a5a36);
  count.tris += c.tris;
  return c.mesh();
}

/**
 * A weapon shown as itself: half as big again as it is carried, hanging over a closed wooden crate. `box` (the part that turns
 * and bobs) is the weapon; the crate stands still.
 */
function weaponPickup(build: (b: Build) => void, flat: boolean): PickupArt {
  const g = new THREE.Group(), box = new THREE.Group(), n = { tris: 0 };
  g.add(weaponCrate(n));
  const b = new Build(); build(b);
  const m = b.mesh(); m.position.y = 0.22;
  // (a gun with a grip and a magazine is laid on its side, so that its outline is what is seen from above)
  if (flat) m.rotation.x = -Math.PI / 2;
  box.add(m); g.add(box);
  return { group: g, box, tris: n.tris + b.tris };
}
const ALONG = { rz: -Math.PI / 2 };
/** The rocket launcher: a long olive tube, a red warhead at one end, a flared black exhaust at the other. */
const rocketPickup = () => weaponPickup(b => {
  const OLIVE = 0x5b6b2e, DARK = 0x2b2f17, RED = 0xd22b2b, WHITE = 0xf2efe6;
  b.prism(8, 0.17, 0.62, 0, 0, 0, OLIVE, ALONG)
    .prism(8, 0.25, 0.1, -0.36, 0, 0, DARK, ALONG).prism(8, 0.2, 0.04, -0.29, 0, 0, DARK, ALONG)
    .prism(8, 0.2, 0.05, 0.3, 0, 0, PAL.gun, ALONG)
    .prism(8, 0.15, 0.05, 0.35, 0, 0, WHITE, ALONG)
    .prism(8, 0.15, 0.2, 0.47, 0, 0, RED, { ...ALONG, tx: 0.25, tz: 0.25 })
    .box(0.1, 0.07, 0.05, 0.08, 0.115, 0, PAL.gunLight).box(0.03, 0.05, 0.03, 0.2, 0.11, 0, PAL.gunLight)
    .box(0.05, 0.13, 0.05, 0.02, -0.13, 0, PAL.gun).box(0.05, 0.1, 0.05, -0.16, -0.12, 0, PAL.gun)
    .box(0.16, 0.03, 0.19, -0.1, 0.085, 0, DARK);
}, false);
/** The pistol: small and L-shaped, a pale steel slide over a black frame and grip. */
const pistolPickup = () => weaponPickup(b => {
  const G = PAL.gun, S = PAL.gunLight;
  b.box(0.34, 0.06, 0.07, 0.04, 0.065, 0, S).box(0.34, 0.05, 0.065, 0.04, 0.015, 0, G)      // the slide, and the frame under it
    .box(0.1, 0.2, 0.065, -0.08, -0.1, 0, G, { rz: -0.22 })                               // the grip
    .box(0.09, 0.025, 0.03, 0.04, -0.045, 0, G).box(0.025, 0.05, 0.03, 0.085, -0.025, 0, G) // the trigger guard
    .box(0.03, 0.03, 0.03, 0.19, 0.105, 0, G).box(0.03, 0.03, 0.04, -0.11, 0.105, 0, G);    // the sights
}, true);
/** The shotgun: the longest of them, a black barrel over a magazine tube, a wooden pump and a wooden stock. */
const shotgunPickup = () => weaponPickup(b => {
  const G = PAL.gun, S = PAL.gunLight, WOOD = 0x6b4526;
  b.box(0.6, 0.05, 0.05, 0.18, 0.045, 0, G).box(0.48, 0.04, 0.04, 0.14, -0.005, 0, S)       // the barrel, and the tube under it
    .box(0.17, 0.075, 0.075, 0.2, -0.005, 0, WOOD)                                        // the pump
    .box(0.22, 0.11, 0.07, -0.2, 0.02, 0, G).box(0.07, 0.03, 0.03, -0.2, -0.05, 0, G)       // the receiver and its trigger guard
    .box(0.3, 0.11, 0.06, -0.44, -0.025, 0, WOOD, { rz: 0.16 });                           // the stock
}, true);
/** The flamethrower: two red tanks side by side, a black pipe out over them to a steel nozzle with a flame at its tip. */
const flamerPickup = () => weaponPickup(b => {
  const G = PAL.gun, S = PAL.gunLight, RED = 0xc0392b;
  for (const z of [-0.085, 0.085]) b.prism(8, 0.15, 0.36, -0.14, -0.02, z, RED, ALONG).prism(8, 0.08, 0.04, 0.06, -0.02, z, 0x8a2a20, ALONG);
  b.box(0.06, 0.03, 0.26, -0.14, 0.06, 0, G)                                               // the strap that holds the tanks together
    .prism(8, 0.07, 0.52, 0.2, 0.07, 0, G, ALONG).prism(8, 0.11, 0.1, 0.48, 0.07, 0, S, ALONG) // the pipe and its nozzle
    .prism(6, 0.09, 0.12, 0.59, 0.07, 0, PAL.fire[1], { ...ALONG, tx: 0.2, tz: 0.2 })        // the pilot flame
    .box(0.05, 0.12, 0.05, 0.12, -0.02, 0, G);                                             // the grip
}, false);
/** The petrol bomb: a green bottle lying on its side, a white rag in its neck, the rag alight. */
const molotovPickup = () => weaponPickup(b => {
  const GLASS = 0x3f7a4a;
  b.prism(8, 0.19, 0.3, -0.08, 0, 0, GLASS, ALONG).prism(8, 0.19, 0.06, 0.1, 0, 0, GLASS, { ...ALONG, tx: 0.45, tz: 0.45 }) // the body and its shoulder
    .prism(8, 0.08, 0.12, 0.18, 0, 0, GLASS, ALONG)                                        // the neck
    .box(0.22, 0.012, 0.2, -0.08, 0.096, 0, 0xe8dcc0)                                      // a label
    .box(0.1, 0.06, 0.06, 0.28, 0.01, 0, 0xf5f1e6).box(0.07, 0.09, 0.05, 0.34, 0.05, 0, 0xf5f1e6, { rz: 0.5 }) // the rag
    .prism(6, 0.09, 0.14, 0.38, 0.14, 0, PAL.fire[1], { tx: 0.2, tz: 0.2 }).prism(6, 0.05, 0.08, 0.38, 0.13, 0, PAL.fire[0], { tx: 0.2, tz: 0.2 }); // its flame
}, false);
/** The grenade: a fat green egg cut into squares, a steel cap and lever on top, a red ring through the pin. */
const grenadePickup = () => weaponPickup(b => {
  const GREEN = 0x35502a, DARK = 0x243a1c, S = PAL.gunLight;
  b.prism(8, 0.3, 0.2, 0, 0.02, 0, GREEN).prism(8, 0.3, 0.07, 0, 0.155, 0, GREEN, { tx: 0.6, tz: 0.6 }).prism(8, 0.18, 0.07, 0, -0.115, 0, GREEN, { tx: 1.66, tz: 1.66 });
  for (const y of [-0.03, 0.06]) b.prism(8, 0.31, 0.012, 0, y, 0, DARK);                    // the grooves round it
  for (let i = 0; i < 4; i++) b.box(0.012, 0.2, 0.31, 0, 0.02, 0, DARK, { ry: (i * Math.PI) / 4 }); // and down it
  b.prism(8, 0.11, 0.07, 0, 0.225, 0, S).box(0.05, 0.02, 0.26, 0, 0.27, 0.08, S).box(0.05, 0.16, 0.02, 0, 0.19, 0.2, S) // the cap, and the lever over and down one side
    .box(0.1, 0.02, 0.1, -0.11, 0.24, 0, 0xd22b2b);                                        // the ring
}, false);
/** The shock gun: a blue body wound with three brass coils, two prongs at the front with a pale spark between their tips. */
const electroPickup = () => weaponPickup(b => {
  const BLUE = 0x2f5f8a, S = PAL.gunLight, G = PAL.gun;
  b.box(0.42, 0.16, 0.12, 0, 0.01, 0, BLUE);
  for (const x of [-0.1, 0.02, 0.14]) b.box(0.06, 0.2, 0.16, x, 0.01, 0, PAL.brass);
  for (const y of [-0.045, 0.065]) b.box(0.24, 0.035, 0.035, 0.32, y, 0, S);
  b.box(0.04, 0.15, 0.04, 0.45, 0.01, 0, 0x9fe8ff)                                          // the spark
    .box(0.09, 0.18, 0.07, -0.1, -0.15, 0, G, { rz: -0.25 }).box(0.1, 0.1, 0.1, -0.25, 0.02, 0, G); // the grip, and a battery at the back
}, true);
/** The submachine gun: a short black body, a long steel magazine straight down from it, a wire stock folded out behind. */
const smgPickup = () => weaponPickup(b => {
  const G = PAL.gun, S = PAL.gunLight, W = 0.08;
  b.box(0.46, 0.13, W, 0, 0, 0, G)                                                         // the body
    .box(0.2, 0.05, 0.05, 0.32, 0.02, 0, S).box(0.05, 0.08, 0.07, 0.43, 0.02, 0, G)        // the barrel and its muzzle
    .box(0.09, 0.3, 0.06, 0.07, -0.2, 0, S, { rz: 0.12 })                                  // the magazine
    .box(0.08, 0.17, 0.07, -0.13, -0.13, 0, G, { rz: -0.3 })                               // the grip
    .box(0.3, 0.03, 0.03, -0.37, 0.045, 0, S).box(0.3, 0.03, 0.03, -0.37, -0.045, 0, S).box(0.035, 0.15, 0.05, -0.53, 0, 0, S) // the stock: two wires and a butt plate
    .box(0.04, 0.04, 0.03, 0.18, 0.085, 0, S).box(0.04, 0.05, 0.03, -0.18, 0.09, 0, S);    // the sights
}, true);

export function makePickup(type: number): PickupArt {
  // every weapon is shown as itself (the numbers are sim/data/weapons.ts Wp)
  const own = [pistolPickup, smgPickup, shotgunPickup, rocketPickup, flamerPickup, molotovPickup, grenadePickup, electroPickup][type];
  if (own) return own();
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
