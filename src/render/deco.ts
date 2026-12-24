// Decoration: things that are drawn and never collided with (see the 'deco' zones written by
// src/map/shapes.ts). Spires, prayer flags, cows, poles and
// wires, washing, kites, lamps. All of it is out of reach by rule: inside
// something solid, flat against a wall, or above head height.
import * as THREE from 'three';
import type { World } from '../sim/world';
import { Build } from './art/shapes';
import { makeCow } from './art/cow';
import { makeStupa } from './art/stupa';

const GILT = 0xc99a2e;
const FLAG = [0x2f6fd0, 0xf2efe6, 0xd0342c, 0x3c9a4b, 0xe8c531];

/** Draws it all into `group`; what comes back moves the parts of it that move. */
export function buildDeco(w: World, group: THREE.Group): (time: number) => void {
  const moving: { update(time: number): void }[] = [], update = (time: number) => { for (const m of moving) m.update(time); }; let cows = 0;
  const zones = w.zones.filter(z => z.type === 'deco' && z.params);
  if (!zones.length) return update;
  const gilt = new THREE.MeshLambertMaterial({ color: GILT }), white = new THREE.MeshLambertMaterial({ color: 0xf2efe6 });
  const flags: { m: THREE.Matrix4; c: number }[] = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const add = (mesh: THREE.Object3D) => { mesh.traverse(o => { (o as THREE.Mesh).castShadow = true; }); group.add(mesh); };
  /** Everything of Kathmandu's streets that is made of plain pieces: the tops of the poles, bulbs. One mesh. */
  const kit = new Build(), bulbs = new Build(), cables: number[] = [];
  for (const zn of zones) {
    const P = zn.params as Record<string, number>, kind = zn.params!.kind as string;
    if (kind === 'road') continue; // drawn with the ground (worldmesh)
    if (kind === 'spire') {
      const { x, y, z, h, r } = P;
      let base = z;
      if (P.dome) {
        // a wayside shrine: a small white dome with a short spire
        const d = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), white);
        d.position.set(x, z, y); add(d);
        base = z + r * 1.1;
      }
      // thirteen rings, each smaller than the one below, then a parasol and a point
      const hh = z + h - base, n = 13, ring = (hh * 0.78) / n, pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
      for (let i = 0; i < n; i++) { const rr = r * (1 - (i / n) * 0.75); pts.push(new THREE.Vector2(rr, i * ring), new THREE.Vector2(rr, (i + 0.72) * ring), new THREE.Vector2(rr * 0.8, (i + 0.72) * ring), new THREE.Vector2(rr * 0.8, (i + 1) * ring)); }
      pts.push(new THREE.Vector2(r * 0.45, hh * 0.8), new THREE.Vector2(r * 0.45, hh * 0.84), new THREE.Vector2(r * 0.08, hh * 0.86), new THREE.Vector2(0, hh));
      const sp = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), gilt);
      sp.position.set(x, base, y); add(sp);
    } else if (kind === 'stupa') {
      const st = makeStupa(); st.group.position.set(P.x, P.z, P.y); group.add(st.group); moving.push(st);
    } else if (kind === 'cow') {
      const { x, y, z, h } = P, cow = makeCow(cows++);
      cow.group.position.set(x, z, y); cow.group.rotation.y = -h; group.add(cow.group); moving.push(cow);
    } else if (kind === 'pole') {
      // two cross arms with their insulators, and on every other pole a grey transformer
      const { x, y, z, k } = P;
      for (const q of [0.12, 0.42]) { kit.box(0.7, 0.05, 0.05, x, z - q, y, 0x6b6e73).box(0.05, 0.05, 0.7, x, z - q - 0.05, y, 0x6b6e73); for (const s2 of [-0.3, 0.3]) kit.prism(6, 0.06, 0.09, x + s2, z - q + 0.07, y, 0xe8dcc0); }
      if (k % 2) kit.prism(8, 0.34, 0.5, x, z - 0.86, y, 0x8d99a6).prism(8, 0.38, 0.05, x, z - 0.6, y, 0x5f666c);
      else kit.prism(8, 0.36, 0.1, x, z - 0.72, y, 0x17191c); // (a coil of spare cable)
    } else if (kind === 'washing') {
      // a line across a lane with the day's washing on it
      const { x0, y0, z0, x1, y1, z1, k } = P, L = Math.hypot(x1 - x0, y1 - y0), ry = -Math.atan2(y1 - y0, x1 - x0), n = 8, at = (t: number) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 0.4 * t * (1 - t), y0 + (y1 - y0) * t], C = [0xf2efe6, 0xc0392b, 0x3b78b5, 0xe0a02f, 0x2f8f6b, 0x8e3b7a, 0xe8c9a0];
      for (let i = 0; i < n; i++) cables.push(...at(i / n), ...at((i + 1) / n));
      for (let t = 0.3 / L, i = 0; t < 1 - 0.3 / L; i++) { const wd = 0.2 + ((i * 5 + k * 3) % 4) * 0.06, hg = 0.26 + ((i * 7 + k) % 3) * 0.07, p = at(t + wd / 2 / L); kit.box(wd, hg, 0.02, p[0], p[1] - hg / 2, p[2], C[(i * 3 + k) % 7], { ry }); if ((i + k) % 3 === 0) kit.box(wd * 0.5, 0.05, 0.03, p[0], p[1] - hg * 0.4, p[2], 0xf2efe6, { ry }); t += (wd + 0.07) / L; }
    } else if (kind === 'kite') {
      // a paper kite, high over the roofs as in the autumn feast days, with its tail and its string
      const { x, y, z, sx, sy, sz, k } = P, C = [[0xd7263d, 0xf5f1e6], [0x2f6fb5, 0xf2c230], [0x1f8a5b, 0xf5f1e6], [0x7a3f8f, 0xf08a24]][k % 4], a = 0.5 + k * 1.3, ca = Math.cos(a) * 0.42, sa = Math.sin(a) * 0.42, up = 0.3;
      const T = [x - sa * 0.9, z + up, y + ca * 0.9], B = [x + sa * 1.1, z - up, y - ca * 1.1], Lf = [x - ca, z, y - sa], R = [x + ca, z, y + sa], m = [x, z + 0.02, y];
      const tri = (p: number[], q: number[], r: number[], c: number) => { kit.quad(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2], r[0], r[1], r[2], c); kit.quad(p[0], p[1], p[2], r[0], r[1], r[2], q[0], q[1], q[2], q[0], q[1], q[2], c); };
      tri(T, Lf, m, C[0]); tri(T, m, R, C[1]); tri(B, m, Lf, C[1]); tri(B, R, m, C[0]);
      for (let i = 1; i < 6; i++) kit.box(0.1, 0.05, 0.05, B[0] + sa * i * 0.32, B[1] - i * 0.13, B[2] - ca * i * 0.32, C[i % 2], { ry: a + i });
      for (let i = 0; i < 10; i++) for (const t of [i / 10, (i + 1) / 10]) cables.push(x + (sx - x) * t, z + (sz - z) * t - 1.6 * t * (1 - t), y + (sy - y) * t);
    } else if (kind === 'hiti') {
      // a stone water spout: a carved back wall with three gilt spouts over a tank let into the ground
      const { x, y, z, h } = P, ry = -h, ca = Math.cos(h), sa = Math.sin(h), at = (sx: number, sy: number, sz: number, u: number, up2: number, v2: number, c: number, o: object = {}) => kit.box(sx, sy, sz, x + u * ca - v2 * sa, z + up2, y + u * sa + v2 * ca, c, { ry, ...o });
      at(0.36, 0.9, 1.9, 0, 0.45, 0, 0x8f887c); at(0.46, 0.12, 2.0, 0, 0.93, 0, 0x6f685d); at(0.3, 0.3, 0.7, 0, 1.12, 0, 0x8f887c, { tz: 0.5 }); at(0.06, 0.16, 0.2, 0.17, 1.1, 0, 0xd4a537);
      for (const v2 of [-0.6, 0, 0.6]) { at(0.08, 0.3, 0.34, 0.19, 0.55, v2, 0x6f685d); at(0.26, 0.09, 0.1, 0.3, 0.56, v2, 0xd4a537); at(0.03, 0.5, 0.05, 0.42, 0.28, v2, 0xbfe3ee); }
      at(1.0, 0.03, 1.9, 0.72, 0.015, 0, 0x8f887c); at(0.76, 0.03, 1.6, 0.74, 0.022, 0, 0x2f7f93); for (const v2 of [-0.6, 0, 0.6]) at(0.16, 0.03, 0.2, 0.46, 0.03, v2, 0xbfe3ee);
    } else if (kind === 'pipal') {
      // the resting place round an old tree: a drum of dressed stone, red threads wound round the trunk, lamps and marigolds at its foot
      const { x, y, z } = P;
      kit.prism(8, 2.36, 0.4, x, z + 0.2, y, 0x8f887c, { ry: Math.PI / 8 }).prism(8, 2.5, 0.1, x, z + 0.45, y, 0xb3aa9a, { ry: Math.PI / 8 }).prism(8, 0.7, 0.06, x, z + 0.52, y, 0x6b5a45);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.72; kit.lump(1.15 + (i % 3) * 0.15, 0.95, x + Math.cos(a) * r, z + 2.55 + (i % 2) * 0.22, y + Math.sin(a) * r, [0x3f7a35, 0x4b8a3c, 0x356b2e][i % 3]); } kit.lump(1.4, 1.1, x, z + 3.15, y, 0x5a9a45);
      for (const q of [0.75, 0.86, 1.0]) kit.prism(8, 0.36, 0.06, x, z + q, y, q === 0.86 ? 0xf2c230 : 0xb3262e);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; kit.prism(6, 0.09, 0.05, x + Math.cos(a) * 0.5, z + 0.525, y + Math.sin(a) * 0.5, i % 2 ? 0xd4a537 : 0xf0901e); }
      kit.box(0.24, 0.34, 0.2, x + 0.2, z + 0.67, y + 0.5, 0x6f685d, { tx: 0.7, tz: 0.7 }).box(0.12, 0.05, 0.03, x + 0.2, z + 0.7, y + 0.61, 0xb3262e);
    } else if (kind === 'lamp') {
      // an old street lamp in cast copper: a stepped foot, a collared shaft, four curled arms each with its lantern, a wheel on the top
      const { x, y, z } = P, C = 0x9c5f45, D = 0x7a4632;
      kit.prism(8, 0.36, 0.08, x, z + 0.04, y, D).prism(8, 0.26, 0.3, x, z + 0.23, y, C, { tx: 0.8, tz: 0.8 }).prism(8, 0.3, 0.05, x, z + 0.4, y, D).prism(8, 0.12, 1.3, x, z + 1.05, y, C, { tx: 0.75, tz: 0.75 });
      for (const q of [0.75, 1.25, 1.68]) kit.prism(8, 0.19, 0.06, x, z + q, y, D);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.6, ux = Math.cos(a), uy = Math.sin(a), at = (r: number, h: number) => [x + ux * r, z + h, y + uy * r] as const, ry = -a;
        kit.box(0.26, 0.05, 0.04, ...at(0.15, 1.72), C, { ry, rz: 0.5 }).box(0.16, 0.05, 0.04, ...at(0.32, 1.78), C, { ry }).box(0.03, 0.06, 0.03, ...at(0.38, 1.74), D);
        kit.prism(6, 0.13, 0.17, ...at(0.38, 1.57), 0xf3e6bd, { tx: 1.35, tz: 1.35 }).prism(6, 0.22, 0.08, ...at(0.38, 1.695), D, { tx: 0.25, tz: 0.25 }).prism(6, 0.09, 0.04, ...at(0.38, 1.47), D);
      }
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; kit.box(0.09, 0.035, 0.03, x + Math.cos(a) * 0.14, z + 2.0 + Math.sin(a) * 0.14, y, C, { rz: a + Math.PI / 2 }); if (i < 5) kit.box(0.28, 0.018, 0.02, x, z + 2.0, y, D, { rz: a }); }
      kit.box(0.05, 0.16, 0.04, x, z + 1.79, y, D);
    } else if (kind === 'cafe') {
      // a wooden table, three chairs, two cups; and a striped sunshade over every other one
      const { x, y, z, h, k } = P, ry = -h, ca = Math.cos(h), sa = Math.sin(h), at = (sx: number, sy: number, sz: number, u: number, up2: number, v2: number, c: number, o: object = {}) => kit.box(sx, sy, sz, x + u * ca - v2 * sa, z + up2, y + u * sa + v2 * ca, c, { ry, ...o }), W = 0xa05a34, D = 0x7a4226;
      at(0.4, 0.03, 0.4, 0, 0.28, 0, W); for (const u of [-0.15, 0.15]) for (const v2 of [-0.15, 0.15]) at(0.03, 0.27, 0.03, u, 0.135, v2, D);
      for (const [u, v2] of [[-0.34, 0], [0.34, 0], [0, 0.34]]) { at(0.17, 0.025, 0.17, u, 0.17, v2, W); for (const p of [-0.065, 0.065]) for (const q of [-0.065, 0.065]) at(0.025, 0.16, 0.025, u + p, 0.08, v2 + q, D); const s = u ? Math.sign(u) : 0, bu = u + s * 0.075, bv = v2 + (s ? 0 : 0.075); at(s ? 0.022 : 0.17, 0.05, s ? 0.17 : 0.022, bu, 0.33, bv, W); for (const p of [-0.07, 0.07]) at(0.022, 0.18, 0.022, bu + (s ? 0 : p), 0.26, bv + (s ? p : 0), D); }
      for (const u of [-0.09, 0.1]) kit.prism(6, 0.05, 0.05, x + u * ca, z + 0.32, y + u * sa, 0xf5f1e6);
      if (k % 2) {
        kit.prism(6, 0.03, 1.2, x, z + 0.75, y, 0xe8dcc0);
        const C = [0xd8335a, 0xf2c230, 0x2f8f9e, 0xf08a24]; for (let i = 0; i < 8; i++) { const a0 = (i * Math.PI) / 4, a1 = a0 + Math.PI / 4, p = [x + Math.cos(a0) * 0.62, z + 1.12, y + Math.sin(a0) * 0.62], q = [x + Math.cos(a1) * 0.62, z + 1.12, y + Math.sin(a1) * 0.62], T = [x, z + 1.36, y]; kit.quad(p[0], p[1], p[2], T[0], T[1], T[2], q[0], q[1], q[2], q[0], q[1], q[2], C[i % 4]); kit.quad(p[0], p[1], p[2], q[0], q[1], q[2], T[0], T[1], T[2], T[0], T[1], T[2], C[i % 4], 0.6); }
      }
    } else if (kind === 'wires') {
      // far too many cables, no two hanging alike
      const { x0, y0, x1, y1, z, k } = P, len = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / len, py = (x1 - x0) / len;
      for (let c = 0; c < 7; c++) {
        const off = (c - 3) * 0.09, drop = 0.15 + ((c * 37 + k * 53) % 11) * 0.045, z0 = z - (c % 3) * 0.12, n = 12;
        for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) cables.push(x0 + (x1 - x0) * t + px * off, z0 - drop * 4 * t * (1 - t), y0 + (y1 - y0) * t + py * off);
      }
    } else if (kind === 'lights') {
      const { x0, y0, z0, x1, y1, z1, k } = P, C = [0xffd36b, 0xff7a59, 0x6fe0c8, 0xff8fc8], n = 13;
      for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) cables.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 1.2 * t * (1 - t), y0 + (y1 - y0) * t);
      for (let i = 1; i < n; i++) { const t = i / n; bulbs.prism(6, 0.13, 0.15, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 1.2 * t * (1 - t) - 0.09, y0 + (y1 - y0) * t, C[(i + k) % 4]); }
    } else if (kind === 'flags') {
      const { x0, y0, z0, x1, y1, z1, n, sag } = P;
      const pts: THREE.Vector3[] = [];
      const yaw = Math.atan2(-(y1 - y0), x1 - x0);
      for (let i = 0; i <= n; i++) {
        const t = i / n, zz = z0 + (z1 - z0) * t - sag * 4 * t * (1 - t);
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, zz, y0 + (y1 - y0) * t));
        if (i === 0 || i === n) continue;
        v.set(x0 + (x1 - x0) * t, zz - 0.16, y0 + (y1 - y0) * t);
        q.setFromAxisAngle(up, yaw);
        s.set(0.24, 0.3, 1);
        flags.push({ m: new THREE.Matrix4().compose(v, q, s), c: FLAG[i % 5] });
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a3028 })));
    }
  }
  if (kit.tris) add(kit.mesh());
  if (bulbs.tris) group.add(bulbs.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false));
  if (cables.length) group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cables, 3)), new THREE.LineBasicMaterial({ color: 0x1b1c1f })));
  if (flags.length) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flags.length);
    const col = new THREE.Color();
    flags.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, col.setHex(f.c)); });
    group.add(im);
  }
  void m4;
  return update;
}
