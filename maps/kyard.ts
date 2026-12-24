// The Kathmandu Yard: a small corner of the city the story is set in, for settling how it looks and plays before the
// whole of it is built. Open it with ?map=kyard&view=1.
//
// It keeps The Yard's sizes (maps/micro.ts): a road is four blocks, a pavement one, a storey one level; everything that
// reads as an object is placed by hand. What is new is a second kind of street: lanes two blocks wide, for people and
// two-wheelers only (a car does not fit between their posts).
//
//   x:  5 pavement | 6-9 road | 10 | 11-40 old town | 41 | 42-45 road | 46 | 47-76 | 77 | 78-81 road | 82
//   y:  5 pavement | 6-9 road | 10 | 11-44 | 45 | 46-49 road | 50        and, east of the middle road, 25 | 26-29 road | 30
//
//   west        the old town: brick houses round a paved square with the Kasthamandap in the middle, four lanes into it, a
//               courtyard behind a low passage, and roofs that join
//   north-east  the tourist street: painted concrete, balconies, signs over signs, a back lane, roofs joined by a bridge
//   south-east  a bus park with its workshops, and a stupa in its own small square
//   south       the crooked quarter (x 11-40, y 51-78, the road round it at x 6-9, x 42-45 and y 80-83): houses at every angle along three bent
//               lanes, a little square with a pipal tree and a water spout, and a run over the roofs from alley to alley
//
// The temple and the stupa are left in peace: no pickup, no spawn and nothing that breaks stands on either.
// Every name on a sign is made up.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { Shapes } from '../src/map/shapes';
import { Houses, Row, Path } from '../src/map/houses';
import { Kathmandu, Building } from '../src/map/kathmandu';
import { mandap } from '../src/map/mandap';
import { heightfield } from '../src/map/heightfield';
import { tidy } from '../src/map/tidy';
import type { Spot, ParkSpot } from '../src/sim/gamemap';
import type { PropPlace } from '../src/sim/defs';
import { PropT } from '../src/sim/data/props';
import { Wp, PT } from '../src/sim/data/weapons';
import { CAR_SCOOTER, CAR_MOTO, CAR_BICYCLE, CAR_MICROBUS, CAR_TEMPO, CAR_TOWNTAXI, CAR_PAINTEDBUS, CAR_LOADEDTRUCK, CAR_CYCLERICKSHAW, CAR_HILLJEEP } from '../src/sim/data/vehicles';

const W = 88, H = 88, G = 3, LV = 18;
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const N = -Math.PI / 2, S = Math.PI / 2, E = 0, WEST = Math.PI;

