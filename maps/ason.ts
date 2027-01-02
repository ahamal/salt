// Ason by itself: the first piece of the designed Amaravati (docs/AMARAVATI_DESIGNED.md, stage 1). Its streets are the real ones (© OpenStreetMap contributors), the square's middle made larger. The land between them is
// divided right through into houses that share their walls; a gully was let in last, and only where a house had no other way to its door; and there is one square, on purpose. All that is in ason.land.json, which the owner
// said yes to as a flat map on 31 December 2026 (docs/amaravati/ason-land-divided.png). Walls come from the outlines alone (src/map/packed.ts). Each house has
// its own roof (src/map/rooftops.ts), of the kind the real house on that spot has: tiles, a terrace or metal sheets, read off a picture from above into ason.roofs.json, with how many floors stand over its shop. How it looks: src/render/ason.ts.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type PlanShape } from '../src/map/plan';
import { band, common, cut, grow, join, merge, type P, type Piece } from '../src/map/outline';
import { paved, type Bed } from '../src/map/paving';
import { ready, walls, within, type Side } from '../src/map/packed';
import { faults, PITCH, RIM, rooftops, SHEET, type Kind } from '../src/map/rooftops';
import { add, dir, FIRE, FISH, FRUIT, LAMPS, lerp, SQUARE, stalls, STONE, TEMPLES, TRADES, WAITING, type Stall, type Trade, type XY } from '../src/map/ason';
import { addTile } from '../src/map/tiles';
import { lying, stand, type Place } from '../src/map/place';
import { PT, Wp } from '../src/sim/data/weapons';
import data from './ason.land.json';
import seen from './ason.roofs.json';

