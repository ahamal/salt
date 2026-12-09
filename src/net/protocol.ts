// The network protocol: what every message holds and how it is packed. Shared by the match
// server and the client, so the two cannot disagree. See docs/MASTERPLAN.md part 4.
//
// People and vehicles are sent as rows of whole numbers (a "record"), each field rounded to
// what the view needs. The tables below say what each field is, which group it travels with,
// and how many bytes it takes; packing and unpacking are both driven by the tables.
import { Reader, Writer } from './wire';
import type { Sim } from '../sim/sim';
import type { Car, Char, Ev, Input } from '../sim/defs';
import { emptyInput, KIND_COP, KIND_PED, KIND_PLAYER } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import { WP_COUNT } from '../sim/data/weapons';

/** Raised whenever a table or message below changes. A server refuses a client with another number. */
export const PROTO = 8;

// message types, client to server
export const C_HELLO = 1, C_INPUT = 2, C_PING = 3, C_ADMIN = 4, C_BYE = 5, /** one of the fixed call-outs, by number */ C_CALL = 6;
// and server to client
export const S_WELCOME = 16, S_SNAP = 17, S_PONG = 18, S_LOBBY = 19, S_REFUSE = 20, S_PART = 21;
export const REFUSE_PROTO = 1, REFUSE_FULL = 2, REFUSE_KICKED = 3, REFUSE_ENDED = 4;

// sections of a snapshot
export const SEC_OWN = 1, SEC_PLAYERS = 2, SEC_CHARS = 3, SEC_CARS = 4, SEC_PROJS = 5, SEC_HAZ = 6, SEC_PICKUPS = 7, SEC_PROPS = 8, SEC_GONE = 9, SEC_EVENTS = 10, SEC_END = 0;

// ---------------------------------------------------------------- rounding
const TAU = Math.PI * 2;
/** Places along the ground are sent in 128ths of a block (under 2 cm); heights in 256ths. */
export const POS = 128;
export const qPos = (v: number) => Math.max(0, Math.min(65535, Math.round(v * POS)));
export const qZ = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v * 256)));
export const qVel = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v * 128)));
export const qAng16 = (a: number) => Math.round((((a % TAU) + TAU) % TAU) / TAU * 65536) & 0xffff;
export const qAng8 = (a: number) => Math.round((((a % TAU) + TAU) % TAU) / TAU * 256) & 255;
export const dAng16 = (v: number) => { const a = v / 65536 * TAU; return a > Math.PI ? a - TAU : a; };
export const dAng8 = (v: number) => { const a = v / 256 * TAU; return a > Math.PI ? a - TAU : a; };
const qT30 = (t: number) => (t <= 0 ? 0 : Math.max(1, Math.min(255, Math.ceil(t * 30))));
const clampI8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v)));

// ---------------------------------------------------------------- inputs
const B_FIRE = 1, B_JUMP = 2, B_ENTER = 4, B_SPECIAL = 8, B_HAND = 16, B_HORN = 32, B_SPRINT = 64, B_ROLL = 128,
  B_NEXT = 256, B_PREV = 512, B_FACE = 1024, B_LOCKDIR = 2048, B_TZ = 4096, B_AIMCAR = 8192, B_RELOAD = 16384;
/** Bytes one packed input takes. */
export const INPUT_BYTES = 15;

export function packInput(w: Writer, i: Input) {
  let b = 0;
  if (i.fire) b |= B_FIRE; if (i.jump) b |= B_JUMP; if (i.enter) b |= B_ENTER; if (i.special) b |= B_SPECIAL;
  if (i.handbrake) b |= B_HAND; if (i.horn) b |= B_HORN; if (i.sprint) b |= B_SPRINT; if (i.roll) b |= B_ROLL;
  if (i.wnext > 0) b |= B_NEXT; if (i.wnext < 0) b |= B_PREV;
  if (i.face != null) b |= B_FACE; if (i.lockDir != null) b |= B_LOCKDIR; if (i.tz != null) b |= B_TZ; if (i.aimCar) b |= B_AIMCAR; if (i.reload) b |= B_RELOAD;
  w.u16(b);
  w.i8(clampI8(i.mx * 127)); w.i8(clampI8(i.my * 127));
  // throttle and steering share a byte: each a whole number from -7 to 7 (the keyboard only uses the ends)
  w.u8(((Math.round(Math.max(-1, Math.min(1, i.throttle)) * 7) + 8) << 4) | (Math.round(Math.max(-1, Math.min(1, i.steer)) * 7) + 8));
  w.u16(i.face != null ? qAng16(i.face) : 0);
  w.i32(i.aimId);
  w.u8(i.lockDir != null ? qAng8(i.lockDir) : 0);
  w.i16(i.tz != null ? Math.max(-32768, Math.min(32767, Math.round(i.tz * 64))) : 0);
  w.u8(Math.max(0, Math.min(255, Math.round(i.td * 4))));
}

