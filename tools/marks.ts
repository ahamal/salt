// What landmarks there are to take from the accurate drawings (src/render/areas): each one's name, how large it is in blocks, how high, how many triangles, and where it was drawn.   npx tsx tools/marks.ts [area ...]
import { readdirSync, existsSync } from 'node:fs';
import { storeOf } from '../src/render/areas/pick';
const dir = new URL('../src/render/areas/', import.meta.url).pathname, want = process.argv.slice(2), U = 1.6, f = (v: number) => (v / U).toFixed(1);
for (const a of readdirSync(dir).filter(d => existsSync(`${dir}${d}/index.ts`) && (!want.length || want.includes(d)))) {
  try {
    const t0 = Date.now(), { default: area } = await import(`${dir}${a}/index.ts`), all = storeOf(a, area), by = new Map<string, { n: number; t: number; b: number[] }>();
    for (const p of all) { const q = p.b.raw.pos; let o = by.get(p.name); if (!o) by.set(p.name, o = { n: 0, t: 0, b: [1e9, 1e9, -1e9, -1e9, 1e9, -1e9] }); o.n++; o.t += p.b.tris; for (let i = 0; i < q.length; i += 3) { o.b[0] = Math.min(o.b[0], q[i]); o.b[1] = Math.min(o.b[1], q[i + 2]); o.b[2] = Math.max(o.b[2], q[i]); o.b[3] = Math.max(o.b[3], q[i + 2]); o.b[4] = Math.min(o.b[4], q[i + 1]); o.b[5] = Math.max(o.b[5], q[i + 1]); } }
    console.log(`\n== ${a} (${area.title}) ${Math.round(all.reduce((n, p) => n + p.b.tris, 0) / 1000)}k triangles, ${Date.now() - t0} ms`);
    for (const [n, o] of by) console.log(`${n}${o.n > 1 ? ` x${o.n}` : ''} | ${f(o.b[2] - o.b[0])} x ${f(o.b[3] - o.b[1])}, ${f(o.b[4])} to ${f(o.b[5])} high | ${o.t} | at ${f((o.b[0] + o.b[2]) / 2)}, ${f((o.b[1] + o.b[3]) / 2)}`);
  } catch (e) { console.log(`\n== ${a}: ${(e as Error).stack?.split('\n').slice(0, 3).join(' ')}`); }
}
