// No two surfaces may share a plane anywhere in the game: the picture flickers between them (src/render/flicker.ts says why, and
// how they are found). Everything that is drawn is built here as the game builds it and searched. A failure names the two
// lines of code whose pieces clash and one place to see it: move one of them at least GAP (0.004 of a block) clear of the other.
//   npm test -- flicker               everything
//   npx tsx tests/flicker.test.ts kyard   one map (or one model) by its name
import './drawhelp';
import * as THREE from 'three';
import { findFlicker, describe } from '../src/render/flicker';
import { settleAll } from '../src/render/art/settle';
import { Build } from '../src/render/art/shapes';
import { buildWorld } from '../src/render/worldmesh';
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { VEHICLES, CarArt } from '../src/render/art/vehicles';
import { SAMPLES, makeSample } from '../src/render/sample';
import { UNBUILT, STYLES, makeUnbuilt } from '../src/render/art/buildings';
import { makePickup, makeShot, makeMine, makeCarGun } from '../src/render/art/items';
import { STREET, makeBroken } from '../src/render/art/street';
import { makeProp, makeTree, makeFence, PropKind, FenceKind } from '../src/render/art/props';
import { makeConifer, makeShrub, makeFlowerBed } from '../src/render/art/ground';
import { makeCow } from '../src/render/art/cow';
import { makeStupa } from '../src/render/art/stupa';
import { addKathmandu } from '../src/lab/kathmandu';
import { PLACES, makeBeachSet } from '../src/render/art/places';
import { Figure, Look, Hat, Weapon } from '../src/render/art/people';
import { PT, WDEF } from '../src/sim/data/weapons';

const only = process.argv.slice(2), wanted = (n: string) => !only.length || only.some(o => n.toLowerCase().includes(o.toLowerCase()));
let fails = 0;
function look(name: string, make: () => THREE.Object3D) {
  if (!wanted(name)) return;
  const c = findFlicker(make());
  if (!c.length) { console.log(`PASS  ${name}`); return; }
  fails++;
  const lines = describe(c); console.log(`FAIL  ${name}: ${c.length} overlapping surfaces, from ${lines.length} places in the code`);
  for (const l of lines) console.log(`FAIL      ${l}`);
}

