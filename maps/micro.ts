// The yard: a small map for looking at how the pieces go together, before a city is made of them.
// Open it with ?map=micro&view=1.
//
// Everything that reads as an object is placed here by hand, one line each: nothing is scattered.
// The map says so with a 'manual' zone, and the ground's own sprinkles (drains, stains, shrubs,
// towels, meters and the rest: src/render/ground.ts) are then left off.
//
// Four blocks round a crossroads:
//   north-west  a street of buildings, one of each common kind, an alley and a back lane
//   north-east  a paved square with a basin, a footbridge over it, a hall, a stall and a planter
//   south-west  a yard: crates, a kiosk, a trailer, parked cars, loose things
//   south-east  a green and a beach: trees, a pool, a lifeguard tower, loungers
// and off the south shore a marina. The roads are one of each: a street of one lane each way
// (north, west, and the two through the middle), a street of two lanes each way (south), and
// the same width painted as one broad lane each way (east), to compare.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge, DIRX, DIRY } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { tidy } from '../src/map/tidy';
import type { Spot, ParkSpot } from '../src/sim/gamemap';
import type { PropPlace } from '../src/sim/defs';
import { PropT } from '../src/sim/data/props';
import { Wp, PT } from '../src/sim/data/weapons';

const W = 64, H = 64, G = 3;
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = -Math.PI / 2, S = Math.PI / 2, E = 0, WEST = Math.PI;
const BOAT = 34;

/** A building: where, how many storeys, its wall colour, its art, the side its front is on (0 north, 1 east, 2 south, 3 west). */
const BUILDINGS: { name: string; r: Rect; h: number; tint: number; art: string; front: number; place?: string; sign?: string }[] = [
  { name: 'Tenement', r: R(12, 19, 17, 23), h: 3, tint: 2, art: 'tenement', front: 2 },
  { name: 'Townhouse', r: R(18, 19, 22, 23), h: 2, tint: 5, art: 'townhouse', front: 2 },
  { name: 'Corner Shop', r: R(25, 19, 27, 23), h: 2, tint: 7, art: 'shops', front: 2, sign: 'CORNER SHOP' },
  { name: 'Office', r: R(12, 12, 18, 16), h: 4, tint: 3, art: 'office', front: 0 },
  { name: 'Store', r: R(20, 12, 27, 16), h: 2, tint: 6, art: 'warehouse', front: 0, sign: 'STORE' },
  { name: 'Town Hall', r: R(34, 19, 37, 23), h: 2, tint: 0, art: 'hall', front: 2, place: 'cityhall', sign: 'TOWN HALL' },
];
/** Cover: a market stall and a raised planter (waist high), stacked crates, a kiosk and a trailer (a storey). */
const COVERS: { kind: 'stall' | 'planter' | 'crate' | 'kiosk' | 'trailer'; r: Rect }[] = [
  { kind: 'stall', r: R(35, 13, 37, 14) }, { kind: 'planter', r: R(46, 13, 49, 13) },
  { kind: 'crate', r: R(13, 31, 14, 32) }, { kind: 'kiosk', r: R(13, 38, 14, 39) }, { kind: 'trailer', r: R(18, 38, 20, 39) },
];
const P = (type: number, x: number, y: number, h = 0): PropPlace => ({ type, x, y, z: G, h });
/** Every prop on the map. A lamp's arm reaches the way it faces; a bench's back and a bus shelter's back are on its right-hand side as it faces. */
const PROPS: PropPlace[] = [
  // lamps along the middle street: three on the north kerb, two on the south, staggered; the same again east of the crossroads
  P(PropT.Lamp, 14.5, 25.2, S), P(PropT.Lamp, 20.5, 25.2, S), P(PropT.Lamp, 26.5, 25.2, S), P(PropT.Lamp, 17.5, 28.8, N), P(PropT.Lamp, 23.5, 28.8, N),
  P(PropT.Lamp, 36.5, 25.2, S), P(PropT.Lamp, 42.5, 25.2, S), P(PropT.Lamp, 48.5, 25.2, S), P(PropT.Lamp, 39.5, 28.8, N), P(PropT.Lamp, 45.5, 28.8, N),
  // the north-west corner of the crossroads: a sign and a hydrant
  P(PropT.Sign, 28.7, 25.3), P(PropT.Hydrant, 29.3, 24.4),
  // outside the shops: a phone box at the kerb, a bin beside it
  P(PropT.PhoneBox, 23.6, 25.3, N), P(PropT.Bin, 22.6, 25.3),
  // the alley: a bollard in its mouth, a dumpster against its wall
  P(PropT.Bollard, 24.0, 23.9), P(PropT.Dumpster, 23.5, 20.6, S),
  // the bus stop on the south street, with a post box and a news box beside it
  P(PropT.BusStop, 20.5, 42.5, WEST), P(PropT.PostBox, 22.4, 42.5, S), P(PropT.NewsBox, 23.1, 42.5, S),
  // the square: a bench and a bin facing the basin, a planter
  P(PropT.Bench, 42.5, 12.7, E), P(PropT.Bin, 44.0, 12.7), P(PropT.Planter, 42.5, 22.6),
  // the yard: loose things
  P(PropT.Barrel, 16.5, 31.5), P(PropT.FuelBarrel, 16.5, 33.0), P(PropT.Crate, 17.6, 31.5), P(PropT.Cone, 21.5, 34.5), P(PropT.Cone, 25.5, 34.5),
  // the green: three conifers in a row
  P(PropT.Conifer, 34.5, 33.5), P(PropT.Conifer, 37.5, 33.5), P(PropT.Conifer, 40.5, 33.5),
  // the beach: the lifeguard's tower, and two pairs of loungers
  P(PropT.Tower, 46.5, 33.5), P(PropT.Lounger, 44.5, 36.5, N), P(PropT.Lounger, 45.5, 36.5, N), P(PropT.Lounger, 44.5, 39.5, N), P(PropT.Lounger, 45.5, 39.5, N),
  // mooring posts at the ends of the marina's fingers
  P(PropT.Bollard, 37.5, 55.5), P(PropT.Bollard, 44.5, 55.5), P(PropT.Bollard, 37.5, 58.5), P(PropT.Bollard, 44.5, 58.5),
];
/** Trees are solid: a round one on grass, a palm on sand. */
const TREES: [number, number][] = [[36, 31], [39, 31], [44, 31], [48, 40]];

