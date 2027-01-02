// Compiled map file: a versioned, checksummed binary that holds everything the
// game needs to run a map. Written by tools/compile-maps.ts, read by the game at start.
//
// Layout: magic "BCBM", u16 version, then chunks of [4-char tag][u32 length][payload],
// ending with a CSUM chunk holding an FNV-1a hash of every byte before it.
import { World, Zone, Mat, Shape, Solid } from '../sim/world';
import { Nav } from '../sim/nav';
import type { GameMap, ParkSpot, Spot, Spawn, PowerSpot, Arrival } from '../sim/gamemap';
import { LaneGraph, LaneData } from '../sim/lanes';
import type { P3 } from '../sim/nav';
import type { PropPlace } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import type { Tile } from './tiles';

export const MAP_VERSION = 4;
const MAGIC = 0x4d424342; // "BCBM" little-endian

export interface MapInfo { name: string; checksum: number; bytes: number }
export interface LoadedMap extends GameMap { info: MapInfo }

class Writer {
  private buf = new Uint8Array(1 << 16);
  private view = new DataView(this.buf.buffer);
  len = 0;
  private need(n: number) {
    if (this.len + n <= this.buf.length) return;
    let cap = this.buf.length;
    while (cap < this.len + n) cap *= 2;
    const nb = new Uint8Array(cap);
    nb.set(this.buf.subarray(0, this.len));
    this.buf = nb;
    this.view = new DataView(nb.buffer);
  }
  u8(v: number) { this.need(1); this.buf[this.len++] = v & 255; }
  u16(v: number) { this.need(2); this.view.setUint16(this.len, v, true); this.len += 2; }
  i16(v: number) { this.need(2); this.view.setInt16(this.len, v, true); this.len += 2; }
  i32(v: number) { this.need(4); this.view.setInt32(this.len, v, true); this.len += 4; }
  u32(v: number) { this.need(4); this.view.setUint32(this.len, v >>> 0, true); this.len += 4; }
  bytes(b: Uint8Array) { this.need(b.length); this.buf.set(b, this.len); this.len += b.length; }
  tag(t: string) { for (let i = 0; i < 4; i++) this.u8(t.charCodeAt(i)); }
  chunk(tag: string, body: Writer) { this.tag(tag); this.u32(body.len); this.bytes(body.out()); }
  json(tag: string, value: unknown) { const b = new Writer(); b.bytes(new TextEncoder().encode(JSON.stringify(value))); this.chunk(tag, b); }
  out(): Uint8Array { return this.buf.slice(0, this.len); }
}

class Reader {
  private view: DataView;
  pos = 0;
  constructor(public buf: Uint8Array) { this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); }
  u8() { return this.buf[this.pos++]; }
  u16() { const v = this.view.getUint16(this.pos, true); this.pos += 2; return v; }
  i16() { const v = this.view.getInt16(this.pos, true); this.pos += 2; return v; }
  i32() { const v = this.view.getInt32(this.pos, true); this.pos += 4; return v; }
  u32() { const v = this.view.getUint32(this.pos, true); this.pos += 4; return v; }
  tag() { let s = ''; for (let i = 0; i < 4; i++) s += String.fromCharCode(this.u8()); return s; }
  sub(n: number) { const r = new Reader(this.buf.subarray(this.pos, this.pos + n)); this.pos += n; return r; }
  json<T>(): T { return JSON.parse(new TextDecoder().decode(this.buf)) as T; }
  get done() { return this.pos >= this.buf.length; }
}

export function fnv1a(b: Uint8Array, n = b.length): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < n; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** The walking grid of a map with everything marked that can be got to from its first start. */
export function flooded(map: GameMap): Nav {
  const s = map.spawns[0], nav = map.nav, at = s ? nav.nodeAt(s.x, s.y, s.z) : -1;
  if (at >= 0) nav.flood(at); else nav.reach.fill(0);
  nav.known = true; return nav;
}

// Positions are rounded to 1/64 block so the JSON is small and stable.
const q = (v: number) => Math.round(v * 64) / 64;

