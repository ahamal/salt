// Shapes for a city of temples: stepped plinths, stupas, pagodas, stone towers, hills, sunken
// water spouts, ponds, Newari houses and courtyards. Each stamp builds blocks and sloping
// ground through the City and the height-field tool, and records a zone saying what it is.
//
// Sacred buildings (plinths, stupas, temples, shrines) are built to last: no glass, no rails
// or fences, nothing that breaks. They are given no building id, so the passes that put
// ladders, roof steps and pickups on buildings leave them alone.
import { Shape, Mat, Edge, DIRX, DIRY, TOP_PLANE, TOP_DOME, TOP_TENT } from '../sim/world';
import { heightfield } from './heightfield';
import { City, Rect, USE, inset } from './city';

export type Face = 0 | 1 | 2 | 3;
const rw = (r: Rect) => r.x1 - r.x0 + 1, rh = (r: Rect) => r.y1 - r.y0 + 1;
const square = (cx: number, cy: number, side: number): Rect => { const h = (side - 1) / 2; return { x0: cx - Math.floor(h), y0: cy - Math.floor(h), x1: cx + Math.ceil(h), y1: cy + Math.ceil(h) }; };
const smooth = (u: number) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };

export class Shapes {
  constructor(private c: City) {}
  private get w() { return this.c.w; }
  /** The ground a stamp stands on: the height of the land at the middle of its rectangle. */
  private zAt(r: Rect) { return this.c.base[this.c.i2(Math.floor((r.x0 + r.x1) / 2), Math.floor((r.y0 + r.y1) / 2))]; }
  private own(x: number, y: number, use = USE.Built) { if (this.w.inb(x, y)) this.c.use[this.c.i2(x, y)] = use; }
  private place(kind: string, name: string, r: Rect, l0: number, l1: number, more: Record<string, number | string> = {}) {
    this.w.zones.push({ type: 'place', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0, l1, params: { kind, ...more } });
  }
  /** Something drawn and never collided with. Its box is what the audit checks is out of reach. */
  deco(kind: string, box: { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number }, p: Record<string, number | string> = {}) {
    this.w.zones.push({ type: 'deco', name: kind, x0: Math.floor(box.x0), y0: Math.floor(box.y0), x1: Math.floor(box.x1 - 1e-6), y1: Math.floor(box.y1 - 1e-6), l0: Math.floor(box.z0), l1: Math.floor(box.z1), params: { kind, bx0: box.x0, by0: box.y0, bx1: box.x1, by1: box.y1, bz0: box.z0, bz1: box.z1, ...p } });
  }
  /** A solid box of blocks from level z up, `high` levels. */
  private box(r: Rect, z: number, high: number, mat: number, tint = 0, id = 0) {
    this.c.each(r, (x, y) => {
      for (let l = z; l < z + high && l < this.w.lv; l++) this.w.set(x, y, l, Shape.Cube, mat, tint);
      this.own(x, y);
      if (id) this.w.bId[this.c.i2(x, y)] = id;
    });
  }

  /**
   * A stepped platform: `tiers` levels, each one block in from the one below on every side,
   * with a flight of steps up the middle of each face listed. Every tier can be walked.
   * Returns the top tier's rectangle and the height of its floor.
   */
  plinth(r: Rect, tiers: number, stairs: Face[], mat: number = Mat.Stone, o: { name?: string; kind?: string; guards?: boolean; zone?: boolean } = {}): { top: Rect; z: number } {
    const w = this.w, z = this.zAt(r);
    for (let k = 0; k < tiers; k++) this.c.each(inset(r, k), (x, y) => { w.set(x, y, z + k, Shape.Cube, mat); this.c.clearAbove(x, y, z + k + 1); this.own(x, y); });
    for (const f of stairs) {
      const W = f === 0 || f === 2 ? rw(r) : rh(r), sw = W % 2 === 0 ? 2 : W >= 7 ? 3 : 1, s0 = (W - sw) / 2;
      for (let k = 0; k < tiers; k++) {
        for (let a = -1; a <= sw; a++) {
          const u = s0 + a;
          const x = f === 0 || f === 2 ? r.x0 + u : f === 1 ? r.x1 - k : r.x0 + k, y = f === 1 || f === 3 ? r.y0 + u : f === 0 ? r.y0 + k : r.y1 - k;
          if (a >= 0 && a < sw) w.set(x, y, z + k, Shape.StairN + ((f + 2) & 3), mat);
          else if (o.guards && k > 0) {
            // a guardian on its block each side of the steps, on every tier
            // (on a pedestal two blocks high, so nobody can hop up into the carving)
            w.set(x, y, z + k, Shape.Cube, mat); w.set(x, y, z + k + 1, Shape.Cube, Mat.Stone); w.set(x, y, z + k + 2, Shape.Cube, Mat.Stone);
            this.deco('figure', { x0: x + 0.15, y0: y + 0.15, x1: x + 0.85, y1: y + 0.85, z0: z + k + 3, z1: z + k + 3.9 }, { x: x + 0.5, y: y + 0.5, z: z + k + 3, size: 0.7, face: f });
          }
        }
      }
    }
    const top = inset(r, tiers - 1);
    if (o.zone !== false) this.place(o.kind ?? 'plinth', o.name ?? 'Plinth', r, z, z + tiers + 1);
    return { top, z: z + tiers };
  }

