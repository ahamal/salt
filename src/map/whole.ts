// A place put into the city WHOLE, as it is drawn on /places.html: a patch is cut out of an accurate area (render/areas) and stood in the city at its own size, with its own houses, lanes, paving, trees and small things. Nothing of it is made
// larger, left out to be lighter, or moved about: only what is near is ever loaded, so there is no need. The city lays and builds nothing on its ground, and its streets run on into the patch's own. Used when a map is built, never in the game.
import { rnd, U } from '../render/basantapur/kit';
import { inPoly, offLine, Site, type Area, type Folk } from '../render/areas/engine';
import type { Scene } from '../render/scenes';
import { storeOf, type Piece as Drawn } from '../render/areas/pick';
import type { RealHouse, RealTile } from '../render/real';
import { highOf } from '../render/real';
import { band, common, grow, join, lighter, merge, pieceArea, type P, type Piece } from './outline';
import type { Mark } from './marks';
import type { PlanShape } from './plan';
import type { Tree } from '../render/green';
import { addTile } from './tiles';
import type { GameMap } from '../sim/gamemap';

const B = 0.277;
export interface Ask {
  id: string; area: string;
  /** What spot of the area, in its own blocks, stands where in the city (blocks from Ason's middle). */
  from: P; at: P;
  /** The patch, in the area's own blocks. */
  q: P[];
  /** Drawn things that are not wanted, by name. */ but?: string[]; /** Houses not wanted: in any of these, in the area's own blocks. */ bare?: P[][];
  /** Its streets for cars are roads of the city's own, laid along the same lines: their names, which are not laid again here. */ roads?: string[];
  /** Its uneven ground comes along: what lies under nought pressed to this much of its depth (marks.ts). */ warp?: number; /** How high it stands (on a hill), in blocks, and how high the area's own ground is there, in drawing units. */ up?: number; level?: number; /** The top it stands on is level, whatever the real ground does. */ flat?: boolean; /** The ground of its patch. */ floor?: 'stone' | 'brick' | 'paving' | 'grass' | 'tar' | 'dirt';
  /** Houses it has besides those of the map data: of an area drawn in files of its own. Outlines in metres. */ more?: { p: number[][]; H: number; c: string; f: number; k: RealHouse['k'] }[]; /** Its heart, in the area's own blocks: open ground that belongs to it altogether. With `near`, only the houses within so many blocks of it come along, and the city closes in behind them. */ heart?: P[][]; near?: number; /** Only its houses, lanes and trees, for what lies between places. */ fabric?: boolean; /** How wide a gap between its houses is still its ground. */ close?: number; /** How wide somebody is taken to be (marks.ts), for the drawn things whose doorways lead only into a house. */ bodies?: Record<string, number>; through?: Mark['through'];
}
export interface Whole { ask: Ask; ground: Piece[]; shapes: PlanShape[]; marks: Mark[]; trees: Tree[]; /** Where its streets end at its edge, which way they lead out, how wide. */ ends: { p: P; u: P; w: number; k: string }[]; draw(map: GameMap, X: number, Y: number): void; /** Its lanes, for people to walk in. */ lanes: Piece[]; /** Its own people, as its drawing has them. */ scene: Scene; houses: P[][]; /** Where its ground lies lower than the city's: dug out, with water at the bottom. */ dug: Piece[] }

