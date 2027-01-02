// Builds static Three.js meshes for the block world.
// Sim (x, y, z-up) maps to Three (x, z, y): Three's Y axis is height.
import * as THREE from 'three';
import { World, Shape, Mat, Edge, EDGE_H, DIRX, DIRY, rampT, rampDir, isRamp, isDiag, solidTop, inSolid, TOP_FLAT, TOP_PLANE, TOP_DOME, TOP_TENT, PLAIN } from '../sim/world';
import type { Ev } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import type { GameMap } from '../sim/gamemap';
import { lightGreen, sigDir, LanePt } from '../sim/lanes';
import { buildDeco } from './deco';
import { settleAll, settlingAll, Steps } from './art/settle';
import { buildBlocks, BlockSkins } from './blocks';
import { Tiles } from './tiles';
import { makeTree } from './art/props';
import { makeTrafficLight, makeEdge, EdgeKind } from './art/street';
import { makeGround, RAMP_TOP, RAMP_SIDE } from './ground';

// (0 to 10 are the muted town colours; 11 to 17 are pastels for seaside fronts: pink, mint, sky, peach, lemon, lilac, white)
const BUILDING = [0xb9a48c, 0x9c8f86, 0xa8553f, 0x7d8a99, 0xc2b280, 0x8a6f5a, 0x6e7f80, 0xb07d62, 0x9aa7ad, 0x7b6d8d, 0xa3a380,
  0xf2a7b8, 0x9fe0c8, 0xa5d4f0, 0xf7c59f, 0xf5e6a3, 0xc9b6ec, 0xf5f1e6];
const CONTAINER = [0xb03a2e, 0x2471a3, 0x239b56, 0xd68910, 0x7d3c98, 0xcaa20c];
const TOP: Record<number, number> = {
  [Mat.Dirt]: 0x6b5a45, [Mat.Road]: 0x3b3d42, [Mat.Pavement]: 0x8f9296, [Mat.Grass]: 0x4f8a3c, [Mat.Water]: 0x1f5f8b,
  [Mat.Parking]: 0x4a4c52, [Mat.Alley]: 0x6d6a66, [Mat.Plaza]: 0xb5ab98, [Mat.Stairs]: 0x7a7f87, [Mat.Wood]: 0x8a6b45,
  [Mat.Ramp]: 0xd9a514, [Mat.Sand]: 0xcdbb8a,
  [Mat.Cobble]: 0x8b7d6b, [Mat.Gravel]: 0x9a958a, [Mat.MetalDeck]: 0x6f7b85, [Mat.RoofTar]: 0x3f4247, [Mat.RoofGravel]: 0x7d7a73,
  [Mat.Tile]: 0xa9573f, [Mat.Ballast]: 0x5e5a55, [Mat.GrateMesh]: 0x55606a, [Mat.GlassPane]: 0x9fd3e6,
  [Mat.Brick]: 0xb9704f, [Mat.Whitewash]: 0xf2efe6, [Mat.Gilt]: 0xc99a2e, [Mat.Timber]: 0x5a3b24, [Mat.Stone]: 0x9e958a, [Mat.Pool]: 0x3f8fb5,
};
const WHITE = new THREE.Color(0xffffff);
const EDGE_COLOR = [0, 0xb8bec4, 0x8a6b45, 0x24282d, 0x8d8f92, 0xd9a514, 0x5b4630];

const PLAIN_HEX = Object.values(PLAIN).map(p => p[1]);
export function matColor(m: number, tint: number, top: boolean): number {
  // (asked for every face of the map, and there are only so many answers)
  const key = (m * 65536 + tint) * 2 + (top ? 1 : 0); let hex = MAT_COLORS.get(key);
  if (hex === undefined) MAT_COLORS.set(key, hex = workOutColor(m, tint, top));
  return hex;
}
const MAT_COLORS = new Map<number, number>();
function workOutColor(m: number, tint: number, top: boolean): number {
  if (m === Mat.Wall) {
    const c = new THREE.Color(BUILDING[tint % BUILDING.length]);
    if (top) c.multiplyScalar(0.62);
    return c.getHex();
  }
  if (m === Mat.Container) {
    const c = new THREE.Color(CONTAINER[tint % CONTAINER.length]);
    if (top) c.multiplyScalar(0.8);
    return c.getHex();
  }
  const c = new THREE.Color(m === Mat.Plain ? PLAIN_HEX[tint] : TOP[m] ?? 0x888888);
  if (!top) c.multiplyScalar(m === Mat.Road || m === Mat.Pavement || m === Mat.Parking ? 0.8 : 0.7);
  return c.getHex();
}

export class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  private c = new THREE.Color(); private hex = -1;
  quad(p: number[][], color: number, uvs?: number[][]) {
    // p: 4 corners in sim coords, counter-clockwise seen from outside
    const a = p[0], b = p[1], d = p[3];
    const ux = b[0] - a[0], uy = b[2] - a[2], uz = b[1] - a[1];
    const vx = d[0] - a[0], vy = d[2] - a[2], vz = d[1] - a[1];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    if (color !== this.hex) { this.hex = color; this.c.setHex(color); }
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const q = p[i];
      this.pos.push(q[0], q[2], q[1]);
      this.nor.push(nx, ny, nz);
      this.col.push(this.c.r, this.c.g, this.c.b);
      if (uvs) this.uv.push(uvs[i][0], uvs[i][1]); else this.uv.push(0, 0);
    }
  }
  mesh(mat: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return new THREE.Mesh(g, mat);
  }
}

/**
 * Smooth surfaces (sloping ground, domes, roofs): triangles that share their corners, so the
 * light falls across them as one curved surface instead of showing every facet.
 */
class SmoothBuilder {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private at = new Map<string, number>();
  private c = new THREE.Color();
  private vert(q: number[], color: number): number {
    const key = `${Math.round(q[0] * 256)},${Math.round(q[1] * 256)},${Math.round(q[2] * 256)}`;
    let i = this.at.get(key);
    if (i === undefined) {
      i = this.pos.length / 3;
      this.at.set(key, i);
      this.pos.push(q[0], q[2], q[1]);
      this.c.setHex(color);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
    return i;
  }
  /** Three corners in sim coordinates, anticlockwise seen from outside, each with its colour. */
  tri(a: number[], b: number[], c: number[], ca: number, cb: number, cc: number) {
    this.idx.push(this.vert(a, ca), this.vert(b, cb), this.vert(c, cc));
  }
  get empty() { return this.idx.length === 0; }
  mesh(mat: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

/** The map is drawn in patches this many blocks square (ground.ts and blocks.ts cut theirs the same). */
const PATCH = 48;
/** How long, in each frame, may go on making ready the patches that are not looked at yet (thousandths of a second; a frame has 16 at best). */
const AHEAD_MS = 3;

/** How finely a slope cell's top is drawn: this many strips each way. The physics splits it the same. */
const SLOPE_DRAW = 4;

function windowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, 64, 5);
  for (let i = 0; i < 2; i++) {
    g.fillStyle = '#2c3f55'; g.fillRect(8 + i * 32, 16, 16, 30);
    g.fillStyle = '#5d7c9c'; g.fillRect(8 + i * 32, 16, 16, 9);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Side directions: N, E, S, W with the two top-edge corners of each side (local coords).
const SIDE = [
  { dx: 0, dy: -1, a: [1, 0], b: [0, 0] },
  { dx: 1, dy: 0, a: [1, 1], b: [1, 0] },
  { dx: 0, dy: 1, a: [0, 1], b: [1, 1] },
  { dx: -1, dy: 0, a: [0, 0], b: [0, 1] },
];

/** Shared shader inputs for the cutaway: geometry that hides the player is dissolved. */
export interface CutUniforms {
  uFocus: { value: THREE.Vector3 }; uCam: { value: THREE.Vector3 };
  /** Height above which geometry may be cut (just over the player's head). */
  uCutH: { value: number };
  /** 1 when the player is under a roof or deck: dissolve a disc of everything overhead. */
  uCover: { value: number }; uOverR: { value: number };
  /** Radius of the tube cleared between camera and player (0 = off; used by the chase camera). */
  uLineR: { value: number };
}

/** Patch a standard material so it honours the cutaway uniforms. */
/**
 * cap: also draw the inside faces, in a flat dark colour. The world is a hollow shell, so
 * where the cutaway slices a wall or pillar you would otherwise look straight through its
 * far side; with the inside filled dark, the cut reads as solid.
 */
function cutaway<T extends THREE.Material>(mat: T, u: CutUniforms, cap = false): T {
  if (cap) mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWp;
        uniform vec3 uFocus; uniform vec3 uCam;
        uniform float uCutH; uniform float uCover; uniform float uOverR; uniform float uLineR;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vWp.y > uCutH) {
          float keep = 1.0;
          if (uCover > 0.0) keep = min(keep, mix(1.0, smoothstep(uOverR - 2.0, uOverR, distance(vWp.xz, uFocus.xz)), uCover));
          if (keep < 1.0) {
            float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (n >= keep) discard;
          }
        }`);
    if (cap) shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (!gl_FrontFacing) gl_FragColor = vec4(0.15, 0.155, 0.17, 1.0);`);
  };
  return mat;
}

