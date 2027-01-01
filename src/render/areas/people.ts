// The people of an area: those its file asks for, by name and place, and ordinary walkers and traffic on its streets. (With citizens.ts, stalls.ts: without them an area is empty.)
import * as THREE from 'three';
import { makeCow } from '../art/cow';
import { VEHICLES, type VehicleArt } from '../art/vehicles';
import { Build } from '../art/shapes';
import { crowd, IDLE, SIZE, type Crowd } from '../basantapur/crowd';
import { rnd, U } from '../basantapur/kit';
import { B, type Area, type Folk, type Site } from './engine';

const FOLK = ['man', 'kurta_woman', 'student', 'sari_woman', 'man', 'old_man', 'trendy_man', 'office_worker', 'newar_woman', 'trekker', 'coat_woman', 'man', 'old_woman', 'trendy_woman', 'porter', 'student', 'kurta_woman', 'businessman'], CARS = ['hatchback', 'towntaxi', 'microbus', 'hatchback', 'safatempo', 'towntaxi', 'paintedbus', 'hilljeep', 'hatchback', 'tempo'];
function monkey(seed: number) { const b = new Build(), F = [0x9a8468, 0x8a745a, 0xa8907a][seed % 3], S = 0xd8a488; b.box(0.13, 0.17, 0.12, 0, 0.1, 0, F).box(0.11, 0.1, 0.1, 0.05, 0.225, 0, F).box(0.03, 0.06, 0.07, 0.115, 0.215, 0, S).box(0.05, 0.05, 0.04, 0.09, 0.03, 0.05, F).box(0.05, 0.05, 0.04, 0.09, 0.03, -0.05, F).box(0.1, 0.03, 0.03, 0.09, 0.12, 0.03, F).box(0.2, 0.022, 0.022, -0.14, 0.03, 0.02, F).box(0.03, 0.1, 0.022, -0.23, 0.07, 0.02, F); return b.mesh(); }

