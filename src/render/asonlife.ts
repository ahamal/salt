// What moves and waits at Ason besides its crowd: pigeons that fly up from whoever runs at them, rickshaws and a fruit seller's bicycle standing by, and now and then the palanquin of a goddess carried through with its drums.
// For show only: nobody meets them, but for the rickshaws and bicycles, which are solid where they stand (maps/ason.ts).
import * as THREE from 'three';
import { Build } from './art/shapes';
import { pigeons } from './art/pigeons';
import { citizen } from './art/citizens';
import { CycleRickshawArt } from './art/vehicles';
import { makeFruitBicycle } from './art/stalls';
import { IDLE, SIZE, type crowd } from './basantapur/crowd';
import { NEAR } from './near';
import { CARRIED, FRUIT, PECK, WAITING, type XY } from '../map/ason';

type Tick = (dt: number, t: number) => void;
const PAINT = new THREE.MeshLambertMaterial({ vertexColors: true }), turn = (deg: number) => (-deg * Math.PI) / 180;

/** Where the palanquin is, while it is about: the pigeons make way for it too. */
let carried: { x: number; y: number } | undefined;

/** The pigeons: most on the ground where grain is thrown, the rest on the roofs round about. X, Y: where the middle of the square is on the map. */
export function pigeonsOf(g: THREE.Group, X: number, Y: number, sills: number[][]): Tick {
  const f = pigeons(84, (a, c, d) => { if (a < 0.72 || !sills.length) { const p = PECK[a < 0.5 ? 0 : 1], r = Math.sqrt(c), h = d * Math.PI * 2; return [p[0] + Math.cos(h) * r * p[2], 0.03, p[1] + Math.sin(h) * r * p[3]]; } const s = sills[Math.floor(((a - 0.72) / 0.28) * sills.length) % sills.length]; return [s[0] + (c - 0.5) * 0.1, s[2] + 0.01, s[1] + (d - 0.5) * 0.1]; }, 0, 0, PAINT, () => [...(carried ? [carried] : []), ...NEAR.map(p => ({ x: p.x - X, y: p.y - Y }))].filter(p => Math.hypot(p.x, p.y) < 7));
  g.add(f.group); return (_, t) => f.update(t);
}
/** Rickshaws and fruit bicycles, standing. */
export function waiting(g: THREE.Group): Tick[] {
  const at = (o: THREE.Object3D, [x, y, a]: [number, number, number]) => { o.scale.setScalar(SIZE); o.position.set(x, 0.02, y); o.rotation.y = turn(a); g.add(o); };
  const R = WAITING.map((w, i) => { const v = new CycleRickshawArt([0xc92a2a, 0x2a6fc0, 0x3f8f4a][i % 3], citizen('rickshaw_puller').look(i + 1)); at(v.group, w); return v; }); FRUIT.forEach((w, i) => at(makeFruitBicycle([0x2f4a3f, 0x7a2f2a][i % 2]).group, w));
  return [dt => { for (const v of R) v.update(dt, { speed: 0, ...IDLE }); }];
}
/** The palanquin: a gilt shrine under two small roofs on two long poles, hung with cloth and marigolds. Its middle at the origin, going along +x, on the bearers' shoulders at `H`. */
function shrine(H: number): THREE.Mesh {
  const b = new Build(), G = 0xe0a83a, R = 0xc0282c; for (const s of [-1, 1]) b.box(2.5, 0.06, 0.06, 0, H, s * 0.27, 0x6a4028).box(0.1, 0.09, 0.09, 1.25, H, s * 0.27, G).box(0.1, 0.09, 0.09, -1.25, H, s * 0.27, G);
  b.box(0.74, 0.08, 0.66, 0, H + 0.06, 0, 0x8a5a2c).box(0.66, 0.2, 0.58, 0, H - 0.08, 0, R, { tx: 1.05, tz: 1.05 }); for (const x of [-1, 1]) for (const y of [-1, 1]) b.box(0.055, 0.46, 0.055, x * 0.27, H + 0.33, y * 0.23, G); b.box(0.34, 0.34, 0.28, 0, H + 0.26, 0, R).lump(0.2, 0.22, 0.02, H + 0.5, 0, G).box(0.04, 0.05, 0.1, 0.12, H + 0.5, 0, 0xf4ead0);
  b.box(1, 0.16, 0.9, 0, H + 0.64, 0, G, { tx: 0.42, tz: 0.42 }).box(1.02, 0.06, 0.92, 0, H + 0.55, 0, R).box(0.3, 0.14, 0.27, 0, H + 0.78, 0, R).box(0.58, 0.14, 0.52, 0, H + 0.9, 0, G, { tx: 0.25, tz: 0.25 }).prism(6, 0.1, 0.2, 0, H + 1.06, 0, 0xf2cc6a, { tx: 0.2, tz: 0.2 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.lump(0.075, 0.08, -0.44 + i * 0.11, H + 0.49 - 0.05 * Math.sin((i / 8) * Math.PI), s * 0.43, i % 2 ? 0xf28c1d : 0xf5c030); for (const s of [-1, 1]) for (let i = 1; i < 7; i++) b.lump(0.075, 0.08, s * 0.48, H + 0.49 - 0.05 * Math.sin((i / 7) * Math.PI), -0.4 + i * 0.115, i % 2 ? 0xf28c1d : 0xf5c030);
  const m = new THREE.Mesh(b.geometry(), PAINT); m.castShadow = true; return m;
}
/** Once in a while it comes in from Bangemudha, passes between the fish and Annapurna and leaves towards Bhotahiti: drums before it, four to carry it, an umbrella over it and women with offerings behind. */
export function palanquin(g: THREE.Group, c: ReturnType<typeof crowd>, lines: XY[][]): Tick {
  const road = (i: number) => lines[i].filter(p => Math.hypot(p[0], p[1]) < 33), path: XY[] = [...road(4).filter(p => Math.hypot(p[0], p[1]) > 7).reverse(), ...CARRIED, ...road(1).filter(p => Math.hypot(p[0], p[1]) > 7)], L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const all = L[L.length - 1], SPEED = 0.85, EVERY = all / SPEED + 45, H = 0.84;
  const on = (s: number): [number, number, number] => { const q = Math.max(0.001, Math.min(all - 0.001, s)); let j = 1; while (L[j] < q) j++; const t = (q - L[j - 1]) / (L[j] - L[j - 1] || 1), a = path[j - 1], b = path[j]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; }, easy = (s: number): [number, number, number] => { let x = 0, y = 0, u = 0, v = 0; for (const d of [-0.8, -0.4, 0, 0.4, 0.8]) { const p = on(s + d); x += p[0] / 5; y += p[1] / 5; u += Math.cos(p[2]); v += Math.sin(p[2]); } return [x, y, Math.atan2(v, u)]; };
  // who walks where: how far before or behind the shrine, and how far to the side
  const who: [string, number, number][] = [['drummer', 3.3, -0.4], ['drummer', 3.1, 0.4], ['drummer', 2.4, -0.42], ['musician', 2.3, 0.42], ['man', 0.8, 0.2], ['man', 0.8, -0.2], ['man', -0.8, 0.2], ['man', -0.8, -0.2], ['newar_woman', -2, -0.4], ['newar_woman', -2.1, 0.4], ['sari_woman', -2.8, 0], ['worshipper', -3.3, 0.45], ['worshipper', -3.4, -0.4]];
  const F = who.map(([key, a, o]) => { const f = c.add(key, 0, 0, 0, 0.02); f.s.speed = SPEED / SIZE; return { f, a, o }; }), box = shrine(H / 0.84), b = new Build(); box.scale.setScalar(0.84); b.box(0.035, 1.5, 0.035, 0, 0.75, 0, 0xc9a04a).prism(10, 1.05, 0.2, 0, 1.52, 0, 0xc0282c, { tx: 0.15, tz: 0.15 }).prism(10, 1.07, 0.07, 0, 1.4, 0, 0xf0c040).prism(6, 0.07, 0.14, 0, 1.68, 0, 0xf2cc6a); const shade = new THREE.Mesh(b.geometry(), PAINT); shade.castShadow = true; g.add(box, shade);
  return (_, t) => { const s = ((t + EVERY * 0.72) % EVERY) * SPEED - 2, show = s > 0.5 && s < all - 0.5; box.visible = shade.visible = show; if (!show) carried = undefined; for (const { f, a, o } of F) { const at = s + a, seen = at > 0.3 && at < all - 0.3; f.root.visible = seen; if (!seen) continue; const [x, y, h] = easy(at); f.root.position.set(x - Math.sin(h) * o, 0.02, y + Math.cos(h) * o); f.root.rotation.y = -h; } if (!show) return; const [x, y, h] = easy(s), sway = Math.sin(t * 5.2); carried = { x, y }; box.position.set(x, 0.02 + 0.018 * Math.abs(sway), y); box.rotation.set(0.03 * sway, -h, 0); const p = easy(s - 0.62); shade.position.set(p[0] - Math.sin(p[2]) * 0.34, 0.02, p[1] + Math.cos(p[2]) * 0.34); shade.rotation.y = -h; };
}
