// The quarters that are drawn in tiles (map/tiles.ts): what is near the picture is drawn in full, nearest first, by workers in the background; what is further off is walls and a lid to each house; and what is well behind is let go of.
// So a city costs what the streets about one cost, and nothing is ever blank: a tile's plain version stands until it is drawn in full.
import * as THREE from 'three';
import type { GameMap } from '../sim/gamemap';
import type { Tile } from '../map/tiles';
import { drawTile, type Sheet } from './drawtile';
import type { Answer, Ask } from './tileworker';

/** How far beyond the picture tiles are drawn in full, and how far one may fall behind before it is let go of; the same for the plain ones; and how far from the middle of the picture anything is drawn in full, however much is in it. */
const NEAR = 14, GONE = 34, LIGHT = 30, LIGHT_GONE = 120, REACH = 62;
/** How much is handed to the graphics card in one frame, in bytes, once the first picture is there. */
const PER_FRAME = 1.6e6;
/** The workers, started as early as can be (src/early.ts), since reading their code takes longer than their first tile. */
export function hire(): Worker[] { const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)); return Array.from({ length: n }, () => new Worker(new URL('./tileworker.ts', import.meta.url), { type: 'module' })); }

interface Here { t: Tile; url: string; state: 0 | 1 | 2; meshes: THREE.Mesh[] }
interface File { url: string; all: Here[]; box: [number, number, number, number]; state: 0 | 1 | 2; mesh: THREE.Mesh | null; ends: number[] }
const geometry = (s: Sheet): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); if (s.nor.length) { g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(s.col, 4, true)); } g.setIndex(new THREE.BufferAttribute(s.idx, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...(s.low as [number, number, number])), new THREE.Vector3(...(s.high as [number, number, number]))); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g;
};
const size = (s: Sheet | null) => (s ? s.pos.byteLength + s.nor.byteLength + s.col.byteLength + s.idx.byteLength : 0);

