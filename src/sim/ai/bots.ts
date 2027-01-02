// Bot players: they use exactly the same inputs as a human player.
import type { Sim } from '../sim';
import { Mat, TOP_FLAT, MOVER_CAR } from '../world';
import { STEP, CLIMB, P3 } from '../nav';
import { angDiff, clamp } from '../rng';
import { DT, MOVE, Car, Char, Player, Pickup, Drive, KIND_COP } from '../defs';
import { CARS, CAR_TANK } from '../data/vehicles';
import { Wp, WDEF, WP_COUNT, PT } from '../data/weapons';
import { newDrive, driveStep, chaseStep, setRoute } from './drive';
import { walkTo, newWalk, clearWalk, WalkState } from './walk';
import { canRide } from '../doors';

interface Brain {
  /** Capture: the wander point is a spot in a zone to go to and stay at. */
  hold: boolean;
  /** Riding beside a team-mate: how long the car has stood still. */
  rideT: number;
  /** In the water: the bank being swum for, and ticks until it is looked for again. */
  swimX: number; swimY: number; swimT: number;
  think: number; goal: 'hunt' | 'pickup' | 'flee' | 'wander';
  tgt: number; pk: Pickup | null; carId: number; carT: number; exit: boolean;
  walk: WalkState; drive: Drive; aimErr: number; react: number; hadLos: boolean;
  strafe: number; strafeT: number; lx: number; ly: number; stuckT: number; dodgeT: number; dodgeA: number;
  wx: number; wy: number; wz: number; wT: number; bad: Map<number, number>; pkId: number; pkT: number; carStuck: number;
  lastHp: number;
  /** Got out of a car to go the rest of the way on foot: no other is looked for until this time. */
  footT: number;
  /** A roof to shoot from, while one is being made for or held; how long it is still worth it; and when the next may be looked for. */
  hi: P3 | null; hiT: number; hiCd: number; hiUp: boolean;
}

/**
 * The high ground of a map: a spot on each flat free-form roof (or terrace) well above the
 * street that can be got to on foot, by steps or by a running jump from the roof next door.
 * Worked out once for each match, the first time a bot wants it.
 */
const HIGH = new WeakMap<Sim, P3[]>();
function highGround(sim: Sim): P3[] {
  let out = HIGH.get(sim);
  if (out) return out;
  out = [];
  HIGH.set(sim, out);
  const w = sim.world, nav = sim.nav, s0 = sim.map.spawns[0];
  if (!w.solids.length || !s0) return out;
  const start = nav.nodeAt(s0.x, s0.y, s0.z);
  if (start < 0) return out;
  // (known from the map file, as a rule)
  const keep = nav.known ? null : nav.reach.slice();
  if (keep) { nav.jumps = true; nav.flood(start); }
  for (const s of w.solids) {
    if (s.top !== TOP_FLAT || s.roof || s.z1 < w.ground + 1.8) continue;
    // (a roof with room on it, not the top of a wall between two)
    let cx = 0, cy = 0, area = 0;
    for (let k = 0, j = s.px.length - 1; k < s.px.length; j = k++) area += s.px[j] * s.py[k] - s.px[k] * s.py[j];
    if (Math.abs(area) < 12) continue;
    for (let k = 0; k < s.px.length; k++) { cx += s.px[k]; cy += s.py[k]; }
    cx /= s.px.length; cy /= s.px.length;
    const node = nav.nodeAt(cx, cy, s.z1);
    if (node < 0 || !nav.reach[node]) continue;
    const q = nav.nodePos(node);
    if (Math.abs(q.z - s.z1) < 0.05) out.push(q);
  }
  if (keep) nav.reach.set(keep);
  return out;
}

const SKILL = [
  { err: 0.2, react: 0.6 },
  { err: 0.11, react: 0.35 },
  { err: 0.05, react: 0.18 },
];
const PK_VALUE = [0, 32, 30, 62, 46, 20, 26, 52];

function newBrain(): Brain {
  return { swimX: NaN, swimY: 0, swimT: 0, rideT: 0, hold: false,
    think: 0, goal: 'wander', tgt: -1, pk: null, carId: -1, carT: 0, exit: false, walk: newWalk(), drive: newDrive(),
    aimErr: 0, react: 0, hadLos: false, strafe: 1, strafeT: 0, lx: 0, ly: 0, stuckT: 0, dodgeT: 0, dodgeA: 0,
    wx: 0, wy: 0, wz: 2, wT: 0, bad: new Map(), pkId: -1, pkT: 0, carStuck: 0, lastHp: 100, footT: 0, hi: null, hiT: 0, hiCd: 0, hiUp: false,
  };
}

function hasGun(c: Char): boolean {
  for (let i = 1; i < WP_COUNT; i++) if (c.ammo[i] > 0) return true;
  return false;
}

