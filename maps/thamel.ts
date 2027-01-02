// Thamel: the second piece of the designed Amaravati, made again from real pictures on 1 January 2027 (docs/THAMEL.md). Its ground is thamel.land.json: the real streets at their real width and the real houses (© OpenStreetMap contributors),
// drawn up shoulder to shoulder. What stands in the places everybody knows is in src/map/thamel.ts; how it all looks is in src/render/thamel.ts, thamelroofs.ts and thamelyards.ts.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type PlanShape } from '../src/map/plan';
import { band, common, cut, grow, join, merge, plainer, type P, type Piece } from '../src/map/outline';
import { paved } from '../src/map/paving';
import { ready, walls, within, type Side } from '../src/map/packed';
import { faults, RIM, rooftops, SHEET, PITCH, type Kind } from '../src/map/rooftops';
import { add, along, dir, far, floor, heights, len, lerp, middle, on, parcels, r64, rnd, short, sub, unit } from '../src/map/quarter';
import { BAHAL, BAND, BIKES, CLUB, CLUBYARD, FIRES, GARDEN, HOTEL, KNOWN, MALL, MANSION, OTHERS, place, STAIRS, TABLES, TAXIS, TRADES, VENUES, WAITING, WINGS, type Thing, type Trade, type Venue, type Yard } from '../src/map/thamel';
import { addTile } from '../src/map/tiles';
import { lying, stand, type Place } from '../src/map/place';
import { PT, Wp } from '../src/sim/data/weapons';
import data from './thamel.land.json';

