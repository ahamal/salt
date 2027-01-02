// Stone floors laid as masons lay them: in courses that run across a street and turn with it, every stone of its own length, cut where it meets a wall or another course. Used when a map is built, never in the game.
import { areaOf, common, cut, join, type P, type Piece } from './outline';
import { within } from './packed';

/** Ground to be paved: where, which way its courses lie (degrees), how deep a course is and how long a stone, and what it is of: 0 flagstones, 1 the long dark stones along the walls, 2 brick, which is too small to keep stone by stone: its ground is only set aside here, and whoever draws it lays it. */
export interface Bed { area: Piece[]; lie: number; deep: number; long: number; of: number }
/** One stone: its corners, what it is of, and a number of its own between 0 and 1. */
export interface Stone { q: P[]; of: number; n: number }
const hash = (a: number, b: number, c: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const inside = (l: Piece[], p: P) => l.some(k => within(k.out, p) && !k.holes.some(h => within(h, p)));

/** Lays them in the order given: what one has covered, the next leaves alone. */
export function paved(beds: Bed[]): Stone[] {
  const out: Stone[] = []; let used: Piece[] = []; beds.forEach((b, r) => {
    const joint = 0.025, area = used.length ? cut(b.area, used) : b.area; if (!area.length) return; used = join([...used, ...area].map(p => p.out)); if (b.of === 2) return; const a = (b.lie * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = area.flatMap(p => p.out).map((p): P => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]), x0 = Math.min(...R.map(p => p[0])), x1 = Math.max(...R.map(p => p[0])), y0 = Math.min(...R.map(p => p[1])), y1 = Math.max(...R.map(p => p[1])), W = (x: number, y: number): P => [x * c - y * s, x * s + y * c];
    // (each stone is cut against the ground near it alone: the whole of it, six blocks square at a time, with room to spare round the edge)
    const cells = new Map<string, Piece[]>(), local = (p: P) => { const i = Math.floor(p[0] / 6), e = Math.floor(p[1] / 6), key = `${i},${e}`, m = b.long * 1.5 + 0.2; let g = cells.get(key); if (!g) cells.set(key, (g = common(area, [{ out: [[i * 6 - m, e * 6 - m], [i * 6 + 6 + m, e * 6 - m], [i * 6 + 6 + m, e * 6 + 6 + m], [i * 6 - m, e * 6 + 6 + m]], holes: [] }]))); return g; };
    for (let y = y0, j = 0; y < y1; j++) { const d = b.deep * (0.88 + 0.24 * hash(j, r, 1)); for (let x = x0 - b.long * hash(j, r, 2), i = 0; x < x1; i++) { const l = b.long * (0.7 + 0.6 * hash(i, j, r)), q = [W(x + joint, y + joint), W(x + l - joint, y + joint), W(x + l - joint, y + d - joint), W(x + joint, y + d - joint)], n = hash(i, j, r + 9), many = [...q, W(x + l / 2, y + joint), W(x + l / 2, y + d - joint)], ground = local(q[0]), k = ground.length ? many.filter(p => inside(ground, p)).length : 0; x += l; if (!ground.length) continue; if (k === many.length) { out.push({ q, of: b.of, n }); continue; } for (const p of common(ground, [{ out: q, holes: [] }])) if (Math.abs(areaOf(p.out)) > 0.02 && !p.holes.length) out.push({ q: p.out, of: b.of, n }); } y += d; }
  }); return out;
}
