// The map editor (edit.html): the owner moves the city's shapes about by hand here, plays it, and leaves notes; Claude works on the same file (docs/EDITOR.md).
import '@fontsource/barlow-condensed/700.css';
import { Stage, type View, type Pt } from './view';
import { Store, ask, type Edit } from './store';
import { panel, esc } from './panel';
import { corners, bendLine, isPoint, isFloor, called, inside, cells, wideOf, type Kind, type Plan, type PlanShape } from '../map/plan';
import { checkPlan, runSecs, type Fault, type Sums } from '../map/plancheck';

const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!, host = $('#stage'), hint = $('#hint'), toast = $('#toast');
export type Tool = Kind | 'pick' | 'ruler' | 'outline';
const TOOLS: ([Tool, string, string] | null)[] = [['pick', 'Select', 'V'], ['ruler', 'Measure', 'M'], null, ['building', 'Building', 'B'], ['outline', 'Free shape', 'F'], ['temple', 'Temple', 'T'], ['stairs', 'Stair', 'U'], ['tree', 'Tree', 'Y'], null, ['road', 'Road', 'R'], ['lane', 'Lane', 'L'], ['square', 'Square', 'Q'], ['grass', 'Grass', 'G'], ['water', 'Water', 'W'], null, ['place', 'Place name', 'N'], ['start', 'Starting point', 'S'], ['car', 'Parked car', 'C'], ['note', 'Note to Claude', 'K']];
const HINT: Partial<Record<Tool, string>> = {
  pick: 'Click a shape to select it. Then drag it, or its corners. Drag empty ground to move the view, scroll to zoom.', ruler: 'Drag from one place to another to see how long it takes to get there.',
  outline: 'Click each corner in turn. Double-click, or press Enter, to finish.', road: 'Drag to lay a road. It must start and end on another road. To bend it, select it and drag the yellow dot in its middle.', note: 'Click where the note belongs, then type it on the right.',
  tree: 'Click to put one down.', start: 'Click to put one down.', car: 'Click to put one down.',
};
export const store = new Store(), stage = new Stage(host), picked = new Set<string>();
let tool: Tool = 'pick', split = Number(localStorage.getItem('salt-editor-split') ?? 1), sizes = false, faults: Fault[] = [], sums: Sums | null = null, listens = false, fresh = new Set<string>(), inner: string | null = null;
const L = stage.look, all = () => store.plan.shapes, chosen = () => all().filter(s => picked.has(s.id));
const snapTo = (v: number, k: number) => Math.round(v / k) * k, stepOf = (list: PlanShape[]) => (list.some(isFloor) ? 1 : 0.5);

