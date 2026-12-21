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
/** The flamethrower: a long black lance with a steel shroud and a flared nozzle, a big flame at its tip, and a fat red fuel tank with a yellow band slung under it. */
const flamerPickup = () => weaponPickup(b => {
  const G = PAL.gun, S = PAL.gunLight, RED = 0xc0392b, BACK = { rz: Math.PI / 2 };
  b.box(0.3, 0.11, 0.09, -0.28, 0.05, 0, G).prism(8, 0.06, 0.5, 0.05, 0.06, 0, G, ALONG)       // the body, and the lance out of it
    .prism(8, 0.1, 0.2, 0.3, 0.06, 0, S, ALONG).prism(8, 0.1, 0.07, 0.435, 0.06, 0, G, { ...ALONG, tx: 1.5, tz: 1.5 }) // the shroud and the flared nozzle
    .prism(6, 0.15, 0.22, 0.58, 0.06, 0, PAL.fire[1], { ...ALONG, tx: 0.15, tz: 0.15 })        // the flame
    .prism(8, 0.2, 0.34, -0.02, -0.12, 0, RED, ALONG)                                       // the tank, with a dome at each end
    .prism(8, 0.2, 0.05, 0.175, -0.12, 0, RED, { ...ALONG, tx: 0.5, tz: 0.5 }).prism(8, 0.2, 0.05, -0.215, -0.12, 0, RED, { ...BACK, tx: 0.5, tz: 0.5 })
    .prism(8, 0.212, 0.05, -0.02, -0.12, 0, 0xf1c40f, ALONG)                                // its yellow band
    .box(0.04, 0.09, 0.04, 0.1, -0.005, 0, S)                                               // the feed from tank to lance
    .box(0.08, 0.17, 0.07, -0.36, -0.08, 0, G, { rz: -0.25 });                              // the grip
}, true);
/** The petrol bomb: a green bottle lying on its side, a white rag in its neck, the rag alight. */
const molotovPickup = () => weaponPickup(b => {
  const GLASS = 0x3f7a4a;
  b.prism(8, 0.19, 0.3, -0.08, 0, 0, GLASS, ALONG).prism(8, 0.19, 0.06, 0.1, 0, 0, GLASS, { ...ALONG, tx: 0.45, tz: 0.45 }) // the body and its shoulder
    .prism(8, 0.08, 0.12, 0.18, 0, 0, GLASS, ALONG)                                        // the neck
    .prism(8, 0.2, 0.17, -0.08, 0, 0, 0xe8dcc0, ALONG)                                       // a label, wrapped round the bottle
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

/**
 * Anything that is not a hand weapon, shown as itself: turning over a dark steel plate with an edge in its family's colour (a car item's
 * plate is the larger). `still` is built on the plate itself and does not turn; `flat` lays an upright shape on its back, so that its
 * outline is what is seen from above.
 */
/** A steel ammunition case for the car items to hang over: olive drab, a darker ribbed lid, steel corners, latches and end handles. Returns its height. */
function ammoCase(c: Build): number {
  const OLIVE = 0x4b5a2a, LID = 0x39451f, STEEL = 0x8d99a6, L = 0.9, D = 0.56, H = 0.24;
  c.box(L, H, D, 0, H / 2, 0, OLIVE).box(L + 0.03, 0.05, D + 0.03, 0, H + 0.025, 0, LID);
  for (const x of [-0.28, 0, 0.28]) c.box(0.05, 0.014, D - 0.06, x, H + 0.057, 0, OLIVE);                                         // the ribs on the lid
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) c.box(0.06, H, 0.06, sx * (L / 2 - 0.022), H / 2, sz * (D / 2 - 0.022), STEEL)                      // a corner
      .box(0.06, 0.09, 0.014, sx * 0.2, H - 0.02, sz * (D / 2 + 0.014), STEEL);                                                  // a latch
    c.box(0.014, 0.03, 0.2, sx * (L / 2 + 0.014), 0.17, 0, STEEL);                                                               // a handle
  }
  return H + 0.064;
}
function platePickup(type: number, build: (b: Build) => void, o: { still?: (b: Build) => void; flat?: boolean; crate?: boolean; wood?: boolean } = {}): PickupArt {
  const g = new THREE.Group(), box = new THREE.Group(), s = type >= 20 ? 0.8 : 0.6, col = familyColor(type);
  const base = new Build();
  let top = 0.07, woodTris = 0;
  if (o.crate) top = ammoCase(base);
  else if (o.wood) { const n = { tris: 0 }; g.add(weaponCrate(n)); top = 0.26; woodTris = n.tris; } // (the same wooden crate the weapons hang over)
  else base.box(s + 0.08, 0.04, s + 0.08, 0, 0.02, 0, col).box(s, 0.05, s, 0, 0.045, 0, 0x0f1826);
  if (o.still) o.still(base);
  if (base.tris) g.add(base.mesh());
  const b = new Build(); build(b);
  const m = b.mesh(); m.position.y = top + 0.13;
  if (o.flat) m.rotation.x = -Math.PI / 2;
  box.add(m); g.add(box);
  return { group: g, box, tris: base.tris + b.tris + woodTris };
}
const carPickup = (build: (b: Build) => void, still?: (b: Build) => void, crate = false) => platePickup(20, build, { still, crate });
/** Health: a white first-aid case with a red cross on its lid, a grey handle and two clasps on the front. */
const healthPickup = () => platePickup(10, b => {
  const WHITE = 0xf5f1e6, RED = 0xd22b2b, GREY = 0x8d99a6;
  b.box(0.46, 0.2, 0.34, 0, 0.1, 0, WHITE).box(0.47, 0.02, 0.35, 0, 0.13, 0, GREY)            // the case, and the line where it opens
    .box(0.26, 0.012, 0.085, 0, 0.206, 0, RED).box(0.085, 0.016, 0.26, 0, 0.208, 0, RED)    // the cross
    .box(0.16, 0.04, 0.035, 0, 0.15, 0.19, GREY);                                           // the handle
  for (const x of [-0.14, 0.14]) b.box(0.05, 0.06, 0.02, x, 0.13, 0.178, GREY);
}, { wood: true });
/**
 * Armour: a plate carrier standing up, empty: the inside shows dark down the neck and through the arm holes. The body narrows to the waist; three paler plates curve round the chest, a wide one covers the back
 * under a drag handle; padded straps over the shoulders with a paler pad on each; dark bands down the sides with a buckle; a belt with a
 * steel buckle and a pouch either side of it; a radio with its aerial on one shoulder.
 */
