// Getting into and out of vehicles: doors, dragging drivers out, boats, and where people are put down.
import { Mat, MOVER_CHAR } from './world';
import { SIZE } from './tuning';
import { DT, Input, Char, Car, KIND_PLAYER, KIND_PED } from './defs';
import { CAR_AMBULANCE, CAR_TANK } from './data/vehicles';
import { CARS } from './data/vehicles';
import { copDeploy } from './ai/police';
import type { Sim } from './sim';
import { IN_T, OPEN_T, PULL_T } from './tuning';
import { hurt } from './damage';
import { canStand } from './onfoot';

// ---------------------------------------------------------------- cars: enter / exit
export function distToCar(sim: Sim, car: Car, x: number, y: number): number {
  const def = CARS[car.type];
  const dx = x - car.x, dy = y - car.y;
  const c = Math.cos(car.h), s = Math.sin(car.h);
  const lx = Math.abs(dx * c + dy * s) - def.len / 2, ly = Math.abs(-dx * s + dy * c) - def.wid / 2;
  return Math.hypot(Math.max(lx, 0), Math.max(ly, 0));
}

export function pointInCar(sim: Sim, car: Car, x: number, y: number, m: number): boolean {
  const def = CARS[car.type];
  const dx = x - car.x, dy = y - car.y;
  const c = Math.cos(car.h), s = Math.sin(car.h);
  return Math.abs(dx * c + dy * s) < def.len / 2 + m && Math.abs(-dx * s + dy * c) < def.wid / 2 + m;
}

export function placeBeside(sim: Sim, c: Char, car: Car): boolean {
  const def = CARS[car.type];
  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  const side = def.wid / 2 + 0.36, end = def.len / 2 + 0.36;
  const q = def.len * 0.3;
  // the middle of each side, each end, then the four quarters, so a whole crew can find room
  const opts = [[fy * side, -fx * side], [-fy * side, fx * side], [-fx * end, -fy * end], [fx * end, fy * end],
    [fy * side + fx * q, -fx * side + fy * q], [-fy * side + fx * q, fx * side + fy * q], [fy * side - fx * q, -fx * side - fy * q], [-fy * side - fx * q, fx * side - fy * q]];
  // (and the same again a step further out, for when a crowd is standing round the car)
  for (let k = 0; k < 8; k++) opts.push([opts[k][0] * 1.55, opts[k][1] * 1.55]);
  // First choice is a spot with nobody and nothing standing there. Failing that, of the
  // spots that can be stood on, the one with the most room round it.
  let bx = 0, by = 0, room = -1;
  for (const o of opts) {
    const x = car.x + o[0], y = car.y + o[1];
    // not on the far side of a wall or fence from the car
    if (!canStand(sim, x, y, car.z) || sim.world.edgeBlocks(car.x, car.y, x, y, car.z, MOVER_CHAR)) continue;
    if (sim.spotClear(x, y, car.z, c)) { bx = x; by = y; room = 99; break; }
    // (a spot inside another vehicle is no spot at all, however few people are near it)
    let inCar = false;
    for (const o2 of sim.cars) if (o2 !== car && !o2.dead && Math.abs(o2.z - car.z) < 0.8 && Math.abs(o2.x - x) < 5 && Math.abs(o2.y - y) < 5 && pointInCar(sim, o2, x, y, 0.15)) { inCar = true; break; }
    if (inCar) continue;
    let near = 9;
    for (const p of sim.chars) if (p !== c && !p.dead && p.car < 0 && Math.abs(p.z - car.z) < 0.8) near = Math.min(near, Math.hypot(p.x - x, p.y - y));
    if (near > room) { room = near; bx = x; by = y; }
  }
  // (the best of a bad lot may still be on top of somebody: then a step to whichever side has room)
  if (room >= 0 && room < 0.35) {
    step: for (const rad of [0.4, 0.7, 1.0, 1.4, 1.9]) for (let k = 0; k < 8; k++) {
      const x = bx + Math.cos(k * Math.PI / 4) * rad, y = by + Math.sin(k * Math.PI / 4) * rad;
      if (!canStand(sim, x, y, car.z) || sim.world.edgeBlocks(bx, by, x, y, car.z, MOVER_CHAR) || sim.cars.some(o2 => !o2.dead && Math.abs(o2.z - car.z) < 0.8 && Math.abs(o2.x - x) < 5 && Math.abs(o2.y - y) < 5 && pointInCar(sim, o2, x, y, 0.15))) continue;
      let ok = true; for (const p of sim.chars) if (p !== c && !p.dead && p.car < 0 && Math.abs(p.z - car.z) < 0.8 && Math.hypot(p.x - x, p.y - y) < 0.36) { ok = false; break; }
      if (ok) { bx = x; by = y; break step; }
    }
  }
  if (room >= 0) { c.x = bx; c.y = by; c.z = car.z; c.grounded = false; c.vz = 0; c.fallFrom = car.z; return true; }
  c.x = car.x; c.y = car.y; c.z = car.z + def.hgt; c.grounded = false; c.vz = 0; c.fallFrom = c.z;
  return true;
}

