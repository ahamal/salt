// The clothes of Kathmandu, as plain shapes hung on the same figure as everybody else (people.ts): skirts and long shirts, shawls, topis, hair worn long
// or shaved off, a basket on a strap. Each adds its boxes to the part of the body it moves with. The kinds of people who wear them: citizens.ts.
import type { Build } from './shapes';

export interface Dress {
  /** The size of the nose, 1 the middling one. */
  nose?: number;
  /** A skirt, a robe or the tail of a long shirt: its colour, how far it hangs from the waist, and the colour of its hem. It is two panels that open with the stride (see Figure). */
  skirt?: { col: number; len: number; hem?: number; /** Folds down the front; small marks printed on it; the bands of a married woman's apron, over the front; a second band above the hem. */ ring?: number; /** How much wider it is at the foot than a straight one. */ flare?: number; pleats?: boolean; print?: number; bands?: number[] };
  /** Cloth over the shoulders. robe: over the left and under the right. cape: a monk's, round both, its end thrown back over the left. scarf: across the front, its ends down the back. wrap: drawn round both shoulders. sari: from the right hip over the left shoulder, and down the back. neck: hung round the neck. */
  shawl?: { col: number; how: 'robe' | 'cape' | 'scarf' | 'wrap' | 'sari' | 'neck'; /** Its border. */ edge?: number };
  /** Dressed for Kathmandu: their colours take the light more strongly, and hair keeps clear of hats. */
  warm?: boolean;
  /** How tall and how broad, against everybody else's 1. */
  build?: [number, number];
  /** Open sandals, the straps in this colour, and the foot in them. */
  sandals?: number;
  /** The turned-up ends of the sleeves; a thick garland to the belly. */
  cuffs?: number; garland?: number;
  /** An open jacket or coat (its sleeves are the colour of `top`): what shows down the front of it, and a tie. */
  shirt?: number; tie?: number;
  /** Dark glasses, on the eyes or pushed up into the hair. */
  shades?: 'on' | 'up';
  /** Shoes with a heel, in this colour; headphones round the neck; a small bag on the forearm. */
  heels?: number; headphones?: number; handbag?: number;
  /** A cloth over the hair, falling to the shoulders. */
  veil?: number;
  /** The small things: a shirt's collar; the line its front opens on; a pocket; bangles or a watch at the wrists; a red mark on the brow; a ring of gold at the ears; a bag on a strap across the body. */
  neck?: number; front?: number; pocket?: number; wrist?: number; tika?: number; ears?: number; satchel?: number;
  /** Skin where the sleeves would be: the right arm, or both arms and the chest. */
  bare?: 'right' | 'chest';
  /** Open down the front, so that the shirt shows as a stripe. */
  waistcoat?: number;
  belt?: number; /** A strap from the left shoulder to the belt; a buckle on the belt; brass bells hung all round it. */ strap?: number; buckle?: number; bells?: number;
  /** Cloths in coloured bands that hang from both arms, and open like wings when the arms go out. */
  wings?: number[]; beads?: number;
  /** Shaved, in a bun, down the back, in one plait, or in the ropes of a holy man, wound up on top; or done at a salon: long in waves, a high tail, a bob, swept up off the brow. */
  hairDo?: 'shaved' | 'bun' | 'long' | 'plait' | 'ropes' | 'waves' | 'pony' | 'bob' | 'quiff'; /** The colour of its ends, if they are dyed. */ tips?: number;
  /** Its colour: full, or a moustache alone. */
  beard?: number; moustache?: number;
  /** A mark down the forehead, on this ground. */
  tilak?: number; brow?: number;
  /** A dust mask; gloves; wooden pads on the palms. */
  mask?: number; gloves?: number; pads?: number;
  /** On the back: a porter's basket on a strap over the brow, or a trekker's tall rucksack. */
  load?: 'basket' | 'rucksack' | 'guitar'; loadCol?: number; /** What is heaped in the basket: oranges, or sacks. */ cargo?: 'sacks';
  /** In the right hand, standing on the ground. */
  staff?: StaffKind;
  /** Held before the chest in both hands or one, whatever the arms are doing (FigState.hands). */
  tool?: ToolKind;
}
export type StaffKind = 'trident' | 'cane' | 'stick' | 'broom' | 'rifle' | 'balloons' | 'flutes' | 'case';
export type ToolKind = 'phone' | 'coffee' | 'pot' | 'wheel' | 'plate' | 'drum' | 'sarangi' | 'shield' | 'notes' | 'ladle';
/** A nose: a wedge, narrow at the bridge and at its tip. `size`: 1 is the middling one. */
export const nose = (b: Build, size: number, skin: number) => b.box(0.034 * size, 0.056 * size, 0.042 * size, 0.087 + 0.017 * size, 0.055 + 0.028 * size, 0, skin, { tx: 0.2, tz: 0.4, dx: -0.012 * size, nose: 0.55 });

