// Places: buildings and yards that are something. See docs/CITY_LIFE.md part 3.
//
// Each stamp lays out blocks through the City's own tools, parks what belongs there, and
// records a zone of type 'place' whose params say what it is, where its roof sign goes, and
// anything the simulation needs (a door to come back to life at, a bay to drive into).
//
// A stamp is written once, facing "front", in its own coordinates: u runs along the front,
// v runs back from it. `face` says which side of the rectangle the front is on, so the same
// police station can stand on any side of any street.
import { Shape, Mat, Edge, DIRX, DIRY } from '../sim/world';
import { PropT } from '../sim/data/props';
import { CAR_COP, CAR_SCOOTER, CAR_TANKER, CAR_CONVERTIBLE, CAR_SUV, CAR_LIMO } from '../sim/data/vehicles';
import { CAR_POLICEBIKE, CAR_AMBULANCE, CAR_FIRE, CAR_SCHOOLBUS, CAR_ARMOURED, CAR_TOW, CAR_FORKLIFT } from '../sim/data/vehicles';
import type { PropPlace } from '../sim/defs';
import type { GameMap } from '../sim/gamemap';
import type { City, Rect } from './city';

export type PlaceKind = 'billboard' | 'police' | 'hospital' | 'fire' | 'school' | 'university' | 'bank' | 'court' | 'cityhall' | 'museum' | 'church' | 'cemetery'
  | 'gas' | 'bodyshop' | 'dealer' | 'mall' | 'motel' | 'site' | 'substation' | 'depot' | 'skate' | 'tower' | 'beachbar' | 'golf' | 'club' | 'diner' | 'market' | 'cinema';

const BUS = 7, SPORTS = 3;
/** Front on the north, east, south or west side of the rectangle. */
export type Face = 0 | 1 | 2 | 3;

class Loc {
  W: number; D: number;
  constructor(public r: Rect, public face: Face) {
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    this.W = face === 0 || face === 2 ? w : h; this.D = face === 0 || face === 2 ? h : w;
  }
  /** A point given along the front (u) and back from it (v), in blocks, as a world position. */
  pt(u: number, v: number): [number, number] {
    const r = this.r;
    return this.face === 2 ? [r.x0 + u, r.y1 + 1 - v] : this.face === 0 ? [r.x1 + 1 - u, r.y0 + v] : this.face === 1 ? [r.x1 + 1 - v, r.y0 + u] : [r.x0 + v, r.y1 + 1 - u];
  }
  cell(u: number, v: number): [number, number] { const [x, y] = this.pt(u + 0.5, v + 0.5); return [Math.floor(x), Math.floor(y)]; }
  rect(u0: number, v0: number, u1: number, v1: number): Rect {
    const [ax, ay] = this.cell(u0, v0), [bx, by] = this.cell(u1, v1);
    return { x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) };
  }
  /** Heading of a vehicle parked along the front, and of one pointing out of it. */
  get along(): number { return [Math.PI, Math.PI / 2, 0, -Math.PI / 2][this.face]; }
  get out(): number { return [-Math.PI / 2, 0, Math.PI / 2, Math.PI][this.face]; }
  /** Compass directions of the front, the back, and the two ends (u = 0 and u = W - 1). */
  get dFront(): number { return this.face; }
  get dBack(): number { return (this.face + 2) & 3; }
  get dU0(): number { return [1, 0, 3, 2][this.face]; }
  get dU1(): number { return [3, 2, 1, 0][this.face]; }
}

export class Places {
  /** Work that has to wait until the map is finished (props, mostly). */
  private after: ((map: GameMap) => void)[] = [];
  constructor(private c: City) {}
  /** The front of the place being stamped (see Face); south for the stamps that have no front. */
  private f = 2;

