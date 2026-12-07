// Core simulation: characters, vehicles, combat, pickups, wanted level and match
// rules. Pure logic with no rendering, so it can later run on a server.
import { World, Mat, Shape, Edge, gripOf, DIRH, MOVER_CHAR, MOVER_CAR, MOVER_SHOT, isRamp, rampDir } from './world';
import type { Zone } from './world';
import { Nav, STEP, CLIMB, AIR_CLIMB } from './nav';
import { GameMap } from './mapgen';
import { Rng, angDiff, clamp } from './rng';
import {
  DT, MOVE, ARREST_T, Wp, WP_COUNT, WDEF, PT, ptName, CARS, CAR_COP, CAR_SWAT, CAR_TANK, CAR_MOTO, CAR_BICYCLE, CAR_ARMOURED, CAR_TANKER, CAR_AMBULANCE, CAR_ICECREAM, HELI, PK_WATER, DISTRICT_CLASS, PARKED, pickMix, Input, emptyInput, Char, Car, Proj,
  FirePatch, Mine, Oil, Pickup, Player, MatchCfg, Ev, Prop, PROPS, PropT, CarDef, PC_SOLID, PC_BREAK, PC_PUSH, PC_VOLATILE, KIND_PLAYER, KIND_PED, KIND_COP,
  PK_BULLET, PK_ROCKET, PK_FLAME, PK_GRENADE, PK_MOLOTOV, PK_SHELL,
} from './defs';
import { aiStep, aiInit, scarePeds, copDeploy, lurePeds, pedHurt } from './ai';
import { botsStep } from './bots';
import { Hit, newHit, roundBoxContact, boxVsRect, OPEN_N, OPEN_E, OPEN_S, OPEN_W } from './collide';

const CHAR_R = 0.2;
// Getting into a car, dragging its driver out first, and getting out all take a moment (seconds).
// Rolling over. A car thrown into the air by a blast can be turned over. A landing within LAND_ROLL / LAND_PITCH of level is clean; past OVER the car
// is on its roof, and after ROOF_FIRE seconds there it catches fire.
const LAND_ROLL = 0.8, LAND_PITCH = 0.9, OVER = 2.0, ROOF_FIRE = 1.6;
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const NO_PLACES: Zone[] = [];
const OPEN_T = 0.1, PULL_T = 0.22, IN_T = 0.12, EXIT_T = 0.2;
const CAR_STEP = 0.5;
/** Downward pull on a car in the air, blocks/s^2. */
const CAR_GRAVITY = 11;
/** A car's roof is this far above its wheels plus its body height; a character this far below a roof still lands on it. */
/** How fast a tank's turret turns, radians a second. */
export const TURRET_RATE = 2.6;
/** How fast (rad/s) a car that is boxed in can still be turned by its driver. */
export const WRIGGLE = 0.9;
/** Collision spin: the closing speed below which there is none, how strongly a blow turns a car, the fastest it may spin (rad/s), and how quickly tyres scrub it off. */
export const SPIN_RAMP = 3;
export const SPIN_MIN = 1.5, SPIN_GAIN = 0.42, SPIN_MAX = 5, SPIN_DAMP = 3.5;
export const ROOF_BASE = 0.14, ROOF_STEP = 0.3;

