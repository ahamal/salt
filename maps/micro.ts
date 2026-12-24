// The yard: a small map for looking at how the pieces go together, before a city is made of them.
// Open it with ?map=micro&view=1.
//
// Everything that reads as an object is placed here by hand, one line each: nothing is scattered.
// The map says so with a 'manual' zone, and the ground's own sprinkles (drains, stains, shrubs,
// towels, meters and the rest: src/render/ground.ts) are then left off.
//
// The grid, the same both ways: a road is four blocks (two lanes each way, a block a lane), with a
// pavement one block wide on each side. A car is about two thirds of a block wide (sim/tuning.ts
// SIZE), so a lane, and any gap of one block, takes it with room to spare.
//
//   x:  5 pavement | 6-9 road | 10 | 11-28 block | 29 | 30-33 road | 34 | 35-52 block | 53 | 54-57 road | 58 | 59-76 block | 77 | 78-81 road | 82
//   y:  5 pavement | 6-9 road | 10 | 11-22 block | 23 | 24-27 road | 28 | 29-40 block | 41 | 42-45 road | 46
//
// Six blocks, each 18 by 12:
//   north-west  a street of buildings, one of each common kind, an alley and a back lane
//   north       a paved square with a basin, a footbridge over it, a hall, a stall and a planter
//   north-east  the places: police station, bank, diner, motel, and a block of flats
//   south-west  a yard: crates, a kiosk, a trailer, parked cars, a car ramp, loose things
//   south       a green and a beach: trees, a pool, a lifeguard tower, loungers
//   south-east  a gravel yard: a shed to drive through, containers, a gas station
// and off the south shore a marina.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge, DIRX, DIRY } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { tidy } from '../src/map/tidy';
import { Places } from '../src/map/places';
import type { Spot, ParkSpot } from '../src/sim/gamemap';
import type { PropPlace } from '../src/sim/defs';
import { PropT } from '../src/sim/data/props';
import { Wp, PT } from '../src/sim/data/weapons';

const W = 88, H = 60, G = 3;
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = -Math.PI / 2, S = Math.PI / 2, E = 0, WEST = Math.PI;
const BOAT = 34;

