// The match server: one real match, and the people connected to it. It applies each
// player's inputs, steps the simulation, and sends every client a snapshot of what is near
// them. It has no clock, no timers and no sockets of its own: whoever owns it (a Durable
// Object, a Node process, a Web Worker, a test) hands it connections and calls tick() sixty
// times a second. See docs/archive/MASTERPLAN.md part 4.
import { isMode } from '../sim/data/modes';
import { Sim } from '../sim/sim';
import type { GameMap } from '../sim/gamemap';
import { Car, Char, defaultCfg, emptyInput, Ev, Input, MatchCfg, PK_BULLET, CALLS } from '../sim/defs';
import type { Conn } from './transport';
import { Reader, Writer } from './wire';
import {
  PROTO, C_HELLO, C_INPUT, C_PING, C_ADMIN, C_BYE, C_CALL, S_WELCOME, S_SNAP, S_PONG, S_LOBBY, S_REFUSE,
  REFUSE_PROTO, REFUSE_FULL, REFUSE_KICKED,
  SEC_OWN, SEC_PLAYERS, SEC_CHARS, SEC_CARS, SEC_PROJS, SEC_HAZ, SEC_PICKUPS, SEC_PROPS, SEC_GONE, SEC_EVENTS, SEC_END,
  CHAR_FIELDS, CAR_FIELDS, recordOf, diffMask, writeGroups, unpackInput, packOwnChar, packOwnCar, packEvent, cleanName,
  qPos, qZ, qVel, qAng8,
} from './protocol';

/** How far (the larger of the x and y distances, in blocks) a client is told about things, and how far before it is told they have gone. */
export const INTEREST = 44, INTEREST_OUT = 50;
/** Beyond this, people of the city and traffic are sent at half the rate. */
export const THIN = 16;
/** A snapshot goes out every this many ticks. */
export const SNAP_EVERY = 3;
const KEEP = 32;          // snapshots remembered per client, to send changes against
const SILENT_TICKS = 600; // a client that says nothing for this long is gone
const EMPTY_TICKS = 1800; // a match nobody is in for this long is over
const END_SHOW = 720;     // how long the results stand before the next match
const QUEUE_MAX = 5, QUEUE_TRIM = 3;
const HIST = 20;          // ticks of where everybody was, for shots fired by somebody whose view is behind
const REWIND_MAX = 16;    // the most a shot is carried back: about a quarter of a second

export interface MatchSettings {
  map: string; mode: MatchCfg['mode']; length: number; seats: number; difficulty: number; cops: number;
  /** Straight into play (quick play), or wait in the lobby for the host to start (a private match). */
  quick: boolean;
}
export const defaultSettings = (): MatchSettings => ({ map: 'saltmarsh2', mode: 'dm', length: 1, seats: 8, difficulty: 1, cops: 2, quick: true });

export function settingsCfg(s: MatchSettings, seed: number): MatchCfg {
  const L = Math.max(0, Math.min(2, s.length | 0));
  return {
    ...defaultCfg(), mode: s.mode, human: false, bots: s.seats, seats: s.seats, difficulty: s.difficulty, copCap: s.cops,
    roundLimit: [2, 3, 5][L], capLimit: [250, 500, 800][L],
    fragLimit: s.mode === 'tdm' ? [10, 20, 30][L] : [5, 10, 20][L], pointLimit: [15000, 30000, 60000][L], tagLimit: [60, 90, 150][L], timeLimit: [300, 600, 900][L],
    seed, viewRange: 28, aimAssist: 0.17,
  };
}

interface SnapRec { id: number; chars: Map<number, Int32Array>; cars: Map<number, Int32Array>; evTo: number }

class Client {
  seat = -1; name = 'Player'; token = '';
  opts = { steerAssist: true, autoTarget: true, aimAssist: 0.17 };
  queue: { seq: number; inp: Input }[] = [];
  lastSeq = 0; newest = -1; last: Input = emptyInput(); starved = 0;
  heard = 0; rtt = 0;
  snaps: SnapRec[] = []; snapId = 0; acked = -1;
  events: { n: number; ev: Ev }[] = []; evNext = 1;
  fx = 0; fy = 0; // where this client is looking, kept from when its character was last alive
  pickSent = ''; playersSent = ''; sinceFull = 0;
  welcomed = false; calledAt = -999;
  constructor(public conn: Conn) {}
}

