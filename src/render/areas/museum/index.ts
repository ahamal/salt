// The National Museum at Chhauni: Bhimsen Thapa's arsenal of 1819, white, after the French, with its brick gallery of 1943 in the old manner of the valley, and a third in the manner of the hills north.
// Of the outsides few photographs were to be had: the outlines are the map's, the fronts after descriptions and what is known of such houses.
import { bricks, BRICK, course, doors, jhya, mid, STONE, wallAt } from '../../basantapur/kit';
import { restCourt } from '../more';
import { flatPoly, lamp, M, pave, type Area } from '../engine';
import { gompa, nepalFlag, rana } from '../parts';
import { institution } from '../more';
import data from '../data/museum.json';

const m = (v: number) => v * M, T = 21;
export default {
  title: 'The National Museum, Chhauni', data: data as unknown as Area['data'], modern: 0.85, storeys: () => 3, busy: 150, thick: 2.6,
  views: { 'The old arsenal': [18, -22, 66, 175, 14, 1.6], 'The brick gallery': [-7, -2, 70, 24, 24, 1], 'The Buddha gallery': [-46, -12, 56, -50, 22, 1], 'Guns on the lawn': [10, 34, 34, 20, 18, 0.4], 'The Army’s museum': [70, -102, 120, 20, 30, 0], 'From above': [0, -10, 300, 0, 62, 0] },
  draw(s) {
    s.piece('The lawns', k => flatPoly(k, [[-68, -44], [-20, -46], [44, -28], [108, -6], [84, 82], [-46, 74], [-74, 20]], 0.008, 0x77a552)); pave(s, 'The way in', [[-8, 22], [6, 26], [2, 44], [-12, 40]], 'brick', { lie: T, up: 0.02 });
    s.place('The old arsenal', 24.5, -20, T + 180, k => { rana(k, m(18), m(7.2), 2, { front: 3, shut: 0x5a4632, pediment: true, storey: 2.0 }); }); s.place('The arsenal’s arm', 16, -10, T, k => { rana(k, m(7), m(9), 2, { front: 0, shut: 0x5a4632, storey: 2.0 }); });
    s.place('The brick gallery', -6.8, -2.6, T, k => { restCourt(k, [-16.6, -17.2, 16.6, 17.2], [-7.5, -8, 7.5, 8], { H: 3.6, way: [0], brick: BRICK, tile: 0xa66b4e }); const f = wallAt(k, 0, 0, 0, m(16.6), m(17.2)), L = m(33.2); f.box(L / 2, 1.8, 0.3, 3.6, 3.6, 0.6, BRICK); const g = Object.assign(Object.create(Object.getPrototypeOf(f)), f, { ox: f.ox, oz: f.oz + 0.6 }); bricks(g, L / 2 - 1.8, L / 2 + 1.8, 0, 3.6, BRICK, 4); course(g, L / 2 - 1.8, L / 2 + 1.8, 1.9); doors(g, L / 2, 0.1, 0.9, 1.35, 0x5c3b27, 1); jhya(g, L / 2, 2.7, 1.3, 0.8, true, 0.3); });
    s.place('The Buddha gallery', -52, -10, T, k => gompa(k, m(7), m(18), 2, { wall: 0xe6cfa0, porch: 0.9 })); s.place('A small gallery', -10.5, -31, T, k => institution(k, [[-5, -7], [5, -7], [5, 7], [-5, 7]], 2, { c: BRICK, roof: 'red', roofC: 0xa66b4e })); s.place('A small gallery', -29, 17.5, T, k => institution(k, [[-5, -7], [5, -7], [5, 7], [-5, 7]], 1, { c: BRICK, roof: 'red', roofC: 0xa66b4e })); s.place('The office', 10, 45.5, T, k => institution(k, [[-9, -4], [9, -4], [9, 4], [-9, 4]], 2, { c: 0xe9e0cc, roof: 'red', roofC: 0xa66b4e })); s.place('The hall', 79.5, 30, T, k => institution(k, [[-13, -13], [13, -13], [13, 13], [-13, 13]], 3, { c: BRICK, ribbon: true }));
    s.many('Old guns', [[-6, 34, 30], [2, 37, 24], [10, 39.4, 20], [-30, -28, 200], [44, 6, 60]], k => { for (const e of [-1, 1]) for (let i = 0; i < 8; i++) k.b.box(0.07, 0.5, 0.06, e * 0.4, 0.32, 0, i % 2 ? 0x5a3a26 : 0x3a2a20, { rx: (i * Math.PI) / 8 }); k.b.prism(10, 0.26, 1.9, 0, 0.56, 0.4, 0x3a3e40, { rx: Math.PI / 2, tx: 0.7, tz: 0.7 }).box(0.24, 0.18, 1.5, 0, 0.3, -0.6, 0x5a3a26, { rx: 0.24 }); for (let i = 0; i < 4; i++) k.b.lump(0.17, 0.17, 0.75, 0.09, -0.3 + i * 0.18, 0x2a2e30); }); s.place('The flag', 34, 6, 0, k => nepalFlag(k, 0, 0, 5.4, 1.2)); s.many('Lamps', [[-14, 30, 0], [6, 34, 0], [36, -4, 0], [-30, -34, 0]], k => lamp(k)); void STONE; void mid;
  },
  folk(f) { f.gather(-2, 32, 0, 8, 12, false, ['student', 'student', 'student', 'trekker', 'kurta_woman', 'man']); f.add('security_guard', -4, 21, -1.2, 0, 'guard'); f.add('soldier', 46, -34, 1.6, 0, 'guard'); f.gather(22, -6, 0, 5, 5); f.cow(60, 60, 0.6, 2); },
} satisfies Area;
