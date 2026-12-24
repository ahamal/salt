// Finds every place where two drawn surfaces share a plane and overlap. The graphics card cannot tell which of the two is in
// front, picks differently from one pixel and one frame to the next, and the picture flickers. This looks at what is really
// drawn, triangle by triangle, at any angle, whoever drew it: so nothing has to be remembered by whoever adds a new thing.
// tests/flicker.test.ts runs it over every map, vehicle, person, prop, pickup and building.
//
// Two surfaces are a fault when they face the same way, are nearer than GAP, overlap by more than a speck, differ in colour (two
// of one colour fight unseen), and can be seen there (not inside something solid, and not facing down).
import * as THREE from 'three';
import { GAP } from './art/settle';


export interface Clash { x: number; y: number; z: number; n: [number, number, number]; gap: number; area: number; a: string; b: string }

interface Tri { p: Float64Array; nx: number; ny: number; nz: number; d: number; col: number; layer: number; lit: boolean; writes: boolean; back: boolean; piece: number; from: string | (() => string) }
type P2 = [number, number];
/** Its colour, and what drew it: the line of code where that is known (tests/drawhelp.ts keeps it), or else the name of the mesh. */
const label = (t: Tri) => `${hex(t.col)} (${(typeof t.from === 'function' ? t.from() : t.from) || 'unnamed'})`;
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

function gather(root: THREE.Object3D): Tri[] {
  root.updateMatrixWorld(true);
  const out: Tri[] = [], v = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), c = new THREE.Color();
  let piece = 0;
  const walk = (o: THREE.Object3D) => {
    if (!o.visible && o.name !== 'lit') return; // (windows lit at night are hidden by day, and are looked at all the same)
    const m = o as THREE.InstancedMesh;
    if (m.isMesh && m.geometry?.attributes.position) {
      const g = m.geometry, P = g.attributes.position, C = g.attributes.color, ix = g.index, mats = Array.isArray(m.material) ? m.material : [m.material], mat = mats[0] as THREE.MeshLambertMaterial;
      // (a material drawn with an offset is a layer of its own: the card is told which is in front)
      const layer = mat.polygonOffset ? mat.polygonOffsetFactor * 100 + mat.polygonOffsetUnits : 0;
      if (mat.colorWrite !== false && mat.opacity > 0.02) for (let q = 0, nq = m.isInstancedMesh ? m.count : 1; q < nq; q++) {
        if (m.isInstancedMesh) { m.getMatrixAt(q, I); M.multiplyMatrices(m.matrixWorld, I); } else M.copy(m.matrixWorld);
        const flip = M.determinant() < 0, n = ix ? ix.count : P.count, base = mat.color ? mat.color : c.set(0xffffff), br = base.r, bg = base.g, bb = base.b;
        const starts = g.userData.pieces as number[] | undefined, from = g.userData.from as (() => string)[] | undefined; let sp = 0; piece++;
        for (let t = 0; t + 2 < n; t += 3) {
          if (starts) while (sp + 2 < starts.length && t >= starts[sp + 2]) { sp += 2; piece++; } else piece++;
          const k = [t, flip ? t + 2 : t + 1, flip ? t + 1 : t + 2].map(i => (ix ? ix.getX(i) : i)), p = new Float64Array(9);
          k.forEach((i, j) => { v.fromBufferAttribute(P, i).applyMatrix4(M); p[j * 3] = v.x; p[j * 3 + 1] = v.y; p[j * 3 + 2] = v.z; });
          const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], wx = p[6] - p[0], wy = p[7] - p[1], wz = p[8] - p[2];
          let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue;
          nx /= l; ny /= l; nz /= l;
          c.setRGB(C && mat.vertexColors ? C.getX(k[0]) * br : br, C && mat.vertexColors ? C.getY(k[0]) * bg : bg, C && mat.vertexColors ? C.getZ(k[0]) * bb : bb);
          const add = (s: number, q0: Float64Array) => out.push({ p: q0, nx: nx * s, ny: ny * s, nz: nz * s, d: (nx * p[0] + ny * p[1] + nz * p[2]) * s, col: c.getHex(), layer, lit: mat.type === 'MeshLambertMaterial', writes: mat.depthWrite, back: s < 0, piece, from: from?.[starts ? sp / 2 : Math.floor(t / 6)] ?? o.name ?? '' });
          add(1, p); if (mat.side === THREE.DoubleSide) add(-1, p);
        }
      }
    }
    for (const ch of o.children) walk(ch);
  };
  walk(root);
  return out;
}

