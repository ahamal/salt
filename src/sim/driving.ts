// Vehicles on the ground: driving, the body against the world (docs/archive/PHYSICS.md), crashes into each other and into people, glass, the body shop.
import { Mat, Shape, Edge, gripOf, DIRH, MOVER_CAR, isRamp, rampDir } from './world';
import { boxVsTri, boxVsPoly, diagTri } from './collide';
import { solidTop } from './world';
import { angDiff, clamp } from './rng';
import { DT, Char, Car, KIND_COP, KIND_PLAYER } from './defs';
import { CAR_ICECREAM } from './data/vehicles';
import { CARS, CAR_TANK, CarDef } from './data/vehicles';
import { lurePeds } from './ai/people';
import { boxVsRect, OPEN_N, OPEN_E, OPEN_S, OPEN_W } from './collide';
import type { Sim } from './sim';
import { BOX_HIT, CAR_GRAVITY, GRIP_HOLD, REAR_AXLE, TURN_SCRUB, CAR_ROUND, CAR_STEP, CHAR_R, CORNER, MAX_GRADE_CAR, SLOPE_SUB, LAND_PITCH, LAND_ROLL, OVER, RAM_SELF, ROOF_BASE, ROOF_FIRE, ROOF_STEP, SPIN_DAMP, SPIN_GAIN, SPIN_MAX, SPIN_MIN, SPIN_RAMP, TURRET_RATE, WRIGGLE, roundBoxOverlap, wrapPi } from './tuning';
import { creditWreck, damageCar, explodeCar, hurt, shedStar, spill } from './damage';
import { updateHeli } from './heli';
import { canMove, slideRound } from './onfoot';
import { carProps } from './props';

// ---------------------------------------------------------------- car physics
export function carCircles(sim: Sim, car: Car, x: number, y: number, h: number, out: Float32Array): number {
  const def = CARS[car.type];
  const r = def.wid / 2;
  const span = def.len / 2 - r;
  const n = def.len > 2.4 ? 4 : 3;
  const fx = Math.cos(h), fy = Math.sin(h);
  for (let i = 0; i < n; i++) {
    const o = -span + (2 * span * i) / (n - 1);
    out[i * 2] = x + fx * o;
    out[i * 2 + 1] = y + fy * o;
  }
  return n;
}

/**
 * What one cell is to the car being tested. A car's wheels climb a step of CAR_STEP, so a
 * cell is a wall where it stands more than that above the ground the car is on beside it
 * (not above the car's own middle: a car on a kerb or a ramp must not see a wall as a step).
 */
export function cellState(sim: Sim, cx: number, cy: number): number {
  const lx = cx - sim.cgx, ly = cy - sim.cgy;
  if (lx < 0 || ly < 0 || lx >= sim.cw || ly >= sim.chh) return 1;
  const i = ly * sim.cw + lx;
  let st = sim.cState[i];
  if (st) return st;
  const w = sim.world, z = sim.cZ;
  // the ground the car stands on next to sim cell: under the nearest point of its centreline
  let ref = z;
  if (!sim.cFlat && !sim.cAir) {
    const t = clamp((cx + 0.5 - sim.cRx) * sim.cUx + (cy + 0.5 - sim.cRy) * sim.cUy, 0, sim.cSpan);
    const px = sim.cRx + sim.cUx * t, py = sim.cRy + sim.cUy * t;
    const g = w.stackTop(px, py, z + sim.cStep);
    const sloped = sim.cSlope || isRamp(w.hitShape) || w.hitShape === Shape.Slope;
    // Higher ground under that part of the car (a kerb it is mounting, a slope it is climbing)
    // is what that part stands on. Lower ground counts only on a slope: off a ledge the body
    // overhangs, rigid, at the height of its middle.
    if (g > z) { if (g <= z + sim.cStep + Math.abs(t - sim.cSpan / 2) * 1.05) ref = g; }
    else if (sloped) ref = g;
  }
  const lim = ref + sim.cStep;
  if (w.corner || w.diag) {
    const sp = special(sim, cx, cy, ref, lim);
    if (sp) { sim.cState[i] = sp; return sp; }
  }
  const top = w.stackTop(cx + 0.5, cy + 0.5, lim);
  const sh = w.hitShape, l = w.hitL;
  if (l < 0 || !isRamp(sh)) st = top > lim + 1e-4 ? 2 : 1;
  else {
    // a slope: solid from where it passes the limit to its high end
    const full = sh <= Shape.RampW || sh >= Shape.StairN, lo = l + (full || sh <= Shape.LoW ? 0 : 0.5), k = full ? 1 : 0.5;
    const tc = (lim - lo) / k;
    if (tc >= 1 - 1e-4) st = 1;
    else if (tc <= 0) st = 2;
    else {
      st = 3;
      const d = rampDir(sh), j = i * 4;
      sim.cRect[j] = d === 1 ? cx + tc : cx; sim.cRect[j + 1] = d === 2 ? cy + tc : cy;
      sim.cRect[j + 2] = d === 3 ? cx + 1 - tc : cx + 1; sim.cRect[j + 3] = d === 0 ? cy + 1 - tc : cy + 1;
    }
  }
  sim.cState[i] = st;
  return st;
}

/**
 * A cell of sloping ground or a diagonal wall, as the car being tested meets it; 0 if the cell
 * is neither. Sloping ground is split into SLOPE_SUB x SLOPE_SUB patches, and a patch is wall
 * where it rises above what the wheels can mount, or is too steep to drive on and stands above
 * the car's own ground (state 4, with the patches in cMask). A diagonal wall is state 5.
 */
