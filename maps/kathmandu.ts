// Kathmandu: a first, small Kathmandu. The valley's best-known places pulled close together
// and laid out to fit one map: this is not a street plan of the real city.
//
// What is true to it: the rivers (the Bishnumati down the west, the Bagmati across the south),
// a ring road that curves round the city, Kantipath and Durbar Marg running north to south, New
// Road, Thamel in the north-west, the old bazaar of Asan between Thamel and Durbar Square,
// Tundikhel's open ground and Rani Pokhari's pond, the white tower, Swayambhu on its hill
// across the river. What is not: Boudha and a Bhaktapur square are brought in from miles to the
// east, Patan is a strip of the far bank, and everything is far smaller than life.
//
// Temples, stupas and shrines are built to last and are left alone: nothing on them breaks,
// nothing is picked up on them, nobody appears on them. No business on the map is a real one.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge } from '../src/sim/world';
import { City, Rect, inset } from '../src/map/city';
import type { Spot } from '../src/sim/gamemap';
import { Places } from '../src/map/places';
import { Shapes } from '../src/map/shapes';
import { PropT } from '../src/sim/data/props';
import { tidy } from '../src/map/tidy';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const W = 192, H = 192, LV = 20, G = 3;
const rw = (r: Rect) => r.x1 - r.x0 + 1, rh = (r: Rect) => r.y1 - r.y0 + 1;

/** The Bishnumati's middle at each row, and the Bagmati's at each column. */
const bishnu = (y: number) => 42 + 1.8 * Math.sin(y * 0.07);
const bagmati = (x: number) => 160 + 1.4 * Math.sin(x * 0.05);
/** Boudha: the middle of the great stupa, and how far its paved ring reaches. */
const BX = 164, BY = 58, BR = 13.5;

