// Draws what tools/levelstats.ts measured: npx tsx tools/leveldraw.ts <data.json> <out-prefix> "<title>"
// Two pictures: where players come back and die, and where they spend their time and which pickups they use.
import { readFileSync, writeFileSync } from 'node:fs';
const [src, out, title = ''] = process.argv.slice(2);
const d = JSON.parse(readFileSync(src, 'utf8'));
const S = 4.5, PAD = 36, W = d.w * S + PAD * 2, H = W + 64;
const px = (v: number) => (PAD + v * S).toFixed(1);
const base = (c: number) => c === 0 ? '#cfe3ec' : c === 1 ? '#9c9c98' : c >= 2 && c <= 9 ? '#c9c5bc' : c === 10 ? '#dfe9d2' : '#efede6';
function raster(col: (i: number) => string): string { let s = ''; for (let y = 0; y < d.h; y++) { let x = 0; while (x < d.w) { const c = col(y * d.w + x); let e = x; while (e + 1 < d.w && col(y * d.w + e + 1) === c) e++; s += `<rect x="${px(x)}" y="${px(y)}" width="${((e - x + 1) * S + 0.4).toFixed(1)}" height="${(S + 0.4).toFixed(1)}" fill="${c}"/>`; x = e + 1; } } return s; }
const head = (t: string, sub: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#f7f5ef"/><text x="${PAD}" y="16" font-size="15" font-weight="bold" fill="#1c1c1c">${t}</text><text x="${PAD}" y="30" font-size="11" fill="#444">${sub}</text>`;
const zones = () => d.zones.filter((z: any) => z.type === 'district').map((z: any) => `<rect x="${px(z.x0)}" y="${px(z.y0)}" width="${(z.x1 - z.x0 + 1) * S}" height="${(z.y1 - z.y0 + 1) * S}" fill="none" stroke="#333" stroke-width="0.8" stroke-dasharray="5 4"/><text x="${px(z.x0 + 2)}" y="${(+px(z.y0) + 13).toFixed(1)}" font-size="11" font-weight="bold" fill="#222" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-opacity="0.8">${z.name}</text>`).join('');
const sub = `${d.id}, ${d.mode}, ${d.seats} bots, ${d.matches} matches of ${d.mins} minutes.`;
{
  let s = head(`${title}: where players come back and where they die`, `${sub} Green rings: a player coming back. Red dots: a death. Stars: the hospital and police doors.`) + raster(i => base(d.cls[i])) + zones();
  for (let k = 0; k < d.born.length; k += 2) s += `<circle cx="${px(d.born[k])}" cy="${px(d.born[k + 1])}" r="5" fill="none" stroke="#1d8a3c" stroke-width="1.1" stroke-opacity="0.55"/>`;
  for (let k = 0; k < d.deaths.length; k += 2) s += `<circle cx="${px(d.deaths[k])}" cy="${px(d.deaths[k + 1])}" r="2.6" fill="#c0392b" fill-opacity="0.7"/>`;
  for (const o of d.doors) s += `<path d="M${px(o.x)} ${(+px(o.y) - 9).toFixed(1)} l2.6 6 6.4 .6 -4.9 4.2 1.5 6.3 -5.6 -3.4 -5.6 3.4 1.5 -6.3 -4.9 -4.2 6.4 -.6z" fill="#f2c200" stroke="#333" stroke-width="1"/>`;
  s += `<text x="${PAD}" y="${H - 14}" font-size="11" fill="#333">${d.deaths.length / 2} deaths, ${d.born.length / 2} returns.</text>`;
  writeFileSync(out + '-deaths.svg', s + '</svg>');
}
{
  const fw = Math.ceil(d.w / 4), max = Math.max(...d.fine), tot = d.fine.reduce((a: number, b: number) => a + b, 0);
  const heat = (v: number) => { const t = Math.min(1, Math.sqrt(v / max)); return t < 0.02 ? null : `rgba(${Math.round(255 - 60 * t)},${Math.round(200 - 170 * t)},${Math.round(60 - 30 * t)},${(0.25 + 0.6 * t).toFixed(2)})`; };
  let s = head(`${title}: where players are, and which pickups they take`, `${sub} Orange to red: time spent (each square is 4 blocks). Pickups: filled if taken at least once a match on average, hollow if not.`) + raster(i => base(d.cls[i]));
  for (let i = 0; i < d.fine.length; i++) { const c = heat(d.fine[i]); if (c) s += `<rect x="${px((i % fw) * 4)}" y="${px(Math.floor(i / fw) * 4)}" width="${4 * S}" height="${4 * S}" fill="${c}"/>`; }
  s += zones();
  let usedN = 0;
  for (const p of d.pickups) { const used = p.taken >= 1; if (used) usedN++; const c = p.up > 0.1 ? '#7a3fb0' : p.type >= 20 ? '#1c4f86' : '#1d6fb8'; s += `<circle cx="${px(p.x)}" cy="${px(p.y)}" r="4" fill="${used ? c : '#fff'}" stroke="${c}" stroke-width="1.5"/>`; }
  void tot;
  s += `<g font-size="11" fill="#333" transform="translate(${PAD} ${H - 18})"><circle cx="6" cy="0" r="4" fill="#1d6fb8"/><text x="16" y="4">on the street</text><circle cx="116" cy="0" r="4" fill="#7a3fb0"/><text x="126" y="4">on a roof</text><circle cx="206" cy="0" r="4" fill="#1c4f86"/><text x="216" y="4">for cars</text><text x="300" y="4">${usedN} of ${d.pickups.length} pickups are taken at least once a match on average.</text></g>`;
  writeFileSync(out + '-use.svg', s + '</svg>');
}
console.log('wrote', out + '-deaths.svg', out + '-use.svg');
