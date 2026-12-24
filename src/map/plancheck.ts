// What is wrong with a plan, and what might be, by the rules of docs/LEVEL_DESIGN.md: worked out from the shapes alone, quickly enough to do after every change in
// the map editor. It looks at the ground only (not at roofs), on a grid of quarter blocks. The compiler still has the last word on whether a map can be played.
import { corners, inside, parts, floors, cells, called, roadCells, bendLine, wideOf, Floor, isFloor, type Plan, type PlanShape } from './plan';
import { tooTight } from './roads';
import { MOVE } from '../sim/defs';

export interface Fault { /** 'wrong': it does not work. 'look': against a rule, and may be meant. */ how: 'wrong' | 'look'; text: string; x: number; y: number; ids: string[] }
export interface Sums { /** Blocks of ground that anything is laid on, and roads' share of it. */ land: number; road: number; places: number; houses: number }
const Q = 4;
/** Seconds to run so many blocks. */
export const runSecs = (d: number) => d / MOVE.run;

export function checkPlan(plan: Plan): { faults: Fault[]; sums: Sums } {
  const [W, H] = plan.size, S = plan.shapes, F = floors(plan), w = W * Q, h = H * Q, own = new Int32Array(w * h), faults: Fault[] = [];
  const say = (how: Fault['how'], text: string, x: number, y: number, ...of: PlanShape[]) => { const t = text[0].toUpperCase() + text.slice(1), old = faults.find(f => f.text === t); if (old) old.ids.push(...of.map(s => s.id)); else faults.push({ how, text: t, x, y, ids: of.map(s => s.id) }); }, nm = (s: PlanShape) => called(s, S);
  const sums: Sums = { land: 0, road: 0, places: S.filter(s => s.kind === 'place').length, houses: S.filter(s => s.kind === 'building').length };
  // ---- what stands in the way of somebody walking, and whose it is
  const onRoad = new Map<number, [number, number]>();
  S.forEach((s, k) => {
    if (isFloor(s)) return;
    for (const p of parts(s)) {
      if (p.step || p.top || p.z0 >= 1.5) continue;
      const wide = p.z0 < 0.9 && p.z1 > 0.36, c = p.px.map((x, i) => [x * Q, p.py[i] * Q] as [number, number]), xs = c.map(v => v[0]), ys = c.map(v => v[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.ceil(Math.max(...ys))); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(w, Math.ceil(Math.max(...xs))); x++) {
        if (!inside(c, x + 0.5, y + 0.5)) continue;
        if (wide) own[y * w + x] = k + 1;
        if (F.use[((y / Q) | 0) * W + ((x / Q) | 0)] === Floor.Road) onRoad.set(k, [x / Q, y / Q]);
      }
    }
  });
  for (const [k, [x, y]] of onRoad) say('wrong', `${nm(S[k])} stands in the road.`, x, y, S[k]);
  for (let i = 0; i < W * H; i++) { const u = F.use[i]; if (u > Floor.Water) { const built = (u !== Floor.Bare && !(S[F.of[i]]?.kind === 'grass' && S[F.of[i]].w > W / 2)) || own[((i / W) | 0) * Q * w + (i % W) * Q] > 0; if (built) sums.land++; if (u === Floor.Road) sums.road++; } }

  // ---- roads: each end meets another road, all are joined together, none lies along another, and none bends too tightly to drive
  const roads = S.filter(s => s.kind === 'road'), way = new Map(roads.map(r => [r, roadCells(r, W, H)])), joined = new Map<PlanShape, PlanShape[]>(roads.map(r => [r, []]));
  for (const a of roads) for (const b of roads) {
    if (a === b) continue; let n = 0, at = 0; for (const i of way.get(a)!) if (way.get(b)!.has(i)) { n++; at = i; } if (!n) continue; joined.get(a)!.push(b);
    if (n > 60 && a.id < b.id) say('wrong', `${nm(a)} and ${nm(b)} run along each other. Make them one road, or have them cross more squarely.`, at % W, (at / W) | 0, a, b);
  }
  for (const r of roads) {
    const bent = r.pts ? bendLine(r) : null, tight = bent && tooTight(bent, wideOf(r)); if (tight) say('wrong', `${nm(r)} bends too tightly to drive. Ease the bend.`, tight.x, tight.y, r); if (r.loop) continue;
    const mx = r.x + r.w / 2, my = r.y + r.h / 2, tips = bent ? [bent[0], bent[bent.length - 1]] : r.dir ? [{ x: mx, y: r.y + 0.5 }, { x: mx, y: r.y + r.h - 0.5 }] : [{ x: r.x + 0.5, y: my }, { x: r.x + r.w - 0.5, y: my }];
    for (const t of tips) if (!joined.get(r)!.some(o => [[0, 0], [-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]].some(([u, v]) => way.get(o)!.has(Math.floor(t.y + v) * W + Math.floor(t.x + u))))) say('wrong', `${nm(r)} stops at nothing. Carry it on until it crosses another road, so cars have a way out.`, t.x, t.y, r);
  }
  if (!roads.length) say('wrong', 'There is no road yet. The city needs at least a loop of them before it can be played.', W / 2, H / 2);
  else { const seen = new Set([roads[0]]), todo = [roads[0]]; while (todo.length) for (const o of joined.get(todo.pop()!)!) if (!seen.has(o)) { seen.add(o); todo.push(o); } const lone = roads.find(r => !seen.has(r)); if (lone) say('wrong', `${nm(lone)} is not joined to the other roads.`, lone.x + lone.w / 2, lone.y + lone.h / 2, lone); }
  for (const r of roads) { const len = Math.max(r.w, r.h); if (!r.pts && len > 110) say('look', `${nm(r)} runs straight for ${Math.round(len)} blocks. Past about 100 a straight gets dull to drive.`, r.x + r.w / 2, r.y + r.h / 2, r); }

  // ---- where somebody can walk to from the road
  const wet = (x: number, y: number) => { const u = F.use[((y / Q) | 0) * W + ((x / Q) | 0)]; return u === Floor.Water || u === Floor.Sea; }, body = new Uint8Array(w * h);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; if (!own[i] && !own[i + 1] && !own[i + w] && !own[i + w + 1] && !wet(x, y) && !wet(x + 1, y + 1)) body[i] = 1; }
  const stack = new Int32Array(w * h), flood = (i0: number, mark: number) => { let n = 1, c = 0; stack[0] = i0; body[i0] = mark; let sx = 0, sy = 0; while (n) { const i = stack[--n]; c++; sx += i % w; sy += (i / w) | 0; for (const j of [i - 1, i + 1, i - w, i + w]) if (body[j] === 1) { body[j] = mark; stack[n++] = j; } } return { c, x: sx / c / Q, y: sy / c / Q }; };
  for (const r of roads) { const c = [...way.get(r)!][way.get(r)!.size >> 1] ?? 0, i = (((c / W) | 0) * Q + 1) * w + (c % W) * Q + 1; if (body[i] === 1) flood(i, 2); }
  if (roads.length) for (let i = 0; i < w * h; i++) if (body[i] === 1) { const x0 = (i % w) / Q, y0 = ((i / w) | 0) / Q, a = flood(i, 3); if (a.c < 6 * Q * Q) continue; const at = S.filter(s => s.kind === 'place' && a.x > s.x && a.x < s.x + s.w && a.y > s.y && a.y < s.y + s.h)[0]; say('wrong', `${at ? nm(at) : 'This ground'} is shut in: nobody can walk to it.`, at ? a.x : x0 + 0.5, at ? a.y : y0 + 0.5, ...(at ? [at] : [])); }
  const reach = (x: number, y: number) => body[Math.floor(y * Q) * w + Math.floor(x * Q)] === 2;
  const starts = S.filter(s => s.kind === 'start');
  for (const s of starts) if (!reach(s.x, s.y)) say('wrong', 'A starting point is inside something, or shut in.', s.x, s.y, s);
  for (const s of S) if (s.kind === 'car') { const t = ((s.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), n = Math.sin(t), hits = [-0.97, -0.5, 0, 0.5, 0.97].some(u => [-0.44, 0, 0.44].some(v => own[Math.floor((s.y + u * n + v * c) * Q) * w + Math.floor((s.x + u * c - v * n) * Q)])); if (hits || !reach(s.x, s.y)) say('wrong', 'A parked car touches a building, or is shut in.', s.x, s.y, s); }
  if (starts.length < 8) say('look', `There ${starts.length === 1 ? 'is 1 starting point' : `are ${starts.length} starting points`}. A match wants two for each player.`, W / 2, H / 2);

  // ---- gaps too narrow to get through that look as if one could
  const gaps = new Map<string, { n: number; x: number; y: number; wide: number }>();
  const line = (from: number, step: number, n: number) => { let last = 0, run = 0; for (let k = 0, i = from; k < n; k++, i += step) { const o = own[i]; if (!o) { run++; continue; } if (last && last !== o && run && run < Q) { const a = S[last - 1], b = S[o - 1]; if (!(a.in && a.in === b.in) && a.kind !== 'tree' && b.kind !== 'tree') { const key = last < o ? `${last},${o}` : `${o},${last}`, g = gaps.get(key), at = i - step * Math.ceil(run / 2); if (g) g.n++; else gaps.set(key, { n: 1, x: (at % w) / Q, y: ((at / w) | 0) / Q, wide: run / Q }); } } last = o; run = 0; } };
  for (let y = 0; y < h; y++) line(y * w, 1, w); for (let x = 0; x < w; x++) line(x, w, h);
  for (const [key, g] of gaps) if (g.n >= Q * 2 && g.wide >= 0.5) { // (a hair's breadth reads as a wall)
    const [a, b] = key.split(',').map(k => S[Number(k) - 1]); say('look', `The gap between ${nm(a)} and ${nm(b)} is only ${g.wide} of a block. Close it, or make it 2.`, g.x, g.y, a, b); }

  // ---- the places people are meant to meet in
  for (const s of S) {
    if (s.kind !== 'place' || !s.fight) continue;
    const mx = s.x + s.w / 2, my = s.y + s.h / 2, side = Math.min(s.w, s.h);
    if (side < 8) say('look', `${nm(s)} is ${side} blocks across. A place to fight in wants 12 to 30.`, mx, my, s); else if (side > 34) say('look', `${nm(s)} is ${Math.round(side)} blocks across. Past 30, two people at its edges cannot reach each other.`, mx, my, s);
    let road = false; cells(s, W, H, i => { road ||= F.use[i] === Floor.Road; }); if (road) say('look', `A road runs through ${nm(s)}. Cars will spoil it as a place to stand.`, mx, my, s);
    // round its edge: every stretch somebody can walk across is a way in, and a long open side counts for more than one
    const x0 = Math.round(s.x * Q), y0 = Math.round(s.y * Q), x1 = Math.round((s.x + s.w) * Q), y1 = Math.round((s.y + s.h) * Q), ring: boolean[] = [], can = (x: number, y: number) => body[y * w + x] === 2;
    for (let x = x0; x < x1; x++) ring.push(can(x, y0) && can(x, y0 - 3)); for (let y = y0; y < y1; y++) ring.push(can(x1 - 2, y) && can(x1 + 1, y)); for (let x = x1 - 1; x >= x0; x--) ring.push(can(x, y1 - 2) && can(x, y1 + 1)); for (let y = y1 - 1; y >= y0; y--) ring.push(can(x0, y) && can(x0 - 3, y));
    let ways = 0; const start = ring.indexOf(false); if (start < 0) ways = 9; else for (let k = 0, run = 0; k <= ring.length; k++) { if (k < ring.length && ring[(start + k) % ring.length]) run++; else { if (run >= 2) ways += Math.max(1, Math.floor(run / Q / 10)); run = 0; } }
    if (ways < 3) say('look', `${nm(s)} has ${ways === 1 ? 'one way' : ways ? `${ways} ways` : 'no way'} in. A place worth holding wants three.`, mx, my, s);
  }
  return { faults: faults.sort((a, b) => (a.how === b.how ? 0 : a.how === 'wrong' ? -1 : 1)), sums };
}