function special(sim: Sim, cx: number, cy: number, ref: number, lim: number): number {
  const w = sim.world;
  if (cx < 0 || cy < 0 || cx >= w.w || cy >= w.h) return 0;
  const i = (cy - sim.cgy) * sim.cw + (cx - sim.cgx);
  const l0 = Math.max(0, Math.floor(ref) - 1), l1 = Math.min(w.lv - 1, Math.floor(lim) + 1);
  let slope = false;
  for (let l = l0; l <= l1; l++) {
    const s = w.shape[w.idx(cx, cy, l)];
    if (s === Shape.Slope) slope = true;
    // a diagonal wall counts where it stands across the height of the body's lower edge
    else if (s >= Shape.DiagNW && l + 1 > lim + 1e-4 && l <= Math.floor(lim)) { sim.cRect[i * 4] = s; return 5; }
  }
  if (!slope) return 0;
  const N = SLOPE_SUB, L = sim.cLat;
  for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) L[j * (N + 1) + k] = w.stackTop(cx + Math.min(0.999, Math.max(0.001, k / N)), cy + Math.min(0.999, Math.max(0.001, j / N)), lim);
  let mask = 0;
  for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const a = L[j * (N + 1) + k], b = L[j * (N + 1) + k + 1], c = L[(j + 1) * (N + 1) + k + 1], d = L[(j + 1) * (N + 1) + k];
    const hi = Math.max(a, b, c, d);
    let wall = hi > lim + 1e-4;
    if (!wall && hi > ref + 0.05) {
      const gx = (b + c - a - d) * 0.5 * N, gy = (c + d - a - b) * 0.5 * N;
      wall = gx * gx + gy * gy > MAX_GRADE_CAR * MAX_GRADE_CAR;
    }
    if (wall) mask |= 1 << (j * N + k);
  }
  if (!mask) return 1;
  if (mask === (1 << (N * N)) - 1) return 2;
  sim.cMask[i] = mask;
  return 4;
}
/** Is patch (k, j) of cell (cx, cy) wall? Any cell, in any state. */
function patchWall(sim: Sim, cx: number, cy: number, k: number, j: number): boolean {
  const st = cellState(sim, cx, cy);
  if (st === 2) return true;
  if (st !== 4) return false;
  return (sim.cMask[(cy - sim.cgy) * sim.cw + (cx - sim.cgx)] & (1 << (j * SLOPE_SUB + k))) !== 0;
}
const TRI = new Float32Array(6);
/**
 * Is cell (cx, cy) wall all along its side d (0 N, 1 E, 2 S, 3 W)? Then whatever stands
 * against that side has no open face there. A full wall is; so is a diagonal wall on the
 * two sides its solid half reaches.
 */
function backs(sim: Sim, cx: number, cy: number, d: number): boolean {
  const st = cellState(sim, cx, cy);
  if (st === 2) return true;
  if (st !== 5) return false;
  const kd = sim.cRect[((cy - sim.cgy) * sim.cw + (cx - sim.cgx)) * 4] - Shape.DiagNW;
  return d === (kd < 2 ? 0 : 2) || d === (kd === 0 || kd === 3 ? 3 : 1);
}

/**
 * The deepest contact between a car, at its present pose, and the solid world. Returns how
 * deep (0 if it touches nothing) and leaves the contact in cHit. Rails and light fences in
 * the way are broken when breakSp is 6 or more, and counted in cBroke.
 */
