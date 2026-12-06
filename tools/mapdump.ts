// Text picture of a map: npx tsx tools/mapdump.ts <id> [step]
import { RECIPES } from '../maps/index';
import { Mat, Shape } from '../src/sim/world';
const id = process.argv[2] ?? 'saltmarsh';
const step = Number(process.argv[3] ?? 1);
const m = RECIPES.find(r => r.id === id)!.build();
const w = m.world, g = m.lanes;
const W = w.w, H = w.h;
const ch: Record<number, string> = { [Mat.Water]: '~', [Mat.Road]: ' ', [Mat.Pavement]: '.', [Mat.Grass]: ',', [Mat.Parking]: 'p', [Mat.Alley]: ':', [Mat.Plaza]: '_', [Mat.Wood]: '=', [Mat.Dirt]: ';', [Mat.Sand]: '`', [Mat.Tree]: 'T', [Mat.Cobble]: '"' };
let out = '';
for (let y = 0; y < H; y += step) {
  let line = '';
  for (let x = 0; x < W; x += step) {
    const t = w.topLevel(x, y);
    const i = w.idx(x, y, t);
    const s = w.shape[i], mt = w.mat[i];
    const sg = g.segAt(x + 0.5, y + 0.5, t + 1);
    if (g.juncAt(x + 0.5, y + 0.5, t + 1)) line += '+';
    else if (sg) line += '^>v<'[sg.dir];
    else if (s !== Shape.Cube && s !== Shape.Slab && s !== Shape.Grate) line += '/';
    else if (s === Shape.Grate) line += '#';
    else if (t >= w.ground && mt !== Mat.Tree && mt !== Mat.Road) line += String(Math.min(9, t - w.ground + 1));
    else line += ch[mt] ?? '?';
  }
  out += line + '\n';
}
console.log(out);
console.log('junctions', g.juncs.length, 'signals', g.juncs.filter(j => j.signal).length, 'segments', g.segs.length, 'lane blocks', g.totalLen, 'parking', m.parking.length, 'spawns', m.spawns.length, 'spots', m.spots.length);
const cats: Record<string, number> = {}; for (const s of m.spots) cats[s.cat] = (cats[s.cat] || 0) + 1; console.log(cats);
let reach = 0, roofReach = 0, roofAll = 0;
for (let l = 0; l < w.lv; l++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = w.idx(x, y, l); if (m.nav.reach[i]) reach++; if (m.nav.ok[i] && w.bId[w.i2(x, y)] && l >= w.ground && w.mat[i] === Mat.Wall) { roofAll++; if (m.nav.reach[i]) roofReach++; } }
console.log('reachable nodes', reach, '| roof cells reachable', roofReach, 'of', roofAll, `(${(roofReach / Math.max(1, roofAll) * 100).toFixed(0)}%)`);