function decide(sim: Sim, p: Player, c: Char, b: Brain) {
  b.think = 0.22 + sim.rng.next() * 0.1;
  // Nobody changes their mind on a ladder. Whatever sent them up it still stands until they
  // are off it: a bot that swapped between the weapon on the roof and the enemy in the street
  // each time it looked went up and down the ladder for good.
  if (c.climb !== 0 && c.car < 0) return;
  const tag = sim.cfg.mode === 'tag';
  const isIt = tag && sim.it === p.idx;
  const inCar = c.car >= 0;
  // nearest enemy
  let tgt = -1, bd = 1e9;
  for (const q of sim.players) {
    if (q === p || sim.sameTeam(p.idx, q.idx)) continue;
    const qc = sim.playerChar(q);
    if (!qc) continue;
    let d = Math.hypot(qc.x - c.x, qc.y - c.y);
    if (tag && !isIt) { if (q.idx !== sim.it) continue; }
    else if (qc.invulnT > 0) d += 14;
    if (d < bd) { bd = d; tgt = q.idx; }
  }
  b.tgt = tgt;
  const tc = tgt >= 0 ? sim.playerChar(sim.players[tgt]) : null;

  // pickups worth a detour
  const had = b.pk;
  b.pk = null;
  let want = false;
  if (!isIt) {
    const armed = hasGun(c);
    const fighting = tc && bd < 10 && armed;
    // Once something has been set off for, it is fetched (or given up as out of reach, below),
    // unless a fight comes close. What a thing is worth depends on how far up or down it is, so
    // a bot choosing afresh each time climbed to a roof for one thing, saw from there that it
    // was no longer worth the climb down to the next, turned back, and went round again.
    const car = sim.charCar(c);
    const careful = sim.cfg.mode === 'surv';
    /** What a pickup is worth to this bot as it stands now (nothing, if it has no use for it). */
    const worth = (pk: Pickup): number => {
      const t = pk.type;
      if (t >= PT.CarMG) return !car ? 0 : t === PT.CarMG ? (car.mg < 40 && !CARS[car.type].bike ? 26 : 0) : t === PT.CarMines ? (car.mines < 2 ? 14 : 0) : 6;
      if (inCar && bd < 14) return 0;
      if (t < WP_COUNT) return c.ammo[t] < WDEF[t].pickup * 0.5 ? PK_VALUE[t] * (armed ? 0.6 : 1) + (armed ? 0 : 26) : 0;
      // (with one life a round, health and armour are worth going out of the way for)
      if (t === PT.Health) return careful ? (c.hp < 95 ? (100 - c.hp) * 1.6 + 10 : 0) : c.hp < 70 ? (100 - c.hp) * 0.9 : 0;
      if (t === PT.Armor) return careful ? (c.armor < 90 ? 52 : 0) : c.armor < 50 ? 34 : 0;
      return 44;
    };
    // (still wanted, that is: a bot that had healed on the way stood on the medkit it could no longer take)
    // (car guns are no use to somebody on a two-wheeler: rules.ts)
    const carCan = !!had && !!car && !(had.type === PT.CarMG && CARS[car.type].bike);
    want = !!had && (had.type >= PT.CarMG ? carCan : worth(had) > 0);
    if (!fighting && had && had.active && (b.bad.get(had.id) ?? 0) <= sim.time && (had.type >= PT.CarMG ? carCan : inCar || worth(had) > 0)) b.pk = had;
    else if (!fighting) {
      // (in tag and in capture there is something better to do than collect: only what is well worth it)
      let best = tag ? 12 : sim.cfg.mode === 'cap' ? (armed ? 30 : 4) : 0;
      for (const pk of sim.pickups) {
        if (!pk.active) continue;
        const v = worth(pk);
        if (v <= 0) continue;
        if ((b.bad.get(pk.id) ?? 0) > sim.time) continue;
        const d = Math.hypot(pk.x - c.x, pk.y - c.y);
        const s = v - d * (armed ? 2.4 : 1.6) - Math.abs(pk.z - c.z) * 5;
        if (s > best) { best = s; b.pk = pk; }
      }
    }
  }
  // The power item. When it is up, or will be by the time they could get there, most bots that
  // are not in a fight go for it, however far: everybody has heard the call. (Which ones is
  // settled afresh for each coming, so that it is not always the same bots.)
  const pz = sim.prize;
  if (pz && !isIt && !(tc && bd < 10 && hasGun(c)) && (b.bad.get(pz.id) ?? 0) <= sim.time && ((p.idx * 7 + sim.prizeN * 13) % 10) < 7) {
    const d = Math.hypot(pz.x - c.x, pz.y - c.y);
    if (d < 120 && (pz.active || pz.at - sim.time < Math.max(6, d / (inCar ? 7 : 3.4) + 3))) b.pk = pz;
  }
  // (something being fetched that is now a few steps away on the same level is fetched, whoever has come near)
  if (!b.pk && had && want && had.active && !isIt && !inCar && Math.hypot(had.x - c.x, had.y - c.y) < 3.5 && Math.abs(had.z - c.z) < 0.8 && (b.bad.get(had.id) ?? 0) <= sim.time) b.pk = had;
  if (b.pk && b.pk.id === b.pkId) {
    b.pkT += 0.27;
    // (out of reach: left alone for a while the first time, and for good the second, so nobody spends a match going back to it)
    if (b.pkT > (b.pk.power ? 40 : 14)) { const again = b.bad.has(b.pk.id); b.bad.set(b.pk.id, sim.time + (again ? 1e6 : 40)); b.pk = null; b.pkT = 0; }
  } else { b.pkId = b.pk ? b.pk.id : -1; b.pkT = 0; }
  b.goal = isIt ? 'flee' : b.pk ? 'pickup' : tc ? 'hunt' : 'wander';
  // Capture: with no fight at hand, go and stand in a zone: the nearest the team does not
  // hold, or if it holds them all, the nearest that somebody is taking back; failing that,
  // the nearest. (Fights happen where the zones are, so hunting takes over when an enemy is close.)
  b.hold = false;
  if (sim.cfg.mode === 'cap' && sim.zones.length && b.goal !== 'pickup' && !(tc && bd < 9)) {
    let best = sim.zones[0], bs = 1e9;
    for (const z of sim.zones) {
      const mine = z.owner === p.team, losing = mine && (p.team === 0 ? z.prog < 1 : z.prog > -1);
      // (each bot leans towards a zone of its own, so a team spreads over the three)
      const s = Math.hypot(z.x - c.x, z.y - c.y) + (mine ? (losing ? 0 : 60) : 0) - (sim.zones.indexOf(z) === p.idx % 3 ? 25 : 0);
      if (s < bs) { bs = s; best = z; }
    }
    // (each to their own spot in it, so a team does not stand in a heap)
    const a = p.idx * 2.4;
    b.goal = 'wander'; b.hold = true; b.wx = best.x + Math.cos(a) * 1.2; b.wy = best.y + Math.sin(a) * 1.2; b.wz = best.z; b.wT = 6;
  }

  // The high ground. Somebody with a gun and nobody near goes up to the nearest roof there is
  // a way on to, and holds it for a while: shoots at whoever comes within range below, and
  // works along the roofs towards the nearest enemy, over the lanes at a running jump. Then
  // comes down and hunts on foot again.
  if (b.goal !== 'hunt' || inCar || !tc || !hasGun(c)) b.hi = null;
  else if (b.hi) {
    const at = Math.hypot(b.hi.x - c.x, b.hi.y - c.y) < 0.8 && Math.abs(b.hi.z - c.z) < 0.6;
    // (on the way up there is time to get there; once up, a few seconds' look, longer while there is somebody to shoot at)
    if (at && b.hiT > 4.5 && !b.hiUp) b.hiT = sim.rng.range(2.5, 4.5);
    b.hiUp = at;
    b.hiT = at && b.hadLos ? Math.max(b.hiT, 3) : b.hiT - 0.27;
    if (b.hiT <= 0 || (!at && bd < 6 && Math.abs(tc.z - c.z) < 1)) { b.hi = null; b.hiCd = sim.time + sim.rng.range(8, 16); }
    else if (at && !b.hadLos && c.grounded && sim.time >= b.hiCd) {
      // a roof nearer to them, that can be got to without coming down
      b.hiCd = sim.time + 1;
      const dn = Math.hypot(b.hi.x - tc.x, b.hi.y - tc.y);
      let best: P3 | null = null, bs = dn - 2.5;
      for (const v of highGround(sim)) {
        if (v === b.hi || Math.hypot(v.x - c.x, v.y - c.y) > 11) continue;
        const dt = Math.hypot(v.x - tc.x, v.y - tc.y);
        if (dt < bs) { bs = dt; best = v; }
      }
      if (best) {
        const path = sim.nav.findPath(c.x, c.y, c.z, best.x, best.y, best.z, 1200);
        const e = path && path.length ? path[path.length - 1] : null;
        if (e && Math.hypot(e.x - best.x, e.y - best.y) < 0.6 && Math.abs(e.z - best.z) < 0.3 && path!.length < 16 && path!.every(q => q.z > Math.min(c.z, best!.z) - 1.2)) { b.hi = best; b.hiUp = false; b.hiT = 8; }
      }
    }
  } else if (sim.time >= b.hiCd && bd > 9 && c.grounded) {
    // (the nearest few as the crow flies, then the first of them with a way up that is not a long way round)
    const cand: P3[] = [], cd: number[] = [];
    for (const v of highGround(sim)) {
      const dm = Math.hypot(v.x - c.x, v.y - c.y) + Math.abs(v.z - c.z) * 1.5;
      if (dm > 22) continue;
      let k = cand.length;
      while (k > 0 && cd[k - 1] > dm) k--;
      if (k < 3) { cand.splice(k, 0, v); cd.splice(k, 0, dm); if (cand.length > 3) { cand.pop(); cd.pop(); } }
    }
    b.hiCd = sim.time + 5;
    for (const v of cand) {
      const path = sim.nav.findPath(c.x, c.y, c.z, v.x, v.y, v.z, 2500);
      if (!path || !path.length) continue;
      const e = path[path.length - 1];
      if (Math.hypot(e.x - v.x, e.y - v.y) > 0.6 || Math.abs(e.z - v.z) > 0.3) continue;
      let len = 0, px = c.x, py = c.y, pz = c.z;
      for (const q of path) { len += Math.hypot(q.x - px, q.y - py) + Math.abs(q.z - pz) * 1.5; px = q.x; py = q.y; pz = q.z; }
      if (len > 34) continue;
      b.hi = v; b.hiUp = false; b.hiT = len / 2.5 + 6; b.hiCd = 0;
      break;
    }
  }

  // destination distance
  let dx = b.wx, dy = b.wy, dz = b.wz;
  if (b.goal === 'pickup') { dx = b.pk!.x; dy = b.pk!.y; dz = b.pk!.z; }
  else if (b.goal === 'hunt' && b.hi) { dx = b.hi.x; dy = b.hi.y; dz = b.hi.z; }
  else if (b.goal === 'hunt') { dx = tc!.x; dy = tc!.y; dz = tc!.z; }
  const dd = Math.hypot(dx - c.x, dy - c.y);

  if (!inCar) {
    b.exit = false;
    // look for a ride when the goal is far away (or when being hunted)
    // (how far is far depends on the map: on one a walk across, a car is for the long trips, and on a big city for nearly all of them)
    const far = Math.min(30, Math.max(12, sim.world.w / 9));
    // (but not by one who has just got out to walk: what is too far to walk to begins nearer than what is near enough to get out for,
    // and between the two a bot got into the same car and out of it again for as long as it wanted the thing)
    if (b.carId < 0 && sim.time >= b.footT && (dd > far || isIt || (tag && dd > 8))) {
      let best: Car | null = null, bc = 12;
      for (const car of sim.cars) {
        if (car.dead || car.fireT >= 0 || car.sinkT > 0 || Math.abs(car.z - c.z) > 0.6) continue;
        if (car.hp < CARS[car.type].hp * 0.35) continue;
        if (CARS[car.type].heli || CARS[car.type].boat) continue; // bots do not fly, or sail
        if (car.driver >= 0) continue;
        if ((b.bad.get(-1 - car.id) ?? 0) > sim.time) continue; // one it could not get to a moment ago
        if (car.npc && (car.cop || Math.hypot(car.vx, car.vy) > 3.5)) continue;
        const d = Math.hypot(car.x - c.x, car.y - c.y);
        // (a bot drives by the lanes: a car standing in a yard or a square well away from any is no use to it)
        if (d < bc && sim.map.lanes.nearby(car.x, car.y, car.z, 7).length === 0) continue;
        if (d < bc) { bc = d; best = car; }
      }
      if (best) { b.carId = best.id; b.carT = 5; }
    }
  } else {
    const car = sim.charCar(c)!;
    const sp = Math.hypot(car.vx, car.vy);
    b.exit = false;
    b.carStuck = sp < 0.6 || b.drive.mode === 'free' ? b.carStuck + 0.27 : 0;
    // (a car that will not go is left alone for a while: without this the count stood where it
    // was, and the bot got out, got back in, and got out again for as long as the car was nearest)
    let spent = false; // (the car is no more use: another will do)
    if (b.carStuck > 5) { spent = b.exit = true; b.carStuck = 0; b.bad.set(-1 - car.id, sim.time + 30); }
    else if (car.fireT >= 0 || car.hp < 16) spent = b.exit = true;
    else if (b.goal === 'hunt' && tc && dd < 4 && sp < 2.5 && tc.car >= 0 && hasGun(c) && !tag) b.exit = true;
    else if (b.goal === 'hunt' && tc && tc.car < 0 && dd < 15 && b.drive.routeJ >= 0) {
      // the road only gets us to the nearest junction; finish the hunt on foot
      const it = sim.map.lanes.juncs[b.drive.routeJ];
      if (Math.hypot(it.cx - car.x, it.cy - car.y) < 4.5 && !clearWalk(sim, car.x, car.y, car.z, tc.x, tc.y)) b.exit = true;
    }
    else if (b.goal === 'pickup' && b.pk!.type < PT.CarMG && dd < 4.5) b.exit = true;
    // (something for people that lies where no car can come, behind posts, a rail or a step: out, and on foot from here)
    else if (b.goal === 'pickup' && b.pk!.type < PT.CarMG && dd < 22 && sp < 4 && !carWay(sim, car.x, car.y, car.z, b.pk!.x, b.pk!.y)) b.exit = true;
    else if (b.hold && dd < 6) b.exit = true; // (capture: at the zone, out and stand in it)
    else if (b.goal === 'hunt' && tc && !tag) {
      if (dd < 7 && tc.z - car.z > 0.8) b.exit = true;
      else if (dd < 6 && sp < 3 && hasGun(c) && tc.car < 0 && car.type !== CAR_TANK && car.mg <= 0) b.exit = true;
    } else if (b.goal === 'hunt' && tc && tag && dd < 6 && tc.z - car.z > 0.8) b.exit = true;
    if (b.exit && !spent) b.footT = sim.time + 9; // (long enough to walk as far as anybody gets out for)
  }
}

