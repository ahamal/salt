// The simulation's core types: movement tuning, the tick, inputs, people, vehicles,
// shots, pickups, players, match settings and events. What the city is made of (weapons,
// vehicles, people, districts, props) is in data/.
import type { P3 } from './nav';

/** Movement tuning (blocks, seconds). */
export const MOVE = {
  // On foot there is one pace. Somebody who has kept it up in a fairly straight line for paceSecs is up to speed: running into
  // another then knocks them down (a turn of more than paceTurn radians starts the count again). There is no sprint key and no stamina.
  run: 3.9, paceSecs: 1.0, paceTurn: 0.6,
  jumpVz: 4.9, sprintJumpVz: 5.0, sprintJumpSpeed: 4.8,
  // Falls: nothing below fallSafe blocks; then fallBase damage plus fallPer for each block more; fatal past fallFatal.
  fallSafe: 2.2, fallBase: 8, fallPer: 22, fallFatal: 6, fallStun: 0.25,
  rollSecs: 0.35, rollDist: 3, rollImmune: 0.2, rollCooldown: 1.2,
  // Swimming: how fast, how long before drowning, and climbing out on to a bank no higher than swimReach above the water, which takes swimOut seconds.
  swim: 1.4, swimSecs: 8, swimReach: 1.7, swimOut: 0.7,
};

/** Seconds an arrested player is held on the ground before being taken away. */
export const ARREST_T = 3.2;

export const TICK = 60;

export const DT = 1 / TICK;

export interface Input {
  mx: number; my: number; face: number | null;
  fire: boolean; jump: boolean; enter: boolean; wnext: number; special: boolean;
  throttle: number; steer: number; handbrake: boolean; horn: boolean;
  /** `sprint` does nothing now (kept so that what is sent between machines has not changed); tap roll to dodge, vault a rail, or put out fire. */
  sprint: boolean; roll: boolean;
  /** Tap to reload the weapon in hand (it reloads by itself when the magazine is empty). */
  reload: boolean;
  /**
   * The character or car the player's cursor is on (picked on screen by the client), or -1
   * for nobody. -2 means the control scheme has no cursor, and the game picks whoever is ahead.
   */
  aimId: number; aimCar: boolean;
  /** While locked: a flick of the aim in this world direction moves the lock to the next target that way. */
  lockDir: number | null;
  /**
   * Aim up or down: the height to shoot at and how far off it is along the ground, or null
   * to shoot level. Bots and police set it to fire on something above or below them (a
   * helicopter, mostly). Players get the same from locking on.
   */
  tz: number | null; td: number;
}

export function emptyInput(): Input {
  return { mx: 0, my: 0, face: null, fire: false, jump: false, enter: false, wnext: 0, special: false, throttle: 0, steer: 0, handbrake: false, horn: false, sprint: false, roll: false, reload: false, aimId: -2, aimCar: false, lockDir: null, tz: null, td: 0 };
}

export const KIND_PLAYER = 0, KIND_PED = 1, KIND_COP = 2;