  /**
   * A stupa: a stepped square platform with steps on all four sides, a great white dome on it,
   * a gilded block (the harmika) on the crown with the eyes painted on its four faces, and a
   * spire of rings above.
   */
  stupa(cx: number, cy: number, o: { name?: string; terraces?: number; base?: number; domeR?: number; domeH?: number; harmika?: number; spireH?: number; kind?: string } = {}) {
    const terraces = o.terraces ?? 3, base = o.base ?? 21, R = o.domeR ?? 7.5, H = o.domeH ?? 5, hk = o.harmika ?? 3, spireH = o.spireH ?? 6;
    const r = square(cx, cy, base);
    const { top, z } = terraces > 0 ? this.plinth(r, terraces, [0, 1, 2, 3], Mat.Whitewash, { zone: false }) : { top: r, z: this.zAt(r) };
    const mx = cx + 0.5, my = cy + 0.5;
    heightfield(this.w, top.x0, top.y0, top.x1, top.y1, (x, y) => { const d = Math.hypot(x - mx, y - my) / R; return z + (d < 1 ? H * Math.sqrt(1 - d * d) : 0); }, { mat: Mat.Whitewash, floor: z, under: z, each: (x, y) => this.own(x, y) });
    // the harmika stands through the crown, two levels clear of it
    const crown = Math.floor(z + H), hr = square(cx, cy, hk);
    this.c.each(hr, (x, y) => { for (let l = z; l < crown + 2 && l < this.w.lv; l++) this.w.set(x, y, l, Shape.Cube, l >= crown ? Mat.Gilt : Mat.Whitewash); this.c.clearAbove(x, y, crown + 2); });
    const ht = crown + 2;
    this.deco('eyes', { x0: hr.x0, y0: hr.y0, x1: hr.x1 + 1, y1: hr.y1 + 1, z0: crown, z1: ht }, { x: mx, y: my, z: crown + 1, size: hk });
    this.deco('spire', { x0: mx - hk * 0.45, y0: my - hk * 0.45, x1: mx + hk * 0.45, y1: my + hk * 0.45, z0: ht, z1: ht + spireH }, { x: mx, y: my, z: ht, h: spireH, r: hk * 0.42 });
    this.place(o.kind ?? 'stupa', o.name ?? 'Stupa', r, z - terraces, ht + spireH, { cx: mx, cy: my, top: ht + spireH });
  }

  /**
   * A tiered temple: a stepped platform, then brick storeys one above another, each smaller
   * than the one below, each under a tiled roof that slopes on all four sides and overhangs
   * the walls. The lowest roof is gentle enough to walk on.
   */
  pagoda(cx: number, cy: number, o: { name?: string; plinthTiers?: number; base?: number; tiers?: number; storeyH?: number; eave?: number; pitch?: number; stairs?: Face[]; guards?: boolean; body?: number; kind?: string } = {}) {
    const pt = o.plinthTiers ?? 3, base = o.base ?? 13, tiers = o.tiers ?? 3, sh = o.storeyH ?? 2, eave = o.eave ?? 1, pitch = o.pitch ?? 0.8;
    const r = square(cx, cy, base);
    const { top, z } = pt > 0 ? this.plinth(r, pt, o.stairs ?? [2], Mat.Brick, { zone: false, guards: o.guards }) : { top: r, z: this.zAt(r) };
    // the body: as wide as leaves a walk round it on the platform, and narrow enough to step in once a roof
    let side = o.body ?? Math.max(1, Math.min(rw(top) - 2, 2 * tiers - 1));
    if (side % 2 === 0) side--;
    let zb = z, peak = z;
    for (let i = 0; i < tiers; i++) {
      const s = Math.max(1, side - 2 * i), body = square(cx, cy, s), next = i + 1 < tiers ? square(cx, cy, Math.max(1, side - 2 * (i + 1))) : null;
      // (the ground storey is never less than two levels, so there is room to walk under its eaves)
      const high = i === 0 ? Math.max(2, sh) : sh;
      this.box(body, zb, high, Mat.Brick);
      const wallTop = zb + high, roof = { x0: body.x0 - eave, y0: body.y0 - eave, x1: body.x1 + eave, y1: body.y1 + eave };
      const p = i === 0 && tiers > 1 ? Math.min(pitch, 0.6) : pitch;
      // rising from the eave by the pitch, meeting the top of the wall where it crosses it
      const hgt = (x: number, y: number) => wallTop - p * eave + p * Math.max(0, Math.min(x - roof.x0, roof.x1 + 1 - x, y - roof.y0, roof.y1 + 1 - y));
      const inBody = (x: number, y: number) => x >= body.x0 && x <= body.x1 && y >= body.y0 && y <= body.y1;
      const inNext = (x: number, y: number) => !!next && s > 1 && x >= next.x0 && x <= next.x1 && y >= next.y0 && y <= next.y1;
      // the overhang has air under it; over the walls the roof sits on them
      heightfield(this.w, roof.x0, roof.y0, roof.x1, roof.y1, hgt, { mat: Mat.Tile, under: false, keepAbove: true, where: (x, y) => !inBody(x, y), each: (x, y) => this.own(x, y) });
      heightfield(this.w, body.x0, body.y0, body.x1, body.y1, hgt, { mat: Mat.Tile, under: wallTop, keepAbove: true, where: (x, y) => !inNext(x, y) });
      // (struts only where nobody walks under the eave: over a lower roof, not over the platform)
      if (i > 0) this.deco('struts', { x0: roof.x0, y0: roof.y0, x1: roof.x1 + 1, y1: roof.y1 + 1, z0: wallTop - 1, z1: wallTop }, { x0: body.x0, y0: body.y0, x1: body.x1 + 1, y1: body.y1 + 1, z: wallTop - p * eave, eave });
      peak = wallTop + p * (s / 2);
      zb = wallTop;
    }
    this.deco('finial', { x0: cx + 0.3, y0: cy + 0.3, x1: cx + 0.7, y1: cy + 0.7, z0: peak, z1: peak + 1.4 }, { x: cx + 0.5, y: cy + 0.5, z: peak, h: 1.4 });
    this.place(o.kind ?? 'temple', o.name ?? 'Temple', r, z - pt, Math.ceil(peak + 1.4));
  }

