// Draws a public dhunge dhara from the plan it was put up with (map/dhara.ts), after photographs of Manga Hiti, Patan: worn brick in terraces edged
// with grey stone, a floor of stone slabs, three dark carved spouts each under its own round-headed stone, a trough of dark water, a great round vat.
import * as THREE from 'three';
import type { World, Zone } from '../sim/world';
import { Fr } from './blocks';
import type { Build } from './art/shapes';
import { bar } from './bazaar';
import { bricks } from './kathmandu';
import { face, slope, BRICK } from './chowk';
import { DHARA, PLAN, SPOUTS, VAT, PARAPET, PARAPET_H, REST, restPosts, CHAITYA } from '../map/dhara';

const COPING = 0x8d8679, SLAB = 0x7e7a70, DARK = 0x55544e, WORN = 0x86847a, NICHE = 0x2c2b28, PAVER = 0xb8694c, WATER = 0x35653f, LIP = 0x8b8c4e, RED = 0xb8402f, FOAM = 0xcfe6e4, MOSS = 0x5b7a3a, TIMBER = 0x38241a, WOOD = 0x5c3b27, TILE = 0x8c6a54, RIDGE = 0x6e4a3a, VALANCE = 0xb5302c, WHITE = 0xf1ede2, GOLD = 0xe6ac3a;
const rnd = (a: number, b: number, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
/** How high the ground of the pit is at a point; the street, outside it. */
const height = (u: number, v: number) => { for (const p of PLAN) if (u > p.u0 && u < p.u1 && v > p.v0 && v < p.v1) return p.top; return 0; };

/** Draws it; what moves in it (the water) goes into `into`, and what comes back moves it. */
export function drawDhara(w: World, z: Zone, b: Build, lit: Build, into: THREE.Group): (time: number) => void {
  const { x: X, y: Y } = z.params as Record<string, number>, G = w.ground, n = DHARA.size;
  const frame = (u: number, v: number, ux: number, uz: number) => new Fr(b, lit, X + u, G, Y + v, ux, uz, -uz, ux);
  const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: number, tone = 1) => b.box(u1 - u0, y1 - y0, v1 - v0, X + (u0 + u1) / 2, G + (y0 + y1) / 2, Y + (v0 + v1) / 2, c, { tone });
  const flat = (u0: number, u1: number, v0: number, v1: number, y: number, c: number, tone = 1) => b.quad(X + u0, G + y, Y + v0, X + u0, G + y, Y + v1, X + u1, G + y, Y + v1, X + u1, G + y, Y + v0, c, tone);

  // ---- the pit: each level piece paved, and wherever it stands over a lower one, a wall of brick (of stone, round the water) under a stone edge
  const street = [[-1, n + 1, -1, 0], [-1, n + 1, n, n + 1], [-1, 0, 0, n], [n, n + 1, 0, n]].map(([u0, u1, v0, v1]) => ({ u0, u1, v0, v1, top: 0, kind: 'street' }));
  for (const p of [...PLAN, ...street]) {
    const { u0, u1, v0, v1, top, kind } = p, W = u1 - u0, D = v1 - v0;
    for (const [au, av, ux, uz, L, nu, nv] of [[u1, v0, -1, 0, W, 0, -1], [u0, v1, 1, 0, W, 0, 1], [u1, v1, 0, -1, D, 1, 0], [u0, v0, 0, 1, D, -1, 0]]) {
      const f = frame(au, av, ux, uz), low = (a: number) => { const u = au + ux * a + nu * 0.02, v = av + uz * a + nv * 0.02; return u < 0 || u > n || v < 0 || v > n ? 0 : height(u, v); }, N = Math.max(1, Math.round(L * 10));
      for (let i = 0; i < N;) {
        const h = low(((i + 0.5) * L) / N); let j = i + 1; while (j < N && Math.abs(low(((j + 0.5) * L) / N) - h) < 0.001) j++;
        const a0 = (i * L) / N, a1 = (j * L) / N; i = j; if (h > top - 0.05) continue;
        const wet = h === DHARA.trough || (kind === 'terrace' && av + uz * a0 < 3.7 && av + uz * a1 < 3.7 && au > 2.7 && au < 10.3);
        if (kind === 'step') f.q(a0, h, a1, top, 0, COPING, 0.72); else if (wet || kind === 'floor') { f.q(a0, h, a1, top, 0, WORN, 1.08); for (let q = 1; q * 0.17 < top - h; q++) f.q(a0, h + q * 0.17 - 0.008, a1, h + q * 0.17 + 0.008, 0.008, WORN, 0.8); if (wet) for (let q = 0; q < (a1 - a0) * 5; q++) { const a = a0 + rnd(q, au, av) * (a1 - a0 - 0.1), m = 0.05 + rnd(q, av, au) ** 2 * 0.3, wd = 0.03 + 0.06 * rnd(q, 5); f.g([a, top - 0.07, 0.014], [a + wd / 2, top - 0.07 - m, 0.014], [a + wd / 2, top - 0.07 - m, 0.014], [a + wd, top - 0.07, 0.014], MOSS, 0.85 + 0.4 * rnd(q, 3)); } }
        else bricks(f, a0, a1, h, top, BRICK, Math.round(au * 7 + av * 13));
        if (kind !== 'step') f.box((a0 + a1) / 2, top - 0.035, -0.05, a1 - a0, 0.07, 0.17, COPING, wet ? 0.92 : 0.98);
        if (kind === 'street' && top - h > 0.7) f.ledge(a0, a1, top - 0.42, top - 0.36, 0.035, BRICK);   // (a course that stands proud, half way down the outer wall)
      }
    }
    if (kind === 'street') continue;
    if (kind === 'terrace') { flat(u0, u1, v0, v1, top, PAVER, 0.74); const nu = Math.max(1, Math.round(W / 0.34)), nv = Math.max(1, Math.round(D / 0.34)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) flat(u0 + (W * i) / nu + 0.012, u0 + (W * (i + 1)) / nu - 0.012, v0 + (D * j) / nv + 0.012, v0 + (D * (j + 1)) / nv - 0.012, top + 0.007, PAVER, 0.92 + 0.16 * rnd(u0 * 9 + i, v0 * 9 + j)); }
    else if (kind === 'trough') { flat(u0, u1, v0, v1, DHARA.trough + 0.13, WATER); for (let i = 0; i < 9; i++) { const a = u0 + 0.2 + rnd(i, 1) * (W - 0.7), d = v0 + 0.15 + rnd(i, 2) * (D - 0.25); flat(a, a + 0.18 + 0.2 * rnd(i, 3), d, d + 0.018, DHARA.trough + 0.137, 0x6f9a62); } }
    else {
      const c = kind === 'floor' ? SLAB : COPING; flat(u0, u1, v0, v1, top, c, 0.7); const rows = Math.max(1, Math.round(D / (kind === 'floor' ? 0.5 : 0.9)));
      for (let j = 0; j < rows; j++) for (let a = u0, i = 0; a < u1 - 0.001; i++) { const l = 0.7 + 0.5 * rnd(i, j, u0 + v0), e = u1 - a - l < 0.35 ? u1 : a + l; flat(a + 0.012, e - 0.012, v0 + (D * j) / rows + 0.012, v0 + (D * (j + 1)) / rows - 0.012, top + 0.007, c, 0.9 + 0.18 * rnd(j, i, v0) - (kind === 'floor' && v0 + (D * j) / rows < 4.4 ? 0.14 : 0)); a = e; } // (darker where it is wet)
    }
  }
  // the low wall round it, under a course of tiles; and the stone with its story, over the spouts
  for (const [u0, u1, v0, v1] of PARAPET) { const along = u1 - u0 > v1 - v0, f = along ? frame(u0, v1, 1, 0) : frame(u1, v1, 0, -1), g = along ? frame(u1, v0, -1, 0) : frame(u0, v0, 0, 1), L = Math.max(u1 - u0, v1 - v0); bricks(f, 0, L, 0, PARAPET_H - 0.05, BRICK, 3); bricks(g, 0, L, 0, PARAPET_H - 0.05, BRICK, 4); box(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, PARAPET_H - 0.06, PARAPET_H, COPING); if (along) for (const u of [u0, u1]) box(u - 0.02, u + 0.02, v0 + 0.01, v1 - 0.01, 0, PARAPET_H - 0.06, BRICK); }
  { // (let into the top of the wall, under a brick arch)
    const f = frame(0, 0, 1, 0), a = 6.5, y = PARAPET_H - 0.02, r = 0.56; f.box(a, 0.02, -0.02, 1.2, y + 0.42, 0.14, RED); f.p(a, 0.03, 0.86, 0.3, COPING, 0.062); for (const q of [-0.06, 0.02, 0.1]) f.p(a, 0.03 + q, 0.66, 0.02, NICHE, 0.074);
    const at = (i: number, k: number, o: number): [number, number, number] => { const t = (Math.PI * i) / 10; return [a + Math.cos(t) * k, y + Math.sin(t) * k * 0.6, o]; }; for (let i = 0; i < 10; i++) { f.g(at(i, r, 0.05), at(i + 1, r, 0.05), [a, y, 0.05], [a, y, 0.05], RED, i % 2 ? 1.05 : 0.92); f.g(at(i, r, -0.09), at(i, r, 0.05), at(i, r, 0.05), at(i + 1, r, 0.05), RED); f.g(at(i, r, 0.05), at(i, r, -0.09), at(i + 1, r, -0.09), at(i + 1, r, 0.05), COPING); f.g([a, y, -0.09], [a, y, -0.09], at(i + 1, r, -0.09), at(i, r, -0.09), RED, 0.85); }
  }
  // the lip of the trough: a long mossy kerb, worn by feet
  for (let i = 0; i < 5; i++) flat(4.32 + i * 0.872, 4.32 + (i + 1) * 0.872 - 0.02, 3.12, 3.42, DHARA.floor + 0.016, LIP, 0.88 + 0.2 * rnd(i, 4));

  // ---- the spouts. Each: a stone with a round head and a niche in it, standing up over the terrace; out of the wall under it a long-snouted beast, the water running from its mouth
  const falls: [x: number, z: number, from: number, to: number, size: number][] = [];
  for (const [u, k] of SPOUTS) {
    const T = DHARA.terrace, x = X + u, y = G + T, zz = (v: number) => Y + 2 + v, mid = k > 1, disc = (d: number, h: number, up: number, v: number, c: number, t = 1) => b.prism(14, d * k, h, x, y + up * k, zz(v), c, { rx: Math.PI / 2, tone: t });
    b.box(0.46 * k, 0.75, 0.16, x, y - 0.1, zz(-0.09), DARK); disc(0.52, 0.16, 0.3, -0.09, DARK); disc(0.4, 0.02, 0.3, 0.004, WORN); disc(0.24, 0.02, 0.3, 0.018, NICHE); b.box(0.2 * k, 0.24 * k, 0.02, x, y + 0.16 * k, zz(0.02), NICHE); b.lump(0.08 * k, 0.16 * k, x, y + 0.2 * k, zz(0.04), WORN);
    for (const s of [-1, 1]) { b.box(0.075 * k, 0.4 * k, 0.05, x + s * 0.18 * k, y + 0.1 * k, zz(0.02), WORN).box(0.11 * k, 0.05 * k, 0.07, x + s * 0.18 * k, y + 0.3 * k, zz(0.025), WORN, { tone: 1.15 }).lump(0.13 * k, 0.11 * k, x + s * 0.17 * k, y + 0.44 * k, zz(-0.01), WORN); }
    b.lump(0.17 * k, 0.14 * k, x, y + 0.56 * k, zz(-0.02), WORN, { tone: 1.12 });
    // the beast: body, jaws, a curled snout, ears and eyes; on the middle one a second creature rears up from its back
    const at = (sx: number, sy: number, sz: number, up: number, v: number, c: number, o: object = {}, dx = 0) => b.box(sx * k, sy * k, sz * k, x + dx * k, y - 0.16 + up * k, zz(v * k), c, o), tip = 0.7 * k;
    at(0.24, 0.24, 0.3, 0, 0.19, DARK); at(0.27, 0.05, 0.3, 0.14, 0.2, WORN); at(0.2, 0.19, 0.24, -0.03, 0.42, DARK, { rx: 0.16, tone: 1.15 }); at(0.15, 0.08, 0.22, 0.0, 0.58, WORN, { rx: 0.28 }); at(0.13, 0.06, 0.18, -0.12, 0.56, DARK, { rx: 0.1 }); at(0.13, 0.13, 0.06, 0.03, 0.69, WORN, { rx: -0.3 });
    for (const s of [-1, 1]) { at(0.03, 0.06, 0.06, 0.05, 0.42, WHITE, { tone: 0.8 }, s * 0.1); at(0.05, 0.14, 0.1, 0.06, 0.3, WORN, { rx: 0.5 }, s * 0.145); at(0.02, 0.04, 0.16, -0.075, 0.56, WHITE, { tone: 0.75 }, s * 0.06); }
    if (mid) { at(0.13, 0.3, 0.13, 0.24, 0.3, WORN, { rx: 0.25 }); at(0.15, 0.13, 0.19, 0.42, 0.37, DARK, { tone: 1.2 }); at(0.07, 0.06, 0.1, 0.39, 0.5, WORN, { rx: 0.4 }); at(0.06, 0.07, 0.1, 0.51, 0.33, WORN); }
    const wt = DHARA.trough + 0.14, y1 = T - 0.16 - 0.05 * k; b.box(0.06 * k, y1 - wt, 0.045, x, G + (y1 + wt) / 2, zz(tip + 0.05), FOAM); b.box(0.035, y1 - wt, 0.03, x + 0.035, G + (y1 + wt) / 2 - 0.02, zz(tip + 0.075), 0x9fcfcf); b.prism(8, 0.3 * k, 0.012, x, G + wt + 0.008, zz(tip + 0.03), FOAM);
    falls.push([x, zz(tip + 0.05), G + y1, G + wt, k]);
  }
  b.prism(6, 0.13, 0.62, X + 7.2, G + DHARA.trough + 0.31, Y + 2.86, WORN).prism(6, 0.17, 0.08, X + 7.2, G + DHARA.trough + 0.64, Y + 2.86, WORN, { tone: 1.15 });   // the old stone post in the trough
  // the vat, cut from one stone
  { const { u, v, r, h } = VAT, y = G + DHARA.floor; b.prism(12, r * 1.6, h, X + u, y + h / 2, Y + v, WORN, { tx: 1.25, tz: 1.25 }).prism(12, r * 2.04, 0.07, X + u, y + h - 0.02, Y + v, COPING).prism(12, r * 1.66, 0.012, X + u, y + h + 0.018, Y + v, DARK).prism(12, r * 1.5, 0.012, X + u, y + h + 0.028, Y + v, WATER); }

  // ---- the two rest houses: a brick floor, dark carved posts, one wide hipped roof with a red valance under its edge
  for (const [ru, rv] of z.params?.bare ? [] : REST.at) { // (`bare`: only the pit; whoever puts it up has rest houses of its own)
    const { wide: W, deep: D, floor, under, eave: e, rise } = REST, m = D / 2, top = under + rise, C = { ox: ru, oz: rv + D }, f = frame(C.ox, C.oz, 1, 0), at = (a: number, d: number, sx: number, sz: number, y0: number, y1: number, c: number, t = 1) => box(ru + a - sx / 2, ru + a + sx / 2, rv + D - d - sz / 2, rv + D - d + sz / 2, y0, y1, c, t);
    for (const [g, L] of [[f, W], [frame(ru + W, rv + D, 0, -1), D], [frame(ru + W, rv, -1, 0), W], [frame(ru, rv, 0, 1), D]] as [Fr, number][]) { bricks(g, 0, L, 0, floor - 0.06, BRICK, 5); g.box(L / 2, floor - 0.03, -0.09, L + 0.06, 0.07, 0.24, COPING); g.box(L / 2, under - 0.13, -0.2, L - 0.1, 0.13, 0.13, TIMBER); g.box(L / 2, under - 0.03, -0.2, L + 0.1, 0.07, 0.2, WOOD); }
    flat(ru + 0.2, ru + W - 0.2, rv + 0.2, rv + D - 0.2, floor - 0.01, PAVER, 0.9);
    for (const [a, d] of restPosts()) { at(a, d, 0.24, 0.24, floor, floor + 0.12, COPING); at(a, d, 0.12, 0.12, floor + 0.12, under - 0.2, WOOD); at(a, d, 0.17, 0.17, floor + 0.38, floor + 0.5, TIMBER); at(a, d, 0.17, 0.17, floor + 0.8, floor + 0.86, TIMBER); at(a, d, 0.46, 0.15, under - 0.27, under - 0.19, WOOD); }
    for (const a of [W / 6 + 0.1, W - W / 6 - 0.1]) at(a, D - 0.2, W / 3 - 0.34, 0.07, floor + 0.28, floor + 0.36, WOOD);                          // a rail to lean on, towards the water
    for (const [q, g, L, b0, b1] of [[0, f, W, m, W - m], [1, frame(ru + W, rv + D, 0, -1), D, m, m], [2, frame(ru + W, rv, -1, 0), W, m, W - m], [3, frame(ru, rv, 0, 1), D, m, m]] as [number, Fr, number, number, number][]) {
      slope(g, -e, L + e, under, e, b0, b1, top, -m, -0.12, TILE); bar(g, [L + e, under + 0.07, e], [q % 2 ? m : L - m, top + 0.05, -m], 0.1, RIDGE);
      const k = Math.round((L + 2 * e) / 0.28), s = (L + 2 * e) / k; for (let i = 0; i < k; i++) { const a = -e + s * i; face(g, [[a, under - 0.08, e - 0.015], [a + s, under - 0.08, e - 0.015], [a + s * 0.72, under - 0.2, e - 0.015], [a + s * 0.28, under - 0.2, e - 0.015]], VALANCE, [0, 0, 1], i % 2 ? 0.86 : 1.05); }
    }
    box(ru + m - 0.05, ru + W - m + 0.05, rv + m - 0.08, rv + m + 0.08, top, top + 0.11, RIDGE);
  }

  // ---- the white chaitya behind it
  if (!z.params?.bare) { const { u, v, steps, dome } = CHAITYA, x = X + u, y = Y + v; steps.forEach(([r, h], i) => { const y0 = i ? steps[i - 1][1] : 0; b.box(r * 2, h - y0, r * 2, x, G + (h + y0) / 2, y, WHITE, { tone: 1 - i * 0.03 }).box(r * 2 + 0.05, 0.035, r * 2 + 0.05, x, G + h - 0.018, y, WHITE); });
    const h = G + steps[2][1]; b.prism(12, dome * 1.9, 0.14, x, h + 0.07, y, WHITE, { tone: 0.95 }).prism(12, dome * 1.7, 0.26, x, h + 0.27, y, WHITE, { tx: 0.9, tz: 0.9 }).prism(12, dome * 1.53, 0.2, x, h + 0.5, y, WHITE, { tx: 0.45, tz: 0.45 }).box(0.24, 0.17, 0.24, x, h + 0.67, y, WHITE).box(0.3, 0.04, 0.3, x, h + 0.77, y, GOLD); for (let i = 0; i < 5; i++) b.prism(8, 0.24 - i * 0.04, 0.06, x, h + 0.82 + i * 0.07, y, GOLD, { tone: i % 2 ? 0.85 : 1 }); b.prism(6, 0.07, 0.16, x, h + 1.22, y, GOLD, { tx: 0.1, tz: 0.1 }); }
  return pour(falls, into);
}
/** The running water: bright drops that fall down each stream, and rings that spread from where it lands and fade into the trough. Two meshes for the whole of it. */
function pour(falls: [number, number, number, number, number][], into: THREE.Group): (time: number) => void {
  const D = 3, R = 2, mat = () => new THREE.MeshBasicMaterial({ color: 0xffffff }), drops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(), falls.length * D), rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.46, 0.5, 16).rotateX(-Math.PI / 2), mat(), falls.length * R);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), pale = new THREE.Color(0x7fae9a), deep = new THREE.Color(WATER);
  const update = (time: number) => {
    falls.forEach(([x, z, from, to, k], n) => {
      for (let i = 0; i < D; i++) { const t = (time * 1.7 + i / D + n * 0.31) % 1, f = t * t, len = 0.07 + 0.1 * t; drops.setMatrixAt(n * D + i, m.compose(p.set(x + (i % 2 ? 0.012 : -0.012) * k, from - len / 2 - (from - to - len) * f, z + 0.054), q, s.set(0.026 * k, len, 0.012))); drops.setColorAt(n * D + i, c.setHex(0xe4f4f2)); }
      for (let i = 0; i < R; i++) { const t = (time * 0.4 + i / R + n * 0.23) % 1, r = (0.34 + 0.45 * t) * k; rings.setMatrixAt(n * R + i, m.compose(p.set(x, to + 0.022 + i * 0.005, z), q, s.set(r, 1, r * 0.8))); rings.setColorAt(n * R + i, c.copy(pale).lerp(deep, t)); }
    });
    drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true; drops.instanceColor!.needsUpdate = rings.instanceColor!.needsUpdate = true;
  };
  update(0); drops.computeBoundingSphere(); rings.computeBoundingSphere(); into.add(drops, rings); return update;
}
