// Builds static Three.js meshes for the block world.
// Sim (x, y, z-up) maps to Three (x, z, y): Three's Y axis is height.
import * as THREE from 'three';
import { World, W, H, LV, Shape, Mat, rampT } from '../sim/world';
import type { GameMap } from '../sim/mapgen';
import { lightGreen } from '../sim/ai';

const BUILDING = [0xb9a48c, 0x9c8f86, 0xa8553f, 0x7d8a99, 0xc2b280, 0x8a6f5a, 0x6e7f80, 0xb07d62, 0x9aa7ad, 0x7b6d8d, 0xa3a380];
const CONTAINER = [0xb03a2e, 0x2471a3, 0x239b56, 0xd68910, 0x7d3c98, 0xcaa20c];
const TOP: Record<number, number> = {
  [Mat.Dirt]: 0x6b5a45, [Mat.Road]: 0x3b3d42, [Mat.Pavement]: 0x8f9296, [Mat.Grass]: 0x4f8a3c, [Mat.Water]: 0x1f5f8b,
  [Mat.Parking]: 0x4a4c52, [Mat.Alley]: 0x6d6a66, [Mat.Plaza]: 0xb5ab98, [Mat.Stairs]: 0x7a7f87, [Mat.Wood]: 0x8a6b45,
  [Mat.Ramp]: 0xd9a514, [Mat.Sand]: 0xcdbb8a,
};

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

export interface WorldMeshes { group: THREE.Group; water: THREE.Mesh; lights: THREE.InstancedMesh; lightInfo: { inter: number; dir: number }[]; update(time: number): void }

