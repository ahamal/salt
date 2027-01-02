// Amaravati: the whole of Kathmandu, as somebody fond of it remembers it. The one map the city is finished on (docs/FINISH_KATHMANDU.md; where it stands: docs/CITY.md). It grows out of Ason, whose middle is nought.
// What is in it: places, each built in a file of its own and only stood here (src/map/place.ts); and between them ordinary streets and plain houses (src/map/infill.ts), on the net of ways in amaravati.net.json, which is drawn
// from the real streets (© OpenStreetMap contributors) as they are remembered: the places that matter larger, the rest pressed together, nothing on another side of anything than it is.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, corners, type PlanShape } from '../src/map/plan';
import { common, grow, join, merge, type P, type Piece } from '../src/map/outline';
import { infill, outline, rounded, type Manner, type Way } from '../src/map/infill';
import { lying, moved, stand, type Place } from '../src/map/place';
import { band } from '../src/map/outline';
import { ASON } from './ason';
import { THAMEL } from './thamel';
import { DURBAR } from './durbar';
import data from './amaravati.net.json';

type Named = { n: string; q: P[] };
const net = data as unknown as { ways: Way[]; squares: Named[]; courts: Named[]; green: (Named & { water: boolean })[]; big: Named[]; river: { w: number; p: P[] }; hill: P[]; ring: P[]; hillroad: P[] };
/** Where Ason's middle is on the map, and how large the map is. */
export const AT: P = [385, 275], SIZE: P = [500, 405];

// ---- the places, and where each stands by its own nought
const basantapur: Place = (() => { const shapes = (DURBAR.shapes as Omit<PlanShape, 'id'>[]).map((s, i) => ({ ...s, id: `b${i}`, ...(s.layer !== undefined ? { layer: s.layer + 20 } : {}) })) as PlanShape[], floor = shapes.filter(s => s.kind === 'square' || s.kind === 'grass' || s.kind === 'building' || s.kind === 'temple'); return { id: 'basantapur', ground: grow(grow(join(floor.map(s => corners(s) as P[])), 0.6), -0.55), shapes, spots: [], draw: () => {} }; })();
export const PLACES: { place: Place; at: P }[] = [{ place: ASON, at: [0, 0] }, { place: THAMEL, at: [-24, -151] }, { place: basantapur, at: [-144.1, 36.6] }];

// ---- how the ordinary streets of each quarter are built
const OLD: Manner = { set: 'old', floors: [2, 3, 2, 3, 3, 2, 1], south: 1, tile: 46, sheet: 6, street: 'stone', gully: 'brick', colours: 5, like: [0, 0, 3, 0, 1, 3, 2, 0, 4] };
const PAINTED: Manner = { set: 'painted', floors: [3, 2, 3, 4, 3, 2], south: 2, tile: 4, sheet: 12, street: 'tar', gully: 'stone', colours: 8, like: [0, 1, 2, 3, 4, 5, 6, 7] };
const WHITE: Manner = { set: 'white', rule: { wide: [2.6, 3.6], deep: 3.8, most: 5, least: 3.4 }, floors: [3, 3, 4, 3], south: 2, tile: 0, sheet: 0, street: 'paving', gully: 'stone', colours: 4, like: [0, 0, 1, 2, 0, 3] };
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const QUARTERS = [
  { n: 'New Road', area: [[-81, 70.5], [-60, 74.5], [-21, 82], [14, 87.5], [30, 90], [28.5, 101], [12, 98.5], [-22, 93], [-62, 86], [-81, 82.5]] as P[], manner: WHITE },
  { n: 'South of New Road', area: [[-64, 86], [-22, 93], [12, 98.5], [28.5, 101], [26, 119], [-70, 119]] as P[], manner: { ...PAINTED, street: 'stone' as const } },
  { n: 'Paknajol', area: [[-206, -76], [-88, -76], [-76, -69], [-27, -63], [14, -63], [16, -58], [50, -56], [60, -130], [64, -205], [14, -216], [-12, -222], [-66, -220], [-102, -211], [-140, -194], [-175, -167], [-186, -118], [-203, -112], [-202, -100]] as P[], manner: PAINTED },
  { n: 'Old town', area: [[-203, -76], [-88, -76], [-76, -69], [-27, -63], [14, -63], [16, -58], [47, -56], [46, -21], [43.5, 11], [36, 44], [28, 96], [26, 119], [-198, 119], [-203, 88], [-209.5, 41], [-208.5, 27], [-194, -37], [-196.5, -75]] as P[], manner: OLD },
];

const city = (() => {
  const grounds = PLACES.map(({ place, at }) => moved(place.ground, at[0], at[1])), places = merge(...grounds), parks = join(net.green.map(g => g.q)), S: PlanShape[] = [];
  const big = join(net.big.map(b => b.q)), river = band(net.river.p, net.river.w / 2), yards = [...net.big.filter(b => b.n === 'Keshar Mahal' || b.n === 'Bahadur Bhawan')];
  // (the walled grounds of the old palaces, east of Thamel)
  const grounds2: Named[] = [{ n: 'Keshar Mahal ground', q: [[20, -190], [57, -188], [51, -146], [18, -150]] }, { n: 'Bahadur Bhawan ground', q: [[3, -113], [48, -107], [43, -69], [0, -71]] }]; void yards;
  const ways = net.ways, built = infill({ ways, open: [...net.squares.map(s => ({ q: s.q, paved: 'brick' as const })), ...net.courts.map(c => ({ q: c.q, paved: 'brick' as const }))], taken: merge(places, parks, big, river, join(grounds2.map(g => g.q))), quarters: QUARTERS, seed: 1000 });
  for (const g of grounds2) S.push(outline('grass', g.n, g.q, { layer: 6 }));
  for (const g of net.green) S.push(outline(g.water ? 'water' : 'grass', g.n, g.q, { layer: g.water ? 8 : 7 }));
  for (const p of river) S.push(outline('water', 'Bishnumati', p.out, { layer: 1 })); void common;
  for (const b of net.big) S.push(outline('building', b.n, b.q, { high: 2.6, colour: 'white' }));
  S.push(outline('grass', 'Swayambhu', net.hill, { layer: 1 }), outline('road', 'Swayambhu ring', rounded(net.ring, 4.4, true), { loop: true, lanes: 2, name: 'Swayambhu ring' }));
  return { S, built };
})();
void (0 as unknown as Piece); void box;

/** Everything in it, standing on the map. */
const shift = (s: PlanShape): PlanShape => ({ ...s, x: s.x + AT[0], y: s.y + AT[1] });
export const amaravati: Recipe = {
  id: 'amaravati', title: 'Amaravati', status: 'current', players: [2, 12], about: 'The whole of Kathmandu as it is remembered, in the making: Thamel, Ason and Basantapur, and the streets between them.',
  build: () => {
    const [W, H] = SIZE, green: PlanShape = { id: 'green', kind: 'grass', x: 1, y: 1, w: W - 2, h: H - 2, layer: -9 }, shapes = [green, ...city.S.map(shift), ...city.built.shapes.map(shift), ...PLACES.flatMap(({ place, at }) => stand(place, AT[0] + at[0], AT[1] + at[1]))];
    const map = buildPlan({ name: 'Amaravati', size: [W, H], inland: true, shapes, spots: PLACES.flatMap(({ place, at }) => lying(place, AT[0] + at[0], AT[1] + at[1])) });
    city.built.draw(map, AT[0], AT[1]); for (const { place, at } of PLACES) place.draw(map, AT[0] + at[0], AT[1] + at[1]);
    console.log(`  ${city.built.houses} plain houses`); return map;
  },
};
