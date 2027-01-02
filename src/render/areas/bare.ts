// The painted things of a stupa, its eyes and its dome, as plain coloured shapes instead of pictures: for where there is no page to paint on, as when the city is built (pick.ts), and for anything seen from the height one plays at.
import * as THREE from 'three';

type V = [number, number];
export const BARE = typeof document === 'undefined';
const mesh = (P: number[], C: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); };
/** A whitewashed dome with saffron run down it in petals: the curves of the painted one (parts.ts, `dome`), laid on as bands. `prof` from the bottom up; `n` petals. */
export function plainDome(prof: number[][], n: number, strong: number): THREE.Mesh {
  const P: number[] = [], C: number[] = [], white = new THREE.Color(0xf5f1e7), c = new THREE.Color(), N = 72, lo = prof[0][1], hi = prof[prof.length - 1][1], r0 = prof[0][0];
  // (a smooth line through the profile, and how far down the painted picture each height is)
  const rows: number[][] = []; for (let j = 0; j + 1 < prof.length; j++) { const a = prof[Math.max(0, j - 1)], b = prof[j], d = prof[j + 1], e = prof[Math.min(prof.length - 1, j + 2)], m = prof.length > 5 ? 3 : 1; for (let k = 0; k < m; k++) { const t = k / m, h = (q: number) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); rows.push([h(0), h(1)]); } } rows.push(prof[prof.length - 1]);
  const down = (r: number[]) => (1 - ((r[1] - lo) / (hi - lo)) * 0.62 - 0.38 * (1 - r[0] / r0)) * 512, D = rows.map(down);
  const at = (a: number, v: number, o = 0): number[] => { let j = 0; while (j < rows.length - 2 && D[j + 1] > v) j++; const t = Math.max(0, Math.min(1, (D[j] - v) / (D[j] - D[j + 1] || 1))), A = rows[j], B = rows[j + 1], r = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, nx = B[1] - A[1], ny = A[0] - B[0], l = Math.hypot(nx, ny) || 1, R = r + (nx / l) * o; return [Math.cos(a) * R, y + (ny / l) * o, Math.sin(a) * R]; };
  const quad = (a: number[], b: number[], d: number[], e: number[], hex: THREE.Color, k = 1) => { P.push(...a, ...b, ...d, ...a, ...d, ...e); for (let i = 0; i < 6; i++) C.push(hex.r * k, hex.g * k, hex.b * k); };
  const ring = (i: number, r: number[]) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * r[0], r[1], Math.sin(a) * r[0]]; };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) quad(ring(i + 1, rows[j]), ring(i, rows[j]), ring(i, rows[j + 1]), ring(i + 1, rows[j + 1]), white, 0.965 + 0.035 * ((i * 7919 + 13) % 5) / 4);
  const w = 2048 / n, M = 10, turn = (x: number) => (x / 2048) * Math.PI * 2, thick = r0 * 0.004, paint = (k: number) => c.setHex(0xf5f1e7).lerp(new THREE.Color(0xe8b23a), Math.min(1, k)).clone();
  for (const [y0, dip, wd, al, o] of [[36, 150, 17, 1, 2], [30, 104, 11, 0.75, 1]]) for (let i = 0; i < n; i++) { const x = (i + 0.5) * w, L = Array.from({ length: M + 1 }, (_, k) => { const t = k / M, u = 1 - t; return [x + w * (3 * u * u * t * 0.06 + 3 * u * t * t * 0.94 + t * t * t), y0 + dip * 1.25 * 3 * (u * u * t + u * t * t)]; }), col = paint(strong * al * 1.35);
    const S = L.map((q, k) => { const a = L[Math.max(0, k - 1)], b = L[Math.min(M, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l].map(v => v * wd * 0.5); });
    for (let k = 0; k < M; k++) { const a = L[k], b = L[k + 1], s = S[k], e = S[k + 1], f = (x1: number, y1: number) => at(turn(x1), y1, thick * o); quad(f(b[0] + e[0], b[1] + e[1]), f(a[0] + s[0], a[1] + s[1]), f(a[0] - s[0], a[1] - s[1]), f(b[0] - e[0], b[1] - e[1]), col); } }
  { const col = paint(strong * 0.95); for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2; quad(at(b, 26, thick), at(a, 26, thick), at(a, 2, thick), at(b, 2, thick), col); } }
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
