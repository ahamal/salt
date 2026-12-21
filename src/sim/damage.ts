// Damage and death: hurting people and vehicles, blasts, wrecks, kills, arrests, and coming round.
import { Mat } from './world';
import { ARREST_T, PK_WATER, Char, Car, Player, KIND_PLAYER, KIND_PED, KIND_COP } from './defs';
import { CAR_ARMOURED } from './data/vehicles';
import { Wp, PT } from './data/weapons';
import { CARS, CAR_COP, CAR_SWAT, CAR_TANKER } from './data/vehicles';
import { PROPS, PropT, PC_BREAK, PC_PUSH, PC_VOLATILE } from './data/props';
import { scarePeds, pedHurt } from './ai/people';
import { copDeploy } from './ai/police';
import type { Sim } from './sim';
import { PROBATION, RAM_BONUS, WANTED_AT } from './tuning';
import { throwOut, placeBeside } from './doors';
import { breakGlass } from './driving';
import { ignite } from './projectiles';
import { breakProp, nearProps } from './props';
import { setIt } from './rules';
import { addProj } from './weapons';

/** ram: the damage comes from a collision or crash, not a weapon. speed is the closing speed of that collision. */
export function damageCar(sim: Sim, car: Car, dmg: number, by: number, ram = false, speed = 99) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (car.dead || car.fireT >= 0) return;
  if (by >= 0) {
    car.lastBy = by; car.lastByT = sim.time;
    const police = car.cop || car.type === CAR_COP || car.type === CAR_SWAT;
    // Ramming a car that is chasing you is how stars are shed, so it is not a new crime;
    // slow bumps against any police car are forgiven.
    const forgiven = ram && (speed < 3 || (car.cop !== null && car.cop.target === by));
    if (police && !forgiven) sim.players[by].heat += dmg * 0.25;
    // a wanted driver's ram hits a pursuer harder
    if (ram && car.cop && sim.players[by].wanted > 0) dmg *= RAM_BONUS;
    if (car.drive) car.drive.panicT = 6;
  }
  const bike = CARS[car.type].bike;
  if ((bike || CARS[car.type].open) && !ram) {
    // the rider is in the open: what hits the bike hits them
    const drv = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
    if (drv && !drv.dead) {
      hurt(sim, drv, dmg * (bike ? 1.5 : 1), by, 'shot');
      if (drv.dead) { drv.car = -1; car.driver = -1; }
    }
  }
  car.hp -= dmg;
  car.sleeping = false;
  if (car.hp <= 0) {
    car.hp = 0;
    // a bicycle has nothing to burn: it just folds up
    if (bike === 2) { spill(sim, car, 0, by); car.dead = true; car.deadT = 0; car.npc = false; car.drive = null; sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: 4 }); }
    else { car.fireT = 1.7; car.rammed = ram; }
  }
}

/**
 * A hard knock throws the rider off a bike. They land where the bike was, carried on at
 * its speed, dazed, and hurt in proportion to the blow. Traffic riders become pedestrians.
 */
export function spill(sim: Sim, car: Car, hit: number, by: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (!CARS[car.type].bike) return;
  let v: Char | undefined = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  if (v && v.dead) v = undefined;
  if (!v && car.npc && !car.cop) {
    v = sim.addChar(KIND_PED, car.x, car.y, car.z);
    v.color = 0x9aa5b1; v.speed = 2.4;
    v.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0, tx: car.x, ty: car.y, cross: 0 };
  }
  // an officer knocked off a police bike gets up and carries on after you on foot
  if (!v && car.cop && car.cop.crew > 0) { copDeploy(sim, car); car.cop = null; car.siren = false; }
  car.npc = false; car.drive = null; car.driver = -1;
  if (!v) return;
  v.car = -1; v.door = 0;
  v.x = car.x; v.y = car.y; v.z = car.z + 0.25; v.px = v.x; v.py = v.y; v.pz = v.z;
  v.vx = car.vx * 0.8; v.vy = car.vy * 0.8; v.vz = 2; v.grounded = false; v.fallFrom = car.z;
  v.stunT = Math.max(v.stunT, 1.1);
  if (hit > 0) hurt(sim, v, Math.max(0, hit - 2.5) * 8, by, 'fall');
}

/**
 * A pursuing police car has been wrecked by a collision. It counts for the player who
 * hit it, or for the nearest wanted player within 8 blocks if it crashed by itself.
 * At N stars, N wrecks shed one star.
 */
