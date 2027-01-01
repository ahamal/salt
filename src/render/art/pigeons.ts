// Pigeons, a flock at a time: they sit and peck, look about and shuffle round; and in loose parties, at no set time, go up, wander through the air round
// the building and come down somewhere else. No two flights are alike and none is repeated. When, where and how are drawn from numbers that depend on
// the bird and on which flight it is, so everything follows from the time alone and nothing has to be kept or sent. Two meshes for a whole flock, 72
// triangles a bird, and 48 more while it flies.
//   A bird faces along x, y is up, and its feet are at y = 0.
import * as THREE from 'three';
import { Build } from './shapes';

type Perch = [x: number, y: number, z: number];
const GREY = 0x8b929c, SLATE = 0x4b525d, NECK = 0x3f6f62, PALE = 0xb9bec4, FOOT = 0xc4604f, BILL = 0x2a2a2c;
/** Seconds in which each party goes up once (at any moment of them), and about how many birds are in one. */
const SPELL = 120, PARTY = 6;
const rnd = (a: number, b: number, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/** `count` of them. `spot`: a place to sit, from three numbers between 0 and 1. `x`, `z`: the middle of what they fly round. `mat`: what they are painted with. `shy`: who they are afraid of, in the
 *  same places as `spot` gives: one that comes close puts up those on the ground at once. */
export function pigeons(count: number, spot: (a: number, b: number, c: number) => Perch, x: number, z: number, mat: THREE.Material, shy?: () => { x: number; y: number }[]): { group: THREE.Group; update(time: number): void } {
  const b = new Build(); // the body leans on its breast; wings folded; the head on a green neck
  b.box(0.15, 0.075, 0.085, 0, 0.075, 0, GREY, { tx: 0.8, tz: 0.7, rz: 0.12 }).box(0.09, 0.022, 0.05, -0.105, 0.066, 0, SLATE, { rz: 0.14 }).box(0.042, 0.065, 0.045, 0.068, 0.125, 0, NECK, { rz: -0.2 }).box(0.045, 0.036, 0.036, 0.084, 0.166, 0, SLATE).box(0.024, 0.01, 0.012, 0.114, 0.161, 0, BILL).box(0.02, 0.05, 0.03, 0.005, 0.02, 0, FOOT);
  const wing = new Build(); wing.box(0.1, 0.008, 0.17, 0, 0, 0.085, PALE, { tx: 0.75 }).box(0.026, 0.024, 0.14, -0.034, 0, 0.09, SLATE);
  const birds = new THREE.InstancedMesh(b.geometry(), mat, count), wings = new THREE.InstancedMesh(wing.geometry(), mat, count * 2), group = new THREE.Group(); birds.castShadow = true; group.add(birds, wings);
  const m = new THREE.Matrix4(), w = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), p = new THREE.Vector3(), s = new THREE.Vector3(), here = new THREE.Vector3(), next = new THREE.Vector3();
  /** Where bird i sits before its flight n. */
  const seat = (i: number, n: number) => spot(rnd(i, n, 11), rnd(i, n, 12), rnd(i, n, 13));
  /** The flight of bird i in spell n: from where to where, when it starts, how long it takes, and the way it goes. Worked out once for each spell. */
  const plan = (i: number, n: number) => {
    const g = Math.floor(i / PARTY), A = seat(i, n), B = seat(i, n + 1), a0 = Math.atan2(A[2] - z, A[0] - x), r0 = Math.hypot(A[0] - x, A[2] - z), r1 = Math.hypot(B[0] - x, B[2] - z), dir = rnd(g, n, 21) < 0.5 ? -1 : 1;
    // (a party keeps to one way round; most go once about, some only part of the way, a few twice)
    let turn = (Math.atan2(B[2] - z, B[0] - x) - a0) * dir; turn = ((turn % 6.2832) + 6.2832) % 6.2832; const more = rnd(g, n, 22); turn += more < 0.35 && turn > 1.2 ? 0 : more < 0.85 ? 6.2832 : 12.5664;
    const out = 2.5 + 4 * rnd(g, n, 23) + 1.2 * rnd(i, n, 24), up = 1.2 + 3.6 * rnd(g, n, 25) + rnd(i, n, 26), long = Math.max(4, (turn * ((r0 + r1) / 2 + out * 0.75)) / (4.6 + rnd(i, n, 27)));
    return { n, A, B, a0, r0, r1, turn: turn * dir, out, up, long, start: rnd(g, n, 28) * (SPELL - 38) + rnd(i, n, 29) * 1.6, w1: 1.3 + 2 * rnd(i, n, 30), w2: 6.283 * rnd(i, n, 31), sway: 0.5 + 0.9 * rnd(i, n, 32) };
  };
  const plans: ReturnType<typeof plan>[] = [];
  /** Where it is, u of the way through a flight. It is out clear of the eaves before it climbs. */
  const fly = (f: ReturnType<typeof plan>, u: number, to: THREE.Vector3) => {
    const go = u * u * (3 - 2 * u), hop = Math.sin(Math.PI * u), o = Math.min(1, (Math.min(u, 1 - u) * f.long) / 2), wide = o * o * (3 - 2 * o), a = f.a0 + f.turn * go + 0.12 * hop * Math.sin(f.w1 * 5 * u + f.w2);
    const r = f.r0 + (f.r1 - f.r0) * go + wide * (f.out + f.sway * Math.sin(f.w1 * 4 * u + f.w2) * hop), y = f.A[1] + (f.B[1] - f.A[1]) * go + hop * hop * (f.up + 0.6 * f.sway * Math.sin(f.w1 * 6 * u + f.w2 * 2)) + 0.35 * hop;
    return to.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
  };
  const update = (time: number) => {
    let up = 0; const feared = shy ? shy() : [];
    for (let i = 0; i < count; i++) {
      const g = Math.floor(i / PARTY), late = time + rnd(g, 41) * SPELL, n = Math.floor(late / SPELL); let f = plans[i]; if (!f || f.n !== n) f = plans[i] = plan(i, n);
      // (frightened: one still to fly this spell goes now; one that has flown goes round and comes back to where it was)
      if (feared.length) { const now = late - n * SPELL, done = now > f.start + f.long, at = done ? f.B : f.A; if ((done || f.start - now > 0.15) && at[1] < 0.3 && feared.some(c => (c.x - at[0]) ** 2 + (c.y - at[2]) ** 2 < 6)) { if (done) f = plans[i] = { ...f, A: f.B, a0: Math.atan2(f.B[2] - z, f.B[0] - x), r0: f.r1, turn: f.turn < 0 ? -6.2832 : 6.2832 }; f.start = now + 0.12 * rnd(i, n, 61); f.long = Math.max(3.4, f.long * 0.62); } }
      const u = (late - n * SPELL - f.start) / f.long, size = 0.9 + 0.25 * rnd(i, 1); let yaw = 0, tip = 0;
      if (u > 0 && u < 1) {
        fly(f, u, here); fly(f, Math.min(1, u + 0.01), next); if (u > 0.985) fly(f, u - 0.01, next).multiplyScalar(-1).addScaledVector(here, 2);
        const dx = next.x - here.x, dy = next.y - here.y, dz = next.z - here.z; yaw = Math.atan2(-dz, dx); tip = Math.max(-0.5, Math.min(0.6, Math.atan2(dy, Math.hypot(dx, dz)))); p.copy(here);
      } else {
        // it turns to face another way now and then, and pecks in short bouts
        const at = u <= 0 ? f.A : f.B, beat = time * (0.17 + 0.13 * rnd(i, 2)) + rnd(i, 3) * 20, k = Math.floor(beat), t = Math.min(1, (beat - k) * 6), from = rnd(i, k, 51) * 6.2832; let to = rnd(i, k + 1, 51) * 6.2832; if (to - from > Math.PI) to -= 6.2832; else if (from - to > Math.PI) to += 6.2832;
        yaw = from + (to - from) * t; tip = t >= 1 && rnd(i, k, 52) < 0.45 ? -0.55 * Math.max(0, Math.sin(time * (5 + 3 * rnd(i, 4)))) : 0; p.set(at[0], at[1], at[2]);
      }
      birds.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(0, yaw, tip)), s.setScalar(size)));
      if (u <= 0 || u >= 1) continue;
      const open = Math.min(1, u * f.long * 4, (1 - u) * f.long * 4), glide = Math.sin(time * 0.9 + i * 2.1) > 0.55 && u > 0.2 && u < 0.8, flap = glide ? 0.12 : Math.sin(time * (15 + 4 * rnd(i, 5)) + i) * 0.85 + 0.15;
      for (const side of [0, 1]) wings.setMatrixAt(up++, w.compose(p.set(0.01, 0.105, side ? -0.03 : 0.03), q.setFromEuler(e.set(side ? Math.PI + flap : -flap, 0, 0)), s.setScalar(open)).premultiply(m));
    }
    wings.count = up; birds.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
  update(0); birds.frustumCulled = wings.frustumCulled = false; return { group, update };
}
