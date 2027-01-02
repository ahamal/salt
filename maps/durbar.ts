// Basantapur, after the real one: what stands beside what is read from OpenStreetMap, and what it looks like from photographs (~/Desktop/work/kathmandu-map/basantapur), then tidied as
// one remembers it. One description, used twice: it stands in the city as one of its places (kathmandu.ts, valley.ts), and by itself with a few streets round it, for a deathmatch.
// docs/BASANTAPUR.md says how it came to be so. The owner's rules for it: familiar before anything else; temples not too big, straight, and with room round them; open streets in and
// out, never passages under houses; the square short and wide, with kiosks and not loose blocks; no Kot, and no walls round Taleju.
//
// One slanting street comes down past the temples from Makhan to Maru, and the palace stands in the bend of it, white from Gaddi Baithak to the great tower and brick beyond it and to the north, its courts joined
// by doorways. The houses round about are the town's own: they are laid along the lanes that lead in (src/map/town.ts).
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type Colour, type PlanShape, type Surface } from '../src/map/plan';
import { layCity, type CityPlan, type Places } from '../src/map/town';
import { PT, Wp } from '../src/sim/data/weapons';
import { KATHMANDU } from './kathmandu.city';

type Shape = Omit<PlanShape, 'id'>; type XY = [number, number];
const S: Shape[] = [], ROOF = 2, DOOR = 1.4, STEP = 0.328;
const mass = (where: string, x0: number, y0: number, x1: number, y1: number, high: number, colour: Colour = 'brick', more: Partial<Shape> = {}) => S.push({ kind: 'building', x: x0, y: y0, w: +(x1 - x0).toFixed(3), h: +(y1 - y0).toFixed(3), in: where, high, colour, ...more });
/** Any outline. */
const outline = (kind: Shape['kind'], where: string, at: XY[], more: Partial<Shape>) => { const xs = at.map(p => p[0]), ys = at.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; S.push({ kind, x, y, w, h, pts: at.map(([a, b]) => [(a - x) / w, (b - y) / h]), in: where, ...more }); };
/** A long building lying east and west ('x') or north and south ('y') between two lines, with doorways through it: where each begins and ends. */
const range = (where: string, run: 'x' | 'y', a: number, b: number, from: number, to: number, doors: XY[] = [], colour: Colour = 'brick', high = ROOF) => {
  const put = (p: number, q: number, under?: number) => { if (q - p > 0.01) { const more = under ? { from: under } : {}; if (run === 'x') mass(where, p, a, q, b, high, colour, more); else mass(where, a, p, b, q, high, colour, more); } }; let at = from;
  for (const [p, q] of doors) { put(at, p); put(p, q, DOOR); at = q; } put(at, to);
};
const stair = (where: string, x: number, y: number, w: number, h: number, dir: number, high = ROOF) => S.push({ kind: 'stairs', x, y, w, h, in: where, dir, high });
const temple = (name: string, x: number, y: number, half: number, steps: number, tops: number[], more: Partial<Shape> = {}) => { const r = +(half + (steps ? 0.55 + (steps - 1) * 0.36 : 0)).toFixed(3); S.push({ kind: 'temple', x: +(x - r).toFixed(3), y: +(y - r).toFixed(3), w: 2 * r, h: 2 * r, name, in: name, colour: 'brick', base: 'brick', steps, tops, ...more }); };
const eight = (x: number, y: number, r: number): XY[] => Array.from({ length: 8 }, (_, k): XY => [x + r * Math.cos(((k + 0.5) * Math.PI) / 4), y + r * Math.sin(((k + 0.5) * Math.PI) / 4)]);
let layer = 0; const floor = (where: string, at: XY[], surface: Surface) => outline('square', where, at, { surface, layer: ++layer }), flat = (where: string, x0: number, y0: number, x1: number, y1: number, surface: Surface) => floor(where, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], surface);
const name = (n: string, x0: number, y0: number, x1: number, y1: number) => S.push({ kind: 'place', x: x0, y: y0, w: x1 - x0, h: y1 - y0, name: n, in: n, fight: true });
/** A little votive shrine, as stands in every court: something to stand behind. */
const shrine = (where: string, x: number, y: number) => { mass(where, x - 0.55, y - 0.55, x + 0.55, y + 0.55, STEP, 'stone'); mass(where, x - 0.4, y - 0.4, x + 0.4, y + 0.4, 1.15, 'white', { roof: 0.9, eave: 0.12 }); };
/** A kiosk with a tiled roof: tall enough to stop a shot, and small enough that nobody is lost behind it. */
const kiosk = (x: number, y: number, colour: Colour) => mass('Basantapur square', x - 0.95, y - 0.7, x + 0.95, y + 0.7, 1.35, colour, { roof: 0.5, eave: 0.2 });
/** A curio seller's low table: walked over, and no cover. */
const table = (x: number, y: number, w: number) => mass('Basantapur square', x, y, x + w, y + 0.7, 0.3, 'wood');
const tree = (x: number, y: number) => S.push({ kind: 'tree', x, y, w: 0, h: 0 });