export function creditWreck(sim: Sim, car: Car, by: number): Player | null {
  let p: Player | null = by >= 0 && sim.players[by].wanted > 0 ? sim.players[by] : null;
  if (!p) {
    let bd = 8;
    for (const q of sim.players) {
      const c = sim.playerChar(q);
      if (!c || q.wanted <= 0) continue;
      const d = Math.hypot(c.x - car.x, c.y - car.y);
      if (d < bd) { bd = d; p = q; }
    }
  }
  if (!p) return null;
  p.wrecks++;
  sim.events.push({ t: 'wreck', x: car.x, y: car.y, z: car.z, player: p.idx });
  return p;
}

/** Shed a star once enough pursuers are wrecked; the star stays on probation for a while. */
export function shedStar(sim: Sim, p: Player) {
  if (p.wanted <= 0 || p.wrecks < p.wanted) return;
  p.wanted--; p.wrecks = 0;
  p.heat = p.wanted > 0 ? WANTED_AT[p.wanted - 1] + 13 : 0;
  p.probT = PROBATION; p.probHeat = p.heat;
  sim.events.push({ t: 'msg', text: p.wanted > 0 ? 'STAR LOST' : 'POLICE LOST', player: p.idx });
}

export function explodeCar(sim: Sim, car: Car) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (car.dead) return;
  car.dead = true; car.deadT = 0; car.fireT = -1;
  const by = sim.time - car.lastByT < 8 ? car.lastBy : -1;
  const drv = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  car.driver = -1;
  if (drv && !drv.dead) { drv.car = -1; drv.invulnT = 0; hurt(sim, drv, 999, by, 'carexp'); }
  // whoever was riding beside them is thrown clear: hurt and knocked down, but out of the worst of it
  const rider = car.rider >= 0 ? sim.charMap.get(car.rider) : undefined;
  car.rider = -1;
  if (rider && !rider.dead) {
    rider.car = -1; rider.door = 0;
    placeBeside(sim, rider, car); rider.px = rider.x; rider.py = rider.y; rider.pz = rider.z;
    const d = Math.hypot(rider.x - car.x, rider.y - car.y) || 1;
    rider.vx = (rider.x - car.x) / d * 5; rider.vy = (rider.y - car.y) / d * 5; rider.stunT = 1.1;
    hurt(sim, rider, 45, by, 'carexp');
    if (!rider.dead) rider.invulnT = Math.max(rider.invulnT, 0.2);
  }
  if (by >= 0) addPoints(sim, sim.players[by], car.cop ? 600 : 300);
  const credit = car.cop && car.rammed ? creditWreck(sim, car, by) : null;
  car.npc = false; car.drive = null; car.cop = null;
  // the blast of a fairly wrecked pursuer is not a fresh crime for the player who wrecked it
  const h0 = credit ? credit.heat : 0;
  if (car.type === CAR_TANKER) {
    // a tanker goes up with twice the blast and leaves the road burning along its length
    explode(sim, car.x, car.y, car.z + 0.3, 4.4, 180, by, 'carexp', car.id);
    const c0 = Math.cos(car.h), s0 = Math.sin(car.h);
    for (let k = -3; k <= 3; k++) { const fx2 = car.x + c0 * k * 1.1 + sim.rng.range(-0.5, 0.5), fy2 = car.y + s0 * k * 1.1 + sim.rng.range(-0.5, 0.5); const g = sim.world.surface(fx2, fy2, car.z + 0.5); if (Math.abs(g - car.z) < 0.6 && sim.world.hitMat !== Mat.Water) ignite(sim, fx2, fy2, g, by); }
  } else explode(sim, car.x, car.y, car.z + 0.3, 2.6, 125, by, 'carexp', car.id);
  if (car.type === CAR_ARMOURED) {
    // what it was carrying is thrown out on to the road
    const loot = [PT.Armor, PT.Double, Wp.Rocket, Wp.SMG];
    for (let k = 0; k < loot.length; k++) {
      const a = (k / loot.length) * Math.PI * 2 + 0.6, x = car.x + Math.cos(a) * 1.6, y = car.y + Math.sin(a) * 1.6, g = sim.world.surface(x, y, car.z + 0.5);
      if (Math.abs(g - car.z) > 0.6 || sim.world.hitMat === Mat.Water) continue;
      sim.pickups.push({ id: sim.nextId++, x, y, z: g, type: loot[k], active: true, at: sim.time + 45, temp: true, amount: loot[k] === Wp.Rocket ? 5 : loot[k] === Wp.SMG ? 90 : 0 });
    }
    if (by >= 0) addPoints(sim, sim.players[by], 4000);
  }
  // the wreck itself is kicked off the ground and sent turning by its own blast
  if (car.grounded && car.sinkT <= 0 && CARS[car.type].mass < 3) {
    car.grounded = false; car.airT = 0; car.vz = sim.rng.range(2.6, 4.2);
    car.w = sim.rng.range(-3, 3); car.rollV = sim.rng.range(-2.5, 2.5); car.pitchV = sim.rng.range(-1.5, 1.5);
  }
  car.sleeping = false;
  if (credit && sim.playerChar(credit)) { credit.heat = h0; shedStar(sim, credit); }
}

