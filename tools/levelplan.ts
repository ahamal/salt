// The paper plan of new Saltmarsh: npx tsx tools/levelplan.ts
// The plan is data (rectangles on a 144 x 144 grid, in blocks). This file rasterises it, walks it
// (on foot and by car) to get the travel times the design depends on, checks it against its own
// rules, and draws the plans in docs/level/. It is the stage before the block-out in the game:
// change the plan here first, see what the times say, then build. See docs/level/SALTMARSH.md.
import { writeFileSync, mkdirSync } from 'node:fs';

type R = [number, number, number, number]; // x0, y0, x1, y1, both ends included
// Widening (2026-12-20). The plan below is written on the first 144 grid. The streets inside the
// ring were found too tight in play, so each is widened as the plan is laid down: every street
// from two lanes to four, and its pavements from one block to two. A column or row named here is
// laid down that many times more; everything past it moves along, so the blocks keep their size
// and the map grows. (The ring and the alleys are as drawn.)
const DUP_X: [number, number][] = [[35, 1], [36, 2], [38, 1], [64, 1], [65, 2], [67, 1], [75, 1], [76, 2], [78, 1], [109, 1], [110, 2], [112, 1]];
const DUP_Y: [number, number][] = [[37, 1], [38, 2], [40, 1], [70, 1], [71, 2], [73, 1], [105, 1], [106, 2], [108, 1]];
/** Where a column (row) of the plan as written begins on the widened grid. */
const FX = (x: number) => { let o = x; for (const [p, c] of DUP_X) if (p < x) o += c; return o; };
const FY = (y: number) => { let o = y; for (const [p, c] of DUP_Y) if (p < y) o += c; return o; };
/** A rectangle of the plan as written, on the widened grid (a column laid down twice is in it twice). */
const MR = (r: R): R => [FX(r[0]), FY(r[1]), FX(r[2] + 1) - 1, FY(r[3] + 1) - 1];
/** A point: the same place within its cell. */
const PX = (x: number) => FX(Math.floor(x)) + (x - Math.floor(x)), PY = (y: number) => FY(Math.floor(y)) + (y - Math.floor(y));
const N = 160;
const RUN = 3.2, SPRINT = 4.5, CAR = 8; // blocks a second: on foot, sprinting, and a car's average through streets and corners

// ---------------------------------------------------------------- classes of cell
const WATER = 0, ROAD = 1, PAVE = 2, BUILD = 3, OPEN = 4, VOID = 5 /* the towpath's trench, seen from street level */, COVER = 6, BRIDGE = 7 /* a road deck over the Cut */, FOOTBRIDGE = 8;
const cls = new Uint8Array(N * N), mat = new Uint8Array(N * N), hgt = new Uint8Array(N * N), noCar = new Uint8Array(N * N), quarter = new Uint8Array(N * N);
const tow = new Uint8Array(N * N); // the towpath, one level down
const roof = new Uint8Array(N * N); // roofs in play (the two roof runs, the car park's top deck, the Bowl's stands)
const I = (x: number, y: number) => y * N + x;
const fillRaw = (r: R, f: (i: number, x: number, y: number) => void) => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if (x >= 0 && y >= 0 && x < N && y < N) f(I(x, y), x, y); };
/** Every cell of a rectangle of the plan as written (on the widened grid). */
const fill = (r: R, f: (i: number, x: number, y: number) => void) => fillRaw(MR(r), f);
// materials (what the ground is: the first thing a player reads from above)
const M = { none: 0, cobble: 1, paving: 2, concrete: 3, grass: 4, sand: 5, planks: 6, market: 7, quay: 8 };
const Q = { none: 0, old: 1, glass: 2, docks: 3, board: 4, heart: 5 };
const open = (r: R, m: number, q: number, cars = true) => fill(r, i => { cls[i] = OPEN; mat[i] = m; quarter[i] = q; noCar[i] = cars ? 0 : 1; });
/** Every traffic road, as the map builder needs it: its kind (an avenue is five wide with a median, a street two, a ring lane one way) and for a ring lane the way it runs (0 north, 1 east, 2 south, 3 west). */
const roads: { kind: 'avenue' | 'street' | 'ring'; r: R; dir?: number }[] = [];
const road = (r: R, kind: 'avenue' | 'street' | 'ring' = 'street', dir?: number) => { roads.push(dir === undefined ? { kind, r: MR(r) } : { kind, r: MR(r), dir }); fill(r, i => { cls[i] = cls[i] === WATER || cls[i] === VOID ? BRIDGE : ROAD; noCar[i] = 0; tow[i] = 0; }); };
const pave = (r: R) => fill(r, i => { if (cls[i] === ROAD || cls[i] === BRIDGE) return; const over = cls[i] === WATER || cls[i] === VOID; cls[i] = over ? BRIDGE : PAVE; noCar[i] = over ? 1 : 0; if (over) tow[i] = 0; });
const roofed = new Uint8Array(N * N); // ground with a roof over it (the Shed, the Stack's lower floor): drawn hatched

interface Building { name: string; r: R; h: number; q: number; roofRun?: boolean; note?: string }
const buildings: Building[] = [];
const build = (name: string, r0: R, h: number, q: number, o: Partial<Building> = {}) => {
  // (a landmark keeps its size, in the middle of the ground it stood on: a clock tower is not to be stretched)
  let r = MR(r0);
  if (o.note === 'landmark') { const w = r0[2] - r0[0], d = r0[3] - r0[1], x0 = Math.floor((r[0] + r[2] - w) / 2), y0 = Math.floor((r[1] + r[3] - d) / 2); r = [x0, y0, x0 + w, y0 + d]; }
  buildings.push({ name, r, h, q, ...o }); fillRaw(r, i => { cls[i] = BUILD; hgt[i] = h; quarter[i] = q; if (o.roofRun) roof[i] = 1; }); };
/** Cover, by kind: a stall, planter or crate is waist high (vaulted, stops a shot from its own level); a trailer or kiosk is a storey high. */
const covers: { kind: 'stall' | 'planter' | 'trailer' | 'crate' | 'kiosk'; r: R }[] = [];
const cover = (r: R, kind: 'stall' | 'planter' | 'trailer' | 'crate' | 'kiosk' = 'stall') => { covers.push({ kind, r: MR(r) }); fill(r, i => { cls[i] = COVER; hgt[i] = 1; }); };

// ---------------------------------------------------------------- the plan
// sea all round; land; the Cut and its towpaths
open([12, 12, 131, 131], M.quay, Q.none);
fill([70, 0, 72, 143], i => { cls[i] = WATER; });
for (const x of [69, 73]) fill([x, 20, x, 123], i => { cls[i] = VOID; tow[i] = 1; });

// quarters' ground
open([20, 20, 68, 69], M.cobble, Q.old, false);
open([74, 20, 123, 69], M.paving, Q.glass);
open([20, 74, 68, 123], M.concrete, Q.docks);
open([74, 74, 123, 123], M.grass, Q.board);
open([74, 87, 80, 123], M.sand, Q.board);
open([113, 87, 123, 123], M.planks, Q.board, false);

// the ring (an avenue, five wide) with a pavement each side, and its two bridges over the Cut
const RING: R[] = [[14, 14, 129, 18], [14, 125, 129, 129], [14, 14, 18, 129], [125, 14, 129, 129]];
for (const r of RING) road(r, 'avenue');
for (const r of [[13, 13, 130, 13], [13, 130, 130, 130], [13, 13, 13, 130], [130, 13, 130, 130], [19, 19, 124, 19], [19, 124, 124, 124], [19, 19, 19, 124], [124, 19, 124, 124]] as R[]) pave(r);

// the square: a roundabout whose island is the market, cut in two by the Cut
road([58, 58, 85, 59], 'ring', 3); road([58, 58, 59, 85], 'ring', 2); road([58, 84, 85, 85], 'ring', 1); road([84, 58, 85, 85], 'ring', 0); // round the island one way, as a roundabout runs
for (const r of [[57, 57, 86, 57], [57, 86, 86, 86], [57, 57, 57, 86], [86, 57, 86, 86], [60, 60, 83, 60], [60, 83, 83, 83], [60, 60, 60, 83], [83, 60, 83, 83]] as R[]) pave(r);
fill([60, 60, 83, 83], i => { if (cls[i] === PAVE || cls[i] === FOOTBRIDGE) noCar[i] = 1; });
open([61, 61, 68, 82], M.market, Q.heart, false);
open([74, 61, 82, 82], M.market, Q.heart, false);
fill([69, 67, 73, 68], i => { cls[i] = FOOTBRIDGE; noCar[i] = 1; quarter[i] = Q.heart; }); // the bridge with the prize on it
// the four arms, set off from each other like a pinwheel (so nothing drives straight through the square)
road([76, 14, 77, 59]); pave([75, 20, 75, 56]); pave([78, 20, 78, 56]);     // north arm: Canal Street, on the east bank
road([65, 84, 66, 129]); pave([64, 87, 64, 123]); pave([67, 87, 67, 123]);   // south arm: Wharf Street, on the west bank
road([14, 71, 59, 72]); pave([20, 70, 56, 70]); pave([20, 73, 56, 73]);      // west arm: Market Street West
road([84, 71, 129, 72]); pave([87, 70, 123, 70]); pave([87, 73, 123, 73]);   // east arm: Market Street East
// quarter streets: one loop each in Glass Row and Docklands, a link in Boardwalk, a spur with a jump in Old Town
open([20, 38, 68, 39], M.cobble, Q.old, true);                                // Clock Street: cobbles a car may use, but no lane (a road that ends at a jump would be a dead end to traffic)
road([76, 38, 111, 39]); road([110, 38, 111, 72]); pave([79, 37, 109, 37]); pave([79, 40, 109, 40]); pave([109, 41, 109, 69]); pave([112, 37, 112, 69]); // Exchange Street
road([36, 71, 37, 107]); road([36, 106, 66, 107]); pave([35, 74, 35, 108]); pave([38, 74, 38, 105]); pave([39, 105, 63, 105]); pave([36, 108, 63, 108]); // Dock Road
road([110, 71, 111, 129]); pave([109, 74, 109, 123]); pave([112, 74, 112, 123]); // Bowl Drive
// footbridges over the Cut, north and south reach (each a hump: a flight up at either bank, so that the towpath runs on beneath)
for (const r of [[69, 44, 73, 45], [69, 100, 73, 101]] as R[]) fill(r, i => { cls[i] = FOOTBRIDGE; noCar[i] = 1; });
// quays
// (quays are open ground: a car may run along one, and nothing fences them off from the street)
open([67, 20, 68, 56], M.quay, Q.old); open([74, 20, 74, 56], M.quay, Q.glass); open([68, 87, 68, 123], M.quay, Q.docks);

