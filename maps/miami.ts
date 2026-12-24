// Miami, condensed. Made the way crime games have always made their cities: take the real
// place, keep its shape, its neighbourhoods and what each one is like, shrink it until it
// can be crossed in a minute, and build every street and building afresh.
//
// What is real here is geography and names of places: the barrier island and its beach, the
// bay and its causeways and islands, the port, the river, downtown on the bay shore, the
// neighbourhoods inland. No business, team, building owner or person is named, and the
// street plan and every building are this game's own.
//
// Each neighbourhood is built to play differently:
//   Art Deco District   low hotels shoulder to shoulder with penthouses: a rooftop run above a busy strip, open sand beyond
//   Mid-Beach           big hotel slabs on raised decks, straight on to the beach
//   South of Fifth      a park, a pier, long open sightlines to the cut
//   Downtown            towers on podiums, an elevated walkway over the streets and the river
//   Brickell            a canyon of slim towers, stepped blocks, deck car parks
//   Wynwood             drive-through warehouses and a yard of painted walls: close quarters
//   Allapattah          low sheds and produce yards
//   Little Havana       courtyard blocks with gateways, a market street, a ballpark
//   The Roads           houses in fenced gardens
//   Coconut Grove       leafy lots, a marina
//   Airport             flat and open: a runway, hangars, a tower
//   PortMiami           container canyons, cranes, two ships alongside you can board
//   the islands         villas (Venetian, Star), towers with no road in (Fisher), a park and a lighthouse (Key Biscayne)
import type { Recipe } from '../src/map/recipe';
import { Shape, Mat, Edge } from '../src/sim/world';
import { City, Rect, inset } from '../src/map/city';
import type { Spot } from '../src/sim/gamemap';
import { Places, moor } from '../src/map/places';
import { tidy } from '../src/map/tidy';

const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const W = 192, H = 192, G = 3;
const rw = (r: Rect) => r.x1 - r.x0 + 1, rh = (r: Rect) => r.y1 - r.y0 + 1;

// ---- the shape of the land (all of it curves; nothing here is a rectangle)
/** The mainland's bay shore: how far east the land runs at each row. Brickell bulges out south of the river. */
const shore = (y: number) => Math.max(90.5, 92 + 2.2 * Math.sin(0.047 * y + 0.4) + 1.3 * Math.sin(0.12 * y + 2) + 3.5 * Math.exp(-(((y - 108) / 9) ** 2)));
/** The river's middle at each column: it leaves the bay at the Brickell point and runs up and away to the north-west. */
const riverY = (x: number) => 92 - (95 - x) * 0.11;
/** Miami Beach: its bay side and its ocean side at each row. It narrows to a point at the south. */
const beachW = (y: number) => 148 + 1.6 * Math.sin(0.07 * y + 1) + Math.max(0, y - 80) * 0.6 + Math.max(0, 11 - y) * 0.6;
const beachE = (y: number) => 176.5 + 1.2 * Math.sin(0.09 * y) - Math.max(0, y - 85) * 1.3 - Math.max(0, 9 - y) * 1.0;
const ell = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;

type District = 'airport' | 'wynwood' | 'parkwest' | 'allapattah' | 'downtown' | 'havana' | 'brickell' | 'roads' | 'grove'
  | 'midbeach' | 'deco' | 'southbeach' | 'sofi' | 'isles' | 'watson' | 'port' | 'fisher' | 'bkey' | 'virginia' | 'keyb';
function districtOf(x: number, y: number): District {
  if (x >= 143) {
    if (y >= 95) return 'fisher';
    if (y < 28) return 'midbeach';
    if (y > 62) return 'sofi';
    return x >= 161 ? 'deco' : 'southbeach';
  }
  if (x >= 98) {
    if (y < 34) return 'isles';
    if (y < 56 && x >= 117) return 'isles';
    if (y < 67) return 'watson';
    if (y < 84) return 'port';
    if (y < 116) return 'bkey';
    if (y < 148) return 'virginia';
    return 'keyb';
  }
  const north = y < riverY(x);
  if (y < 58) return x < 52 ? 'airport' : y < 41 ? 'wynwood' : 'parkwest';
  if (north) return x < 52 ? 'allapattah' : 'downtown';
  if (y < 121) return x < 52 ? 'havana' : 'brickell';
  return y < 138 ? 'roads' : 'grove';
}

// wall palettes (indices into the renderer's building colours; 11 and up are the pastels)
const PASTEL = [11, 12, 13, 14, 15, 16, 17], GLASS = [3, 6, 8, 13], STUCCO = [0, 4, 14, 15, 17], BRICK = [2, 5, 7, 0], METAL = [3, 6, 1], VILLA = [17, 14, 11, 0];