export function explode(sim: Sim, x: number, y: number, z: number, r: number, dmg: number, by: number, cause: string, srcCar = -1) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  sim.events.push({ t: 'boom', x, y, z, r });
  scarePeds(sim, x, y, 12);
  for (let gy = Math.floor(y - r); gy <= Math.floor(y + r); gy++)
    for (let gx = Math.floor(x - r); gx <= Math.floor(x + r); gx++) {
      if (Math.hypot(gx + 0.5 - x, gy + 0.5 - y) > r) continue;
      for (let gl = Math.floor(z - 1); gl <= Math.floor(z + 1); gl++) breakGlass(sim, gx, gy, gl);
    }
  nearProps(sim, x, y, r + 1, p => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (p.st !== 0 || d > r || Math.abs(p.z - z) > 1.7) return;
    const def = PROPS[p.type];
    if (def.cls === PC_VOLATILE) { if (p.fuse <= 0) { p.fuse = sim.rng.range(0.1, 0.35); p.by = by; } }
    else if (def.cls === PC_BREAK || p.type === PropT.Crate) breakProp(sim, p, by);
    else if (def.cls === PC_PUSH) {
      // loose things are thrown: away from the blast and up, the lighter the further
      const a = Math.atan2(p.y - y, p.x - x), k = 1 - d / r, f = k * 6 / Math.max(0.3, def.mass * 3);
      p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f;
      if (k > 0.25) p.vz = Math.max(p.vz, Math.min(7, (k * 8) / Math.max(0.5, Math.sqrt(def.mass * 4))));
      p.by = by;
    }
  });
  for (const c of sim.chars) {
    // (the dead are thrown too, for a while after they fall)
    if (c.car >= 0 || (c.dead && c.deadT > 20)) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d > r || Math.abs(c.z - z) > 1.7) continue;
    if (d > 1 && sim.world.raycast(x, y, c.x, c.y, Math.max(z, c.z + 0.5)) < 1) continue;
    const f = Math.max(0.25, 1 - d / r);
    const a = Math.atan2(c.y - y, c.x - x);
    c.vx += Math.cos(a) * 5 * f; c.vy += Math.sin(a) * 5 * f;
    // close enough and they leave the ground: thrown, to land where the blast sends them
    if (f > 0.35 && c.climb === 0 && c.invulnT <= 0) { c.vz = Math.max(c.vz, 2 + 4.5 * f); if (c.grounded) { c.grounded = false; c.fallFrom = c.z; } }
    if (c.dead) continue;
    c.stunT = Math.max(c.stunT, 0.5);
    hurt(sim, c, dmg * f, by, cause);
  }
  for (const car of sim.cars) {
    // (wrecks are thrown about as well; they just take no more damage)
    if (car.id === srcCar || car.sinkT > 0) continue;
    const d = Math.hypot(car.x - x, car.y - y);
    const rr = r + 0.7;
    if (d > rr || Math.abs(car.z - z) > 1.7) continue;
    const f = 1 - d / rr;
    const a = Math.atan2(car.y - y, car.x - x);
    const m = CARS[car.type].mass;
    car.vx += (Math.cos(a) * 6 * f) / m; car.vy += (Math.sin(a) * 6 * f) / m;
    car.sleeping = false;
    // a close blast throws anything lighter than a truck into the air, turning over away from it
    if (f > 0.3 && m < 3 && car.grounded) {
      const ch = Math.cos(car.h), sh = Math.sin(car.h);
      const side = Math.cos(a) * -sh + Math.sin(a) * ch, fwd = Math.cos(a) * ch + Math.sin(a) * sh;
      car.grounded = false; car.vz = Math.max(car.vz, (8 * f) / Math.sqrt(m));
      car.airT = 0;
      car.rollV = (side * 8 * f) / Math.sqrt(m); car.pitchV = (-fwd * 6 * f) / Math.sqrt(m);
    }
    if (car.dead) continue;
    const wasAlive = car.fireT < 0;
    damageCar(sim, car, dmg * 0.95 * f, by);
    if (wasAlive && car.fireT >= 0) car.fireT = sim.rng.range(0.25, 0.7);
  }
}