// ---------------------------------------------------------------- what is picked, and its box
interface Box { x: number; y: number; w: number; h: number; turn: number }
function boxOf(list: PlanShape[]): Box | null {
  if (!list.length) return null; if (list.length === 1 && !isPoint(list[0])) { const s = list[0]; return { x: s.x, y: s.y, w: s.w, h: s.h, turn: s.turn ?? 0 }; }
  const c = list.flatMap(s => (isPoint(s) ? [[s.x - 0.8, s.y - 0.8], [s.x + 0.8, s.y + 0.8]] : corners(s))), x = Math.min(...c.map(p => p[0])), y = Math.min(...c.map(p => p[1])); return { x, y, w: Math.max(...c.map(p => p[0])) - x, h: Math.max(...c.map(p => p[1])) - y, turn: 0 };
}
const spin = (b: Box, u: number, v: number): Pt => { const a = (b.turn * Math.PI) / 180, x = (u - 0.5) * b.w, y = (v - 0.5) * b.h; return { x: b.x + b.w / 2 + x * Math.cos(a) - y * Math.sin(a), y: b.y + b.h / 2 + x * Math.sin(a) + y * Math.cos(a) }; };
/** A shape as it is when the box round it (and others) becomes another. */
function fit(s: PlanShape, a: Box, b: Box): PlanShape {
  const kx = b.w / (a.w || 1), ky = b.h / (a.h || 1), X = (x: number) => b.x + (x - a.x) * kx, Y = (y: number) => b.y + (y - a.y) * ky, mx = X(s.x + s.w / 2), my = Y(s.y + s.h / 2);
  if (isPoint(s)) return { ...s, x: mx, y: my }; if (s.kind === 'temple' || (s.turn && s.turn % 90)) return { ...s, x: mx - s.w / 2, y: my - s.h / 2 };
  const k = isFloor(s) ? 1 : 0.5, x = snapTo(X(s.x), k), y = snapTo(Y(s.y), k), w = Math.max(k, snapTo(X(s.x + s.w), k) - x), h = Math.max(k, snapTo(Y(s.y + s.h), k) - y);
  return s.kind === 'road' && !s.pts ? (s.dir ? { ...s, x: snapTo(mx - s.w / 2, 1), y, h } : { ...s, y: snapTo(my - s.h / 2, 1), x, w }) : { ...s, x, y, w, h };
}
export function turn90() {
  const list = chosen(), b = boxOf(list); if (!b) return; const cx = snapTo(b.x + b.w / 2, 0.5), cy = snapTo(b.y + b.h / 2, 0.5);
  put(list.map(s => {
    const mx = s.x + s.w / 2, my = s.y + s.h / 2, nx = list.length > 1 ? cx - (my - cy) : mx, ny = list.length > 1 ? cy + (mx - cx) : my; if (isPoint(s)) return { ...s, x: nx, y: ny, ...(s.kind === 'note' || s.kind === 'tree' ? {} : { turn: ((s.turn ?? 0) + 90) % 360 }) };
    const k = isFloor(s) ? 1 : 0.5; return { ...s, x: snapTo(nx - s.h / 2, k), y: snapTo(ny - s.w / 2, k), w: s.h, h: s.w, ...(s.kind === 'road' && !s.pts ? { dir: s.dir ? 0 : 1 } : s.kind === 'stairs' ? { dir: ((s.dir ?? 0) + 1) % 4 } : {}), ...(s.pts ? { pts: s.pts.map(([u, v]) => [1 - v, u] as [number, number]) } : {}) };
  }), 'Turn');
}
/** Change shapes, but not the locked ones. */
export function put(list: PlanShape[], label: string) { const free = list.filter(s => !store.get(s.id)?.lock || !s.lock); if (free.length < list.length) say('Locked shapes were left as they are.'); store.put(new Map(free.map(s => [s.id, s])), label); }
export function remove() { const list = chosen().filter(s => !s.lock); if (list.length < picked.size) say('Locked shapes were left as they are.'); store.put(new Map(list.map(s => [s.id, null])), 'Delete'); }
export function copies(list: PlanShape[], dx: number, dy: number) {
  const names = new Map<string, string>(), out = list.map(s => { if (s.in && !names.has(s.in)) { let n = 2; const base = s.in.replace(/ \d+$/, ''); while (all().some(o => o.in === `${base} ${n}`)) n++; names.set(s.in, `${base} ${n}`); } const { lock, ...o } = s; return { ...o, id: store.newId(s.kind), x: s.x + dx, y: s.y + dy, ...(s.in ? { in: names.get(s.in)!, ...(s.name === s.in ? { name: names.get(s.in)! } : {}) } : {}) }; });
  store.put(new Map(out.map(s => [s.id, s])), 'Copy'); select(out.map(s => s.id));
}
const unused = (word: string) => { let n = 1; while (all().some(s => s.in === `${word} ${n}`)) n++; return `${word} ${n}`; };
export function group() { const name = unused('Group'); put(chosen().map(s => ({ ...s, in: name })), 'Group'); inner = null; panels(); }
export function ungroup() { put(chosen().map(({ in: _, ...s }) => s), 'Ungroup'); }
/** Cut each long building across into houses about four blocks wide, of slightly different heights and turn about in colour. */
export function houses() {
  const e: Edit = new Map(), ids: string[] = [], row = unused('Houses');
  for (const s of chosen()) { if (s.kind !== 'building' || s.pts || s.lock) continue; const long = s.w >= s.h, len = long ? s.w : s.h, n = Math.max(1, Math.round(len / 4.5)); if (n < 2) continue; e.set(s.id, null); let at = 0; for (let k = 0; k < n; k++) { const end = k === n - 1 ? len : snapTo(((k + 1) * len) / n + [0, 0.5, -0.5][k % 3], 0.5), a = ((s.turn ?? 0) * Math.PI) / 180, w = long ? end - at : s.w, h = long ? s.h : end - at, u = long ? (at + end) / 2 - len / 2 : 0, v = long ? 0 : (at + end) / 2 - len / 2, id = store.newId('b'); ids.push(id); e.set(id, { ...s, id, name: undefined, in: s.in ?? s.name ?? row, w, h, x: s.x + s.w / 2 + u * Math.cos(a) - v * Math.sin(a) - w / 2, y: s.y + s.h / 2 + u * Math.sin(a) + v * Math.cos(a) - h / 2, high: (s.high ?? 3) + [0, 1, 0, 0, 1][k % 5], colour: k % 2 ? 'grey' : 'house' }); at = end; } }
  if (e.size) { store.put(e, 'Cut into houses'); select(ids); } else say('That is too short to cut into houses, or not a plain box.');
}
export function select(ids: Iterable<string>, keep = false) { if (!keep) picked.clear(); for (const i of ids) picked.add(i); fresh = new Set(); panels(); tellNow(); }
/** What a click on a shape takes hold of: the whole thing it is part of, or, once inside that thing (a double click), the part alone. */
const wholeOf = (s: PlanShape) => (s.in && s.in !== inner ? all().filter(o => o.in === s.in).map(o => o.id) : [s.id]);
export function flyTo(x: number, y: number, ids: string[] = []) { L.x = x; L.y = y; L.ppb = Math.max(L.ppb, 14); L.dist = Math.min(L.dist, 45); if (ids.length) select(ids.filter(id => store.get(id))); }

