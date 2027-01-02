// Draws the houses of map/houses.ts: any angle, any width, party walls shared with the neighbours. The fronts are the old
// town's own (kathmandu.ts newari), laid on a frame turned to each wall; the roofs come from the same plan the simulation stands
// people on. A level roof is left plain, with a paler course round it so that its edge can be read at a run.
import type { World, Zone } from '../sim/world';
import { Fr } from './wall';
import type { Rec, Run } from './blocks';
import type { Build } from './art/shapes';
import { potted, lowPlant } from './art/pots';
import { newari, tiles, TILES, newariWall, Text } from './kathmandu';
import { bazaar, veranda, creeper, SLATES } from './bazaar';
import { roofFaces, housePts, House, Pt, P3 } from '../map/houses';

const TIMBER = 0x5f3b24, STONE = 0x9e958a, TIN = [0x5b87a3, 0x8f5b42, 0x6f8f7b, 0x9aa5a8], TERRACE = [0xb9785a, 0xb8a78e, 0xc9b594, 0xa86a50];
const rnd = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const mix = (p: number[], q: number[], t: number) => p.map((v, i) => v + (q[i] - v) * t);

/** Whether a zone is one of these, and so is drawn here. */
export const isHouse = (z: Zone) => z.type === 'deco' && !!z.params && z.params.kind === 'house';

