// What grows and stands about in the city between its houses and its landmarks: the trees of its parks and hills, what is parked where, where one starts and what there is to find. Coordinates are blocks from Ason's middle, as in amaravati.ts.
import type { PlanShape } from '../src/map/plan';
import { within } from '../src/map/packed';
import { len, rnd, sub, unit } from '../src/map/quarter';
import { outline } from '../src/map/infill';
import type { P } from '../src/map/outline';
import type { Plant, Tree } from '../src/render/green';
import { PT, Wp } from '../src/sim/data/weapons';

/** What is in the way already: boxes of landmarks, and whether a spot is water or road. */
export interface Lie { boxes: [number, number, number, number][]; barred(p: P): boolean; hill(p: P): number }
type Box = [number, number, number, number];
/** Woods and gardens: how far apart the trees stand, and what share of them is there. The smaller boxes after are kept clear. */
const WOODS: [string, Box, number, number, Box[]?, Plant[]?][] = [
  ['Ratna Park', [47, 18, 78, 52], 4.6, 0.75], ['Khula Manch', [34, 46, 82, 73], 5, 0.55, [[46, 52, 76, 68]]], ['Kaiser Mahal', [20, -190, 57, -146], 4.6, 0.6, [[26, -156, 50, -146]]], ['Bahadur Bhawan', [2, -112, 47, -70], 5, 0.5, [[20, -98, 40, -80]]],
  ['Narayanhiti', [74, -196, 162, -127], 5.4, 0.62, [[70, -158, 128, -126]]], ['Singha Durbar', [162, 73, 222, 151], 5.6, 0.5, [[160, 98, 190, 126]]], ['Yak & Yeti', [111, -101, 137, -83], 4.6, 0.6], ['Nag Pokhari', [172, -120, 192, -104], 4, 0.6], ['Kamal Pokhari', [172, -62, 198, -44], 4, 0.6],
  ['Pashupati east', [305, -30, 322, -15], 3.7, 0.9], ['Pashupati west', [262, -38, 289, -15], 4.4, 0.6], ['Zoo', [-16, 370, 28, 406], 4.6, 0.75], ['University', [-305, 316, -247, 360], 6, 0.5], ['Balaju', [-277, -297, -246, -273], 4, 0.75], ['Soaltee', [-310, 138, -282, 158], 4.6, 0.6], ['Museum', [-308, -31, -284, -13], 4.6, 0.6],
  ['Pulchowk', [110, 277, 155, 307], 5, 0.65], ['French Embassy', [99, -256, 117, -244], 4, 0.6], ['British Embassy', [69, -238, 87, -226], 4, 0.6], ['American Embassy', [226, -285, 246, -273], 4, 0.6], ['Shangri-La', [132, -282, 148, -272], 4, 0.5], ['Lagankhel', [131, 478, 147, 494], 4, 0.6], ['Boudha Park', [274, -191, 288, -177], 4, 0.7], ['Teku', [-146, 217, -124, 233], 5, 0.4],
  ['Tripureshwor bank', [90, 226, 220, 240], 6, 0.5], ['Garden of Dreams', [35, -143, 58, -128], 5, 0.5],
];
/** Rows of trees, by their two ends. */
const ROWS: [P, P, number, Plant[]?][] = [
  [[36, 76], [30, 117], 4], [[79, 76], [79, 117], 4], [[38, 75.5], [78, 75.5], 4.4], [[49, -27], [88, -33], 4.2], [[84, -28], [83.4, 24], 4.2], [[50, 11.5], [74, 26], 4.4],
  // (Durbar Marg's jacarandas, on both its pavements)
  [[91.3, -42], [95.1, -118], 5.5, ['bloom']], [[97.1, -42], [100.9, -118], 5.5, ['bloom']],
  [[164, 106.5], [187, 106.5], 3.4], [[164, 117.5], [187, 117.5], 3.4], [[88, -130], [88, -148], 3.6], [[108, -130], [108, -148], 3.6], [[149, 183], [167, 184], 4], [[149, 204], [167, 204], 4],
];
const clear = (l: Lie, p: P, by: number) => !l.barred(p) && !l.boxes.some(b => p[0] > b[0] - by && p[0] < b[2] + by && p[1] > b[1] - by && p[1] < b[3] + by);
const COMMON: Plant[] = ['round', 'round', 'round', 'pine', 'bush', 'round', 'bush'], HILL: Plant[] = ['round', 'round', 'pine', 'round', 'round', 'pine'];
export function trees(l: Lie, feet: P[][], hillBoxes: Box[]): Tree[] {
  const S: Tree[] = [], put = (p: P, of: Plant[], size: number, up = 0) => S.push({ x: p[0], y: p[1], kind: of[Math.floor(rnd(n, 11) * of.length)], size: size * (0.85 + 0.5 * rnd(n, 12)), ...(up ? { up } : {}) }); let n = 0;
  for (const [, [x0, y0, x1, y1], d, share, keep, of] of WOODS) for (let y = y0; y <= y1; y += d) for (let x = x0; x <= x1; x += d) { n++; const p: P = [x + (rnd(n, 1) - 0.3) * d * 0.7, y + (rnd(n, 2) - 0.3) * d * 0.7]; if (rnd(n, 3) > share || p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1 || keep?.some(k => p[0] > k[0] && p[0] < k[2] && p[1] > k[1] && p[1] < k[3]) || !clear(l, p, 1)) continue; put(p, of ?? COMMON, 1.25); }
  for (const [a, b, d, of] of ROWS) { const L = len(sub(b, a)), k = Math.max(1, Math.round(L / d)); for (let i = 0; i <= k; i++) { n++; const p: P = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]; if (of?.[0] === 'bloom' || clear(l, p, 0.8)) put(p, of ?? ['round'], 1.25); } }
  // (the hill: thick on its slopes, open along the stair and round the stupa)
  for (const foot of feet) { const xs = foot.map(p => p[0]), ys = foot.map(p => p[1]); for (let y = Math.min(...ys); y < Math.max(...ys); y += 2.05) for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.05) { n++; const p: P = [x + rnd(n, 1) * 1.5, y + rnd(n, 2) * 1.5]; if (!within(foot, p) || rnd(n, 3) > 0.94 || hillBoxes.some(b => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) || l.barred(p)) continue; const h = l.hill(p); if (h < 0.6) continue; put(p, HILL, 1.5, Math.round((h - 0.1) * 64) / 64); } }
  return S;
}
/** What is parked: how many, from where, which way the row goes and how far apart, which way each faces, and what it is. */
const PARKED: [number, P, P, number, string[]][] = [
  // (motorbikes wall to wall along New Road's north pavement and by the statue)
  [10, [-33, 84.2], [0.72, 0.114], 80, ['Motorbike', 'Scooter', 'Motorbike']], [10, [-8, 88.15], [0.72, 0.114], 80, ['Scooter', 'Motorbike']], [6, [-63.6, 88], [0.1, 0.75], 5, ['Motorbike', 'Scooter']], [5, [9, 41.8], [0.8, 0.05], 92, ['Motorbike', 'Scooter']],
  [6, [98, 52], [3, 0], 90, ['Painted bus', 'Bus']], [6, [98, 64], [3, 0], 90, ['Microbus', 'Painted bus']], [8, [-76, -287.6], [3.4, 0], 90, ['Painted bus', 'Bus', 'Painted truck']], [7, [-74, -280.6], [3.6, 0], 90, ['Bus', 'Painted bus']],
  [6, [326, 121], [0, 2.6], 0, ['Town taxi', 'Hatchback', 'SUV']], [6, [326, 159], [0, 2.6], 0, ['Town taxi', 'Town taxi', 'Microbus']], [4, [44, 205], [3.6, 0], 90, ['Microbus', 'Motorbike']], [5, [-230, 176], [3, 0], 90, ['Painted truck', 'Pickup', 'Overloaded truck']], [3, [108, 8], [2.4, 0], 90, ['Town taxi', 'Scooter']],
  [3, [170, 92], [2.4, 0], 90, ['SUV', 'Hatchback']], [4, [235, 205], [3, 0], 90, ['SUV', 'Hatchback', 'Microbus']], [3, [80, 443], [0, 2.4], 0, ['Ambulance', 'Scooter']], [3, [31, 51], [0, 2.4], 0, ['Ambulance', 'Scooter']], [4, [186, -284], [2.8, 0], 90, ['Ambulance', 'Hatchback']], [3, [-268, -95], [0, 2.4], 0, ['Town taxi', 'Scooter']],
  [4, [353, -150.5], [2.2, 0], 90, ['Town taxi', 'Scooter', 'Cycle rickshaw']], [3, [266, -88], [2.4, 0], 90, ['Town taxi', 'Scooter']], [3, [30, 398], [0, 2.2], 180, ['Scooter', 'Auto rickshaw']], [2, [96, -122], [4, 0], 90, ['SUV']],
];
export const parked = (): PlanShape[] => PARKED.flatMap(([n, a, d, turn, what], k) => Array.from({ length: n }, (_, i): PlanShape => ({ id: `c${k}.${i}`, kind: 'car', x: a[0] + d[0] * i, y: a[1] + d[1] * i, w: 0, h: 0, turn, drive: what[(i * 3 + k) % what.length] })));
/** Where one starts: never at a holy place itself. */
/** The eight grounds where matches are fought, and how far each reaches: the old town, Thamel, the parks, Basantapur, New Road, Patan, Boudha, Swayambhu. */
export const GROUNDS: { n: string; box: [number, number, number, number] }[] = [{ n: 'The old town', box: [-72, -36, 46, 56] }, { n: 'Thamel', box: [-85, -190, 38, -125] }, { n: 'The parks', box: [44, -36, 134, 76] }, { n: 'Basantapur', box: [-152, 30, -66, 104] }, { n: 'New Road', box: [-72, 62, 32, 156] }, { n: 'Patan', box: [120, 322, 222, 442] }, { n: 'Boudha', box: [304, -240, 402, -140] }, { n: 'Swayambhu', box: [-368, -160, -252, -80] }];
/** (only there: the first to come in starts on one of them, and the rest near whoever is there already) */
const STARTS: P[] = [
  // the old town (Ason has its own), the parks, New Road
  [-43.6, 20.6], [-55, 27.4], [-61.4, 36], [1, 47.6], [-48.4, -15.4], [-54.6, -42.6], [-38.2, -66.4], [-30, 44], [22, 38],
  [56, 11], [80, 12], [64, 28], [54, 44], [74, 44], [50, 62], [76, 62], [100, 4], [110, -12], [100, 58], [112, 66], [112, 78], [128, 88], [66, -25],
  [-62.6, 78.6], [-44, 80.4], [-16, 90], [18, 90], [-6, 108], [-10, 143], [6, 129], [20, 146], [-24, 100], [-46, 100],
  // Patan: its squares, its courts, the lanes between
  [158, 352], [158, 392], [172, 404], [198, 356], [194, 400], [160, 340], [204, 334], [140, 336], [140, 350], [122, 352], [127, 417.4], [141, 434.4], [210, 440], [172, 352],
  // Boudha, on the walk round it and in the lanes, never on it; and the foot of Swayambhu and its woods, never at the stupa
  [354, -165.6], [331, -182], [378, -182], [334, -206], [374, -206], [354, -213.6], [354, -152], [318, -176], [392, -192], [348, -236], [372, -232], [320, -226],
  [-272, -101], [-262, -106], [-268, -126], [-280, -88], [-300, -84], [-330, -84], [-344, -64], [-364, -108], [-352, -150], [-316, -160], [-290, -148], [-296, -152],
];
/** What there is to find: in courts, on terraces, at the ends of things. */
const FINDS: [P, number][] = [
  [[66.7, -2], Wp.Rocket], [[118, 92], PT.Armor], [[56, 187], Wp.Grenade], [[5, 128], PT.Armor], [[-22, 163], Wp.Shotgun], [[200, 110], PT.Armor], [[192, 130], Wp.Rocket], [[158, 190], PT.Health], [[118, -184], Wp.Rocket], [[140, -150], PT.Health], [[46, -128], PT.Armor], [[12, 396], Wp.Grenade], [[132, 302], Wp.SMG], [[176, 400], PT.Armor], [[150, 362], Wp.SMG], [[198, 340], PT.Health], [[140, 342], Wp.Shotgun], [[134, 418], PT.Health], [[139, 494], Wp.Rocket],
  [[300, -222], PT.Health], [[384, -214], Wp.SMG], [[350, -236], PT.Armor], [[268, -196], Wp.Shotgun], [[340, 131], PT.Armor], [[318, 158], Wp.Rocket], [[390, 200], Wp.Grenade], [[-296, -14], PT.Armor], [[-360, -130], Wp.SMG], [[-282, -60], PT.Health], [[-263, -276], PT.Armor], [[-50, -292], Wp.SMG], [[-276, 346], Wp.Rocket], [[-300, 156], PT.Health], [[-216, 160], Wp.Shotgun], [[-136, 220], Wp.Grenade], [[44, 232], PT.Armor], [[244, 184], PT.Health], [[206, 14], Wp.SMG], [[104, 100], Wp.Shotgun], [[140, -282], PT.Health], [[108, -256], Wp.SMG], [[76, -228], Wp.Shotgun], [[-148, 146], PT.Health], [[-102, 172], Wp.SMG],
  // (the grounds: a prize in the open at the middle of each, and the rest down lanes and in courts)
  [[-61, 29.4], PT.Armor], [[-47.8, 20.1], Wp.SMG], [[-58.6, -41.6], Wp.Shotgun], [[1.4, 44], PT.Health], [[-36.6, 23.4], Wp.Shotgun], [[64, 35], PT.Armor], [[62, 60], Wp.Rocket], [[99, -8], Wp.Shotgun], [[104, 60], Wp.SMG], [[119, 86], Wp.Grenade], [[53.6, 24], PT.Health], [[-40, 77.4], PT.Armor], [[-4, 116], Wp.Shotgun], [[2, 131], Wp.Rocket], [[18, 134], PT.Health], [[-67.5, 86.4], Wp.SMG], [[14.6, 104], Wp.Grenade],
  [[160, 382], Wp.Shotgun], [[172, 396], PT.Armor], [[196, 374], Wp.Rocket], [[134, 431], Wp.SMG], [[208, 434], PT.Health], [[328.6, -190], PT.Armor], [[380, -186], Wp.Shotgun], [[354, -160], Wp.SMG], [[338, -232], Wp.Grenade], [[366, -214], PT.Health], [[-274, -106], PT.Health], [[-346, -61.6], Wp.Shotgun], [[-322, -146], Wp.SMG], [[-290, -116], Wp.Grenade], [[-356, -124], PT.Armor], [[-304, -104], Wp.Shotgun],
];
export const starts = (): PlanShape[] => STARTS.map((p, i): PlanShape => ({ id: `s${i}`, kind: 'start', x: p[0], y: p[1], w: 0, h: 0, turn: (Math.atan2(40 - p[1], 40 - p[0]) * 180) / Math.PI }));
export const finds = () => FINDS.map(([p, type]) => ({ x: p[0], y: p[1], type }));
/** The long stair up a hillside, from its foot to the top, and the paving there. */
export function stair(a: P, b: P, wide: number, high: number): PlanShape[] {
  const u = unit(sub(b, a)), L = len(sub(b, a)), m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = (Math.atan2(u[1], u[0]) * 180) / Math.PI, side = (o: number): P[] => [[0, o - 0.13], [L, o - 0.13], [L, o + 0.13], [0, o + 0.13]].map(([s, t]): P => [a[0] + u[0] * s - u[1] * t, a[1] + u[1] * s + u[0] * t]); void side; void outline;
  return [{ id: 'stair', kind: 'stairs', in: 'Swayambhu', x: m[0] - L / 2, y: m[1] - wide / 2, w: L, h: wide, turn, slant: true, from: 0.06, high: high + 0.06, skinned: true }];
}
