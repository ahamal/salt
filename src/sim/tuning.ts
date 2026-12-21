// Shared numbers and small geometric helpers for the simulation systems.
// Core simulation: characters, vehicles, combat, pickups, wanted level and match
// rules. Pure logic with no rendering, so it can later run on a server.
import type { Zone } from './world';
import { Hit, newHit, roundBoxContact } from './collide';

/**
 * How big everything that moves or stands is, against a block: people, vehicles, props and pickups, in how they are drawn
 * and in what they collide as. At 1 a car was 0.8 to 1 block wide, and everything a map is made of is whole blocks, so
 * every lane, gap and doorway was a tight fit. Lengths across the ground only: heights, speeds, ranges and jumps are in
 * blocks as before, because maps are built round them.
 */
export const SIZE = 0.8;
export const CHAR_R = 0.2 * SIZE;
// Getting into a car, dragging its driver out first, and getting out all take a moment (seconds).
// Rolling over. A car thrown into the air by a blast can be turned over. A landing within LAND_ROLL / LAND_PITCH of level is clean; past OVER the car
// is on its roof, and after ROOF_FIRE seconds there it catches fire.
export const LAND_ROLL = 0.8, LAND_PITCH = 0.9, OVER = 2.0, ROOF_FIRE = 1.6;
export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const NO_PLACES: Zone[] = [];
export const OPEN_T = 0.1, PULL_T = 0.22, IN_T = 0.12, EXIT_T = 0.2;
export const CAR_STEP = 0.5;
// Sloping ground (slope cells only; the old straight ramps and stairs keep their own rules).
/** The steepest slope a person walks up (rise per block; a stair is 1). */
export const MAX_GRADE_FOOT = 1.0;
/** The steepest slope a car drives up (a half ramp is 0.5). */
export const MAX_GRADE_CAR = 0.6;
/** Standing on a slope steeper than this, a person slides down it, at up to SLIDE_SPEED blocks a second. */
export const SLIDE_GRADE = 1.15, SLIDE_SPEED = 3.6;
/** A slope cell is split into this many patches each way when a car meets it. */
export const SLOPE_SUB = 4;
/** Downward pull on a car in the air, blocks/s^2. */
export const CAR_GRAVITY = 11;
/** A car's roof is this far above its wheels plus its body height; a character this far below a roof still lands on it. */
/** How fast a tank's turret turns, radians a second. */
export const TURRET_RATE = 2.6;
/** How fast (rad/s) a car that is boxed in can still be turned by its driver. */
export const WRIGGLE = 0.9;
/** Collision spin: the closing speed below which there is none, how strongly a blow turns a car, the fastest it may spin (rad/s), and how quickly tyres scrub it off. */
export const SPIN_RAMP = 3;
export const SPIN_MIN = 1.5, SPIN_GAIN = 0.42, SPIN_MAX = 5, SPIN_DAMP = 3.5;
export const ROOF_BASE = 0.14 * SIZE, ROOF_STEP = 0.3;

/** How much a car body's corners are rounded off when two cars meet, in blocks. */
export const CORNER = 0.2 * SIZE;
/** And when a car meets the world: much smaller, so the drawn corner shows past it by no more than 0.025. */
export const CAR_ROUND = 0.06;
export const BOX_HIT: Hit = newHit();
/** Two car bodies: their drawn rectangles with the corners rounded by c. */
export function roundBoxOverlap(ax: number, ay: number, ah: number, al: number, aw: number, bx: number, by: number, bh: number, bl: number, bw: number, c: number, out: Hit): boolean {
  return roundBoxContact(ax, ay, ah, al - 2 * c, aw - 2 * c, c, bx, by, bh, bl - 2 * c, bw - 2 * c, c, out);
}

/**
 * One thin edge occupying x = 0, 0 <= y <= 1, against a circle of radius r moving from
 * (x0,y0) to (x1,y1). Barred if the centre crosses it, or ends closer to it while overlapping.
 */
export function segBars(x0: number, y0: number, x1: number, y1: number, r: number): boolean {
  if ((x0 < 0) !== (x1 < 0) && x0 !== x1) {
    const yc = y0 + ((y1 - y0) * -x0) / (x1 - x0);
    if (yc >= 0 && yc <= 1) return true;
  }
  const d1 = Math.hypot(x1, y1 - Math.max(0, Math.min(1, y1)));
  if (d1 >= r) return false;
  const d0 = Math.hypot(x0, y0 - Math.max(0, Math.min(1, y0)));
  return d1 < d0 - 1e-7;
}

export const WANTED_AT = [20, 70, 150];
/** Seconds a shed star stays on probation, and how much harder a wanted driver's ram hits a pursuer. */
/** Without a cursor (keys only), the enemy must be within this angle of straight ahead, or within KEY_NEAR blocks and anywhere in front. */
export const KEY_CONE = 0.9, KEY_NEAR = 3;
/** How far away, and how many levels above or below, somebody can be and still be marked and locked on to. */
export const LOCK_REACH = 22, LOCK_HEIGHT = 9;
/** After a kill the lock passes to an enemy within this many blocks of the one who fell. */
export const LOCK_CHAIN = 4;
export const PROBATION = 10, RAM_BONUS = 2.4, RAM_SELF = 0.5;


/** Copy every field of one person on to another record (ammunition and input by value, not shared). */
export function copyChar(dst: import('./defs').Char, src: import('./defs').Char) {
  const ammo = dst.ammo, input = dst.input;
  Object.assign(dst, src);
  dst.ammo = ammo && ammo !== src.ammo ? ammo : src.ammo.slice();
  for (let i = 0; i < src.ammo.length; i++) dst.ammo[i] = src.ammo[i];
  dst.input = input && input !== src.input ? Object.assign(input, src.input) : { ...src.input };
}
/** The same for a vehicle. (Its driving and service state are shared, not copied: prediction never touches them.) */
export function copyCar(dst: import('./defs').Car, src: import('./defs').Car) {
  Object.assign(dst, src);
}
