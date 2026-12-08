// Fabric Test: the free-form world on one small map. A round stupa in a ring of thin houses,
// lanes leaving it at odd angles into a tangle of plots, a ring road and a street that bend,
// and houses whose fronts follow them. Used by tests/fabric.test.ts and for looking at
// (?map=fabrictest); not offered to players.
import type { Recipe } from '../src/map/recipe';
import { Mat } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { Shapes } from '../src/map/shapes';
import { Fabric } from '../src/map/fabric';
import { tidy } from '../src/map/tidy';
import type { Spot } from '../src/sim/gamemap';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = 112, G = 3;
export const STUPA = { x: 56, y: 50 };

export const fabrictest: Recipe = {
  id: 'fabrictest',
  title: 'Fabric Test',
  players: [2, 6],
  hidden: true,
  build: () => {
    const c = new City(N, N, 20, 9091, G);
    const { net, rng } = c;
    const sh = new Shapes(c), fab = new Fabric(c, rng);
    c.land(R(0, 0, N - 1, N - 1));

    // ---------------------------------------------------------------- roads: nothing straight
    const ring = net.path('avenue', [{ x: 12, y: 14 }, { x: 40, y: 8 }, { x: 74, y: 10 }, { x: 100, y: 16 }, { x: 104, y: 44 }, { x: 99, y: 78 }, { x: 102, y: 98 }, { x: 70, y: 103 }, { x: 36, y: 100 }, { x: 10, y: 96 }, { x: 8, y: 60 }, { x: 13, y: 36 }], 4, { closed: true });
    const cross = net.path('street', [{ x: 5, y: 77 }, { x: 24, y: 80 }, { x: 40, y: 86 }, { x: 58, y: 82 }, { x: 78, y: 88 }, { x: 101.4, y: 84 }], 2);
    c.afterRoads(1);
    // one paving everywhere between the roads, so the ground shows no pattern of squares
    c.each(R(2, 2, N - 3, N - 3), (x, y) => { if (c.use[c.i2(x, y)] === 0) c.paint(R(x, y, x, y), Mat.Brick); });
    fab.corridor(ring, 4 + 2.4); fab.corridor(cross, 2 + 2.4);

    // ---------------------------------------------------------------- the stupa, its walk, and the ring of houses
    const st = sh.roundStupa(STUPA.x, STUPA.y, { name: 'Great Stupa', r: 11 });
    fab.disc(STUPA.x, STUPA.y, 15.5, Mat.Stone);
    const gaps = [0.35, 1.5, 2.75, 3.9, 5.2];
    fab.ring(STUPA.x, STUPA.y, 15.5, 19.5, gaps);
    const inside = (x: number, y: number) => x > 4 && y > 4 && x < N - 4 && y < N - 4;
    for (const g of gaps) {
      const from = { x: STUPA.x + Math.cos(g) * 15, y: STUPA.y + Math.sin(g) * 15 }, out = { x: STUPA.x + Math.cos(g) * 21.5, y: STUPA.y + Math.sin(g) * 21.5 };
      fab.lane([from, out], 2, Mat.Stone);
      fab.grow(out, g + rng.range(-0.3, 0.3), { inside, width: 2, maxLen: 44, wander: 0.32, fork: 0.16 });
    }
    // a few more lanes in from the roads
    for (const [x, y, h] of [[20, 20, 0.9], [92, 22, 2.4], [94, 74, 3.6], [22, 72, -0.6], [48, 92, -1.4], [70, 93, -1.8], [30, 104, 1.2]]) fab.grow({ x, y }, h, { inside, width: 2, maxLen: 30, wander: 0.35, fork: 0.14 });

    // ---------------------------------------------------------------- plots
    fab.plots(R(4, 4, N - 5, N - 5), inside, 4.4, (poly, _s, n) => {
      const storeys = rng.int(2, 4), flat = rng.chance(0.65);
      void n;
      fab.house(poly, storeys, { roof: flat ? 'flat' : 'tile', stair: flat, tint: rng.int(0, 3) });
    });

    fab.seal({ x: 12.5, y: 14.5 });
    const extra: Spot[] = fab.roofs.filter((_, k) => k % 3 === 0).map(r => ({ x: r.x, y: r.y, z: r.z, cat: 'roof' as const }));
    c.w.zones.push({ type: 'district', name: 'Fabric Test', x0: 0, y0: 0, x1: N - 1, y1: N - 1, l0: 0, l1: 19 });
    c.w.zones.push({ type: 'place', name: 'the walk round the stupa', x0: STUPA.x - 16, y0: STUPA.y - 16, x1: STUPA.x + 16, y1: STUPA.y + 16, l0: G, l1: G, params: { kind: 'kora', cx: STUPA.x, cy: STUPA.y, r: 13.6 } });
    void st;
    const map = c.finish({ spawns: 12, street: 14, roof: 0, high: 0, car: 2 }, extra);
    tidy(map);
    return map;
  },
};