  /** A stone temple tower on a platform: a square shaft whose top curves in to a point, with a small pavilion block at each corner of the platform. */
  shikhara(cx: number, cy: number, o: { name?: string; size?: number; h?: number; plinthTiers?: number; stairs?: Face[] } = {}) {
    const size = o.size ?? 7, h = o.h ?? 9, pt = o.plinthTiers ?? 2;
    const r = square(cx, cy, size + 2 + 2 * pt);
    const { top, z } = this.plinth(r, pt, o.stairs ?? [2], Mat.Stone, { zone: false });
    const shaft = square(cx, cy, size), hs = Math.floor(h / 2), mx = cx + 0.5, my = cy + 0.5, half = size / 2;
    this.box(shaft, z, hs, Mat.Stone);
    heightfield(this.w, shaft.x0, shaft.y0, shaft.x1, shaft.y1, (x, y) => z + hs + (h - hs) * (1 - Math.pow(Math.min(1, Math.max(Math.abs(x - mx), Math.abs(y - my)) / half), 1.6)), { mat: Mat.Stone, floor: z + hs, under: z + hs, keepAbove: true });
    for (const [px, py] of [[top.x0, top.y0], [top.x1, top.y0], [top.x1, top.y1], [top.x0, top.y1]]) {
      this.w.set(px, py, z, Shape.Cube, Mat.Stone);
      this.deco('finial', { x0: px + 0.3, y0: py + 0.3, x1: px + 0.7, y1: py + 0.7, z0: z + 1, z1: z + 1.8 }, { x: px + 0.5, y: py + 0.5, z: z + 1, h: 0.8 });
    }
    this.deco('finial', { x0: mx - 0.2, y0: my - 0.2, x1: mx + 0.2, y1: my + 0.2, z0: z + h, z1: z + h + 1.2 }, { x: mx, y: my, z: z + h, h: 1.2 });
    this.place('temple', o.name ?? 'Temple', r, z - pt, Math.ceil(z + h + 1.2));
  }

  /**
   * A smooth grassy hill, highest at (cx, cy). It leaves roads alone, and fades into the
   * ground round it. With `steps`, a stone-paved way `width` wide runs straight up it from
   * the given side to the top.
   */
  hill(cx: number, cy: number, r: number, h: number, o: { name?: string; mat?: number; steps?: { from: Face; width: number }; flat?: number } = {}) {
    const c = this.c, G = c.G, mx = cx + 0.5, my = cy + 0.5, flat = o.flat ?? 0;
    const R: Rect = { x0: Math.floor(cx - r), y0: Math.floor(cy - r), x1: Math.ceil(cx + r), y1: Math.ceil(cy + r) };
    const st = o.steps;
    const onSteps = (x: number, y: number) => {
      if (!st) return false;
      const along = st.from === 1 ? x - cx : st.from === 3 ? cx - x : st.from === 2 ? y - cy : cy - y, across = st.from === 1 || st.from === 3 ? y - cy : x - cx;
      return along >= 0 && Math.abs(across) <= (st.width - 1) / 2;
    };
    // (level on top for `flat` blocks round the middle, so something can be built there)
    // The way up is a straight even climb from the foot to the top, whatever the hill does beside
    // it: banked up where the hill is shallow, cut in where it is steep, so it can always be walked.
    const lat = (x: number, y: number) => {
      if (!st) return false;
      const along = st.from === 1 ? x - mx : st.from === 3 ? mx - x : st.from === 2 ? y - my : my - y, across = st.from === 1 || st.from === 3 ? y - my : x - mx;
      return along >= 0 && Math.abs(across) <= st.width / 2 + 0.01;
    };
    const u = (x: number, y: number) => 1 - Math.max(0, Math.hypot(x - mx, y - my) - flat) / (r - flat);
    heightfield(this.w, R.x0, R.y0, R.x1, R.y1, (x, y) => G + h * (lat(x, y) ? Math.max(0, Math.min(1, u(x, y))) : smooth(u(x, y))), {
      mat: o.mat ?? Mat.Grass, side: Mat.Dirt, floor: G,
      where: (x, y) => c.use[c.i2(x, y)] !== USE.Road && c.use[c.i2(x, y)] !== USE.Water,
      each: (x, y, top) => {
        this.own(x, y, USE.Walk);
        // (level ground on the hill is ground like any other: things can be built on it)
        if (this.w.shape[this.w.idx(x, y, top)] === Shape.Cube) c.base[c.i2(x, y)] = top + 1;
        if (onSteps(x, y)) for (let l = Math.max(0, top - 4); l <= top; l++) { const i = this.w.idx(x, y, l); if (this.w.shape[i]) this.w.mat[i] = Mat.Stone; }
      },
    });
    this.place('hill', o.name ?? 'Hill', R, G, Math.ceil(G + h), { cx: mx, cy: my, top: G + h });
  }

