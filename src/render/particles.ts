// A pool of short-lived sprites (sparks, smoke, splashes) drawn as one instanced mesh.
import * as THREE from 'three';

export interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: number; grow: number; grav: number }

export class Particles {
  mesh: THREE.InstancedMesh;
  list: Particle[] = [];
  private m4 = new THREE.Matrix4();
  private col = new THREE.Color();
  constructor(scene: THREE.Scene, private cap: number, additive: boolean) {
    const g = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: additive ? 0.9 : 0.75, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.InstancedMesh(g, mat, cap);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = additive ? 11 : 10;
    scene.add(this.mesh);
  }
  add(p: Particle) {
    if (this.list.length >= this.cap) this.list.shift();
    this.list.push(p);
  }
  private pos = new THREE.Vector3();
  private scl = new THREE.Vector3();
  /** Advance and redraw; quads are turned to face the camera so they read from any angle. */
  update(dt: number, face: THREE.Quaternion) {
    let n = 0;
    const out: Particle[] = [];
    for (const p of this.list) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vz -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.5 * dt;
      const t = p.life / p.max;
      const s = p.size * (1 + p.grow * (1 - t)) * Math.min(1, t * 3);
      this.m4.compose(this.pos.set(p.x, p.z, p.y), face, this.scl.set(s, s, 1));
      this.mesh.setMatrixAt(n, this.m4);
      this.col.setHex(p.color);
      this.mesh.setColorAt(n, this.col);
      n++;
      out.push(p);
    }
    this.list = out;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
