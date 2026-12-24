// Basantapur: the whole of Kathmandu's old palace square, in PLAIN BLOCKS, for settling its plan before anything is drawn (docs/BASANTAPUR.md).
// Open it with ?map=basantapur&view=1, or in the lab. Only the Kasthamandap, which was done before, is drawn as it will be.
//
// The places lie about each other as they do in Kathmandu, but set straight and thinned out: everything is square to the map, the temples that matter
// stand in lines and the small ones are left out, houses are joined in rows and only along the outer edge. Places are given as (u, v), HALF blocks east and south of the middle of the palace's west court, so that an even number is the edge of a block.
//
//   north-west  the Kot, the armoury yard            north  the temples before the palace gate, and the street to Makhan
//   west        Maru: the Kasthamandap, Maju Dega    middle  the palace: its west court, Nasal Chowk, Lohan Chowk, Mul Chowk
//   south       Basantapur square, Kumari Ghar       east   Taleju on its terraces, and the palace garden
//   south-east  New Road running east from the square to its gate, Freak Street running south, and the yard between them
import type { Recipe } from '../src/map/recipe';
import { Mat, TOP_PLANE } from '../src/sim/world';
import { City, type Rect } from '../src/map/city';
import { mandap } from '../src/map/mandap';
import { tidy } from '../src/map/tidy';

const W = 108, H = 96, G = 3, LV = 20, OX = 41, OY = 40, deg = (d: number) => (d * Math.PI) / 180;
/** Blocks to one step of (u, v). */
export const K = 0.5;
/** Where (0, 0) is on the map. */
export const ORIGIN = { x: OX, y: OY };
/** What is where: its name, its place, and how high over the street to write it. The main ones first. (The lab writes them.) */
export const PLACES: [name: string, u: number, v: number, up: number][] = [
  ['Basantapur square', 10, 37, 0.5], ['Gaddi Baithak', -5, 20, 3.8], ['Basantapur tower', 30, 20.4, 10], ['Nasal Chowk', 25.4, -2, 0.5], ['Lohan Chowk', 42, 14, 0.5], ['Mul Chowk', 40, -8, 0.5], ['Dakh Chowk', 8, 1, 0.5],
  ['West court', -8, 2, 0.5], ['Golden gate', 17, -12, 1.8], ['The Kot', -25, -44, 0.5], ['Taleju', 42, -44, 8.6], ['Maju Dega', -34, 10, 6.8], ['Shiva-Parvati', -34, -11, 4.6], ['Trailokya Mohan', -30, 24, 6],
  ['Kasthamandap', -49, 27, 7.8], ['Kumari Ghar', -26, 42, 1.5], ['Palace garden', 55, 4, 0.5], ['Degutale', -1, -8, 8.6], ['Jagannath', 8, -31, 5.4], ['Gopinath', 8, -19.5, 5.2], ['Kageshwor', 8, -43, 4.6], ['Indrapur', -4, -34, 4.4], ['Saraswati', -10, -19, 4], ['Krishna', -20, -26, 4.8], 
  ['Kal Bhairav', -2, -25, 1.8], ["Pratap Malla's column", -2, -18, 3.7], ['Great bell', -20, -13.6, 1.9], ['Great drums', -2, -43, 1.8], ['Panch Mukhi Hanuman', 32.4, -13.6, 7.6],
  ['Kirtipur tower', 36, 5, 6.5], ['Bhaktapur tower', 47.6, 4.4, 5.7], ['Lalitpur tower', 47.6, 21.6, 5.8], ['Mohan and Sundari Chowk (shut)', 23, -26, 3.2], ['Trishul Chowk', 42, -23, 0.5], ['Garuda', -36.6, 24, 1.3], ['Laxmi Narayan rest house', -43, 49, 2.8],
  ['Simha rest house', -56, 49, 2.8], ['Freak Street', 39, 64, 0.5], ['New Road', 88, 36, 0.5], ['New Road gate', 106, 36, 4.6], ['Back yard', 76, 68, 0.5], ['to Makhan and Indra Chowk', 11, -53, 0.5], ['Yatkha road', -44, -36, 0.5], ['to Maru Tole', -58, 15, 0.5],
];
/** A step anybody walks up without jumping. */
const STEP = 0.328125;
/** The joined houses, only along the outer edge and the two streets: which way each runs ('x' east, 'y' south), its two long sides, where it begins, how long each house is along it, and their storeys. */
const ROWS: [run: 'x' | 'y', side0: number, side1: number, from: number, lengths: number[], storeys: number[], mat?: number][] = [
  ['y', -60, -50, -58, [10, 8, 8, 8], [3, 4, 3, 3]], ['y', -60, -50, -20, [8, 8, 8, 8], [3, 3, 4, 3]],      // west, along the Yatkha road, with one alley
  ['x', 46, 52, -10, [8, 8, 8, 8, 7, 7], [3, 3, 3, 4, 3, 3]],                                               // south of the square
  ['y', 14, 26, 52, [7, 7], [3, 3]], ['y', 26, 36, 52, [7, 7], [3, 4]], ['y', 14, 26, 72, [9, 9], [3, 3]], ['y', 26, 36, 72, [9, 9], [3, 3]],      // Freak Street, west side, back to back with the road behind
  ['y', 42, 52, 56, [10], [3]], ['y', 42, 52, 72, [9, 9], [4, 3]],                                          // and its east side; a lane crosses it
  ['x', 16, 28, 80, [8, 8, 8, 8], [4, 5, 4, 5], Mat.Whitewash], ['x', 44, 56, 42, [9, 8, 9], [2, 2, 2], Mat.Whitewash], ['x', 44, 56, 74, [10, 9, 9, 10], [2, 2, 2, 2], Mat.Whitewash],   // New Road, white: north side, south side, which is low so that it does not hide the street
  ['y', 102, 112, 56, [8, 8, 9, 9], [3, 4, 3, 3]], ['x', 80, 90, 52, [13, 13], [3, 3]], ['x', 80, 90, 84, [9, 9], [3, 3]],     // the far sides of the yard
  ['y', 60, 68, -58, [10, 8, 8, 8, 8, 8, 8, 8, 8, 8], [3, 4, 3, 3, 3, 4, 3, 3, 4, 3]],                      // east
  ['x', -58, -50, -12, [10, 10], [3, 3]], ['x', -58, -50, 14, [7, 7], [3, 3]],                              // north, either side of the way to Makhan
];

