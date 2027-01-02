// The pieces everything in the new art is made of (docs/archive/ART_DIRECTION.md section 4): a box, a
// tapered box, and a short prism of 6 or 8 sides. A Build gathers many coloured pieces into one
// mesh with a colour at each corner, so a whole car body or a whole prop is drawn in one go.
import * as THREE from 'three';
import { settle } from './settle';

const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const LUMP = new THREE.IcosahedronGeometry(0.5, 0), LUMP1 = new THREE.IcosahedronGeometry(0.5, 1), BALL = new THREE.IcosahedronGeometry(0.5, 2);
/** A box with its edges and corners cut off, `r` in: 44 triangles for a plain box's 12, and nothing about it looks like a brick. */
function softBox(sx: number, sy: number, sz: number, r: number): number[] {
  type C = [number, number, number]; const h: C = [sx / 2, sy / 2, sz / 2], S = [-1, 1], out: number[] = [];
  /** The corner at (a, b, c), on the face that looks along axis k. */
  const at = (k: number, s: C): C => [0, 1, 2].map(i => s[i] * (h[i] - (i === k ? 0 : r))) as C;
  const face = (p: C[]) => {
    const u = p[1].map((v, i) => v - p[0][i]), v = p[2].map((q, i) => q - p[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] < 0) p = p.slice().reverse(); for (let i = 1; i + 1 < p.length; i++) out.push(...p[0], ...p[i], ...p[i + 1]);
  };
  const mk = (k: number, a: number, b: number, c: number): C => { const s: number[] = [0, 0, 0]; s[k] = a; s[(k + 1) % 3] = b; s[(k + 2) % 3] = c; return s as C; };
  for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; for (const a of S) { face([at(k, mk(k, a, -1, -1)), at(k, mk(k, a, 1, -1)), at(k, mk(k, a, 1, 1)), at(k, mk(k, a, -1, 1))]); for (const b of S) face([at(k, mk(k, a, b, -1)), at(k, mk(k, a, b, 1)), at(m, mk(k, a, b, 1)), at(m, mk(k, a, b, -1))]); } }
  for (const a of S) for (const b of S) for (const c of S) face([at(0, [a, b, c]), at(1, [a, b, c]), at(2, [a, b, c])]);
  return out;
}
const prisms = new Map<number, THREE.BufferGeometry>();
function prismGeo(n: number): THREE.BufferGeometry {
  let g = prisms.get(n);
  if (!g) { g = new THREE.CylinderGeometry(0.5, 0.5, 1, n).toNonIndexed(); prisms.set(n, g); }
  return g;
}

export interface PieceOpt {
  /** The top's size against the base's, along x and z (1: straight sides). */
  tx?: number; tz?: number;
  /** How far the top is shifted along x and z. */
  dx?: number; dz?: number;
  /** How far the top is lowered at its front (+x) edge and at its back edge: a sloping bonnet, a wedge. */
  drop?: number; dropBack?: number;
  /** The width of the front (+x) end against the back: under 1 for a nose that narrows, as a boat's bow does. */
  nose?: number;
  /** Turn the piece, in radians, about x, then y, then z. */
  rx?: number; ry?: number; rz?: number;
  /** Multiplies the colour: under 1 for a darker tone of the same paint. */
  tone?: number;
}

/** One lit material for everything that carries its colours at its corners. */
export const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true });

export class Build {
  private pos: number[] = [];
  private col: number[] = [];
  private v = new THREE.Vector3();
  private c = new THREE.Color();
  private e = new THREE.Euler();
  private m = new THREE.Matrix4();
  tris = 0;
  /** Where each piece starts and how many corners it has, so that a check can look at the pieces one by one (src/lab/audit.ts). */
  private pieces: number[] = [];

  /** `soft`: edges cut off, round things rounder. For the masked dancer only (art/people.ts); everybody and everything else is plain boxes. */
  constructor(private soft = false) {}
  /** What has been gathered, as it is kept: for whoever draws it some other way than `mesh` (render/drawtile.ts). */
  get raw() { return { pos: this.pos, col: this.col, pieces: this.pieces }; }