// --- Old Town: alleys one and two wide, courts, two storeys, no cars but Clock Street
const O = Q.old;
build('North Row west', [20, 20, 29, 26], 2, O, { roofRun: true }); build('North Row west', [25, 27, 29, 31], 2, O, { roofRun: true }); build('North Row', [32, 20, 51, 31], 2, O, { roofRun: true }); build('North Row east', [54, 20, 61, 31], 2, O, { roofRun: true }); build('Quay House', [64, 20, 66, 31], 2, O, { roofRun: true });
open([40, 24, 43, 27], M.cobble, O, false); open([41, 28, 42, 31], M.cobble, O, false); // North Court and its passage
build('Hill Row', [20, 33, 29, 37], 2, O); build('Hill Row', [20, 40, 29, 44], 2, O); build('Gate House', [32, 33, 35, 37], 2, O); build('Gate House', [32, 40, 35, 44], 2, O);
open([36, 33, 51, 44], M.cobble, O, true); build('Clock Tower', [42, 37, 45, 40], 7, O, { note: 'landmark' });
build('Mercer Row', [54, 33, 61, 37], 2, O, { roofRun: true }); build('Mercer Row', [54, 40, 61, 44], 2, O, { roofRun: true }); build('Lock House', [64, 33, 66, 37], 2, O); build('Lock House', [64, 40, 66, 44], 2, O);
build('West Row', [20, 46, 29, 56], 2, O);
build("Cooper's Block", [32, 46, 51, 56], 2, O); open([40, 49, 45, 52], M.cobble, O, false); open([42, 46, 43, 48], M.cobble, O, false); open([42, 53, 43, 56], M.cobble, O, false);
build('Lane End Row', [54, 46, 61, 56], 2, O, { roofRun: true }); build('Sluice House', [64, 46, 66, 56], 2, O);
build('Tannery', [25, 59, 35, 69], 2, O); build('Tannery', [20, 59, 24, 63], 2, O); build('Guild Hall', [38, 59, 51, 69], 3, O); build('Toll House', [54, 59, 56, 69], 1, O);

// --- Glass Row: open plazas, tall glass at the edges, the Stack (a car park with a deck on top)
const Gq = Q.glass;
build('Glass Block', [80, 21, 91, 35], 4, Gq);
buildings.push({ name: 'The Stack', r: MR([95, 21, 108, 35]), h: 1, q: Gq, note: 'car park: cars below, an open deck on top reached by a ramp and two stairs' }); open([95, 21, 108, 35], M.concrete, Gq); fill([95, 21, 108, 35], i => { roof[i] = 2; roofed[i] = 1; });
build('Police Station', [113, 21, 123, 31], 2, Gq); build('East Tower', [113, 36, 123, 47], 6, Gq); build('Customs House', [113, 50, 123, 56], 3, Gq);
build('The Needle', [99, 44, 104, 49], 9, Gq, { note: 'landmark' });
for (const r of [[83, 45, 85, 45], [83, 52, 85, 52], [90, 43, 92, 43], [94, 54, 96, 54], [106, 52, 108, 52], [88, 48, 88, 50], [96, 46, 96, 48]] as R[]) cover(r, 'planter'); // planters
build('Exchange Arcade', [87, 59, 98, 69], 3, Gq); build('Exchange Arcade', [103, 59, 108, 69], 3, Gq); build('Quay Offices', [113, 59, 123, 63], 3, Gq); build('Quay Offices', [113, 64, 118, 69], 3, Gq);

// --- Docklands: car-wide lanes, the Shed to drive through, container stacks to run along
const D = Q.docks;
build('Dockside Body Shop', [20, 75, 33, 84], 1, D, { note: 'drive-through repair' }); build('Bonded Store', [40, 75, 50, 84], 2, D); build('Rope Store', [53, 75, 56, 84], 2, D);
build('Crane', [22, 90, 23, 91], 6, D, { note: 'landmark' }); build('Crane', [22, 99, 23, 100], 6, D, { note: 'landmark' });
for (const r of [[27, 93, 32, 94], [27, 99, 32, 100]] as R[]) cover(r, 'trailer'); // trailers
build('The Shed', [40, 88, 61, 103], 3, D, { note: 'interior, driven through east to west' }); open([41, 89, 60, 102], M.concrete, D); fill([41, 89, 60, 102], i => { roofed[i] = 1; });
open([40, 94, 40, 97], M.concrete, D); open([61, 94, 61, 97], M.concrete, D); open([50, 88, 50, 88], M.concrete, D, false); open([50, 103, 50, 103], M.concrete, D, false); // two doors a lorry fits, two a person does
for (const r of [[45, 91, 46, 92], [54, 99, 55, 100], [47, 100, 48, 100]] as R[]) cover(r, 'crate');
for (const y of [110, 115, 120]) for (const x of [24, 32, 40, 48, 56]) { const run = y === 115; build('Containers', [x, y, x + 5, y + 1], x === 40 && y !== 115 ? 2 : 1, D, { roofRun: run }); }

// --- Boardwalk: open ground, the Bowl, the funfair, the beach
const B = Q.board;
build('Boardwalk Gas kiosk', [88, 75, 91, 78], 1, B); build('Diner', [101, 75, 108, 84], 1, B); build('Motel', [113, 75, 123, 84], 2, B);
open([92, 75, 99, 84], M.concrete, B); open([88, 79, 91, 84], M.concrete, B);
// the Bowl: stands two thick round a pitch, a gate in the middle of each side
for (let y = 91; y <= 110; y++) for (let x = 82; x <= 101; x++) {
  const ring = Math.min(x - 82, 101 - x, y - 91, 110 - y), gate = x === 91 || x === 92 || y === 100 || y === 101;
  if (ring > 1 || gate) continue;
  fill([x, y, x, y], i => { cls[i] = BUILD; hgt[i] = ring === 0 ? 2 : 1; quarter[i] = B; if (ring === 1) roof[i] = 3; });
}
buildings.push({ name: 'The Bowl', r: MR([82, 91, 101, 110]), h: 2, q: B, note: 'stands round a pitch; four gates a car fits through' });
for (const [x, y] of [[114, 89], [119, 93], [115, 98], [120, 102], [114, 106], [118, 110]]) cover([x, y, x + 1, y + 1], 'kiosk'); // funfair kiosks
build('The Wheel', [121, 113, 121, 121], 7, B, { note: 'landmark' });
// the pier
open([94, 131, 97, 141], M.planks, B);

// stalls on the market island (low cover that breaks), and one across each end of Market Street's line
for (const r of [[62, 63, 63, 64], [66, 65, 67, 65], [62, 74, 63, 75], [65, 77, 66, 78], [66, 62, 67, 62], [62, 80, 63, 80], [79, 62, 80, 63], [75, 65, 76, 65], [80, 74, 81, 75], [76, 77, 77, 78], [75, 81, 76, 81], [79, 80, 80, 80], [61, 71, 61, 72], [82, 71, 82, 72]] as R[]) cover(r);

// links between levels: [x, y] at street level to the towpath or a roof beside it. kind: 's' stair, 'l' ladder, 'r' car ramp
interface Link { x: number; y: number; tx: number; ty: number; to: 'tow' | 'roof'; kind: 's' | 'l' | 'r' }
const links: Link[] = [];
for (const y of [22, 34, 50, 56, 63, 78, 87, 104, 118]) { if (cls[I(FX(68), FY(y))] !== BUILD) links.push({ x: 68, y, tx: 69, ty: y, to: 'tow', kind: 's' }); links.push({ x: 74, y, tx: 73, ty: y, to: 'tow', kind: 's' }); }
const up = (x: number, y: number, tx: number, ty: number, kind: 's' | 'l' | 'r' = 'l') => links.push({ x, y, tx, ty, to: 'roof', kind });
up(30, 26, 29, 26); up(53, 35, 54, 35, 's'); up(62, 50, 61, 50); up(57, 57, 57, 56, 's'); up(63, 22, 64, 22); // Old Town roofline
up(23, 117, 24, 116); up(62, 117, 61, 116); up(45, 117, 45, 116, 's');                                          // the Stacks
up(94, 35, 95, 35, 's'); up(109, 21, 108, 21, 's'); up(109, 28, 108, 28, 'r');                                  // the Stack's deck
up(84, 96, 83, 96, 's'); up(99, 96, 100, 96, 's'); up(84, 105, 83, 105, 's'); up(99, 105, 100, 105, 's');         // the Bowl's stands
// planks from roof to roof (cells at roof level over an alley or a street)
const planks: R[] = [[30, 25, 31, 25], [52, 25, 53, 25], [62, 25, 63, 25], [57, 32, 57, 32], [57, 38, 57, 39], [57, 45, 57, 45], [30, 115, 31, 115], [38, 115, 39, 115], [46, 115, 47, 115], [54, 115, 55, 115]];
for (const r of planks) fill(r, i => { roof[i] = 1; });
// kickers: car jumps over the Cut
const kickers = [{ x: 67, y: 38, dir: 'east', note: 'Clock Street jump: lands on Canal Street and runs on into Exchange Street' }, { x: 75, y: 113, dir: 'west', note: 'beach jump: lands in the lane between the container rows' }];
open([75, 113, 108, 114], M.sand, B); fill([75, 113, 80, 114], i => { noCar[i] = 0; });

