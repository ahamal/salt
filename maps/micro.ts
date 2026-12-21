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
// and off the south shore a marina. There is one road everywhere: five blocks wide, two painted lanes each way, each a block and a quarter wide.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge, DIRX, DIRY } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { tidy } from '../src/map/tidy';
import { Places } from '../src/map/places';
import type { Spot, ParkSpot } from '../src/sim/gamemap';
import type { PropPlace } from '../src/sim/defs';
import { PropT } from '../src/sim/data/props';
import { Wp, PT } from '../src/sim/data/weapons';

const W = 96, H = 68, G = 3;
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = -Math.PI / 2, S = Math.PI / 2, E = 0, WEST = Math.PI;
const BOAT = 34;

/** A building: where, how many storeys, its wall colour, its art, the side its front is on (0 north, 1 east, 2 south, 3 west). */
const BUILDINGS: { name: string; r: Rect; h: number; tint: number; art: string; front: number; place?: string; sign?: string }[] = [
  { name: 'Tenement', r: R(13, 20, 18, 24), h: 3, tint: 2, art: 'tenement', front: 2 },
  { name: 'Townhouse', r: R(19, 20, 23, 24), h: 2, tint: 5, art: 'townhouse', front: 2 },
  { name: 'Corner Shop', r: R(26, 20, 28, 24), h: 2, tint: 7, art: 'shops', front: 2, sign: 'CORNER SHOP' },
  { name: 'Office', r: R(13, 13, 19, 17), h: 4, tint: 3, art: 'office', front: 0 },
  { name: 'Store', r: R(22, 13, 28, 17), h: 2, tint: 6, art: 'warehouse', front: 0, sign: 'STORE' },
  // the east column: the places, one of each, and the rest of the building kinds
  { name: 'Police Station', r: R(63, 20, 67, 24), h: 2, tint: 1, art: 'hall', front: 2, place: 'police', sign: 'POLICE' },
  { name: 'Bank', r: R(70, 20, 74, 24), h: 2, tint: 0, art: 'hall', front: 2, place: 'bank', sign: 'BANK' },
  { name: 'Diner', r: R(77, 20, 80, 24), h: 1, tint: 4, art: 'hall', front: 2, place: 'diner', sign: 'DINER' },
  { name: 'Motel', r: R(63, 13, 70, 16), h: 2, tint: 5, art: 'hall', front: 0, place: 'motel', sign: 'MOTEL' },
  { name: 'Flats', r: R(73, 13, 80, 16), h: 4, tint: 2, art: 'flats', front: 0 },
  { name: 'Containers', r: R(63, 43, 68, 45), h: 2, tint: 5, art: 'container', front: 2 },
  { name: 'Town Hall', r: R(38, 20, 41, 24), h: 2, tint: 0, art: 'hall', front: 2, place: 'cityhall', sign: 'TOWN HALL' },
];
/** Cover: a market stall and a raised planter (waist high), stacked crates, a kiosk and a trailer (a storey). */
const COVERS: { kind: 'stall' | 'planter' | 'crate' | 'kiosk' | 'trailer'; r: Rect }[] = [
  { kind: 'stall', r: R(39, 14, 41, 15) }, { kind: 'planter', r: R(50, 14, 53, 14) },
  { kind: 'crate', r: R(14, 35, 15, 36) }, { kind: 'kiosk', r: R(14, 42, 15, 43) }, { kind: 'trailer', r: R(19, 42, 21, 43) },
];
const P = (type: number, x: number, y: number, h = 0): PropPlace => ({ type, x, y, z: G, h });
/** Every prop on the map. A lamp's arm reaches the way it faces; a bench's back and a bus shelter's back are on its right-hand side as it faces. */
const PROPS: PropPlace[] = [
  // lamps along the middle street: three on the north kerb, two on the south, staggered; the same again east of the crossroads
  P(PropT.Lamp, 15.5, 26.2, S), P(PropT.Lamp, 21.5, 26.2, S), P(PropT.Lamp, 27.5, 26.2, S), P(PropT.Lamp, 18.5, 32.8, N), P(PropT.Lamp, 24.5, 32.8, N),
  P(PropT.Lamp, 40.5, 26.2, S), P(PropT.Lamp, 46.5, 26.2, S), P(PropT.Lamp, 52.5, 26.2, S), P(PropT.Lamp, 43.5, 32.8, N), P(PropT.Lamp, 49.5, 32.8, N),
  // the north-west corner of the crossroads: a sign and a hydrant
  P(PropT.Sign, 29.7, 26.3), P(PropT.Hydrant, 30.3, 25.4),
  // outside the shops: a phone box at the kerb, a bin beside it
  P(PropT.PhoneBox, 24.6, 26.3, N), P(PropT.Bin, 23.6, 26.3),
  // the alley: a bollard in its mouth, a dumpster against its wall
  P(PropT.Bollard, 25.0, 24.9), P(PropT.Dumpster, 24.5, 21.6, S),
  // the bus stop on the south street, with a post box and a news box beside it
  P(PropT.BusStop, 21.5, 46.5, WEST), P(PropT.PostBox, 23.4, 46.5, S), P(PropT.NewsBox, 24.1, 46.5, S),
  // the square: a bench and a bin facing the basin, a planter
  P(PropT.Bench, 46.5, 13.7, E), P(PropT.Bin, 48.0, 13.7), P(PropT.Planter, 46.5, 23.6),
  // the yard: loose things
  P(PropT.Barrel, 17.5, 35.5), P(PropT.FuelBarrel, 17.5, 37.0), P(PropT.Crate, 18.6, 35.5), P(PropT.Cone, 22.5, 38.5), P(PropT.Cone, 26.5, 38.5),
  // the green: three conifers in a row
  P(PropT.Conifer, 38.5, 37.5), P(PropT.Conifer, 41.5, 37.5), P(PropT.Conifer, 44.5, 37.5),
  // the beach: the lifeguard's tower, and two pairs of loungers
  P(PropT.Tower, 50.5, 37.5), P(PropT.Lounger, 48.5, 40.5, N), P(PropT.Lounger, 49.5, 40.5, N), P(PropT.Lounger, 48.5, 43.5, N), P(PropT.Lounger, 49.5, 43.5, N),
  // mooring posts at the ends of the marina's fingers
  P(PropT.Bollard, 41.5, 60.5), P(PropT.Bollard, 48.5, 60.5), P(PropT.Bollard, 41.5, 63.5), P(PropT.Bollard, 48.5, 63.5),
];
/** Trees are solid: a round one on grass, a palm on sand. */
const TREES: [number, number][] = [[40, 35], [43, 35], [48, 35], [52, 44]];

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
    c.land(R(4, 4, 89, 56));
    const PIERS = [R(44, 57, 45, 65), R(41, 60, 43, 60), R(46, 60, 48, 60), R(41, 63, 43, 63), R(46, 63, 48, 63)];
    // (a deck on posts: the water runs on under it)
    for (const p of PIERS) { c.walk(p, Mat.Wood, G); c.each(p, (x, y) => w.set(x, y, 1, Shape.Slab, Mat.Water)); }

    // ---------------------------------------------------------------- roads
    // one road everywhere, the lab's: four blocks wide, two lanes each way
    // (five blocks: four painted lanes, each a block and a quarter wide)
    const F = { lane: 1.25 };
    net.road('street', 6, 6, 87, 10, F); net.road('street', 6, 27, 87, 31, F); net.road('street', 6, 48, 87, 52, F);
    net.road('street', 6, 6, 10, 52, F); net.road('street', 31, 6, 35, 52, F); net.road('street', 56, 6, 60, 52, F); net.road('street', 83, 6, 87, 52, F);
    c.afterRoads(2);

    // ---------------------------------------------------------------- the ground of each block
    c.walk(R(13, 13, 28, 24), Mat.Pavement); c.walk(R(13, 18, 28, 19), Mat.Cobble); c.walk(R(24, 20, 25, 24), Mat.Cobble); // the back lane and the alley
    c.walk(R(38, 13, 53, 24), Mat.Plaza);
    c.walk(R(13, 34, 28, 45), Mat.Parking);
    c.walk(R(38, 34, 45, 45), Mat.Grass); c.walk(R(46, 34, 53, 45), Mat.Sand);
    c.walk(R(38, 39, 43, 42), Mat.Plaza); // the pool's patio
    c.walk(R(63, 13, 80, 24), Mat.Pavement); c.walk(R(63, 17, 80, 19), Mat.Tile); // the east column: a tiled court between the two rows
    c.walk(R(63, 34, 80, 45), Mat.Gravel);                                        // and a gravel yard

    // ---------------------------------------------------------------- water inside the land: the basin (as deep as the sea) and the pool (half a block down)
    const BASIN = R(44, 15, 49, 22), POOL = R(39, 40, 42, 41);
    c.water(BASIN);
    c.each(POOL, (x, y) => { w.set(x, y, G - 1, Shape.Slab, Mat.Water); c.use[c.i2(x, y)] = 2; });
    // the footbridge over the basin: a deck one block up, a flight of steps at each end
    for (const y of [18, 19]) {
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

    // ---------------------------------------------------------------- the gravel yard: a shed to drive through, and a gas station
    c.warehouse(R(63, 34, 68, 40), 6, 'The Shed');
    w.zones.push({ type: 'deco', name: 'The Shed', x0: 63, y0: 34, x1: 68, y1: 40, l0: G, l1: G + 2, params: { kind: 'block', art: 'shed', storeys: 2, front: 0, play: 0, seed: 7, sign: 'THE SHED' } });
    const pl = new Places(c);
    pl.gas(R(71, 34, 80, 45), 1, 'Yard Gas'); // (twelve along its front on the east road, ten deep: the size its forecourt needs)
    { const b = BUILDINGS.find(q => q.place === 'police')!.r; w.zones.push({ type: 'place', name: 'Yard Police', x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, l0: G, l1: G + 2, params: { kind: 'police', sx: (b.x0 + b.x1 + 1) / 2, sy: b.y1 + 0.5, sz: G + 2, face: 2 } }); }

    // ---------------------------------------------------------------- ways up, and one of each fence
    c.ladder(22, 18, 0);        // up the back of the Store, from the back lane
    c.kicker(25, 43, 1, 2);     // a car ramp in the parking yard
    for (let x = 38; x <= 45; x++) w.setEdge(x, 34, G, 0, Edge.IronFence);   // iron railings along the top of the green
    for (let y = 15; y <= 22; y++) w.setEdge(53, y, G, 1, Edge.Posts);       // posts along the east side of the square
    for (const x of [69, 70]) w.setEdge(x, 45, G, 2, Edge.Fence);            // a wire fence across the south end of the passage between the shed and the gas station
    for (const x of [69, 70]) w.setEdge(x, 34, G, 0, Edge.Wall);             // and a wall across its north end

    // ---------------------------------------------------------------- names, and what the map asks of whoever draws it
    w.zones.push({ type: 'district', name: 'The Yard', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11 });
    w.zones.push({ type: 'deco', name: 'manual', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11, params: { kind: 'manual' } });

    // ---------------------------------------------------------------- sockets
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    map.spawns = [[16.5, 32.5, E], [51.5, 32.5, WEST], [11.5, 38.5, E], [21.5, 18.5, E], [40.5, 18.5, E], [21.5, 40.5, N], [48.5, 38.5, WEST], [15.5, 25.5, S]].map(([x, y, h]) => ({ x, y, z: G, h }));
    const spots: Spot[] = [
      { x: 52.5, y: 21.5, z: G, cat: 'street', type: Wp.Shotgun, secs: 20 }, { x: 24.5, y: 40.5, z: G, cat: 'street', type: Wp.SMG, secs: 20 },
      { x: 46.5, y: 18.5, z: G + 1, cat: 'street', type: PT.Health, secs: 20 }, { x: 41.5, y: 44.5, z: G, cat: 'street', type: Wp.Rocket, secs: 20 },
    ];
    map.spots = spots;
    const parking: ParkSpot[] = [
      { x: 23.5, y: 36.5, z: G, h: S }, { x: 25.5, y: 36.5, z: G, h: S }, { x: 27.5, y: 36.5, z: G, h: S },
      { x: 42.5, y: 61.6, z: 1.5, h: E, type: BOAT }, { x: 47.5, y: 61.6, z: 1.5, h: E, type: BOAT },
    ];
    map.parking = [...(map.parking ?? []), ...parking];
    // (only the hand-placed props, and the gas station's own pumps)
    map.props = [...(map.props ?? []).filter(q => q.x >= 71 && q.x < 81 && q.y >= 34 && q.y < 46), ...PROPS.map(p => ({ ...p }))];
    pl.finish(map);
    const placed = map.props.length, before = map.props.map(q => `${q.type}@${q.x},${q.y}`);
    tidy(map);
    { const left = new Set(map.props.map(q => `${q.type}@${q.x},${q.y}`)); const gone = before.filter(k => !left.has(k)); if (gone.length) console.log('micro: removed', gone.join(' ')); }
    if (map.props.length !== placed) throw new Error(`micro: ${placed - map.props.length} of the placed props stand where nothing can (in a wall, off the ground, in a parking space)`);
    return map;
  },
};