const land = data as unknown as { houses: { q: P[]; block: number }[]; gullies: P[][]; squares: P[][]; streets: Piece[]; lines: XY[][]; lanes: XY[][] };
const rnd = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 4.3) * 43758.5453; return v - Math.floor(v); }, sub = (p: XY, q: XY): XY => [p[0] - q[0], p[1] - q[1]], len = (p: XY) => Math.hypot(p[0], p[1]), unit = (p: XY): XY => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; };
const on = (l: Piece[], p: P) => l.some(k => within(k.out, p) && !k.holes.some(h => within(h, p)));
const what = (p: P): Side => (on(land.streets, p) ? 'street' : land.squares.some(s => within(s, p)) ? 'square' : land.gullies.some(g => within(g, p)) ? 'gully' : 'back');
/** Floors over its shop: as many as the real house seems to have. But one that stands to the south of a street has one: the camera looks from the south, and a taller one would hide whoever walks there. */
const floorsOf = (i: number) => (houses[i].walls.some(w => { const d = sub(w.b, w.a), l = len(d); return w.on === 'street' && l > 1 && -d[0] / l < -0.45; }) ? 1 : +seen.floors[i]), r64 = (v: number) => Math.round(v * 64) / 64;
/** How high the walls of each house are, in blocks. No two that touch agree, nor have they one colour (render/ason.ts has the five: 0 is brick): each was built in its own time. Of a few heights for its floors a house takes the one that differs most from those already standing beside it. */
function heights(list: { q: P[] }[]): { high: number; colour: number }[] {
  const near = (a: P[], b: P[]) => a.some((p, i) => { const c = lerp(p, a[(i + 1) % a.length], 0.5); return [lerp(p, c, 0.5), c, lerp(c, a[(i + 1) % a.length], 0.5)].some(m => b.some((s, k) => { const e = b[(k + 1) % b.length], d = sub(e, s), t = Math.max(0, Math.min(1, ((m[0] - s[0]) * d[0] + (m[1] - s[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))); return len(sub(m, add(s, d, t))) < 0.15; })); });
  const out: { high: number; colour: number }[] = []; list.forEach((h, i) => { const by = out.filter((_, j) => near(h.q, list[j].q) || near(list[j].q, h.q)), gap = (v: number) => Math.min(1, ...by.map(b => Math.abs(b.high - v))), base = (1.62 + 0.4 + floorsOf(i) * 1.4 + 0.12) / 1.6, may = [0.12, 0.36, 0, 0.24, 0.48].map(o => r64(base + o)); const like = [0, 1, 0, 2, 0, 3, 1][(i * 5 + (i >> 1)) % 7], colour = [like, 0, 1, 2, 3, 4].find(c => !by.some(b => b.colour === c)) ?? like; out.push({ high: may.sort((a, b) => Math.min(0.24, gap(b)) - Math.min(0.24, gap(a)))[0], colour }); }); return out;
}
/** A gully is half a pace wider than it was drawn, so that nobody sticks in it. */
land.gullies = join([...grow(join(land.gullies), 0.17), ...land.gullies.filter(g => land.squares.some(s => common(join([g]), grow(join([s]), 0.1)).length)).flatMap(g => grow(join([g]), 0.34))].map(p => p.out)).map(p => p.out); export const houses = walls(ready(land.houses, join([...land.gullies, ...land.squares])), what), eaves = heights(houses), tops = rooftops(houses, i => ({ kind: ({ T: 'tile', F: 'flat', S: 'sheet' } as Record<string, Kind>)[seen.kind[i]], eave: eaves[i].high }));

/** What each shop sells: one of the trades of its street, or of the square, and not what the shop beside it or across from it sells. The seed shop, of which there is one, looks on to the square from the north. */
export const trades = ((): (Trade | undefined)[] => {
  const out: (Trade | undefined)[] = [], at: XY[] = [], far = (p: XY, l: XY[]) => Math.min(...l.slice(1).map((b, i) => { const a = l[i], d = sub(b, a), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]))); return len(sub(p, add(a, d, t))); }));
  houses.forEach((h, i) => { const w = h.walls.filter(v => v.on === 'street').sort((a, b) => len(sub(b.b, b.a)) - len(sub(a.b, a.a)))[0]; if (!w) { out.push(undefined); at.push([1e3, 1e3]); return; } const m = lerp(w.a, w.b, 0.5), list = len(m) < 11.5 ? SQUARE : TRADES[land.lines.map((l, j) => [far(m, l), j]).sort((a, b) => a[0] - b[0])[0][1]], k = Math.floor(rnd(i, 3) * list.length), turned = list.map((_, j) => list[(k + j) % list.length]), gap = (t: Trade) => Math.min(9, ...out.map((o, j) => (o === t ? len(sub(at[j], m)) : 9))); out.push(turned.slice().sort((a, b) => gap(b) - gap(a))[0]); at.push(m); });
  const seed = at.map((m, i) => [Math.abs(m[0] + 1.5) + Math.abs(m[1] + 8.5), i]).sort((a, b) => a[0] - b[0])[0][1]; out[seed] = 'seeds'; return out;
})();
/** The old wooden houses, their upper floors all galleries and lattice, as two or three about Ason still are: tiled, with two floors over the shop, nearest to the square and apart from each other. */
const WOODEN = new Set<number>(); houses.map((h, i) => ({ i, d: len(lerp(h.q[0], h.q[2], 0.5)), c: lerp(h.q[0], h.q[2], 0.5) })).sort((a, b) => a.d - b.d).forEach(({ i, c }, _, l) => { if (WOODEN.size < 4 && tops[i].kind === 'tile' && floorsOf(i) > 1 && houses[i].walls.some(w => w.on === 'street' && (w.b[0] - w.a[0]) < 0.3 * len(sub(w.b, w.a)) && len(sub(w.b, w.a)) > 1.6) && !l.some(o => WOODEN.has(o.i) && len(sub(o.c, c)) < 8)) WOODEN.add(i); });
/** Ledges round the square where a pigeon may sit: the corners and middles of the roofs that look on to it. */
const sills = tops.flatMap(t => { const c = t.q[0], d = len(c); if (d > 15) return []; return t.kind === 'flat' ? t.q.flatMap((p, i) => [0.2, 0.5, 0.8].map(k => { const q = lerp(p, t.q[(i + 1) % t.q.length], k); return [q[0], q[1], t.eave + RIM]; })) : t.ridge ? [0.1, 0.3, 0.5, 0.7, 0.9].map(k => { const [a, b] = t.ridge!; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + 0.05]; }) : []; }).filter(p => Math.hypot(p[0], p[1]) < 14);
/** The floor: long dark stones along the walls, flagstones over the square, and along each street courses that turn as it turns; small bricks in the gullies and the little square. */
const way = (p: XY, q: XY) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, free = cut(join(land.streets.map(s => s.out)), merge(join(land.houses.map(h => h.q)), join(land.squares))), on1 = (l: Piece[]) => common(l, free);
const beds: Bed[] = [
  ...land.gullies.map((g): Bed => { let k = 0, L = 0; g.forEach((p, i) => { const d = len(sub(g[(i + 1) % g.length], p)); if (d > L) { L = d; k = i; } }); return { area: cut([{ out: g, holes: [] }], merge(join(houses.map(h => h.q)), join(land.squares))), lie: way(g[k], g[(k + 1) % g.length]) + 90, deep: 0.115, long: 0.23, of: 2 }; }),
  ...land.squares.map((s): Bed => ({ area: cut([{ out: s, holes: [] }], join(houses.map(h => h.q))), lie: way(s[0], s[1]), deep: 0.115, long: 0.23, of: 2 })),
  ...houses.flatMap(h => h.walls.filter(w => w.on === 'street').map((w): Bed => { const u = unit(sub(w.b, w.a)), n: XY = [u[1], -u[0]]; return { area: on1([{ out: [add(w.a, n, -0.1), add(w.b, n, -0.1), add(w.b, n, 0.4), add(w.a, n, 0.4)], holes: [] }]), lie: way(w.a, w.b), deep: 0.5, long: 1.15, of: 1 }; })),
  { area: on1([{ out: Array.from({ length: 24 }, (_, i): P => { const d = dir(i * 15); return [d[0] * 8.4, d[1] * 8.4]; }), holes: [] }]), lie: 8, deep: 0.52, long: 0.95, of: 0 },
  ...[...land.lines.map(l => [l, 2.6] as const), ...land.lanes.map(l => [l, 1.7] as const)].flatMap(([l, w]) => l.slice(1).map((p, i): Bed => ({ area: on1(band([add(l[i], unit(sub(l[i], p)), 0.3), add(p, unit(sub(p, l[i])), 0.3)], w)), lie: way(l[i], p) + 90, deep: 0.52, long: 0.95, of: 0 }))),
  { area: free, lie: 8, deep: 0.52, long: 0.95, of: 0 },
].filter(b => b.area.length), stones = paved(beds);

