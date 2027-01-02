// Amaravati: the whole of Kathmandu, as somebody fond of it remembers it. The one map the city is finished on (docs/FINISH_KATHMANDU.md; where it stands: docs/CITY.md). It grows out of Ason, whose middle is nought.
// What is in it: places, each built in a file of its own and only stood here (src/map/place.ts); landmarks, taken from their accurate drawings (amaravati.marks.ts); and between them ordinary streets and plain houses
// (src/map/infill.ts), on the net of ways in amaravati.net.json, which is drawn from the real streets (© OpenStreetMap contributors) as they are remembered: the places that matter larger, the rest pressed together, nothing on
// another side of anything than it is.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, corners, type PlanShape, type Surface } from '../src/map/plan';
import { band, common, cut, grow, join, merge, type P, type Piece } from '../src/map/outline';
import { infill, laid, outline, type Ground, type Manner, type Way } from '../src/map/infill';
import { inTheWay, plant, trunks, type Standing } from '../src/render/green';
import { lying, moved, stand, type Place } from '../src/map/place';
import type { placed } from '../src/map/marks';
import { GREAT, PATHS, THINGS } from './amaravati.parks';
import { rests, SCENES, trades } from './amaravati.scenes';
import { CITIZENS } from '../src/render/art/citizens';
import { paved } from '../src/map/paving';
import { addTile } from '../src/map/tiles';
import { KIRTI, MARKS, TOP } from './amaravati.marks';
import { ASON } from './ason';
import { THAMEL } from './thamel';
import { DURBAR, ITEMS as SQUARE_ITEMS, STARTS as SQUARE_STARTS } from './durbar';
import { finds, parked, stair, starts, trees, type Lie } from './amaravati.life';
import data from './amaravati.net.json';
import names from './amaravati.names.json';
import plugs from './amaravati.plugs.json';
import { Mat, Shape } from '../src/sim/world';
import { within } from '../src/map/packed';

type Named = { n: string; q: P[] };
const net = data as unknown as { ways: Way[]; squares: Named[]; courts: Named[]; green: (Named & { water: boolean })[]; big: Named[]; rivers: { n: string; w: number; p: P[] }[]; hill: P[]; ring: P[]; places: Record<string, [number, number, number, number]>; plots: Named[] };
/** Where Ason's middle is on the map, and how large the map is. */
export const AT: P = [405, 330], SIZE: P = [840, 860];

// ---- the places that are built in files of their own, and where each stands by its own nought
const basantapur: Place = (() => { const shapes = (DURBAR.shapes as Omit<PlanShape, 'id'>[]).map((s, i) => ({ ...s, id: `b${i}`, ...(s.layer !== undefined ? { layer: s.layer + 20 } : {}) })) as PlanShape[], floor = shapes.filter(s => s.kind === 'square' || s.kind === 'grass' || s.kind === 'building' || s.kind === 'temple'); return { id: 'basantapur', ground: grow(grow(join(floor.map(s => corners(s) as P[])), 0.6), -0.55), shapes: [...shapes.filter(s => s.kind !== 'start'), ...SQUARE_STARTS.map(([x, y, turn], i): PlanShape => ({ id: `st${i}`, kind: 'start', x, y, w: 0, h: 0, turn }))], spots: SQUARE_ITEMS.map(([x, y, type]) => ({ x, y, type })), draw: () => {} }; })();
export const PLACES: { place: Place; at: P }[] = [{ place: ASON, at: [0, 0] }, { place: THAMEL, at: [-24, -151] }, { place: basantapur, at: [-144.1, 36.6] }];

// ---- how the ordinary streets of each quarter are built
const OLD: Manner = { set: 'old', floors: [2, 3, 2, 3, 3, 2, 1], south: 1, tile: 46, sheet: 6, street: 'stone', gully: 'brick', colours: 5, like: [0, 0, 3, 0, 1, 3, 2, 0, 4] };
const PAINTED: Manner = { set: 'painted', floors: [3, 2, 3, 4, 3, 2], south: 2, tile: 4, sheet: 12, street: 'tar', gully: 'stone', colours: 8, like: [0, 1, 2, 3, 4, 5, 6, 7] };
const WHITE: Manner = { set: 'white', rule: { wide: [2.6, 3.6], deep: 3.8, most: 5, least: 3.4 }, floors: [3, 3, 4, 3], south: 1, tile: 0, sheet: 0, street: 'paving', gully: 'stone', colours: 4, like: [0, 0, 1, 2, 0, 3] };
const PATAN: Manner = { ...OLD, set: 'patan', floors: [2, 2, 3, 2, 3, 2], tile: 62, sheet: 3, street: 'brick', gully: 'brick', colours: 4, like: [0, 0, 1, 2, 0, 1, 3] };
/** The newer parts: houses that stand by themselves, with green behind them. */
const GARDEN: Manner = { set: 'garden', floors: [2, 1, 2, 3, 2, 1], south: 1, tile: 8, sheet: 8, street: 'paving', gully: 'stone', colours: 6, like: [0, 1, 2, 3, 0, 4, 1, 5], rows: { wide: [2.7, 3.7], deep: [2.8, 3.8], gap: 1.3, joined: [4, 1], spare: 16, trees: 52, fields: 58 } };
const STUPA: Manner = { ...GARDEN, set: 'stupa', floors: [2, 2, 3, 2], tile: 0, sheet: 0, colours: 5, like: [0, 1, 2, 0, 3, 1, 4], gully: 'brick', street: 'brick' };
/** Along the great roads of the middle of the city: taller, and wall to wall. */
const MIDDLE: Manner = { ...GARDEN, set: 'painted', floors: [3, 2, 3, 4, 3], south: 1, colours: 8, like: [1, 4, 0, 5, 2, 3, 4, 1], rows: { wide: [2.6, 3.6], deep: [3, 4], gap: 1.3, joined: [5, 3], spare: 8, trees: 40, fields: 12 } };
const WOODED: Manner = { ...GARDEN, rows: { ...GARDEN.rows!, spare: 50, trees: 76, fields: 52 } };
const plot = (n: string): P[] => net.plots.find(p => p.n.split(' ')[0] === n)!.q;
const QUARTERS: Ground['quarters'] = [
  { n: 'New Road', area: [[-81, 70.5], [-60, 74.5], [-21, 82], [14, 87.5], [30, 90], [28.5, 101], [12, 98.5], [-22, 93], [-62, 86], [-81, 82.5]], manner: WHITE },
  { n: 'Old town', area: plot('1'), manner: OLD }, { n: 'Thamel', area: plot('2'), manner: PAINTED }, { n: 'The parks', area: plot('3'), manner: MIDDLE },
  { n: 'South of New Road', area: plot('4'), manner: { ...PAINTED, street: 'stone' } },
  { n: 'Patan', area: common([{ out: plot('5'), holes: [] }], [{ out: [[84, 290], [270, 290], [270, 476], [122, 476], [104, 410]], holes: [] }])[0].out, manner: PATAN }, { n: 'South of Patan', area: plot('5'), manner: { ...GARDEN, set: 'patan', colours: 4, tile: 30 } },
  { n: 'Boudha', area: plot('6'), manner: STUPA }, { n: 'Swayambhu', area: plot('7'), manner: GARDEN }, { n: 'Pashupati', area: plot('8'), manner: WOODED }, { n: 'Lazimpat', area: plot('9'), manner: GARDEN },
  { n: 'Jaisideval', area: [[-186, 117], [-82, 117], [-82, 212], [-170, 205]], manner: OLD }, { n: 'The south', area: plot('10'), manner: GARDEN }, { n: 'The east side', area: plot('11'), manner: MIDDLE }, { n: 'Across the river', area: plot('12'), manner: GARDEN },
  { n: 'Balaju', area: plot('13a'), manner: GARDEN }, { n: 'The airport', area: plot('13b'), manner: WOODED }, { n: 'Kirtipur', area: plot('13c'), manner: WOODED },
];

