// Things that lie about or fly about in the game, drawn with the models of the art direction
// (src/render/art/items.ts): pickups, shots in flight, mines and oil on the road.
import * as THREE from 'three';
import { SIZE } from '../sim/tuning';
import type { Sim } from '../sim/sim';
import { PK_BULLET, PK_ROCKET, PK_GRENADE, PK_MOLOTOV, PK_SHELL, Proj } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import { makePickup, makeShot, makeMine, makeOil, PickupArt, ShotKind } from './art/items';
import { Stamp } from './props';

const X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const KIND: Record<number, ShotKind> = { [PK_ROCKET]: 'rocket', [PK_SHELL]: 'shell', [PK_GRENADE]: 'grenade', [PK_MOLOTOV]: 'molotov' };

/** A bullet in flight: a short bright line along its path, two flat strips crossed so that it shows from any side. */
function tracer(): THREE.Mesh {
  const a = new THREE.PlaneGeometry(1, 1), b = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const g = new THREE.BufferGeometry(), pos = new Float32Array(36);
  pos.set(a.toNonIndexed().getAttribute('position').array, 0); pos.set(b.toNonIndexed().getAttribute('position').array, 18);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe9a8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide }));
}

/** How long something just picked up is still seen, lifting away: it rises fast and slows, growing and fading as it goes. */
export const TAKE_SECS = 0.45;
/** How far it has risen (blocks) and how large it has grown, `t` seconds after it was taken. */
export function takeRise(t: number): number { const k = Math.min(1, t / TAKE_SECS); return 0.45 * (1 - (1 - k) * (1 - k)); }
const takeGrow = (t: number) => 1 + 0.9 * Math.min(1, t / TAKE_SECS);
const takeFade = (t: number) => Math.min(1, 1.6 * (1 - Math.min(1, t / TAKE_SECS)));

export class Items {
  private pickups = new Map<number, PickupArt & { lift: number }>();
  /** Pickups just taken, playing out: the thing itself lifts, grows and fades; what it lay on is gone at once. */
  private taken: { a: PickupArt; t0: number; y0: number }[] = [];
  private seen = new Set<number>();
  private shots: Record<number, Stamp> = {};
  private bullets: Stamp; private mines: Stamp; private oils: Stamp;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private d = new THREE.Vector3();
  constructor(private scene: THREE.Scene) {
    for (const k of [PK_ROCKET, PK_SHELL, PK_GRENADE, PK_MOLOTOV]) this.shots[k] = new Stamp(makeShot(KIND[k]), 96, scene);
    const tr = tracer(); tr.renderOrder = 11;
    this.bullets = new Stamp(tr, 400, scene);
    this.mines = new Stamp(makeMine().group, 64, scene);
    this.oils = new Stamp(makeOil(3), 64, scene);
  }