// ---- first, that a clash is found when there is one, and that settling mends it
if (!only.length) {
  const pair = (gap: number) => { const g = new THREE.Group(); g.add(new Build().box(1, 1, 1, 0, 0.5, 0, 0xff0000).mesh(), new Build().box(0.5, 0.5, 1 + gap * 2, 0, 0.5, 0, 0x0000ff).mesh()); return g; };
  const a = findFlicker(pair(0)).length, b = findFlicker(pair(0.002)).length, c = findFlicker(pair(0.006)).length, mended = pair(0); settleAll(mended);
  const ok = a > 0 && b > 0 && c === 0 && findFlicker(mended).length === 0; if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the check itself: level surfaces and ones too near are found, ones clear of each other are not, and settling parts them`);
}

// ---- every map, as it loads
for (const r of RECIPES) look(`map ${r.id}`, () => buildWorld(decodeMap(encodeMap(r.title, r.build()))).group);
// ---- the lab's own piece of Kathmandu, which has kinds of house no map has yet
look('lab kathmandu', () => { const scene = new THREE.Scene(), none = () => {}; addKathmandu({ scene, label: none, figure: none, ticks: [], nightOnly: [] } as unknown as Parameters<typeof addKathmandu>[0]); return scene; });
// ---- every vehicle: shut and still, everything lit, doors open and working part raised, and at each stage of damage
const STILL = { speed: 0, steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false };
for (const v of VEHICLES) {
  look(`vehicle ${v.name}`, () => { const a = v.make(v.color); a.update(1 / 60, STILL); return a.group; });
  look(`vehicle ${v.name}, lit`, () => { const a = v.make(v.color); a.update(1 / 60, { ...STILL, brake: true, night: true, siren: true }); return a.group; });
  look(`vehicle ${v.name}, open`, () => { const a = v.make(v.color); for (let i = 0; i < 60; i++) a.update(1 / 60, { ...STILL, door: 0.7, door2: 0.7, work: 0.6 }); return a.group; });
  for (const stage of [1, 2, 3]) look(`vehicle ${v.name}, damage ${stage}`, () => { const a = v.make(v.color); if (a instanceof CarArt) a.setDamage(stage); a.update(1 / 60, STILL); return a.group; });
}
// ---- every building
for (const s of SAMPLES) look(`building ${s.name}`, () => makeSample(s).group);
for (const k of UNBUILT) STYLES[k].forEach((st, i) => look(`building ${k}, ${st}`, () => makeUnbuilt(k, STYLES[k].length * 3 + i).group));
for (const p of PLACES) look(`place ${p.name}`, p.make);
look('place beach set', makeBeachSet);
// ---- pickups, shots, and what is laid on the road
for (const t of [...WDEF.keys(), ...Object.values(PT).filter((v): v is number => typeof v === 'number')]) look(`pickup ${t}`, () => makePickup(t).group);
for (const k of ['rocket', 'shell', 'grenade', 'molotov'] as const) look(`shot ${k}`, () => makeShot(k));
look('mine', () => makeMine().group); look('car gun', makeCarGun);
// ---- street furniture, whole and broken; fences, trees
for (const t of STREET) look(`street ${t.name}`, t.make);
for (const k of ['lamp', 'bin', 'bench', 'hydrant', 'bollard', 'fuel', 'cone', 'crate'] as PropKind[]) look(`prop ${k}`, () => makeProp(k).group);
for (const k of ['lamp', 'sign', 'bin', 'bench', 'hydrant', 'crate', 'fuel'] as const) look(`broken ${k}`, () => makeBroken(k));
for (const k of ['picket', 'rail', 'wall', 'mesh'] as FenceKind[]) look(`fence ${k}`, () => makeFence(k, 2).group);
for (const k of ['round', 'palm'] as const) look(`tree ${k}`, () => makeTree(k).group);
// ---- a cow of each coat, asleep, with its head up, and on the way between
for (const n of [0, 1, 2]) for (const t of [0, 1.2, 5.5, 7, 8.6, 10]) look(`cow ${n}, at ${t}`, () => { const c = makeCow(n); settleAll(c.group); c.update(t); return c.group; });
look('stupa', () => { const s = makeStupa(); settleAll(s.group); s.update(3.3); return s.group; });
look('conifer', makeConifer); look('flower bed', makeFlowerBed); for (const n of [0, 1, 2]) look(`shrub ${n}`, () => makeShrub(n));
// ---- people: every hat, everything they hold
const plain: Look = { top: 0x3498db, legs: 0x2d3436, skin: 0xe8b796, hair: 0x3a2a1c };
const person = (l: Look) => () => { const f = new Figure(l); f.calm = true; for (let i = 0; i < 40; i++) f.update(1 / 60); return f.root; };
for (const hat of ['', 'cap', 'hard', 'sun', 'helmet', 'officer', 'band'] as Hat[]) look(`person, hat ${hat || 'none'}`, person({ ...plain, hat, hatCol: 0xf1c40f }));
for (const weapon of ['pistol', 'smg', 'shotgun', 'rocket', 'molotov', 'grenade', 'flamer', 'electro'] as Weapon[]) look(`person with ${weapon}`, person({ ...plain, weapon }));
for (const item of ['case', 'pack', 'camera', 'tools', 'board', 'bag', 'clip', 'float'] as const) look(`person carrying ${item}`, person({ ...plain, item }));
look('person in stripe, collar, badge', person({ ...plain, stripe: 0xffffff, collar: true, badge: true })); look('person in vest', person({ ...plain, vest: true })); look('person in coat', person({ ...plain, coat: 0xffffff, collar: true }));
look('person in apron', person({ ...plain, apron: 0xffffff })); look('person in overalls', person({ ...plain, bib: true })); look('person in shorts', person({ ...plain, shorts: true, shortSleeves: true }));

console.log(fails ? `\n${fails} things have surfaces that would flicker` : '\nnothing flickers');
process.exit(fails ? 1 : 0);