export class MatchServer {
  sim: Sim;
  clients: Client[] = [];
  state: 'waiting' | 'playing' | 'ended' = 'playing';
  tickN = 0;
  /** Called when nobody has been in the match for a while: the owner should shut it down. */
  onEmpty: () => void = () => {};
  /** Called when the number of people changes (for a lobby's list). */
  onCount: (humans: number) => void = () => {};
  /** Seats a person held and left, so they can have them back: token to seat and the tick they left. */
  private held = new Map<string, { seat: number; at: number }>();
  private emptyFor = 0; private endFor = 0; private matchN = 0;
  private host: Client | null = null;
  private w = new Writer(8192);
  // where every player's character and every vehicle has been, for the last HIST ticks
  private hist: Map<number, Float32Array>[] = [];
  // props that have moved lately: id to the snapshots left in which to say so
  private propSeen = new Float32Array(0); private propDirty = new Map<number, number>();
  /** Carry a bullet forward against where its target was when the shooter saw it (see rewindShots). Off only to measure what it buys. */
  rewind = true;
  /** Counters for measuring: time spent, bytes sent. */
  stats = { snaps: 0, bytes: 0, full: 0, starved: 0, own: 0, players: 0, chars: 0, cars: 0, rest: 0, events: 0 };

  constructor(public map: GameMap & { info?: { name: string; checksum: number } }, public settings: MatchSettings, private seed: number) {
    this.state = settings.quick ? 'playing' : 'waiting';
    this.sim = this.newSim();
  }

  private newSim(): Sim {
    const sim = new Sim(this.map, settingsCfg(this.settings, this.seed));
    this.propSeen = new Float32Array(sim.props.length * 2);
    for (let i = 0; i < sim.props.length; i++) { this.propSeen[i * 2] = sim.props[i].x; this.propSeen[i * 2 + 1] = sim.props[i].y; }
    this.propDirty.clear(); this.hist = [];
    return sim;
  }

  humans(): number { let n = 0; for (const c of this.clients) if (c.seat >= 0) n++; return n; }

  // ---------------------------------------------------------------- connections
  connect(conn: Conn) {
    const cl = new Client(conn);
    cl.heard = this.tickN;
    this.clients.push(cl);
    conn.onMessage = b => { try { this.onMessage(cl, b); } catch { /* a malformed message is ignored */ } };
    conn.onClose = () => this.drop(cl);
  }

  private drop(cl: Client, refuse = 0) {
    const i = this.clients.indexOf(cl);
    if (i < 0) return;
    this.clients.splice(i, 1);
    if (refuse) { cl.conn.send(new Writer(4).u8(S_REFUSE).u8(refuse).done()); }
    if (cl.seat >= 0) {
      this.sim.seatRelease(cl.seat);
      if (cl.token) this.held.set(cl.token, { seat: cl.seat, at: this.tickN });
      cl.seat = -1;
    }
    cl.conn.onMessage = () => {}; cl.conn.onClose = () => {};
    cl.conn.close();
    if (this.host === cl) this.host = this.clients.find(c => c.seat >= 0) ?? null;
    this.onCount(this.humans());
    this.lobby();
  }

  private onMessage(cl: Client, b: Uint8Array) {
    if (b.length < 1 || b.length > 512) return;
    cl.heard = this.tickN;
    const r = new Reader(b);
    switch (r.u8()) {
      case C_HELLO: this.hello(cl, r); break;
      case C_INPUT: {
        if (cl.seat < 0) return;
        const newest = r.u16(), ack = r.u16(); cl.rtt = r.u8() * 4;
        const n = Math.min(4, r.u8());
        if (ack !== 0xffff) this.ack(cl, ack);
        // newest first; keep the ones not yet seen, oldest first
        const got: { seq: number; inp: Input }[] = [];
        for (let k = 0; k < n; k++) {
          const seq = (newest - k) & 0xffff;
          const inp = unpackInput(r);
          if (cl.newest < 0 || ((seq - cl.newest) & 0xffff) < 0x8000 && seq !== cl.newest) got.unshift({ seq, inp });
        }
        for (const g of got) cl.queue.push(g);
        if (got.length) cl.newest = got[got.length - 1].seq;
        if (cl.queue.length > QUEUE_MAX) cl.queue.splice(0, cl.queue.length - QUEUE_TRIM);
        break;
      }
      case C_PING: { const t = r.u32(); cl.conn.send(new Writer(12).u8(S_PONG).u32(t).u32(this.sim.tick).done()); break; }
      case C_ADMIN: if (cl === this.host) this.admin(r.str()); break;
      case C_CALL: {
        // one of the fixed call-outs, to everybody, at most one every three seconds
        const n = r.u8();
        if (cl.seat < 0 || n >= CALLS.length || this.tickN - cl.calledAt < 180) break;
        cl.calledAt = this.tickN;
        for (const o of this.clients) if (o.seat >= 0) o.events.push({ n: o.evNext++, ev: { t: 'call', player: cl.seat, n } });
        break;
      }
      case C_BYE: this.drop(cl); break;
    }
  }

