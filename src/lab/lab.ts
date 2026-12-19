// The style lab (docs/ART_DIRECTION.md section 17): a page apart from the game where sample
// artwork is shown beside today's, from the play camera, for the owner to approve before any
// of it goes into the game. Opened in development at /lab.html; not part of what is deployed.
import * as THREE from 'three';
import { Models } from '../render/models';
import { KIND_PLAYER, KIND_PED, KIND_COP } from '../sim/defs';
import { PROPS } from '../sim/data/props';
import { Build, DEG, clamp, lerp, ease, angDiff } from '../render/art/shapes';
import { PAL } from '../render/art/palette';
import { Figure, Look, Weapon, blankState, ringMesh } from '../render/art/people';
import { CarArt, BikeArt, SPECS, CarDrive, VEHICLES } from '../render/art/vehicles';
import { FX } from '../render/art/fx';
import { Item, sheet, check } from './audit';
import { addExtras } from './extra';
import { CARS } from '../sim/data/vehicles';
import { makeBuilding, BuildingKind, BUILDING_KINDS, BUILDING_NAMES, STYLES } from '../render/art/buildings';
import { makeProp, makeTree, makeFence, bricks, FENCE_H, PropKind, PropArt, FenceKind } from '../render/art/props';

const $ = (id: string) => document.getElementById(id)!;
const R = Math.random, rr = (a: number, b: number) => a + R() * (b - a);
const ROAD_Y = -0.06, WATER_Y = -0.03;

// ------------------------------------------------------------------ the view
const canvas = $('c') as HTMLCanvasElement, view = $('view');
const three = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
three.shadowMap.enabled = true; three.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x5a5348, 1.15);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90; }
sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);
const fx = new FX(scene);
const models = new Models(scene); // the game's own, for today's versions

const ticks: ((dt: number, t: number) => void)[] = [];
const olds: THREE.Object3D[] = [];          // today's versions, so they can be hidden
const nightOnly: THREE.Object3D[] = [];     // lamp pools, lit windows
const lampHeads: THREE.Mesh[] = [];
const labels: { el: HTMLElement; x: number; y: number; z: number; old: boolean; follow?: THREE.Object3D }[] = [];
let triCount = 0;
const ui = { cam: 'foot' as 'foot' | 'drive' | 'close', phone: false, time: 'day' as 'day' | 'dusk' | 'night', showOld: true, showLabels: true, speed: 1, step: false, follow: null as THREE.Object3D | null };
const night = () => ui.time !== 'day';

function label(text: string, x: number, z: number, kind: '' | 'old' | 'head' = '', y = 0, follow?: THREE.Object3D) {
  const el = document.createElement('div'); el.className = 'lab ' + kind; el.textContent = text;
  $('labels').appendChild(el);
  labels.push({ el, x, y, z, old: kind === 'old', follow });
}
function place<T extends THREE.Object3D>(o: T, x: number, z: number, h = 0, y = 0): T { o.position.set(x, y, z); o.rotation.y = -h; scene.add(o); return o; }
const count = (n: number) => { triCount += n; };

// ------------------------------------------------------------------ the ground
const HX = 21, HZ = 13, RC = 2.5, RW = 3.4;                 // the ring road's middle line, its corner radius and its width
const IX = HX - RW / 2, IZ = HZ - RW / 2;                   // the plaza inside it
const POND = { x0: 12, x1: IX, z0: -IZ, z1: -4 };           // a corner of the plaza is water
{
  const g = new Build();
  const OX = HX + RW / 2, OZ = HZ + RW / 2;
  g.box(2 * OX + 6, 0.2, 2 * OZ + 6, 0, ROAD_Y - 0.1, 0, PAL.road);
  // the plaza, in two pieces round the pond, its sides a tone darker than its top
  const slab = (x0: number, x1: number, z0: number, z1: number, c: number = PAL.pavement) => { g.box(x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2, -0.15, (z0 + z1) / 2, c); };
  slab(-IX, POND.x0, -IZ, IZ); slab(POND.x0, IX, POND.z1, IZ);
  slab(POND.x0, IX, -IZ, -IZ + 0.4); slab(IX - 0.4, IX, -IZ + 0.4, POND.z1);     // the pond's far rims
  // outside the road: pavement, then the edge of the world
  for (const s of [-1, 1]) { g.box(2 * OX + 3, 0.3, 1.5, 0, -0.15, s * (OZ + 0.75), PAL.pavement); g.box(1.5, 0.3, 2 * OZ, s * (OX + 0.75), -0.15, 0, PAL.pavement); }
  // kerbs: a pale strip along every edge between pavement and road
  const K = 0.08, ky = 0.003;
  for (const s of [-1, 1]) {
    g.box(2 * IX, 0.006, K, 0, ky, s * (IZ - K / 2), PAL.kerb); g.box(K, 0.006, 2 * IZ - 2 * K, s * (IX - K / 2), ky, 0, PAL.kerb);
    g.box(2 * OX, 0.006, K, 0, ky, s * (OZ + K / 2), PAL.kerb); g.box(K, 0.006, 2 * OZ, s * (OX + K / 2), ky, 0, PAL.kerb);
  }
  // joints in the pavement, a block apart, faint
  for (let x = Math.ceil(-IX) + 1; x < IX; x++) { const z0 = x > POND.x0 ? POND.z1 : -IZ + 0.15; g.box(0.025, 0.004, IZ - 0.15 - z0, x, 0.002, (IZ - 0.15 + z0) / 2, PAL.pavementLine); }
  for (let z = Math.ceil(-IZ) + 1; z < IZ; z++) { const x1 = z < POND.z1 ? POND.x0 : IX - 0.15; g.box(x1 + IX - 0.15, 0.004, 0.025, (x1 - IX + 0.15) / 2, 0.0025, z, PAL.pavementLine); }
  // the road's paint: a broken middle line, and at two places a crossing behind a stop line
  const ry = ROAD_Y + 0.004;
  for (let x = -HX + RC + 0.5; x < HX - RC; x += 1.3) for (const s of [-1, 1]) g.box(0.6, 0.006, 0.07, x, ry, s * HZ, PAL.paint);
  for (let z = -HZ + RC + 0.5; z < HZ - RC; z += 1.3) for (const s of [-1, 1]) g.box(0.07, 0.006, 0.6, s * HX, ry, z, PAL.paint);
  // (the stop line is on the side the traffic comes from, across the lane it comes in: on the north road that is the west side and the inner lane, on the south road the east side)
  const crossing = (x: number, z: number) => { const north = z < 0; for (let k = -3; k <= 3; k++) g.box(0.9, 0.007, 0.26, x, ry + 0.001, z + k * 0.48, PAL.paint); g.box(0.12, 0.007, RW / 2 - 0.2, x + (north ? -0.75 : 0.75), ry + 0.001, z + (north ? RW / 4 : -RW / 4), PAL.paint); };
  crossing(-9, -HZ); crossing(8, HZ);
  // a turn arrow, covers, drains and patches of newer tarmac
  g.box(0.5, 0.007, 0.08, -3, ry + 0.001, HZ - 0.85, PAL.paint).box(0.26, 0.007, 0.08, -3.17, ry + 0.001, HZ - 0.78, PAL.paint, { ry: -0.7 }).box(0.26, 0.007, 0.08, -3.17, ry + 0.001, HZ - 0.92, PAL.paint, { ry: 0.7 }); // (an arrow pointing the way the lane runs: its barbs sweep back from the tip)
  for (const [x, z] of [[-14, -HZ + 0.7], [-2, -HZ - 0.8], [9, -HZ + 0.6], [HX - 0.7, -3], [HX + 0.8, 6], [3, HZ + 0.7], [-11, HZ - 0.8], [-HX + 0.6, 2]]) g.prism(8, 0.34, 0.008, x, ry + 0.001, z, PAL.cover).prism(8, 0.24, 0.009, x, ry + 0.002, z, 0x3a3d42);
  for (const [x, z] of [[-6, -IZ - 0.14], [5, IZ + 0.14], [IX + 0.14, -6], [-IX - 0.14, 5]]) g.box(0.3, 0.008, 0.16, x, ry + 0.001, z, PAL.cover);
  for (const [x, z, w, d, c] of [[-16, -HZ - 0.5, 1.8, 1.0, PAL.roadPatchDark], [4, -HZ + 0.4, 1.2, 1.4, PAL.roadPatchLight], [HX + 0.3, 2, 1.1, 2.2, PAL.roadPatchDark], [-4, HZ + 0.4, 2.4, 0.9, PAL.roadPatchLight], [-HX - 0.2, -5, 1.0, 1.6, PAL.roadPatchLight]]) g.box(w, 0.005, d, x, ry, z, c);
  g.box(0.9, 0.006, K, -15.6, ky + 0.002, IZ - K / 2, PAL.kerbYellow);
  const m = g.mesh(undefined, false); m.receiveShadow = true; scene.add(m); count(g.tris);
}
// water: deep, then two paler steps towards the shore, wet sand at the edge, a broken line of foam that
// washes in and out, and faint paler streaks that drift
{
  const w = POND, wy = WATER_Y, b = new Build(), cx = (w.x0 + w.x1) / 2 - 0.2, len = w.x1 - w.x0 - 0.4;
  b.box(w.x1 - w.x0, 0.02, w.z1 - w.z0, (w.x0 + w.x1) / 2, wy - 0.01, (w.z0 + w.z1) / 2, PAL.water);
  b.box(len, 0.004, 1.5, cx, wy - 0.006, w.z1 - 1.5, 0x276c98).box(len, 0.004, 0.75, cx, wy - 0.003, w.z1 - 1.12, 0x337da6);
  b.box(len, 0.3, 0.45, cx, -0.16, w.z1 - 0.225, PAL.sand);                                           // dry sand
  b.box(len, 0.004, 0.32, cx, wy, w.z1 - 0.6, 0xa8976c);                                              // wet sand at the waterline
  const m = b.mesh(undefined, false); m.receiveShadow = true; scene.add(m);
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.5, depthWrite: false });
  const foam: { m: THREE.Mesh; k: number }[] = [];
  for (let x = w.x0 + 0.1; x < w.x1 - 0.7;) { const l = rr(0.35, 1.1), f = new THREE.Mesh(new THREE.PlaneGeometry(l, rr(0.04, 0.075)).rotateX(-Math.PI / 2), foamMat); f.position.set(x + l / 2, wy + 0.004, 0); scene.add(f); foam.push({ m: f, k: R() * 6 }); x += l + rr(0.1, 0.5); }
  const bandMat = new THREE.MeshBasicMaterial({ color: 0x4d92b8, transparent: true, opacity: 0.22, depthWrite: false }), bands: THREE.Mesh[] = [];
  for (let k = 0; k < 5; k++) { const band = new THREE.Mesh(new THREE.PlaneGeometry(rr(1.2, 2.6), 0.07).rotateX(-Math.PI / 2), bandMat); band.position.set(rr(w.x0 + 1, w.x1 - 2), wy + 0.003, w.z0 + 0.9 + k * 0.95); scene.add(band); bands.push(band); }
  ticks.push((dt, t) => {
    for (const f of foam) f.m.position.z = w.z1 - 0.82 + Math.sin(t * 0.8 + f.k * 0.25) * 0.07 + Math.sin(f.k) * 0.03;
    for (const band of bands) { band.position.x += dt * 0.2; if (band.position.x > w.x1 - 2) band.position.x = w.x0 + 1.5; }
  });
  label('Water: shallows, wet sand, broken foam', 15.5, -5.2);
}

