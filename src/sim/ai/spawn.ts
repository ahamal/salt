// Who is out in the city: traffic, pedestrians by district, the people who belong to places, and keeping the numbers up around the players.
import type { Sim } from '../sim';
import { Mat, Shape, DIRX, DIRY, DIRH } from '../world';
import { clamp } from '../rng';
import { DT, Char, KIND_PED, KIND_COP } from '../defs';
import { CARS } from '../data/vehicles';
import { TRAFFIC, pickMix } from '../data/districts';
import { PEOPLE, PEOPLE_MIX, STAFF, ROLE } from '../data/people';
import { newDrive } from './drive';
import { newWalk } from './walk';
import { footNear, laneNear, spotsOf, vast } from './near';

// ---------------------------------------------------------------- spawning
export let weightSum = 0;
for (const c of CARS) weightSum += c.weight;

export function spawnTraffic(sim: Sim, initial: boolean): boolean {
  const g = sim.map.lanes;
  if (!g.segs.length) return false;
  const vr = sim.cfg.viewRange;
  for (let tries = 0; tries < 10; tries++) {
    const q = vast(sim.map) ? laneNear(sim, 40) : undefined; if (q === null) return false;
    const p = q ? g.spot(q.seg, q.a) : g.randomPoint(sim.rng);
    const { x, y } = p;
    const d = sim.nearestAnchorDist(x, y);
    if (initial ? d < 6 : d < 19 || d > 34 + (vr - 19)) continue;
    if (!initial && sim.inHumanView(x, y, vr)) continue;
    let ok = true;
    for (const o of sim.cars) if (!o.dead && Math.abs(o.x - x) < 3.5 && Math.abs(o.y - y) < 3.5 && Math.abs(o.z - p.z) < 1.5) { ok = false; break; }
    for (const o of sim.chars) if (!o.dead && o.car < 0 && Math.abs(o.x - x) < 2.2 && Math.abs(o.y - y) < 2.2 && Math.abs(o.z - p.z) < 1.5) { ok = false; break; }
    if (!ok) continue;
    let r = sim.rng.next() * weightSum, type = 0;
    for (let k = 0; k < CARS.length; k++) { r -= CARS[k].weight; if (r <= 0) { type = k; break; } }
    // where the map names its districts, traffic is drawn from the mix for the kind of district this is
    const cls = sim.districtClass(x, y);
    if (cls) type = pickMix(TRAFFIC[cls], sim.rng.next());
    const dir = p.seg.dir;
    const car = sim.addCar(type, x, y, sim.world.surface(x, y, p.z + 0.6), p.h);
    car.npc = true;
    car.drive = newDrive(p.seg.id);
    if (p.seg.pts) { car.vx = Math.cos(p.h) * 3; car.vy = Math.sin(p.h) * 3; } else { car.vx = DIRX[dir] * 3; car.vy = DIRY[dir] * 3; }
    return true;
  }
  return false;
}

/** Is a car on the move near this spot, and heading roughly for it? */
export function carComing(sim: Sim, x: number, y: number, z: number, r: number): boolean {
  for (const car of sim.cars) {
    if (car.dead || Math.abs(car.x - x) > r || Math.abs(car.y - y) > r || Math.abs(car.z - z) > 0.8) continue;
    const sp = Math.hypot(car.vx, car.vy);
    if (sp < 1.2) continue;
    // closing on the spot, and it will pass within a lane's width of it
    const dx = x - car.x, dy = y - car.y, along = (dx * car.vx + dy * car.vy) / sp;
    if (along < -0.5) continue;
    if (Math.abs(-dx * car.vy + dy * car.vx) / sp < 1.3) return true;
  }
  return false;
}

export const PED_COLORS = [0xe8b796, 0xc98f6b, 0x8d5b3f, 0xf2d0b5, 0x6b4a34];

export function pedWalkable(sim: Sim, x: number, y: number): boolean {
  const w = sim.world;
  if (!w.inb(x, y)) return false;
  const g = w.ground;
  if (w.shape[w.idx(x, y, g)] !== Shape.Empty) return false;
  if (w.shape[w.idx(x, y, g - 1)] !== Shape.Cube) return false;
  if (vast(sim.map)) return spotsOf(sim.map).walk[Math.floor(y) * w.w + Math.floor(x)] > 0;
  const m = w.mat[w.idx(x, y, g - 1)];
  return m === Mat.Pavement || m === Mat.Plaza || m === Mat.Alley || m === Mat.Wood || m === Mat.Sand;
}

