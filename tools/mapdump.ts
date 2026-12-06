import { generateMap } from '../src/sim/mapgen';
import { Mat, Shape } from '../src/sim/world';
const m = generateMap();
const w = m.world;
const W = w.w, H = w.h;
const ch: Record<number, string> = { [Mat.Water]: '~', [Mat.Road]: ' ', [Mat.Pavement]: '.', [Mat.Grass]: ',', [Mat.Parking]: 'p', [Mat.Alley]: ':', [Mat.Plaza]: '_', [Mat.Wood]: '=', [Mat.Dirt]: ';', [Mat.Sand]: '`', [Mat.Tree]: 'T' };
let out = '';
for (let y = 0; y < H; y++) {
  let line = '';
  for (let x = 0; x < W; x++) {
    const t = w.topLevel(x, y);
    const i = w.idx(x, y, t);
    const s = w.shape[i], mt = w.mat[i];
    if (w.interId[w.i2(x, y)] >= 0) line += '+';
    else if (w.laneDir[w.i2(x, y)] >= 0) line += '^>v<'[w.laneDir[w.i2(x, y)]];
    else if (s !== Shape.Cube) line += '/';
    else if (t >= w.ground && mt !== Mat.Tree) line += String(t - w.ground + 1);
    else line += ch[mt] ?? '?';
  }
  out += line + '\n';
}
console.log(out);
let reach = 0; for (const r of m.nav.reach) reach += r;
console.log('junctions', m.lanes.juncs.length, 'signals', m.lanes.juncs.filter(i => i.signal).length, 'segments', m.lanes.segs.length, 'parking', m.parking.length, 'spawns', m.spawns.length, 'spots', m.spots.length, 'reach', reach);
const cats: Record<string, number> = {}; for (const s of m.spots) cats[s.cat] = (cats[s.cat] || 0) + 1; console.log(cats);
console.log(m.spots.filter(s => s.cat === 'high').map(s => `${s.x},${s.y},${s.z}`).join(' | '));