/** How much a car body's corners are rounded off when two cars meet, in blocks. */
const CORNER = 0.2;
/** And when a car meets the world: much smaller, so the drawn corner shows past it by no more than 0.025. */
const CAR_ROUND = 0.06;
const BOX_HIT: Hit = newHit();
/** Two car bodies: their drawn rectangles with the corners rounded by c. */
function roundBoxOverlap(ax: number, ay: number, ah: number, al: number, aw: number, bx: number, by: number, bh: number, bl: number, bw: number, c: number, out: Hit): boolean {
  return roundBoxContact(ax, ay, ah, al - 2 * c, aw - 2 * c, c, bx, by, bh, bl - 2 * c, bw - 2 * c, c, out);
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
/** How far away, and how many levels above or below, somebody can be and still be marked and locked on to. */
export const LOCK_REACH = 22, LOCK_HEIGHT = 9;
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
  /** The people who belong to each place (see STAFF), and when somebody lost may next be replaced. */
  staff = new Map<Zone, { ids: number[]; t: number; full?: boolean }>();
  /** No ambulance or fire engine is sent out before this time. */
  svcT = 0;
  /** Set when a player comes back to life: the staff of the place they appear at are set out at once. */
  staffNow = false;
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

  constructor(public map: GameMap, public cfg: MatchCfg) {
    this.world = map.world;
    this.nav = map.nav;
    this.rng = new Rng(cfg.seed);
    const names = ['Vex', 'Rook', 'Jinx', 'Moss', 'Dax', 'Kira', 'Bolt'];
    const colors = [0xffd23f, 0xff5e5b, 0x3ec1d3, 0x7bd389, 0xc77dff, 0xff9f1c, 0xf8f9fa];
    const mk = (name: string, bot: boolean) => {
      const idx = this.players.length;
      this.players.push({ idx, name, color: colors[idx % colors.length], bot, char: -1, frags: 0, points: 0, tagT: 0, kills: 0, deaths: 0, heat: 0, wanted: 0, wrecks: 0, probT: 0, probHeat: 0, respawnT: 0, streak: 0, streakT: 0, dx: 0, dy: 0, dcause: '', sprayT: 0, brain: null });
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
      const p: Prop = { ...pp, id: this.props.length, st: 0, vx: 0, vy: 0, vz: 0, hx: pp.x, hy: pp.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false };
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
      stamina: 1, winded: false, stamDelay: 0, sprinting: false, rollT: 0, rollCd: 0, rollA: 0, pRoll: false, door: 0, doorT: 0, doorCar: -1, doorSide: 0, arrestT: 0, arrestBy: -1, lockId: -1, lockCar: false, lockLost: 0, lockIdle: 0, pFire: false, candId: -1, candCar: false, onCar: -1, slide: 0, slideT: 0, lockX: 0, lockY: 0,
    };
    this.chars.push(c);
    this.charMap.set(c.id, c);
    // (so anything looking for neighbours later this tick finds them)
    if (this.gW) this.charCells[Math.max(0, Math.min(this.gH - 1, y >> 3)) * this.gW + Math.max(0, Math.min(this.gW - 1, x >> 3))].push(c);
    return c;
  }

  addCar(type: number, x: number, y: number, z: number, h: number): Car {
    const def = CARS[type];
    const car: Car = {
      id: this.nextId++, type, color: this.rng.pick(def.colors), x, y, z, h, px: x, py: y, pz: z, ph: h,
      vx: 0, vy: 0, vz: 0, grounded: true, pitch: 0, roll: 0, pitchV: 0, rollV: 0, over: 0, overT: 0, airT: 0, rotor: 0, used: false, hp: def.hp, driver: -1, npc: false, drive: null, cop: null, svc: null, wet: false,
      thr: 0, steer: 0, hb: false, w: 0, turret: h, fireT: -1, sinkT: 0, dead: false, deadT: 0, lastBy: -1, lastByT: -99, rammed: false,
      mg: def.heli ? HELI.rounds : def.mount && def.mount.kind === 'gun' ? def.mount.rounds : 0, mines: 0, oil: 0, cwp: 0, cd: 0, slipT: 0, holdT: 0, jam: 0, doorSide: 1, door: 0, doorT: 0, spot: -1, idleT: 0, sleeping: false, siren: false, horn: 0, skid: 0,
    };
    // (a boat set down on the water is afloat from the start, before it has ever moved)
    if (def.boat) { this.world.surface(x, y, z + 0.3); car.wet = this.world.hitMat === Mat.Water; }
    this.cars.push(car);
    this.carMap.set(car.id, car);
    if (this.gW) this.carCells[Math.max(0, Math.min(this.gH - 1, y >> 3)) * this.gW + Math.max(0, Math.min(this.gW - 1, x >> 3))].push(car);
    return car;
  }

  spawnParked(i: number, forceType = this.map.parking[i].type ?? -1) {
    const s = this.map.parking[i];
    let type = forceType;
    if (type < 0) {
      const r = this.rng.next();
      const cls = this.districtClass(s.x, s.y);
      // what is parked says where you are; maps with unnamed districts keep the old all-purpose mix
      type = cls ? pickMix(PARKED[cls], r) : r < 0.22 ? 0 : r < 0.44 ? 1 : r < 0.55 ? 3 : r < 0.67 ? 4 : r < 0.79 ? 5 : r < 0.87 ? 6 : r < 0.95 ? CAR_MOTO : CAR_BICYCLE;
    }
    const car = this.addCar(type, s.x, s.y, s.z, s.h);
    // not where it does not fit, and not over a pickup: something lying under a parked car looks wrong and cannot be reached
    let bad = !this.carFits(car, car.x, car.y, car.h, car.z);
    // and only on level ground: steps and ramps can be driven on to, so the fit test alone would let a car be parked across them
    if (!bad) {
      const d = CARS[type], c = Math.cos(s.h), sn = Math.sin(s.h);
      for (const [lx, ly] of [[0, 0], [d.len / 2, d.wid / 2], [d.len / 2, -d.wid / 2], [-d.len / 2, d.wid / 2], [-d.len / 2, -d.wid / 2]]) {
        const g = this.world.stackTop(s.x + c * lx * 0.95 - sn * ly * 0.95, s.y + sn * lx * 0.95 + c * ly * 0.95, s.z + 0.6);
        if (Math.abs(g - s.z) > 0.05 || isRamp(this.world.hitShape)) { bad = true; break; }
      }
    }
    if (!bad) for (const pk of this.pickups) if (Math.abs(pk.z - car.z) < 0.8 && Math.abs(pk.x - car.x) < 3 && Math.abs(pk.y - car.y) < 3 && this.pointInCar(car, pk.x, pk.y, 0.3)) { bad = true; break; }
    if (bad) { this.cars.pop(); this.carMap.delete(car.id); return; }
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

  // ---------------------------------------------------------------- who is near whom
  // People on foot and vehicles, sorted once a tick into squares eight blocks across, so that
  // anything looking for its neighbours looks in a few squares and not at the whole city.
  // (Positions are as they were at the start of the tick: ask for a little more reach than needed.)
  private gW = 0; private gH = 0;
  private charCells: Char[][] = []; private carCells: Car[][] = [];
  private buildGrids() {
    if (!this.gW) { this.gW = Math.ceil(this.world.w / 8); this.gH = Math.ceil(this.world.h / 8); for (let i = 0; i < this.gW * this.gH; i++) { this.charCells.push([]); this.carCells.push([]); } }
    for (let i = 0; i < this.charCells.length; i++) { this.charCells[i].length = 0; this.carCells[i].length = 0; }
    const gW = this.gW, gH = this.gH;
    for (const c of this.chars) { if (c.dead || c.car >= 0) continue; const gx = Math.max(0, Math.min(gW - 1, c.x >> 3)), gy = Math.max(0, Math.min(gH - 1, c.y >> 3)); this.charCells[gy * gW + gx].push(c); }
    for (const c of this.cars) { if (c.dead) continue; const gx = Math.max(0, Math.min(gW - 1, c.x >> 3)), gy = Math.max(0, Math.min(gH - 1, c.y >> 3)); this.carCells[gy * gW + gx].push(c); }
  }
  /** Fill `out` with the people on foot within about r of a spot (a square, generously); returns how many. */
  charsNear(x: number, y: number, r: number, out: Char[]): number {
    if (!this.gW) this.buildGrids();
    const gW = this.gW, gH = this.gH;
    const x0 = Math.max(0, (x - r) >> 3), x1 = Math.min(gW - 1, (x + r) >> 3), y0 = Math.max(0, (y - r) >> 3), y1 = Math.min(gH - 1, (y + r) >> 3);
    let n = 0;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const b = this.charCells[gy * gW + gx]; for (let i = 0; i < b.length; i++) out[n++] = b[i]; }
    return n;
  }
  /** The same for vehicles. */
  carsNear(x: number, y: number, r: number, out: Car[]): number {
    if (!this.gW) this.buildGrids();
    const gW = this.gW, gH = this.gH;
    const x0 = Math.max(0, (x - r) >> 3), x1 = Math.min(gW - 1, (x + r) >> 3), y0 = Math.max(0, (y - r) >> 3), y1 = Math.min(gH - 1, (y + r) >> 3);
    let n = 0;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const b = this.carCells[gy * gW + gx]; for (let i = 0; i < b.length; i++) out[n++] = b[i]; }
    return n;
  }
  private nearC: Char[] = []; private nearV: Car[] = [];

  /** The kind of district a spot is in (centre, beach, old...), or null where the map names none. */
  districtClass(x: number, y: number): import('./defs').DistrictClass | null {
    const zn = this.world.zoneAt(x, y, this.world.ground, 'district');
    return zn ? DISTRICT_CLASS[zn.name] ?? null : null;
  }

  /** Places of one kind on this map (hospitals, police stations, body shops...). See docs/CITY_LIFE.md part 4. */
  places(kind: string): Zone[] {
    let all = this.placeCache;
    if (!all) { all = this.placeCache = new Map(); for (const z of this.world.zones) if (z.type === 'place' && z.params) { const k = String(z.params.kind); if (!all.has(k)) all.set(k, []); all.get(k)!.push(z); } }
    return all.get(kind) ?? NO_PLACES;
  }
  private placeCache: Map<string, Zone[]> | null = null;

  /**
   * Where somebody who has just died comes back: at the door of the nearest hospital, or of
   * the nearest police station if they were arrested. A door with an enemy within 14 blocks,
   * or with no room to stand at it, is passed over for the next nearest. Null if the map has
   * no such place, or none will do: then the ordinary spawn points are used.
   */
  private placeSpawn(p: Player): { x: number; y: number; z: number } | null {
    if (!p.dcause) return null;
    const doors = this.places(p.dcause === 'busted' ? 'police' : 'hospital').filter(z => typeof z.params!.rx === 'number');
    doors.sort((a, b) => Math.hypot((a.params!.rx as number) - p.dx, (a.params!.ry as number) - p.dy) - Math.hypot((b.params!.rx as number) - p.dx, (b.params!.ry as number) - p.dy));
    for (const zn of doors) {
      const x = zn.params!.rx as number, y = zn.params!.ry as number, z = this.world.surface(x, y, this.world.ground + 0.6);
      if (Math.abs(z - this.world.ground) > 0.05 || !this.canStand(x, y, z)) continue;
      let near = false;
      for (const q of this.players) { if (q === p) continue; const c = this.playerChar(q); if (c && Math.hypot(c.x - x, c.y - y) < 14) { near = true; break; } }
      if (!near) return { x, y, z };
    }
    return null;
  }

  spawnPlayer(p: Player) {
    this.staffNow = true;
    let best = this.map.spawns[0], bestD = -1;
    let first = true;
    const door = this.placeSpawn(p);
    if (door) { best = door; first = false; bestD = 1e9; }
    for (const s of door ? [] : this.map.spawns) {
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
    this.buildGrids();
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
      // (the body of somebody from the city lies longer than a player's: a medic may yet bring them round)
      const keep = !(c.dead && c.deadT > (live.has(c.id) ? 9 : c.kind === KIND_PLAYER ? 5 : 22)) && !(c.ai && c.ai.gone);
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

  /** Set by canMove when a wall cell refused the move: the nearest point of that cell to the character. */
  private blk = false; private blkX = 0; private blkY = 0;

  /**
   * Can this character move from where it is to (nx, ny)? Checks solids and thin edges.
   * The body is a circle, tested exactly against every cell it would touch: a cell stands
   * as a wall where its surface is more than a step above the character's feet.
   */
  canMove(c: Char, nx: number, ny: number): boolean {
    this.blk = false;
    const w = this.world, z = c.z, r = CHAR_R;
    // zt is how high to look for ground; lim is how high a surface may be and still be stepped on to
    const zt = z + STEP, lim = z + (c.grounded ? CLIMB : AIR_CLIMB);
    if (w.surface(nx, ny, zt) > lim) return false;
    const gx0 = Math.floor(nx - r), gx1 = Math.floor(nx + r), gy0 = Math.floor(ny - r), gy1 = Math.floor(ny + r);
    const ccx = Math.floor(nx), ccy = Math.floor(ny);
    for (let cy = gy0; cy <= gy1; cy++)
      for (let cx = gx0; cx <= gx1; cx++) {
        if (cx === ccx && cy === ccy) continue;
        // the nearest point of that cell to where the body would be
        const qx = nx < cx ? cx : nx > cx + 1 ? cx + 1 : nx, qy = ny < cy ? cy : ny > cy + 1 ? cy + 1 : ny;
        const d1 = Math.hypot(nx - qx, ny - qy);
        if (d1 >= r - 1e-4) continue;
        // (looked up a hair inside the cell, so a point on the boundary reads this cell and not its neighbour)
        if (w.surface(qx + (cx + 0.5 - qx) * 0.02, qy + (cy + 0.5 - qy) * 0.02, zt) <= lim) continue;
        // A body already touching a wall (after stepping off a stair beside it, say) must not be
        // stopped from moving away from it, or along it: only getting closer is barred.
        const px = c.x < cx ? cx : c.x > cx + 1 ? cx + 1 : c.x, py = c.y < cy ? cy : c.y > cy + 1 ? cy + 1 : c.y;
        if (d1 < Math.hypot(c.x - px, c.y - py) - 1e-7) { this.blkX = px; this.blkY = py; this.blk = true; return false; }
      }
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
    if (c.dead) {
      c.deadT += DT;
      // a body thrown by a blast or a car flies, lands and slides to a stop
      if (!c.grounded || Math.abs(c.vx) + Math.abs(c.vy) > 0.05) {
        const nx = c.x + c.vx * DT, ny = c.y + c.vy * DT;
        if (this.canMove(c, nx, ny)) { c.x = nx; c.y = ny; } else { c.vx *= -0.2; c.vy *= -0.2; }
        const g = this.world.surface(c.x, c.y, c.z + STEP);
        if (c.grounded) { if (g < c.z - 0.05) c.grounded = false; else { const k = Math.exp(-7 * DT); c.vx *= k; c.vy *= k; } }
        else { c.vz -= 15 * DT; c.z += c.vz * DT; if (c.z <= g) { c.z = g; c.grounded = true; c.vz = 0; } }
      }
      return;
    }
    // under arrest: face down and held there, until taken away or the officer holding them falls
    if (c.arrestT > 0) {
      c.arrestT -= DT;
      c.vx = 0; c.vy = 0; c.sprinting = false; c.lockId = -1; c.candId = -1;
      c.pEnter = c.input.enter; c.pJump = c.input.jump; c.pFire = c.input.fire;
      // (still falls to the ground if dragged out of something in mid-air)
      const g = this.world.surface(c.x, c.y, c.z + STEP);
      if (c.z > g + 0.01) { c.vz -= 15 * DT; c.z = Math.max(g, c.z + c.vz * DT); c.grounded = c.z <= g + 0.001; } else { c.z = g; c.vz = 0; c.grounded = true; }
      const cop = c.arrestBy >= 0 ? this.charMap.get(c.arrestBy) : undefined;
      if (c.arrestBy >= 0 && (!cop || cop.dead)) {
        c.arrestT = 0; c.stunT = 0.5;
        if (c.player >= 0) this.events.push({ t: 'msg', text: 'LOOSE', player: c.player });
      } else if (c.arrestT <= 0) this.takeAway(c);
      return;
    }
    // the cross on the ground by a hospital's door mends anybody who stands on it
    if (c.kind === KIND_PLAYER && c.hp < 100 && c.car < 0 && (this.tick + c.id) % 6 === 0) {
      for (const zn of this.places('hospital')) if (Math.abs(c.x - (zn.params!.hx as number)) < 1.1 && Math.abs(c.y - (zn.params!.hy as number)) < 1.1) { c.hp = Math.min(100, c.hp + 15 * DT * 6); break; }
    }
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
      else {
        // what stopped it, if it was a wall: the nearest point of that wall
        const hit = this.blk, bx = this.blkX, by = this.blkY;
        if (this.canMove(c, c.x + dx, c.y)) { c.x += dx; c.vy = 0; }
        else if (this.canMove(c, c.x, c.y + dy)) { c.y += dy; c.vx = 0; }
        else {
          // Neither straight way is open: this is the outside corner of a wall. Slide round it,
          // keeping the part of the step that runs along the corner and dropping the part into it.
          let slid = false;
          const ex = c.x - bx, ey = c.y - by, el = Math.hypot(ex, ey);
          if (hit && el > 1e-5) {
            const nx = ex / el, ny = ey / el, into = dx * nx + dy * ny;
            const sx = dx - into * nx + nx * 0.002, sy = dy - into * ny + ny * 0.002;
            if (Math.hypot(sx, sy) > 1e-4 && this.canMove(c, c.x + sx, c.y + sy)) { c.x += sx; c.y += sy; slid = true; }
          }
          if (!slid) { c.vx = 0; c.vy = 0; }
        }
      }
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

  /**
   * Everything this character could lock on to, with a weight (lower is preferred).
   * Anyone within LOCK_REACH can be marked and locked, whether or not a shot would reach
   * them: behind a wall, out of the weapon's range, on a roof above or the street below.
   * `strict` keeps to those who can really be hit from here (in range, in sight, near level);
   * it is used where the game chooses the target itself and must not choose a useless one.
   */
  private lockCandidates(c: Char, each: (id: number, isCar: boolean, x: number, y: number, weight: number) => void, strict = false) {
    const range = WDEF[c.wp].range + 1;
    const ok = (x: number, y: number, z: number) => {
      const dist = Math.hypot(x - c.x, y - c.y);
      if (dist < 0.4) return false;
      if (!strict) return dist <= LOCK_REACH && Math.abs(z - c.z) <= LOCK_HEIGHT;
      return dist <= range && Math.abs(z - c.z) <= 0.8 && this.world.los(c.x, c.y, c.z, x, y, z);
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

  /** Everyone this character could lock on to right now, for the client to pick from under the cursor. */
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
    }, inp.aimId === -2); // with no cursor the game picks, so only from those who can be hit
    c.candId = best; c.candCar = bestCar;
  }

  /** After a kill: lock the nearest enemy within LOCK_CHAIN blocks of where the last target fell (never a pedestrian). */
  private chainLock(c: Char) {
    let best = -1, bestCar = false, bs = LOCK_CHAIN;
    this.lockCandidates(c, (id, isCar, x, y, weight) => {
      if (weight >= 100) return;
      const s = Math.hypot(x - c.lockX, y - c.lockY);
      if (s < bs) { bs = s; best = id; bestCar = isCar; }
    }, true);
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
        // the lock holds through walls and at any height; only real distance breaks it
        if (Math.hypot(t.x - c.x, t.y - c.y) > LOCK_REACH + 3 || Math.abs(t.z - c.z) > LOCK_HEIGHT + 1) drop = true;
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
    // A locked target above or below is shot at up or down: the rise per block of distance
    // that carries the shot from the muzzle to the middle of the target.
    const lk = c.lockId >= 0 ? this.lockPos(c) : null;
    // (bots and police, who do not lock on, say where they are aiming instead)
    const slope = lk ? clamp((lk.z + (c.lockCar ? 0.3 : 0.45) - oz) / Math.max(0.4, Math.hypot(lk.x - ox, lk.y - oy)), -3, 3)
      : c.input.tz != null ? clamp((c.input.tz - oz) / Math.max(0.4, c.input.td), -3, 3) : 0;
    if (wp === Wp.Pistol || wp === Wp.SMG || wp === Wp.Shotgun) {
      for (let i = 0; i < d.pellets; i++) {
        const sp = d.speed * r.range(0.9, 1.1);
        this.addProj(PK_BULLET, ox, oy, oz, aim + (r.next() - 0.5) * 2 * d.spread * (c.sprinting ? 2 : 1), sp, d.life, d.dmg * mul, by, c.id, srcCar, slope * sp);
      }
    } else if (wp === Wp.Rocket) {
      this.addProj(PK_ROCKET, ox, oy, oz, aim, d.speed, d.life, d.dmg * mul, by, c.id, -1, c.input.tz != null ? slope * d.speed : 0);
    } else if (wp === Wp.Flame) {
      const p = this.addProj(PK_FLAME, ox, oy, oz, c.h + (r.next() - 0.5) * 2 * d.spread, d.speed, d.life, d.dmg * mul, by, c.id, -1, slope * d.speed);
      p.vx += c.vx * 0.5; p.vy += c.vy * 0.5;
    } else {
      const p = this.addProj(wp === Wp.Grenade ? PK_GRENADE : PK_MOLOTOV, ox, oy, oz, c.h, d.speed, d.life, d.dmg * mul, by, c.id, -1, 4.2);
      p.vx += c.vx * 0.6; p.vy += c.vy * 0.6;
    }
    if (wp !== Wp.Flame || this.tick % 6 === 0) {
      this.events.push({ t: 'shot', x: ox, y: oy, z: oz, wp, h: c.h });
      scarePeds(this, c.x, c.y, d.noise, c.kind === KIND_PLAYER ? c.player : -1);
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
    if (this.tick % 8 === 0) { this.events.push({ t: 'shot', x: c.x, y: c.y, z: c.z, wp: Wp.Electro, h: c.h }); scarePeds(this, c.x, c.y, 5, c.player); }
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
      scarePeds(this, car.x, car.y, 12, c.player);
      return;
    }
    if (def.heli) { this.fireHeli(c, car, def); return; }
    if (def.mount) {
      const tx = Math.cos(car.turret), ty = Math.sin(car.turret);
      if (def.mount.kind === 'gun') {
        // a machine gun on the bed, fired where it points; when the belt is gone it is gone
        if (car.mg <= 0) return;
        car.cd = 0.1; car.mg--;
        const ox = car.x - fx * def.len * 0.2 + tx * 0.5, oy = car.y - fy * def.len * 0.2 + ty * 0.5;
        const p = this.addProj(PK_BULLET, ox, oy, car.z + 0.75, car.turret + (this.rng.next() - 0.5) * 0.05, 26, 0.5, 10, c.player, c.id, car.id);
        p.vx += car.vx * 0.5; p.vy += car.vy * 0.5;
        if (car.mg % 2 === 0) { this.events.push({ t: 'shot', x: ox, y: oy, z: car.z + 0.75, wp: Wp.SMG, h: car.turret }); scarePeds(this, car.x, car.y, 8, c.player); }
      } else if (Math.hypot(car.vx, car.vy) < def.max * 0.6) {
        // the water cannon: a jet that never runs dry, but only while the engine is not flat out
        car.cd = 0.05;
        this.spray(car, c.player, c.id);
      }
      return;
    }
    if (car.cwp === 0 && car.mg <= 0) this.cycleCarWeapon(car);
    if (car.cwp === 0 && car.mg > 0) {
      car.cd = 0.1; car.mg--;
      const side = (car.mg & 1) ? 0.3 : -0.3;
      const ox = car.x + fx * (def.len / 2 + 0.15) - fy * side, oy = car.y + fy * (def.len / 2 + 0.15) + fx * side;
      const p = this.addProj(PK_BULLET, ox, oy, car.z + 0.45, car.h + (this.rng.next() - 0.5) * 0.06, 26, 0.45, 12, c.player, c.id, car.id);
      p.vx += car.vx * 0.5; p.vy += car.vy * 0.5;
      if (car.mg % 2 === 0) { this.events.push({ t: 'shot', x: ox, y: oy, z: car.z + 0.45, wp: Wp.SMG, h: car.h }); scarePeds(this, car.x, car.y, 8, c.player); }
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
    // First choice is a spot with nobody and nothing standing there. Failing that, of the
    // spots that can be stood on, the one with the most room round it.
    let bx = 0, by = 0, room = -1;
    for (const o of opts) {
      const x = car.x + o[0], y = car.y + o[1];
      // not on the far side of a wall or fence from the car
      if (!this.canStand(x, y, car.z) || this.world.edgeBlocks(car.x, car.y, x, y, car.z, MOVER_CHAR)) continue;
      if (this.spotClear(x, y, car.z, c)) { bx = x; by = y; room = 99; break; }
      let near = 9;
      for (const p of this.chars) if (p !== c && !p.dead && p.car < 0 && Math.abs(p.z - car.z) < 0.8) near = Math.min(near, Math.hypot(p.x - x, p.y - y));
      if (near > room) { room = near; bx = x; by = y; }
    }
    if (room >= 0) { c.x = bx; c.y = by; c.z = car.z; c.grounded = false; c.vz = 0; c.fallFrom = car.z; return true; }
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
    if (CARS[car.type].boat && car.wet) {
      // out of a boat: up on to the quay or the bank beside it. Out on open water there is nowhere to go.
      const to = this.landing(car);
      c.door = 0;
      if (!to) { if (c.player >= 0) this.events.push({ t: 'msg', text: 'NOWHERE TO LAND', player: c.player }); return; }
      c.x = c.px = to.x; c.y = c.py = to.y; c.z = c.pz = to.z; c.grounded = true; c.vx = 0; c.vy = 0; c.vz = 0; c.fallFrom = to.z;
      c.h = Math.atan2(to.y - car.y, to.x - car.x);
      c.car = -1;
      if (car.driver === c.id) car.driver = -1;
      this.events.push({ t: 'door', x: c.x, y: c.y, z: c.z });
      return;
    }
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
      car.npc = false; car.drive = null; car.cop = null; car.svc = null; car.siren = false;
    }
  }

  private tryEnter(c: Char) {
    let best: Car | null = null, bd = 1.2;
    for (const car of this.cars) {
      if (car.dead || car.sinkT > 0 || car.over) continue;
      // (a boat lies below the quay it is moored at: it is reached from above, a long step down)
      const boat = CARS[car.type].boat && car.wet;
      if (boat ? c.z - car.z < -0.8 || c.z - car.z > 2.6 : Math.abs(car.z - c.z) > 0.8) continue;
      const d = this.distToCar(car, c.x, c.y) - (boat ? 0.5 : 0);
      // not one on the far side of a fence or a wall, however close
      if (d < bd && !this.world.edgeBlocks(c.x, c.y, car.x, car.y, c.z, MOVER_CHAR)) { bd = d; best = car; }
    }
    if (!best) return;
    if (CARS[best.type].boat && best.wet) {
      // no door to walk round to: hop down into it, if nobody is at the helm
      const at = best.driver >= 0 ? this.charMap.get(best.driver) : undefined;
      if (!(at && !at.dead) && this.enterCar(c, best)) this.events.push({ t: 'door', x: best.x, y: best.y, z: best.z });
      return;
    }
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
    // an ambulance patches up whoever takes it, the once
    if (car.type === CAR_AMBULANCE && !car.used && c.kind === KIND_PLAYER && c.hp < 100) { car.used = true; c.hp = Math.min(100, c.hp + 40); if (c.player >= 0) this.events.push({ t: 'msg', text: 'PATCHED UP', player: c.player }); }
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
  // ---------------------------------------------------------------- a car against the solid world
  // See docs/PHYSICS.md part 4. The body is the drawn rectangle with its corners rounded by
  // CAR_ROUND. Each cell of the world under it is open, or solid over a rectangle; contacts
  // with those rectangles and with thin edges are found exactly and then resolved by pushing
  // the car out, never by refusing the move.

  // The window of cells being looked at, and for each: 0 not looked at yet, 1 open, 2 solid all over, 3 solid over part (cRect).
  private cgx = 0; private cgy = 0; private cw = 0; private chh = 0;
  private cState = new Uint8Array(400);
  private cRect = new Float32Array(1600);
  // the car being tested: height, whether it stands on level ground (the quick case), and its centreline
  private cZ = 0; private cFlat = false; private cAir = false; private cRx = 0; private cRy = 0; private cUx = 0; private cUy = 0; private cSpan = 0; private cSlope = false;
  private cHit: Hit = newHit(); private tHit: Hit = newHit();
  /** Set by carContact when it broke a rail or fence, and by resolveCar: the hardest closing speed met. */
  private cBroke = 0; private cImpact = 0;
  /** How high a step the body being tested can mount. */
  private cStep = CAR_STEP + 0.1;

  /**
   * What one cell is to the car being tested. A car's wheels climb a step of CAR_STEP, so a
   * cell is a wall where it stands more than that above the ground the car is on beside it
   * (not above the car's own middle: a car on a kerb or a ramp must not see a wall as a step).
   */
  private cellState(cx: number, cy: number): number {
    const lx = cx - this.cgx, ly = cy - this.cgy;
    if (lx < 0 || ly < 0 || lx >= this.cw || ly >= this.chh) return 1;
    const i = ly * this.cw + lx;
    let st = this.cState[i];
    if (st) return st;
    const w = this.world, z = this.cZ;
    // the ground the car stands on next to this cell: under the nearest point of its centreline
    let ref = z;
    if (!this.cFlat && !this.cAir) {
      const t = clamp((cx + 0.5 - this.cRx) * this.cUx + (cy + 0.5 - this.cRy) * this.cUy, 0, this.cSpan);
      const px = this.cRx + this.cUx * t, py = this.cRy + this.cUy * t;
      const g = w.stackTop(px, py, z + this.cStep);
      const sloped = this.cSlope || isRamp(w.hitShape);
      // Higher ground under that part of the car (a kerb it is mounting, a slope it is climbing)
      // is what that part stands on. Lower ground counts only on a slope: off a ledge the body
      // overhangs, rigid, at the height of its middle.
      if (g > z) { if (g <= z + this.cStep + Math.abs(t - this.cSpan / 2) * 1.05) ref = g; }
      else if (sloped) ref = g;
    }
    const lim = ref + this.cStep;
    const top = w.stackTop(cx + 0.5, cy + 0.5, lim);
    const sh = w.hitShape, l = w.hitL;
    if (l < 0 || !isRamp(sh)) st = top > lim + 1e-4 ? 2 : 1;
    else {
      // a slope: solid from where it passes the limit to its high end
      const full = sh <= Shape.RampW || sh >= Shape.StairN, lo = l + (full || sh <= Shape.LoW ? 0 : 0.5), k = full ? 1 : 0.5;
      const tc = (lim - lo) / k;
      if (tc >= 1 - 1e-4) st = 1;
      else if (tc <= 0) st = 2;
      else {
        st = 3;
        const d = rampDir(sh), j = i * 4;
        this.cRect[j] = d === 1 ? cx + tc : cx; this.cRect[j + 1] = d === 2 ? cy + tc : cy;
        this.cRect[j + 2] = d === 3 ? cx + 1 - tc : cx + 1; this.cRect[j + 3] = d === 0 ? cy + 1 - tc : cy + 1;
      }
    }
    this.cState[i] = st;
    return st;
  }

  /**
   * The deepest contact between a car, at its present pose, and the solid world. Returns how
   * deep (0 if it touches nothing) and leaves the contact in cHit. Rails and light fences in
   * the way are broken when breakSp is 6 or more, and counted in cBroke.
   */
  private carContact(car: Car, breakSp: number): number {
    const def = CARS[car.type], w = this.world;
    const r = Math.min(CAR_ROUND, def.wid / 2 - 0.02);
    const cl = def.len - 2 * r, cwd = def.wid - 2 * r;
    const ac = Math.cos(car.h), as = Math.sin(car.h);
    const ex = Math.abs(ac) * def.len / 2 + Math.abs(as) * def.wid / 2, ey = Math.abs(as) * def.len / 2 + Math.abs(ac) * def.wid / 2;
    const gx0 = Math.floor(car.x - ex), gx1 = Math.floor(car.x + ex), gy0 = Math.floor(car.y - ey), gy1 = Math.floor(car.y + ey);
    // the window is one cell wider all round, for asking about neighbours
    this.cgx = gx0 - 1; this.cgy = gy0 - 1; this.cw = gx1 - gx0 + 3; this.chh = gy1 - gy0 + 3;
    if (this.cw * this.chh > 400) return 0;
    this.cState.fill(0, 0, this.cw * this.chh);
    const z = car.z;
    // wheels climb a kerb; a helicopter's skids climb nothing
    this.cStep = def.heli ? 0.08 : CAR_STEP + 0.1;
    this.cZ = z; this.cAir = !car.grounded;
    const span = def.len / 2 - def.wid / 2;
    this.cRx = car.x - ac * span; this.cRy = car.y - as * span; this.cUx = ac; this.cUy = as; this.cSpan = span * 2;
    // on level ground every part of the car stands at the height of its middle: nothing more to look up
    w.stackTop(car.x, car.y, z + this.cStep);
    this.cSlope = isRamp(w.hitShape);
    this.cFlat = car.grounded && !this.cSlope && Math.abs(car.pitch) < 0.03;
    let best = 0;
    const out = this.cHit, th = this.tHit;
    for (let cy = gy0; cy <= gy1; cy++)
      for (let cx = gx0; cx <= gx1; cx++) {
        const st = this.cellState(cx, cy);
        if (st === 1) continue;
        let x0 = cx, y0 = cy, x1 = cx + 1, y1 = cy + 1;
        if (st === 3) { const j = ((cy - this.cgy) * this.cw + (cx - this.cgx)) * 4; x0 = this.cRect[j]; y0 = this.cRect[j + 1]; x1 = this.cRect[j + 2]; y1 = this.cRect[j + 3]; }
        // a side is open unless it lies on the cell's boundary and the cell beyond is wall too
        let open = 0;
        if (y0 > cy || this.cellState(cx, cy - 1) !== 2) open |= OPEN_N;
        if (x1 < cx + 1 || this.cellState(cx + 1, cy) !== 2) open |= OPEN_E;
        if (y1 < cy + 1 || this.cellState(cx, cy + 1) !== 2) open |= OPEN_S;
        if (x0 > cx || this.cellState(cx - 1, cy) !== 2) open |= OPEN_W;
        if (boxVsRect(car.x, car.y, car.h, cl, cwd, r, x0, y0, x1, y1, open, car.x, car.y, th) && th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
      }
    // thin edges: rails, fences and walls standing on the lines between cells
    const l = Math.floor(z + 0.05);
    for (let pass = 0; pass < 2; pass++) {
      // pass 0: lines of constant x (the east side of cell A-1, B); pass 1: constant y (the south side of cell B, A-1)
      const a0 = pass === 0 ? gx0 + 1 : gy0 + 1, a1 = pass === 0 ? gx1 : gy1, b0 = pass === 0 ? gy0 : gx0, b1 = pass === 0 ? gy1 : gx1;
      for (let A = a0; A <= a1; A++)
        for (let B = b0; B <= b1; B++) {
          const t = pass === 0 ? w.edgeAt(A - 1, B, l, 1) : w.edgeAt(B, A - 1, l, 2);
          if (!w.edgeStops(t, l, z, MOVER_CAR)) continue;
          const eX = w.hitEdge.x, eY = w.hitEdge.y, eL = w.hitEdge.l, eD = w.hitEdge.d;
          // its ends are open unless the same line carries on with another edge
          const before = pass === 0 ? w.edgeAt(A - 1, B - 1, l, 1) : w.edgeAt(B - 1, A - 1, l, 2);
          const after = pass === 0 ? w.edgeAt(A - 1, B + 1, l, 1) : w.edgeAt(B + 1, A - 1, l, 2);
          const endA = !w.edgeStops(before, l, z, MOVER_CAR), endB = !w.edgeStops(after, l, z, MOVER_CAR);
          const open = pass === 0 ? OPEN_W | OPEN_E | (endA ? OPEN_N : 0) | (endB ? OPEN_S : 0) : OPEN_N | OPEN_S | (endA ? OPEN_W : 0) | (endB ? OPEN_E : 0);
          const hit = pass === 0 ? boxVsRect(car.x, car.y, car.h, cl, cwd, r, A, B, A, B + 1, open, car.x, car.y, th) : boxVsRect(car.x, car.y, car.h, cl, cwd, r, B, A, B + 1, A, open, car.x, car.y, th);
          if (!hit) continue;
          if ((t === Edge.Rail || t === Edge.Fence) && breakSp >= 6) { this.breakEdge(eX, eY, eL, eD); this.cBroke++; continue; }
          if (th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
        }
    }
    return best;
  }

  /**
   * Push a car out of anything solid it is in, taking away the speed that was carrying it in.
   * Works on the deepest contact first and looks again, up to six times. Returns how deep it
   * still is afterwards (more than a hair means it is wedged and could not be freed).
   * The hardest closing speed met is left in cImpact. With `turn`, a blow off-centre swings the car.
   */
  private resolveCar(car: Car, breakSp: number, turn: boolean): number {
    const def = CARS[car.type];
    for (let it = 0; it < 6; it++) {
      const d = this.carContact(car, breakSp);
      if (d <= 0.002) return 0;
      const h = this.cHit;
      car.x += h.nx * d; car.y += h.ny * d;
      const vn = car.vx * h.nx + car.vy * h.ny;
      if (vn < 0) {
        if (-vn > this.cImpact) this.cImpact = -vn;
        // a hard hit bounces a little; a slow press does not, so a car held against a wall sits still
        const e = -vn > 1.5 ? 0.25 : 0;
        car.vx -= (1 + e) * vn * h.nx; car.vy -= (1 + e) * vn * h.ny;
        // scraping costs a little speed
        car.vx *= 0.99; car.vy *= 0.99;
        if (turn && -vn > 1 && car.grounded) {
          // where it was struck, relative to its middle: a clipped corner swings the nose away from the wall
          const rx = h.cx - car.x, ry = h.cy - car.y;
          car.w = clamp(car.w + ((rx * h.ny - ry * h.nx) * -vn * 0.45) / (0.3 + def.len * def.len * 0.3), -SPIN_MAX, SPIN_MAX);
        }
      }
    }
    return this.carContact(car, 0);
  }

  /** Is this pose clear of the solid world for this car? */
  carFits(car: Car, x: number, y: number, h: number, z: number): boolean {
    const ox = car.x, oy = car.y, oh = car.h, oz = car.z;
    car.x = x; car.y = y; car.h = h; car.z = z;
    const d = this.carContact(car, 0);
    car.x = ox; car.y = oy; car.h = oh; car.z = oz;
    return d <= 0.02;
  }

  /**
   * Move a car to a new spot because something pushed it (another car, a prop). It goes
   * there and is then pushed back out of any wall, so a shove never leaves it inside one.
   */
  private shiftCar(car: Car, x: number, y: number) {
    const ox = car.x, oy = car.y;
    car.x = x; car.y = y;
    if (this.resolveCar(car, 0, false) > 0.02) { car.x = ox; car.y = oy; }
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
    if (car.dead) {
      car.deadT += DT;
      // a wreck that has been thrown or shoved keeps moving until it comes to rest
      if (car.grounded && car.vx === 0 && car.vy === 0 && car.w === 0) return;
    }
    const def = CARS[car.type];
    if ((car.type === CAR_TANK || def.mount) && !(car.svc && car.svc.state === 'work')) {
      // (a fire engine at work aims its own hose)
      // the turret (or a mounted gun, or a hose) swings towards the driver's aim; with no aim (or nobody aboard) it settles along the hull
      const drvC = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
      const want = drvC && drvC.input.face != null ? drvC.input.face : car.h;
      const rate = def.mount ? def.mount.rate : TURRET_RATE;
      car.turret += clamp(angDiff(want, car.turret), -rate * DT, rate * DT);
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
      if (drv.player >= 0) this.bodyShop(car, drv);
      if (drv.input.horn && car.horn <= 0) {
        car.horn = 0.5; this.events.push({ t: 'horn', x: car.x, y: car.y, z: car.z });
        // an ice-cream van's horn is its jingle: anybody near who is not frightened comes to it
        if (car.type === CAR_ICECREAM) lurePeds(this, car.x, car.y, 12);
      }
      car.sleeping = false; empty = false;
      if (this.cfg.mode === 'tag' && drv.player === this.it) this.damageCar(car, 3.5 * DT, -1);
    } else if (car.npc) { thr = car.thr; steer = car.steer; hb = car.hb; car.sleeping = false; empty = false; }
    else if (car.driver >= 0) car.driver = -1;
    // a boat out of the water goes nowhere under its own power
    if (def.boat && !car.wet && car.grounded) { thr = 0; hb = true; }
    if (car.doorT > 0) car.doorT -= DT;
    car.door += ((car.doorT > 0 ? 1 : 0) - car.door) * 0.3;
    // on its roof: nothing the driver does reaches the road, it grinds to a halt, and before long it burns
    if (car.over) {
      thr = 0; steer = 0; hb = true;
      if (car.grounded) {
        car.vx *= 0.93; car.vy *= 0.93; car.w *= 0.9;
        car.overT += DT;
        if (car.overT > ROOF_FIRE && car.fireT < 0 && !car.dead) { car.fireT = 2.2; if (car.drive) car.drive.panicT = 6; }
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
    if (def.heli) { this.updateHeli(car, def, drv && !drv.dead ? drv : undefined, thr, steer, hb, sp0); return; }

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
      // Boxed in and pushing: the wheel still swings the car a little, as it would while creeping,
      // so a driver can work out of a tight spot. The body is pushed off the wall as it turns.
      const jammed = car.jam > 0 && thr !== 0 && s < 1;
      if (jammed) rate = Math.max(rate, WRIGGLE);
      nh = car.h + clamp(steer, -1, 1) * rate * DT * ((jammed ? thr : vf) >= 0 ? 1 : -1);
      car.vx = fx * vf - fy * vl;
      car.vy = fy * vf + fx * vl;
    }
    // spin from a collision turns the car on top of any steering, and dies away as the tyres bite
    if (car.w !== 0) {
      nh += car.w * DT;
      car.w *= Math.exp(-(car.grounded ? SPIN_DAMP : 0.4) * DT);
      if (Math.abs(car.w) < 0.03) car.w = 0;
    }
    const impact = this.moveCar(car, def, nh, sp0, thr);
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
        car.airT = 0; car.pitchV = 0; car.rollV = 0;
      }
    } else {
      // (lighter than the pull on a person, so a car carries off a ramp instead of dropping like a stone)
      car.vz -= CAR_GRAVITY * DT;
      car.z += car.vz * DT;
      car.airT += DT;
      {
        const r = wrapPi(car.roll), p = wrapPi(car.pitch);
        // a car that is near level and barely turning settles level, nose following its flight;
        // one that has been set tumbling keeps going, slowing only a little
        if (Math.abs(r) < 0.9 && Math.abs(car.rollV) < 2) car.rollV += (-r * 40 - car.rollV * 10) * DT; else car.rollV *= 1 - 0.25 * DT;
        if (Math.abs(p) < 0.9 && Math.abs(car.pitchV) < 2) car.pitchV += ((clamp(car.vz * 0.05, -0.5, 0.4) - p) * 40 - car.pitchV * 10) * DT; else car.pitchV *= 1 - 0.25 * DT;
      }
      car.roll += car.rollV * DT; car.pitch += car.pitchV * DT;
      if (car.z <= gz) {
        const hit = -car.vz;
        car.z = gz; car.grounded = true; car.vz = 0;
        this.land(car, hit);
      }
    }
    if (sp0 > 0.3) this.carProps(car);
    car.wet = waterN === n;
    if (car.grounded && car.wet && !def.boat) {
      car.sinkT = 0.01;
      this.events.push({ t: 'splash', x: car.x, y: car.y, z: car.z });
    }
    if (!drv && !car.npc && Math.hypot(car.vx, car.vy) < 0.02 && car.w === 0 && car.grounded) { car.vx = 0; car.vy = 0; car.sleeping = true; }
  }

  /** Is there a clear line through the air between two points at different heights? */
  los3(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const w = this.world, d = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.3));
    for (let i = 1; i < n; i++) { const t = i / n; if (w.solidAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)) return false; }
    return true;
  }
  /** Out of an officer's reach: in a helicopter off the ground, or in a boat out on the water. Shot at, not grabbed. */
  aloof(c: Char): Car | null {
    const car = c.car >= 0 ? this.carMap.get(c.car) : undefined;
    if (!car || car.dead) return null;
    const def = CARS[car.type];
    return (def.heli && !car.grounded) || (def.boat && car.wet) ? car : null;
  }
  /**
   * Dry ground to step out on to from a boat: the nearest spot within reach of its side that
   * can be stood on, no higher than a quay. Null out on open water.
   */
  landing(car: Car): { x: number; y: number; z: number } | null {
    let best: { x: number; y: number; z: number } | null = null, bd = 2.3;
    const cx = Math.floor(car.x), cy = Math.floor(car.y);
    for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) {
      if (!this.world.inb(x, y)) continue;
      const px = x + 0.5, py = y + 0.5, g = this.world.surface(px, py, car.z + 2.4);
      if (this.world.hitMat === Mat.Water || g < car.z + 0.3 || g > car.z + 2.6) continue;
      const d = this.distToCar(car, px, py);
      if (d < bd && this.canStand(px, py, g) && this.spotClear(px, py, g)) { bd = d; best = { x: px, y: py, z: g }; }
    }
    return best;
  }
  /** The helicopter a character is flying, if they are in one and it is off the ground. */
  flying(c: Char): Car | null {
    const car = c.car >= 0 ? this.carMap.get(c.car) : undefined;
    return car && CARS[car.type].heli && !car.grounded && !car.dead ? car : null;
  }

  /**
   * A body shop: drive in slowly and the car is mended and resprayed. If no officer or police
   * car within 12 blocks has a clear line to it, the driver's stars go too. Each player can use
   * one once in 30 seconds.
   */
  private bodyShop(car: Car, drv: Char) {
    const p = this.players[drv.player];
    if (p.sprayT > 0) { p.sprayT -= DT; return; }
    if ((this.tick + car.id) % 8 !== 0 || car.dead || car.fireT >= 0 || !car.grounded || Math.hypot(car.vx, car.vy) > 3) return;
    for (const zn of this.places('bodyshop')) {
      const q = zn.params!;
      if (car.x < (q.bx0 as number) || car.x > (q.bx1 as number) + 1 || car.y < (q.by0 as number) || car.y > (q.by1 as number) + 1) continue;
      const def = CARS[car.type];
      car.hp = def.hp; car.over = 0;
      if (def.colors.length > 1) { let col = car.color; for (let k = 0; k < 6 && col === car.color; k++) col = this.rng.pick(def.colors); car.color = col; }
      p.sprayT = 30;
      let seen = false;
      if (p.wanted > 0) {
        for (const o of this.chars) if (o.kind === KIND_COP && !o.dead && Math.hypot(o.x - car.x, o.y - car.y) < 12 && this.world.los(o.x, o.y, o.z, car.x, car.y, car.z)) { seen = true; break; }
        if (!seen) for (const o of this.cars) if (o.cop && !o.dead && o !== car && Math.hypot(o.x - car.x, o.y - car.y) < 12 && this.world.los(o.x, o.y, o.z, car.x, car.y, car.z)) { seen = true; break; }
        if (!seen) { p.heat = 0; p.wanted = 0; p.wrecks = 0; p.probT = 0; }
      }
      this.events.push({ t: 'msg', text: seen ? 'RESPRAYED — BUT THEY SAW YOU' : p.wanted === 0 ? 'RESPRAYED' : 'RESPRAYED', player: p.idx });
      this.events.push({ t: 'door', x: car.x, y: car.y, z: car.z });
      return;
    }
  }

  // ---------------------------------------------------------------- helicopters
  /** The ground under a helicopter: the highest surface beneath its body that it is not below. */
  heliGround(car: Car, def: CarDef, from = car.z): number {
    // (looked for from where it was before this tick's fall, so a fast drop cannot pass through the ground between looks)
    const w = this.world, c = Math.cos(car.h), s = Math.sin(car.h), zt = from + 0.1;
    let g = 0, water = 0;
    for (const [lx, ly] of [[0, 0], [def.len * 0.3, 0], [-def.len * 0.3, 0], [0, def.wid * 0.4], [0, -def.wid * 0.4]]) {
      const h = w.surface(car.x + c * lx - s * ly, car.y + s * lx + c * ly, zt);
      if (w.hitMat === Mat.Water) water++;
      if (h <= zt && h > g) g = h;
    }
    this.heliWater = water >= 4;
    return g;
  }
  private heliWater = false;

  /**
   * One tick of a helicopter. With somebody at the controls the rotor winds up, and at speed
   * it lifts: handbrake climbs, special sinks, neither holds the height. Throttle pushes it
   * along its heading and steering swings it round, at a standstill too. Left alone in the
   * air it winds down and settles; wrecked, it falls.
   */
  private updateHeli(car: Car, def: CarDef, drv: Char | undefined, thr: number, steer: number, hb: boolean, sp0: number) {
    const w = this.world;
    const manned = !!drv && !car.dead && drv.door !== 5;
    car.rotor = clamp(car.rotor + (car.dead ? -DT / 0.9 : manned ? DT / HELI.spinUp : -DT / HELI.spinDown), 0, 1);
    const lift = car.rotor >= 0.98 && manned;
    const up = lift && hb, down = lift && drv!.input.special;
    const g = this.heliGround(car, def);
    const z0 = car.z;
    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    let vf = car.vx * fx + car.vy * fy, vl = -car.vx * fy + car.vy * fx;
    let nh = car.h;
    if (car.grounded) {
      // on its skids: it does not roll, and only a pull on the collective takes it off
      vf *= 0.8; vl *= 0.8; car.w *= 0.8;
      if (Math.abs(vf) + Math.abs(vl) < 0.05) { vf = 0; vl = 0; }
      car.vz = 0;
      if (g < car.z - 0.25) car.grounded = false;          // what it stood on has gone
      else { car.z = g; if (up) { car.grounded = false; car.vz = 1.2; car.airT = 0; } }
      car.pitch *= 0.8; car.roll *= 0.8;
    }
    if (!car.grounded) {
      car.airT += DT;
      if (lift) {
        const want = up ? HELI.climb : down ? -HELI.sink : 0;
        car.vz += clamp(want - car.vz, -HELI.vacc * DT, HELI.vacc * DT);
        // forward and back along the nose (backing up is slower); sideways drift bleeds away
        const top = thr >= 0 ? def.max : def.max * 0.5;
        vf += clamp(thr * top - vf, -def.brake * DT, def.accel * DT);
        vl *= Math.exp(-2.4 * DT);
        nh = car.h + clamp(steer, -1, 1) * def.turn * DT;
      } else {
        // no lift: a turning rotor lets it down gently, a stopped one not at all
        car.vz -= CAR_GRAVITY * (1 - car.rotor * 0.6) * DT;
        const floor = car.dead ? -14 : -(2.2 + (1 - car.rotor) * 9);
        if (car.vz < floor) car.vz = floor;
        vf *= Math.exp(-0.5 * DT); vl *= Math.exp(-0.5 * DT);
        if (car.dead) nh = car.h + car.w * DT; // a wreck spins as it falls
      }
      car.z += car.vz * DT;
      // nothing flies through a deck above it, or out of the top of the world
      const roof = Math.min(w.ceiling(car.x, car.y, car.z) - def.hgt - 0.05, w.lv + 1.5);
      if (car.z > roof) { car.z = roof; if (car.vz > 0) car.vz = 0; }
      // nose down to go forward, banked into a turn: for the look of it only
      car.pitch += (clamp(-vf * 0.028, -0.3, 0.2) - car.pitch) * 0.12;
      car.roll += (clamp(steer, -1, 1) * 0.3 * Math.min(1, Math.abs(vf) / 4) - car.roll) * 0.1;
    }
    car.vx = fx * vf - fy * vl; car.vy = fy * vf + fx * vl;
    const impact = this.moveCar(car, def, nh, sp0, 0);
    if (impact > 1.5 && !car.dead) {
      // rotors and tail do not take knocks well
      this.damageCar(car, 8 + (impact - 1.5) * 10, -1, true);
      this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: impact });
    }
    // touching down
    if (!car.grounded) {
      const g2 = this.heliGround(car, def, Math.max(z0, car.z));
      if (car.z <= g2 && car.vz <= 0) {
        const hit = -car.vz, slide = Math.hypot(car.vx, car.vy);
        car.z = g2; car.grounded = true; car.vz = 0; car.airT = 0;
        if (car.dead) {
          // a wreck coming down from any height goes up again where it lands
          if (hit > 5 && car.over === 0) { car.over = 1; this.explode(car.x, car.y, car.z + 0.3, 2.3, 80, this.time - car.lastByT < 12 ? car.lastBy : -1, 'carexp', car.id); }
        } else if (hit > HELI.hardLanding || slide > 5) {
          this.damageCar(car, Math.max(0, hit - HELI.hardLanding) * 16 + Math.max(0, slide - 5) * 8, -1, true);
          this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: Math.max(hit, slide) });
        }
        if (this.heliWater) { car.sinkT = 0.01; this.events.push({ t: 'splash', x: car.x, y: car.y, z: car.z }); }
      }
    }
    // The blades, low down, are no place to stand. (Landed, they are over everyone's head.)
    if (car.rotor > 0.9 && !car.grounded && !car.dead) {
      const by = this.driverPlayer(car);
      for (const o of this.chars) {
        // (only somebody standing there: a pilot who has just jumped falls clear of them)
        if (o.dead || o.car >= 0 || !o.grounded || Math.abs(o.x - car.x) > 1.4 || Math.abs(o.y - car.y) > 1.4) continue;
        // their head is at about 0.8 above their feet; the blades are at the top of the machine
        const blade = car.z + def.hgt;
        if (blade < o.z + 0.2 || blade > o.z + 1.0 || Math.hypot(o.x - car.x, o.y - car.y) > 1.3) continue;
        this.hurt(o, 140 * DT, by, 'roadkill');
        const a = Math.atan2(o.y - car.y, o.x - car.x); o.vx += Math.cos(a) * 12 * DT; o.vy += Math.sin(a) * 12 * DT;
      }
    }
    if (car.grounded && !manned && car.rotor === 0 && car.vx === 0 && car.vy === 0 && !car.dead) car.sleeping = true;
    if (car.dead && car.grounded) { car.vx = 0; car.vy = 0; car.w = 0; }
  }

  /**
   * The nose gun. It fires where the pilot aims (straight ahead with no aim), and tips down
   * at whatever enemy lies nearest that line: anybody on foot who is armed against the pilot,
   * or a car a player is driving. With nobody there it rakes the ground ahead.
   */
  private fireHeli(c: Char, car: Car, def: CarDef) {
    if (car.cd > 0 || car.mg <= 0 || car.rotor < 0.5) return;
    car.cd = 0.085; car.mg--;
    const aim = c.input.face ?? car.h;
    const oz = car.z + 0.3;
    const ox = car.x + Math.cos(car.h) * (def.len * 0.45), oy = car.y + Math.sin(car.h) * (def.len * 0.45);
    let best: { x: number; y: number; z: number; vx: number; vy: number } | null = null, bs = 1e9, th = 0.45;
    const tryT = (t: { x: number; y: number; z: number; vx: number; vy: number }, lift: number, weight: number) => {
      const d = Math.hypot(t.x - ox, t.y - oy);
      if (d < 0.8 || d > 16 || t.z > car.z + 1) return;
      const off = Math.abs(angDiff(Math.atan2(t.y - oy, t.x - ox), aim));
      // the nearer the target, the wider the cone that still counts as aimed at it
      if (off > 0.2 + 1.2 / d) return;
      const sc = off * 10 + d * 0.3 + weight;
      if (sc < bs) { bs = sc; best = t; th = lift; }
    };
    for (const o of this.chars) { if (o.dead || o.car >= 0 || o.id === c.id || o.invisT > 0 || o.kind === KIND_PED) continue; tryT(o, 0.45, o.kind === KIND_PLAYER ? 0 : 1); }
    for (const o of this.cars) { if (o.dead || o === car || o.sinkT > 0 || this.driverPlayer(o) < 0) continue; tryT(o, 0.3, 0.5); }
    let ang = aim, slope: number;
    const sp = 26;
    if (best) {
      const b = best as { x: number; y: number; z: number; vx: number; vy: number };
      const d = Math.hypot(b.x - ox, b.y - oy), t = d / sp;
      const tx = b.x + b.vx * t, ty = b.y + b.vy * t;
      ang = Math.atan2(ty - oy, tx - ox);
      slope = (b.z + th - oz) / Math.max(0.5, Math.hypot(tx - ox, ty - oy));
    } else {
      // the ground seven blocks out along the aim
      const gx = ox + Math.cos(aim) * 7, gy = oy + Math.sin(aim) * 7;
      slope = (Math.min(car.z, this.world.surface(gx, gy, car.z + 0.5)) + 0.2 - oz) / 7;
    }
    slope = clamp(slope, -4, 0.4);
    const life = Math.min(1.2, (18 * Math.sqrt(1 + slope * slope)) / sp);
    const p = this.addProj(PK_BULLET, ox, oy, oz, ang + (this.rng.next() - 0.5) * 0.07, sp, life, 11, c.player, c.id, car.id, slope * sp);
    p.vx += car.vx * 0.4; p.vy += car.vy * 0.4;
    if (car.mg % 2 === 0) { this.events.push({ t: 'shot', x: ox, y: oy, z: oz, wp: Wp.SMG, h: ang }); scarePeds(this, car.x, car.y, 8, c.player); }
  }

  /**
   * Carry a car (or a helicopter) across the ground plan for one tick, towards heading nh.
   * It goes forward in parts small enough that nothing is skipped over, and after each part
   * is pushed out of anything solid it has run into. Returns the hardest closing speed met.
   */
  private moveCar(car: Car, def: CarDef, nh: number, sp0: number, thr: number): number {
    const dx = car.vx * DT, dy = car.vy * DT, dh = angDiff(nh, car.h);
    let impact = 0;
    this.cImpact = 0; this.cBroke = 0;
    if (sp0 > 3 && this.smashGlass(car, car.x + dx, car.y + dy, nh)) {
      car.vx *= 0.85; car.vy *= 0.85;
      this.damageCar(car, 4, -1, true);
    }
    const parts = Math.max(1, Math.min(4, Math.ceil(Math.max(Math.hypot(dx, dy), Math.abs(dh) * def.len * 0.5) / 0.12)));
    for (let k = 0; k < parts; k++) {
      const px = car.x, py = car.y, ph = car.h;
      car.x += dx / parts; car.y += dy / parts; car.h += dh / parts;
      if (this.resolveCar(car, sp0, true) > 0.02) {
        // wedged: it cannot be where this part of the move put it, so it stays where it was
        car.x = px; car.y = py; car.h = ph;
        this.cImpact = Math.max(this.cImpact, Math.hypot(car.vx, car.vy));
        car.vx *= -0.2; car.vy *= -0.2; car.w = 0;
        break;
      }
    }
    impact = this.cImpact;
    if (this.cBroke) { car.vx *= 0.8; car.vy *= 0.8; this.damageCar(car, 6 * this.cBroke, -1, true); }
    // pressed against something: remembered for a moment, so the wheel can still swing the car (see the steering above)
    car.jam = impact > 0.05 || (thr !== 0 && Math.hypot(car.vx, car.vy) < 0.4 && sp0 < 0.6) ? 6 : Math.max(0, car.jam - 1);
    return impact;
  }

  /**
   * A car comes down. Near enough level and it drives on. On its side it slams back on to its wheels, damaged and
   * slowed. Past that it is on its roof. A bike that lands any way but upright loses its rider.
   */
  private land(car: Car, hit: number) {
    const def = CARS[car.type];
    const r = wrapPi(car.roll), p = wrapPi(car.pitch);
    car.rollV = 0; car.pitchV = 0; car.airT = 0;
    if (car.over) { car.roll = r; car.pitch = p; return; } // already wrecked: it just bounces
    const clean = Math.abs(r) < LAND_ROLL && Math.abs(p) < LAND_PITCH;
    if (clean) {
      car.roll = r; car.pitch = p;
      // (a bike takes a hard landing on its wheels; only a really big drop throws the rider)
      if (hit > 6.5) { if (hit > 9.5) this.spill(car, hit - 4, -1); this.damageCar(car, (hit - 6.5) * 7, -1, true); this.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: hit }); }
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
    if ((bike || CARS[car.type].open) && !ram) {
      // the rider is in the open: what hits the bike hits them
      const drv = car.driver >= 0 ? this.charMap.get(car.driver) : undefined;
      if (drv && !drv.dead) {
        this.hurt(drv, dmg * (bike ? 1.5 : 1), by, 'shot');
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
    // an officer knocked off a police bike gets up and carries on after you on foot
    if (!v && car.cop && car.cop.crew > 0) { copDeploy(this, car); car.cop = null; car.siren = false; }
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
    if (car.type === CAR_TANKER) {
      // a tanker goes up with twice the blast and leaves the road burning along its length
      this.explode(car.x, car.y, car.z + 0.3, 4.4, 180, by, 'carexp', car.id);
      const c0 = Math.cos(car.h), s0 = Math.sin(car.h);
      for (let k = -3; k <= 3; k++) { const fx2 = car.x + c0 * k * 1.1 + this.rng.range(-0.5, 0.5), fy2 = car.y + s0 * k * 1.1 + this.rng.range(-0.5, 0.5); const g = this.world.surface(fx2, fy2, car.z + 0.5); if (Math.abs(g - car.z) < 0.6 && this.world.hitMat !== Mat.Water) this.ignite(fx2, fy2, g, by); }
    } else this.explode(car.x, car.y, car.z + 0.3, 2.6, 125, by, 'carexp', car.id);
    if (car.type === CAR_ARMOURED) {
      // what it was carrying is thrown out on to the road
      const loot = [PT.Armor, PT.Double, Wp.Rocket, Wp.SMG];
      for (let k = 0; k < loot.length; k++) {
        const a = (k / loot.length) * Math.PI * 2 + 0.6, x = car.x + Math.cos(a) * 1.6, y = car.y + Math.sin(a) * 1.6, g = this.world.surface(x, y, car.z + 0.5);
        if (Math.abs(g - car.z) > 0.6 || this.world.hitMat === Mat.Water) continue;
        this.pickups.push({ id: this.nextId++, x, y, z: g, type: loot[k], active: true, at: this.time + 45, temp: true, amount: loot[k] === Wp.Rocket ? 5 : loot[k] === Wp.SMG ? 90 : 0 });
      }
      if (by >= 0) this.addPoints(this.players[by], 4000);
    }
    // the wreck itself is kicked off the ground and sent turning by its own blast
    if (car.grounded && car.sinkT <= 0 && CARS[car.type].mass < 3) {
      car.grounded = false; car.airT = 0; car.vz = this.rng.range(2.6, 4.2);
      car.w = this.rng.range(-3, 3); car.rollV = this.rng.range(-2.5, 2.5); car.pitchV = this.rng.range(-1.5, 1.5);
    }
    car.sleeping = false;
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
      else if (def.cls === PC_PUSH) {
        // loose things are thrown: away from the blast and up, the lighter the further
        const a = Math.atan2(p.y - y, p.x - x), k = 1 - d / r, f = k * 6 / Math.max(0.3, def.mass * 3);
        p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f;
        if (k > 0.25) p.vz = Math.max(p.vz, Math.min(7, (k * 8) / Math.max(0.5, Math.sqrt(def.mass * 4))));
        p.by = by;
      }
    });
    for (const c of this.chars) {
      // (the dead are thrown too, for a while after they fall)
      if (c.car >= 0 || (c.dead && c.deadT > 20)) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d > r || Math.abs(c.z - z) > 1.7) continue;
      if (d > 1 && this.world.raycast(x, y, c.x, c.y, Math.max(z, c.z + 0.5)) < 1) continue;
      const f = Math.max(0.25, 1 - d / r);
      const a = Math.atan2(c.y - y, c.x - x);
      c.vx += Math.cos(a) * 5 * f; c.vy += Math.sin(a) * 5 * f;
      // close enough and they leave the ground: thrown, to land where the blast sends them
      if (f > 0.35 && c.climb === 0 && c.invulnT <= 0) { c.vz = Math.max(c.vz, 2 + 4.5 * f); if (c.grounded) { c.grounded = false; c.fallFrom = c.z; } }
      if (c.dead) continue;
      c.stunT = Math.max(c.stunT, 0.5);
      this.hurt(c, dmg * f, by, cause);
    }
    for (const car of this.cars) {
      // (wrecks are thrown about as well; they just take no more damage)
      if (car.id === srcCar || car.sinkT > 0) continue;
      const d = Math.hypot(car.x - x, car.y - y);
      const rr = r + 0.7;
      if (d > rr || Math.abs(car.z - z) > 1.7) continue;
      const f = 1 - d / rr;
      const a = Math.atan2(car.y - y, car.x - x);
      const m = CARS[car.type].mass;
      car.vx += (Math.cos(a) * 6 * f) / m; car.vy += (Math.sin(a) * 6 * f) / m;
      car.sleeping = false;
      // a close blast throws anything lighter than a truck into the air, turning over away from it
      if (f > 0.3 && m < 3 && car.grounded) {
        const ch = Math.cos(car.h), sh = Math.sin(car.h);
        const side = Math.cos(a) * -sh + Math.sin(a) * ch, fwd = Math.cos(a) * ch + Math.sin(a) * sh;
        car.grounded = false; car.vz = Math.max(car.vz, (8 * f) / Math.sqrt(m));
        car.airT = 0;
        car.rollV = (side * 8 * f) / Math.sqrt(m); car.pitchV = (-fwd * 6 * f) / Math.sqrt(m);
      }
      if (car.dead) continue;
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
      const nb = this.carsNear(a.x, a.y, da.len / 2 + 2.6, this.nearV);
      for (let j = 0; j < nb; j++) {
        const b = this.nearV[j];
        if (b.id <= a.id || b.dead || b.sinkT > 0) continue; // each pair once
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
        this.shiftCar(a, ax, ay);
        const bx = b.x - nx * bestO * tb, by = b.y - ny * bestO * tb;
        this.shiftCar(b, bx, by);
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
      const nn = this.charsNear(car.x, car.y, reach + 0.8, this.nearC);
      for (let q = 0; q < nn; q++) {
        const c = this.nearC[q];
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
          // City traffic and police are not trying to kill: at town speeds they knock people
          // down and hurt them, and only a fast hit is fatal. A car a player is driving is a weapon.
          const k = def.bike === 2 ? 0.3 : def.bike ? 0.7 : 1;
          this.hurt(c, car.npc ? (heavy && appr > 4.5 ? 999 : Math.max(4, (appr - 2) * 18 * k)) : heavy ? 999 : appr * 24 * k, by, 'roadkill');
          // the driver stops dead, shaken (it used to send them speeding off in a panic, into the next person)
          if (car.npc && car.drive && !car.cop) { car.drive.haltT = 1.6; car.drive.panicT = 0; }
        } else {
          // shoved aside, but never through a wall, fence or rail
          const px = c.x + nx * pen, py = c.y + ny * pen;
          if (this.canMove(c, px, py)) { c.x = px; c.y = py; }
          // walking into the side of a car gets nobody anywhere: slide round it, as round a bench
          this.slideRound(c, nx, ny);
        }
      }
    }
  }

  // ---------------------------------------------------------------- damage & death
  hurt(c: Char, dmg: number, by: number, cause: string) {
    if (c.dead || c.invulnT > 0) return;
    if (by >= 0 && by !== c.player) { c.lastBy = by; c.lastByT = this.time; }
    if (by >= 0 && c.kind !== KIND_PLAYER) this.players[by].heat += c.kind === KIND_COP ? dmg * 0.5 : dmg * 0.12;
    if (c.kind !== KIND_PLAYER && c.ai) pedHurt(this, c, by);
    if (c.armor > 0 && cause !== 'fall' && cause !== 'water') { const a = Math.min(c.armor, dmg); c.armor -= a; dmg -= a; }
    c.hp -= dmg;
    if (c.hp <= 0) this.kill(c, by, cause);
  }

  /** Somebody from the city who was down is brought round by a medic: on their feet again, shaken, with a little health. */
  revive(c: Char) {
    if (!c.dead || c.kind !== KIND_PED) return;
    c.dead = false; c.deadT = 0; c.hp = 20; c.stunT = 1.1; c.burnT = 0; c.vx = 0; c.vy = 0; c.px = c.x; c.py = c.y; c.pz = c.z;
    if (c.ai) { c.ai.claim = null; c.ai.mode = c.ai.post ? 'post' : 'walk'; c.ai.tx = Math.floor(c.x) + 0.5; c.ai.ty = Math.floor(c.y) + 0.5; c.ai.cross = 0; c.ai.follow = null; c.ai.target = -1; }
    this.events.push({ t: 'revive', x: c.x, y: c.y, z: c.z });
  }

  /** The water cannon on a fire engine lets go one puff of its jet along the way it is pointing. */
  spray(car: Car, by: number, owner: number) {
    const def = CARS[car.type], fx = Math.cos(car.h), fy = Math.sin(car.h), tx = Math.cos(car.turret), ty = Math.sin(car.turret);
    const ox = car.x + fx * def.len * 0.1 + tx * 0.6, oy = car.y + fy * def.len * 0.1 + ty * 0.6;
    const p = this.addProj(PK_WATER, ox, oy, car.z + 0.7, car.turret + (this.rng.next() - 0.5) * 0.09, 13, 0.55, 0, by, owner, car.id);
    p.hit = [];
  }

  kill(c: Char, by: number, cause: string) {
    if (c.dead) return;
    c.dead = true; c.deadT = 0; c.hp = 0; c.burnT = 0;
    if (c.car >= 0) { const car = this.carMap.get(c.car); if (car && car.driver === c.id) car.driver = -1; c.car = -1; }
    this.events.push({ t: 'blood', x: c.x, y: c.y, z: c.z });
    if ((by === -1 || by === c.player) && c.lastBy >= 0 && c.lastBy !== c.player && this.time - c.lastByT < 4) by = c.lastBy;
    scarePeds(this, c.x, c.y, 6, by >= 0 && by !== c.player ? by : -1);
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
    vp.dx = c.x; vp.dy = c.y; vp.dcause = cause;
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

  /**
   * Arrested by police. The officer drags the player out of whatever they are driving and
   * puts them face down on the ground, then stands over them at pistol point for ARREST_T
   * seconds. After that they are taken away, which counts as a death with no killer.
   * Nothing vanishes: the car stays where it stopped, door open.
   */
  bust(p: Player, copId = -1) {
    const c = this.playerChar(p);
    if (!c || c.arrestT > 0) return;
    const cop = this.charMap.get(copId);
    const car = this.charCar(c);
    if (car) {
      // out through the door on the officer's side
      const side = cop && (cop.x - car.x) * -Math.sin(car.h) + (cop.y - car.y) * Math.cos(car.h) < 0 ? -1 : 1;
      this.throwOut(car, cop ?? c, CARS[car.type].bike || CARS[car.type].heli ? 0 : side);
      if (c.car >= 0) { c.car = -1; if (car.driver === c.id) car.driver = -1; } // (nobody was at the wheel to throw out: a passenger, one day)
      car.holdT = 1; car.vx *= 0.3; car.vy *= 0.3;
      if (!CARS[car.type].bike && !CARS[car.type].heli) { car.doorSide = side; car.doorT = ARREST_T; }
    }
    c.arrestT = ARREST_T; c.arrestBy = cop ? cop.id : -1;
    c.stunT = ARREST_T + 0.3; c.vx = 0; c.vy = 0; c.door = 0; c.lockId = -1; c.candId = -1; c.rollT = 0; c.burnT = 0;
    this.events.push({ t: 'msg', text: 'BUSTED', player: p.idx });
  }

  /** The end of an arrest: the player is taken away. */
  private takeAway(c: Char) {
    const p = this.players[c.player];
    c.arrestT = 0;
    c.dead = true; c.deadT = 99;
    this.onPlayerKilled(p, c, -2, 'busted');
    p.respawnT = 1.4; // they have already sat out the arrest
  }

  // ---------------------------------------------------------------- projectiles & hazards
  private projHit(p: Proj): boolean {
    const w = this.world;
    if (w.solidAt(p.x, p.y, p.z)) {
      if (p.k !== PK_FLAME) this.breakGlass(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
      if (p.k === PK_BULLET) this.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
      return true;
    }
    if (p.k !== PK_FLAME && p.k !== PK_WATER && this.projProps(p)) return true;
    for (const c of this.chars) {
      if (c.dead || c.car >= 0 || c.id === p.src) continue;
      if (Math.abs(c.x - p.x) > 0.6 || Math.abs(c.y - p.y) > 0.6) continue;
      if (Math.abs(c.z + 0.45 - p.z) > 0.75) continue;
      const rr = p.k === PK_FLAME ? 0.5 : 0.3;
      if (Math.hypot(c.x - p.x, c.y - p.y) > rr) continue;
      if (p.k === PK_WATER) {
        // knocked off their feet and pushed along, and put out if they were burning: no harm done
        if (p.hit!.includes(c.id)) continue;
        p.hit!.push(c.id);
        const sp = Math.hypot(p.vx, p.vy) || 1;
        c.vx += (p.vx / sp) * 5.5; c.vy += (p.vy / sp) * 5.5;
        c.stunT = Math.max(c.stunT, 0.9); c.burnT = 0;
        c.lastBy = p.by; c.lastByT = this.time; // someone washed into the water or off a roof is the hose's kill
        continue;
      }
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
      if (!this.pointInCar(car, p.x, p.y, p.k === PK_FLAME || p.k === PK_WATER ? 0.3 : 0.05)) continue;
      if (p.k === PK_WATER) {
        // shoved by the jet, and a car on fire is put out with a sliver of health left
        if (p.hit!.includes(-car.id - 1)) continue;
        p.hit!.push(-car.id - 1);
        const m = CARS[car.type].mass, sp = Math.hypot(p.vx, p.vy) || 1;
        car.vx += (p.vx / sp) * 0.9 / m; car.vy += (p.vy / sp) * 0.9 / m; car.sleeping = false;
        if (car.fireT >= 0) { car.fireT = -1; car.hp = Math.max(car.hp, 6); car.over = 0; }
        if (CARS[car.type].bike) this.spill(car, 0, p.by);
        continue;
      }
      if (p.k === PK_FLAME) {
        if (p.hit!.includes(car.id)) continue;
        p.hit!.push(car.id);
        this.damageCar(car, 2.4, p.by);
        continue;
      }
      if (p.k === PK_BULLET) {
        // (armour plate lets only a share of a bullet through)
        this.damageCar(car, p.dmg * 0.55 * (CARS[car.type].armor ?? 1), p.by);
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
        if (p.k === PK_FLAME) { p.vx *= 0.955; p.vy *= 0.955; p.vz *= 0.955; }
        if (p.k === PK_WATER) {
          // the jet falls to the ground as it goes, and puts out any fire it passes over
          p.vz -= 6 * DT;
          if (this.fires.length && this.tick % 3 === 0) this.fires = this.fires.filter(f => Math.hypot(f.x - p.x, f.y - p.y) > f.r + 0.4 || Math.abs(f.z - p.z) > 1.2);
        }
        const dist = Math.hypot(p.vx, p.vy) * DT;
        const n = Math.max(1, Math.ceil(dist / 0.22));
        for (let i = 0; i < n && !dead; i++) {
          const ox = p.x, oy = p.y;
          p.x += (p.vx * DT) / n; p.y += (p.vy * DT) / n;
          if (p.k !== PK_SHELL) p.z += (p.vz * DT) / n; // shots aimed up or down
          if (p.k === PK_WATER && p.z < this.world.surface(p.x, p.y, p.z + 0.6) + 0.1) { dead = true; break; }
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
      if (p.st === 0 && (p.vx !== 0 || p.vy !== 0 || p.vz !== 0)) {
        const nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
        const zt = p.z + 0.4, pr = Math.min(PROPS[p.type].r, 0.45);
        // its whole round body against the world, not just its middle, so it stops at a wall instead of half inside it
        if (!this.roundBlocked(nx, p.y, pr, zt, p.x, p.y) && !w.edgeBlocks(p.x, p.y, nx, p.y, p.z, MOVER_CAR)) p.x = nx; else p.vx *= -0.3;
        if (!this.roundBlocked(p.x, ny, pr, zt, p.x, p.y) && !w.edgeBlocks(p.x, p.y, p.x, ny, p.z, MOVER_CAR)) p.y = ny; else p.vy *= -0.3;
        const g = w.surface(p.x, p.y, zt);
        // thrown, or off a ledge: it flies and comes down
        const air = p.z > g + 0.01 || p.vz > 0;
        if (air) {
          p.vz -= 15 * DT; p.z += p.vz * DT;
          if (p.z <= g) { p.z = g; if (p.vz < -5) this.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: 3 }); p.vz = 0; }
        }
        if (w.hitMat === Mat.Water && p.z <= g + 0.01) { p.st = 2; p.t = 120; this.events.push({ t: 'prop', id: p.id, st: 2, x: p.x, y: p.y, z: p.z }); this.events.push({ t: 'splash', x: p.x, y: p.y, z: p.z }); continue; }
        const k = Math.exp(-(air ? 0.3 : 3.2) * DT);
        p.vx *= k; p.vy *= k;
        if (!air && Math.abs(p.vx) + Math.abs(p.vy) < 0.05) { p.vx = 0; p.vy = 0; }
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
        p.st = 0; p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; p.vz = 0; p.fuse = 0; p.moved = true;
        this.bucket(p);
        this.events.push({ t: 'prop', id: p.id, st: 0, x: p.x, y: p.y, z: p.z });
      }
    }
  }

  /**
   * Would a round body of radius r at (x, y) be in a wall? A cell is a wall where its surface
   * is above zt. Cells it already overlaps where it is now (fx, fy) do not count, so a body
   * that has ended up touching one can always move away.
   */
  private roundBlocked(x: number, y: number, r: number, zt: number, fx: number, fy: number): boolean {
    const w = this.world;
    const gx0 = Math.floor(x - r), gx1 = Math.floor(x + r), gy0 = Math.floor(y - r), gy1 = Math.floor(y + r);
    for (let cy = gy0; cy <= gy1; cy++)
      for (let cx = gx0; cx <= gx1; cx++) {
        const qx = x < cx ? cx : x > cx + 1 ? cx + 1 : x, qy = y < cy ? cy : y > cy + 1 ? cy + 1 : y;
        const d1 = Math.hypot(x - qx, y - qy);
        if (d1 >= r - 1e-4) continue;
        if (w.surface(qx + (cx + 0.5 - qx) * 0.02, qy + (cy + 0.5 - qy) * 0.02, zt) <= zt) continue;
        const px = fx < cx ? cx : fx > cx + 1 ? cx + 1 : fx, py = fy < cy ? cy : fy > cy + 1 ? cy + 1 : fy;
        if (d1 < Math.hypot(fx - px, fy - py) - 1e-7) return true;
      }
    return false;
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
        this.shiftCar(car, px, py);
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
    const near = this.nearC;
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i];
      if (!solid(a)) continue;
      const n = this.charsNear(a.x, a.y, 1.2, near);
      for (let j = 0; j < n; j++) {
        const b = near[j];
        if (b.id <= a.id) continue; // each pair once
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
      if (c.arrestT > 0) continue; // nothing changes while they are held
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
