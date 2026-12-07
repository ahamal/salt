// Core simulation: characters, vehicles, combat, pickups, wanted level and match
// rules. Pure logic with no rendering, so it can later run on a server.
import { World, Mat, Shape, Edge, gripOf, DIRH, MOVER_CHAR, MOVER_CAR, MOVER_SHOT, isRamp, rampDir } from './world';
import { Nav, STEP, CLIMB, AIR_CLIMB } from './nav';
import { GameMap } from './mapgen';
import { Rng, angDiff, clamp } from './rng';
import {
  DT, MOVE, Wp, WP_COUNT, WDEF, PT, ptName, CARS, CAR_COP, CAR_SWAT, CAR_TANK, CAR_MOTO, CAR_BICYCLE, Input, emptyInput, Char, Car, Proj,
  FirePatch, Mine, Oil, Pickup, Player, MatchCfg, Ev, Prop, PROPS, PropT, PC_SOLID, PC_BREAK, PC_PUSH, PC_VOLATILE, KIND_PLAYER, KIND_PED, KIND_COP,
  PK_BULLET, PK_ROCKET, PK_FLAME, PK_GRENADE, PK_MOLOTOV, PK_SHELL,
} from './defs';
import { aiStep, aiInit, scarePeds, copDeploy } from './ai';
import { botsStep } from './bots';

const CHAR_R = 0.2;
// Getting into a car, dragging its driver out first, and getting out all take a moment (seconds).
// Stunts. In the air a driver holding the handbrake rolls the car with the steering and
// pitches it with throttle and brake (rad/s^2, capped at STUNT_MAX rad/s). A landing within
// LAND_ROLL / LAND_PITCH of level is clean; past OVER the car is on its roof.
const STUNT_ROLL = 26, STUNT_PITCH = 20, STUNT_MAX = 9.5, LAND_ROLL = 0.8, LAND_PITCH = 0.9, OVER = 2.0, ROOF_FIRE = 1.6;
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const OPEN_T = 0.1, PULL_T = 0.22, IN_T = 0.12, EXIT_T = 0.2;
const CAR_STEP = 0.5;
/** A car's roof is this far above its wheels plus its body height; a character this far below a roof still lands on it. */
/** How fast a tank's turret turns, radians a second. */
export const TURRET_RATE = 2.6;
/** How fast (rad/s) a car that is boxed in can still be turned by its driver. */
export const WRIGGLE = 0.9;
/** Collision spin: the closing speed below which there is none, how strongly a blow turns a car, the fastest it may spin (rad/s), and how quickly tyres scrub it off. */
export const SPIN_RAMP = 3;
export const SPIN_MIN = 1.5, SPIN_GAIN = 0.42, SPIN_MAX = 5, SPIN_DAMP = 3.5;
export const ROOF_BASE = 0.14, ROOF_STEP = 0.3;

/** How much a car body's corners are rounded off for collisions, in blocks. */
const CORNER = 0.2;
const BOX_HIT = { depth: 0, nx: 0, ny: 0, cx: 0, cy: 0 };
/**
 * Do two rectangles overlap? Each is a centre, a heading, a length along the heading and a
 * width across it. On a hit, out holds how deep, the direction that pushes the first away
 * from the second, and a point where they touch.
 */
function boxOverlap(ax: number, ay: number, ah: number, al: number, aw: number, bx: number, by: number, bh: number, bl: number, bw: number, out: typeof BOX_HIT): boolean {
  const ac = Math.cos(ah), as = Math.sin(ah), bc = Math.cos(bh), bs = Math.sin(bh);
  const dx = ax - bx, dy = ay - by;
  let best = 1e9, nx = 0, ny = 0;
  // the four face directions: if the boxes are apart along any one of them, they do not touch
  for (let k = 0; k < 4; k++) {
    const ux = k === 0 ? ac : k === 1 ? -as : k === 2 ? bc : -bs, uy = k === 0 ? as : k === 1 ? ac : k === 2 ? bs : bc;
    const ra = (al / 2) * Math.abs(ac * ux + as * uy) + (aw / 2) * Math.abs(-as * ux + ac * uy);
    const rb = (bl / 2) * Math.abs(bc * ux + bs * uy) + (bw / 2) * Math.abs(-bs * ux + bc * uy);
    const d = dx * ux + dy * uy;
    const o = ra + rb - Math.abs(d);
    if (o <= 0) return false;
    if (o < best) { best = o; const sg = d >= 0 ? 1 : -1; nx = ux * sg; ny = uy * sg; }
  }
  // where they touch: the corners of each that lie inside the other
  let cx = 0, cy = 0, cn = 0;
  for (let k = 0; k < 4; k++) {
    const sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
    let px = ax + ac * sl * al / 2 - as * sw * aw / 2, py = ay + as * sl * al / 2 + ac * sw * aw / 2;
    let lx = (px - bx) * bc + (py - by) * bs, ly = -(px - bx) * bs + (py - by) * bc;
    if (Math.abs(lx) <= bl / 2 + 0.01 && Math.abs(ly) <= bw / 2 + 0.01) { cx += px; cy += py; cn++; }
    px = bx + bc * sl * bl / 2 - bs * sw * bw / 2; py = by + bs * sl * bl / 2 + bc * sw * bw / 2;
    lx = (px - ax) * ac + (py - ay) * as; ly = -(px - ax) * as + (py - ay) * ac;
    if (Math.abs(lx) <= al / 2 + 0.01 && Math.abs(ly) <= aw / 2 + 0.01) { cx += px; cy += py; cn++; }
  }
  out.depth = best; out.nx = nx; out.ny = ny;
  if (cn) { out.cx = cx / cn; out.cy = cy / cn; } else { out.cx = (ax + bx) / 2; out.cy = (ay + by) / 2; }
  return true;
}

/**
 * Two rectangles with their corners rounded by radius c. Each is treated as a smaller
 * rectangle grown outwards by c, so they touch when the smaller ones come within 2c.
 */
function roundBoxOverlap(ax: number, ay: number, ah: number, al: number, aw: number, bx: number, by: number, bh: number, bl: number, bw: number, c: number, out: typeof BOX_HIT): boolean {
  const ial = al - 2 * c, iaw = aw - 2 * c, ibl = bl - 2 * c, ibw = bw - 2 * c;
  // cores overlapping outright: the plain rectangle test, plus the rounding
  if (boxOverlap(ax, ay, ah, ial, iaw, bx, by, bh, ibl, ibw, out)) { out.depth += 2 * c; return true; }
  // otherwise the nearest approach of the two cores is between a corner of one and the other's outline
  const ac = Math.cos(ah), as = Math.sin(ah), bc = Math.cos(bh), bs = Math.sin(bh);
  // Two passes: find the nearest approach, then average every pairing that is about as near.
  // Flat faces meeting squarely touch along a line, and the contact belongs in its middle;
  // taking just one end of it would hand out a twist that is not there.
  let best = 2 * c, pax = 0, pay = 0, pbx = 0, pby = 0, cnt = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 8; k++) {
      const fromA = k < 4, sl = k & 1 ? 1 : -1, sw = k & 2 ? 1 : -1;
      // a corner of one core...
      const px = fromA ? ax + ac * sl * ial / 2 - as * sw * iaw / 2 : bx + bc * sl * ibl / 2 - bs * sw * ibw / 2;
      const py = fromA ? ay + as * sl * ial / 2 + ac * sw * iaw / 2 : by + bs * sl * ibl / 2 + bc * sw * ibw / 2;
      // ...and the nearest point of the other core to it
      const ox = fromA ? bx : ax, oy = fromA ? by : ay, oc = fromA ? bc : ac, os = fromA ? bs : as, ol = fromA ? ibl : ial, ow = fromA ? ibw : iaw;
      const lx = (px - ox) * oc + (py - oy) * os, ly = -(px - ox) * os + (py - oy) * oc;
      const qlx = Math.max(-ol / 2, Math.min(ol / 2, lx)), qly = Math.max(-ow / 2, Math.min(ow / 2, ly));
      const qx = ox + oc * qlx - os * qly, qy = oy + os * qlx + oc * qly;
      const d = Math.hypot(px - qx, py - qy);
      if (pass === 0) { if (d < best) best = d; }
      else if (d <= best + 0.015) { cnt++; if (fromA) { pax += px; pay += py; pbx += qx; pby += qy; } else { pax += qx; pay += qy; pbx += px; pby += py; } }
    }
    if (pass === 0 && best >= 2 * c) return false;
  }
  if (!cnt || best < 1e-6) return false;
  pax /= cnt; pay /= cnt; pbx /= cnt; pby /= cnt;
  const sep = Math.hypot(pax - pbx, pay - pby);
  if (sep < 1e-6) return false;
  out.depth = 2 * c - best;
  out.nx = (pax - pbx) / sep; out.ny = (pay - pby) / sep;
  out.cx = (pax + pbx) / 2; out.cy = (pay + pby) / 2;
  return true;
}

/**
 * One thin edge occupying x = 0, 0 <= y <= 1, against a circle of radius r moving from
 * (x0,y0) to (x1,y1). Barred if the centre crosses it, or ends closer to it while overlapping.
 */
function segBars(x0: number, y0: number, x1: number, y1: number, r: number): boolean {
  if ((x0 < 0) !== (x1 < 0) && x0 !== x1) {
    const yc = y0 + ((y1 - y0) * -x0) / (x1 - x0);
    if (yc >= 0 && yc <= 1) return true;
  }
  const d1 = Math.hypot(x1, y1 - Math.max(0, Math.min(1, y1)));
  if (d1 >= r) return false;
  const d0 = Math.hypot(x0, y0 - Math.max(0, Math.min(1, y0)));
  return d1 < d0 - 1e-7;
}

const WANTED_AT = [20, 70, 150];
/** Seconds a shed star stays on probation, and how much harder a wanted driver's ram hits a pursuer. */
/** Without a cursor (keys only), the enemy must be within this angle of straight ahead, or within KEY_NEAR blocks and anywhere in front. */
export const KEY_CONE = 0.9, KEY_NEAR = 3;
/** After a kill the lock passes to an enemy within this many blocks of the one who fell. */
export const LOCK_CHAIN = 4;
export const PROBATION = 10, RAM_BONUS = 2.4, RAM_SELF = 0.5;

export class Sim {
  world: World;
  nav: Nav;
  rng: Rng;
  tick = 0;
  time = 0;
  chars: Char[] = [];
  cars: Car[] = [];
  projs: Proj[] = [];
  fires: FirePatch[] = [];
  mines: Mine[] = [];
  oils: Oil[] = [];
  pickups: Pickup[] = [];
  props: Prop[] = [];
  private propGrid = new Map<number, Prop[]>();
  players: Player[] = [];
  events: Ev[] = [];
  charMap = new Map<number, Char>();
  carMap = new Map<number, Car>();
  nextId = 1;
  over = false;
  winner = -1;
  it = -1;
  human = -1;
  private circ = new Float32Array(8);
  private circ2 = new Float32Array(8);

  constructor(public map: GameMap, public cfg: MatchCfg) {
    this.world = map.world;
    this.nav = map.nav;
    this.rng = new Rng(cfg.seed);
    const names = ['Vex', 'Rook', 'Jinx', 'Moss', 'Dax', 'Kira', 'Bolt'];
    const colors = [0xffd23f, 0xff5e5b, 0x3ec1d3, 0x7bd389, 0xc77dff, 0xff9f1c, 0xf8f9fa];
    const mk = (name: string, bot: boolean) => {
      const idx = this.players.length;
      this.players.push({ idx, name, color: colors[idx % colors.length], bot, char: -1, frags: 0, points: 0, tagT: 0, kills: 0, deaths: 0, heat: 0, wanted: 0, wrecks: 0, probT: 0, probHeat: 0, respawnT: 0, streak: 0, streakT: 0, brain: null });
    };
    if (cfg.human) { mk(cfg.playerName, false); this.human = 0; }
    for (let i = 0; i < cfg.bots; i++) mk(names[i % names.length], true);

    // pickups by category
    const tables: Record<string, number[]> = {
      street: [Wp.SMG, Wp.Shotgun, PT.Health, Wp.SMG, PT.Armor, Wp.Molotov, Wp.Grenade, Wp.Shotgun, PT.Health, Wp.SMG],
      roof: [Wp.Rocket, Wp.Flame, Wp.Electro, PT.Armor, Wp.Rocket, Wp.Grenade, Wp.Flame, PT.Health, Wp.Electro, Wp.Molotov, Wp.Rocket, PT.Double],
      high: [PT.Invuln, PT.Invis, PT.Double, Wp.Rocket, Wp.Electro, PT.Invis, PT.Double, Wp.Flame],
      car: [PT.CarMG, PT.CarMines, PT.CarOil, PT.CarMG, PT.CarMines, PT.CarMG, PT.CarOil, PT.CarMG, PT.CarMines, PT.CarOil],
    };
    const count: Record<string, number> = {};
    for (const s of map.spots) {
      const t = tables[s.cat];
      const k = (count[s.cat] = (count[s.cat] ?? -1) + 1);
      this.pickups.push({ id: this.nextId++, x: s.x, y: s.y, z: s.z, type: t[k % t.length], active: true, at: 0, temp: false, amount: 0 });
    }
    // parked cars
    for (let i = 0; i < map.parking.length; i++) this.spawnParked(i, map.parking[i].type ?? -1);
    for (const pp of map.props) {
      const p: Prop = { ...pp, id: this.props.length, st: 0, vx: 0, vy: 0, hx: pp.x, hy: pp.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false };
      this.props.push(p);
      this.bucket(p);
    }
    for (const p of this.players) this.spawnPlayer(p);
    aiInit(this);
    if (cfg.mode === 'tag') this.setIt(0);
  }

  // ---------------------------------------------------------------- entities
  addChar(kind: number, x: number, y: number, z: number): Char {
    const c: Char = {
      id: this.nextId++, kind, player: -1, x, y, z, px: x, py: y, pz: z, h: 0, vx: 0, vy: 0, vz: 0, grounded: true, fallFrom: z,
      hp: kind === KIND_PED ? 40 : 100, armor: 0, dead: false, deadT: 0, car: -1,
      ammo: new Array(WP_COUNT).fill(0), wp: Wp.Pistol, cd: 0, speed: kind === KIND_PED ? 0.9 : MOVE.run,
      burnT: 0, burnBy: -1, invulnT: 0, invisT: 0, ddT: 0, stunT: 0, hitCd: 0, lastBy: -1, lastByT: -99, drownT: 0,
      input: emptyInput(), pEnter: false, pJump: false, pNext: 0, pSpecial: false,
      color: 0xffffff, walk: 0, swat: false, climb: 0, ai: null,
      stamina: 1, winded: false, stamDelay: 0, sprinting: false, rollT: 0, rollCd: 0, rollA: 0, pRoll: false, door: 0, doorT: 0, doorCar: -1, doorSide: 0, lockId: -1, lockCar: false, lockLost: 0, lockIdle: 0, pFire: false, candId: -1, candCar: false, onCar: -1, slide: 0, slideT: 0, lockX: 0, lockY: 0,
    };
    this.chars.push(c);
    this.charMap.set(c.id, c);
    return c;
  }

  addCar(type: number, x: number, y: number, z: number, h: number): Car {
    const def = CARS[type];
    const car: Car = {
      id: this.nextId++, type, color: this.rng.pick(def.colors), x, y, z, h, px: x, py: y, pz: z, ph: h,
      vx: 0, vy: 0, vz: 0, grounded: true, pitch: 0, roll: 0, pitchV: 0, rollV: 0, over: 0, overT: 0, airT: 0, airRoll: 0, airPitch: 0, stunted: false, hp: def.hp, driver: -1, npc: false, drive: null, cop: null,
      thr: 0, steer: 0, hb: false, w: 0, turret: h, fireT: -1, sinkT: 0, dead: false, deadT: 0, lastBy: -1, lastByT: -99, rammed: false,
      mg: 0, mines: 0, oil: 0, cwp: 0, cd: 0, slipT: 0, holdT: 0, stairT: 0, doorSide: 1, door: 0, doorT: 0, spot: -1, idleT: 0, sleeping: false, siren: false, horn: 0, skid: 0,
    };
    this.cars.push(car);
    this.carMap.set(car.id, car);
    return car;
  }

  spawnParked(i: number, forceType = this.map.parking[i].type ?? -1) {
    const s = this.map.parking[i];
    let type = forceType;
    if (type < 0) {
      const r = this.rng.next();
      type = r < 0.22 ? 0 : r < 0.44 ? 1 : r < 0.55 ? 3 : r < 0.67 ? 4 : r < 0.79 ? 5 : r < 0.87 ? 6 : r < 0.95 ? CAR_MOTO : CAR_BICYCLE;
    }
    const car = this.addCar(type, s.x, s.y, s.z, s.h);
    if (!this.carFits(car, car.x, car.y, car.h, car.z)) { this.cars.pop(); this.carMap.delete(car.id); return; }
    car.spot = i;
    car.sleeping = true;
  }