/** A topi: a stiff cap with no brim, its top pinched to a ridge a little to one side; round its foot a woven strip, with small diamonds in the cloth and not on it. */
export function topi(b: Build, col: number, mark: number) {
  b.box(0.21, 0.09, 0.206, -0.002, 0.262, 0, col, { tx: 0.92, tz: 0.6, dz: -0.014 }).box(0.2, 0.05, 0.196, -0.002, 0.212, 0, col);
  // (each strip is a plain flat band: the marks stand out from it by no more than is needed to be seen)
  const T = 0.012, at = 0.1055; for (const s of [-1, 1]) {
    b.box(0.2, 0.046, T, -0.002, 0.211, s * (at - T / 2 - 0.001), mark).box(T, 0.046, 0.2, s * (at - T / 2 + 0.002) - 0.002, 0.211, 0, mark);
    for (const q of [-0.07, -0.023, 0.024, 0.071]) b.box(0.021, 0.021, T, q - 0.002, 0.211, s * (at - T / 2 + 0.0035), col, { rz: Math.PI / 4 }).box(T, 0.021, 0.021, s * (at - T / 2 + 0.0065) - 0.002, 0.211, q, col, { rx: Math.PI / 4 });
  }
}

/** What goes on the chest. (Its own box is 0.2 deep and 0.34 wide at the shoulders, 0.18 by 0.3 at the waist, 0.22 high.) */
export function onChest(b: Build, k: Dress, top: number, skin: number) {
  const w = k.shawl;
  if (k.waistcoat !== undefined) {
    b.box(0.03, 0.235, 0.305, -0.093, 0.105, 0, k.waistcoat, { tz: 1.1 });
    for (const s of [-1, 1]) b.box(0.025, 0.225, 0.11, 0.096, 0.103, s * 0.1, k.waistcoat, { tz: 1.08, dz: s * 0.008 }).box(0.19, 0.13, 0.02, 0, 0.053, s * 0.153, k.waistcoat, { dz: s * 0.01 }).box(0.205, 0.016, 0.1, 0, 0.224, s * 0.115, k.waistcoat);
  }
  if (w?.how === 'robe') {
    // over the left shoulder in a thick fold, down across the chest to the right hip, the same behind; its end hangs at the back
    b.box(0.25, 0.06, 0.15, -0.005, 0.235, -0.12, w.col, { tx: 0.8, tz: 0.9 });
    for (const s of [-1, 1]) b.box(0.03, 0.12, 0.38, s * 0.105, 0.12, 0.01, w.col, { rx: 0.55 }).box(0.028, 0.15, 0.3, s * 0.1, 0.06, 0.0, w.col, { tone: 0.92 });
    b.box(0.19, 0.2, 0.05, 0, 0.12, -0.18, w.col).box(0.03, 0.3, 0.12, -0.125, 0.03, -0.1, w.col, { rz: -0.06, tone: 0.88 });
  }
  if (w?.how === 'cape') {
    b.box(0.27, 0.2, 0.47, 0, 0.145, 0, w.col, { tx: 0.8, tz: 0.74 }).box(0.2, 0.03, 0.2, 0, 0.243, 0, 0xe0a020, { tone: 0.95 });
    b.box(0.2, 0.07, 0.17, -0.015, 0.245, -0.13, w.col, { tz: 0.8 }).box(0.04, 0.34, 0.16, -0.142, 0.055, -0.1, w.col, { rz: -0.05, tone: 0.86 }).box(0.03, 0.07, 0.42, 0.132, 0.12, 0, w.col, { rx: 0.5, tone: 0.88 });
  }
  if (w?.how === 'sari') {
    for (const s of [-1, 1]) b.box(0.026, 0.1, 0.38, s * 0.106, 0.115, 0, w.col, { rx: 0.62 });
    b.box(0.24, 0.035, 0.11, 0, 0.232, -0.12, w.col).box(0.026, 0.42, 0.13, -0.126, -0.01, -0.1, w.col, { rz: -0.05, tone: 0.9 });
  }
  if (w?.how === 'scarf') {
    b.box(0.03, 0.055, 0.2, 0.108, 0.175, 0, w.col);
    for (const s of [-1, 1]) b.box(0.24, 0.03, 0.07, 0, 0.23, s * 0.11, w.col).box(0.026, 0.36, 0.08, -0.128, 0.045, s * 0.1, w.col, { rz: -0.07, tone: 0.92 });
  }
  if (w?.how === 'wrap') b.box(0.27, 0.15, 0.47, 0, 0.165, 0, w.col, { tx: 0.86, tz: 0.82 }).box(0.03, 0.15, 0.13, 0.125, 0.05, 0.03, w.col, { tone: 0.88 });
  if (w?.how === 'neck') { b.box(0.17, 0.035, 0.22, -0.01, 0.24, 0, w.col); for (const s of [-1, 1]) b.box(0.025, 0.2, 0.055, 0.112, 0.13, s * 0.075, w.col, { rz: 0.06 }); }
  if (w?.edge !== undefined) for (const s of [-1, 1]) if (w.how === 'sari') b.box(0.03, 0.022, 0.385, s * 0.109, 0.163, 0.026, w.edge, { rx: 0.62 }); else if (w.how === 'scarf') b.box(0.03, 0.025, 0.084, -0.142, -0.12, s * 0.1, w.edge, { rz: -0.07 }); else if (w.how === 'wrap') b.box(0.02, 0.02, 0.44, s * 0.128, 0.105, 0, w.edge);
  if (k.neck !== undefined) { b.box(0.13, 0.03, 0.16, 0.01, 0.226, 0, k.neck); for (const s of [-1, 1]) b.box(0.018, 0.045, 0.05, 0.106, 0.2, s * 0.04, k.neck, { rx: s * 0.7 }); }
  if (k.front !== undefined) b.box(0.014, 0.19, 0.018, 0.1, 0.1, 0, k.front, { dx: 0.008 });
  if (k.pocket !== undefined) b.box(0.014, 0.05, 0.065, 0.104, 0.14, -0.09, k.pocket);
  if (k.satchel !== undefined) { b.box(0.13, 0.13, 0.05, 0, -0.064, 0.196, k.satchel).box(0.135, 0.045, 0.056, 0, -0.014, 0.197, k.satchel, { tone: 0.8 }); for (const s of [-1, 1]) b.box(0.014, 0.028, 0.4, s * 0.112, 0.115, 0, k.satchel, { rx: -0.62, tone: 0.75 }); }
  if (k.belt !== undefined) b.box(0.226, k.strap === undefined ? 0.035 : 0.055, 0.332, 0, 0.022, 0, k.belt);
  if (k.strap !== undefined) for (const s of [-1, 1]) b.box(0.016, 0.034, 0.36, s * 0.104, 0.125, 0, k.strap, { rx: 0.6 });
  if (k.buckle !== undefined) b.box(0.02, 0.05, 0.05, 0.116, 0.022, 0, k.buckle);
  if (k.bells !== undefined) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.ball(0.06, 0.062, Math.cos(a) * 0.13, -0.018, Math.sin(a) * 0.185, k.bells, { tone: i % 2 ? 1 : 1.15 }).box(0.062, 0.01, 0.012, Math.cos(a) * 0.13, -0.034, Math.sin(a) * 0.185, 0x4a3a1c); }
  if (k.beads !== undefined) { for (const s of [-1, 1]) b.box(0.03, 0.15, 0.03, 0.118, 0.15, s * 0.05, k.beads, { rx: s * 0.45 }); b.box(0.03, 0.035, 0.05, 0.12, 0.08, 0, k.beads).box(0.16, 0.025, 0.2, 0, 0.235, 0, k.beads); }
  if (k.garland !== undefined) { b.box(0.18, 0.055, 0.25, 0, 0.243, 0, k.garland); for (const s of [-1, 1]) b.box(0.05, 0.22, 0.055, 0.118, 0.12, s * 0.075, k.garland, { rx: s * 0.18, tone: s > 0 ? 1 : 0.92 }); b.box(0.055, 0.06, 0.11, 0.125, 0.01, 0, k.garland).box(0.05, 0.05, 0.045, 0.125, -0.035, 0, 0xc8242e); }
  if (k.shirt !== undefined) {
    b.box(0.02, 0.2, 0.11, 0.094, 0.115, 0, k.shirt, { tz: 1.25, dx: 0.008 }); for (const s of [-1, 1]) b.box(0.016, 0.15, 0.034, 0.107, 0.145, s * 0.062, top, { rx: s * 0.24, tone: 0.82 });
    if (k.tie !== undefined) b.box(0.014, 0.15, 0.03, 0.111, 0.115, 0, k.tie, { tz: 0.6 }).box(0.018, 0.03, 0.032, 0.113, 0.2, 0, k.tie);
  }
  if (k.headphones !== undefined) { b.box(0.17, 0.028, 0.2, -0.015, 0.238, 0, k.headphones); for (const s of [-1, 1]) b.prism(6, 0.075, 0.035, 0.075, 0.236, s * 0.085, k.headphones, { rx: Math.PI / 2, tone: 1.2 }); }
  if (k.load === 'guitar') { const c = k.loadCol ?? 0x2f343c; b.box(0.09, 0.3, 0.26, -0.155, 0.02, 0, c, { tz: 0.7 }).box(0.085, 0.16, 0.2, -0.155, 0.22, 0, c, { tz: 0.8, tone: 1.12 }).box(0.06, 0.3, 0.075, -0.155, 0.43, 0, c); for (const s of [-1, 1]) b.box(0.02, 0.21, 0.035, 0.106, 0.12, s * 0.1, c, { tone: 0.8 }); }
  if (k.load === 'basket') {
    // wide at the mouth and narrow at the foot, woven in two tones, and full; the strap runs from its foot to the brow
    const c = k.loadCol ?? 0xb98a4e, x = -0.29;
    b.prism(8, 0.24, 0.5, x, 0.17, 0, c, { tx: 2, tz: 2, rz: 0.08 }).prism(8, 0.36, 0.03, x - 0.005, 0.17, 0, c, { rz: 0.08, tone: 0.7 }).prism(8, 0.49, 0.035, x - 0.022, 0.41, 0, c, { rz: 0.08, tone: 0.78 });
    if (k.cargo === 'sacks') b.box(0.3, 0.19, 0.2, x - 0.02, 0.5, -0.1, 0xe4dfd2, { rz: 0.1, ry: 0.15, tx: 0.86, tz: 0.8 }).box(0.3, 0.18, 0.2, x - 0.03, 0.49, 0.11, 0xd6cfbf, { rz: 0.05, ry: -0.1, tx: 0.86, tz: 0.8 }).box(0.28, 0.14, 0.24, x - 0.04, 0.63, 0.01, 0xece8dd, { rz: 0.1, tx: 0.84, tz: 0.8 });
    else b.lump(0.42, 0.22, x - 0.025, 0.45, 0, 0xd98a3a).lump(0.2, 0.16, x - 0.12, 0.5, 0.08, 0xe39a45).lump(0.2, 0.15, x + 0.06, 0.495, -0.09, 0xc9742c);
  }
  if (k.load === 'rucksack') {
    const c = k.loadCol ?? 0xd9532e;
    b.box(0.19, 0.42, 0.29, -0.195, 0.19, 0, c, { tx: 0.92, tz: 0.9 }).box(0.21, 0.09, 0.3, -0.195, 0.43, 0, c, { tx: 0.8, tz: 0.85, tone: 0.78 }).box(0.06, 0.16, 0.2, -0.31, 0.1, 0, c, { tone: 0.8 });
    for (const s of [-1, 1]) b.box(0.014, 0.36, 0.03, -0.295, 0.2, s * 0.07, 0xc9c2b2);                          // the two pale straps down its back
    b.prism(6, 0.07, 0.17, -0.2, 0.06, 0.165, 0x9fc4d8);                                                       // a bottle at its side
    for (const s of [-1, 1]) b.box(0.025, 0.21, 0.04, 0.108, 0.12, s * 0.095, 0x22252b).box(0.22, 0.02, 0.04, 0, 0.232, s * 0.095, 0x22252b);
  }
  if (k.bare === 'chest') b.box(0.016, 0.02, 0.2, 0.1, 0.135, 0, skin, { tone: 0.88 });
}

