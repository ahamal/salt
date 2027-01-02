// The ground of the game, and everything that lies on it or stands at its edges, drawn in the
// lab's style (src/render/art/ground.ts, street.ts): each surface with its own pattern, kerbs
// and border courses where two surfaces meet, the paint on the roads, covers and drains, the
// water with its quay walls and copings, the pier, the paint on ramps, the cover the map marks
// (stalls, planters, crates) and a little dressing for each quarter.
//
// buildWorld (worldmesh.ts) hands over the faces that belong here as it walks the blocks (top,
// side, hides); everything else is worked out from the map in finish(). All of it is merged:
// for each patch of the map, one mesh for each surface in it, one flat mesh and one solid one.
import * as THREE from 'three';
import { Shape, Mat, DIRX, DIRY, rampT, rampDir } from '../sim/world';
import type { GameMap } from '../sim/gamemap';
import { LanePt, TURN_STRAIGHT, TURN_RIGHT, TURN_LEFT } from '../sim/lanes';
import { CARS } from '../sim/data/vehicles';
import { SIZE as K } from '../sim/tuning'; // what is painted on the ground is sized to the people and cars that use it
import { PAL } from './art/palette';
import { Build } from './art/shapes';
import type { Steps } from './art/settle';
import type { GroundPatch } from '../map/groundplan';
import { plant } from './art/pots';
import { makeShrub, makeFlowerBed } from './art/ground';
import { makeProp } from './art/props';
import { makeMeter } from './art/street';

/** A car ramp's own colours: dark, so that the yellow painted on it shows. */
export const RAMP_TOP = 0x55585e, RAMP_SIDE = 0x4a4c52;

/** The colour of each surface (the lab's, art/ground.ts SURFACES). */
const COL: Record<number, number> = {
  [Mat.Dirt]: 0x6b5a45, [Mat.Road]: PAL.road, [Mat.Pavement]: PAL.pavement, [Mat.Grass]: PAL.grass, [Mat.Parking]: 0x4a4c52, [Mat.Alley]: 0x6d6a66,
  [Mat.Plaza]: 0xb5ab98, [Mat.Stairs]: 0x7a7f87, [Mat.Wood]: 0x8a6b45, [Mat.Ramp]: RAMP_TOP, [Mat.Sand]: PAL.sand, [Mat.Cobble]: 0x8b7d6b, [Mat.Gravel]: 0x9a958a,
  [Mat.MetalDeck]: 0x6f7b85, [Mat.RoofTar]: 0x3f4247, [Mat.RoofGravel]: 0x7d7a73, [Mat.Tile]: 0xa9573f, [Mat.Ballast]: 0x5e5a55,
  [Mat.Brick]: 0xb9704f, [Mat.Whitewash]: 0xf2efe6, [Mat.Gilt]: 0xc99a2e, [Mat.Timber]: 0x5a3b24, [Mat.Stone]: 0x9e958a, [Mat.Pool]: 0x3f8fb5,
};
/** The stone of a quay wall: not a block material, but drawn like one. */
const UNDER = 201, QUAY = 200, QUAY_COL = 0x9e958a, COPING = 0xb0a79c, QUAY_JOINT = 0x8a8177;
const PATTERN: Record<number, string> = {
  [Mat.Road]: 'road', [Mat.Pavement]: 'joints', [Mat.Parking]: 'bays', [Mat.Alley]: 'stain', [Mat.Plaza]: 'slabs', [Mat.Stone]: 'ashlar', [Mat.Cobble]: 'cobble',
  [Mat.Gravel]: 'speckle', [Mat.Dirt]: 'speckle', [Mat.Ballast]: 'speckle', [Mat.RoofGravel]: 'speckle', [Mat.Grass]: 'grass', [Mat.Sand]: 'sand',
  [Mat.Wood]: 'planks', [Mat.Timber]: 'planks', [Mat.MetalDeck]: 'plates', [Mat.Tile]: 'rows', [Mat.Gilt]: 'rows', [Mat.Brick]: 'courses', [Mat.Whitewash]: 'courses',
  [Mat.Pool]: 'pool', [QUAY]: 'quay',
};

/** How far road paint is faded towards the road's colour: 0 fresh, 1 gone. */
const PAINT_WEAR = 0.4;
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
const tone = (c: number, k: number) => (Math.min(255, Math.round(((c >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((c >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((c & 255) * k));
function rng(seed: number) { let s = (seed * 9301 + 49297) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
/** A number that depends only on the cell (and a salt): the same things in the same places every time. */
const hash = (x: number, y: number, salt = 0) => (Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663) ^ Math.imul(salt + 3, 83492791)) >>> 0;

/** One surface's picture, to be repeated over the ground: its colour and its pattern in thin lines. `tile` is how many blocks one copy covers. */
/** On a map whose ground is told in true shapes, so that what is laid here goes on from what Ason and Thamel lay for themselves: the asphalt of Thamel's streets, and the flagstones of the old town. */
const CITY: Record<number, number> = { [Mat.Alley]: 0x77787b, [Mat.Stone]: 0x9a907f, [Mat.Grass]: 0x77955a, [Mat.Dirt]: 0xa8956c };
function surfaceTexture(m: number, own?: number): { tex: THREE.Texture; tile: number } {
  const pat = PATTERN[m] ?? '', base = own ?? (m === QUAY ? QUAY_COL : COL[m] ?? 0x888888);
  const S = pat ? (pat === 'quay' ? 256 : 512) : 16, tile = pat === 'road' || pat === 'grass' || pat === 'sand' ? 8 : pat === 'quay' ? 2 : 4, u = S / tile;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!, r = rng(m * 31 + 7);
  const ink = (col: number, a = 1) => { g.globalAlpha = a; g.fillStyle = css(col); g.strokeStyle = css(col); };
  /** A rectangle, drawn again wherever it runs off an edge, so that the picture repeats without a seam. */
  const R = (x: number, y: number, w: number, h: number) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) if (x + ox < S && x + ox + w > 0 && y + oy < S && y + oy + h > 0) g.fillRect(x + ox, y + oy, w, h); };
  const blob = (x: number, y: number, rx: number, ry: number) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2); g.fill(); } };
  ink(base); g.fillRect(0, 0, S, S);
  switch (pat) {
    case 'road':
      for (let i = 0; i < 14; i++) { ink(r() < 0.5 ? PAL.roadPatchDark : PAL.roadPatchLight, 0.32); R(r() * S, r() * S, (0.5 + r() * 1.8) * u, (0.3 + r() * 0.9) * u); }
      for (let i = 0; i < 700; i++) { ink(r() < 0.5 ? tone(base, 1.18) : tone(base, 0.86), 0.5); R(r() * S, r() * S, 2, 2); }
      break;
    case 'joints':
      for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) { ink(tone(base, 0.975 + r() * 0.05)); g.fillRect(x * u, y * u, u, u); }
      ink(PAL.pavementLine); for (let i = 0; i < tile; i++) { R(i * u - 1.5, 0, 3, S); R(0, i * u - 1.5, S, 3); }
      break;
    case 'bays':
      for (let y = 0; y < tile; y += 2) for (let x = 0; x < tile; x += 2) { ink(tone(base, 0.96 + r() * 0.09)); g.fillRect(x * u, y * u, 2 * u, 2 * u); }
      for (let i = 0; i < 9; i++) { ink(tone(base, 0.8), 0.22); blob(r() * S, r() * S, (0.2 + r() * 0.5) * u, (0.15 + r() * 0.3) * u); }
      for (let i = 0; i < 500; i++) { ink(r() < 0.5 ? tone(base, 1.15) : tone(base, 0.88), 0.45); R(r() * S, r() * S, 2, 2); }
      ink(tone(base, 0.7)); for (let i = 0; i < tile; i += 2) { R(i * u - 2, 0, 4, S); R(0, i * u - 2, S, 4); }
      break;
    case 'stain':
      for (let i = 0; i < 14; i++) { ink(tone(base, 0.8 + r() * 0.1), 0.4); blob(r() * S, r() * S, (0.2 + r() * 0.5) * u, (0.15 + r() * 0.3) * u); }
      break;
    case 'slabs': {
      const k = u / 2;
      for (let y = 0; y < tile * 2; y++) for (let x = 0; x < tile * 2; x++) { ink(tone(base, 0.96 + r() * 0.08)); g.fillRect(x * k, y * k, k, k); }
      ink(tone(base, 0.82)); for (let i = 0; i < tile * 2; i++) { R(i * k - 1.5, 0, 3, S); R(0, i * k - 1.5, S, 3); }
      break;
    }
    case 'ashlar': {
      // flagstones a block long and half a block deep, each course set half a stone along from the last
      const k = u / 2;
      for (let y = 0; y < tile * 2; y++) for (let x = 0; x < tile; x++) { ink(tone(base, 0.93 + r() * 0.12)); R(x * u + (y % 2) * k, y * k, u, k); }
      ink(tone(base, 0.78)); for (let y = 0; y < tile * 2; y++) { R(0, y * k - 1.5, S, 3); for (let x = 0; x < tile; x++) R(x * u + (y % 2) * k - 1.5, y * k, 3, k); }
      break;
    }
    case 'cobble': {
      // small setts, a quarter of a block each, every row set half a stone along from the last
      const k = u / 4;
      ink(tone(base, 0.74)); g.fillRect(0, 0, S, S);
      for (let y = 0; y < tile * 4; y++) for (let x = 0; x < tile * 4; x++) { ink(tone(base, 0.9 + r() * 0.22)); R(x * k + (y % 2) * (k / 2) + 2, y * k + 2, k - 4, k - 4); }
      break;
    }
    case 'speckle': {
      const n = m === Mat.Dirt ? 500 : 1500;
      for (let i = 0; i < n; i++) { ink(r() < 0.5 ? tone(base, 1.12) : tone(base, 0.86), m === Mat.Dirt ? 0.5 : 0.85); const d = 3 + r() * 4; R(r() * S, r() * S, d, d); }
      break;
    }
    case 'grass':
      for (let i = 0; i < 30; i++) { ink(r() < 0.5 ? tone(base, 1.1) : tone(base, 0.9), 0.4); blob(r() * S, r() * S, (0.5 + r() * 0.9) * u, (0.4 + r() * 0.7) * u); }
      for (let i = 0; i < 520; i++) { ink(r() < 0.5 ? tone(base, 1.22) : tone(base, 0.8), 0.75); R(r() * S, r() * S, 2.5, 6 + r() * 6); }
      break;
    case 'sand':
      g.lineWidth = 2.5;
      for (let i = 0; i < 46; i++) {
        ink(tone(base, 0.9), 0.8);
        const x0 = r() * S, y0 = r() * S, len = (0.8 + r() * 1.8) * u, ph = r() * 6;
        for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { g.beginPath(); for (let t = 0; t <= len; t += 8) { const px = x0 + ox + t, py = y0 + oy + Math.sin(t / 22 + ph) * 5; if (t) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
      }
      for (let i = 0; i < 400; i++) { ink(r() < 0.5 ? tone(base, 1.08) : tone(base, 0.88), 0.6); R(r() * S, r() * S, 2.5, 2.5); }
      break;
    case 'planks': {
      // boards a quarter of a block wide, running east and west, with a dark gap between and their ends staggered
      const k = u / 4;
      for (let y = 0; y < tile * 4; y++) {
        ink(tone(base, 0.9 + r() * 0.18)); g.fillRect(0, y * k, S, k);
        ink(tone(base, 0.6));
        for (let n = 0; n < 2; n++) { const x = Math.floor(r() * tile * 4) * (u / 4) + u / 8; R(x - 1.5, y * k, 3, k); ink(tone(base, 0.5)); for (const d of [-7, 7]) for (const e of [0.28, 0.72]) R(x + d - 1.5, y * k + k * e - 1.5, 3, 3); ink(tone(base, 0.6)); }
      }
      ink(tone(base, 0.58)); for (let y = 0; y < tile * 4; y++) R(0, y * k - 2, S, 4);
      break;
    }
    case 'plates':
      ink(tone(base, 0.78)); for (let i = 0; i < tile; i++) { R(i * u - 2, 0, 4, S); R(0, i * u - 2, S, 4); }
      ink(tone(base, 1.2)); for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) for (const dx of [0.12, 0.5, 0.88]) for (const dy of [0.12, 0.5, 0.88]) if (dx !== 0.5 || dy !== 0.5) R((x + dx) * u - 2.5, (y + dy) * u - 2.5, 5, 5);
      break;
    case 'rows':
      ink(tone(base, 0.8)); for (let i = 0; i < tile * 4; i++) R(0, i * (u / 4) - 1.5, S, 3);
      break;
    case 'courses': {
      const k = u / 4;
      ink(tone(base, m === Mat.Whitewash ? 0.9 : 0.8));
      for (let y = 0; y < tile * 4; y++) { R(0, y * k - 1.5, S, 3); for (let x = 0; x < tile * 2; x++) R((x + (y % 2) * 0.5) * (u / 2) - 1, y * k, 2.5, k); }
      break;
    }
    case 'pool':
      for (let i = 0; i < 10; i++) { ink(0x8fc6e0, 0.9); R(r() * S, r() * S, (0.5 + r() * 0.5) * u, 5); }
      break;
    case 'quay': {
      // (u runs along the wall, v up it: the picture's top is the top of a wall two blocks high)
      const k = u / 2;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { ink(tone(base, 0.93 + r() * 0.1)); R(x * u + (y % 2) * k, y * k, u, k); }
      ink(QUAY_JOINT); for (let y = 0; y < 4; y++) { R(0, y * k - 1.5, S, 3); for (let x = 0; x < 2; x++) R(x * u + (y % 2) * k - 1.5, y * k, 3, k); }
      // the wet, weedy band just above the water, which stands half a block up an odd level
      ink(0x3f4a3a, 0.45); g.fillRect(0, S * 0.14, S, S * 0.11);
      break;
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // (grain with no grid to keep to is as fine as the people are small; joints, bays, slabs and boards stay on the blocks)
  return { tex, tile: ['road', 'stain', 'cobble', 'speckle', 'grass', 'sand'].includes(pat) ? tile * K : tile };
}

/** The faces of one surface: each corner carries where it is in the surface's picture, and a shade. */
class Surf {
  pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = [];
  /** Four corners in the scene's coordinates, anticlockwise seen from outside. */
  quad(p: number[][], uv: number[][], nx: number, ny: number, nz: number, k: number) {
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(p[i][0], p[i][1], p[i][2]); this.nor.push(nx, ny, nz); this.col.push(k, k, k); this.uv.push(uv[i][0], uv[i][1]); }
  }
  /** A level triangle, its corners on the map, at height z, the picture on it `t` blocks across. */
  flat(p: number[][], z: number, t: number) { for (const [x, y] of p) { this.pos.push(x, z, y); this.nor.push(0, 1, 0); this.col.push(1, 1, 1); this.uv.push(x / t, -y / t); } }
}

/** Flat things lying on the ground (paint, kerbs, borders, covers), for one patch of the map. Corners are given in the simulation's coordinates. */
class Flat {
  pos: number[] = []; col: number[] = [];
  private c = new THREE.Color(); private hex = -1;
  /** A triangle, turned to face up whichever way round its corners are given. */
  tri(a: number[], b: number[], c: number[], color: number) {
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) { const t = b; b = c; c = t; }
    if (color !== this.hex) { this.hex = color; this.c.setHex(color); }
    this.pos.push(a[0], a[2], a[1], b[0], b[2], b[1], c[0], c[2], c[1]);
    for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b);
  }
  quad(a: number[], b: number[], c: number[], d: number[], color: number) { this.tri(a, b, c, color); this.tri(a, c, d, color); }
  /** A rectangle lying square to the map at one height. */
  rect(x0: number, y0: number, x1: number, y1: number, z: number, color: number) { this.quad([x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z], color); }
}