  playerChar(p: Player): Char | null {
    const c = this.charMap.get(p.char);
    return c && !c.dead ? c : null;
  }
  charCar(c: Char): Car | null {
    return c.car >= 0 ? this.carMap.get(c.car) ?? null : null;
  }
  /** Position of every living player (used to keep the city alive around them). */
  anchors(): Char[] {
    const out: Char[] = [];
    for (const p of this.players) { const c = this.playerChar(p); if (c) out.push(c); }
    return out;
  }
  nearestAnchorDist(x: number, y: number): number {
    let best = 1e9;
    for (const p of this.players) {
      const c = this.playerChar(p);
      if (!c) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < best) best = d;
    }
    return best;
  }
  humanChar(): Char | null {
    return this.human >= 0 ? this.playerChar(this.players[this.human]) : null;
  }

  /** Is there room for a person here: nobody else standing on the spot, no car over it, no prop in it? */
  spotClear(x: number, y: number, z: number, skip: Char | null = null, r = CHAR_R): boolean {
    for (const o of this.chars) if (o !== skip && !o.dead && o.car < 0 && Math.abs(o.z - z) < 0.8 && Math.abs(o.x - x) < r + CHAR_R && Math.abs(o.y - y) < r + CHAR_R && Math.hypot(o.x - x, o.y - y) < r + CHAR_R) return false;
    for (const car of this.cars) if (!car.dead && Math.abs(car.z - z) < 0.8 && Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4 && this.pointInCar(car, x, y, r)) return false;
    let free = true;
    this.nearProps(x, y, 1.6, p => { if (p.st === 0 && p.type !== PropT.Cone && Math.abs(p.z - z) < 0.6 && Math.hypot(p.x - x, p.y - y) < PROPS[p.type].box[0] / 2 + r) free = false; });
    return free;
  }

  spawnPlayer(p: Player) {
    let best = this.map.spawns[0], bestD = -1;
    let first = true;
    for (const s of this.map.spawns) {
      let d = 1e9;
      for (const q of this.players) {
        if (q === p) continue;
        const c = this.playerChar(q);
        if (c) d = Math.min(d, Math.hypot(c.x - s.x, c.y - s.y));
      }
      // not on top of anyone, but close enough to get back into the fight quickly
      let sc = d < 14 ? d - 40 : d > 1e8 ? 0 : -Math.abs(d - 26);
      sc += this.rng.range(0, 10);
      if (!this.spotClear(s.x, s.y, s.z)) sc -= 25; // something is parked or standing on it
      if (first || sc > bestD) { bestD = sc; best = s; first = false; }
    }
    // if the spot is taken all the same, stand in the nearest free space beside it
    let sx = best.x, sy = best.y;
    look: if (!this.spotClear(sx, sy, best.z)) {
      for (const rad of [0.6, 1.1, 1.6]) for (let k = 0; k < 8; k++) {
        const x = best.x + Math.cos(k * Math.PI / 4) * rad, y = best.y + Math.sin(k * Math.PI / 4) * rad;
        if (Math.abs(this.world.surface(x, y, best.z + 0.3) - best.z) < 0.05 && this.canStand(x, y, best.z) && !this.world.edgeBlocks(best.x, best.y, x, y, best.z, MOVER_CHAR) && this.spotClear(x, y, best.z)) { sx = x; sy = y; break look; }
      }
    }
    const c = this.addChar(KIND_PLAYER, sx, sy, best.z);
    c.player = p.idx;
    c.color = p.color;
    c.h = this.rng.range(-Math.PI, Math.PI);
    c.invulnT = 2.5;
    p.char = c.id;
    p.heat = 0;
    p.wanted = 0; p.wrecks = 0; p.probT = 0;
  }

  setIt(idx: number) {
    this.it = idx;
    const p = this.players[idx];
    if (!p) return;
    const c = this.playerChar(p);
    if (c) { for (let i = 1; i < WP_COUNT; i++) c.ammo[i] = 0; c.wp = Wp.Pistol; }
    this.events.push({ t: 'msg', text: `${p.name} is IT`, player: -1 });
  }

  // ---------------------------------------------------------------- main step
  step() {
    this.tick++;
    this.time += DT;
    if (!this.over) {
      for (const p of this.players) {
        if (this.playerChar(p)) continue;
        p.respawnT -= DT;
        if (p.respawnT <= 0) this.spawnPlayer(p);
      }
    }
    botsStep(this);
    aiStep(this);
    for (let i = 0; i < this.chars.length; i++) this.updateChar(this.chars[i]);
    this.collideChars();
    for (let i = 0; i < this.cars.length; i++) this.updateCar(this.cars[i]);
    this.collideCars();
    this.collideCarChars();
    this.updateProps();
    this.updateProjs();
    this.updateHazards();
    this.updatePickups();
    this.updateWanted();
    this.updateMatch();
    if (this.tick % 30 === 0) this.cleanup();
  }

  private cleanup() {
    const live = new Set<number>();
    for (const p of this.players) live.add(p.char);
    this.chars = this.chars.filter(c => {
      const keep = !(c.dead && c.deadT > (live.has(c.id) ? 9 : 5)) && !(c.ai && c.ai.gone);
      if (!keep) this.charMap.delete(c.id);
      return keep;
    });
    this.cars = this.cars.filter(c => {
      const keep = !(c.dead && c.deadT > 8);
      if (!keep) this.carMap.delete(c.id);
      return keep;
    });
  }

  removeCar(car: Car) {
    car.dead = true;
    car.deadT = 99;
  }
  removeChar(c: Char) {
    c.dead = true;
    c.deadT = 99;
  }

  // ---------------------------------------------------------------- characters
  canStand(x: number, y: number, z: number): boolean {
    const w = this.world, zt = z + STEP, lim = z + CLIMB;
    if (w.surface(x, y, zt) > lim) return false;
    if (w.surface(x + CHAR_R, y, zt) > lim) return false;
    if (w.surface(x - CHAR_R, y, zt) > lim) return false;
    if (w.surface(x, y + CHAR_R, zt) > lim) return false;
    if (w.surface(x, y - CHAR_R, zt) > lim) return false;
    return true;
  }

  /** Can this character move from where it is to (nx, ny)? Checks solids and thin edges. */
  canMove(c: Char, nx: number, ny: number): boolean {
    const w = this.world, z = c.z, r = CHAR_R;
    // zt is how high to look for ground; lim is how high a surface may be and still be stepped on to
    const zt = z + STEP, lim = z + (c.grounded ? CLIMB : AIR_CLIMB);
    if (w.surface(nx, ny, zt) > lim) return false;
    // Body width: a side that is already touching a wall (for example after stepping
    // off a stair beside it) must not stop the character moving away from that wall.
    if (w.surface(nx + r, ny, zt) > lim && !(nx <= c.x && w.surface(c.x + r, c.y, zt) > lim)) return false;
    if (w.surface(nx - r, ny, zt) > lim && !(nx >= c.x && w.surface(c.x - r, c.y, zt) > lim)) return false;
    if (w.surface(nx, ny + r, zt) > lim && !(ny <= c.y && w.surface(c.x, c.y + r, zt) > lim)) return false;
    if (w.surface(nx, ny - r, zt) > lim && !(ny >= c.y && w.surface(c.x, c.y - r, zt) > lim)) return false;
    return !this.edgeBars(c, c.x, c.y, nx, ny);
  }

  /**
   * Thin edges (rails, fences, walls) against a character's body, treated as a circle
   * against the line each edge stands on. A move is barred if the centre would cross an
   * edge, or if it would bring the body further into one. A move that takes the body
   * away from an edge it already overlaps is always allowed, so a character who ends up
   * astride a rail (after a vault, a jump, or a shove from a car) can always step off it.
   */
  private edgeBars(c: Char, x0: number, y0: number, x1: number, y1: number): boolean {
    const w = this.world, r = CHAR_R, z = c.z, l = Math.floor(z + 0.05);
    const stops = (t: number) => w.edgeStops(t, l, z, MOVER_CHAR) && !(t === Edge.Rail && c.rollT > 0);
    const gx0 = Math.floor(Math.min(x0, x1) - r), gx1 = Math.floor(Math.max(x0, x1) + r);
    const gy0 = Math.floor(Math.min(y0, y1) - r), gy1 = Math.floor(Math.max(y0, y1) + r);
    // edges on lines of constant x: the east side of cell (X - 1, row)
    for (let X = gx0 + 1; X <= gx1; X++)
      for (let row = gy0; row <= gy1; row++) {
        if (!stops(w.edgeAt(X - 1, row, l, 1))) continue;
        if (segBars(x0 - X, y0 - row, x1 - X, y1 - row, r)) return true;
      }
    // edges on lines of constant y: the south side of cell (col, Y - 1); same test with the axes swapped
    for (let Y = gy0 + 1; Y <= gy1; Y++)
      for (let col = gx0; col <= gx1; col++) {
        if (!stops(w.edgeAt(col, Y - 1, l, 2))) continue;
        if (segBars(y0 - Y, x0 - col, y1 - Y, x1 - col, r)) return true;
      }
    return false;
  }

  /** How far the character's body is inside the nearest thin edge, as a push (dx, dy) that would clear it; null if clear. */
  private edgePush(c: Char): [number, number] | null {
    const w = this.world, r = CHAR_R, z = c.z, l = Math.floor(z + 0.05);
    const cx = Math.floor(c.x), cy = Math.floor(c.y);
    let best: [number, number] | null = null, bd = r - 0.005;
    const tryEdge = (px: number, py: number, t: number) => {
      // px,py: nearest point of the edge to the character
      if (!w.edgeStops(t, l, z, MOVER_CHAR)) return;
      const ex = c.x - px, ey = c.y - py, d = Math.hypot(ex, ey);
      if (d >= bd) return;
      bd = d;
      best = d > 1e-4 ? [(ex / d) * (r - d), (ey / d) * (r - d)] : [r, 0];
    };
    for (let X = cx; X <= cx + 1; X++) for (let row = cy - 1; row <= cy + 1; row++) {
      const t = w.edgeAt(X - 1, row, l, 1);
      if (t) tryEdge(X, clamp(c.y, row, row + 1), t);
    }
    for (let Y = cy; Y <= cy + 1; Y++) for (let col = cx - 1; col <= cx + 1; col++) {
      const t = w.edgeAt(col, Y - 1, l, 2);
      if (t) tryEdge(clamp(c.x, col, col + 1), Y, t);
    }
    return best;
  }

  /** The car whose roof is under this point at about this height, if any, and the height of that roof. */
  private roofUnder(x: number, y: number, z: number): Car | null {
    let found: Car | null = null, top = -1e9;
    for (const car of this.cars) {
      if (car.dead || car.sinkT > 0) continue;
      const def = CARS[car.type];
      if (def.bike) continue; // nothing to stand on
      if (Math.abs(x - car.x) > def.len / 2 + 0.1 || Math.abs(y - car.y) > def.len / 2 + 0.1) continue;
      const fx = Math.cos(car.h), fy = Math.sin(car.h);
      const lx = (x - car.x) * fx + (y - car.y) * fy, ly = -(x - car.x) * fy + (y - car.y) * fx;
      if (Math.abs(lx) > def.len / 2 || Math.abs(ly) > def.wid / 2) continue;
      const roof = car.z + ROOF_BASE + def.hgt;
      if (z >= roof - ROOF_STEP && z <= roof + 0.6 && roof > top) { top = roof; found = car; }
    }
    return found;
  }

  /** Ladder on the side of the character's cell that it is standing next to, at a given height; -1 if none. */
  private ladderSide(c: Char, z: number): number {
    const w = this.world;
    const cx = Math.floor(c.x), cy = Math.floor(c.y), l = Math.floor(z + 0.05);
    const fx = c.x - cx, fy = c.y - cy;
    for (let d = 0; d < 4; d++) {
      const near = d === 0 ? fy < 0.5 : d === 2 ? fy > 0.5 : d === 1 ? fx > 0.5 : fx < 0.5;
      if (near && w.edgeAt(cx, cy, l, d) === Edge.Ladder) return d;
    }
    return -1;
  }

  private updateChar(c: Char) {
    c.px = c.x; c.py = c.y; c.pz = c.z;
    if (c.dead) { c.deadT += DT; return; }
    if (c.cd > 0) c.cd -= DT;
    if (c.invulnT > 0) c.invulnT -= DT;
    if (c.invisT > 0) c.invisT -= DT;
    if (c.ddT > 0) c.ddT -= DT;
    if (c.stunT > 0) c.stunT -= DT;
    if (c.hitCd > 0) c.hitCd -= DT;
    if (c.burnT > 0) {
      c.burnT -= DT;
      this.hurt(c, 26 * DT, c.burnBy, 'fire');
      if (c.dead) return;
    }
    let inp = c.input;
    const enterEdge = inp.enter && !c.pEnter;
    const nextEdge = inp.wnext !== 0 && c.pNext === 0;
    const specEdge = inp.special && !c.pSpecial;
    const jumpEdge = inp.jump && !c.pJump;
    const rollEdge = inp.roll && !c.pRoll;
    c.pEnter = inp.enter; c.pNext = inp.wnext; c.pSpecial = inp.special; c.pJump = inp.jump; c.pRoll = inp.roll;
    if (c.rollCd > 0) c.rollCd -= DT;

    if (c.car >= 0) {
      c.lockId = -1; c.candId = -1; c.onCar = -1; // no lock-on or target marker from inside a vehicle
      const car = this.carMap.get(c.car);
      if (!car || car.dead) { c.car = -1; c.door = 0; }
      else {
        c.x = car.x; c.y = car.y; c.z = car.z; c.h = car.h; c.vx = car.vx; c.vy = car.vy;
        // getting out: hands are off the controls until the door is open
        if (c.door === 5) {
          car.doorT = 0.25; car.doorSide = c.doorSide || 1;
          c.doorT -= DT;
          if (c.doorT <= 0) this.exitCar(c, car);
          return;
        }
        if (CARS[car.type].bike) {
          // a rider has their hands free enough for a handgun, fired where they aim (or straight ahead)
          if (nextEdge) this.cycleWeapon(c, inp.wnext);
          if (inp.fire && c.cd <= 0 && (c.wp === Wp.Pistol || c.wp === Wp.SMG) && this.canAttack(c)) { if (inp.face != null) c.h = inp.face; this.fireChar(c, car.id); }
        } else {
          if (nextEdge) this.cycleCarWeapon(car);
          if (inp.fire && this.canAttack(c)) this.fireCar(c, car);
        }
        if (specEdge) this.dropCarItem(c, car);
        if (enterEdge) { c.door = 5; c.doorT = EXIT_T; c.doorSide = this.freeDoor(car, c, true); this.events.push({ t: 'door', x: car.x, y: car.y, z: car.z }); }
        return;
      }
    }

    // getting into a car: walk to the door, open it, drag out whoever is driving, climb in
    let cancelled = false;
    if (c.door > 0) {
      // jumping, rolling, shooting or pressing enter again calls it off, until you are climbing in
      if (c.door < 4 && (jumpEdge || rollEdge || enterEdge || inp.fire)) { c.door = 0; cancelled = true; }
      else {
        const r = this.doorStep(c);
        if (r === true) return;
        if (r) inp = r;
      }
    }

    // facing and desired velocity
    let mx = inp.mx, my = inp.my;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    if (this.cfg.autoTarget && c.player >= 0 && !this.players[c.player].bot) this.updateLock(c, inp);
    else { c.lockId = -1; c.candId = -1; }
    if (c.stunT <= 0) {
      const lk = c.lockId >= 0 ? this.lockPos(c) : null;
      if (lk) c.h = Math.atan2(lk.y - c.y, lk.x - c.x); // a locked target holds the character's facing
      else if (inp.face != null) c.h = inp.face;
      else if (ml > 0.1) {
        const want = Math.atan2(my, mx);
        c.h += clamp(angDiff(want, c.h), -12 * DT, 12 * DT);
      }
    } else { mx = 0; my = 0; }
    let sp = c.speed;
    // sprint and stamina (players and bots; other characters set their own speed)
    c.sprinting = false;
    if (c.kind === KIND_PLAYER) {
      if (inp.sprint && ml > 0.1 && !c.winded && c.grounded && c.rollT <= 0 && c.stunT <= 0) {
        c.sprinting = true;
        sp = MOVE.sprint;
        c.stamina -= DT / MOVE.sprintSecs;
        c.stamDelay = MOVE.refillDelay;
        if (c.stamina <= 0) { c.stamina = 0; c.winded = true; }
      } else if (c.stamDelay > 0) c.stamDelay -= DT;
      else if (c.stamina < 1) {
        c.stamina = Math.min(1, c.stamina + DT / MOVE.refillSecs);
        if (c.winded && c.stamina >= MOVE.windedUntil) c.winded = false;
      }
    }
    // roll: a quick dodge that also carries you over a rail and puts out fire
    if (rollEdge && c.kind === KIND_PLAYER && c.rollT <= 0 && c.rollCd <= 0 && c.grounded && c.stunT <= 0 && c.climb === 0 && c.stamina >= MOVE.rollCost * 0.5) {
      c.rollT = MOVE.rollSecs; c.rollCd = MOVE.rollCooldown;
      c.rollA = ml > 0.1 ? Math.atan2(my, mx) : c.h;
      c.stamina = Math.max(0, c.stamina - MOVE.rollCost); c.stamDelay = MOVE.refillDelay;
      c.burnT = 0;
    }
    if (c.rollT > 0) {
      c.rollT -= DT;
      const rs = MOVE.rollDist / MOVE.rollSecs;
      c.vx = Math.cos(c.rollA) * rs; c.vy = Math.sin(c.rollA) * rs;
      if (c.rollT <= 0) { c.vx *= 0.35; c.vy *= 0.35; }
    } else if (c.grounded) {
      const a = 1 - Math.exp(-16 * DT);
      c.vx += (mx * sp - c.vx) * a;
      c.vy += (my * sp - c.vy) * a;
      if (jumpEdge && c.stunT <= 0) {
        c.vz = c.sprinting ? MOVE.sprintJumpVz : MOVE.jumpVz; c.grounded = false; c.fallFrom = c.z; c.climb = 0;
        const f = c.sprinting ? MOVE.sprintJumpSpeed : Math.max(Math.hypot(c.vx, c.vy), sp * 0.9);
        const ja = c.sprinting && ml > 0.1 ? Math.atan2(my, mx) : c.h;
        c.vx = Math.cos(ja) * f; c.vy = Math.sin(ja) * f;
        // jumping off a moving car keeps its speed
        const under = c.onCar >= 0 ? this.carMap.get(c.onCar) : undefined;
        if (under) { c.vx += under.vx; c.vy += under.vy; }
      }
    } else {
      c.vx += mx * sp * 1.5 * DT;
      c.vy += my * sp * 1.5 * DT;
    }
    const dx = c.vx * DT, dy = c.vy * DT;
    if (dx !== 0 || dy !== 0) {
      if (this.canMove(c, c.x + dx, c.y + dy)) { c.x += dx; c.y += dy; }
      else if (this.canMove(c, c.x + dx, c.y)) { c.x += dx; c.vy = 0; }
      else if (this.canMove(c, c.x, c.y + dy)) { c.y += dy; c.vx = 0; }
      else { c.vx = 0; c.vy = 0; }
      c.walk += Math.hypot(dx, dy);
    }
    // standing on a car roof: the car carries you with it
    if (c.onCar >= 0 && c.grounded) {
      const under = this.carMap.get(c.onCar);
      if (under && !under.dead) {
        const cx = under.vx * DT, cy = under.vy * DT;
        if (this.canMove(c, c.x + cx, c.y + cy)) { c.x += cx; c.y += cy; }
      }
    }
    // a body that has ended up inside a rail or fence is eased back out of it
    if (c.rollT <= 0) {
      const push = this.edgePush(c);
      if (push) {
        const pl = Math.hypot(push[0], push[1]), k = Math.min(1, (2.5 * DT) / pl);
        const px = c.x + push[0] * k, py = c.y + push[1] * k;
        if (this.canStand(px, py, c.z)) { c.x = px; c.y = py; }
      }
    }
    if (c.slideT > 0) c.slideT -= DT;
    this.charProps(c);
    const w = this.world;
    let g = w.surface(c.x, c.y, c.z + STEP);
    let gm = w.hitMat;
    // car roofs are ground too: jump on to a car and you land on it
    // (only someone in the air or already on a roof can be over one, which keeps this cheap)
    const wasOn = c.onCar;
    c.onCar = -1;
    if (c.climb === 0 && (!c.grounded || wasOn >= 0)) {
      const rc = this.roofUnder(c.x, c.y, c.z);
      if (rc) { const roof = rc.z + ROOF_BASE + CARS[rc.type].hgt; if (roof > g) { g = roof; gm = 0; c.onCar = rc.id; } }
    }
    // ladders: push into one to climb, step off a roof above one to climb down, jump to let go
    if (c.climb < 0) {
      if (jumpEdge) { c.climb = 0; c.fallFrom = c.z; }
      else if (c.z - g < 0.05) { c.z = g; c.climb = 0; c.grounded = true; c.vz = 0; }
      else if (this.ladderSide(c, c.z - 0.3) < 0) { c.climb = 0; c.fallFrom = c.z; }
      else { c.z = Math.max(g, c.z - 2.4 * DT); c.vz = 0; c.grounded = false; c.fallFrom = c.z; }
    } else if (ml > 0.1 && c.stunT <= 0) {
      const d = this.ladderSide(c, c.z);
      const push = d < 0 ? 0 : d === 0 ? -my : d === 2 ? my : d === 1 ? mx : -mx;
      if (push > 0.3) { c.climb = 1; c.z += 1.6 * DT; c.vz = 0; c.grounded = false; c.fallFrom = c.z; }
      else if (c.climb > 0) c.climb = 0;
    } else if (c.climb > 0) c.climb = 0;
    if (c.climb !== 0) { c.vx *= 0.8; c.vy *= 0.8; }
    else if (c.grounded) {
      if (g >= c.z - STEP - 0.02) { if (g <= c.z + STEP) c.z = g; }
      else {
        c.grounded = false; c.vz = 0; c.fallFrom = c.z;
        if (this.ladderSide(c, c.z - 0.6) >= 0) c.climb = -1;
      }
    } else {
      c.vz -= 15 * DT;
      c.z += c.vz * DT;
      if (c.z > c.fallFrom) c.fallFrom = c.z;
      if (c.z <= g) {
        c.z = g; c.grounded = true;
        const fall = c.fallFrom - g;
        c.vz = 0;
        if (fall > MOVE.fallSafe && gm !== Mat.Water) {
          this.hurt(c, fall > MOVE.fallFatal ? 999 : MOVE.fallBase + (fall - MOVE.fallSafe) * MOVE.fallPer, -1, 'fall');
          c.stunT = Math.max(c.stunT, MOVE.fallStun);
          if (c.dead) return;
        }
      }
    }
    if (c.grounded && gm === Mat.Water) {
      if (c.drownT === 0) this.events.push({ t: 'splash', x: c.x, y: c.y, z: c.z });
      c.drownT += DT;
      c.vx *= 0.8; c.vy *= 0.8;
      if (c.drownT > 0.3) { c.invulnT = 0; this.hurt(c, 999, -1, 'water'); return; }
    }

    if (nextEdge) this.cycleWeapon(c, inp.wnext);
    const heavy = c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov;
    if (inp.fire && c.stunT <= 0 && c.climb === 0 && c.rollT <= 0 && !(c.sprinting && heavy) && this.canAttack(c)) {
      if (c.wp === Wp.Electro) this.fireElectro(c);
      else if (c.cd <= 0) this.fireChar(c);
    }
    if (enterEdge && !cancelled && c.door === 0 && c.stunT <= 0 && c.grounded) this.tryEnter(c);
  }

  canAttack(c: Char): boolean {
    return !(this.cfg.mode === 'tag' && c.player >= 0 && c.player === this.it);
  }

  cycleWeapon(c: Char, dir: number) {
    for (let i = 1; i <= WP_COUNT; i++) {
      const k = (c.wp + dir * i + WP_COUNT * 4) % WP_COUNT;
      if (k === Wp.Pistol || c.ammo[k] > 0) { c.wp = k; return; }
    }
  }
  bestWeapon(c: Char) {
    const order = [Wp.Rocket, Wp.Electro, Wp.Flame, Wp.SMG, Wp.Shotgun, Wp.Grenade, Wp.Molotov];
    for (const k of order) if (c.ammo[k] > 0) { c.wp = k; return; }
    c.wp = Wp.Pistol;
  }

  private muzzle(c: Char): [number, number, number] {
    let ox = c.x + Math.cos(c.h) * 0.32, oy = c.y + Math.sin(c.h) * 0.32;
    const oz = c.z + 0.5;
    if (this.world.solidAt(ox, oy, oz)) { ox = c.x; oy = c.y; }
    return [ox, oy, oz];
  }

  addProj(k: number, x: number, y: number, z: number, ang: number, speed: number, life: number, dmg: number, by: number, src: number, srcCar: number, vz = 0): Proj {
    const p: Proj = { k, x, y, z, px: x, py: y, pz: z, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, vz, life, by, src, srcCar, dmg, hit: k === PK_FLAME ? [] : null, rest: false };
    this.projs.push(p);
    return p;
  }

  /** Gentle aim assist for human players: nudge the shot towards a target near the crosshair. */
  private assist(c: Char, range: number): number {
    const cone = this.cfg.aimAssist;
    const lk = c.lockId >= 0 ? this.lockPos(c) : null;
    if (lk) { const t = Math.hypot(lk.x - c.x, lk.y - c.y) / 24; return Math.atan2(lk.y + lk.vy * t - c.y, lk.x + lk.vx * t - c.x); }
    if (!cone || c.player < 0 || this.players[c.player].bot) return c.h;
    return this.assistAngle(c, range, cone, c.h) ?? c.h;
  }

  /** The aim-corrected angle to the target nearest the given aim direction within a cone, or null if nobody is there. */
  private assistAngle(c: Char, range: number, cone: number, from: number): number | null {
    let best: number | null = null, bs = cone;
    const consider = (x: number, y: number, z: number, vx: number, vy: number) => {
      const dx = x - c.x, dy = y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + 1 || dist < 0.4 || Math.abs(z - c.z) > 0.8) return;
      const t = dist / 24;
      const a = Math.atan2(dy + vy * t, dx + vx * t);
      const e = Math.abs(angDiff(a, from));
      if (e < bs && this.world.los(c.x, c.y, c.z, x, y, z)) { bs = e; best = a; }
    };
    for (const o of this.chars) if (!o.dead && o.car < 0 && o.id !== c.id && !(o.invisT > 0)) consider(o.x, o.y, o.z, o.vx, o.vy);
    for (const car of this.cars) if (!car.dead && (car.driver >= 0 || car.npc)) consider(car.x, car.y, car.z, car.vx, car.vy);
    return best;
  }

  // ---- soft lock ---------------------------------------------------------------
  /** Where the character's locked target is now, or null if it is gone. */
  lockPos(c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null {
    return c.lockId < 0 ? null : this.targetPos(c.lockId, c.lockCar);
  }
  /** Where the target that fire would lock on to is now, or null if there is none. */
  candPos(c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null {
    return c.candId < 0 ? null : this.targetPos(c.candId, c.candCar);
  }
  private targetPos(id: number, isCar: boolean) {
    if (isCar) { const car = this.carMap.get(id); return car && !car.dead && car.sinkT <= 0 && car.fireT < 0 ? car : null; } // a car already burning needs no more shooting
    const o = this.charMap.get(id);
    return o && !o.dead && o.car < 0 && !(o.invisT > 0) ? o : null;
  }

  /** Everything this character could lock on to, with a weight (lower is preferred). */
  private lockCandidates(c: Char, each: (id: number, isCar: boolean, x: number, y: number, weight: number) => void) {
    const range = WDEF[c.wp].range + 1;
    const ok = (x: number, y: number, z: number) => {
      const dist = Math.hypot(x - c.x, y - c.y);
      return dist <= range && dist >= 0.4 && Math.abs(z - c.z) <= 0.8 && this.world.los(c.x, c.y, c.z, x, y, z);
    };
    for (const o of this.chars) {
      if (o.dead || o.car >= 0 || o.id === c.id || o.invisT > 0 || !ok(o.x, o.y, o.z)) continue;
      each(o.id, false, o.x, o.y, o.kind === KIND_PLAYER ? 0 : o.kind === KIND_COP ? 1.5 : 100);
    }
    // any car can be aimed at: traffic, parked or driven. Only one with a player at the wheel
    // counts as an enemy (for passing the lock on after a kill).
    for (const car of this.cars) {
      if (car.dead || car.sinkT > 0 || car.fireT >= 0 || !ok(car.x, car.y, car.z)) continue;
      each(car.id, true, car.x, car.y, this.driverPlayer(car) >= 0 ? 0.5 : 100);
    }
  }

  private setLock(c: Char, id: number, isCar: boolean) {
    c.lockId = id; c.lockCar = isCar; c.lockLost = 0; c.lockIdle = 0;
    const t = this.targetPos(id, isCar);
    if (t) { c.lockX = t.x; c.lockY = t.y; }
  }

  /** Everyone this character could lock on to right now (in range and in sight), for the client to pick from under the cursor. */
  lockables(c: Char): { id: number; isCar: boolean; x: number; y: number; z: number }[] {
    const out: { id: number; isCar: boolean; x: number; y: number; z: number }[] = [];
    if (c.car >= 0 || c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov) return out;
    this.lockCandidates(c, (id, isCar, x, y) => { const t = this.targetPos(id, isCar); if (t) out.push({ id, isCar, x, y, z: t.z }); });
    return out;
  }

  /**
   * The target fire would snap to. With a cursor it is whoever the client says the cursor
   * is on, provided they can really be hit from here. Without one (keys only) it is the
   * nearest target inside a narrow cone ahead.
   */
  private findLock(c: Char, aim: number, inp: Input): void {
    let best = -1, bestCar = false, bs = 1e9;
    this.lockCandidates(c, (id, isCar, x, y) => {
      let s: number;
      if (inp.aimId !== -2) {
        if (id !== inp.aimId || isCar !== inp.aimCar) return;
        s = 0;
      } else {
        // keys only: anyone in a broad arc ahead, favouring whoever is most nearly straight
        // ahead and then whoever is nearer; somebody right beside you counts at any angle in front
        const off = Math.abs(angDiff(Math.atan2(y - c.y, x - c.x), aim));
        const dist = Math.hypot(x - c.x, y - c.y);
        if (off > (dist < KEY_NEAR ? 1.6 : KEY_CONE)) return;
        s = dist + off * 4;
      }
      if (s < bs) { bs = s; best = id; bestCar = isCar; }
    });
    c.candId = best; c.candCar = bestCar;
  }

  /** After a kill: lock the nearest enemy within LOCK_CHAIN blocks of where the last target fell (never a pedestrian). */
  private chainLock(c: Char) {
    let best = -1, bestCar = false, bs = LOCK_CHAIN;
    this.lockCandidates(c, (id, isCar, x, y, weight) => {
      if (weight >= 100) return;
      const s = Math.hypot(x - c.lockX, y - c.lockY);
      if (s < bs) { bs = s; best = id; bestCar = isCar; }
    });
    if (best >= 0) this.setLock(c, best, bestCar);
  }

  /** Move the lock to the next target lying in a given direction from the current one (a flick of the aim). */
  private flickLock(c: Char, from: { x: number; y: number }, dir: number) {
    let best = -1, bestCar = false, bs = 1e9;
    this.lockCandidates(c, (id, isCar, x, y, weight) => {
      if (id === c.lockId || weight >= 100) return;
      const dx = x - from.x, dy = y - from.y;
      const off = Math.abs(angDiff(Math.atan2(dy, dx), dir));
      if (off > 1.0) return;
      const s = Math.hypot(dx, dy) * (1 + off) + weight;
      if (s < bs) { bs = s; best = id; bestCar = isCar; }
    });
    if (best >= 0) this.setLock(c, best, bestCar);
  }

  /**
   * Lock-on in the manner of the console games: pressing fire snaps to a target, the lock
   * holds for as long as fire is held, and letting go releases it. Tapping fire snaps again.
   */
  private updateLock(c: Char, inp: Input) {
    const fireEdge = inp.fire && !c.pFire; c.pFire = inp.fire;
    // skill shots stay manual: no lock for rockets or thrown weapons.
    // Keys-only schemes send no aim direction while running: the character's facing stands in for it.
    const aim = inp.face ?? c.h;
    if (c.car >= 0 || c.stunT > 0 || c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov) { c.lockId = -1; c.candId = -1; return; }
    const t = this.lockPos(c);
    if (c.lockId >= 0) {
      let drop = !t;
      // the target is dead: while fire is still held, pass the lock to the enemy beside them
      if (!t && inp.fire) {
        c.lockId = -1;
        this.chainLock(c);
        if (c.lockId >= 0) return;
      }
      if (t) {
        c.lockX = t.x; c.lockY = t.y;
        if (Math.hypot(t.x - c.x, t.y - c.y) > WDEF[c.wp].range + 2.5 || Math.abs(t.z - c.z) > 1.2) drop = true;
        c.lockLost = this.world.los(c.x, c.y, c.z, t.x, t.y, t.z) ? 0 : c.lockLost + DT;
        if (c.lockLost > 0.4) drop = true;
        // letting go of fire lets go of the target (with a moment's grace for quick repeated clicks)
        c.lockIdle = inp.fire ? 0 : c.lockIdle + DT;
        if (c.lockIdle > 0.3) drop = true;
      }
      if (drop) c.lockId = -1;
    }
    if (c.lockId >= 0) {
      c.candId = -1;
      if (inp.lockDir != null && t) this.flickLock(c, t, inp.lockDir);
      return;
    }
    // not locked: keep the preview current, and take it when fire is pressed
    this.findLock(c, aim, inp);
    if (fireEdge && c.candId >= 0) { this.setLock(c, c.candId, c.candCar); c.candId = -1; }
  }

  private fireChar(c: Char, srcCar = -1) {
    const wp = c.wp, d = WDEF[wp];
    const mul = c.ddT > 0 ? 2 : 1;
    const by = c.kind === KIND_COP ? -2 : c.player;
    const [ox, oy, oz] = this.muzzle(c);
    c.cd = d.cd;
    if (c.kind === KIND_PLAYER && wp !== Wp.Pistol) {
      c.ammo[wp]--;
      if (c.ammo[wp] <= 0) { c.ammo[wp] = 0; this.bestWeapon(c); }
    }
    const r = this.rng;
    const aim = this.assist(c, d.range);
    if (wp === Wp.Pistol || wp === Wp.SMG || wp === Wp.Shotgun) {
      for (let i = 0; i < d.pellets; i++)
        this.addProj(PK_BULLET, ox, oy, oz, aim + (r.next() - 0.5) * 2 * d.spread * (c.sprinting ? 2 : 1), d.speed * r.range(0.9, 1.1), d.life, d.dmg * mul, by, c.id, srcCar);
    } else if (wp === Wp.Rocket) {
      this.addProj(PK_ROCKET, ox, oy, oz, aim, d.speed, d.life, d.dmg * mul, by, c.id, -1);
    } else if (wp === Wp.Flame) {
      const p = this.addProj(PK_FLAME, ox, oy, oz, c.h + (r.next() - 0.5) * 2 * d.spread, d.speed, d.life, d.dmg * mul, by, c.id, -1);
      p.vx += c.vx * 0.5; p.vy += c.vy * 0.5;
    } else {
      const p = this.addProj(wp === Wp.Grenade ? PK_GRENADE : PK_MOLOTOV, ox, oy, oz, c.h, d.speed, d.life, d.dmg * mul, by, c.id, -1, 4.2);
      p.vx += c.vx * 0.6; p.vy += c.vy * 0.6;
    }
    if (wp !== Wp.Flame || this.tick % 6 === 0) {
      this.events.push({ t: 'shot', x: ox, y: oy, z: oz, wp, h: c.h });
      scarePeds(this, c.x, c.y, d.noise);
    }
  }

  private fireElectro(c: Char) {
    if (c.kind === KIND_PLAYER) {
      if (c.ammo[Wp.Electro] <= 0) { this.bestWeapon(c); return; }
      c.ammo[Wp.Electro] -= 0.5;
      if (c.ammo[Wp.Electro] <= 0) { c.ammo[Wp.Electro] = 0; this.bestWeapon(c); }
    }
    const d = WDEF[Wp.Electro];
    const mul = c.ddT > 0 ? 2 : 1;
    const pts: number[] = [c.x + Math.cos(c.h) * 0.3, c.y + Math.sin(c.h) * 0.3, c.z + 0.5];
    let fx = c.x, fy = c.y, fz = c.z, range = d.range, cone = 0.75;
    const used = new Set<number>([c.id]);
    for (let hop = 0; hop < 3; hop++) {
      let best: Char | Car | null = null, bd = range, isCar = false;
      for (const o of this.chars) {
        if (o.dead || o.car >= 0 || used.has(o.id)) continue;
        const dd = Math.hypot(o.x - fx, o.y - fy);
        if (dd >= bd || Math.abs(o.z - fz) > 0.9) continue;
        if (hop === 0 && Math.abs(angDiff(Math.atan2(o.y - fy, o.x - fx), c.h)) > cone) continue;
        if (!this.world.los(fx, fy, fz, o.x, o.y, o.z)) continue;
        best = o; bd = dd; isCar = false;
      }
      for (const o of this.cars) {
        if (o.dead || used.has(o.id) || o.id === c.car) continue;
        const dd = Math.hypot(o.x - fx, o.y - fy) - 0.5;
        if (dd >= bd || Math.abs(o.z - fz) > 0.9) continue;
        if (hop === 0 && Math.abs(angDiff(Math.atan2(o.y - fy, o.x - fx), c.h)) > cone) continue;
        best = o; bd = dd; isCar = true;
      }
      if (!best) break;
      used.add(best.id);
      const scale = hop === 0 ? 1 : 0.6;
      if (isCar) this.damageCar(best as Car, 60 * mul * scale * DT, c.player);
      else { const o = best as Char; this.hurt(o, d.dmg * mul * scale * DT, c.player, 'electro'); o.stunT = Math.max(o.stunT, 0.15); }
      pts.push(best.x, best.y, best.z + 0.45);
      fx = best.x; fy = best.y; fz = best.z; range = 2.5;
    }
    if (pts.length === 3) pts.push(c.x + Math.cos(c.h) * 1.6 + this.rng.range(-0.3, 0.3), c.y + Math.sin(c.h) * 1.6 + this.rng.range(-0.3, 0.3), c.z + 0.5);
    if (this.tick % 2 === 0) this.events.push({ t: 'arc', pts });
    if (this.tick % 8 === 0) { this.events.push({ t: 'shot', x: c.x, y: c.y, z: c.z, wp: Wp.Electro, h: c.h }); scarePeds(this, c.x, c.y, 5); }
  }

  private cycleCarWeapon(car: Car) {
    const has = [car.mg > 0 || car.type === CAR_TANK, car.mines > 0, car.oil > 0];
    for (let i = 1; i <= 3; i++) { const k = (car.cwp + i) % 3; if (has[k]) { car.cwp = k; return; } }
  }
  private fireCar(c: Char, car: Car) {
    if (car.cd > 0) return;
    const def = CARS[car.type];
    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    if (car.type === CAR_TANK) {
      // the shell leaves along the turret, wherever the hull is pointing
      car.cd = 1.3;
      const tx = Math.cos(car.turret), ty = Math.sin(car.turret), reach = def.len * 0.75 + 0.3;
      this.addProj(PK_SHELL, car.x + tx * reach, car.y + ty * reach, car.z + 0.6, car.turret, 15, 1.1, 160, c.player, c.id, car.id);
      this.events.push({ t: 'shot', x: car.x, y: car.y, z: car.z, wp: Wp.Rocket, h: car.turret });
      scarePeds(this, car.x, car.y, 12);
      return;
    }
    if (car.cwp === 0 && car.mg <= 0) this.cycleCarWeapon(car);
    if (car.cwp === 0 && car.mg > 0) {
      car.cd = 0.1; car.mg--;
      const side = (car.mg & 1) ? 0.3 : -0.3;
      const ox = car.x + fx * (def.len / 2 + 0.15) - fy * side, oy = car.y + fy * (def.len / 2 + 0.15) + fx * side;
      const p = this.addProj(PK_BULLET, ox, oy, car.z + 0.45, car.h + (this.rng.next() - 0.5) * 0.06, 26, 0.45, 12, c.player, c.id, car.id);
      p.vx += car.vx * 0.5; p.vy += car.vy * 0.5;
      if (car.mg % 2 === 0) { this.events.push({ t: 'shot', x: ox, y: oy, z: car.z + 0.45, wp: Wp.SMG, h: car.h }); scarePeds(this, car.x, car.y, 8); }
    } else if (car.cwp > 0) this.dropCarItem(c, car);
  }
  private dropCarItem(c: Char, car: Car) {
    if (car.cd > 0) return;
    const def = CARS[car.type];
    const bx = car.x - Math.cos(car.h) * (def.len / 2 + 0.45), by = car.y - Math.sin(car.h) * (def.len / 2 + 0.45);
    const useMine = car.mines > 0 && (car.cwp === 1 || car.oil <= 0);
    if (useMine) { car.mines--; car.cd = 0.5; this.mines.push({ x: bx, y: by, z: car.z, by: c.player, arm: 0.8, srcCar: car.id }); this.events.push({ t: 'door', x: bx, y: by, z: car.z }); }
    else if (car.oil > 0) { car.oil--; car.cd = 0.5; this.oils.push({ x: bx, y: by, z: car.z, life: 25 }); this.events.push({ t: 'door', x: bx, y: by, z: car.z }); }
  }

  // ---------------------------------------------------------------- cars: enter / exit
  distToCar(car: Car, x: number, y: number): number {
    const def = CARS[car.type];
    const dx = x - car.x, dy = y - car.y;
    const c = Math.cos(car.h), s = Math.sin(car.h);
    const lx = Math.abs(dx * c + dy * s) - def.len / 2, ly = Math.abs(-dx * s + dy * c) - def.wid / 2;
    return Math.hypot(Math.max(lx, 0), Math.max(ly, 0));
  }
  pointInCar(car: Car, x: number, y: number, m: number): boolean {
    const def = CARS[car.type];
    const dx = x - car.x, dy = y - car.y;
    const c = Math.cos(car.h), s = Math.sin(car.h);
    return Math.abs(dx * c + dy * s) < def.len / 2 + m && Math.abs(-dx * s + dy * c) < def.wid / 2 + m;
  }

  placeBeside(c: Char, car: Car): boolean {
    const def = CARS[car.type];
    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    const side = def.wid / 2 + 0.36, end = def.len / 2 + 0.36;
    const q = def.len * 0.3;
    // the middle of each side, each end, then the four quarters, so a whole crew can find room
    const opts = [[fy * side, -fx * side], [-fy * side, fx * side], [-fx * end, -fy * end], [fx * end, fy * end],
      [fy * side + fx * q, -fx * side + fy * q], [-fy * side + fx * q, fx * side + fy * q], [fy * side - fx * q, -fx * side - fy * q], [-fy * side - fx * q, fx * side - fy * q]];
    // first choice is a side with nobody and nothing standing there; failing that, any side that can be stood on
    for (const strict of [true, false]) for (const o of opts) {
      const x = car.x + o[0], y = car.y + o[1];
      if (strict && !this.spotClear(x, y, car.z, c)) continue;
      // not on the far side of a wall or fence from the car
      if (this.canStand(x, y, car.z) && !this.world.edgeBlocks(car.x, car.y, x, y, car.z, MOVER_CHAR)) { c.x = x; c.y = y; c.z = car.z; c.grounded = false; c.vz = 0; c.fallFrom = car.z; return true; }
    }
    c.x = car.x; c.y = car.y; c.z = car.z + def.hgt; c.grounded = false; c.vz = 0; c.fallFrom = c.z;
    return true;
  }

  /** Where somebody stands to use a door: beside the car, level with the front seats. Side 0 has no door: it is wherever the character already is. */
  doorPoint(car: Car, side: number, c: Char | null = null): [number, number] {
    if (side === 0) return c ? [c.x, c.y] : [car.x, car.y];
    const def = CARS[car.type];
    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    const out = side * (def.wid / 2 + 0.3), along = def.len * 0.05;
    return [car.x + fx * along - fy * out, car.y + fy * along + fx * out];
  }
  /** Can a door be used: ground to stand on beside it, and no wall or fence between it and the car? */
  private doorUsable(car: Car, side: number): boolean {
    const [x, y] = this.doorPoint(car, side);
    return Math.abs(this.world.surface(x, y, car.z + 0.3) - car.z) < 0.3 && this.canStand(x, y, car.z) && !this.world.edgeBlocks(car.x, car.y, x, y, car.z, MOVER_CHAR);
  }
  /**
   * Which door to use. Getting in: whichever side the character is nearer. Getting out: the
   * driver's side, and with nobody standing in the way if possible. 0 if neither can be used.
   */
  private freeDoor(car: Car, c: Char, out: boolean): number {
    const near = (c.x - car.x) * -Math.sin(car.h) + (c.y - car.y) * Math.cos(car.h) >= 0 ? 1 : -1;
    for (const strict of out ? [true, false] : [false]) for (const s of out ? [1, -1] : [near, -near]) {
      if (!this.doorUsable(car, s)) continue;
      if (strict) { const [x, y] = this.doorPoint(car, s); if (!this.spotClear(x, y, car.z, c)) continue; }
      return s;
    }
    return 0;
  }

  exitCar(c: Char, car: Car) {
    const sp = Math.hypot(car.vx, car.vy);
    // out through the door that was opened, if it is still clear; otherwise wherever there is room
    const s = c.door === 5 && c.doorSide !== 0 && this.doorUsable(car, c.doorSide) ? c.doorSide : this.freeDoor(car, c, true);
    if (s !== 0) {
      const [x, y] = this.doorPoint(car, s);
      c.x = x; c.y = y; c.z = car.z; c.grounded = false; c.vz = 0; c.fallFrom = car.z;
      c.h = Math.atan2(y - car.y, x - car.x);
      car.doorSide = s; car.doorT = 0.2;
    } else this.placeBeside(c, car);
    c.car = -1; c.door = 0;
    if (car.driver === c.id) car.driver = -1;
    c.vx = car.vx * 0.5; c.vy = car.vy * 0.5;
    c.px = c.x; c.py = c.y; c.pz = c.z;
    if (sp > 4.5) { this.hurt(c, (sp - 4.5) * 4, -1, 'fall'); c.stunT = 0.5; }
    this.events.push({ t: 'door', x: c.x, y: c.y, z: c.z });
  }

  /**
   * One tick of getting into a car. Returns an input to walk with (still on the way to the
   * door), true when the character is held at the door and needs no more moving this tick,
   * or null when the attempt has been dropped.
   */
  private doorStep(c: Char): Input | true | null {
    const car = this.carMap.get(c.doorCar);
    const drop = () => { c.door = 0; return null; };
    if (!car || car.dead || car.sinkT > 0 || c.stunT > 0 || Math.abs(car.z - c.z) > 0.8) return drop();
    const def = CARS[car.type];
    const drv = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
    const live = !!drv && !drv.dead && drv !== c;
    const byPlayer = live && drv!.player >= 0;
    const sp = Math.hypot(car.vx, car.vy);
    // traffic and empty cars wait for you; a player at the wheel can still drive away
    if (!byPlayer) car.holdT = 0.1;
    const s = c.doorSide;
    const [dx, dy] = this.doorPoint(car, s, c);
    const fx = Math.cos(car.h), fy = Math.sin(car.h), lx = -fy, ly = fx;

    if (c.door === 1) {
      c.doorT += DT;
      if (c.doorT > 3 || this.distToCar(car, c.x, c.y) > 2.5) return drop();
      const d = Math.hypot(dx - c.x, dy - c.y);
      if (d < 0.14) { c.door = 2; c.doorT = def.bike ? 0.02 : OPEN_T; if (!def.bike) this.events.push({ t: 'door', x: car.x, y: car.y, z: car.z }); return true; }
      // head straight for the door once on its side of the car; otherwise go round the nearer end
      const lat = ((c.x - car.x) * lx + (c.y - car.y) * ly) * s, lon = (c.x - car.x) * fx + (c.y - car.y) * fy;
      let tx = dx, ty = dy;
      if (lat < def.wid / 2 + 0.12) {
        const end = (lon >= 0 ? 1 : -1) * (def.len / 2 + 0.45);
        const side = Math.abs(lon) < def.len / 2 + 0.3 ? -s * (def.wid / 2 + 0.45) : s * (def.wid / 2 + 0.4);
        tx = car.x + fx * end + lx * side; ty = car.y + fy * end + ly * side;
      }
      const td = Math.hypot(tx - c.x, ty - c.y) || 1;
      const a = this.autoInp;
      const k = tx === dx && ty === dy ? Math.min(1, Math.max(0.5, td / 0.25)) : 1;
      a.mx = ((tx - c.x) / td) * k; a.my = ((ty - c.y) / td) * k; a.face = null;
      a.sprint = td > 0.6; // hurry while there is any distance to cover
      return a;
    }

    // at the door: held there while it opens, the driver comes out, and the character climbs in
    if (Math.hypot(dx - c.x, dy - c.y) > 0.6 && c.door < 4) return drop();
    c.vx = 0; c.vy = 0; c.sprinting = false; c.lockId = -1; c.candId = -1;
    c.h = Math.atan2(car.y - c.y, car.x - c.x);
    if (s !== 0) { car.doorSide = s; car.doorT = 0.12; }
    c.doorT -= DT;
    if (c.door === 4) {
      // slide from the door to the seat
      const k = Math.max(0, c.doorT / IN_T);
      c.x = car.x + (dx - car.x) * k; c.y = car.y + (dy - car.y) * k;
      if (c.doorT <= 0) { c.door = 0; this.enterCar(c, car); }
      return true;
    }
    c.x += (dx - c.x) * 0.4; c.y += (dy - c.y) * 0.4;
    if (c.doorT > 0) return true;
    if (c.door === 2 && (car.npc || live)) {
      if (sp > (car.npc ? 5 : 2.2)) return drop();
      this.throwOut(car, c, s);
      c.door = 3; c.doorT = PULL_T;
    } else { c.door = 4; c.doorT = IN_T; }
    return true;
  }
  private autoInp: Input = emptyInput();

  /** Whoever is driving comes out on to the road beside the door (side 0: wherever there is room), dazed. A police crew piles out armed instead. */
  private throwOut(car: Car, by: Char, side: number) {
    const land = (v: Char) => {
      const fx = Math.cos(car.h), fy = Math.sin(car.h);
      const [dx, dy] = this.doorPoint(car, side);
      // past the door and a step back, clear of whoever opened it
      const x = dx - fy * side * 0.5 - fx * 0.45, y = dy + fx * side * 0.5 - fy * 0.45;
      if (side !== 0 && this.canStand(x, y, car.z) && Math.abs(this.world.surface(x, y, car.z + 0.3) - car.z) < 0.3 && !this.world.edgeBlocks(dx, dy, x, y, car.z, MOVER_CHAR) && this.spotClear(x, y, car.z, v)) {
        v.x = x; v.y = y; v.z = car.z; v.grounded = false; v.vz = 0; v.fallFrom = car.z;
      } else this.placeBeside(v, car);
      v.px = v.x; v.py = v.y; v.pz = v.z;
      v.h = Math.atan2(v.y - car.y, v.x - car.x);
    };
    if (car.driver >= 0) {
      const o = this.charMap.get(car.driver);
      if (o && !o.dead && o !== by) {
        o.car = -1; o.door = 0;
        land(o);
        o.vx = 0; o.vy = 0; o.stunT = 0.9;
        this.events.push({ t: 'door', x: o.x, y: o.y, z: o.z });
      }
      car.driver = -1;
    }
    if (car.npc) {
      if (car.cop && car.cop.crew > 0) {
        copDeploy(this, car);
        if (by.player >= 0) this.players[by.player].heat += 45;
      } else {
        const ped = this.addChar(KIND_PED, car.x, car.y, car.z);
        land(ped);
        ped.color = 0x9aa5b1;
        ped.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0 };
        ped.speed = 2.4; ped.stunT = 0.9;
        if (by.player >= 0) this.players[by.player].heat += 6;
      }
      car.npc = false; car.drive = null; car.cop = null; car.siren = false;
    }
  }

  private tryEnter(c: Char) {
    let best: Car | null = null, bd = 1.2;
    for (const car of this.cars) {
      if (car.dead || car.sinkT > 0 || car.over) continue;
      if (Math.abs(car.z - c.z) > 0.8) continue;
      const d = this.distToCar(car, c.x, c.y);
      if (d < bd) { bd = d; best = car; }
    }
    if (!best) return;
    // too fast to catch if somebody is driving it; otherwise set off for the door
    const drv = best.driver >= 0 ? this.charMap.get(best.driver) : undefined;
    const taken = best.npc || (!!drv && !drv.dead);
    if (taken && Math.hypot(best.vx, best.vy) > 5) return;
    c.door = 1; c.doorT = 0; c.doorCar = best.id; c.doorSide = this.freeDoor(best, c, false);
  }

  enterCar(c: Char, car: Car): boolean {
    const sp = Math.hypot(car.vx, car.vy);
    // normally the driver is already out by now (see doorStep); this covers a direct call
    const o = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
    if (o && !o.dead && o !== c && sp > 2.2) return false;
    if (car.npc && sp > 5) return false;
    this.throwOut(car, c, 0);
    car.drive = null;
    car.cop = null;
    car.siren = false;
    car.driver = c.id;
    car.sleeping = false;
    car.spot = -1;
    c.car = car.id; c.door = 0;
    c.vx = 0; c.vy = 0;
    this.events.push({ t: 'door', x: car.x, y: car.y, z: car.z });
    return true;
  }

  // ---------------------------------------------------------------- car physics
  private carCircles(car: Car, x: number, y: number, h: number, out: Float32Array): number {
    const def = CARS[car.type];
    const r = def.wid / 2;
    const span = def.len / 2 - r;
    const n = def.len > 2.4 ? 4 : 3;
    const fx = Math.cos(h), fy = Math.sin(h);
    for (let i = 0; i < n; i++) {
      const o = -span + (2 * span * i) / (n - 1);
      out[i * 2] = x + fx * o;
      out[i * 2 + 1] = y + fy * o;
    }
    return n;
  }
  // What the middle of a car is standing on, read by carGround(): a staircase, or a slope
  // (its rise per block, and the direction it rises in).
  private cgStair = false; private cgK = 0; private cgX = 0; private cgY = 0;
  private cgOx = 0; private cgOy = 0;
  private carGround(car: Car, x: number, y: number, zt: number) {
    const w = this.world;
    // a car that has lately had its middle on a flight of stairs is on its way down them
    this.cgOx = x; this.cgOy = y; this.cgStair = car.stairT > 0; this.cgK = 0;
    w.surface(x, y, zt);
    if (w.hitL < 0) return;
    const sh = w.shape[w.idx(Math.floor(x), Math.floor(y), w.hitL)];
    if (!isRamp(sh)) return;
    if (sh >= Shape.StairN) { this.cgStair = true; car.stairT = 0.6; return; }
    const d = rampDir(sh);
    this.cgK = sh <= Shape.RampW ? 1 : 0.5;
    this.cgX = d === 1 ? 1 : d === 3 ? -1 : 0; this.cgY = d === 2 ? 1 : d === 0 ? -1 : 0;
  }

  /**
   * Is a point on the edge of a car's body (px, py), belonging to the body circle centred
   * at (cx, cy), somewhere the car cannot be? Call carGround() for the car's middle first.
   *
   * - A surface more than a step above the car's own height stops it. On a slope the height
   *   allowed rises with the slope, so the nose of a long vehicle (a bus is over three blocks)
   *   can be further up a ramp than its middle, and can reach the deck at the top.
   * - The flank of a ramp is a wall to a car beside it: a slope is driven on to from its
   *   foot or its top.
   * - Stairs are for feet: a car on the level is stopped by them on every side (one that
   *   has come over the top of a flight, and so is already on it, may bump its way down).
   */
  private carPointBlocked(px: number, py: number, cx: number, cy: number, z: number, zt: number): boolean {
    const w = this.world;
    const g = w.surface(px, py, zt);
    if (w.hitL < 0 || g <= z + 0.05) return false;
    const sh = w.shape[w.idx(Math.floor(px), Math.floor(py), w.hitL)];
    const ramp = isRamp(sh), stair = ramp && sh >= Shape.StairN;
    if (stair) return !this.cgStair;
    if (g > zt) {
      // how much higher the ground may fairly be here: uphill of the car's middle along the
      // slope it stands on, or along the slope this point is on
      let rise = 0;
      const ox = px - this.cgOx, oy = py - this.cgOy;
      if (this.cgK > 0) rise = Math.max(rise, (ox * this.cgX + oy * this.cgY) * this.cgK);
      if (ramp) {
        const d = rampDir(sh), k = sh <= Shape.RampW ? 1 : 0.5;
        rise = Math.max(rise, (ox * (d === 1 ? 1 : d === 3 ? -1 : 0) + oy * (d === 2 ? 1 : d === 0 ? -1 : 0)) * k);
      }
      if (g > zt + rise) return true;
    }
    if (!ramp || g <= z + 0.2) return false;
    // a slope that rises north or south has its flanks to east and west, and the other way about
    const across = (rampDir(sh) & 1) === 0 ? Math.floor(px) !== Math.floor(cx) : Math.floor(py) !== Math.floor(cy);
    // it is only a flank if the ground this part of the car stands on is lower: on a ramp
    // several cells wide the next cell across is the same slope at the same height
    return across && g > w.surface(cx, cy, zt) + 0.15;
  }

  carFits(car: Car, x: number, y: number, h: number, z: number): boolean {
    // a little above the step height, so the nose of a long car can ride up a half ramp
    const w = this.world, zt = z + CAR_STEP + 0.1;
    this.carGround(car, x, y, zt);
    const r = CARS[car.type].wid / 2 - 0.04;
    const n = this.carCircles(car, x, y, h, this.circ);
    for (let i = 0; i < n; i++) {
      const cx = this.circ[i * 2], cy = this.circ[i * 2 + 1];
      if (this.carPointBlocked(cx + r, cy, cx, cy, z, zt) || this.carPointBlocked(cx - r, cy, cx, cy, z, zt) || this.carPointBlocked(cx, cy + r, cx, cy, z, zt) || this.carPointBlocked(cx, cy - r, cx, cy, z, zt)) return false;
    }
    return true;
  }

  /**
   * True if a thin edge stops the car moving to a new pose. Rails and light fences
   * give way to a fast car, at a cost in speed and bodywork.
   */
  private carEdgeBlocked(car: Car, x: number, y: number, h: number, speed: number): boolean {
    // Each of the car's circles against each edge line nearby, by the same rule as for people:
    // barred if a circle's centre would cross the edge or the move takes it further into one.
    // A car that is already astride an edge (after a jump, or a shove) can therefore always drive off.
    const w = this.world;
    const r = CARS[car.type].wid / 2 - 0.04;
    const z = car.z, l = Math.floor(z + 0.05);
    const n = this.carCircles(car, car.x, car.y, car.h, this.circ);
    this.carCircles(car, x, y, h, this.circ2);
    const c0 = this.circ, c1 = this.circ2;
    // the cells the car covers, before and after
    let lox = 1e9, hix = -1e9, loy = 1e9, hiy = -1e9;
    for (let i = 0; i < n; i++) {
      lox = Math.min(lox, c0[i * 2], c1[i * 2]); hix = Math.max(hix, c0[i * 2], c1[i * 2]);
      loy = Math.min(loy, c0[i * 2 + 1], c1[i * 2 + 1]); hiy = Math.max(hiy, c0[i * 2 + 1], c1[i * 2 + 1]);
    }
    const gx0 = Math.floor(lox - r), gx1 = Math.floor(hix + r), gy0 = Math.floor(loy - r), gy1 = Math.floor(hiy + r);
    const rearX = c0[0], rearY = c0[1], noseX = c0[(n - 1) * 2], noseY = c0[(n - 1) * 2 + 1];
    for (let pass = 0; pass < 2; pass++) {
      // pass 0: edges on lines of constant x (the east side of cell A-1,B); pass 1: constant y (the south side of cell B,A-1)
      const a0 = pass === 0 ? gx0 + 1 : gy0 + 1, a1 = pass === 0 ? gx1 : gy1, b0 = pass === 0 ? gy0 : gx0, b1 = pass === 0 ? gy1 : gx1;
      for (let A = a0; A <= a1; A++)
        for (let B = b0; B <= b1; B++) {
          const t = pass === 0 ? w.edgeAt(A - 1, B, l, 1) : w.edgeAt(B, A - 1, l, 2);
          if (!w.edgeStops(t, l, z, MOVER_CAR)) continue;
          const ex = w.hitEdge.x, ey = w.hitEdge.y, el = w.hitEdge.l, ed = w.hitEdge.d;
          // in this edge's own frame it runs from (0,0) to (0,1)
          const u = (px: number, py: number) => (pass === 0 ? px - A : py - A), v = (px: number, py: number) => (pass === 0 ? py - B : px - B);
          // Already astride it? Then the car is through, however that happened, and the edge no longer holds it.
          const ru = u(rearX, rearY), nu = u(noseX, noseY);
          let astride = false;
          if ((ru < 0) !== (nu < 0)) { const vc = v(rearX, rearY) + ((v(noseX, noseY) - v(rearX, rearY)) * -ru) / (nu - ru); astride = vc >= -r && vc <= 1 + r; }
          for (let i = 0; i < n && !astride; i++) {
            const pu = u(c0[i * 2], c0[i * 2 + 1]), pv = v(c0[i * 2], c0[i * 2 + 1]);
            if (Math.hypot(pu, pv - Math.max(0, Math.min(1, pv))) < r - 0.03) astride = true;
          }
          if (astride) continue;
          let bars = false;
          for (let i = 0; i < n && !bars; i++) bars = segBars(u(c0[i * 2], c0[i * 2 + 1]), v(c0[i * 2], c0[i * 2 + 1]), u(c1[i * 2], c1[i * 2 + 1]), v(c1[i * 2], c1[i * 2 + 1]), r);
          if (!bars) continue;
          if ((t === Edge.Rail || t === Edge.Fence) && speed >= 6) {
            this.breakEdge(ex, ey, el, ed);
            car.vx *= 0.8; car.vy *= 0.8;
            this.damageCar(car, 6, -1, true);
            continue;
          }
          return true;
        }
    }
    return false;
  }

  /** Can this car be shoved to a new spot (by another car or a prop)? Walls and standing edges both say no. */
  private carCanShift(car: Car, x: number, y: number): boolean {
    return this.carFits(car, x, y, car.h, car.z) && !this.carEdgeBlocked(car, x, y, car.h, 0);
  }

  /**
   * A car that has ended up partly inside something solid (it came down from a jump with
   * its nose over a wall, say) is eased back out, away from whatever its circles are in.
   */
  private unstickCar(car: Car) {
    const w = this.world, zt = car.z + CAR_STEP + 0.1;
    const r = CARS[car.type].wid / 2 - 0.04;
    this.carGround(car, car.x, car.y, zt);
    const n = this.carCircles(car, car.x, car.y, car.h, this.circ);
    let px = 0, py = 0;
    for (let i = 0; i < n; i++) {
      const cx = this.circ[i * 2], cy = this.circ[i * 2 + 1];
      if (this.carPointBlocked(cx + r, cy, cx, cy, car.z, zt)) px -= 1;
      if (this.carPointBlocked(cx - r, cy, cx, cy, car.z, zt)) px += 1;
      if (this.carPointBlocked(cx, cy + r, cx, cy, car.z, zt)) py -= 1;
      if (this.carPointBlocked(cx, cy - r, cx, cy, car.z, zt)) py += 1;
    }
    const pl = Math.hypot(px, py);
    if (pl < 1e-6) return;
    px /= pl; py /= pl;
    car.x += px * 0.06; car.y += py * 0.06;
    // and stop driving further into it
    const vn = car.vx * px + car.vy * py;
    if (vn < 0) { car.vx -= px * vn; car.vy -= py * vn; }
    car.sleeping = false;
  }

  breakEdge(x: number, y: number, l: number, d: number) {
    this.world.setEdge(x, y, l, d, Edge.None);
    this.events.push({ t: 'break', kind: 1, x, y, l, d });
  }

  breakGlass(x: number, y: number, l: number) {
    const w = this.world;
    if (!w.inb(x, y) || l < 0 || l >= w.lv) return;
    const i = w.idx(x, y, l);
    if (w.shape[i] !== Shape.Glass) return;
    w.shape[i] = Shape.Empty; w.mat[i] = 0;
    this.nav.refreshColumn(x, y);
    this.events.push({ t: 'break', kind: 0, x, y, l, d: 0 });
  }

  /** Break any glass blocks the car would overlap at a pose. Returns true if something broke. */
  private smashGlass(car: Car, x: number, y: number, h: number): boolean {
    const w = this.world;
    const r = CARS[car.type].wid / 2;
    const n = this.carCircles(car, x, y, h, this.circ);
    let any = false;
    for (let i = 0; i < n; i++)
      for (const [ox, oy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
        const cx = Math.floor(this.circ[i * 2] + ox), cy = Math.floor(this.circ[i * 2 + 1] + oy);
        for (let l = Math.floor(car.z + 0.1); l <= Math.floor(car.z + 0.9); l++)
          if (w.getShape(cx, cy, l) === Shape.Glass) { this.breakGlass(cx, cy, l); any = true; }
      }
    return any;
  }

  private updateCar(car: Car) {
    car.px = car.x; car.py = car.y; car.pz = car.z; car.ph = car.h;
    if (car.dead) { car.deadT += DT; return; }
    const def = CARS[car.type];
    if (car.type === CAR_TANK) {
      // the turret swings towards the driver's aim; with no aim (or nobody aboard) it settles along the hull
      const drvC = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
      const want = drvC && drvC.input.face != null ? drvC.input.face : car.h;
      car.turret += clamp(angDiff(want, car.turret), -TURRET_RATE * DT, TURRET_RATE * DT);
    }
    if (car.cd > 0) car.cd -= DT;
    if (car.slipT > 0) car.slipT -= DT;
    if (car.horn > 0) car.horn -= DT;
    let thr = 0, steer = 0, hb = false, empty = true;
    const drv = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
    if (drv && !drv.dead) {
      thr = drv.input.throttle; steer = drv.input.steer; hb = drv.input.handbrake;
      if (drv.door === 5) { thr = 0; steer = 0; hb = true; } // getting out
      // steering assist for human drivers: with hands off the wheel and the car roughly
      // following a lane, ease it onto the lane line. Any steering input cancels it.
      if (steer === 0 && !hb && this.cfg.steerAssist && drv.player >= 0 && !this.players[drv.player].bot && car.grounded && Math.hypot(car.vx, car.vy) > 2) {
        const lanes = this.map.lanes;
        const sg = lanes.segAt(car.x, car.y, car.z);
        if (sg) {
          const err = angDiff(DIRH[sg.dir], car.h);
          if (Math.abs(err) < 0.25) {
            const lat = lanes.lateral(sg, car.x, car.y);
            const toCentre = clamp(lat * 0.35, -0.15, 0.15) * (sg.dir <= 1 ? -1 : 1);
            steer = clamp((err + toCentre) * 2.2, -0.45, 0.45);
          }
        }
      }
      if (drv.input.horn && car.horn <= 0) { car.horn = 0.5; this.events.push({ t: 'horn', x: car.x, y: car.y, z: car.z }); }
      car.sleeping = false; empty = false;
      if (this.cfg.mode === 'tag' && drv.player === this.it) this.damageCar(car, 3.5 * DT, -1);
    } else if (car.npc) { thr = car.thr; steer = car.steer; hb = car.hb; car.sleeping = false; empty = false; }
    else if (car.driver >= 0) car.driver = -1;
    if (car.doorT > 0) car.doorT -= DT;
    if (car.stairT > 0) car.stairT -= DT;
    car.door += ((car.doorT > 0 ? 1 : 0) - car.door) * 0.3;
    // on its roof: nothing the driver does reaches the road, it grinds to a halt, and before long it burns
    if (car.over) {
      thr = 0; steer = 0; hb = true;
      if (car.grounded) {
        car.vx *= 0.93; car.vy *= 0.93; car.w *= 0.9;
        car.overT += DT;
        if (car.overT > ROOF_FIRE && car.fireT < 0) { car.fireT = 2.2; if (car.drive) car.drive.panicT = 6; }
      }
    }
    if (car.holdT > 0) { car.holdT -= DT; thr = 0; hb = true; car.vx *= 0.85; car.vy *= 0.85; }

    if (car.fireT >= 0) {
      car.fireT -= DT;
      if (car.fireT <= 0) { this.explodeCar(car); return; }
    }
    if (car.sinkT > 0) {
      car.sinkT += DT;
      car.vx *= 0.9; car.vy *= 0.9;
      car.x += car.vx * DT; car.y += car.vy * DT;
      car.z -= 0.5 * DT;
      if (car.sinkT > 1.3) {
        const sby = car.lastBy >= 0 && this.time - car.lastByT < 5 ? car.lastBy : -1;
        // a pursuer shoved or driven into the water is a wreck like any other
        const credit = car.cop ? this.creditWreck(car, sby) : null;
        const h0 = credit ? credit.heat : 0;
        if (drv && !drv.dead) { drv.car = -1; drv.invulnT = 0; this.hurt(drv, 999, sby, 'water'); drv.deadT = 99; }
        if (credit && this.playerChar(credit)) { credit.heat = h0; this.shedStar(credit); }
        this.removeCar(car);
      }
      return;
    }
    const sp0 = Math.hypot(car.vx, car.vy);
    if (car.sleeping && sp0 < 0.01 && car.w === 0 && car.grounded) return;

    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    let vf = car.vx * fx + car.vy * fy;
    let vl = -car.vx * fy + car.vy * fx;
    let nh = car.h;
    if (car.grounded) {
      const max = def.max * (car.hp < def.hp * 0.3 ? 0.7 : 1);
      if (thr > 0) {
        if (vf < -0.3) vf += def.brake * DT;
        else vf += def.accel * thr * DT * Math.max(0, 1 - vf / max);
      } else if (thr < 0) {
        if (vf > 0.3) vf -= def.brake * -thr * DT;
        else vf += def.accel * 0.7 * thr * DT * Math.max(0, 1 + vf / (max * 0.45));
      } else {
        vf -= vf * (empty ? 2.2 : 0.6) * DT;
        if (Math.abs(vf) < 0.05) vf = 0;
      }
      if (hb) { const b = def.brake * 0.75 * DT; vf = Math.abs(vf) <= b ? 0 : vf - Math.sign(vf) * b; }
      const m = this.world.matAt(car.x, car.y, car.z);
      let grip = def.grip * gripOf(m);
      if (hb && Math.abs(vf) > 2) grip *= 0.22;
      if (car.slipT > 0) grip *= 0.04;
      const k = Math.exp(-grip * DT);
      car.skid = Math.abs(vl) > 1.6 ? 1 : 0;
      vl *= k;
      const s = Math.abs(vf);
      let rate = def.turn * clamp(s / 2.2, 0, 1) * (1 - 0.3 * clamp((s - 6) / 7, 0, 1));
      if (hb && s > 3) rate *= 1.4;
      if (car.slipT > 0) steer += Math.sin(this.time * 9 + car.id) * 0.8;
      nh = car.h + clamp(steer, -1, 1) * rate * DT * (vf >= 0 ? 1 : -1);
      car.vx = fx * vf - fy * vl;
      car.vy = fy * vf + fx * vl;
    }
    // spin from a collision turns the car on top of any steering, and dies away as the tyres bite
    if (car.w !== 0) {
      nh += car.w * DT;
      car.w *= Math.exp(-(car.grounded ? SPIN_DAMP : 0.4) * DT);
      if (Math.abs(car.w) < 0.03) car.w = 0;
    }
    // horizontal move with wall collision
    if (car.grounded && !this.carFits(car, car.x, car.y, car.h, car.z)) this.unstickCar(car);
    const dx = car.vx * DT, dy = car.vy * DT;
    let impact = 0;
    const fit = (x: number, y: number, h: number) => this.carFits(car, x, y, h, car.z) && !this.carEdgeBlocked(car, x, y, h, sp0);
    if (sp0 > 3 && !this.carFits(car, car.x + dx, car.y + dy, nh, car.z) && this.smashGlass(car, car.x + dx, car.y + dy, nh)) {
      car.vx *= 0.85; car.vy *= 0.85;
      this.damageCar(car, 4, -1, true);
    }
    if (fit(car.x + dx, car.y + dy, nh)) { car.x += dx; car.y += dy; car.h = nh; }
    else if (fit(car.x + dx, car.y + dy, car.h)) { car.x += dx; car.y += dy; car.w *= 0.6; } // something is in the way of the swing
    else if (fit(car.x + dx, car.y, car.h)) { car.x += dx; impact = Math.abs(car.vy); car.vy *= -0.25; }
    else if (fit(car.x, car.y + dy, car.h)) { car.y += dy; impact = Math.abs(car.vx); car.vx *= -0.25; }
    else {
      impact = sp0; car.vx *= -0.3; car.vy *= -0.3;
      // Boxed in and pushing: let the wheel still swing the car a little, as it would while
      // creeping, so a driver can wriggle out of a tight spot instead of being held rigid.
      const wr = thr !== 0 && car.grounded ? car.h + clamp(steer, -1, 1) * WRIGGLE * DT * (thr > 0 ? 1 : -1) : nh;
      if (fit(car.x, car.y, wr)) car.h = wr;
      else if (fit(car.x, car.y, nh)) car.h = nh;
    }
    if (impact > 2.8) {
      if (impact > 4.5) this.spill(car, impact, -1);
      this.damageCar(car, Math.pow(impact - 2.8, 1.3) * 3.5, -1, true);
      this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: impact });
    }
    // ground following, ramps and falling
    // (the same reach as carFits uses, so nothing the car was allowed on to is then missed as ground)
    const w = this.world, zt = car.z + CAR_STEP + 0.1;
    const n = this.carCircles(car, car.x, car.y, car.h, this.circ);
    // The car rides on the ground under its middle: when the middle runs off a
    // ramp or ledge it is airborne and keeps its climb rate, which is what makes jumps work.
    let gz = -1, gFront = 0, gRear = 0, waterN = 0;
    const midA = (n - 1) >> 1, midB = n >> 1;
    for (let i = 0; i < n; i++) {
      const g = w.surface(this.circ[i * 2], this.circ[i * 2 + 1], zt);
      if (w.hitMat === Mat.Water) waterN++;
      if ((i === midA || i === midB) && g <= zt && g > gz) gz = g;
      if (i === 0) gRear = g; else if (i === n - 1) gFront = g;
    }
    // landing: let the nose or tail catch a bank that the middle has not reached yet
    if (!car.grounded && car.vz < 0) { if (gFront <= zt && gFront > gz) gz = gFront; if (gRear <= zt && gRear > gz) gz = gRear; }
    if (car.grounded) {
      if (gz >= car.z - 0.2) {
        const nvz = clamp((gz - car.z) / DT, -9, 9);
        car.vz = car.vz * 0.75 + nvz * 0.25;
        car.z = gz;
        const span = def.len - def.wid;
        const tp = Math.abs(gFront - gRear) < 1.2 ? Math.atan2(gFront - gRear, span) : 0;
        // on its wheels the body settles level with the road; on its roof it settles flat the other way up
        if (car.over === 2) car.pitch += (Math.sign(car.pitch || 1) * Math.PI - car.pitch) * 0.25; else car.pitch += (tp - car.pitch) * 0.3;
        if (car.over === 1) car.roll += (Math.sign(car.roll || 1) * Math.PI - car.roll) * 0.25; else car.roll += (0 - car.roll) * 0.25;
      } else {
        car.grounded = false; car.vz = clamp(car.vz, 0, 9);
        car.airT = 0; car.airRoll = 0; car.airPitch = 0; car.pitchV = 0; car.rollV = 0; car.stunted = false;
        // leaving the ground with one side still on it tips the car over towards the side in the air
        const sp = Math.hypot(car.vx, car.vy);
        if (sp > 3 && !car.over && car.type !== CAR_TANK) {
          const lx = -Math.sin(car.h) * def.wid * 0.5, ly = Math.cos(car.h) * def.wid * 0.5;
          const gl = w.surface(car.x + lx, car.y + ly, zt) >= car.z - 0.2, gr = w.surface(car.x - lx, car.y - ly, zt) >= car.z - 0.2;
          if (gl !== gr) car.rollV = (gl ? -1 : 1) * clamp(sp * 0.45, 1.5, 4.5);
        }
      }
    } else {
      car.vz -= 15 * DT;
      car.z += car.vz * DT;
      car.airT += DT;
      const human = !!drv && !drv.dead && drv.player >= 0 && !this.players[drv.player].bot;
      if (hb && human && !car.over && car.type !== CAR_TANK && car.airT > 0.05) {
        // stunt control: steering rolls, throttle tips the nose down and brake brings it up
        car.rollV = clamp(car.rollV + steer * STUNT_ROLL * DT, -STUNT_MAX, STUNT_MAX);
        car.pitchV = clamp(car.pitchV - thr * STUNT_PITCH * DT, -STUNT_MAX, STUNT_MAX);
        car.stunted = true;
      } else {
        const r = wrapPi(car.roll), p = wrapPi(car.pitch);
        // hands off, a car that comes round near level is caught and held there, nose following
        // its flight; one that is the wrong way up keeps tumbling
        // (a spin the driver started is caught at any speed; one they did not start, from a
        // blast or a wheel off the edge, only once it has nearly stopped)
        const catchV = car.stunted ? 99 : 2;
        if (Math.abs(r) < 0.9 && Math.abs(car.rollV) < catchV) car.rollV += (-r * 40 - car.rollV * 10) * DT; else car.rollV *= 1 - (car.stunted ? 1.2 : 0.25) * DT;
        if (Math.abs(p) < 0.9 && Math.abs(car.pitchV) < catchV) car.pitchV += ((clamp(car.vz * 0.05, -0.5, 0.4) - p) * 40 - car.pitchV * 10) * DT; else car.pitchV *= 1 - (car.stunted ? 1.2 : 0.25) * DT;
      }
      car.roll += car.rollV * DT; car.pitch += car.pitchV * DT;
      car.airRoll += Math.abs(car.rollV) * DT; car.airPitch += Math.abs(car.pitchV) * DT;
      if (car.z <= gz) {
        const hit = -car.vz;
        car.z = gz; car.grounded = true; car.vz = 0;
        this.land(car, hit);
      }
    }
    if (sp0 > 0.3) this.carProps(car);
    if (car.grounded && waterN === n) {
      car.sinkT = 0.01;
      this.events.push({ t: 'splash', x: car.x, y: car.y, z: car.z });
    }
    if (!drv && !car.npc && Math.hypot(car.vx, car.vy) < 0.02 && car.w === 0 && car.grounded) { car.vx = 0; car.vy = 0; car.sleeping = true; }
  }

  /**
   * A car comes down. Near enough level and it drives on (a turn or more in the air is
   * called out to the driver). On its side it slams back on to its wheels, damaged and
   * slowed. Past that it is on its roof. A bike that lands any way but upright loses its rider.
   */
  private land(car: Car, hit: number) {
    const def = CARS[car.type];
    const r = wrapPi(car.roll), p = wrapPi(car.pitch);
    const rolls = Math.floor((car.airRoll + 1.2) / (Math.PI * 2)), flips = Math.floor((car.airPitch + 1.2) / (Math.PI * 2));
    car.rollV = 0; car.pitchV = 0; car.airT = 0; car.airRoll = 0; car.airPitch = 0;
    if (car.over) { car.roll = r; car.pitch = p; return; } // already wrecked: it just bounces
    const clean = Math.abs(r) < LAND_ROLL && Math.abs(p) < LAND_PITCH;
    if (clean) {
      car.roll = r; car.pitch = p;
      if (hit > 6.5) { this.spill(car, hit - 2, -1); this.damageCar(car, (hit - 6.5) * 7, -1, true); this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: hit }); }
      const pl = this.driverPlayer(car);
      if (pl >= 0 && (rolls > 0 || flips > 0)) {
        const parts: string[] = [];
        if (rolls > 0) parts.push(rolls > 1 ? `BARREL ROLL x${rolls}` : 'BARREL ROLL');
        if (flips > 0) parts.push(flips > 1 ? `FLIP x${flips}` : 'FLIP');
        this.events.push({ t: 'msg', text: parts.join(' + '), player: pl });
        this.addPoints(this.players[pl], 500 * (rolls + flips));
      }
      return;
    }
    this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: Math.max(hit, 5) });
    if (def.bike) {
      // the bike clatters down and the rider goes over the bars
      this.spill(car, Math.max(hit, 5), -1);
      car.roll = 0; car.pitch = 0; car.vx *= 0.4; car.vy *= 0.4;
      this.damageCar(car, 8 + hit, -1, true);
      return;
    }
    this.damageCar(car, 22 + hit * 3, -1, true);
    car.vx *= 0.55; car.vy *= 0.55;
    if (Math.abs(r) > OVER) { car.over = 1; car.overT = 0; car.roll = r; car.pitch = Math.abs(p) > Math.PI / 2 ? p : 0; }
    else if (Math.abs(p) > OVER) { car.over = 2; car.overT = 0; car.pitch = p; car.roll = 0; }
    else { car.roll = r; car.pitch = p; } // on its side or nose: it drops back on to its wheels
  }

  /** ram: the damage comes from a collision or crash, not a weapon. speed is the closing speed of that collision. */
  damageCar(car: Car, dmg: number, by: number, ram = false, speed = 99) {
    if (car.dead || car.fireT >= 0) return;
    if (by >= 0) {
      car.lastBy = by; car.lastByT = this.time;
      const police = car.cop || car.type === CAR_COP || car.type === CAR_SWAT;
      // Ramming a car that is chasing you is how stars are shed, so it is not a new crime;
      // slow bumps against any police car are forgiven.
      const forgiven = ram && (speed < 3 || (car.cop !== null && car.cop.target === by));
      if (police && !forgiven) this.players[by].heat += dmg * 0.25;
      // a wanted driver's ram hits a pursuer harder
      if (ram && car.cop && this.players[by].wanted > 0) dmg *= RAM_BONUS;
      if (car.drive) car.drive.panicT = 6;
    }
    const bike = CARS[car.type].bike;
    if (bike && !ram) {
      // the rider is in the open: what hits the bike hits them
      const drv = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
      if (drv && !drv.dead) {
        this.hurt(drv, dmg * 1.5, by, 'shot');
        if (drv.dead) { drv.car = -1; car.driver = -1; }
      }
    }
    car.hp -= dmg;
    car.sleeping = false;
    if (car.hp <= 0) {
      car.hp = 0;
      // a bicycle has nothing to burn: it just folds up
      if (bike === 2) { this.spill(car, 0, by); car.dead = true; car.deadT = 0; car.npc = false; car.drive = null; this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: 4 }); }
      else { car.fireT = 1.7; car.rammed = ram; }
    }
  }

  /**
   * A hard knock throws the rider off a bike. They land where the bike was, carried on at
   * its speed, dazed, and hurt in proportion to the blow. Traffic riders become pedestrians.
   */
  spill(car: Car, hit: number, by: number) {
    if (!CARS[car.type].bike) return;
    let v: Char | undefined = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
    if (v && v.dead) v = undefined;
    if (!v && car.npc && !car.cop) {
      v = this.addChar(KIND_PED, car.x, car.y, car.z);
      v.color = 0x9aa5b1; v.speed = 2.4;
      v.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0, tx: car.x, ty: car.y, cross: 0 };
    }
    car.npc = false; car.drive = null; car.driver = -1;
    if (!v) return;
    v.car = -1; v.door = 0;
    v.x = car.x; v.y = car.y; v.z = car.z + 0.25; v.px = v.x; v.py = v.y; v.pz = v.z;
    v.vx = car.vx * 0.8; v.vy = car.vy * 0.8; v.vz = 2; v.grounded = false; v.fallFrom = car.z;
    v.stunT = Math.max(v.stunT, 1.1);
    if (hit > 0) this.hurt(v, Math.max(0, hit - 2.5) * 8, by, 'fall');
  }

  /**
   * A pursuing police car has been wrecked by a collision. It counts for the player who
   * hit it, or for the nearest wanted player within 8 blocks if it crashed by itself.
   * At N stars, N wrecks shed one star.
   */
  private creditWreck(car: Car, by: number): Player | null {
    let p: Player | null = by >= 0 && this.players[by].wanted > 0 ? this.players[by] : null;
    if (!p) {
      let bd = 8;
      for (const q of this.players) {
        const c = this.playerChar(q);
        if (!c || q.wanted <= 0) continue;
        const d = Math.hypot(c.x - car.x, c.y - car.y);
        if (d < bd) { bd = d; p = q; }
      }
    }
    if (!p) return null;
    p.wrecks++;
    this.events.push({ t: 'wreck', x: car.x, y: car.y, z: car.z, player: p.idx });
    return p;
  }

  /** Shed a star once enough pursuers are wrecked; the star stays on probation for a while. */
  private shedStar(p: Player) {
    if (p.wanted <= 0 || p.wrecks < p.wanted) return;
    p.wanted--; p.wrecks = 0;
    p.heat = p.wanted > 0 ? WANTED_AT[p.wanted - 1] + 13 : 0;
    p.probT = PROBATION; p.probHeat = p.heat;
    this.events.push({ t: 'msg', text: p.wanted > 0 ? 'STAR LOST' : 'POLICE LOST', player: p.idx });
  }

  explodeCar(car: Car) {
    if (car.dead) return;
    car.dead = true; car.deadT = 0; car.fireT = -1;
    const by = this.time - car.lastByT < 8 ? car.lastBy : -1;
    const drv = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
    car.driver = -1;
    if (drv && !drv.dead) { drv.car = -1; drv.invulnT = 0; this.hurt(drv, 999, by, 'carexp'); }
    if (by >= 0) this.addPoints(this.players[by], car.cop ? 600 : 300);
    const credit = car.cop && car.rammed ? this.creditWreck(car, by) : null;
    car.npc = false; car.drive = null; car.cop = null;
    // the blast of a fairly wrecked pursuer is not a fresh crime for the player who wrecked it
    const h0 = credit ? credit.heat : 0;
    this.explode(car.x, car.y, car.z + 0.3, 2.6, 125, by, 'carexp', car.id);
    if (credit && this.playerChar(credit)) { credit.heat = h0; this.shedStar(credit); }
  }

  explode(x: number, y: number, z: number, r: number, dmg: number, by: number, cause: string, srcCar = -1) {
    this.events.push({ t: 'boom', x, y, z, r });
    scarePeds(this, x, y, 12);
    for (let gy = Math.floor(y - r); gy <= Math.floor(y + r); gy++)
      for (let gx = Math.floor(x - r); gx <= Math.floor(x + r); gx++) {
        if (Math.hypot(gx + 0.5 - x, gy + 0.5 - y) > r) continue;
        for (let gl = Math.floor(z - 1); gl <= Math.floor(z + 1); gl++) this.breakGlass(gx, gy, gl);
      }
    this.nearProps(x, y, r + 1, p => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (p.st !== 0 || d > r || Math.abs(p.z - z) > 1.7) return;
      const def = PROPS[p.type];
      if (def.cls === PC_VOLATILE) { if (p.fuse <= 0) { p.fuse = this.rng.range(0.1, 0.35); p.by = by; } }
      else if (def.cls === PC_BREAK || p.type === PropT.Crate) this.breakProp(p, by);
      else if (def.cls === PC_PUSH) { const a = Math.atan2(p.y - y, p.x - x), f = (1 - d / r) * 5 / Math.max(0.3, def.mass * 3); p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f; }
    });
    for (const c of this.chars) {
      if (c.dead || c.car >= 0) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d > r || Math.abs(c.z - z) > 1.7) continue;
      if (d > 1 && this.world.raycast(x, y, c.x, c.y, Math.max(z, c.z + 0.5)) < 1) continue;
      const f = Math.max(0.25, 1 - d / r);
      const a = Math.atan2(c.y - y, c.x - x);
      c.vx += Math.cos(a) * 5 * f; c.vy += Math.sin(a) * 5 * f;
      c.stunT = Math.max(c.stunT, 0.5);
      this.hurt(c, dmg * f, by, cause);
    }
    for (const car of this.cars) {
      if (car.dead || car.id === srcCar) continue;
      const d = Math.hypot(car.x - x, car.y - y);
      const rr = r + 0.7;
      if (d > rr || Math.abs(car.z - z) > 1.7) continue;
      const f = 1 - d / rr;
      const a = Math.atan2(car.y - y, car.x - x);
      const m = CARS[car.type].mass;
      car.vx += (Math.cos(a) * 6 * f) / m; car.vy += (Math.sin(a) * 6 * f) / m;
      // a close blast throws anything lighter than a truck into the air, turning over away from it
      if (f > 0.4 && m < 3 && car.grounded && car.sinkT <= 0) {
        const ch = Math.cos(car.h), sh = Math.sin(car.h);
        const side = Math.cos(a) * -sh + Math.sin(a) * ch, fwd = Math.cos(a) * ch + Math.sin(a) * sh;
        car.grounded = false; car.vz = Math.max(car.vz, (5.5 * f) / Math.sqrt(m));
        car.airT = 0; car.airRoll = 0; car.airPitch = 0; car.stunted = false;
        car.rollV = (side * 8 * f) / Math.sqrt(m); car.pitchV = (-fwd * 6 * f) / Math.sqrt(m);
      }
      const wasAlive = car.fireT < 0;
      this.damageCar(car, dmg * 0.95 * f, by);
      if (wasAlive && car.fireT >= 0) car.fireT = this.rng.range(0.25, 0.7);
    }
  }

  private collideCars() {
    const cars = this.cars;
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      if (a.dead || a.sinkT > 0) continue;
      const da = CARS[a.type];
      for (let j = i + 1; j < cars.length; j++) {
        const b = cars[j];
        if (b.dead || b.sinkT > 0) continue;
        if (a.sleeping && b.sleeping) continue;
        const db = CARS[b.type];
        const reach = (da.len + db.len) / 2 + 0.2;
        const ddx = a.x - b.x, ddy = a.y - b.y;
        if (Math.abs(ddx) > reach || Math.abs(ddy) > reach || Math.abs(a.z - b.z) > 0.9) continue;
        // The two bodies as the rectangles they are drawn as, with the corners rounded off a
        // little so cars slip past each other in traffic. (They used to be rows of circles, which
        // let two cars sink into each other's sides between the circles and at the corners.)
        const hit = roundBoxOverlap(a.x, a.y, a.h, da.len, da.wid, b.x, b.y, b.h, db.len, db.wid, CORNER, BOX_HIT);
        if (!hit) continue;
        const bestO = BOX_HIT.depth, nx = BOX_HIT.nx, ny = BOX_HIT.ny, cpx = BOX_HIT.cx, cpy = BOX_HIT.cy;
        const ma = da.mass, mb = db.mass;
        const ta = mb / (ma + mb), tb = ma / (ma + mb);
        const ax = a.x + nx * bestO * ta, ay = a.y + ny * bestO * ta;
        if (this.carCanShift(a, ax, ay)) { a.x = ax; a.y = ay; }
        const bx = b.x - nx * bestO * tb, by = b.y - ny * bestO * tb;
        if (this.carCanShift(b, bx, by)) { b.x = bx; b.y = by; }
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn < 0) {
          const jimp = (-(1 + 0.3) * vn) / (1 / ma + 1 / mb);
          a.vx += (jimp / ma) * nx; a.vy += (jimp / ma) * ny;
          b.vx -= (jimp / mb) * nx; b.vy -= (jimp / mb) * ny;
          a.sleeping = false; b.sleeping = false;
          const hit = -vn;
          // Spin: a blow that does not pass through a car's centre turns it. Clip a tail and it
          // swings round; hit square in the middle and it only gets shoved. Gentle bumps in a
          // queue of traffic are left out so nobody is nudged off their line.
          if (hit > SPIN_MIN) {
            const ia = (ma * (da.len * da.len + da.wid * da.wid)) / 12, ib = (mb * (db.len * db.len + db.wid * db.wid)) / 12;
            const jx = jimp * nx, jy = jimp * ny;
            // it comes in gradually: a light knock barely turns a car, a hard one swings it
            const gain = SPIN_GAIN * clamp((hit - SPIN_MIN) / SPIN_RAMP, 0, 1);
            a.w = clamp(a.w + (((cpx - a.x) * jy - (cpy - a.y) * jx) / ia) * gain, -SPIN_MAX, SPIN_MAX);
            b.w = clamp(b.w - (((cpx - b.x) * jy - (cpy - b.y) * jx) / ib) * gain, -SPIN_MAX, SPIN_MAX);
          }
          if (hit > 2.2) {
            const pa = this.driverPlayer(a), pb = this.driverPlayer(b);
            // a wanted driver ramming a pursuer comes off better than the police car does
            const ka = b.cop && pa >= 0 && this.players[pa].wanted > 0 ? RAM_SELF : 1;
            const kb = a.cop && pb >= 0 && this.players[pb].wanted > 0 ? RAM_SELF : 1;
            if (hit > 3.2) { this.spill(a, hit, pb); this.spill(b, hit, pa); }
            this.damageCar(a, (hit - 2.2) * 7 * tb * 2 * (ma > 8 ? 0.1 : 1) * ka, pb, true, hit);
            this.damageCar(b, (hit - 2.2) * 7 * ta * 2 * (mb > 8 ? 0.1 : 1) * kb, pa, true, hit);
            this.events.push({ t: 'crash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: a.z, v: hit });
          }
        }
      }
    }
  }

  driverPlayer(car: Car): number {
    if (car.driver < 0) return -1;
    const c = this.charMap.get(car.driver);
    return c ? c.player : -1;
  }

  private collideCarChars() {
    const a8 = this.circ;
    for (const car of this.cars) {
      if (car.dead || car.sinkT > 0) continue;
      const def = CARS[car.type];
      const sp = Math.hypot(car.vx, car.vy);
      const reach = def.len / 2 + 0.5;
      let n = 0;
      for (const c of this.chars) {
        if (c.dead || c.car >= 0 || (c.door === 4 && c.doorCar === car.id)) continue;
        if (Math.abs(c.x - car.x) > reach || Math.abs(c.y - car.y) > reach) continue;
        // above the bonnet line the car passes underneath (and its roof may catch them)
        if (c.z >= car.z + ROOF_BASE + def.hgt - ROOF_STEP || car.z - c.z > 0.7) continue;
        // the person as a circle against the car's rectangle
        const cf = Math.cos(car.h), sf = Math.sin(car.h);
        const lx = (c.x - car.x) * cf + (c.y - car.y) * sf, ly = -(c.x - car.x) * sf + (c.y - car.y) * cf;
        // (the same rounded rectangle the cars use against each other)
        const hl = def.len / 2 - CORNER, hw = def.wid / 2 - CORNER, rr = CHAR_R + CORNER;
        const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw);
        let ex = lx - qx, ey = ly - qy, pen: number;
        const d = Math.hypot(ex, ey);
        if (d > 1e-6) {
          if (d >= rr) continue;
          ex /= d; ey /= d; pen = rr - d;
        } else {
          // centre inside the body: leave by the nearest face
          const px = hl - Math.abs(lx), py = hw - Math.abs(ly);
          if (px < py) { ex = lx >= 0 ? 1 : -1; ey = 0; pen = px + rr; } else { ex = 0; ey = ly >= 0 ? 1 : -1; pen = py + rr; }
        }
        const nx = ex * cf - ey * sf, ny = ex * sf + ey * cf;
        const appr = (car.vx - c.vx) * nx + (car.vy - c.vy) * ny;
        if (sp > 3 && appr > 2.4 && c.hitCd <= 0 && c.grounded) {
          c.hitCd = 0.5;
          const heavy = def.mass >= 3;
          const by = this.driverPlayer(car);
          c.vx = car.vx * 1.15; c.vy = car.vy * 1.15; c.stunT = 0.9;
          this.events.push({ t: 'crash', x: c.x, y: c.y, z: c.z, v: 3 });
          // a bicycle knocks people down more than it kills them
          this.hurt(c, heavy ? 999 : appr * 24 * (def.bike === 2 ? 0.3 : def.bike ? 0.7 : 1), by, 'roadkill');
          if (car.npc && car.drive) car.drive.panicT = 5;
        } else {
          // shoved aside, but never through a wall, fence or rail
          const px = c.x + nx * pen, py = c.y + ny * pen;
          if (this.canMove(c, px, py)) { c.x = px; c.y = py; }
        }
      }
    }
  }

  // ---------------------------------------------------------------- damage & death
  hurt(c: Char, dmg: number, by: number, cause: string) {
    if (c.dead || c.invulnT > 0) return;
    if (by >= 0 && by !== c.player) { c.lastBy = by; c.lastByT = this.time; }
    if (by >= 0 && c.kind !== KIND_PLAYER) this.players[by].heat += c.kind === KIND_COP ? dmg * 0.5 : dmg * 0.12;
    if (c.kind === KIND_PED && c.ai && c.ai.mode !== 'flee') { c.ai.mode = 'flee'; c.ai.fx = c.x - Math.cos(c.h); c.ai.fy = c.y - Math.sin(c.h); c.ai.t = 6; }
    if (c.armor > 0 && cause !== 'fall' && cause !== 'water') { const a = Math.min(c.armor, dmg); c.armor -= a; dmg -= a; }
    c.hp -= dmg;
    if (c.hp <= 0) this.kill(c, by, cause);
  }

  kill(c: Char, by: number, cause: string) {
    if (c.dead) return;
    c.dead = true; c.deadT = 0; c.hp = 0; c.burnT = 0;
    if (c.car >= 0) { const car = this.carMap.get(c.car); if (car && car.driver === c.id) car.driver = -1; c.car = -1; }
    this.events.push({ t: 'blood', x: c.x, y: c.y, z: c.z });
    if ((by === -1 || by === c.player) && c.lastBy >= 0 && c.lastBy !== c.player && this.time - c.lastByT < 4) by = c.lastBy;
    scarePeds(this, c.x, c.y, 6);
    if (c.kind === KIND_PLAYER && c.player >= 0) this.onPlayerKilled(this.players[c.player], c, by, cause);
    else if (by >= 0) {
      const kp = this.players[by];
      if (c.kind === KIND_COP) { kp.heat += 70; this.addPoints(kp, 500); }
      else { kp.heat += 14; this.addPoints(kp, cause === 'roadkill' ? 150 : 100); }
    }
  }

  addPoints(p: Player, base: number) {
    if (this.cfg.mode !== 'points' || this.over) return;
    const before = 1 + Math.min(4, Math.floor(p.streak / 4));
    p.streak++;
    p.streakT = 5;
    const mult = 1 + Math.min(4, Math.floor(p.streak / 4));
    p.points += base * mult;
    if (mult > before) this.events.push({ t: 'msg', text: `x${mult} MULTIPLIER`, player: p.idx });
  }

  private onPlayerKilled(vp: Player, c: Char, by: number, cause: string) {
    const kp = by >= 0 && by !== vp.idx ? this.players[by] : null;
    this.events.push({ t: 'kill', killer: kp ? kp.idx : by === -2 ? -2 : -1, victim: vp.idx, cause });
    vp.deaths++;
    vp.respawnT = 3;
    vp.heat = 0; vp.wanted = 0; vp.wrecks = 0; vp.probT = 0;
    vp.streak = 0;
    if (c.wp !== Wp.Pistol && c.ammo[c.wp] >= 1 && cause !== 'water') {
      this.pickups.push({ id: this.nextId++, x: c.x, y: c.y, z: c.z, type: c.wp, active: true, at: this.time + 20, temp: true, amount: Math.ceil(c.ammo[c.wp]) });
    }
    if (this.over) return;
    if (kp) {
      kp.kills++;
      kp.heat += 12;
      if (this.cfg.mode === 'dm') {
        kp.frags++;
        kp.streak = kp.streakT > 0 ? kp.streak + 1 : 1;
        kp.streakT = 4;
        if (kp.streak === 2) this.events.push({ t: 'msg', text: 'DOUBLE KILL', player: kp.idx });
        else if (kp.streak === 3) this.events.push({ t: 'msg', text: 'TRIPLE KILL', player: kp.idx });
        else if (kp.streak >= 4) this.events.push({ t: 'msg', text: 'RAMPAGE', player: kp.idx });
      } else if (this.cfg.mode === 'points') {
        this.addPoints(kp, cause === 'roadkill' ? 1000 : cause === 'carexp' || cause === 'mine' ? 3000 : 2000);
      }
    } else if (this.cfg.mode === 'dm') vp.frags = Math.max(0, vp.frags - 1);
    if (this.cfg.mode === 'tag' && vp.idx === this.it) {
      if (kp) this.setIt(kp.idx);
      else {
        const others = this.players.filter(q => q !== vp);
        if (others.length) this.setIt(this.rng.pick(others).idx);
      }
    }
  }

  /** Arrested by police: counts as a death with no killer. */
  bust(p: Player) {
    const c = this.playerChar(p);
    if (!c) return;
    const car = this.charCar(c);
    if (car) { if (car.driver === c.id) car.driver = -1; c.car = -1; }
    c.dead = true; c.deadT = 99;
    this.events.push({ t: 'msg', text: 'BUSTED', player: p.idx });
    this.onPlayerKilled(p, c, -2, 'busted');
  }

  // ---------------------------------------------------------------- projectiles & hazards
  private projHit(p: Proj): boolean {
    const w = this.world;
    if (w.solidAt(p.x, p.y, p.z)) {
      if (p.k !== PK_FLAME) this.breakGlass(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
      if (p.k === PK_BULLET) this.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
      return true;
    }
    if (p.k !== PK_FLAME && this.projProps(p)) return true;
    for (const c of this.chars) {
      if (c.dead || c.car >= 0 || c.id === p.src) continue;
      if (Math.abs(c.x - p.x) > 0.6 || Math.abs(c.y - p.y) > 0.6) continue;
      if (Math.abs(c.z + 0.45 - p.z) > 0.75) continue;
      const rr = p.k === PK_FLAME ? 0.5 : 0.3;
      if (Math.hypot(c.x - p.x, c.y - p.y) > rr) continue;
      if (p.k === PK_BULLET && c.rollT > MOVE.rollSecs - MOVE.rollImmune) continue; // dodged
      if (p.k === PK_FLAME) {
        if (p.hit!.includes(c.id)) continue;
        p.hit!.push(c.id);
        this.hurt(c, p.dmg, p.by, 'fire');
        if (c.invulnT <= 0) { c.burnT = 2.5; c.burnBy = p.by; }
        continue;
      }
      if (p.k === PK_BULLET) {
        this.hurt(c, p.dmg, p.by, 'shot');
        c.vx += p.vx * 0.03; c.vy += p.vy * 0.03;
        this.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 1, by: p.by });
      } else this.hurt(c, p.dmg, p.by, 'rocket');
      return true;
    }
    for (const car of this.cars) {
      if (car.dead || car.id === p.srcCar) continue;
      if (Math.abs(car.x - p.x) > 2 || Math.abs(car.y - p.y) > 2) continue;
      if (p.z < car.z - 0.2 || p.z > car.z + 1.1) continue;
      if (!this.pointInCar(car, p.x, p.y, p.k === PK_FLAME ? 0.3 : 0.05)) continue;
      if (p.k === PK_FLAME) {
        if (p.hit!.includes(car.id)) continue;
        p.hit!.push(car.id);
        this.damageCar(car, 2.4, p.by);
        continue;
      }
      if (p.k === PK_BULLET) {
        this.damageCar(car, p.dmg * 0.55, p.by);
        this.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
      } else this.damageCar(car, p.dmg * 0.7, p.by);
      return true;
    }
    return false;
  }

  private updateProjs() {
    const w = this.world;
    const out: Proj[] = [];
    for (const p of this.projs) {
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.life -= DT;
      let dead = false;
      if (p.k === PK_GRENADE || p.k === PK_MOLOTOV) {
        if (!p.rest) {
          p.vz -= 14 * DT;
          let nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
          let bumped = false;
          if (w.solidAt(nx, p.y, p.z) || w.edgeBlocks(p.x, p.y, nx, p.y, p.z, MOVER_SHOT)) { p.vx *= -0.45; nx = p.x; bumped = true; }
          if (w.solidAt(nx, ny, p.z) || w.edgeBlocks(nx, p.y, nx, ny, p.z, MOVER_SHOT)) { p.vy *= -0.45; ny = p.y; bumped = true; }
          p.x = nx; p.y = ny;
          p.z += p.vz * DT;
          const g = w.surface(p.x, p.y, p.z + 0.3);
          if (p.z <= g + 0.05 && p.vz < 0) {
            p.z = g + 0.05;
            bumped = true;
            if (Math.abs(p.vz) < 1.5) { p.rest = true; p.vx = 0; p.vy = 0; p.vz = 0; }
            else { p.vz *= -0.42; p.vx *= 0.6; p.vy *= 0.6; }
          }
          if (p.k === PK_MOLOTOV) {
            let hitC = false;
            for (const c of this.chars) if (!c.dead && c.car < 0 && c.id !== p.src && Math.hypot(c.x - p.x, c.y - p.y) < 0.35 && Math.abs(c.z + 0.4 - p.z) < 0.7) hitC = true;
            if (bumped || hitC) { this.ignite(p.x, p.y, w.surface(p.x, p.y, p.z + 0.3), p.by); dead = true; }
          }
        }
        if (!dead && p.life <= 0) {
          if (p.k === PK_GRENADE) this.explode(p.x, p.y, p.z + 0.2, 2.5, p.dmg, p.by, 'grenade');
          else this.ignite(p.x, p.y, p.z, p.by);
          dead = true;
        }
      } else {
        if (p.k === PK_FLAME) { p.vx *= 0.955; p.vy *= 0.955; }
        const dist = Math.hypot(p.vx, p.vy) * DT;
        const n = Math.max(1, Math.ceil(dist / 0.22));
        for (let i = 0; i < n && !dead; i++) {
          const ox = p.x, oy = p.y;
          p.x += (p.vx * DT) / n; p.y += (p.vy * DT) / n;
          if (w.edgeBlocks(ox, oy, p.x, p.y, p.z, MOVER_SHOT)) { p.x = ox; p.y = oy; dead = true; if (p.k === PK_BULLET) this.events.push({ t: 'hit', x: ox, y: oy, z: p.z, kind: 0, by: p.by }); }
          else if (this.projHit(p)) dead = true;
        }
        if (dead && (p.k === PK_ROCKET || p.k === PK_SHELL)) {
          this.explode(p.x - p.vx * 0.012, p.y - p.vy * 0.012, p.z, p.k === PK_SHELL ? 2.8 : 2.4, p.dmg, p.by, 'rocket', p.srcCar);
        } else if (!dead && p.life <= 0) {
          if (p.k === PK_ROCKET || p.k === PK_SHELL) this.explode(p.x, p.y, p.z, 2.4, p.dmg, p.by, 'rocket', p.srcCar);
          dead = true;
        }
      }
      if (!dead) out.push(p);
    }
    this.projs = out;
  }

  ignite(x: number, y: number, z: number, by: number) {
    this.fires.push({ x, y, z, r: 1.15, life: 5.5, by });
    this.events.push({ t: 'boom', x, y, z, r: 1 });
    scarePeds(this, x, y, 7);
  }

  private updateHazards() {
    // fire patches
    for (const f of this.fires) {
      f.life -= DT;
      if (this.tick % 6 !== 0) continue;
      for (const c of this.chars) {
        if (c.dead || c.car >= 0 || c.invulnT > 0) continue;
        if (Math.abs(c.z - f.z) > 0.8 || Math.hypot(c.x - f.x, c.y - f.y) > f.r) continue;
        c.burnT = 2.5; c.burnBy = f.by;
        if (c.player !== f.by) { c.lastBy = f.by; c.lastByT = this.time; }
      }
      for (const car of this.cars) {
        if (car.dead || Math.abs(car.z - f.z) > 0.8 || Math.hypot(car.x - f.x, car.y - f.y) > f.r + 0.5) continue;
        this.damageCar(car, 1.6, f.by);
      }
    }
    this.fires = this.fires.filter(f => f.life > 0);
    // mines
    const keep: Mine[] = [];
    for (const m of this.mines) {
      m.arm -= DT;
      let boom = false;
      if (m.arm <= 0) {
        for (const car of this.cars) if (!car.dead && Math.abs(car.z - m.z) < 0.8 && this.pointInCar(car, m.x, m.y, 0.25) && (car.id !== m.srcCar || m.arm < -1.5)) boom = true;
        if (!boom) for (const c of this.chars) if (!c.dead && c.car < 0 && Math.abs(c.z - m.z) < 0.7 && Math.hypot(c.x - m.x, c.y - m.y) < 0.4) boom = true;
      }
      if (boom) this.explode(m.x, m.y, m.z + 0.2, 2.3, 130, m.by, 'mine');
      else if (m.arm > -90) keep.push(m);
    }
    this.mines = keep;
    // oil
    for (const o of this.oils) {
      o.life -= DT;
      for (const car of this.cars) {
        if (car.dead || !car.grounded || Math.abs(car.z - o.z) > 0.6) continue;
        if (Math.hypot(car.x - o.x, car.y - o.y) < 1.0 && Math.hypot(car.vx, car.vy) > 2) car.slipT = 1.4;
      }
    }
    this.oils = this.oils.filter(o => o.life > 0);
  }

  // ---------------------------------------------------------------- props
  private bucket(p: Prop) {
    const cell = Math.floor(p.y) * this.world.w + Math.floor(p.x);
    if (cell === p.cell) return;
    if (p.cell >= 0) { const a = this.propGrid.get(p.cell); if (a) { const i = a.indexOf(p); if (i >= 0) a.splice(i, 1); } }
    p.cell = cell;
    const b = this.propGrid.get(cell);
    if (b) b.push(p); else this.propGrid.set(cell, [p]);
  }
  /** Call f for every prop whose cell is within `reach` cells of a point. */
  nearProps(x: number, y: number, reach: number, f: (p: Prop) => void) {
    const cx = Math.floor(x), cy = Math.floor(y), r = Math.ceil(reach), W = this.world.w;
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const a = this.propGrid.get(yy * W + xx);
        if (a) for (let i = a.length - 1; i >= 0; i--) f(a[i]);
      }
  }
  breakProp(p: Prop, by: number) {
    if (p.st !== 0) return;
    const def = PROPS[p.type];
    if (def.cls === PC_VOLATILE) { if (p.fuse <= 0) { p.fuse = 0.05; p.by = by; } return; }
    p.st = 1; p.t = 90; p.vx = 0; p.vy = 0;
    this.events.push({ t: 'prop', id: p.id, st: 1, x: p.x, y: p.y, z: p.z });
    if (p.type === PropT.Hydrant) this.events.push({ t: 'splash', x: p.x, y: p.y, z: p.z });
  }

  private updateProps() {
    const w = this.world;
    for (const p of this.props) {
      if (p.st === 0 && p.fuse > 0) {
        p.fuse -= DT;
        if (p.fuse <= 0) {
          p.st = 2; p.t = 120;
          this.events.push({ t: 'prop', id: p.id, st: 2, x: p.x, y: p.y, z: p.z });
          this.explode(p.x, p.y, p.z + 0.3, 2.2, 110, p.by, 'mine');
        }
        continue;
      }
      if (p.st === 0 && (p.vx !== 0 || p.vy !== 0)) {
        const nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
        const zt = p.z + 0.4;
        if (w.surface(nx, p.y, zt) <= zt && !w.edgeBlocks(p.x, p.y, nx, p.y, p.z, MOVER_CAR)) p.x = nx; else p.vx *= -0.3;
        if (w.surface(p.x, ny, zt) <= zt && !w.edgeBlocks(p.x, p.y, p.x, ny, p.z, MOVER_CAR)) p.y = ny; else p.vy *= -0.3;
        const g = w.surface(p.x, p.y, zt);
        if (g < p.z - 0.05) p.z = Math.max(g, p.z - 6 * DT); // slides off a ledge
        if (w.hitMat === Mat.Water && p.z <= g + 0.01) { p.st = 2; p.t = 120; this.events.push({ t: 'prop', id: p.id, st: 2, x: p.x, y: p.y, z: p.z }); this.events.push({ t: 'splash', x: p.x, y: p.y, z: p.z }); continue; }
        const k = Math.exp(-3.2 * DT);
        p.vx *= k; p.vy *= k;
        if (Math.abs(p.vx) + Math.abs(p.vy) < 0.05) { p.vx = 0; p.vy = 0; }
        p.moved = true;
        this.bucket(p);
      }
    }
    // put broken things back once nobody is around to see it
    if (this.tick % 120 === 0) {
      for (const p of this.props) {
        if (p.st === 0) continue;
        p.t -= 2;
        if (p.t > 0 || this.nearestAnchorDist(p.hx, p.hy) < 22) continue;
        p.st = 0; p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; p.fuse = 0; p.moved = true;
        this.bucket(p);
        this.events.push({ t: 'prop', id: p.id, st: 0, x: p.x, y: p.y, z: p.z });
      }
    }
  }

  /** Cars against props: solid ones stop the car, light ones break or get shoved. */
  private carProps(car: Car) {
    const def = CARS[car.type];
    const rc = def.wid / 2;
    const n = this.carCircles(car, car.x, car.y, car.h, this.circ);
    const by = this.driverPlayer(car);
    this.nearProps(car.x, car.y, def.len / 2 + 1, p => {
      if (p.st !== 0 || p.z - car.z > 0.6 || car.z - p.z > 0.9) return;
      const pd = PROPS[p.type];
      for (let i = 0; i < n; i++) {
        const ex = p.x - this.circ[i * 2], ey = p.y - this.circ[i * 2 + 1];
        const d = Math.hypot(ex, ey);
        const o = rc + pd.r - d;
        if (o <= 0) continue;
        const nx = d > 1e-4 ? ex / d : 1, ny = d > 1e-4 ? ey / d : 0;
        const vn = car.vx * nx + car.vy * ny; // speed into the prop
        const sp = Math.hypot(car.vx, car.vy);
        if (pd.cls === PC_VOLATILE && sp >= pd.breakAt) { this.breakProp(p, by); return; }
        if ((pd.cls === PC_BREAK || p.type === PropT.Crate) && sp >= pd.breakAt) {
          this.breakProp(p, by);
          car.vx *= 1 - pd.slow; car.vy *= 1 - pd.slow;
          this.damageCar(car, pd.dmg, -1, true);
          this.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: 3 });
          return;
        }
        if (pd.cls === PC_PUSH || pd.cls === PC_VOLATILE) {
          // shove it: the prop takes the car's speed along the contact, the car loses a share by mass
          const share = pd.mass / (def.mass + pd.mass);
          if (vn > 0) { p.vx += nx * vn * (1 - share) * 1.3; p.vy += ny * vn * (1 - share) * 1.3; car.vx -= nx * vn * share * 1.2; car.vy -= ny * vn * share * 1.2; }
          p.x += nx * o; p.y += ny * o; p.moved = true;
          this.bucket(p);
          return;
        }
        // solid, or a breakable hit too slowly: the car stops against it
        const px = car.x - nx * o, py = car.y - ny * o;
        if (this.carCanShift(car, px, py)) { car.x = px; car.y = py; }
        if (vn > 0) {
          car.vx -= nx * vn * 1.25; car.vy -= ny * vn * 1.25;
          if (vn > 2.8) { this.damageCar(car, Math.pow(vn - 2.8, 1.3) * 3.5, -1, true); this.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: vn }); }
        }
        return;
      }
    });
  }

  /** Characters cannot walk through intact props (cones aside). */
  private charProps(c: Char) {
    if (this.props.length === 0) return;
    this.nearProps(c.x, c.y, 1.3, p => {
      if (p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - c.z) > 0.6) return;
      // long things (a bench, a dumpster) are a rounded bar along their length, not a ball
      const def = PROPS[p.type];
      const long = def.box[0] > def.box[2] * 1.4;
      const half = long ? (def.box[0] - def.box[2]) / 2 : 0;
      const r = (long ? def.box[2] / 2 : def.r) + CHAR_R;
      const ax = Math.cos(p.h), ay = Math.sin(p.h);
      const along = clamp((c.x - p.x) * ax + (c.y - p.y) * ay, -half, half);
      const qx = p.x + ax * along, qy = p.y + ay * along;
      const ex = c.x - qx, ey = c.y - qy;
      const d = Math.hypot(ex, ey);
      if (d >= r || d < 1e-4) return;
      const nx = ex / d, ny = ey / d;
      const px = qx + nx * r, py = qy + ny * r;
      if (this.canMove(c, px, py)) { c.x = px; c.y = py; }
      // pushing straight at it gets you nowhere, so slide round
      this.slideRound(c, nx, ny);
    });
  }

  /**
   * People on foot are solid to one another: two bodies that overlap are pushed apart.
   * The lighter gives more ground (a pedestrian yields to a cop, a cop to a player), and
   * whoever is walking into the other slides round instead of pushing on. Two people meeting
   * head on each keep to their own right, so they pass. A roll dodges through.
   */
  private collideChars() {
    const cs = this.chars, R = CHAR_R * 2;
    const solid = (c: Char) => !c.dead && c.car < 0 && c.rollT <= 0 && c.climb === 0 && c.door !== 4;
    const mass = (c: Char) => (c.kind === KIND_PLAYER ? 3 : c.kind === KIND_COP ? 2 : 1);
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i];
      if (!solid(a)) continue;
      for (let j = i + 1; j < cs.length; j++) {
        const b = cs[j];
        const ex = b.x - a.x, ey = b.y - a.y;
        if (ex > R || ex < -R || ey > R || ey < -R || Math.abs(b.z - a.z) > 0.7 || !solid(b)) continue;
        const d = Math.hypot(ex, ey);
        if (d >= R) continue;
        // dead centre on each other: part along a direction fixed by their ids
        const nx = d > 1e-4 ? ex / d : Math.cos(a.id * 2.4), ny = d > 1e-4 ? ey / d : Math.sin(a.id * 2.4);
        const o = R - d, ma = mass(a), mb = mass(b);
        // each takes a share by the other's weight; what one cannot take (a wall behind it) goes to the other
        let sa = o * mb / (ma + mb), sb = o - sa;
        if (!this.canMove(a, a.x - nx * sa, a.y - ny * sa)) { sb = o; sa = 0; }
        if (!this.canMove(b, b.x + nx * sb, b.y + ny * sb)) { sa = sb === o ? 0 : o; sb = 0; }
        if (sa > 0 && this.canMove(a, a.x - nx * sa, a.y - ny * sa)) { a.x -= nx * sa; a.y -= ny * sa; }
        if (sb > 0) { b.x += nx * sb; b.y += ny * sb; }
        this.slideRound(a, -nx, -ny, 1);
        this.slideRound(b, nx, ny, 1);
      }
    }
  }

  /** Walking into something whose surface faces (nx, ny): step sideways round it, keeping to one side once chosen. */
  private slideRound(c: Char, nx: number, ny: number, dflt = c.id & 1 ? 1 : -1) {
    const il = Math.hypot(c.input.mx, c.input.my);
    if (il <= 0.1 || c.stunT > 0 || c.rollT > 0) return;
    const mx = c.input.mx / il, my = c.input.my / il;
    const into = -(mx * nx + my * ny);
    if (into <= 0.25) return;
    const tx = -ny, ty = nx;
    const lean = mx * tx + my * ty;
    const side = c.slideT > 0 && c.slide !== 0 ? c.slide : Math.abs(lean) > 0.15 ? Math.sign(lean) : dflt;
    const run = (c.sprinting ? MOVE.sprint : c.speed) * DT * into * 0.85;
    for (const sd of [side, -side]) {
      const sx = c.x + tx * sd * run, sy = c.y + ty * sd * run;
      if (this.canMove(c, sx, sy)) { c.x = sx; c.y = sy; c.slide = sd; c.slideT = 2; break; }
    }
  }

  /** Shots against props: fuel goes up, crates break, big things are cover. */
  private projProps(p: Proj): boolean {
    let hit = false;
    this.nearProps(p.x, p.y, 1, q => {
      if (hit || q.st !== 0) return;
      const qd = PROPS[q.type];
      if (p.z < q.z || p.z > q.z + qd.box[1] + 0.1) return;
      if (Math.hypot(q.x - p.x, q.y - p.y) > qd.r + 0.06) return;
      if (qd.cls === PC_VOLATILE) { this.breakProp(q, p.by); hit = true; }
      else if (q.type === PropT.Crate) { this.breakProp(q, p.by); hit = true; }
      else if (q.type === PropT.Dumpster || q.type === PropT.Planter) hit = true; // cover
      if (hit && p.k === PK_BULLET) this.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
    });
    return hit;
  }

  // ---------------------------------------------------------------- pickups
  private updatePickups() {
    if (this.tick % 3 !== 0) return;
    let anyGone = false;
    for (const pk of this.pickups) {
      if (!pk.active) {
        if (!pk.temp && this.time >= pk.at) pk.active = true;
        continue;
      }
      if (pk.temp && this.time >= pk.at) { pk.active = false; anyGone = true; continue; }
      const carOnly = pk.type >= PT.CarMG;
      for (const p of this.players) {
        const c = this.playerChar(p);
        if (!c) continue;
        if (this.cfg.mode === 'tag' && p.idx === this.it) continue;
        const inCar = c.car >= 0;
        if (carOnly !== inCar) continue;
        if (Math.abs(c.z - pk.z) > 0.8 || Math.hypot(c.x - pk.x, c.y - pk.y) > (inCar ? 1.0 : 0.6)) continue;
        if (!this.collect(p, c, pk)) continue;
        pk.active = false;
        if (pk.temp) anyGone = true;
        else pk.at = this.time + (pk.type < WP_COUNT ? 20 : pk.type <= PT.Armor ? 25 : pk.type <= PT.Double ? 50 : 30);
        this.events.push({ t: 'pickup', x: pk.x, y: pk.y, z: pk.z, pt: pk.type, player: p.idx });
        break;
      }
    }
    if (anyGone) this.pickups = this.pickups.filter(pk => !(pk.temp && !pk.active));
  }

  private collect(p: Player, c: Char, pk: Pickup): boolean {
    const t = pk.type;
    if (t < WP_COUNT) {
      const d = WDEF[t];
      if (c.ammo[t] >= d.max) return false;
      const had = c.ammo[t] > 0;
      c.ammo[t] = Math.min(d.max, c.ammo[t] + (pk.temp ? pk.amount : d.pickup));
      if (!had) c.wp = t;
      return true;
    }
    switch (t) {
      case PT.Health: if (c.hp >= 100) return false; c.hp = 100; c.burnT = 0; return true;
      case PT.Armor: if (c.armor >= 100) return false; c.armor = 100; return true;
      case PT.Invuln: c.invulnT = 12; c.burnT = 0; return true;
      case PT.Invis: c.invisT = 20; return true;
      case PT.Double: c.ddT = 20; return true;
    }
    const car = this.charCar(c);
    if (!car) return false;
    if (t === PT.CarMG) { car.mg = Math.min(400, car.mg + 150); car.cwp = 0; }
    else if (t === PT.CarMines) { car.mines = Math.min(10, car.mines + 5); if (car.mg <= 0) car.cwp = 1; }
    else { car.oil = Math.min(10, car.oil + 5); if (car.mg <= 0 && car.mines <= 0) car.cwp = 2; }
    return true;
  }

  // ---------------------------------------------------------------- wanted level
  private updateWanted() {
    if (this.tick % 10 !== 0) return;
    const cap = this.cfg.copCap;
    for (const p of this.players) {
      const c = this.playerChar(p);
      if (!c || cap <= 0) { p.heat = 0; p.wanted = 0; continue; }
      p.heat = Math.min(p.heat, WANTED_AT[cap - 1] + 45);
      let near = false;
      for (const o of this.chars) if (o.kind === KIND_COP && !o.dead && Math.hypot(o.x - c.x, o.y - c.y) < 10) { near = true; break; }
      if (!near) for (const car of this.cars) if (car.cop && !car.dead && Math.hypot(car.x - c.x, car.y - c.y) < 10) { near = true; break; }
      // Hiding only works at one star. Above that the heat cannot fall below the current
      // star's threshold: the only way down is to wreck the cars that are chasing you.
      const floor = p.wanted >= 2 ? WANTED_AT[p.wanted - 1] : 0;
      if (!near) p.heat = Math.max(floor, p.heat - 3.2 * DT * 10);
      // a star shed by wrecking is on probation: any new crime brings it straight back
      if (p.probT > 0) {
        p.probT -= DT * 10;
        if (p.heat > p.probHeat + 1 && p.wanted < cap) {
          p.wanted++; p.wrecks = 0; p.probT = 0;
          p.heat = Math.max(p.heat, WANTED_AT[p.wanted - 1] + 5);
          this.events.push({ t: 'msg', text: 'STAR RESTORED', player: p.idx });
        } else p.probHeat = Math.min(p.probHeat, p.heat);
      }
      let wl = 0;
      for (let i = 0; i < cap; i++) if (p.heat >= WANTED_AT[i]) wl = i + 1;
      // dropping a level needs heat to fall clearly below the threshold
      if (wl < p.wanted && (p.wanted >= 2 || p.heat > WANTED_AT[p.wanted - 1] - 12)) wl = p.wanted;
      if (wl !== p.wanted) p.wrecks = 0;
      p.wanted = wl;
    }
  }

  // ---------------------------------------------------------------- match rules
  score(p: Player): number {
    return this.cfg.mode === 'dm' ? p.frags : this.cfg.mode === 'points' ? p.points : p.tagT;
  }
  limit(): number {
    return this.cfg.mode === 'dm' ? this.cfg.fragLimit : this.cfg.mode === 'points' ? this.cfg.pointLimit : this.cfg.tagLimit;
  }

  private updateMatch() {
    if (this.over) return;
    for (const p of this.players) {
      if (p.streakT > 0) { p.streakT -= DT; if (p.streakT <= 0) p.streak = 0; }
    }
    if (this.cfg.mode === 'tag' && this.it >= 0) {
      const p = this.players[this.it];
      if (this.playerChar(p)) p.tagT += DT;
    }
    let best: Player | null = null;
    for (const p of this.players) if (!best || this.score(p) > this.score(best)) best = p;
    if (!best) return;
    if (this.score(best) >= this.limit() || this.time >= this.cfg.timeLimit) {
      this.over = true;
      this.winner = best.idx;
      this.events.push({ t: 'over', winner: best.idx });
    }
  }
}

export { ptName };
