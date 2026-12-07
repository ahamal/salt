// A last pass over a finished map that takes away what plainly should not be there, whatever
// put it there: a fence drawn through a block or against a wall, a rail with nothing under
// it, a street prop poking into a wall or sitting in a parking space, a sign that is not on
// the roof it was meant for. The stamps and district rules each do their best, but they are
// laid over one another, and this is where the seams are cleaned.
import { Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { PROPS, CARS } from '../sim/defs';
import type { GameMap } from '../sim/mapgen';

export function tidy(map: GameMap): { edges: number; props: number; signs: number } {
  const w = map.world;
  const out = { edges: 0, props: 0, signs: 0 };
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
