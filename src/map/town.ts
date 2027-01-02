// Lays out a city from a short description of it: rivers, streets, places and districts in, a plan of every shape out (plan.ts). docs/archive/KATHMANDU.md says why it goes
// the way it does. Streets come first. What is left of the land between them is cut into blocks, and the blocks into houses, so that no two
// things can claim the same ground, and houses that stand side by side are cut from one line and share it.
import { P, Piece, Near, diced, join, merge, cut, common, grow, band, areaOf, pieceArea, plainer, lighter, fill } from './outline';
import { corners, parts, isFloor, wideOf, type Plan, type PlanShape, type Colour, type Surface } from './plan';
import { roadShape, roadLine, thin } from './groundplan';
import { Rng } from '../sim/rng';
import { PT, Wp } from '../sim/data/weapons';

/** A road for cars (its lanes, 2 or 4) or a lane on foot (its width), along a smooth line through its points. */
export interface Street { name: string; at: P[]; lanes?: 2 | 4; foot?: number; loop?: boolean; oneway?: boolean; paved?: Surface; /** Straight from point to point, each corner rounded to this radius, and an end that stops near another road is carried to the middle of it. (Without it the line goes smoothly through its points.) */ round?: number }
/** How a district is built: how deep and wide its houses are, how high in blocks (one picked for each block, and its houses a little either side), their colours, and the ground's. */
export interface Style { deep: number; wide: [number, number]; high: number[]; colours: Colour[]; paved: Surface; court: Surface; /** No two blocks alike: some round a park, some open on to the street, some flats on a lawn. */ vary?: boolean; /** The most ground a block may cover, and how long it may be, before an alley is cut through it. */ most: number; long: number; /** Grown up anyhow: small uneven plots, crooked lanes between them, and every house as high as it likes. */ jumble?: boolean;
  /** Orderly: blocks with straight sides and no sharp corners, cut by alleys that are open at both ends, their houses square to the street. 'court': houses all round a shared court with two ways in, as in the old towns. 'rows': two rows back to back. 'garden': rows, and some blocks round a lawn. A block is no broader than `broad`. */ tidy?: 'court' | 'rows' | 'garden'; broad?: number; /** A terrace: every house of one height and one colour. */ even?: boolean; /** Its courts may be very small: a yard three blocks across will do. */ nook?: boolean; /** How wide its alleys are: 2 if nothing is said. */ alley?: number; /** Of its alleys, the share that somebody has built across at one end. */ stops?: number }
export interface District { name: string; style: string; area: P[] }
/** `rows`: houses in one line along one side of a road, in open country; or, along a lane, a bazaar's shops, which are set down before anything else in the town, with a back lane behind them. */
export interface Row { road: string; side: 1 | -1; from: number; to: number; style: string }
export interface CityPlan {
  name: string; size: [number, number]; /** How much open land there is round it on every side, where the hills stand. */ edge: number; rivers: { name: string; at: P[]; wide: number }[]; streets: Street[]; styles: Record<string, Style>; districts: District[]; rows: Row[];
  /** Where each place stands: its north-west corner. */
  places: Record<string, P>; /** Greens beside what is built: kept clear, and planted. */ greens: P[][];
  /** Names written on the map for parts of the city and for streets, which are not places of their own. */ names?: Record<string, P>;
}
/** A place as it is kept (maps/kathmandu.places.json): its shapes, measured from its own north-west corner. */
export type Places = Record<string, { size: number[]; shapes: Omit<PlanShape, 'id'>[] }>;

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]], len = (a: P) => Math.hypot(a[0], a[1]), dist = (a: P, b: P) => len(sub(a, b)), mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const unit = (a: P): P => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; }, r2 = (v: number) => Math.round(v * 100) / 100, r64 = (v: number) => Math.round(v * 64) / 64;
/** A ring turned to run so that what it goes round is on the left of (y down: on the right of) every side. */
const sunwise = (r: P[]) => (areaOf(r) < 0 ? r.slice().reverse() : r);
const turnAt = (a: P, b: P, c: P) => { const u = unit(sub(b, a)), v = unit(sub(c, b)); return Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); };
/** The widest circle that fits in a piece, near enough. */
function roomIn(p: Piece[]): number { let lo = 0, hi = 40; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (grow(p, -m).length) lo = m; else hi = m; } return lo; }
/** The way a ring lies: the angle of the narrowest box round it, the box's middle, and its size along and across. */
function lie(r: P[]): { a: number; mid: P; long: number; wide: number } {
  let best = { a: 0, mid: [0, 0] as P, long: 0, wide: 1e9 };
  for (let k = 0; k < r.length; k++) {
    const d = sub(r[(k + 1) % r.length], r[k]); if (len(d) < 0.8) continue; const a = Math.atan2(d[1], d[0]), c = Math.cos(a), s = Math.sin(a);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, y] of r) { const u = x * c + y * s, v = y * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    if ((u1 - u0) * (v1 - v0) < best.long * best.wide || best.wide === 1e9) { const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, mid: P = [mu * c - mv * s, mu * s + mv * c]; best = u1 - u0 >= v1 - v0 ? { a, mid, long: u1 - u0, wide: v1 - v0 } : { a: a + Math.PI / 2, mid, long: v1 - v0, wide: u1 - u0 }; }
  }
  return best;
}
/** A long box lying at angle a, from u0 to u1 along and v0 to v1 across, about a point. */
const slab = (mid: P, a: number, u0: number, u1: number, v0: number, v1: number): Piece[] => { const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): P => [mid[0] + u * c - v * s, mid[1] + u * s + v * c]; return join([[at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]]); };

export interface Laid { plan: Plan; /** For the test and the tool: how many blocks were built each way. */ made: { round: number; across: number; houses: number; courts: number } }

