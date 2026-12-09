// The original procedural island, kept as the regression baseline until the
// hand-designed district replaces it.
import type { Recipe } from '../src/map/recipe';
import { generateMap } from '../src/map/island';

export const legacy: Recipe = {
  id: 'legacy',
  title: 'Legacy Island',
  players: [2, 6],
  hidden: true, // put away for now: not offered in the menus (?map=legacy still opens it)
  build: () => generateMap(11),
};
