// New Saltmarsh: a ring road round four quarters, with a market square at the heart and the
// Cut running through it. Designed in docs/archive/level/SALTMARSH.md, following docs/LEVEL_DESIGN.md.
//
// Nothing here is left to chance. The plan (tools/levelplan.ts, written out as
// saltmarsh2.plan.ts) says what every cell is and where every spawn pocket, pickup, parked car
// and way up stands; this file turns it into a world. To change the map, change the plan, run
// the tool to see what the travel times say, then build.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge, DIRX, DIRY } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import { Places } from '../src/map/places';
import { tidy } from '../src/map/tidy';
import type { Spot, Spawn, ParkSpot } from '../src/sim/gamemap';
import { Wp, PT } from '../src/sim/data/weapons';
import PLAN from './saltmarsh2.plan';

type R4 = [number, number, number, number];
interface Plan {
  grid: number; dupX: [number, number][]; dupY: [number, number][]; cls: string; mat: string; hgt: string; noCar: string; tow: string; roof: string; roofed: string; quarter: string;
  roads: { kind: 'avenue' | 'street' | 'ring'; r: R4; dir?: number }[];
  covers: { kind: 'stall' | 'planter' | 'trailer' | 'crate' | 'kiosk'; r: R4 }[];
  pockets: { id: string; name: string; x: number; y: number; face: string; team: string }[];
  pickups: { kind: string; tier: string; x: number; y: number; level?: string; secs: number }[];
  parked: [number, number, string][];
  buildings: { name: string; r: R4; h: number; q: number; roofRun?: boolean; note?: string }[];
  links: { x: number; y: number; tx: number; ty: number; to: 'tow' | 'roof'; kind: 's' | 'l' | 'r' }[];
  planks: R4[]; capZones: [string, number, number][];
}
const P = PLAN as Plan;
const N = P.grid, G = 3;
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// The plan is drawn on a first grid and laid down widened (every street inside the ring two lanes
// each way, pavements two wide: tools/levelplan.ts). Coordinates written here are on the first
// grid, and go through these on the way into the world.
const fx = (x: number) => { let o = x; for (const [p, c] of P.dupX) if (p < x) o += c; return o; };
const fy = (y: number) => { let o = y; for (const [p, c] of P.dupY) if (p < y) o += c; return o; };
/** A rectangle on the first grid, on the widened one. */
const MR = (x0: number, y0: number, x1: number, y1: number): Rect => R(fx(x0), fy(y0), fx(x1 + 1) - 1, fy(y1 + 1) - 1);
const px = (x: number) => fx(Math.floor(x)) + (x - Math.floor(x)), py = (y: number) => fy(Math.floor(y)) + (y - Math.floor(y));
const rect = (r: R4): Rect => R(r[0], r[1], r[2], r[3]);
const at = (s: string, x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : s.charCodeAt(y * N + x) - 48);
// what the plan calls each cell
const WATER = 0, ROAD = 1, PAVE = 2, BUILD = 3, OPEN = 4, VOID = 5, BRIDGE = 7, FOOTBRIDGE = 8;
// the ground of each quarter is how a player knows where they are (LEVEL_DESIGN 3.10)
const GROUND = [Mat.Pavement, Mat.Cobble, Mat.Plaza, Mat.Parking, Mat.Grass, Mat.Sand, Mat.Wood, Mat.Stone, Mat.Pavement];
const KIND: Record<string, number> = { Shotgun: Wp.Shotgun, SMG: Wp.SMG, Health: PT.Health, Armor: PT.Armor, Flamer: Wp.Flame, Molotov: Wp.Molotov, Rocket: Wp.Rocket, Electro: Wp.Electro, Grenade: Wp.Grenade, 'Car guns': PT.CarMG, Oil: PT.CarOil, Mines: PT.CarMines };
const FACE: Record<string, number> = { E: 0, SE: Math.PI / 4, S: Math.PI / 2, SW: Math.PI * 0.75, W: Math.PI, NW: -Math.PI * 0.75, N: -Math.PI / 2, NE: -Math.PI / 4 };
// wall colours by quarter (indices into the renderer's building colours), quiet ones
const TINT = [[0], [2, 5, 7, 0], [3, 6, 8], [3, 6, 1], [4, 10, 1], [0]];
/** Flights of steps up to a two-storey roof: three cells along the wall (two of steps, then a landing level with the roof), keyed by the plan's link. */
/**
 * What each building is, for the renderer (which draws a front on every block from this: see
 * the 'block' records below). The art is one of the lab's kinds, or a landmark drawn for itself.
 */