/** A board of the city, a quarter of a block fine, on which what is taken is painted: quicker to ask than outlines are. Blocks from Ason's middle. */
export class Board {
  private b: Uint8Array; private W: number; private H: number;
  constructor(private x0: number, private y0: number, x1: number, y1: number, private Q = 4) { this.W = Math.ceil((x1 - x0) * Q); this.H = Math.ceil((y1 - y0) * Q); this.b = new Uint8Array(this.W * this.H); }
  paint(l: Piece[]) { for (const k of l) { const rs = [k.out, ...k.holes].map(r => r.map(p => [(p[0] - this.x0) * this.Q, (p[1] - this.y0) * this.Q])); let a = 1e9, z = -1e9; for (const p of rs[0]) { a = Math.min(a, p[1]); z = Math.max(z, p[1]); } for (let y = Math.max(0, Math.floor(a)); y <= Math.min(this.H - 1, z); y++) { const X: number[] = [], Y = y + 0.5; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > Y !== r[j][1] > Y) X.push(r[i][0] + ((r[j][0] - r[i][0]) * (Y - r[i][1])) / (r[j][1] - r[i][1])); X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) this.b.fill(1, y * this.W + Math.max(0, Math.ceil(X[i] - 0.5)), y * this.W + Math.min(this.W, Math.ceil(X[i + 1] - 0.5))); } } return this; }
  copy() { const c = Object.create(Board.prototype) as Board; Object.assign(c, this); (c as unknown as { b: Uint8Array }).b = this.b.slice(); return c; }
  /** How much of an outline is taken already, as a share of it. */
  share(q: P[]) { const xs = q.map(p => p[0]), ys = q.map(p => p[1]), Q = this.Q; let n = 0, t = 0; for (let y = Math.floor((Math.min(...ys) - this.y0) * Q); y <= (Math.max(...ys) - this.y0) * Q; y++) for (let x = Math.floor((Math.min(...xs) - this.x0) * Q); x <= (Math.max(...xs) - this.x0) * Q; x++) { if (!inPoly(q, (x + 0.5) / Q + this.x0, (y + 0.5) / Q + this.y0)) continue; n++; if (x < 0 || y < 0 || x >= this.W || y >= this.H || this.b[y * this.W + x]) t++; } return n ? t / n : 1; }
}
const FLAT = /street|paved|way round|inside the wall|in brick|court, |ground|greens|under it|kerb/i, HUNG = /flag|wire|banner.*over|garland/i;
/** What of a line lies inside. */
function clip(p: number[][], q: number[][]): number[][][] {
  const out: number[][][] = []; let run: number[][] = []; const end = () => { if (run.length > 1) out.push(run); run = []; };
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], T = [0, 1]; q.forEach((c, j) => { const d = q[(j + 1) % q.length], D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(D) < 1e-9) return; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D, s = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D; if (t > 0 && t < 1 && s >= 0 && s <= 1) T.push(t); }); T.sort((x, y) => x - y);
    for (let k = 0; k + 1 < T.length; k++) { const at = (t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = at((T[k] + T[k + 1]) / 2); if (inPoly(q, m[0], m[1])) { if (!run.length) run.push(at(T[k])); run.push(at(T[k + 1])); } else end(); } }
  end(); return out;
}
const boxOf = (d: Drawn) => { const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], p = d.b.raw.pos; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { o[k] = Math.min(o[k], p[i + k]); o[k + 3] = Math.max(o[k + 3], p[i + k]); } return o.map(v => v / U); };

