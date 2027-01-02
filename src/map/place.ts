// A place that is built by itself and stands in the city as well: Ason, Thamel, and every one after them. It is worked out about a nought of its own; whoever puts it down says where that is. So one file serves both, `?map=ason` and the
// city, and nothing of it is ever copied and changed there (docs/FINISH_KATHMANDU.md, step 2).
import type { PlanShape } from './plan';
import type { Piece } from './outline';
import type { GameMap } from '../sim/gamemap';

export interface Place {
  id: string;
  /** The ground it takes, streets and all: nothing of the city's is laid or built there. */
  ground: Piece[];
  /** What it is made of, and what there is to pick up. Nothing that only stands round it when it is alone. */
  shapes: PlanShape[]; spots: { x: number; y: number; type: number }[];
  /** What is drawn of it: its tiles and its people, added once the map's ground and solids are there. */
  draw(map: GameMap, X: number, Y: number): void;
}
/** Its shapes, standing where its nought is at X, Y. */
export const stand = (p: Place, X: number, Y: number): PlanShape[] => p.shapes.map(s => ({ ...s, id: `${p.id}.${s.id}`, x: s.x + X, y: s.y + Y }));
export const lying = (p: Place, X: number, Y: number) => p.spots.map(s => ({ ...s, x: s.x + X, y: s.y + Y }));
export const moved = (l: Piece[], X: number, Y: number): Piece[] => l.map(k => ({ out: k.out.map(q => [q[0] + X, q[1] + Y]), holes: k.holes.map(h => h.map(q => [q[0] + X, q[1] + Y])) }));
