// The landmarks of the city, taken from the accurate drawings (src/render/areas): of each place only the pieces that make it itself, stood where the city has it, larger if it is one people love, light enough to be drawn (the smallest parts are
// left out first), and solid: what it covers at knee, chest and roof height, its steps as steps, all read off the drawing itself. What has been worked out is kept (node_modules/.cache/marks) until the drawing changes. Used when a map is built, never in the game.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Build } from '../render/art/shapes';
import { settle } from '../render/art/settle';
import { sheet } from '../render/drawtile';
import { packSheets } from '../render/sheetfile';
import type { Piece } from '../render/areas/pick';
import { grow, join as unite, lighter, merge, type P } from './outline';
import type { PlanShape } from './plan';
import { within } from './packed';
import type { GameMap } from '../sim/gamemap';
import { madeFrom, ROOT, sha } from './made';

export interface Mark {
  id: string; /** The area it is drawn in, and the names of the pieces to take: whole, or as they begin with a star after. */ area: string; take: string[]; /** Pieces not wanted among those. */ but?: string[];
  /** What spot of the area (in its own blocks) stands where the city has it; the city's spot, in blocks from Ason's middle; how far it is turned, in degrees; how much larger it is made. */
  from: P; at: P; turn?: number; grow?: number; /** How much taller still, where it was made much smaller to fit: a house keeps the height of a house. */ tall?: number; /** How much is taken off its height, in blocks: for what stood on a hill. */ down?: number; /** Ways into its courts: lines from and to, counted from `at`, kept free of what is drawn there (an open door, where the drawing has a shut one), and how wide. */ through?: [P, P, number?][];
  /** How high the ground is that it stands on, in blocks: on a hill. */ up?: number;
  /** The most triangles it may have. */ tris?: number;
  /** For a place that is put in whole (whole.ts): which of the drawn things, by their number; or lanes or walls of the area, cut to the patch. They lie a hair over the city's own floor. */ pick?: number[]; lanes?: [number, string, number[][], string][]; walls?: number[][][]; whole?: boolean; /** The uneven ground it stands on comes with it: what lies under nought is pressed to this much of its depth, so that the river lies where the city's water does. `land`: the ground itself. */ warp?: number; land?: boolean; /** What lies flat is drawn only inside these outlines, counted from `at`. */ inside?: P[][]; /** It stood on uneven ground and here stands on a level: each piece of it is let down to that by itself. */ flat?: boolean;
  /** Nobody is sent over its steps: a statue, which one would only stand on and not come down from. */ shun?: boolean; /** Nothing of it is in the way (a flag, paving). */ loose?: boolean; /** It has courts one can walk into: what its walls close in is left open. */ open?: boolean; /** How wide somebody is taken to be, in fifths of a block: more than 3 where a drawn doorway leads only into a house. */ body?: number;
}
interface Kept { solids: { q: P[]; z0: number; z1: number; off: boolean }[]; box: [number, number, number, number]; high: number; tris: number; /** What it covers, with room to walk round it: about its own spot. */ feet: P[][] }
const CACHE = join(ROOT, 'node_modules/.cache/marks/'), U = 1.6, CELL = 0.2;

