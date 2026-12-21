// A person at the new level of detail, and every pose they take (docs/ART_DIRECTION.md
// sections 6 and 7). Fifteen pieces hung on joints. Nothing is read from a file: a pose is a
// handful of joint angles worked out each frame from what the person is doing, and the legs
// follow the way they are moving while the chest and arms follow the way they are aiming.
//
// Forward is +x, up is +y, and the person's right is +z, as in src/render/models.ts.
import * as THREE from 'three';
import { Build, SOLID, DEG, clamp, lerp, smooth, ease, angDiff } from './shapes';
import { PAL } from './palette';

export type Weapon = 'none' | 'pistol' | 'smg' | 'shotgun' | 'rocket' | 'molotov' | 'grenade' | 'flamer' | 'electro';
export type Hat = '' | 'cap' | 'hard' | 'sun' | 'helmet' | 'officer' | 'band';

export interface Look {
  top: number; legs: number; skin: number; hair: number; shoes?: number;
  /** Bare forearms and bare shins. */
  shortSleeves?: boolean; shorts?: boolean;
  /** The dark panel front and back that marks a player. */
  vest?: boolean;
  hat?: Hat; hatCol?: number;
  item?: '' | 'case' | 'pack' | 'camera' | 'tools' | 'board' | 'bag' | 'clip' | 'float'; itemCol?: number;
  /** A pale band round the chest (emergency crews), a white collar, a badge on the chest. */
  stripe?: number; collar?: boolean; badge?: boolean;
  /** A long coat over the hips in this colour; an apron down the front in this colour; the bib and straps of overalls (in the colour of the legs). */
  coat?: number; apron?: number; bib?: boolean;
  weapon?: Weapon;
}

/** What a person is doing, as the simulation would say it. The figure reads this every frame. */
export interface FigState {
  /** Ground speed in blocks a second, and the way they are moving against the way they face (radians, positive to their right). */
  speed: number; moveA: number;
  sprint: boolean; air: boolean;
  /** Seconds left in a roll (it lasts 0.35), and its direction against the way they face. */
  rollT: number; rollA: number;
  /** Knocked down: 0 on their feet to 1 flat, and the way they were thrown. */
  down: number; downA: number;
  dead: boolean; deadPose: number;
  swim: boolean;
  /** How far through a reload, 0 to 1, or -1 when not reloading. */
  reload: number;
  throwReady: boolean; cower: boolean; flee: boolean;
  /** A short stride and a stoop, for the old. */
  stoop: number;
  /** Riding: 0 not, 1 astride a motorbike and leaning to the bars, 2 sitting up on a bicycle with the feet going round, 3 sitting upright in a seat with the feet out in front. */
  seat: number;
  /** Where the right hand holds on while riding, measured from the rider's own feet (the left hand mirrors it). */
  grip: [number, number, number] | null;
  /** How the legs are bent when sitting in a seat (riding 3): thigh forward and knee, in degrees. */
  legs: [number, number] | null;
  /**
   * Something particular they are doing, on top of how they are moving (docs/ART_REMAINING.md 4.2):
   * winded after a sprint; on a ladder; climbing out of water; on fire; a camera raised at trouble (gawk); a hand at the ear
   * (report); kneeling over somebody hurt (help); bending to their work; a guard's hand at the hip; pushing a skateboard;
   * reaching for a car door; hauling a driver out; ducking into a car; balancing on a moving car's roof; diving at somebody.
   */
  act: '' | 'winded' | 'ladder' | 'mantle' | 'burn' | 'gawk' | 'report' | 'help' | 'work' | 'guard' | 'skate' | 'door' | 'drag' | 'getin' | 'roof' | 'tackle' | 'arrest';
  /** How fast they are falling, blocks a second (0 when not). */
  fallV: number;
}

const P = 0.3;                 // the height the body turns about when it falls or rolls
const HIP = 0.32, WAIST = 0.34;
const THIGH = 0.14, SHIN = 0.18; // (the shin's length includes the foot under it)
const UPPER = 0.15, FORE = 0.15;
const SIDE = [-1, 1];          // left, right
const DOWN = new THREE.Vector3(0, -1, 0);

interface Pose { th: number[]; kn: number[]; ap: number[]; ai: number[]; ao: number[]; el: number[]; chP: number; chY: number; hdP: number; hdY: number }
type Part = { th?: number[]; kn?: number[]; ap?: number[]; ai?: number[]; ao?: number[]; el?: number[]; chP?: number; chY?: number; hdP?: number; hdY?: number };
/** Move a pose towards another by a weight. Angles in the target are in degrees. */
function over(p: Pose, t: Part, w: number) {
  if (w <= 0.001) return;
  for (const k of ['th', 'kn', 'ap', 'ai', 'ao', 'el'] as const) { const a = t[k]; if (a) { p[k][0] = lerp(p[k][0], a[0] * DEG, w); p[k][1] = lerp(p[k][1], a[1] * DEG, w); } }
  for (const k of ['chP', 'chY', 'hdP', 'hdY'] as const) { const a = t[k]; if (a !== undefined) p[k] = lerp(p[k], a * DEG, w); }
}

const ACTS = ['arrest', 'winded', 'ladder', 'mantle', 'burn', 'gawk', 'report', 'help', 'work', 'guard', 'skate', 'door', 'drag', 'getin', 'roof', 'tackle'];

