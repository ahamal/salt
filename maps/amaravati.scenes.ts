// The life of Amaravati, place by place: who is there, what is sold on the ground, pigeons, what waits at the kerb (drawn by src/render/scenes.ts), and what the shops of each street sell. In blocks from Ason's middle; ways in degrees, 0 east and 90 south.
// Each from what its pictures show (T/areas/quarters/<n>/LOOKED.md). One loud thing to a quarter: everywhere else a handful of people with something to do.
import type { Scene } from '../src/render/scenes';
import type { Trade, XY } from '../src/map/ason';

export interface Place1 { n: string; at: XY; /** How far it reaches. */ reach: number; /** How high it stands. */ up?: number; scene: Scene; /** Goods on a mat: where, which way its seller's back is, and what is on it (asontrades.ts, wares: 0 greens, 1 sacks, 3 brass, 4 roots, 5 flowers, 7 fish); an umbrella over it. */ mats?: [x: number, y: number, back: number, what: number, brolly?: boolean][] }
/** Places below are given where they are on the map, and turned here into places about the scene's own middle. */
const put = (n: string, at: XY, reach: number, scene: Scene, more: Partial<Place1> = {}): Place1 => {
  const m = (x: number, y: number): XY => [Math.round((x - at[0]) * 100) / 100, Math.round((y - at[1]) * 100) / 100];
  // (behind every mat its seller, and before every other somebody who looks)
  const SELL = ['veg_seller', 'newar_woman', 'shopkeeper', 'sari_woman', 'old_woman'], LOOKS = ['kurta_woman', 'man', 'sari_woman', 'old_man', 'newar_woman']; scene = { ...scene, folk: [...(scene.folk ?? []), ...(more.mats ?? []).flatMap(([x, y, back], i) => { const a = (back * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), l = [[SELL[(i + n.length) % 5], x + c * 0.72, y + s * 0.72, back + 180, 'cross']]; if (i % 2 === 0) l.push([LOOKS[(i + n.length) % 5], x - c * 0.85, y - s * 0.85, back]); return l as never[]; })] };
  return { n, at, reach, ...more, scene: { ...scene, folk: scene.folk?.map(([k, x, y, ...r]) => [k, ...m(x, y), ...r] as never), stalls: scene.stalls?.map(([k, x, y, a]) => [k, ...m(x, y), a]), walks: scene.walks?.map(w => ({ ...w, way: w.way.map(p => m(p[0], p[1])) })), flocks: scene.flocks?.map(([c, x, y, ...r]) => [c, ...m(x, y), ...r] as never), waiting: scene.waiting?.map(([k, x, y, a]) => [k, ...m(x, y), a]), cows: scene.cows?.map(([x, y, a]) => [...m(x, y), a]) } };
};
const round = (c: XY, r: number, n = 20, squash = 1): XY[] => Array.from({ length: n }, (_, i): XY => [c[0] + Math.cos((i / n) * 6.2832) * r, c[1] + Math.sin((i / n) * 6.2832) * r * squash]);

