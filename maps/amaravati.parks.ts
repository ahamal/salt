// The open places of Amaravati: their paths, rails, lamps, beds of flowers, fountains and single great trees (drawn by src/render/green.ts). In blocks from Ason's middle; ways in degrees, 0 east and 90 south.
import type { Standing, Tree } from '../src/render/green';
import type { P } from '../src/map/outline';
import type { Surface } from '../src/map/plan';

export const PATHS: { n: string; on: Surface; w: number; p: P[] }[] = [], THINGS: Standing[] = [], GREAT: Tree[] = [];
const path = (n: string, on: Surface, w: number, ...p: P[]) => PATHS.push({ n, on, w, p });
/** A rail along a line, open wherever one of the gaps is: each a spot and half how wide. */
const rail = (pts: P[], gaps: [number, number, number][] = []) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], lies = (Math.atan2(u[1], u[0]) * 180) / Math.PI; for (let k = 0; k < n; k++) { const c: P = [a[0] + u[0] * L * ((k + 0.5) / n), a[1] + u[1] * L * ((k + 0.5) / n)]; if (!gaps.some(([x, y, r]) => Math.hypot(c[0] - x, c[1] - y) < r + L / n / 2)) THINGS.push(['rail', r2(c[0]), r2(c[1]), r2(lies), r2(L / n)]); } } };
const r2 = (v: number) => Math.round(v * 100) / 100, at = (...t: Standing[]) => THINGS.push(...t), pipal = (x: number, y: number, size = 1, shrine = true) => { GREAT.push({ x, y, kind: 'pipal', size }); if (shrine) THINGS.push(['platform', x, y, 0, 1.5 * size]); };
const lamps = (a: P, b: P, gap: number, lies = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)); for (let i = 0; i <= n; i++) at(['lamp', r2(a[0] + ((b[0] - a[0]) * i) / n), r2(a[1] + ((b[1] - a[1]) * i) / n), lies]); };

// ---------------------------------------------------------------- 3. Rani Pokhari and the parks
// (round the pond a paved walk, an iron rail at the water, open where the causeway begins, black double lamps)
path('Round Rani Pokhari', 'paving', 1.9, [49.2, -23.6], [83, -19.6], [82.4, 9.8], [50.5, 8.6], [49.2, -23.6]); rail([[50.1, -22.3], [51.5, 7.4], [81.3, 8.6], [81.9, -18.6], [50.1, -22.3]], [[50.8, -7, 1]]); lamps([48.4, -20], [49.2, 6], 6.5, 90); lamps([54, -24.9], [80, -21.7], 6.5); lamps([54, 10.2], [79, 11.3], 6.3); at(['board', 49.2, -9.4, 90]);
at(['bench', 60, 10.6], ['bench', 72, 11.1], ['bench', 62, -24.9, 180], ['bench', 74, -23.3, 180]);
// (Ratna Park: a fountain where its paths cross, beds of flowers, an arch at either gate)
path('Ratna Park', 'brick', 1.7, [51.5, 30.5], [64, 32], [81.5, 35]); path('Ratna Park', 'brick', 1.7, [66.5, 17], [64, 32], [62, 45]); at(['fountain', 64, 32, 0, 1.7], ['arch', 52.2, 30.6, 90, 2], ['arch', 80.4, 34.8, 90, 2]); for (const [x, y] of [[59.6, 28.6], [68.6, 29], [59.4, 35], [68, 36]]) at(['bed', x, y, 0, 1]);
at(['bench', 57, 29.6, 0], ['bench', 72, 32, 10], ['bench', 61.6, 39.6, 90], ['bench', 66.6, 24, 90], ['swing', 74, 27.4, 20], ['swing', 76, 29.4, 20], ['hedge', 55.5, 33.4, 7, 4], ['hedge', 73.5, 36, 9, 4]); pipal(56.5, 39, 1); rail([[66, 15.9], [74, 29], [79.2, 36], [79.4, 52]], [[79.6, 35.6, 1.6], [67.5, 18.5, 2.6]]);
path('Khula Manch', 'dirt', 8.5, [50, 59.5], [74, 59.5]); path('Khula Manch', 'dirt', 1.5, [62, 45], [62, 56]);
// (Tundikhel: nothing in it but the paths people have trodden, slantwise)
path('Tundikhel', 'dirt', 1.3, [32, 79], [47, 93], [66, 104], [80, 117]); path('Tundikhel', 'dirt', 1.2, [79, 80], [60, 92], [47, 93], [30, 108]); rail([[37, 74], [80, 74]], [[62, 74, 3]]); lamps([36.6, 79], [32, 116], 9, 90); lamps([80, 79], [80, 116], 9, 90);
at(['fountain', 104, 111.6, 0, 1.3], ['bed', 99.5, 111.8, 0, 0.8], ['bed', 108.5, 111.8, 0, 0.8], ['bed', 48.8, 157.5, 0, 1], ['bed', 59.4, 157.5, 0, 1]); path('Ghantaghar', 'brick', 2, [93, -8], [110, -8]); lamps([95.5, -12], [95.5, 10], 7.3, 90); at(['bench', 99, -3, 0], ['bench', 105.6, -12.6, 180]);
// (Bhrikuti Mandap: a fair on grass, with swings)
path('Bhrikuti Mandap', 'brick', 2, [104, 82], [134, 82]); path('Bhrikuti Mandap', 'brick', 1.8, [119, 72], [121, 93]); at(['arch', 104.4, 82, 90, 2.4], ['swing', 127.5, 76, 0], ['swing', 130, 76.4, 0], ['swing', 127.5, 88.6, 0], ['bench', 112, 84.4], ['bench', 126, 84.4]);