const armourPickup = () => platePickup(11, b => {
  const BLUE = 0x5d7c9c, PALE = 0x8fb0cc, DARK = 0x2c3e50, POUCH = 0x3d5166, STEEL = 0xc9d3dc, BLACK = 0x1c1f24;
  // an empty garment: a front and a back, a lower wall at each side under the arm, and the dark of the inside seen down the neck and through the arm holes
  for (const z of [-0.08, 0.08]) b.box(0.33, 0.34, 0.03, 0, 0.23, z, BLUE, { tx: 1.1 });
  b.box(0.3, 0.26, 0.13, 0, 0.19, 0, 0x141a22);
  for (const s of [-1, 1]) {
    b.box(0.03, 0.24, 0.13, s * 0.158, 0.18, 0, BLUE, { dx: s * 0.012 })                                                           // the side, up to the arm hole
      .box(0.1, 0.1, 0.03, s * 0.135, 0.445, 0.08, BLUE).box(0.1, 0.1, 0.03, s * 0.135, 0.445, -0.08, BLUE).box(0.1, 0.025, 0.19, s * 0.135, 0.5, 0, BLUE) // a strap: up the front, over the shoulder, down the back
      .box(0.14, 0.03, 0.2, s * 0.16, 0.522, 0, PALE, { rz: -s * 0.35 })                                                          // its pad
      .box(0.03, 0.2, 0.14, s * 0.19, 0.18, 0, DARK).box(0.02, 0.035, 0.05, s * 0.209, 0.22, 0, STEEL)                            // the band down the side, and its buckle
      .box(0.085, 0.09, 0.045, s * 0.11, 0.1, 0.116, POUCH).box(0.085, 0.022, 0.05, s * 0.11, 0.136, 0.116, DARK);               // a pouch and its flap
  }
  for (const k of [-1, 0, 1]) b.box(0.095, 0.19, 0.02, k * 0.092, 0.3, 0.102 - Math.abs(k) * 0.01, PALE, { ry: k * 0.3 });        // the chest plates
  b.box(0.25, 0.05, 0.016, 0, 0.17, 0.098, PALE, { tone: 0.88 })                                                                 // a lower plate
    .box(0.27, 0.24, 0.02, 0, 0.28, -0.105, PALE).box(0.1, 0.025, 0.03, 0, 0.425, -0.118, DARK)                                  // the back plate and the drag handle
    .box(0.14, 0.07, 0.03, 0, 0.44, -0.08, DARK)                                                                                // the collar at the back of the neck
    .box(0.37, 0.055, 0.215, 0, 0.055, 0, DARK).box(0.06, 0.04, 0.02, 0, 0.055, 0.115, STEEL)                                    // the belt and its buckle
    .box(0.045, 0.09, 0.035, 0.125, 0.39, 0.118, BLACK).box(0.01, 0.11, 0.01, 0.138, 0.49, 0.118, BLACK);                        // the radio and its aerial
}, { wood: true });
/**
 * Invulnerable: a gold shield standing on its point, curved like a real one: six upright boards, each turned a little further round than
 * the last and cut on the slant at the bottom so that together they come to the point. A darker rim shows behind them and along the top
 * and sides, a pale band runs across near the top, there is a round boss in the middle and a rivet at each side, and two
 * leather straps on the back.
 */
