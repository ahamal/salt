// A quarter is drawn in tiles: each holds what some twelve blocks square of it are made of, as measures and not as shapes, and is drawn from them when somebody comes near (render/tiles.ts), away from the game's
// own thread (render/tileworker.ts). A map names its tiles; what is in them is in files of its own beside the map (tools/compile-maps.ts), one for each patch of 48 blocks, so that a city is never read whole.
import type { GameMap } from '../sim/gamemap';

/** (`mark`: a landmark, drawn when the map was built and kept whole in a file of its own) */
export type TileKind = 'ason' | 'thamel' | 'plain' | 'green' | 'real' | 'mark';
export interface TileData {
  kind: TileKind;
  /** Where the nought of its measures is, and the height of the street there. */
  x: number; y: number; z: number;
  /** The measures: what they are is for each kind's drawing to know. */
  p: object;
  /** How many corners its drawing had when the map was built, and which of them had to be moved so that no two surfaces lie in one plane (render/drawtile.ts). */
  n?: number; fix?: string;
}
export interface Tile {
  /** The ground it covers, how high it reaches, and how many triangles it is. */
  box: [x0: number, y0: number, x1: number, y1: number]; high: number; tris: number;
  /** The file it is in, and which it is in there. */
  f: string; n: number;
  /** What is in it, while the map is being built. */
  data?: TileData;
}
const PATCH = 48;
/** Add a tile to a map that is being built: its middle and about how far it reaches (the builder measures it once it has been drawn). */
export function addTile(map: GameMap, data: TileData, x: number, y: number, r: number) {
  const f = `${Math.max(0, Math.floor(x / PATCH))}_${Math.max(0, Math.floor(y / PATCH))}`, all = (map.tiles ??= []);
  all.push({ box: [x - r, y - r, x + r, y + r], high: 8, tris: 0, f, n: all.filter(t => t.f === f).length, data });
}
/** What goes in each file. */
export function tileFiles(map: GameMap): Map<string, string> {
  const by = new Map<string, TileData[]>(); for (const t of map.tiles ?? []) { const l = by.get(t.f) ?? []; by.set(t.f, l); l[t.n] = t.data!; }
  return new Map([...by].map(([f, l]) => [f, JSON.stringify(l)]));
}