// ---------------------------------------------------------------- the mouse
type Drag = { kind: 'pan' | 'orbit' | 'move' | 'size' | 'turn' | 'height' | 'new' | 'box' | 'ruler' | 'corner'; v: View; from: Pt; px: Pt; to: Pt; was: PlanShape[]; now: PlanShape[]; box?: Box; hx?: number; hy?: number; i?: number; far: boolean };
let drag: Drag | null = null, hover = -1, mouse: { v: View; p: Pt } | null = null, line: Pt[] = [], space = false;
const viewAt = (e: PointerEvent | WheelEvent | MouseEvent): { v: View; p: Pt } => { const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, v = stage.views[1].w && x >= stage.views[1].x ? stage.views[1] : stage.views[0]; return { v, p: { x: x - v.x, y: y - v.y } }; };
/** The points a road goes through: its bends, or its two ends. */
const way = (s: PlanShape): Pt[] => (s.pts ? corners(s).map(([x, y]) => ({ x, y })) : s.dir ? [{ x: s.x + 2, y: s.y }, { x: s.x + 2, y: s.y + s.h }] : [{ x: s.x, y: s.y + 2 }, { x: s.x + s.w, y: s.y + 2 }]);
interface Grip { p: Pt; kind: 'size' | 'turn' | 'height' | 'corner' | 'bend'; hx: number; hy: number; i?: number }
function grips(v: View): Grip[] {
  const list = drag?.now.length ? drag.now : chosen(), b = boxOf(list), out: Grip[] = []; if (!b || tool !== 'pick' || list.every(s => s.lock)) return out; const one = list.length === 1 ? list[0] : null, add = (q: Pt, z: number, g: Omit<Grip, 'p'>) => { const p = v.at(q.x, q.y, z); if (p) out.push({ p, ...g }); };
  if (one?.kind === 'road') {
    // a road: its bends, and between them (or halfway along a straight one) a smaller dot that makes a new bend when it is dragged
    const P = way(one), n = P.length; if (one.pts) P.forEach((q, i) => add(q, 0, { kind: 'corner', hx: 0, hy: 0, i }));
    for (let i = 0; i < (one.loop ? n : n - 1); i++) { const a = P[i], b2 = P[(i + 1) % n]; if (Math.hypot(b2.x - a.x, b2.y - a.y) > 6) add({ x: (a.x + b2.x) / 2, y: (a.y + b2.y) / 2 }, 0, { kind: 'bend', hx: 0, hy: 0, i: i + 1 }); }
    if (one.pts) return out;
  } else if (one?.pts && one.id === inner) { one.pts.forEach((c, i) => add(spin(b, c[0], c[1]), 0, { kind: 'corner', hx: 0, hy: 0, i })); return out; }
  if (!one || !isPoint(one)) for (const [hx, hy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) { if (one?.kind === 'road' && (one.dir ? hx || !hy : hy || !hx)) continue; if (one?.kind === 'temple' && !(hx && hy)) continue; add(spin(b, (hx + 1) / 2, (hy + 1) / 2), 0, { kind: 'size', hx, hy }); }
  if (one && !['road', 'stairs', 'place', 'tree', 'note'].includes(one.kind)) { const c = spin(b, 0.5, 0), a = (b.turn * Math.PI) / 180, k = v.flat ? 22 / L.ppb : 2; add({ x: c.x + Math.sin(a) * k, y: c.y - Math.cos(a) * k }, 0, { kind: 'turn', hx: 0, hy: 0 }); }
  if (!v.flat && list.every(s => s.kind === 'building')) add(spin(b, 0.5, 0.5), Math.max(...list.map(s => s.high ?? 3)) + 0.4, { kind: 'height', hx: 0, hy: 0 });
  return out;
}
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
/** Which shape is under the mouse: a note's pin, a place's frame, then whatever is drawn there. */
function under(v: View, p: Pt): PlanShape | null {
  for (const s of all()) if (s.kind === 'note') { const q = v.at(s.x, s.y); if (q && near(p, { x: q.x, y: q.y - 14 }, 15)) return s; }
  for (const s of all()) if (s.kind === 'place') { const g = v.ground(p.x, p.y), e = Math.min(Math.abs(g.x - s.x), Math.abs(g.x - s.x - s.w), Math.abs(g.y - s.y), Math.abs(g.y - s.y - s.h)), near1 = g.x > s.x - 1 && g.y > s.y - 1 && g.x < s.x + s.w + 1 && g.y < s.y + s.h + 1, t = tags.find(q => q.v === v && q.s === s); if ((v.flat && near1 && e * L.ppb < 5) || (t && p.x > t.x && p.x < t.x + t.w && p.y > t.y && p.y < t.y + 18)) return s; }
  return all()[stage.hit(v, p.x, p.y)] ?? null;
}
host.addEventListener('contextmenu', e => e.preventDefault());
host.addEventListener('pointerdown', e => {
  if ((e.target as HTMLElement).closest('#toast')) return; (document.activeElement as HTMLElement | null)?.blur(); host.setPointerCapture(e.pointerId);
  const { v, p } = viewAt(e), g = v.ground(p.x, p.y), start = (kind: Drag['kind'], more: Partial<Drag> = {}) => { drag = { kind, v, from: g, px: p, to: g, was: [], now: [], far: false, ...more }; };
  if (e.button === 2 || (e.button === 0 && e.ctrlKey)) return start(v.flat ? 'pan' : 'orbit'); if (e.button === 1 || space) return start('pan');
  if (tool === 'ruler') return start('ruler');
  if (tool === 'outline') { const q = { x: snapTo(g.x, 0.5), y: snapTo(g.y, 0.5) }; if (line.length && near(q, line[line.length - 1], 0.1)) return; line.push(q); return; }
  if (tool !== 'pick') return start('new');
  const grip = grips(v).find(q => near(q.p, p, 11));
  if (grip?.kind === 'corner' && e.altKey) { const s = chosen()[0], P = corners(s).filter((_, i) => i !== grip.i); if (P.length >= (s.kind === 'road' && !s.loop ? 2 : 3)) { put([{ ...s, ...boxed(P) }], 'Take out a corner'); } return; }
  if (grip?.kind === 'bend') { const s = chosen()[0], P = way(s).map(q => [q.x, q.y]); P.splice(grip.i!, 0, [g.x, g.y]); const was = [{ ...s, ...boxed(P) }]; hold(was); return start('corner', { was, now: was, box: boxOf(was)!, i: grip.i }); }
  if (grip) { const was = chosen().filter(s => !s.lock); hold(was); return start(grip.kind, { was, now: was, box: boxOf(was)!, hx: grip.hx, hy: grip.hy, i: grip.i }); }
  if (e.shiftKey) { const s = under(v, p); if (s && !isFloor(s)) { const ids = wholeOf(s); if (ids.every(i => picked.has(i))) { for (const i of ids) picked.delete(i); panels(); } else select(ids, true); return; } return start('box'); }
  // what is already picked can be dragged; anything else is only picked, so that the ground is not moved by somebody who meant to move the view
  const s = under(v, p); if (s && picked.has(s.id) && !s.lock) { let was = chosen().filter(q => !q.lock); if (e.altKey) { copies(was, 0, 0); was = chosen(); } hold(was); return start('move', { was, now: was }); }
  start('pan');
});
const hold = (list: PlanShape[]) => { stage.draw(store.plan, new Set(list.map(s => s.id))); stage.move(store.plan, list); };
/** The plan with the shapes in hand as they are at this moment, for the ground under them. */
const moving = (now: PlanShape[]): Plan => { const m = new Map(now.map(s => [s.id, s])); return { ...store.plan, shapes: all().map(s => m.get(s.id) ?? s) }; };
host.addEventListener('pointermove', e => {
  const { v, p } = viewAt(e); mouse = { v, p }; if (!drag) return; const d = drag, q = { x: p.x + v.x - d.v.x, y: p.y }, dx = q.x - d.px.x, dy = q.y - d.px.y; if (!d.far && Math.hypot(dx, dy) < 4) return; d.far = true; d.to = d.v.ground(q.x, q.y);
  if (d.kind === 'pan') { L.x += d.from.x - d.to.x; L.y += d.from.y - d.to.y; L.x = Math.max(0, Math.min(store.plan.size[0], L.x)); L.y = Math.max(0, Math.min(store.plan.size[1], L.y)); stage.cameras(); d.from = d.v.ground(q.x, q.y); return; }
  if (d.kind === 'orbit') { L.yaw -= dx * 0.006; L.pitch = Math.max(0.25, Math.min(1.5, L.pitch + dy * 0.006)); d.px = q; return; }
  const gx = d.to.x - d.from.x, gy = d.to.y - d.from.y, b = d.box;
  if (d.kind === 'move') { const k = stepOf(d.was), mx = snapTo(gx, k), my = snapTo(gy, k); d.now = d.was.map(s => ({ ...s, x: s.x + mx, y: s.y + my })); }
  else if (d.kind === 'height') { const per = d.v.at(d.box!.x + b!.w / 2, b!.y + b!.h / 2, 0)!.y - d.v.at(b!.x + b!.w / 2, b!.y + b!.h / 2, 1)!.y, up = snapTo(-dy / Math.max(4, per), 0.5); d.now = d.was.map(s => ({ ...s, high: Math.max((s.from ?? 0) + 0.5, Math.min(14, (s.high ?? 3) + up)) })); }
  else if (d.kind === 'turn') { const s = d.was[0], c = { x: b!.x + b!.w / 2, y: b!.y + b!.h / 2 }, a = (Math.atan2(d.to.y - c.y, d.to.x - c.x) * 180) / Math.PI + 90 - (isPoint(s) ? 0 : 0), k = e.shiftKey ? 1 : 15; const t = (((snapTo(a, k) + (isPoint(s) ? -90 : 0)) % 360) + 360) % 360; d.now = [{ ...s, turn: t || undefined }]; }
  else if (d.kind === 'corner') { const s = d.was[0], a = (-(s.turn ?? 0) * Math.PI) / 180, mx = s.x + s.w / 2, my = s.y + s.h / 2, X = snapTo(d.to.x, 0.5) - mx, Y = snapTo(d.to.y, 0.5) - my, P = s.pts!.map(([u, w]) => [s.x + u * s.w, s.y + w * s.h]); P[d.i!] = [mx + X * Math.cos(a) - Y * Math.sin(a), my + X * Math.sin(a) + Y * Math.cos(a)]; if (!s.turn) d.now = [{ ...s, ...boxed(P) }]; }
  else if (d.kind === 'size') {
    const k = stepOf(d.was), a = (-b!.turn * Math.PI) / 180, cx = b!.x + b!.w / 2, cy = b!.y + b!.h / 2, lx = cx + (d.to.x - cx) * Math.cos(a) - (d.to.y - cy) * Math.sin(a), ly = cy + (d.to.x - cx) * Math.sin(a) + (d.to.y - cy) * Math.cos(a);
    let x0 = b!.x, y0 = b!.y, x1 = x0 + b!.w, y1 = y0 + b!.h; if (d.hx! < 0) x0 = Math.min(x1 - k, snapTo(lx, k)); if (d.hx! > 0) x1 = Math.max(x0 + k, snapTo(lx, k)); if (d.hy! < 0) y0 = Math.min(y1 - k, snapTo(ly, k)); if (d.hy! > 0) y1 = Math.max(y0 + k, snapTo(ly, k));
    if (d.was.length > 1) d.now = d.was.map(s => fit(s, b!, { x: x0, y: y0, w: x1 - x0, h: y1 - y0, turn: 0 }));
    else { const s = d.was[0]; if (s.kind === 'temple') { const w = Math.max(1.5, Math.min(24, Math.max(x1 - x0, y1 - y0))); if (d.hx! < 0) x0 = x1 - w; if (d.hy! < 0) y0 = y1 - w; x1 = x0 + w; y1 = y0 + w; } if (s.kind === 'road') { if (s.dir) { x0 = b!.x; x1 = x0 + wideOf(s); } else { y0 = b!.y; y1 = y0 + wideOf(s); } }
      const mx = (x0 + x1) / 2 - cx, my = (y0 + y1) / 2 - cy, t = -a, w = x1 - x0, h = y1 - y0; d.now = [{ ...s, w, h, x: cx + mx * Math.cos(t) - my * Math.sin(t) - w / 2, y: cy + mx * Math.sin(t) + my * Math.cos(t) - h / 2 }]; }
  }
  if (d.now.length) stage.move(moving(d.now), d.now);
});
/** (a road that bends has no direction of its own) */
const tidyRoad = (s: PlanShape) => { if (s.kind === 'road' && s.pts) { const { dir: _, ...o } = s; return o; } return s; };
const boxed = (P: number[][]) => { const x = Math.min(...P.map(q => q[0])), y = Math.min(...P.map(q => q[1])), w = Math.max(0.5, Math.max(...P.map(q => q[0])) - x), h = Math.max(0.5, Math.max(...P.map(q => q[1])) - y); return { x, y, w, h, pts: P.map(q => [Math.round(((q[0] - x) / w) * 1e4) / 1e4, Math.round(((q[1] - y) / h) * 1e4) / 1e4] as [number, number]) }; };
/** A new shape of the tool in hand, dragged from one place to another; or, if only clicked, of its usual size. */
function fresh1(kind: Kind, a: Pt, b: Pt, far: boolean): PlanShape {
  const base = { id: store.newId(kind), kind }, floor = ['lane', 'square', 'grass', 'water', 'road'].includes(kind), k = floor || kind === 'place' ? 1 : 0.5, lay = Math.max(0, ...all().map(s => s.layer ?? 0)) + 1;
  if (kind === 'tree' || kind === 'start' || kind === 'car' || kind === 'note') return { ...base, x: snapTo(a.x, 0.5), y: snapTo(a.y, 0.5), w: 0, h: 0, ...(kind === 'note' ? { text: '', by: 'you' as const } : {}), ...(far && (kind === 'start' || kind === 'car') ? { turn: (snapTo((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, 15) + 360) % 360 } : {}) };
  const wide = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y); let x = snapTo(Math.min(a.x, b.x), k), y = snapTo(Math.min(a.y, b.y), k), w = Math.max(k, snapTo(Math.max(a.x, b.x), k) - x), h = Math.max(k, snapTo(Math.max(a.y, b.y), k) - y);
  if (!far) { [w, h] = ({ building: [5, 4], temple: [6, 6], stairs: [3.5, 1.5], road: [30, 2], lane: [12, 3], square: [14, 14], grass: [8, 8], water: [6, 6], place: [14, 14] } as Record<string, number[]>)[kind]; x = snapTo(a.x - w / 2, k); y = snapTo(a.y - h / 2, k); }
  if (kind === 'road') { if (wide || !far) { y = Math.round(a.y - 1); h = 2; w = Math.max(6, w); } else { x = Math.round(a.x - 1); w = 2; h = Math.max(6, h); } return { ...base, x, y, w, h, lanes: 2, dir: wide || !far ? 0 : 1 }; }
  if (kind === 'lane' && far) { if (wide) { y = Math.round(a.y - 1.5); h = 3; } else { x = Math.round(a.x - 1.5); w = 3; } }
  if (kind === 'temple') { w = h = Math.max(1.5, Math.max(w, h)); return { ...base, x, y, w, h, colour: 'brick', steps: Math.min(3, Math.max(0, Math.floor(w / 2 - 0.8))), tops: [1.5, 0.95] }; }
  if (kind === 'stairs') { const d = far ? (wide ? (b.x > a.x ? 0 : 2) : b.y > a.y ? 1 : 3) : 0; return { ...base, x, y, w, h, dir: d, high: 3 }; }
  return { ...base, x, y, w, h, ...(kind === 'building' ? { high: 3, colour: 'house' as const } : kind === 'place' ? { name: 'New place', fight: true } : floor ? { layer: lay } : {}) };
}
host.addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d) return; const { p } = viewAt(e);
  if (d.kind === 'new') { const s = fresh1(tool as Kind, d.from, d.to, d.far); store.put(new Map([[s.id, s]]), `New ${s.kind}`); select([s.id]); if (!e.shiftKey) setTool('pick'); if (s.kind === 'note' || s.kind === 'place') $<HTMLInputElement>('aside [data-first]')?.focus(); return; }
  if (d.kind === 'box') { const x0 = Math.min(d.from.x, d.to.x), x1 = Math.max(d.from.x, d.to.x), y0 = Math.min(d.from.y, d.to.y), y1 = Math.max(d.from.y, d.to.y); if (d.far) select(all().filter(s => { const b = boxOf([s])!; return b.x >= x0 - 0.01 && b.y >= y0 - 0.01 && b.x + b.w <= x1 + 0.01 && b.y + b.h <= y1 + 0.01; }).map(s => s.id), true); return; }
  if (d.now.length) { if (d.far) put(d.now.map(tidyRoad), { move: 'Move', size: 'Resize', turn: 'Turn', height: 'Height', corner: 'Reshape' }[d.kind as string] ?? 'Change'); stage.draw(store.plan, new Set()); panels(); if (d.far) return; }
  if (d.far || d.kind === 'orbit' || d.kind === 'ruler' || e.button) { if (d.kind === 'ruler') ruled = { a: d.from, b: d.to }; tellNow(); return; }
  const s = under(d.v, p); if (s) { if (inner && s.in !== inner) inner = null; select(wholeOf(s)); } else { inner = null; select([]); }
});
host.addEventListener('dblclick', e => { if (tool === 'outline') return finish(); if (tool !== 'pick') return; const { v, p } = viewAt(e), s = under(v, p); if (!s) return; inner = s.in ?? s.id; select([s.id]); if (s.pts && inner === s.in) inner = s.id; });
function finish() { const P = line.map(q => [q.x, q.y]); line = []; if (P.length < 3) return; const s: PlanShape = { id: store.newId('building'), kind: 'building', ...boxed(P), high: 3, colour: 'house' }; store.put(new Map([[s.id, s]]), 'New shape'); setTool('pick'); select([s.id]); }
host.addEventListener('wheel', e => {
  e.preventDefault(); const { v, p } = viewAt(e), k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)); if (!v.flat) { L.dist = Math.max(8, Math.min(420, L.dist / k)); return; }
  const a = v.ground(p.x, p.y); L.ppb = Math.max(1, Math.min(60, L.ppb * k)); stage.cameras(); const b = v.ground(p.x, p.y); L.x += a.x - b.x; L.y += a.y - b.y;
}, { passive: false });
host.addEventListener('pointerleave', () => { mouse = null; });

