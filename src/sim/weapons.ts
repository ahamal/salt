// Weapons: what is held, where the muzzle is, aim assist, and firing on foot and from vehicles.
import { Shape } from './world';
import { SIZE } from './tuning';
import { angDiff, clamp, Rng } from './rng';
import { DT, Char, Car, Proj, KIND_PLAYER, KIND_COP, PK_BULLET, PK_ROCKET, PK_FLAME, PK_GRENADE, PK_MOLOTOV, PK_SHELL } from './defs';
import { Wp, WP_COUNT, WDEF } from './data/weapons';
import { CARS, CAR_TANK } from './data/vehicles';
import { scarePeds } from './ai/people';
import type { Sim } from './sim';
import { damageCar, hurt, spray } from './damage';
import { fireHeli } from './heli';
import { lockPos } from './lockon';
import { stepProj } from './projectiles';

export function canAttack(sim: Sim, c: Char): boolean {
  return !(sim.cfg.mode === 'tag' && c.player >= 0 && c.player === sim.it);
}

/** A player's weapon with a magazine can only be fired with a round in it and no reload under way. (Anybody else just fires.) */
export function loaded(c: Char): boolean {
  if (c.kind !== KIND_PLAYER) return true;
  const d = WDEF[c.wp];
  return d.mag === 0 || (c.mag[c.wp] > 0 && c.reloadT <= 0);
}

/**
 * Reloading, once a tick for each player: an empty magazine reloads by itself, a tap of the
 * reload key tops one up, and changing weapon calls it off. Also lets the aim tighten.
 */
export function reloadStep(sim: Sim, c: Char, DT: number) {
  if (c.bloom > 0) c.bloom = Math.max(0, c.bloom - 1.6 * DT);
  const d = WDEF[c.wp], tap = c.input.reload && !c.pReload;
  c.pReload = c.input.reload;
  if (c.reloadT > 0 && c.reloadWp !== c.wp) c.reloadT = 0;
  if (d.mag === 0) return;
  // (the pistol's supply never runs out; the others can only load what is left)
  const reserve = c.wp === Wp.Pistol ? d.mag : Math.min(d.mag, Math.ceil(c.ammo[c.wp]));
  if (c.mag[c.wp] > reserve) c.mag[c.wp] = reserve;
  if (c.reloadT > 0) { c.reloadT -= DT; if (c.reloadT <= 0) { c.reloadT = 0; c.mag[c.wp] = reserve; } }
  else if (c.mag[c.wp] < reserve && (c.mag[c.wp] <= 0 || tap)) { c.reloadT = d.reload; c.reloadWp = c.wp; }
}

/**
 * The path a grenade or petrol bomb would take if this character threw it now towards
 * `ang`: x, y, z for each tick until it comes to rest or bursts. Empty for any other weapon.
 * Nothing is thrown: the real flight code is run on a stand-in with every outcome switched off.
 */
export function throwPath(sim: Sim, c: Char, ang: number, out: number[]): number[] {
  out.length = 0;
  if (c.wp !== Wp.Grenade && c.wp !== Wp.Molotov) return out;
  const d = WDEF[c.wp], h = c.h, was = sim.predicting, ne = sim.events.length, np = sim.projs.length;
  c.h = ang;
  const [ox, oy, oz] = muzzle(sim, c);
  c.h = h;
  sim.predicting = true;
  const p = addProj(sim, c.wp === Wp.Grenade ? PK_GRENADE : PK_MOLOTOV, ox, oy, oz, ang, throwSpeed(c), d.life, 0, -1, c.id, -1, 4.2);
  sim.projs.length = np;
  for (let i = 0; i < 200; i++) { out.push(p.x, p.y, p.z); if (stepProj(sim, p) || p.rest) break; }
  out.push(p.x, p.y, p.z);
  sim.predicting = was; sim.events.length = ne;
  return out;
}

/** How far in front of somebody a shot or a throw starts. */
const THROW_FWD = 0.32 * SIZE;
/**
 * How hard a grenade or a petrol bomb leaves the hand. A player who says how far off they are
 * aiming (input.td, with no height given) throws to land about there, between a lob at the
 * feet and a good half as far again as the table's throw; anybody else throws as the table says.
 */
