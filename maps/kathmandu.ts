// Kathmandu: the whole city, in plain shapes. All of it is in kathmandu.json, which is edited in the map editor (edit.html) and with tools/plan.ts; docs/EDITOR.md says how.
import type { Recipe } from '../src/map/recipe';
import { buildPlan, type Plan } from '../src/map/plan';
import plan from './kathmandu.json';

export const kathmandu: Recipe = {
  id: 'kathmandu',
  title: 'Kathmandu',
  status: 'current',
  about: 'The whole city in plain shapes, laid out by hand in the map editor. Detail comes once the layout is settled.',
  players: [4, 12],
  build: () => buildPlan(plan as unknown as Plan),
};
