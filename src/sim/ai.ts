// City life: lane-following traffic, pedestrians, police response, and the
// shared driving / walking helpers that bots also use.
import type { Sim } from './sim';
import { Mat, Shape, Edge, DIRX, DIRY, DIRH } from './world';
import { STEP, CLIMB } from './nav';
import { LaneSeg, Junction, lightGreen, TURN_STRAIGHT, TURN_U } from './lanes';
import { angDiff, clamp } from './rng';
import { DT, CARS, CAR_COP, CAR_SWAT, Car, Char, Drive, KIND_PED, KIND_COP, KIND_PLAYER, Wp, P3, PROPS, PropT, CAR_TANK, CAR_POLICEBIKE, CAR_AMBULANCE, CAR_FIRE, TRAFFIC, pickMix, PEOPLE, PEOPLE_MIX, STAFF, ROLE } from './defs';

export function newDrive(seg = -1): Drive {
  return { mode: 'lane', seg, conn: -1, ci: 0, next: -1, wp: [], wpi: 0, stuckT: 0, revT: 0, revSteer: 0, blockT: 0, creepT: 0, panicT: 0, haltT: 0, turnT: 0, fails: 0, route: null, routeJ: -1 };
}

/** Aim a driver's route at the junction nearest a point. */
export function setRoute(sim: Sim, d: Drive, x: number, y: number) {
  const g = sim.map.lanes;
  const tj = g.nearestJunc(x, y);
  if (tj !== d.routeJ || !d.route) { d.route = g.routeDist(tj); d.routeJ = tj; }
}

/** Forget where the driver thinks it is on the lane graph (after leaving the road, a crash, a new car). */
export function resetDrive(d: Drive) {
  d.seg = -1; d.conn = -1; d.next = -1; d.mode = 'lane'; d.wp = []; d.wpi = 0;
}

function chooseConnector(sim: Sim, d: Drive, seg: LaneSeg): number {
  const g = sim.map.lanes;
  if (!seg.out.length) return -1;
  if (d.route) {
    let best = seg.out[0], bc = 1e9;
    for (const id of seg.out) {
      const c = g.conns[id], o = g.segs[c.to];
      const cost = (o.tj >= 0 ? d.route[o.tj] : 1e8) + o.clen + (c.turn === TURN_U ? 20 : 0) + sim.rng.next() * 0.5;
      if (cost < bc) { bc = cost; best = id; }
    }
    return best;
  }
  // wandering traffic prefers to go straight, rarely makes a U-turn, and stays off service roads
  const wt = (id: number) => (g.conns[id].turn === TURN_STRAIGHT ? 3 : g.conns[id].turn === TURN_U ? 0.05 : 1) * (g.segs[g.conns[id].to].prio === 0 && seg.prio > 0 ? 0.04 : 1);
  let total = 0;
  for (const id of seg.out) total += wt(id);
  let r = sim.rng.next() * total;
  for (const id of seg.out) {
    r -= wt(id);
    if (r <= 0) return id;
  }
  return seg.out[0];
}

/** Is another vehicle moving through this junction right now? */
function junctionBusy(sim: Sim, j: Junction, self: Car): boolean {
  for (const o of sim.cars) {
    if (o === self || o.dead || Math.abs(o.z - j.z) > 0.9) continue;
    if (o.x < j.x0 - 0.3 || o.x > j.x1 + 1.3 || o.y < j.y0 - 0.3 || o.y > j.y1 + 1.3) continue;
    if (Math.hypot(o.vx, o.vy) > 0.8) return true;
  }
  return false;
}

/** Steer a car straight at a point (used for pursuit and the last stretch to a goal). */
export function chaseStep(sim: Sim, car: Car, d: Drive, tx: number, ty: number, max: number) {
  const sp = Math.hypot(car.vx, car.vy);
  d.seg = -1; d.conn = -1; d.next = -1;
  if (d.revT > 0) {
    d.revT -= DT;
    car.thr = -1; car.steer = d.revSteer; car.hb = false;
    return;
  }
  const err = angDiff(Math.atan2(ty - car.y, tx - car.x), car.h);
  const vf = car.vx * Math.cos(car.h) + car.vy * Math.sin(car.h);
  car.hb = false;
  if (Math.abs(err) > 2.0 && Math.hypot(tx - car.x, ty - car.y) < 6) {
    car.thr = -1; car.steer = -Math.sign(err);
  } else {
    car.steer = clamp(err * 2.6, -1, 1);
    const vt = Math.abs(err) > 0.9 ? Math.min(max, 4) : max;
    car.thr = vf < vt - 0.2 ? 1 : vf > vt + 0.8 ? -0.6 : 0;
    if (Math.abs(err) > 1.1 && sp > 5) car.hb = true;
  }
  if (sp < 0.35) {
    d.stuckT += DT;
    if (d.stuckT > 0.8) { d.stuckT = 0; d.revT = 0.8; d.revSteer = -Math.sign(err) || 1; if (vf < -0.1) { d.revT = 0; } }
  } else d.stuckT = 0;
}

