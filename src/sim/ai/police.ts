// Police: patrol cars recruited or sent to a wanted player, officers on foot, arrests, and officers on the beat.
import type { Sim } from '../sim';
import { DIRH } from '../world';
import { DT, Car, Char, KIND_COP } from '../defs';
import { CAR_POLICEBIKE } from '../data/vehicles';
import { CARS, CAR_COP, CAR_SWAT, CAR_TANK } from '../data/vehicles';
import { Wp } from '../data/weapons';
import { chaseStep, driveStep, newDrive, resetDrive, setRoute } from './drive';
import { beatAI } from './people';
import { clearWalk, newWalk, walkTo } from './walk';

// ---------------------------------------------------------------- police
export function spawnCopCar(sim: Sim, target: Char, swat: boolean): boolean {
  const g = sim.map.lanes;
  if (!g.segs.length) return false;
  for (let tries = 0; tries < 30; tries++) {
    const p = g.randomPoint(sim.rng);
    const { x, y } = p;
    const d = Math.hypot(target.x - x, target.y - y);
    if (d < 16 || d > 30) continue;
    if (sim.inHumanView(x, y, sim.cfg.viewRange - 2)) continue;
    let ok = true;
    for (const o of sim.cars) if (!o.dead && Math.abs(o.x - x) < 3 && Math.abs(o.y - y) < 3 && Math.abs(o.z - p.z) < 1.5) { ok = false; break; }
    if (!ok) continue;
    // at one and two stars, one response in three is an officer on a motorbike
    const tp = sim.players[target.player];
    const bike = !swat && tp && tp.wanted <= 2 && sim.rng.chance(0.33);
    const car = sim.addCar(swat ? CAR_SWAT : bike ? CAR_POLICEBIKE : CAR_COP, x, y, sim.world.surface(x, y, p.z + 0.6), p.h);
    car.npc = true; car.drive = newDrive(p.seg.id); car.siren = true;
    car.cop = { target: target.player, state: 'drive', crew: swat ? 4 : bike ? 1 : 2, out: [], t: 0 };
    return true;
  }
  return false;
}

export function copManager(sim: Sim) {
  let total = 0;
  for (const car of sim.cars) if (!car.dead && car.cop) total++;
  for (const p of sim.players) {
    const c = sim.playerChar(p);
    if (!c || p.wanted <= 0) continue;
    let units = 0, swat = 0;
    for (const car of sim.cars) if (!car.dead && car.cop && car.cop.target === p.idx) { units++; if (car.type === CAR_SWAT) swat++; }
    if (units >= p.wanted) continue;
    // recruit a patrol car that is already nearby
    let rec: Car | null = null;
    for (const car of sim.cars) {
      if (car.dead || car.type !== CAR_COP || !car.npc || car.cop || !car.drive) continue;
      if (Math.hypot(car.x - c.x, car.y - c.y) < 28) { rec = car; break; }
    }
    if (rec) { rec.cop = { target: p.idx, state: 'drive', crew: 2, out: [], t: 0 }; rec.siren = true; total++; }
    else if (total < 6) { if (spawnCopCar(sim, c, p.wanted >= 3 && swat === 0)) total++; }
  }
}

export function copDeploy(sim: Sim, car: Car) {
  const cs = car.cop;
  if (!cs) return;
  const def = CARS[car.type];
  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  const side = def.wid / 2 + 0.4;
  const spots = [[fy * side, -fx * side], [-fy * side, fx * side], [fy * side - fx * 0.7, -fx * side - fy * 0.7], [-fy * side - fx * 0.7, fx * side - fy * 0.7]];
  for (let i = 0; i < cs.crew; i++) {
    // the first of the four door spots that can be stood on and has nobody in it, starting from this officer's own
    let s = spots[i % 4];
    for (let k = 0; k < 4; k++) { const q = spots[(i + k) % 4]; if (sim.canStand(car.x + q[0], car.y + q[1], car.z) && sim.spotClear(car.x + q[0], car.y + q[1], car.z)) { s = q; break; } }
    let x = car.x + s[0], y = car.y + s[1];
    const tight = !sim.canStand(x, y, car.z) || !sim.spotClear(x, y, car.z);
    if (tight) { x = car.x; y = car.y; }
    const c = sim.addChar(KIND_COP, x, y, car.z);
    // no room at any door: anywhere free round the car, or on its roof as a last resort
    if (tight) sim.placeBeside(c, car);
    c.swat = car.type === CAR_SWAT;
    c.color = c.swat ? 0x1c2833 : 0x1f4fd8;
    c.speed = c.swat ? 3.1 : 2.95; // a little slower than a running player
    c.grounded = false; c.fallFrom = car.z;
    if (c.swat) { c.armor = 100; c.wp = Wp.SMG; }
    c.ai = { car: car.id, target: cs.target, walk: newWalk(), err: 0, ret: false, bustT: 0 };
    cs.out.push(c.id);
  }
  cs.crew = 0; cs.state = 'wait'; cs.t = 0;
}

