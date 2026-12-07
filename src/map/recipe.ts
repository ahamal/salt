// A recipe is a script that builds one map. Recipes are run by tools/compile-maps.ts at
// build time; the game itself only ever loads the compiled result.
import type { GameMap } from '../sim/gamemap';

export interface Recipe {
  /** File name of the compiled map (without extension) and its id in menus. */
  id: string;
  /** Name shown to players. */
  title: string;
  /** Suggested player range, shown in the map picker. */
  players: [number, number];
  /** Test maps are compiled but not offered in the menu. */
  hidden?: boolean;
  build(): GameMap;
}
