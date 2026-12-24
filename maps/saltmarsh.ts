// Saltmarsh: a port city on a river mouth. Coast, roads and landmarks are laid
// out by hand; the land between them is filled by one rule per district.
// See docs/archive/PHASE2_CITY_SPEC.md section 5 and docs/archive/NEXT_STEPS.md section 5.
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge } from '../src/sim/world';
import { City, Rect, inset } from '../src/map/city';
import type { Spot } from '../src/sim/gamemap';
import { Places, moor } from '../src/map/places';
import { tidy } from '../src/map/tidy';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const W = 192, H = 192, G = 3;

type District = 'heights' | 'oldtown' | 'glass' | 'market' | 'commons' | 'docks' | 'boardwalk';
function districtOf(x: number, y: number): District {
  if (y >= 108) return x >= 129 ? 'boardwalk' : 'docks';
  if (x < 65) return 'heights';
  if (x >= 129) return 'glass';
  if (y < 46) return 'oldtown';
  return x < 91 ? 'market' : 'commons';
}

// wall palettes (indices into the renderer's building colours)
const BRICK = [2, 5, 7, 0], GLASS = [3, 6, 8], TIMBER = [4, 10, 1], RENDER = [0, 4, 8, 10], METAL = [3, 6, 1];

export const saltmarsh: Recipe = {
  id: 'saltmarsh',
  title: 'Old Saltmarsh',
  status: 'archive',
  about: 'The first Saltmarsh, large and laid out by rule. Several tests still run on it; to be deleted when they are moved.',
  players: [4, 8],
  build: () => {
    const c = new City(W, H, 12, 2027, G);
    const { w, net, rng } = c;
    const extra: Spot[] = [];
    c.industrial = (x, y) => y >= 108 && x < 129;

    // ---------------------------------------------------------------- terrain
    c.land(R(6, 6, 185, 95));            // north bank
    c.land(R(6, 108, 185, 158));         // south bank
    c.land(R(18, 166, 45, 182), G, Mat.Dirt); // Gull Island
    c.land(R(6, 6, 57, 42), G + 1);      // the Heights terrace, one level up
    for (const r of [R(6, 6, 7, 95), R(6, 6, 185, 7), R(184, 6, 185, 158), R(6, 157, 185, 158)]) c.paint(r, Mat.Sand);
    // canal with a sunken towpath on each side
    c.water(R(76, 48, 79, 95));
    c.walk(R(75, 48, 75, 95), Mat.Cobble, G - 1);
    c.walk(R(80, 48, 80, 95), Mat.Cobble, G - 1);

    // ---------------------------------------------------------------- roads
    // avenues
    net.road('avenue', 60, 8, 64, 156);     // Hill Road and West Bridge
    net.road('avenue', 124, 8, 128, 156);   // Exchange Avenue and Iron Bridge
    net.road('avenue', 60, 8, 181, 12);     // North Avenue
    net.road('avenue', 8, 90, 181, 94);     // Riverside
    net.road('avenue', 8, 110, 181, 114);   // South Avenue
    // cross-town streets
    net.road('street', 60, 28, 181, 29);
    net.road('street', 8, 46, 181, 47);
    net.road('street', 8, 68, 181, 69);     // crosses the canal and runs under the Mound
    // north-south streets
    net.road('street', 82, 8, 83, 47);
    net.road('street', 102, 8, 103, 47);
    net.road('street', 90, 46, 91, 94);
    net.road('street', 150, 8, 151, 94);
    net.road('street', 180, 8, 181, 156);   // Shore Road and its bridge
    net.road('street', 8, 46, 9, 94);
    net.road('street', 30, 45, 31, 94);
    net.road('street', 8, 110, 9, 156);
    // the Heights terrace: a loop, a spine, and two ramps down
    const T = G + 1;
    net.road('street', 12, 12, 13, 39, { z: T, piers: 0 });
    net.road('street', 50, 12, 51, 39, { z: T, piers: 0 });
    net.road('street', 12, 12, 51, 13, { z: T, piers: 0 });
    net.road('street', 12, 38, 51, 39, { z: T, piers: 0 });
    net.road('street', 12, 28, 57, 29, { z: T, piers: 0 });
    net.road('street', 30, 38, 31, 42, { z: T, piers: 0 });
    net.ramp('street', 58, 28, 59, 29, 3, G);
    net.ramp('street', 30, 43, 31, 44, 0, G);
    // south bank
    net.road('street', 8, 134, 146, 135);
    net.road('street', 8, 155, 181, 156);
    net.road('street', 30, 110, 31, 156);   // Dock Road
    net.road('service', 30, 157, 31, 169);  // the causeway: no through traffic
    net.roundabout(146, 130, 154, 138);
    net.road('street', 150, 110, 151, 130);
    net.road('street', 154, 134, 181, 135);
    net.road('street', 150, 138, 151, 156);
    // Gull Island loop
    net.road('service', 20, 168, 43, 169);
    net.road('service', 20, 180, 43, 181);
    net.road('service', 20, 168, 21, 181);
    net.road('service', 42, 168, 43, 181);
    // elevated expressway down the east side, with a ramp at each end
    net.road('street', 172, 8, 177, 13, { dir: 2 });
    net.ramp('expressway', 172, 14, 177, 19, 2, G);
    net.road('expressway', 172, 20, 177, 144, { z: G + 3 });
    net.ramp('expressway', 172, 145, 177, 150, 0, G);
    net.road('street', 172, 151, 177, 156, { dir: 2 });
    net.rails(172, 20, 177, 144, G + 3, Edge.Rail);
    // bridge rails (fast cars can still go through them)
    for (const [x0, x1] of [[60, 64], [124, 128], [180, 181]]) net.rails(x0, 96, x1, 107, G, Edge.Rail);
    net.rails(30, 157, 31, 165, G, Edge.Rail);
    c.afterRoads(1);

    // footbridge over the river and the pier
    c.walk(R(108, 95, 109, 109), Mat.Wood, G);
    for (let y = 96; y <= 107; y++) { w.setEdge(108, y, G, 3, Edge.Rail); w.setEdge(109, y, G, 1, Edge.Rail); }
    c.walk(R(160, 157, 165, 186), Mat.Wood, G);
    for (let y = 159; y <= 186; y++) { w.setEdge(160, y, G, 3, Edge.Rail); w.setEdge(165, y, G, 1, Edge.Rail); }
    c.kicker(162, 184, 2, 2); // off the end of the pier

    // ---------------------------------------------------------------- the Commons
    {
      const park = R(93, 49, 122, 88);
      c.walk(park, Mat.Grass);
      c.walk(R(106, 49, 107, 66), Mat.Plaza); c.walk(R(106, 71, 107, 88), Mat.Plaza);
      c.walk(R(93, 58, 122, 59), Mat.Plaza); c.walk(R(93, 80, 122, 81), Mat.Plaza);
      for (let y = 50; y <= 87; y++)
        for (let x = 94; x <= 121; x++) {
          const onPath = x === 106 || x === 107 || y === 58 || y === 59 || y === 80 || y === 81 || (y >= 66 && y <= 71);
          const mound = x >= 98 && x <= 117 && y >= 60 && y <= 77;
          if (!onPath && !mound && rng.chance(0.05)) c.tree(x, y);
        }
      // the Mound: a two-tier grass hill with the cross-town street tunnelling through it
      for (let y = 62; y <= 75; y++)
        for (let x = 100; x <= 115; x++) {
          const tunnel = y === 68 || y === 69;
          const footway = y === 67 || y === 70; // pavement beside the road becomes the tunnel wall
          const inner = x >= 103 && x <= 112 && y >= 64 && y <= 73;
          if (tunnel) { w.set(x, y, G + 1, Shape.Cube, Mat.Grass); continue; }
          w.set(x, y, G, Shape.Cube, Mat.Grass);
          if (inner || footway) w.set(x, y, G + 1, Shape.Cube, Mat.Grass);
          c.use[c.i2(x, y)] = 3;
          w.bId[c.i2(x, y)] = 60000;
        }
      for (const y of [63, 74]) { w.set(99, y, G, Shape.StairE, Mat.Stairs); w.set(116, y, G, Shape.StairW, Mat.Stairs); }
      for (const y of [65, 72]) { w.set(102, y, G + 1, Shape.StairE, Mat.Stairs); w.set(113, y, G + 1, Shape.StairW, Mat.Stairs); }
      w.zones.push({ type: 'interior', name: 'Commons Tunnel', x0: 100, y0: 68, x1: 115, y1: 69, l0: G, l1: G + 1, params: { radius: 8 } });
      extra.push({ x: 107.5, y: 65.5, z: G + 2, cat: 'high' });
      // bandstand
      for (let y = 52; y <= 55; y++) for (let x = 114; x <= 117; x++) { w.set(x, y, G, Shape.Slab, Mat.Wood); c.use[c.i2(x, y)] = 3; }
    }

    // ---------------------------------------------------------------- landmarks
    // Old Town: clock tower on its square
    c.plaza(R(108, 16, 119, 25), Mat.Cobble);
    { const id = c.newId(); for (let y = 19; y <= 22; y++) for (let x = 112; x <= 115; x++) { for (let l = G; l < G + 7; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 7); w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3; } }
    // Glass Row: the Needle on Exchange Plaza
    c.plaza(R(132, 50, 147, 65));
    c.tower(R(134, 52, 145, 63), 3, 9, 3);
    // Market Quarter: the hall beside the canal
    c.warehouse(R(67, 50, 73, 65), 4, 'Market Hall');
    // Docklands: the big shed and the twin cranes
    c.warehouse(R(36, 138, 57, 151), 6, 'The Shed');
    for (const y of [118, 126]) { const id = c.newId(); for (let yy = y; yy <= y + 1; yy++) for (let x = 12; x <= 13; x++) { for (let l = G; l < G + 6; l++) w.set(x, yy, l, Shape.Cube, Mat.Container, 5); w.bId[c.i2(x, yy)] = id; c.use[c.i2(x, yy)] = 3; } }
    // Boardwalk: the Bowl (a ring of stands round a pitch) and the wheel
    {
      const bowl = R(132, 118, 145, 129);
      c.walk(bowl, Mat.Grass);
      const id = c.newId(), id2 = c.newId();
      for (let y = bowl.y0; y <= bowl.y1; y++)
        for (let x = bowl.x0; x <= bowl.x1; x++) {
          const ring = Math.min(x - bowl.x0, bowl.x1 - x, y - bowl.y0, bowl.y1 - y);
          const gate = Math.abs(x - 138.5) < 1 || Math.abs(y - 123.5) < 1;
          if (ring > 1 || gate) continue;
          const hgt = ring === 0 ? 2 : 1;
          for (let l = G; l < G + hgt; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 9);
          w.bId[c.i2(x, y)] = ring === 0 ? id : id2;
          c.use[c.i2(x, y)] = 3;
        }
      // steps from the pitch up onto the lower stand
      for (const [x, y, d] of [[134, 121, 3], [143, 126, 1], [136, 120, 0], [141, 127, 2]] as const) w.set(x, y, G, Shape.StairN + d, Mat.Stairs);
      const wid = c.newId();
      for (let y = 140; y <= 148; y++) { for (let l = G; l < G + 7; l++) w.set(170, y, l, Shape.Cube, Mat.Container, 3); w.bId[c.i2(170, y)] = wid; c.use[c.i2(170, y)] = 3; }
    }
    // the Heights: lookout square on the bluff, above Old Town
    c.plaza(R(52, 14, 57, 27), Mat.Cobble);
    for (let y = 14; y <= 27; y++) w.setEdge(57, y, T, 1, Edge.Rail);
    // stair streets down the terrace wall (the wall faces east at x=58 and south at y=43)
    for (const y of [16, 22, 34, 40]) c.stair(58, y, 3, G);
    for (const x of [14, 22, 40, 48, 54]) c.stair(x, 43, 0, G);

    // stunt ramps over the canal, each with a clear run-up (placed before the districts are filled)
    c.walk(R(66, 86, 72, 87), Mat.Alley); c.walk(R(81, 86, 89, 87), Mat.Alley);
    c.kicker(73, 86, 1, 2);   // from the Market side, eastwards over the water
    c.walk(R(83, 52, 89, 53), Mat.Alley); c.walk(R(66, 52, 74, 53), Mat.Alley);
    c.kicker(82, 52, 3, 2);   // and back the other way further up

    // ---------------------------------------------------------------- places (docs/archive/CITY_LIFE.md part 3.4)
    // each fronts the avenue to its north, and is set down before the districts are filled round it
    const pl = new Places(c);
    pl.police(R(130, 14, 141, 21), 0, 'Glass Row Police');
    pl.hospital(R(85, 14, 100, 20), 0, 'Old Town Infirmary');
    pl.fire(R(33, 116, 40, 122), 0, 'Docklands Fire Station');
    pl.bodyShop(R(43, 116, 50, 122), 0, 'Dockside Body Shop');
    pl.gas(R(155, 116, 161, 121), 0, 'Boardwalk Gas');

    // ---------------------------------------------------------------- fill the districts
    const pick = <T,>(a: T[]) => a[rng.int(0, a.length - 1)];
    for (const p of c.parcels(3)) {
      const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
      const d = districtOf(cx, cy);
      const island = cy > 160;
      if (d === 'commons') { c.park(p); continue; }
      if (d === 'oldtown') {
        c.lots(p, { min: 5, max: 9, alley: 0.5, alleyMat: Mat.Cobble }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 3 || lot.y1 - lot.y0 < 3;
          if (small) c.plaza(lot, Mat.Cobble);
          else if (t < 0.8) { const s = rng.next(); c.building(lot, s < 0.35 ? 2 : s < 0.75 ? 3 : 4, pick(BRICK), { yard: Mat.Cobble }); }
          else if (t < 0.88) c.plaza(lot, Mat.Cobble);
          else if (t < 0.94) c.carpark(lot);
          else c.park(lot, 0.1);
        });
      } else if (d === 'glass') {
        c.lots(p, { min: 9, max: 15, alley: 0 }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 5 || lh < 5) { c.plaza(lot); return; }
          if (t < 0.3 && lw >= 9 && lh >= 9) { c.plaza(lot); c.tower(inset(lot, 1), rng.int(2, 3), rng.int(5, 6), pick(GLASS)); }
          else if (t < 0.65) { c.plaza(lot); c.building(inset(lot, 1), rng.int(3, 4), pick(GLASS), { yard: Mat.Plaza }); }
          else if (t < 0.8) c.plaza(lot);
          else if (lw >= 14 && lh >= 8 && t < 0.92) c.deckPark(lot);
          else c.carpark(lot, 0.6);
        });
      } else if (d === 'market') {
        c.lots(p, { min: 4, max: 7, alley: 0.6, alleyMat: Mat.Cobble }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 3 || lot.y1 - lot.y0 < 3;
          if (small) c.plaza(lot, Mat.Cobble);
          else if (t < 0.55) c.building(lot, rng.int(1, 3), pick(TIMBER), { yard: Mat.Cobble });
          else if (t < 0.78) c.market(lot);
          else if (t < 0.9) c.sheds(lot, pick(TIMBER));
          else c.park(lot, 0.1);
        });
      } else if (d === 'heights') {
        c.lots(p, { min: 6, max: 9, alley: 0 }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 4 || lot.y1 - lot.y0 < 4;
          if (small) c.park(lot, 0.15);
          else if (t < 0.7) c.house(lot, pick(RENDER));
          else if (t < 0.85) c.park(lot, 0.12);
          else if (t < 0.93) c.sheds(lot, pick(RENDER));
          else c.building(lot, rng.int(1, 2), pick(RENDER), { yard: Mat.Grass });
        });
      } else if (d === 'docks') {
        c.lots(p, { min: 9, max: island ? 12 : 18, alley: 0.25, alleyMat: Mat.Parking }, lot => {
          const t = rng.next();
          const lw = lot.x1 - lot.x0 + 1, lh = lot.y1 - lot.y0 + 1;
          if (lw < 5 || lh < 5) { c.plaza(lot, Mat.Parking); return; }
          if (t < 0.3 && lw >= 9 && lh >= 7) c.warehouse(lot, pick(METAL));
          else if (t < 0.65) c.containers(lot, island ? Mat.Dirt : Mat.Parking);
          else if (t < 0.78) c.sheds(lot, pick(METAL));
          else if (t < 0.92) c.carpark(lot, 0.35);
          else c.building(lot, rng.int(1, 2), pick(METAL), { yard: Mat.Parking });
        });
      } else {
        c.lots(p, { min: 6, max: 10, alley: 0.2, alleyMat: Mat.Wood }, lot => {
          const t = rng.next();
          const small = lot.x1 - lot.x0 < 3 || lot.y1 - lot.y0 < 3;
          if (small) c.plaza(lot, Mat.Wood);
          else if (t < 0.45) c.building(lot, rng.int(1, 2), pick(TIMBER), { yard: Mat.Wood });
          else if (t < 0.62) c.plaza(lot, Mat.Wood);
          else if (t < 0.78) c.park(lot, 0.08);
          else if (t < 0.9) c.carpark(lot, 0.6);
          else c.market(lot);
        });
      }
    }

    // Towpath steps up to the street, either side of the canal, cut into the street-level cell
    // beside the towpath so their foot meets the towpath and their head the street. (Set on the
    // towpath itself they rose from the water, and walkers along it met them side on: each
    // stretch between them was a dead end.) Cut once the districts are filled, so as not to
    // change how the lots are laid out, at the nearest row where the street side is open.
    {
      const open = (x: number, y: number) => w.topLevel(x, y) === G - 1 && w.getShape(x, y, G - 1) === Shape.Cube && c.use[c.i2(x, y)] !== 3;
      for (const y0 of [49, 65, 72, 88]) for (const [x, beyond, dir] of [[74, 73, 3], [81, 82, 1]] as const) {
        for (const dy of [0, 1, -1, 2, -2, 3, -3]) { const y = y0 + dy; if (open(x, y) && open(beyond, y)) { c.stair(x, y, dir, G - 1); break; } }
      }
    }
    c.kerbParking(0.085);

    // ---------------------------------------------------------------- zones
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'district') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: 11 });
    zone('The Heights', R(0, 0, 64, 107));
    zone('Old Town', R(65, 0, 128, 45));
    zone('Market Quarter', R(65, 46, 91, 107));
    zone('The Commons', R(92, 46, 128, 107));
    zone('Glass Row', R(129, 0, 191, 107));
    zone('Docklands', R(0, 108, 128, 160));
    zone('Gull Island', R(0, 161, 128, 191));
    zone('Boardwalk', R(129, 108, 191, 191));
    zone('Bluff Top', R(6, 6, 57, 42), 'neighbourhood');
    zone('Clockgate', R(104, 13, 123, 27), 'neighbourhood');
    zone('Exchange Plaza', R(129, 48, 149, 67), 'neighbourhood');
    zone('Cutside', R(72, 48, 83, 95), 'neighbourhood');
    zone('The Mound', R(98, 60, 117, 77), 'neighbourhood');
    zone('The Shed', R(34, 136, 59, 153), 'neighbourhood');
    zone('The Bowl', R(130, 116, 147, 131), 'neighbourhood');
    zone('Funfair Pier', R(158, 157, 167, 187), 'neighbourhood');

    const map = c.finish({ spawns: 40, street: 54, roof: 36, high: 12, car: 14 }, extra);
    pl.finish(map);
    // Special vehicles, each on a clear, level three-by-three of open ground found near the
    // place named, so that whatever the district fill put there is not parked on or in.
    const pad = (cx: number, cy: number, type = 14, h = -Math.PI / 2) => {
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
            // not inside a place (a skate park, a school yard): it has its own layout
            if (w.zones.some(zn => zn.type === 'place' && zn.params && zn.params.kind !== 'golf' && px > zn.x0 - 1.5 && px < zn.x1 + 2.5 && py > zn.y0 - 1.5 && py < zn.y1 + 2.5)) continue;
            map.parking.push({ x: px, y: py, z: G, h, type });
            return;
          }
    };
    pad(32, 178, 11, 0);            // a tank on Gull Island
    pad(157, 142, 3, Math.PI / 2);  // a sports car on the Boardwalk
    // boats: either side of the Funfair Pier, and at the quays on the river
    moor(map, 158, 170, Math.PI / 2, 34); moor(map, 167, 176, Math.PI / 2, 35);
    moor(map, 70, 97, 0, 35); moor(map, 140, 106, 0, 34); moor(map, 100, 106, 0, 35);
    pad(39, 179);   // Gull Island, beside the tank
    pad(139, 58);   // Exchange Plaza
    pad(46, 146);   // Docklands, by the Shed
    pad(150, 124);  // Boardwalk, by the Bowl
    tidy(map);
    return map;
  },
};