/** Follow lanes and take connectors through junctions. Sets car.thr / steer / hb. */
export function driveStep(sim: Sim, car: Car, d: Drive, max: number, careful: boolean) {
  const g = sim.map.lanes;
  const def = CARS[car.type];
  const sp = Math.hypot(car.vx, car.vy);
  if (d.revT > 0) {
    d.revT -= DT;
    car.thr = -1; car.steer = d.revSteer; car.hb = false;
    return;
  }
  let tx = car.x, ty = car.y, vt = max;

  // where are we on the graph?
  let seg: LaneSeg | null = d.seg >= 0 ? g.segs[d.seg] : null;
  if (d.conn < 0 && (!seg || !g.onSeg(seg, car.x, car.y, car.z, 2.2))) {
    seg = g.segAt(car.x, car.y, car.z);
    d.seg = seg ? seg.id : -1;
    d.next = -1;
  }
  if (d.conn >= 0) {
    // through a junction along a connector
    const c = g.conns[d.conn];
    const to = g.segs[c.to];
    const hx = Math.cos(car.h), hy = Math.sin(car.h);
    while (d.ci < c.pts.length) {
      const ex = c.pts[d.ci].x - car.x, ey = c.pts[d.ci].y - car.y;
      const dd = Math.hypot(ex, ey);
      if (dd < 0.9 || (dd < 2.4 && ex * hx + ey * hy < 0)) d.ci++;
      else break;
    }
    d.turnT += DT;
    if (d.ci >= c.pts.length || d.turnT > 7 || (d.ci >= c.pts.length - 1 && g.onSeg(to, car.x, car.y, car.z, 0.7))) {
      d.seg = c.to; d.conn = -1; d.next = -1; seg = to; d.mode = 'lane';
    } else {
      d.mode = 'turn';
      const p = c.pts[d.ci];
      tx = p.x; ty = p.y;
      // tight junctions (a one-lane ring, a narrow corner) need a slower turn
      const cj = c.junc >= 0 ? g.juncs[c.junc] : null;
      const tight = cj !== null && Math.min(cj.x1 - cj.x0, cj.y1 - cj.y0) < 2;
      // a plain corner (two roads meeting, nothing to give way to) can be taken a little faster
      const corner = cj !== null && cj.ins.length <= 2;
      if (c.turn !== TURN_STRAIGHT) vt = Math.min(vt, tight ? (corner ? 3.5 : 2.8) : 4.4);
      if (Math.abs(angDiff(Math.atan2(ty - car.y, tx - car.x), car.h)) > 0.5) vt = Math.min(vt, tight ? 2.2 : 2.6);
    }
  }
  if (d.conn < 0 && seg) {
    d.mode = 'lane';
    const along = g.along(seg, car.x, car.y);
    const rem = seg.len - along;
    const look = Math.min(1.3 + sp * 0.3, Math.max(0.6, rem + 0.6));
    tx = seg.ax + DIRX[seg.dir] * (along + look); ty = seg.ay + DIRY[seg.dir] * (along + look);
    if (rem < 2 + sp * 0.9) {
      if (d.next < 0 || g.conns[d.next].from !== seg.id) d.next = chooseConnector(sim, d, seg);
      if (d.next >= 0) {
        const c = g.conns[d.next];
        const j = c.junc >= 0 ? g.juncs[c.junc] : null;
        if (c.turn !== TURN_STRAIGHT && rem < 3) vt = Math.min(vt, j && Math.min(j.x1 - j.x0, j.y1 - j.y0) < 2 ? 3 : 5);
        if (j && careful && d.panicT <= 0) {
          const dist = rem - def.len / 2;
          const need = (sp * sp) / (2 * def.brake * 0.6) + 0.5;
          const atLine = dist > -0.2 && dist < need + 0.4;
          if (atLine && j.signal && !lightGreen(sim.time, j.phase, seg.dir)) vt = 0;
          else if (atLine && c.yields && junctionBusy(sim, j, car)) vt = 0;
        }
        if (rem <= 0.3) { d.conn = d.next; d.ci = 0; d.next = -1; d.turnT = 0; }
      } else if (rem < 1.2) vt = 0; // end of the road with nowhere to go
    }
  } else if (d.conn < 0) {
    // off the road: head for the nearest lane we can reach
    d.mode = 'free';
    if (sim.tick % 30 === car.id % 30 || !d.wp.length) {
      const cand = g.nearby(car.x, car.y, car.z, 9);
      d.wp = [];
      for (let k = 0; k < cand.length && k < 40; k += 3)
        if (clearWalk(sim, car.x, car.y, car.z, cand[k].x, cand[k].y)) { d.wp = [cand[k]]; break; }
      if (!d.wp.length && cand.length) {
        // boxed in: follow a ground path out through the alleys
        const path = sim.nav.findPath(car.x, car.y, car.z, cand[0].x, cand[0].y, g.zAt(cand[0].seg, 0), 1500);
        d.wp = path && path.length ? path : [cand[0]];
      }
      d.wpi = 0;
    }
    while (d.wpi < d.wp.length - 1 && Math.hypot(d.wp[d.wpi].x - car.x, d.wp[d.wpi].y - car.y) < 1.0) d.wpi++;
    if (d.wp.length) { const p = d.wp[Math.min(d.wpi, d.wp.length - 1)]; tx = p.x; ty = p.y; vt = Math.min(vt, 3.6); }
    else vt = 0;
  }
  if (d.panicT > 0) d.panicT -= DT;

  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  const vf = car.vx * fx + car.vy * fy;
  const err = angDiff(Math.atan2(ty - car.y, tx - car.x), car.h);
  let steer = clamp(err * 2.6, -1, 1);
  if (Math.abs(err) > 0.7) vt = Math.min(vt, 3.2);

  // obstacle probe
  const probe = def.len / 2 + 0.5 + sp * (careful ? 0.5 : 0.22);
  let blocked = false;
  const nv = sim.carsNear(car.x, car.y, probe + 2.5, NEAR_V);
  for (let q = 0; q < nv; q++) {
    const o = NEAR_V[q];
    if (o === car || o.dead || Math.abs(o.z - car.z) > 0.8) continue;
    const dx = o.x - car.x, dy = o.y - car.y;
    const od = CARS[o.type];
    const ahead = dx * fx + dy * fy;
    if (ahead < 0.3 || ahead > probe + od.len / 2) continue;
    if (Math.abs(-dx * fy + dy * fx) < (def.wid + od.wid) / 2 + 0.05) { blocked = true; break; }
  }
  // People. An ordinary driver stops for anybody in the way and slows for anybody about to
  // step out. A frightened one does not stop, but still lifts off and swerves round them:
  // fleeing a gunfight is no reason to mow down the pavement.
  let swerve = 0;
  if (careful && !blocked) {
    const panic = d.panicT > 0;
    const look = def.len / 2 + (panic ? 0.4 : 0.9) + sp * (panic ? 0.2 : 0.65);
    const nc = sim.charsNear(car.x, car.y, look + 1.5, NEAR_C);
    for (let q = 0; q < nc; q++) {
      const o = NEAR_C[q];
      if (o.dead || o.car >= 0 || Math.abs(o.z - car.z) > 0.8) continue;
      const dx = o.x - car.x, dy = o.y - car.y;
      if (Math.abs(dx) > look + 1 || Math.abs(dy) > look + 1) continue;
      const ahead = dx * fx + dy * fy;
      if (ahead < 0.3 || ahead > look) continue;
      const side = -dx * fy + dy * fx;
      // where they will be by the time the car gets there
      const t = ahead / Math.max(1.5, sp), sideThen = side + (-o.vx * fy + o.vy * fx) * t;
      const inPath = Math.abs(side) < def.wid / 2 + 0.35, willBe = Math.abs(sideThen) < def.wid / 2 + 0.4;
      if (!inPath && !willBe) continue;
      if (panic) { vt = Math.min(vt, 2.6); swerve = side >= 0 ? -0.8 : 0.8; }
      else if (inPath) { blocked = true; break; }
      else vt = Math.min(vt, 1.2);
    }
  }
  if (swerve) steer = clamp(steer + swerve, -1, 1);
  // having just hit somebody, an ordinary driver stops dead for a moment
  if (d.haltT > 0) { d.haltT -= DT; if (careful) vt = 0; }
  if (blocked) {
    d.blockT += DT;
    if (d.creepT > 0) { d.creepT -= DT; vt = Math.min(vt, 1.6); }
    else vt = careful ? 0 : Math.min(vt, 2.5);
    if (d.blockT > (careful ? 6 : 1.2)) { d.creepT = 1.6; d.blockT = 0; steer = clamp(steer + 0.6, -1, 1); }
  } else d.blockT = Math.max(0, d.blockT - DT * 2);

  car.hb = false;
  if (vt <= 0) {
    car.thr = vf > 0.5 ? -1 : 0;
    car.hb = vf <= 0.5;
  } else if (Math.abs(err) > 2.3 && d.mode !== 'turn') {
    car.thr = -0.7; steer = -Math.sign(err);
  } else {
    car.thr = vf < vt - 0.2 ? (careful ? 0.75 : 1) : vf > vt + 0.7 ? -0.7 : 0;
  }
  car.steer = steer;
  if (vt > 0 && sp < 0.3) {
    d.stuckT += DT;
    if (d.stuckT > (careful ? 2.2 : 0.9)) { d.stuckT = 0; d.revT = 0.9; d.revSteer = -Math.sign(err) || 1; d.fails++; }
  } else if (sp > 1) { d.stuckT = 0; d.fails = 0; }
}

// ---------------------------------------------------------------- walking helper
export interface WalkState { path: P3[] | null; pi: number; rp: number; gx: number; gy: number }
export function newWalk(): WalkState { return { path: null, pi: 0, rp: 0, gx: 0, gy: 0 }; }

