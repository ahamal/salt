// The ground of a plan in its true shapes: what each piece is paved in, the roads with their pavements and kerbs, and the banks of the water, cut up by patch
// for the drawing (render/ground.ts reads it back). The grid of blocks underneath is still what bots find their way on, but nobody sees it.
//
// A block that a bank crosses is water, and the part of it that is land is put back as a solid of its own shape, so that what is walked on is what is seen.
import { corners, bendLine, wideOf, SURFACE, marginOf, convex, type Plan, type PlanShape } from './plan';
import { P, Piece, join, merge, cut, common, grow, band, rings, areaOf, pieceArea, plainer, lighter, fill } from './outline';
import { Mat, TOP_FLAT, type World, type Zone } from '../sim/world';

/** How far a pavement reaches from the road's edge, how round the corner of a junction is, and how wide a kerb and the border of a square are. */
const PAVE = 1.05, CORNER = 1.6, KERB = 0.13, BORDER = 0.24;
/** The drawing is made in patches this wide (render/worldmesh.ts). */
const PATCH = 48;
/** What is said of one patch's ground: surfaces and the borders on them (each: what it is, and its rings), and the lines along which land drops to water. */
export interface GroundPatch { ground: [mat: number, rings: P[][]][]; edges: [kind: 'kerb' | 'border', rings: P[][]][]; banks: [P, P][] }

export const roadLine = (s: PlanShape): P[] => (s.pts ? bendLine(s).map(q => [q.x, q.y] as P) : s.dir ? [[s.x + s.w / 2, s.y], [s.x + s.w / 2, s.y + s.h]] : [[s.x, s.y + s.h / 2], [s.x + s.w, s.y + s.h / 2]]);
/** A line with fewer points: those that lie within a hair of straight are left out. */
export const thin = (l: P[]): P[] => { const keep: P[] = [l[0]]; for (let i = 1, last = 0; i < l.length; i++) { const a = l[last], b = l[i], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0; for (let k = last + 1; k < i; k++) far = Math.max(far, Math.abs((l[k][0] - a[0]) * (b[1] - a[1]) - (l[k][1] - a[1]) * (b[0] - a[0])) / n); if (far > 0.008 && i - 1 > last) { keep.push(l[i - 1]); last = i - 1; } } keep.push(l[l.length - 1]); return keep; };
/** All the carriageways as one shape, the corners of its junctions rounded; and the same with its pavements. */
export function roadShape(shapes: PlanShape[]): { road: Piece[]; both: Piece[] } {
  const all = merge(shapes.filter(s => s.kind === 'road' && !s.bare).flatMap(s => band(thin(s.loop ? roadLine(s).slice(0, -1) : roadLine(s)), wideOf(s) / 2, s.loop)));
  const road = lighter(grow(grow(all, CORNER, true), -CORNER, true), 0.01);
  return { road, both: lighter(grow(road, PAVE, true), 0.01) };
}

export interface GroundPlan { by: Map<number, P[][]>; edges: [GroundPatch['edges'][0][0], Piece[]][]; land: Piece[]; /** The blocks that are water, wholly or in part. */ wet: Set<number> }
/** What every piece of the ground is, worked out from the shapes: each less whatever lies over it. */
export function groundOf(plan: Plan): GroundPlan {
  const MARGIN = marginOf(plan), [W, H] = plan.size, S = plan.shapes, whole: Piece = { out: [[MARGIN, MARGIN], [W - MARGIN, MARGIN], [W - MARGIN, H - MARGIN], [MARGIN, H - MARGIN]], holes: [] };
  const { road, both } = roadShape(S), pave = common(cut(both, road), [whole]);
  const floor = (s: PlanShape) => join([corners(s) as P[]]), order = S.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'lane' || s.kind === 'square' || s.kind === 'grass' || s.kind === 'water').sort((a, b) => (b.s.layer ?? 0) - (a.s.layer ?? 0) || b.i - a.i);
  // from the top layer down, each piece less whatever lies over it
  const by = new Map<number, P[][]>(), edges: GroundPlan['edges'] = [['kerb', cut(grow(road, KERB, true), road)]]; let water: Piece[] = [];
  const add = (m: number, ps: Piece[]) => { const l = by.get(m) ?? []; by.set(m, l); l.push(...rings(ps)); };
  // (those of one layer that come one after another and are laid alike go together: a city has thousands)
  const alike = (a: PlanShape, b: PlanShape) => a.layer === b.layer && a.kind === b.kind && a.surface === b.surface && !!a.plain && !!b.plain;
  const bounds = order.map(({ s }) => { const q = corners(s), xs = q.map(p => p[0]), ys = q.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }), PART = W * H > 90000 ? 140 : Math.max(W, H) + 1;
  for (let Y = 0; Y < H; Y += PART) for (let X = 0; X < W; X += PART) {
    const here: Piece[] = common([{ out: [[X, Y], [Math.min(W, X + PART), Y], [Math.min(W, X + PART), Math.min(H, Y + PART)], [X, Math.min(H, Y + PART)]], holes: [] }], [whole]); if (!here.length) continue;
    let over: Piece[] = common(both, here); const groups: PlanShape[][] = []; order.forEach(({ s }, i) => { const b = bounds[i]; if (b[2] < X || b[3] < Y || b[0] > X + PART || b[1] > Y + PART) return; const l = groups[groups.length - 1]; if (l && alike(l[0], s)) l.push(s); else groups.push([s]); });
  for (const l of groups) {
    const s = l[0], all = l.length > 1 ? join(l.map(q => corners(q) as P[])) : floor(s), own = common(all, here), shown = cut(own, over); if (!shown.length) continue;
    if (s.kind === 'water') water = merge(water, shown); else add(s.kind === 'grass' ? Mat.Grass : SURFACE[s.surface ?? (s.kind === 'lane' ? 'cobble' : 'brick')], shown);
    if (s.kind === 'square' && s.surface !== 'paving' && !s.plain) { const strip = common(cut(all, grow(all, -BORDER)), shown); if (strip.length) edges.push(['border', strip]); }
    over = merge(over, own);
  }
    add(Mat.Dirt, cut(here, over));
  }
  add(Mat.Road, common(road, [whole])); add(Mat.Pavement, pave);

  const land = cut([whole], water), wet = new Set<number>();
  // (every block with a middle in the water, and every one that a bank goes through)
  for (const p of water) fill([p.out, ...p.holes], 1, W, H, (y, a, b) => { for (let x = a; x < b; x++) wet.add(y * W + x); });
  for (const p of water) for (const r of [p.out, ...p.holes]) r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let k = 0; k <= n; k++) { const x = Math.floor(a[0] + ((b[0] - a[0]) * k) / n), y = Math.floor(a[1] + ((b[1] - a[1]) * k) / n); if (x >= MARGIN && y >= MARGIN && x < W - MARGIN && y < H - MARGIN) wet.add(y * W + x); } });
  return { by, edges, land, wet };
}

