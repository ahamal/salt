// The rest of the shared artwork for the lab (docs/ART_REMAINING.md sections 3 to 12): laid out
// in yards to the east of the first stage, one yard to a block of work, each with a station.
import * as THREE from 'three';
import { Build } from '../render/art/shapes';
import { PAL } from '../render/art/palette';
import { Figure, Look, Weapon, FigState } from '../render/art/people';
import { FX } from '../render/art/fx';
import { icon, ICON_NAMES, PICKUP_PIC, PICKUP_NAME } from '../render/art/icons';
import { makePickup, makeShot, makeMine, makeOil, makeCarGun, ShotKind } from '../render/art/items';
import { VEHICLES } from '../render/art/vehicles';
import { lookFor } from '../render/chars';
import { PEOPLE } from '../sim/data/people';
import { KIND_PLAYER, KIND_PED, KIND_COP } from '../sim/defs';
import type { Item } from './audit';

export interface LabApi {
  scene: THREE.Scene; fx: FX;
  place<T extends THREE.Object3D>(o: T, x: number, z: number, h?: number, y?: number): T;
  label(text: string, x: number, z: number, kind?: '' | 'old' | 'head', y?: number, follow?: THREE.Object3D): void;
  count(n: number): void;
  ticks: ((dt: number, t: number) => void)[];
  figure(look: Look, x: number, z: number, h?: number, ring?: boolean): Figure;
  nightOnly: THREE.Object3D[];
  /** Add a button to one of the panel's rows. */
  button(row: string, text: string, fn: () => void): HTMLButtonElement;
}

const X0 = 30, W = 46, CX = X0 + W / 2;