/** Where each weapon is held (from the waist, in the chest's own frame), where each hand goes on it, and how hard it kicks. */
const HOLD: Record<string, { at: [number, number, number]; r: [number, number, number]; l: [number, number, number] | null; kick: number; rock: number; back: number }> = {
  pistol: { at: [0.3, 0.17, 0.1], r: [-0.01, -0.03, 0], l: null, kick: 0.035, rock: 2, back: 0.09 },
  smg: { at: [0.22, 0.12, 0.09], r: [-0.03, -0.03, 0], l: [0.1, -0.02, 0], kick: 0.02, rock: 1, back: 0.07 },
  shotgun: { at: [0.2, 0.12, 0.09], r: [-0.04, -0.03, 0], l: [0.16, -0.02, 0], kick: 0.07, rock: 6, back: 0.18 },
  // (neither kicks: a flamer and an electro gun are held low in two hands and leaned into)
  flamer: { at: [0.2, 0.07, 0.1], r: [-0.05, -0.03, 0], l: [0.12, -0.03, 0], kick: 0, rock: 0, back: 0.1 },
  electro: { at: [0.22, 0.12, 0.09], r: [-0.04, -0.035, 0], l: [0.09, -0.03, 0], kick: 0, rock: 0, back: 0.1 },
  rocket: { at: [0.06, 0.25, 0.17], r: [0.1, -0.07, 0], l: [0.17, -0.07, -0.06], kick: 0.08, rock: 5, back: 0.18 },
};

/** How far the end of each gun's barrel is from where it is held, along the gun. */
const TIP: Partial<Record<Weapon, number>> = { pistol: 0.13, smg: 0.25, shotgun: 0.32, rocket: 0.25, flamer: 0.28, electro: 0.24 };
function weaponMesh(w: Weapon, mat: THREE.Material): THREE.Mesh | null {
  const b = new Build(), G = PAL.gun, L = PAL.gunLight;
  switch (w) {
    case 'pistol': b.box(0.16, 0.05, 0.045, 0.05, 0.02, 0, G).box(0.045, 0.08, 0.04, 0, -0.02, 0, G).box(0.1, 0.015, 0.03, 0.06, 0.052, 0, L); break;
    case 'smg': b.box(0.24, 0.07, 0.055, 0.06, 0.02, 0, G).box(0.045, 0.1, 0.04, 0.07, -0.06, 0, L).box(0.08, 0.03, 0.03, 0.21, 0.03, 0, L).box(0.08, 0.05, 0.04, -0.09, 0.02, 0, G); break;
    case 'shotgun': b.box(0.4, 0.045, 0.045, 0.12, 0.03, 0, G).box(0.14, 0.08, 0.05, -0.12, 0.005, 0, 0x5a3b24).box(0.1, 0.055, 0.06, 0.18, 0.015, 0, L); break;
    case 'rocket': b.prism(6, 0.11, 0.46, 0, 0, 0, 0x4b5320, { rz: -Math.PI / 2 }).prism(6, 0.15, 0.06, -0.25, 0, 0, 0x2b2f17, { rz: -Math.PI / 2 }).prism(6, 0.125, 0.05, 0.22, 0, 0, G, { rz: -Math.PI / 2 }).box(0.05, 0.05, 0.03, 0.06, 0.07, 0, L); break;
    // a fat tube with a nozzle and a small red tank slung under it
    case 'flamer': b.prism(6, 0.075, 0.3, 0.04, 0.01, 0, G, { rz: -Math.PI / 2 }).prism(6, 0.05, 0.1, 0.23, 0.01, 0, L, { rz: -Math.PI / 2 }).prism(6, 0.085, 0.16, -0.02, -0.075, 0, 0xc0392b, { rz: -Math.PI / 2 }).box(0.04, 0.07, 0.04, -0.06, -0.03, 0, L); break;
    // a stubby blue body, a brass coil round it, two prongs at the front
    case 'electro': b.box(0.2, 0.085, 0.07, 0.03, 0.01, 0, 0x2f5f8a).box(0.035, 0.1, 0.085, 0.02, 0.01, 0, PAL.brass).box(0.035, 0.1, 0.085, 0.08, 0.01, 0, PAL.brass).box(0.11, 0.022, 0.022, 0.18, 0.04, 0, L).box(0.11, 0.022, 0.022, 0.18, -0.02, 0, L).box(0.045, 0.09, 0.04, -0.03, -0.065, 0, G); break;
    case 'molotov': b.prism(6, 0.06, 0.1, 0, 0, 0, 0x6e5a3a).box(0.03, 0.045, 0.03, 0, 0.07, 0, 0xf5f1e6); break;
    case 'grenade': b.prism(6, 0.08, 0.08, 0, 0, 0, 0x35502a).box(0.035, 0.03, 0.035, 0, 0.05, 0, L); break;
    default: return null;
  }
  return b.mesh(mat, false);
}

export function blankState(): FigState {
  return { speed: 0, moveA: 0, sprint: false, air: false, rollT: 0, rollA: 0, down: 0, downA: 0, dead: false, deadPose: 0, swim: false, reload: -1, throwReady: false, cower: false, flee: false, stoop: 0, seat: 0, grip: null, legs: null, act: '', fallV: 0 };
}