const X = 0, Y = 0, S: PlanShape[] = []; let n = 0;
const outline = (kind: PlanShape['kind'], where: string, pts: P[], more: Partial<PlanShape> = {}) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; S.push({ id: `a${++n}`, kind, in: where, x: x + X, y: y + Y, w, h, pts: pts.map(p => [(p[0] - x) / w, (p[1] - y) / h]), ...more }); };
const box = (where: string, x: number, y: number, r: number, turn: number, more: Partial<PlanShape>) => S.push({ id: `a${++n}`, kind: 'building', in: where, x: x + X - r, y: y + Y - r, w: r * 2, h: r * 2, turn, ...more });
const GROUND = merge(join(houses.map(h => h.q)), join(land.streets.map(s => s.out)), join(land.houses.map(h => h.q)));
for (const p of GROUND) outline('square', 'Old town', p.out, { surface: 'stone', layer: 10, plain: true }); for (const s of land.squares) outline('square', 'Square', s, { surface: 'brick', layer: 11 });
for (const t of tops) { outline('building', 'Houses', t.q, { high: r64(t.eave + (t.kind === 'flat' ? RIM : 0)), colour: 'white', ...(t.kind === 'flat' ? {} : { roof: t.kind === 'tile' ? PITCH : SHEET, rises: t.kind === 'tile' ? [t.m, [-t.m[0], -t.m[1]]] : [t.m] }) }); if (t.room) { const { at, l, d } = t.room, u: XY = [t.m[1], -t.m[0]]; outline('building', 'Houses', [[-l, -d], [l, -d], [l, d], [-l, d]].map(([x, y]) => add(add(at, u, x), t.m, y)), { from: t.eave, high: t.eave + 0.9, colour: 'brick' }); } }
for (const [k, t] of Object.entries(TEMPLES)) { box(k, t.x, t.y, t.foot, t.turn, { high: t.step, colour: 'stone' }); box(k, t.x, t.y, t.body, t.turn, { high: t.high, colour: 'brick' }); }
box('The fish of Ason', FISH[0], FISH[1], STONE.half, 8, { high: STONE.high, colour: 'stone' });
{ const u = dir(FIRE.turn), v: XY = [-u[1], u[0]], c = (a: number, b: number) => add(add([FIRE.x, FIRE.y], u, a * FIRE.half), v, b * 0.22); outline('building', 'Lamps', [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], { high: 0.5, colour: 'wood' }); }
for (const [l, half, wide] of [[WAITING, 0.72, 0.34], [FRUIT, 0.45, 0.2]] as const) for (const [x, y, a] of l) { const u = dir(a), v: XY = [-u[1], u[0]], c = (p: number, q: number) => add(add([x, y], u, p * half), v, q * wide); outline('building', 'Waiting', [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], { high: 0.55, colour: 'wood' }); }
for (const [x, y] of LAMPS) box('Lamps', x, y, 0.14, 0, { high: 1.4, colour: 'stone' });
const along = (l: XY[], t: number): XY => { let all = 0; for (let i = 1; i < l.length; i++) all += len(sub(l[i], l[i - 1])); let s = all * t; for (let i = 1; i < l.length; i++) { const d = len(sub(l[i], l[i - 1])); if (s <= d) return lerp(l[i - 1], l[i], s / d); s -= d; } return l[l.length - 1]; };
/** Sellers along the streets: against a shop front, never before a gully. */
const wayside: Stall[] = []; land.lines.forEach((l, i) => { for (let k = 0; k < 12; k++) { const t = 0.3 + k * 0.055 + 0.02 * rnd(i, k), c = along(l, t); if (len(c) < 11.5 || len(c) > 29 || rnd(i, k + 60) < 0.45) continue; const u = unit(sub(along(l, t + 0.02), c)), s = rnd(i, k + 80) < 0.5 ? 1 : -1, m: XY = [-u[1] * s, u[0] * s]; let d = 0; while (d < 4 && on(land.streets, add(c, m, d))) d += 0.05; const q = add(c, m, d - 0.72), a = (Math.atan2(m[1], m[0]) * 180) / Math.PI, clear = [-1.1, 0, 1.1].every(e => { const p = add(add(q, u, e), m, 0.9); return houses.some(h => within(h.q, p)); }); if (clear && !wayside.some(w => len(sub([w.x, w.y], q)) < 3.4)) wayside.push({ x: q[0], y: q[1], a, brolly: rnd(k, i + 5) < 0.3, seed: i * 9 + k }); } });
const market = [...stalls(), ...wayside];
for (const s of market) { const u = dir(s.a), v: XY = [-u[1], u[0]], c = (a: number, b: number) => add(add([s.x, s.y], u, a), v, b); outline('building', 'Market', [c(-0.38, -0.66), c(0.38, -0.66), c(0.38, 0.66), c(-0.38, 0.66)], { high: 0.3, colour: 'wood' }); }
S.push({ id: 'pl', kind: 'place', x: X - 7.5, y: Y - 7.5, w: 15, h: 15, name: 'Ason', in: 'Ason', fight: true });
const start = (id: string, p: XY) => S.push({ id, kind: 'start', x: X + p[0], y: Y + p[1], w: 0, h: 0, turn: (Math.atan2(-p[1], -p[0]) * 180) / Math.PI });
land.lines.forEach((l, i) => start(`s${i}`, along(l, 0.62))); land.lanes.forEach((l, i) => start(`t${i}`, along(l, 0.5)));
const lie = (p: XY, type: number) => ({ x: X + p[0], y: Y + p[1], type }), sq = land.squares[0], spots = [lie([0.4, 1.5], Wp.Rocket), lie(lerp(sq[0] as XY, sq[2] as XY, 0.5), PT.Armor), ...land.lanes.map((l, i) => lie(along(l, 0.32), [PT.Health, Wp.SMG, PT.Health, Wp.Shotgun, PT.Health, Wp.Shotgun, PT.Health, Wp.Grenade][i])), ...land.lines.map((l, i) => lie(along(l, 0.4), i % 2 ? Wp.SMG : Wp.Shotgun))];