// ---------------------------------------------------------------- damage & death
export function hurt(sim: Sim, c: Char, dmg: number, by: number, cause: string) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  sim.onHurt?.(c, dmg, by, cause);
  if (c.dead || c.invulnT > 0) return;
  if (sim.cfg.safe && c.player >= 0 && !sim.players[c.player].bot) return;
  if (sim.sameTeam(by, c.player)) return; // nobody is hurt by their own side
  if (by >= 0 && by !== c.player) { c.lastBy = by; c.lastByT = sim.time; }
  if (by >= 0 && c.kind !== KIND_PLAYER) sim.players[by].heat += c.kind === KIND_COP ? dmg * 0.5 : dmg * 0.12;
  if (c.kind !== KIND_PLAYER && c.ai) pedHurt(sim, c, by);
  if (c.armor > 0 && cause !== 'fall' && cause !== 'water') { const a = Math.min(c.armor, dmg); c.armor -= a; dmg -= a; }
  c.hp -= dmg;
  if (c.hp <= 0) kill(sim, c, by, cause);
}

/** Somebody from the city who was down is brought round by a medic: on their feet again, shaken, with a little health. */
export function revive(sim: Sim, c: Char) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (!c.dead || c.kind !== KIND_PED) return;
  c.dead = false; c.deadT = 0; c.hp = 20; c.stunT = 1.1; c.burnT = 0; c.vx = 0; c.vy = 0; c.px = c.x; c.py = c.y; c.pz = c.z;
  if (c.ai) { c.ai.claim = null; c.ai.mode = c.ai.post ? 'post' : 'walk'; c.ai.tx = Math.floor(c.x) + 0.5; c.ai.ty = Math.floor(c.y) + 0.5; c.ai.cross = 0; c.ai.follow = null; c.ai.target = -1; }
  sim.events.push({ t: 'revive', x: c.x, y: c.y, z: c.z });
}

/** The water cannon on a fire engine lets go one puff of its jet along the way it is pointing. */
export function spray(sim: Sim, car: Car, by: number, owner: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const def = CARS[car.type], fx = Math.cos(car.h), fy = Math.sin(car.h), tx = Math.cos(car.turret), ty = Math.sin(car.turret);
  const ox = car.x + fx * def.len * 0.1 + tx * 0.6, oy = car.y + fy * def.len * 0.1 + ty * 0.6;
  const p = addProj(sim, PK_WATER, ox, oy, car.z + 0.7, car.turret + (sim.rng.next() - 0.5) * 0.09, 13, 0.55, 0, by, owner, car.id);
  p.hit = [];
}

export function kill(sim: Sim, c: Char, by: number, cause: string) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (c.dead) return;
  c.dead = true; c.deadT = 0; c.hp = 0; c.burnT = 0;
  if (c.car >= 0) { const car = sim.carMap.get(c.car); if (car && car.driver === c.id) car.driver = -1; if (car && car.rider === c.id) car.rider = -1; c.car = -1; }
  sim.events.push({ t: 'blood', x: c.x, y: c.y, z: c.z });
  if ((by === -1 || by === c.player) && c.lastBy >= 0 && c.lastBy !== c.player && sim.time - c.lastByT < 4) by = c.lastBy;
  scarePeds(sim, c.x, c.y, 6, by >= 0 && by !== c.player ? by : -1);
  if (c.kind === KIND_PLAYER && c.player >= 0) onPlayerKilled(sim, sim.players[c.player], c, by, cause);
  else if (by >= 0) {
    const kp = sim.players[by];
    if (c.kind === KIND_COP) { kp.heat += 70; addPoints(sim, kp, 500); }
    else { kp.heat += 14; addPoints(sim, kp, cause === 'roadkill' ? 150 : 100); }
  }
}

export function addPoints(sim: Sim, p: Player, base: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (sim.cfg.mode !== 'points' || sim.over) return;
  const before = 1 + Math.min(4, Math.floor(p.streak / 4));
  p.streak++;
  p.streakT = 5;
  const mult = 1 + Math.min(4, Math.floor(p.streak / 4));
  p.points += base * mult;
  if (mult > before) sim.events.push({ t: 'msg', text: `x${mult} MULTIPLIER`, player: p.idx });
}