// ---------------------------------------------------------------- the ground: the open places run into one another, and none is square
floor('Hanuman Dhoka', [[41.6, 0.6], [46.5, 0], [46.5, 11], [40, 11], [40, 22.5], [29, 22.5], [23.2, 31], [18.6, 25.6], [20.6, 18.2], [25.6, 11.6], [32, 5.6]], 'stone');
floor('Maru', [[7.4, 27], [12, 23], [18.6, 25.6], [23.2, 31], [24.5, 41], [24.5, 44], [18.6, 44.8], [10.6, 45], [9.2, 50.6], [-1, 50.4], [-2, 40.6], [5.4, 37], [6.4, 31]], 'stone');
// (the main street: one straight line along the palace front, from New Road to Maru, and nothing stands in it. The square lies wholly to the south of it)
flat('Basantapur', 18.6, 41, 62, 45, 'stone'); flat('Basantapur square', 26.2, 45, 49.6, 55.8, 'brick');
flat('Palace', 23.2, 22.5, 61, 41, 'stone'); flat('Nasal Chowk', 41, 25.5, 50, 36.6, 'brick'); flat('Taleju', 46.5, 0, 61, 13.6, 'brick');
S.push({ kind: 'grass', x: 46, y: 13.6, w: 15, h: 8.4, in: 'Trishul garden', layer: ++layer });

// ---------------------------------------------------------------- Maru: Kasthamandap low and wide, Maju Dega on its great steps, Trailokya Mohan, Shiva-Parvati
S.push({ kind: 'temple', x: 0, y: 41.8, w: 7, h: 7, name: 'Kasthamandap', in: 'Kasthamandap', colour: 'wood', steps: 1, tops: [1.5, 1.4, 1], taper: 0.62, open: true });
temple('Maju Dega', 11.4, 33.2, 1, 6, [1.3, 0.85, 0.7]); temple('Trailokya Mohan', 18.8, 39.6, 0.95, 3, [1.25, 0.8, 0.65]); mass('Garuda', 15.4, 42.4, 15.9, 42.9, 0.9, 'stone'); temple('Narayan', 11.4, 26, 0.8, 2, [1.1, 0.75]);
{
  const k = 'Shiva-Parvati', put = (w: number, h: number, more: Partial<Shape>) => S.push({ kind: 'building', x: 17.5 - w / 2, y: 26.5 - h / 2, w, h, in: k, ...more });
  for (const [i, g] of [0, 1.2, 2.4].entries()) put(5.8 - g, 4.2 - g, { high: STEP * (i + 1), colour: 'brick' });
  put(3.2, 1.9, { high: 2.5, colour: 'brick', roof: 0.55, eave: 0.5 }); put(0.8, 0.35, { from: 2.9, high: 3.6, colour: 'gold' });
}
{ // the two houses behind Shiva-Parvati, side by side and turned as the real ones are, with a way through between them and the temple
  const t = (9.5 * Math.PI) / 180, X = 16.3, Y = 20.2, at = (u: number, v: number): XY => [X + u * Math.cos(t) - v * Math.sin(t), Y + u * Math.sin(t) + v * Math.cos(t)];
  floor('Maru', [[13.2, 17], [20.4, 17.4], [19.8, 24.6], [13, 24.6]], 'stone');
  outline('building', 'Shiva-Parvati houses', [at(-2.9, -2.1), at(0.2, -2.1), at(0.2, 2.1), at(-2.9, 2.1)], { high: 2.2, colour: 'brick', roof: 0.5, eave: 0.22 });
  outline('building', 'Shiva-Parvati houses', [at(0.2, -2.3), at(2.8, -2.3), at(2.8, 2.3), at(0.2, 2.3)], { high: 2.7, colour: 'white' });
}
temple('Maru Ganesh', 5, 34.4, 0.6, 1, [1, 0.6]);
name('Maru', 8.4, 27, 23.4, 44); name('Kasthamandap', -1.4, 41, 8, 50);

