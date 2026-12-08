// Draws the app icons (the SC mark on navy, the same shapes as public/favicon.svg) as PNG
// files for phones' home screens, which do not take an SVG.
//   npx tsx tools/make-icons.ts
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const NAVY = [0x0b, 0x13, 0x20], INK = [0xf3, 0xef, 0xe6], HOT = [0xff, 0x6a, 0x2b];
type Pt = [number, number];

// the two letters as lines of points, in the favicon's 64-unit square
const bez = (a: Pt, b: Pt, c: Pt, d: Pt, out: Pt[]) => { for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; out.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } };
const S: Pt[] = [];
bez([31.5, 23.6], [31.5, 16.8], [12.5, 16.8], [12.5, 25.2], S);
bez([12.5, 25.2], [12.5, 33.6], [31.5, 30.4], [31.5, 38.8], S);
bez([31.5, 38.8], [31.5, 47.2], [12.5, 47.2], [12.5, 40.4], S);
const C: Pt[] = [];
{ // an arc of radius 13 from (50.2, 22.8) round the far side to (50.2, 41.2)
  const cx = 50.2 - Math.sqrt(13 * 13 - 9.2 * 9.2), cy = 32, a0 = Math.atan2(22.8 - cy, 50.2 - cx);
  for (let i = 0; i <= 48; i++) { const a = a0 - (Math.PI * 2 + 2 * a0) * (i / 48); C.push([cx + Math.cos(a) * 13, cy + Math.sin(a) * 13]); }
}
const dist = (p: Pt[], x: number, y: number) => {
  let best = 1e9;
  for (let i = 0; i + 1 < p.length; i++) {
    const ax = p[i][0], ay = p[i][1], bx = p[i + 1][0] - ax, by = p[i + 1][1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)));
    best = Math.min(best, Math.hypot(x - ax - bx * t, y - ay - by * t));
  }
  return best;
};

/** One icon, `size` pixels square. `frame` draws the rounded border of the favicon; without it the mark sits a little smaller on a full navy square (what phones crop to their own shape). */
function icon(size: number, frame: boolean): Buffer {
  const scale = frame ? 1 : 0.78, SS = 3;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const x = ((px + (sx + 0.5) / SS) / size * 64 - 32) / scale + 32, y = ((py + (sy + 0.5) / SS) / size * 64 - 32) / scale + 32;
        let col: number[] | null = NAVY;
        if (frame) {
          // a rounded square 58 across with corners of 13, edged in ink 4 wide; clear outside it
          const qx = Math.abs(x - 32) - (29 - 13), qy = Math.abs(y - 32) - (29 - 13);
          const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 13;
          col = d > 2 ? null : d > -2 ? INK : NAVY;
        }
        if (col && dist(S, x, y) < 3.5) col = INK;
        if (col && dist(C, x, y) < 3.75) col = HOT;
        if (col) { r += col[0]; g += col[1]; b += col[2]; a += 255; }
      }
      const n = SS * SS, o = py * (size * 4 + 1) + 1 + px * 4, k = a / 255 || 1;
      raw[o] = Math.round(r / k); raw[o + 1] = Math.round(g / k); raw[o + 2] = Math.round(b / k); raw[o + 3] = Math.round(a / n);
    }
  }
  const crcT = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    let c = 0xffffffff; for (const v of body) c = crcT[(c ^ v) & 255] ^ (c >>> 8);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE((c ^ 0xffffffff) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, size, frame] of [['icon-192.png', 192, true], ['icon-512.png', 512, true], ['icon-maskable-512.png', 512, false], ['apple-touch-icon.png', 180, false]] as const) {
  const png = icon(size, frame);
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png);
  console.log(`${name}  ${size} px  ${png.length} bytes`);
}