/** Could a car go in a straight line from one point to the other: nothing to stop it at an edge, and no step taller than it can climb? */
function carWay(sim: Sim, x0: number, y0: number, z: number, x1: number, y1: number): boolean {
  const w = sim.world, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.5));
  let px = x0, py = y0, pz = z;
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (w.edgeBlocks(px, py, x, y, pz, MOVER_CAR)) return false;
    const s = w.surface(x, y, pz + 0.6);
    if (Math.abs(s - pz) > 0.55) return false;
    px = x; py = y; pz = s;
  }
  return true;
}

function pickWeapon(c: Char, d: number, targetInCar: boolean) {
  const a = c.ammo;
  let w = Wp.Pistol;
  if (d < 2.8 && a[Wp.Flame] > 0) w = Wp.Flame;
  else if (d < 3.8 && a[Wp.Electro] > 0) w = Wp.Electro;
  else if (d < 4 && a[Wp.Shotgun] > 0) w = Wp.Shotgun;
  else if (d > 3.4 && a[Wp.Rocket] > 0) w = Wp.Rocket;
  else if (a[Wp.SMG] > 0) w = Wp.SMG;
  else if (d > 3 && d < 6.5 && a[Wp.Grenade] > 0 && targetInCar) w = Wp.Grenade;
  else if (d > 3 && d < 6 && a[Wp.Molotov] > 0) w = Wp.Molotov;
  else if (a[Wp.Shotgun] > 0 && d < 5) w = Wp.Shotgun;
  c.wp = w;
}

