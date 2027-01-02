// A map as the simulation runs it: the block world, the walking grid, the lane graph, and
// the sockets where players, pickups, parked vehicles and props are put. Built by a recipe
// (maps/*.ts) through src/map, compiled to public/maps, and loaded with src/map/format.ts.
import type { World } from './world';
import type { Nav, P3 } from './nav';
import type { LaneGraph } from './lanes';
import type { PropPlace } from './defs';
import type { Tile } from '../map/tiles';

export interface Spot extends P3 {
  cat: 'street' | 'roof' | 'high' | 'car';
  /** A pickup placed by hand: what lies here, and how many seconds until it returns once taken (absent or 0: the usual for its kind). Without a type, the kind is dealt from the list for the category. */
  type?: number; secs?: number;
}
/** Where a player appears. Placed by hand, it says which way they face and, in a team match, whose side it is. */
export interface Spawn extends P3 {
  /** The way they face on appearing; any way, if absent. */
  h?: number;
  /** The side (0 or 1) that comes back here in a team match; either, if absent. */
  team?: number;
}
/** The one place where the power item appears on a clock: its name for the call, what it gives (in turn), seconds between appearances, and when the first is. */
export interface PowerSpot extends P3 { name: string; kinds: number[]; every: number; first: number }
/** A vehicle delivered to the map at a set time, with a call. */
export interface Arrival { x: number; y: number; z: number; h: number; type: number; at: number; name: string }
export interface ParkSpot { x: number; y: number; z: number; h: number; /** Vehicle type to park here; random if absent. */ type?: number }
export interface GameMap {
  world: World; nav: Nav; lanes: LaneGraph; parking: ParkSpot[]; spawns: Spawn[]; spots: Spot[];
  /** Placed by hand, on maps designed for it (docs/LEVEL_DESIGN.md): the timed power item, the zones of a capture match, and vehicles that arrive late. */
  power?: PowerSpot; capZones?: P3[]; arrivals?: Arrival[];
  /** Pavement cells (y * width + x) where pedestrians may appear. */
  paveCells: number[];
  /** Street furniture and loose objects. */
  props: PropPlace[];
  /** Quarters that are drawn in tiles, near ones first (map/tiles.ts), and where their files are, once the map has been loaded. */
  tiles?: Tile[]; tilesAt?: string; /** Which making of them: a number that changes whenever what is in them does. */ tilesV?: string; /** While it is being built: files that go beside its tiles, by name (the landmarks, map/marks.ts). */ blobs?: Map<string, Uint8Array>;
}
