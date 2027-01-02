// Draws one tile of a quarter (map/tiles.ts): from its measures to the numbers the graphics card takes. No page is needed, so it runs in the background while one plays (tileworker.ts) and when a map is built.
import { Build } from './art/shapes';
import { settle } from './art/settle';
import { asonTile } from './ason';
import { thamelTile } from './thamel';
import { greenLight, greenTile } from './green';
import { realLight, realTile } from './real';
import { plainTile, lightOf, type Light } from './plain';
import type { TileData } from '../map/tiles';

export interface Sheet { pos: Float32Array; nor: Int8Array; col: Uint16Array; idx: Uint16Array | Uint32Array; low: number[]; high: number[] }
export interface Drawn { body: Sheet | null; lit: Sheet | null; /** Plain bodies for the sun, where there are any: they cast the shadow, and not every brick and letter on them. */ shade: Sheet | null }

interface Ready { b: Build; lit: Build; shade: Build; /** How far its surfaces are to stand apart (settle.ts); 0: it is drawn in clear layers. */ gap?: number }
function shapes(d: TileData): Ready {
  if (d.kind === 'mark') return { b: new Build(), lit: new Build(), shade: new Build(), gap: 0 }; // (kept whole: map/marks.ts)
  const b = new Build(), lit = new Build(), shade = new Build();
  const gap = d.kind === 'ason' ? asonTile(d, b, lit) : d.kind === 'thamel' ? thamelTile(d, b, lit, shade) : d.kind === 'green' ? greenTile(d, b, shade) : d.kind === 'real' ? realTile(d, b, lit) : plainTile(d, b, lit, shade);
  return { b, lit, shade, gap };
}
export function drawTile(d: TileData): Drawn {
  const { b, lit, shade, gap } = shapes(d), { pos, col, pieces } = b.raw;
  // (moved clear of each other as was worked out when the map was built; if the drawing has changed since, it is worked out now, which takes longer and is as right)
  if (gap !== 0) { if (d.fix !== undefined && d.n === pos.length / 3) apply(pos, d.fix); else settle(pos, col, pieces, gap); }
  return { body: sheet(b), lit: sheet(lit), shade: sheet(shade, true) };
}
/** When the map is built: draw it once, note what has to be moved, and measure it. */
export function bakeTile(d: TileData): { box: [number, number, number, number]; high: number; tris: number } {
  const { b, lit, shade, gap } = shapes(d), { pos, col, pieces } = b.raw; delete d.fix; delete d.n;
  if (gap !== 0 && pos.length) { const was = pos.slice(); settle(pos, col, pieces, gap); d.n = pos.length / 3; d.fix = moves(was, pos); }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, high = 0; for (const s of [b, lit, shade]) { const q = s.raw.pos; for (let i = 0; i < q.length; i += 3) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 2]); y1 = Math.max(y1, q[i + 2]); high = Math.max(high, q[i + 1]); } }
  const r = (v: number) => Math.round(v * 100) / 100; return { box: [r(x0), r(y0), r(x1), r(y1)], high: r(high), tris: b.tris + lit.tris };
}
/** A tile as it is seen from far off, or for the moment before it is drawn in full: walls and a lid to each house. */
export const lightTile = (d: TileData): Light => d.kind === 'green' ? greenLight(d) : d.kind === 'real' ? realLight(d) : lightOf(d);

