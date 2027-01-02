// A plan: a whole city as one list of plain shapes. src/map/town.ts makes one from a description of the city. This says what a shape is and turns it into
// solids and ground, once, for all: the map viewer draws what plan.parts gives, and the game stands on it.
import { City, USE } from './city';
import { ROAD_W, PAVE_W } from './standard';
import { spline } from './roads';
import { Mat, PLAIN, TOP_FLAT, TOP_PLANE, type Solid } from '../sim/world';
import { CARS } from '../sim/data/vehicles';
import type { GameMap } from '../sim/gamemap';
import { groundOf, layGround } from './groundplan';

export type Kind = 'building' | 'temple' | 'stairs' | 'tree' | 'road' | 'lane' | 'square' | 'grass' | 'water' | 'place' | 'start' | 'car' | 'note';
export type Colour = keyof typeof PLAIN;
export type Surface = 'brick' | 'stone' | 'cobble' | 'paving' | 'dirt' | 'tar';
/** One shape. Places are in blocks, x east and y south; heights in blocks over the street. */
export interface PlanShape {
  id: string; kind: Kind;
  /** Its north-west corner and its size, before it is turned. A tree, a start, a car and a note have only a place: their middle. */
  x: number; y: number; w: number; h: number;
  /** Degrees it is turned about its middle, clockwise. For a start or a car, the way it faces: 0 east, 90 south. */
  turn?: number;
  /** A free outline in place of the box: each corner as a share (0 to 1) of the way across it and down it. For a road, the points it bends through; `loop`: and back to the first. */
  pts?: [number, number][]; loop?: boolean;
  name?: string;
  /** The thing it is a part of: clicking any part takes hold of them all. */
  in?: string;
  /** A building: the height of its top, and of its underside if one can go beneath. A stair: from what height to what. */
  high?: number; from?: number; colour?: Colour;
  /** A building with no inward corner: a tiled roof on it that slopes up from every side, by so much for each block; and how far it spreads beyond the walls. */
  roof?: number; eave?: number;
  /** A roof that rises from these sides only, each given by the way in from it: two that face each other make a plain roof with a ridge and two gables, one alone a roof with a single slope. */
  rises?: [number, number][];
  /** A temple: steps round its foot; the height of each storey up to its roof; how much narrower each storey is than the last; an open ground floor; the height it stands on (from), as a tree on a hill has too. */
  steps?: number; /** What its steps are of: stone, if nothing is said. */ base?: Colour; tops?: number[]; taper?: number; open?: boolean;
  /** A piece of a hillside: it rises from nothing along its first side, by so much for each block. */ bank?: number;
  surface?: Surface;
  /** A road: how many lanes it has in all, a block to each: 4 if nothing is said. */
  lanes?: 2 | 4;
  /** A road: only its lanes, on a street that is laid and paved by something else. */
  bare?: boolean;
  /** A building: how it is stood on, if that is known. `walk`: a step or a floor, however narrow. `off`: a top nobody is sent over. */
  top?: 'walk' | 'off';
  /** Drawn by something that knows more about it (render/tiles.ts), and here only solid. */
  skinned?: boolean;
  /** A road that bends: every lane goes one way, in the order of its points. With `loop`, a roundabout. */
  oneway?: boolean;
  /** A road: 0 east and west, 1 north and south. A stair: the way it climbs, 0 east, 1 south, 2 west, 3 north. */
  dir?: number;
  /** A stair that runs any way at all: it climbs along its own x, turned by `turn`. */
  slant?: boolean;
  /** A floor: with no border round it, as part of something larger. */
  plain?: boolean;
  /** Which of two overlapping floors lies on top: the higher. */
  layer?: number;
  /** For a car: which one always stands there, by its name (src/sim/data/vehicles.ts). Any, if none is named. */
  drive?: string;
  /** A place where people are meant to meet and fight: held to the rules for one (docs/LEVEL_DESIGN.md 3.4). */
  fight?: boolean;
  /** A note: what it says, who wrote it, and whether it has been seen to. */
  text?: string; by?: 'you' | 'claude'; done?: boolean;
  /** Set by hand in the editor, so not to be changed without asking; locked, so not to be changed at all. */
  mine?: boolean; lock?: boolean;
}
export interface Plan { name: string; size: [number, number]; shapes: PlanShape[]; /** The land runs on past the map's edge (else there is sea all round it). */ inland?: boolean; /** What there is to pick up, and where. */ spots?: { x: number; y: number; type: number }[] }
export const POINTS: Kind[] = ['tree', 'start', 'car', 'note'], FLOORS: Kind[] = ['road', 'lane', 'square', 'grass', 'water'];
export const isPoint = (s: PlanShape) => POINTS.includes(s.kind), isFloor = (s: PlanShape) => FLOORS.includes(s.kind);
/** How many blocks of water lie round the edge of the land, and how high the map is. */
const MARGIN = 4;
export const marginOf = (p: { inland?: boolean }) => (p.inland ? 0 : MARGIN);
const G = 3, LV = 18;
/** A step anybody walks up. */
const STEP = 0.328125;
export const SURFACE: Record<Surface, number> = { brick: Mat.Brick, stone: Mat.Stone, cobble: Mat.Cobble, paving: Mat.Pavement, dirt: Mat.Dirt, tar: Mat.Alley };

