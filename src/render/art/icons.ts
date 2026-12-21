// The picture set (docs/ART_REMAINING.md section 3.1): one set of flat pictures, drawn here
// in code, used on the weapon panel of the interface, on the top of every pickup box and in
// the kill messages. Each is a bold shape with a dark outline, two or three flat colours and
// a lighter stripe. Drawn in a square of 100 units, side on, pointing right.
import * as THREE from 'three';

type Pt = [number, number];
interface Op { k: 'p' | 'r' | 'c'; a: number[]; pts?: Pt[]; fill: string; bare?: boolean; dash?: boolean }
class Pic {
  ops: Op[] = [];
  /** A shape with corners at these points. */
  p(pts: Pt[], fill: string, bare = false) { this.ops.push({ k: 'p', a: [], pts, fill, bare }); return this; }
  /** A box, with rounded corners if r is given. */
  r(x: number, y: number, w: number, h: number, fill: string, r = 2, bare = false) { this.ops.push({ k: 'r', a: [x, y, w, h, r], fill, bare }); return this; }
  /** A disc. */
  c(x: number, y: number, rad: number, fill: string, bare = false) { this.ops.push({ k: 'c', a: [x, y, rad], fill, bare }); return this; }
  /** The last shape is drawn with a dotted outline and no dark edge. */
  dotted() { this.ops[this.ops.length - 1].dash = true; return this; }
}

const INK = '#12151b', STEEL = '#3b4048', DARK = '#262a31', LIGHT = '#8d99a6', WOOD = '#7a5230', HI = 'rgba(255,255,255,0.28)';

