// Ambulances and fire engines: sent to people who are down and to fires near the players.
import type { Sim } from '../sim';
import { DIRH } from '../world';
import { LaneSeg } from '../lanes';
import { angDiff, clamp } from '../rng';
import { DT, Car, Char } from '../defs';
import { CAR_AMBULANCE, CAR_FIRE } from '../data/vehicles';
import { CARS } from '../data/vehicles';
import { ROLE } from '../data/people';
import { chaseStep, driveStep, newDrive, resetDrive, setRoute } from './drive';
import { calm, findBody, helpAI } from './people';
import { newPed } from './spawn';
import { clearWalk, newWalk, walkTo } from './walk';

// ---------------------------------------------------------------- ambulances and fire engines
/**
 * Put an ambulance or a fire engine on the road to (tx, ty). It starts by the nearest
 * hospital or fire station when that is near enough to arrive in time and nobody is looking
 * at it; otherwise it is a unit that was already out, a few streets away.
 */
export function spawnService(sim: Sim, kind: 'amb' | 'fire', tx: number, ty: number): boolean {
  const g = sim.map.lanes, G = sim.world.ground;
  const homes = sim.places(kind === 'amb' ? 'hospital' : 'fire');
  if (!g.segs.length || !homes.length) return false;
  const hc = sim.humanChar();
  const free = (x: number, y: number, z: number) => {
    if (hc && Math.hypot(hc.x - x, hc.y - y) < sim.cfg.viewRange - 2) return false;
    for (const o of sim.cars) if (!o.dead && Math.abs(o.x - x) < 3 && Math.abs(o.y - y) < 3 && Math.abs(o.z - z) < 1.5) return false;
    return true;
  };
  // Of the places it could start, the one with the shortest drive: a lane that points away
  // down a causeway is a long way round however near it looks.
  const route = g.routeDist(g.nearestJunc(tx, ty));
  let at = null as { seg: LaneSeg; x: number; y: number; z: number } | null, best = 95;
  const offer = (p: { seg: LaneSeg; x: number; y: number; z: number }, bonus: number) => {
    const cost = (p.seg.tj >= 0 ? route[p.seg.tj] : 1e9) + p.seg.clen - bonus;
    if (cost < best && free(p.x, p.y, p.z)) { best = cost; at = p; }
  };
  let home: typeof homes[0] | null = null, hd = 60;
  for (const zn of homes) { const d = Math.hypot((zn.params!.rx as number) - tx, (zn.params!.ry as number) - ty); if (d < hd) { hd = d; home = zn; } }
  if (home && hd > 14) for (const p of g.nearby(home.params!.rx as number, home.params!.ry as number, G, 7).slice(0, 6)) offer({ seg: p.seg, x: p.x, y: p.y, z: G }, 25);
  for (let tries = 0; tries < 24; tries++) {
    const p = g.randomPoint(sim.rng), d = Math.hypot(tx - p.x, ty - p.y);
    if (d > 15 && d < 34) offer(p, 0);
  }
  if (!at) return false;
  at = at as { seg: LaneSeg; x: number; y: number; z: number };
  const car = sim.addCar(kind === 'amb' ? CAR_AMBULANCE : CAR_FIRE, at.x, at.y, sim.world.surface(at.x, at.y, at.z + 0.6), g.headingAt(at.seg, g.along(at.seg, at.x, at.y)));
  car.npc = true; car.drive = newDrive(at.seg.id); car.siren = true;
  car.svc = { kind, state: 'drive', tx, ty, crew: kind === 'amb' ? 2 : 0, out: [], t: 0, idle: 0 };
  return true;
}

/** Something a fire engine would turn its hose on, near a spot: a car on fire, a wreck still smoking, flames on the ground. */
export function findFire(sim: Sim, x: number, y: number, r: number): { x: number; y: number; z: number } | null {
  let best: { x: number; y: number; z: number } | null = null, bd = r;
  for (const car of sim.cars) {
    if (!(car.fireT >= 0 && !car.dead) && !(car.dead && car.deadT < 7)) continue;
    const d = Math.hypot(car.x - x, car.y - y);
    if (d < bd && !car.svc) { bd = d; best = car; }
  }
  for (const f of sim.fires) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd && f.life > 0.5) { bd = d; best = f; } }
  return best;
}

