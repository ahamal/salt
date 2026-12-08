// Kathmandu: a first, small Kathmandu. The valley's best-known places pulled close together
// and laid out to fit one map: this is not a street plan of the real city.
//
// What is true to it: the rivers (the Bishnumati down the west, the Bagmati across the south),
// a ring road that curves round the city, Kantipath and Durbar Marg running north to south, New
// Road (the one straight street), Thamel in the north-west, the old bazaar of Asan between
// Thamel and Durbar Square, Tundikhel's open ground and Rani Pokhari's pond, the white tower,
// Swayambhu on its hill across the river. What is not: Boudha and a Bhaktapur square are
// brought in from miles to the east, Patan is a strip of the far bank, and everything is far
// smaller than life.
//
// Nothing here is ruled on a grid. Every road is a curve; lanes are grown, wandering and
// forking from the roads and squares; and every house stands on its own odd-shaped plot,
// pressed against its neighbours at whatever angle the plot has (src/map/fabric.ts).
//
// Temples, stupas and shrines are built to last and are left alone: nothing on them breaks,
// nothing is picked up on them, nobody appears on them. No business on the map is a real one.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge } from '../src/sim/world';
import { City, Rect } from '../src/map/city';
import type { Spot } from '../src/sim/gamemap';
import { Places } from '../src/map/places';
import { Shapes } from '../src/map/shapes';
import { Fabric, Pt } from '../src/map/fabric';
import type { RoadKind } from '../src/map/roads';
import { tidy } from '../src/map/tidy';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const P = (...v: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < v.length; i += 2) o.push({ x: v[i], y: v[i + 1] }); return o; };
const W = 192, H = 192, LV = 20, G = 3;

/** The Bishnumati's middle at each row, and the Bagmati's at each column. */
const bishnu = (y: number) => 42 + 1.8 * Math.sin(y * 0.07);
const bagmati = (x: number) => 160 + 1.4 * Math.sin(x * 0.05);
/** Boudha and Swayambhu: the middle of each stupa. */
export const BOUDHA = { x: 162, y: 58 }, SWAYAMBHU = { x: 20.5, y: 68.5 };

type District = 'thamel' | 'lazimpat' | 'palace' | 'marg' | 'asan' | 'durbar' | 'basantapur' | 'newroad' | 'ratna' | 'tundikhel' | 'teku' | 'swayambhu' | 'west' | 'boudha' | 'bhaktapur' | 'patan' | 'edge';
function districtOf(x: number, y: number): District {
  if (y >= 156) return 'patan';
  if (x < 46) return y >= 46 && y <= 90 ? 'swayambhu' : 'west';
  if (x >= 152) return y < 34 ? 'edge' : y < 84 ? 'boudha' : y < 128 ? 'bhaktapur' : 'teku';
  if (y >= 130 && x >= 104) return 'teku';
  if (x < 104) {
    if (y < 46) return x < 86 ? 'thamel' : 'lazimpat';
    if (y < 100) return 'asan';
    if (y < 124) return x < 84 ? 'durbar' : 'newroad';
    return x < 82 ? 'basantapur' : 'newroad';
  }
  if (y < 28) return 'palace';
  if (y < 72) return 'marg';
  if (y < 106) return x < 122 ? 'ratna' : 'marg';
  if (y < 124) return 'tundikhel';
  return 'newroad';
}