/** A building: where, how many storeys, its wall colour, its art, the side its front is on (0 north, 1 east, 2 south, 3 west). Never less than two blocks between two of them, unless they share a wall. */
const BUILDINGS: { name: string; r: Rect; h: number; tint: number; art: string; front: number; place?: string; sign?: string; /** its roof can be reached: it gets a rail, and nothing is drawn standing on it */ play?: boolean }[] = [
  // north-west: a row on the middle street (with an alley through it), a back lane, a row on the north street
  { name: 'Tenement', r: R(11, 18, 16, 22), h: 3, tint: 2, art: 'tenement', front: 2 },
  { name: 'Townhouse', r: R(17, 18, 21, 22), h: 2, tint: 5, art: 'townhouse', front: 2 },
  { name: 'Corner Shop', r: R(24, 18, 28, 22), h: 2, tint: 7, art: 'shops', front: 2, sign: 'CORNER SHOP' },
  { name: 'Office', r: R(11, 11, 17, 15), h: 4, tint: 3, art: 'office', front: 0 },
  { name: 'Store', r: R(20, 11, 28, 15), h: 2, tint: 6, art: 'warehouse', front: 0, sign: 'STORE', play: true }, // (the ladder in the back lane goes up to its roof)
  // north: the hall on the square
  { name: 'Town Hall', r: R(35, 18, 39, 22), h: 2, tint: 0, art: 'hall', front: 2, place: 'cityhall', sign: 'TOWN HALL' },
  // north-east: the places, one of each, and a block of flats
  { name: 'Police Station', r: R(59, 18, 63, 22), h: 2, tint: 1, art: 'hall', front: 2, place: 'police', sign: 'POLICE' },
  { name: 'Bank', r: R(66, 18, 70, 22), h: 2, tint: 0, art: 'hall', front: 2, place: 'bank', sign: 'BANK' },
  { name: 'Diner', r: R(73, 18, 76, 22), h: 1, tint: 4, art: 'hall', front: 2, place: 'diner', sign: 'DINER' },
  { name: 'Motel', r: R(59, 11, 66, 14), h: 2, tint: 5, art: 'hall', front: 0, place: 'motel', sign: 'MOTEL' },
  { name: 'Flats', r: R(69, 11, 76, 14), h: 4, tint: 2, art: 'flats', front: 0 },
  // south-east: a stack of containers
  { name: 'Containers', r: R(59, 38, 64, 40), h: 2, tint: 5, art: 'container', front: 2 },
];
/** Cover: a market stall and a raised planter (waist high), stacked crates, a kiosk and a trailer (a storey). */
const COVERS: { kind: 'stall' | 'planter' | 'crate' | 'kiosk' | 'trailer'; r: Rect }[] = [
  { kind: 'stall', r: R(36, 12, 38, 13) }, { kind: 'planter', r: R(50, 12, 52, 12) },
  { kind: 'crate', r: R(12, 30, 13, 31) }, { kind: 'kiosk', r: R(12, 38, 13, 39) }, { kind: 'trailer', r: R(17, 38, 19, 39) },
];
const P = (type: number, x: number, y: number, h = 0): PropPlace => ({ type, x, y, z: G, h });
/**
 * Every prop on the map. A lamp's arm reaches the way it faces; a bench's back and a bus shelter's back are on its right-hand side as it faces.
 *
 * Where things go on a street, so that nothing crowds anything else:
 *  - street furniture stands in the kerb side of the pavement, a quarter of a block in from the kerb: the wall side is left clear to walk along, and for door steps
 *  - nothing within two blocks of a junction's corner: the traffic lights stand there
 *  - a lamp stands on the line between two buildings or at the end of one, never in front of a door, a shop window, an alley or a gateway
 *  - lamps are six or seven blocks apart, two to a side where there are doors, three where there are none, and the two sides are staggered
 *  - small things (a bin, a hydrant, a sign) keep two blocks from a lamp and from each other, except a set that belongs together (a phone box and its bin; a bus stop, post box and news box)
 */
const PROPS: PropPlace[] = [
  // the middle street, north side. First block: the line between the tenement and the townhouse, and the shop's west corner
  P(PropT.Lamp, 17.0, 23.75, S), P(PropT.Lamp, 24.2, 23.75, S),
  // second block: east of the hall, and on along the square
  P(PropT.Lamp, 40.5, 23.75, S), P(PropT.Lamp, 47.5, 23.75, S),
  // third block: the gaps between the police station, the bank and the diner
  P(PropT.Lamp, 65.0, 23.75, S), P(PropT.Lamp, 72.0, 23.75, S),
  // the middle street, south side: no doors along it, so three to a block, between the ones opposite
  P(PropT.Lamp, 13.5, 28.25, N), P(PropT.Lamp, 20.5, 28.25, N), P(PropT.Lamp, 27.0, 28.25, N),
  P(PropT.Lamp, 37.0, 28.25, N), P(PropT.Lamp, 44.0, 28.25, N), P(PropT.Lamp, 51.0, 28.25, N),
  P(PropT.Lamp, 64.5, 28.25, N), P(PropT.Lamp, 70.5, 28.25, N), P(PropT.Lamp, 76.0, 28.25, N),
  // first block, north side: a hydrant at the alley's west corner, a street sign two blocks short of the crossroads
  P(PropT.Hydrant, 21.6, 23.75), P(PropT.Sign, 27.0, 23.75),
  // first block, south side, by the yard: a phone box and its bin, between two lamps
  P(PropT.PhoneBox, 16.6, 28.3, S), P(PropT.Bin, 17.5, 28.25),
  // the alley: a bollard in its mouth, a dumpster against its wall
  P(PropT.Bollard, 23.0, 22.5), P(PropT.Dumpster, 22.45, 19.6, S),
  // the bus stop on the south street, its back to the yard, with a post box and a news box beside it
  P(PropT.BusStop, 19.5, 41.4, WEST), P(PropT.PostBox, 21.4, 41.5, S), P(PropT.NewsBox, 22.0, 41.5, S),
  // the square: a bench and a bin facing the basin, a planter
  P(PropT.Bench, 45.5, 11.6, E), P(PropT.Bin, 47.5, 11.6), P(PropT.Planter, 45.5, 22.4),
  // the yard: loose things
  P(PropT.Barrel, 15.5, 30.5), P(PropT.FuelBarrel, 15.5, 32.0), P(PropT.Crate, 16.6, 30.5), P(PropT.Cone, 20.5, 33.5), P(PropT.Cone, 26.5, 33.5),
  // the green: three conifers in a row
  P(PropT.Conifer, 35.5, 38.5), P(PropT.Conifer, 38.5, 38.5), P(PropT.Conifer, 41.5, 38.5),
  // the beach: the lifeguard's tower, and two pairs of loungers
  P(PropT.Tower, 48.5, 31.5), P(PropT.Lounger, 46.5, 34.5, N), P(PropT.Lounger, 47.5, 34.5, N), P(PropT.Lounger, 46.5, 37.5, N), P(PropT.Lounger, 47.5, 37.5, N),
  // mooring posts at the ends of the marina's fingers
  P(PropT.Bollard, 40.5, 51.5), P(PropT.Bollard, 47.5, 51.5), P(PropT.Bollard, 40.5, 54.5), P(PropT.Bollard, 47.5, 54.5),
];
/** Trees are solid: a round one on grass, a palm on sand. */
const TREES: [number, number][] = [[37, 30], [40, 30], [46, 30], [51, 39]];