export class Figure {
  root = new THREE.Group();
  s: FigState = blankState();
  weapon: Weapon = 'none';
  tris = 0;
  /** Stand dead still, with none of the small movements of somebody at rest: for checking the figure itself. */
  calm = false;
  private yawG = new THREE.Group(); private pivot = new THREE.Group(); private unyaw = new THREE.Group(); private inner = new THREE.Group();
  private hips = new THREE.Group(); private chest = new THREE.Group(); private head = new THREE.Group();
  private thigh: THREE.Group[] = []; private shin: THREE.Group[] = []; private upper: THREE.Group[] = []; private fore: THREE.Group[] = [];
  private gunG = new THREE.Group(); private handG = new THREE.Group();
  private mat: THREE.MeshLambertMaterial;
  private guns = new Map<Weapon, THREE.Mesh>();
  // what the body is part-way through, each eased so that no change of state snaps
  private w = { move: 0, run: 0, sprint: 0, air: 0, swim: 0, cower: 0, flee: 0, aim: 0, raise: 0, reload: 0, ready: 0, tuck: 0, dead: 0, stoop: 0, seat: 0 };
  private phase = 0; private hipYaw = 0; private back = false; private dirA = 0;
  private kick = 0; private hotT = 0; private flinchT = 0; private flinchA = 0; private flashT = 0; private landT = 0; private throwT = -1; private wasAir = false; private t = 0;
  private seed = Math.random() * 100;
  private aw: Record<string, number> = {};
  private swapT = 0; private pSpeed = 0; private accLean = 0;
  private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private q3 = new THREE.Quaternion(); private e = new THREE.Euler();
  private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3(); private v4 = new THREE.Vector3();

  constructor(public look: Look) {
    const k = look, mat = this.mat = SOLID.clone() as THREE.MeshLambertMaterial;
    const shoes = k.shoes ?? PAL.shoe, sleeve = k.shortSleeves ? k.skin : k.top, shinC = k.shorts ? k.skin : k.legs;
    const put = (parent: THREE.Object3D, b: Build) => { const m = b.mesh(mat); parent.add(m); this.tris += b.tris; return m; };
    this.root.userData.person = true;
    this.root.add(this.yawG); this.yawG.add(this.pivot); this.pivot.add(this.unyaw); this.unyaw.add(this.inner);
    this.inner.add(this.hips, this.chest);
    this.hips.position.y = HIP; this.chest.position.y = WAIST;
    const hb0 = new Build().box(0.16, 0.1, 0.28, 0, -0.01, 0, k.legs);
    if (k.coat !== undefined) hb0.box(0.2, 0.17, 0.31, 0, -0.065, 0, k.coat, { tx: 1.06, tz: 1.0 });          // the skirt of a long coat, over the hips and the tops of the legs
    if (k.apron !== undefined) hb0.box(0.02, 0.2, 0.22, 0.092, -0.08, 0, k.apron);
    put(this.hips, hb0);
    for (const i of [0, 1]) {
      const th = new THREE.Group(), sh = new THREE.Group();
      th.position.set(0, 0, SIDE[i] * 0.075); sh.position.y = -THIGH;
      put(th, new Build().box(0.11, THIGH, 0.11, 0, -THIGH / 2, 0, k.legs));
      put(sh, new Build().box(0.1, 0.13, 0.1, 0, -0.065, 0, shinC).box(0.16, 0.05, 0.1, 0.03, -0.155, 0, shoes));
      th.add(sh); this.hips.add(th); this.thigh.push(th); this.shin.push(sh);
    }
    // the chest: widest at the shoulders, which is what is seen from above
    const cb = new Build().box(0.18, 0.22, 0.3, 0, 0.11, 0, k.top, { tx: 0.2 / 0.18, tz: 0.34 / 0.3 });
    if (k.vest) cb.box(0.02, 0.17, 0.2, 0.098, 0.11, 0, PAL.vest).box(0.02, 0.17, 0.2, -0.098, 0.11, 0, PAL.vest).box(0.215, 0.015, 0.17, 0, 0.224, 0, PAL.vest);
    if (k.item === 'pack') cb.box(0.1, 0.22, 0.24, -0.15, 0.11, 0, 0x2f3640);
    if (k.item === 'camera') cb.box(0.07, 0.07, 0.1, 0.122, 0.13, 0, 0x151515).box(0.012, 0.1, 0.012, 0.1, 0.18, 0.045, 0x151515, { rx: 0.4 }).box(0.012, 0.1, 0.012, 0.1, 0.18, -0.045, 0x151515, { rx: -0.4 }); // a camera against the chest, on a strap
    if (k.item === 'clip') cb.box(0.02, 0.15, 0.11, 0.115, 0.12, 0.05, 0xf5f1e6);                    // a clipboard held to the chest
    if (k.apron !== undefined) cb.box(0.02, 0.19, 0.22, 0.104, 0.1, 0, k.apron).box(0.215, 0.016, 0.03, 0, 0.226, 0.07, k.apron).box(0.215, 0.016, 0.03, 0, 0.227, -0.07, k.apron);
    if (k.bib) cb.box(0.02, 0.13, 0.19, 0.104, 0.075, 0, k.legs).box(0.02, 0.13, 0.19, -0.104, 0.075, 0, k.legs).box(0.216, 0.016, 0.035, 0, 0.226, 0.08, k.legs).box(0.216, 0.016, 0.035, 0, 0.227, -0.08, k.legs);
    if (k.stripe !== undefined) cb.box(0.205, 0.04, 0.33, 0, 0.07, 0, k.stripe);
    if (k.collar) cb.box(0.2, 0.03, 0.14, 0.012, 0.21, 0, 0xf5f1e6);
    if (k.badge) cb.box(0.02, 0.06, 0.06, 0.102, 0.15, 0.09, 0xf1c40f);
    put(this.chest, cb);
    // the head: hair over the top and down the back, the front left bare, so it shows which way they face
    this.head.position.set(0.01, 0.23, 0);
    const hb = new Build().box(0.19, 0.19, 0.19, 0, 0.095, 0, k.skin);
    const hc = k.hatCol ?? 0x333333;
    // (the hair comes right to the front and down over the temples: a strip of bare scalp at the front reads as a huge forehead)
    if (k.hat !== 'helmet') hb.box(0.2, 0.045, 0.2, -0.002, 0.2025, 0, k.hair).box(0.05, 0.15, 0.2, -0.085, 0.125, 0, k.hair).box(0.12, 0.075, 0.202, -0.02, 0.155, 0, k.hair).box(0.03, 0.04, 0.2, 0.087, 0.185, 0, k.hair);
    switch (k.hat) {
      case 'cap': hb.prism(6, 0.23, 0.07, 0, 0.235, 0, hc).box(0.1, 0.02, 0.18, 0.15, 0.21, 0, hc); break;
      case 'hard': hb.prism(6, 0.24, 0.09, 0, 0.25, 0, hc, { tx: 0.8, tz: 0.8 }).prism(8, 0.3, 0.02, 0, 0.205, 0, hc); break;
      case 'sun': hb.prism(8, 0.38, 0.02, 0, 0.21, 0, hc).prism(6, 0.2, 0.06, 0, 0.25, 0, hc, { tone: 0.92 }); break;
      case 'helmet': hb.prism(6, 0.24, 0.13, -0.005, 0.2, 0, hc, { tx: 0.85, tz: 0.85 }); break;
      case 'officer': hb.prism(8, 0.25, 0.06, 0, 0.24, 0, hc).box(0.08, 0.02, 0.2, 0.15, 0.21, 0, 0x111111); break;
      case 'band': hb.box(0.205, 0.04, 0.205, 0, 0.15, 0, hc); break;
    }
    put(this.head, hb).userData.head = true; this.chest.add(this.head);
    for (const i of [0, 1]) {
      const up = new THREE.Group(), fo = new THREE.Group();
      up.position.set(0, 0.19, SIDE[i] * 0.215); fo.position.y = -UPPER;
      put(up, new Build().box(0.08, UPPER, 0.08, 0, -UPPER / 2, 0, k.top));
      const fb = new Build().box(0.07, 0.1, 0.07, 0, -0.05, 0, sleeve).box(0.075, 0.05, 0.075, 0, -0.125, 0, k.skin);
      if (i === 1 && k.item === 'case') fb.box(0.18, 0.13, 0.05, 0.02, -0.22, 0, 0x4a3524);
      if (i === 1 && k.item === 'tools') fb.box(0.2, 0.1, 0.09, 0.02, -0.21, 0, k.itemCol ?? 0xc0392b).box(0.1, 0.02, 0.02, 0.02, -0.155, 0, 0x222222);
      if (i === 1 && k.item === 'bag') fb.box(0.13, 0.16, 0.07, 0.02, -0.235, 0, k.itemCol ?? 0xf5f1e6);
      if (i === 1 && k.item === 'float') fb.box(0.36, 0.1, 0.1, 0.06, -0.2, 0, 0xd22b2b, { nose: 0.5 }).box(0.05, 0.104, 0.104, 0.02, -0.2, 0, 0xf5f1e6);   // a lifeguard's rescue float
      if (i === 1 && k.item === 'board') fb.box(0.5, 0.2, 0.04, 0.04, -0.12, 0.06, k.itemCol ?? 0xffd166);   // a board carried under the arm
      put(fo, fb);
      up.add(fo); this.chest.add(up); this.upper.push(up); this.fore.push(fo);
    }
    this.chest.add(this.gunG);
    this.handG.position.set(0.03, -0.17, 0); this.fore[1].add(this.handG);
    this.setWeapon(k.weapon ?? 'none');
  }

