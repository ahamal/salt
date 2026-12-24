// Keeps the surfaces of one mesh off each other. Two faces in one plane flicker, because the graphics card cannot tell which
// is in front. Every shape in the game is gathered by a Build (shapes.ts), and a Build passes what it has gathered through
// here before it is drawn: where two faces of different colours overlap, face the same way and are nearer than GAP, the one
// in front (or, if they are level, the one drawn later) is moved out until it stands GAP clear. A box's face takes the ends of
// its sides with it, so nothing comes apart. So whoever draws a thing need only draw it in order: what goes on top, last.
//
// settleAll does the same for everything a finished thing is made of, one mesh against another: a whole map, a whole car. What it
// cannot move (a shape stamped many times over, a surface that shares its corners) is for tests/flicker.test.ts to find.
import * as THREE from 'three';

/** The least that one surface stands clear of another, in blocks. */
export const GAP = 0.004;
const BIN = 0.02, MIN_AREA = 2e-4, NEAR = GAP - 1e-5, OUT = GAP + 0.0012; // (a little over, so that a thing drawn at four fifths of its size, or crushed, still keeps the gap)

/** `pos` and `col` hold three numbers for each corner, `pieces` the first corner and the number of corners of each piece. `pos` is changed. Returns how many faces were moved. */
type Nums = number[] | Float64Array;
export function settle(pos: Nums, col: Nums, pieces: ArrayLike<number>): number {
  const n = pos.length / 9; let moved = 0;
  if (n < 2) return 0;
  const N = new Float32Array(n * 3), D = new Float64Array(n), piece = new Int32Array(n), C = new Int32Array(n), live = new Uint8Array(n);
  for (let p = 0; p < pieces.length; p += 2) piece.fill(p, pieces[p] / 3, (pieces[p] + pieces[p + 1]) / 3);
  for (let t = 0; t < n; t++) {
    const i = t * 9, ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
    if (l < 1e-7 || y < -0.7 * l) continue; // (no size, or facing down: the camera is always above)
    live[t] = 1; N[t * 3] = x / l; N[t * 3 + 1] = y / l; N[t * 3 + 2] = z / l; D[t] = (x * pos[i] + y * pos[i + 1] + z * pos[i + 2]) / l;
    C[t] = (Math.round(col[i] * 1023) << 20) | (Math.round(col[i + 1] * 1023) << 10) | Math.round(col[i + 2] * 1023);
  }
  // the grid is as fine as the thing is small
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < pos.length; i++) { const v = pos[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  const cell = Math.max(0.12, Math.min(1, (hi - lo) / 12));
  const px = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], qx = px.slice();
  /** How much of the plane the triangles s and t share, seen along the axis whose other two are u and w. */
  let cu = 0, cw = 0; // (the middle of what they share)
  const shared = (s: number, t: number, u: number, w: number): number => {
    let P = px, Q = qx, k = 3; const a = s * 9, b = t * 9;
    for (let i = 0; i < 3; i++) { P[i * 2] = pos[a + i * 3 + u]; P[i * 2 + 1] = pos[a + i * 3 + w]; }
    const x0 = pos[b + u], y0 = pos[b + w], x1 = pos[b + 3 + u], y1 = pos[b + 3 + w], x2 = pos[b + 6 + u], y2 = pos[b + 6 + w], sg = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0) < 0 ? -1 : 1;
    for (let e = 0; e < 3 && k; e++) {
      const ax = e === 0 ? x0 : e === 1 ? x1 : x2, ay = e === 0 ? y0 : e === 1 ? y1 : y2, bx = e === 0 ? x1 : e === 1 ? x2 : x0, by = e === 0 ? y1 : e === 1 ? y2 : y0; let m = 0;
      for (let i = 0; i < k; i++) {
        const j = (i + 1) % k, sx = P[i * 2], sy = P[i * 2 + 1], tx = P[j * 2], ty = P[j * 2 + 1], f = sg * ((bx - ax) * (sy - ay) - (by - ay) * (sx - ax)), g = sg * ((bx - ax) * (ty - ay) - (by - ay) * (tx - ax));
        if (f >= 0) { Q[m * 2] = sx; Q[m * 2 + 1] = sy; m++; }
        if ((f >= 0) !== (g >= 0)) { const r = f / (f - g); Q[m * 2] = sx + (tx - sx) * r; Q[m * 2 + 1] = sy + (ty - sy) * r; m++; }
      }
      const h = P; P = Q; Q = h; k = m;
    }
    let ar = 0; cu = cw = 0; for (let i = 0; i < k; i++) { const j = (i + 1) % k; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cu += P[i * 2] / k; cw += P[i * 2 + 1] / k; }
    return Math.abs(ar) / 2;
  };
  let look: Uint8Array | null = null; // (after the first pass, only the planes something was moved in)
  for (let pass = 0; pass < 8; pass++) {
    const bins = new Map<number, number[]>(), hot = new Set<number>();
    const keyOf = (t: number, d: number) => (((Math.round(N[t * 3] * 12) + 12) * 25 + Math.round(N[t * 3 + 1] * 12) + 12) * 25 + Math.round(N[t * 3 + 2] * 12) + 12) * 65536 + ((d + 32768) & 65535);
    if (look) for (let t = 0; t < n; t++) if (look[t]) { const d = Math.floor(D[t] / BIN); for (let e = -1; e < 2; e++) hot.add(keyOf(t, d + e)); }
    for (let t = 0; t < n; t++) {
      if (!live[t]) continue;
      const e = D[t] / BIN, d = Math.floor(e), k = keyOf(t, d);
      const put = (key: number) => { if (look && !hot.has(key)) return; const g = bins.get(key); if (g) g.push(t); else bins.set(key, [t]); };
      put(k); if (e - d > 0.6) put(keyOf(t, d + 1)); // (near the next: it is looked at there too)
    }
    const next = new Uint8Array(n); let any = false;
    for (const g of bins.values()) {
      if (g.length < 2) continue;
      let mixed = false; for (let i = 1; i < g.length && !mixed; i++) mixed = C[g[i]] !== C[g[0]];
      if (!mixed) continue;
      const a = g[0] * 3, ax = Math.abs(N[a]) > Math.abs(N[a + 1]) ? (Math.abs(N[a]) > Math.abs(N[a + 2]) ? 0 : 2) : Math.abs(N[a + 1]) > Math.abs(N[a + 2]) ? 1 : 2, u = (ax + 1) % 3, w = (ax + 2) % 3;
      const cells = new Map<number, number[]>();
      const box = (t: number, o: number, m: 1 | -1) => { const i = t * 9 + o; return m > 0 ? Math.max(pos[i], pos[i + 3], pos[i + 6]) : Math.min(pos[i], pos[i + 3], pos[i + 6]); };
      const small = g.length <= 8;
      if (small) cells.set(0, g);
      else for (const t of g) { const u1 = Math.floor(box(t, u, 1) / cell), w1 = Math.floor(box(t, w, 1) / cell); for (let x = Math.floor(box(t, u, -1) / cell); x <= u1; x++) for (let y = Math.floor(box(t, w, -1) / cell); y <= w1; y++) { const k = x * 8192 + y, c = cells.get(k); if (c) c.push(t); else cells.set(k, [t]); } }
      for (const c of cells.values()) for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
        const s = c[i], t = c[j];
        if (C[s] === C[t] || piece[s] === piece[t] || Math.abs(D[s] - D[t]) >= BIN * 0.4) continue;
        if (N[s * 3] * N[t * 3] + N[s * 3 + 1] * N[t * 3 + 1] + N[s * 3 + 2] * N[t * 3 + 2] < 0.9995) continue;
        if (box(s, u, 1) <= box(t, u, -1) || box(t, u, 1) <= box(s, u, -1) || box(s, w, 1) <= box(t, w, -1) || box(t, w, 1) <= box(s, w, -1)) continue;
        if (shared(s, t, u, w) < MIN_AREA) continue;
        // how far s stands in front of t there (they may lean a little against each other)
        const at = (q: number) => (D[q] - N[q * 3 + u] * cu - N[q * 3 + w] * cw) / N[q * 3 + ax], ahead = (at(s) - at(t)) * N[s * 3 + ax];
        if (Math.abs(ahead) >= NEAR) continue;
        // the one to move: the one in front; if they are level, the later
        const f = Math.abs(ahead) < 2e-5 ? Math.max(s, t) : ahead > 0 ? s : t, by = OUT - Math.abs(ahead), nx = N[f * 3], ny = N[f * 3 + 1], nz = N[f * 3 + 2], d = D[f], p0 = pieces[piece[f]], p1 = p0 + pieces[piece[f] + 1];
        for (let v = p0; v < p1; v++) { const q = v * 3; if (Math.abs(pos[q] * nx + pos[q + 1] * ny + pos[q + 2] * nz - d) < 1e-4) { pos[q] += nx * by; pos[q + 1] += ny * by; pos[q + 2] += nz * by; } }
        for (let r = p0 / 3; r < p1 / 3; r++) if (live[r] && N[r * 3] * nx + N[r * 3 + 1] * ny + N[r * 3 + 2] * nz > 0.9999 && Math.abs(D[r] - d) < 1e-4) { D[r] += by; next[r] = 1; }
        moved++; any = true;
      }
    }
    if (!any) break;
    look = next;
  }
  return moved;
}