  /** Pickups: a box with the thing's picture on it, turning and bobbing over a glow on the ground. */
  drawPickups(sim: Sim, near: (x: number, y: number) => boolean, time: number) {
    this.seen.clear();
    for (const pk of sim.pickups) {
      if (!pk.active || !near(pk.x, pk.y)) continue;
      this.seen.add(pk.id);
      let a = this.pickups.get(pk.id);
      if (a && a.group.userData.type !== pk.type) { this.dropPickup(a); a = undefined; }
      if (!a) { a = { ...makePickup(pk.type), lift: -1 }; a.group.userData.type = pk.type; a.group.scale.setScalar(SIZE); this.scene.add(a.group); this.pickups.set(pk.id, a); }
      // a car standing over a pickup would swallow it: it rises to hover above the roof instead
      let lift = 0;
      for (const car of sim.cars) {
        if (Math.abs(car.x - pk.x) > 2 || Math.abs(car.y - pk.y) > 2 || Math.abs(car.z - pk.z) > 0.8) continue;
        if (sim.pointInCar(car, pk.x, pk.y, 0.3)) lift = Math.max(lift, car.z - pk.z + CARS[car.type].hgt + 0.4);
      }
      a.lift = a.lift < 0 ? lift : a.lift + (lift - a.lift) * 0.2;
      a.group.position.set(pk.x, pk.z, pk.y);
      a.box.position.y = 0.3 + a.lift + Math.sin(time * 3 + pk.id) * 0.07;
      a.box.rotation.y = Math.sin(time * 1.5 + pk.id) * 0.5;
    }
    for (const [id, a] of this.pickups) if (!this.seen.has(id)) {
      this.pickups.delete(id);
      // gone from under our eyes (taken, not merely out of sight): it plays out. Its own see-through copies of its materials, to fade with.
      const pk = sim.pickups.find(q => q.id === id);
      if (pk && !pk.active && near(pk.x, pk.y)) {
        for (const ch of a.group.children) if (ch !== a.box) ch.visible = false;
        a.box.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { const mat = (m.material as THREE.Material).clone(); mat.transparent = true; mat.depthWrite = false; m.material = mat; m.castShadow = false; m.userData.own = true; } });
        this.taken.push({ a, t0: time, y0: a.box.position.y });
      } else this.dropPickup(a);
    }
    for (let i = this.taken.length - 1; i >= 0; i--) {
      const k = this.taken[i], t = time - k.t0;
      if (t >= TAKE_SECS || t < 0) { this.dropPickup(k.a); this.taken.splice(i, 1); continue; }
      k.a.box.position.y = k.y0 + takeRise(t) / SIZE;
      k.a.box.scale.setScalar(takeGrow(t));
      const f = takeFade(t);
      k.a.box.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).opacity = f; });
    }
  }
  private dropPickup(a: PickupArt) {
    this.scene.remove(a.group);
    // (the picture on its face is shared with every other pickup of the kind, and is kept)
    a.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.Material; if (mat.type === 'MeshBasicMaterial' || m.userData.own) mat.dispose(); } });
  }

  begin() { for (const k in this.shots) this.shots[k].begin(); this.bullets.begin(); this.mines.begin(); this.oils.begin(); }

  /** A shot in flight at (x, y, z), eased by the caller. False if it is of a kind that has no body (flame, water). */
  shot(pr: Proj, x: number, y: number, z: number, time: number): boolean {
    if (pr.k === PK_BULLET) {
      const sp = Math.hypot(pr.vx, pr.vy, pr.vz) || 1;
      this.q.setFromUnitVectors(X, this.d.set(pr.vx / sp, pr.vz / sp, pr.vy / sp));
      this.bullets.put(this.m.compose(this.p.set(x, z, y), this.q, this.s.set(0.5, 0.04, 0.04)));
      return true;
    }
    const st = this.shots[pr.k];
    if (!st) return false;
    if (pr.k === PK_GRENADE || pr.k === PK_MOLOTOV) {
      // thrown things stand upright and tumble end over end as they fly; at rest they lie still
      this.q.setFromAxisAngle(UP, -Math.atan2(pr.vy, pr.vx));
      if (!pr.rest) this.q.multiply(this.q2.setFromAxisAngle(Z, -time * 6));
    } else {
      const sp = Math.hypot(pr.vx, pr.vy, pr.vz) || 1;
      this.q.setFromUnitVectors(X, this.d.set(pr.vx / sp, pr.vz / sp, pr.vy / sp));
    }
    st.put(this.m.compose(this.p.set(x, z, y), this.q, this.s.set(SIZE, SIZE, SIZE)));
    return true;
  }

  mine(x: number, y: number, z: number) { this.mines.put(this.m.makeTranslation(x, z, y)); }
  /** An oil slick: the lab's blot, turned its own way, at the size the simulation says a car slips on (a block each way). */
  oil(x: number, y: number, z: number) {
    this.q.setFromAxisAngle(UP, x * 7.3 + y * 3.1);
    this.oils.put(this.m.compose(this.p.set(x, z + 0.01, y), this.q, this.s.set(1.8, 1, 1.8)));
  }

  end(time: number) {
    for (const k in this.shots) this.shots[k].end();
    this.bullets.end(); this.mines.end(); this.oils.end();
    // a mine's red light blinks
    const lamp = this.mines.parts[1]; if (lamp) lamp.visible = lamp.count > 0 && time % 1 < 0.5;
  }

  clear() { for (const a of this.pickups.values()) this.dropPickup(a); this.pickups.clear(); for (const k of this.taken) this.dropPickup(k.a); this.taken = []; }
}
