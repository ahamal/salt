// Vehicles in the game, drawn with the models of the art direction (src/render/art/vehicles.ts)
// and told each frame what they are doing. Everything that is worked out here comes from what
// a network client is also sent about a vehicle (see CAR_FIELDS in src/net/protocol.ts): where
// it is and how fast it goes, its condition, whether it is driven, its door, rotor and turret.
// What the wheel and the brakes are doing is not sent, so both are read off how the car moves.
//
// A model as the lab builds it is a dozen and more meshes. Here the pieces that never move
// against each other are joined into one, and everything is then drawn through the pools of
// pool.ts, so that cars of a kind and colour share their draws.
import * as THREE from 'three';
import { SIZE } from '../sim/tuning';
import type { Car } from '../sim/defs';
import type { Sim } from '../sim/sim';
import { CARS, CAR_BICYCLE, CAR_SCOOTER, CAR_POLICEBIKE } from '../sim/data/vehicles';
import { VEHICLES, VehicleArt, CarArt, BikeArt, CycleRickshawArt, CarDrive } from './art/vehicles';
import type { Look } from './art/people';
import { SOLID, Build } from './art/shapes';
import { PAL } from './art/palette';
import { settleAll } from './art/settle';
import { Pools, POOLED } from './pool';

const REST: CarDrive = { speed: 0, steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false, turret: 0, rotor: 0, door: 0, door2: 0, work: 0 };
const PROBE: CarDrive = { speed: 3, steer: 0.8, accel: -6, lat: 4, brake: true, night: false, siren: true, turret: 1, rotor: 1, door: 1, door2: 1, work: 0 };
const UNLIT = new THREE.MeshBasicMaterial({ vertexColors: true });
const BURNT = new THREE.Color(PAL.burnt);
const MAKE = new Map(VEHICLES.map(v => [v.type, v]));
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const ease = (cur: number, want: number, dt: number, tc: number) => cur + (want - cur) * (1 - Math.exp(-dt / tc));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pick = (a: number[], n: number) => a[((Math.floor(n) % a.length) + a.length) % a.length];

/** Every part of a model except the people sitting in it (who are drawn as people are), and those people. */
function parts(root: THREE.Object3D): { nodes: THREE.Object3D[]; people: THREE.Object3D[] } {
  const nodes: THREE.Object3D[] = [], people: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => { if (o.userData.person) { people.push(o); return; } nodes.push(o); for (const c of o.children) walk(c); };
  walk(root);
  return { nodes, people };
}

const PER = 13;
/** Where every part is, whether it shows, and the colour it is drawn in: ten numbers of place, then three of looks. */
function record(nodes: THREE.Object3D[], out: Float64Array) {
  let i = 0;
  for (const o of nodes) {
    out[i++] = o.position.x; out[i++] = o.position.y; out[i++] = o.position.z;
    out[i++] = o.quaternion.x; out[i++] = o.quaternion.y; out[i++] = o.quaternion.z; out[i++] = o.quaternion.w;
    out[i++] = o.scale.x; out[i++] = o.scale.y; out[i++] = o.scale.z;
    const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    out[i++] = o.visible ? 1 : 0; out[i++] = m && m.color ? m.color.getHex() : 0; out[i++] = m ? m.opacity : 1;
  }
}
function differ(a: Float64Array, b: Float64Array, k: number, from: number, to: number): boolean {
  for (let j = from; j < to; j++) if (Math.abs(a[k * PER + j] - b[k * PER + j]) > 1e-6) return true;
  return false;
}

/**
 * Join the pieces of a model that never move against each other. The model is run through
 * everything it can do (driven, steered, braked, its door opened, its siren going) and then
 * left to settle; whatever kept its place and its colour throughout is fixed, and is baked,
 * colour and all, into one lit mesh and one unlit mesh under the nearest part that does move.
 * What moves or changes colour (wheels, a door, a turret, brake lights, a siren) is left as it
 * was, for the model's own code to go on posing. Returns the people sitting in it.
 */