/** Aim and fire at an enemy if there is a clear shot. Returns true when engaged. */
function engage(sim: Sim, c: Char, b: Brain, tc: Char, skill: { err: number; react: number }): boolean {
  const inp = c.input;
  const d = Math.hypot(tc.x - c.x, tc.y - c.y);
  // somebody in a helicopter is shot at through the air: any height, as long as nothing is in the way
  const heli = sim.aloof(tc);
  const visible = heli ? d < 13 && sim.los3(c.x, c.y, c.z + 0.6, tc.x, tc.y, tc.z + 0.4)
    : d < 11 && sim.sees(c.x, c.y, c.z, tc.x, tc.y, tc.z);
  if (!visible || !sim.canAttack(c)) { b.hadLos = false; return false; }
  // A tank shrugs off anything but explosives: with nothing of the kind to hand, the thing
  // to do is get to it and drag the driver out (see the hunt), not stand and plink at it.
  const tcar = sim.charCar(tc);
  if (tcar && tcar.type === CAR_TANK && c.ammo[Wp.Rocket] <= 0 && c.ammo[Wp.Grenade] <= 0 && c.ammo[Wp.Molotov] <= 0) { b.hadLos = false; return false; }
  if (!b.hadLos) { b.hadLos = true; b.react = skill.react; }
  pickWeapon(c, d, tc.car >= 0);
  if (heli) {
    // only what flies straight will do up there; thrown things fall short
    if (c.wp === Wp.Grenade || c.wp === Wp.Molotov || c.wp === Wp.Flame || c.wp === Wp.Electro || c.wp === Wp.Shotgun) c.wp = c.ammo[Wp.SMG] > 0 ? Wp.SMG : c.ammo[Wp.Rocket] > 0 ? Wp.Rocket : Wp.Pistol;
    inp.tz = tc.z + 0.4; inp.td = d;
  } else if (Math.abs(tc.z - c.z) > 0.3) { inp.tz = tc.z + 0.45; inp.td = d; } // up or down: a hillside, a roof, a towpath
  const def = WDEF[c.wp];
  if (d > def.range + 0.5) { inp.face = Math.atan2(tc.y - c.y, tc.x - c.x); return true; }
  const t = def.speed > 0 ? d / def.speed : 0;
  const ax = tc.x + tc.vx * t * 0.8, ay = tc.y + tc.vy * t * 0.8;
  if (sim.tick % 12 === c.id % 12) b.aimErr = sim.rng.range(-skill.err, skill.err);
  const ang = Math.atan2(ay - c.y, ax - c.x) + b.aimErr * (c.wp === Wp.Shotgun || c.wp === Wp.Flame ? 0.4 : 1);
  inp.face = ang;
  if (b.react > 0) { b.react -= DT; return true; }
  if (c.wp === Wp.Rocket && d < 2.6) c.wp = Wp.Pistol;
  inp.fire = true;
  return true;
}