export function unpackInput(r: Reader, out: Input = emptyInput()): Input {
  const b = r.u16();
  out.fire = !!(b & B_FIRE); out.jump = !!(b & B_JUMP); out.enter = !!(b & B_ENTER); out.special = !!(b & B_SPECIAL);
  out.handbrake = !!(b & B_HAND); out.horn = !!(b & B_HORN); out.sprint = !!(b & B_SPRINT); out.roll = !!(b & B_ROLL); out.reload = !!(b & B_RELOAD);
  out.wnext = b & B_NEXT ? 1 : b & B_PREV ? -1 : 0;
  out.mx = r.i8() / 127; out.my = r.i8() / 127;
  const ts = r.u8();
  out.throttle = ((ts >> 4) - 8) / 7; out.steer = ((ts & 15) - 8) / 7;
  const face = r.u16(); out.face = b & B_FACE ? dAng16(face) : null;
  out.aimId = r.i32(); out.aimCar = !!(b & B_AIMCAR);
  const ld = r.u8(); out.lockDir = b & B_LOCKDIR ? dAng8(ld) : null;
  const tz = r.i16(); out.tz = b & B_TZ ? tz / 64 : null;
  out.td = r.u8() / 4;
  return out;
}

/**
 * What an input becomes on its way to the server: the same input, rounded as the wire rounds
 * it. The client steers its own prediction with this, not with the raw input, so that it
 * reruns exactly what the server will run.
 */
const RW = new Writer(32);
export function roundInput(i: Input, out: Input = emptyInput()): Input {
  RW.reset(); packInput(RW, i);
  return unpackInput(new Reader(RW.buf.subarray(0, RW.n)), out);
}

// ---------------------------------------------------------------- records
type FT = 'u8' | 'i8' | 'u16' | 'i16' | 'u24' | 'var';
interface Field<T> { name: string; g: number; t: FT; get: (o: T, sim: Sim) => number }

const F_DEAD = 1, F_GROUND = 2;
export const CF_CLIMB = 4, CF_SWAT = 8, CF_SPRINT = 16, CF_SIT = 32, CF_LOW = 64, CF_FIGHT = 128;
export const VF_NPC = 4, VF_SIREN = 8, VF_WET = 16, VF_FIRE = 32, VF_SKID = 64, VF_SLEEP = 128;