export function throwSpeed(c: Char): number {
  const d = WDEF[c.wp], td = c.input.tz == null ? c.input.td : 0;
  // On flat ground it leaves the hand THROW_FWD in front of the thrower and, for each unit of speed, comes to rest this many blocks on:
  // a petrol bomb breaks where it first lands (0.70 s in the air), a grenade bounces once more before it lies still (0.90 in all).
  const reach = c.wp === Wp.Grenade ? 0.915 : 0.684; // (as measured in the game)
  return td > 0 ? clamp((td - THROW_FWD) / reach, d.speed * 0.25, d.speed * 1.6) : d.speed;
}

export function cycleWeapon(sim: Sim, c: Char, dir: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  for (let i = 1; i <= WP_COUNT; i++) {
    const k = (c.wp + dir * i + WP_COUNT * 4) % WP_COUNT;
    if (k === Wp.Pistol || c.ammo[k] > 0) { c.wp = k; return; }
  }
}

export function bestWeapon(sim: Sim, c: Char) {
  const order = [Wp.Rocket, Wp.Electro, Wp.Flame, Wp.SMG, Wp.Shotgun, Wp.Grenade, Wp.Molotov];
  for (const k of order) if (c.ammo[k] > 0) { c.wp = k; return; }
  c.wp = Wp.Pistol;
}

export function muzzle(sim: Sim, c: Char): [number, number, number] {
  let ox = c.x + Math.cos(c.h) * THROW_FWD, oy = c.y + Math.sin(c.h) * THROW_FWD;
  const oz = c.z + 0.5;
  if (sim.world.solidAt(ox, oy, oz)) { ox = c.x; oy = c.y; }
  return [ox, oy, oz];
}

export function addProj(sim: Sim, k: number, x: number, y: number, z: number, ang: number, speed: number, life: number, dmg: number, by: number, src: number, srcCar: number, vz = 0): Proj {
  const p: Proj = { k, x, y, z, px: x, py: y, pz: z, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, vz, life, by, src, srcCar, dmg, hit: k === PK_FLAME ? [] : null, rest: false };
  sim.projs.push(p);
  return p;
}

/** Gentle aim assist for human players: nudge the shot towards a target near the crosshair. */
export function assist(sim: Sim, c: Char, range: number): number {
  const cone = c.player >= 0 ? sim.players[c.player].opts.aimAssist : 0;
  const lk = c.lockId >= 0 ? lockPos(sim, c) : null;
  if (lk) { const t = Math.hypot(lk.x - c.x, lk.y - c.y) / 24; return Math.atan2(lk.y + lk.vy * t - c.y, lk.x + lk.vx * t - c.x); }
  if (!cone || c.player < 0 || sim.players[c.player].bot) return c.h;
  return assistAngle(sim, c, range, cone, c.h) ?? c.h;
}

/** The aim-corrected angle to the target nearest the given aim direction within a cone, or null if nobody is there. */
export function assistAngle(sim: Sim, c: Char, range: number, cone: number, from: number): number | null {
  let best: number | null = null, bs = cone;
  const consider = (x: number, y: number, z: number, vx: number, vy: number) => {
    const dx = x - c.x, dy = y - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range + 1 || dist < 0.4 || Math.abs(z - c.z) > 0.8) return;
    const t = dist / 24;
    const a = Math.atan2(dy + vy * t, dx + vx * t);
    const e = Math.abs(angDiff(a, from));
    if (e < bs && sim.world.los(c.x, c.y, c.z, x, y, z)) { bs = e; best = a; }
  };
  for (const o of sim.chars) if (!o.dead && o.car < 0 && o.id !== c.id && !(o.invisT > 0)) consider(o.x, o.y, o.z, o.vx, o.vy);
  for (const car of sim.cars) if (!car.dead && (car.driver >= 0 || car.npc)) consider(car.x, car.y, car.z, car.vx, car.vy);
  return best;
}

