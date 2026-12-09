// The network client: a copy of the match (the "replica") that the renderer and HUD read as
// they would read a local match, kept up to date from the server's snapshots. Everybody
// else is drawn a moment in the past, blended between snapshots. The player's own body is
// moved at once from their own inputs and corrected when the server's answer arrives.
// See docs/MASTERPLAN.md part 4.
import { Sim } from '../sim/sim';
import type { GameMap } from '../sim/gamemap';
import { Car, Char, DT, emptyInput, Input, KIND_COP, KIND_PED, MatchCfg, Player, Proj } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import { WP_COUNT } from '../sim/data/weapons';
import { Edge, Shape } from '../sim/world';
import { updateChar } from '../sim/onfoot';
import { updateCar } from '../sim/driving';
import { stepProj } from '../sim/projectiles';
import { bucket } from '../sim/props';
import { predictContacts } from './predict';
import type { Conn } from './transport';
import { Reader, Writer } from './wire';
import {
  PROTO, C_HELLO, C_INPUT, C_PING, C_ADMIN, C_BYE, C_CALL, S_WELCOME, S_SNAP, S_PONG, S_LOBBY, S_REFUSE,
  SEC_OWN, SEC_PLAYERS, SEC_CHARS, SEC_CARS, SEC_PROJS, SEC_HAZ, SEC_PICKUPS, SEC_PROPS, SEC_GONE, SEC_EVENTS, SEC_END,
  CHAR_FIELDS, CAR_FIELDS, CI, VI, POS, readGroups, packInput, roundInput, unpackOwnChar, unpackOwnCar, unpackEvent, dAng16, dAng8,
  CF_CLIMB, CF_SWAT, CF_SPRINT, CF_SIT, CF_LOW, CF_FIGHT, VF_NPC, VF_SIREN, VF_WET, VF_FIRE, VF_SKID, VF_SLEEP,
} from './protocol';

export interface Hello { name: string; token: string; steerAssist: boolean; autoTarget: boolean; reticle: boolean }
export interface LobbyState { state: 'waiting' | 'playing' | 'ended'; host: number; settings: any; endsIn: number; seats: { name: string; color: number; bot: boolean; ping: number }[] }

/** Everybody else is drawn this many ticks behind the newest snapshot, so there are two to blend between. */
const DELAY = 7;
const KEEP = 32, RING = 256;

interface Hist { t: number; rec: Int32Array }
interface Ent<T> { o: T; h: Hist[]; last: Int32Array | null }
interface SnapMaps { id: number; chars: Map<number, Int32Array>; cars: Map<number, Int32Array> }

export class NetClient {
  /** The copy of the match the view draws. Null until the server has said hello back. */
  sim: Sim | null = null;
  seat = -1;
  state: 'connecting' | 'playing' | 'refused' | 'closed' = 'connecting';
  refused = 0;
  lobby: LobbyState | null = null;
  /** Counts up each time the server starts a new match (the view should start afresh). */
  match = -1;
  token = '';
  /** Round trip to the server in ms, and how the link is doing. */
  ping = 0; link: 'ok' | 'lagging' | 'lost' = 'ok';
  /** Move the player's own body at once, ahead of the server (off: draw it from snapshots like anybody else). */
  predict = true;
  /** How fast the local clock should run to keep the server supplied with inputs: a touch fast, a touch slow, or 1. */
  pace = 1;
  /** For measuring: how far the server's answer was from where the client had put its own body, each snapshot. */
  errLast = 0; errMax = 0; errSum = 0; errN = 0; snapsIn = 0; snapsDropped = 0;
  /** A clock in milliseconds, for timing the round trip finely. Without one it is counted in ticks (the tests have no clock). */
  clock: (() => number) | null = null;
  /** Called when the replica is replaced (the first hello, and each new match). */
  onMatch: () => void = () => {};

  private now = 0; private alpha = 0;
  private off = 0; private offSet = false;
  private chars = new Map<number, Ent<Char>>(); private cars = new Map<number, Ent<Car>>();
  private snaps: SnapMaps[] = []; private lastSnap = 0xffff; private lastTick = -1; private heardAt = 0;
  private evSeen = 0;
  private seq = 0; private inputs: Input[] = []; private sentAt = 0;
  private own: Char | null = null; private ownCar: Car | null = null;
  private sc: Char; private sv: Car; private hasSc = false; private hasSv = false;
  private predicting = false; private predictingCar = false;
  /**
   * The player's own bullets, shown the moment they fire: flown here, harming nothing, until
   * they hit something or run out. The server's copies of those same shots, and its word that
   * they were fired, are passed over (each shot has a number; `shown` is the ones shown here
   * and when).
   */
  private mine = new Set<Proj>();
  private shown = new Map<number, number>();
  private wasShown(n: number | undefined): boolean { const t = n === undefined ? undefined : this.shown.get(n & 255); return t !== undefined && this.now - t < 180; }
  private offX = 0; private offY = 0; private offZ = 0; private offH = 0; private drawn = false;
  private qd: number[] = [];
  private w = new Writer(256);
  private pingAt = -1;