// ------------------------------------------------------------------ people, old and new
const LOOKS: Record<string, Look> = {
  player: { top: 0xffd23f, legs: 0x22252b, skin: PAL.skin[1], hair: PAL.hair[1], vest: true, weapon: 'pistol' },
  blue: { top: 0x3ec1d3, legs: 0x22252b, skin: PAL.skin[3], hair: PAL.hair[0], vest: true, weapon: 'smg' },
  officer: { top: 0x1f4fd8, legs: 0x141a24, skin: PAL.skin[2], hair: PAL.hair[0], hat: 'officer', hatCol: 0x16306e, weapon: 'pistol' },
  local: { top: 0xe74c3c, legs: 0x39424e, skin: PAL.skin[4], hair: PAL.hair[0] },
  office: { top: 0x2c3e50, legs: 0x1c2833, skin: PAL.skin[0], hair: PAL.hair[2], item: 'case' },
  tourist: { top: 0xff6b9d, legs: 0xe8d4b0, skin: PAL.skin[1], hair: PAL.hair[3], hat: 'sun', hatCol: 0xf5e6a3, item: 'camera', shortSleeves: true, shorts: true },
  builder: { top: 0xf39c12, legs: 0x3b3b3b, skin: PAL.skin[2], hair: PAL.hair[1], hat: 'hard', hatCol: 0xecf0f1 },
  old: { top: 0xdfe6e9, legs: 0x7f6a55, skin: PAL.skin[0], hair: PAL.hair[4] },
};
const figures: Figure[] = [];
/** Players who get a name and an arrow. */
const tagged: { f: Figure; name: string; color: number }[] = [];
const tag = (f: Figure, name: string) => { tagged.push({ f, name, color: f.look.top }); return f; };
function figure(look: Look, x: number, z: number, h = 0, ring = false): Figure {
  const f = new Figure(look);
  place(f.root, x, z, h);
  if (ring) f.root.add(ringMesh(look.top));
  figures.push(f); count(f.tris);
  return f;
}
function oldChar(kind: number, color: number, role: number | null, x: number, z: number, h = 0): THREE.Group {
  const g = models.makeChar({ kind, color, swat: false, ai: role === null ? null : { role, skin: 0xe8b796, towel: 0 } } as any);
  const sil = g.getObjectByName('sil'); if (sil) sil.visible = false;
  const gun = g.getObjectByName('gun'); if (gun) gun.visible = kind !== KIND_PED;
  place(g, x, z, h); olds.push(g);
  return g;
}
{
  // a row of five, each slowly turning on the spot so every side is seen, with today's version behind
  label('PEOPLE', -14, 3.2, 'head');
  const row: [string, string, number, number, number | null][] = [['Player', 'player', KIND_PLAYER, 0xffd23f, null], ['Officer', 'officer', KIND_COP, 0x1f4fd8, null], ['Local', 'local', KIND_PED, 0xe74c3c, 0], ['Office worker', 'office', KIND_PED, 0x2c3e50, 1], ['Tourist', 'tourist', KIND_PED, 0xff6b9d, 2]];
  row.forEach(([name, key, kind, col, role], i) => {
    const x = -17 + i * 1.5;
    const f = figure(LOOKS[key], x, 5.9, 0, key === 'player'), o = oldChar(kind, col, role, x, 4.5);
    if (key === 'player') tag(f, 'Sol');
    label(name, x, 6.5); if (i === 0) label("today's", x - 0.9, 4.4, 'old');
    ticks.push((_dt, t) => { const h = t * 0.5 + i; f.root.rotation.y = -h; o.rotation.y = -h; });
  });
  // three of the city's people going about, each at their own pace
  const walkers: [string, number, number][] = [['local', 1.3, 0], ['office', 1.75, 0], ['old', 0.8, 0.9], ['builder', 1.2, 0]];
  walkers.forEach(([key, pace, stoop], i) => {
    const f = figure(LOOKS[key], -17 + i * 3, 8.4 + (i % 2) * 0.7);
    let dir = i % 2 ? -1 : 1;
    f.s.stoop = stoop;
    ticks.push(dt => { const p = f.root.position; p.x += dir * pace * dt; if (p.x > -3) dir = -1; if (p.x < -18) dir = 1; f.root.rotation.y = dir > 0 ? 0 : Math.PI; f.s.speed = pace; });
  });
  label('Walking at their own pace: local, office worker, old-timer, builder', -11, 9.6);
}

