// A trial of size: 1,000 by 900 blocks, packed with plain houses from edge to edge, for measuring how long a city takes to open and how smoothly one drives across it (tools/prof.mjs). Nobody is meant to look at it.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type PlanShape } from '../src/map/plan';
import { addTile } from '../src/map/tiles';
import { PITCH, RIM } from '../src/map/rooftops';
import type { PlainHouse } from '../src/render/plain';
import { Mat } from '../src/sim/world';

const W = 1000, H = 900, GRID = 50, ROAD = 4, rnd = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
export const widetest: Recipe = {
  id: 'widetest', title: 'A wide city', status: 'test', players: [2, 8], about: 'As many plain houses as the largest city would have, to measure loading and driving.',
  build: () => {
    const S: PlanShape[] = [{ id: 'green', kind: 'grass', x: 1, y: 1, w: W - 2, h: H - 2, layer: -1 }], tiles = new Map<string, PlainHouse[]>(); let n = 0;
    for (let x = GRID / 2; x < W; x += GRID) S.push({ id: `v${x}`, kind: 'road', x: x - 2, y: GRID / 2 - 2, w: 4, h: H - GRID + 4, dir: 1 });
    for (let y = GRID / 2; y < H; y += GRID) S.push({ id: `h${y}`, kind: 'road', x: GRID / 2 - 2, y: y - 2, w: W - GRID + 4, h: 4, dir: 0 });
    for (let by = 0; by < H / GRID - 1; by++) for (let bx = 0; bx < W / GRID - 1; bx++) {
      // (a block between four roads: four rows of houses back to back, and two gullies through it)
      const x0 = GRID / 2 + bx * GRID + 4, y0 = GRID / 2 + by * GRID + 4, len = GRID - 8, deep = (len - 2 * 2.4) / 6; S.push({ id: `s${bx}_${by}`, kind: 'square', x: x0 - 0.6, y: y0 - 0.6, w: len + 1.2, h: len + 1.2, surface: 'stone', layer: 1 });
      for (let row = 0; row < 6; row++) { const y = y0 + row * deep + Math.floor(row / 2) * 2.4, up = row % 2 === 0; for (let x = x0, i = 0; x < x0 + len - 1; i++) { const w = Math.min(x0 + len - x, 1.9 + rnd(n, 1) * 1.1); n++; const f = 1 + Math.floor(rnd(n, 2) * 3), tile = rnd(n, 3) < 0.4, h = Math.round(((1.62 + 0.52 + f * 1.4) / 1.6 + rnd(n, 4) * 0.3) * 64) / 64, edge = (a: number) => Math.abs(a) < 0.01, side = (q: boolean) => (q ? 'g' : '.');
        const house: PlainHouse = { q: [[x, y], [x + w, y], [x + w, y + deep], [x, y + deep]], on: (up ? 's' : '.') + side(edge(x + w - x0 - len)) + (up ? '.' : 's') + side(edge(x - x0)), h, f, c: n % 5, s: n, m: up ? [0, 1] : [0, -1], ...(tile ? { r: 't' as const } : n % 4 === 0 ? { up: 1 as const } : {}) };
        S.push({ id: `b${n}`, kind: 'building', x, y, w, h: deep, high: tile ? h : h + RIM, colour: 'white', ...(tile ? { roof: PITCH, rises: [[0, 1], [0, -1]] as [number, number][] } : {}) });
        const k = `${Math.floor((x + w / 2) / 12)},${Math.floor((y + deep / 2) / 12)}`; tiles.set(k, [...(tiles.get(k) ?? []), house]); x += w; } }
    }
    for (let i = 0; i < 16; i++) S.push({ id: `p${i}`, kind: 'start', x: GRID * (2 + (i % 4) * 4) + GRID / 2 + 3, y: GRID * (2 + Math.floor(i / 4) * 4) + GRID / 2 + 10, w: 0, h: 0, turn: 0 });
    const map = buildPlan({ name: 'A wide city', size: [W, H], inland: true, shapes: S }); for (const s of map.world.solids) if (s.mat === Mat.Plain) s.skinned = true;
    for (const [k, houses] of tiles) { const [a, b] = k.split(',').map(Number); addTile(map, { kind: 'plain', x: a * 12, y: b * 12, z: map.world.ground, p: { set: 'old', houses: houses.map(h => ({ ...h, q: h.q.map(p => [Math.round((p[0] - a * 12) * 1000) / 1000, Math.round((p[1] - b * 12) * 1000) / 1000]) })) } }, a * 12 + 6, b * 12 + 6, 6); }
    return map;
  },
};