/** What is left of polygon A inside polygon B (both convex). */
function clip(A: P2[], B: P2[]): P2[] {
  const area = (q: P2[]) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
  const C = area(B) < 0 ? B.slice().reverse() : B; let P = A;
  for (let i = 0; i < C.length && P.length; i++) {
    const a = C[i], b = C[(i + 1) % C.length], side = (p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out: P2[] = [];
    for (let j = 0; j < P.length; j++) { const p = P[j], q = P[(j + 1) % P.length], sp = side(p), sq = side(q); if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    P = out;
  }
  return P;
}

/** Every clash in what `root` draws. */
export function findFlicker(root: THREE.Object3D, gap = GAP): Clash[] {
  const T = gather(root), clashes: Clash[] = [];
  // ---- by the plane each lies in, coarsely, and then by where on that plane
  const Q = 24, planes = new Map<string, number[]>();
  const key = (a: number, b: number, c: number, d: number) => a + ',' + b + ',' + c + ',' + d, r = Math.round;
  const near = (v: number) => { const a = r(v * Q); return Math.abs(v * Q - a) > 0.4 ? [a, v * Q > a ? a + 1 : a - 1] : [a]; }; // (one near the line between two bins goes in both)
  T.forEach((t, i) => {
    if (t.ny < -0.7) return; // facing down: the camera is always above
    const e = t.d / 0.05, d0 = Math.floor(e), ds = e - d0 > 0.88 ? [d0, d0 + 1] : e - d0 < 0.12 ? [d0, d0 - 1] : [d0];
    for (const a of near(t.nx)) for (const b of near(t.ny)) for (const c of near(t.nz)) for (const d of ds) { const k = key(a, b, c, d); const g = planes.get(k); if (g) g.push(i); else planes.set(k, [i]); }
  });
  // ---- a grid of all of it, to look outwards from a clash and see whether it is buried
  const S = 1, space = new Map<string, number[]>();
  // (a sheet drawn on both sides is in the list twice; which way it was built to face says which side of it is solid)
  T.forEach((t, i) => { if (t.back) return; const p = t.p, lo = [0, 1, 2].map(a => Math.floor((Math.min(p[a], p[a + 3], p[a + 6]) - 1e-3) / S)), hi = [0, 1, 2].map(a => Math.floor((Math.max(p[a], p[a + 3], p[a + 6]) + 1e-3) / S)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = x + ',' + y + ',' + z, g = space.get(k); if (g) g.push(i); else space.set(k, [i]); } });
  const buried = (x: number, y: number, z: number, nx: number, ny: number, nz: number): boolean => {
    x += nx * (gap + 1e-3); y += ny * (gap + 1e-3); z += nz * (gap + 1e-3);
    const tried = new Set<number>(); let best = Infinity, back = false;
    for (let s = 0; s < 200; s += 0.4) {
      if (best < s - 0.5) break;
      for (const i of space.get(Math.floor(x + nx * s) + ',' + Math.floor(y + ny * s) + ',' + Math.floor(z + nz * s)) ?? []) {
        if (tried.has(i)) continue; tried.add(i);
        const t = T[i], dn = t.nx * nx + t.ny * ny + t.nz * nz; if (Math.abs(dn) < 1e-4) continue;
        const h = (t.d - (t.nx * x + t.ny * y + t.nz * z)) / dn; if (h < 0 || h > best + 1e-4 || h > best - 1e-4 && back) continue; // (of two back to back, the one met from inside says it is solid)
        const hx = x + nx * h, hy = y + ny * h, hz = z + nz * h, p = t.p; let inside = true;
        for (let e = 0; e < 3 && inside; e++) { const a = e * 3, b = ((e + 1) % 3) * 3, ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2], fx = hx - p[a], fy = hy - p[a + 1], fz = hz - p[a + 2]; const w = (ey * fz - ez * fy) * t.nx + (ez * fx - ex * fz) * t.ny + (ex * fy - ey * fx) * t.nz; if (w < -1e-6 && dn !== 0) inside = false; }
        if (inside && (dn > 0 || h < best - 1e-4)) { best = Math.min(best, h); back = dn > 0; }
      }
    }
    return best < Infinity && (back || best < 0.012);
  };
  const seen = new Set<number>(), N = T.length;
  for (const list of planes.values()) {
    if (list.length < 2) continue;
    const t0 = T[list[0]], ax = Math.abs(t0.nx) > Math.abs(t0.ny) && Math.abs(t0.nx) > Math.abs(t0.nz) ? 0 : Math.abs(t0.ny) > Math.abs(t0.nz) ? 1 : 2, u = (ax + 1) % 3, w = (ax + 2) % 3;
    const cells = new Map<string, number[]>();
    for (const i of list) { const p = T[i].p; for (let a = Math.floor(Math.min(p[u], p[u + 3], p[u + 6])); a <= Math.floor(Math.max(p[u], p[u + 3], p[u + 6])); a++) for (let b = Math.floor(Math.min(p[w], p[w + 3], p[w + 6])); b <= Math.floor(Math.max(p[w], p[w + 3], p[w + 6])); b++) { const k = a + ',' + b, g = cells.get(k); if (g) g.push(i); else cells.set(k, [i]); } }
    for (const cell of cells.values()) for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
      const A = T[cell[i]], B = T[cell[j]];
      if (!A.writes && !B.writes) continue; // (light laid over light: neither hides the other)
      if (A.piece === B.piece || A.layer !== B.layer || (A.col === B.col && A.lit === B.lit)) continue;
      if (A.nx * B.nx + A.ny * B.ny + A.nz * B.nz < 0.9995) continue;
      if (Math.abs(((A.col >> 16) & 255) - ((B.col >> 16) & 255)) + Math.abs(((A.col >> 8) & 255) - ((B.col >> 8) & 255)) + Math.abs((A.col & 255) - (B.col & 255)) < 6 && A.lit === B.lit) continue;
      const id = Math.min(cell[i], cell[j]) * N + Math.max(cell[i], cell[j]); if (seen.has(id)) continue; seen.add(id);
      const pa: P2[] = [0, 3, 6].map(o => [A.p[o + u], A.p[o + w]]), pb: P2[] = [0, 3, 6].map(o => [B.p[o + u], B.p[o + w]]), c = clip(pa, pb); if (c.length < 3) continue;
      let ar = 0, cu = 0, cw = 0; for (let q = 0; q < c.length; q++) { const a = c[q], b = c[(q + 1) % c.length]; ar += a[0] * b[1] - b[0] * a[1]; cu += a[0]; cw += a[1]; }
      ar = Math.abs(ar) / 2 / Math.max(0.2, Math.abs(ax === 0 ? A.nx : ax === 1 ? A.ny : A.nz)); if (ar < 4e-4) continue;
      cu /= c.length; cw /= c.length;
      // how far apart they are where they overlap
      const na = [A.nx, A.ny, A.nz], nb = [B.nx, B.ny, B.nz], ha = (A.d - na[u] * cu - na[w] * cw) / na[ax], hb = (B.d - nb[u] * cu - nb[w] * cw) / nb[ax], g = Math.abs(ha - hb) * Math.abs(na[ax]);
      if (g >= gap - 1e-5) continue;
      const pt = [0, 0, 0]; pt[u] = cu; pt[w] = cw; pt[ax] = Math.max(ha * Math.sign(na[ax]), hb * Math.sign(na[ax])) * Math.sign(na[ax]);
      if (buried(pt[0], pt[1], pt[2], A.nx, A.ny, A.nz)) continue;
      clashes.push({ x: pt[0], y: pt[1], z: pt[2], n: [A.nx, A.ny, A.nz], gap: g, area: ar, a: label(A), b: label(B) });
    }
  }
  return clashes;
}

