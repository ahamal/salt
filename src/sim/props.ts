// Street props: the grid they are kept in, knocking them over, pushing them about, and what they do to people and cars.
import { Mat, Shape, MOVER_CAR } from './world';
import { clamp } from './rng';
import { DT, Char, Car, Prop } from './defs';
import { CARS } from './data/vehicles';
import { PROPS, PropT, PC_BREAK, PC_PUSH, PC_VOLATILE } from './data/props';
import type { Sim } from './sim';
import { CHAR_R } from './tuning';
import { damageCar, explode } from './damage';
import { carCircles, driverPlayer, shiftCar } from './driving';
import { canMove, slideRound } from './onfoot';

// ---------------------------------------------------------------- props
export function bucket(sim: Sim, p: Prop) {
  const cell = Math.floor(p.y) * sim.world.w + Math.floor(p.x);
  if (cell === p.cell) return;
  if (!sim.propCount.length) sim.propCount = new Uint8Array(sim.world.w * sim.world.h);
  if (p.cell >= 0) { const a = sim.propGrid.get(p.cell); if (a) { const i = a.indexOf(p); if (i >= 0) { a.splice(i, 1); sim.propCount[p.cell] = Math.min(255, a.length); } } }
  p.cell = cell;
  const b = sim.propGrid.get(cell);
  if (b) b.push(p); else sim.propGrid.set(cell, [p]);
  sim.propCount[cell] = Math.min(255, b ? b.length : 1);
}

/** Call f for every prop whose cell is within `reach` cells of a point. */
export function nearProps(sim: Sim, x: number, y: number, reach: number, f: (p: Prop) => void) {
  const cx = Math.floor(x), cy = Math.floor(y), r = Math.ceil(reach), W = sim.world.w;
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++) {
      if (!sim.propCount[yy * W + xx]) continue;
      const a = sim.propGrid.get(yy * W + xx);
      if (a) for (let i = a.length - 1; i >= 0; i--) f(a[i]);
    }
}

export function breakProp(sim: Sim, p: Prop, by: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  if (p.st !== 0) return;
  const def = PROPS[p.type];
  if (def.cls === PC_VOLATILE) { if (p.fuse <= 0) { p.fuse = 0.05; p.by = by; } return; }
  p.st = 1; p.t = 90; p.vx = 0; p.vy = 0;
  sim.events.push({ t: 'prop', id: p.id, st: 1, x: p.x, y: p.y, z: p.z });
  if (p.type === PropT.Hydrant) sim.events.push({ t: 'splash', x: p.x, y: p.y, z: p.z });
}

const PG = { gx: 0, gy: 0 };
/** Loose props roll down sloping ground steeper than this. */
export const ROLL_GRADE = 0.3;