  // ---------------------------------------------------------------- small tools
  private get G() { return this.c.G; }
  private own(x: number, y: number, id = 0) { this.c.use[this.c.i2(x, y)] = 3; if (id) this.c.w.bId[this.c.i2(x, y)] = id; }
  /** A stack of blocks n high from height z0 over a rectangle. */
  private blk(r: Rect, z0: number, n: number, tint: number, id: number, mat: number = Mat.Wall) {
    const w = this.c.w;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { for (let l = z0; l < z0 + n && l < w.lv; l++) w.set(x, y, l, Shape.Cube, mat, tint); this.own(x, y, id); }
  }
  /** A roof over open ground: blocks at one level with nothing under them. */
  private roof(r: Rect, level: number, tint: number, id: number, mat: number = Mat.Wall) {
    const w = this.c.w;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { w.set(x, y, level, Shape.Cube, mat, tint); w.bId[this.c.i2(x, y)] = id; }
  }
  private ground(r: Rect, mat: number) { this.c.walk(r, mat); }
  /** A fence round a rectangle, with a gap `gate` cells wide in the middle of one side (dir), or none. */
  private fence(r: Rect, type: number, gateDir = -1, gate = 2) {
    const w = this.c.w, G = this.G;
    const mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2;
    for (let x = r.x0; x <= r.x1; x++) {
      if (!(gateDir === 0 && Math.abs(x - mx) < gate / 2 + 0.01)) w.setEdge(x, r.y0, G, 0, type);
      if (!(gateDir === 2 && Math.abs(x - mx) < gate / 2 + 0.01)) w.setEdge(x, r.y1, G, 2, type);
    }
    for (let y = r.y0; y <= r.y1; y++) {
      if (!(gateDir === 3 && Math.abs(y - my) < gate / 2 + 0.01)) w.setEdge(r.x0, y, G, 3, type);
      if (!(gateDir === 1 && Math.abs(y - my) < gate / 2 + 0.01)) w.setEdge(r.x1, y, G, 1, type);
    }
  }
  private park(x: number, y: number, h: number, type?: number, z = this.G) { this.c.parking.push(type === undefined ? { x, y, z, h } : { x, y, z, h, type }); }
  private prop(type: number, x: number, y: number, h = 0) { const z = this.G; this.after.push(map => { map.props.push({ type, x, y, z, h } as PropPlace); }); }
  /** Record the place. (sx, sy, sz) is the middle of its roof sign; extra is whatever else its rules need. */
  private zone(kind: PlaceKind, name: string, r: Rect, sign: [number, number, number] | null, extra: Record<string, number | string> = {}) {
    const p: Record<string, number | string> = { kind, ...extra };
    // (face is the side its front is on: the name board on the roof stands along that edge)
    if (sign) { p.sx = sign[0]; p.sy = sign[1]; p.sz = sign[2]; p.face = this.f; }
    this.f = 2;
    this.c.w.zones.push({ type: 'place', name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, l0: 0, l1: 11, params: p });
  }
  private mid(r: Rect): [number, number] { return [(r.x0 + r.x1 + 1) / 2, (r.y0 + r.y1 + 1) / 2]; }
  /** Call once the map has been finished: places the props the stamps asked for. */
  finish(map: GameMap) { for (const f of this.after) f(map); }