  /**
   * A sunken water spout: a stone court one level below the street, steps down into it on one
   * side, a basin of shallow water against the far wall and a stone spout over it.
   */
  hiti(r: Rect, o: { name?: string; stairs?: Face } = {}) {
    const w = this.w, z = this.zAt(r), f = o.stairs ?? 2;
    this.c.each(r, (x, y) => { w.set(x, y, z - 1, Shape.Cube, Mat.Stone); this.own(x, y); });
    const pit = inset(r, 1);
    this.c.each(pit, (x, y) => { w.set(x, y, z - 1, Shape.Empty, 0); w.set(x, y, z - 2, Shape.Cube, Mat.Stone); });
    // steps down in the middle of the chosen side, rising towards the street
    const mid = f === 0 || f === 2 ? Math.floor((pit.x0 + pit.x1) / 2) : Math.floor((pit.y0 + pit.y1) / 2);
    for (const a of [mid, mid + 1]) {
      const x = f === 0 || f === 2 ? a : f === 1 ? pit.x1 : pit.x0, y = f === 1 || f === 3 ? a : f === 0 ? pit.y0 : pit.y1;
      if (x >= pit.x0 && x <= pit.x1 && y >= pit.y0 && y <= pit.y1) w.set(x, y, z - 1, Shape.StairN + f, Mat.Stone);
    }
    // the basin, against the wall opposite the steps
    const b = (f + 2) & 3;
    for (const a of [mid, mid + 1]) {
      const x = b === 0 || b === 2 ? a : b === 1 ? pit.x1 : pit.x0, y = b === 1 || b === 3 ? a : b === 0 ? pit.y0 : pit.y1;
      if (x >= pit.x0 && x <= pit.x1 && y >= pit.y0 && y <= pit.y1) w.set(x, y, z - 2, Shape.Cube, Mat.Pool);
    }
    this.place('hiti', o.name ?? 'Water spout', r, z - 1, z);
  }

  /** A square pond inside a stone kerb, with an island in the middle carrying a small temple, and a causeway to it from one side. */
  pond(r: Rect, o: { name?: string; from?: Face; temple?: string } = {}) {
    const c = this.c, z = this.zAt(r), from = o.from ?? 2;
    c.walk(r, Mat.Stone);
    c.water(inset(r, 1));
    const cx = Math.floor((r.x0 + r.x1) / 2), cy = Math.floor((r.y0 + r.y1) / 2);
    const isle = square(cx, cy, 5);
    c.land(isle, z, Mat.Stone); c.each(isle, (x, y) => this.own(x, y, USE.Walk));
    const way: Rect = from === 2 ? { x0: cx, y0: isle.y1 + 1, x1: cx, y1: r.y1 - 1 } : from === 0 ? { x0: cx, y0: r.y0 + 1, x1: cx, y1: isle.y0 - 1 } : from === 1 ? { x0: isle.x1 + 1, y0: cy, x1: r.x1 - 1, y1: cy } : { x0: r.x0 + 1, y0: cy, x1: isle.x0 - 1, y1: cy };
    c.land(way, z, Mat.Stone); c.each(way, (x, y) => this.own(x, y, USE.Walk));
    this.pagoda(cx, cy, { name: o.temple ?? 'Island temple', plinthTiers: 0, base: 5, tiers: 1, body: 3, kind: 'shrine' });
    this.place('pond', o.name ?? 'Pond', r, z - 2, z);
  }

  /**
   * A tall white tower, eight-sided: its corners are cut diagonally, so it is drawn exactly as
   * it collides. A ladder runs up one face to the top, where a railed gallery goes round it.
   */
  roundTower(cx: number, cy: number, half: number, h: number, o: { name?: string; ladder?: Face } = {}) {
    const w = this.w, c = this.c, z = c.base[c.i2(cx, cy)], r = square(cx, cy, half * 2 + 1), lf = o.ladder ?? 2;
    const id = c.newId();
    c.each(r, (x, y) => {
      const ex = x === r.x0 ? -1 : x === r.x1 ? 1 : 0, ey = y === r.y0 ? -1 : y === r.y1 ? 1 : 0;
      // (the solid half of each corner block is the one towards the middle)
      const shape = ex && ey ? (ex < 0 ? (ey < 0 ? Shape.DiagSE : Shape.DiagNE) : ey < 0 ? Shape.DiagSW : Shape.DiagNW) : Shape.Cube;
      for (let l = z; l < z + h && l < w.lv; l++) w.set(x, y, l, shape, Mat.Whitewash);
      this.own(x, y); w.bId[c.i2(x, y)] = id;
    });
    // the gallery: a ring of open decking level with the top, railed on the outside, with a gap over the ladder
    const lx = lf === 1 ? r.x1 + 1 : lf === 3 ? r.x0 - 1 : cx, ly = lf === 2 ? r.y1 + 1 : lf === 0 ? r.y0 - 1 : cy;
    const g = { x0: r.x0 - 1, y0: r.y0 - 1, x1: r.x1 + 1, y1: r.y1 + 1 };
    c.each(g, (x, y) => {
      if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return;
      if (x === lx && y === ly) return;
      if ((x === g.x0 || x === g.x1) && (y === g.y0 || y === g.y1)) return;
      w.set(x, y, z + h - 1, Shape.Grate, Mat.GrateMesh);
      for (let d = 0; d < 4; d++) { const nx = x + DIRX[d], ny = y + DIRY[d]; if (nx < g.x0 || nx > g.x1 || ny < g.y0 || ny > g.y1) w.setEdge(x, y, z + h, d, Edge.Rail); }
    });
    for (let l = z; l < z + h; l++) w.setEdge(lx, ly, l, (lf + 2) & 3, Edge.Ladder);
    // a lantern two blocks high on the top, too tall to hop on to, carries the pinnacle
    for (let l = z + h; l < z + h + 2 && l < w.lv; l++) w.set(cx, cy, l, Shape.Cube, Mat.Whitewash);
    this.deco('finial', { x0: cx + 0.2, y0: cy + 0.2, x1: cx + 0.8, y1: cy + 0.8, z0: z + h + 2, z1: z + h + 3.8 }, { x: cx + 0.5, y: cy + 0.5, z: z + h + 2, h: 1.8 });
    this.place('tower', o.name ?? 'Tower', g, z, z + h + 4, { cx: cx + 0.5, cy: cy + 0.5 });
  }

