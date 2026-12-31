// Every map recipe there is. tools/compile-maps.ts builds each into public/maps; the game lists them from index.json.
import type { Recipe } from '../src/map/recipe';
import { roadtest } from './roadtest';
import { bendtest } from './bendtest';
import { saltmarsh } from './saltmarsh';
import { saltmarsh2 } from './saltmarsh2';
import { miami } from './miami';
import { micro } from './micro';
import { kyard } from './kyard';
import { kathmandu } from './kathmandu';
import { durbar } from './durbar';
import { valley } from './valley';
export const RECIPES: Recipe[] = [kathmandu, valley, durbar, kyard, micro, saltmarsh2, saltmarsh, miami, roadtest, bendtest];