export function people(area: Area, site: Site): Crowd {
  const c = crowd(site.group, site.perch), z = (x: number, y: number) => site.z(x, y) / U, way = (x: number, y: number) => site.way(x, y) / U, ground = (path: number[][]) => path.map(([x, y]): [number, number] => [x * B, y * B]), hilly = !!area.height; let seed = 1;
  const lift = (n0: number) => { if (!hilly) return; const kids = site.group.children.slice(n0); c.ticks.push(() => { for (const o of kids) o.position.y = way(o.position.x / B, o.position.z / B) + 0.012; }); };
  const cars = new Map<string, (typeof VEHICLES)[number]>(VEHICLES.map(v => [v.key as string, v])), make = (name: string): VehicleArt => { const v = cars.get(name) ?? cars.get('hatchback')!; return v.make([v.color, 0xf2efe6, 0x2a5fa0, 0xb0b4b8, 0x8a2020, 0x2f3338][name === 'hatchback' ? seed++ % 6 : 0]) as VehicleArt; };
  const f: Folk = {
    add: (key, x, y, h, up = 0, act, hands) => { c.add(key, x * B, y * B, h, z(x, y) + up / U, act, hands); }, stall: (key, x, y, h) => { const n = site.group.children.length; c.stall(key, x * B, y * B, h); lift(n); },
    walk: (path, keys, loop, wide = 6) => { const n = site.group.children.length; c.walk(ground(path), keys, loop, wide * B); lift(n); },
    gather: (x, y, r0, r1, n, face = false, keys = FOLK) => { for (let i = 0; i < n; i++) { const a = rnd(seed, 1) * 6.283, r = r0 + (r1 - r0) * Math.sqrt(rnd(seed, 2)), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, h = face ? Math.PI - a : rnd(seed, 3) * 6.283; c.add(keys[seed % keys.length], px * B, py * B, h, z(px, py), undefined, rnd(seed, 4) < 0.16 ? 'phone' : undefined); seed++; } },
    sit: (key, x, y, h, up = 0) => { c.add(key, x * B, y * B, h, z(x, y) + up / U, 'cross', rnd(seed++, 2) < 0.25 ? 'phone' : ''); },
    flock: (n, x, y, r, share) => { c.flock(n, x * B, y * B, hilly ? [] : c.near(x * B, y * B, r * B), [[x * B, y * B, Math.min(2.4, r * B * 0.4), Math.min(2.4, r * B * 0.4)]], hilly ? 1 : share); if (hilly) site.group.children[site.group.children.length - 1].position.y = z(x, y); },
    cow: (x, y, h, kind = 0) => { const w = makeCow(kind); w.group.position.set(x * B, z(x, y) + 0.01, y * B); w.group.rotation.y = h; site.group.add(w.group); c.ticks.push((_, t) => w.update(t)); },
    monkey: (x, y, h, up = 0) => { const m = monkey(seed++), y0 = z(x, y) + up / U; m.position.set(x * B, y0, y * B); m.rotation.y = h; site.group.add(m); const s = seed; c.ticks.push((_, t) => { const u = (t * 0.35 + rnd(s, 1) * 9) % 6; m.position.y = y0 + (u < 0.3 ? Math.sin((u / 0.3) * Math.PI) * 0.12 : 0); m.rotation.y = h + Math.sin(t * 0.4 + s) * 0.5; }); },
    vehicle: (name, x, y, h) => { const v = make(name); v.group.scale.setScalar(SIZE); v.group.position.set(x * B, z(x, y) + 0.01, y * B); v.group.rotation.y = h; site.group.add(v.group); v.update(0.016, { speed: 0, ...IDLE }); },
    drive: (path, names, half) => { const P = ground(path), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = L[L.length - 1]; if (all < 8) return;
      names.forEach((name, i) => { const v = make(name), dir = i % 2 ? -1 : 1, speed = 1.6 + 1.2 * rnd(seed, 6), off = (half * B * (0.42 + 0.2 * rnd(seed, 7))); let s = (all * (i + 0.8 * rnd(seed++, 8))) / names.length; v.group.scale.setScalar(SIZE); site.group.add(v.group); c.ticks.push(dt => { s = (((s + dir * speed * dt) % all) + all) % all; let j = 1; while (j < L.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1), a = P[j - 1], b = P[j], l = L[j] - L[j - 1] || 1, ux = ((b[0] - a[0]) / l) * dir, uy = ((b[1] - a[1]) / l) * dir, x = a[0] + (b[0] - a[0]) * t + uy * off, y = a[1] + (b[1] - a[1]) * t - ux * off; v.group.position.set(x, way(x / B, y / B) + 0.012, y); const want = Math.atan2(-uy, ux); let d = want - v.group.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); v.group.rotation.y += Math.abs(d) > 1.2 ? d : d * Math.min(1, dt * 4); if (dt < 0.2) v.update(dt, { speed, ...IDLE }); }); }); },
  };
  area.folk?.(f, site); const busy = area.busy ?? 90, thick = area.thick ?? 5; let k = 0, moving = 0;
  for (const [w, kind, p] of area.data.streets as [number, string, number[][], string][]) { if (/way$|lane$/.test(kind)) continue; let run: number[][] = []; const flush = () => { if (run.length > 1) { let l = 0; for (let i = 1; i < run.length; i++) l += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]); if (l > 14) { const n = Math.min(26, Math.round((l / 100) * thick * (kind === 'road' ? 0.8 : 1))); if (n) f.walk(run.map(([x, y]) => [x, y]), Array.from({ length: n }, () => FOLK[(k += 5) % FOLK.length]), false, kind === 'road' ? w * 0.95 : w * 0.62); if (kind === 'road' && l > 60 && w > 6 && moving < 26) { const m = Math.min(9, Math.round(l / 38)); moving += m; f.drive(run, Array.from({ length: m }, (_, i) => CARS[(i * 3 + moving) % CARS.length]), w / 2); } } } run = []; }; for (const q of p) { if (Math.hypot(q[0], q[1]) < busy) run.push(q); else { if (run.length) run.push(q); flush(); } } flush(); }
  return c.done();
}
void THREE;