export function updateProps(sim: Sim) {
  const w = sim.world;
  for (const p of sim.props) {
    if (p.st === 0 && p.fuse > 0) {
      p.fuse -= DT;
      if (p.fuse <= 0) {
        p.st = 2; p.t = 120;
        sim.events.push({ t: 'prop', id: p.id, st: 2, x: p.x, y: p.y, z: p.z });
        explode(sim, p.x, p.y, p.z + 0.3, 2.2, 110, p.by, 'mine');
      }
      continue;
    }
    if (p.st === 0 && (p.vx !== 0 || p.vy !== 0 || p.vz !== 0)) {
      const nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
      const zt = p.z + 0.4, pr = Math.min(PROPS[p.type].r, 0.45);
      // its whole round body against the world, not just its middle, so it stops at a wall instead of half inside it
      if (!roundBlocked(sim, nx, p.y, pr, zt, p.x, p.y) && !w.edgeBlocks(p.x, p.y, nx, p.y, p.z, MOVER_CAR)) p.x = nx; else p.vx *= -0.3;
      if (!roundBlocked(sim, p.x, ny, pr, zt, p.x, p.y) && !w.edgeBlocks(p.x, p.y, p.x, ny, p.z, MOVER_CAR)) p.y = ny; else p.vy *= -0.3;
      const g = w.surface(p.x, p.y, zt);
      // on sloping ground it rides up with the surface, and anything round or loose runs downhill
      if ((w.corner || w.sN) && w.hitSloped() && p.vz <= 0 && p.z <= g + 0.01) {
        if (g > p.z) p.z = g;
        const gr = w.gradAt(p.x, p.y, zt, PG);
        if (gr > ROLL_GRADE) { p.vx -= PG.gx * 7.5 * DT; p.vy -= PG.gy * 7.5 * DT; }
      }
      // thrown, or off a ledge: it flies and comes down
      const air = p.z > g + 0.01 || p.vz > 0;
      if (air) {
        p.vz -= 15 * DT; p.z += p.vz * DT;
        if (p.z <= g) { p.z = g; if (p.vz < -5) sim.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: 3 }); p.vz = 0; }
      }
      if (w.hitMat === Mat.Water && p.z <= g + 0.01) { p.st = 2; p.t = 120; sim.events.push({ t: 'prop', id: p.id, st: 2, x: p.x, y: p.y, z: p.z }); sim.events.push({ t: 'splash', x: p.x, y: p.y, z: p.z }); continue; }
      const k = Math.exp(-(air ? 0.3 : 3.2) * DT);
      p.vx *= k; p.vy *= k;
      if (!air && Math.abs(p.vx) + Math.abs(p.vy) < 0.05) { p.vx = 0; p.vy = 0; }
      p.moved = true;
      bucket(sim, p);
    } else if ((w.corner || w.sN) && p.st === 0 && (sim.tick + p.id) % 30 === 0 && PROPS[p.type].cls >= PC_PUSH) {
      // standing still on a slope: a barrel or a crate does not stay put on a steep one
      const gr = w.gradAt(p.x, p.y, p.z + 0.4, PG);
      if (gr > ROLL_GRADE && w.hitSloped()) { p.vx = -PG.gx / gr * 0.3; p.vy = -PG.gy / gr * 0.3; }
    }
  }
  // put broken things back once nobody is around to see it
  if (sim.tick % 120 === 0) {
    for (const p of sim.props) {
      if (p.st === 0) continue;
      p.t -= 2;
      if (p.t > 0 || sim.nearestAnchorDist(p.hx, p.hy) < 22) continue;
      p.st = 0; p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; p.vz = 0; p.fuse = 0; p.moved = true;
      bucket(sim, p);
      sim.events.push({ t: 'prop', id: p.id, st: 0, x: p.x, y: p.y, z: p.z });
    }
  }
}

/**
 * Would a round body of radius r at (x, y) be in a wall? A cell is a wall where its surface
 * is above zt. Cells it already overlaps where it is now (fx, fy) do not count, so a body
 * that has ended up touching one can always move away.
 */
export function roundBlocked(sim: Sim, x: number, y: number, r: number, zt: number, fx: number, fy: number): boolean {
  const w = sim.world;
  const gx0 = Math.floor(x - r), gx1 = Math.floor(x + r), gy0 = Math.floor(y - r), gy1 = Math.floor(y + r);
  for (let cy = gy0; cy <= gy1; cy++)
    for (let cx = gx0; cx <= gx1; cx++) {
      const qx = x < cx ? cx : x > cx + 1 ? cx + 1 : x, qy = y < cy ? cy : y > cy + 1 ? cy + 1 : y;
      const d1 = Math.hypot(x - qx, y - qy);
      if (d1 >= r - 1e-4) continue;
      if (w.surface(qx + (cx + 0.5 - qx) * 0.02, qy + (cy + 0.5 - qy) * 0.02, zt) <= zt) continue;
      const px = fx < cx ? cx : fx > cx + 1 ? cx + 1 : fx, py = fy < cy ? cy : fy > cy + 1 ? cy + 1 : fy;
      if (d1 < Math.hypot(fx - px, fy - py) - 1e-7) return true;
    }
  return false;
}