/** True if a character can walk straight between two points without walls, drops or water. */
export function clearWalk(sim: Sim, x0: number, y0: number, z: number, x1: number, y1: number): boolean {
  const w = sim.world;
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.ceil(d / 0.4);
  let cz = z, px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const qx = x0 + (x1 - x0) * t, qy = y0 + (y1 - y0) * t;
    const h = w.surface(qx, qy, cz + STEP);
    if (h > cz + CLIMB || h < cz - STEP - 0.05 || w.hitMat === Mat.Water) return false;
    if (w.edgeBlocks(px, py, qx, qy, h, 0)) return false;
    px = qx; py = qy;
    cz = h;
  }
  return true;
}

export function walkTo(sim: Sim, c: Char, st: WalkState, tx: number, ty: number, tz: number): void {
  const inp = c.input;
  const d = Math.hypot(tx - c.x, ty - c.y);
  if (d < 0.15) { inp.mx = 0; inp.my = 0; return; }
  if (d < 7 && Math.abs(tz - c.z) < 0.5 && clearWalk(sim, c.x, c.y, c.z, tx, ty)) {
    inp.mx = (tx - c.x) / d; inp.my = (ty - c.y) / d;
    st.path = null;
    return;
  }
  st.rp -= DT;
  // never plan afresh in mid-air: over a gap the route would start from the ground below
  if (!st.path || (c.grounded && (st.rp <= 0 || Math.hypot(st.gx - tx, st.gy - ty) > 2.5))) {
    sim.nav.jumps = c.kind === KIND_PLAYER; // only players and bots can jump gaps or roll over rails
    st.path = sim.nav.findPath(c.x, c.y, c.z, tx, ty, tz, 4000);
    sim.nav.jumps = true;
    st.pi = 0; st.rp = 0.7 + sim.rng.next() * 0.5; st.gx = tx; st.gy = ty;
  }
  const path = st.path;
  if (!path) { inp.mx = 0; inp.my = 0; return; }
  // (a point is reached at its own height: the top of a ladder is not reached from halfway up it)
  while (st.pi < path.length && Math.hypot(path[st.pi].x - c.x, path[st.pi].y - c.y) < 0.3 && Math.abs(path[st.pi].z - c.z) < 0.6) st.pi++;
  // cut corners: head for a later point when there is a clear straight walk to it
  // (not while on a ladder or in the air: near the top of a ladder the ledge looks like a
  // straight walk away, and turning for it lets go of the ladder)
  if (st.pi + 1 < path.length && c.grounded && c.climb === 0 && sim.tick % 4 === c.id % 4) {
    for (let k = Math.min(path.length - 1, st.pi + 3); k > st.pi; k--) {
      const q = path[k];
      if (Math.abs(q.z - c.z) < 0.3 && clearWalk(sim, c.x, c.y, c.z, q.x, q.y)) { st.pi = k; break; }
    }
  }
  const p = st.pi < path.length ? path[st.pi] : { x: tx, y: ty, z: tz };
  const pd = Math.hypot(p.x - c.x, p.y - c.y);
  if (pd > 0.01) { inp.mx = (p.x - c.x) / pd; inp.my = (p.y - c.y) / pd; }
  if (c.kind === KIND_PLAYER && c.grounded) {
    // a running jump when the next point is across a one-block gap at our own height
    const prev = st.pi > 0 ? path[st.pi - 1] : null;
    const gap = prev && Math.abs(p.z - prev.z) < 0.3 && Math.abs(Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y) - 2) < 0.1 && (p.x === prev.x || p.y === prev.y);
    if (gap && Math.abs(p.z - c.z) < 0.3 && pd < 1.8 && pd > 1.2 && Math.hypot(c.vx, c.vy) > 1.8) {
      // only if we are lined up with the gap, not cutting across it
      const along = Math.abs(p.x - prev!.x) > 0.5 ? Math.abs(c.y - p.y) : Math.abs(c.x - p.x);
      if (along < 0.3) inp.jump = true;
    }
    // hop up on to a step that is too tall to walk up (a half-height block)
    if (p.z > c.z + CLIMB && p.z < c.z + 0.7 && pd < 1.1) inp.jump = sim.tick % 8 < 4;
    // roll over a rail that is in the way
    if (c.rollCd <= 0 && sim.world.edgeBlocks(c.x, c.y, c.x + inp.mx * 0.45, c.y + inp.my * 0.45, c.z, 0) === Edge.Rail) inp.roll = true;
  }
}

const NEAR_V: Car[] = [], NEAR_C: Char[] = [];

// ---------------------------------------------------------------- spawning
let weightSum = 0;
for (const c of CARS) weightSum += c.weight;

function spawnTraffic(sim: Sim, initial: boolean): boolean {
  const g = sim.map.lanes;
  if (!g.segs.length) return false;
  const hc = sim.humanChar();
  const vr = sim.cfg.viewRange;
  for (let tries = 0; tries < 10; tries++) {
    const p = g.randomPoint(sim.rng);
    const { x, y } = p;
    const d = sim.nearestAnchorDist(x, y);
    if (initial ? d < 6 : d < 19 || d > 34 + (vr - 19)) continue;
    if (!initial && hc && Math.hypot(hc.x - x, hc.y - y) < vr) continue;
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
    const car = sim.addCar(type, x, y, sim.world.surface(x, y, p.z + 0.6), DIRH[dir]);
    car.npc = true;
    car.drive = newDrive(p.seg.id);
    car.vx = DIRX[dir] * 3; car.vy = DIRY[dir] * 3;
    return true;
  }
  return false;
}

/** Is a car on the move near this spot, and heading roughly for it? */
function carComing(sim: Sim, x: number, y: number, z: number, r: number): boolean {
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

const PED_COLORS = [0xe8b796, 0xc98f6b, 0x8d5b3f, 0xf2d0b5, 0x6b4a34];
const SHIRTS = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xecf0f1, 0x34495e, 0xe67e22, 0x1abc9c, 0x7f8c8d];

function pedWalkable(sim: Sim, x: number, y: number): boolean {
  const w = sim.world;
  if (!w.inb(x, y)) return false;
  const g = w.ground;
  if (w.shape[w.idx(x, y, g)] !== Shape.Empty) return false;
  if (w.shape[w.idx(x, y, g - 1)] !== Shape.Cube) return false;
  const m = w.mat[w.idx(x, y, g - 1)];
  return m === Mat.Pavement || m === Mat.Plaza || m === Mat.Alley || m === Mat.Wood || m === Mat.Sand;
}