const DRAW: Record<string, (q: Pic) => void> = {
  pistol: q => q.p([[22, 50], [42, 50], [39, 78], [21, 78]], WOOD).r(44, 51, 12, 9, DARK, 3).r(16, 32, 62, 19, STEEL, 3).r(20, 35, 50, 4, HI, 2, true).r(72, 37, 10, 6, DARK, 1),
  smg: q => q.r(4, 38, 12, 9, DARK, 2).p([[42, 54], [56, 54], [53, 84], [39, 84]], DARK).p([[20, 54], [32, 54], [29, 72], [17, 72]], STEEL).r(66, 41, 24, 7, DARK, 1).r(14, 34, 54, 21, STEEL, 3).r(18, 37, 44, 4, HI, 2, true),
  shotgun: q => q.p([[2, 40], [28, 38], [28, 54], [2, 66]], WOOD).r(30, 37, 66, 8, STEEL, 2).r(52, 47, 26, 9, WOOD, 2).r(24, 36, 24, 18, DARK, 3).r(34, 39, 56, 2.5, HI, 1, true),
  // as the pickup is built: a flared dark exhaust, an olive tube with a sight over it and two grips under, a steel collar, a white band and a red warhead
  rocket: q => q.r(28, 54, 8, 15, DARK, 2).r(47, 54, 8, 18, DARK, 2).r(44, 25, 13, 12, LIGHT, 2).r(61, 28, 5, 9, LIGHT, 1).p([[3, 30], [14, 35], [14, 57], [3, 62]], '#2b2f17').p([[79, 37], [89, 38], [97, 46], [89, 54], [79, 55]], '#d22b2b').r(12, 36, 60, 20, '#5b6b2e', 3).r(20, 32, 18, 6, '#2b2f17', 2).r(68, 34, 7, 24, STEEL, 2).r(75, 37, 5, 18, '#f2efe6', 1).r(16, 40, 50, 4, HI, 2, true),
  // as the pickup is built: a long lance with a pale nozzle and a flame at its tip, a fat red tank with a yellow band slung under it
  flamer: q => q.p([[12, 46], [24, 46], [21, 68], [9, 68]], DARK).r(58, 46, 7, 12, LIGHT, 1).r(28, 54, 44, 24, '#c0392b', 11).r(46, 54, 7, 24, '#f1c40f', 1, true).r(33, 59, 34, 4, HI, 2, true).r(4, 34, 68, 13, STEEL, 3).r(8, 37, 58, 3, HI, 1, true).p([[70, 35], [80, 30], [80, 51], [70, 46]], LIGHT).p([[82, 31], [98, 34], [91, 41], [99, 50], [82, 50]], '#ff8a1f').p([[83, 36], [92, 38], [88, 41], [93, 46], [83, 46]], '#ffd166', true),
  molotov: q => q.p([[45, 26], [55, 26], [60, 10], [49, 15]], '#f5f1e6').p([[44, 14], [53, -2], [64, 12], [56, 20], [50, 12]], '#ff8a1f').r(43, 24, 14, 20, '#3f7a4a', 2).r(33, 40, 34, 50, '#3f7a4a', 8).r(38, 56, 24, 16, '#f5f1e6', 2, true).r(37, 44, 4, 40, HI, 2, true),
  grenade: q => q.c(30, 26, 9, '#d9a514').c(30, 26, 4.5, INK, true).p([[56, 22], [78, 32], [74, 58], [67, 55], [69, 38], [56, 32]], LIGHT).r(39, 20, 22, 16, LIGHT, 3).c(50, 60, 27, '#4f7a3a').r(48, 34, 3, 52, 'rgba(0,0,0,0.22)', 1, true).r(24, 58, 52, 3, 'rgba(0,0,0,0.22)', 1, true).c(40, 50, 7, HI, true),
  electro: q => q.p([[22, 56], [36, 56], [32, 78], [18, 78]], DARK).r(58, 34, 32, 6, LIGHT, 2).r(58, 54, 32, 6, LIGHT, 2).r(12, 34, 48, 26, '#2f5f8a', 6).r(30, 32, 5, 30, '#d9a514', 1, true).r(40, 32, 5, 30, '#d9a514', 1, true).p([[66, 42], [78, 45], [72, 47], [86, 52], [84, 54], [66, 49], [74, 46], [66, 44]], '#7fe3ff', true),
  health: q => q.r(37, 12, 26, 18, LIGHT, 5).r(43, 18, 14, 8, INK, 2, true).r(12, 26, 76, 58, '#f5f1e6', 9).r(43, 36, 14, 38, '#d22b2b', 2, true).r(31, 48, 38, 14, '#d22b2b', 2, true),
  armour: q => q.p([[26, 12], [40, 12], [50, 24], [60, 12], [74, 12], [86, 34], [77, 43], [77, 88], [23, 88], [23, 43], [14, 34]], '#5d7c9c').r(33, 48, 34, 30, '#8fb0cc', 4, true).r(33, 60, 34, 3, 'rgba(0,0,0,0.2)', 1, true),
  invuln: q => q.p([[50, 8], [86, 20], [82, 58], [50, 92], [18, 58], [14, 20]], '#f1c40f').p([[50, 20], [74, 28], [71, 55], [50, 78]], '#fff3a0', true),
  invis: q => q.c(50, 26, 15, 'rgba(201,182,236,0.45)').dotted().p([[30, 46], [70, 46], [76, 90], [24, 90]], 'rgba(201,182,236,0.45)').dotted(),
  double: q => { for (const x of [20, 54]) q.p([[x, 40], [x + 13, 12], [x + 26, 40]], '#b87333').r(x, 40, 26, 44, '#d9a514', 2).r(x, 76, 26, 10, '#a67c00', 2, true).r(x + 4, 42, 4, 32, HI, 2, true); },
  cargun: q => q.r(34, 62, 36, 18, STEEL, 3).r(26, 78, 52, 8, DARK, 2).r(22, 30, 72, 9, DARK, 2).r(22, 46, 72, 9, DARK, 2).r(10, 26, 28, 34, '#2a9d8f', 4).r(14, 30, 4, 26, HI, 2, true),
  mine: q => { q.c(50, 52, 36, STEEL); for (let i = 0; i < 6; i++) q.c(50 + Math.cos(i * 1.047) * 26, 52 + Math.sin(i * 1.047) * 26, 5, LIGHT, true); q.c(50, 52, 14, '#c0392b').c(46, 48, 4, HI, true); },
  oil: q => q.p([[58, 40], [84, 18], [91, 25], [70, 48]], LIGHT).r(26, 22, 24, 16, LIGHT, 5).r(31, 27, 14, 7, INK, 2, true).p([[20, 38], [66, 38], [72, 90], [14, 90]], '#2a9d8f').p([[26, 44], [32, 44], [29, 84], [22, 84]], HI, true).p([[88, 34], [94, 46], [88, 52], [82, 46]], INK),
  // for the interface
  star: q => q.p(starPts(50, 52, 44, 19), '#ffd23f'),
  starOff: q => q.p(starPts(50, 52, 44, 19), '#3a4252'),
  skull: q => q.r(34, 60, 32, 24, '#f3efe6', 4).c(50, 42, 32, '#f3efe6').c(38, 44, 9, INK, true).c(62, 44, 9, INK, true).p([[50, 54], [55, 64], [45, 64]], INK, true).r(42, 70, 3, 12, INK, 1, true).r(49, 70, 3, 12, INK, 1, true).r(56, 70, 3, 12, INK, 1, true),
  car: q => q.c(28, 70, 11, DARK).c(72, 70, 11, DARK).p([[26, 44], [36, 26], [66, 26], [78, 44]], '#8fb0cc').r(8, 42, 84, 26, '#ff6a2b', 7).r(14, 46, 70, 4, HI, 2, true),
  person: q => q.c(50, 24, 15, '#f3efe6').p([[30, 44], [70, 44], [76, 92], [24, 92]], '#f3efe6'),
  flag: q => q.r(22, 10, 7, 82, LIGHT, 2).p([[29, 14], [84, 28], [29, 50]], '#ff6a2b'),
  crown: q => q.p([[14, 76], [10, 30], [32, 50], [50, 20], [68, 50], [90, 30], [86, 76]], '#ffd23f').r(14, 70, 72, 12, '#d9a514', 2, true),
  heart: q => q.p([[50, 88], [12, 48], [12, 30], [26, 16], [40, 16], [50, 28], [60, 16], [74, 16], [88, 30], [88, 48]], '#ff5e5b').c(32, 34, 7, HI, true),
  shield: q => q.p([[50, 8], [86, 20], [82, 58], [50, 92], [18, 58], [14, 20]], '#5d7c9c').p([[50, 20], [74, 28], [71, 55], [50, 78]], '#8fb0cc', true),
  fire: q => q.p([[50, 6], [70, 36], [82, 30], [86, 62], [68, 92], [32, 92], [14, 62], [26, 34], [38, 46]], '#ff8a1f').p([[50, 44], [62, 62], [58, 84], [42, 84], [38, 64]], '#ffd166', true),
  water: q => q.p([[50, 8], [78, 54], [72, 80], [50, 92], [28, 80], [22, 54]], '#3a86ad').c(40, 62, 7, HI, true),
  fall: q => q.p([[50, 92], [22, 58], [40, 58], [40, 10], [60, 10], [60, 58], [78, 58]], '#f3efe6'),
};
function starPts(cx: number, cy: number, R: number, r: number): Pt[] { const o: Pt[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r : R; o.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); } return o; }

