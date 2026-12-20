// Every map recipe there is. tools/compile-maps.ts builds each into public/maps; the game lists them from index.json.
import type { Recipe } from '../src/map/recipe';
import { legacy } from './legacy';
import { roadtest } from './roadtest';
import { saltmarsh } from './saltmarsh';
import { saltmarsh2 } from './saltmarsh2';
import { miami } from './miami';
import { templetest } from './templetest';
import { kathmandu } from './kathmandu';
import { fabrictest } from './fabrictest';
import { micro } from './micro';
export const RECIPES: Recipe[] = [saltmarsh2, saltmarsh, miami, kathmandu, legacy, roadtest, templetest, fabrictest, micro];
