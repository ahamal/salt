// Map compiler: runs every recipe, validates the result, and writes
// public/maps/<id>.map plus an index the game reads for its map list.
//   npx tsx tools/compile-maps.ts            compile all maps
//   npx tsx tools/compile-maps.ts --watch    recompile when a recipe or the sim changes
import { writeFileSync, mkdirSync, watch } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Shape } from '../src/sim/world';

const OUT = new URL('../public/maps/', import.meta.url).pathname;

function compileAll(): boolean {
  mkdirSync(OUT, { recursive: true });
  const index: { id: string; title: string; players: [number, number]; hidden: boolean; checksum: number; bytes: number; size: [number, number, number] }[] = [];
  let ok = true;
  for (const r of RECIPES) {
    const t0 = Date.now();
    const map = r.build();
    const errs = validateMap(map);
    const bytes = encodeMap(r.title, map);
    const back = decodeMap(bytes); // also proves the file reads back
    const w = map.world;
    let solid = 0, edges = 0, ladders = 0, glass = 0;
    for (let i = 0; i < w.shape.length; i++) { if (w.shape[i]) solid++; if (w.shape[i] === Shape.Glass) glass++; if (w.edgeMask[i]) { edges++; if (w.edgeType[i] === 5) ladders++; } }
    console.log(`${r.id}: ${w.w}x${w.h}x${w.lv}, ${solid} blocks, ${edges} edge cells (${ladders} ladder), ${glass} glass, ${map.lanes.juncs.length} junctions (${map.lanes.juncs.filter(j => j.signal).length} signalled), ` +
      `${map.lanes.segs.length} lane segments (${map.lanes.totalLen} blocks), ${map.lanes.conns.length} connectors, ${map.spawns.length} spawns, ${map.spots.length} pickup sockets, ${map.parking.length} parking, ${map.props.length} props, ${w.zones.length} zones`);
    console.log(`  ${bytes.length} bytes (${gzipSync(bytes).length} gzipped), checksum ${back.info.checksum.toString(16)}, built in ${Date.now() - t0} ms`);
    if (errs.length) { ok = false; for (const e of errs.slice(0, 20)) console.log(`  ERROR ${e}`); if (errs.length > 20) console.log(`  ... and ${errs.length - 20} more`); }
    else console.log('  validator: no errors');
    writeFileSync(OUT + r.id + '.map', bytes);
    index.push({ id: r.id, title: r.title, players: r.players, hidden: !!r.hidden, checksum: back.info.checksum, bytes: bytes.length, size: [w.w, w.h, w.lv] });
  }
  writeFileSync(OUT + 'index.json', JSON.stringify(index, null, 2) + '\n');
  return ok;
}

const ok = compileAll();
if (process.argv.includes('--watch')) {
  console.log('watching maps/ and src/sim/ ...');
  let timer: NodeJS.Timeout | null = null;
  const again = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => { console.log('\nchange detected; restart the compiler to pick up code changes'); }, 200); };
  for (const dir of ['../maps/', '../src/sim/', '../src/map/']) watch(new URL(dir, import.meta.url).pathname, again);
} else process.exit(ok ? 0 : 1);
