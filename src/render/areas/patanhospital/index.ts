// Patan Hospital at Lagankhel: low ranges of brick round small courts, built in 1982. (The outlines are the map's.)
import { mid } from '../../basantapur/kit';
import { flatPoly, lamp, sign, umbrella, wires, type Area } from '../engine';
import { institution } from '../more';
import { nepalFlag } from '../parts';
import data from '../data/patanhospital.json';

const D = data as unknown as Area['data'], O = D.own!;
export default {
  title: 'Patan Hospital', data: D, modern: 0.85, storeys: () => 3.5, busy: 190, thick: 3,
  views: { 'Patan Hospital': [-10, 0, 170, 24, 28, 0], 'Its door': [20, 46, 60, 20, 12, 1], 'From above': [0, 0, 330, 0, 62, 0] },
  draw(s) {
    s.piece('The ground', k => flatPoly(k, [[-81, -61], [-69, -69], [15, -38], [116, 2], [116, 23], [94, 60], [30, 72], [-73, 30], [-112, -30]], 0.01, 0x8fa868)); s.piece('The ranges', k => { const B = 0xb0573c, W = 0xe9dfca; institution(k, O['278983297'], 3, { c: B, band: W, roof: 'red', ribbon: true }); institution(k, O['452116516'], 4, { c: B, band: W, ribbon: true, seed: 3 }); institution(k, O['497589938'], 3, { c: B, band: W, roof: 'red' }); institution(k, O['497589942'], 3, { c: B, band: W }); institution(k, O['452116517'], 2, { c: B, band: W, roof: 'red' }); institution(k, O['208683512'], 2, { c: B, band: W, roof: 'red' }); institution(k, O['341390396'], 2, { c: W, band: B }); institution(k, O['341390802'], 2, { c: B, band: W }); }); s.place('Its board', 24, 74, 18, k => { k.b.box(4.4, 0.8, 0.2, 0, 2.2, 0, 0x2a5fa0).box(0.2, 2.0, 0.2, -2, 1, 0, 0xc9c2b4).box(0.2, 2.0, 0.2, 2, 1, 0, 0xc9c2b4); sign(mid(k, 0, 0, 0), 0, 2.2, 4, 0.5, 1, 0.14); }); s.place('A flag', 40, 72, 0, k => nepalFlag(k, 0, 0, 5, 1)); s.many('Fruit sellers', [[6, 78, 18], [48, 84, 18], [60, 88, 18]], (k, i) => { umbrella(k.b, 0, 0, 0, 1, [0xd8322b, 0x2a6fc0, 0xe0a020][i]); k.b.box(1.2, 0.5, 0.7, 0, 0.25, 0.3, 0x8a5a38); for (let j = 0; j < 12; j++) k.b.lump(0.17, 0.16, -0.5 + (j % 6) * 0.2, 0.58, 0.16 + Math.floor(j / 6) * 0.26, [0xe88a2a, 0xc8202c, 0xe8c83a][j % 3]); }); s.many('Lamps', [[0, 60, 0], [-60, 36, 0], [80, 80, 0]], k => lamp(k, false)); wires(s, 'Wires', [[-70, 60], [-24, 74], [26, 90], [76, 108]]);
  },
  folk(f) { f.gather(24, 66, 0, 9, 16, false, ['nurse', 'man', 'nurse', 'sari_woman', 'old_woman', 'old_man', 'student', 'kurta_woman']); f.vehicle('ambulance', 40, 66, 0.3); f.vehicle('towntaxi', 54, 76, 0.3); f.stall('tea_stall', -8, 70, 0.3); },
} satisfies Area;