/** Where somebody stands to use a door: beside the car, level with the front seats. Side 0 has no door: it is wherever the character already is. */
export function doorPoint(sim: Sim, car: Car, side: number, c: Char | null = null): [number, number] {
  if (side === 0) return c ? [c.x, c.y] : [car.x, car.y];
  const def = CARS[car.type];
  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  // (a lorry or a bus is got into at its cab, at the front; a car at its middle)
  const out = side * (def.wid / 2 + 0.3 * SIZE), along = def.len * (def.len > 2.3 * SIZE && !def.heli && !def.boat ? 0.32 : 0.05);
  return [car.x + fx * along - fy * out, car.y + fy * along + fx * out];
}

/** Can a door be used: ground to stand on beside it, and no wall or fence between it and the car? */
export function doorUsable(sim: Sim, car: Car, side: number): boolean {
  const [x, y] = doorPoint(sim, car, side);
  return Math.abs(sim.world.surface(x, y, car.z + 0.3) - car.z) < 0.3 && canStand(sim, x, y, car.z) && !sim.world.edgeBlocks(car.x, car.y, x, y, car.z, MOVER_CHAR);
}

/**
 * Which door to use. Getting in: whichever side the character is nearer. Getting out: the
 * driver's side, and with nobody standing in the way if possible. 0 if neither can be used.
 */
export function freeDoor(sim: Sim, car: Car, c: Char, out: boolean): number {
  const near = (c.x - car.x) * -Math.sin(car.h) + (c.y - car.y) * Math.cos(car.h) >= 0 ? 1 : -1;
  for (const strict of out ? [true, false] : [false]) for (const s of out ? [1, -1] : [near, -near]) {
    if (!doorUsable(sim, car, s)) continue;
    if (strict) { const [x, y] = doorPoint(sim, car, s); if (!sim.spotClear(x, y, car.z, c)) continue; }
    return s;
  }
  return 0;
}

