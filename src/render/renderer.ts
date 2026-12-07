// Three.js view of the simulation: low-poly placeholder models built from boxes,
// a chase camera that eases round behind the player and rises with speed, particles and effects.
import { World, Shape } from '../sim/world';
import * as THREE from 'three';
import type { Sim } from '../sim/sim';
import { CARS, CAR_COP, CAR_SWAT, CAR_TANK, Car, Char, Ev, Prop, PROPS, KIND_PLAYER, KIND_PED, KIND_COP, PT, WP_COUNT, Wp, PK_BULLET, PK_ROCKET, PK_FLAME, PK_GRENADE, PK_MOLOTOV, PK_SHELL, PK_WATER, PEOPLE } from '../sim/defs';
import type { CarDef } from '../sim/defs';
import { buildWorld, WorldMeshes } from './worldmesh';
import { zcheck, zcheckWorld } from './zcheck';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: number; grow: number; grav: number }

class Particles {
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

function iconTexture(label: string, bg: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#101418'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = bg; g.fillRect(5, 5, 54, 54);
  g.fillStyle = '#101418';
  g.font = 'bold 30px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const PK_ICON: Record<number, [string, string]> = {
  [Wp.Pistol]: ['P', '#cfd8dc'], [Wp.SMG]: ['SM', '#ffd54f'], [Wp.Shotgun]: ['SG', '#ffb74d'], [Wp.Rocket]: ['RL', '#ff7043'],
  [Wp.Flame]: ['FL', '#ff8a65'], [Wp.Molotov]: ['MO', '#ffab40'], [Wp.Grenade]: ['GR', '#aed581'], [Wp.Electro]: ['EL', '#4fc3f7'],
  [PT.Health]: ['+', '#ef5350'], [PT.Armor]: ['AR', '#90a4ae'], [PT.Invuln]: ['IV', '#fff176'], [PT.Invis]: ['?', '#b39ddb'],
  [PT.Double]: ['x2', '#f06292'], [PT.CarMG]: ['CG', '#80cbc4'], [PT.CarMines]: ['MI', '#a1887f'], [PT.CarOil]: ['OIL', '#78909c'],
};

/** Smallest signed difference a - b between two angles. */
const angDiffR = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Where the roof overhead is sampled: the player's spot and a ring 1.3 blocks out. */
const COVER_PTS = [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [0.92, 0.92], [-0.92, 0.92], [0.92, -0.92], [-0.92, -0.92]];
/** Chase camera tilts to try, lowest first, when looking for a clear view of the player. */
const TILTS = [0.7, 0.5, 0.32, 0.14];

export class Renderer {
  three: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  world: WorldMeshes;
  private sun: THREE.DirectionalLight;
  private carMeshes = new Map<number, THREE.Group>();
  private charMeshes = new Map<number, THREE.Group>();
  private pickupMeshes = new Map<number, THREE.Mesh>();
  private projMeshes: THREE.Mesh[] = [];
  private box = new THREE.BoxGeometry(1, 1, 1);
  private mats = new Map<number, THREE.MeshLambertMaterial>();
  private glow = new Map<number, THREE.MeshBasicMaterial>();
  private icons = new Map<number, THREE.MeshBasicMaterial>();
  private fx: Particles;
  private smoke: Particles;
  private decals: { mesh: THREE.Mesh; life: number }[] = [];
  private discGeo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  private hazard: THREE.Mesh[] = [];
  private arcs: THREE.LineSegments;
  private arcPts: number[] = [];
  private arcLife = 0;
  private flash: THREE.PointLight;
  private flashT = 0;
  cam = { x: 64, y: 64, z: 3, h: 16, shake: 0, yaw: -Math.PI / 2 };
  private recentreT = 0;
  private coverK = 0;
  /** Bracket drawn round the human player's locked target. */
  private lockMark!: THREE.Group;
  /** Chase camera tilt in radians from straight down: it steepens towards top-down while a building hides the player. */
  private tilt = 0.7; private tiltWant = 0.7; private tiltClearT = 0; private hideT = 0;
  /** Player-adjustable multipliers for camera turn speed, distance and shake. */
  tune = { turn: 1, dist: 1, shake: 1 };
  private yawRate = 0;
  private lookX = 0;
  private lookY = 0;
  private ray = new THREE.Vector3();
  private xray = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthFunc: THREE.GreaterDepth, depthWrite: false });
  private xrays = new Map<number, THREE.MeshBasicMaterial>();
  private dummy = new THREE.Object3D();
  viewW = 20;

  constructor(canvas: HTMLCanvasElement, public sim: Sim) {
    this.three = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.three.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.three.shadowMap.enabled = true;
    this.three.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.background = new THREE.Color(0x1d6fa5);
    // a narrow field of view from higher up: walls lean over the streets less
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
    this.scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x5a5348, 1.15));
    this.sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 80;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
    this.cam.x = sim.world.w / 2; this.cam.y = sim.world.h / 2;
    this.world = buildWorld(sim.map);
    this.scene.add(this.world.group);
    this.fx = new Particles(this.scene, 900, true);
    this.smoke = new Particles(this.scene, 500, false);
    this.arcs = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9be7ff }));
    this.arcs.frustumCulled = false;
    this.scene.add(this.arcs);
    this.flash = new THREE.PointLight(0xffb060, 0, 14, 1.6);
    this.scene.add(this.flash);
    this.buildProps();
    this.resize();
  }

  // -------------------------------------------------------------- props
  private propMesh: THREE.InstancedMesh | null = null;
  private propM = new THREE.Matrix4();
  private propQ = new THREE.Quaternion();
  private propP = new THREE.Vector3();
  private propS = new THREE.Vector3();
  private propC = new THREE.Color();
  private static UP = new THREE.Vector3(0, 1, 0);
  /** All props share one instanced box mesh; each instance is sized and coloured by type. */
  private buildProps() {
    if (this.propMesh) { this.scene.remove(this.propMesh); this.propMesh.dispose(); this.propMesh = null; }
    const props = this.sim.props;
    if (!props.length) return;
    const m = new THREE.InstancedMesh(this.box, new THREE.MeshLambertMaterial(), props.length);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    this.propMesh = m;
    // a second box on each, the part that says what it is: the shrub in a planter, the head of a lamp, the plate of a sign
    if (this.propTop) { this.scene.remove(this.propTop); this.propTop.dispose(); }
    const t = new THREE.InstancedMesh(this.box, new THREE.MeshLambertMaterial(), props.length);
    t.castShadow = true; t.frustumCulled = false;
    this.propTop = t;
    for (const p of props) this.placeProp(p);
    this.scene.add(m); this.scene.add(t);
  }
  private propTop: THREE.InstancedMesh | null = null;
  /** The second part of each kind of prop: size, height of its middle, colour, and how far forward of the middle it sits. Null for none. */
  private static PROP_TOP: ([number, number, number, number, number, number] | null)[] = [
    [0.5, 0.07, 0.16, 2.2, 0xfff2c0, 0.22],    // lamp: the head, out over the road
    [0.05, 0.3, 0.36, 1.3, 0x2e6fd0, 0],       // sign: the plate
    [0.42, 0.06, 0.42, 0.5, 0x1d3a26, 0],      // bin: the lid
    [0.92, 0.3, 0.07, 0.42, 0x6a4c2c, 0],      // bench: the back (set to one side below, standing just proud of the seat)
    [0.34, 0.1, 0.12, 0.32, 0xe0e0e0, 0],      // hydrant: the caps
    [0.5, 0.36, 0.5, 0.5, 0x3f8f3a, 0],        // planter: the shrub
    [0.24, 0.08, 0.24, 0.45, 0x222222, 0],     // bollard: a dark band
    null,
    [0.47, 0.06, 0.47, 0.5, 0x3a424a, 0],      // barrel: a hoop
    [0.47, 0.12, 0.47, 0.4, 0xf1c40f, 0],      // fuel barrel: the warning band
    [1.54, 0.08, 0.84, 0.8, 0x1f4a35, 0],      // dumpster: the lid
    [0.36, 0.05, 0.36, 0.025, 0xff7a1a, 0],    // cone: its foot
  ];
  private placeProp(p: Prop) {
    const m = this.propMesh;
    if (!m) return;
    const d = PROPS[p.type];
    if (p.st === 2) this.propS.set(0, 0, 0);
    else if (p.st === 1) this.propS.set(d.box[0] * 1.3, Math.min(0.14, d.box[1]), Math.max(d.box[2], d.box[1] * 0.6) * 1.1); // knocked flat
    else this.propS.set(d.box[0], p.type === 5 ? 0.34 : d.box[1], d.box[2]); // (a planter's tub is low: the shrub stands above it)
    this.propP.set(p.x, p.z + this.propS.y / 2, p.y);
    this.propQ.setFromAxisAngle(Renderer.UP, -p.h + (p.st === 1 ? p.id * 1.7 : 0));
    m.setMatrixAt(p.id, this.propM.compose(this.propP, this.propQ, this.propS));
    m.setColorAt(p.id, this.propC.setHex(d.color).multiplyScalar(p.st === 1 ? 0.6 : 1));
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    const t = this.propTop, top = Renderer.PROP_TOP[p.type];
    if (!t) return;
    if (!top || p.st !== 0) this.propS.set(0, 0, 0);
    else {
      this.propS.set(top[0], top[1], top[2]);
      const c = Math.cos(p.h), sn = Math.sin(p.h), side = p.type === 3 ? 0.15 : 0;
      this.propP.set(p.x + c * top[5] - sn * side, p.z + top[3], p.y + sn * top[5] + c * side);
      t.setColorAt(p.id, this.propC.setHex(top[4]));
    }
    t.setMatrixAt(p.id, this.propM.compose(this.propP, this.propQ, this.propS));
    t.instanceMatrix.needsUpdate = true;
    if (t.instanceColor) t.instanceColor.needsUpdate = true;
  }

  /**
   * Dev check for flicker: builds every vehicle, every kind of person and every street prop
   * on its own, then goes over the world's meshes, and lists the faces that share a plane
   * (see zcheck.ts). Empty means clean.
   */
  zcheckModels(): string[] {
    const out: string[] = [];
    const run = (label: string, g: THREE.Object3D) => { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); const h = zcheck(g); this.scene.remove(g); for (const x of h) out.push(`${label}: ${x}`); };
    const tmpl = this.sim.cars[0], ctmpl = this.sim.chars[0];
    if (tmpl) for (let t = 0; t < CARS.length; t++) run(CARS[t].name, this.makeCar({ ...tmpl, type: t, id: -1 - t, color: 0x3366aa }));
    if (ctmpl) {
      run('player', this.makeChar({ ...ctmpl, kind: KIND_PLAYER, color: 0x3366aa }));
      run('officer', this.makeChar({ ...ctmpl, kind: KIND_COP, color: 0x1f4fd8, ai: { skin: 0xe8b796 } }));
      for (let r = 0; r < PEOPLE.length; r++) run(PEOPLE[r].name, this.makeChar({ ...ctmpl, kind: KIND_PED, color: PEOPLE[r].shirts[0], ai: { role: r, skin: 0xe8b796, towel: 1 } }));
    }
    for (let t = 0; t < PROPS.length; t++) {
      const g = new THREE.Group(), d = PROPS[t], top = Renderer.PROP_TOP[t];
      this.part(g, d.box[0], t === 5 ? 0.34 : d.box[1], d.box[2], 0, (t === 5 ? 0.34 : d.box[1]) / 2, 0, d.color);
      if (top) this.part(g, top[0], top[1], top[2], top[5], top[3], t === 3 ? 0.15 : 0, top[4]);
      this.scene.add(g);
      run(d.name, g);
    }
    for (const x of zcheckWorld(this.world.group)) out.push(`world: ${x}`);
    return out;
  }

  /** Point the view at a new match and drop everything from the old one. */
  reset(sim: Sim) {
    this.sim = sim;
    for (const g of this.carMeshes.values()) this.scene.remove(g);
    for (const g of this.charMeshes.values()) this.scene.remove(g);
    for (const m of this.pickupMeshes.values()) this.scene.remove(m);
    for (const d of this.decals) this.scene.remove(d.mesh);
    this.carMeshes.clear(); this.charMeshes.clear(); this.pickupMeshes.clear();
    this.decals = [];
    for (const sk of this.skids) this.scene.remove(sk.mesh);
    this.skids = [];
    this.fx.list = []; this.smoke.list = [];
    this.buildProps();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.three.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private mat(color: number): THREE.MeshLambertMaterial {
    let m = this.mats.get(color);
    if (!m) { m = new THREE.MeshLambertMaterial({ color }); this.mats.set(color, m); }
    return m;
  }
  private glowMat(color: number): THREE.MeshBasicMaterial {
    let m = this.glow.get(color);
    if (!m) { m = new THREE.MeshBasicMaterial({ color }); this.glow.set(color, m); }
    return m;
  }
  /** Is the player's head visible from where the chase camera would sit at this tilt? */
  private sees(w: World, px: number, py: number, pz: number, fx: number, fy: number, dist: number, tilt: number): boolean {
    const dx = -fx * Math.sin(tilt), dy = -fy * Math.sin(tilt), dz = Math.cos(tilt);
    // two rays, either side of the head, so a single post or corner does not count
    const sxn = -fy * 0.3, syn = fx * 0.3;
    for (const s of [-1, 1]) {
      let x = px + sxn * s, y = py + syn * s, z = pz + 1.0;
      for (let d = 0.5; d < dist; d += 0.33) {
        const qx = x + dx * d, qy = y + dy * d, qz = z + dz * d;
        if (qz >= w.lv) break;
        const sh = w.getShape(Math.floor(qx), Math.floor(qy), Math.floor(qz));
        if (sh === Shape.Cube) return false;
      }
    }
    return true;
  }

  private xrayMat(color: number): THREE.MeshBasicMaterial {
    let m = this.xrays.get(color);
    if (!m) { m = this.xray.clone(); m.color.setHex(color); this.xrays.set(color, m); }
    return m;
  }
  /** Swing the chase camera round behind the player straight away. */
  recentre() {
    this.recentreT = 0.35;
  }
  private part(parent: THREE.Object3D, sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, shadow = true): THREE.Mesh {
    const m = new THREE.Mesh(this.box, this.mat(color));
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    parent.add(m);
    return m;
  }

  // -------------------------------------------------------------- models
  private tmpV = new THREE.Vector3();

  /**
   * The vehicles that are not an ordinary car shape, each from a handful of boxes so that it
   * can be told from above at a glance: what it carries on its back, on its roof, or instead
   * of a roof. `body` already holds the lower body box (named 'body'), L long and Wd wide.
   */
  private makeBody(car: Car, def: CarDef, body: THREE.Group, L: number, Wd: number, Hh: number, base: number) {
    const kind = def.body!, col = car.color, GLASS = 0x1b2733, top = base + Hh * 0.55;
    // Trim that runs the length of something (a stripe, a band, a roof) is made this much longer
    // than it, so the two ends never share a plane: two faces in one plane flicker as the depth
    // test picks one, then the other.
    const TRIM = 0.02;
    const P = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number, shadow = true) => this.part(body, sx, sy, sz, x, y, z, c, shadow);
    const glow = (c: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, name = '') => { const m = new THREE.Mesh(this.box, this.glowMat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (name) m.name = name; body.add(m); return m; };
    const wheels = (xs: number[]) => { for (const x of xs) for (const sz of [-1, 1]) P(0.32, 0.28, 0.14, x, 0.14, sz * (Wd / 2 - 0.03), 0x111111, false); };
    const lights = () => { for (const sz of [-1, 1]) { glow(0xfff3c4, 0.05, 0.1, 0.16, L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); glow(0xc0392b, 0.05, 0.1, 0.16, -L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); } };
    const bar = (y: number, x = 0) => { glow(0xff2222, 0.14, 0.09, 0.26, x, y, -0.16, 'sirenR'); glow(0x2255ff, 0.14, 0.09, 0.26, x, y, 0.16, 'sirenB'); };
    /** Somebody at the wheel, for vehicles with no roof: shown when it is being driven. */
    const driver = (x: number, y: number) => {
      const d = new THREE.Group(); d.name = 'driver'; d.visible = false;
      this.part(d, 0.2, 0.3, 0.32, x, y + 0.15, 0, 0x9aa5b1).name = 'shirt';
      this.part(d, 0.2, 0.2, 0.2, x + 0.01, y + 0.4, 0, 0xe8b796);
      body.add(d);
    };
    const main = body.getObjectByName('body') as THREE.Mesh;
    const front = L / 2 - 0.34, rear = -L / 2 + 0.34;
    if (kind !== 'boat') { wheels(L > 2.3 ? [front, rear, rear + 0.4] : [front, rear]); lights(); }
    switch (kind) {
      case 'suv':
        P(L * 0.72, Hh * 0.45, Wd * 0.9, -L * 0.06, top + Hh * 0.225, 0, GLASS).name = 'cab';
        P(L * 0.5, 0.04, Wd * 0.7, -L * 0.08, top + Hh * 0.47, 0, 0x2b2b2b, false); // roof rack
        break;
      case 'convertible':
        P(0.06, Hh * 0.5, Wd * 0.82, L * 0.14, top + Hh * 0.25, 0, GLASS, false);    // windscreen
        P(L * 0.3, 0.1, Wd * 0.7, -L * 0.12, top + 0.02, 0, 0x3a2a1c, false);         // seats
        P(L * 0.16, 0.12, Wd * 0.86, -L * 0.36, top + 0.06, 0, 0x1a1a1a, false);      // folded hood
        driver(-L * 0.04, top - 0.12);
        break;
      case 'lowrider':
        main.scale.y = Hh * 0.42; main.position.y = base + Hh * 0.21 - 0.01; // (its top clear of the wheel tops, not within a hair of them)
        P(L * 0.36, Hh * 0.42, Wd * 0.84, -L * 0.14, base + Hh * 0.6, 0, GLASS).name = 'cab';
        P(L + TRIM, 0.04, Wd + 0.04, 0, base + Hh * 0.2, 0, 0xe8e8e8, false);        // chrome strip
        break;
      case 'limo':
        P(L * 0.74, Hh * 0.44, Wd * 0.86, -L * 0.03, top + Hh * 0.22, 0, GLASS).name = 'cab';
        for (let k = -2; k <= 2; k++) P(0.07, Hh * 0.46, Wd * 0.88 + 0.012, -L * 0.03 + k * L * 0.15, top + Hh * 0.22, 0, col, false); // pillars between the windows
        P(L * 0.74 + TRIM, 0.04, Wd * 0.88, -L * 0.03, top + Hh * 0.46, 0, col, false); // roof
        break;
      case 'boxtruck':
        P(L * 0.24, Hh * 0.42, Wd * 0.9, L * 0.36, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L * 0.68, Hh * 0.72, Wd, -L * 0.14, top + Hh * 0.36, 0, col);
        (main.material as THREE.Material) = this.mat(0xdfe3e6);
        break;
      case 'tanker':
        P(L * 0.22, Hh * 0.46, Wd * 0.9, L * 0.37, top + Hh * 0.22, 0, GLASS).name = 'cab';
        P(L * 0.68, Hh * 0.5, Wd * 0.92, -L * 0.13, top + Hh * 0.25, 0, col);
        P(L * 0.66, Hh * 0.2, Wd * 0.62, -L * 0.13, top + Hh * 0.6, 0, col);
        P(0.1, 0.1, 0.1, -L * 0.13, top + Hh * 0.75, 0, 0x2b2b2b, false);             // hatch
        P(L * 0.68 + TRIM, 0.05, Wd * 0.94, -L * 0.13, top + Hh * 0.2, 0, 0xcb4335, false); // hazard stripe
        break;
      case 'garbage':
        P(L * 0.22, Hh * 0.5, Wd * 0.9, L * 0.38, top + Hh * 0.25, 0, GLASS).name = 'cab';
        P(L * 0.56, Hh * 0.8, Wd, -L * 0.06, top + Hh * 0.4, 0, col);
        P(L * 0.16, Hh * 0.5, Wd * 0.94, -L * 0.42 - TRIM / 2, top + Hh * 0.2, 0, 0x2b2f33); // the hopper at the back (standing just proud of the tail)
        break;
      case 'schoolbus':
        P(L * 0.8, Hh * 0.5, Wd * 0.9, -L * 0.06, top + Hh * 0.25, 0, GLASS).name = 'cab';
        P(L * 0.82, 0.06, Wd * 0.94, -L * 0.06, top + Hh * 0.52, 0, col, false);       // yellow roof
        P(L + TRIM, 0.05, Wd + 0.04, 0, base + Hh * 0.3, 0, 0x111111, false);         // black stripe
        break;
      case 'icecream':
        P(L * 0.7, Hh * 0.5, Wd * 0.92, -L * 0.1, top + Hh * 0.25, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L * 0.7 + TRIM, 0.07, Wd + 0.04, -L * 0.1, top + Hh * 0.2, 0, 0xf2a7b8, false); // pink band
        P(0.14, 0.2, 0.14, -L * 0.1, top + Hh * 0.6, 0, 0xd9b382);                      // the cone
        P(0.22, 0.16, 0.22, -L * 0.1, top + Hh * 0.6 + 0.18, 0, 0xf2a7b8);              // and the scoop
        break;
      case 'news':
        P(L * 0.72, Hh * 0.5, Wd * 0.92, -L * 0.1, top + Hh * 0.25, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(0.05, 0.3, 0.05, -L * 0.15, top + Hh * 0.5 + 0.15, 0, 0x555555, false);       // mast
        { const d = P(0.36, 0.04, 0.36, -L * 0.15, top + Hh * 0.5 + 0.32, 0, 0xe8e8e8); d.rotation.z = 0.5; d.name = 'dish'; }
        break;
      case 'armoured':
        P(L * 0.9, Hh * 0.5, Wd * 0.96, -L * 0.02, top + Hh * 0.25, 0, col);
        P(0.05, Hh * 0.16, Wd * 0.7, L * 0.44, top + Hh * 0.3, 0, GLASS, false);        // a slit of a windscreen
        for (const sz of [-1, 1]) P(L * 0.2, Hh * 0.12, 0.03, L * 0.2, top + Hh * 0.32, sz * (Wd * 0.48 + 0.01), GLASS, false);
        P(L * 0.9, 0.05, Wd + 0.04, -L * 0.02, base + Hh * 0.35, 0, 0x1e5631, false);   // green band
        break;
      case 'ambulance':
        P(L * 0.68, Hh * 0.52, Wd * 0.94, -L * 0.12, top + Hh * 0.26, 0, col);
        P(L * 0.2, Hh * 0.4, Wd * 0.86, L * 0.34, top + Hh * 0.2, 0, GLASS).name = 'cab';
        P(L + TRIM, 0.08, Wd + 0.04, 0, base + Hh * 0.38, 0, 0xd22b2b, false);         // red band
        P(0.3, 0.02, 0.1, -L * 0.12, top + Hh * 0.53, 0, 0xd22b2b, false); P(0.1, 0.021, 0.3, -L * 0.12, top + Hh * 0.53, 0, 0xd22b2b, false); // cross on the roof
        bar(top + Hh * 0.5 + 0.02, L * 0.3);
        break;
      case 'fire': {
        P(L * 0.22, Hh * 0.46, Wd * 0.9, L * 0.37, top + Hh * 0.23, 0, GLASS).name = 'cab';
        P(L * 0.66, Hh * 0.4, Wd * 0.96, -L * 0.14, top + Hh * 0.2, 0, col);
        for (const sz of [-1, 1]) P(L * 0.6, 0.04, 0.04, -L * 0.16, top + Hh * 0.46, sz * 0.14, 0xbfc5ca, false); // ladder rails
        for (let k = 0; k < 5; k++) P(0.03, 0.03, 0.3, -L * 0.4 + k * L * 0.12, top + Hh * 0.46, 0, 0xbfc5ca, false);
        P(L + TRIM, 0.06, Wd + 0.04, 0, base + Hh * 0.3, 0, 0xf0c419, false);          // yellow stripe
        bar(top + Hh * 0.48, L * 0.37);
        const t = new THREE.Group(); t.name = 'turret'; t.position.set(L * 0.1, 0, 0); body.add(t);
        this.part(t, 0.2, 0.16, 0.2, 0, top + Hh * 0.5, 0, 0x8a8f94); this.part(t, 0.5, 0.07, 0.07, 0.3, top + Hh * 0.54, 0, 0x8a8f94, false);
        break;
      }
      case 'guntruck': {
        P(L * 0.34, Hh * 0.45, Wd * 0.88, L * 0.12, top + Hh * 0.22, 0, GLASS).name = 'cab';
        for (const sz of [-1, 1]) P(L * 0.4, Hh * 0.2, 0.05, -L * 0.28, top + Hh * 0.1, sz * (Wd / 2 - 0.03), col, false); // bed sides
        const t = new THREE.Group(); t.name = 'turret'; t.position.set(-L * 0.2, 0, 0); body.add(t);
        this.part(t, 0.08, 0.3, 0.08, 0, top + 0.15, 0, 0x2b2b2b, false); this.part(t, 0.5, 0.08, 0.1, 0.22, top + 0.32, 0, 0x111111, false);
        this.part(t, 0.14, 0.12, 0.18, -0.02, top + 0.32, 0, 0x2b2f17, false);
        break;
      }
      case 'tow':
        P(L * 0.3, Hh * 0.5, Wd * 0.9, L * 0.3, top + Hh * 0.25, 0, GLASS).name = 'cab';
        { const b = P(L * 0.5, 0.07, 0.1, -L * 0.3, top + 0.22, 0, 0x2b2b2b, false); b.rotation.z = -0.5; } // the boom
        P(0.1, 0.4, 0.1, -L * 0.14, top + 0.2, 0, 0x2b2b2b, false);
        glow(0xffb020, 0.14, 0.08, 0.3, L * 0.3, top + Hh * 0.52, 0);
        break;
      case 'forklift':
        for (const sz of [-1, 1]) { P(0.05, 0.9, 0.05, L * 0.42, 0.5, sz * 0.16, 0x2b2b2b, false); P(0.5, 0.04, 0.08, L * 0.7, 0.08, sz * 0.16, 0x9aa0a6, false); } // mast and forks
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(0.04, 0.5, 0.04, sx * L * 0.2 - 0.05, top + 0.25, sz * (Wd / 2 - 0.06), 0x2b2b2b, false);
        P(L * 0.5, 0.04, Wd * 0.9, -0.05, top + 0.5, 0, 0x2b2b2b, false);                // cage roof
        P(L * 0.3, 0.2, Wd * 0.9, -L * 0.34, top + 0.08, 0, 0x2b2b2b);                    // counterweight
        driver(-0.05, top - 0.05);
        break;
      case 'golfcart':
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(0.04, 0.5, 0.04, sx * L * 0.28, top + 0.25, sz * (Wd / 2 - 0.05), 0xdddddd, false);
        P(L * 0.8, 0.05, Wd, 0, top + 0.52, 0, 0xf5f1e6);                                  // canopy
        P(L * 0.26, 0.12, Wd * 0.8, -L * 0.12, top + 0.04, 0, 0x3a2a1c, false);            // seat
        driver(-L * 0.06, top - 0.1);
        break;
      case 'boat':
        main.scale.set(L * 0.72, 0.22, Wd); main.position.set(-L * 0.14, 0.16, 0);
        P(L * 0.2, 0.2, Wd * 0.72, L * 0.3, 0.16, 0, col); P(L * 0.12, 0.18, Wd * 0.4, L * 0.44, 0.16, 0, col); // the bow, narrowing
        P(L * 0.7, 0.04, Wd * 0.8, -L * 0.14, 0.28, 0, 0xe8e2d0, false);                   // deck
        P(0.05, 0.16, Wd * 0.7, L * 0.08, 0.36, 0, GLASS, false);                          // windscreen
        P(0.16, 0.24, Wd * 0.5, -L * 0.48, 0.2, 0, 0x2b2b2b);                              // outboard, its top above the deck
        driver(-L * 0.08, 0.24);
        break;
    }
  }

  private makeCar(car: Car): THREE.Group {
    const def = CARS[car.type];
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const L = def.len, Wd = def.wid, Hh = def.hgt;
    const base = 0.14;
    this.part(body, L, Hh * 0.55, Wd, 0, base + Hh * 0.275, 0, car.color).name = 'body';
    const boxy = car.type === 6 || car.type === 7 || car.type === 8 || car.type === CAR_SWAT;
    if (def.heli) {
      // fuselage (the body box made above), glass nose, tail boom and fin, skids, and two rotors that turn
      const main = body.getObjectByName('body') as THREE.Mesh;
      main.scale.set(L * 0.46, 0.5, Wd * 0.78); main.position.set(L * 0.1, 0.5, 0);
      this.part(body, L * 0.2, 0.36, Wd * 0.66, L * 0.36, 0.46, 0, 0x1b2733);            // cockpit glass
      this.part(body, L * 0.46, 0.13, 0.15, -L * 0.3, 0.58, 0, car.color);                // tail boom
      this.part(body, 0.14, 0.42, 0.06, -L * 0.5, 0.74, 0, car.color);                    // fin
      this.part(body, 0.3, 0.05, 0.3, -L * 0.48, 0.58, 0, car.color, false);              // tailplane
      for (const sz of [-1, 1]) {
        this.part(body, L * 0.5, 0.05, 0.06, L * 0.1, 0.03, sz * Wd * 0.42, 0x1a1a1a);    // skids
        for (const sx of [-1, 1]) this.part(body, 0.05, 0.24, 0.05, L * 0.1 + sx * L * 0.15, 0.15, sz * Wd * 0.4, 0x1a1a1a, false);
      }
      this.part(body, 0.12, 0.14, 0.12, L * 0.1, 0.8, 0, 0x2b2b2b, false);                // mast
      const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(L * 0.1, 0.9, 0);
      this.part(rotor, 2.86, 0.03, 0.16, 0, 0, 0, 0x15181c); this.part(rotor, 0.16, 0.03, 2.86, 0, 0, 0, 0x15181c);
      body.add(rotor);
      const tail = new THREE.Group(); tail.name = 'trotor'; tail.position.set(-L * 0.5, 0.74, 0.07);
      this.part(tail, 0.5, 0.06, 0.02, 0, 0, 0, 0x15181c, false); this.part(tail, 0.06, 0.5, 0.02, 0, 0, 0, 0x15181c, false);
      body.add(tail);
      const gun = this.part(body, 0.4, 0.07, 0.07, L * 0.42, 0.26, 0, 0x111111, false); gun.name = 'nosegun';
      // where it would come down: a ring on the ground straight below, drawn only in flight
      const mark = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0c10, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      mark.name = 'landmark'; mark.visible = false; g.add(mark);
    } else if (def.bike) {
      // two wheels, a frame and bars; the body box made above is the tank (motorbike) or top tube (bicycle)
      const moto = def.bike === 1;
      const main = body.getObjectByName('body') as THREE.Mesh;
      main.scale.set(L * (moto ? 0.5 : 0.62), moto ? 0.2 : 0.05, moto ? 0.2 : 0.05);
      main.position.set(moto ? 0.02 : 0, moto ? 0.36 : 0.34, 0);
      const wr = moto ? 0.3 : 0.28, ww = moto ? 0.12 : 0.05;
      for (const sx of [-1, 1]) this.part(body, wr, wr, ww, sx * (L / 2 - wr / 2), wr / 2, 0, 0x111111);
      this.part(body, 0.06, 0.3, 0.06, L * 0.3, 0.38, 0, 0x2b2b2b, false);               // fork
      this.part(body, 0.06, 0.05, moto ? 0.5 : 0.42, L * 0.3, 0.55, 0, 0x2b2b2b, false); // handlebar
      this.part(body, moto ? 0.36 : 0.16, 0.07, moto ? 0.22 : 0.1, -L * 0.14, moto ? 0.47 : 0.46, 0, moto ? 0x1a1a1a : 0x3a2a1c, false); // seat
      if (moto) {
        this.part(body, L * 0.4, 0.16, 0.16, -0.02, 0.2, 0, 0x3a3f45, false); // engine
        const hl = new THREE.Mesh(this.box, this.glowMat(0xfff3c4)); hl.scale.set(0.05, 0.09, 0.12); hl.position.set(L * 0.36, 0.5, 0); body.add(hl);
        const tl = new THREE.Mesh(this.box, this.glowMat(0xc0392b)); tl.scale.set(0.05, 0.06, 0.1); tl.position.set(-L * 0.42, 0.42, 0); body.add(tl);
      } else this.part(body, 0.05, 0.22, 0.05, -L * 0.14, 0.36, 0, car.color, false); // seat post
      // the rider, shown whenever somebody is on it
      const rider = new THREE.Group(); rider.name = 'rider'; rider.visible = false;
      const sy = moto ? 0.5 : 0.5;
      this.part(rider, 0.26, 0.12, 0.3, -L * 0.06, sy + 0.02, 0, 0x2a2f38);                 // legs, astride
      this.part(rider, 0.2, 0.3, 0.32, -L * 0.12, sy + 0.22, 0, 0x9aa5b1).name = 'shirt';   // torso
      this.part(rider, 0.2, 0.2, 0.2, -L * 0.1, sy + 0.47, 0, moto ? 0x1c1c1c : 0xe8b796);  // helmet or head
      this.part(rider, 0.3, 0.06, 0.4, L * 0.1, sy + 0.24, 0, 0x9aa5b1, false).name = 'arms';
      rider.rotation.z = -0.18; // leaning forward over the bars
      body.add(rider);
    } else if (def.body) {
      this.makeBody(car, def, body, L, Wd, Hh, base);
    } else if (car.type === CAR_TANK) {
      // turret and gun sit in their own group so they can swing round independently of the hull
      const turret = new THREE.Group(); turret.name = 'turret'; turret.position.x = -0.05; body.add(turret);
      this.part(turret, L * 0.5, 0.3, Wd * 0.62, 0, base + Hh * 0.55 + 0.15, 0, 0x3d4420);
      this.part(turret, L * 0.6, 0.1, 0.1, L * 0.45 + 0.05, base + Hh * 0.55 + 0.17, 0, 0x2b2f17);
      // tracks stop short of the hull's ends so their end faces do not share a plane with it
      this.part(body, L * 0.95, 0.22, 0.2, 0, 0.11, Wd / 2 - 0.08, 0x1a1a1a);
      this.part(body, L * 0.95, 0.22, 0.2, 0, 0.11, -Wd / 2 + 0.08, 0x1a1a1a);
    } else {
      const cabL = boxy ? L * 0.72 : L * 0.5, cabX = boxy ? -L * 0.1 : -L * 0.06;
      this.part(body, cabL, Hh * 0.45, Wd * 0.86, cabX, base + Hh * 0.55 + Hh * 0.225, 0, car.type === 5 ? car.color : 0x1b2733).name = 'cab';
      // the windscreen block sits lower and narrower than the cab it overlaps, so no two faces share a plane
      if (car.type === 5) this.part(body, L * 0.3, Hh * 0.39, Wd * 0.8, L * 0.12, base + Hh * 0.55 + Hh * 0.195, 0, 0x1b2733);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.part(body, 0.32, 0.28, 0.14, sx * (L / 2 - 0.3), 0.14, sz * (Wd / 2 - 0.03), 0x111111, false);
      // head and tail lights
      for (const sz of [-1, 1]) {
        const hl = new THREE.Mesh(this.box, this.glowMat(0xfff3c4)); hl.scale.set(0.05, 0.1, 0.16); hl.position.set(L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); body.add(hl);
        const tl = new THREE.Mesh(this.box, this.glowMat(0xc0392b)); tl.scale.set(0.05, 0.1, 0.16); tl.position.set(-L / 2, base + Hh * 0.3, sz * (Wd / 2 - 0.14)); body.add(tl);
      }
      if (car.type === CAR_COP || car.type === CAR_SWAT) {
        // the white band stands clearly proud of the body sides and top (a hair's breadth would shimmer)
        this.part(body, L * 0.36, Hh * 0.26, Wd + 0.04, 0, base + Hh * 0.47, 0, 0xf2f2f2, false);
        const r = new THREE.Mesh(this.box, this.glowMat(0xff2222)); r.scale.set(0.14, 0.09, 0.26); r.position.set(-L * 0.06, base + Hh + 0.05, -0.16); r.name = 'sirenR'; body.add(r);
        const b = new THREE.Mesh(this.box, this.glowMat(0x2255ff)); b.scale.set(0.14, 0.09, 0.26); b.position.set(-L * 0.06, base + Hh + 0.05, 0.16); b.name = 'sirenB'; body.add(b);
      }
      if (car.type === 2) { const s = new THREE.Mesh(this.box, this.glowMat(0xffffff)); s.scale.set(0.2, 0.1, 0.36); s.position.set(-L * 0.06, base + Hh + 0.05, 0); body.add(s); }
    }
    if (car.type !== CAR_TANK && !def.bike && !def.heli) {
      // a door that swings out when somebody gets in or out: hinged at its front edge, hidden while shut
      const dl = L * 0.24;
      const hinge = new THREE.Group(); hinge.name = 'door'; hinge.visible = false;
      hinge.position.set(L * 0.05 + dl / 2, base + Hh * 0.42, 0);
      this.part(hinge, dl, Hh * 0.62, 0.05, -dl / 2, 0, 0, car.color, false);
      body.add(hinge);
    }
    g.userData.body = body;
    this.scene.add(g);
    return g;
  }

  private makeChar(c: Char): THREE.Group {
    const g = new THREE.Group();
    const skin = c.ai && c.ai.skin ? c.ai.skin : 0xe8b796;
    const shirt = c.color;
    // somebody from the city is dressed as the kind of person they are: see PEOPLE
    const who = c.kind === KIND_PED && c.ai && c.ai.role != null ? PEOPLE[c.ai.role] : null;
    const legs = c.kind === KIND_COP ? 0x141a24 : c.kind === KIND_PLAYER ? 0x22252b : who ? who.legs : 0x39424e;
    const inner = new THREE.Group();
    g.add(inner);
    const l1 = this.part(inner, 0.14, 0.26, 0.11, 0, 0.13, -0.075, legs);
    const l2 = this.part(inner, 0.14, 0.26, 0.11, 0, 0.13, 0.075, legs);
    this.part(inner, 0.2, 0.3, 0.34, 0, 0.41, 0, shirt);
    this.part(inner, 0.2, 0.2, 0.2, 0.01, 0.66, 0, skin);
    if (c.kind === KIND_COP) this.part(inner, 0.24, 0.06, 0.24, 0.01, 0.78, 0, c.swat ? 0x0d0f12 : 0x16306e);
    if (c.kind !== KIND_PED || (who && who.armed)) { const gun = this.part(inner, 0.3, 0.07, 0.07, 0.22, 0.45, 0.17, 0x111111, false); gun.name = 'gun'; gun.visible = c.kind !== KIND_PED; }
    if (who) {
      const hc = who.hatCol;
      switch (who.hat) {
        case 'cap': this.part(inner, 0.22, 0.05, 0.22, 0.01, 0.785, 0, hc); this.part(inner, 0.1, 0.02, 0.2, 0.15, 0.765, 0, hc, false); break;
        case 'hard': this.part(inner, 0.24, 0.08, 0.24, 0.01, 0.8, 0, hc); this.part(inner, 0.3, 0.02, 0.26, 0.02, 0.765, 0, hc, false); break;
        case 'sun': this.part(inner, 0.38, 0.02, 0.38, 0.01, 0.77, 0, hc); this.part(inner, 0.2, 0.06, 0.2, 0.01, 0.81, 0, hc, false); break;
        case 'helmet': this.part(inner, 0.23, 0.12, 0.23, 0.005, 0.76, 0, hc); break;
        case 'officer': this.part(inner, 0.24, 0.06, 0.24, 0.01, 0.78, 0, hc); this.part(inner, 0.08, 0.02, 0.2, 0.15, 0.76, 0, 0x111111, false); break;
        case 'band': this.part(inner, 0.215, 0.045, 0.215, 0.01, 0.71, 0, hc, false); break;
      }
      switch (who.item) {
        case 'case': this.part(inner, 0.18, 0.13, 0.05, 0.02, 0.21, 0.215, 0x4a3524, false); break;
        case 'pack': this.part(inner, 0.1, 0.24, 0.26, -0.15, 0.43, 0, 0x2f3640); break;
        case 'camera': this.part(inner, 0.08, 0.08, 0.11, 0.14, 0.45, 0, 0x151515, false); break;
        case 'tools': this.part(inner, 0.2, 0.1, 0.09, 0.02, 0.2, 0.215, 0xc0392b, false); break;
        case 'board': this.part(inner, 0.2, 0.2, 0.06, 0, 0.36, 0.215, 0xffd166, false); break;
        case 'bag': this.part(inner, 0.13, 0.16, 0.07, 0.02, 0.22, 0.215, who.name === 'Paramedic' ? 0xd22b2b : 0xf5f1e6, false); break;
        case 'clip': this.part(inner, 0.02, 0.15, 0.11, 0.12, 0.44, 0.07, 0xf5f1e6, false); break;
      }
      // a few have something more that says who they are
      if (who.name === 'Skater') this.part(g, 0.42, 0.03, 0.13, 0, 0.02, 0, 0x8e5a2b, false);
      if (who.name === 'Priest') this.part(inner, 0.23, 0.035, 0.12, 0.005, 0.555, 0, 0xf5f1e6, false);
      if (who.name === 'Firefighter' || who.name === 'Paramedic') this.part(inner, 0.21, 0.04, 0.35, 0, 0.36, 0, 0xdfe6e9, false);
      if (who.name === 'Doctor') this.part(inner, 0.21, 0.12, 0.35, 0, 0.23, 0, 0xf5f1e6, false);
      if (who.name === 'Lifeguard') this.part(inner, 0.21, 0.1, 0.35, 0, 0.3, 0, 0xd22b2b, false);
      if (who.name === 'Security guard') this.part(inner, 0.02, 0.07, 0.07, 0.105, 0.48, 0.1, 0xf1c40f, false);
      if (c.ai.towel) { const tw = this.part(g, 1.0, 0.02, 0.52, 0.1, 0.012, 0, [0, 0xff6b6b, 0x4ecdc4, 0xffd166, 0xf5f1e6][c.ai.towel], false); tw.name = 'towel'; }
    }
    if (c.kind === KIND_PLAYER) {
      // coloured disc under each player so they stand out from the crowd
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      ring.position.y = 0.03; ring.name = 'ring';
      g.add(ring);
      // A silhouette that draws only where a wall is in the way. It is shown for the local player
      // alone, and only once the camera's own test says their body has been hidden for a moment
      // (see hideT): not for enemies, who may hide, and not for a foot that is merely near a wall.
      const sil = new THREE.Mesh(this.box, this.xrayMat(c.color));
      // kept inside the character's collision radius so it never pokes into a wall they are hugging;
      // lifted a little so its base does not share the ground plane
      sil.scale.set(0.3, 0.8, 0.38); sil.position.y = 0.42; sil.renderOrder = 20; sil.name = 'sil';
      g.add(sil);
    }
    g.userData = { inner, l1, l2 };
    this.scene.add(g);
    return g;
  }

  private drop(g: THREE.Object3D) {
    this.scene.remove(g);
  }

  // -------------------------------------------------------------- effects
  handleEvents(events: Ev[]) {
    const r = Math.random;
    for (const e of events) {
      switch (e.t) {
        case 'shot':
          if (Math.hypot(e.x - this.cam.x, e.y - this.cam.y) < 1.2) this.cam.shake = Math.max(this.cam.shake, e.wp === Wp.Rocket ? 0.22 : e.wp === Wp.Shotgun ? 0.16 : e.wp === Wp.SMG ? 0.05 : e.wp === Wp.Pistol ? 0.06 : 0);
          if (e.wp === Wp.Flame || e.wp === Wp.Electro) break;
          for (let i = 0; i < 3; i++) this.fx.add({ x: e.x + Math.cos(e.h) * 0.15, y: e.y + Math.sin(e.h) * 0.15, z: e.z, vx: Math.cos(e.h) * 2 + (r() - 0.5), vy: Math.sin(e.h) * 2 + (r() - 0.5), vz: 0, life: 0.07, max: 0.07, size: 0.35, color: 0xffe08a, grow: 0, grav: 0 });
          break;
        case 'boom': {
          const n = Math.round(22 * e.r);
          for (let i = 0; i < n; i++) {
            const a = r() * 6.283, s = r() * 4.5 * e.r * 0.6;
            this.fx.add({ x: e.x, y: e.y, z: e.z + 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: r() * 3, life: 0.35 + r() * 0.4, max: 0.75, size: 0.5 + r() * 0.5 * e.r, color: r() < 0.5 ? 0xffa030 : 0xff5a1a, grow: 1.2, grav: 0 });
          }
          for (let i = 0; i < n / 2; i++) {
            const a = r() * 6.283, s = r() * 2 * e.r * 0.5;
            this.smoke.add({ x: e.x, y: e.y, z: e.z + 0.5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 1 + r() * 1.5, life: 0.9 + r() * 0.9, max: 1.8, size: 0.7 + r() * 0.5, color: 0x3a3a3a, grow: 1.6, grav: 0 });
          }
          if (e.r > 1.5) {
            this.decal(e.x, e.y, e.z - 0.2, e.r * 0.55, 0x161616, 25);
            const d = Math.hypot(e.x - this.cam.x, e.y - this.cam.y);
            this.cam.shake = Math.max(this.cam.shake, Math.max(0, 1 - d / 16) * 0.5);
            this.flash.position.set(e.x, e.z + 1.5, e.y); this.flash.intensity = 60; this.flashT = 0.18;
          }
          break;
        }
        case 'hit':
          for (let i = 0; i < 3; i++) this.fx.add({ x: e.x, y: e.y, z: e.z, vx: (r() - 0.5) * 3, vy: (r() - 0.5) * 3, vz: r() * 2, life: 0.15, max: 0.15, size: 0.14, color: e.kind ? 0xc0392b : 0xffe7a0, grow: 0, grav: 6 });
          break;
        case 'revive':
          for (let i = 0; i < 10; i++) this.fx.add({ x: e.x + (r() - 0.5) * 0.5, y: e.y + (r() - 0.5) * 0.5, z: e.z + 0.2, vx: 0, vy: 0, vz: 1.2 + r(), life: 0.6, max: 0.6, size: 0.12, color: 0x55efc4, grow: 0, grav: 0 });
          break;
        case 'blood':
          this.decal(e.x, e.y, e.z, 0.32 + r() * 0.15, 0x7a0f0f, 30);
          for (let i = 0; i < 6; i++) this.smoke.add({ x: e.x, y: e.y, z: e.z + 0.4, vx: (r() - 0.5) * 3, vy: (r() - 0.5) * 3, vz: 1.5 + r(), life: 0.35, max: 0.35, size: 0.16, color: 0x9b1c1c, grow: 0, grav: 9 });
          break;
        case 'splash':
          for (let i = 0; i < 12; i++) { const a = r() * 6.283; this.smoke.add({ x: e.x, y: e.y, z: 1.6, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: 2 + r() * 2, life: 0.6, max: 0.6, size: 0.3, color: 0xd6efff, grow: 0.5, grav: 8 }); }
          break;
        case 'crash':
          if (Math.hypot(e.x - this.cam.x, e.y - this.cam.y) < 2.5) this.cam.shake = Math.max(this.cam.shake, Math.min(0.4, e.v * 0.035));
          for (let i = 0; i < 4; i++) this.fx.add({ x: e.x, y: e.y, z: e.z + 0.3, vx: (r() - 0.5) * 4, vy: (r() - 0.5) * 4, vz: 1 + r() * 2, life: 0.2, max: 0.2, size: 0.12, color: 0xffd27a, grow: 0, grav: 8 });
          break;
        case 'pickup':
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; this.fx.add({ x: e.x, y: e.y, z: e.z + 0.3, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, vz: 0.5, life: 0.3, max: 0.3, size: 0.16, color: 0xffffff, grow: 0, grav: 0 }); }
          break;
        case 'arc':
          this.arcPts = e.pts; this.arcLife = 0.06;
          break;
        case 'prop': {
          this.placeProp(this.sim.props[e.id]);
          if (e.st === 1) for (let i = 0; i < 7; i++) this.fx.add({ x: e.x + (r() - 0.5) * 0.4, y: e.y + (r() - 0.5) * 0.4, z: e.z + 0.3 + r() * 0.5, vx: (r() - 0.5) * 4, vy: (r() - 0.5) * 4, vz: 1 + r() * 2.5, life: 0.45, max: 0.45, size: 0.1 + r() * 0.08, color: 0xcfc8b8, grow: 0, grav: 12 });
          break;
        }
        case 'break': {
          this.world.onBreak(e);
          const bx = e.x + 0.5 + (e.kind ? [0, 0.5, 0, -0.5][e.d] : 0), by = e.y + 0.5 + (e.kind ? [-0.5, 0, 0.5, 0][e.d] : 0);
          for (let i = 0; i < (e.kind ? 6 : 14); i++) this.fx.add({ x: bx + (r() - 0.5) * 0.8, y: by + (r() - 0.5) * 0.8, z: e.l + 0.3 + r() * 0.6, vx: (r() - 0.5) * 4, vy: (r() - 0.5) * 4, vz: 1 + r() * 2.5, life: 0.5, max: 0.5, size: 0.1 + r() * 0.08, color: e.kind ? 0xcfd4d8 : 0xbfe9ff, grow: 0, grav: 12 });
          break;
        }
      }
    }
  }

  private skids: { mesh: THREE.Mesh; life: number }[] = [];
  private skidMat = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  private skid(x: number, y: number, z: number) {
    let s = this.skids.length >= 260 ? this.skids.shift()! : null;
    if (!s) { s = { mesh: new THREE.Mesh(this.discGeo, this.skidMat), life: 0 }; this.scene.add(s.mesh); }
    s.mesh.visible = true;
    s.mesh.scale.set(0.09, 1, 0.09);
    s.mesh.position.set(x, z + 0.018, y);
    s.life = 9;
    this.skids.push(s);
  }

  /** Extra camera shake requested from outside (for example when the player is hurt). */
  shake(amount: number) {
    this.cam.shake = Math.max(this.cam.shake, amount);
  }

  private decal(x: number, y: number, z: number, radius: number, color: number, life: number) {
    const m = new THREE.Mesh(this.discGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.scale.set(radius, 1, radius);
    m.position.set(x, z + 0.02, y);
    this.scene.add(m);
    this.decals.push({ mesh: m, life });
    if (this.decals.length > 70) { const d = this.decals.shift()!; this.scene.remove(d.mesh); }
  }

  // -------------------------------------------------------------- frame
  render(alpha: number, dt: number, focus: { x: number; y: number; z: number; vx: number; vy: number; inCar: boolean; flying?: boolean; h: number; turnWithFacing: boolean; firing: boolean; aimDriven: boolean; always: boolean; lookX: number; lookY: number } | null) {
    const sim = this.sim;
    const time = sim.time;
    this.handleEvents(sim.events);

    // camera
    if (focus) {
      const sp = Math.hypot(focus.vx, focus.vy);
      const lead = focus.inCar ? 0.32 : 0.12;
      const k = 1 - Math.exp(-7 * dt);
      // the view also leans towards where the player is aiming, slowly, so there is more
      // screen in front of the reticle than behind the character
      const lk = 1 - Math.exp(-2.2 * dt);
      this.lookX = lerp(this.lookX, focus.lookX, lk); this.lookY = lerp(this.lookY, focus.lookY, lk);
      this.cam.x = lerp(this.cam.x, focus.x + focus.vx * lead + this.lookX, k);
      this.cam.y = lerp(this.cam.y, focus.y + focus.vy * lead + this.lookY, k);
      this.cam.z = lerp(this.cam.z, focus.z, 1 - Math.exp(-4 * dt));
      // close on foot, pulling back with speed in a car (the signature top-down zoom)
      // (further back still in a helicopter, to see where it is going and what is below)
      const th = (focus.inCar ? 14.7 + Math.min(10.9, sp * 0.9) + (focus.flying ? 7 : 0) : 12.8) * this.tune.dist;
      this.cam.h = lerp(this.cam.h, th, 1 - Math.exp(-2.2 * dt));
      {
        // The camera has its own heading. It is not locked to the character: it eases
        // round behind the direction of travel, pulling harder the faster you move, and
        // holds still when you stand, back away, or are busy shooting.
        let want = this.cam.yaw, pull = 0;
        if (this.recentreT > 0) { this.recentreT -= dt; want = focus.h; pull = 9; }
        else if (focus.inCar) {
          const vf = focus.vx * Math.cos(focus.h) + focus.vy * Math.sin(focus.h);
          if (vf > -0.5) { want = focus.h; pull = 0.35 + Math.min(1.9, sp * 0.24); }
        } else if (focus.turnWithFacing) { want = focus.h; pull = focus.always || sp > 0.3 ? 1.4 : 0; }
        else if (focus.aimDriven) {
          // mouse aim: the camera only turns while the player is moving, and then it eases
          // round to the way the character is facing, more firmly the faster they go. Standing
          // still, you can look and shoot in any direction and the view stays put.
          want = focus.h;
          pull = sp > 0.3 ? 0.25 + 0.6 * Math.min(1, sp / 2.5) : 0;
        } else if (sp > 0.4) {
          // keys only: ease round to the direction of travel. Running forwards or diagonally
          // turns the camera; a pure sidestep turns it only a little; backing up not at all.
          want = Math.atan2(focus.vy, focus.vx);
          const off = Math.abs(lerpAngle(0, want - this.cam.yaw, 1));
          const side = off < 1.2 ? 1 : off > 2.4 ? 0 : 1 - ((off - 1.2) / 1.2) * 0.85;
          pull = 0.85 * Math.min(1, sp / 2.5) * side * (focus.firing ? 0.25 : 1);
        }
        let err = lerpAngle(0, want - this.cam.yaw, 1);
        if (Math.abs(err) < 0.06) err = 0; // do not hunt around the target
        // ease in and out: the turn rate itself is smoothed, so the swing starts and stops gently
        const maxRate = (focus.inCar ? 2.0 : 1.1) * this.tune.turn;
        const wantRate = Math.max(-maxRate, Math.min(maxRate, err * pull * this.tune.turn));
        // ease in gently, but settle quickly once the player stops so the view does not drift
        this.yawRate += (wantRate - this.yawRate) * (1 - Math.exp(-(pull > 0 ? 2.8 : 14) * dt));
        this.cam.yaw += this.yawRate * dt;
      }
    }
    this.cam.shake = Math.max(0, this.cam.shake - dt * 1.6);
    const sx = (Math.random() - 0.5) * this.cam.shake * this.tune.shake, sy = (Math.random() - 0.5) * this.cam.shake * this.tune.shake;
    {
      const dist = this.cam.h * 1.15;
      const fx = Math.cos(this.cam.yaw), fy = Math.sin(this.cam.yaw);
      // If a building stands between the camera and the player, swing up towards top-down
      // until the player is in view, and come back down once the lower angle has been clear a while.
      if (focus) {
        let want = TILTS[TILTS.length - 1];
        for (const t of TILTS) if (this.sees(sim.world, focus.x, focus.y, focus.z, fx, fy, dist, t)) { want = t; break; }
        if (want < this.tiltWant) { this.tiltWant = want; this.tiltClearT = 0; }
        else if (want > this.tiltWant) {
          this.tiltClearT += dt;
          if (this.tiltClearT > 0.7) { this.tiltWant = TILTS[Math.max(0, TILTS.indexOf(this.tiltWant) - 1)]; this.tiltClearT = 0.35; }
        } else this.tiltClearT = 0;
        this.tilt = lerp(this.tilt, this.tiltWant, 1 - Math.exp(-(this.tiltWant < this.tilt ? 5 : 2.2) * dt));
        // how long the player's body has been out of sight at the angle the camera is actually at
        this.hideT = focus.inCar || this.sees(sim.world, focus.x, focus.y, focus.z, fx, fy, dist, this.tilt) ? 0 : this.hideT + dt;
      }
      const tilt = this.tilt; // radians away from straight down
      // keep the player close to the middle of the screen, with only a slight bias to the
      // road ahead, so what is behind them is visible too
      const ax = this.cam.x + fx * dist * 0.06 + sx, ay = this.cam.y + fy * dist * 0.06 + sy;
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(ax - fx * dist * Math.sin(tilt), this.cam.z + dist * Math.cos(tilt), ay - fy * dist * Math.sin(tilt));
      this.camera.lookAt(ax, this.cam.z, ay);
    }
    this.viewW = 2 * this.cam.h * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect;
    // cutaway: dissolve whatever is over the player's head or between the camera and the player
    {
      const cu = this.world.cut, w = sim.world;
      // heights are taken from the player, not the smoothed camera: the camera lags on a climb and
      // for a moment the roof just stepped on to would count as "overhead"
      const fx = focus ? focus.x : this.cam.x, fy = focus ? focus.y : this.cam.y, fz = focus ? Math.max(focus.z, this.cam.z) : this.cam.z;
      cu.uFocus.value.set(fx, fz + 0.5, fy);
      cu.uCam.value.copy(this.camera.position);
      cu.uCutH.value = fz + 0.95;
      const zone = w.zoneAt(fx, fy, fz, 'interior');
      // "Under a roof" means most of the space around the player is covered. One stair flight,
      // plank or awning passing overhead is not a roof, and must not make the building blink away.
      let covered = 0;
      // (a point inside a wall beside the player is not covered space, it is just a wall)
      for (const [ox, oy] of COVER_PTS) if (!w.solidAt(fx + ox, fy + oy, fz + 0.5) && w.ceiling(fx + ox, fy + oy, fz) - fz < 9) covered++;
      const under = w.ceiling(fx, fy, fz) - fz < 9 && (zone || covered >= 5) ? 1 : 0;
      // and it fades in and out rather than switching
      this.coverK = lerp(this.coverK, under, 1 - Math.exp(-5 * dt));
      cu.uCover.value = this.coverK < 0.02 ? 0 : this.coverK > 0.98 ? 1 : this.coverK;
      cu.uOverR.value = zone && typeof zone.params?.radius === 'number' ? zone.params.radius : 7;
      cu.uLineR.value = 1.9;
    }
    this.sun.position.set(this.cam.x - 14, this.cam.z + 34, this.cam.y - 20);
    this.sun.target.position.set(this.cam.x, this.cam.z, this.cam.y);
    this.world.update(time);
    // soft-lock bracket: four corners that spin slowly round the locked target
    {
      if (!this.lockMark) {
        this.lockMark = new THREE.Group();
        // drawn on the ground and hidden by whatever stands on it, so it reads as a ring round the feet
        const m = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
        // two sizes, one for people and one for cars, with the same line thickness. The one for
        // people sits just outside a player's own coloured ring (which ends at 0.4), so the two
        // never share ground and cannot flicker against each other.
        for (const r of [0.44, 0.8]) {
          const set = new THREE.Group();
          for (let i = 0; i < 4; i++) set.add(new THREE.Mesh(new THREE.RingGeometry(r, r + 0.07, r > 0.5 ? 14 : 8, 1, i * Math.PI / 2 + 0.3, Math.PI / 2 - 0.6).rotateX(-Math.PI / 2), m));
          this.lockMark.add(set);
        }
        this.lockMark.rotation.y = Math.PI / 4;
        this.scene.add(this.lockMark);
      }
      const hc = sim.humanChar();
      const locked = hc && !hc.dead ? sim.lockPos(hc) : null;
      const lk = locked ?? (hc && !hc.dead ? sim.candPos(hc) : null);
      this.lockMark.visible = !!lk;
      if (lk && hc) {
        // The mark looks the same before and after the click: its colour is the target's
        // health, green when full through yellow to red when nearly gone. Once locked it turns.
        const isCar = locked ? hc.lockCar : hc.candCar;
        const t = lk as unknown as { hp: number; type?: number; kind?: number };
        const full = isCar ? CARS[t.type ?? 0].hp : t.kind === KIND_PED ? 40 : 100;
        const hf = Math.max(0, Math.min(1, t.hp / full));
        const mat = (this.lockMark.children[0].children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.color.setHSL(hf * 0.33, 0.95, 0.52); mat.opacity = 0.95;
        this.lockMark.position.set(lk.x, lk.z + 0.06, lk.y);
        this.lockMark.children[0].visible = !isCar; this.lockMark.children[1].visible = isCar;
        // the turn carries on from wherever the mark was resting when fire was pressed
        if (locked) this.lockMark.rotation.y += 1.6 * dt;
      }
    }
    const viewR = this.viewW * 1.5 + 14;
    const near = (x: number, y: number) => Math.abs(x - this.cam.x) < viewR && Math.abs(y - this.cam.y) < viewR;
    // while the roof overhead is dissolved, things standing on it would float over the player: hide them
    const cu = this.world.cut;
    const overhead = (x: number, y: number, z: number) => cu.uCover.value > 0.5 && z > this.cam.z + 1.4 && Math.hypot(x - cu.uFocus.value.x, y - cu.uFocus.value.z) < cu.uOverR.value;
    const humanIdx = sim.human;

    // cars
    const seenCars = new Set<number>();
    for (const car of sim.cars) {
      if (!near(car.x, car.y) || overhead(car.x, car.y, car.z)) continue;
      seenCars.add(car.id);
      let g = this.carMeshes.get(car.id);
      // (a respray changes the colour a car was built in: build it again)
      if (g && g.userData.color !== car.color && !car.dead) { this.drop(g); g = undefined; }
      if (!g) { g = this.makeCar(car); g.userData.color = car.color; this.carMeshes.set(car.id, g); }
      const x = lerp(car.px, car.x, alpha), y = lerp(car.py, car.y, alpha), z = lerp(car.pz, car.z, alpha);
      // a boat on the water rides a little low, rocks on the swell, and leaves a wake when it moves
      const afloat = !!CARS[car.type].boat && car.wet && !car.dead;
      g.position.set(x, z + (afloat ? -0.06 + Math.sin(time * 1.7 + car.id) * 0.025 : 0), y);
      g.rotation.set(0, -lerpAngle(car.ph, car.h, alpha), 0);
      if (afloat) {
        const bs = Math.hypot(car.vx, car.vy);
        if (bs > 1 && Math.random() < Math.min(0.9, bs * 0.12)) {
          const L2 = CARS[car.type].len / 2, sd = (Math.random() - 0.5) * CARS[car.type].wid;
          this.smoke.add({ x: x - Math.cos(car.h) * L2 - Math.sin(car.h) * sd, y: y - Math.sin(car.h) * L2 + Math.cos(car.h) * sd, z: z + 0.05, vx: -car.vx * 0.15 + (Math.random() - 0.5), vy: -car.vy * 0.15 + (Math.random() - 0.5), vz: 0.5, life: 0.7, max: 0.7, size: 0.22, color: 0xe8f6ff, grow: 0.6, grav: 2 });
        }
      }
      const body = g.userData.body as THREE.Group;
      const def0 = CARS[car.type];
      body.rotation.z = car.pitch;
      body.rotation.x = -car.roll;
      if (car.type === CAR_TANK || def0.mount) { const t = body.getObjectByName('turret'); if (t) t.rotation.y = -angDiffR(car.turret, lerpAngle(car.ph, car.h, alpha)); }
      const door = body.getObjectByName('door');
      if (door) {
        door.visible = car.door > 0.03 && !car.dead;
        if (door.visible) { door.position.z = car.doorSide * (CARS[car.type].wid / 2 + 0.03); door.rotation.y = car.doorSide * car.door * 1.15; }
      }
      const rot = body.getObjectByName('rotor');
      if (rot) {
        rot.rotation.y += car.rotor * dt * 34;
        const tr = body.getObjectByName('trotor'); if (tr) tr.rotation.z += car.rotor * dt * 50;
        const mark = g.getObjectByName('landmark');
        if (mark) {
          const flying = !car.grounded && !car.dead;
          mark.visible = flying;
          if (flying) { const gz = sim.world.surface(x, y, z + 0.2); mark.position.y = gz - z + 0.04; const sc = 1 + Math.min(1.2, (z - gz) * 0.12); mark.scale.set(sc, 1, sc); }
        }
      }
      const dp = car.dead ? -1 : sim.driverPlayer(car);
      // an open car shows who is driving it
      const drvM = body.getObjectByName('driver');
      if (drvM) {
        drvM.visible = !car.dead && (car.driver >= 0 || car.npc);
        if (drvM.visible) { const col = dp >= 0 ? sim.players[dp].color : 0x9aa5b1; if (drvM.userData.col !== col) { drvM.userData.col = col; (drvM.getObjectByName('shirt') as THREE.Mesh).material = this.mat(col); } }
      }
      const rider = body.getObjectByName('rider');
      if (rider) {
        rider.visible = !car.dead && (car.driver >= 0 || car.npc);
        if (rider.visible) {
          const col = dp >= 0 ? sim.players[dp].color : 0x9aa5b1;
          if (rider.userData.col !== col) { rider.userData.col = col; const m = this.mat(col); (rider.getObjectByName('shirt') as THREE.Mesh).material = m; (rider.getObjectByName('arms') as THREE.Mesh).material = m; }
        }
        // lean into the turn
        const turn = angDiffR(car.h, car.ph) * 60;
        const lean = rider.userData.lean = (rider.userData.lean ?? 0) + (Math.max(-0.5, Math.min(0.5, turn * 0.22 * Math.min(1, Math.hypot(car.vx, car.vy) / 4))) - (rider.userData.lean ?? 0)) * 0.2;
        body.rotation.x += lean;
      }
      // turn the body about its own middle, not about the road under it, so a roll does not dig it into the ground
      {
        const mid = 0.14 + CARS[car.type].hgt * 0.5;
        this.tmpV.set(0, mid, 0).applyEuler(body.rotation);
        body.position.set(-this.tmpV.x, mid - this.tmpV.y, -this.tmpV.z);
      }
      const def = CARS[car.type];
      if (car.sinkT > 0) { const s = Math.max(0.2, 1 - car.sinkT * 0.5); g.scale.set(s, s, s); }
      if (car.dead && !g.userData.burnt) {
        g.userData.burnt = true;
        body.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = this.mat(0x1c1c1c); });
      }
      if (car.siren) {
        const on = Math.floor(time * 6) % 2 === 0;
        const r = body.getObjectByName('sirenR'), b = body.getObjectByName('sirenB');
        if (r) r.visible = on;
        if (b) b.visible = !on;
      }
      // damage smoke and fire
      if (!car.dead && car.hp < def.hp * 0.4 && Math.random() < 0.25) this.smoke.add({ x: x + Math.cos(car.h) * def.len * 0.35, y: y + Math.sin(car.h) * def.len * 0.35, z: z + 0.6, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, vz: 1.2, life: 0.9, max: 0.9, size: 0.35, color: car.hp < def.hp * 0.2 ? 0x222222 : 0x8a8a8a, grow: 1.5, grav: 0 });
      if ((car.fireT >= 0 || (car.dead && car.deadT < 5)) && Math.random() < 0.7) this.fx.add({ x: x + (Math.random() - 0.5) * def.len * 0.7, y: y + (Math.random() - 0.5) * def.wid, z: z + 0.6, vx: 0, vy: 0, vz: 1.8, life: 0.35, max: 0.35, size: 0.5, color: Math.random() < 0.5 ? 0xff8a1f : 0xffc247, grow: 0.3, grav: 0 });
      if (car.skid && car.grounded && Math.hypot(car.vx, car.vy) > 2) {
        const bx = x - Math.cos(car.h) * def.len * 0.32, by = y - Math.sin(car.h) * def.len * 0.32;
        const ox = -Math.sin(car.h) * def.wid * 0.38, oy = Math.cos(car.h) * def.wid * 0.38;
        this.skid(bx + ox, by + oy, z); this.skid(bx - ox, by - oy, z);
      }
      if (car.skid && car.grounded && Math.random() < 0.5) this.smoke.add({ x: x - Math.cos(car.h) * def.len * 0.4, y: y - Math.sin(car.h) * def.len * 0.4, z: z + 0.1, vx: 0, vy: 0, vz: 0.4, life: 0.5, max: 0.5, size: 0.3, color: 0xd0d0d0, grow: 1.2, grav: 0 });
    }
    for (const [id, g] of this.carMeshes) if (!seenCars.has(id)) { this.drop(g); this.carMeshes.delete(id); }

    // characters
    const seenChars = new Set<number>();
    for (const c of sim.chars) {
      if (c.car >= 0 || (c.dead && c.deadT > 90) || !near(c.x, c.y) || overhead(c.x, c.y, c.z)) continue;
      const invisible = c.invisT > 0 && c.player !== humanIdx;
      if (invisible) continue;
      seenChars.add(c.id);
      let g = this.charMeshes.get(c.id);
      if (!g) { g = this.makeChar(c); this.charMeshes.set(c.id, g); }
      const x = lerp(c.px, c.x, alpha), y = lerp(c.py, c.y, alpha), z = lerp(c.pz, c.z, alpha);
      g.position.set(x, z, y);
      g.rotation.y = -c.h;
      const ud = g.userData;
      const inner = ud.inner as THREE.Group;
      if (c.dead) {
        inner.rotation.z = Math.PI / 2; inner.position.y = 0.12;
        const ring = g.getObjectByName('ring'); if (ring) ring.visible = false;
        const sl = g.getObjectByName('sil'); if (sl) sl.visible = false;
      } else {
        const sw = Math.sin(c.walk * 9) * 0.5 * Math.min(1, Math.hypot(c.vx, c.vy));
        // people of the city: sitting where they have settled, crouched in fright or beside somebody hurt
        const pa = c.kind === KIND_PED ? c.ai : null;
        const sit = !!pa && pa.mode === 'post' && pa.sit && !pa.back;
        const low = !!pa && (pa.mode === 'cower' || pa.kneel);
        const l1 = ud.l1 as THREE.Mesh, l2 = ud.l2 as THREE.Mesh;
        l1.position.x = sit ? 0.17 : sw * 0.16;
        l2.position.x = sit ? 0.17 : -sw * 0.16;
        l1.position.y = l2.position.y = sit ? 0.2 : 0.13;
        l1.rotation.z = l2.rotation.z = sit ? Math.PI / 2 : 0;
        if (pa) {
          const gun = inner.getObjectByName('gun'); if (gun) gun.visible = pa.mode === 'fight';
          const tw = g.getObjectByName('towel'); if (tw) tw.visible = sit;
        }
        // a roll tumbles the body forwards; otherwise it stands upright
        // knocked down while dazed, getting back up as it wears off
        const down = Math.min(1, Math.max(0, c.stunT) * 2.5);
        inner.rotation.z = c.rollT > 0 ? -(1 - c.rollT / 0.35) * Math.PI * 2 : down * 1.35;
        inner.position.y = c.rollT > 0 ? 0.18 : sit ? -0.15 : down * 0.1;
        // climbing into a car: duck down into the seat
        const duck = c.door === 4 ? 1 - Math.max(0, c.doorT) / 0.12 : 0;
        inner.scale.setScalar(1 - duck * 0.55);
        if (low) inner.scale.y = 0.6;
        const sl = g.getObjectByName('sil'); if (sl) sl.visible = c.player === humanIdx && this.hideT > 0.25;
        inner.visible = !(c.invulnT > 0 && Math.floor(time * 12) % 2 === 0);
        if (c.invisT > 0) inner.visible = Math.floor(time * 8) % 2 === 0;
      }
      if (c.burnT > 0 && !c.dead && Math.random() < 0.6) this.fx.add({ x, y, z: z + 0.5, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5, vz: 1.6, life: 0.3, max: 0.3, size: 0.4, color: 0xff9a2a, grow: 0.2, grav: 0 });
      if (c.ddT > 0 && !c.dead && Math.random() < 0.3) this.fx.add({ x, y, z: z + 0.9, vx: 0, vy: 0, vz: 0.5, life: 0.25, max: 0.25, size: 0.2, color: 0xff4fa0, grow: 0, grav: 0 });
    }
    for (const [id, g] of this.charMeshes) if (!seenChars.has(id)) { this.drop(g); this.charMeshes.delete(id); }

    // props that are sliding about
    for (const p of sim.props) if (p.moved) { p.moved = false; this.placeProp(p); }

    // pickups
    const seenPk = new Set<number>();
    for (const pk of sim.pickups) {
      if (!pk.active || !near(pk.x, pk.y)) continue;
      seenPk.add(pk.id);
      let m = this.pickupMeshes.get(pk.id);
      if (!m) {
        let im = this.icons.get(pk.type);
        if (!im) { const ic = PK_ICON[pk.type] ?? ['?', '#fff']; im = new THREE.MeshBasicMaterial({ map: iconTexture(ic[0], ic[1]) }); this.icons.set(pk.type, im); }
        m = new THREE.Mesh(this.box, im);
        m.scale.set(0.5, 0.12, 0.5);
        this.scene.add(m);
        this.pickupMeshes.set(pk.id, m);
      }
      // a car standing over a pickup would swallow it: it rises to hover above the roof instead
      let lift = 0;
      for (const car of sim.cars) {
        if (Math.abs(car.x - pk.x) > 2 || Math.abs(car.y - pk.y) > 2 || Math.abs(car.z - pk.z) > 0.8) continue;
        if (sim.pointInCar(car, pk.x, pk.y, 0.3)) { lift = Math.max(lift, car.z - pk.z + CARS[car.type].hgt + 0.4); }
      }
      const cur = m.userData.lift = (m.userData.lift ?? lift) + (lift - (m.userData.lift ?? lift)) * 0.2;
      m.position.set(pk.x, pk.z + 0.3 + cur + Math.sin(time * 3 + pk.id) * 0.07, pk.y);
      m.rotation.y = Math.sin(time * 1.5 + pk.id) * 0.5;
      const s = pk.type >= PT.CarMG ? 0.75 : 0.5;
      m.scale.set(s, 0.12, s);
    }
    for (const [id, m] of this.pickupMeshes) if (!seenPk.has(id)) { this.scene.remove(m); this.pickupMeshes.delete(id); }

    // projectiles
    let pi = 0;
    for (const p of sim.projs) {
      if (!near(p.x, p.y)) continue;
      const x = lerp(p.px, p.x, alpha), y = lerp(p.py, p.y, alpha), z = lerp(p.pz, p.z, alpha);
      if (p.k === PK_WATER) {
        // a fire engine's jet: a stream of pale droplets
        this.fx.add({ x, y, z, vx: p.vx * 0.25, vy: p.vy * 0.25, vz: 0.2, life: 0.14, max: 0.14, size: 0.22 + (0.55 - p.life) * 0.35, color: p.life > 0.3 ? 0xdff3ff : 0x9fd3f0, grow: 0.6, grav: 2 });
        continue;
      }
      if (p.k === PK_FLAME) {
        if (Math.random() < 0.8) this.fx.add({ x, y, z, vx: p.vx * 0.3, vy: p.vy * 0.3, vz: 0.4, life: 0.16, max: 0.16, size: 0.3 + (0.45 - p.life) * 1.1, color: p.life > 0.3 ? 0xffe08a : p.life > 0.15 ? 0xff9a2a : 0xff5a1a, grow: 0.4, grav: 0 });
        continue;
      }
      let m = this.projMeshes[pi];
      if (!m) { m = new THREE.Mesh(this.box, this.glowMat(0xffe38a)); this.scene.add(m); this.projMeshes[pi] = m; }
      pi++;
      m.visible = true;
      m.position.set(x, z, y);
      m.rotation.y = -Math.atan2(p.vy, p.vx);
      if (p.k === PK_BULLET) { m.scale.set(0.34, 0.05, 0.05); m.material = this.glowMat(0xffe38a); }
      else if (p.k === PK_ROCKET || p.k === PK_SHELL) {
        m.scale.set(0.4, 0.12, 0.12); m.material = this.glowMat(0xdddddd);
        this.fx.add({ x, y, z, vx: 0, vy: 0, vz: 0, life: 0.2, max: 0.2, size: 0.3, color: 0xff9a2a, grow: 0, grav: 0 });
        if (Math.random() < 0.6) this.smoke.add({ x, y, z, vx: 0, vy: 0, vz: 0.3, life: 0.5, max: 0.5, size: 0.25, color: 0xbbbbbb, grow: 1, grav: 0 });
      } else if (p.k === PK_GRENADE) { m.scale.set(0.16, 0.16, 0.16); m.material = this.glowMat(0x35502a); }
      else if (p.k === PK_MOLOTOV) { m.scale.set(0.14, 0.2, 0.14); m.material = this.glowMat(0xff8a1f); }
    }
    for (let i = pi; i < this.projMeshes.length; i++) this.projMeshes[i].visible = false;

    // ground hazards: fire, mines, oil
    let hi = 0;
    const haz = (x: number, y: number, z: number, r: number, color: number, op: number) => {
      let m = this.hazard[hi];
      if (!m) { m = new THREE.Mesh(this.discGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.scene.add(m); this.hazard[hi] = m; }
      hi++;
      m.visible = true;
      m.position.set(x, z + 0.03, y);
      m.scale.set(r, 1, r);
      const mm = m.material as THREE.MeshBasicMaterial;
      mm.color.setHex(color); mm.opacity = op;
    };
    for (const f of sim.fires) {
      if (!near(f.x, f.y)) continue;
      haz(f.x, f.y, f.z, f.r, 0x5a1a00, 0.5);
      for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, d = Math.random() * f.r; this.fx.add({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: f.z + 0.2, vx: 0, vy: 0, vz: 1.6, life: 0.35, max: 0.35, size: 0.45, color: Math.random() < 0.5 ? 0xff8a1f : 0xffc247, grow: 0.2, grav: 0 }); }
    }
    for (const m of sim.mines) if (near(m.x, m.y)) haz(m.x, m.y, m.z, 0.2, Math.floor(time * 4) % 2 ? 0xff2020 : 0x202020, 1);
    for (const o of sim.oils) if (near(o.x, o.y)) haz(o.x, o.y, o.z, 1.0, 0x0a0a0a, 0.75);
    for (let i = hi; i < this.hazard.length; i++) this.hazard[i].visible = false;

    for (const sk of this.skids) { sk.life -= dt; if (sk.life <= 0) sk.mesh.visible = false; }
    // decals fade
    for (const d of this.decals) { d.life -= dt; if (d.life < 4) (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, d.life / 4) * 0.8; }
    while (this.decals.length && this.decals[0].life <= 0) this.scene.remove(this.decals.shift()!.mesh);

    // electric arcs
    this.arcLife -= dt;
    if (this.arcLife > 0 && this.arcPts.length >= 6) {
      const v: number[] = [];
      const pts = this.arcPts;
      for (let i = 0; i + 5 < pts.length; i += 3) {
        const seg = 6;
        let px = pts[i], py = pts[i + 1], pz = pts[i + 2];
        for (let k = 1; k <= seg; k++) {
          const t = k / seg;
          const j = k === seg ? 0 : 0.18;
          const nx = lerp(pts[i], pts[i + 3], t) + (Math.random() - 0.5) * j * 2, ny = lerp(pts[i + 1], pts[i + 4], t) + (Math.random() - 0.5) * j * 2, nz = lerp(pts[i + 2], pts[i + 5], t) + (Math.random() - 0.5) * j;
          v.push(px, pz, py, nx, nz, ny);
          px = nx; py = ny; pz = nz;
        }
      }
      this.arcs.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      this.arcs.visible = true;
    } else this.arcs.visible = false;

    if (this.flashT > 0) { this.flashT -= dt; this.flash.intensity = Math.max(0, (this.flashT / 0.18) * 60); }
    this.fx.update(dt, this.camera.quaternion);
    this.smoke.update(dt, this.camera.quaternion);
    this.three.render(this.scene, this.camera);
  }

  /**
   * World direction (sim angle) from a point to where a screen position falls on
   * the ground at that point's height. This is what lets the mouse aim under any camera.
   */
  aimAngle(px: number, py: number, fromX: number, fromY: number, height: number): number {
    const v = this.ray.set((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1, 0.5).unproject(this.camera);
    const cp = this.camera.position;
    const dx = v.x - cp.x, dy = v.y - cp.y, dz = v.z - cp.z;
    if (dy > -1e-4) return Math.atan2(dz, dx); // cursor above the horizon: aim along the ray
    const t = (height - cp.y) / dy;
    return Math.atan2(cp.z + dz * t - fromY, cp.x + dx * t - fromX);
  }

  /** Where a screen position falls on the ground at a given height. False if it misses (above the horizon). */
  groundPoint(px: number, py: number, height: number, out: { x: number; y: number }): boolean {
    const v = this.ray.set((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1, 0.5).unproject(this.camera);
    const cp = this.camera.position;
    const dy = v.y - cp.y;
    if (dy > -1e-4) return false;
    const t = (height - cp.y) / dy;
    out.x = cp.x + (v.x - cp.x) * t; out.y = cp.z + (v.z - cp.z) * t;
    return true;
  }

  /** Project a sim position to screen pixels. Returns false if the point is behind the camera. */
  project(x: number, y: number, z: number, out: { x: number; y: number }): boolean {
    const v = this.dummy.position.set(x, z, y).project(this.camera);
    out.x = (v.x * 0.5 + 0.5) * window.innerWidth;
    out.y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    return v.z < 1;
  }

  dispose() {
    this.three.dispose();
  }
}

