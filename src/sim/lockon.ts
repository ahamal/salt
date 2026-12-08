// Lock-on: marking a target, taking the lock, keeping it, and passing it on.
import { angDiff } from './rng';
import { DT, Input, Char, KIND_PLAYER, KIND_COP } from './defs';
import { Wp, WDEF } from './data/weapons';
import type { Sim } from './sim';
import { KEY_CONE, KEY_NEAR, LOCK_CHAIN, LOCK_HEIGHT, LOCK_REACH } from './tuning';
import { driverPlayer } from './driving';

// ---- soft lock ---------------------------------------------------------------
/** Where the character's locked target is now, or null if it is gone. */
export function lockPos(sim: Sim, c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null {
  return c.lockId < 0 ? null : targetPos(sim, c.lockId, c.lockCar);
}

/** Where the target that fire would lock on to is now, or null if there is none. */
export function candPos(sim: Sim, c: Char): { x: number; y: number; z: number; vx: number; vy: number } | null {
  return c.candId < 0 ? null : targetPos(sim, c.candId, c.candCar);
}

export function targetPos(sim: Sim, id: number, isCar: boolean) {
  if (isCar) { const car = sim.carMap.get(id); return car && !car.dead && car.sinkT <= 0 && car.fireT < 0 ? car : null; } // a car already burning needs no more shooting
  const o = sim.charMap.get(id);
  return o && !o.dead && o.car < 0 && !(o.invisT > 0) ? o : null;
}

/**
 * Everything sim character could lock on to, with a weight (lower is preferred).
 * Anyone within LOCK_REACH can be marked and locked, whether or not a shot would reach
 * them: behind a wall, out of the weapon's range, on a roof above or the street below.
 * `strict` keeps to those who can really be hit from here (in range, in sight, near level);
 * it is used where the game chooses the target itself and must not choose a useless one.
 */
export function lockCandidates(sim: Sim, c: Char, each: (id: number, isCar: boolean, x: number, y: number, weight: number) => void, strict = false) {
  const range = WDEF[c.wp].range + 1;
  const ok = (x: number, y: number, z: number) => {
    const dist = Math.hypot(x - c.x, y - c.y);
    if (dist < 0.4) return false;
    if (!strict) return dist <= LOCK_REACH && Math.abs(z - c.z) <= LOCK_HEIGHT;
    return dist <= range && Math.abs(z - c.z) <= 0.8 && sim.world.los(c.x, c.y, c.z, x, y, z);
  };
  for (const o of sim.chars) {
    if (o.dead || o.car >= 0 || o.id === c.id || o.invisT > 0 || sim.sameTeam(c.player, o.player) || !ok(o.x, o.y, o.z)) continue;
    each(o.id, false, o.x, o.y, o.kind === KIND_PLAYER ? 0 : o.kind === KIND_COP ? 1.5 : 100);
  }
  // any car can be aimed at: traffic, parked or driven. Only one with a player at the wheel
  // counts as an enemy (for passing the lock on after a kill).
  for (const car of sim.cars) {
    if (car.dead || car.sinkT > 0 || car.fireT >= 0 || sim.sameTeam(c.player, driverPlayer(sim, car)) || !ok(car.x, car.y, car.z)) continue;
    each(car.id, true, car.x, car.y, driverPlayer(sim, car) >= 0 ? 0.5 : 100);
  }
}

export function setLock(sim: Sim, c: Char, id: number, isCar: boolean) {
  c.lockId = id; c.lockCar = isCar; c.lockLost = 0; c.lockIdle = 0;
  const t = targetPos(sim, id, isCar);
  if (t) { c.lockX = t.x; c.lockY = t.y; }
}

/** Everyone sim character could lock on to right now, for the client to pick from under the cursor. */
export function lockables(sim: Sim, c: Char): { id: number; isCar: boolean; x: number; y: number; z: number }[] {
  const out: { id: number; isCar: boolean; x: number; y: number; z: number }[] = [];
  if (c.car >= 0 || c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov) return out;
  lockCandidates(sim, c, (id, isCar, x, y) => { const t = targetPos(sim, id, isCar); if (t) out.push({ id, isCar, x, y, z: t.z }); });
  return out;
}

/**
 * The target fire would snap to. With a cursor it is whoever the client says the cursor
 * is on, provided they can really be hit from here. Without one (keys only) it is the
 * nearest target inside a narrow cone ahead.
 */
export function findLock(sim: Sim, c: Char, aim: number, inp: Input): void {
  let best = -1, bestCar = false, bs = 1e9;
  lockCandidates(sim, c, (id, isCar, x, y) => {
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
export function chainLock(sim: Sim, c: Char) {
  let best = -1, bestCar = false, bs = LOCK_CHAIN;
  lockCandidates(sim, c, (id, isCar, x, y, weight) => {
    if (weight >= 100) return;
    const s = Math.hypot(x - c.lockX, y - c.lockY);
    if (s < bs) { bs = s; best = id; bestCar = isCar; }
  }, true);
  if (best >= 0) setLock(sim, c, best, bestCar);
}

/** Move the lock to the next target lying in a given direction from the current one (a flick of the aim). */
export function flickLock(sim: Sim, c: Char, from: { x: number; y: number }, dir: number) {
  let best = -1, bestCar = false, bs = 1e9;
  lockCandidates(sim, c, (id, isCar, x, y, weight) => {
    if (id === c.lockId || weight >= 100) return;
    const dx = x - from.x, dy = y - from.y;
    const off = Math.abs(angDiff(Math.atan2(dy, dx), dir));
    if (off > 1.0) return;
    const s = Math.hypot(dx, dy) * (1 + off) + weight;
    if (s < bs) { bs = s; best = id; bestCar = isCar; }
  });
  if (best >= 0) setLock(sim, c, best, bestCar);
}

/**
 * Lock-on in the manner of the console games: pressing fire snaps to a target, the lock
 * holds for as long as fire is held, and letting go releases it. Tapping fire snaps again.
 */
export function updateLock(sim: Sim, c: Char, inp: Input) {
  const fireEdge = inp.fire && !c.pFire; c.pFire = inp.fire;
  // skill shots stay manual: no lock for rockets or thrown weapons.
  // Keys-only schemes send no aim direction while running: the character's facing stands in for it.
  const aim = inp.face ?? c.h;
  if (c.car >= 0 || c.stunT > 0 || c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov) { c.lockId = -1; c.candId = -1; return; }
  const t = lockPos(sim, c);
  if (c.lockId >= 0) {
    let drop = !t;
    // the target is dead: while fire is still held, pass the lock to the enemy beside them
    if (!t && inp.fire) {
      c.lockId = -1;
      chainLock(sim, c);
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
    if (inp.lockDir != null && t) flickLock(sim, c, t, inp.lockDir);
    return;
  }
  // not locked: keep the preview current, and take it when fire is pressed
  findLock(sim, c, aim, inp);
  if (fireEdge && c.candId >= 0) { setLock(sim, c, c.candId, c.candCar); c.candId = -1; }
}
