// The places that stand in Amaravati WHOLE, as they are drawn on /places.html (src/map/whole.ts): which patch of which accurate area, and where it stands, in blocks from Ason's middle. The best version of a place is the one that goes in; the
// owner said so on 2 January 2027, after seeing what was lost when only chosen pieces were taken.
import type { Ask } from '../src/map/whole';
import type { P } from '../src/map/outline';
import { KIRTI, TOP } from './amaravati.marks';
import square from '../src/render/basantapur/houses.json';
import patan from '../src/render/patan/houses.json';
import { rnd } from '../src/render/basantapur/kit';

const B = 0.277, metres = (p: number[][]) => p.map(q => [q[0] / B, q[1] / B]);

export const SWAYAMBHU: P = [-322.5, -113], BOUDHA: P = [354, -190];
/** Ways into courts whose doors are drawn shut, from the middle of each. */
const DOORS: Record<string, [P, P, number?][]> = { 'Tripureshwor Mahadev': [[[0, -5], [0, -13], 1.6], [[0, 5], [0, 13], 1.6]], 'Uku Bahal': [[[-0.6, -1.7], [-0.6, 8], 1.3]] };
export const WHOLE: Ask[] = [
  // the hilltop, on a level top of the city's own hill; nothing of the town round its foot
  { id: 'Swayambhu', area: 'swayambhu', from: [0, 0], at: SWAYAMBHU, q: [[-20, -37], [13.5, -37], [15, -12], [14, 9.5], [-17, 9.5], [-21, -6]], up: TOP, flat: true, close: 2.4, but: ['Rails', 'The gate', 'Rest house'], floor: 'stone' },
  // the stupa, the walk round it, the houses that stand close round that, the monasteries behind them and the gate on the main road
  { id: 'Boudha', area: 'boudha', from: [0, 0], at: BOUDHA, q: [[-46, -36], [-22, -44], [22, -44], [40, -38], [50, -26], [50, 37], [-46, 37]], roads: ['Chabhil-Baudha-Jorpati Sadak'], floor: 'dirt', close: 2.4, low: [0, -1, 24] },
  // the palace square, with the streets and houses that stand round it on its own page
  { id: 'Basantapur', area: 'basantapur', from: [32, 29], at: [-112.1, 65.6], q: [[-11, -13], [75, -13], [75, 71], [-11, 71]], heart: [[[18, -3], [64, -3], [64, 22], [62, 46], [50, 46], [50, 57], [19, 57], [-3, 52], [-3, 38], [7, 24], [18, 22]]], near: 4.5, close: 1.6, but: ['Under it all'], floor: 'stone', more: square.filter(h => h.c !== 'gold' && h.c !== 'stone').map((h, n) => ({ p: metres(h.p), c: h.c, f: 2, k: 't' as const, H: Math.max(2.9, h.h * 1.55 + ((Math.round(Math.abs(h.p[0][0] * 31 + h.p[0][1] * 17)) + n) % 3) * 0.35) })),
    bodies: { 'Hanuman Dhoka gate': 8, 'North range': 8, 'Nasal Chowk, north side': 8, 'Tribhuvan range': 8, 'Ranges between the courts': 8, 'South range': 8, 'Panch Mukhi Hanuman': 8, 'Kumari Ghar': 9 }, through: ([[[40.5, 19.8], [47.6, 19.8]], [[47.6, 19.8], [47.6, 33]], [[47.6, 28], [55, 26]], [[47.6, 34], [56, 35]], [[47.6, 23], [35, 23]], [[40.5, 23], [40.5, 38]], [[35, 34.9], [47, 34.9]], [[36, 26], [41, 26]]] as [P, P][]).map(([a, b]) => [[a[0] - 32, a[1] - 29], [b[0] - 32, b[1] - 29]] as [P, P]) },
  // Patan's square, from the Golden Temple and Swotha in the north down to the crossing, with its own lanes and houses
  { id: 'Patan', area: 'patan', from: [0, -3], at: [178, 380], q: [[-47, -76], [38.6, -76], [38.6, 40], [-47, 40]], heart: [[[-14.5, -25.6], [17, -25.6], [17, -7], [37, -6.5], [37, 17.5], [10, 21.5], [2, 16.5], [-4, 15], [-14, 10]], [[-20, -1], [-14, -1], [-14, 6], [-20, 6]], [[-7, -58], [3.5, -58], [3.5, -50.5], [-7, -50.5]], [[-38, -65], [-26, -65], [-26, -53], [-38, -53]]], near: 7, close: 1.6, but: ['Under it all', 'Streets', 'Yard trees', 'Nag Bahal', 'Trees'], floor: 'brick', more: (patan as { p: number[][]; n: number; h?: number }[]).map((h, i) => { const f = h.h ?? 2 + Math.floor(rnd(i, 3) * 2.6); return { p: metres(h.p), f, H: f * 1.42 + 0.1, k: h.n ? 't' as const : 'p' as const, c: ['brick', 'white', 'brick', 'house', 'house', 'brick'][i % 6] }; }) },
  // Pashupati: the temple's courts over the ghats, the river between its stone banks with its two bridges, the row of shrines across it, and the wooded hill behind. Nothing burns there
  { id: 'Pashupati', area: 'pashupati', from: [0, 0], at: [326, -68], q: [[-73, -12], [-46, -16], [30, -16], [37, -2], [38, 30], [32, 52], [12, 58], [-6, 54], [-22, 61], [-40, 58], [-58, 61], [-73, 56]], heart: [[[-73, -12], [-46, -16], [30, -16], [37, -2], [38, 30], [32, 52], [12, 58], [-6, 54], [-22, 61], [-40, 58], [-58, 61], [-73, 56]]], near: 0, bare: [[[-73, -16], [-64, -16], [-64, 60], [-73, 60]]], warp: 0.58, but: ['The Bagmati', 'Smoke'], floor: 'dirt' },
  // Narayanhiti behind its gate, and the whole length of Durbar Marg from it: Lal Durbar, the white palace, the Yak & Yeti
  { id: 'Narayanhiti', area: 'narayanhiti', from: [0, 0], at: [114, -118], q: [[-41, -79], [47, -79], [47, -14], [-9, -2.4], [-25, -2.4], [-41, -6]], heart: [[[-41, -79], [47, -79], [47, -14], [-9, -2.4], [-25, -2.4], [-41, -6]]], near: 0, roads: ['Narayanhiti Path', 'Darbar Marg', 'Durbar Marg'], floor: 'grass' },
  { id: 'Durbar Marg', area: 'narayanhiti', from: [0, 0], at: [114, -118], q: [[-41, 3], [-9, 4.6], [14, -2], [34, -7], [64, -7], [64, 79], [-28, 79], [-28, 93], [-42, 93]], roads: ['Narayanhiti Path', 'Darbar Marg', 'Durbar Marg'], close: 2.4, floor: 'paving' },
  // the zoo with its real lake and its trees; the National Museum on its lawns; the stupa of Chabahil with its houses close about it
  { id: 'Central Zoo', area: 'zoo', from: [0, 0], at: [5, 380], q: [[-44, -38], [-20, -41], [26, -41], [27, -12], [26, 24], [10, 46], [-8, 47], [-34, 30], [-46, 8]], heart: [[[-44, -38], [-20, -41], [26, -41], [27, -12], [26, 24], [10, 46], [-8, 47], [-34, 30], [-46, 8]]], near: 0, floor: 'grass' },
  { id: 'National Museum', area: 'museum', from: [0, 0], at: [-298, -22], q: [[-24, -15], [24, -15], [28, 10], [28, 25], [-24, 25]], heart: [[[-24, -15], [24, -15], [28, 10], [28, 25], [-24, 25]]], near: 0, floor: 'grass' },
  { id: 'Chabahil', area: 'chabahil', from: [0, 0], at: [262, -174], q: [[-11, -25], [26, -25], [26, 26], [-11, 26]], heart: [[[-5, -10], [8, -10], [8, 7], [-5, 7]]], near: 16, close: 2.4, floor: 'dirt' },
  // the old town of Kirtipur along its ridge, from Uma Maheshwar to the tiger's temple; and the university among its trees
  { id: 'Kirtipur', area: 'kirtipur', from: [0, 0], at: [-285, 488], q: [[-78, -50], [-60, -54], [-20, -44], [-10, -34], [-10, -18], [-40, -16], [-76, -30]], up: KIRTI, flat: true, close: 2.4, floor: 'brick' },
  { id: 'Tribhuvan University', area: 'university', from: [0, 0], at: [-234, 344], q: [[-80, -38], [-20, -48], [-5, -30], [4, -8], [0, 18], [-20, 28], [-46, 32], [-80, 10]], heart: [[[-80, -38], [-20, -48], [-5, -30], [4, -8], [0, 18], [-20, 28], [-46, 32], [-80, 10]]], near: 0, floor: 'grass', through: [[[-13, -12], [-13, 5], 1.6]] },
  // the lesser temples and courts, each at its own size among the houses that stand close about it
  ...([['Jaisideval', 'southwest', [-14, -80], [-148, 136], 5, 5], ['Te Bahal', 'southwest', [-22, -63], [-102, 166], 5, 5], ['Bhimsensthan', 'southwest', [-34, -142], [-168, 104], 4.5, 4.5], ['Atko Narayan', 'southwest', [-3.5, -133], [-136, 110], 4, 4],
    ['Kumbheshwar', 'patannorth', [45, -28], [207, 283], 10, 9.5], ['Nag Bahal', 'patannorth', [11.5, 17.5], [131, 341], 6.5, 7], ['Mahabouddha', 'patansouth', [43.5, -38.8], [212, 436], 3.6, 3.6], ['Uku Bahal', 'patansouth', [47.8, -12.9], [218, 456], 6, 6],
    ['Rato Machhindranath', 'patansouth', [-70.7, -78], [134, 428], 9, 9], ['Minnath', 'patansouth', [-31.6, -67.3], [160, 431], 5, 5], ['Lagankhel stupa', 'patansouth', [-59.3, 88.1], [139, 486], 8.5, 8.5],
    ['Tripureshwor Mahadev', 'riverside', [-17, -20], [44, 223], 9.5, 9.5], ['Kalmochan', 'riverside', [21, 19], [68, 226], 5.5, 5.5], ['Maitidevi', 'maitidevi', [2, -3], [206, 22], 4.5, 4.5], ['Guhyeshwari', 'pashupati', [82, -13], [392, -82], 9, 9]] as [string, string, P, P, number, number][])
    .map(([id, area, from, at, w, h]): Ask => { const r = (m: number): P[] => [[from[0] - w - m, from[1] - h - m], [from[0] + w + m, from[1] - h - m], [from[0] + w + m, from[1] + h + m], [from[0] - w - m, from[1] + h + m]]; return { id, area, from, at, q: r(7), heart: [r(0)], near: 5.5, close: 1.6, floor: /^Guhy|Lagan/.test(id) ? 'grass' : 'brick', ...(area === 'pashupati' ? { flat: true } : {}), ...(DOORS[id] ? { through: DOORS[id] } : {}) }; }),
];
