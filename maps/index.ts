// Every map recipe there is. tools/compile-maps.ts builds each into public/maps; the game lists them from index.json.
import type { Recipe } from '../src/map/recipe';
import { legacy } from './legacy';
import { roadtest } from './roadtest';
import { saltmarsh } from './saltmarsh';
import { miami } from './miami';
export const RECIPES: Recipe[] = [saltmarsh, miami, legacy, roadtest];