export const kathmandu: Recipe = {
  id: 'kathmandu',
  title: 'Kathmandu',
  players: [2, 8],
  hidden: true, // put away for now: not offered in the menus or by the match servers (?map=kathmandu still opens it)
  build: () => {
    const c = new City(W, H, LV, 1768, G);
    const { w, net, rng } = c;
    const sh = new Shapes(c), pl = new Places(c), fab = new Fabric(c, rng);
    const extra: Spot[] = [];
    c.industrial = (x, y) => districtOf(x, y) === 'teku';

    // ---------------------------------------------------------------- land and rivers
    c.land(R(0, 0, W - 1, H - 1));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inB = y < 159 && Math.abs(x + 0.5 - bishnu(y)) <= 2, inG = Math.abs(y + 0.5 - bagmati(x)) <= 3;
      if (inB || inG) c.water(R(x, y, x, y));
    }
    // the valley rim: trees round the edge of the map
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 2 || y < 2 || x > W - 3 || y > H - 3) && c.use[c.i2(x, y)] !== 2) { c.use[c.i2(x, y)] = 4; c.paint(R(x, y, x, y), Mat.Grass); w.set(x, y, G, Shape.Cube, Mat.Tree); }

    // ---------------------------------------------------------------- roads: every one a curve
    const roads: { line: Pt[]; w: number }[] = [];
    const road = (kind: RoadKind, pts: Pt[], width: number, o: { closed?: boolean; smooth?: boolean } = {}) => { const line = net.path(kind, pts, width, o); roads.push({ line, w: width }); return line; };
    road('avenue', P(50, 9, 74, 7, 106, 6, 150, 7, 176, 11, 185, 26, 186, 56, 184, 83, 186, 120, 181, 143, 166, 151, 150, 152, 106, 152, 80, 151, 60, 150, 51, 140, 49, 118, 48, 97, 50, 70, 48, 45, 49, 24), 4, { closed: true });   // the Ring Road
    road('avenue', P(106, 3.6, 105, 30, 107, 60, 105.5, 95, 106.5, 126, 106, 153, 106.5, 169.3), 4);             // Kantipath, and on over the Bagmati to Patan
    road('avenue', P(124, 27.7, 125, 48, 123.5, 71.4), 4);                                                       // Durbar Marg
    road('avenue', P(79.7, 126, 151.2, 126), 4, { smooth: false });                                              // New Road: the one straight street
    road('street', P(79, 144.5, 100, 146, 125, 144, 152, 145), 2);                                               // Tripureshwor
    road('street', P(80.5, 123.4, 81.5, 138, 80, 153.6), 2);                                                     // Dharma Path
    road('street', P(150.5, 81, 151.5, 105, 150, 130, 150.8, 154), 2);                                           // the road down from Boudha
    road('street', P(103.2, 82.5, 125, 81, 150, 83, 170, 81.5, 186.8, 83), 2);                                   // the Boudha road
    road('street', P(103.6, 70.5, 115, 71.5, 126.4, 70.5), 2);                                                   // Jamal
    road('street', P(83.2, 28.5, 105, 29.5, 126.6, 28.5), 2);                                                    // Lainchaur
    road('street', P(84.5, 4, 85.5, 20, 84, 46.4), 2);                                                           // Lazimpat
    road('street', P(64.5, 5, 63.5, 25, 65, 46.4), 2);                                                           // Thamel Marg
    road('street', P(46.2, 24.5, 70, 23.5, 90, 25.5, 108.6, 24.5), 2);                                           // Thamel's north street
    road('street', P(46, 44.5, 66, 45.5, 88, 44, 108.6, 45), 2);                                                 // Thamel's south street
    road('street', P(13, 96.5, 30, 95.5, 51, 96.5), 2);                                                          // the Kalimati bridge road
    net.roundabout(6, 93, 13, 100);
    road('street', P(72, 169, 110, 168, 148, 169.5, 149, 184, 110, 186, 71, 185), 2, { closed: true });          // Patan's loop
    road('oneway', P(90, 128.4, 90, 116, 88, 104, 86, 92, 84, 80, 84, 70, 87, 59, 93, 51, 96, 43), 2);                   // the old road through the bazaar, one way north
    net.rails(103, 153, 109, 167, G, Edge.Rail); net.rails(38, 95, 46, 98, G, Edge.Rail);
    c.afterRoads(1);
    for (const r of roads) fab.corridor(r.line, r.w + 2.4);

    // ---------------------------------------------------------------- ground: one paving, no squares showing
    c.each(R(2, 2, W - 3, H - 3), (x, y) => { if (c.use[c.i2(x, y)] === 0) c.paint(R(x, y, x, y), x < 40 && y < 157 ? Mat.Grass : Mat.Brick); });
    // stone embankments along the city side of both rivers
    for (let y = 2; y < 156; y++) { const x = Math.floor(bishnu(y) + 2.5); if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } }
    for (let x = 46; x < W - 2; x++) { const y = Math.floor(bagmati(x) - 3.5); if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } }

    // ---------------------------------------------------------------- squares and parks, of whatever shape they are
    fab.keepOff(P(52, 99, 70, 97, 83, 100, 82, 123.5, 66, 124.5, 53, 121.5), Mat.Brick);       // Kathmandu Durbar Square
    fab.keepOff(P(55, 125, 79, 125.5, 78.5, 137, 56, 136), Mat.Brick);                         // Basantapur
    fab.keepOff(P(153.5, 92, 170, 90, 181, 94, 180, 127, 155, 126), Mat.Brick);                // Taumadhi
    fab.keepOff(P(73, 171.5, 103.5, 171, 103.5, 183, 74, 183.5), Mat.Brick);                   // Patan Durbar Square, west of the road
    fab.keepOff(P(109, 171, 127.5, 171.5, 127, 183.5, 109, 183), Mat.Brick);                   // and east of it
    fab.keepOff(P(74, 60, 81, 59, 83, 66, 81.5, 73, 75, 72, 72.5, 66), Mat.Brick);             // Asan Tole
    fab.keepOff(P(63, 49, 73, 50, 74.5, 58, 70, 62, 62.5, 60), Mat.Brick);                     // Kathesimbhu's court
    fab.keepOff(P(77, 87, 83.5, 86, 84, 94, 78, 95), Mat.Brick);                               // Indra Chowk
    fab.keepOff(P(84.5, 130.5, 103, 131, 102.5, 143, 85, 142.5), Mat.Stone);                   // Sundhara and the foot of the tower
    fab.keepOff(P(109.5, 106, 149, 107, 148.5, 123, 110, 122.5), Mat.Grass);                   // Tundikhel
    fab.keepOff(P(109.5, 84.5, 121, 85, 121.5, 104, 110, 104.5), Mat.Grass);                   // Ratna Park
    fab.keepOff(P(110.5, 10, 147, 9.5, 147.5, 26, 111, 26.5), Mat.Grass);                      // the palace gardens

    // ---------------------------------------------------------------- Swayambhu, on its hill across the river
    sh.hill(20, 68, 18, 7, { name: 'Swayambhu Hill', steps: { from: 1, width: 3 }, flat: 7.5 });
    sh.roundStupa(SWAYAMBHU.x, SWAYAMBHU.y, { name: 'Swayambhunath', z: G + 7, r: 5.5, step: 1.5, terraces: 2, sides: 16, harmika: 1.4, spireH: 3.5 });
    w.zones.push({ type: 'place', name: 'the walk round Swayambhu', x0: 13, y0: 61, x1: 27, y1: 75, l0: G + 7, l1: G + 7, params: { kind: 'kora', cx: SWAYAMBHU.x, cy: SWAYAMBHU.y, r: 6.6, z: G + 7 } });
    for (const [tx, ty] of [[39, 55], [3, 52], [3, 84], [38, 84]]) { c.tree(tx, ty); sh.flags(SWAYAMBHU.x, SWAYAMBHU.y, G + 7 + 3 + 2.5 + 2 + 3, tx + 0.5, ty + 0.5, G + 2.7); }
    for (let k = 0; k < 40; k++) { const a = rng.range(0, Math.PI * 2), d = rng.range(20.5, 22.5), x = Math.round(20 + Math.cos(a) * d), y = Math.round(68 + Math.sin(a) * d); if (x > 2 && x < 39 && c.use[c.i2(x, y)] === 0) c.tree(x, y); }
    fab.disc(20.5, 68.5, 19.5);

    // ---------------------------------------------------------------- Boudha: round, in its ring of houses
    const bd = sh.roundStupa(BOUDHA.x, BOUDHA.y, { name: 'Boudhanath', r: 12, step: 2, terraces: 3, spireH: 7 });
    fab.disc(BOUDHA.x, BOUDHA.y, 16.2, Mat.Stone);
    const gaps = [Math.PI / 2, 0.2, 2.5, 3.7, 5.1];
    fab.ring(BOUDHA.x, BOUDHA.y, 16.2, 20, gaps);
    w.zones.push({ type: 'place', name: 'the walk round Boudhanath', x0: BOUDHA.x - 16, y0: BOUDHA.y - 16, x1: BOUDHA.x + 16, y1: BOUDHA.y + 16, l0: G, l1: G, params: { kind: 'kora', cx: BOUDHA.x, cy: BOUDHA.y, r: 14.8 } });
    for (const a of [0.9, 2.4, 4.0, 5.6]) sh.flags(BOUDHA.x, BOUDHA.y, bd.top - 1, BOUDHA.x + Math.cos(a) * 18, BOUDHA.y + Math.sin(a) * 18, G + 8.6);

    // ---------------------------------------------------------------- temples: square in plan, as they are, but each at its own angle
    const deg = Math.PI / 180;
    sh.pagodaAt(166.5, 108.5, 12 * deg, { name: 'Nyatapola', tiers: 5, plinthTiers: 5, base: 21, guards: true });
    sh.pagodaAt(74, 108, -8 * deg, { name: 'Taleju Temple', tiers: 3, plinthTiers: 5, base: 17, stairs: [2] });
    sh.pagodaAt(58.5, 111, 20 * deg, { name: 'Maju Dega', tiers: 3, plinthTiers: 4, base: 11, stairs: [0, 2] });
    sh.pagodaAt(59.5, 130.5, 33 * deg, { name: 'Kasthamandap', tiers: 2, plinthTiers: 1, base: 7, body: 5, pitch: 0.5 });
    sh.courtyard(R(66, 127, 76, 135), { name: 'Hanuman Dhoka', storeys: 4, depth: 3, gate: 0 });
    sh.pagodaAt(78.5, 66.5, 15 * deg, { name: 'Annapurna Temple', tiers: 3, plinthTiers: 1, base: 7, body: 5 });
    sh.roundStupa(68.5, 55.5, { name: 'Kathesimbhu', r: 3.6, step: 1.2, terraces: 1, sides: 16, harmika: 1, spireH: 3 });
    sh.shrine(80, 90, 'Akash Bhairav shrine');
    sh.shikharaAt(88.5, 177.5, 10 * deg, { name: 'Krishna Mandir', size: 5, h: 8, plinthTiers: 2, stairs: [1] });
    sh.pagodaAt(118.5, 177.5, -18 * deg, { name: 'Bhimsen Temple', tiers: 3, plinthTiers: 1, base: 9, body: 5 });
    sh.roundTower(94, 137, 2, 12, { name: 'Dharahara' });
    sh.hiti(R(86, 133, 90, 140), { name: 'Sundhara', stairs: 1 });
    sh.hiti(R(155, 120, 160, 125), { name: 'Stone Spout', stairs: 0 });
    sh.pond(R(110, 73, 120, 81), { name: 'Rani Pokhari', temple: 'Balgopaleshwor' });
    fab.keepOff(P(109.5, 72.5, 121, 72.5, 121, 81.5, 109.5, 81.5));
    sh.pagodaAt(113.5, 119.5, 25 * deg, { name: 'Bhadrakali', tiers: 2, plinthTiers: 1, base: 5, body: 3 });
    for (let k = 0; k < 26; k++) { const x = rng.int(110, 120), y = rng.int(87, 103); if (c.use[c.i2(x, y)] === 4 && !w.getShape(x, y, G)) c.tree(x, y); }
    for (let k = 0; k < 30; k++) { const x = rng.int(112, 146), y = rng.int(18, 25); if (c.use[c.i2(x, y)] === 4 && !w.getShape(x, y, G)) c.tree(x, y); }
    w.zones.push({ type: 'place', name: 'Basantapur Square', x0: 60, y0: 126, x1: 64, y1: 128, l0: 0, l1: LV - 1, params: { kind: 'tables' } });
    w.zones.push({ type: 'place', name: 'Asan Tole', x0: 74, y0: 70, x1: 80, y1: 72, l0: 0, l1: LV - 1, params: { kind: 'tables' } });
    {
      // the palace: a long white range in its gardens, with a taller middle
      const id = c.newId();
      c.each(R(120, 12, 140, 16), (x, y) => { for (let l = G; l < G + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 17); w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3; });
      c.each(R(127, 12, 133, 16), (x, y) => { for (let l = G + 3; l < G + 6; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 17); });
      w.zones.push({ type: 'place', name: 'Narayanhiti Palace', x0: 111, y0: 10, x1: 147, y1: 26, l0: G, l1: G + 6, params: { kind: 'museum' } });
    }

    // ---------------------------------------------------------------- places the rules need (plain buildings on their own lots)
    // (with a lane's width of open ground all round each, so nothing is built against its fence or across its gate)
    const lot = (r: Rect) => { fab.keepOff(P(r.x0 - 1.8, r.y0 - 1.8, r.x1 + 2.8, r.y0 - 1.8, r.x1 + 2.8, r.y1 + 2.8, r.x0 - 1.8, r.y1 + 2.8)); return r; };
    pl.hospital(lot(R(110, 40, 120, 50)), 3, 'Bir Hospital');
    pl.hospital(lot(R(130, 172, 144, 181)), 0, 'Patan Hospital');
    pl.police(lot(R(128, 56, 138, 66)), 3, 'Police Headquarters');
    pl.police(lot(R(93, 130, 100, 134)), 0, 'Police Post');
    pl.police(lot(R(52, 27, 58, 33)), 0, 'Tourist Police');
    pl.fire(lot(R(112, 132, 120, 141)), 2, 'Fire Station');
    pl.bodyShop(lot(R(130, 132, 137, 141)), 2);
    pl.gas(lot(R(140, 134, 146, 141)), 2);
    pl.school(lot(R(88, 8, 99, 19)), 3, 'School');

    // ---------------------------------------------------------------- lanes: grown from the roads, a few blocks apart, into every district
    const lanes = (x: number, y: number) => x > 3 && y > 3 && x < W - 4 && y < H - 4 && c.use[c.i2(Math.floor(x), Math.floor(y))] === 0;
    // out of Boudha first, at its own odd angles
    for (const g of gaps) {
      const from = { x: BOUDHA.x + Math.cos(g) * 15.6, y: BOUDHA.y + Math.sin(g) * 15.6 }, out = { x: BOUDHA.x + Math.cos(g) * 21.6, y: BOUDHA.y + Math.sin(g) * 21.6 };
      fab.lane([from, out], 2, Mat.Stone);
      fab.grow(out, g + rng.range(-0.3, 0.3), { inside: lanes, width: 2, maxLen: 30, wander: 0.32, fork: 0.16 });
    }
    for (const r of roads) {
      const L = r.line;
      let next = rng.range(8, 16), run = 0;
      for (let i = 1; i < L.length - 1; i++) {
        run += Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y);
        if (run < next) continue;
        run = 0; next = rng.range(20, 30);
        const hx = L[i + 1].x - L[i - 1].x, hy = L[i + 1].y - L[i - 1].y, hl = Math.hypot(hx, hy) || 1, side = rng.chance(0.5) ? 1 : -1;
        const nx = (-hy / hl) * side, ny = (hx / hl) * side, off = r.w / 2 + 1.7;
        const d = districtOf(L[i].x, L[i].y), old = d === 'asan' || d === 'durbar' || d === 'basantapur' || d === 'bhaktapur' || d === 'patan' || d === 'boudha' || d === 'thamel';
        if (d === 'tundikhel' || d === 'ratna' || d === 'palace' || d === 'swayambhu' || d === 'edge') continue;
        fab.grow({ x: L[i].x + nx * off, y: L[i].y + ny * off }, Math.atan2(ny, nx) + rng.range(-0.4, 0.4), { inside: lanes, width: 2, maxLen: old ? 34 : 22, wander: old ? 0.34 : 0.14, fork: old ? 0.16 : 0.08 });
      }
    }

    // ---------------------------------------------------------------- a house on every plot, in the manner of its district
    const CONCRETE = [0, 4, 8, 10, 14, 17], GLASS = [3, 6, 8], PLAIN = [0, 1, 4, 9];
    const pick = <T,>(a: T[]) => a[rng.int(0, a.length - 1)];
    const shrink = (poly: Pt[], k: number) => { let cx = 0, cy = 0; for (const p of poly) { cx += p.x; cy += p.y; } cx /= poly.length; cy /= poly.length; return poly.map(p => ({ x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k })); };
    fab.plots(R(3, 3, W - 4, H - 4), (x, y) => { const d = districtOf(x, y); return d !== 'tundikhel' && d !== 'ratna' && d !== 'palace' && d !== 'swayambhu' && d !== 'edge'; }, 4.5, (poly, s) => {
      const d = districtOf(s.x, s.y), t = rng.next(), u = rng.next();
      if (d === 'thamel') fab.house(poly, 3 + Math.floor(t * 3), { mat: u < 0.7 ? Mat.Wall : Mat.Brick, tint: pick(CONCRETE), roof: 'flat', stair: true });
      else if (d === 'marg' || d === 'newroad') fab.house(poly, 3 + Math.floor(t * 5), { mat: Mat.Wall, tint: pick(d === 'marg' ? GLASS : CONCRETE), roof: 'flat', stair: t < 0.5 });
      // (yards and gardens: the building stands free in the middle of its plot, with open ground all round it)
      else if (d === 'teku') fab.house(shrink(poly, 0.7), 1 + Math.floor(t * 2), { mat: Mat.Wall, tint: pick(PLAIN), roof: 'flat' });
      else if (d === 'lazimpat' || d === 'west') fab.house(shrink(poly, 0.58), 1 + Math.floor(t * 2.5), { mat: Mat.Wall, tint: pick(PLAIN), roof: u < 0.5 ? 'tile' : 'flat' });
      else fab.house(poly, 2 + Math.floor(t * 3), { roof: u < 0.45 ? 'tile' : 'flat', stair: true, tint: rng.int(0, 3) });   // the old town: brick
    });
    // and a smaller house in whatever gaps that left, at the backs of blocks and beside the lanes
    fab.infill(R(3, 3, W - 4, H - 4), (x, y) => { const d = districtOf(x, y); return d === 'thamel' || d === 'asan' || d === 'durbar' || d === 'basantapur' || d === 'bhaktapur' || d === 'patan' || d === 'boudha' || d === 'marg' || d === 'newroad'; }, 3.3, (poly, s) => {
      const d = districtOf(s.x, s.y), t = rng.next(), modern = d === 'thamel' || d === 'marg' || d === 'newroad';
      fab.house(poly, (modern ? 2 : 1) + Math.floor(t * 3), { mat: modern ? Mat.Wall : Mat.Brick, tint: modern ? pick(CONCRETE) : rng.int(0, 3), roof: modern || t < 0.6 ? 'flat' : 'tile', stair: true });
    });
    const sealed = fab.seal({ x: 106.5, y: 60.5 });
    // things to pick up on the roofs that can be walked to: a spread of them, the higher ones worth more
    { const rs = fab.roofs.slice().sort((p, q) => p.y - q.y || p.x - q.x); const step = Math.max(1, Math.floor(rs.length / 26)); for (let k = Math.floor(step / 2); k < rs.length; k += step) extra.push({ x: rs[k].x, y: rs[k].y, z: rs[k].z, cat: rs[k].z - G >= 4 ? 'high' : 'roof' }); }
    if (process.env.FABRIC) console.log(`fabric: ${fab.seeds} points, ${fab.dropped.join('/')} plots given up (off open ground / cut to nothing / too small), ${sealed} cells sealed (${fab.slits} of them slits), ${fab.roofs.length} roofs on the routes (first look: ${fab.pruned[0]} never reached, ${fab.pruned[1]} with a spot that cannot be left); throws refused: ${fab.why.join('/')} (outside / not free / too near a street / too near another)`);

    // ---------------------------------------------------------------- names
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'district') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: LV - 1 });
    zone('Thamel', R(46, 0, 85, 45)); zone('Lazimpat', R(86, 0, 103, 45)); zone('Narayanhiti', R(104, 0, 151, 27)); zone('Durbar Marg', R(104, 28, 151, 71));
    zone('Asan', R(46, 46, 103, 99)); zone('Durbar Square', R(46, 100, 83, 123)); zone('Basantapur', R(46, 124, 81, 155)); zone('New Road', R(82, 100, 151, 143));
    zone('Ratna Park', R(104, 72, 151, 105)); zone('Teku', R(82, 144, 191, 155)); zone('Swayambhu', R(0, 46, 45, 90)); zone('Kalimati', R(0, 0, 45, 45)); zone('Kalimati', R(0, 91, 45, 155));
    zone('Boudha', R(152, 0, 191, 83)); zone('Bhaktapur', R(152, 84, 191, 143)); zone('Patan', R(0, 156, 191, 191));
    zone('Tundikhel', R(109, 106, 149, 122), 'neighbourhood'); zone('Indra Chowk', R(76, 84, 90, 96), 'neighbourhood'); zone('Taumadhi Square', R(154, 92, 180, 126), 'neighbourhood'); zone('Jhochhen', R(60, 137, 79, 148), 'neighbourhood');

    const map = c.finish({ spawns: 40, street: 60, roof: 12, high: 6, car: 10 }, extra);
    pl.finish(map);
    // Nothing to pick up on the roofs of the police stations, hospitals and school: the only way up is a
    // ladder in a fenced yard full of parked cars, and bots sent there spent the match at its foot.
    for (let k = map.spots.length - 1; k >= 0; k--) { const p = map.spots[k]; if (p.z > G + 0.5 && w.zones.some(zn => zn.type === 'place' && zn.params && ['police', 'hospital', 'school', 'fire'].includes(zn.params.kind as string) && p.x >= zn.x0 - 1 && p.x <= zn.x1 + 2 && p.y >= zn.y0 - 1 && p.y <= zn.y1 + 2)) map.spots.splice(k, 1); }
    // (a ladder set on a cell that had a fence turns the fence into a stub of ladder: take those away)
    for (let l = 0; l < LV; l++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = w.idx(x, y, l);
      if (!w.edgeMask[i] || w.edgeType[i] !== Edge.Ladder) continue;
      for (let d = 0; d < 4; d++) {
        if (!(w.edgeMask[i] & (1 << d))) continue;
        const nx = x + [0, 1, 0, -1][d], ny = y + [-1, 0, 1, 0][d], top = w.topLevel(nx, ny);
        const real = top >= l && w.shape[w.idx(nx, ny, l)] === Shape.Cube && (w.edgeMask[w.idx(x, y, top)] & (1 << d)) !== 0 && w.edgeType[w.idx(x, y, top)] === Edge.Ladder;
        if (!real) w.setEdge(x, y, l, d, Edge.None);
      }
    }
    // a tank on Tundikhel's parade ground, and helicopters on pads
    map.parking.push({ x: 140.5, y: 118.5, z: G, h: 0, type: 11 });
    const pad = (cx: number, cy: number) => {
      for (let rad = 0; rad <= 10; rad++)
        for (let y = cy - rad; y <= cy + rad; y++)
          for (let x = cx - rad; x <= cx + rad; x++) {
            if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== rad) continue;
            let ok = true;
            for (let yy = y - 1; yy <= y + 1 && ok; yy++)
              for (let xx = x - 1; xx <= x + 1 && ok; xx++) {
                if (!w.inb(xx, yy) || w.shape[w.idx(xx, yy, G)] || w.shape[w.idx(xx, yy, G - 1)] !== Shape.Cube || w.solidsAt(xx, yy)) ok = false;
                else { const m = w.mat[w.idx(xx, yy, G - 1)]; if (m === Mat.Water || m === Mat.Road) ok = false; if (w.edgeMask[w.idx(xx, yy, G)]) ok = false; if (w.ceiling(xx + 0.5, yy + 0.5, G) < 99) ok = false; }
              }
            if (!ok) continue;
            const px = x + 0.5, py = y + 0.5, near = (o: { x: number; y: number; z: number }, dd: number) => Math.abs(o.z - G) < 1 && Math.hypot(o.x - px, o.y - py) < dd;
            if (map.props.some(o => near(o, 2.6)) || map.parking.some(o => near(o, 4)) || map.spots.some(o => near(o, 2.2)) || map.spawns.some(o => near(o, 2.6))) continue;
            map.parking.push({ x: px, y: py, z: G, h: -Math.PI / 2, type: 14 });
            return;
          }
    };
    pad(128, 114);   // Tundikhel
    pad(140, 21);    // the palace gardens
    pad(30, 112);    // the west bank
    tidy(map);
    return map;
  },
};
