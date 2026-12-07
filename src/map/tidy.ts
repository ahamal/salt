// A last pass over a finished map that takes away what plainly should not be there, whatever
// put it there: a fence drawn through a block or against a wall, a rail with nothing under
// it, a street prop poking into a wall or sitting in a parking space, a sign that is not on
// the roof it was meant for. The stamps and district rules each do their best, but they are
// laid over one another, and this is where the seams are cleaned.
import { Shape, Mat, Edge, DIRX, DIRY, isSolidBox } from '../sim/world';
import { PROPS } from '../sim/data/props';
import { CARS } from '../sim/data/vehicles';
import type { GameMap } from '../sim/gamemap';

export function tidy(map: GameMap): { edges: number; props: number; signs: number; pits: number } {
  const w = map.world;
  const out = { edges: 0, props: 0, signs: 0, pits: fillPits(map) };
  const sh = (x: number, y: number, l: number) => (w.inb(x, y) && l >= 0 && l < w.lv ? w.shape[w.idx(x, y, l)] : 0);
  const solid = (x: number, y: number, l: number) => { const s = sh(x, y, l); return s === Shape.Cube || s === Shape.Glass; };
  const lane = (x: number, y: number, l: number) => w.inb(x, y) && (w.laneDir[w.i2(x, y)] >= 0 || (l > 0 && w.mat[w.idx(x, y, l - 1)] === Mat.Road));
  // ---- fences and rails
  for (let l = 0; l < w.lv; l++) for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const i = w.idx(x, y, l), mask = w.edgeMask[i]; if (!mask) continue;
    const t = w.edgeType[i]; if (t === Edge.Ladder || t === Edge.Door) continue;
    const g = w.surface(x + 0.5, y + 0.5, l + 0.45);
    const ramp = !!sh(x, y, l) && !solid(x, y, l);
    for (let d = 0; d < 4; d++) {
      if (!(mask & (1 << d))) continue;
      const nx = x + DIRX[d], ny = y + DIRY[d];
      let bad = solid(x, y, l) || solid(nx, ny, l);               // through a block, or flat against a wall
      if (!bad && !ramp && Math.abs(g - l) > 0.3) bad = true;      // nothing to stand on under it
      // a rail above the street with no drop beside it any more (a pit beside it was filled)
      if (!bad && !ramp && t === Edge.Rail && l > w.ground && w.inb(nx, ny) && Math.abs(w.surface(nx + 0.5, ny + 0.5, l + 0.45) - g) < 0.3) bad = true;
      if (!bad && !ramp && w.inb(nx, ny) && lane(x, y, l) && lane(nx, ny, l) && Math.abs(w.surface(nx + 0.5, ny + 0.5, l + 0.45) - l) < 0.3) bad = true; // across a carriageway
      if (bad) { w.setEdge(x, y, l, d, Edge.None); out.edges++; }
    }
  }
  // ---- street props
  const keep: typeof map.props = [];
  for (const p of map.props) {
    const d = PROPS[p.type];
    let bad = Math.abs(w.surface(p.x, p.y, p.z + 0.45) - p.z) > 0.05 || w.hitMat === Mat.Water || solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z + 0.01));
    if (!bad) {
      const long = d.box[0] > d.box[2] * 1.4, hl = long ? d.box[0] / 2 : d.r, hw = long ? d.box[2] / 2 : d.r, c = Math.cos(p.h), s = Math.sin(p.h);
      for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) { const qx = p.x + (c * a - s * b) * 0.9, qy = p.y + (s * a + c * b) * 0.9; if (solid(Math.floor(qx), Math.floor(qy), Math.floor(p.z + 0.01)) || Math.abs(w.surface(qx, qy, p.z + 0.45) - p.z) > 0.3) bad = true; }
    }
    if (!bad) for (const o of keep) if (Math.abs(o.z - p.z) < 0.6 && Math.hypot(o.x - p.x, o.y - p.y) < (d.r + PROPS[o.type].r) * 0.9) { bad = true; break; }
    if (!bad) for (const k of map.parking) {
      if (Math.abs(k.z - p.z) > 0.6) continue;
      const cd = CARS[k.type ?? 0], cc = Math.cos(k.h), ss = Math.sin(k.h), lx = (p.x - k.x) * cc + (p.y - k.y) * ss, ly = -(p.x - k.x) * ss + (p.y - k.y) * cc;
      if (Math.abs(lx) < cd.len / 2 + d.r * 0.8 && Math.abs(ly) < cd.wid / 2 + d.r * 0.8) { bad = true; break; }
    }
    if (bad) out.props++; else keep.push(p);
  }
  map.props.length = 0; for (const p of keep) map.props.push(p);
  // ---- roof signs and billboards stand on what is really there
  for (const zn of w.zones) {
    if (zn.type !== 'place' || !zn.params) continue; const P = zn.params;
    if (typeof P.sx === 'number') { const g = w.surface(P.sx as number, P.sy as number, w.lv - 0.1); if (Math.abs(g - (P.sz as number)) > 0.05) { P.sz = g; out.signs++; } }
    if (P.kind === 'billboard') { const g = w.surface(P.bx as number, P.by as number, (P.bz as number) + 0.95); if (Math.abs(g - (P.bz as number)) > 0.05) { P.bz = g; out.signs++; } }
  }
  return out;
}

