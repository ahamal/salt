// Basantapur, Kathmandu's old palace square, laid out to be fought in (docs/BASANTAPUR.md says why each part is as it is). One description, used twice: it stands in the
// city as one of its places (kathmandu.ts), and by itself, with a road round it, as a map for a deathmatch.
//
// It is shut in, as the real one is. A closed row of houses stands all round, and inside it the palace is closed too: nowhere is walked past, everything is walked
// INTO, by a doorway under a building. No two doorways face each other across a court, so nobody sees or shoots straight through.
//
//        The Kot   |  Hanuman Dhoka, the temples   |  Taleju            two loops cross in Nasal Chowk, the heart:
//        Maru      |  Dakh | NASAL CHOWK | Mul     |  garden            west  Nasal, Dakh, Maru, Basantapur square
//        Kumari    |  Basantapur square  | Lohan   |  lane              east  Nasal, Mul, the garden lane, Lohan
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type Colour, type PlanShape, type Surface } from '../src/map/plan';
import { PT, Wp } from '../src/sim/data/weapons';

type Shape = Omit<PlanShape, 'id'>;
const S: Shape[] = [], W = 64, H = 57;
/** The palace's roofs: low enough to step off without harm, all of one height, and joined. A doorway: how high one walks under. */
const ROOF = 2.2, DOOR = 1.4;
/** A block by its edges. */
const mass = (where: string, x0: number, y0: number, x1: number, y1: number, high: number, colour: Colour = 'brick', from?: number, more: Partial<Shape> = {}) => S.push({ kind: 'building', x: x0, y: y0, w: +(x1 - x0).toFixed(3), h: +(y1 - y0).toFixed(3), in: where, high, colour, ...(from ? { from } : {}), ...more });
/** A long building lying east and west ('x') or north and south ('y') between two lines, with doorways through it: where each begins and ends. */
const range = (where: string, run: 'x' | 'y', a: number, b: number, from: number, to: number, doors: [number, number][], high = ROOF, colour: Colour = 'brick') => {
  const put = (p: number, q: number, under?: number) => { if (q - p > 0.01) { if (run === 'x') mass(where, p, a, q, b, high, colour, under); else mass(where, a, p, b, q, high, colour, under); } }; let at = from;
  for (const [p, q] of doors) { put(at, p); put(p, q, DOOR); at = q; } put(at, to);
};
/** A closed row of houses, about four blocks to each, the doorways going under one of them. */
const row = (where: string, run: 'x' | 'y', a: number, b: number, from: number, to: number, doors: [number, number][], k = 0) => {
  const C: Colour[] = ['house', 'grey', 'house', 'white', 'grey'], put = (p: number, q: number, under?: number) => { const c = C[k % 5], h = [3, 4, 3.4, 3, 3.7][k++ % 5]; if (run === 'x') mass(where, p, a, q, b, h, c, under); else mass(where, a, p, b, q, h, c, under); };
  let at = from; const plain = (to_: number) => { const n = Math.max(1, Math.round((to_ - at) / 4.2)), l = (to_ - at) / n; if (to_ - at > 0.05) for (let i = 0; i < n; i++) put(at + l * i, at + l * (i + 1)); at = to_; };
  for (const [p, q] of doors) { plain(p); put(p, q, DOOR); at = q; } plain(to);
};
const stair = (where: string, x: number, y: number, w: number, h: number, dir: number, high = ROOF, from = 0) => S.push({ kind: 'stairs', x, y, w, h, in: where, dir, high, ...(from ? { from } : {}) });
const temple = (name: string, x: number, y: number, half: number, steps: number, tops: number[], more: Partial<Shape> = {}) => { const r = +(half + 0.55 + (steps - 1) * 0.36).toFixed(3); S.push({ kind: 'temple', x: +(x - r).toFixed(3), y: +(y - r).toFixed(3), w: 2 * r, h: 2 * r, name, in: name, colour: 'brick', steps, tops, ...more }); };
let layer = 0; const floor = (where: string, x0: number, y0: number, x1: number, y1: number, surface: Surface) => S.push({ kind: 'square', x: x0, y: y0, w: x1 - x0, h: y1 - y0, pts: [[0, 0], [1, 0], [1, 1], [0, 1]], in: where, surface, layer: ++layer });
const name = (n: string, x0: number, y0: number, x1: number, y1: number) => S.push({ kind: 'place', x: x0, y: y0, w: x1 - x0, h: y1 - y0, name: n, in: n, fight: true });
/** Something to stand behind: a curio seller's table heaped up, too high to step on. */
const stall = (x: number, y: number, w: number, h: number) => mass('Basantapur square', x, y, x + w, y + h, 1.1, 'wood');