export const SCENES: Place1[] = [
  // ---------------------------------------------------------------- 1. the old town
  put('Basantapur', [-144.1, 36.6], 60, { also: 'basantapur' }),
  put('Indra Chowk', [-60, 28], 14, {
    folk: [['worshipper', -63.5, 29.2, 180, '', 'pray'], ['sari_woman', -63.3, 30, 180, '', 'pray'], ['old_woman', -62.8, 28.6, 190, '', 'pray'], ['man', -59.6, 29.2, 60], ['kurta_woman', -59.9, 31.6, 0], ['newar_woman', -56.4, 32.9, -110], ['student', -61.5, 31.6, 40, '', 'phone'], ['trekker', -60.6, 26.4, 150, '', 'phone'], ['old_man', -58.9, 32.2, 90, 'cross'], ['police', -54.2, 29.9, 180]],
    walks: [{ way: [[-59.4, 40], [-59.6, 33], [-61.6, 30], [-60.2, 27], [-60.4, 20], [-58.8, 12]], who: ['man', 'kurta_woman', 'porter', 'sari_woman', 'student', 'office_worker'] }, { way: [[-44, 27.6], [-53, 27.6], [-57.6, 27.4], [-61.8, 28.6], [-62, 32.6], [-72, 33]], who: ['newar_woman', 'man', 'old_man', 'kurta_woman', 'trekker', 'porter'] }],
    flocks: [[44, -61, 30.6, 1.3, 1]], waiting: [['rickshaw', -56.7, 26.9, 190], ['rickshaw', -55.5, 27.2, 190], ['rickshaw', -54.3, 27.6, 195], ['fruit', -61.6, 25.3, 20]], cows: [[-54.2, 32.4, 150]],
  }, { mats: [[-63.2, 26.9, 190, 5, true], [-63.3, 32, 175, 5], [-54.6, 31.2, 20, 3, true]] }),
  put('Jana Bahal', [-45, 17], 9, {
    folk: [['worshipper', -43.8, 16.5, 180, '', 'pray'], ['sari_woman', -43.9, 17.3, 180, '', 'pray'], ['kurta_woman', -43.2, 17, 185, '', 'pray'], ['old_man', -42.9, 19.4, 180, 'cross'], ['old_man', -42.9, 18.7, 180, 'cross'], ['priest', -45.3, 18.3, 0], ['trekker', -43.4, 15.1, 190, '', 'phone']], stalls: [['grain_seller', -43.6, 20, -90]], flocks: [[64, -44.2, 18.9, 1, 1.1]],
    walks: [{ way: [[-44.9, 20.3], [-48.6, 19.6], [-51.1, 18.6], [-49.9, 13.9], [-46, 14.8], [-44.6, 16]], who: ['tibetan_elder', 'old_woman', 'newar_woman', 'worshipper'], round: true, wide: 0.3 }],
  }),
  put('Kel Tole', [-39, 21.5], 9, {
    folk: [['newar_woman', -38.7, 23.3, -90, '', 'pray'], ['kurta_woman', -40.2, 20.2, -100], ['sari_woman', -41.9, 23.4, 80], ['man', -36.4, 21.6, 180], ['trekker', -36.9, 23.3, 200, '', 'phone']],
    walks: [{ way: [[-30, 17], [-34.5, 21.6], [-37, 22.8], [-41.5, 23.6], [-50, 26.6]], who: ['porter', 'man', 'kurta_woman', 'newar_woman', 'student', 'old_man', 'sari_woman'] }], waiting: [['fruit', -35.2, 20.6, 60]],
  }, { mats: [[-41, 18.5, -112, 3], [-38.8, 19.5, -105, 11, true], [-42.4, 24.8, 75, 3], [-39.9, 24.3, 75, 1]] }),
  put('Kathesimbhu', [-57, -46], 10, {
    folk: [['monk', -55.9, -46, 180, '', 'pray'], ['pilgrim', -55.6, -47.1, 180], ['old_woman', -54.9, -44.2, 180, 'cross'], ['tibetan_elder', -56.6, -43.5, 220], ['trekker', -54.6, -49.1, 150, '', 'phone']], walks: [{ way: round([-58.4, -46.3], 2.85), who: ['monk', 'tibetan_elder', 'old_woman', 'worshipper', 'kurta_woman', 'monk'], round: true, wide: 0.5 }], stalls: [['grain_seller', -55.4, -43.6, -90]], flocks: [[52, -55.2, -45.4, 0.9, 1.2]],
  }),
  put('Thahiti', [-34, -63], 9, { folk: [['kurta_woman', -38.3, -63.9, 0], ['sari_woman', -38.4, -62, 0], ['old_man', -36.9, -60.9, 200, 'cross']], walks: [{ way: round([-34, -63.1], 2.75), who: ['tibetan_elder', 'old_woman', 'monk'], round: true, wide: 0.3 }], waiting: [['rickshaw', -38.4, -66, 90]] }, { mats: [[-37.2, -64.3, 0, 0], [-37.2, -62.3, 0, 2]] }),
  put('Naradevi', [-109.4, -9.2], 8, { folk: [['worshipper', -109.9, -6.7, -90, '', 'pray'], ['newar_woman', -109, -6.5, -95, '', 'pray'], ['old_man', -107.1, -9.6, 0, 'cross'], ['drummer', -106.9, -7.2, 180]] }, { mats: [[-112.2, -10.8, -160, 4], [-106.7, -11, 10, 1]] }),
  put('Mahabouddha', [5.2, 45], 9, { folk: [['tibetan_elder', 5.2, 42, 90, '', 'pray'], ['student', 2.1, 47.2, -20, '', 'phone'], ['old_man', 7.6, 43.6, 160, 'cross']], walks: [{ way: round([5.2, 45], 3.15), who: ['old_woman', 'monk', 'kurta_woman'], round: true, wide: 0.2 }], flocks: [[22, 2.2, 43.2, 0.8, 0.6]] }),
  put('Itum Bahal', [-89.5, 7], 10, { folk: [['old_man', -91.6, 11.6, 0, 'cross'], ['man', -90.6, 12.2, -100, 'cross'], ['old_man', -91.2, 12.7, -60, 'cross'], ['man', -90.5, 11.3, 110, 'cross'], ['old_woman', -87.4, 6.2, 180, 'cross'], ['kurta_woman', -91.5, 2.6, 90], ['student', -88.6, 13.2, -90, '', 'phone']], flocks: [[26, -90.6, 5.6, 0.9, 0.7]] }),
  put('Yetkha Bahal', [-126.6, 12.2], 9, { folk: [['old_woman', -124.6, 12.5, 0, 'cross'], ['newar_woman', -124.5, 11.7, 20, 'cross'], ['old_man', -129.4, 11, 0, 'cross'], ['monk', -126.3, 14.9, -90, '', 'pray'], ['student', -122.6, 13.2, 180]], flocks: [[20, -128.9, 13.4, 0.5, 0.7]] }),
  put('Bangemudha', [-51, -19], 8, { folk: [['man', -49, -21.4, 200], ['worshipper', -49.2, -18.6, 180, '', 'pray'], ['office_worker', -53.6, -15.6, 0]], waiting: [['rickshaw', -48.9, -23.4, 75], ['rickshaw', -55.6, -14.6, 15]] }, { mats: [[-54.3, -15.9, -105, 0, true]] }),
  put('Chhetrapati', [-77.4, -73.9], 9, { folk: [['musician', -77.9, -74.1, 200, '', '', 0.42], ['musician', -76.8, -74.3, 250, '', '', 0.42], ['drummer', -77.3, -73.2, -90, '', '', 0.42], ['man', -80.1, -75.6, 30], ['student', -79.6, -76.5, 50], ['trekker', -78.9, -77, 65], ['old_man', -80.2, -73.6, 0, 'cross'], ['traffic_police', -79, -80.6, 90, 'direct']], stalls: [['tea_stall', -75.2, -79, 180]] }),

  // ---------------------------------------------------------------- 2. Thamel: its restaurants in courtyards (Thamel's own streets have people of their own: render/thamelyards.ts)
  put('Thamel House', [-19.6, -101], 6, { folk: [['returnee', -21, -99.8, 90, '', 'hold'], ['barista', -18.5, -98.9, -90, '', 'hold'], ['trekker', -17.5, -98.4, -160], ['trendy_woman', -21.6, -98.3, -40, '', 'phone']] }),
  put('The Courtyard', [-18.6, -91.2], 6, { folk: [['guitarist', -19.5, -88.6, -60], ['trekker', -16.8, -89.7, 180, '', 'phone'], ['barista', -20.3, -89.6, 0, '', 'hold'], ['returnee', -16.2, -91.7, -110]] }),
  put('Central Courtyard', [-10, -99.6], 6, { folk: [['tibetan_elder', -10, -97.1, -90, '', 'pray'], ['trekker', -11.9, -97.6, 0, '', 'phone'], ['barista', -8.1, -100.4, 200, '', 'hold'], ['creative', -8.5, -97.5, 160]], flocks: [[10, -11.6, -98.8, 0.4, 0.4]] }),
];