// ---------------------------------------------------------------- the keys
let clip: PlanShape[] = [];
addEventListener('keydown', e => {
  if (!$('#play').hidden) return; const typing = (e.target as HTMLElement).closest('input, textarea, select'); if (e.key === 'Escape') { (document.activeElement as HTMLElement).blur(); if (drag) { drag = null; stage.draw(store.plan, new Set()); } else if (line.length) line = []; else if (tool !== 'pick') setTool('pick'); else if (inner) { inner = null; select([]); } else select([]); ruled = null; return; }
  if (typing) return; const cmd = e.metaKey || e.ctrlKey, key = e.key.toLowerCase(), list = chosen();
  if (key === ' ') { space = true; e.preventDefault(); return; }
  if (cmd) { const f = ({ z: () => (e.shiftKey ? redo() : undo()), d: () => list.length && copies(list, 2, 2), c: () => { clip = list; }, v: () => { const b = boxOf(clip); if (b) copies(clip, snapTo(L.x - b.x - b.w / 2, 1), snapTo(L.y - b.y - b.h / 2, 1)); }, g: () => list.length && (e.shiftKey ? ungroup() : group()), a: () => select(all().map(s => s.id)), s: () => void store.save() } as Record<string, () => unknown>)[key]; if (f) { e.preventDefault(); f(); } return; }
  if (key === 'delete' || key === 'backspace') { e.preventDefault(); return remove(); } if (key === 'enter' && tool === 'outline') return finish();
  const by = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] } as Record<string, number[]>)[key];
  if (by) { e.preventDefault(); const k = stepOf(list) * (e.shiftKey ? 5 : 1); if (list.length) put(list.map(s => ({ ...s, x: s.x + by[0] * k, y: s.y + by[1] * k })), 'Move'); else { L.x += by[0] * 5; L.y += by[1] * 5; } return; }
  if (key === '[' || key === ']') return put(list.filter(s => s.kind === 'building').map(s => ({ ...s, high: Math.max((s.from ?? 0) + 0.5, (s.high ?? 3) + (key === ']' ? 0.5 : -0.5)) })), 'Height');
  if (key === '.') return turn90(); if (key === 'p') return void play(e.shiftKey); const t = TOOLS.find(q => q && q[2].toLowerCase() === key); if (t) setTool(t[0]);
});
addEventListener('keyup', e => { if (e.key === ' ') space = false; });
const undo = () => { const l = store.undo(); if (l) say(`Undone: ${l}`); }, redo = () => { const l = store.redo(); if (l) say(`Done again: ${l}`); };