export interface WorldMeshes {
  cut: CutUniforms;
  group: THREE.Group; water: THREE.Mesh; lights: THREE.InstancedMesh; lightInfo: { inter: number; dir: number }[];
  update(time: number): void;
  /** The buildings' fronts and roofs (src/render/blocks.ts), where the map has buildings. */
  blocks: BlockSkins | null;
  /** Hide a glass block or thin edge that the simulation just broke. */
  onBreak(e: Extract<Ev, { t: 'break' }>): void;
  /** Put back every pane and rail broken so far (a new match starts on a mended map). */
  mend(): void;
  /**
   * For a world not built whole: show the patches of the map that touch this rectangle of it (and a little more), and take away those
   * well clear of it. A patch is made ready, its surfaces settled among its neighbours', the first time it is shown.
   */
  view(x0: number, y0: number, x1: number, y1: number): void;
  /** How much of what is in the picture is not yet drawn as it should be. */
  waiting(): number;
  /** Do something to everything in the patches that are made but not in the picture just now (those that are in it are found from the group). */
  unseen(f: (o: THREE.Object3D) => void): void;
}

/** A billboard's face: its message in big letters on a flat colour, with a border. */
function boardTexture(text: string, colour: number, ink: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 160;
  const g = c.getContext('2d')!;
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = hex(ink); g.fillRect(0, 0, 384, 160);
  g.fillStyle = hex(colour); g.fillRect(8, 8, 368, 144);
  g.fillStyle = hex(ink);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // one line or two, as large as will fit
  const words = text.split(' ');
  let lines = [text];
  if (text.length > 12 && words.length > 1) { const half = Math.ceil(words.length / 2); lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]; }
  let size = lines.length === 1 ? 84 : 58;
  for (;;) { g.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`; if (size <= 20 || Math.max(...lines.map(l => g.measureText(l).width)) <= 340) break; size -= 4; }
  lines.forEach((l, i) => g.fillText(l, 192, 80 + (i - (lines.length - 1) / 2) * size * 1.05));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A place's name board: its emblem (see SIGNS) on the left and its name beside it, in the place's own two colours. */
function signTexture(text: string, sg: [string[], number, number], aspect: number): THREE.Texture {
  const c = document.createElement('canvas');
  const H = 128, W = Math.round(H * aspect);
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = hex(sg[2]); g.fillRect(0, 0, W, H);
  g.fillStyle = hex(sg[1]); g.fillRect(5, 5, W - 10, H - 10);
  // the emblem, five dots by five
  const px = (H - 36) / 5, ex = 16, ey = 18;
  g.fillStyle = hex(sg[2]);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (sg[0][j][i] === '#') g.fillRect(ex + i * px, ey + j * px, px + 0.5, px + 0.5);
  // the name, on one line or two, as large as will fit beside it
  const x0 = ex + px * 5 + 14, room = W - x0 - 14;
  const words = text.split(' ');
  let lines = [text];
  if (text.length > 9 && words.length > 1) { let best = 1, bd = 1e9; for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < bd) { bd = d; best = k; } } lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')]; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = lines.length === 1 ? 76 : 50;
  for (;;) { g.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`; if (size <= 16 || Math.max(...lines.map(l => g.measureText(l).width)) <= room) break; size -= 3; }
  lines.forEach((l, i) => g.fillText(l, x0 + room / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The sign on each kind of place's roof: five rows of five dots, the plate's colour, the dots' colour. */
const SIGNS: Record<string, [string[], number, number]> = {
  hospital: [['..#..', '..#..', '#####', '..#..', '..#..'], 0xf5f1e6, 0xd22b2b],
  police: [['#.#.#', '#####', '.###.', '.###.', '..#..'], 0x1f3a6e, 0xf0c419],
  fire: [['..#..', '.##..', '.###.', '#####', '.###.'], 0xf0c419, 0xc0392b],
  school: [['.####', '#....', '.###.', '....#', '####.'], 0x2e4053, 0xf5e6a3],
  university: [['#...#', '#...#', '#...#', '#...#', '.###.'], 0x4a235a, 0xf5f1e6],
  bank: [['.####', '#.#..', '.###.', '..#.#', '####.'], 0x1e5631, 0xf0c419],
  court: [['.###.', '#....', '#....', '#....', '.###.'], 0x5d4037, 0xf5f1e6],
  cityhall: [['#...#', '#...#', '#####', '#...#', '#...#'], 0x2c3e50, 0xf5f1e6],
  museum: [['#...#', '##.##', '#.#.#', '#...#', '#...#'], 0x6d4c41, 0xf5e6a3],
  church: [['..#..', '.###.', '..#..', '..#..', '..#..'], 0x5d6d7e, 0xf5f1e6],
  gas: [['.###.', '#....', '#.###', '#...#', '.###.'], 0xc0392b, 0xf5f1e6],
  bodyshop: [['####.', '#...#', '####.', '#..#.', '#...#'], 0x1c1c1c, 0x9fe0c8],
  dealer: [['.....', '.###.', '#####', '#.#.#', '.....'], 0x1b4f72, 0xf5f1e6],
  mall: [['.#.#.', '#####', '#...#', '#...#', '#####'], 0x7d3c98, 0xf5e6a3],
  depot: [['####.', '#...#', '####.', '#...#', '####.'], 0x2e4053, 0xf0c419],
  market: [['#####', '#.#.#', '#####', '.#.#.', '.....'], 0x1e8449, 0xf5f1e6],
};

/**
 * Everything of the map that stands still. It is made in patches. Built `whole`, as the lab and the tests want it, every patch is
 * in the group; otherwise only those that `view` has been asked for, so that a city costs to draw what a street of it costs.
 */
export function buildWorld(map: GameMap, whole = true): WorldMeshes {
  const w = map.world;
  const W = w.w, H = w.h, LV = w.lv, G = w.ground;
  // ---- the patches: whatever stands in one goes in its group, and `rest` holds what belongs to none (the water, the horizon, the lamps)
  const NX = Math.ceil(W / PATCH), NY = Math.ceil(H / PATCH);
  /** `state`: 0 nothing made, 1 its blocks walked, 2 its meshes made, 3 those settled, so that it can be shown. */
  interface Patch { x0: number; y0: number; x1: number; y1: number; g: THREE.Group; state: number }
  const patches: Patch[] = [], rest = new THREE.Group();
  for (let py = 0; py < NY; py++) for (let px = 0; px < NX; px++) { const g = new THREE.Group(); g.userData.patch = patches.length; patches.push({ x0: px * PATCH, y0: py * PATCH, x1: Math.min(W, (px + 1) * PATCH), y1: Math.min(H, (py + 1) * PATCH), g, state: 0 }); }
  rest.userData.patch = -1;
  const patchAt = (x: number, y: number) => patches[Math.max(0, Math.min(NY - 1, Math.floor(y / PATCH))) * NX + Math.max(0, Math.min(NX - 1, Math.floor(x / PATCH)))];
  /** Where what is being added comes in the order things are drawn. A patch is settled among its neighbours by it (art/settle.ts), so it goes up as each kind of thing is done. */
  let rank = 0;
  const put = (o: THREE.Object3D, pt: Patch, r = rank) => { o.userData.rank = r; pt.g.add(o); };
  const place = (o: THREE.Object3D, x: number, y: number, r = rank) => put(o, patchAt(x, y), r);
  /** Something made without regard to patches: it goes to the patch it stands in, or to `rest` if it is spread wider than one. */
  const box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3();
  const placeWhere = (o: THREE.Object3D) => {
    box.setFromObject(o); box.getSize(size); box.getCenter(mid);
    if (box.isEmpty() || size.x > PATCH || size.z > PATCH) { o.userData.rank = rank; rest.add(o); } else place(o, mid.x, mid.z);
  };
  /** One builder to each patch, made as it is first drawn into. */
  const sheets = <T>(make: () => T) => { const all = new Map<Patch, T>(), of = (pt: Patch) => { let b = all.get(pt); if (!b) all.set(pt, b = make()); return b; }; return { all, of, at: (x: number, y: number) => of(patchAt(x, y)) }; };
  const flats = sheets(() => new Builder()), wallses = sheets(() => new Builder()), markses = sheets(() => new Builder()), smooths = sheets(() => new SmoothBuilder()), roads = sheets(() => new Builder());
  /** The builders of the patch being drawn into. */
  let flat = flats.of(patches[0]), walls = wallses.of(patches[0]), marks = markses.of(patches[0]), smooth = smooths.of(patches[0]), roadB = roads.of(patches[0]);
  const cut: CutUniforms = { uFocus: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uCutH: { value: 1e6 }, uCover: { value: 0 }, uOverR: { value: 7 }, uLineR: { value: 0 } };
  // the buildings are drawn for themselves (fronts, roofs, landmarks): their cells are left out of the plain blocks below
  const skins = buildBlocks(map, m => cutaway(m, cut));
  // the ground and what lies on it (ground.ts): it takes the tops and banks of the ground as the blocks are walked, and draws the rest from the map
  const gnd = makeGround(map, mat => cutaway(mat, cut));
  const glasses = sheets<{ x: number; y: number; l: number }[]>(() => []), edgeses = sheets<{ x: number; y: number; l: number; d: number; t: number }[]>(() => []), treeses = sheets<{ x: number; y: number; z: number }[]>(() => []);
  let glass = glasses.of(patches[0]), edges = edgeses.of(patches[0]), trees = treeses.of(patches[0]);
  const into = (pt: Patch) => { flat = flats.of(pt); walls = wallses.of(pt); smooth = smooths.of(pt); glass = glasses.of(pt); edges = edgeses.of(pt); trees = treeses.of(pt); };
  // Sloping ground that covers the whole of its cell (no corner below its floor) hides the top of
  // the block under it, and draws its own surface right down to that floor.
  const slopeCovers = (x: number, y: number, l: number) => { if (l >= LV) return false; const i = w.idx(x, y, l); return w.shape[i] === Shape.Slope && Math.min(w.cornerH(i, 0), w.cornerH(i, 1), w.cornerH(i, 2), w.cornerH(i, 3)) >= 0; };
  const cube = (x: number, y: number, l: number) => w.inb(x, y) && l >= 0 && l < LV && w.shape[w.idx(x, y, l)] === Shape.Cube && w.mat[w.idx(x, y, l)] !== Mat.Tree;

  // Curved roads are drawn as smooth ribbons (below): asphalt, and a pavement each side. The
  // road and pavement cells under them, where no straight road shares them, are drawn in
  // whatever the ground round about is paved in, so no stepped edge of cells shows.
  // (a map that carries its ground in true shapes has its roads there: map/groundplan.ts)
  const ribbons = w.zones.some(z => z.type === 'deco' && z.params?.kind === 'ground') ? [] : w.zones.filter(z => z.type === 'deco' && z.params && z.params.kind === 'road').map(z => ({ w: z.params!.w as number, z: z.params!.z as number, pts: (z.params!.pts as string).split(';').map(q => q.split(',').map(Number)) }));
  const under = new Set<number>();
  if (ribbons.length) {
    const lg0 = map.lanes;
    const straight = (x: number, y: number, z: number) => { const sg = lg0.segAt(x + 0.5, y + 0.5, z); if (sg && !sg.pts) return true; const j = lg0.juncAt(x + 0.5, y + 0.5, z); return !!j && (j.ins.some(o => !lg0.segs[o].pts) || j.outs.some(o => !lg0.segs[o].pts)); };
    for (const rb of ribbons) for (let k = 0; k < rb.pts.length - 1; k++) {
      const [ax, ay] = rb.pts[k], [bx, by] = rb.pts[k + 1], reach = rb.w / 2 + 2.3;
      for (let y = Math.floor(Math.min(ay, by) - reach); y <= Math.floor(Math.max(ay, by) + reach); y++) for (let x = Math.floor(Math.min(ax, bx) - reach); x <= Math.floor(Math.max(ax, bx) + reach); x++) {
        if (!w.inb(x, y) || under.has(w.i2(x, y)) || straight(x, y, rb.z)) continue;
        const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * ex + (y + 0.5 - ay) * ey) / (ex * ex + ey * ey || 1)));
        if (Math.hypot(x + 0.5 - ax - ex * t, y + 0.5 - ay - ey * t) <= reach) under.add(w.i2(x, y));
      }
    }
  }

  for (const i of under) gnd.beneath.add(i);

  // what the ground near a cell is paved in, leaving out roads and pavements themselves: the nearest such cell, looking further out ring by ring
  const nearMat = new Map<number, number>();
  const groundNear = (x: number, y: number): number => {
    const key = w.i2(x, y), got = nearMat.get(key);
    if (got !== undefined) return got;
    let found: number = Mat.Pavement;
    search: for (let r = 1; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !w.inb(x + dx, y + dy)) continue;
      const j = w.idx(x + dx, y + dy, G - 1), mm = w.mat[j];
      if (w.shape[j] === Shape.Cube && mm !== Mat.Road && mm !== Mat.Pavement && mm !== Mat.Water && !w.shape[w.idx(x + dx, y + dy, G)]) { found = mm; break search; }
    }
    nearMat.set(key, found);
    return found;
  };

  /** Walk the blocks of one patch: their faces go to its builders, and to the ground those that are the ground's. */
  const walkCells = function* (pt: Patch): Steps { into(pt);
  for (let l = 0; l < LV; l++)
    for (let y = pt.y0; y < pt.y1; y++, yield)
      for (let x = pt.x0; x < pt.x1; x++) {
        const i = w.idx(x, y, l);
        const s = w.shape[i];
        if (!s || gnd.hides(x, y, l)) continue;
        if (s === Shape.Cube && skins && skins.owns(x, y, l)) continue;
        const tint = w.tint[i];
        const m = (w.mat[i] === Mat.Road || w.mat[i] === Mat.Pavement) && l === G - 1 && under.has(w.i2(x, y)) ? groundNear(x, y) : w.mat[i];
        if (m === Mat.Tree) { trees.push({ x: x + 0.5, y: y + 0.5, z: l }); continue; }
        if (s === Shape.Glass) { glass.push({ x, y, l }); continue; }
        if (s === Shape.Slab) {
          if (m === Mat.Water) continue; // drawn by the water plane
          const top = matColor(m, tint, true), side = matColor(m, tint, false);
          if (!gnd.top(m, x, y, l + 0.5, 1)) flat.quad([[x, y, l + 0.5], [x, y + 1, l + 0.5], [x + 1, y + 1, l + 0.5], [x + 1, y, l + 0.5]], top);
          for (const sd of SIDE) {
            if (cube(x + sd.dx, y + sd.dy, l)) continue;
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            flat.quad([[ax, ay, l + 0.5], [ax, ay, l], [bx, by, l], [bx, by, l + 0.5]], side);
          }
          continue;
        }
        if (s === Shape.Grate) {
          // a thin open-mesh platform: top face plus a shallow rim
          const top = matColor(Mat.GrateMesh, 0, true), side = matColor(Mat.GrateMesh, 0, false);
          flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], top);
          for (const sd of SIDE) {
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            flat.quad([[ax, ay, l + 1], [ax, ay, l + 0.88], [bx, by, l + 0.88], [bx, by, l + 1]], side);
          }
          continue;
        }
        if (s >= Shape.StairN && s <= Shape.StairW) {
          // eight treads rising towards the stair's direction, in two tones turn about, as the lab draws a flight (art/ground.ts makeStairs)
          const d = rampDir(s);
          const top0 = matColor(m, tint, true), top1 = new THREE.Color(top0).multiplyScalar(1.12).getHex(), side = matColor(m, tint, false);
          for (let k = 0; k < 8; k++) {
            const a = k / 8, b = (k + 1) / 8, hgt = l + b, top = k % 2 ? top0 : top1;
            let x0 = x, x1 = x + 1, y0 = y, y1 = y + 1;
            if (d === 0) { y1 = y + 1 - a; y0 = y + 1 - b; } else if (d === 2) { y0 = y + a; y1 = y + b; }
            else if (d === 1) { x0 = x + a; x1 = x + b; } else { x1 = x + 1 - a; x0 = x + 1 - b; }
            flat.quad([[x0, y0, hgt], [x0, y1, hgt], [x1, y1, hgt], [x1, y0, hgt]], top);
            // (a side that stands against a solid block is not drawn: nobody sees it, and it would lie in one plane with the block's own face)
            if (y0 > y || !cube(x, y - 1, l)) flat.quad([[x1, y0, hgt], [x1, y0, l], [x0, y0, l], [x0, y0, hgt]], side);
            if (x1 < x + 1 || !cube(x + 1, y, l)) flat.quad([[x1, y1, hgt], [x1, y1, l], [x1, y0, l], [x1, y0, hgt]], side);
            if (y1 < y + 1 || !cube(x, y + 1, l)) flat.quad([[x0, y1, hgt], [x0, y1, l], [x1, y1, l], [x1, y1, hgt]], side);
            if (x0 > x || !cube(x - 1, y, l)) flat.quad([[x0, y0, hgt], [x0, y0, l], [x0, y1, l], [x0, y1, hgt]], side);
          }
          continue;
        }
        if (s === Shape.Cube) {
          if (!cube(x, y, l + 1) && m !== Mat.Water && !slopeCovers(x, y, l + 1)) {
            let col = matColor(m, tint, true);
            if (m === Mat.Road || m === Mat.Pavement || m === Mat.Grass) {
              const c = new THREE.Color(col);
              c.multiplyScalar(0.96 + (((x * 7 + y * 13) % 5) / 5) * 0.08);
              col = c.getHex();
            }
            // Roofs get lighter the higher they are, and every roof edge with a drop beyond it
            // carries a pale lip. Without these, a roof that happens to share its colour with the
            // one below it reads as one flat surface from above.
            const up = l + 1 - G;
            if (up > 0 && m !== Mat.Road) {
              const c = new THREE.Color(col);
              c.multiplyScalar(Math.min(1.3, 0.9 + up * 0.05));
              col = c.getHex();
              const lip = c.clone().lerp(WHITE, 0.3).getHex();
              const t = 0.09, z = l + 1.012;
              if (!cube(x, y - 1, l)) flat.quad([[x, y, z], [x, y + t, z], [x + 1, y + t, z], [x + 1, y, z]], lip);
              if (!cube(x, y + 1, l)) flat.quad([[x, y + 1 - t, z], [x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1 - t, z]], lip);
              if (!cube(x - 1, y, l)) flat.quad([[x, y, z], [x, y + 1, z], [x + t, y + 1, z], [x + t, y, z]], lip);
              if (!cube(x + 1, y, l)) flat.quad([[x + 1 - t, y, z], [x + 1 - t, y + 1, z], [x + 1, y + 1, z], [x + 1, y, z]], lip);
            }
            if (!gnd.top(m, x, y, l + 1, up > 0 && m !== Mat.Road ? Math.min(1.3, 0.9 + up * 0.05) : 1)) flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], col);
          }
          // a plain floor under buildings, seen only when the cutaway opens them up
          if (l === G - 1 && cube(x, y, l + 1)) flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], 0x2b2d31);
          if (l === 0) continue; // nothing looks at the sides of the sea floor
          for (const sd of SIDE) {
            if (cube(x + sd.dx, y + sd.dy, l)) continue;
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            const p = [[ax, ay, l + 1], [ax, ay, l], [bx, by, l], [bx, by, l + 1]];
            if (m === Mat.Wall && l >= 2) walls.quad(p, matColor(m, tint, false), [[0, 1], [0, 0], [1, 0], [1, 1]]);
            else if (!gnd.side(m, x, y, l, sd.dx, sd.dy)) flat.quad(p, matColor(m, tint, false));
          }
        } else if (isRamp(s)) {
          // ramp: sloped top plus filled sides
          const h = (fx: number, fy: number) => l + rampT(s, fx, fy);
          // (a car ramp is dark, with yellow painted on it: ground.ts)
          const top = m === Mat.Ramp ? RAMP_TOP : matColor(m, tint, true), side = m === Mat.Ramp ? RAMP_SIDE : matColor(m, tint, false);
          flat.quad([[x, y, h(0, 0)], [x, y + 1, h(0, 1)], [x + 1, y + 1, h(1, 1)], [x + 1, y, h(1, 0)]], top);
          for (const sd of SIDE) {
            const ha = h(sd.a[0], sd.a[1]), hb = h(sd.b[0], sd.b[1]);
            if (ha - l < 0.01 && hb - l < 0.01 || cube(x + sd.dx, y + sd.dy, l)) continue;
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            flat.quad([[ax, ay, ha], [ax, ay, l], [bx, by, l], [bx, by, hb]], side);
          }
        } else if (s === Shape.Slope) {
          // Sloping ground. A steep surface runs through a stack of slope cells that all hold
          // the same corners; the whole of it is drawn once, from the top cell of the stack.
          if (l + 1 < LV && w.shape[w.idx(x, y, l + 1)] === Shape.Slope) continue;
          let lb = l;
          while (lb > 0 && w.shape[w.idx(x, y, lb - 1)] === Shape.Slope) lb--;
          const N = SLOPE_DRAW, whole = slopeCovers(x, y, lb);
          const hAt = (fx: number, fy: number) => Math.max(lb, l + w.slopeT(i, fx, fy));
          const base = new THREE.Color(matColor(m, tint, true)), tmp = new THREE.Color();
          // (a little lighter the higher it stands, so a dome or a hill reads as a form from above)
          const shade = (h: number) => tmp.copy(base).multiplyScalar(1 + Math.min(0.3, Math.max(0, h - G) * 0.035)).getHex();
          for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
            const f0 = k / N, f1 = (k + 1) / N, g0 = j / N, g1 = (j + 1) / N;
            const a = hAt(f0, g0), b = hAt(f0, g1), c = hAt(f1, g1), d = hAt(f1, g0);
            if (!whole && Math.max(a, b, c, d) <= lb + 1e-6) continue; // not here: the cell below shows its own top
            const pa = [x + f0, y + g0, a], pb = [x + f0, y + g1, b], pc = [x + f1, y + g1, c], pd = [x + f1, y + g0, d];
            const ca = shade(a), cb = shade(b), cc = shade(c), cd = shade(d);
            // split along the diagonal that keeps the surface smoothest
            // (a triangle lying flat on the floor of the stack is left out: the block below shows its own top there, and two faces in one plane flicker)
            const tri = (p: number[], q: number[], r: number[], cp: number, cq: number, cr: number) => { if (whole || Math.max(p[2], q[2], r[2]) > lb + 1e-6) smooth.tri(p, q, r, cp, cq, cr); };
            if (Math.abs(a - c) <= Math.abs(b - d)) { tri(pa, pb, pc, ca, cb, cc); tri(pa, pc, pd, ca, cc, cd); }
            else { tri(pa, pb, pd, ca, cb, cd); tri(pb, pc, pd, cb, cc, cd); }
          }
          // sides: wherever the ground beyond this edge is lower than the slope's own edge
          const side = matColor(m, tint, false);
          for (const sd of SIDE) {
            for (let k = 0; k < N; k++) {
              const t0 = k / N, t1 = (k + 1) / N;
              const fa = [sd.a[0] + (sd.b[0] - sd.a[0]) * t0, sd.a[1] + (sd.b[1] - sd.a[1]) * t0], fb = [sd.a[0] + (sd.b[0] - sd.a[0]) * t1, sd.a[1] + (sd.b[1] - sd.a[1]) * t1];
              const ha = hAt(fa[0], fa[1]), hb = hAt(fb[0], fb[1]);
              if (ha <= lb + 0.004 && hb <= lb + 0.004) continue;
              // what stands beyond the edge, at the middle of this piece
              const mx = x + (fa[0] + fb[0]) / 2 + sd.dx * 0.01, my = y + (fa[1] + fb[1]) / 2 + sd.dy * 0.01;
              const top = Math.max(ha, hb), beyond = w.inb(Math.floor(mx), Math.floor(my)) ? w.surface(mx, my, top + 0.01) : 0;
              if (beyond >= (ha + hb) / 2 - 0.004) continue;
              flat.quad([[x + fa[0], y + fa[1], ha], [x + fa[0], y + fa[1], lb], [x + fb[0], y + fb[1], lb], [x + fb[0], y + fb[1], hb]], side);
            }
          }
        } else if (isDiag(s)) {
          // a diagonal wall: a block cut corner to corner
          const kd = s - Shape.DiagNW, top = matColor(m, tint, true), sideC = matColor(m, tint, false);
          const CXs = [x, x + 1, x + 1, x], CYs = [y, y, y + 1, y + 1], skip = (kd + 2) & 3;
          const v: number[][] = [];
          for (let q = 0; q < 4; q++) if (q !== skip) v.push([CXs[q], CYs[q]]);
          // (corners run NW, NE, SE, SW; seen from above that is clockwise, so the top is wound the other way)
          if (!(l + 1 < LV && w.shape[w.idx(x, y, l + 1)])) {
            const up = l + 1 - G, c = new THREE.Color(top);
            if (up > 0) c.multiplyScalar(Math.min(1.3, 0.9 + up * 0.05));
            flat.quad([[v[0][0], v[0][1], l + 1], [v[2][0], v[2][1], l + 1], [v[1][0], v[1][1], l + 1], [v[1][0], v[1][1], l + 1]], c.getHex());
          }
          for (let e2 = 0; e2 < 3; e2++) {
            const a = v[e2], b = v[(e2 + 1) % 3];
            const slant = a[0] !== b[0] && a[1] !== b[1];
            if (!slant) {
              // a square side: hidden if the cell beyond it is a full block
              const ox = a[0] === b[0] ? (a[0] === x ? -1 : 1) : 0, oy = a[1] === b[1] ? (a[1] === y ? -1 : 1) : 0;
              if (cube(x + ox, y + oy, l)) continue;
            }
            const p = [[b[0], b[1], l + 1], [b[0], b[1], l], [a[0], a[1], l], [a[0], a[1], l + 1]];
            if (m === Mat.Wall && l >= 2) walls.quad(p, sideC, [[0, 1], [0, 0], [slant ? 1.414 : 1, 0], [slant ? 1.414 : 1, 1]]);
            else flat.quad(p, sideC);
          }
        }
      }
  };

  // ---- free-form solids: each drawn as itself, with the patch the middle of its outline stands in
  const solidsOf = new Map<Patch, typeof w.solids>();
  for (const s of w.solids) { const pt = patchAt(s.px.reduce((a, b) => a + b, 0) / s.px.length, s.py.reduce((a, b) => a + b, 0) / s.py.length), l = solidsOf.get(pt); if (l) l.push(s); else solidsOf.set(pt, [s]); }
  const walkSolids = function* (pt: Patch): Steps {
    const col = new THREE.Color();
    into(pt);
    for (const s of solidsOf.get(pt) ?? []) {
      yield;
      // (a tree's trunk: the tree is drawn where it stands, not the post that stops you)
      if (s.mat === Mat.Tree && !s.skinned) { trees.push({ x: s.px.reduce((a, b) => a + b, 0) / s.px.length, y: s.py.reduce((a, b) => a + b, 0) / s.py.length, z: s.z0 }); continue; }
      if (s.skinned) continue; // (render/houses.ts)
      const n = s.px.length, sideC = matColor(s.mat, s.tint, false);
      const up = s.z1 - G;
      col.setHex(matColor(s.mat, s.tint, true)); if (up > 0 && s.top === TOP_FLAT) col.multiplyScalar(Math.min(1.3, 0.9 + up * 0.05));
      const topC = col.getHex();
      // walls: from the foot (or from the top of a lower neighbour that covers the side) up to the top
      for (let i2 = 0, j = n - 1; i2 < n; j = i2++) {
        const ax = s.px[j], ay = s.py[j], bx = s.px[i2], by = s.py[i2], ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey);
        if (L < 1e-4) continue;
        const ta = solidTop(s, ax + (s.cx - ax) * 1e-4 * (s.top ? 1 : 0), ay + (s.cy - ay) * 1e-4 * (s.top ? 1 : 0)), tb = solidTop(s, bx + (s.cx - bx) * 1e-4 * (s.top ? 1 : 0), by + (s.cy - by) * 1e-4 * (s.top ? 1 : 0));
        const za = s.top === TOP_FLAT || s.top === TOP_DOME || s.top === TOP_TENT ? s.z1 : ta, zb = s.top === TOP_FLAT || s.top === TOP_DOME || s.top === TOP_TENT ? s.z1 : tb;
        if (s.top === TOP_PLANE) {
          // a ramp's side: drawn in short pieces, each from whatever stands beside it there up to the ramp
          const np = Math.max(1, Math.ceil(L * 3));
          for (let k = 0; k < np; k++) {
            const t0 = k / np, t1 = (k + 1) / np, x0 = ax + ex * t0, y0 = ay + ey * t0, x1 = ax + ex * t1, y1 = ay + ey * t1;
            const h0 = solidTop(s, x0, y0), h1 = solidTop(s, x1, y1);
            const qx = (x0 + x1) / 2 + (ey / L) * 0.03, qy = (y0 + y1) / 2 - (ex / L) * 0.03;
            const ft = w.inb(Math.floor(qx), Math.floor(qy)) ? Math.max(s.z0, w.surface(qx, qy, Math.max(h0, h1) + 0.01)) : s.z0;
            if (ft >= (h0 + h1) / 2 - 0.02) continue; // (judged at the middle, where ft was taken: where two roofs meet along a hip there is no side to see)
            flat.quad([[x1, y1, Math.max(h1, ft)], [x1, y1, ft], [x0, y0, ft], [x0, y0, Math.max(h0, ft)]], sideC);
          }
          continue;
        }
        // What covers a side is not the same all along it: a neighbour may stand against one end only. So it is looked at in short
        // stretches, and drawn down to whatever covers each. (Judged at its middle alone, a side half covered was left out whole.)
        const footAt = (t: number) => {
          const x = ax + ex * t + (ey / L) * 0.03, y = ay + ey * t - (ex / L) * 0.03; let foot = s.z0;
          if (w.inb(Math.floor(x), Math.floor(y))) { const c = Math.floor(y) * W + Math.floor(x); for (let q = 0; q < w.sN![c]; q++) { const o = w.solids[w.sList![w.sAt![c] + q]]; if (o !== s && o.z0 <= foot + 0.01 && inSolid(o, x, y)) foot = Math.max(foot, solidTop(o, x, y)); } }
          return foot;
        };
        const np = Math.max(1, Math.ceil(L * 8)), runs: { t0: number; t1: number; foot: number }[] = [];
        for (let k = 0; k < np; k++) {
          const foot = footAt((k + 0.5) / np), r = runs[runs.length - 1];
          if (r && Math.abs(r.foot - foot) < 0.005) { r.t1 = (k + 1) / np; continue; }
          // (where one gives way to the next is found to a hair: a face carried on too far would lie in one plane with the neighbour's own)
          let a = (k - 0.5) / np, b = (k + 0.5) / np; if (r) { for (let n = 0; n < 10; n++) { const m = (a + b) / 2; if (Math.abs(footAt(m) - r.foot) < 0.005) a = m; else b = m; } r.t1 = b; }
          runs.push({ t0: r ? b : 0, t1: (k + 1) / np, foot });
        }
        for (const { t0, t1, foot } of runs) {
          const x0 = ax + ex * t0, y0 = ay + ey * t0, x1 = ax + ex * t1, y1 = ay + ey * t1, h0 = za + (zb - za) * t0, h1 = za + (zb - za) * t1;
          if (foot >= Math.max(h0, h1) - 0.01) continue;
          const p = [[x1, y1, Math.max(h1, foot)], [x1, y1, foot], [x0, y0, foot], [x0, y0, Math.max(h0, foot)]], hgt = Math.max(h0, h1) - foot;
          if ((s.mat === Mat.Wall || s.mat === Mat.Brick) && hgt >= 1.5) { const u = Math.max(1, Math.round(L * (t1 - t0))), v = Math.max(1, Math.round(hgt)); walls.quad(p, sideC, [[u, v], [u, 0], [0, 0], [0, v]]); }
          else flat.quad(p, sideC);
        }
      }
      // the top
      if (s.top === TOP_DOME) {
        const R = 8, shade = (h: number) => col.setHex(matColor(s.mat, s.tint, true)).multiplyScalar(1 + Math.min(0.3, Math.max(0, h - G) * 0.02)).getHex();
        const pt = (k: number, ring: number) => { const th = (ring / R) * Math.PI / 2, c = Math.cos(th); const vx = s.px[k] - s.cx, vy = s.py[k] - s.cy; return [s.cx + vx * c, s.cy + vy * c, s.z1 + s.h * Math.sin(th) * Math.min(1, Math.hypot(vx, vy) / s.r)]; };
        for (let ring = 0; ring < R; ring++) for (let i2 = 0, j = n - 1; i2 < n; j = i2++) {
          const li = pt(i2, ring), lj = pt(j, ring), ui = pt(i2, ring + 1), uj = pt(j, ring + 1);
          smooth.tri(li, lj, uj, shade(li[2]), shade(lj[2]), shade(uj[2]));
          if (ring < R - 1) smooth.tri(li, uj, ui, shade(li[2]), shade(uj[2]), shade(ui[2]));
        }
      } else if (s.top === TOP_TENT) {
        // (a tent on a house is its tiled roof, whatever the walls are made of)
        const apex = [s.cx, s.cy, s.z1 + s.h], roofC = s.mat === Mat.Brick || s.mat === Mat.Wall ? matColor(Mat.Tile, 0, true) : topC;
        for (let i2 = 0, j = n - 1; i2 < n; j = i2++) flat.quad([apex, [s.px[i2], s.py[i2], s.z1], [s.px[j], s.py[j], s.z1], [s.px[j], s.py[j], s.z1]], roofC);
      } else {
        const h0 = solidTop(s, s.px[0], s.py[0]);
        for (let k = 1; k < n - 1; k++) {
          const ha = solidTop(s, s.px[k + 1], s.py[k + 1]), hb = solidTop(s, s.px[k], s.py[k]);
          if (Math.max(h0, ha, hb) <= s.z0 + 0.002) continue; // lying on the ground it stands on
          if (Math.abs((s.px[k] - s.px[0]) * (s.py[k + 1] - s.py[0]) - (s.py[k] - s.py[0]) * (s.px[k + 1] - s.px[0])) < 1e-3) continue; // three corners in a line: no top at all, only a sliver standing in the side
          flat.quad([[s.px[0], s.py[0], h0], [s.px[k + 1], s.py[k + 1], ha], [s.px[k], s.py[k], hb], [s.px[k], s.py[k], hb]], topC);
        }
      }
    }
  };

  // ---- curved roads: a smooth ribbon of asphalt with a pale kerb line each side. Each stretch of one is drawn with the patch its middle is in.
  const drawRoads = (pt: Patch) => { roadB = roads.of(pt); let rbN = 0;
  for (const rb of ribbons) {
    // (each road a hair higher than the last, so where two meet neither flickers through the other)
    const P = rb.pts, zr = rb.z + 0.008 + (rbN++ % 4) * 0.001, hw = rb.w / 2;
    const off = (k: number, d: number) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; const hx = b[0] - a[0], hy = b[1] - a[1], L = Math.hypot(hx, hy) || 1; return [P[k][0] - (hy / L) * d, P[k][1] + (hx / L) * d, zr]; };
    // the pavement: a block wide each side, under the asphalt, with a darker line along its outer edge
    const pv = (k: number, d: number, z: number) => { const q = off(k, d); q[2] = z; return q; };
    for (let k = 0; k < P.length - 1; k++) {
      if (patchAt((P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2) !== pt) continue;
      const pw = hw + 1.05, zp = rb.z + 0.002;
      roadB.quad([pv(k, -pw, zp), pv(k, pw, zp), pv(k + 1, pw, zp), pv(k + 1, -pw, zp)], 0x8f9296);
      // (the edge line lies lower than any pavement, so where two roads meet it does not run across the other's pavement)
      for (const sd of [-1, 1]) { const ze = rb.z + 0.001, a0 = pv(k, sd * pw, ze), a1 = pv(k, sd * (pw + 0.07), ze), b0 = pv(k + 1, sd * pw, ze), b1 = pv(k + 1, sd * (pw + 0.07), ze); roadB.quad(sd < 0 ? [a1, a0, b0, b1] : [a0, a1, b1, b0], 0x6f7275); }
    }
    for (let k = 0; k < P.length - 1; k++) {
      if (patchAt((P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2) !== pt) continue;
      // (left is -d, right is +d of the direction of travel; the quad is wound to face up)
      roadB.quad([off(k, -hw), off(k, hw), off(k + 1, hw), off(k + 1, -hw)], 0x3b3d42);
      for (const sd of [-1, 1]) { const a0 = off(k, sd * hw), a1 = off(k, sd * (hw + 0.12)), b0 = off(k + 1, sd * hw), b1 = off(k + 1, sd * (hw + 0.12)); a0[2] = a1[2] = b0[2] = b1[2] = rb.z + 0.004; roadB.quad(sd < 0 ? [a1, a0, b0, b1] : [a0, a1, b1, b0], 0xa7aaad); }
    }
  }
  };

  // road markings, drawn from the lane graph so they follow bridges and ramps
  const e = 0.015;
  const lg = map.lanes;
  // Each corner of a marking takes its own height, so on a ramp the paint lies on the slope
  // instead of floating above it as a flat tile.
  const strip = (x0: number, y0: number, x1: number, y1: number, zAt: number | ((x: number, y: number) => number), color: number) => {
    const z = typeof zAt === 'number' ? () => zAt : zAt;
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    marks.quad([[ax, ay, z(ax, ay)], [ax, by, z(ax, by)], [bx, by, z(bx, by)], [bx, ay, z(bx, ay)]], color);
  };
  const LP: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
  // (lane lines, stop lines, crossings, arrows, bays and covers are painted by ground.ts, from the same lane graph)

  // helipads: a white box with an H in it wherever a helicopter is parked
  for (const s of map.parking) {
    if (s.type === undefined || !CARS[s.type]?.heli) continue;
    const z = s.z + e, x = s.x, y = s.y, r = 1.35, t = 0.09;
    marks = markses.at(x, y);
    strip(x - r, y - r, x + r, y - r + t, z, 0xe8e8e8); strip(x - r, y + r - t, x + r, y + r, z, 0xe8e8e8);
    strip(x - r, y - r, x - r + t, y + r, z, 0xe8e8e8); strip(x + r - t, y - r, x + r, y + r, z, 0xe8e8e8);
    strip(x - 0.5, y - 0.65, x - 0.5 + 0.16, y + 0.65, z, 0xf0c419); strip(x + 0.5 - 0.16, y - 0.65, x + 0.5, y + 0.65, z, 0xf0c419);
    strip(x - 0.5, y - 0.08, x + 0.5, y + 0.08, z, 0xf0c419);
  }

  // ---- the meshes. What is made for the whole map at once is made here; what a patch is made of when it is first wanted, in `make` below.
  const group = new THREE.Group();
  const RANK = { flat: 0, wall: 1, mark: 2, ground: 3, road: 200, deco: 201, skins: 202, smooth: 203, more: 204 };
  const flatMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut, true), wallMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTexture() }), cut, true);
  const markMat = cutaway(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cut);
  const roadMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), cut), smoothMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut, true);
  for (const [pt, b] of markses.all) if (b.pos.length) put(b.mesh(markMat), pt, RANK.mark);
  gnd.finish(rest);
  rank = RANK.deco;
  const decos = new THREE.Group(), moveDeco = buildDeco(w, decos);
  for (const o of [...decos.children]) placeWhere(o);
  rank = RANK.skins;
  // (each patch of buildings says where it is; their shadow, which is one for the whole map, does not)
  if (skins) for (const o of [...skins.group.children]) { const at = o.userData.at as number[] | undefined; if (at) place(o, at[0], at[1]); else { o.userData.rank = rank; rest.add(o); } }
  rank = RANK.more;

  // the water, its shallows and what lies beyond the map are the ground's (ground.ts)
  const water = gnd.water;

  // billboards: a board on two legs, with its message painted on both faces. The legs stand
  // wide apart where there is ground for both at the board's foot (a roof); on a post, they
  // stand on the post's top, close together.
  for (const zn of w.zones) {
    if (zn.type !== 'place' || !zn.params || zn.params.kind !== 'billboard') continue;
    const q = zn.params, bx = q.bx as number, by = q.by as number, bz = q.bz as number, dir = q.dir as number;
    const bw = 3.6, bh = 1.5, lift = 0.7;
    const board = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.12), ([0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial({ color: 0x2b2f33 })) as THREE.Material[]).concat([
      new THREE.MeshBasicMaterial({ map: boardTexture(zn.name, q.colour as number, q.ink as number) }),
      new THREE.MeshBasicMaterial({ map: boardTexture(zn.name, q.colour as number, q.ink as number) })]));
    // the board's faces look along the way it faces and back; in the scene, sim y is depth
    board.position.set(bx, bz + lift + bh / 2, by);
    board.rotation.y = dir === 0 || dir === 2 ? 0 : Math.PI / 2;
    board.castShadow = true;
    place(board, bx, by);
    const ax = dir === 0 || dir === 2 ? 1 : 0, ay = 1 - ax;
    const wide = [-1, 1].every(s => Math.abs(w.surface(bx + ax * s * bw * 0.36, by + ay * s * bw * 0.36, bz + 0.5) - bz) < 0.05);
    const spread = wide ? bw * 0.36 : 0.32;
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, lift, 0.12), new THREE.MeshLambertMaterial({ color: 0x2b2f33 }));
      leg.position.set(bx + ax * s * spread, bz + lift / 2, by + ay * s * spread);
      place(leg, bx, by);
    }
  }

  // Name boards: each place that is something carries its name on the roof, on a board along
  // the edge over its front door, with its emblem beside the words. The board is two panels
  // leaning together like a tent, so it reads from the street on either side and from above.
  for (const zn of w.zones) {
    if (zn.type !== 'place' || !zn.params || typeof zn.params.sx !== 'number') continue;
    const sg = SIGNS[String(zn.params.kind)];
    if (!sg) continue;
    const q = zn.params, sz = q.sz as number, face = typeof q.face === 'number' ? q.face : 2;
    const fx = DIRX[face], fy = DIRY[face], lx = -fy, ly = fx;
    const roof = (x: number, y: number) => Math.abs(w.surface(x, y, sz + 0.45) - sz) < 0.05;
    let cx = q.sx as number, cy = q.sy as number;
    if (!roof(cx, cy)) continue;
    // forward to the front edge of this roof, then as wide as the roof allows
    let k = 0; while (k < 12 && roof(cx + fx * (k + 1), cy + fy * (k + 1))) k++;
    // (to the middle of the roof's front cell, then back a little: clear of the parapet or rail along that edge)
    cx += fx * (k - 0.2); cy += fy * (k - 0.2);
    let a0 = 0, a1 = 0;
    while (a0 < 5 && roof(cx - lx * (a0 + 0.5), cy - ly * (a0 + 0.5))) a0 += 0.5;
    while (a1 < 5 && roof(cx + lx * (a1 + 0.5), cy + ly * (a1 + 0.5))) a1 += 0.5;
    cx += lx * (a1 - a0) / 2; cy += ly * (a1 - a0) / 2;
    const text = zn.name.toUpperCase();
    const bw = Math.max(1.6, Math.min(a0 + a1 - 0.7, 5, 1.5 + text.length * 0.3)), bh = bw < 2.4 ? 0.8 : 1.05, lean = 0.6;
    const tex = signTexture(text, sg, bw / bh);
    const mats = ([0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial({ color: 0x2b2f33 })) as THREE.Material[]).concat([new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex })]);
    const tent = new THREE.Group();
    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.06), mats);
      panel.position.set(0, (bh / 2) * Math.cos(lean), s * (bh / 2) * Math.sin(lean));
      panel.rotation.x = -s * lean;
      panel.castShadow = true;
      tent.add(panel);
    }
    tent.position.set(cx, sz, cy);
    tent.rotation.y = face === 0 || face === 2 ? 0 : Math.PI / 2;
    place(tent, cx, cy);
  }

  // trees: the lab's round tree, and its palm where the tree stands in sand; each turned and sized a little differently
  // (the trees of each patch are drawn together, so that those of a patch out of sight are not drawn at all)
  const treeArt = new Map<string, { parts: THREE.Mesh[]; geos: THREE.BufferGeometry[] }>();
  const plantTrees = (pt: Patch) => {
    const all = treeses.all.get(pt) ?? [];
    for (const kind of ['round', 'palm'] as const) {
      const list = all.filter(t => (t.z > 0 && w.inb(Math.floor(t.x), Math.floor(t.y)) && w.mat[w.idx(Math.floor(t.x), Math.floor(t.y), t.z - 1)] === Mat.Sand) === (kind === 'palm'));
      if (!list.length) continue;
      let art = treeArt.get(kind);
      if (!art) { const a = makeTree(kind), parts: THREE.Mesh[] = [], geos: THREE.BufferGeometry[] = []; a.group.updateMatrixWorld(true); a.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { parts.push(m); geos.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); } }); treeArt.set(kind, art = { parts, geos }); }
      const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), tm = new THREE.Matrix4();
      art.parts.forEach((m, n) => {
        const im = new THREE.InstancedMesh(art!.geos[n], m.material, list.length);
        list.forEach((t, i) => {
          const r = Math.abs(Math.sin(t.x * 12.9898 + t.y * 78.233) * 43758.5453) % 1, k = kind === 'palm' ? 0.85 + r * 0.25 : 0.95 + r * 0.3;
          im.setMatrixAt(i, tm.compose(p3.set(t.x, t.z, t.y), q.setFromAxisAngle(up, r * 6.283), s3.set(k, k, k)));
        });
        im.castShadow = true; im.computeBoundingSphere();
        put(im, pt, RANK.more);
      });
    }
  };

  // traffic lights: one lamp per approach lane group, on the kerb beside the stop line
  // (where each stands is the lane graph's to say, sim/lanes.ts signalPoles: the simulation has a solid post at the same spot)
  const lightInfo: { inter: number; dir: number }[] = [];
  const lpos: number[][] = [];
  for (const q of lg.signalPoles()) { const sg = lg.segs[q.seg]; lightInfo.push({ inter: q.inter, dir: q.bent ? sigDir(sg) : sg.dir }); lpos.push([q.x, q.y, q.z, q.ux, q.uy]); }
  // Each is the lab's traffic light: a post on the kerb, an arm out over the lane, and a head of
  // three lamps facing the traffic that waits at it. The lamps are one instanced mesh, three to a
  // light (red, amber, green), lit or dim by colour.
  const tl = makeTrafficLight();
  const poleGeo = (tl.group.children[0] as THREE.Mesh).geometry;
  const poles = new THREE.InstancedMesh(poleGeo, cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut), Math.max(1, lpos.length));
  const lights = new THREE.InstancedMesh(tl.lamps[0].geometry, new THREE.MeshBasicMaterial(), Math.max(1, lpos.length * 3));
  const m4 = new THREE.Matrix4();
  {
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), lm = new THREE.Matrix4();
    lpos.forEach((p, i) => {
      // (the way the traffic comes: p[3], p[4]; the head faces back along it, and the arm reaches away from the kerb)
      m4.compose(p3.set(p[0], p[2], p[1]), q.setFromAxisAngle(up, Math.atan2(p[4], -p[3])), one);
      poles.setMatrixAt(i, m4);
      tl.lamps.forEach((lamp, k) => { lights.setMatrixAt(i * 3 + k, lm.makeTranslation(lamp.position.x, lamp.position.y, lamp.position.z).premultiply(m4)); });
    });
  }
  lights.count = lpos.length * 3; poles.count = lpos.length;
  poles.castShadow = true;
  lights.frustumCulled = poles.frustumCulled = false;
  rest.add(lights, poles);

  // glass blocks: instanced so a broken pane can be hidden
  const glassGeo = new THREE.BoxGeometry(1, 1, 1), glassMat = cutaway(new THREE.MeshLambertMaterial({ color: TOP[Mat.GlassPane], transparent: true, opacity: 0.45 }), cut);
  const glassAt = new Map<number, { mesh: THREE.InstancedMesh; i: number }>();
  const glaze = (pt: Patch) => {
    const list = glasses.all.get(pt) ?? [];
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(glassGeo, glassMat, list.length);
    list.forEach((g, i) => { m4.makeTranslation(g.x + 0.5, g.l + 0.5, g.y + 0.5); mesh.setMatrixAt(i, m4); glassAt.set(w.idx(g.x, g.y, g.l), { mesh, i }); });
    mesh.computeBoundingSphere();
    put(mesh, pt, RANK.more);
  };

  // thin edges: one instanced box per edge
  // (a rail at street level, along the water and round the market, is drawn as an iron railing: a kind of its own here, not one the simulation knows)
  const RAILING = 100;
  const walkEdges = (pt: Patch) => {
  into(pt);
  for (let l = 0; l < LV; l++)
    for (let y = pt.y0; y < pt.y1; y++)
      for (let x = pt.x0; x < pt.x1; x++) {
        const i = w.idx(x, y, l);
        const mask = w.edgeMask[i];
        if (!mask) continue;
        if (gnd.hides(x, y, l)) continue; // (the low wall round a stall or a planter is part of it)
        for (let d = 0; d < 4; d++) if (mask & (1 << d)) edges.push({ x, y, l, d, t: w.edgeType[i] === Edge.Rail && l === G ? RAILING : w.edgeType[i] });
      }
  };
  // Rails, fences, iron fences, walls and ladders are the lab's (src/render/art/street.ts), one
  // block of each stamped along the edge; the rest (doors, posts, low kerbs, and the parapet of a
  // road ramp) are still plain boxes. They are drawn in patches of the map, so that the patches
  // out of view cost nothing.
  const LAB_EDGE: Record<number, EdgeKind> = { [Edge.Rail]: 'rail', [Edge.Fence]: 'fence', [Edge.IronFence]: 'iron', [Edge.Wall]: 'wall', [Edge.Ladder]: 'ladder', [Edge.Posts]: 'posts', [Edge.Low]: 'low', [RAILING]: 'railing' };
  /** How far each stands in from the line between two cells, so that it is wholly on its own side. */
  const LAB_INSET: Record<number, number> = { // (each a hair further in than whatever is drawn on the wall behind it, or on the cell's own edge)
    [Edge.Rail]: 0.459, [Edge.Fence]: 0.445, [Edge.IronFence]: 0.4635, [Edge.Wall]: 0.365, [Edge.Ladder]: 0.39, [Edge.Posts]: 0.385, [Edge.Low]: 0.3745, [RAILING]: 0.4635 };
  const edgeAt = new Map<number, { mesh: THREE.InstancedMesh; i: number }>();
  const ecol = new THREE.Color();
  const labMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut), boxMat = cutaway(new THREE.MeshLambertMaterial(), cut);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), labGeo = new Map<number, THREE.BufferGeometry>();
  const fence = (pt: Patch) => {
  const bins = new Map<number, { t: number; lab: boolean; list: typeof edges }>();
  for (const e of edgeses.all.get(pt) ?? []) {
    const lab = LAB_EDGE[e.t] !== undefined && !(e.t === Edge.IronFence && isRamp(w.getShape(e.x, e.y, e.l)));
    const key = lab ? e.t : 0;
    let bin = bins.get(key); if (!bin) bins.set(key, bin = { t: e.t, lab, list: [] });
    bin.list.push(e);
  }
  for (const bin of bins.values()) {
    let geo: THREE.BufferGeometry = boxGeo;
    if (bin.lab) { geo = labGeo.get(bin.t)!; if (!geo) { geo = (makeEdge(LAB_EDGE[bin.t]).children[0] as THREE.Mesh).geometry; labGeo.set(bin.t, geo); } }
    const mesh = new THREE.InstancedMesh(geo, bin.lab ? labMat : boxMat, bin.list.length);
    bin.list.forEach((e, i) => {
      // An edge standing on a ramp follows the slope: its two ends sit at the ramp's height
      // there, which shears it into a parallelogram. The solid parapet that lines road
      // ramps is drawn as a low concrete kerb wall rather than a tall dark fence.
      const s = w.getShape(e.x, e.y, e.l);
      let hA = 0, hB = 0;
      if (isRamp(s)) {
        const k = 0.001;
        const [ax, ay, bx, by] = e.d === 0 ? [k, k, 1 - k, k] : e.d === 2 ? [k, 1 - k, 1 - k, 1 - k] : e.d === 1 ? [1 - k, k, 1 - k, 1 - k] : [k, k, k, 1 - k];
        hA = rampT(s, ax, ay); hB = rampT(s, bx, by);
      }
      const rise = hB - hA, alongX = e.d === 0 || e.d === 2;
      if (bin.lab) {
        // the model runs along its own x and faces along its own z: its face is turned out of the cell,
        // and a ladder (which stands side on, its hooks towards -x) has its hooks towards the wall it climbs
        const nx = DIRX[e.d], nz = DIRY[e.d], inset = LAB_INSET[e.t];
        const cx = e.x + 0.5 + nx * inset, cz = e.y + 0.5 + nz * inset, cy = e.l + (hA + hB) / 2 + (alongX ? 0 : 0.005); // (where two meet at a corner, one is a hair higher)
        if (e.t === Edge.Ladder) m4.set(-nx, 0, nz, cx, 0, 1, 0, cy, -nz, 0, -nx, cz, 0, 0, 0, 1);
        else { const tx = nz, tz = -nx, up = rise * (alongX ? tx : tz); m4.set(tx, 0, nx, cx, up, 1, 0, cy, tz, 0, nz, cz, 0, 0, 0, 1); }
      } else {
        let hgt = EDGE_H[e.t], thick = e.t === Edge.Wall || e.t === Edge.Door ? 0.14 : e.t === Edge.Ladder ? 0.05 : 0.07;
        const len = e.t === Edge.Ladder ? 0.5 : 1;
        let color = EDGE_COLOR[e.t] ?? 0x888888;
        if (isRamp(s) && e.t === Edge.IronFence) { hgt = 0.5; thick = 0.16; color = 0x9a9ea3; }
        const inset = e.t === Edge.Ladder ? 0.47 : 0.5 - thick / 2;
        const cx = e.x + 0.5 + DIRX[e.d] * inset, cz = e.y + 0.5 + DIRY[e.d] * inset, cy = e.l + (hA + hB) / 2 + hgt / 2;
        // columns: the box's length axis (tilted by the rise), its height, its thickness
        if (alongX) m4.set(len, 0, 0, cx, rise, hgt, 0, cy, 0, 0, thick, cz, 0, 0, 0, 1);
        else m4.set(thick, 0, 0, cx, 0, hgt, rise, cy, 0, 0, len, cz, 0, 0, 0, 1);
        mesh.setColorAt(i, ecol.setHex(color));
      }
      mesh.setMatrixAt(i, m4);
      edgeAt.set(w.idx(e.x, e.y, e.l) * 4 + e.d, { mesh, i });
    });
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    put(mesh, pt, RANK.more);
  }
  };
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Everything broken since the map was last mended: a patch made after something in it was broken is made with that broken. */
  const broken: Extract<Ev, { t: 'break' }>[] = [];
  const takeOut = (e: Extract<Ev, { t: 'break' }>) => {
    const at = e.kind === 0 ? glassAt.get(w.idx(e.x, e.y, e.l)) : edgeAt.get(w.idx(e.x, e.y, e.l) * 4 + e.d);
    if (at) { const m = new THREE.Matrix4(); at.mesh.getMatrixAt(at.i, m); gone.push({ mesh: at.mesh, i: at.i, m }); at.mesh.setMatrixAt(at.i, zero); at.mesh.instanceMatrix.needsUpdate = true; }
  };
  const onBreak = (e: Extract<Ev, { t: 'break' }>) => { broken.push(e); takeOut(e); };
  const gone: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }[] = [];
  const mend = () => {
    // (newest first, so something broken twice ends as it began)
    for (let k = gone.length - 1; k >= 0; k--) { const g = gone[k]; g.mesh.setMatrixAt(g.i, g.m); g.mesh.instanceMatrix.needsUpdate = true; }
    gone.length = 0; broken.length = 0;
  };

  const col = new THREE.Color();
  let lastSec = -1;
  const update = (time: number) => {
    if (skins) skins.update(time);
    gnd.update(time);
    moveDeco(time);
    const sec = Math.floor(time * 2);
    if (sec === lastSec) return;
    lastSec = sec;
    for (let i = 0; i < lightInfo.length; i++) {
      const li = lightInfo[i];
      const go = lightGreen(time, lg.juncs[li.inter].phase, li.dir);
      lights.setColorAt(i * 3, col.setHex(go ? 0x4a1512 : 0xff3b30));
      lights.setColorAt(i * 3 + 1, col.setHex(0x4a3a12));
      lights.setColorAt(i * 3 + 2, col.setHex(go ? 0x2bff5e : 0x0f4a1f));
    }
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
  };
  update(0);

  // ---- making a patch, and showing it. A patch is made in three steps, each needing the one before of the patches round it too: its
  // blocks are walked; its meshes are made (the ground draws a kerb by what lies either side of it, so the blocks next door must have
  // been walked); and its surfaces are settled, so that no two of the map lie in one plane (art/settle.ts), among the patches round it
  // and what belongs to no patch (so those must have been made). What belongs to no patch is settled now.
  group.add(rest);
  settleAll(rest);
  const tiles = new Tiles(map, cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut), cutaway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), cut), whole); group.add(tiles.group);
  const idx = (pt: Patch) => pt.g.userData.patch as number;
  const round = (pt: Patch) => { const px = idx(pt) % NX, py = Math.floor(idx(pt) / NX), l: Patch[] = []; for (let y = Math.max(0, py - 1); y <= Math.min(NY - 1, py + 1); y++) for (let x = Math.max(0, px - 1); x <= Math.min(NX - 1, px + 1); x++) if (x !== px || y !== py) l.push(patches[y * NX + x]); return l; };
  const walk = function* (pt: Patch): Steps { yield* walkCells(pt); yield* walkSolids(pt); walkEdges(pt); pt.state = 1; };
  const make = function* (pt: Patch): Steps {
    drawRoads(pt);
    yield;
    const mesh = <T extends { mesh(m: THREE.Material): THREE.Mesh }>(from: Map<Patch, T>, has: (b: T) => boolean, mat: THREE.Material, r: number, shadow: boolean) => { const b = from.get(pt); from.delete(pt); if (!b || !has(b)) return; const m = b.mesh(mat); m.receiveShadow = true; m.castShadow = shadow; put(m, pt, r); };
    mesh(flats.all, b => b.pos.length > 0, flatMat, RANK.flat, true);
    yield;
    mesh(wallses.all, b => b.pos.length > 0, wallMat, RANK.wall, true);
    yield* gnd.patch(pt.x0, pt.y0, pt.x1, pt.y1, (m, order) => put(m, pt, RANK.ground + order));
    yield;
    mesh(roads.all, b => b.pos.length > 0, roadMat, RANK.road, false);
    // (a curved surface takes shadows but casts none: one that shadows itself comes out in blotches on its shaded side)
    mesh(smooths.all, b => !b.empty, smoothMat, RANK.smooth, false);
    yield;
    plantTrees(pt); glaze(pt); fence(pt);
    for (const e of broken) if (patchAt(e.x, e.y) === pt) takeOut(e);
    treeses.all.delete(pt); glasses.all.delete(pt); edgeses.all.delete(pt);
    pt.state = 2;
  };
  /** What has still to be done, in order, before this patch can be shown: the first of it, or null if there is nothing. */
  const nextFor = (pt: Patch): Steps | null => {
    if (pt.state >= 3) return null;
    for (const q of [pt, ...round(pt)]) if (q.state < 2) {
      for (const r of [q, ...round(q)]) if (r.state < 1) return walk(r);
      return make(q);
    }
    return (function* () { yield* settlingAll(pt.g, [rest, ...round(pt).map(q => q.g)]); pt.state = 3; })();
  };
  // Only one piece of work is ever under way, on whatever patch it is: it is finished before another is begun, even if the camera has
  // turned elsewhere since, because the builders and the ground hold one patch at a time.
  let job: Steps | null = null;
  /** Work towards showing this patch until it is ready or the clock (performance.now) passes `until`. True once it is ready. */
  const work = (pt: Patch, until: number): boolean => {
    while (job || (job = nextFor(pt))) {
      while (!job.next().done) if (performance.now() >= until) return false;
      job = null;
    }
    return true;
  };
  /** Take a patch out of the picture, and what it holds on the graphics card with it (it is sent again if the patch is shown again). */
  const hide = (pt: Patch) => {
    group.remove(pt.g);
    pt.g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) m.geometry.dispose(); });
  };
  if (whole) for (const pt of patches) { work(pt, Infinity); if (pt.g.children.length) group.add(pt.g); }
  /** How far (x0, y0, x1, y1) is from a patch: nothing if they touch. */
  const away = (pt: Patch, x0: number, y0: number, x1: number, y1: number) => Math.max(pt.x0 - x1, x0 - pt.x1, pt.y0 - y1, y0 - pt.y1, 0);
  const view = (x0: number, y0: number, x1: number, y1: number) => {
    // What is looked at is made ready at once, however long that takes. What lies round it, which the camera may come to, is made ready
    // nearest first, a little of the work in each frame, so that by the time it is looked at there is nothing left to do.
    tiles.view(x0, y0, x1, y1);
    const NEAR = PATCH, FAR = PATCH * 1.75, until = performance.now() + AHEAD_MS, soon: Patch[] = [];
    for (const pt of patches) {
      const d = away(pt, x0, y0, x1, y1);
      if (d > NEAR) { if (d > FAR && pt.g.parent) hide(pt); continue; }
      if (pt.state < 3) { if (d > 0) { soon.push(pt); continue; } work(pt, Infinity); }
      if (!pt.g.parent && pt.g.children.length) group.add(pt.g);
    }
    soon.sort((a, b) => away(a, x0, y0, x1, y1) - away(b, x0, y0, x1, y1));
    for (const pt of soon) { if (!work(pt, until)) break; if (pt.g.children.length) group.add(pt.g); }
  };
  return { cut, group, water, lights, lightInfo, update, onBreak, mend, view, waiting: () => tiles.waiting(), unseen: f => { for (const pt of patches) if (!pt.g.parent) pt.g.traverse(f); }, blocks: skins };
}