  constructor(private conn: Conn, private map: GameMap & { info?: { checksum: number } }, private hello: Hello) {
    this.sc = { ammo: new Array(WP_COUNT).fill(0), mag: new Array(WP_COUNT).fill(0) } as unknown as Char;
    this.sv = {} as Car;
    for (let i = 0; i < RING; i++) this.inputs.push(emptyInput());
    conn.onMessage = b => this.onMessage(b);
    conn.onClose = () => { if (this.state !== 'refused') this.state = 'closed'; this.link = 'lost'; };
    const w = new Writer(64).u8(C_HELLO).u16(PROTO).str(hello.name).str(hello.token).u8((hello.steerAssist ? 1 : 0) | (hello.autoTarget ? 2 : 0) | (hello.reticle ? 4 : 0));
    conn.send(w.done());
  }

  /** For tests: the newest snapshot as records, by id. */
  newest(): SnapMaps | null { return this.snaps.length ? this.snaps[this.snaps.length - 1] : null; }
  /** Whether the player's own body is being moved ahead of the server right now. */
  get ahead(): boolean { return this.predicting; }
  /** The player's own character in the replica, alive or not. */
  ownChar(): Char | null { return this.own; }
  /** Say one of the fixed call-outs to everybody in the match. */
  call(n: number) { this.conn.send(new Writer(4).u8(C_CALL).u8(n).done()); }
  admin(msg: object) { this.conn.send(new Writer(128).u8(C_ADMIN).str(JSON.stringify(msg)).done()); }
  close() {
    if (this.state === 'closed') return;
    try { this.conn.send(new Writer(2).u8(C_BYE).done()); } catch { /* gone already */ }
    this.state = 'closed';
    this.conn.onMessage = () => {}; this.conn.onClose = () => {};
    this.conn.close();
    this.sim?.restoreWorld();
  }

  // ---------------------------------------------------------------- messages in
  private onMessage(b: Uint8Array) {
    if (this.state === 'closed') return;
    const r = new Reader(b);
    switch (r.u8()) {
      case S_WELCOME: this.welcome(JSON.parse(r.str())); break;
      case S_SNAP: if (this.sim) this.snap(r); break;
      case S_PONG: { const t = r.u32(); this.ping = this.clock ? Math.max(0, Math.round(((this.clock() >>> 0) - t) | 0)) : Math.round((this.now - t) * 1000 / 60); break; }
      case S_LOBBY: {
        this.lobby = JSON.parse(r.str());
        if (this.sim && this.lobby) this.lobby.seats.forEach((s, i) => { const p = this.sim!.players[i]; if (p) { p.name = s.name; p.bot = s.bot; p.color = s.color; } });
        break;
      }
      case S_REFUSE: this.refused = r.u8(); this.state = 'refused'; break;
    }
  }

  private welcome(m: any) {
    if (m.checksum && this.map.info && m.checksum !== this.map.info.checksum) { this.refused = 9; this.state = 'refused'; this.conn.close(); return; }
    this.sim?.restoreWorld();
    const cfg: MatchCfg = { ...m.cfg, seed: 1, replica: true };
    const sim = new Sim(this.map, cfg);
    sim.tick = m.tick; sim.time = m.tick / 60;
    m.seats.forEach((s: any, idx: number) => sim.players.push({
      idx, name: s.name, color: s.color, bot: s.bot, char: -1, frags: 0, points: 0, tagT: 0, kills: 0, deaths: 0, heat: 0, wanted: 0, wrecks: 0, probT: 0, probHeat: 0, respawnT: 0,
      team: -1, wins: 0, out: false, roundKills: 0, run: 0, bestRun: 0, roadkills: 0, blasts: 0, tackles: 0, air: 0, streak: 0, streakT: 0, dx: 0, dy: 0, dcause: '', sprayT: 0, brain: null, opts: { steerAssist: this.hello.steerAssist, autoTarget: this.hello.autoTarget, aimAssist: this.hello.reticle ? 0.06 : 0.17 }, botName: s.name,
    } as Player));
    sim.assignTeams(false);
    sim.human = this.seat = m.seat;
    for (const b of m.broken as number[][]) applyBreak(sim, b[0], b[1], b[2], b[3], b[4]);
    for (const p of m.props as number[][]) { const q = sim.props[p[0]]; if (q) { q.st = p[1]; q.x = p[2]; q.y = p[3]; q.z = p[4]; q.h = p[5]; bucket(sim, q); } }
    this.sim = sim; this.token = m.token; this.match = m.match; this.state = 'playing';
    this.chars.clear(); this.cars.clear(); this.snaps = []; this.lastSnap = 0xffff; this.lastTick = -1; this.evSeen = 0;
    this.own = null; this.ownCar = null; this.predicting = false; this.predictingCar = false; this.offSet = false; this.mine.clear(); this.shown.clear();
    this.offX = this.offY = this.offZ = this.offH = 0;
    this.heardAt = this.now;
    this.onMatch();
  }