// ------------------------------------------------------------------ the animation strip
/** A figure going round a circle, doing one thing after another. */
interface Act { name: string; note: string; dur: number; weapon?: Weapon; start?: (f: Figure) => void; run: (f: Figure, t: number, dt: number, c: Runner) => void }
interface Runner { f: Figure; cx: number; cz: number; r: number; a: number; y: number; act: number; t: number; fireT: number; speed: number }
const muzzleOf = (f: Figure, out = 0.5, up = 0.52) => { const h = -f.root.rotation.y, p = f.root.position; return { x: p.x + Math.cos(h) * out, y: p.y + up, z: p.z + Math.sin(h) * out, h }; };
function shoot(f: Figure, kind: 'pistol' | 'smg' | 'shotgun', reach = 5) {
  const m = muzzleOf(f, kind === 'pistol' ? 0.5 : 0.62);
  f.fire(); fx.muzzle(m.x, m.y, m.z, m.h, kind); fx.shell(m.x - Math.cos(m.h) * 0.2, m.y, m.z - Math.sin(m.h) * 0.2, m.h, kind === 'shotgun');
  const n = kind === 'shotgun' ? 6 : 1;
  for (let i = 0; i < n; i++) { const a = m.h + (kind === 'shotgun' ? rr(-0.2, 0.2) : rr(-0.02, 0.02)), d = kind === 'shotgun' ? reach * 0.6 : reach; fx.tracer(m.x, m.y, m.z, m.x + Math.cos(a) * d, m.y, m.z + Math.sin(a) * d, kind !== 'pistol'); }
}
const every = (c: Runner, dt: number, gap: number) => { c.fireT -= dt; if (c.fireT <= 0) { c.fireT += gap; return true; } return false; };
const ACTS: Act[] = [
  { name: 'Idle', note: 'breathing, a shift of weight, a look round', dur: 4, weapon: 'none', run: () => {} },
  { name: 'Walk', note: 'stride follows distance, so feet do not slide', dur: 4, weapon: 'none', run: (_f, _t, _dt, c) => { c.speed = 1.4; } },
  { name: 'Run', note: 'the normal pace, 3.2 blocks a second', dur: 4, weapon: 'none', run: (_f, _t, _dt, c) => { c.speed = 3.2; } },
  { name: 'Sprint', note: 'leaning in, arms pumping', dur: 3.5, weapon: 'none', run: (f, _t, _dt, c) => { c.speed = 4.5; f.s.sprint = true; } },
  { name: 'Jump and land', note: 'knees tuck, then a squash on landing', dur: 4, weapon: 'pistol', run: (f, t, _dt, c) => { c.speed = 3.2; const u = (t % 1.6) - 0.6; f.s.air = u > 0 && u < 0.62; c.y = f.s.air ? 4.9 * u - 7.9 * u * u : 0; } },
  { name: 'Roll', note: 'a tucked forward roll, 0.35 seconds', dur: 4, weapon: 'pistol', run: (f, t, _dt, c) => { const u = (t % 1.5) - 0.8; f.s.rollT = u > 0 && u < 0.35 ? 0.35 - u : 0; c.speed = f.s.rollT > 0 ? 8.5 : 3.2; } },
  { name: 'Pistol', note: 'aim, fire, the gun kicks', dur: 3.6, weapon: 'pistol', run: (f, _t, dt, c) => { if (every(c, dt, 0.3)) shoot(f, 'pistol'); } },
  { name: 'Reload pistol', note: 'gun tips down, hand to hip and back: 0.9 seconds', dur: 2.2, weapon: 'pistol', run: (f, t) => { const u = (t % 1.1) / 0.9; f.s.reload = u < 1 ? u : -1; } },
  { name: 'SMG on the run', note: 'legs run, chest and arms hold the aim', dur: 4, weapon: 'smg', run: (f, _t, dt, c) => { c.speed = 3.2; if (every(c, dt, 0.085)) shoot(f, 'smg'); } },
  { name: 'Reload SMG', note: '1.3 seconds', dur: 3, weapon: 'smg', run: (f, t) => { const u = (t % 1.5) / 1.3; f.s.reload = u < 1 ? u : -1; } },
  { name: 'Shotgun', note: 'a hard kick: the chest rocks back', dur: 3.6, weapon: 'shotgun', run: (f, _t, dt, c) => { if (every(c, dt, 0.85)) shoot(f, 'shotgun'); } },
  { name: 'Rocket launcher', note: 'carried on the shoulder', dur: 3, weapon: 'rocket', run: (f, _t, dt, c) => { if (every(c, dt, 1.4)) { const m = muzzleOf(f, 0.5, 0.6); f.fire(); fx.muzzle(m.x, m.y, m.z, m.h, 'rocket'); } } },
  { name: 'Ready to throw, and throw', note: 'arm cocked back, then whipped over', dur: 5, weapon: 'molotov', run: (f, t) => { const u = t % 2.5; f.s.throwReady = u > 0.3 && u < 1.6; if (u >= 1.6 && u < 1.63) f.throwNow(); } },
  { name: 'Hit', note: 'the chest snaps away from the shot; a white flash', dur: 3, weapon: 'pistol', run: (f, _t, dt, c) => { if (every(c, dt, 0.7)) { const a = rr(-3.1, 3.1), p = f.root.position; f.flinch(a); const h = -f.root.rotation.y + a; fx.hitPerson(p.x, 0.5, p.z, -Math.cos(h), -Math.sin(h)); } } },
  { name: 'Knocked down, and up again', note: 'thrown the way they were pushed, then up through a crouch', dur: 4.2, weapon: 'pistol', run: (f, t) => { const u = t % 2.1; f.s.downA = t < 2.1 ? Math.PI : 0.4; f.s.down = u < 0.3 ? 0 : u < 0.5 ? (u - 0.3) / 0.2 : u < 1.4 ? 1 : u < 1.8 ? 1 - (u - 1.4) / 0.4 : 0; } },
  { name: 'Death: on the back', note: 'falls the way the last blow went', dur: 2.6, weapon: 'pistol', run: (f, t) => { f.s.dead = t > 0.5; f.s.deadPose = 0; f.s.downA = Math.PI; } },
  { name: 'Death: on the front', note: '', dur: 2.6, weapon: 'pistol', run: (f, t) => { f.s.dead = t > 0.5; f.s.deadPose = 1; f.s.downA = 0.3; } },
  { name: 'Death: curled', note: '', dur: 2.6, weapon: 'pistol', run: (f, t) => { f.s.dead = t > 0.5; f.s.deadPose = 2; f.s.downA = -1.8; } },
  { name: 'Cower', note: 'a frightened pedestrian', dur: 3, weapon: 'none', run: f => { f.s.cower = true; } },
  { name: 'Flee', note: 'arms up, looking back', dur: 3.5, weapon: 'none', run: (f, _t, _dt, c) => { c.speed = 4.2; f.s.sprint = true; f.s.flee = true; } },
];
const strip: Runner = { f: tag(figure(LOOKS.player, -3, 5, 0, true), 'Rook'), cx: -5, cz: 5, r: 2, a: 0, y: 0, act: 0, t: 0, fireT: 0, speed: 0 };
let holdAct = -1;
{
  label('ANIMATION', -5, 1.9, 'head');
  const sel = $('anim') as HTMLSelectElement;
  sel.innerHTML = '<option value="-1">Play them all in turn</option>' + ACTS.map((a, i) => `<option value="${i}">${a.name}</option>`).join('');
  sel.onchange = () => { holdAct = +sel.value; if (holdAct >= 0) { strip.act = holdAct; strip.t = 0; begin(); } };
  const begin = () => { const c = strip, a = ACTS[c.act]; c.f.s = blankState(); c.f.setWeapon(a.weapon ?? 'pistol'); c.fireT = 0.4; c.y = 0; $('now').innerHTML = `${a.name}<small>${a.note || '&nbsp;'}</small>`; };
  begin();
  ticks.push(dt => {
    const c = strip, a = ACTS[c.act];
    c.t += dt; c.speed = 0;
    if (c.t >= a.dur) { c.t = 0; if (holdAct < 0) c.act = (c.act + 1) % ACTS.length; begin(); return; }
    a.run(c.f, c.t, dt, c);
    c.a += (c.speed / c.r) * dt;
    c.f.root.position.set(c.cx + Math.cos(c.a) * c.r, c.y, c.cz + Math.sin(c.a) * c.r);
    c.f.root.rotation.y = -(c.a + Math.PI / 2);
    c.f.s.speed = c.speed;
  });
}
{
  // running a circle while aiming at one spot: the legs go forwards, sideways and backwards under a steady aim
  const f = tag(figure(LOOKS.blue, 2.4, 5.5, 0, true), 'Mako'), T = { x: 1, z: 1.2 };
  const post = new Build().box(0.08, 0.9, 0.08, 0, 0.45, 0, PAL.iron).box(0.06, 0.5, 0.5, 0, 0.95, 0, 0xf2f2f2).box(0.07, 0.2, 0.2, 0, 0.95, 0, 0xd22b2b);
  place(post.mesh(), T.x, T.z, Math.PI / 2); count(post.tris);
  label('Legs under an aim: running a circle, aiming at the target', 1, 7.6);
  let a = 0, fireT = 0;
  ticks.push(dt => {
    const sp = 3.2, r = 1.4; a += (sp / r) * dt;
    const x = 1 + Math.cos(a) * r, z = 5.5 + Math.sin(a) * r, vh = a + Math.PI / 2, h = Math.atan2(T.z - z, T.x - x);
    f.root.position.set(x, 0, z); f.root.rotation.y = -h;
    f.s.speed = sp; f.s.moveA = angDiff(vh, h);
    fireT -= dt;
    if (fireT <= 0) { fireT = 0.17; const m = muzzleOf(f, 0.62); f.fire(); fx.muzzle(m.x, m.y, m.z, m.h, 'smg'); fx.tracer(m.x, m.y, m.z, T.x, 0.95, T.z, true, () => fx.hitWall(T.x, 0.95, T.z + 0.05, 0, 1, 0xf2f2f2)); }
  });
}
// a swimmer in the pond
{
  const f = tag(figure({ ...LOOKS.player, top: 0xff5e5b, weapon: 'none' }, 14, -8), 'Vex');
  let dir = 1, strokeT = 0;
  ticks.push(dt => {
    const p = f.root.position; p.x += dir * 1.4 * dt; p.y = WATER_Y;
    if (p.x > 18) dir = -1; if (p.x < 13.5) dir = 1;
    f.root.rotation.y = dir > 0 ? 0 : Math.PI; f.s.swim = true; f.s.speed = 1.4;
    strokeT -= dt; if (strokeT <= 0) { strokeT = 0.83; fx.ripple(p.x, WATER_Y + 0.01, p.z, 0.7); }
  });
  label('Swimming', 15.5, -8.8);
}