export function carContact(sim: Sim, car: Car, breakSp: number): number {
  const def = CARS[car.type], w = sim.world;
  const r = Math.min(CAR_ROUND, def.wid / 2 - 0.02);
  const cl = def.len - 2 * r, cwd = def.wid - 2 * r;
  const ac = Math.cos(car.h), as = Math.sin(car.h);
  const ex = Math.abs(ac) * def.len / 2 + Math.abs(as) * def.wid / 2, ey = Math.abs(as) * def.len / 2 + Math.abs(ac) * def.wid / 2;
  const gx0 = Math.floor(car.x - ex), gx1 = Math.floor(car.x + ex), gy0 = Math.floor(car.y - ey), gy1 = Math.floor(car.y + ey);
  // the window is one cell wider all round, for asking about neighbours
  sim.cgx = gx0 - 1; sim.cgy = gy0 - 1; sim.cw = gx1 - gx0 + 3; sim.chh = gy1 - gy0 + 3;
  if (sim.cw * sim.chh > 400) return 0;
  sim.cState.fill(0, 0, sim.cw * sim.chh);
  const z = car.z;
  // wheels climb a kerb; a helicopter's skids climb nothing
  sim.cStep = def.heli ? 0.08 : CAR_STEP + 0.1;
  sim.cZ = z; sim.cAir = !car.grounded;
  const span = def.len / 2 - def.wid / 2;
  sim.cRx = car.x - ac * span; sim.cRy = car.y - as * span; sim.cUx = ac; sim.cUy = as; sim.cSpan = span * 2;
  // on level ground every part of the car stands at the height of its middle: nothing more to look up
  w.stackTop(car.x, car.y, z + sim.cStep);
  sim.cSlope = isRamp(w.hitShape) || w.hitShape === Shape.Slope;
  sim.cFlat = car.grounded && !sim.cSlope && Math.abs(car.pitch) < 0.03;
  let best = 0;
  const out = sim.cHit, th = sim.tHit;
  for (let cy = gy0; cy <= gy1; cy++)
    for (let cx = gx0; cx <= gx1; cx++) {
      const st = cellState(sim, cx, cy);
      if (st === 1) continue;
      if (st === 4) {
        // sloping ground: each run of wall patches along a row is one rectangle
        const N = SLOPE_SUB, m = sim.cMask[(cy - sim.cgy) * sim.cw + (cx - sim.cgx)];
        for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
          if (!(m & (1 << (j * N + k)))) continue;
          let k1 = k;
          while (k1 + 1 < N && (m & (1 << (j * N + k1 + 1)))) k1++;
          // a side is open unless every patch along it backs on to more wall
          let open = 0, n = true, s = true;
          for (let q = k; q <= k1; q++) {
            if (!(j > 0 ? (m & (1 << ((j - 1) * N + q))) !== 0 : patchWall(sim, cx, cy - 1, q, N - 1))) n = false;
            if (!(j < N - 1 ? (m & (1 << ((j + 1) * N + q))) !== 0 : patchWall(sim, cx, cy + 1, q, 0))) s = false;
          }
          if (!n) open |= OPEN_N;
          if (!s) open |= OPEN_S;
          if (!(k > 0 ? false : patchWall(sim, cx - 1, cy, N - 1, j))) open |= OPEN_W;
          if (!(k1 < N - 1 ? false : patchWall(sim, cx + 1, cy, 0, j))) open |= OPEN_E;
          if (boxVsRect(car.x, car.y, car.h, cl, cwd, r, cx + k / N, cy + j / N, cx + (k1 + 1) / N, cy + (j + 1) / N, open, car.x, car.y, th) && th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
          k = k1;
        }
        continue;
      }
      if (st === 5) {
        // a diagonal wall: the body against the solid half. Its two square sides are open
        // unless the cell beyond is wall too; the slanting side always is.
        const ds = sim.cRect[((cy - sim.cgy) * sim.cw + (cx - sim.cgx)) * 4];
        diagTri(ds, cx, cy, TRI);
        const kd = ds - Shape.DiagNW;
        // the solid half touches two sides of its cell: N and W for NW, N and E for NE, S and E for SE, S and W for SW
        const ns = kd < 2 ? 0 : 2, ew = kd === 0 || kd === 3 ? 3 : 1;
        const cNS = backs(sim, cx, cy + (ns === 0 ? -1 : 1), ns === 0 ? 2 : 0), cEW = backs(sim, cx + (ew === 1 ? 1 : -1), cy, ew === 1 ? 3 : 1);
        if (boxVsTri(car.x, car.y, car.h, cl, cwd, r, TRI, kd, cNS, cEW, th) && th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
        continue;
      }
      let x0 = cx, y0 = cy, x1 = cx + 1, y1 = cy + 1;
      if (st === 3) { const j = ((cy - sim.cgy) * sim.cw + (cx - sim.cgx)) * 4; x0 = sim.cRect[j]; y0 = sim.cRect[j + 1]; x1 = sim.cRect[j + 2]; y1 = sim.cRect[j + 3]; }
      // a side is open unless it lies on the cell's boundary and the cell beyond is wall too
      let open = 0;
      if (y0 > cy || !backs(sim, cx, cy - 1, 2)) open |= OPEN_N;
      if (x1 < cx + 1 || !backs(sim, cx + 1, cy, 3)) open |= OPEN_E;
      if (y1 < cy + 1 || !backs(sim, cx, cy + 1, 0)) open |= OPEN_S;
      if (x0 > cx || !backs(sim, cx - 1, cy, 1)) open |= OPEN_W;
      if (boxVsRect(car.x, car.y, car.h, cl, cwd, r, x0, y0, x1, y1, open, car.x, car.y, th) && th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
    }
  // free-form solids: the body against each one's outline, where it stands as a wall for this car
  if (w.sN !== null) {
    const lim = z + sim.cStep, seen = sim.cSeen;
    let ns = 0;
    for (let cy = Math.max(0, gy0); cy <= gy1 && cy < w.h; cy++)
      for (let cx = Math.max(0, gx0); cx <= gx1 && cx < w.w; cx++) {
        const cell = cy * w.w + cx, n = w.sN[cell];
        for (let q = 0; q < n; q++) {
          const k = w.sList![w.sAt![cell] + q], s = w.solids[k];
          if (s.zmax! <= lim || s.z0 >= z + 0.9) continue;
          let dup = false;
          for (let e = 0; e < ns; e++) if (seen[e] === k) { dup = true; break; }
          if (dup) continue;
          if (ns < seen.length) seen[ns++] = k;
          if (car.x + ex < s.x0! || car.x - ex > s.x1! || car.y + ey < s.y0! || car.y - ey > s.y1!) continue;
          if (!boxVsPoly(car.x, car.y, car.h, cl, cwd, r, s.px, s.py, s.shared, th)) continue;
          // a top that is not flat (a ramp, a dome) is driven on to where it starts low and rises gently: a wall only if, a little way in, it is already above what the wheels mount
          if (s.top !== 0 && solidTop(s, th.cx - th.nx * 0.35, th.cy - th.ny * 0.35) <= lim) continue;
          if (th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
        }
      }
  }
  // thin edges: rails, fences and walls standing on the lines between cells
  const l = Math.floor(z + 0.05);
  for (let pass = 0; pass < 2; pass++) {
    // pass 0: lines of constant x (the east side of cell A-1, B); pass 1: constant y (the south side of cell B, A-1)
    const a0 = pass === 0 ? gx0 + 1 : gy0 + 1, a1 = pass === 0 ? gx1 : gy1, b0 = pass === 0 ? gy0 : gx0, b1 = pass === 0 ? gy1 : gx1;
    for (let A = a0; A <= a1; A++)
      for (let B = b0; B <= b1; B++) {
        const t = pass === 0 ? w.edgeAt(A - 1, B, l, 1) : w.edgeAt(B, A - 1, l, 2);
        if (!w.edgeStops(t, l, z, MOVER_CAR)) continue;
        const eX = w.hitEdge.x, eY = w.hitEdge.y, eL = w.hitEdge.l, eD = w.hitEdge.d;
        // its ends are open unless the same line carries on with another edge
        const before = pass === 0 ? w.edgeAt(A - 1, B - 1, l, 1) : w.edgeAt(B - 1, A - 1, l, 2);
        const after = pass === 0 ? w.edgeAt(A - 1, B + 1, l, 1) : w.edgeAt(B + 1, A - 1, l, 2);
        const endA = !w.edgeStops(before, l, z, MOVER_CAR), endB = !w.edgeStops(after, l, z, MOVER_CAR);
        const open = pass === 0 ? OPEN_W | OPEN_E | (endA ? OPEN_N : 0) | (endB ? OPEN_S : 0) : OPEN_N | OPEN_S | (endA ? OPEN_W : 0) | (endB ? OPEN_E : 0);
        const hit = pass === 0 ? boxVsRect(car.x, car.y, car.h, cl, cwd, r, A, B, A, B + 1, open, car.x, car.y, th) : boxVsRect(car.x, car.y, car.h, cl, cwd, r, B, A, B + 1, A, open, car.x, car.y, th);
        if (!hit) continue;
        if ((t === Edge.Rail || t === Edge.Fence) && breakSp >= 6) { breakEdge(sim, eX, eY, eL, eD); sim.cBroke++; continue; }
        if (th.depth > best) { best = th.depth; out.depth = th.depth; out.nx = th.nx; out.ny = th.ny; out.cx = th.cx; out.cy = th.cy; }
      }
  }
  return best;
}

/**
 * Push a car out of anything solid it is in, taking away the speed that was carrying it in.
 * Works on the deepest contact first and looks again, up to six times. Returns how deep it
 * still is afterwards (more than a hair means it is wedged and could not be freed).
 * The hardest closing speed met is left in cImpact. With `turn`, a blow off-centre swings the car.
 */
export function resolveCar(sim: Sim, car: Car, breakSp: number, turn: boolean): number {
  const def = CARS[car.type];
  for (let it = 0; it < 6; it++) {
    const d = carContact(sim, car, breakSp);
    if (d <= 0.002) return 0;
    const h = sim.cHit;
    car.x += h.nx * d; car.y += h.ny * d;
    const vn = car.vx * h.nx + car.vy * h.ny;
    if (vn < 0) {
      if (-vn > sim.cImpact) sim.cImpact = -vn;
      // a hard hit bounces a little; a slow press does not, so a car held against a wall sits still
      const e = -vn > 1.5 ? 0.25 : 0;
      car.vx -= (1 + e) * vn * h.nx; car.vy -= (1 + e) * vn * h.ny;
      // scraping costs a little speed
      car.vx *= 0.99; car.vy *= 0.99;
      if (turn && -vn > 1 && car.grounded) {
        // where it was struck, relative to its middle: a clipped corner swings the nose away from the wall
        const rx = h.cx - car.x, ry = h.cy - car.y;
        car.w = clamp(car.w + ((rx * h.ny - ry * h.nx) * -vn * 0.45) / (0.3 + def.len * def.len * 0.3), -SPIN_MAX, SPIN_MAX);
      }
    }
  }
  return carContact(sim, car, 0);
}

/** Is sim pose clear of the solid world for sim car? */
export function carFits(sim: Sim, car: Car, x: number, y: number, h: number, z: number): boolean {
  const ox = car.x, oy = car.y, oh = car.h, oz = car.z;
  car.x = x; car.y = y; car.h = h; car.z = z;
  const d = carContact(sim, car, 0);
  car.x = ox; car.y = oy; car.h = oh; car.z = oz;
  return d <= 0.02;
}

/**
 * Move a car to a new spot because something pushed it (another car, a prop). It goes
 * there and is then pushed back out of any wall, so a shove never leaves it inside one.
 */
export function shiftCar(sim: Sim, car: Car, x: number, y: number) {
  const ox = car.x, oy = car.y;
  car.x = x; car.y = y;
  if (resolveCar(sim, car, 0, false) > 0.02) { car.x = ox; car.y = oy; }
}

export function breakEdge(sim: Sim, x: number, y: number, l: number, d: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const w = sim.world;
  if (w.inb(x, y) && l >= 0 && l < w.lv) { const i = w.idx(x, y, l); if (w.edgeMask[i] & (1 << d)) sim.broken.push({ kind: 1, x, y, l, d, was: w.edgeType[i], mat: 0 }); }
  w.setEdge(x, y, l, d, Edge.None);
  sim.events.push({ t: 'break', kind: 1, x, y, l, d });
}

export function breakGlass(sim: Sim, x: number, y: number, l: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const w = sim.world;
  if (!w.inb(x, y) || l < 0 || l >= w.lv) return;
  const i = w.idx(x, y, l);
  if (w.shape[i] !== Shape.Glass) return;
  sim.broken.push({ kind: 0, x, y, l, d: 0, was: w.shape[i], mat: w.mat[i] });
  w.shape[i] = Shape.Empty; w.mat[i] = 0;
  sim.nav.refreshColumn(x, y);
  sim.events.push({ t: 'break', kind: 0, x, y, l, d: 0 });
}

/** Break any glass blocks the car would overlap at a pose. Returns true if something broke. */
export function smashGlass(sim: Sim, car: Car, x: number, y: number, h: number): boolean {
  const w = sim.world;
  const r = CARS[car.type].wid / 2;
  const n = carCircles(sim, car, x, y, h, sim.circ);
  let any = false;
  for (let i = 0; i < n; i++)
    for (const [ox, oy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const cx = Math.floor(sim.circ[i * 2] + ox), cy = Math.floor(sim.circ[i * 2 + 1] + oy);
      for (let l = Math.floor(car.z + 0.1); l <= Math.floor(car.z + 0.9); l++)
        if (w.getShape(cx, cy, l) === Shape.Glass) { breakGlass(sim, cx, cy, l); any = true; }
    }
  return any;
}

export function updateCar(sim: Sim, car: Car) {
  car.px = car.x; car.py = car.y; car.pz = car.z; car.ph = car.h;
  if (car.dead) {
    car.deadT += DT;
    // a wreck that has been thrown or shoved keeps moving until it comes to rest
    if (car.grounded && car.vx === 0 && car.vy === 0 && car.w === 0) return;
  }
  const def = CARS[car.type];
  if ((car.type === CAR_TANK || def.mount) && !(car.svc && car.svc.state === 'work')) {
    // (a fire engine at work aims its own hose)
    // the turret (or a mounted gun, or a hose) swings towards the driver's aim; with no aim (or nobody aboard) it settles along the hull
    const drvC = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
    const want = drvC && drvC.input.face != null ? drvC.input.face : car.h;
    const rate = def.mount ? def.mount.rate : TURRET_RATE;
    car.turret += clamp(angDiff(want, car.turret), -rate * DT, rate * DT);
  }
  if (car.cd > 0) car.cd -= DT;
  if (car.slipT > 0) car.slipT -= DT;
  if (car.horn > 0) car.horn -= DT;
  let thr = 0, steer = 0, hb = false, empty = true;
  const drv = car.driver >= 0 ? sim.charMap.get(car.driver) : undefined;
  if (drv && !drv.dead) {
    thr = drv.input.throttle; steer = drv.input.steer; hb = drv.input.handbrake;
    if (drv.door === 5) { thr = 0; steer = 0; hb = true; } // getting out
    // steering assist for human drivers: with hands off the wheel and the car roughly
    // following a lane, ease it onto the lane line. Any steering input cancels it.
    if (steer === 0 && !hb && drv.player >= 0 && !sim.players[drv.player].bot && sim.players[drv.player].opts.steerAssist && car.grounded && Math.hypot(car.vx, car.vy) > 2) {
      const lanes = sim.map.lanes;
      const sg = lanes.segAt(car.x, car.y, car.z);
      if (sg && sg.pts) {
        // a bent lane: the same easing, towards the lane's heading where the car is
        const err = angDiff(lanes.headingAt(sg, lanes.along(sg, car.x, car.y)), car.h);
        if (Math.abs(err) < 0.25) steer = clamp((err - clamp(lanes.lateral(sg, car.x, car.y) * 0.35, -0.15, 0.15)) * 2.2, -0.45, 0.45);
      } else if (sg) {
        const err = angDiff(DIRH[sg.dir], car.h);
        if (Math.abs(err) < 0.25) {
          const lat = lanes.lateral(sg, car.x, car.y);
          const toCentre = clamp(lat * 0.35, -0.15, 0.15) * (sg.dir <= 1 ? -1 : 1);
          steer = clamp((err + toCentre) * 2.2, -0.45, 0.45);
        }
      }
    }
    if (drv.player >= 0) bodyShop(sim, car, drv);
    if (drv.input.horn && car.horn <= 0) {
      car.horn = 0.5; sim.events.push({ t: 'horn', x: car.x, y: car.y, z: car.z });
      // an ice-cream van's horn is its jingle: anybody near who is not frightened comes to it
      if (car.type === CAR_ICECREAM) lurePeds(sim, car.x, car.y, 12);
    }
    car.sleeping = false; empty = false;
    if (sim.cfg.mode === 'tag' && drv.player === sim.it) damageCar(sim, car, 3.5 * DT, -1);
  } else if (car.npc) { thr = car.thr; steer = car.steer; hb = car.hb; car.sleeping = false; empty = false; }
  else if (car.driver >= 0) car.driver = -1;
  // (a seat whose rider has died or gone is empty)
  if (car.rider >= 0) { const rd = sim.charMap.get(car.rider); if (!rd || rd.dead || rd.car !== car.id) car.rider = -1; }
  // a boat out of the water goes nowhere under its own power
  if (def.boat && !car.wet && car.grounded) { thr = 0; hb = true; }
  if (car.doorT > 0) car.doorT -= DT;
  car.door += ((car.doorT > 0 ? 1 : 0) - car.door) * 0.3;
  // on its roof: nothing the driver does reaches the road, it grinds to a halt, and before long it burns
  if (car.over) {
    thr = 0; steer = 0; hb = true;
    if (car.grounded) {
      car.vx *= 0.93; car.vy *= 0.93; car.w *= 0.9;
      car.overT += DT;
      if (car.overT > ROOF_FIRE && car.fireT < 0 && !car.dead) { car.fireT = 2.2; if (car.drive) car.drive.panicT = 6; }
    }
  }
  if (car.holdT > 0) { car.holdT -= DT; thr = 0; hb = true; car.vx *= 0.85; car.vy *= 0.85; }

  if (car.fireT >= 0) {
    car.fireT -= DT;
    if (car.fireT <= 0) { explodeCar(sim, car); return; }
  }
  if (car.sinkT > 0) {
    car.sinkT += DT;
    car.vx *= 0.9; car.vy *= 0.9;
    car.x += car.vx * DT; car.y += car.vy * DT;
    car.z -= 0.5 * DT;
    if (car.sinkT > 1.3) {
      const sby = car.lastBy >= 0 && sim.time - car.lastByT < 5 ? car.lastBy : -1;
      // a pursuer shoved or driven into the water is a wreck like any other
      const credit = car.cop ? creditWreck(sim, car, sby) : null;
      const h0 = credit ? credit.heat : 0;
      // (somebody riding beside the driver comes up swimming too)
      const rd = car.rider >= 0 ? sim.charMap.get(car.rider) : undefined;
      if (rd && !rd.dead) { rd.car = -1; rd.door = 0; rd.x = car.x + 0.4; rd.y = car.y + 0.4; rd.z = sim.world.surface(rd.x, rd.y, sim.world.ground + 0.6); rd.vx = 0; rd.vy = 0; rd.vz = 0; rd.grounded = true; rd.fallFrom = rd.z; rd.drownT = DT; }
      car.rider = -1;
      if (drv && !drv.dead) {
        drv.car = -1; drv.door = 0;
        if (drv.kind === KIND_PLAYER && !car.npc) {
          // a player gets out as it goes down and comes up swimming where it sank
          drv.x = car.x; drv.y = car.y; drv.z = sim.world.surface(car.x, car.y, sim.world.ground + 0.6); drv.vx = 0; drv.vy = 0; drv.vz = 0; drv.grounded = true; drv.fallFrom = drv.z; drv.drownT = DT;
        } else { drv.invulnT = 0; hurt(sim, drv, 999, sby, 'water'); drv.deadT = 99; }
      }
      if (credit && sim.playerChar(credit)) { credit.heat = h0; shedStar(sim, credit); }
      sim.removeCar(car);
    }
    return;
  }
  const sp0 = Math.hypot(car.vx, car.vy);
  if (car.sleeping && sp0 < 0.01 && car.w === 0 && car.grounded) return;
  if (def.heli) { updateHeli(sim, car, def, drv && !drv.dead ? drv : undefined, thr, steer, hb, sp0); return; }

  const fx = Math.cos(car.h), fy = Math.sin(car.h);
  let vf = car.vx * fx + car.vy * fy;
  let vl = -car.vx * fy + car.vy * fx;
  let nh = car.h;
  if (car.grounded) {
    const max = def.max * (car.hp < def.hp * 0.3 ? 0.7 : 1);
    if (thr > 0) {
      if (vf < -0.3) vf += def.brake * DT;
      else vf += def.accel * thr * DT * Math.max(0, 1 - vf / max);
    } else if (thr < 0) {
      if (vf > 0.3) vf -= def.brake * -thr * DT;
      else vf += def.accel * 0.7 * thr * DT * Math.max(0, 1 + vf / (max * 0.45));
    } else {
      vf -= vf * (empty ? 2.2 : 0.6) * DT;
      if (Math.abs(vf) < 0.05) vf = 0;
    }
    if (hb) { const b = def.brake * 0.75 * DT; vf = Math.abs(vf) <= b ? 0 : vf - Math.sign(vf) * b; }
    const m = sim.world.matAt(car.x, car.y, car.z);
    let grip = def.grip * gripOf(m);
    if (hb && Math.abs(vf) > 2) grip *= 0.22;
    if (car.slipT > 0) grip *= 0.04;
    const k = Math.exp(-grip * DT), s = Math.abs(vf);
    let rate = def.turn * clamp(s / 2.2, 0, 1) * (1 - 0.3 * clamp((s - 6) / 7, 0, 1));
    if (hb && s > 3) rate *= 1.4;
    if (car.slipT > 0) steer += Math.sin(sim.time * 9 + car.id) * 0.8;
    // Boxed in and pushing: the wheel still swings the car a little, as it would while creeping,
    // so a driver can work out of a tight spot. The body is pushed off the wall as it turns.
    const jammed = car.jam > 0 && thr !== 0 && s < 1;
    if (jammed) rate = Math.max(rate, WRIGGLE);
    const turned = clamp(steer, -1, 1) * rate * DT * ((jammed ? thr : vf) >= 0 ? 1 : -1), yaw = turned / DT;
    nh = car.h + turned;
    // A car turns about its back axle: the back wheels roll where they point and the nose swings round ahead of them. So its middle,
    // which is ahead of that axle, moves sideways into the turn. As long as the tyres can hold the turn (`hold`), what the car is
    // doing turns with it and that is all the sideways motion there is; past what they can hold, and with the handbrake on or on oil,
    // it runs wide and the tail comes round.
    const sliding = (hb && s > 2) || car.slipT > 0, need = Math.abs(vf * yaw), hold = sliding ? 0 : need > 0 ? Math.min(1, (grip * GRIP_HOLD) / need) : 1;
    const roll = def.boat || car.type === CAR_TANK ? 0 : hold * yaw * def.len * REAR_AXLE;
    car.skid = Math.abs(vl - roll) > 1.6 ? 1 : 0;
    vl = roll + (vl - roll) * k;
    vf -= vf * Math.abs(yaw) * TURN_SCRUB * DT;
    const hx = Math.cos(car.h + turned * hold), hy = Math.sin(car.h + turned * hold);
    car.vx = hx * vf - hy * vl;
    car.vy = hy * vf + hx * vl;
  }
  // spin from a collision turns the car on top of any steering, and dies away as the tyres bite
  if (car.w !== 0) {
    nh += car.w * DT;
    car.w *= Math.exp(-(car.grounded ? SPIN_DAMP : 0.4) * DT);
    if (Math.abs(car.w) < 0.03) car.w = 0;
  }
  const impact = moveCar(sim, car, def, nh, sp0, thr);
  if (impact > 2.8) {
    if (impact > 4.5) spill(sim, car, impact, -1);
    damageCar(sim, car, Math.pow(impact - 2.8, 1.3) * 3.5, -1, true);
    sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: impact });
  }
  // ground following, ramps and falling
  // (the same reach as carFits uses, so nothing the car was allowed on to is then missed as ground)
  const w = sim.world, zt = car.z + CAR_STEP + 0.1;
  const n = carCircles(sim, car, car.x, car.y, car.h, sim.circ);
  // The car rides on the ground under its middle: when the middle runs off a
  // ramp or ledge it is airborne and keeps its climb rate, which is what makes jumps work.
  let gz = -1, gFront = 0, gRear = 0, waterN = 0;
  const midA = (n - 1) >> 1, midB = n >> 1;
  for (let i = 0; i < n; i++) {
    const g = w.surface(sim.circ[i * 2], sim.circ[i * 2 + 1], zt);
    if (w.hitMat === Mat.Water) waterN++;
    if ((i === midA || i === midB) && g <= zt && g > gz) gz = g;
    if (i === 0) gRear = g; else if (i === n - 1) gFront = g;
  }
  // landing: let the nose or tail catch a bank that the middle has not reached yet
  if (!car.grounded && car.vz < 0) { if (gFront <= zt && gFront > gz) gz = gFront; if (gRear <= zt && gRear > gz) gz = gRear; }
  if (car.grounded) {
    if (gz >= car.z - 0.2) {
      const nvz = clamp((gz - car.z) / DT, -9, 9);
      car.vz = car.vz * 0.75 + nvz * 0.25;
      car.z = gz;
      const span = def.len - def.wid;
      const tp = Math.abs(gFront - gRear) < 1.2 ? Math.atan2(gFront - gRear, span) : 0;
      // on its wheels the body settles level with the road; on its roof it settles flat the other way up
      if (car.over === 2) car.pitch += (Math.sign(car.pitch || 1) * Math.PI - car.pitch) * 0.25; else car.pitch += (tp - car.pitch) * 0.3;
      if (car.over === 1) car.roll += (Math.sign(car.roll || 1) * Math.PI - car.roll) * 0.25; else car.roll += (0 - car.roll) * 0.25;
    } else {
      car.grounded = false; car.vz = clamp(car.vz, 0, 9);
      car.airT = 0; car.pitchV = 0; car.rollV = 0;
    }
  } else {
    // (lighter than the pull on a person, so a car carries off a ramp instead of dropping like a stone)
    car.vz -= CAR_GRAVITY * DT;
    car.z += car.vz * DT;
    car.airT += DT;
    {
      const r = wrapPi(car.roll), p = wrapPi(car.pitch);
      // a car that is near level and barely turning settles level, nose following its flight;
      // one that has been set tumbling keeps going, slowing only a little
      if (Math.abs(r) < 0.9 && Math.abs(car.rollV) < 2) car.rollV += (-r * 40 - car.rollV * 10) * DT; else car.rollV *= 1 - 0.25 * DT;
      if (Math.abs(p) < 0.9 && Math.abs(car.pitchV) < 2) car.pitchV += ((clamp(car.vz * 0.05, -0.5, 0.4) - p) * 40 - car.pitchV * 10) * DT; else car.pitchV *= 1 - 0.25 * DT;
    }
    car.roll += car.rollV * DT; car.pitch += car.pitchV * DT;
    if (car.z <= gz) {
      const hit = -car.vz;
      car.z = gz; car.grounded = true; car.vz = 0;
      land(sim, car, hit);
    }
  }
  if (sp0 > 0.3) carProps(sim, car);
  car.wet = waterN === n;
  if (car.grounded && car.wet && !def.boat) {
    car.sinkT = 0.01;
    sim.events.push({ t: 'splash', x: car.x, y: car.y, z: car.z });
  }
  if (!drv && !car.npc && Math.hypot(car.vx, car.vy) < 0.02 && car.w === 0 && car.grounded) { car.vx = 0; car.vy = 0; car.sleeping = true; }
}

/**
 * A body shop: drive in slowly and the car is mended and resprayed. If no officer or police
 * car within 12 blocks has a clear line to it, the driver's stars go too. Each player can use
 * one once in 30 seconds.
 */
export function bodyShop(sim: Sim, car: Car, drv: Char) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  const p = sim.players[drv.player];
  if (p.sprayT > 0) { p.sprayT -= DT; return; }
  if ((sim.tick + car.id) % 8 !== 0 || car.dead || car.fireT >= 0 || !car.grounded || Math.hypot(car.vx, car.vy) > 3) return;
  for (const zn of sim.places('bodyshop')) {
    const q = zn.params!;
    if (car.x < (q.bx0 as number) || car.x > (q.bx1 as number) + 1 || car.y < (q.by0 as number) || car.y > (q.by1 as number) + 1) continue;
    const def = CARS[car.type];
    car.hp = def.hp; car.over = 0;
    if (def.colors.length > 1) { let col = car.color; for (let k = 0; k < 6 && col === car.color; k++) col = sim.rng.pick(def.colors); car.color = col; }
    p.sprayT = 30;
    let seen = false;
    if (p.wanted > 0) {
      for (const o of sim.chars) if (o.kind === KIND_COP && !o.dead && Math.hypot(o.x - car.x, o.y - car.y) < 12 && sim.world.los(o.x, o.y, o.z, car.x, car.y, car.z)) { seen = true; break; }
      if (!seen) for (const o of sim.cars) if (o.cop && !o.dead && o !== car && Math.hypot(o.x - car.x, o.y - car.y) < 12 && sim.world.los(o.x, o.y, o.z, car.x, car.y, car.z)) { seen = true; break; }
      if (!seen) { p.heat = 0; p.wanted = 0; p.wrecks = 0; p.probT = 0; }
    }
    sim.events.push({ t: 'msg', text: seen ? 'RESPRAYED — BUT THEY SAW YOU' : p.wanted === 0 ? 'RESPRAYED' : 'RESPRAYED', player: p.idx });
    sim.events.push({ t: 'door', x: car.x, y: car.y, z: car.z });
    return;
  }
}

/**
 * Carry a car (or a helicopter) across the ground plan for one tick, towards heading nh.
 * It goes forward in parts small enough that nothing is skipped over, and after each part
 * is pushed out of anything solid it has run into. Returns the hardest closing speed met.
 */
export function moveCar(sim: Sim, car: Car, def: CarDef, nh: number, sp0: number, thr: number): number {
  const dx = car.vx * DT, dy = car.vy * DT, dh = angDiff(nh, car.h);
  let impact = 0;
  sim.cImpact = 0; sim.cBroke = 0;
  if (sp0 > 3 && smashGlass(sim, car, car.x + dx, car.y + dy, nh)) {
    car.vx *= 0.85; car.vy *= 0.85;
    damageCar(sim, car, 4, -1, true);
  }
  const parts = Math.max(1, Math.min(4, Math.ceil(Math.max(Math.hypot(dx, dy), Math.abs(dh) * def.len * 0.5) / 0.12)));
  for (let k = 0; k < parts; k++) {
    const px = car.x, py = car.y, ph = car.h;
    car.x += dx / parts; car.y += dy / parts; car.h += dh / parts;
    if (resolveCar(sim, car, sp0, true) > 0.02) {
      // wedged: it cannot be where sim part of the move put it, so it stays where it was
      car.x = px; car.y = py; car.h = ph;
      sim.cImpact = Math.max(sim.cImpact, Math.hypot(car.vx, car.vy));
      car.vx *= -0.2; car.vy *= -0.2; car.w = 0;
      break;
    }
  }
  impact = sim.cImpact;
  if (sim.cBroke) { car.vx *= 0.8; car.vy *= 0.8; damageCar(sim, car, 6 * sim.cBroke, -1, true); }
  // pressed against something: remembered for a moment, so the wheel can still swing the car (see the steering above)
  car.jam = impact > 0.05 || (thr !== 0 && Math.hypot(car.vx, car.vy) < 0.4 && sp0 < 0.6) ? 6 : Math.max(0, car.jam - 1);
  return impact;
}

/**
 * A car comes down. Near enough level and it drives on. On its side it slams back on to its wheels, damaged and
 * slowed. Past that it is on its roof. A bike that lands any way but upright loses its rider.
 */
export function land(sim: Sim, car: Car, hit: number) {
  const def = CARS[car.type];
  const r = wrapPi(car.roll), p = wrapPi(car.pitch);
  // (the longest flight each driver has made, for the awards)
  if (!sim.predicting && car.airT > 0.3) { const dp = driverPlayer(sim, car); if (dp >= 0) { const pl = sim.players[dp], t = Math.min(250, Math.round(car.airT * 10)); if (t > pl.air) pl.air = t; } }
  car.rollV = 0; car.pitchV = 0; car.airT = 0;
  if (car.over) { car.roll = r; car.pitch = p; return; } // already wrecked: it just bounces
  const clean = Math.abs(r) < LAND_ROLL && Math.abs(p) < LAND_PITCH;
  if (clean) {
    car.roll = r; car.pitch = p;
    // (a bike takes a hard landing on its wheels; only a really big drop throws the rider)
    if (hit > 6.5) { if (hit > 9.5) spill(sim, car, hit - 4, -1); damageCar(sim, car, (hit - 6.5) * 7, -1, true); sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: hit }); }
    return;
  }
  sim.events.push({ t: 'crash', x: car.x, y: car.y, z: car.z, v: Math.max(hit, 5) });
  if (def.bike) {
    // the bike clatters down and the rider goes over the bars
    spill(sim, car, Math.max(hit, 5), -1);
    car.roll = 0; car.pitch = 0; car.vx *= 0.4; car.vy *= 0.4;
    damageCar(sim, car, 8 + hit, -1, true);
    return;
  }
  damageCar(sim, car, 22 + hit * 3, -1, true);
  car.vx *= 0.55; car.vy *= 0.55;
  if (Math.abs(r) > OVER) { car.over = 1; car.overT = 0; car.roll = r; car.pitch = Math.abs(p) > Math.PI / 2 ? p : 0; }
  else if (Math.abs(p) > OVER) { car.over = 2; car.overT = 0; car.pitch = p; car.roll = 0; }
  else { car.roll = r; car.pitch = p; } // on its side or nose: it drops back on to its wheels
}

