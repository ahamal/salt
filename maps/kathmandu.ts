// Kathmandu: the whole city, in plain blocks. It is described in kathmandu.city.ts, its places are kept in kathmandu.places.json, and src/map/town.ts lays it out; docs/KATHMANDU.md says how and why.
import type { Recipe } from '../src/map/recipe';
import { buildPlan } from '../src/map/plan';
import { layCity, type Places } from '../src/map/town';
import { KATHMANDU } from './kathmandu.city';
import places from './kathmandu.places.json';
import { DURBAR } from './durbar';

/** The city as a list of shapes: what the map viewer shows, and the test looks over. */
export const kathmanduPlan = () => layCity(KATHMANDU, { ...(places as unknown as Places), Basantapur: DURBAR });
export const kathmandu: Recipe = {
  id: 'kathmandu',
  title: 'Kathmandu',
  status: 'current',
  about: 'The whole city in plain blocks, laid out from its streets. Detail comes once the layout is liked.',
  players: [4, 12],
  build: () => buildPlan(kathmanduPlan().plan),
};