// ---------------------------------------------------------------- the ground: each place its own, so that one knows where one is
floor('Basantapur', 0, 0, W, H, 'stone'); floor('Basantapur square', 23, 43, 59.5, 53, 'brick'); floor('Nasal Chowk', 33.5, 25, 46, 40, 'brick'); floor('Dakh Chowk', 25, 25, 31, 34, 'cobble'); floor('The Kot', 13, 2, 22, 10, 'brick');
floor('Mul Chowk', 48.5, 25, 55.5, 31, 'cobble'); floor('Lohan Chowk', 48.5, 34, 55.5, 40, 'cobble'); floor('Kumari Ghar', 12.5, 48.5, 21, 55, 'cobble'); floor('Taleju', 45.5, 1, 59.5, 15, 'brick'); S.push({ kind: 'grass', x: 45.5, y: 16, w: 14, h: 6, in: 'Trishul Chowk', layer: ++layer }, { kind: 'grass', x: 57.5, y: 22, w: 2, h: 19, in: 'Garden lane', layer: ++layer });

// ---------------------------------------------------------------- the closed row all round, and the doorways through it from the city
row('Yatkha houses', 'y', 0, 4.5, 0, H, [[17.6, 19.8], [48, 50.2]]);
row('North houses', 'x', 0, 4, 4.5, 11, [[6.6, 8.8]], 1); row('Makhan houses', 'x', 0, 4, 24, 45.5, [[35, 37.2]], 2); range('Taleju wall', 'x', 0, 1, 45.5, 59.5, [[56.6, 58.8]], 2);
row('East houses', 'y', 59.5, W, 0, H, [[17, 19.2], [47, 49.2]], 3);
row('South houses', 'x', 53, H, 4.5, 10.5, [], 1); row('South houses', 'x', 53, H, 23, 59.5, [[27, 29.2], [50, 52.2]], 2);

// ---------------------------------------------------------------- the Kot, the armoury yard: a gate, a passage, a gallery that looks down on it, and the roofs
{
  const k = 'The Kot'; mass(k, 11, 0, 24, 2, 3); mass(k, 11, 2, 13, 7, 3); mass(k, 11, 7, 13, 9, 3, 'brick', DOOR); mass(k, 11, 9, 13, 12, 3); mass(k, 22, 2, 24, 12, 3);
  mass(k, 13, 10, 16.4, 12, 1.75); mass(k, 18.6, 10, 22, 12, 1.75); mass(k, 16.4, 10, 18.6, 12, 1.75, 'brick', 1.25);
  mass(k, 13, 2, 22, 3.2, 1.5); stair(k, 13, 3.2, 1.2, 2.8, 3, 1.5); name(k, 13, 2, 22, 10); mass(k, 17, 6.4, 18.6, 7.4, 1.1, 'stone');
}
// the lane north of Maru: from the north door, past the Kot's back passage, and through a doorway into Maru
range('Yatkha gate', 'x', 11, 13, 4.5, 11, [[7.4, 9.6]]);

// ---------------------------------------------------------------- Hanuman Dhoka, the temples before the palace gate: fighting round corners. Shut off from Maru by a wing with one doorway
range('Temple wing', 'y', 22, 24.5, 12, 22, [[15.4, 17.6]]);
temple('Krishna', 28, 8, 0.95, 2, [1.35, 0.85, 0.7]); temple('Kageshwor', 40.5, 7.4, 0.9, 2, [1.3, 0.85]); temple('Jagannath', 34.4, 11, 1.15, 3, [1.5, 1]); temple('Indrapur', 28.2, 14.6, 0.85, 2, [1.3, 0.8]); temple('Gopinath', 40.8, 15.8, 0.9, 2, [1.3, 0.85, 0.7]); temple('Saraswati', 33.6, 18, 0.75, 1, [1.3, 0.8]);
mass('Great drums', 33.4, 5.4, 35.4, 6.4, 1.4, 'wood'); mass('Kal Bhairav', 29.4, 19.2, 31.3, 19.7, 1.8, 'stone'); mass("Pratap Malla's column", 39.6, 19.4, 39.84, 19.64, 3.4, 'stone'); name('Hanuman Dhoka', 24.5, 4, 44.5, 22);