/** Solid things standing on the ground (stalls, planters, crates, posts under a pier), for one patch of the map. */
class Bag {
  pos: number[] = []; col: number[] = [];
  private v = new THREE.Vector3();
  add(geo: THREE.BufferGeometry, m: THREE.Matrix4) {
    const p = geo.getAttribute('position'), c = geo.getAttribute('color');
    for (let i = 0; i < p.count; i++) { this.v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(this.v.x, this.v.y, this.v.z); this.col.push(c.getX(i), c.getY(i), c.getZ(i)); }
  }
}

const PATCH = 48;

export interface Ground {
  /** The top of a block of ground at (x, y), at height z, in material m, shaded by k. False: not drawn here (the caller draws it). */
  top(m: number, x: number, y: number, z: number, k: number): boolean;
  /** The side of a block of ground that faces (dx, dy). False: not drawn here. */
  side(m: number, x: number, y: number, l: number, dx: number, dy: number): boolean;
  /** Is this cell's block (and any edge round it) drawn here as a piece of cover, in place of the plain block? */
  hides(x: number, y: number, l: number): boolean;
  /** The cells (y * width + x) a bent road lies over: no kerb or border is drawn between two of them, or it would run across the road. */
  beneath: Set<number>;
  /** Build what belongs to no one patch of the map (the water, the horizon) into `group`. */
  finish(group: THREE.Group): void;
  /**
   * Build, in steps, everything here that lies in one patch of the map (x0 to x1, y0 to y1: the patches are PATCH blocks square), handing each mesh
   * to `place` with where it comes in the order things are drawn. The blocks of that patch and of the patches round it must have been
   * walked first, since a kerb is drawn by what lies on either side of it.
   */
  patch(x0: number, y0: number, x1: number, y1: number, place: (mesh: THREE.Mesh, order: number) => void): Steps;
  water: THREE.Mesh;
  update(time: number): void;
}