export function collideCars(sim: Sim) {
  const cars = sim.cars;
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i];
    if (a.dead || a.sinkT > 0) continue;
    const da = CARS[a.type];
    const nb = sim.carsNear(a.x, a.y, da.len / 2 + 2.6, sim.nearV);
    for (let j = 0; j < nb; j++) {
      const b = sim.nearV[j];
      if (b.id <= a.id || b.dead || b.sinkT > 0) continue; // each pair once
      if (a.sleeping && b.sleeping) continue;
      const db = CARS[b.type];
      const reach = (da.len + db.len) / 2 + 0.2;
      const ddx = a.x - b.x, ddy = a.y - b.y;
      if (Math.abs(ddx) > reach || Math.abs(ddy) > reach || Math.abs(a.z - b.z) > 0.9) continue;
      // The two bodies as the rectangles they are drawn as, with the corners rounded off a
      // little so cars slip past each other in traffic. (They used to be rows of circles, which
      // let two cars sink into each other's sides between the circles and at the corners.)
      const hit = roundBoxOverlap(a.x, a.y, a.h, da.len, da.wid, b.x, b.y, b.h, db.len, db.wid, CORNER, BOX_HIT);
      if (!hit) continue;
      const bestO = BOX_HIT.depth, nx = BOX_HIT.nx, ny = BOX_HIT.ny, cpx = BOX_HIT.cx, cpy = BOX_HIT.cy;
      const ma = da.mass, mb = db.mass;
      const ta = mb / (ma + mb), tb = ma / (ma + mb);
      const ax = a.x + nx * bestO * ta, ay = a.y + ny * bestO * ta;
      shiftCar(sim, a, ax, ay);
      const bx = b.x - nx * bestO * tb, by = b.y - ny * bestO * tb;
      shiftCar(sim, b, bx, by);
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vn < 0) {
        const jimp = (-(1 + 0.3) * vn) / (1 / ma + 1 / mb);
        a.vx += (jimp / ma) * nx; a.vy += (jimp / ma) * ny;
        b.vx -= (jimp / mb) * nx; b.vy -= (jimp / mb) * ny;
        a.sleeping = false; b.sleeping = false;
        const hit = -vn;
        // Spin: a blow that does not pass through a car's centre turns it. Clip a tail and it
        // swings round; hit square in the middle and it only gets shoved. Gentle bumps in a
        // queue of traffic are left out so nobody is nudged off their line.
        if (hit > SPIN_MIN) {
          const ia = (ma * (da.len * da.len + da.wid * da.wid)) / 12, ib = (mb * (db.len * db.len + db.wid * db.wid)) / 12;
          const jx = jimp * nx, jy = jimp * ny;
          // it comes in gradually: a light knock barely turns a car, a hard one swings it
          const gain = SPIN_GAIN * clamp((hit - SPIN_MIN) / SPIN_RAMP, 0, 1);
          a.w = clamp(a.w + (((cpx - a.x) * jy - (cpy - a.y) * jx) / ia) * gain, -SPIN_MAX, SPIN_MAX);
          b.w = clamp(b.w - (((cpx - b.x) * jy - (cpy - b.y) * jx) / ib) * gain, -SPIN_MAX, SPIN_MAX);
        }
        if (hit > 2.2) {
          const pa = driverPlayer(sim, a), pb = driverPlayer(sim, b);
          // a wanted driver ramming a pursuer comes off better than the police car does
          const ka = b.cop && pa >= 0 && sim.players[pa].wanted > 0 ? RAM_SELF : 1;
          const kb = a.cop && pb >= 0 && sim.players[pb].wanted > 0 ? RAM_SELF : 1;
          if (hit > 3.2) { spill(sim, a, hit, pb); spill(sim, b, hit, pa); }
          damageCar(sim, a, (hit - 2.2) * 7 * tb * 2 * (ma > 8 ? 0.1 : 1) * ka, pb, true, hit);
          damageCar(sim, b, (hit - 2.2) * 7 * ta * 2 * (mb > 8 ? 0.1 : 1) * kb, pa, true, hit);
          sim.events.push({ t: 'crash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: a.z, v: hit });
        }
      }
    }
  }
}