  private snap(r: Reader) {
    const sim = this.sim!;
    // (a snapshot can arrive between a drawn frame and the next tick: work from where the body is, not from where it was drawn)
    this.unoffset();
    const id = r.u16(), baseId = r.u16(), tick = r.u32(), ackSeq = r.u16(), qd = r.u8(), flags = r.u8();
    // one that arrives after a newer one is of no use, and one worked out against a snapshot we never had cannot be read
    if (this.lastTick >= 0 && tick <= this.lastTick) { this.snapsDropped++; return; }
    const base = baseId === 0xffff ? null : this.snaps.find(s => s.id === baseId) ?? null;
    if (baseId !== 0xffff && !base) { this.snapsDropped++; return; }
    this.snapsIn++;
    this.lastTick = tick; this.lastSnap = id; this.heardAt = this.now;
    // where the server's clock is against ours
    const sample = tick - this.now;
    if (!this.offSet || Math.abs(sample - this.off) > 20) { this.off = sample; this.offSet = true; } else this.off += (sample - this.off) * 0.05;
    this.qd.push(qd); if (this.qd.length > 10) this.qd.shift();
    const avg = this.qd.reduce((a, b) => a + b, 0) / this.qd.length;
    this.pace = this.qd.length < 10 ? 1 : avg < 0.4 ? 1.02 : avg > 2.5 ? 0.98 : 1;
    sim.over = !!(flags & 1);

    const chars = new Map(base ? base.chars : undefined), cars = new Map(base ? base.cars : undefined);
    this.hasSc = false; this.hasSv = false;
    let gotProjs = false;
    for (;;) {
      const sec = r.u8();
      if (sec === SEC_END) break;
      switch (sec) {
        case SEC_OWN: { const f = r.u8(); if (f & 1) { unpackOwnChar(r, this.sc); this.hasSc = true; } if (f & 2) { unpackOwnCar(r, this.sv); this.hasSv = true; } break; }
        case SEC_PLAYERS: this.readPlayers(r); break;
        case SEC_CHARS: readSection(r, CHAR_FIELDS, chars); break;
        case SEC_CARS: readSection(r, CAR_FIELDS, cars); break;
        case SEC_GONE: { const n = r.u16(), m = r.u16(); for (let i = 0; i < n; i++) chars.delete(r.varint()); for (let i = 0; i < m; i++) cars.delete(r.varint()); break; }
        case SEC_PROJS: this.readProjs(r); gotProjs = true; break;
        case SEC_HAZ: this.readHaz(r); break;
        case SEC_PICKUPS: this.readPickups(r); break;
        case SEC_PROPS: { const n = r.u16(); for (let i = 0; i < n; i++) { const p = sim.props[r.varint()]; const x = r.u16() / POS, y = r.u16() / POS, z = r.i16() / 256, h = dAng8(r.u8()); if (p) { p.x = x; p.y = y; p.z = z; p.h = h; p.moved = true; bucket(sim, p); } } break; }
        case SEC_EVENTS: {
          const n = r.u8(), first = r.u32();
          for (let i = 0; i < n; i++) {
            const ev = unpackEvent(r);
            if (first + i <= this.evSeen) continue;
            this.evSeen = first + i;
            if (ev.t === 'shot' && ev.seat === this.seat && this.wasShown(ev.n)) continue; // (seen and heard when the trigger was pulled)
            if (ev.t === 'break') applyBreak(sim, ev.kind, ev.x, ev.y, ev.l, ev.d);
            if (ev.t === 'prop') { const p = sim.props[ev.id]; if (p) { p.st = ev.st; p.x = ev.x; p.y = ev.y; p.z = ev.z; p.moved = true; bucket(sim, p); } }
            sim.events.push(ev);
          }
          break;
        }
        default: return; // something this build does not know: stop reading rather than guess
      }
    }
    if (!gotProjs) sim.projs = [...this.mine];
    this.snaps.push({ id, chars, cars });
    if (this.snaps.length > KEEP) this.snaps.shift();
    this.applyMaps(tick, chars, cars);
    this.applyOwn(ackSeq);
  }