// ------------------------------------------------------------------ vehicles
const PAINT: Record<string, number> = { compact: 0x27ae60, sedan: 0xc0392b, taxi: 0xf1c40f, cop: 0x1b2631, sports: 0xe74c3c, van: 0xecf0f1, muscle: 0x1f618d, pickup: 0xd35400, bus: 0x2e86c1, truck: 0x784212 };
const OLD_TYPE: Record<string, number> = { compact: 0, sedan: 1, taxi: 2, sports: 3, muscle: 4, pickup: 5, van: 6, bus: 7, truck: 8, cop: 9 };
const STILL: CarDrive = { speed: 0, steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false };
const cars: CarArt[] = [];
function car(key: string, x: number, z: number, h: number, y = 0): CarArt { const c = new CarArt(SPECS[key], PAINT[key]); place(c.group, x, z, h, y); cars.push(c); count(c.tris); return c; }
function oldCar(key: string, x: number, z: number, h: number, y = 0): THREE.Group {
  const g = models.makeCar({ type: OLD_TYPE[key], color: PAINT[key] } as any);
  place(g, x, z, h, y); olds.push(g); return g;
}
{
  label('VEHICLES', 11, 2.6, 'head');
  const keys = ['compact', 'sedan', 'taxi', 'cop', 'sports', 'van'];
  keys.forEach((k, i) => {
    const x = 5.6 + i * 2.25, c = car(k, x, 5.6, 0);
    oldCar(k, x, 3.9, 0);
    label(SPECS[k].name, x, 6.3);
    // parked, but the front wheels turn from lock to lock and the brake lights come on, to show them
    ticks.push((dt, t) => c.update(dt, { ...STILL, steer: Math.sin(t * 1.2 + i), brake: Math.sin(t * 0.8 + i) > 0.6, siren: k === 'cop' }));
  });
  label("today's", 4.2, 3.9, 'old');
  // the bike
  const bike = new BikeArt(0xc0392b, { top: 0x2c3e50, legs: 0x22252b, skin: PAL.skin[1], hair: PAL.hair[0], hat: 'helmet', hatCol: 0x1c1c1c }); place(bike.group, 17.6, 7.9, 0); count(bike.tris);
  const ob = models.makeCar({ type: 12, color: 0xc0392b } as any); place(ob, 15.6, 7.9, 0); olds.push(ob);
  const rider = ob.getObjectByName('rider'); if (rider) rider.visible = true;
  ticks.push((dt, t) => bike.update(dt, { ...STILL, steer: Math.sin(t * 1.2), night: night() }));
  label('Motorbike', 17.6, 8.5); label("today's", 15.6, 8.5, 'old');
}
// the ring road: new and old driving round, braking into the corners
const ringLen = 4 * (HX - RC) + 4 * (HZ - RC) + 2 * Math.PI * RC;
function ringAt(s: number, off: number, out: { x: number; z: number; h: number; k: number }) {
  const a = HX - RC, b = HZ - RC, arc = (Math.PI * RC) / 2, seg = [2 * a, arc, 2 * b, arc, 2 * a, arc, 2 * b, arc];
  s = ((s % ringLen) + ringLen) % ringLen;
  let i = 0; while (s > seg[i]) { s -= seg[i]; i++; }
  let x = 0, z = 0, h = 0, k = 0;
  if (i % 2 === 0) {
    const q = i / 2; h = q * Math.PI / 2;
    const sx = [-a, HX, a, -HX][q], sz = [-HZ, -b, HZ, b][q];
    x = sx + Math.cos(h) * s; z = sz + Math.sin(h) * s;
  } else {
    const q = (i - 1) / 2, cx = [a, a, -a, -a][q], cz = [-b, b, b, -b][q], f = -Math.PI / 2 + q * Math.PI / 2 + s / RC;
    x = cx + Math.cos(f) * RC; z = cz + Math.sin(f) * RC; h = f + Math.PI / 2; k = 1 / RC;
  }
  out.x = x - Math.sin(h) * off; out.z = z + Math.cos(h) * off; out.h = h; out.k = k;
}
{
  const P = { x: 0, z: 0, h: 0, k: 0 }, A = { x: 0, z: 0, h: 0, k: 0 };
  const list: [string, boolean][] = [['sedan', true], ['sedan', false], ['taxi', true], ['bus', true], ['cop', true], ['cop', false], ['van', true], ['truck', true], ['sports', true], ['taxi', false], ['pickup', true], ['muscle', true], ['compact', true]];
  list.forEach(([key, isNew], i) => {
    let s = (i / list.length) * ringLen, v = 6;
    const art = isNew ? car(key, 0, 0, 0) : null, g = art ? art.group : oldCar(key, 0, 0, 0);
    if (key === 'cop' && isNew) ui.follow = g;
    const top = key === 'sports' || key === 'muscle' ? 9.5 : key === 'van' ? 6.5 : key === 'bus' || key === 'truck' ? 5.5 : 7.5;
    ticks.push(dt => {
      ringAt(s + 5, 0.8, A); ringAt(s + 1.6, 0.8, P);
      const want = A.k || P.k ? 3.4 : top, dv = clamp(want - v, -9 * dt, 4.5 * dt), acc = dv / Math.max(dt, 1e-4);
      v += dv; s += v * dt;
      ringAt(s, 0.8, P);
      g.position.set(P.x, ROAD_Y, P.z); g.rotation.y = -P.h;
      if (art) art.update(dt, { speed: v, steer: P.k * 1.6, accel: acc, lat: v * v * P.k, brake: acc < -2, night: night(), siren: key === 'cop' });
    });
  });
  label('The ring road: new and old cars drive round, braking into corners. Look from driving height.', 0, HZ + 2.2);
}
// the car park: every vehicle made so far, in the game's own order, each with today's version behind it
{
  const CX = 0, Z0 = 16.2, PER = 8, PITCH = 3.7, DEPTH = Math.ceil(VEHICLES.length / PER) * 5.2 + 1.4, g = new Build();
  g.box(PER * PITCH + 3, 0.3, DEPTH, CX, -0.15, Z0 + DEPTH / 2, 0x4a4c52);
  label('CAR PARK: every vehicle in the game', CX, Z0 + 0.5, 'head');
  VEHICLES.forEach((v, i) => {
    const row = Math.floor(i / PER), col = i % PER, x = CX + (col - (PER - 1) / 2) * PITCH, zo = Z0 + 2 + row * 5.2, zn = zo + 2.3;
    for (const s of [-1, 1]) g.box(0.05, 0.006, 4.6, x + s * PITCH / 2, 0.004, zo + 1.2, PAL.paint);
    const art = v.make(v.color); place(art.group, x, zn, 0); count(art.tris);
    const old = models.makeCar({ type: v.type, color: v.color } as any); place(old, x, zo, 0); olds.push(old);
    const rider = old.getObjectByName('rider') ?? old.getObjectByName('driver'); if (rider) rider.visible = true;
    label(v.name, x, zn + 0.85); if (col === 0) label("today's", x - 1.6, zo, 'old');
    ticks.push((dt, t) => art.update(dt, { ...STILL, steer: Math.sin(t * 1.2 + i), brake: Math.sin(t * 0.8 + i) > 0.6, siren: true, night: night() && i % 2 === 0, turret: Math.sin(t * 0.5) * 1.2, rotor: 1 }));
    const or = old.getObjectByName('rotor'), ot = old.getObjectByName('trotor'), tur = old.getObjectByName('turret');
    if (or || tur) ticks.push((dt, t) => { if (or) or.rotation.y += dt * 34; if (ot) ot.rotation.z += dt * 50; if (tur) tur.rotation.y = -Math.sin(t * 0.5) * 1.2; });
  });
  const m = g.mesh(undefined, false); m.receiveShadow = true; scene.add(m); count(g.tris);
}
// the streets of buildings: every kind in every style it comes in, some twice from different seeds. The tall kinds
// stand along the far side of a road and the low kinds along the near side, so that none hides another.
/** Seeds that show a kind's styles in turn: the style is the seed's remainder by how many styles there are. */
const buildingSeeds = (k: BuildingKind, n: number) => { const st = STYLES[k].length, base = st * (3 + BUILDING_KINDS.indexOf(k) * 5); return Array.from({ length: n }, (_, i) => base + i + Math.floor(i / st) * st * 7); };
{
  const Z0 = -(HZ + RW / 2 + 1.5), g = new Build();
  const rows: [BuildingKind, number][][] = [[['shops', 2], ['diner', 2], ['warehouse', 2], ['house', 3], ['villa', 2]], [['office', 3], ['flats', 2], ['tenement', 4], ['townhouse', 4]]];
  const frontZ = [Z0 - 3.2, Z0 - 13.5];
  g.box(70, 0.3, 26, 0, -0.15, Z0 - 13, PAL.pavement).box(70, 0.01, 3.2, 0, 0.004, Z0 - 10.6, PAL.road);
  for (let x = -34; x < 34; x += 1.3) g.box(0.6, 0.012, 0.07, x, 0.006, Z0 - 10.6, PAL.paint);
  rows.forEach((row, ri) => {
    const list = row.flatMap(([k, n]) => buildingSeeds(k, n).map(seed => ({ k, art: makeBuilding(k, seed) })));
    const total = list.reduce((n, e) => n + e.art.w + 0.7, 0);
    let x = -total / 2;
    for (const { k, art } of list) {
      // (terraced kinds stand wall to wall)
      const gap = k === 'tenement' || k === 'townhouse' ? 0 : 0.35;
      x += art.w / 2 + gap;
      place(art.group, x, frontZ[ri] - art.d / 2); count(art.tris); nightOnly.push(art.lit);
      label(BUILDING_NAMES[k] + ': ' + art.style, x, frontZ[ri] + (ri ? 0.5 : 2.3));
      x += art.w / 2 + gap;
    }
  });
  const gm = g.mesh(undefined, false); gm.receiveShadow = true; scene.add(gm);
  label('BUILDINGS: nine kinds, each in every style it comes in', 0, Z0 - 0.6, 'head');
}
// one sedan that goes through the four stages of damage
let damageCar: CarArt;
{
  const c = damageCar = car('sedan', 9.5, 0.9, 0);
  c.color = 0x2980b9; c.setDamage(0);
  const names = ['Sound', 'Dented', 'Failing', 'Wreck'];
  const el = document.createElement('div'); el.className = 'lab'; $('labels').appendChild(el);
  labels.push({ el, x: 9.5, y: 0, z: 1.7, old: false });
  let t = 0, stage = -1;
  ticks.push(dt => {
    t += dt;
    const st = Math.floor(t / 4) % 4;
    if (st !== stage) { stage = st; c.setDamage(st); el.textContent = 'Damage: ' + names[st]; if (st === 3) { fx.explosion(9.5, 0.2, 0.9, 1.6); c.bump(1.2); } }
    c.update(dt, STILL);
    const bx = 9.5 + 0.55, bz = 0.9;
    if (st === 2) { fx.smoke(bx, 0.5, bz, dt, { dark: t % 4 > 2, rate: 7 }); if (t % 4 > 2) fx.fire(bx, 0.42, bz, 0.12, dt * 0.5); }
    if (st === 3) { if (t % 4 < 2.5) fx.fire(9.5, 0.3, 0.9, 0.45, dt); else fx.smoke(9.5, 0.5, 0.9, dt, { dark: true, rate: 2, size: 0.18 }); }
  });
}