export class Tiles {
  group = new THREE.Group();
  private files = new Map<string, File>(); private tiles: Here[] = []; private done: Answer[] = []; private busy: number[]; private workers: Worker[];
  private missing = 0; private first = true; private at: number[] = [NaN];
  constructor(map: GameMap, private mat: THREE.Material, private depth: THREE.Material, whole: boolean) {
    const plain = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); this.shadeMat = plain;
    for (const t of map.tiles ?? []) {
      const url = `${map.tilesAt ?? ''}${t.f}.json?v=${map.tilesV}`; let f = this.files.get(url); if (!f) this.files.set(url, f = { url, all: [], box: [Infinity, Infinity, -Infinity, -Infinity], state: 0, mesh: null, ends: [] });
      const h: Here = { t, url, state: 0, meshes: [] }; f.all[t.n] = h; this.tiles.push(h); f.box = [Math.min(f.box[0], t.box[0]), Math.min(f.box[1], t.box[1]), Math.max(f.box[2], t.box[2]), Math.max(f.box[3], t.box[3])];
    }
    if (whole || !map.tilesAt) { this.workers = []; this.busy = []; for (const h of this.tiles) if (h.t.data) { const d = drawTile(h.t.data); this.put(h, d.body, d.shade); } return; }
    const ready = (globalThis as { __tileWorkers?: Worker[] }).__tileWorkers; this.workers = ready ?? hire(); this.busy = this.workers.map(() => 0);
    this.workers.forEach((w, i) => { w.onmessage = (e: MessageEvent<Answer>) => { this.busy[i]--; this.done.push(e.data); this.ask(); }; });
  }
  private shadeMat: THREE.Material;
  private put(h: Here, body: Sheet | null, shade: Sheet | null) {
    h.state = 2;
    if (body) { const m = new THREE.Mesh(geometry(body), this.mat); m.receiveShadow = true; m.castShadow = !shade; m.customDepthMaterial = this.depth; m.userData.settled = true; h.meshes.push(m); this.group.add(m); }
    if (shade) { const m = new THREE.Mesh(geometry(shade), this.shadeMat); m.castShadow = true; m.userData.settled = true; h.meshes.push(m); this.group.add(m); }
  }
  /** Which of a file's tiles its plain version shows: those not drawn in full. */
  private show(f: File) { if (!f.mesh) return; const g = f.mesh.geometry; g.clearGroups(); let from = -1; f.all.forEach((h, i) => { const a = i ? f.ends[i - 1] : 0; if (h.state !== 2) { if (from < 0) from = a; } else if (from >= 0) { if (a > from) g.addGroup(from, a - from, 0); from = -1; } }); const end = f.ends[f.ends.length - 1] ?? 0; if (from >= 0 && end > from) g.addGroup(from, end - from, 0); f.mesh.visible = g.groups.length > 0; }
  private drop(l: THREE.Mesh[]) { for (const m of l) { this.group.remove(m); m.geometry.dispose(); } }
  private queue: Ask[] = [];
  /** Hand out the next pieces of work: two to a worker, so that none waits for the page, and no more, so that what is wanted can still change. */
  private ask() { for (;;) { const i = this.busy.indexOf(Math.min(...this.busy)); if (i < 0 || this.busy[i] >= 2 || !this.queue.length) return; const a = this.queue.shift()!; const f = this.files.get(a.file)!; if ('tile' in a) { if (f.all[a.tile].state) continue; f.all[a.tile].state = 1; } else { if (f.state) continue; f.state = 1; } this.busy[i]++; this.workers[i].postMessage(a); } }
  /** How many of the tiles in the picture are still to be drawn. */
  waiting(): number { return this.missing; }
  view(x0: number, y0: number, x1: number, y1: number) {
    if (!this.workers.length) return;
    // ---- what has come back
    for (let sent = 0; this.done.length && (this.first || sent < PER_FRAME); ) {
      const a = this.done.shift()!, f = this.files.get(a.file)!;
      if ('lost' in a) { if (a.tile !== undefined) f.all[a.tile].state = 0; else f.state = 0; continue; }
      if ('tile' in a) { const h = f.all[a.tile]; this.put(h, a.body, a.shade); sent += size(a.body) + size(a.shade); this.show(f); }
      else { f.state = 2; f.ends = a.ends; if (a.light) { const m = f.mesh = new THREE.Mesh(geometry(a.light), [this.mat]); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.depth; this.group.add(m); this.show(f); sent += size(a.light); } }
      this.at = [NaN];
    }
    // ---- what is wanted now (looked at again when the picture has moved by a block)
    const was = this.at; if (Math.abs(x0 - was[0]) + Math.abs(y0 - was[1]) + Math.abs(x1 - was[2]) + Math.abs(y1 - was[3]) < 1) return; this.at = [x0, y0, x1, y1];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, off = (b: number[]) => Math.max(b[0] - x1, x0 - b[2], b[1] - y1, y0 - b[3], 0), from = (b: number[]) => Math.hypot(Math.max(b[0] - mx, mx - b[2], 0), Math.max(b[1] - my, my - b[3], 0));
    const full: { h: Here; d: number }[] = [], light: { f: File; d: number }[] = []; this.missing = 0;
    for (const h of this.tiles) {
      const d = off(h.t.box), m = from(h.t.box);
      if (h.state === 2 && (d > GONE || m > REACH + 20)) { this.drop(h.meshes); h.meshes = []; h.state = 0; this.show(this.files.get(h.url)!); }
      if (h.state === 2 || d > NEAR || m > REACH) continue; if (d === 0) this.missing++; if (!h.state) full.push({ h, d: d * 1000 + m });
    }
    for (const f of this.files.values()) { const d = off(f.box); if (d > LIGHT_GONE && f.state === 2) { if (f.mesh) this.drop([f.mesh]); f.mesh = null; f.state = 0; } else if (!f.state && d < LIGHT) light.push({ f, d: d * 1000 + from(f.box) }); }
    full.sort((a, b) => a.d - b.d); light.sort((a, b) => a.d - b.d); const see = full.filter(q => q.d < 1000), rest = full.filter(q => q.d >= 1000);
    // (first what is in the picture; the plain ones then, which are quick; then what lies round it)
    this.queue = [...see.map(q => ({ file: q.h.url, tile: q.h.t.n })), ...light.map(q => ({ file: q.f.url, light: true as const })), ...rest.map(q => ({ file: q.h.url, tile: q.h.t.n }))];
    if (!this.missing && this.tiles.length) this.first = false; this.ask();
  }
}