export function exitCar(sim: Sim, c: Char, car: Car) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const sp = Math.hypot(car.vx, car.vy);
  if (CARS[car.type].boat && car.wet) {
    // out of a boat: up on to the quay or the bank beside it. Out on open water there is nowhere to go.
    const to = landing(sim, car);
    c.door = 0;
    if (!to) { if (c.player >= 0) sim.events.push({ t: 'msg', text: 'NOWHERE TO LAND', player: c.player }); return; }
    c.x = c.px = to.x; c.y = c.py = to.y; c.z = c.pz = to.z; c.grounded = true; c.vx = 0; c.vy = 0; c.vz = 0; c.fallFrom = to.z;
    c.h = Math.atan2(to.y - car.y, to.x - car.x);
    c.car = -1;
    if (car.driver === c.id) car.driver = -1;
    if (car.rider === c.id) car.rider = -1;
    sim.events.push({ t: 'door', x: c.x, y: c.y, z: c.z });
    return;
  }
  // out through the door that was opened, if it is still clear; otherwise wherever there is room
  const s = c.door === 5 && c.doorSide !== 0 && doorUsable(sim, car, c.doorSide) ? c.doorSide : freeDoor(sim, car, c, true);
  if (s !== 0) {
    const [x, y] = doorPoint(sim, car, s);
    c.x = x; c.y = y; c.z = car.z; c.grounded = false; c.vz = 0; c.fallFrom = car.z;
    c.h = Math.atan2(y - car.y, x - car.x);
    car.doorSide = s; car.doorT = 0.2;
  } else placeBeside(sim, c, car);
  c.car = -1; c.door = 0;
  if (car.driver === c.id) car.driver = -1;
  if (car.rider === c.id) car.rider = -1;
  c.vx = car.vx * 0.5; c.vy = car.vy * 0.5;
  c.px = c.x; c.py = c.y; c.pz = c.z;
  if (sp > 4.5) { hurt(sim, c, (sp - 4.5) * 4, -1, 'fall'); c.stunT = 0.5; }
  sim.events.push({ t: 'door', x: c.x, y: c.y, z: c.z });
}

/**
 * One tick of getting into a car. Returns an input to walk with (still on the way to the
 * door), true when the character is held at the door and needs no more moving sim tick,
 * or null when the attempt has been dropped.
 */
export function doorStep(sim: Sim, c: Char): Input | true | null {
  const car = sim.carMap.get(c.doorCar);
  const drop = () => { c.door = 0; return null; };
  if (!car || car.dead || car.sinkT > 0 || c.stunT > 0 || Math.abs(car.z - c.z) > 0.8) return drop();
  const def = CARS[car.type];
  const drv = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  const live = !!drv && !drv.dead && drv !== c;
  const byPlayer = live && drv!.player >= 0;
  const sp = Math.hypot(car.vx, car.vy);
  // traffic and empty cars wait for you; a player at the wheel can still drive away
  if (!byPlayer) car.holdT = 0.1;
  const s = c.doorSide;
  const [dx, dy] = doorPoint(sim, car, s, c);
  const fx = Math.cos(car.h), fy = Math.sin(car.h), lx = -fy, ly = fx;

  if (c.door === 1) {
    c.doorT += DT;
    if (c.doorT > 3 || distToCar(sim, car, c.x, c.y) > 2.5) return drop();
    const d = Math.hypot(dx - c.x, dy - c.y);
    if (d < 0.14) { c.door = 2; c.doorT = def.bike ? 0.02 : OPEN_T; if (!def.bike) sim.events.push({ t: 'door', x: car.x, y: car.y, z: car.z }); return true; }
    // head straight for the door once on its side of the car; otherwise go round the nearer end
    const lat = ((c.x - car.x) * lx + (c.y - car.y) * ly) * s, lon = (c.x - car.x) * fx + (c.y - car.y) * fy;
    let tx = dx, ty = dy;
    if (lat < def.wid / 2 + 0.12) {
      const end = (lon >= 0 ? 1 : -1) * (def.len / 2 + 0.45);
      const side = Math.abs(lon) < def.len / 2 + 0.3 ? -s * (def.wid / 2 + 0.45) : s * (def.wid / 2 + 0.4);
      tx = car.x + fx * end + lx * side; ty = car.y + fy * end + ly * side;
    }
    const td = Math.hypot(tx - c.x, ty - c.y) || 1;
    const a = sim.autoInp;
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
    if (c.doorT <= 0) { c.door = 0; if (canRide(sim, c, car)) rideCar(sim, c, car); else enterCar(sim, c, car); }
    return true;
  }
  c.x += (dx - c.x) * 0.4; c.y += (dy - c.y) * 0.4;
  if (c.doorT > 0) return true;
  if (c.door === 2 && canRide(sim, c, car)) {
    // a team-mate at the wheel: nobody is dragged out, the other seat is taken
    if (sp > 2.2) return drop();
    c.door = 4; c.doorT = IN_T;
  } else if (c.door === 2 && (car.npc || live)) {
    if (sp > (car.npc ? 5 : 2.2)) return drop();
    throwOut(sim, car, c, s);
    c.door = 3; c.doorT = PULL_T;
  } else { c.door = 4; c.doorT = IN_T; }
  return true;
}