function compact(art: VehicleArt, burnt: boolean): THREE.Object3D[] {
  const root = art.group;
  art.update(0, REST);
  const { nodes, people } = parts(root), n = nodes.length;
  const s0 = new Float64Array(n * PER), s1 = new Float64Array(n * PER), cur = new Float64Array(n * PER);
  const moves = new Uint8Array(n), changes = new Uint8Array(n);
  record(nodes, s0);
  const looks = () => { record(nodes, cur); for (let k = 0; k < n; k++) if (differ(cur, s0, k, 10, PER)) changes[k] = 1; };
  for (let i = 0; i < 45; i++) { art.update(1 / 30, PROBE); looks(); }
  s1.set(cur);
  for (let k = 0; k < n; k++) if (differ(s1, s0, k, 0, 10)) moves[k] = 1;
  for (let i = 0; i < 45; i++) { art.update(1 / 30, REST); looks(); }
  for (let k = 0; k < n; k++) if (differ(cur, s1, k, 0, 10)) moves[k] = 1;

  const index = new Map<THREE.Object3D, number>(nodes.map((o, k) => [o, k]));
  const free = (o: THREE.Object3D) => { const k = index.get(o)!; return o === root || !!moves[k] || !!changes[k]; };
  const bins = new Map<THREE.Object3D, { lit: [THREE.Mesh, THREE.Matrix4][]; unlit: [THREE.Mesh, THREE.Matrix4][] }>();
  for (let k = 0; k < n; k++) {
    const m = nodes[k] as THREE.Mesh;
    if (!m.isMesh) continue;
    m.layers.set(POOLED);
    const mat = m.material as THREE.MeshBasicMaterial;
    const plain = (mat.type === 'MeshLambertMaterial' || mat.type === 'MeshBasicMaterial') && !mat.transparent && !mat.map && mat.blending === THREE.NormalBlending;
    if (!m.visible || free(m) || !plain || m.children.length) continue;
    // up to the nearest part that moves; not joined at all if something on the way is hidden
    const mx = new THREE.Matrix4(); m.updateMatrix(); mx.copy(m.matrix);
    let a = m.parent!, shown = true;
    while (!free(a)) { if (!a.visible) shown = false; a.updateMatrix(); mx.premultiply(a.matrix); a = a.parent!; }
    if (!shown || !a.visible) continue;
    let bin = bins.get(a); if (!bin) bins.set(a, bin = { lit: [], unlit: [] });
    (mat.type === 'MeshLambertMaterial' ? bin.lit : bin.unlit).push([m, mx]);
  }
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (const [anchor, bin] of bins) for (const lit of [true, false]) {
    const list = lit ? bin.lit : bin.unlit;
    if (!list.length) continue;
    const pos: number[] = [], col: number[] = [];
    let shadow = false;
    for (const [m, mx] of list) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.getAttribute('position'), vc = g.getAttribute('color');
      const mat = m.material as THREE.MeshBasicMaterial;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mx); pos.push(v.x, v.y, v.z);
        c.copy(mat.color); if (mat.vertexColors && vc) { c.r *= vc.getX(i); c.g *= vc.getY(i); c.b *= vc.getZ(i); }
        // (burnt out: everything the one burnt colour, a little paler where it was pale, so that the shape still reads)
        if (burnt) { const k = 0.75 + 0.9 * (c.r * 0.3 + c.g * 0.6 + c.b * 0.1); c.copy(BURNT).multiplyScalar(k); }
        col.push(c.r, c.g, c.b);
      }
      shadow = shadow || m.castShadow;
      m.parent!.remove(m);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, lit ? SOLID : UNLIT);
    mesh.castShadow = lit && shadow; mesh.layers.set(POOLED);
    anchor.add(mesh);
  }
  return people;
}

/** How somebody rides a two-wheeler when they are a player: in their own colour, as they are on foot. */
function riderLook(player: number, color: number, helmet: boolean): Look {
  return { top: color, legs: 0x22252b, skin: pick(PAL.skin, player * 3 + 1), hair: pick(PAL.hair, player * 5 + 1), vest: true, hat: helmet ? 'helmet' : undefined, hatCol: 0x1c1c1c };
}

export interface CarView {
  /** In the scene: where the vehicle is and which way it faces. */
  g: THREE.Group;
  /** How the simulation has it pitched and rolled, about its own middle. */
  tilt: THREE.Group;
  art: VehicleArt; people: THREE.Object3D[]; key: string; color: number;
  /** 0 sound, 1 dented, 2 failing, 3 a wreck. */
  stage: number; burnt: boolean;
  speed: number; accel: number; steer: number; at: number; mark?: THREE.Mesh;
  /** Where the last piece of its skid mark ended (see effects.ts). */
  skidX: number; skidY: number;
  /** The guns on its roof, shown while it has rounds for them. */
  guns?: THREE.Mesh;
}