/** The fields of a person, as sent. Groups: 0 place, 1 facing, 2 speed, 3 flags, 4 vehicle, 5 looks, 6 timers, 7 the rest. */
export const CHAR_FIELDS: Field<Char>[] = [
  { name: 'x', g: 0, t: 'u16', get: c => (c.car >= 0 ? 0 : qPos(c.x)) },
  { name: 'y', g: 0, t: 'u16', get: c => (c.car >= 0 ? 0 : qPos(c.y)) },
  { name: 'z', g: 0, t: 'i16', get: c => (c.car >= 0 ? 0 : qZ(c.z)) },
  // (somebody in a vehicle is wherever it is: nothing of their own to send. People of the city
  // have their facing and speed sent in coarse steps, so a steady walk is not resent.)
  { name: 'h', g: 1, t: 'u16', get: c => (c.car >= 0 ? 0 : c.kind === KIND_PLAYER ? qAng16(c.h) : qAng16(c.h) & 0xfe00) },
  { name: 'vx', g: 2, t: 'i16', get: c => (c.car >= 0 ? 0 : c.kind === KIND_PLAYER ? qVel(c.vx) : Math.round(c.vx * 2) * 64) },
  { name: 'vy', g: 2, t: 'i16', get: c => (c.car >= 0 ? 0 : c.kind === KIND_PLAYER ? qVel(c.vy) : Math.round(c.vy * 2) * 64) },
  { name: 'flags', g: 3, t: 'u8', get: c => {
    const a = c.kind === KIND_PED ? c.ai : null;
    return (c.dead ? F_DEAD : 0) | (c.grounded ? F_GROUND : 0) | (c.climb !== 0 ? CF_CLIMB : 0) | (c.swat ? CF_SWAT : 0) | (c.sprinting ? CF_SPRINT : 0)
      | (a && a.mode === 'post' && a.sit && !a.back ? CF_SIT : 0) | (a && (a.mode === 'cower' || a.kneel) ? CF_LOW : 0) | (a && a.mode === 'fight' ? CF_FIGHT : 0);
  } },
  { name: 'car', g: 4, t: 'var', get: c => c.car + 1 },
  { name: 'kind', g: 5, t: 'u8', get: c => c.kind },
  { name: 'player', g: 5, t: 'i8', get: c => c.player },
  { name: 'color', g: 5, t: 'u24', get: c => c.color & 0xffffff },
  { name: 'role', g: 5, t: 'u8', get: c => (c.kind === KIND_PED && c.ai && c.ai.role != null ? c.ai.role + 1 : 0) },
  { name: 'skin', g: 5, t: 'u24', get: c => (c.ai && c.ai.skin ? c.ai.skin & 0xffffff : 0) },
  { name: 'towel', g: 5, t: 'u8', get: c => (c.kind === KIND_PED && c.ai && c.ai.towel ? c.ai.towel : 0) },
  { name: 'rollT', g: 6, t: 'u8', get: c => qT30(c.rollT) },
  { name: 'stunT', g: 6, t: 'u8', get: c => qT30(c.stunT) },
  { name: 'burnT', g: 6, t: 'u8', get: c => qT30(c.burnT) },
  { name: 'invisT', g: 6, t: 'u8', get: c => qT30(c.invisT) },
  { name: 'invulnT', g: 6, t: 'u8', get: c => qT30(c.invulnT) },
  { name: 'ddT', g: 6, t: 'u8', get: c => qT30(c.ddT) },
  { name: 'swim', g: 6, t: 'u8', get: c => (c.mantleT > 0 ? 2 : c.drownT > 0 ? 1 : 0) },
  { name: 'door', g: 7, t: 'u8', get: c => c.door },
  { name: 'doorT', g: 7, t: 'u8', get: c => Math.max(0, Math.min(255, Math.round(c.doorT * 60))) },
  { name: 'hp', g: 7, t: 'u8', get: c => Math.max(0, Math.min(255, Math.ceil(c.hp))) },
  { name: 'wp', g: 7, t: 'u8', get: c => c.wp },
  { name: 'target', g: 7, t: 'i8', get: c => (c.kind === KIND_COP && c.ai && typeof c.ai.target === 'number' ? c.ai.target : -1) },
  { name: 'arrest', g: 7, t: 'u8', get: c => (c.arrestT > 0 ? 1 : 0) },
];