  // ---------------------------------------------------------------- the places
  /** Police station: a blue-banded block behind a walled yard of patrol cars. Small rectangles get the block alone. */
  police(r: Rect, face: Face, name = 'Police Station') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    if (L.D < 6 || L.W < 6) {
      this.ground(r, Mat.Plaza);
      this.blk(r, G, 3, 3, id); this.blk(r, G + 1, 1, 13, id);
      const [dx, dy] = L.pt(L.W / 2, -0.5);
      this.zone('police', name, r, [...this.mid(r), G + 3], { rx: dx, ry: dy });
      return;
    }
    const yardD = Math.max(3, L.D - 4);
    const yard = L.rect(0, 0, L.W - 1, yardD - 1), hall = L.rect(0, yardD, L.W - 1, L.D - 1);
    this.ground(yard, Mat.Parking);
    this.blk(hall, G, 3, 3, id); this.blk(hall, G + 1, 1, 13, id);
    this.fence(yard, Edge.IronFence, L.dFront, 2);
    // open the yard to the hall: no fence along the wall they share
    for (let u = 0; u < L.W; u++) { const [x, y] = L.cell(u, yardD - 1); this.c.w.setEdge(x, y, G, L.dBack, Edge.None); }
    for (let u = 1.2, k = 0; u + 1 < L.W - 0.5; u += 2.2, k++) {
      if (Math.abs(u + 0.5 - L.W / 2) < 1.4) continue; // keep the way in from the gate clear
      const [x, y] = L.pt(u + 0.5, yardD - 1.2);
      this.park(x, y, L.out, k === 0 ? CAR_POLICEBIKE : CAR_COP);
    }
    { const [x, y] = L.cell(0, yardD - 1); this.c.ladder(x, y, L.dBack); }
    const [gx, gy] = L.pt(L.W / 2, 0.6);
    this.zone('police', name, r, [...this.mid(hall), G + 3], { rx: gx, ry: gy });
  }

  /** Hospital: a white slab, a covered bay with ambulances, and a cross on the ground by the door that heals. */
  hospital(r: Rect, face: Face, name = 'Hospital') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    const slab = L.rect(0, 2, L.W - 1, L.D - 1), front = L.rect(0, 0, L.W - 1, 1);
    this.ground(front, Mat.Plaza);
    this.blk(slab, G, Math.min(4, 2 + Math.floor(L.D / 3)), 17, id);
    const c0 = Math.floor(L.W / 2) - 2;
    this.roof(L.rect(c0, 0, c0 + 3, 1), G + 1, 17, id);
    // (in the back row of the front strip, clear of anything parked at the kerb outside)
    { const [x, y] = L.pt(c0 + 2, 1.5); this.park(x, y, L.along, CAR_AMBULANCE); }
    if (L.W >= 12) { const [x, y] = L.pt(3, 1.5); this.park(x, y, L.along, CAR_AMBULANCE); }
    // the healing cross: a tiled square at the far end of the front
    const hu = L.W - 2.5;
    this.ground(L.rect(L.W - 3, 0, L.W - 2, 1), Mat.Tile);
    const [hx, hy] = L.pt(hu + 0.5, 1), [rx, ry] = L.pt(hu + 0.5, 0.5);
    { const [x, y] = L.cell(0, 1); this.c.ladder(x, y, L.dBack); }
    const top = Math.min(4, 2 + Math.floor(L.D / 3));
    this.zone('hospital', name, r, [...this.mid(slab), G + top], { rx, ry, hx, hy });
  }

  /** Fire station: an engine house with open bays, engines nose-out, and a hose tower. */
  fire(r: Rect, face: Face, name = 'Fire Station') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    const bayD = Math.min(4, L.D - 2);
    this.ground(L.rect(0, 0, L.W - 1, bayD - 1), Mat.Parking);
    this.blk(L.rect(0, bayD, L.W - 1, L.D - 1), G, 2, 2, id);
    this.blk(L.rect(0, 0, 0, bayD - 1), G, 2, 2, id); this.blk(L.rect(L.W - 1, 0, L.W - 1, bayD - 1), G, 2, 2, id);
    this.roof(L.rect(1, 0, L.W - 2, bayD - 1), G + 1, 2, id);
    for (let u = 1; u + 1.6 <= L.W - 1; u += 2.4) { const [x, y] = L.pt(u + 0.8, bayD / 2); this.park(x, y, L.out, CAR_FIRE); }
    this.blk(L.rect(0, L.D - 1, 0, L.D - 1), G + 2, 2, 17, id);
    const [rx, ry] = L.pt(L.W / 2, -0.5);
    this.zone('fire', name, r, [...this.mid(L.rect(1, bayD, L.W - 1, L.D - 1)), G + 2], { rx, ry });
  }

  /** School: an L of classrooms round a fenced yard with a court. A yellow bus waits at the gate. */
  school(r: Rect, face: Face, name = 'School') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(r, Mat.Plaza);
    const bar = L.rect(0, L.D - 3, L.W - 1, L.D - 1), wing = L.rect(0, 3, 2, L.D - 4);
    this.blk(bar, G, 2, 15, id); this.blk(wing, G, 2, 15, id);
    this.ground(L.rect(4, 3, L.W - 2, Math.min(L.D - 5, 7)), Mat.Tile);
    this.fence(L.rect(0, 1, L.W - 1, L.D - 1), Edge.Fence, L.dFront, 2);
    { const [x, y] = L.pt(L.W / 2 + 1.5, 0.5); this.park(x, y, L.along, CAR_SCHOOLBUS); }
    { const [x, y] = L.cell(3, L.D - 4); this.c.ladder(x, y, L.dBack); }
    const [px, py] = L.pt(1.5, 0.5);
    this.zone('school', name, r, [...this.mid(bar), G + 2], { px, py });
  }

  /** University: four halls round a lawned quad, with a clock tower that can be climbed. */
  university(r: Rect, face: Face, name = 'University') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, c = this.c;
    this.ground(r, Mat.Plaza);
    const id = c.newId();
    this.blk(L.rect(0, L.D - 3, L.W - 1, L.D - 1), G, 2, 5, id);
    this.blk(L.rect(0, 2, 3, L.D - 5), G, 2, 5, c.newId());
    this.blk(L.rect(L.W - 4, 2, L.W - 1, L.D - 5), G, 3, 5, c.newId());
    const quad = L.rect(5, 2, L.W - 6, L.D - 5);
    c.walk(quad, Mat.Grass);
    // paths across the lawn, and a tree at each corner
    { const [mx, my] = [Math.floor((quad.x0 + quad.x1) / 2), Math.floor((quad.y0 + quad.y1) / 2)]; c.walk({ x0: mx, y0: quad.y0, x1: mx, y1: quad.y1 }, Mat.Plaza); c.walk({ x0: quad.x0, y0: my, x1: quad.x1, y1: my }, Mat.Plaza); }
    for (const [x, y] of [[quad.x0, quad.y0], [quad.x1, quad.y0], [quad.x0, quad.y1], [quad.x1, quad.y1]]) c.tree(x, y);
    // the clock tower, at the back of the quad
    const tid = c.newId(), t = L.rect(L.W - 7, L.D - 5, L.W - 6, L.D - 4);
    this.blk(t, G, 7, 0, tid); this.blk({ x0: t.x0, y0: t.y0, x1: t.x0, y1: t.y0 }, G + 7, 1, 2, tid);
    { const [x, y] = L.cell(L.W - 8, L.D - 5); c.ladder(x, y, L.dU1); }
    for (let u = 1; u <= 5; u += 1.4) { const [x, y] = L.pt(u + 0.5, 0.6); this.park(x, y, L.out, CAR_SCOOTER); }
    { const [x, y] = L.pt(L.W - 3.5, 0.5); this.park(x, y, L.along, CAR_SCHOOLBUS); }
    const [px, py] = L.pt(L.W / 2, 1);
    this.zone('university', name, r, [...this.mid(L.rect(0, L.D - 3, L.W - 1, L.D - 1)), G + 2], { px, py });
  }

  /** Bank: a stone block behind a row of columns, with the armoured van at the kerb. */
  bank(r: Rect, face: Face, name = 'Bank') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(L.rect(0, 0, L.W - 1, 1), Mat.Plaza);
    this.blk(L.rect(0, 2, L.W - 1, L.D - 1), G, 3, 0, id);
    for (let u = 0; u < L.W; u += 2) this.blk(L.rect(u, 1, u, 1), G, 2, 17, id);
    this.roof(L.rect(0, 1, L.W - 1, 1), G + 2, 0, id);
    { const [x, y] = L.pt(L.W / 2, 0.5); this.park(x, y, L.along, CAR_ARMOURED); }
    const [gx, gy] = L.pt(L.W - 0.5, 0.5);
    this.zone('bank', name, r, [...this.mid(L.rect(0, 2, L.W - 1, L.D - 1)), G + 3], { gx, gy });
  }

  /** Courthouse: wide steps up to a podium, columns, a plain block behind. */
  court(r: Rect, face: Face, name = 'Courthouse') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Plaza);
    for (let u = 0; u < L.W; u++) { const [x, y] = L.cell(u, 0); w.set(x, y, G, Shape.Slab, Mat.Plaza); this.own(x, y, id); }
    this.blk(L.rect(0, 1, L.W - 1, L.D - 1), G, 1, 0, id, Mat.Plaza);
    this.blk(L.rect(1, 3, L.W - 2, L.D - 1), G + 1, 3, 0, id);
    for (let u = 1; u < L.W - 1; u += 2) this.blk(L.rect(u, 2, u, 2), G + 1, 2, 17, id);
    this.roof(L.rect(1, 2, L.W - 2, 2), G + 3, 0, id);
    const [gx, gy] = L.pt(0.5, -0.5);
    this.zone('court', name, r, [...this.mid(L.rect(1, 3, L.W - 2, L.D - 1)), G + 4], { gx, gy });
  }

  /** City Hall: a low white block with a stepped dome. */
  cityHall(r: Rect, face: Face, name = 'City Hall') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(L.rect(0, 0, L.W - 1, 0), Mat.Plaza);
    this.blk(L.rect(0, 1, L.W - 1, L.D - 1), G, 2, 17, id);
    const c0 = Math.floor(L.W / 2);
    this.blk(L.rect(c0 - 2, 2, c0 + 1, Math.min(L.D - 1, 5)), G + 2, 1, 13, id);
    this.blk(L.rect(c0 - 1, 3, c0, Math.min(L.D - 1, 4)), G + 3, 1, 13, id);
    { const [x, y] = L.cell(0, 0); this.c.ladder(x, y, L.dBack); }
    this.zone('cityhall', name, r, [...L.pt(2.5, L.D / 2 + 0.5), G + 2], {});
  }

  /** Museum: a long hall behind a raised terrace. */
  museum(r: Rect, face: Face, name = 'Museum') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Plaza);
    this.blk(L.rect(1, 0, L.W - 2, 1), G, 1, 0, id, Mat.Plaza);
    for (const u of [0, L.W - 1]) for (const v of [0, 1]) { const [x, y] = L.cell(u, v); w.set(x, y, G, Shape.Slab, Mat.Plaza); this.own(x, y, id); }
    this.blk(L.rect(0, 2, L.W - 1, L.D - 1), G, 3, 0, id);
    const [gx, gy] = L.pt(L.W / 2, 0.5);
    this.zone('museum', name, r, [...this.mid(L.rect(0, 2, L.W - 1, L.D - 1)), G + 3], { gx, gy, gz: G + 1 });
  }

  /** Church: a nave with a steeple at its door. */
  church(r: Rect, face: Face, name = 'Church') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(r, Mat.Grass);
    this.blk(L.rect(1, 2, L.W - 2, L.D - 1), G, 2, 17, id);
    this.blk(L.rect(2, 2, L.W - 3, L.D - 1), G + 2, 1, 7, id);
    const c0 = Math.floor(L.W / 2);
    this.blk(L.rect(c0 - 1, 0, c0, 1), G, 6, 17, id); this.blk(L.rect(c0, 0, c0, 0), G + 6, 1, 2, id);
    { const [x, y] = L.cell(c0 - 2, 0); this.c.ladder(x, y, L.dU1); }
    const [px, py] = L.pt(c0 + 1.5, 0.5);
    this.zone('church', name, r, [...this.mid(L.rect(2, 3, L.W - 3, L.D - 1)), G + 3], { px, py });
  }

  /** Cemetery: rows of low stones in a fenced lawn. */
  cemetery(r: Rect, gateDir: number, name = 'Cemetery') {
    const G = this.G, w = this.c.w, id = this.c.newId();
    this.ground(r, Mat.Grass);
    this.fence(r, Edge.IronFence, gateDir, 2);
    for (let y = r.y0 + 1; y <= r.y1 - 1; y += 2) for (let x = r.x0 + 1; x <= r.x1 - 1; x += 2) { if ((x * 7 + y * 3) % 5 === 0) continue; w.set(x, y, G, Shape.Slab, Mat.Plaza); this.own(x, y, id); }
    for (const [x, y] of [[r.x0, r.y0], [r.x1, r.y1]]) this.c.tree(x, y);
    this.zone('cemetery', name, r, null, {});
  }

  /** Gas station: a canopy over pumps that go up if they are hit, and a kiosk behind. */
  gas(r: Rect, face: Face, name = 'Gas Station') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(r, Mat.Parking);
    const kd = L.D >= 7 ? 2 : 1;
    this.blk(L.rect(0, L.D - kd, L.W - 1, L.D - 1), G, 1, 15, id);
    const cv0 = 1, cv1 = Math.min(3, L.D - kd - 2);
    this.roof(L.rect(0, cv0, L.W - 1, cv1), G + 1, 2, id);
    for (const u of [0, L.W - 1]) for (const v of [cv0, cv1]) this.blk(L.rect(u, v, u, v), G, 1, 17, id);
    const mv = (cv0 + cv1 + 1) / 2;
    for (let u = 1.5; u <= L.W - 1.5; u += L.W >= 6 ? 2 : 1.01) { const [x, y] = L.pt(u, mv); this.prop(PropT.FuelBarrel, x, y); }
    // (the tanker stands a clear block off the kiosk wall: at 0.6 its side was a tenth of a block from it and it could not pull away)
    if (L.W >= 6) { const [x, y] = L.pt(L.W / 2, L.D - kd - (L.D - kd - 4 >= 2 ? 1.5 : 0.6)); this.park(x, y, L.along, CAR_TANKER); }
    const [px, py] = L.pt(0.5, L.D - kd - 0.5);
    this.zone('gas', name, r, [...this.mid(L.rect(0, cv0, L.W - 1, cv1)), G + 2], { px, py });
  }

  /** Body shop: a shed with one wide door. Driving in mends and resprays the car. */
  bodyShop(r: Rect, face: Face, name = 'Body Shop') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Parking);
    const c0 = Math.floor(L.W / 2);
    this.blk(L.rect(0, L.D - 1, L.W - 1, L.D - 1), G, 2, 6, id);
    this.blk(L.rect(0, 1, 0, L.D - 2), G, 2, 6, id); this.blk(L.rect(L.W - 1, 1, L.W - 1, L.D - 2), G, 2, 6, id);
    for (let u = 1; u < L.W - 1; u++) if (Math.abs(u - c0) > 1) this.blk(L.rect(u, 1, u, 1), G, 2, 6, id);
    // the roof, in stripes of paint so it can be picked out from the air
    for (let u = 1; u < L.W - 1; u++) for (let v = 1; v < L.D - 1; v++) { const [x, y] = L.cell(u, v); if (!w.getShape(x, y, G)) { w.set(x, y, G + 1, Shape.Cube, Mat.Container, u % 6); w.bId[this.c.i2(x, y)] = id; } }
    const bay = L.rect(1, 2, L.W - 2, L.D - 2);
    { const [x, y] = L.pt(1.6, 0.5); this.park(x, y, L.along, CAR_TOW); }
    const [px, py] = L.pt(L.W - 1.5, 0.5);
    this.zone('bodyshop', name, r, [...this.mid(bay), G + 2], { bx0: bay.x0, by0: bay.y0, bx1: bay.x1, by1: bay.y1, px, py });
  }

  /** Car dealership: a glass-fronted showroom. The cars inside can only leave through the glass. */
  dealer(r: Rect, face: Face, name = 'Car Dealership') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Plaza);
    this.blk(L.rect(0, L.D - 1, L.W - 1, L.D - 1), G, 2, 8, id);
    for (let v = 2; v < L.D - 1; v++) { if (v !== 3) this.blk(L.rect(0, v, 0, v), G, 2, 8, id); this.blk(L.rect(L.W - 1, v, L.W - 1, v), G, 2, 8, id); }
    { const [x, y] = L.cell(0, 3); w.set(x, y, G + 1, Shape.Cube, Mat.Wall, 8); } // a staff door at one end: a person fits, a car does not
    for (let u = 1; u < L.W - 1; u++) { const [x, y] = L.cell(u, 2); w.set(x, y, G, Shape.Glass, Mat.GlassPane); w.set(x, y, G + 1, Shape.Cube, Mat.Wall, 8); this.own(x, y, id); }
    for (let u = 1; u < L.W - 1; u++) for (let v = 3; v < L.D - 1; v++) { const [x, y] = L.cell(u, v); w.set(x, y, G + 1, Shape.Cube, Mat.Wall, 8); w.bId[this.c.i2(x, y)] = id; }
    const cars = [SPORTS, CAR_CONVERTIBLE, CAR_SUV, SPORTS, CAR_LIMO];
    // side on to the glass, in two staggered rows, so each has room and can be seen from the street
    for (let k = 0; k < cars.length; k++) { const u = 2.3 + k * 2.1, v = k % 2 ? 4.5 : 3.5; if (u + 1.4 > L.W - 1 || v > L.D - 1.5) continue; const [x, y] = L.pt(u, v); this.park(x, y, L.along, cars[k]); }
    for (const [u, t] of [[2.5, CAR_CONVERTIBLE], [L.W - 3.5, SPORTS]] as const) { const [x, y] = L.pt(u + 0.5, 0.6); this.park(x, y, L.along, t); }
    const [gx, gy] = L.pt(L.W / 2, 1.5);
    this.zone('dealer', name, r, [...this.mid(L.rect(1, 3, L.W - 2, L.D - 2)), G + 2], { gx, gy });
  }

  /** Mall: a big low block with a covered way straight through it. */
  mall(r: Rect, face: Face, name = 'Mall') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Plaza);
    const c0 = Math.floor(L.W / 2) - 1;
    for (let u = 0; u < L.W; u++) for (let v = 0; v < L.D; v++) {
      const [x, y] = L.cell(u, v), arcade = u === c0 || u === c0 + 1;
      if (!arcade) w.set(x, y, G, Shape.Cube, Mat.Wall, 4);
      w.set(x, y, G + 1, Shape.Cube, Mat.Wall, arcade ? 14 : 4);
      if (!arcade) this.own(x, y, id); else w.bId[this.c.i2(x, y)] = id;
    }
    const [gx, gy] = L.pt(c0 + 1, -0.5);
    this.zone('mall', name, r, [...this.mid(L.rect(c0 + 3, 1, L.W - 2, L.D - 2)), G + 2], { gx, gy });
  }

  /** Motel: rooms on two floors along the back of a car court. */
  motel(r: Rect, face: Face, name = 'Motel') {
    this.f = face;
    const L = new Loc(r, face);
    this.ground(r, Mat.Parking);
    this.c.building(L.rect(0, L.D - 2, L.W - 1, L.D - 1), 2, 12, { yard: Mat.Parking });
    for (let u = 1; u + 1 < L.W; u += 2.2) { const [x, y] = L.pt(u + 0.5, 1.2); this.park(x, y, L.out); }
    this.zone('motel', name, r, null, {});
  }

  /** Construction site: open floors of grating on posts, a crane, a hoarding round it. */
  site(r: Rect, face: Face, name = 'Construction Site') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(r, Mat.Dirt);
    this.fence(r, Edge.Fence, L.dFront, 2);
    for (let u = 1; u < L.W - 1; u++) for (let v = 1; v < L.D; v++) {
      const [x, y] = L.cell(u, v), post = u % 3 === 1 && (v === 1 || v === L.D - 1);
      if (post) { for (let l = G; l < G + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement); this.own(x, y, id); continue; }
      for (const lv of [G + 1, G + 2]) if ((u * 7 + v * 3 + lv) % 5 !== 0) w.set(x, y, lv, Shape.Grate, Mat.GrateMesh);
      w.bId[this.c.i2(x, y)] = id;
    }
    // the crane: a yellow mast in one corner with its jib reaching over the frame
    this.blk(L.rect(L.W - 1, 0, L.W - 1, 0), G, 7, 3, id, Mat.Container);
    for (let k = 1; k <= Math.min(5, L.W - 2); k++) { const [x, y] = L.cell(L.W - 1 - k, 0); w.set(x, y, G + 6, Shape.Cube, Mat.Container, 3); }
    { const [x, y] = L.cell(1, 0); this.c.ladder(x, y, L.dBack); }
    { const [x, y] = L.pt(L.W / 2 + 2, 0.5); this.park(x, y, L.along, CAR_FORKLIFT); }
    const [px, py] = L.pt(L.W / 2 - 1, 0.5);
    this.zone('site', name, r, null, { px, py });
  }

  /** Power substation: transformers in a fenced gravel yard. Fuel among the gear. */
  substation(r: Rect, face: Face, name = 'Substation') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(r, Mat.Gravel);
    this.fence(r, Edge.IronFence, L.dFront, 2);
    for (const [u, v] of [[1, 2], [L.W - 3, 2], [1, L.D - 3], [L.W - 3, L.D - 3]]) if (u >= 1 && v >= 2) this.blk(L.rect(u, v, u + 1, v + 1), G, 1, 1, id, Mat.Container);
    for (const [u, v] of [[L.W / 2, 2.5], [L.W / 2, L.D - 1.5]]) { const [x, y] = L.pt(u, v); this.prop(PropT.FuelBarrel, x, y); }
    this.zone('substation', name, r, null, {});
  }

  /** Bus depot: a long open shed with buses under it. */
  depot(r: Rect, face: Face, name = 'Bus Depot') {
    this.f = face;
    const L = new Loc(r, face), G = this.G, id = this.c.newId();
    this.ground(r, Mat.Parking);
    this.roof(L.rect(0, 1, L.W - 1, L.D - 1), G + 1, 6, id);
    for (let u = 0; u < L.W; u += 4) for (const v of [1, L.D - 1]) this.blk(L.rect(u, v, u, v), G, 1, 6, id);
    for (let u = 1.2, k = 0; u + 1.2 <= L.W; u += 4, k++) { const [x, y] = L.pt(u + 1, 1 + (L.D - 1) / 2); this.park(x, y, L.out, k === 3 ? CAR_SCHOOLBUS : BUS); }
    const [px, py] = L.pt(0.5, 0.5);
    this.zone('depot', name, r, [...this.mid(L.rect(0, 1, L.W - 1, L.D - 1)), G + 2], { px, py });
  }

  /** Skate park: two banks facing each other across a gap, and a box, inside a low wall. */
  skate(r: Rect, name = 'Skate Park') {
    const G = this.G, w = this.c.w, id = this.c.newId();
    this.ground(r, Mat.Plaza);
    const my = Math.floor((r.y0 + r.y1) / 2);
    for (const y of [my, my + 1]) { w.set(r.x0 + 2, y, G, Shape.LoE, Mat.Ramp); w.set(r.x1 - 2, y, G, Shape.LoW, Mat.Ramp); this.own(r.x0 + 2, y, id); this.own(r.x1 - 2, y, id); }
    for (const x of [r.x0 + 4, r.x0 + 5]) { w.set(x, r.y0 + 1, G, Shape.Slab, Mat.Plaza); this.own(x, r.y0 + 1, id); }
    for (let x = r.x0; x <= r.x1; x++) for (const y of [r.y0, r.y1]) if (Math.abs(x - (r.x0 + r.x1) / 2) > 1) { w.setEdge(x, y, G, y === r.y0 ? 0 : 2, Edge.Rail); }
    const [px, py] = this.mid(r);
    this.zone('skate', name, r, null, { px, py });
  }

  /** Water tower: a tank on four legs. */
  tower(r: Rect, name = 'Water Tower') {
    const G = this.G, w = this.c.w, id = this.c.newId();
    this.ground(r, Mat.Gravel);
    for (const [x, y] of [[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1]]) { for (let l = G; l < G + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement); this.own(x, y, id); }
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { for (const l of [G + 3, G + 4]) w.set(x, y, l, Shape.Cube, Mat.Wall, 6); w.bId[this.c.i2(x, y)] = id; }
    this.zone('tower', name, r, null, {});
  }

  /** Beach bar: a thatched roof on posts with a counter under it. */
  beachBar(x: number, y: number, name = 'Beach Bar') {
    const G = this.G, w = this.c.w, id = this.c.newId();
    for (let yy = y; yy <= y + 2; yy++) for (let xx = x; xx <= x + 2; xx++) {
      if (!this.c.base[this.c.i2(xx, yy)]) return;
    }
    for (let yy = y; yy <= y + 2; yy++) for (let xx = x; xx <= x + 2; xx++) {
      const post = (xx === x || xx === x + 2) && (yy === y || yy === y + 2);
      if (post) { w.set(xx, yy, G, Shape.Cube, Mat.Wood); this.own(xx, yy, id); }
      w.set(xx, yy, G + 1, Shape.Cube, Mat.Wood); w.bId[this.c.i2(xx, yy)] = id;
    }
    w.set(x + 1, y + 1, G, Shape.Slab, Mat.Wood); this.own(x + 1, y + 1, id);
    this.zone('beachbar', name, { x0: x, y0: y, x1: x + 2, y1: y + 2 }, null, { px: x + 1.5, py: y + 3.5 });
  }

  /**
   * A billboard: a big painted board on legs, facing one way (0 north, 1 east, 2 south, 3 west).
   * On open ground it stands on a solid post; on a roof it stands on the roof. What it says is
   * invented: no real brand, person or place of business.
   */
  billboard(x: number, y: number, dir: number, text: string, colour: number, ink = 0xfff7e0) {
    const c = this.c, w = c.w;
    if (!c.base[c.i2(x, y)]) return;
    let top = w.topLevel(x, y) + 1;
    const onRoof = top > c.base[c.i2(x, y)];
    if (!onRoof) {
      if (c.use[c.i2(x, y)] === 1) return; // never in a carriageway
      for (let l = top; l < top + 3; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement);
      this.own(x, y, c.newId());
      c.noSteps.add(c.i2(x, y));
      top += 3;
    }
    w.zones.push({ type: 'place', name: text, x0: x, y0: y, x1: x, y1: y, l0: 0, l1: 11, params: { kind: 'billboard', bx: x + 0.5, by: y + 0.5, bz: top, dir, colour, ink } });
  }

  /** A painted court (basketball, tennis) on open ground. */
  courtYard(r: Rect) { this.ground(r, Mat.Tile); }

  // ---------------------------------------------------------------- small places a district rule can drop into a lot
  /** Diner: a small bright box with an awning over its front. */
  diner(lot: Rect, name = 'Diner') {
    const G = this.G, id = this.c.newId(), w = this.c.w;
    this.ground(lot, Mat.Parking);
    const b: Rect = { x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: Math.max(lot.y0, lot.y1 - 2) };
    this.blk(b, G, 1, 11, id);
    for (let x = b.x0; x <= b.x1; x++) if (b.y1 + 1 <= lot.y1) { w.set(x, b.y1 + 1, G + 1, Shape.Slab, Mat.Container, 0); w.bId[this.c.i2(x, b.y1 + 1)] = id; }
    this.zone('diner', name, lot, null, {});
  }
  /** Nightclub: a dark box with a bright front. */
  club(lot: Rect, name = 'Club') {
    const G = this.G, id = this.c.newId();
    this.ground(lot, Mat.Plaza);
    this.blk(lot, G, 2, 9, id);
    this.blk({ x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: lot.y0 }, G + 1, 1, 11, id);
    this.zone('club', name, lot, null, {});
  }
  /** Cinema: a tall blank box with a canopy. */
  cinema(lot: Rect, name = 'Cinema') {
    const G = this.G, id = this.c.newId();
    this.ground(lot, Mat.Plaza);
    this.blk({ x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: Math.max(lot.y0, lot.y1 - 1) }, G, 3, 9, id);
    this.roof({ x0: lot.x0, y0: lot.y1, x1: lot.x1, y1: lot.y1 }, G + 1, 2, id);
    this.zone('cinema', name, lot, null, {});
  }
  /** Supermarket: a low wide box with a car park in front. */
  market(lot: Rect, name = 'Supermarket') {
    const G = this.G, id = this.c.newId();
    const half = Math.floor((lot.y0 + lot.y1) / 2);
    this.c.carpark({ x0: lot.x0, y0: half + 1, x1: lot.x1, y1: lot.y1 }, 0.5);
    this.ground({ x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: half }, Mat.Plaza);
    this.blk({ x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: half }, G, 1, 16, id);
    this.zone('market', name, lot, [...this.mid({ x0: lot.x0, y0: lot.y0, x1: lot.x1, y1: half }), G + 1], {});
  }
}