  private readPlayers(r: Reader) {
    const sim = this.sim!;
    const n = r.u8(); sim.it = r.i8(); const win = r.i8(); sim.winner = win; sim.time = r.u32() / 60;
    sim.winTeam = win >= 0 && sim.players[win] ? sim.players[win].team : -1;
    sim.round = r.u8(); sim.roundGap = r.u8() ? 1 : 0; sim.teamPts[0] = r.u16(); sim.teamPts[1] = r.u16();
    { const nz = r.u8(); for (let i = 0; i < nz; i++) { const owner = r.i8(), prog = r.i8() / 100; const z = sim.zones[i]; if (z) { z.owner = owner; z.prog = prog; } } }
    for (let i = 0; i < n; i++) {
      const frags = r.i16(), points = r.i32(), tagT = r.u16() / 10, kills = r.u16(), deaths = r.u16(), wanted = r.u8(), heat = r.u8(), wrecks = r.u8(), probT = r.u8() / 10, respawnT = r.u8() / 10;
      const char = r.varint() - 1, bot = r.u8() === 1, ping = r.u8() * 4, streak = r.u8();
      const wins = r.u8(), out = r.u8() === 1;
      const bestRun = r.u8(), roadkills = r.u8(), blasts = r.u8(), tackles = r.u8(), air = r.u8();
      const p = sim.players[i]; if (!p) continue;
      p.frags = frags; p.points = points; p.tagT = tagT; p.kills = kills; p.deaths = deaths; p.wanted = wanted; p.heat = heat; p.wrecks = wrecks; p.probT = probT; p.respawnT = respawnT;
      p.char = char; p.bot = bot; p.streak = streak; p.wins = wins; p.out = out; p.bestRun = bestRun; p.roadkills = roadkills; p.blasts = blasts; p.tackles = tackles; p.air = air; (p as Player & { ping?: number }).ping = ping;
    }
  }
  private readProjs(r: Reader) {
    const sim = this.sim!, n = r.u16(), out: Proj[] = [];
    for (let i = 0; i < n; i++) {
      const kb = r.u8(), shot = kb & 64 ? r.u8() : undefined, x = r.u16() / POS, y = r.u16() / POS, z = r.i16() / 256, vx = r.i16() / 128, vy = r.i16() / 128, vz = r.i16() / 128, life = r.u8() / 30;
      if (this.wasShown(shot)) continue; // (one of the player's own, already in the air here)
      out.push({ k: kb & 63, x, y, z, px: x - vx * DT, py: y - vy * DT, pz: z - vz * DT, vx, vy, vz, life, by: -1, src: -1, srcCar: -1, dmg: 0, hit: null, rest: !!(kb & 128), shot });
    }
    for (const p of this.mine) out.push(p);
    sim.projs = out;
  }
  private readHaz(r: Reader) {
    const sim = this.sim!, a = r.u8(), b = r.u8(), c = r.u8();
    sim.fires = []; sim.mines = []; sim.oils = [];
    for (let i = 0; i < a; i++) sim.fires.push({ x: r.u16() / POS, y: r.u16() / POS, z: r.i16() / 256, r: r.u8() / 32, life: r.u8() / 10, by: -1 });
    for (let i = 0; i < b; i++) sim.mines.push({ x: r.u16() / POS, y: r.u16() / POS, z: r.i16() / 256, by: -1, arm: 0, srcCar: -1 });
    for (let i = 0; i < c; i++) sim.oils.push({ x: r.u16() / POS, y: r.u16() / POS, z: r.i16() / 256, life: 1 });
  }
  private readPickups(r: Reader) {
    const sim = this.sim!, n = r.u16();
    const fixed = sim.pickups.filter(p => !p.temp);
    for (let i = 0; i < n; i += 8) { const v = r.u8(); for (let k = 0; k < 8 && i + k < n; k++) if (fixed[i + k]) fixed[i + k].active = !!(v & (1 << k)); }
    const m = r.u8();
    for (let i = 0; i < m; i++) fixed.push({ id: r.varint(), type: r.u8(), active: r.u8() === 1, x: r.u16() / POS, y: r.u16() / POS, z: r.i16() / 256, amount: r.u16(), at: 0, temp: true });
    sim.pickups = fixed;
  }

  // ---------------------------------------------------------------- the replica's people and vehicles
  private applyMaps(tick: number, chars: Map<number, Int32Array>, cars: Map<number, Int32Array>) {
    const sim = this.sim!;
    for (const [id, rec] of cars) {
      let e = this.cars.get(id);
      if (!e) {
        const o = sim.addCar(rec[VI.type], rec[VI.x] / POS, rec[VI.y] / POS, rec[VI.z] / 256, dAng16(rec[VI.h]));
        sim.carMap.delete(o.id); o.id = id; sim.carMap.set(id, o);
        e = { o, h: [], last: null }; this.cars.set(id, e);
      }
      // (only a changed record marks a moment on its path: one that is merely not due to be sent again says nothing new)
      if (e.last !== rec && !this.stale(rec, e.last, tick)) { this.carFields(e.o, rec, e.last); e.h.push({ t: tick, rec }); if (e.h.length > 8) e.h.shift(); e.last = rec; }
    }
    for (const [id, e] of this.cars) if (!cars.has(id)) { this.cars.delete(id); sim.carMap.delete(id); const i = sim.cars.indexOf(e.o); if (i >= 0) sim.cars.splice(i, 1); if (e.o === this.ownCar) this.ownCar = null; }
    for (const [id, rec] of chars) {
      let e = this.chars.get(id);
      if (!e) {
        const o = sim.addChar(rec[CI.kind], rec[CI.x] / POS, rec[CI.y] / POS, rec[CI.z] / 256);
        sim.charMap.delete(o.id); o.id = id; sim.charMap.set(id, o);
        o.h = dAng16(rec[CI.h]);
        e = { o, h: [], last: null }; this.chars.set(id, e);
      }
      // somebody who has just got out of a vehicle (or into one) has no path to blend along
      if (e.last && (e.last[CI.car] !== 0) !== (rec[CI.car] !== 0)) e.h.length = 0;
      if (e.last !== rec && !this.stale(rec, e.last, tick)) { this.charFields(e.o, rec, e.last); e.h.push({ t: tick, rec }); if (e.h.length > 8) e.h.shift(); e.last = rec; }
    }
    for (const [id, e] of this.chars) if (!chars.has(id)) { this.chars.delete(id); sim.charMap.delete(id); const i = sim.chars.indexOf(e.o); if (i >= 0) sim.chars.splice(i, 1); if (e.o === this.own) this.own = null; }
    sim.nextId = 1e9; // ids are the server's; nothing made here may collide with them
  }

  /**
   * Somebody far off is sent every other snapshot, and in between the server leaves them as they
   * were in the snapshot it is counting changes from. When acknowledgements run late that one is
   * older than what was last heard of them: such a record is news already overtaken, and following
   * it would draw them stepping back along their own path. (Each record is marked, the first time
   * it is seen, with the tick it arrived on.)
   */
  private born = new WeakMap<Int32Array, number>();
  private stale(rec: Int32Array, last: Int32Array | null, tick: number): boolean {
    let t = this.born.get(rec);
    if (t === undefined) { t = tick; this.born.set(rec, t); }
    return !!last && t < (this.born.get(last) ?? -1);
  }