const land = data as unknown as { houses: { q: P[]; block: number }[]; sheds: P[][]; yards: P[][]; gullies: Piece[]; streets: Piece[]; squares: { n: string; q: P[] }[]; lines: { n: string; w: number; p: P[] }[]; lanes: { n: string; w: number; p: P[] }[] };
const one = (q: P[]): Piece[] => join([q]), corners = (c: Yard, grown = 0): P[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([a, b]) => place(c, (a * c.w) / 2 + a * grown, (b * c.h) / 2 + b * grown));
const YARDS: Yard[] = [GARDEN, BAND, FIRES, BAHAL, CLUBYARD], yards = YARDS.map(y => corners(y)), streets = merge(land.streets), gullies = cut(grow(land.gullies, 0.08), merge(streets, one(corners(MALL)), one(corners(HOTEL)), one(corners(MANSION)), one(corners(CLUB)))), court = join(yards), GREAT = join([HOTEL, MANSION, CLUB, MALL].map(y => corners(y)));
const what = (p: P): Side => (on(streets, p) ? 'street' : on(court, p) ? 'square' : on(gullies, p) ? 'gully' : 'back');
/** An outline without the spikes, out along a line and back along the same one, that cutting leaves on some: a house with one on it does not come out solid, and whoever walked over its roof fell in. */
const spikeless = (q0: P[]): P[] => { const q = q0.slice(); for (;;) { const i = q.findIndex((b, k) => { const a = q[(k + q.length - 1) % q.length], c = q[(k + 1) % q.length], u = sub(a, b), v = sub(c, b), m = len(u) * len(v); return m < 1e-4 || (u[0] * v[0] + u[1] * v[1]) / m > 0.99; }); if (i < 0 || q.length < 4) return q; q.splice(i, 1); } };
const houses = walls(ready(land.houses, merge(gullies, court, grow(GREAT, 0.04))).map(h => ({ ...h, q: spikeless(h.q) })), what);
const size = (q: P[]) => Math.abs(q.reduce((a, p, i) => a + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0)) / 2;
/** Ground between the houses that nobody could walk into or out of: slits, and courts with no way in. They are built over, or whoever fell in from a roof would be stuck there. */
const pits = ((): P[][] => { const solid = merge(join(houses.map(h => h.q)), join(land.sheds), GREAT), all: Piece[] = [{ out: [[-75, -62], [77, -62], [77, 42], [-75, 42]], holes: [] }], free = cut(all, solid), big = (k: Piece) => size(k.out), core = grow(free, -0.34).sort((a, b) => big(b) - big(a))[0]; return grow(grow(cut(free, grow([core], 0.35)), -0.02), 0.03).flatMap(k => (k.holes.length || big(k) < 0.03 ? [] : [spikeless(plainer(k.out, 0.02))])); })();
/** What is built on behind them: low, under a sheet of tin. */
const sheds = walls([...houses.map(h => ({ q: h.q, block: h.block })), ...[...land.sheds, ...pits].map(q => ({ q, block: -1 }))], what).slice(houses.length), LOW = 0.94;
const nearest = (p: P) => { const i = houses.findIndex(h => within(h.q, p)); return i >= 0 ? i : houses.map((h, j) => [len(sub(middle(h.q), p)), j]).sort((a, b) => a[0] - b[0])[0][1]; };
const front = houses.map(h => h.walls.filter(v => v.on === 'street').sort((a, b) => len(sub(b.b, b.a)) - len(sub(a.b, a.a)))[0]), street = front.map(w => { if (!w) return ''; const m = lerp(w.a, w.b, 0.5); return land.lines.map(s => [far(m, s.p) - s.w / 2, s.n] as [number, string]).sort((a, b) => a[0] - b[0])[0][1]; });
const venues = new Map<number, Venue>(), fixed = new Map<number, number>(), known = new Map<number, { style: number; colour: number }>(), climbs = STAIRS.map(s => { const i = nearest(s.ahead ? place(s.yard, s.a + s.l / 2 + 2, s.b) : place(s.yard, s.a + s.l / 2 + 0.35, s.b + Math.sign(s.b) * 1.1)); venues.set(i, s.venue); fixed.set(i, s.floors); return { ...s, i }; });
for (const [p, v, n] of VENUES) { const i = nearest(p); venues.set(i, v); fixed.set(i, n); } for (const k of KNOWN) { const i = nearest(k.at); known.set(i, k); fixed.set(i, k.floors); }
/** An old house of brick and carved wood, of which a few are left, three floors high. */
const OLD = new Set<number>(); houses.forEach((h, i) => { if (OLD.size < 22 && !fixed.has(i) && street[i] !== 'Mandala' && rnd(i, 5) < 0.16 && size(h.q) < 13 && ![...OLD].some(o => len(sub(middle(houses[o].q), middle(h.q))) < 11)) OLD.add(i); });
/** Floors over its shop: five to seven in all on a street, as the pictures show; four on Mandala Street; anything from three behind. */
/** On the south side of a street a house hides whoever walks there from a camera that looks from the south: two floors there, and three where the street is three blocks wide. */
const south = houses.map((h, i) => h.walls.some(w => { const d = sub(w.b, w.a), l = len(d); return w.on === 'street' && l > 1 && -d[0] / l < -0.45; }) ? ((land.lines.find(l => l.n === street[i])?.w ?? 2.6) >= 2.95 ? 2 : 1) : 9);
const floorsOf = (i: number) => fixed.get(i) ?? Math.min(south[i], OLD.has(i) ? 2 : street[i] === 'Mandala' ? [2, 3, 3][Math.floor(rnd(i, 21) * 3)] : street[i] ? [4, 3, 4, 5, 4, 5, 3, 4, 5][Math.floor(rnd(i, 21) * 9)] : [2, 3, 4, 3, 2, 4][Math.floor(rnd(i, 21) * 6)]);
/** How each is built: 0 painted concrete, 1 painted with balconies and balustrades, 2 brick between bands of concrete, 3 glass, 4 old, 5 new brick in the old style, as on Mandala Street; 6 and 7 the two corners of the chowk. */
const style = (i: number) => known.get(i)?.style ?? (OLD.has(i) ? 4 : street[i] === 'Mandala' ? 5 : [2, 0, 2, 1, 2, 0, 2, 3, 0, 2, 1, 2][Math.floor(rnd(i, 33) * 12)]), PAINTS = 8, kindOf = (i: number): Kind => (venues.has(i) || fixed.has(i) ? 'flat' : OLD.has(i) || style(i) === 5 ? 'tile' : rnd(i, 8) < (size(houses[i].q) > 11 ? 0.2 : 0.1) ? 'sheet' : 'flat');
const eaves = heights(houses, floorsOf, PAINTS, i => [0, 1, 2, 4, 5, 6, 0, 7, 2, 1][Math.floor(rnd(i, 12) * 10)]).map((e, i) => ({ high: e.high, colour: known.get(i)?.colour ?? ([2, 4, 5].includes(style(i)) ? 8 + Math.floor(rnd(i, 14) * 3) : e.colour === 3 ? 5 : e.colour) }));
const tops = rooftops(houses, i => ({ kind: kindOf(i), eave: eaves[i].high })); for (const [i] of venues) { delete tops[i].tank; if (venues.get(i) !== 'plain') delete tops[i].room; }
/** A back building one can step down from into a gully is low; one shut in by houses comes up to the lowest of their roofs, so that it is no pit either. */
const shedHigh = sheds.map(s => { if (s.walls.some(w => w.on !== 'back' && len(sub(w.b, w.a)) > 0.7)) return LOW; const near = houses.flatMap((h, i) => (len(sub(middle(h.q), middle(s.q))) < 9 && common(grow(one(s.q), 0.12), one(h.q)).length ? [eaves[i].high] : [])); return near.length ? r64(Math.min(...near)) : LOW; });
/** What each shop is: one of the trades of its street, and not what stands beside it. */
const trades = ((): (Trade | undefined)[] => { const out: (Trade | undefined)[] = [], at: P[] = []; houses.forEach((_, i) => { const w = front[i]; if (!w) { out.push(undefined); at.push([1e3, 1e3]); return; } const m = lerp(w.a, w.b, 0.5), l = (TRADES[street[i]] ?? TRADES['']).l, k = Math.floor(rnd(i, 3) * l.length), gap = (t: Trade) => Math.min(7, ...out.map((o, j) => (o === t ? len(sub(at[j], m)) : 7))); out.push(l.map((_, j) => l[(k + j) % l.length]).sort((a, b) => gap(b) - gap(a))[0]); at.push(m); }); return out; })();
/** Poles, one every few houses, close to the wall, now on one side and now on the other. */
const poles = land.lines.filter(l => l.n !== 'Mandala').map((l, k) => { const all = l.p.slice(1).reduce((a, q, i) => a + len(sub(q, l.p[i])), 0), n = Math.max(1, Math.floor(all / 5.5)); return Array.from({ length: n }, (_, i): P | undefined => { const t = (i + 0.5) / n, a = along(l.p, t), b = along(l.p, Math.min(1, t + 0.01)), u = unit(sub(b, a)), s = k % 2 ? 1 : -1, v: P = [-u[1] * s, u[0] * s]; for (let o = l.w / 2 + 0.3; o > 0.5; o -= 0.05) { const q = add(a, v, o), ok = [[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42]].every(([x, y]) => on(streets, [q[0] + x, q[1] + y])); if (ok && on(streets, add(q, v, 0.72))) return undefined; if (ok) return Math.abs(q[0] - 1) < 62 && Math.abs(q[1] + 10) < 37 && !land.lines.some(m => m !== l && far(q, m.p) < m.w / 2 - 0.3) ? q : undefined; } return undefined; }).filter((p): p is P => !!p); });