  private hello(cl: Client, r: Reader) {
    if (cl.seat >= 0) return;
    if (r.u16() !== PROTO) { this.drop(cl, REFUSE_PROTO); return; }
    cl.name = cleanName(r.str());
    const token = r.str().slice(0, 32);
    const ob = r.u8();
    cl.opts = { steerAssist: !!(ob & 1), autoTarget: !!(ob & 2), aimAssist: ob & 4 ? 0.06 : 0.17 };
    // their old seat, if they were here a moment ago and nobody has taken it; else the first a bot is playing
    let seat = -1;
    const old = token ? this.held.get(token) : undefined;
    if (old && this.tickN - old.at < 7200 && this.sim.players[old.seat]?.bot) seat = old.seat;
    if (token) this.held.delete(token);
    if (seat < 0) seat = this.sim.players.findIndex(p => p.bot);
    if (seat < 0) { this.drop(cl, REFUSE_FULL); return; }
    cl.token = token || `${this.seed.toString(36)}-${this.tickN.toString(36)}-${seat}-${this.clients.length}`;
    cl.seat = seat;
    this.sim.seatTake(seat, cl.name, cl.opts);
    if (!this.host) this.host = cl;
    this.welcome(cl);
    this.onCount(this.humans());
    this.lobby();
  }

  private welcome(cl: Client) {
    const sim = this.sim;
    const props: number[][] = [];
    for (const p of sim.props) if (p.st !== 0 || p.x !== p.hx || p.y !== p.hy) props.push([p.id, p.st, +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +p.h.toFixed(3)]);
    const { seed: _seed, ...cfg } = sim.cfg;
    const msg = {
      proto: PROTO, seat: cl.seat, tick: sim.tick, match: this.matchN, map: this.settings.map, checksum: this.map.info?.checksum ?? 0, cfg,
      seats: sim.players.map(p => ({ name: p.name, color: p.color, bot: p.bot })),
      broken: sim.broken.map(b => [b.kind, b.x, b.y, b.l, b.d]), props, token: cl.token, state: this.state,
    };
    cl.snaps = []; cl.acked = -1; cl.events = []; cl.queue = []; cl.newest = -1; cl.pickSent = ''; cl.playersSent = '';
    cl.welcomed = true;
    cl.conn.send(new Writer(1024).u8(S_WELCOME).str(JSON.stringify(msg)).done());
  }

  /** Tell everybody who is here and what the match is. */
  private lobby() {
    const sim = this.sim;
    const msg = JSON.stringify({
      state: this.state, host: this.host ? this.host.seat : -1, settings: this.settings, endsIn: this.state === 'ended' ? Math.ceil((END_SHOW - this.endFor) / 60) : 0,
      seats: sim.players.map(p => { const c = this.clients.find(x => x.seat === p.idx); return { name: p.name, color: p.color, bot: p.bot, ping: c ? c.rtt : 0 }; }),
    });
    const b = new Writer(512).u8(S_LOBBY).str(msg).done();
    for (const c of this.clients) if (c.seat >= 0) c.conn.send(b);
  }

  private admin(text: string) {
    let m: any; try { m = JSON.parse(text); } catch { return; }
    if (m.start && this.state === 'waiting') { this.state = 'playing'; this.lobby(); }
    if (m.rematch && this.state === 'ended') this.rematch();
    if (typeof m.kick === 'number') { const c = this.clients.find(x => x.seat === m.kick && x !== this.host); if (c) this.drop(c, REFUSE_KICKED); }
    if (m.settings && this.state !== 'playing') {
      const s = m.settings, cur = this.settings;
      // (the map is the owner's to change: it has to be loaded, which this class cannot do)
      // (nor are there ever fewer seats than the people already in them need)
      const next: MatchSettings = {
        map: cur.map, quick: cur.quick, mode: isMode(s.mode) ? s.mode : cur.mode,
        length: clampInt(s.length, 0, 2, cur.length), seats: clampInt(s.seats, Math.max(2, ...this.clients.map(c => c.seat + 1)), 8, cur.seats), difficulty: clampInt(s.difficulty, 0, 2, cur.difficulty), cops: clampInt(s.cops, 0, 3, cur.cops),
      };
      this.settings = next;
      if (this.state === 'waiting') this.restart();
      this.lobby();
    }
  }