/** Every mark, worked out or as it was kept. */
export async function marks(list: Mark[]): Promise<{ m: Mark; k: Kept; bin: Uint8Array }[]> {
  mkdirSync(CACHE, { recursive: true }); const bad: string[] = [], out: { m: Mark; k: Kept; bin: Uint8Array }[] = [], own = madeFrom(['src/map/marks.ts']);
  for (const m of list) try {
    const { at: _, id: __, up: ___, ...what } = m, key = sha(JSON.stringify(what) + own + madeFrom([`src/render/areas/${m.area}/index.ts`])).slice(0, 20), f = `${CACHE}${key}`;
    if (!existsSync(`${f}.json`)) { const t0 = Date.now(), { k, bin } = await work(m); writeFileSync(`${f}.bin`, bin); writeFileSync(`${f}.json`, JSON.stringify(k)); console.log(`  ${m.id}: ${k.tris} triangles, ${k.solids.length} solids, ${Math.round(bin.length / 1000)} kB, ${Date.now() - t0} ms`); }
    out.push({ m, k: JSON.parse(readFileSync(`${f}.json`, 'utf8')) as Kept, bin: readFileSync(`${f}.bin`) });
  } catch (e) { bad.push(`${m.id}: ${(e as Error).message}`); }
  if (bad.length) throw new Error(`landmarks:\n  ${bad.join('\n  ')}`);
  return out;
}
/** The parts of a mark, in blocks about its spot. */
export async function shapesOf(m: Mark): Promise<{ pos: number[]; col: number[]; size: number }[]> {
  const { storeOf } = await import('../render/areas/pick'), { default: area } = await import(`../render/areas/${m.area}/index.ts`), all = storeOf(m.area, area), is = (n: string, l: string[]) => l.some(t => (t.endsWith('*') ? n.startsWith(t.slice(0, -1)) : n === t));
  const mine = m.land || m.lanes || m.walls ? storeOf(m.area, area, { streets: m.lanes ?? [], walls: m.walls ?? [], ground: m.land }) : m.pick ? m.pick.map(i => all[i]) : all.filter(p => is(p.name, m.take) && !is(p.name, m.but ?? [])), lost = m.take.filter(t => !all.some(p => is(p.name, [t]))); if (lost.length) throw new Error(`${m.id}: nothing in ${m.area} is called ${lost.join(', ')}`);
  // ---- in blocks, about the city's spot; its foot on the ground (how high the area's own ground is there, unless told)
  const down = m.down ?? ((area.height ? Math.max(area.level === undefined ? -9 : 0, area.height(m.from[0] / 0.277, m.from[1] / 0.277)) : 0) / U) * (m.grow ?? 1);
  const a = ((m.turn ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), g = (m.grow ?? 1) / U, list: { pos: number[]; col: number[]; size: number }[] = [];
  const all1 = new Build(); for (const p of mine as Piece[]) { const under = m.flat && area.height ? (() => { const o = p.b.raw.pos; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < o.length; i += 3) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 2]); y1 = Math.max(y1, o[i + 2]); } return p.at ? area.height(p.at[0], p.at[1]) : Math.max(...[0.1, 0.5, 0.9].flatMap(u => [0.1, 0.5, 0.9].map(v => area.height!((x0 + (x1 - x0) * u) / U / 0.277, (y0 + (y1 - y0) * v) / U / 0.277)))); })() : 0, r = p.b.raw, b = new Build(); b.absorb(p.b, 1, 0, 0, 0); const q = b.raw.pos; for (let i = 0; i < q.length; i += 3) { const x = q[i] * g - m.from[0] * (m.grow ?? 1), y = q[i + 2] * g - m.from[1] * (m.grow ?? 1); q[i] = x * c - y * s; q[i + 1] = (r.pos[i + 1] - under) * g * (m.tall ?? 1) - down + (m.whole ? 0.022 : 0); q[i + 2] = x * s + y * c; } if (m.warp) { let b0 = 1e9; for (let i = 1; i < q.length; i += 3) b0 = Math.min(b0, q[i]); const K = m.warp, stiff = /shrine|pavilion|rest house|bhasmeshwar$|royal platforms|stone shrines/i.test(p.name) && b0 < -0.2; for (let i = 1; i < q.length; i += 3) q[i] = (stiff ? b0 * K + q[i] - b0 : q[i] < 0 ? q[i] * K : q[i]) + 0.018; } if (!m.land) settle(b.raw.pos, b.raw.col, b.raw.pieces); all1.absorb(b, 1, 0, 0, 0); }
  const raw = all1.raw; for (let i = 0; i < raw.pieces.length; i += 2) { const s0 = raw.pieces[i] * 3, n = raw.pieces[i + 1] * 3, pos = raw.pos.slice(s0, s0 + n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < n; k++) { lo[k % 3] = Math.min(lo[k % 3], pos[k]); hi[k % 3] = Math.max(hi[k % 3], pos[k]); } const d = hi.map((v, k) => v - lo[k]).sort((x, y) => y - x); list.push({ pos, col: raw.col.slice(s0, s0 + n), size: d[0] * 0.25 + d[1] + (d[0] * d[1]) * 0.5 }); }
  if (m.inside) { const keep = list.filter(l => { let x = 0, y = 0; for (let i = 0; i < l.pos.length; i += 3) { x += l.pos[i]; y += l.pos[i + 2]; } const p: P = [(x * 3) / l.pos.length, (y * 3) / l.pos.length]; return m.inside!.some(q => within(q, p)); }); list.length = 0; list.push(...keep); }
  return list;
}
async function work(m: Mark): Promise<{ k: Kept; bin: Uint8Array }> {
  const list = await shapesOf(m), a = ((m.turn ?? 0) * Math.PI) / 180; if (!list.length) return { bin: packSheets([null, null]), k: { feet: [], solids: [], box: [0, 0, 0.1, 0.1], high: 0, tris: 0 } };
  // ---- the smallest parts left out until it is light enough; and for afar, far more of them
  const fit = (most: number) => { let n = list.reduce((t, l) => t + l.pos.length / 9, 0); if (n <= most) return list; const sizes = list.map(l => l.size).sort((x, y) => x - y), by = list.slice().sort((x, y) => x.size - y.size); let i = 0; while (i < by.length && n > most) n -= by[i++].pos.length / 9; const cut = sizes[Math.min(i, sizes.length - 1)]; return list.filter(l => l.size >= cut); };
  const build = (l: typeof list) => { const b = new Build(), r = b.raw; for (const p of l) { r.pieces.push(r.pos.length / 3, p.pos.length / 3); for (const v of p.pos) r.pos.push(v); for (const v of p.col) r.col.push(v); } return b; };
  const full = build(fit(m.tris ?? 12000)), far = build(fit(Math.min(1400, (m.tris ?? 12000) / 5))), body = sheet(full)!, light = sheet(far);
  const hard = m.loose || (m.whole && !list.some(l => l.pos.some((v, i) => i % 3 === 1 && v < 2.4))) ? [] : solids(list, a, !!m.open, m.through ?? [], m.body ?? 3), half = (l: P[][]): ReturnType<typeof unite> => (l.length < 40 ? unite(l) : merge(half(l.slice(0, l.length >> 1)), half(l.slice(l.length >> 1)))), feet = hard.length ? grow(grow(half(hard.map(s => s.q)), 1.5), -0.45).map(p => lighter([p], 0.05)[0].out) : [];
  return { bin: packSheets([body, light]), k: { feet, solids: hard, box: [body.low[0], body.low[2], body.high[0], body.high[2]].map(v => Math.round(v * 100) / 100) as Kept['box'], high: body.high[1], tris: body.idx.length / 3 } };
}
/** What is in the way: on squares a fifth of a block across, set the way the thing itself is set, how high it stands there from the ground up. What only hangs over a spot, such as the edge of a roof, is not counted. Squares alike are then put together. */
function solids(list: { pos: number[] }[], turn: number, open: boolean, through: [P, P, number?][], body: number, base?: (x: number, y: number) => number): Kept['solids'] {
  const c = Math.cos(turn), s = Math.sin(turn); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const T = list.map(l => { const q = new Float64Array(l.pos.length); for (let i = 0; i < q.length; i += 3) { const x = l.pos[i] * c + l.pos[i + 2] * s, y = -l.pos[i] * s + l.pos[i + 2] * c; q[i] = x; q[i + 1] = l.pos[i + 1]; q[i + 2] = y; if (l.pos[i + 1] < 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return q; });
  if (x1 < x0) throw new Error(`nothing of it stands on the ground: its lowest is ${Math.min(...list.map(l => Math.min(...l.pos.filter((_, i) => i % 3 === 1)))).toFixed(1)} up`);
  x0 -= CELL * 2; y0 -= CELL * 2; const W = Math.ceil((x1 - x0) / CELL) + 2, H = Math.ceil((y1 - y0) / CELL) + 2, spans: number[][] = Array.from({ length: W * H }, () => []), wall = new Float32Array(W * H);
  const put = (x: number, y: number, lo: number, hi: number) => { if (x >= 0 && y >= 0 && x < W && y < H) spans[y * W + x].push(lo, hi); };
  for (const q of T) {
    let lo = 1e9, hi = -1e9; for (let i = 1; i < q.length; i += 3) { lo = Math.min(lo, q[i]); hi = Math.max(hi, q[i]); } const thick = q.length > 54, seen = new Set<number>(); // (a box or a drum is solid from its foot to its top; a single face is as thick as nothing)
    for (let i = 0; i < q.length; i += 9) {
      const ax = q[i], az = q[i + 1], ay = q[i + 2], bx = q[i + 3], bz = q[i + 4], by = q[i + 5], dx = q[i + 6], dz = q[i + 7], dy = q[i + 8], A = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(A) < 1e-4) { // (upright: a line of squares, barred from its foot to its top)
        const l = Math.min(az, bz, dz), h = Math.max(az, bz, dz); if (h - l < 0.3 || thick) continue; for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, dx, dy], [dx, dy, ax, ay]]) { const n = Math.ceil(Math.hypot(qx - px, qy - py) / (CELL * 0.5)); for (let k = 0; k <= n; k++) { const X = Math.floor((px + ((qx - px) * k) / (n || 1) - x0) / CELL), Y = Math.floor((py + ((qy - py) * k) / (n || 1) - y0) / CELL); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; if (l < 0.5 && h > 0.5) wall[Y * W + X] = Math.max(wall[Y * W + X], h); } } continue;
      }
      const X0 = Math.max(0, Math.floor((Math.min(ax, bx, dx) - x0) / CELL)), X1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, dx) - x0) / CELL)), Y0 = Math.max(0, Math.floor((Math.min(ay, by, dy) - y0) / CELL)), Y1 = Math.min(H - 1, Math.floor((Math.max(ay, by, dy) - y0) / CELL));
      const l0 = Math.min(az, bz, dz), h0 = Math.max(az, bz, dz), gx = ((bz - az) * (dy - ay) - (by - ay) * (dz - az)) / A, gy = ((bx - ax) * (dz - az) - (bz - az) * (dx - ax)) / A, steep = Math.hypot(gx, gy); // (a slope fills its square from where it comes in to where it goes out)
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) { const px = x0 + (X + 0.5) * CELL, py = y0 + (Y + 0.5) * CELL, u = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / A, v = ((px - ax) * (dy - ay) - (py - ay) * (dx - ax)) / A, e = -0.02; if (u < e || v < e || u + v > 1 - e) continue; if (thick) { const k = Y * W + X; if (!seen.has(k)) { seen.add(k); put(X, Y, lo, hi); } } else { const z = az + v * (bz - az) + u * (dz - az), t = steep * CELL * 0.75; put(X, Y, Math.max(z - t, l0), Math.min(z + t, h0)); } }
    }
  }
  const foot = new Float32Array(base ? W * H : 0); if (base) for (let i = 0; i < W * H; i++) foot[i] = base(x0 + ((i % W) + 0.5) * CELL, y0 + (Math.floor(i / W) + 0.5) * CELL);
  const top = new Float32Array(W * H), room = new Float32Array(W * H).fill(99), over = new Float32Array(W * H); spans.forEach((l, i) => { const o: number[][] = []; for (let k = 0; k < l.length; k += 2) o.push([l[k], l[k + 1]]); o.sort((a, b) => a[0] - b[0]); let h = base ? foot[i] : 0; for (const [lo, hi] of o) { over[i] = Math.max(over[i], hi); if (lo <= h + 0.1) h = Math.max(h, hi); } top[i] = Math.max(h, wall[i]); for (const [lo] of o) if (lo > top[i] + 0.1) { room[i] = lo - top[i]; break; } });
  // ---- where nobody can walk to (inside a dome, in a house without a door, up on a shelf) it is solid to whatever is over it; with nothing over it, as high as the lowest of what shuts it in, unless it is a court
  const near = (k: number) => { const x = k % W, y = (k / W) | 0, o: number[] = []; if (x) o.push(k - 1); if (x < W - 1) o.push(k + 1); if (y) o.push(k - W); if (y < H - 1) o.push(k + W); return o; };
  // (somebody is two squares wide and more: where three do not fit, nobody gets through)
  const fits = (k: number, from: number) => { const x = k % W, y = (k / W) | 0; for (let b = 0; b < body; b++) for (let a = 0; a < body; a++) { let ok = true; for (let v = 1 - body; ok && v <= 0; v++) for (let u = 1 - body; u <= 0; u++) { const X = x + a + u, Y = y + b + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (top[q] - from > 0.5 || room[q] < 0.55) { ok = false; break; } } if (ok) return true; } return false; };
  const walked = (st: number[]) => { const been = new Uint8Array(W * H); for (const i of st) been[i] = 1; while (st.length) { const i = st.pop()!; for (const k of near(i)) if (!been[k] && top[k] - top[i] < 0.5 && room[k] > 0.55 && fits(k, top[i])) { been[k] = 1; st.push(k); } } return been; };
  // (the courts of an open one are walked in as well, whether or not there is a way in yet; what lies under a roof and behind a wall is not)
  const first = walked([0, ...(open ? Array.from(top.keys()).filter(i => room[i] === 99 && top[i] < (base ? foot[i] : 0) + 0.3 && fits(i, top[i])) : [])]); for (let i = 0; i < W * H; i++) if (!first[i]) top[i] = Math.max(top[i], over[i]);
  for (const [a, b, wide = 1.3] of through) { const R = (p: P): P => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c], [ax, ay] = R(a), [bx, by] = R(b), L = (bx - ax) ** 2 + (by - ay) ** 2; for (let i = 0; i < W * H; i++) { const x = x0 + ((i % W) + 0.5) * CELL - ax, y = y0 + (Math.floor(i / W) + 0.5) * CELL - ay, t = Math.max(0, Math.min(1, (x * (bx - ax) + y * (by - ay)) / L)); if (Math.hypot(x - (bx - ax) * t, y - (by - ay) * t) < wide / 2) { top[i] = Math.min(top[i], 0.12) < 0.07 ? 0 : top[i] < 0.4 ? top[i] : 0; room[i] = 99; over[i] = 0; } } }
  if (!open) { const been = walked([0]), seen = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { if (been[i] || seen[i] || top[i] > 0.5) continue; const own: number[] = [], q = [i]; let h = 99; seen[i] = 1; while (q.length) { const k = q.pop()!; own.push(k); for (const e of near(k)) { if (top[e] > 0.5) { h = Math.min(h, top[e]); continue; } if (!been[e] && !seen[e]) { seen[e] = 1; q.push(e); } } } if (h < 99) for (const k of own) top[k] = h; } }
  // ---- squares of one height put together: to a hair where one can climb, roughly above that
  const level = (h: number) => base ? Math.round(h * 8) / 8 : (h < 0.07 ? 0 : h < 1.3 ? Math.round(h * 16) / 16 : 1.3 + Math.round((h - 1.3) / 0.7) * 0.7), L = Array.from(top, level), done = new Uint8Array(W * H), out: Kept['solids'] = [], r = (v: number) => Math.round(v * 1000) / 1000;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (done[i] || !L[i]) continue; let w = 1, h = 1; while (x + w < W && L[i + w] === L[i] && !done[i + w]) w++; grow: for (;;) { if (y + h >= H) break; for (let k = 0; k < w; k++) { const j = (y + h) * W + x + k; if (L[j] !== L[i] || done[j]) break grow; } h++; } for (let b = 0; b < h; b++) for (let k = 0; k < w; k++) done[(y + b) * W + x + k] = 1; if (!base && w * h < 2 && L[i] > 0.5 && L[i] < 1.3) continue;
    const at = (u: number, v: number): P => [r(u * c - v * s), r(u * s + v * c)], X = x0 + x * CELL, Y = y0 + y * CELL; out.push({ q: [at(X, Y), at(X + w * CELL, Y), at(X + w * CELL, Y + h * CELL), at(X, Y + h * CELL)], z0: 0, z1: r(L[i]), off: base ? L[i] - foot[i] > 1.2 : L[i] > 1.2 }); }
  return out;
}
/** What is in the way in a whole uneven patch: its ground (`land`, in blocks over the city's), and all that stands on it. */
export async function rough(l: Mark[], land: (x: number, y: number) => number, deep: number) {
  const list: { pos: number[] }[] = []; for (const m of l) { for (const p of await shapesOf(m)) list.push({ pos: p.pos.map((v, i) => (i % 3 === 1 ? v + deep : v)) }); }
  return solids(list, 0, true, [], 3, (x, y) => land(x, y) + deep);
}
/** Their solids as shapes of the plan, and, once the map's ground is there, themselves as tiles. */
export function placed(all: Awaited<ReturnType<typeof marks>>) {
  const shapes: PlanShape[] = []; let n = 0;
  for (const { m, k } of all) for (const s of k.solids) { const q = s.q.map(p => [p[0] + m.at[0], p[1] + m.at[1]]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; shapes.push({ id: `m${++n}`, kind: 'building', in: m.id, x, y, w, h, pts: q.map(p => [(p[0] - x) / w, (p[1] - y) / h]), high: Math.min(14.5, s.z1 + (m.up ?? 0)), ...(m.up ? { from: m.up - 0.5 } : {}), colour: 'stone', skinned: true, top: s.off || (m.shun && s.z1 > 0.1) ? 'off' : 'walk' }); }
  const feet = all.filter(({ m }) => !m.up).flatMap(({ m, k }) => k.feet.map(f => ({ out: f.map(p => [p[0] + m.at[0], p[1] + m.at[1]] as P), holes: [] })));
  return { shapes, feet, boxes: all.map(({ m, k }) => [k.box[0] + m.at[0], k.box[1] + m.at[1], k.box[2] + m.at[0], k.box[3] + m.at[1]] as [number, number, number, number]), draw: (map: GameMap, X: number, Y: number) => { map.blobs ??= new Map(); map.tiles ??= []; for (const { m, k, bin } of all) { const x = m.at[0] + X, y = m.at[1] + Y, f = `m.${m.id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`; map.blobs.set(`${f}.bin`, bin); map.tiles.push({ box: [k.box[0] + x, k.box[1] + y, k.box[2] + x, k.box[3] + y], high: k.high + (m.up ?? 0), tris: k.tris, f, n: 0, data: { kind: 'mark', x, y, z: map.world.ground + (m.up ?? 0), p: { bin: `${f}.bin` } } }); } } };
}
