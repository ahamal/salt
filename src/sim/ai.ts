// City life: lane-following traffic, pedestrians, police response, and the
// shared driving / walking helpers that bots also use.
import type { Sim } from './sim';
import { Mat, Shape, Edge, DIRX, DIRY, DIRH } from './world';
import { STEP, CLIMB } from './nav';
import { LaneSeg, Junction, lightGreen, TURN_STRAIGHT, TURN_U } from './lanes';
import { angDiff, clamp } from './rng';
import { DT, CARS, CAR_COP, CAR_SWAT, Car, Char, Drive, KIND_PED, KIND_COP, KIND_PLAYER, Wp, P3, PROPS, PropT, CAR_TANK, CAR_POLICEBIKE, TRAFFIC, pickMix } from './defs';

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
    st.path = sim.nav.findPath(c.x, c.y, c.z, tx, ty, tz, 2500);
    sim.nav.jumps = true;
    st.pi = 0; st.rp = 0.7 + sim.rng.next() * 0.5; st.gx = tx; st.gy = ty;
  }
  const path = st.path;
  if (!path) { inp.mx = 0; inp.my = 0; return; }
  while (st.pi < path.length && Math.hypot(path[st.pi].x - c.x, path[st.pi].y - c.y) < 0.3) st.pi++;
  // cut corners: head for a later point when there is a clear straight walk to it
  if (st.pi + 1 < path.length && sim.tick % 4 === c.id % 4) {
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
    const c = sim.addChar(KIND_PED, x, y, w.ground);
    c.color = SHIRTS[sim.rng.int(0, SHIRTS.length - 1)];
    c.ai = { mode: 'walk', dir: sim.rng.int(0, 3), tx: x, ty: y, t: 0, fx: 0, fy: 0, off: sim.rng.range(-0.3, 0.3), skin: PED_COLORS[sim.rng.int(0, 4)], cross: 0 };
    c.h = DIRH[c.ai.dir];
    return true;
  }
  return false;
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
}

function populate(sim: Sim) {
  let traffic = 0, peds = 0;
  for (const car of sim.cars) {
    if (car.dead) continue;
    const d = sim.nearestAnchorDist(car.x, car.y);
    if (car.npc && !(car.cop && car.cop.target >= 0)) {
      if (d > 38 + (sim.cfg.viewRange - 19) || (car.drive && car.drive.fails > 3 && d > 15)) { sim.removeCar(car); continue; }
      traffic++;
    } else if (car.driver < 0 && car.spot < 0 && !car.npc) {
      car.idleT += 20 * DT;
      if (d > 40 || (car.idleT > 45 && d > 18)) sim.removeCar(car);
    }
  }
  for (const c of sim.chars) {
    if (c.dead || c.kind !== KIND_PED) continue;
    if (sim.nearestAnchorDist(c.x, c.y) > 34 + (sim.cfg.viewRange - 19)) { sim.removeChar(c); continue; }
    peds++;
  }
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

export function scarePeds(sim: Sim, x: number, y: number, r: number) {
  for (const c of sim.chars) {
    if (c.dead || c.kind !== KIND_PED || !c.ai) continue;
    if (Math.abs(c.x - x) > r || Math.abs(c.y - y) > r) continue;
    c.ai.mode = 'flee'; c.ai.fx = x; c.ai.fy = y; c.ai.t = sim.rng.range(4, 7);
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
    if (a.t <= 0) { a.mode = 'walk'; a.turn = 0; a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    return;
  }
  c.speed = 0.9;
  // called over by a jingle: walk to it and stand about a couple of paces off
  if (a.lureT > 0) {
    a.lureT -= DT;
    const lx = a.lx - c.x, ly = a.ly - c.y, ld = Math.hypot(lx, ly);
    if (ld > 2.2) { steerAround(sim, c, lx / ld, ly / ld, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
    if (a.lureT <= 0) { a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    return;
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
    if (tcar && ((tcar.type === CAR_TANK && dist < 7) || (sim.flying(tc) && dist < 9)) && cs.crew > 0) { cs.state = 'stop'; return; }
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
  if (tcar && sim.flying(tc)) {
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
  for (const car of sim.cars) {
    if (car.dead || !car.npc || !car.drive || car.sinkT > 0) continue;
    if (car.cop) copCarAI(sim, car);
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