const BUILDINGS: Building[] = [
  // ---- the old town. North of the square
  { name: 'Corner House', r: R(11, 11, 17, 16), h: 3, art: 'newari', front: 2, tint: 0, roof: 'x' },
  { name: 'Tea House', r: R(18, 11, 24, 16), h: 3, art: 'newari', front: 2, tint: 1, roof: 'flat', play: true, signs: 'चिया पसल' },
  { name: 'Brass Shop', r: R(27, 11, 33, 16), h: 3, art: 'newari', front: 2, tint: 2, roof: 'flat', play: true, signs: 'BRASS & BELLS' },
  { name: 'Tall House', r: R(34, 11, 40, 16), h: 4, art: 'newari', front: 1, tint: 3, roof: 'x' },
  // west of it
  { name: 'West House', r: R(11, 17, 16, 24), h: 4, art: 'newari', front: 1, tint: 1, roof: 'y' },
  { name: 'Mask Shop', r: R(11, 27, 16, 35), h: 3, art: 'newari', front: 1, tint: 3, roof: 'flat', play: true, signs: 'MASKS' },
  // east of it
  { name: 'East House', r: R(36, 17, 40, 25), h: 3, art: 'newari', front: 3, tint: 2, roof: 'flat', play: true, signs: 'थाङ्का ART' },
  { name: 'Weaver', r: R(36, 28, 40, 35), h: 4, art: 'newari', front: 3, tint: 0, roof: 'y' },
  // south of it (the courtyard house is built below)
  { name: 'Potter', r: R(22, 36, 25, 44), h: 3, art: 'newari', front: 0, tint: 2, roof: 'y', signs: 'POTS' },
  { name: 'South House', r: R(28, 36, 33, 44), h: 4, art: 'newari', front: 0, tint: 1, roof: 'y' },
  { name: 'Lane Kitchen', r: R(34, 36, 40, 44), h: 3, art: 'newari', front: 2, tint: 3, roof: 'flat', play: true, signs: 'भोजनालय' },
  // ---- the tourist street, its north side
  { name: 'Hotel Snow Moon', r: R(47, 19, 51, 24), h: 5, art: 'concrete', front: 2, tint: 0, roof: 'flat', signs: 'HOTEL SNOW MOON|मोमो|TREK GEAR' },
  { name: 'Blue Yak Bar', r: R(52, 19, 56, 24), h: 3, art: 'concrete', front: 2, tint: 1, roof: 'flat', play: true, signs: 'BLUE YAK BAR|चिया|MAPS' },
  { name: 'Lucky Bird', r: R(59, 19, 63, 24), h: 4, art: 'concrete', front: 2, tint: 2, roof: 'flat', signs: 'LUCKY BIRD|MOMO|पसल' },
  { name: 'Red Drum', r: R(64, 19, 69, 24), h: 3, art: 'concrete', front: 2, tint: 3, roof: 'flat', play: true, signs: 'RED DRUM LIVE|कफी|TATTOO' },
  { name: 'Hotel Sky Kite', r: R(70, 19, 76, 24), h: 5, art: 'concrete', front: 2, tint: 4, roof: 'flat', signs: 'HOTEL SKY KITE|होटल|MONEY' },
  // and behind it, on the north road
  { name: 'Bright Electric', r: R(47, 11, 53, 16), h: 3, art: 'concrete', front: 0, tint: 5, roof: 'flat', signs: 'BRIGHT ELECTRIC|मोबाइल|TILES' },
  { name: 'Sun Medical', r: R(54, 11, 60, 16), h: 3, art: 'concrete', front: 0, tint: 2, roof: 'flat', play: true, signs: 'SUN MEDICAL|औषधि|CLINIC' },
  { name: 'Hill Bank', r: R(63, 11, 68, 16), h: 4, art: 'concrete', front: 0, tint: 1, roof: 'flat', signs: 'HILL FINANCE|सुन चाँदी|GOLD' },
  { name: 'Cinema House', r: R(69, 11, 76, 16), h: 4, art: 'concrete', front: 0, tint: 0, roof: 'flat', signs: 'CINEMA TARA|फिल्म|SNACKS' },
  // ---- the bus park's workshops
  { name: 'Workshops', r: R(47, 41, 59, 44), h: 2, art: 'concrete', front: 0, tint: 5, roof: 'flat', play: true, signs: 'TYRES|ग्यारेज|PAINT|WELDING' },
];
/** The courtyard house: a ring of one storey-block round an open court, a low passage through its north side and another through its south. */
const YARD = R(11, 36, 21, 44), COURT = R(14, 39, 18, 41), PASS_X = 16;
const SQUARE = R(17, 17, 35, 35), TEMPLE = { x: 26.5, y: 26.5 }, STUPA = { x: 69.5, y: 38 };
/**
 * The crooked quarter: rows of houses (map/houses.ts), each turned a little from the next, no two rows quite in line, round a little square with a tree in it. The
 * lanes and alleys are what is left between them. Most roofs are three storeys up and the alleys narrow, so that the whole quarter
 * can be crossed over the roofs at a run; three stone stairs lead up from the streets round it.
 */
