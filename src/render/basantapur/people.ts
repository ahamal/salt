// Who is in the square, and what they are doing there: the sixty kinds of people of render/art/citizens.ts, put where each is seen in photographs of it. Places are in blocks.
import * as THREE from 'three';
import { citizen } from '../art/citizens';
import { CycleRickshawArt } from '../art/vehicles';
import { makeCow } from '../art/cow';
import { rnd, type Perch } from './kit';
import { crowd as gather, SIZE, IDLE, E, SOUTH, W, N, S, type Crowd, type XY } from './crowd';

export function people(group: THREE.Group, perch: Perch[]): Crowd {
  const { add, stall, walk, sit, flock, near, ticks, done } = gather(group, perch); let seed = 200; const rand = (k: number) => rnd(seed++, k); void rand;
  // ---- walking through: up the street of the temples, along the front, round the square, across Nasal Chowk
  walk([[44, 1], [41.4, 3], [36.8, 7.6], [30.4, 13], [30.4, 19.6], [25.6, 26.2], [22.6, 31], [21.6, 35.4], [22.4, 42.6], [30, 42.4]], ['man', 'kurta_woman', 'trekker', 'sari_woman', 'porter', 'student', 'monk', 'newar_woman', 'office_worker', 'old_man', 'man', 'kurta_woman', 'trekker', 'trendy_woman', 'worshipper', 'businessman', 'man', 'sari_woman']);
  walk([[24, 43], [40, 42.6], [62, 43.1]], ['man', 'kurta_woman', 'student', 'trendy_man', 'old_woman', 'trekker', 'sari_woman', 'man', 'porter', 'coat_woman', 'monk', 'formal_man', 'student', 'kurta_woman']);
  walk([[41.6, 21.1], [40.4, 20.7], [34.4, 20.9], [30.2, 20.6]], ['trekker', 'man', 'sari_woman', 'student', 'worshipper']); walk([[28.2, 46.8], [47.6, 49.6], [47.4, 52.3], [28.2, 52.2], [28.2, 49.6], [44, 49.5]], ['trekker', 'trendy_woman', 'man', 'kurta_woman', 'guitarist', 'trekker', 'student', 'returnee'], false);
  walk([[45.6, 23.4], [45.4, 29], [44.5, 36], [44.5, 42]], ['trekker', 'man', 'kurta_woman', 'student']); walk([[1, 39.6], [5.6, 38], [12.6, 37.8], [14, 42.4], [22, 42.6]], ['man', 'sari_woman', 'student', 'old_man', 'porter', 'kurta_woman']); walk([[16.2, 30.6], [21.2, 31.2]], ['man', 'worshipper']);

  // ---- at the gate and before the gods
  add('soldier', 42.05, 19.2, W); add('soldier', 41.9, 22.1, W, 0, 'guard'); add('worshipper', 41.0, 18.9, 0, 0, '', 'pray'); add('sari_woman', 40.8, 18.4, 0.2, 0, '', 'pray'); add('trekker', 39.8, 20.4, 0.1, 0, '', 'phone'); add('trekker', 40.1, 21.6, 0.15);
  add('worshipper', 31.4, 14.4, E, 0, '', 'pray'); add('sari_woman', 31.2, 15.4, 0.1, 0, '', 'pray'); add('old_woman', 31.0, 13.7, -0.2, 0, '', 'pray'); add('man', 30.6, 14.9, 0, 0, '', 'pray'); add('priest', 32.0, 16.4, 0.9); add('newar_woman', 30.7, 15.9, 0.2, 0, '', 'hold');
  add('worshipper', 29.0, 21.2, SOUTH - Math.PI, 0, '', 'pray'); add('kurta_woman', 29.7, 21.0, S - 0.3 - Math.PI, 0, '', 'pray'); add('worshipper', 5, 36.6, N, 0, '', 'pray'); add('sari_woman', 5.8, 36.8, N + 0.3, 0, '', 'pray'); stall('flower_seller', 7.4, 36.0, SOUTH); stall('flower_seller', 28.0, 20.2, N * 1.0);

  // ---- sitting on the steps, which is what the steps are for: `r` is how far out the step is, in drawing units, and `h` its height
  const step = (i: number, n: number, a: number, b: number, H: number) => [a + ((b - a) * i) / (n - 1) - 0.14, (H * (i + 1)) / n] as const, crowd = ['student', 'man', 'kurta_woman', 'trekker', 'old_man', 'trendy_man', 'sari_woman', 'student', 'trendy_woman', 'man', 'guitarist', 'office_worker'];
  for (let i = 0; i < 13; i++) { const k = [1, 2, 3, 4, 5, 6, 8][i % 7], [r, h] = step(k, 9, 5.3, 2.35, 3.05), q = i % 3 ? 3 : 0; sit(crowd[i % 12], 11.4, 33.2, q, (i % 2 ? 1 : -1) * (1.2 + rnd(i, 1) * (r - 1.6)), r, h); }
  for (let i = 0; i < 12; i++) { const [r, h] = step([0, 1, 2, 3, 4][i % 5], 5, 3.15, 1.95, 1.35); sit(crowd[(i + 4) % 12], 18.8, 39.5, [0, 3, 2, 1][i % 4], (rnd(i, 9) - 0.5) * 2 * (r - 0.4), r, h); } sit('sadhu', 18.8, 39.5, 3, 0.5, 2.75, 0.54); sit('sadhu', 18.8, 39.5, 3, -0.6, 2.75, 0.54);
  for (let i = 0; i < 7; i++) sit(crowd[(i + 7) % 12], 17.5, 26.4 + (i % 2 ? 0.0 : 0.0), 0, -3.3 + i * 1.1 + (i > 2 ? 0.5 : 0), i % 2 ? 3.2 : 2.65, i % 2 ? 0.36 : 0.72); for (let i = 0; i < 7; i++) { const [r, h] = step(i % 3, 3, 3.25, 2.5, 0.9); sit(crowd[(i + 2) % 12], 37.2, 16.9, [0, 1, 3, 0, 1][i % 5], (rnd(i, 4) - 0.5) * 2 * (r - 0.4), r, h); } for (let i = 0; i < 4; i++) { const [r, h] = step(i % 3, 3, 2.75, 1.95, 0.85); sit(crowd[(i + 9) % 12], 26.9, 15.6, 3, (i - 1.5) * 0.5, r - 0.05, h); } sit('sadhu', 24.9, 18.9, 3, 0, 0.98, 0.2);

  // ---- the sellers in the square, behind their tables, and those looking
  const T: XY[] = []; for (const y of [48.3, 50.9, 53.4]) for (let i = 0; i < 6; i++) if (!(y === 50.9 && i === 5) && !(y === 53.4 && i < 1)) T.push([29.2 + i * 3.35, y]);
  T.forEach(([x, y], i) => { add(['shopkeeper', 'man', 'newar_woman', 'old_man', 'tibetan_elder', 'sari_woman'][i % 6], x + (rnd(i, 1) - 0.5) * 0.9, y - 0.68, SOUTH, 0.012, i % 3 === 1 ? '' : 'cross', i % 4 === 2 ? 'phone' : ''); if (i % 2 === 0) add(['trekker', 'returnee', 'kurta_woman', 'trekker', 'trendy_woman'][(i / 2) % 5], x + 0.4, y + 0.85, N, 0.012, '', i % 4 ? 'fold' : ''); });
  stall('tea_stall', 34.6, 46.5, SOUTH); stall('snack_seller', 41.6, 46.5, SOUTH); stall('veg_seller', 22.0, 37.2, W); stall('veg_seller', 22.0, 38.5, W); stall('grain_seller', 33.8, 21.6, W); stall('grain_seller', 30.2, 22.2 - 0.7, N); stall('veg_seller', 12.4, 41.4, E); stall('veg_seller', 9.6, 42.6, SOUTH); stall('flower_seller', 8.0, 42.6, SOUTH); stall('cobbler', 24.7, 28.9, W + 0.45); add('balloon_seller', 27.4, 43.6, SOUTH); add('balloon_seller', 38.6, 45.9, SOUTH); add('police', 25.4, 42.2, W); add('traffic_police', 60.2, 42.6, SOUTH, 0, 'direct'); add('musician', 27.6, 45.9, SOUTH); add('sweeper', 24.2, 33.6, W, 0, 'sweep'); add('drummer', 21.0, 25.2, 0.3); add('man', 32.6, 47, N, 0, '', 'fold'); add('old_man', 33.4, 47.2, N, 0, '', 'fold');
  // the living goddess's own doorway, and a few in the palace courts
  add('kurta_woman', 22.0, 43.7, N + Math.PI, 0, '', 'pray'); add('trekker', 23.0, 43.6, SOUTH, 0, '', 'phone'); add('newar_woman', 20.4, 43.8, SOUTH); add('trekker', 46.6, 27.2, -1.9); add('trekker', 47.3, 27.6, 2.6); add('man', 47.2, 26.8, -2.4); add('soldier', 46.3, 23.1, SOUTH, 0, 'guard'); add('kurta_woman', 48.7, 33.4, 2.2, 0, '', 'phone'); add('trendy_man', 48.1, 33.9, 0.8); add('student', 56.2, 35.6, 1.2); add('student', 55.4, 35.3, -0.4); add('trekker', 45.1, 32.5, 0.2, 0, '', 'phone');

  // ---- rickshaws waiting in a row, two cows among the pigeons
  [[13.8, 45.6, 0.2], [15.6, 46.0, 0.1], [17.3, 46.3, -0.05], [25.0, 46.6, 1.5], [24.8, 48.6, 1.6]].forEach(([x, y, h], i) => { const v = new CycleRickshawArt([0xc92a2a, 0x2a6fc0, 0x3f8f4a, 0xd0862a, 0x7a3f9a][i], citizen('rickshaw_puller').look(i + 1)); v.group.scale.setScalar(SIZE); v.group.position.set(x, 0, y); v.group.rotation.y = h; group.add(v.group); ticks.push(dt => v.update(dt, { speed: 0, ...IDLE })); });
  for (const [x, y, h, s] of [[29.6, 17.6, 0.6, 1], [34.9, 8.2, 2.4, 2], [12.6, 39.6, -0.4, 0]] as number[][]) { const c = makeCow(s); c.group.position.set(x, 0.01, y); c.group.rotation.y = h; group.add(c.group); ticks.push((_, t) => c.update(t)); }

  // ---- the pigeons: a carpet of them round the king's column, more along the roofs over it, and a second flock in Maru
  flock(230, 34, 17.5, near(34, 15.5, 9), [[32.2, 20.8, 1.9, 0.9], [31.0, 17.8, 1.0, 1.7], [33.2, 18.1, 1.2, 1.5]], 0.62); flock(90, 15, 36, near(15, 34, 9), [[15.4, 36.6, 1.4, 1.2], [21.4, 33.4, 1.0, 1.6]], 0.4); flock(40, 22, 46, near(22, 47, 8), [[23, 42.4, 1.5, 0.7]], 0.3);
  return done();
}
