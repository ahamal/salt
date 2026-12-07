import type { Recipe } from '../src/map/recipe';
import { legacy } from './legacy';
import { roadtest } from './roadtest';
import { saltmarsh } from './saltmarsh';
import { marazul } from './marazul';

export const RECIPES: Recipe[] = [saltmarsh, marazul, legacy, roadtest];