// ---------------------------------------------------------------- the bars
function setTool(t: Tool) { tool = t; line = []; if (t !== 'ruler') ruled = null; bars(); }
function bars() {
  $('#tools').innerHTML = TOOLS.map(t => (t ? `<button data-t="${t[0]}" aria-pressed="${t[0] === tool}"><span>${t[1]}</span><kbd>${t[2]}</kbd></button>` : '<hr>')).join(''); hint.textContent = HINT[tool] ?? 'Drag to draw one, or click for the usual size. Hold Shift to draw several.'; host.style.cursor = tool === 'pick' ? '' : 'crosshair';
  const st = store.state; $('header').innerHTML = `<h1>${esc(store.plan.name)}</h1><button data-a="undo" ${store.canUndo ? '' : 'disabled'}>Undo</button><button data-a="redo" ${store.canRedo ? '' : 'disabled'}>Redo</button><span id="state" class="${st === 'not saved' ? 'bad' : ''}">${st === 'saved' ? 'Saved' : st === 'saving' ? 'Saving…' : 'Not saved. Is the dev server running?'}</span><span class="gap"></span>
    <button data-a="sizes" aria-pressed="${sizes}" title="Frames round the mouse: what a player sees on foot and at the wheel, and how far most guns reach">Player’s view</button><span class="seg">${['Plan', 'Both', '3D'].map((n, i) => `<button data-s="${i}" aria-pressed="${i === split}">${n}</button>`).join('')}</span><button data-a="walk" class="go">Play on foot</button><button data-a="drive" class="go">Play in a car</button><a href="/dev.html">Dev page</a>`;
}
$('#tools').addEventListener('click', e => { const t = (e.target as HTMLElement).closest('button')?.dataset.t; if (t) setTool(t as Tool); });
$('header').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; if (b.dataset.s) { split = Number(b.dataset.s); localStorage.setItem('salt-editor-split', String(split)); stage.layout(split); }
  ({ undo, redo, walk: () => void play(false), drive: () => void play(true), sizes: () => { sizes = !sizes; } } as Record<string, () => void>)[b.dataset.a ?? '']?.(); bars();
});
export const panels = () => panel($('aside'), { list: chosen(), faults, sums, listens });
let toastT = 0;
export function say(html: string, buttons: [string, () => void][] = [], secs = 4) { toast.innerHTML = `<span>${esc(html)}</span>`; for (const [t, f] of buttons) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { toast.hidden = true; f(); }; toast.append(b); } toast.hidden = false; clearTimeout(toastT); toastT = window.setTimeout(() => { toast.hidden = true; }, secs * 1000); }