/** Settle every mesh under `root` against the others, in the order they are drawn. Meant for once, when the thing has just been made. */
export function settleAll(root: THREE.Object3D): number {
  root.updateMatrixWorld(true);
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index && m.geometry.attributes.position.count === 4) m.geometry = m.geometry.toNonIndexed(); }); // (a plain rectangle, such as a sign's words)
  const inv = root.matrixWorld.clone().invert(), uses = new Map<THREE.BufferGeometry, THREE.Mesh[]>(), layers = new Map<number, THREE.Mesh[]>();
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const u = uses.get(m.geometry); if (u) u.push(m); else uses.set(m.geometry, [m]); });
  root.traverse(o => {
    const m = o as THREE.Mesh, mat = m.material as THREE.MeshLambertMaterial;
    // (one shape used in several places cannot be moved for one of them, unless it is drawn twice in the same place; one with shared corners would be torn)
    const u = m.isMesh ? uses.get(m.geometry)! : [];
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.geometry.index || u[0] !== m || u.some(q => !q.matrixWorld.equals(m.matrixWorld)) || mat.colorWrite === false || !m.geometry.attributes.position?.count) return;
    const k = mat.polygonOffset ? mat.polygonOffsetFactor * 100 + mat.polygonOffsetUnits : 0, l = layers.get(k); if (l) l.push(m); else layers.set(k, [m]);
  });
  let moved = 0;
  for (const list of layers.values()) {
    const total = list.reduce((n, m) => n + m.geometry.attributes.position.count, 0), pos = new Float64Array(total * 3), col = new Float64Array(total * 3), pieces: number[] = [], M = new THREE.Matrix4(), v = new THREE.Vector3(), at: number[] = [];
    let i = 0, id = 0;
    for (const m of list) {
      const P = m.geometry.attributes.position, C = m.geometry.attributes.color, mat = m.material as THREE.MeshLambertMaterial, pc = m.geometry.userData.pieces as number[] | undefined, c = mat.color; M.multiplyMatrices(inv, m.matrixWorld); at.push(i); id++;
      if (pc) for (let q = 0; q < pc.length; q += 2) pieces.push(i + pc[q], pc[q + 1]); else for (let q = 0; q < P.count; q += 6) pieces.push(i + q, Math.min(6, P.count - q));
      for (let q = 0; q < P.count; q++, i++) {
        v.fromBufferAttribute(P, q).applyMatrix4(M); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
        // (a picture is of no one colour: it counts as different from everything)
        if (mat.map) { col[i * 3] = 1; col[i * 3 + 1] = 0; col[i * 3 + 2] = (id % 500) / 1023; } else { col[i * 3] = c.r * (C && mat.vertexColors ? C.getX(q) : 1); col[i * 3 + 1] = c.g * (C && mat.vertexColors ? C.getY(q) : 1); col[i * 3 + 2] = c.b * (C && mat.vertexColors ? C.getZ(q) : 1); }
      }
    }
    const n = settle(pos, col, pieces); moved += n;
    list.forEach((m, q) => {
      if (!n) return;
      const P = m.geometry.attributes.position; M.multiplyMatrices(inv, m.matrixWorld).invert(); i = at[q];
      for (let k = 0; k < P.count; k++, i++) { v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M); P.setXYZ(k, v.x, v.y, v.z); }
      P.needsUpdate = true;
    });
  }
  return moved;
}