export function addExtras(L: LabApi): { stations: [string, number, number][]; items: Item[] } {
  const stations: [string, number, number][] = [], items: Item[] = [];
  const ground = new Build();
  let cursor = -17;
  /** A new yard: a slab of ground with a heading and a station. Returns the z of its near edge and its far edge. */
  const yard = (name: string, head: string, depth: number, color: number = PAL.pavement) => {
    const z0 = cursor; cursor += depth + 1.5;
    ground.box(W, 0.3, depth, CX, -0.15, z0 + depth / 2, color);
    L.label(head, CX, z0 + 0.5, 'head'); stations.push([name, CX - 8, z0 + depth / 2 + 1.5]);
    return { z0, z1: z0 + depth, mid: z0 + depth / 2 };
  };
  const person = (look: Look, set?: (s: FigState) => void, frames = 40) => () => { const f = new Figure(look); f.calm = true; if (set) set(f.s); f.update(0); for (let i = 0; i < frames; i++) f.update(1 / 60); return f.root; };
  const fake = (kind: number, role: number | null, color: number, id: number, swat = false) => lookFor({ id, kind, color, player: 0, swat, ai: role === null ? null : { role, skin: PAL.skin[id % PAL.skin.length] } } as any);

  // ---------------------------------------------------------------- 3. pictures, pickups, the two new weapons
  {
    const y = yard('Pickups', 'PICKUPS: a box with the thing\'s picture on it. The same pictures go on the weapon panel.', 9);
    const types = Object.keys(PICKUP_PIC).map(Number);
    types.forEach((t, i) => {
      const x = X0 + 3 + i * 2.6, z = y.z0 + 3, p = makePickup(t);
      L.place(p.group, x, z); L.count(p.tris); L.label(PICKUP_NAME[t], x, z + 0.9);
      L.ticks.push((_, tm) => { p.box.position.y = 0.3 + Math.sin(tm * 3 + i) * 0.07; p.box.rotation.y = Math.sin(tm * 1.5 + i) * 0.5; });
    });
    // one under a parked car, risen to hover over its roof
    { const v = VEHICLES.find(q => q.key === 'sedan') ?? VEHICLES[0], car = v.make(v.color), x = X0 + 6, z = y.z0 + 6.4, p = makePickup(1);
      L.place(car.group, x, z); L.count(car.tris); L.place(p.group, x, z); L.ticks.push((_, tm) => { p.box.position.y = 1.0 + Math.sin(tm * 3) * 0.07; p.box.rotation.y = Math.sin(tm * 1.5) * 0.5; });
      L.label('A pickup under a parked car rises over its roof', x, z + 1.3); }
    // the two weapons that had no model, in the hand
    (['flamer', 'electro'] as Weapon[]).forEach((w, i) => { const x = X0 + 16 + i * 2.2, z = y.z0 + 6.4; L.figure({ ...fake(KIND_PLAYER, null, i ? 0x3ec1d3 : 0xffd23f, 3 + i), weapon: w }, x, z, 0, true); L.label(w === 'flamer' ? 'Flamer' : 'Electro gun', x, z + 0.9); });
    for (const w of ['flamer', 'electro'] as Weapon[]) items.push({ group: 'Holding', name: w, make: person({ ...fake(KIND_PLAYER, null, 0xffd23f, 3), weapon: w }), note: 'a weapon is held to one side' });
    items.push({ group: 'Pickup', name: 'small box', make: () => { const p = makePickup(1); return p.box; }, sym: true }, { group: 'Pickup', name: 'large box (car items)', make: () => makePickup(20).box, sym: true });
    // the picture sheet
    const over = document.createElement('div'); over.id = 'pics';
    over.style.cssText = 'display:none;position:fixed;inset:0;z-index:60;background:#0b1320;overflow:auto;padding:16px;font:12px ui-monospace,monospace;color:#f3efe6';
    document.body.appendChild(over);
    L.button('propb', 'Pictures', () => {
      over.innerHTML = ''; over.style.display = '';
      const close = document.createElement('button'); close.textContent = 'Close'; close.onclick = () => { over.style.display = 'none'; }; over.appendChild(close);
      const note = document.createElement('span'); note.textContent = '  One set of pictures: at 128, 48 and 24 pixels, on dark and on light.'; over.appendChild(note);
      const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,300px);gap:12px;margin-top:12px'; over.appendChild(grid);
      for (const n of ICON_NAMES) {
        const cell = document.createElement('div'); cell.style.cssText = 'border:1px solid #2a3550;padding:8px';
        const t = document.createElement('div'); t.textContent = n; cell.appendChild(t);
        for (const bg of ['#0b1320', '#f3efe6']) { const row = document.createElement('div'); row.style.cssText = `background:${bg};display:flex;align-items:center;gap:10px;padding:6px;margin-top:4px`; for (const sz of [128, 48, 24]) { const c = icon(n, 128); const im = document.createElement('img'); im.src = c.toDataURL(); im.width = im.height = sz; row.appendChild(im); } cell.appendChild(row); }
        grid.appendChild(cell);
      }
    });
  }

  // ---------------------------------------------------------------- 4. people: everybody, and the poses that were missing
  {
    const y = yard('Line-up', 'EVERYBODY: the player, the police, and the 23 kinds of people, dressed as the game dresses them', 12);
    const all: [string, Look][] = [['Player', fake(KIND_PLAYER, null, 0xffd23f, 1)], ['Officer', fake(KIND_COP, null, 0x1f4fd8, 2)], ['Tactical officer', fake(KIND_COP, null, 0x1f4fd8, 4, true)]];
    PEOPLE.forEach((p, r) => all.push([p.name, fake(KIND_PED, r, p.shirts[r % p.shirts.length], 5 + r * 3)]));
    all.forEach(([name, look], i) => {
      const x = X0 + 2.2 + (i % 13) * 3.3, z = y.z0 + 2.6 + Math.floor(i / 13) * 2.4, f = L.figure(look, x, z, 0, i === 0);
      if (name === 'Old-timer') f.s.stoop = 1;
      L.label(name, x, z + 0.75);
      items.push({ group: 'Person', name, make: person({ ...look, weapon: 'none' }, undefined, 0), sym: !look.item || look.item === 'pack' || look.item === 'camera', expect: { top: 0.78 }, note: look.item && look.item !== 'pack' && look.item !== 'camera' ? 'carries something in one hand' : look.badge ? 'a badge on one side' : '' });
    });
    // the poses
    const P: [string, Look, (s: FigState, t: number) => void, number?][] = [
      ['Winded', fake(KIND_PLAYER, null, 0xff5e5b, 6), s => { s.act = 'winded'; s.speed = 1.6; }],
      ['Long fall', fake(KIND_PLAYER, null, 0x7bd389, 7), s => { s.air = true; s.fallV = 7; }, 1.2],
      ['On a ladder', fake(KIND_PLAYER, null, 0xc77dff, 8), s => { s.act = 'ladder'; }, 0.4],
      ['Climbing out of water', fake(KIND_PLAYER, null, 0x3ec1d3, 9), s => { s.act = 'mantle'; }],
      ['On a car roof', fake(KIND_PLAYER, null, 0xffa94d, 10), s => { s.act = 'roof'; }],
      ['Tackle', fake(KIND_PLAYER, null, 0xffd23f, 11), (s, t) => { s.speed = 4.6; s.sprint = true; s.act = t % 1.4 < 0.25 ? 'tackle' : ''; }],
      ['On fire', fake(KIND_PED, 0, 0x3498db, 12), s => { s.act = 'burn'; s.speed = 3.4; }],
      ['Reaching for a door', fake(KIND_PLAYER, null, 0xff5e5b, 13), s => { s.act = 'door'; }],
      ['Hauling a driver out', fake(KIND_PLAYER, null, 0x7bd389, 14), s => { s.act = 'drag'; }],
      ['Ducking into a car', fake(KIND_PLAYER, null, 0xc77dff, 15), s => { s.act = 'getin'; }],
      ['Gawk: camera up', fake(KIND_PED, 2, 0xff6b9d, 16), s => { s.act = 'gawk'; }],
      ['Report: hand at the ear', fake(KIND_PED, 1, 0x2c3e50, 17), s => { s.act = 'report'; }],
      ['Help: kneeling', fake(KIND_PED, 19, 0x27ae60, 18), s => { s.act = 'help'; }],
      ['At work: bending to it', fake(KIND_PED, 9, 0xf39c12, 19), s => { s.act = 'work'; }],
      ['Guard at rest', fake(KIND_PED, 16, 0x7f8c8d, 20), s => { s.act = 'guard'; }],
      ['Skating', fake(KIND_PED, 13, 0xe84393, 21), s => { s.act = 'skate'; s.speed = 0.01; }],
      ['Sitting on the ground', fake(KIND_PED, 3, 0x74b9ff, 22), s => { s.seat = 3; s.legs = [84, -6]; }, -0.25],
      ['Sitting on a bench', fake(KIND_PED, 5, 0xdfe6e9, 23), s => { s.seat = 3; s.legs = [82, -80]; }, -0.06],
    ];
    P.forEach(([name, look, set, lift], i) => {
      const x = X0 + 2.2 + (i % 13) * 3.3, z = y.z0 + 8 + Math.floor(i / 13) * 2.4, f = L.figure({ ...look, weapon: 'none' }, x, z, 0);
      f.root.position.y = lift ?? 0; if (name === 'Skating') { const b = new Build().box(0.42, 0.03, 0.13, 0, 0.02, 0, 0x8e5a2b).mesh(); L.place(b, x, z); }
      L.ticks.push((_, t) => set(f.s, t)); L.label(name, x, z + 0.8);
    });
    // a body fading away
    { const x = X0 + 2.2 + 5 * 3.3, z = y.z0 + 10.4, f = L.figure(fake(KIND_PED, 0, 0xe67e22, 30), x, z, 0); f.s.dead = true; L.ticks.push((_, t) => { const u = t % 5; f.fade(u < 3 ? 1 : Math.max(0, 1 - (u - 3) / 2)); f.root.position.y = u < 3 ? 0 : -0.1 * Math.min(1, (u - 3) / 2); }); L.label('A body fades before it goes', x, z + 0.8); }
  }

  // ---------------------------------------------------------------- 5. things in flight, and what a car can carry
  {
    const y = yard('Projectiles', 'IN FLIGHT, AND ON A CAR: rocket, shell, grenade, molotov; mine, oil, the car gun', 9, PAL.road);
    (['rocket', 'shell', 'grenade', 'molotov'] as ShotKind[]).forEach((k, i) => {
      const x = X0 + 3 + i * 2.6, z = y.z0 + 3, m = makeShot(k), tumble = k === 'grenade' || k === 'molotov';
      L.place(m, x, z, 0, 0.6); L.count(m.userData.tris); L.label(k === 'shell' ? 'Tank shell' : k[0].toUpperCase() + k.slice(1), x, z + 0.8);
      L.ticks.push((dt, t) => { if (tumble) m.rotation.z = t * 6; else if (k === 'rocket') L.fx.puff(x - 0.2, 0.6, z, { vx: -1.5, life: 0.5, size: 0.14 }); m.position.y = 0.6 + Math.sin(t * 2 + i) * 0.04; });
      items.push({ group: 'Shot', name: k, make: () => { const m = makeShot(k), g = new THREE.Group(); g.add(m); m.position.y = -new THREE.Box3().setFromObject(m).min.y; return g; }, sym: true, note: 'shown resting on the ground; it is drawn in flight' });
    });
    { const x = X0 + 15, z = y.z0 + 3, m = makeMine(); L.place(m.group, x, z); L.label('Mine', x, z + 0.8); L.ticks.push((_, t) => { m.lamp.visible = t % 1 < 0.5; }); items.push({ group: 'Shot', name: 'mine', make: () => makeMine().group, sym: true }); }
    { const x = X0 + 18.5, z = y.z0 + 3; L.place(makeOil(3), x, z); L.label('Oil slick', x, z + 1); }
    ['sedan', 'van', 'pickup', 'sports'].forEach((key, i) => {
      const v = VEHICLES.find(q => q.key === key); if (!v) return;
      const car = v.make(v.color), x = X0 + 5 + i * 4.4, z = y.z0 + 6.6, gun = makeCarGun();
      L.place(car.group, x, z); L.count(car.tris);
      // (stood on the highest thing under it, a third of the way back from the nose: the bonnet, or the roof of a van)
      const top = new THREE.Box3().setFromObject(car.group), ray = new THREE.Raycaster(new THREE.Vector3(x + (top.max.x - x) * 0.45, 5, z), new THREE.Vector3(0, -1, 0)), hit = ray.intersectObject(car.group, true)[0];
      L.place(gun, x + (top.max.x - x) * 0.45, z, 0, hit ? hit.point.y : top.max.y); L.label(v.name + ' with the car gun', x, z + 1.3);
    });
    items.push({ group: 'Shot', name: 'car gun', make: () => makeCarGun(), note: 'ammunition box on one side' });
  }

  const gm = ground.mesh(undefined, false); gm.receiveShadow = true; L.scene.add(gm);
  return { stations, items };
}