export const micro: Recipe = {
  id: 'micro',
  title: 'The Yard',
  status: 'workshop',
  about: 'One of everything, at the standard sizes. New things are tried here first.',
  standard: true,
  players: [1, 12],
  build: () => {
    const c = new City(W, H, 12, 7, G);
    const { w, net } = c;
    for (const k of ['roofRamps', 'planks', 'ladders']) (c as unknown as Record<string, () => void>)[k] = () => {};

    // ---------------------------------------------------------------- land, and the marina's piers out over the water
    c.land(R(4, 4, 83, 47));
    const PIERS = [R(43, 48, 44, 56), R(40, 51, 42, 51), R(45, 51, 47, 51), R(40, 54, 42, 54), R(45, 54, 47, 54)];
    // (a deck on posts: the water runs on under it)
    for (const p of PIERS) { c.walk(p, Mat.Wood, G); c.each(p, (x, y) => w.set(x, y, 1, Shape.Slab, Mat.Water)); }

    // ---------------------------------------------------------------- roads: one kind everywhere, four blocks, two lanes each way
    for (const y of [6, 24, 42]) c.street('x', y, 6, 81);
    for (const x of [6, 30, 54, 78]) c.street('y', x, 6, 45);
    c.afterRoads();

    // ---------------------------------------------------------------- the ground of each block
    c.walk(R(11, 11, 28, 22), Mat.Pavement); c.walk(R(11, 16, 28, 17), Mat.Cobble); c.walk(R(22, 18, 23, 22), Mat.Cobble); // the back lane and the alley
    c.walk(R(35, 11, 52, 22), Mat.Plaza);
    c.walk(R(59, 11, 76, 22), Mat.Pavement); c.walk(R(59, 15, 76, 17), Mat.Stone);                                        // a flagged court between the two rows (not Tile: that is a roof's tiles)
    c.walk(R(11, 29, 28, 40), Mat.Parking);
    c.walk(R(35, 29, 43, 40), Mat.Grass); c.walk(R(44, 29, 52, 40), Mat.Sand);
    c.walk(R(35, 33, 40, 36), Mat.Plaza);                                                                                  // the pool's patio
    c.walk(R(59, 29, 76, 40), Mat.Gravel);

    // ---------------------------------------------------------------- water inside the land: the basin (as deep as the sea) and the pool (half a block down)
    const BASIN = R(43, 13, 48, 20), POOL = R(36, 34, 39, 35), BRIDGE = [16, 17];
    c.water(BASIN);
    c.each(POOL, (x, y) => { w.set(x, y, G - 1, Shape.Slab, Mat.Water); c.use[c.i2(x, y)] = 2; });
    // the footbridge over the basin: a deck one block up, a flight of steps at each end, a rail down each side
    for (const y of BRIDGE) {
      for (let x = BASIN.x0; x <= BASIN.x1; x++) { w.set(x, y, G, Shape.Cube, Mat.Wood); c.use[c.i2(x, y)] = 4; }
      c.stair(BASIN.x0 - 1, y, 1, G); c.stair(BASIN.x1 + 1, y, 3, G);
      for (let x = BASIN.x0; x <= BASIN.x1; x++) w.setEdge(x, y, G + 1, y === BRIDGE[0] ? 0 : 2, Edge.Rail);
    }
    // a rail round the basin (not across the foot of the steps)
    c.each(BASIN, (x, y) => { for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx >= BASIN.x0 && nx <= BASIN.x1 && ny >= BASIN.y0 && ny <= BASIN.y1) continue; if (w.getShape(nx, ny, G)) continue; w.setEdge(nx, ny, G, (d + 2) & 3, Edge.Rail); } });

    // ---------------------------------------------------------------- buildings and cover
    for (const b of BUILDINGS) {
      c.building(b.r, b.h, b.tint, { access: 'none', roof: !!b.play });
      w.zones.push({ type: 'deco', name: b.name, x0: b.r.x0, y0: b.r.y0, x1: b.r.x1, y1: b.r.y1, l0: G, l1: G + b.h, params: { kind: 'block', art: b.art, storeys: b.h, front: b.front, play: b.play ? 1 : 0, seed: (b.r.x0 * 31 + b.r.y0 * 17) % 97, ...(b.place ? { place: b.place } : {}), ...(b.sign ? { sign: b.sign } : {}) } });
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

    // ---------------------------------------------------------------- the Store's saw-tooth roof, which can be walked: four teeth, each two blocks long,
    // rising 0.6 at its west end (a step to jump) and sloping down to the roof at its east. A flat walk is left along the south and east edges.
    { const st = BUILDINGS.find(q => q.name === 'Store')!, l = G + st.h;
      for (let y = st.r.y0; y <= st.r.y1 - 1; y++) for (let x = st.r.x0; x + 1 <= st.r.x1 - 1; x += 2) {
        w.setSlope(x, y, l, 0.6, 0.3, 0.3, 0.6, Mat.MetalDeck); w.setSlope(x + 1, y, l, 0.3, 0, 0, 0.3, Mat.MetalDeck);
      } }

    // ---------------------------------------------------------------- the gravel yard: a shed to drive through, and a gas station
    const SHED = R(59, 29, 64, 35), GAS = R(67, 29, 76, 40);
    c.warehouse(SHED, 6, 'The Shed');
    w.zones.push({ type: 'deco', name: 'The Shed', x0: SHED.x0, y0: SHED.y0, x1: SHED.x1, y1: SHED.y1, l0: G, l1: G + 2, params: { kind: 'block', art: 'shed', storeys: 2, front: 0, play: 0, seed: 7, sign: 'THE SHED' } });
    const pl = new Places(c);
    pl.gas(GAS, 1, 'Yard Gas'); // (twelve along its front on the east road, ten deep: the size its forecourt needs)
    // (the police station's name board stands on its roof, over its door)
    { const b = BUILDINGS.find(q => q.place === 'police')!.r; w.zones.push({ type: 'place', name: 'Yard Police', x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, l0: G, l1: G + 2, params: { kind: 'police', sx: (b.x0 + b.x1 + 1) / 2, sy: b.y1 + 0.5, sz: G + 2, face: 2 } }); }

    // ---------------------------------------------------------------- ways up, and one of each fence
    c.ladder(24, 16, 0);        // up the back of the Store, from the back lane
    c.kicker(24, 36, 1, 2);     // a car ramp in the parking yard
    for (let x = 35; x <= 43; x++) w.setEdge(x, 29, G, 0, Edge.IronFence);   // iron railings along the top of the green
    for (let y = 13; y <= 20; y++) w.setEdge(52, y, G, 1, Edge.Posts);       // posts along the east side of the square
    for (const x of [65, 66]) w.setEdge(x, 40, G, 2, Edge.Fence);            // a wire fence across the south end of the passage between the shed and the gas station
    for (const x of [65, 66]) w.setEdge(x, 29, G, 0, Edge.Wall);             // and a wall across its north end

    // ---------------------------------------------------------------- names, and what the map asks of whoever draws it
    w.zones.push({ type: 'district', name: 'The Yard', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11 });
    w.zones.push({ type: 'deco', name: 'manual', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: 11, params: { kind: 'manual' } });

    // ---------------------------------------------------------------- sockets
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    map.spawns = [[15.5, 28.5, E], [47.5, 28.5, WEST], [10.5, 34.5, E], [20.5, 16.5, E], [41.5, 14.5, E], [20.5, 35.5, N], [46.5, 32.5, WEST], [70.5, 16.5, WEST], [12.5, 23.5, E], [25.5, 28.5, WEST], [38.5, 28.5, E], [50.5, 23.5, WEST]].map(([x, y, h]) => ({ x, y, z: G, h }));
    const spots: Spot[] = [
      { x: 51.5, y: 16.5, z: G, cat: 'street', type: Wp.Shotgun, secs: 20 }, { x: 21.5, y: 35.5, z: G, cat: 'street', type: Wp.SMG, secs: 20 },
      { x: 45.5, y: 16.5, z: G + 1, cat: 'street', type: PT.Health, secs: 20 }, { x: 43.5, y: 39.5, z: G, cat: 'street', type: Wp.Rocket, secs: 20 },
      // one of everything else that can be picked up, in a row behind the middle street's south pavement: car items in the yard (where a car can
      // reach them), then two weapons; the powers on the green; three more weapons on the sand
      ...([[22.5, PT.CarMG], [14.5, PT.CarMines], [16.5, PT.CarOil], [18.5, Wp.Pistol], [20.5, Wp.Flame], [36.5, PT.Armor], [38.5, PT.Invuln], [40.5, PT.Double], [45.5, Wp.Molotov], [47.5, Wp.Grenade], [49.5, Wp.Electro]] as [number, number][])
        .map(([x, type]): Spot => ({ x, y: 29.5, z: G, cat: 'street', type, secs: 20 })),
    ];
    map.spots = spots;
    const parking: ParkSpot[] = [
      { x: 21.5, y: 31.5, z: G, h: S }, { x: 23.5, y: 31.5, z: G, h: S }, { x: 25.5, y: 31.5, z: G, h: S },
      { x: 41.5, y: 52.6, z: 1.5, h: E, type: BOAT }, { x: 46.5, y: 52.6, z: 1.5, h: E, type: BOAT },
    ];
    map.parking = [...(map.parking ?? []), ...parking];
    // (only the hand-placed props, and the gas station's own pumps)
    map.props = [...(map.props ?? []).filter(q => q.x >= GAS.x0 && q.x < GAS.x1 + 1 && q.y >= GAS.y0 && q.y < GAS.y1 + 1), ...PROPS.map(p => ({ ...p }))];
    pl.finish(map);
    const placed = map.props.length, before = map.props.map(q => `${q.type}@${q.x},${q.y}`);
    tidy(map);
    if (map.props.length !== placed) { const left = new Set(map.props.map(q => `${q.type}@${q.x},${q.y}`)); throw new Error(`micro: placed props stand where nothing can (in a wall, off the ground, on another, in a parking space): ${before.filter(k => !left.has(k)).join(' ')}`); }
    return map;
  },
};