  /** A new match on the same map, with everybody in the seat they had. */
  private restart() {
    this.sim.restoreWorld();
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    this.matchN++;
    this.sim = this.newSim();
    for (const c of this.clients) if (c.seat >= 0) { this.sim.seatTake(c.seat, c.name, c.opts); this.welcome(c); }
  }
  private rematch() { this.state = 'playing'; this.endFor = 0; this.restart(); this.lobby(); }

  /** Shut the match: put the map back as it was, and close every connection. */
  close() {
    for (const c of [...this.clients]) this.drop(c);
    this.sim.restoreWorld();
  }

  // ---------------------------------------------------------------- one tick
  tick() {
    this.tickN++;
    const sim = this.sim;
    for (const cl of [...this.clients]) if (this.tickN - cl.heard > SILENT_TICKS) this.drop(cl);
    if (this.humans() === 0) { if (++this.emptyFor === EMPTY_TICKS) this.onEmpty(); } else this.emptyFor = 0;

    if (this.state === 'playing' || (this.state === 'ended' && this.endFor < 150)) {
      for (const cl of this.clients) {
        if (cl.seat < 0) continue;
        const q = cl.queue.shift();
        if (q) { cl.last = q.inp; cl.lastSeq = q.seq; }
        else if (cl.newest >= 0) { cl.starved++; this.stats.starved++; }
        const c = sim.playerChar(sim.players[cl.seat]);
        if (c) { Object.assign(c.input, cl.last); cl.fx = c.x; cl.fy = c.y; }
      }
      this.remember();
      sim.step();
      this.rewindShots();
      this.dealEvents();
      if (sim.over && this.state === 'playing') { this.state = 'ended'; this.endFor = 0; this.lobby(); }
    }
    if (this.state === 'ended') {
      this.endFor++;
      if (this.endFor % 60 === 0) this.lobby();
      // quick play rolls straight on; a private match waits for its host, but not for ever
      if (this.endFor >= (this.settings.quick ? END_SHOW : END_SHOW * 5)) this.rematch();
    }
    if (this.tickN % SNAP_EVERY === 0) this.sendSnaps();
    if (this.tickN % 120 === 0) this.lobby();
  }

  // ---------------------------------------------------------------- shots from a view that is behind
  // A client sees everybody else a little in the past (its own delay, and the smoothing).
  // A bullet it fires without a lock is carried forward at once over the ticks it is behind,
  // each step tested against where people were at that moment: it lands where the shooter saw
  // the target. Only bullets; anything slower is led by eye, and a locked shot is aimed here.
  private projSeen = new Set<object>();
  private remember() {
    const m = new Map<number, Float32Array>();
    for (const p of this.sim.players) { const c = this.sim.playerChar(p); if (c && c.car < 0) m.set(c.id, new Float32Array([c.x, c.y, c.z])); }
    this.hist.push(m);
    if (this.hist.length > HIST) this.hist.shift();
    this.projSeen.clear();
    for (const p of this.sim.projs) this.projSeen.add(p);
  }
  private rewindShots() {
    const sim = this.sim;
    for (const p of sim.projs) {
      if (!this.rewind || p.k !== PK_BULLET || this.projSeen.has(p) || p.by < 0 || p.srcCar >= 0) continue;
      const cl = this.clients.find(c => c.seat === p.by);
      if (!cl) continue;
      const sh = sim.charMap.get(p.src);
      if (sh && sh.lockId >= 0) continue;
      // how old the shooter's picture was when they fired: the trip down, the client's own
      // smoothing delay, the trip back up, and a tick or two waiting in the queue
      const k = Math.min(REWIND_MAX, Math.round(cl.rtt / (1000 / 60)) + 8, this.hist.length);
      if (k <= 0) continue;
      // Stand every other player's character where it was k ticks ago, and let the ordinary
      // shot code carry the bullet forward through those k ticks. Then put everybody back.
      const moved: { c: Char; x: number; y: number; z: number }[] = [];
      for (let j = 0; j < k && p.life > 0; j++) {
        const past = this.hist[this.hist.length - k + j];
        for (const q of sim.players) {
          if (q.idx === p.by) continue;
          const c = sim.playerChar(q); if (!c) continue;
          const was = past.get(c.id); if (!was) continue;
          moved.push({ c, x: c.x, y: c.y, z: c.z });
          c.x = was[0]; c.y = was[1]; c.z = was[2];
        }
        sim.stepShot(p);
        for (let i = moved.length - 1; i >= 0; i--) { const m = moved[i]; m.c.x = m.x; m.c.y = m.y; m.c.z = m.z; }
        moved.length = 0;
      }
    }
    if (sim.projs.some(p => p.life <= 0)) sim.projs = sim.projs.filter(p => p.life > 0);
  }