// ---------------------------------------------------------------- Hanuman Dhoka: the street slants, and the temples on the palace side do not: they stand square to it, as they do
temple('Krishna', 24.6, 17, 0.9, 2, [1.15, 0.8, 0.65], { turn: 38 }); // (it and the bell's pati face the slanting street: the owner asked for these two)
 temple('Jagannath', 36.9, 18.6, 1, 2, [1.3, 0.9]); temple('Gopinath', 36.9, 12.8, 0.85, 2, [1.15, 0.75, 0.65]);
S.push({ kind: 'temple', x: 38.6, y: 3.2, w: 4.4, h: 4.4, name: 'Kageshwor', in: 'Kageshwor', colour: 'brick', base: 'brick', steps: 2, tops: [1.05] });
mass('Kageshwor', 39.9, 4.5, 41.7, 6.3, 2.6, 'white', { from: 1.8 }); for (const [r, a, b] of [[0.72, 2.6, 3.1], [0.52, 3.1, 3.6], [0.3, 3.6, 4]]) outline('building', 'Kageshwor', eight(40.8, 5.4, r), { from: a - 0.05, high: b, colour: 'white' }); outline('building', 'Kageshwor', eight(40.8, 5.4, 0.1), { from: 3.95, high: 4.4, colour: 'gold' });
mass('Kal Bhairav', 32.8, 12.6, 33.3, 14.5, 1.7, 'stone');
mass("Pratap Malla's column", 31.9, 19.3, 32.2, 19.6, 3.2, 'stone'); mass("Pratap Malla's column", 31.7, 19.1, 32.4, 19.8, STEP, 'stone'); mass("Pratap Malla's column", 31.8, 19.2, 32.3, 19.7, 3.5, 'gold', { from: 3.15 });
S.push({ kind: 'temple', x: 19.6, y: 20.6, w: 2.4, h: 2.4, name: 'Big bell', in: 'Big bell', colour: 'wood', steps: 1, tops: [1.35], open: true, turn: 38 });
name('Hanuman Dhoka', 26, 8, 40, 22.5);