export interface Char {
  id: number; kind: number; player: number;
  x: number; y: number; z: number; px: number; py: number; pz: number; h: number;
  vx: number; vy: number; vz: number; grounded: boolean; fallFrom: number;
  hp: number; armor: number; dead: boolean; deadT: number; car: number;
  ammo: number[]; wp: number; cd: number; speed: number;
  /**
   * Rounds loaded, per weapon (players only; police and armed people of the city never reload).
   * reloadT is the time left reloading the weapon in hand, reloadWp which weapon that is, and
   * bloom (0..1) how much sustained fire has loosened the aim: it tightens again in under a second.
   */
  mag: number[]; reloadT: number; reloadWp: number; bloom: number; pReload: boolean;
  /** How many shots this player has fired on foot with a gun that fires bullets: each one's number, which fixes its scatter and lets a network client know its own. */
  shots: number;
  /** Seconds until this player can knock somebody down again by sprinting into them. */
  tackleCd: number;
  /** Climbing out of the water: seconds left, and where they will be standing when it is done. (drownT is how long they have been swimming.) */
  mantleT: number; mantleX: number; mantleY: number; mantleZ: number;
  /** Soft lock: id of the locked character or car (-1 none), the aim angle when it was taken, and timers. */
  lockId: number; lockCar: boolean; lockLost: number; lockIdle: number; pFire: boolean;
  /** The target that pressing fire would lock on to right now (-1 none), for the preview bracket. */
  candId: number; candCar: boolean;
  /** The car whose roof the character is standing on (-1 none); it carries them along. */
  onCar: number;
  /** Which way round an obstacle the character is sliding (+1, -1, or 0 for undecided), and for how much longer that choice holds. */
  slide: number; slideT: number;
  /** Where the locked target last was, so the lock can pass to whoever is beside them when they die. */
  lockX: number; lockY: number;
  burnT: number; burnBy: number; invulnT: number; invisT: number; ddT: number; stunT: number; hitCd: number;
  lastBy: number; lastByT: number; drownT: number;
  input: Input; pEnter: boolean; pJump: boolean; pNext: number; pSpecial: boolean;
  color: number; walk: number; swat: boolean;
  /** 1 climbing a ladder, -1 climbing down, 0 not on one. */
  climb: number;
  /** `sprinting`: up to speed (see MOVE.paceSecs). `paceT` and `paceA` are how long this run has been kept up, and the way it set off. Stamina is not used now: it stays full, and nobody is winded. */
  stamina: number; winded: boolean; stamDelay: number; sprinting: boolean; paceT: number; paceA: number;
  /** Time left in a roll, its cooldown, and its direction. */
  rollT: number; rollCd: number; rollA: number; pRoll: boolean;
  /**
   * Getting into or out of a car, step by step: 0 not doing either, 1 walking to the door,
   * 2 opening it, 3 dragging the driver out, 4 climbing in, 5 (already aboard) getting out.
   * doorT times the current step, doorCar is the car and doorSide which side's door (+1 the
   * driver's, -1 the other, 0 when neither can be reached and the character gets in where they stand).
   */
  door: number; doorT: number; doorCar: number; doorSide: number;
  /**
   * Under arrest: seconds left face down on the ground with an officer (arrestBy) standing
   * over them at pistol point. 0 when not arrested. When it runs out the player is taken
   * away (a death with no killer). If the officer holding them is killed first, they are free.
   */
  arrestT: number; arrestBy: number;
  ai: any;
}

export interface Drive {
  mode: 'lane' | 'turn' | 'free';
  /** Lane segment being followed (-1 unknown), connector being driven (-1 none), and the next connector chosen. */
  seg: number; conn: number; ci: number; next: number;
  wp: { x: number; y: number }[]; wpi: number;
  stuckT: number; revT: number; revSteer: number; blockT: number; creepT: number; panicT: number; turnT: number; fails: number;
  /** Seconds left stopped after hitting somebody. */
  haltT: number;
  /** Driving distance from every junction to the goal junction, or null when wandering. */
  route: Float32Array | null; routeJ: number;
}

/** An ambulance or fire engine on a call: where to, who is out of it, and how long it has been at this step. */
export interface SvcState { kind: 'amb' | 'fire'; state: 'drive' | 'stop' | 'work'; tx: number; ty: number; crew: number; out: number[]; t: number; idle: number }

export interface CopState { target: number; state: 'drive' | 'stop' | 'wait' | 'idle'; crew: number; out: number[]; t: number }

export interface Car {
  id: number; type: number; color: number;
  x: number; y: number; z: number; h: number; px: number; py: number; pz: number; ph: number;
  vx: number; vy: number; vz: number; grounded: boolean;
  /**
   * How the body is turned over: pitch is nose up (+) or down, roll is tipped towards its
   * left side (+) or right, both in radians with their rates of turn. They only run free in
   * the air; on its wheels a car settles level (pitch follows the slope).
   */
  pitch: number; roll: number; pitchV: number; rollV: number;
  /** 0 on its wheels; 1 lying on its roof after rolling over, 2 after going end over end. overT is how long it has lain there. */
  over: number; overT: number;
  /** Seconds in the air this flight. */
  airT: number;
  /** An ambulance that has already given its one dose of healing. */
  used: boolean;
  /** A helicopter's rotor: 0 stopped, 1 at flying speed. */
  rotor: number;
  hp: number; driver: number;
  /** Somebody riding in the other front seat (a character id, -1 for nobody): a team-mate of the driver, who can shoot from there. */
  rider: number;
  npc: boolean; drive: Drive | null; cop: CopState | null; svc: SvcState | null;
  /** All of it is over water. A boat rides there; anything else sinks. */
  wet: boolean;
  thr: number; steer: number; hb: boolean;
  /** Spin: how fast the car is being turned by a collision, radians a second. Tyres scrub it off. */
  w: number;
  /** Tank only: the way the turret points, as a world angle; it follows the driver's aim. */
  turret: number;
  fireT: number; sinkT: number; dead: boolean; deadT: number; lastBy: number; lastByT: number;
  /** True when the blow that finished the car was a collision rather than a weapon. */
  rammed: boolean;
  mg: number; mines: number; oil: number; cwp: number; cd: number; slipT: number;
  /** Somebody is at the door getting in: the car is held still while this is above zero. */
  holdT: number;
  /** Ticks since the car was last pressed against something solid; while above zero the wheel can turn it on the spot. */
  jam: number;
  /** A door standing open: which side, how far (0..1), and how much longer somebody is holding it. */
  doorSide: number; door: number; doorT: number;
  spot: number; idleT: number; sleeping: boolean; siren: boolean; horn: number; skid: number;
}