  // ---------------------------------------------------------------- events
  private dealEvents() {
    const sim = this.sim;
    if (!sim.events.length) return;
    for (const ev of sim.events) {
      for (const cl of this.clients) {
        if (cl.seat < 0) continue;
        let send = false;
        switch (ev.t) {
          case 'kill': case 'over': case 'break': case 'prop': case 'call': send = true; break;
          case 'msg': send = ev.player < 0 || ev.player === cl.seat; break;
          case 'arc': send = Math.max(Math.abs(ev.pts[0] - cl.fx), Math.abs(ev.pts[1] - cl.fy)) < INTEREST; break;
          case 'pickup': send = ev.player === cl.seat || Math.max(Math.abs(ev.x - cl.fx), Math.abs(ev.y - cl.fy)) < INTEREST; break;
          default: send = Math.max(Math.abs(ev.x - cl.fx), Math.abs(ev.y - cl.fy)) < INTEREST;
        }
        if (!send) continue;
        cl.events.push({ n: cl.evNext++, ev });
        if (cl.events.length > 400) cl.events.splice(0, cl.events.length - 400);
      }
    }
    sim.events.length = 0;
  }

  private ack(cl: Client, id: number) {
    const s = cl.snaps.find(x => x.id === id);
    if (!s) return;
    // (acks can arrive out of order: only ever move forward)
    const cur = cl.snaps.find(x => x.id === cl.acked);
    if (cur && cl.snaps.indexOf(s) < cl.snaps.indexOf(cur)) return;
    cl.acked = id;
    while (cl.events.length && cl.events[0].n <= s.evTo) cl.events.shift();
  }

  // ---------------------------------------------------------------- snapshots
  private recC = new Map<number, Int32Array>(); private recV = new Map<number, Int32Array>();

  private sendSnaps() {
    const sim = this.sim;
    if (!this.clients.some(c => c.welcomed)) return;
    // every person and vehicle as a record, once for everybody; an unchanged one keeps last time's array
    const nc = new Map<number, Int32Array>(), nv = new Map<number, Int32Array>();
    const scratchC = new Int32Array(CHAR_FIELDS.length), scratchV = new Int32Array(CAR_FIELDS.length);
    for (const c of sim.chars) {
      recordOf(CHAR_FIELDS, c, sim, scratchC);
      const old = this.recC.get(c.id);
      nc.set(c.id, old && same(old, scratchC) ? old : scratchC.slice());
    }
    for (const c of sim.cars) {
      recordOf(CAR_FIELDS, c, sim, scratchV);
      const old = this.recV.get(c.id);
      nv.set(c.id, old && same(old, scratchV) ? old : scratchV.slice());
    }
    this.recC = nc; this.recV = nv;
    // props that moved since the last snapshot are said to have moved for the next three
    for (let i = 0; i < sim.props.length; i++) {
      const p = sim.props[i];
      // (what was seen is kept in single precision: so must what it is compared with be, or a prop standing at 21.4 is thought to have moved every time, and is sent again for ever)
      if (Math.fround(p.x) !== this.propSeen[i * 2] || Math.fround(p.y) !== this.propSeen[i * 2 + 1]) { this.propSeen[i * 2] = p.x; this.propSeen[i * 2 + 1] = p.y; this.propDirty.set(i, 3); }
    }
    const players = this.playersBlock();
    for (const cl of this.clients) if (cl.welcomed && cl.seat >= 0) this.sendSnap(cl, players);
    for (const [i, n] of this.propDirty) { if (n <= 1) this.propDirty.delete(i); else this.propDirty.set(i, n - 1); }
  }