/** With nothing aimed at, a shot fired from sloping ground runs along the slope instead of level into the hill. */
const HG = { gx: 0, gy: 0 };
function hillAim(sim: Sim, c: Char, aim: number): number {
  const w = sim.world;
  if ((!w.corner && !w.sN) || !c.grounded) return 0;
  w.gradAt(c.x, c.y, c.z + 0.3, HG);
  if (!w.hitSloped()) return 0;
  return clamp(HG.gx * Math.cos(aim) + HG.gy * Math.sin(aim), -1.2, 1.2);
}

/** The scatter of one numbered shot: the same wherever it is worked out, so a network client's own bullets fly as the server's will. */
const SHOT_RNG = new Rng(0);
function shotRng(c: Char): Rng { SHOT_RNG.seed((Math.imul(c.player + 1, 0x9e3779b1) ^ Math.imul(c.shots + 1, 0x85ebca6b)) >>> 0); return SHOT_RNG; }

export function fireChar(sim: Sim, c: Char, srcCar = -1) {
  const wp = c.wp, d = WDEF[wp];
  // A numbered shot: a player on foot with a gun that fires bullets.
  const numbered = c.kind === KIND_PLAYER && srcCar < 0 && (wp === Wp.Pistol || wp === Wp.SMG || wp === Wp.Shotgun);
  // A network client rerunning its own movement decides nothing; but its own numbered shots
  // it does work out, to carry the wait and the magazine forward and to show the bullets.
  const ahead = sim.predicting;
  if (ahead && !numbered) return;
  const mul = c.ddT > 0 ? 2 : 1;
  const by = c.kind === KIND_COP ? -2 : c.player;
  const [ox, oy, oz] = muzzle(sim, c);
  c.cd = d.cd;
  // A player's aim loosens with each shot of sustained fire and tightens again when they let
  // up: the first shots are closer than the table's spread, a long burst wider.
  const loose = c.kind === KIND_PLAYER ? 0.65 + c.bloom * 1.1 : 1;
  if (c.kind === KIND_PLAYER) { c.bloom = Math.min(1, c.bloom + d.bloom); if (d.mag > 0) c.mag[wp]--; }
  if (c.kind === KIND_PLAYER && wp !== Wp.Pistol) {
    c.ammo[wp]--;
    if (c.ammo[wp] <= 0) { c.ammo[wp] = 0; if (!ahead) bestWeapon(sim, c); }
  }
  const shot = numbered ? (c.shots = (c.shots + 1) & 0xffff) : undefined;
  if (ahead && !sim.showShots) return;
  const r = numbered ? shotRng(c) : sim.rng;
  const aim = assist(sim, c, d.range);
  // A locked target above or below is shot at up or down: the rise per block of distance
  // that carries the shot from the muzzle to the middle of the target.
  const lk = c.lockId >= 0 ? lockPos(sim, c) : null;
  // (bots and police, who do not lock on, say where they are aiming instead)
  const slope = lk ? clamp((lk.z + (c.lockCar ? 0.3 : 0.45) - oz) / Math.max(0.4, Math.hypot(lk.x - ox, lk.y - oy)), -3, 3)
    : c.input.tz != null ? clamp((c.input.tz - oz) / Math.max(0.4, c.input.td), -3, 3) : hillAim(sim, c, aim);
  if (wp === Wp.Pistol || wp === Wp.SMG || wp === Wp.Shotgun) {
    for (let i = 0; i < d.pellets; i++) {
      const sp = d.speed * r.range(0.9, 1.1);
      const p = addProj(sim, PK_BULLET, ox, oy, oz, aim + (r.next() - 0.5) * 2 * d.spread * loose, sp, d.life, d.dmg * mul, by, c.id, srcCar, slope * sp);
      p.max = d.life; p.shot = shot;
    }
  } else if (wp === Wp.Rocket) {
    addProj(sim, PK_ROCKET, ox, oy, oz, aim, d.speed, d.life, d.dmg * mul, by, c.id, -1, c.input.tz != null ? slope * d.speed : 0);
  } else if (wp === Wp.Flame) {
    const p = addProj(sim, PK_FLAME, ox, oy, oz, c.h + (r.next() - 0.5) * 2 * d.spread, d.speed, d.life, d.dmg * mul, by, c.id, -1, slope * d.speed);
    p.vx += c.vx * 0.5; p.vy += c.vy * 0.5;
  } else {
    // (it takes none of the thrower's own speed with it: thrown on the run, it lands where it was aimed all the same)
    addProj(sim, wp === Wp.Grenade ? PK_GRENADE : PK_MOLOTOV, ox, oy, oz, c.h, throwSpeed(c), d.life, d.dmg * mul, by, c.id, -1, 4.2);
  }
  if (wp !== Wp.Flame || sim.tick % 6 === 0) {
    sim.events.push(numbered ? { t: 'shot', x: ox, y: oy, z: oz, wp, h: c.h, seat: c.player, n: shot } : { t: 'shot', x: ox, y: oy, z: oz, wp, h: c.h });
    if (!ahead) scarePeds(sim, c.x, c.y, d.noise, c.kind === KIND_PLAYER ? c.player : -1);
  }
}