// ---------------------------------------------------------------- sockets
interface Pocket { id: string; name: string; x: number; y: number; face: string; team: 'A' | 'B' | '-'; q: string; why: string }
const pockets: Pocket[] = [
  { id: 'O1', name: 'North Court', x: 41.5, y: 25.5, face: 'S', team: '-', q: 'Old Town', why: 'a court inside North Row; one passage out, on to the alley that leads to Clockgate' },
  { id: 'O2', name: 'Hill Yard', x: 22, y: 29.5, face: 'E', team: '-', q: 'Old Town', why: 'a yard cut from the corner of North Row, open to the ring pavement and to the alley above Clock Street' },
  { id: 'O3', name: "Cooper's Court", x: 42.5, y: 50.5, face: 'S', team: '-', q: 'Old Town', why: 'a court with a passage north to Clockgate and south to Lane End' },
  { id: 'G1', name: 'Station Yard', x: 118, y: 33.5, face: 'W', team: 'A', q: 'Glass Row', why: 'the yard behind the police station, open to Exchange Street and the ring' },
  { id: 'G2', name: 'Stack Passage', x: 93.5, y: 25, face: 'S', team: 'A', q: 'Glass Row', why: 'the passage between the Glass Block and the Stack, the plaza ahead and the ring behind' },
  { id: 'G3', name: 'Exchange Mews', x: 100.5, y: 64, face: 'N', team: 'A', q: 'Glass Row', why: 'a passage between the arcade blocks, plaza one end and Market Street the other' },
  { id: 'D1', name: 'Crane Yard', x: 21.5, y: 103.5, face: 'NE', team: 'B', q: 'Docklands', why: 'the far corner of the yard, the crane behind and the ring pavement beside' },
  { id: 'D2', name: 'Far Stacks', x: 30.5, y: 122.5, face: 'E', team: 'B', q: 'Docklands', why: 'behind the last container row, by the ring' },
  { id: 'D3', name: 'Bonded Yard', x: 41, y: 86, face: 'E', team: 'B', q: 'Docklands', why: 'Shed Lane under the back wall of the Bonded Store, Dock Road two steps west' },
  { id: 'B1', name: 'Low Beach', x: 77, y: 121, face: 'N', team: '-', q: 'Boardwalk', why: 'the foot of the beach under the ring bridge' },
  { id: 'B2', name: 'Under the Wheel', x: 118.5, y: 117.5, face: 'NW', team: '-', q: 'Boardwalk', why: 'the back of the funfair, the Wheel behind' },
  { id: 'B3', name: 'Diner Yard', x: 104.5, y: 87.5, face: 'SW', team: '-', q: 'Boardwalk', why: 'behind the diner, facing the Bowl' },
  { id: 'N', name: 'North Steps', x: 62.5, y: 21.5, face: 'S', team: '-', q: 'gate', why: 'the head of the alley beside Quay House, the ring behind and the towpath steps beside' },
  { id: 'E', name: 'East Quay', x: 121, y: 66.5, face: 'W', team: 'A', q: 'gate', why: 'a recess in the Quay Offices at the end of Market Street East' },
  { id: 'S', name: 'South Stacks', x: 52.5, y: 123, face: 'N', team: '-', q: 'gate', why: 'the lane behind the last container row, the ring behind' },
  { id: 'W', name: 'West Gate', x: 22, y: 66.5, face: 'E', team: 'B', q: 'gate', why: 'a recess in the Tannery at the end of Market Street West' },
];
open([119, 64, 123, 69], M.paving, Q.glass, false); // East Quay recess (West Gate's is cut from the Tannery above)
open([20, 27, 24, 31], M.cobble, O, false);          // Hill Yard


interface Pick { kind: string; tier: 'basic' | 'strong' | 'power' | 'car'; x: number; y: number; level?: 'roof' | 'tow'; secs: number; where: string; why: string }
const P = (kind: string, tier: Pick['tier'], x: number, y: number, secs: number, where: string, why = '', level?: Pick['level']): Pick => ({ kind, tier, x, y, secs, where, why, level });
const picks: Pick[] = [
  P('Power', 'power', 71, 67.5, 110, 'the bridge over the Cut in Market Square', 'the best thing on the map in its most exposed place: seen from both halves of the island, the towpaths and the lanes'),
  // basic: one by each pocket, on the way the pocket faces
  P('Shotgun', 'basic', 41.5, 32.5, 20, 'the alley below North Court', 'O1'), P('SMG', 'basic', 27.5, 32.5, 20, 'the alley below Hill Yard', 'O2'), P('Shotgun', 'basic', 42.5, 57, 20, 'Lane End, below Cooper’s Court', 'O3'),
  P('SMG', 'basic', 112.5, 34, 20, 'the corner of Exchange Street', 'G1'), P('SMG', 'basic', 93.5, 36.5, 20, 'the mouth of Stack Passage', 'G2'), P('Shotgun', 'basic', 100.5, 58, 20, 'Exchange Walk, at the mews', 'G3'),
  P('SMG', 'basic', 26, 97, 20, 'Crane Yard, towards the trailers', 'D1'), P('Shotgun', 'basic', 34.5, 118, 20, 'the first lane of the Stacks', 'D2'), P('Shotgun', 'basic', 47, 86.5, 20, 'Shed Lane, towards the Shed door', 'D3'),
  P('SMG', 'basic', 77, 116, 20, 'the beach', 'B1'), P('Shotgun', 'basic', 116.5, 112.5, 20, 'the funfair boards', 'B2'), P('SMG', 'basic', 102, 89, 20, 'the grass north of the Bowl', 'B3'),
  P('SMG', 'basic', 62.5, 28, 20, 'the alley beside Quay House', 'N'), P('SMG', 'basic', 116, 70, 20, 'the pavement of Market Street East', 'E'), P('SMG', 'basic', 58, 118, 20, 'the lane between the container rows', 'S'), P('Shotgun', 'basic', 27, 70, 20, 'the pavement of Market Street West', 'W'),
  // health on the ways on foot, so that the wounded take them
  P('Health', 'basic', 69, 33, 25, 'the west towpath, north reach', '', 'tow'), P('Health', 'basic', 73, 110, 25, 'the east towpath, south reach', '', 'tow'), P('Health', 'basic', 46, 57.5, 25, 'Lane End'), P('Health', 'basic', 56, 86.5, 25, 'Shed Lane'),
  P('Health', 'basic', 94, 57.5, 25, 'Exchange Walk'), P('Health', 'basic', 95, 87, 25, 'Bowl Walk'), P('Health', 'basic', 95, 118, 25, 'the middle of the green'),
  // strong: two or three a quarter, in view, each awkward to take
  P('Armor', 'strong', 40.5, 38.5, 35, 'under the clock in Clockgate', 'on the one street in Old Town a car can use'), P('Flamer', 'strong', 52.5, 45, 35, 'the crossing of the alleys south-east of Clockgate', 'a close-range weapon in the closest quarter, on the way to the square'), P('Molotov', 'strong', 46, 22, 35, 'the roof of North Row', 'thrown down from the roofline', 'roof'),
  P('Rocket', 'strong', 101.5, 28, 40, 'the top deck of the Stack', 'the answer to a car, up a ramp, with nothing to hide behind', 'roof'), P('Electro', 'strong', 93, 49, 35, 'the middle of Exchange Plaza', 'open paving on every side'), P('Grenade', 'strong', 118, 48.5, 35, 'the passage beside the East Tower'),
  P('Rocket', 'strong', 29.5, 96.5, 40, 'between the trailers in Crane Yard', 'the answer to a car, in a yard cars cross'), P('Grenade', 'strong', 42.5, 115.5, 35, 'on the middle container row', 'the prize of the Stacks run', 'roof'), P('Shotgun', 'strong', 50.5, 95.5, 20, 'inside the Shed', 'on the line cars drive'),
  P('Rocket', 'strong', 95.5, 140, 60, 'the end of the pier', 'three seconds out and three back with one way off; the open quarter is where cars hunt, so its answer is here, on a slower clock'), P('Armor', 'strong', 91.5, 100.5, 35, 'the centre of the Bowl’s pitch', 'the dare: four gates a car fits through, and stands to shoot down from'), P('Flamer', 'strong', 117, 100, 35, 'among the funfair kiosks'), P('Molotov', 'strong', 88, 92.5, 35, 'the Bowl’s north stand', 'thrown down on to the pitch', 'roof'),
  // car: on the driving line
  P('Car guns', 'car', 16.5, 16.5, 30, 'the north-west corner of the ring'), P('Oil', 'car', 127.5, 16.5, 30, 'the north-east corner'), P('Car guns', 'car', 127.5, 127.5, 30, 'the south-east corner'), P('Mines', 'car', 16.5, 127.5, 30, 'the south-west corner'),
  P('Mines', 'car', 96, 80.5, 30, 'the forecourt of Boardwalk Gas', 'beside pumps that burn'), P('Car guns', 'car', 50.5, 99, 30, 'inside the Shed, off the centre line'),
];
// parked cars: by every pocket, and where a quarter wants them
const parked: [number, number, string][] = [[38, 35, 'Clockgate (for O1 and O3: Old Town has one street)'], [47, 42, 'Clockgate'], [17.5, 30, 'the ring, by Hill Yard (O2)'], [116, 34.5, 'Station Yard (G1)'], [93.5, 40.5, 'Exchange Street, by Stack Passage (G2)'], [104, 70, 'Market Street East, by the mews (G3)'], [29, 88.5, 'Crane Yard (D1)'], [30, 124, 'the ring, by Far Stacks (D2)'], [38.5, 82, 'Dock Road, by Bonded Yard (D3)'], [80, 124, 'the ring, by Low Beach (B1)'], [112, 116, 'Bowl Drive, by the Wheel (B2)'], [108, 88, 'Bowl Drive, by Diner Yard (B3)'], [62, 19, 'the ring, by North Steps (N)'], [124, 64, 'the ring, by East Quay (E)'], [54, 124, 'the ring, by South Stacks (S)'], [19, 64, 'the ring, by West Gate (W)'],
  [99, 23, 'the Stack, lower floor'], [103, 23, 'the Stack, lower floor'], [99, 33, 'the Stack, lower floor'], [26, 102, 'Crane Yard'], [93, 81, 'Boardwalk Gas'], [86, 62, 'the square, north-east'], [57, 81, 'the square, south-west'], [44, 96, 'inside the Shed']];