// ---------------------------------------------------------------- the palace. North: brick, with the gate, and Degutale and Mohan Chowk on it
const p = 'Hanuman Dhoka palace', w: Colour = 'white';
range(p, 'x', 22.5, 25.5, 29.4, 50, [[42.6, 44.8]]); mass(p, 40, 11, 46, 22.5, ROOF); mass(p, 41.6, 13.4, 44.4, 16.6, 2.8, 'brick', { roof: 0.55, eave: 0.5 });
outline('building', p, [[26.6, 24], [29.4, 25.5], [26, 31.2], [23.2, 31.2]], { high: ROOF, colour: w });                                         // the slanting wing on the street
range(p, 'y', 29.4, 32.5, 25.5, 31.5, [[27.6, 29.8]]); range(p, 'y', 38, 41, 25.5, 37, [[27.4, 29.6]], w);                                        // Dakh Chowk, and through to Nasal
range(p, 'x', 31.5, 34, 26, 38, [[33.8, 36]], w); range(p, 'y', 30, 32.5, 34, 37, [[34.4, 36.6]], w); range(p, 'y', 23.2, 25.8, 31.2, 37, [[34.4, 36.6]], w);
range(p, 'x', 36.6, 40.6, 35, 45.6, [[42, 44.2]], w);                                                                                           // the south front, into Nasal at the tower's foot
range(p, 'x', 22, 24.5, 50, 59.4, [[53.6, 55.8]]); range(p, 'y', 50, 52.5, 24.5, 28.4, [[25.4, 27.6]]); range(p, 'y', 56.8, 59.4, 24.5, 28.4, []);        // Mul Chowk
range(p, 'x', 28.4, 33, 50, 59.4, [[53.4, 55.6]]); range(p, 'y', 50, 52.5, 33, 38, [[34, 36.2]]); range(p, 'y', 57.4, 60, 33, 38, []); range(p, 'x', 38, 41, 49, 60, [[54, 56.2]]); // Lohan Chowk: brick, as all is to the right of the tower
// (the front on the main street, from a photograph the owner gave: white up to the tower, with one more floor beside it, and a tiled eave along all of it)
mass(p, 41.8, 37.2, 45.4, 40.3, 2.75, w, { from: ROOF - 0.05, roof: 0.45, eave: 0.35 }); mass(p, 35.4, 40.55, 45.5, 40.95, ROOF + 0.03, 'roof', { from: ROOF - 0.15 }); mass(p, 49.5, 40.95, 60.3, 41.35, ROOF + 0.03, 'roof', { from: ROOF - 0.15 });
// Gaddi Baithak: a white front of columns, on two sides
{ const k = 'Gaddi Baithak'; mass(k, 25, 37, 35, 40.6, 2.5, w); mass(k, 24.4, 36.8, 35.2, 41.2, 2.85, w, { from: 2.3 }); mass(k, 24.4, 36.8, 35.2, 41.2, 0.25, 'stone');
  for (let i = 0; i < 8; i++) mass(k, 24.7 + i * 1.44, 40.72, 25 + i * 1.44, 41.02, 2.35, w); outline('building', k, [[27.6, 37.4], [32, 37.4], [32, 40.8], [27.6, 40.8]], { from: 2.8, high: 3.05, colour: w, roof: 0.4, eave: 0.2 }); }
// its towers: Basantapur's four roofs over the square, Kirtipur's dome, Degutale over the temples
S.push({ kind: 'temple', x: 45.6, y: 36.8, w: 3.8, h: 3.8, name: 'Basantapur tower', in: 'Basantapur tower', colour: 'brick', steps: 0, tops: [3.1, 1, 0.95, 0.95], taper: 0.92 });
// (the other three stand on the other corners of Lohan Chowk: Kirtipur's under its copper dome, Bhaktapur's an eight-sided pavilion, Lalitpur's two roofs at the end of the front on the main street)
{
  const k = 'Kirtipur tower', b = 'Bhaktapur tower', l = 'Lalitpur tower', X = 51.6, Y = 30.2;
  S.push({ kind: 'temple', x: X - 1.5, y: Y - 1.5, w: 3, h: 3, name: k, in: k, colour: 'brick', steps: 0, tops: [2.7] }); mass(k, X - 1.05, Y - 1.05, X + 1.05, Y + 1.05, 3.85, 'brick', { from: 3 });
  for (const [r, a, z] of [[1.4, 3.8, 4.1], [1.1, 4.05, 4.4], [0.65, 4.35, 4.65]]) mass(k, X - r, Y - r, X + r, Y + r, z, 'grey', { from: a });
  mass(b, 57.4, 29, 59.6, 31.2, 2.75, 'brick'); outline('building', b, eight(58.5, 30.1, 1.15), { from: 2.7, high: 3.45, colour: 'wood', roof: 0.6, eave: 0.5 });
  S.push({ kind: 'temple', x: 57.2, y: 38, w: 2.8, h: 2.8, name: l, in: l, colour: 'brick', steps: 0, tops: [2.6, 1], taper: 0.85 });
}
// Panch Mukhi Hanuman, at the north-east corner of Nasal Chowk: five round roofs, one over another
{ const k = 'Panch Mukhi Hanuman'; let z = 1.9; for (const r of [1.25, 1.05, 0.85, 0.65, 0.45]) { outline('building', k, eight(48.5, 24, r), { from: z - 0.1, high: z + 0.42, colour: 'brick', roof: 0.5, eave: 0.32 }); z += 0.55; } outline('building', k, eight(48.5, 24, 0.09), { from: z - 0.2, high: z + 0.5, colour: 'gold' }); }
S.push({ kind: 'temple', x: 31.6, y: 22.7, w: 2.6, h: 2.6, name: 'Degutale', in: 'Degutale', colour: 'brick', steps: 0, tops: [1.2, 0.8, 0.65], from: ROOF });
// Nasal Chowk: the platform kings were crowned on, in the middle, and posts to stand behind; and a stone in each small court
mass('Nasal Chowk', 43.8, 29.4, 47.2, 32.8, STEP, 'stone'); mass('Nasal Chowk', 44.3, 29.9, 46.7, 32.3, 2 * STEP, 'stone'); for (const [x, y] of [[43, 34.8], [48.4, 28.4], [48, 34.4]]) shrine('Nasal Chowk', x, y);
shrine(p, 54.7, 26.4); shrine(p, 55.2, 35.4); shrine(p, 35.4, 28.6);
stair(p, 41, 29.8, 1.2, 3, 3); stair(p, 57.2, 20.8, 2.2, 1.2, 2);
name('Nasal Chowk', 41, 25.5, 50, 36.6); name('Dakh Chowk', 32.5, 25.5, 38, 31.5); name('Mul Chowk', 52.5, 24.5, 56.8, 28.4); name('Lohan Chowk', 52.5, 33, 57.4, 38);