export function onPlayerKilled(sim: Sim, vp: Player, c: Char, by: number, cause: string) {
  const kp = by >= 0 && by !== vp.idx ? sim.players[by] : null;
  sim.events.push({ t: 'kill', killer: kp ? kp.idx : by === -2 ? -2 : -1, victim: vp.idx, cause });
  vp.dx = c.x; vp.dy = c.y; vp.dcause = cause; vp.diedT = sim.time; vp.killedBy = kp ? kp.idx : -1;
  sim.deathLog.push(c.x, c.y, sim.time); if (sim.deathLog.length > 48) sim.deathLog.splice(0, 3);
  vp.deaths++;
  vp.respawnT = 3;
  vp.heat = 0; vp.wanted = 0; vp.wrecks = 0; vp.probT = 0;
  vp.streak = 0; vp.run = 0;
  if (sim.cfg.mode === 'surv' && sim.roundGap <= 0) vp.out = true; // one life a round
  if (c.wp !== Wp.Pistol && c.ammo[c.wp] >= 1 && cause !== 'water') {
    sim.pickups.push({ id: sim.nextId++, x: c.x, y: c.y, z: c.z, type: c.wp, active: true, at: sim.time + 20, temp: true, amount: Math.ceil(c.ammo[c.wp]) });
  }
  if (sim.over) return;
  if (kp) {
    kp.kills++;
    kp.heat += 12;
    kp.run++; if (kp.run > kp.bestRun) kp.bestRun = kp.run;
    if (cause === 'roadkill') kp.roadkills++;
    else if (cause === 'carexp' || cause === 'rocket' || cause === 'grenade' || cause === 'mine') kp.blasts++;
    kp.roundKills++;
    if (sim.cfg.mode !== 'points' && sim.cfg.mode !== 'tag') {
      kp.frags++;
      kp.streak = kp.streakT > 0 ? kp.streak + 1 : 1;
      kp.streakT = 4;
      if (kp.streak === 2) sim.events.push({ t: 'msg', text: 'DOUBLE KILL', player: kp.idx });
      else if (kp.streak === 3) sim.events.push({ t: 'msg', text: 'TRIPLE KILL', player: kp.idx });
      else if (kp.streak >= 4) sim.events.push({ t: 'msg', text: 'RAMPAGE', player: kp.idx });
    } else if (sim.cfg.mode === 'points') {
      addPoints(sim, kp, cause === 'roadkill' ? 1000 : cause === 'carexp' || cause === 'mine' ? 3000 : 2000);
    }
  } else if (sim.cfg.mode !== 'points' && sim.cfg.mode !== 'tag') vp.frags = Math.max(0, vp.frags - 1);
  if (sim.cfg.mode === 'tag' && vp.idx === sim.it) {
    if (kp) setIt(sim, kp.idx);
    else {
      const others = sim.players.filter(q => q !== vp);
      if (others.length) setIt(sim, sim.rng.pick(others).idx);
    }
  }
}

/**
 * Arrested by police. The officer drags the player out of whatever they are driving and
 * puts them face down on the ground, then stands over them at pistol point for ARREST_T
 * seconds. After that they are taken away, which counts as a death with no killer.
 * Nothing vanishes: the car stays where it stopped, door open.
 */
export function bust(sim: Sim, p: Player, copId = -1) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const c = sim.playerChar(p);
  if (!c || c.arrestT > 0) return;
  const cop = sim.charMap.get(copId);
  const car = sim.charCar(c);
  if (car) {
    // out through the door on the officer's side
    const side = cop && (cop.x - car.x) * -Math.sin(car.h) + (cop.y - car.y) * Math.cos(car.h) < 0 ? -1 : 1;
    throwOut(sim, car, cop ?? c, CARS[car.type].bike || CARS[car.type].heli ? 0 : side);
    if (c.car >= 0) { c.car = -1; if (car.driver === c.id) car.driver = -1; if (car.rider === c.id) car.rider = -1; } // (riding beside the driver, not at the wheel)
    car.holdT = 1; car.vx *= 0.3; car.vy *= 0.3;
    if (!CARS[car.type].bike && !CARS[car.type].heli) { car.doorSide = side; car.doorT = ARREST_T; }
  }
  c.arrestT = ARREST_T; c.arrestBy = cop ? cop.id : -1;
  c.stunT = ARREST_T + 0.3; c.vx = 0; c.vy = 0; c.door = 0; c.lockId = -1; c.candId = -1; c.rollT = 0; c.burnT = 0;
  sim.events.push({ t: 'msg', text: 'BUSTED', player: p.idx });
}

/** The end of an arrest: the player is taken away. */
export function takeAway(sim: Sim, c: Char) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const p = sim.players[c.player];
  c.arrestT = 0;
  c.dead = true; c.deadT = 99;
  onPlayerKilled(sim, p, c, -2, 'busted');
  p.respawnT = 1.4; // they have already sat out the arrest
}
