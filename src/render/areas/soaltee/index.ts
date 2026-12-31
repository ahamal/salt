// The Soaltee at Tahachal: the first of the great hotels, its long wings on a garden with a pool, in what was a Rana's ground. (The outlines are the map's; the fronts ours, no free photograph being found.)
import { flatPoly, lamp, M, sign, tree, umbrella, wires, type Area } from '../engine';
import { institution } from '../more';
import { mid } from '../../basantapur/kit';
import { nepalFlag, rana } from '../parts';
import data from '../data/soaltee.json';

const D = data as unknown as Area['data'], O = D.own!, G = [[-66, -198], [-100, -131], [-118, -56], [-141, 30], [-60, 44], [40, 30], [120, 60], [178, -40], [140, -120], [60, -180]];
export default {
  title: 'The Soaltee', data: D, modern: 0.93, storeys: () => 3.6, busy: 230, thick: 2.2, fog: [130, 300],
  views: { 'The Soaltee': [40, -80, 170, 26, 24, 1], 'The pool': [134, -26, 50, 40, 26, 0], 'Its door': [28, -70, 70, 10, 12, 1.6], 'The garden': [-60, -60, 100, -30, 26, 0], 'From above': [0, 0, 420, 0, 62, 0] },
  draw(s) {
    s.piece('The garden', k => { flatPoly(k, G, 0.012, 0x6d9f4a); for (let i = 0; i < 44; i++) { const x = -110 + ((i * 47) % 260), y = -170 + ((i * 71) % 200); if (Object.values(O).some(p => { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length, r = Math.max(...p.map(q => Math.hypot(q[0] - cx, q[1] - cy))); return Math.hypot(x - cx, y - cy) < r + 5; }) || Math.hypot(x - 134, y + 26) < 24 || x < -100 + (y > 0 ? 0 : 16)) continue; if (i % 3) tree(k.b, x * M, y * M, 0, 4.2, 1.6, 13, i, i % 2); else k.b.lump(1.0, 0.7, x * M, 0.3, y * M, [0xd8508a, 0xe8b428, 0x4f8c42][i % 9 / 3 | 0]); } });
    s.piece('The wings', k => { institution(k, O['905051326'], 6, { c: 0xefe7d8, band: 0xb0573c, seed: 2 }); institution(k, O['905051329'], 6, { c: 0xefe7d8, band: 0xb0573c, seed: 3 }); institution(k, O['650527521'], 4, { c: 0xb8644a, seed: 4 }); institution(k, O['903307025'], 2, { c: 0xe6dcc8, ribbon: true }); institution(k, O['903307026'], 2, { c: 0xe6dcc8, ribbon: true }); institution(k, O['342318150'], 1, { c: 0xe6dcc8, ribbon: true, storey: 2.2 }); institution(k, O['650568857'], 2, { c: 0xe6dcc8, roof: 'red' }); institution(k, O['238401248'], 9, { c: 0xe0d2b8, band: 0x7a5a42, ribbon: true }); }); s.place('An old wing', -88, -98, 40, k => rana(k, 4.2, 2.7, 2, { front: 3 })); s.place('Its porch', 28, -44, -42, k => { k.b.box(6, 0.2, 3.4, 0, 2.3, 0, 0xb0573c); for (const e of [-2.6, 2.6]) for (const v of [-1.3, 1.3]) k.b.prism(12, 0.3, 2.2, e, 1.1, v, 0xf4efe2); sign(mid(k, 0, 0, 0), 0, 2.56, 3.6, 0.4, 1, 1.74); });
    s.place('The pool side', 134, -26, -42, k => { for (let i = 0; i < 8; i++) { k.b.box(0.42, 0.1, 1.0, -3.4 + i * 0.95, 0.2, 4.8, 0xf4efe2); if (i % 2) umbrella(k.b, -3 + i * 0.95, 5.2, 0, 0.8, 0x2a6fc0); } }); s.many('Flags', [[24, -28, 0], [28, -25, 0], [32, -22, 0]], k => nepalFlag(k, 0, 0, 5, 0.9)); s.many('Lamps', [[10, 0, 0], [40, 10, 0], [-40, -10, 0], [-70, -30, 0], [90, -20, 0]], k => lamp(k)); wires(s, 'Wires', [[-140, 60], [-90, 66], [-40, 72], [10, 80], [60, 92]]);
  },
  folk(f) { f.gather(28, -34, 0, 7, 9, false, ['returnee', 'businessman', 'businesswoman', 'silk_lady', 'formal_man', 'security_guard', 'cabin_crew']); f.vehicle('towntaxi', 36, -26, 0.7); f.vehicle('hilljeep', 20, -22, 0.7); f.add('bride', -50, -30, 1, 0); f.add('groom', -48.4, -29, 1, 0); f.gather(-46, -24, 1, 7, 12, true, ['wedding_guest', 'silk_lady', 'formal_man', 'wedding_guest', 'sari_woman']); },
} satisfies Area;