/** The description moved over by its edge, so that its own numbers begin where the city does. */
function shifted(c: CityPlan): CityPlan {
  const m = (p: P): P => [p[0] + c.edge, p[1] + c.edge], all = (l: P[]) => l.map(m);
  return { ...c, rivers: c.rivers.map(r => ({ ...r, at: all(r.at) })), streets: c.streets.map(s => ({ ...s, at: all(s.at) })), districts: c.districts.map(d => ({ ...d, area: all(d.area) })), places: Object.fromEntries(Object.entries(c.places).map(([k, p]) => [k, m(p)])), greens: c.greens.map(all), names: Object.fromEntries(Object.entries(c.names ?? {}).map(([k, p]) => [k, m(p)])) };
}
/** Streets of straights and round corners, given as points close enough together for a smooth line through them to be the same. */
function straightened(streets: Street[]): Street[] {
  const drawn = (s: Street): P[] => {
    if (!s.round) return s.at; const V = s.at, n = V.length, o: P[] = [], last = s.loop ? n : n - 1, put = (p: P) => { if (!o.length || dist(o[o.length - 1], p) > 0.4) o.push(p); }, cut = (i: number) => { const a = V[(i + n - 1) % n], v = V[i], b = V[(i + 1) % n], t = Math.abs(turnAt(a, v, b)); return Math.min(s.round! * Math.tan(t / 2), dist(a, v) * 0.48, dist(v, b) * 0.48); };
    const run = (a: P, b: P) => { const m = Math.max(1, Math.round(dist(a, b) / 7)); for (let k = 0; k <= m; k++) put(mix(a, b, k / m)); };
    for (let i = 0; i < last; i++) {
      const a = V[i], b = V[(i + 1) % n], L = dist(a, b), c0 = s.loop || i > 0 ? cut(i) : 0, c1 = s.loop || i + 1 < n - 1 ? cut((i + 1) % n) : 0; run(mix(a, b, c0 / L), mix(b, a, c1 / L));
      if (c1 > 0.05) { const c = V[(i + 2) % n], p = mix(b, a, c1 / L), q = mix(b, c, c1 / dist(b, c)), t = turnAt(a, b, c), R = c1 / Math.tan(Math.abs(t) / 2), e = unit(sub(b, a)), k = Math.sign(t), m: P = [p[0] - e[1] * R * k, p[1] + e[0] * R * k], a0 = Math.atan2(p[1] - m[1], p[0] - m[0]), steps = Math.max(2, Math.ceil((Math.abs(t) * R) / 3)); for (let j = 1; j < steps; j++) put([m[0] + R * Math.cos(a0 + (t * j) / steps), m[1] + R * Math.sin(a0 + (t * j) / steps)]); put(q); }
    }
    if (s.loop && dist(o[0], o[o.length - 1]) < 0.5) o.pop(); return o;
  };
  const lines = new Map(streets.map(s => [s, drawn(s)]));
  /** Where a street's end is carried to: straight on (or back) the way it was going to the road it stops near; or if that way misses, to the nearest point of it. */
  const on = (p: P, before: P, of: Street): P => {
    const u = unit(sub(p, before)); let ahead = p, least = 9, near = p, close = 6;
    for (const [o, l] of lines) { if (o === of || (of.lanes && !o.lanes)) continue; for (let i = 0; i < l.length - (o.loop ? 0 : 1); i++) {
      const a = l[i], b = l[(i + 1) % l.length], e = sub(b, a), d = u[0] * e[1] - u[1] * e[0], w = sub(a, p);
      if (Math.abs(d) > 0.35 * len(e)) { const s = (w[0] * e[1] - w[1] * e[0]) / d, t = (w[0] * u[1] - w[1] * u[0]) / d; if (t >= -0.02 && t <= 1.02 && Math.abs(s) < least) { least = Math.abs(s); ahead = [p[0] + u[0] * s, p[1] + u[1] * s]; } }
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1))), q = mix(a, b, t), g = dist(p, q); if (g < close) { close = g; near = q; }
    } }
    return least < 9 ? ahead : near;
  };
  return streets.map(s => { if (!s.round) return s; if (s.loop) return { ...s, at: lines.get(s)! }; const at = s.at.slice(); const n = at.length; at[0] = on(s.at[0], s.at[1], s); at[n - 1] = on(s.at[n - 1], s.at[n - 2], s); return { ...s, at: drawn({ ...s, at }) }; });
}
export function layCity(described: CityPlan, places: Places): Laid {
  const moved = shifted(described), city = { ...moved, streets: straightened(moved.streets) }, MARGIN = 0, [W, H] = city.size, rng = new Rng(20261227), out: PlanShape[] = []; let seq = 0;
  /** Everything is drawn by lot from a seed of its own (a block's from where it stands, a road's from its name), so that a change in one place does not shuffle the houses of another. */
  const lot = (of: string) => { let h = 2166136261; for (let i = 0; i < of.length; i++) h = Math.imul(h ^ of.charCodeAt(i), 16777619); rng.seed(h >>> 0); rng.next(); }, lotAt = (of: string, p: Piece) => { const l = p.out.reduce((a, q) => [a[0] + q[0] / p.out.length, a[1] + q[1] / p.out.length], [0, 0]); lot(`${of} ${Math.round(l[0] / 2)} ${Math.round(l[1] / 2)}`); };
  const id = (k: string) => k + (++seq).toString(36), made = { round: 0, across: 0, houses: 0, courts: 0 };
  /** A shape from an outline on the map. */
  const from = (kind: PlanShape['kind'], at: P[], more: Partial<PlanShape>): PlanShape => {
    // (every corner on a sixty-fourth, as the map file keeps them, so that one two houses share is one point for both)
    const q = at.map(([x, y]): P => [r64(x), r64(y)]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(0.01, Math.max(...xs) - x), h = Math.max(0.01, Math.max(...ys) - y);
    return { id: id('k'), kind, x, y, w, h, pts: q.map(p => [Math.round(((p[0] - x) / w) * 1e6) / 1e6, Math.round(((p[1] - y) / h) * 1e6) / 1e6]), ...more };
  };
  const add = (...a: Parameters<typeof from>) => { const s = from(...a); out.push(s); return s; };
  /** A piece of ground as shapes: one with a hole in it is given as strips, since a shape is a single outline. */
  const lay = (kind: PlanShape['kind'], ps: Piece[], more: Partial<PlanShape>) => { for (const p of ps) if (!p.holes.length) add(kind, plainer(p.out, 0.02), more); else { const l = lie(p.out); for (let k = 0, n = Math.ceil(l.long / 6); k < n; k++) for (const q of common([p], slab(l.mid, l.a, -l.long / 2 + (l.long * k) / n, -l.long / 2 + (l.long * (k + 1)) / n, -200, 200))) add(kind, q.out, more); } };

  // ---------------------------------------------------------------- the land, the water and the streets
  const whole: Piece[] = [{ out: [[MARGIN, MARGIN], [W - MARGIN, MARGIN], [W - MARGIN, H - MARGIN], [MARGIN, H - MARGIN]], holes: [] }];
  add('grass', [[0, 0], [W, 0], [W, H], [0, H]], { layer: -9, name: 'Green all round' });
  const line = (at: P[], loop = false) => roadLine({ ...from('road', at, { loop }), id: '' }); seq = 0;
  const rivers = city.rivers.map(r => { const b = lighter(band(thin(line(r.at)), r.wide / 2), 0.04); for (const p of b) add('water', p.out, { layer: -5, name: r.name }); return b; }), water = merge(...rivers);
  const roads = city.streets.filter(s => s.lanes).map(s => add('road', s.at, { name: s.name, lanes: s.lanes, loop: s.loop, oneway: s.oneway }));
  const { both } = roadShape(roads), lines = new Map(city.streets.map(s => [s.name, line(s.at, s.loop)]));
  const walks = city.streets.filter(s => s.foot).map(s => ({ s, b: lighter(band(thin(lines.get(s.name)!), s.foot! / 2)) })), onFoot = merge(...walks.map(w => w.b));
  // (a bridge: a road or a lane over water, with a low wall down each side of it)
  const bridge = common(merge(both, onFoot), grow(water, 0.4));

  // ---------------------------------------------------------------- the places, set down whole
  let layer = 100; const taken: Piece[][] = [];
  for (const [name, [px, py]] of Object.entries(city.places)) {
    const it = places[name]; if (!it) throw new Error(`there is no place called ${name}`);
    const own = it.shapes.map(s => ({ ...s, id: id('p'), x: r2(s.x + px), y: r2(s.y + py), in: s.in ?? name, ...(isFloor(s as PlanShape) ? { layer: ++layer } : {}) }) as PlanShape); out.push(...own);
    taken.push(join(own.filter(s => s.kind !== 'place' && s.kind !== 'car' && (s.from ?? 0) < 2.5).flatMap(s => (isFloor(s) ? [corners(s) as P[]] : parts(s).map(p => p.px.map((x, i) => [x, p.py[i]] as P))))));
  }
  for (const [name, [x, y]] of Object.entries(city.names ?? {})) out.push({ id: id('n'), kind: 'place', name, x: x - 6, y: y - 2, w: 12, h: 4 });
  const wrong: string[] = [], held = merge(...taken), greens = city.greens.length ? join(city.greens) : [];
  Object.keys(city.places).forEach((n, i) => { for (const p of common(taken[i], both)) if (pieceArea(p) > 1) wrong.push(`${n} by ${pieceArea(p).toFixed(1)} at ${p.out[0].map(Math.round).join(', ')}`); for (let k = 0; k < i; k++) if (common(taken[i], taken[k]).some(p => pieceArea(p) > 0.3)) wrong.push(`${n} and ${Object.keys(city.places)[k]}`); });
  if (wrong.length) throw new Error(`places that stand in a road, or in one another: ${wrong.join('; ')}`);

  // ---------------------------------------------------------------- districts: paved all over, and cut into blocks
  let used = merge(both, onFoot, held, greens, grow(water, 4, true)); let blockN = 0, flats = ''; const parks: Piece[] = [];
  const ways = new Map<Surface, Piece[][]>(), behind: Piece[] = [], lanesCut: Piece[][] = [], shut = new Near(diced(held));
  /** Whether a house's front looks on to open ground: not on to the back of a place, or a wall of one. */
  const looksOut = (h: P[]) => { const m = mix(h[0], h[1], 0.5), e = unit(sub(h[1], h[0])), x = m[0] + e[1] * 0.9, y = m[1] - e[0] * 0.9, q: P[] = [[x - 0.4, y - 0.4], [x + 0.4, y - 0.4], [x + 0.4, y + 0.4], [x - 0.4, y + 0.4]]; return !common([{ out: q, holes: [] }], shut.by(q)).length; };
  const homes = new Near(), paint = new Map<Piece, { colour: Colour; high: number; shape: PlanShape }>();
  const house = (q: P[], st: Style, base: number, k: number, where: string, more: Partial<PlanShape> = {}) => {
    // (its outline was made a little plainer than its plot's: whatever that carried over on to a place is given back)
    { const by = shut.by(q); if (by.length && common([{ out: sunwise(q), holes: [] }], by).some(p => pieceArea(p) > 0.02)) { const c = cut([{ out: sunwise(q), holes: [] }], by).sort((a, b) => pieceArea(b) - pieceArea(a))[0]; if (c && !c.holes.length) q = plainer(c.out, 0.02); } }
    // no house has the colour of one it touches, or stands level with it, so that each can be told from the next
    const wider = grow([{ out: sunwise(q), holes: [] }], 0.12), near = homes.by(wider[0]?.out ?? q).map(p => ({ p, h: paint.get(p)! })).filter(o => common(wider, [o.p]).some(c => pieceArea(c) > 0.06)), n = st.colours.length;
    let colour = st.colours[k % n]; for (let i = 0; i < n; i++) { const c = st.colours[(k + i) % n]; if (!near.some(o => o.h.colour === c)) { colour = c; break; } }
    const lifts = [0, 0.5, -0.4, 0.25, -0.2, 0.75, -0.6, 1], room = (v: number) => Math.min(1, ...near.map(o => Math.abs(o.h.high - v))); let high = 0, best = -1;
    for (let i = 0; i < 8; i++) { const v = r2(Math.max(2, base + lifts[(k + i) % 8])), r = Math.min(0.3, room(v)); if (r > best + 1e-6) { best = r; high = v; } } if (st.even) { high = base; colour = st.colours[0]; }
    const own: Piece = { out: sunwise(q), holes: [] }; made.houses++;
    const shape = add('building', q, { high, colour, in: where, ...more }); homes.add(own); paint.set(own, { colour, high, shape }); return shape;
  };
  /** An alley through any block that is too big, or has a hole in it, and again until none is. */
  const split = (p: Piece, st: Style, deep = 0): Piece[] => {
    const l = lie(plainer(p.out, 0.4)), hole = p.holes[0];
    if (deep > 9 || (!hole && pieceArea(p) <= st.most && l.long <= st.long)) return [p];
    const c = Math.cos(l.a), s = Math.sin(l.a); let u = hole ? (() => { const m = hole.reduce((a, q) => [a[0] + q[0] / hole.length, a[1] + q[1] / hole.length] as P, [0, 0] as P); return (m[0] - l.mid[0]) * c + (m[1] - l.mid[1]) * s; })() : 0;
    if (!hole && l.long > st.long * 2) u = -l.long / 2 + l.long / Math.ceil(l.long / st.long);
    const a = rng.range(-0.05, 0.05), way = slab([l.mid[0] + u * c, l.mid[1] + u * s], l.a + a, -1.1, 1.1, -300, 300);
    lanesCut.push(common([p], way)); return cut([p], way).flatMap(q => (pieceArea(q) > 10 ? split(q, st, deep + 1) : []));
  };
  /** A row of houses all round, with a court in the middle. Null if the block is not the shape for it. */
  const round = (ring: P[], st: Style, d: number): { houses: P[][]; edge: number[]; court: Piece[] } | null => {
    // (a very sharp corner is cut off: no house could stand in it)
    let V = sunwise(ring); V = V.flatMap((v, i) => { const a = V[(i + V.length - 1) % V.length], b = V[(i + 1) % V.length]; return Math.PI - turnAt(a, v, b) < 1.05 ? [mix(v, a, Math.min(0.45, 3.2 / dist(v, a))), mix(v, b, Math.min(0.45, 3.2 / dist(v, b)))] : [v]; });
    const n = V.length, T = V.map((v, i) => turnAt(V[(i + n - 1) % n], v, V[(i + 1) % n])), E = V.map((v, i) => unit(sub(V[(i + 1) % n], v)));
    // the point behind each corner, on the line the backs of the houses stand on
    const I = V.map((v, i): P => { const e = E[(i + n - 1) % n], f = E[i], m = unit([-(e[1] + f[1]), e[0] + f[0]]), k = d / Math.max(0.35, Math.cos(T[i] / 2)); return [v[0] + m[0] * k, v[1] + m[1] * k]; });
    const sharp = T.map(t => t > 0.6), back = T.map(t => d * Math.tan(Math.max(0, t) / 2)), houses: P[][] = [], edge: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = dist(V[i], V[j]), a = sharp[i] ? mix(V[i], V[j], back[i] / L) : V[i], b = sharp[j] ? mix(V[j], V[i], back[j] / L) : V[j];
      if (sharp[i]) { const h = (i + n - 1) % n, La = dist(V[h], V[i]); if (back[i] > La) return null; houses.push([mix(V[i], V[h], back[i] / La), V[i], a, I[i]]); edge.push(-1); }
      const o = sub(b, a), q = sub(I[j], I[i]), run = o[0] * E[i][0] + o[1] * E[i][1], in_ = q[0] * E[i][0] + q[1] * E[i][1];
      if (run < 0.05 && in_ < 0.6) { if (run < -0.05 || in_ < -0.05) return null; continue; }
      if (run < 2.2 || in_ < 1.8) return null;
      const m = Math.max(1, Math.round((run + in_) / 2 / rng.range(st.wide[0], st.wide[1])));
      for (let k = 0; k < m; k++) { houses.push([mix(a, b, k / m), mix(a, b, (k + 1) / m), mix(I[i], I[j], (k + 1) / m), mix(I[i], I[j], k / m)]); edge.push(i); }
    }
    // (and that none is slewed: every corner of every house somewhere near square, but for the houses on the block's own corners)
    if (houses.some((h, i) => edge[i] >= 0 && h.some((v, k) => { const t = Math.abs(turnAt(h[(k + 3) % 4], v, h[(k + 1) % 4])); return t < 1 || t > 2.14; }))) return null;
    // (that they fill the ring and nothing else, once)
    const sum = houses.reduce((s, h) => s + Math.abs(areaOf(h)), 0), all = join(houses), block = join([V]); if (Math.abs(sum - all.reduce((s, p) => s + pieceArea(p), 0)) > 0.4 || cut(all, grow(block, 0.05)).some(p => pieceArea(p) > 0.05)) return null;
    return { houses, edge, court: cut(block, grow(all, 0.01)) };
  };
  /** Straight cuts across a thin block; and if it is deep, one along it, so that houses stand back to back. */
  const across = (p: Piece, st: Style, deep = 0): P[][] => {
    // (one with an inward corner, an L, is first parted along the line of one of the walls that meet there: whichever leaves the squarer pieces)
    const R = sunwise(plainer(p.out, 0.5)), n0 = R.length; let best: Piece[] | null = null, bs = 1e9;
    if (deep < 4) for (let i = 0; i < n0; i++) {
      const a = R[(i + n0 - 1) % n0], v = R[i], b = R[(i + 1) % n0]; if (turnAt(a, v, b) > -0.6) continue;
      for (const o of [a, b]) { const e = sub(v, o), at = Math.atan2(e[1], e[0]), two = [...common([p], slab(v, at, -300, 300, -300, 0)), ...common([p], slab(v, at, -300, 300, 0, 300))].filter(q => pieceArea(q) > 0.5); if (two.length < 2 || Math.min(...two.map(pieceArea)) < 9) continue; const waste = two.reduce((n, q) => { const l = lie(plainer(q.out, 0.4)); return n + l.long * l.wide - pieceArea(q); }, 0); if (waste < bs) { bs = waste; best = two; } }
    }
    if (best) return best.flatMap(q => across(q, st, deep + 1));
    const l = lie(plainer(p.out, 0.35)), n = Math.max(1, Math.round(l.long / rng.range(st.wide[0], st.wide[1]))), two = l.wide > st.deep * 1.55, res: P[][] = [], far = l.wide / 2 - st.deep, yard = !!st.vary && far > 1.6;
    // (in a district that varies, one too deep for two rows has a garden between them)
    if (yard) { const g = common([p], slab(l.mid, l.a, -300, 300, -far, far)); lay('grass', g, { layer: 2 }); parks.push(...g); }
    for (let k = 0; k < n; k++) for (const [v0, v1] of yard ? [[-300, -far], [far, 300]] : two ? [[-300, 0], [0, 300]] : [[-300, 300]]) for (const q of common([p], slab(l.mid, l.a, (k ? -l.long / 2 : -l.long) + (l.long * k) / (k ? n : 1), k === n - 1 ? l.long : -l.long / 2 + (l.long * (k + 1)) / n, v0, v1))) res.push(plainer(q.out, 0.12));
    // (one too thin to be a house is joined to whichever it lies along)
    const slight = (q: P[]) => Math.abs(areaOf(q)) / Math.max(...q.map((a, i) => dist(a, q[(i + 1) % q.length]))) < 1.7;
    for (let i = res.length - 1; i >= 0; i--) if (slight(res[i])) {
      const wide = grow(join([res[i]]), 0.08); let best = -1, most = 0.03; res.forEach((r, j) => { if (j !== i) { const a = common(wide, join([r])).reduce((n, c) => n + pieceArea(c), 0); if (a > most) { most = a; best = j; } } });
      if (best >= 0) { const one = grow(grow(merge(join([res[i]]), join([res[best]])), 0.05), -0.05); if (one.length === 1 && !one[0].holes.length) { // (made plainer, it may lean a hair over a neighbour: that is given back)
        let q = plainer(one[0].out, 0.12); const over = common(join([q]), join(res.filter((_, j) => j !== i && j !== best))); if (over.some(c => pieceArea(c) > 0.02)) q = plainer(one[0].out, 0.02); res[best] = q; res.splice(i, 1); } }
    }
    return res;
  };
  /** Ground built over with no plan: cut in two at any point, a little askew, and each part again, until the parts are plots. The first cuts are lanes; now and then a plot is left open. */
  const jumble = (p: Piece, st: Style, lanes = true): { plots: Piece[]; yards: Piece[] } => {
    const ground = pieceArea(p), l = lie(plainer(p.out, 0.3)), lane = lanes && ground > 190, least = st.wide[0] * 0.75, res = { plots: [] as Piece[], yards: [] as Piece[] };
    if (!p.holes.length && !lane && ground < rng.range(st.wide[0], st.wide[1]) * st.deep && l.long < st.deep * 2) { (ground > 9 && ground < 26 && rng.chance(0.07) ? res.yards : res.plots).push(p); return res; }
    // a lane that goes nowhere: in from the street, and it stops at somebody's wall, or turns a corner first and stops there
    const opens = (lane: Piece[]) => common(grow(lane, 0.4), merge(both, onFoot, ...lanesCut)).reduce((n, q) => n + pieceArea(q), 0) > 0.5;
    if (lanes && !p.holes.length && ground > 120 && rng.chance(0.6)) for (let i = 0; i < 10; i++) {
      const u = l.long * rng.range(-0.22, 0.22), a = l.a + rng.range(-0.12, 0.12), c = Math.cos(l.a), s = Math.sin(l.a), mid: P = [l.mid[0] + u * c, l.mid[1] + u * s], face = rng.chance(0.5) ? 1 : -1, end = l.wide * rng.range(0, 0.24), half = rng.range(1, 1.15), turn = rng.chance(0.55) ? (rng.chance(0.5) ? 1 : -1) : 0, arm = half + rng.range(3.4, 5.5);
      // (v runs from the street end, at -300, to where the lane stops)
      const box = (u0: number, u1: number, v0: number, v1: number) => common([p], face > 0 ? slab(mid, a, u0, u1, v0, v1) : slab(mid, a, u0, u1, -v1, -v0)), way = box(-half, half, -300, end), elbow = turn > 0 ? box(half, arm, end - 2 * half, end) : turn < 0 ? box(-arm, -half, end - 2 * half, end) : [];
      const side = (k: 1 | -1) => (turn === k ? [...(k > 0 ? box(half, arm, -300, end - 2 * half) : box(-arm, -half, -300, end - 2 * half)), ...(k > 0 ? box(arm, 300, -300, end) : box(-300, -arm, -300, end))] : k > 0 ? box(half, 300, -300, end) : box(-300, -half, -300, end)), rest = [...box(-300, 300, end, 300), ...side(1), ...side(-1)].filter(q => pieceArea(q) > 0.05);
      if (way.length !== 1 || !opens(way) || rest.some(q => lie(q.out).wide < least || roomIn([q]) < least * 0.42)) continue;
      lanesCut.push(merge(way, elbow)); for (const q of rest) { const r = jumble(q, st, lanes); res.plots.push(...r.plots); res.yards.push(...r.yards); }
      return res;
    }
    // (of a few tries, the first that leaves no part too thin to be a house)
    for (let i = 0; i < 12; i++) {
      const u = l.long * rng.range(-0.2, 0.2), a = l.a + rng.range(-1, 1) * (lane ? 0.16 : 0.1), c = Math.cos(l.a), s = Math.sin(l.a), mid: P = [l.mid[0] + u * c, l.mid[1] + u * s], half = lane ? rng.range(1, 1.25) : 0;
      const two = [...common([p], slab(mid, a, -300, -half, -300, 300)), ...common([p], slab(mid, a, half, 300, -300, 300))].filter(q => pieceArea(q) > 0.05);
      if (two.length < 2 || (i < 11 && two.some(q => lie(q.out).wide < Math.min(least, l.wide * 0.85) || roomIn([q]) < Math.min(least, l.wide * 0.85) * 0.42))) continue;
      if (i === 11 && lane && !p.holes.length) return jumble(p, st, false); // (no room for a lane)
      if (lane && i < 11 && !opens(common([p], slab(mid, a, -half, half, -300, 300)))) continue; // (shut in at both ends)
      if (i === 11 && !lane && !p.holes.length && l.long < st.deep * 2.4) break;
      if (lane) lanesCut.push(common([p], slab(mid, a, -half, half, -300, 300)));
      for (const q of two) { const r = jumble(q, st, lanes); res.plots.push(...r.plots); res.yards.push(...r.yards); }
      return res;
    }
    res.plots.push(p); return res;
  };
  // a bazaar: shops shoulder to shoulder down both sides of a lane, each turned to it and tapered to the next, with a way through to the back lane now and then
  for (const r of city.rows) {
    const s = city.streets.find(q => q.name === r.road); if (!s?.foot) continue; const st = city.styles[r.style], L = lines.get(r.road)!, at = [0]; for (let i = 1; i < L.length; i++) at.push(at[i - 1] + dist(L[i], L[i - 1])); const end = at[at.length - 1], d0 = s.foot / 2 + 0.1;
    const pt = (u: number, d: number): P => { let i = at.findIndex(v => v >= u); if (i < 0) i = L.length - 1; i = Math.max(1, i); const t = (u - at[i - 1]) / (at[i] - at[i - 1] || 1), p = mix(L[i - 1], L[i], t), e = unit(sub(L[Math.min(L.length - 1, i + 5)], L[Math.max(0, i - 6)])); return [p[0] - e[1] * d * r.side, p[1] + e[0] * d * r.side]; };
    lot(`${r.road} ${r.side}`); const wide = (st.wide[0] + st.wide[1]) / 2, base = rng.pick(st.high), mine: Piece[] = [], stop = new Near(diced(used)); let u = r.from * end, k = rng.int(0, 5), run = 0;
    while (u < r.to * end - wide * 0.7) {
      const q = sunwise([pt(u, d0), pt(u + wide, d0), pt(u + wide, d0 + st.deep), pt(u, d0 + st.deep)]), here = join([q]), fits = here.length === 1 && dist(q[2], q[3]) > 2.2 && dist(q[0], q[1]) > 2.2 && Math.abs(areaOf(q)) > 8 && common(here, stop.by(q)).reduce((n, p) => n + pieceArea(p), 0) < 0.35 && common(here, mine).reduce((n, p) => n + pieceArea(p), 0) < 0.25;
      if (!fits || run > 7) { u += run ? 2 : 0.8; run = 0; continue; }
      const own = cut(here, [...stop.by(q), ...mine]).sort((a, b) => pieceArea(b) - pieceArea(a))[0]; if (!own || own.holes.length) { u += 0.8; continue; }
      mine.push(own); u += wide; run++;
    }
    // (one that would stand all alone is left out)
    for (let i = mine.length - 1; i >= 0; i--) if (!common(grow([mine[i]], 0.3), mine.filter((_, j) => j !== i)).length) mine.splice(i, 1);
    for (const m of mine) house(sunwise(plainer(m.out, 0.03)), st, base, k++, `${r.road} bazaar`);
    if (mine.length) { used = merge(used, mine); behind.push(...mine); }
  }
  if (behind.length) { const back = cut(grow(behind, 2), used); used = merge(used, back); lanesCut.push(back); ways.set('stone', [back]); }
  let free = merge(used);
  const pool: Piece[] = [];
  for (const d of city.districts) {
    const st = city.styles[d.style], area = common(join([d.area]), whole); lay('square', cut(area, merge(grow(water, 3.2, true), greens)), { surface: st.paved, layer: 1, name: d.name });
    const open = cut(area, free); free = merge(free, area);
    if (st.tidy) { pool.push(...open); continue; } // (these are cut up together, so that no alley of one runs into the back of the next)
    // (a corner of ground too narrow for a house is left as street)
    for (const p of grow(grow(open, -1.4), 1.4).filter(q => pieceArea(q) > 12)) for (const b of (lotAt(d.name, p), split(p, st.vary ? { ...st, most: rng.pick([700, st.most, st.most]) } : st))) for (const q of common(grow(grow([b], -1.3), 1.3), open)) {
      if (pieceArea(q) < 11 || q.holes.length) continue;
      lotAt(d.name, q); const where = `${d.name} block ${++blockN}`, sort = st.vary ? rng.next() : 1, ground = pieceArea(q), base = rng.pick(st.high), k0 = rng.int(0, 7), room = roomIn([q]);
      if (st.jumble) {
        const { plots, yards } = jumble(q, st); made.across++; for (const y of yards) { made.courts++; lay('square', [y], { surface: st.court, layer: 2 }); }
        for (const h of plots) if (pieceArea(h) > 5 && roomIn([h]) > 0.9) house(plainer(h.out, 0.02), st, rng.pick(st.high), rng.int(0, 7), where);
        continue;
      }
      // flats: a few long buildings side by side on a lawn
      if (sort < 0.24 && ground > 380 && room > 8 && flats !== d.name) { flats = d.name; // (one such block to a district)
        const l = lie(plainer(q.out, 0.4)), run = l.long - 4, n = Math.max(1, Math.round((run + 6) / 13)), w = Math.min(7.5, (run - 6 * (n - 1)) / n), step = n > 1 ? (run - w) / (n - 1) : 0, inner = grow([q], -2), tall = rng.pick([4.6, 5.4, 6.2]); lay('grass', [q], { layer: 2 }); parks.push(q);
        for (let i = 0; i < n; i++) { const u = n > 1 ? -run / 2 + step * i : -w / 2; for (const [v0, v1] of l.wide > 26 ? [[-300, -2.2], [2.2, 300]] : [[-300, 300]]) for (const h of common(inner, slab(l.mid, l.a, u, u + w, v0, v1))) if (pieceArea(h) > 16 && roomIn([h]) > 1.6) house(plainer(h.out, 0.3), st, tall, k0 + i, where); }
        continue;
      }
      let made1 = null as ReturnType<typeof round>;
      for (const by of [0.45, 0.8, 1.2]) { if (made1 || room < 5) break; for (let dp = Math.min(st.deep, room - 1.7); dp >= 3 && !made1; dp -= 0.5) { made1 = round(plainer(q.out, by), st, dp); if (made1 && made1.houses.some(h => cut(join([h]), grow([q], 0.4)).some(c => pieceArea(c) > 0.02))) made1 = null; } } // (its outline was made plainer: none may lean out over the pavement by that)
      if (made1) {
        made.round++; const { houses, edge, court } = made1, big = court.reduce((s, c) => s + pieceArea(c), 0);
        // the way in: the ground floor left out of a house in the longest side, and of one in the side across from it if the court is large
        const sides = [...new Set(edge)].filter(e => e >= 0).map(e => ({ e, n: edge.filter(x => x === e).length, w: Math.max(...houses.filter((_, i) => edge[i] === e).map(h => dist(h[0], h[1]))) })).filter(s => s.w > 2.4 && houses.every((h, i) => edge[i] !== s.e || looksOut(h))).sort((a, b) => b.n - a.n), arch = new Set<number>();
        for (const s of sides.slice(0, big > 70 ? 2 : 1)) { const l = edge.map((e, i) => [e, i]).filter(([e]) => e === s.e); arch.add(l[l.length >> 1][1]); }
        // (in a district that varies: a park in place of the court, and it may be open to the street, one side of the ring left out)
        const green = big > 45 && (sort < 0.86 || big > 170) && st.vary, off = green && sort < 0.58 && sides.length > 2 ? sides[rng.int(0, Math.min(2, sides.length - 1))].e : -9, gone = houses.filter((_, i) => edge[i] === off);
        houses.forEach((h, i) => { if (edge[i] !== off) house(h, st, base, k0 + i, where, arch.has(i) ? { from: 1.5, name: undefined } : {}); });
        if (green) {
          const lawn = gone.length ? merge(court, join(gone)) : court, m = lie(court.slice().sort((a, b) => pieceArea(b) - pieceArea(a))[0].out).mid; lay('grass', lawn, { layer: 2 }); parks.push(...lawn); made.courts++;
          // a walk to the middle from each way in, and a stone seat there
          if (roomIn(court) < 2.6) continue;
          const ins = gone.length ? [mix(gone[gone.length >> 1][0], gone[gone.length >> 1][1], gone.length % 2 ? 0.5 : 0)] : [...arch].map(i => mix(houses[i][2], houses[i][3], 0.5)), round8 = (r: number): P[] => Array.from({ length: 12 }, (_, k): P => [m[0] + r * Math.cos((k * Math.PI) / 6), m[1] + r * Math.sin((k * Math.PI) / 6)]);
          lay('square', common(merge(join([round8(Math.min(3, roomIn(court) * 0.55))]), ...ins.map(p => slab(m, Math.atan2(p[1] - m[1], p[0] - m[0]), 0, dist(p, m) + 0.3, -0.9, 0.9))), lawn), { surface: 'stone', layer: 3 });
          if (big > 90) add('building', round8(1.1), { high: 0.45, colour: 'stone', in: `${where} seat` });
        } else for (const c of court) if (pieceArea(c) > 3) { made.courts++; lay('square', [c], { surface: st.court, layer: 2 }); }
      } else { made.across++; across(q, st).forEach((h, i) => { if (Math.abs(areaOf(h)) > 5 && roomIn(join([h])) > 0.9) house(h, st, base, k0 + i, where); }); }
    }
  }
  if (pool.length) {
    const styleOf = (p: Piece) => { const m = p.out.reduce((a, q) => [a[0] + q[0] / p.out.length, a[1] + q[1] / p.out.length] as P, [0, 0] as P), box = join([[[m[0] - 0.3, m[1] - 0.3], [m[0] + 0.3, m[1] - 0.3], [m[0] + 0.3, m[1] + 0.3], [m[0] - 0.3, m[1] + 0.3]]]), d = city.districts.find(q => common(box, join([q.area])).length) ?? city.districts.find(q => common([p], join([q.area])).length)!; return { d, st: city.styles[d.style] }; };
    const solid = new Near(diced(join(out.filter(s => s.kind !== 'place' && s.kind !== 'car' && !isFloor(s) && (s.from ?? 0) < 1.3 && (s.high ?? 3) > 0.5).flatMap(s => parts(s).map(q => q.px.map((x, i) => [x, q.py[i]] as P))))));
    const QUARTER = Math.PI / 2, snap = (a: number, by: number) => { const n = Math.round(a / QUARTER) * QUARTER; return Math.abs(a - n) < by ? n : a; };
    /** The way most of an outline's length runs, and true east or north if it is near that. */
    const grain = (r: P[]) => { let best = 0, most = -1; for (let i = 0; i < r.length; i++) { const e = sub(r[(i + 1) % r.length], r[i]); if (len(e) < 1.5) continue; const a = Math.atan2(e[1], e[0]); let sum = 0; for (let j = 0; j < r.length; j++) { const f = sub(r[(j + 1) % r.length], r[j]), t = Math.abs(Math.sin(2 * (Math.atan2(f[1], f[0]) - a))); if (t < 0.25) sum += len(f); } if (sum > most) { most = sum; best = a; } } return snap(best, 0.03); };
    const span = (p: Piece, a: number) => { const c = Math.cos(a), s = Math.sin(a), us = p.out.map(q => q[0] * c + q[1] * s), vs = p.out.map(q => q[1] * c - q[0] * s); return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) }; };
    const O: P = [0, 0], shutLanes: { lane: Piece[]; a: number; st: Style; name: string }[] = [];
    /** Cut by alleys until no part is larger than its style allows; never by one that would stop at a wall. */
    const carve = (p: Piece, deep = 0): Piece[] => {
      const { st } = styleOf(p), a = grain(plainer(p.out, 0.6)), S = span(p, a), W0 = S.u1 - S.u0, H0 = S.v1 - S.v0, hole = !!p.holes.length, broad = st.broad ?? 13, long = Math.max(W0, H0), short = Math.min(W0, H0);
      if (deep > 12 || (!hole && pieceArea(p) <= st.most && long <= st.long && short <= broad)) return [p];
      let best: { two: Piece[]; way: Piece[] } | null = null, least = hole ? 1e9 : 60;
      for (const along of [true, false]) { // (true: the alley runs across, at one u)
        const L0 = along ? S.u0 : S.v0, L1 = along ? S.u1 : S.v1, L = L1 - L0, other = along ? H0 : W0; if (L < 13) continue;
        // (how much this way is wanted: the side that is longest against what is allowed)
        const want = (L === long ? L / st.long : Math.max(L / st.long, L / broad)), n = Math.max(2, Math.ceil(L / (L === short ? broad : Math.max(broad, st.long)))), at = L > st.long * 1.9 ? [1 / n, 1 / n + 0.06, 1 / n - 0.06, 1 - 1 / n, 0.5] : [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68];
        for (const f of at) {
          const m = L0 + L * f, half = (st.alley ?? 2) / 2, way = along ? slab(O, a, m - half, m + half, -9999, 9999) : slab(O, a, -9999, 9999, m - half, m + half), lane = common([p], way), two = cut([p], way).filter(q => pieceArea(q) > 2); if (!lane.length || (!hole && two.length < 2)) continue;
          let bad = 0; for (const g of lane) { const T = span(g, a), lo = along ? T.v0 : T.u0, hi = along ? T.v1 : T.u1; for (const [e, k] of [[lo, -1], [hi, 1]]) { const y0 = Math.min(e + k * 0.15, e + k * 1.7), y1 = Math.max(e + k * 0.15, e + k * 1.7), probe = along ? slab(O, a, m - 0.8, m + 0.8, y0, y1) : slab(O, a, y0, y1, m - 0.8, m + 0.8); if (common(probe, solid.by(probe[0].out)).some(q => pieceArea(q) > 0.15) || cut(probe, whole).some(q => pieceArea(q) > 0.3)) bad += 40; } }
          let waste = 0; for (const q of two) { const T = span(q, a), box = (T.u1 - T.u0) * (T.v1 - T.v0), thin = Math.min(T.u1 - T.u0, T.v1 - T.v0); waste += (box - pieceArea(q)) / 40 + (thin < Math.min(7, broad * 0.6) ? 6 : 0) + (st.tidy === 'court' ? Math.max(0, broad * 0.567 - thin) * 2.4 : 0) + (pieceArea(q) < 60 ? 4 : 0); }
          const score = bad + waste + Math.abs(f - 0.5) * 4 - want * 9 + other * 0.02; if (score < least) { least = score; best = { two, way: lane }; }
        }
      }
      if (!best || (st.tidy === 'court' && !hole && least > 14 && pieceArea(p) < st.most * 1.7)) return hole && !best ? split(p, st, 9) : [p];
      if (st.stops) shutLanes.push({ lane: best.way, a, st, name: styleOf(p).d.name }); lanesCut.push(best.way); const sf = st.paved; ways.set(sf, [...(ways.get(sf) ?? []), best.way]);
      return best.two.flatMap(q => (pieceArea(q) > 9 ? carve(q, deep + 1) : []));
    };
    /** An outline fit for a court: its shortest sides taken in, and no corner sharper than a house can stand in. */
    const squared = (r: P[]): P[] => {
      let V = sunwise(r); for (let guard = 0; guard < 12 && V.length > 4; guard++) { const n = V.length, i = V.reduce((b, _, k) => (dist(V[k], V[(k + 1) % n]) < dist(V[b], V[(b + 1) % n]) ? k : b), 0); if (dist(V[i], V[(i + 1) % n]) > 3) break; const m = mix(V[i], V[(i + 1) % n], 0.5), j = (i + 1) % n; V[i] = m; V.splice(j, 1); }
      return V.flatMap((v, i) => { const n = V.length, a = V[(i + n - 1) % n], b = V[(i + 1) % n], in_ = Math.PI - turnAt(a, v, b); if (in_ > 1.05) return [v]; const s = 2.1 / Math.sin(Math.max(0.2, in_ / 2)); return [mix(v, a, Math.min(0.42, s / dist(v, a))), mix(v, b, Math.min(0.42, s / dist(v, b)))]; });
    };
    /** Houses all round an orderly block, each as wide as the next, square corners, and two gaps in different sides that lead into the court. */
    const courtly = (V: P[], st: Style, d: number): { houses: P[][]; court: Piece[]; gaps: P[][] } | null => {
      const n = V.length, T = V.map((v, i) => turnAt(V[(i + n - 1) % n], v, V[(i + 1) % n])), E = V.map((v, i) => unit(sub(V[(i + 1) % n], v)));
      const I = V.map((v, i): P => { const e = E[(i + n - 1) % n], f = E[i], m = unit([-(e[1] + f[1]), e[0] + f[0]]), k = d / Math.max(0.4, Math.cos(T[i] / 2)); return [v[0] + m[0] * k, v[1] + m[1] * k]; });
      const sharp = T.map(t => t > 0.5), back = T.map(t => d * Math.tan(Math.max(0, t) / 2)), sides = V.map((v, i) => { const j = (i + 1) % n, L = dist(v, V[j]); return { i, j, L, a: sharp[i] ? mix(v, V[j], back[i] / L) : v, b: sharp[j] ? mix(V[j], v, back[j] / L) : V[j], run: L - (sharp[i] ? back[i] : 0) - (sharp[j] ? back[j] : 0) }; });
      if (sides.some(s => s.run < -0.05)) return null; const court = join([I]); if (areaOf(I) < (st.nook ? 10 : 14) || roomIn(court) < (st.nook ? 1.35 : 1.7)) return null;
      const looks = (s: (typeof sides)[0]) => looksOut([mix(s.a, s.b, 0.35), mix(s.a, s.b, 0.65)]), able = sides.filter(s => s.run > 4.3 && looks(s)).sort((a, b) => b.run - a.run); const first = able[0]; if (!first) return null;
      // (the second way in: of the other sides, the one that faces most away from the first)
      const second = able.slice(1).sort((a, b) => E[a.i][0] * E[first.i][0] + E[a.i][1] * E[first.i][1] - (E[b.i][0] * E[first.i][0] + E[b.i][1] * E[first.i][1]))[0], houses: P[][] = [], gaps: P[][] = [];
      for (const s of sides) {
        if (sharp[s.i]) { const h = (s.i + n - 1) % n; houses.push([mix(V[s.i], V[h], back[s.i] / dist(V[h], V[s.i])), V[s.i], s.a, I[s.i]]); }
        if (s.run < 0.3 && dist(I[s.i], I[s.j]) < 0.3) continue; const wide = (st.wide[0] + st.wide[1]) / 2, bit = (t0: number, t1: number) => { houses.push([mix(s.a, s.b, t0), mix(s.a, s.b, t1), mix(I[s.i], I[s.j], t1), mix(I[s.i], I[s.j], t0)]); };
        const fill = (t0: number, t1: number) => { const m = Math.max(1, Math.round(((t1 - t0) * s.run) / wide)), off = Array.from({ length: m + 1 }, (_, k) => (k && k < m ? rng.range(-0.16, 0.16) : 0)), at = (k: number) => t0 + ((t1 - t0) * (k + off[k])) / m; for (let k = 0; k < m; k++) bit(at(k), at(k + 1)); };
        if (s === first || s === second) { const g = 1.15 / s.run, left = (0.5 - g) * s.run, off = left < 2.4 ? 0.5 - g : 0; if (off) { fill(2 * g, 1); gaps.push([mix(s.a, s.b, 0), mix(s.a, s.b, 2 * g), mix(I[s.i], I[s.j], 2 * g), mix(I[s.i], I[s.j], 0)]); } else { fill(0, 0.5 - g); fill(0.5 + g, 1); gaps.push([mix(s.a, s.b, 0.5 - g), mix(s.a, s.b, 0.5 + g), mix(I[s.i], I[s.j], 0.5 + g), mix(I[s.i], I[s.j], 0.5 - g)]); } } else fill(0, 1);
      }
      // (that they fill the ring once, and lean over nothing)
      const all = join([...houses, ...gaps]), sum = [...houses, ...gaps].reduce((s, h) => s + Math.abs(areaOf(h)), 0); if (Math.abs(sum - all.reduce((s, p) => s + pieceArea(p), 0)) > 0.6 || cut(all, grow(join([V]), 0.06)).some(p => pieceArea(p) > 0.1)) return null;
      // (nor one house a wedge: then the block is better in rows)
      if (houses.some(h => { const H = sunwise(h); return roomIn(join([H])) < 0.95 || H.some((v, i) => Math.PI - turnAt(H[(i + 3) % 4], v, H[(i + 1) % 4]) < 0.9); })) return null;
      return { houses, court: cut(join([V]), grow(all, 0.01)), gaps };
    };
    /** The same for a block of any shape: a band of one depth all round it, cut square to its sides wherever there is room for a house, so that at a corner one house goes round it. */
    const banded = (V: P[], st: Style, d: number): { houses: P[][]; court: Piece[]; gaps: P[][] } | null => {
      const inn = grow(join([V]), -d); if (inn.length !== 1 || inn[0].holes.length || pieceArea(inn[0]) < (st.nook ? 10 : 13) || roomIn(inn) < (st.nook ? 1.35 : 1.6)) return null;
      const n = V.length, N = sunwise(inn[0].out), at = [0]; N.forEach((v, i) => at.push(at[i] + dist(v, N[(i + 1) % N.length]))); const round = at[N.length], wide = (st.wide[0] + st.wide[1]) / 2;
      const near = (p: P) => { let best = 1e9, u = 0, q = p; N.forEach((v, i) => { const w = N[(i + 1) % N.length], e = sub(w, v), t = Math.max(0, Math.min(1, ((p[0] - v[0]) * e[0] + (p[1] - v[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1))), z = mix(v, w, t), g = dist(p, z); if (g < best) { best = g; q = z; u = at[i] + t * dist(v, w); } }); return { q, u }; };
      const cuts: { side: number; p: P; q: P; u: number }[] = [];
      V.forEach((v, i) => {
        const w = V[(i + 1) % n], L = dist(v, w), e = unit(sub(w, v)), a = turnAt(V[(i + n - 1) % n], v, w) > 0.45 ? d : 0, b = turnAt(v, w, V[(i + 2) % n]) > 0.45 ? d : 0, run = L - a - b; if (run < 1.6) return;
        const m = Math.max(1, Math.round(run / wide)); for (let k = 0; k <= m; k++) { if ((k === 0 && !a) || (k === m && !b && m > 0)) { if (k === m) continue; } const t = a + (run * (k + (k && k < m ? rng.range(-0.14, 0.14) : 0))) / m, p: P = [v[0] + e[0] * t, v[1] + e[1] * t], z = near([p[0] - e[1] * d, p[1] + e[0] * d]); cuts.push({ side: i, p, q: z.q, u: z.u }); }
      });
      if (cuts.length < 6) return null; const houses: { at: P[]; side: number }[] = [];
      for (let k = 0; k < cuts.length; k++) {
        const a = cuts[k], b = cuts[(k + 1) % cuts.length], outer: P[] = [a.p]; for (let i = a.side; i !== b.side; i = (i + 1) % n) outer.push(V[(i + 1) % n]); outer.push(b.p);
        const inner: { p: P; u: number }[] = [], span = (b.u - a.u + round) % round; if (span > round * 0.6) return null; N.forEach((v, i) => { const u = (at[i] - a.u + round) % round; if (u > 0.05 && u < span - 0.05) inner.push({ p: v, u }); }); inner.sort((x, y) => y.u - x.u);
        const h = plainer([...outer, b.q, ...inner.map(x => x.p), a.q].filter((v, i, l) => dist(v, l[(i + 1) % l.length]) > 0.05), 0.03); if (Math.abs(areaOf(h)) < 5 || Math.abs(areaOf(h)) > Math.max(24, wide * d * 1.9) || h.length > 7 || roomIn(join([h])) < 0.85) return null; houses.push({ at: h, side: a.side === b.side ? a.side : -1 });
      }
      const all = join(houses.map(h => h.at)), sum = houses.reduce((t, h) => t + Math.abs(areaOf(h.at)), 0); if (Math.abs(sum - (Math.abs(areaOf(V)) - pieceArea(inn[0]))) > 1.2 || Math.abs(sum - all.reduce((t, p) => t + pieceArea(p), 0)) > 0.8) return null;
      // (a house left out in the middle of the longest side, and of the one that faces it most nearly)
      const sides = [...new Set(houses.map(h => h.side))].filter(i => i >= 0).map(i => ({ i, l: houses.filter(h => h.side === i) })).filter(x => x.l.every(h => looksOut([h.at[0], h.at[1]]))).sort((x, y) => y.l.length - x.l.length); if (!sides.length) return null; const way = (i: number) => unit(sub(V[(i + 1) % n], V[i])), f = way(sides[0].i), other = sides.slice(1).sort((x, y) => way(x.i)[0] * f[0] + way(x.i)[1] * f[1] - (way(y.i)[0] * f[0] + way(y.i)[1] * f[1]))[0], open = [sides[0], ...(other ? [other] : [])].map(x => x.l[x.l.length >> 1]);
      return { houses: houses.filter(h => !open.includes(h)).map(h => h.at), court: inn, gaps: open.map(h => h.at) };
    };
    /** A house with a sharp corner has it cut off; one that is still no shape for a house is not built. */
    const blunt = (h: P[]): P[] | null => {
      let V = sunwise(h); for (let k = 0; k < 2; k++) V = V.flatMap((v, i) => { const n = V.length, a = V[(i + n - 1) % n], b = V[(i + 1) % n], in_ = Math.PI - turnAt(a, v, b); if (in_ > 1.08) return [v]; const s = 0.95 / Math.sin(Math.max(0.15, in_ / 2)); return [mix(v, a, Math.min(0.45, s / dist(v, a))), mix(v, b, Math.min(0.45, s / dist(v, b)))]; });
      return Math.abs(areaOf(V)) > 6.4 && roomIn(join([V])) > 0.9 ? V : null;
    };
    const ground = grow(merge(grow(pool, 0.02)), -0.02);
    const again = new Map<Piece, number>(), plots: { q: Piece; V: P[] }[] = [], settle = (q: Piece, deep = 0) => {
      if (pieceArea(q) > 11 && !q.holes.length) plots.push({ q, V: plainer(q.out, 0.3) }); void deep;
    };
    for (const whole0 of grow(grow(ground, -1.4), 1.4).filter(q => pieceArea(q) > 12)) for (const b of carve(whole0)) for (const q of common(grow(grow([b], -1.2), 1.2), ground)) settle(q);
    for (const { q, V } of plots) {
      const { d, st } = styleOf(q); lotAt(d.name, q);
      const where = `${d.name} block ${++blockN}`, base = rng.pick(st.high), k0 = rng.int(0, 7), green = st.tidy === 'garden' && rng.chance(0.25); let made1: ReturnType<typeof courtly> = null;
      if (st.tidy === 'court' || green) for (const by of [0.45, 0.8, 1.2, 1.7]) { if (made1) break; const R = squared(plainer(q.out, by)); for (let dp = st.deep + (pieceArea(q) > 330 && (st.broad ?? 0) < 25 ? 1.2 : 0); dp >= 3 && !made1; dp -= 0.3) { made1 = courtly(R, st, dp); if (made1 && [...made1.houses, ...made1.gaps].some(h => cut(join([h]), grow([q], 0.4)).some(c => pieceArea(c) > 0.05))) made1 = null; } }
      if (!made1 && st.tidy === 'court' && roomIn([q]) > (st.nook ? 4.2 : 5)) for (const by of [0.3, 0.6, 1, 1.5]) { if (made1) break; const R = squared(plainer(q.out, by)); for (let dp = Math.min(st.deep, roomIn([q]) - (st.nook ? 1.4 : 1.8)); dp >= (st.nook ? 2.8 : 3) && !made1; dp -= 0.4) { made1 = banded(R, st, dp); if (made1 && [...made1.houses, ...made1.gaps].some(h => cut(join([h]), grow([q], 0.4)).some(c => pieceArea(c) > 0.05))) made1 = null; } }
      // (where that will not go round, the freer ring that older blocks are built by, with a house left out of each of two sides as the ways in)
      if (!made1 && st.tidy === 'court') for (const by of [0.45, 0.8, 1.2]) { if (made1) break; for (let dp = Math.min(st.deep, roomIn([q]) - 1.6); dp >= 2.8 && !made1; dp -= 0.3) {
        const R = round(plainer(q.out, by), st, dp); if (!R || R.houses.some(h => cut(join([h]), grow([q], 0.4)).some(c => pieceArea(c) > 0.02))) continue;
        const open = [...new Set(R.edge)].filter(e => e >= 0).map(e => R.edge.map((x, i) => (x === e ? i : -1)).filter(i => i >= 0)).filter(l => l.every(i => looksOut(R.houses[i]))).sort((x, y) => y.length - x.length).slice(0, 2).map(l => l[l.length >> 1]); if (!open.length) continue;
        made1 = { houses: R.houses.filter((_, i) => !open.includes(i)), court: R.court, gaps: open.map(i => R.houses[i]) };
      } }
      if (made1) {
        made.round++; made1.houses.forEach((h, i) => { house(h, st, base, k0 + i, where); });
        for (const c of [...made1.court, ...join(made1.gaps)]) if (pieceArea(c) > 1) { made.courts++; lay(green ? 'grass' : 'square', [c], green ? { layer: 2, in: `${where} garden` } : { surface: st.court, layer: 2, in: `${where} court` }); if (green) parks.push(c); }
        // (what stands in the middle of an old court: a little shrine in some, a well in some, and nothing in the rest)
        const m = made1.court.slice().sort((a, b) => pieceArea(b) - pieceArea(a))[0], what = rng.next(); if (!green && m && pieceArea(m) > 26 && what < 0.6) {
          const c = lie(m.out).mid, round8 = (r: number): P[] => Array.from({ length: 8 }, (_, k): P => [c[0] + r * Math.cos(((k + 0.5) * Math.PI) / 4), c[1] + r * Math.sin(((k + 0.5) * Math.PI) / 4)]);
          if (what < 0.33) { add('building', round8(0.8), { high: 0.3, colour: 'stone', in: `${where} shrine` }); add('building', round8(0.48), { high: 1.15, colour: 'white', in: `${where} shrine` }); add('building', round8(0.16), { high: 1.6, colour: 'gold', in: `${where} shrine` }); }
          else { add('building', round8(0.62), { high: 0.5, colour: 'stone', in: `${where} well` }); add('building', round8(0.36), { high: 0.56, colour: 'grey', in: `${where} well` }); }
        }
      } else {
        const a = grain(V), S = span(join([V])[0], a), short = Math.min(S.u1 - S.u0, S.v1 - S.v0); if (short > 12.6 && again.get(q) !== 2) { const across = S.u1 - S.u0 < S.v1 - S.v0, m = across ? (S.u0 + S.u1) / 2 : (S.v0 + S.v1) / 2, way = across ? slab(O, a, m - 1, m + 1, -9999, 9999) : slab(O, a, -9999, 9999, m - 1, m + 1), lane = common([q], way); lanesCut.push(lane); ways.set(st.paved, [...(ways.get(st.paved) ?? []), lane]); for (const t of cut([q], way)) { if (pieceArea(t) > 14 && !t.holes.length) { again.set(t, 2); plots.push({ q: t, V: plainer(t.out, 0.3) }); } } continue; }
        made.across++; for (const h0 of across(q, st)) { const h = blunt(h0); if (h) house(h, st, base, k0 + made.houses, where); } }
    }
    // here and there an alley somebody has built across: it can still be walked from its other end
    shutLanes.forEach(({ lane, a, st, name }) => { for (const g of lane) { lotAt(name, g); const T = span(g, a), across = T.u1 - T.u0 < T.v1 - T.v0, L = across ? T.v1 - T.v0 : T.u1 - T.u0; if (L < 8 || L > 32 || !rng.chance(st.stops!)) continue; const lo = across ? T.v0 : T.u0, q = across ? slab(O, a, -9999, 9999, lo + 0.4, lo + 3) : slab(O, a, lo + 0.4, lo + 3, -9999, 9999); for (const h of common([g], q)) if (pieceArea(h) > 3.4 && roomIn([h]) > 0.8) house(plainer(h.out, 0.02), st, rng.pick(st.high), rng.int(0, 7), `${name} block ${++blockN}`); } });
    // every house has open ground at its door: one that others have closed in on every side is left out, and its plot is their yard
    const inside = (r: P[], x: number, y: number) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) is = !is; return is; }, gone = new Set<PlanShape>(), all = [...paint];
    const taken2 = (x: number, y: number) => { const q: P[] = [[x - 0.1, y - 0.1], [x + 0.1, y - 0.1], [x + 0.1, y + 0.1], [x - 0.1, y + 0.1]]; return solid.by(q).some(p => inside(p.out, x, y)) || homes.by(q).some(p => !gone.has(paint.get(p)!.shape) && inside(p.out, x, y)); };
    for (const [p, h] of all) { const V = p.out; if (!V.some((v, i) => { const b = V[(i + 1) % V.length], L = dist(v, b); if (L < 1.3) return false; const e = unit(sub(b, v)), m = mix(v, b, 0.5); return [0.5, 1.1].every(k => !taken2(m[0] + e[1] * k, m[1] - e[0] * k)); })) gone.add(h.shape); }
    for (const g of gone) { out.splice(out.indexOf(g), 1); made.houses--; }
  }
  const tidied = join(city.districts.filter(d => city.styles[d.style].tidy).map(d => d.area)), messy = city.districts.filter(d => !city.styles[d.style].tidy);
  for (const { s, b } of walks) lay('lane', b, { surface: s.paved ?? 'cobble', layer: 60, name: s.name });
  { const own = [...ways.values()].flat(), rest = lanesCut.filter(l => !own.includes(l)); if (rest.length) lay('lane', merge(...rest), { surface: 'cobble', layer: 50 }); for (const [sf, l] of ways) lay('lane', merge(...l), { surface: sf, layer: 50 }); }
  // ---------------------------------------------------------------- rows in open country, one house deep, each turned to the road and tapered to its neighbour
  const built = new Near([...diced(free), ...diced(grow(water, 3)), ...out.filter(s => s.kind === 'building').map(s => ({ out: sunwise(corners(s) as P[]), holes: [] }))]);
  for (const r of city.rows.filter(q => roads.some(o => o.name === q.road))) {
    const st = city.styles[r.style], L = lines.get(r.road)!, wide = wideOf(roads.find(o => o.name === r.road)!), at = [0]; for (let i = 1; i < L.length; i++) at.push(at[i - 1] + dist(L[i], L[i - 1])); const end = at[at.length - 1];
    const pt = (s: number, d: number): P => { let i = at.findIndex(v => v >= s); if (i < 0) i = L.length - 1; i = Math.max(1, i); const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), p = mix(L[i - 1], L[i], t), e = unit(sub(L[Math.min(L.length - 1, i + 3)], L[Math.max(0, i - 4)])); return [p[0] - e[1] * d * r.side, p[1] + e[0] * d * r.side]; };
    lot(`${r.road} ${r.side}`); let s = r.from * end, k = rng.int(0, 7), run = 0; const d0 = wide / 2 + 1.06;
    while (s < r.to * end - 3) {
      const w = rng.range(st.wide[0], st.wide[1]), q = [pt(s, d0), pt(s + w, d0), pt(s + w, d0 + st.deep), pt(s, d0 + st.deep)], here = join([q]);
      // (on the outside of a bend a straight front leans a hair over the pavement: that much is trimmed off it)
      const over = common(here, built.by(q)).reduce((n, p) => n + pieceArea(p), 0), own = over > 0.02 && over < 0.7 ? cut(here, built.by(q)).sort((a, b) => pieceArea(b) - pieceArea(a))[0] : here[0];
      if (run > 8 || dist(q[2], q[3]) < 2.2 || over >= 0.7 || !own || own.holes.length || cut(here, whole).length) { s += run ? 2.4 : 1; run = 0; continue; }
      house(sunwise(plainer(own.out, 0.02)), st, rng.pick(st.high), k++, `${r.road} row`); built.add(own); s += w; run++;
    }
  }
  // a slit too narrow to walk down, between a house and what stands beside it, is taken into the house
  { const street = new Near(diced(merge(both, onFoot, ...lanesCut))), stay = new Near(diced(merge(both, onFoot, ...lanesCut, held))), open = cut(cut(join(messy.map(d => d.area)), tidied), merge(both, onFoot, ...lanesCut, held, greens, grow(water, 1), join(out.filter(s => s.kind === 'building').map(s => corners(s) as P[]))));
    for (const p of cut(open, grow(grow(open, -0.45), 0.5))) {
      if (pieceArea(p) < 0.4 || p.holes.length) continue; const wide = grow([p], 0.06); let best: Piece | null = null, most = 0.05;
      for (const h of homes.by(p.out)) { const a = common(wide, [h]).reduce((n, c) => n + pieceArea(c), 0); if (a > 0.01 && paint.get(h)!.shape.from) { best = null; break; } if (a > most) { most = a; best = h; } } if (!best) continue; // (nor in front of an arch: that is the way in)
      if (common(wide, street.by(p.out)).reduce((n, c) => n + pieceArea(c), 0) > most * 0.35 || common(wide, shut.by(p.out)).length + homes.by(p.out).length < 2) continue; // (a strip along a street is street)
      const one = merge([best], grow([p], 0.02)), h = paint.get(best)!; if (one.length !== 1 || one[0].holes.length) continue;
      const clean = cut(one, [...stay.by(one[0].out), ...homes.by(one[0].out).filter(q => q !== best)]).sort((a, b) => pieceArea(b) - pieceArea(a))[0]; if (!clean || clean.holes.length) continue;
      // (and no more of it than is as thick as a wall: a hair's breadth of ground would draw the house out into a thin tail)
      const stout = common([clean], grow(grow([clean], -0.25), 0.26)).sort((a, b) => pieceArea(b) - pieceArea(a))[0]; if (!stout || stout.holes.length) continue; clean.out = stout.out;
      const { id: _, ...now } = from('building', plainer(clean.out, 0.008), {}); Object.assign(h.shape, now); best.out = clean.out;
    }
    // (one that has come to touch another of its own colour and height by that is raised a little)
    for (const [p, h] of paint) for (const q of homes.by(grow([p], 0.12)[0]?.out ?? p.out)) { const o = paint.get(q)!; if (o !== h && o.shape.colour === h.shape.colour && Math.abs(o.shape.high! - h.shape.high!) < 0.06 && common(grow([p], 0.12), [q]).some(c => pieceArea(c) > 0.06)) h.shape.high = r2(h.shape.high! + 0.3); }
  }
  // the rim of the valley: hills in two or three steps round the whole map, their feet winding, wherever there is room for them
  { const keep = new Near([...diced(grow(merge(both, onFoot), 1.6)), ...diced(grow(water, 1)), ...grow(join(out.filter(s => s.kind === 'building').map(s => corners(s) as P[])), 0.4)]), hill = (d: number, high: number) => {
    // (one line all round, so far in from the edge, in and out a little; what lies between it and the edge is the hill)
    const L: P[] = []; const go = (x: number, y: number, u: number, v: number, l: number) => { for (let t = 0; t < l; t += 9) { const k = d + Math.sin((x + y + t) * 0.09) * d * 0.3 + Math.sin((x - y + t) * 0.31) * d * 0.08; L.push([x + u * t - v * k, y + v * t + u * k]); } };
    go(d, 0, 1, 0, W - 2 * d); go(W, d, 0, 1, H - 2 * d); go(W - d, H, -1, 0, W - 2 * d); go(0, H - d, 0, -1, H - 2 * d);
    const rim = cut(whole, join([L])); for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { if (x > 20 && y > 20 && x < W - 36 && y < H - 36) continue; const cell = common(rim, [{ out: [[x, y], [x + 16, y], [x + 16, y + 16], [x, y + 16]], holes: [] }]); for (const c of cell.length ? cut(cell, cell.flatMap(p => keep.by(p.out))) : []) if (pieceArea(c) > 3 && !c.holes.length) add('building', plainer(c.out, 0.15), { high, colour: 'green', in: 'Valley rim' }); }
  }; hill(9, 1.4); hill(6, 3); hill(3.2, 5); }
  // the low walls of the bridges
  const deck = new Near(diced(merge(both, onFoot)));
  for (const p of bridge) for (const r of [p.out, ...p.holes]) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], l = dist(a, b), m = mix(a, b, 0.5); if (l < 0.3) return; const e = unit(sub(b, a));
    // (only along the deck's own edge, not where the bridge meets the bank)
    const probe = (k: number) => { const x = m[0] - e[1] * k, y = m[1] + e[0] * k, q: P[] = [[x - 0.05, y - 0.05], [x + 0.05, y - 0.05], [x + 0.05, y + 0.05], [x - 0.05, y + 0.05]]; return common([{ out: q, holes: [] }], deck.by(q)).length > 0; };
    if (probe(0.2) === probe(-0.2)) return; const s = probe(0.2) ? 1 : -1, n: P = [-e[1] * 0.22 * s, e[0] * 0.22 * s];
    add('building', sunwise([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]), { high: 0.6, colour: 'stone', in: 'Bridge walls' });
  });

  // ---------------------------------------------------------------- what is solid, by quarter blocks, to find room for the small things
  const Q = 4, w = W * Q, hard = new Uint8Array(w * H * Q), soft = new Uint8Array(w * H * Q);
  const stamp = (M: Uint8Array, rs: P[][], v = 1) => fill(rs, Q, w, H * Q, (y, a, b) => M.fill(v, y * w + a, y * w + b)), stampAll = (M: Uint8Array, ps: Piece[], v = 1) => { for (const p of ps) stamp(M, [p.out, ...p.holes], v); };
  stampAll(hard, water, 2); stampAll(hard, both, 0); stampAll(hard, onFoot, 0);
  for (const s of out) if (s.kind === 'car') stamp(hard, [[[s.x - 1.8, s.y - 1.8], [s.x + 1.8, s.y - 1.8], [s.x + 1.8, s.y + 1.8], [s.x - 1.8, s.y + 1.8]]]); else if (!isFloor(s) && s.kind !== 'place') for (const p of parts(s)) if (p.z0 < 1.2) stamp(hard, [p.px.map((x, i) => [x, p.py[i]])]);
  for (const s of out) if (s.kind === 'water' && (s.layer ?? 0) > 0) stamp(hard, [corners(s) as P[]], 2); // (a pond)
  const roadOnly = new Uint8Array(w * H * Q); stampAll(roadOnly, both);
  stampAll(soft, cut(whole, merge(free, grow(water, 1.2)))); for (const s of out) if (s.kind === 'grass' && (s.layer ?? 0) > 0) stamp(soft, [corners(s) as P[]]); stampAll(soft, greens); stampAll(soft, onFoot, 0);
  const clear = (M: Uint8Array, x: number, y: number, r: number, bad: (v: number) => boolean) => { for (let b = -r; b <= r; b += 0.25) for (let a = -r; a <= r; a += 0.25) { if (Math.hypot(a, b) > r) continue; const X = Math.floor((x + a) * Q), Y = Math.floor((y + b) * Q); if (X < 0 || Y < 0 || X >= w || Y >= H * Q || bad(M[Y * w + X])) return false; } return true; };
  const free1 = (x: number, y: number, r: number) => clear(hard, x, y, r, v => v > 0), offRoad = (x: number, y: number, r: number) => clear(roadOnly, x, y, r, v => v > 0);
  // trees, on whatever is green; thicker in the open country than in the parks
  const trees: P[] = [], near = new Map<number, P[]>(), key = (x: number, y: number) => Math.floor(x / 6) * 1000 + Math.floor(y / 6);
  const plant = (x: number, y: number, gap: number) => {
    if (!free1(x, y, 0.8) || !offRoad(x, y, 0.8) || x < MARGIN + 1 || y < MARGIN + 1 || x > W - MARGIN - 1 || y > H - MARGIN - 1) return;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of near.get(key(x + i * 6, y + j * 6)) ?? []) if (dist(t, [x, y]) < gap) return;
    const p: P = [r2(x), r2(y)]; trees.push(p); const k = key(x, y), l = near.get(k); if (l) l.push(p); else near.set(k, [p]);
  };
  for (const s of out) if (s.kind === 'square' && s.layer === 3) stamp(soft, [corners(s) as P[]], 0);
  lot('trees'); for (let i = 0; i < 9000; i++) { const x = rng.range(MARGIN, W - MARGIN), y = rng.range(MARGIN, H - MARGIN), gap = 4.2 + rng.next() * 2; if (clear(soft, x, y, 0.6, v => !v)) plant(x, y, gap); }
  // (and closer together on the greens: those are woods)
  for (const g of [...greens, ...parks]) { lotAt('wood', g); const xs = g.out.map(p => p[0]), ys = g.out.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let i = 0; i < (x1 - x0) * (y1 - y0); i++) { const x = rng.range(x0, x1), y = rng.range(y0, y1), gap = 2.8 + rng.next(); if (clear(soft, x, y, 0.6, v => !v)) plant(x, y, gap); } }
  for (const s of [...out]) if (s.kind === 'square' && s.layer === 2 && s.w * s.h > 60) plant(s.x + s.w / 2, s.y + s.h / 2, 3);
  for (const [x, y] of trees) out.push({ id: id('t'), kind: 'tree', x, y, w: 0, h: 0 });
  // parked cars: along the kerb of the wide roads, and here and there beside the others
  const parked: P[] = [], roadLines = new Map(roads.map(r => [r, roadLine(r)]));
  for (const r of roads) if (!r.loop || wideOf(r) > 2) { lot(`cars ${r.name}`); const L = roadLine(r), off = wideOf(r) > 2 ? 1.4 : 0.45; for (let i = 30; i < L.length - 30; i += 38 + rng.int(0, 40)) { const side = rng.chance(0.5) ? 1 : -1, e = unit(sub(L[i + 1], L[i - 1])), x = L[i][0] - e[1] * off * side, y = L[i][1] + e[0] * off * side; if (!free1(x, y, 1.1) || parked.some(p => dist(p, [x, y]) < 14) || roads.some(o => o !== r && roadLines.get(o)!.some(p => dist(p, [x, y]) < wideOf(o) / 2 + 5))) continue; parked.push([x, y]); out.push({ id: id('v'), kind: 'car', x: r2(x), y: r2(y), w: 0, h: 0, turn: Math.round((Math.atan2(e[1] * side, e[0] * side) * 180) / Math.PI + 360) % 360 }); } }
  // ---------------------------------------------------------------- where players appear, and what there is to pick up: spread over the squares and the lanes, each as far from the rest as there is room for
  const spots: P[] = []; for (const { s } of walks) lines.get(s.name)!.forEach((p, i) => { if (i % 6 === 3) spots.push(p); }); for (const s of out) if (s.kind === 'square' && (s.layer ?? 0) > 1) for (let y = s.y + 1.5; y < s.y + s.h; y += 3) for (let x = s.x + 1.5; x < s.x + s.w; x += 3) spots.push([x, y]);
  for (const s of out) if (s.kind === 'lane' && s.layer === 50) spots.push([s.x + s.w / 2, s.y + s.h / 2]);
  const good = spots.map(([x, y]): P => [Math.floor(x) + 0.5, Math.floor(y) + 0.5]).filter(([x, y]) => free1(x, y, 0.9) && offRoad(x, y, 0.6) && !trees.some(t => dist(t, [x, y]) < 1.2)), spread = (n: number, gap: number, not: P[]) => { const got: P[] = []; let pool = good.filter(p => !not.some(q => dist(p, q) < 5)); while (got.length < n && pool.length) { const p = pool.reduce((b, q) => { const f = (a: P) => Math.min(60, ...got.map(g => dist(a, g))) + ((a[0] * 7.3 + a[1] * 3.1) % 1) * 4; return f(q) > f(b) ? q : b; }); if (got.some(g => dist(g, p) < gap)) break; got.push(p); pool = pool.filter(q => dist(q, p) >= gap); } return got; };
  const starts = spread(64, 9, []), items = spread(72, 9, starts);
  for (const [x, y] of starts) out.push({ id: id('s'), kind: 'start', x: r2(x), y: r2(y), w: 0, h: 0, turn: rng.int(0, 7) * 45 });
  const KINDS = [Wp.Shotgun, Wp.SMG, PT.Health, PT.Armor, Wp.SMG, Wp.Shotgun, PT.Health, Wp.Grenade, Wp.Molotov, Wp.Rocket, PT.Health, Wp.Electro, Wp.Flame];
  return { plan: { name: city.name, size: city.size, inland: true, shapes: out, spots: items.map(([x, y], i) => ({ x: r2(x), y: r2(y), type: KINDS[i % KINDS.length] })) }, made };
}