  private charFields(c: Char, r: Int32Array, was: Int32Array | null) {
    const f = r[CI.flags];
    const own = c === this.own;
    c.kind = r[CI.kind]; c.player = r[CI.player]; c.color = r[CI.color];
    c.swat = !!(f & CF_SWAT);
    if (!was && c.dead !== !!(f & 1)) c.deadT = f & 1 ? 30 : 0; // already down when first seen: an old body, not a fresh fall
    if (!own || !this.predicting) {
      c.dead = !!(f & 1); c.grounded = !!(f & 2); c.climb = f & CF_CLIMB ? 1 : 0; c.sprinting = !!(f & CF_SPRINT);
      c.car = r[CI.car] - 1; c.door = r[CI.door]; c.doorT = r[CI.doorT] / 60; c.wp = r[CI.wp];
      c.vx = r[CI.vx] / 128; c.vy = r[CI.vy] / 128;
      const t = (k: number, cur: number) => (!was || was[k] !== r[k] ? r[k] / 30 : cur);
      c.rollT = t(CI.rollT, c.rollT); c.stunT = t(CI.stunT, c.stunT); c.burnT = t(CI.burnT, c.burnT); c.invisT = t(CI.invisT, c.invisT); c.invulnT = t(CI.invulnT, c.invulnT); c.ddT = t(CI.ddT, c.ddT);
      c.hp = r[CI.hp];
      // (swimming, or climbing out: only whether, for how they are drawn)
      c.drownT = r[CI.swim] === 1 ? Math.max(c.drownT, 0.01) : 0; c.mantleT = r[CI.swim] === 2 ? 0.01 : 0;
    }
    c.arrestT = r[CI.arrest] ? Math.max(c.arrestT, 0.5) : 0;
    if (c.kind === KIND_PED) {
      const a = c.ai ?? (c.ai = {});
      a.role = r[CI.role] ? r[CI.role] - 1 : null; a.skin = r[CI.skin] || 0; a.towel = r[CI.towel];
      a.mode = f & CF_FIGHT ? 'fight' : f & CF_LOW ? 'cower' : f & CF_SIT ? 'post' : 'walk'; a.sit = !!(f & CF_SIT); a.back = false; a.kneel = false;
    } else if (c.kind === KIND_COP) { (c.ai ?? (c.ai = {})).target = r[CI.target]; }
    else if (r[CI.skin]) (c.ai ?? (c.ai = {})).skin = r[CI.skin];
  }

  private carFields(c: Car, r: Int32Array, was: Int32Array | null) {
    const f = r[VI.flags], own = c === this.ownCar && this.predictingCar;
    c.type = r[VI.type]; c.color = r[VI.color];
    c.npc = !!(f & VF_NPC); c.siren = !!(f & VF_SIREN); c.sleeping = !!(f & VF_SLEEP);
    c.driver = r[VI.driver] - 1; c.rider = r[VI.rider] - 1;
    c.cop = r[VI.cop] > -2 ? ({ target: r[VI.cop], state: 'drive', crew: 0, out: [], t: 0 }) : null;
    if (!was && (f & 1)) c.deadT = 30;
    if (own) return;
    c.dead = !!(f & 1); c.grounded = !!(f & 2); c.wet = !!(f & VF_WET); c.fireT = f & VF_FIRE ? Math.max(c.fireT, 0.1) : -1; c.skid = f & VF_SKID ? 1 : 0;
    c.vx = r[VI.vx] / 128; c.vy = r[VI.vy] / 128;
    c.hp = r[VI.hp] / 255 * CARS[c.type].hp; c.sinkT = r[VI.sinkT] / 30; c.over = r[VI.over];
    c.rotor = r[VI.rotor] / 255; c.door = r[VI.door] / 255; c.doorSide = r[VI.doorSide];
  }