// ---------------------------------------------------------------- Taleju, high over it all: a hill of steps, a little shrine at each corner; and the garden before it
for (let i = 0; i < 6; i++) mass('Taleju', 48.2 + i * 0.5, 1.2 + i * 0.5, 59.4 - i * 0.5, 12.4 - i * 0.5, STEP * (i + 1), 'brick');
S.push({ kind: 'temple', x: 52, y: 5, w: 3.6, h: 3.6, name: 'Taleju', in: 'Taleju', colour: 'brick', steps: 0, tops: [1.8, 1.1, 0.9], from: STEP * 6, taper: 0.66 });
for (const [x, y] of [[49.8, 2.8], [57.8, 2.8], [49.8, 10.8], [57.8, 10.8]]) S.push({ kind: 'temple', x: x - 0.55, y: y - 0.55, w: 1.1, h: 1.1, in: 'Taleju', colour: 'brick', steps: 0, tops: [0.95, 0.45], from: STEP * 3, taper: 0.6 });
name('Taleju', 46.5, 0, 61, 13.6); name('Trishul garden', 46, 13.6, 61, 22); for (const [x, y] of [[48, 16], [59.4, 15.4], [51, 19.6], [56, 17.4]]) tree(x, y); shrine('Trishul garden', 53.4, 17);

// ---------------------------------------------------------------- Basantapur square: short and wide. Five kiosks in two rows, each facing a gap, so that a kiosk stops the shot whichever way
// one looks along it; the curio sellers' tables in straight lines between, low enough to walk over; Kumari's chariot by her house, and two rickshaws at Freak Street
{
  for (const [x, y, c] of [[29.6, 46.8, 'wood'], [38, 46.8, 'green'], [46.4, 46.8, 'wood'], [33.8, 52.8, 'green'], [42.2, 52.8, 'wood']] as [number, number, Colour][]) kiosk(x, y, c);
  for (const y of [48.8, 50.4]) for (const x of [28.2, 32, 40, 43.8]) table(x, y, 2.8);
  mass('Basantapur square', 37.2, 49.1, 38.7, 50.6, STEP, 'stone'); mass('Basantapur square', 37.6, 49.5, 38.3, 50.2, 1.3, 'white', { roof: 0.9, eave: 0.12 });
  mass("Kumari's chariot", 26.8, 53.8, 29.2, 55.2, 0.65, 'wood'); mass("Kumari's chariot", 27.5, 54, 28.5, 55, 1.35, 'gold', { roof: 0.8, eave: 0.25 }); for (const x of [44.2, 45.6]) mass('Rickshaws', x, 54.4, x + 0.8, 55.5, 0.75, 'green');
  name('Basantapur square', 26.2, 45, 49.6, 55.8);
}
{ const k = 'Kumari Ghar'; range(k, 'x', 44.8, 46.8, 18.8, 25.6, [[21.2, 23.4]]); range(k, 'x', 49.6, 51.6, 18.8, 25.6, []); range(k, 'y', 18.8, 20.6, 46.8, 49.6, []); range(k, 'y', 23.8, 25.6, 46.8, 49.6, [[47.1, 49.3]]); flat(k, 18.8, 44.8, 25.6, 51.6, 'cobble'); name(k, 20.6, 46.8, 23.8, 49.6);
  for (const [x, y, a, b] of [[18.8, 49.6, 6.8, 2], [18.8, 44.8, 2.4, 2]]) S.push({ kind: 'building', x: x + 0.15, y: y + 0.15, w: a - 0.3, h: b - 0.3, in: k, from: ROOF - 0.1, high: ROOF + 0.35, colour: 'brick', roof: 0.5, eave: 0.35 }); }

