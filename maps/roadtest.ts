// Road test map: every road feature the lane graph must handle, on bare ground.
// Used by tests/lanes.test.ts; not offered to players.
import type { Recipe } from '../src/map/recipe';
import { World, Shape, Mat, Edge } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { RoadNet } from '../src/map/roads';

export const roadtest: Recipe = {
  id: 'roadtest',
  title: 'Road Test',
  status: 'test',
  about: 'Every kind of road, ramp and junction, for testing driving.',
  players: [1, 6],
  build: () => {
    const G = 3;
    const w = new World(96, 96, 10, G);
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) { w.set(x, y, 0, Shape.Cube, Mat.Dirt); w.set(x, y, 1, Shape.Cube, Mat.Dirt); w.set(x, y, 2, Shape.Cube, Mat.Pavement); }
    const net = new RoadNet(w);
    // outer loop, two-way
    net.road('street', 8, 8, 87, 9); net.road('street', 8, 86, 87, 87);
    net.road('street', 8, 8, 9, 87); net.road('street', 86, 8, 87, 87);
    // a north-south avenue and an east-west avenue: one signalled crossing
    net.road('avenue', 46, 8, 49, 87);
    net.road('avenue', 8, 60, 87, 63);
    // an east-west street
    net.road('street', 8, 30, 87, 31);
    // one-way pair between the north loop and the street
    net.road('oneway', 24, 8, 25, 31, { dir: 2 });
    net.road('oneway', 28, 8, 29, 31, { dir: 0 });
    // roundabout with three arms
    net.roundabout(64, 41, 72, 49);
    net.road('street', 67, 30, 68, 41);
    net.road('street', 67, 49, 68, 63);
    net.road('street', 72, 44, 87, 45);
    // elevated road over the avenue, with a ramp at each end
    net.road('street', 8, 74, 13, 77);
    net.ramp('expressway', 14, 74, 19, 77, 1, G);
    net.road('expressway', 20, 74, 75, 77, { z: G + 3 });
    net.ramp('expressway', 76, 74, 81, 77, 3, G);
    net.road('street', 82, 74, 87, 77);
    net.rails(20, 74, 75, 77, G + 3, Edge.Rail);
    const lanes = net.build();
    w.zones.push({ type: 'district', name: 'Road Test', x0: 0, y0: 0, x1: 95, y1: 95, l0: 0, l1: 9 });
    const spawns = [[12.5, 12.5], [83.5, 12.5], [12.5, 83.5], [83.5, 83.5], [40.5, 40.5], [56.5, 52.5], [30.5, 68.5], [76.5, 22.5]].map(([x, y]) => ({ x, y, z: G }));
    return { world: w, nav: new Nav(w), lanes, parking: [], spawns, spots: [], paveCells: [], props: [] };
  },
};
