// Lane driving: following the lane graph, routes, junctions, overtaking and getting unstuck. Traffic, police, services and bots all drive with it.
import type { Sim } from '../sim';
import { DIRX, DIRY } from '../world';
import { LaneSeg, LanePt, Junction, lightGreen, sigDir, TURN_STRAIGHT, TURN_U } from '../lanes';

const LP: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
import { angDiff, clamp } from '../rng';
import { DT, Car, Drive } from '../defs';
import { CARS } from '../data/vehicles';
import { NEAR_C, NEAR_V, clearWalk } from './walk';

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

export function chooseConnector(sim: Sim, d: Drive, seg: LaneSeg): number {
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
export function junctionBusy(sim: Sim, j: Junction, self: Car): boolean {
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
    if (seg.pts) {
      g.pointAt(seg, along + look, LP);
      tx = LP.x; ty = LP.y;
      // a bend is taken at a speed that suits how tight it is: by how far the lane swings over the next four blocks
      const h0 = g.headingAt(seg, along), swing = Math.abs(angDiff(g.headingAt(seg, Math.min(seg.len, along + 4)), h0));
      if (swing > 0.05) vt = Math.min(vt, Math.max(3, Math.sqrt(16 / swing)));
    } else { tx = seg.ax + DIRX[seg.dir] * (along + look); ty = seg.ay + DIRY[seg.dir] * (along + look); }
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
          if (atLine && j.signal && !lightGreen(sim.time, j.phase, sigDir(seg))) vt = 0;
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
  const bentLane = d.conn < 0 && seg && seg.pts && d.mode === 'lane' ? seg : null;
  const myAlong = bentLane ? g.along(bentLane, car.x, car.y) : 0;
  const nv = sim.carsNear(car.x, car.y, probe + 2.5, NEAR_V);
  for (let q = 0; q < nv; q++) {
    const o = NEAR_V[q];
    if (o === car || o.dead || Math.abs(o.z - car.z) > 0.8) continue;
    const dx = o.x - car.x, dy = o.y - car.y;
    const od = CARS[o.type];
    if (bentLane) {
      // On a bend the car ahead in the next lane lies across this one's nose. What is in the way
      // is what is on this lane's own line ahead, measured along the lane.
      const ahead = g.along(bentLane, o.x, o.y) - myAlong;
      if (ahead < 0.3 || ahead > probe + od.len / 2) continue;
      // (in the way if this car would touch it going by: their half widths together, less a little for a near miss)
      if (Math.abs(g.lateral(bentLane, o.x, o.y)) < (def.wid + od.wid) / 2 - 0.06) { blocked = true; break; }
      continue;
    }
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