  /**
   * A Newari house: brick, three to five storeys, a band of carved windows on each upper
   * storey, and either a tiled roof with a ridge along the lot's long side or a flat roof
   * terrace with a rail. Returns its building id.
   */
  newariHouse(lot: Rect, storeys: number, o: { roof?: 'tile' | 'flat' | 'none'; tint?: number; ladder?: boolean } = {}): number {
    const c = this.c, w = this.w, z = this.zAt(lot), id = c.newId();
    const kind = o.roof ?? (c.rng.chance(0.5) ? 'tile' : 'flat');
    this.box(lot, z, storeys, Mat.Brick, o.tint ?? 0, id);
    const top = z + storeys;
    if (kind === 'flat') { c.publicRoof(id); if (o.ladder !== false && storeys <= 4) c.needLadder(id); }
    else if (kind === 'tile') {
      // a ridge along the long side: the roof rises from both long edges to the middle
      const long = rw(lot) >= rh(lot), span = long ? rh(lot) : rw(lot);
      const p = Math.min(0.5, 1.5 / (span / 2));
      heightfield(w, lot.x0, lot.y0, lot.x1, lot.y1, (x, y) => top + p * (long ? Math.min(y - lot.y0, lot.y1 + 1 - y) : Math.min(x - lot.x0, lot.x1 + 1 - x)), { mat: Mat.Tile, floor: top, under: top, keepAbove: true });
    }
    // carved windows: a dark timber band on each storey above the street
    for (let s = 1; s < storeys; s++) this.deco('windows', { x0: lot.x0, y0: lot.y0, x1: lot.x1 + 1, y1: lot.y1 + 1, z0: z + s, z1: z + s + 1 }, { z: z + s + 0.28 });
    return id;
  }

  /**
   * A bahal: houses in a ring round an open brick court, entered by a covered passage through
   * one side, with a small shrine in the middle if asked for.
   */
  courtyard(r: Rect, o: { name?: string; storeys?: number; depth?: number; gate?: Face; shrine?: boolean; roof?: 'tile' | 'flat' } = {}) {
    const c = this.c, w = this.w, z = this.zAt(r), t = o.depth ?? 3, st = o.storeys ?? 3, gf = o.gate ?? 2;
    const court = inset(r, t);
    c.each(court, (x, y) => { w.set(x, y, z - 1, Shape.Cube, Mat.Brick); this.own(x, y, USE.Walk); });
    const wings: Rect[] = [{ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y0 + t - 1 }, { x0: r.x0, y0: r.y1 - t + 1, x1: r.x1, y1: r.y1 }, { x0: r.x0, y0: r.y0 + t, x1: r.x0 + t - 1, y1: r.y1 - t }, { x0: r.x1 - t + 1, y0: r.y0 + t, x1: r.x1, y1: r.y1 - t }];
    const tiled = (o.roof ?? 'tile') === 'tile';
    for (const wing of wings) this.newariHouse(wing, st, { roof: tiled ? 'none' : 'flat', ladder: false });
    // one roof over the whole ring, rising from the street side and from the court to a ridge between
    if (tiled) {
      const top = z + st, p = Math.min(0.5, 1.5 / (t / 2));
      heightfield(w, r.x0, r.y0, r.x1, r.y1, (x, y) => top + p * Math.max(0, Math.min(x - r.x0, r.x1 + 1 - x, y - r.y0, r.y1 + 1 - y, Math.max(court.x0 - x, x - court.x1 - 1, court.y0 - y, y - court.y1 - 1))),
        { mat: Mat.Tile, floor: top, under: top, keepAbove: true, where: (x, y) => !(x >= court.x0 && x <= court.x1 && y >= court.y0 && y <= court.y1) });
    }
    // the passage: one block wide and one high, through the middle of the gate side
    const mx = Math.floor((r.x0 + r.x1) / 2), my = Math.floor((r.y0 + r.y1) / 2);
    const pass: Rect = gf === 2 ? { x0: mx, y0: r.y1 - t + 1, x1: mx, y1: r.y1 } : gf === 0 ? { x0: mx, y0: r.y0, x1: mx, y1: r.y0 + t - 1 } : gf === 1 ? { x0: r.x1 - t + 1, y0: my, x1: r.x1, y1: my } : { x0: r.x0, y0: my, x1: r.x0 + t - 1, y1: my };
    c.each(pass, (x, y) => { w.set(x, y, z, Shape.Empty, 0); w.set(x, y, z - 1, Shape.Cube, Mat.Brick); });
    // (and the ground just outside the gate is kept clear, so nothing is built across the way in)
    const dx = gf === 1 ? 1 : gf === 3 ? -1 : 0, dy = gf === 2 ? 1 : gf === 0 ? -1 : 0;
    for (let k = 1; k <= 2; k++) { const ox = (gf === 1 ? pass.x1 : pass.x0) + dx * k, oy = (gf === 2 ? pass.y1 : pass.y0) + dy * k; if (w.inb(ox, oy) && c.use[c.i2(ox, oy)] === USE.Free) { c.use[c.i2(ox, oy)] = USE.Walk; w.set(ox, oy, z - 1, Shape.Cube, Mat.Brick); } }
    w.zones.push({ type: 'interior', name: (o.name ?? 'Courtyard') + ' passage', x0: pass.x0, y0: pass.y0, x1: pass.x1, y1: pass.y1, l0: z, l1: z, params: { radius: 4 } });
    if (o.shrine) this.shrine(mx, my);
    this.place('courtyard', o.name ?? 'Courtyard', r, z, z + st + 2);
  }