export function makeGround(map: GameMap, wrap: <T extends THREE.Material>(mat: T) => T): Ground {
  const w = map.world, W = w.w, H = w.h, LV = w.lv, G = w.ground;
  const surfs = new Map<number, Surf>(), flats = new Map<number, Flat>(), bags = new Map<number, Bag>();
  const patch = (x: number, y: number) => Math.max(0, Math.floor(x / PATCH)) + 1000 * Math.max(0, Math.floor(y / PATCH));
  /** The surface m where it lies in the patch round (x, y). */
  const surf = (m: number, x: number, y: number) => { const k = m * 1e6 + patch(x, y); let s = surfs.get(k); if (!s) surfs.set(k, s = new Surf()); return s; };
  /** The patch being built. Whatever is drawn while building it that falls in another is thrown away: that patch draws it for itself. */
  let cur = -1;
  const NO_FLAT: Flat = new (class extends Flat { tri() { /* thrown away */ } })(), NO_BAG: Bag = new (class extends Bag { add() { /* thrown away */ } })();
  const flatAt = (x: number, y: number) => { const k = patch(x, y); if (k !== cur) return NO_FLAT; let f = flats.get(k); if (!f) flats.set(k, f = new Flat()); return f; };
  const bagAt = (x: number, y: number) => { const k = patch(x, y); if (k !== cur) return NO_BAG; let f = bags.get(k); if (!f) bags.set(k, f = new Bag()); return f; };
  // (made once, and used by every patch)
  let armsMemo: number[][] | null = null, shrubsMemo: THREE.BufferGeometry[] | null = null, crateMemo: THREE.BufferGeometry | null = null, bedMemo: THREE.BufferGeometry | null = null, meterMemo: THREE.BufferGeometry | null = null;
  const surfMat = new Map<number, THREE.Material>();
  /** The rectangle each bent lane keeps within. */
  const laneBox = new Map<number, number[]>();
  let flatMat: THREE.Material | null = null, solidMat: THREE.Material | null = null;
  const tiles = new Map<number, { tex: THREE.Texture; tile: number }>();
  const picture = (m: number) => { let t = tiles.get(m); if (!t) tiles.set(m, t = surfaceTexture(m, shaped ? CITY[m] : undefined)); return t; };
  /** What each block's top is paved in, where it was drawn here (0: not). */
  const tops = new Uint8Array(w.shape.length);
  /** The ground in its true shapes, where the map carries them (map/groundplan.ts), by patch: then no block's own top or side is drawn at street level. */
  const shapes = new Map<number, GroundPatch>(); for (const z of w.zones) if (z.type === 'deco' && z.params?.kind === 'ground') shapes.set(patch(z.x0, z.y0), JSON.parse(z.params.data as string) as GroundPatch);
  const shaped = shapes.size > 0;
  const tarred = (x: number, y: number) => w.inb(Math.floor(x), Math.floor(y)) && w.mat[w.idx(Math.floor(x), Math.floor(y), G - 1)] === Mat.Road;
  const topM = (x: number, y: number, l: number) => (x < 0 || y < 0 || x >= W || y >= H || l < 0 || l >= LV ? 0 : tops[w.idx(x, y, l)]);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  /** Stand something built in the lab's way (x forward, y up) on the map at (x, y), its foot at height z, turned by ry and sized by k. */
  const put = (o: Build | THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, k = 1) => {
    m4.compose(p3.set(x, z, y), q4.setFromAxisAngle(UP, ry), s3.set(k, k, k));
    bagAt(x, y).add(o instanceof Build ? o.geometry() : o, m4);
  };
  const geoOf = (o: THREE.Object3D) => { let g: THREE.BufferGeometry | null = null; o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && !g) g = m.geometry; }); return g!; };

  // ---------------------------------------------------------------- cover the map marks: these cells are drawn whole, below
  // A map whose objects are all placed by hand says so with a 'manual' zone: then nothing is sprinkled on the ground here
  // (covers, drains, stains, shrubs, flower beds, towels, parasols, meters, mooring posts, chevrons on steps, the compass rose).
  const manual = w.zones.some(z => z.type === 'deco' && z.params?.kind === 'manual');
  const covers = w.zones.filter(z => z.type === 'deco' && z.params && z.params.kind === 'cover' && (z.params.art === 'stall' || z.params.art === 'planter' || z.params.art === 'crate'));
  const hidden = new Set<number>(), beneath = new Set<number>();
  for (const z of covers) for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) if (w.inb(x, y)) hidden.add(w.idx(x, y, z.l0));

  const isWater = (x: number, y: number) => { if (!w.inb(x, y)) return true; const l = w.topLevel(x, y); return l < 0 || w.mat[w.idx(x, y, l)] === Mat.Water; };
  const NOT_MINE = new Set<number>([Mat.None, Mat.Wall, Mat.Container, Mat.Tree, Mat.Water, Mat.GlassPane, Mat.GrateMesh]);
  const EARTH = new Set<number>([Mat.Grass, Mat.Dirt, Mat.Sand]);

  const top = (m: number, x: number, y: number, z: number, k: number) => {
    if (shaped && z === G) return true;
    if (NOT_MINE.has(m)) return false;
    // (the bed of the sea and of the canal lies under the water, which hides it: nothing is drawn there)
    if (Number.isInteger(z) && z < LV && w.inb(x, y)) { const a = w.idx(x, y, z); if (w.shape[a] === Shape.Slab && w.mat[a] === Mat.Water) return true; }
    // grass mown in stripes two blocks wide
    if (m === Mat.Grass) k *= (x >> 1) % 2 ? 1.05 : 0.95;
    const t = picture(m).tile;
    // (the picture's left is west and its top is north)
    surf(m, x, y).quad([[x, z, y], [x, z, y + 1], [x + 1, z, y + 1], [x + 1, z, y]], [[x / t, -y / t], [x / t, -(y + 1) / t], [(x + 1) / t, -(y + 1) / t], [(x + 1) / t, -y / t]], 0, 1, 0, k);
    if (Number.isInteger(z) && z >= 1) tops[w.idx(x, y, z - 1)] = m;
    return true;
  };

  /** Iron rings in the quay walls, to be set once the walls are known. */
  const rings: number[][] = [];
  const side = (m: number, x: number, y: number, l: number, dx: number, dy: number) => {
    // only the banks: ground at or below the level of the street, in something that would be walled
    if (shaped && l <= G - 1) return true;
    if (l < 1 || l > G - 1 || NOT_MINE.has(m) || EARTH.has(m)) return false;
    const nx = x + dx, ny = y + dy, wet = isWater(nx, ny);
    if (m === Mat.Wood && wet) return true; // a pier: open under its deck (its posts and edge boards are drawn in finish)
    const ex = x + 0.5 + dx * 0.5, ey = y + 0.5 + dy * 0.5, tx = -dy * 0.5, ty = dx * 0.5;
    const ax = ex + tx, ay = ey + ty, bx = ex - tx, by = ey - ty, t = picture(QUAY).tile;
    const ua = (dx ? ay : ax) / t, ub = (dx ? by : bx) / t;
    surf(QUAY, x, y).quad([[ax, l + 1, ay], [ax, l, ay], [bx, l, by], [bx, l + 1, by]], [[ua, (l + 1) / t], [ua, l / t], [ub, l / t], [ub, (l + 1) / t]], dx, 0, dy, 1);
    if (!manual && wet && l + 0.72 > 1.6 && (hash(x * 4 + dx, y * 4 + dy, l) % 9) === 0) rings.push([ex, ey, l + 0.72, dx, dy]);
    return true;
  };

  // ---------------------------------------------------------------- water
  const wc = document.createElement('canvas'); wc.width = wc.height = 512;
  {
    const g = wc.getContext('2d')!, r = rng(77), S = 512, u = S / 8;
    // (a city far from the sea: its rivers and ponds are green, as the drawings of Kathmandu have them, and still clean)
    const far = w.zones.some(z => z.type === 'deco' && z.name === 'inland'), [deep, light, dark] = far ? [0x467f7a, 0x5f9791, 0x3b6f6b] : [PAL.water, PAL.waterShallow, 0x184f76];
    g.fillStyle = css(deep); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = css(i % 3 ? light : dark); g.globalAlpha = i % 3 ? 0.85 : 0.7;
      const x = r() * S, y = r() * S, len = (0.5 + r() * 0.6) * u;
      for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) g.fillRect(x + ox, y + oy, len, 3.5);
    }
  }
  const wt = new THREE.CanvasTexture(wc);
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace; wt.anisotropy = 4;
  const SEA = 6; // how far the moving water runs past the map's edge; beyond it, the sea pales band by band to the horizon
  wt.repeat.set((W + 2 * SEA) / 8, (H + 2 * SEA) / 8);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * SEA, H + 2 * SEA), new THREE.MeshLambertMaterial({ map: wt }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(W / 2, 1.5, H / 2);
  water.receiveShadow = true;
  const update = (time: number) => { wt.offset.set(time * 0.006, Math.sin(time * 0.25) * 0.012 + time * 0.004); };

  /** How far outside a patch its building looks: what stands on a block may lie over the line into the patch. */
  const REACH = 4;
  const build: Ground['patch'] = function* (PX0, PY0, PX1, PY1, place) {
    cur = patch(PX0, PY0);
    const X0 = Math.max(0, PX0 - REACH), X1 = Math.min(W, PX1 + REACH), Y0 = Math.max(0, PY0 - REACH), Y1 = Math.min(H, PY1 + REACH);
    /** Whether the rectangle from (ax, ay) to (bx, by) comes within r blocks of the patch. */
    const within = (ax: number, ay: number, bx: number, by: number, r: number) => bx >= PX0 - r && ax <= PX1 + r && by >= PY0 - r && ay <= PY1 + r;
    const sockets: { x: number; y: number }[] = [...map.spawns, ...map.spots, ...(map.capZones ?? []), ...(map.power ? [map.power] : []), ...map.parking];
    const nearSocket = (x: number, y: number, r: number) => sockets.some(s => Math.abs(s.x - x) < r && Math.abs(s.y - y) < r) || map.props.some(p => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r);

    // ------------------------------------------------------------ where two surfaces meet: a kerb, a border course, or grass running out into sand
    const SOFT = new Set<number>([Mat.Grass, Mat.Sand, Mat.Dirt, Mat.Gravel]);
    const FLUSH = new Set<number>([Mat.Parking, Mat.Alley, Mat.Dirt, Mat.Gravel, Mat.Ramp, Mat.MetalDeck, Mat.Stairs]);
    interface Seam { own: number; wd: number; lift: number; color: number }
    const seams = new Map<number, Seam | null>();
    /** What lies along the line between surface a and surface b, and on whose side (own). Null: nothing. */
    const seam = (a: number, b: number): Seam | null => {
      const key = a * 256 + b, got = seams.get(key);
      if (got !== undefined) return got;
      let s: Seam | null = null;
      if (a === Mat.Road || b === Mat.Road) {
        const o = a === Mat.Road ? b : a;
        // a kerb stone beside the road; where cars drive straight on (a yard, an alley), a channel flush with both
        s = FLUSH.has(o) ? { own: o, wd: 0.1, lift: 0.005, color: 0x7d8085 } : { own: o, wd: 0.1, lift: 0.012, color: PAL.kerb };
      } else if (SOFT.has(a) && SOFT.has(b)) s = null;
      else if (SOFT.has(a) || SOFT.has(b)) {
        const o = SOFT.has(a) ? b : a;
        s = { own: o, wd: 0.09, lift: 0.006, color: o === Mat.Wood || o === Mat.Timber ? tone(COL[o], 0.66) : 0xa7aaad };
      } else {
        const o = a === Mat.Pavement ? b : b === Mat.Pavement ? a : Math.min(a, b);
        s = { own: o, wd: 0.1, lift: 0.005, color: tone(COL[o] ?? 0x888888, o === Mat.Wood || o === Mat.Timber ? 0.66 : 0.76) };
      }
      seams.set(key, s);
      return s;
    };
    const tuft = (x: number, y: number, z: number, d: number) => {
      // grass running out into the sand in clumps, so that the green meets the beach softly
      const r = rng(hash(x, y, d + 20) % 100000), F = flatAt(x, y), ex = x + 0.5 + DIRX[d] * 0.5, ey = y + 0.5 + DIRY[d] * 0.5, tx = -DIRY[d], ty = DIRX[d];
      for (let i = 0; i < 4; i++) {
        const along = (i + r()) / 4 - 0.5, in_ = 0.02 + r() * 0.2, rad = 0.09 + r() * 0.13, cx = ex + tx * along - DIRX[d] * in_, cy = ey + ty * along - DIRY[d] * in_, zz = z + 0.004 + i * 0.001;
        const col = tone(PAL.grass, 0.92 + r() * 0.2), pts: number[][] = [];
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r(), rr = rad * (0.75 + r() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, zz]); }
        for (let k = 1; k < 5; k++) F.tri(pts[0], pts[k], pts[k + 1], col);
      }
    };
    for (let l = 0; l < LV; l++) for (let y = Y0; y < Y1; y++) { yield; for (let x = X0; x < X1; x++) {
      const m = tops[w.idx(x, y, l)];
      if (!m) continue;
      const z = l + 1, F = flatAt(x, y);
      for (let d = 0; d < 4; d++) {
        const n = topM(x + DIRX[d], y + DIRY[d], l);
        if (!n || n === m || (l === G - 1 && beneath.has(y * W + x) && beneath.has((y + DIRY[d]) * W + x + DIRX[d]))) continue;
        if (m === Mat.Sand && n === Mat.Grass) { tuft(x, y, z, d); continue; }
        const s = seam(m, n);
        if (!s || s.own !== m) continue;
        const k = s.wd, zz = z + s.lift;
        if (d === 0) F.rect(x, y, x + 1, y + k, zz, s.color); else if (d === 2) F.rect(x, y + 1 - k, x + 1, y + 1, zz, s.color);
        else if (d === 1) F.rect(x + 1 - k, y, x + 1, y + 1, zz, s.color); else F.rect(x, y, x + k, y + 1, zz, s.color);
      }
      // an inside corner: the other surface touches this cell only at its corner, and the strips of the two cells beside it stop short of it
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const n = topM(x + sx, y + sy, l);
        if (!n || n === m || (l === G - 1 && beneath.has(y * W + x)) || topM(x + sx, y, l) !== m || topM(x, y + sy, l) !== m) continue;
        const s = seam(m, n);
        if (!s || s.own !== m) continue;
        const x0 = sx > 0 ? x + 1 - s.wd : x, y0 = sy > 0 ? y + 1 - s.wd : y;
        F.rect(x0, y0, x0 + s.wd, y0 + s.wd, z + s.lift, s.color);
      }
    } }

    // ------------------------------------------------------------ the water's edge: a coping stone along every bank, and under a pier its posts and edge boards
    const moor: number[][] = [];
    const drop = (x: number, y: number, l: number) => { if (!w.inb(x, y)) return false; const s = w.shape[w.idx(x, y, l)]; return s === Shape.Empty || s === Shape.Slab; };
    for (let l = 0; l <= G - 1 && l < LV - 1; l++) for (let y = Y0; y < Y1; y++) { yield; for (let x = X0; x < X1; x++) {
      const m = tops[w.idx(x, y, l)];
      if (!m) continue;
      const z = l + 1, F = flatAt(x, y);
      // (a bank: the ground beside this cell is lower, be it water or a path sunk below the street)
      const bank = (nx: number, ny: number) => drop(nx, ny, l);
      if (m === Mat.Wood && [0, 1, 2, 3].some(d => isWater(x + DIRX[d], y + DIRY[d]))) {
        for (let d = 0; d < 4; d++) {
          if (!isWater(x + DIRX[d], y + DIRY[d])) continue;
          const b = new Build(), alongX = d === 0 || d === 2;
          b.box(alongX ? 1 : 0.08, 0.22, alongX ? 0.08 : 1, DIRX[d] * 0.46, -0.116, DIRY[d] * 0.46, 0x6f5536);
          if ((x + y) % 2 === 0) b.prism(6, 0.2, z - 1.2, DIRX[d] * 0.36, -(z - 1.2) / 2 - 0.02, DIRY[d] * 0.36, 0x5a3b24);
          put(b, x + 0.5, y + 0.5, z);
        }
        continue;
      }
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRX[d], ny = y + DIRY[d];
        if (!bank(nx, ny)) continue;
        const k = 0.22, zz = z + 0.016, zj = z + 0.021;
        if (d === 0) { F.rect(x, y, x + 1, y + k, zz, COPING); F.rect(x, y, x + 0.02, y + k, zj, QUAY_JOINT); }
        else if (d === 2) { F.rect(x, y + 1 - k, x + 1, y + 1, zz, COPING); F.rect(x, y + 1 - k, x + 0.02, y + 1, zj, QUAY_JOINT); }
        else if (d === 1) { F.rect(x + 1 - k, y, x + 1, y + 1, zz, COPING); F.rect(x + 1 - k, y, x + 1, y + 0.02, zj, QUAY_JOINT); }
        else { F.rect(x, y, x + k, y + 1, zz, COPING); F.rect(x, y, x + k, y + 0.02, zj, QUAY_JOINT); }
        // a short iron mooring bollard on the coping now and then, where the water comes to the wall and nothing else stands
        if (!manual && isWater(nx, ny) && w.inb(nx, ny) && hash(x, y, d + 90) % 6 === 0 && !w.getShape(x, y, l + 1) && !w.edgeMask[w.idx(x, y, l + 1)] && !nearSocket(x + 0.5, y + 0.5, 1.2)) moor.push([x + 0.5 + DIRX[d] * 0.39, y + 0.5 + DIRY[d] * 0.39, z + 0.016]);
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        if (m === Mat.Wood || !bank(x + sx, y + sy) || bank(x + sx, y) || bank(x, y + sy) || !w.inb(x + sx, y + sy)) continue; // (a pier's deck has edge boards, not coping stones)
        const x0 = sx > 0 ? x + 0.78 : x, y0 = sy > 0 ? y + 0.78 : y;
        F.rect(x0, y0, x0 + 0.22, y0 + 0.22, z + 0.016, COPING);
      }
    } }
    {
      const b = new Build();
      b.prism(8, 0.17, 0.2, 0, 0.1, 0, 0x2b2f33).prism(8, 0.24, 0.06, 0, 0.23, 0, 0x2b2f33).prism(8, 0.2, 0.015, 0, 0.2675, 0, 0x3a3f45);
      const g = b.geometry();
      for (const [x, y, z] of moor) put(g, x, y, z);
    }
    // mooring rings in the walls that stand in water
    {
      const b = new Build();
      b.box(0.06, 0.07, 0.05, 0, 0.1, 0.02, PAL.iron).prism(6, 0.22, 0.03, 0, 0, 0.02, PAL.iron, { rx: Math.PI / 2 }).prism(6, 0.12, 0.03, 0, 0, 0.026, tone(QUAY_COL, 0.8), { rx: Math.PI / 2 });
      const ring = b.geometry();
      for (const [x, y, z, dx, dy] of rings) put(ring, x, y, z, Math.atan2(dx, dy));
    }

    // ------------------------------------------------------------ the shallows: a paler band along every shore, and a broken line of foam
    if (!shaped) for (let l = 0; l <= G && l < LV; l++) for (let y = Y0; y < Y1; y++) { yield; for (let x = X0; x < X1; x++) {
      const i = w.idx(x, y, l);
      if (w.shape[i] !== Shape.Slab || w.mat[i] !== Mat.Water) continue;
      const z = l + 0.5, F = flatAt(x, y);
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRX[d], ny = y + DIRY[d];
        if (!w.inb(nx, ny) || w.shape[w.idx(nx, ny, l)] !== Shape.Cube) continue;
        // (a pier stands on posts in open water: no shore under it)
        if (w.mat[w.idx(nx, ny, w.topLevel(nx, ny))] === Mat.Wood) continue;
        const k = 0.42;
        if (d === 0) F.rect(x, y, x + 1, y + k, z + 0.004, PAL.waterShallow); else if (d === 2) F.rect(x, y + 1 - k, x + 1, y + 1, z + 0.004, PAL.waterShallow);
        else if (d === 1) F.rect(x + 1 - k, y, x + 1, y + 1, z + 0.004, PAL.waterShallow); else F.rect(x, y, x + k, y + 1, z + 0.004, PAL.waterShallow);
        const h = hash(x, y, d + 40);
        if (h % 5 < 3) {
          const len = 0.3 + ((h >>> 4) % 40) / 100, at = ((h >>> 10) % 100) / 100 * (1 - len), off = 0.06 + ((h >>> 17) % 8) / 100, ex = x + 0.5 + DIRX[d] * (0.5 - off - 0.035), ey = y + 0.5 + DIRY[d] * (0.5 - off - 0.035);
          const tx = Math.abs(DIRY[d]), ty = Math.abs(DIRX[d]), a0 = at - 0.5, a1 = a0 + len;
          F.rect(ex + tx * a0 - ty * 0.035, ey + ty * a0 - tx * 0.035, ex + tx * a1 + ty * 0.035, ey + ty * a1 + tx * 0.035, z + 0.008, PAL.foam);
        }
      }
    } }

    // ------------------------------------------------------------ paint on the roads, from the lane graph
    // (road paint is worn: each colour is taken two fifths of the way to the road's own, so that it marks the road without shouting)
    const worn = (c: number) => { const r = PAL.road, k = PAINT_WEAR, ch = (sh: number) => Math.round(((c >> sh) & 255) * (1 - k) + ((r >> sh) & 255) * k); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
    const lg = map.lanes, E = 0.008, WHITE = worn(PAL.paint), YELLOW = worn(PAL.paintYellow);
    const hAt = (x: number, y: number, zr: number) => { const g = w.surface(x, y, zr + 0.6); return Math.abs(g - zr) < 1.2 ? g : zr; };
    /** Points on the road round (cx, cy), measured along the way (ux, uy) and across it to the right; each takes the height of the road under it. */
    const frame = (cx: number, cy: number, ux: number, uy: number, zr: number, lift: number) => (a: number, b: number) => { const x = cx + ux * a - uy * b, y = cy + uy * a + ux * b; return [x, y, hAt(x + (cx - x) * 0.04, y + (cy - y) * 0.04, zr) + lift]; };
    const mark = (cx: number, cy: number, ux: number, uy: number, a0: number, a1: number, b0: number, b1: number, zr: number, color: number, lift = E) => {
      if (patch(cx, cy) !== cur) return;
      const P = frame(cx + ux * (a0 + a1) / 2 - uy * (b0 + b1) / 2, cy + uy * (a0 + a1) / 2 + ux * (b0 + b1) / 2, ux, uy, zr, lift), ha = (a1 - a0) / 2, hb = (b1 - b0) / 2;
      flatAt(cx, cy).quad(P(-ha, -hb), P(-ha, hb), P(ha, hb), P(ha, -hb), color);
    };
    /** An arrow painted in a lane, pointing along (ux, uy): straight on, and a branch to the right or left for each turn the lane allows. */
    const arrow = (cx: number, cy: number, ux: number, uy: number, zr: number, straight: boolean, right: boolean, left: boolean) => {
      if (patch(cx, cy) !== cur) return;
      const P0 = frame(cx, cy, ux, uy, zr, E), P = (a: number, b: number) => P0(a * K, b * K), F = flatAt(cx, cy);
      const q = (a0: number, a1: number, b0: number, b1: number) => F.quad(P(a0, b0), P(a0, b1), P(a1, b1), P(a1, b0), WHITE);
      q(-0.6, straight ? 0.14 : 0.05, -0.05, 0.05);
      // (one size of head on every arrow: 0.36 across its base, 0.3 from base to tip)
      if (straight) F.tri(P(0.14, -0.18), P(0.14, 0.18), P(0.44, 0), WHITE);
      for (const sd of [right ? 1 : 0, left ? -1 : 0]) {
        if (!sd) continue;
        const a = straight ? -0.14 : 0;
        q(a - 0.05, a + 0.05, sd > 0 ? 0.05 : -0.14, sd > 0 ? 0.14 : -0.05);
        F.tri(P(a - 0.18, sd * 0.14), P(a + 0.18, sd * 0.14), P(a, sd * 0.44), WHITE);
      }
    };
    /** A round cover in the road, or a slotted drain at the kerb: the lab's (art/street.ts makeCover), laid flat. */
    const cover = (cx: number, cy: number, ux: number, uy: number, zr: number, drain: boolean) => {
      const F = flatAt(cx, cy);
      if (drain) {
        mark(cx, cy, ux, uy, -0.22, 0.22, -0.15, 0.15, zr, PAL.cover, 0.004);
        for (let i = -2; i <= 2; i++) mark(cx + ux * i * 0.08, cy + uy * i * 0.08, ux, uy, -0.015, 0.015, -0.12, 0.12, zr, 0x111214, 0.008);
        return;
      }
      const z = hAt(cx, cy, zr), ring = (r: number, lift: number, col: number) => { const p: number[][] = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z + lift]); } for (let k = 1; k < 7; k++) F.tri(p[0], p[k], p[k + 1], col); };
      ring(0.25, 0.004, PAL.cover); ring(0.2, 0.008, 0x34373c);
      F.rect(cx - 0.15, cy - 0.015, cx + 0.15, cy + 0.015, z + 0.012, PAL.cover); F.rect(cx - 0.015, cy - 0.15, cx + 0.015, cy + 0.15, z + 0.012, PAL.cover);
    };
    // junctions where three or more ways meet get a crossing on each arm; a bend in one road gets none
    // (the ways are the sides a road leaves the junction by, whichever way its traffic runs: two one-way roads crossing make four)
    const arms = armsMemo ??= lg.juncs.map(j => {
      const out: number[] = [];
      if (j.ins.some(o => lg.segs[o].pts)) return out;
      for (let d = 0; d < 4; d++) {
        let arm = false;
        if (d === 0 || d === 2) for (let x = j.x0; x <= j.x1 && !arm; x++) { const sg = lg.segAt(x + 0.5, (d === 0 ? j.y0 - 1 : j.y1 + 1) + 0.5, j.z); arm = !!sg && !sg.pts; }
        else for (let y = j.y0; y <= j.y1 && !arm; y++) { const sg = lg.segAt((d === 1 ? j.x1 + 1 : j.x0 - 1) + 0.5, y + 0.5, j.z); arm = !!sg && !sg.pts; }
        if (arm) out.push(d);
      }
      return out;
    });
    const ways = arms.map(a => a.length);
    // a road that turns a corner carries its lines round it: the double line down its middle and the dashes between its
    // lanes, each a quarter circle about the inside of the bend
    yield;
    lg.juncs.forEach((j, ji) => {
      if (!within(j.x0, j.y0, j.x1 + 1, j.y1 + 1, 8)) return;
      const a = arms[ji], S = j.x1 - j.x0 + 1;
      if (a.length !== 2 || (a[0] + a[1]) % 2 === 0 || S !== j.y1 - j.y0 + 1 || S < 2) return;
      const east = a.includes(1), south = a.includes(2), cx = east ? j.x1 + 1 : j.x0, cy = south ? j.y1 + 1 : j.y0, ux = east ? -1 : 1, uy = south ? -1 : 1;
      const at = (r: number, t: number, len: number, hw: number, col: number) => mark(cx + ux * r * Math.cos(t), cy + uy * r * Math.sin(t), -ux * Math.sin(t), uy * Math.cos(t), -len / 2, len / 2, -hw, hw, j.z, col);
      const N = 6 * S;
      for (let k = 0; k < N; k++) for (const o of [-0.0525 * K, 0.0525 * K]) at(S / 2 + o, ((k + 0.5) / N) * Math.PI / 2, ((S / 2 + o) * Math.PI) / 2 / N + 0.01, 0.0175 * K, YELLOW);
      for (let r = 1; r < S; r++) { if (r * 2 === S) continue; const n = Math.max(1, Math.round((r * Math.PI) / 2)); for (let k = 0; k < n; k++) at(r, ((k + 0.5) / n) * Math.PI / 2, 0.5 * K, 0.03 * K, WHITE); }
    });
    const crossing = new Set<number>();
    yield;
    lg.juncs.forEach((j, ji) => {
      if (!within(j.x0, j.y0, j.x1 + 1, j.y1 + 1, 8)) return;
      if (ways[ji] < 3) return;
      const l = Math.round(j.z) - 1;
      for (let d = 0; d < 4; d++) {
        const cells: number[][] = [];
        if (d === 0 || d === 2) for (let x = j.x0; x <= j.x1; x++) cells.push([x, d === 0 ? j.y0 - 1 : j.y1 + 1]);
        else for (let y = j.y0; y <= j.y1; y++) cells.push([d === 1 ? j.x1 + 1 : j.x0 - 1, y]);
        // (an arm too short to hold a crossing and the cars waiting at it gets none)
        if (!cells.some(([x, y]) => { const s = lg.segAt(x + 0.5, y + 0.5, j.z); return !!s && !s.pts && s.len >= 4; })) continue;
        for (const [x, y] of cells) {
          if (topM(x, y, l) !== Mat.Road) continue;
          crossing.add(w.i2(x, y));
          // (three stripes to a block, each 0.17 wide and 0.58 long: the old two, 0.26 by 0.72, at the size people are now)
          for (const b of [-1 / 3, 0, 1 / 3]) mark(x + 0.5, y + 0.5, DIRX[d], DIRY[d], -0.29, 0.29, b - 0.087, b + 0.087, j.z, WHITE);
        }
      }
    });
    const LP: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
    const painted = new Set<number>();
    for (const sg of lg.segs) {
      // (a lane nowhere near the patch paints nothing in it)
      if (sg.pts) { let b = laneBox.get(sg.id); if (!b) { b = [Infinity, Infinity, -Infinity, -Infinity]; for (const q of sg.pts) b = [Math.min(b[0], q.x), Math.min(b[1], q.y), Math.max(b[2], q.x), Math.max(b[3], q.y)]; laneBox.set(sg.id, b); } if (!within(b[0], b[1], b[2], b[3], 6)) continue; }
      else { const ex = sg.ax + DIRX[sg.dir] * sg.len, ey = sg.ay + DIRY[sg.dir] * sg.len; if (!within(Math.min(sg.ax, ex), Math.min(sg.ay, ey), Math.max(sg.ax, ex), Math.max(sg.ay, ey), 6)) continue; }
      yield;
      if (sg.pts) {
        // a bent lane: the same paint, laid along the lane's own line
        for (let a = 0.5; a < sg.len; a += 1) {
          lg.pointAt(sg, a, LP);
          if (!within(LP.x, LP.y, LP.x, LP.y, 4)) continue; // (nor does the part of one that is off elsewhere)
          const px = LP.x, py = LP.y, hx = LP.hx, hy = LP.hy, lx = hy, ly = -hx;
          if (shaped && !tarred(px, py)) continue; // (a lane that only runs along a street of stone)
          const nb = lg.segAt(px + lx, py + ly, LP.z + 0.015);
          if (!nb || nb === sg) continue;
          const nh = lg.headingAt(nb, lg.along(nb, px + lx, py + ly)), dot = Math.cos(nh) * hx + Math.sin(nh) * hy;
          if (dot > 0.7) mark(px + lx * 0.5, py + ly * 0.5, hx, hy, -0.25 * K, 0.25 * K, -0.03 * K, 0.03 * K, LP.z, WHITE);
          else if (dot < -0.7 && sg.id < nb.id) for (const o of [-0.0525 * K, 0.0525 * K]) mark(px + lx * (0.5 + o), py + ly * (0.5 + o), hx, hy, -0.52, 0.52, -0.0175 * K, 0.0175 * K, LP.z, YELLOW);
        }
        if (sg.to >= 0 && (lg.juncs[sg.to].signal || sg.out.some(c => lg.conns[c].yields))) { lg.pointAt(sg, sg.len - 0.07, LP); if (!shaped || tarred(LP.x, LP.y)) mark(LP.x, LP.y, LP.hx, LP.hy, -0.06 * K, 0.06 * K, -0.45, 0.45, LP.z, WHITE); }
        continue;
      }
      const dx = DIRX[sg.dir], dy = DIRY[sg.dir], lx = dy, ly = -dx; // (lx, ly): left of the way the lane runs
      const LW = sg.wid ?? 1; // the lane's width: its lines lie half of it out from its middle
      const cellOf = (a: number) => w.i2(Math.floor(sg.ax + dx * a), Math.floor(sg.ay + dy * a));
      const zOf = (a: number) => lg.zAt(sg, a);
      for (let i = 0; i < sg.len; i++) {
        const cx = sg.ax + dx * (i + 0.5), cy = sg.ay + dy * (i + 0.5), zr = zOf(i + 0.5);
        if (!within(cx, cy, cx, cy, 4) || crossing.has(w.i2(Math.floor(cx), Math.floor(cy)))) continue;
        const nb = lg.segAt(cx + lx * LW, cy + ly * LW, Math.max(zOf(i), zOf(i + 1)) + 0.015);
        if (!nb || nb.pts) continue;
        const ex = cx + lx * LW / 2, ey = cy + ly * LW / 2; // the middle of the line the two lanes share
        // lanes that run the same way are parted by white dashes; lanes that run against each other, by a double yellow line
        if (nb.dir === sg.dir) mark(ex, ey, dx, dy, -0.25 * K, 0.25 * K, -0.03 * K, 0.03 * K, zr, WHITE);
        else if (nb.dir === ((sg.dir + 2) & 3) && sg.id < nb.id) for (const o of [-0.0525 * K, 0.0525 * K]) mark(ex + lx * o, ey + ly * o, dx, dy, -0.5, 0.5, -0.0175 * K, 0.0175 * K, zr, YELLOW);
      }
      const mid = sg.len / 2, beside = (k: number) => { const o = lg.segAt(sg.ax + dx * mid + lx * k * LW, sg.ay + dy * mid + ly * k * LW, zOf(mid) + 0.015); return !!o && o !== sg && !o.pts && o.dir === sg.dir; };
      const nWays = sg.to >= 0 ? ways[sg.to] : 0, held = sg.to >= 0 && (lg.juncs[sg.to].signal || sg.out.some(c => lg.conns[c].yields));
      const zebra = sg.len >= 1 && crossing.has(cellOf(sg.len - 0.5));
      // a stop line where the lane is held at a junction, behind the crossing if there is one
      if (sg.to >= 0 && (held || nWays >= 3)) { const a = sg.len - (zebra ? 1.12 : 0.08); mark(sg.ax + dx * a, sg.ay + dy * a, dx, dy, -0.06 * K, 0.06 * K, -LW / 2 + 0.03, LW / 2 - 0.03, zOf(a), WHITE); }
      // arrows for the turns the lane allows, a little way back from the line
      const turnAt = sg.len - (zebra ? 3.3 : 2.3);
      // (on a hand-placed map, only where there is a lane to choose: a road with one lane each way has no arrows)
      const choice = !manual || beside(1) || beside(-1);
      if (nWays >= 3 && sg.len >= 7 && choice) {
        const turns = new Set(sg.out.map(c => lg.conns[c].turn));
        // (two lanes side by side share the turns out, one plain arrow each, as the lab's junction has them: the kerb lane turns right, the other goes on, or left where there is no going on)
        if (beside(1) || beside(-1)) {
          const kerb = beside(1), keep = kerb ? (turns.has(TURN_RIGHT) ? TURN_RIGHT : TURN_STRAIGHT) : (turns.has(TURN_STRAIGHT) ? TURN_STRAIGHT : TURN_LEFT);
          if (turns.has(keep)) { turns.clear(); turns.add(keep); }
        }
        arrow(sg.ax + dx * turnAt, sg.ay + dy * turnAt, dx, dy, zOf(turnAt), turns.has(TURN_STRAIGHT) || turns.size === 0, turns.has(TURN_RIGHT), turns.has(TURN_LEFT));
        painted.add(cellOf(turnAt)); painted.add(cellOf(turnAt - 0.6)); painted.add(cellOf(turnAt + 0.6));
      }
      // a road that runs one way only says so, with an arrow in each lane every few blocks
      let against = false;
      { const mx = sg.ax + dx * sg.len * 0.5, my = sg.ay + dy * sg.len * 0.5, zr = zOf(sg.len / 2) + 0.015; for (let k = 1; k <= 4 && !against; k++) { const s = lg.segAt(mx + lx * k, my + ly * k, zr) ?? lg.segAt(mx - lx * k, my - ly * k, zr); if (s && !s.pts && s.dir === ((sg.dir + 2) & 3)) against = true; } }
      if (!against && sg.len >= 6) for (let a = 3.5; a < sg.len - (nWays >= 3 && sg.len >= 7 && choice ? 5.5 : 2); a += 8) { arrow(sg.ax + dx * a, sg.ay + dy * a, dx, dy, zOf(a), true, false, false); painted.add(cellOf(a)); painted.add(cellOf(a - 0.6)); painted.add(cellOf(a + 0.6)); }
      // covers in the road and drains at the kerb, each in the same place every time
      for (let i = 2; !manual && i < sg.len - 2; i++) {
        const cx = sg.ax + dx * (i + 0.5), cy = sg.ay + dy * (i + 0.5), X = Math.floor(cx), Y = Math.floor(cy), zr = zOf(i + 0.5), l = Math.round(zr) - 1;
        if (!within(cx, cy, cx, cy, 4) || Math.abs(zOf(i) - zOf(i + 1)) > 0.01 || painted.has(w.i2(X, Y)) || crossing.has(w.i2(X, Y)) || topM(X, Y, l) !== Mat.Road) continue;
        const h = hash(X, Y, 1);
        if (h % 19 === 0) { cover(cx, cy, dx, dy, zr, false); continue; }
        const beside = topM(Math.floor(cx - lx), Math.floor(cy - ly), l);
        if (beside && beside !== Mat.Road && !FLUSH.has(beside) && h % 7 === 3) cover(cx - lx * 0.33, cy - ly * 0.33, dx, dy, zr, true);
      }
    }
    // a bay painted round every parked car
    for (const s of map.parking) {
      if (s.type !== undefined && (CARS[s.type]?.heli || CARS[s.type]?.boat)) continue;
      const ux = Math.cos(s.h), uy = Math.sin(s.h);
      // (sized to what stands in it, with room round it: a bay for whatever car turns up is a sedan's)
      const cd = CARS[s.type ?? 1], bw = cd.wid / 2 + 0.16, bl = cd.len / 2 + 0.22;
      for (const b of [-bw, bw]) mark(s.x - uy * b, s.y + ux * b, ux, uy, -bl, bl, -0.025 * K, 0.025 * K, s.z, WHITE);
      for (const a of [-bl + 0.02, bl - 0.02]) mark(s.x + ux * a, s.y + uy * a, ux, uy, -0.025 * K, 0.025 * K, -bw + 0.02, bw - 0.02, s.z, WHITE);
    }

    // ------------------------------------------------------------ car ramps: a yellow line down each open edge, and chevrons on a ramp that ends in the air
    for (let l = 0; l < LV; l++) for (let y = Y0; y < Y1; y++) { yield; for (let x = X0; x < X1; x++) {
      const i = w.idx(x, y, l), s = w.shape[i];
      if (s < Shape.RampN || s > Shape.HiW || w.mat[i] !== Mat.Ramp) continue;
      const d = rampDir(s), ux = DIRX[d], uy = DIRY[d], F = flatAt(x, y);
      const P = (a: number, b: number) => { const px = 0.5 + ux * (a - 0.5) - uy * b, py = 0.5 + uy * (a - 0.5) + ux * b; return [x + px, y + py, l + rampT(s, px, py) + E]; };
      for (const sd of [-1, 1]) {
        const ns = w.getShape(x - uy * sd, y + ux * sd, l);
        if (ns >= Shape.RampN && ns <= Shape.HiW && rampDir(ns) === d) continue;
        F.quad(P(0, sd * 0.5), P(0, sd * 0.42), P(1, sd * 0.42), P(1, sd * 0.5), YELLOW);
      }
      // (does the ramp end in the air? follow it up to its top, and look at what lies beyond)
      let tx = x, ty = y;
      while (w.getShape(tx, ty, l) >= Shape.LoN && w.getShape(tx, ty, l) <= Shape.LoW) { tx += ux; ty += uy; }
      const bx = tx + ux, by = ty + uy, jump = w.inb(bx, by) && !w.getShape(bx, by, l) && !(l + 1 < LV && w.getShape(bx, by, l + 1)) && w.surface(bx + 0.5, by + 0.5, l + 1.2) < l + 0.6;
      if (jump) for (const a of [0.08, 0.56]) for (const sd of [-1, 1]) F.quad(P(a, sd * 0.4), P(a + 0.16, sd * 0.4), P(a + 0.4, 0), P(a + 0.24, 0), YELLOW);
    } }

    // ------------------------------------------------------------ cover: market stalls, raised planters, stacked crates
    const shrubs = shrubsMemo ??= [0, 1, 2].map(k => geoOf(makeShrub(k)));
    const crate = crateMemo ??= makeProp('crate').mesh.geometry;
    const GOODS = [0xc0392b, 0xd68910, 0x1e8449, 0xf1c40f, 0xf5f1e6, 0x7d3c98];
    for (const zn of covers) {
      if (!within(zn.x0, zn.y0, zn.x1 + 1, zn.y1 + 1, 3)) continue;
      const art = zn.params!.art as string, sx = zn.x1 - zn.x0 + 1, sz = zn.y1 - zn.y0 + 1, cx = (zn.x0 + zn.x1 + 1) / 2, cy = (zn.y0 + zn.y1 + 1) / 2, z = zn.l0, seed = hash(zn.x0, zn.y0, 60), r = rng(seed % 100000);
      if (art === 'crate') {
        for (let y = zn.y0; y <= zn.y1; y++) for (let x = zn.x0; x <= zn.x1; x++) put(crate, x + 0.5, y + 0.5, z, (hash(x, y, 61) % 2) * Math.PI / 2, 1 / 0.61);
        continue;
      }
      const b = new Build();
      if (art === 'stall') {
        // a table with a board round it (waist high: the low wall the simulation has there), trays of goods, and a striped awning on four poles well overhead
        const aw = PAL.awning[seed % 4];
        b.box(sx - 0.2, 0.5, sz - 0.2, 0, 0.25, 0, 0x7a5a36);
        for (const s of [-1, 1]) b.box(sx, 0.6, 0.1, 0, 0.3, s * (sz / 2 - 0.05), 0x9b7a4c).box(0.1, 0.6, sz - 0.2, s * (sx / 2 - 0.05), 0.3, 0, 0x9b7a4c);
        for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) for (const ox of [-0.2, 0.2]) for (const oz of [-0.2, 0.2]) b.box(0.32, 0.085, 0.32, -sx / 2 + i + 0.5 + ox, 0.5425, -sz / 2 + j + 0.5 + oz, GOODS[Math.floor(r() * GOODS.length)]);
        for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.07, 2.36, 0.07, s * (sx / 2 - 0.05), 1.18, t * (sz / 2 - 0.05), 0xe8e8e8);
        const AW = sx + 0.4, AD = sz + 0.4, n = Math.round(AW / 0.3), sw = AW / n;
        for (let i = 0; i < n; i++) b.box(sw, 0.06, AD, -AW / 2 + (i + 0.5) * sw, 2.39, 0, i % 2 ? 0xf5f1e6 : aw);
        for (const s of [-1, 1]) b.box(AW, 0.14, 0.03, 0, 2.29, s * (AD / 2 + 0.016), aw);
      } else {
        // a long raised bed: a stone wall with a coping round dark earth, with shrubs and flowers in it
        b.box(sx - 0.16, 0.5, sz - 0.16, 0, 0.25, 0, 0x4a3524);
        for (const s of [-1, 1]) {
          b.box(sx, 0.54, 0.1, 0, 0.27, s * (sz / 2 - 0.05), 0x9e958a).box(0.1, 0.54, sz - 0.2, s * (sx / 2 - 0.05), 0.27, 0, 0x9e958a);
          b.box(sx, 0.06, 0.14, 0, 0.57, s * (sz / 2 - 0.07), COPING).box(0.14, 0.06, sz - 0.28, s * (sx / 2 - 0.07), 0.57, 0, COPING);
        }
        const long = Math.max(sx, sz), alongX = sx >= sz;
        for (let t = 0.45, k = 0; t < long - 0.3; t += 0.7, k++) {
          const a = -long / 2 + t, px = alongX ? a : (r() - 0.5) * 0.1, pz = alongX ? (r() - 0.5) * 0.1 : a;
          if (k % 2 === 0) put(shrubs[k % 4 === 0 ? 2 : 1], cx + px, cy + pz, z + 0.48, r() * 6.28);
          else for (const o of [-0.16, 0.16]) { const fx = px + (alongX ? 0 : o), fz = pz + (alongX ? o : 0); plant(b, fx, 0.5, fz, 0.16, (['marigold', 'geranium', 'daisy'] as const)[Math.floor(r() * 3)], k, false); }
        }
      }
      put(b, cx, cy, z);
    }

    // ------------------------------------------------------------ streets and lanes paved along their own length (Houses.pave): courses of stone that run with the street and turn when it turns
    const paved = new Set<number>();
    for (const zn of w.zones) {
      if (zn.type !== 'deco' || zn.params?.kind !== 'paving' || !within(zn.x0, zn.y0, zn.x1 + 1, zn.y1 + 1, 4)) continue;
      yield;
      const P = String(zn.params.pts).split(' ').map(p => p.split(',').map(Number)), half = Number(zn.params.half), big = zn.params.stone === 'flags', c = COL[Mat.Cobble], SLATE = 0x9a938a, Z = zn.params.over ? 0.02 : 0.01, r = rng(P.length * 977 + Math.round(P[0][0] * 64) * 31 + Math.round(P[0][1] * 64));
      const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const L = S[S.length - 1], T = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; });
      /** A point s along and v to the right of its middle, z over the ground. */
      const at = (s: number, v: number, z: number) => { let i = 0; while (i < P.length - 2 && S[i + 1] < s) i++; const t = (s - S[i]) / (S[i + 1] - S[i]), mix = (a: number[], b: number[], k: number) => a[k] + (b[k] - a[k]) * t; return [mix(P[i], P[i + 1], 0) - mix(T[i], T[i + 1], 1) * v, mix(P[i], P[i + 1], 1) + mix(T[i], T[i + 1], 0) * v, G + z]; };
      const slab = (s0: number, s1: number, v0: number, v1: number, z: number, col: number) => { const m = at((s0 + s1) / 2, (v0 + v1) / 2, 0); if (patch(m[0], m[1]) === cur) flatAt(m[0], m[1]).quad(at(s0, v0, z), at(s0, v1, z), at(s1, v1, z), at(s1, v0, z), col); };
      for (let s = 0; s < L - 1e-6; s += 0.5) slab(s, Math.min(L, s + 0.5), -half, half, Z, tone(big ? SLATE : c, big ? 0.8 : 0.68));   // the joints: what shows between the stones
      const n = Math.max(2, Math.round((half * 2) / 0.3)), g = big ? 0.018 : 0.012;
      // (a street of slabs: even courses straight across it, all of one stone, every other course set half a slab over, between two kerbs of long stones)
      if (big) {
        const edge = half > 1.5 ? 0.4 : 0, m = Math.round(L / 0.55), wide = Math.max(2, Math.round(((half - edge) * 2) / 0.85)), W1 = ((half - edge) * 2) / wide;
        for (let q = 0; q < m; q++) for (let u = q % 2 ? -0.5 : 0; u < wide; u++) {
          const v0 = Math.max(0, u) * W1 - half + edge, v1 = Math.min(wide, u + 1) * W1 - half + edge;
          slab((L * q) / m + g, (L * (q + 1)) / m - g, v0 + g, v1 - g, Z + 0.005, tone(SLATE, 0.96 + r() * 0.08));
        }
        if (edge) for (const v of [-half, half - edge]) for (let q = 0; q < m; q += 2) slab((L * q) / m + g, Math.min(L, (L * (q + 2)) / m) - g, v + g, v + edge - g, Z + 0.005, tone(SLATE, 1.13 + r() * 0.05));
      }
      else for (let k = 0; k < n; k++) {
        const v0 = -half + (half * 2 * k) / n, v1 = v0 + (half * 2) / n, long = () => 0.32 + r() * 0.2;
        for (let s = -long() * r(); s < L;) { const e = s + long(), a = Math.max(0, s), b = L - e < 0.2 ? L : e; if (b - a > 0.08) slab(a + g, b - g, v0 + g, v1 - g, Z + 0.005, tone(c, 0.88 + r() * 0.2)); s = b; }
      }
      for (let y = Math.max(0, zn.y0 - 1); y <= Math.min(H - 1, zn.y1 + 1); y++) for (let x = Math.max(0, zn.x0 - 1); x <= Math.min(W - 1, zn.x1 + 1); x++) if (P.some(p => Math.hypot(p[0] - x - 0.5, p[1] - y - 0.5) < half + 0.75)) paved.add(w.i2(x, y));
    }

    // ------------------------------------------------------------ dressing: a little of what belongs to each kind of ground, never where it could pass for cover
    const clear = (x: number, y: number, l: number) => w.inb(x, y) && !w.getShape(x, y, l + 1) && !w.edgeMask[w.idx(x, y, l + 1)] && !nearSocket(x + 0.5, y + 0.5, 1.6);
    const bed = bedMemo ??= geoOf(makeFlowerBed()), taken = new Set<number>();
    const HARD = (m: number) => m === Mat.Pavement || m === Mat.Plaza || m === Mat.Stone || m === Mat.Cobble;
    for (let y = Math.max(1, Y0); !manual && y < Math.min(H - 1, Y1); y++) for (let x = Math.max(1, X0); x < Math.min(W - 1, X1); x++) {
      const l = G - 1, m = tops[w.idx(x, y, l)], z = G;
      if (!m) continue;
      const h = hash(x, y, 5);
      if (m === Mat.Grass && clear(x, y, l)) {
        // a flower bed along the edge of the green where it meets paving; a shrub against a wall
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          if (HARD(topM(nx, ny, l)) && h % 13 === d && !taken.has(w.i2(x, y))) {
            const ax = x + Math.abs(DIRY[d]), ay = y + Math.abs(DIRX[d]); // the next cell along the edge
            if (topM(ax, ay, l) !== Mat.Grass || !HARD(topM(ax + DIRX[d], ay + DIRY[d], l)) || !clear(ax, ay, l) || taken.has(w.i2(ax, ay))) continue;
            taken.add(w.i2(x, y)); taken.add(w.i2(ax, ay));
            put(bed, (x + ax) / 2 + 0.5 + DIRX[d] * 0.11, (y + ay) / 2 + 0.5 + DIRY[d] * 0.11, z, d === 0 || d === 2 ? 0 : Math.PI / 2);
          } else if (w.getShape(nx, ny, G) === Shape.Cube && w.mat[w.idx(nx, ny, G)] === Mat.Wall && h % 4 === d && !taken.has(w.i2(x, y))) {
            taken.add(w.i2(x, y));
            put(shrubs[h % 3 === 0 ? 1 : 0], x + 0.5 + DIRX[d] * 0.26, y + 0.5 + DIRY[d] * 0.26, z, (h % 628) / 100);
          }
        }
      } else if ((m === Mat.Cobble || m === Mat.Plaza || m === Mat.Stone) && h % 41 === 0 && !paved.has(w.i2(x, y)) && clear(x, y, l)) {
        // a drain grate set in the cobbles or the paving
        const F = flatAt(x, y), cx = x + 0.5, cy = y + 0.5;
        F.rect(cx - 0.2, cy - 0.2, cx + 0.2, cy + 0.2, z + 0.004, PAL.cover);
        for (let i = -2; i <= 2; i++) F.rect(cx - 0.15, cy + i * 0.07 - 0.015, cx + 0.15, cy + i * 0.07 + 0.015, z + 0.008, 0x111214);
      } else if (m === Mat.Parking && h % 47 === 0) {
        // tyre marks in the yards: a pair of dark curves where something heavy turned
        const R = 1.3 + (h >>> 6) % 10 / 10, a0 = ((h >>> 10) % 628) / 100, sweep = 1.2 + ((h >>> 16) % 8) / 10, ox = x + 0.5 - Math.cos(a0) * R, oy = y + 0.5 - Math.sin(a0) * R, n = 7;
        for (let k = 0; k < n; k++) {
          const b0 = a0 + (sweep * k) / n, b1 = a0 + (sweep * (k + 1)) / n, mx = ox + Math.cos((b0 + b1) / 2) * R, my = oy + Math.sin((b0 + b1) / 2) * R;
          if (topM(Math.floor(mx), Math.floor(my), l) !== Mat.Parking || w.getShape(Math.floor(mx), Math.floor(my), G)) continue;
          for (const tr of [-0.22, 0.22]) {
            const r0 = R + tr - 0.04, r1 = R + tr + 0.04;
            flatAt(mx, my).quad([ox + Math.cos(b0) * r0, oy + Math.sin(b0) * r0, z + 0.004], [ox + Math.cos(b0) * r1, oy + Math.sin(b0) * r1, z + 0.004], [ox + Math.cos(b1) * r1, oy + Math.sin(b1) * r1, z + 0.004], [ox + Math.cos(b1) * r0, oy + Math.sin(b1) * r0, z + 0.004], 0x393b40);
          }
        }
      } else if (m === Mat.Parking && h % 13 === 5 && !w.getShape(x, y, G)) {
        // an oil stain on the yard's concrete: an uneven dark blot
        const r = rng(h % 100000), cx = x + 0.3 + r() * 0.4, cy = y + 0.3 + r() * 0.4, rad = 0.16 + r() * 0.16, pts: number[][] = [];
        for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, rr = rad * (0.6 + r() * 0.5); pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr, z + 0.005]); }
        for (let k = 1; k < 8; k++) flatAt(x, y).tri(pts[0], pts[k], pts[k + 1], 0x3c3e43);
      } else if (m === Mat.Sand && h % 8 === 0 && clear(x, y, l) && [0, 1, 2, 3].every(d => topM(x + DIRX[d], y + DIRY[d], l) === Mat.Sand && topM(x + DIRX[d] * 2, y + DIRY[d] * 2, l) === Mat.Sand)) {
        // a beach towel, striped at its ends, laid out on the sand
        const F = flatAt(x, y), alongX = hash(x, y, 14) % 3 === 0, hx = alongX ? 0.5 : 0.25, hy = alongX ? 0.25 : 0.5, cx = x + 0.5, cy = y + 0.5, c = [0xe74c3c, 0x2e86c1, 0xf1c40f, 0x16a085, 0xe84393][hash(x, y, 13) % 5];
        F.rect(cx - hx, cy - hy, cx + hx, cy + hy, z + 0.006, c);
        for (const s of [-1, 1]) {
          const ex = alongX ? cx + s * 0.32 : cx, ey = alongX ? cy : cy + s * 0.32;
          F.rect(ex - (alongX ? 0.05 : hx), ey - (alongX ? hy : 0.05), ex + (alongX ? 0.05 : hx), ey + (alongX ? hy : 0.05), z + 0.01, 0xf5f1e6);
        }
      }
    }
    // a beach parasol here and there at the edge of the sand, its shade well above head height
    for (let y = Math.max(1, Y0); !manual && y < Math.min(H - 1, Y1); y++) for (let x = Math.max(1, X0); x < Math.min(W - 1, X1); x++) {
      const l = G - 1, h = hash(x, y, 9);
      if (tops[w.idx(x, y, l)] !== Mat.Sand || h % 9 !== 0 || !clear(x, y, l)) continue;
      // (at the edge of a beach, not of a sandy path: the sand runs on at least five blocks inland from the edge)
      if (![0, 1, 2, 3].some(d => topM(x + DIRX[d], y + DIRY[d], l) !== Mat.Sand && [1, 2, 3, 4].every(k => topM(x - DIRX[d] * k, y - DIRY[d] * k, l) === Mat.Sand))) continue;
      // (the lab's parasol, art/places.ts, on a longer pole)
      const b = new Build();
      b.prism(6, 0.05, 2.3, 0, 1.15, 0, 0xe8e8e8).prism(8, 1.5, 0.26, 0, 2.3, 0, [0xffd166, 0xff6a2b, 0x4ecdc4, 0xff6b6b][h % 4], { tx: 0.06, tz: 0.06 });
      put(b, x + 0.5, y + 0.5, G);
    }
    // a parking meter on the kerb beside a bay
    const meter = meterMemo ??= geoOf(makeMeter());
    for (const s of manual ? [] : map.parking) {
      if (!within(s.x, s.y, s.x, s.y, 4)) continue;
      if (s.type !== undefined && CARS[s.type]?.heli) continue;
      const ux = Math.cos(s.h), uy = Math.sin(s.h), l = Math.round(s.z) - 1;
      for (const sd of [-1, 1]) {
        // (out to the side until the road ends, and a little way on to the pavement)
        let t = 0.45;
        while (t < 1.6 && topM(Math.floor(s.x - uy * sd * t), Math.floor(s.y + ux * sd * t), l) === Mat.Road) t += 0.05;
        if (t < 0.5) t = 0.52; // (a bay laid on the pavement itself: the meter stands just beside it)
        const px = s.x - uy * sd * (t + 0.2) + ux * 0.8, py = s.y + ux * sd * (t + 0.2) + uy * 0.8, X = Math.floor(px), Y = Math.floor(py);
        if (t >= 1.6 || topM(X, Y, l) !== Mat.Pavement || w.getShape(X, Y, l + 1) || w.edgeMask[w.idx(X, Y, l + 1)]) continue;
        put(meter, px, py, l + 1, Math.atan2(uy * sd, -ux * sd));
        break;
      }
    }

    /** Whether the flight a step belongs to, climbing towards d, comes out on something that crosses over a road. */
    const toBridge = (x: number, y: number, l: number, d: number): boolean => {
      while (w.inb(x, y) && l < LV && w.shape[w.idx(x, y, l)] === Shape.StairN + d) { x += DIRX[d]; y += DIRY[d]; l++; }
      // (from the head of the flight over whatever floor is level with it, a street's width or so)
      const seen = new Set<number>(), todo: [number, number][] = [[x, y]]; l--;
      for (let i = 0; i < todo.length && i < 60; i++) {
        const [px, py] = todo[i]; if (!w.inb(px, py) || seen.has(py * W + px)) continue; seen.add(py * W + px);
        const s = w.shape[w.idx(px, py, l)]; if (!s || (s >= Shape.StairN && s <= Shape.StairW)) continue;
        if (l >= G && topM(px, py, G - 1) === Mat.Road && !w.getShape(px, py, G)) return true;
        for (let e = 0; e < 4; e++) todo.push([px + DIRX[e], py + DIRY[e]]);
      }
      return false;
    };
    // ------------------------------------------------------------ the steps: a pale nosing along the front of every tread
    for (let l = 0; l < LV; l++) for (let y = Y0; y < Y1; y++) { yield; for (let x = X0; x < X1; x++) {
      const s = w.shape[w.idx(x, y, l)];
      if (s < Shape.StairN || s > Shape.StairW) continue;
      const d = rampDir(s), ux = DIRX[d], uy = DIRY[d], F = flatAt(x, y), col = 0xb9bcc0;
      const P = (a: number, b: number, z: number) => [x + 0.5 + ux * a - uy * b, y + 0.5 + uy * a + ux * b, z];
      for (let k = 0; k < 8; k++) { const a = k / 8 - 0.5, z = l + (k + 1) / 8 + 0.006; F.quad(P(a, -0.5, z), P(a, 0.5, z), P(a + 0.035, 0.5, z), P(a + 0.035, -0.5, z), col); }
      // (and a chevron on every other tread, on the flights that lead up to a bridge over a road and on no others)
      if (l >= G && !manual && toBridge(x, y, l, d)) for (let k = 1; k < 8; k += 2) {
        const a = k / 8 - 0.5 + 0.045, z = l + (k + 1) / 8 + 0.008;
        for (const sd of [-1, 1]) F.quad(P(a, sd * 0.3, z), P(a + 0.035, sd * 0.3, z), P(a + 0.075, 0, z), P(a + 0.04, 0, z), YELLOW);
      }
    } }
    // a compass rose set in the paving at the middle of a named place, where the middle is open paving
    for (const zn of w.zones) {
      if (zn.type !== 'neighbourhood' || manual) continue;
      const cx = Math.round((zn.x0 + zn.x1 + 1) / 2), cy = Math.round((zn.y0 + zn.y1 + 1) / 2), l = G - 1, m = topM(cx, cy, l);
      if (m !== Mat.Plaza && m !== Mat.Stone && m !== Mat.Cobble) continue;
      let open = true;
      for (let y = cy - 2; y < cy + 2 && open; y++) for (let x = cx - 2; x < cx + 2; x++) if (topM(x, y, l) !== m || w.getShape(x, y, G) || w.edgeMask[w.idx(x, y, G)]) { open = false; break; }
      if (!open) continue;
      const F = flatAt(cx, cy), z = G, dk = tone(COL[m], 0.7), lt = tone(COL[m], 1.14);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4, long = k % 2 === 0, rr = long ? 1.6 : 0.95, zz = z + (long ? 0.008 : 0.004);
        const tip = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, zz], c = [cx, cy, zz], b1 = [cx + Math.cos(a - Math.PI / 4) * 0.3, cy + Math.sin(a - Math.PI / 4) * 0.3, zz], b2 = [cx + Math.cos(a + Math.PI / 4) * 0.3, cy + Math.sin(a + Math.PI / 4) * 0.3, zz];
        F.tri(c, b1, tip, dk); F.tri(c, tip, b2, lt);
      }
    }

    // ------------------------------------------------------------ the ground in its true shapes
    const own = shapes.get(cur);
    if (own) {
      const tris = (rs: number[][][]) => { const V = rs.map(r => r.map(q => new THREE.Vector2(q[0], q[1]))), all = rs.flat(); return THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).map(t => { const [a, b, c] = t.map(i => all[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, c, b] : [a, b, c]; }); };
      const F = flatAt(PX0, PY0);
      for (const [m, rs] of own.ground) { yield; const t = picture(m).tile, S = surf(m, PX0, PY0); for (const q of tris(rs)) S.flat(q, G, t); }
      for (const [k, rs] of own.edges) { yield; const c = k === 'kerb' ? PAL.kerb : 0x8f857a; for (const [a, b, d] of tris(rs)) F.tri([a[0], a[1], G + 0.006], [b[0], b[1], G + 0.006], [d[0], d[1], G + 0.006], c); }
      // (between two pieces whose edges have not the same corners a hair of light can show: this lies just under them all)
      const B = surf(UNDER, PX0, PY0), dry = (x: number, y: number) => w.shape[w.idx(x, y, G - 1)] === Shape.Cube && w.mat[w.idx(x, y, G - 1)] !== Mat.Water;
      for (let y = PY0; y < PY1; y++) for (let x = PX0; x < PX1;) { if (!dry(x, y)) { x++; continue; } let e = x; while (e < PX1 && dry(e, y)) e++; B.quad([[x, G - 0.03, y], [x, G - 0.03, y + 1], [e, G - 0.03, y + 1], [e, G - 0.03, y]], [[0, 0], [0, 0], [0, 0], [0, 0]], 0, 1, 0, 1); x = e; }
      // the banks: a wall down into the water, a coping along its top, and the shallows at its foot
      yield;
      const Q = surf(QUAY, PX0, PY0), tq = picture(QUAY).tile;
      for (const [a, b] of own.banks) {
        const ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey); if (L < 1e-3) continue; const nx = ey / L, ny = -ex / L; // (out over the water)
        const ua = (Math.abs(nx) > Math.abs(ny) ? a[1] : a[0]) / tq, ub = ua + L / tq;
        Q.quad([[b[0], G, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]], [a[0], G, a[1]]], [[ub, G / tq], [ub, 1 / tq], [ua, 1 / tq], [ua, G / tq]], nx, 0, ny, 1);
        F.quad([a[0], a[1], G + 0.016], [b[0], b[1], G + 0.016], [b[0] - nx * 0.22, b[1] - ny * 0.22, G + 0.016], [a[0] - nx * 0.22, a[1] - ny * 0.22, G + 0.016], COPING);
        F.quad([a[0], a[1], 1.504], [b[0], b[1], 1.504], [b[0] + nx * 0.4, b[1] + ny * 0.4, 1.504], [a[0] + nx * 0.4, a[1] + ny * 0.4, 1.504], w.zones.some(z => z.type === 'deco' && z.name === 'inland') ? 0x5f9791 : PAL.waterShallow);
      }
    }

    // ------------------------------------------------------------ the meshes: this patch's, and then they are let go
    const here = cur; cur = -1;
    for (const [key, sf] of surfs) {
      if (key % 1e6 !== here) continue;
      yield;
      const m = Math.floor(key / 1e6);
      let mat = surfMat.get(m); if (!mat) surfMat.set(m, mat = wrap(new THREE.MeshLambertMaterial({ map: picture(m).tex, vertexColors: true })));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(sf.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(sf.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(sf.col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(sf.uv, 2));
      const mesh = new THREE.Mesh(g, mat);
      // (the ground takes shadows and casts none: whatever stands on it has sides that cast)
      mesh.receiveShadow = true; mesh.castShadow = false;
      mesh.name = 'ground:' + m;
      place(mesh, m);
      surfs.delete(key);
    }
    yield;
    const f = flats.get(here);
    if (f && f.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(f.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(f.col, 3));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, flatMat ??= wrap(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
      mesh.receiveShadow = true; mesh.name = 'ground:marks';
      place(mesh, 100);
    }
    yield;
    const bg = bags.get(here);
    if (bg && bg.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bg.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(bg.col, 3));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, solidMat ??= wrap(new THREE.MeshLambertMaterial({ vertexColors: true })));
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'ground:things';
      place(mesh, 101);
    }
    flats.delete(here); bags.delete(here);
  };

  const finish = (group: THREE.Group) => {
    // ------------------------------------------------------------ beyond the map: the sea paling band by band, and a line of low hills (the lab's makeHorizon, round all four sides)
    {
      const b = new Build();
      if (w.zones.some(z => z.type === 'deco' && z.params?.kind === 'inland')) {
        // (a valley: green country on every side, paling with distance, up to the hills that shut it in)
        const bands = [0x4d7f3e, 0x568548, 0x618c55, 0x6f9566], at = [0, 14, 30, 52, 140];
        bands.forEach((c, i) => { const a = at[i], e = at[i + 1], wd = e - a, y = G - 0.06 + i * 0.05; b.box(W + 2 * e, 0.02, wd, W / 2, y, -a - wd / 2, c).box(W + 2 * e, 0.02, wd, W / 2, y, H + a + wd / 2, c).box(wd, 0.02, H + 2 * a, -a - wd / 2, y, H / 2, c).box(wd, 0.02, H + 2 * a, W + a + wd / 2, y, H / 2, c); });
        for (let sd = 0; sd < 4; sd++) for (let i = 0; i < 16; i++) {
          const t = -30 + (i + 0.5) * ((sd % 2 ? H : W) + 60) / 16, k = (i * 37 + sd * 11) % 7, far = 10 + (i % 3) * 13, wide = 26 + (i % 4) * 7, hgt = 5 + k * 1.1 + (i % 3) * 3;
          const x = sd === 0 || sd === 2 ? t : sd === 1 ? W + far + wide * 0.4 : -far - wide * 0.4, y = sd === 0 ? -far - wide * 0.4 : sd === 2 ? H + far + wide * 0.4 : t;
          b.prism(7, wide, hgt, x, G + hgt / 2 - 0.4, y, [0x4a7a3c, 0x5d8a55, 0x7a9c78][i % 3], { tx: 0.4, tz: 0.5 });
        }
      } else {
      const bands = [0x2b6c98, 0x3a7ba4, 0x4c8bb0, 0x6199ba], at = [SEA, 16, 30, 48, 130];
      bands.forEach((c, i) => {
        const a = at[i], e = at[i + 1], wd = e - a;
        b.box(W + 2 * e, 0.02, wd, W / 2, 1.49, -a - wd / 2, c).box(W + 2 * e, 0.02, wd, W / 2, 1.49, H + a + wd / 2, c);
        b.box(wd, 0.02, H + 2 * a, -a - wd / 2, 1.49, H / 2, c).box(wd, 0.02, H + 2 * a, W + a + wd / 2, 1.49, H / 2, c);
      });
      for (let sd = 0; sd < 4; sd++) for (let i = 0; i < 6; i++) {
        const t = -40 + (i + 0.5) * ((sd % 2 ? H : W) + 80) / 6, hgt = 4 + ((i * 37 + sd * 11) % 5) * 1.4, far = 62 + (i % 2) * 6, wide = 34 + (i % 3) * 10;
        const x = sd === 0 || sd === 2 ? t : sd === 1 ? W + far : -far, y = sd === 0 ? -far : sd === 2 ? H + far : t;
        b.prism(6, wide, hgt, x, 1.5 + hgt / 2, y, i % 2 ? 0x7f9fb3 : 0x6f8fa6, { tx: 0.35, tz: 0.5 });
      }
      }
      const mesh = b.mesh(undefined, false);
      mesh.name = 'ground:horizon';
      group.add(mesh);
    }
    group.add(water);
  };

  return { top, side, beneath, hides: (x, y, l) => hidden.has(w.idx(x, y, l)), finish, patch: build, water, update };
}