/** The people an area asks for, as a scene of the city's: those who are in the patch. No cows: they turned up everywhere. */
function folkOf(area: Area, Q: number[][], move: (p: number[]) => P, at: P, flat: boolean, warp = 1): Scene {
  const S: Required<Pick<Scene, 'folk' | 'stalls' | 'walks' | 'flocks' | 'monkeys'>> = { folk: [], stalls: [], walks: [], flocks: [], monkeys: [] }, site = new Site(area), r = (v: number) => Math.round(v * 100) / 100, on = (x: number, y: number): P => { const p = move([x, y]); return [r(p[0] - at[0]), r(p[1] - at[1])]; }, deg = (h: number) => Math.round((-h * 180) / Math.PI), here = (x: number, y: number) => inPoly(Q, x, y), z = (x: number, y: number) => { if (flat) return 0; const v = site.z(x, y) / U; return r(v < 0 ? v * warp : v); }; let seed = 1;
  const WHO = ['man', 'kurta_woman', 'student', 'sari_woman', 'old_man', 'trendy_man', 'newar_woman', 'trekker', 'old_woman', 'porter'], f: Folk = {
    add: (k, x, y, h, up = 0, act = '', hands = '') => { if (here(x, y)) S.folk.push([k, ...on(x, y), deg(h), act, hands, r(z(x, y) + up / U)]); }, stall: (k, x, y, h) => { if (here(x, y)) S.stalls.push([k, ...on(x, y), deg(h)]); },
    walk: (path, who, round, wide = 6) => { const l = clip(round ? [...path, path[0]] : path, Q); if (round && l.length === 1 && l[0].length > path.length) S.walks.push({ way: path.map(q => on(q[0], q[1])), who, round: true, wide: r(wide * B), ...(z(path[0][0], path[0][1]) ? { up: z(path[0][0], path[0][1]) } : {}) }); else for (const q of l) if (q.length > 1 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) > 12) if (Math.max(...q.map(v => z(v[0], v[1]))) - Math.min(...q.map(v => z(v[0], v[1]))) < 0.25) S.walks.push({ ...(z(q[0][0], q[0][1]) ? { up: z(q[0][0], q[0][1]) } : {}), way: q.map(v => on(v[0], v[1])), who: who.slice(0, Math.max(2, Math.ceil((who.length * q.length) / path.length))), wide: r(wide * B) }); },
    gather: (x, y, r0, r1, n, face = false, who = WHO) => { for (let i = 0; i < n; i++) { const a = rnd(seed, 1) * 6.283, d = r0 + (r1 - r0) * Math.sqrt(rnd(seed, 2)), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; f.add(who[seed % who.length], px, py, face ? Math.PI - a : rnd(seed, 3) * 6.283, 0, '', rnd(seed, 4) < 0.16 ? 'phone' : ''); seed++; } },
    sit: (k, x, y, h, up = 0) => f.add(k, x, y, h, up, 'cross', rnd(seed++, 2) < 0.25 ? 'phone' : ''), flock: (n, x, y, d) => { if (here(x, y)) S.flocks.push([Math.min(n, 90), ...on(x, y), r(Math.min(2.4, d * B * 0.4)), r(Math.min(2.4, d * B * 0.4)), z(x, y)]); },
    monkey: (x, y, h, up = 0) => { if (here(x, y)) S.monkeys.push([...on(x, y), deg(h), r(z(x, y) + up / U)]); }, cow: () => {}, vehicle: () => {}, drive: () => {},
  };
  area.folk?.(f, site); return S;
}
/** `roads`: what the city's own ways take up: no house of the patch stands in one. */
export async function whole(ask: Ask, roads: Piece[] | Board = [], join1?: (ends: Whole['ends']) => Piece[]): Promise<Whole> {
  const { default: area } = await import(`../render/areas/${ask.area}/index.ts`) as { default: Area }, D = area.data, [dx, dy] = [ask.at[0] - ask.from[0], ask.at[1] - ask.from[1]], Q = ask.q.map(p => [p[0] / B, p[1] / B]), move = (p: number[]): P => [p[0] * B + dx, p[1] * B + dy], bare = (ask.bare ?? []).map(l => l.map(p => [p[0] / B, p[1] / B])), up = ask.up ?? 0, lv = ask.level ?? 0, heights = !!area.height && !ask.flat, W = (v: number) => (ask.warp && v < 0 ? v * ask.warp : v);
  // ---- its lanes
  const ends: Whole['ends'] = [], bands: Piece[][] = [], L = (D.streets as [number, string, number[][], string][]).flatMap(([w, k, p, n]) => { if ((ask.roads ?? []).includes(n) || /way$|lane$/.test(k)) return []; return clip(p, Q).map(c => { for (const [a, b, o] of [[c[0], c[1], p[0]], [c[c.length - 1], c[c.length - 2], p[p.length - 1]]]) if (Math.hypot(a[0] - o[0], a[1] - o[1]) > 0.5) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; ends.push({ p: move(a), u: [(a[0] - b[0]) / l, (a[1] - b[1]) / l], w: w * B, k }); } bands.push(band(c.map(move), (ask.fabric ? Math.max(1.5, w * B * 1.25) : w * B) / 2)); return [w, k, c, n] as [number, string, number[][], string]; }); }), walls = D.walls.flatMap(w => clip(w, Q));
  const shut = roads instanceof Board ? roads.copy() : roads; if (shut instanceof Board) { for (const b of bands) shut.paint(grow(b, -0.12)); if (join1) shut.paint(join1(ends)); }
  const heart = (ask.heart ?? []).map(l => l.map(p => [p[0] / B, p[1] / B])), toHeart = (q: number[][]) => Math.min(...heart.map(l => (q.some(p => inPoly(l, p[0], p[1])) || l.some(p => inPoly(q, p[0], p[1])) ? 0 : Math.min(...q.map(p => offLine([...l, l[0]], p[0], p[1])), ...l.map(p => offLine([...q, q[0]], p[0], p[1])))))) * B;
  const stands = (q: number[][]) => (!heart.length || ask.near === undefined || toHeart(q) <= ask.near) && !bare.some(l => inPoly(l, q.reduce((n, p) => n + p[0], 0) / q.length, q.reduce((n, p) => n + p[1], 0) / q.length)) && (shut instanceof Board ? shut.share(q.map(move)) < 0.07 : !common(join([q.map(move)]), shut).some(k => pieceArea(k) > 0.25));
  // ---- its houses: those that stand in the patch altogether, each by the number it has in its area, so that it looks as it does there
  const H: RealHouse[] = []; D.houses.forEach((h, i) => {
    if (!h.p.every(p => inPoly(Q, p[0], p[1]))) return; const xs = h.p.map(p => p[0]), ys = h.p.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; if (!stands(h.p)) return;
    const f = Math.max(1, h.h || Math.round((area.storeys ? area.storeys(cx, cy) : 3) + rnd(i, 3) * 2.2 - 0.9)), how = area.modern ?? 0, nw = typeof how === 'function' ? how(cx, cy) : how, r2 = (v: number) => Math.round(v * 100) / 100;
    H.push({ p: h.p.map(p => p.map(r2)), f, i, n: !!h.n, k: h.w ? 'W' : rnd(i, 21) < nw ? 'm' : h.n ? 't' : 'p', ...(heights ? { z: r2(W(Math.min(...h.p.map(p => area.height!(p[0], p[1]))) - lv)) } : {}) });
  });
  (ask.more ?? []).forEach((h, i) => { if (h.p.every(p => inPoly(Q, p[0], p[1])) && stands(h.p)) H.push({ p: h.p.map(p => p.map(v => Math.round(v * 100) / 100)), f: h.f, i, n: true, k: h.k, H: Math.round(h.H * 100) / 100, c: h.c }); });
  // ---- what is drawn there by hand, whole: large things in files of their own, small ones a few together
  const all = ask.fabric ? [] : storeOf(ask.area, area), big: [string, number[]][] = [], small = new Map<string, number[]>(), feet: P[][] = [], hill = (b: number[]) => (area.height ? (area.height((b[0] + b[3]) / 2 / B, (b[2] + b[5]) / 2 / B) - lv) / U : 0);
  all.forEach((d, i) => { if (ask.but?.includes(d.name)) return; const b = boxOf(d), c = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2]; if (!inPoly(Q, c[0] / B, c[1] / B)) return; const wide = ask.bodies?.[d.name], hung = HUNG.test(d.name) ? 'h' : FLAT.test(d.name) || b[4] - b[1] < 0.12 ? 'f' : 's'; if (wide || d.b.tris > 2600 || b[3] - b[0] > 14 || b[5] - b[2] > 14) big.push([`${hung}:${d.name} ${i}`, [i]]); else { const k = `${hung}:${Math.floor(c[0] / 13)},${Math.floor(c[1] / 13)}`; small.set(k, [...(small.get(k) ?? []), i]); } if (hung === 's' && b[3] - b[0] < 14 && (ask.flat || b[1] - hill(b) < 1.5)) feet.push([[b[0], b[2]], [b[3], b[2]], [b[3], b[5]], [b[0], b[5]]].map(p => [p[0] + dx, p[1] + dy] as P)); });
  const marks: Mark[] = [...big, ...small].map(([k, pick]) => ({ id: `${ask.id} ${k}`, area: ask.area, from: ask.from, at: ask.at, take: [], pick, tris: 1e9, whole: true, ...(ask.warp ? { warp: ask.warp } : {}), ...(ask.flat ? { flat: true, down: 0 } : { down: lv / U }), ...(up ? { up } : {}), ...(k[0] === 's' && !ask.warp ? { open: true, ...(pick.length === 1 && ask.bodies?.[all[pick[0]].name] ? { body: ask.bodies[all[pick[0]].name] } : {}), ...(ask.through ? { through: ask.through } : {}) } : { loose: true }) }));
  if (!ask.fabric && (L.length || walls.length)) { for (const key of new Set(L.map(s => `${Math.floor(s[2][0][0] * B / 20)},${Math.floor(s[2][0][1] * B / 20)}`))) marks.push({ id: `${ask.id} lanes ${key}`, area: ask.area, from: ask.from, at: ask.at, take: [], lanes: L.filter(s => `${Math.floor(s[2][0][0] * B / 20)},${Math.floor(s[2][0][1] * B / 20)}` === key), tris: 1e9, whole: true, loose: true, ...(ask.flat ? { flat: true, down: 0 } : { down: lv / U }), ...(up ? { up } : {}) }); if (walls.length) marks.push({ id: `${ask.id} walls`, area: ask.area, from: ask.from, at: ask.at, take: [], walls, tris: 1e9, whole: true, open: true, ...(ask.flat ? { flat: true, down: 0 } : { down: lv / U }), ...(up ? { up } : {}) }); }
  // ---- the ground it takes: what it is made of, and the ground between
  const gap = ask.close ?? 1.3, made = merge(join([...H.map(h => h.p.map(move)), ...feet, ...heart.map(l => l.map(move))]), ...bands), ground = lighter(common(grow(grow(made, gap), 0.12 - gap), join([ask.q.map(p => [p[0] + dx, p[1] + dy] as P)])), 0.04).filter(k => k.out.length > 2).map(k => ({ out: k.out, holes: k.holes.filter(h => Math.abs(h.reduce((n, p, i) => n + p[0] * h[(i + 1) % h.length][1] - h[(i + 1) % h.length][0] * p[1], 0)) / 2 > 6) }));
  for (const m of marks) if (m.loose && !m.id.includes(' h:')) m.inside = ground.map(k => k.out.map(p => [p[0] - ask.at[0], p[1] - ask.at[1]] as P));
  const shapes: PlanShape[] = []; let n = 0; const put = (kind: PlanShape['kind'], q: P[], more: Partial<PlanShape>) => { const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; if (w > 0.02 && h > 0.02) shapes.push({ id: `${ask.id}.${n++}`, kind, in: ask.id, x, y, w, h, pts: q.map(p => [(p[0] - x) / w, (p[1] - y) / h]), ...more }); };
  for (const h of H) put('building', h.p.map(move), { high: Math.round(Math.min(14.5, (highOf(h) + Math.max(0, h.z ?? 0)) / U + up) * 64) / 64, ...(up ? { from: up - 1 } : {}), colour: 'brick', skinned: true, top: 'off' });
  // ---- uneven ground: drawn as it is there, dug out of the city's where it is lower, and solid with all that stands on it
  let dug: Piece[] = [];
  if (ask.warp && area.height) {
    const g = 0.5, land = (x: number, y: number) => W(area.height!((x + ask.from[0]) / B, (y + ask.from[1]) / B) - lv) / U, xs = ask.q.map(p => p[0] - ask.from[0]), ys = ask.q.map(p => p[1] - ask.from[1]), x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), edge1 = ask.q.map(p => [p[0] - ask.from[0], p[1] - ask.from[1]] as P), low: P[][] = [];
    for (let y = y0; y < y1; y += 24) for (let x = x0; x < x1; x += 24) marks.push({ id: `${ask.id} ground ${x},${y}`, area: ask.area, from: ask.from, at: ask.at, take: [], land: true, warp: ask.warp, whole: true, loose: true, down: lv / U, tris: 1e9, inside: common(join([[[x, y], [x + 24, y], [x + 24, y + 24], [x, y + 24]]]), join([edge1])).map(k => k.out) });
    for (let y = y0; y < y1; y += g) { let from: number | null = null; for (let x = x0; x <= x1; x += g) { const wet = x < x1 && inPoly(edge1, x + g / 2, y + g / 2) && land(x + g / 2, y + g / 2) < -0.06; if (wet && from === null) from = x; if (!wet && from !== null) { low.push([[from, y], [x, y], [x, y + g], [from, y + g]].map(p => [p[0] + ask.at[0], p[1] + ask.at[1]] as P)); from = null; } } }
    dug = lighter(join(low), 0.3); const { rough } = await import('./marks'), deep = 3, S = await rough(marks.filter(m => !m.land && !/ h:| f:/.test(m.id)), (x, y) => (inPoly(edge1, x, y) ? land(x, y) : 0), deep); let many = 0;
    for (const o of S) { const q = o.q.map(p => [p[0] + ask.at[0], p[1] + ask.at[1]] as P), m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], h = Math.round((o.z1 - deep) * 64) / 64; if (Math.abs(h) < 0.07 && land(m[0] - ask.at[0], m[1] - ask.at[1]) > -0.06) continue; if (!inPoly(edge1, m[0] - ask.at[0], m[1] - ask.at[1])) continue; many++; put('building', q, { from: -2.5, high: Math.min(14.5, h), colour: 'stone', skinned: true, top: o.off ? 'off' : 'walk' }); } console.log(`  ${ask.id}: uneven ground, ${many} solids`);
  }
  // ---- its trees, as the city draws them
  const trees: Tree[] = D.trees.filter(t => inPoly(Q, t[0], t[1]) && !(ask.fabric && t[2] === 2) && !(heights && area.height!(t[0], t[1]) - lv < -0.05) && !H.some(h => inPoly(h.p, t[0], t[1]))).map((t, i) => ({ x: move(t)[0], y: move(t)[1], kind: t[2] === 2 && i % 4 === 0 ? 'pine' : 'round', size: t[2] === 2 ? 1.3 : 0.85, up: up + (heights ? Math.max(0, (area.height!(t[0], t[1]) - lv) / U) : 0) }) as Tree);
  return { ask, dug, ground, lanes: merge(...bands), houses: H.map(h => h.p.map(move)), scene: ask.fabric ? {} : folkOf(area, Q, move, ask.at, !!ask.flat || !area.height, ask.warp), shapes, marks, trees, ends, draw: (map, X, Y) => {
    const at = new Map<string, RealHouse[]>(); for (const h of H) { const [x, y] = move(h.p[0]), k = `${Math.floor(x / 12)},${Math.floor(y / 12)}`; at.set(k, [...(at.get(k) ?? []), h]); }
    const wide = new Map(H.map(h => [h, [Math.min(...h.p.map(p => p[0])) - 9, Math.min(...h.p.map(p => p[1])) - 9, Math.max(...h.p.map(p => p[0])) + 9, Math.max(...h.p.map(p => p[1])) + 9]])), touch = (a: RealHouse, b: RealHouse) => { const p = wide.get(a)!, q = wide.get(b)!; return p[0] < q[2] - 9 && q[0] + 9 < p[2] && p[1] < q[3] - 9 && q[1] + 9 < p[3]; };
    for (const [k, l] of at) { const [i, j] = k.split(',').map(Number), by = H.filter(o => !l.includes(o) && l.some(h => touch(h, o))).map(o => o.p), p: RealTile = { h: l, by }; addTile(map, { kind: 'real', x: X + dx, y: Y + dy, z: map.world.ground + up, p }, X + i * 12 + 6, Y + j * 12 + 6, 10); }
  } };
}