/** The fields of a vehicle. Groups: 0 place, 1 heading, 2 speed, 3 flags, 4 kind, 5 condition and tilt, 6 driver, 7 the rest. */
export const CAR_FIELDS: Field<Car>[] = [
  { name: 'x', g: 0, t: 'u16', get: c => qPos(c.x) },
  { name: 'y', g: 0, t: 'u16', get: c => qPos(c.y) },
  { name: 'z', g: 0, t: 'i16', get: c => qZ(c.z) },
  { name: 'h', g: 1, t: 'u16', get: c => qAng16(c.h) },
  { name: 'vx', g: 2, t: 'i16', get: c => Math.round(c.vx * 8) * 16 },
  { name: 'vy', g: 2, t: 'i16', get: c => Math.round(c.vy * 8) * 16 },
  { name: 'pitch', g: 5, t: 'i8', get: c => clampI8(c.pitch * 40) },
  { name: 'roll', g: 5, t: 'i8', get: c => clampI8(c.roll * 40) },
  { name: 'flags', g: 3, t: 'u8', get: c => (c.dead ? F_DEAD : 0) | (c.grounded ? F_GROUND : 0) | (c.npc ? VF_NPC : 0) | (c.siren ? VF_SIREN : 0) | (c.wet ? VF_WET : 0) | (c.fireT >= 0 ? VF_FIRE : 0) | (c.skid ? VF_SKID : 0) | (c.sleeping ? VF_SLEEP : 0) },
  { name: 'type', g: 4, t: 'u8', get: c => c.type },
  { name: 'color', g: 4, t: 'u24', get: c => c.color & 0xffffff },
  { name: 'hp', g: 5, t: 'u8', get: c => Math.max(0, Math.min(255, Math.ceil(c.hp / CARS[c.type].hp * 255))) },
  { name: 'sinkT', g: 5, t: 'u8', get: c => qT30(c.sinkT) },
  { name: 'over', g: 5, t: 'u8', get: c => c.over },
  { name: 'driver', g: 6, t: 'var', get: c => c.driver + 1 },
  { name: 'rider', g: 6, t: 'var', get: c => c.rider + 1 },
  { name: 'rotor', g: 7, t: 'u8', get: c => Math.round(Math.max(0, Math.min(1, c.rotor)) * 255) },
  { name: 'turret', g: 7, t: 'u16', get: c => qAng16(c.turret) },
  { name: 'door', g: 7, t: 'u8', get: c => Math.round(Math.max(0, Math.min(1, c.door)) * 255) },
  { name: 'doorSide', g: 7, t: 'i8', get: c => c.doorSide },
  { name: 'cop', g: 7, t: 'i8', get: c => (c.cop ? c.cop.target : -2) },
];

export const CHAR_N = CHAR_FIELDS.length, CAR_N = CAR_FIELDS.length;
/** Index of a named field in a record. */
export const CI = Object.fromEntries(CHAR_FIELDS.map((f, i) => [f.name, i])) as Record<string, number>;
export const VI = Object.fromEntries(CAR_FIELDS.map((f, i) => [f.name, i])) as Record<string, number>;

export function recordOf<T>(fields: Field<T>[], o: T, sim: Sim, out = new Int32Array(fields.length)): Int32Array {
  for (let i = 0; i < fields.length; i++) out[i] = fields[i].get(o, sim);
  return out;
}

/** Which groups of a record differ from the base (all of them, against no base). */
export function diffMask<T>(fields: Field<T>[], rec: Int32Array, base: Int32Array | null): number {
  if (!base) return 255;
  let m = 0;
  for (let i = 0; i < fields.length; i++) if (rec[i] !== base[i]) m |= 1 << fields[i].g;
  return m;
}

export function writeGroups<T>(w: Writer, fields: Field<T>[], rec: Int32Array, mask: number) {
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (!(mask & (1 << f.g))) continue;
    const v = rec[i];
    switch (f.t) {
      case 'u8': w.u8(v); break; case 'i8': w.i8(v); break; case 'u16': w.u16(v); break;
      case 'i16': w.i16(v); break; case 'u24': w.u24(v); break; default: w.varint(v);
    }
  }
}

/** Read the groups in `mask` over a copy of the base (or over zeros). */
export function readGroups<T>(r: Reader, fields: Field<T>[], base: Int32Array | null, mask: number): Int32Array {
  const rec = new Int32Array(fields.length);
  if (base) rec.set(base);
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (!(mask & (1 << f.g))) continue;
    switch (f.t) {
      case 'u8': rec[i] = r.u8(); break; case 'i8': rec[i] = r.i8(); break; case 'u16': rec[i] = r.u16(); break;
      case 'i16': rec[i] = r.i16(); break; case 'u24': rec[i] = r.u24(); break; default: rec[i] = r.varint();
    }
  }
  return rec;
}

// ---------------------------------------------------------------- the client's own body, in full
// Not rounded to a grid: the client reruns its inputs from these, and must start where the server was.
const OWN_CHAR_F = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'h', 'fallFrom', 'stamina', 'stamDelay', 'rollT', 'rollCd', 'rollA', 'slideT', 'stunT', 'hp', 'armor', 'cd',
  'invulnT', 'invisT', 'ddT', 'burnT', 'doorT', 'arrestT', 'drownT', 'hitCd', 'speed', 'lockX', 'lockY', 'lockLost', 'lockIdle', 'reloadT', 'bloom', 'mantleT', 'mantleX', 'mantleY', 'mantleZ'] as const;