void DIRX; void DIRY;

/**
 * Moor a boat (a vehicle type with the boat flag) on the water at or near a cell: the nearest
 * spot within two blocks where three cells in a row along its heading are open water with
 * nothing over them. Returns false if there is none.
 */
export function moor(map: GameMap, x: number, y: number, h: number, type: number): boolean {
  const w = map.world, G = w.ground;
  const dx = Math.round(Math.cos(h)), dy = Math.round(Math.sin(h));
  const open = (cx: number, cy: number) => {
    if (!w.inb(cx, cy) || w.mat[w.idx(cx, cy, 1)] !== Mat.Water || w.shape[w.idx(cx, cy, 1)] !== Shape.Slab) return false;
    for (let l = 2; l <= G; l++) if (w.shape[w.idx(cx, cy, l)]) return false;
    return true;
  };
  for (let r = 0; r <= 2; r++)
    for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) {
      if (Math.max(Math.abs(xx - x), Math.abs(yy - y)) !== r) continue;
      if (!open(xx, yy) || !open(xx + dx, yy + dy) || !open(xx - dx, yy - dy)) continue;
      if (map.parking.some(p => Math.abs(p.z - 1.5) < 0.5 && Math.hypot(p.x - xx - 0.5, p.y - yy - 0.5) < 2.2)) continue;
      map.parking.push({ x: xx + 0.5, y: yy + 0.5, z: 1.5, h, type });
      return true;
    }
  return false;
}
