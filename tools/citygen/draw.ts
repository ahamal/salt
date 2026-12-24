// Draws a plan as a picture: npx tsx tools/citygen/draw.ts out.svg maps/kathmandu.json
import { readFileSync, writeFileSync } from 'node:fs';
import { floors, parts, isFloor, Floor } from '../../src/map/plan';
import { PLAIN } from '../../src/sim/world';
const p = ((j: any) => ({ name: "", size: j.size, shapes: j.set ?? j.shapes }))(JSON.parse(readFileSync(process.argv[3], 'utf8'))), F = floors(p), C: any = { [Floor.Sea]: '#1f5f8b', [Floor.Bare]: '#c22', [Floor.Water]: '#2f7fb0', [Floor.Grass]: '#5f9a4a', [Floor.Pave]: '#a5a7aa', [Floor.Walk]: '#b9a48c', [Floor.Road]: '#3b3d42' }, col = Object.values(PLAIN).map(v => '#' + v[1].toString(16).padStart(6, '0'));
let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 576" width="1728" height="1728">`;
for (let y = 0; y < 576; y++) for (let x = 0; x < 576;) { let e = x; while (e < 576 && F.use[y * 576 + e] === F.use[y * 576 + x]) e++; o += `<rect x="${x}" y="${y}" width="${e - x}" height="1.02" fill="${C[F.use[y * 576 + x]]}"/>`; x = e; }
const P = p.shapes.filter((s: any) => !isFloor(s)).flatMap((s: any) => parts(s).map((q: any) => ({ q, s }))).sort((a: any, b: any) => a.q.z1 - b.q.z1);
for (const { q, s } of P) o += `<polygon points="${q.px.map((x: number, i: number) => `${x},${q.py[i]}`).join(' ')}" fill="${s.kind === 'tree' ? '#2f6b2a' : s.kind === 'stairs' ? '#ddd' : col[q.tint ?? 0]}" ${s.kind === 'tree' ? 'stroke="#2f6b2a" stroke-width="1.6"' : 'stroke="#0005" stroke-width=".15"'}/>`;
for (const s of p.shapes) if (s.kind === 'place') o += `<text x="${s.x + s.w / 2}" y="${s.y + s.h / 2}" font-size="5" font-family="Arial" font-weight="bold" text-anchor="middle" fill="#fff" stroke="#000" stroke-width=".9" paint-order="stroke">${s.name}</text>`;
writeFileSync(process.argv[2], o + '</svg>');
