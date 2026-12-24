// Effects at the new level (docs/archive/ART_DIRECTION.md section 10). Four kinds of particle, each
// drawn all together in one go: puffs (small faceted lumps that swell and shrink away: smoke,
// dust, fire, spray), streaks (thin bright lines along their own flight: tracers, sparks),
// flashes (a star for a frame or two) and chunks (tiny boxes that tumble, bounce once and lie
// still). With them go patches of light on the ground, rings that race outwards, skid strips
// and scorch marks. Soft see-through smoke is here too, only so the two can be compared.
import * as THREE from 'three';
import { clamp, lerp } from './shapes';
import { PAL } from './palette';

const R = Math.random, rr = (a: number, b: number) => a + R() * (b - a);

interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; grow: number; ramp: number[]; drag: number; grav: number; a: number; b: number; hot: boolean }
interface Streak { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; len: number; wid: number; color: number; grav: number; drag: number; fade: number; done?: () => void; /** drawn at its full length from the start, about its own middle: a line that stands, not one in flight */ whole?: boolean }
interface Flash { x: number; y: number; z: number; size: number; age: number; life: number; color: number; roll: number }
interface Chunk { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; sp: number; sx: number; sy: number; sz: number; color: number; age: number; life: number; gy: number; hit: number }
interface Glow { x: number; y: number; z: number; r: number; age: number; life: number; color: number; k: number }
interface Ring { x: number; y: number; z: number; r0: number; r1: number; age: number; life: number; color: number }
interface Strip { x: number; y: number; z: number; ang: number; len: number; wid: number; life: number }

function softTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function starGeo(): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let k = 0; k < 8; k++) {
    const a0 = (k * Math.PI) / 4, a1 = ((k + 1) * Math.PI) / 4, r0 = k % 2 ? 0.24 : 1, r1 = k % 2 ? 1 : 0.24;
    pos.push(0, 0, 0, Math.cos(a0) * r0, Math.sin(a0) * r0, 0, Math.cos(a1) * r1, Math.sin(a1) * r1, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** A round patch for light on the ground: bright in the middle, falling away quickly, nothing at the edge. */
function glowGeo(): THREE.BufferGeometry {
  const N = 20, pos: number[] = [], col: number[] = [], rings: [number, number][] = [[0.3, 0.55], [0.62, 0.16], [1, 0]];
  const pt = (r: number, a: number, k: number) => { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); col.push(k, k, k); };
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * 6.2832, a1 = ((i + 1) / N) * 6.2832;
    pt(0, 0, 1); pt(rings[0][0], a1, rings[0][1]); pt(rings[0][0], a0, rings[0][1]);
    for (let k = 0; k < 2; k++) { const [r0, k0] = rings[k], [r1, k1] = rings[k + 1]; pt(r0, a0, k0); pt(r0, a1, k0); pt(r1, a1, k1); pt(r0, a0, k0); pt(r1, a1, k1); pt(r1, a0, k1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** A mark on the ground: an uneven blot, solid in the middle and fading to nothing at its ragged edge. */
function blotGeo(color: number): THREE.BufferGeometry {
  const N = 16, c = new THREE.Color(color), pos: number[] = [], col: number[] = [], rad: number[] = [];
  for (let i = 0; i < N; i++) rad.push(0.72 + Math.random() * 0.4);
  for (let i = 0; i < N; i++) rad[i] = (rad[i] + rad[(i + 1) % N] + rad[(i + N - 1) % N]) / 3 + (Math.random() - 0.5) * 0.12;
  const pt = (r: number, a: number, al: number) => { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); col.push(c.r, c.g, c.b, al); };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a0 = (i / N) * 6.2832, a1 = ((i + 1) / N) * 6.2832, r0 = rad[i], r1 = rad[j];
    pt(0, 0, 1); pt(r1 * 0.5, a1, 0.9); pt(r0 * 0.5, a0, 0.9);
    pt(r0 * 0.5, a0, 0.9); pt(r1 * 0.5, a1, 0.9); pt(r1, a1, 0); pt(r0 * 0.5, a0, 0.9); pt(r1, a1, 0); pt(r0, a0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

export class FX {
  /** How hard the view should be shaken; the lab's camera reads it and lets it die away. */
  shake = 0;
  /** How strongly light shows on the ground: less by day, when the sun drowns it. */
  lightK = 1;
  /**
   * The height of the ground where the next effect happens: what is thrown comes to rest on it,
   * and a gun's light falls on it. The lab's ground is at 0; the game, whose streets are at any
   * height, sets this before each effect.
   */
  ground = 0;
  /** Smoke as soft see-through sprites instead of faceted puffs (for comparing the two). */
  softSmoke = false;
  private puffs: Puff[] = []; private softs: Puff[] = []; private streaks: Streak[] = []; private flashes: Flash[] = []; private chunks: Chunk[] = [];
  private held: Glow[] = []; private time = 0;
  private glows: Glow[] = []; private rings: Ring[] = []; private strips: Strip[] = []; private decals: { mesh: THREE.Mesh; life: number }[] = [];
  private timers: { t: number; fn: () => void }[] = [];
  private mPuff: THREE.InstancedMesh; private mHot: THREE.InstancedMesh; private mSoft: THREE.InstancedMesh; private mStreak: THREE.InstancedMesh; private mFlash: THREE.InstancedMesh;
  private mChunk: THREE.InstancedMesh; private mGlow: THREE.InstancedMesh; private mRing: THREE.InstancedMesh; private mStrip: THREE.InstancedMesh;
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  private c = new THREE.Color(); private c2 = new THREE.Color(); private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3();
  private disc = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);

  constructor(private scene: THREE.Scene) {
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, cap: number, order = 0) => {
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.frustumCulled = false; m.count = 0; m.renderOrder = order;
      m.setColorAt(0, this.c.setHex(0xffffff));
      scene.add(m);
      return m;
    };
    const ico = new THREE.IcosahedronGeometry(0.5, 0);
    this.mPuff = inst(ico, new THREE.MeshLambertMaterial({ flatShading: true, transparent: true, opacity: 0.8 }), 400, 5);
    this.mHot = inst(ico, new THREE.MeshBasicMaterial(), 300);
    this.mSoft = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTexture(), transparent: true, depthWrite: false }), 300, 9);
    const add = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true };
    this.mStreak = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...add, side: THREE.DoubleSide }), 600, 11);
    this.mFlash = inst(starGeo(), new THREE.MeshBasicMaterial({ ...add, side: THREE.DoubleSide }), 60, 12);
    this.mChunk = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 200);
    this.mChunk.castShadow = true;
    this.mGlow = inst(glowGeo(), new THREE.MeshBasicMaterial({ ...add, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 90, 8);
    this.mRing = inst(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 40, 8);
    this.mStrip = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 300, 7);
  }

  get alive() { return { puffs: this.puffs.length, soft: this.softs.length, streaks: this.streaks.length + this.flashes.length, chunks: this.chunks.length }; }
  clear() { this.puffs = []; this.softs = []; this.streaks = []; this.flashes = []; this.chunks = []; this.glows = []; this.held = []; this.rings = []; this.strips = []; this.timers = []; for (const d of this.decals) this.dropDecal(d.mesh); this.decals = []; }
  /** Take a mark off the ground and give back what it held on the graphics card (each has a shape and a material of its own). */
  private dropDecal(m: THREE.Mesh) { this.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  later(t: number, fn: () => void) { this.timers.push({ t, fn }); }

  // ------------------------------------------------------------------ the kinds
  puff(x: number, y: number, z: number, o: { vx?: number; vy?: number; vz?: number; life?: number; size?: number; grow?: number; ramp?: number[]; drag?: number; grav?: number; hot?: boolean; soft?: boolean }) {
    const list = o.soft ? this.softs : this.puffs, cap = o.soft ? 300 : o.hot ? 300 : 400;
    if (list.length >= (o.soft ? cap : 700)) list.shift();
    list.push({ x, y, z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, age: 0, life: o.life ?? 1, size: o.size ?? 0.3, grow: o.grow ?? 1, ramp: o.ramp ?? PAL.smoke, drag: o.drag ?? 1.5, grav: o.grav ?? 0, a: R() * 6.3, b: R() * 6.3, hot: !!o.hot });
  }
  streak(x: number, y: number, z: number, vx: number, vy: number, vz: number, o: { life?: number; len?: number; wid?: number; color?: number; grav?: number; drag?: number; fade?: number; done?: () => void; whole?: boolean }) {
    if (this.streaks.length >= 600) this.streaks.shift();
    this.streaks.push({ x, y, z, vx, vy, vz, age: 0, life: o.life ?? 0.3, len: o.len ?? 0.3, wid: o.wid ?? 0.03, color: o.color ?? PAL.muzzle, grav: o.grav ?? 0, drag: o.drag ?? 0, fade: o.fade ?? 1, done: o.done, whole: o.whole });
  }
  flash(x: number, y: number, z: number, size: number, life = 0.04, color: number = PAL.muzzle) { if (this.flashes.length < 60) this.flashes.push({ x, y, z, size, age: 0, life, color, roll: R() * 6.3 }); }
  chunk(x: number, y: number, z: number, vx: number, vy: number, vz: number, o: { size?: [number, number, number]; color?: number; life?: number; gy?: number }) {
    if (this.chunks.length >= 200) this.chunks.shift();
    const s = o.size ?? [0.06, 0.06, 0.06];
    this.chunks.push({ x, y, z, vx, vy, vz, rx: R() * 6, ry: R() * 6, rz: R() * 6, sp: rr(6, 16), sx: s[0], sy: s[1], sz: s[2], color: o.color ?? 0x333333, age: 0, life: o.life ?? 3, gy: o.gy ?? this.ground, hit: 0 });
  }
  /** A patch of light on the ground. */
  glow(x: number, y: number, z: number, r: number, life: number, color: number, k = 0.6) { if (this.glows.length < 60) this.glows.push({ x, y, z, r, age: 0, life, color, k: k * this.lightK }); }
  ring(x: number, y: number, z: number, r0: number, r1: number, life: number, color = 0xcfd8dc) { if (this.rings.length < 40) this.rings.push({ x, y, z, r0, r1, age: 0, life, color }); }
  /** One piece of a skid mark: a dark strip on the road. */
  strip(x: number, y: number, z: number, ang: number, len: number, wid = 0.1) { if (this.strips.length >= 300) this.strips.shift(); this.strips.push({ x, y, z, ang, len, wid, life: 9 }); }
  /** A steady light on the ground for this frame only: call it every frame for as long as the light lasts. */
  light(x: number, y: number, z: number, r: number, color: number, k: number) { if (this.held.length < 30) this.held.push({ x, y, z, r, age: 0, life: 1, color, k: k * this.lightK }); }
  /** A mark left on the ground: a scorch, a stain, a wet patch. An uneven blot with a soft edge, never a neat disc. */
  scorch(x: number, y: number, z: number, r: number, color = 0x1a1816, life = 25, strength = 0.62) {
    const m = new THREE.Mesh(blotGeo(color), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.scale.set(r, 1, r); m.position.set(x, y + 0.026, z); m.rotation.y = Math.random() * 6.3; m.renderOrder = 6; m.userData.k = strength;
    this.scene.add(m); this.decals.push({ mesh: m, life });
    if (this.decals.length > 40) this.dropDecal(this.decals.shift()!.mesh);
  }

  // ------------------------------------------------------------------ what happens in the game
  /** The flash at a gun's mouth, and its light on the ground. `dir` is the way it points (an angle in the ground plane). */
  muzzle(x: number, y: number, z: number, dir: number, kind: 'pistol' | 'smg' | 'shotgun' | 'rocket') {
    const size = kind === 'shotgun' ? 0.24 : kind === 'rocket' ? 0.32 : kind === 'smg' ? 0.13 : 0.16;
    this.flash(x + Math.cos(dir) * 0.06, y, z + Math.sin(dir) * 0.06, size, 0.045, kind === 'shotgun' ? 0xffc86a : PAL.muzzle);
    this.glow(x + Math.cos(dir) * 0.5, this.ground, z + Math.sin(dir) * 0.5, 0.9, 0.06, 0xffd890, 0.45);
    if (kind === 'rocket') for (let i = 0; i < 5; i++) this.puff(x - Math.cos(dir) * 0.5, y, z - Math.sin(dir) * 0.5, { vx: -Math.cos(dir) * rr(1, 3) + rr(-0.5, 0.5), vy: rr(0, 0.6), vz: -Math.sin(dir) * rr(1, 3) + rr(-0.5, 0.5), life: 0.6, size: 0.22, ramp: PAL.smokePale });
  }
  /** A bullet on its way: a streak that fades along its tail. `done` runs where it lands. */
  tracer(x: number, y: number, z: number, tx: number, ty: number, tz: number, thin: boolean, done?: () => void, speed = 24) {
    const dx = tx - x, dy = ty - y, dz = tz - z, d = Math.hypot(dx, dy, dz) || 1;
    this.streak(x, y, z, (dx / d) * speed, (dy / d) * speed, (dz / d) * speed, { life: d / speed, len: thin ? 0.35 : 0.5, wid: thin ? 0.025 : 0.04, color: 0xffe9a8, fade: 0, done });
  }
  /** A spent case thrown out to the right. */
  shell(x: number, y: number, z: number, dir: number, red = false) {
    const sx = -Math.sin(dir), sz = Math.cos(dir);
    this.chunk(x, y, z, sx * rr(1, 1.8) - Math.cos(dir) * 0.5, rr(1.5, 2.4), sz * rr(1, 1.8) - Math.sin(dir) * 0.5, { size: red ? [0.06, 0.035, 0.035] : [0.04, 0.022, 0.022], color: red ? 0xb02a22 : PAL.brass, life: 4 });
  }
  /** A shot into a wall or the ground: dust of the surface's colour and a few chips. (nx, nz) points out of the surface. */
  hitWall(x: number, y: number, z: number, nx: number, nz: number, color: number) {
    for (let i = 0; i < 2; i++) this.puff(x, y, z, { vx: nx * rr(0.6, 1.4) + rr(-0.3, 0.3), vy: rr(0.2, 0.8), vz: nz * rr(0.6, 1.4) + rr(-0.3, 0.3), life: 0.45, size: 0.13, grow: 1.4, ramp: [color, color] });
    for (let i = 0; i < 3; i++) this.chunk(x, y, z, nx * rr(1, 3) + rr(-1, 1), rr(0.5, 2.5), nz * rr(1, 3) + rr(-1, 1), { size: [0.04, 0.04, 0.04], color, life: 2 });
    this.flash(x, y, z, 0.07, 0.03, 0xfff0c0);
  }
  /** A shot into metal: sparks that bounce away. */
  hitCar(x: number, y: number, z: number, nx: number, nz: number) {
    this.sparks(x, y, z, 6, nx, nz);
    this.flash(x, y, z, 0.12, 0.04, 0xfff4d0);
  }
  sparks(x: number, y: number, z: number, n: number, nx = 0, nz = 0, speed = 4) {
    for (let i = 0; i < n; i++) this.streak(x, y, z, nx * rr(1, speed) + rr(-2, 2), rr(0.5, 3.5), nz * rr(1, speed) + rr(-2, 2), { life: rr(0.18, 0.4), len: 0.14, wid: 0.022, color: R() < 0.5 ? 0xffd27a : 0xfff1b8, grav: 10 });
  }
  /** A shot into a person: a short dark burst away from the shot. (dx, dz) is the way the shot was travelling. */
  hitPerson(x: number, y: number, z: number, dx: number, dz: number) {
    for (let i = 0; i < 4; i++) this.chunk(x, y, z, dx * rr(1, 2.6) + rr(-0.8, 0.8), rr(0.6, 2), dz * rr(1, 2.6) + rr(-0.8, 0.8), { size: [0.035, 0.035, 0.035], color: PAL.blood, life: 1.6 });
  }
  /** An explosion of radius r, in its eight layers. `mark` false leaves no scorch (one that went off in the air). */
  explosion(x: number, y: number, z: number, r: number, mark = true) {
    this.flash(x, y + 0.4, z, 0.9 * r, 0.06, 0xffffff);
    this.glow(x, y, z, r * 3.2, 0.22, 0xffb060, 0.9);
    const nf = Math.round(5 + 3 * r);
    for (let i = 0; i < nf; i++) { const a = R() * 6.283, s = rr(0.6, 2.6) * r; this.puff(x, y + 0.25, z, { vx: Math.cos(a) * s, vy: rr(0.4, 2.2) * r, vz: Math.sin(a) * s, life: rr(0.32, 0.5), size: rr(0.35, 0.55) * r, grow: 1.1, ramp: PAL.fire, drag: 3.5, hot: true }); }
    this.later(0.08, () => { for (let i = 0; i < Math.round(4 + 1.5 * r); i++) { const a = R() * 6.283, s = rr(0.2, 0.9) * r; this.puff(x + Math.cos(a) * 0.2 * r, y + 0.4, z + Math.sin(a) * 0.2 * r, { vx: Math.cos(a) * s, vy: rr(1, 2.4), vz: Math.sin(a) * s, life: rr(1.4, 2.1), size: rr(0.2, 0.3) * r, grow: 0.9, ramp: PAL.smoke, drag: 1.2, soft: this.softSmoke }); } });
    this.ring(x, y + 0.03, z, 0.2 * r, 1.6 * r, 0.26, 0xfff0d8);
    for (let i = 0; i < 10; i++) { const a = R() * 6.283, s = rr(1.5, 4.5); this.chunk(x, y + 0.2, z, Math.cos(a) * s, rr(3.5, 7.5), Math.sin(a) * s, { size: [rr(0.05, 0.11), rr(0.04, 0.08), rr(0.05, 0.11)], color: R() < 0.5 ? 0x1c1c1c : 0x3a2f2a, life: 3.5 }); }
    for (let i = 0; i < 10; i++) { const a = R() * 6.283, s = rr(2, 6); this.streak(x, y + 0.3, z, Math.cos(a) * s, rr(3, 7), Math.sin(a) * s, { life: rr(0.5, 1), len: 0.2, wid: 0.03, color: 0xffb24a, grav: 9, drag: 0.6 }); }
    if (mark) this.scorch(x, y, z, 0.6 * r);
    this.shake = Math.max(this.shake, 0.3 * r);
  }
  /** Fire burning at a spot: call every frame. */
  fire(x: number, y: number, z: number, r: number, dt: number) {
    if (R() < 34 * dt) { const a = R() * 6.283, d = R() * r; this.puff(x + Math.cos(a) * d, y + 0.1, z + Math.sin(a) * d, { vx: rr(-0.2, 0.2), vy: rr(1.4, 2.4), vz: rr(-0.2, 0.2), life: rr(0.3, 0.5), size: rr(0.22, 0.36), grow: -0.5, ramp: [0xfff1b8, 0xffc247, 0xff8a1f, 0xff5a1a, 0x8a2a12], hot: true }); }
    if (R() < 5 * dt) this.puff(x + rr(-r, r) * 0.5, y + 0.7, z + rr(-r, r) * 0.5, { vx: rr(-0.2, 0.2), vy: rr(1.2, 1.8), vz: rr(-0.2, 0.2), life: rr(1.2, 1.8), size: 0.3, grow: 1.4, ramp: PAL.smoke, soft: this.softSmoke });
    if (R() < 2.5 * dt) this.streak(x + rr(-r, r) * 0.6, y + 0.3, z + rr(-r, r) * 0.6, rr(-0.6, 0.6), rr(1.5, 3), rr(-0.6, 0.6), { life: 0.7, len: 0.07, wid: 0.03, color: 0xffb24a, drag: 1 });
    // its light on the ground: steady, wide and faint, breathing a little, never a hard-edged disc
    this.light(x, y, z, r * 4.2, 0xff9440, 0.34 + 0.05 * Math.sin(this.time * 11 + x) + 0.03 * Math.sin(this.time * 23.7 + z));
  }
  /** Smoke rising from a spot: call every frame. */
  smoke(x: number, y: number, z: number, dt: number, o: { dark?: boolean; rate?: number; size?: number; soft?: boolean; vx?: number; vz?: number } = {}) {
    if (R() < (o.rate ?? 6) * dt) this.puff(x + rr(-0.08, 0.08), y, z + rr(-0.08, 0.08), { vx: (o.vx ?? 0) + rr(-0.15, 0.15), vy: rr(1, 1.5), vz: (o.vz ?? 0) + rr(-0.15, 0.15), life: rr(1.1, 1.7), size: o.size ?? 0.26, grow: 1.5, ramp: o.dark ? PAL.smoke : [0x9a9a9a, 0x6e6e6e], soft: o.soft ?? this.softSmoke });
  }
  tyreSmoke(x: number, y: number, z: number) { this.puff(x, y + 0.08, z, { vx: rr(-0.3, 0.3), vy: rr(0.3, 0.7), vz: rr(-0.3, 0.3), life: rr(0.5, 0.8), size: 0.2, grow: 1.6, ramp: PAL.smokePale, soft: this.softSmoke }); }
  /** Something falling into water. */
  splash(x: number, y: number, z: number, size = 1) {
    for (let i = 0; i < 6; i++) { const a = R() * 6.283, sp = rr(0.4, 1.1) * size; this.puff(x, y, z, { vx: Math.cos(a) * sp, vy: rr(1.6, 2.8) * size, vz: Math.sin(a) * sp, life: rr(0.35, 0.55), size: rr(0.06, 0.11) * size, grow: 0.2, ramp: [0xeaf6fb, 0xbfe0ee], grav: 9, drag: 0.5 }); }
    for (let i = 0; i < 6; i++) { const a = R() * 6.283, sp = rr(0.8, 1.8) * size; this.streak(x, y + 0.05, z, Math.cos(a) * sp, rr(1.8, 3.2) * size, Math.sin(a) * sp, { life: rr(0.3, 0.5), len: 0.1, wid: 0.02, color: 0x8fc4dc, grav: 9 }); }
    this.ripple(x, y, z, 0.9 * size); this.later(0.2, () => this.ripple(x, y, z, 0.6 * size));
  }
  ripple(x: number, y: number, z: number, r = 0.6) { this.ring(x, y + 0.01, z, 0.1, r, 0.8, 0x3f7fa3); }
  /** A burst hydrant: call every frame. */
  jet(x: number, y: number, z: number, dt: number) {
    if (R() < 60 * dt) this.puff(x + rr(-0.03, 0.03), y, z + rr(-0.03, 0.03), { vx: rr(-0.5, 0.5), vy: rr(5.4, 6.6), vz: rr(-0.5, 0.5), life: rr(1, 1.3), size: rr(0.1, 0.17), grow: 0.8, ramp: [0xf2fbff, 0xbfe3f5], grav: 9.5, drag: 0.2 });
  }

  // ------------------------------------------------------------------ the rest (docs/archive/ART_REMAINING.md section 9)
  /** A flamer's stream: call every frame while it fires. Orange puffs out to about 3 blocks, turning to dark smoke, lighting the ground. */
  flameJet(x: number, y: number, z: number, dir: number, dt: number) {
    const c = Math.cos(dir), sn = Math.sin(dir);
    for (let i = 0, n = R() < 50 * dt ? 2 : 1; i < n; i++) this.puff(x + c * 0.2, y, z + sn * 0.2, { vx: c * rr(6, 7.5) + rr(-0.6, 0.6), vy: rr(-0.1, 0.5), vz: sn * rr(6, 7.5) + rr(-0.6, 0.6), life: rr(0.36, 0.46), size: rr(0.12, 0.2), grow: 3.2, ramp: PAL.fire, drag: 1.2, hot: true });
    if (R() < 8 * dt) this.puff(x + c * 2.6, y + 0.3, z + sn * 2.6, { vx: c * 0.6, vy: rr(1, 1.6), vz: sn * 0.6, life: rr(0.9, 1.3), size: 0.26, grow: 1.4, ramp: PAL.smoke, soft: this.softSmoke });
    this.light(x + c * 1.5, this.ground, z + sn * 1.5, 3.2, 0xff9440, 0.5);
  }
  /** An electric arc from a gun to what it strikes: call every frame while it fires. A jagged pale line, different each frame, forking once. */
  arc(x: number, y: number, z: number, tx: number, ty: number, tz: number) {
    const seg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, wid: number) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1; this.streak((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, (dx / l) * 0.01, (dy / l) * 0.01, (dz / l) * 0.01, { life: 0.035, len: l + 0.02, wid, color: 0xbff3ff, fade: 0, whole: true }); };
    const n = 7; let px = x, py = y, pz = z;
    for (let i = 1; i <= n; i++) {
      const k = i / n, j = i === n ? 0 : 0.22, qx = x + (tx - x) * k + rr(-j, j), qy = y + (ty - y) * k + rr(-j, j), qz = z + (tz - z) * k + rr(-j, j);
      seg(px, py, pz, qx, qy, qz, 0.032);
      if (i === 4) seg(qx, qy, qz, qx + rr(-0.6, 0.6), qy + rr(-0.1, 0.5), qz + rr(-0.6, 0.6), 0.025);
      px = qx; py = qy; pz = qz;
    }
    if (R() < 0.5) this.sparks(tx, ty, tz, 1, 0, 0, 2.5);
    this.flash(tx, ty, tz, 0.22, 0.04, 0xbff3ff); this.light(tx, this.ground, tz, 1.8, 0x9fe8ff, 0.5);
  }
  /** Behind a rocket in flight: call every frame. */
  rocketTrail(x: number, y: number, z: number, dir: number, dt: number) {
    const c = Math.cos(dir), sn = Math.sin(dir);
    // a jet of fire out of its tail: small hot puffs thrown backwards, white at the nozzle and cooling to dark red as they shrink
    for (let i = 0; i < 2; i++) if (R() < 90 * dt) this.puff(x - c * rr(0.18, 0.26), y + rr(-0.02, 0.02), z - sn * rr(0.18, 0.26), { vx: -c * rr(2.2, 3.4) + rr(-0.25, 0.25), vy: rr(-0.15, 0.15), vz: -sn * rr(2.2, 3.4) + rr(-0.25, 0.25), life: rr(0.1, 0.18), size: rr(0.11, 0.16), grow: -0.5, ramp: [0xfff1b8, 0xffc247, 0xff8a1f, 0xff5a1a, 0x8a2a12], hot: true });
    if (R() < 45 * dt) this.puff(x - c * 0.25, y, z - sn * 0.25, { vx: -c * 0.8 + rr(-0.2, 0.2), vy: rr(0, 0.3), vz: -sn * 0.8 + rr(-0.2, 0.2), life: rr(0.5, 0.8), size: 0.13, grow: 1.6, ramp: PAL.smokePale, soft: this.softSmoke });
  }
  /** A pane breaking: pale pieces falling, a sparkle of streaks. */
  glass(x: number, y: number, z: number, nx = 0, nz = 0) {
    for (let i = 0; i < 12; i++) this.chunk(x + rr(-0.2, 0.2), y + rr(-0.2, 0.2), z + rr(-0.2, 0.2), nx * rr(0.5, 2.5) + rr(-1, 1), rr(0.5, 2.5), nz * rr(0.5, 2.5) + rr(-1, 1), { size: [rr(0.03, 0.08), 0.012, rr(0.03, 0.08)], color: R() < 0.5 ? 0xbfe6f2 : 0x8fb6c6, life: 2.5 });
    for (let i = 0; i < 8; i++) this.streak(x, y, z, nx * rr(1, 3) + rr(-1.5, 1.5), rr(0.5, 2.5), nz * rr(1, 3) + rr(-1.5, 1.5), { life: rr(0.2, 0.4), len: 0.06, wid: 0.02, color: 0xeaf6fb, grav: 9 });
  }
  /** Blood on the ground where somebody fell: an uneven dark red blot that fades. */
  bloodMark(x: number, y: number, z: number, r = 0.4) { this.scorch(x, y, z, r, PAL.blood, 30, 0.7); this.scorch(x + rr(-0.3, 0.3), y, z + rr(-0.3, 0.3), r * 0.45, PAL.blood, 30, 0.6); }
  /** Somebody on fire: call every frame at their middle. */
  burning(x: number, y: number, z: number, dt: number) {
    if (R() < 26 * dt) this.puff(x + rr(-0.12, 0.12), y + rr(0.1, 0.6), z + rr(-0.12, 0.12), { vx: rr(-0.2, 0.2), vy: rr(1.2, 2), vz: rr(-0.2, 0.2), life: rr(0.25, 0.4), size: rr(0.14, 0.24), grow: -0.4, ramp: [0xfff1b8, 0xffc247, 0xff8a1f, 0xff5a1a, 0x8a2a12], hot: true });
    if (R() < 4 * dt) this.puff(x, y + 0.9, z, { vy: rr(1, 1.4), life: rr(0.8, 1.2), size: 0.2, grow: 1.2, ramp: PAL.smoke, soft: this.softSmoke });
    this.light(x, this.ground, z, 1.8, 0xff9440, 0.35);
  }
  /** Points of light rising from a spot: pink for double damage (every frame), green for a revive, the family colour for a pickup taken. */
  sparkle(x: number, y: number, z: number, color: number, n = 1, spread = 0.25) { for (let i = 0; i < n; i++) this.streak(x + rr(-spread, spread), y + rr(0, 0.5), z + rr(-spread, spread), 0, rr(0.8, 1.6), 0, { life: rr(0.3, 0.55), len: 0.07, wid: 0.035, color }); }
  /** Dust behind a wheel on dirt, sand or gravel. */
  dust(x: number, y: number, z: number, color = 0xbfa97a) { this.puff(x, y + 0.06, z, { vx: rr(-0.3, 0.3), vy: rr(0.3, 0.8), vz: rr(-0.3, 0.3), life: rr(0.6, 1), size: 0.22, grow: 1.8, ramp: [color, color], soft: this.softSmoke }); }
  /** A faint puff at a tailpipe. */
  exhaust(x: number, y: number, z: number, dir: number) { this.puff(x, y, z, { vx: -Math.cos(dir) * 0.6, vy: 0.2, vz: -Math.sin(dir) * 0.6, life: rr(0.4, 0.6), size: 0.07, grow: 2.2, ramp: [0xa8a8a8, 0x8a8a8a], soft: this.softSmoke }); }
  /** One step of a skid: a dark strip under each rear tyre and a puff of pale smoke. `w` is the distance between the tyres. */
  skid(x: number, y: number, z: number, dir: number, w: number, step = 0.3) {
    const ox = -Math.sin(dir) * w / 2, oz = Math.cos(dir) * w / 2;
    this.strip(x + ox, y, z + oz, dir, step); this.strip(x - ox, y, z - oz, dir, step);
    if (R() < 0.6) this.tyreSmoke(x + (R() < 0.5 ? ox : -ox), y, z + (R() < 0.5 ? oz : -oz));
  }
  /** Foam spreading behind a boat: call as it moves. */
  wake(x: number, y: number, z: number, dir: number, speed: number) {
    for (const s of [-1, 1]) { const a = dir + Math.PI + s * 0.5; this.puff(x, y + 0.02, z, { vx: Math.cos(a) * speed * 0.35, vy: 0.05, vz: Math.sin(a) * speed * 0.35, life: rr(0.7, 1.1), size: 0.12, grow: 1.4, ramp: [0xeaf6fb, 0x9fcfe2], drag: 1 }); }
  }
  /** Bubbles where something has sunk: call every frame for a few seconds. */
  bubbles(x: number, y: number, z: number, dt: number) { if (R() < 9 * dt) this.ring(x + rr(-0.5, 0.5), y + 0.01, z + rr(-0.5, 0.5), 0.02, rr(0.08, 0.18), 0.5, 0xbfe3f5); }
  /** A car striking something hard: sparks and a puff at the point, and glass if it was hard enough. */
  crash(x: number, y: number, z: number, nx: number, nz: number, hard = false) {
    this.sparks(x, y, z, hard ? 10 : 5, nx, nz, 4);
    for (let i = 0; i < 3; i++) this.puff(x, y, z, { vx: nx * rr(0.3, 1) + rr(-0.4, 0.4), vy: rr(0.4, 1), vz: nz * rr(0.3, 1) + rr(-0.4, 0.4), life: rr(0.4, 0.7), size: 0.16, grow: 1.5, ramp: PAL.smokePale, soft: this.softSmoke });
    if (hard) { this.glass(x, y + 0.2, z, nx, nz); for (let i = 0; i < 3; i++) this.chunk(x, y, z, nx * rr(1, 3) + rr(-1, 1), rr(2, 4), nz * rr(1, 3) + rr(-1, 1), { size: [0.12, 0.03, 0.08], color: 0x2b2f33, life: 3 }); this.shake = Math.max(this.shake, 0.2); }
  }
  /** The pieces that fly when a prop is broken, thrown along (dx, dz). */
  propBreak(kind: 'lamp' | 'sign' | 'bin' | 'bench' | 'hydrant' | 'crate' | 'fuel', x: number, y: number, z: number, dx: number, dz: number) {
    const fling = (n: number, size: [number, number, number], colors: number[], up = 3) => { for (let i = 0; i < n; i++) this.chunk(x + rr(-0.15, 0.15), y + rr(0.1, 0.5), z + rr(-0.15, 0.15), dx * rr(1, 3.5) + rr(-1.2, 1.2), rr(1.5, up + 1.5), dz * rr(1, 3.5) + rr(-1.2, 1.2), { size, color: colors[i % colors.length], life: 4 }); };
    switch (kind) {
      case 'lamp': this.sparks(x, y + 2.1, z, 12, 0, 0, 3); this.flash(x, y + 2.1, z, 0.4, 0.06, 0xfff2c0); fling(3, [0.08, 0.03, 0.08], [0x3a3f45, 0xbfe6f2]); break;
      case 'sign': fling(2, [0.06, 0.02, 0.06], [0x8d99a6]); this.sparks(x, y + 0.1, z, 3, dx, dz, 2); break;
      case 'bin': fling(8, [0.09, 0.02, 0.07], [0xf5f1e6, 0xd9a514, 0x9fd3e6, 0xc0392b]); fling(1, [0.3, 0.03, 0.3], [0x1d3a26], 2); break;
      case 'bench': fling(6, [0.4, 0.03, 0.1], [0x7a5a36, 0x6a4c2c]); fling(2, [0.05, 0.2, 0.05], [0x2b2f33]); break;
      case 'hydrant': fling(2, [0.12, 0.12, 0.12], [0xc0392b]); this.splash(x, y + 0.1, z, 1.4); break;
      case 'crate': fling(9, [0.4, 0.03, 0.1], [0x9b7a4c, 0x7a5a36]); this.dust(x, y + 0.2, z, 0xbfa682); break;
      case 'fuel': this.explosion(x, y, z, 1.6); fling(3, [0.25, 0.02, 0.18], [PAL.burnt, 0xd4421e], 5); break;
    }
  }
  /** The smoke of a damaged car at each stage: 1 white wisps, 2 grey, 3 black with flame. Call every frame at the bonnet. */
  damage(stage: number, x: number, y: number, z: number, dt: number) {
    if (stage === 1) { if (R() < 4 * dt) this.puff(x, y, z, { vy: rr(0.8, 1.2), vx: rr(-0.1, 0.1), vz: rr(-0.1, 0.1), life: rr(0.7, 1), size: 0.13, grow: 1.4, ramp: PAL.smokePale, soft: this.softSmoke }); }
    else if (stage === 2) this.smoke(x, y, z, dt, { rate: 8, size: 0.2 });
    else if (stage >= 3) { this.smoke(x, y, z, dt, { dark: true, rate: 10, size: 0.3 }); this.fire(x, y, z, 0.3, dt); }
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, cam: THREE.Camera) {
    this.shake = Math.max(0, this.shake - dt * 1.6); this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    const face = cam.quaternion, { m4, q, e, p, s, c, c2 } = this;
    // puffs: lit ones, and hot ones that glow
    let nP = 0, nH = 0;
    const stepPuff = (u: Puff) => {
      u.age += dt; if (u.age >= u.life) return false;
      u.vy -= u.grav * dt; const k = Math.max(0, 1 - u.drag * dt);
      u.vx *= k; u.vz *= k; if (!u.grav) u.vy *= Math.max(0, 1 - u.drag * 0.4 * dt);
      u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt;
      return true;
    };
    const tint = (u: Puff, a: number) => { const f = a * (u.ramp.length - 1), i = Math.min(u.ramp.length - 2, Math.floor(f)); return u.ramp.length < 2 ? c.setHex(u.ramp[0]) : c.setHex(u.ramp[i]).lerp(c2.setHex(u.ramp[i + 1]), f - i); };
    this.puffs = this.puffs.filter(u => {
      if (!stepPuff(u)) return false;
      const a = u.age / u.life, sc = Math.max(0.001, u.size * (1 + u.grow * a) * Math.min(1, a * 9 + 0.35) * Math.min(1, (1 - a) * 2.6));
      const mesh = u.hot ? this.mHot : this.mPuff, n = u.hot ? nH : nP;
      if (n >= (u.hot ? 300 : 400)) return true;
      m4.compose(p.set(u.x, u.y, u.z), q.setFromEuler(e.set(u.a + u.age * 0.6, u.b, 0)), s.set(sc, sc, sc));
      mesh.setMatrixAt(n, m4); mesh.setColorAt(n, tint(u, a));
      if (u.hot) nH++; else nP++;
      return true;
    });
    let nS = 0;
    this.softs = this.softs.filter(u => {
      if (!stepPuff(u)) return false;
      const a = u.age / u.life, sc = u.size * 2.1 * (1 + u.grow * a) * Math.min(1, a * 6 + 0.3) * Math.min(1, (1 - a) * 2);
      m4.compose(p.set(u.x, u.y, u.z), face, s.set(sc, sc, 1));
      this.mSoft.setMatrixAt(nS, m4); this.mSoft.setColorAt(nS, tint(u, a)); nS++;
      return true;
    });
    // streaks: a thin bright quad laid along its own flight, turned to face the camera
    let nK = 0;
    this.streaks = this.streaks.filter(k => {
      k.age += dt;
      if (k.age >= k.life) { k.done?.(); return false; }
      k.vy -= k.grav * dt; if (k.drag) { const f = Math.max(0, 1 - k.drag * dt); k.vx *= f; k.vy *= f; k.vz *= f; }
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
      const dir = this.v1.set(k.vx, k.vy, k.vz), sp = dir.length() || 1; dir.divideScalar(sp);
      const len = k.whole ? k.len : Math.min(k.len, sp * k.age + 0.02), back = k.whole ? 0 : len / 2;
      const toCam = this.v2.copy(cam.position).sub(p.set(k.x, k.y, k.z)).normalize();
      const side = this.v3.crossVectors(dir, toCam); if (side.lengthSq() < 1e-6) side.set(0, 1, 0); side.normalize();
      const nrm = toCam.crossVectors(dir, side);
      m4.makeBasis(dir, side, nrm).scale(s.set(len, k.wid, 1)).setPosition(k.x - dir.x * back, k.y - dir.y * back, k.z - dir.z * back);
      this.mStreak.setMatrixAt(nK, m4); this.mStreak.setColorAt(nK, c.setHex(k.color).multiplyScalar(1 - k.fade * (k.age / k.life))); nK++;
      return true;
    });
    let nF = 0;
    this.flashes = this.flashes.filter(f => {
      f.age += dt; if (f.age >= f.life) return false;
      q.copy(face).multiply(this.q2.setFromAxisAngle(Z, f.roll));
      const sc = f.size * (0.8 + 0.4 * (f.age / f.life));
      m4.compose(p.set(f.x, f.y, f.z), q, s.set(sc, sc, sc));
      this.mFlash.setMatrixAt(nF, m4); this.mFlash.setColorAt(nF, c.setHex(f.color)); nF++;
      return true;
    });
    // chunks: fall, bounce once, lie still, shrink away
    let nC = 0;
    this.chunks = this.chunks.filter(k => {
      k.age += dt; if (k.age >= k.life) return false;
      if (k.hit < 2) {
        k.vy -= 14 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
        k.rx += k.sp * dt; k.rz += k.sp * 0.7 * dt;
        const floor = k.gy + k.sy / 2;
        if (k.y < floor && k.vy < 0) { k.y = floor; if (k.hit === 0 && k.vy < -1.5) { k.vy *= -0.35; k.vx *= 0.5; k.vz *= 0.5; k.sp *= 0.5; k.hit = 1; } else { k.hit = 2; k.rx = 0; k.rz = 0; } }
      }
      const f = Math.min(1, (k.life - k.age) * 2.5);
      m4.compose(p.set(k.x, k.y, k.z), q.setFromEuler(e.set(k.rx, k.ry, k.rz)), s.set(k.sx * f, k.sy * f, k.sz * f));
      this.mChunk.setMatrixAt(nC, m4); this.mChunk.setColorAt(nC, c.setHex(k.color)); nC++;
      return true;
    });
    let nG = 0;
    this.glows = this.glows.filter(g => {
      g.age += dt; if (g.age >= g.life) return false;
      m4.compose(p.set(g.x, g.y + 0.02, g.z), q.identity(), s.set(g.r, 1, g.r));
      this.mGlow.setMatrixAt(nG, m4); this.mGlow.setColorAt(nG, c.setHex(g.color).multiplyScalar(g.k * (1 - g.age / g.life))); nG++;
      return true;
    });
    for (const g of this.held) { if (nG >= 90) break; m4.compose(p.set(g.x, g.y + 0.02, g.z), q.identity(), s.set(g.r, 1, g.r)); this.mGlow.setMatrixAt(nG, m4); this.mGlow.setColorAt(nG, c.setHex(g.color).multiplyScalar(g.k)); nG++; }
    this.held.length = 0;
    let nR = 0;
    this.rings = this.rings.filter(g => {
      g.age += dt; if (g.age >= g.life) return false;
      const a = g.age / g.life, r = lerp(g.r0, g.r1, 1 - (1 - a) * (1 - a));
      m4.compose(p.set(g.x, g.y, g.z), q.identity(), s.set(r, 1, r));
      this.mRing.setMatrixAt(nR, m4); this.mRing.setColorAt(nR, c.setHex(g.color).multiplyScalar(0.4 * (1 - a))); nR++;
      return true;
    });
    let nT = 0;
    this.strips = this.strips.filter(t => {
      t.life -= dt; if (t.life <= 0) return false;
      const f = clamp(t.life / 2, 0, 1);
      m4.compose(p.set(t.x, t.y + 0.023, t.z), q.setFromAxisAngle(Y, -t.ang), s.set(t.len, 1, t.wid * f));
      this.mStrip.setMatrixAt(nT++, m4);
      return true;
    });
    for (const d of this.decals) { d.life -= dt; if (d.life < 4) (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, d.life / 4) * (d.mesh.userData.k as number); }
    while (this.decals.length && this.decals[0].life <= 0) this.dropDecal(this.decals.shift()!.mesh);
    const done = (m: THREE.InstancedMesh, n: number) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
    done(this.mPuff, nP); done(this.mHot, nH); done(this.mSoft, nS); done(this.mStreak, nK); done(this.mFlash, nF); done(this.mChunk, nC); done(this.mGlow, nG); done(this.mRing, nR); done(this.mStrip, nT);
  }
  private q2 = new THREE.Quaternion();
}
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
