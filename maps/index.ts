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
import { k3 } from './k3';
import { k4 } from './k4';
import { ason } from './ason';
import { thamel } from './thamel';
export const RECIPES: Recipe[] = [kathmandu, valley, k3, k4, ason, thamel, durbar, kyard, micro, saltmarsh2, saltmarsh, miami, roadtest, bendtest];
