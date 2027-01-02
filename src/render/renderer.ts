// Three.js view of the simulation: the world's meshes, a chase camera that eases round behind
// the player and rises with speed, and everything in the world drawn with the models of the art
// direction (src/render/art): vehicles (cars.ts), people (chars.ts), street props (props.ts),
// pickups and shots (items.ts), effects (effects.ts).
import { NEAR } from './near';
import { LOOK } from './basantapur/crowd';
import { World, Shape } from '../sim/world';
import { SIZE } from '../sim/tuning';
import * as THREE from 'three';
import type { Sim } from '../sim/sim';
import { CARS } from '../sim/data/vehicles';
import { Ev, KIND_PED, TEAMS } from '../sim/defs';
import { Wp } from '../sim/data/weapons';
import { buildWorld, WorldMeshes } from './worldmesh';
import { findFlicker, describe } from './flicker';
import { Models } from './models';
import { Cars } from './cars';
import { PropViews } from './props';
import { Items } from './items';
import { makeCharArt, dropCharArt, poseChar, shotBy } from './chars';
import { Effects } from './effects';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}


/** Where the roof overhead is sampled: the player's spot and a ring 1.3 blocks out. */
const COVER_PTS = [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [0.92, 0.92], [-0.92, 0.92], [0.92, -0.92], [-0.92, -0.92]];
/** Chase camera tilts to try, lowest first, when looking for a clear view of the player. */
const TILTS = [0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22, 0.14];

// the sun: the way its light travels, the two directions across its shadow map, and how far off it stands
const SUN_F = new THREE.Vector3(14, -34, 20).normalize(), SUN_R = new THREE.Vector3().crossVectors(SUN_F, new THREE.Vector3(0, 1, 0)).normalize(), SUN_U = new THREE.Vector3().crossVectors(SUN_R, SUN_F).normalize();
const SUN_D = Math.hypot(14, 34, 20), SUN_T = new THREE.Vector3();
/** People and cars are four-fifths the size they were (sim/tuning.ts SIZE): the camera comes in by as much, so they are the size on screen they always were and the ground is a quarter bigger round them. */
const CAM_IN = 0.8;
/** (scratch, for finding what the camera sees of the ground) */
const VIEW_V = new THREE.Vector3();