// ---- the ground of each place: what it is laid with, and whether a wall runs round it, with its gates (on which side, where along it, how wide)
type Gate = ['n' | 's' | 'e' | 'w', number, number];
const GROUND: Record<string, { on: Surface | 'grass'; box?: [number, number, number, number]; wall?: Gate[]; of?: 'brick' | 'white' | 'stone' }> = {
  'Thamel House': { on: 'stone', box: [-23.8, -104.9, -15.5, -97.1] }, 'The Courtyard': { on: 'stone', box: [-22, -94.9, -15.3, -87.5] }, 'Central Courtyard': { on: 'stone', box: [-13.8, -103.6, -6.2, -95.6] },
  Ghantaghar: { on: 'grass', box: [93, -17, 121, 14] }, 'Jame Masjid': { on: 'paving' }, 'Bus Park': { on: 'paving' }, 'Bhrikuti Mandap': { on: 'grass' }, 'City Hall': { on: 'paving' }, Bhadrakali: { on: 'brick' }, 'Sahid Gate': { on: 'grass', box: [44, 149, 66, 166] }, Stadium: { on: 'paving' }, 'Bir Hospital': { on: 'paving' }, Mahankal: { on: 'brick' },
  'Juddha statue': { on: 'paving' }, 'Bishal Bazaar': { on: 'paving', box: [-51.6, 61.5, -37.6, 80.6] }, Dharahara: { on: 'grass' }, 'Central Jail': { on: 'paving' }, Sankata: { on: 'brick' }, 'Te Bahal': { on: 'brick' }, Jaisideval: { on: 'brick' }, Bhimsensthan: { on: 'stone' }, 'Atko Narayan': { on: 'brick' }, 'Tripureshwor Mahadev': { on: 'brick' }, Kalmochan: { on: 'brick' }, 'Teku Dobhan': { on: 'stone' },
  'Kalimati Market': { on: 'paving' }, 'Soaltee Hotel': { on: 'grass', wall: [['e', 150, 5], ['n', -296, 3]], of: 'white' }, 'Narayanhiti Palace': { on: 'grass', box: [73, -197, 163, -128.6], wall: [['s', 98, 14], ['e', -160, 4], ['n', 110, 4]], of: 'brick' }, 'Before the palace': { on: 'paving', box: [84, -128.6, 112, -120.5] }, 'Before Singha Durbar': { on: 'paving', box: [146, 104.5, 161, 119.5] }, 'Yak & Yeti': { on: 'grass' }, 'Jai Nepal Cinema': { on: 'paving' }, 'Nag Pokhari': { on: 'brick' }, 'Kamal Pokhari': { on: 'brick' },
  'French Embassy': { on: 'grass', wall: [['s', 108, 3], ['e', -250, 2]], of: 'white' }, 'British Embassy': { on: 'grass', wall: [['e', -232, 3], ['n', 78, 2]], of: 'brick' }, 'Radisson Hotel': { on: 'paving' }, 'Hotel Shangri-La': { on: 'grass' }, 'Dusit Princess': { on: 'paving' }, 'American Embassy': { on: 'grass', wall: [['w', -279, 3], ['s', 236, 2]], of: 'white' }, 'Teaching Hospital': { on: 'paving' },
  'Singha Durbar': { on: 'grass', box: [161, 72, 223, 152], wall: [['w', 112, 11], ['n', 192, 4], ['e', 120, 4]], of: 'white' }, 'Maitighar Mandala': { on: 'grass', box: [147.5, 183, 173, 206.5] }, 'Supreme Court': { on: 'grass', box: [165, 153, 192, 175] }, 'Convention Centre': { on: 'paving', box: [230, 186, 258.4, 212] }, Maitidevi: { on: 'brick' }, 'Chabahil stupa': { on: 'brick' }, 'Boudha Park': { on: 'grass' },
  Pashupati: { on: 'stone', box: [259, -80, 294, -36] }, 'South of Pashupati': { on: 'grass', box: [259, -36, 294, -14] }, 'Pashupati east bank': { on: 'grass', box: [303, -76, 346.5, -14] }, Guhyeshwari: { on: 'stone' }, Airport: { on: 'paving', box: [322, 60, 378, 124] }, 'Airport runway': { on: 'grass' }, 'Aircraft Museum': { on: 'grass' }, 'Foot of the stair': { on: 'stone', box: [-283.5, -110.5, -269, -98.6] }, 'Buddha Park': { on: 'stone', box: [-353, -73.5, -339, -60.5] }, 'National Museum': { on: 'grass', box: [-310.5, -33.4, -281, -10.6], wall: [['e', -22, 4], ['s', -296, 3]], of: 'brick' },
  'Pulchowk Campus': { on: 'grass' }, 'Labim Mall': { on: 'brick', box: [49, 329.5, 68, 346.5] }, 'Central Zoo': { on: 'grass', wall: [['e', 388, 5], ['n', 0, 3], ['w', 395, 3]], of: 'brick' }, 'Patan Dhoka': { on: 'brick' }, 'Patan Durbar': { on: 'brick', box: [155, 348, 203, 408] }, 'The garden of Patan': { on: 'grass', box: [189.4, 349, 202.9, 407.5] }, 'Golden Temple': { on: 'brick', box: [154.6, 328.2, 167.4, 339.3] }, Kumbheshwar: { on: 'brick' }, 'Nag Bahal': { on: 'brick' }, 'Pim Bahal Pokhari': { on: 'brick' },
  Mahabouddha: { on: 'brick', box: [207.4, 431.4, 216.6, 441.4] }, 'Uku Bahal': { on: 'brick' }, 'Rato Machhindranath': { on: 'brick' }, 'Lagankhel stupa': { on: 'grass' }, 'Patan Hospital': { on: 'paving' }, 'Tribhuvan University': { on: 'grass' }, 'Balaju Park': { on: 'grass' }, 'New Bus Park': { on: 'paving' },
};
/** Ponds, by the middle and the size of each. */
const PONDS: [string, number, number, number, number][] = [['Nag Pokhari', 182, -112, 11, 9], ['Kamal Pokhari', 183, -53, 18, 11], ['Zoo lake', 3, 388, 22, 17], ['Pim Bahal Pokhari', 119, 352, 9, 8], ['Balaju', -168, -288, 9, 5]];
const rect = (x: number, y: number, w: number, h: number): P[] => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], box = ([a, b, c, d]: number[]): P[] => [[a, b], [c, b], [c, d], [a, d]], one = (q: P[]) => [{ out: q, holes: [] }];
const circle = (c: P, r: number, n: number, from = 0): P[] => Array.from({ length: n }, (_, i): P => [c[0] + Math.cos(from + (i / n) * Math.PI * 2) * r, c[1] + Math.sin(from + (i / n) * Math.PI * 2) * r]);