// ---------------------------------------------------------------- play
async function play(drive: boolean) {
  const busy = $('#busy'); busy.hidden = false;
  try {
    if (!(await store.save())) return say('Not saved, so it cannot be played yet. Is the dev server running?', [], 8);
    const r = await ask<{ ok: boolean; bad: string[]; err: string }>('/play', {}); if (!r.ok) return say(`The map could not be built: ${r.err}`, [], 12);
    const box = $('#play'), f = document.createElement('iframe'); box.querySelector('iframe')?.remove(); f.src = `/?map=kathmandu&view=1&at=${L.x.toFixed(1)},${L.y.toFixed(1)}${drive ? '&drive=1' : ''}`; f.onload = () => f.contentWindow?.focus(); box.prepend(f); box.hidden = false; if (r.bad.length) console.warn('The compiler says:', r.bad);
  } catch (e) { say(`It could not be played: ${(e as Error).message}`, [], 8); } finally { busy.hidden = true; }
}
$('#play button').addEventListener('click', () => { $('#play').hidden = true; $('#play iframe')?.remove(); focus(); });

// ---------------------------------------------------------------- what is drawn over the pictures
let ruled: { a: Pt; b: Pt } | null = null, tags: { v: View; s: PlanShape; x: number; y: number; w: number }[] = [];
const secs = (d: number, speed?: number) => `${Math.max(1, Math.round(speed ? d / speed : runSecs(d)))} s`;
function sheet(v: View) {
  const g = v.g, d = Math.min(2, devicePixelRatio), P = stage.views[0] === v, S = all(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.w, v.h); g.font = '600 12px system-ui, sans-serif'; g.textBaseline = 'middle';
  const path = (q: Pt[], z = 0, shut = true) => { const p = q.map(c => v.at(c.x, c.y, z)); if (p.some(c => !c)) return false; g.beginPath(); p.forEach((c, i) => (i ? g.lineTo(c!.x, c!.y) : g.moveTo(c!.x, c!.y))); if (shut) g.closePath(); return true; }, pts = (s: PlanShape) => corners(s).map(([x, y]) => ({ x, y }));
  const tag = (t: string, x: number, y: number, ink = '#fff', back = 'rgba(11,19,32,.82)') => { const w = g.measureText(t).width + 12; g.fillStyle = back; g.beginPath(); g.roundRect(x - w / 2, y - 9, w, 18, 4); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(t, x, y + 0.5); return w; };
  if (P && L.ppb >= 9) { const a = v.ground(0, 0), b = v.ground(v.w, v.h); g.lineWidth = 1; for (const [k, c] of [[1, 'rgba(255,255,255,.06)'], [10, 'rgba(255,255,255,.16)']] as [number, string][]) { g.strokeStyle = c; g.beginPath(); for (let x = Math.ceil(a.x / k) * k; x < b.x; x += k) { const q = v.at(x, 0)!.x; g.moveTo(q, 0); g.lineTo(q, v.h); } for (let y = Math.ceil(a.y / k) * k; y < b.y; y += k) { const q = v.at(0, y)!.y; g.moveTo(0, q); g.lineTo(v.w, q); } g.stroke(); } }
  // names: places first, then whole things, then single shapes, and none over another
  tags = tags.filter(t => t.v !== v); const taken: number[][] = [], room = (x: number, y: number, w: number) => { if (x < -w || y < -20 || x > v.w + w || y > v.h + 20 || taken.some(t => Math.abs(t[0] - x) < (t[2] + w) / 2 + 4 && Math.abs(t[1] - y) < 20)) return false; taken.push([x, y, w]); return true; }, seen = new Set<string>();
  for (const s of S) if (s.kind === 'place') { g.setLineDash([6, 5]); g.lineWidth = 1.5; g.strokeStyle = picked.has(s.id) ? '#ff8a4f' : 'rgba(255,211,107,.65)'; if (P && path(pts(s))) g.stroke(); g.setLineDash([]); const c = v.at(s.x + s.w / 2, s.y + s.h / 2), t = s.name ?? 'Place', w = g.measureText(t).width + 12; seen.add(t); if (c && room(c.x, c.y, w)) { tag(t, c.x, c.y, '#ffd36b'); tags.push({ v, s, x: c.x - w / 2, y: c.y - 9, w }); } }
  const wide = P ? L.ppb : (v.h / L.dist) * 1.4; if (wide > 3.5) for (const s of S) { const t = s.name ?? s.in; if (!t || s.kind === 'place' || seen.has(t) || (!s.name && / row \d+$/.test(t))) continue; seen.add(t); const b = boxOf(s.in === t && !s.name ? S.filter(o => o.in === t) : [s])!; if (Math.max(b.w, b.h) * wide < 28) continue; const L0 = s.kind === 'road' && s.pts ? bendLine(s) : null, m = L0 ? L0[L0.length >> 1] : { x: b.x + b.w / 2, y: b.y + b.h / 2 }, c = v.at(m.x, m.y, P || L0 ? 0 : (s.high ?? 3) + 0.6); if (c && room(c.x, c.y, g.measureText(t).width + 12)) tag(t, c.x, c.y); }
  for (const s of S) if (s.kind === 'note') { const c = v.at(s.x, s.y); if (!c) continue; g.globalAlpha = s.done ? 0.4 : 1; g.fillStyle = s.by === 'claude' ? '#6fd0a8' : '#ff8a4f'; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x - 7, c.y - 9); g.arc(c.x, c.y - 15, 9, Math.PI * 0.75, Math.PI * 2.25); g.closePath(); g.fill(); g.fillStyle = '#0b1320'; g.textAlign = 'center'; g.fillText(s.done ? '✓' : '!', c.x, c.y - 14.5); g.globalAlpha = 1; }
  const ring = (s: PlanShape, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; if (s.kind === 'road' && s.pts) { if (path(bendLine(s), 0, !!s.loop)) g.stroke(); return; } const z = s.kind === 'building' ? (s.high ?? 3) : 0; if (isPoint(s)) { const p = v.at(s.x, s.y); if (p) { g.beginPath(); g.arc(p.x, p.y, Math.max(8, wide), 0, 7); g.stroke(); } } else { if (path(pts(s))) g.stroke(); if (!P && z && path(pts(s), z)) g.stroke(); } };
  for (const id of fresh) { const s = store.get(id); if (s) ring(s, '#6fd0a8', 3); }
  if (!drag && mouse?.v === v && tool === 'pick' && S[hover] && !picked.has(S[hover].id)) { const s = S[hover]; for (const id of wholeOf(s)) ring(store.get(id)!, 'rgba(255,255,255,.75)', 1.5); }
  const list = drag?.now.length ? drag.now : chosen(); for (const s of list) ring(s, s.lock ? '#9aa6ba' : '#ff8a4f', 2);
  const b = boxOf(list); if (b && list.length > 1 && path([[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, w]) => spin(b, u, w)))) { g.strokeStyle = '#ff8a4f'; g.lineWidth = 1; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); }
  for (const h of grips(v)) { g.fillStyle = h.kind === 'size' || h.kind === 'corner' ? '#fff' : '#ffd36b'; g.strokeStyle = '#0b1320'; g.lineWidth = 1.5; g.beginPath(); if (h.kind === 'size') g.rect(h.p.x - 5, h.p.y - 5, 10, 10); else if (h.kind === 'height') { g.moveTo(h.p.x, h.p.y - 10); g.lineTo(h.p.x + 7, h.p.y + 3); g.lineTo(h.p.x - 7, h.p.y + 3); g.closePath(); } else g.arc(h.p.x, h.p.y, h.kind === 'bend' ? 4.5 : 6, 0, 7); g.fill(); g.stroke(); }
  const size = (b1: Box, extra = '') => { const c = v.at(b1.x + b1.w / 2, b1.y + b1.h); if (c) tag(`${+b1.w.toFixed(1)} × ${+b1.h.toFixed(1)}${extra}`, c.x, c.y + 20); };
  if (drag && b && ['size', 'corner'].includes(drag.kind)) size(b); if (drag && b && drag.kind === 'height') size(b, `, ${list[0].high} high`); if (drag && b && drag.kind === 'turn') size(b, `, ${list[0].turn ?? 0}°`);
  if (drag?.kind === 'new' && drag.far && drag.v === v) { const s = fresh1(tool as Kind, drag.from, drag.to, true); ring(s, '#ff8a4f', 2); if (!isPoint(s)) size({ ...s, turn: 0 }); }
  if (drag?.kind === 'box' && drag.far && path([[drag.from.x, drag.from.y], [drag.to.x, drag.from.y], [drag.to.x, drag.to.y], [drag.from.x, drag.to.y]].map(([x, y]) => ({ x, y })))) { g.strokeStyle = '#fff'; g.setLineDash([4, 4]); g.lineWidth = 1; g.stroke(); g.setLineDash([]); }
  if (line.length) { const q = mouse?.v === v ? [...line, v.ground(mouse.p.x, mouse.p.y)] : line; if (path(q, 0, false)) { g.strokeStyle = '#ff8a4f'; g.lineWidth = 2; g.stroke(); } }
  const r = drag?.kind === 'ruler' ? { a: drag.from, b: drag.to } : ruled; if (r) { const n = Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y), m = v.at((r.a.x + r.b.x) / 2, (r.a.y + r.b.y) / 2); if (path([r.a, r.b], 0, false)) { g.strokeStyle = '#ffd36b'; g.lineWidth = 2.5; g.stroke(); } if (m && n > 0.5) tag(`${Math.round(n)} blocks: ${secs(n)} on foot, ${secs(n, 8.5)} by car`, m.x, m.y - 16, '#ffd36b'); }
  if (sizes && mouse?.v === v) { const c = v.ground(mouse.p.x, mouse.p.y), box = (w: number, h: number, t: string, k: string) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, e]) => ({ x: c.x + (a * w) / 2, y: c.y + (e * h) / 2 })); if (!path(q)) return; g.strokeStyle = k; g.lineWidth = 1.5; g.stroke(); const p = v.at(c.x, c.y - h / 2); if (p) tag(t, p.x, p.y, k); }; box(19, 15, 'seen on foot', '#fff'); box(33, 27, 'seen at the wheel', '#9fd3e6'); if (path(Array.from({ length: 40 }, (_, i) => ({ x: c.x + Math.cos((i / 40) * 6.2832) * 10, y: c.y + Math.sin((i / 40) * 6.2832) * 10 })))) { g.strokeStyle = '#ff7a70'; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); } }
}