/** Which picture each of the game's pickup numbers uses (src/sim/data/weapons.ts: weapons 0 to 7, then PT). */
export const PICKUP_PIC: Record<number, string> = { 0: 'pistol', 1: 'smg', 2: 'shotgun', 3: 'rocket', 4: 'flamer', 5: 'molotov', 6: 'grenade', 7: 'electro', 10: 'health', 11: 'armour', 12: 'invuln', 13: 'invis', 14: 'double', 20: 'cargun', 21: 'mine', 22: 'oil' };
export const PICKUP_NAME: Record<number, string> = { 0: 'Pistol', 1: 'SMG', 2: 'Shotgun', 3: 'Rocket', 4: 'Flamer', 5: 'Molotov', 6: 'Grenade', 7: 'Electro', 10: 'Health', 11: 'Armour', 12: 'Invulnerable', 13: 'Invisible', 14: 'Double damage', 20: 'Car guns', 21: 'Car mines', 22: 'Oil slicks' };
/** The colour of a pickup's family: weapons pale yellow, health red, armour grey-blue, each power its own, car items teal. */
export function familyColor(t: number): number { return t < 8 ? 0xffe08a : t === 10 ? 0xef5350 : t === 11 ? 0x90a4ae : t === 12 ? 0xfff176 : t === 13 ? 0xb39ddb : t === 14 ? 0xf06292 : 0x4fd1c5; }
export const ICON_NAMES = Object.keys(DRAW);

function path(g: CanvasRenderingContext2D, o: Op) {
  g.beginPath();
  if (o.k === 'p') { o.pts!.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
  else if (o.k === 'r') { const [x, y, w, h, r] = o.a; g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
  else g.arc(o.a[0], o.a[1], o.a[2], 0, Math.PI * 2);
}

const cache = new Map<string, HTMLCanvasElement>();
/** One picture, on a clear ground, `size` pixels square. `back` paints a ground behind it (for a pickup's face). */
/** `halo` adds a pale edge outside the dark one, for use on a dark ground. */
export function icon(name: string, size = 128, back = '', halo = false): HTMLCanvasElement {
  const key = name + '|' + size + '|' + back + '|' + halo, hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!, q = new Pic();
  (DRAW[name] ?? DRAW.star)(q);
  if (back) { g.fillStyle = back; g.fillRect(0, 0, size, size); }
  // (with the pale edge the picture is drawn smaller, a margin of ten all round, so that the edge is never cut by the square)
  const k = halo ? 100 / 120 : 1;
  if (halo) g.translate(size * (1 - k) / 2, size * (1 - k) / 2);
  g.scale(size / 100 * k, size / 100 * k); g.lineJoin = 'round'; g.lineCap = 'round';
  // the dark edge first, round the whole outline, then the colours over it
  if (halo) { g.strokeStyle = '#f3efe6'; g.lineWidth = 15; for (const o of q.ops) if (!o.bare && !o.dash) { path(g, o); g.stroke(); } }
  g.strokeStyle = INK; g.lineWidth = 9;
  for (const o of q.ops) if (!o.bare && !o.dash) { path(g, o); g.stroke(); }
  for (const o of q.ops) { path(g, o); g.fillStyle = o.fill; g.fill(); if (o.dash) { g.setLineDash([5, 6]); g.lineWidth = 4; g.strokeStyle = '#e8defa'; g.stroke(); g.setLineDash([]); } }
  cache.set(key, c);
  return c;
}

const textures = new Map<string, THREE.CanvasTexture>();
export function iconTexture(name: string, back = ''): THREE.CanvasTexture {
  const key = name + '|' + back; let t = textures.get(key);
  if (!t) { t = new THREE.CanvasTexture(icon(name, 128, back)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; textures.set(key, t); }
  return t;
}