  // ---------------------------------------------------------------- the player's own body
  private applyOwn(ackSeq: number) {
    const sim = this.sim!;
    const me = sim.players[this.seat];
    const ent = me ? this.chars.get(me.char) : undefined;
    const own = ent ? ent.o : null;
    this.own = own;
    if (!own || !this.hasSc || this.sc.id !== own.id) { this.predicting = false; this.predictingCar = false; this.ownCar = null; return; }
    const sc = this.sc;
    const carEnt = this.hasSv ? this.cars.get(this.sv.id) : undefined;
    // (the car is theirs to move ahead of the server only if they are at its wheel: riding beside the driver, they are carried)
    const car = carEnt && sc.car === this.sv.id && carEnt.o.driver === own.id ? carEnt.o : null;
    // Things the server does to the body that the client does not act out for itself: then it is drawn from snapshots like anybody else.
    const can = this.predict && !sc.dead && sc.arrestT <= 0 && sc.stunT <= 0 && sc.onCar < 0 && (sc.car < 0 ? sc.door === 0 : !!car && !this.sv.dead && sc.door === 0);
    const bx = own.x, by = own.y, bz = own.z, bh = car ? car.h : own.h, was = this.predicting, wasCar = this.ownCar;
    const cbx = car ? car.x : 0, cby = car ? car.y : 0, cbz = car ? car.z : 0;
    const mag = own.mag; for (let i = 0; i < WP_COUNT; i++) mag[i] = this.sc.mag[i];
    const ammo = own.ammo, input = own.input, ai = own.ai, kind = own.kind, player = own.player, color = own.color, px = own.px, py = own.py, pz = own.pz, walk = own.walk;
    Object.assign(own, sc);
    own.ammo = ammo; for (let i = 0; i < WP_COUNT; i++) ammo[i] = sc.ammo[i];
    own.mag = mag;
    own.input = input; own.ai = ai; own.kind = kind; own.player = player; own.color = color; own.walk = walk;
    this.ownCar = car;
    if (!can) {
      // back to where it was; frame() goes on placing it from the snapshots. If it was being
      // moved ahead until now, it is eased from where it was drawn to where the snapshots have it.
      own.x = bx; own.y = by; own.z = bz; own.px = px; own.py = py; own.pz = pz;
      if (was) this.hand = { x: wasCar ? wasCar.x : bx, y: wasCar ? wasCar.y : by, z: wasCar ? wasCar.z : bz };
      this.predicting = false; this.predictingCar = false;
      if (!was && !this.hand) this.offX = this.offY = this.offZ = 0;
      this.offH = 0;
      return;
    }
    if (car) { const pxc = car.px, pyc = car.py, pzc = car.pz, ph = car.ph; Object.assign(car, this.sv); car.px = pxc; car.py = pyc; car.pz = pzc; car.ph = ph; }
    this.predicting = true; this.predictingCar = !!car;
    // run again every input the server has not answered yet
    const n = (this.seq - ackSeq) & 0xffff;
    if (n < RING - 1) for (let k = n - 1; k >= 0; k--) this.predictOne(this.inputs[(this.seq - k) & (RING - 1)]);
    // (ground gone over again is not walked twice: the legs keep the stride they had)
    own.px = px; own.py = py; own.pz = pz; own.walk = walk;
    if (!was || wasCar !== car) {
      // taking the body up again: ease from where the snapshots had it drawn to where it is now
      const ex = (car && wasCar === car ? cbx : bx) - (car ? car.x : own.x), ey = (car && wasCar === car ? cby : by) - (car ? car.y : own.y), ez = (car && wasCar === car ? cbz : bz) - (car ? car.z : own.z);
      this.hand = null; this.offH = 0;
      if (Math.hypot(ex, ey, ez) < 3) { this.offX = ex; this.offY = ey; this.offZ = ez; } else this.offX = this.offY = this.offZ = 0;
      return;
    }
    // How far the answer moved the body from where it was being drawn. It is not shown as a
    // jump: the body is drawn that much off, and the offset is let go over a moment.
    const ex = (car ? cbx : bx) - (car ? car.x : own.x), ey = (car ? cby : by) - (car ? car.y : own.y), ez = (car ? cbz : bz) - (car ? car.z : own.z);
    const err = Math.hypot(ex, ey, ez);
    this.errLast = err; this.errSum += err; this.errN++; if (err > this.errMax) this.errMax = err;
    if (err > (car ? 3 : 2)) { this.offX = this.offY = this.offZ = this.offH = 0; return; }
    if (err > 1e-4) { this.offX += ex; this.offY += ey; this.offZ += ez; }
    const eh = wrap(bh - (car ? car.h : own.h));
    if (Math.abs(eh) > 1.05) this.offH = 0; else if (Math.abs(eh) > 1e-4) this.offH += eh;
  }

  /** Act out one input on the player's own body, deciding nothing but where it goes. */
  /** `fresh`: the tick is one the player has not lived before, so a shot fired in it is shown. */
  private predictOne(inp: Input, fresh = false) {
    const sim = this.sim!, own = this.own!, n = sim.events.length, np = sim.projs.length;
    Object.assign(own.input, inp);
    sim.predicting = true; sim.showShots = fresh;
    updateChar(sim, own);
    if (this.ownCar && own.car === this.ownCar.id) { updateCar(sim, this.ownCar); own.x = this.ownCar.x; own.y = this.ownCar.y; own.z = this.ownCar.z; }
    else predictContacts(sim, own);
    sim.predicting = false; sim.showShots = false;
    // nothing that happened is news (the server will say), except the player's own shot just fired
    let keep = n;
    for (let i = n; i < sim.events.length; i++) { const e = sim.events[i]; if (fresh && e.t === 'shot' && e.n !== undefined) { sim.events[keep++] = e; this.shown.set(e.n & 255, this.now); } }
    sim.events.length = keep;
    for (let i = np; i < sim.projs.length; i++) this.mine.add(sim.projs[i]);
  }

