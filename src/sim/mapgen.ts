// Generates the city district: an island split by a river and a canal, a ring
// road with avenues and bridges, and city blocks filled with buildings, alleys,
// parks, car parks, docks, fire escapes, rooftop routes and stunt ramps.
import { World, Shape, Mat, Edge, DIRX, DIRY } from './world';

// This generator predates world v2. It still thinks in "legacy" levels where the
// street cube is level 1; the facade below shifts everything up one level so the
// street surface sits at z = 3 with a sunken level and half-height water beneath.
// It will be replaced by compiled map recipes (Phase 2, milestone M2.2).
const W = 128, H = 128, LV = 11, GROUND = 2;
import { Nav, P3 } from './nav';
import { Rng } from './rng';

export interface Exit { dir: number; cells: { x: number; y: number }[]; to: number; dist: number }
export interface Inter {
  id: number; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number;
  exits: (Exit | null)[]; light: boolean; phase: number;
}
export interface Spot extends P3 { cat: 'street' | 'roof' | 'high' | 'car' }
export interface ParkSpot { x: number; y: number; z: number; h: number }
export interface GameMap {
  world: World; nav: Nav; inters: Inter[]; parking: ParkSpot[]; spawns: P3[]; spots: Spot[];
  laneCells: number[]; paveCells: number[];
}

interface Rect { x0: number; y0: number; x1: number; y1: number }

function spread<T extends P3>(cands: T[], n: number, rng: Rng, avoid: P3[] = []): T[] {
  const out: T[] = [];
  if (!cands.length) return out;
  const md = new Float32Array(cands.length).fill(1e9);
  const upd = (p: P3) => {
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      const d = Math.hypot(c.x - p.x, c.y - p.y) + Math.abs(c.z - p.z) * 2;
      if (d < md[i]) md[i] = d;
    }
  };
  for (const a of avoid) upd(a);
  if (!avoid.length) {
    const first = cands[rng.int(0, cands.length - 1)];
    out.push(first);
    upd(first);
  }
  while (out.length < n) {
    let bi = -1, bd = 2;
    for (let i = 0; i < cands.length; i++) if (md[i] > bd) { bd = md[i]; bi = i; }
    if (bi < 0) break;
    out.push(cands[bi]);
    upd(cands[bi]);
  }
  return out;
}