export function copCarAI(sim: Sim, car: Car) {
  const cs = car.cop!, d = car.drive!;
  const def = CARS[car.type];
  const tp = cs.target >= 0 ? sim.players[cs.target] : null;
  const tc = tp && tp.wanted > 0 ? sim.playerChar(tp) : null;
  const sp = Math.hypot(car.vx, car.vy);
  if (cs.state === 'drive') {
    if (!tc) { car.cop = null; car.siren = false; d.route = null; return; }
    const dist = Math.hypot(tc.x - car.x, tc.y - car.y);
    // the arrest is made: police cars stop where they are instead of driving over the prisoner
    if (tc.arrestT > 0) {
      const vf = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h);
      car.thr = vf > 0.5 ? -1 : 0; car.hb = vf <= 0.5; car.steer = 0;
      return;
    }
    const tcar = sim.charCar(tc);
    // Ramming a tank only wrecks the police car. Pull up short and send the crew in on foot
    // to drag the driver out. (Under a helicopter, likewise: stop and let them shoot.)
    if (tcar && ((tcar.type === CAR_TANK && dist < 7) || (sim.aloof(tc) && dist < 9)) && cs.crew > 0) { cs.state = 'stop'; return; }
    const tsp = tcar ? Math.hypot(tcar.vx, tcar.vy) : 0;
    if (sim.tick % 45 === car.id % 45 || !d.route) setRoute(sim, d, tc.x, tc.y);
    if (dist < 4.5 && tsp < 3 && Math.abs(tc.z - car.z) < 1.5) { cs.state = 'stop'; return; }
    if (dist < 10 && Math.abs(tc.z - car.z) < 0.6 && clearWalk(sim, car.x, car.y, car.z, tc.x, tc.y))
      chaseStep(sim, car, d, tc.x + tc.vx * 0.3, tc.y + tc.vy * 0.3, def.max);
    else driveStep(sim, car, d, def.max * 0.95, false);
    if (dist < 5 && Math.abs(tc.z - car.z) > 1.4 && sp < 2) cs.state = 'stop';
  } else if (cs.state === 'stop') {
    const vf = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h);
    car.thr = vf > 0.5 ? -1 : 0; car.hb = vf <= 0.5; car.steer = 0;
    if (sp < 1) copDeploy(sim, car);
  } else {
    car.thr = 0; car.hb = true; car.steer = 0;
    cs.t += DT;
    cs.out = cs.out.filter(id => { const o = sim.charMap.get(id); return o && !o.dead; });
    const far = tc ? Math.hypot(tc.x - car.x, tc.y - car.y) > 18 : true;
    for (const id of cs.out) { const o = sim.charMap.get(id)!; o.ai.ret = far; }
    if (!cs.out.length) {
      if (cs.crew > 0) {
        if (tc) { cs.state = 'drive'; resetDrive(d); }
        else { car.cop = null; car.siren = false; d.route = null; }
      } else if (cs.t > 6) { car.npc = false; car.cop = null; car.drive = null; car.siren = false; }
    }
  }
}

