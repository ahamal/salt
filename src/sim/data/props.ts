// Street props: lamp posts, bins, benches, barrels and the rest, and how each takes a knock.
import { SIZE } from '../tuning';

export enum PropT { Lamp, Sign, Bin, Bench, Hydrant, Planter, Bollard, Crate, Barrel, FuelBarrel, Dumpster, Cone, BusStop, PhoneBox, PostBox, NewsBox, Lounger, Conifer, Tower, SignalPole }

export const PC_SOLID = 0, PC_BREAK = 1, PC_PUSH = 2, PC_VOLATILE = 3;

export interface PropDef {
  name: string; cls: number;
  /** Collision radius, height, and box size for drawing (length, height, width). */
  r: number; box: [number, number, number]; color: number;
  /** Car speed needed to break it, the fraction of speed the car loses, and damage to the car. */
  breakAt: number; slow: number; dmg: number;
  /** Mass relative to a compact car, for pushables. */
  mass: number;
}

export const PROPS: PropDef[] = [
  { name: 'Lamp post', cls: PC_BREAK, r: 0.1, box: [0.1, 2.2, 0.1], color: 0x3a3f45, breakAt: 3, slow: 0.12, dmg: 5, mass: 0 },
  { name: 'Sign', cls: PC_BREAK, r: 0.08, box: [0.08, 1.4, 0.08], color: 0x8d99a6, breakAt: 2, slow: 0.05, dmg: 2, mass: 0 },
  { name: 'Bin', cls: PC_BREAK, r: 0.2, box: [0.36, 0.5, 0.36], color: 0x2e5a3a, breakAt: 2, slow: 0.06, dmg: 2, mass: 0 },
  { name: 'Bench', cls: PC_BREAK, r: 0.3, box: [0.9, 0.35, 0.35], color: 0x7a5a36, breakAt: 2.5, slow: 0.08, dmg: 3, mass: 0 },
  { name: 'Hydrant', cls: PC_BREAK, r: 0.14, box: [0.22, 0.5, 0.22], color: 0xc0392b, breakAt: 3, slow: 0.1, dmg: 4, mass: 0 },
  { name: 'Planter', cls: PC_SOLID, r: 0.3, box: [0.58, 0.5, 0.58], color: 0x8f9296, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Bollard', cls: PC_SOLID, r: 0.14, box: [0.22, 0.6, 0.22], color: 0xd9a514, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Crate', cls: PC_PUSH, r: 0.32, box: [0.6, 0.6, 0.6], color: 0x9b7a4c, breakAt: 6, slow: 0.1, dmg: 3, mass: 0.25 },
  { name: 'Barrel', cls: PC_PUSH, r: 0.24, box: [0.45, 0.7, 0.45], color: 0x55606a, breakAt: 0, slow: 0, dmg: 0, mass: 0.2 },
  { name: 'Fuel barrel', cls: PC_VOLATILE, r: 0.24, box: [0.45, 0.7, 0.45], color: 0xd4421e, breakAt: 5, slow: 0, dmg: 0, mass: 0.2 },
  { name: 'Dumpster', cls: PC_PUSH, r: 0.5, box: [1.5, 0.8, 0.8], color: 0x2f6f4f, breakAt: 0, slow: 0, dmg: 0, mass: 1.6 },
  { name: 'Cone', cls: PC_PUSH, r: 0.14, box: [0.25, 0.4, 0.25], color: 0xff7a1a, breakAt: 0, slow: 0, dmg: 0, mass: 0.03 },
  // (placed by hand on a map, never scattered: each is solid where it stands)
  { name: 'Bus stop', cls: PC_SOLID, r: 0.6, box: [1.7, 1.5, 0.7], color: 0x2b3a4a, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Phone box', cls: PC_SOLID, r: 0.3, box: [0.54, 1.4, 0.54], color: 0x2471a3, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Post box', cls: PC_SOLID, r: 0.2, box: [0.36, 0.8, 0.36], color: 0x2471a3, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'News box', cls: PC_SOLID, r: 0.2, box: [0.34, 0.66, 0.3], color: 0xc0392b, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Sun lounger', cls: PC_PUSH, r: 0.3, box: [0.9, 0.35, 0.4], color: 0xf2efe6, breakAt: 0, slow: 0, dmg: 0, mass: 0.08 },
  { name: 'Conifer', cls: PC_SOLID, r: 0.3, box: [0.6, 2.0, 0.6], color: 0x2f6b2a, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Lifeguard tower', cls: PC_SOLID, r: 0.75, box: [1.5, 2.1, 1.4], color: 0xf2efe6, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  // (a traffic light's post: never in a map's list. The simulation stands one wherever the lane graph has a signal, and the lights are drawn there)
  { name: 'Signal post', cls: PC_SOLID, r: 0.11, box: [0.12, 2.4, 0.12], color: 0x2b2f33, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
];
// (sizes are written above as they were drawn; in the game everything is SIZE of that: see sim/tuning.ts)
for (const p of PROPS) { p.r *= SIZE; p.box = [p.box[0] * SIZE, p.box[1] * SIZE, p.box[2] * SIZE]; }