  /** A wayside shrine: a small white stupa one block square on a stone step. */
  shrine(x: number, y: number, name = 'Shrine') {
    const w = this.w, z = this.c.base[this.c.i2(x, y)];
    w.set(x, y, z, Shape.Cube, Mat.Whitewash); this.c.clearAbove(x, y, z + 1); this.own(x, y);
    this.deco('spire', { x0: x + 0.2, y0: y + 0.2, x1: x + 0.8, y1: y + 0.8, z0: z + 1, z1: z + 2.3 }, { x: x + 0.5, y: y + 0.5, z: z + 1, h: 1.3, r: 0.3, dome: 1 });
    this.place('shrine', name, { x0: x, y0: y, x1: x, y1: y }, z, z + 2);
  }

  /** A ceremonial gate across a road: two posts and a tiled lintel, high enough to drive under. The rectangle is the whole span, posts included. */
  gate(r: Rect, o: { name?: string; clear?: number } = {}) {
    const w = this.w, c = this.c, long = rw(r) >= rh(r), clear = o.clear ?? 3;
    const z = c.G;
    const posts: Rect[] = long ? [{ x0: r.x0, y0: r.y0, x1: r.x0, y1: r.y1 }, { x0: r.x1, y0: r.y0, x1: r.x1, y1: r.y1 }] : [{ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y0 }, { x0: r.x0, y0: r.y1, x1: r.x1, y1: r.y1 }];
    for (const p of posts) c.each(p, (x, y) => { for (let l = z; l < z + clear; l++) w.set(x, y, l, Shape.Cube, Mat.Whitewash); this.own(x, y); });
    c.each(r, (x, y) => w.set(x, y, z + clear, Shape.Cube, Mat.Whitewash));
    const top = z + clear + 1, span = long ? rh(r) : rw(r), p = Math.min(0.6, 1 / (span / 2));
    heightfield(w, r.x0, r.y0, r.x1, r.y1, (x, y) => top + p * (long ? Math.min(y - r.y0, r.y1 + 1 - y) : Math.min(x - r.x0, r.x1 + 1 - x)), { mat: Mat.Tile, floor: top, under: top, keepAbove: true });
    this.place('gate', o.name ?? 'Gate', r, z, top + 1);
  }