/**
 * Top-down colour image of the map. `quiet` is the small corner map's own version: three flat grey tones (ground, road,
 * building) and water, darker than the world, so that the marks drawn over it are the only bright things on it.
 */
export function minimapCanvas(w: World, quiet = false): HTMLCanvasElement {
  const W = w.w, H = w.h, G = w.ground;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const col = new THREE.Color(), quietC = new THREE.Color(), known = new Map<number, Uint8ClampedArray>(); // (known: each colour once worked out, by what makes it)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const l = w.topLevel(x, y);
      const i = w.idx(x, y, l), o = (y * W + x) * 4;
      const m = w.mat[i], key = ((l + 1) * 256 + m) * 256 + w.tint[i], had = known.get(key);
      if (had) { img.data.set(had, o); continue; }
      if (m === Mat.Tree) col.setHex(0x2f6b2a);
      else col.setHex(matColor(m, w.tint[i], true));
      if (l >= G && m !== Mat.Tree) col.multiplyScalar(0.7 + (l - G) * 0.06);
      // (the corner map: the world's colour drawn half way to one of three flat greys, or to a dull blue for water)
      if (quiet) col.lerp(quietC.setHex(m === Mat.Water || m === Mat.Pool ? 0x24455c : l >= G && m !== Mat.Tree ? 0x1a1f28 : m === Mat.Road || m === Mat.Parking || m === Mat.Alley ? 0x3a404a : 0x5a626d), 0.5);
      img.data[o] = col.r * 255; img.data[o + 1] = col.g * 255; img.data[o + 2] = col.b * 255; img.data[o + 3] = 255;
      known.set(key, img.data.slice(o, o + 4));
    }
  g.putImageData(img, 0, 0);
  // nor are the plain buildings of a city laid out in true shapes: each is drawn as its outline, the lowest first
  for (const t of w.solids.filter(t => t.mat === Mat.Plain && t.z1 > G + 1).sort((p, q) => p.z1 - q.z1)) {
    col.setHex(matColor(t.mat, t.tint, true)); if (quiet) col.lerp(quietC.setHex(0x1a1f28), 0.72); else col.multiplyScalar(0.8);
    g.fillStyle = g.strokeStyle = '#' + col.getHexString(); g.lineWidth = 0.4; g.beginPath(); t.px.forEach((x, i) => (i ? g.lineTo(x, t.py[i]) : g.moveTo(x, t.py[i]))); g.closePath(); g.fill(); g.stroke();
  }
  // trees that stand as trunks (free-form solids) are not in the grid: a green cell each
  g.fillStyle = quiet ? '#3a5a3c' : '#2f6b2a';
  for (const t of w.solids) if (t.mat === Mat.Tree) g.fillRect(Math.floor(t.px[0]), Math.floor(t.py[0]), 1, 1);
  return c;
}
