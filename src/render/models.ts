// The shared box and the material caches for the few plain boxes the game still draws: a skater's board, a towel, and the
// outline of a player behind a wall. (Vehicles are in cars.ts and people in chars.ts, both from src/render/art.)
import * as THREE from 'three';

export class Models {
  box = new THREE.BoxGeometry(1, 1, 1);
  private mats = new Map<number, THREE.MeshLambertMaterial>();
  private xray = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthFunc: THREE.GreaterDepth, depthWrite: false });
  private xrays = new Map<number, THREE.MeshBasicMaterial>();

  mat(color: number): THREE.MeshLambertMaterial {
    let m = this.mats.get(color);
    if (!m) { m = new THREE.MeshLambertMaterial({ color }); this.mats.set(color, m); }
    return m;
  }
  xrayMat(color: number): THREE.MeshBasicMaterial {
    let m = this.xrays.get(color);
    if (!m) { m = this.xray.clone(); m.color.setHex(color); this.xrays.set(color, m); }
    return m;
  }
  part(parent: THREE.Object3D, sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, shadow = true): THREE.Mesh {
    const m = new THREE.Mesh(this.box, this.mat(color));
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    parent.add(m);
    return m;
  }
}
