// Drawing many small meshes in few goes. The art modules (src/render/art) build each vehicle
// out of meshes of its own; drawn one by one that is a dozen draws a car. Here every mesh
// that has the same shape and the same kind of material as another is drawn together with it
// as one instanced mesh, wherever in the scene the two are: all the wheels of all the sedans
// in one go, all their bodies of one colour in another.
//
// The meshes themselves stay where the art put them, moved to a layer no camera looks at, so
// the art's own code goes on posing them; each frame their places are copied here.
import * as THREE from 'three';

/** The layer for meshes that are drawn through a pool and not by the scene. */
export const POOLED = 1;

interface Pool { im: THREE.InstancedMesh; n: number; cap: number; idle: number; dead: boolean; sig: number }

/** A number for the shape of a geometry: equal for two geometries with the same corners and colours. */
function hashGeo(g: THREE.BufferGeometry): string {
  let a = 2166136261, b = 5381;
  for (const name of ['position', 'color']) {
    const at = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!at) continue;
    const f = at.array as Float32Array, u = new Uint32Array(f.buffer, f.byteOffset, f.length);
    for (let i = 0; i < u.length; i++) { a = Math.imul(a ^ u[i], 16777619); b = (Math.imul(b, 33) + u[i]) | 0; }
  }
  const ix = g.getIndex();
  if (ix) for (let i = 0; i < ix.count; i++) a = Math.imul(a ^ ix.getX(i), 16777619);
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** A copy of a geometry with every triangle wound the other way, for drawing it mirrored: the mirror turns them back. */
function rewound(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, k = at.itemSize, f = at.array as Float32Array;
    for (let i = 0; i + 3 * k <= f.length; i += 3 * k) for (let j = 0; j < k; j++) { const t = f[i + k + j]; f[i + k + j] = f[i + 2 * k + j]; f[i + 2 * k + j] = t; }
  }
  return g;
}

/** What about a material decides which pool its meshes go in (its colour does not: that is given to each instance). */
function matSig(m: THREE.Material): number {
  return (m.transparent ? 1 : 0) + (m.vertexColors ? 2 : 0) + (m.depthWrite ? 4 : 0) + m.side * 8 + m.blending * 32 + Math.round(m.opacity * 100) * 256;
}

export class Pools {
  private pools = new Map<string, Pool>();
  private mats = new Map<string, THREE.Material>();
  private white = new THREE.Color(0xffffff);
  constructor(private scene: THREE.Scene) {}

  /** How many pools were drawn last frame, and how many meshes went into them. */
  stats = { draws: 0, meshes: 0 };

  begin() { for (const p of this.pools.values()) p.n = 0; }

  private material(m: THREE.Material, sig: number): THREE.Material {
    const key = m.type + sig;
    let pm = this.mats.get(key);
    if (!pm) {
      pm = m.clone();
      (pm as THREE.MeshBasicMaterial).color.setHex(0xffffff);
      (pm as THREE.MeshBasicMaterial).map = null;
      this.mats.set(key, pm);
    }
    return pm;
  }

  /**
   * Draw this mesh this frame, where its world matrix says it is. `mirror` is for a mesh under a
   * mirrored parent (see cars.ts). `tint` replaces its material's colour.
   */
  add(mesh: THREE.Mesh, mirror: boolean, tint?: THREE.Color) {
    const mat = mesh.material as THREE.MeshBasicMaterial, sig = matSig(mat);
    let p = mesh.userData.pool as Pool | undefined;
    if (!p || p.dead || p.sig !== sig) {
      const geo = mesh.geometry, h = (geo.userData.hash as string | undefined) ?? (geo.userData.hash = hashGeo(geo));
      const key = h + '|' + mat.type + sig + (mirror ? 'm' : '') + (mesh.castShadow ? 's' : '');
      p = this.pools.get(key);
      if (!p) {
        const im = new THREE.InstancedMesh(mirror ? rewound(geo) : geo.clone(), this.material(mat, sig), 8);
        im.frustumCulled = false; im.castShadow = mesh.castShadow; im.renderOrder = mesh.renderOrder; im.matrixAutoUpdate = false;
        im.setColorAt(0, this.white);
        this.scene.add(im);
        p = { im, n: 0, cap: 8, idle: 0, dead: false, sig };
        this.pools.set(key, p);
      }
      mesh.userData.pool = p;
    }
    if (p.n >= p.cap) this.grow(p);
    p.im.setMatrixAt(p.n, mesh.matrixWorld);
    p.im.setColorAt(p.n, tint ?? mat.color ?? this.white);
    p.n++;
  }

  private grow(p: Pool) {
    const old = p.im, im = new THREE.InstancedMesh(old.geometry, old.material, p.cap * 2);
    im.frustumCulled = false; im.castShadow = old.castShadow; im.renderOrder = old.renderOrder; im.matrixAutoUpdate = false;
    im.setColorAt(0, this.white);
    (im.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array as Float32Array);
    (im.instanceColor!.array as Float32Array).set(old.instanceColor!.array as Float32Array);
    this.scene.remove(old); this.scene.add(im);
    // (the old mesh's own buffers are given back; the geometry and the material go on to the new one)
    old.dispose();
    p.im = im; p.cap *= 2;
  }

  /** After everything has been added: show what was, and give back pools nothing has used for a while. */
  end(dt: number) {
    let draws = 0, meshes = 0;
    for (const [key, p] of this.pools) {
      p.im.count = p.n; p.im.visible = p.n > 0;
      if (p.n > 0) {
        p.idle = 0; draws++; meshes += p.n;
        p.im.instanceMatrix.needsUpdate = true; if (p.im.instanceColor) p.im.instanceColor.needsUpdate = true;
      } else if ((p.idle += dt) > 20) {
        this.scene.remove(p.im); p.im.geometry.dispose(); p.im.dispose(); p.dead = true; this.pools.delete(key);
      }
    }
    this.stats.draws = draws; this.stats.meshes = meshes;
  }

  /** Drop everything (a new match). */
  clear() {
    for (const p of this.pools.values()) { this.scene.remove(p.im); p.im.geometry.dispose(); p.im.dispose(); p.dead = true; }
    this.pools.clear();
  }
}