/** What the shops of a street sell: the first spot that holds it has it. */
const TRADE: [XY, number, Trade[]][] = [
  [[-38, 21], 12, ['brass', 'wool', 'cloth', 'brass', 'ritual', 'topi']], [[-58, 29], 15, ['beads', 'cloth', 'wool', 'beads', 'topi', 'cloth']], [[-84, 33], 15, ['topi', 'ritual', 'cloth', 'brass', 'beads']], [[-51, -19], 12, ['brass', 'electric', 'plastic', 'topi', 'cloth']],
  [[5, 45], 15, ['electric', 'plastic', 'electric', 'cycle', 'books']], [[-109, -9], 14, ['spice', 'ghee', 'ritual', 'grain']], [[-34, -63], 13, ['cycle', 'plastic', 'books', 'topi', 'sweets']], [[-57, -46], 11, ['ritual', 'wool', 'books']], [[40, 8], 12, ['books', 'topi', 'cloth', 'sweets']], [[-80, -77], 13, ['sweets', 'books', 'cloth', 'ghee']], [[-126, 12], 11, ['grain', 'ghee', 'plastic']], [[-142, 82], 14, ['spice', 'grain', 'ritual', 'brass']], [[-165, 100], 14, ['brass', 'grain', 'ghee']],
  // (Ason's own streets, past where Ason ends)
  [[0, 0], 50, ['spice', 'cloth', 'grain', 'electric', 'topi', 'plastic', 'sweets', 'cycle']],
];
export const trades = (p: readonly [number, number]): Trade[] | undefined => TRADE.find(([c, r]) => Math.hypot(c[0] - p[0], c[1] - p[1]) < r)?.[2];