/** A shape's corners on the map, in order going clockwise. */
export function corners(s: PlanShape): [number, number][] {
  const a = ((s.turn ?? 0) * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), mx = s.x + s.w / 2, my = s.y + s.h / 2;
  return (s.pts ?? [[0, 0], [1, 0], [1, 1], [0, 1]]).map(([u, v]) => { const x = (u - 0.5) * s.w, y = (v - 0.5) * s.h; return s.turn ? [mx + x * c - y * n, my + x * n + y * c] : [mx + x, my + y]; });
}
/** How many blocks wide a road's carriageway is. */
export const wideOf = (s: PlanShape) => s.lanes ?? ROAD_W;
/** The line down the middle of a road that bends. */
export const bendLine = (s: PlanShape) => spline(corners(s).map(([x, y]) => ({ x, y })), !!s.loop);
/** The cells of a road's carriageway: as RoadNet lays them. */
export function roadCells(s: PlanShape, W: number, H: number): Set<number> {
  const out = new Set<number>(); if (!s.pts) { cells(s, W, H, i => out.add(i)); return out; }
  const L = bendLine(s), half = wideOf(s) / 2;
  for (let i = 0; i < L.length - 1; i++) {
    const a = L[i], b = L[i + 1], ex = b.x - a.x, ey = b.y - a.y;
    for (let y = Math.max(0, Math.floor(Math.min(a.y, b.y) - half)); y <= Math.min(H - 1, Math.floor(Math.max(a.y, b.y) + half)); y++) for (let x = Math.max(0, Math.floor(Math.min(a.x, b.x) - half)); x <= Math.min(W - 1, Math.floor(Math.max(a.x, b.x) + half)); x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * ex + (y + 0.5 - a.y) * ey) / (ex * ex + ey * ey || 1))); if (Math.hypot(x + 0.5 - a.x - ex * t, y + 0.5 - a.y - ey * t) <= half + 1e-6) out.add(y * W + x);
    }
  }
  return out;
}
export function inside(p: [number, number][], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}
const area = (p: [number, number][]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
/** An outline cut into pieces with no inward corner, which is what the game can stand on. */
export function convex(q: [number, number][]): [number, number][][] {
  const p = area(q) < 0 ? q.slice().reverse() : q.slice(), cross = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  if (p.every((b, i) => cross(p[(i + p.length - 1) % p.length], b, p[(i + 1) % p.length]) >= -1e-9)) return [p];
  const out: [number, number][][] = [];
  for (let guard = 0; p.length > 3 && guard < 200; guard++) {
    const i = p.findIndex((b, k) => { const a = p[(k + p.length - 1) % p.length], c = p[(k + 1) % p.length]; return cross(a, b, c) > 1e-9 && !p.some(z => z !== a && z !== b && z !== c && cross(a, b, z) >= 0 && cross(b, c, z) >= 0 && cross(c, a, z) >= 0); });
    if (i < 0) break;
    out.push([p[(i + p.length - 1) % p.length], p[i], p[(i + 1) % p.length]]); p.splice(i, 1);
  }
  if (p.length === 3) out.push(p); return out;
}

/** One solid of a shape, its heights over the street. `step`: part of a stair or a terrace, which is climbed and does not bar the way. */
export type Part = Partial<Solid> & { px: number[]; py: number[]; z0: number; z1: number; mat: number; step?: boolean };
/** A roof that slopes up from every side of an outline: over each side, the ground that is nearer to it than to any other. */
function hipped(out: [number, number][], z: number, slope: number, eave: number): Part[] {
  const p = area(out) < 0 ? out.slice().reverse() : out, n = p.length;
  // each side's line, moved out by the eave: how far a point is inside it is x * a + y * b + c
  const L = p.map((v, i) => { const w = p[(i + 1) % n], l = Math.hypot(w[0] - v[0], w[1] - v[1]) || 1, a = -(w[1] - v[1]) / l, b = (w[0] - v[0]) / l; return [a, b, -(a * v[0] + b * v[1]) + eave]; });
  const E = L.map((m, i): [number, number] => { const k = L[(i + n - 1) % n], d = k[0] * m[1] - k[1] * m[0]; return Math.abs(d) < 1e-6 ? [p[i][0] - m[0] * eave, p[i][1] - m[1] * eave] : [(k[1] * m[2] - m[1] * k[2]) / d, (m[0] * k[2] - k[0] * m[2]) / d]; });
  return L.flatMap((m, i): Part[] => {
    let q = E;
    for (let j = 0; j < n && q.length > 2; j++) if (j !== i) { const f = (v: [number, number]) => v[0] * (L[j][0] - m[0]) + v[1] * (L[j][1] - m[1]) + L[j][2] - m[2]; q = q.flatMap((v, k) => { const w = q[(k + 1) % q.length], a = f(v), b = f(w), cut: [number, number][] = (a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9) ? [[v[0] + ((w[0] - v[0]) * a) / (a - b), v[1] + ((w[1] - v[1]) * a) / (a - b)]] : []; return a >= -1e-9 ? [v, ...cut] : cut; }); }
    return q.length < 3 || Math.abs(area(q)) < 0.05 ? [] : [{ px: q.map(v => v[0]), py: q.map(v => v[1]), z0: z, z1: z, top: TOP_PLANE, a: m[0] * slope, b: m[1] * slope, cx: E[i][0], cy: E[i][1], mat: Mat.Plain, tint: PLAIN.roof[0], roof: true }];
  });
}
/** A roof that rises from some sides only (`rises`). */
function risen(out: [number, number][], z: number, slope: number, from: [number, number][]): Part[] {
  const L = from.map(([a, b]) => ({ a, b, c: Math.min(...out.map(v => v[0] * a + v[1] * b)) }));
  return convex(out).flatMap(p => L.flatMap((m, i): Part[] => { let q = p; L.forEach((o, j) => { if (j === i) return; const f = (v: [number, number]) => v[0] * (o.a - m.a) + v[1] * (o.b - m.b) - o.c + m.c; q = q.flatMap((v, k): [number, number][] => { const w = q[(k + 1) % q.length], a = f(v), b = f(w); return [...(a >= -1e-9 ? [v] : []), ...((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9) ? [[v[0] + ((w[0] - v[0]) * a) / (a - b), v[1] + ((w[1] - v[1]) * a) / (a - b)] as [number, number]] : [])]; }); });
    return q.length < 3 || Math.abs(area(q)) < 0.05 ? [] : [{ px: q.map(v => v[0]), py: q.map(v => v[1]), z0: z, z1: z, top: TOP_PLANE, a: m.a * slope, b: m.b * slope, cx: m.a * m.c, cy: m.b * m.c, mat: Mat.Plain, tint: PLAIN.roof[0], roof: true }]; }));
}
/** What a shape is made of. */
export function parts(s: PlanShape): Part[] {
  if (s.kind === 'building') {
    if (s.bank) return convex(corners(s)).map(p => { const q = corners(s), l = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), a = area(q) < 0 ? -1 : 1, m = [(-(q[1][1] - q[0][1]) / l) * a, ((q[1][0] - q[0][0]) / l) * a]; return { px: p.map(c => c[0]), py: p.map(c => c[1]), z0: 0, z1: 0, top: TOP_PLANE, a: m[0] * s.bank!, b: m[1] * s.bank!, cx: q[0][0], cy: q[0][1], mat: Mat.Plain, tint: PLAIN[s.colour ?? 'green'][0], step: true }; });
    const small = Math.min(s.w, s.h) < 1.2;
    const walls: Part[] = convex(corners(s)).map(p => ({ px: p.map(c => c[0]), py: p.map(c => c[1]), z0: s.from ?? 0, z1: Math.max((s.from ?? 0) + 0.1, s.high ?? 3), mat: Mat.Plain, tint: PLAIN[s.colour ?? 'house'][0], ...(s.top === 'off' || (small && s.top !== 'walk') ? { roof: true } : {}) }));
    if (s.roof && s.rises) return [...walls, ...risen(corners(s), (s.high ?? 3) - 0.05, s.roof, s.rises)];
    return s.roof && walls.length === 1 ? [...walls, ...hipped(corners(s), (s.high ?? 3) - 0.05, s.roof, s.eave ?? 0.3)] : walls;
  }
  const mx = s.x + s.w / 2, my = s.y + s.h / 2;
  if (s.kind === 'stairs') {
    const d = s.dir ?? 0, dx = [1, 0, -1, 0][d], dy = [0, 1, 0, -1][d], len = d % 2 ? s.h : s.w, z0 = s.from ?? 0, g = ((s.high ?? 3) - z0) / len, p = corners({ ...s, turn: 0 });
    if (s.slant) { const t = ((s.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), n = Math.sin(t), q = corners(s), k = ((s.high ?? 3) - z0) / s.w; return [{ px: q.map(v => v[0]), py: q.map(v => v[1]), z0: 0, z1: z0, top: TOP_PLANE, a: c * k, b: n * k, cx: mx - (c * s.w) / 2, cy: my - (n * s.w) / 2, mat: Mat.Stairs, step: true }]; }
    return [{ px: p.map(c => c[0]), py: p.map(c => c[1]), z0: 0, z1: z0, top: TOP_PLANE, a: dx * g, b: dy * g, cx: mx - (dx * s.w) / 2, cy: my - (dy * s.h) / 2, mat: Mat.Stairs, step: true }];
  }
  if (s.kind === 'tree') return [{ ...box(s.x, s.y, 0.14), z0: s.from ?? 0, z1: (s.from ?? 0) + 2, mat: Mat.Tree }];
  if (s.kind !== 'temple') return [];
  // a temple: steps, then storeys each with a roof that spreads beyond it and narrows to the next
  const out: Part[] = [], n = s.steps ?? 3, foot = s.from ?? 0, tops = s.tops ?? [1.4, 0.9], taper = s.taper ?? 0.68, brick = PLAIN[s.colour ?? 'brick'][0], tile = PLAIN.roof[0];
  const spin = (p: Part): Part => { const a = ((s.turn ?? 0) * Math.PI) / 180, c = Math.cos(a), k = Math.sin(a); if (!a) return p; const at = (x: number, y: number) => [mx + (x - mx) * c - (y - my) * k, my + (x - mx) * k + (y - my) * c], q = p.px.map((x, i) => at(x, p.py[i])); const o = { ...p, px: q.map(v => v[0]), py: q.map(v => v[1]) }; if (p.top === TOP_PLANE) { [o.cx, o.cy] = at(p.cx!, p.cy!); o.a = p.a! * c - p.b! * k; o.b = p.a! * k + p.b! * c; } return o; };
  const put = (r: number, z0: number, z1: number, tint: number, more: Partial<Part> = {}) => out.push(spin({ ...box(mx, my, r), z0, z1, mat: Mat.Plain, tint, roof: true, ...more }));
  const half = Math.max(0.3, Math.min(s.w, s.h) / 2 - (n ? 0.55 + (n - 1) * 0.36 : 0));
  for (let i = 0; i < n; i++) put(half + 0.55 + (n - 1 - i) * 0.36, 0, foot + (i + 1) * STEP, PLAIN[s.base ?? 'stone'][0], { roof: undefined, step: true });
  let z = foot + n * STEP, r = half;
  tops.forEach((high, i) => {
    const last = i === tops.length - 1, next = last ? 0.15 : r * taper, lip = z + high, eave = r + (last ? 0.45 : 0.6), top = lip + (eave - next) * 0.55;
    if (s.open && !i) for (const u of [-1, 1]) for (const v of [-1, 1]) { const k = r * 0.2; out.push(spin({ ...box(mx + u * (r - k), my + v * (r - k), k), z0: 0, z1: lip + 0.05, mat: Mat.Plain, tint: PLAIN.wood[0], roof: true })); }
    else put(r, Math.max(0, z - 0.6), lip + 0.05, brick);
    for (let q = 0; q < 4; q++) {
      const a = [1, 0, -1, 0][q], b = [0, 1, 0, -1][q], P = (u: number, d: number) => [mx + a * u + b * d, my + b * u - a * d], g = (top - lip) / (eave - next), [cx, cy] = P(0, -eave), p = [P(-eave, -eave), P(eave, -eave), P(next, -next), P(-next, -next)];
      out.push(spin({ px: p.map(k => k[0]), py: p.map(k => k[1]), z0: lip, z1: lip, top: TOP_PLANE, a: b * g, b: -a * g, cx, cy, mat: Mat.Plain, tint: tile, roof: true }));
    }
    z = top; r = next;
  });
  put(0.09, z - 0.2, z + 0.5, PLAIN.gold[0]);
  return out;
}
const box = (x: number, y: number, r: number) => ({ px: [x - r, x + r, x + r, x - r], py: [y - r, y - r, y + r, y + r] });

/**
 * Every solid of a plan, with the number of the shape it comes from. Shapes may be laid across one another, so where two would show faces in one plane
 * (tops at one height, or walls along one line) the later is made a sixty-fourth of a block higher or narrower: two faces in one plane flicker.
 */
export function allParts(shapes: PlanShape[]): { of: number; part: Part }[] {
  const Q = 1 / 64, r = (v: number) => Math.round(v * 64) / 64, out: { of: number; part: Part }[] = [], grid = new Map<number, number[]>(), CELL = 8;
  shapes.forEach((s, of) => {
    for (const part of parts(s)) {
      const flat = (part.top ?? TOP_FLAT) === TOP_FLAT; part.px = part.px.map(r); part.py = part.py.map(r); if (flat) part.z1 = r(part.z1);
      const x0 = Math.min(...part.px), x1 = Math.max(...part.px), y0 = Math.min(...part.py), y1 = Math.max(...part.py), near = new Set<number>(), keys: number[] = [];
      for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) { const k = y * 4096 + x; keys.push(k); for (const i of grid.get(k) ?? []) near.add(i); }
      const plain = (p: Part) => p.px.length === 4 && p.px.every((x, i) => p.px[(i + 1) % 4] === x || p.py[(i + 1) % 4] === p.py[i]);
      if (flat) for (let pass = 0, again = true; again && pass < 12; pass++) {
        again = false;
        for (const i of near) {
          const o = out[i].part; if (out[i].of === of && s.kind === 'building' || (o.top ?? TOP_FLAT) !== TOP_FLAT) continue; // (the pieces of one outline only touch)
          const a0 = Math.min(...o.px), a1 = Math.max(...o.px), b0 = Math.min(...o.py), b1 = Math.max(...o.py);
          // (side by side, and each covering less than half of the other's wall: both walls would be drawn, back to back in one plane)
          const lapX = Math.min(x1, a1) - Math.max(x0, a0), lapY = Math.min(y1, b1) - Math.max(y0, b0), part2 = (l: number, u: number, v: number) => l > 0.02 && l < u / 2 && l < v / 2;
          if (!pass && plain(o) && plain(part) && Math.min(o.z1, part.z1) > Math.max(o.z0, part.z0)) {
            if (Math.abs(lapX) < Q / 2 && part2(lapY, y1 - y0, b1 - b0)) part.px = part.px.map(v => (x0 > a0 ? (v === x0 ? v + Q : v) : v === x1 ? v - Q : v));
            if (Math.abs(lapY) < Q / 2 && part2(lapX, x1 - x0, a1 - a0)) part.py = part.py.map(v => (y0 > b0 ? (v === y0 ? v + Q : v) : v === y1 ? v - Q : v));
          }
          if (Math.min(x1, a1) - Math.max(x0, a0) < 0.02 || Math.min(y1, b1) - Math.max(y0, b0) < 0.02) continue; // beside, not across
          if (Math.abs(o.z1 - part.z1) < Q / 2) { part.z1 += Q; again = true; }
          if (Math.min(o.z1, part.z1) <= Math.max(o.z0, part.z0)) continue;
          if (part.z0 > 0 && Math.abs(o.z0 - part.z0) < Q / 2) { part.z0 += Q; again = true; }
          if (!plain(o) || !plain(part)) continue;
          const lo = (v: number[], e: number) => v.map(q => (Math.abs(q - e) < Q / 2 ? q + Q : q)), hi = (v: number[], e: number) => v.map(q => (Math.abs(q - e) < Q / 2 ? q - Q : q)), min = (v: number[]) => Math.min(...v), max = (v: number[]) => Math.max(...v);
          if (Math.abs(min(part.px) - a0) < Q / 2) { part.px = lo(part.px, a0); again = true; } if (Math.abs(max(part.px) - a1) < Q / 2) { part.px = hi(part.px, a1); again = true; }
          if (Math.abs(min(part.py) - b0) < Q / 2) { part.py = lo(part.py, b0); again = true; } if (Math.abs(max(part.py) - b1) < Q / 2) { part.py = hi(part.py, b1); again = true; }
        }
      }
      for (const k of keys) { const a = grid.get(k); if (a) a.push(out.length); else grid.set(k, [out.length]); }
      out.push({ of, part });
    }
  });
  return out;
}