// ---- Boudha: open ground round the stupa, one ring of houses that face it, and lanes out of it
const BOUDHA: P = [354, -190], ROUND = 26, LANES = [90, 20, -38, -90, -142, 160].map(d => (d * Math.PI) / 180);
const ringLanes: Way[] = LANES.map((a, i) => ({ n: i ? 'Boudha lane' : 'The gate of Boudha', k: 'street', w: i ? 2.6 : 4.4, p: [[BOUDHA[0] + Math.cos(a) * (ROUND - 0.5), BOUDHA[1] + Math.sin(a) * (ROUND - 0.5)], [BOUDHA[0] + Math.cos(a) * (i ? 49 : 50), BOUDHA[1] + Math.sin(a) * (i ? 49 : 50)]] }));
const back: Way = { n: 'The lane of monasteries', k: 'street', w: 2.6, loop: true, p: circle(BOUDHA, ROUND + 5.4, 40) };
const ring = (() => { const out: { q: P[]; manner: Manner; n: string; floors: number }[] = []; LANES.map(a => (a + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b).forEach((a, i, all) => { const b = i + 1 < all.length ? all[i + 1] : all[0] + Math.PI * 2, wide = (v: number) => (Math.abs(v - Math.PI / 2) < 0.01 ? 2.4 : 1.5) / ROUND, lo = a + wide(a), hi = b - wide(b), n = Math.round(((hi - lo) * ROUND) / 3.3), on = (r: number, t: number): P => [BOUDHA[0] + Math.cos(t) * r, BOUDHA[1] + Math.sin(t) * r]; for (let k = 0; k < n; k++) { const t0 = lo + ((hi - lo) * k) / n, t1 = lo + ((hi - lo) * (k + 1)) / n, m = (t0 + t1) / 2; out.push({ q: [on(ROUND, t0), on(ROUND + 3.9, t0), on(ROUND + 3.9, t1), on(ROUND, t1)], manner: STUPA, n: 'Boudha', floors: Math.sin(m) > 0.5 ? 1 : 2 + ((k * 7 + i) % 3 === 0 ? 1 : 0) }); } }); return out; })();

// ---- Swayambhu's hill: wooded slopes as steep as one can run up, a level top, and the long stair on its east side
const HILL: P = [-319, -125];
/** The hills: an oval of sixteen sides, how long and wide it is and how it lies, how high its level top, and how steep its sides. */
interface Hill { n: string; foot: P[]; summit: P[]; top: number; slope: number }
const hill = (n: string, c: P, a: number, b: number, lies: number, top: number, slope: number): Hill => {
  const L = (lies * Math.PI) / 180, foot = Array.from({ length: 16 }, (_, i): P => { const t = (i / 16) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * b; return [c[0] + x * Math.cos(L) - y * Math.sin(L), c[1] + x * Math.sin(L) + y * Math.cos(L)]; }), d = top / slope;
  return { n, foot, top, slope, summit: foot.map((p, i) => { const a = foot[(i + 15) % 16], b = foot[(i + 1) % 16], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [-u[1] / lu, u[0] / lu], k = [-v[1] / lv, v[0] / lv], q = 1 + m[0] * k[0] + m[1] * k[1]; return [p[0] + ((m[0] + k[0]) / q) * d, p[1] + ((m[1] + k[1]) / q) * d]; }) };
};
const HILLS = [hill('Swayambhu', HILL, 43, 30, 30, TOP, 0.6), hill('Mrigasthali', [333.5, -42], 12.4, 27, 0, 4.4, 0.6),
  // (the valley's hills, as near as they can stand: Kirtipur on its own, and wooded ones at the corners)
  hill('Kirtipur', [-328, 456], 50, 30, 8, KIRTI, 0.5), hill('Nagarjun', [-373, -292], 31, 35, 0, 7.6, 0.62), hill('Gokarna', [338, -299], 52, 27, 3, 6.4, 0.62), hill('Godavari', [368, 462], 56, 46, -30, 8, 0.6), hill('Chobhar', [-92, 496], 46, 29, 6, 5.6, 0.6)], FOOT = HILLS[0].foot;
/** How high the ground is at a spot. */
const rise = (p: P) => { for (const H of HILLS) { if (!within(H.foot, p)) continue; let h = H.top; H.foot.forEach((a, i) => { const b = H.foot[(i + 1) % 16], l = Math.hypot(b[0] - a[0], b[1] - a[1]); h = Math.min(h, (Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l) * H.slope); }); return h; } return 0; };
/** Ground that stands up by steps on all its sides: the court of Pashupati over its river, and the terrace of the shrines across from it. */
const RAISED: { n: string; q: P[]; high: number; steps: number; deep: number; lie: number }[] = [{ n: 'Pashupati', q: [[264.5, -75], [287.4, -75], [287.4, -41.5], [264.5, -41.5]], high: 0.9375, steps: 3, deep: 0.85, lie: 0 }, { n: 'Pashupati east bank', q: [[307, -69], [320.5, -69], [320.5, -32.5], [307, -32.5]], high: 0.625, steps: 2, deep: 0.8, lie: 0 }];

/** Every way, with the ends of roads carried on to the road they run into, and a point in that road there: so that the lanes of both meet. */
const WAYS: Way[] = (() => {
  const all: Way[] = [...net.ways.filter(w => !(w.k !== 'road' && w.p.every(p => Math.hypot(p[0] - 354, p[1] + 190) < 54))).map(w => ({ ...w, p: w.p.slice() })), { n: 'Swayambhu ring', k: 'road' as const, w: 4.8, lanes: 2 as const, loop: true, p: net.ring.slice() }], cars = all.filter(w => w.k === 'road' || w.traffic);
  for (const w of cars) if (!w.loop) for (const i of [0, w.p.length - 1]) { const e = w.p[i]; let least = 3.2, on: { w: Way; i: number; p: P } | undefined; for (const v of cars) if (v !== w) for (let k = 0; k < v.p.length - (v.loop ? 0 : 1); k++) { const a = v.p[k], b = v.p[(k + 1) % v.p.length], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((e[0] - a[0]) * (b[0] - a[0]) + (e[1] - a[1]) * (b[1] - a[1])) / L)), p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot(p[0] - e[0], p[1] - e[1]); if (d < least) { least = d; on = { w: v, i: k + 1, p }; } } if (!on) continue; const near = on.w.p.find(p => Math.hypot(p[0] - on!.p[0], p[1] - on!.p[1]) < 1.6); w.p[i] = near ?? on.p; if (!near) on.w.p.splice(on.i, 0, on.p); }
  return all;
})();

