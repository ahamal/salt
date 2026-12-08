// People on foot: standing, moving against walls, edges and ladders, and bumping into one another.
import { Mat, Edge, Shape, MOVER_CHAR } from './world';
import { diagNear, polyNear, NEAR } from './collide';
import { solidTop } from './world';
import { STEP, CLIMB, AIR_CLIMB } from './nav';
import { angDiff, clamp } from './rng';
import { DT, MOVE, Char, Car, KIND_PLAYER, KIND_COP } from './defs';
import { Wp } from './data/weapons';
import { CARS } from './data/vehicles';
import type { Sim } from './sim';
import { CHAR_R, EXIT_T, MAX_GRADE_FOOT, ROOF_BASE, ROOF_STEP, SLIDE_GRADE, SLIDE_SPEED, segBars } from './tuning';
import { hurt, takeAway } from './damage';
import { doorStep, exitCar, freeDoor, tryEnter, doorUsable } from './doors';
import { lockPos, updateLock } from './lockon';
import { charProps } from './props';
import { canAttack, cycleCarWeapon, cycleWeapon, dropCarItem, fireCar, fireChar, fireElectro, loaded, reloadStep } from './weapons';

// ---------------------------------------------------------------- characters
const GR = { gx: 0, gy: 0 };
export function canStand(sim: Sim, x: number, y: number, z: number): boolean {
  const w = sim.world, zt = z + STEP, lim = z + CLIMB;
  if (w.surface(x, y, zt) > lim) return false;
  if (w.surface(x + CHAR_R, y, zt) > lim) return false;
  if (w.surface(x - CHAR_R, y, zt) > lim) return false;
  if (w.surface(x, y + CHAR_R, zt) > lim) return false;
  if (w.surface(x, y - CHAR_R, zt) > lim) return false;
  return true;
}

/**
 * Can sim character move from where it is to (nx, ny)? Checks solids and thin edges.
 * The body is a circle, tested exactly against every cell it would touch: a cell stands
 * as a wall where its surface is more than a step above the character's feet.
 */