let buildingItem: (() => THREE.Object3D) | null = null;
// ------------------------------------------------------------------ the street: a building, and props
{
  label('STREET', -12, -9.6, 'head');
  // ---- the new building: a ground floor a tone darker, a door, a shop window under an awning, windows by floor, a rim, and things on the roof
  const bx = -14.5, bz = -6.5, W = 5, D = 4, H = 3, wall = 0xa8553f, b = new Build(), lit = new Build();
  const dark = new THREE.Color(wall).multiplyScalar(0.78).getHex(), rim = new THREE.Color(wall).multiplyScalar(1.18).getHex();
  b.box(W - 0.02, H, D - 0.02, bx, H / 2, bz, wall); for (const sz of [-1, 1]) { bricks(b, W, H - 1, 0.02, wall, bx, 1, bz + sz * (D / 2 - 0.01), false, 0.25, 0.62); bricks(b, D - 0.04, H - 1, 0.02, wall, bx + sz * (W / 2 - 0.01), 1, bz, true, 0.25, 0.62); }
  b.box(W + 0.03, 1, D + 0.03, bx, 0.5, bz, dark).box(W + 0.06, 0.05, D + 0.06, bx, 1.02, bz, rim);
  b.box(W - 0.3, 0.02, D - 0.3, bx, H + 0.01, bz, 0x7d7a73);                                       // gravel: a roof that can be stood on
  for (const s of [-1, 1]) { b.box(W, 0.2, 0.15, bx, H + 0.1, bz + s * (D / 2 - 0.075), rim); b.box(0.15, 0.2, D - 0.3, bx + s * (W / 2 - 0.075), H + 0.1, bz, rim); }
  const front = bz + D / 2;
  b.box(0.55, 0.85, 0.05, bx - 1.7, 0.425, front + 0.02, 0x2a190e).box(0.65, 0.06, 0.07, bx - 1.7, 0.88, front + 0.03, rim);          // door
  b.box(2.2, 0.62, 0.05, bx + 0.6, 0.5, front + 0.02, 0x2c3f55).box(2.2, 0.2, 0.05, bx + 0.6, 0.71, front + 0.024, 0x5d7c9c).box(2.3, 0.07, 0.08, bx + 0.6, 0.16, front + 0.03, rim);
  b.box(2.5, 0.04, 0.6, bx + 0.6, 0.98, front + 0.28, PAL.awning[0], { rx: 0.32 });
  for (let k = 0; k < 5; k++) b.box(0.25, 0.045, 0.61, bx + 0.6 - 1 + k * 0.5, 0.981, front + 0.28, PAL.awning[4], { rx: 0.32 });
  const win = (x: number, y: number, z: number, side: boolean, on: boolean) => {
    const sx = side ? 0.04 : 0.5, sz = side ? 0.5 : 0.04;
    b.box(sx, 0.56, sz, x, y, z, 0x2c3f55).box(side ? 0.041 : 0.5, 0.17, side ? 0.5 : 0.041, x, y + 0.195, z, 0x5d7c9c).box(side ? 0.07 : 0.6, 0.05, side ? 0.6 : 0.07, x, y - 0.3, z, rim);
    if (on) lit.box(side ? 0.05 : 0.5, 0.56, side ? 0.5 : 0.05, x, y, z, PAL.windowLit);
  };
  for (let f = 1; f < 3; f++) {
    for (let k = 0; k < 4; k++) { win(bx - 1.8 + k * 1.2, f + 0.5, front + 0.015, false, (f * 3 + k) % 3 === 0); win(bx - 1.8 + k * 1.2, f + 0.5, bz - D / 2 - 0.015, false, (f + k) % 3 === 0); }
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) win(bx + s * (W / 2 + 0.015), f + 0.5, bz - 1.2 + k * 1.2, true, (f + k + s) % 3 === 0);
  }
  // on the roof: an air unit, a vent, a water tank on legs, a skylight, and the hut the stairs come up in
  b.box(0.7, 0.4, 0.5, bx - 1.5, H + 0.22, bz - 1, 0x9aa7ad).box(0.5, 0.02, 0.34, bx - 1.5, H + 0.43, bz - 1, 0x2b2f33).prism(6, 0.16, 0.5, bx - 0.4, H + 0.27, bz - 1.3, 0x6f7b85);
  b.prism(8, 0.7, 0.6, bx + 1.5, H + 0.75, bz - 0.9, 0x6f5a3a).prism(8, 0.74, 0.05, bx + 1.5, H + 1.07, bz - 0.9, 0x5a4830, { tx: 0.3, tz: 0.3 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, 0.45, 0.06, bx + 1.5 + sx * 0.24, H + 0.24, bz - 0.9 + sz * 0.24, 0x2b2f33);
  b.box(0.9, 0.06, 0.6, bx - 0.2, H + 0.05, bz + 0.9, 0x9fd3e6).box(0.96, 0.04, 0.66, bx - 0.2, H + 0.03, bz + 0.9, rim);
  b.box(0.9, 0.8, 0.9, bx + 1.6, H + 0.42, bz + 0.9, dark).box(0.95, 0.05, 0.95, bx + 1.6, H + 0.84, bz + 0.9, rim).box(0.04, 0.6, 0.4, bx + 1.13, H + 0.32, bz + 0.9, 0x2a190e);
  const bm = b.mesh(); bm.receiveShadow = true; scene.add(bm); count(b.tris);
  buildingItem = () => { const g = new THREE.Group(), m = bm.clone(); m.position.set(-bx, 0, -bz); g.add(m); return g; };
  const lm = new THREE.Mesh(lit.geometry(), new THREE.MeshBasicMaterial({ color: PAL.windowLit })); scene.add(lm); nightOnly.push(lm);
  label('Building: ground floor, door, awning, windows, roof', bx, front + 0.9);
  // ---- today's: a plain box, a darker top, a pale rim, one window pattern
  const ox = -8.5, o = new Build(), ow = 0x7d8a99;
  o.box(4, 3, 4, ox, 1.5, bz, ow).box(3.7, 0.02, 3.7, ox, 3.01, bz, new THREE.Color(ow).multiplyScalar(0.62).getHex());
  for (const s of [-1, 1]) { o.box(4, 0.12, 0.15, ox, 3.06, bz + s * 1.925, 0xb8bec4); o.box(0.15, 0.12, 3.7, ox + s * 1.925, 3.06, bz, 0xb8bec4); }
  for (let f = 0; f < 3; f++) for (let k = 0; k < 8; k++) { o.box(0.25, 0.47, 0.02, ox - 1.75 + k * 0.5, f + 0.52, bz + 2.005, 0x2c3f55); o.box(0.02, 0.47, 0.25, ox + 2.005, f + 0.52, bz - 1.75 + k * 0.5, 0x2c3f55); }
  const om = o.mesh(); scene.add(om); olds.push(om);
  label("today's (near enough)", ox, front + 0.9, 'old');
}
// props: new in front, today's behind; a button knocks each of the new ones over
interface LabProp { kind: PropKind; art: PropArt; x: number; z: number; t: number; pool?: THREE.Mesh }
const props: LabProp[] = [];
{
  const OLD: Record<PropKind, number> = { lamp: 0, bin: 2, bench: 3, hydrant: 4, bollard: 6, fuel: 9, cone: 11, crate: 7 };
  const TOP: Record<number, [number, number, number, number, number, number] | null> = { 0: [0.5, 0.07, 0.16, 2.2, 0xfff2c0, 0.22], 2: [0.42, 0.06, 0.42, 0.5, 0x1d3a26, 0], 3: [0.92, 0.3, 0.07, 0.42, 0x6a4c2c, 0], 4: [0.34, 0.1, 0.12, 0.32, 0xe0e0e0, 0], 6: [0.24, 0.08, 0.24, 0.45, 0x222222, 0], 9: [0.47, 0.12, 0.47, 0.4, 0xf1c40f, 0], 11: [0.36, 0.05, 0.36, 0.025, 0xff7a1a, 0], 7: null };
  const names: Record<PropKind, string> = { lamp: 'Lamp post', bin: 'Bin', bench: 'Bench', hydrant: 'Hydrant', bollard: 'Bollard', fuel: 'Fuel barrel', cone: 'Cone', crate: 'Crate' };
  (['lamp', 'bin', 'bench', 'hydrant', 'bollard', 'fuel', 'cone', 'crate'] as PropKind[]).forEach((kind, i) => {
    const x = -17.2 + i * 1.4, z = -2.2, art = makeProp(kind);
    place(art.group, x, z, kind === 'lamp' ? Math.PI / 2 : kind === 'bench' ? 0 : 0); count(art.tris);
    const p: LabProp = { kind, art, x, z, t: -1 };
    if (art.glow) {
      lampHeads.push(art.glow);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6b5a35, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      pool.position.set(x, 0.015, z + 0.33); scene.add(pool); nightOnly.push(pool); p.pool = pool;
    }
    props.push(p); label(names[kind], x, z + 0.6);
    const d = PROPS[OLD[kind]], top = TOP[OLD[kind]], ob = new Build();
    ob.box(d.box[0], d.box[1], d.box[2], 0, d.box[1] / 2, 0, d.color);
    if (top) ob.box(top[0], top[1], top[2], top[5], top[3], OLD[kind] === 3 ? 0.15 : 0, top[4]);
    const om = place(ob.mesh(), x, z - 1.3, kind === 'lamp' ? Math.PI / 2 : 0); olds.push(om);
  });
  label("today's", -18.3, -3.5, 'old');
  // what each does when it is hit
  const knock = (p: LabProp) => {
    if (p.t >= 0) return;
    p.t = 0;
    const { x, z } = p, g = p.art.group;
    const planks = (n: number, c: number, y: number) => { for (let i = 0; i < n; i++) fx.chunk(x + rr(-0.2, 0.2), y, z + rr(-0.1, 0.1), rr(-2.5, 2.5), rr(2, 4.5), rr(-2.5, 2.5), { size: [rr(0.3, 0.5), 0.04, 0.12], color: c, life: 5 }); };
    switch (p.kind) {
      case 'lamp': fx.sparks(x, 2.1, z + 0.33, 12, 0, 0, 2); fx.flash(x, 2.1, z + 0.33, 0.3, 0.06, 0xfff4d0); if (p.pool) p.pool.visible = false; (p.art.glow!.material as THREE.MeshBasicMaterial).color.setHex(0x2b2f33); break;
      case 'bin': for (let i = 0; i < 8; i++) fx.chunk(x + 0.3, 0.3, z, rr(0.5, 3), rr(1, 3), rr(-1.5, 1.5), { size: [rr(0.05, 0.1), 0.03, rr(0.05, 0.1)], color: [0xf5f1e6, 0xd9d4bd, 0x9fd3e6, 0xcfc8b8][i % 4], life: 6 }); break;
      case 'bench': g.visible = false; planks(5, 0x7a5a36, 0.3); fx.puff(x, 0.3, z, { life: 0.5, size: 0.3, ramp: [0xbfb5a2, 0xbfb5a2], vy: 0.6 }); break;
      case 'crate': g.visible = false; planks(7, 0x9b7a4c, 0.35); fx.puff(x, 0.3, z, { life: 0.5, size: 0.35, ramp: [0xbfb5a2, 0xbfb5a2], vy: 0.6 }); break;
      case 'hydrant': p.art.mesh.visible = false; fx.chunk(x, 0.3, z, 2.5, 3.5, 1, { size: [0.18, 0.34, 0.18], color: 0xc0392b, life: 6 }); fx.scorch(x, 0, z, 1.2, 0x3a4048, 14, 0.4); break;
      case 'bollard': fx.sparks(x - 0.12, 0.3, z, 9, -1, 0, 3); fx.puff(x - 0.15, 0.2, z, { life: 0.4, size: 0.2, ramp: [0xb5ab98, 0xb5ab98], vx: -0.8, vy: 0.5 }); break;
      case 'fuel': g.visible = false; fx.explosion(x, 0.1, z, 2); fx.later(0.15, () => fx.explosion(x + 0.2, 0.1, z + 0.1, 1.2)); break;
      case 'cone': break;
    }
  };
  ticks.push(dt => {
    for (const p of props) {
      if (p.t < 0) continue;
      p.t += dt;
      const g = p.art.group, k = clamp(p.t / 0.35, 0, 1), fall = 1 - (1 - k) * (1 - k);
      if (p.kind === 'lamp') g.rotation.x = -fall * (Math.PI / 2 - 0.03);
      if (p.kind === 'bin') g.rotation.z = -fall * (Math.PI / 2), g.position.y = fall * 0.17;
      if (p.kind === 'cone') { const u = clamp(p.t / 0.7, 0, 1); g.rotation.z = -u * Math.PI * 2.5; g.position.set(p.x + u * 1.4, Math.sin(u * Math.PI) * 0.6 + (u >= 1 ? 0.1 : 0), p.z); }
      if (p.kind === 'hydrant' && p.t < 6) fx.jet(p.x, 0.1, p.z, dt);
      if (p.t > 8) { p.t = -1; g.rotation.set(0, g.rotation.y, 0); g.position.set(p.x, 0, p.z); g.visible = true; p.art.mesh.visible = true; if (p.pool) p.pool.visible = true; if (p.art.glow) (p.art.glow.material as THREE.MeshBasicMaterial).color.setHex(night() ? PAL.lampGlow : 0xd9d4bd); }
    }
  });
  const pb = $('propb');
  const all = document.createElement('button'); all.textContent = 'Knock every prop over'; all.onclick = () => props.forEach((p, i) => fx.later(i * 0.25, () => knock(p))); pb.appendChild(all);
}
// fences, all low enough to jump, and somebody jumping each in turn
{
  const kinds: [FenceKind | 'old', string][] = [['picket', 'Picket fence'], ['rail', 'Iron railing'], ['wall', 'Low wall'], ['mesh', 'Wire fence'], ['old', "today's rail"]];
  const FZ = 1.6, way: [number, number][] = [];
  kinds.forEach(([k, name], i) => {
    const x = -17 + i * 2.1;
    if (k === 'old') { const o = place(new Build().box(1.7, FENCE_H, 0.16, 0, FENCE_H / 2, 0, 0xb8bec4).mesh(), x, FZ); olds.push(o); label(name, x, FZ + 0.35, 'old'); }
    else { const f = makeFence(k, 1.7); place(f.group, x, FZ); count(f.tris); label(name, x, FZ + 0.35); }
    // over it one way, along to the next, and over that the other way
    if (i % 2) way.push([x, FZ + 1.45], [x, FZ - 1.45]); else way.push([x, FZ - 1.45], [x, FZ + 1.45]);
  });
  label('Fences half a block high: a jump clears them', -12.8, 0);
  const f = tag(figure({ ...LOOKS.player, top: 0x7bd389, weapon: 'smg' }, way[0][0], way[0][1], 0, true), 'Pip');
  let air = -1, wi = 1, head = Math.PI / 2;
  ticks.push(dt => {
    const p = f.root.position, sp = 3.2, [tx, tz] = way[wi], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < sp * dt) { p.x = tx; p.z = tz; wi++; if (wi >= way.length) { wi = 1; p.x = way[0][0]; p.z = way[0][1]; } }
    else { p.x += (dx / d) * sp * dt; p.z += (dz / d) * sp * dt; head += angDiff(Math.atan2(dz, dx), head) * Math.min(1, dt * 14); }
    // (the game's own jump: up at 4.9, falling at 15, so it peaks 0.8 up and lasts 0.65 seconds)
    const toFence = Math.abs(p.z - FZ), nearing = Math.abs(dx) < 0.01 && Math.sign(dz) === Math.sign(FZ - p.z);
    if (air < 0 && nearing && toFence > 0.95 && toFence < 1.12) air = 0;
    if (air >= 0) { air += dt; p.y = Math.max(0, 4.9 * air - 7.5 * air * air); if (air > 0.3 && p.y <= 0) air = -1; } else p.y = 0;
    f.s.air = air >= 0; f.s.speed = sp; f.root.rotation.y = -head;
  });
}
// trees
{
  const sway: { top: THREE.Object3D; k: number }[] = [];
  for (const [kind, x, z] of [['round', 13.4, -2.4], ['palm', 16.6, -2.2], ['round', 18.2, -0.6]] as ['round' | 'palm', number, number][]) { const t = makeTree(kind); place(t.group, x, z, x); count(t.tris); sway.push({ top: t.top, k: x }); }
  const og = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.18), new THREE.MeshLambertMaterial({ color: 0x5b3a1e })); trunk.position.y = 0.3;
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.0, 6), new THREE.MeshLambertMaterial({ color: 0x2f6b2a })); leaf.position.y = 1.05;
  trunk.castShadow = leaf.castShadow = true; og.add(trunk, leaf); place(og, 14.9, -1); olds.push(og);
  ticks.push((_dt, t) => { for (const s of sway) { s.top.rotation.z = Math.sin(t * 0.9 + s.k) * 1.5 * DEG; s.top.rotation.x = Math.sin(t * 0.7 + s.k * 2) * 1.2 * DEG; } });
  label('NATURE', 15.5, -0.2, 'head'); label('Round tree', 13.4, -1.6); label('Palm', 16.6, -1.4); label("today's", 14.9, -0.5, 'old');
}