/** Carry the ground into the world: the solids along its banks, and the outlines for the drawing. */
export function layGround(plan: Plan, { by, edges, land, wet }: GroundPlan, w: World, G: number) {
  const [W, H] = plan.size, cells: P[][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (!wet.has(y * W + x)) { x++; continue; } let e = x; while (e < W && wet.has(y * W + e)) e++; cells.push([[x, y], [e, y], [e, y + 1], [x, y + 1]]); x = e; }
  for (const row of cells) for (const p of common([{ out: row, holes: [] }], land)) if (pieceArea(p) > 0.004) for (const q of convex(plainer(p.out, 0.01))) if (Math.abs(areaOf(q)) > 0.003) w.addSolid({ px: q.map(v => v[0]), py: q.map(v => v[1]), z0: 0, z1: G, top: TOP_FLAT, mat: Mat.Stone, skinned: true });
  // the lines where land stops, with the land on their right hand
  const banks: [P, P][] = []; for (const p of land) for (const r of [areaOf(p.out) < 0 ? p.out.slice().reverse() : p.out, ...p.holes.map(h => (areaOf(h) > 0 ? h.slice().reverse() : h))]) r.forEach((a, i) => banks.push([a, r[(i + 1) % r.length]]));

  // ---- cut up by patch
  const r2 = (v: number) => Math.round(v * 256) / 256, tidy = (ps: Piece[]) => ps.map(p => [p.out, ...p.holes].map(r => r.map(q => [r2(q[0]), r2(q[1])] as P)));
  // (a row of patches is cut out first, and the patches out of that: the whole city once a row and not once a patch)
  for (let y = 0; y < H; y += PATCH) { const row: Piece[] = [{ out: [[0, y], [W, y], [W, Math.min(H, y + PATCH)], [0, Math.min(H, y + PATCH)]], holes: [] }], byRow = [...by].map(([m, l]): [number, Piece[]] => [m, common(rawPieces(l), row)]), edgeRow = edges.map(([k, ps]): [typeof k, Piece[]] => [k, common(ps, row)]); for (let x = 0; x < W; x += PATCH) {
    const box: Piece[] = [{ out: [[x, y], [Math.min(W, x + PATCH), y], [Math.min(W, x + PATCH), Math.min(H, y + PATCH)], [x, Math.min(H, y + PATCH)]], holes: [] }];
    const g: GroundPatch = { ground: [], edges: [], banks: [] };
    for (const [m, l] of byRow) for (const q of tidy(common(l, box))) g.ground.push([m, q]);
    for (const [k, ps] of edgeRow) for (const q of tidy(common(ps, box))) g.edges.push([k, q]);
    for (const [a, b] of banks) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (mx >= x && mx < x + PATCH && my >= y && my < y + PATCH) g.banks.push([[r2(a[0]), r2(a[1])], [r2(b[0]), r2(b[1])]]); }
    const zone: Zone = { type: 'deco', name: 'ground', x0: x, y0: y, x1: x + PATCH - 1, y1: y + PATCH - 1, l0: G, l1: G, params: { kind: 'ground', data: JSON.stringify(g) } }; w.zones.push(zone);
  } }
}
/** Rings kept in one list, outlines and holes each their own way round, as pieces again. */
const rawPieces = (l: P[][]): Piece[] => l.length ? [{ out: l[0], holes: l.slice(1) }] : [];
