// Finds z-fighting in the models: two box faces that lie in one plane, face the same way, and
// overlap. The depth test cannot choose between them, so the picture flickers between the two
// colours as the view moves. A dev check, run from the console with __game.zcheck().
import * as THREE from 'three';

interface Face { n: THREE.Vector3; d: number; q: THREE.Vector3[] }

/** The six outward faces of a box mesh, in the coordinates of `inv` (the model's frame). */
function faces(m: THREE.Mesh, inv: THREE.Matrix4): Face[] {
  const geo = m.geometry; geo.computeBoundingBox(); const bb = geo.boundingBox!;
  const M = inv.clone().multiply(m.matrixWorld);
  const c = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(M);
  const { x: x0, y: y0, z: z0 } = bb.min, { x: x1, y: y1, z: z1 } = bb.max;
  const F = [
    [c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, z1), c(x1, y0, z1)], [c(x0, y0, z0), c(x0, y0, z1), c(x0, y1, z1), c(x0, y1, z0)],
    [c(x0, y1, z0), c(x0, y1, z1), c(x1, y1, z1), c(x1, y1, z0)], [c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, z1), c(x0, y0, z1)],
    [c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)], [c(x0, y0, z0), c(x0, y1, z0), c(x1, y1, z0), c(x1, y0, z0)],
  ];
  const ctr = c((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return F.map(q => {
    const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
    if (q[0].clone().add(q[2]).multiplyScalar(0.5).sub(ctr).dot(n) < 0) n.negate();
    return { n, d: n.dot(q[0]), q };
  });
}

/** Area shared by two convex quads lying in the plane with normal n. */
function overlap(A: THREE.Vector3[], B: THREE.Vector3[], n: THREE.Vector3): number {
  const U = (Math.abs(n.x) < 0.9 ? n.clone().cross(new THREE.Vector3(1, 0, 0)) : n.clone().cross(new THREE.Vector3(0, 1, 0))).normalize();
  const V = n.clone().cross(U).normalize();
  const ccw = (p: number[][]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s >= 0 ? p : p.slice().reverse(); };
  let P = ccw(A.map(p => [p.dot(U), p.dot(V)]));
  const C = ccw(B.map(p => [p.dot(U), p.dot(V)]));
  for (let i = 0; i < C.length && P.length; i++) {
    const a = C[i], b = C[(i + 1) % C.length], out: number[][] = [];
    const inside = (p: number[]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-9;
    for (let j = 0; j < P.length; j++) {
      const p = P[j], q = P[(j + 1) % P.length], ip = inside(p), iq = inside(q);
      if (ip) out.push(p);
      if (ip !== iq) { const dx = q[0] - p[0], dy = q[1] - p[1], ex = b[0] - a[0], ey = b[1] - a[1]; const t = (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) / (ey * dx - ex * dy); out.push([p[0] + dx * t, p[1] + dy * t]); }
    }
    P = out;
  }
  let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
}

/** Faces nearer than this to one plane count as in it: at play distance the depth buffer cannot part them. */
const PLANE_TOL = 0.004;

/**
 * Every pair of box faces in a model that would fight. Groups hidden only until something
 * happens (a driver, a rider, a door, a towel) are checked as if shown. Faces of one colour
 * fight unseen, and faces pointing down are never seen by the camera above: neither counts.
 */
export function zcheck(root: THREE.Object3D): string[] {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const CAN_SHOW = new Set(['driver', 'rider', 'door', 'towel', 'gun', 'ring']);
  const shown = (o: THREE.Object3D | null) => { for (let p = o; p && p !== root.parent; p = p.parent) if (!p.visible && !CAN_SHOW.has(p.name)) return false; return true; };
  const ms: THREE.Mesh[] = [];
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry && m.geometry.type === 'BoxGeometry' && m.name !== 'sil' && shown(m)) ms.push(m); });
  const fs = ms.map(m => faces(m, inv));
  const col = (m: THREE.Mesh) => ((m.material as THREE.MeshLambertMaterial).color ? (m.material as THREE.MeshLambertMaterial).color.getHex() : -1);
  const nm = (m: THREE.Mesh) => `${m.name || 'part'}${m.parent && m.parent.name ? '<' + m.parent.name : ''} #${col(m).toString(16).padStart(6, '0')} ${[m.scale.x, m.scale.y, m.scale.z].map(v => +v.toFixed(3)).join('x')} at ${[m.position.x, m.position.y, m.position.z].map(v => +v.toFixed(3)).join(',')}`;
  const hits: string[] = [];
  for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
    if (col(ms[i]) === col(ms[j])) continue;
    for (const a of fs[i]) for (const b of fs[j]) {
      if (a.n.dot(b.n) < 0.9999 || a.n.y < -0.9 || Math.abs(a.d - b.d) > PLANE_TOL) continue;
      const ar = overlap(a.q, b.q, a.n);
      if (ar > 0.0004) hits.push(`${nm(ms[i])}  and  ${nm(ms[j])}  facing ${[a.n.x, a.n.y, a.n.z].map(v => Math.round(v)).join(',')}, ${ar.toFixed(3)} sq`);
    }
  }
  return hits;
}