const invulnPickup = () => platePickup(12, b => {
  const RIM = 0xb8860b, GOLD = 0xf1c40f, PALE = 0xfff3a0, LEATHER = 0x5b3a1e, TOP = 0.5;
  const edge = [0, 0.075, 0.15, 0.225], bot = [0.02, 0.09, 0.18, 0.3], bend = 1.6, back = (x: number) => -0.8 * x * x;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (edge[i] + edge[i + 1]) / 2, z = back(x), h = TOP - bot[i], cut = bot[i + 1] - bot[i];
      // (upside down, so that the slanted end is the bottom one: the slant rises towards the shield's edge)
      const o = { rz: Math.PI, ry: bend * x, ...(s > 0 ? { dropBack: cut } : { drop: cut }) };
      b.box(0.079, h, 0.05, x, (TOP + bot[i]) / 2, z, GOLD, o).box(0.088, h + 0.03, 0.036, x, (TOP + bot[i] - 0.03) / 2, z - 0.014, RIM, o) // the board, and the rim behind it
        .box(0.082, 0.035, 0.066, x, TOP, z, RIM, { ry: bend * x })                                                               // the rim along the top
        .box(0.08, 0.045, 0.012, x, 0.43, z + 0.029, PALE, { ry: bend * x });                                                     // the band
    }
    b.box(0.026, 0.2, 0.066, s * 0.229, 0.4, back(0.225), RIM, { ry: bend * s * 0.19 })                                           // the rim down the side
      .box(0.028, 0.028, 0.02, s * 0.185, 0.35, back(0.185) + 0.03, RIM);                                                        // a rivet
  }
  b.prism(8, 0.15, 0.04, 0, 0.32, 0.036, RIM, { rx: Math.PI / 2 }) // the boss
    .box(0.17, 0.035, 0.02, 0, 0.38, -0.05, LEATHER).box(0.17, 0.035, 0.02, 0, 0.26, -0.05, LEATHER);                             // the straps
}, { wood: true });
/** Double damage: two big brass cartridges standing side by side, each with a copper bullet and a darker rim. */
const doublePickup = () => platePickup(14, b => {
  for (const x of [-0.11, 0.11]) b.prism(8, 0.17, 0.3, x, 0.15, 0, PAL.brass).prism(8, 0.19, 0.035, x, 0.0175, 0, 0xa67c00).prism(8, 0.17, 0.17, x, 0.385, 0, 0xb87333, { tx: 0.25, tz: 0.25 });
}, { wood: true });
/** Car guns: a pair of long barrels in steel jackets out of one black breech, on a post, an olive ammunition box at its side with a brass belt across. */
const carGunPickup = () => carPickup(b => {
  const G = PAL.gun, S = PAL.gunLight;
  b.prism(8, 0.14, 0.14, -0.08, -0.06, 0, S)                                                 // the post
    .box(0.28, 0.15, 0.34, -0.24, 0.09, 0, G).box(0.2, 0.012, 0.24, -0.24, 0.171, 0, 0x2a9d8f) // the breech, and a plate on it in the family's colour
    .box(0.2, 0.17, 0.15, -0.24, 0.085, 0.27, 0x5b6b2e).box(0.1, 0.03, 0.07, -0.24, 0.185, 0.17, PAL.brass); // the ammunition box and the belt
  for (const z of [-0.09, 0.09]) b.prism(8, 0.11, 0.26, 0.03, 0.09, z, S, ALONG).prism(8, 0.065, 0.3, 0.31, 0.09, z, G, ALONG).prism(8, 0.095, 0.06, 0.47, 0.09, z, G, ALONG); // jacket, barrel, muzzle
}, undefined, true);
/** A car mine: a wide dark disc with a yellow band round it, six studs on top and a red plunger in the middle. */
const carMinePickup = () => carPickup(b => {
  const STEEL = 0x3b4048;
  b.prism(12, 0.6, 0.11, 0, 0.055, 0, STEEL).prism(12, 0.6, 0.04, 0, 0.13, 0, 0x4a505a, { tx: 0.8, tz: 0.8 }) // the body and its shoulder
    .prism(12, 0.615, 0.035, 0, 0.055, 0, 0xd9a514)                                            // the band
    .prism(8, 0.17, 0.06, 0, 0.18, 0, 0xd22b2b);                                               // the plunger
  for (let i = 0; i < 6; i++) b.box(0.06, 0.035, 0.06, Math.cos(i * 1.047) * 0.17, 0.167, Math.sin(i * 1.047) * 0.17, 0x8d99a6, { ry: i * 1.047 });
}, undefined, true);
/** An oil slick: a black drum with two yellow hoops, on its side. */
const carOilPickup = () => carPickup(b => {
  b.prism(10, 0.34, 0.5, -0.06, 0.15, 0, 0x1f2933, ALONG)
    .prism(10, 0.36, 0.035, -0.2, 0.15, 0, 0xd9a514, ALONG).prism(10, 0.36, 0.035, 0.08, 0.15, 0, 0xd9a514, ALONG) // the hoops
    .prism(10, 0.27, 0.012, 0.196, 0.15, 0, 0x3b4048, ALONG).prism(8, 0.07, 0.03, 0.21, 0.24, 0, 0x8d99a6, ALONG); // the lid and its open bung
}, undefined, true);

export function makePickup(type: number): PickupArt {
  // every weapon is shown as itself (the numbers are sim/data/weapons.ts Wp)
  const own = [pistolPickup, smgPickup, shotgunPickup, rocketPickup, flamerPickup, molotovPickup, grenadePickup, electroPickup][type];
  if (own) return own();
  const other: Record<number, () => PickupArt> = { 10: healthPickup, 11: armourPickup, 12: invulnPickup, 14: doublePickup, 20: carGunPickup, 21: carMinePickup, 22: carOilPickup };
  if (other[type]) return other[type]();
  // (anything else: a low box with its picture on the lid)
  const s = 0.5, col = familyColor(type), g = new THREE.Group(), box = new THREE.Group();
  const b = new Build();
  b.box(s, 0.14, s, 0, 0.07, 0, 0x0f1826).box(s + 0.05, 0.035, s + 0.05, 0, 0.15, 0, col);
  box.add(b.mesh());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(s - 0.03, s - 0.03).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: iconTexture(PICKUP_PIC[type] ?? 'star', '#f3efe6') }));
  face.position.y = 0.172; box.add(face);
  g.add(box);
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