const hw = 61, hh = 36, X = 0, Y = 0, S: PlanShape[] = []; let n = 0;
const outline = (kind: PlanShape['kind'], where: string, pts: P[], more: Partial<PlanShape> = {}) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; S.push({ id: `t${++n}`, kind, in: where, x: x + X, y: y + Y, w, h, pts: pts.map(p => [(p[0] - x) / w, (p[1] - y) / h]), ...more }); };
const block = (where: string, c: P, turn: number, a: number, b: number, high: number, colour: PlanShape['colour'] = 'wood', from?: number) => { const u = dir(turn), v: P = [-u[1], u[0]], q = (s: number, t: number) => add(add(c, u, s * a), v, t * b); outline('building', where, [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], { high, colour, ...(from ? { from } : {}) }); };
const GROUND = merge(streets, join(houses.map(h => h.q)), join(sheds.map(s => s.q)), join(land.houses.map(h => h.q)), join(land.sheds), join(land.yards), gullies, court, GREAT);
for (const p of GROUND) outline('square', 'Thamel', p.out, { surface: 'stone', layer: 10, plain: true });
outline('grass', 'The garden', corners(GARDEN, -0.5), { layer: 12 });
/** Does a straight line from one place to another stay over the street all the way, clear of the houses? */
const clear = (a: P, b: P, by = 0.16) => { const L = len(sub(b, a)), u = unit(sub(b, a)), v: P = [-u[1], u[0]]; for (let d = 0.1; d < L - 0.05; d += 0.15) for (const s of [-by, by]) if (!on(streets, add(add(a, u, d), v, s))) return false; return true; }, links = poles.map(l => l.map((p, i) => (l[i + 1] && len(sub(l[i + 1], p)) < 14 && clear(p, l[i + 1]) ? 1 : 0)));
/** Where something can hang across a street, from wall to wall: each place's two ends, every so often along it, and none where the street is too wide for it. */
const spans = land.lines.map(l => { const gap = l.n === 'Mandala' ? 0.85 : 2.1, out: number[][] = []; let d = 0.8; for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], L = len(sub(b, a)), u = unit(sub(b, a)), v: P = [-u[1], u[0]]; for (; d < L; d += gap) { const c = add(a, u, d), reach = (q: P, s: number) => { let o = 0; while (o < 3 && on(streets, add(q, v, o * s))) o += 0.08; return o; }, e = 0.7 * (rnd(out.length, i) - 0.5), A = add(c, u, -e), B = add(c, u, e), x = reach(A, -1), y = reach(B, 1); if (x + y > l.w + 0.9 || x > 2 || y > 2 || x < 0.3 || y < 0.3 || Math.abs(c[0] - 1) > 61 || Math.abs(c[1] + 10) > 36) { out.push([]); continue; } out.push([...add(A, v, 0.06 - x), ...add(B, v, y - 0.06)]); } d -= L; } out.forEach((q, i) => { const n = out[i + 1]; if (q.length && n?.length) q.push(clear([q[2], q[3]], [n[0], n[1]], 0) ? 1 : 0); }); return out; });
/** Where wires, flags and poles come close before each wall of a house, so that no board is hung there: how far along the wall from its right end, how far out, and from what height to what, in drawing units. */
const lines3: { a: P; b: P; lo: number; hi: number }[] = [...poles.flatMap((l, k) => l.flatMap((p, i) => [{ a: p, b: p, lo: 0, hi: 6.4 }, ...(links[k][i] ? [{ a: p, b: l[i + 1], lo: 3.6, hi: 5.9 }] : [])])), ...spans.flatMap(l => l.flatMap((q, i) => (q.length ? [{ a: [q[0], q[1]] as P, b: [q[2], q[3]] as P, lo: 3, hi: 6.3 }, ...(q[4] ? [{ a: [q[2], q[3]] as P, b: [l[i + 1][0], l[i + 1][1]] as P, lo: 3.6, hi: 5.9 }] : [])] : [])))];
const dots = lines3.flatMap(s => { const L = len(sub(s.b, s.a)), n = Math.max(1, Math.ceil(L / 0.25)); return Array.from({ length: n + 1 }, (_, i) => ({ p: lerp(s.a, s.b, i / n), lo: s.lo, hi: s.hi })); });
const nearWall = (w: { a: P; b: P }) => { const L = len(sub(w.a, w.b)), u = unit(sub(w.a, w.b)), v: P = [-u[1], u[0]]; return dots.flatMap(d => { const q = sub(d.p, w.b), a = q[0] * u[0] + q[1] * u[1], o = q[0] * v[0] + q[1] * v[1]; return a > -0.3 && a < L + 0.3 && o > -0.15 && o < 1.1 ? [[a * 1.6, o * 1.6, d.lo, d.hi]] : []; }); };
const open = new Set(climbs.map(c => c.i));
tops.forEach((t, i) => { outline('building', 'Houses', t.q, { high: r64(t.eave + (t.kind === 'flat' && !open.has(i) ? RIM : 0)), colour: 'white', ...(t.kind === 'flat' ? {} : { roof: t.kind === 'tile' ? PITCH : SHEET, rises: t.kind === 'tile' ? [t.m, [-t.m[0], -t.m[1]]] : [t.m] }) }); if (t.room) { const { at, l, d } = t.room, u: P = [t.m[1], -t.m[0]]; outline('building', 'Houses', ([[-l, -d], [l, -d], [l, d], [-l, d]] as P[]).map(([x, y]) => add(add(at, u, x), t.m, y)), { from: t.eave, high: t.eave + 0.9, colour: 'brick' }); } });
sheds.forEach((s, i) => outline('building', 'Houses', s.q, { high: shedHigh[i], colour: 'brick' }));
// (the roofs one can climb to: a stair along the court's wall, a landing at its head, and a low wall round the roof that is open there)
const stairs = climbs.map(c => { const top = eaves[c.i].high, y = c.yard, half = c.ahead ? 0.75 : 0.45, end = place(y, c.a + c.l / 2 + half - 0.02, c.b), m = place(y, c.a, c.b); S.push({ id: `t${++n}`, kind: 'stairs', in: 'Stairs', x: m[0] + X - c.l / 2, y: m[1] + Y - c.w / 2, w: c.l, h: c.w, turn: y.turn, slant: true, from: 0, high: top }); block('Stairs', end, y.turn, half, c.w / 2, top, 'brick'); const q = tops[c.i].q, mouth = c.ahead ? place(y, c.a + c.l / 2 + half + 0.5, c.b) : place(y, c.a + c.l / 2 + 0.43, c.b + Math.sign(c.b) * 0.5); q.forEach((a, j) => { const b = q[(j + 1) % q.length], L = len(sub(b, a)), k = Math.max(1, Math.round(L / 0.5)); for (let e = 0; e < k; e++) { const p = lerp(a, b, (e + 0.5) / k); if (len(sub(p, mouth)) < 0.75) continue; const u = unit(sub(b, a)), v: P = [-u[1], u[0]]; block('Roof wall', add(p, v, 0.07), (Math.atan2(u[1], u[0]) * 180) / Math.PI, L / k / 2, 0.05, top + 0.36, 'white', top - 0.1); } }); return { ...c, yard: undefined, x: y.x, y: y.y, turn: y.turn, half, top, at: m, end, mouth }; });
const great = (y: Yard, high: number, colour: PlanShape['colour']) => block('Great houses', [y.x, y.y], y.turn, y.w / 2, y.h / 2, high, colour);
great(MANSION, 3.5, 'white'); great(HOTEL, 5, 'white'); great(CLUB, 3.2, 'brick'); for (const t of WINGS) block('The brick centre', place(MALL, t.a, t.b), MALL.turn, t.hw, t.hh, t.high, 'brick');
for (const [yard, list] of [...TABLES, ...OTHERS] as [Yard, Thing[]][]) for (const t of list) block('Yards', place(yard, t.a, t.b), yard.turn + (t.turn ?? 0), t.hw, t.hh, t.high);
for (const l of poles) for (const p of l) block('Poles', p, 0, 0.09, 0.09, 2.6, 'stone'); for (const [x, y, a] of WAITING) block('Waiting', [x, y], a, 0.72, 0.34, 0.55);
for (const [x, y, a] of TAXIS) block('Taxis', [x, y], a, 0.6, 0.32, 0.5);
for (const [x, y, a, m] of BIKES) for (let i = 0; i < m; i++) block('Motorbikes', add([x, y], dir(a), i * 0.5), a + 70, 0.42, 0.14, 0.5);
S.push({ id: 'pl', kind: 'place', x: X - 25, y: Y - 18, w: 30, h: 26, name: 'Thamel', in: 'Thamel', fight: true });
const inner = land.lines.filter(l => l.n), inside = (p: P) => Math.abs(p[0] - 1) < hw - 1 && Math.abs(p[1] + 10) < hh - 1, lie = (p: P, type: number) => ({ x: X + p[0], y: Y + p[1], type }), start = (id: string, p: P) => { if (inside(p)) S.push({ id, kind: 'start', x: X + p[0], y: Y + p[1], w: 0, h: 0, turn: (Math.atan2(-10 - p[1], -p[0]) * 180) / Math.PI }); };
inner.forEach((l, i) => { start(`s${i}`, along(l.p, 0.3)); start(`e${i}`, along(l.p, 0.72)); });
// (the best of it lies in the courts and on the roofs, for whoever finds them)
const roofAt = (i: number): P => middle(houses[i].q), spots = [lie(place(GARDEN, 3.6, 0.6), PT.Armor), lie(place(BAND, 0.9, -0.7), Wp.Rocket), lie(place(FIRES, 0, 0.5), Wp.Grenade), lie(place(BAHAL, 2.6, 0.4), PT.Health), lie(place(MALL, -1, 1), Wp.Rocket), lie(place(CLUBYARD, 0, 0.3), Wp.SMG), ...inner.filter(l => inside(along(l.p, 0.5))).map((l, i) => lie(along(l.p, 0.5), [Wp.Shotgun, PT.Health, Wp.SMG][i % 3])), ...land.lanes.filter(l => l.p.length > 2 && !/Center Mart/.test(l.n) && inside(along(l.p, 0.5))).slice(0, 8).map((l, i) => lie(along(l.p, 0.5), i % 2 ? PT.Health : Wp.SMG))]; void roofAt;