export function encodeMap(name: string, map: GameMap): Uint8Array {
  const w = map.world;
  const out = new Writer();
  out.u32(MAGIC);
  out.u16(MAP_VERSION);

  const head = new Writer();
  head.u16(w.w); head.u16(w.h); head.u8(w.lv); head.u8(w.ground);
  const nm = new TextEncoder().encode(name);
  head.u8(nm.length); head.bytes(nm);
  out.chunk('HEAD', head);

  // columns: runs of identical blocks going up; and a row of columns alike is told once, with how many there are
  const cols = new Writer(); let same = 0, last: number[] | null = null;
  const tell = () => { if (last) { cols.u16(same); cols.u8(last.length / 5); for (const v of last) cols.u8(v); } };
  for (let y = 0; y < w.h; y++)
    for (let x = 0; x < w.w; x++) {
      const runs: number[] = [];
      let l = 0;
      while (l < w.lv) {
        const i = w.idx(x, y, l);
        const s = w.shape[i], m = w.mat[i], k = w.kit[i], t = w.tint[i];
        let n = 1;
        while (l + n < w.lv) {
          const j = w.idx(x, y, l + n);
          if (w.shape[j] !== s || w.mat[j] !== m || w.kit[j] !== k || w.tint[j] !== t) break;
          n++;
        }
        runs.push(n, s, m, k, t);
        l += n;
      }
      // drop a trailing run of empty air
      if (runs.length >= 5 && runs[runs.length - 4] === 0) runs.length -= 5;
      if (last && same < 65535 && last.length === runs.length && last.every((v, k) => v === runs[k])) { same++; continue; }
      tell(); last = runs; same = 1;
    }
  tell();
  out.chunk('COLS', cols);

  // sloping ground: the corner heights of every slope cell (only on maps that have any)
  if (w.corner) {
    const sl = new Writer();
    let ns = 0;
    for (let i = 0; i < w.shape.length; i++) if (w.shape[i] === Shape.Slope) ns++;
    if (ns) {
      sl.u32(ns);
      for (let i = 0; i < w.shape.length; i++) if (w.shape[i] === Shape.Slope) { sl.u32(i); sl.u32(w.corner[i]); }
      out.chunk('SLOP', sl);
    }
  }

  // free-form solids (only on maps that have any): what is said of each, and then its corners. Lengths are in 64ths of a block, slopes in 4096ths, as World.addSolid rounds them.
  if (w.solids.length) {
    const so = new Writer(); so.u32(w.solids.length);
    for (const o of w.solids) {
      const more = o.a || o.b || o.cx || o.cy || o.r || o.h ? 16 : 0;
      if (o.px.length > 255) throw new Error(`a solid of ${o.px.length} corners: the map file holds 255`);
      so.u8(o.top | (o.skinned ? 4 : 0) | (o.roof ? 8 : 0) | more | (o.group ? 32 : 0)); so.u8(o.px.length); so.u8(o.mat); so.u8(o.tint);
      so.i16(Math.round(o.z0 * 64)); so.i16(Math.round(o.z1 * 64));
      if (more) { so.i32(Math.round(o.a * 4096)); so.i32(Math.round(o.b * 4096)); for (const v of [o.cx, o.cy, o.r, o.h]) so.i32(Math.round(v * 64)); }
      if (o.group) so.u32(o.group);
      // (corners run on from the first, which is given in full: none is 500 blocks from it)
      const x0 = Math.round(o.px[0] * 64), y0 = Math.round(o.py[0] * 64); so.i32(x0); so.i32(y0);
      if (Math.max(o.px.length && Math.max(...o.px) - Math.min(...o.px), Math.max(...o.py) - Math.min(...o.py)) >= 511) throw new Error('a solid 511 blocks across or more: the map file holds less');
      for (let k = 1; k < o.px.length; k++) { so.i16(Math.round(o.px[k] * 64) - x0); so.i16(Math.round(o.py[k] * 64) - y0); }
    }
    out.chunk('SOLB', so);
  }

  const edge = new Writer();
  let ne = 0;
  for (let i = 0; i < w.edgeMask.length; i++) if (w.edgeMask[i]) ne++;
  edge.u32(ne);
  for (let i = 0; i < w.edgeMask.length; i++) if (w.edgeMask[i]) { edge.u32(i); edge.u8(w.edgeMask[i]); edge.u8(w.edgeType[i]); }
  out.chunk('EDGE', edge);

  const pave = new Writer();
  pave.u32(map.paveCells.length);
  for (const c of map.paveCells) pave.u32(c);
  out.chunk('PAVE', pave);

  // props: type, position in 1/128 block, height in 1/8, heading in 256ths of a turn
  const prop = new Writer();
  prop.u32(map.props.length);
  for (const p of map.props) { prop.u8(p.type); prop.u32(Math.round(p.x * 128)); prop.u32(Math.round(p.y * 128)); prop.u8(Math.round(p.z * 8)); prop.u8(Math.round((((p.h % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 256) & 255); }
  out.chunk('PROP', prop);

  out.json('ZONE', w.zones);
  const g = map.lanes.data;
  out.json('LGRF', {
    segs: g.segs.map(s2 => (s2.pts ? { ...s2, len: q(s2.len), ax: q(s2.ax), ay: q(s2.ay), bx: q(s2.bx), by: q(s2.by), az: q(s2.az), bz: q(s2.bz), clen: q(s2.clen), pts: s2.pts.map(p => ({ x: q(p.x), y: q(p.y), z: q(p.z) })) } : { ...s2, az: q(s2.az), bz: q(s2.bz) })),
    conns: g.conns.map(c => ({ ...c, pts: c.pts.map(p => ({ x: q(p.x), y: q(p.y) })) })),
    juncs: g.juncs.map(j => ({ ...j, phase: q(j.phase) })),
  });
  out.json('SOCK', {
    parking: map.parking.map(p => (p.type === undefined ? { x: q(p.x), y: q(p.y), z: q(p.z), h: q(p.h) } : { x: q(p.x), y: q(p.y), z: q(p.z), h: q(p.h), type: p.type })),
    spawns: map.spawns.map(p => ({ x: q(p.x), y: q(p.y), z: q(p.z), ...(p.h === undefined ? {} : { h: q(p.h) }), ...(p.team === undefined ? {} : { team: p.team }) })),
    spots: map.spots.map(p => ({ x: q(p.x), y: q(p.y), z: q(p.z), cat: p.cat, ...(p.type === undefined ? {} : { type: p.type }), ...(p.secs ? { secs: p.secs } : {}) })),
    ...(map.power ? { power: map.power } : {}), ...(map.capZones ? { capZones: map.capZones } : {}), ...(map.arrivals ? { arrivals: map.arrivals } : {}),
  });

  // the tiles it is drawn in (map/tiles.ts): where each is, and the file what is in it is kept in
  if (map.tiles?.length) { const by: Record<string, number[][]> = {}; for (const t of map.tiles) (by[t.f] ??= [])[t.n] = [...t.box, t.high, t.tris]; out.json('TILE', { v: map.tilesV ?? '', by }); }

  // where one can stand, and which of it can be got to from the first start: runs of blocks alike, in the order of the blocks (1 stood on, 2 reached)
  {
    const wk = new Writer(), { ok, reach } = map.nav.known ? map.nav : flooded(map), N = ok.length;
    for (let i = 0; i < N;) { const v = (ok[i] ? 1 : 0) | (reach[i] ? 2 : 0); let e = i + 1; while (e < N && ((ok[e] ? 1 : 0) | (reach[e] ? 2 : 0)) === v) e++; const n = e - i; if (n < 64) wk.u8(n << 2 | v); else { wk.u8(v); wk.u32(n); } i = e; }
    out.chunk('WALK', wk);
  }

  const sum = fnv1a(out.out());
  const cs = new Writer();
  cs.u32(sum);
  out.chunk('CSUM', cs);
  return out.out();
}

export function decodeMap(bytes: Uint8Array): LoadedMap {
  const r = new Reader(bytes);
  if (r.u32() !== MAGIC) throw new Error('not a map file');
  const ver = r.u16();
  if (ver !== MAP_VERSION) throw new Error(`map version ${ver}, expected ${MAP_VERSION}`);
  let world: World | null = null;
  let name = '';
  let lanes: LaneData = { segs: [], conns: [], juncs: [] };
  let parking: ParkSpot[] = [], spawns: Spawn[] = [], spots: Spot[] = [], paveCells: number[] = [];
  let power: PowerSpot | undefined, capZones: P3[] | undefined, arrivals: Arrival[] | undefined;
  const props: PropPlace[] = [];
  let tiles: Tile[] | undefined, tilesV = '';
  let checksum = 0, checked = false, kept: { ok: Uint8Array; reach: Uint8Array } | undefined;
  while (!r.done) {
    const start = r.pos;
    const tag = r.tag();
    const len = r.u32();
    const c = r.sub(len);
    if (tag === 'HEAD') {
      const w = c.u16(), h = c.u16(), lv = c.u8(), ground = c.u8();
      const n = c.u8();
      name = new TextDecoder().decode(c.buf.subarray(c.pos, c.pos + n));
      world = new World(w, h, lv, ground);
      continue;
    }
    if (tag === 'CSUM') {
      checksum = c.u32();
      if (fnv1a(bytes, start) !== checksum) throw new Error('map checksum mismatch');
      checked = true;
      continue;
    }
    if (!world) throw new Error('map chunk before HEAD');
    const w = world;
    if (tag === 'COLS') {
      const all = w.w * w.h, { shape, mat, kit, tint } = w;
      for (let at = 0; at < all;) {
        const many = c.u16(), runs = c.u8(); let l = 0;
        for (let k = 0; k < runs; k++) {
          const n = c.u8(), s = c.u8(), m = c.u8(), kt = c.u8(), t = c.u8();
          // (a row of columns alike is a stretch of each level alike, and may run on into the next row)
          if (s || m || kt || t) for (let j = 0; j < n; j++) { const a = (l + j) * all + at, b = a + many; shape.fill(s, a, b); mat.fill(m, a, b); if (kt) kit.fill(kt, a, b); if (t) tint.fill(t, a, b); }
          l += n; if (s >= Shape.DiagNW) w.diag = true;
        }
        at += many;
      }
    } else if (tag === 'SLOP') {
      const n = c.u32();
      w.corner = new Uint32Array(w.w * w.h * w.lv);
      for (let k = 0; k < n; k++) { const i = c.u32(); w.corner[i] = c.u32(); }
    } else if (tag === 'SOLB') {
      for (let n = c.u32(); n > 0; n--) {
        const f = c.u8(), k = c.u8(), o: Solid = { px: new Array(k), py: new Array(k), mat: c.u8(), tint: c.u8(), z0: c.i16() / 64, z1: c.i16() / 64, top: f & 3, a: 0, b: 0, cx: 0, cy: 0, r: 0, h: 0, group: 0 };
        if (f & 4) o.skinned = true; if (f & 8) o.roof = true;
        if (f & 16) { o.a = c.i32() / 4096; o.b = c.i32() / 4096; o.cx = c.i32() / 64; o.cy = c.i32() / 64; o.r = c.i32() / 64; o.h = c.i32() / 64; }
        if (f & 32) o.group = c.u32();
        const x0 = o.px[0] = c.i32() / 64, y0 = o.py[0] = c.i32() / 64;
        for (let i = 1; i < k; i++) { o.px[i] = x0 + c.i16() / 64; o.py[i] = y0 + c.i16() / 64; }
        w.solids.push(o);
      }
      w.indexSolids();
    } else if (tag === 'WALK') {
      const N = w.shape.length, ok = new Uint8Array(N), reach = new Uint8Array(N);
      for (let i = 0; i < N;) { const b = c.u8(), v = b & 3, n = b >> 2 || c.u32(); if (v & 1) ok.fill(1, i, i + n); if (v & 2) reach.fill(1, i, i + n); i += n; }
      kept = { ok, reach };
    } else if (tag === 'EDGE') {
      const n = c.u32();
      for (let k = 0; k < n; k++) { const i = c.u32(); w.edgeMask[i] = c.u8(); w.edgeType[i] = c.u8(); }
    } else if (tag === 'PAVE') {
      const n = c.u32();
      paveCells = new Array(n);
      for (let k = 0; k < n; k++) paveCells[k] = c.u32();
    } else if (tag === 'PROP') {
      const n = c.u32();
      for (let k = 0; k < n; k++) props.push({ type: c.u8(), x: c.u32() / 128, y: c.u32() / 128, z: c.u8() / 8, h: (c.u8() / 256) * Math.PI * 2 });
    } else if (tag === 'ZONE') w.zones = c.json<Zone[]>();
    else if (tag === 'TILE') { const { v, by } = c.json<{ v: string; by: Record<string, number[][]> }>(); tilesV = v; tiles = Object.entries(by).flatMap(([f, l]) => l.map(([x0, y0, x1, y1, high, tris], n): Tile => ({ box: [x0, y0, x1, y1], high, tris, f, n }))); }
    else if (tag === 'LGRF') lanes = c.json<LaneData>();
    else if (tag === 'SOCK') { const s = c.json<{ parking: ParkSpot[]; spawns: Spawn[]; spots: Spot[]; power?: PowerSpot; capZones?: P3[]; arrivals?: Arrival[] }>(); parking = s.parking; spawns = s.spawns; spots = s.spots; power = s.power; capZones = s.capZones; arrivals = s.arrivals; }
    // unknown chunks are skipped so newer files still load
  }
  if (!world) throw new Error('map has no HEAD');
  if (!checked) throw new Error('map has no checksum');
  return { world, nav: new Nav(world, kept), lanes: new LaneGraph(lanes, world.w), parking, spawns, spots, paveCells, props, ...(power ? { power } : {}), ...(capZones ? { capZones } : {}), ...(arrivals ? { arrivals } : {}), ...(tiles ? { tiles, tilesV } : {}), info: { name, checksum, bytes: bytes.length } };
}

/** Problems that would make a map unplayable. Empty means it passed. */
export function validateMap(map: GameMap): string[] {
  const errs: string[] = [];
  const { nav } = map;
  if (!map.spawns.length) errs.push('no spawn sockets');
  const start = map.spawns.length ? nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z) : -1;
  if (start < 0) { errs.push('first spawn is not on walkable ground'); return errs; }
  nav.flood(start); nav.known = true;
  if (Math.max(map.world.w, map.world.h) > 1023) errs.push(`${map.world.w} by ${map.world.h} blocks: online play can say where somebody is up to 1,023 (POS in net/protocol.ts)`);
  const reach = (p: P3) => { const n = nav.nodeAt(p.x, p.y, p.z); return n >= 0 && nav.reach[n] === 1; };
  map.spawns.forEach((p, i) => { if (!reach(p)) errs.push(`spawn ${i} at ${p.x},${p.y},${p.z} is unreachable`); });
  map.spots.forEach((p, i) => { if (!reach(p)) errs.push(`pickup socket ${i} (${p.cat}) at ${p.x},${p.y},${p.z} is unreachable`); });
  // (a boat's mooring is on the water, where nobody walks: it must be water, and that is all)
  map.parking.forEach((p, i) => { if (p.type !== undefined && CARS[p.type].boat) { map.world.surface(p.x, p.y, p.z + 0.3); if (map.world.hitMat !== Mat.Water) errs.push(`mooring ${i} at ${p.x},${p.y},${p.z} is not on water`); return; } if (!reach(p)) errs.push(`parking socket ${i} at ${p.x},${p.y},${p.z} is unreachable`); });
  // traffic must never reach a dead end or a junction it cannot leave
  const g = map.lanes;
  /** Whether a lane runs round and round a loop that has no junction on it: it has no need of one. */
  const loops = (id: number) => { for (let at = id, k = 0; k < 64; k++) { const c = g.conns[g.segs[at].out[0]]; if (!c) return false; at = c.to; if (at === id) return true; } return false; };
  for (const sg of g.segs) {
    if (!sg.out.length) errs.push(`lane segment ${sg.id} ends at ${sg.bx},${sg.by} with no way on`);
    if (sg.tj < 0 && sg.fj < 0 && loops(sg.id)) continue;
    if (sg.tj < 0) errs.push(`lane segment ${sg.id} at ${sg.ax},${sg.ay} never reaches a junction`);
    if (sg.fj < 0) errs.push(`lane segment ${sg.id} at ${sg.ax},${sg.ay} does not come from a junction`);
  }
  for (const j of g.juncs) if (!j.ins.length || !j.outs.length) errs.push(`junction ${j.id} at ${j.cx},${j.cy} has no way ${j.ins.length ? 'out' : 'in'}`);
  // every junction must be able to reach every other one (no one-way traps)
  if (g.juncs.length) {
    const d0 = g.routeDist(0);
    const stranded = g.juncs.filter(j => d0[j.id] >= 1e8).length;
    if (stranded) errs.push(`${stranded} junctions cannot reach junction 0`);
  }
  return errs;
}