/** Cars against props: solid ones stop the car, light ones break or get shoved. */
export function carProps(sim: Sim, car: Car) {
  const def = CARS[car.type];
  const rc = def.wid / 2;
  const n = carCircles(sim, car, car.x, car.y, car.h, sim.circ);
  const by = driverPlayer(sim, car);
  nearProps(sim, car.x, car.y, def.len / 2 + 1, p => {
    if (p.st !== 0 || p.z - car.z > 0.6 || car.z - p.z > 0.9) return;
    const pd = PROPS[p.type];
    for (let i = 0; i < n; i++) {
      const ex = p.x - sim.circ[i * 2], ey = p.y - sim.circ[i * 2 + 1];
      const d = Math.hypot(ex, ey);
      const o = rc + pd.r - d;
      if (o <= 0) continue;
      const nx = d > 1e-4 ? ex / d : 1, ny = d > 1e-4 ? ey / d : 0;
      const vn = car.vx * nx + car.vy * ny; // speed into the prop
      const sp = Math.hypot(car.vx, car.vy);
      if (pd.cls === PC_VOLATILE && sp >= pd.breakAt) { breakProp(sim, p, by); return; }
      if ((pd.cls === PC_BREAK || p.type === PropT.Crate) && sp >= pd.breakAt) {
        breakProp(sim, p, by);
        car.vx *= 1 - pd.slow; car.vy *= 1 - pd.slow;
        damageCar(sim, car, pd.dmg, -1, true);
        sim.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: 3 });
        return;
      }
      if (pd.cls === PC_PUSH || pd.cls === PC_VOLATILE) {
        // shove it: the prop takes the car's speed along the contact, the car loses a share by mass
        const share = pd.mass / (def.mass + pd.mass);
        if (vn > 0) { p.vx += nx * vn * (1 - share) * 1.3; p.vy += ny * vn * (1 - share) * 1.3; car.vx -= nx * vn * share * 1.2; car.vy -= ny * vn * share * 1.2; }
        p.x += nx * o; p.y += ny * o; p.moved = true;
        bucket(sim, p);
        return;
      }
      // solid, or a breakable hit too slowly: the car stops against it
      const px = car.x - nx * o, py = car.y - ny * o;
      shiftCar(sim, car, px, py);
      if (vn > 0) {
        car.vx -= nx * vn * 1.25; car.vy -= ny * vn * 1.25;
        if (vn > 2.8) { damageCar(sim, car, Math.pow(vn - 2.8, 1.3) * 3.5, -1, true); sim.events.push({ t: 'crash', x: p.x, y: p.y, z: p.z, v: vn }); }
      }
      return;
    }
  });
}

/** Characters cannot walk through intact props (cones aside). */
export function charProps(sim: Sim, c: Char) {
  if (sim.props.length === 0) return;
  nearProps(sim, c.x, c.y, 1.3, p => {
    if (p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - c.z) > 0.6) return;
    // long things (a bench, a dumpster) are a rounded bar along their length, not a ball
    const def = PROPS[p.type];
    const long = def.box[0] > def.box[2] * 1.4;
    const half = long ? (def.box[0] - def.box[2]) / 2 : 0;
    const r = (long ? def.box[2] / 2 : def.r) + CHAR_R;
    const ax = Math.cos(p.h), ay = Math.sin(p.h);
    const along = clamp((c.x - p.x) * ax + (c.y - p.y) * ay, -half, half);
    const qx = p.x + ax * along, qy = p.y + ay * along;
    const ex = c.x - qx, ey = c.y - qy;
    const d = Math.hypot(ex, ey);
    if (d >= r || d < 1e-4) return;
    const nx = ex / d, ny = ey / d;
    const px = qx + nx * r, py = qy + ny * r;
    if (canMove(sim, c, px, py)) { c.x = px; c.y = py; }
    // (no room to be put outside it, a wall being in the way: then this step is not taken at all. Without this a body
    //  stayed where it had got to, inside the prop, and could work its way down a gap far narrower than itself)
    else { const bx = c.x - c.vx * DT, by = c.y - c.vy * DT; if (canMove(sim, c, bx, by)) { c.x = bx; c.y = by; } }
    // pushing straight at it gets you nowhere, so slide round
    slideRound(sim, c, nx, ny);
  });
}