// ---------------------------------------------------------------- the town round it: bent lanes, and low houses along them, some with tiled roofs
const OX = 27, OY = 24, at = (...l: XY[]): XY[] => l.map(([x, y]) => [x + OX, y + OY]);
export const DURBAR = { size: [64, 57], shapes: S };
const TOWN: CityPlan = {
  name: 'Basantapur', size: [136, 126], edge: 12, rivers: [],
  streets: [
    { name: 'Round the outside', lanes: 2, loop: true, round: 16, at: at([-16, -15], [30, -19], [82, -13], [79, 30], [84, 70], [36, 75], [-14, 70], [-20, 26]) },
    { name: 'Makhan Tole', foot: 5, paved: 'stone', at: at([43.6, 4], [44.4, -2], [44, -8], [48, -18]) }, { name: 'Yatkha', foot: 3.4, at: at([10, 28], [11.4, 16], [9.6, 4], [12, -5], [10, -17]) },
    { name: 'Maru Tole', foot: 3.6, paved: 'stone', at: at([2, 39.4], [-7, 37], [-20, 39]) }, { name: 'Bhimsensthan', foot: 3.2, at: at([3, 49], [-5, 51.6], [-17, 54]) }, { name: 'Chikanmugal', foot: 3.2, at: at([7.4, 48], [8.4, 57], [6.6, 65], [9, 73]) },
    { name: 'Freak Street', foot: 3.6, paved: 'stone', at: at([48.2, 53], [50.6, 60], [53, 74]) }, { name: 'Jhochhen', foot: 3, at: at([31, 53], [30, 61], [29, 75]) },
    { name: 'New Road lane', foot: 4.2, paved: 'stone', at: at([58, 43], [68, 43], [81, 43]) }, { name: 'Taleju lane', foot: 3, at: at([62.8, 43], [62.8, 30], [62.6, 16], [63, 3], [57, -2.4], [44, -4]) }, { name: 'Trishul lane', foot: 3, at: at([60, 18], [70, 17.4], [80, 19]) },
  ],
  styles: { town: { ...KATHMANDU.styles.old, high: [1.9, 2.3, 2.7], wide: [3.2, 4.4], deep: 4.4, most: 250, long: 26, colours: ['house', 'white', 'brick', 'house', 'grey', 'white', 'brick'] } },
  districts: [{ name: 'Basantapur', style: 'town', area: at([-24, -24], [90, -24], [90, 80], [-24, 80]) }], rows: [], greens: [], names: {}, places: { Basantapur: [OX, OY] },
};

/** What there is to pick up (docs/LEVEL_DESIGN.md 3.8): plain guns in the quiet corners, health on the ways to the heart, the strong things apart. */
export const ITEMS: [x: number, y: number, type: number, up?: number][] = [
  [11, 20, Wp.SMG], [44.2, -5, Wp.Shotgun], [62.7, 12, Wp.Shotgun], [59.8, 20, Wp.SMG], [62.8, 34, Wp.SMG], [50.4, 59, Wp.Shotgun], [30.2, 59, Wp.SMG], [8.2, 55, Wp.Shotgun], [-4, 37.6, Wp.SMG], [-4, 51.2, Wp.SMG], [64, 43.8, Wp.Shotgun],
  [21.6, 25, PT.Health], [33.4, 9, PT.Health], [37, 26.6, PT.Health], [53.4, 25.4, PT.Health], [56.6, 37, PT.Health], [17.2, 35, PT.Health], [38, 54.4, PT.Health], [29, 34.8, PT.Health],
  [22.2, 48.2, Wp.Molotov], [33.6, 17, Wp.Electro], [57.6, 20, PT.Armor], [12.6, 40, Wp.Rocket], [53.4, 37, Wp.Flame], [51, 43, PT.Armor], [33.4, 35.5, Wp.Grenade],
];
/** Where people come back, and the way each looks. */
export const STARTS: [number, number, number][] = [[11.2, 14, 90], [43.8, -4, 90], [46.6, 12.6, 90], [61.6, 20, 180], [62.8, 26, 90], [62.8, 37, 90], [66, 43.8, 180], [50.4, 57, 270], [30.4, 57, 270], [28, 49.9, 0], [8.2, 53, 270], [-3, 51, 0], [-4, 37.4, 0], [8.4, 29.4, 0], [21, 18.6, 0], [34.4, 15, 90], [27.2, 35.6, 180], [33.6, 30.6, 0], [57, 34, 180], [36, 43, 0], [20.6, 34, 180], [30.4, 10.6, 0]];

