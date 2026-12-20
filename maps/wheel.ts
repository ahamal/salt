// The bare shape of new Saltmarsh at any size, for the size test (docs/level/SALTMARSH.md 4.2):
// a ring road, four streets set off like a pinwheel, a square in the middle with the power item
// on a bridge over the Cut, and four quarters of plain blocks with three spawn pockets each.
// Not offered to players and not in RECIPES: tools/levelstats.ts builds it as "wheel:<land>".
import { Mat } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import type { GameMap, Spot, Spawn, ParkSpot } from '../src/sim/gamemap';
import { Wp, PT } from '../src/sim/data/weapons';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export function wheel(land: number): GameMap {
  const m = 12, N = land + 2 * m, G = 3, c = new City(N, N, 8, 4242, G), { net } = c;
  const a = m, b = m + land - 1, cx = Math.floor(N / 2);
  c.land(R(a, a, b, b));
  c.water(R(cx - 1, 0, cx + 1, N - 1));
  // ring, square, arms
  net.road('avenue', a + 2, a + 2, b - 2, a + 6); net.road('avenue', a + 2, b - 6, b - 2, b - 2);
  net.road('avenue', a + 2, a + 2, a + 6, b - 2); net.road('avenue', b - 6, a + 2, b - 2, b - 2);
  const s0 = cx - 14, s1 = cx + 13;
  net.roundabout(s0, s0, s1, s1);
  net.road('street', cx + 5, a + 7, cx + 6, s0 - 1); net.road('street', cx - 6, s1 + 1, cx - 5, b - 7);
  net.road('street', a + 7, cx, s0 - 1, cx + 1); net.road('street', s1 + 1, cx, b - 7, cx + 1);
  c.afterRoads(1);
  // the island: paving either side of the Cut, and the bridge with the prize
  c.walk(R(s0 + 2, s0 + 2, cx - 2, s1 - 2), Mat.Plaza); c.walk(R(cx + 2, s0 + 2, s1 - 2, s1 - 2), Mat.Plaza);
  c.walk(R(cx - 1, cx - 4, cx + 1, cx - 3), Mat.Wood, G);
  // footbridges half way along each reach
  for (const y of [Math.round((a + 7 + s0) / 2), Math.round((s1 + b - 7) / 2)]) c.walk(R(cx - 1, y, cx + 1, y + 1), Mat.Wood, G);
  // quarters: plain blocks eight square, four apart, between the ring and the arms
  const spawns: Spawn[] = [], spots: Spot[] = [], parking: ParkSpot[] = [];
  const q0 = a + 8, q1 = b - 8;
  const quarters: [Rect, number, number][] = [
    [R(q0 + 1, q0 + 1, cx - 4, cx - 2), -1, -1], [R(cx + 9, q0 + 1, q1 - 1, cx - 2), 1, -1],
    [R(q0 + 1, cx + 4, cx - 9, q1 - 1), -1, 1], [R(cx + 4, cx + 4, q1 - 1, q1 - 1), 1, 1]];
  const strong = [Wp.Flame, Wp.Rocket, Wp.Rocket, Wp.Electro], strong2 = [PT.Armor, Wp.Grenade, Wp.Grenade, PT.Armor];
  quarters.forEach(([r, sx, sy], qi) => {
    const free = (x: number, y: number) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && !(Math.abs(x - cx) < 20 && Math.abs(y - cx) < 20);
    for (let y = r.y0 + 2; y + 7 <= r.y1; y += 12) for (let x = r.x0 + 2; x + 7 <= r.x1; x += 12) {
      if (!free(x - 3, y - 3) || !free(x + 10, y + 10)) continue;
      c.building(R(x, y, x + 7, y + 7), 2, qi, { access: 'none' });
    }
    // three pockets: the far corner, and the two corners beside it, each with a weapon and a car
    const fx = sx < 0 ? r.x0 : r.x1, fy = sy < 0 ? r.y0 : r.y1, nx = sx < 0 ? r.x1 : r.x0, ny = sy < 0 ? r.y1 : r.y0;
    const pts: [number, number][] = [[fx, fy], [nx - sx * -6, fy], [fx, ny - sy * -6]].map(([x, y]) => [Math.max(r.x0, Math.min(r.x1, x)) + 0.5, Math.max(r.y0, Math.min(r.y1, y)) + 0.5]);
    pts.forEach(([x, y], k) => {
      spawns.push({ x, y, z: G, h: Math.atan2(cx - y, cx - x) });
      spots.push({ x: x - sx * 3, y: y - sy * 3, z: G, cat: 'street', type: k % 2 ? Wp.Shotgun : Wp.SMG });
      parking.push({ x: x - sx * 1.5, y: y + sy * 2.5, z: G, h: 0, type: 1 });
    });
    const mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2;
    spots.push({ x: Math.floor(mx) + 0.5, y: Math.floor(my) - 0.5, z: G, cat: 'street', type: strong[qi], secs: 40 });
    spots.push({ x: Math.floor(mx - sx * 9) + 0.5, y: Math.floor(my + sy * 9) - 0.5, z: G, cat: 'street', type: strong2[qi], secs: 35 });
    spots.push({ x: Math.floor(mx + sx * 9) + 0.5, y: Math.floor(my - sy * 9) - 0.5, z: G, cat: 'street', type: PT.Health, secs: 25 });
  });
  for (const [x, y] of [[a + 4, a + 4], [b - 4, a + 4], [a + 4, b - 4], [b - 4, b - 4]]) spots.push({ x: x + 0.5, y: y + 0.5, z: G, cat: 'car', type: PT.CarMG, secs: 30 });
  const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
  // (only what can be stood on and reached; the bare shape is not worth more care than that)
  const ok = (p: { x: number; y: number; z: number }) => { const n = map.nav.nodeAt(p.x, p.y, p.z); return n >= 0 && map.nav.reach[n] === 1; };
  map.spawns = spawns.filter(ok); map.spots = spots.filter(ok); map.parking = parking.filter(ok); map.props = [];
  map.power = { x: cx + 0.5, y: cx - 3, z: G, name: 'the bridge', kinds: [PT.Double], every: 110, first: 60 };
  return map;
}