const SIGNS_OLD = ['चिया पसल', 'THANGKA', 'खाजा घर', 'KHUKURI', 'पसल', 'FELT & WOOL', 'मःम', 'SINGING BOWLS'];
const CROOKED: Row[] = [
  // north-west: along the road, along the lane to the square, and one at the west end
  { x: 11.15, y: 51.15, turn: 2, lots: [['flat', 3, 4.2, 4.4], ['gable', 3, 3.7, 4.2, 0.15]] },
  { x: 20.7, y: 51.35, turn: -3, lots: [['stair', 3, 1.9, 4.4], ['flat', 3, 4.4, 4.4]] },
  { x: 11.2, y: 61.7, turn: 272, lots: [['flat', 3, 5.0, 4.3]] },
  { x: 23.3, y: 61.7, turn: 187, lots: [['flat', 3, 3.9, 4.0], ['flat', 3, 3.1, 3.8, 0.2]] },
  { x: 27.3, y: 56.6, turn: 104, lots: [['gable', 3, 4.0, 2.9]] },
  // north-east
  { x: 29.7, y: 51.1, turn: 2.5, lots: [['flat', 3, 4.3, 4.4], ['up', 3, 3.3, 4.3, 0.2], ['flat', 4, 3.5, 4.4]] },
  { x: 40.85, y: 56.6, turn: 91, lots: [['flat', 4, 2.7, 4.3], ['down', 4, 2.7, 4.3, 0.15], ['flat', 3, 3.3, 4.4]] },
  { x: 28.7, y: 62.9, turn: 281, lots: [['gable', 3, 3.4, 4.4], ['flat', 3, 3.1, 4.4]] },
  // south-west
  { x: 11.15, y: 64.1, turn: -4, lots: [['flat', 3, 3.8, 4.7], ['gable', 3, 3.0, 4.8, 0.1]] },
  { x: 21.35, y: 65.3, turn: 87, lots: [['flat', 3, 4.0, 2.9]] },
  { x: 21.45, y: 70.1, turn: 79, lots: [['flat', 3, 3.9, 4.0]] },
  { x: 11.15, y: 74.5, turn: 270, lots: [['stair', 3, 1.9, 4.4], ['flat', 3, 2.8, 4.3]] },
  { x: 21.3, y: 78.85, turn: 181, lots: [['flat', 3, 3.5, 3.6], ['up', 3, 3.0, 3.7, 0.15], ['flat', 4, 3.5, 3.7]] },
  // south-east
  { x: 27.7, y: 68.9, turn: -7, lots: [['flat', 3, 3.7, 4.2], ['gable', 3, 3.2, 4.0, 0.2]] },
  { x: 35.7, y: 67.6, turn: 4, lots: [['flat', 3, 5.0, 4.4]] },
  { x: 40.85, y: 78.85, turn: 180, lots: [['gable', 3, 3.9, 4.4], ['stair', 3, 1.9, 4.4], ['flat', 3, 3.7, 4.3, 0.1]] },
  { x: 29.5, y: 78.8, turn: 184, lots: [['flat', 3, 5.2, 4.1]] },
].map(r => ({ ...r, signs: SIGNS_OLD, sway: -2 }) as Row); // (more than this, or the other way, and a gap opens in the run over the roofs: tests/kyard.test.ts)
/** Its four lanes in to the square, each with half its width, winding a little; they are paved the way they run, and the square in rings round its tree. */
const LANES: [Path & { parts: [number, number][] }, number][] = [
  [{ x: 28.35, y: 50.95, turn: 90, parts: [[5, -2], [4, 16], [3.4, 8]] }, 1.35], [{ x: 41.1, y: 66.6, turn: 182, parts: [[6, 3], [7.2, -6]] }, 1.3],
  [{ x: 22.8, y: 79.1, turn: 270, parts: [[5, 3], [4.8, 6]] }, 1.5], [{ x: 10.9, y: 62.9, turn: 0, parts: [[6, -4], [5.6, 2]] }, 1.15],
];
const PIPAL = { x: 24.6, y: 65.6 };
const STALLS = [R(18, 34, 19, 34), R(33, 34, 34, 34), R(55, 31, 57, 31), R(48, 31, 50, 31)];
const COWS: [number, number, number][] = [[59.6, 33.4, 1.4]];