  /** The scores as bytes, and a key that changes only when something worth resending has. Clocks that just run are counted on by the client. */
  private playersKey = '';
  private playersBlock(): Uint8Array {
    const sim = this.sim, w = new Writer(256);
    let key = `${sim.it},${sim.over ? sim.winner : -1},${sim.round},${sim.roundGap > 0 ? 1 : 0},${Math.floor(sim.teamPts[0])},${Math.floor(sim.teamPts[1])},${sim.zones.map(z => `${z.owner}:${Math.round(z.prog * 8)}`).join('/')}`;
    for (const p of sim.players) { const cl = this.clients.find(c => c.seat === p.idx); key += `|${p.frags},${p.points},${Math.floor(p.tagT)},${p.kills},${p.deaths},${p.wanted},${p.wrecks},${p.probT > 0 ? 1 : 0},${p.respawnT > 0 ? 1 : 0},${p.char},${p.bot ? 1 : 0},${cl ? cl.rtt >> 4 : 0},${p.streak},${p.bestRun},${p.roadkills},${p.blasts},${p.tackles},${p.air},${p.wins},${p.out ? 1 : 0}`; }
    this.playersKey = key;
    w.u8(sim.players.length); w.i8(sim.it); w.i8(sim.over ? sim.winner : -1); w.u32(Math.round(sim.time * 60));
    w.u8(Math.min(255, sim.round)); w.u8(sim.roundGap > 0 ? 1 : 0); w.u16(Math.min(65535, Math.floor(sim.teamPts[0]))); w.u16(Math.min(65535, Math.floor(sim.teamPts[1])));
    w.u8(sim.zones.length); for (const z of sim.zones) { w.i8(z.owner); w.i8(Math.round(z.prog * 100)); }
    for (const p of sim.players) {
      const cl = this.clients.find(c => c.seat === p.idx);
      w.i16(p.frags); w.i32(p.points); w.u16(Math.min(65535, Math.round(p.tagT * 10))); w.u16(p.kills); w.u16(p.deaths);
      w.u8(p.wanted); w.u8(Math.max(0, Math.min(255, Math.round(p.heat)))); w.u8(p.wrecks); w.u8(Math.min(255, Math.round(p.probT * 10))); w.u8(Math.max(0, Math.min(255, Math.round(p.respawnT * 10))));
      w.varint(p.char + 1); w.u8(p.bot ? 1 : 0); w.u8(cl ? Math.min(255, cl.rtt >> 2) : 0); w.u8(p.streak);
      w.u8(Math.min(255, p.wins)); w.u8(p.out ? 1 : 0);
      w.u8(Math.min(255, p.bestRun)); w.u8(Math.min(255, p.roadkills)); w.u8(Math.min(255, p.blasts)); w.u8(Math.min(255, p.tackles)); w.u8(Math.min(255, p.air));
    }
    return w.done();
  }