{ const wrong = faults(tops); if (wrong.length) throw new Error(`Thamel: ${wrong.join('; ')}`); }
for (const s of S) if (s.kind === 'building') s.skinned = true;
export const THAMEL: Place = {
  id: 'thamel', ground: GROUND, shapes: S, spots,
  draw: (map, X, Y) => {
    const w = map.world, G = w.ground;
    // ---- the floor: asphalt in the streets, slabs of stone on Mandala Street, in the gullies and wherever else there is ground between the houses, small bricks in the courts
    const solid = merge(join(land.sheds), join(pits), GREAT), mandala = land.lines.filter(l => l.n === 'Mandala'), slab = common(streets, merge(...mandala.map(l => band(l.p, 1.5)), join(land.squares.filter(s => s.n === 'Mandala Chowk').map(s => s.q)))), road = cut(streets, slab);
    const garden = one(corners(GARDEN, -0.5)), built = join(land.houses.map(h => h.q)), back = cut(grow(grow(merge(built, join(land.yards), gullies, court), 0.3), -0.3), merge(streets, gullies, court)), paths = merge(slab, gullies, back);
    const lines = [...mandala, ...land.lanes].map(l => ({ p: l.p, w: l.w })), brick = [...[BAND, FIRES, BAHAL].map(y => ({ area: one(corners(y)), lie: y.turn })), { area: merge(cut(one(corners(GARDEN)), garden), one(corners(CLUBYARD))), lie: 2 }];
    const beds = floor({ houses: houses.map((h, i) => (street[i] === 'Mandala' ? h : { ...h, walls: [] })), streets: paths, solid, lines, brick, stone: [0.28, 0.46] }), mall = common(one(corners(MALL)), one(corners(MALL))), stones = paved([...beds, { area: cut(mall, join(WINGS.map(t => corners({ x: place(MALL, t.a, t.b)[0], y: place(MALL, t.a, t.b)[1], turn: MALL.turn, w: t.hw * 2, h: t.hh * 2 })))), lie: MALL.turn, deep: 0.5, long: 0.5, of: 0 }]), { by, at } = parcels(stones, beds, [hw + 10, hh + 22]);
    const tips = land.lines.flatMap((l, i) => [l.p[0], l.p[l.p.length - 1]].filter(e => !land.lines.some((o, j) => j !== i && far(e, o.p) < 1.5)));
    const roads = new Map<string, object[]>(); for (let i = -6; i < 6; i++) for (let j = -5; j < 4; j++) for (const p of common(road, [{ out: [[i * 12, j * 12], [i * 12 + 12, j * 12], [i * 12 + 12, j * 12 + 12], [i * 12, j * 12 + 12]], holes: [] }])) { const k = `${i},${j}`; at([[i * 12 + 6, j * 12 + 6]]); roads.set(k, [...(roads.get(k) ?? []), short({ out: p.out, holes: p.holes, ends: tips.filter(e => Math.abs(e[0] - i * 12 - 6) < 8 && Math.abs(e[1] - j * 12 - 6) < 8) }) as object]); }
    tops.forEach((t, i) => { const k = at(t.q), like = { seed: i, colour: eaves[i].colour }; k.walls.push(short({ walls: houses[i].walls, near: houses[i].walls.map(w => (w.on === 'street' ? nearWall(w) : [])), high: t.eave + (t.kind === 'flat' ? RIM : 0), floors: floorsOf(i), style: style(i), trade: trades[i], ...(street[i] ? { thick: TRADES[street[i]].thick } : {}), ...like }) as object); k.tops.push(short({ ...t, ...(venues.has(i) ? { venue: venues.get(i), ...(open.has(i) ? { mouth: stairs.find(s => s.i === i)!.mouth } : {}) } : {}), ...like }) as object); });
    sheds.forEach((s, i) => at(s.q).walls.push(short({ shed: s.q, walls: s.walls, high: shedHigh[i], floors: 0, style: 0, seed: i, colour: 8 }) as object));
    const tile = (x: number, y: number, r: number, p: object) => addTile(map, { kind: 'thamel', x: X, y: Y, z: G, p }, X + x, Y + y, r);
    for (const [name, c] of Object.entries({ garden: GARDEN, mansion: MANSION, hotel: HOTEL, band: BAND, fires: FIRES, bahal: BAHAL, mall: MALL, club: CLUBYARD })) tile(c.x, c.y, 4, { yard: name });
    poles.forEach((l, i) => { if (l.length) { const c = l[l.length >> 1]; tile(c[0], c[1], 4, { poles: short(l), links: links[i], seed: i }); } });
    land.lines.forEach((l, i) => { const p = along(l.p, 0.5); if (l.n) tile(p[0], p[1], 4, { over: l.n, spans: short(spans[i]), seed: i }); });
    stairs.forEach(s => tile(s.at[0], s.at[1], 3, { stair: short(s) }));
    for (const [k, v] of by) { const [a, b] = k.split(',').map(Number); tile(a * 12 + 6, b * 12 + 6, 5, { ...v, ...(roads.has(k) ? { roads: roads.get(k) } : {}) }); }
    const roofs = [...by.values()].flatMap(v => v.tops as { venue?: Venue }[]).filter(r => r.venue);
    w.zones.push({ type: 'deco', name: 'thamel', x0: X - 8, y0: Y - 8, x1: X + 8, y1: Y + 8, l0: G, l1: G + 7, params: { kind: 'thamel', x: X, y: Y, lines: short(land.lines), roofs } } as never);
  },
};

