// Map compiler: runs recipes, validates the result, and writes public/maps/<id>.map, what its tiles hold beside it (public/maps/<id>/), and an index the game reads for its map list.
//   npx tsx tools/compile-maps.ts            every map whose recipe, or anything it is made with, has changed since it was last built
//   npx tsx tools/compile-maps.ts ason k4    these, whether they have changed or not
//   npx tsx tools/compile-maps.ts --all      every one
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IDS, recipe } from '../maps/list';
import { OFFERED } from '../maps/offered';
import type { MapStatus } from '../src/map/recipe';
import { checkStandard } from '../src/map/standard';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { tileFiles } from '../src/map/tiles';
import { bakeTile } from '../src/render/drawtile';
import { Shape } from '../src/sim/world';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = join(ROOT, 'public/maps/');
interface Entry { id: string; title: string; players: [number, number]; hidden: boolean; status: MapStatus; about: string; checksum: number; bytes: number; size: [number, number, number]; /** What it was made from. */ from?: string; tiles?: number }

// ---- what a map is made from: its recipe and every file that reads, and for one drawn in tiles the drawing as well
const known = new Map<string, { hash: string; uses: string[] }>();
function file(p: string) {
  let k = known.get(p); if (k) return k; const text = readFileSync(p, 'utf8'); known.set(p, k = { hash: createHash('sha1').update(text).digest('hex'), uses: [] });
  if (p.endsWith('.ts')) for (const m of text.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) { if (/import type [^;]*$/.test(text.slice(text.lastIndexOf('\n', m.index) + 1, m.index))) continue; const q = resolve(dirname(p), m[1]), f = [q, `${q}.ts`].find(x => /\.(ts|json)$/.test(x) && existsSync(x)); if (f) k.uses.push(f); }
  return k;
}
function madeFrom(roots: string[]): string { const seen = new Set<string>(), go = (p: string) => { if (seen.has(p)) return; seen.add(p); for (const u of file(p).uses) go(u); }; roots.forEach(r => go(join(ROOT, r))); return createHash('sha1').update([...seen].sort().map(p => p.slice(ROOT.length) + file(p).hash).join('\n')).digest('hex').slice(0, 16); }
const sum = (id: string, tiles: boolean) => madeFrom([`maps/${id}.ts`, 'src/map/format.ts', 'tools/../maps/offered.ts', ...(tiles ? ['src/render/drawtile.ts'] : [])]);

mkdirSync(OUT, { recursive: true });
const old: Entry[] = existsSync(OUT + 'index.json') ? JSON.parse(readFileSync(OUT + 'index.json', 'utf8')) : [], index: Entry[] = [], before = (id: string) => old.find(i => i.id === id);
const named = process.argv.slice(2).filter(a => !a.startsWith('--')), list = named.length ? named : IDS.filter(id => { const o = before(id); return process.argv.includes('--all') || !o || !existsSync(`${OUT}${id}.map`) || o.from !== sum(id, !!o.tiles); });
let ok = true; if (!list.length) console.log('every map is up to date');
for (const id of list) {
  const r = await recipe(id), t0 = Date.now(), map = r.build(), t1 = Date.now();
  let tris = 0; for (const t of map.tiles ?? []) { const b = bakeTile(t.data!); t.box = b.box; t.high = b.high; t.tris = b.tris; tris += b.tris; } const t2 = Date.now();
  const files = tileFiles(map), dir = `${OUT}${id}`; if (files.size) map.tilesV = createHash('sha1').update([...files].map(f => f.join()).join()).digest('hex').slice(0, 10);
  const errs = [...validateMap(map), ...(r.standard ? checkStandard(map) : [])], bytes = encodeMap(r.title, map), back = decodeMap(bytes), w = map.world; // (read back, which proves that it can be)
  let solid = 0, edges = 0; for (let i = 0; i < w.shape.length; i++) { if (w.shape[i] !== Shape.Empty) solid++; if (w.edgeMask[i]) edges++; }
  console.log(`${r.id}: ${w.w}x${w.h}x${w.lv}, ${solid} blocks, ${w.solids.length} solids, ${edges} edge cells, ${map.lanes.juncs.length} junctions, ${map.lanes.segs.length} lane segments (${Math.round(map.lanes.totalLen)} blocks), ${map.spawns.length} spawns, ${map.spots.length} pickups, ${map.parking.length} parking, ${w.zones.length} zones`);
  console.log(`  ${bytes.length} bytes (${gzipSync(bytes).length} gzipped), checksum ${back.info.checksum.toString(16)}, built in ${t1 - t0} ms${files.size ? `; ${map.tiles!.length} tiles in ${files.size} files, ${Math.round([...files.values()].reduce((a, f) => a + f.length, 0) / 1000)} kB, ${Math.round(tris / 1000)}k triangles, drawn in ${t2 - t1} ms` : ''}`);
  if (errs.length) { ok = false; for (const e of errs.slice(0, 20)) console.log(`  ERROR ${e}`); if (errs.length > 20) console.log(`  ... and ${errs.length - 20} more`); } else console.log('  validator: no errors');
  writeFileSync(OUT + id + '.map', bytes);
  if (files.size) { mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (!files.has(f.replace('.json', ''))) rmSync(join(dir, f)); for (const [f, text] of files) writeFileSync(join(dir, `${f}.json`), text); }
  index.push({ id, title: r.title, players: r.players, hidden: !OFFERED.includes(id), status: r.status, about: r.about, checksum: back.info.checksum, bytes: bytes.length, size: [w.w, w.h, w.lv], from: sum(id, files.size > 0), ...(files.size ? { tiles: files.size } : {}) });
}
// (the others keep the line they have)
writeFileSync(OUT + 'index.json', JSON.stringify(IDS.flatMap(id => index.find(i => i.id === id) ?? before(id) ?? []), null, 2) + '\n');
process.exit(ok ? 0 : 1);
