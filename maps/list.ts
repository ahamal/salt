// Every map recipe there is. tools/compile-maps.ts builds each into public/maps; the game lists them from index.json.
// Each is only read when it is asked for: some do a good deal of work as they are read, and building one map need not wait for the others. (index.ts reads them all.)
import type { Recipe } from '../src/map/recipe';

const FILES: Record<string, () => Promise<Record<string, unknown>>> = {
  amaravati: () => import('./amaravati'), kathmandu: () => import('./kathmandu'), valley: () => import('./valley'), k3: () => import('./k3'), k4: () => import('./k4'), ason: () => import('./ason'), thamel: () => import('./thamel'), durbar: () => import('./durbar'), kyard: () => import('./kyard'), micro: () => import('./micro'),
  saltmarsh2: () => import('./saltmarsh2'), saltmarsh: () => import('./saltmarsh'), miami: () => import('./miami'), roadtest: () => import('./roadtest'), bendtest: () => import('./bendtest'), widetest: () => import('./widetest'),
};
export const IDS = Object.keys(FILES);
export async function recipe(id: string): Promise<Recipe> {
  const f = FILES[id]; if (!f) throw new Error(`there is no map "${id}" (there are: ${IDS.join(', ')})`);
  const r = (await f())[id] as Recipe; await r.first?.(); return r;
}
