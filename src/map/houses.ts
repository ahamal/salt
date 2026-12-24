// Houses at any angle, as an old Nepali town has them: short rows of square houses that share their side walls, each row turned its
// own way, with alleys between the rows just wide enough to walk down and to jump over. Every house is a true rectangle whatever
// the lane does, so its bricks, tiles and tin are square too: a lane bends because one row stands a few degrees off the next. Within
// a row the roofs run on from one to another (brick terraces, tiled ridges, tin that slopes up from one house's height to the
// next one's). Reusable: a map says where each row stands and what is in it.
//
// The simulation gets a solid for each house and the drawing gets a record of it (render/houses.ts), both worked out here from
// the same plan, so what is seen and what is stood on are one thing.
import { City } from './city';
import { Mat, TOP_FLAT, TOP_PLANE, Zone } from '../sim/world';

export type Pt = [number, number];
export type P3 = [number, number, number];
export type RoofKind = 'flat' | 'gable' | 'tin' | 'stair';
/** A house: its corners (front left, front right, back right, back left, as seen by somebody in the street before it), how high its roof is at its left and right walls, and what it is roofed with. */
export interface House { a: Pt; b: Pt; c: Pt; d: Pt; hl: number; hr: number; roof: RoofKind; tint: number; seed: number; signs: string; /** Which of its side walls are the ends of its row: 1 the right, 2 the left, 3 both. */ ends: number; /** A bazaar house (render/bazaar.ts), with its veranda in front; and whether a creeper grows up it. */ bazaar?: boolean; creeper?: boolean; /** How much wider it gets towards the street, at each end, for every block out from its front wall (less than nothing: narrower). */ flare?: number; /** What is over its shop (PORCH), in which of four styles of rail, and whether its balcony is railed at its left end (1), its right (2), or both (3). */ porch?: number; style?: number; railed?: number }

/** How steep a tiled roof is, how far a stair's landing goes back, and how steep a stair may be (a person walks up 1.0). */
const TILE_GRADE = 0.5, LANDING = 0.85, STEEPEST = 0.95;
const r64 = (v: number) => Math.round(v * 64) / 64, mix = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** How far p is in from the line that runs from `from` to `to` (left to right as seen from outside). */
const inward = (from: Pt, to: Pt, p: Pt) => { const ux = (to[0] - from[0]) / dist(from, to), uy = (to[1] - from[1]) / dist(from, to); return (p[0] - from[0]) * uy - (p[1] - from[1]) * ux; };
/** The part of a polygon where `keep` is not negative (it must change evenly from place to place). */
function cut(poly: Pt[], keep: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = keep(p), b = keep(q); if (a >= 0) out.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) out.push(mix(p, q, a / (a - b))); });
  return out;
}
export interface Face { poly: P3[]; kind: 'flat' | 'slope' | 'tin' | 'steps' }
/** The faces of a house's roof: each a flat polygon with the height of every corner above the street. The simulation's solids and the drawing both come from these. */
export function roofFaces(h: House): Face[] {
  const quad = [h.a, h.b, h.c, h.d], at = (ps: Pt[], z: (p: Pt) => number): P3[] => ps.map(p => [p[0], p[1], z(p)]);
  if (h.roof === 'gable') {
    // two slopes, up from the front wall and up from the back; they meet where the two are equally far off, which is the ridge
    const f = (p: Pt) => inward(h.a, h.b, p), k = (p: Pt) => inward(h.c, h.d, p);
    return [{ kind: 'slope', poly: at(cut(quad, p => k(p) - f(p)), p => h.hl + TILE_GRADE * f(p)) }, { kind: 'slope', poly: at(cut(quad, p => f(p) - k(p)), p => h.hl + TILE_GRADE * k(p)) }];
  }
  if (h.roof === 'tin') {
    // one sheet, from the lower side wall up to the higher
    const up = h.hr > h.hl, lo: [Pt, Pt] = up ? [h.d, h.a] : [h.b, h.c], hi = up ? mix(h.b, h.c, 0.5) : mix(h.a, h.d, 0.5), g = 1 / inward(lo[0], lo[1], hi), base = Math.min(h.hl, h.hr);
    return [{ kind: 'tin', poly: at(quad, p => base + g * inward(lo[0], lo[1], p)) }];
  }
  if (h.roof === 'stair') {
    // steps up from the street between two houses, and a landing level with their roofs
    const f = (p: Pt) => inward(h.a, h.b, p), run = Math.min(f(h.c), f(h.d)) - LANDING;
    return [{ kind: 'steps', poly: at(cut(quad, p => run - f(p)), p => (h.hl * f(p)) / run) }, { kind: 'flat', poly: at(cut(quad, p => f(p) - run), () => h.hl) }];
  }
  return [{ kind: 'flat', poly: at(quad, () => h.hl) }];
}
/** Written into a map's record and read back out of it. */
export const housePts = (s: string): Pt[] => s.split(' ').map(p => p.split(',').map(Number) as Pt);

