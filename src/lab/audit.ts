// A check of every item drawn for the lab: each one alone, seen dead from the side, from the
// front and from above with no perspective, with the ground and its middle line drawn in, and
// beside it whatever a set of plain tests found wrong: a part touching nothing, a thing off
// its middle, not standing on the ground, one side unlike the other, or not the size the
// simulation says it is. Looking from the play camera hides these; this does not.
import * as THREE from 'three';

export interface Item {
  group: string; name: string;
  make: () => THREE.Object3D;
  /** The size the simulation gives it: length, width, and height above the ground. */
  expect?: { L?: number; W?: number; top?: number };
  /** Meant to be the same on its left as on its right. */
  sym?: boolean;
  /** Parts that are known to be on one side only, said in words, so that the test's report can be read against them. */
  note?: string;
}

interface Piece { box: THREE.Box3; mesh: THREE.Mesh }

/** Every piece of an object, as a box in the object's own space. */
function pieces(root: THREE.Object3D): Piece[] {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), out: Piece[] = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (let p: THREE.Object3D | null = mesh; p; p = p.parent) if (!p.visible) return;
    const mat = mesh.material as THREE.Material;
    if (mat.blending === THREE.AdditiveBlending || mat.transparent && (mat as THREE.MeshBasicMaterial).opacity < 0.5) return; // light on the ground, rings, discs
    const pos = mesh.geometry.getAttribute('position'), list = (mesh.geometry.userData.pieces as number[] | undefined) ?? [0, pos.count];
    m.multiplyMatrices(inv, mesh.matrixWorld);
    for (let i = 0; i < list.length; i += 2) {
      const box = new THREE.Box3();
      for (let k = list[i]; k < list[i] + list[i + 1]; k++) box.expandByPoint(v.fromBufferAttribute(pos, k).applyMatrix4(m));
      out.push({ box, mesh });
    }
  });
  return out;
}

/** Is this mesh part of a person? (Everything a figure is made of hangs under the group that holds its head.) */
function isPerson(m: THREE.Object3D): boolean { for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p.userData.person) return true; return false; }

const f = (n: number) => (Math.abs(n) < 0.0005 ? '0' : n.toFixed(2));
const where = (b: THREE.Box3) => { const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return `a piece ${f(s.x)} long, ${f(s.y)} high, ${f(s.z)} wide at ${f(c.x)} forward, ${f(c.y)} up, ${f(c.z)} across`; };

