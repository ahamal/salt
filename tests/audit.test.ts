// Looks over a built map for things that are plainly wrong to the eye: rails and fences
// standing in mid-air, buried in a wall or across a road; blocks and props hanging over
// nothing; props and parked vehicles inside something or inside each other.
import { RECIPES } from '../maps/index';
import { Shape, Mat, Edge, DIRX, DIRY, isRamp, rampDir, shapeTop } from '../src/sim/world';
import { PROPS } from '../src/sim/data/props';
import { CARS } from '../src/sim/data/vehicles';
const ids = process.argv[2] && !process.argv[2].startsWith('-') ? [process.argv[2]] : ['kyard', 'saltmarsh', 'miami', 'roadtest'];
const verbose = process.argv.includes('-v');
let total = 0;
for (const id of ids) {
  const m = RECIPES.find(r => r.id === id)!.build(); const w = m.world; const G = w.ground;
  const found: Record<string, string[]> = {};
  const add = (k: string, x: number, y: number, z: number, more = '') => { (found[k] ??= []).push(`${x},${y},${z}${more ? ' ' + more : ''}`); };
  const sh = (x: number, y: number, l: number) => (w.inb(x, y) && l >= 0 && l < w.lv ? w.shape[w.idx(x, y, l)] : 0);
  const mt = (x: number, y: number, l: number) => (w.inb(x, y) && l >= 0 && l < w.lv ? w.mat[w.idx(x, y, l)] : 0);
  /** Height of the floor somebody at level l in this cell would stand on, or -9 if there is none within a block below. */
  const floor = (x: number, y: number, l: number) => { if (!w.inb(x, y)) return -9; const g = w.surface(x + 0.5, y + 0.5, l + 0.45); return g > l - 1.01 && g <= l + 0.46 ? g : -9; };
  const solid = (x: number, y: number, l: number) => { const s = sh(x, y, l); return s === Shape.Cube || s === Shape.Glass; };
  // ---- edges
  for (let l = 0; l < w.lv; l++) for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const i = w.idx(x, y, l), mask = w.edgeMask[i]; if (!mask) continue;
    const t = w.edgeType[i], name = Edge[t];
    for (let d = 0; d < 4; d++) {
      if (!(mask & (1 << d))) continue;
      const nx = x + DIRX[d], ny = y + DIRY[d];
      const fa = floor(x, y, l), fb = floor(nx, ny, l);
      const sa = solid(x, y, l), sb = solid(nx, ny, l);
      if (t === Edge.Ladder || t === Edge.Door) continue;
      if (sh(x, y, l) && !sa) continue; // on a ramp or a stair: its parapet
      if (t === Edge.Rail && w.zones.some(z => z.type === 'place' && z.params && z.params.kind === 'skate' && x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)) continue; // grind rails
      if (sa && sb) { add(`${name} buried between two blocks`, x, y, l, 'dir ' + d); continue; }
      if (sa) { add(`${name} set on a cell that is a block`, x, y, l, 'dir ' + d); continue; }
      if (fa < -8) { add(`${name} with no floor under it`, x, y, l, 'dir ' + d); continue; }
      if (Math.abs(fa - l) > 0.3) { add(`${name} not at floor height`, x, y, l, `floor ${fa}`); continue; }
      const laneA = w.laneDir[w.i2(x, y)] >= 0 || mt(x, y, l - 1) === Mat.Road, laneB = w.inb(nx, ny) && (w.laneDir[w.i2(nx, ny)] >= 0 || mt(nx, ny, l - 1) === Mat.Road);
      if (!sb && fb > -8 && Math.abs(fb - fa) < 0.3 && laneA && laneB) { add(`${name} across a road`, x, y, l, 'dir ' + d); continue; }
      if (t === Edge.Rail && !sb && fb > -8 && Math.abs(fb - fa) < 0.3) { add('Rail on the flat (no drop beside it)', x, y, l, 'dir ' + d); continue; }
    }
  }
  // ---- vehicle ramps: the low end must meet the ground beside it, or nothing can drive on
  // (the top may end in the air: that is a jump)
  for (let l = 0; l < w.lv; l++) for (let y = 1; y < w.h - 1; y++) for (let x = 1; x < w.w - 1; x++) {
    const s0 = sh(x, y, l); if (!isRamp(s0) || s0 >= Shape.StairN) continue;
    const d = rampDir(s0), b = (d + 2) & 3;
    const foot = l + shapeTop(s0, 0.5 + DIRX[b] * 0.499, 0.5 + DIRY[b] * 0.499);
    const nx = x + DIRX[b], ny = y + DIRY[b];
    const g = w.surface(nx + 0.5 - DIRX[b] * 0.499, ny + 0.5 - DIRY[b] * 0.499, foot + 0.7);
    if (Math.abs(g - foot) > 0.05) add(`${Shape[s0]} ramp whose foot is ${g < foot ? 'a step up from' : 'below'} the ground beside it`, x, y, l, `foot ${foot.toFixed(2)}, ground ${g.toFixed(2)}`);
  }
  // ---- pits: anywhere you can get to on foot and not get back from to the street
  {
    const nav = m.nav as unknown as { ok: Uint8Array; reach: Uint8Array; jumps: boolean; nb: Int32Array; neighbours(id: number): number; flood(id: number): void; nodeAt(x: number, y: number, z: number): number; nodePos(id: number): { x: number; y: number; z: number } };
    const s0 = m.spawns[0], start = nav.nodeAt(s0.x, s0.y, s0.z), N = w.w * w.h * w.lv;
    nav.jumps = false; nav.flood(start); const fwd = nav.reach.slice();
    const rev = new Map<number, number[]>();
    for (let i = 0; i < N; i++) { if (!nav.ok[i] || !fwd[i]) continue; const n = nav.neighbours(i); for (let k = 0; k < n; k++) { const j = nav.nb[k]; let a = rev.get(j); if (!a) rev.set(j, (a = [])); a.push(i); } }
    const back = new Uint8Array(N); const q = [start]; back[start] = 1;
    while (q.length) { const j = q.pop()!; for (const i of rev.get(j) ?? []) if (!back[i]) { back[i] = 1; q.push(i); } }
    nav.jumps = true;
    for (let i = 0; i < N; i++) if (fwd[i] && !back[i]) { const p = nav.nodePos(i); if (w.sN && w.sN[w.i2(Math.floor(p.x), Math.floor(p.y))]) continue; /* (a cell cut by the round edge of a terrace: the way down is off that edge, which the routes do not count) */ add('a pit: you can get in on foot but not out', p.x - 0.5, p.y - 0.5, +p.z.toFixed(2)); }
  }
  // ---- blocks over nothing
  // A block is held up if it stands on another, or is joined sideways at its own level to
  // one that is, within a span: a road deck between its piers, a canopy on its posts, a floor on its legs.
  for (let l = 2; l < w.lv; l++) {
    const dist = new Int16Array(w.w * w.h).fill(999); const q: number[] = [];
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (sh(x, y, l) && sh(x, y, l - 1)) { dist[w.i2(x, y)] = 0; q.push(w.i2(x, y)); }
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % w.w, y = (c / w.w) | 0; for (let d = 0; d < 4; d++) { const xx = x + DIRX[d], yy = y + DIRY[d]; if (!sh(xx, yy, l)) continue; const k = w.i2(xx, yy); if (dist[k] > dist[c] + 1) { dist[k] = dist[c] + 1; q.push(k); } } }
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
      const s0 = sh(x, y, l); if (!s0) continue;
      const dd = dist[w.i2(x, y)], m0 = mt(x, y, l);
      const span = m0 === Mat.Road || m0 === Mat.Pavement || m0 === Mat.Ramp ? 12 : 6;
      if (dd > span) add(`${Shape[s0]} of ${Mat[m0]} hanging ${dd > 900 ? 'in mid-air' : 'too far from any support'}`, x, y, l);
    }
  }
  // ---- props
  const pr = (m.props ?? []) as { type: number; x: number; y: number; z: number; h: number }[];
  pr.forEach((p, i) => {
    const d = PROPS[p.type], g = w.surface(p.x, p.y, p.z + 0.45);
    if (Math.abs(g - p.z) > 0.05) add(`${d.name} not on the ground`, +p.x.toFixed(1), +p.y.toFixed(1), p.z, `ground ${g}`);
    else if (w.hitMat === Mat.Water) add(`${d.name} on water`, +p.x.toFixed(1), +p.y.toFixed(1), p.z);
    if (solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z + 0.01))) add(`${d.name} inside a block`, +p.x.toFixed(1), +p.y.toFixed(1), p.z);
    // its body against the walls round it
    const long = d.box[0] > d.box[2] * 1.4, hl = long ? d.box[0] / 2 : d.r, hw = long ? d.box[2] / 2 : d.r, c = Math.cos(p.h), s = Math.sin(p.h);
    let poke = false;
    for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) { const qx = p.x + (c * a - s * b) * 0.9, qy = p.y + (s * a + c * b) * 0.9; if (solid(Math.floor(qx), Math.floor(qy), Math.floor(p.z + 0.01)) || Math.abs(w.surface(qx, qy, p.z + 0.45) - p.z) > 0.3) poke = true; }
    if (poke) add(`${d.name} sticking into a wall or over an edge`, +p.x.toFixed(1), +p.y.toFixed(1), p.z);
    for (let j = i + 1; j < pr.length; j++) { const o = pr[j]; if (Math.abs(o.z - p.z) < 0.6 && Math.hypot(o.x - p.x, o.y - p.y) < (d.r + PROPS[o.type].r) * 0.9) add(`${d.name} overlapping ${PROPS[o.type].name}`, +p.x.toFixed(1), +p.y.toFixed(1), p.z); }
    for (const k of m.parking) { const cd = CARS[k.type ?? 0]; if (Math.abs(k.z - p.z) < 0.6) { const cc = Math.cos(k.h), ss = Math.sin(k.h), lx = (p.x - k.x) * cc + (p.y - k.y) * ss, ly = -(p.x - k.x) * ss + (p.y - k.y) * cc; if (Math.abs(lx) < cd.len / 2 + d.r * 0.8 && Math.abs(ly) < cd.wid / 2 + d.r * 0.8) add(`${d.name} in a parking spot`, +p.x.toFixed(1), +p.y.toFixed(1), p.z); } }
  });
  // ---- parked vehicles
  m.parking.forEach(k => {
    const cd = CARS[k.type ?? 0]; if (cd.boat) return;
    const cc = Math.cos(k.h), ss = Math.sin(k.h);
    for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const qx = k.x + (cc * a * cd.len / 2 - ss * b * cd.wid / 2) * 0.95, qy = k.y + (ss * a * cd.len / 2 + cc * b * cd.wid / 2) * 0.95; const g = w.surface(qx, qy, k.z + 0.45); if (Math.abs(g - k.z) > 0.05 || solid(Math.floor(qx), Math.floor(qy), Math.floor(k.z + 0.01))) { add(`parking spot for ${k.type === undefined ? 'any car' : cd.name} not on level ground`, +k.x.toFixed(1), +k.y.toFixed(1), k.z, `ground ${g}`); break; } }
  });
  // ---- signs and billboards
  for (const zn of w.zones) {
    if (zn.type !== 'place' || !zn.params) continue; const P = zn.params;
    if (typeof P.sx === 'number') { const g = w.surface(P.sx as number, P.sy as number, 11.9); if (Math.abs(g - (P.sz as number)) > 0.05) add('roof sign not on its roof', P.sx as number, P.sy as number, P.sz as number, `${zn.name}: roof ${g}`); }
    if (P.kind === 'billboard') { const g = w.surface(P.bx as number, P.by as number, (P.bz as number) + 0.45); if (Math.abs(g - (P.bz as number)) > 0.05) add('billboard not standing on anything', P.bx as number, P.by as number, P.bz as number, `ground ${g}`); }
  }
  // ---- sloping ground, decoration and sacred places (maps that have any)
  if (w.corner) {
    // neighbouring slope cells must agree on the corners they share, or there is a crack or a lip between them
    for (let l = 0; l < w.lv; l++) for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
      const i = w.idx(x, y, l); if (w.shape[i] !== Shape.Slope || w.mat[i] === Mat.Tile) continue; // (two roofs may meet at a step: nobody walks there)
      for (const [dx, dy, a0, a1, b0, b1] of [[1, 0, 1, 2, 0, 3], [0, 1, 3, 2, 0, 1]]) {
        if (sh(x + dx, y + dy, l) !== Shape.Slope) continue;
        const j = w.idx(x + dx, y + dy, l);
        if (w.mat[j] === Mat.Tile) continue;
        if (Math.abs(w.cornerH(i, a0) - w.cornerH(j, b0)) > 1 / 32 + 1e-9 || Math.abs(w.cornerH(i, a1) - w.cornerH(j, b1)) > 1 / 32 + 1e-9) add('sloping ground with a crack between two cells', x, y, l, dx ? 'east side' : 'south side');
      }
    }
    const GR = { gx: 0, gy: 0 };
    const steep = (p: { x: number; y: number; z: number }) => w.gradAt(p.x, p.y, p.z + 0.3, GR) > 0.25;
    m.spawns.forEach(p => { if (steep(p)) add('spawn on steep ground', p.x, p.y, p.z); });
    m.spots.forEach(p => { if (steep(p)) add('pickup on steep ground', p.x, p.y, p.z); });
    m.parking.forEach(p => { if (!CARS[p.type ?? 0].boat && steep(p)) add('parking spot on steep ground', p.x, p.y, p.z); });
  }
  {
    // decoration is not solid, so it must be out of reach: nowhere anybody on foot can get to may be within head height under it
    const nav = m.nav as unknown as { reach: Uint8Array; jumps: boolean; flood(id: number): void; nodeAt(x: number, y: number, z: number): number };
    const s0 = m.spawns[0];
    if (w.zones.some(z => z.type === 'deco')) { nav.jumps = true; nav.flood(nav.nodeAt(s0.x, s0.y, s0.z)); }
    for (const zn of w.zones) {
      if (zn.type !== 'deco' || !zn.params) continue; const P = zn.params as Record<string, number>, kind = zn.params.kind as string;
      if (kind === 'windows' || kind === 'stupa' || kind === 'road' || kind === 'cow') continue; // painted flat on a wall, or on the ground; or laid close over something solid
      let bad = '';
      const reach = (px: number, py: number, z0: number, z1: number) => { for (let zz = z1; zz > z0 - 2.2; zz -= 0.5) { const g = w.surface(px, py, zz); if (g > z0 - 2.2 && g <= zz && w.hitL >= 0) { const n = w.idx(Math.floor(px), Math.floor(py), w.hitL); if ((m.nav as unknown as { ok: Uint8Array }).ok[n] && nav.reach[n] && Math.abs(m.nav.nodePos(n).z - g) < 0.3) return `${px.toFixed(1)},${py.toFixed(1)} can be stood on at ${g.toFixed(2)}, ${(z0 - g).toFixed(2)} under it`; } } return ''; };
      if (kind === 'kite' || kind === 'hiti' || kind === 'pipal' || kind === 'house' || kind === 'mandap') continue; // high over everything, or the drawing of something solid
      if (kind === 'flags' || kind === 'washing') {
        // a string of flags: checked along its own line, at the height it hangs at each point
        for (let k = 0; k <= 40 && !bad; k++) { const t = k / 40, zz = P.z0 + (P.z1 - P.z0) * t - (P.sag ?? 0.1) * 4 * t * (1 - t) - 0.32; bad = reach(P.x0 + (P.x1 - P.x0) * t, P.y0 + (P.y1 - P.y0) * t, zz, zz + 0.4); }
        if (bad) add(kind + ' decoration within reach of somebody on foot', +P.x0.toFixed(1), +P.y0.toFixed(1), +P.z0.toFixed(1), bad);
        continue;
      }
      for (let py = P.by0 + 0.05; py < P.by1 && !bad; py += 0.45) for (let px = P.bx0 + 0.05; px < P.bx1 && !bad; px += 0.45) {
        if (!w.inb(Math.floor(px), Math.floor(py))) continue;
        // anything walkable from just under its top down to head height below its foot
        bad = reach(px, py, P.bz0, P.bz1);
      }
      if (bad) add(`${kind} decoration within reach of somebody on foot`, +P.bx0.toFixed(1), +P.by0.toFixed(1), +P.bz0.toFixed(1), bad);
    }
    // sacred places are built to last and are left alone: no glass, no rails or fences, no props, nothing to pick up, nobody appearing
    for (const zn of w.zones) {
      if (zn.type !== 'place' || !zn.params || !['stupa', 'temple', 'shrine'].includes(zn.params.kind as string)) continue;
      const inZ = (p: { x: number; y: number; z: number }) => p.x >= zn.x0 && p.x < zn.x1 + 1 && p.y >= zn.y0 && p.y < zn.y1 + 1 && p.z >= zn.l0 - 0.01 && p.z <= zn.l1 + 1;
      for (let l = zn.l0; l <= Math.min(w.lv - 1, zn.l1); l++) for (let y = zn.y0; y <= zn.y1; y++) for (let x = zn.x0; x <= zn.x1; x++) {
        if (sh(x, y, l) === Shape.Glass) add('glass in a sacred place', x, y, l, zn.name);
        const i = w.idx(x, y, l);
        if (w.edgeMask[i] && w.edgeType[i] !== Edge.Ladder) add(`${Edge[w.edgeType[i]]} in a sacred place`, x, y, l, zn.name);
      }
      pr.forEach(p => { if (inZ(p)) add('street prop in a sacred place', +p.x.toFixed(1), +p.y.toFixed(1), p.z, zn.name); });
      m.spawns.forEach(p => { if (inZ(p)) add('spawn in a sacred place', p.x, p.y, p.z, zn.name); });
      m.spots.forEach(p => { if (inZ(p)) add('pickup in a sacred place', p.x, p.y, p.z, zn.name); });
      m.parking.forEach(p => { if (inZ(p)) add('parking spot in a sacred place', p.x, p.y, p.z, zn.name); });
    }
  }
  // ---- free-form solids: no house may stand in another (they may share a wall, and a thing may stand on a thing)
  if (w.solids.length) {
    const S = w.solids;
    const inside = (o: typeof S[0], x: number, y: number) => { if (x < o.x0! || x > o.x1! || y < o.y0! || y > o.y1!) return false; for (let i = 0, j = o.px.length - 1; i < o.px.length; j = i++) if ((o.px[i] - o.px[j]) * (y - o.py[j]) - (o.py[i] - o.py[j]) * (x - o.px[j]) < 0.02) return false; return true; };
    S.forEach((s, k) => {
      if (!s.group) return;
      const cx = s.px.reduce((a, b) => a + b, 0) / s.px.length, cy = s.py.reduce((a, b) => a + b, 0) / s.py.length;
      // its middle, and each corner drawn a little way in
      const pts = [[cx, cy], ...s.px.map((x, i) => [x + (cx - x) * 0.15, s.py[i] + (cy - s.py[i]) * 0.15])];
      const cell = Math.floor(cy) * w.w + Math.floor(cx);
      for (let q = 0; q < w.sN![cell]; q++) { const o = S[w.sList![w.sAt![cell] + q]]; if (o === s || !o.group || o.group === s.group) continue; if (pts.some(p => inside(o, p[0], p[1]))) { add('a house standing inside another', +cx.toFixed(1), +cy.toFixed(1), s.z0, `solid ${k}`); break; } }
      if (w.gridSurface(cx, cy, s.z0 + 0.4) < s.z0 - 0.05) add('a house with no ground under it', +cx.toFixed(1), +cy.toFixed(1), s.z0);
    });
  }
  const keys = Object.keys(found).sort((a, b) => found[b].length - found[a].length);
  let n = 0; for (const k of keys) n += found[k].length; total += n;
  console.log(`${id}: ${n} things wrong`);
  for (const k of keys) console.log(`  ${String(found[k].length).padStart(5)}  ${k}${verbose ? ': ' + found[k].join(' | ') : '   e.g. ' + found[k].slice(0, 4).join(' | ')}`);
}
process.exit(total ? 1 : 0);
