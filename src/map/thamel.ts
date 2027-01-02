// Thamel: what stands where, in blocks from the middle of the quarter, x east and y south. Read twice: maps/thamel.ts makes it solid and render/thamel*.ts draw it, so what is seen is what is met. The streets and houses are the real ones
// (© OpenStreetMap contributors); what the places look like was read off some two thousand pictures (docs/THAMEL.md). Every name on a board is made up.
import { dir } from './quarter';
export type XY = [number, number];
/** A place with ground of its own: its middle, the way it lies (degrees, clockwise), and how wide and deep it is. */
export interface Yard { x: number; y: number; turn: number; w: number; h: number }
/** From a place in a yard, across it and down it, to one on the map. */
export const place = (c: Yard, a: number, b: number): XY => { const u = dir(c.turn); return [c.x + u[0] * a - u[1] * b, c.y + u[1] * a + u[0] * b]; };
/** The guest house: its garden, the old yellow house at the west end of it, and the hotel under a long red roof to the north, its end on the street. */
export const GARDEN: Yard = { x: -35.5, y: -12.2, turn: 0, w: 12.5, h: 8.4 }, MANSION: Yard = { x: -44.35, y: -12.2, turn: 0, w: 5.2, h: 9 }, HOTEL: Yard = { x: -34.3, y: -18.55, turn: 0, w: 13.2, h: 4.1 };
/** The brick court with a band, down an alley across the street from the guest house; the garden with two fires; the old monastery's court. */
export const BAND: Yard = { x: -18.5, y: -17.6, turn: 6, w: 6, h: 5.2 }, FIRES: Yard = { x: -31.3, y: -25.95, turn: 1, w: 7.2, h: 5.8 }, BAHAL: Yard = { x: 31.4, y: -24.4, turn: 9, w: 8, h: 5.8 };
/** The great brick centre by the monastery, built round a court: a tower in two wings on the north and east, low wings on the south and west, and a gate. And the club: a lane, and the hall at the end of it. */
export const MALL: Yard = { x: 51, y: -18.5, turn: 9, w: 15, h: 18 }, CLUB: Yard = { x: 24.9, y: -31.4, turn: 9, w: 8.4, h: 4.6 }, CLUBYARD: Yard = { x: 26.2, y: -35, turn: 9, w: 4.6, h: 2.6 };
/** The two corners of Thamel Chowk everybody knows: the rounded house with yellow pillars and a terrace of umbrellas, and the orange mart across the street from it with its red roof. Their outlines. */
export const ROUND: XY[] = [[2.2, 21.4], [1.9, 18.6], [2.1, 17.2], [2.8, 16], [3.9, 15.35], [5.3, 15.2], [7.9, 15.7], [7.1, 21.9]], MART: XY[] = [[-6.4, 12.6], [-2.75, 12.3], [-1.75, 15.1], [-6.1, 15.3]];
/** Every one of them: whether it is built on, and the ways in to it, a gully each. */
export const SITES: Record<string, Yard & { solid?: boolean; way?: XY[][]; wide?: number }> = {
  garden: { ...GARDEN, way: [[[-25.6, -15.3], [-29.8, -15.3]]], wide: 1.8 }, mansion: { ...MANSION, solid: true }, hotel: { ...HOTEL, solid: true },
  band: { ...BAND, way: [[[-25.4, -18.1], [-20.5, -17.9]]], wide: 1.8 }, fires: { ...FIRES, way: [[[-25, -26.6], [-28.2, -26.4]]], wide: 1.8 }, bahal: { ...BAHAL, way: [[[39.3, -21.9], [34.8, -23.4]]], wide: 1.8 },
  mall: { ...MALL, solid: true, way: [[[37.3, -19.6], [44.2, -18.5]]], wide: 2 }, club: { ...CLUB, solid: true }, clubyard: { ...CLUBYARD, way: [[[27.9, -39.6], [26.9, -35.6]]], wide: 1.8 },
};
/** What a shop on the street is. The first eight hang their goods outside (render/areas/thamel/street.ts has them): down jackets, shawls, singing bowls, rucksacks, thangkas, felt and masks, shirts, books. */
export type Trade = 'jackets' | 'shawls' | 'bowls' | 'packs' | 'thangka' | 'felt' | 'shirts' | 'books' | 'cafe' | 'momo' | 'bakery' | 'money' | 'hotel' | 'music' | 'shut';
/** What is sold on each street, and how thick its boards hang (1 the thickest). */
export const TRADES: Record<string, { l: Trade[]; thick: number }> = {
  Chaksibari: { l: ['packs', 'jackets', 'thangka', 'shirts', 'bowls', 'cafe', 'money', 'felt', 'shawls', 'books'], thick: 1 }, Paryatan: { l: ['jackets', 'shawls', 'music', 'shirts', 'bakery', 'packs', 'felt'], thick: 1 }, Mandala: { l: ['bowls', 'shawls', 'felt', 'thangka', 'cafe', 'shawls'], thick: 0.25 },
  'Saat Ghumti': { l: ['jackets', 'packs', 'shirts', 'cafe', 'hotel', 'felt', 'bakery'], thick: 0.8 }, 'Thamel Marg': { l: ['shawls', 'jackets', 'packs', 'felt', 'hotel', 'cafe', 'thangka', 'money'], thick: 0.95 }, Thabahi: { l: ['money', 'jackets', 'books', 'hotel', 'bakery', 'shirts'], thick: 0.8 }, Tridevi: { l: ['money', 'books', 'jackets', 'cafe', 'hotel'], thick: 0.5 },
  Narsingh: { l: ['packs', 'jackets', 'money', 'hotel', 'shawls', 'bakery'], thick: 0.9 }, JP: { l: ['jackets', 'hotel', 'momo', 'packs', 'shirts', 'shut'], thick: 0.7 }, Amrit: { l: ['hotel', 'momo', 'shut', 'thangka', 'cafe'], thick: 0.45 }, Jyatha: { l: ['hotel', 'momo', 'shut', 'money'], thick: 0.55 }, Bhagwati: { l: ['hotel', 'momo', 'packs', 'shut', 'shirts'], thick: 0.55 }, 'Bhagwan Bahal': { l: ['hotel', 'shut', 'momo', 'thangka'], thick: 0.4 }, Dabali: { l: ['thangka', 'momo', 'bowls', 'shut', 'hotel'], thick: 0.4 }, '': { l: ['shut', 'hotel', 'momo'], thick: 0.2 },
};
/** Roofs that are restaurants, each of its own kind, on houses that have or might have one: near where, what kind, and how many floors stand over its shop. Every other roof is bare, as they are. */
export type Venue = 'garden' | 'monk' | 'thatch' | 'pool' | 'glass' | 'plain' | 'party' | 'umbrellas' | 'mart';
export const VENUES: [XY, Venue, number][] = [[[5, 18], 'umbrellas', 2], [[-4.5, 14], 'mart', 2], [[-19, -29.5], 'garden', 4], [[1.5, -17.5], 'plain', 4], [[-22, 1.6], 'party', 3], [[-46, -24.8], 'plain', 3], [[22, 19], 'party', 4], [[38.5, 4], 'pool', 5], [[-9.5, 20], 'glass', 5], [[-22.5, -39], 'umbrellas', 1], [[9, -21], 'plain', 4]];
/** Stairs in the courts, each up to a roof one can walk about on: the court, where in it the stair's middle is, how long and how wide (it climbs towards +a), and what is up there. */
export const STAIRS: { yard: Yard; a: number; b: number; l: number; w: number; venue: Venue; floors: number; /** The roof lies straight on from its head, not beside it. */ ahead?: boolean }[] = [{ yard: BAND, a: 0, b: -2.12, l: 3.9, w: 0.86, venue: 'monk', floors: 2 }, { yard: { ...FIRES, turn: FIRES.turn + 180 }, a: 0.55, b: -2.42, l: 4.2, w: 0.86, venue: 'thatch', floors: 2, ahead: true }];
/** Houses that stand out: near where, how they are built (render/thamel.ts), what colour, and how many floors over the shop. */
export const KNOWN: { at: XY; style: number; colour: number; floors: number }[] = [{ at: [5.5, 9.5], style: 0, colour: 3, floors: 4 }, { at: [2.4, 8.8], style: 2, colour: 8, floors: 5 }, { at: [5, 18], style: 6, colour: 1, floors: 2 }, { at: [-4.5, 14], style: 7, colour: 0, floors: 2 }, { at: [-28.5, -31.5], style: 2, colour: 9, floors: 3 }, { at: [-27, -29.5], style: 2, colour: 9, floors: 3 }];
/** What stands in the courts and is solid: where in its court, half its size across and down, how high, and the way it is turned in it. */
export interface Thing { a: number; b: number; hw: number; hh: number; high: number; turn?: number }
const T = (a: number, b: number, turn = 0): Thing => ({ a, b, hw: 0.42, hh: 0.27, high: 0.48, turn });
export const TABLES: [Yard, Thing[]][] = [[GARDEN, [T(-3.6, 2.6, 10), T(-1.5, 3, -8), T(0.8, 2.7, 20), T(3.2, 3, 0)]], [BAND, [T(-1.7, 0.5, 0), T(0.1, 1.6, 0), T(1.55, 0.5, 90), T(-1.5, 1.8, 0), T(0, 0.3, 0)]], [FIRES, [T(-2.5, 0.9, 0), T(-0.4, 1.2, 0), T(1.9, 1, 0), T(-2.8, -0.9, 90)]]];
export const OTHERS: [Yard, Thing[]][] = [
  // (the garden: trees, and the round brick bed with its step)
  [GARDEN, [{ a: 1.2, b: -0.6, hw: 0.75, hh: 0.75, high: 0.3, turn: 45 }, { a: -5.2, b: 3.2, hw: 0.2, hh: 0.2, high: 1.6 }, { a: 5.4, b: 3.2, hw: 0.2, hh: 0.2, high: 1.6 }, { a: 5.3, b: -1, hw: 0.2, hh: 0.2, high: 1.6 }]],
  // (the brick court: its counter along the south wall, and the old prayer wheel)
  [BAND, [{ a: 0.4, b: 2.35, hw: 1.5, hh: 0.16, high: 0.62 }, { a: -2.6, b: 2.2, hw: 0.24, hh: 0.24, high: 1.1 }]],
  // (the fires, and the stage for the musicians)
  [FIRES, [{ a: -1.3, b: -0.1, hw: 0.36, hh: 0.36, high: 0.34 }, { a: 1.3, b: -0.1, hw: 0.36, hh: 0.36, high: 0.34 }, { a: 0, b: -2.25, hw: 1.7, hh: 0.55, high: 0.25 }]],
  // (the monastery: its shrine at the west end, and stone stupas before it)
  [BAHAL, [{ a: -2.6, b: 0, hw: 1.1, hh: 1.3, high: 3.2 }, { a: -0.4, b: -0.9, hw: 0.26, hh: 0.26, high: 0.9 }, { a: 0.3, b: 0.8, hw: 0.22, hh: 0.22, high: 0.7 }, { a: 1.5, b: -0.2, hw: 0.2, hh: 0.2, high: 0.6 }]],
];
/** The brick centre's parts, across and down in it: its middle, half its size, how high. Two wings of the tower, then the low ones. Between the last two is the gate. */
export const WINGS: Thing[] = [{ a: 0, b: -6.5, hw: 7.5, hh: 2.5, high: 7.9 }, { a: 5.1, b: -0.6, hw: 2.4, hh: 3.4, high: 7.4 }, { a: 5.3, b: 4.8, hw: 2.2, hh: 2, high: 2 }, { a: 0, b: 7.7, hw: 7.5, hh: 1.3, high: 2.1 }, { a: -6.2, b: -2.1, hw: 1.3, hh: 1.9, high: 2 }, { a: -6.2, b: 4.1, hw: 1.3, hh: 2.3, high: 2 }];
/** Rickshaws waiting, with the way each faces; motorbikes in a row: where it starts, which way it runs, how many. */
export const WAITING: [number, number, number][] = [[-3.6, 11.7, 75], [0.2, 9.2, 75], [-26.4, -2.9, 60], [37.2, 17.2, 10]];
export const BIKES: [number, number, number, number][] = [[-3.05, 8.2, 78, 4], [-10.5, -11.5, 100, 4], [-35.9, -34.1, 88, 4], [40.5, 21.9, 12, 6]];
/** Small white taxis waiting for a fare, with the way each faces. */
export const TAXIS: [number, number, number][] = [[46.9, 19.1, 12.5], [44.4, 18.55, 12.5], [22.8, 14.95, 11], [-3.1, 22.5, 82]];