// ------------------------------------------------------------------ effects
{
  label('EFFECTS', 3, -10.4, 'head');
  const shooter = tag(figure({ ...LOOKS.player, top: 0xc77dff }, 0, -5, 0, true), 'Juno');
  // a wall, a car and a person to shoot at
  const wb = new Build(); bricks(wb, 3, 1.6, 0.3, 0xb9704f, 6.5, 0, -7.8, true); wb.box(0.36, 0.08, 3.06, 6.5, 1.63, -7.8, 0x9c8f86);
  const wm = wb.mesh(); wm.receiveShadow = true; scene.add(wm); count(wb.tris);
  const target = car('sedan', 6, -5, -Math.PI / 2); target.color = 0x2980b9; target.setDamage(0);
  ticks.push(dt => target.update(dt, STILL));
  const victim = figure(LOOKS.local, 5, -2.6, Math.PI);
  let hits = 0;
  const aimAt = (x: number, z: number) => { shooter.root.rotation.y = -Math.atan2(z - shooter.root.position.z, x - shooter.root.position.x); };
  const burst = (n: number, gap: number, kind: 'pistol' | 'shotgun', fire: () => void) => { shooter.setWeapon(kind); for (let i = 0; i < n; i++) fx.later(0.15 + i * gap, fire); };
  const bullet = (kind: 'pistol' | 'shotgun', tx: number, ty: number, tz: number, land: (x: number, y: number, z: number) => void, spread = 0) => {
    const m = muzzleOf(shooter, kind === 'pistol' ? 0.5 : 0.62);
    shooter.fire(); fx.muzzle(m.x, m.y, m.z, m.h, kind); fx.shell(m.x - Math.cos(m.h) * 0.2, m.y, m.z - Math.sin(m.h) * 0.2, m.h, kind === 'shotgun');
    for (let i = 0; i < (kind === 'shotgun' ? 6 : 1); i++) { const x = tx, y = ty + rr(-spread, spread), z = tz + rr(-spread, spread) * 2.5; fx.tracer(m.x, m.y, m.z, x, y, z, kind !== 'pistol', () => land(x, y, z)); }
  };
  const B: [string, () => void][] = [
    ['Pistol at a wall', () => { aimAt(6.35, -7.6); burst(6, 0.3, 'pistol', () => bullet('pistol', 6.34, 0.6, -7.6, (x, y, z) => fx.hitWall(x, y, z, -1, 0, 0xb9704f), 0.15)); }],
    ['Pistol at a car', () => { aimAt(5.58, -5); burst(6, 0.3, 'pistol', () => bullet('pistol', 5.58, 0.38, -5, (x, y, z) => { fx.hitCar(x, y, z, -1, 0); target.bump(0.15); }, 0.12)); }],
    ['Pistol at a person', () => { aimAt(5, -2.6); burst(5, 0.3, 'pistol', () => bullet('pistol', 5, 0.48, -2.6, (x, y) => {
      if (victim.s.dead) return;
      const dx = 5 - shooter.root.position.x, dz = -2.6 - shooter.root.position.z, d = Math.hypot(dx, dz), sh = Math.atan2(dz, dx), vh = -victim.root.rotation.y;
      fx.hitPerson(x, y, -2.6, dx / d, dz / d); victim.flinch(angDiff(sh + Math.PI, vh));
      if (++hits >= 4) { victim.s.dead = true; victim.s.deadPose = Math.floor(R() * 3); victim.s.downA = angDiff(sh, vh); fx.scorch(5, 0, -2.6, 0.32, PAL.blood, 6, 0.75); fx.later(4.5, () => { victim.s.dead = false; hits = 0; }); }
    })); }],
    ['Shotgun at a wall', () => { aimAt(6.35, -7.9); burst(3, 0.85, 'shotgun', () => bullet('shotgun', 6.34, 0.7, -7.9, (x, y, z) => fx.hitWall(x, y, z, -1, 0, 0xb9704f), 0.3)); }],
    ['Rocket', () => {
      aimAt(4, -9.2); shooter.setWeapon('rocket');
      fx.later(0.3, () => {
        const m = muzzleOf(shooter, 0.5, 0.6); shooter.fire(); fx.muzzle(m.x, m.y, m.z, m.h, 'rocket');
        const body = new THREE.Mesh(new Build().box(0.4, 0.1, 0.1, 0, 0, 0, 0xdddddd).box(0.1, 0.12, 0.12, 0.18, 0, 0, 0x8a2a12).geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
        body.position.set(m.x, m.y, m.z); body.rotation.y = -m.h; scene.add(body);
        const fly = (dt: number) => {
          body.position.x += Math.cos(m.h) * 13 * dt; body.position.z += Math.sin(m.h) * 13 * dt; body.position.y = Math.max(0.2, body.position.y - 0.12 * dt);
          const p = body.position;
          fx.puff(p.x - Math.cos(m.h) * 0.25, p.y, p.z - Math.sin(m.h) * 0.25, { life: 0.14, size: 0.16, grow: -0.6, ramp: [0xfff1b8, 0xff8a1f], hot: true });
          if (R() < 40 * dt) fx.puff(p.x - Math.cos(m.h) * 0.3, p.y, p.z - Math.sin(m.h) * 0.3, { life: 1, size: 0.14, grow: 1.4, ramp: PAL.smokePale, vy: 0.3, soft: fx.softSmoke });
          if (Math.hypot(p.x - 4, p.z + 9.2) < 0.3 || p.z < -9.4) { scene.remove(body); ticks.splice(ticks.indexOf(fly), 1); fx.explosion(p.x, 0.1, p.z, 2.2); }
        };
        ticks.push(fly);
      });
    }],
    ['Grenade blast', () => fx.explosion(3, 0.1, -8.4, 1.5)],
    ['Big blast', () => fx.explosion(2.5, 0.1, -8.4, 2.8)],
  ];
  const fb = $('fxb');
  for (const [name, fn] of B) { const b = document.createElement('button'); b.textContent = name; b.onclick = fn; fb.appendChild(b); }
  // a fire that can be lit and put out
  let fire = true;
  const fbtn = document.createElement('button'); fbtn.textContent = 'Fire'; fbtn.className = 'on'; fbtn.onclick = () => { fire = !fire; fbtn.classList.toggle('on', fire); }; fb.appendChild(fbtn);
  fx.scorch(-0.6, 0, -8.6, 1.05, 0x1a1816, 1e9, 0.72);
  ticks.push(dt => { if (fire) fx.fire(-0.6, 0, -8.6, 0.55, dt); });
  label('Fire', -0.6, -7.6); label('Wall', 6.5, -9.5); label('Shooter', 0, -4.3);
  // smoke, both ways, side by side
  ticks.push(dt => { fx.smoke(8.8, 0.1, -9.4, dt, { dark: true, rate: 7, soft: false }); fx.smoke(10.4, 0.1, -9.4, dt, { dark: true, rate: 7, soft: true }); });
  label('Smoke: faceted puffs', 8.6, -8.8); label('Smoke: soft sprites', 10.6, -8.2);
  // a splash
  const sb = document.createElement('button'); sb.textContent = 'Splash'; sb.onclick = () => { fx.chunk(15.5, 2.5, -9.6, 0, 0, 0, { size: [0.3, 0.3, 0.3], color: 0x9b7a4c, life: 0.6, gy: -5 }); fx.later(0.6, () => fx.splash(15.5, WATER_Y + 0.01, -9.6, 1.3)); }; fb.appendChild(sb);
  // a skid: a car sliding to a stop, laying marks and smoke
  const sk = car('sports', -7, -0.6, 0); label('Skid car', -7, 0.1);
  let st = -1, x = -7, v = 0, yaw = 0, px = 0, pz = 0;
  const kb = document.createElement('button'); kb.textContent = 'Skid'; kb.onclick = () => { if (st < 0) { st = 0; x = -7; v = 0; yaw = 0; } }; fb.appendChild(kb);
  ticks.push(dt => {
    let acc = 0, brake = false;
    if (st === 0) { acc = 9; v += acc * dt; if (x > -1.5) st = 1; }
    else if (st === 1) {
      acc = -7.5; brake = true; v = Math.max(0, v + acc * dt); yaw = Math.min(0.75, yaw + 2.6 * dt);
      for (const s of [-1, 1]) { const wx = x - Math.cos(yaw) * 0.55 - Math.sin(yaw) * 0.36 * s, wz = -0.6 - Math.sin(yaw) * 0.55 + Math.cos(yaw) * 0.36 * s; if (v > 1) { fx.strip(wx, 0, wz, Math.atan2(0, 1), v * dt + 0.03, 0.1); if (R() < 30 * dt) fx.tyreSmoke(wx, 0, wz); } }
      if (v <= 0) { st = 2; px = 0; }
    } else if (st === 2) { px += dt; if (px > 2.5) { st = -1; x = -7; yaw = 0; } }
    x += v * dt; void pz;
    sk.group.position.set(x, 0, -0.6); sk.group.rotation.y = -yaw;
    sk.update(dt, { speed: st === 1 ? 0 : v, steer: st === 1 ? -0.8 : 0, accel: acc, lat: st === 1 ? v * 3 : 0, brake, night: night(), siren: false });
  });
}

// ------------------------------------------------------------------ light and time of day
const TIMES = {
  day: { sun: 0xfff1d6, sunK: 1.9, at: [-14, 34, -20], sky: 0xdfe9ff, gnd: 0x5a5348, hemiK: 1.15, bg: 0x1d6fa5 },
  dusk: { sun: 0xffb37a, sunK: 1.5, at: [-30, 15, -12], sky: 0xc9b8e8, gnd: 0x4a3a3a, hemiK: 0.95, bg: 0x5a4a78 },
  night: { sun: 0x9fb4e0, sunK: 0.75, at: [-14, 34, -20], sky: 0x5a6ea8, gnd: 0x1e2740, hemiK: 1.0, bg: 0x0b1320 },
};
function setTime(t: 'day' | 'dusk' | 'night') {
  ui.time = t;
  const d = TIMES[t];
  sun.color.setHex(d.sun); sun.intensity = d.sunK; hemi.color.setHex(d.sky); hemi.groundColor.setHex(d.gnd); hemi.intensity = d.hemiK;
  scene.background = new THREE.Color(d.bg);
  for (const o of nightOnly) o.visible = t !== 'day';
  fx.lightK = t === 'day' ? 0.35 : t === 'dusk' ? 0.7 : 1;
  for (const h of lampHeads) (h.material as THREE.MeshBasicMaterial).color.setHex(t !== 'day' ? PAL.lampGlow : 0xd9d4bd);
}

// ------------------------------------------------------------------ the rest of the artwork, in yards to the east
const EXTRA = addExtras({ scene, fx, place, label, count, ticks, figure, nightOnly, isNight: night, button: (row, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; $(row).appendChild(b); return b; } });

// ------------------------------------------------------------------ the camera
let shakeOn = false;
{ const b = document.createElement('button'); b.textContent = 'Camera shake: off'; b.onclick = () => { shakeOn = !shakeOn; b.textContent = 'Camera shake: ' + (shakeOn ? 'on' : 'off'); b.classList.toggle('on', shakeOn); }; $('cams').appendChild(b); }
const STATIONS: [string, number, number][] = [...EXTRA.stations, ['People', -14, 5.2], ['Animation', -2.5, 4.6], ['Vehicles', 11.5, 5], ['Street', -12.5, -4.6], ['Effects', 3.5, -6], ['Nature', 15.5, -4.5], ['Car park', -7.4, 20.2], ['Buildings', 0, -24], ['All', 0, 0]];
const cam = { x: -2.5, z: 4.6, yaw: -Math.PI / 2, pitch: 0.95, dist: 4.5, chase: false };
function placeCamera() {
  if (cam.chase && ui.follow) { cam.x = ease(cam.x, ui.follow.position.x, 0.016, 0.15); cam.z = ease(cam.z, ui.follow.position.z, 0.016, 0.15); }
  const fxv = Math.cos(cam.yaw), fzv = Math.sin(cam.yaw);
  // (the lab has many blasts going at once: the shake they give the camera can be switched off, and starts off)
  const sk = shakeOn ? fx.shake : 0, sx = (R() - 0.5) * sk, sz = (R() - 0.5) * sk;
  if (ui.cam === 'close') {
    const d = cam.dist;
    camera.position.set(cam.x - fxv * d * Math.sin(cam.pitch) + sx, 0.5 + d * Math.cos(cam.pitch), cam.z - fzv * d * Math.sin(cam.pitch) + sz);
    camera.lookAt(cam.x + sx, 0.45, cam.z + sz);
  } else {
    // the game's own camera: 40 degrees of view, tilted 0.7 radians from straight down, 12.8 blocks up on foot and 25.6 at top speed in a car
    const h = (ui.cam === 'drive' ? 25.6 : 12.8) * (ui.phone ? 0.8 : 1), dist = h * 1.15, tilt = 0.7;
    const ax = cam.x + fxv * dist * 0.06 + sx, az = cam.z + fzv * dist * 0.06 + sz;
    camera.position.set(ax - fxv * dist * Math.sin(tilt), dist * Math.cos(tilt), az - fzv * dist * Math.sin(tilt));
    camera.lookAt(ax, 0, az);
  }
  sun.position.set(cam.x + TIMES[ui.time].at[0], TIMES[ui.time].at[1], cam.z + TIMES[ui.time].at[2]);
  sun.target.position.set(cam.x, 0, cam.z);
}
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  three.setPixelRatio(Math.min(window.devicePixelRatio, 2)); three.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
{
  let drag = false, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; cam.yaw += (e.clientX - lx) * 0.006; if (ui.cam === 'close') cam.pitch = clamp(cam.pitch - (e.clientY - ly) * 0.005, 0.1, 1.5); lx = e.clientX; ly = e.clientY; });
  canvas.addEventListener('wheel', e => { if (ui.cam === 'close') cam.dist = clamp(cam.dist * (1 + e.deltaY * 0.001), 1.2, 30); e.preventDefault(); }, { passive: false });
}
const keys = new Set<string>();
window.addEventListener('keydown', e => keys.add(e.key.toLowerCase()));
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