function safeStep(sim: Sim, c: Char, ang: number): boolean {
  const x = c.x + Math.cos(ang) * 0.7, y = c.y + Math.sin(ang) * 0.7;
  const h = sim.world.surface(x, y, c.z + STEP);
  if (h > c.z + CLIMB || h < c.z - STEP - 0.05 || sim.world.hitMat === Mat.Water) return false;
  return !sim.world.edgeBlocks(c.x, c.y, x, y, c.z, 0);
}

function footControl(sim: Sim, p: Player, c: Char, b: Brain) {
  const inp = c.input;
  const skill = SKILL[clamp(sim.cfg.difficulty, 0, 2)];
  const tc = b.tgt >= 0 ? sim.playerChar(sim.players[b.tgt]) : null;
  // On a ladder or in mid-air, finish getting there first: nobody can shoot from a ladder, and a
  // bot that stopped climbing to fight slid back down out of sight, climbed, saw, stopped... for good.
  const footed = c.grounded && c.climb === 0;
  let engaged = tc && footed ? engage(sim, c, b, tc, skill) : false;
  // fight back against police who get close
  if (!engaged && footed && p.wanted > 0) {
    let cop: Char | null = null, cd = 6;
    for (const o of sim.chars) {
      if (o.kind !== KIND_COP || o.dead) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y);
      if (d < cd) { cd = d; cop = o; }
    }
    if (cop && engage(sim, c, b, cop, skill)) {
      engaged = true;
      const away = Math.atan2(c.y - cop.y, c.x - cop.x) + b.strafe * 0.5;
      if (cd < 3 && safeStep(sim, c, away)) { c.input.mx = Math.cos(away); c.input.my = Math.sin(away); return; }
    }
  }

  // stuck detection
  if (sim.tick % 30 === p.idx) {
    const moved = Math.hypot(c.x - b.lx, c.y - b.ly);
    b.lx = c.x; b.ly = c.y;
    const wants = Math.hypot(inp.mx, inp.my) > 0.3;
    // (on a ladder nobody moves across the ground, and that is not being stuck: without this a bot
    // on a ladder longer than a second's climb decided it was, jumped off, and started again)
    // (in a fight too, though more slowly: a bot shooting at somebody while it pushed against the corner of a wall never got round it)
    if (moved < 0.15 && wants && c.climb === 0) { b.stuckT += engaged ? 0.25 : 0.5; } else b.stuckT = 0;
    if (b.stuckT >= 1) { b.dodgeT = 0.5; b.dodgeA = sim.rng.range(-Math.PI, Math.PI); b.walk.path = null; b.stuckT = 0; b.carId = -1; }
  }
  if (b.dodgeT > 0) {
    b.dodgeT -= DT;
    inp.mx = Math.cos(b.dodgeA); inp.my = Math.sin(b.dodgeA);
    inp.jump = b.dodgeT < 0.4 && b.dodgeT > 0.3;
    return;
  }

  // heading for a car
  if (b.carId >= 0) {
    const car = sim.carMap.get(b.carId);
    b.carT -= DT;
    if (!car || car.dead || car.fireT >= 0 || b.carT <= 0 || (car.driver >= 0 && car.driver !== c.id)) {
      // out of time without getting in: something is in the way (a fence, a wall, a car parked across it). Leave it be for a while.
      // (cars are kept in the same list as pickups, under negative keys)
      if (car && b.carT <= 0) b.bad.set(-1 - car.id, sim.time + 30);
      b.carId = -1;
    }
    else {
      walkTo(sim, c, b.walk, car.x, car.y, car.z);
      if (sim.distToCar(car, c.x, c.y) < 1) inp.enter = c.door === 0 && sim.tick % 6 < 3;
      return;
    }
  }

  if (b.goal === 'pickup' && b.pk) { walkTo(sim, c, b.walk, b.pk.x, b.pk.y, b.pk.z); return; }
  if (b.goal === 'hunt' && tc) {
    const d = Math.hypot(tc.x - c.x, tc.y - c.y);
    if (!engaged && b.hi) {
      // up to the roof chosen, and once there, watch the street for them
      if (Math.hypot(b.hi.x - c.x, b.hi.y - c.y) > 0.7 || Math.abs(b.hi.z - c.z) > 0.6) walkTo(sim, c, b.walk, b.hi.x, b.hi.y, b.hi.z);
      else inp.face = Math.atan2(tc.y - c.y, tc.x - c.x);
      return;
    }
    if (!engaged) {
      const tcar = sim.charCar(tc);
      // (under a helicopter there is nowhere to walk to but the ground beneath it)
      walkTo(sim, c, b.walk, tc.x, tc.y, sim.aloof(tc) ? c.z : tcar ? tcar.z : tc.z);
      // a tank: get to its door and drag the driver out (it has to be going slowly enough to grab)
      if (tcar && tcar.type === CAR_TANK && c.door === 0 && Math.abs(tcar.z - c.z) < 0.8 && sim.distToCar(tcar, c.x, c.y) < 1.1) inp.enter = sim.tick % 6 < 3;
      // dodge an incoming car
      if (tcar && d < 5 && Math.hypot(tcar.vx, tcar.vy) > 4) {
        const side = Math.atan2(tcar.vy, tcar.vx) + (b.strafe > 0 ? 1.57 : -1.57);
        if (safeStep(sim, c, side)) { inp.mx = Math.cos(side); inp.my = Math.sin(side); }
      }
      return;
    }
    const ideal = c.wp === Wp.Flame ? 2 : c.wp === Wp.Shotgun ? 2.6 : c.wp === Wp.Electro ? 3 : c.wp === Wp.Rocket ? 6 : 4.5;
    const to = Math.atan2(tc.y - c.y, tc.x - c.x);
    b.strafeT -= DT;
    if (b.strafeT <= 0) { b.strafeT = sim.rng.range(0.6, 1.5); b.strafe = sim.rng.chance(0.5) ? 1 : -1; }
    let mv = to + b.strafe * 1.45;
    if (d > ideal + 1.2) mv = to + b.strafe * 0.5;
    else if (d < ideal * 0.55) mv = to + Math.PI + b.strafe * 0.6;
    if (!safeStep(sim, c, mv)) { b.strafe = -b.strafe; mv = to + b.strafe * 1.45; if (!safeStep(sim, c, mv)) {
      // (no safe step either way, a rail or a drop on each hand: stand and shoot if they are near enough, and if not, go to them by the way that can be walked, over the rail and all)
      if (d > ideal + 1.2) { const face = inp.face, fire = inp.fire; walkTo(sim, c, b.walk, tc.x, tc.y, tc.z); inp.face = face; inp.fire = fire; } else { inp.mx = 0; inp.my = 0; }
      return;
    } }
    inp.mx = Math.cos(mv); inp.my = Math.sin(mv);
    return;
  }
  // flee or wander: head for a far spawn point
  b.wT -= DT;
  // (holding a zone: there is where to be, and once there, there to stay)
  if (b.hold) { if (Math.hypot(b.wx - c.x, b.wy - c.y) > 0.7) walkTo(sim, c, b.walk, b.wx, b.wy, b.wz); return; }
  if (b.wT <= 0 || Math.hypot(b.wx - c.x, b.wy - c.y) < 2) {
    b.wT = 6;
    let best = sim.map.spawns[0], bs = -1e9;
    for (const s of sim.map.spawns) {
      let sc = sim.rng.range(0, 20);
      if (b.goal === 'flee') {
        for (const q of sim.players) { if (q === p) continue; const qc = sim.playerChar(q); if (qc) sc += Math.min(40, Math.hypot(qc.x - s.x, qc.y - s.y)) * 0.5; }
        sc -= Math.hypot(s.x - c.x, s.y - c.y) * 0.3;
      }
      if (sc > bs) { bs = sc; best = s; }
    }
    b.wx = best.x; b.wy = best.y; b.wz = best.z;
  }
  walkTo(sim, c, b.walk, b.wx, b.wy, b.wz);
}