type District = 'thamel' | 'lazimpat' | 'palace' | 'marg' | 'asan' | 'durbar' | 'basantapur' | 'newroad' | 'ratna' | 'tundikhel' | 'teku' | 'swayambhu' | 'west' | 'boudha' | 'bhaktapur' | 'patan' | 'edge';
function districtOf(x: number, y: number): District {
  if (y >= 156) return 'patan';
  if (x < 46) return y >= 46 && y <= 90 ? 'swayambhu' : 'west';
  if (x >= 152) return y < 40 ? 'edge' : y < 84 ? 'boudha' : y < 128 ? 'bhaktapur' : 'teku';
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

// wall colours (positions in the renderer's building colours)
const CONCRETE = [0, 4, 8, 10, 14, 17], GLASS = [3, 6, 8], PLAIN = [0, 1, 4, 9];

export const kathmandu: Recipe = {
  id: 'kathmandu',
  title: 'Kathmandu',
  players: [2, 8],
  build: () => {
    const c = new City(W, H, LV, 1768, G);
    const { w, net, rng } = c;
    const sh = new Shapes(c), pl = new Places(c);
    const extra: Spot[] = [];
    const pick = <T,>(a: T[]) => a[rng.int(0, a.length - 1)];
    c.industrial = (x, y) => districtOf(x, y) === 'teku';

    // ---------------------------------------------------------------- land and rivers
    c.land(R(0, 0, W - 1, H - 1));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inB = y < 159 && Math.abs(x + 0.5 - bishnu(y)) <= 2, inG = Math.abs(y + 0.5 - bagmati(x)) <= 3;
      if (inB || inG) c.water(R(x, y, x, y));
    }
    // the valley rim: trees round the edge of the map
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 2 || y < 2 || x > W - 3 || y > H - 3) && c.use[c.i2(x, y)] !== 2) { c.use[c.i2(x, y)] = 4; c.paint(R(x, y, x, y), Mat.Grass); w.set(x, y, G, Shape.Cube, Mat.Tree); }

    // ---------------------------------------------------------------- roads
    // the Ring Road: one curving loop, two lanes each way
    net.path('avenue', [{ x: 50, y: 9 }, { x: 74, y: 7 }, { x: 106, y: 6 }, { x: 150, y: 7 }, { x: 176, y: 11 }, { x: 185, y: 26 }, { x: 186, y: 56 }, { x: 184, y: 83 }, { x: 186, y: 120 }, { x: 181, y: 143 }, { x: 166, y: 151 },
      { x: 150, y: 152 }, { x: 106, y: 152 }, { x: 80, y: 151 }, { x: 60, y: 150 }, { x: 51, y: 140 }, { x: 49, y: 118 }, { x: 48, y: 97 }, { x: 50, y: 70 }, { x: 48, y: 45 }, { x: 49, y: 24 }], 4, { closed: true });
    net.road('avenue', 104, 4, 108, 169);     // Kantipath, and on over the Bagmati to Patan
    net.road('avenue', 122, 28, 126, 71);     // Durbar Marg
    net.road('avenue', 80, 124, 151, 128);    // New Road
    net.road('street', 80, 144, 151, 145);    // Tripureshwor
    net.road('street', 80, 124, 81, 152);     // Dharma Path
    net.road('street', 150, 82, 151, 152);    // the road down from Boudha
    net.road('street', 104, 82, 185, 83);     // the Boudha road
    net.road('street', 104, 70, 126, 71);     // Jamal
    net.road('street', 84, 28, 126, 29);      // Lainchaur
    net.road('street', 84, 5, 85, 45);        // Lazimpat
    net.road('street', 64, 6, 65, 45);        // Thamel Marg
    net.road('street', 48, 24, 108, 25);      // Thamel's north street
    net.road('street', 48, 44, 108, 45);      // Thamel's south street
    net.road('street', 13, 96, 49, 97);       // the Kalimati bridge road
    net.roundabout(6, 93, 13, 100);
    // Patan's loop
    net.road('street', 70, 168, 149, 169); net.road('street', 70, 184, 149, 185);
    net.road('street', 70, 168, 71, 185); net.road('street', 148, 168, 149, 185);
    // the old road through the bazaar: one way north from New Road by Indra Chowk and Asan to Thamel
    net.path('oneway', [{ x: 90, y: 126 }, { x: 90, y: 116 }, { x: 88, y: 104 }, { x: 86, y: 92 }, { x: 84, y: 80 }, { x: 84, y: 70 }, { x: 86, y: 58 }, { x: 88, y: 45 }], 2);
    // bridges keep their rails
    net.rails(104, 153, 108, 167, G, Edge.Rail); net.rails(38, 96, 46, 97, G, Edge.Rail);
    c.afterRoads(1);

    // ---------------------------------------------------------------- ground
    const paintIf = (r: Rect, mat: number) => c.each(r, (x, y) => { if (c.use[c.i2(x, y)] === 0) c.paint(R(x, y, x, y), mat); });
    paintIf(R(52, 46, 103, 123), Mat.Brick);          // the old town is paved in brick
    paintIf(R(152, 84, 183, 128), Mat.Brick);         // and so is the Bhaktapur square
    paintIf(R(60, 164, 152, 189), Mat.Brick);         // and Patan
    paintIf(R(109, 86, 121, 104), Mat.Grass);         // Ratna Park
    paintIf(R(109, 106, 149, 122), Mat.Grass);        // Tundikhel
    paintIf(R(2, 2, 39, 157), Mat.Grass);             // the west bank
    paintIf(R(110, 9, 148, 26), Mat.Grass);           // the palace gardens
    // stone embankments along the city side of both rivers
    for (let y = 2; y < 156; y++) { const x = Math.floor(bishnu(y) + 2.5); if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } }
    for (let x = 46; x < W - 2; x++) { const y = Math.floor(bagmati(x) - 3.5); if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } }

    // ---------------------------------------------------------------- the squares
    // Open paved ground round the great buildings, laid before anything stands on it, so the
    // houses that fill the rest of the old town keep off it.
    const square = (r: Rect, mat: number = Mat.Brick) => c.each(r, (x, y) => { if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), mat); c.use[c.i2(x, y)] = 4; } });
    square(R(52, 98, 82, 123));                       // Kathmandu Durbar Square
    square(R(55, 124, 79, 136));                      // Basantapur
    square(R(153, 91, 181, 127));                     // Taumadhi
    square(R(73, 171, 127, 183));                     // Patan Durbar Square
    square(R(73, 60, 83, 72));                        // Asan Tole
    square(R(62, 49, 74, 61));                        // Kathesimbhu's court
    square(R(77, 85, 85, 95));                        // Indra Chowk
    square(R(84, 130, 103, 143), Mat.Stone);          // Sundhara and the foot of the tower

    // ---------------------------------------------------------------- Swayambhu, on its hill across the river
    sh.hill(20, 68, 18, 7, { name: 'Swayambhu Hill', steps: { from: 1, width: 3 }, flat: 7 });
    sh.stupa(20, 68, { name: 'Swayambhunath', terraces: 1, base: 11, domeR: 3.5, domeH: 2.5, harmika: 1, spireH: 3.5 });
    for (const [tx, ty] of [[39, 55], [3, 52], [3, 84], [38, 84]]) { c.tree(tx, ty); sh.flags(20.5, 68.5, G + 7 + 1 + 2 + 2 + 3, tx + 0.5, ty + 0.5, G + 2.7); }
    w.zones.push({ type: 'place', name: 'the walk round Swayambhu', x0: 13, y0: 61, x1: 27, y1: 75, l0: G + 7, l1: G + 7, params: { kind: 'kora', cx: 20.5, cy: 68.5, half: 6.3, z: G + 7 } });
    for (let k = 0; k < 40; k++) { const a = rng.range(0, Math.PI * 2), d = rng.range(20.5, 22.5), x = Math.round(20 + Math.cos(a) * d), y = Math.round(68 + Math.sin(a) * d); if (x > 2 && x < 39 && c.use[c.i2(x, y)] === 0) c.tree(x, y); }

    // ---------------------------------------------------------------- Boudha
    // the stupa on its ring of stone paving, houses in a circle round it, a gate on the south side
    c.each(R(BX - 20, BY - 20, BX + 20, BY + 20), (x, y) => { if (Math.hypot(x + 0.5 - (BX + 0.5), y + 0.5 - (BY + 0.5)) <= BR && c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } });
    // (and square to the platform's corners, so there is a way all round it)
    c.each(R(BX - 12, BY - 12, BX + 12, BY + 12), (x, y) => { if (c.use[c.i2(x, y)] === 0) { c.paint(R(x, y, x, y), Mat.Stone); c.use[c.i2(x, y)] = 4; } });
    sh.stupa(BX, BY, { name: 'Boudhanath', terraces: 3, base: 21, domeR: 7.5, domeH: 5, harmika: 3, spireH: 7 });
    w.zones.push({ type: 'place', name: 'the walk round Boudhanath', x0: BX - 12, y0: BY - 12, x1: BX + 12, y1: BY + 12, l0: G, l1: G, params: { kind: 'kora', cx: BX + 0.5, cy: BY + 0.5, half: 11.8 } });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + Math.PI / 16, cx = Math.round(BX + Math.cos(a) * (BR + 3.2)), cy = Math.round(BY + Math.sin(a) * (BR + 3.2));
      if (Math.abs(a - Math.PI / 2) < 0.25) continue; // the way in from the south
      const lot = R(cx - 2, cy - 2, cx + 2, cy + 2);
      let free = true;
      c.each(lot, (x, y) => { if (c.use[c.i2(x, y)] !== 0) free = false; });
      if (free) sh.newariHouse(lot, rng.int(3, 4), { roof: k % 3 === 0 ? 'flat' : 'tile' });
    }
    c.walk(R(BX - 1, BY + 13, BX + 1, 81), Mat.Stone);
    sh.gate(R(BX - 2, BY + 17, BX + 2, BY + 17), { name: 'Boudha Gate', clear: 3 });
    for (const [tx, ty] of [[BX - 12, BY - 12], [BX + 12, BY - 12], [BX + 12, BY + 12], [BX - 12, BY + 12]]) sh.flags(BX + 0.5, BY + 0.5, G + 3 + 5 + 2 + 6.5, tx + 0.5, ty + 0.5, G + 7.8);

    // ---------------------------------------------------------------- Taumadhi, the Bhaktapur square
    sh.pagoda(166, 104, { name: 'Nyatapola', tiers: 5, plinthTiers: 5, base: 21, guards: true });
    sh.pagoda(159, 121, { name: 'Bhairavnath', tiers: 3, plinthTiers: 1, base: 9, body: 5 });
    sh.hiti(R(172, 118, 179, 125), { name: 'Stone Spout', stairs: 0 });

    // ---------------------------------------------------------------- Kathmandu Durbar Square
    sh.pagoda(72, 106, { name: 'Taleju Temple', tiers: 3, plinthTiers: 5, base: 17, stairs: [2] });
    sh.pagoda(57, 108, { name: 'Maju Dega', tiers: 3, plinthTiers: 4, base: 11, stairs: [0, 1, 2, 3] });
    sh.pagoda(56, 118, { name: 'Kasthamandap', tiers: 2, plinthTiers: 1, base: 7, body: 5, pitch: 0.5 });
    sh.courtyard(R(64, 115, 78, 122), { name: 'Hanuman Dhoka', storeys: 4, depth: 3, gate: 2 });
    sh.newariHouse(R(79, 115, 81, 117), 9, { roof: 'tile' });   // the nine-storey tower at the palace's corner
    sh.courtyard(R(56, 124, 66, 134), { name: 'Kumari Ghar', storeys: 3, depth: 3, gate: 0 });
    c.market(R(69, 126, 77, 133));
    w.zones.push({ type: 'place', name: 'Basantapur Square', x0: 68, y0: 124, x1: 78, y1: 134, l0: 0, l1: LV - 1, params: { kind: 'tables' } });

    // ---------------------------------------------------------------- the bazaar's own landmarks
    sh.pagoda(79, 66, { name: 'Annapurna Temple', tiers: 3, plinthTiers: 1, base: 7, body: 5 });
    w.zones.push({ type: 'place', name: 'Asan Tole', x0: 74, y0: 70, x1: 82, y1: 72, l0: 0, l1: LV - 1, params: { kind: 'tables' } });
    sh.stupa(68, 55, { name: 'Kathesimbhu', terraces: 1, base: 9, domeR: 3, domeH: 2.2, harmika: 1, spireH: 3 });
    sh.shrine(80, 90, 'Akash Bhairav shrine');

    // ---------------------------------------------------------------- Rani Pokhari, Ratna Park, Tundikhel, the tower
    sh.pond(R(110, 72, 120, 80), { name: 'Rani Pokhari', temple: 'Balgopaleshwor' });
    for (let k = 0; k < 26; k++) { const x = rng.int(110, 120), y = rng.int(87, 103); if (c.use[c.i2(x, y)] === 0) c.tree(x, y); }
    c.each(R(109, 86, 121, 104), (x, y) => { if (c.use[c.i2(x, y)] === 0) c.use[c.i2(x, y)] = 4; });
    c.each(R(109, 106, 149, 122), (x, y) => { if (c.use[c.i2(x, y)] === 0) c.use[c.i2(x, y)] = 4; });
    sh.pagoda(112, 119, { name: 'Bhadrakali', tiers: 2, plinthTiers: 1, base: 5, body: 3 });
    sh.roundTower(98, 136, 2, 12, { name: 'Dharahara' });
    sh.hiti(R(86, 136, 93, 142), { name: 'Sundhara', stairs: 0 });
    sh.gate(R(121, 136, 127, 136), { name: 'Shahid Gate' });

    // ---------------------------------------------------------------- the palace compound
    {
      const comp = R(111, 10, 147, 26), id = c.newId();
      c.each(R(120, 12, 140, 17), (x, y) => { for (let l = G; l < G + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 17); w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3; });
      c.each(R(127, 12, 133, 17), (x, y) => { for (let l = G + 3; l < G + 6; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 17); });
      c.water(R(114, 20, 120, 24)); c.walk(R(113, 19, 121, 25), Mat.Stone);
      for (let k = 0; k < 30; k++) { const x = rng.int(comp.x0 + 1, comp.x1 - 1), y = rng.int(18, 25); if (c.use[c.i2(x, y)] === 0) c.tree(x, y); }
      c.each(comp, (x, y) => { if (c.use[c.i2(x, y)] === 0) c.use[c.i2(x, y)] = 4; });
      // a wall round it, with the gate facing down Durbar Marg
      c.each(comp, (x, y) => {
        if (x === comp.x0) w.setEdge(x, y, G, 3, Edge.IronFence); if (x === comp.x1) w.setEdge(x, y, G, 1, Edge.IronFence);
        if (y === comp.y0) w.setEdge(x, y, G, 0, Edge.IronFence); if (y === comp.y1 && Math.abs(x - 124) > 2) w.setEdge(x, y, G, 2, Edge.IronFence);
      });
      w.zones.push({ type: 'place', name: 'Narayanhiti Palace', x0: comp.x0, y0: comp.y0, x1: comp.x1, y1: comp.y1, l0: G, l1: G + 6, params: { kind: 'museum' } });
    }

    // ---------------------------------------------------------------- Patan
    sh.shikhara(92, 177, { name: 'Krishna Mandir', size: 5, h: 8, plinthTiers: 2 });
    sh.pagoda(80, 177, { name: 'Bhimsen Temple', tiers: 3, plinthTiers: 1, base: 9, body: 5 });
    sh.courtyard(R(110, 171, 126, 182), { name: 'Patan Palace', storeys: 3, depth: 3, gate: 3, shrine: true });

    // ---------------------------------------------------------------- places the rules need
    pl.hospital(R(110, 40, 120, 50), 3, 'Bir Hospital');
    pl.hospital(R(130, 171, 144, 180), 0, 'Patan Hospital');
    pl.police(R(128, 56, 138, 66), 3, 'Police Headquarters');
    pl.police(R(84, 130, 90, 134), 0, 'Police Post');
    pl.police(R(52, 27, 58, 33), 0, 'Tourist Police');
    pl.fire(R(112, 132, 120, 142), 2, 'Fire Station');
    pl.bodyShop(R(130, 132, 137, 142), 2);
    pl.gas(R(140, 134, 146, 142), 2);
    pl.school(R(87, 8, 99, 20), 3, 'School');
    pl.billboard(100, 122, 2, 'MOMO PALACE', 0xc0392b);
    pl.billboard(112, 54, 3, 'YAK AIR', 0x1f5f8b);
    pl.billboard(140, 122, 2, 'EVEREST TEA', 0x1e8449);

    // ---------------------------------------------------------------- everything between, by district
    let n = 0;
    for (const p of c.parcels(3)) {
      const d = districtOf((p.x0 + p.x1) >> 1, (p.y0 + p.y1) >> 1);
      if (d === 'tundikhel' || d === 'ratna' || d === 'swayambhu' || d === 'palace' || d === 'edge') { c.park(p, d === 'tundikhel' ? 0 : 0.06); continue; }
      if (d === 'thamel') {
        // guesthouses shoulder to shoulder, four to six storeys, flat roofs to run across
        c.lots(p, { min: 5, max: 8, alley: 0.45, alleyMat: Mat.Cobble }, lot => { if (rw(lot) < 3 || rh(lot) < 3) c.plaza(lot, Mat.Cobble); else if (rng.chance(0.7)) c.building(lot, rng.int(3, 5), pick(CONCRETE)); else sh.newariHouse(lot, rng.int(3, 4), { roof: 'flat' }); });
        continue;
      }
      if (d === 'asan' || d === 'durbar' || d === 'bhaktapur' || d === 'patan' || d === 'basantapur' || d === 'boudha') {
        // the old town: brick houses, narrow lanes, and now and then a small square with a shrine
        c.lots(p, { min: 4, max: 7, alley: d === 'durbar' ? 0.3 : 0.6, alleyMat: Mat.Brick }, lot => {
          if (rw(lot) < 3 || rh(lot) < 3) { c.plaza(lot, Mat.Brick); return; }
          n++;
          if (n % 11 === 0 && rw(lot) >= 4 && rh(lot) >= 4) { c.plaza(lot, Mat.Brick); sh.shrine((lot.x0 + lot.x1) >> 1, (lot.y0 + lot.y1) >> 1); return; }
          sh.newariHouse(lot, rng.int(3, 5));
        });
        continue;
      }
      if (d === 'marg' || d === 'newroad') {
        c.lots(p, { min: 6, max: 10, alley: 0.25, alleyMat: Mat.Plaza }, lot => { if (rw(lot) < 4 || rh(lot) < 4) c.plaza(lot); else if (rng.chance(0.25) && rw(lot) >= 7 && rh(lot) >= 7) c.tower(lot, 2, rng.int(6, 9), pick(GLASS)); else c.building(lot, rng.int(3, 6), pick(d === 'marg' ? GLASS : CONCRETE)); });
        continue;
      }
      if (d === 'teku') {
        c.lots(p, { min: 7, max: 11, alley: 0.3, alleyMat: Mat.Parking }, lot => { const t = rng.next(); if (rw(lot) < 5 || rh(lot) < 5) c.carpark(lot, 0.3); else if (t < 0.4) c.warehouse(lot, pick(PLAIN)); else if (t < 0.65) c.sheds(lot, pick(PLAIN)); else if (t < 0.9) c.containers(lot, Mat.Dirt); else c.carpark(lot, 0.4); });
        continue;
      }
      // Lazimpat and the west bank: houses in gardens
      c.lots(p, { min: 5, max: 8, alley: 0 }, lot => { if (rw(lot) < 4 || rh(lot) < 4 || rng.chance(0.3)) c.park(lot, 0.12); else c.house(lot, pick(PLAIN)); });
    }
    // no lane or yard is left walled in: a passage is cut through to it (never through a temple or a named place)
    const plain = (x: number, y: number) => w.bId[c.i2(x, y)] > 0 && !w.zones.some(zn => zn.type === 'place' && x >= zn.x0 && x <= zn.x1 && y >= zn.y0 && y <= zn.y1);
    c.openPockets(plain);
    c.kerbParking(0.07);

    // ---------------------------------------------------------------- names
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'district') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: LV - 1 });
    zone('Thamel', R(46, 0, 85, 45)); zone('Lazimpat', R(86, 0, 103, 45)); zone('Narayanhiti', R(104, 0, 151, 27)); zone('Durbar Marg', R(104, 28, 151, 71));
    zone('Asan', R(46, 46, 103, 99)); zone('Durbar Square', R(46, 100, 83, 123)); zone('Basantapur', R(46, 124, 81, 155)); zone('New Road', R(82, 100, 151, 143));
    zone('Ratna Park', R(104, 72, 151, 105)); zone('Teku', R(82, 144, 191, 155)); zone('Swayambhu', R(0, 46, 45, 90)); zone('Kalimati', R(0, 0, 45, 45)); zone('Kalimati', R(0, 91, 45, 155));
    zone('Boudha', R(152, 0, 191, 83)); zone('Bhaktapur', R(152, 84, 191, 143)); zone('Patan', R(0, 156, 191, 191));
    zone('Tundikhel', R(109, 106, 149, 122), 'neighbourhood'); zone('Indra Chowk', R(76, 84, 90, 96), 'neighbourhood'); zone('Taumadhi Square', R(154, 92, 180, 126), 'neighbourhood'); zone('Jhochhen', R(60, 135, 79, 148), 'neighbourhood');

    const map = c.finish({ spawns: 40, street: 54, roof: 36, high: 12, car: 14 }, extra);
    pl.finish(map);
    // A cell's edges are all of one kind, so a ladder set on a cell that already had a fence on
    // another side turns that fence into a stub of ladder that leads nowhere, and anybody who
    // walks into it starts to climb. Every side of a ladder cell that is not a ladder running
    // to the top of the wall beside it is taken away.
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
    // bollards across the way in to Boudha: nothing drives round the stupa
    for (const dx of [-1, 0, 1]) map.props.push({ type: PropT.Bollard, x: BX + 0.5 + dx, y: 80.5, z: G, h: 0 });
    // a tank in the Teku yards, and helicopters on pads
    map.parking.push({ x: 96.5, y: 148.5, z: G, h: 0, type: 11 });
    const pad = (cx: number, cy: number) => {
      for (let rad = 0; rad <= 10; rad++)
        for (let y = cy - rad; y <= cy + rad; y++)
          for (let x = cx - rad; x <= cx + rad; x++) {
            if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== rad) continue;
            let ok = true;
            for (let yy = y - 1; yy <= y + 1 && ok; yy++)
              for (let xx = x - 1; xx <= x + 1 && ok; xx++) {
                if (!w.inb(xx, yy) || w.shape[w.idx(xx, yy, G)] || w.shape[w.idx(xx, yy, G - 1)] !== Shape.Cube) ok = false;
                else { const m = w.mat[w.idx(xx, yy, G - 1)]; if (m === Mat.Water || m === Mat.Road) ok = false; if (w.edgeMask[w.idx(xx, yy, G)]) ok = false; if (w.ceiling(xx + 0.5, yy + 0.5, G) < 99) ok = false; }
              }
            if (!ok) continue;
            const px = x + 0.5, py = y + 0.5, near = (o: { x: number; y: number; z: number }, dd: number) => Math.abs(o.z - G) < 1 && Math.hypot(o.x - px, o.y - py) < dd;
            if (map.props.some(o => near(o, 2.6)) || map.parking.some(o => near(o, 4)) || map.spots.some(o => near(o, 2.2)) || map.spawns.some(o => near(o, 2.6))) continue;
            if (w.zones.some(zn => zn.type === 'place' && px > zn.x0 - 1.5 && px < zn.x1 + 2.5 && py > zn.y0 - 1.5 && py < zn.y1 + 2.5)) continue;
            map.parking.push({ x: px, y: py, z: G, h: -Math.PI / 2, type: 14 });
            return;
          }
    };
    pad(130, 114);   // Tundikhel
    pad(140, 22);    // the palace gardens
    pad(30, 110);    // the west bank
    tidy(map);
    void inset;
    return map;
  },
};
