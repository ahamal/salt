// Walking to a point: straight when the way is clear, otherwise along a route from the navigation grid.
import type { Sim } from '../sim';
import { Mat, Edge } from '../world';
import { STEP, CLIMB } from '../nav';
import { DT, Car, Char, KIND_PLAYER, P3 } from '../defs';

// ---------------------------------------------------------------- walking helper
export interface WalkState { path: P3[] | null; pi: number; rp: number; gx: number; gy: number; /** The way last walked, kept up while on a ladder. */ lx?: number; ly?: number }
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
  // On a ladder nothing new is decided: whoever is on one keeps pushing the way they were going
  // until they are off it. A route worked out from halfway up starts from the ground below, and
  // steering by it lets go of the ladder; a bot whose target moved while it climbed used to drop
  // off, land, climb again, and never arrive.
  if (c.climb !== 0 && st.lx !== undefined) { c.input.mx = st.lx; c.input.my = st.ly!; return; }
  walkToward(sim, c, st, tx, ty, tz);
  if (c.climb === 0) { st.lx = c.input.mx; st.ly = c.input.my; }
}
function walkToward(sim: Sim, c: Char, st: WalkState, tx: number, ty: number, tz: number): void {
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

export const NEAR_V: Car[] = [], NEAR_C: Char[] = [];