// named places (the words on the map and in the calls)
const places: [string, number, number, number][] = [['OLD TOWN', 40, 16, 0], ['GLASS ROW', 100, 16, 0], ['DOCKLANDS', 40, 136, 0], ['BOARDWALK', 108, 136, 0],
  ['Clockgate', 44, 43.2, 1], ['North Court', 41.5, 23.4, 2], ["Cooper's Court", 43, 51, 2], ['Lane End', 30, 58, 2], ['Exchange Plaza', 90, 53, 1], ['The Stack', 101.5, 31, 1], ['The Needle', 101.5, 47, 2], ['Exchange Walk', 96, 58, 2],
  ['Crane Yard', 28, 103.5, 1], ['The Shed', 50.5, 92, 1], ['The Stacks', 43, 113.6, 1], ['Shed Lane', 28, 86, 2], ['The Bowl', 91.5, 97.5, 1], ['Funfair', 118, 95.6, 1], ['The Beach', 77.5, 98, 2], ['Boardwalk Gas', 95, 77, 2], ['The Pier', 101, 137, 2],
  ['MARKET SQUARE', 71.5, 55.2, 0], ['North Gate', 76.5, 11, 2], ['South Gate', 65.5, 134, 2], ['West Gate', 7, 71.5, 2], ['East Quay', 137, 71.5, 2], ['the Cut', 71.5, 30, 3]];
// the places travel times are quoted between
const nodes: [string, number, number][] = [['Market Square (the bridge)', 71, 67], ['Clockgate', 40, 42], ['Exchange Plaza', 93, 50], ['The Shed (west door)', 39, 96], ['The Bowl (north gate)', 91, 90], ['North Gate', 76, 19], ['East Quay', 124, 71], ['South Gate', 66, 124], ['West Gate', 19, 72]];
const capZones: [string, number, number][] = [['A', 52.5, 39], ['B', 71, 67.5], ['C', 80.5, 100.5]];
// every point of the plan as written, on to the widened grid (a link's far end is the cell next to its near one)
{
  const toX = (x: number, from: number) => (x < from ? FX(x + 1) - 1 : FX(x)), toY = (y: number, from: number) => (y < from ? FY(y + 1) - 1 : FY(y));
  for (const k of links) { const tx = toX(k.tx, k.x), ty = toY(k.ty, k.y); k.x = FX(k.x); k.y = FY(k.y); k.tx = tx === k.x && k.tx !== k.x ? tx : tx; k.ty = ty; }
  for (const k of links) { if (Math.abs(k.tx - k.x) > 1) k.tx = k.x + Math.sign(k.tx - k.x); if (Math.abs(k.ty - k.y) > 1) k.ty = k.y + Math.sign(k.ty - k.y); }
  for (const p of planks) { const m = MR(p); p[0] = m[0]; p[1] = m[1]; p[2] = m[2]; p[3] = m[3]; }
  for (const k of kickers) { (k as { x: number; y: number }).x = FX(k.x); (k as { x: number; y: number }).y = FY(k.y); }
  for (const k of pockets) { k.x = PX(k.x); k.y = PY(k.y); }
  for (const k of picks) { k.x = PX(k.x); k.y = PY(k.y); }
  for (const c of parked) { c[0] = PX(c[0]); c[1] = PY(c[1]); }
  for (const c of places) { c[1] = PX(c[1]); c[2] = PY(c[2]); }
  for (const c of nodes) { c[1] = PX(c[1]); c[2] = PY(c[2]); }
  for (const c of capZones) { c[1] = PX(c[1]); c[2] = PY(c[2]); }
}

// ---------------------------------------------------------------- walking the plan
// Three layers: 0 street, 1 towpath, 2 roofs. A node is layer * N * N + cell.
const L = N * N;
const walk0 = (i: number) => { const c = cls[i]; return c === ROAD || c === PAVE || c === OPEN || c === BRIDGE || c === FOOTBRIDGE; };
function times(from: [number, number, number][], car: boolean): Float32Array {
  const d = new Float32Array(3 * L).fill(1e9), q: number[] = [];
  for (const [x, y, l] of from) { const n = l * L + I(Math.floor(x), Math.floor(y)); d[n] = 0; q.push(n); }
  const ok = (n: number) => { const l = Math.floor(n / L), i = n % L; if (car) return l === 0 && walk0(i) && !noCar[i]; return l === 0 ? walk0(i) : l === 1 ? tow[i] === 1 : roof[i] > 0; };
  const lk = new Map<number, [number, number][]>();
  const add = (a: number, b: number, c: number) => { (lk.get(a) ?? lk.set(a, []).get(a)!).push([b, c]); (lk.get(b) ?? lk.set(b, []).get(b)!).push([a, c]); };
  if (!car) for (const k of links) add(I(k.x, k.y), (k.to === 'tow' ? 1 : 2) * L + I(k.tx, k.ty), k.kind === 'l' ? 2.5 : 1.2); // seconds: a ladder is slower than a stair
  // (Dijkstra with a plain array: the grid is small)
  const speed = car ? CAR : RUN, seen = new Uint8Array(3 * L);
  for (;;) {
    let bi = -1, bd = 1e9; for (let k = 0; k < q.length; k++) if (d[q[k]] < bd) { bd = d[q[k]]; bi = k; }
    if (bi < 0) break;
    const n = q[bi]; q[bi] = q[q.length - 1]; q.pop();
    if (seen[n]) continue; seen[n] = 1;
    const l = Math.floor(n / L), i = n % L, x = i % N, y = Math.floor(i / N);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const m = l * L + I(nx, ny); if (!ok(m)) continue;
      if (dx && dy && (!ok(l * L + I(nx, y)) || !ok(l * L + I(x, ny)))) continue; // no cutting a corner
      const c = bd + Math.hypot(dx, dy) / speed; if (c < d[m]) { d[m] = c; q.push(m); }
    }
    for (const [m, c] of lk.get(n) ?? []) if (bd + c < d[m]) { d[m] = bd + c; q.push(m); }
  }
  return d;
}
const layerOf = (p: { level?: string }) => p.level === 'tow' ? 1 : p.level === 'roof' ? 2 : 0;
const at = (d: Float32Array, x: number, y: number, l = 0) => d[l * L + I(Math.floor(x), Math.floor(y))];

