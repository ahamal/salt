// The means to fill a place with people (render/art/citizens.ts), their stalls and pigeons: who stands, who walks and where, who sits on which step. Places are in blocks.
import * as THREE from 'three';
import { Figure } from '../art/people';
import { citizen, gait } from '../art/citizens';
import { makeStall } from '../art/stalls';
import { pigeons } from '../art/pigeons';
import { U, rnd, type Perch } from './kit';

export const SIZE = 0.8, S = Math.PI / 2, IDLE = { steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false };
export type XY = [number, number];
/** Facing, by the way they look on the map. */
export const E = 0, SOUTH = -S, W = Math.PI, N = S;

type Pose = Figure['s'];
/** How near the middle of the picture somebody has to be to be there at all, and how far off they are forgotten; and how many are dressed in one frame. */
const COME = 34, GO = 46, A_FRAME = 2; let dressed = 0, frame = -1;
/** Where the picture is looking, on the map: said by the renderer each frame. */
export const LOOK = { x: 0, y: 0, frame: 0 };
/** One of the crowd: always somewhere and up to something, and only drawn when that is near the picture. */
export class Someone {
  root = new THREE.Group(); s = {} as Pose; private f: Figure | null = null; private at = new THREE.Vector3();
  constructor(private make: () => Figure) {}
  update(dt: number) {
    if (frame !== LOOK.frame) { frame = LOOK.frame; dressed = 0; }
    const p = this.at.setFromMatrixPosition(this.root.matrixWorld), d = this.root.matrixWorld.elements[15] && (p.x || p.z) ? Math.hypot(p.x - LOOK.x, p.z - LOOK.y) : Infinity;
    if (!this.f) { if (d > COME || dressed >= A_FRAME) return; dressed++; this.f = this.make(); this.root.add(this.f.root); }
    else if (d > GO) { this.root.remove(this.f.root); this.f.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.f = null; return; }
    Object.assign(this.f.s, this.s); this.f.update(dt);
  }
}
export interface Crowd { update(dt: number, t: number): void; count: number }
export function crowd(group: THREE.Group, perch: Perch[]) {
  const ticks: ((dt: number, t: number) => void)[] = []; let count = 0, seed = 1;
  const add = (key: string, x: number, y: number, h: number, up = 0, act?: string, hands?: string): Someone => {
    const c = citizen(key), n = seed++, one = new Someone(() => new Figure(c.look(n))); one.root.scale.setScalar(SIZE); one.root.position.set(x, up, y); one.root.rotation.y = h; one.s.act = (act ?? c.act ?? '') as Pose['act']; one.s.hands = (hands ?? c.hands ?? '') as Pose['hands']; if (key === 'old_man' || key === 'old_woman') one.s.stoop = 0.6;
    group.add(one.root); count++; ticks.push(dt => one.update(dt)); return one;
  };
  const stall = (key: string, x: number, y: number, h: number) => { const f = add(key, x, y, h), g = makeStall(citizen(key).stall!); g.scale.setScalar(SIZE); g.position.set(x, 0, y); g.rotation.y = h; group.add(g); return f; };

  const walk = (path: XY[], keys: string[], loop = false, wide = 1.7) => {
    const pts = loop ? [...path, path[0]] : path, L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = L[L.length - 1];
    keys.forEach((key, i) => { const { speed, act } = gait(key), f = add(key, 0, 0, 0, 0.012, act === 'push' ? '' : act, key === 'worshipper' ? 'hold' : ''), side = (rnd(seed, 3) - 0.5) * wide, v = speed * SIZE * (0.85 + 0.3 * rnd(seed, 5)); let s = (all * (i + rnd(seed, 7))) / keys.length, dir = !loop && i % 2 ? -1 : 1; f.s.speed = v / SIZE;
      const step = (dt: number) => { s += dir * v * dt; if (loop) s = ((s % all) + all) % all; else if (s > all) { s = all; dir = -1; } else if (s < 0) { s = 0; dir = 1; } let j = 1; while (j < L.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1), a = pts[j - 1], b = pts[j], ux = (b[0] - a[0]) / (L[j] - L[j - 1] || 1), uy = (b[1] - a[1]) / (L[j] - L[j - 1] || 1), o = side * dir; const x = a[0] + (b[0] - a[0]) * t - uy * o, y = a[1] + (b[1] - a[1]) * t + ux * o, k = Math.min(1, dt * 6); if (!dt) f.root.position.set(x, 0.012, y); f.root.position.x += (x - f.root.position.x) * k; f.root.position.z += (y - f.root.position.z) * k; const want = Math.atan2(-uy * dir, ux * dir); let d = want - f.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.root.rotation.y += dt ? d * Math.min(1, dt * 5) : d; }; step(0); ticks.push(step); });
  };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), near = (x: number, y: number, r: number) => perch.filter(p => Math.hypot(p.f.ox / U - x, p.f.oz / U - y) < r && p.k > 0.9);
  const on = (list: Perch[], a: number, c: number, d: number): [number, number, number] => { const p = list[Math.floor(a * list.length) % list.length], u = 0.06 + 0.66 * d, o = p.k ? p.k + (p.i - p.k) * u : p.i * (1 - u), al = (c * 2 - 1) * Math.max(0.1, p.k ? p.e * (o / p.k) - 0.25 : p.e * (1 - u * 0.5) - 0.4); return [p.f.wx(al, o) / U, (p.f.oy + p.l + (p.t - p.l) * u + 0.06) / U, p.f.wz(al, o) / U]; };
  const flock = (n: number, x: number, y: number, roofs: Perch[], ground: [number, number, number, number][], share: number) => { const f = pigeons(n, (a, c, d) => { if (a < share || !roofs.length) { const g = ground[Math.floor((a / share) * ground.length) % ground.length], r = Math.sqrt(c), h = d * 6.2832; return [g[0] + Math.cos(h) * r * g[2], 0.02, g[1] + Math.sin(h) * r * g[3]]; } return on(roofs, (a - share) / (1 - share), c, d); }, x, y, mat); group.add(f.group); ticks.push((_, t) => f.update(t)); };
  /** Sitting on a step on side `q` of something: `along` it, `r` out from its middle and `h` up, in drawing units. */
  const sit = (key: string, cx: number, cy: number, q: number, along: number, r: number, h: number) => { const a = (q * Math.PI) / 2, x = cx + (Math.cos(a) * along - Math.sin(a) * r) / U, y = cy + (Math.sin(a) * along + Math.cos(a) * r) / U; add(key, x, y, [SOUTH, W, N, E][q], h / U, 'cross', rnd(seed, 2) < 0.3 ? 'phone' : ''); };
  return { add, stall, walk, sit, flock, near, ticks, get seed() { return seed; }, done: (): Crowd => ({ update: (dt, t) => { for (const f of ticks) f(dt, t); }, count }) };
}