  /** One soft box. Its taper and its slopes run evenly from its foot to its top. */
  private round(sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, o: PieceOpt | undefined, r: number) {
    const p = softBox(sx, sy, sz, r), tx = o?.tx ?? 1, tz = o?.tz ?? 1;
    this.m.makeRotationFromEuler(this.e.set(o?.rx ?? 0, o?.ry ?? 0, o?.rz ?? 0)); this.c.setHex(color).multiplyScalar(o?.tone ?? 1); this.pieces.push(this.pos.length / 3, p.length / 3);
    for (let i = 0; i < p.length; i += 3) {
      const up = p[i + 1] / sy + 0.5, on = p[i] / sx + 0.5; let vx = p[i], vy = p[i + 1], vz = p[i + 2];
      if (o?.nose !== undefined) vz *= 1 + (o.nose - 1) * on;
      vy -= up * ((o?.drop ?? 0) * on + (o?.dropBack ?? 0) * (1 - on)); vx = vx * (1 + (tx - 1) * up) + (o?.dx ?? 0) * up; vz = vz * (1 + (tz - 1) * up) + (o?.dz ?? 0) * up;
      this.v.set(vx, vy, vz).applyMatrix4(this.m); this.pos.push(this.v.x + x, this.v.y + y, this.v.z + z); this.col.push(this.c.r, this.c.g, this.c.b);
    }
    this.tris += p.length / 9; return this;
  }