/**
 * One house of a row: what it is roofed with, how many storeys, how wide and how deep, and how far back from the row's front it
 * stands. 'up' and 'down' are tin roofs that rise or fall by a storey to the next house. A 'stair' is stone steps between two houses,
 * from the street to their roofs: it needs to be at least 4.25 deep to climb three storeys. An 'alley' is a gap of that width,
 * straight and the same width all the way through, paved as far back as it is deep.
 */
export type Lot = [what: 'flat' | 'gable' | 'up' | 'down' | 'stair' | 'alley', storeys: number, wide: number, deep: number, back?: number];
/** A line that may curve: where it begins, which way it sets off (degrees), and the stretches it is made of (how long, and how many degrees it turns in that length: to the right, or if less than nothing to the left). Beyond the last it runs straight on. */
export interface Path { x: number; y: number; turn: number; parts?: [len: number, bend: number][] }
/** A row: where its front begins, which way it runs (degrees: 0 east, 90 south, 180 west, 270 north, with the street on the left hand and the houses on the right), and what is in it. */
export interface Row extends Path { lots: Lot[]; /** Houses that do not stand quite in line: how far, in degrees, the wall between two of them may be turned out of true. (The same number with its sign changed turns each the other way.) */ sway?: number; signs?: string[]; /** The houses of an old hill bazaar: each stands back by VERANDA behind posts on a stone step, under a balcony that runs along the whole row. */ bazaar?: boolean }
/** A street with houses down both sides, its middle the path; and half its width from front to front. The left side's lots are listed from the far end back. */
export interface Street extends Path { parts: [len: number, bend: number][]; half: number; right: Lot[]; left: Lot[]; signs?: string[]; bazaar?: boolean }
/** How far a curved street's paving runs in under the houses' steps: their fronts are straight and the street is not, and the ground would show between. */
const UNDER_STEP = 0.2;
/**
 * A bazaar house's veranda: how deep it is; and above the street, the top of its step, the underside and the floor of the balcony over it, and the top of the rail.
 * (A person needs 0.9 over the step to walk there, and gets over anything lower than 0.36 without climbing.)
 */
export const VERANDA = 0.8, STEP_UP = 0.125, UNDER = 1.03125, BALCONY = 1.15625, RAIL = 1.5625;
/** What a bazaar house has over its shop: a balcony with a rail; a sloping canopy (as high as CANOPY at its edge and at the wall); or nothing, its front coming straight down to the street. */
export const PORCH = { balcony: 0, canopy: 1, flush: 2 } as const, CANOPY: [number, number] = [1.125, 1.4375];
/** Where the posts of a veranda `wide` across stand, from its left end: between one bay of the front and the next, `bays` of them, so that none is in front of a door. */
export const verandaPosts = (wide: number, bays: number): number[] => Array.from({ length: bays + 1 }, (_, i) => Math.max(0.12, Math.min(wide - 0.12, (wide * i) / bays)));
/** How many bays a front is drawn in: one to a block. */
export const baysOf = (p: Pt, q: Pt): number => Math.max(1, Math.round(dist(p, q)));

/** Where a point is: so far along a path and so far to the right of it; and which way the path runs there (radians). */
export type Along = (s: number, right: number) => { x: number; y: number; h: number };
const along = (o: Path): Along => (s, right) => {
  let x = o.x, y = o.y, h = (o.turn * Math.PI) / 180;
  for (const [len, bend] of [...(o.parts ?? []), [Infinity, 0]]) {
    const t = Math.min(s, len), b = (bend * Math.PI) / 180;
    if (b) { const r = len / b, h1 = h + t / r; x += r * (Math.sin(h1) - Math.sin(h)); y -= r * (Math.cos(h1) - Math.cos(h)); h = h1; } else { x += Math.cos(h) * t; y += Math.sin(h) * t; }
    s -= t; if (s <= 0) break;
  }
  return { x: x - Math.sin(h) * right, y: y + Math.cos(h) * right, h };
};