const OWN_CAR_F = ['x', 'y', 'z', 'h', 'vx', 'vy', 'vz', 'w', 'pitch', 'roll', 'pitchV', 'rollV', 'thr', 'steer', 'slipT', 'airT', 'rotor', 'turret', 'hp', 'holdT', 'overT', 'cd', 'fireT', 'sinkT', 'door', 'doorT'] as const;

export function packOwnChar(w: Writer, c: Char) {
  w.varint(c.id);
  for (const k of OWN_CHAR_F) w.f32(c[k]);
  w.u16((c.grounded ? 1 : 0) | (c.winded ? 2 : 0) | (c.sprinting ? 4 : 0) | (c.dead ? 8 : 0) | (c.pEnter ? 16 : 0) | (c.pJump ? 32 : 0) | (c.pRoll ? 64 : 0) | (c.pFire ? 128 : 0)
    | (c.pSpecial ? 256 : 0) | (c.lockCar ? 512 : 0) | (c.candCar ? 1024 : 0) | (c.pReload ? 2048 : 0));
  w.i8(c.climb); w.i8(c.slide); w.i8(c.pNext); w.u8(c.door); w.i8(c.doorSide); w.u8(c.wp);
  w.varint(c.onCar + 1); w.varint(c.doorCar + 1); w.varint(c.car + 1); w.i32(c.lockId); w.i32(c.candId);
  for (let i = 0; i < WP_COUNT; i++) w.u16(Math.max(0, Math.min(65535, c.ammo[i])));
  for (let i = 0; i < WP_COUNT; i++) w.u8(Math.max(0, Math.min(255, c.mag[i])));
  w.u8(c.reloadWp); w.u16(c.shots);
}
export function unpackOwnChar(r: Reader, c: Char) {
  c.id = r.varint();
  for (const k of OWN_CHAR_F) c[k] = r.f32();
  const b = r.u16();
  c.grounded = !!(b & 1); c.winded = !!(b & 2); c.sprinting = !!(b & 4); c.dead = !!(b & 8); c.pEnter = !!(b & 16); c.pJump = !!(b & 32); c.pRoll = !!(b & 64); c.pFire = !!(b & 128);
  c.pSpecial = !!(b & 256); c.lockCar = !!(b & 512); c.candCar = !!(b & 1024); c.pReload = !!(b & 2048);
  c.climb = r.i8(); c.slide = r.i8(); c.pNext = r.i8(); c.door = r.u8(); c.doorSide = r.i8(); c.wp = r.u8();
  c.onCar = r.varint() - 1; c.doorCar = r.varint() - 1; c.car = r.varint() - 1; c.lockId = r.i32(); c.candId = r.i32();
  for (let i = 0; i < WP_COUNT; i++) c.ammo[i] = r.u16();
  for (let i = 0; i < WP_COUNT; i++) c.mag[i] = r.u8();
  c.reloadWp = r.u8(); c.shots = r.u16();
}
export function packOwnCar(w: Writer, c: Car) {
  w.varint(c.id);
  for (const k of OWN_CAR_F) w.f32(c[k]);
  w.u8((c.grounded ? 1 : 0) | (c.hb ? 2 : 0) | (c.wet ? 4 : 0) | (c.dead ? 8 : 0));
  w.u8(c.over); w.u16(Math.min(65535, c.jam)); w.u16(Math.max(0, Math.min(65535, c.mg))); w.u8(c.mines); w.u8(c.oil); w.u8(c.cwp); w.i8(c.doorSide);
}
export function unpackOwnCar(r: Reader, c: Car) {
  c.id = r.varint();
  for (const k of OWN_CAR_F) c[k] = r.f32();
  const b = r.u8();
  c.grounded = !!(b & 1); c.hb = !!(b & 2); c.wet = !!(b & 4); c.dead = !!(b & 8);
  c.over = r.u8(); c.jam = r.u16(); c.mg = r.u16(); c.mines = r.u8(); c.oil = r.u8(); c.cwp = r.u8(); c.doorSide = r.i8();
}