export const enum Floor { Sea, Bare, Water, Grass, Pave, Walk, Road }
export interface Floors { W: number; H: number; use: Uint8Array; mat: Uint8Array; /** The shape that made each cell what it is, or -1. */ of: Int32Array }
/** The cells a shape covers: those whose middle is within it. */
export function cells(s: PlanShape, W: number, H: number, f: (i: number) => void) {
  const p = corners(s), xs = p.map(c => c[0]), ys = p.map(c => c[1]), plain = !s.pts && !s.turn;
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(H, Math.ceil(Math.max(...ys))); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(W, Math.ceil(Math.max(...xs))); x++) if (plain ? x + 0.5 > s.x && x + 0.5 < s.x + s.w && y + 0.5 > s.y && y + 0.5 < s.y + s.h : inside(p, x + 0.5, y + 0.5)) f(y * W + x);
}
/** What every block of ground is: floors one over another by their layer, a road's pavement showing over grass and water, and roads over all. */
export function floors(plan: Plan): Floors {
  const MARGIN = marginOf(plan), [W, H] = plan.size, use = new Uint8Array(W * H), mat = new Uint8Array(W * H), of = new Int32Array(W * H).fill(-1), S = plan.shapes;
  const land = (i: number) => { const x = i % W, y = (i / W) | 0; return x >= MARGIN && y >= MARGIN && x < W - MARGIN && y < H - MARGIN; };
  for (let i = 0; i < W * H; i++) { use[i] = land(i) ? Floor.Bare : Floor.Sea; mat[i] = land(i) ? Mat.Dirt : Mat.Water; }
  const set = (i: number, k: number, what: Floor, m: number) => { if (use[i] !== Floor.Sea) { use[i] = what; mat[i] = m; of[i] = k; } }, lay = (k: number, what: Floor, m: number) => cells(S[k], W, H, i => set(i, k, what, m)), way = new Map(S.flatMap((s, k) => (s.kind === 'road' && !s.bare ? [[k, roadCells(s, W, H)] as const] : [])));
  const of1 = (...kinds: Kind[]) => S.map((s, i) => i).filter(i => kinds.includes(S[i].kind)).sort((a, b) => (S[a].layer ?? 0) - (S[b].layer ?? 0) || a - b);
  const soft = (k: number) => cells(S[k], W, H, i => { if (use[i] !== Floor.Pave) set(i, k, S[k].kind === 'water' ? Floor.Water : Floor.Grass, S[k].kind === 'water' ? Mat.Water : Mat.Grass); }), under = (k: number) => (S[k].layer ?? 0) < 0;
  for (const k of of1('water', 'grass').filter(under)) soft(k);
  for (const k of of1('road').filter(k => way.has(k))) for (const i of way.get(k)!) for (let dy = -PAVE_W; dy <= PAVE_W; dy++) for (let dx = -PAVE_W; dx <= PAVE_W; dx++) set(i + dy * W + dx, k, Floor.Pave, Mat.Pavement);
  for (const k of of1('lane', 'square', 'water', 'grass')) if (S[k].kind === 'water' || S[k].kind === 'grass') { if (!under(k)) soft(k); } else lay(k, Floor.Walk, SURFACE[S[k].surface ?? (S[k].kind === 'lane' ? 'cobble' : 'brick')]);
  for (const k of of1('road').filter(k => way.has(k))) for (const i of way.get(k)!) set(i, k, Floor.Road, Mat.Road);
  return { W, H, use, mat, of };
}