  // ---------------------------------------------------------------- the local clock
  /** One sixtieth of a second: take the player's input, send it on, move their own body, and run down the timers. */
  step(input: Input) {
    const sim = this.sim;
    this.now++;
    if (this.now - this.heardAt > 300) this.link = 'lost'; else if (this.now - this.heardAt > 30) this.link = 'lagging'; else this.link = 'ok';
    if (!sim || this.state !== 'playing') return;
    this.unoffset();
    this.seq = (this.seq + 1) & 0xffff;
    const inp = roundInput(input, this.inputs[this.seq & (RING - 1)]);
    if ((this.now & 1) === 0) {
      const w = this.w.reset(), n = Math.min(4, this.seq);
      w.u8(C_INPUT).u16(this.seq).u16(this.lastSnap).u8(Math.min(255, this.ping >> 2)).u8(n);
      for (let k = 0; k < n; k++) packInput(w, this.inputs[(this.seq - k) & (RING - 1)]);
      this.conn.send(w.done());
    }
    if (this.now % 60 === 0) this.conn.send(new Writer(8).u8(C_PING).u32(this.clock ? this.clock() >>> 0 : this.now).done());
    sim.tick++; sim.time += DT;
    if (this.own && this.predicting) this.predictOne(inp, true);
    // the offset that hides a correction is let go, a quarter at a time
    this.offX *= 0.8; this.offY *= 0.8; this.offZ *= 0.8; this.offH *= 0.75;
    if (Math.abs(this.offX) + Math.abs(this.offY) + Math.abs(this.offZ) < 0.002) this.offX = this.offY = this.offZ = 0;
    for (const e of this.chars.values()) {
      const c = e.o;
      if (c.dead) c.deadT += DT;
      if (c === this.own && this.predicting) continue;
      if (c.rollT > 0) c.rollT -= DT; if (c.stunT > 0) c.stunT -= DT; if (c.burnT > 0) c.burnT -= DT; if (c.invisT > 0) c.invisT -= DT; if (c.invulnT > 0) c.invulnT -= DT; if (c.ddT > 0) c.ddT -= DT;
      if (c.doorT > 0) c.doorT -= DT;
    }
    for (const e of this.cars.values()) if (e.o.dead) e.o.deadT += DT;
    if (!sim.over) for (const p of sim.players) { if (p.respawnT > 0) p.respawnT -= DT; if (p.probT > 0) p.probT -= DT; if (p.idx === sim.it && sim.cfg.mode === 'tag') p.tagT += DT; }
    if (this.mine.size) {
      // the player's own bullets fly by the game's own rules, with every outcome switched off
      const ne = sim.events.length;
      sim.predicting = true;
      for (const p of this.mine) if (stepProj(sim, p)) this.mine.delete(p);
      sim.predicting = false; sim.events.length = ne;
      sim.projs = sim.projs.filter(p => p.src < 0 || this.mine.has(p)); // (the ones flown here are the only ones that know who fired them)
    }
    for (const p of sim.projs) { if (p.rest || this.mine.has(p)) continue; p.px = p.x; p.py = p.y; p.pz = p.z; p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; p.life -= DT; }
    sim.buildGrids();
  }

  /**
   * Before each drawn frame: put everybody else where they were a moment ago, blended between
   * the snapshots either side, and shift the player's own body by whatever correction is
   * still being let go. alpha is how far the frame is into the current tick.
   */
  frame(alpha: number) {
    const sim = this.sim;
    if (!sim) return;
    this.unoffset();
    const rt = this.now + alpha + this.off - DELAY;
    for (const e of this.cars.values()) {
      const c = e.o;
      if (c === this.ownCar && this.predictingCar) continue;
      const b = blend(e.h, rt, 6);
      if (!b) continue;
      const A = b.a, B = b.b, t = b.t, x = (A[VI.x] + (B[VI.x] - A[VI.x]) * t) / POS, y = (A[VI.y] + (B[VI.y] - A[VI.y]) * t) / POS;
      c.x = x + b.ex * A[VI.vx] / 128 * DT; c.y = y + b.ex * A[VI.vy] / 128 * DT;
      c.z = (A[VI.z] + (B[VI.z] - A[VI.z]) * t) / 256;
      c.h = dAng16(A[VI.h]) + wrap(dAng16(B[VI.h]) - dAng16(A[VI.h])) * t;
      c.turret = dAng16(A[VI.turret]) + wrap(dAng16(B[VI.turret]) - dAng16(A[VI.turret])) * t;
      c.pitch = (A[VI.pitch] + (B[VI.pitch] - A[VI.pitch]) * t) / 40; c.roll = (A[VI.roll] + (B[VI.roll] - A[VI.roll]) * t) / 40;
      c.px = c.x; c.py = c.y; c.pz = c.z; c.ph = c.h;
    }
    for (const e of this.chars.values()) {
      const c = e.o;
      if (c === this.own && this.predicting) continue;
      if (c.car >= 0) { const car = sim.carMap.get(c.car); if (car) { c.x = c.px = car.x; c.y = c.py = car.y; c.z = c.pz = car.z; c.h = car.h; } continue; }
      const b = blend(e.h, rt, 3);
      if (!b) continue;
      const A = b.a, B = b.b, t = b.t, ox = c.x, oy = c.y;
      c.x = (A[CI.x] + (B[CI.x] - A[CI.x]) * t) / POS + b.ex * A[CI.vx] / 128 * DT;
      c.y = (A[CI.y] + (B[CI.y] - A[CI.y]) * t) / POS + b.ex * A[CI.vy] / 128 * DT;
      c.z = (A[CI.z] + (B[CI.z] - A[CI.z]) * t) / 256;
      c.h = dAng16(A[CI.h]) + wrap(dAng16(B[CI.h]) - dAng16(A[CI.h])) * t;
      c.px = c.x; c.py = c.y; c.pz = c.z;
      if (!c.dead) c.walk += Math.min(0.5, Math.hypot(c.x - ox, c.y - oy));
    }
    // the player's own body drawn from snapshots, just after it stopped being moved ahead: eased across
    if (this.own && !this.predicting) {
      const c = this.own, car = c.car >= 0 ? sim.carMap.get(c.car) ?? null : null, o = car ?? c;
      if (this.hand) {
        const ex = this.hand.x - o.x, ey = this.hand.y - o.y, ez = this.hand.z - o.z;
        this.hand = null;
        if (Math.hypot(ex, ey, ez) < 3) { this.offX = ex; this.offY = ey; this.offZ = ez; } else this.offX = this.offY = this.offZ = 0;
      }
      if (this.offX || this.offY || this.offZ) {
        if (car) { car.x += this.offX; car.y += this.offY; car.z += this.offZ; car.px = car.x; car.py = car.y; car.pz = car.z; }
        c.x += this.offX; c.y += this.offY; c.z += this.offZ; c.px = c.x; c.py = c.y; c.pz = c.z;
      }
    }
    // the player's own body, drawn where it was before the last correction and easing to where it is
    if (this.own && this.predicting && (this.offX || this.offY || this.offZ || this.offH)) {
      const o = this.ownCar && this.predictingCar ? this.ownCar : null, c = this.own;
      if (o) { o.x += this.offX; o.y += this.offY; o.z += this.offZ; o.px += this.offX; o.py += this.offY; o.pz += this.offZ; o.h += this.offH; o.ph += this.offH; }
      c.x += this.offX; c.y += this.offY; c.z += this.offZ; c.px += this.offX; c.py += this.offY; c.pz += this.offZ; if (!o) c.h += this.offH;
      this.drawn = true; this.dX = this.offX; this.dY = this.offY; this.dZ = this.offZ; this.dH = this.offH; this.dCar = o;
    }
  }
  private dX = 0; private dY = 0; private dZ = 0; private dH = 0; private dCar: Car | null = null;
  /** Where the player's own body was last drawn while it was being moved ahead, when that has just stopped. */
  private hand: { x: number; y: number; z: number } | null = null;
  /** Take the drawing offset back off, so the next tick starts from where the body really is. */
  private unoffset() {
    if (!this.drawn) return;
    this.drawn = false;
    const c = this.own, o = this.dCar;
    if (o) { o.x -= this.dX; o.y -= this.dY; o.z -= this.dZ; o.px -= this.dX; o.py -= this.dY; o.pz -= this.dZ; o.h -= this.dH; o.ph -= this.dH; }
    if (c) { c.x -= this.dX; c.y -= this.dY; c.z -= this.dZ; c.px -= this.dX; c.py -= this.dY; c.pz -= this.dZ; if (!o) c.h -= this.dH; }
    this.dCar = null;
  }
}