export function drawHouse(w: World, z: Zone, b: Build, lit: Build, text: Text) {
  const P = z.params!, G = w.ground, pts = housePts(String(P.pts));
  /** A flat-sided polygon lying on a roof (or anywhere), its corners as [x, y, height over the street], `o` over it. */
  const lay = (poly: number[][], c: number, o: number, t = 1) => {
    let up = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; up += p[0] * q[1] - q[0] * p[1]; }
    const v = up > 0 ? poly.slice().reverse() : poly; // (seen from above, y runs south)
    for (let i = 1; i < v.length - 1; i++) b.quad(v[0][0], G + v[0][2] + o, v[0][1], v[i][0], G + v[i][2] + o, v[i][1], v[i + 1][0], G + v[i + 1][2] + o, v[i + 1][1], v[i + 1][0], G + v[i + 1][2] + o, v[i + 1][1], c, t);
  };
  /** How high whatever stands just outside a wall is there: a window is not drawn on what a neighbour covers. */
  const outside = (x: number, y: number) => { const t = w.surface(x, y, 99) - G; return w.hitSolid ? t : 0; };
  /** A wall from p to q (left to right as seen from outside), as a frame to draw on: its bays as near a block wide as fit. */
  const wall = (p: Pt, q: Pt) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, nx = -uy, ny = ux, n = Math.max(1, Math.round(L)), f = new Fr(b, lit, p[0], G, p[1], ux, uy, nx, ny); f.sa = L / n;
    const cover = Array.from({ length: n }, (_, i) => Math.max(...[0.15, 0.5, 0.85].map(t => outside(p[0] + ux * (i + t) * f.sa + nx * 0.25, p[1] + uy * (i + t) * f.sa + ny * 0.25))));
    return { f, n, L, cover };
  };
  /** A level roof: bricks in one colour, and a paler course round the edge. */
  const flatTop = (poly: P3[], c: number) => {
    lay(poly, c, 0.004);
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, m = [cx, cy, poly[0][2]], inset = (p: number[], by: number) => mix(p, m, Math.min(0.45, by / Math.hypot(p[0] - cx, p[1] - cy)));
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; lay([p, q, inset(q, 0.24), inset(p, 0.24)], c, 0.01, 1.25); });
  };

  // ---------------------------------------------------------------- a house
  const h: House = { a: pts[0], b: pts[1], c: pts[2], d: pts[3], hl: Number(P.hl), hr: Number(P.hr), roof: String(P.roof) as House['roof'], tint: Number(P.tint), seed: Number(P.seed), signs: String(P.signs ?? ''), ends: Number(P.ends) };
  const hill = !!P.bazaar, faces = roofFaces(h), low = Math.min(h.hl, h.hr), tint = h.tint % 4;
  /** The height of its own roof over a point on its outline. */
  const roofAt = (p: Pt): number => { let best = -1; for (const f of faces) for (const v of f.poly) if (Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.02) best = Math.max(best, v[2]); return best < 0 ? low : best; };
  if (h.roof !== 'stair') {
    const rec: Rec = { id: 0, name: '', art: 'newari', place: '', sign: '', storeys: low, front: 0, play: true, seed: h.seed, x0: 0, y0: 0, x1: 0, y1: 0, base: G, tint: hill ? h.tint : tint, roof: h.roof === 'gable' ? 'x' : h.roof === 'tin' ? 'none' : 'flat', signs: h.signs ? [h.signs] : [], quarter: 0 };
    const sides: [Pt, Pt][] = [[h.a, h.b], [h.b, h.c], [h.c, h.d], [h.d, h.a]];
    sides.forEach(([p, q], i) => {
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) return; // (a plot that comes nearly to a point behind has no back wall)
      const { f, n, cover } = wall(p, q), zp = roofAt(p), zq = roofAt(q);
      // the top of this wall, bay by bay: level under an eave, up to the ridge and down again at a gable, on a slope under tin
      let ridge: [number, number] | null = null;
      if (h.roof === 'gable' && i % 2) { const v = faces[0].poly.find(t => t[2] > h.hl + 0.1 && Math.abs((q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.06); if (v) ridge = [Math.hypot(v[0] - p[0], v[1] - p[1]) / f.sa, v[2]]; }
      const peak = Math.max(zp, zq, ridge ? ridge[1] : 0); if (Math.min(...cover) >= peak - 0.02) return; // (all of it is behind a neighbour)
      const front = i === 0;
      const r: Run = { rec, d: i % 2 ? 1 : 0, x: Math.round(p[0] * 8), y: Math.round(p[1] * 8), n, k0: 0, k1: low, inside: false, top: h.roof !== 'tin', front, sign: front, blank: cover.map(c => c > 0.3), cover, ridge: ridge ? [ridge[0], ridge[1]] : undefined };
      if (hill) { const flare = Number(P.flare), porch = Number(P.porch), style = Number(P.style); bazaar(f, r, flare, porch, style, !!P.creeper); if (front) { veranda(f, r, text, flare, porch, style, Number(P.railed)); if (P.creeper) creeper(f, n, h.seed, low, porch); } return; }
      newari(f, r, text);
      // the three-cornered piece of wall over the last level storey, under tin
      if (h.roof === 'tin' && Math.max(zp, zq) > low + 0.02) { f.g([0, low, 0], [n, low, 0], [n, Math.max(low, zq), 0], [0, Math.max(low, zp), 0], newariWall(rec), 0.96); f.line(0, zp - 0.05, n, zq - 0.05, 0.1, 0.05, TIMBER); }
      // flowers in pots, and powder on the ground, beside the door of a front that is on the street
      if (front && n >= 3 && h.seed % 3) for (const [k, a] of [0.35, n - 0.35].entries()) { if (cover[Math.floor(a)] > 0) continue; potted(b, f.wx(a, 0.14), f.Y(0), f.wz(a, 0.14), 0.2, lowPlant(h.seed + k), h.seed + k); }
    });
  }
  // ---- the roof
  for (const f of faces) {
    const v = f.poly;
    if (f.kind === 'flat') flatTop(v, h.roof === 'stair' ? STONE : TERRACE[(h.seed >> 2) % 4]);
    else if (f.kind === 'slope' && v.length === 4) {
      // (its low edge first, from the left as seen from below it, then its high one from the right)
      const k = v.findIndex((p, i) => p[2] < h.hl + 0.01 && v[(i + 1) % 4][2] < h.hl + 0.01), q = [0, 1, 2, 3].map(i => v[(k + i) % 4]).map(p => [p[0], G + p[2], p[1]]);
      tiles(b, q, hill ? SLATES[h.seed % 4] : TILES[tint]);
    } else if (f.kind === 'tin') {
      // sheets of tin, ribbed from the low wall to the high one, with a patch or two of another colour where one has blown away
      const up = h.hr > h.hl, [p0, p1, p2, p3] = up ? [h.d, h.a, h.b, h.c] : [h.b, h.c, h.d, h.a], Z = (p: Pt) => { const s = v.find(t => Math.hypot(t[0] - p[0], t[1] - p[1]) < 0.02)!; return [p[0], p[1], s[2]]; }, A = Z(p0), B = Z(p1), C = Z(p2), D = Z(p3), c = TIN[h.seed % 4], n = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.2);
      lay([A, B, C, D], c, 0.006);
      const strip = (t0: number, t1: number, s0: number, s1: number, col: number, o: number, t = 1) => { const e = (s: number, u: number) => mix(mix(A, B, s), mix(D, C, s), u); lay([e(s0, t0), e(s1, t0), e(s1, t1), e(s0, t1)], col, o, t); };
      const at = Math.floor(rnd(h.seed, 3) * (n - 3)) / n; strip(0.02, 0.52, at, at + 3 / n, TIN[(h.seed + 1) % 4], 0.012); strip(0.52, 0.98, (at + 0.4) % (1 - 3 / n), ((at + 0.4) % (1 - 3 / n)) + 3 / n, c, 0.012, 1.14);
      for (let i = 1; i < n; i++) strip(0, 1, i / n - 0.035 / 2, i / n + 0.035 / 2, c, 0.024, i % 2 ? 0.74 : 1.2);
      strip(0.5, 0.52, 0, 1, c, 0.03, 0.66);
    } else if (f.kind === 'steps') {
      // stone steps between the two houses, each tread level, with a worn edge
      const n = Math.round(h.hl * 7), A = [h.a[0], h.a[1]], B = [h.b[0], h.b[1]], back = v.filter(p => p[2] > h.hl - 0.02), D = back.reduce((p, q) => (Math.hypot(q[0] - A[0], q[1] - A[1]) < Math.hypot(p[0] - A[0], p[1] - A[1]) ? q : p)), C = back.reduce((p, q) => (Math.hypot(q[0] - B[0], q[1] - B[1]) < Math.hypot(p[0] - B[0], p[1] - B[1]) ? q : p));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, z = h.hl * (i + 1) / n, l0 = mix(A, D, t0), r0 = mix(B, C, t0), l1 = mix(A, D, t1), r1 = mix(B, C, t1), zz = (p: number[]) => [p[0], p[1], z];
        lay([zz(l0), zz(r0), zz(r1), zz(l1)], STONE, 0, i % 2 ? 1.04 : 0.94); lay([zz(l0), zz(r0), zz(mix(r0, r1, 0.2)), zz(mix(l0, l1, 0.2))], STONE, 0.006, 1.25);
        b.quad(l0[0], G + z, l0[1], l0[0], G + z - h.hl / n, l0[1], r0[0], G + z - h.hl / n, r0[1], r0[0], G + z, r0[1], STONE, 0.68);
      }
    }
  }
  if (h.roof === 'gable') {
    // the ridge: a line of cap tiles from gable to gable
    const e = faces[0].poly.filter(p => p[2] > h.hl + 0.1); if (e.length >= 2) { const [p, q] = e, L = Math.hypot(q[0] - p[0], q[1] - p[1]); b.box(Math.hypot(L, q[2] - p[2]), 0.09, 0.24, (p[0] + q[0]) / 2, G + (p[2] + q[2]) / 2 + 0.02, (p[1] + q[1]) / 2, hill ? 0x8a6250 : 0xa8674e, { ry: -Math.atan2(q[1] - p[1], q[0] - p[0]), rz: 0 }); }
  }
}