// ---------------------------------------------------------------- Maru: the stepped temples in a line, and the Kasthamandap to run through
for (const [i, [a, b]] of [[5.5, 4.2], [4.8, 3.5], [4.1, 2.8]].entries()) mass('Shiva-Parvati', 13 - a, 23.5 - b, 13 + a, 23.5 + b, 0.328 * (i + 1), 'stone');
mass('Shiva-Parvati', 9.5, 21.3, 16.5, 24, 3.2); mass('Shiva-Parvati', 9.1, 20.9, 16.9, 24.4, 3.45, 'roof', 3.2);
temple('Maju Dega', 14.6, 33, 1.15, 5, [1.4, 0.9, 0.75]); temple('Trailokya Mohan', 17.6, 40, 0.95, 3, [1.35, 0.85, 0.7]); mass('Garuda', 14.3, 39.8, 14.8, 40.3, 0.9, 'stone');
S.push({ kind: 'temple', x: 5.6, y: 37, w: 7.1, h: 7.1, name: 'Kasthamandap', in: 'Kasthamandap', colour: 'wood', steps: 1, tops: [1.55, 1.7, 1.2], open: true }); mass('Maru', 6, 30, 7.6, 31, 1.1, 'stone');
name('Maru', 4.5, 13, 22, 46.5);

// ---------------------------------------------------------------- Kumari Ghar: her court, with a door to each side
{ const k = 'Kumari Ghar', w: Colour = 'white'; range(k, 'x', 46.5, 48.5, 10.5, 23, [[17.4, 19.6]], ROOF, w); range(k, 'y', 10.5, 12.5, 48.5, 55, [[51.6, 53.8]], ROOF, w); range(k, 'y', 21, 23, 48.5, 55, [[49.4, 51.6]], ROOF, w); mass(k, 10.5, 55, 23, H, ROOF, w); mass(k, 16.3, 51.4, 17.3, 52.4, 1.1, 'stone'); name(k, 12.5, 48.5, 21, 55); }
range('Rest house', 'x', 45.4, 46.5, 4.5, 10.5, [[6.4, 8.6]], ROOF, 'house');