// ---------------------------------------------------------------- keeping up
let checkT = 0, nowT = 0;
function changed() { for (const id of [...picked]) if (!store.get(id)) picked.delete(id); stage.draw(store.plan, new Set()); bars(); panels(); clearTimeout(checkT); checkT = window.setTimeout(() => { ({ faults, sums } = checkPlan(store.plan)); if (!$('aside').contains(document.activeElement)) panels(); else panel($('aside'), { list: chosen(), faults, sums, listens }, true); }, 700); }
/** Leave word of what is being looked at, so that "make this bigger" means something in the chat. */
function tellNow() { clearTimeout(nowT); nowT = window.setTimeout(() => { ask<{ listening: boolean }>('/now', { picked: [...picked], x: Math.round(L.x), y: Math.round(L.y), at: new Date().toLocaleTimeString() }).then(r => { if (r.listening !== listens) { listens = r.listening; if (!listens) store.watch = false; panels(); } }, () => {}); }, 600); }
listens = await store.open(); store.onChange = changed; store.onState = bars;
store.onClaude = (ids, back) => { fresh = new Set(ids); const b = boxOf(ids.map(id => store.get(id)).filter((s): s is PlanShape => !!s)); say(`Claude changed ${ids.length} ${ids.length === 1 ? 'shape' : 'shapes'}. ${b ? `${ids.length === 1 ? 'It is' : 'They are'} outlined in green.` : ''}`, [...(b ? [['Show', () => { L.x = b.x + b.w / 2; L.y = b.y + b.h / 2; }] as [string, () => void]] : []), ['Undo it', back]], 30); };
{ const b = boxOf(all().filter(s => s.kind !== 'note')) ?? { x: 0, y: 0, w: store.plan.size[0], h: store.plan.size[1], turn: 0 }; L.x = b.x + b.w / 2; L.y = b.y + b.h / 2; stage.layout(split); L.ppb = Math.max(1.5, Math.min((stage.views[0].w || 600) / b.w, stage.views[0].h / b.h) * 0.94); L.dist = Math.max(b.w, b.h) * 1.25; }
new ResizeObserver(() => stage.layout(split)).observe(host); changed(); setInterval(tellNow, 10_000);
let ht = 0; const mouseNow = () => mouse; (function frame() { requestAnimationFrame(frame); if (!$('#play').hidden) return; stage.render(); const mouse = mouseNow(); if (mouse && !drag && performance.now() - ht > 60) { ht = performance.now(); const s = under(mouse.v, mouse.p); hover = s ? all().indexOf(s) : -1; if (tool === 'pick') { const g = grips(mouse.v).find(q => near(q.p, mouse.p, 11)); host.style.cursor = g ? (g.kind === 'height' ? 'ns-resize' : g.kind === 'turn' ? 'grab' : 'nwse-resize') : s && picked.has(s.id) ? 'move' : s ? 'pointer' : ''; } } for (const v of stage.views) if (v.w) sheet(v); })();