function carControl(sim: Sim, p: Player, c: Char, b: Brain, car: Car) {
  const inp = c.input;
  const def = CARS[car.type];
  const d = b.drive;
  const sp = Math.hypot(car.vx, car.vy);
  b.carId = -1;
  if (b.exit) {
    const vf = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h);
    inp.throttle = vf > 0.5 ? -1 : 0; inp.handbrake = true; inp.steer = 0;
    if (sp < 3.5) inp.enter = c.door === 0 && sim.tick % 6 < 3;
    return;
  }
  const tc = b.tgt >= 0 ? sim.playerChar(sim.players[b.tgt]) : null;
  let tx = b.wx, ty = b.wy, tz = b.wz, has = false;
  if (b.goal === 'pickup' && b.pk) { tx = b.pk.x; ty = b.pk.y; tz = b.pk.z; has = true; }
  else if (b.goal === 'hunt' && tc) { tx = tc.x + tc.vx * 0.35; ty = tc.y + tc.vy * 0.35; tz = tc.z; has = true; }
  else if (b.hold) has = true; // (capture: the zone is somewhere to drive to, not a reason to roam)
  // at two stars or more the only way down is to wreck the cars chasing us, so ram the nearest one
  if (p.wanted >= 2 && car.hp > 35) {
    let bd = 22;
    for (const o of sim.cars) {
      if (o.dead || o.fireT >= 0 || !o.cop || o.cop.target !== p.idx || Math.abs(o.z - car.z) > 0.8) continue;
      const dd = Math.hypot(o.x - car.x, o.y - car.y);
      if (dd < bd) { bd = dd; tx = o.x + o.vx * 0.3; ty = o.y + o.vy * 0.3; tz = o.z; has = true; }
    }
  }
  if (has) {
    const dist = Math.hypot(tx - car.x, ty - car.y);
    const direct = dist < 12 && Math.abs(tz - car.z) < 0.7 && clearWalk(sim, car.x, car.y, car.z, tx, ty);
    if (direct) chaseStep(sim, car, d, tx, ty, def.max);
    else {
      if (sim.tick % 40 === p.idx * 5 || !d.route) setRoute(sim, d, tx, ty);
      driveStep(sim, car, d, def.max * 0.92, false);
    }
  } else {
    // fleeing or roaming: just keep moving fast along the roads
    d.route = null;
    driveStep(sim, car, d, def.max * (b.goal === 'flee' ? 0.95 : 0.7), false);
  }
  inp.throttle = car.thr; inp.steer = car.steer; inp.handbrake = car.hb;
  // weapons
  if (tc && sim.canAttack(c)) {
    const ex = tc.x - car.x, ey = tc.y - car.y;
    const ed = Math.hypot(ex, ey);
    const rel = angDiff(Math.atan2(ey, ex), car.h);
    // a tank's gun is on a turret: point it at the target and fire when it has come round
    const tank = car.type === CAR_TANK || (!!CARS[car.type].mount && CARS[car.type].mount!.kind === 'gun');
    if (tank) inp.face = Math.atan2(ey + tc.vy * (ed / 15), ex + tc.vx * (ed / 15));
    const gunOff = tank ? Math.abs(angDiff(inp.face!, car.turret)) : Math.abs(rel);
    if ((car.mg > 0 || tank) && ed < (tank ? 12 : 9) && ed > 2 && gunOff < (tank ? 0.08 : 0.14) && Math.abs(tc.z - car.z) < 0.8) {
      car.cwp = 0;
      inp.fire = true;
    }
    if ((car.mines > 0 || car.oil > 0) && ed < 5 && Math.abs(rel) > 2.4 && tc.car >= 0) inp.special = sim.tick % 20 < 3;
  }
}