/** Send help to what has happened near the players: an ambulance to somebody down, a fire engine to a fire. */
export function dispatch(sim: Sim) {
  let amb = 0, fire = 0;
  for (const car of sim.cars) if (!car.dead && car.svc) { if (car.svc.kind === 'amb') amb++; else fire++; }
  if (sim.time < sim.svcT) return;
  for (const p of sim.players) {
    const c = sim.playerChar(p);
    if (!c) continue;
    if (amb < 1) {
      const o = findBody(sim, c.x, c.y, 26);
      if (o && o.deadT < 6 && spawnService(sim, 'amb', o.x, o.y)) { sim.svcT = sim.time + 10; return; }
    }
    if (fire < 1) {
      const f = findFire(sim, c.x, c.y, 26);
      if (f && Math.abs(f.z - sim.world.ground) < 1.5 && spawnService(sim, 'fire', f.x, f.y)) { sim.svcT = sim.time + 10; return; }
    }
  }
}

export function svcCarAI(sim: Sim, car: Car) {
  const s = car.svc!, d = car.drive!, def = CARS[car.type];
  const sp = Math.hypot(car.vx, car.vy);
  const brake = () => { const vf = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h); car.thr = vf > 0.5 ? -1 : 0; car.hb = vf <= 0.5; car.steer = 0; };
  const leave = () => { car.svc = null; car.siren = false; resetDrive(d); d.route = null; };
  s.t += DT;
  if (s.state === 'drive') {
    const dist = Math.hypot(s.tx - car.x, s.ty - car.y);
    s.idle = sp < 0.5 ? s.idle + DT : 0;
    if (dist < (s.kind === 'fire' ? 7 : 4.5) || s.t > 40 || (dist < 13 && s.idle > 2.5)) { s.state = 'stop'; return; }
    if (sim.tick % 45 === car.id % 45 || !d.route) setRoute(sim, d, s.tx, s.ty);
    if (dist < 10 && Math.abs(sim.world.ground - car.z) < 0.6 && clearWalk(sim, car.x, car.y, car.z, s.tx, s.ty)) chaseStep(sim, car, d, s.tx, s.ty, def.max * 0.6);
    else driveStep(sim, car, d, def.max * 0.92, false);
  } else if (s.state === 'stop') {
    brake();
    if (sp < 1) {
      s.state = 'work'; s.t = 0; s.idle = 0;
      for (let i = 0; i < s.crew; i++) {
        const c = newPed(sim, car.x, car.y, ROLE.paramedic);
        c.z = car.z; sim.placeBeside(c, car);
        c.ai.para = car.id; c.ai.staff = true; c.ai.pt = -1; c.ai.ws = newWalk(); c.ai.idle = 0;
        s.out.push(c.id);
      }
      s.crew = 0;
    }
  } else {
    brake();
    if (s.kind === 'amb') {
      s.out = s.out.filter((id: number) => { const o = sim.charMap.get(id); return o && !o.dead; });
      if (!s.out.length || s.t > 50) leave();
      return;
    }
    // the fire engine: swing the cannon on to the nearest fire in reach and hose it down
    const f = findFire(sim, car.x, car.y, 11);
    if (!f) { s.idle += DT; if (s.idle > 1.5 || s.t > 16) leave(); return; }
    s.idle = 0;
    const want = Math.atan2(f.y - car.y, f.x - car.x), df = angDiff(want, car.turret);
    car.turret += clamp(df, -3.2 * DT, 3.2 * DT);
    if (Math.abs(df) < 0.2 && sim.tick % 3 === 0) sim.spray(car, -1, -1);
    if (s.t > 16) leave();
  }
}

/** One of an ambulance's crew: to whoever is down near the ambulance, bring them round, then back aboard. */
export function paramedicAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  const car = sim.carMap.get(a.para);
  const s = car && !car.dead && car.npc ? car.svc : null;
  // the ambulance is gone (wrecked, or driven off by somebody): they are on their own
  if (!s) { a.para = null; a.staff = false; a.pt = -1; a.kneel = false; calm(c); return; }
  if (a.pt >= 0 && helpAI(sim, c)) return;
  c.speed = 2.5;
  if ((sim.tick + c.id) % 15 === 0 && s.t < 40) {
    const o = findBody(sim, car!.x, car!.y, 15);
    if (o) { o.ai.claim = c.id; a.pt = o.id; a.t = 0; a.idle = 0; return; }
  }
  a.idle += DT;
  inp.mx = 0; inp.my = 0;
  if (a.idle < 1.2 && s.t < 40) return;
  if (sim.distToCar(car!, c.x, c.y) < 0.7) { s.crew++; s.out = s.out.filter((id: number) => id !== c.id); a.gone = true; sim.removeChar(c); return; }
  walkTo(sim, c, a.ws, car!.x, car!.y, car!.z);
}
