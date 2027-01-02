// The background half of render/tiles.ts: reads the files a map's tiles are in and draws them, one at a time, in the order they are asked for. There are a few of these at work side by side.
import { readSheets } from './sheetfile';
import { buffersOf, drawTile, lightTile, sheet, type Sheet } from './drawtile';
import { Build } from './art/shapes';
import type { TileData } from '../map/tiles';

export type Ask = { file: string } & ({ tile: number } | { light: true });
export type Answer = { file: string } & ({ tile: number; body: Sheet | null; shade: Sheet | null } | { light: Sheet | null; /** Where each of its tiles ends among the corners of its faces. */ ends: number[] } | { lost: true; tile?: number });
const files = new Map<string, Promise<TileData[]>>();
function read(url: string): Promise<TileData[]> {
  let f = files.get(url); if (f) { files.delete(url); files.set(url, f); return f; }
  files.set(url, f = fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); })); f.catch(() => files.delete(url));
  if (files.size > 12) files.delete(files.keys().next().value!); // (the one not asked for longest)
  return f;
}
const post = (a: Answer, t: ArrayBuffer[] = []) => (self as unknown as Worker).postMessage(a, t);
self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  try {
    const all = await read(data.file);
    // (a landmark was drawn when the map was built: its file holds it in full and as it is from afar)
    if (all[0]?.kind === 'mark') { const t = all[0], url = data.file.replace(/[^/]+\.json/, (t.p as { bin: string }).bin), r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const [body, light] = readSheets(await r.arrayBuffer(), t.x, t.y, t.z); if ('tile' in data) post({ file: data.file, tile: data.tile, body, shade: null }, buffersOf(body)); else post({ file: data.file, light, ends: [light?.idx.length ?? 0] }, buffersOf(light)); return; }
    if ('tile' in data) { const d = drawTile(all[data.tile]); post({ file: data.file, tile: data.tile, body: d.body, shade: d.shade }, [...buffersOf(d.body), ...buffersOf(d.shade)]); return; }
    const one = new Build(), ends = all.map(t => one.absorb(lightTile(t), 1, 0, 0, 0).raw.pos.length / 3), s = sheet(one, false, true);
    post({ file: data.file, light: s, ends }, buffersOf(s));
  } catch (e) { console.error(e); post({ file: data.file, lost: true, ...('tile' in data ? { tile: data.tile } : {}) }); }
};