export const basantapur: Recipe = {
  id: 'basantapur',
  title: 'Basantapur (blocks)',
  status: 'workshop',
  about: 'The old palace square of Kathmandu in plain blocks: its plan, to be approved before anything is drawn.',
  players: [4, 12],
  build: () => {
    const c = new City(W, H, LV, 23, G), { w } = c;
    for (const f of ['roofRamps', 'planks', 'ladders', 'parapets']) (c as unknown as Record<string, () => void>)[f] = () => {};
    const R = (u0: number, v0: number, u1: number, v1: number): Rect => ({ x0: Math.round(OX + u0 * K), y0: Math.round(OY + v0 * K), x1: Math.round(OX + u1 * K) - 1, y1: Math.round(OY + v1 * K) - 1 });
    /** A plain block by its edges, from height z0 over the street to z1. */
    const mass = (u0: number, v0: number, u1: number, v1: number, z1: number, mat: number = Mat.Brick, z0 = 0, tint = 0, small = false) => w.addSolid({ px: [u0, u1, u1, u0].map(u => OX + u * K), py: [v0, v0, v1, v1].map(v => OY + v * K), z0: G + z0, z1: G + z1, mat, tint, ...(small ? { roof: true } : {}) });
    /** A square one round its middle, `r` BLOCKS to each side. */
    const post = (u: number, v: number, r: number, z0: number, z1: number, mat: number, small = true) => mass(u - r / K, v - r / K, u + r / K, v + r / K, z1, mat, z0, 0, small);
    /** A stair: the middle of its foot, the way it climbs (0 east, 1 south, 2 west, 3 north), its length and width in blocks, from what height to what. */
    const stair = (u: number, v: number, dir: number, len: number, wide: number, z0: number, z1: number) => {
      const a = [1, 0, -1, 0][dir], b = [0, 1, 0, -1][dir], x = OX + u * K, y = OY + v * K, s = wide / 2, g = (z1 - z0) / len;
      w.addSolid({ px: [x + b * s, x + a * len + b * s, x + a * len - b * s, x - b * s], py: [y - a * s, y + b * len - a * s, y + b * len + a * s, y + a * s], z0: G, z1: G + z0, top: TOP_PLANE, a: a * g, b: b * g, cx: x, cy: y, mat: Mat.Stairs });
    };
    /** A hipped roof over a square, in blocks: how far it reaches, the height of its edge, how wide it is at the top and how high. */
    const roof = (u: number, v: number, eave: number, lip: number, inn: number, top: number) => {
      for (let q = 0; q < 4; q++) {
        const a = [1, 0, -1, 0][q], b = [0, 1, 0, -1][q], P = (s: number, d: number) => [OX + u * K + a * s + b * d, OY + v * K + b * s - a * d], g = (top - lip) / (eave - inn), [cx, cy] = P(0, -eave), p = [P(-eave, -eave), P(eave, -eave), P(inn, -inn), P(-inn, -inn)];
        w.addSolid({ px: p.map(k => k[0]), py: p.map(k => k[1]), z0: G + lip, z1: G + lip, top: TOP_PLANE, a: b * g, b: -a * g, cx, cy, mat: Mat.Tile, roof: true });
      }
    };
    /**
     * A tiered temple: `n` steps, each a step up and `tread` deep, that anybody can climb on any side; a body `half` out from its middle; and as many roofs as `tops`
     * has storeys, each so many blocks high and narrower than the last. `foot`: the height it starts from. (All in blocks but its place.)
     */
    const temple = (u: number, v: number, n: number, half: number, tops: number[], foot = 0) => {
      for (let i = 0; i < n; i++) post(u, v, half + 0.55 + (n - 1 - i) * 0.36, 0, foot + (i + 1) * STEP, Mat.Stone, false);
      let z = foot + n * STEP, r = half;
      tops.forEach((high, i) => { const next = i === tops.length - 1 ? 0.15 : r * 0.68, lip = z + high, eave = r + (i ? 0.45 : 0.6), top = lip + (eave - next) * 0.55; post(u, v, r, Math.max(0, z - 0.6), lip + 0.05, Mat.Brick); roof(u, v, eave, lip, next, top); z = top; r = next; });
      post(u, v, 0.09, z - 0.2, z + 0.5, Mat.Gilt);
    };
    const palace = 3, white = 3.4;
    /** A room over a passage: open to walk through below. */
    const over = (u0: number, v0: number, u1: number, v1: number, mat: number = Mat.Brick) => mass(u0, v0, u1, v1, palace, mat, 1.25);
    /** A small square tower on the palace roof. */
    const turret = (u: number, v: number, half: number, lip: number, top: number) => { post(u, v, half, palace, lip, Mat.Brick); roof(u, v, half + 0.45, lip, 0.2, top); };

    // ---------------------------------------------------------------- land, and a road round the outside that stands for the rest of the city
    c.land({ x0: 4, y0: 4, x1: 80, y1: 71 }); c.land({ x0: 41, y0: 46, x1: W - 5, y1: H - 5 });
    c.street('x', 6, 6, 79); c.street('y', 6, 6, 70); c.street('x', 67, 6, 46); c.street('y', 43, 67, 89); c.street('x', 86, 43, 101); c.street('y', 98, 56, 89); c.street('y', 76, 6, 59);
    c.street('x', 56, 76, 101);                                                               // New Road: it comes in from the east as far as the square, where it bends north into the road there
    c.afterRoads();
    c.walk({ x0: 11, y0: 11, x1: 74, y1: 65 }, Mat.Stone); c.walk({ x0: 48, y0: 62, x1: 96, y1: 84 }, Mat.Stone); c.walk(R(36, 46, 42, 90), Mat.Cobble);
    c.walk({ x0: 75, y0: 54, x1: 96, y1: 55 }); c.walk({ x0: 75, y0: 60, x1: 96, y1: 61 });      // New Road's wide pavements
    c.walk(R(-14, 28, 60, 44), Mat.Brick); c.walk(R(-14, 42, 40, 46), Mat.Brick); c.walk(R(-34, 36, -18, 49), Mat.Cobble);                                                    // Basantapur square
    c.walk(R(20, -14, 30, 28), Mat.Cobble); c.walk(R(2, -4, 14, 6), Mat.Cobble); c.walk(R(-14, -6, -2, 10), Mat.Cobble);   // Nasal Chowk, Dakh Chowk, the west court
    c.walk(R(-34, -54, -16, -38), Mat.Brick);                                                 // the Kot
    c.walk(R(50, -16, 60, 24), Mat.Grass); c.walk(R(30, -30, 60, -16), Mat.Grass);            // the garden, and Trishul Chowk before Taleju

    // ---------------------------------------------------------------- the houses
    for (const [run, a, b, from, lengths, storeys, mat = Mat.Wall] of ROWS) { let at = from; lengths.forEach((l, i) => { const tint = [8, 3][i % 2]; if (run === 'x') mass(at, a, at + l, b, storeys[i], mat, 0, tint); else mass(a, at, b, at + l, storeys[i], mat, 0, tint); at += l; }); }
    stair(2, 44.8, 0, 3.5, 1.2, 0, 3); mass(9, 43.6, 13, 46, 3, Mat.Stairs);                      // up to the roofs of the south row
    mass(105, 30, 107, 31.6, 4.4, Mat.Whitewash); mass(105, 40.4, 107, 42, 4.4, Mat.Whitewash); mass(105, 31.6, 107, 40.4, 4.4, Mat.Whitewash, 3.2);   // New Road gate, over the road

    // ---------------------------------------------------------------- Maru: the Kasthamandap, and in one line north to south Shiva-Parvati, Maju Dega, Trailokya Mohan
    mandap(c, OX - 49 * K, OY + 27 * K, 0.7);
    mass(-60, 46, -52, 52, 2.4); mass(-48, 46, -38, 52, 2.4);                                                 // Simha rest house; Laxmi Narayan rest house, joined to Kumari Ghar
    for (const [i, [a, b]] of [[11, 8.4], [9.6, 7], [8.2, 5.6]].entries()) mass(-34 - a, -11 - b, -34 + a, -11 + b, STEP * (i + 1), Mat.Stone);   // Shiva-Parvati: a long house on a great terrace, open before it
    mass(-41, -15.4, -27, -10, 3.2, Mat.Brick, 0, 0, true); mass(-41.8, -16.2, -26.2, -9.2, 3.45, Mat.Tile, 3.2, 0, true); post(-34, -12.7, 0.35, 3.4, 4.3, Mat.Gilt);
    temple(-34, 10, 5, 1.15, [1.4, 0.9, 0.75]);
    temple(-30, 24, 3, 0.95, [1.35, 0.85, 0.7]); post(-36.6, 24, 0.22, 0, 0.9, Mat.Stone);                       // and Garuda kneeling before it

    // ---------------------------------------------------------------- before the palace gate: six temples in lines, and the four things everybody knows
    temple(-20, -26, 2, 0.95, [1.35, 0.85, 0.7]); temple(8, -43, 2, 0.9, [1.3, 0.85]); temple(8, -31, 3, 1.15, [1.5, 1]); temple(8, -19.5, 2, 0.9, [1.3, 0.85, 0.7]);   // Krishna; and in one line Kageshwor, Jagannath, Gopinath
    temple(-4, -34, 2, 0.85, [1.3, 0.8]); temple(-10, -19, 1, 0.75, [1.3, 0.8]);                                  // Indrapur, Saraswati
    post(-20, -13.6, 0.7, 0, STEP, Mat.Stone, false); post(-20, -13.6, 0.35, 0, 1.5, Mat.Timber); mass(-4, -44, 0, -42, 1.4, Mat.Timber);   // the great bell, the great drums
    mass(-4.4, -26, -0.6, -25, 1.8, Mat.Stone, 0, 0, true); post(-2, -18, 0.4, 0, STEP, Mat.Stone, false); post(-2, -18, 0.12, 0, 3.4, Mat.Stone);   // Kal Bhairav, King Pratap Malla's column

    // ---------------------------------------------------------------- the Kot: a yard shut in on every side. One gate to the square, a passage to the Yatkha road, a gallery along its north side, and the roofs. (By BLOCKS from its middle)
    {
      const u = -25, v = -46, put = (s0: number, t0: number, s1: number, t1: number, z1: number, z0 = 0) => mass(u + s0 / K, v + t0 / K, u + s1 / K, v + t1 / K, z1, Mat.Brick, z0);
      put(-6.5, -6, 6.5, -4, 3); put(-6.5, -4, -4.5, 1, 3); put(-6.5, 3, -4.5, 6, 3); put(4.5, -4, 6.5, 6, 3);     // north; west, with the passage through it; east
      put(-4.5, 4, -1.1, 6, 1.75); put(1.1, 4, 4.5, 6, 1.75); put(-1.1, 4, 1.1, 6, 1.75, 1.25);                // south, with the gate in the middle of it: low, so that it does not hide who stands behind it
      put(-4.5, -4, 4.5, -2.8, 1.5); stair(u - 3.9 / K, v, 3, 2.8, 1.2, 0, 1.5); stair(u + 0.4 / K, v - 3.4 / K, 0, 2.8, 1.2, 1.5, 3); put(3.2, -4, 4.5, -2.8, 3); // the gallery; up to it; and from it to the roofs
    }

    // ---------------------------------------------------------------- the palace: one straight front to the west, one to the south
    mass(-18, -10, -14, 2, palace); mass(-14, -10, -5, -6, palace);                                            // the wing along the street, with a way in at its south end; the wing to Degutale
    mass(-5, -12, 3, -4, palace + 0.5); temple(-1, -8, 0, 0.95, [1.3, 0.85, 0.7], palace + 0.5);                   // Degutale, a temple up on the palace roof
    mass(3, -10, 20, -4, palace);                                                                             // the north range, along the gate passage
    mass(14, -4, 20, -1.2, palace); mass(14, 2, 20, 6, palace); over(14, -1.2, 20, 2);                         // the west side of Nasal Chowk, with a passage to Dakh Chowk
    mass(-2, -4, 2, 0, palace); mass(-5, -6, -2, -4, palace); mass(-2, 3.2, 2, 10, palace); over(-2, 0, 2, 3.2);  // between Dakh Chowk and the west court, with a passage
    mass(2, 6, 20, 18, palace); mass(-12, 10, 2, 16, palace);                                                 // the middle ranges, Lam Chowk and Masan Chowk shut up inside them
    mass(-18, 6, -12, 24, white, Mat.Whitewash); mass(-12, 16, 6, 24, white, Mat.Whitewash); mass(-14, 24, 2, 25.6, 1.2, Mat.Whitewash); mass(6, 18, 22, 24, palace, Mat.Whitewash);   // Gaddi Baithak, white, with its porch; the white wing on to the tower
    // Basantapur tower, nine storeys; at its foot the way from Nasal Chowk to the square
    { const u = 30, v = 20.4; post(u, v, 1.8, 0, 4, Mat.Brick, false); let z = 4, r = 1.8; for (const [next, high] of [[1.4, 1.2], [1.1, 1.05], [0.8, 0.9], [0.3, 0]]) { const eave = r + 0.75, top = z + (eave - next) * 0.5; roof(u, v, eave, z, next, top); if (high) post(u, v, next, z - 0.3, top + high, Mat.Brick); z = top + high; r = next; } }
    // Lohan Chowk: four wings round a court, a tower at each corner (the great one is the south-west), passages west and east
    mass(30, 2, 38, 12, palace); mass(30, 15.2, 38, 16.8, palace); mass(33.6, 16.8, 38, 24, palace); over(30, 12, 38, 15.2); mass(38, 2, 46, 10, palace); mass(38, 18, 46, 24, palace); mass(46, 2, 50, 12, palace); mass(46, 15.2, 50, 24, palace); over(46, 12, 50, 15.2);
    turret(36, 5, 1.1, 4.9, 6.1); turret(47.6, 4.4, 0.8, 4.4, 5.3); turret(47.6, 21.6, 0.9, 4.4, 5.4);              // Kirtipur, Bhaktapur, Lalitpur
    // Mul Chowk: open from Nasal Chowk on the west and to Taleju's side on the north
    mass(30, -16, 38.4, -12, palace); mass(41.6, -16, 50, -12, palace); over(38.4, -16, 41.6, -12); mass(30, -4, 50, 2, palace); mass(45, -12, 50, -4, palace); mass(30, -12, 35, -9.6, palace); mass(30, -6.4, 35, -4, palace); over(30, -9.6, 35, -6.4);
    temple(32.4, -13.6, 0, 0.6, [3.5, 0.45, 0.4, 0.35, 0.3]);                                                    // and at its corner Panch Mukhi Hanuman's five roofs
    mass(16, -36, 30, -14, palace); turret(18.4, -16.4, 0.8, 4.2, 5); turret(27.6, -16.4, 0.8, 4.2, 5);            // Mohan and Sundari Chowk: shut
    post(15, -13.4, 0.28, 0, 1.2, Mat.Gilt);                                                                   // Hanuman, beside the golden gate
    stair(21.2, 4, 1, 3.5, 1.2, 0, 3); mass(20, 11, 22.4, 14, 3, Mat.Stairs);                                     // up from Nasal Chowk to the palace roofs
    // the garden wall, with a gate to the south, one to the north
    mass(54, 23.2, 60, 24, 1.5); mass(50, -16, 52, -15.2, 1.5); mass(56, -16, 60, -15.2, 1.5);

    // ---------------------------------------------------------------- Taleju: the highest, on its terraces, in a walled court with a gate to the street and one towards the palace
    mass(28, -58, 56, -57.2, 1.5); mass(28, -57.2, 28.8, -46, 1.5); mass(28, -42, 28.8, -36, 1.5); mass(30, -30.8, 40, -30, 1.5); mass(44, -30.8, 56, -30, 1.5);
    temple(42, -44, 7, 1.35, [1.6, 1.1, 0.95]); mass(56, -58, 60, -30, 2);

    // ---------------------------------------------------------------- Kumari Ghar: her house round a wide court, eight blocks by six and a half, its south side low so that it hides nobody, with a door to Basantapur square and one to Maru; and the small shrines out in the square
    const home = 2.6; mass(-38, 32, -14, 36, home, Mat.Whitewash); mass(-38, 49, -14, 52, 1.5, Mat.Whitewash); post(-26, 42, 0.45, 0, 1.1, Mat.Stone);
    for (const [a, b] of [[-38, -34], [-18, -14]]) { mass(a, 36, b, 40, home, Mat.Whitewash); mass(a, 44, b, 49, home, Mat.Whitewash); mass(a, 40, b, 44, home, Mat.Whitewash, 1.25); }
    post(-4, 37, 0.35, 0, 1.2, Mat.Whitewash); post(24, 37, 0.75, 0, STEP, Mat.Stone, false); post(24, 37, 0.3, 0, 1.4, Mat.Whitewash);

    // ---------------------------------------------------------------- names, and where people start
    w.zones.push({ type: 'district', name: 'Old Bazaar', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: LV - 1 }, { type: 'deco', name: 'manual', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: LV - 1, params: { kind: 'manual' } });
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    map.spawns = [[5, 34, -90], [-46, 15, 0], [-56, 42, -45], [36, 27, 180], [-25, -42, 90], [3, -37, 90], [26, 6, -90], [42, 14, 180], [55, -8, 180], [46, -23, 180], [-44, -36, 90], [8, 1, 0], [20, -44, 180], [36, 40, 180], [-22, 8, 90], [-8, 2, 90], [39, 80, -90], [76, 68, 180], [92, 30, 180], [100, 43, 180]].map(([u, v, h]) => ({ x: OX + u * K, y: OY + v * K, z: G, h: deg(h) }));
    map.spots = []; map.parking = []; map.props = []; tidy(map); return map;
  },
};