export class Houses {
  all: House[] = [];
  private n = 0;
  constructor(private c: City) {}

  /** Put one house up. */
  house(h: House): House {
    const w = this.c.w, G = this.c.G; for (const k of ['a', 'b', 'c', 'd'] as const) h[k] = [r64(h[k][0]), r64(h[k][1])];
    for (const f of roofFaces(h)) {
      const px = f.poly.map(p => p[0]), py = f.poly.map(p => p[1]);
      if (f.kind === 'flat') { w.addSolid({ px, py, z0: G, z1: G + f.poly[0][2], top: TOP_FLAT, mat: Mat.Brick, skinned: true }); continue; }
      // (a plane, from three of its corners)
      const [p, q, r] = f.poly, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], det = ux * vy - uy * vx;
      const a = (uz * vy - vz * uy) / det, b = (ux * vz - vx * uz) / det;
      w.addSolid({ px, py, z0: G, z1: G + p[2], top: TOP_PLANE, a, b, cx: p[0], cy: p[1], mat: f.kind === 'steps' ? Mat.Stone : f.kind === 'tin' ? Mat.MetalDeck : Mat.Tile, skinned: true });
    }
    const pts = [h.a, h.b, h.c, h.d]; this.claim(pts);
    this.record('house', 'House ' + ++this.n, pts, Math.max(h.hl, h.hr) + 2, { hl: h.hl, hr: h.hr, roof: h.roof, tint: h.tint, seed: h.seed, signs: h.signs, ends: h.ends, ...(h.bazaar ? { bazaar: 1, creeper: h.creeper ? 1 : 0, flare: h.flare ?? 0, porch: h.porch ?? 0, style: h.style ?? 0, railed: h.railed ?? 0 } : {}) });
    this.all.push(h); return h;
  }

  /**
   * Pave a strip with stones laid along it, whatever way it runs: `at` is where it is, from s0 to s1 along it and `half` to each side. 'flags'
   * are big slabs, 'setts' small ones. `over`: its end lies on top of another paving. Drawn with the ground (render/ground.ts).
   */
  pave(at: Along, s0: number, s1: number, half: number, stone: 'flags' | 'setts', over = false) {
    const n = Math.max(1, Math.round((s1 - s0) / 0.5)), pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const p = at(s0 + ((s1 - s0) * i) / n, 0); return [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000]; });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), G = this.c.G;
    this.c.w.zones.push({ type: 'deco', name: 'paving', x0: Math.floor(Math.min(...xs) - half), y0: Math.floor(Math.min(...ys) - half), x1: Math.ceil(Math.max(...xs) + half) - 1, y1: Math.ceil(Math.max(...ys) + half) - 1, l0: G, l1: G, params: { kind: 'paving', pts: pts.map(p => p.join(',')).join(' '), half, stone, ...(over ? { over: 1 } : {}) } });
  }

  /** What is solid of a veranda: the step, the posts, and the balcony with its rail or the canopy. `at`: a point so far along from its left end and so far back from the street. (Drawn by render/bazaar.ts.) */
  private veranda(at: (a: number, d: number) => Pt, wide: number, bays: number, porch: number, railed: number) {
    const G = this.c.G, put = (a0: number, a1: number, d0: number, d1: number, z0: number, z1: number, mat: number, small = false) => { const p = [at(a0, d0), at(a1, d0), at(a1, d1), at(a0, d1)]; this.c.w.addSolid({ px: p.map(q => q[0]), py: p.map(q => q[1]), z0: G + z0, z1: G + z1, mat, skinned: true, ...(small ? { roof: true } : {}) }); return p; };
    this.claim(put(0, wide, 0, VERANDA, 0, STEP_UP, Mat.Stone));
    if (porch === PORCH.canopy) {
      const p = [at(0, 0), at(wide, 0), at(wide, VERANDA), at(0, VERANDA)], ux = (p[1][0] - p[0][0]) / wide, uy = (p[1][1] - p[0][1]) / wide, g = (CANOPY[1] - CANOPY[0]) / VERANDA;
      this.c.w.addSolid({ px: p.map(q => q[0]), py: p.map(q => q[1]), z0: G + UNDER, z1: G + CANOPY[0], top: TOP_PLANE, a: uy * g, b: -ux * g, cx: p[0][0], cy: p[0][1], mat: Mat.Tile, skinned: true });
    } else {
      put(0, wide, 0, VERANDA, UNDER, BALCONY, Mat.Timber); put(0, wide, 0.02, 0.07, BALCONY, RAIL, Mat.Timber, true);
      if (railed & 1) put(0.02, 0.07, 0.07, VERANDA, BALCONY, RAIL, Mat.Timber, true); if (railed & 2) put(wide - 0.07, wide - 0.02, 0.07, VERANDA, BALCONY, RAIL, Mat.Timber, true);
    }
    for (const a of verandaPosts(wide, bays)) put(a - 0.08, a + 0.08, 0.04, 0.2, STEP_UP, UNDER, Mat.Timber, true);
  }

  /** Put a row of them up. What comes back says where a point is, so far along the row's front and so far to the right of it (towards the houses). */
  row(r: Row): Along {
    const at = along(r); this.lay(s => at(s, 0), r.lots, r); return at;
  }
  /**
   * Put up both sides of a street that curves. Every house is turned to face the street where it stands, and is as wide at the back as the
   * curve leaves it: narrower on the inside of a bend, wider on the outside, by the same at both ends, so that its front and its back are
   * square to its own middle line and nothing on it is skewed. What comes back says where a point is: so far along the middle of the
   * street and so far to the right of it, and which way the street runs there.
   */
  street(o: Street): Along {
    const at = along(o), L = o.parts.reduce((n, q) => n + q[0], 0);
    this.pave(at, 0, L, o.half + UNDER_STEP, 'flags');
    this.lay(s => at(s, o.half), o.right, o);
    this.lay(s => { const p = at(L - s, -o.half); return { ...p, h: p.h + Math.PI }; }, o.left, { ...o, x: o.x + 7.3 });
    return at;
  }

  /** Pave a lane, `half` to each side of its path. */
  lane(o: Path & { parts: [len: number, bend: number][] }, half: number, stone: 'flags' | 'setts') { this.pave(along(o), 0, o.parts.reduce((n, q) => n + q[0], 0), half, stone); }

  /** Lay lots side by side along a line, the houses on its right. `line`: where it is, and which way it runs, so far along. */
  private lay(line: (s: number) => { x: number; y: number; h: number }, lots: Lot[], r: { x: number; y: number; signs?: string[]; bazaar?: boolean; sway?: number }) {
    const rnd = (k: number) => { const v = Math.sin(r.x * 12.9898 + r.y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    /** How far out of true the wall at the near end of lot i is (all of them, if the row is one that sways). */
    const lean = (i: number) => (r.sway ? ((rnd(i + 40) * 2 - 1) * r.sway * Math.PI) / 180 : 0);
    // what each house has over its shop, and the style of its rail: never the same as next door's
    const porches = lots.map((_, i) => { const v = rnd(i + 20); return v < 0.6 ? PORCH.balcony : v < 0.8 ? PORCH.canopy : PORCH.flush; }), style0 = Math.floor(rnd(11) * 4);
    let s = 0, p: Pt = [line(0).x, line(0).y], h0 = line(0).h + lean(0);
    const gap = (i: number) => i < 0 || i >= lots.length || lots[i][0] === 'alley';
    lots.forEach(([what, storeys, wide, deep, forward = 0], i) => {
      // how far along the line this one's far corner is
      const from = line(s); let lo = s, hi = s + wide * 1.5; for (let q = 0; q < 40; q++) { const m = (lo + hi) / 2, e = line(m); if (Math.hypot(e.x - from.x, e.y - from.y) < wide) lo = m; else hi = m; } s = lo;
      // its two side walls stand square to the line at each end, and its front faces half way between them. (An alley's two sides are parallel: what the line turns there, the next house takes up)
      const h1 = what === 'alley' ? h0 : line(s).h + lean(i + 1), h = (h0 + h1) / 2, slant = (h1 - h0) / 2, p0 = p, p1: Pt = [p0[0] + Math.cos(h) * wide, p0[1] + Math.sin(h) * wide], a0 = h0, a1 = h1; p = p1; h0 = h1;
      if (what === 'alley') { this.pave((d, q) => ({ x: (p0[0] + p1[0]) / 2 - Math.sin(h) * d - Math.cos(h) * q, y: (p0[1] + p1[1]) / 2 + Math.cos(h) * d - Math.sin(h) * q, h: h + Math.PI / 2 }), r.bazaar ? UNDER_STEP / 2 : 0, deep, wide / 2, r.bazaar ? 'flags' : 'setts', r.bazaar); return; }
      const stair = what === 'stair', porch = porches[i], back = forward + (r.bazaar && porch !== PORCH.flush ? VERANDA : 0), hl = what === 'up' ? storeys + 1 : what === 'down' ? storeys - 1 : storeys;
      if (stair && storeys / (deep - LANDING) > STEEPEST) throw new Error(`a stair of ${storeys} storeys is too steep on a house ${deep} deep`);
      /** A point so far across it (0 to 1, the way the line runs) and so far back from its front. */
      const at = (t: number, d: number): Pt => { const e = d / Math.cos(slant); return mix([p0[0] - Math.sin(a0) * e, p0[1] + Math.cos(a0) * e], [p1[0] - Math.sin(a1) * e, p1[1] + Math.cos(a1) * e], t); };
      // (the far end of the row is on the left of somebody looking at its front)
      const signs = r.signs && !stair && wide >= 3.4 && rnd(i) < 0.6 ? r.signs[r.bazaar ? i % r.signs.length : Math.floor(rnd(i + 9) * r.signs.length)] : '';
      const tint = r.bazaar ? (Math.floor(rnd(3) * 6) + i) % 6 : Math.floor(rnd(i + 3) * 4); // (in a bazaar no two neighbours wear the same coat)
      // (a balcony is railed at an end where nothing stands against it: not where the next house's balcony carries on, or its wall comes forward)
      const bare = (k: number) => gap(k) || porches[k] === PORCH.canopy, railed = porch === PORCH.balcony ? (bare(i + 1) ? 1 : 0) + (bare(i - 1) ? 2 : 0) : 0;
      this.house({ a: at(1, back), b: at(0, back), c: at(0, deep), d: at(1, deep), hl, hr: storeys, roof: stair ? 'stair' : what === 'gable' ? 'gable' : what === 'flat' ? 'flat' : 'tin', tint, seed: Math.floor(rnd(i + 5) * 97), signs, ends: (gap(i - 1) ? 1 : 0) + (gap(i + 1) ? 2 : 0), bazaar: r.bazaar, creeper: r.bazaar && porch !== PORCH.flush && i % 3 === 1, flare: Math.tan(slant), porch, style: (style0 + i * 3) % 4, railed });
      if (r.bazaar && porch !== PORCH.flush) this.veranda((a, d) => at(1 - a / wide, forward + d), wide, baysOf(at(1, back), at(0, back)), porch, railed);
    });
  }

  private record(kind: string, name: string, pts: Pt[], top: number, more: Record<string, number | string>) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), G = this.c.G;
    const z: Zone = { type: 'deco', name, x0: Math.floor(Math.min(...xs)), y0: Math.floor(Math.min(...ys)), x1: Math.ceil(Math.max(...xs)) - 1, y1: Math.ceil(Math.max(...ys)) - 1, l0: G, l1: G + Math.ceil(top), params: { kind, pts: pts.map(p => p[0] + ',' + p[1]).join(' '), ...more } };
    this.c.w.zones.push(z);
  }
  /** Mark the ground it stands on as built. */
  private claim(poly: Pt[]) {
    const c = this.c, xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) {
      const m: Pt = [x + 0.5, y + 0.5]; if (c.w.inb(x, y) && poly.every((p, i) => inwardAny(poly, i, m))) c.use[c.i2(x, y)] = 3;
    }
  }
}
/** Whether m is on the inner side of side i, whichever way round the polygon goes. */
function inwardAny(poly: Pt[], i: number, m: Pt): boolean {
  let area = 0; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const p = poly[i], q = poly[(i + 1) % poly.length]; return ((q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0])) * area >= 0;
}
