// Ason: what stands where, in blocks from the middle of the square, x east and y south. Read twice: maps/ason.ts makes it solid and render/ason.ts draws it, so what is seen is what is met.
// The six streets leave the square in their real directions (OpenStreetMap, © OpenStreetMap contributors), the three temples stand on their real sides of it, and the houses follow the streets (laid out in maps/ason.ts).
// The owner on it (31 December 2026): the angles are what make Ason Ason, and it is the most crowded place in Kathmandu. docs/AMARAVATI_DESIGNED.md, part 4.
export type XY = [number, number];
/** The streets, by the direction each leaves the square in: degrees from east, clockwise as seen on the map. */
export const WAYS = [-32, 9, 60, 148, 203, 252];
export interface Stall { x: number; y: number; /** The way its seller's back is, degrees. */ a: number; brolly: boolean; seed: number }

export const dir = (a: number): XY => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
export const add = (p: XY, d: XY, t: number): XY => [p[0] + d[0] * t, p[1] + d[1] * t];
export const lerp = (p: XY, q: XY, t: number): XY => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** The temples: where, the way each looks (0 south, 90 east, 180 north), half its foot and half its body, the edge of its lowest roof, and how high it is. */
export const TEMPLES = { annapurna: { x: -1.2, y: 4.75, turn: 190, foot: 1.35, body: 0.85, high: 3.4, step: 0.125 }, ganesh: { x: 2, y: -5.6, turn: 18, foot: 0.82, body: 0.5, high: 2.2, step: 0.125 }, narayan: { x: -5.7, y: 0.6, turn: 96, foot: 0.85, body: 0.46, high: 2.6, step: 0.29 } };
export type Trade = 'spice' | 'grain' | 'fish' | 'brass' | 'cloth' | 'beads' | 'ritual' | 'ghee' | 'wool' | 'books' | 'cycle' | 'plastic' | 'electric' | 'topi' | 'sweets' | 'seeds';
/** What is sold along each street (in the order of WAYS), and round the square, as people who write about Ason tell it: wool and bicycles towards Kamalachi, paper and kurtas towards Bhotahiti, kitchen things and electrics towards
 *  Mahabouddha, metal and cloth towards Indra Chowk, electrics towards Bangemudha, pulses and dried fish towards Tyouda; ghee, spice and what the gods are given round the square itself. */
export const TRADES: Trade[][] = [['wool', 'cycle', 'sweets', 'cloth'], ['books', 'cloth', 'topi', 'wool'], ['plastic', 'electric', 'cloth', 'ghee'], ['brass', 'cloth', 'beads', 'ritual', 'brass'], ['electric', 'plastic', 'spice', 'topi'], ['grain', 'fish', 'spice', 'sweets']], SQUARE: Trade[] = ['spice', 'ghee', 'brass', 'ritual', 'grain', 'beads'];
/** The fish that fell from the sky, on its stone; half the stone's width and its height. The lamps burning before Annapurna: where, the way the tray runs, half its length. */
export const FISH: XY = [-0.7, -0.5], STONE = { half: 0.5, high: 0.3 }, FIRE = { x: -3.3, y: 3.35, turn: 20, half: 0.62 };
/** Rickshaws waiting for a fare, and fruit sold off a bicycle: where, and the way each faces (degrees). */
export const WAITING: [number, number, number][] = [[9.3, -3.85, -30], [10.7, -4.65, -30], [-8.4, 3.45, 150]], FRUIT: [number, number, number][] = [[-1.9, -7.2, 200], [6.2, -4.6, -30]];
/** The way the goddess is carried across the square: in from Bangemudha, between the fish and Annapurna, and out towards Bhotahiti, clear of every stall. */
export const CARRIED: XY[] = [[-4.6, -2.5], [-3, -1.5], [-2.2, 0.3], [-0.8, 1.05], [1.4, 0.9], [4.2, 0.7]];
/** Where the pigeons come down: middle, and how far about. */
export const PECK: [number, number, number, number][] = [[2.1, 0.8, 1.5, 0.9], [-2.9, -1.7, 1.1, 0.9]];
export const LAMPS: XY[] = [[-3.5, 2.3], [1, 2.2]];
/** The market: groups of mats in the square, each [x, y, the way its sellers' backs are, how many]. */
export const ISLES: [number, number, number, number][] = [[6.9, -1.4, -11, 2], [5.6, 3.8, 34, 3], [-4.4, -5, -132, 3], [-0.6, -5.9, -70, 1], [4.6, -4.5, -70, 1], [2, 5, 104, 2], [-3.9, 5.2, 104, 1], [2, -2.2, 20, 3], [-6.4, -1.2, 175, 1]];
export function stalls(): Stall[] {
  const S: Stall[] = []; for (const [x, y, a, n] of ISLES) for (let i = 0; i < n; i++) { const p = add([x, y], dir(a + 90), (i - (n - 1) / 2) * 1.45); S.push({ x: p[0], y: p[1], a, brolly: S.length % 3 === 0, seed: S.length }); } return S;
}
