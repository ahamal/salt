// The landmarks of the accurate drawings, one by one, for the city to take what it needs of them (src/map/marks.ts): each by its name, drawn about the middle of its own area. Used when a map is built, never in the game.
import * as THREE from 'three';
import { Build } from '../art/shapes';
import { ground, Site, putInto, streets, walls, type Area } from './engine';
import { U, type Ink, type Perch } from '../basantapur/kit';

export interface Piece { name: string; b: Build; /** Where its middle was put, in drawing units, and which way it was turned (degrees), if it was drawn about a middle of its own. */ at?: [number, number, number]; }
/** A site that keeps what is put on it instead of making meshes of it. */
export class Store extends Site {
  kept: Piece[] = [];
  override piece(name: string, draw: (k: Ink) => void) { const k = { b: new Build(), lit: new Build() }; draw(k); if (k.b.tris) this.kept.push({ name, b: k.b }); }
  override place(name: string, x: number, y: number, turn: number, draw: (k: Ink, perch: Perch[]) => void, up = 0) {
    const g = { b: new Build(), lit: new Build() }; draw(g, []); const b = new Build(), M = 0.277 * U, z = this.z(x, y) + up; putInto(b, g.b, x * M, z, y * M, (turn * Math.PI) / 180); if (b.tris) this.kept.push({ name, b, at: [x, y, turn] });
  }
  override many(name: string, spots: number[][], draw: (k: Ink, i: number) => void) { const b = new Build(), M = 0.277 * U; spots.forEach(([x, y, turn = 0, up = 0], i) => { const g = { b: new Build(), lit: new Build() }; draw(g, i); putInto(b, g.b, x * M, this.z(x, y) + up, y * M, (turn * Math.PI) / 180); }); if (b.tris) this.kept.push({ name, b }); }
  /** (a thing with a picture on it, such as an eye: its plain faces only) */
  override object(name: string, o: THREE.Object3D, x: number, y: number, turn = 0, up = 0) {
    const b = new Build(), M = 0.277 * U, c = new THREE.Color(), v = new THREE.Vector3(); o.position.set(x * M, this.z(x, y) + up, y * M); o.rotation.y = (-turn * Math.PI) / 180; o.updateMatrixWorld(true);
    o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position, C = g.attributes.color, mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshLambertMaterial; for (let i = 0; i + 2 < P.count; i += 3) { const t = [0, 1, 2].map(k => { v.fromBufferAttribute(P, i + k).applyMatrix4(m.matrixWorld); return [v.x, v.y, v.z]; }); if (C) c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); else c.copy(mat.color); b.tri(t[0], t[1], t[2], c.getHex()); } });
    if (b.tris) this.kept.push({ name, b }); return o;
  }
}
const known = new Map<string, Piece[]>();
/** Everything drawn for an area, but its ordinary houses, its streets and its ground. */
export function storeOf(name: string, area: Area, only?: { streets: [number, string, number[][], string][]; walls: number[][][]; ground?: boolean }): Piece[] {
  // (`only`: some of its streets and walls, and nothing else)
  if (only) { const s = new Store({ ...area, data: { ...area.data, streets: only.streets, walls: only.walls } }); if (only.ground) { ground(s); return s.kept.filter(p => p.name.startsWith('Ground ')); } streets(s); walls(s); return s.kept; }
  let k = known.get(name); if (!k) { const s = new Store(area); area.draw(s); known.set(name, k = s.kept); } return k; }