/** The guns a car carries once it has picked some up: a pair of barrels out of a black breech on a post, an ammunition box at its side. Built once; it stands on the roof, pointing forward. */
let GUNS: THREE.Mesh | null = null;
function carGuns(): THREE.Mesh {
  if (!GUNS) {
    const b = new Build(), G = PAL.gun, S = PAL.gunLight, ALONG = { rz: -Math.PI / 2 };
    b.prism(8, 0.1, 0.18, 0, -0.03, 0, S).box(0.2, 0.1, 0.26, -0.04, 0.1, 0, G).box(0.12, 0.1, 0.1, -0.04, 0.1, 0.19, 0x5b6b2e);
    for (const z of [-0.08, 0.08]) b.prism(8, 0.08, 0.16, 0.14, 0.1, z, S, ALONG).prism(8, 0.05, 0.22, 0.33, 0.1, z, G, ALONG);
    GUNS = b.mesh();
  }
  const m = new THREE.Mesh(GUNS.geometry, GUNS.material);
  m.castShadow = true; m.layers.set(POOLED); m.scale.setScalar(SIZE);
  return m;
}

const MARK_GEO = new THREE.RingGeometry(0.55, 0.7, 28).rotateX(-Math.PI / 2);
const MARK_MAT = new THREE.MeshBasicMaterial({ color: 0x0a0c10, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

export class Cars {
  pools: Pools;
  private views = new Map<number, CarView>();
  private seen = new Set<number>();
  private v = new THREE.Vector3();
  constructor(private scene: THREE.Scene) { this.pools = new Pools(scene); }

  get(id: number): CarView | undefined { return this.views.get(id); }

  private build(car: Car, color: number, stage: number, player: number, playerColor: number, key: string): CarView {
    const def = CARS[car.type], entry = MAKE.get(car.type) ?? VEHICLES[0];
    const art: VehicleArt = def.body === 'cyclerickshaw' && player >= 0 ? new CycleRickshawArt(color, riderLook(player, playerColor, false)) : def.bike && player >= 0
      ? new BikeArt(color, riderLook(player, playerColor, car.type !== CAR_BICYCLE), car.type === CAR_BICYCLE ? 'cycle' : car.type === CAR_SCOOTER ? 'scooter' : car.type === CAR_POLICEBIKE ? 'police' : 'moto')
      : entry.make(color);
    if (def.bike) settleAll(art.group); // (one with a rider of its own was not made by the list)
    const isCar = art instanceof CarArt;
    if (isCar) art.setDamage(stage);
    const burnt = !isCar && stage >= 3;
    const people = compact(art, burnt);
    // The models have the driver's door on their left; the simulation has it on the other side
    // (doorPoint in src/sim/doors.ts), and what kerb a bus's doors face goes with it. So the
    // model is drawn mirrored, and what it is told about turning is mirrored to match.
    art.group.scale.set(SIZE, SIZE, -SIZE); // (and drawn at the size the simulation has it: see sim/tuning.ts)
    const g = new THREE.Group(), tilt = new THREE.Group();
    tilt.add(art.group); g.add(tilt);
    const view: CarView = { g, tilt, art, people, key, color, stage, burnt, speed: 0, accel: 0, steer: 0, at: -1, skidX: car.x, skidY: car.y };
    // (anything that can take the car guns pickup, and has no gun of its own, shows them on its roof)
    if (!def.bike && !def.heli && !def.boat && !def.mount) { const m = view.guns = carGuns(); m.position.set(0, 0.14 * SIZE + def.hgt, 0); m.visible = false; tilt.add(m); }
    if (def.heli) {
      // where a helicopter would come down: a ring on the ground straight below, drawn only in flight
      const mark = view.mark = new THREE.Mesh(MARK_GEO, MARK_MAT); mark.visible = false; g.add(mark);
    }
    this.scene.add(g);
    return view;
  }

  private drop(v: CarView) {
    this.scene.remove(v.g);
    for (const p of v.people) p.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  }

  begin() { this.pools.begin(); this.seen.clear(); }

  /**
   * Show a vehicle this frame at (x, y, z) facing h, which the caller has eased between two
   * steps of the simulation. `onScreen` false: it is kept, but not posed or drawn.
   */
  pose(car: Car, sim: Sim, x: number, y: number, z: number, h: number, dt: number, time: number, onScreen: boolean): CarView {
    const def = CARS[car.type];
    let v = this.views.get(car.id);
    const player = car.dead ? -1 : sim.driverPlayer(car), rider = def.bike && player >= 0 ? player : -1;
    const frac = car.hp / def.hp, isCar = !def.bike && !def.heli && !def.boat && def.body !== 'forklift' && def.body !== 'golfcart' && def.body !== 'tempo' && def.body !== 'safatempo' && car.type !== 11;
    const stage = car.dead ? 3 : !isCar ? 0 : frac < 0.4 ? 2 : frac < 0.7 ? 1 : 0;
    // (a wreck keeps the colour it was built in; a respray builds the car again)
    const color = v && car.dead ? v.color : car.color;
    const key = car.type + '|' + color + '|' + stage + '|' + rider;
    if (v && v.key !== key) { this.drop(v); v = undefined; }
    if (!v) { v = this.build(car, color, stage, rider, rider >= 0 ? sim.players[rider].color : 0, key); this.views.set(car.id, v); }
    this.seen.add(car.id);

    const afloat = !!def.boat && car.wet && !car.dead;
    // a boat on the water rides a little low and rocks on the swell
    v.g.position.set(x, z + (afloat ? -0.06 + Math.sin(time * 1.7 + car.id) * 0.025 : 0), y);
    v.g.rotation.y = -h;
    const s = car.sinkT > 0 ? Math.max(0.2, 1 - car.sinkT * 0.5) : 1; v.g.scale.set(s, s, s);
    // turned about its own middle, not about the road under it, so a roll does not dig it into the ground
    const t = v.tilt, mid = 0.14 * SIZE + def.hgt * 0.5;
    t.rotation.set(-car.roll, 0, car.pitch);
    this.v.set(0, mid, 0).applyEuler(t.rotation);
    t.position.set(-this.v.x, mid - this.v.y, -this.v.z);
    if (v.mark) {
      const flying = !car.grounded && !car.dead;
      v.mark.visible = flying;
      if (flying) { const gz = sim.world.surface(x, y, z + 0.2); v.mark.position.y = gz - z + 0.04; const sc = 1 + Math.min(1.2, (z - gz) * 0.12); v.mark.scale.set(sc, 1, sc); }
    }
    const occupied = !car.dead && (car.driver >= 0 || car.npc);
    for (const p of v.people) p.visible = occupied;
    if (v.guns) v.guns.visible = car.mg > 0 && !car.dead;
    if (!onScreen) return v;

    // what it is doing, from how it moves: speed along its heading, how hard that is changing, and how tightly it turns
    const speed = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h), turn = angDiff(car.h, car.ph) * 60;
    if (v.at < 0) { v.speed = speed; v.at = time; }
    if (time - v.at > 1e-4) { v.accel = ease(v.accel, clamp((speed - v.speed) / (time - v.at), -40, 40), time - v.at, 0.12); v.speed = speed; v.at = time; }
    const moving = car.grounded && !car.dead;
    if (Math.abs(speed) > 0.4) v.steer = clamp((turn / speed) * 1.6, -1, 1); else v.steer = ease(v.steer, 0, dt, 0.3);
    const lat = moving ? speed * turn : 0;
    v.art.update(Math.min(dt, 0.05), {
      speed: car.dead ? 0 : speed, steer: moving ? -v.steer : 0, accel: moving ? v.accel : 0, lat: def.bike ? -clamp(lat, -11, 11) : -lat,
      brake: moving && v.accel < -2.5 && Math.abs(speed) > 0.5, night: false, siren: car.siren && !car.dead, engine: occupied,
      turret: -angDiff(car.turret, h), rotor: car.rotor,
      // (whichever door is being used: the driver's, or the one on the other side)
      door: car.doorSide > 0 && !car.dead ? car.door : 0, door2: car.doorSide < 0 && !car.dead ? car.door : 0, work: 0,
    });
    v.g.updateMatrixWorld(true);
    this.draw(v.art.group, v.burnt ? BURNT : undefined);
    if (v.guns && v.guns.visible) this.pools.add(v.guns, false);
    return v;
  }

  private draw(o: THREE.Object3D, tint?: THREE.Color) {
    if (!o.visible || o.userData.person) return;
    if ((o as THREE.Mesh).isMesh) this.pools.add(o as THREE.Mesh, true, tint);
    for (const c of o.children) this.draw(c, tint);
  }

  /** A knock near here: the nearest car drops on its springs and comes back. */
  bump(x: number, y: number, z: number, hard: number) {
    let best: CarView | undefined, bd = 2.2;
    for (const v of this.views.values()) { const p = v.g.position, d = Math.hypot(p.x - x, p.z - y) + Math.abs(p.y - z); if (d < bd) { bd = d; best = v; } }
    if (best && best.art instanceof CarArt && best.stage < 3) best.art.bump(hard);
  }

  end(dt: number) {
    for (const [id, v] of this.views) if (!this.seen.has(id)) { this.drop(v); this.views.delete(id); }
    this.pools.end(dt);
  }

  clear() {
    for (const v of this.views.values()) this.drop(v);
    this.views.clear(); this.pools.clear();
  }
}