/**
 * The same check over the world's own meshes (ground, walls, road paint, water, billboards),
 * triangle by triangle, for faces lying flat on an axis. A mesh drawn with a depth offset (the
 * road paint) is lifted on purpose and is only compared with others that have one too.
 * Returns a line per kind of clash, most frequent first.
 */
export function zcheckWorld(group: THREE.Object3D): string[] {
  group.updateMatrixWorld(true);
  interface Tri { ax: number; sgn: number; o: number; u0: number; u1: number; v0: number; v1: number; t: number[][]; col: number; mi: number; off: boolean; name: string }
  const meshes: THREE.Mesh[] = [];
  group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) meshes.push(m); });
  const tris: Tri[] = [], v = new THREE.Vector3();
  meshes.forEach((m, mi) => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const P = g.attributes.position.array as ArrayLike<number>, C = g.attributes.color ? (g.attributes.color.array as ArrayLike<number>) : null;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const off = mats.some(x => x.polygonOffset);
    const base = (m.material as THREE.MeshBasicMaterial).color ? (m.material as THREE.MeshBasicMaterial).color.getHex() : -1;
    const pts: number[][] = [];
    for (let i = 0; i < P.length / 3; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m.matrixWorld); pts.push([v.x, v.y, v.z]); }
    for (let t = 0; t < pts.length / 3; t++) {
      const a = pts[t * 3], b = pts[t * 3 + 1], c = pts[t * 3 + 2];
      const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
      if (n.length() < 1e-9) continue; n.normalize();
      const nn = [n.x, n.y, n.z], ax = nn.findIndex(x => Math.abs(x) > 0.999);
      if (ax < 0) continue;
      const sgn = nn[ax] > 0 ? 1 : -1;
      if (ax === 1 && sgn < 0) continue; // facing down: never seen from above
      const ua = (ax + 1) % 3, va = (ax + 2) % 3, tri = [a, b, c];
      const col = C ? Math.round(C[t * 9] * 255) * 65536 + Math.round(C[t * 9 + 1] * 255) * 256 + Math.round(C[t * 9 + 2] * 255) : base;
      tris.push({ ax, sgn, o: (a[ax] + b[ax] + c[ax]) / 3, u0: Math.min(a[ua], b[ua], c[ua]), u1: Math.max(a[ua], b[ua], c[ua]), v0: Math.min(a[va], b[va], c[va]), v1: Math.max(a[va], b[va], c[va]), t: tri.map(p => [p[ua], p[va]]), col, mi, off, name: m.name || `mesh ${mi}` });
    }
  });
  const inTri = (p: number[], t: number[][]) => { const s = (a: number[], b: number[], c: number[]) => (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]); const d1 = s(p, t[0], t[1]), d2 = s(p, t[1], t[2]), d3 = s(p, t[2], t[0]), e = 1e-6; return (d1 > e && d2 > e && d3 > e) || (d1 < -e && d2 < -e && d3 < -e); };
  const cen = (t: number[][]) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
  const planes = new Map<string, Tri[]>();
  for (const q of tris) { const k = `${q.ax}:${q.sgn}:${Math.round(q.o * 100)}`; if (!planes.has(k)) planes.set(k, []); planes.get(k)!.push(q); }
  const kinds = new Map<string, { n: number; eg: string[] }>();
  const idx = new Map<Tri, number>(); tris.forEach((q, i) => idx.set(q, i));
  for (const [k, list] of planes) {
    const [a, s, o] = k.split(':'), nb = planes.get(`${a}:${s}:${+o + 1}`) ?? [];
    const grid = new Map<string, Tri[]>();
    const put = (q: Tri) => { for (let u = Math.floor(q.u0); u <= Math.floor(q.u1 - 1e-6); u++) for (let w = Math.floor(q.v0); w <= Math.floor(q.v1 - 1e-6); w++) { const gk = `${u},${w}`; if (!grid.has(gk)) grid.set(gk, []); grid.get(gk)!.push(q); } };
    list.forEach(put); nb.forEach(put);
    const seen = new Set<string>();
    for (const cell of grid.values()) for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
      const p = cell[i], q = cell[j];
      if (Math.abs(p.o - q.o) > PLANE_TOL || p.off !== q.off || (p.mi === q.mi && p.col === q.col)) continue;
      if (Math.min(p.u1, q.u1) - Math.max(p.u0, q.u0) < 0.01 || Math.min(p.v1, q.v1) - Math.max(p.v0, q.v0) < 0.01) continue;
      if (!(inTri(cen(p.t), q.t) || inTri(cen(q.t), p.t) || p.t.some(x => inTri(x, q.t)) || q.t.some(x => inTri(x, p.t)))) continue;
      const key = `${idx.get(p)}/${idx.get(q)}`; if (seen.has(key)) continue; seen.add(key);
      const kind = `${p.name} #${p.col.toString(16)} and ${q.name} #${q.col.toString(16)} facing ${'xyz'[p.ax]}${p.sgn > 0 ? '+' : '-'}`;
      if (!kinds.has(kind)) kinds.set(kind, { n: 0, eg: [] });
      const K = kinds.get(kind)!; K.n++; if (K.eg.length < 3) K.eg.push(`plane ${p.o.toFixed(3)} near ${p.u0.toFixed(1)},${p.v0.toFixed(1)}`);
    }
  }
  return [...kinds].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `${x.n} triangles: ${k}, e.g. ${x.eg.join('; ')}`);
}