export function copAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  inp.mx = 0; inp.my = 0; inp.fire = false; inp.face = null; inp.tz = null;
  if (c.burnT > 0) { inp.mx = Math.cos(sim.time * 3 + c.id); inp.my = Math.sin(sim.time * 3 + c.id); return; }
  const car = sim.carMap.get(a.car);
  const cs = car && !car.dead ? car.cop : null;
  const tp = a.target >= 0 ? sim.players[a.target] : null;
  const tc = tp && tp.wanted > 0 ? sim.playerChar(tp) : null;
  if (a.beat) {
    // on the beat until somebody near is wanted; then after them like any other officer, as far as a couple of streets
    if (!tc && a.alertT > 0 && tp) { a.alertT -= DT; inp.face = Math.atan2(a.ay - c.y, a.ax - c.x); return; }
    if (!tc || Math.hypot(tc.x - c.x, tc.y - c.y) > 26) {
      a.target = -1;
      // anybody wanted who comes close is theirs to chase too
      if ((sim.tick + c.id) % 30 === 0) for (const p of sim.players) { const o = p.wanted > 0 ? sim.playerChar(p) : null; if (o && Math.hypot(o.x - c.x, o.y - c.y) < 11 && sim.sees(c.x, c.y, c.z, o.x, o.y, o.z)) { a.target = p.idx; break; } }
      beatAI(sim, c);
      return;
    }
    c.speed = 2.95;
  }
  if (a.ret || !tc) {
    if (car && cs && cs.state === 'wait') {
      if (sim.distToCar(car, c.x, c.y) < 0.7) { cs.crew++; cs.out = cs.out.filter(id => id !== c.id); a.gone = true; sim.removeChar(c); return; }
      walkTo(sim, c, a.walk, car.x, car.y, car.z);
    } else if (sim.nearestAnchorDist(c.x, c.y) > 22 || (a.idle = (a.idle ?? 0) + DT) > 20) { a.gone = true; sim.removeChar(c); }
    return;
  }
  const d = Math.hypot(tc.x - c.x, tc.y - c.y);
  // The arrest is made: stand over them with the pistol on them. The officer who made it
  // stays a pace off; the rest close in to a few paces and cover. Nobody fires.
  if (tc.arrestT > 0) {
    const mine = tc.arrestBy === c.id, keep = mine ? 0.75 : 2.2;
    inp.face = Math.atan2(tc.y - c.y, tc.x - c.x);
    if (d > keep + 0.25 && Math.abs(tc.z - c.z) < 0.8) walkTo(sim, c, a.walk, tc.x, tc.y, tc.z);
    else if (d < keep - 0.2) { inp.mx = -Math.cos(inp.face) * 0.6; inp.my = -Math.sin(inp.face) * 0.6; }
    return;
  }
  const tcar = sim.charCar(tc);
  // a helicopter in the air cannot be arrested: it is shot at, from wherever there is a clear line up to it
  if (tcar && sim.aloof(tc)) {
    if (d < 12 && sim.los3(c.x, c.y, c.z + 0.6, tc.x, tc.y, tc.z + 0.4)) {
      if (sim.tick % 20 === c.id % 20) a.err = sim.rng.range(-0.12, 0.12);
      inp.face = Math.atan2(tc.y - c.y, tc.x - c.x) + a.err;
      inp.tz = tc.z + 0.4; inp.td = d;
      const cyc = (sim.tick + c.id * 7) % (c.swat ? 50 : 55);
      inp.fire = c.swat ? cyc < 16 : cyc < 4;
    } else walkTo(sim, c, a.walk, tc.x, tc.y, c.z);
    return;
  }
  if (tcar) {
    // (a tank is no use shooting at: the whole point is to get to the hatch, so they will grab it at a faster crawl than a car)
    if ((sim.cfg.arrests ?? sim.cfg.mode === 'points') && Math.hypot(tcar.vx, tcar.vy) < (tcar.type === CAR_TANK ? 3.2 : 2) && sim.distToCar(tcar, c.x, c.y) < 0.6 && Math.abs(tcar.z - c.z) < 0.7) {
      a.bustT += DT;
      if (a.bustT > 0.7) { a.bustT = 0; sim.bust(tp!, c.id); return; }
    } else a.bustT = Math.max(0, a.bustT - DT);
    walkTo(sim, c, a.walk, tcar.x, tcar.y, tcar.z);
    return;
  }
  // (in a match with no arrests, nobody is grabbed: an officer shoots whoever is wanted at all)
  const arrests = sim.cfg.arrests ?? sim.cfg.mode === 'points';
  if (arrests && d < 0.7 && Math.abs(tc.z - c.z) < 0.6) {
    a.bustT += DT;
    if (a.bustT > 0.75) { a.bustT = 0; sim.bust(tp!, c.id); return; }
  } else a.bustT = Math.max(0, a.bustT - DT);
  const shoot = tp!.wanted >= (arrests ? 2 : 1) && d < 8 && sim.sees(c.x, c.y, c.z, tc.x, tc.y, tc.z);
  if (shoot && Math.abs(tc.z - c.z) > 0.3) { inp.tz = tc.z + 0.45; inp.td = d; }
  if (shoot) {
    if (sim.tick % 20 === c.id % 20) a.err = sim.rng.range(-0.16, 0.16);
    inp.face = Math.atan2(tc.y - c.y, tc.x - c.x) + a.err;
    const cyc = (sim.tick + c.id * 7) % (c.swat ? 50 : 55);
    inp.fire = c.swat ? cyc < 16 : cyc < 2;
    if (d > 3.5) walkTo(sim, c, a.walk, tc.x, tc.y, tc.z);
  } else walkTo(sim, c, a.walk, tc.x, tc.y, tc.z);
}