  private sendSnap(cl: Client, players: Uint8Array) {
    // (stamped with this server's own count of ticks, which runs on while a match waits or shows its results: the match's clock does not)
    const sim = this.sim, w = this.w.reset();
    const me = sim.players[cl.seat];
    const own = sim.charMap.get(me.char);
    const ownCarAny = own && own.car >= 0 ? sim.carMap.get(own.car) : undefined;
    const ownCar = ownCarAny && ownCarAny.driver === own!.id ? ownCarAny : undefined; // (in full only for the driver, who moves it ahead)
    if (own && !own.dead) { cl.fx = own.x; cl.fy = own.y; }
    const fx = cl.fx, fy = cl.fy;
    const base = cl.acked >= 0 ? cl.snaps.find(s => s.id === cl.acked) ?? null : null;
    const id = cl.snapId = (cl.snapId + 1) & 0xffff;
    if (!base) this.stats.full++;

    w.u8(S_SNAP).u16(id).u16(base ? base.id : 0xffff).u32(this.tickN).u16(cl.lastSeq).u8(Math.min(255, cl.queue.length)).u8(sim.over ? 1 : 0);

    // --- the client's own body, in full
    w.u8(SEC_OWN);
    w.u8((own ? 1 : 0) | (ownCar ? 2 : 0));
    if (own) packOwnChar(w, own);
    if (ownCar) packOwnCar(w, ownCar);

    this.stats.own += w.n; let mark = w.n;
    // --- scores: when they change, and now and then regardless
    if (this.playersKey !== cl.playersSent || ++cl.sinceFull >= 40) { cl.playersSent = this.playersKey; cl.sinceFull = 0; w.u8(SEC_PLAYERS).bytes(players); }

    this.stats.players += w.n - mark; mark = w.n;
    // --- people and vehicles within reach, as changes against the base
    const inC = new Map<number, Int32Array>(), inV = new Map<number, Int32Array>();
    const within = (x: number, y: number, was: boolean) => Math.max(Math.abs(x - fx), Math.abs(y - fy)) < (was ? INTEREST_OUT : INTEREST);
    // everybody playing is always known about, and whatever they are driving (for the map and the arrows)
    const always = new Set<number>(), alwaysV = new Set<number>();
    for (const p of sim.players) { const c = sim.charMap.get(p.char); if (c) { always.add(c.id); if (c.car >= 0) alwaysV.add(c.car); } }
    // People of the city and traffic farther off than THIN are sent every other snapshot,
    // half of them each time: until its turn comes round, one of them stays as the client has it.
    const turn = id & 1;
    const hold = (cid: number, x: number, y: number, b: Int32Array | undefined) => !!b && (cid & 1) !== turn && Math.max(Math.abs(x - fx), Math.abs(y - fy)) > THIN;
    for (const c of sim.cars) {
      const b = base ? base.cars.get(c.id) : undefined;
      if (alwaysV.has(c.id)) inV.set(c.id, this.recV.get(c.id)!);
      else if (within(c.x, c.y, !!b)) inV.set(c.id, hold(c.id, c.x, c.y, b) ? b! : this.recV.get(c.id)!);
    }
    for (const c of sim.chars) {
      const b = base ? base.chars.get(c.id) : undefined;
      // (somebody in a vehicle is known about exactly when the vehicle is)
      if (always.has(c.id)) inC.set(c.id, this.recC.get(c.id)!);
      else if (c.car >= 0 ? inV.has(c.car) : within(c.x, c.y, !!b)) inC.set(c.id, c.car < 0 && hold(c.id, c.x, c.y, b) ? b! : this.recC.get(c.id)!);
    }
    this.section(w, SEC_CHARS, CHAR_FIELDS, inC, base ? base.chars : null);
    this.stats.chars += w.n - mark; mark = w.n;
    this.section(w, SEC_CARS, CAR_FIELDS, inV, base ? base.cars : null);
    this.stats.cars += w.n - mark; mark = w.n;
    if (base) {
      let n = 0; const at = w.n;
      w.u8(SEC_GONE).u16(0).u16(0);
      for (const k of base.chars.keys()) if (!inC.has(k)) { w.varint(k); n++; }
      let m = 0;
      for (const k of base.cars.keys()) if (!inV.has(k)) { w.varint(k); m++; }
      if (n + m === 0) w.n = at; else { w.patch16(at + 1, n); w.patch16(at + 3, m); }
    }

    // --- shots
    {
      const at = w.n; let n = 0;
      w.u8(SEC_PROJS).u16(0);
      for (const p of sim.projs) {
        if (Math.max(Math.abs(p.x - fx), Math.abs(p.y - fy)) >= INTEREST) continue;
        // (a bullet the client's own player fired on foot carries its shot number: the client has shown that shot already)
        const mine = p.shot !== undefined && !!own && p.src === own.id;
        w.u8(p.k | (p.rest ? 128 : 0) | (mine ? 64 : 0)); if (mine) w.u8(p.shot! & 255);
        w.u16(qPos(p.x)).u16(qPos(p.y)).i16(qZ(p.z)).i16(qVel(p.vx)).i16(qVel(p.vy)).i16(qVel(p.vz)).u8(Math.max(0, Math.min(255, Math.round(p.life * 30))));
        n++;
      }
      if (n) w.patch16(at + 1, n); else w.n = at;
    }
    // --- fire, mines, oil
    {
      const at = w.n; let a = 0, b = 0, c = 0;
      w.u8(SEC_HAZ).u8(0).u8(0).u8(0);
      for (const f of sim.fires) if (a < 255 && Math.max(Math.abs(f.x - fx), Math.abs(f.y - fy)) < INTEREST) { w.u16(qPos(f.x)).u16(qPos(f.y)).i16(qZ(f.z)).u8(Math.min(255, Math.round(f.r * 32))).u8(Math.min(255, Math.round(f.life * 10))); a++; }
      for (const m of sim.mines) if (b < 255 && Math.max(Math.abs(m.x - fx), Math.abs(m.y - fy)) < INTEREST) { w.u16(qPos(m.x)).u16(qPos(m.y)).i16(qZ(m.z)); b++; }
      for (const o of sim.oils) if (c < 255 && Math.max(Math.abs(o.x - fx), Math.abs(o.y - fy)) < INTEREST) { w.u16(qPos(o.x)).u16(qPos(o.y)).i16(qZ(o.z)); c++; }
      // (an empty list has to be said once, to clear what was there: say it whenever the last one was not empty)
      w.buf[at + 1] = a; w.buf[at + 2] = b; w.buf[at + 3] = c;
    }
    // --- pickups: which are there, when that changes; the loose ones (dropped by the dead) in full
    {
      let bits = '';
      const temp: typeof sim.pickups = [];
      for (const p of sim.pickups) { if (p.temp) { if (Math.max(Math.abs(p.x - fx), Math.abs(p.y - fy)) < INTEREST) temp.push(p); } else bits += p.active ? '1' : '0'; }
      const key = bits + '|' + temp.map(p => `${p.id}:${p.type}:${p.active ? 1 : 0}`).join(',');
      if (key !== cl.pickSent || id % 10 === 0) {
        cl.pickSent = key;
        w.u8(SEC_PICKUPS).u16(bits.length);
        for (let i = 0; i < bits.length; i += 8) { let v = 0; for (let k = 0; k < 8 && i + k < bits.length; k++) if (bits[i + k] === '1') v |= 1 << k; w.u8(v); }
        w.u8(Math.min(255, temp.length));
        for (const p of temp.slice(0, 255)) w.varint(p.id).u8(p.type).u8(p.active ? 1 : 0).u16(qPos(p.x)).u16(qPos(p.y)).i16(qZ(p.z)).u16(Math.max(0, Math.min(65535, p.amount)));
      }
    }
    // --- props on the move
    if (this.propDirty.size) {
      const at = w.n; let n = 0;
      w.u8(SEC_PROPS).u16(0);
      for (const i of this.propDirty.keys()) {
        const p = sim.props[i];
        if (Math.max(Math.abs(p.x - fx), Math.abs(p.y - fy)) >= INTEREST) continue;
        w.varint(i).u16(qPos(p.x)).u16(qPos(p.y)).i16(qZ(p.z)).u8(qAng8(p.h)); n++;
      }
      if (n) w.patch16(at + 1, n); else w.n = at;
    }
    this.stats.rest += w.n - mark; mark = w.n;
    // --- events the client is not yet known to have
    let evTo = cl.events.length ? cl.events[0].n - 1 : cl.evNext - 1;
    if (cl.events.length) {
      const n = Math.min(64, cl.events.length);
      w.u8(SEC_EVENTS).u8(n).u32(cl.events[0].n);
      for (let i = 0; i < n; i++) packEvent(w, cl.events[i].ev);
      evTo = cl.events[n - 1].n;
    }
    this.stats.events += w.n - mark;
    w.u8(SEC_END);

    cl.snaps.push({ id, chars: inC, cars: inV, evTo });
    if (cl.snaps.length > KEEP) cl.snaps.shift();
    // the base has to be among those kept, or the next one could not be worked out against it
    if (cl.acked >= 0 && !cl.snaps.some(s => s.id === cl.acked)) cl.acked = -1;
    const out = w.done();
    this.stats.snaps++; this.stats.bytes += out.length;
    cl.conn.send(out);
  }