/** Whoever is driving comes out on to the road beside the door (side 0: wherever there is room), dazed. A police crew piles out armed instead. */
export function throwOut(sim: Sim, car: Car, by: Char, side: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const land = (v: Char) => {
    const fx = Math.cos(car.h), fy = Math.sin(car.h);
    const [dx, dy] = doorPoint(sim, car, side);
    // past the door and a step back, clear of whoever opened it
    const x = dx - fy * side * 0.5 - fx * 0.45, y = dy + fx * side * 0.5 - fy * 0.45;
    if (side !== 0 && canStand(sim, x, y, car.z) && Math.abs(sim.world.surface(x, y, car.z + 0.3) - car.z) < 0.3 && !sim.world.edgeBlocks(dx, dy, x, y, car.z, MOVER_CHAR) && sim.spotClear(x, y, car.z, v)) {
      v.x = x; v.y = y; v.z = car.z; v.grounded = false; v.vz = 0; v.fallFrom = car.z;
    } else placeBeside(sim, v, car);
    v.px = v.x; v.py = v.y; v.pz = v.z;
    v.h = Math.atan2(v.y - car.y, v.x - car.x);
  };
  if (car.driver >= 0) {
    const o = sim.charMap.get(car.driver);
    if (o && !o.dead && o !== by) {
      o.car = -1; o.door = 0;
      land(o);
      o.vx = 0; o.vy = 0; o.stunT = 0.9;
      sim.events.push({ t: 'door', x: o.x, y: o.y, z: o.z });
    }
    car.driver = -1;
  }
  // whoever was riding beside them comes out too
  if (car.rider >= 0) {
    const o = sim.charMap.get(car.rider);
    if (o && !o.dead && o !== by) { o.car = -1; o.door = 0; placeBeside(sim, o, car); o.px = o.x; o.py = o.y; o.pz = o.z; o.vx = 0; o.vy = 0; o.stunT = 0.9; }
    car.rider = -1;
  }
  if (car.npc) {
    if (car.cop && car.cop.crew > 0) {
      copDeploy(sim, car);
      if (by.player >= 0) sim.players[by.player].heat += 45;
    } else {
      const ped = sim.addChar(KIND_PED, car.x, car.y, car.z);
      land(ped);
      ped.color = 0x9aa5b1;
      ped.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0 };
      ped.speed = 2.4; ped.stunT = 0.9;
      if (by.player >= 0) sim.players[by.player].heat += 6;
    }
    car.npc = false; car.drive = null; car.cop = null; car.svc = null; car.siren = false;
  }
}

/**
 * Can this character ride in this car beside its driver? Only with a team-mate at the wheel
 * (so only in a team match), only in something with a second seat, and only if it is free.
 * In every other case getting into an occupied car means taking it.
 */
export function canRide(sim: Sim, c: Char, car: Car): boolean {
  const def = CARS[car.type];
  if (def.bike || def.heli || def.boat || def.mount || car.type === CAR_TANK || car.dead || car.npc) return false;
  const drv = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  if (!drv || drv.dead || drv === c || !sim.sameTeam(c.player, drv.player)) return false;
  const r = car.rider >= 0 ? sim.charMap.get(car.rider) : undefined;
  return !r || r.dead || r === c;
}

/** Take the seat beside the driver. */
export function rideCar(sim: Sim, c: Char, car: Car) {
  car.rider = c.id;
  c.car = car.id; c.door = 0;
  c.x = car.x; c.y = car.y; c.z = car.z;
}