/** Where houses are kept low, since they stand between the camera and something worth seeing: a round, and how many floors over the ground floor at most. */
const LOW: [P, number, number][] = [[[-9.5, -91.5], 4.6, 0], [[-5, 152], 8.5, 1], [[11, 152], 9, 1], [[22, 150], 6, 1]];
/** Resting places (chautari): a stone seat round a great fig tree by the way, with somebody selling tea. Where a walk would otherwise have nothing to know it by. */
const RESTS: P[] = [[-300, 62], [-236, 22], [-330, -20], [-300, -196], [-210, -230], [-150, -208], [-100, -236], [20, -262], [90, -290], [216, -214], [228, -128], [200, -28], [150, -66], [236, 92], [300, 40], [292, 150], [270, 262], [254, 330], [200, 268], [70, 284], [-20, 300], [-90, 298], [-50, 350], [10, 440], [80, 410], [-250, 196], [-330, 130], [-70, 196], [-20, 206], [124, 206], [-240, 290], [410, -130], [392, -60], [330, 14]];
/** One low row of roofs to run along at each of the fighting grounds that has no such thing of its own. */
const RUNS: [P, number][] = [[[-52, 33], 17], [[-2, 50], 14], [[-120, 92], 18], [[50, 20], 24], [[-6, 97], 26], [[150, 400], 30], [[176, 420], 24], [[340, -162], 30], [[-262, -96], 24]];
/** Gullies that lead to what was put in later. */
const OWN: Way[] = ([['To The Courtyard', [[-15.6, -88.6], [-5, -88.4]]], ['To Central Courtyard', [[-12.5, -94.7], [-4.5, -94.7]]]] as [string, P[]][]).map(([n, p]) => ({ n, k: 'gully', w: 1.8, p }));
const lay = (marked: Piece[]) => {
  const S: PlanShape[] = [], grounds = PLACES.map(({ place, at }) => moved(place.ground, at[0], at[1])), places = merge(...grounds), greens = net.green.filter(g => g.n !== 'Bir Hospital yard'), parks = join(greens.map(g => g.q)), big = net.big.filter(b => b.n !== 'Keshar Mahal' && b.n !== 'Bir Hospital');
  const rivers = net.rivers.map(r => ({ n: r.n, a: band(r.p, r.w / 2) })), river = merge(...rivers.map(r => r.a)), banks = grow(river, 1.6), green = [{ n: 'Keshar Mahal', q: [[20, -190], [57, -188], [51, -146], [18, -150]] as P[] }, { n: 'Bahadur Bhawan', q: [[3, -113], [48, -107], [43, -69], [0, -71]] as P[] }];
  const plots = Object.entries(GROUND).map(([n, g]) => { const b = net.places[n]; if (!b && !g.box) throw new Error(`no place called ${n}`); return { n, g, q: g.box ? box(g.box) : rect(...b) }; }), stupa = circle(BOUDHA, ROUND, 48);
  const ways = [...WAYS, ...OWN, ...ringLanes, back], roads = merge(...WAYS.filter(w => w.k === 'road').map(w => band(w.p, w.w / 2, w.loop))), held = cut(merge(places, parks, join(big.map(b => b.q)), join(green.map(g => g.q)), cut(join(plots.map(p => p.q)), places), one(stupa), ...HILLS.map(h => one(h.foot)), cut(marked, places)), cut(roads, places));
  // (a place no street touches gets a gully of its own, from its nearest side)
  { const net1 = merge(...ways.map(w => band(w.p, w.w / 2 + 0.2, w.loop))); for (const p of plots) { if (common(one(p.q), net1).length) continue; const c: P = [(p.q[0][0] + p.q[2][0]) / 2, (p.q[0][1] + p.q[2][1]) / 2]; let least = 1e9, to: P = c; for (const w of ways) for (let i = 1; i < w.p.length; i++) { const [a, b] = [w.p[i - 1], w.p[i]], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / L)), q: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d < least) { least = d; to = q; } } ways.push({ n: `To ${p.n}`, k: 'gully', w: 2, p: [c, to] }); } }
  const built = infill({ ways, set: ring, open: [...net.squares.map(s => ({ q: s.q, paved: s.n === 'Yetkha Bahal' ? 'brick' as const : 'stone' as const })), ...net.courts.map(c => ({ q: c.q, paved: 'brick' as const }))], taken: merge(held, banks), quarters: QUARTERS, low: LOW, runs: RUNS, rests: RESTS, yards: merge(cut(join(plots.map(p => p.q)), cut(roads, places)), moved(basantapur.ground, -144.1, 36.6), cut(marked, places), parks, one(stupa)), trades, seed: 1000 });
  for (const g of green) S.push(outline('grass', g.n, g.q, { layer: 6 }));
  for (const g of greens) S.push(outline(g.water ? 'water' : 'grass', g.n, g.q, { layer: g.water ? 8 : 7 }));
  for (const r of rivers) { for (const p of grow(r.a, 1.6)) S.push(outline('square', r.n, p.out, { surface: 'stone', layer: 9, plain: true })); for (const p of r.a) S.push(outline('water', r.n, p.out, { layer: 10 })); }
  for (const b of big) S.push(outline('building', b.n, b.q, { high: 2.6, colour: 'white' }));
  for (const p of plots) S.push(outline(p.g.on === 'grass' ? 'grass' : 'square', p.n, p.q, { layer: 6, ...(p.g.on === 'grass' ? {} : { surface: p.g.on, plain: true }) }));
  for (const p of PATHS) S.push(...laid(p.n, cut(band(p.p, p.w / 2), merge(rivers.length ? roads : [], join(greens.filter(g => g.water).map(g => g.q)))), { surface: p.on, layer: 7.5, plain: true }));
  S.push(outline('square', 'Boudha', stupa, { surface: 'brick', layer: 6, plain: true }));
  // (stairs over the wall of Boudha and from terrace to terrace, on its south side: people walk up there)
  ([[-169, -172.4, 0, 1.32], [-176.4, -178.6, 1.19, 2.03], [-180.4, -182.4, 2, 2.73]] as number[][]).forEach(([a, b, lo, hi], i) => S.push({ id: `bs${i}`, kind: 'stairs', in: 'Boudha', x: 351 - (a - b) / 2, y: (a + b) / 2 - 1, w: a - b, h: 2, turn: -90, slant: true, from: lo, high: hi, skinned: true })); S.push(outline('building', 'Boudha', box([350, -174.6, 352, -172.35]), { high: 1.28, colour: 'white', top: 'walk' }));
  for (const [n, x, y, w, h] of PONDS) S.push(outline('square', n, rect(x, y, w + 1.6, h + 1.6), { surface: 'stone', layer: 7, plain: true }), outline('water', n, rect(x, y, w, h), { layer: 8 }));
  S.push(outline('square', 'The runway', rect(390, 110, 9, 200), { surface: 'tar', layer: 7, plain: true }), ...[66, 92, 118].map(y => outline('square', 'To the runway', rect(382, y, 8, 5), { surface: 'tar', layer: 7, plain: true })));
  // (pockets behind a wall that somebody on a terrace could drop into and not get out of: filled to just below it)
  for (const q of [[369.2, -196.5, 373.4, -182.4], [356.4, -207.8, 362.6, -205.2], [353, -208.2, 354.6, -206.8]]) S.push(outline('building', 'Boudha', box(q), { high: 0.98, colour: 'white', top: 'walk' }));
  // (slits behind and between things that somebody could only fall into, filled flush with the lowest of what stands round them: PLUGS in tools/check.ts finds them)
  for (const [a, b, c, d, high] of plugs as number[][]) S.push(outline('building', 'Filled', box([a, b, c, d]), { high, colour: 'stone', skinned: true, top: high < 1.2 ? 'walk' : 'off' }));
  // ---- bridges: a footway of stone over the water, and low walls along every way that crosses it
  for (const w of ways) { const over = common(band(w.p, w.w / 2, w.loop), river); if (!over.length) continue; if (w.k !== 'road') for (const p of common(band(w.p, w.w / 2), grow(river, 2))) S.push(outline('square', w.n, p.out, { surface: 'stone', layer: 12, plain: true })); for (const e of [-1, 1]) { const line = cut(common(band(w.p, w.w / 2 + 0.25, w.loop), grow(river, 0.8)), band(w.p, w.w / 2, w.loop)); if (e > 0) for (const p of line) S.push(outline('building', `${w.n}, bridge`, p.out, { high: 0.45, colour: 'stone', top: 'walk' })); } }
  // ---- walls round what stands in a ground of its own
  const wide = grow(roads, 0.3); for (const p of plots) if (p.g.wall) { const [[x0, y0], , [x1, y1]] = p.q; for (const s of ['n', 's', 'e', 'w'] as const) { const flat = s === 'n' || s === 's', lo = flat ? x0 : y0, hi = flat ? x1 : y1, at = { n: y0, s: y1, e: x1, w: x0 }[s], gaps = p.g.wall.filter(g => g[0] === s).map(g => [g[1] - g[2] / 2, g[1] + g[2] / 2]).sort((a, b) => a[0] - b[0]); let t = lo; for (const [a, b] of [...gaps, [hi, hi]]) { if (a - t > 0.5) for (const k of cut(one(flat ? box([t, at - 0.12, a, at + 0.12]) : box([at - 0.12, t, at + 0.12, a])), wide)) S.push(outline('building', `${p.n}, wall`, k.out, { high: 0.72, colour: p.g.of ?? 'brick', top: 'off' })); t = b; } } }
  // ---- the hill
  for (const H of HILLS) { S.push(outline('grass', H.n, H.foot, { layer: 6.5 }), outline('building', H.n, H.summit, { high: H.top, colour: 'lawn', top: 'walk' })); H.foot.forEach((p, i) => { const j = (i + 1) % 16; S.push(outline('building', H.n, [p, H.foot[j], H.summit[j], H.summit[i]], { bank: H.slope, high: H.top, colour: 'lawn' })); }); }
  for (const r of RAISED) for (let i = 0; i < r.steps; i++) for (const k of grow(one(r.q), (r.steps - 1 - i) * r.deep)) S.push(outline('building', r.n, k.out, { high: Math.round(((i + 1) * r.high * 64) / r.steps) / 64, colour: 'stone', top: 'walk' }));
  // (the long stair: from the road on the east to the edge of the top, straight up the slope)
  const goal: P = [HILL[0] + 12, HILL[1] + 3], from: P = [-274.6, -103.4], far = Math.hypot(goal[0] - from[0], goal[1] - from[1]), at = (t: number): P => [from[0] + (goal[0] - from[0]) * t, from[1] + (goal[1] - from[1]) * t]; let t0 = 0, t1 = 1; while (rise(at(t0)) <= 0) t0 += 0.1 / far; while (rise(at(t1)) >= TOP - 0.001) t1 -= 0.1 / far;
  S.push(...stair(at(t0), at(Math.min(1, t1 + 0.2 / far)), 3, TOP), outline('square', 'Swayambhu', (() => { const u = [(goal[0] - from[0]) / far, (goal[1] - from[1]) / far], e = at(t0 + 0.5 / far); return [[from[0] - u[1] * 1.5, from[1] + u[0] * 1.5], [from[0] + u[1] * 1.5, from[1] - u[0] * 1.5], [e[0] + u[1] * 1.5, e[1] - u[0] * 1.5], [e[0] - u[1] * 1.5, e[1] + u[0] * 1.5]] as P[]; })(), { surface: 'stone', layer: 7, plain: true }));
  S.push(outline('building', 'Swayambhu', circle([HILL[0] + 1, HILL[1] + 1], 12.5, 20), { from: TOP - 0.2, high: TOP + 0.05, colour: 'stone', top: 'walk' }));
  for (const [i, t] of built.stairs.entries()) { const L = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), m: P = [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2]; S.push({ id: `rs${i}`, kind: 'stairs', in: 'Roofs', x: m[0] - L / 2, y: m[1] - 0.45, w: L, h: 0.9, turn: (Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]) * 180) / Math.PI, slant: true, from: 0, high: t.high, skinned: true }); console.log(`  a stair to the roofs at ${t.a.map(v => v.toFixed(1))} to ${t.b.map(v => v.toFixed(1))}`); }
  const streets = merge(...ways.filter(w => w.k !== 'gully').map(w => band(w.p, w.w / 2, w.loop))), wet = merge(banks, join(PONDS.map(([, x, y, w, h]) => rect(x, y, w + 2, h + 2))), join(greens.filter(g => g.water).map(g => g.q)), grow(roads, 0.5)), inAny = (l: typeof wet, p: P) => l.some(k => within(k.out, p) && !k.holes.some(h => within(h, p)));
  return { S, built, streets, barred: (p: P) => inAny(wet, p), stairLine: [at(t0), at(t1)] as [P, P] };
};
if (names.at[0] !== AT[0] || names.at[1] !== AT[1]) throw new Error('amaravati.names.json has Ason at another spot');
/** Where people walk: every street that is not a lane of cars, and the open ground of the places people go to. Ason and Thamel have people of their own. */
const STROLL: [number, number, number][] = [[BOUDHA[0], BOUDHA[1], 26], [176, 378, 30], [104, 0, 14], [6, 136, 16], [-300, -124, 0], [281, -50, 22], [264, -174, 12], [60, 112, 14], [118, 82, 14], [330, 92, 22], [-4, 112, 9], [200, 328, 10], [134, 426, 11], [212, 436, 7], [-148, 136, 8], [44, 224, 12], [-222, 168, 12]];

