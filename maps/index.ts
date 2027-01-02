// Every recipe, read at once: for the tests and tools that go through them all. Whoever wants one map asks for it by name (list.ts), which is far quicker.
import { IDS, recipe } from './list';
export const RECIPES = await Promise.all(IDS.map(recipe));
