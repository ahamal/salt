// Street props in the game, drawn with the models of the art direction (src/render/art/props.ts
// and street.ts): each kind once, stamped wherever the map has one, whole or broken as the
// prop's state says. Only the props near the view are stamped, so a city full of lamp posts
// costs what the street in front of the player costs.
import * as THREE from 'three';
import type { Prop } from '../sim/defs';
import type { World } from '../sim/world';
import { Mat } from '../sim/world';
import { PropT } from '../sim/data/props';
import { makeProp } from './art/props';
import { makeSign, makePlanter, makeBarrel, makeDumpster, makeBroken, makeBusStop, makePhoneBox, makePostBox, makeNewsBox, makeLounger, makeLifeguardTower } from './art/street';
import { SIZE } from '../sim/tuning';
import { makeConifer } from './art/ground';

/** A model drawn many times over: each of its meshes becomes one instanced mesh, filled afresh whenever what is in view changes. */
export class Stamp {
  parts: THREE.InstancedMesh[] = [];
  n = 0;
  constructor(template: THREE.Object3D, private cap: number, private scene: THREE.Object3D) {
    template.updateMatrixWorld(true);
    template.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const im = new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material, cap);
      im.castShadow = m.castShadow; im.frustumCulled = false; im.count = 0; im.renderOrder = m.renderOrder;
      scene.add(im); this.parts.push(im);
    });
  }
  begin() { this.n = 0; }
  put(m: THREE.Matrix4) { if (this.n >= this.cap) return; for (const p of this.parts) p.setMatrixAt(this.n, m); this.n++; }
  end() { for (const p of this.parts) { p.count = this.n; p.visible = this.n > 0; p.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const p of this.parts) { this.scene.remove(p); p.geometry.dispose(); p.dispose(); } this.parts = []; }
}

const turned = (o: THREE.Object3D, a: number) => { o.rotation.y = a; return o; };
/** The model of each kind of prop while it is whole. `v` picks between the looks of a kind that has several (the plates of a sign). */
function whole(type: number, v: number): THREE.Object3D {
  switch (type) {
    case PropT.Lamp: return makeProp('lamp').group;
    case PropT.Sign: return makeSign(v);
    case PropT.Bin: return makeProp('bin').group;
    // (the map sets a bench with its back on the other side from the lab's: turned round)
    case PropT.Bench: return turned(makeProp('bench').group, Math.PI);
    case PropT.Hydrant: return makeProp('hydrant').group;
    case PropT.Planter: return makePlanter();
    case PropT.Bollard: return makeProp('bollard').group;
    case PropT.Crate: return makeProp('crate').group;
    case PropT.Barrel: return makeBarrel();
    case PropT.FuelBarrel: return makeProp('fuel').group;
    case PropT.Dumpster: return makeDumpster();
    // (the shelter is built lying along z: turned to lie along the way the prop faces, its open side to the left of that)
    case PropT.BusStop: return turned(makeBusStop(), Math.PI / 2);
    case PropT.PhoneBox: return makePhoneBox();
    case PropT.PostBox: return makePostBox();
    case PropT.NewsBox: return makeNewsBox();
    case PropT.Lounger: return makeLounger();
    case PropT.Conifer: return makeConifer();
    case PropT.Tower: return makeLifeguardTower();
    default: return makeProp('cone').group;
  }
}
const SIGNS = 5;
const BROKEN: Record<number, Parameters<typeof makeBroken>[0]> = { [PropT.Lamp]: 'lamp', [PropT.Sign]: 'sign', [PropT.Bin]: 'bin', [PropT.Bench]: 'bench', [PropT.Hydrant]: 'hydrant', [PropT.Crate]: 'crate', [PropT.FuelBarrel]: 'fuel' };
const UP = new THREE.Vector3(0, 1, 0);

export class PropViews {
  private stamps = new Map<number, Stamp>();
  private cx = 1e9; private cy = 1e9; private cr = 0;
  /** Something has changed (a prop broken, pushed or put back): stamp them again. */
  dirty = true;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private one = new THREE.Vector3(SIZE, SIZE, SIZE);
  constructor(private scene: THREE.Scene) {}

  /** Which stamp a prop is drawn with: its kind and look while whole, its broken self once broken, none (-1) when it is gone. */
  private slot(p: Prop, world: World): number {
    if (p.st === 0) return p.type * 8 + (p.type === PropT.Sign ? p.id % SIGNS : 0);
    // (a fuel barrel that has gone up leaves its burnt shell where it stood, unless it went into the water)
    if (p.st === 2) { if (p.type !== PropT.FuelBarrel) return -1; world.surface(p.x, p.y, p.z + 0.3); return world.hitMat === Mat.Water ? -1 : 1000 + p.type; }
    return BROKEN[p.type] ? 1000 + p.type : -1;
  }

  /** Make the stamps for a new match's props. */
  build(props: Prop[]) {
    for (const s of this.stamps.values()) s.dispose();
    this.stamps.clear();
    const count = new Map<number, number>();
    const need = (k: number) => count.set(k, (count.get(k) ?? 0) + 1);
    for (const p of props) { need(p.type * 8 + (p.type === PropT.Sign ? p.id % SIGNS : 0)); if (BROKEN[p.type]) need(1000 + p.type); }
    for (const [k, n] of count) this.stamps.set(k, new Stamp(k >= 1000 ? makeBroken(BROKEN[k - 1000]) : whole(k >> 3, k & 7), n, this.scene));
    this.dirty = true;
  }

  /** Each frame: stamp the props within `range` of the view again if the view has moved on or something has changed. */
  update(props: Prop[], world: World, x: number, y: number, range: number) {
    if (!this.dirty && Math.abs(x - this.cx) < 3 && Math.abs(y - this.cy) < 3 && Math.abs(range - this.cr) < 3) return;
    this.dirty = false; this.cx = x; this.cy = y; this.cr = range;
    const r = range + 4;
    for (const s of this.stamps.values()) s.begin();
    for (const p of props) {
      if (Math.abs(p.x - x) > r || Math.abs(p.y - y) > r) continue;
      if (p.type === PropT.SignalPole) continue; // (drawn with the traffic lights: render/worldmesh.ts)
      const k = this.slot(p, world), s = k >= 0 ? this.stamps.get(k) : undefined;
      if (!s) continue;
      // (broken, it lies where it fell: a client is not told which way it was knocked, so each lies its own way)
      this.q.setFromAxisAngle(UP, -p.h + (k >= 1000 ? p.id * 1.7 : 0));
      s.put(this.m.compose(this.p.set(p.x, p.z, p.y), this.q, this.one));
    }
    for (const s of this.stamps.values()) s.end();
  }
}
