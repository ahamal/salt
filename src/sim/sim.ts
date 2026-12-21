// The simulation: the state of a match and the step that advances it 1/60 s. Pure logic
// with no rendering, so it can later run on a server.
//
// Sim holds the state (people, vehicles, shots, props, players), makes and finds things,
// and runs one tick. Each system is a module of functions that take the Sim:
//   onfoot      people on foot          weapons     guns and firing        lockon   aim lock
//   doors       into and out of cars    driving     vehicles on the ground heli     helicopters
//   damage      hurt, wrecks, blasts    projectiles shots, fire, mines     props    street props
//   rules       pickups, wanted, score  ai/         the city and the bots
// The methods on Sim that just call one of these are its public face, used by the AI, the
// renderer, the tests and the console; inside the systems, they call each other directly.
import { World, Mat, Shape, MOVER_CHAR, isRamp } from './world';
import type { Zone } from './world';
import { Nav } from './nav';
import { GameMap } from './gamemap';
import { Rng } from './rng';
import { DT, MOVE, Input, emptyInput, Char, Car, Proj, FirePatch, Mine, Oil, Pickup, Player, MatchCfg, Ev, Prop, KIND_PLAYER, KIND_PED, TEAMS, CapZone, CAP_R } from './defs';
import { Wp, WP_COUNT, WDEF, PT, ptName } from './data/weapons';
import { CARS, CAR_MOTO, CAR_BICYCLE, HELI, CarDef } from './data/vehicles';
import { DISTRICT_CLASS, PARKED, pickMix } from './data/districts';
import { PROPS, PropT } from './data/props';
import { aiStep } from './ai/index';
import { aiInit } from './ai/spawn';
import { botsStep } from './ai/bots';
import { Hit, newHit } from './collide';
import { CAR_STEP, CHAR_R, NO_PLACES } from './tuning';
import { canStand, canMove, updateChar, collideChars } from './onfoot';
import { canAttack, cycleWeapon, bestWeapon, addProj, throwPath } from './weapons';
import { lockPos, candPos, lockables } from './lockon';
import { distToCar, pointInCar, placeBeside, doorPoint, exitCar, enterCar, aloof, landing } from './doors';
import { carFits, updateCar, collideCars, collideCarChars, driverPlayer, breakEdge, breakGlass } from './driving';
import { heliGround, flying } from './heli';
import { damageCar, spill, explodeCar, explode, hurt, revive, spray, kill, addPoints, bust } from './damage';
import { updateProjs, stepProj, ignite, updateHazards } from './projectiles';
import { bucket, nearProps, breakProp, updateProps } from './props';
import { updatePickups, updateWanted, score, limit, updateMatch, setIt } from './rules';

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
  propGrid = new Map<number, Prop[]>();
  players: Player[] = [];
  events: Ev[] = [];
  /** For tests and diagnostics: told of every blow before it lands (who, how much, by whom, how). */
  onHurt?: (c: Char, dmg: number, by: number, cause: string) => void;
  charMap = new Map<number, Char>();
  carMap = new Map<number, Car>();
  nextId = 1;
  over = false;
  winner = -1;
  it = -1;
  human = -1;
  circ = new Float32Array(8);

  constructor(public map: GameMap, public cfg: MatchCfg) {
    this.world = map.world;
    this.nav = map.nav;
    this.rng = new Rng(cfg.seed);
    const names = ['Vex', 'Rook', 'Jinx', 'Moss', 'Dax', 'Kira', 'Bolt', 'Nyx', 'Pike', 'Echo', 'Suds', 'Flint', 'Odie', 'Wren', 'Tack', 'Brine'];
    // (twelve, so that in a full match no two players share one: a name plate is in its player's colour)
    const colors = [0xffd23f, 0xff5e5b, 0x3ec1d3, 0x7bd389, 0xc77dff, 0xff9f1c, 0xf8f9fa, 0x4d7dff, 0xff7ad9, 0xb5651d, 0x1f9d55, 0x8d99a6];
    const mk = (name: string, bot: boolean) => {
      const idx = this.players.length;
      this.players.push({ idx, name, color: colors[idx % colors.length], bot, team: -1, run: 0, bestRun: 0, roadkills: 0, blasts: 0, tackles: 0, air: 0, wins: 0, out: false, roundKills: 0, char: -1, frags: 0, points: 0, tagT: 0, kills: 0, deaths: 0, heat: 0, wanted: 0, wrecks: 0, probT: 0, probHeat: 0, respawnT: 0, streak: 0, streakT: 0, dx: 0, dy: 0, dcause: '', sprayT: 0, brain: null, opts: { steerAssist: cfg.steerAssist, autoTarget: cfg.autoTarget, aimAssist: cfg.aimAssist }, botName: bot ? name : names[idx % names.length] });
    };
    // A network client's copy holds what the map gives every machine alike (pickups and props,
    // made below in the map's order so their ids agree) and nothing else: the rest arrives in snapshots.
    const replica = !!cfg.replica;
    if (!replica) {
      if (cfg.human) { mk(cfg.playerName, false); this.human = 0; }
      const bots = cfg.seats !== undefined ? cfg.seats - this.players.length : cfg.bots;
      for (let i = 0; i < bots; i++) mk(names[i % names.length], true);
      this.assignTeams(true);
    }

    // pickups by category
    const tables: Record<string, number[]> = {
      street: [Wp.SMG, Wp.Shotgun, PT.Health, Wp.SMG, PT.Armor, Wp.Molotov, Wp.Grenade, Wp.Shotgun, PT.Health, Wp.SMG],
      roof: [Wp.Rocket, Wp.Flame, Wp.Electro, PT.Armor, Wp.Rocket, Wp.Grenade, Wp.Flame, PT.Health, Wp.Electro, Wp.Molotov, Wp.Rocket, PT.Double],
      high: [PT.Invuln, PT.Armor, PT.Double, Wp.Rocket, Wp.Electro, PT.Invuln, PT.Double, Wp.Flame],
      car: [PT.CarMG, PT.CarMines, PT.CarOil, PT.CarMG, PT.CarMines, PT.CarMG, PT.CarOil, PT.CarMG, PT.CarMines, PT.CarOil],
    };
    const count: Record<string, number> = {};
    for (const s of map.spots) {
      const t = tables[s.cat];
      const k = (count[s.cat] = (count[s.cat] ?? -1) + 1);
      this.pickups.push({ id: this.nextId++, x: s.x, y: s.y, z: s.z, type: s.type ?? t[k % t.length], active: true, at: 0, temp: false, amount: 0, ...(s.secs ? { secs: s.secs } : {}) });
    }
    // the power item: not there at the start, and after that on its own clock (rules.ts)
    if (map.power) { const w = map.power; this.prize = { id: this.nextId++, x: w.x, y: w.y, z: w.z, type: w.kinds[0], active: false, at: w.first, temp: false, amount: 0, power: true }; this.pickups.push(this.prize); }
    // parked cars
    if (!replica) for (let i = 0; i < map.parking.length; i++) this.spawnParked(i, map.parking[i].type ?? -1);
    for (const pp of map.props) {
      const p: Prop = { ...pp, id: this.props.length, st: 0, vx: 0, vy: 0, vz: 0, hx: pp.x, hy: pp.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false };
      this.props.push(p);
      bucket(this, p);
    }
    // traffic lights are solid: a post where each stands (not in the map's own list of props: the lane graph says where)
    for (const q of map.lanes.signalPoles()) {
      const p: Prop = { type: PropT.SignalPole, x: q.x, y: q.y, z: q.z, h: 0, id: this.props.length, st: 0, vx: 0, vy: 0, vz: 0, hx: q.x, hy: q.y, t: 0, fuse: 0, by: -1, cell: -1, moved: false };
      this.props.push(p);
      bucket(this, p);
    }
    if (cfg.mode === 'cap') this.makeZones();
    if (replica) return;
    for (const p of this.players) this.spawnPlayer(p);
    if (!cfg.quiet) aiInit(this);
    if (cfg.mode === 'tag') setIt(this, 0);
  }

  // ---------------------------------------------------------------- entities
  addChar(kind: number, x: number, y: number, z: number): Char {
    const c: Char = {
      id: this.nextId++, kind, player: -1, x, y, z, px: x, py: y, pz: z, h: 0, vx: 0, vy: 0, vz: 0, grounded: true, fallFrom: z,
      hp: kind === KIND_PED ? 40 : 100, armor: 0, dead: false, deadT: 0, car: -1,
      ammo: new Array(WP_COUNT).fill(0), wp: Wp.Pistol, cd: 0, speed: kind === KIND_PED ? 0.9 : MOVE.run,
      mag: WDEF.map(d => d.mag), reloadT: 0, reloadWp: 0, bloom: 0, pReload: false, shots: 0, tackleCd: 0, mantleT: 0, mantleX: 0, mantleY: 0, mantleZ: 0,
      burnT: 0, burnBy: -1, invulnT: 0, invisT: 0, ddT: 0, stunT: 0, hitCd: 0, lastBy: -1, lastByT: -99, drownT: 0,
      input: emptyInput(), pEnter: false, pJump: false, pNext: 0, pSpecial: false,
      color: 0xffffff, walk: 0, swat: false, climb: 0, ai: null,
      stamina: 1, winded: false, stamDelay: 0, sprinting: false, paceT: 0, paceA: 0, rollT: 0, rollCd: 0, rollA: 0, pRoll: false, door: 0, doorT: 0, doorCar: -1, doorSide: 0, arrestT: 0, arrestBy: -1, lockId: -1, lockCar: false, lockLost: 0, lockIdle: 0, pFire: false, candId: -1, candCar: false, onCar: -1, slide: 0, slideT: 0, lockX: 0, lockY: 0,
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
      vx: 0, vy: 0, vz: 0, grounded: true, pitch: 0, roll: 0, pitchV: 0, rollV: 0, over: 0, overT: 0, airT: 0, rotor: 0, used: false, hp: def.hp, driver: -1, rider: -1, npc: false, drive: null, cop: null, svc: null, wet: false,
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
    let bad = !carFits(this, car, car.x, car.y, car.h, car.z);
    // and only on level ground: steps and ramps can be driven on to, so the fit test alone would let a car be parked across them
    if (!bad) {
      const d = CARS[type], c = Math.cos(s.h), sn = Math.sin(s.h);
      for (const [lx, ly] of [[0, 0], [d.len / 2, d.wid / 2], [d.len / 2, -d.wid / 2], [-d.len / 2, d.wid / 2], [-d.len / 2, -d.wid / 2]]) {
        const g = this.world.stackTop(s.x + c * lx * 0.95 - sn * ly * 0.95, s.y + sn * lx * 0.95 + c * ly * 0.95, s.z + 0.6);
        if (Math.abs(g - s.z) > 0.05 || isRamp(this.world.hitShape)) { bad = true; break; }
      }
    }
    if (!bad) for (const pk of this.pickups) if (Math.abs(pk.z - car.z) < 0.8 && Math.abs(pk.x - car.x) < 3 && Math.abs(pk.y - car.y) < 3 && pointInCar(this, car, pk.x, pk.y, 0.3)) { bad = true; break; }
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
  /**
   * Is this spot within r of somebody a person is playing? Traffic, pedestrians and police
   * are kept from appearing inside anybody's view. (`human` above is only the seat this
   * view belongs to; the rules never ask about it, since online there are several people.)
   */
  inHumanView(x: number, y: number, r: number): boolean {
    for (const p of this.players) {
      if (p.bot) continue;
      const c = this.playerChar(p);
      if (c && Math.hypot(c.x - x, c.y - y) < r) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- teams
  /** The team that won a team match (-1 until it is over, and in every other mode). */
  winTeam = -1;
  /**
   * In a team match the first half of the seats are one team and the rest the other, so
   * people who join one after another (who take the lowest seats a bot holds) land together.
   * `paint` gives each player their team's colours.
   */
  assignTeams(paint: boolean) {
    const tdm = this.teams, half = Math.ceil(this.players.length / 2);
    for (const p of this.players) {
      p.team = tdm ? (p.idx < half ? 0 : 1) : -1;
      if (tdm && paint) { const cs = TEAMS[p.team].colors; p.color = cs[(p.team ? p.idx - half : p.idx) % cs.length]; }
    }
  }
  /** Are these two players on the same side? (Never, outside a team match; and nobody is their own team-mate.) */
  sameTeam(a: number, b: number): boolean {
    return a >= 0 && b >= 0 && a !== b && this.teams && this.players[a].team === this.players[b].team;
  }
  /** Is this a match of two teams? */
  get teams(): boolean { return this.cfg.mode === 'tdm' || this.cfg.mode === 'cap'; }
  /** A team's score: its members' frags together, or in a capture match the points its zones have earned. */
  teamScore(team: number): number {
    if (this.cfg.mode === 'cap') return Math.floor(this.teamPts[team]);
    let n = 0; for (const p of this.players) if (p.team === team) n += p.frags; return n;
  }

  // ---------------------------------------------------------------- survivor and capture
  /** Survivor: the round in play, how long it has run, and the pause left before the next (0 while one is in play). */
  round = 1; roundT = 0; roundGap = 0;
  /** Capture: the zones, and the points each team's zones have earned it. */
  zones: CapZone[] = []; teamPts = [0, 0];
  /**
   * The three zones of a capture match, the same on every machine for a given map: of the
   * map's spawn points at street level, the one nearest the middle, and two more that make
   * as near as can be a triangle forty blocks a side with it. Close enough to fight over all
   * three, far enough that nobody can watch two at once.
   */
  private makeZones() {
    if (this.map.capZones && this.map.capZones.length) { this.zones = this.map.capZones.map(s => ({ x: s.x, y: s.y, z: s.z, r: CAP_R, owner: -1, prog: 0 })); return; }
    const w = this.world, g = this.map.spawns.filter(s => Math.abs(s.z - w.ground) < 0.05);
    const pool = g.length >= 3 ? g : this.map.spawns;
    if (pool.length < 3) return;
    const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    const mid = { x: w.w / 2, y: w.h / 2 };
    const SIDE = 40;
    const pick = [pool.reduce((a, b) => (d(b, mid) < d(a, mid) ? b : a))];
    const off = (s: { x: number; y: number }) => pick.reduce((n, p) => n + Math.abs(d(s, p) - SIDE), 0);
    while (pick.length < 3) pick.push(pool.filter(s => !pick.includes(s)).reduce((a, b) => (off(b) < off(a) ? b : a)));
    this.zones = pick.map(s => ({ x: s.x, y: s.y, z: s.z, r: CAP_R, owner: -1, prog: 0 }));
  }

  // ---------------------------------------------------------------- seats
  /** A person takes over a seat a bot was playing, where the bot stood and with its score. */
  seatTake(idx: number, name: string, opts?: Player['opts']) {
    const p = this.players[idx];
    p.bot = false; p.name = name; p.brain = null;
    if (opts) p.opts = { ...opts };
    const c = this.charMap.get(p.char);
    if (c) c.input = emptyInput();
  }
  /** The person has gone: a bot plays the seat again, keeping the score. */
  seatRelease(idx: number) {
    const p = this.players[idx];
    p.bot = true; p.name = p.botName; p.brain = null;
    const c = this.charMap.get(p.char);
    if (c) c.input = emptyInput();
  }

  // ---------------------------------------------------------------- what a match breaks
  /** Glass and thin edges broken in this match, with what was there, so the map can be put back and a late joiner told. */
  broken: { kind: number; x: number; y: number; l: number; d: number; was: number; mat: number }[] = [];
  /** Put back everything this match broke. The map is shared by every match played on it. */
  restoreWorld() {
    const w = this.world;
    for (let i = this.broken.length - 1; i >= 0; i--) {
      const b = this.broken[i];
      if (b.kind === 0) { const k = w.idx(b.x, b.y, b.l); w.shape[k] = b.was; w.mat[k] = b.mat; this.nav.refreshColumn(b.x, b.y); }
      else w.setEdge(b.x, b.y, b.l, b.d, b.was);
    }
    this.broken.length = 0;
  }

  /** True while a network client reruns its own movement: nothing is hurt, fired, broken, collected or scored. */
  predicting = false;
  /**
   * Set by a network client for the one tick its player has not lived before (never while going
   * back over inputs the server has yet to answer): a bullet fired then is shown at once, as a
   * shot that harms nothing. What a shot does to the shooter (the wait before the next, the
   * magazine) is carried forward whenever their movement is.
   */
  showShots = false;

  // ---------------------------------------------------------------- a fingerprint of the match
  private hbuf = new DataView(new ArrayBuffer(8));
  /**
   * A hash of everything that moves and every score: two matches that agree on it have, for
   * all practical purposes, played out the same. Used to prove the simulation repeats itself.
   */
  hash(): number {
    let h = 0x811c9dc5;
    const dv = this.hbuf;
    const f = (v: number) => { dv.setFloat32(0, v); h = Math.imul(h ^ dv.getUint32(0), 0x01000193); };
    const n = (v: number) => { h = Math.imul(h ^ (v | 0), 0x01000193); };
    n(this.tick); n(this.rng.state());
    for (const c of this.chars) { n(c.id); f(c.x); f(c.y); f(c.z); f(c.h); f(c.vx); f(c.vy); f(c.vz); f(c.hp); n(c.car); n(c.dead ? 1 : 0); }
    for (const c of this.cars) { n(c.id); f(c.x); f(c.y); f(c.z); f(c.h); f(c.vx); f(c.vy); f(c.vz); f(c.hp); f(c.w); n(c.driver); n(c.dead ? 1 : 0); }
    for (const p of this.projs) { n(p.k); f(p.x); f(p.y); f(p.z); f(p.vx); f(p.vy); }
    for (const p of this.props) { n(p.st); f(p.x); f(p.y); f(p.z); }
    for (const p of this.players) { n(p.frags); n(p.points); f(p.tagT); n(p.kills); n(p.deaths); f(p.heat); n(p.wanted); n(p.char); }
    return h >>> 0;
  }

  /** Is there room for a person here: nobody else standing on the spot, no car over it, no prop in it? */
  spotClear(x: number, y: number, z: number, skip: Char | null = null, r = CHAR_R): boolean {
    for (const o of this.chars) if (o !== skip && !o.dead && o.car < 0 && Math.abs(o.z - z) < 0.8 && Math.abs(o.x - x) < r + CHAR_R && Math.abs(o.y - y) < r + CHAR_R && Math.hypot(o.x - x, o.y - y) < r + CHAR_R) return false;
    for (const car of this.cars) if (!car.dead && Math.abs(car.z - z) < 0.8 && Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4 && pointInCar(this, car, x, y, r)) return false;
    let free = true;
    nearProps(this, x, y, 1.6, p => { if (p.st === 0 && p.type !== PropT.Cone && Math.abs(p.z - z) < 0.6 && Math.hypot(p.x - x, p.y - y) < PROPS[p.type].box[0] / 2 + r) free = false; });
    return free;
  }

  // ---------------------------------------------------------------- who is near whom
  // People on foot and vehicles, sorted once a tick into squares eight blocks across, so that
  // anything looking for its neighbours looks in a few squares and not at the whole city.
  // (Positions are as they were at the start of the tick: ask for a little more reach than needed.)
  gW = 0; gH = 0;
  charCells: Char[][] = []; carCells: Car[][] = [];
  buildGrids() {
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
  nearC: Char[] = []; nearV: Car[] = [];

  /** The kind of district a spot is in (centre, beach, old...), or null where the map names none. */
  districtClass(x: number, y: number): import('./data/districts').DistrictClass | null {
    const zn = this.world.zoneAt(x, y, this.world.ground, 'district');
    return zn ? DISTRICT_CLASS[zn.name] ?? null : null;
  }

  /** Places of one kind on this map (hospitals, police stations, body shops...). See docs/CITY_LIFE.md part 4. */
  places(kind: string): Zone[] {
    let all = this.placeCache;
    if (!all) { all = this.placeCache = new Map(); for (const z of this.world.zones) if (z.type === 'place' && z.params) { const k = String(z.params.kind); if (!all.has(k)) all.set(k, []); all.get(k)!.push(z); } }
    return all.get(kind) ?? NO_PLACES;
  }
  placeCache: Map<string, Zone[]> | null = null;

  /**
   * Where somebody who has just died comes back, in a match that asks for it (doorSpawn): at
   * the door of the nearest hospital, or of the nearest police station if they were arrested.
   * A door with an enemy within 14 blocks, or with no room to stand at it, is passed over for
   * the next nearest. Null if the map has no such place, or none will do: then the ordinary
   * spawn points are used.
   */
  placeSpawn(p: Player): { x: number; y: number; z: number } | null {
    if (!this.cfg.doorSpawn || !p.dcause) return null;
    const doors = this.places(p.dcause === 'busted' ? 'police' : 'hospital').filter(z => typeof z.params!.rx === 'number');
    doors.sort((a, b) => Math.hypot((a.params!.rx as number) - p.dx, (a.params!.ry as number) - p.dy) - Math.hypot((b.params!.rx as number) - p.dx, (b.params!.ry as number) - p.dy));
    for (const zn of doors) {
      const x = zn.params!.rx as number, y = zn.params!.ry as number, z = this.world.surface(x, y, this.world.ground + 0.6);
      // (ground to stand on, and nothing standing on it: a car left across the door sends them to the next)
      if (Math.abs(z - this.world.ground) > 0.05 || !canStand(this, x, y, z) || !this.spotClear(x, y, z)) continue;
      let near = false;
      for (const q of this.players) { if (q === p) continue; const c = this.playerChar(q); if (c && Math.hypot(c.x - x, c.y - y) < 14) { near = true; break; } }
      if (!near) return { x, y, z };
    }
    return null;
  }

  /** Where players lately died (x, y, time, three numbers each), and for each spawn point when it was last used and when somebody who appeared there was hurt within three seconds. */
  deathLog: number[] = [];
  /** How many times a player has been hurt, or has died, within three seconds of appearing (for measuring a map: tools/levelstats.ts). */
  badSpawns = 0;
  spawnUsed: Float32Array | null = null; spawnBad: Float32Array | null = null;

  /**
   * How good each spawn point is for this player now (docs/LEVEL_DESIGN.md 3.7). Every point
   * starts level; it loses for enemies near it, most for the nearest (all of it within 14
   * blocks, none beyond 22) and more for any who has a clear line to it; for a death near it
   * in the last seven seconds; for being where this player just died, or near whoever killed
   * them; for having just been used; for the last player who appeared there having been hurt
   * within three seconds; for standing beside the power item when it is up or nearly due; and
   * for being a long way from everybody.
   * In a team match it gains for friends near who are not in a fight. Something standing on
   * it, or an enemy within 14 blocks, rules it out unless nothing else is left.
   */
  spawnScore(p: Player, i: number, foes: Char[], friends: Char[]): number {
    const s = this.map.spawns[i], t = this.time, teams = this.teams;
    const NEAR = 14, FAR = 22, LONE = 28; // (a player on foot sees about ten blocks ahead: fourteen is just out of sight)
    const fall = (d: number) => (d <= NEAR ? 1 : d >= FAR ? 0 : (FAR - d) / (FAR - NEAR));
    let sc = 1000;
    const ds: number[] = [];
    for (const c of foes) {
      const d = Math.hypot(c.x - s.x, c.y - s.y); ds.push(d);
      if (d < 16 && Math.abs(c.z - s.z) < 0.9 && this.world.los(c.x, c.y, c.z, s.x, s.y, s.z)) sc -= 350;
    }
    ds.sort((a, b) => a - b);
    // (at the start of a team match the sides are put down one after the other: weighing distance
    // from the enemy then would give the first side the best ground and the second what is far from it)
    const start = teams && t < 0.5;
    if (ds.length) { if (!start) sc -= 900 * fall(ds[0]); if (ds[0] < NEAR) sc -= 2000; }
    // (and not out on their own either: close enough to be back in the fight soon)
    if (ds.length && ds[0] > LONE) sc -= Math.min(600, (ds[0] - LONE) * 14);
    if (!start) for (let k = 1; k < Math.min(4, ds.length); k++) sc -= 300 * fall(ds[k]);
    const L = this.deathLog;
    for (let k = 0; k < L.length; k += 3) { const age = t - L[k + 2]; if (age < 7 && Math.hypot(L[k] - s.x, L[k + 1] - s.y) < 10) sc -= (teams ? 700 : 500) * (1 - age / 7); }
    if (p.diedT !== undefined && t - p.diedT < 7 && Math.hypot(p.dx - s.x, p.dy - s.y) < 15) sc -= 300;
    if (p.killedBy !== undefined && p.killedBy >= 0 && p.diedT !== undefined && t - p.diedT < 5) { const k = this.playerChar(this.players[p.killedBy]); if (k && Math.hypot(k.x - s.x, k.y - s.y) < 20) sc -= teams ? 150 : 300; }
    const used = t - this.spawnUsed![i]; if (used < 7) sc -= 300 * (1 - used / 7);
    const bad = t - this.spawnBad![i]; if (bad < 20) sc -= 400 * (1 - bad / 20);
    let near = 0;
    for (const c of friends) if (near < 2 && Math.hypot(c.x - s.x, c.y - s.y) < 20 && t - c.lastByT > 3) { sc += 275; near++; }
    const pz = this.prize;
    if (pz && (pz.active || pz.at - t < 15) && Math.hypot(pz.x - s.x, pz.y - s.y) < 20) sc -= 200;
    // capture: never in a zone, and for choice within a short run of one the side does not hold
    if (this.zones.length) {
      let want = 1e9;
      for (const z of this.zones) { const d = Math.hypot(z.x - s.x, z.y - s.y); if (d < z.r + 2) sc -= 400; if (z.owner !== p.team) want = Math.min(want, d); }
      if (want > 12 && want < 40) sc += 200;
    }
    if (!this.spotClear(s.x, s.y, s.z)) sc -= 2000; // something is parked or standing on it
    return sc;
  }

  spawnPlayer(p: Player) {
    this.staffNow = true;
    const all = this.map.spawns;
    if (!this.spawnUsed) { this.spawnUsed = new Float32Array(all.length).fill(-99); this.spawnBad = new Float32Array(all.length).fill(-99); }
    const door = this.placeSpawn(p);
    let best: { x: number; y: number; z: number; h?: number } = all[0], bi = -1;
    if (door) best = door;
    else {
      // whose points these are: in a team match, a side's own where the map marks any
      let pool: number[] = all.map((_, i) => i);
      // (in capture a side keeps to its own ground; in a team deathmatch only to start with, and after that wherever its friends are)
      if (this.teams && p.team >= 0 && (this.cfg.mode === 'cap' || this.time < 0.5)) { const own = pool.filter(i => all[i].team === p.team); if (own.length) pool = own; }
      // (capture on a map that names no zones is fought round the ones the rule picks: everybody starts within reach of them, when there are spawn points enough there)
      if (this.zones.length && !this.map.capZones) {
        const cx = this.zones.reduce((n, z) => n + z.x, 0) / this.zones.length, cy = this.zones.reduce((n, z) => n + z.y, 0) / this.zones.length;
        const near = pool.filter(i => Math.hypot(all[i].x - cx, all[i].y - cy) < 55 && !this.zones.some(z => Math.hypot(all[i].x - z.x, all[i].y - z.y) < z.r + 2));
        if (near.length >= 6) pool = near;
      }
      const foes: Char[] = [], friends: Char[] = [];
      for (const q of this.players) { if (q === p) continue; const c = this.playerChar(q); if (c) (this.sameTeam(p.idx, q.idx) ? friends : foes).push(c); }
      // one of the best three, at random, so that nobody can tell where the next player will be
      const ranked = pool.map(i => ({ i, sc: this.spawnScore(p, i, foes, friends) + this.rng.range(-100, 100) })).sort((a, b) => b.sc - a.sc);
      const top = ranked.filter((r, k) => k < 3 && r.sc > ranked[0].sc - 150);
      bi = top[this.rng.int(0, top.length - 1)].i;
      best = all[bi];
      this.spawnUsed![bi] = this.time;
    }
    // if the spot is taken all the same, stand in the nearest free space beside it
    let sx = best.x, sy = best.y;
    look: if (!this.spotClear(sx, sy, best.z)) {
      for (const rad of [0.6, 1.1, 1.6]) for (let k = 0; k < 8; k++) {
        const x = best.x + Math.cos(k * Math.PI / 4) * rad, y = best.y + Math.sin(k * Math.PI / 4) * rad;
        if (Math.abs(this.world.surface(x, y, best.z + 0.3) - best.z) < 0.05 && canStand(this, x, y, best.z) && !this.world.edgeBlocks(best.x, best.y, x, y, best.z, MOVER_CHAR) && this.spotClear(x, y, best.z)) { sx = x; sy = y; break look; }
      }
    }
    const c = this.addChar(KIND_PLAYER, sx, sy, best.z);
    c.player = p.idx;
    c.color = p.color;
    const any = this.rng.range(-Math.PI, Math.PI);
    c.h = best.h ?? any;
    c.invulnT = 2.5;
    p.char = c.id;
    p.spawnI = bi; p.spawnT = this.time;
    p.heat = 0;
    p.wanted = 0; p.wrecks = 0; p.probT = 0;
  }

  /** The power item, on maps that have one (see GameMap.power): the pickup, how many times it has come up, and whether its next coming has been called. */
  prize: Pickup | null = null; prizeN = 0; prizeCalled = false;
  /** How many of the map's late arrivals have been delivered. */
  arrived = 0;

  setIt(idx: number) { return setIt(this, idx); }

  // ---------------------------------------------------------------- main step
  step() {
    this.tick++;
    this.time += DT;
    if (!this.over) {
      for (const p of this.players) {
        if (this.playerChar(p)) continue;
        if (p.out) continue; // (survivor: out until the next round)
        p.respawnT -= DT;
        if (p.respawnT <= 0) this.spawnPlayer(p);
      }
      // a spawn point where somebody was hurt within three seconds of appearing is remembered as a bad one
      if (this.tick % 6 === 0) for (const p of this.players) {
        if (p.spawnI === undefined || p.spawnI < 0 || p.spawnT === undefined || this.time - p.spawnT > 3) continue;
        const c = this.playerChar(p); if (!c || c.lastByT >= p.spawnT) { this.spawnBad![p.spawnI] = this.time; this.badSpawns++; p.spawnI = -1; }
      }
      // late arrivals: a vehicle set down at its time, with a call
      const arr = this.map.arrivals;
      if (arr && !this.cfg.replica) while (this.arrived < arr.length && this.time >= arr[this.arrived].at) {
        const a = arr[this.arrived++];
        this.addCar(a.type, a.x, a.y, a.z, a.h);
        this.events.push({ t: 'msg', text: a.name.toUpperCase(), player: -1 });
      }
    }
    this.buildGrids();
    botsStep(this);
    aiStep(this);
    for (let i = 0; i < this.chars.length; i++) updateChar(this, this.chars[i]);
    collideChars(this);
    for (let i = 0; i < this.cars.length; i++) updateCar(this, this.cars[i]);
    collideCars(this);
    collideCarChars(this);
    updateProps(this);
    updateProjs(this);
    updateHazards(this);
    updatePickups(this);
    updateWanted(this);
    updateMatch(this);
    if (this.tick % 30 === 0) this.cleanup();
  }

  cleanup() {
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
  canStand(x: number, y: number, z: number): boolean { return canStand(this, x, y, z); }

  /** Set by canMove when a wall cell refused the move: the nearest point of that cell to the character. */
  blk = false; blkX = 0; blkY = 0; blkD = false;

  /**
   * Can this character move from where it is to (nx, ny)? Checks solids and thin edges.
   * The body is a circle, tested exactly against every cell it would touch: a cell stands
   * as a wall where its surface is more than a step above the character's feet.
   */
  canMove(c: Char, nx: number, ny: number): boolean { return canMove(this, c, nx, ny); }






  canAttack(c: Char): boolean { return canAttack(this, c); }

  cycleWeapon(c: Char, dir: number) { return cycleWeapon(this, c, dir); }
  /** Where a grenade or petrol bomb thrown now towards `ang` would go (see weapons.ts). */
  throwPath(c: Char, ang: number, out: number[]): number[] { return throwPath(this, c, ang, out); }
  bestWeapon(c: Char) { return bestWeapon(this, c); }


  addProj(k: number, x: number, y: number, z: number, ang: number, speed: number, life: number, dmg: number, by: number, src: number, srcCar: number, vz = 0): Proj { return addProj(this, k, x, y, z, ang, speed, life, dmg, by, src, srcCar, vz); }



  // ---- soft lock ---------------------------------------------------------------
  /** Where the character's locked target is now, or null if it is gone. */
  lockPos(c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null { return lockPos(this, c); }
  /** Where the target that fire would lock on to is now, or null if there is none. */
  candPos(c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null { return candPos(this, c); }



  /** Everyone this character could lock on to right now, for the client to pick from under the cursor. */
  lockables(c: Char): { id: number; isCar: boolean; x: number; y: number; z: number }[] { return lockables(this, c); }








  // ---------------------------------------------------------------- cars: enter / exit
  distToCar(car: Car, x: number, y: number): number { return distToCar(this, car, x, y); }
  pointInCar(car: Car, x: number, y: number, m: number): boolean { return pointInCar(this, car, x, y, m); }

  placeBeside(c: Char, car: Car): boolean { return placeBeside(this, c, car); }

  /** Where somebody stands to use a door: beside the car, level with the front seats. Side 0 has no door: it is wherever the character already is. */
  doorPoint(car: Car, side: number, c: Char | null = null): [number, number] { return doorPoint(this, car, side, c); }

  exitCar(c: Char, car: Car) { return exitCar(this, c, car); }

  autoInp: Input = emptyInput();



  enterCar(c: Char, car: Car): boolean { return enterCar(this, c, car); }

  // ---------------------------------------------------------------- a car against the solid world
  // See docs/PHYSICS.md part 4. The body is the drawn rectangle with its corners rounded by
  // CAR_ROUND. Each cell of the world under it is open, or solid over a rectangle; contacts
  // with those rectangles and with thin edges are found exactly and then resolved by pushing
  // the car out, never by refusing the move.

  // The window of cells being looked at, and for each: 0 not looked at yet, 1 open, 2 solid all over, 3 solid over part (cRect).
  cgx = 0; cgy = 0; cw = 0; chh = 0;
  cState = new Uint8Array(400);
  cRect = new Float32Array(1600);
  /** For a cell in state 4 (sloping ground, split into patches): one bit per patch that is wall, row by row from the north-west. */
  cMask = new Uint16Array(400);
  cLat = new Float32Array(25);
  /** Solids already tested in this look at a car (one solid lies under many cells). */
  cSeen = new Int32Array(48);
  // the car being tested: height, whether it stands on level ground (the quick case), and its centreline
  cZ = 0; cFlat = false; cAir = false; cRx = 0; cRy = 0; cUx = 0; cUy = 0; cSpan = 0; cSlope = false;
  cHit: Hit = newHit(); tHit: Hit = newHit();
  /** Set by carContact when it broke a rail or fence, and by resolveCar: the hardest closing speed met. */
  cBroke = 0; cImpact = 0;
  /** How high a step the body being tested can mount. */
  cStep = CAR_STEP + 0.1;




  /** Is this pose clear of the solid world for this car? */
  carFits(car: Car, x: number, y: number, h: number, z: number): boolean { return carFits(this, car, x, y, h, z); }


  breakEdge(x: number, y: number, l: number, d: number) { return breakEdge(this, x, y, l, d); }

  breakGlass(x: number, y: number, l: number) { return breakGlass(this, x, y, l); }



  /** Is the ground at this spot a slope cell? (Never, on a map with none.) */
  onSlope(x: number, y: number, z: number): boolean {
    const w = this.world;
    if (!w.corner && !w.sN) return false;
    w.surface(x, y, z + 0.3);
    return w.hitSloped();
  }
  /**
   * Can somebody standing at a see somebody standing at b? On level ground this is the old
   * rule (the same level, nothing between). On a hillside two people are rarely level, so
   * there the line is drawn through the air from eye to eye.
   */
  sees(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    if ((this.world.corner || this.world.sN) && Math.abs(az - bz) < 4 && (this.onSlope(ax, ay, az) || this.onSlope(bx, by, bz))) return this.los3(ax, ay, az + 0.6, bx, by, bz + 0.6);
    // from one level to another (a roof to the street, the street to a towpath): a clear line through the air
    if (Math.abs(az - bz) > 0.9 && Math.abs(az - bz) < 4) return this.los3(ax, ay, az + 0.6, bx, by, bz + 0.6);
    return this.world.los(ax, ay, az, bx, by, bz);
  }
  /** Is there a clear line through the air between two points at different heights? */
  los3(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const w = this.world, d = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.3));
    for (let i = 1; i < n; i++) { const t = i / n; if (w.solidAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)) return false; }
    return true;
  }
  /** Out of an officer's reach: in a helicopter off the ground, or in a boat out on the water. Shot at, not grabbed. */
  aloof(c: Char): Car | null { return aloof(this, c); }
  /**
   * Dry ground to step out on to from a boat: the nearest spot within reach of its side that
   * can be stood on, no higher than a quay. Null out on open water.
   */
  landing(car: Car): { x: number; y: number; z: number } | null { return landing(this, car); }
  /** The helicopter a character is flying, if they are in one and it is off the ground. */
  flying(c: Char): Car | null { return flying(this, c); }


  // ---------------------------------------------------------------- helicopters
  /** The ground under a helicopter: the highest surface beneath its body that it is not below. */
  heliGround(car: Car, def: CarDef, from = car.z): number { return heliGround(this, car, def, from); }
  heliWater = false; heliTilt = 0;





  /** ram: the damage comes from a collision or crash, not a weapon. speed is the closing speed of that collision. */
  damageCar(car: Car, dmg: number, by: number, ram = false, speed = 99) { return damageCar(this, car, dmg, by, ram, speed); }

  /**
   * A hard knock throws the rider off a bike. They land where the bike was, carried on at
   * its speed, dazed, and hurt in proportion to the blow. Traffic riders become pedestrians.
   */
  spill(car: Car, hit: number, by: number) { return spill(this, car, hit, by); }



  explodeCar(car: Car) { return explodeCar(this, car); }

  explode(x: number, y: number, z: number, r: number, dmg: number, by: number, cause: string, srcCar = -1) { return explode(this, x, y, z, r, dmg, by, cause, srcCar); }


  driverPlayer(car: Car): number { return driverPlayer(this, car); }


  // ---------------------------------------------------------------- damage & death
  hurt(c: Char, dmg: number, by: number, cause: string) { return hurt(this, c, dmg, by, cause); }

  /** Somebody from the city who was down is brought round by a medic: on their feet again, shaken, with a little health. */
  revive(c: Char) { return revive(this, c); }

  /** The water cannon on a fire engine lets go one puff of its jet along the way it is pointing. */
  spray(car: Car, by: number, owner: number) { return spray(this, car, by, owner); }

  kill(c: Char, by: number, cause: string) { return kill(this, c, by, cause); }

  addPoints(p: Player, base: number) { return addPoints(this, p, base); }


  /**
   * Arrested by police. The officer drags the player out of whatever they are driving and
   * puts them face down on the ground, then stands over them at pistol point for ARREST_T
   * seconds. After that they are taken away, which counts as a death with no killer.
   * Nothing vanishes: the car stays where it stopped, door open.
   */
  bust(p: Player, copId = -1) { return bust(this, p, copId); }




  ignite(x: number, y: number, z: number, by: number) { return ignite(this, x, y, z, by); }
  /** Carry one shot forward a tick by itself; if that spends it, its life is set to nothing. */
  stepShot(p: Proj) { if (stepProj(this, p)) p.life = Math.min(p.life, 0); }


  /** Call f for every prop whose cell is within `reach` cells of a point. */
  nearProps(x: number, y: number, reach: number, f: (p: Prop) => void) { return nearProps(this, x, y, reach, f); }
  breakProp(p: Prop, by: number) { return breakProp(this, p, by); }











  // ---------------------------------------------------------------- match rules
  score(p: Player): number { return score(this, p); }
  limit(): number { return limit(this); }

}

export { ptName };
