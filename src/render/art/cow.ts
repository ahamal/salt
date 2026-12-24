// A cow asleep in the road, as they are all over Kathmandu: legs folded under, the head laid round to one side. It breathes, an
// ear flicks, the tail swishes, and every so often it lifts its head, opens its eyes, chews and lays it down again. Everything
// follows from the time alone, so every player sees the same cow doing the same thing.
//   x is forward, y up, z across; it lies on y = 0. The solid under it is Kathmandu.cow (src/map/kathmandu.ts).
import * as THREE from 'three';
import { Build, smooth } from './shapes';

export interface CowArt { group: THREE.Group; update(time: number): void }

const HORN = 0xe9dcc0, TIP = 0x4a4038, HOOF = 0x2c2622, MUZZLE = 0xe0b3a0, EYE = 0x14110f;
/** The hide, its patches, and the head. */
const COATS = [[0xf1ece1, 0x2b2725, 0x2b2725], [0xf1ece1, 0x8a4f2b, 0x8a4f2b], [0xb98a5c, 0xf1ece1, 0x9a6d43]];
/** Seconds between one waking and the next. */
const ROUND = 11;

export function makeCow(seed = 0): CowArt {
  const [HIDE, PATCH, FACE] = COATS[seed % COATS.length], group = new THREE.Group();
  const joint = (parent: THREE.Object3D, b: Build, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(b.mesh()); parent.add(g); return g; };

  // the trunk, in lengths from tail to chest: each one swells to its middle height and rounds in to the back
  const trunk = new Build();
  const length = (x: number, l: number, h: number, w: number, c: number, o: object = {}) => {
    trunk.box(l, h * 0.45, w * 0.86, x, h * 0.225, 0, c, { tz: 1 / 0.86 }).box(l, h * 0.55, w, x, h * 0.725, 0, c, { tz: 0.5, ...o });
  };
  length(-0.335, 0.09, 0.24, 0.3, HIDE, { tx: 0.5, dx: 0.02 });
  length(-0.215, 0.17, 0.31, 0.37, PATCH);
  length(-0.05, 0.2, 0.28, 0.4, HIDE);
  length(0.125, 0.17, 0.3, 0.36, HIDE);
  length(0.245, 0.1, 0.27, 0.29, PATCH, { tx: 0.7, dx: -0.015 });
  trunk.box(0.13, 0.05, 0.12, 0.13, 0.315, 0, HIDE, { tx: 0.5, tz: 0.5 }); // (the hump over the shoulders)
  const body = joint(group, trunk, 0, 0, 0);

  // the legs, folded: a haunch and a shank behind, a bent knee in front
  const legs = new Build();
  for (const s of [-1, 1]) {
    legs.box(0.22, 0.17, 0.07, -0.2, 0.085, s * 0.2, PATCH, { tx: 0.6, tz: 0.6, dz: -s * 0.012 });
    legs.box(0.2, 0.05, 0.055, -0.09, 0.026, s * 0.235, HIDE).box(0.05, 0.055, 0.06, 0.03, 0.028, s * 0.235, HOOF);
    legs.box(0.17, 0.075, 0.07, 0.27, 0.038, s * 0.12, HIDE, { tx: 0.85, tz: 0.8 }).box(0.05, 0.05, 0.06, 0.17, 0.026, s * 0.175, HOOF);
  }
  group.add(legs.mesh());

  // the neck turns at the chest, the head at the neck
  const neck = joint(group, new Build().box(0.17, 0.15, 0.15, 0.06, 0.01, 0, FACE, { tz: 0.75, rz: 0.25 }), 0.25, 0.18, 0);
  const skull = new Build().box(0.17, 0.14, 0.15, 0.06, 0, 0, FACE, { tx: 0.88, tz: 0.8, nose: 0.86 }).box(0.13, 0.095, 0.1, 0.19, -0.018, 0, FACE, { tz: 0.85, drop: 0.015 });
  skull.box(0.16, 0.02, 0.045, 0.1, 0.066, 0, HIDE === 0xf1ece1 ? HIDE : 0xf1ece1, { rz: -0.12 }); // (the blaze)
  skull.box(0.07, 0.075, 0.115, 0.265, -0.012, 0, MUZZLE, { tx: 0.8, tz: 0.85 }); for (const s of [-1, 1]) skull.box(0.012, 0.02, 0.022, 0.3, 0.0, s * 0.028, EYE);
  for (const s of [-1, 1]) skull.box(0.036, 0.036, 0.075, 0.015, 0.075, s * 0.075, HORN, { rx: -s * 0.35 }).box(0.03, 0.075, 0.03, 0.025, 0.115, s * 0.112, HORN, { tx: 0.8, tz: 0.8 }).box(0.022, 0.04, 0.022, 0.035, 0.165, s * 0.104, TIP, { tx: 0.4, tz: 0.4 });
  const head = joint(neck, skull, 0.13, 0.05, 0);
  const jaw = joint(head, new Build().box(0.15, 0.03, 0.085, 0.09, -0.012, 0, MUZZLE), 0.13, -0.06, 0);
  const ears = [-1, 1].map(s => joint(head, new Build().box(0.06, 0.022, 0.12, 0, 0, s * 0.065, FACE, { tx: 0.8 }).box(0.032, 0.01, 0.08, 0.002, 0.011, s * 0.065, MUZZLE), -0.005, 0.025, s * 0.06));
  const eyes = [-1, 1].map(s => joint(head, new Build().box(0.034, 0.034, 0.012, 0, 0, 0, EYE), 0.1, 0.018, s * 0.066));

  // the tail comes down off the rump and lies along the near side
  const tail = joint(group, new Build().box(0.035, 0.17, 0.035, -0.02, -0.07, 0.02, HIDE, { rx: -0.25, rz: -0.2 }), -0.36, 0.2, 0.04);
  const whisk = joint(group, new Build().box(0.17, 0.03, 0.03, 0.07, 0, 0, HIDE).box(0.1, 0.045, 0.05, 0.19, 0.004, 0, PATCH, { nose: 0.5 }), -0.4, 0.028, 0.08);

  const side = seed % 2 ? 1 : -1, late = (seed * 3.7) % ROUND;
  /** 0 to 1 and back within `len` seconds of `at`. */
  const blip = (u: number, at: number, len: number) => (u > at && u < at + len ? Math.sin(((u - at) / len) * Math.PI) : 0);
  const update = (time: number) => {
    const t = time + late, u = t % ROUND, up = smooth(5, 6.1, u) * (1 - smooth(9.2, 10.6, u)), chew = up > 0.95 ? Math.sin(t * 7) : 0;
    const breath = Math.sin(t * 1.7);
    body.scale.set(1, 1 + breath * 0.022, 1 + breath * 0.03);
    // asleep the head lies round to one side, its chin by the knee; awake it is up and looks about
    const look = Math.sin((u - 6) * 1.5) * 0.45;
    neck.rotation.set(0, -side * (0.55 * (1 - up)) - look * up * 0.6, -0.42 + up * 0.85 + breath * 0.015);
    head.rotation.set(chew * 0.03, -side * 0.45 * (1 - up) - look * up * 0.6, 0.3 - up * 0.75);
    jaw.rotation.set(0, chew * 0.07, -Math.max(0, chew) * 0.13);
    for (const e of eyes) e.scale.y = 0.22 + 0.78 * up * (1 - blip(u, 7.4, 0.18));
    const f = [blip(u, 2.1, 0.22) + blip(u, 2.4, 0.22) + blip(u, 7.9, 0.25), blip(u, 3.6, 0.22) + blip(u, 6.7, 0.22) + blip(u, 6.95, 0.22)];
    ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.set(s * (0.3 - up * 0.22) - s * f[i] * 0.75, s * f[i] * 0.4, 0); });
    const sw = blip(u, 0.8, 0.9) + blip(u, 4.2, 0.7) + blip(u, 8.2, 0.9);
    whisk.rotation.set(0, -0.5 - sw * 0.95, sw * 0.5); tail.rotation.x = sw * 0.12;
  };
  update(0);
  return { group, update };
}