function spawnPed(sim: Sim, initial: boolean): boolean {
  const w = sim.world;
  const pc = sim.map.paveCells;
  if (!pc.length) return false;
  const hc = sim.humanChar();
  for (let tries = 0; tries < 8; tries++) {
    const i = pc[sim.rng.int(0, pc.length - 1)];
    const x = (i % w.w) + 0.5, y = Math.floor(i / w.w) + 0.5;
    const d = sim.nearestAnchorDist(x, y);
    if (initial ? d < 4 || d > 30 : d < 16 || d > 28 + (sim.cfg.viewRange - 19)) continue;
    if (!initial && hc && Math.hypot(hc.x - x, hc.y - y) < sim.cfg.viewRange - 3) continue;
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
const ANYWHERE: [number, number][] = [[0, 66], [1, 6], [4, 6], [6, 6], [7, 8], [5, 4], [15, 2], [2, 2]];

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
function spawnStaff(sim: Sim, initial: boolean) {
  const w = sim.world, G = w.ground, hc = sim.humanChar();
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
        if (where !== 'c' && (sim.nearestAnchorDist(bx as number, by) > reach || (!initial && hc && Math.hypot(hc.x - (bx as number), hc.y - by) < sim.cfg.viewRange + 3))) break;
        for (let tries = 0; tries < 8; tries++) {
          const x = where === 'c' ? sim.rng.range(zn.x0 + 0.3, zn.x1 + 0.7) : (bx as number) + sim.rng.range(-1.6, 1.6);
          const y = where === 'c' ? sim.rng.range(zn.y0 + 0.3, zn.y1 + 0.7) : by + sim.rng.range(-1.6, 1.6);
          if (where === 'c' && (sim.nearestAnchorDist(x, y) > reach || (!initial && hc && Math.hypot(hc.x - x, hc.y - y) < sim.cfg.viewRange + 1))) continue;
          if (Math.abs(w.surface(x, y, G + 0.6) - G) > 0.05 || !sim.canStand(x, y, G) || !sim.spotClear(x, y, G, null, 0.45)) continue;
          if (w.matAt(x, y, G) === Mat.Water || (w.matAt(x, y, G) === Mat.Road && kind !== 'fire')) continue;
          if (kind === 'beach' && w.matAt(x, y, G) !== Mat.Sand) continue;
          const d = PEOPLE[role];
          let c: Char;
          if (role === ROLE.beat) {
            c = sim.addChar(KIND_COP, x, y, G);
            c.color = 0x1f4fd8; c.speed = 0.9;
            c.ai = { car: -1, target: -1, walk: newWalk(), err: 0, ret: false, bustT: 0, beat: true, role, hx: bx as number, hy: by, wx: x, wy: y, wt: 0, skin: PED_COLORS[sim.rng.int(0, 4)] };
          } else {
            c = newPed(sim, x, y, role);
            // people at a place face one another's way, more or less: toward the spot they gather round
            const face = where === 'c' ? sim.rng.range(-Math.PI, Math.PI) : Math.atan2(by - y, (bx as number) - x) + sim.rng.range(-0.6, 0.6);
            post(c, x, y, kind === 'beach' ? Math.PI * sim.rng.range(-0.25, 0.25) : face, d.habit === 'sit', d.habit === 'jog' ? 3 : 1.1);
            if (d.habit === 'sit' && role === ROLE.beach && w.matAt(x, y, G) === Mat.Sand) c.ai.towel = 1 + sim.rng.int(0, 3);
            c.ai.staff = true;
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
function caps(sim: Sim): [number, number] {
  const n = Math.max(1, Math.min(7, sim.players.length));
  // never more than one car per 45 blocks of lane, so a small map is not gridlocked by a full lobby
  return [Math.min([16, 16, 28, 38, 46, 52, 58, 62][n], Math.floor(sim.map.lanes.totalLen / 45)), 14 + n * 11];
}

export function aiInit(sim: Sim) {
  const [tcap, pcap] = caps(sim);
  for (let i = 0; i < tcap; i++) spawnTraffic(sim, true);
  for (let i = 0; i < pcap; i++) spawnPed(sim, true);
  spawnStaff(sim, true);
}

function populate(sim: Sim) {
  let traffic = 0, peds = 0;
  for (const car of sim.cars) {
    if (car.dead) continue;
    const d = sim.nearestAnchorDist(car.x, car.y);
    if (car.npc && !(car.cop && car.cop.target >= 0) && !car.svc) {
      if (d > 38 + (sim.cfg.viewRange - 19) || (car.drive && car.drive.fails > 3 && d > 15)) { sim.removeCar(car); continue; }
      traffic++;
    } else if (car.driver < 0 && car.spot < 0 && !car.npc) {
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

/** An ice-cream van's jingle: pedestrians near who are going about their business walk over to it. */
export function lurePeds(sim: Sim, x: number, y: number, r: number) {
  for (const c of sim.chars) {
    if (c.dead || c.kind !== KIND_PED || !c.ai || c.ai.mode !== 'walk') continue;
    if (Math.abs(c.x - x) > r || Math.abs(c.y - y) > r || Math.abs(c.z - sim.world.ground) > 0.6) continue;
    c.ai.lureT = 2.5; c.ai.lx = x; c.ai.ly = y;
  }
}

/** Back to what they were doing before the fright: their post if they have one, else their walk. */
function calm(c: Char) {
  const a = c.ai;
  a.turn = 0; a.t = 0;
  if (a.post) { a.mode = 'post'; a.backT = 0; return; }
  a.mode = 'walk'; a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0;
}
function flee(sim: Sim, c: Char, x: number, y: number, t: number) {
  const a = c.ai;
  a.mode = 'flee'; a.fx = x; a.fy = y; a.t = t;
}
function fight(c: Char, by: number, t: number) {
  const a = c.ai;
  a.t = Math.max(a.mode === 'fight' ? a.t : 0, t);
  a.mode = 'fight'; a.target = by;
  if (!a.ws) a.ws = newWalk();
}
/** An officer on the beat sees a crime: the culprit is wanted, and this officer is after them. */
function witness(sim: Sim, c: Char, by: number, x: number, y: number) {
  const a = c.ai, p = sim.players[by];
  if (!p || sim.cfg.copCap <= 0) return;
  if (sim.time >= (a.witT ?? 0)) { a.witT = sim.time + 4; p.heat = Math.max(p.heat + 12, 24); }
  a.target = by; a.alertT = 1.5; a.ax = x; a.ay = y;
}

/**
 * Something frightening happened at (x, y): a shot, a blast, a killing. Everybody within r
 * takes it in their own way (see PEOPLE and docs/CITY_LIFE.md part 1.1). by is the player to
 * blame, when there is one: the one who gets reported, shot back at, or chased by an officer.
 */
export function scarePeds(sim: Sim, x: number, y: number, r: number, by = -1) {
  for (const c of sim.chars) {
    if (c.dead || !c.ai || c.kind === KIND_PLAYER) continue;
    if (Math.abs(c.x - x) > r || Math.abs(c.y - y) > r) continue;
    const a = c.ai;
    if (c.kind === KIND_COP) { if (a.beat && by >= 0 && a.target < 0) witness(sim, c, by, x, y); continue; }
    if (a.mode === 'fight' || a.para) continue;
    const d = Math.hypot(c.x - x, c.y - y), tm = PEOPLE[a.role ?? 0].temper;
    if (tm === 'fight' || tm === 'guard') {
      // the armed: they go for whoever is doing the shooting, if it is close enough to be their business
      if (by >= 0 && d < (tm === 'guard' ? 11 : 7)) fight(c, by, 9);
    } else if (tm === 'cower') {
      if (d < 2.5 && a.mode !== 'cower') flee(sim, c, x, y, sim.rng.range(3, 5));
      else if (a.mode !== 'flee') { a.mode = 'cower'; a.fx = x; a.fy = y; a.t = sim.rng.range(3, 6); }
    } else if (tm === 'gawk') {
      if (d < 4) flee(sim, c, x, y, sim.rng.range(2, 4));
      else if (a.mode !== 'flee') { a.mode = 'gawk'; a.fx = x; a.fy = y; a.t = sim.rng.range(4, 7); }
    } else if (tm === 'help') {
      // medics and the like duck for a moment, then go to whoever is down
      if (a.mode !== 'help') { a.mode = 'cower'; a.fx = x; a.fy = y; a.t = 1.2; }
    } else {
      flee(sim, c, x, y, sim.rng.range(4, 7));
      // the ones who report it: the culprit's heat rises as the call goes in
      if (tm === 'report' && by >= 0 && sim.time >= (a.repT ?? 0)) {
        a.repT = sim.time + 12;
        const p = sim.players[by];
        if (p && p.wanted < 2 && sim.cfg.copCap > 0) p.heat += 6;
      }
    }
  }
  for (const car of sim.cars) {
    if (!car.npc || !car.drive || car.cop) continue;
    if (Math.abs(car.x - x) > r * 0.8 || Math.abs(car.y - y) > r * 0.8) continue;
    car.drive.panicT = 5;
  }
}

// ---------------------------------------------------------------- pedestrians
/** Is this spot clear of street props, with room for a person to stand? */
function spotClear(sim: Sim, x: number, y: number, z: number): boolean {
  let clear = true;
  sim.nearProps(x, y, 1.3, p => {
    if (!clear || p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - z) > 0.6) return;
    const def = PROPS[p.type];
    const long = def.box[0] > def.box[2] * 1.4, half = long ? (def.box[0] - def.box[2]) / 2 : 0;
    const ax = Math.cos(p.h), ay = Math.sin(p.h);
    const al = clamp((x - p.x) * ax + (y - p.y) * ay, -half, half);
    if (Math.hypot(x - p.x - ax * al, y - p.y - ay * al) < (long ? def.box[2] / 2 : def.r) + 0.32) clear = false;
  });
  // nor under a car that is standing there
  if (clear) for (const car of sim.cars) {
    if (car.dead || Math.abs(car.x - x) > 2.5 || Math.abs(car.y - y) > 2.5 || Math.abs(car.z - z) > 0.7 || Math.hypot(car.vx, car.vy) > 1.5) continue;
    const def = CARS[car.type], cf = Math.cos(car.h), sf = Math.sin(car.h);
    const lx = (x - car.x) * cf + (y - car.y) * sf, ly = -(x - car.x) * sf + (y - car.y) * cf;
    if (Math.abs(lx) < def.len / 2 + 0.3 && Math.abs(ly) < def.wid / 2 + 0.3) { clear = false; break; }
  }
  return clear;
}
/** Places within a pavement cell a pedestrian might aim for, as offsets from its centre, most central first. */
const SPOTS = [[0, 0], [0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28], [0.28, 0.28], [-0.28, 0.28], [0.28, -0.28], [-0.28, -0.28]];

/**
 * Look a stride or so ahead along the way a pedestrian means to walk, and if a street
 * prop or a standing car is in the way, bend the heading to pass beside it. This is what
 * keeps people from walking into a planter and pushing at it: they see it coming.
 * Returns the heading to use, as a unit vector in out.
 */
const AVOID = { x: 0, y: 0 };
function steerAround(sim: Sim, c: Char, dx: number, dy: number, keepToPavement: boolean, out: { x: number; y: number }) {
  out.x = dx; out.y = dy;
  const LOOK = 1.15;
  // the nearest thing ahead: how far along our line it is, and how far to the side
  let bestAhead = 9, bestLat = 0, bestR = 0, bestX = 0, bestY = 0;
  const consider = (ox: number, oy: number, r: number) => {
    const rx = ox - c.x, ry = oy - c.y;
    const ahead = rx * dx + ry * dy, lat = -rx * dy + ry * dx;
    const R = r + 0.34; // our own half-width plus a little air
    if (ahead < -0.15 || ahead > LOOK + r || Math.abs(lat) >= R) return;
    if (ahead < bestAhead) { bestAhead = ahead; bestLat = lat; bestR = R; bestX = ox; bestY = oy; }
  };
  sim.nearProps(c.x, c.y, 1.6, p => {
    if (p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - c.z) > 0.6) return;
    const def = PROPS[p.type];
    if (def.box[0] > def.box[2] * 1.4) {
      // a long thing (bench, dumpster): the part of it nearest to us
      const half = (def.box[0] - def.box[2]) / 2, ax = Math.cos(p.h), ay = Math.sin(p.h);
      const al = clamp((c.x - p.x) * ax + (c.y - p.y) * ay, -half, half);
      consider(p.x + ax * al, p.y + ay * al, def.box[2] / 2);
      // and its two ends, so we aim to clear the whole of it
      consider(p.x + ax * half, p.y + ay * half, def.box[2] / 2); consider(p.x - ax * half, p.y - ay * half, def.box[2] / 2);
    } else consider(p.x, p.y, def.r);
  });
  for (const car of sim.cars) {
    if (car.dead || Math.abs(car.x - c.x) > 3 || Math.abs(car.y - c.y) > 3 || Math.abs(car.z - c.z) > 0.7) continue;
    if (Math.hypot(car.vx, car.vy) > 1.5) continue; // moving traffic is the crossing logic's business
    const def = CARS[car.type], cf = Math.cos(car.h), sf = Math.sin(car.h);
    const hl = def.len / 2, hw = def.wid / 2;
    // the nearest point of its body, and the two corners at the end nearer to us
    const lx = (c.x - car.x) * cf + (c.y - car.y) * sf, ly = -(c.x - car.x) * sf + (c.y - car.y) * cf;
    const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw);
    consider(car.x + cf * qx - sf * qy, car.y + sf * qx + cf * qy, 0.05);
    const ex = lx >= 0 ? hl : -hl;
    consider(car.x + cf * ex - sf * hw, car.y + sf * ex + cf * hw, 0.05); consider(car.x + cf * ex + sf * hw, car.y + sf * ex - cf * hw, 0.05);
  }
  const a = c.ai;
  if (a.avT > 0) a.avT -= DT;
  if (bestAhead > 8) return;
  // pass on the side it is not on; dead ahead, keep whichever side we last chose, else one fixed per person
  const px = -dy, py = dx; // our left
  let side = a.avT > 0 && a.av ? a.av : Math.abs(bestLat) > 0.06 ? (bestLat > 0 ? -1 : 1) : (c.id & 1 ? 1 : -1);
  if (keepToPavement) {
    // do not step off the kerb to get round it, if the other side stays on the pavement
    // (judged at the spot we would actually pass through: just clear of the thing, on that side of it)
    const ok = (sd: number) => pedWalkable(sim, Math.floor(bestX + px * sd * bestR), Math.floor(bestY + py * sd * bestR));
    if (!ok(side)) { if (ok(-side)) side = -side; else return; }
  }
  a.av = side; a.avT = 0.8;
  // steer harder the nearer it is and the more squarely it blocks us
  const need = (bestR - Math.abs(bestLat) * (Math.sign(bestLat) === -side ? 1 : -1)) / bestR;
  const k = clamp(need, 0.25, 1.6) * clamp(1.5 - bestAhead / LOOK, 0.5, 1.5);
  const nx = dx + px * side * k, ny = dy + py * side * k, nl = Math.hypot(nx, ny) || 1;
  out.x = nx / nl; out.y = ny / nl;
}

function pedAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  if (c.car >= 0) return;
  if (c.burnT > 0) {
    if (sim.tick % 20 === c.id % 20) a.bh = sim.rng.range(-Math.PI, Math.PI);
    c.speed = 2.6;
    inp.mx = Math.cos(a.bh ?? 0); inp.my = Math.sin(a.bh ?? 0);
    return;
  }
  inp.fire = false; inp.face = null; inp.tz = null;
  if (a.para) { paramedicAI(sim, c); return; }
  if (a.mode === 'fight') { fightAI(sim, c); return; }
  if (a.mode === 'help') { helpAI(sim, c); return; }
  if (a.mode === 'cower') {
    // down on the spot, head in hands, until it has been quiet for a while
    a.t -= DT; inp.mx = 0; inp.my = 0;
    if (a.t <= 0) calm(c);
    return;
  }
  if (a.mode === 'gawk') {
    // stand off at a few paces and watch: back away if it comes close
    a.t -= DT;
    const gx = a.fx - c.x, gy = a.fy - c.y, gd = Math.hypot(gx, gy) || 1;
    inp.face = Math.atan2(gy, gx);
    c.speed = 1.8;
    if (gd < 5.5) { steerAround(sim, c, -gx / gd, -gy / gd, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
    if (a.t <= 0) calm(c);
    return;
  }
  if (a.mode === 'flee') {
    a.t -= DT;
    c.speed = 2.4;
    let ang = Math.atan2(c.y - a.fy, c.x - a.fx) + (a.turn ?? 0);
    if (Math.hypot(c.vx, c.vy) < 0.5 && sim.tick % 15 === c.id % 15) a.turn = (a.turn ?? 0) + (sim.rng.chance(0.5) ? 1.1 : -1.1);
    // do not run into water
    const nx = c.x + Math.cos(ang) * 0.7, ny = c.y + Math.sin(ang) * 0.7;
    if (sim.world.matAt(nx, ny, c.z) === Mat.Water) { a.turn = (a.turn ?? 0) + 1.2; ang += 1.2; }
    // nor off the pavement into the path of a moving car: turn along the kerb instead
    else if (pedWalkable(sim, Math.floor(c.x), Math.floor(c.y)) && !pedWalkable(sim, Math.floor(nx), Math.floor(ny)) && carComing(sim, nx, ny, c.z, 7)) { a.turn = (a.turn ?? 0) + (c.id & 1 ? 1.3 : -1.3); ang += c.id & 1 ? 1.3 : -1.3; }
    steerAround(sim, c, Math.cos(ang), Math.sin(ang), false, AVOID);
    inp.mx = AVOID.x; inp.my = AVOID.y;
    if (a.t <= 0) calm(c);
    return;
  }
  c.speed = 0.9 * (a.pace ?? 1);
  if (a.mode === 'post') { postAI(sim, c); return; }
  // called over by a jingle: walk to it and stand about a couple of paces off
  if (a.lureT > 0) {
    a.lureT -= DT;
    const lx = a.lx - c.x, ly = a.ly - c.y, ld = Math.hypot(lx, ly);
    if (ld > 2.2) { steerAround(sim, c, lx / ld, ly / ld, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
    if (a.lureT <= 0) { a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    return;
  }
  // one of a pair: keep at the other's shoulder for as long as they are just walking
  if (a.follow != null) {
    const L = sim.charMap.get(a.follow);
    if (!L || L.dead || !L.ai || L.ai.mode !== 'walk' || Math.hypot(L.x - c.x, L.y - c.y) > 7) { a.dir = L && L.ai ? L.ai.dir ?? a.dir : a.dir; a.follow = null; a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    else {
      const side = c.id & 1 ? 1 : -1, lh = Math.atan2(L.vy, L.vx), mv = Math.hypot(L.vx, L.vy) > 0.2;
      const gx = mv ? L.x - Math.cos(lh) * 0.3 - Math.sin(lh) * 0.42 * side : c.x, gy = mv ? L.y - Math.sin(lh) * 0.3 + Math.cos(lh) * 0.42 * side : c.y;
      const fx = gx - c.x, fy = gy - c.y, fd = Math.hypot(fx, fy);
      if (fd > 1) c.speed *= 1.5;
      if (fd > 0.2) { steerAround(sim, c, fx / fd, fy / fd, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
      return;
    }
  }
  const dx = a.tx - c.x, dy = a.ty - c.y;
  const d = Math.hypot(dx, dy);
  // Move on to the next pavement cell on arriving, on standing still too long, or after
  // three seconds of trying: a lamp post or planter may be sitting right where we were headed,
  // and circling it for ever is how pedestrians used to get stuck.
  a.tt = (a.tt ?? 0) + DT;
  if (d < 0.25 || a.tt > 3 || (a.stall = (a.stall ?? 0) + (Math.hypot(c.vx, c.vy) < 0.2 ? DT : -a.stall)) > 1.5) {
    a.stall = 0; a.tt = 0;
    const cx = Math.floor(c.x), cy = Math.floor(c.y);
    if (a.cross > 0) a.cross--;
    // a neighbouring cell is open if it is pavement and no rail, fence or wall stands on the line between
    const tryDir = (dir: number) => pedWalkable(sim, cx + DIRX[dir], cy + DIRY[dir]) && !sim.world.edgeBlocks(cx + 0.5, cy + 0.5, cx + DIRX[dir] + 0.5, cy + DIRY[dir] + 0.5, c.z, 0);
    let dir = a.dir;
    if (a.cross > 0) { /* keep going straight across the road */ }
    else if (!tryDir(dir) || sim.rng.chance(0.06)) {
      const opts: number[] = [];
      for (const k of [(dir + 1) & 3, (dir + 3) & 3]) if (tryDir(k)) opts.push(k);
      // sometimes cross a road if there is pavement on the far side
      let crossed = false;
      if (!tryDir(dir) && sim.rng.chance(0.35)) {
        for (let k = 1; k <= 6; k++) {
          const xx = cx + DIRX[dir] * k, yy = cy + DIRY[dir] * k;
          if (!sim.world.inb(xx, yy)) break;
          if (pedWalkable(sim, xx, yy)) { if (k > 1 && !carComing(sim, cx + 0.5 + DIRX[dir] * k * 0.5, cy + 0.5 + DIRY[dir] * k * 0.5, c.z, 6 + k)) { a.cross = k; crossed = true; } break; }
          if (sim.world.mat[sim.world.idx(xx, yy, sim.world.ground - 1)] !== Mat.Road || sim.world.shape[sim.world.idx(xx, yy, sim.world.ground)]) break;
        }
      }
      if (!crossed) {
        if (opts.length) dir = sim.rng.pick(opts);
        else if (tryDir((dir + 2) & 3)) dir = (dir + 2) & 3;
        else { inp.mx = 0; inp.my = 0; return; }
      }
    }
    a.dir = dir;
    const px = dir === 0 || dir === 2 ? a.off : 0, py = dir === 1 || dir === 3 ? a.off : 0;
    a.tx = cx + DIRX[dir] + 0.5 + px; a.ty = cy + DIRY[dir] + 0.5 + py;
    // If a planter, bench or lamp post is standing where we were about to aim, aim for a clear
    // part of that cell instead. If the cell has none, it is blocked: turn and try another way.
    if (!spotClear(sim, a.tx, a.ty, c.z)) {
      let found = false;
      for (const sp of SPOTS) {
        const tx = cx + DIRX[dir] + 0.5 + sp[0], ty = cy + DIRY[dir] + 0.5 + sp[1];
        if (spotClear(sim, tx, ty, c.z)) { a.tx = tx; a.ty = ty; found = true; break; }
      }
      if (!found) { a.dir = (dir + (sim.rng.chance(0.5) ? 1 : 3)) & 3; a.tx = cx + 0.5; a.ty = cy + 0.5; }
    }
    return;
  }
  // head for the next cell, bending round anything standing in the way
  // (not on the last half-step: there we just arrive)
  // (looked afresh every third tick, staggered between people; a heading barely changes in between)
  if (d <= 0.45) { inp.mx = dx / d; inp.my = dy / d; a.sx = undefined; }
  else if (a.sx === undefined || (sim.tick + c.id) % 3 === 0) {
    steerAround(sim, c, dx / d, dy / d, !(a.cross > 0), AVOID);
    inp.mx = a.sx = AVOID.x; inp.my = a.sy = AVOID.y;
  } else { inp.mx = a.sx; inp.my = a.sy; }
}

/** Somebody with a spot of their own: stand or sit there, shift about a little, walk back when moved off it. */
function postAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  const d = Math.hypot(a.hx - c.x, a.hy - c.y);
  // those who help: look now and then for somebody lying near who could be brought round
  if (PEOPLE[a.role ?? 0].temper === 'help' && (sim.tick + c.id) % 30 === 0) {
    const o = findBody(sim, c.x, c.y, 11);
    if (o) { o.ai.claim = c.id; a.mode = 'help'; a.pt = o.id; a.t = 0; if (!a.ws) a.ws = newWalk(); return; }
  }
  if (d > (a.back ? 0.2 : 0.6)) {
    a.back = true;
    a.backT = (a.backT ?? 0) + DT;
    // cannot get back to it: this is the spot now
    if (a.backT > 12) { a.hx = c.x; a.hy = c.y; a.backT = 0; a.sit = false; a.towel = 0; }
    if (!a.ws) a.ws = newWalk();
    walkTo(sim, c, a.ws, a.hx, a.hy, c.z);
    return;
  }
  a.back = false; a.backT = 0;
  inp.mx = 0; inp.my = 0; inp.face = a.face;
  // the ones standing shift their feet: a few steps to another spot near where they were put
  const every = a.roam > 2 ? 150 : 420;
  if (!a.sit && (sim.tick + c.id * 37) % every === 0 && sim.rng.chance(0.6)) {
    const x = a.ox + sim.rng.range(-a.roam, a.roam), y = a.oy + sim.rng.range(-a.roam, a.roam);
    if (Math.abs(sim.world.surface(x, y, c.z + 0.6) - c.z) < 0.05 && sim.canStand(x, y, c.z) && sim.spotClear(x, y, c.z, c, 0.45) && sim.world.matAt(x, y, c.z) !== Mat.Road && clearWalk(sim, c.x, c.y, c.z, x, y)) {
      a.hx = x; a.hy = y; a.face = Math.atan2(a.oy - y, a.ox - x) + sim.rng.range(-0.8, 0.8);
    }
  }
}

/** A pedestrian lying dead near here who could still be brought round, and whom nobody is yet seeing to. */
export function findBody(sim: Sim, x: number, y: number, r: number): Char | null {
  let best: Char | null = null, bd = r;
  for (const o of sim.chars) {
    if (!o.dead || o.kind !== KIND_PED || !o.ai || o.ai.gone || o.deadT > 14 || o.deadT < 0.8 || o.ai.noRevive) continue;
    if (o.ai.claim != null) { const h = sim.charMap.get(o.ai.claim); if (h && !h.dead && (h.ai.pt === o.id)) continue; }
    const d = Math.hypot(o.x - x, o.y - y);
    if (d < bd && Math.abs(o.z - sim.world.ground) < 0.6 && sim.world.matAt(o.x, o.y, o.z) !== Mat.Water) { bd = d; best = o; }
  }
  return best;
}

/** Going to somebody who is down, kneeling by them, and bringing them round. */
function helpAI(sim: Sim, c: Char): boolean {
  const a = c.ai, inp = c.input;
  const o = sim.charMap.get(a.pt);
  if (!o || !o.dead || o.deadT > 19) { a.pt = -1; a.kneel = false; if (!a.para) calm(c); return false; }
  const d = Math.hypot(o.x - c.x, o.y - c.y);
  c.speed = 2.5;
  if (d > 0.75) { a.kneel = false; a.t = 0; walkTo(sim, c, a.ws, o.x, o.y, o.z); a.ht = (a.ht ?? 0) + DT; if (a.ht > 14) { o.ai.noRevive = true; a.ht = 0; } return true; }
  inp.mx = 0; inp.my = 0; inp.face = Math.atan2(o.y - c.y, o.x - c.x);
  a.kneel = true; a.t += DT; a.ht = 0;
  if (a.t > 2.2) { sim.revive(o); a.pt = -1; a.kneel = false; a.t = 0; if (!a.para) calm(c); return false; }
  return true;
}

/** The armed ones (toughs, guards) once roused: close to pistol range of the player who started it and shoot. */
function fightAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  a.t -= DT;
  const tp = sim.players[a.target], tc = tp ? sim.playerChar(tp) : null;
  const d = tc ? Math.hypot(tc.x - c.x, tc.y - c.y) : 99;
  if (!tc || tc.dead || tc.arrestT > 0 || a.t <= 0 || d > 17 || (a.post && Math.hypot(a.ox - c.x, a.oy - c.y) > 14)) { a.target = -1; calm(c); return; }
  c.speed = 2.3;
  inp.mx = 0; inp.my = 0;
  const see = Math.abs(tc.z - c.z) < 2.5 && sim.world.los(c.x, c.y, c.z, tc.x, tc.y, tc.z);
  if (see && d < 9) {
    a.t = Math.max(a.t, 4);
    if (sim.tick % 20 === c.id % 20) a.err = sim.rng.range(-0.2, 0.2);
    inp.face = Math.atan2(tc.y - c.y, tc.x - c.x) + (a.err ?? 0);
    inp.tz = tc.z + 0.45; inp.td = d; // up or down at somebody on steps or a roof
    inp.fire = (sim.tick + c.id * 7) % 48 < 3;
    if (d > 5.5 && !a.post) walkTo(sim, c, a.ws, tc.x, tc.y, tc.z);
    else if (d < 2.6) { inp.mx = -(tc.x - c.x) / d * 0.7; inp.my = -(tc.y - c.y) / d * 0.7; }
  } else if (!a.post || Math.hypot(a.ox - tc.x, a.oy - tc.y) < 10) walkTo(sim, c, a.ws, tc.x, tc.y, tc.z);
}

/** Hurt by somebody: the armed turn on them, the rest run. */
export function pedHurt(sim: Sim, c: Char, by: number) {
  const a = c.ai;
  if (!a) return;
  if (c.kind === KIND_COP) { if (a.beat && by >= 0) witness(sim, c, by, c.x, c.y); return; }
  if (a.para) return;
  if (PEOPLE[a.role ?? 0].armed && by >= 0) { fight(c, by, 12); return; }
  if (a.mode !== 'flee') flee(sim, c, c.x - Math.cos(c.h), c.y - Math.sin(c.h), 6);
}

/** An officer with nobody to chase walks a beat round the station. */
function beatAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input, G = sim.world.ground;
  if (sim.nearestAnchorDist(c.x, c.y) > 50 + (sim.cfg.viewRange - 19)) { a.gone = true; sim.removeChar(c); return; }
  c.speed = 0.9;
  if (a.alertT > 0) { a.alertT -= DT; inp.face = Math.atan2(a.ay - c.y, a.ax - c.x); return; }
  const d = Math.hypot(a.wx - c.x, a.wy - c.y);
  // a pause at each end of a stretch, then off to another spot within a street or so of the station
  if (d < 0.4) { if (a.pause == null) a.pause = sim.rng.range(1, 3.5); a.pause -= DT; if (a.pause > 0) return; }
  else if ((a.wt += DT) < 12) { walkTo(sim, c, a.walk, a.wx, a.wy, G); return; }
  a.pause = null; a.wt = 0;
  for (let tries = 0; tries < 5; tries++) {
    const x = Math.floor(a.hx + sim.rng.range(-8, 8)) + 0.5, y = Math.floor(a.hy + sim.rng.range(-8, 8)) + 0.5;
    if (!pedWalkable(sim, Math.floor(x), Math.floor(y)) || !sim.spotClear(x, y, G)) continue;
    a.wx = x; a.wy = y;
    return;
  }
}

// ---------------------------------------------------------------- ambulances and fire engines
/**
 * Put an ambulance or a fire engine on the road to (tx, ty). It starts by the nearest
 * hospital or fire station when that is near enough to arrive in time and nobody is looking
 * at it; otherwise it is a unit that was already out, a few streets away.
 */
function spawnService(sim: Sim, kind: 'amb' | 'fire', tx: number, ty: number): boolean {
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
  const car = sim.addCar(kind === 'amb' ? CAR_AMBULANCE : CAR_FIRE, at.x, at.y, sim.world.surface(at.x, at.y, at.z + 0.6), DIRH[at.seg.dir]);
  car.npc = true; car.drive = newDrive(at.seg.id); car.siren = true;
  car.svc = { kind, state: 'drive', tx, ty, crew: kind === 'amb' ? 2 : 0, out: [], t: 0, idle: 0 };
  return true;
}

/** Something a fire engine would turn its hose on, near a spot: a car on fire, a wreck still smoking, flames on the ground. */
function findFire(sim: Sim, x: number, y: number, r: number): { x: number; y: number; z: number } | null {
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
function dispatch(sim: Sim) {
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

function svcCarAI(sim: Sim, car: Car) {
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
function paramedicAI(sim: Sim, c: Char) {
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

// ---------------------------------------------------------------- police
function spawnCopCar(sim: Sim, target: Char, swat: boolean): boolean {
  const g = sim.map.lanes;
  if (!g.segs.length) return false;
  const hc = sim.humanChar();
  for (let tries = 0; tries < 30; tries++) {
    const p = g.randomPoint(sim.rng);
    const { x, y } = p;
    const d = Math.hypot(target.x - x, target.y - y);
    if (d < 16 || d > 30) continue;
    if (hc && Math.hypot(hc.x - x, hc.y - y) < sim.cfg.viewRange - 2) continue;
    let ok = true;
    for (const o of sim.cars) if (!o.dead && Math.abs(o.x - x) < 3 && Math.abs(o.y - y) < 3 && Math.abs(o.z - p.z) < 1.5) { ok = false; break; }
    if (!ok) continue;
    // at one and two stars, one response in three is an officer on a motorbike
    const tp = sim.players[target.player];
    const bike = !swat && tp && tp.wanted <= 2 && sim.rng.chance(0.33);
    const car = sim.addCar(swat ? CAR_SWAT : bike ? CAR_POLICEBIKE : CAR_COP, x, y, sim.world.surface(x, y, p.z + 0.6), DIRH[p.seg.dir]);
    car.npc = true; car.drive = newDrive(p.seg.id); car.siren = true;
    car.cop = { target: target.player, state: 'drive', crew: swat ? 4 : bike ? 1 : 2, out: [], t: 0 };
    return true;
  }
  return false;
}

function copManager(sim: Sim) {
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

function copCarAI(sim: Sim, car: Car) {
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

function copAI(sim: Sim, c: Char) {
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
      if ((sim.tick + c.id) % 30 === 0) for (const p of sim.players) { const o = p.wanted > 0 ? sim.playerChar(p) : null; if (o && Math.hypot(o.x - c.x, o.y - c.y) < 11 && sim.world.los(c.x, c.y, c.z, o.x, o.y, o.z)) { a.target = p.idx; break; } }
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
    if (Math.hypot(tcar.vx, tcar.vy) < (tcar.type === CAR_TANK ? 3.2 : 2) && sim.distToCar(tcar, c.x, c.y) < 0.6 && Math.abs(tcar.z - c.z) < 0.7) {
      a.bustT += DT;
      if (a.bustT > 0.7) { a.bustT = 0; sim.bust(tp!, c.id); return; }
    } else a.bustT = Math.max(0, a.bustT - DT);
    walkTo(sim, c, a.walk, tcar.x, tcar.y, tcar.z);
    return;
  }
  if (d < 0.7 && Math.abs(tc.z - c.z) < 0.6) {
    a.bustT += DT;
    if (a.bustT > 0.75) { a.bustT = 0; sim.bust(tp!, c.id); return; }
  } else a.bustT = Math.max(0, a.bustT - DT);
  const shoot = tp!.wanted >= 2 && d < 8 && sim.world.los(c.x, c.y, c.z, tc.x, tc.y, tc.z);
  if (shoot) {
    if (sim.tick % 20 === c.id % 20) a.err = sim.rng.range(-0.16, 0.16);
    inp.face = Math.atan2(tc.y - c.y, tc.x - c.x) + a.err;
    const cyc = (sim.tick + c.id * 7) % (c.swat ? 50 : 55);
    inp.fire = c.swat ? cyc < 16 : cyc < 2;
    if (d > 3.5) walkTo(sim, c, a.walk, tc.x, tc.y, tc.z);
  } else walkTo(sim, c, a.walk, tc.x, tc.y, tc.z);
}

// ---------------------------------------------------------------- main AI step
export function aiStep(sim: Sim) {
  if (sim.tick % 20 === 0) populate(sim);
  if (sim.tick % 30 === 7 && sim.cfg.copCap > 0) copManager(sim);
  if (sim.tick % 40 === 11) dispatch(sim);
  for (const car of sim.cars) {
    if (car.dead || !car.npc || !car.drive || car.sinkT > 0) continue;
    if (car.cop) copCarAI(sim, car);
    else if (car.svc) svcCarAI(sim, car);
    else {
      const def = CARS[car.type];
      if (car.hp < def.hp * 0.3 || car.fireT >= 0 || car.drive.fails > 5) {
        // driver bails out of a wrecked car, or gives up on one that is hopelessly stuck
        car.npc = false; car.drive = null;
        const ped = sim.addChar(KIND_PED, car.x, car.y, car.z);
        sim.placeBeside(ped, car);
        ped.color = 0x9aa5b1; ped.speed = 2.4;
        ped.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0, tx: car.x, ty: car.y, cross: 0 };
        continue;
      }
      driveStep(sim, car, car.drive, car.drive.panicT > 0 ? def.max * 0.85 : Math.min(def.max * 0.62, 5.6), true);
    }
  }
  for (const c of sim.chars) {
    if (c.dead) continue;
    if (c.kind === KIND_PED) pedAI(sim, c);
    else if (c.kind === KIND_COP) copAI(sim, c);
  }
}
