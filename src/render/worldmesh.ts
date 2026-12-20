// Builds static Three.js meshes for the block world.
// Sim (x, y, z-up) maps to Three (x, z, y): Three's Y axis is height.
import * as THREE from 'three';
import { World, Shape, Mat, Edge, EDGE_H, DIRX, DIRY, rampT, rampDir, isRamp, isDiag, solidTop, inSolid, TOP_FLAT, TOP_PLANE, TOP_DOME, TOP_TENT } from '../sim/world';
import type { Ev } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import type { GameMap } from '../sim/gamemap';
import { lightGreen, sigDir, LanePt } from '../sim/lanes';
import { buildDeco } from './deco';
import { makeTree } from './art/props';
import { makeTrafficLight, makeEdge, EdgeKind } from './art/street';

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

export function matColor(m: number, tint: number, top: boolean): number {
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
  const c = new THREE.Color(TOP[m] ?? 0x888888);
  if (!top) c.multiplyScalar(m === Mat.Road || m === Mat.Pavement || m === Mat.Parking ? 0.8 : 0.7);
  return c.getHex();
}

class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  private c = new THREE.Color();
  quad(p: number[][], color: number, uvs?: number[][]) {
    // p: 4 corners in sim coords, counter-clockwise seen from outside
    const a = p[0], b = p[1], d = p[3];
    const ux = b[0] - a[0], uy = b[2] - a[2], uz = b[1] - a[1];
    const vx = d[0] - a[0], vy = d[2] - a[2], vz = d[1] - a[1];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    this.c.setHex(color);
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
  /** Hide a glass block or thin edge that the simulation just broke. */
  onBreak(e: Extract<Ev, { t: 'break' }>): void;
  /** Put back every pane and rail broken so far (a new match starts on a mended map). */
  mend(): void;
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

export function buildWorld(map: GameMap): WorldMeshes {
  const w = map.world;
  const W = w.w, H = w.h, LV = w.lv, G = w.ground;
  const flat = new Builder(), walls = new Builder(), marks = new Builder(), smooth = new SmoothBuilder();
  const cut: CutUniforms = { uFocus: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uCutH: { value: 1e6 }, uCover: { value: 0 }, uOverR: { value: 7 }, uLineR: { value: 0 } };
  const glass: { x: number; y: number; l: number }[] = [];
  const edges: { x: number; y: number; l: number; d: number; t: number }[] = [];
  const trees: { x: number; y: number; z: number }[] = [];
  // Sloping ground that covers the whole of its cell (no corner below its floor) hides the top of
  // the block under it, and draws its own surface right down to that floor.
  const slopeCovers = (x: number, y: number, l: number) => { if (l >= LV) return false; const i = w.idx(x, y, l); return w.shape[i] === Shape.Slope && Math.min(w.cornerH(i, 0), w.cornerH(i, 1), w.cornerH(i, 2), w.cornerH(i, 3)) >= 0; };
  const cube = (x: number, y: number, l: number) => w.inb(x, y) && l >= 0 && l < LV && w.shape[w.idx(x, y, l)] === Shape.Cube && w.mat[w.idx(x, y, l)] !== Mat.Tree;

  // Curved roads are drawn as smooth ribbons (below): asphalt, and a pavement each side. The
  // road and pavement cells under them, where no straight road shares them, are drawn in
  // whatever the ground round about is paved in, so no stepped edge of cells shows.
  const ribbons = w.zones.filter(z => z.type === 'deco' && z.params && z.params.kind === 'road').map(z => ({ w: z.params!.w as number, z: z.params!.z as number, pts: (z.params!.pts as string).split(';').map(q => q.split(',').map(Number)) }));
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

  for (let l = 0; l < LV; l++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = w.idx(x, y, l);
        const s = w.shape[i];
        if (!s) continue;
        const tint = w.tint[i];
        const m = (w.mat[i] === Mat.Road || w.mat[i] === Mat.Pavement) && l === G - 1 && under.has(w.i2(x, y)) ? groundNear(x, y) : w.mat[i];
        if (m === Mat.Tree) { trees.push({ x: x + 0.5, y: y + 0.5, z: l }); continue; }
        if (s === Shape.Glass) { glass.push({ x, y, l }); continue; }
        if (s === Shape.Slab) {
          if (m === Mat.Water) continue; // drawn by the water plane
          const top = matColor(m, tint, true), side = matColor(m, tint, false);
          flat.quad([[x, y, l + 0.5], [x, y + 1, l + 0.5], [x + 1, y + 1, l + 0.5], [x + 1, y, l + 0.5]], top);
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
          // four treads rising towards the stair's direction
          const d = rampDir(s);
          const top = matColor(m, tint, true), side = matColor(m, tint, false);
          for (let k = 0; k < 4; k++) {
            const a = k / 4, b = (k + 1) / 4, hgt = l + b;
            let x0 = x, x1 = x + 1, y0 = y, y1 = y + 1;
            if (d === 0) { y1 = y + 1 - a; y0 = y + 1 - b; } else if (d === 2) { y0 = y + a; y1 = y + b; }
            else if (d === 1) { x0 = x + a; x1 = x + b; } else { x1 = x + 1 - a; x0 = x + 1 - b; }
            flat.quad([[x0, y0, hgt], [x0, y1, hgt], [x1, y1, hgt], [x1, y0, hgt]], top);
            flat.quad([[x1, y0, hgt], [x1, y0, l], [x0, y0, l], [x0, y0, hgt]], side);
            flat.quad([[x1, y1, hgt], [x1, y1, l], [x1, y0, l], [x1, y0, hgt]], side);
            flat.quad([[x0, y1, hgt], [x0, y1, l], [x1, y1, l], [x1, y1, hgt]], side);
            flat.quad([[x0, y0, hgt], [x0, y0, l], [x0, y1, l], [x0, y1, hgt]], side);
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
            flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], col);
          }
          // a plain floor under buildings, seen only when the cutaway opens them up
          if (l === G - 1 && cube(x, y, l + 1)) flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], 0x2b2d31);
          if (l === 0) continue; // nothing looks at the sides of the sea floor
          for (const sd of SIDE) {
            if (cube(x + sd.dx, y + sd.dy, l)) continue;
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            const p = [[ax, ay, l + 1], [ax, ay, l], [bx, by, l], [bx, by, l + 1]];
            if (m === Mat.Wall && l >= 2) walls.quad(p, matColor(m, tint, false), [[0, 1], [0, 0], [1, 0], [1, 1]]);
            else flat.quad(p, matColor(m, tint, false));
          }
        } else if (isRamp(s)) {
          // ramp: sloped top plus filled sides
          const h = (fx: number, fy: number) => l + rampT(s, fx, fy);
          const top = matColor(m, tint, true), side = matColor(m, tint, false);
          flat.quad([[x, y, h(0, 0)], [x, y + 1, h(0, 1)], [x + 1, y + 1, h(1, 1)], [x + 1, y, h(1, 0)]], top);
          for (const sd of SIDE) {
            const ha = h(sd.a[0], sd.a[1]), hb = h(sd.b[0], sd.b[1]);
            if (ha - l < 0.01 && hb - l < 0.01) continue;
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

  // ---- free-form solids: each drawn as itself
  if (w.solids.length) {
    const col = new THREE.Color();
    for (const s of w.solids) {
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
            if (ft >= Math.max(h0, h1) - 0.01) continue;
            flat.quad([[x1, y1, Math.max(h1, ft)], [x1, y1, ft], [x0, y0, ft], [x0, y0, Math.max(h0, ft)]], sideC);
          }
          continue;
        }
        let foot = s.z0;
        const mx = (ax + bx) / 2 + (ey / L) * 0.03, my = (ay + by) / 2 - (ex / L) * 0.03;
        if (w.inb(Math.floor(mx), Math.floor(my))) { const c = Math.floor(my) * W + Math.floor(mx); for (let q = 0; q < w.sN![c]; q++) { const o = w.solids[w.sList![w.sAt![c] + q]]; if (o !== s && o.z0 <= foot + 0.01 && inSolid(o, mx, my)) foot = Math.max(foot, solidTop(o, mx, my)); } }
        if (foot >= Math.max(za, zb) - 0.01) continue;
        const p = [[bx, by, Math.max(zb, foot)], [bx, by, foot], [ax, ay, foot], [ax, ay, Math.max(za, foot)]];
        const hgt = Math.max(za, zb) - foot;
        if ((s.mat === Mat.Wall || s.mat === Mat.Brick) && hgt >= 1.5) { const u = Math.max(1, Math.round(L)), v = Math.max(1, Math.round(hgt)); walls.quad(p, sideC, [[u, v], [u, 0], [0, 0], [0, v]]); }
        else flat.quad(p, sideC);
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
          flat.quad([[s.px[0], s.py[0], h0], [s.px[k + 1], s.py[k + 1], ha], [s.px[k], s.py[k], hb], [s.px[k], s.py[k], hb]], topC);
        }
      }
    }
  }

  // ---- curved roads: a smooth ribbon of asphalt with a pale kerb line each side
  const roadB = new Builder();
  let rbN = 0;
  for (const rb of ribbons) {
    // (each road a hair higher than the last, so where two meet neither flickers through the other)
    const P = rb.pts, zr = rb.z + 0.008 + (rbN++ % 4) * 0.001, hw = rb.w / 2;
    const off = (k: number, d: number) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; const hx = b[0] - a[0], hy = b[1] - a[1], L = Math.hypot(hx, hy) || 1; return [P[k][0] - (hy / L) * d, P[k][1] + (hx / L) * d, zr]; };
    // the pavement: a block wide each side, under the asphalt, with a darker line along its outer edge
    const pv = (k: number, d: number, z: number) => { const q = off(k, d); q[2] = z; return q; };
    for (let k = 0; k < P.length - 1; k++) {
      const pw = hw + 1.05, zp = rb.z + 0.002;
      roadB.quad([pv(k, -pw, zp), pv(k, pw, zp), pv(k + 1, pw, zp), pv(k + 1, -pw, zp)], 0x8f9296);
      // (the edge line lies lower than any pavement, so where two roads meet it does not run across the other's pavement)
      for (const sd of [-1, 1]) { const ze = rb.z + 0.001, a0 = pv(k, sd * pw, ze), a1 = pv(k, sd * (pw + 0.07), ze), b0 = pv(k + 1, sd * pw, ze), b1 = pv(k + 1, sd * (pw + 0.07), ze); roadB.quad(sd < 0 ? [a1, a0, b0, b1] : [a0, a1, b1, b0], 0x6f7275); }
    }
    for (let k = 0; k < P.length - 1; k++) {
      // (left is -d, right is +d of the direction of travel; the quad is wound to face up)
      roadB.quad([off(k, -hw), off(k, hw), off(k + 1, hw), off(k + 1, -hw)], 0x3b3d42);
      for (const sd of [-1, 1]) { const a0 = off(k, sd * hw), a1 = off(k, sd * (hw + 0.12)), b0 = off(k + 1, sd * hw), b1 = off(k + 1, sd * (hw + 0.12)); a0[2] = a1[2] = b0[2] = b1[2] = rb.z + 0.004; roadB.quad(sd < 0 ? [a1, a0, b0, b1] : [a0, a1, b1, b0], 0xa7aaad); }
    }
  }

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
  // a mark lying along a bent lane: centred at (cx, cy), running half-length hl along (ux, uy) and half-width hw across
  const slip = (cx: number, cy: number, ux: number, uy: number, hl: number, hw: number, zr: number, color: number) => {
    const vx = -uy, vy = ux;
    const pt = (a: number, b: number) => { const x = cx + ux * a * hl + vx * b * hw, y = cy + uy * a * hl + vy * b * hw; const g = w.surface(x, y, zr + 0.6); return [x, y, (Math.abs(g - zr) < 1.2 ? g : zr) + e]; };
    marks.quad([pt(-1, -1), pt(-1, 1), pt(1, 1), pt(1, -1)], color);
  };
  const LP: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
  for (const sg of lg.segs) {
    if (sg.pts) {
      // a bent lane: the same paint, laid along the lane's own line
      for (let a = 0.5; a < sg.len; a += 1) {
        lg.pointAt(sg, a, LP);
        const px = LP.x, py = LP.y, hx = LP.hx, hy = LP.hy, lx = hy, ly = -hx;
        const nb = lg.segAt(px + lx, py + ly, LP.z + e);
        if (!nb || nb === sg) continue;
        const nh = lg.headingAt(nb, lg.along(nb, px + lx, py + ly)), dot = Math.cos(nh) * hx + Math.sin(nh) * hy;
        if (dot > 0.7) slip(px + lx * 0.5, py + ly * 0.5, hx, hy, 0.22, 0.03, LP.z, 0xd8d8d8);
        else if (dot < -0.7 && sg.id < nb.id) slip(px + lx * 0.5, py + ly * 0.5, hx, hy, 0.52, 0.04, LP.z, 0xd8b400);
      }
      if (sg.to >= 0 && (lg.juncs[sg.to].signal || sg.out.some(c => lg.conns[c].yields))) {
        lg.pointAt(sg, sg.len - 0.07, LP);
        slip(LP.x, LP.y, LP.hx, LP.hy, 0.06, 0.45, LP.z, 0xd8d8d8);
      }
      continue;
    }
    const dx = DIRX[sg.dir], dy = DIRY[sg.dir];
    const lx = dy, ly = -dx; // left of the direction of travel
    for (let i = 0; i < sg.len; i++) {
      const cx = sg.ax + dx * (i + 0.5), cy = sg.ay + dy * (i + 0.5);
      const zA = lg.zAt(sg, i), zB = lg.zAt(sg, i + 1);
      const sx = sg.ax + dx * i, sy = sg.ay + dy * i; // where this block of lane starts
      // The lane graph only knows a lane's height at its two ends, and a long lane is not one
      // even slope (an expressway is flat, then drops at its ramp). So the paint takes the height
      // of the road surface itself, looked up just inside the block so a corner on a boundary
      // reads this block and not the next; the lane's own estimate says roughly where to look.
      const z = (px: number, py: number) => {
        const est = zA + (zB - zA) * Math.max(0, Math.min(1, (px - sx) * dx + (py - sy) * dy));
        const qx = px + (cx - px) * 0.04, qy = py + (cy - py) * 0.04;
        let g = w.surface(qx, qy, Math.max(zA, zB, est) + 0.6);
        if (Math.abs(g - est) > 1.2) g = est; // nothing sensible there: fall back on the estimate
        return g + e;
      };
      const nb = lg.segAt(cx + lx, cy + ly, Math.max(zA, zB) + e);
      if (!nb) continue;
      const ex = cx + lx * 0.5, ey = cy + ly * 0.5; // midpoint of the shared edge
      if (nb.dir === sg.dir) strip(ex - dx * 0.22 - lx * 0.03, ey - dy * 0.22 - ly * 0.03, ex + dx * 0.22 + lx * 0.03, ey + dy * 0.22 + ly * 0.03, z, 0xd8d8d8);
      else if (nb.dir === ((sg.dir + 2) & 3) && sg.id < nb.id) strip(ex - dx * 0.5 - lx * 0.04, ey - dy * 0.5 - ly * 0.04, ex + dx * 0.5 + lx * 0.04, ey + dy * 0.5 + ly * 0.04, z, 0xd8b400);
    }
    // stop line where the lane meets a junction that controls it
    if (sg.to >= 0 && (lg.juncs[sg.to].signal || sg.out.some(c => lg.conns[c].yields))) {
      const bx = sg.bx - dx * 0.07, by = sg.by - dy * 0.07;
      const sz = w.surface(bx, by, sg.bz + 0.6);
      strip(bx - dx * 0.06 - lx * 0.45, by - dy * 0.06 - ly * 0.45, bx + dx * 0.06 + lx * 0.45, by + dy * 0.06 + ly * 0.45, (Math.abs(sz - sg.bz) < 1.2 ? sz : sg.bz) + e, 0xd8d8d8);
    }
  }

  // helipads: a white box with an H in it wherever a helicopter is parked
  for (const s of map.parking) {
    if (s.type === undefined || !CARS[s.type]?.heli) continue;
    const z = s.z + e, x = s.x, y = s.y, r = 1.35, t = 0.09;
    strip(x - r, y - r, x + r, y - r + t, z, 0xe8e8e8); strip(x - r, y + r - t, x + r, y + r, z, 0xe8e8e8);
    strip(x - r, y - r, x - r + t, y + r, z, 0xe8e8e8); strip(x + r - t, y - r, x + r, y + r, z, 0xe8e8e8);
    strip(x - 0.5, y - 0.65, x - 0.5 + 0.16, y + 0.65, z, 0xf0c419); strip(x + 0.5 - 0.16, y - 0.65, x + 0.5, y + 0.65, z, 0xf0c419);
    strip(x - 0.5, y - 0.08, x + 0.5, y + 0.08, z, 0xf0c419);
  }

  const group = new THREE.Group();
  const flatMesh = flat.mesh(cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut, true));
  flatMesh.receiveShadow = true; flatMesh.castShadow = true;
  const wallMesh = walls.mesh(cutaway(new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTexture() }), cut, true));
  wallMesh.receiveShadow = true; wallMesh.castShadow = true;
  const markMesh = marks.mesh(cutaway(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cut));
  group.add(flatMesh, wallMesh, markMesh);
  if (ribbons.length) {
    const roadMesh = roadB.mesh(cutaway(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), cut));
    roadMesh.receiveShadow = true;
    group.add(roadMesh);
  }
  buildDeco(w, group);
  if (!smooth.empty) {
    const smoothMesh = smooth.mesh(cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut, true));
    // (it takes shadows but casts none: a curved surface that shadows itself comes out in blotches on its shaded side)
    smoothMesh.receiveShadow = true; smoothMesh.castShadow = false;
    group.add(smoothMesh);
  }

  // water surface
  const wc = document.createElement('canvas');
  wc.width = 64; wc.height = 64;
  const g = wc.getContext('2d')!;
  g.fillStyle = '#1d6fa5'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 2 ? 'rgba(120,190,230,0.35)' : 'rgba(10,50,90,0.35)';
    g.fillRect((i * 37) % 64, (i * 53) % 64, 10 + (i % 5) * 3, 2);
  }
  const wt = new THREE.CanvasTexture(wc);
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
  wt.repeat.set(W / 4, H / 4);
  wt.colorSpace = THREE.SRGBColorSpace;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W + 80, H + 80), new THREE.MeshLambertMaterial({ map: wt }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(W / 2, 1.5, H / 2);
  water.receiveShadow = true;
  group.add(water);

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
    group.add(board);
    const ax = dir === 0 || dir === 2 ? 1 : 0, ay = 1 - ax;
    const wide = [-1, 1].every(s => Math.abs(w.surface(bx + ax * s * bw * 0.36, by + ay * s * bw * 0.36, bz + 0.5) - bz) < 0.05);
    const spread = wide ? bw * 0.36 : 0.32;
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, lift, 0.12), new THREE.MeshLambertMaterial({ color: 0x2b2f33 }));
      leg.position.set(bx + ax * s * spread, bz + lift / 2, by + ay * s * spread);
      group.add(leg);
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
    cx += fx * Math.max(0, k - 0.15); cy += fy * Math.max(0, k - 0.15);
    let a0 = 0, a1 = 0;
    while (a0 < 5 && roof(cx - lx * (a0 + 0.5), cy - ly * (a0 + 0.5))) a0 += 0.5;
    while (a1 < 5 && roof(cx + lx * (a1 + 0.5), cy + ly * (a1 + 0.5))) a1 += 0.5;
    cx += lx * (a1 - a0) / 2; cy += ly * (a1 - a0) / 2;
    const text = zn.name.toUpperCase();
    const bw = Math.max(1.6, Math.min(a0 + a1 - 0.2, 5, 1.5 + text.length * 0.3)), bh = bw < 2.4 ? 0.8 : 1.05, lean = 0.6;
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
    group.add(tent);
  }

  // trees: the lab's round tree, and its palm where the tree stands in sand; each turned and sized a little differently
  for (const kind of ['round', 'palm'] as const) {
    const list = trees.filter(t => (t.z > 0 && w.inb(Math.floor(t.x), Math.floor(t.y)) && w.mat[w.idx(Math.floor(t.x), Math.floor(t.y), t.z - 1)] === Mat.Sand) === (kind === 'palm'));
    if (!list.length) continue;
    const art = makeTree(kind);
    art.group.updateMatrixWorld(true);
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), tm = new THREE.Matrix4();
    art.group.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const im = new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material, list.length);
      list.forEach((t, i) => {
        const r = Math.abs(Math.sin(t.x * 12.9898 + t.y * 78.233) * 43758.5453) % 1, k = kind === 'palm' ? 0.85 + r * 0.25 : 0.95 + r * 0.3;
        im.setMatrixAt(i, tm.compose(p3.set(t.x, t.z, t.y), q.setFromAxisAngle(up, r * 6.283), s3.set(k, k, k)));
      });
      im.castShadow = true;
      group.add(im);
    });
  }

  // traffic lights: one lamp per approach lane group, on the kerb beside the stop line
  const lightInfo: { inter: number; dir: number }[] = [];
  const lpos: number[][] = [];
  for (const j of lg.juncs) {
    if (!j.signal) continue;
    const seen = new Set<number>();
    if (j.ins.some(o => lg.segs[o].pts)) {
      // a junction with a bent approach: lamps go by the heading each lane arrives on
      const head = (t: typeof lg.segs[0]) => { lg.pointAt(t, t.len - 0.01, LP); return [LP.hx, LP.hy]; };
      const done: number[][] = [];
      for (const sid of j.ins) {
        const sg = lg.segs[sid], [ux, uy] = head(sg);
        if (done.some(q => q[0] * ux + q[1] * uy > 0.9)) continue;
        done.push([ux, uy]);
        let right = sg;
        for (const o of j.ins) { const t = lg.segs[o], [tx, ty] = head(t); if (tx * ux + ty * uy <= 0.9) continue; if ((t.bx - right.bx) * -uy + (t.by - right.by) * ux > 0) right = t; }
        lightInfo.push({ inter: j.id, dir: sigDir(sg) });
        lpos.push([right.bx - uy * 0.8 - ux * 0.2, right.by + ux * 0.8 - uy * 0.2, right.bz, ux, uy]);
      }
      continue;
    }
    for (const sid of j.ins) {
      const sg = lg.segs[sid];
      if (seen.has(sg.dir)) continue;
      // the rightmost lane of each approach carries the lamp
      let right = sg;
      for (const o of j.ins) { const t = lg.segs[o]; if (t.dir !== sg.dir) continue; const rx = -DIRY[sg.dir], ry = DIRX[sg.dir]; if ((t.bx - right.bx) * rx + (t.by - right.by) * ry > 0) right = t; }
      seen.add(sg.dir);
      const rx = -DIRY[sg.dir], ry = DIRX[sg.dir];
      lightInfo.push({ inter: j.id, dir: sg.dir });
      lpos.push([right.bx + rx * 0.8 - DIRX[sg.dir] * 0.2, right.by + ry * 0.8 - DIRY[sg.dir] * 0.2, right.bz, DIRX[sg.dir], DIRY[sg.dir]]);
    }
  }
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
  group.add(lights, poles);

  // glass blocks: instanced so a broken pane can be hidden
  const glassMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cutaway(new THREE.MeshLambertMaterial({ color: TOP[Mat.GlassPane], transparent: true, opacity: 0.45 }), cut), Math.max(1, glass.length));
  const glassAt = new Map<number, number>();
  glass.forEach((g, i) => { m4.makeTranslation(g.x + 0.5, g.l + 0.5, g.y + 0.5); glassMesh.setMatrixAt(i, m4); glassAt.set(w.idx(g.x, g.y, g.l), i); });
  glassMesh.count = glass.length;
  group.add(glassMesh);

  // thin edges: one instanced box per edge
  for (let l = 0; l < LV; l++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = w.idx(x, y, l);
        const mask = w.edgeMask[i];
        if (!mask) continue;
        for (let d = 0; d < 4; d++) if (mask & (1 << d)) edges.push({ x, y, l, d, t: w.edgeType[i] });
      }
  // Rails, fences, iron fences, walls and ladders are the lab's (src/render/art/street.ts), one
  // block of each stamped along the edge; the rest (doors, posts, low kerbs, and the parapet of a
  // road ramp) are still plain boxes. They are drawn in patches of the map, so that the patches
  // out of view cost nothing.
  const LAB_EDGE: Record<number, EdgeKind> = { [Edge.Rail]: 'rail', [Edge.Fence]: 'fence', [Edge.IronFence]: 'iron', [Edge.Wall]: 'wall', [Edge.Ladder]: 'ladder' };
  /** How far each stands in from the line between two cells, so that it is wholly on its own side. */
  const LAB_INSET: Record<number, number> = { [Edge.Rail]: 0.47, [Edge.Fence]: 0.45, [Edge.IronFence]: 0.47, [Edge.Wall]: 0.37, [Edge.Ladder]: 0.47 };
  const PATCH = 48;
  const edgeAt = new Map<number, { mesh: THREE.InstancedMesh; i: number }>();
  const ecol = new THREE.Color();
  const labMat = cutaway(new THREE.MeshLambertMaterial({ vertexColors: true }), cut), boxMat = cutaway(new THREE.MeshLambertMaterial(), cut);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), labGeo = new Map<number, THREE.BufferGeometry>();
  const bins = new Map<string, { t: number; lab: boolean; list: typeof edges }>();
  for (const e of edges) {
    const lab = LAB_EDGE[e.t] !== undefined && !(e.t === Edge.IronFence && isRamp(w.getShape(e.x, e.y, e.l)));
    const key = (lab ? e.t : 0) + ':' + Math.floor(e.x / PATCH) + ':' + Math.floor(e.y / PATCH);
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
        const cx = e.x + 0.5 + nx * inset, cz = e.y + 0.5 + nz * inset, cy = e.l + (hA + hB) / 2;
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
    group.add(mesh);
  }
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const onBreak = (e: Extract<Ev, { t: 'break' }>) => {
    if (e.kind === 0) {
      const i = glassAt.get(w.idx(e.x, e.y, e.l));
      if (i !== undefined) { const m = new THREE.Matrix4(); glassMesh.getMatrixAt(i, m); gone.push({ mesh: glassMesh, i, m }); glassMesh.setMatrixAt(i, zero); glassMesh.instanceMatrix.needsUpdate = true; }
    } else {
      const at = edgeAt.get(w.idx(e.x, e.y, e.l) * 4 + e.d);
      if (at) { const m = new THREE.Matrix4(); at.mesh.getMatrixAt(at.i, m); gone.push({ mesh: at.mesh, i: at.i, m }); at.mesh.setMatrixAt(at.i, zero); at.mesh.instanceMatrix.needsUpdate = true; }
    }
  };
  const gone: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }[] = [];
  const mend = () => {
    // (newest first, so something broken twice ends as it began)
    for (let k = gone.length - 1; k >= 0; k--) { const g = gone[k]; g.mesh.setMatrixAt(g.i, g.m); g.mesh.instanceMatrix.needsUpdate = true; }
    gone.length = 0;
  };

  const col = new THREE.Color();
  let lastSec = -1;
  const update = (time: number) => {
    wt.offset.set(time * 0.012, time * 0.02);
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
  return { cut, group, water, lights, lightInfo, update, onBreak, mend };
}

/** Top-down colour image of the map for the minimap. */
export function minimapCanvas(w: World): HTMLCanvasElement {
  const W = w.w, H = w.h, G = w.ground;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const col = new THREE.Color();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const l = w.topLevel(x, y);
      const i = w.idx(x, y, l);
      const m = w.mat[i];
      if (m === Mat.Tree) col.setHex(0x2f6b2a);
      else col.setHex(matColor(m, w.tint[i], true));
      if (l >= G && m !== Mat.Tree) col.multiplyScalar(0.7 + (l - G) * 0.06);
      const o = (y * W + x) * 4;
      img.data[o] = col.r * 255; img.data[o + 1] = col.g * 255; img.data[o + 2] = col.b * 255; img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}