export class Renderer {
  /** Where a character's shots start in the simulation (the middle of the body, at head height), and how far from there the end of the barrel they are drawn holding is. */
  private gunAt = new THREE.Vector3(); private gunOff = new THREE.Vector3();
  private gunOffset(id: number): boolean {
    const c = this.sim.charMap.get(id), g = this.charMeshes.get(id);
    if (!c || !g || c.dead || c.car >= 0 || !g.visible) return false;
    const fig = g.userData.fig as { muzzleWorld(out: THREE.Vector3): boolean } | undefined;
    if (!fig || !fig.muzzleWorld(this.gunOff)) return false;
    this.gunAt.set(c.x + Math.cos(c.h) * 0.32 * SIZE, c.z + 0.5, c.y + Math.sin(c.h) * 0.32 * SIZE);
    this.gunOff.sub(this.gunAt);
    // (a pose caught half way through something else is not to throw a shot wide)
    return this.gunOff.length() < 0.6;
  }
  three: THREE.WebGLRenderer;
  /** A camera set by hand from the console (window.__game.renderer.debugCam = { x, y, h, tilt }): where it looks, how far off it is, and how far it leans from straight down. */
  debugCam: { x: number; y: number; h: number; tilt?: number; /** the height looked at (the ground is at the map's ground level, not 0) */ z?: number } | null = null;
  scene = new THREE.Scene();
  /** Builds the vehicle and people models, and owns the shared box and materials. */
  models = new Models();
  camera: THREE.PerspectiveCamera;
  world: WorldMeshes;
  private sun: THREE.DirectionalLight;
  /** The vehicles in view (cars.ts), and the pools their pieces are drawn through. */
  private cars = new Cars(this.scene);
  private frustum = new THREE.Frustum(); private projView = new THREE.Matrix4(); private sphere = new THREE.Sphere();
  private charMeshes = new Map<number, THREE.Group>();
  /** Pickups, shots in flight, mines and oil (items.ts). */
  private items = new Items(this.scene);
  /** Everything that flashes, burns, smokes, flies off or marks the ground (effects.ts). */
  private effects: Effects;
  /** The path a thrown weapon would take, shown while one is in hand (x, y, z triples; empty for none), and whether its end is too close to the thrower. */
  throwPts: number[] = []; throwClose = false;
  private zoneMeshes: { ring: THREE.Mesh; disc: THREE.Mesh }[] = [];
  private throwLine: THREE.Line | null = null; private throwRing: THREE.Mesh | null = null;
  cam = { x: 64, y: 64, z: 3, h: 16, shake: 0, yaw: -Math.PI / 2 };
  private recentreT = 0;
  /** Coming down to the player at the start of a match: 1 is high above, 0 is where the camera belongs. It stays up while `aloft`. */
  arrive = 0; aloft = false;
  private coverK = 0;
  /** Bracket drawn round the human player's locked target. */
  private lockMark!: THREE.Group;
  /** Chase camera tilt in radians from straight down: it steepens towards top-down while a building hides the player. */
  private tilt = 0.7; private tiltWant = 0.7; private tiltV = 0; private tiltClearT = 0; private hideT = 0;
  /** Player-adjustable multipliers for camera turn speed, distance and shake. */
  tune = { turn: 1, dist: 1, shake: 1 };
  private yawRate = 0;
  private lookX = 0;
  private lookY = 0;
  private ray = new THREE.Vector3();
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
    this.world = buildWorld(sim.map, false); // (a patch at a time, as the camera comes to it: see render below)
    this.scene.add(this.world.group);
    this.effects = new Effects(this.scene, this.world.water.position.y);
    this.props.build(sim.props);
    this.resize();
  }

  /** Street props, whole and broken (props.ts). */
  private props = new PropViews(this.scene);

  /** Anything on the map that would flicker, two surfaces sharing a plane (flicker.ts). Empty means clean. tests/flicker.test.ts looks at everything else too. */
  zcheckModels(): string[] { return describe(findFlicker(this.world.group)); }

  /** Point the view at a new match and drop everything from the old one. */
  reset(sim: Sim) {
    this.sim = sim;
    this.cars.clear();
    for (const g of this.charMeshes.values()) dropCharArt(g, this.scene);
    this.items.clear();
    this.charMeshes.clear();
    this.effects.clear();
    this.world.mend();
    this.props.build(sim.props);
  }

  /** How finely to draw: 2 full, 1 three quarters of the resolution, 0 six tenths and no shadows. For slower machines and phones. */
  quality = 2;
  setQuality(q: number) {
    q = Math.max(0, Math.min(2, q | 0));
    if (q === this.quality) return;
    this.quality = q;
    this.three.setPixelRatio(Math.min(window.devicePixelRatio, 2) * [0.6, 0.75, 1][q]);
    this.three.shadowMap.enabled = q > 0;
    // (materials compiled with shadows have to be compiled again without, and the other way)
    const again = (o: THREE.Object3D) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(m)) m.forEach(x => (x.needsUpdate = true)); else if (m) m.needsUpdate = true; };
    this.scene.traverse(again); this.world.unseen(again);
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.three.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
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
        // (and anything else that is solid there: sloping ground, a diagonal wall, a free-form house; a grate or a pane of glass still does not count)
        if ((sh >= Shape.Slope || (w.sN !== null && sh !== Shape.Grate && sh !== Shape.Glass)) && w.solidAt(qx, qy, qz)) return false;
      }
    }
    return true;
  }

  /** Put the camera behind this place at once, with nothing left of where it was. */
  snap(x: number, y: number, z: number, h: number) {
    Object.assign(this.cam, { x, y, z, h: 12.8 * CAM_IN * this.tune.dist * (window.innerHeight < 520 ? 0.8 : 1), yaw: h, shake: 0 });
    this.yawRate = this.lookX = this.lookY = this.tiltV = this.recentreT = 0;
  }
  /** Swing the chase camera round behind the player straight away. */
  recentre() {
    this.recentreT = 0.35;
  }

  // -------------------------------------------------------------- effects
  /** Each event of the simulation: what it does to the view and to the people in it here, how it looks in effects.ts. */
  handleEvents(events: Ev[]) {
    for (const e of events) {
      switch (e.t) {
        case 'shot':
          if (Math.hypot(e.x - this.cam.x, e.y - this.cam.y) < 1.2) this.cam.shake = Math.max(this.cam.shake, e.wp === Wp.Rocket ? 0.22 : e.wp === Wp.Shotgun ? 0.16 : e.wp === Wp.SMG ? 0.05 : e.wp === Wp.Pistol ? 0.06 : 0);
          { // whoever fired it kicks back (a player by their number, anybody else by standing where the shot came from)
            let who: number | undefined, best = 0.9;
            for (const c of this.sim.chars) { if (c.car >= 0 || c.dead) continue; if (e.seat !== undefined) { if (c.player === e.seat) { who = c.id; break; } continue; } const d = Math.hypot(c.x - e.x, c.y - e.y) + Math.abs(c.z - e.z + 0.5); if (d < best) { best = d; who = c.id; } }
            const g = who !== undefined ? this.charMeshes.get(who) : undefined; if (g) shotBy(g);
          }
          break;
        case 'boom':
          if (e.r > 1.5) this.cam.shake = Math.max(this.cam.shake, Math.max(0, 1 - Math.hypot(e.x - this.cam.x, e.y - this.cam.y) / 16) * 0.5);
          break;
        case 'crash':
          if (Math.hypot(e.x - this.cam.x, e.y - this.cam.y) < 2.5) this.cam.shake = Math.max(this.cam.shake, Math.min(0.4, e.v * 0.035));
          break;
        case 'prop': this.props.dirty = true; break;
        case 'break': this.world.onBreak(e); break;
      }
      // (things far out of sight are not shown: an effect nobody can see would only use up the caps)
      const at = e as { x?: number; y?: number };
      if (at.x !== undefined && at.y !== undefined && e.t !== 'break' && (Math.abs(at.x - this.cam.x) > this.viewW * 1.5 + 14 || Math.abs(at.y - this.cam.y) > this.viewW * 1.5 + 14)) continue;
      // (the flash of a shot is at the end of the barrel that fired it)
      if (e.t === 'shot') {
        let who = -1;
        for (const c of this.sim.chars) { if (c.dead || c.car >= 0 || Math.abs(c.x - e.x) > 0.6 || Math.abs(c.y - e.y) > 0.6) continue; if (Math.hypot(c.x + Math.cos(c.h) * 0.32 * SIZE - e.x, c.y + Math.sin(c.h) * 0.32 * SIZE - e.y) < 0.08) { who = c.id; break; } }
        if (who >= 0 && this.gunOffset(who)) { this.effects.event({ ...e, x: e.x + this.gunOff.x, y: e.y + this.gunOff.z, z: e.z + this.gunOff.y }, this.sim, this.cars); continue; }
      }
      this.effects.event(e, this.sim, this.cars);
    }
  }

  /** Extra camera shake requested from outside (for example when the player is hurt). */
  shake(amount: number) {
    this.cam.shake = Math.max(this.cam.shake, amount);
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
      const th = (focus.inCar ? 14.7 + Math.min(10.9, sp * 0.9) + (focus.flying ? 7 : 0) : 12.8) * CAM_IN * this.tune.dist * (window.innerHeight < 520 ? 0.8 : 1); // (closer on a phone's short screen, where everything is drawn small)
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
      const base = this.cam.h * 1.15;
      if (!this.aloft) this.arrive = Math.max(0, this.arrive - dt / 1.7);
      // (quick at first and gently at the end, with a slight turn on the way down)
      const up = this.arrive ** 2.6, yaw = this.cam.yaw + up * 0.45, dist = base * (1 + up * 1.9);
      const fx = Math.cos(yaw), fy = Math.sin(yaw);
      // If a building stands between the camera and the player, swing up towards top-down
      // until the player is in view, and come back down once the lower angle has been clear a while.
      if (focus) {
        let want = TILTS[TILTS.length - 1];
        for (const t of TILTS) if (this.sees(sim.world, focus.x, focus.y, focus.z, fx, fy, base, t)) { want = t; break; }
        // Up: as soon as the view is blocked, the aim goes to the angle that clears it. Down: only
        // once a lower angle has been clear for half a second, and then the aim drifts down steadily
        // rather than a notch at a time, so passing a row of houses does not pump the view.
        const rising = want < this.tiltWant - 0.005;
        if (rising) { this.tiltWant = want; this.tiltClearT = 0; }
        else if (want > this.tiltWant + 0.005) {
          this.tiltClearT += dt;
          if (this.tiltClearT > 0.5) this.tiltWant = Math.min(want, this.tiltWant + 0.45 * dt);
        } else this.tiltClearT = 0;
        // The view itself follows the aim like a weight on a spring with no bounce: it eases
        // out of rest and eases in to the new angle, instead of lurching off at full speed.
        const k = this.tiltWant < this.tilt ? 26 : 12, step = Math.min(dt, 0.05);
        this.tiltV += (k * (this.tiltWant - this.tilt) - 2 * Math.sqrt(k) * this.tiltV) * step;
        this.tilt = Math.max(TILTS[TILTS.length - 1], Math.min(TILTS[0], this.tilt + this.tiltV * step));
        // how long the player's body has been out of sight at the angle the camera is actually at
        this.hideT = focus.inCar || this.sees(sim.world, focus.x, focus.y, focus.z, fx, fy, base, this.tilt) ? 0 : this.hideT + dt;
      }
      const tilt = this.tilt; // radians away from straight down
      // keep the player close to the middle of the screen, with only a slight bias to the
      // road ahead, so what is behind them is visible too
      const ax = this.cam.x + fx * dist * 0.06 + sx, ay = this.cam.y + fy * dist * 0.06 + sy;
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(ax - fx * dist * Math.sin(tilt), this.cam.z + dist * Math.cos(tilt), ay - fy * dist * Math.sin(tilt));
      this.camera.lookAt(ax, this.cam.z, ay);
    }
    // (for looking a map over while it is being made: a camera set by hand, straight down or leaning)
    if (this.debugCam) { const d = this.debugCam, t = d.tilt ?? 0; this.camera.up.set(0, t ? 1 : 0, t ? 0 : -1); const dz = d.z ?? 0; this.camera.position.set(d.x, dz + d.h * Math.cos(t), d.y + d.h * Math.sin(t)); this.camera.lookAt(d.x, dz, d.y); }
    this.viewW = 2 * this.cam.h * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect;
    // Only the patches of the map the camera looks at are in the picture (worldmesh.ts): the stretch of ground between the four
    // corners of the view, each followed down to the ground, or as far as anything can be made out where it looks over the horizon.
    {
      const c = this.camera, g = Math.min(this.cam.z, sim.world.ground), p = c.position, v = VIEW_V, REACH = 200;
      c.updateMatrixWorld();
      let x0 = p.x, x1 = p.x, y0 = p.z, y1 = p.z;
      for (let k = 0; k < 4; k++) {
        v.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, 0.5).unproject(c).sub(p);
        const flat = Math.hypot(v.x, v.z) || 1e-9, t = Math.min(v.y < -1e-6 ? (g - p.y) / v.y : Infinity, REACH / flat);
        const x = p.x + v.x * t, y = p.z + v.z * t;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      this.world.view(x0, y0, x1, y1);
    }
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
    // The shadow map follows the camera. Moved freely, its grid of dots slides under the world and every shadow edge is
    // sampled afresh each frame, which shows as a flicker along edges and at corners. So it moves only in whole dots:
    // the point it looks at is rounded, across and up as the sun sees it, to the size of one dot of the map.
    {
      const sc = this.sun.shadow.camera, dot = (sc.right - sc.left) / this.sun.shadow.mapSize.x;
      const f = SUN_F, r = SUN_R, u = SUN_U, t = SUN_T.set(this.cam.x, this.cam.z, this.cam.y);
      const a = t.dot(r), b2 = t.dot(u);
      t.addScaledVector(r, Math.round(a / dot) * dot - a).addScaledVector(u, Math.round(b2 / dot) * dot - b2);
      this.sun.target.position.copy(t);
      this.sun.position.copy(t).addScaledVector(f, -SUN_D);
    }
    LOOK.x = this.cam.x; LOOK.y = this.cam.y; LOOK.frame++; if (this.debugCam) { LOOK.x = this.debugCam.x; LOOK.y = this.debugCam.y; }
    NEAR.length = 0; for (const c of sim.chars) if (!c.dead) NEAR.push({ x: c.x, y: c.y, z: c.z });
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
    this.camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.projView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.cars.begin();
    for (const car of sim.cars) {
      if (!near(car.x, car.y) || overhead(car.x, car.y, car.z)) continue;
      const x = lerp(car.px, car.x, alpha), y = lerp(car.py, car.y, alpha), z = lerp(car.pz, car.z, alpha);
      const def = CARS[car.type];
      // (not posed or drawn when it is well outside the picture; the margin is for its shadow)
      this.sphere.center.set(x, z + 0.5, y); this.sphere.radius = def.len / 2 + 2.5;
      const shown = this.frustum.intersectsSphere(this.sphere);
      const view = this.cars.pose(car, sim, x, y, z, lerpAngle(car.ph, car.h, alpha), dt, time, shown);
      if (shown && dt > 0) this.effects.car(car, view, sim, x, y, z, dt);
    }
    this.cars.end(dt);

    // characters
    const seenChars = new Set<number>();
    for (const c of sim.chars) {
      if (c.car >= 0 || (c.dead && c.deadT > 90) || !near(c.x, c.y) || overhead(c.x, c.y, c.z)) continue;
      seenChars.add(c.id);
      let g = this.charMeshes.get(c.id);
      if (g && g.userData.key !== c.color + c.kind * 16777216) { dropCharArt(g, this.scene); g = undefined; } // (a change of colour or of kind: dressed again)
      if (!g) { g = makeCharArt(c, this.models, this.scene); g.userData.key = c.color + c.kind * 16777216; this.charMeshes.set(c.id, g); }
      const x = lerp(c.px, c.x, alpha), y = lerp(c.py, c.y, alpha), z = lerp(c.pz, c.z, alpha);
      g.position.set(x, z, y);
      g.rotation.y = -c.h;
      poseChar(c, g, dt, time, c.player === humanIdx, this.hideT > 0.25, Math.hypot(x - this.cam.x, y - this.cam.y) > 14, id => (id >= 0 ? sim.players[id] && sim.chars.find(o => o.player === id) : undefined));
      if (dt > 0) this.effects.person(c, x, y, z, dt);
    }
    for (const [id, g] of this.charMeshes) if (!seenChars.has(id)) { dropCharArt(g, this.scene); this.charMeshes.delete(id); }

    // props that are sliding about
    for (const p of sim.props) if (p.moved) { p.moved = false; this.props.dirty = true; }
    this.props.update(sim.props, sim.world, this.cam.x, this.cam.y, viewR);

    // pickups
    this.items.drawPickups(sim, near, time);

    // projectiles: the body of each (a flame or a jet of water has none), and what it leaves behind it
    this.items.begin();
    for (const p of sim.projs) {
      if (!near(p.x, p.y)) continue;
      let x = lerp(p.px, p.x, alpha), y = lerp(p.py, p.y, alpha), z = lerp(p.pz, p.z, alpha);
      // (a shot is drawn leaving the gun that fired it, and comes on to its true line over its first three blocks)
      if (p.srcCar < 0 && this.gunOffset(p.src)) { const k = Math.max(0, 1 - Math.hypot(x - this.gunAt.x, y - this.gunAt.z) / 3); x += this.gunOff.x * k; y += this.gunOff.z * k; z += this.gunOff.y * k; }
      this.items.shot(p, x, y, z, time);
      if (dt > 0 && !p.rest) this.effects.shot(p, x, y, z, dt);
    }
    // on the ground: fire, mines, oil
    for (const f of sim.fires) if (near(f.x, f.y) && dt > 0) this.effects.patch(f.x, f.y, f.z, f.r, dt);
    for (const m of sim.mines) if (near(m.x, m.y)) this.items.mine(m.x, m.y, m.z);
    for (const o of sim.oils) if (near(o.x, o.y)) this.items.oil(o.x, o.y, o.z);
    this.items.end(time);

    // capture zones: a ring on the ground in the colour of the team that holds it, and inside it a disc that grows as it is taken
    {
      const zs = sim.zones;
      while (this.zoneMeshes.length < zs.length) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = disc.rotation.x = -Math.PI / 2;
        this.scene.add(ring, disc); this.zoneMeshes.push({ ring, disc });
      }
      this.zoneMeshes.forEach((m, i) => {
        const z = zs[i];
        m.ring.visible = m.disc.visible = !!z;
        if (!z) return;
        m.ring.position.set(z.x, z.z + 0.05, z.y); m.ring.scale.setScalar(z.r);
        (m.ring.material as THREE.MeshBasicMaterial).color.setHex(z.owner >= 0 ? TEAMS[z.owner].colors[0] : 0xd0d4da);
        const k = Math.abs(z.prog);
        m.disc.visible = k > 0.02;
        m.disc.position.set(z.x, z.z + 0.04, z.y); m.disc.scale.setScalar(Math.max(0.01, z.r * k));
        (m.disc.material as THREE.MeshBasicMaterial).color.setHex(TEAMS[z.prog >= 0 ? 0 : 1].colors[0]);
      });
    }

    // where a thrown weapon would land: a line through the air and a ring on the ground
    {
      const pts = this.throwPts, n = pts.length / 3;
      if (!this.throwLine) {
        this.throwLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false }));
        this.throwLine.frustumCulled = false; this.throwLine.renderOrder = 5; this.scene.add(this.throwLine);
        this.throwRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }));
        this.throwRing.rotation.x = -Math.PI / 2; this.throwRing.renderOrder = 5; this.scene.add(this.throwRing);
      }
      this.throwLine.visible = this.throwRing!.visible = n >= 2;
      if (n >= 2) {
        const v = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { v[i * 3] = pts[i * 3]; v[i * 3 + 1] = pts[i * 3 + 2]; v[i * 3 + 2] = pts[i * 3 + 1]; }
        this.throwLine.geometry.setAttribute('position', new THREE.BufferAttribute(v, 3));
        const col = this.throwClose ? 0xff4a3d : 0x7be36b;
        (this.throwLine.material as THREE.LineBasicMaterial).color.setHex(col); (this.throwRing!.material as THREE.MeshBasicMaterial).color.setHex(col);
        this.throwRing!.position.set(pts[n * 3 - 3], pts[n * 3 - 1] + 0.04, pts[n * 3 - 2]);
      }
    }

    this.effects.update(dt, this.camera);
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

