// A recipe is a script that builds one map. Recipes are run by tools/compile-maps.ts at
// build time; the game itself only ever loads the compiled result.
import type { GameMap } from '../sim/gamemap';

export type MapStatus = 'current' | 'workshop' | 'archive' | 'test';

export interface Recipe {
  /** File name of the compiled map (without extension) and its id in menus. */
  id: string;
  /** Name shown to players. */
  title: string;
  /** Suggested player range, shown in the map picker. */
  players: [number, number];
  /**
   * Where the map stands: 'current' is part of the game being made and kept up to date; 'workshop' is where things are
   * tried and tested; 'archive' still opens, and shares the game's code, but its layout is no longer worked on;
   * 'test' is for the automatic tests alone, and not for looking at.
   * (Which maps players are offered is a separate matter: maps/offered.ts.)
   */
  status: MapStatus;
  /** One line on what it is for, shown on the dev page. */
  about: string;
  /** Its streets and pavements are the standard sizes (src/map/standard.ts), and the compiler holds it to that. */
  standard?: boolean;
  /** What has to be got ready before it is built, such as landmarks out of their drawings (src/map/marks.ts). */
  first?(): Promise<unknown>;
  build(): GameMap;
}
