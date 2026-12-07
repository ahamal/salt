import type { Recipe } from '../src/map/recipe';
import { legacy } from './legacy';
import { roadtest } from './roadtest';
import { saltmarsh } from './saltmarsh';
import { miami } from './miami';

export const RECIPES: Recipe[] = [saltmarsh, miami, legacy, roadtest];