/** What is wrong with an item, in words. An empty list means the tests found nothing. */
export function check(item: Item, root: THREE.Object3D): string[] {
  const ps = pieces(root), out: string[] = [], EPS = 0.012;
  if (!ps.length) return ['nothing to draw'];
  const all = new THREE.Box3(); for (const p of ps) all.union(p.box);
  // on the ground
  if (Math.abs(all.min.y) > 0.012) out.push(all.min.y > 0 ? `floats ${f(all.min.y)} above the ground` : `sinks ${f(-all.min.y)} into the ground`);
  // every piece touches another, and so on back to the largest group of them
  const parent = ps.map((_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const grown = ps.map(p => p.box.clone().expandByScalar(EPS));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (grown[i].intersectsBox(ps[j].box)) parent[find(i)] = find(j);
  const size = new Map<number, number>(); ps.forEach((_, i) => size.set(find(i), (size.get(find(i)) ?? 0) + 1));
  let main = 0, best = 0; for (const [k, n] of size) if (n > best) { best = n; main = k; }
  ps.forEach((p, i) => { if (find(i) !== main) out.push(`touches nothing: ${where(p.box)}`); });
  // nobody's head goes through a roof, a canopy or a cage
  for (const hd of ps.filter(p => p.mesh.userData.head)) {
    const inner = hd.box.clone().expandByScalar(-0.02);
    const hit = ps.find(q => !q.mesh.userData.head && q.mesh.parent !== hd.mesh.parent && !isPerson(q.mesh) && q.box.intersectsBox(inner));
    if (hit) { out.push(`somebody's head passes through ${where(hit.box)}`); break; }
  }
  // the same on both sides
  if (item.sym) {
    const c = all.getCenter(new THREE.Vector3());
    if (Math.abs(c.z) > 0.008) out.push(`off its middle by ${f(c.z)} across`);
    const lone = ps.filter(p => !ps.some(q => Math.abs(q.box.min.x - p.box.min.x) < EPS && Math.abs(q.box.max.x - p.box.max.x) < EPS && Math.abs(q.box.min.y - p.box.min.y) < EPS && Math.abs(q.box.max.y - p.box.max.y) < EPS
      && Math.abs(q.box.min.z + p.box.max.z) < EPS && Math.abs(q.box.max.z + p.box.min.z) < EPS));
    for (const p of lone.slice(0, 4)) out.push(`on one side only: ${where(p.box)}`);
    if (lone.length > 4) out.push(`and ${lone.length - 4} more on one side only`);
  }
  // the size the simulation says
  const e = item.expect, s = all.getSize(new THREE.Vector3());
  if (e?.L !== undefined && (s.x > e.L + 0.16 || s.x < e.L - 0.04)) out.push(`is ${f(s.x)} long; the simulation says ${f(e.L)}`);
  if (e?.W !== undefined && (s.z > e.W + 0.16 || s.z < e.W - 0.04)) out.push(`is ${f(s.z)} wide; the simulation says ${f(e.W)}`);
  if (e?.top !== undefined && (all.max.y > e.top + 0.16 || all.max.y < e.top - 0.05)) out.push(`stands ${f(all.max.y)} high; the simulation says ${f(e.top)}`);
  if (e?.L !== undefined && Math.abs(all.getCenter(new THREE.Vector3()).x) > 0.06) out.push(`off its middle by ${f(all.getCenter(new THREE.Vector3()).x)} front to back`);
  return out;
}

let small: THREE.WebGLRenderer | null = null;

/** Draw a page of items on to a sheet: three flat views of each, the ground and the middle line, the name, and what the tests found. */
export function sheet(items: Item[], page: number, perPage = 14, big = false): { canvas: HTMLCanvasElement; pages: number; report: { name: string; problems: string[] }[] } {
  // (big: one item to a row, drawn large, for going through them one at a time)
  const TW = big ? 340 : 170, TH = big ? 250 : 128;
  small ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  small.setPixelRatio(1); small.setSize(TW, TH, false);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9aa0a6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(-3, 8, 5); scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
  const cols = big ? 1 : 2, rows = Math.ceil(perPage / cols), canvas = document.createElement('canvas'), report: { name: string; problems: string[] }[] = [];
  canvas.width = cols * (TW * 3 + 12); canvas.height = rows * (TH + 44);
  const g = canvas.getContext('2d')!; g.fillStyle = '#0b1320'; g.fillRect(0, 0, canvas.width, canvas.height);
  const list = items.slice(page * perPage, (page + 1) * perPage);
  list.forEach((item, n) => {
    const root = item.make(); scene.add(root); root.updateMatrixWorld(true);
    const problems = check(item, root); report.push({ name: item.name, problems });
    // (framed on what is drawn solid: not on light thrown on the ground, which reaches far past the thing itself)
    const box = new THREE.Box3(); for (const p of pieces(root)) box.union(p.box);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    // one scale for all three views, so that the views agree; the ground is kept in the picture
    const half = Math.max(s.x, s.z, s.y + Math.max(0, box.min.y)) * 0.56 + 0.06, hw = half * (TW / TH) , x0 = (n % cols) * (TW * 3 + 12), y0 = Math.floor(n / cols) * (TH + 44);
    const views: [string, THREE.Vector3, THREE.Vector3, (wx: number, wy: number) => [number, number], [number, number]][] = [
      ['side', new THREE.Vector3(c.x, half * 0.8, 30), new THREE.Vector3(0, 1, 0), (wx, wy) => [wx - c.x, wy - half * 0.8], [0, 0]],
      ['front', new THREE.Vector3(30, half * 0.8, 0), new THREE.Vector3(0, 1, 0), (wz, wy) => [-wz, wy - half * 0.8], [0, 0]],
      ['top', new THREE.Vector3(c.x, 30, 0), new THREE.Vector3(0, 0, -1), (wx, wz) => [wx - c.x, -wz], [0, 0]],
    ];
    views.forEach(([name, pos, up, map], k) => {
      cam.left = -hw; cam.right = hw; cam.top = half; cam.bottom = -half; cam.up.copy(up); cam.position.copy(pos);
      cam.lookAt(name === 'front' ? 0 : c.x, name === 'top' ? 0 : half * 0.8, 0); cam.updateProjectionMatrix();
      small!.render(scene, cam);
      const tx = x0 + k * TW, ty = y0 + 18;
      g.drawImage(small!.domElement, tx, ty);
      const px = (u: number, w: number): [number, number] => [tx + TW / 2 + (u / hw) * (TW / 2), ty + TH / 2 - (w / half) * (TH / 2)];
      g.lineWidth = 1;
      if (name !== 'top') { const [, gy] = px(0, map(0, 0)[1]); g.strokeStyle = '#0b1320'; g.beginPath(); g.moveTo(tx, gy + 0.5); g.lineTo(tx + TW, gy + 0.5); g.stroke(); }   // the ground
      const mid = name === 'side' ? px(map(0, 0)[0], 0)[0] : name === 'front' ? px(0, 0)[0] : -1;
      g.strokeStyle = 'rgba(255,106,43,0.7)';
      if (name === 'top') { const [, my] = px(0, 0); g.beginPath(); g.moveTo(tx, my + 0.5); g.lineTo(tx + TW, my + 0.5); g.stroke(); const [mx] = px(map(0, 0)[0], 0); g.beginPath(); g.moveTo(mx + 0.5, ty); g.lineTo(mx + 0.5, ty + TH); g.stroke(); }
      else { g.beginPath(); g.moveTo(mid + 0.5, ty); g.lineTo(mid + 0.5, ty + TH); g.stroke(); }                                                                                         // its middle
      g.fillStyle = 'rgba(11,19,32,0.7)'; g.font = '9px ui-monospace, Menlo, monospace'; g.fillText(name, tx + 4, ty + TH - 4);
    });
    g.fillStyle = '#f3efe6'; g.font = 'bold 11px ui-monospace, Menlo, monospace'; g.fillText(`${item.group}: ${item.name}`, x0 + 2, y0 + 12);
    g.font = '10px ui-monospace, Menlo, monospace';
    // (parts that are on one side by design, and are noted as such, are not faults and are not printed as faults)
    const byDesign = problems.length > 0 && !!item.note && problems.every(q => q.startsWith('on one side') || q.startsWith('and '));
    if (!problems.length || byDesign) { g.fillStyle = '#7bd389'; g.fillText('tests found nothing' + (item.note ? '   (' + (byDesign ? 'one-sided by design: ' : '') + item.note + ')' : ''), x0 + 2, y0 + TH + 30); }
    else { g.fillStyle = '#ff8a7a'; g.fillText((problems.length > 1 ? problems.length + ' things: ' : '') + problems[0].slice(0, 84), x0 + 2, y0 + TH + 30); if (problems[1]) g.fillText(problems[1].slice(0, 90), x0 + 2, y0 + TH + 41); }
    scene.remove(root);
  });
  return { canvas, pages: Math.ceil(items.length / perPage), report };
}