// ---- the corners that were moved: how many were passed over, and by how much each was moved along the three ways, in 65536ths of a block
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', FINE = 65536;
function moves(was: number[], now: number[]): string {
  let out = ''; const put = (v: number) => { do { const q = v & 31; v >>>= 5; out += B64[q | (v ? 32 : 0)]; } while (v); }, zig = (v: number) => (v < 0 ? -v * 2 - 1 : v * 2);
  let last = 0, b: number[] = [0, 0, 0]; for (let i = 0; i < now.length; i += 3) { const m = [0, 1, 2].map(k => Math.round((now[i + k] - was[i + k]) * FINE)); if (!m[0] && !m[1] && !m[2]) continue; put(i / 3 - last); last = i / 3; const same = m.every((v, k) => v === b[k]); put(same ? 0 : 1); if (!same) { for (const v of m) put(zig(v)); b = m; } }
  return out;
}
const AT = new Uint8Array(128); [...B64].forEach((c, i) => (AT[c.charCodeAt(0)] = i));
function apply(pos: number[], fix: string) {
  let p = 0, at = 0, dx = 0, dy = 0, dz = 0; const get = () => { let v = 0, s = 0; for (;;) { const q = AT[fix.charCodeAt(p++)]; v |= (q & 31) << s; if (!(q & 32)) return v; s += 5; } }, zag = (v: number) => (v & 1 ? -(v + 1) / 2 : v / 2);
  while (p < fix.length) { at += get(); if (get()) { dx = zag(get()) / FINE; dy = zag(get()) / FINE; dz = zag(get()) / FINE; } pos[at * 3] += dx; pos[at * 3 + 1] += dy; pos[at * 3 + 2] += dz; }
}

/** A Build as the card takes it: each face's corners once, its way out and its colour packed small. About a third of what it is otherwise. */
export function sheet(b: Build, bare = false, every = false): Sheet | null {
  const { pos, col } = b.raw, n = pos.length / 3; if (!n) return null;
  const P = new Float32Array(n * 3), N = new Int8Array(bare ? 0 : n * 4), C = new Uint16Array(bare ? 0 : n * 4), I = new Uint32Array(n); let m = 0, k = 0; const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < n; t += 3) {
    const i = t * 3, ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-9 && !every) continue; // (no size: nothing to see; `every`: kept all the same, where others count on the corners)
    x = Math.round((x / (l || 1)) * 127); y = Math.round((y / (l || 1)) * 127); z = Math.round((z / (l || 1)) * 127);
    for (let c = 0; c < 3; c++) {
      const q = (t + c) * 3, px = Math.fround(pos[q]), py = Math.fround(pos[q + 1]), pz = Math.fround(pos[q + 2]), r = bare ? 0 : Math.round(Math.min(1, col[q]) * 65535), g = bare ? 0 : Math.round(Math.min(1, col[q + 1]) * 65535), bl = bare ? 0 : Math.round(Math.min(1, col[q + 2]) * 65535);
      let at = -1; for (let e = m - 1, s = Math.max(0, m - (bare ? 24 : 6)); e >= s; e--) if (P[e * 3] === px && P[e * 3 + 1] === py && P[e * 3 + 2] === pz && (bare || (N[e * 4] === x && N[e * 4 + 1] === y && N[e * 4 + 2] === z && C[e * 4] === r && C[e * 4 + 1] === g && C[e * 4 + 2] === bl))) { at = e; break; }
      if (at < 0) { at = m++; P[at * 3] = px; P[at * 3 + 1] = py; P[at * 3 + 2] = pz; if (!bare) { N[at * 4] = x; N[at * 4 + 1] = y; N[at * 4 + 2] = z; C[at * 4] = r; C[at * 4 + 1] = g; C[at * 4 + 2] = bl; C[at * 4 + 3] = 65535; } if (px < low[0]) low[0] = px; if (py < low[1]) low[1] = py; if (pz < low[2]) low[2] = pz; if (px > high[0]) high[0] = px; if (py > high[1]) high[1] = py; if (pz > high[2]) high[2] = pz; }
      I[k++] = at;
    }
  }
  return { pos: P.slice(0, m * 3), nor: N.slice(0, m * 4), col: C.slice(0, m * 4), idx: m < 65536 ? Uint16Array.from(I.subarray(0, k)) : I.slice(0, k), low, high };
}
export const buffersOf = (s: Sheet | null): ArrayBuffer[] => (s ? [s.pos.buffer, s.nor.buffer, s.col.buffer, s.idx.buffer] as ArrayBuffer[] : []);