export interface Proj {
  k: number; x: number; y: number; z: number; px: number; py: number; pz: number;
  vx: number; vy: number; vz: number; life: number;
  by: number; src: number; srcCar: number; dmg: number; hit: number[] | null; rest: boolean;
  /** How long the shot had to live when fired (a bullet hits softer over the second half of its flight). */
  max?: number;
  /** The number of the shot (see Char.shots) when a player fired it on foot, else undefined. */
  shot?: number;
}

export const PK_BULLET = 0, PK_ROCKET = 1, PK_FLAME = 2, PK_GRENADE = 3, PK_MOLOTOV = 4, PK_SHELL = 5, /** a fire engine's jet: knocks down, puts out, does no damage */ PK_WATER = 6;

export interface FirePatch { x: number; y: number; z: number; r: number; life: number; by: number }

export interface Mine { x: number; y: number; z: number; by: number; arm: number; srcCar: number }

export interface Oil { x: number; y: number; z: number; life: number }

export interface Pickup {
  id: number; x: number; y: number; z: number; type: number; active: boolean; at: number;
  temp: boolean; amount: number;
  /** Seconds until it returns once taken, when the map says (see Spot); and whether it is the power item, which keeps a clock of its own (see rules.ts). */
  secs?: number; power?: boolean;
}

export interface Player {
  idx: number; name: string; color: number; bot: boolean; char: number;
  /** Which team (0 or 1) in a team match; -1 when everybody is for themselves. */
  team: number;
  /**
   * For the awards at the end of a match: kills in a row without dying (now, and the best),
   * people run over, people blown up, people knocked down, and the longest a car they were
   * driving was in the air (in tenths of a second).
   */
  run: number; bestRun: number; roadkills: number; blasts: number; tackles: number; air: number;
  /** Survivor: rounds won, whether they are out of the round in play, and their kills in it. */
  wins: number; out: boolean; roundKills: number;
  frags: number; points: number; tagT: number; kills: number; deaths: number;
  heat: number; wanted: number;
  /** Pursuing police cars wrecked towards shedding the current star; probation seconds left on the last shed star, and the heat it was shed at. */
  wrecks: number; probT: number; probHeat: number;
  respawnT: number; streak: number; streakT: number;
  /** Where and how they last died (for coming back at a hospital or a police station), and seconds until a body shop will serve them again. */
  dx: number; dy: number; dcause: string; sprayT: number;
  /** For choosing where they come back: when they died and who killed them (-1 nobody), and which spawn point they last used and when. Kept by the machine that runs the match only. */
  diedT?: number; killedBy?: number; spawnI?: number; spawnT?: number;
  brain: any;
  /** Choices that belong to the person in this seat, not to the match: steering aid, lock-on, and how wide the aim assist reaches. */
  opts: { steerAssist: boolean; autoTarget: boolean; aimAssist: number };
  /** The name this seat goes by when a bot is playing it. */
  botName: string;
}

/** A prop as placed in a map. */
export interface PropPlace { type: number; x: number; y: number; z: number; h: number }

/** A prop in play: st 0 intact, 1 broken, 2 gone. */
export interface Prop extends PropPlace { id: number; st: number; vx: number; vy: number; /** upward speed while thrown through the air */ vz: number; hx: number; hy: number; t: number; fuse: number; by: number; cell: number; moved: boolean }

/**
 * Deathmatch, points, tag, team deathmatch (two teams; a team's score is its members' frags
 * together), survivor (one life a round; the last alive takes the round) and capture (two
 * teams; three zones; a team scores for every second it holds one).
 */