  private section<T>(w: Writer, sec: number, fields: typeof CHAR_FIELDS | typeof CAR_FIELDS, now: Map<number, Int32Array>, base: Map<number, Int32Array> | null) {
    const at = w.n; let n = 0;
    w.u8(sec).u16(0);
    for (const [id, rec] of now) {
      const b = base ? base.get(id) ?? null : null;
      if (b === rec) continue;
      let mask = diffMask(fields as any, rec, b);
      if (!mask && b) continue;
      // The id as written carries two bits. The lowest says "new to you": start from nothing,
      // not from what you had. The next says the place is sent as a short step from where it
      // was (x and y, a byte each, the height unchanged): most things have only moved a little.
      // (fields 0, 1 and 2 of both tables are x, y and z)
      let small = 0;
      if (b && (mask & 1) && rec[2] === b[2] && Math.abs(rec[0] - b[0]) < 128 && Math.abs(rec[1] - b[1]) < 128) { small = 2; mask &= ~1; }
      w.varint(id * 4 + small + (b ? 0 : 1)).u8(mask);
      if (small) w.i8(rec[0] - b![0]).i8(rec[1] - b![1]);
      writeGroups(w, fields as any, rec, mask);
      n++;
    }
    if (n) w.patch16(at + 1, n); else w.n = at;
  }
}

function same(a: Int32Array, b: Int32Array): boolean { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
function clampInt(v: unknown, a: number, b: number, d: number): number { return typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d; }
export type { Car, Char };