/** What goes on the head besides a hat: hair, a beard, a mask, a mark. (The head is a box 0.19 each way, its face to the front.) */
export function onHead(b: Build, k: Dress, hair: number, skin: number) {
  const h = k.hairDo;
  // (under a hat, only what shows below it)
  if (h === undefined && k.warm) { b.box(0.05, 0.12, 0.196, -0.083, 0.115, 0, hair).box(0.1, 0.06, 0.2, -0.035, 0.145, 0, hair); }
  if (h === 'shaved') b.box(0.196, 0.05, 0.196, -0.002, 0.185, 0, skin, { tone: 0.72, tx: 0.92, tz: 0.92 });
  else if (h) b.box(0.2, 0.045, 0.2, -0.002, 0.2025, 0, hair).box(0.05, 0.16, 0.2, -0.085, 0.12, 0, hair).box(0.12, 0.075, 0.202, -0.02, 0.155, 0, hair).box(0.03, 0.035, 0.2, 0.087, 0.19, 0, hair);
  if (h === 'bun') b.lump(0.13, 0.12, -0.14, 0.15, 0, hair);
  if (h === 'long') b.box(0.05, 0.22, 0.18, -0.105, 0.05, 0, hair, { rz: 0.1, tz: 1.08 });
  if (h === 'plait') b.box(0.05, 0.13, 0.07, -0.12, 0.07, 0, hair).box(0.045, 0.14, 0.055, -0.13, -0.06, 0, hair, { tone: 1.25 });
  const tip = k.tips ?? hair;
  if (h === 'waves') {
    // full, parted at one side, over both shoulders and half way down the back
    b.box(0.215, 0.05, 0.222, -0.004, 0.212, 0, hair, { tx: 0.86, tz: 0.86 }).box(0.075, 0.2, 0.245, -0.09, 0.095, 0, hair, { tz: 0.92 }).box(0.07, 0.14, 0.27, -0.112, -0.045, 0, tip, { tz: 0.94 }).box(0.055, 0.08, 0.2, -0.12, -0.13, 0, tip, { tz: 1.25, tone: 1.08 });
    for (const s of [-1, 1]) b.box(0.13, 0.16, 0.036, -0.015, 0.11, s * 0.112, hair).box(0.085, 0.15, 0.045, -0.02, -0.02, s * 0.125, tip, { dz: s * -0.008 }); b.box(0.03, 0.05, 0.13, 0.094, 0.185, -0.04, hair, { rx: 0.22 });
  }
  if (h === 'pony') b.box(0.055, 0.05, 0.06, -0.11, 0.205, 0, k.ears ?? 0xe8e4da).box(0.06, 0.16, 0.085, -0.155, 0.15, 0, hair, { rz: -0.45, tz: 0.9 }).box(0.05, 0.15, 0.07, -0.185, 0.02, 0, tip, { rz: -0.1 });
  if (h === 'bob') { b.box(0.08, 0.2, 0.235, -0.085, 0.09, 0, hair, { tz: 0.92 }); for (const s of [-1, 1]) b.box(0.14, 0.17, 0.034, 0.0, 0.095, s * 0.112, hair); b.box(0.03, 0.055, 0.2, 0.093, 0.178, 0, hair); }
  if (h === 'quiff') b.box(0.17, 0.06, 0.17, 0.012, 0.238, 0, hair, { dx: 0.02, tx: 0.86, tz: 0.8 }).box(0.06, 0.05, 0.16, 0.082, 0.245, 0, tip, { rz: 0.35, tz: 0.85 });
  if (h === 'ropes') {
    // wound into a knot on the crown, the rest hanging in ropes to the shoulders
    b.prism(8, 0.19, 0.08, -0.02, 0.25, 0, hair, { tone: 1.1 }).prism(8, 0.15, 0.07, -0.025, 0.315, 0, hair, { tone: 0.92 }).prism(6, 0.09, 0.05, -0.02, 0.37, 0, hair, { tone: 1.1 });
    for (const [x, z, l] of [[-0.1, -0.07, 0.24], [-0.115, 0, 0.27], [-0.1, 0.07, 0.24], [-0.03, 0.112, 0.2], [-0.03, -0.112, 0.2]]) b.box(0.045, l, 0.045, x, 0.15 - l / 2, z, hair, { tone: z ? 0.9 : 1.15 });
  }
  if (k.beard !== undefined) b.box(0.05, 0.1, 0.15, 0.09, 0.03, 0, k.beard, { tz: 1.15 }).box(0.045, 0.13, 0.08, 0.1, -0.06, 0, k.beard, { tone: 1.25, tz: 1.5 }).box(0.13, 0.06, 0.2, 0.035, 0.04, 0, k.beard);
  if (k.moustache !== undefined) b.box(0.02, 0.022, 0.09, 0.1, 0.06, 0, k.moustache);
  if (k.tilak !== undefined) b.box(0.012, k.brow ? 0.05 : 0.018, k.brow ? 0.17 : 0.13, 0.1, 0.145, 0, k.brow ?? 0xf2e6c8).box(0.014, 0.05, 0.025, 0.101, 0.145, 0, k.tilak);
  if (k.shades === 'on') b.box(0.022, 0.045, 0.17, 0.099, 0.118, 0, 0x23262e).box(0.026, 0.012, 0.176, 0.1, 0.142, 0, 0xd0a03a).box(0.11, 0.014, 0.202, 0.04, 0.128, 0, 0x23262e);
  if (k.shades === 'up') b.box(0.035, 0.04, 0.17, 0.07, 0.238, 0, 0x23262e, { rz: 0.7 }).box(0.09, 0.014, 0.214, 0.03, 0.222, 0, 0x23262e);
  if (k.tika !== undefined) b.box(0.012, 0.028, 0.022, 0.1, 0.14, 0, k.tika);
  if (k.ears !== undefined) for (const s of [-1, 1]) b.box(0.025, 0.035, 0.014, 0.012, 0.06, s * 0.104, k.ears);
  if (k.veil !== undefined) b.box(0.225, 0.06, 0.232, -0.012, 0.215, 0, k.veil, { tx: 0.8, tz: 0.8 }).box(0.06, 0.27, 0.25, -0.1, 0.06, 0, k.veil, { tz: 0.9, tone: 0.94 }).box(0.15, 0.2, 0.024, -0.035, 0.1, 0.112, k.veil).box(0.15, 0.2, 0.024, -0.035, 0.1, -0.112, k.veil);
  if (k.mask !== undefined) b.box(0.03, 0.08, 0.15, 0.093, 0.045, 0, k.mask, { tz: 0.95 }).box(0.12, 0.018, 0.2, 0.03, 0.065, 0, k.mask, { tone: 0.9 });
  if (k.load === 'basket') { b.box(0.03, 0.05, 0.206, 0.09, 0.2, 0, 0xc8c0a8); for (const s of [-1, 1]) b.box(0.27, 0.04, 0.014, -0.035, 0.175, s * 0.107, 0xc8c0a8, { rz: 0.16 }); }
}