/**
 * Riding beside a team-mate: shoot at whoever we are after when they are in reach and in
 * sight, and get out if the car is on fire or has stood still for a while.
 */
function rideControl(sim: Sim, c: Char, b: Brain, car: Car) {
  const inp = c.input;
  b.rideT = Math.hypot(car.vx, car.vy) < 0.4 ? b.rideT + DT : 0;
  if ((car.fireT >= 0 || b.rideT > 6) && sim.tick % 20 === 0) { inp.enter = true; b.rideT = 0; return; }
  const tc = b.tgt >= 0 ? sim.playerChar(sim.players[b.tgt]) : null;
  if (!tc) return;
  const d = Math.hypot(tc.x - c.x, tc.y - c.y);
  if (d > 8 || !sim.sees(c.x, c.y, c.z, tc.x, tc.y, tc.z)) return;
  if (c.wp !== Wp.Pistol && c.wp !== Wp.SMG) c.wp = c.ammo[Wp.SMG] > 0 ? Wp.SMG : Wp.Pistol;
  const skill = SKILL[clamp(sim.cfg.difficulty, 0, 2)];
  const lead = d / WDEF[c.wp].speed;
  inp.face = Math.atan2(tc.y + (tc.vy - car.vy) * lead - c.y, tc.x + (tc.vx - car.vx) * lead - c.x) + (sim.rng.next() - 0.5) * 2 * skill.err;
  inp.fire = true;
}

