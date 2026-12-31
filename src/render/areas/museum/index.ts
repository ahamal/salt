// The National Museum at Chhauni: Bhimsen Thapa's arsenal of 1819, white, after the French, with its brick gallery of 1943 in the old manner of the valley, and a third in the manner of the hills north.
// The gallery is after a photograph; of the others no outside was found: their outlines are the map's, their fronts ours.
import { BRICK, mid, STONE } from '../../basantapur/kit';
import { flatPoly, lamp, M, pave, type Area } from '../engine';
import { gompa, lion, nepalFlag, rana } from '../parts';
import { institution } from '../more';
import { museum } from '../seen';
import data from '../data/museum.json';

const m = (v: number) => v * M, T = 21;
export default {
  title: 'The National Museum, Chhauni', data: data as unknown as Area['data'], modern: 0.85, storeys: () => 3, busy: 150, thick: 2.6,
  views: { 'The old arsenal': [18, -22, 66, 175, 14, 1.6], 'The gallery of 1943': [-6.8, 0, 60, 21, 8, 1.6], 'The Buddha gallery': [-46, -12, 56, -50, 22, 1], 'Guns on the lawn': [10, 34, 34, 20, 18, 0.4], 'The Army’s museum': [70, -102, 120, 20, 30, 0], 'From above': [0, -10, 300, 0, 62, 0] },
  draw(s) {
    s.piece('The lawns', k => flatPoly(k, [[-68, -44], [-20, -46], [44, -28], [108, -6], [84, 82], [-46, 74], [-74, 20]], 0.008, 0x77a552)); pave(s, 'The way in', [[-14, 14], [1, 20], [-5, 46], [-17, 42]], 'brick', { lie: T, up: 0.02 });
    s.place('The old arsenal', 24.5, -20, T + 180, k => { rana(k, m(18), m(7.2), 2, { front: 3, shut: 0x5a4632, pediment: true, storey: 2.0 }); }); s.place('The arsenal’s arm', 16, -10, T, k => { rana(k, m(7), m(9), 2, { front: 0, shut: 0x5a4632, storey: 2.0 }); });
    s.place('The gallery of 1943', -6.8, -2.6, T, k => museum(k)); s.many('Hedges before it', [[-22, 19], [-14, 22], [3, 28], [11, 31], [-26, 25], [16, 37]].map(([x, y]) => [x, y, T]), (k, i) => { k.b.box(i > 3 ? 2.6 : 2.2, i > 3 ? 1.1 : 0.7, 1.1, 0, i > 3 ? 0.55 : 0.35, 0, 0x3f6a34).lump(0.9, 0.7, i > 3 ? 0.9 : 0.4, i > 3 ? 1.3 : 0.9, 0, 0x4a7a3a); }); s.many('Lions at the walk', [[-15.4, 34, T], [-3.4, 38.6, T]], k => { k.b.box(0.9, 0.8, 1.2, 0, 0.4, 0, 0xe0d8c8); lion(Object.assign(Object.create(Object.getPrototypeOf(mid(k, 0, 0, 0))), mid(k, 0, 0, 0), { oy: 0.76 }), 0, 0, 0.9, 0x8a7f6c, 0x6f6656, STONE); }); s.place('The basin', -8.8, 23.6, T, k => { k.b.prism(8, 3.4, 0.4, 0, 0.2, 0, 0xe6dfcc).prism(8, 3.0, 0.04, 0, 0.41, 0, 0x6fb0c0); for (let i = 0; i < 8; i++) k.b.lump(0.36, 0.34, Math.cos(i * 0.785) * 1.55, 0.6, Math.sin(i * 0.785) * 1.55, i % 2 ? 0x3f7a38 : 0xd8508a); });
    s.place('The Buddha gallery', -52, -10, T, k => gompa(k, m(7), m(18), 2, { wall: 0xe6cfa0, porch: 0.9 })); s.place('A small gallery', -10.5, -31, T, k => institution(k, [[-5, -7], [5, -7], [5, 7], [-5, 7]], 2, { c: BRICK, roof: 'red', roofC: 0xa66b4e })); s.place('A small gallery', -29, 17.5, T, k => institution(k, [[-5, -7], [5, -7], [5, 7], [-5, 7]], 1, { c: BRICK, roof: 'red', roofC: 0xa66b4e })); s.place('The office', 10, 45.5, T, k => institution(k, [[-9, -4], [9, -4], [9, 4], [-9, 4]], 2, { c: 0xe9e0cc, roof: 'red', roofC: 0xa66b4e })); s.place('The hall', 79.5, 30, T, k => institution(k, [[-13, -13], [13, -13], [13, 13], [-13, 13]], 3, { c: BRICK, ribbon: true }));
    s.many('Old guns', [[-6, 34, 30], [2, 37, 24], [10, 39.4, 20], [-30, -28, 200], [44, 6, 60]], k => { for (const e of [-1, 1]) for (let i = 0; i < 8; i++) k.b.box(0.07, 0.5, 0.06, e * 0.4, 0.32, 0, i % 2 ? 0x5a3a26 : 0x3a2a20, { rx: (i * Math.PI) / 8 }); k.b.prism(10, 0.26, 1.9, 0, 0.56, 0.4, 0x3a3e40, { rx: Math.PI / 2, tx: 0.7, tz: 0.7 }).box(0.24, 0.18, 1.5, 0, 0.3, -0.6, 0x5a3a26, { rx: 0.24 }); for (let i = 0; i < 4; i++) k.b.lump(0.17, 0.17, 0.75, 0.09, -0.3 + i * 0.18, 0x2a2e30); }); s.place('The flag', 34, 6, 0, k => nepalFlag(k, 0, 0, 5.4, 1.2)); s.many('Lamps', [[-14, 30, 0], [6, 34, 0], [36, -4, 0], [-30, -34, 0]], k => lamp(k)); void STONE; void mid;
  },
  folk(f) { f.gather(-2, 32, 0, 8, 12, false, ['student', 'student', 'student', 'trekker', 'kurta_woman', 'man']); f.add('security_guard', -4, 21, -1.2, 0, 'guard'); f.add('soldier', 46, -34, 1.6, 0, 'guard'); f.gather(22, -6, 0, 5, 5); f.cow(60, 60, 0.6, 2); },
} satisfies Area;