  setWeapon(w: Weapon) {
    for (const m of this.guns.values()) m.visible = false;
    if (w !== this.weapon && this.weapon !== 'none' && w !== 'none') this.swapT = 0.26;   // one weapon for another: the hands dip to the hip and come up with it
    this.weapon = w;
    if (w === 'none') return;
    let m = this.guns.get(w);
    if (!m) { m = weaponMesh(w, this.mat)!; this.guns.set(w, m); (w === 'molotov' || w === 'grenade' ? this.handG : this.gunG).add(m); }
    m.visible = true;
  }
  /** Give back what the figure holds on the graphics card, when the person is no longer drawn. */
  dispose() { this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.mat.dispose(); }
  /** How solid the figure is drawn: 1 as usual, less as a body fades away before it is removed. */
  fade(a: number) { this.mat.transparent = a < 1; this.mat.opacity = a; }
  /** A shot has just left the gun. */
  fire() { this.kick = 1; this.hotT = 1.4; }
  /** Let go of what is in the throwing hand. */
  throwNow() { this.throwT = 0; }
  /** Hit by something coming from this direction (against the way they face). */
  /** Where the end of the barrel is, in the world, as the figure is posed now. False if nothing with a barrel is held. */
  muzzleWorld(out: THREE.Vector3): boolean {
    const len = TIP[this.weapon];
    if (!len) return false;
    this.gunG.updateWorldMatrix(true, false);
    this.gunG.localToWorld(out.set(len, 0.02, 0));
    return true;
  }
  flinch(fromA: number) { this.flinchT = 0.1; this.flinchA = fromA; this.flashT = 0.06; }

