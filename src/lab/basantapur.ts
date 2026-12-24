// Basantapur in the lab: the whole palace square as the map of that name has it (maps/basantapur.ts), with every place named and people about to show its size. It
// is large, so it is put up only when somebody goes there. Nothing is drawn here: it is the map itself, drawn by the game.
import { basantapur, PLACES, ORIGIN, K } from '../../maps/basantapur';
import { buildWorld } from '../render/worldmesh';
import { settleAll } from '../render/art/settle';
import { fake, type LabApi } from './extra';
import { KIND_PED } from '../sim/defs';
import type { Station } from './lab';

/** Where the map's corner stands in the lab: west of Kathmandu's other pieces. */
const X = -220, Z = -34;
/** From (u, v) on the map to a spot in the lab. */
const at = (u: number, v: number): [number, number] => [X + ORIGIN.x + u * K, Z + ORIGIN.y + v * K];
const PEOPLE: [u: number, v: number][] = [[-2, 32], [4, 38], [14, 31], [24, 40.5], [30, 27], [-12, 28.6], [25, 4], [27, -3], [24.4, 12], [41, 12], [38, -8], [7, 2], [-8, 4], [13, -12], [3, -38], [-10, -27], [-10, -14], [-22, -42], [-29, -45], [-25, -31.6], [-44, -24], [-24, 8], [-46, 15], [-34, -1.2], [-49, 37.6], [-30, 39], [-22, 46], [31.5, -48], [46, -23], [55, 0], [56, 27], [52, 36], [76, 31], [84, 42], [92, 30.6], [98, 42], [38, 52], [40, 61], [38.4, 76], [40, 85], [66, 62], [84, 72]];

export function addBasantapur(L: LabApi): { stations: Station[]; open(): void } {
  let there = false;
  return {
    stations: ([['Whole square', 25, 10, [106, 0.4]], ['Basantapur square', 12, 34, [27, 0.8]], ['Kumari Ghar', -26, 42, [21, 0.7]], ['Nasal Chowk', 25, 4, [23, 0.7]], ['Shiva-Parvati', -34, -8, [22, 0.85]], ['Maju Dega', -34, 8, [24, 0.85]], ['Maru', -46, 26, [25, 0.85]], ['Golden gate', 2, -22, [25, 0.8]], ['The Kot', -25, -44, [22, 0.7]], ['Taleju', 42, -40, [26, 0.85]], ['Palace garden', 52, -2, [24, 0.8]], ['New Road', 88, 38, [27, 0.85]], ['Freak Street', 39, 66, [26, 0.95]]] as [string, number, number, [number, number]][]).map(([name, u, v, view]): Station => [name, ...at(u, v), view]),
    open() {
      if (there) return; there = true;
      const map = basantapur.build(), m = buildWorld(map); settleAll(m.group); m.water.visible = false; m.group.getObjectByName('ground:horizon')!.removeFromParent();
      m.group.position.set(X, -map.world.ground, Z); L.scene.add(m.group);
      m.group.traverse(o => { if (o.name === 'lit') { L.nightOnly.push(o); o.visible = L.isNight(); } }); L.ticks.push((_, t) => m.update(t));
      for (const [name, u, v, up] of PLACES) L.label(name, ...at(u, v), '', up);
      PEOPLE.forEach(([u, v], i) => { const [x, z] = at(u, v); L.figure(fake(KIND_PED, i % 12, 0xe67e22, i + 90), x, z, i * 2.4); });
    },
  };
}