// ------------------------------------------------------------------ the controls
function group<T extends string>(id: string, items: [string, T][], get: () => T, set: (v: T) => void) {
  const el = $(id), btns: HTMLButtonElement[] = [];
  const paint = () => btns.forEach((b, i) => b.classList.toggle('on', items[i][1] === get()));
  for (const [name, v] of items) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { set(v); paint(); }; el.appendChild(b); btns.push(b); }
  paint();
  return paint;
}
{
  const st = $('stations');
  for (const [name, x, z] of STATIONS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { cam.chase = false; cam.x = x; cam.z = z; cam.yaw = -Math.PI / 2; if (name === 'All') { ui.cam = 'drive'; paintCam(); } }; st.appendChild(b); }
  const ch = document.createElement('button'); ch.textContent = 'Follow the police car'; ch.onclick = () => { cam.chase = true; ui.cam = 'drive'; paintCam(); }; st.appendChild(ch);
}
const paintCam = group('cams', [['On foot', 'foot'], ['Driving height', 'drive'], ['Close-up', 'close']], () => ui.cam, v => { ui.cam = v; });
group('sizes', [['Full window', 'full'], ['Phone 844 x 390', 'phone']], () => (ui.phone ? 'phone' : 'full'), v => { ui.phone = v === 'phone'; view.classList.toggle('phone', ui.phone); resize(); });
group('times', [['Day', 'day'], ['Dusk', 'dusk'], ['Night', 'night']], () => ui.time, v => setTime(v));
group('shows', [['Old and new', 'both'], ['New only', 'new']], () => (ui.showOld ? 'both' : 'new'), v => { ui.showOld = v === 'both'; for (const o of olds) o.visible = ui.showOld; });
group('shows', [['Labels', 'on'], ['No labels', 'off']], () => (ui.showLabels ? 'on' : 'off'), v => { ui.showLabels = v === 'on'; });
group('speeds', [['Full', '1'], ['Quarter', '0.25'], ['Stopped', '0']], () => String(ui.speed), v => { ui.speed = +v; });
{ const b = document.createElement('button'); b.textContent = 'One frame'; b.onclick = () => { ui.step = true; }; $('speeds').appendChild(b); }
group('smokes', [['Faceted puffs', 'puff'], ['Soft sprites', 'soft']], () => (fx.softSmoke ? 'soft' : 'puff'), v => { fx.softSmoke = v === 'soft'; });