/**
 * In the water: make for the nearest bank that can be climbed out on to, looking again every
 * half second. (No route is planned: the bank is found by looking outwards in rings.)
 */
function swimOut(sim: Sim, c: Char, b: Brain) {
  const w = sim.world;
  if (b.swimT <= 0 || b.swimT === undefined) {
    b.swimT = 30; b.swimX = NaN;
    let best = 1e9;
    for (let r = 1; r <= 14 && best > 1e8; r++) {
      for (let k = 0; k < r * 8; k++) {
        const a = k / (r * 8) * Math.PI * 2, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
        if (!w.inb(x | 0, y | 0)) continue;
        const h = w.surface(x, y, c.z + MOVE.swimReach + 0.2);
        if (w.hitMat === Mat.Water || h - c.z > MOVE.swimReach || h < c.z - 0.2 || !sim.canStand(x, y, h)) continue;
        const d = Math.hypot(x - c.x, y - c.y);
        if (d < best) { best = d; b.swimX = x; b.swimY = y; }
      }
    }
  }
  b.swimT--;
  if (!isNaN(b.swimX)) { const d = Math.hypot(b.swimX - c.x, b.swimY - c.y) || 1; c.input.mx = (b.swimX - c.x) / d; c.input.my = (b.swimY - c.y) / d; }
}

export function botsStep(sim: Sim) {
  for (const p of sim.players) {
    if (!p.bot) continue;
    const c = sim.playerChar(p);
    if (!c) { if (p.brain) { p.brain.carId = -1; p.brain.walk.path = null; p.brain.hadLos = false; } continue; }
    const b: Brain = (p.brain ??= newBrain());
    const inp = c.input;
    inp.mx = 0; inp.my = 0; inp.face = null; inp.fire = false; inp.jump = false; inp.enter = false; inp.special = false; inp.tz = null;
    inp.throttle = 0; inp.steer = 0; inp.handbrake = false;
    if (sim.cfg.still) continue; // (practice: a target that stands where it is)
    if (c.car < 0 && (c.drownT > 0 || c.mantleT > 0)) { swimOut(sim, c, b); continue; }
    if (sim.over) continue;
    b.think -= DT;
    if (b.think <= 0) decide(sim, p, c, b);
    const car = sim.charCar(c);
    inp.sprint = false; inp.roll = false;
    if (car && car.driver !== c.id) rideControl(sim, c, b, car);
    else if (car) carControl(sim, p, c, b, car);
    else {
      b.walk.jm = 0;
      footControl(sim, p, c, b);
      // a team-mate's car standing beside us with a seat free: get in
      if (c.door === 0 && sim.teams && sim.tick % 15 === p.idx) {
        for (const o of sim.cars) if (Math.abs(o.x - c.x) < 3 && Math.abs(o.y - c.y) < 3 && Math.abs(o.z - c.z) < 0.8 && Math.hypot(o.vx, o.vy) < 1.5 && canRide(sim, c, o) && sim.distToCar(o, c.x, c.y) < 1.1) { inp.enter = true; break; }
      }
      // sprint to close distance or get away; never while lining up a shot
      const tc2 = b.tgt >= 0 ? sim.playerChar(sim.players[b.tgt]) : null;
      const far = tc2 ? Math.hypot(tc2.x - c.x, tc2.y - c.y) > 6 : true;
      inp.sprint = !inp.fire && (b.goal === 'flee' || b.carId >= 0 || far);
      // (a running jump between roofs is run at, whatever else; lining up for one is not)
      if (b.walk.jm === 2) inp.sprint = true; else if (b.walk.jm === 1) inp.sprint = false;
      // roll out of fire, or sideways when hit by something we can see
      const hpNow = c.hp + c.armor;
      if (c.rollCd <= 0 && c.grounded && (c.burnT > 0.3 || (hpNow < b.lastHp - 8 && b.hadLos && sim.rng.chance(0.5)))) {
        const side = c.h + (sim.rng.chance(0.5) ? 1.57 : -1.57);
        if (safeStep(sim, c, side)) { inp.mx = Math.cos(side); inp.my = Math.sin(side); inp.roll = true; }
      }
      b.lastHp = hpNow;
    }
  }
}