/**
 * Pits: a cell or two you can drop into on foot (off a roof, off the end of a jump) and cannot
 * get out of again, because everything round is a level or more higher and there is no step.
 * Somebody who lands there is stuck for good, and a bot plans no way out. Each is filled up to
 * its lowest neighbour, in that neighbour's material, until none is left. Returns how many
 * cells were filled.
 */
function fillPits(map: GameMap): number {
  const w = map.world, nav = map.nav as unknown as { ok: Uint8Array; reach: Uint8Array; jumps: boolean; nb: Int32Array; neighbours(id: number): number; flood(id: number): void; nodeAt(x: number, y: number, z: number): number; refreshColumn(x: number, y: number): void };
  const s0 = map.spawns[0]; if (!s0) return 0;
  const N = w.w * w.h * w.lv;
  let filled = 0;
  for (let pass = 0; pass < 6; pass++) {
    const start = nav.nodeAt(s0.x, s0.y, s0.z); if (start < 0) return filled;
    nav.jumps = false; // what anybody on foot can do, not just those who can make a running jump
    nav.flood(start);
    const fwd = nav.reach.slice();
    // who can get back to the street: the same walk, run backwards
    const rev = new Map<number, number[]>();
    for (let i = 0; i < N; i++) { if (!nav.ok[i] || !fwd[i]) continue; const n = nav.neighbours(i); for (let k = 0; k < n; k++) { const j = nav.nb[k]; let a = rev.get(j); if (!a) rev.set(j, (a = [])); a.push(i); } }
    const back = new Uint8Array(N); const q = [start]; back[start] = 1;
    while (q.length) { const j = q.pop()!; for (const i of rev.get(j) ?? []) if (!back[i]) { back[i] = 1; q.push(i); } }
    nav.jumps = true;
    let changed = 0;
    for (let i = 0; i < N; i++) {
      if (!fwd[i] || back[i] || !isSolidBox(w.shape[i])) continue;
      const x = i % w.w, y = Math.floor(i / w.w) % w.h, l = Math.floor(i / (w.w * w.h));
      // the lowest neighbour that stands higher than this cell: fill up to it
      let to = 99, mat = 0, tint = 0, shape: number = Shape.Cube;
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRX[d], ny = y + DIRY[d]; if (!w.inb(nx, ny)) continue;
        const t = w.topLevel(nx, ny);
        if (t > l && t < to && isSolidBox(w.shape[w.idx(nx, ny, t)])) { to = t; shape = w.shape[w.idx(nx, ny, t)]; mat = w.mat[w.idx(nx, ny, t)]; tint = w.tint[w.idx(nx, ny, t)]; }
      }
      if (to === 99 || to - l > 3) continue; // open on a side, or a shaft too deep to be a pit
      // (a grate floor is filled with grate, the top layer at least; below it, whatever it stood on)
      for (let k = l + 1; k <= to; k++) w.set(x, y, k, k === to ? shape : Shape.Cube, k === to ? mat : w.mat[w.idx(x, y, l)], k === to ? tint : w.tint[w.idx(x, y, l)]);
      nav.refreshColumn(x, y);
      // anything that was put down in it now stands on the fill
      const z = to + 1, at = (p: { x: number; y: number; z: number }) => Math.floor(p.x) === x && Math.floor(p.y) === y && Math.abs(p.z - (l + 1)) < 0.6;
      for (const p of map.props) if (at(p)) p.z = z;
      for (const p of map.spots) if (at(p)) p.z = z;
      for (const p of map.spawns) if (at(p)) p.z = z;
      for (const p of map.parking) if (at(p)) p.z = z;
      changed++;
    }
    filled += changed;
    if (!changed) break;
  }
  // (the flood above leaves its marks in reach; the validator floods again for itself)
  return filled;
}