// ------------------------------------------------------------------ names, and arrows to players
// On screen: a name over the head and a small arrow pointing down at the player. Off screen: an arrow at the
// edge of the view pointing to where they are, with the name and how far. Two designs to compare: the game's
// own today (a plain name, a plain triangle at the edge) and a new one.
let tagStyle: 'new' | 'old' | 'off' = 'new';
const tagEls = tagged.map(t => {
  const el = document.createElement('div'); el.className = 'ptag';
  const hex = '#' + t.color.toString(16).padStart(6, '0');
  el.innerHTML = `<svg viewBox="-10 -10 20 20"><path d="M9 0 L-6 -7.5 L-2.5 0 L-6 7.5 Z" fill="${hex}" stroke="#0b1320" stroke-width="2" stroke-linejoin="round"/></svg><span style="--c:${hex}"></span>`;
  $('labels').appendChild(el);
  return { el, svg: el.firstElementChild as SVGElement, txt: el.lastElementChild as HTMLElement, ph: 0 };
});
group('shows', [['Names: new', 'new'], ["today's", 'old'], ['none', 'off']], () => tagStyle, v => { tagStyle = v; });
// how far away an off-screen player is, said without a number: by the arrow's size, by three bars, or (to compare) by the number
let distStyle: 'blink' | 'size' | 'bars' | 'number' = 'blink'; // (bars and numbers did not work for the owner: an arrow blinks when its player is close)
group('dists', [['Blink when close', 'blink'], ['Size', 'size'], ['Bars', 'bars'], ['Number', 'number']], () => distStyle, v => { distStyle = v; });
const tagV = new THREE.Vector3();
let tagLast = performance.now(), tagDt = 0;
function placeTags(w: number, h: number) {
  const now = performance.now(); tagDt = Math.min(0.1, (now - tagLast) / 1000); tagLast = now;
  tagged.forEach((t, i) => {
    const e = tagEls[i], p = t.f.root.position;
    if (tagStyle === 'off') { e.el.style.display = 'none'; return; }
    e.el.style.display = ''; e.el.className = 'ptag ' + tagStyle;
    tagV.set(p.x, p.y + 1.02, p.z).project(camera);
    let nx = tagV.x, ny = -tagV.y; if (tagV.z > 1) { nx = -nx; ny = -ny; }
    const mx = 1 - 60 / w, my = 1 - 60 / h, on = Math.abs(nx) < mx && Math.abs(ny) < my && tagV.z < 1;
    let ang = Math.PI / 2, dist = '', sc = 1, blink = 0;
    if (!on) {
      const k = 1 / Math.max(Math.abs(nx) / mx, Math.abs(ny) / my); nx *= k; ny *= k; ang = Math.atan2(ny * h, nx * w);
      // near is within 12 blocks, far is beyond 26: a near player's arrow is big and solid, a far one's small and faint
      const d = Math.hypot(p.x - cam.x, p.z - cam.z), near = 1 - clamp((d - 8) / 26, 0, 1);
      if (tagStyle === 'new') {
        if (distStyle === 'number') dist = ' ' + Math.round(d);
        if (distStyle === 'bars') dist = ' ' + (d < 12 ? '\u25B0\u25B0\u25B0' : d < 26 ? '\u25B0\u25B0\u25B1' : '\u25B0\u25B1\u25B1');
        if (distStyle === 'size') sc = lerp(0.6, 1.4, near);
        // one plain blink, three times a second, while the player is within 12 blocks; steady otherwise
        blink = distStyle === 'blink' && d < 12 ? 3 : 0;
      }
      e.el.style.opacity = tagStyle === 'new' && distStyle === 'size' ? lerp(0.55, 1, near).toFixed(2) : '1';
    } else e.el.style.opacity = '1';
    const x = (nx * 0.5 + 0.5) * w, y = (ny * 0.5 + 0.5) * h - (on ? 6 : 0);
    e.el.style.left = x.toFixed(1) + 'px'; e.el.style.top = y.toFixed(1) + 'px';
    e.el.classList.toggle('far', !on);
    // (the blink is counted here, not left to a style sheet, so its rate can change smoothly without starting over)
    e.ph = blink > 0 ? (e.ph + blink * tagDt) % 1 : 0;
    e.svg.style.opacity = blink > 0 && e.ph > 0.55 ? '0.12' : '1';
    e.svg.style.transform = `translate(-50%, -50%) rotate(${ang}rad) scale(${sc.toFixed(2)})`;
    // the name sits behind the arrow: above it over a head, and inside the screen at an edge
    const off = on ? 15 : 24;
    e.txt.style.transform = `translate(calc(-50% + ${(-Math.cos(ang) * off * (on ? 1 : 1.5)).toFixed(1)}px), calc(-50% + ${(-Math.sin(ang) * off).toFixed(1)}px))`;
    e.txt.textContent = t.name + dist;
    e.txt.style.display = tagStyle === 'old' && !on ? 'none' : '';
    e.svg.style.display = tagStyle === 'old' && on ? 'none' : '';
  });
}

// ------------------------------------------------------------------ the check sheet
// Every item drawn for the lab, each alone and seen flat from the side, the front and above, with what a set of
// tests found wrong with it (src/lab/audit.ts). Anything new is added to this list and looked at here before it is shown.
const ITEMS: Item[] = [];
{
  const person = (look: Look, frames = 0) => () => { const f = new Figure(look); f.calm = true; f.update(0); for (let i = 0; i < frames; i++) f.update(1 / 60); return f.root; };
  for (const [k, look] of Object.entries(LOOKS)) ITEMS.push({ group: 'Person', name: k, make: person({ ...look, weapon: 'none' }), sym: !look.item || look.item === 'pack' || look.item === 'camera', expect: { top: 0.78 }, note: look.item === 'case' ? 'a case in one hand' : '' });
  for (const hat of ['cap', 'hard', 'sun', 'helmet', 'officer', 'band'] as const) ITEMS.push({ group: 'Hat', name: hat, make: person({ ...LOOKS.local, hat, hatCol: 0xf1c40f }), sym: true });
  for (const w of ['pistol', 'smg', 'shotgun', 'rocket', 'molotov', 'grenade'] as Weapon[]) ITEMS.push({ group: 'Holding', name: w, make: person({ ...LOOKS.player, weapon: w }, 40), note: 'a weapon is held to one side' });
  for (const v of VEHICLES) {
    const d = CARS[v.type];
    ITEMS.push({ group: 'Vehicle', name: v.name, make: () => { const a = v.make(v.color); for (let i = 0; i < 3; i++) a.update(1 / 60, { ...STILL, rotor: 0 }); return a.group; }, sym: v.key !== 'heli',
      // (a tank's gun reaches past its hull, a helicopter's rotor past everything, and a bike is measured without its rider: those sizes are not tested)
      expect: v.key === 'tank' ? { W: d.wid, top: 0.14 + d.hgt } : v.key === 'heli' ? { top: 0.14 + d.hgt } : ['moto', 'bicycle', 'scooter', 'policebike', 'speedboat', 'dinghy'].includes(v.key) ? { L: d.len } : ['icecream', 'news', 'forklift', 'golfcart'].includes(v.key) ? { L: d.len, W: d.wid } /* (a cone, a dish or a driver's head stands above the roof line) */ : { L: d.len, W: d.wid, top: 0.14 + d.hgt },
      note: ({ bus: 'doors on the kerb side', truck: 'exhaust stack on one side', moto: 'exhaust on one side', bicycle: 'chain ring on one side; legs mid-pedal', van: '', heli: 'tail rotor on one side', scooter: '', policebike: 'exhaust on one side', icecream: 'serving hatch on one side', golfcart: 'driver and wheel on one side', speedboat: 'driver and wheel on one side', forklift: '' } as Record<string, string>)[v.key] ?? '' });
  }
  for (const k of ['lamp', 'bin', 'bench', 'hydrant', 'bollard', 'fuel', 'cone', 'crate'] as PropKind[]) ITEMS.push({ group: 'Prop', name: k, make: () => makeProp(k).group, sym: k !== 'bench' && k !== 'crate' && k !== 'fuel', note: k === 'bench' ? 'a back on one side' : '' });
  for (const k of ['picket', 'rail', 'wall', 'mesh'] as FenceKind[]) ITEMS.push({ group: 'Fence', name: k, make: () => makeFence(k, 1.7).group, expect: { L: 1.7, top: FENCE_H } });
  for (const k of ['round', 'palm'] as const) ITEMS.push({ group: 'Tree', name: k, make: () => makeTree(k).group });
  for (const k of BUILDING_KINDS) for (const seed of buildingSeeds(k, STYLES[k].length)) ITEMS.push({ group: 'Building', name: BUILDING_NAMES[k] + ', ' + STYLES[k][seed % STYLES[k].length], make: () => makeBuilding(k, seed).group, note: 'a front and a back' });
  ITEMS.push(...EXTRA.items);
  if (buildingItem) ITEMS.push({ group: 'Street', name: 'building', make: buildingItem, note: 'door and shop front on one face' });
  let page = 0, big = false;
  const over = document.createElement('div'); over.id = 'sheet'; over.style.display = 'none'; document.body.appendChild(over);
  const show = () => {
    const r = big ? sheet(ITEMS, page, 3, true) : sheet(ITEMS, page);
    over.innerHTML = '';
    const bar = document.createElement('div'); bar.className = 'row';
    const btn = (t: string, fn: () => void) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; bar.appendChild(b); };
    btn('Close', () => { over.style.display = 'none'; });
    for (let i = 0; i < r.pages; i++) { btn('Page ' + (i + 1), () => { page = i; show(); }); if (i === page) (bar.lastChild as HTMLElement).className = 'on'; }
    const note = document.createElement('span'); note.textContent = '  Each item alone, flat from the side, the front and above. Dark line: the ground. Orange line: its middle.'; bar.appendChild(note);
    over.append(bar, r.canvas); over.style.display = '';
  };
  const b = document.createElement('button'); b.textContent = 'Check every item'; b.onclick = () => { page = 0; big = false; show(); }; $('propb').appendChild(b);
  (window as any).__audit = { ITEMS, check, show: (p: number, b = false) => { page = p; big = b; show(); }, all: () => ITEMS.map(it => ({ name: it.group + ': ' + it.name, note: it.note ?? '', problems: check(it, it.make()) })) };
}

// ------------------------------------------------------------------ the loop
setTime('day'); resize();
let last = performance.now(), time = 0, fpsT = 0, frames = 0, fps = 0;
const proj = new THREE.Vector3();
function frame(now: number) {
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  let dt = real * ui.speed;
  if (ui.step) { dt = 1 / 60; ui.step = false; }
  const pan = 9 * real, fxv = Math.cos(cam.yaw), fzv = Math.sin(cam.yaw);
  const mv = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), sd = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  if (mv || sd) { cam.chase = false; cam.x += (fxv * mv - fzv * sd) * pan; cam.z += (fzv * mv + fxv * sd) * pan; }
  if (dt > 0) {
    time += dt;
    for (const f of ticks.slice()) f(dt, time);
    for (const f of figures) f.update(dt);
    fx.update(dt, camera);
  }
  placeCamera();
  three.render(scene, camera);
  // names over things
  const w = view.clientWidth, h = view.clientHeight;
  for (const l of labels) {
    proj.set(l.x, l.y, l.z).project(camera);
    const show = ui.showLabels && proj.z < 1 && (!l.old || ui.showOld) && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05;
    l.el.style.display = show ? '' : 'none';
    if (show) { l.el.style.left = ((proj.x * 0.5 + 0.5) * w).toFixed(1) + 'px'; l.el.style.top = ((-proj.y * 0.5 + 0.5) * h).toFixed(1) + 'px'; }
  }
  placeTags(w, h);
  frames++; fpsT += real;
  if (fpsT > 0.5) {
    fps = Math.round(frames / fpsT); frames = 0; fpsT = 0;
    const i = three.info.render, a = fx.alive;
    $('stats').innerHTML = `<b>${fps}</b> frames a second<br>${i.triangles.toLocaleString()} triangles drawn<br>${i.calls} draws<br>puffs ${a.puffs} · streaks ${a.streaks} · chunks ${a.chunks}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
(window as any).__lab = { ui, cam, fx, figures, cars, strip, ACTS, setTime, scene, three, camera, get tris() { return triCount; }, damageCar, lerp, tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { time += dt; for (const f of ticks.slice()) f(dt, time); for (const f of figures) f.update(dt); fx.update(dt, camera); } placeCamera(); three.render(scene, camera); } };
