// A map as the simulation runs it: the block world, the walking grid, the lane graph, and
// the sockets where players, pickups, parked vehicles and props are put. Built by a recipe
// (maps/*.ts) through src/map, compiled to public/maps, and loaded with src/map/format.ts.
import type { World } from './world';
import type { Nav, P3 } from './nav';
import type { LaneGraph } from './lanes';
import type { PropPlace } from './defs';

export interface Spot extends P3 { cat: 'street' | 'roof' | 'high' | 'car' }
export interface ParkSpot { x: number; y: number; z: number; h: number; /** Vehicle type to park here; random if absent. */ type?: number }
export interface GameMap {
  world: World; nav: Nav; lanes: LaneGraph; parking: ParkSpot[]; spawns: P3[]; spots: Spot[];
  /** Pavement cells (y * width + x) where pedestrians may appear. */
  paveCells: number[];
  /** Street furniture and loose objects. */
  props: PropPlace[];
}