export function spawnPed(sim: Sim, initial: boolean): boolean {
  const w = sim.world;
  const pc = sim.map.paveCells;
  if (!pc.length) return false;
  for (let tries = 0; tries < 8; tries++) {
    const i = vast(sim.map) ? footNear(sim, 32) : pc[sim.rng.int(0, pc.length - 1)]; if (i === null) return false;
    const x = (i % w.w) + 0.5, y = Math.floor(i / w.w) + 0.5;
    const d = sim.nearestAnchorDist(x, y);
    if (initial ? d < 4 || d > 30 : d < 16 || d > 28 + (sim.cfg.viewRange - 19)) continue;
    if (!initial && sim.inHumanView(x, y, sim.cfg.viewRange - 3)) continue;
    if (!sim.spotClear(x, y, w.ground)) continue;
    const cls = sim.districtClass(x, y);
    const role = pickMix(cls ? PEOPLE_MIX[cls] : ANYWHERE, sim.rng.next());
    const c = newPed(sim, x, y, role);
    // some kinds go about in twos: the second keeps at the first one's shoulder
    if (PEOPLE[role].pair && sim.rng.chance(0.65)) {
      for (const [ox, oy] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) {
        if (!sim.canStand(x + ox, y + oy, w.ground) || !sim.spotClear(x + ox, y + oy, w.ground)) continue;
        const m = newPed(sim, x + ox, y + oy, role);
        m.ai.follow = c.id; m.ai.dir = c.ai.dir; m.h = c.h;
        break;
      }
    }
    return true;
  }
  return false;
}

/** Who walks the streets of a map that names no districts. */
export const ANYWHERE: [number, number][] = [[0, 66], [1, 6], [4, 6], [6, 6], [7, 8], [5, 4], [15, 2], [2, 2]];

/** A pedestrian of one kind (see PEOPLE), standing at a spot and about to set off walking. */
export function newPed(sim: Sim, x: number, y: number, role: number): Char {
  const c = sim.addChar(KIND_PED, x, y, sim.world.surface(x, y, sim.world.ground + 0.6));
  const d = PEOPLE[role];
  c.color = d.shirts[sim.rng.int(0, d.shirts.length - 1)];
  if (d.hp) c.hp = d.hp;
  c.ai = { mode: 'walk', dir: sim.rng.int(0, 3), tx: x, ty: y, t: 0, fx: 0, fy: 0, off: sim.rng.range(-0.3, 0.3), skin: PED_COLORS[sim.rng.int(0, 4)], cross: 0, role, pace: d.pace };
  c.h = DIRH[c.ai.dir];
  return c;
}

/** Give a pedestrian a spot to keep to: they stand (or sit) there, and come back to it after a fright. */
/**
 * A point on the way round a stupa at angle a from its middle. The way is a circle of radius
 * `r`, or (round a square platform) a square of half-width `half`.
 */
export function koraPoint(P: Record<string, number>, a: number): [number, number] {
  const d = P.half ? P.half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : P.r;
  return [P.cx + Math.cos(a) * d, P.cy + Math.sin(a) * d];
}

export function post(c: Char, x: number, y: number, face: number, sit: boolean, roam = 1.1) {
  const a = c.ai;
  a.mode = 'post'; a.post = true; a.hx = a.ox = x; a.hy = a.oy = y; a.face = face; a.sit = sit; a.roam = roam;
  c.h = face;
}

/**
 * The people who belong to places: officers on the beat round a police station, doctors at a
 * hospital door, a guard at the bank, students outside the school, sunbathers on the sand.
 * Who and how many is the STAFF table. They are put there while the place is out of sight,
 * and somebody who is killed is not replaced for a while.
 */
