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
/** `gap`: how far apart they are to stand, if not GAP. For a thing of very many fine layers, seen only from near by, a tenth of it is enough, and takes a small part of the time. */
export const settle = (pos: Nums, col: Nums, pieces: ArrayLike<number>, gap = GAP): number => finish(settling(pos, col, pieces, gap));

/** Work that can be put down and taken up again: each step is a fraction of a millisecond or so. `finish` does all of it at once. */
export type Steps<T = void> = Generator<undefined, T>;
export function finish<T>(work: Steps<T>): T { for (;;) { const r = work.next(); if (r.done) return r.value; } }

/** settle, in steps. */
function* settling(pos: Nums, col: Nums, pieces: ArrayLike<number>, gap = GAP): Steps<number> {
  const fine = gap / GAP, bin = BIN * fine, near = NEAR * fine, out = OUT * fine;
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
  const cell = Math.max(0.12, Math.min(fine < 1 ? 0.3 : 1, (hi - lo) / 12));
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
  yield;
  let look: Uint8Array | null = null; // (after the first pass, only the planes something was moved in)
  for (let pass = 0; pass < 8; pass++) {
    const bins = new Map<number, number[]>(), hot = new Set<number>();
    const keyOf = (t: number, d: number) => (((Math.round(N[t * 3] * 12) + 12) * 25 + Math.round(N[t * 3 + 1] * 12) + 12) * 25 + Math.round(N[t * 3 + 2] * 12) + 12) * 65536 + ((d + 32768) & 65535);
    if (look) for (let t = 0; t < n; t++) if (look[t]) { const d = Math.floor(D[t] / bin); for (let e = -1; e < 2; e++) hot.add(keyOf(t, d + e)); }
    for (let t = 0; t < n; t++) {
      if (!live[t]) continue;
      const e = D[t] / bin, d = Math.floor(e), k = keyOf(t, d);
      const put = (key: number) => { if (look && !hot.has(key)) return; const g = bins.get(key); if (g) g.push(t); else bins.set(key, [t]); };
      put(k); if (e - d > 0.6) put(keyOf(t, d + 1)); // (near the next: it is looked at there too)
    }
    const next = new Uint8Array(n); let any = false, done = 0; // (done: how much has been looked at since the last pause)
    yield;
    for (const g of bins.values()) {
      if (g.length < 2) continue;
      let mixed = false; for (let i = 1; i < g.length && !mixed; i++) mixed = C[g[i]] !== C[g[0]];
      if (!mixed) continue;
      const a = g[0] * 3, ax = Math.abs(N[a]) > Math.abs(N[a + 1]) ? (Math.abs(N[a]) > Math.abs(N[a + 2]) ? 0 : 2) : Math.abs(N[a + 1]) > Math.abs(N[a + 2]) ? 1 : 2, u = (ax + 1) % 3, w = (ax + 2) % 3;
      const cells = new Map<number, number[]>();
      const box = (t: number, o: number, m: 1 | -1) => { const i = t * 9 + o; return m > 0 ? Math.max(pos[i], pos[i + 3], pos[i + 6]) : Math.min(pos[i], pos[i + 3], pos[i + 6]); };
      const small = g.length <= 8;
      if (small) cells.set(0, g);
      else {
        // (one that covers a great deal of the plane, as the sea does, is not filed under every square of it, which took longer than all the rest: it is looked at beside everything in the plane)
        const wide: number[] = [];
        for (const t of g) {
          const u0 = Math.floor(box(t, u, -1) / cell), u1 = Math.floor(box(t, u, 1) / cell), w0 = Math.floor(box(t, w, -1) / cell), w1 = Math.floor(box(t, w, 1) / cell);
          if ((u1 - u0 + 1) * (w1 - w0 + 1) > 1024) { wide.push(t); continue; }
          for (let x = u0; x <= u1; x++) for (let y = w0; y <= w1; y++) { const k = x * 8192 + y, c = cells.get(k); if (c) c.push(t); else cells.set(k, [t]); }
        }
        done += g.length; if (done > 400) { done = 0; yield; }
        // (each of those once beside everything in the plane, and not again in every square)
        if (wide.length) { const is = new Set(wide); wide.forEach((t, i) => { const rest = g.filter(s => !is.has(s) || wide.indexOf(s) > i); for (let q = 0; q < rest.length; q++) cells.set(1e12 + i * 65536 + q, [t, rest[q]]); }); }
      }
      for (const c of cells.values()) for (let i = 0; i < c.length; i++) { done += (c.length - i) >> 3; if (done > 400) { done = 0; yield; } for (let j = i + 1; j < c.length; j++) {
        const s = c[i], t = c[j];
        if (C[s] === C[t] || piece[s] === piece[t] || Math.abs(D[s] - D[t]) >= bin * 0.4) continue;
        if (N[s * 3] * N[t * 3] + N[s * 3 + 1] * N[t * 3 + 1] + N[s * 3 + 2] * N[t * 3 + 2] < 0.9995) continue;
        if (box(s, u, 1) <= box(t, u, -1) || box(t, u, 1) <= box(s, u, -1) || box(s, w, 1) <= box(t, w, -1) || box(t, w, 1) <= box(s, w, -1)) continue;
        if (shared(s, t, u, w) < MIN_AREA) continue;
        // how far s stands in front of t there (they may lean a little against each other)
        const at = (q: number) => (D[q] - N[q * 3 + u] * cu - N[q * 3 + w] * cw) / N[q * 3 + ax], ahead = (at(s) - at(t)) * N[s * 3 + ax];
        if (Math.abs(ahead) >= near) continue;
        // the one to move: the one in front; if they are level, the later
        const f = Math.abs(ahead) < 2e-5 ? Math.max(s, t) : ahead > 0 ? s : t, by = out - Math.abs(ahead), nx = N[f * 3], ny = N[f * 3 + 1], nz = N[f * 3 + 2], d = D[f], p0 = pieces[piece[f]], p1 = p0 + pieces[piece[f] + 1];
        for (let v = p0; v < p1; v++) { const q = v * 3; if (Math.abs(pos[q] * nx + pos[q + 1] * ny + pos[q + 2] * nz - d) < 1e-4) { pos[q] += nx * by; pos[q + 1] += ny * by; pos[q + 2] += nz * by; } }
        for (let r = p0 / 3; r < p1 / 3; r++) if (live[r] && N[r * 3] * nx + N[r * 3 + 1] * ny + N[r * 3 + 2] * nz > 0.9999 && Math.abs(D[r] - d) < 1e-4) { D[r] += by; next[r] = 1; }
        moved++; any = true;
      } }
    }
    if (!any) break;
    look = next;
  }
  return moved;
}

