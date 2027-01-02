// A landmark's file: what the graphics card takes, packed small (12 bytes a corner), once in full and once as it is seen from afar. Written when the map is built (map/marks.ts), read by the workers (tileworker.ts).
import type { Sheet } from './drawtile';

export function packSheets(l: (Sheet | null)[]): Uint8Array {
  const parts: Uint8Array[] = [], head = new Float32Array(1 + l.length * 8); head[0] = l.length;
  l.forEach((s, i) => { if (!s) return; const n = s.pos.length / 3, k = s.idx.length, span = [0, 1, 2].map(a => Math.max(1e-6, s.high[a] - s.low[a])); head.set([n, k, ...s.low, ...span], 1 + i * 8);
    const P = new Uint16Array(n * 3); for (let v = 0; v < n * 3; v++) P[v] = Math.round(((s.pos[v] - s.low[v % 3]) / span[v % 3]) * 65535); const N = new Int8Array(n * 3), C = new Uint8Array(n * 3); for (let v = 0; v < n; v++) for (let a = 0; a < 3; a++) { N[v * 3 + a] = s.nor[v * 4 + a]; C[v * 3 + a] = Math.round(Math.sqrt(s.col[v * 4 + a] / 65535) * 255); }
    const I = n < 65536 ? Uint16Array.from(s.idx) : Uint32Array.from(s.idx); for (const a of [P, N, C, I]) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(b); if (b.length % 4) parts.push(new Uint8Array(4 - (b.length % 4))); } });
  const H = new Uint8Array(head.buffer), out = new Uint8Array(H.length + parts.reduce((a, b) => a + b.length, 0)); out.set(H); let at = H.length; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
export function readSheets(buf: ArrayBuffer, x: number, y: number, z: number): (Sheet | null)[] {
  const m = new Float32Array(buf, 0, 1)[0], head = new Float32Array(buf, 4, m * 8); let at = 4 + m * 32; const take = (n: number) => { const a = at; at += n + ((4 - (n % 4)) % 4); return a; };
  return Array.from({ length: m }, (_, i): Sheet | null => { const [n, k, lx, ly, lz, sx, sy, sz] = head.subarray(i * 8, i * 8 + 8); if (!n) return null; const P = new Uint16Array(buf, take(n * 6), n * 3), N = new Int8Array(buf, take(n * 3), n * 3), C = new Uint8Array(buf, take(n * 3), n * 3), I = n < 65536 ? new Uint16Array(buf, take(k * 2), k) : new Uint32Array(buf, take(k * 4), k), L = [lx + x, ly + z, lz + y], S = [sx, sy, sz];
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint16Array(n * 4); for (let v = 0; v < n; v++) { for (let a = 0; a < 3; a++) { pos[v * 3 + a] = L[a] + (P[v * 3 + a] / 65535) * S[a]; nor[v * 4 + a] = N[v * 3 + a]; const c = C[v * 3 + a] / 255; col[v * 4 + a] = c * c * 65535; } col[v * 4 + 3] = 65535; } return { pos, nor, col, idx: I.slice(), low: L, high: L.map((v, a) => v + S[a]) }; });
}
