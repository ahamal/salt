// What can be begun before the game itself has been read: the map's download and the workers that will draw it (render/tiles.ts). The page loads this by itself, ahead of main.ts, which then picks up what is under way.
import { flavorOf } from './flavor';
export interface Early { id: string; index: Promise<MapLine[]>; map: Promise<Uint8Array | null> }
export interface MapLine { id: string; tiles?: number }

const base = import.meta.env.BASE_URL, offered = flavorOf(location.search).maps, asked = new URLSearchParams(location.search).get('map');
let kept: string | undefined; try { kept = JSON.parse(localStorage.getItem('salt-settings-v1') ?? '{}').map; } catch { /* (nothing remembered) */ }
// (as main.ts chooses: what the address asks for, or what was played last if this game offers it, or else its first)
const id = asked ?? (kept && offered.includes(kept) ? kept : offered[0]), index = fetch(`${base}maps/index.json`).then(r => r.json() as Promise<MapLine[]>);
const g = globalThis as unknown as { __early?: Early; __tileWorkers?: Worker[] };
g.__early = { id, index, map: fetch(`${base}maps/${id}.map`).then(async r => (r.ok ? new Uint8Array(await r.arrayBuffer()) : null)).catch(() => null) };
// (a map that is not drawn in tiles has no use for them)
index.then(l => { if (l.find(m => m.id === id)?.tiles) g.__tileWorkers = Array.from({ length: Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)) }, () => new Worker(new URL('./render/tileworker.ts', import.meta.url), { type: 'module' })); }).catch(() => {});
