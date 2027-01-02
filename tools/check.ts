// The check: what would go wrong for somebody walking here. Under fifteen seconds for a quarter.
//   npx tsx tools/check.ts thamel                    the whole map
//   npx tsx tools/check.ts amaravati 300,200,420,280   a part of it      PGM=file also draws it: grey what is solid, white where one can walk, black where one is shut in
// It says whether every house is solid; whether there is anywhere to fall in with no way out; whether any house stands in another, or a tree in a house; whether every house can be walked up to; and whether part 8 of docs/FINISH_KATHMANDU.md
// holds for what is on one screen. Build the map first. It reads only what the game reads.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { decodeMap } from '../src/map/format';
import { common, fill, type P } from '../src/map/outline';
import { neighbours } from '../src/map/packed';
import { Mat, solidTop, inSolid } from '../src/sim/world';
import type { TileData } from '../src/map/tiles';

const [id, part] = process.argv.slice(2), dir = new URL('../public/maps/', import.meta.url).pathname, t0 = Date.now(), map = decodeMap(readFileSync(`${dir}${id}.map`)), w = map.world, G = w.ground;
const [X0, Y0, X1, Y1] = part ? part.split(',').map(Number) : [0, 0, w.w, w.h], here = (x: number, y: number) => x >= X0 && x < X1 && y >= Y0 && y < Y1;
let bad = 0; const say = (ok: boolean, what: string, which: string[] = []) => { if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${which.length ? `: ${which.slice(0, +(process.env.ALL ?? 12)).join('  ')}${which.length > +(process.env.ALL ?? 12) ? `  ... and ${which.length - +(process.env.ALL ?? 12)} more` : ''}` : ''}`); }, at = (p: P) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

// ---- the houses, as they are drawn
interface House { q: P[]; kind: string; doors: P[]; high: number }
const houses: House[] = [], files = new Map<string, TileData[]>(); for (const t of map.tiles ?? []) { if (!files.has(t.f)) { const p = `${dir}${id}/${t.f}.json`; files.set(t.f, existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : []); } }
type Any = { houses?: { q: P[]; on: string; h: number }[]; tops?: { q: P[]; eave: number }[]; walls?: { walls: { a: P; b: P; on: string }[]; shed?: P[]; high: number }[] };
const out = (a: P, b: P, d: number): P => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / L) * d, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / L) * d]; };
for (const l of files.values()) for (const d of l) { const p = d.p as Any, put = (q: P): P => [q[0] + d.x, q[1] + d.y];
  for (const h of p.houses ?? []) { const q = h.q.map(put); houses.push({ q, kind: d.kind, high: h.h, doors: q.flatMap((a, i) => ('sqg'.includes(h.on[i]) ? [out(a, q[(i + 1) % q.length], 0.45)] : [])) }); }
  // (told as walls and roofs, one of each to a house, in the same order)
  (p.tops ?? []).forEach((t, i) => houses.push({ q: t.q.map(put), kind: d.kind, high: t.eave, doors: (p.walls?.[i]?.walls ?? []).filter(v => v.on !== 'back').map(v => out(put(v.a), put(v.b), 0.45)) })); }
const mid = (q: P[]): P => q.reduce<P>((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]), mine = houses.filter(h => here(...mid(h.q)));

// ---- where a body fits at street level, every eighth of a block
const Q = 8, W = Math.round((X1 - X0) * Q), H = Math.round((Y1 - Y0) * Q), full = new Uint8Array(W * H), free = new Uint8Array(W * H), KNEE = G + 0.6;
for (const s of w.solids) { if (s.z0 > KNEE || s.zmax! < KNEE || s.x1! < X0 || s.x0! > X1 || s.y1! < Y0 || s.y0! > Y1) continue; const flat = s.top === 0, ring = s.px.map((x, i): P => [(x - X0) * Q, (s.py[i] - Y0) * Q]); fill([ring], 1, W, H, (y, a, b) => { for (let x = a; x < b; x++) if (flat || solidTop(s, (x + 0.5) / Q + X0, (y + 0.5) / Q + Y0) > KNEE) full[y * W + x] = 1; }); }
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = Math.floor(x / Q + X0), cy = Math.floor(y / Q + Y0), i = w.idx(cx, cy, G); if (w.shape[i] || (w.mat[i - w.w * w.h] === Mat.Water && !w.sN?.[cy * w.w + cx])) full[y * W + x] = 1; }
const R = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]];
for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const c = y * W + x; if (!full[c] && R.every(([a, b]) => !full[c + b * W + a])) free[c] = 1; }
const parts: { n: number; at: P; id: number }[] = []; { const st: number[] = []; let k = 1; for (let s = 0; s < free.length; s++) { if (free[s] !== 1) continue; k = k === 255 ? 2 : k + 1; if (k < 2) k = 2; const here2 = parts.length ? 3 : 2; void here2; let n = 0; const m = parts.length + 2; st.push(s); free[s] = 2; const own: number[] = []; while (st.length) { const c = st.pop()!; n++; if (n < 400) own.push(c); for (const e of [c - 1, c + 1, c - W, c + W]) if (free[e] === 1) { free[e] = 2; st.push(e); } } parts.push({ n, at: [(s % W) / Q + X0, Math.floor(s / W) / Q + Y0], id: m }); } }
parts.sort((a, b) => b.n - a.n);
// (the big open ground is marked, so that it can be asked whether a door is on it)
if (parts.length) { const s = Math.round((parts[0].at[1] - Y0) * Q) * W + Math.round((parts[0].at[0] - X0) * Q), st = [s]; free[s] = 3; while (st.length) { const c = st.pop()!; for (const e of [c - 1, c + 1, c - W, c + W]) if (free[e] === 2) { free[e] = 3; st.push(e); } } }
const open = (p: P) => { const x = Math.round((p[0] - X0) * Q), y = Math.round((p[1] - Y0) * Q); for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (x + a >= 0 && y + b >= 0 && x + a < W && y + b < H && free[(y + b) * W + x + a] === 3) return true; return false; };

say(mine.every(h => solid(h)), `${mine.length} houses, all solid`, mine.filter(h => !solid(h)).map(h => at(mid(h.q))));
function solid(h: House) { const m = mid(h.q); return [m, ...h.q.map((p): P => [p[0] + (m[0] - p[0]) * 0.25, p[1] + (m[1] - p[1]) * 0.25])].filter(p => inside(h.q, p)).every(p => w.solidAt(p[0], p[1], G + 0.5)); }
function inside(q: P[], [x, y]: P) { let hit = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) hit = !hit; return hit; }
if (process.env.PGM) { const b = Buffer.alloc(W * H); for (let i = 0; i < b.length; i++) b[i] = full[i] ? 90 : free[i] === 3 ? 255 : free[i] === 2 ? 0 : 200; writeFileSync(process.env.PGM, Buffer.concat([Buffer.from(`P5 ${W} ${H} 255\n`), b])); }
const pits = parts.slice(1).filter(p => p.n > 3 && !(part && (p.at[0] < X0 + 1 || p.at[1] < Y0 + 1 || p.at[0] > X1 - 2 || p.at[1] > Y1 - 2))); say(!pits.length, `${Math.round((parts[0]?.n ?? 0) / Q / Q)} blocks of open ground in one piece, and nowhere to be shut in`, pits.map(p => `${at(p.at)} (${(p.n / 64).toFixed(2)})`));
if (process.env.SHOW) for (const h of mine.filter(h => !solid(h)).slice(0, 12)) console.log(h.kind, h.high.toFixed(2), JSON.stringify(h.q.map(p => p.map(v => +v.toFixed(2)))));
const shut = mine.filter(h => h.doors.length && !h.doors.some(open)), blind = mine.filter(h => !h.doors.length); say(!shut.length, 'every house with a door can be walked up to', shut.map(h => at(mid(h.q)))); say(blind.length <= mine.length * 0.12, `${blind.length} of them have no side of their own on a street, gully or square`);
{ const by = neighbours(mine.map(h => h.q), 0), hit: string[] = []; mine.forEach((h, i) => { for (const j of by[i]) if (j > i) { const a = common([{ out: h.q, holes: [] }], [{ out: mine[j].q, holes: [] }]).reduce((n, p) => n + Math.abs(p.out.reduce((s, v, k) => s + v[0] * p.out[(k + 1) % p.out.length][1] - p.out[(k + 1) % p.out.length][0] * v[1], 0) / 2), 0); if (a > 0.12) hit.push(`${at(mid(h.q))} (${a.toFixed(2)})`); } }); say(!hit.length, 'no house stands in another', hit); }
{ const trees = w.solids.filter(s => s.mat === Mat.Tree && s.z0 < G + 0.5 && here(s.px[0], s.py[0])), hit = trees.filter(t => { const p = mid(t.px.map((x, i): P => [x, t.py[i]])), c = Math.floor(p[1]) * w.w + Math.floor(p[0]); for (let q = 0; q < w.sN![c]; q++) { const o = w.solids[w.sList![w.sAt![c] + q]]; if (o !== t && o.mat !== Mat.Tree && o.zmax! > G + 0.7 && inSolid(o, ...p)) return true; } return false; }); say(!hit.length, `${trees.length} trees, none in a house`, hit.map(t => at([t.px[0], t.py[0]]))); }
{ const lost = map.spawns.filter(s => here(s.x, s.y) && !map.nav.reach[map.nav.nodeAt(s.x, s.y, s.z)]); say(!lost.length, `${map.spawns.filter(s => here(s.x, s.y)).length} starting places, all on the streets`, lost.map(s => at([s.x, s.y]))); }
{ const g = map.lanes, o = { x: 0, y: 0, z: 0, hx: 0, hy: 0 }, hit = new Set<string>(), full2 = (x: number, y: number) => w.solidAt(x, y, G + 0.45); let n = 0; for (const s of g.segs) for (let d = 0; d < s.len; d += 0.5) { g.pointAt(s, d, o); if (!here(o.x, o.y)) continue; n++; if ([-0.42, 0, 0.42].some(e => full2(o.x - o.hy * e, o.y + o.hx * e))) hit.add(at([o.x, o.y])); } for (const c of g.conns) for (const p of c.pts) if (here(p.x, p.y) && full2(p.x, p.y)) hit.add(at([p.x, p.y])); say(!hit.size, `${Math.round(n / 2)} blocks of traffic lane, nothing standing in them`, [...hit]); }
// ---- one screen: some 26 blocks across and 22 deep
{ const S = 26, D = 22, seen: { n: number; t: number; at: P }[] = []; for (let y = Y0; y < Y1; y += 8) for (let x = X0; x < X1; x += 8) { const t = (map.tiles ?? []).filter(q => q.box[0] < x + S && q.box[2] > x && q.box[1] < y + D && q.box[3] > y).reduce((a, q) => a + q.tris, 0), n = mine.filter(h => { const m = mid(h.q); return m[0] > x && m[0] < x + S && m[1] > y && m[1] < y + D; }).length; seen.push({ n, t, at: [x + S / 2, y + D / 2] }); } const T = seen.sort((a, b) => b.t - a.t)[0], N = [...seen].sort((a, b) => b.n - a.n)[0]; if (T) say(T.t <= 450000, `at most ${Math.round(T.t / 1000)}k triangles of houses and ground on one screen, at ${at(T.at)}; at most ${N.n} houses, at ${at(N.at)}`); }
console.log(`${bad ? `${bad} wrong` : 'all well'}, in ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