export const micro: Recipe = {
  id: 'micro',
  title: 'The Yard',
  players: [1, 8],
  hidden: true,
  build: () => {
    const c = new City(W, H, 12, 7, G);
    const { w, net } = c;
    for (const k of ['roofRamps', 'planks', 'ladders']) (c as unknown as Record<string, () => void>)[k] = () => {};

    // ---------------------------------------------------------------- land, and the marina's piers out over the water
    c.land(R(4, 4, 59, 51));
    const PIERS = [R(40, 52, 41, 60), R(37, 55, 39, 55), R(42, 55, 44, 55), R(37, 58, 39, 58), R(42, 58, 44, 58)];
    // (a deck on posts: the water runs on under it)
    for (const p of PIERS) { c.walk(p, Mat.Wood, G); c.each(p, (x, y) => w.set(x, y, 1, Shape.Slab, Mat.Water)); }

    // ---------------------------------------------------------------- roads
    net.road('street', 8, 8, 55, 9); net.road('street', 8, 8, 9, 47);          // north and west: one lane each way
    net.road('street', 8, 44, 55, 47); net.road('street', 52, 8, 55, 47);      // south and east: two lanes each way
    net.road('street', 8, 26, 55, 27); net.road('street', 30, 8, 31, 47);      // the two through the middle
    c.afterRoads(2);

    // ---------------------------------------------------------------- the ground of each block
    c.walk(R(12, 12, 27, 23), Mat.Pavement); c.walk(R(12, 17, 27, 18), Mat.Cobble); c.walk(R(23, 19, 24, 23), Mat.Cobble); // the back lane and the alley
    c.walk(R(34, 12, 49, 23), Mat.Plaza);
    c.walk(R(12, 30, 27, 41), Mat.Parking);
    c.walk(R(34, 30, 41, 41), Mat.Grass); c.walk(R(42, 30, 49, 41), Mat.Sand);
    c.walk(R(34, 35, 39, 38), Mat.Plaza); // the pool's patio

    // ---------------------------------------------------------------- water inside the land: the basin (as deep as the sea) and the pool (half a block down)
    const BASIN = R(40, 14, 45, 21), POOL = R(35, 36, 38, 37);
    c.water(BASIN);
    c.each(POOL, (x, y) => { w.set(x, y, G - 1, Shape.Slab, Mat.Water); c.use[c.i2(x, y)] = 2; });
    // the footbridge over the basin: a deck one block up, a flight of steps at each end
    for (const y of [17, 18]) {
      for (let x = BASIN.x0; x <= BASIN.x1; x++) { w.set(x, y, G, Shape.Cube, Mat.Wood); c.use[c.i2(x, y)] = 4; }
      c.stair(BASIN.x0 - 1, y, 1, G); c.stair(BASIN.x1 + 1, y, 3, G);
      for (let x = BASIN.x0; x <= BASIN.x1; x++) w.setEdge(x, y, G + 1, y === 17 ? 0 : 2, Edge.Rail);
    }
    // a rail round the basin (not across the foot of the steps)
    c.each(BASIN, (x, y) => { for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx >= BASIN.x0 && nx <= BASIN.x1 && ny >= BASIN.y0 && ny <= BASIN.y1) continue; if (w.getShape(nx, ny, G)) continue; w.setEdge(nx, ny, G, (d + 2) & 3, Edge.Rail); } });

    // ---------------------------------------------------------------- buildings and cover
    for (const b of BUILDINGS) {
      c.building(b.r, b.h, b.tint, { access: 'none', roof: false });
      w.zones.push({ type: 'deco', name: b.name, x0: b.r.x0, y0: b.r.y0, x1: b.r.x1, y1: b.r.y1, l0: G, l1: G + b.h, params: { kind: 'block', art: b.art, storeys: b.h, front: b.front, play: 0, seed: (b.r.x0 * 31 + b.r.y0 * 17) % 97, ...(b.place ? { place: b.place } : {}), ...(b.sign ? { sign: b.sign } : {}) } });
    }
    for (const cv of COVERS) {
      const r = cv.r;
      w.zones.push({ type: 'deco', name: cv.kind, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: G, l1: G + 1, params: { kind: 'cover', art: cv.kind } });
      if (cv.kind === 'trailer' || cv.kind === 'kiosk') { c.building(r, 1, cv.kind === 'kiosk' ? 4 : 3, { access: 'none', roof: false }); continue; }
      if (cv.kind === 'crate') { c.each(r, (x, y) => { w.set(x, y, G, Shape.Cube, Mat.Container, 5); c.use[c.i2(x, y)] = 3; }); continue; }
      c.each(r, (x, y) => {
        w.set(x, y, G, Shape.Slab, cv.kind === 'planter' ? Mat.Grass : Mat.Container, cv.kind === 'planter' ? 0 : 2); c.use[c.i2(x, y)] = 3;
        for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx < r.x0 || nx > r.x1 || ny < r.y0 || ny > r.y1) w.setEdge(x, y, G, d, Edge.Low); }
      });
    }
    for (const [x, y] of TREES) c.tree(x, y);

    // ---------------------------------------------------------------- names, and what the map asks of whoever draws it
    w.zones.push({ type: 'district', name: 'The Yard', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11 });
    w.zones.push({ type: 'deco', name: 'manual', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11, params: { kind: 'manual' } });
    w.zones.push({ type: 'deco', name: 'broad lanes', x0: 52, y0: 8, x1: 55, y1: 47, l0: G, l1: G, params: { kind: 'paint', lanes: 'broad' } });

    // ---------------------------------------------------------------- sockets
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    map.spawns = [[15.5, 28.5, E], [47.5, 28.5, WEST], [6.5, 30.5, E], [20.5, 17.5, E], [36.5, 17.5, E], [20.5, 36.5, N], [44.5, 34.5, WEST], [14.5, 24.5, S]].map(([x, y, h]) => ({ x, y, z: G, h }));
    const spots: Spot[] = [
      { x: 48.5, y: 20.5, z: G, cat: 'street', type: Wp.Shotgun, secs: 20 }, { x: 23.5, y: 36.5, z: G, cat: 'street', type: Wp.SMG, secs: 20 },
      { x: 42.5, y: 17.5, z: G + 1, cat: 'street', type: PT.Health, secs: 20 }, { x: 37.5, y: 40.5, z: G, cat: 'street', type: Wp.Rocket, secs: 20 },
    ];
    map.spots = spots;
    const parking: ParkSpot[] = [
      { x: 22.5, y: 32.5, z: G, h: S }, { x: 24.5, y: 32.5, z: G, h: S }, { x: 26.5, y: 32.5, z: G, h: S },
      { x: 38.5, y: 56.6, z: 1.5, h: E, type: BOAT }, { x: 43.5, y: 56.6, z: 1.5, h: E, type: BOAT },
    ];
    map.parking = parking;
    map.props = PROPS.map(p => ({ ...p }));
    const placed = map.props.length;
    tidy(map);
    if (map.props.length !== placed) throw new Error(`micro: ${placed - map.props.length} of the placed props stand where nothing can (in a wall, off the ground, in a parking space)`);
    return map;
  },
};