// ---------------------------------------------------------------- the report
const out: string[] = []; const say = (s = '') => out.push(s);
{
  let land = 0, b = 0, r = 0, p = 0, o = 0, foot = 0;
  for (let i = 0; i < L; i++) { const c = cls[i]; if (c === WATER) continue; land++; if (c === BUILD || c === COVER) b++; else if (c === ROAD || c === BRIDGE) r++; else if (c === PAVE || c === FOOTBRIDGE) p++; else o++; if (walk0(i) && noCar[i]) foot++; }
  say(`grid ${N} x ${N}; land ${land} blocks: buildings and cover ${(b / land * 100).toFixed(0)}%, road ${(r / land * 100).toFixed(0)}%, pavement ${(p / land * 100).toFixed(0)}%, other open ground ${(o / land * 100).toFixed(0)}%`);
  say(`ground a person can walk that no car can reach: ${(foot / (land - b) * 100).toFixed(0)}% of the walkable ground`);
  say(`land per player at 8: ${(land / 8).toFixed(0)} blocks; nearest enemy if spread evenly: ${(0.5 * Math.sqrt(land / 8)).toFixed(0)} blocks`);
  { const ring = 2 * (FX(127) - FX(16)) + 2 * (FY(127) - FY(16)); say(`ring: ${ring} blocks round the centre line: a lap of ${(ring / 9.2).toFixed(0)} s in a saloon (9.2), ${(ring / 12.5).toFixed(0)} s in a sports car (12.5)`); }
}
const heartFoot = times([[PX(71), PY(67), 0]], false), heartCar = times(([[59, 71], [84, 71], [76, 58], [65, 85]] as [number, number][]).map(([x, y]) => [PX(x), PY(y), 0] as [number, number, number]), true);
say('\nfrom each spawn pocket (seconds; on foot at a run of 3.2, sprinting takes about 30% off the first 5 s)');
say('pocket | to the prize on foot | to the square by car (walk to the nearest car, 0.3 s to get in, drive) | nearest basic weapon | nearest parked car | nearest other pocket');
const footFrom = new Map<string, Float32Array>();
const toHeart: number[] = [], byCarAll: number[] = [];
// (a parked car stands on the pavement or the kerb: it drives off from the nearest ground a car can use)
const carAt = (d: Float32Array, x: number, y: number) => { let b = at(d, x, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) b = Math.min(b, at(d, x + dx, y + dy) + 0.2); return b; };
for (const k of pockets) {
  const d = times([[k.x, k.y, 0]], false); footFrom.set(k.id, d);
  const wpn = Math.min(...picks.filter(p => p.tier === 'basic' && p.kind !== 'Health').map(p => at(d, p.x, p.y, layerOf(p))));
  const car = Math.min(...parked.map(c => at(d, c[0], c[1])));
  const other = Math.min(...pockets.filter(o => o !== k).map(o => Math.hypot(o.x - k.x, o.y - k.y)));
  const h = at(heartFoot, k.x, k.y); toHeart.push(h);
  const byCar = Math.min(...parked.map(c => at(d, c[0], c[1]) + 0.3 + carAt(heartCar, c[0], c[1]))); byCarAll.push(byCar);
  say(`${k.id.padEnd(2)} ${k.name.padEnd(16)} | ${h.toFixed(1).padStart(5)} | ${byCar.toFixed(1).padStart(5)} | ${wpn.toFixed(1).padStart(4)} s (${(wpn * RUN).toFixed(0)} blocks) | ${car.toFixed(1).padStart(4)} s (${(car * RUN).toFixed(0)} blocks) | ${other.toFixed(0)} blocks`);
}
say(`to the square by car: fastest ${Math.min(...byCarAll).toFixed(1)} s, slowest ${Math.max(...byCarAll).toFixed(1)} s`);
say(`to the prize on foot: fastest ${Math.min(...toHeart).toFixed(1)} s, slowest ${Math.max(...toHeart).toFixed(1)} s, spread ${(Math.max(...toHeart) - Math.min(...toHeart)).toFixed(1)} s`);
say('\nbetween the named places, on foot (seconds)');
const nd = nodes.map(n => times([[n[1], n[2], 0]], false)), ndc = nodes.map(n => times([[n[1], n[2], 0]], true));
say(''.padEnd(28) + nodes.map((_, k) => String(k + 1).padStart(5)).join(''));
nodes.forEach((n, a) => say(`${a + 1} ${n[0].padEnd(26)}` + nodes.map((m, b2) => (a === b2 ? '    -' : at(nd[a], m[1], m[2]).toFixed(0).padStart(5))).join('')));
say('and by car (seconds, at an average of 8; the bridge in the square cannot be driven, so its row is to the lane beside it)');
nodes.forEach((n, a) => say(`${a + 1} ${n[0].padEnd(26)}` + nodes.map((m, b2) => { const v = a === 0 ? at(heartCar, m[1], m[2]) : b2 === 0 ? at(heartCar, n[1], n[2]) : at(ndc[a], m[1], m[2]); return a === b2 ? '    -' : v > 1e8 ? '    x' : v.toFixed(0).padStart(5); }).join('')));
// rockets: how far is the answer to a car
{
  const rk = times(picks.filter(p => p.kind === 'Rocket').map(p => [p.x, p.y, layerOf(p)] as [number, number, number]), false);
  let worst = 0, sum = 0, n = 0; for (let i = 0; i < L; i++) if (walk0(i)) { worst = Math.max(worst, rk[i]); sum += rk[i]; n++; }
  say(`\nfrom anywhere at street level to the nearest rocket: mean ${(sum / n).toFixed(0)} s, worst ${worst.toFixed(0)} s on foot`);
  const any = times(picks.filter(p => p.tier !== 'car').map(p => [p.x, p.y, layerOf(p)] as [number, number, number]), false);
  let w2 = 0; for (let i = 0; i < L; i++) if (walk0(i)) w2 = Math.max(w2, any[i]);
  const hp = times(picks.filter(p => p.kind === 'Health').map(p => [p.x, p.y, layerOf(p)] as [number, number, number]), false);
  let w3 = 0, s3 = 0; for (let i = 0; i < L; i++) if (walk0(i)) { w3 = Math.max(w3, hp[i]); s3 += hp[i]; }
  say(`to the nearest pickup of any kind: worst ${w2.toFixed(0)} s; to the nearest health: mean ${(s3 / n).toFixed(0)} s, worst ${w3.toFixed(0)} s`);
  let hw = 0, hs = 0; for (let i = 0; i < L; i++) if (walk0(i)) { hw = Math.max(hw, heartFoot[i]); hs += heartFoot[i]; }
  say(`from anywhere at street level to the prize: mean ${(hs / n).toFixed(0)} s, worst ${hw.toFixed(0)} s on foot`);
}
// capture: is each zone the same time from both sides
say('\ncapture and team sides (seconds on foot from the nearest of a side\'s pockets)');
for (const [nm, x, y] of capZones) { const tA = Math.min(...pockets.filter(p => p.team === 'A').map(p => at(footFrom.get(p.id)!, x, y))), tB = Math.min(...pockets.filter(p => p.team === 'B').map(p => at(footFrom.get(p.id)!, x, y))); say(`zone ${nm}: side A ${tA.toFixed(1)}, side B ${tB.toFixed(1)}, difference ${Math.abs(tA - tB).toFixed(1)}`); }
if (process.env.FAIR) { const A = pockets.filter(p => p.team === 'A').map(p => footFrom.get(p.id)!), Bs = pockets.filter(p => p.team === 'B').map(p => footFrom.get(p.id)!); for (let y = 20; y <= 124; y += 4) { let line = String(y).padStart(4) + ' '; for (let x = 20; x <= 124; x += 4) { if (!walk0(I(x, y))) { line += '   .'; continue; } const ta = Math.min(...A.map(d => d[I(x, y)])), tb = Math.min(...Bs.map(d => d[I(x, y)])); line += String(Math.round(ta - tb)).padStart(4); } say(line); } }
// checks
say('\nchecks');
{
  const bad: string[] = [];
  for (const k of pockets) { if (!walk0(I(Math.floor(k.x), Math.floor(k.y)))) bad.push(`pocket ${k.id} is not on open ground`); }
  for (const p of picks) { const l = layerOf(p), i = I(Math.floor(p.x), Math.floor(p.y)); if (l === 0 ? !walk0(i) : l === 1 ? !tow[i] : !roof[i]) bad.push(`pickup ${p.kind} at ${p.x},${p.y} is not on its level`); if (at(heartFoot, p.x, p.y, l) > 1e8) bad.push(`pickup ${p.kind} at ${p.x},${p.y} cannot be reached`); }
  for (const c of parked) if (!walk0(I(Math.floor(c[0]), Math.floor(c[1]))) || carAt(heartCar, c[0], c[1]) > 1e8) bad.push(`parked car at ${c[0]},${c[1]} (${c[2]}) is not on ground a car can leave`);
  let unreach = 0; for (let i = 0; i < L; i++) if (walk0(i) && heartFoot[i] > 1e8) unreach++;
  if (unreach) bad.push(`${unreach} street cells cannot be reached on foot`);
  let ru = 0; for (let i = 0; i < L; i++) if (roof[i] && heartFoot[2 * L + i] > 1e8) ru++;
  if (ru) bad.push(`${ru} roof cells in play cannot be reached`);
  for (let a = 0; a < pockets.length; a++) for (let b2 = a + 1; b2 < pockets.length; b2++) if (Math.hypot(pockets[a].x - pockets[b2].x, pockets[a].y - pockets[b2].y) < 19) bad.push(`pockets ${pockets[a].id} and ${pockets[b2].id} are within 19 blocks (one screen)`);
  say(bad.length ? bad.map(s => '  FAULT: ' + s).join('\n') : '  none found');
}
{ let n2 = 0; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = I(x, y); if (!walk0(i) || !noCar[i] || cls[i] === FOOTBRIDGE || quarter[i] === Q.heart) continue; if ([I(x + 1, y), I(x - 1, y), I(x, y + 1), I(x, y - 1)].some(j => walk0(j) && !noCar[j])) n2++; } say(`cells where ground for people only meets ground a car can use (each needs posts, a step or a rail): ${n2}`); }
say(`\ncounts: pockets ${pockets.length}, pickups ${picks.length} (${['basic', 'strong', 'power', 'car'].map(t => `${t} ${picks.filter(p => p.tier === t).length}`).join(', ')}), parked cars ${parked.length}, buildings ${buildings.length}, ways up or down ${links.length}`);
console.log(out.join('\n'));