/** The city the game plays on. */
export function buildPlan(plan: Plan): GameMap {
  const MARGIN = marginOf(plan), [W, H] = plan.size, c = new City(W, H, LV, 23, G), { w } = c, F = floors(plan), S = plan.shapes;
  for (const f of ['roofRamps', 'planks', 'ladders', 'parapets']) (c as unknown as Record<string, () => void>)[f] = () => {}; // (nothing is added that the plan does not have)
  c.land({ x0: MARGIN, y0: MARGIN, x1: W - 1 - MARGIN, y1: H - 1 - MARGIN }, G, Mat.Dirt);
  // (a block that a bank crosses is water, and what is land in it is put back in its true shape: groundplan.ts)
  const G0 = groundOf(plan); for (const i of G0.wet) if (F.use[i] !== Floor.Road && F.use[i] !== Floor.Sea) F.use[i] = Floor.Water;
  const runs = (f: (x0: number, x1: number, y: number, i: number) => void) => { for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const i = y * W + x; let e = x; while (e + 1 < W && F.use[i + e + 1 - x] === F.use[i] && F.mat[i + e + 1 - x] === F.mat[i]) e++; f(x, e, y, i); x = e + 1; } };
  runs((x0, x1, y, i) => { if (F.use[i] === Floor.Water) c.water({ x0, y0: y, x1, y1: y }); });
  for (const s of S) if (s.kind === 'road' && !s.pts) { const ns = !!s.dir; c.street(ns ? 'y' : 'x', Math.round(ns ? s.x : s.y), Math.max(MARGIN, Math.round(ns ? s.y : s.x)), Math.min((ns ? H : W) - 1 - MARGIN, Math.round(ns ? s.y + s.h : s.x + s.w) - 1), wideOf(s)); }
  for (const s of S) if (s.kind === 'road' && s.pts) c.net.path(s.oneway ? (s.loop ? 'ring' : 'oneway') : 'street', corners(s).map(([x, y]) => ({ x, y })), wideOf(s), { closed: !!s.loop });
  c.afterRoads();
  runs((x0, x1, y, i) => { if (F.use[i] !== Floor.Water && F.use[i] !== Floor.Road && F.use[i] !== Floor.Sea) c.walk({ x0, y0: y, x1, y1: y }, F.mat[i]); });
  // (a street that only carries lanes keeps what it is paved with)
  for (const s of S) if (s.kind === 'road' && s.bare) for (const i of roadCells(s, W, H)) if (F.use[i] !== Floor.Road) w.mat[w.idx(i % W, Math.floor(i / W), G - 1)] = F.mat[i];
  layGround(plan, G0, w, G);
  for (const { of, part: { step: _, ...p } } of allParts(S)) w.addSolid({ ...p, z0: G + p.z0, z1: G + p.z1, ...(S[of].skinned && (p.mat === Mat.Plain || p.mat === Mat.Stairs || p.mat === Mat.Tree) ? { skinned: true } : {}) });
  const all = { x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: LV - 1 };
  w.zones.push({ type: 'district', name: 'Old Bazaar', ...all }, { type: 'deco', name: 'manual', ...all, params: { kind: 'manual' } });
  if (plan.inland) w.zones.push({ type: 'deco', name: 'inland', ...all, params: { kind: 'inland' } });
  if (!S.some(s => s.kind === 'road')) throw new Error('the plan has no road, and a city needs one');
  const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 }), rad = (s: PlanShape) => ((s.turn ?? 0) * Math.PI) / 180;
  map.spawns = S.filter(s => s.kind === 'start').map(s => ({ x: s.x, y: s.y, z: G, h: rad(s) }));
  if (!map.spawns.length) { const s = S.find(q => q.kind === 'road')!; map.spawns = [{ x: s.x + s.w / 2, y: s.y + s.h / 2, z: G }]; }
  map.parking = S.filter(s => s.kind === 'car').map(s => { const type = CARS.findIndex(c => c.name === s.drive); return { x: s.x, y: s.y, z: G, h: rad(s), ...(type < 0 ? {} : { type }) }; });
  map.spots = (plan.spots ?? []).map(s => ({ x: s.x, y: s.y, z: G, cat: 'street', type: s.type, secs: 25 })); map.props = [];
  return map;
}

// ---------------------------------------------------------------- in words
const WORD: Record<Kind, string> = { building: 'building', temple: 'temple', stairs: 'stair', tree: 'tree', road: 'road', lane: 'lane', square: 'square', grass: 'grass', water: 'water', place: 'place name', start: 'starting point', car: 'parked car', note: 'note' };
/** What to call a shape: its name, or what it is and what it is part of or near. */
export function called(s: PlanShape, all: PlanShape[]): string {
  if (s.kind === 'note') return `note “${s.text ?? ''}”`;
  if (s.name) return s.name; if (s.in) return `${WORD[s.kind]} in ${s.in}`;
  const mx = s.x + s.w / 2, my = s.y + s.h / 2, near = all.filter(o => o.name && o !== s).map(o => ({ o, d: Math.hypot(o.x + o.w / 2 - mx, o.y + o.h / 2 - my) })).sort((a, b) => a.d - b.d)[0];
  return `${WORD[s.kind]}${near && near.d < 40 ? ` near ${near.o.name}` : ''} at ${Math.round(mx)}, ${Math.round(my)}`;
}