/** By itself: on grass, with a road round it. */
export const thamel: Recipe = {
  id: 'thamel', title: 'Thamel', status: 'workshop', players: [2, 8], about: 'Thamel from real pictures: narrow streets between tall houses, boards to the fourth floor, courts behind, and restaurants on the roofs.',
  build: () => {
    const W = 136, H = 92, X = 67, Y = 56, green: PlanShape = { id: 'green', kind: 'grass', x: 1, y: 1, w: W - 2, h: H - 2, layer: -1 }, e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55, way = Array.from({ length: 20 }, (_, i): P => { const d = dir(i * 18 + 9); return [1 + e(d[0]) * (hw + 2.9), -10 + e(d[1]) * (hh + 4)]; }), xs = way.map(p => p[0]), ys = way.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const round: PlanShape = { id: 'round', kind: 'road', in: 'Round the outside', x: x0 + X, y: y0 + Y, w, h, lanes: 2, loop: true, name: 'Round the outside', pts: way.map((p): P => [(p[0] - x0) / w, (p[1] - y0) / h]) };
    const map = buildPlan({ name: 'Thamel', size: [W, H], inland: true, shapes: [green, round, ...stand(THAMEL, X, Y)], spots: lying(THAMEL, X, Y) }); THAMEL.draw(map, X, Y); return map;
  },
};