  /**
   * A round stupa, as round as it is in life: stepped terraces of many sides with a flight of
   * steps on each of the four quarters, a low drum, a true half-sphere of a dome, the gilded
   * crown with the eyes on its four faces, and the spire. All of it free-form solids.
   */
  roundStupa(cx: number, cy: number, o: { name?: string; terraces?: number; r?: number; step?: number; sides?: number; spireH?: number; harmika?: number; z?: number } = {}) {
    // (G here is the ground it stands on: the street, or the top of a hill)
    const w = this.w, G = o.z ?? this.c.G, T = o.terraces ?? 3, R0 = o.r ?? 12, step = o.step ?? 2, N = o.sides ?? 24, hk = o.harmika ?? 2.4;
    const ngon = (r: number, n = N, rot = 0) => { const px: number[] = [], py: number[] = []; for (let k = 0; k < n; k++) { px.push(cx + Math.cos((k / n) * Math.PI * 2 + rot) * r); py.push(cy + Math.sin((k / n) * Math.PI * 2 + rot) * r); } return { px, py }; };
    for (let k = 0; k < T; k++) w.addSolid({ ...ngon(R0 - k * step, N, Math.PI / N), z0: G, z1: G + k + 1, mat: Mat.Whitewash, group: 0 });
    const rTop = R0 - (T - 1) * step;
    // steps on the four quarters: an even climb from the ground outside the lowest terrace to the top one
    for (let q = 0; q < 4; q++) {
      // (one level for every `step` of the way in, so the flight meets the edge of each terrace exactly at its top)
      const a = (q * Math.PI) / 2, ux = Math.cos(a), uy = Math.sin(a), rOut = R0 * Math.cos(Math.PI / N) + step, rIn = rTop * Math.cos(Math.PI / N), hw = 1.3, g = 1 / step;
      const P = (rad: number, side: number) => ({ x: cx + ux * rad - uy * side, y: cy + uy * rad + ux * side });
      const c0 = P(rOut, -hw), c1 = P(rOut, hw), c2 = P(rIn, hw), c3 = P(rIn, -hw);
      w.addSolid({ px: [c0.x, c1.x, c2.x, c3.x], py: [c0.y, c1.y, c2.y, c3.y], z0: G, z1: G, top: TOP_PLANE, a: -ux * g, b: -uy * g, cx: cx + ux * rOut, cy: cy + uy * rOut, mat: Mat.Stone });
    }
    const rd = rTop - step, zd = G + T + 1;
    w.addSolid({ ...ngon(rd, N, Math.PI / N), z0: G, z1: zd, mat: Mat.Whitewash });
    const rDome = rd - 0.5;
    w.addSolid({ ...ngon(rDome, 32), z0: G, z1: zd, top: TOP_DOME, cx, cy, r: rDome, h: rDome, mat: Mat.Whitewash });
    const crown = zd + rDome, ht = crown + 2;
    w.addSolid({ px: [cx - hk / 2, cx + hk / 2, cx + hk / 2, cx - hk / 2], py: [cy - hk / 2, cy - hk / 2, cy + hk / 2, cy + hk / 2], z0: G, z1: ht, mat: Mat.Gilt });
    const spireH = o.spireH ?? 6;
    this.deco('eyes', { x0: cx - hk / 2, y0: cy - hk / 2, x1: cx + hk / 2, y1: cy + hk / 2, z0: crown, z1: ht }, { x: cx, y: cy, z: crown + 1, size: hk });
    this.deco('spire', { x0: cx - hk * 0.45, y0: cy - hk * 0.45, x1: cx + hk * 0.45, y1: cy + hk * 0.45, z0: ht, z1: ht + spireH }, { x: cx, y: cy, z: ht, h: spireH, r: hk * 0.42 });
    // the ground it stands on is taken, out to the foot of the steps
    this.c.each({ x0: Math.floor(cx - R0 - 1.5), y0: Math.floor(cy - R0 - 1.5), x1: Math.ceil(cx + R0 + 1.5), y1: Math.ceil(cy + R0 + 1.5) }, (x, y) => { if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R0 + 0.3) this.own(x, y); });
    const q = R0 * 0.7; // (the square that fits inside its round foot: the corners of a box round it are open ground)
    this.place('stupa', o.name ?? 'Stupa', { x0: Math.floor(cx - q), y0: Math.floor(cy - q), x1: Math.ceil(cx + q) - 1, y1: Math.ceil(cy + q) - 1 }, G, Math.ceil(ht + spireH), { cx, cy, top: ht + spireH, rTop, zTop: G + T });
    return { top: ht + spireH, rTop, zTop: G + T, rOut: R0 + step };
  }

  // ---------------------------------------------------------------- temples at any angle (free-form solids)
  /** The corners of a square of half-width `half` centred at (cx, cy), turned by `ang`. */
  private sq(cx: number, cy: number, half: number, ang: number) {
    const c = Math.cos(ang), s = Math.sin(ang), px: number[] = [], py: number[] = [];
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { px.push(cx + (u * c - v * s) * half); py.push(cy + (u * s + v * c) * half); }
    return { px, py };
  }
  /** Take the ground under a turned square, so nothing else is put there. */
  private ownSq(cx: number, cy: number, half: number, ang: number) {
    const c = Math.cos(ang), s = Math.sin(ang), r = Math.ceil(half * 1.5);
    this.c.each({ x0: Math.floor(cx - r), y0: Math.floor(cy - r), x1: Math.ceil(cx + r), y1: Math.ceil(cy + r) }, (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (Math.abs(dx * c + dy * s) <= half + 0.3 && Math.abs(-dx * s + dy * c) <= half + 0.3) this.own(x, y); });
  }
  /**
   * A stepped platform standing at any angle: square tiers, each a block in from the one
   * below, with a flight of steps on each face listed (0 to 3: the faces that look north,
   * east, south and west before it is turned). The steps stand out from the platform, as
   * they do in life, so the climb is gentler than the tiers. Returns the top tier's half-width
   * and the height of its floor.
   */
  plinthAt(cx: number, cy: number, ang: number, base: number, tiers: number, stairs: Face[], mat: number = Mat.Brick, o: { z?: number; guards?: boolean } = {}): { half: number; z: number } {
    const w = this.w, G = o.z ?? this.c.G, h0 = base / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    // (routes are planned over the top tier only, by the steps: the lower tiers are a block wide, can be walked, and are left by stepping down)
    for (let k = 0; k < tiers; k++) w.addSolid({ ...this.sq(cx, cy, h0 - k, ang), z0: G, z1: G + k + 1, mat, ...(k < tiers - 1 ? { roof: true } : {}) });
    const hTop = h0 - (tiers - 1), extra = 0.25 * tiers + 1, grade = tiers / (h0 + extra - hTop), hw = base >= 12 ? 1.5 : 1;
    for (const f of stairs) {
      // the face's outward direction, and the direction along the face
      const lx = [0, 1, 0, -1][f], ly = [-1, 0, 1, 0][f];
      const nx = lx * ca - ly * sa, ny = lx * sa + ly * ca, tx = -ny, ty = nx;
      const P = (d: number, side: number) => ({ x: cx + nx * d + tx * side, y: cy + ny * d + ty * side });
      const D = h0 + extra, c0 = P(D, -hw), c1 = P(D, hw), c2 = P(hTop, hw), c3 = P(hTop, -hw);
      w.addSolid({ px: [c0.x, c1.x, c2.x, c3.x], py: [c0.y, c1.y, c2.y, c3.y], z0: G, z1: G, top: TOP_PLANE, a: -nx * grade, b: -ny * grade, cx: cx + nx * D, cy: cy + ny * D, mat: Mat.Stone });
      if (o.guards) for (let k = 0; k < tiers - 1; k++) for (const side of [-1, 1]) {
        // A guardian each side of the steps on every tier below the top (which is left clear to walk
        // round), on a pedestal too tall to reach from the steps even with a jump.
        const q = P(h0 - k - 0.5, side * (hw + 0.55));
        w.addSolid({ ...this.sq(q.x, q.y, 0.42, ang), z0: G, z1: G + k + 3.5, mat: Mat.Stone, roof: true });
        this.deco('figure', { x0: q.x - 0.35, y0: q.y - 0.35, x1: q.x + 0.35, y1: q.y + 0.35, z0: G + k + 3.5, z1: G + k + 4.4 }, { x: q.x, y: q.y, z: G + k + 3.5, size: 0.7, rot: Math.atan2(nx, ny) });
      }
    }
    this.ownSq(cx, cy, h0 + extra, ang);
    return { half: hTop, z: G + tiers };
  }
  /**
   * A tiered temple standing at any angle: the platform, then brick storeys one above another,
   * each two blocks narrower, each under a tiled roof that slopes on all four sides and
   * overhangs its walls. Everything is a free-form solid.
   */
  pagodaAt(cx: number, cy: number, ang: number, o: { name?: string; plinthTiers?: number; base?: number; tiers?: number; storeyH?: number; eave?: number; pitch?: number; stairs?: Face[]; guards?: boolean; body?: number; z?: number } = {}) {
    const w = this.w, pt = o.plinthTiers ?? 3, base = o.base ?? 13, tiers = o.tiers ?? 3, sh = o.storeyH ?? 2, eave = o.eave ?? 1, pitch = o.pitch ?? 0.8;
    const { half, z } = pt > 0 ? this.plinthAt(cx, cy, ang, base, pt, o.stairs ?? [2], Mat.Brick, { z: o.z, guards: o.guards }) : { half: base / 2, z: o.z ?? this.c.G };
    const side = o.body ?? Math.max(1, Math.min(2 * half - 2, 2 * tiers - 1));
    let zb = z, peak = z;
    for (let i = 0; i < tiers; i++) {
      const s = Math.max(1, side - 2 * i), high = i === 0 ? Math.max(2, sh) : sh, wallTop = zb + high;
      w.addSolid({ ...this.sq(cx, cy, s / 2, ang), z0: z, z1: wallTop, mat: Mat.Brick });
      // the roof: a thin slab out past the walls with air under it, rising to a point that the storey above stands through
      const rh = s / 2 + eave, zr = wallTop - pitch * eave;
      w.addSolid({ ...this.sq(cx, cy, rh, ang), z0: zr - 0.2, z1: zr, top: TOP_TENT, cx, cy, h: pitch * rh, mat: Mat.Tile, roof: true });
      peak = zr + pitch * rh;
      zb = wallTop;
    }
    this.deco('finial', { x0: cx - 0.2, y0: cy - 0.2, x1: cx + 0.2, y1: cy + 0.2, z0: peak, z1: peak + 1.4 }, { x: cx, y: cy, z: peak, h: 1.4 });
    // (the square that fits inside the turned platform: the corners of a box round it are open ground)
    const q = (base / 2) / (Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)));
    this.place('temple', o.name ?? 'Temple', { x0: Math.floor(cx - q), y0: Math.floor(cy - q), x1: Math.ceil(cx + q) - 1, y1: Math.ceil(cy + q) - 1 }, z - pt, Math.ceil(peak + 1.4), { cx, cy, ang, topHalf: half, zTop: z });
  }
  /** A stone temple tower standing at any angle: a platform, a square shaft, and a top that tapers to a point. */
  shikharaAt(cx: number, cy: number, ang: number, o: { name?: string; size?: number; h?: number; plinthTiers?: number; stairs?: Face[] } = {}) {
    const w = this.w, size = o.size ?? 7, h = o.h ?? 9, pt = o.plinthTiers ?? 2, base = size + 2 + 2 * pt;
    const { half, z } = this.plinthAt(cx, cy, ang, base, pt, o.stairs ?? [2], Mat.Stone);
    const hs = Math.floor(h / 2);
    w.addSolid({ ...this.sq(cx, cy, size / 2, ang), z0: z, z1: z + hs, top: TOP_TENT, cx, cy, h: h - hs, mat: Mat.Stone, roof: true });
    this.deco('finial', { x0: cx - 0.2, y0: cy - 0.2, x1: cx + 0.2, y1: cy + 0.2, z0: z + h, z1: z + h + 1.2 }, { x: cx, y: cy, z: z + h, h: 1.2 });
    const q = (base / 2) / (Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)));
    this.place('temple', o.name ?? 'Temple', { x0: Math.floor(cx - q), y0: Math.floor(cy - q), x1: Math.ceil(cx + q) - 1, y1: Math.ceil(cy + q) - 1 }, z - pt, Math.ceil(z + h + 1.2), { cx, cy, ang, topHalf: half, zTop: z });
  }

  /** A line of prayer flags on a sagging string between two points. */
  flags(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.5))) {
    const sag = Math.min(0.8, Math.hypot(x1 - x0, y1 - y0) * 0.035);
    this.deco('flags', { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1) + 0.01, y1: Math.max(y0, y1) + 0.01, z0: Math.min(z0, z1) - sag - 0.3, z1: Math.max(z0, z1) }, { x0, y0, z0, x1, y1, z1, n, sag });
  }
}