/** Everything in it, standing on the map. */
const shift = (s: PlanShape): PlanShape => ({ ...s, x: s.x + AT[0], y: s.y + AT[1] });
let land: ReturnType<typeof placed>;
export const amaravati: Recipe = {
  id: 'amaravati', title: 'Amaravati', status: 'current', players: [2, 12], about: 'The whole of Kathmandu as it is remembered.',
  first: async () => { const { marks, placed } = await import('../src/map/marks'); land = placed(await marks(MARKS)); },
  build: () => {
    const city = lay(land.feet), [W, H] = SIZE, green: PlanShape = { id: 'green', kind: 'grass', x: 1, y: 1, w: W - 2, h: H - 2, layer: -9 }, boxes = land.boxes, lie: Lie = { boxes: boxes.filter(b => b[2] - b[0] < 60), barred: p => city.barred(p) || (Math.abs(p[0] - 390) < 6 && p[1] > 5 && p[1] < 215), hill: rise };
    // (of Basantapur's plain layout only its ground, and the posts of Kasthamandap: the rest stands there as it is drawn)
    const drawnOver = (s: PlanShape) => s.id.startsWith('basantapur.') && ['building', 'temple', 'stairs', 'tree'].includes(s.kind) && s.in !== 'Kasthamandap';
    const along = (p: P) => { const [a, b] = city.stairLine, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], o = Math.abs((p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0]); return t > -4 && t < l + 3 && o < 2.6; };
    const bare: [number, number, number, number][] = [[-352, 442, -304, 468]]; const growing = trees({ ...lie, barred: p => lie.barred(p) || along(p) || RAISED.some(r => p[0] > r.q[0][0] - 2.4 && p[0] < r.q[2][0] + 2.4 && p[1] > r.q[0][1] - 2.4 && p[1] < r.q[2][1] + 2.4) }, HILLS.map(h => h.foot), [...[[HILL[0] - 20, HILL[1] - 14, HILL[0] + 20, HILL[1] + 16]], [329, -47, 338, -36], ...bare] as never);
    const houses = new Map<string, P[][]>(), key = (x: number, y: number) => `${Math.floor(x / 8)},${Math.floor(y / 8)}`; for (const s of [...city.S, ...city.built.shapes, ...PLACES.flatMap(({ place, at }) => stand(place, at[0], at[1]))]) if (s.kind === 'building' && s.in !== 'Filled' && !s.bank && !HILLS.some(h => h.top === s.high) && !RAISED.some(r => s.in === r.n)) { const q = corners(s) as P[]; for (let x = Math.floor((s.x - 1) / 8); x <= (s.x + s.w + 1) / 8; x++) for (let y = Math.floor((s.y - 1) / 8); y <= (s.y + s.h + 1) / 8; y++) { const k = `${x},${y}`; houses.get(k)?.push(q) ?? houses.set(k, [q]); } }
    const housed = (x: number, y: number) => !!houses.get(key(x, y))?.some(q => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => within(q, [x + a, y + b])));
    const standing: Standing[] = [...THINGS, ...city.built.things, ...city.built.rests.map((p): Standing => ['platform', p[0], p[1], 0, 1.5])], places = [...SCENES, ...rests(city.built.rests)];
    const grown = [...city.built.trees.filter(t => !lie.boxes.some(b => t.x > b[0] - 0.6 && t.x < b[2] + 0.6 && t.y > b[1] - 0.6 && t.y < b[3] + 0.6)), ...growing.filter(t => !THINGS.some(o => Math.hypot(o[1] - t.x, o[2] - t.y) < (o[0] === 'rail' ? 0.5 : 1.2) + (o[0] === 'platform' ? 1.8 : 0)) && !PATHS.some(p => p.p.some((b, i) => i && Math.abs(Math.hypot(t.x - p.p[i - 1][0], t.y - p.p[i - 1][1]) + Math.hypot(t.x - b[0], t.y - b[1]) - Math.hypot(b[0] - p.p[i - 1][0], b[1] - p.p[i - 1][1])) < 0.25))), ...GREAT, ...city.built.rests.map(p => ({ x: p[0], y: p[1], kind: 'pipal' as const, size: 0.95, up: 0 }))].filter(t => t.up || !housed(t.x, t.y));
    const mats = SCENES.flatMap((p, i) => (p.mats ?? []).map(([x, y, back], j) => { const a = (back * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = (s: number, t: number): P => [x + u[0] * s - u[1] * t, y + u[1] * s + u[0] * t]; return { ...outline('building', 'Market', [c(-0.38, -0.66), c(0.38, -0.66), c(0.38, 0.66), c(-0.38, 0.66)], { high: 0.3, colour: 'wood', skinned: true }), id: `mat${i}.${j}` }; }));
    const shapes = [green, ...mats.map(shift), ...city.S.map(shift), ...city.built.shapes.map(shift), ...PLACES.flatMap(({ place, at }) => stand(place, AT[0] + at[0], AT[1] + at[1]).filter(s => !drawnOver(s)).map(s => (s.in === 'Kasthamandap' ? { ...s, skinned: true } : s))), ...land.shapes.map(shift), ...trunks(grown).map(shift), ...inTheWay(standing).map(shift), ...parked().map(shift), ...starts().map(shift)];
    const map = buildPlan({ name: 'Amaravati', size: [W, H], inland: true, shapes, spots: [...PLACES.flatMap(({ place, at }) => lying(place, AT[0] + at[0], AT[1] + at[1])), ...finds().map(s => ({ ...s, x: s.x + AT[0], y: s.y + AT[1] }))] });
    // (where people walk, cell by cell)
    const w = map.world, G = w.ground, foot = new Set<number>(), could = (x: number, y: number) => { if (!w.inb(x, y) || w.shape[w.idx(x, y, G)] !== Shape.Empty || w.shape[w.idx(x, y, G - 1)] !== Shape.Cube) return; const m = w.mat[w.idx(x, y, G - 1)]; if (m === Mat.Road || m === Mat.Grass || m === Mat.Water) return; if (Math.hypot(x - AT[0], y - AT[1]) < 34 || w.surface(x + 0.5, y + 0.5, G + 6) > G + 0.3) return; foot.add(y * w.w + x); };
    for (const p of city.streets) { const xs = p.out.map(q => q[0]), ys = p.out.map(q => q[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) { const hits: number[] = [], Y = y + 0.5; for (const r of [p.out, ...p.holes]) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > Y !== r[j][1] > Y) hits.push(r[i][0] + ((r[j][0] - r[i][0]) * (Y - r[i][1])) / (r[j][1] - r[i][1])); hits.sort((a, b) => a - b); void xs; for (let k = 0; k + 1 < hits.length; k += 2) for (let x = Math.ceil(hits[k] - 0.3); x + 0.7 <= hits[k + 1]; x++) could(x + AT[0], y + AT[1]); } }
    for (const [x, y, r] of STROLL) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b < r * r) could(x + a + AT[0], y + b + AT[1]);
    // (starts and things to find that were set down in a house or a pond are moved to the nearest open ground that can be walked to)
    const free = new Uint8Array(W * H), been = new Uint8Array(W * H), open = (x: number, y: number) => { if (w.shape[w.idx(x, y, G - 1)] !== Shape.Cube || w.mat[w.idx(x, y, G - 1)] === Mat.Water) return false; for (let b = 0.1; b < 1; b += 0.2) for (let a = 0.1; a < 1; a += 0.2) if (w.surface(x + a, y + b, G + 6) > G + 0.3) return false; return true; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) free[y * W + x] = open(x, y) ? 1 : 0; const go = [AT[1] * W + AT[0] + 3]; for (let r = 0; !free[go[0]] && r < 400; r++) go[0] = (AT[1] + (r % 20)) * W + AT[0] + Math.floor(r / 20); been[go[0]] = 1; while (go.length) { const i = go.pop()!; for (const k of [i + 1, i - 1, i + W, i - W]) if (free[k] && !been[k]) { been[k] = 1; go.push(k); } }
    const mend = (p: { x: number; y: number }, what: string) => { const X = Math.floor(p.x), Y = Math.floor(p.y); if (been[Y * W + X]) return; for (let r = 1; r < 14; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && been[(Y + b) * W + X + a]) { p.x = X + a + 0.5; p.y = Y + b + 0.5; return; } console.log(`  ${what} at ${p.x - AT[0]}, ${p.y - AT[1]}: nowhere near it can be walked to`); };
    map.spawns.forEach(p => mend(p, 'a start')); map.spots.forEach(p => mend(p, 'something to find'));
    map.paveCells = [...foot].sort((a, b) => a - b);
    city.built.draw(map, AT[0], AT[1]); for (const { place, at } of PLACES) place.draw(map, AT[0] + at[0], AT[1] + at[1]); land.draw(map, AT[0], AT[1]); plant(map, grown, city.built.fields, AT[0], AT[1], standing, [...city.S, ...city.built.shapes].filter(s => s.kind === 'stairs' && s.slant).map(s => [s.x + s.w / 2, s.y + s.h / 2, s.turn ?? 0, s.w, s.h, s.from ?? 0, s.high ?? 1, s.w > 8 ? 1 : 0]));
    { const kinds = new Set(CITIZENS.map(c => c.key)), wrong = SCENES.flatMap(p => [...(p.scene.folk ?? []).map(f => f[0]), ...(p.scene.stalls ?? []).map(f => f[0]), ...(p.scene.walks ?? []).flatMap(w => w.who)].filter(k => !kinds.has(k)).map(k => `${p.n}: nobody is called ${k}`)); if (wrong.length) throw new Error(wrong.join('; ')); }
    for (const r of RAISED) for (let a = r.q[0][0]; a < r.q[2][0]; a += 12) for (let b = r.q[0][1]; b < r.q[2][1]; b += 12) { const k = box([a, b, Math.min(a + 12, r.q[2][0]), Math.min(b + 12, r.q[2][1])]); addTile(map, { kind: 'ason', x: AT[0], y: AT[1], z: G + r.high - 0.015, p: { stones: paved([{ area: one(k), lie: r.lie, deep: 0.62, long: 1.1, of: 0 }]).map(s => [s.of * 100 + Math.floor(s.n * 99), ...s.q.flat().map(v => Math.round(v * 100))]) } }, a + AT[0] + 6, b + AT[1] + 6, 8); }
    for (const p of places) { const [x, y] = [p.at[0] + AT[0], p.at[1] + AT[1]]; w.zones.push({ type: 'deco', name: p.n, x0: Math.floor(x - 2), y0: Math.floor(y - 2), x1: Math.floor(x + 2), y1: Math.floor(y + 2), l0: G, l1: G + 4, params: { kind: 'scene', x, y, up: p.up ?? 0, reach: p.reach, scene: p.scene } } as never); if (p.mats) addTile(map, { kind: 'ason', x: AT[0], y: AT[1], z: G, p: { mats: p.mats.map(([a, b, back, what, brolly]) => ({ x: a, y: b, a: back, seed: what, brolly: !!brolly })) } }, x, y, p.reach); }
    w.zones.push({ type: 'deco', name: 'Kasthamandap', x0: Math.floor(AT[0] - 143), y0: Math.floor(AT[1] + 79), x1: Math.floor(AT[0] - 138), y1: Math.floor(AT[1] + 85), l0: G, l1: G + 6, params: { kind: 'mandap', x: AT[0] - 140.6, y: AT[1] + 81.9, k: 1 / 1.6 } } as never);
    console.log(`  ${city.built.houses} plain houses, ${MARKS.length} landmarks`); return map;
  },
};