const P = (type: number, x: number, y: number, h = 0): PropPlace => ({ type, x, y, z: G, h });
// (street furniture stands in the kerb side of the pavement, as on The Yard; the poles that carry the wires are put up below)
const PROPS: PropPlace[] = [
  P(PropT.Lamp, 14.5, 10.25, N), P(PropT.Lamp, 37.0, 10.25, N), P(PropT.Lamp, 10.25, 21.0, WEST), P(PropT.Lamp, 10.25, 32.0, WEST),
  P(PropT.Lamp, 41.75, 21.0, E), P(PropT.Lamp, 41.75, 33.5, E), P(PropT.Lamp, 22.0, 45.75, S), P(PropT.Lamp, 37.0, 45.75, S),
  P(PropT.Lamp, 54.5, 25.75, S), P(PropT.Lamp, 61.0, 25.75, S), P(PropT.Lamp, 67.0, 25.75, S), P(PropT.Lamp, 58.0, 30.25, N), P(PropT.Lamp, 71.5, 30.25, N),
  P(PropT.Lamp, 54.0, 45.75, S), P(PropT.Lamp, 69.5, 45.75, S),
  // the mouths of the lanes: a post each side and one in the middle. A bike goes between, a car does not
  ...[25.35, 26.0, 26.65].map(x => P(PropT.Bollard, x, 11.4)), ...[26.35, 27.0, 27.65].map(x => P(PropT.Bollard, x, 44.6)),
  ...[25.35, 26.0, 26.65].map(y => P(PropT.Bollard, 11.4, y)), ...[26.35, 27.0, 27.65].map(y => P(PropT.Bollard, 40.6, y)),
  P(PropT.Bench, 18.0, 30.0, WEST), P(PropT.Bench, 34.9, 22.0, E), P(PropT.Bin, 34.8, 23.4), P(PropT.Planter, 17.6, 33.0), P(PropT.Planter, 35.4, 33.0),
  // the crooked quarter: posts at the mouths of its four lanes, lamps on the pavements round it, things left by a wall
  ...[-0.66, 0, 0.66].map(o => P(PropT.Bollard, 28.4 + o, 51.6)), ...[-0.99, -0.33, 0.33, 0.99].flatMap(o => [P(PropT.Bollard, 22.75 + o, 78.6), P(PropT.Bollard, 11.4, 62.9 + o * 0.85), P(PropT.Bollard, 40.6, 66.6 + o)]),
  ...[[15.4, 50.25, N], [24.0, 50.25, N], [36.0, 50.25, N], [10.25, 56.5, WEST], [10.25, 70.5, WEST], [41.75, 57.5, E], [41.75, 73.5, E], [16.5, 79.75, S], [33.5, 79.75, S]].map(([x, y, h]) => P(PropT.Lamp, x, y, h)),
  // the back lane
  P(PropT.Crate, 50.5, 17.5), P(PropT.Crate, 51.3, 17.4), P(PropT.Dumpster, 65.6, 17.5, E), P(PropT.Bin, 60.3, 17.4), P(PropT.Barrel, 71.5, 17.5),
  // the bus park
  P(PropT.Barrel, 48.0, 39.6), P(PropT.Barrel, 48.6, 40.2), P(PropT.FuelBarrel, 59.2, 39.7), P(PropT.Cone, 53.5, 39.0), P(PropT.BusStop, 60.4, 35.5, S), P(PropT.Crate, 58.0, 40.2),
];