/** The clashes as lines, one for each pair of places in the code that drew them, those that cover most first. */
export function describe(list: Clash[]): string[] {
  const kinds = new Map<string, { n: number; area: number; eg: Clash }>(), way = (c: Clash) => { const [x, y, z] = c.n; return y > 0.99 ? 'up' : Math.abs(x) > 0.99 ? (x > 0 ? 'east' : 'west') : Math.abs(z) > 0.99 ? (z > 0 ? 'south' : 'north') : 'a slope'; };
  const place = (s: string) => s.slice(s.indexOf('(') + 1, -1);
  for (const c of list) { const k = [place(c.a), place(c.b)].sort().join(' and '), g = kinds.get(k); if (g) { g.n++; g.area += c.area; } else kinds.set(k, { n: 1, area: c.area, eg: c }); }
  return [...kinds].sort((a, b) => b[1].area - a[1].area).map(([k, g]) => `${k}: ${g.n} places, ${g.area.toFixed(2)} square blocks; e.g. ${g.eg.a.slice(0, 7)} and ${g.eg.b.slice(0, 7)} ${g.eg.gap.toFixed(4)} apart, facing ${way(g.eg)}, at x ${g.eg.x.toFixed(2)}, y ${g.eg.z.toFixed(2)}, height ${g.eg.y.toFixed(2)}`);
}
