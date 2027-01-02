// The painted things of a stupa, its eyes and its dome, as plain coloured shapes instead of pictures: for where there is no page to paint on, as when the city is built (pick.ts), and for anything seen from the height one plays at.
import * as THREE from 'three';

type V = [number, number];
export const BARE = typeof document === 'undefined';
const mesh = (P: number[], C: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); };
/** A whitewashed dome with saffron run down it in petals. `prof` from the bottom up; `n` petals. */
export function plainDome(prof: number[][], n: number, strong: number): THREE.Mesh {
  const P: number[] = [], C: number[] = [], white = new THREE.Color(0xf5f1e7), saff = new THREE.Color(0xe2b04a), c = new THREE.Color(), N = Math.max(36, n * 4), rows: number[][] = []; for (let j = 0; j + 1 < prof.length; j++) for (let e = 0; e < 2; e++) rows.push([prof[j][0] + ((prof[j + 1][0] - prof[j][0]) * e) / 2, prof[j][1] + ((prof[j + 1][1] - prof[j][1]) * e) / 2]); rows.push(prof[prof.length - 1]); const lo = prof[0][1], hi = prof[prof.length - 1][1];
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) {
    const at = (a: number, r: number[]) => [Math.cos((a / N) * Math.PI * 2) * r[0], r[1], Math.sin((a / N) * Math.PI * 2) * r[0]], a = at(i + 1, rows[j]), b = at(i, rows[j]), d = at(i, rows[j + 1]), e = at(i + 1, rows[j + 1]), down = (hi - (rows[j][1] + rows[j + 1][1]) / 2) / (hi - lo), ph = (((i + 0.5) / N) * n) % 1, dip = 0.1 + 0.34 * Math.sin(ph * Math.PI), on = down < 0.06 || Math.abs(down - dip) < 0.06;
    c.copy(white).lerp(saff, on ? Math.min(1, strong * 1.25) : 0); P.push(...a, ...b, ...d, ...a, ...d, ...e); for (let k = 0; k < 6; k++) C.push(c.r, c.g, c.b);
  }
  return mesh(P, C);
}
const curve = (p: V, a: V, b: V, q: V, n: number): V[] => Array.from({ length: n }, (_, i): V => { const t = (i + 1) / n, u = 1 - t; return [u * u * u * p[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * q[0], u * u * u * p[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * q[1]]; });
const ring = (x: number, y: number, r: number, n = 12): V[] => Array.from({ length: n }, (_, i): V => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);
const stroke = (l: V[], w: number): V[] => { const side = (s: number): V[] => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / L) * s * w, p[1] + ((b[0] - a[0]) / L) * s * w]; }); return [...side(0.5), ...side(-0.5).reverse()]; };
/** What is on one face, 640 by 480, y down: brows, half-closed eyes, the dot between them and the nose that is the figure 1. */
function face(blue: boolean): { q: V[]; c: number }[] {
  const out: { q: V[]; c: number }[] = [], navy = 0x1d2350, white = 0xfbf8ee, red = 0xb3272b, put = (q: V[], c: number) => out.push({ q, c });
  for (const s of [-1, 1]) {
    const X = (v: number) => 320 + s * v, brow = (e: number): V[] => [[X(34 - e), 200 + e], ...curve([X(34 - e), 196], [X(80), 126 - e], [X(190), 112 - e], [X(262 + e), 196], 7), ...curve([X(262 + e), 200 + e], [X(188), 146 + e], [X(96), 162 + e], [X(34 - e), 200 + e], 7)], eye = (e: number): V[] => [[X(38 - e), 276 + e * 0.4], ...curve([X(38 - e), 276], [X(70), 226 - e], [X(160), 204 - e], [X(286 + e), 226], 8), ...curve([X(286 + e), 226], [X(214), 296 + e], [X(110), 304 + e], [X(38 - e), 276 + e * 0.4], 8)];
    put(brow(9), white); put(brow(0), navy); put(eye(20), white); put(eye(9), navy); put(eye(-7), white); put(ring(X(152), 243, 30), blue ? 0x2f6fc4 : navy); put(ring(X(152), 243, 13), 0x0c1024); put(stroke([[X(38), 262], ...curve([X(38), 262], [X(78), 218], [X(160), 198], [X(286), 218], 7)], 15), navy); put(stroke([[X(44), 278], ...curve([X(44), 278], [X(84), 240], [X(160), 222], [X(270), 234], 7)], 6), red);
  }
  const nose: V[] = [[330, 446], ...curve([330, 446], [300, 418], [372, 392], [364, 346], 6), ...curve([364, 346], [356, 300], [280, 300], [278, 346], 7), ...curve([278, 346], [278, 384], [330, 384], [330, 354], 5)]; for (const [c, w] of [[white, 32], [blue ? 0xa8323a : navy, 19]]) for (let i = 0; i + 1 < nose.length; i++) put(stroke([nose[i], nose[i + 1]], w), c);
  put(ring(320, 178, 17), 0xe0a83c); put(ring(320, 178, 11), red); return out;
}
/** Four faces of the box: half its breadth at the foot and at the top, from y0 to y1. */
export function plainEyes(r0: number, r1: number, y0: number, y1: number, blue: boolean): THREE.Mesh {
  const P: number[] = [], C: number[] = [], col = new THREE.Color(), F = face(blue), lift = (y1 - y0) * 0.004;
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, o: number) => { const r = r0 + (r1 - r0) * v, x = (u * 2 - 1) * r, z = r + o; return [x * c - z * s, y0 + (y1 - y0) * v, x * s + z * c]; }, put = (l: V[], hex: number, o: number) => { const p = THREE.ShapeUtils.area(l.map(([x, y]) => new THREE.Vector2(x, -y))) < 0 ? l.slice().reverse() : l; col.setHex(hex); for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, -y)), [])) { for (const i of t) { P.push(...at(p[i][0] / 640, 1 - p[i][1] / 480, o)); C.push(col.r, col.g, col.b); } } };
    put([[0, 0], [0, 480], [640, 480], [640, 0]], blue ? 0xdfb75a : 0xc9a052, 0); F.forEach((f, i) => put(f.q, f.c, lift * (2 + i * 0.35)));
  }
  return mesh(P, C);
}
