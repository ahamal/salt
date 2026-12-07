// Marazul: a sunshine city on a bay, made the way crime games have always made their
// cities: take a real place, keep its shape and its character, shrink it to something that
// can be crossed in a minute, and rename everything.
//
// The real place is Miami. What is kept from it is geography and feel, not anybody's map of it:
//   - a long, thin barrier island with the ocean and a beach down its east side, a strip of
//     pastel hotels facing the sand, and apartment blocks behind them;
//   - a wide shallow bay behind the island, crossed by causeways that hop between small
//     man-made islands of expensive houses;
//   - a container port on an island of its own in the bay, bridged to the city;
//   - a mainland downtown of glass towers on the bay shore, with a river running out
//     through it and a bayfront promenade;
//   - an elevated expressway down the mainland's spine;
//   - a low, older quarter of small shops and houses inland, with a ballpark;
//   - a district of warehouses to the north, an airfield in the north-west corner,
//     leafy houses and a marina to the south, and a park island reached by one long causeway.
// Every street plan, building and name below is this game's own.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge } from '../src/sim/world';
import { City, Rect, inset } from '../src/map/city';
import type { Spot } from '../src/sim/mapgen';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const W = 192, H = 192, G = 3;

type District = 'deco' | 'beach' | 'point' | 'isles' | 'port' | 'key' | 'airfield' | 'muros' | 'vieja' | 'centro' | 'grove';
function districtOf(x: number, y: number): District {
  if (x >= 146) return y >= 166 ? 'point' : x >= 159 ? 'deco' : 'beach';
  if (x >= 96) return y >= 146 ? 'key' : y >= 96 && y <= 120 ? 'port' : 'isles';
  if (y < 56) return x < 52 ? 'airfield' : 'muros';
  if (y < 122) return x < 52 ? 'vieja' : 'centro';
  return 'grove';
}

// wall palettes (indices into the renderer's building colours; 11 and up are the pastels)
const PASTEL = [11, 12, 13, 14, 15, 16, 17], GLASS = [3, 6, 8, 13], RENDER = [0, 4, 14, 15, 17], BRICK = [2, 5, 7, 0], METAL = [3, 6, 1], VILLA = [17, 14, 11, 0];