export type Mode = 'dm' | 'points' | 'tag' | 'tdm' | 'surv' | 'cap';
/** A zone of a capture match: where, how big, who holds it (-1 nobody), and how far it has been taken: +1 wholly team 0's, -1 wholly team 1's. */
export interface CapZone { x: number; y: number; z: number; r: number; owner: number; prog: number }
/** Capture: seconds to take a zone that nobody holds (twice that from the other side), and its radius. Survivor: seconds a round may last, and the pause before the next. */
export const CAP_SECS = 4, CAP_R = 3.5, ROUND_SECS = 150, ROUND_GAP = 4;
/** The two teams of a team match: what they are called and the colours their players wear. */
export const TEAMS = [
  { name: 'Gold', colors: [0xffd23f, 0xffb703, 0xffe066, 0xf4a300] },
  { name: 'Blue', colors: [0x3ec1d3, 0x48cae4, 0x2a9fd6, 0x90e0ef] },
];

export interface MatchCfg {
  /** A map being looked round, not played: nothing hurts the person at the keyboard. */
  safe?: boolean;
  mode: Mode; fragLimit: number; pointLimit: number; tagLimit: number; timeLimit: number;
  bots: number; copCap: number; difficulty: number; seed: number; playerName: string; human: boolean; aimAssist: number;
  /** Survivor: rounds to win the match. Capture: points to win it (a held zone is a point a second). */
  roundLimit: number; capLimit: number;
  /** How far the human can see along the ground; traffic and pedestrians appear beyond it. */
  viewRange: number;
  /** How many players the match has in all. When absent it is the human, if any, plus the bots. A server makes a match of bots only and hands seats to people as they arrive. */
  seats?: number;
  /** Practice only: the bots stand where they are and do nothing, and the city has no traffic or pedestrians. For learning the controls. */
  still?: boolean; quiet?: boolean;
  /** A network client's copy of a match: it is filled from snapshots and never stepped, so nothing is spawned in it. */
  replica?: boolean;
  /** The dead come back at the door of the nearest hospital, and the arrested at a police station (the city as a place to live in). Off in a match unless asked for: it sends everybody to the same door. */
  doorSpawn?: boolean;
  /** Officers on foot arrest whoever they reach. When absent, only in the points mode, which is about the police; in the others they shoot instead, so that nobody dies with no player behind it. */
  arrests?: boolean;
  /** Ease a human driver's car onto its lane when they are not steering. */
  steerAssist: boolean;
  /** Lock-on: pressing fire snaps to the enemy beside the reticle and holds it while fire stays pressed. */
  autoTarget: boolean;
}

export function defaultCfg(): MatchCfg {
  return { roundLimit: 3, capLimit: 150, mode: 'dm', fragLimit: 10, pointLimit: 30000, tagLimit: 90, timeLimit: 600, bots: 5, copCap: 2, difficulty: 1, seed: 1234, playerName: 'You', human: true, aimAssist: 0.16, viewRange: 19, steerAssist: true, autoTarget: true };
}

export type Ev =
  | { t: 'shot'; x: number; y: number; z: number; wp: number; h: number; /** whose shot, and its number, when a player fired it on foot with a gun that fires bullets */ seat?: number; n?: number }
  | { t: 'boom'; x: number; y: number; z: number; r: number }
  | { t: 'kill'; killer: number; victim: number; cause: string }
  | { t: 'msg'; text: string; player: number }
  | { t: 'wreck'; x: number; y: number; z: number; player: number }
  | { t: 'pickup'; x: number; y: number; z: number; pt: number; player: number }
  | { t: 'arc'; pts: number[] }
  | { t: 'hit'; x: number; y: number; z: number; kind: number; by: number }
  | { t: 'crash'; x: number; y: number; z: number; v: number }
  | { t: 'splash'; x: number; y: number; z: number }
  | { t: 'blood'; x: number; y: number; z: number }
  | { t: 'revive'; x: number; y: number; z: number }
  | { t: 'horn'; x: number; y: number; z: number }
  | { t: 'door'; x: number; y: number; z: number }
  /** A glass block (kind 0) or a thin edge (kind 1) was broken. */
  | { t: 'break'; kind: number; x: number; y: number; l: number; d: number }
  /** A prop changed state (0 intact again, 1 broken, 2 gone). */
  | { t: 'prop'; id: number; st: number; x: number; y: number; z: number }
  | { t: 'over'; winner: number }
  /** A player said one of the fixed things (see CALLS). Only raised by a match server, for its clients. */
  | { t: 'call'; player: number; n: number };

/** The things a player can say to the others with one key. Fixed, so nothing needs moderating. */
export const CALLS = ['Nice one', 'Sorry', 'Behind you', 'Truce?', 'No truce', 'Good game'];

export type { P3 };