// ---------------------------------------------------------------- 4. New Road and Dharahara
// (black lamps along both pavements; the pipal where the papers are read; a lawn round the white tower with paths between its parts)
for (let x = -56; x < 24; x += 8) { const y = 81.2 + (x + 62) * 0.158; at(['lamp', r2(x + 0.3), r2(y - 1.95), 9], ['lamp', r2(x - 3.4), r2(y + 1.35), 9]); } pipal(-39.9, 74.6, 0.72);
path('Dharahara', 'paving', 2, [-11, 138.5], [22, 141]); path('Dharahara', 'paving', 2.2, [-1.6, 146.5], [-1.4, 124], [14, 130.5]); path('Dharahara', 'paving', 9, [-3.4, 139.4], [0.6, 139.6]); path('Dharahara', 'paving', 5, [1.6, 140.6], [6.4, 140.8]); path('Dharahara', 'brick', 2, [14.4, 129], [14.6, 147]);
at(['bench', 8.6, 137.4, 0], ['bench', 10.4, 143.6, 180], ['bench', -6.6, 129.6, 90], ['board', 0.8, 145.6, 0], ['bed', -6.2, 145.4, 0, 0.8], ['bed', 3.4, 145.6, 0, 0.8], ['bed', -8.4, 131.6, 0, 0.9]); lamps([-10, 136.6], [20, 138.8], 7.5); GREAT.push({ x: -8.6, y: 126, kind: 'round', size: 1.5 }, { x: 4.6, y: 126.4, kind: 'pine', size: 1.3 }, { x: 9.6, y: 146.2, kind: 'round', size: 1.2 }, { x: -11, y: 145.6, kind: 'bloom', size: 1.2 }, { x: 21, y: 133.4, kind: 'round', size: 1.3 });

// ---------------------------------------------------------------- 5. Patan
// (the palace garden behind it, walled off from the square by the palace itself; the great tree of Kumbheshwar; a pipal by Patan Dhoka)
path('The garden of Patan', 'brick', 1.5, [196, 350], [196, 407]); path('The garden of Patan', 'brick', 1.5, [189.6, 378], [202.8, 378]); at(['fountain', 196, 378, 0, 1.3], ['bed', 192.6, 372.6, 0, 1], ['bed', 199.6, 372.6, 0, 1], ['bed', 192.6, 391, 0, 1], ['bed', 199.6, 392.4, 0, 1], ['bench', 194.6, 382, 90], ['bench', 197.6, 394.6, -90]); for (const [x, y, z] of [[191.6, 354, 1.5], [200.4, 352.6, 1.6], [201, 361, 1.3], [200.6, 400, 1.6], [191.8, 403, 1.5], [191.4, 396.6, 1.2]]) GREAT.push({ x, y, kind: 'round', size: z });
pipal(193.2, 320.9, 0.95); pipal(107.8, 319.4, 0.85); GREAT.push({ x: 126.4, y: 418.4, kind: 'round', size: 1.5 }, { x: 142.6, y: 434, kind: 'round', size: 1.3 }, { x: 133, y: 493.4, kind: 'pine', size: 1.3 }, { x: 146.4, y: 480, kind: 'pine', size: 1.2 }); for (const [x, y] of [[125.4, 423], [125.2, 432.6]] as P[]) at(['bench', x, y, -90]);

// ---------------------------------------------------------------- 6. Boudha
path('Boudha Park', 'brick', 1.6, [274, -184], [288, -184]); at(['bed', 277, -188, 0, 0.9], ['bed', 285.4, -180, 0, 0.9], ['bench', 278, -181.6, 180], ['bench', 284, -187, 0], ['arch', 274.6, -184, 90, 2]); pipal(256, -184, 0.8); pipal(346.6, -152.6, 0.7); rail([[254.4, -182], [254.4, -166]], [[254.4, -174, 1.6]]);

// ---------------------------------------------------------------- 7 and 8. Swayambhu and Pashupati
GREAT.push({ x: -350.6, y: -62.4, kind: 'pipal', size: 0.9 }, { x: 288.6, y: -77.4, kind: 'pine', size: 1.9 }, { x: 263, y: -76.8, kind: 'pipal', size: 0.9 }); rail([[-301.4, -112.4], [-299.4, -116.6]], []); path('National Museum', 'paving', 2, [-281.2, -21.6], [-290, -15], [-296, -11]); at(['bench', -301, -16, 0], ['bed', -292.4, -17.6, 0, 0.9], ['fountain', -287.4, -15.6, 0, 1]); path('South of Pashupati', 'brick', 1.6, [259.4, -27], [292, -27]); lamps([262, -25.4], [290, -25.4], 9);