/** The meshes under `root` that can be moved, by the layer each is drawn in. */
function movable(root: THREE.Object3D): Map<number, THREE.Mesh[]> {
  root.updateMatrixWorld(true);
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index && m.geometry.attributes.position.count === 4) m.geometry = m.geometry.toNonIndexed(); }); // (a plain rectangle, such as a sign's words)
  const uses = new Map<THREE.BufferGeometry, THREE.Mesh[]>(), layers = new Map<number, THREE.Mesh[]>();
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const u = uses.get(m.geometry); if (u) u.push(m); else uses.set(m.geometry, [m]); });
  root.traverse(o => {
    const m = o as THREE.Mesh, mat = m.material as THREE.MeshLambertMaterial;
    // (one shape used in several places cannot be moved for one of them, unless it is drawn twice in the same place; one with shared corners would be torn)
    const u = m.isMesh ? uses.get(m.geometry)! : [];
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.geometry.index || u[0] !== m || u.some(q => !q.matrixWorld.equals(m.matrixWorld)) || mat.colorWrite === false || !m.geometry.attributes.position?.count) return;
    if (m.userData.settled) return; // (one made apart, and settled by itself)
    const k = mat.polygonOffset ? mat.polygonOffsetFactor * 100 + mat.polygonOffsetUnits : 0, l = layers.get(k); if (l) l.push(m); else layers.set(k, [m]);
  });
  return layers;
}
/** Where a mesh comes in the order things are drawn, when meshes of several roots are put together: the `rank` it or the nearest thing above it was given (worldmesh.ts). */
const rankOf = (m: THREE.Object3D): number => { for (let o: THREE.Object3D | null = m; o; o = o.parent) if (typeof o.userData.rank === 'number') return o.userData.rank; return 0; };

const BOX = new THREE.Box3(), SAME = new THREE.Matrix4();

/** One layer's worth of settling, gathered and ready: `settling` does it, and `apply` then writes back what moved. */
interface SettleJob { pos: Float64Array; col: Float64Array; pieces: Int32Array; apply(moved: number): void }

/**
 * Gather what settling `root` needs, a layer at a time (and nothing, between them, where it can be put down). With `others`, its meshes are settled among theirs as well, but only its own are written back: for a
 * map drawn in patches (worldmesh.ts), each settled when it is first shown. The others are taken as they were made, not as they were settled,
 * and are settled along with it here, so that two patches come to the same answer about a pair of surfaces whichever is done first.
 * Only what of theirs lies within `reach` of this root's own is looked at.
 */