// ---------------------------------------------------------------- drawing
const S = 6, PAD = 40; // pixels a block
const W = N * S + PAD * 2;
const px = (v: number) => (PAD + v * S).toFixed(1);
const MATC = ['#e3dccb', '#d9c0a0', '#dfe4e8', '#cdc7ba', '#bfdaa6', '#ecdcab', '#d2ae78', '#f1e2a8', '#d8d2c2'];
const QTINT = ['#9b958a', '#a5744f', '#7f9bb0', '#7d7a70', '#6f9a5e', '#b3912c'];
function cellColour(i: number): string {
  switch (cls[i]) {
    case WATER: return '#a9cfe0'; case ROAD: case BRIDGE: return '#62625f'; case PAVE: return '#bdb9af'; case FOOTBRIDGE: return '#c9a56f';
    case VOID: return '#8d897c'; case COVER: return '#6b5a45'; case OPEN: return MATC[mat[i]];
    default: { const t = QTINT[quarter[i]]; return hgt[i] >= 6 ? shade(t, -0.35) : hgt[i] >= 3 ? shade(t, -0.15) : hgt[i] === 1 ? shade(t, 0.25) : t; }
  }
}
function shade(hex: string, f: number): string { const n = parseInt(hex.slice(1), 16); const ch = (s: number) => { const v = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); }; return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join(''); }
function raster(colour: (i: number) => string, x0 = 0, y0 = 0, x1 = N - 1, y1 = N - 1): string {
  let s = '';
  for (let y = y0; y <= y1; y++) { let x = x0; while (x <= x1) { const c = colour(I(x, y)); let e = x; while (e + 1 <= x1 && colour(I(e + 1, y)) === c) e++; s += `<rect x="${px(x)}" y="${px(y)}" width="${((e - x + 1) * S + 0.4).toFixed(1)}" height="${(S + 0.4).toFixed(1)}" fill="${c}"/>`; x = e + 1; } }
  return s;
}
const text = (x: number, y: number, t: string, o: { size?: number; bold?: boolean; fill?: string; anchor?: string; halo?: boolean } = {}) => `<text x="${px(x)}" y="${px(y)}" font-size="${o.size ?? 11}" ${o.bold ? 'font-weight="bold" ' : ''}fill="${o.fill ?? '#1c1c1c'}" text-anchor="${o.anchor ?? 'middle'}"${o.halo === false ? '' : ' paint-order="stroke" stroke="#ffffff" stroke-width="2.6" stroke-opacity="0.75"'}>${t.replace(/&/g, '&amp;')}</text>`;
const head = (title: string, sub: string, h: number, w = W) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Helvetica, Arial, sans-serif"><rect width="${w}" height="${h}" fill="#f7f5ef"/><text x="${PAD}" y="18" font-size="16" font-weight="bold" fill="#1c1c1c">${title}</text><text x="${PAD}" y="33" font-size="11.5" fill="#444">${sub}</text>`;
function ticks(): string { let s = ''; for (let v = 0; v <= N; v += 12) { s += `<text x="${px(v)}" y="${PAD - 3}" font-size="8" fill="#777" text-anchor="middle">${v}</text><text x="${PAD - 4}" y="${(PAD + v * S + 3).toFixed(1)}" font-size="8" fill="#777" text-anchor="end">${v}</text>`; s += `<path d="M${px(v)} ${PAD} v${N * S} M${PAD} ${px(v)} h${N * S}" stroke="#000" stroke-opacity="0.07" fill="none"/>`; } return s; }
const TIERC: Record<string, string> = { basic: '#2f7fd0', strong: '#c0392b', power: '#d9a400', car: '#1c4f86' };
function pickMark(p: Pick, r = 1): string {
  const x = +px(p.x), y = +px(p.y), c = TIERC[p.tier];
  if (p.tier === 'power') return `<circle cx="${x}" cy="${y}" r="${7 * r}" fill="${c}" stroke="#5a4500" stroke-width="2"/><path d="M${x - 3} ${y} h6 M${x} ${y - 3} v6" stroke="#5a4500" stroke-width="1.6"/>`;
  if (p.tier === 'car') return `<rect x="${x - 4 * r}" y="${y - 4 * r}" width="${8 * r}" height="${8 * r}" fill="${c}" stroke="#fff" stroke-width="1.2"/>`;
  if (p.kind === 'Health') return `<circle cx="${x}" cy="${y}" r="${4 * r}" fill="#fff" stroke="#c0392b" stroke-width="1.2"/><path d="M${x - 2.4 * r} ${y} h${4.8 * r} M${x} ${y - 2.4 * r} v${4.8 * r}" stroke="#c0392b" stroke-width="1.5"/>`;
  if (p.tier === 'strong') return `<path d="M${x} ${y - 5.5 * r} l${5 * r} ${9 * r} h${-10 * r}z" fill="${c}" stroke="#fff" stroke-width="1.1"/>`;
  return `<path d="M${x} ${y - 4.5 * r} l${4.5 * r} ${4.5 * r} l${-4.5 * r} ${4.5 * r} l${-4.5 * r} ${-4.5 * r}z" fill="${c}" stroke="#fff" stroke-width="1.1"/>`;
}
const FACE: Record<string, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], NE: [0.7, -0.7], NW: [-0.7, -0.7], SE: [0.7, 0.7], SW: [-0.7, 0.7] };
function pocketMark(k: Pocket, label = true): string { const x = +px(k.x), y = +px(k.y), f = FACE[k.face]; return `<path d="M${x} ${y} l${f[0] * 13} ${f[1] * 13}" stroke="#145a2a" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="6.2" fill="#2e9a4b" stroke="#fff" stroke-width="1.5"/>` + (label ? `<text x="${x}" y="${y + 2.8}" font-size="6.6" font-weight="bold" fill="#fff" text-anchor="middle">${k.id}</text>` : ''); }
function levelMarks(): string {
  let s = '';
  for (const r of planks) s += `<rect x="${px(r[0])}" y="${px(r[1])}" width="${(r[2] - r[0] + 1) * S}" height="${(r[3] - r[1] + 1) * S}" fill="#7a3fb0"/>`;
  for (const k of links) { const x = +px(k.x + 0.5), y = +px(k.y + 0.5); s += k.kind === 'l' ? `<rect x="${x - 2.6}" y="${y - 2.6}" width="5.2" height="5.2" fill="#7a3fb0" stroke="#fff" stroke-width="0.8"/>` : k.kind === 'r' ? `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#333" stroke="#fff" stroke-width="0.8"/>` : `<path d="M${x - 3} ${y + 2.6} h6 l-3 -5.6z" fill="${k.to === 'tow' ? '#3d6f8a' : '#7a3fb0'}" stroke="#fff" stroke-width="0.8"/>`; }
  for (const k of kickers) { const x = +px(k.x + 0.5), y = +px(k.y + 1); s += `<path d="M${x - 5} ${y - 6} h10 v12 h-10z" fill="#e67e22" stroke="#fff"/><path d="M${x} ${y} l${k.dir === 'east' ? 46 : -46} 0" stroke="#e67e22" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arr)"/>`; }
  return s;
}
function roofOutline(): string { let s = ''; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (roofed[I(x, y)] && (x + y) % 2 === 0) s += `<rect x="${px(x + 0.3)}" y="${px(y + 0.3)}" width="${0.4 * S}" height="${0.4 * S}" fill="#000" fill-opacity="0.22"/>`; for (const b of buildings) if (b.roofRun) s += `<rect x="${px(b.r[0])}" y="${px(b.r[1])}" width="${(b.r[2] - b.r[0] + 1) * S}" height="${(b.r[3] - b.r[1] + 1) * S}" fill="#7a3fb0" fill-opacity="0.22" stroke="#7a3fb0" stroke-width="1.6"/>`; return s; }
const DEFS = `<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#e67e22"/></marker><marker id="arb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#222"/></marker></defs>`;
function legend(x: number, y: number, rows: [string, string][], cols = 3, cw = 250): string {
  let s = `<g transform="translate(${x} ${y})" font-size="10.5" fill="#222">`;
  rows.forEach(([mark, label], k) => { const cx = (k % cols) * cw, cy = Math.floor(k / cols) * 17; s += `<g transform="translate(${cx} ${cy})">${mark}<text x="20" y="4">${label}</text></g>`; });
  return s + '</g>';
}
const sw = (c: string) => `<rect x="0" y="-6" width="13" height="11" fill="${c}" stroke="#888" stroke-width="0.5"/>`;
mkdirSync('docs/level', { recursive: true });

