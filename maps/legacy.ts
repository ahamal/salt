// The original procedural island, kept as the regression baseline until the
// hand-designed district replaces it.
import type { Recipe } from '../src/map/recipe';
import { generateMap } from '../src/sim/mapgen';

export const legacy: Recipe = {
  id: 'legacy',
  title: 'Legacy Island',
  players: [2, 6],
  build: () => generateMap(11),
};