export function driverPlayer(sim: Sim, car: Car): number {
  if (car.driver < 0) return -1;
  const c = sim.charMap.get(car.driver);
  return c ? c.player : -1;
}

export function collideCarChars(sim: Sim) {
  const a8 = sim.circ;
  for (const car of sim.cars) {
    if (car.dead || car.sinkT > 0) continue;
    const def = CARS[car.type];
    const sp = Math.hypot(car.vx, car.vy);
    const reach = def.len / 2 + 0.5;
    let n = 0;
    const nn = sim.charsNear(car.x, car.y, reach + 0.8, sim.nearC);
    for (let q = 0; q < nn; q++) {
      const c = sim.nearC[q];
      if (c.dead || c.car >= 0 || (c.door === 4 && c.doorCar === car.id)) continue;
      if (Math.abs(c.x - car.x) > reach || Math.abs(c.y - car.y) > reach) continue;
      // above the bonnet line the car passes underneath (and its roof may catch them)
      if (c.z >= car.z + ROOF_BASE + def.hgt - ROOF_STEP || car.z - c.z > 0.7) continue;
      // the person as a circle against the car's rectangle
      const cf = Math.cos(car.h), sf = Math.sin(car.h);
      const lx = (c.x - car.x) * cf + (c.y - car.y) * sf, ly = -(c.x - car.x) * sf + (c.y - car.y) * cf;
      // (the same rounded rectangle the cars use against each other)
      const hl = def.len / 2 - CORNER, hw = def.wid / 2 - CORNER, rr = CHAR_R + CORNER;
      const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw);
      let ex = lx - qx, ey = ly - qy, pen: number;
      const d = Math.hypot(ex, ey);
      if (d > 1e-6) {
        if (d >= rr) continue;
        ex /= d; ey /= d; pen = rr - d;
      } else {
        // centre inside the body: leave by the nearest face
        const px = hl - Math.abs(lx), py = hw - Math.abs(ly);
        if (px < py) { ex = lx >= 0 ? 1 : -1; ey = 0; pen = px + rr; } else { ex = 0; ey = ly >= 0 ? 1 : -1; pen = py + rr; }
      }
      const nx = ex * cf - ey * sf, ny = ex * sf + ey * cf;
      const appr = (car.vx - c.vx) * nx + (car.vy - c.vy) * ny;
      if (sp > 3 && appr > 2.4 && c.hitCd <= 0 && c.grounded) {
        c.hitCd = 0.5;
        const heavy = def.mass >= 3;
        const by = driverPlayer(sim, car);
        c.vx = car.vx * 1.15; c.vy = car.vy * 1.15; c.stunT = 0.9;
        sim.events.push({ t: 'crash', x: c.x, y: c.y, z: c.z, v: 3 });
        // a bicycle knocks people down more than it kills them
        // City traffic and police are not trying to kill: at town speeds they knock people
        // down and hurt them, and only a fast hit is fatal. A car a player is driving is a weapon.
        const k = def.bike === 2 ? 0.3 : def.bike ? 0.7 : 1;
        hurt(sim, c, car.npc ? (heavy && appr > 4.5 ? 999 : Math.max(4, (appr - 2) * 18 * k)) : heavy ? 999 : appr * 24 * k, by, 'roadkill');
        // the driver stops dead, shaken (it used to send them speeding off in a panic, into the next person)
        if (car.npc && car.drive && !car.cop) { car.drive.haltT = 1.6; car.drive.panicT = 0; }
      } else {
        // shoved aside, but never through a wall, fence or rail
        const px = c.x + nx * pen, py = c.y + ny * pen;
        if (canMove(sim, c, px, py)) { c.x = px; c.y = py; }
        // walking into the side of a car gets nobody anywhere: slide round it, as round a bench
        slideRound(sim, c, nx, ny);
      }
    }
  }
}
