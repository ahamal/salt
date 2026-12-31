// The Kathmandu valley, laid out for playing: described in valley.city.ts, its places kept in valley.places.json (and those it shares with the first city in kathmandu.places.json), and laid out by src/map/town.ts.
import type { Recipe } from '../src/map/recipe';
import { buildPlan } from '../src/map/plan';
import { layCity, type Places } from '../src/map/town';
import { VALLEY } from './valley.city';
import shared from './kathmandu.places.json';
import own from './valley.places.json';
import { DURBAR, tiled } from './durbar';

export const valleyPlan = () => { const laid = layCity(VALLEY, { ...(shared as unknown as Places), ...(own as unknown as Places), Basantapur: DURBAR }); tiled(laid.plan.shapes, 'Durbar block'); return laid; };
export const valley: Recipe = { id: 'valley', title: 'Kathmandu valley (new layout, grey)', status: 'workshop', about: 'The new layout, after the real map: in plain blocks, to drive round and find fault with.', players: [4, 12], build: () => buildPlan(valleyPlan().plan) };