export function fireElectro(sim: Sim, c: Char) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (c.kind === KIND_PLAYER) {
    if (c.ammo[Wp.Electro] <= 0) { bestWeapon(sim, c); return; }
    c.ammo[Wp.Electro] -= 0.5;
    if (c.ammo[Wp.Electro] <= 0) { c.ammo[Wp.Electro] = 0; bestWeapon(sim, c); }
  }
  const d = WDEF[Wp.Electro];
  const mul = c.ddT > 0 ? 2 : 1;
  const pts: number[] = [c.x + Math.cos(c.h) * 0.3, c.y + Math.sin(c.h) * 0.3, c.z + 0.5];
  let fx = c.x, fy = c.y, fz = c.z, range = d.range, cone = 0.75;
  const used = new Set<number>([c.id]);
  for (let hop = 0; hop < 3; hop++) {
    let best: Char | Car | null = null, bd = range, isCar = false;
    for (const o of sim.chars) {
      if (o.dead || o.car >= 0 || used.has(o.id)) continue;
      const dd = Math.hypot(o.x - fx, o.y - fy);
      if (dd >= bd || Math.abs(o.z - fz) > 0.9) continue;
      if (hop === 0 && Math.abs(angDiff(Math.atan2(o.y - fy, o.x - fx), c.h)) > cone) continue;
      if (!sim.world.los(fx, fy, fz, o.x, o.y, o.z)) continue;
      best = o; bd = dd; isCar = false;
    }
    for (const o of sim.cars) {
      if (o.dead || used.has(o.id) || o.id === c.car) continue;
      const dd = Math.hypot(o.x - fx, o.y - fy) - 0.5;
      if (dd >= bd || Math.abs(o.z - fz) > 0.9) continue;
      if (hop === 0 && Math.abs(angDiff(Math.atan2(o.y - fy, o.x - fx), c.h)) > cone) continue;
      best = o; bd = dd; isCar = true;
    }
    if (!best) break;
    used.add(best.id);
    const scale = hop === 0 ? 1 : 0.6;
    if (isCar) damageCar(sim, best as Car, 60 * mul * scale * DT, c.player);
    else { const o = best as Char; hurt(sim, o, d.dmg * mul * scale * DT, c.player, 'electro'); o.stunT = Math.max(o.stunT, 0.15); }
    pts.push(best.x, best.y, best.z + 0.45);
    fx = best.x; fy = best.y; fz = best.z; range = 2.5;
  }
  if (pts.length === 3) pts.push(c.x + Math.cos(c.h) * 1.6 + sim.rng.range(-0.3, 0.3), c.y + Math.sin(c.h) * 1.6 + sim.rng.range(-0.3, 0.3), c.z + 0.5);
  if (sim.tick % 2 === 0) sim.events.push({ t: 'arc', pts });
  if (sim.tick % 8 === 0) { sim.events.push({ t: 'shot', x: c.x, y: c.y, z: c.z, wp: Wp.Electro, h: c.h }); scarePeds(sim, c.x, c.y, 5, c.player); }
}

export function cycleCarWeapon(sim: Sim, car: Car) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const has = [car.mg > 0 || car.type === CAR_TANK, car.mines > 0, car.oil > 0];
  for (let i = 1; i <= 3; i++) { const k = (car.cwp + i) % 3; if (has[k]) { car.cwp = k; return; } }
}

