// Kathmandu, the fourth map (K4): described in k4.city.ts, its places kept in k4.places.json, with the Basantapur of durbar.ts, and laid out by src/map/town.ts. docs/archive/K4.md says how and why.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, corners, type Colour, type Plan, type PlanShape } from '../src/map/plan';
import { areaOf, common, join, plainer, type P } from '../src/map/outline';
import { layCity, type Places } from '../src/map/town';
import { K4 } from './k4.city';
import places from './k4.places.json';
import { DURBAR, tiled } from './durbar';

/** The most ground one house may cover in the parts that are built anyhow. (Elsewhere the town lays its houses evenly.) */
const MOST: Record<string, number> = { 'Round Maitidevi': 23, 'Swayambhu foot': 23 };
/** A house larger than that is two: cut across the longer way, and again if need be, the second a little lower or higher and of another colour. */
function halved(shapes: PlanShape[]) {
  let n = 0; const next: Partial<Record<Colour, Colour>> = { house: 'brick', brick: 'white', white: 'house', grey: 'house', glass: 'white' };
  const cut = (s: PlanShape, most: number, deep = 0): PlanShape[] => {
    const q = corners(s) as P[]; if (deep > 2 || Math.abs(areaOf(q)) <= most) return [s];
    let a = 0, long = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l > long) { long = l; a = Math.atan2(r[1] - p[1], r[0] - p[0]); } });
    const c = Math.cos(a), k = Math.sin(a), us = q.map(p => p[0] * c + p[1] * k), vs = q.map(p => p[1] * c - p[0] * k), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), along = u1 - u0 >= v1 - v0;
    if (Math.max(u1 - u0, v1 - v0) < 5.2) return [s];
    const at = (u: number, v: number): P => [u * c - v * k, u * k + v * c], half = (lo: boolean) => { const m = along ? (u0 + u1) / 2 : (v0 + v1) / 2, [A, B] = lo ? [-9999, m] : [m, 9999]; return common(join([q]), join([along ? [at(A, -9999), at(B, -9999), at(B, 9999), at(A, 9999)] : [at(-9999, A), at(9999, A), at(9999, B), at(-9999, B)]])); };
    const two = [half(true), half(false)]; if (two.some(h => h.length !== 1 || h[0].holes.length || Math.abs(areaOf(h[0].out)) < 6)) return [s];
    return two.flatMap(([h], i) => {
      const r = plainer(h.out, 0.01).map(([x, y]): P => [Math.round(x * 64) / 64, Math.round(y * 64) / 64]), xs = r.map(p => p[0]), ys = r.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, d = Math.max(...ys) - y;
      return cut({ ...s, id: i ? `${s.id}h${++n}` : s.id, x, y, w, h: d, pts: r.map(p => [Math.round(((p[0] - x) / w) * 1e6) / 1e6, Math.round(((p[1] - y) / d) * 1e6) / 1e6]), ...(i ? { colour: next[s.colour ?? 'house'] ?? s.colour, high: Math.round((s.high! + (n % 2 ? 0.35 : -0.3)) * 100) / 100 } : {}) }, most, deep + 1);
    });
  };
  return shapes.flatMap(s => { const of = s.kind === 'building' && !s.from && s.in?.match(/^(.*) (?:block \d+|row)$/); return of && MOST[of[1]] ? cut(s, MOST[of[1]]) : [s]; });
}

export const k4Plan = () => { const laid = layCity(K4, { ...(places as unknown as Places), Basantapur: DURBAR }); laid.plan.shapes = halved(laid.plan.shapes); for (const part of ['Durbar block', 'Old town block', 'Jaisideval block', 'Patan block', 'Boudha block', 'bazaar']) tiled(laid.plan.shapes, part); return laid; };
/** The map of a plan, with nobody beginning, and nothing lying, where there is no way in. (K3 is built by it too.) */
export const peopled = (plan: Plan) => {
  const map = buildPlan(plan), { nav } = map; let least = 0;
  // (from whichever starting place reaches most of the city: one may have fallen in a yard)
  for (const a of map.spawns.slice(0, 12)) { nav.flood(nav.nodeAt(a.x, a.y, a.z)); let n = 0; for (const r of nav.reach) n += r; if (n > least) { least = n; map.spawns = [a, ...map.spawns.filter(q => q !== a)]; } } { const a = map.spawns[0]; nav.flood(nav.nodeAt(a.x, a.y, a.z)); }
  // (nobody begins, and nothing lies, in a court that has no way in)
  const open = (p: { x: number; y: number; z: number }) => { const n = nav.nodeAt(p.x, p.y, p.z); return n >= 0 && !!nav.reach[n]; }; map.spawns = map.spawns.filter(open); map.spots = map.spots.filter(open); return map;
};
export const k4: Recipe = { id: 'k4', title: 'Kathmandu K4', status: 'workshop', about: 'The fourth Kathmandu: the third, with courtyards in the old town, more of its temples, and hardly a dead end.', players: [4, 12], build: () => peopled(k4Plan().plan) };