// ---------------------------------------------------------------- the palace: every side of it shut, and doorways in
{
  const p = 'Hanuman Dhoka palace';
  range(p, 'x', 22, 25, 22, 57.5, [[27, 29.2], [36.4, 38.6], [51, 53.2]]);                       // the north front: into Dakh; the golden gate; into Mul
  range(p, 'y', 22, 25, 25, 38, [[30.2, 32.4]]); range(p, 'x', 34, 38, 25, 31, []);               // the west front, into Dakh from Maru
  range(p, 'y', 31, 33.5, 25, 40, [[26.4, 28.6]]);                                                // Dakh to Nasal
  range(p, 'y', 46, 48.5, 25, 40, [[29.4, 31], [36.6, 38.8]]);                                    // Nasal to Mul, and to Lohan
  range(p, 'x', 31, 34, 48.5, 55.5, [[53, 55.2]]);                                                // Mul to Lohan
  range(p, 'y', 55.5, 57.5, 25, 40, [[26, 28.2], [35, 37.2]]);                                    // Mul and Lohan to the garden lane
  range('Gaddi Baithak', 'x', 38, 43, 21, 31, [], 2.8, 'white'); range(p, 'x', 40, 43, 31, 46.5, [[41.6, 43.8]]); range(p, 'x', 40, 43, 49.5, 57.5, [[50.4, 52.6]]);   // the south front, into Nasal at the tower's foot, and into Lohan
  range('Garden gate', 'x', 41, 43, 57.5, 59.5, [[57.5, 59.5]]);
  range('Maru gate', 'y', 21, 23, 43, 46.5, [[43.6, 45.8]]);                                      // from Maru to the square
  S.push({ kind: 'temple', x: 46.5, y: 40, w: 3, h: 3, name: 'Basantapur tower', in: 'Basantapur tower', colour: 'brick', steps: 0, tops: [4, 1.2, 1.05, 0.9] });
  S.push({ kind: 'temple', x: 32.2, y: 22.55, w: 1.9, h: 1.9, name: 'Degutale', in: 'Degutale', colour: 'brick', steps: 0, tops: [1.3, 0.85, 0.7], from: ROOF });
  // Nasal Chowk: the platform kings were crowned on, in the middle and open to all sides; and four posts to stand behind, none in line with a door
  mass('Nasal Chowk', 38, 30.6, 41.8, 34.4, 0.328, 'stone'); mass('Nasal Chowk', 38.5, 31.1, 41.3, 33.9, 0.656, 'stone');
  for (const [x, y] of [[36, 28.6], [43.2, 27.6], [42.8, 37], [36.2, 37.4]]) mass('Nasal Chowk', x - 0.6, y - 0.6, x + 0.6, y + 0.6, 1.1, 'stone');
  mass('Mul Chowk', 51.4, 27.4, 52.6, 28.6, 1.1, 'stone'); mass('Lohan Chowk', 51.6, 36.4, 52.8, 37.6, 1.1, 'stone'); mass('Dakh Chowk', 27.6, 29, 28.6, 30, 1.1, 'stone');
  // up to the roofs: from Nasal, from before Taleju, from the square
  stair(p, 33.5, 33, 1.2, 3, 1); mass(p, 33.5, 36, 34.7, 37.2, ROOF, 'stone'); stair(p, 54, 20.8, 2.4, 1.2, 0); mass(p, 56.4, 20.8, 57.5, 22, ROOF, 'stone'); stair(p, 34, 43, 3, 1.2, 0); mass(p, 37, 43, 38.2, 44.2, ROOF, 'stone');
  name('Nasal Chowk', 33.5, 25, 46, 40); name('Dakh Chowk', 25, 25, 31, 34); name('Mul Chowk', 48.5, 25, 55.5, 31); name('Lohan Chowk', 48.5, 34, 55.5, 40);
}

// ---------------------------------------------------------------- Taleju on her terraces in a walled court, and Trishul Chowk before it
range('Taleju wall', 'y', 44.5, 45.5, 4, 22, [[9.4, 11.6], [17.6, 19.8]]); range('Taleju wall', 'x', 15, 16, 45.5, 59.5, [[47.2, 49.4]]); temple('Taleju', 52.6, 8, 1.35, 7, [1.6, 1.1, 0.95]); name('Taleju', 45.5, 1, 59.5, 15);
mass('Trishul Chowk', 51, 18.2, 52.2, 19.4, 1.1, 'stone'); name('Trishul Chowk', 45.5, 16, 59.5, 22);

// ---------------------------------------------------------------- Basantapur square: the one open floor. Tables enough to cross it by, never in a line
for (const [x, y, w, h] of [[26.4, 46, 2.4, 1], [32, 49.4, 1, 2.4], [40.6, 47, 2.4, 1], [46.6, 50, 1, 2], [49, 45.6, 2.4, 1], [55, 49.6, 1.2, 1.6]]) stall(x, y, w, h);
mass('Square shrine', 36.4, 47, 37.9, 48.5, 0.328, 'stone'); mass('Square shrine', 36.85, 47.45, 37.45, 48.05, 1.4, 'white'); name('Basantapur square', 23, 43, 59.5, 53);

/** As the city takes its places: the shapes, measured from the north-west corner. */
export const DURBAR = { size: [W, H], shapes: S };

