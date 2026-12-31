// Kathmandu, the third map (K3): the first go at real streets and real shapes with small houses. It is kept as it was laid out on 30 December 2026, every shape of it in k3.plan.json, to be walked
// beside the fourth (k4.ts), which came of it. The streets are traced from OpenStreetMap (© OpenStreetMap contributors, ODbL).
import type { Recipe } from '../src/map/recipe';
import type { Plan } from '../src/map/plan';
import plan from './k3.plan.json';
import { peopled } from './k4';

export const k3: Recipe = { id: 'k3', title: 'Kathmandu K3', status: 'workshop', about: 'The third Kathmandu, as it was first laid out: the size of the first, the places of the second, real streets and real shapes, and small houses.', players: [4, 12], build: () => peopled(plan as unknown as Plan) };
