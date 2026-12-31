// Pulchowk: the engineers' campus of brick on its shady hill, the mall at the foot of the road, and beside it the stupa that Ashoka is said to have raised, the western of his four.
import { gajur, mid } from '../../basantapur/kit';
import { flatPoly, lamp, M, sign, tree, wires, type Area } from '../engine';
import { institution } from '../more';
import { chaitya, GILT2, goldShrine, lathe, nepalFlag, SOOT, WHITE } from '../parts';
import data from '../data/pulchowk.json';

const D = data as unknown as Area['data'], O = D.own!, m = (v: number) => v * M, S = [-224, 267];
export default {
  title: 'Pulchowk', data: D, modern: 0.93, storeys: () => 3.8, busy: 340, thick: 1.8, fog: [140, 320],
  views: { 'The campus': [60, -150, 150, 160, 24, 1], 'The library': [128, -221, 80, 40, 20, 1], 'Labim Mall': [-118, 255, 120, 150, 20, 1.6], 'Ashoka’s stupa': [S[0], S[1], 40, 60, 18, 1], 'From above': [0, 0, 620, 0, 62, 0] },
  draw(s) {
    s.piece('The campus', k => institution(k, O['15654479'], 3, { c: 0xb0573c, band: 0xe6dcc8, ribbon: true, seed: 2 })); s.piece('The library', k => institution(k, O['183402406'], 3, { c: 0xb0573c, band: 0xe6dcc8, ribbon: true, seed: 5 })); s.place('A flag', 40, -200, 0, k => nepalFlag(k, 0, 0, 5.4, 1.1));
    s.piece('Labim Mall', k => { institution(k, O['134726867'], 5, { c: 0x8a5a44, band: 0xd8cfc0, ribbon: true, glass: 0x3f6a82, storey: 1.9 }); const p = O['134726867'], c = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; k.b.prism(20, m(15), 1.0, c[0] * M, 10.4, c[1] * M, 0x6f9ab0, { tx: 0.5, tz: 0.5 }); }); s.place('Its boards', -118, 214, 210, k => { for (let i = 0; i < 4; i++) sign(mid(k, 0, 0, 0), 0, 3 + i * 1.8, 5.6 - i * 0.6, 1.2, i * 5 + 1, 0.4); });
    // ---- a mound of brick gone green with four chapels, a square box and a stubby pile of steps on it
    s.piece('Its ground', k => flatPoly(k, Array.from({ length: 16 }, (_, i) => [S[0] + Math.cos(i * 0.3927) * 17, S[1] + Math.sin(i * 0.3927) * 17]), 0.014, 0xb8694c)); s.place('Ashoka’s stupa', S[0], S[1], 10, k => { lathe(k, 0, 0, [[11.2, 0], [11.2, 0.8], [10.6, 0.85], [10.4, 1.5], [9.6, 3.0], [8.0, 4.6], [5.6, 5.9], [3, 6.6], [1.4, 6.8]].map(v => v.map(m)), 36, (i, j) => (j < 2 ? 0xa8654c : (i * 7 + j * 3) % 5 ? 0x7a9a54 : 0x8aa85e)); k.b.box(m(2.6), m(1.5), m(2.6), 0, m(7.4), 0, WHITE).box(m(3.0), m(0.2), m(3.0), 0, m(8.2), 0, GILT2); for (let i = 0; i < 9; i++) k.b.box(m(2.2 - i * 0.18), m(0.34), m(2.2 - i * 0.18), 0, m(8.5 + i * 0.34), 0, i % 2 ? 0xb0603f : 0xa8543a); gajur(k, 0, 0, m(11.6), 0.6); for (let q = 0; q < 4; q++) { const f = mid(k, 0, 0, q); goldShrine(k, Object.assign(Object.create(Object.getPrototypeOf(f)), f, { ox: f.nx * m(9.6), oz: f.nz * m(9.6), oy: 0 }), 0, m(2.4), m(4.2), m(2.0)); } }); s.many('Stones', [[-210, 280, 0], [-238, 280, 0], [-208, 256, 0]], k => chaitya(k, 0, 0, 1.8, SOOT)); s.piece('Trees by it', k => { for (const [x, y] of [[-240, 254], [-212, 286], [-206, 262]]) tree(k.b, x * M, y * M, 0, 4.6, 1.7, 15, x); });
    s.many('Lamps', Array.from({ length: 9 }, (_, i) => [-190 + i * 22, 180 + i * 18, 0]), k => lamp(k, false)); wires(s, 'Wires', [[-250, 140], [-210, 170], [-170, 200], [-60, 280], [-20, 310]]);
  },
  folk(f) { f.gather(40, -178, 0, 16, 18, false, ['student', 'student', 'kurta_woman', 'student', 'guitarist', 'trendy_man', 'creative']); f.gather(-126, 206, 0, 9, 14, false, ['trendy_woman', 'trendy_man', 'student', 'party_woman', 'barista', 'coat_woman', 'scooter_girl']); f.stall('snack_seller', -140, 200, 0.6); f.stall('tea_stall', 14, -166, 0.4); f.gather(S[0], S[1] + 14, 0, 4, 4, true, ['worshipper', 'monk', 'old_woman']); },
} satisfies Area;