{ const wrong = faults(tops); if (wrong.length) throw new Error(`Ason: ${wrong.join('; ')}`); }
// (all of the plan's is drawn by render/ason.ts, in pieces of the map: each piece is told its own walls and roofs)
for (const s of S) if (s.kind === 'building') s.skinned = true;
export const ASON: Place = {
  id: 'ason', ground: GROUND, shapes: S, spots,
  draw: (map, X, Y) => {
    const tile = (x: number, y: number, r: number, p: object) => addTile(map, { kind: 'ason', x: X, y: Y, z: map.world.ground, p }, X + x, Y + y, r), r3 = (v: number) => Math.round(v * 1000) / 1000, deep = (v: unknown): unknown => (Array.isArray(v) ? v.map(deep) : typeof v === 'number' ? r3(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v);
    tile(0, 0, 8, { square: true, stalls: deep(market) });
    const w = map.world, G = w.ground; w.zones.push({ type: 'deco', name: 'ason', x0: X - 8, y0: Y - 8, x1: X + 8, y1: Y + 8, l0: G, l1: G + 5, params: { kind: 'ason', x: X, y: Y, stalls: deep(market), lines: deep(land.lines), sills: deep(sills) } } as never);
    const at = (q: P[]) => { const c = q.reduce((a, p): P => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]); return `${Math.floor(c[0] / 12)},${Math.floor(c[1] / 12)}`; }, by = new Map<string, { walls: object[]; tops: object[]; stones: number[][]; bricks: object[] }>(), into = (k: string) => by.get(k) ?? (by.set(k, { walls: [], tops: [], stones: [], bricks: [] }), by.get(k)!);
    tops.forEach((t, i) => { const k = into(at(t.q)); k.walls.push(deep({ walls: houses[i].walls, high: t.eave + (t.kind === 'flat' ? RIM : 0), floors: floorsOf(i), seed: i, colour: eaves[i].colour, trade: trades[i], wood: WOODEN.has(i) }) as object); k.tops.push(deep({ ...t, seed: i, colour: eaves[i].colour }) as object); });
    // (a stone: what it is of and its own number in one, then its corners in hundredths of a block)
    for (const s of stones) into(at(s.q)).stones.push([s.of * 100 + Math.floor(s.n * 99), ...s.q.flat().map(v => Math.round(v * 100))]);
    // (brick: its ground, cut to the squares the map is drawn in, and the way it lies)
    for (const b of beds) if (b.of === 2) for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) for (const p of common(b.area, [{ out: [[i * 12, j * 12], [i * 12 + 12, j * 12], [i * 12 + 12, j * 12 + 12], [i * 12, j * 12 + 12]], holes: [] }])) into(`${i},${j}`).bricks.push(deep({ out: p.out, holes: p.holes, lie: b.lie, deep: b.deep, long: b.long }) as object);
    for (const [k, v] of by) { const [a, b] = k.split(',').map(Number); tile(a * 12 + 6, b * 12 + 6, 6, v); }
  },
};

/** By itself: on grass, with a road round it. */
export const ason: Recipe = {
  id: 'ason', title: 'Ason', status: 'workshop', players: [2, 8], about: 'Ason, designed: its real streets, the land between them packed with houses, gullies, three temples and a crowded market.',
  build: () => {
    const W = 96, H = 96, X = 48, Y = 48, green: PlanShape = { id: 'green', kind: 'grass', x: 1, y: 1, w: W - 2, h: H - 2, layer: -1 }, round: PlanShape = { id: 'round', kind: 'road', in: 'Round the outside', x: X - 43.4, y: Y - 43.4, w: 86.8, h: 86.8, lanes: 2, loop: true, name: 'Round the outside', pts: Array.from({ length: 16 }, (_, i): P => { const d = dir(i * 22.5); return [(d[0] + 1) / 2, (d[1] + 1) / 2]; }) };
    const map = buildPlan({ name: 'Ason', size: [W, H], inland: true, shapes: [green, round, ...stand(ASON, X, Y)], spots: lying(ASON, X, Y) }); ASON.draw(map, X, Y); return map;
  },
};