export function canMove(sim: Sim, c: Char, nx: number, ny: number): boolean {
  sim.blk = false;
  const w = sim.world, z = c.z, r = CHAR_R;
  // zt is how high to look for ground; lim is how high a surface may be and still be stepped on to
  const zt = z + STEP, lim = z + (c.grounded ? CLIMB : AIR_CLIMB);
  sim.blkD = false;
  if (w.surface(nx, ny, zt) > lim) return false;
  const slopes = w.corner !== null || w.sN !== null;
  // Sloping ground too steep to walk up: each small step would rise less than a stride, so the
  // height test above never refuses it. The slope itself has to.
  if (slopes && c.grounded && w.hitSloped()) {
    // (it is the climb along the way being walked that counts: a steep bank can still be crossed on the slant)
    const g = w.gradAt(nx, ny, zt, GR), ml = Math.hypot(nx - c.x, ny - c.y);
    if (g > MAX_GRADE_FOOT && ml > 1e-9 && ((nx - c.x) * GR.gx + (ny - c.y) * GR.gy) / ml > MAX_GRADE_FOOT) return false;
  }
  const gx0 = Math.floor(nx - r), gx1 = Math.floor(nx + r), gy0 = Math.floor(ny - r), gy1 = Math.floor(ny + r);
  const ccx = Math.floor(nx), ccy = Math.floor(ny);
  // Free-form solids: the body against each one's outline, wherever it stands as a wall here
  // (more than a stride above the feet at the point of it nearest the body).
  if (w.sN !== null) {
    for (let cy = Math.max(0, gy0); cy <= gy1 && cy < w.h; cy++)
      for (let cx = Math.max(0, gx0); cx <= gx1 && cx < w.w; cx++) {
        const cell = cy * w.w + cx, n = w.sN[cell];
        for (let q = 0; q < n; q++) {
          const s = w.solids[w.sList![w.sAt![cell] + q]];
          if (s.zmax! <= lim || s.z0 >= z + 0.9) continue;
          if (nx < s.x0! - r || nx > s.x1! + r || ny < s.y0! - r || ny > s.y1! + r) continue;
          const d1 = polyNear(s.px, s.py, nx, ny);
          if (d1 >= r - 1e-4) continue;
          const qx = NEAR.x, qy = NEAR.y;
          // (a top that is not flat is a wall only where it is high: the low end of a ramp is walked on to)
          if (s.top !== 0 && solidTop(s, qx + (s.cx - qx) * 0.01, qy + (s.cy - qy) * 0.01) <= lim) continue;
          if (d1 === 0) return false;
          const d0 = polyNear(s.px, s.py, c.x, c.y);
          if (d1 < d0 - 1e-7) { sim.blkX = NEAR.x; sim.blkY = NEAR.y; sim.blk = true; sim.blkD = true; return false; }
        }
      }
  }
  const dl0 = Math.floor(lim + 1e-3), dl1 = Math.floor(zt);
  for (let cy = gy0; cy <= gy1; cy++)
    for (let cx = gx0; cx <= gx1; cx++) {
      if (w.diag && cx >= 0 && cy >= 0 && cx < w.w && cy < w.h) {
        // a diagonal wall: the body against the solid half, wherever in or beside the cell it is
        let ds = dl0 < w.lv ? w.shape[w.idx(cx, cy, dl0)] : 0;
        if (ds < Shape.DiagNW && dl1 !== dl0 && dl1 < w.lv) ds = w.shape[w.idx(cx, cy, dl1)];
        if (ds >= Shape.DiagNW) {
          const d1 = diagNear(ds, cx, cy, nx, ny);
          if (d1 >= r - 1e-4) continue;
          const d0 = diagNear(ds, cx, cy, c.x, c.y);
          if (d1 < d0 - 1e-7) { sim.blkX = NEAR.x; sim.blkY = NEAR.y; sim.blk = true; sim.blkD = true; return false; }
          continue;
        }
      }
      if (cx === ccx && cy === ccy) continue;
      // the nearest point of that cell to where the body would be
      const qx = nx < cx ? cx : nx > cx + 1 ? cx + 1 : nx, qy = ny < cy ? cy : ny > cy + 1 ? cy + 1 : ny;
      const d1 = Math.hypot(nx - qx, ny - qy);
      if (d1 >= r - 1e-4) continue;
      // (looked up a hair inside the cell, so a point on the boundary reads sim cell and not its neighbour)
      let hq = w.surface(qx + (cx + 0.5 - qx) * 0.02, qy + (cy + 0.5 - qy) * 0.02, zt);
      if (slopes && hq <= lim && w.hitI >= 0 && w.shape[w.hitI] === Shape.Slope) {
        // on sloping ground the nearest point is not the highest the body reaches: take the highest
        // of the part of the cell under the body (on a slope, that is at one of that part's corners)
        const ax = Math.max(cx + 0.001, nx - r), bx = Math.min(cx + 0.999, nx + r), ay = Math.max(cy + 0.001, ny - r), by = Math.min(cy + 0.999, ny + r);
        hq = Math.max(hq, w.surface(ax, ay, zt), w.surface(bx, ay, zt), w.surface(bx, by, zt), w.surface(ax, by, zt));
      }
      if (hq <= lim) continue;
      // A body already touching a wall (after stepping off a stair beside it, say) must not be
      // stopped from moving away from it, or along it: only getting closer is barred.
      const px = c.x < cx ? cx : c.x > cx + 1 ? cx + 1 : c.x, py = c.y < cy ? cy : c.y > cy + 1 ? cy + 1 : c.y;
      if (d1 < Math.hypot(c.x - px, c.y - py) - 1e-7) { sim.blkX = px; sim.blkY = py; sim.blk = true; return false; }
    }
  return !edgeBars(sim, c, c.x, c.y, nx, ny);
}

/**
 * Thin edges (rails, fences, walls) against a character's body, treated as a circle
 * against the line each edge stands on. A move is barred if the centre would cross an
 * edge, or if it would bring the body further into one. A move that takes the body
 * away from an edge it already overlaps is always allowed, so a character who ends up
 * astride a rail (after a vault, a jump, or a shove from a car) can always step off it.
 */