function* settleJobs(root: THREE.Object3D, others: THREE.Object3D[], reach = 4): Generator<SettleJob | undefined, void> {
  const inv = root.matrixWorld.clone().invert(), mine = movable(root), theirs = others.map(o => movable(o));
  const M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const [k, own] of mine) {
    // everything in this layer, in the order it is drawn: by rank where there are others, and as it comes where there are none
    const all: { m: THREE.Mesh; own: boolean; rank: number; from: number }[] = own.map(m => ({ m, own: true, rank: others.length ? rankOf(m) : 0, from: 0 }));
    theirs.forEach((t, q) => { for (const m of t.get(k) ?? []) all.push({ m, own: false, rank: rankOf(m), from: (others[q].userData.patch as number ?? q) - (root.userData.patch as number ?? -1) }); });
    if (others.length) all.sort((a, b) => a.rank - b.rank || a.from - b.from);
    // how far this root's own reaches, across the ground (by the box round each mesh, which is near enough)
    const boxOf = (m: THREE.Mesh) => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); return BOX.copy(g.boundingBox!).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    if (others.length) for (const m of own) { const bb = boxOf(m); x0 = Math.min(x0, bb.min.x); x1 = Math.max(x1, bb.max.x); z0 = Math.min(z0, bb.min.z); z1 = Math.max(z1, bb.max.z); }
    x0 -= reach; x1 += reach; z0 -= reach; z1 += reach;
    const pos: number[] = [], col: number[] = [], pieces: number[] = [], at: number[] = [];
    let id = 0;
    for (const e of all) {
      const m = e.m, g = m.geometry, P = g.attributes.position, C = g.attributes.color, mat = m.material as THREE.MeshLambertMaterial, pc = g.userData.pieces as number[] | undefined, c = mat.color;
      id++; at.push(pos.length / 3);
      // (a mesh of another root that lies wholly clear of this one has no say)
      if (!e.own) { const bb = boxOf(m); if (bb.max.x < x0 || bb.min.x > x1 || bb.max.z < z0 || bb.min.z > z1) continue; }
      // (another root's are read as they were before they were settled)
      const A = e.own ? P.array : (g.userData.raw as Float32Array | undefined) ?? P.array;
      M.multiplyMatrices(inv, m.matrixWorld);
      const still = M.equals(SAME), tint = !!C && mat.vertexColors, CA = tint ? C.array : null, cs = C ? C.itemSize : 3;
      const n = pc ? pc.length / 2 : Math.ceil(P.count / 6);
      for (let j = 0; j < n; j++) {
        if ((j & 511) === 511) yield;
        const first = pc ? pc[j * 2] : j * 6, count = pc ? pc[j * 2 + 1] : Math.min(6, P.count - first), start = pos.length;
        let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
        // (a piece of another root that lies clear of this one has none either)
        if (!e.own && still) {
          for (let q = first * 3, end = q + count * 3; q < end; q += 3) { const x = A[q], z = A[q + 2]; if (x < ax) ax = x; if (x > bx) bx = x; if (z < az) az = z; if (z > bz) bz = z; }
          if (bx < x0 || ax > x1 || bz < z0 || az > z1) continue;
        }
        for (let q = first; q < first + count; q++) {
          let x = A[q * 3], y = A[q * 3 + 1], z = A[q * 3 + 2];
          if (!still) { v.set(x, y, z).applyMatrix4(M); x = v.x; y = v.y; z = v.z; }
          pos.push(x, y, z);
          if (x < ax) ax = x; if (x > bx) bx = x; if (z < az) az = z; if (z > bz) bz = z;
        }
        if (!e.own && (bx < x0 || ax > x1 || bz < z0 || az > z1)) { pos.length = start; continue; }
        pieces.push(start / 3, count);
        // (a picture is of no one colour: it counts as different from everything)
        if (mat.map) for (let q = 0; q < count; q++) col.push(1, 0, (id % 500) / 1023);
        else if (CA) for (let q = first; q < first + count; q++) col.push(c.r * CA[q * cs], c.g * CA[q * cs + 1], c.b * CA[q * cs + 2]);
        else for (let q = 0; q < count; q++) col.push(c.r, c.g, c.b);
      }
    }
    const job: SettleJob = {
      pos: Float64Array.from(pos), col: Float64Array.from(col), pieces: Int32Array.from(pieces),
      apply: moved => {
        if (!moved) return;
        all.forEach((e, q) => {
          if (!e.own) return;
          const m = e.m, g = m.geometry, P = g.attributes.position, A = P.array as Float32Array; M.multiplyMatrices(inv, m.matrixWorld).invert();
          let i = at[q], changed = false;
          for (let j = 0; j < P.count; j++, i++) {
            v.set(job.pos[i * 3], job.pos[i * 3 + 1], job.pos[i * 3 + 2]).applyMatrix4(M);
            if (Math.abs(v.x - A[j * 3]) + Math.abs(v.y - A[j * 3 + 1]) + Math.abs(v.z - A[j * 3 + 2]) < 1e-6) continue;
            // (kept as it was made, for whoever is settled beside it later)
            if (!changed && others.length && !g.userData.raw) g.userData.raw = A.slice();
            changed = true; P.setXYZ(j, v.x, v.y, v.z);
          }
          if (changed) P.needsUpdate = true;
        });
      },
    };
    yield job;
  }
}

/** Settle every mesh under `root` against the others, in the order they are drawn (and among `others`: see settleJobs). Meant for once, when the thing has just been made. */
export const settleAll = (root: THREE.Object3D, others: THREE.Object3D[] = []): number => finish(settlingAll(root, others));
/** settleAll, in steps. Nothing it was given may be changed until it is finished. */
export function* settlingAll(root: THREE.Object3D, others: THREE.Object3D[] = []): Steps<number> {
  let moved = 0;
  for (const job of settleJobs(root, others)) { yield; if (job) { const n = yield* settling(job.pos, job.col, job.pieces); moved += n; job.apply(n); } }
  return moved;
}
