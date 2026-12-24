// The rest of the shared artwork for the lab, laid out in yards to the east of the stage, each with a station: people, what they carry
// and what they do in one street of yards; the city itself (streets, ground, plants, shore, places) in the next.
import * as THREE from 'three';
import { Build } from '../render/art/shapes';
import { PAL } from '../render/art/palette';
import { Figure, Look, Weapon, FigState } from '../render/art/people';
import { FX } from '../render/art/fx';
import { icon, ICON_NAMES, PICKUP_PIC, PICKUP_NAME } from '../render/art/icons';
import { makePickup, makeShot, makeMine, makeOil, makeCarGun, ShotKind } from '../render/art/items';
import { VEHICLES, CarDrive, VehicleArt } from '../render/art/vehicles';
import { lookFor } from '../render/chars';
import { PEOPLE } from '../sim/data/people';
import { KIND_PLAYER, KIND_PED, KIND_COP } from '../sim/defs';
import { STREET, Thing, makeTrafficLight, makeBroken } from '../render/art/street';
import { SURFACES, makeSwatch, makeJunction, makeStairs, makeRamp, makeMound, makeBend, makeBridge, makeConifer, makeShrub, makeFlowerBed, makeBeach, makePier, makePool, makeCanal, makeMarina, makeHorizon } from '../render/art/ground';
import { makeTree } from '../render/art/props';
import { PLACES, makeBeachSet } from '../render/art/places';
import { makeUnbuilt, UNBUILT, UNBUILT_NAMES, STYLES } from '../render/art/buildings';
import type { Item } from './audit';

export interface LabApi {
  scene: THREE.Scene; fx: FX;
  place<T extends THREE.Object3D>(o: T, x: number, z: number, h?: number, y?: number): T;
  label(text: string, x: number, z: number, kind?: '' | 'head', y?: number): void;
  count(n: number): void;
  ticks: ((dt: number, t: number) => void)[];
  figure(look: Look, x: number, z: number, h?: number, ring?: boolean): Figure;
  nightOnly: THREE.Object3D[];
  isNight(): boolean;
  /** Add a button to one of the panel's rows. */
  button(row: string, text: string, fn: () => void): HTMLButtonElement;
}

const W = 46;

/** Somebody as the game would dress them: what they are (KIND_), their role in the city if they have one, their colour, a number of their own. */
export const fake = (kind: number, role: number | null, color: number, id: number, swat = false) => lookFor({ id, kind, color, player: 0, swat, ai: role === null ? null : { role, skin: PAL.skin[id % PAL.skin.length] } } as any);

