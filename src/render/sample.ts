// A building of the game's, standing alone: for the lab, or any page that shows one. It is not drawn here. A little world is
// made with nothing in it but that one building, and the game's own drawer (blocks.ts) is asked to draw it, exactly as it does on
// a map. So whatever is changed in blocks.ts or kathmandu.ts shows here and on every map alike.
import * as THREE from 'three';
import { World, Shape, Mat } from '../sim/world';
import type { GameMap } from '../sim/gamemap';
import { buildBlocks } from './blocks';
import { settleAll } from './art/settle';

export interface Sample {
  /** What it is called in the lab. */
  name: string;
  /** What blocks.ts is told, as a map's 'block' record would tell it. */
  art: string; place?: string; sign?: string; signs?: string; roof?: string; tint?: number; seed?: number; play?: boolean;
  /** Belongs to one city only: the lab and the dev page show it with that city. */
  city?: 'kathmandu';
  /** Its size in blocks: along the front, deep, and storeys high. */
  w: number; d: number; h: number;
}
/** Every kind of building the game draws, one of each look. (Not here: those that are the shape of one map, a stadium, a car park, a big wheel, the Shed. They are seen on Saltmarsh.) */
export const SAMPLES: Sample[] = [
  { name: 'Newari house, tiled roof', art: 'newari', roof: 'x', tint: 0, city: 'kathmandu', w: 7, d: 6, h: 3 },
  { name: 'Newari house, gable to the street', art: 'newari', roof: 'y', tint: 1, city: 'kathmandu', w: 6, d: 7, h: 4 },
  { name: 'Newari house, flat roof', art: 'newari', roof: 'flat', tint: 2, signs: 'चिया पसल', play: true, city: 'kathmandu', w: 7, d: 6, h: 3 },
  { name: 'Concrete shop-house', art: 'concrete', roof: 'flat', tint: 1, signs: 'BLUE YAK BAR|चिया|MAPS', city: 'kathmandu', w: 5, d: 6, h: 4 },
  { name: 'Concrete hotel', art: 'concrete', roof: 'flat', tint: 4, signs: 'HOTEL SKY KITE|होटल|MONEY', city: 'kathmandu', w: 7, d: 6, h: 5 },
  { name: 'Walk-up', art: 'tenement', w: 8, d: 5, h: 4 },
  { name: 'Townhouse', art: 'townhouse', w: 6, d: 5, h: 3 },
  { name: 'Shops', art: 'shops', sign: 'MERCER ROW', w: 6, d: 5, h: 2 },
  { name: 'Flats', art: 'flats', w: 7, d: 5, h: 4 },
  { name: 'Office, ribbon glass', art: 'office', seed: 30, w: 6, d: 5, h: 5 },
  { name: 'Office, stone grid', art: 'office', seed: 31, w: 6, d: 5, h: 5 },
  { name: 'Office, glass tower', art: 'office', seed: 32, w: 6, d: 5, h: 6 },
  { name: 'Cafe', art: 'diner', sign: 'CAFE', w: 5, d: 4, h: 1 },
  { name: 'Warehouse', art: 'warehouse', sign: 'BONDED STORE', w: 7, d: 6, h: 2 },
  { name: 'Police station', art: 'hall', place: 'police', sign: 'POLICE', w: 7, d: 5, h: 2 },
  { name: 'City hall', art: 'hall', place: 'cityhall', sign: 'CITY HALL', w: 7, d: 5, h: 3 },
  { name: 'Bank', art: 'hall', place: 'bank', sign: 'BANK', w: 7, d: 5, h: 3 },
  { name: 'Motel', art: 'hall', place: 'motel', sign: 'MOTEL', w: 8, d: 4, h: 2 },
  { name: 'Diner', art: 'hall', place: 'diner', sign: 'DINER', w: 7, d: 4, h: 1 },
  { name: 'Gas station shop', art: 'hall', place: 'gas', sign: 'GAS', w: 5, d: 4, h: 1 },
  { name: 'Clock tower', art: 'clocktower', w: 4, d: 4, h: 6 },
  { name: 'The Needle', art: 'needle', w: 6, d: 6, h: 8 },
  { name: 'Containers', art: 'container', w: 5, d: 2, h: 2 },
  { name: 'Trailer', art: 'trailer', w: 4, d: 2, h: 1 },
  { name: 'Kiosk', art: 'kiosk', w: 2, d: 2, h: 1 },
];

export interface SampleArt { group: THREE.Group; tris: number; /** The windows that are lit at night: shown only then. */ lit: THREE.Object3D[]; w: number; d: number }
/** The building, standing at its own middle with its front to +z and its foot at 0. */
export function makeSample(s: Sample): SampleArt {
  const M = 4, G = 1, w = new World(s.w + M * 2, s.d + M * 2, G + s.h + 2, G), mat = s.art === 'container' ? Mat.Container : Mat.Wall;
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) w.set(x, y, 0, Shape.Cube, Mat.Pavement);
  for (let y = M; y < M + s.d; y++) for (let x = M; x < M + s.w; x++) for (let l = G; l < G + s.h; l++) w.set(x, y, l, Shape.Cube, mat);
  const { name, w: _w, d: _d, h, play, city: _c, ...say } = s;
  w.zones.push({ type: 'deco', name, x0: M, y0: M, x1: M + s.w - 1, y1: M + s.d - 1, l0: G, l1: G + h, params: { kind: 'block', storeys: h, front: 2, seed: 31, play: play ? 1 : 0, ...say } });
  const skins = buildBlocks({ world: w } as GameMap, m => m)!, group = new THREE.Group(), lit: THREE.Object3D[] = [];
  skins.group.position.set(-(M + s.w / 2), -G, -(M + s.d / 2)); group.add(skins.group);
  skins.group.traverse(o => { if (o.name === 'lit') lit.push(o); });
  settleAll(group);
  return { group, tris: skins.tris, lit, w: s.w, d: s.d };
}