/** What is in, or on, the right hand and the left (i 1 and 0). The hand is at 0.125 down the forearm. */
export function onHand(b: Build, k: Dress, i: number) {
  if (k.cuffs !== undefined) b.box(0.079, 0.03, 0.079, 0, -0.072, 0, k.cuffs);
  if (k.wrist !== undefined) b.box(0.092, 0.022, 0.092, 0, -0.083, 0, k.wrist);
  if (k.handbag !== undefined && i === 0) b.box(0.13, 0.1, 0.055, 0, -0.2, 0, k.handbag, { tx: 0.86 }).box(0.09, 0.09, 0.016, 0, -0.125, 0.052, k.handbag, { tone: 0.75 }).box(0.03, 0.02, 0.06, 0.0, -0.18, 0, 0xe0b03a);
  if (k.gloves !== undefined) b.box(0.084, 0.1, 0.084, 0, -0.11, 0, k.gloves);
  if (k.pads !== undefined) b.box(0.105, 0.14, 0.026, 0.01, -0.145, i ? -0.045 : 0.045, k.pads);
}
/** What stands on the ground in the right hand: a thing of its own, since it stays upright whatever the arm does. Its foot is at nought. */
export function staff(b: Build, kind: StaffKind) {
  const GOLD = 0xc9a13a, WOOD = 0x8a6540;
  switch (kind) {
    case 'trident':
      b.box(0.022, 1.02, 0.022, 0, 0.51, 0, 0x7a5a36).box(0.024, 0.024, 0.17, 0, 1.0, 0, GOLD).box(0.022, 0.2, 0.024, 0, 1.1, 0, GOLD);
      for (const s of [-1, 1]) b.box(0.022, 0.13, 0.022, 0, 1.065, s * 0.075, GOLD, { dz: s * 0.02 });
      b.box(0.03, 0.12, 0.05, -0.01, 0.9, 0.02, 0xc8282e); break;
    case 'cane': b.box(0.022, 0.62, 0.022, 0, 0.31, 0, 0xb98a4e).box(0.026, 0.06, 0.026, 0, 0.59, 0, 0x4a3526); break;
    case 'stick': b.box(0.024, 0.5, 0.024, 0, 0.25, 0, WOOD).box(0.09, 0.026, 0.028, -0.025, 0.505, 0, WOOD, { tone: 0.85 }); break;
    // a long bamboo handle and a fan of twigs
    case 'broom': b.box(0.022, 0.86, 0.022, 0, 0.62, 0, 0xc9a86a).box(0.05, 0.3, 0.24, 0, 0.15, 0, 0x9a7a44, { tx: 0.6, tz: 0.3 }).box(0.055, 0.03, 0.09, 0, 0.27, 0, 0xc8443a); break;
    case 'rifle': b.box(0.05, 0.3, 0.03, 0.005, 0.16, 0, 0x6b4a2e).box(0.03, 0.36, 0.028, 0, 0.47, 0, 0x3a3f45).box(0.045, 0.16, 0.034, 0, 0.36, 0, 0x7a5638).box(0.05, 0.06, 0.02, 0.04, 0.3, 0, 0x3a3f45); break;
    // round balloons, clear of one another, each with its knot and a string down to the hand
    case 'balloons': {
      const C = [0xe23b46, 0xf2b92c, 0x2f86d8, 0x3fae5c, 0xe8649c, 0xf07f2a, 0x8458c8], hand = 0.52;
      for (const [i, [x, y, z]] of [[0, 1.88, 0], [0.2, 1.74, 0.06], [-0.19, 1.75, 0.08], [0.03, 1.72, -0.2], [0.0, 1.68, 0.22], [0.21, 1.54, -0.12], [-0.2, 1.55, -0.13], [0.17, 1.50, 0.2], [-0.18, 1.50, 0.19]].entries()) {
        const c = C[i % 7]; b.lump(0.2, 0.225, x, y, z, c, { tx: 1.08, tz: 1.08 }).prism(6, 0.03, 0.02, x, y - 0.112, z, c, { tx: 0.4, tz: 0.4, tone: 0.85 });
        const h = y - 0.12 - hand; b.box(0.006, h, 0.006, 0, hand + h / 2, 0, 0xe8e2d4, { dx: x, dz: z }); }
      b.box(0.02, 0.05, 0.02, 0, hand, 0, 0xc9b48a);
      break; }
    // a cabin case standing on its wheels, its handle up
    case 'case': b.box(0.16, 0.38, 0.28, -0.02, 0.24, 0, 0x2a3a5a).box(0.166, 0.03, 0.286, -0.02, 0.16, 0, 0x3f5480).box(0.166, 0.03, 0.286, -0.02, 0.32, 0, 0x3f5480); for (const q of [-1, 1]) b.box(0.014, 0.2, 0.014, -0.02, 0.51, q * 0.07, 0xc9ced2).box(0.05, 0.05, 0.03, -0.02, 0.025, q * 0.1, 0x22252b); b.box(0.026, 0.026, 0.17, -0.02, 0.61, 0, 0x22252b); break;
    case 'flutes': b.box(0.03, 1.0, 0.03, 0, 0.5, 0, WOOD).lump(0.2, 0.34, 0, 0.98, 0, 0xb98a4e);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.86 + (i % 5) * 0.06; b.box(0.022, 0.3, 0.022, Math.cos(a) * 0.12, y, Math.sin(a) * 0.12, i % 3 ? 0xd9a860 : 0xc48d44, { rx: Math.sin(a) * 0.75, rz: -Math.cos(a) * 0.75 }); } break;
  }
}
/** Where a tool is held, in the chest's own frame, and where the right hand and the left go on it (null: left free). */
export const TOOL_AT: Record<ToolKind, { at: [number, number, number]; r: [number, number, number] | null; l: [number, number, number] | null }> = {
  phone: { at: [0.21, 0.2, 0.05], r: [0.2, 0.17, 0.06], l: null }, coffee: { at: [0.21, 0.13, 0.13], r: [0.19, 0.1, 0.14], l: null },
  pot: { at: [0.12, -0.06, 0.2], r: [0.14, 0.02, 0.2], l: null },
  wheel: { at: [0.2, 0.2, 0.17], r: [0.2, 0.1, 0.17], l: null }, plate: { at: [0.23, 0.1, 0], r: [0.21, 0.075, 0.09], l: [0.21, 0.075, -0.09] },
  drum: { at: [0.2, -0.03, 0], r: [0.19, 0.0, 0.25], l: [0.19, 0.0, -0.25] }, sarangi: { at: [0.17, 0.05, -0.08], r: [0.23, 0.02, 0.05], l: [0.17, 0.2, -0.1] },
  shield: { at: [0.23, 0.02, -0.1], r: null, l: [0.19, 0.08, -0.12] }, notes: { at: [0.19, 0.15, -0.14], r: null, l: [0.17, 0.1, -0.14] }, ladle: { at: [0.24, 0.04, 0.12], r: [0.2, 0.09, 0.12], l: null },
};
export function tool(b: Build, kind: ToolKind) {
  const GOLD = 0xd0982c;
  switch (kind) {
    case 'phone': b.box(0.014, 0.08, 0.045, 0, 0, 0, 0x2a2e36, { rz: 0.5 }).box(0.012, 0.066, 0.036, -0.008, 0.003, 0, 0xa8d8f4, { rz: 0.5 }); break;
    case 'coffee': b.prism(6, 0.06, 0.09, 0, 0, 0, 0xffffff, { tx: 1.2, tz: 1.2 }).prism(6, 0.078, 0.018, 0, 0.052, 0, 0x6b4a34).prism(6, 0.072, 0.035, 0, 0.002, 0, 0x2f6a60); break;
    // a brass water pot with a loop to carry it by
    case 'pot': b.prism(8, 0.13, 0.05, 0, -0.045, 0, 0xc49a42, { tx: 1.3, tz: 1.3 }).prism(8, 0.17, 0.06, 0, 0.01, 0, 0xc49a42, { tx: 0.6, tz: 0.6 }).prism(8, 0.12, 0.02, 0, 0.05, 0, 0xd8b25a); for (const s of [-1, 1]) b.box(0.014, 0.07, 0.014, 0, 0.085, s * 0.045, 0xa8802e, { dz: -s * 0.02 }); b.box(0.016, 0.014, 0.05, 0, 0.12, 0, 0xa8802e); break;
    case 'wheel': b.box(0.02, 0.17, 0.02, 0, -0.05, 0, 0x6b4a2e).prism(8, 0.09, 0.075, 0, 0.055, 0, GOLD).prism(8, 0.096, 0.016, 0, 0.055, 0, 0x8a4a2a).prism(6, 0.05, 0.03, 0, 0.105, 0, GOLD, { tx: 0.4, tz: 0.4 }).box(0.06, 0.02, 0.02, 0.07, 0.055, 0, 0x8a4a2a); break;
    case 'plate': b.prism(8, 0.22, 0.025, 0, 0, 0, 0xc98a3b).lump(0.08, 0.06, 0.03, 0.03, 0.04, 0xf28c1d).lump(0.07, 0.06, -0.04, 0.03, 0.02, 0xc8242e).lump(0.07, 0.05, 0.02, 0.03, -0.05, 0xf2ead8).box(0.025, 0.05, 0.025, -0.04, 0.035, -0.05, 0xffd27a); break;
    // a barrel slung across the belly, a skin at each end, laced
    case 'drum': b.prism(8, 0.29, 0.38, 0, 0, 0, 0x5a4238, { rx: Math.PI / 2 }); for (const s of [-1, 1]) b.prism(8, 0.27, 0.03, 0, 0, s * 0.195, 0xe4d2ac, { rx: Math.PI / 2 }).prism(8, 0.305, 0.03, 0, 0, s * 0.165, 0xcbb286, { rx: Math.PI / 2 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8, y = Math.cos(a) * 0.137, x = Math.sin(a) * 0.137; for (const s of [-1, 1]) b.box(0.016, 0.016, 0.31, x, y, 0, 0xcbb286, { ry: s * 0.16 * Math.cos(a), rx: s * 0.16 * Math.sin(a) }); } break;
    // pale carved wood, hollow and waisted, skin over the lower half, four pegs at the top
    case 'sarangi': b.box(0.06, 0.1, 0.12, 0, -0.1, 0, 0xc99a5a, { tz: 0.6 }).box(0.06, 0.09, 0.075, 0, -0.005, 0, 0xc99a5a, { tz: 1.4 }).box(0.04, 0.16, 0.042, 0, 0.12, 0, 0xb8854a).box(0.05, 0.06, 0.055, 0, 0.225, 0, 0xc99a5a).box(0.014, 0.08, 0.085, 0.034, -0.1, 0, 0xeee0c4).box(0.012, 0.06, 0.05, 0.034, -0.005, 0, 0x5a4030); for (const s of [-1, 1]) for (const y of [0.17, 0.205]) b.box(0.016, 0.016, 0.03, 0, y, s * 0.036, 0x7a5232); break;
    case 'shield': b.box(0.02, 0.56, 0.36, 0, 0, 0, 0x8c98a2).box(0.026, 0.09, 0.3, 0.002, 0.1, 0, 0x2a4a7a); for (const s of [-1, 1]) b.box(0.03, 0.57, 0.02, 0, 0, s * 0.18, 0x6f8797).box(0.03, 0.02, 0.37, 0, s * 0.28, 0, 0x6f8797); break;
    case 'notes': for (const [i, c] of [0x8fbf8a, 0xd98a6a, 0x9ab0d0].entries()) b.box(0.07, 0.05, 0.012, 0.01, 0.012 * i, (i - 1) * 0.018, c, { rx: (i - 1) * 0.35 }); break;
    case 'ladle': b.box(0.02, 0.2, 0.02, 0, 0, 0, 0xc9ced2).prism(6, 0.07, 0.035, 0.01, -0.1, 0, 0xc9ced2); break;
  }
}
/** The mask of the demon who dances, and his hair: a red face with great eyes, a broad nose and fangs, flames for brows, a gold crown; and round it a mane twice as wide as he is, in locks. */
export function lakheMask(b: Build) {
  const RED = 0xcf2420, DEEP = 0xa51a1c, GOLD = 0xe6b02e, WHITE = 0xe6e0d0, INK = 0x1c1512;
  // the face: full in the cheeks, narrower at the chin
  b.ball(0.3, 0.33, 0.06, 0.09, 0, RED).ball(0.13, 0.12, 0.155, 0.045, 0.082, RED, { tone: 1.08 }).ball(0.13, 0.12, 0.155, 0.045, -0.082, RED, { tone: 1.08 }).ball(0.15, 0.1, 0.14, -0.055, 0, RED);
  b.ball(0.085, 0.075, 0.215, 0.062, 0, GOLD).ball(0.055, 0.05, 0.208, 0.052, 0.036, GOLD).ball(0.055, 0.05, 0.208, 0.052, -0.036, GOLD).box(0.05, 0.075, 0.035, 0.195, 0.105, 0, RED, { tone: 1.1 });
  for (const s of [-1, 1]) {
    b.ball(0.092, 0.088, 0.178, 0.128, s * 0.068, WHITE).ball(0.044, 0.044, 0.213, 0.124, s * 0.064, INK).prism(10, 0.112, 0.014, 0.17, 0.128, s * 0.068, GOLD, { rz: Math.PI / 2, ry: s * -0.3 });
    // brows like flames, ears, a ring in each
    for (const [k, h] of [[0, 0.05], [1, 0.07], [2, 0.055]]) b.box(0.03, h, 0.036, 0.176 - k * 0.012, 0.192 + h * 0.2, s * (0.038 + k * 0.036), k === 1 ? 0xf0a024 : GOLD, { tz: 0.2, dz: s * 0.016 });
    b.box(0.045, 0.11, 0.045, 0.055, 0.075, s * 0.158, RED, { tone: 0.9, tz: 0.7 }).prism(8, 0.065, 0.016, 0.055, 0.0, s * 0.17, GOLD, { rx: Math.PI / 2 });
    // the fangs, down at the corners of the mouth, and a moustache curled up
    b.box(0.024, 0.06, 0.024, 0.196, -0.018, s * 0.058, WHITE, { rx: Math.PI, tx: 0.2, tz: 0.2 }).box(0.026, 0.024, 0.075, 0.203, 0.026, s * 0.068, INK, { rx: s * -0.35 });
  }
  b.ball(0.07, 0.055, 0.183, -0.012, 0, INK, { tz: 1.9 }).box(0.022, 0.02, 0.105, 0.21, 0.004, 0, WHITE).box(0.022, 0.016, 0.09, 0.205, -0.028, 0, WHITE).box(0.03, 0.014, 0.05, 0.215, -0.018, 0, 0xe0566a);
  // the crown: a band with stones in it, and five leaves of gold
  b.box(0.05, 0.05, 0.27, 0.13, 0.245, 0, GOLD).box(0.03, 0.02, 0.275, 0.148, 0.245, 0, DEEP); for (const [z, h] of [[-0.108, 0.075], [-0.056, 0.105], [0, 0.145], [0.056, 0.105], [0.108, 0.075]]) b.box(0.034, h, 0.05, 0.13, 0.262 + h / 2, z, GOLD, { tz: 0.15 }).ball(0.03, 0.03, 0.152, 0.285, z, z ? 0x2f86c8 : 0xe0303a);
  // the mane: a full cap of it, then locks in three rings, each lock tapering and hanging outwards
  b.ball(0.44, 0.34, -0.06, 0.17, 0, 0x8c1a20, { tx: 0.94, tz: 1.02 });
  for (const [ring, n, y, r, len, lean] of [[0, 11, 0.27, 0.15, 0.24, 0.95], [1, 13, 0.18, 0.2, 0.34, 0.5], [2, 11, 0.08, 0.19, 0.42, 0.24]] as const) for (let i = 0; i < n; i++) {
    const a = Math.PI + ((i + (ring % 2) * 0.5) / (n - 1) - 0.5) * (ring ? 4.1 : 4.6), c = Math.cos(a), s = Math.sin(a), l = len * (0.9 + ((i * 7 + ring * 3) % 5) * 0.05);
    // (hung from its thick end: turned over, so that the taper is at the foot, and swung out from the head)
    b.box(0.075, l, 0.085, c * (r + Math.sin(lean) * l * 0.4) - 0.05, y - Math.cos(lean) * l * 0.42, s * (r + Math.sin(lean) * l * 0.4) * 1.12, [0x9e1f24, 0xb52a2a, 0x861820][(i + ring) % 3], { rx: Math.PI - s * lean, rz: -c * lean, tx: 0.35, tz: 0.35 });
  }
}

/** One arm's share of the cloths that hang from the arms: in bands along its inner side, which is its lower side when it is held out, with a ragged edge. `i`: 1 the right arm. */
export function armCloth(b: Build, bands: number[], i: number, len: number) {
  const d = i ? -1 : 1, n = 4; for (let q = 0; q < n; q++) { const c = bands[q % bands.length], y = -(q + 0.5) * (len / n); b.box(0.022, len / n + 0.001, 0.17, -0.012, y, d * 0.115, c).box(0.02, 0.034, 0.034, -0.012, y, d * 0.202, c, { rx: Math.PI / 4, tone: 0.92 }); }
}