export function tryEnter(sim: Sim, c: Char) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  let best: Car | null = null, bd = 1.2;
  for (const car of sim.cars) {
    if (car.dead || car.sinkT > 0 || car.over) continue;
    // (a boat lies below the quay it is moored at: it is reached from above, a long step down)
    const boat = CARS[car.type].boat && car.wet;
    if (boat ? c.z - car.z < -0.8 || c.z - car.z > 2.6 : Math.abs(car.z - c.z) > 0.8) continue;
    const d = distToCar(sim, car, c.x, c.y) - (boat ? 0.5 : 0);
    // not one on the far side of a fence or a wall, however close
    if (d < bd && !sim.world.edgeBlocks(c.x, c.y, car.x, car.y, c.z, MOVER_CHAR)) { bd = d; best = car; }
  }
  if (!best) return;
  if (CARS[best.type].boat && best.wet) {
    // no door to walk round to: hop down into it, if nobody is at the helm
    const at = best.driver >= 0 ? sim.charMap.get(best.driver) : undefined;
    if (!(at && !at.dead) && enterCar(sim, c, best)) sim.events.push({ t: 'door', x: best.x, y: best.y, z: best.z });
    return;
  }
  // too fast to catch if somebody is driving it; otherwise set off for the door
  const drv = best.driver >= 0 ? sim.charMap.get(best.driver) : undefined;
  const taken = best.npc || (!!drv && !drv.dead);
  if (taken && Math.hypot(best.vx, best.vy) > 5) return;
  // (to ride beside a team-mate, the door on the far side from the wheel, if it can be got to)
  c.door = 1; c.doorT = 0; c.doorCar = best.id;
  c.doorSide = canRide(sim, c, best) && doorUsable(sim, best, -1) ? -1 : freeDoor(sim, best, c, false);
}

export function enterCar(sim: Sim, c: Char, car: Car): boolean {
  const sp = Math.hypot(car.vx, car.vy);
  // normally the driver is already out by now (see doorStep); sim covers a direct call
  const o = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  if (o && !o.dead && o !== c && sp > 2.2) return false;
  if (car.npc && sp > 5) return false;
  throwOut(sim, car, c, 0);
  car.drive = null;
  car.cop = null;
  car.siren = false;
  car.driver = c.id;
  car.sleeping = false;
  car.spot = -1;
  c.car = car.id; c.door = 0;
  // an ambulance patches up whoever takes it, the once
  if (car.type === CAR_AMBULANCE && !car.used && c.kind === KIND_PLAYER && c.hp < 100) { car.used = true; c.hp = Math.min(100, c.hp + 40); if (c.player >= 0) sim.events.push({ t: 'msg', text: 'PATCHED UP', player: c.player }); }
  c.vx = 0; c.vy = 0;
  sim.events.push({ t: 'door', x: car.x, y: car.y, z: car.z });
  return true;
}

/** Out of an officer's reach: in a helicopter off the ground, or in a boat out on the water. Shot at, not grabbed. */
export function aloof(sim: Sim, c: Char): Car | null {
  const car = c.car >= 0 ? sim.carMap.get(c.car) : undefined;
  if (!car || car.dead) return null;
  const def = CARS[car.type];
  return (def.heli && !car.grounded) || (def.boat && car.wet) ? car : null;
}

/**
 * Dry ground to step out on to from a boat: the nearest spot within reach of its side that
 * can be stood on, no higher than a quay. Null out on open water.
 */
export function landing(sim: Sim, car: Car): { x: number; y: number; z: number } | null {
  let best: { x: number; y: number; z: number } | null = null, bd = 2.3;
  const cx = Math.floor(car.x), cy = Math.floor(car.y);
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) {
    if (!sim.world.inb(x, y)) continue;
    const px = x + 0.5, py = y + 0.5, g = sim.world.surface(px, py, car.z + 2.4);
    if (sim.world.hitMat === Mat.Water || g < car.z + 0.3 || g > car.z + 2.6) continue;
    const d = distToCar(sim, car, px, py);
    if (d < bd && canStand(sim, px, py, g) && sim.spotClear(px, py, g)) { bd = d; best = { x: px, y: py, z: g }; }
  }
  return best;
}