/** People or vehicles that are new or have changed, read over what was known of each. */
function readSection(r: Reader, fields: typeof CHAR_FIELDS | typeof CAR_FIELDS, into: Map<number, Int32Array>) {
  const n = r.u16();
  for (let i = 0; i < n; i++) {
    const v = r.varint(), id = Math.floor(v / 4), mask = r.u8();
    const was = v & 1 ? null : into.get(id) ?? null;
    // (a short step: x and y as a byte each from where they were)
    const dx = v & 2 ? r.i8() : 0, dy = v & 2 ? r.i8() : 0;
    const rec = readGroups(r, fields as any, was, mask);
    if (v & 2) { rec[0] += dx; rec[1] += dy; }
    into.set(id, rec);
  }
}

const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

/** The two records either side of a moment, and how far between them it is. Past the newest, carry on for at most `carry` ticks. */
const OUT = { a: null as unknown as Int32Array, b: null as unknown as Int32Array, t: 0, ex: 0 };
function blend(h: Hist[], rt: number, carry: number): typeof OUT | null {
  const n = h.length;
  if (!n) return null;
  if (rt >= h[n - 1].t) { OUT.a = OUT.b = h[n - 1].rec; OUT.t = 0; OUT.ex = Math.min(carry, rt - h[n - 1].t); return OUT; }
  for (let i = n - 2; i >= 0; i--) if (h[i].t <= rt) { OUT.a = h[i].rec; OUT.b = h[i + 1].rec; OUT.t = (rt - h[i].t) / (h[i + 1].t - h[i].t); OUT.ex = 0; return OUT; }
  OUT.a = OUT.b = h[0].rec; OUT.t = 0; OUT.ex = 0;
  return OUT;
}

/** Break a pane or a rail in the replica's world, remembering it so the shared map can be mended afterwards. */
function applyBreak(sim: Sim, kind: number, x: number, y: number, l: number, d: number) {
  const w = sim.world;
  if (!w.inb(x, y) || l < 0 || l >= w.lv) return;
  const i = w.idx(x, y, l);
  if (kind === 0) {
    if (w.shape[i] !== Shape.Glass) return;
    sim.broken.push({ kind: 0, x, y, l, d: 0, was: w.shape[i], mat: w.mat[i] });
    w.shape[i] = Shape.Empty; w.mat[i] = 0; sim.nav.refreshColumn(x, y);
  } else {
    if (!(w.edgeMask[i] & (1 << d))) return;
    sim.broken.push({ kind: 1, x, y, l, d, was: w.edgeType[i], mat: 0 });
    w.setEdge(x, y, l, d, Edge.None);
  }
}