/** A house's outline with every corner sharper than 65 degrees cut off square, a block or so back: no house comes to a blade. */
const blunt = (s: PlanShape) => {
  const q = s.pts!.map(([u, v]): XY => [u * s.w, v * s.h]), n = q.length, far = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]), to = (a: XY, b: XY, d: number): XY => { const t = Math.min(0.4, d / (far(a, b) || 1)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const out = q.flatMap((c, i): XY[] => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], l = far(a, c) * far(b, c); if (l < 0.04) return [c]; const cos = ((a[0] - c[0]) * (b[0] - c[0]) + (a[1] - c[1]) * (b[1] - c[1])) / l; return cos > 0.42 ? [to(c, a, 1.3), to(c, b, 1.3)] : [c]; });
  if (out.length === n) return; const xs = out.map(p => p[0]), ys = out.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  s.x += x; s.y += y; s.w = w; s.h = h; s.pts = out.map(([a, b]) => [(a - x) / w, (b - y) / h]);
};
/** The houses round about: none with a sharp corner, and near half with a tiled roof (which, by where each stands). */
export const tiled = (shapes: PlanShape[], where: string) => { for (const s of shapes) if (s.kind === 'building' && s.in?.startsWith(where) && s.pts) blunt(s);
  for (const s of shapes) if (s.kind === 'building' && s.in?.startsWith(where) && s.pts && s.pts.length < 7 && !s.from && (Math.round(s.x * 7 + s.y * 13) % 9) < 4) { s.roof = 0.5; s.eave = 0.22; s.high = Math.min(s.high ?? 2.3, 2.5); } return shapes; };
export const durbarPlan = () => {
  const { plan } = layCity(TOWN, { Basantapur: DURBAR } as unknown as Places), X = OX + TOWN.edge, Y = OY + TOWN.edge;
  tiled(plan.shapes, 'Basantapur block');
  // where the match ends, on the side of New Road: a line on the ground, which stops nobody (the owner: "just a line that shows up")
  plan.shapes.push({ id: 'edge', kind: 'building', x: 74 + X, y: 40.9 + Y, w: 0.25, h: 4.2, high: 0.1, colour: 'gold', in: 'Edge of the match' });
  plan.shapes = [...plan.shapes.filter(s => s.kind !== 'start'), ...STARTS.map(([x, y, turn], i): PlanShape => ({ id: `s${i}`, kind: 'start', x: x + X, y: y + Y, w: 0, h: 0, turn }))]; plan.spots = ITEMS.map(([x, y, type]) => ({ x: x + X, y: y + Y, type })); return plan;
};
export const durbar: Recipe = {
  id: 'durbar', title: 'Basantapur: deathmatch (blocks)', status: 'workshop', players: [4, 10],
  about: 'The old palace square after the real one, tidied, in plain blocks: open streets, temples on their steps, the palace courts, and a wide square with kiosks.',
  build: () => {
    const map = buildPlan(durbarPlan()), X = OX + TOWN.edge, Y = OY + TOWN.edge;
    for (const s of map.spots) s.secs = s.type === Wp.Rocket ? 45 : [Wp.SMG, Wp.Shotgun, PT.Health].includes(s.type as number) ? 22 : 37;
    map.power = { x: 45.5 + X, y: 31.1 + Y, z: 3.66, name: 'Nasal Chowk', kinds: [PT.Double], every: 115, first: 60 }; return map;
  },
};