export function edgeBars(sim: Sim, c: Char, x0: number, y0: number, x1: number, y1: number): boolean {
  const w = sim.world, r = CHAR_R, z = c.z, l = Math.floor(z + 0.05);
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
export function edgePush(sim: Sim, c: Char): [number, number] | null {
  const w = sim.world, r = CHAR_R, z = c.z, l = Math.floor(z + 0.05);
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

/** The car whose roof is under sim point at about sim height, if any, and the height of that roof. */
export function roofUnder(sim: Sim, x: number, y: number, z: number): Car | null {
  let found: Car | null = null, top = -1e9;
  for (const car of sim.cars) {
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
export function ladderSide(sim: Sim, c: Char, z: number): number {
  const w = sim.world;
  const cx = Math.floor(c.x), cy = Math.floor(c.y), l = Math.floor(z + 0.05);
  const fx = c.x - cx, fy = c.y - cy;
  for (let d = 0; d < 4; d++) {
    const near = d === 0 ? fy < 0.5 : d === 2 ? fy > 0.5 : d === 1 ? fx > 0.5 : fx < 0.5;
    if (near && w.edgeAt(cx, cy, l, d) === Edge.Ladder) return d;
  }
  return -1;
}

export function updateChar(sim: Sim, c: Char) {
  c.px = c.x; c.py = c.y; c.pz = c.z;
  if (c.dead) {
    c.deadT += DT;
    // a body thrown by a blast or a car flies, lands and slides to a stop
    if (!c.grounded || Math.abs(c.vx) + Math.abs(c.vy) > 0.05) {
      const nx = c.x + c.vx * DT, ny = c.y + c.vy * DT;
      if (canMove(sim, c, nx, ny)) { c.x = nx; c.y = ny; } else { c.vx *= -0.2; c.vy *= -0.2; }
      const g = sim.world.surface(c.x, c.y, c.z + STEP);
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
    const g = sim.world.surface(c.x, c.y, c.z + STEP);
    if (c.z > g + 0.01) { c.vz -= 15 * DT; c.z = Math.max(g, c.z + c.vz * DT); c.grounded = c.z <= g + 0.001; } else { c.z = g; c.vz = 0; c.grounded = true; }
    const cop = c.arrestBy >= 0 ? sim.charMap.get(c.arrestBy) : undefined;
    if (c.arrestBy >= 0 && (!cop || cop.dead)) {
      c.arrestT = 0; c.stunT = 0.5;
      if (c.player >= 0) sim.events.push({ t: 'msg', text: 'LOOSE', player: c.player });
    } else if (c.arrestT <= 0) takeAway(sim, c);
    return;
  }
  // the cross on the ground by a hospital's door mends anybody who stands on it
  if (c.kind === KIND_PLAYER && c.hp < 100 && c.car < 0 && (sim.tick + c.id) % 6 === 0) {
    for (const zn of sim.places('hospital')) if (Math.abs(c.x - (zn.params!.hx as number)) < 1.1 && Math.abs(c.y - (zn.params!.hy as number)) < 1.1) { c.hp = Math.min(100, c.hp + 15 * DT * 6); break; }
  }
  if (c.cd > 0) c.cd -= DT;
  if (c.invulnT > 0) c.invulnT -= DT;
  if (c.invisT > 0) c.invisT -= DT;
  if (c.ddT > 0) c.ddT -= DT;
  if (c.stunT > 0) c.stunT -= DT;
  if (c.hitCd > 0) c.hitCd -= DT;
  if (c.burnT > 0) {
    c.burnT -= DT;
    hurt(sim, c, 26 * DT, c.burnBy, 'fire');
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
  if (c.tackleCd > 0) c.tackleCd -= DT;
  // hauling themselves out of the water on to the bank: nothing else until they are up
  if (c.mantleT > 0) {
    const k = Math.min(1, DT / c.mantleT);
    c.x += (c.mantleX - c.x) * k; c.y += (c.mantleY - c.y) * k; c.z += (c.mantleZ - c.z) * k;
    c.vx = 0; c.vy = 0; c.vz = 0; c.sprinting = false; c.lockId = -1; c.candId = -1;
    c.mantleT -= DT;
    if (c.mantleT <= 0) { c.mantleT = 0; c.x = c.mantleX; c.y = c.mantleY; c.z = c.mantleZ; c.grounded = true; c.fallFrom = c.z; c.drownT = 0; }
    return;
  }
  // (a player in the water swims: slowly, with no weapon, no jump and no roll, for as long as their breath lasts)
  const swim = c.kind === KIND_PLAYER && c.drownT > 0 && c.car < 0;

  if (c.car >= 0) {
    c.lockId = -1; c.candId = -1; c.onCar = -1; // no lock-on or target marker from inside a vehicle
    const car = sim.carMap.get(c.car);
    if (!car || car.dead) { c.car = -1; c.door = 0; }
    else {
      c.x = car.x; c.y = car.y; c.z = car.z; c.h = car.h; c.vx = car.vx; c.vy = car.vy;
      // getting out: hands are off the controls until the door is open
      if (c.door === 5) {
        car.doorT = 0.25; car.doorSide = c.doorSide || 1;
        c.doorT -= DT;
        if (c.doorT <= 0) exitCar(sim, c, car);
        return;
      }
      if (car.driver !== c.id) {
        // riding beside the driver: hands free for a handgun, fired where they aim
        if (car.rider !== c.id) { c.car = -1; c.door = 0; return; } // (the seat is no longer theirs)
        if (nextEdge) cycleWeapon(sim, c, inp.wnext);
        if (!sim.predicting) reloadStep(sim, c, DT);
        if (inp.face != null) c.h = inp.face;
        if (inp.fire && c.cd <= 0 && (c.wp === Wp.Pistol || c.wp === Wp.SMG) && loaded(c) && canAttack(sim, c)) fireChar(sim, c, car.id);
        if (enterEdge) { c.door = 5; c.doorT = EXIT_T; c.doorSide = doorUsable(sim, car, -1) ? -1 : freeDoor(sim, car, c, true); sim.events.push({ t: 'door', x: car.x, y: car.y, z: car.z }); }
        return;
      }
      if (CARS[car.type].bike) {
        // a rider has their hands free enough for a handgun, fired where they aim (or straight ahead)
        if (nextEdge) cycleWeapon(sim, c, inp.wnext);
        if (!sim.predicting) reloadStep(sim, c, DT);
        if (inp.fire && c.cd <= 0 && (c.wp === Wp.Pistol || c.wp === Wp.SMG) && loaded(c) && canAttack(sim, c)) { if (inp.face != null) c.h = inp.face; fireChar(sim, c, car.id); }
      } else {
        if (nextEdge) cycleCarWeapon(sim, car);
        if (inp.fire && canAttack(sim, c)) fireCar(sim, c, car);
      }
      if (specEdge) dropCarItem(sim, c, car);
      if (enterEdge) { c.door = 5; c.doorT = EXIT_T; c.doorSide = freeDoor(sim, car, c, true); sim.events.push({ t: 'door', x: car.x, y: car.y, z: car.z }); }
      return;
    }
  }

  // getting into a car: walk to the door, open it, drag out whoever is driving, climb in
  let cancelled = false;
  if (c.door > 0) {
    // jumping, rolling, shooting or pressing enter again calls it off, until you are climbing in
    if (c.door < 4 && (jumpEdge || rollEdge || enterEdge || inp.fire)) { c.door = 0; cancelled = true; }
    else {
      const r = doorStep(sim, c);
      if (r === true) return;
      if (r) inp = r;
    }
  }

  // facing and desired velocity
  let mx = inp.mx, my = inp.my;
  const ml = Math.hypot(mx, my);
  if (ml > 1) { mx /= ml; my /= ml; }
  if (c.player >= 0 && !sim.players[c.player].bot && sim.players[c.player].opts.autoTarget) updateLock(sim, c, inp);
  else { c.lockId = -1; c.candId = -1; }
  if (c.stunT <= 0) {
    const lk = c.lockId >= 0 ? lockPos(sim, c) : null;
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
    if (inp.sprint && ml > 0.1 && !c.winded && c.grounded && c.rollT <= 0 && c.stunT <= 0 && !swim) {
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
  if (swim) sp = MOVE.swim;
  // roll: a quick dodge that also carries you over a rail and puts out fire
  if (rollEdge && !swim && c.kind === KIND_PLAYER && c.rollT <= 0 && c.rollCd <= 0 && c.grounded && c.stunT <= 0 && c.climb === 0 && c.stamina >= MOVE.rollCost * 0.5) {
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
    // on ground too steep to stand on there is no walking: the body slides down the slope
    let sliding = false;
    if ((sim.world.corner || sim.world.sN) && c.climb === 0 && c.onCar < 0) {
      const g = sim.world.gradAt(c.x, c.y, c.z + 0.3, GR);
      if (g > SLIDE_GRADE && sim.world.hitSloped()) {
        sliding = true; c.sprinting = false;
        c.vx += (-GR.gx / g * SLIDE_SPEED - c.vx) * a * 0.5; c.vy += (-GR.gy / g * SLIDE_SPEED - c.vy) * a * 0.5;
      }
    }
    if (!sliding) {
      c.vx += (mx * sp - c.vx) * a;
      c.vy += (my * sp - c.vy) * a;
    }
    if (jumpEdge && c.stunT <= 0 && !swim) {
      c.vz = c.sprinting ? MOVE.sprintJumpVz : MOVE.jumpVz; c.grounded = false; c.fallFrom = c.z; c.climb = 0;
      const f = c.sprinting ? MOVE.sprintJumpSpeed : Math.max(Math.hypot(c.vx, c.vy), sp * 0.9);
      const ja = c.sprinting && ml > 0.1 ? Math.atan2(my, mx) : c.h;
      c.vx = Math.cos(ja) * f; c.vy = Math.sin(ja) * f;
      // jumping off a moving car keeps its speed
      const under = c.onCar >= 0 ? sim.carMap.get(c.onCar) : undefined;
      if (under) { c.vx += under.vx; c.vy += under.vy; }
    }
  } else {
    c.vx += mx * sp * 1.5 * DT;
    c.vy += my * sp * 1.5 * DT;
  }
  const dx = c.vx * DT, dy = c.vy * DT;
  if (dx !== 0 || dy !== 0) {
    if (canMove(sim, c, c.x + dx, c.y + dy)) { c.x += dx; c.y += dy; }
    else if (swim && climbOut(sim, c, dx, dy)) { /* at the bank: up they go */ }
    else {
      // what stopped it, if it was a wall: the nearest point of that wall
      const hit = sim.blk, bx = sim.blkX, by = sim.blkY;
      // against a diagonal wall the way on is along it, not along either axis
      let along = false;
      if (sim.blkD) {
        const ex = c.x - bx, ey = c.y - by, el = Math.hypot(ex, ey);
        if (el > 1e-5) {
          const nx = ex / el, ny = ey / el, into = dx * nx + dy * ny;
          const sx = dx - into * nx + nx * 0.002, sy = dy - into * ny + ny * 0.002;
          if (Math.hypot(sx, sy) > 1e-4 && canMove(sim, c, c.x + sx, c.y + sy)) { c.x += sx; c.y += sy; along = true; }
        }
      }
      if (along) { /* slid along the wall */ }
      else if (canMove(sim, c, c.x + dx, c.y)) { c.x += dx; c.vy = 0; }
      else if (canMove(sim, c, c.x, c.y + dy)) { c.y += dy; c.vx = 0; }
      else {
        // Neither straight way is open: sim is the outside corner of a wall. Slide round it,
        // keeping the part of the step that runs along the corner and dropping the part into it.
        let slid = false;
        const ex = c.x - bx, ey = c.y - by, el = Math.hypot(ex, ey);
        if (hit && el > 1e-5) {
          const nx = ex / el, ny = ey / el, into = dx * nx + dy * ny;
          const sx = dx - into * nx + nx * 0.002, sy = dy - into * ny + ny * 0.002;
          if (Math.hypot(sx, sy) > 1e-4 && canMove(sim, c, c.x + sx, c.y + sy)) { c.x += sx; c.y += sy; slid = true; }
        }
        if (!slid) { c.vx = 0; c.vy = 0; }
      }
    }
    c.walk += Math.hypot(dx, dy);
  }
  // standing on a car roof: the car carries you with it
  if (c.onCar >= 0 && c.grounded) {
    const under = sim.carMap.get(c.onCar);
    if (under && !under.dead) {
      const cx = under.vx * DT, cy = under.vy * DT;
      if (canMove(sim, c, c.x + cx, c.y + cy)) { c.x += cx; c.y += cy; }
    }
  }
  // a body that has ended up inside a rail or fence is eased back out of it
  if (c.rollT <= 0) {
    const push = edgePush(sim, c);
    if (push) {
      const pl = Math.hypot(push[0], push[1]), k = Math.min(1, (2.5 * DT) / pl);
      const px = c.x + push[0] * k, py = c.y + push[1] * k;
      if (canStand(sim, px, py, c.z)) { c.x = px; c.y = py; }
    }
  }
  if (c.slideT > 0) c.slideT -= DT;
  charProps(sim, c);
  const w = sim.world;
  let g = w.surface(c.x, c.y, c.z + STEP);
  let gm = w.hitMat;
  // car roofs are ground too: jump on to a car and you land on it
  // (only someone in the air or already on a roof can be over one, which keeps sim cheap)
  const wasOn = c.onCar;
  c.onCar = -1;
  if (c.climb === 0 && (!c.grounded || wasOn >= 0)) {
    const rc = roofUnder(sim, c.x, c.y, c.z);
    if (rc) { const roof = rc.z + ROOF_BASE + CARS[rc.type].hgt; if (roof > g) { g = roof; gm = 0; c.onCar = rc.id; } }
  }
  // ladders: push into one to climb, step off a roof above one to climb down, jump to let go
  if (c.climb < 0) {
    if (jumpEdge) { c.climb = 0; c.fallFrom = c.z; }
    else if (c.z - g < 0.05) { c.z = g; c.climb = 0; c.grounded = true; c.vz = 0; }
    else if (ladderSide(sim, c, c.z - 0.3) < 0) { c.climb = 0; c.fallFrom = c.z; }
    else { c.z = Math.max(g, c.z - 2.4 * DT); c.vz = 0; c.grounded = false; c.fallFrom = c.z; }
  } else if (ml > 0.1 && c.stunT <= 0) {
    const d = ladderSide(sim, c, c.z);
    const push = d < 0 ? 0 : d === 0 ? -my : d === 2 ? my : d === 1 ? mx : -mx;
    if (push > 0.3) { c.climb = 1; c.z += 1.6 * DT; c.vz = 0; c.grounded = false; c.fallFrom = c.z; }
    else if (c.climb > 0) c.climb = 0;
  } else if (c.climb > 0) c.climb = 0;
  if (c.climb !== 0) { c.vx *= 0.8; c.vy *= 0.8; }
  else if (c.grounded) {
    if (g >= c.z - STEP - 0.02) { if (g <= c.z + STEP) c.z = g; }
    else {
      c.grounded = false; c.vz = 0; c.fallFrom = c.z;
      if (ladderSide(sim, c, c.z - 0.6) >= 0) c.climb = -1;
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
        hurt(sim, c, fall > MOVE.fallFatal ? 999 : MOVE.fallBase + (fall - MOVE.fallSafe) * MOVE.fallPer, -1, 'fall');
        c.stunT = Math.max(c.stunT, MOVE.fallStun);
        if (c.dead) return;
      }
    }
  }
  if (c.grounded && gm === Mat.Water) {
    if (c.drownT === 0) sim.events.push({ t: 'splash', x: c.x, y: c.y, z: c.z });
    c.drownT += DT;
    // a player swims until their breath is gone; anybody else from the city goes under at once
    if (c.kind !== KIND_PLAYER) c.vx *= 0.8, c.vy *= 0.8;
    if (c.drownT > (c.kind === KIND_PLAYER ? MOVE.swimSecs : 0.3)) { c.invulnT = 0; hurt(sim, c, 999, -1, 'water'); return; }
  } else if (c.grounded && c.drownT > 0) c.drownT = 0; // dry land: breath back

  if (nextEdge) cycleWeapon(sim, c, inp.wnext);
  if (c.kind === KIND_PLAYER && !sim.predicting) reloadStep(sim, c, DT);
  const heavy = c.wp === Wp.Rocket || c.wp === Wp.Grenade || c.wp === Wp.Molotov;
  if (inp.fire && !swim && c.stunT <= 0 && c.climb === 0 && c.rollT <= 0 && !(c.sprinting && heavy) && canAttack(sim, c)) {
    if (c.wp === Wp.Electro) fireElectro(sim, c);
    else if (c.cd <= 0 && loaded(c)) fireChar(sim, c);
  }
  if (enterEdge && !cancelled && c.door === 0 && c.stunT <= 0 && c.grounded) tryEnter(sim, c);
}

/**
 * People on foot are solid to one another: two bodies that overlap are pushed apart.
 * The lighter gives more ground (a pedestrian yields to a cop, a cop to a player), and
 * whoever is walking into the other slides round instead of pushing on. Two people meeting
 * head on each keep to their own right, so they pass. A roll dodges through.
 */
/**
 * A swimmer pushing against a bank: if the ground just ahead is dry, can be stood on, and is
 * no more than swimReach above the water, they start to haul themselves out on to it.
 */
function climbOut(sim: Sim, c: Char, dx: number, dy: number): boolean {
  const l = Math.hypot(dx, dy);
  if (l < 1e-6) return false;
  const w = sim.world, ux = dx / l, uy = dy / l;
  for (const reach of [0.45, 0.7]) {
    const px = c.x + ux * (CHAR_R + reach), py = c.y + uy * (CHAR_R + reach);
    const h = w.surface(px, py, c.z + MOVE.swimReach + 0.2);
    if (w.hitMat === Mat.Water || h <= c.z + 0.3 || h - c.z > MOVE.swimReach || !canStand(sim, px, py, h) || w.ceiling(px, py, h + 0.05) < h + 0.9) continue;
    c.mantleT = MOVE.swimOut; c.mantleX = px; c.mantleY = py; c.mantleZ = h;
    c.vx = 0; c.vy = 0;
    return true;
  }
  return false;
}

/** a, sprinting, has run into b (n points from a to b). True if it was a tackle. */
function tackle(sim: Sim, a: Char, b: Char, nx: number, ny: number): boolean {
  if (a.kind !== KIND_PLAYER || !a.sprinting || a.tackleCd > 0 || b.stunT > 0 || b.invulnT > 0 || !b.grounded || sim.sameTeam(a.player, b.player)) return false;
  const sp = Math.hypot(a.vx, a.vy);
  if (sp < MOVE.sprint * 0.8 || (a.vx * nx + a.vy * ny) / sp < 0.6) return false;
  if (a.player >= 0) sim.players[a.player].tackles++;
  a.tackleCd = 1.5; a.stamina = Math.max(0, a.stamina - 0.25); a.stamDelay = MOVE.refillDelay;
  b.stunT = 0.8; b.vx = a.vx * 0.9; b.vy = a.vy * 0.9;
  a.vx *= 0.35; a.vy *= 0.35;
  sim.events.push({ t: 'crash', x: b.x, y: b.y, z: b.z, v: 2 });
  hurt(sim, b, 12, a.player, 'tackle');
  return true;
}

export function collideChars(sim: Sim) {
  const cs = sim.chars, R = CHAR_R * 2;
  const solid = (c: Char) => !c.dead && c.car < 0 && c.rollT <= 0 && c.climb === 0 && c.door !== 4;
  const mass = (c: Char) => (c.kind === KIND_PLAYER ? 3 : c.kind === KIND_COP ? 2 : 1);
  const near = sim.nearC;
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i];
    if (!solid(a)) continue;
    const n = sim.charsNear(a.x, a.y, 1.2, near);
    for (let j = 0; j < n; j++) {
      const b = near[j];
      if (b.id <= a.id) continue; // each pair once
      const ex = b.x - a.x, ey = b.y - a.y;
      if (ex > R || ex < -R || ey > R || ey < -R || Math.abs(b.z - a.z) > 0.7 || !solid(b)) continue;
      const d = Math.hypot(ex, ey);
      if (d >= R) continue;
      // dead centre on each other: part along a direction fixed by their ids
      const nx = d > 1e-4 ? ex / d : Math.cos(a.id * 2.4), ny = d > 1e-4 ? ey / d : Math.sin(a.id * 2.4);
      // A player sprinting into somebody knocks them down: a shoulder charge. It costs
      // stamina and cannot be done again at once; it does little harm but leaves the other
      // on the ground for most of a second. Not to their own side.
      if (tackle(sim, a, b, nx, ny) || tackle(sim, b, a, -nx, -ny)) continue;
      const o = R - d, ma = mass(a), mb = mass(b);
      // each takes a share by the other's weight; what one cannot take (a wall behind it) goes to the other
      let sa = o * mb / (ma + mb), sb = o - sa;
      if (!canMove(sim, a, a.x - nx * sa, a.y - ny * sa)) { sb = o; sa = 0; }
      if (!canMove(sim, b, b.x + nx * sb, b.y + ny * sb)) { sa = sb === o ? 0 : o; sb = 0; }
      if (sa > 0 && canMove(sim, a, a.x - nx * sa, a.y - ny * sa)) { a.x -= nx * sa; a.y -= ny * sa; }
      if (sb > 0) { b.x += nx * sb; b.y += ny * sb; }
      slideRound(sim, a, -nx, -ny, 1);
      slideRound(sim, b, nx, ny, 1);
    }
  }
}

/** Walking into something whose surface faces (nx, ny): step sideways round it, keeping to one side once chosen. */
export function slideRound(sim: Sim, c: Char, nx: number, ny: number, dflt = c.id & 1 ? 1 : -1) {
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
    if (canMove(sim, c, sx, sy)) { c.x = sx; c.y = sy; c.slide = sd; c.slideT = 2; break; }
  }
}