export function generateMap(seed = 11): GameMap {
  const real = new World(W, H, LV + 1, GROUND + 1);
  const w = {
    shape: real.shape, mat: real.mat, laneDir: real.laneDir, interId: real.interId, bId: real.bId,
    i2: (x: number, y: number) => real.i2(x, y),
    inb: (x: number, y: number) => real.inb(x, y),
    idx: (x: number, y: number, l: number) => real.idx(x, y, l + 1),
    topLevel: (x: number, y: number) => real.topLevel(x, y) - 1,
    getShape: (x: number, y: number, l: number) => real.getShape(x, y, l + 1),
    set: (x: number, y: number, l: number, shape: number, mat: number, tint = 0) => {
      if (l > 0) { real.set(x, y, l + 1, shape, mat, tint); return; }
      real.set(x, y, 0, Shape.Cube, Mat.Dirt);
      if (mat === Mat.Water) real.set(x, y, 1, Shape.Slab, Mat.Water);
      else real.set(x, y, 1, Shape.Cube, Mat.Dirt);
    },
  };
  const rng = new Rng(seed);
  const L0 = 6, L1 = 121;
  const isRoad = new Uint8Array(W * H);
  const interMark = new Uint8Array(W * H);
  const parking: ParkSpot[] = [];
  let nextB = 1;

  // --- base terrain -------------------------------------------------------
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) w.set(x, y, 0, Shape.Cube, Mat.Water);
  for (let y = L0; y <= L1; y++)
    for (let x = L0; x <= L1; x++) {
      w.set(x, y, 0, Shape.Cube, Mat.Dirt);
      const edge = x < 8 || y < 8 || x > 119 || y > 119;
      w.set(x, y, 1, Shape.Cube, edge ? Mat.Sand : Mat.Pavement);
    }
  const water = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        for (let l = 1; l < LV; l++) w.set(x, y, l, Shape.Empty, 0);
        w.set(x, y, 0, Shape.Cube, Mat.Water);
      }
  };
  water(0, 56, W - 1, 63); // river
  water(100, 64, 103, H - 1); // canal

  // --- roads ----------------------------------------------------------------
  const road = (x0: number, y0: number, x1: number, y1: number, vert: boolean) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        w.set(x, y, 0, Shape.Cube, Mat.Dirt);
        w.set(x, y, 1, Shape.Cube, Mat.Road);
        const i = w.i2(x, y);
        let dir: number;
        if (vert) dir = x - x0 < (x1 - x0 + 1) / 2 ? 2 : 0;
        else dir = y - y0 < (y1 - y0 + 1) / 2 ? 3 : 1;
        if (isRoad[i]) { interMark[i] = 1; w.laneDir[i] = -1; }
        else { isRoad[i] = 1; w.laneDir[i] = dir; }
      }
  };
  road(8, 8, 11, 119, true);
  road(36, 8, 37, 49, true);
  road(62, 8, 65, 119, true);
  road(88, 8, 89, 49, true);
  road(116, 8, 119, 119, true);
  road(36, 70, 37, 119, true);
  road(88, 70, 89, 119, true);
  road(8, 8, 119, 11, false);
  road(8, 28, 119, 29, false);
  road(8, 46, 119, 49, false);
  road(8, 70, 119, 73, false);
  road(8, 94, 119, 95, false);
  road(8, 116, 119, 119, false);

  // footbridge over the river
  for (let y = 56; y <= 63; y++)
    for (let x = 36; x <= 37; x++) {
      w.set(x, y, 0, Shape.Cube, Mat.Dirt);
      w.set(x, y, 1, Shape.Cube, Mat.Wood);
    }

  // --- helpers ----------------------------------------------------------------
  const ground = (x: number, y: number, m: number) => w.set(x, y, 1, Shape.Cube, m);
  const free = (x: number, y: number) => w.inb(x, y) && w.topLevel(x, y) === 1 && !isRoad[w.i2(x, y)] && w.mat[w.idx(x, y, 1)] !== Mat.Water;
  const box = (r: Rect, height: number, m: number, tint: number, id: number) => {
    for (let y = r.y0; y <= r.y1; y++)
      for (let x = r.x0; x <= r.x1; x++) {
        for (let l = 2; l < 2 + height && l < LV; l++) w.set(x, y, l, Shape.Cube, m, tint);
        w.bId[w.i2(x, y)] = id;
      }
  };
  /** Staircase of `rise` full ramps from the ground along dir, then a landing. */
  const stairs = (x: number, y: number, dir: number, rise: number): boolean => {
    for (let i = 0; i <= rise; i++) if (!free(x + DIRX[dir] * i, y + DIRY[dir] * i)) return false;
    for (let i = 0; i <= rise; i++) {
      const cx = x + DIRX[dir] * i, cy = y + DIRY[dir] * i;
      const top = i < rise ? 2 + i : 2 + rise;
      for (let l = 2; l < top; l++) w.set(cx, cy, l, Shape.Cube, Mat.Stairs);
      if (i < rise) w.set(cx, cy, top, Shape.RampN + dir, Mat.Stairs);
    }
    return true;
  };

  const building = (r: Rect) => {
    const bw = r.x1 - r.x0 + 1, bh = r.y1 - r.y0 + 1;
    const hr = rng.next();
    const hgt = hr < 0.2 ? 1 : hr < 0.5 ? 2 : hr < 0.75 ? 3 : hr < 0.9 ? 4 : 5;
    const tint = rng.int(1, 10);
    const fp: Rect = { ...r };
    let stair: { x: number; y: number; dir: number } | null = null;
    if (hgt <= 3 && rng.chance(0.75)) {
      const opts: number[] = [];
      if (bw >= hgt + 2 && bh >= 5) opts.push(0, 2);
      if (bh >= hgt + 2 && bw >= 5) opts.push(1, 3);
      if (opts.length) {
        const side = rng.pick(opts);
        if (side === 0) { fp.y0++; stair = { x: r.x0 + rng.int(0, bw - hgt - 1), y: r.y0, dir: 1 }; for (let x = r.x0; x <= r.x1; x++) ground(x, r.y0, Mat.Alley); }
        else if (side === 2) { fp.y1--; stair = { x: r.x1 - rng.int(0, bw - hgt - 1), y: r.y1, dir: 3 }; for (let x = r.x0; x <= r.x1; x++) ground(x, r.y1, Mat.Alley); }
        else if (side === 3) { fp.x0++; stair = { x: r.x0, y: r.y0 + rng.int(0, bh - hgt - 1), dir: 2 }; for (let y = r.y0; y <= r.y1; y++) ground(r.x0, y, Mat.Alley); }
        else { fp.x1--; stair = { x: r.x1, y: r.y1 - rng.int(0, bh - hgt - 1), dir: 0 }; for (let y = r.y0; y <= r.y1; y++) ground(r.x1, y, Mat.Alley); }
      }
    }
    box(fp, hgt, Mat.Wall, tint, nextB++);
    if (stair) stairs(stair.x, stair.y, stair.dir, hgt);
    // penthouse / roof structure one level higher
    const fw = fp.x1 - fp.x0 + 1, fh = fp.y1 - fp.y0 + 1;
    if (fw >= 6 && fh >= 6 && hgt < 5 && rng.chance(0.55)) {
      const pw = rng.int(2, fw - 4), ph = rng.int(2, fh - 4);
      const px = fp.x0 + rng.int(2, fw - pw - 2), py = fp.y0 + rng.int(2, fh - ph - 2);
      const pr = { x0: px, y0: py, x1: px + pw - 1, y1: py + ph - 1 };
      const id = nextB++;
      for (let y = pr.y0; y <= pr.y1; y++)
        for (let x = pr.x0; x <= pr.x1; x++) {
          w.set(x, y, 2 + hgt, Shape.Cube, Mat.Wall, tint);
          w.bId[w.i2(x, y)] = id;
        }
    }
  };
  const park = (r: Rect) => {
    for (let y = r.y0; y <= r.y1; y++)
      for (let x = r.x0; x <= r.x1; x++) {
        ground(x, y, Mat.Grass);
        const inner = x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
        if (inner && rng.chance(0.07)) w.set(x, y, 2, Shape.Cube, Mat.Tree);
      }
  };
  const carpark = (r: Rect) => {
    for (let y = r.y0; y <= r.y1; y++)
      for (let x = r.x0; x <= r.x1; x++) ground(x, y, Mat.Parking);
    for (let y = r.y0 + 1; y <= r.y1 - 1; y += 4)
      for (let x = r.x0 + 1; x <= r.x1 - 1; x += 2)
        if (rng.chance(0.5)) parking.push({ x: x + 0.5, y: y + 0.5, z: GROUND, h: rng.chance(0.5) ? Math.PI / 2 : -Math.PI / 2 });
  };
  const plaza = (r: Rect) => {
    for (let y = r.y0; y <= r.y1; y++)
      for (let x = r.x0; x <= r.x1; x++) {
        ground(x, y, Mat.Plaza);
        const inner = x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
        if (inner && rng.chance(0.04)) { w.set(x, y, 2, Shape.Cube, Mat.Container, rng.int(1, 5)); w.bId[w.i2(x, y)] = nextB++; }
      }
  };
  const lot = (r: Rect) => {
    const bw = r.x1 - r.x0 + 1, bh = r.y1 - r.y0 + 1;
    if (bw < 4 || bh < 4) return plaza(r);
    const t = rng.next();
    if (t < 0.64) building(r);
    else if (t < 0.76) park(r);
    else if (t < 0.88) carpark(r);
    else plaza(r);
  };
  const split = (r: Rect) => {
    const bw = r.x1 - r.x0 + 1, bh = r.y1 - r.y0 + 1;
    if ((bw <= 11 && bh <= 11) || (Math.max(bw, bh) <= 13 && rng.chance(0.3))) return lot(r);
    const vert = bw > bh || (bw === bh && rng.chance(0.5));
    const len = vert ? bw : bh;
    if (len < 10) return lot(r);
    const alley = len >= 14 && rng.chance(0.45) ? 2 : 0;
    const cut = rng.int(5, len - 5 - alley);
    if (vert) {
      split({ x0: r.x0, y0: r.y0, x1: r.x0 + cut - 1, y1: r.y1 });
      for (let x = r.x0 + cut; x < r.x0 + cut + alley; x++) for (let y = r.y0; y <= r.y1; y++) ground(x, y, Mat.Alley);
      split({ x0: r.x0 + cut + alley, y0: r.y0, x1: r.x1, y1: r.y1 });
    } else {
      split({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y0 + cut - 1 });
      for (let y = r.y0 + cut; y < r.y0 + cut + alley; y++) for (let x = r.x0; x <= r.x1; x++) ground(x, y, Mat.Alley);
      split({ x0: r.x0, y0: r.y0 + cut + alley, x1: r.x1, y1: r.y1 });
    }
  };
  const inner = (r: Rect, m = 2): Rect => ({ x0: r.x0 + m, y0: r.y0 + m, x1: r.x1 - m, y1: r.y1 - m });

  // --- special blocks ---------------------------------------------------------
  const centralPark = (r: Rect) => {
    const q = inner(r);
    for (let y = q.y0; y <= q.y1; y++)
      for (let x = q.x0; x <= q.x1; x++) {
        const path = x === 49 || x === 50 || y === 37 || y === 38;
        ground(x, y, path ? Mat.Plaza : Mat.Grass);
        if (!path && rng.chance(0.06) && (x < 45 || x > 54 || y < 33 || y > 42)) w.set(x, y, 2, Shape.Cube, Mat.Tree);
      }
    // stepped monument
    const id = nextB++;
    for (let y = 35; y <= 40; y++) for (let x = 47; x <= 52; x++) { w.set(x, y, 2, Shape.Cube, Mat.Plaza); w.bId[w.i2(x, y)] = id; }
    for (const x of [49, 50]) { w.set(x, 41, 2, Shape.RampN, Mat.Stairs); w.set(x, 34, 2, Shape.RampS, Mat.Stairs); }
    const id2 = nextB++;
    for (let y = 37; y <= 38; y++) for (let x = 49; x <= 50; x++) { w.set(x, y, 3, Shape.Cube, Mat.Plaza); w.bId[w.i2(x, y)] = id2; }
    w.set(48, 37, 3, Shape.RampE, Mat.Stairs);
  };
  const parkingDeck = (r: Rect) => {
    const q = inner(r);
    for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) ground(x, y, Mat.Parking);
    const id = nextB++;
    for (let y = q.y0; y <= q.y1; y++) for (let x = 72; x <= q.x1; x++) { w.set(x, y, 2, Shape.Cube, Mat.Parking); w.bId[w.i2(x, y)] = id; }
    for (const y of [37, 38]) { w.set(70, y, 2, Shape.LoE, Mat.Ramp); w.set(71, y, 2, Shape.HiE, Mat.Ramp); }
    for (let y = q.y0; y <= q.y1; y++) for (let x = 79; x <= q.x1; x++) w.set(x, y, 3, Shape.Cube, Mat.Parking);
    for (const y of [37, 38]) { w.set(77, y, 3, Shape.LoE, Mat.Ramp); w.set(78, y, 3, Shape.HiE, Mat.Ramp); }
    for (const x of [73, 75]) { parking.push({ x: x + 0.5, y: q.y0 + 1, z: 3, h: Math.PI / 2 }); parking.push({ x: x + 0.5, y: q.y1, z: 3, h: -Math.PI / 2 }); }
    for (const x of [81, 83]) parking.push({ x: x + 0.5, y: q.y0 + 1, z: 4, h: Math.PI / 2 });
    parking.push({ x: 68.5, y: q.y0 + 1.5, z: GROUND, h: Math.PI / 2 });
    parking.push({ x: 68.5, y: q.y1 - 0.5, z: GROUND, h: -Math.PI / 2 });
  };
  const docks = (r: Rect, laneLo: number, laneHi: number) => {
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) ground(x, y, Mat.Wood);
    for (let cy = r.y0 + 2; cy <= r.y1 - 2; cy += 3) {
      if (cy >= laneLo - 1 && cy <= laneHi + 1) continue;
      for (let cx = r.x0 + 2; cx + 2 <= r.x1 - 1; cx += 5) {
        if (!rng.chance(0.7)) continue;
        const hgt = rng.chance(0.4) ? 2 : 1;
        const tint = rng.int(1, 5);
        const id = nextB++;
        for (let x = cx; x < cx + 3; x++) { for (let l = 2; l < 2 + hgt; l++) w.set(x, cy, l, Shape.Cube, Mat.Container, tint); w.bId[w.i2(x, cy)] = id; }
        if (hgt === 1 && free(cx - 1, cy) && rng.chance(0.6)) w.set(cx - 1, cy, 2, Shape.RampE, Mat.Stairs);
      }
    }
    if (r.y1 - r.y0 > 10) {
      parking.push({ x: r.x1 - 1.5, y: r.y0 + 1, z: GROUND, h: 0 });
      parking.push({ x: r.x0 + 2.5, y: r.y1, z: GROUND, h: Math.PI });
    }
  };
  const yard = (r: Rect) => {
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      ground(x, y, Mat.Dirt);
      if ((y < 80 || y > 89) && x > r.x0 + 1 && x < r.x1 - 1 && rng.chance(0.08)) { w.set(x, y, 2, Shape.Cube, Mat.Container, rng.int(1, 5)); w.bId[w.i2(x, y)] = nextB++; }
    }
    parking.push({ x: r.x0 + 2, y: r.y0 + 2.5, z: GROUND, h: Math.PI / 2 });
    parking.push({ x: r.x0 + 4, y: r.y1 - 1.5, z: GROUND, h: -Math.PI / 2 });
  };
  const promenade = (r: Rect) => {
    for (let y = r.y0 + 2; y <= r.y1 - 2; y++)
      for (let x = r.x0 + 1; x <= r.x1 - 1; x++) {
        if (x >= 35 && x <= 38) continue; // footbridge approach
        if ((x % 12) < 2) { ground(x, y, Mat.Plaza); continue; }
        ground(x, y, Mat.Grass);
        if (rng.chance(0.08)) w.set(x, y, 2, Shape.Cube, Mat.Tree);
      }
  };

  // --- lay out the blocks -------------------------------------------------------
  const xN = [[12, 35], [38, 61], [66, 87], [90, 115]];
  const yN = [[12, 27], [30, 45]];
  const xS = [[12, 35], [38, 61], [66, 87], [90, 99], [104, 115]];
  const yS = [[74, 93], [96, 115]];
  for (let xi = 0; xi < xN.length; xi++)
    for (let yi = 0; yi < yN.length; yi++) {
      const r = { x0: xN[xi][0], x1: xN[xi][1], y0: yN[yi][0], y1: yN[yi][1] };
      if (xi === 1 && yi === 1) centralPark(r);
      else if (xi === 2 && yi === 1) parkingDeck(r);
      else split(inner(r));
    }
  for (let xi = 0; xi < xS.length; xi++)
    for (let yi = 0; yi < yS.length; yi++) {
      const r = { x0: xS[xi][0], x1: xS[xi][1], y0: yS[yi][0], y1: yS[yi][1] };
      if (xi === 4) docks(r, 81, 88);
      else if (xi === 3 && yi === 0) yard(r);
      else if (xi === 3) split(inner(r, 1));
      else split(inner(r));
    }
  promenade({ x0: 12, x1: 61, y0: 50, y1: 55 });
  promenade({ x0: 66, x1: 115, y0: 50, y1: 55 });
  promenade({ x0: 12, x1: 61, y0: 64, y1: 69 });
  promenade({ x0: 66, x1: 99, y0: 64, y1: 69 });
  promenade({ x0: 104, x1: 115, y0: 64, y1: 69 });

  // --- drive-through lane and stunt ramps over the canal ------------------------------
  const carve = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (isRoad[w.i2(x, y)]) continue;
        for (let l = 2; l < LV; l++) w.set(x, y, l, Shape.Empty, 0);
        ground(x, y, Mat.Alley);
        w.bId[w.i2(x, y)] = 0;
      }
  };
  carve(66, 82, 87, 83);
  carve(90, 81, 99, 88);
  carve(104, 81, 115, 88);
  for (const y of [82, 83]) { w.set(98, y, 2, Shape.LoE, Mat.Ramp); w.set(99, y, 2, Shape.HiE, Mat.Ramp); }
  for (const y of [86, 87]) { w.set(105, y, 2, Shape.LoW, Mat.Ramp); w.set(104, y, 2, Shape.HiW, Mat.Ramp); }
  // a kicker by the river on the north promenade, aimed across the water
  for (const x of [80, 81]) {
    for (let y = 50; y <= 55; y++) { for (let l = 2; l < LV; l++) w.set(x, y, l, Shape.Empty, 0); ground(x, y, Mat.Plaza); }
    w.set(x, 54, 2, Shape.LoS, Mat.Ramp); w.set(x, 55, 2, Shape.HiS, Mat.Ramp);
  }
  for (const x of [80, 81]) for (let y = 64; y <= 69; y++) { for (let l = 2; l < LV; l++) w.set(x, y, l, Shape.Empty, 0); ground(x, y, Mat.Plaza); }

  // --- roof-to-roof ramps where neighbouring roofs differ by one level ----------------
  {
    const pairs = new Map<number, { x: number; y: number; d: number; l: number }[]>();
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const a = w.bId[w.i2(x, y)];
        if (!a) continue;
        const ta = w.topLevel(x, y);
        if (ta < 2 || ta >= LV - 1 || w.shape[w.idx(x, y, ta)] !== Shape.Cube) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          const b = w.bId[w.i2(nx, ny)];
          if (!b || b === a) continue;
          const tb = w.topLevel(nx, ny);
          if (tb !== ta + 1 || w.shape[w.idx(nx, ny, tb)] !== Shape.Cube) continue;
          const key = a * 65536 + b;
          let arr = pairs.get(key);
          if (!arr) pairs.set(key, (arr = []));
          arr.push({ x, y, d, l: ta + 1 });
        }
      }
    for (const arr of pairs.values()) {
      if (!rng.chance(0.85)) continue;
      const c = rng.pick(arr);
      if (w.getShape(c.x, c.y, c.l) === Shape.Empty) w.set(c.x, c.y, c.l, Shape.RampN + c.d, Mat.Stairs);
    }
  }

  // --- intersections ------------------------------------------------------------------
  const inters: Inter[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = w.i2(x, y);
      if (!interMark[i] || w.interId[i] >= 0) continue;
      let x1 = x, y1 = y;
      while (x1 + 1 < W && interMark[w.i2(x1 + 1, y)]) x1++;
      while (y1 + 1 < H && interMark[w.i2(x, y1 + 1)]) y1++;
      const id = inters.length;
      for (let yy = y; yy <= y1; yy++) for (let xx = x; xx <= x1; xx++) w.interId[w.i2(xx, yy)] = id;
      inters.push({ id, x0: x, y0: y, x1, y1, cx: (x + x1 + 1) / 2, cy: (y + y1 + 1) / 2, exits: [null, null, null, null], light: false, phase: rng.range(0, 18) });
    }
  for (const it of inters) {
    let n = 0;
    for (let d = 0; d < 4; d++) {
      const cells: { x: number; y: number }[] = [];
      if (d === 0 || d === 2) {
        const yy = d === 0 ? it.y0 - 1 : it.y1 + 1;
        for (let xx = it.x0; xx <= it.x1; xx++) if (w.inb(xx, yy) && w.laneDir[w.i2(xx, yy)] === d) cells.push({ x: xx, y: yy });
      } else {
        const xx = d === 1 ? it.x1 + 1 : it.x0 - 1;
        for (let yy = it.y0; yy <= it.y1; yy++) if (w.inb(xx, yy) && w.laneDir[w.i2(xx, yy)] === d) cells.push({ x: xx, y: yy });
      }
      if (!cells.length) continue;
      let cx = cells[0].x, cy = cells[0].y, dist = 0, to = -1;
      while (w.inb(cx, cy)) {
        const ii = w.interId[w.i2(cx, cy)];
        if (ii >= 0) { to = ii; break; }
        if (!isRoad[w.i2(cx, cy)]) break;
        cx += DIRX[d]; cy += DIRY[d]; dist++;
      }
      if (to < 0) continue;
      it.exits[d] = { dir: d, cells, to, dist };
      n++;
    }
    // only the big avenue crossings get signals; smaller junctions flow freely
    it.light = n >= 3 && (it.x1 - it.x0 + 1) * (it.y1 - it.y0 + 1) >= 16;
  }

  // --- navigation, pickup spots, spawns ---------------------------------------------------
  // --- world v2 features on the legacy island (real levels from here on) ----------------
  {
    const g = real.ground;
    // rails along the footbridge and the avenue bridge; fast cars can smash through
    for (let y = 56; y <= 63; y++) {
      real.setEdge(36, y, g, 3, Edge.Rail); real.setEdge(37, y, g, 1, Edge.Rail);
      real.setEdge(62, y, g, 3, Edge.Rail); real.setEdge(65, y, g, 1, Edge.Rail);
    }
    // one ladder per building where a wall of 2-4 storeys meets open ground
    const done = new Set<number>();
    for (let y = L0 + 1; y < L1; y++)
      for (let x = L0 + 1; x < L1; x++) {
        if (real.topLevel(x, y) !== g - 1 || isRoad[real.i2(x, y)]) continue;
        const gm = real.mat[real.idx(x, y, g - 1)];
        if (gm !== Mat.Alley && gm !== Mat.Pavement && gm !== Mat.Plaza) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + DIRX[d], ny = y + DIRY[d];
          const b = real.bId[real.i2(nx, ny)];
          if (!b || done.has(b)) continue;
          const t = real.topLevel(nx, ny);
          const storeys = t - g + 1;
          if (storeys < 2 || storeys > 4 || real.mat[real.idx(nx, ny, t)] !== Mat.Wall) continue;
          let solid = true;
          for (let l = g; l <= t; l++) if (real.shape[real.idx(nx, ny, l)] !== Shape.Cube) solid = false;
          if (!solid || !rng.chance(0.12)) continue;
          for (let l = g; l <= t; l++) real.setEdge(x, y, l, d, Edge.Ladder);
          done.add(b);
        }
      }
    // glass shelters on the promenades
    for (const yy of [52, 66]) for (let x = 24; x < 114; x += 12) {
      if (real.topLevel(x, yy) === g - 1 && real.mat[real.idx(x, yy, g - 1)] === Mat.Plaza) real.set(x, yy, g, Shape.Glass, Mat.GlassPane);
    }
  }
  const nav = new Nav(real);
  nav.flood(w.idx(10, 10, 1));
  const street: Spot[] = [], roof: Spot[] = [], high: Spot[] = [], car: Spot[] = [];
  const pave: P3[] = [];
  const laneCells: number[] = [], paveCells: number[] = [];
  for (let l = 1; l < LV; l++)
    for (let y = L0; y <= L1; y++)
      for (let x = L0; x <= L1; x++) {
        const i = w.idx(x, y, l);
        if (!nav.reach[i] || w.shape[i] !== Shape.Cube) continue;
        const m = w.mat[i];
        const p = { x: x + 0.5, y: y + 0.5, z: l + 1 };
        if (l === 1) {
          if (m === Mat.Alley || m === Mat.Plaza || m === Mat.Grass || m === Mat.Wood || m === Mat.Dirt) street.push({ ...p, cat: 'street' });
          if (m === Mat.Parking || m === Mat.Alley) car.push({ ...p, cat: 'car' });
          if (m === Mat.Pavement) { pave.push(p); paveCells.push(w.i2(x, y)); }
        } else if (m !== Mat.Stairs) {
          if (l >= 3 && m !== Mat.Parking) high.push({ ...p, cat: 'high' });
          else roof.push({ ...p, cat: 'roof' });
        }
      }
  for (let i = 0; i < W * H; i++) if (w.laneDir[i] >= 0) laneCells.push(i);
  const spots: Spot[] = [];
  const hi = spread(high, 8, rng);
  spots.push(...hi);
  const rf = spread(roof, 14, rng, hi);
  spots.push(...rf);
  const st = spread(street, 30, rng);
  spots.push(...st);
  spots.push(...spread(car, 10, rng));
  const spawns = spread(pave, 18, rng);

  // legacy heights -> world v2 heights
  for (const p of parking) p.z += 1;
  // drop parking sockets that random scenery landed on (the map validator found one)
  for (let i = parking.length - 1; i >= 0; i--) {
    const n = nav.nodeAt(parking[i].x, parking[i].y, parking[i].z);
    if (n < 0 || !nav.reach[n]) parking.splice(i, 1);
  }
  for (const p of spots) p.z += 1;
  for (const p of spawns) p.z += 1;
  // a first zone so the zone system has real data: the whole island is one district
  real.zones.push({ type: 'district', name: 'Legacy Island', x0: L0, y0: L0, x1: L1, y1: L1, l0: 0, l1: LV });
  return { world: real, nav, inters, parking, spawns, spots, laneCells, paveCells };
}

/** Shortest road distance from every intersection to the target intersection. */
export function routeDist(inters: Inter[], target: number): Float32Array {
  const dist = new Float32Array(inters.length).fill(1e9);
  dist[target] = 0;
  const done = new Uint8Array(inters.length);
  for (;;) {
    let u = -1, best = 1e9;
    for (let i = 0; i < inters.length; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    // edges are symmetric on this map (every road is two-way)
    for (const e of inters[u].exits) if (e && dist[u] + e.dist + 3 < dist[e.to]) dist[e.to] = dist[u] + e.dist + 3;
  }
  return dist;
}