const ART: Record<string, { art: string; place?: string; sign?: string }> = {
  'North Row west': { art: 'tenement' }, 'North Row': { art: 'tenement' }, 'North Row east': { art: 'tenement' }, 'Quay House': { art: 'townhouse' },
  'Hill Row': { art: 'townhouse' }, 'Gate House': { art: 'shops', sign: 'GATE HOUSE' }, 'Clock Tower': { art: 'clocktower' },
  'Mercer Row': { art: 'shops', sign: 'MERCER ROW' }, 'Lock House': { art: 'townhouse' }, 'West Row': { art: 'tenement' }, "Cooper's Block": { art: 'tenement' },
  'Lane End Row': { art: 'shops', sign: 'LANE END' }, 'Sluice House': { art: 'townhouse' }, Tannery: { art: 'warehouse', sign: 'TANNERY' }, 'Guild Hall': { art: 'hall', place: 'cityhall', sign: 'GUILD HALL' }, 'Toll House': { art: 'diner', sign: 'TOLL HOUSE' },
  'Glass Block': { art: 'office' }, 'Police Station': { art: 'hall', place: 'police', sign: 'POLICE' }, 'East Tower': { art: 'office' }, 'Customs House': { art: 'hall', place: 'bank', sign: 'CUSTOMS HOUSE' },
  'The Needle': { art: 'needle' }, 'Exchange Arcade': { art: 'shops', sign: 'EXCHANGE ARCADE' }, 'Quay Offices': { art: 'office' },
  'Bonded Store': { art: 'warehouse', sign: 'BONDED STORE' }, 'Rope Store': { art: 'warehouse' }, Crane: { art: 'crane' }, 'The Shed': { art: 'shed', sign: 'THE SHED' }, Containers: { art: 'container' },
  Diner: { art: 'hall', place: 'diner', sign: 'DINER' }, Motel: { art: 'hall', place: 'motel', sign: 'MOTEL' }, 'The Wheel': { art: 'wheel' },
};
const FLIGHTS: Record<string, { x: number; y: number; dir: number }> = { [`${fx(53)},${fy(35)}`]: { x: fx(53), y: fy(33), dir: 2 }, [`${fx(57)},${fy(57)}`]: { x: fx(55), y: fy(57), dir: 1 } };