export const kyard: Recipe = {
  id: 'kyard',
  title: 'Kathmandu Yard',
  status: 'workshop',
  about: 'The look of Kathmandu, being settled before the city is built.',
  standard: true,
  players: [1, 12],
  build: () => {
    const c = new City(W, H, LV, 11, G), { w, net } = c, sh = new Shapes(c), k = new Kathmandu(c, sh);
    for (const f of ['roofRamps', 'planks', 'ladders']) (c as unknown as Record<string, () => void>)[f] = () => {};

    // ---------------------------------------------------------------- land and roads
    c.land(R(4, 4, 83, 51)); c.land(R(4, 52, 47, 85));
    for (const y of [6, 46]) c.street('x', y, 6, 81);
    c.street('x', 80, 6, 45);
    for (const [x, to] of [[6, 83], [42, 83], [78, 49]]) c.street('y', x, 6, to);
    c.street('x', 26, 42, 81);
    c.afterRoads();

    // ---------------------------------------------------------------- the ground
    c.walk(R(11, 11, 40, 44), Mat.Stone);                                       // the lanes
    c.walk(SQUARE, Mat.Cobble); c.walk(COURT, Mat.Brick);
    c.walk(R(47, 11, 76, 24), Mat.Cobble);                                      // the back lane and the alleys
    c.walk(R(47, 31, 60, 44), Mat.Gravel); c.walk(R(61, 31, 76, 44), Mat.Plaza);

    // ---------------------------------------------------------------- buildings
    for (const b of BUILDINGS) k.building(b);
    // the courtyard house: four wings under one roof that falls both to the street and to the court
    {
      const h = 3, top = G + h, inCourt = (x: number, y: number) => x >= COURT.x0 && x <= COURT.x1 && y >= COURT.y0 && y <= COURT.y1;
      for (const r of [R(YARD.x0, YARD.y0, YARD.x1, COURT.y0 - 1), R(YARD.x0, COURT.y1 + 1, YARD.x1, YARD.y1), R(YARD.x0, COURT.y0, COURT.x0 - 1, COURT.y1), R(COURT.x1 + 1, COURT.y0, YARD.x1, COURT.y1)]) c.building(r, h, 0, { access: 'none', roof: false });
      heightfield(w, YARD.x0, YARD.y0, YARD.x1, YARD.y1, (x, y) => top + 0.5 * Math.max(0, Math.min(x - YARD.x0, YARD.x1 + 1 - x, y - YARD.y0, YARD.y1 + 1 - y, Math.max(COURT.x0 - x, x - COURT.x1 - 1, COURT.y0 - y, y - COURT.y1 - 1))),
        { mat: Mat.Tile, floor: top, under: top, keepAbove: true, where: (x, y) => !inCourt(x, y) });
      for (const [y0, y1] of [[YARD.y0, COURT.y0 - 1], [COURT.y1 + 1, YARD.y1]]) {
        for (let y = y0; y <= y1; y++) { w.set(PASS_X, y, G, Shape.Empty, 0); w.set(PASS_X, y, G - 1, Shape.Cube, Mat.Brick); }
        w.zones.push({ type: 'interior', name: 'Passage', x0: PASS_X, y0, x1: PASS_X, y1, l0: G, l1: G, params: { radius: 4 } });
      }
      k.record('Courtyard House', YARD, h, { art: 'newari', front: 2, tint: 0, roof: 'ring', play: 0 });
    }
    // the crooked quarter
    const hs = new Houses(c);
    c.walk(R(11, 51, 40, 78), Mat.Cobble);
    for (const r of CROOKED) hs.row(r);
    for (const [path, half] of LANES) hs.lane(path, half, 'setts');
    hs.pave(s => ({ x: PIPAL.x + Math.cos(s / 2.15) * 2.15, y: PIPAL.y + Math.sin(s / 2.15) * 2.15, h: 0 }), 0, Math.PI * 2 * 2.15, 0.85, 'setts');
    // the Kasthamandap in the middle of the square, open to walk through; the stupa in its own
    mandap(c, TEMPLE.x, TEMPLE.y);
    const flagsOfStupa = k.stupa(STUPA.x, STUPA.y, 'Little Stupa');
    sh.shrine(22, 34, 'Wayside Shrine');

    // ---------------------------------------------------------------- roofs: ways up, and the ways across
    c.ladder(20, 17, 0);                                          // from the square up to the Tea House
    c.ladder(17, 31, 3);                                          // to the Mask Shop
    c.ladder(35, 20, 1);                                          // to the East House
    c.ladder(34, 45, 0);                                          // to the Lane Kitchen, from the south road
    c.ladder(55, 18, 2); c.ladder(67, 18, 2); c.ladder(58, 17, 0); // from the back lane to the roofs either side
    c.ladder(49, 40, 2);                                          // to the workshops' roof
    const deck = (cells: [number, number][], l: number) => { for (const [x, y] of cells) w.set(x, y, l, Shape.Grate, Mat.GrateMesh); };
    deck([[25, 14], [26, 14]], G + 2);                            // over the north lane
    deck([[54, 17], [54, 18]], G + 2);                            // over the back lane

    // ---------------------------------------------------------------- stalls, cows, poles
    for (const r of STALLS) k.stall(r);
    for (const [x, y, h] of COWS) k.cow(x, y, h);
    // along the tourist street, and up the middle road beside the old town
    k.poles([[47.3, 25.78], [52.0, 25.78], [58.9, 25.78], [64.0, 25.78], [70.0, 25.78], [76.4, 25.78]]);
    k.poles([[41.78, 13.0], [41.78, 24.0], [41.78, 31.0], [41.78, 42.0]]);
    // strings of lights over the tourist street, from roof edge to pole
    [56.7, 64.4, 70.4].forEach((x, i) => k.lights(x, 25.02, 30.22, i));
    // prayer flags: from the stupa's spire to a ring of posts, and from roof to roof across two of the lanes and a corner of the square
    flagsOfStupa();
    sh.flags(17.0, 21.5, G + 3.7, 22.5, 17.0, G + 2.9); sh.flags(36.0, 34.0, G + 3.7, 28.0, 36.0, G + 3.7);
    sh.flags(25.0, 12.5, G + 2.8, 27.0, 12.5, G + 2.8, 4); sh.flags(26.0, 40.0, G + 2.9, 28.0, 40.0, G + 3.6, 4);

    // the crooked quarter's own: the tree on its stone seat in the middle of the square and the water spout beside it, washing over the lanes, flags, kites over the roofs
    k.pipal(PIPAL.x, PIPAL.y); k.hiti(21.88, 68.31, 0.036);
    [[27.05, 57.6, 29.7, 57.5], [14.4, 61.65, 14.5, 63.85], [38.4, 65.3, 38.5, 67.8], [21.35, 76.9, 24.4, 77.0]].forEach(([x0, y0, x1, y1], i) => k.washing(x0, y0, x1, y1, i));
    for (const [x, y] of [[22.6, 61.75], [28.9, 62.0], [27.8, 69.2], [21.4, 65.9]]) sh.flags(PIPAL.x, PIPAL.y, G + 3.6, x, y, G + 2.8, 7);
    [[16.5, 53.0, 8.6, 13.2, 53.4], [36.5, 58.0, 9.6, 39.2, 63.2], [17.5, 74.5, 8.8, 19.6, 77.0], [34.0, 71.5, 9.8, 39.0, 70.0]].forEach(([x, y, z, sx, sy], i) => k.kite(x, y, z, sx, sy, i));

    // ---------------------------------------------------------------- names
    w.zones.push({ type: 'district', name: 'Old Bazaar', x0: 0, y0: 0, x1: 41, y1: 49, l0: 0, l1: LV - 1 });
    w.zones.push({ type: 'district', name: 'Crooked Quarter', x0: 0, y0: 50, x1: 47, y1: H - 1, l0: 0, l1: LV - 1 });
    w.zones.push({ type: 'district', name: 'Lantern Street', x0: 42, y0: 0, x1: W - 1, y1: 29, l0: 0, l1: LV - 1 });
    w.zones.push({ type: 'district', name: 'Stupa Gate', x0: 42, y0: 30, x1: W - 1, y1: H - 1, l0: 0, l1: LV - 1 });
    w.zones.push({ type: 'deco', name: 'manual', x0: 0, y0: 0, x1: W - 1, y1: H - 1, l0: 0, l1: LV - 1, params: { kind: 'manual' } });

    // ---------------------------------------------------------------- sockets
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    map.spawns = [[41.5, 26.5, E], [18.5, 25.5, E], [26.5, 18.5, S], [34.5, 27.5, WEST], [26.5, 34.5, N], [15.5, 40.5, E], [58.5, 25.5, S], [50.5, 30.5, N], [56.5, 37.5, WEST], [62.5, 31.5, S], [75.5, 17.5, WEST], [70.5, 30.5, WEST], [19.5, 62.5, E], [36.5, 66.5, WEST], [22.5, 76.5, N]].map(([x, y, h]) => ({ x, y, z: G, h }));
    const at = (x: number, y: number, type: number, up = 0): Spot => ({ x, y, z: G + up, cat: up ? 'roof' : 'street', type, secs: 20 });
    map.spots = [
      at(18.5, 18.5, Wp.SMG), at(34.5, 18.5, Wp.Molotov), at(34.5, 30.5, Wp.Shotgun), at(15.5, 39.5, PT.Armor), at(26.5, 39.5, PT.Health), at(53.5, 17.5, Wp.Pistol), at(74.5, 18.5, Wp.Rocket),
      at(57.5, 22.5, PT.Health), at(52.5, 38.5, PT.CarMG), at(56.5, 39.5, PT.CarOil), at(62.5, 43.5, Wp.Grenade),
      at(18.5, 56.5, PT.Armor), at(33.5, 74.0, Wp.Molotov), at(22.5, 71.5, PT.Health), at(13.0, 53.0, Wp.SMG, 3), at(33.0, 77.0, Wp.Rocket, 3), at(19.5, 72.5, PT.Double, 3),
      at(29.5, 13.5, PT.Double, 3), at(66.5, 21.5, Wp.Electro, 3), at(13.5, 31.5, Wp.Flame, 3), at(57.5, 13.5, PT.Invuln, 3),
    ];
    const parking: ParkSpot[] = [
      // the bus park: a microbus, a painted bus and a loaded lorry nose to the north, a three-wheeler and a jeep beside them
      { x: 49.5, y: 35.5, z: G, h: N, type: CAR_MICROBUS }, { x: 51.5, y: 35.5, z: G, h: N, type: CAR_PAINTEDBUS }, { x: 53.5, y: 35.5, z: G, h: N, type: CAR_LOADEDTRUCK },
      { x: 55.7, y: 35.5, z: G, h: N, type: CAR_TEMPO }, { x: 57.4, y: 35.5, z: G, h: N, type: CAR_HILLJEEP },
      // two-wheelers where people leave them: in the square, down the back lane, by the stupa
      { x: 22.5, y: 18.5, z: G, h: S, type: CAR_MOTO }, { x: 23.4, y: 18.5, z: G, h: S, type: CAR_SCOOTER }, { x: 30.5, y: 34.4, z: G, h: N, type: CAR_BICYCLE }, { x: 31.6, y: 34.4, z: G, h: N, type: CAR_CYCLERICKSHAW },
      { x: 62.3, y: 40.4, z: G, h: S, type: CAR_CYCLERICKSHAW },
      { x: 57.6, y: 20.5, z: G, h: S, type: CAR_SCOOTER }, { x: 62.5, y: 17.6, z: G, h: E, type: CAR_MOTO }, { x: 63.5, y: 33.0, z: G, h: S, type: CAR_SCOOTER },
      { x: 26.9, y: 63.3, z: G, h: 2.2, type: CAR_MOTO }, { x: 23.0, y: 63.2, z: G, h: 0.9, type: CAR_BICYCLE }, { x: 23.5, y: 74.0, z: G, h: 1.2, type: CAR_SCOOTER },
      { x: 59.0, y: 32.2, z: G, h: WEST, type: CAR_TOWNTAXI },
    ];
    map.parking = parking;
    map.props = PROPS.map(p => ({ ...p }));
    const before = map.props.map(q => `${q.type}@${q.x},${q.y}`);
    tidy(map);
    if (map.props.length !== before.length) { const left = new Set(map.props.map(q => `${q.type}@${q.x},${q.y}`)); throw new Error(`kyard: placed props stand where nothing can: ${before.filter(k => !left.has(k)).join(' ')}`); }
    return map;
  },
};