// 1. the plan
{
  const H = W + 330;
  let s = head('New Saltmarsh: the plan', `160 x 160 blocks (the plan widened: every street inside the ring two lanes each way, pavements two wide); grid lines every 12. Drawn by tools/levelplan.ts from the plan data; every figure in docs/level/SALTMARSH.md is walked on this plan.`, H) + DEFS;
  s += raster(cellColour) + ticks() + roofOutline() + levelMarks();
  for (const c of parked) s += `<rect x="${(+px(c[0]) - 4).toFixed(1)}" y="${(+px(c[1]) - 2.4).toFixed(1)}" width="8" height="4.8" rx="1.3" fill="#f4f1e8" stroke="#333" stroke-width="0.9"/>`;
  for (const p of picks) s += pickMark(p);
  for (const k of pockets) s += pocketMark(k);
  for (const [nm, x, y, lv] of places) s += text(x, y, nm, { size: lv === 0 ? 13 : lv === 1 ? 10.5 : 8.8, bold: lv <= 1, fill: lv === 3 ? '#225' : '#1c1c1c' });
  s += legend(PAD, W + 16, [
    [sw('#62625f'), 'road (cars and people)'], [sw('#bdb9af'), 'pavement'], [sw('#8d897c'), 'towpath, one level down'],
    [sw(QTINT[1]), 'building (darker is taller)'], [`<rect x="0" y="-6" width="13" height="11" fill="#cdc7ba" stroke="#888" stroke-width="0.5"/><rect x="2" y="-4" width="3" height="3" fill="#000" fill-opacity="0.3"/><rect x="8" y="0" width="3" height="3" fill="#000" fill-opacity="0.3"/>`, 'ground under a roof (the Shed, the Stack)'], [sw('#6b5a45'), 'low cover: stall, planter, trailer'], [sw('#c9a56f'), 'footbridge'],
    [`<rect x="0" y="-6" width="13" height="11" fill="#7a3fb0" fill-opacity="0.22" stroke="#7a3fb0" stroke-width="1.6"/>`, 'roof in play (roof run)'], [`<rect x="0" y="-3" width="13" height="5" fill="#7a3fb0"/>`, 'plank between roofs'], [`<rect x="3" y="-4" width="6" height="6" fill="#7a3fb0" stroke="#fff"/>`, 'ladder'],
    [`<path d="M2 4 h9 l-4.5 -8z" fill="#7a3fb0" stroke="#fff"/>`, 'stair up (purple) or down to towpath (blue)'], [`<rect x="1" y="-6" width="8" height="12" fill="#e67e22" stroke="#fff"/>`, 'car jump over the Cut'], [`<rect x="1" y="-3" width="11" height="6" rx="1.5" fill="#f4f1e8" stroke="#333"/>`, 'parked car'],
    [`<circle cx="7" cy="0" r="6" fill="#2e9a4b" stroke="#fff" stroke-width="1.5"/>`, 'spawn pocket, with the way it faces'], [`<path d="M7 -5 l5 5 l-5 5 l-5 -5z" fill="#2f7fd0" stroke="#fff"/>`, 'basic weapon (SMG, shotgun)'], [`<circle cx="7" cy="0" r="4.5" fill="#fff" stroke="#c0392b"/><path d="M4.4 0 h5.2 M7 -2.6 v5.2" stroke="#c0392b" stroke-width="1.5"/>`, 'health'],
    [`<path d="M7 -6 l5.5 10 h-11z" fill="#c0392b" stroke="#fff"/>`, 'strong weapon or armour'], [`<rect x="2" y="-5" width="9" height="9" fill="#1c4f86" stroke="#fff"/>`, 'car weapon'], [`<circle cx="7" cy="0" r="6.5" fill="#d9a400" stroke="#5a4500" stroke-width="2"/>`, 'the power item, on a clock'],
  ]);
  s += `<g transform="translate(${PAD} ${W + 16 + 7 * 17 + 80})" font-size="10.5" fill="#222"><rect x="0" y="0" width="${19 * S}" height="${15.5 * S}" fill="none" stroke="#000" stroke-dasharray="5 3"/><text x="4" y="12">what a player on foot sees:</text><text x="4" y="25">about 19 x 15 blocks</text><rect x="130" y="-${(27 - 15.5) * S}" width="${33 * S}" height="${27 * S}" fill="none" stroke="#000" stroke-dasharray="5 3"/><text x="136" y="-${(27 - 15.5) * S - 12}">from a car at speed: about 33 x 27 blocks</text></g>`;
  writeFileSync('docs/level/saltmarsh-plan.svg', s + '</svg>');
}
// 2. the three layers
{
  const sc = 0.5, w3 = 3 * (N * S * sc + 30) + 50, H = N * S * sc + 120;
  let s = head('New Saltmarsh: three layers', 'Where a car can go, where only a person can go, and the roofs and towpath. A route between two places should exist on the first two.', H, w3) + DEFS;
  const panel = (k: number, title: string, col: (i: number) => string, extra = '') => `<g transform="translate(${k * (N * S * sc + 30) + 10 - PAD * sc + 20} ${62 - PAD * sc}) scale(${sc})">${raster(col)}${extra}</g><text x="${k * (N * S * sc + 30) + 30}" y="54" font-size="12.5" font-weight="bold" fill="#222">${title}</text>`;
  const base = (i: number) => cls[i] === WATER ? '#cfe3ec' : cls[i] === BUILD || cls[i] === COVER ? '#d8d5cd' : '#efede6';
  s += panel(0, 'By car', i => walk0(i) && !noCar[i] ? (cls[i] === ROAD || cls[i] === BRIDGE ? '#3b3b3b' : '#9a9a9a') : base(i));
  s += panel(1, 'On foot only (no car can follow)', i => walk0(i) && noCar[i] ? '#c0602f' : tow[i] ? '#3d6f8a' : base(i));
  s += panel(2, 'Roofs in play, and the towpath', i => roof[i] ? '#7a3fb0' : tow[i] ? '#3d6f8a' : base(i), levelMarks());
  s += legend(30, H - 34, [[sw('#3b3b3b'), 'road'], [sw('#9a9a9a'), 'open ground a car can cross'], [sw('#c0602f'), 'alleys, courts, pavements, the market island'], [sw('#3d6f8a'), 'towpath (sunk)'], [sw('#7a3fb0'), 'roof runs, the Stack’s deck, the Bowl’s stands']], 5, (w3 - 60) / 5);
  writeFileSync('docs/level/saltmarsh-layers.svg', s + '</svg>');
}
// 3. times to the prize
{
  const H = W + 70;
  const band = (t: number) => t > 1e8 ? null : ['#fff5c2', '#ffe08a', '#ffc35e', '#f79a4b', '#e36d47', '#bf4a52', '#8f3a66', '#5d2f6e'][Math.min(7, Math.floor(t / 5))];
  let s = head('New Saltmarsh: seconds on foot to the prize', 'Each band is five seconds at a run (3.2 blocks a second). Buildings are grey. The call for the power item should come about as long before it as the outer bands take.', H) + DEFS;
  s += raster(i => cls[i] === WATER ? '#cfe3ec' : tow[i] ? band(heartFoot[L + i]) ?? '#999' : walk0(i) ? band(heartFoot[i]) ?? '#ff00ff' : '#cfccc4') + ticks();
  for (const k of pockets) s += pocketMark(k) + text(k.x, k.y - 2.2, at(heartFoot, k.x, k.y).toFixed(0) + ' s', { size: 9.5, bold: true });
  s += pickMark(picks[0]);
  s += legend(PAD, W + 14, ['0-5', '5-10', '10-15', '15-20', '20-25', '25-30', '30-35', '35+'].map((t, k) => [sw(band(k * 5)!), t + ' s'] as [string, string]), 8, 105);
  writeFileSync('docs/level/saltmarsh-times.svg', s + '</svg>');
}
// 4. the heart, close up
{
  const x0 = FX(50), y0 = FY(50), x1 = FX(94) - 1, y1 = FY(94) - 1, Z = 3, w4 = (x1 - x0 + 1) * S * Z + 2 * PAD, H = w4 + 110;
  let s = head('New Saltmarsh: Market Square', 'The heart, as widened. Inner dashed box: what a player standing on the bridge sees on foot (about 19 x 15). Outer: from a car at speed (33 x 27).', H, w4) + DEFS;
  s += `<g transform="translate(${PAD - (PAD + x0 * S) * Z} ${PAD - (PAD + y0 * S) * Z}) scale(${Z})">` + raster(cellColour, x0, y0, x1, y1) + levelMarks();
  for (const c of parked) if (c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1) s += `<rect x="${(+px(c[0]) - 4).toFixed(1)}" y="${(+px(c[1]) - 2.4).toFixed(1)}" width="8" height="4.8" rx="1.3" fill="#f4f1e8" stroke="#333" stroke-width="0.6"/>`;
  for (const p of picks) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) s += pickMark(p, 0.6);
  { const p0 = picks[0]; s += `<rect x="${px(p0.x - 9.5)}" y="${px(p0.y - 7.75)}" width="${19 * S}" height="${15.5 * S}" fill="none" stroke="#000" stroke-width="0.6" stroke-dasharray="3 2"/><rect x="${px(p0.x - 16.5)}" y="${px(p0.y - 13.5)}" width="${33 * S}" height="${27 * S}" fill="none" stroke="#000" stroke-width="0.45" stroke-dasharray="1.5 2"/>`; }
  // the roundabout's direction, and the ways in
  s += `<path d="M${px(PX(59))} ${px(PY(80))} V${px(PY(59))} H${px(PX(80))}" fill="none" stroke="#fff" stroke-width="0.8" stroke-dasharray="2 2" marker-end="url(#arb)"/><path d="M${px(PX(85))} ${px(PY(64))} V${px(PY(85))} H${px(PX(64))}" fill="none" stroke="#fff" stroke-width="0.8" stroke-dasharray="2 2" marker-end="url(#arb)"/>`;
  s += '</g>';
  const lab = (x0p: number, y0p: number, t: string, tx0: number, ty0: number) => { const x = PX(x0p), y = PY(y0p), tx = PX(tx0), ty = PY(ty0); const X = PAD + (x - x0) * S * Z, Y = PAD + (y - y0) * S * Z, TX = PAD + (tx - x0) * S * Z, TY = PAD + (ty - y0) * S * Z; return `<path d="M${TX} ${TY} L${X} ${Y}" stroke="#222" stroke-width="1" marker-end="url(#arb)"/><text x="${TX}" y="${TY + (ty > y ? 12 : -4)}" font-size="11" fill="#111" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-opacity="0.85">${t}</text>`; };
  s += lab(71.5, 68, 'the power item, on the bridge', 71.5, 52.6) + lab(69.5, 63.5, 'steps down to the towpath', 55, 63.5) + lab(61.5, 72, 'a stall closes the line of Market Street', 55, 76.5) + lab(73.5, 90, 'towpath: the car-proof way in from the south', 82, 92.2)
    + lab(59, 68, 'the lane: cars go round, one way', 54, 68.6) + lab(66.5, 87, 'Wharf Street (south arm)', 60, 92.2) + lab(76.5, 56, 'Canal Street (north arm)', 88, 52.6) + lab(80.5, 74.5, 'stalls: low cover that breaks', 89, 79) + lab(86.5, 71.5, 'Market Street East', 90, 67);
  s += legend(PAD, w4 + 20, [[`<circle cx="7" cy="0" r="6.5" fill="#d9a400" stroke="#5a4500" stroke-width="2"/>`, 'the power item'], [sw('#f1e2a8'), 'market island: railed, cars only at speed'], [sw('#6b5a45'), 'stall'], [sw('#8d897c'), 'towpath (a level down)'], [sw('#c9a56f'), 'footbridge'], [`<path d="M2 4 h9 l-4.5 -8z" fill="#3d6f8a" stroke="#fff"/>`, 'steps']], 3, 250);
  writeFileSync('docs/level/saltmarsh-heart.svg', s + '</svg>');
}
// 5. modes
{
  const H = W + 70;
  let s = head('New Saltmarsh: team sides, capture zones and the timed arrivals', 'Side A starts in Glass Row, side B in Docklands. The three zones lie on the other diagonal, so each side is the same time from each.', H) + DEFS;
  s += raster(i => cls[i] === WATER ? '#cfe3ec' : cls[i] === BUILD || cls[i] === COVER ? '#c9c5bc' : cls[i] === ROAD || cls[i] === BRIDGE ? '#8a8a86' : '#eceae3') + ticks();
  { const a = MR([74, 19, 124, 70]), b = MR([19, 73, 68, 124]); s += `<rect x="${px(a[0])}" y="${px(a[1])}" width="${(a[2] - a[0] + 1) * S}" height="${(a[3] - a[1] + 1) * S}" fill="#d0453a" fill-opacity="0.16" stroke="#d0453a" stroke-width="2"/><rect x="${px(b[0])}" y="${px(b[1])}" width="${(b[2] - b[0] + 1) * S}" height="${(b[3] - b[1] + 1) * S}" fill="#2f6fd0" fill-opacity="0.16" stroke="#2f6fd0" stroke-width="2"/>`; }
  s += text(PX(100), PY(30), 'SIDE A', { size: 20, bold: true, fill: '#a52b22' }) + text(PX(42), PY(118), 'SIDE B', { size: 20, bold: true, fill: '#1f4f9c' });
  for (const [nm, x, y] of capZones) s += `<circle cx="${px(x)}" cy="${px(y)}" r="${3.5 * S}" fill="#f2c200" fill-opacity="0.55" stroke="#6b5200" stroke-width="2"/>` + text(x, y + 1.2, nm, { size: 17, bold: true });
  for (const k of pockets) { const c = k.team === 'A' ? '#d0453a' : k.team === 'B' ? '#2f6fd0' : '#8a8a86'; s += `<circle cx="${px(k.x)}" cy="${px(k.y)}" r="6" fill="${c}" stroke="#fff" stroke-width="1.5"/><text x="${px(k.x)}" y="${(+px(k.y) + 2.8).toFixed(1)}" font-size="6.6" font-weight="bold" fill="#fff" text-anchor="middle">${k.id}</text>`; }
  s += `<path d="M${px(PX(112))} ${px(PY(98))} l10 -10 l10 10 l-10 10z" fill="#3c4a1e" stroke="#fff" stroke-width="1.5" transform="translate(-10 0)"/>` + text(PX(112), PY(103.5), 'the tank arrives here at 4:00', { size: 10.5, bold: true });
  s += pickMark(picks[0]);
  s += legend(PAD, W + 14, [[`<circle cx="7" cy="0" r="6" fill="#d0453a" stroke="#fff"/>`, 'side A pocket'], [`<circle cx="7" cy="0" r="6" fill="#2f6fd0" stroke="#fff"/>`, 'side B pocket'], [`<circle cx="7" cy="0" r="6" fill="#8a8a86" stroke="#fff"/>`, 'pocket used in free-for-all and survivor only'], [`<circle cx="7" cy="0" r="6.5" fill="#f2c200" fill-opacity="0.6" stroke="#6b5200"/>`, 'capture zone']], 4, 215);
  writeFileSync('docs/level/saltmarsh-modes.svg', s + '</svg>');
}
// 6. the graph: places and the ways between them, with times
{
  const H = 700, w6 = 900;
  let s = head('New Saltmarsh: the layout as a graph', 'Nine named places and the ways between them. Figures are seconds on foot (black) and by car (grey), walked on the plan.', H, w6) + DEFS;
  const gp: [number, number][] = [[450, 350], [250, 210], [650, 210], [250, 500], [650, 500], [480, 90], [820, 350], [420, 620], [80, 350]];
  const edge = (a: number, b: number) => { const f = at(nd[a], nodes[b][1], nodes[b][2]), c = a === 0 ? at(heartCar, nodes[b][1], nodes[b][2]) : b === 0 ? at(heartCar, nodes[a][1], nodes[a][2]) : at(ndc[a], nodes[b][1], nodes[b][2]); const [x1, y1] = gp[a], [x2, y2] = gp[b]; const t = a > 0 && a < 5 && b < 5 ? 0.3 : 0.5; const mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t; return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#777" stroke-width="2"/><text x="${mx}" y="${my - 3}" font-size="12" font-weight="bold" text-anchor="middle" fill="#111" paint-order="stroke" stroke="#f7f5ef" stroke-width="4">${f.toFixed(0)} s</text><text x="${mx}" y="${my + 11}" font-size="10.5" text-anchor="middle" fill="#666" paint-order="stroke" stroke="#f7f5ef" stroke-width="4">${c > 1e8 ? 'no car' : c.toFixed(0) + ' s by car'}</text>`; };
  for (const [a, b] of [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [1, 5], [2, 5], [2, 6], [4, 6], [4, 7], [3, 7], [3, 8], [1, 8], [1, 2], [3, 4], [1, 3], [2, 4]]) s += edge(a, b);
  const colr = ['#d9a400', '#a5744f', '#7f9bb0', '#7d7a70', '#6f9a5e', '#555', '#555', '#555', '#555'];
  nodes.forEach((n, k) => { const [x, y] = gp[k]; s += `<circle cx="${x}" cy="${y}" r="${k === 0 ? 30 : k < 5 ? 24 : 15}" fill="${colr[k]}" stroke="#222" stroke-width="2"/><text x="${x}" y="${y + (k === 0 ? 48 : k < 5 ? 42 : 31)}" font-size="${k < 5 ? 13 : 11.5}" font-weight="bold" text-anchor="middle" fill="#111" paint-order="stroke" stroke="#f7f5ef" stroke-width="4">${n[0]}</text>`; });
  s += `<text x="${PAD}" y="${H - 14}" font-size="11" fill="#444">The ring joins the four gates in a loop of about 444 blocks (a lap of 36 to 48 s by car). The towpath joins North Gate, the square and South Gate on foot only.</text>`;
  writeFileSync('docs/level/saltmarsh-graph.svg', s + '</svg>');
}
writeFileSync('docs/level/data/saltmarsh-plan.txt', out.join('\n') + '\n');
{
  // the same sockets as tables, for the design document's appendix
  const md: string[] = [];
  const q = ['', 'Old Town', 'Glass Row', 'Docklands', 'Boardwalk', 'Market Square'];
  md.push('### Spawn pockets', '', '| Id | Name | Quarter | At (x, y) | Faces | Side | Prize on foot | Square by car | Basic weapon | Parked car | What it is |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const k of pockets) { const d = footFrom.get(k.id)!; const wpn = Math.min(...picks.filter(p => p.tier === 'basic' && p.kind !== 'Health').map(p => at(d, p.x, p.y, layerOf(p)))); const car = Math.min(...parked.map(c => at(d, c[0], c[1]))); const byCar = Math.min(...parked.map(c => at(d, c[0], c[1]) + 0.3 + carAt(heartCar, c[0], c[1]))); md.push(`| ${k.id} | ${k.name} | ${k.q} | ${k.x}, ${k.y} | ${k.face} | ${k.team === '-' ? 'none' : k.team} | ${at(heartFoot, k.x, k.y).toFixed(0)} s | ${byCar.toFixed(0)} s | ${wpn.toFixed(1)} s | ${car.toFixed(1)} s | ${k.why} |`); }
  md.push('', '### Pickups', '', '| Kind | Tier | At (x, y) | Level | Returns | Prize-to-here on foot | Where | Why there |', '|---|---|---|---|---|---|---|---|');
  for (const p of picks) md.push(`| ${p.kind} | ${p.tier} | ${p.x}, ${p.y} | ${p.level === 'roof' ? 'roof' : p.level === 'tow' ? 'towpath' : 'street'} | ${p.secs} s | ${at(heartFoot, p.x, p.y, layerOf(p)).toFixed(0)} s | ${p.where} | ${p.why.length <= 2 ? (p.why ? 'the basic weapon for pocket ' + p.why : '') : p.why} |`);
  md.push('', '### Parked cars', '', '| At (x, y) | For |', '|---|---|'); for (const c of parked) md.push(`| ${c[0]}, ${c[1]} | ${c[2]} |`);
  md.push('', '### Buildings and structures', '', '| Name | Quarter | From (x, y) | To (x, y) | Size | Storeys | Roof in play | Note |', '|---|---|---|---|---|---|---|---|');
  const seen = new Set<string>();
  for (const b of buildings) { if (b.name === 'Containers') { if (seen.has('c')) continue; seen.add('c'); md.push(`| Containers (15 stacks) | Docklands | 24, 110 | 61, 121 | each 6 x 2 | 1 (two are 2) | middle row | three rows at y 110, 115 and 120; stacks start at x 24, 32, 40, 48, 56; lanes three wide between rows |`); continue; } md.push(`| ${b.name} | ${q[b.q]} | ${b.r[0]}, ${b.r[1]} | ${b.r[2]}, ${b.r[3]} | ${b.r[2] - b.r[0] + 1} x ${b.r[3] - b.r[1] + 1} | ${b.h} | ${b.roofRun ? 'yes' : ''} | ${b.note ?? ''} |`); }
  md.push('', '### Ways up and down', '', '| From street cell (x, y) | To | Kind |', '|---|---|---|'); for (const k of links) md.push(`| ${k.x}, ${k.y} | ${k.to === 'tow' ? 'towpath' : 'roof'} at ${k.tx}, ${k.ty} | ${k.kind === 'l' ? 'ladder' : k.kind === 'r' ? 'car ramp' : 'stair'} |`);
  md.push('', '### Planks between roofs', '', '| From (x, y) | To (x, y) |', '|---|---|'); for (const r of planks) md.push(`| ${r[0]}, ${r[1]} | ${r[2]}, ${r[3]} |`);
  writeFileSync('docs/level/data/saltmarsh-plan-tables.md', md.join('\n') + '\n');
}
{ const enc = (a: Uint8Array) => { let o = ''; for (let i = 0; i < a.length; i++) o += String.fromCharCode(48 + a[i]); return o; };
  writeFileSync('maps/saltmarsh2.plan.ts', '// Written by tools/levelplan.ts from the plan of new Saltmarsh. Do not edit: change the plan there and run it.\nexport default JSON.parse(' + JSON.stringify(JSON.stringify({ grid: N, dupX: DUP_X, dupY: DUP_Y, cls: enc(cls), mat: enc(mat), hgt: enc(hgt), noCar: enc(noCar), tow: enc(tow), roof: enc(roof), roofed: enc(roofed), quarter: enc(quarter), roads, covers, pockets, pickups: picks, parked, buildings, links, planks, kickers, capZones, places })) + ');\n'); }
writeFileSync('docs/level/data/saltmarsh-plan.json', JSON.stringify({ grid: N, pockets, pickups: picks, parked, buildings, links, planks, kickers, nodes, capZones, places }, null, 1));
console.log('\nwrote docs/level/saltmarsh-{plan,layers,times,heart,modes,graph}.svg and docs/level/data/saltmarsh-plan.{txt,json}');
