import type { Recipe } from '../src/map/recipe';
import { legacy } from './legacy';
import { roadtest } from './roadtest';
import { saltmarsh } from './saltmarsh';

export const RECIPES: Recipe[] = [saltmarsh, legacy, roadtest];