// ---------------------------------------------------------------- events
const EV_T = ['shot', 'boom', 'kill', 'msg', 'wreck', 'pickup', 'arc', 'hit', 'crash', 'splash', 'blood', 'revive', 'horn', 'door', 'break', 'prop', 'over', 'call'] as const;
const EV_I = Object.fromEntries(EV_T.map((t, i) => [t, i])) as Record<string, number>;
const xyz = (w: Writer, e: { x: number; y: number; z: number }) => { w.u16(qPos(e.x)); w.u16(qPos(e.y)); w.i16(qZ(e.z)); };
const rxyz = (r: Reader) => ({ x: r.u16() / POS, y: r.u16() / POS, z: r.i16() / 256 });

export function packEvent(w: Writer, e: Ev) {
  w.u8(EV_I[e.t]);
  switch (e.t) {
    case 'shot': xyz(w, e); w.u8(e.wp); w.u16(qAng16(e.h)); w.i8(e.seat ?? -1); w.u8((e.n ?? 0) & 255); break;
    case 'boom': xyz(w, e); w.u8(Math.min(255, Math.round(e.r * 16))); break;
    case 'kill': w.i8(e.killer); w.i8(e.victim); w.str(e.cause); break;
    case 'msg': w.i8(e.player); w.str(e.text); break;
    case 'wreck': xyz(w, e); w.i8(e.player); break;
    case 'pickup': xyz(w, e); w.u8(e.pt); w.i8(e.player); break;
    case 'arc': w.u8(Math.min(255, e.pts.length)); for (let i = 0; i < Math.min(255, e.pts.length); i++) w.f32(e.pts[i]); break;
    case 'hit': xyz(w, e); w.u8(e.kind); w.i8(e.by); break;
    case 'crash': xyz(w, e); w.u8(Math.min(255, Math.round(e.v * 8))); break;
    case 'splash': case 'blood': case 'revive': case 'horn': case 'door': xyz(w, e); break;
    case 'break': w.u8(e.kind); w.u16(e.x); w.u16(e.y); w.u8(e.l); w.u8(e.d); break;
    case 'prop': w.varint(e.id); w.u8(e.st); xyz(w, e); break;
    case 'over': w.i8(e.winner); break;
    case 'call': w.i8(e.player); w.u8(e.n); break;
  }
}
export function unpackEvent(r: Reader): Ev {
  const t = EV_T[r.u8()];
  switch (t) {
    case 'shot': { const o = { t, ...rxyz(r), wp: r.u8(), h: dAng16(r.u16()) } as Extract<Ev, { t: 'shot' }>; const seat = r.i8(), n = r.u8(); if (seat >= 0) { o.seat = seat; o.n = n; } return o; }
    case 'boom': return { t, ...rxyz(r), r: r.u8() / 16 };
    case 'kill': return { t, killer: r.i8(), victim: r.i8(), cause: r.str() };
    case 'msg': { const player = r.i8(); return { t, text: r.str(), player }; }
    case 'wreck': return { t, ...rxyz(r), player: r.i8() };
    case 'pickup': return { t, ...rxyz(r), pt: r.u8(), player: r.i8() };
    case 'arc': { const n = r.u8(), pts: number[] = []; for (let i = 0; i < n; i++) pts.push(r.f32()); return { t, pts }; }
    case 'hit': return { t, ...rxyz(r), kind: r.u8(), by: r.i8() };
    case 'crash': return { t, ...rxyz(r), v: r.u8() / 8 };
    case 'splash': case 'blood': case 'revive': case 'horn': case 'door': return { t, ...rxyz(r) };
    case 'break': return { t, kind: r.u8(), x: r.u16(), y: r.u16(), l: r.u8(), d: r.u8() };
    case 'prop': { const id = r.varint(), st = r.u8(); return { t, id, st, ...rxyz(r) }; }
    case 'call': return { t, player: r.i8(), n: r.u8() };
    default: return { t: 'over', winner: r.i8() };
  }
}

/** A name as the server will have it: letters, digits, space, underscore and hyphen, at most 12, never empty. */
export function cleanName(s: string): string {
  const t = String(s ?? '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 12).trim();
  return t || 'Player';
}