  update(dt: number) {
    const s = this.s, w = this.w, t = this.t += dt;
    const gun = this.weapon === 'pistol' || this.weapon === 'smg' || this.weapon === 'shotgun' || this.weapon === 'rocket' || this.weapon === 'flamer' || this.weapon === 'electro';
    const thrown = this.weapon === 'molotov' || this.weapon === 'grenade';
    const rolling = s.rollT > 0, fallen = s.dead || s.down > 0.02;
    w.move = ease(w.move, clamp(s.speed / 0.5, 0, 1), dt, 0.08);
    w.run = ease(w.run, smooth(1.8, 3, s.speed), dt, 0.1);
    w.sprint = ease(w.sprint, s.sprint ? 1 : 0, dt, 0.1);
    w.air = ease(w.air, s.air ? 1 : 0, dt, 0.06);
    w.swim = ease(w.swim, s.swim ? 1 : 0, dt, 0.12);
    w.cower = ease(w.cower, s.cower ? 1 : 0, dt, 0.1);
    w.flee = ease(w.flee, s.flee ? 1 : 0, dt, 0.1);
    w.aim = ease(w.aim, gun && !fallen && !rolling && !s.swim ? 1 : 0, dt, 0.07);
    // the gun comes up to the eye when it is fired, and down to a low carry a moment after
    this.hotT = Math.max(0, this.hotT - dt);
    w.raise = this.hotT > 0 ? ease(w.raise, 1, dt, 0.04) : ease(w.raise, 0, dt, 0.22);
    w.reload = ease(w.reload, s.reload >= 0 && s.reload < 0.9 ? 1 : 0, dt, 0.05);
    w.ready = ease(w.ready, s.throwReady && thrown ? 1 : 0, dt, 0.07);
    w.tuck = rolling ? 1 : ease(w.tuck, 0, dt, 0.05);
    w.dead = s.dead ? Math.min(1, w.dead + dt / 0.3) : 0;
    w.stoop = ease(w.stoop, s.stoop, dt, 0.2);
    w.seat = ease(w.seat, s.seat ? 1 : 0, dt, 0.1);
    const fall = Math.max(w.dead, s.dead ? 0 : s.down);

    // the legs turn to the way they are going; past a right angle from the aim they back-pedal instead
    if (s.speed > 0.3 && !fallen) {
      const a = Math.abs(s.moveA);
      if (!this.back && a > 1.92) this.back = true; else if (this.back && a < 1.4) this.back = false;
      const want = this.back ? angDiff(s.moveA + Math.PI, 0) : s.moveA;
      this.hipYaw += angDiff(want, this.hipYaw) * (1 - Math.exp(-dt / 0.1));
    } else { this.hipYaw = ease(this.hipYaw, 0, dt, 0.15); if (s.speed < 0.3) this.back = false; }
    const stride = lerp(lerp(0.7, 0.9, w.run), 1.05, w.sprint) * (this.back ? 0.7 : 1) * (1 - 0.3 * w.stoop);
    this.phase += (this.back ? -1 : 1) * Math.PI * 2 * s.speed * dt / stride;
    const ph = this.phase;

    // ---- the walk, run and sprint: one cycle whose size grows with speed
    const A = (28 + 17 * w.run + 8 * w.sprint) * DEG * w.move, K = (35 + 35 * w.run) * DEG * w.move;
    const armA = (18 + 22 * w.run + 15 * w.sprint) * DEG * w.move;
    const p: Pose = { th: [0, 0], kn: [0, 0], ap: [0, 0], ai: [0, 0], ao: [4 * DEG, 4 * DEG], el: [0, 0], chP: 0, chY: 0, hdP: 0, hdY: 0 };
    for (const i of [0, 1]) {
      const f = ph + i * Math.PI;
      p.th[i] = A * Math.sin(f);
      p.kn[i] = -K * Math.max(0, Math.cos(f)) - 5 * DEG * w.run * w.move;
      p.ap[i] = -armA * Math.sin(f);
      p.el[i] = (8 + (10 + 62 * w.run) * w.move) * DEG;
    }
    p.chY = 4 * DEG * Math.sin(ph) * w.move;
    p.hdP = 5 * DEG * w.sprint;
    // ---- standing still: breathing, a shift of weight now and then, a look round
    const idle = this.calm ? 0 : 1 - w.move, sh = Math.sin(t * 0.8 + this.seed), lean = smooth(0.3, 0.9, Math.abs(sh)) * Math.sign(sh) * idle;
    p.kn[lean > 0 ? 0 : 1] -= Math.abs(lean) * 8 * DEG; p.th[lean > 0 ? 0 : 1] += Math.abs(lean) * 5 * DEG;
    p.ap[0] += Math.sin(t * 1.1 + this.seed) * 2 * DEG * idle; p.ap[1] -= Math.sin(t * 1.3 + this.seed) * 2 * DEG * idle;
    p.hdY += Math.sin(t * 0.37 + this.seed * 2) * 14 * DEG * idle * (1 - w.aim);
    over(p, { chP: 12, hdP: 10 }, w.stoop);
    // ---- running for their life: arms up, looking back
    over(p, { ap: [140 + 15 * Math.sin(ph), 140 - 15 * Math.sin(ph)], el: [60, 60], ao: [22, 22], hdY: Math.sin(t * 2.2) > 0.5 ? 70 : 0 }, w.flee);
    // ---- off the ground
    over(p, { th: [34, 22], kn: [-48, -30], ap: [20, 20], ao: [32, 32], el: [20, 20] }, w.air);
    // a long fall: arms thrown up, legs trailing
    over(p, { th: [-15, -8], kn: [-20, -35], ap: [150, 150], ao: [40, 40], el: [15, 15], chP: 10 }, w.air * smooth(3, 6, s.fallV));
    // ---- the particular things (each eased in and out by its own weight)
    for (const k of ACTS) this.aw[k] = ease(this.aw[k] ?? 0, s.act === k ? 1 : 0, dt, k === 'tackle' ? 0.04 : 0.1);
    const aw = this.aw, sn = Math.sin(t * 9.4), wk = Math.sin(t * 5);
    over(p, { chP: 14 + 2 * Math.sin(t * 12.6), hdP: 12, el: [25, 25], ao: [8, 8] }, aw.winded);
    over(p, { th: [45 * Math.max(0, sn), 45 * Math.max(0, -sn)], kn: [-70 * Math.max(0, sn), -70 * Math.max(0, -sn)], ap: [150 - 35 * sn, 150 + 35 * sn], el: [35 + 30 * sn, 35 - 30 * sn], ao: [6, 6], chP: 4, hdP: -15 }, aw.ladder);
    over(p, { th: [70, 5], kn: [-95, -20], ap: [55, 55], el: [70, 70], ao: [14, 14], chP: 28, hdP: -10 }, aw.mantle);
    over(p, { ap: [165 + 25 * Math.sin(t * 15), 165 - 25 * Math.sin(t * 13)], ao: [28 + 14 * Math.sin(t * 11), 28 - 14 * Math.sin(t * 11)], el: [25, 25], hdY: 30 * Math.sin(t * 7) }, aw.burn);
    over(p, { ap: [78, 78], el: [112, 112], ao: [-8, -8], hdP: 4, hdY: 0 }, aw.gawk);
    over(p, { ap: [0, 62], el: [10, 142], ao: [4, 20], hdY: 0, chP: -3 }, aw.report);
    over(p, { th: [78, 2], kn: [-88, -92], ap: [48 + 10 * wk, 48 - 10 * wk], el: [55, 55], chP: 30, hdP: 18, hdY: 0 }, aw.help);
    over(p, { chP: 38 + 6 * wk, hdP: 12, ap: [42 + 12 * wk, 42 - 12 * wk], el: [40, 40], th: [18, 18], kn: [-30, -30], hdY: 0 }, aw.work * smooth(-0.2, 0.4, Math.sin(t * 0.7 + this.seed)));
    over(p, { ap: [0, -12], el: [8, 78], ao: [4, 34] }, aw.guard);
    over(p, { th: [8, -30 * Math.max(0, Math.sin(t * 6))], kn: [-18, -25 * Math.max(0, Math.sin(t * 6 + 1))], ap: [-12, 14], ao: [18, 18], chP: 8 }, aw.skate);
    over(p, { ap: [0, 62], el: [4, 30], ao: [4, 30], chY: -14 }, aw.door);
    over(p, { th: [30, -25], kn: [-35, -10], ap: [58, 58], el: [45 + 25 * sn, 45 + 25 * sn], chP: -14, hdP: -6 }, aw.drag);
    over(p, { th: [62, 10], kn: [-70, -30], chP: 34, hdP: 22, ap: [30, 30], el: [50, 50] }, aw.getin);
    over(p, { th: [14, 14], kn: [-36, -36], ap: [10, 10], ao: [48, 48], el: [20, 20], chP: 6 }, aw.roof);
    over(p, { chP: 46, hdP: -20, ap: [70, 96], el: [30, 20], ao: [10, 26], th: [30, -40], kn: [-20, -30] }, aw.tackle);
    if (this.wasAir && !s.air) this.landT = 0.14;
    this.wasAir = s.air;
    if (this.landT > 0) { this.landT -= dt; const b = Math.sin(Math.PI * clamp(this.landT / 0.14, 0, 1)); for (const i of [0, 1]) { p.th[i] += 28 * DEG * b; p.kn[i] -= 50 * DEG * b; } p.chP += 10 * DEG * b; }
    // ---- a weapon in the hands: the off hand of a pistol, and the wind-up and release of a throw
    if (this.weapon === 'pistol') over(p, { ap: [22, p.ap[1] / DEG], el: [72, 10] }, w.aim * (1 - w.reload) * w.raise);
    if (thrown) over(p, { ap: [p.ap[0] / DEG, 12], el: [p.el[0] / DEG, 35] }, 0.7);
    over(p, { ap: [78, 160], el: [8, 82], ao: [0, 12], chY: 22 }, w.ready);
    if (this.throwT >= 0) {
      this.throwT += dt;
      const u = clamp(this.throwT / 0.08, 0, 1), v = clamp((this.throwT - 0.08) / 0.2, 0, 1);
      over(p, { ap: [40, lerp(lerp(160, 35, u), 5, v)], el: [20, lerp(82, 8, u)], ai: [0, 25 * v], chY: lerp(22, -18, u), chP: 14 * u * (1 - v) }, 1 - smooth(0.2, 0.34, this.throwT));
      const m = this.guns.get(this.weapon); if (m && thrown) m.visible = this.throwT > 0.75;
      if (this.throwT > 0.8) this.throwT = -1;
    }
    over(p, { hdP: 16, chP: 6 }, w.reload * w.aim);
    // ---- riding: thighs forward to the pegs or the pedals, the body leaning to the bars
    if (w.seat > 0.01) {
      const pd = s.seat === 2 ? Math.sin(ph) : 0;
      over(p, s.seat === 2 ? { th: [58 + 24 * pd, 58 - 24 * pd], kn: [-78 - 22 * pd, -78 + 22 * pd], chP: 24, hdP: -14, chY: 0, hdY: 0 } : s.seat === 3 ? { th: [s.legs?.[0] ?? 84, s.legs?.[0] ?? 84], kn: [s.legs?.[1] ?? -70, s.legs?.[1] ?? -70], chP: 4, hdP: 0, chY: 0 } : { th: [52, 52], kn: [-62, -62], chP: 40, hdP: -30, chY: 0, hdY: 0 }, w.seat);
    }
    // ---- crouched in fright
    over(p, { th: [98, 92], kn: [-128, -122], chP: 38, ap: [150, 150], ai: [30, 30], el: [105, 105], hdP: 25, hdY: 0 }, w.cower);
    // ---- tucked for a roll
    over(p, { th: [118, 112], kn: [-128, -122], chP: 48, hdP: 32, ap: [72, 72], el: [100, 100], ai: [10, 10], chY: 0, hdY: 0 }, w.tuck);
    // ---- swimming: in to the shoulders, arms sweeping forward and round
    if (w.swim > 0.01) {
      const mv = clamp(s.speed / 1, 0, 1), q = t * 1.2 * Math.PI * 2;
      over(p, { th: [14 * Math.sin(q * 2), -14 * Math.sin(q * 2)], kn: [-12, -12], chP: 55 * mv, hdP: -40 * mv, hdY: 0, chY: 0,
        ap: [lerp(40, 105 + 45 * Math.sin(q), mv), lerp(40, 105 + 45 * Math.sin(q), mv)], ao: [lerp(50 + 12 * Math.sin(t * 4), 38 + 36 * Math.cos(q), mv), lerp(50 - 12 * Math.sin(t * 4), 38 + 36 * Math.cos(q), mv)], el: [18, 18], ai: [0, 0] }, w.swim);
    }
    // ---- on the ground: knocked down, or dead in one of three ways; and the crouch on the way back up
    if (fall > 0.001) {
      const lying: Part[] = [
        { th: [16, -8], kn: [-18, -42], ap: [10, 160], ao: [78, 70], el: [25, 40], ai: [0, 0], chP: 0, chY: 0, hdP: -10, hdY: 30 },
        { th: [-6, 22], kn: [-10, -60], ap: [35, 150], ao: [10, 55], el: [95, 30], ai: [40, 0], chP: 0, chY: 0, hdP: 0, hdY: -45 },
        { th: [72, 58], kn: [-98, -80], ap: [55, 70], ao: [8, 8], el: [95, 80], ai: [20, 20], chP: 22, chY: 0, hdP: 22, hdY: 0 },
      ];
      over(p, lying[s.dead ? s.deadPose % 3 : 0], smooth(0, 0.7, fall));
      // under arrest: face down, feet apart, hands behind the head
      over(p, { th: [-6, -6], kn: [-6, -6], ap: [150, 150], ao: [38, 38], el: [138, 138], ai: [0, 0], chP: 0, hdP: 0, hdY: 0 }, (this.aw.arrest ?? 0) * smooth(0, 0.7, fall));
      if (!s.dead) { const c = 4 * fall * (1 - fall); for (const i of [0, 1]) { p.th[i] += 55 * DEG * c; p.kn[i] -= 85 * DEG * c; } p.chP += 28 * DEG * c; }
    }
    // ---- shot: the chest snaps away from where it came from, and the body flashes white
    if (this.flinchT > 0) { this.flinchT -= dt; const b = Math.sin(Math.PI * clamp(this.flinchT / 0.1, 0, 1)); p.chP -= Math.cos(this.flinchA) * 12 * DEG * b; p.chY += Math.sin(this.flinchA) * 14 * DEG * b; p.hdP -= 8 * DEG * b; }
    this.flashT -= dt;
    this.mat.emissive.setScalar(this.flashT > 0 ? 0.85 : 0);
    // the kick of a shot: the gun jumps back at once and comes forward again
    const hold = HOLD[this.weapon];
    if (hold) this.kick = Math.max(0, this.kick - dt / hold.back); else this.kick = 0;
    if (hold) p.chP -= hold.rock * DEG * this.kick * w.aim;

    // ---- place the joints
    for (const i of [0, 1]) { this.thigh[i].rotation.z = p.th[i]; this.shin[i].rotation.z = p.kn[i]; }
    // keep the lower foot on the ground: how far the bent legs reach decides how low the hips sit
    const reach = Math.max(THIGH * Math.cos(p.th[0]) + SHIN * Math.cos(p.th[0] + p.kn[0]), THIGH * Math.cos(p.th[1]) + SHIN * Math.cos(p.th[1] + p.kn[1]));
    const grounded = (1 - w.air) * (1 - w.swim) * (1 - w.tuck) * (1 - fall) * (1 - w.seat);
    for (const i of [0, 1]) this.thigh[i].position.z = SIDE[i] * (0.075 + 0.05 * w.seat); // (knees apart, astride)
    // While walking or running the hips dip once a step, smoothly, lowest as the feet are furthest apart. (Taken straight from
    // the two legs' reach, the height jumped from one leg to the other in the middle of each stride: a second, smaller bob,
    // and at a sprint a drop of a third of the leg.) A run dips less than a walk: at full stretch the runner is off the ground.
    const stepDip = (THIGH + SHIN) * (1 - Math.cos(A * Math.sin(ph))) * (1 - 0.65 * w.run);
    const loco = w.move * (1 - w.cower);
    const drop = lerp(HIP - reach, stepDip, loco) * grounded;
    const breathe = 1 + Math.sin(t * 1.6 + this.seed) * 0.015 * idle;
    this.hips.rotation.y = -this.hipYaw;
    this.chest.rotation.set(0, -p.chY, -p.chP); this.chest.scale.y = breathe;
    this.head.rotation.set(0, -p.hdY, -p.hdP);
    // the whole body leans into a run, towards the way it is going
    // into a start and back on a stop: the body leans with the change of speed for a moment
    { const acc = (s.speed - this.pSpeed) / Math.max(dt, 1e-3); this.pSpeed = s.speed; this.accLean = ease(this.accLean, clamp(acc / 12, -1, 1), dt, 0.07); }
    this.swapT = Math.max(0, this.swapT - dt); const swap = this.swapT > 0 ? Math.sin(Math.PI * (1 - this.swapT / 0.26)) : 0;
    const go = this.back ? this.hipYaw + Math.PI : this.hipYaw, leanF = ((8 * w.run + 8 * w.sprint) * w.move + 7 * this.accLean) * DEG * grounded;
    const shake = w.cower * Math.sin(t * 38) * 0.012;
    this.inner.rotation.set(leanF * Math.sin(go) + shake, 0, -leanF * Math.cos(go));
    this.inner.position.y = -P - drop - w.swim * (0.42 + Math.sin(t * 5 + this.seed) * 0.03);
    // falling over and rolling both turn the body about its middle, towards a direction of their own
    if (rolling) this.dirA = s.rollA; else if (fall > 0.001) this.dirA = s.downA + (s.act === 'arrest' ? Math.PI : 0);
    this.yawG.rotation.y = -this.dirA; this.unyaw.rotation.y = this.dirA;
    const settle = s.dead ? Math.max(0, Math.sin((w.dead - 0.75) * 12)) * 0.03 * (1 - w.dead) * 4 : 0;
    if (rolling || w.tuck > 0.02) { this.pivot.rotation.z = rolling ? -(1 - s.rollT / 0.35) * Math.PI * 2 : 0; this.pivot.position.y = lerp(P, 0.2, w.tuck); }
    else { this.pivot.rotation.z = -fall * Math.PI / 2; this.pivot.position.y = lerp(P, 0.115, fall) + settle; }

    // ---- arms: swung from the shoulder when free, and reaching for the gun when there is one
    let lw = 0; const tilt = w.reload * w.aim;
    if (hold) {
      // out of the aim (rolling, down, in the water) the gun is carried at the hip, pointing down
      const stow = 1 - w.aim;
      // a pistol not being fired is carried low, nearer the body and its muzzle tipped down; every other gun is held up all the time
      const low = this.weapon === 'pistol' ? 1 - w.raise : 0;
      const ax = hold.at[0] - 0.05 * low, ay = hold.at[1] - 0.09 * low;
      this.gunG.position.set(lerp(ax - hold.kick * this.kick, 0.03, stow), lerp(ay - 0.05 * tilt, 0.0, stow), lerp(hold.at[2], 0.2, stow));
      this.gunG.rotation.z = lerp(-35 * DEG * tilt - 18 * DEG * low * (1 - tilt) + (this.weapon === 'shotgun' || this.weapon === 'rocket' ? 0.12 * this.kick : 0), -75 * DEG, stow);
      // the off hand goes to the gun, down to the hip for a magazine, and back, through a reload
      const r = s.reload, toHip = r < 0 ? 0 : r < 0.2 ? 0 : r < 0.4 ? (r - 0.2) / 0.2 : r < 0.5 ? 1 : r < 0.65 ? 1 - (r - 0.5) / 0.15 : 0;
      lw = hold.l ? 1 : w.reload;
      this.gunG.position.y -= 0.2 * swap; this.gunG.scale.setScalar(1 - 0.5 * swap);
      const g = this.gunG.position;
      this.v1.set(g.x + hold.r[0], g.y + hold.r[1], g.z + hold.r[2]);
      const lo = hold.l ?? [0.08, -0.03, -0.01];
      this.v2.set(lerp(g.x + lo[0], 0.03, toHip), lerp(g.y + lo[1], -0.03, toHip), lerp(g.z + lo[2], -0.17, toHip));
    }
    // riding: both hands go to the bars, wherever the lean of the chest has put the shoulders
    const riding = w.seat > 0.01 && !!s.grip;
    if (riding) {
      const g = s.grip!, cp = Math.cos(p.chP), sp = Math.sin(p.chP), gx = g[0], gy = g[1] - WAIST;
      this.v1.set(gx * cp - gy * sp, gx * sp + gy * cp, g[2]); this.v2.set(this.v1.x, this.v1.y, -g[2]);
    }
    for (const i of [0, 1]) {
      const sgn = SIDE[i];
      this.q1.setFromEuler(this.e.set(-sgn * p.ao[i], sgn * p.ai[i], p.ap[i]));
      this.q2.setFromEuler(this.e.set(0, 0, p.el[i]));
      const ik = riding ? w.seat : hold ? w.aim * (i === 1 ? 1 : lw) * (1 - swap) : 0;
      if (ik > 0.001) {
        // two bones to a point: the elbow goes down and out
        const S = this.v3.copy(this.upper[i].position), T = i === 1 ? this.v1 : this.v2;
        const to = this.v4.copy(T).sub(S), d = clamp(to.length(), 0.05, UPPER + FORE - 0.002);
        to.normalize();
        const along = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
        const pole = new THREE.Vector3(0, -1, sgn * 0.7); pole.addScaledVector(to, -pole.dot(to)).normalize();
        const elbow = new THREE.Vector3().copy(to).multiplyScalar(along).addScaledVector(pole, off);
        const hand = new THREE.Vector3().copy(to).multiplyScalar(d).sub(elbow).normalize();
        const qu = this.q3.setFromUnitVectors(DOWN, elbow.normalize());
        const qf = new THREE.Quaternion().setFromUnitVectors(DOWN, hand).premultiply(qu.clone().invert());
        this.q1.slerp(qu, ik); this.q2.slerp(qf, ik);
      }
      this.upper[i].quaternion.copy(this.q1); this.fore[i].quaternion.copy(this.q2);
    }
  }
}

/** The coloured ring on the ground under a player, as the game draws it. */
export function ringMesh(color: number): THREE.Mesh {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  ring.position.y = 0.03;
  return ring;
}
