// The life of a place: who sits, stands, sells, prays and walks there, its pigeons, and what waits at the kerb. A map says it in a list (maps/amaravati.scenes.ts), place by place; the people are those of art/citizens.ts.
// For show only: nobody meets them. Nothing of a scene is there until somebody comes near it.
import * as THREE from 'three';
import type { World, Zone } from '../sim/world';
import { citizen } from './art/citizens';
import { makeCow } from './art/cow';
import { makeFruitBicycle } from './art/stalls';
import { CycleRickshawArt } from './art/vehicles';
import { crowd, IDLE, LOOK, SIZE, type XY } from './basantapur/crowd';
import { people as basantapur } from './basantapur/people';

/** Places are in blocks from the scene's own middle; ways somebody faces in degrees, 0 east and 90 south. */
export interface Scene {
  /** Who is there: what kind, where, facing which way; what they are doing and with their hands (art/people.ts); and how high up. */
  folk?: [kind: string, x: number, y: number, faces: number, act?: string, hands?: string, up?: number][];
  /** Sellers with what they sell from: their stall is their kind's. */ stalls?: [kind: string, x: number, y: number, faces: number][];
  /** Ways people walk, to and fro or round and round. */ walks?: { way: XY[]; who: string[]; round?: boolean; wide?: number; up?: number }[];
  /** Pigeons: how many, and the round they keep to. */ flocks?: [n: number, x: number, y: number, rx: number, ry: number, up?: number][];
  /** What stands waiting. */ waiting?: ['rickshaw' | 'fruit', number, number, number][]; cows?: [number, number, number][];
  /** A scene that is written elsewhere. */ also?: 'basantapur';
}
const FAR = 62, rad = (d: number) => (-d * Math.PI) / 180;
export function drawScene(w: World, z: Zone, into: THREE.Group): (time: number) => void {
  const p = z.params as unknown as { x: number; y: number; up?: number; reach: number; scene: Scene }, S = p.scene; let move: ((dt: number, t: number) => void) | null = null, g: THREE.Group | null = null, last = -1;
  const make = () => {
    g = new THREE.Group(); g.position.set(p.x, w.ground + (p.up ?? 0), p.y); into.add(g); g.updateMatrixWorld(true); const c = crowd(g, []), more: ((dt: number, t: number) => void)[] = [];
    for (const [k, x, y, a, act, hands, up] of S.folk ?? []) c.add(k, x, y, rad(a), up ?? 0, act, hands);
    for (const [k, x, y, a] of S.stalls ?? []) if (citizen(k).stall) c.stall(k, x, y, rad(a)); else c.add(k, x, y, rad(a)); // (a balloon seller carries what is sold)
    for (const q of S.walks ?? []) { const n = g.children.length; c.walk(q.way, q.who, q.round, q.wide ?? 1.4); if (q.up) for (const o of g.children.slice(n)) o.userData.up = q.up; }
    for (const [n, x, y, rx, ry, up] of S.flocks ?? []) { const h = new THREE.Group(); h.position.y = up ?? 0; g.add(h); const k = crowd(h, []); k.flock(n, x, y, [], [[x, y, rx, ry]], 1); more.push((dt, t) => k.ticks.forEach(f => f(dt, t))); }
    (S.waiting ?? []).forEach(([k, x, y, a], i) => { if (k === 'rickshaw') { const v = new CycleRickshawArt([0xc92a2a, 0x2a6fc0, 0x3f8f4a, 0xd0862a][i % 4], citizen('rickshaw_puller').look(i + 1)); v.group.scale.setScalar(SIZE); v.group.position.set(x, 0.02, y); v.group.rotation.y = rad(a); g!.add(v.group); more.push(dt => v.update(dt, { speed: 0, ...IDLE })); } else { const o = makeFruitBicycle([0x2f4a3f, 0x7a2f2a][i % 2]).group; o.scale.setScalar(SIZE); o.position.set(x, 0.02, y); o.rotation.y = rad(a); g!.add(o); } });
    (S.cows ?? []).forEach(([x, y, a], i) => { const o = makeCow(i); o.group.position.set(x, 0.01, y); o.group.rotation.y = rad(a); g!.add(o.group); more.push((_, t) => o.update(t)); });
    if (S.also === 'basantapur') { const b = basantapur(g, []); more.push((dt, t) => b.update(dt, t)); }
    g.traverse(o => { if (o.userData.up) o.position.y += o.userData.up as number; }); const k = c.done(); move = (dt, t) => { k.update(dt, t); for (const f of more) f(dt, t); };
  };
  return t => {
    const d = Math.hypot(LOOK.x - p.x, LOOK.y - p.y) - p.reach, dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t; if (d > FAR) { if (g) g.visible = false; return; }
    if (!g) make(); g!.visible = true; move!(dt, t);
  };
}