export const miami: Recipe = {
  id: 'miami',
  title: 'Miami',
  status: 'archive',
  about: 'A large beach city. A few tests still run on it; to be deleted when they are moved.',
  players: [4, 8],
  build: () => {
    const c = new City(W, H, 12, 1986, G);
    const { w, net, rng } = c;
    const extra: Spot[] = [];
    const pick = <T,>(a: T[]) => a[rng.int(0, a.length - 1)];
    const mask = (inside: (x: number, y: number) => boolean, b: Rect, mat: number = Mat.Pavement) => {
      for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (inside(x, y)) c.land(R(x, y, x, y), G, mat);
    };
    /** A stack of blocks that is part of a building: from height z0, n high. */
    const block = (r: Rect, z0: number, n: number, mat: number, tint: number, id: number) => {
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        for (let l = z0; l < z0 + n && l < w.lv; l++) w.set(x, y, l, Shape.Cube, mat, tint);
        w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3;
      }
    };
    c.industrial = (x, y) => { const d = districtOf(x, y); return d === 'port' || d === 'wynwood' || d === 'allapattah'; };

    // ---------------------------------------------------------------- terrain
    mask((x, y) => x >= 6 && x <= shore(y), R(6, 6, 100, 186));
    for (let x = 6; x <= 100; x++) for (let y = 70; y <= 100; y++) if (Math.abs(y + 0.5 - riverY(x)) <= 1.9 + (x > 86 ? (x - 86) * 0.12 : 0) && x <= shore(y) + 1) c.water(R(x, y, x, y));
    // The city carries on inland past the edge of the map: the west, north and south edges of
    // the mainland are a wall of trees (the start of the Everglades), not open water to fall into.
    for (let y = 0; y < H; y++) for (let x = 0; x <= 92; x++) {
      if (x >= 6 && y >= 6 && y <= 186) continue;
      c.land(R(x, y, x, y), G, Mat.Grass); c.use[c.i2(x, y)] = 4;
      if (x <= 4 || y <= 4 || y >= 188) w.set(x, y, G, Shape.Cube, Mat.Tree);
    }
    // Miami Beach, with its sand down the ocean side and round the point
    mask((x, y) => x >= beachW(y) && x <= beachE(y), R(140, 6, 180, 91));
    for (let y = 6; y <= 91; y++) for (let x = 140; x <= 180; x++) if (x >= beachW(y) && x <= beachE(y) && (x >= 170.5 + 0.8 * Math.sin(y * 0.2) || y >= 88)) c.paint(R(x, y, x, y), Mat.Sand);
    // the bay islands
    for (const cx of [104, 115, 126, 137]) mask(ell(cx + 0.5, 23, 4.6, 5.6), R(98, 16, 143, 30));   // the Venetian Islands
    mask(ell(128.5, 48.5, 9.5, 7.2), R(118, 40, 139, 56));                                           // Star Island
    mask(ell(106, 60.5, 6.6, 7.6), R(98, 52, 113, 69));                                              // Watson Island
    mask((x, y) => { const dx = Math.max(0, 104 - x, x - 139), dy = Math.max(0, 71.5 - y, y - 78.5); return dx * dx + dy * dy <= 12.5; }, R(99, 67, 144, 83), Mat.Parking); // Dodge Island: the port
    mask(ell(160, 103, 8.4, 6.8), R(150, 95, 170, 111));                                             // Fisher Island
    mask(ell(105.5, 106.5, 7.4, 7.4), R(97, 98, 114, 115));                                          // Brickell Key
    mask((x, y) => ell(121, 138.5, 10.5, 9.5)(x, y) && !(y < 131 && x >= 114 && x <= 127), R(109, 128, 133, 149), Mat.Grass); // Virginia Key, with the stadium basin cut into its north shore
    mask(ell(138.5, 166.5, 13.4, 19.4), R(124, 146, 153, 187), Mat.Grass);                           // Key Biscayne
    for (let y = 146; y <= 187; y++) for (let x = 146; x <= 153; x++) if (c.base[c.i2(x, y)]) c.paint(R(x, y, x, y), Mat.Sand);

    // ---------------------------------------------------------------- roads
    // north-south on the mainland
    net.road('street', 8, 8, 9, 183);              // Le Jeune Road
    net.road('avenue', 28, 58, 32, 183);           // 27th Avenue
    net.road('street', 42, 100, 43, 183);          // 17th Avenue
    net.road('street', 68, 8, 69, 183);            // Miami Avenue
    net.road('street', 76, 8, 77, 62);             // NE 2nd Avenue
    net.road('avenue', 84, 8, 88, 183);            // Biscayne Boulevard, then Brickell Avenue, then Bayshore Drive
    // I-95, elevated the length of the city
    net.road('street', 52, 8, 57, 13, { dir: 2 });
    net.ramp('expressway', 52, 14, 57, 19, 2, G);
    net.road('expressway', 52, 20, 57, 161, { z: G + 3 });
    // (the south ramp comes down to meet the cross street at y 168: laid through it, its foot was flattened by that street)
    net.ramp('expressway', 52, 162, 57, 167, 0, G);
    net.road('street', 52, 168, 57, 183, { dir: 2 });
    net.rails(52, 20, 57, 161, G + 3, Edge.Rail);
    // east-west, and the causeways they become
    net.road('avenue', 8, 8, 88, 12);              // 36th Street
    net.road('street', 68, 22, 160, 23);           // 15th Street, the Venetian Causeway, 17th Street on the Beach
    net.road('street', 68, 40, 88, 41);            // 29th Street
    net.road('avenue', 8, 58, 167, 62);            // the Dolphin, the MacArthur Causeway, 5th Street
    net.road('avenue', 8, 72, 88, 76);             // Flagler Street
    net.road('street', 84, 74, 134, 75);           // Port Boulevard
    net.road('street', 8, 100, 88, 101);           // Calle Ocho
    net.road('street', 84, 105, 101, 106);         // Brickell Key Drive
    net.road('avenue', 8, 116, 88, 120);           // Coral Way
    net.road('street', 8, 136, 135, 137);          // the Rickenbacker Causeway
    net.road('street', 8, 152, 88, 153);           // Grand Avenue
    net.road('street', 8, 168, 88, 169);
    net.road('street', 8, 182, 88, 183);
    // Miami Beach
    net.road('street', 150, 8, 151, 62);           // Alton Road
    net.road('avenue', 156, 8, 160, 84);           // Collins Avenue
    net.road('street', 166, 28, 167, 84);          // Ocean Drive
    net.road('street', 150, 8, 160, 9);
    net.road('street', 156, 28, 167, 29);          // 15th Street
    net.road('street', 150, 44, 167, 45);          // 10th Street
    net.road('street', 156, 72, 167, 73);
    net.road('street', 156, 83, 167, 84);
    // islands
    net.roundabout(124, 44, 132, 52);              // Star Island's ring
    net.road('service', 127, 52, 128, 62);         // and its bridge
    net.roundabout(134, 71, 142, 79);              // the turning circle at the end of the port
    net.roundabout(101, 102, 109, 110);            // Brickell Key
    net.road('street', 134, 136, 135, 172);        // Crandon Boulevard, down the Key
    net.roundabout(130, 172, 140, 180);
    // rails on everything that crosses water (a fast car still goes through them)
    net.rails(96, 58, 99, 62, G, Edge.Rail); net.rails(113, 58, 147, 62, G, Edge.Rail);
    for (const [x0, x1] of [[96, 99], [109, 110], [120, 121], [131, 132], [142, 147]]) net.rails(x0, 22, x1, 23, G, Edge.Rail);
    net.rails(96, 74, 99, 75, G, Edge.Rail);
    net.rails(98, 136, 110, 137, G, Edge.Rail); net.rails(132, 136, 135, 137, G, Edge.Rail);
    net.rails(134, 148, 135, 150, G, Edge.Rail);
    net.rails(127, 56, 128, 57, G, Edge.Rail);
    for (const [x0, x1] of [[8, 9], [28, 32], [68, 69], [84, 88]]) { const yr = Math.round(riverY((x0 + x1) / 2)); net.rails(x0, yr - 2, x1, yr + 2, G, Edge.Rail); }
    c.afterRoads(1);

    // ---------------------------------------------------------------- the airport
    {
      c.walk(R(11, 15, 50, 55), Mat.Grass);
      c.walk(R(12, 16, 49, 31), Mat.Parking);            // the apron
      c.walk(R(12, 40, 49, 47), Mat.Road);               // the runway
      for (let x = 14; x <= 44; x += 4) c.walk(R(x, 43, x + 1, 44), Mat.Plaza);
      // terminal with two concourse fingers
      const t = c.building(R(14, 17, 33, 20), 2, 8, { yard: Mat.Parking });
      void t;
      c.building(R(18, 21, 19, 27), 1, 8, { access: 'none' });
      c.building(R(28, 21, 29, 27), 1, 8, { access: 'none' });
      // two airliners on the apron: a fuselage with wings and a tail, to climb on and fight round
      for (const px of [23, 37]) {
        const id = c.newId();
        block(R(px, 22, px, 29), G, 1, Mat.Wall, 17, id);
        for (const dx of [-3, -2, -1, 1, 2, 3]) { w.set(px + dx, 25, G, Shape.Slab, Mat.Wall, 17); c.use[c.i2(px + dx, 25)] = 3; w.bId[c.i2(px + dx, 25)] = id; }
        for (const dx of [-1, 1]) { w.set(px + dx, 29, G, Shape.Slab, Mat.Wall, 17); c.use[c.i2(px + dx, 29)] = 3; w.bId[c.i2(px + dx, 29)] = id; }
        w.set(px, 29, G + 1, Shape.Cube, Mat.Wall, 13);
      }
      c.warehouse(R(36, 49, 48, 54), 6, 'Hangar');
      // control tower
      const id = c.newId();
      block(R(44, 18, 46, 20), G, 6, Mat.Wall, 8, id);
      c.ladder(43, 19, 1);
      extra.push({ x: 45.5, y: 19.5, z: G + 6, cat: 'high' });
      c.kicker(47, 43, 1, 2); // off the end of the runway
    }

    // ---------------------------------------------------------------- downtown and the bayfront
    // Freedom Tower: a stepped peach tower on the boulevard
    {
      c.plaza(R(78, 64, 83, 70));
      const id = c.newId();
      block(R(78, 64, 83, 69), G, 2, Mat.Wall, 14, id);
      block(R(79, 65, 82, 68), G + 2, 4, Mat.Wall, 14, id);
      block(R(80, 66, 81, 67), G + 6, 3, Mat.Wall, 15, id);
      c.ladder(77, 66, 1);
    }
    // the arena: a white drum
    {
      c.plaza(R(59, 43, 66, 57));
      const id = c.newId(), drum = ell(62.9, 50.2, 3.6, 5.6);
      for (let y = 44; y <= 56; y++) for (let x = 59; x <= 66; x++) if (drum(x, y)) block(R(x, y, x, y), G, 3, Mat.Wall, 17, id);
    }
    // Bayfront Park: lawn and palms on the shore, with a stepped amphitheatre facing the water
    for (let y = 63; y <= 88; y++) for (let x = 90; x <= 99; x++) if (c.base[c.i2(x, y)] && c.use[c.i2(x, y)] === 0) c.walk(R(x, y, x, y), Mat.Grass);
    for (let y = 64; y <= 87; y += 3) if (c.use[c.i2(91, y)] === 4) c.tree(91, y);
    for (const [x, y, s] of [[92, 79, 0], [92, 80, 0], [92, 81, 0], [93, 78, 1], [93, 82, 1]] as const) { if (!c.base[c.i2(x, y)]) continue; w.set(x, y, G, s ? Shape.Cube : Shape.Slab, Mat.Plaza); c.use[c.i2(x, y)] = 3; }
    // the Metromover: a walkway two levels up, down the west side of Miami Avenue from downtown, over Flagler and the river, into Brickell
    {
      const X = 67;
      for (let y = 66; y <= 97; y++) { w.set(X, y, G + 1, Shape.Grate, Mat.GrateMesh); w.setEdge(X, y, G + 2, 3, Edge.Rail); }
      // a pier every few cells wherever no road runs beneath, down to the ground or the river bed
      for (const y of [66, 71, 78, 82, 86, 89, 93, 97]) if (c.use[c.i2(X, y)] !== 1) { for (let l = 1; l <= G; l++) if (w.getShape(X, y, l) !== Shape.Cube) w.set(X, y, l, Shape.Cube, Mat.Pavement); c.use[c.i2(X, y)] = 3; }
      // a two-flight stair at each end
      w.set(X, 64, G, Shape.StairS, Mat.Stairs); c.use[c.i2(X, 64)] = 3;
      w.set(X, 65, G, Shape.Cube, Mat.Stairs); w.set(X, 65, G + 1, Shape.StairS, Mat.Stairs); c.use[c.i2(X, 65)] = 3;
      w.set(X, 99, G, Shape.StairN, Mat.Stairs); c.use[c.i2(X, 99)] = 3;
      w.set(X, 98, G, Shape.Cube, Mat.Stairs); w.set(X, 98, G + 1, Shape.StairN, Mat.Stairs); c.use[c.i2(X, 98)] = 3;
    }
    // stunt ramps over the river, each with a clear run-up
    c.walk(R(12, 78, 13, 78), Mat.Alley); c.kicker(12, 79, 2, 2);        // southwards, in Allapattah
    c.walk(R(45, 92, 46, 96), Mat.Alley); c.kicker(45, 91, 0, 2);        // and back north, from Little Havana

    // ---------------------------------------------------------------- places (docs/archive/CITY_LIFE.md part 3.3)
    const pl = new Places(c);
    pl.police(R(71, 78, 82, 85), 0, 'Police Headquarters');
    pl.police(R(162, 64, 164, 70), 1, 'Beach Police');
    pl.police(R(11, 155, 18, 160), 0, 'Grove Police');
    pl.hospital(R(34, 64, 50, 70), 0, 'General Hospital');
    pl.hospital(R(71, 139, 82, 150), 0, 'Bayshore Hospital');
    pl.fire(R(59, 103, 66, 109), 0, 'Fire Station 1');
    pl.fire(R(71, 25, 74, 33), 0, 'Fire Station 2');
    pl.school(R(34, 122, 41, 134), 2, 'High School');
    pl.university(R(11, 122, 26, 134), 2, 'the University');
    pl.bank(R(71, 64, 75, 70), 0, 'Bank');
    pl.court(R(59, 78, 66, 84), 0, 'Courthouse');
    pl.cityHall(R(71, 155, 82, 160), 0, 'City Hall');
    pl.museum(R(79, 43, 82, 56), 1, 'Museum');
    pl.church(R(20, 89, 26, 97), 2, 'Church');
    pl.cemetery(R(11, 89, 18, 97), 1);
    pl.gas(R(45, 103, 50, 108), 0); pl.gas(R(71, 14, 74, 20), 0); pl.gas(R(34, 155, 40, 160), 0);
    pl.bodyShop(R(11, 64, 18, 70), 0); pl.bodyShop(R(45, 139, 50, 146), 0);
    pl.dealer(R(71, 103, 82, 108), 0);
    pl.mall(R(59, 122, 66, 134), 1);
    pl.site(R(71, 110, 82, 114), 2);
    pl.substation(R(20, 64, 26, 70), 0);
    pl.depot(R(34, 78, 50, 82), 0);
    pl.motel(R(45, 110, 50, 114), 2);
    pl.skate(R(115, 140, 123, 144));
    pl.tower(R(79, 26, 81, 28));
    pl.beachBar(172, 36); pl.beachBar(172, 66);
    let smallN = 0;

    // ---------------------------------------------------------------- Wynwood, Little Havana
    // the Wynwood Walls: a yard of free-standing painted walls
    c.walk(R(59, 26, 66, 38), Mat.Alley);
    for (const [x, y, v, t] of [[60, 28, 0, 0], [63, 31, 1, 1], [60, 34, 0, 2], [65, 27, 1, 3], [62, 37, 0, 4], [65, 34, 1, 5]] as const) {
      const id = c.newId(); block(v ? R(x, y, x, y + 3) : R(x, y, x + 3, y), G, 2, Mat.Container, t, id);
    }
    // Domino Park: a square with a pergola to sit under
    c.plaza(R(34, 103, 40, 109), Mat.Cobble);
    for (let y = 105; y <= 107; y++) for (let x = 36; x <= 38; x++) w.set(x, y, G + 1, Shape.Grate, Mat.GrateMesh);
    for (const [x, y] of [[36, 105], [38, 105], [36, 107], [38, 107]]) { w.set(x, y, G, Shape.Cube, Mat.Wood); c.use[c.i2(x, y)] = 3; }
    // the ballpark: an oval of stands round a diamond
    {
      const bowl = R(11, 104, 25, 113), oval = ell(18.5, 109, 7.6, 5.1), field = ell(18.5, 109, 5.4, 3.0);
      c.walk(bowl, Mat.Grass);
      const id = c.newId(), id2 = c.newId(), inner = ell(18.5, 109, 6.5, 4.0);
      for (let y = bowl.y0; y <= bowl.y1; y++) for (let x = bowl.x0; x <= bowl.x1; x++) {
        if (!oval(x, y) || field(x, y) || Math.abs(x - 18) < 1.5) continue;
        const outer = !inner(x, y);
        block(R(x, y, x, y), G, outer ? 2 : 1, Mat.Wall, 15, outer ? id : id2);
      }
      for (const [x, y, d] of [[13, 109, 3], [24, 109, 1]] as const) if (w.getShape(x, y, G)) w.set(x, y, G, Shape.StairN + d, Mat.Stairs);
    }

    // ---------------------------------------------------------------- the port
    {
      c.warehouse(R(104, 77, 116, 81), 6, 'Cruise Terminal');
      for (const x of [108, 124]) { const id = c.newId(); block(R(x, 69, x + 1, 70), G, 6, Mat.Container, 5, id); }
      // two ships alongside the north quay: walk straight aboard, cabins and a funnel to fight over
      for (const [x0, x1, tint] of [[103, 117, 17], [120, 133, 13]] as [number, number, number][]) {
        const id = c.newId();
        for (let x = x0; x <= x1; x++) for (let y = 65; y <= 67; y++) {
          if ((x === x0 || x === x1) && y !== 66) continue; // pointed bow and stern
          w.set(x, y, 2, Shape.Cube, Mat.Wall, tint); w.bId[c.i2(x, y)] = id; c.use[c.i2(x, y)] = 3;
        }
        block(R(x0 + 3, 66, x1 - 3, 66), G, 1, Mat.Wall, tint, id);
        block(R(x0 + 5, 66, x0 + 6, 66), G + 1, 1, Mat.Wall, 2, id);
        w.set(x0 + 2, 66, G, Shape.StairE, Mat.Stairs);
      }
    }

    // ---------------------------------------------------------------- Miami Beach
    // Lummus Park: the lawn and palms between Ocean Drive and the sand
    for (let y = 30; y <= 82; y++) for (let x = 169; x <= 170; x++) if (c.base[c.i2(x, y)] && c.use[c.i2(x, y)] !== 1) { c.walk(R(x, y, x, y), Mat.Grass); if (x === 169 && y % 3 === 0) c.tree(x, y); }
    // lifeguard stands on the sand, each a different colour
    for (let y = 16, k = 0; y <= 80; y += 8, k++) { const id = c.newId(); w.set(173, y, G, Shape.Cube, Mat.Container, k % 6); w.set(173, y + 1, G, Shape.StairN, Mat.Stairs); for (const yy of [y, y + 1]) { w.bId[c.i2(173, yy)] = id; c.use[c.i2(173, yy)] = 3; } }
    // Lincoln Road: a street for walking only, with trees down the middle
    c.walk(R(152, 32, 165, 33), Mat.Plaza);
    for (let x = 153; x <= 164; x += 3) if (c.use[c.i2(x, 32)] === 4) c.tree(x, 32);
    // the curved hotel of Mid-Beach: a tall arc open to the sea, on a raised pool deck
    {
      const id = c.newId(), deck = c.newId();
      for (let y = 12; y <= 24; y++) for (let x = 162; x <= 169; x++) {
        if (!c.base[c.i2(x, y)] || c.use[c.i2(x, y)] === 1) continue;
        const d = Math.hypot(x + 0.5 - 170.5, y + 0.5 - 18.5);
        if (d >= 6.2 && d <= 8.4 && x <= 166) block(R(x, y, x, y), G, 6, Mat.Wall, 17, id);
        else if (d < 6.2) { block(R(x, y, x, y), G, 1, Mat.Wall, 13, deck); }
      }
      w.set(169, 18, G, Shape.StairW, Mat.Stairs); c.use[c.i2(169, 18)] = 3;
    }
    // a marina on the bay side: three jetties with boats
    for (const y of [36, 40, 48]) {
      const x1 = Math.floor(beachW(y)) - 1;
      c.walk(R(x1 - 4, y, x1, y), Mat.Wood, G);
    }
    // South Pointe: a park at the tip and a pier out over the ocean
    for (let y = 85; y <= 87; y++) for (let x = 156; x <= 168; x++) if (c.base[c.i2(x, y)] && c.use[c.i2(x, y)] === 0) c.walk(R(x, y, x, y), Mat.Grass);
    c.walk(R(168, 86, 181, 87), Mat.Wood, G);
    net.rails(168, 86, 181, 87, G, Edge.Rail);
    c.kicker(180, 86, 1, 2); // at the very end of the pier: off it and into the sea (a block short, it left a stub you could not climb back from)

    // ---------------------------------------------------------------- the keys
    // Miami Marine Stadium on Virginia Key: a stand stepping up from the water under a big roof
    {
      const id = c.newId();
      for (let x = 114; x <= 127; x++) {
        w.set(x, 131, G, Shape.Slab, Mat.Plaza); c.use[c.i2(x, 131)] = 3; w.bId[c.i2(x, 131)] = id;
        block(R(x, 132, x, 132), G, 1, Mat.Plaza, 0, id);
        block(R(x, 133, x, 133), G, 1, Mat.Plaza, 0, id); w.set(x, 133, G + 1, Shape.Slab, Mat.Plaza);
        block(R(x, 134, x, 134), G, 2, Mat.Plaza, 0, id);
        for (let y = 131; y <= 134; y++) w.set(x, y, G + 4, Shape.Grate, Mat.GrateMesh);
      }
      // the roof stands on a row of columns along the back of the stand
      for (const x of [114, 118, 123, 127]) for (let l = G + 2; l < G + 4; l++) w.set(x, 134, l, Shape.Cube, Mat.Pavement);
      w.set(113, 132, G, Shape.StairE, Mat.Stairs); c.use[c.i2(113, 132)] = 3;
    }
    // the lighthouse at the tip of Key Biscayne
    { const id = c.newId(); block(R(135, 182, 136, 183), G, 7, Mat.Wall, 17, id); block(R(135, 182, 136, 183), G + 7, 1, Mat.Wall, 2, id); c.ladder(134, 182, 1); }
    // a marina in Coconut Grove
    for (const y of [158, 162, 166]) {
      const x0 = Math.floor(shore(y)) + 1;
      c.walk(R(x0, y, x0 + 5, y), Mat.Wood, G);
    }
    // Stiltsville: wooden houses on legs out in the bay, reached only from the air
    for (const [x, y, t] of [[104, 172, 11], [111, 178, 12], [106, 184, 14], [116, 170, 15]] as const) {
      const id = c.newId();
      for (let yy = y; yy <= y + 3; yy++) for (let xx = x; xx <= x + 3; xx++) {
        const leg = (xx === x || xx === x + 3) && (yy === y || yy === y + 3);
        if (leg) { w.set(xx, yy, 1, Shape.Cube, Mat.Wood); w.set(xx, yy, 2, Shape.Cube, Mat.Wood); }
        w.set(xx, yy, G, Shape.Cube, Mat.Wood); w.bId[c.i2(xx, yy)] = id; c.use[c.i2(xx, yy)] = 3;
      }
      for (let yy = y; yy <= y + 1; yy++) for (let xx = x; xx <= x + 1; xx++) w.set(xx, yy, G + 1, Shape.Cube, Mat.Wall, t);
    }

    // ---------------------------------------------------------------- building kinds, one or two per neighbourhood
    /** An Art Deco hotel: a low pastel block with a smaller penthouse of another colour on its roof. */
    const decoHotel = (lot: Rect) => {
      const h = rng.int(2, 3), z = c.base[c.i2(lot.x0, lot.y0)];
      c.building(lot, h, pick(PASTEL), { yard: Mat.Plaza });
      const p = inset(lot, 1);
      if (rw(p) >= 2 && rh(p) >= 2 && rng.chance(0.7)) {
        const q = R(p.x0, p.y0, p.x0 + Math.min(rw(p), 3) - 1, p.y0 + Math.min(rh(p), 3) - 1);
        let solid = true;
        for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) if (w.getShape(x, y, z + h - 1) !== Shape.Cube || w.mat[w.idx(x, y, z + h - 1)] !== Mat.Wall) solid = false;
        if (solid) for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) w.set(x, y, z + h, Shape.Cube, Mat.Wall, pick(PASTEL));
      }
    };
    /** A block built round a courtyard, with a gateway through two of its sides. */
    const courtyard = (lot: Rect, tint: number, h: number) => {
      c.walk(lot, Mat.Cobble);
      const gx = lot.x0 + Math.floor(rw(lot) / 2), gy = lot.y0 + Math.floor(rh(lot) / 2);
      for (const r of [R(lot.x0, lot.y0, gx - 2, lot.y0 + 1), R(gx + 1, lot.y0, lot.x1, lot.y0 + 1), R(lot.x0, lot.y1 - 1, lot.x1, lot.y1),
        R(lot.x0, lot.y0 + 2, lot.x0 + 1, lot.y1 - 2), R(lot.x1 - 1, lot.y0 + 2, lot.x1, gy - 2), R(lot.x1 - 1, gy + 1, lot.x1, lot.y1 - 2)])
        if (rw(r) >= 2 && rh(r) >= 1) c.building(r, h, tint, { access: 'none' });
      c.tree(gx, gy);
      // a stair up from the yard to the roofs
      const sx = lot.x0 + 2, sy = lot.y0 + 2;
      for (let i = 0; i < h; i++) { for (let l = G; l < G + i; l++) w.set(sx, sy + i, l, Shape.Cube, Mat.Stairs); w.set(sx, sy + i, G + i, Shape.StairN, Mat.Stairs); c.use[c.i2(sx, sy + i)] = 3; }
    };
    /** A tower that steps back twice on its way up. */
    const stepped = (lot: Rect, tint: number, top: number) => {
      c.plaza(lot);
      const a = inset(lot, 1), b = inset(lot, 2 + (Math.min(rw(lot), rh(lot)) >= 11 ? 1 : 0)), d = inset(b, 1);
      const id = c.tower(a, 2, 2, tint);
      void id;
      if (rw(b) >= 3 && rh(b) >= 3) { const i2 = c.newId(); for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { for (let l = G + 2; l < G + Math.min(top, 6); l++) w.set(x, y, l, Shape.Cube, Mat.Wall, tint); w.bId[c.i2(x, y)] = i2; } }
      if (top > 6 && rw(d) >= 2 && rh(d) >= 2) for (let y = d.y0; y <= d.y1; y++) for (let x = d.x0; x <= d.x1; x++) for (let l = G + 6; l < G + top && l < w.lv; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, tint);
    };
    /** A beach hotel: a slab of rooms standing on one side of a raised deck you can climb to. */
    const slabHotel = (lot: Rect, tint: number) => {
      c.building(lot, 1, 13, { yard: Mat.Plaza });
      const s = rw(lot) >= rh(lot) ? R(lot.x0 + 1, lot.y0 + 1, lot.x1 - 1, lot.y0 + Math.max(1, Math.floor(rh(lot) / 2) - 1)) : R(lot.x0 + 1, lot.y0 + 1, lot.x0 + Math.max(1, Math.floor(rw(lot) / 2) - 1), lot.y1 - 1);
      const top = rng.int(5, 8);
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) if (w.getShape(x, y, G) === Shape.Cube && w.mat[w.idx(x, y, G)] === Mat.Wall) for (let l = G + 1; l < G + top && l < w.lv; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, tint);
    };
    /** Two wings at a right angle. */
    const ell2 = (lot: Rect, tint: number, h: number, yard: number) => {
      c.walk(lot, yard);
      const wx = Math.max(2, Math.floor(rw(lot) / 2)), wy = Math.max(2, Math.floor(rh(lot) / 2));
      c.building(R(lot.x0, lot.y0, lot.x1, lot.y0 + wy - 1), h, tint, { yard });
      if (rh(lot) - wy >= 2) c.building(R(lot.x0, lot.y0 + wy, lot.x0 + wx - 1, lot.y1), Math.max(1, h - 1), tint, { access: 'none' });
    };

    // ---------------------------------------------------------------- fill the neighbourhoods
    for (const p of c.parcels(3)) {
      const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
      const d = districtOf(cx, cy);
      if (d === 'airport') { c.park(p, 0.03); continue; }
      if (d === 'sofi') { c.lots(p, { min: 6, max: 9, alley: 0.2, alleyMat: Mat.Plaza }, lot => { const t = rng.next(); if (rw(lot) < 5 || rh(lot) < 5) c.park(lot, 0.1); else if (t < 0.45) slabHotel(lot, pick(PASTEL)); else if (t < 0.7) c.park(lot, 0.12); else c.carpark(lot, 0.5); }); continue; }
      if (d === 'virginia') { c.park(p, 0.12); continue; }
      if (d === 'watson') { c.park(p, 0.06); continue; }
      if (d === 'keyb') {
        // a village up by the causeway, a park the rest of the way to the lighthouse
        if (cy < 168) c.lots(p, { min: 5, max: 8, alley: 0 }, lot => { if (rw(lot) < 4 || rh(lot) < 4 || rng.chance(0.35)) c.park(lot, 0.15); else c.house(lot, pick(VILLA)); });
        else c.park(p, 0.1);
        continue;
      }
      if (d === 'fisher') {
        c.lots(p, { min: 5, max: 7, alley: 0 }, lot => { if (rw(lot) >= 5 && rh(lot) >= 5 && rng.chance(0.6)) { c.park(lot, 0.05); c.building(inset(lot, 1), rng.int(4, 7), pick(VILLA), { access: 'none' }); } else c.park(lot, 0.12); });
        continue;
      }
      if (d === 'bkey') { c.lots(p, { min: 4, max: 6, alley: 0 }, lot => { if (rw(lot) >= 3 && rh(lot) >= 3) c.building(lot, rng.int(4, 8), pick(GLASS), { access: 'none' }); else c.park(lot, 0.2); }); continue; }
      if (d === 'isles') {
        c.lots(p, { min: 5, max: 8, alley: 0 }, lot => { if (rw(lot) < 4 || rh(lot) < 4) c.park(lot, 0.2); else c.house(lot, pick(VILLA)); });
      } else if (d === 'deco') {
        c.lots(p, { min: 4, max: 6, alley: 0.15, alleyMat: Mat.Plaza }, lot => {
          if (rw(lot) < 3 || rh(lot) < 3) c.plaza(lot); else if (++smallN % 7 === 0) pl.club(lot); else if (rng.chance(0.9)) decoHotel(lot); else c.plaza(lot);
        });
      } else if (d === 'southbeach') {
        c.lots(p, { min: 5, max: 8, alley: 0.35, alleyMat: Mat.Alley }, lot => {
          const t = rng.next();
          if (rw(lot) < 4 || rh(lot) < 4) { c.plaza(lot); return; }
          if (++smallN % 9 === 0) pl.cinema(lot);
          else if (smallN % 9 === 4 && rh(lot) >= 5) pl.diner(lot);
          else if (t < 0.45) c.building(lot, rng.int(2, 3), pick(STUCCO), { yard: Mat.Alley });
          else if (t < 0.6) ell2(lot, pick(PASTEL), 3, Mat.Alley);
          else if (t < 0.8) c.carpark(lot, 0.55);
          else if (t < 0.92) c.park(lot, 0.12);
          else c.plaza(lot);
        });
      } else if (d === 'midbeach') {
        c.lots(p, { min: 7, max: 10, alley: 0.2, alleyMat: Mat.Plaza }, lot => {
          if (rw(lot) < 5 || rh(lot) < 5) { c.park(lot, 0.1); return; }
          const t = rng.next();
          if (t < 0.6) slabHotel(lot, pick(PASTEL)); else if (t < 0.8) c.carpark(lot, 0.6); else c.park(lot, 0.1);
        });
      } else if (d === 'port') {
        c.lots(p, { min: 7, max: 12, alley: 0.2, alleyMat: Mat.Parking }, lot => {
          if (rw(lot) < 5 || rh(lot) < 4) { c.plaza(lot, Mat.Parking); return; }
          if (rng.chance(0.85)) c.containers(lot, Mat.Parking); else c.sheds(lot, pick(METAL));
        });
      } else if (d === 'downtown') {
        c.lots(p, { min: 8, max: 12, alley: 0 }, lot => {
          const t = rng.next(), lw = rw(lot), lh = rh(lot);
          if (lw < 5 || lh < 5) { c.plaza(lot); return; }
          if (t < 0.3 && lw >= 8 && lh >= 8) stepped(lot, pick(GLASS), rng.int(7, 9));
          else if (t < 0.55 && lw >= 7 && lh >= 7) { c.plaza(lot); c.tower(inset(lot, 1), rng.int(2, 3), rng.int(5, 8), pick(GLASS)); }
          else if (t < 0.75) { c.plaza(lot); c.building(inset(lot, 1), rng.int(3, 4), pick(GLASS), { yard: Mat.Plaza }); }
          else if (t < 0.85) c.plaza(lot);
          else if (lw >= 14 && lh >= 8) c.deckPark(lot);
          else c.carpark(lot, 0.6);
        });
      } else if (d === 'brickell') {
        // tighter and taller than downtown: slim towers close together
        c.lots(p, { min: 6, max: 9, alley: 0.25, alleyMat: Mat.Plaza }, lot => {
          const t = rng.next(), lw = rw(lot), lh = rh(lot);
          if (lw < 4 || lh < 4) { c.plaza(lot); return; }
          if (t < 0.5) { c.plaza(lot); c.building(inset(lot, 1), rng.int(6, 9), pick(GLASS), { access: 'none' }); }
          else if (t < 0.7 && lw >= 8 && lh >= 8) stepped(lot, pick(GLASS), 9);
          else if (t < 0.85) c.building(lot, rng.int(2, 3), pick(GLASS), { yard: Mat.Plaza });
          else if (lw >= 14 && lh >= 8) c.deckPark(lot);
          else c.carpark(lot, 0.6);
        });
      } else if (d === 'parkwest') {
        c.lots(p, { min: 7, max: 11, alley: 0.2, alleyMat: Mat.Plaza }, lot => {
          const t = rng.next();
          if (rw(lot) < 5 || rh(lot) < 5) { c.plaza(lot); return; }
          if (t < 0.4) c.building(lot, rng.int(2, 4), pick(GLASS), { yard: Mat.Plaza }); else if (t < 0.6) ell2(lot, pick(BRICK), 3, Mat.Plaza); else if (t < 0.8) c.carpark(lot, 0.5); else c.park(lot, 0.08);
        });
      } else if (d === 'wynwood') {
        c.lots(p, { min: 8, max: 13, alley: 0.3, alleyMat: Mat.Alley }, lot => {
          const t = rng.next(), lw = rw(lot), lh = rh(lot);
          if (lw < 5 || lh < 5) { c.plaza(lot, Mat.Alley); return; }
          if (t < 0.35 && lw >= 9 && lh >= 7) c.warehouse(lot, pick(PASTEL));
          else if (t < 0.65) c.building(lot, rng.int(1, 2), pick([...PASTEL, ...BRICK]), { yard: Mat.Alley });
          else if (t < 0.8) c.sheds(lot, pick(BRICK));
          else if (t < 0.92) c.carpark(lot, 0.4);
          else c.containers(lot, Mat.Alley);
        });
      } else if (d === 'allapattah') {
        c.lots(p, { min: 7, max: 11, alley: 0.3, alleyMat: Mat.Alley }, lot => {
          const t = rng.next();
          if (rw(lot) < 5 || rh(lot) < 5) { c.plaza(lot, Mat.Alley); return; }
          if (t < 0.3) c.sheds(lot, pick(METAL)); else if (t < 0.55) c.market(lot); else if (t < 0.8) c.building(lot, rng.int(1, 2), pick(BRICK), { yard: Mat.Alley }); else c.carpark(lot, 0.4);
        });
      } else if (d === 'havana') {
        c.lots(p, { min: 6, max: 9, alley: 0.4, alleyMat: Mat.Cobble }, lot => {
          const t = rng.next(), lw = rw(lot), lh = rh(lot);
          if (lw < 3 || lh < 3) { c.plaza(lot, Mat.Cobble); return; }
          if (++smallN % 8 === 0 && lh >= 5) pl.diner(lot);
          else if (t < 0.4 && lw >= 7 && lh >= 7) courtyard(lot, pick(STUCCO), rng.int(1, 2));
          else if (t < 0.75) c.building(lot, rng.int(1, 2), pick(STUCCO), { yard: Mat.Cobble });
          else if (t < 0.87) c.market(lot);
          else if (t < 0.95) c.plaza(lot, Mat.Cobble);
          else c.park(lot, 0.12);
        });
      } else if (d === 'roads') {
        c.lots(p, { min: 5, max: 8, alley: 0 }, lot => { if (rw(lot) < 4 || rh(lot) < 4) c.park(lot, 0.15); else if (++smallN % 10 === 0 && rw(lot) >= 5 && rh(lot) >= 6) pl.market(lot); else if (rng.chance(0.8)) c.house(lot, pick(STUCCO)); else c.park(lot, 0.14); });
      } else {
        // Coconut Grove: bigger, leafier lots, and a few low shops
        c.lots(p, { min: 7, max: 10, alley: 0 }, lot => {
          const t = rng.next();
          if (rw(lot) < 4 || rh(lot) < 4) c.park(lot, 0.25);
          else if (t < 0.5) c.house(lot, pick(VILLA));
          else if (t < 0.85) c.park(lot, 0.22);
          else ell2(lot, pick(STUCCO), 2, Mat.Grass);
        });
      }
    }
    // billboards: on posts beside the big roads, and on roofs in the centre and along the strip
    const ADS: [string, number][] = [['COLA SOL', 0xc0392b], ['HOTEL FLAMINGO BAY', 0xe84393], ['TROPIC AIR', 0x0984e3], ['RADIO 102 NEON NIGHTS', 0x6c5ce7], ['EL GALLO COFFEE', 0x6d4c41],
      ['SUN LOTION No. 8', 0xe67e22], ['ATLANTIC CRUISES', 0x00838f], ['CARLITO USED CARS', 0x2d3436], ['BANCO DEL MAR', 0x1e5631], ['MIAMI STAY A WHILE', 0xd63031],
      ['VOTE HONEST EDDIE', 0x2e4053], ['GATOR TOURS', 0x27ae60], ['BIG TONY PIZZA', 0xb71c1c], ['SURF CITY BOARDS', 0x00b894], ['LA PERLA CIGARS', 0x4e342e], ['MOONLIGHT MOTEL', 0x341f97]];
    let adN = 0;
    const ad = (x: number, y: number, dir: number) => { const [t, col] = ADS[adN++ % ADS.length]; pl.billboard(x, y, dir, t, col); };
    for (const [x, y, d] of [[58, 34, 1], [51, 66, 3], [58, 112, 1], [51, 146, 3], [83, 34, 1], [89, 52, 3], [89, 128, 3], [33, 90, 1], [27, 146, 3], [10, 60, 1], [67, 12, 2], [99, 60, 0], [152, 16, 3], [161, 50, 1], [161, 70, 1], [133, 150, 3]] as const) ad(x, y, d);
    // roofs: every so often a flat roof three storeys or more in the centre or on the Beach carries one
    for (let y = 8; y < 184; y += 7) for (let x = 58; x < 170; x += 9) {
      const d = districtOf(x, y);
      if (d !== 'downtown' && d !== 'brickell' && d !== 'deco' && d !== 'midbeach' && d !== 'parkwest') continue;
      const t = w.topLevel(x, y);
      if (t < G + 2 || !w.bId[c.i2(x, y)] || w.getShape(x, y, t) !== Shape.Cube) continue;
      let flat = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (w.topLevel(x + dx, y + dy) !== t) flat = false;
      if (flat && (x * 7 + y * 13) % 3 === 0) ad(x, y, (x + y) % 2 ? 1 : 2);
    }

    // the ragged edges the lots left along every shore: sand, not paving
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = c.i2(x, y);
      if (!c.base[i] || c.use[i] === 1 || w.getShape(x, y, G) || w.mat[w.idx(x, y, G - 1)] !== Mat.Pavement) continue;
      let wet = false, road = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = c.i2(x + dx, y + dy); if (!c.base[j] && c.use[j] !== 1) wet = true; if (c.use[j] === 1) road = true; }
      if (wet && !road) w.set(x, y, G - 1, Shape.Cube, Mat.Sand);
    }

    c.kerbParking(0.08);

    // ---------------------------------------------------------------- zones
    const zone = (name: string, r: Rect, type: 'district' | 'neighbourhood' = 'district') => w.zones.push({ type, name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: 11 });
    zone('Airport', R(0, 0, 51, 57));
    zone('Wynwood', R(52, 0, 97, 40));
    zone('Park West', R(52, 41, 97, 57));
    zone('Allapattah', R(0, 58, 51, 86));
    zone('Downtown', R(52, 58, 97, 90));
    zone('Little Havana', R(0, 87, 51, 120));
    zone('Brickell', R(52, 91, 97, 120));
    zone('The Roads', R(0, 121, 97, 137));
    zone('Coconut Grove', R(0, 138, 97, 191));
    zone('Venetian Islands', R(98, 0, 142, 33));
    zone('Star Island', R(117, 34, 142, 55));
    zone('Watson Island', R(98, 34, 116, 66));
    zone('PortMiami', R(98, 67, 149, 83));
    zone('Brickell Key', R(98, 84, 142, 115));
    zone('Virginia Key', R(98, 116, 142, 147));
    zone('Key Biscayne', R(98, 148, 155, 191));
    zone('Mid-Beach', R(143, 0, 191, 27));
    zone('South Beach', R(143, 28, 191, 62));
    zone('South of Fifth', R(143, 63, 191, 94));
    zone('Fisher Island', R(150, 95, 191, 115));
    zone('Art Deco District', R(161, 28, 168, 62), 'neighbourhood');
    zone('Lummus Park', R(169, 28, 177, 84), 'neighbourhood');
    zone('Lincoln Road', R(152, 30, 165, 35), 'neighbourhood');
    zone('South Pointe', R(156, 85, 181, 91), 'neighbourhood');
    zone('Bayfront Park', R(90, 63, 99, 88), 'neighbourhood');
    zone('Calle Ocho', R(8, 98, 51, 103), 'neighbourhood');
    zone('Stiltsville', R(102, 168, 121, 189), 'neighbourhood');

    // the golf course at the south end of Key Biscayne: sand traps on the lawn, carts by the roundabout
    for (const [bx, by, br] of [[130, 183, 2.2], [142, 176, 2.6], [127, 176, 1.8]]) for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) if (Math.hypot(x - bx, y - by) <= br && c.base[c.i2(x, y)] && c.use[c.i2(x, y)] === 4 && !w.getShape(x, y, G)) w.set(x, y, G - 1, Shape.Cube, Mat.Sand);
    // where people settle: the sand of South Beach, and the tables under the pergola in Domino Park
    w.zones.push({ type: 'place', name: 'Lummus Park Beach', x0: 171, y0: 34, x1: 175, y1: 78, l0: 0, l1: 11, params: { kind: 'beach' } });
    w.zones.push({ type: 'place', name: 'Domino Park', x0: 35, y0: 104, x1: 39, y1: 108, l0: 0, l1: 11, params: { kind: 'tables' } });
    w.zones.push({ type: 'place', name: 'Golf Course', x0: 124, y0: 170, x1: 150, y1: 186, l0: 0, l1: 11, params: { kind: 'golf', px: 128.5, py: 169.5 } });
    for (const [x, y] of [[127.5, 169.5], [129, 169.5], [142.5, 171.5]]) c.parking.push({ x, y, z: G, h: 0, type: 32 });

    const map = c.finish({ spawns: 40, street: 54, roof: 36, high: 12, car: 14 }, extra);
    pl.finish(map);
    // a tank on the airport apron, a sports car on Ocean Drive
    map.parking.push({ x: 42.5, y: 26.5, z: G, h: 0, type: 11 });
    map.parking.push({ x: 165.5, y: 50.5, z: G, h: Math.PI / 2, type: 3 });
    // boats at their moorings: beside the jetties of the two marinas, at the port, on the river, and one out at Stiltsville
    for (const [y, t] of [[36, 34], [40, 35], [48, 34]]) moor(map, Math.floor(beachW(y)) - 3, y + 1, 0, t);
    for (const [y, t] of [[158, 35], [162, 34], [166, 35]]) moor(map, Math.floor(shore(y)) + 4, y + 1, 0, t);
    moor(map, 108, 176, 0, 35);                       // Stiltsville: a way back for whoever flew out
    moor(map, 100, 60, 0, 34);                        // off Watson Island
    moor(map, 70, Math.round(riverY(70)), 0, 35);     // the Miami River
    moor(map, 120, 133, 0, 34);                       // in front of the Marine Stadium
    // Helicopters, each on a pad: a clear, level three-by-three of open ground near the place named.
    const pad = (cx: number, cy: number) => {
      for (let rad = 0; rad <= 12; rad++)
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
            map.parking.push({ x: px, y: py, z: G, h: -Math.PI / 2, type: 14 });
            return;
          }
    };
    pad(20, 35);    // the airport, beside the runway
    pad(103, 56);   // Watson Island: the heliport
    pad(94, 70);    // Bayfront Park
    // (Fisher Island has no pad of its own: with no road to it, the only way there is to fly in and set down on its lawns)
    pad(121, 142);  // Virginia Key
    pad(165, 86);   // South Pointe
    tidy(map);
    return map;
  },
};
