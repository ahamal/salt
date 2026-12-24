// What the map editor draws: the plan's shapes as the game will have them (from the same parts), seen straight down and seen at a slant, side by side on one canvas,
// with a sheet over each for outlines, handles, names and measures.
import * as THREE from 'three';
import { matColor } from '../render/worldmesh';
import { Mat, PLAIN, TOP_PLANE } from '../sim/world';
import { allParts, bendLine, floors, wideOf, type Plan, type PlanShape, type Part, type Floors } from '../map/plan';

const CAR = { len: 1.75, wid: 0.82 };
/** What stands for the things the game itself puts there: a parked car, and somebody's starting point with the way they face. */
function marks(shapes: PlanShape[]): { of: number; part: Part }[] {
  const out: { of: number; part: Part }[] = [];
  shapes.forEach((s, of) => {
    if (s.kind !== 'car' && s.kind !== 'start') return;
    const a = ((s.turn ?? 0) * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), at = (q: number[][]) => ({ px: q.map(([u, v]) => s.x + u * c - v * n), py: q.map(([u, v]) => s.y + u * n + v * c) });
    if (s.kind === 'car') { const box = (l0: number, l1: number, w: number) => at([[l0, -w], [l1, -w], [l1, w], [l0, w]]), tint = PLAIN.gold[0]; out.push({ of, part: { ...box(-CAR.len / 2, CAR.len / 2, CAR.wid / 2), z0: 0.1, z1: 0.5, mat: Mat.Plain, tint } }, { of, part: { ...box(-0.6, 0.35, 0.34), z0: 0.5, z1: 0.8, mat: Mat.Plain, tint: PLAIN.white[0] } }); }
    else out.push({ of, part: { ...at([[0.7, 0], [-0.45, 0.5], [-0.2, 0], [-0.45, -0.5]]), z0: 0.02, z1: 0.25, mat: Mat.Grass } });
  });
  return out;
}
interface Built { mesh: THREE.Mesh; lines: THREE.LineSegments; of: number[] }
const FACES = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), EDGES = new THREE.LineBasicMaterial({ color: 0x10151f, transparent: true, opacity: 0.45 });
function build(list: { of: number; part: Part }[]): Built {
  const pos: number[] = [], col: number[] = [], ln: number[] = [], of: number[] = [], c = new THREE.Color();
  for (const { of: id, part: p } of list) {
    const n = p.px.length, tri = (a: number[], b: number[], d: number[], k: THREE.Color) => { for (const q of [a, b, d]) { pos.push(q[0], q[2], q[1]); col.push(k.r, k.g, k.b); } of.push(id); };
    if (p.mat === Mat.Tree) { const x = (p.px[0] + p.px[2]) / 2, y = (p.py[0] + p.py[2]) / 2, z = p.z0; c.setHex(0x4d8a42); for (let k = 0; k < 7; k++) { const e = (q: number) => [x + Math.cos((q / 7) * 6.2832) * 0.9, y + Math.sin((q / 7) * 6.2832) * 0.9, z + 0.7]; tri(e(k), e(k + 1), [x, y, z + 2.6], c); tri(e(k), e(k + 1), [x, y, z], c); } continue; }
    const top = (i: number) => (p.top === TOP_PLANE ? Math.max(p.z0, p.z1 + p.a! * (p.px[i] - p.cx!) + p.b! * (p.py[i] - p.cy!)) : p.z1), side = new THREE.Color(matColor(p.mat, p.tint ?? 0, false));
    c.setHex(matColor(p.mat, p.tint ?? 0, true)); if (p.top !== TOP_PLANE) c.multiplyScalar(Math.min(1.3, 0.9 + p.z1 * 0.05));
    const T = p.px.map((x, i) => [x, p.py[i], top(i)]), B = p.px.map((x, i) => [x, p.py[i], p.z0]);
    for (let i = 1; i < n - 1; i++) tri(T[0], T[i], T[i + 1], c);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (T[i][2] - B[i][2] > 1e-3 || T[j][2] - B[j][2] > 1e-3) { tri(B[i], B[j], T[j], side); tri(B[i], T[j], T[i], side); } ln.push(T[i][0], T[i][2] + 0.01, T[i][1], T[j][0], T[j][2] + 0.01, T[j][1]); if (T[i][2] - B[i][2] > 0.4) ln.push(B[i][0], B[i][2], B[i][1], T[i][0], T[i][2], T[i][1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3));
  const mesh = new THREE.Mesh(g, FACES), lines = new THREE.LineSegments(e, EDGES); mesh.frustumCulled = lines.frustumCulled = false; return { mesh, lines, of };
}

export interface Pt { x: number; y: number }
/** One of the two pictures: straight down, or at a slant. Both look at the same place. */
export class View {
  cam: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  sheet = document.createElement('canvas'); g = this.sheet.getContext('2d')!;
  /** Where it is on the page, in pixels. */
  x = 0; y = 0; w = 0; h = 0;
  constructor(public flat: boolean) { this.cam = flat ? new THREE.OrthographicCamera() : new THREE.PerspectiveCamera(38, 1, 0.5, 900); this.sheet.className = 'sheet'; }
  private v = new THREE.Vector3(); private ray = new THREE.Raycaster();
  /** From the map to a pixel of this view, or null if it is behind the camera. */
  at(x: number, y: number, z = 0): Pt | null { this.v.set(x, z, y).project(this.cam); return this.v.z > 1 ? null : { x: ((this.v.x + 1) / 2) * this.w, y: ((1 - this.v.y) / 2) * this.h }; }
  aim(px: number, py: number) { this.ray.setFromCamera(new THREE.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.cam); return this.ray; }
  /** From a pixel to the ground. */
  ground(px: number, py: number, z = 0): Pt { const r = this.aim(px, py).ray, t = r.direction.y ? Math.min(600, Math.max(0, (z - r.origin.y) / r.direction.y)) : 0; return { x: r.origin.x + r.direction.x * t, y: r.origin.z + r.direction.z * t }; }
}

export class Stage {
  gl = new THREE.WebGLRenderer({ antialias: true });
  scene = new THREE.Scene();
  views = [new View(true), new View(false)];
  /** What both look at, how many pixels to a block in the plan, and how the other is held. */
  look = { x: 0, y: 0, ppb: 8, dist: 70, pitch: 0.95, yaw: 0 };
  F!: Floors;
  private still: Built | null = null; private live: Built | null = null; private pane: THREE.Mesh; private tex: THREE.CanvasTexture; private paper = document.createElement('canvas');
  constructor(public host: HTMLElement) {
    this.gl.setPixelRatio(Math.min(2, devicePixelRatio)); this.gl.setScissorTest(true); this.scene.background = new THREE.Color(0x0e1626); host.append(this.gl.domElement, ...this.views.map(v => v.sheet));
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 2.1)); const sun = new THREE.DirectionalLight(0xfff2dc, 1.7); sun.position.set(-60, 120, 50); this.scene.add(sun);
    this.tex = new THREE.CanvasTexture(this.paper); this.tex.magFilter = THREE.NearestFilter; this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex })); this.scene.add(this.pane);
  }
  private swap(old: Built | null, list: { of: number; part: Part }[]): Built { if (old) { this.scene.remove(old.mesh, old.lines); old.mesh.geometry.dispose(); old.lines.geometry.dispose(); } const b = build(list); this.scene.add(b.mesh, b.lines); return b; }
  /** Draw everything afresh but the shapes being moved about, which are drawn by `move`. */
  draw(plan: Plan, held: Set<string>) { this.still = this.swap(this.still, [...allParts(plan.shapes), ...marks(plan.shapes)].filter(p => !held.has(plan.shapes[p.of].id))); this.live = this.swap(this.live, []); this.floor(plan); }
  move(plan: Plan, held: PlanShape[]) { this.live = this.swap(this.live, [...allParts(held), ...marks(held)]); if (held.some(s => ['road', 'lane', 'square', 'grass', 'water'].includes(s.kind))) this.floor(plan); }
  private small = document.createElement('canvas');
  private shade = new Map<number, number[]>();
  private floor(plan: Plan) {
    const F = (this.F = floors(plan)), { W, H } = F, K = 4; if (this.paper.width !== W * K || this.paper.height !== H * K) { this.paper.width = W * K; this.paper.height = H * K; this.small.width = W; this.small.height = H; this.tex.dispose(); }
    const g = this.small.getContext('2d')!, big = this.paper.getContext('2d')!, im = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const m = F.mat[i]; let c = this.shade.get(m); if (!c) { const h = m === Mat.Dirt ? 0x4a4a44 : matColor(m, 0, true); this.shade.set(m, (c = [h >> 16, (h >> 8) & 255, h & 255])); } im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); big.imageSmoothingEnabled = false; big.drawImage(this.small, 0, 0, W * K, H * K);
    // a road that bends is drawn as the smooth band it is in the game
    const bent = plan.shapes.filter(s => s.kind === 'road' && s.pts).map(s => { const p = new Path2D(); bendLine(s).forEach((q, i) => (i ? p.lineTo(q.x * K, q.y * K) : p.moveTo(q.x * K, q.y * K))); return { p, wide: wideOf(s) }; }), hex = (m: number) => '#' + matColor(m, 0, true).toString(16).padStart(6, '0'); big.lineCap = 'butt';
    for (const [more, m] of [[2.4, Mat.Pavement], [0.3, Mat.Road]]) { big.strokeStyle = hex(m); for (const { p, wide } of bent) { big.lineWidth = (wide + more) * K; big.stroke(p); } }
    big.fillStyle = hex(Mat.Road); for (const s of plan.shapes) if (s.kind === 'road' && !s.pts) big.fillRect(s.x * K, s.y * K, s.w * K, s.h * K);
    this.tex.needsUpdate = true; this.pane.scale.set(W, 1, H); this.pane.position.set(W / 2, 0, H / 2);
  }
  /** The number of the shape drawn at a pixel: something standing, or else the ground there. */
  hit(v: View, px: number, py: number): number {
    const r = v.aim(px, py), h = this.still && r.intersectObject(this.still.mesh, false)[0]; if (h) return this.still!.of[h.faceIndex!];
    const p = v.ground(px, py), x = Math.floor(p.x), y = Math.floor(p.y); return x >= 0 && y >= 0 && x < this.F.W && y < this.F.H ? this.F.of[y * this.F.W + x] : -1;
  }
  /** `split`: 0 the plan alone, 1 both, 2 the slanted one alone. */
  layout(split: number) {
    const W = this.host.clientWidth, H = this.host.clientHeight, d = Math.min(2, devicePixelRatio), half = split === 0 ? W : split === 2 ? 0 : Math.round(W * 0.55); this.gl.setSize(W, H);
    this.views.forEach((v, i) => { v.x = i ? half : 0; v.y = 0; v.w = i ? W - half : half; v.h = H; Object.assign(v.sheet.style, { left: v.x + 'px', width: v.w + 'px', height: H + 'px', display: v.w ? '' : 'none' }); v.sheet.width = v.w * d; v.sheet.height = H * d; });
  }
  cameras() {
    const L = this.look, [a, b] = this.views, o = a.cam as THREE.OrthographicCamera, p = b.cam as THREE.PerspectiveCamera;
    o.left = -a.w / 2 / L.ppb; o.right = -o.left; o.top = a.h / 2 / L.ppb; o.bottom = -o.top; o.near = 0.1; o.far = 200; o.position.set(L.x, 100, L.y); o.up.set(0, 0, -1); o.lookAt(L.x, 0, L.y); o.updateProjectionMatrix(); o.updateMatrixWorld();
    p.aspect = b.w / Math.max(1, b.h); const r = Math.cos(L.pitch) * L.dist; p.position.set(L.x + Math.sin(L.yaw) * r, Math.sin(L.pitch) * L.dist, L.y + Math.cos(L.yaw) * r); p.lookAt(L.x, 0, L.y); p.updateProjectionMatrix(); p.updateMatrixWorld();
  }
  render() { this.cameras(); for (const v of this.views) if (v.w) { this.gl.setViewport(v.x, 0, v.w, v.h); this.gl.setScissor(v.x, 0, v.w, v.h); this.gl.render(this.scene, v.cam); } }
}