export const marazul: Recipe = {
  id: 'marazul',
  title: 'Marazul',
  players: [4, 8],
  build: () => {
    const c = new City(W, H, 12, 1986, G);
    const { w, net, rng } = c;
    const extra: Spot[] = [];
    c.industrial = (x, y) => (x >= 96 && x < 146 && y >= 96 && y <= 120) || (x < 96 && y < 56 && x >= 52);

    // ---------------------------------------------------------------- terrain
    c.land(R(6, 6, 95, 185));                      // the mainland
    c.water(R(24, 86, 95, 90));                    // the river, running out to the bay
    c.land(R(146, 8, 168, 184));                   // Playa Larga, the barrier island
    c.land(R(169, 8, 177, 184), G, Mat.Sand);      // its beach, facing the ocean
    c.land(R(104, 18, 113, 31));                   // Laguna Isles, on the north causeway
    c.land(R(124, 18, 133, 31));
    c.land(R(114, 46, 130, 60));                   // Estrella Isle
    c.land(R(100, 98, 140, 118), G, Mat.Parking);  // Puerto Nuevo, the port
    c.land(R(104, 148, 136, 182), G, Mat.Grass);   // Cayo Verde
    for (const r of [R(104, 180, 136, 182), R(134, 148, 136, 182)]) c.paint(r, Mat.Sand);
    for (const r of [R(6, 6, 7, 185), R(6, 184, 95, 185), R(6, 6, 95, 7)]) c.paint(r, Mat.Sand);

    // ---------------------------------------------------------------- roads
    // the mainland grid: avenues
    net.road('avenue', 84, 8, 88, 183);            // Bay Boulevard, along the shore
    net.road('avenue', 28, 56, 32, 183);           // Calle Vieja Avenue
    net.road('avenue', 8, 8, 88, 12);              // Northfield Road
    net.road('avenue', 8, 56, 88, 60);             // Flagstaff Avenue
    net.road('avenue', 8, 120, 88, 124);           // Arboleda Avenue
    // causeways (each carries on across the mainland as an ordinary street or avenue)
    net.road('street', 68, 24, 158, 25);           // Laguna Causeway, by way of the two isles
    net.road('avenue', 28, 70, 167, 74);           // the Gran Causeway, the main way to the beach
    net.road('street', 84, 106, 138, 107);         // Port Bridge
    net.road('street', 8, 160, 131, 161);          // Cayo Causeway
    // mainland streets
    net.road('street', 8, 8, 9, 183);
    net.road('street', 68, 8, 69, 183);
    net.road('street', 68, 40, 88, 41);
    net.road('street', 8, 80, 88, 81);             // north bank of the river
    net.road('street', 8, 94, 88, 95);             // south bank
    net.road('street', 8, 106, 83, 107);
    net.road('street', 8, 140, 88, 141);
    net.road('street', 8, 182, 88, 183);
    net.road('street', 46, 124, 47, 183);
    // the elevated expressway down the spine, with a ramp at each end
    net.road('street', 52, 8, 57, 13, { dir: 2 });
    net.ramp('expressway', 52, 14, 57, 19, 2, G);
    net.road('expressway', 52, 20, 57, 162, { z: G + 3 });
    net.ramp('expressway', 52, 163, 57, 168, 0, G);
    net.road('street', 52, 169, 57, 183, { dir: 2 });
    net.rails(52, 20, 57, 162, G + 3, Edge.Rail);
    // Playa Larga: three roads the length of the island and a ladder of cross streets
    net.road('avenue', 154, 10, 158, 182);         // Coral Avenue
    net.road('street', 166, 10, 167, 182);         // Marea Drive, along the beach
    net.road('street', 147, 10, 148, 182);         // Bayshore
    for (const y of [10, 40, 56, 88, 106, 124, 142, 160, 181]) net.road('street', 147, y, 167, y + 1);
    // the isles (Laguna's houses are reached on foot from the causeway)
    net.road('service', 120, 58, 121, 74);         // Estrella's one bridge
    net.road('service', 116, 48, 128, 49);
    net.road('service', 116, 57, 128, 58);
    net.road('service', 116, 48, 117, 58);
    net.road('service', 127, 48, 128, 58);
    // the port
    net.road('service', 102, 100, 138, 101);
    net.road('service', 102, 115, 138, 116);
    net.road('service', 102, 100, 103, 116);
    net.road('service', 137, 100, 138, 116);
    // Cayo Verde
    net.road('service', 108, 152, 131, 153);
    net.road('service', 108, 176, 131, 177);
    net.road('service', 108, 152, 109, 177);
    net.road('service', 130, 152, 131, 177);
    // rails on everything that crosses water (a fast car still goes through them)
    for (const [x0, x1] of [[96, 103], [114, 123], [134, 145]]) net.rails(x0, 24, x1, 25, G, Edge.Rail);
    net.rails(96, 70, 145, 74, G, Edge.Rail);
    net.rails(96, 106, 99, 107, G, Edge.Rail);
    net.rails(96, 160, 103, 161, G, Edge.Rail);
    net.rails(120, 61, 121, 69, G, Edge.Rail);
    for (const [x0, x1] of [[8, 9], [28, 32], [68, 69], [84, 88]]) net.rails(x0, 86, x1, 90, G, Edge.Rail);
    c.afterRoads(1);

    // ---------------------------------------------------------------- the airfield (Northfield)
    {
      c.walk(R(11, 15, 50, 54), Mat.Grass);
      c.walk(R(12, 16, 49, 29), Mat.Parking);            // the apron
      c.walk(R(12, 36, 49, 43), Mat.Road);               // the runway
      for (let x = 14; x <= 47; x += 4) c.walk(R(x, 39, x + 1, 40), Mat.Plaza); // centre-line dashes
      c.warehouse(R(14, 17, 25, 27), 6, 'Hangar One');
      c.warehouse(R(28, 17, 39, 27), 3, 'Hangar Two');
      // control tower
      const id = c.newId();
      for (let y = 18; y <= 20; y++) for (let x = 44; x <= 46; x++) { for (let l = G; l < G + 6; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 8); w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3; }
      c.ladder(43, 19, 1);
      extra.push({ x: 45.5, y: 19.5, z: G + 6, cat: 'high' });
      // a kicker at the end of the runway, for the sake of it
      c.kicker(47, 39, 1, 2);
    }

    // ---------------------------------------------------------------- landmarks
    // Centro: the Faro, tallest thing in town, on its plaza by the bay
    c.plaza(R(71, 62, 82, 68));
    c.tower(R(72, 97, 82, 104), 3, 9, 13);
    c.plaza(R(60, 97, 66, 104));
    // the bayfront promenade the whole length of the mainland shore, with palms
    c.walk(R(90, 8, 95, 85), Mat.Plaza); c.walk(R(90, 91, 95, 183), Mat.Plaza);
    for (let y = 10; y <= 180; y += 3) if (y < 84 || y > 92) { if (Math.abs(y - 72) > 4 && Math.abs(y - 24.5) > 2 && Math.abs(y - 106.5) > 2 && Math.abs(y - 160.5) > 2) c.tree(94, y); }
    // riverside walks, and stunt ramps over the river with a clear run-up each
    c.walk(R(34, 83, 50, 85), Mat.Cobble); c.walk(R(34, 91, 50, 93), Mat.Cobble);
    c.walk(R(40, 82, 41, 84), Mat.Alley); c.kicker(40, 84, 2, 2);       // southwards over the water
    c.walk(R(72, 91, 73, 93), Mat.Alley); c.kicker(72, 91, 0, 2);       // and back north, further down
    // Calle Vieja: the ballpark (a ring of stands round a pitch)
    {
      const bowl = R(11, 97, 25, 104);
      c.walk(bowl, Mat.Grass);
      const id = c.newId(), id2 = c.newId();
      for (let y = bowl.y0; y <= bowl.y1; y++)
        for (let x = bowl.x0; x <= bowl.x1; x++) {
          const ring = Math.min(x - bowl.x0, bowl.x1 - x, y - bowl.y0, bowl.y1 - y);
          const gate = Math.abs(x - 18) < 1.5;
          if (ring > 1 || gate) continue;
          for (let l = G; l < G + (ring === 0 ? 2 : 1); l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 15);
          w.bId[c.i2(x, y)] = ring === 0 ? id : id2; c.use[c.i2(x, y)] = 3;
        }
      for (const [x, y, d] of [[13, 100, 3], [23, 101, 1]] as const) w.set(x, y, G, Shape.StairN + d, Mat.Stairs);
    }
    // and its square, where the old men play dominoes
    c.plaza(R(34, 62, 44, 68), Mat.Cobble);
    // Puerto Nuevo: the terminal shed and two cranes on the quay
    c.warehouse(R(106, 103, 119, 113), 6, 'Terminal');
    for (const x of [124, 131]) { const id = c.newId(); for (let xx = x; xx <= x + 1; xx++) for (let y = 103; y <= 104; y++) { for (let l = G; l < G + 6; l++) w.set(xx, y, l, Shape.Cube, Mat.Container, 5); w.bId[c.i2(xx, y)] = id; c.use[c.i2(xx, y)] = 3; } }
    // Playa Larga: the beach itself, lifeguard huts along it, and a pier at the south end
    c.walk(R(169, 8, 177, 184), Mat.Sand);
    for (let y = 20; y <= 160; y += 20) {
      const id = c.newId();
      for (let yy = y; yy <= y + 1; yy++) for (let x = 172; x <= 173; x++) { w.set(x, yy, G, Shape.Slab, Mat.Container, (y / 20) % 6); w.bId[c.i2(x, yy)] = id; c.use[c.i2(x, yy)] = 3; }
    }
    c.walk(R(160, 170, 163, 190), Mat.Wood, G);
    for (let y = 185; y <= 190; y++) { w.setEdge(160, y, G, 3, Edge.Rail); w.setEdge(163, y, G, 1, Edge.Rail); }
    c.kicker(161, 188, 2, 2); // off the end of the pier
    // the point: a park at the island's southern tip
    c.park(R(149, 168, 153, 179), 0.1); c.park(R(165, 168, 168, 179), 0.1);
    // Cayo Verde: a bandshell on the lawn
    for (let y = 164; y <= 167; y++) for (let x = 118; x <= 122; x++) { w.set(x, y, G, Shape.Slab, Mat.Wood); c.use[c.i2(x, y)] = 3; }

    // ---------------------------------------------------------------- fill the districts
    const pick = <T,>(a: T[]) => a[rng.int(0, a.length - 1)];
    for (const p of c.parcels(3)) {
      const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
      const d = districtOf(cx, cy);
      if (d === 'airfield' || d === 'point') { c.park(p, 0.04); continue; }
      if (d === 'key') { c.park(p, 0.09); continue; }
      if (d === 'deco') {
        // the strip: low pastel hotels shoulder to shoulder, the odd pool terrace between them
        c.lots(p, { min: 5, max: 8, alley: 0.25, alleyMat: Mat.Plaza }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 3 || lot.y1 - lot.y0 < 3;
          if (small) c.plaza(lot);
          else if (t < 0.78) c.building(lot, rng.int(2, 4), pick(PASTEL), { yard: Mat.Plaza });
          else if (t < 0.9) c.plaza(lot);
          else c.carpark(lot, 0.6);
        });
      } else if (d === 'beach') {
        // behind the strip: apartment blocks, car parks, the odd taller slab
        c.lots(p, { min: 5, max: 9, alley: 0.3, alleyMat: Mat.Alley }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 4 || lh < 4) { c.plaza(lot); return; }
          if (t < 0.5) c.building(lot, rng.int(2, 3), pick(RENDER), { yard: Mat.Alley });
          else if (t < 0.65 && lw >= 5 && lh >= 5) { c.plaza(lot); c.building(inset(lot, 1), rng.int(4, 6), pick(PASTEL), { access: 'none' }); }
          else if (t < 0.82) c.carpark(lot, 0.55);
          else if (t < 0.92) c.park(lot, 0.1);
          else c.plaza(lot);
        });
      } else if (d === 'isles') {
        // the bay islands: big houses in walled gardens, and nothing else
        c.lots(p, { min: 5, max: 8, alley: 0 }, lot => {
          const small = lot.x1 - lot.x0 < 4 || lot.y1 - lot.y0 < 4;
          if (small) c.park(lot, 0.15); else c.house(lot, pick(VILLA));
        });
      } else if (d === 'port') {
        c.lots(p, { min: 8, max: 14, alley: 0.25, alleyMat: Mat.Parking }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 5 || lh < 5) { c.plaza(lot, Mat.Parking); return; }
          if (t < 0.7) c.containers(lot, Mat.Parking);
          else if (t < 0.85) c.sheds(lot, pick(METAL));
          else c.carpark(lot, 0.3);
        });
      } else if (d === 'centro') {
        c.lots(p, { min: 8, max: 13, alley: 0 }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 5 || lh < 5) { c.plaza(lot); return; }
          if (t < 0.4 && lw >= 8 && lh >= 8) { c.plaza(lot); c.tower(inset(lot, 1), rng.int(2, 3), rng.int(5, 8), pick(GLASS)); }
          else if (t < 0.7) { c.plaza(lot); c.building(inset(lot, 1), rng.int(3, 4), pick(GLASS), { yard: Mat.Plaza }); }
          else if (t < 0.82) c.plaza(lot);
          else if (lw >= 14 && lh >= 8 && t < 0.92) c.deckPark(lot);
          else c.carpark(lot, 0.6);
        });
      } else if (d === 'vieja') {
        // the old quarter: small shops and houses close together, yards and little squares
        c.lots(p, { min: 4, max: 7, alley: 0.5, alleyMat: Mat.Cobble }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 3 || lot.y1 - lot.y0 < 3;
          if (small) c.plaza(lot, Mat.Cobble);
          else if (t < 0.62) c.building(lot, rng.int(1, 2), pick(RENDER), { yard: Mat.Cobble });
          else if (t < 0.76) c.market(lot);
          else if (t < 0.86) c.house(lot, pick(RENDER));
          else if (t < 0.94) c.plaza(lot, Mat.Cobble);
          else c.park(lot, 0.12);
        });
      } else if (d === 'muros') {
        // the warehouse district: long low sheds, yards, the odd brick block
        c.lots(p, { min: 8, max: 14, alley: 0.3, alleyMat: Mat.Alley }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 5 || lh < 5) { c.plaza(lot, Mat.Alley); return; }
          if (t < 0.3 && lw >= 9 && lh >= 7) c.warehouse(lot, pick(METAL));
          else if (t < 0.6) c.building(lot, rng.int(1, 2), pick(BRICK), { yard: Mat.Alley });
          else if (t < 0.75) c.sheds(lot, pick(BRICK));
          else if (t < 0.9) c.carpark(lot, 0.4);
          else c.containers(lot, Mat.Alley);
        });
      } else {
        // Arboleda: leafy houses, with parks between them
        c.lots(p, { min: 6, max: 9, alley: 0 }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 4 || lot.y1 - lot.y0 < 4;
          if (small) c.park(lot, 0.18);
          else if (t < 0.66) c.house(lot, pick(VILLA));
          else if (t < 0.88) c.park(lot, 0.16);
          else c.building(lot, rng.int(1, 2), pick(RENDER), { yard: Mat.Grass });
        });
      }
    }

    c.kerbParking(0.08);

    // ---------------------------------------------------------------- zones
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'district') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: 11 });
    zone('Northfield', R(0, 0, 51, 55));
    zone('Los Muros', R(52, 0, 95, 55));
    zone('Calle Vieja', R(0, 56, 51, 121));
    zone('Centro', R(52, 56, 95, 121));
    zone('Arboleda', R(0, 122, 95, 191));
    zone('Laguna Isles', R(96, 0, 145, 38));
    zone('Estrella Isle', R(96, 39, 145, 95));
    zone('Puerto Nuevo', R(96, 96, 145, 121));
    zone('Cayo Verde', R(96, 122, 145, 191));
    zone('Playa Larga', R(146, 0, 191, 191));
    zone('Deco Mile', R(159, 30, 168, 150), 'neighbourhood');
    zone('The Point', R(146, 166, 177, 184), 'neighbourhood');
    zone('Bayfront', R(89, 56, 95, 121), 'neighbourhood');

    const map = c.finish({ spawns: 40, street: 54, roof: 36, high: 12, car: 14 }, extra);
    // a tank on the airfield apron, sports cars on the strip
    map.parking.push({ x: 43.5, y: 25.5, z: G, h: 0, type: 11 });
    map.parking.push({ x: 165.5, y: 66.5, z: G, h: Math.PI / 2, type: 3 });
    // Helicopters, each on a pad: a clear, level three-by-three of open ground near the place named.
    const pad = (cx: number, cy: number) => {
      for (let rad = 0; rad <= 14; rad++)
        for (let y = cy - rad; y <= cy + rad; y++)
          for (let x = cx - rad; x <= cx + rad; x++) {
            if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== rad) continue;
            let ok = true;
            for (let yy = y - 1; yy <= y + 1 && ok; yy++)
              for (let xx = x - 1; xx <= x + 1 && ok; xx++) {
                if (!w.inb(xx, yy) || w.laneDir[w.i2(xx, yy)] >= 0 || w.shape[w.idx(xx, yy, G)] || w.shape[w.idx(xx, yy, G - 1)] !== Shape.Cube) ok = false;
                else { const m = w.mat[w.idx(xx, yy, G - 1)]; if (m === Mat.Water || m === Mat.Road) ok = false; if (w.edgeMask[w.idx(xx, yy, G)]) ok = false; if (w.ceiling(xx + 0.5, yy + 0.5, G) < 99) ok = false; }
              }
            if (!ok) continue;
            const px = x + 0.5, py = y + 0.5, near = (o: { x: number; y: number; z: number }, d: number) => Math.abs(o.z - G) < 1 && Math.hypot(o.x - px, o.y - py) < d;
            if (map.props.some(o => near(o, 2.6)) || map.parking.some(o => near(o, 4)) || map.spots.some(o => near(o, 2.2)) || map.spawns.some(o => near(o, 2.6))) continue;
            map.parking.push({ x: px, y: py, z: G, h: -Math.PI / 2, type: 14 });
            return;
          }
    };
    pad(20, 32);    // Northfield, beside the runway
    pad(92, 100);   // Bayfront, in Centro
    pad(122, 53);   // Estrella Isle
    pad(120, 170);  // Cayo Verde
    pad(151, 174);  // The Point
    return map;
  },
};
