// Temple Test: one of every shape the sloping-ground work added, on bare ground, with a ring
// road, a curving street and a tower with cut corners. Used by tests/templetest.test.ts and
// for looking at the shapes in the game (?map=templetest); not offered to players.
import type { Recipe } from '../src/map/recipe';
import { Mat } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { Shapes } from '../src/map/shapes';
import { tidy } from '../src/map/tidy';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = 96, G = 3;

export const templetest: Recipe = {
  id: 'templetest',
  title: 'Temple Test',
  players: [2, 6],
  hidden: true,
  build: () => {
    const c = new City(N, N, 20, 4242, G);
    const { net } = c;
    const sh = new Shapes(c);
    c.land(R(0, 0, N - 1, N - 1));

    // ---------------------------------------------------------------- roads
    net.road('street', 2, 2, 93, 3); net.road('street', 2, 92, 93, 93);
    net.road('street', 2, 2, 3, 93); net.road('street', 92, 2, 93, 93);
    // a street that wanders across the middle, between the temples and the hill
    net.path('street', [{ x: 3, y: 46 }, { x: 12, y: 43 }, { x: 24, y: 38.5 }, { x: 36, y: 37.5 }, { x: 48, y: 37 }, { x: 60, y: 37.5 }, { x: 72, y: 39 }, { x: 82, y: 43 }, { x: 93, y: 46 }], 2);
    c.afterRoads(1);
    c.paint(R(5, 5, 90, 90), Mat.Cobble);
    c.paint(R(6, 54, 40, 88), Mat.Grass);
    c.paint(R(38, 38, 58, 58), Mat.Grass);

    // ---------------------------------------------------------------- the shapes
    sh.stupa(24, 22, { name: 'Great Stupa' });
    sh.pagoda(70, 22, { name: 'Five-Roofed Temple', tiers: 5, plinthTiers: 5, base: 21, guards: true });
    sh.pond(R(40, 10, 54, 24), { name: 'Queen\'s Pond' });
    sh.shikhara(14, 49, { name: 'Stone Temple', size: 5, h: 7 });
    // a hill with a stone way up its east side and a small stupa on the crown
    sh.hill(24, 71, 14, 6, { name: 'Stupa Hill', steps: { from: 1, width: 3 }, flat: 5.5 });
    sh.stupa(24, 71, { name: 'Hilltop Stupa', terraces: 1, base: 7, domeR: 2.5, domeH: 2, harmika: 1, spireH: 2.5 });
    // prayer flags from the spire down to trees at the foot of the hill
    for (const [tx, ty] of [[39, 63], [10, 62], [12, 84], [38, 80]]) { c.tree(tx, ty); sh.flags(24.5, 71.5, 16, tx + 0.5, ty + 0.5, G + 2.7); }
    // a mound low enough to drive over
    sh.hill(48, 48, 8, 1.5, { name: 'Mound' });
    // a neighbourhood: a courtyard with a shrine, a row of houses, a water spout, and a lane stepping across
    sh.courtyard(R(58, 56, 72, 70), { name: 'Golden Courtyard', shrine: true });
    for (const [x0, st, roof] of [[58, 3, 'tile'], [65, 4, 'flat'], [72, 5, 'tile'], [79, 3, 'flat']] as const) sh.newariHouse(R(x0, 80, x0 + 5, 86), st, { roof });
    sh.hiti(R(77, 58, 84, 65), { name: 'Stone Spout' });
    for (let k = 0; k < 8; k++) c.walk(R(74 + k, 68 + k, 75 + k, 68 + k), Mat.Brick);
    sh.roundTower(48, 76, 2, 7, { name: 'White Tower' });
    sh.gate(R(1, 60, 4, 60), { name: 'West Gate' });
    sh.shrine(48, 64);
    c.carpark(R(60, 44, 68, 50), 0.4);
    c.kerbParking(0.06);

    c.w.zones.push({ type: 'district', name: 'Temple Test', x0: 0, y0: 0, x1: N - 1, y1: N - 1, l0: 0, l1: 19 });
    const map = c.finish({ spawns: 12, street: 14, roof: 4, high: 2, car: 3 });
    tidy(map);
    return map;
  },
};
