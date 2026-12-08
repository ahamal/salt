// Decoration: things that are drawn and never collided with (see the 'deco' zones written by
// src/map/shapes.ts). Spires, the eyes on a stupa's crown, roof finials and struts, carved
// window bands, prayer flags and guardian figures. All of it is out of reach by rule: inside
// something solid, flat against a wall, or above head height.
import * as THREE from 'three';
import type { World } from '../sim/world';

const GILT = 0xc99a2e, TIMBER = 0x4a2f1c, STONE = 0x9e958a;
const FLAG = [0x2f6fd0, 0xf2efe6, 0xd0342c, 0x3c9a4b, 0xe8c531];

function eyesTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c99a2e'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#b7892a'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 118, 256, 10);
  // two half-closed eyes under level brows, and the curl between them
  for (const cx of [78, 178]) {
    g.fillStyle = '#f6f2e6'; g.beginPath(); g.ellipse(cx, 60, 36, 15, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1c2a55'; g.beginPath(); g.ellipse(cx, 58, 13, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c99a2e'; g.fillRect(cx - 40, 38, 80, 14);
    g.strokeStyle = '#1c2a55'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 38, 52); g.quadraticCurveTo(cx, 42, cx + 38, 52); g.stroke();
    g.strokeStyle = '#7a1f1f'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 40, 34); g.quadraticCurveTo(cx, 22, cx + 40, 34); g.stroke();
  }
  g.strokeStyle = '#7a1f1f'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 62); g.bezierCurveTo(112, 80, 112, 100, 128, 100); g.bezierCurveTo(140, 100, 140, 86, 130, 86); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function windowBand(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4a2f1c'; g.fillRect(0, 0, 64, 32);
  g.fillStyle = '#2a190e'; g.fillRect(14, 5, 36, 22);
  g.strokeStyle = '#7a5332'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14 + i * 9, 5); g.lineTo(14 + i * 9, 27); g.stroke(); }
  for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(14, 5 + j * 11); g.lineTo(50, 5 + j * 11); g.stroke(); }
  g.fillStyle = '#7a5332'; g.fillRect(8, 2, 48, 3); g.fillRect(8, 27, 48, 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildDeco(w: World, group: THREE.Group) {
  const zones = w.zones.filter(z => z.type === 'deco' && z.params);
  if (!zones.length) return;
  const gilt = new THREE.MeshLambertMaterial({ color: GILT }), white = new THREE.MeshLambertMaterial({ color: 0xf2efe6 }), stone = new THREE.MeshLambertMaterial({ color: STONE });
  const timber = new THREE.MeshLambertMaterial({ color: TIMBER });
  let eyes: THREE.Texture | null = null, band: THREE.Texture | null = null;
  const struts: THREE.Matrix4[] = [], flags: { m: THREE.Matrix4; c: number }[] = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const add = (mesh: THREE.Object3D) => { mesh.traverse(o => { (o as THREE.Mesh).castShadow = true; }); group.add(mesh); };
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
    } else if (kind === 'finial') {
      const { x, y, z, h } = P;
      const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(h * 0.16, 0), new THREE.Vector2(h * 0.2, h * 0.2), new THREE.Vector2(h * 0.07, h * 0.38), new THREE.Vector2(h * 0.13, h * 0.5), new THREE.Vector2(h * 0.04, h * 0.66), new THREE.Vector2(0, h)];
      const f = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), gilt);
      f.position.set(x, z, y); add(f);
    } else if (kind === 'eyes') {
      const { x, y, z, size } = P;
      eyes ??= eyesTexture();
      const mat = new THREE.MeshBasicMaterial({ map: eyes, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      for (let d = 0; d < 4; d++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(size, 2 * 0.96), mat);
        const a = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][d], ox = [0, 1, 0, -1][d], oy = [-1, 0, 1, 0][d];
        pl.position.set(x + ox * (size / 2 + 0.012), z, y + oy * (size / 2 + 0.012));
        pl.rotation.y = a;
        group.add(pl);
      }
    } else if (kind === 'figure') {
      const { x, y, z, size } = P, g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(size * 0.62, size * 0.62, size * 0.8), stone); body.position.y = size * 0.31;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(size * 0.5, size * 0.5, size * 0.4), stone); chest.position.set(0, size * 0.75, size * 0.24);
      const head = new THREE.Mesh(new THREE.BoxGeometry(size * 0.44, size * 0.4, size * 0.44), stone); head.position.set(0, size * 1.12, size * 0.3);
      g.add(body, chest, head);
      g.position.set(x, z, y);
      // (facing out from the steps it guards: by its face on a square temple, by its own angle on a turned one)
      g.rotation.y = P.rot !== undefined ? P.rot : [Math.PI, Math.PI / 2, 0, -Math.PI / 2][(P.face as number) ?? 2];
      add(g);
    } else if (kind === 'struts') {
      // carved timber struts leaning out from the wall to hold up the eave, every half block
      const { x0, y0, x1, y1, z, eave } = P;
      const len = Math.hypot(eave * 0.85, 0.75);
      const one = (px: number, py: number, ox: number, oy: number) => {
        v.set(px + ox * eave * 0.42, z - 0.4, py + oy * eave * 0.42);
        q.setFromUnitVectors(up, new THREE.Vector3(ox * eave * 0.85, 0.75, oy * eave * 0.85).normalize());
        s.set(0.09, len, 0.09);
        struts.push(new THREE.Matrix4().compose(v, q, s));
      };
      for (let t = x0 + 0.25; t < x1; t += 0.5) { one(t, y0, 0, -1); one(t, y1, 0, 1); }
      for (let t = y0 + 0.25; t < y1; t += 0.5) { one(x0, t, -1, 0); one(x1, t, 1, 0); }
    } else if (kind === 'windows') {
      // a band of carved windows round the house, flat against the brick
      band ??= windowBand();
      const { bx0, by0, bx1, by1, z } = P, hgt = 0.5, e = 0.012;
      const face = (cx: number, cy: number, len: number, rot: number) => {
        const tex = band!.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, Math.round(len)), 1);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.3, hgt), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
        pl.position.set(cx, z + hgt / 2, cy); pl.rotation.y = rot;
        group.add(pl);
      };
      face((bx0 + bx1) / 2, by0 - e, bx1 - bx0, Math.PI); face((bx0 + bx1) / 2, by1 + e, bx1 - bx0, 0);
      face(bx0 - e, (by0 + by1) / 2, by1 - by0, -Math.PI / 2); face(bx1 + e, (by0 + by1) / 2, by1 - by0, Math.PI / 2);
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
  if (struts.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), timber, struts.length);
    struts.forEach((m, i) => im.setMatrixAt(i, m));
    group.add(im);
  }
  if (flags.length) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flags.length);
    const col = new THREE.Color();
    flags.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, col.setHex(f.c)); });
    group.add(im);
  }
  void m4;
}
