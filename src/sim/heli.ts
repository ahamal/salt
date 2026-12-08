// Helicopters: lift, flight, the nose gun, and coming down.
import { Mat } from './world';
import { angDiff, clamp } from './rng';
import { DT, Char, Car, KIND_PLAYER, KIND_PED, PK_BULLET } from './defs';
import { Wp } from './data/weapons';
import { CARS, HELI, CarDef } from './data/vehicles';
import { scarePeds } from './ai/people';
import type { Sim } from './sim';
import { CAR_GRAVITY } from './tuning';
import { damageCar, explode, hurt } from './damage';
import { driverPlayer, moveCar } from './driving';
import { addProj } from './weapons';

/** The helicopter a character is flying, if they are in one and it is off the ground. */
export function flying(sim: Sim, c: Char): Car | null {
  const car = c.car >= 0 ? sim.carMap.get(c.car) : undefined;
  return car && CARS[car.type].heli && !car.grounded && !car.dead ? car : null;
}

// ---------------------------------------------------------------- helicopters
/** The ground under a helicopter: the highest surface beneath its body that it is not below. */
export function heliGround(sim: Sim, car: Car, def: CarDef, from = car.z): number {
  // (looked for from where it was before sim tick's fall, so a fast drop cannot pass through the ground between looks)
  const w = sim.world, c = Math.cos(car.h), s = Math.sin(car.h), zt = from + 0.1;
  let g = 0, water = 0, lo = 99;
  for (const [lx, ly] of [[0, 0], [def.len * 0.3, 0], [-def.len * 0.3, 0], [0, def.wid * 0.4], [0, -def.wid * 0.4]]) {
    const h = w.surface(car.x + c * lx - s * ly, car.y + s * lx + c * ly, zt);
    if (w.hitMat === Mat.Water) water++;
    if (h <= zt && h > g) g = h;
    if (h < lo) lo = h;
  }
  // how uneven the ground under the skids is (it matters only on sloping ground)
  sim.heliTilt = w.corner ? g - lo : 0;
  sim.heliWater = water >= 4;
  return g;
}

/**
 * One tick of a helicopter. With somebody at the controls the rotor winds up, and at speed
 * it lifts: handbrake climbs, special sinks, neither holds the height. Throttle pushes it
 * along its heading and steering swings it round, at a standstill too. Left alone in the
 * air it winds down and settles; wrecked, it falls.
 */
export function updateHeli(sim: Sim, car: Car, def: CarDef, drv: Char | undefined, thr: number, steer: number, hb: boolean, sp0: number) {
  const w = sim.world;
  const manned = !!drv && !car.dead && drv.door !== 5;
  car.rotor = clamp(car.rotor + (car.dead ? -DT / 0.9 : manned ? DT / HELI.spinUp : -DT / HELI.spinDown), 0, 1);
  const lift = car.rotor >= 0.98 && manned;
  const up = lift && hb, down = lift && drv!.input.special;
  const g = heliGround(sim, car, def);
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
  const impact = moveCar(sim, car, def, nh, sp0, 0);
  if (impact > 1.5 && !car.dead) {
    // rotors and tail do not take knocks well
    damageCar(sim, car, 8 + (impact - 1.5) * 10, -1, true);
    sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: impact });
  }
  // touching down
  if (!car.grounded) {
    const g2 = heliGround(sim, car, def, Math.max(z0, car.z));
    if (car.z <= g2 && car.vz <= 0) {
      const hit = -car.vz, slide = Math.hypot(car.vx, car.vy);
      car.z = g2; car.grounded = true; car.vz = 0; car.airT = 0;
      if (car.dead) {
        // a wreck coming down from any height goes up again where it lands
        if (hit > 5 && car.over === 0) { car.over = 1; explode(sim, car.x, car.y, car.z + 0.3, 2.3, 80, sim.time - car.lastByT < 12 ? car.lastBy : -1, 'carexp', car.id); }
      } else if (sim.heliTilt > 0.25 && sim.heliTilt < 1.2) {
        // set down across a slope: the skids do not sit, and it is a hard landing however gently it came
        damageCar(sim, car, 22 + Math.max(0, hit - HELI.hardLanding) * 16, -1, true);
        sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: Math.max(hit, 3) });
      } else if (hit > HELI.hardLanding || slide > 5) {
        damageCar(sim, car, Math.max(0, hit - HELI.hardLanding) * 16 + Math.max(0, slide - 5) * 8, -1, true);
        sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: Math.max(hit, slide) });
      }
      if (sim.heliWater) { car.sinkT = 0.01; sim.events.push({ t: 'splash', x: car.x, y: car.y, z: car.z }); }
    }
  }
  // The blades, low down, are no place to stand. (Landed, they are over everyone's head.)
  if (car.rotor > 0.9 && !car.grounded && !car.dead) {
    const by = driverPlayer(sim, car);
    for (const o of sim.chars) {
      // (only somebody standing there: a pilot who has just jumped falls clear of them)
      if (o.dead || o.car >= 0 || !o.grounded || Math.abs(o.x - car.x) > 1.4 || Math.abs(o.y - car.y) > 1.4) continue;
      // their head is at about 0.8 above their feet; the blades are at the top of the machine
      const blade = car.z + def.hgt;
      if (blade < o.z + 0.2 || blade > o.z + 1.0 || Math.hypot(o.x - car.x, o.y - car.y) > 1.3) continue;
      hurt(sim, o, 140 * DT, by, 'roadkill');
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
export function fireHeli(sim: Sim, c: Char, car: Car, def: CarDef) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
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
  for (const o of sim.chars) { if (o.dead || o.car >= 0 || o.id === c.id || o.invisT > 0 || o.kind === KIND_PED) continue; tryT(o, 0.45, o.kind === KIND_PLAYER ? 0 : 1); }
  for (const o of sim.cars) { if (o.dead || o === car || o.sinkT > 0 || driverPlayer(sim, o) < 0) continue; tryT(o, 0.3, 0.5); }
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
    slope = (Math.min(car.z, sim.world.surface(gx, gy, car.z + 0.5)) + 0.2 - oz) / 7;
  }
  slope = clamp(slope, -4, 0.4);
  const life = Math.min(1.2, (18 * Math.sqrt(1 + slope * slope)) / sp);
  const p = addProj(sim, PK_BULLET, ox, oy, oz, ang + (sim.rng.next() - 0.5) * 0.07, sp, life, 11, c.player, c.id, car.id, slope * sp);
  p.vx += car.vx * 0.4; p.vy += car.vy * 0.4;
  if (car.mg % 2 === 0) { sim.events.push({ t: 'shot', x: ox, y: oy, z: oz, wp: Wp.SMG, h: ang }); scarePeds(sim, car.x, car.y, 8, c.player); }
}