export function addExtras(L: LabApi): { stations: [string, number, number][]; items: Item[] } {
  const stations: [string, number, number][] = [], items: Item[] = [];
  const ground = new Build();
  /** One street of yards, from X0 eastwards: those named, in the order they are written below. */
  const street = (X0: number, want: string[]) => {
  const CX = X0 + W / 2;
  let cursor = -17;
  /** A new yard: a slab of ground with a heading and a station. Returns the z of its near edge and its far edge. */
  const yard = (name: string, head: string, depth: number, color: number = PAL.pavement) => {
    const z0 = cursor; cursor += depth + 1.5;
    ground.box(W, 0.3, depth, CX, -0.15, z0 + depth / 2, color);
    L.label(head, CX, z0 + 0.5, 'head'); stations.push([name, CX - 8, z0 + depth / 2 + 1.5]);
    return { z0, z1: z0 + depth, mid: z0 + depth / 2 };
  };
  const person = (look: Look, set?: (s: FigState) => void, frames = 40) => () => { const f = new Figure(look); f.calm = true; if (set) set(f.s); f.update(0); for (let i = 0; i < frames; i++) f.update(1 / 60); return f.root; };

  /** Lay things out in rows across a yard, each with its name under it and an entry on the check sheet. */
  const rows = (things: Thing[], z0: number, rowDepth = 3.2, facing = Math.PI / 2) => {
    let x = X0 + 2, z = z0;
    for (const t of things) {
      const wd = Math.max((t.wide ?? 1) + 1.5, t.name.length * 0.24 + 0.5); // (room for its name)
      if (x + wd > X0 + W - 1) { x = X0 + 2; z += rowDepth; }
      const o = t.make(); L.place(o, x + wd / 2, z, facing); L.label(t.name, x + wd / 2, z + 1.1);
      items.push({ group: t.group, name: t.name, make: t.make, sym: t.sym, expect: t.expect, note: t.note, loose: t.loose });
      x += wd;
    }
    return z + rowDepth;
  };
  const groupOf = (list: Thing[], g: string) => list.filter(t => t.group === g);

  // ---------------------------------------------------------------- 3. pictures, pickups, the two new weapons
  if (want.includes('Pickups')) {
    const y = yard('Pickups', 'PICKUPS: the thing itself over its crate. The same things are drawn as pictures for the display.', 9);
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
    L.button('pictures', 'Show them all', () => {
      over.innerHTML = ''; over.style.display = '';
      const close = document.createElement('button'); close.textContent = 'Close'; close.onclick = () => { over.style.display = 'none'; }; over.appendChild(close);
      const note = document.createElement('span'); note.textContent = '  One set of pictures: at 128, 48 and 24 pixels, on dark and on light.'; over.appendChild(note);
      const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,300px);gap:12px;margin-top:12px'; over.appendChild(grid);
      for (const n of ICON_NAMES) {
        const cell = document.createElement('div'); cell.style.cssText = 'border:1px solid #2a3550;padding:8px';
        const t = document.createElement('div'); t.textContent = n; cell.appendChild(t);
        for (const bg of ['#0b1320', '#f3efe6']) { const row = document.createElement('div'); row.style.cssText = `background:${bg};display:flex;align-items:center;gap:10px;padding:6px;margin-top:4px`; for (const sz of [128, 48, 24]) { const c = icon(n, 128, '', bg === '#0b1320'); const im = document.createElement('img'); im.src = c.toDataURL(); im.width = im.height = sz; row.appendChild(im); } cell.appendChild(row); }
        grid.appendChild(cell);
      }
    });
  }

  // ---------------------------------------------------------------- 4. people: everybody, and the poses that were missing
  if (want.includes('Line-up')) {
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
      ['Under arrest', fake(KIND_PLAYER, null, 0xffd23f, 24), s => { s.down = 1; s.act = 'arrest'; }],
      ['Starting and stopping', fake(KIND_PLAYER, null, 0x3ec1d3, 25), (s, t) => { s.speed = t % 1.6 < 0.8 ? 3.2 : 0; }],
    ];
    P.forEach(([name, look, set, lift], i) => {
      const x = X0 + 2.2 + (i % 13) * 3.3, z = y.z0 + 8 + Math.floor(i / 13) * 2.4, f = L.figure({ ...look, weapon: 'none' }, x, z, 0);
      f.root.position.y = lift ?? 0; if (name === 'Skating') { const b = new Build().box(0.42, 0.03, 0.13, 0, 0.02, 0, 0x8e5a2b).mesh(); L.place(b, x, z); }
      L.ticks.push((_, t) => set(f.s, t)); L.label(name, x, z + 0.8);
    });
    // one weapon changed for another
    { const x = X0 + 2.2 + 7 * 3.3, z = y.z0 + 10.4, f = L.figure({ ...fake(KIND_PLAYER, null, 0xff5e5b, 31), weapon: 'pistol' }, x, z, 0, true), ws: Weapon[] = ['pistol', 'smg', 'shotgun', 'rocket', 'flamer', 'electro']; let was = -1;
      L.ticks.push((_, t) => { const k = Math.floor(t / 1.3); if (k !== was) { was = k; f.setWeapon(ws[k % ws.length]); } }); L.label('Changing weapon', x, z + 0.8); }
    // a body fading away
    { const x = X0 + 2.2 + 5 * 3.3, z = y.z0 + 10.4, f = L.figure(fake(KIND_PED, 0, 0xe67e22, 30), x, z, 0); f.s.dead = true; L.ticks.push((_, t) => { const u = t % 5; f.fade(u < 3 ? 1 : Math.max(0, 1 - (u - 3) / 2)); f.root.position.y = u < 3 ? 0 : -0.1 * Math.min(1, (u - 3) / 2); }); L.label('A body fades before it goes', x, z + 0.8); }
  }

  // ---------------------------------------------------------------- 5. things in flight, and what a car can carry
  if (want.includes('Projectiles')) {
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
      L.place(car.group, x, z); L.count(car.tris); car.group.updateMatrixWorld(true);
      // (stood on the highest thing under it, a third of the way back from the nose: the bonnet, or the roof of a van)
      // (measured from the car's own length: its box takes in the light its headlamps throw ahead, which put the gun on the road in front)
      const half = ((car as any).spec?.L ?? 1.8) / 2, gx = x + half * 0.45;
      const hit = new THREE.Raycaster(new THREE.Vector3(gx, 5, z), new THREE.Vector3(0, -1, 0)).intersectObject((car as any).body ?? car.group, true).find(h => h.object.visible && h.point.y > 0.2);
      L.place(gun, gx, z, 0, hit ? hit.point.y : 0.6); L.label(v.name + ' with the car gun', x, z + 1.3);
    });
    items.push({ group: 'Shot', name: 'car gun', make: () => makeCarGun(), note: 'ammunition box on one side' });
  }

  // ---------------------------------------------------------------- 6. the street: more props, the edges, and things broken
  if (want.includes('Street furniture')) {
    const y = yard('Street furniture', 'STREET FURNITURE, EDGES, AND THINGS BROKEN', 22);
    let z = rows(groupOf(STREET, 'Prop'), y.z0 + 3.2, 4.4);
    z = rows(groupOf(STREET, 'Edge'), z, 3.2, 0);
    rows(groupOf(STREET, 'Broken'), z, 3.2, 0);
    { const x = X0 + W - 9, zz = y.z0 + 16; L.place(makeBroken('hydrant'), x, zz); L.label('A broken hydrant throws water', x, zz + 1.1); L.ticks.push(dt => L.fx.jet(x, 0.1, zz, dt)); }
    // a traffic light that changes
    { const t = makeTrafficLight(), x = X0 + W - 4, zz = y.z0 + 16; L.place(t.group, x, zz, Math.PI / 2); L.label('It changes: green, amber, red', x, zz + 1.1);
      L.ticks.push((_, tm) => { const u = tm % 9, on = u < 4 ? 2 : u < 5 ? 1 : 0; t.lamps.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.setHex(i === on ? m.userData.on : 0x1c1e22)); }); }
  }

  // ---------------------------------------------------------------- 7. the ground
  if (want.includes('Ground')) {
    const y = yard('Ground', 'EVERY SURFACE: each with somebody standing on it', 17, 0x2b2d31);
    SURFACES.forEach((sf, i) => {
      const x = X0 + 3 + (i % 9) * 4.9, z = y.z0 + 4 + Math.floor(i / 9) * 4.6, g = makeSwatch(sf);
      L.place(g, x, z, 0, 0.02); L.label(sf.name, x, z + 1.9);
      if (sf.pattern !== 'ribs' && sf.pattern !== 'water' && sf.pattern !== 'pool') { const f = L.figure(fake(i % 3 ? KIND_PED : KIND_PLAYER, i % 3 ? i % 23 : null, [0xffd23f, 0xe74c3c, 0x3498db][i % 3], 40 + i), x + 0.5, z + 0.3, 0.6, i % 3 === 0); f.root.position.y = 0.02; }
      items.push({ group: 'Ground', name: sf.name, make: () => { const q = makeSwatch(sf); q.position.y = sf.pattern === 'ribs' ? 0 : sf.pattern === 'grate' ? 0.54 : 0.3; const w = new THREE.Group(); w.add(q); return w; }, sym: false, note: 'a sample square' });
    });
  }
  if (want.includes('Junction')) {
    const y = yard('Junction', 'A JUNCTION: kerbs, crossings, stop lines, arrows, bays, kerb paint, covers, lights', 24, PAL.pavement);
    const jx = CX, jz = y.mid + 0.6, J = makeJunction(4, 9); L.place(J, jx, jz, 0, 0.01);
    // (each stands on a corner with its arm reaching over the road that arrives beside it)
    for (const [sx, sz, h] of [[1, 1, Math.PI / 2], [-1, 1, Math.PI], [-1, -1, -Math.PI / 2], [1, -1, 0]] as [number, number, number][]) {
      const t = makeTrafficLight(); L.place(t.group, jx + sx * 2.5, jz + sz * 2.5, h, 0.01);
      L.ticks.push((_, tm) => { const u = (tm + (sx * sz > 0 ? 0 : 6)) % 12, on = u < 5 ? 2 : u < 6 ? 1 : 0; t.lamps.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.setHex(i === on ? m.userData.on : 0x1c1e22)); });
    }
    const wait = (key: string, x: number, z: number, h: number) => { const v = VEHICLES.find(q => q.key === key); if (!v) return; const c = v.make(v.color); L.place(c.group, jx + x, jz + z, h, 0.01); L.count(c.tris); };
    wait('taxi', -4.6, 1, 0); wait('sedan', -7.2, 1, 0); wait('bus', 5.6, -1, Math.PI); wait('compact', -1, -6.5, Math.PI / 2); wait('van', 1, 6.5, -Math.PI / 2);
    STREET.filter(t => t.name === 'Manhole cover' || t.name === 'Drain').forEach((t, i) => L.place(t.make(), jx + (i ? 2.3 : -0.9), jz + (i ? 5.5 : 0.8), 0, 0.012));
    STREET.filter(t => t.name === 'Sign: stop' || t.name === 'Parking meter' || t.name === 'Post box' || t.name === 'Bus stop').forEach((t, i) => L.place(t.make(), jx + [2.6, 6.3, -3.4, -7][i], jz + [-3.2, -2.5, 2.6, -2.9][i], [Math.PI, -Math.PI / 2, Math.PI / 2, -Math.PI / 2][i], 0.01));
  }
  if (want.includes('Shapes')) {
    const y = yard('Shapes', 'THE SHAPES THE WORLD IS BUILT FROM: stairs, a ramp, smooth ground, a hip roof, a bend, a bridge', 14, PAL.pavement);
    const put = (o: THREE.Object3D, x: number, name: string, z = y.mid) => { L.place(o, X0 + x, z); L.label(name, X0 + x, y.z1 - 0.9); };
    put(makeStairs(), 4, 'Stairs'); put(makeRamp(), 11, 'Ramp');
    { const v = VEHICLES.find(q => q.key === 'compact'); if (v) { const c = v.make(v.color); L.place(c.group, X0 + 11, y.mid, 0, 0.56); c.group.rotation.z = Math.atan2(1, 3); } }
    put(makeMound(), 19.5, 'Smooth ground (slope cells)'); put(makeMound(true), 26, 'Hip roof');
    // (the hill's rim would lie on the yard's own surface and flicker: it stands a hair above; the roof sits on walls)
    L.scene.children[L.scene.children.length - 2].position.y = 0.012; L.scene.children[L.scene.children.length - 1].position.y = 0.8; L.place(new Build().box(2.9, 0.8, 2.9, 0, 0.4, 0, 0xb9a48c).mesh(), X0 + 26, y.mid); put(makeBend(), 30, 'A bend', y.z0 + 3); put(makeBridge(), 40.5, 'A bridge over a road');
    L.figure(fake(KIND_PLAYER, null, 0xffd23f, 1), X0 + 5.6, y.mid, 0, true).root.position.y = 1.0; // (on the deck at the top: on the steps themselves the ring under a player is cut by each tread)
    L.figure(fake(KIND_PED, 0, 0xe74c3c, 5), X0 + 19.5, y.mid, 0.5).root.position.y = 1.11;
  }

  // ---------------------------------------------------------------- 8. plants, water, the beach
  if (want.includes('Plants')) {
    const y = yard('Plants', 'PLANTS AND WATER: trees, shrubs, a flower bed; a beach, a pier, a pool, a canal', 30, PAL.grass);
    const things: Thing[] = [
      { name: 'Conifer', group: 'Plant', make: makeConifer, sym: true }, { name: 'Round tree', group: 'Plant', make: () => makeTree('round').group, wide: 1.6 }, { name: 'Palm', group: 'Plant', make: () => makeTree('palm').group, wide: 1.6 },
      { name: 'Shrub, small', group: 'Plant', make: () => makeShrub(0) }, { name: 'Shrub', group: 'Plant', make: () => makeShrub(1) }, { name: 'Shrub, large', group: 'Plant', make: () => makeShrub(2) },
      { name: 'Flower bed', group: 'Plant', make: makeFlowerBed, wide: 2.2 }, { name: 'Hedge', group: 'Plant', make: () => STREET.find(t => t.name === 'Hedge')!.make(), wide: 2.2 },
    ];
    for (const t of things) if (t.name === 'Round tree' || t.name === 'Palm' || t.name === 'Hedge') t.group = '';
    let x = X0 + 2; for (const t of things) { const wd = (t.wide ?? 1) + 2; L.place(t.make(), x + wd / 2, y.z0 + 4, 0); L.label(t.name, x + wd / 2, y.z0 + 5.4); if (t.group) items.push({ group: t.group, name: t.name, make: t.make, sym: t.sym }); x += wd; }
    L.place(makePool(), X0 + 8, y.z0 + 10.5, 0, 0.01); L.label('Pool', X0 + 8, y.z0 + 12.8);
    L.place(makeCanal(), X0 + 30, y.z0 + 10.5, 0, 0.01); L.label('Canal bank', X0 + 30, y.z0 + 12.8);
    const bz = y.z0 + 20; L.place(makeBeach(W), CX, bz, 0, 0.02); L.label('Beach: sand, the wet band, broken foam, deeper water further out', CX, bz - 5.2);
    L.place(makePier(), X0 + 34, bz - 0.5, 0, 0.02); L.label('Pier', X0 + 36, bz + 1.5);
    for (const key of ['speedboat', 'dinghy']) { const v = VEHICLES.find(q => q.key === key); if (!v) continue; const c = v.make(v.color), bx = X0 + (key === 'dinghy' ? 32.4 : 22), z = bz + (key === 'dinghy' ? 5 : 5.5); L.place(c.group, bx, z, key === 'dinghy' ? Math.PI / 2 : 0.3, 0.01); L.ticks.push((_, t) => { c.group.position.y = 0.01 + Math.sin(t * 1.3 + bx) * 0.02; c.group.rotation.z = Math.sin(t * 1.1 + bx) * 0.03; }); }
    for (const px of [5, 9.5, 14]) { const p = makeTree('palm'); L.place(p.group, X0 + px, bz - 4.4); }
    L.figure({ ...fake(KIND_PED, 3, 0xff7675, 61), weapon: 'none' }, X0 + 16, bz + 2.6, 1).s.swim = true;
  }

  // ---------------------------------------------------------------- 9. the effects that were missing, each running by itself
  const STILL: CarDrive = { speed: 0, steer: 0, accel: 0, lat: 0, brake: false, night: false, siren: false };
  const veh = (key: string, x: number, z: number, h = 0, y = 0): VehicleArt | null => { const v = VEHICLES.find(q => q.key === key); if (!v) return null; const c = v.make(v.color); L.place(c.group, x, z, h, y); L.count(c.tris); return c; };
  if (want.includes('More effects')) {
    const y = yard('More effects', 'MORE EFFECTS, each running by itself', 22, PAL.road);
    const z1 = y.z0 + 4, z2 = y.z0 + 9.5, z3 = y.z0 + 15, z4 = y.z0 + 20;
    // the flamer, and somebody it has set alight
    { const x = X0 + 3, f = L.figure({ ...fake(KIND_PLAYER, null, 0xffd23f, 1), weapon: 'flamer' }, x, z1, 0, true), v = L.figure(fake(KIND_PED, 0, 0x3498db, 9), x + 3.4, z1, Math.PI);
      L.ticks.push((dt, t) => { const on = t % 4 < 2.6; if (on) L.fx.flameJet(x + 0.35, 0.42, z1 + 0.1, 0, dt); v.s.act = 'burn'; L.fx.burning(x + 3.4, 0.2, z1, dt); void f; });
      L.label('Flamer; somebody on fire', x + 1.6, z1 + 1.2); }
    // the electro gun's arc
    { const x = X0 + 11, f = L.figure({ ...fake(KIND_PLAYER, null, 0x3ec1d3, 3), weapon: 'electro' }, x, z1, 0, true); L.figure(fake(KIND_PED, 15, 0x7b241c, 12), x + 3, z1, Math.PI);
      L.ticks.push((_, t) => { if (t % 3 < 1.8) L.fx.arc(x + 0.42, 0.46, z1 + 0.09, x + 3, 0.5, z1); void f; }); L.label('Electro arc', x + 1.5, z1 + 1.2); }
    // a rocket and its trail
    { const m = makeShot('rocket'), x0 = X0 + 18, x1 = X0 + 27; L.scene.add(m); L.label('Rocket trail', (x0 + x1) / 2, z1 + 1.2);
      L.ticks.push((dt, t) => { const u = (t % 2.2) / 2.2, x = x0 + (x1 - x0) * Math.min(1, u * 1.6); m.visible = u < 0.625; m.position.set(x, 0.5, z1); if (m.visible) L.fx.rocketTrail(x, 0.5, z1, 0, dt); else if (u < 0.64) L.fx.explosion(x1, 0.1, z1, 1.2); }); }
    // glass, blood, and the sparkles
    { const x = X0 + 32, pane = new Build().box(0.06, 1.0, 1.6, 0, 0.5, 0, 0x9fd3e6).mesh(); L.place(pane, x, z1); let was = 0;
      L.ticks.push((_, t) => { const k = Math.floor(t / 3.5); pane.visible = t % 3.5 > 1.2; if (k !== was) { was = k; L.fx.glass(x, 0.6, z1, 1, 0); } }); L.label('Glass breaking', x, z1 + 1.2); }
    { const x = X0 + 36.5; let was = 0; L.ticks.push((_, t) => { const k = Math.floor(t / 6); if (k !== was) { was = k; L.fx.bloodMark(x + (k % 3) * 0.7 - 0.7, 0.02, z1); } }); L.label('Blood mark', x, z1 + 1.2); }
    { const x = X0 + 41, f = L.figure(fake(KIND_PLAYER, null, 0xc77dff, 5), x, z1, 0, true); L.ticks.push((dt, t) => { if (Math.random() < 18 * dt) L.fx.sparkle(x, 0.3, z1, 0xff4fa0); if (t % 3 < 0.03) L.fx.sparkle(x + 2, 0.1, z1, 0x55efc4, 10, 0.3); if ((t + 1.5) % 3 < 0.03) L.fx.sparkle(x + 3.4, 0.1, z1, 0xffe08a, 10, 0.3); void f; }); L.label('Double damage; revive; pickup taken', x + 1.6, z1 + 1.2); }
    // a skid, dust, exhaust
    { const c = veh('sports', X0 + 4, z2); if (c) { let lastX = 0; L.ticks.push((dt, t) => { const u = t % 5, x = X0 + 4 + Math.min(u, 2.2) * 6.5 - Math.max(0, u - 0.9) ** 2 * 1.4 * (u < 2.2 ? 1 : 0), brake = u > 0.9 && u < 2.2; const px = u < 2.2 ? x : X0 + 4 + 2.2 * 6.5 - 1.3 ** 2 * 1.4; c.group.position.x = px; c.update(dt, { ...STILL, speed: u < 2.2 ? 6 : 0, brake, accel: brake ? -8 : 0 }); if (brake && Math.abs(px - lastX) > 0.28) { lastX = px; L.fx.skid(px - 0.6, 0.012, z2, 0, 0.62, 0.3); } if (u < 0.05) lastX = 0; }); L.label('Skid marks and tyre smoke', X0 + 10, z2 + 1.4); } }
    { const x0 = X0 + 22, c = veh('pickup', x0, z2); ground.box(14, 0.02, 2.4, x0 + 6, 0.012, z2, PAL.sand); if (c) L.ticks.push((dt, t) => { const u = (t % 4) / 4, x = x0 + u * 12; c.group.position.x = x; c.update(dt, { ...STILL, speed: 3 }); if (Math.random() < 30 * dt) L.fx.dust(x - 0.8, 0.03, z2 + (Math.random() < 0.5 ? 0.3 : -0.3)); }); L.label('Dust on sand', x0 + 6, z2 + 1.6); }
    { const x = X0 + 40, c = veh('taxi', x, z2); if (c) L.ticks.push((dt) => { c.update(dt, STILL); if (Math.random() < 9 * dt) L.fx.exhaust(x - 0.95, 0.16, z2 + 0.22, 0); }); L.label('Exhaust at idle', x, z2 + 1.4); }
    // a crash, and every prop breaking
    { const x = X0 + 4; let was = 0; const wall = new Build().box(0.4, 1.0, 2.4, 0, 0.5, 0, 0xa8553f).mesh(); L.place(wall, x + 2, z3); const c = veh('compact', x, z3);
      if (c) L.ticks.push((dt, t) => { const u = t % 4, px = x - 3 + Math.min(u, 0.7) * 5.6 - (u > 0.7 ? Math.min(0.4, (u - 0.7) * 1.5) : 0); c.group.position.x = px; c.update(dt, { ...STILL, speed: u < 0.7 ? 5 : 0, accel: u > 0.7 && u < 0.9 ? -20 : 0 }); const k = Math.floor((t - 0.7) / 4); if (k !== was && u >= 0.7) { was = k; L.fx.crash(x + 1.75, 0.35, z3, -1, 0, true); } }); L.label('A crash', x, z3 + 1.6); }
    (['lamp', 'sign', 'bin', 'bench', 'hydrant', 'crate', 'fuel'] as const).forEach((k, i) => {
      const x = X0 + 12 + i * 4.6, whole = STREET.find(t => t.name.toLowerCase().includes(k === 'fuel' ? 'no such' : k === 'lamp' ? 'no such' : k)) ?? null, broken = makeBroken(k); L.place(broken, x, z3);
      void whole; let was = -1; L.ticks.push((_, t) => { const u = (t + i * 0.9) % 7, kk = Math.floor((t + i * 0.9) / 7); broken.visible = u > 0.1; if (kk !== was) { was = kk; L.fx.propBreak(k, x, 0, z3, 1, 0); } });
      L.label('Breaking: ' + k, x, z3 + 1.6);
    });
    // water: a wake and bubbles are on the beach; here, the damage smoke of each stage
    [0, 1, 2, 3].forEach(n => { const x = X0 + 5 + n * 5.2, c = veh('sedan', x, z4) as any; if (!c) return; c.setDamage?.(n); L.ticks.push((dt) => { c.update(dt, STILL); L.fx.damage(n, x + 0.6, 0.55, z4, dt); }); L.label(['Sound', 'Dented: white wisps', 'Failing: grey smoke', 'Wreck: black smoke and fire'][n], x, z4 + 1.4); });
  }

  // ---------------------------------------------------------------- 10. what vehicles do
  if (want.includes('Vehicle states')) {
    const y = yard('Vehicle states', 'WHAT VEHICLES DO: damage on each family, sirens, lights, flying, afloat, leaning, the turret, doors, working parts', 33.5, PAL.road);
    const z1 = y.z0 + 4.5, z2 = y.z0 + 10.5, z3 = y.z0 + 17, z4 = y.z0 + 24;
    // the wreck and the failing stage of each body family
    ['van', 'truck', 'bus', 'pickup', 'taxi', 'sports'].forEach((key, i) => { for (const n of [2, 3]) { const x = X0 + 4 + i * 7.2 + (n - 2) * 3.4, c = veh(key, x, z1, Math.PI / 2) as any; if (!c) continue; c.setDamage?.(n); L.ticks.push((dt) => { c.update(dt, STILL); L.fx.damage(n, x, 0.6, z1 + 0.5, dt); }); } L.label(key + ': failing, and wrecked', X0 + 5.7 + i * 7.2, z1 + 2.6); });
    // everything with a siren, going
    ['cop', 'policebike', 'swat', 'ambulance', 'fire'].forEach((key, i) => { const x = X0 + 4 + i * 6.4, c = veh(key, x, z2); if (!c) return; L.ticks.push((dt) => c.update(dt, { ...STILL, siren: true, night: L.isNight() })); L.label((VEHICLES.find(q => q.key === key)?.name ?? key) + ': siren', x, z2 + 1.5); });
    // a motorbike leaning round a circle, a tank turning its turret, a taxi with its sign
    { const c = veh('moto', X0 + 38, z2); if (c) L.ticks.push((dt, t) => { const a = t * 1.1, r = 2.2; c.group.position.set(X0 + 40 + Math.cos(a) * r, 0, z2 + Math.sin(a) * r); c.group.rotation.y = -(a + Math.PI / 2); c.update(dt, { ...STILL, speed: 2.4, steer: 0.55, lat: 2.6, night: L.isNight() }); }); L.label('Leaning into a turn', X0 + 40, z2 + 3.2); }
    { const c = veh('tank', X0 + 6, z3); if (c) L.ticks.push((dt, t) => c.update(dt, { ...STILL, turret: Math.sin(t * 0.7) * 1.4, night: L.isNight() })); L.label('The turret turns apart from the hull', X0 + 6, z3 + 1.8); }
    ['taxi', 'icecream', 'bus', 'news', 'tow'].forEach((key, i) => { const x = X0 + 14 + i * 6.2, c = veh(key, x, z3); if (!c) return; L.ticks.push((dt, t) => c.update(dt, { ...STILL, night: L.isNight(), brake: t % 3 < 1 })); L.label((VEHICLES.find(q => q.key === key)?.name ?? key) + ': lights at night, braking', x, z3 + 1.8); });
    // doors, an abandoned car, and the parts that work
    { const zd = y.z0 + 30; ['sedan', 'van', 'taxi', 'pickup', 'truck', 'cop', 'ambulance'].forEach((key, i) => { const x = X0 + 3 + i * 3.4, c = veh(key, x, zd, Math.PI); if (c) L.ticks.push((dt, t) => c.update(dt, { ...STILL, door: (window as any).__doorHold ?? Math.max(0, Math.sin(t * 1.6 + i)) })); }); // (facing left, so that the driver's side is the side seen)
      L.label('The driver\'s door opens and shuts', X0 + 13, zd + 1.5);
      { const x = X0 + 28, c = veh('compact', x, zd, Math.PI - 0.3); if (c) L.ticks.push(dt => c.update(dt, { ...STILL, door: 0.55 })); L.label('Abandoned: door ajar, lights off', x, zd + 1.5); }
      { const x = X0 + 33, c = veh('news', x, zd); if (c) L.ticks.push(dt => c.update(dt, { ...STILL, work: 1 })); L.label('The dish turns', x, zd + 1.5); }
      { const x = X0 + 38, c = veh('fire', x, zd); if (c) L.ticks.push((dt, t) => c.update(dt, { ...STILL, work: 0.5 - 0.5 * Math.cos(t * 0.8) })); L.label('The ladder rises', x, zd + 1.6); }
      { const x = X0 + 43, c = veh('tow', x, zd); if (c) L.ticks.push((dt, t) => c.update(dt, { ...STILL, work: 0.5 - 0.5 * Math.cos(t * 0.9) })); L.label('The boom lifts', x, zd + 1.5); } }
    // a helicopter in the air over its shadow
    { const c = veh('heli', X0 + 8, z4), sh = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); L.place(sh, X0 + 8, z4, 0, 0.03);
      if (c) L.ticks.push((dt, t) => { const u = t % 12, h = u < 3 ? u : u < 9 ? 3 : 12 - u, x = X0 + 8 + (u > 3 && u < 9 ? Math.sin((u - 3) / 6 * Math.PI * 2) * 3 : 0); c.group.position.set(x, Math.max(0, h) * 0.9, z4); c.group.rotation.z = u > 3 && u < 9 ? -Math.cos((u - 3) / 6 * Math.PI * 2) * 0.16 : 0; sh.position.x = x; sh.scale.setScalar(1 - h * 0.08); c.update(dt, { ...STILL, rotor: Math.min(1, h + 0.4), night: L.isNight() }); });
      L.label('Helicopter: lifts off, tilts as it moves, lands; its shadow under it', X0 + 9, z4 + 2.6); }
    // a boat at speed on water
    { const x0 = X0 + 22; ground.box(22, 0.02, 4.4, x0 + 10, 0.012, z4, PAL.water); const c = veh('speedboat', x0, z4);
      if (c) L.ticks.push((dt, t) => { const u = (t % 6) / 6, x = x0 + 1 + u * 18; c.group.position.set(x, 0.02 + Math.sin(t * 5) * 0.015, z4); c.group.rotation.z = 0.1; c.update(dt, { ...STILL, speed: 5 }); if (Math.random() < 40 * dt) L.fx.wake(x - 0.7, 0.03, z4, 0, 5); if (u > 0.96) L.fx.bubbles(x0 + 19, 0.03, z4, dt); });
      L.label('A boat at speed: bow up, a wake', x0 + 10, z4 + 2.8); }
  }

  // ---------------------------------------------------------------- the shore: a marina, a slip, a tree struck, a car sinking, and beyond the map
  if (want.includes('Shore')) {
    const y = yard('Shore', 'THE SHORE: a marina and a slip, a tree struck by a car, a car sinking; and what lies beyond the map', 26, PAL.water);
    ground.box(W, 0.3, 7, CX, -0.148, y.z0 + 3.5, PAL.pavement);
    const qz = y.z0 + 7;
    L.place(makeMarina(), X0 + 12, qz, 0, 0.004); L.label('Marina, and a slip into the water', X0 + 15, qz - 1);
    [['speedboat', -3.4, 4.7, 0], ['dinghy', 3.3, 4.8, Math.PI], ['speedboat', 3.5, 8.2, 0], ['dinghy', -3.2, 8.1, 0]].forEach(([key, dx, dz, h], i) => { const c = veh(key as string, X0 + 12 + (dx as number), qz + (dz as number), h as number, 0.16); if (c) L.ticks.push((_, t) => { c.group.position.y = 0.16 + Math.sin(t * 1.2 + i) * 0.02; c.group.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.03; }); });
    // a car driving into a tree: the tree shakes and sheds leaves; it does not break
    { const tx = X0 + 30, tz = y.z0 + 3.4, tr = makeTree('round'); L.place(tr.group, tx, tz); const c = veh('compact', tx - 4, tz); let was = -1;
      if (c) L.ticks.push((dt, t) => { const u = t % 5, hit = u > 0.8, px = tx - 4.2 + Math.min(u, 0.8) * 3.7 - (hit ? Math.min(0.35, (u - 0.8) * 1.2) : 0); c.group.position.x = px; c.update(dt, { ...STILL, speed: hit ? 0 : 4 });
        const k = Math.floor(t / 5), since = u - 0.8; if (hit && k !== was) { was = k; for (let i = 0; i < 10; i++) L.fx.chunk(tx + (Math.random() - 0.5) * 0.8, 1.4 + Math.random() * 0.5, tz + (Math.random() - 0.5) * 0.8, (Math.random() - 0.3) * 1.5, 0.5, (Math.random() - 0.5) * 1.5, { size: [0.07, 0.01, 0.05], color: 0x3f7a35, life: 2.5, gy: 0 }); L.fx.crash(tx - 0.25, 0.3, tz, -1, 0); }
        const sh = hit && since < 1.2 ? Math.sin(since * 22) * 0.09 * (1 - since / 1.2) : 0; tr.top.rotation.z = sh; tr.top.rotation.x = sh * 0.6; });
      L.label('A tree struck: it shakes and sheds leaves', tx - 1.5, tz + 1.8); }
    // a car that has gone into the water
    { const x = X0 + 30, z = qz + 5, c = veh('sedan', x, z, 0.4, 0.02);
      if (c) L.ticks.push((dt, t) => { const u = t % 8, k = Math.min(1, u / 4.5); c.group.position.y = 0.02 - k * k * 1.0; c.group.rotation.z = -k * 0.5; c.group.rotation.x = k * 0.12; c.update(dt, STILL); if (u < 6.5) L.fx.bubbles(x + 0.3, 0.03, z, dt * (1 + k * 2)); if (u < 0.05) L.fx.splash(x, 0.05, z, 1.6); });
      L.label('A car sinking: nose first, bubbles after', x, z + 2.2); }
    L.place(makeHorizon(W), CX, qz + 19, Math.PI, 0.004); L.label('Beyond the map: the sea paling to a horizon, low hills (look south from here)', CX, qz + 17.5);
  }

  // ---------------------------------------------------------------- 11. what dresses each kind of named place
  {
    const per = 6, pitch = 7.6, rowD = 9.6, nrow = Math.ceil(PLACES.length / per);
    const y = yard('Not used yet', 'NOT USED YET: designs for places and buildings that no map has so far', nrow * rowD + 21, 0x6d6a66);
    PLACES.forEach((p, i) => {
      const x = X0 + 3.9 + (i % per) * pitch, z = y.z0 + 5 + Math.floor(i / per) * rowD;
      const g = p.make(), lit = g.getObjectByName('lit'); L.place(g, x, z, 0, 0.005); L.label(p.name, x, z + 3.2);
      if (lit) L.ticks.push(() => { lit.visible = L.isNight(); });
      items.push({ group: 'Place', name: p.name, make: p.make, loose: true, note: 'a lot with separate things on it' });
    });
    const bz = y.z0 + 5 + nrow * rowD; L.place(makeBeachSet(), X0 + 8, bz, 0, 0.005); L.label('The beach set: towels, parasols, loungers, a lifeguard tower, a net, boards, a shower', X0 + 8, bz + 3.9);
    { const all = UNBUILT.flatMap(k => STYLES[k].map((st, i) => ({ k, st, i }))), p = Math.min(7.2, (W - 6) / all.length); all.forEach(({ k, st, i }, n) => { const a = makeUnbuilt(k, STYLES[k].length * 3 + i), x = X0 + 3 + p * (n + 0.5); L.place(a.group, x, bz + 9); L.count(a.tris); L.nightOnly.push(a.lit); L.label(UNBUILT_NAMES[k] + ', ' + st, x, bz + 12.6); }); }
    items.push({ group: 'Place', name: 'Beach set', make: makeBeachSet, loose: true, note: 'a strip of sand with separate things on it' });
  }

  };
  street(30, ['Pickups', 'Line-up', 'Projectiles', 'More effects', 'Vehicle states']);
  street(30 + W + 4, ['Street furniture', 'Ground', 'Junction', 'Shapes', 'Plants', 'Shore', 'Not used yet']);

  const gm = ground.mesh(undefined, false); gm.receiveShadow = true; L.scene.add(gm);
  return { stations, items };
}