export function spawnStaff(sim: Sim, initial: boolean) {
  const w = sim.world, G = w.ground;
  // (well beyond where ordinary people are put: somebody driving up fast must still find them there)
  const reach = 42 + (sim.cfg.viewRange - 19);
  for (const kind in STAFF) for (const zn of sim.places(kind)) {
    const P = zn.params!;
    let near = false;
    for (const p of sim.players) { const o = sim.playerChar(p); if (o && Math.hypot(o.x - clamp(o.x, zn.x0, zn.x1 + 1), o.y - clamp(o.y, zn.y0, zn.y1 + 1)) < reach + 3) { near = true; break; } }
    let st = sim.staff.get(zn);
    if (!near) {
      // nobody anywhere near: its people are put away, and it starts afresh when somebody comes back
      if (st) { for (const id of st.ids) { const o = sim.charMap.get(id); if (o && !o.dead) { o.ai.gone = true; sim.removeChar(o); } } sim.staff.delete(zn); }
      continue;
    }
    if (!st) sim.staff.set(zn, st = { ids: [], t: 0 });
    if (!initial && sim.tick < st.t) continue;
    st.ids = st.ids.filter(id => { const o = sim.charMap.get(id); return !!o && !o.dead; });
    for (const [role, n, where] of STAFF[kind]) {
      for (let k = 0; k < n; k++) {
        let have = 0;
        for (const id of st.ids) if (sim.charMap.get(id)!.ai.role === role) have++;
        if (have >= n) break;
        if (role === ROLE.beat && sim.cfg.copCap <= 0) break;
        const bx = where === 'g' ? P.gx : where === 'p' ? P.px : where === 'r' ? P.rx : null;
        if (where !== 'c' && typeof bx !== 'number') break;
        const by = (where === 'g' ? P.gy : where === 'p' ? P.py : P.ry) as number;
        if (where !== 'c' && (sim.nearestAnchorDist(bx as number, by) > reach || (!initial && sim.inHumanView((bx as number), by, sim.cfg.viewRange + 3)))) break;
        // (a place up on a hill or a platform says how high its people stand: params.z)
        const sz = typeof P.z === 'number' ? P.z : G;
        for (let tries = 0; tries < 8; tries++) {
          let x = where === 'c' ? sim.rng.range(zn.x0 + 0.3, zn.x1 + 0.7) : (bx as number) + sim.rng.range(-1.6, 1.6);
          let y = where === 'c' ? sim.rng.range(zn.y0 + 0.3, zn.y1 + 0.7) : by + sim.rng.range(-1.6, 1.6);
          // (those walking round a stupa start somewhere on the way round it)
          if (kind === 'kora') { const k = koraPoint(P as Record<string, number>, sim.rng.range(-Math.PI, Math.PI)); x = k[0] + sim.rng.range(-0.5, 0.5); y = k[1] + sim.rng.range(-0.5, 0.5); }
          if (where === 'c' && (sim.nearestAnchorDist(x, y) > reach || (!initial && sim.inHumanView(x, y, sim.cfg.viewRange + 1)))) continue;
          if (Math.abs(w.surface(x, y, sz + 0.6) - sz) > 0.05 || !sim.canStand(x, y, sz) || !sim.spotClear(x, y, sz, null, 0.45)) continue;
          if (w.matAt(x, y, sz) === Mat.Water || (w.matAt(x, y, sz) === Mat.Road && kind !== 'fire')) continue;
          if (kind === 'beach' && w.matAt(x, y, sz) !== Mat.Sand) continue;
          const d = PEOPLE[role];
          let c: Char;
          if (role === ROLE.beat) {
            c = sim.addChar(KIND_COP, x, y, G);
            c.color = 0x1f4fd8; c.speed = 0.9;
            c.ai = { car: -1, target: -1, walk: newWalk(), err: 0, ret: false, bustT: 0, beat: true, role, hx: bx as number, hy: by, wx: x, wy: y, wt: 0, skin: PED_COLORS[sim.rng.int(0, 4)] };
          } else {
            c = newPed(sim, x, y, role);
            if (sz !== G) { c.z = sz; c.pz = sz; c.fallFrom = sz; }
            // people at a place face one another's way, more or less: toward the spot they gather round
            const face = where === 'c' ? sim.rng.range(-Math.PI, Math.PI) : Math.atan2(by - y, (bx as number) - x) + sim.rng.range(-0.6, 0.6);
            post(c, x, y, kind === 'beach' ? Math.PI * sim.rng.range(-0.25, 0.25) : face, d.habit === 'sit', d.habit === 'jog' ? 3 : 1.1);
            if (d.habit === 'sit' && role === ROLE.beach && w.matAt(x, y, G) === Mat.Sand) c.ai.towel = 1 + sim.rng.int(0, 3);
            c.ai.staff = true;
            if (kind === 'kora') { c.ai.kora = zn.params; c.ai.sit = false; }
          }
          st.ids.push(c.id);
          break;
        }
      }
    }
    let want = 0; for (const [role, n] of STAFF[kind]) if (role !== ROLE.beat || sim.cfg.copCap > 0) want += n;
    const lost = st.ids.length < want;
    // once they have been set out, somebody lost is not replaced for a minute and a half
    if (!initial && (st.full || !lost)) st.t = sim.tick + (lost ? 90 * 60 : 20 * 60);
    if (!lost) st.full = true;
  }
}