export const saltmarsh2: Recipe = {
  id: 'saltmarsh2',
  title: 'Saltmarsh',
  status: 'archive',
  about: 'The designed Saltmarsh: four quarters round a market square. Offered to players until Kathmandu is ready.',
  players: [8, 8],
  build: () => {
    const c = new City(N, N, 12, 2031, G);
    const { w, net } = c;
    // (the builder's passes that add steps, planks and ladders by chance are not wanted on a map where each is placed)
    for (const k of ['roofRamps', 'planks', 'ladders']) (c as unknown as Record<string, () => void>)[k] = () => {};
    const cell = (x: number, y: number) => R(x, y, x, y);

    // ---------------------------------------------------------------- ground, water, the towpath
    const LAND = MR(12, 12, 131, 131);
    c.land(LAND);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (x < LAND.x0 || y < LAND.y0 || x > LAND.x1 || y > LAND.y1) { if (at(P.cls, x, y) !== WATER) c.land(cell(x, y), G, Mat.Wood); continue; } // (the pier)
      if (at(P.cls, x, y) === WATER) c.water(cell(x, y));
      else if (at(P.tow, x, y)) c.walk(cell(x, y), Mat.Cobble, G - 1);
    }

    // ---------------------------------------------------------------- roads
    for (const rd of P.roads) net.road(rd.kind, rd.r[0], rd.r[1], rd.r[2], rd.r[3], rd.dir === undefined ? {} : { dir: rd.dir });
    c.afterRoads(1);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = at(P.cls, x, y), road = c.use[c.i2(x, y)] === 1;
      if (road) continue;
      if (k === OPEN) c.walk(cell(x, y), GROUND[at(P.mat, x, y)]);
      else if (k === PAVE) c.walk(cell(x, y), Mat.Pavement);
      else if (k === BRIDGE) c.walk(cell(x, y), Mat.Pavement, G); // the pavement of a road bridge
    }

    // ---------------------------------------------------------------- footbridges: a hump each, so that the towpath runs on beneath
    for (let y = 0; y < N; y++) {
      const c0 = fx(69), c1 = fx(73), mid = fx(71);
      if (at(P.cls, mid, y) !== FOOTBRIDGE) continue;
      for (let x = c0; x <= c1; x++) { w.set(x, y, G, Shape.Cube, Mat.Wood); c.use[c.i2(x, y)] = 4; }
      c.stair(c0 - 1, y, 1, G); c.stair(c1 + 1, y, 3, G);
      const outer = at(P.cls, mid, y - 1) !== FOOTBRIDGE ? 0 : at(P.cls, mid, y + 1) !== FOOTBRIDGE ? 2 : -1;
      if (outer >= 0) for (let x = c0; x <= c1; x++) w.setEdge(x, y, G + 1, outer, Edge.Rail);
    }

    // ---------------------------------------------------------------- buildings
    const pl = new Places(c);
    let n = 0;
    for (const b of P.buildings) {
      const r = rect(b.r), tint = TINT[b.q][n++ % TINT[b.q].length];
      if (b.name === 'The Bowl' || b.name === 'The Stack') continue;
      if (b.name === 'The Shed') {
        c.warehouse(r, 6, 'The Shed');
        for (const [x, y] of [[fx(50), r.y0], [fx(50), r.y1]]) w.set(x, y, G, Shape.Empty, Mat.None); // a door for people in each long wall
        continue;
      }
      if (b.name === 'Dockside Body Shop') { pl.bodyShop(r, 0, b.name); continue; }
      if (b.name === 'Boardwalk Gas kiosk') { pl.gas(MR(88, 75, 99, 84), 0, 'Boardwalk Gas'); continue; }
      // roofs in play get a parapet; the rest are out of reach and have none
      c.building(r, b.h, tint, { access: 'none', roof: !!b.roofRun });
      // (a court or a passage cut into the block: open ground again, with the block's walls round it)
      c.each(r, (x, y) => { if (at(P.cls, x, y) === BUILD) return; c.clearAbove(x, y, G); w.bId[c.i2(x, y)] = 0; c.use[c.i2(x, y)] = 4; w.set(x, y, G - 1, Shape.Cube, GROUND[at(P.mat, x, y)]); });
      if (b.name === 'Police Station') w.zones.push({ type: 'place', name: 'Glass Row Police', x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: G, l1: G + b.h, params: { kind: 'police', sx: (r.x0 + r.x1 + 1) / 2, sy: r.y1 + 1, sz: G + b.h, face: 2 } });
    }
    // what each block is, for whoever draws it: its art, how many storeys, which side is its front (the one with most street along it), and whether its roof is in play (then nothing may stand on it)
    const blockRec = (name: string, r: Rect, h: number, roofRun: boolean) => {
      const a = ART[name] ?? { art: 'tenement' };
      const open = (x: number, y: number) => { const k = at(P.cls, x, y); return k === ROAD || k === BRIDGE ? 3 : k === PAVE ? 2 : k === OPEN ? 1 : 0; };
      const side = [0, 0, 0, 0];
      for (let x = r.x0; x <= r.x1; x++) { side[0] += open(x, r.y0 - 1) + open(x, r.y0 - 2); side[2] += open(x, r.y1 + 1) + open(x, r.y1 + 2); }
      for (let y = r.y0; y <= r.y1; y++) { side[3] += open(r.x0 - 1, y) + open(r.x0 - 2, y); side[1] += open(r.x1 + 1, y) + open(r.x1 + 2, y); }
      // (per block of frontage, so that a long side does not win by length alone)
      const per = side.map((v, d) => v / (d % 2 ? r.y1 - r.y0 + 1 : r.x1 - r.x0 + 1));
      const front = per.indexOf(Math.max(...per));
      w.zones.push({ type: 'deco', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: G, l1: G + h, params: { kind: 'block', art: a.art, storeys: h, front, play: roofRun ? 1 : 0, seed: (r.x0 * 31 + r.y0 * 17) % 97, ...(a.place ? { place: a.place } : {}), ...(a.sign ? { sign: a.sign } : {}) } });
    };
    for (const b of P.buildings) if (b.name !== 'The Bowl' && b.name !== 'The Stack' && b.name !== 'Dockside Body Shop' && b.name !== 'Boardwalk Gas kiosk') blockRec(b.name, rect(b.r), b.h, !!b.roofRun);
    for (const cv of P.covers) w.zones.push({ type: 'deco', name: cv.kind, x0: cv.r[0], y0: cv.r[1], x1: cv.r[2], y1: cv.r[3], l0: G, l1: G + 1, params: { kind: 'cover', art: cv.kind } });
    { const b = MR(82, 91, 101, 110); w.zones.push({ type: 'deco', name: 'The Bowl', x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, l0: G, l1: G + 2, params: { kind: 'block', art: 'stadium', storeys: 2, front: 0, play: 1, seed: 1 } }); }
    { const b = MR(95, 21, 108, 35); w.zones.push({ type: 'deco', name: 'The Stack', x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, l0: G, l1: G + 2, params: { kind: 'block', art: 'carpark', storeys: 1, front: 2, play: 1, seed: 1, sign: 'THE STACK' } }); }
    // the Stack: a deck of parked cars with a ramp, and steps at two corners
    const STACK = MR(95, 21, 108, 35);
    c.deckPark(STACK);
    c.stair(px(98), py(22), 1, G); c.stair(px(104), STACK.y1 + 1, 0, G);
    // the Bowl: stands two thick round a pitch (the outer two storeys, the inner one), a gate in the middle of each side
    {
      const outer = c.newId(), inner = c.newId();
      const bw = MR(82, 91, 101, 110);
      for (let y = bw.y0; y <= bw.y1; y++) for (let x = bw.x0; x <= bw.x1; x++) {
        if (at(P.cls, x, y) !== BUILD) continue;
        const h = at(P.hgt, x, y);
        for (let l = G; l < G + h; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 9);
        w.bId[c.i2(x, y)] = h === 2 ? outer : inner; c.use[c.i2(x, y)] = 3;
      }
    }

    // ---------------------------------------------------------------- cover
    for (const cv of P.covers) {
      const r = rect(cv.r);
      if (cv.kind === 'trailer' || cv.kind === 'kiosk') { c.building(r, 1, cv.kind === 'kiosk' ? 4 : 3, { access: 'none', roof: false }); continue; }
      if (cv.kind === 'crate') { c.each(r, (x, y) => { w.set(x, y, G, Shape.Cube, Mat.Container, 5); c.use[c.i2(x, y)] = 3; }); continue; }
      // waist high: a half block to stand on, with a low wall round it that stops a shot from its own level
      c.each(r, (x, y) => {
        w.set(x, y, G, Shape.Slab, cv.kind === 'planter' ? Mat.Grass : Mat.Container, cv.kind === 'planter' ? 0 : 2); c.use[c.i2(x, y)] = 3;
        for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx < r.x0 || nx > r.x1 || ny < r.y0 || ny > r.y1) w.setEdge(x, y, G, d, Edge.Low); }
      });
    }

    // ---------------------------------------------------------------- ways up and down
    for (const k of P.links) {
      const dir = k.tx > k.x ? 1 : k.tx < k.x ? 3 : k.ty > k.y ? 2 : 0;
      if (k.to === 'tow') { c.stair(k.x, k.y, (dir + 2) & 3, G - 1); continue; } // cut into the bank: its foot on the towpath, its head on the street
      if (k.kind === 'l') { c.ladder(k.x, k.y, dir); continue; }
      if (k.kind === 'r') continue; // (the Stack's own ramp)
      if (k.tx >= STACK.x0 && k.tx <= STACK.x1 && k.ty >= STACK.y0 && k.ty <= STACK.y1) continue; // (the Stack's steps, above)
      const f = FLIGHTS[`${k.x},${k.y}`];
      if (!f) { c.stair(k.x, k.y, dir, G); continue; } // one storey: a single flight
      for (let i = 0; i < 3; i++) {
        const x = f.x + DIRX[f.dir] * i, y = f.y + DIRY[f.dir] * i, top = G + Math.min(i, 2);
        for (let l = G; l < top; l++) w.set(x, y, l, Shape.Cube, Mat.Stairs);
        if (i < 2) w.set(x, y, top, Shape.StairN + f.dir, Mat.Stairs);
        c.use[c.i2(x, y)] = 3;
      }
    }
    // planks from roof to roof, level with the roofs they join
    for (const pk of P.planks) c.each(rect(pk), (x, y) => {
      const h = Math.max(at(P.hgt, x - 1, y), at(P.hgt, x + 1, y), at(P.hgt, x, y - 1), at(P.hgt, x, y + 1), at(P.hgt, x - 2, y), at(P.hgt, x + 2, y));
      w.set(x, y, G + h - 1, Shape.Grate, Mat.GrateMesh);
    });
    // the two car jumps over the Cut
    c.kicker(fx(68) - 1, fy(38), 1, fy(40) - fy(38)); c.kicker(fx(75), fy(113), 3, 2);

    // ---------------------------------------------------------------- edges
    // Where ground for people meets ground a car can use: posts, or round the market island a
    // rail (it stops a slow car and gives way to a fast one). Along the towpath's trench and
    // the water: a rail.
    const walk = (x: number, y: number) => { const k = at(P.cls, x, y); return k === ROAD || k === PAVE || k === OPEN || k === BRIDGE; };
    const isStair = (x: number, y: number) => { const s = w.getShape(x, y, G - 1); return s >= Shape.StairN && s <= Shape.StairW; };
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (!walk(x, y) || w.getShape(x, y, G) || isStair(x, y)) continue;
      const mine = at(P.noCar, x, y) === 1, heart = at(P.quarter, x, y) === 5 || (x >= fx(60) && x <= fx(84) - 1 && y >= fy(60) && y <= fy(84) - 1);
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRX[d], ny = y + DIRY[d], nk = at(P.cls, nx, ny);
        if (nk === WATER || nk === VOID) { if (!isStair(nx, ny) && !(nk === VOID && w.getShape(nx, ny, G - 1) === Shape.Cube)) w.setEdge(x, y, G, d, Edge.Rail); continue; }
        if (mine && walk(nx, ny) && at(P.noCar, nx, ny) === 0 && !w.getShape(nx, ny, G) && !w.edgeAt(x, y, G, d)) {
          if (heart) { w.setEdge(x, y, G, d, Edge.Rail); continue; }
          // Posts only across an opening (the mouth of an alley, the way into a court): a run of four
          // cells or fewer along the edge. A long edge is left open: a fence of posts all along a
          // street is clutter that does nothing a kerb does not.
          const ax = d === 0 || d === 2 ? 1 : 0, ay = 1 - ax;
          const cand = (k: number) => { const cx = x + ax * k, cy = y + ay * k, ox = cx + DIRX[d], oy = cy + DIRY[d]; return at(P.noCar, cx, cy) === 1 && walk(cx, cy) && walk(ox, oy) && at(P.noCar, ox, oy) === 0; };
          let run = 1; for (let k = 1; k < 6 && cand(k); k++) run++; for (let k = -1; k > -6 && cand(k); k--) run++;
          if (run <= 4) w.setEdge(x, y, G, d, Edge.Posts);
        }
      }
    }

    // ---------------------------------------------------------------- names
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'neighbourhood') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: 11 });
    zone('Old Town', MR(0, 0, 70, 70), 'district'); zone('Glass Row', MR(71, 0, 143, 70), 'district');
    zone('Docklands', MR(0, 71, 70, 143), 'district'); zone('Boardwalk', MR(71, 71, 143, 143), 'district');
    zone('Market Square', MR(57, 57, 86, 86));
    zone('Clockgate', MR(36, 33, 51, 44)); zone('Lane End', MR(20, 57, 56, 58)); zone('North Row', MR(20, 20, 66, 31));
    zone('Exchange Plaza', MR(79, 41, 108, 56)); zone('The Stack', MR(95, 21, 108, 36)); zone('Exchange Walk', MR(87, 57, 123, 58));
    zone('Crane Yard', MR(20, 87, 34, 104)); zone('The Stacks', MR(22, 109, 62, 122)); zone('Shed Lane', MR(20, 85, 56, 86));
    zone('The Bowl', MR(82, 91, 101, 110)); zone('Funfair', MR(113, 87, 123, 123)); zone('The Beach', MR(74, 87, 80, 123)); zone('The Pier', MR(94, 131, 97, 141));
    zone('The Cut', MR(69, 20, 73, 56)); zone('The Cut', MR(69, 87, 73, 123));

    // ---------------------------------------------------------------- sockets, every one from the plan
    const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 });
    pl.finish(map);
    const roofZ = (x: number, y: number) => w.topLevel(Math.floor(x), Math.floor(y)) + 1;
    map.spawns = P.pockets.map((k): Spawn => ({ x: k.x, y: k.y, z: G, h: FACE[k.face], ...(k.team === 'A' ? { team: 0 } : k.team === 'B' ? { team: 1 } : {}) }));
    const spots: Spot[] = [];
    for (const k of P.pickups) {
      if (k.tier === 'power') { map.power = { x: k.x + 0.5, y: k.y + 0.5, z: G + 1, name: 'the bridge', kinds: [PT.Double], every: k.secs, first: 60 }; continue; }
      const z = k.level === 'tow' ? G - 1 : k.level === 'roof' ? roofZ(k.x, k.y) : G;
      // (in the middle of its cell: something lying on the line between two cells is on the line of a wall as often as not)
      spots.push({ x: Math.floor(k.x) + 0.5, y: Math.floor(k.y) + 0.5, z, cat: k.tier === 'car' ? 'car' : k.level === 'roof' ? 'roof' : 'street', type: KIND[k.kind], secs: k.secs });
    }
    map.spots = spots;
    // parked cars from the plan (the places have set down their own: the tow truck, the tanker)
    const parking: ParkSpot[] = map.parking.filter(p => Math.abs(p.z - G) < 0.1 && w.zones.some(z => z.type === 'place' && p.x >= z.x0 && p.x <= z.x1 + 1 && p.y >= z.y0 && p.y <= z.y1 + 1));
    const deck = map.parking.filter(p => p.z > G + 0.5);
    for (const [x, y, why] of P.parked) {
      if (why.startsWith('the Stack') || why === 'Boardwalk Gas') continue; // (the deck has its own bays, and the forecourt its tanker)
      const ns = at(P.cls, Math.floor(x) - 1, Math.floor(y)) === ROAD || at(P.cls, Math.floor(x) + 1, Math.floor(y)) === ROAD;
      parking.push({ x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5, z: G, h: ns ? Math.PI / 2 : 0 });
    }
    map.parking = [...parking, ...deck];
    map.capZones = P.capZones.map(([, x, y]) => ({ x, y, z: G }));
    map.arrivals = [{ x: px(112.5), y: py(98.5), z: G, h: Math.PI / 2, type: 11, at: 240, name: 'A tank at the funfair' }];
    // props scattered by the builder that have landed on a socket or a parked car are taken away again
    map.props = map.props.filter(p => !map.spawns.some(s => Math.hypot(s.x - p.x, s.y - p.y) < 1.6) && !map.spots.some(s => Math.abs(s.z - p.z) < 0.6 && Math.hypot(s.x - p.x, s.y - p.y) < 1.2) && !map.parking.some(s => Math.abs(s.z - p.z) < 0.6 && Math.hypot(s.x - p.x, s.y - p.y) < 2.2));
    // nor is anything left standing in a way less than three blocks wide: a dumpster in the mouth of an alley shuts it
    const free = (x: number, y: number) => walk(x, y) && !w.getShape(x, y, G);
    const run = (x: number, y: number, dx: number, dy: number) => { let k = 1; for (let i = 1; i < 3 && free(x + dx * i, y + dy * i); i++) k++; for (let i = 1; i < 3 && free(x - dx * i, y - dy * i); i++) k++; return k; };
    map.props = map.props.filter(p => { const x = Math.floor(p.x), y = Math.floor(p.y); return Math.abs(p.z - G) > 0.1 || Math.min(run(x, y, 1, 0), run(x, y, 0, 1)) >= 3; });
    tidy(map);
    return map;
  },
};