  private add(geo: THREE.BufferGeometry, sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, o?: PieceOpt) {
    const p = geo.getAttribute('position');
    const tx = o?.tx ?? 1, tz = o?.tz ?? 1, dx = o?.dx ?? 0, dz = o?.dz ?? 0;
    this.m.makeRotationFromEuler(this.e.set(o?.rx ?? 0, o?.ry ?? 0, o?.rz ?? 0));
    this.c.setHex(color).multiplyScalar(o?.tone ?? 1);
    this.pieces.push(this.pos.length / 3, p.count);
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i) * sx, vz = p.getZ(i) * sz;
      let vy = p.getY(i) * sy;
      if (o?.nose !== undefined && vx > 0) vz *= o.nose;
      if (vy > 0) { if (o?.drop && vx > 0) vy -= o.drop; if (o?.dropBack && vx < 0) vy -= o.dropBack; vx = vx * tx + dx; vz = vz * tz + dz; }
      this.v.set(vx, vy, vz).applyMatrix4(this.m);
      this.pos.push(this.v.x + x, this.v.y + y, this.v.z + z);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
    this.tris += p.count / 3;
    return this;
  }
  /** A box, its middle at x, y, z; sx is its length (forward), sy its height, sz its width. */
  box(sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, o?: PieceOpt) { const m = Math.min(sx, sy, sz); return this.soft && m >= 0.034 ? this.round(sx, sy, sz, x, y, z, color, o, Math.min(0.036, m * 0.27)) : this.add(BOX, sx, sy, sz, x, y, z, color, o); }
  /** A prism of n sides standing on its end: d across, h high. Turn it with rx or rz to lay it down. */
  prism(n: number, d: number, h: number, x: number, y: number, z: number, color: number, o?: PieceOpt) { return this.add(prismGeo(this.soft ? (n < 8 ? 10 : 14) : n), d, h, d, x, y, z, color, o); }

  /** A bar from one point to another in the upright plane that runs front to back (x forward, y up), at a given z: frames, forks, struts. Laid from point to point, it cannot miss what it joins. */
  tube(x0: number, y0: number, x1: number, y1: number, thick: number, color: number, z = 0) {
    return this.add(BOX, Math.hypot(x1 - x0, y1 - y0) + thick * 0.5, thick, thick, (x0 + x1) / 2, (y0 + y1) / 2, z, color, { rz: Math.atan2(y1 - y0, x1 - x0) });
  }

  /**
   * A flat four-cornered face, seen from the side on which its corners run anticlockwise: two triangles and no thickness.
   * For skins laid over a wall that is already there (the fronts of the game's blocks, src/render/blocks.ts), where a box would spend ten triangles nobody sees.
   */
  quad(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, color: number, tone = 1) {
    this.c.setHex(color).multiplyScalar(tone);
    this.pieces.push(this.pos.length / 3, 6);
    this.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
    for (let i = 0; i < 6; i++) this.col.push(this.c.r, this.c.g, this.c.b);
    this.tris += 2;
    return this;
  }

  /** A faceted lump, d across and h high: tree tops and shrubs. */
  lump(d: number, h: number, x: number, y: number, z: number, color: number, o?: PieceOpt) { return this.add(this.soft ? LUMP1 : LUMP, d, h, d, x, y, z, color, o); }
  /** A ball, as near round as flat faces make it. */
  ball(d: number, h: number, x: number, y: number, z: number, color: number, o?: PieceOpt) { return this.add(BALL, d, h, d, x, y, z, color, o); }

  /**
   * Cut a hole in everything gathered so far. The hole runs across (along z), from `z` outwards on both sides, and its outline seen from the
   * side is the space inside `sides`: each is a direction (x, y) and how far out along it the hole reaches. Whatever is within it is taken away;
   * a face that is partly within is trimmed. `ox`, `oy`, `oz`: where the middle of this Build will stand, if not at the vehicle's own.
   */
  cut(sides: [number, number, number][], z: number, ox = 0, oy = 0, oz = 0) {
    type C = [number, number, number];
    const pos: number[] = [], col: number[] = [], pieces: number[] = [];
    const split = (p: C[], f: (c: C) => number): [C[], C[]] => {
      const out: C[] = [], within: C[] = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
        if (fa >= 0) out.push(a); if (fa <= 0) within.push(a);
        if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const k = fa / (fa - fb), m: C = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; out.push(m); within.push(m); }
      });
      return [out, within];
    };
    const area = (p: C[]) => { let x = 0, y = 0, w = 0; for (let i = 1; i + 1 < p.length; i++) { const u = [0, 1, 2].map(k => p[i][k] - p[0][k]), v = [0, 1, 2].map(k => p[i + 1][k] - p[0][k]); x += u[1] * v[2] - u[2] * v[1]; y += u[2] * v[0] - u[0] * v[2]; w += u[0] * v[1] - u[1] * v[0]; } return Math.hypot(x, y, w) / 2; };
    for (let q = 0; q < this.pieces.length; q += 2) {
      const from = pos.length / 3;
      for (let i = this.pieces[q] * 3; i < (this.pieces[q] + this.pieces[q + 1]) * 3; i += 9) {
        let left: C[][] = [[0, 3, 6].map(k => [this.pos[i + k], this.pos[i + k + 1], this.pos[i + k + 2]] as C)];
        for (const e of [-1, 1]) left = left.flatMap(t => {
          const kept: C[][] = []; let p = t;
          for (const f of [(c: C) => z - e * (c[2] + oz), ...sides.map(([x, y, d]) => (c: C) => (c[0] + ox) * x + (c[1] + oy) * y - d)]) { const [out, within] = split(p, f); if (out.length > 2 && area(out) > 1e-8) kept.push(out); p = within; if (p.length < 3 || area(p) < 1e-8) return [t]; }
          return kept;
        });
        for (const p of left) for (let k = 1; k + 1 < p.length; k++) { pos.push(...p[0], ...p[k], ...p[k + 1]); for (let j = 0; j < 3; j++) col.push(this.col[i], this.col[i + 1], this.col[i + 2]); }
      }
      if (pos.length / 3 > from) pieces.push(from, pos.length / 3 - from);
    }
    this.pos = pos; this.col = col; this.pieces = pieces; this.tris = pos.length / 9;
    return this;
  }

  /** Take in everything another Build has gathered, `k` times its size, its nought at x, y, z. */
  absorb(o: Build, k: number, x: number, y: number, z: number) {
    const at = this.pos.length / 3; for (let i = 0; i < o.pos.length; i += 3) this.pos.push(o.pos[i] * k + x, o.pos[i + 1] * k + y, o.pos[i + 2] * k + z);
    for (const c of o.col) this.col.push(c); for (let i = 0; i < o.pieces.length; i += 2) this.pieces.push(o.pieces[i] + at, o.pieces[i + 1]); this.tris += o.tris; return this;
  }
  /** A single flat three-cornered face, seen from the side on which its corners run anticlockwise. */
  tri(a: number[], b: number[], c: number[], color: number, tone = 1) {
    this.c.setHex(color).multiplyScalar(tone); this.pieces.push(this.pos.length / 3, 3); this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b);
    this.tris++; return this;
  }

  /** `gap`: see settle. 0: it is left as it was drawn. */
  geometry(gap?: number): THREE.BufferGeometry {
    if (gap !== 0) settle(this.pos, this.col, this.pieces, gap); // (no two faces in one plane: they would flicker)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    g.userData.pieces = this.pieces.slice();
    return g;
  }
  mesh(mat: THREE.Material = SOLID, shadow = true, gap?: number): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry(gap), mat); if (gap !== undefined) m.userData.settled = true;
    m.castShadow = shadow; m.receiveShadow = false;
    m.userData.tris = this.tris;
    return m;
  }
}

export const DEG = Math.PI / 180;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Ease a value towards a target: tc is roughly the time it takes to get two thirds of the way. */
export const ease = (cur: number, want: number, dt: number, tc: number) => cur + (want - cur) * (1 - Math.exp(-dt / tc));
export function angDiff(a: number, b: number) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
