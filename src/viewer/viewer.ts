// The map viewer (map.html): the whole of Kathmandu from above and in 3D, with its names, how far one place is from another, where the mouse is in the numbers
// maps/kathmandu.city.ts uses, and Play from any spot. It changes nothing: the city is made from that file (docs/archive/KATHMANDU.md).
import '@fontsource/barlow-condensed/700.css';
import { Stage, type View, type Pt } from './view';
import { called, isPoint, type Plan, type PlanShape } from '../map/plan';
import { MOVE } from '../sim/defs';

const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!, host = $('#stage'), hint = $('#hint'), stage = new Stage(host), esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
let plan: Plan, edge = 0, split = 1, measuring = false, ruled: { a: Pt; b: Pt } | null = null, mouse: { v: View; p: Pt } | null = null, drag: { kind: 'pan' | 'orbit' | 'ruler'; v: View; px: Pt; from: Pt } | null = null;

const go = (x: number, y: number, ppb = 9) => { Object.assign(stage.look, { x, y, ppb, dist: 620 / ppb }); };
function bars() {
  $('header').innerHTML = `<h1>${esc(plan.name)}</h1><span class="seg">${['Plan', 'Both', '3D'].map((n, i) => `<button data-s="${i}" aria-pressed="${i === split}">${n}</button>`).join('')}</span><button data-a="all">Whole city</button><button data-a="measure" aria-pressed="${measuring}">Measure</button><span class="gap"></span><button data-a="walk" class="go">Play on foot</button><button data-a="drive" class="go">Play in a car</button><a href="/dev.html">Dev page</a>`;
  const list = (title: string, all: PlanShape[]) => `<h2>${title}</h2>${[...new Map(all.filter(s => s.name).map(s => [s.name!, s])).values()].sort((a, b) => a.name!.localeCompare(b.name!)).map(s => `<button data-x="${s.x + s.w / 2}" data-y="${s.y + s.h / 2}">${esc(s.name!)}</button>`).join('')}`;
  $('nav').innerHTML = list('Places', plan.shapes.filter(s => s.kind === 'place')) + list('Districts', plan.shapes.filter(s => s.kind === 'square' && s.layer === 1)) + list('Streets', plan.shapes.filter(s => s.kind === 'road'));
}
async function play(drive: boolean) {
  const L = stage.look, f = document.createElement('iframe'), box = $('#play'); $('#busy').hidden = false;
  try { const r = await (await fetch('/__city/build', { method: 'POST', headers: { 'x-city': '1' } })).json() as { ok: boolean; err: string }; if (!r.ok) { hint.textContent = `The map could not be built: ${r.err}`; return; } } finally { $('#busy').hidden = true; }
  box.querySelector('iframe')?.remove(); f.src = `/?flavor=kathmandu&view=1&at=${L.x.toFixed(1)},${L.y.toFixed(1)}${drive ? '&drive=1' : ''}`; f.onload = () => f.contentWindow?.focus(); box.prepend(f); box.hidden = false;
}
$('#play button').addEventListener('click', () => { $('#play').hidden = true; $('#play iframe')?.remove(); });
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('header button, nav button'); if (!b) return;
  if (b.dataset.s) { split = Number(b.dataset.s); size(); } if (b.dataset.x) go(Number(b.dataset.x), Number(b.dataset.y));
  if (b.dataset.a === 'measure') { measuring = !measuring; ruled = null; } if (b.dataset.a === 'all') whole(); if (b.dataset.a === 'walk' || b.dataset.a === 'drive') void play(b.dataset.a === 'drive'); if (!b.dataset.x) bars();
});

