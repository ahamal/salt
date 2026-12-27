// The maps players are offered, in the menus and by both match servers: those of every game in src/flavor.ts, which is the one place that says so.
// Every other map still opens by its address (?map=<id>). Kept apart from index.ts so that the server need not load the maps' own code.
import { FLAVORS } from '../src/flavor';
export const OFFERED = FLAVORS.flatMap(f => f.maps);
