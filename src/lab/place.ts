// The page a place drawn in full is looked at on (basantapur.html, patan.html): drag to turn, wheel to come nearer, right-drag or arrow keys to move; the buttons go to places in it. Development only.
import * as THREE from 'three';
import type { Perch } from '../render/basantapur/kit';

/** (the people are drawn from render/art/citizens.ts; without them a place is shown empty) */
export type Crowd = { people(group: THREE.Group, perch: Perch[]): { update(dt: number, t: number): void; count: number } };
/** Where to look from: the point looked at (blocks), how far off, which way round (0: from the south) and how steeply down, in degrees. */
export type Views = Record<string, [x: number, y: number, far: number, round: number, down: number, up?: number]>;
export interface Place { group: THREE.Group; perch: Perch[]; sizes: [string, number][]; update(t: number): void; night(on: boolean): void }

export function show(VIEWS: Views, draw: (town: boolean) => Place, crowd?: Crowd) {
const canvas = document.getElementById('c') as HTMLCanvasElement, three = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.3, 320), q = new URLSearchParams(location.search);
three.shadowMap.enabled = true; three.shadowMap.type = THREE.PCFSoftShadowMap; three.setPixelRatio(Math.min(2, devicePixelRatio)); const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x5a5348, 1.15), sun = new THREE.DirectionalLight(0xfff1d6, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target);
const cam = { x: 0, y: 0, far: 74, round: 0, down: 50, up: 0 }, bar = document.getElementById('bar')!, stats = document.getElementById('stats')!, go = (name: string) => { const v = VIEWS[name]; if (!v) return; [cam.x, cam.y, cam.far, cam.round, cam.down] = v; cam.up = v[5] ?? 0; };
const t0 = performance.now(), place = draw(!q.has('bare')); scene.add(place.group); const folk = q.has('empty') || !crowd ? null : crowd.people(scene as unknown as THREE.Group, place.perch), tris = place.sizes.reduce((s, v) => s + v[1], 0); Object.assign(window, { place, folk, cam, go, three, scene, camera });
let night = false; const light = () => { scene.background = new THREE.Color(night ? 0x141a2c : 0xb9d3e6); scene.fog = new THREE.Fog(scene.background as THREE.Color, 90, 190); hemi.intensity = night ? 0.5 : 1.15; sun.intensity = night ? 0.35 : 1.9; sun.color.set(night ? 0x9fb4ff : 0xfff1d6); place.night(night); }; light();
for (const name of Object.keys(VIEWS)) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => go(name); bar.append(b); } { const b = document.createElement('button'); b.textContent = 'Day / night'; b.onclick = () => { night = !night; light(); }; bar.append(b); }
go(Object.keys(VIEWS)[0]); go(q.get('view') ?? ''); if (q.has('cam')) [cam.x, cam.y, cam.far, cam.round, cam.down, cam.up] = q.get('cam')!.split(',').map(Number) as [number, number, number, number, number, number]; cam.up ||= 0;
let drag = 0, px = 0, py = 0; canvas.onpointerdown = e => { drag = e.button === 2 || e.shiftKey ? 2 : 1; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); }; canvas.onpointerup = () => { drag = 0; }; canvas.oncontextmenu = e => e.preventDefault();
const move = (dx: number, dy: number) => { const a = (cam.round * Math.PI) / 180; cam.x += dx * Math.cos(a) + dy * Math.sin(a); cam.y += -dx * Math.sin(a) + dy * Math.cos(a); }; canvas.onpointermove = e => { if (!drag) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; if (drag === 1) { cam.round -= dx * 0.3; cam.down = Math.max(-12, Math.min(89, cam.down + dy * 0.25)); } else move((-dx * cam.far) / 900, (-dy * cam.far) / 900); }; canvas.addEventListener('wheel', e => { e.preventDefault(); cam.far = Math.max(3, Math.min(130, cam.far * Math.exp(e.deltaY * 0.001))); }, { passive: false }); addEventListener('keydown', e => { const s = cam.far * 0.04; if (e.key === 'ArrowLeft') move(-s, 0); if (e.key === 'ArrowRight') move(s, 0); if (e.key === 'ArrowUp') move(0, -s); if (e.key === 'ArrowDown') move(0, s); });
let last = performance.now(), n = 0, since = last, fps = 0; const built = Math.round(last - t0);
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * three.getPixelRatio()) || camera.aspect !== w / h) { three.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  place.update(now / 1000); folk?.update(dt, now / 1000); const a = (cam.round * Math.PI) / 180, d = (cam.down * Math.PI) / 180; camera.position.set(cam.x + Math.sin(a) * Math.cos(d) * cam.far, cam.up + Math.sin(d) * cam.far, cam.y + Math.cos(a) * Math.cos(d) * cam.far); camera.lookAt(cam.x, cam.up, cam.y);
  const r = Math.max(14, Math.min(56, cam.far * 0.72)), s = sun.shadow.camera; if (s.right !== r) { s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 170; s.updateProjectionMatrix(); } sun.target.position.set(cam.x, 0, cam.y); sun.position.set(cam.x - 34, 62, cam.y + 40); three.render(scene, camera);
  n++; if (now - since > 700) { fps = Math.round((n * 1000) / (now - since)); n = 0; since = now; stats.textContent = `${fps} frames a second · ${Math.round(tris / 1000)}k triangles · ${folk?.count ?? 0} people · drawn in ${built} ms`; }
}
requestAnimationFrame(frame);
}
