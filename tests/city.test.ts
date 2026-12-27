// Kathmandu, as it is laid out and as it is drawn: no two buildings overlap, none has a side missing, touching houses can be told apart, the ground has no holes and no steps
// from the grid, every court has a way in, and everywhere can be walked to.   npm test -- city
import './drawhelp';
import * as THREE from 'three';
import { kathmanduPlan } from '../maps/kathmandu';
import { buildPlan, corners, parts, type PlanShape } from '../src/map/plan';
import { checkPlan } from '../src/map/plancheck';
import { groundOf } from '../src/map/groundplan';
import { common, grow, merge, areaOf, pieceArea, Near, type P } from '../src/map/outline';
import { buildWorld } from '../src/render/worldmesh';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';

let fails = 0;
const check = (name: string, bad: string[]) => { console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${name}`); for (const b of bad.slice(0, 12)) console.log(`FAIL      ${b}`); if (bad.length) fails++; };
const { plan, made } = kathmanduPlan(), [W, H] = plan.size, S = plan.shapes, where = (p: number[]) => `at ${p.map(v => v.toFixed(1)).join(', ')}`;
check('there is a city', made.houses > 1000 && made.courts > 30 ? [] : [`${made.houses} houses, ${made.courts} courts`]);
check('it is laid out the same every time', JSON.stringify(kathmanduPlan().plan) === JSON.stringify(plan) ? [] : ['it is not']);
check('every shape has a number of its own', new Set(S.map(s => s.id)).size === S.length ? [] : ['some share one']);

// ---- buildings, one against another. (The parts of one place are left to it: a terrace stands on the one below.)
{
  const all = S.filter(s => s.kind === 'building' || s.kind === 'temple').map(s => { const q = corners(s) as P[]; return { s, p: { out: areaOf(q) < 0 ? q.slice().reverse() : q, holes: [] as P[][] } }; }), near = new Near(all.map(a => a.p)), of = new Map(all.map((a, i) => [a.p, i]));
  const over: string[] = [], alike: string[] = [], lots = (s: PlanShape) => / (block \d+|row)$/.test(s.in ?? '');
  all.forEach(({ s, p }, i) => { for (const q of near.by(p.out)) {
    const j = of.get(q)!, o = all[j].s; if (j <= i || (s.id[0] === 'p' && o.id[0] === 'p') || (s.in === o.in && !lots(s))) continue;
    const a = common([p], [q]).reduce((n, c) => n + pieceArea(c), 0); if (a > 0.12) over.push(`${s.in} and ${o.in} by ${a.toFixed(2)} ${where([s.x, s.y])}`);
  } });
  check('no two buildings overlap', over);
  const thin = all.filter(({ s, p }) => lots(s) && pieceArea(p) / Math.max(...p.out.map((a, i) => Math.hypot(a[0] - p.out[(i + 1) % p.out.length][0], a[1] - p.out[(i + 1) % p.out.length][1]))) < 1.1).map(({ s }) => `${s.in} ${where([s.x, s.y])}`); check('no house is a sliver', thin);
  let pairs = 0, same = 0;
  for (const { s, p } of all) { if (!lots(s)) continue; const wide = grow([p], 0.12); for (const q of near.by(wide[0]?.out ?? p.out)) { const o = all[of.get(q)!].s; if (o === s || !lots(o) || o.id < s.id || !common(wide, [q]).some(c => pieceArea(c) > 0.2)) continue; pairs++; if (o.colour === s.colour) { same++; if (Math.abs(o.high! - s.high!) < 0.05) alike.push(`${s.in} ${where([s.x, s.y])}`); } } }
  check(`few houses have the colour of one they touch (${same} of ${pairs})`, same < pairs * 0.06 ? [] : ['too many']);
  check('no house is of one colour and one height with a house it touches', alike);
}
// ---- the ground: every block of it is something, once
{
  const g = groundOf(plan), sum = [...g.by.values()].reduce((n, rs) => n + rs.reduce((a, r) => a + areaOf(r), 0), 0), land = g.land.reduce((n, p) => n + pieceArea(p), 0), whole = merge(...[...g.by.values()].filter(rs => rs.length).map(rs => [{ out: rs[0], holes: rs.slice(1) }])).reduce((n, p) => n + pieceArea(p), 0);
  check('the ground has no holes in it, and no two pieces of it lie in one place', Math.abs(sum - land) < 2 && Math.abs(whole - land) < 2 ? [] : [`pieces ${sum.toFixed(1)}, joined ${whole.toFixed(1)}, land ${land.toFixed(1)}`]);
}
const wrong = checkPlan(plan).faults.filter(f => f.how === 'wrong'); check('nothing in the layout is broken', wrong.map(f => `${f.text} ${where([f.x, f.y])}`));

const built = buildPlan(plan), map = decodeMap(encodeMap('Kathmandu', built)), w = map.world, G = w.ground, nav = built.nav;
check('it can be played', validateMap(map));
{
  // (a court nobody can get into would be a trap for whoever dropped in from a roof)
  const seen = new Uint8Array(W * H), shut: string[] = [], lost = (x: number, y: number) => { const i = w.idx(x, y, G - 1); return nav.ok[i] === 1 && !nav.reach[i]; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (seen[y * W + x] || !lost(x, y)) continue; const todo = [[x, y]]; seen[y * W + x] = 1; let n = 0; while (todo.length) { const [a, b] = todo.pop()!; n++; for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (u > 0 && v > 0 && u < W && v < H && !seen[v * W + u] && lost(u, v)) { seen[v * W + u] = 1; todo.push([u, v]); } } if (n > 6) shut.push(`${n} blocks ${where([x, y])}`); }
  check('every court, square and street can be walked to', shut);
}
// ---- the sides of the buildings, as they are drawn: wherever the wall of a house stands clear of its neighbours there is a face
{
  const group = buildWorld(map).group; group.updateMatrixWorld(true); const cells = new Map<number, number[][]>(), v = new THREE.Vector3();
  group.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || !m.geometry.attributes.position || (m.material as THREE.Material).colorWrite === false) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) { const t: number[] = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); t.push(v.x, v.z, v.y); } if (Math.abs((t[3] - t[0]) * (t[7] - t[1]) - (t[6] - t[0]) * (t[4] - t[1])) > 1e-3) continue; // (standing up)
      const x0 = Math.min(t[0], t[3], t[6]), x1 = Math.max(t[0], t[3], t[6]), y0 = Math.min(t[1], t[4], t[7]), y1 = Math.max(t[1], t[4], t[7]); for (let y = Math.floor(y0 - 0.05); y <= Math.floor(y1 + 0.05); y++) for (let x = Math.floor(x0 - 0.05); x <= Math.floor(x1 + 0.05); x++) { const k = y * W + x, l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); } } });
  const covers = (t: number[], x: number, y: number, z: number, ux: number, uy: number) => { const a = [0, 3, 6].map(i => [(t[i] - x) * ux + (t[i + 1] - y) * uy, t[i + 2] - z, Math.abs((t[i] - x) * -uy + (t[i + 1] - y) * ux)]); if (Math.max(...a.map(q => q[2])) > 0.05) return false; let s = 0; for (let i = 0; i < 3; i++) { const p = a[i], q = a[(i + 1) % 3], c = p[0] * q[1] - p[1] * q[0]; if (Math.abs(c) < 1e-4) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };
  const open: string[] = []; let looked = 0;
  for (const s of S) { if (s.kind !== 'building' || s.in === 'Bridge walls') continue; const one = parts(s); if (one.length > 1) continue; for (const p of one) for (let i = 0; i < p.px.length; i++) {
    const j = (i + 1) % p.px.length, ax = p.px[i], ay = p.py[i], ex = p.px[j] - ax, ey = p.py[j] - ay, L = Math.hypot(ex, ey); if (L < 0.6) continue; const ux = ex / L, uy = ey / L, out = areaOf(p.px.map((x, k) => [x, p.py[k]] as P)) > 0 ? 1 : -1;
    for (const t of [0.12, 0.35, 0.5, 0.65, 0.88]) { const x = ax + ex * t, y = ay + ey * t, ox = x + uy * 0.03 * out, oy = y - ux * 0.03 * out, top = G + p.z1; if (ox < 1 || oy < 1 || ox > W - 1 || oy > H - 1) continue;
      for (const z of [top - 0.12, G + p.z0 + 0.3]) { if (z <= G + p.z0 || z > top - 0.03 || [-0.08, 0, 0.08].some(k => w.surface(ox + ux * k, oy + uy * k, z + 0.2) > z - 0.04) || w.solidAt(ox, oy, z)) continue; looked++; if (!(cells.get(Math.floor(y) * W + Math.floor(x)) ?? []).some(q => covers(q, x, y, z, ux, uy))) open.push(`${s.in ?? s.name ?? s.id} ${where([x, y, z - G])}`); } }
  } }
  check(`no building has an open side (${looked} places looked at)`, looked > 5000 ? open : ['too few places were looked at']);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