/** What there is to pick up, by the rules (docs/LEVEL_DESIGN.md 3.8): plain guns in the quiet corners, health on the ways to the heart, one strong thing to each side and never two on a screen. */
const ITEMS: [x: number, y: number, type: number, up?: number][] = [
  [8, 6, Wp.SMG], [15, 7, Wp.Shotgun], [27, 5.6, Wp.SMG], [43, 5.4, Wp.Shotgun], [47, 3, Wp.SMG], [58, 20.6, Wp.Shotgun], [58.5, 32, Wp.SMG], [57.6, 51.6, Wp.SMG], [25, 51.6, Wp.Shotgun], [7.4, 51, Wp.SMG], [6, 27, Wp.Shotgun], [19.6, 53.4, Wp.SMG],
  [9.4, 15, PT.Health], [31, 9, PT.Health], [28, 33, PT.Health], [54.4, 25.8, PT.Health], [54.6, 39.2, PT.Health], [18.6, 36.6, PT.Health], [44, 51.4, PT.Health],
  [17, 2.6, Wp.Grenade, 1.5], [37.6, 14.4, Wp.Electro], [52.6, 13.6, PT.Armor], [20, 29, Wp.Rocket], [50, 39.2, Wp.Flame], [30, 45, PT.Armor], [14, 49.4, Wp.Molotov],
];
/** Where people come back: with a wall behind, out of sight of each other, a gun close by; none in the heart. And the way each looks. */
const STARTS: [number, number, number][] = [[6, 5, 90], [9.8, 9.6, 90], [20.6, 9, 180], [14.2, 8.6, 0], [26, 11, 0], [43.4, 9, 180], [31, 5, 90], [46.6, 13.6, 270], [58.6, 13.8, 180], [47, 20.8, 0], [58.6, 27, 90], [58.4, 45, 180], [48.4, 52, 0], [34.6, 52, 180], [24.6, 45, 90], [6, 47.6, 90], [9.4, 52, 270], [13.4, 54, 0], [5.6, 34.6, 0], [20.8, 14.4, 180], [6, 21.6, 0], [20.6, 38, 180]];

export const durbar: Recipe = {
  id: 'durbar', title: 'Basantapur: deathmatch (blocks)', status: 'workshop', players: [4, 8],
  about: 'The old palace square as a level for a deathmatch, in plain blocks: shut in all round, courts joined by doorways, and no cars inside.',
  build: () => {
    const M = 11, w = W + 2 * M, h = H + 2 * M, at = (s: Shape, i: number) => ({ ...s, id: `d${i}`, x: s.x + M, y: s.y + M }) as PlanShape, road: PlanShape = { id: 'ring', kind: 'road', x: 0, y: 0, w: 1, h: 1, name: 'Round the outside', lanes: 2, loop: true };
    const a = 7, b = 7, c = 9; Object.assign(road, { x: a, y: b, w: w - 2 * a, h: h - 2 * b }); const X = road.w, Y = road.h, line: [number, number][] = [[c, 0], [X / 2, 0], [X - c, 0], [X, c], [X, Y / 2], [X, Y - c], [X - c, Y], [X / 2, Y], [c, Y], [0, Y - c], [0, Y / 2], [0, c]]; road.pts = line.map(([x, y]) => [x / X, y / Y]);
    const ground: PlanShape = { id: 'paved', kind: 'square', x: 4, y: 4, w: w - 8, h: h - 8, surface: 'paving', layer: -1 };
    const map = buildPlan({ name: 'Basantapur', size: [w, h], shapes: [ground, road, ...S.map(at), ...STARTS.map(([x, y, turn], i): PlanShape => ({ id: `s${i}`, kind: 'start', x: x + M, y: y + M, w: 0, h: 0, turn }))], spots: ITEMS.map(([x, y, type]) => ({ x: x + M, y: y + M, type })) });
    // (the plain things come back sooner than the strong ones, out of step with the one in the middle)
    for (const s of map.spots) s.secs = s.type === Wp.Rocket ? 45 : [Wp.SMG, Wp.Shotgun, PT.Health].includes(s.type as number) ? 22 : 37;
    ITEMS.forEach(([, , , up], i) => { if (up) map.spots[i].z += up; });
    map.power = { x: 39.9 + M, y: 32.5 + M, z: 3.66, name: 'Nasal Chowk', kinds: [PT.Double], every: 115, first: 60 }; return map;
  },
};