export function fireCar(sim: Sim, c: Char, car: Car) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (car.cd > 0) return;
  const def = CARS[car.type];
  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  if (car.type === CAR_TANK) {
    // the shell leaves along the turret, wherever the hull is pointing
    car.cd = 1.3;
    const tx = Math.cos(car.turret), ty = Math.sin(car.turret), reach = def.len * 0.75 + 0.3;
    addProj(sim, PK_SHELL, car.x + tx * reach, car.y + ty * reach, car.z + 0.6, car.turret, 15, 1.1, 160, c.player, c.id, car.id);
    sim.events.push({ t: 'shot', x: car.x, y: car.y, z: car.z, wp: Wp.Rocket, h: car.turret });
    scarePeds(sim, car.x, car.y, 12, c.player);
    return;
  }
  if (def.heli) { fireHeli(sim, c, car, def); return; }
  if (def.mount) {
    const tx = Math.cos(car.turret), ty = Math.sin(car.turret);
    if (def.mount.kind === 'gun') {
      // a machine gun on the bed, fired where it points; when the belt is gone it is gone
      if (car.mg <= 0) return;
      car.cd = 0.1; car.mg--;
      const ox = car.x - fx * def.len * 0.2 + tx * 0.5, oy = car.y - fy * def.len * 0.2 + ty * 0.5;
      const p = addProj(sim, PK_BULLET, ox, oy, car.z + 0.75, car.turret + (sim.rng.next() - 0.5) * 0.05, 26, 0.5, 10, c.player, c.id, car.id);
      p.vx += car.vx * 0.5; p.vy += car.vy * 0.5;
      if (car.mg % 2 === 0) { sim.events.push({ t: 'shot', x: ox, y: oy, z: car.z + 0.75, wp: Wp.SMG, h: car.turret }); scarePeds(sim, car.x, car.y, 8, c.player); }
    } else if (Math.hypot(car.vx, car.vy) < def.max * 0.6) {
      // the water cannon: a jet that never runs dry, but only while the engine is not flat out
      car.cd = 0.05;
      spray(sim, car, c.player, c.id);
    }
    return;
  }
  if (car.cwp === 0 && car.mg <= 0) cycleCarWeapon(sim, car);
  if (car.cwp === 0 && car.mg > 0) {
    car.cd = 0.1; car.mg--;
    // out of the muzzles of the pair on the roof (drawn in render/cars.ts: these are its barrels' tips), one barrel then the other
    const side = ((car.mg & 1) ? 0.08 : -0.08) * SIZE, fwd = 0.44 * SIZE, oz = car.z + 0.24 * SIZE + def.hgt;
    const ox = car.x + fx * fwd - fy * side, oy = car.y + fy * fwd + fx * side;
    const p = addProj(sim, PK_BULLET, ox, oy, oz, car.h + (sim.rng.next() - 0.5) * 0.06, 26, 0.45, 12, c.player, c.id, car.id);
    p.vx += car.vx * 0.5; p.vy += car.vy * 0.5;
    if (car.mg % 2 === 0) { sim.events.push({ t: 'shot', x: ox, y: oy, z: oz, wp: Wp.SMG, h: car.h }); scarePeds(sim, car.x, car.y, 8, c.player); }
  } else if (car.cwp > 0) dropCarItem(sim, c, car);
}

export function dropCarItem(sim: Sim, c: Char, car: Car) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (car.cd > 0) return;
  const def = CARS[car.type];
  const bx = car.x - Math.cos(car.h) * (def.len / 2 + 0.45), by = car.y - Math.sin(car.h) * (def.len / 2 + 0.45);
  const useMine = car.mines > 0 && (car.cwp === 1 || car.oil <= 0);
  if (useMine) { car.mines--; car.cd = 0.5; sim.mines.push({ x: bx, y: by, z: car.z, by: c.player, arm: 0.8, srcCar: car.id }); sim.events.push({ t: 'door', x: bx, y: by, z: car.z }); }
  else if (car.oil > 0) { car.oil--; car.cd = 0.5; sim.oils.push({ x: bx, y: by, z: car.z, life: 25 }); sim.events.push({ t: 'door', x: bx, y: by, z: car.z }); }
}
