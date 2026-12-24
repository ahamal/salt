// Bent roads: a round loop, an S-bend, a small round one-way loop and a signalled crossing with a straight avenue, on bare
// ground. For tests/curves.test.ts, and for looking at how bent roads are drawn.
import type { Recipe } from '../src/map/recipe';
import type { GameMap } from '../src/sim/gamemap';
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { RoadNet } from '../src/map/roads';

function build(): GameMap {
  const G = 3, N = 112;
  const w = new World(N, N, 8, G);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { w.set(x, y, 0, Shape.Cube, Mat.Dirt); w.set(x, y, 1, Shape.Cube, Mat.Dirt); w.set(x, y, 2, Shape.Cube, Mat.Pavement); }
  const net = new RoadNet(w);
  // a round loop, two lanes each way
  const ring: { x: number; y: number }[] = [];
  for (let k = 0; k < 16; k++) ring.push({ x: 56 + Math.cos((k / 16) * Math.PI * 2) * 40, y: 56 + Math.sin((k / 16) * Math.PI * 2) * 40 });
  net.path('avenue', ring, 4, { closed: true });
  // a straight avenue through the middle, out past the loop both ways to a turning circle
  net.road('avenue', 54, 9, 57, 102);
  net.roundabout(52, 2, 59, 9); net.roundabout(52, 102, 59, 109);
  // an S-bend from the loop's west side to the avenue
  const bend: { x: number; y: number }[] = [];
  for (let x = 17; x <= 57.5; x += 2.25) bend.push({ x, y: 56 + (x > 20 && x < 50 ? 6 * Math.sin(((x - 20) / 30) * Math.PI * 2) * Math.sin(((x - 20) / 30) * Math.PI) : 0) });
  net.path('street', bend, 2);
  // a small round one-way loop with no junction on it, radius 12
  const small: { x: number; y: number }[] = [];
  for (let k = 0; k < 12; k++) small.push({ x: 76 + Math.cos((k / 12) * Math.PI * 2) * 12, y: 56 + Math.sin((k / 12) * Math.PI * 2) * 12 });
  net.path('oneway', small, 1, { closed: true });
  const lanes = net.build();
  const spawns = [[30, 30], [82, 30], [30, 82], [82, 82], [60, 40], [60, 72], [76, 56], [40, 56]].map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, z: G }));
  return { world: w, nav: new Nav(w), lanes, parking: [], spawns, spots: [], paveCells: [], props: [] };
}

export const bendtest: Recipe = {
  id: 'bendtest',
  title: 'Bend Test',
  status: 'test',
  about: 'Bent roads and round loops, for testing driving and traffic on them.',
  players: [1, 8],
  build,
};
