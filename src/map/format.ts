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

export const MAP_VERSION = 3;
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

  // columns: runs of identical blocks going up
  const cols = new Writer();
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
      cols.u8(runs.length / 5);
      for (const v of runs) cols.u8(v);
    }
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

  // free-form solids (only on maps that have any)
  if (w.solids.length) out.json('SOLD', w.solids.map(o => ({ px: o.px.map(q), py: o.py.map(q), z0: q(o.z0), z1: q(o.z1), top: o.top, a: o.a, b: o.b, cx: q(o.cx), cy: q(o.cy), r: q(o.r), h: q(o.h), mat: o.mat, tint: o.tint, group: o.group, ...(o.skinned ? { skinned: true } : {}), ...(o.roof ? { roof: true } : {}) })));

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
  for (const p of map.props) { prop.u8(p.type); prop.u16(Math.round(p.x * 128)); prop.u16(Math.round(p.y * 128)); prop.u8(Math.round(p.z * 8)); prop.u8(Math.round((((p.h % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 256) & 255); }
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
  let checksum = 0, checked = false;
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
      for (let y = 0; y < w.h; y++)
        for (let x = 0; x < w.w; x++) {
          const runs = c.u8();
          let l = 0;
          for (let k = 0; k < runs; k++) {
            const n = c.u8(), s = c.u8(), m = c.u8(), kit = c.u8(), t = c.u8();
            for (let j = 0; j < n; j++, l++) {
              const i = w.idx(x, y, l);
              w.shape[i] = s; w.mat[i] = m; w.kit[i] = kit; w.tint[i] = t;
            }
            if (s >= Shape.DiagNW) w.diag = true;
          }
        }
    } else if (tag === 'SLOP') {
      const n = c.u32();
      w.corner = new Uint32Array(w.w * w.h * w.lv);
      for (let k = 0; k < n; k++) { const i = c.u32(); w.corner[i] = c.u32(); }
    } else if (tag === 'SOLD') {
      for (const o of c.json<Solid[]>()) w.addSolid(o);
      w.indexSolids();
    } else if (tag === 'EDGE') {
      const n = c.u32();
      for (let k = 0; k < n; k++) { const i = c.u32(); w.edgeMask[i] = c.u8(); w.edgeType[i] = c.u8(); }
    } else if (tag === 'PAVE') {
      const n = c.u32();
      paveCells = new Array(n);
      for (let k = 0; k < n; k++) paveCells[k] = c.u32();
    } else if (tag === 'PROP') {
      const n = c.u32();
      for (let k = 0; k < n; k++) props.push({ type: c.u8(), x: c.u16() / 128, y: c.u16() / 128, z: c.u8() / 8, h: (c.u8() / 256) * Math.PI * 2 });
    } else if (tag === 'ZONE') w.zones = c.json<Zone[]>();
    else if (tag === 'LGRF') lanes = c.json<LaneData>();
    else if (tag === 'SOCK') { const s = c.json<{ parking: ParkSpot[]; spawns: Spawn[]; spots: Spot[]; power?: PowerSpot; capZones?: P3[]; arrivals?: Arrival[] }>(); parking = s.parking; spawns = s.spawns; spots = s.spots; power = s.power; capZones = s.capZones; arrivals = s.arrivals; }
    // unknown chunks are skipped so newer files still load
  }
  if (!world) throw new Error('map has no HEAD');
  if (!checked) throw new Error('map has no checksum');
  return { world, nav: new Nav(world), lanes: new LaneGraph(lanes, world.w), parking, spawns, spots, paveCells, props, ...(power ? { power } : {}), ...(capZones ? { capZones } : {}), ...(arrivals ? { arrivals } : {}), info: { name, checksum, bytes: bytes.length } };
}

/** Problems that would make a map unplayable. Empty means it passed. */
export function validateMap(map: GameMap): string[] {
  const errs: string[] = [];
  const { nav } = map;
  if (!map.spawns.length) errs.push('no spawn sockets');
  const start = map.spawns.length ? nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z) : -1;
  if (start < 0) { errs.push('first spawn is not on walkable ground'); return errs; }
  nav.flood(start);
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
