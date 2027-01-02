// What any quarter of houses packed wall to wall needs when its map is built: how high each house is and of what colour, how its floor is laid, and the parcels its drawing is handed out in. First made for Thamel (maps/thamel.ts); Ason
// (maps/ason.ts) has the same of its own, from before. Used when a map is built, never in the game.
import { band, common, cut, join, merge, type P, type Piece } from './outline';
import { neighbours, within, type Packed } from './packed';
import type { Bed, Stone } from './paving';

export const sub = (p: P, q: P): P => [p[0] - q[0], p[1] - q[1]], len = (p: P) => Math.hypot(p[0], p[1]), unit = (p: P): P => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; }, add = (p: P, d: P, t: number): P => [p[0] + d[0] * t, p[1] + d[1] * t], lerp = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], dir = (a: number): P => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
export const on = (l: Piece[], p: P) => l.some(k => within(k.out, p) && !k.holes.some(h => within(h, p))), r64 = (v: number) => Math.round(v * 64) / 64, middle = (q: P[]): P => q.reduce((a, p): P => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]);
export const rnd = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
/** A place so far along a line, 0 to 1. */
export const along = (l: P[], t: number): P => { let all = 0; for (let i = 1; i < l.length; i++) all += len(sub(l[i], l[i - 1])); let s = all * t; for (let i = 1; i < l.length; i++) { const d = len(sub(l[i], l[i - 1])); if (s <= d) return lerp(l[i - 1], l[i], s / (d || 1)); s -= d; } return l[l.length - 1]; };
export const far = (p: P, l: P[]) => Math.min(...l.slice(1).map((b, i) => { const a = l[i], d = sub(b, a), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))); return len(sub(p, add(a, d, t))); }));

/** How high the walls of each house are, in blocks, and which of `colours` it has: no two that touch agree in either. `floors`: how many stand over its shop. */
export function heights(list: { q: P[] }[], floors: (i: number) => number, colours: number, like: (i: number) => number): { high: number; colour: number }[] {
  const near = (a: P[], b: P[]) => a.some((p, i) => { const c = lerp(p, a[(i + 1) % a.length], 0.5); return [lerp(p, c, 0.5), c, lerp(c, a[(i + 1) % a.length], 0.5)].some(m => far(m, [...b, b[0]]) < 0.2); });
  const about = neighbours(list.map(h => h.q), 0.5), out: { high: number; colour: number }[] = []; list.forEach((h, i) => { const by = about[i].filter(j => j < i && (near(h.q, list[j].q) || near(list[j].q, h.q))).map(j => out[j]), gap = (v: number) => Math.min(1, ...by.map(b => Math.abs(b.high - v))), base = (1.62 + 0.4 + floors(i) * 1.4 + 0.12) / 1.6, may = [0.12, 0.36, 0, 0.24, 0.48].map(o => r64(base + o)), first = like(i); let colour = first; for (let k = 0; k < colours && by.some(b => b.colour === colour); k++) colour = (first + k * 3 + 1) % colours; out.push({ high: may.sort((a, b) => Math.min(0.24, gap(b)) - Math.min(0.24, gap(a)))[0], colour }); }); return out;
}
const way = (p: P, q: P) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
/** The floor: long dark stones along the walls of a street, flagstones in courses that turn as it turns, and small bricks wherever `brick` says. */
export function floor(o: { houses: Packed[]; streets: Piece[]; solid: Piece[]; lines: { p: P[]; w: number }[]; brick: { area: Piece[]; lie: number }[]; /** How deep a course of flagstones is, and how long a stone. */ stone?: [number, number] }): Bed[] {
  const [deep, long] = o.stone ?? [0.52, 0.95];
  const free = cut(o.streets, merge(o.solid, join(o.houses.map(h => h.q)))), on1 = (l: Piece[]) => common(l, free);
  return [
    ...o.brick.map((g): Bed => ({ area: cut(g.area, merge(o.solid, join(o.houses.map(h => h.q)))), lie: g.lie, deep: 0.115, long: 0.23, of: 2 })),
    ...o.houses.flatMap(h => h.walls.filter(w => w.on === 'street').map((w): Bed => { const u = unit(sub(w.b, w.a)), n: P = [u[1], -u[0]]; return { area: on1([{ out: [add(w.a, n, -0.1), add(w.b, n, -0.1), add(w.b, n, 0.4), add(w.a, n, 0.4)], holes: [] }]), lie: way(w.a, w.b), deep: 0.5, long: 1.15, of: 1 }; })),
    ...o.lines.flatMap(l => l.p.slice(1).map((p, i): Bed => ({ area: on1(band([add(l.p[i], unit(sub(l.p[i], p)), 0.3), add(p, unit(sub(p, l.p[i])), 0.3)], l.w / 2 + 0.6)), lie: way(l.p[i], p) + 90, deep, long, of: 0 }))),
    { area: free, lie: 8, deep, long, of: 0 },
  ].filter(b => b.area.length);
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Numbers cut short, all the way down: what goes into a map file. */
export const short = (v: unknown): unknown => (Array.isArray(v) ? v.map(short) : typeof v === 'number' ? r3(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v);
export interface Parcel { walls: object[]; tops: object[]; stones: number[][]; bricks: object[] }
/** What is to be drawn, sorted into squares of 12 blocks, so that the game draws only those in sight. */
export function parcels(stones: Stone[], beds: Bed[], half: [number, number]) {
  const by = new Map<string, Parcel>(), into = (k: string) => by.get(k) ?? (by.set(k, { walls: [], tops: [], stones: [], bricks: [] }), by.get(k)!), at = (q: P[]) => { const c = middle(q); return into(`${Math.floor(c[0] / 12)},${Math.floor(c[1] / 12)}`); };
  // (a stone: what it is of and its own number in one, then its corners in hundredths of a block)
  for (const s of stones) at(s.q).stones.push([s.of * 100 + Math.floor(s.n * 99), ...s.q.flat().map(v => Math.round(v * 100))]);
  const I = Math.ceil(half[0] / 12), J = Math.ceil(half[1] / 12); for (const b of beds) if (b.of === 2) for (let i = -I; i < I; i++) for (let j = -J; j < J; j++) for (const p of common(b.area, [{ out: [[i * 12, j * 12], [i * 12 + 12, j * 12], [i * 12 + 12, j * 12 + 12], [i * 12, j * 12 + 12]], holes: [] }])) into(`${i},${j}`).bricks.push(short({ out: p.out, holes: p.holes, lie: b.lie, deep: b.deep, long: b.long }) as object);
  return { by, at };
}