export function buildWorld(map: GameMap): WorldMeshes {
  const w = map.world;
  const flat = new Builder(), walls = new Builder(), marks = new Builder();
  const trees: { x: number; y: number; z: number }[] = [];
  const cube = (x: number, y: number, l: number) => w.inb(x, y) && l >= 0 && l < LV && w.shape[w.idx(x, y, l)] === Shape.Cube && w.mat[w.idx(x, y, l)] !== Mat.Tree;

  for (let l = 0; l < LV; l++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = w.idx(x, y, l);
        const s = w.shape[i];
        if (!s) continue;
        const m = w.mat[i], tint = w.tint[i];
        if (m === Mat.Tree) { trees.push({ x: x + 0.5, y: y + 0.5, z: l }); continue; }
        if (s === Shape.Cube) {
          if (!cube(x, y, l + 1) && m !== Mat.Water) {
            let col = matColor(m, tint, true);
            if (m === Mat.Road || m === Mat.Pavement || m === Mat.Grass) {
              const c = new THREE.Color(col);
              c.multiplyScalar(0.96 + (((x * 7 + y * 13) % 5) / 5) * 0.08);
              col = c.getHex();
            }
            flat.quad([[x, y, l + 1], [x, y + 1, l + 1], [x + 1, y + 1, l + 1], [x + 1, y, l + 1]], col);
          }
          if (l === 0) continue; // nothing looks at the sides of the sea floor
          for (const sd of SIDE) {
            if (cube(x + sd.dx, y + sd.dy, l)) continue;
            const ax = x + sd.a[0], ay = y + sd.a[1], bx = x + sd.b[0], by = y + sd.b[1];
            const p = [[ax, ay, l + 1], [ax, ay, l], [bx, by, l], [bx, by, l + 1]];
            if (m === Mat.Wall && l >= 2) walls.quad(p, matColor(m, tint, false), [[0, 1], [0, 0], [1, 0], [1, 1]]);
            else flat.quad(p, matColor(m, tint, false));
          }
        } else {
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
        }
      }

  // road markings
  const e = 0.015;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = w.laneDir[w.i2(x, y)];
      if (d < 0) continue;
      const z = 2 + e;
      if (d === 0 || d === 2) {
        const nd = x + 1 < W ? w.laneDir[w.i2(x + 1, y)] : -1;
        if (nd === 0 || nd === 2) {
          if (nd !== d) marks.quad([[x + 0.96, y, z], [x + 0.96, y + 1, z], [x + 1.04, y + 1, z], [x + 1.04, y, z]], 0xd8b400);
          else marks.quad([[x + 0.97, y + 0.15, z], [x + 0.97, y + 0.6, z], [x + 1.03, y + 0.6, z], [x + 1.03, y + 0.15, z]], 0xd8d8d8);
        }
      } else {
        const nd = y + 1 < H ? w.laneDir[w.i2(x, y + 1)] : -1;
        if (nd === 1 || nd === 3) {
          if (nd !== d) marks.quad([[x, y + 0.96, z], [x, y + 1.04, z], [x + 1, y + 1.04, z], [x + 1, y + 0.96, z]], 0xd8b400);
          else marks.quad([[x + 0.15, y + 0.97, z], [x + 0.15, y + 1.03, z], [x + 0.6, y + 1.03, z], [x + 0.6, y + 0.97, z]], 0xd8d8d8);
        }
      }
      // stop line before an intersection
      const nx = x + [0, 1, 0, -1][d], ny = y + [-1, 0, 1, 0][d];
      if (w.inb(nx, ny) && w.interId[w.i2(nx, ny)] >= 0) {
        if (d === 0) marks.quad([[x + 0.05, y, z], [x + 0.05, y + 0.12, z], [x + 0.95, y + 0.12, z], [x + 0.95, y, z]], 0xd8d8d8);
        else if (d === 2) marks.quad([[x + 0.05, y + 0.88, z], [x + 0.05, y + 1, z], [x + 0.95, y + 1, z], [x + 0.95, y + 0.88, z]], 0xd8d8d8);
        else if (d === 1) marks.quad([[x + 0.88, y + 0.05, z], [x + 0.88, y + 0.95, z], [x + 1, y + 0.95, z], [x + 1, y + 0.05, z]], 0xd8d8d8);
        else marks.quad([[x, y + 0.05, z], [x, y + 0.95, z], [x + 0.12, y + 0.95, z], [x + 0.12, y + 0.05, z]], 0xd8d8d8);
      }
    }

  const group = new THREE.Group();
  const flatMesh = flat.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  flatMesh.receiveShadow = true; flatMesh.castShadow = true;
  const wallMesh = walls.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTexture() }));
  wallMesh.receiveShadow = true; wallMesh.castShadow = true;
  const markMesh = marks.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  group.add(flatMesh, wallMesh, markMesh);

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
  water.position.set(W / 2, 1.0, H / 2);
  water.receiveShadow = true;
  group.add(water);

  // trees
  if (trees.length) {
    const trunk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.6, 0.18), new THREE.MeshLambertMaterial({ color: 0x5b3a1e }), trees.length);
    const leaf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.48, 1.0, 6), new THREE.MeshLambertMaterial({ color: 0x2f6b2a }), trees.length);
    const m4 = new THREE.Matrix4();
    trees.forEach((t, i) => {
      m4.makeTranslation(t.x, t.z + 0.3, t.y); trunk.setMatrixAt(i, m4);
      m4.makeTranslation(t.x, t.z + 1.05, t.y); leaf.setMatrixAt(i, m4);
    });
    trunk.castShadow = leaf.castShadow = true;
    group.add(trunk, leaf);
  }

  // traffic lights: one lamp per approach, on the kerb at the stop line
  const lightInfo: { inter: number; dir: number }[] = [];
  const lpos: number[][] = [];
  for (const it of map.inters) {
    if (!it.light) continue;
    for (let d = 0; d < 4; d++) {
      // an approach from direction d means traffic travelling in direction d enters here
      const back = (d + 2) & 3;
      if (!it.exits[back]) continue;
      let x = 0, y = 0;
      if (d === 0) { x = it.x1 + 1.3; y = it.y1 + 1.3; }
      else if (d === 2) { x = it.x0 - 0.3; y = it.y0 - 0.3; }
      else if (d === 1) { x = it.x0 - 0.3; y = it.y1 + 1.3; }
      else { x = it.x1 + 1.3; y = it.y0 - 0.3; }
      lightInfo.push({ inter: it.id, dir: d });
      lpos.push([x, y]);
    }
  }
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial(), Math.max(1, lpos.length));
  const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.1, 0.07), new THREE.MeshLambertMaterial({ color: 0x2b2b2b }), Math.max(1, lpos.length));
  const m4 = new THREE.Matrix4();
  lpos.forEach((p, i) => {
    m4.makeTranslation(p[0], 3.2, p[1]); lights.setMatrixAt(i, m4);
    m4.makeTranslation(p[0], 2.55, p[1]); poles.setMatrixAt(i, m4);
  });
  lights.count = poles.count = lpos.length;
  group.add(lights, poles);

  const col = new THREE.Color();
  let lastSec = -1;
  const update = (time: number) => {
    wt.offset.set(time * 0.012, time * 0.02);
    const sec = Math.floor(time * 2);
    if (sec === lastSec) return;
    lastSec = sec;
    for (let i = 0; i < lightInfo.length; i++) {
      const li = lightInfo[i];
      col.setHex(lightGreen(time, map.inters[li.inter], li.dir) ? 0x2bff5e : 0xff2b2b);
      lights.setColorAt(i, col);
    }
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
  };
  update(0);
  return { group, water, lights, lightInfo, update };
}

/** Top-down colour image of the map for the minimap. */
export function minimapCanvas(w: World): HTMLCanvasElement {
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
      if (l >= 2 && m !== Mat.Tree) col.multiplyScalar(0.75 + l * 0.06);
      const o = (y * W + x) * 4;
      img.data[o] = col.r * 255; img.data[o + 1] = col.g * 255; img.data[o + 2] = col.b * 255; img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}