/** City population scales with the number of players, since it only exists around them. */
export function caps(sim: Sim): [number, number] {
  const n = Math.max(1, Math.min(7, sim.players.length));
  // never more than one car per 45 blocks of lane, so a small map is not gridlocked by a full lobby
  return [Math.min([16, 16, 28, 38, 46, 52, 58, 62][n], Math.floor(sim.map.lanes.totalLen / 45)), vast(sim.map) ? 24 + n * 16 : 14 + n * 11]; // (a large map has more streets round a player to spread them over)
}

export function aiInit(sim: Sim) {
  const [tcap, pcap] = caps(sim);
  for (let i = 0; i < tcap; i++) spawnTraffic(sim, true);
  for (let i = 0; i < pcap; i++) spawnPed(sim, true);
  spawnStaff(sim, true);
}

export function populate(sim: Sim) {
  let traffic = 0, peds = 0;
  for (const car of sim.cars) {
    if (car.dead) continue;
    const d = sim.nearestAnchorDist(car.x, car.y);
    if (car.npc && !(car.cop && car.cop.target >= 0) && !car.svc) {
      if (d > 38 + (sim.cfg.viewRange - 19) || (car.drive && car.drive.fails > 3 && d > 15)) { sim.removeCar(car); continue; }
      traffic++;
    } else if (car.driver < 0 && car.rider < 0 && car.spot < 0 && !car.npc) {
      car.idleT += 20 * DT;
      if (d > 40 || (car.idleT > 45 && d > 18)) sim.removeCar(car);
    }
  }
  for (const c of sim.chars) {
    if (c.dead || c.kind !== KIND_PED) continue;
    const staff = c.ai && c.ai.staff;
    if (sim.nearestAnchorDist(c.x, c.y) > (staff ? 50 : 34) + (sim.cfg.viewRange - 19)) { sim.removeChar(c); continue; }
    if (!staff) peds++;
  }
  // (a player who has just come back at a hospital or a station finds its people there already)
  if (sim.tick % 40 === 0 || sim.staffNow) { spawnStaff(sim, sim.staffNow); sim.staffNow = false; }
  const [tcap, pcap] = caps(sim);
  for (let i = 0; i < 2 && traffic + i < tcap; i++) spawnTraffic(sim, false);
  for (let i = 0; i < 3 && peds + i < pcap; i++) spawnPed(sim, false);
  // refill parking spots that are out of sight
  if (sim.tick % 300 === 0) {
    const used = new Set<number>();
    for (const car of sim.cars) if (!car.dead && car.spot >= 0) used.add(car.spot);
    for (let i = 0; i < sim.map.parking.length; i++) {
      if (used.has(i)) continue;
      const s = sim.map.parking[i];
      if (sim.nearestAnchorDist(s.x, s.y) < 24) continue;
      let clear = true;
      for (const car of sim.cars) if (!car.dead && Math.hypot(car.x - s.x, car.y - s.y) < 2.5) { clear = false; break; }
      for (const o of sim.chars) if (!o.dead && o.car < 0 && Math.hypot(o.x - s.x, o.y - s.y) < 2.5) { clear = false; break; }
      if (clear) sim.spawnParked(i);
    }
  }
}