// ---------------------------------------------------------------- the mouse
const spot = (e: PointerEvent | WheelEvent): { v: View; p: Pt } => { const r = host.getBoundingClientRect(), x = e.clientX - r.left, v = stage.views.find(q => q.w && x >= q.x && x < q.x + q.w) ?? stage.views.find(q => q.w)!; return { v, p: { x: x - v.x, y: e.clientY - r.top } }; };
host.addEventListener('contextmenu', e => e.preventDefault());
host.addEventListener('pointerdown', e => { const { v, p } = spot(e); host.setPointerCapture(e.pointerId); drag = { kind: !v.flat && (e.button === 2 || e.ctrlKey) ? 'orbit' : measuring ? 'ruler' : 'pan', v, px: p, from: v.ground(p.x, p.y) }; if (drag.kind === 'ruler') ruled = { a: drag.from, b: drag.from }; });
host.addEventListener('pointermove', e => {
  const s = spot(e), L = stage.look; if (!drag) { mouse = s; return; } const p = { x: s.p.x + s.v.x - drag.v.x, y: s.p.y }; mouse = { v: drag.v, p };
  if (drag.kind === 'orbit') { L.yaw -= (p.x - drag.px.x) * 0.006; L.pitch = Math.max(0.2, Math.min(1.5, L.pitch + (p.y - drag.px.y) * 0.005)); drag.px = p; }
  else { stage.cameras(); const q = drag.v.ground(p.x, p.y); if (drag.kind === 'ruler') ruled = { a: drag.from, b: q }; else { L.x = Math.max(0, Math.min(plan.size[0], L.x + drag.from.x - q.x)); L.y = Math.max(0, Math.min(plan.size[1], L.y + drag.from.y - q.y)); } }
});
host.addEventListener('pointerup', () => { drag = null; }); host.addEventListener('pointerleave', () => { mouse = null; });
host.addEventListener('wheel', e => { e.preventDefault(); const { v, p } = spot(e), a = v.ground(p.x, p.y), L = stage.look, k = Math.exp(-e.deltaY * 0.0016); L.ppb = Math.max(1.2, Math.min(40, L.ppb * k)); L.dist = Math.max(14, Math.min(520, L.dist / k)); stage.cameras(); const b = v.ground(p.x, p.y); L.x += a.x - b.x; L.y += a.y - b.y; }, { passive: false });

// ---------------------------------------------------------------- the picture
const size = () => stage.layout(split), whole = () => { const [W, H] = plan.size; go(W / 2, H / 2, Math.min(host.clientWidth * (split === 1 ? 0.55 : 1) / W, host.clientHeight / H)); stage.look.dist = 520; };
const secs = (d: number, speed: number) => `${Math.max(1, Math.round(d / speed))} s`;
function sheet(v: View) {
  const g = v.g, d = Math.min(2, devicePixelRatio), L = stage.look; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, v.w, v.h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const tag = (t: string, x: number, y: number, k: string, px = 13) => { g.font = `600 ${px}px system-ui`; g.lineWidth = 4; g.strokeStyle = 'rgba(11,19,32,.85)'; g.strokeText(t, x, y); g.fillStyle = k; g.fillText(t, x, y); };
  const seen: { x: number; y: number; w: number }[] = [];
  for (const s of plan.shapes) if (s.kind === 'place' && s.name) { const p = v.at(s.x + s.w / 2, s.y + s.h / 2, 4); if (!p || p.x < 0 || p.y < 0 || p.x > v.w || p.y > v.h) continue; const w = s.name.length * 7; if (seen.some(o => Math.abs(o.y - p.y) < 15 && Math.abs(o.x - p.x) < (o.w + w) / 2)) continue; seen.push({ ...p, w }); tag(s.name, p.x, p.y, '#ffe9b0'); }
  { const p = v.at(L.x, L.y); if (p) { g.strokeStyle = '#ff8a4f'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - 7, p.y); g.lineTo(p.x + 7, p.y); g.moveTo(p.x, p.y - 7); g.lineTo(p.x, p.y + 7); g.stroke(); } }
  if (ruled) { const a = v.at(ruled.a.x, ruled.a.y), b = v.at(ruled.b.x, ruled.b.y), n = Math.hypot(ruled.b.x - ruled.a.x, ruled.b.y - ruled.a.y); if (a && b && n > 0.5) { g.strokeStyle = '#ffd36b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); tag(`${Math.round(n)} blocks: ${secs(n, MOVE.run)} on foot, ${secs(n, 8.5)} by car`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 16, '#ffd36b', 14); } }
}
let told = 0;
function frame() {
  requestAnimationFrame(frame); if (!$('#play').hidden) return; stage.render(); for (const v of stage.views) if (v.w) sheet(v);
  if (performance.now() - told < 80) return; told = performance.now();
  if (!mouse) { hint.textContent = 'Drag to move, scroll to zoom, right-drag to turn the 3D view. Play starts at the orange cross.'; return; }
  const p = mouse.v.ground(mouse.p.x, mouse.p.y), k = stage.hit(mouse.v, mouse.p.x, mouse.p.y), s = plan.shapes[k]; hint.textContent = `${Math.round(p.x - edge)}, ${Math.round(p.y - edge)}${s && !isPoint(s) ? `  ·  ${called(s, plan.shapes)}` : ''}`;
}
async function load() { const r = await (await fetch('/__city')).json() as { plan: Plan; edge: number; error?: string }; if (r.error) { hint.textContent = r.error; return false; } plan = r.plan; edge = r.edge; stage.draw(plan); bars(); return true; }
addEventListener('resize', size);
if (await load()) { size(); whole(); frame(); }
$('#busy').hidden = true;
import.meta.hot?.on('city', () => void load());
