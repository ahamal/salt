// Can one get from any of a city's great places to any other, on foot and by car? On foot by the path-finder; by car along the lanes of traffic, from the lane nearest to each.
//   npx tsx tools/ways.ts
import { readFileSync } from 'node:fs';
import { decodeMap } from '../src/map/format';
const GREAT: [string, number, number][] = [['Ason', 0, 3], ['Jana Bahal', -43.6, 20.6], ['Indra Chowk', -60.4, 28], ['Basantapur', -112, 82], ['Thamel Chowk', -24, -138], ['Garden of Dreams', 47, -131], ['Rani Pokhari', 62, 9.8], ['Ghantaghar', 102, -2], ['Sahid Gate', 54, 163], ['New Road gate', 21, 94], ['Dharahara', 2, 143.6], ['Patan Durbar', 172, 384], ['Golden Temple', 166.6, 336], ['Boudha', 354, -167], ['Swayambhu', -310, -118], ['Pashupati', 276, -48], ['Narayanhiti', 98, -124], ['Singha Durbar', 156, 109], ['Maitighar', 158, 188], ['Airport', 327, 92]];
const m = decodeMap(readFileSync(new URL('../public/maps/amaravati.map', import.meta.url))), w = m.world, X = 405, Y = 330, g = m.lanes; let bad = 0;
const P = GREAT.map(([n, x, y]) => ({ n, x: x + X, y: y + Y, z: w.surface(x + X, y + Y, 17) }));
// on foot: there and back from Ason is enough, since a way there and a way back make a way between any two
for (const p of P.slice(1)) { const a = m.nav.findPath(P[0].x, P[0].y, P[0].z, p.x, p.y, p.z, 4e6), b = m.nav.findPath(p.x, p.y, p.z, P[0].x, P[0].y, P[0].z, 4e6), long = (q: { x: number; y: number }[] | null) => { let n = 0; q?.forEach((s, i) => { if (i) n += Math.hypot(s.x - q[i - 1].x, s.y - q[i - 1].y); }); return Math.round(n); }; if (!a || !b) { bad++; console.log(`ON FOOT no way ${a ? 'back from' : 'to'} ${p.n}`); } else console.log(`${p.n}: ${long(a as never)} blocks on foot from Ason`); }
// by car: which lanes lead into which
const next = new Map<number, number[]>(); for (const c of g.conns as unknown as { from: number; to: number }[]) next.set(c.from, [...(next.get(c.from) ?? []), c.to]);
const near = P.map(p => { let best = -1, least = 1e9; for (const s of g.segs) for (let a = 0.5; a < s.len; a += 2) { const q = g.spot(s, a), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < least) { least = d; best = s.id; } } return { s: best, d: least }; });
const reach = (from: number) => { const been = new Set([from]), st = [from]; while (st.length) for (const k of next.get(st.pop()!) ?? []) if (!been.has(k)) { been.add(k); st.push(k); } return been; };
const sets = near.map(n => reach(n.s)); for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) if (i !== j && !sets[i].has(near[j].s)) { bad++; console.log(`BY CAR no way from ${P[i].n} to ${P[j].n}`); }
console.log(`farthest from a road: ${near.map((n, i) => ({ n: P[i].n, d: n.d })).sort((a, b) => b.d - a.d).slice(0, 4).map(q => `${q.n} ${q.d.toFixed(0)} blocks`).join(', ')}`); console.log(bad ? `${bad} missing` : 'every one of them can be reached from every other, on foot and by car'); process.exit(0);
