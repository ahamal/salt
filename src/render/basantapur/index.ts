// Basantapur drawn in full, after photographs and the real outline of it (docs/BASANTAPUR.md). On a page of its own (basantapur.html) until it is liked; not in any map yet.
import * as THREE from 'three';
import { Build } from '../art/shapes';
import { drawMandap } from '../mandap';
import type { World, Zone } from '../../sim/world';
import { mesh, U, type Ink, type Perch } from './kit';
import { drawPalace } from './palace';
import { drawGround, drawKumari, drawTaleju, drawTemples, drawThings, drawTown } from './square';

export function drawBasantapur(town = true) {
  const group = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), perch: Perch[] = [], sizes: [string, number][] = [];
  const piece = (name: string, draw: (k: Ink) => void) => { const k = { b: new Build(), lit: new Build() }; draw(k); sizes.push([name, mesh(k, group, name, mat, glow)]); };
  drawGround(piece); drawPalace(piece, perch); drawTemples(piece, perch); drawKumari(piece, perch); drawTaleju(piece, perch); drawThings(piece); if (town) drawTown(piece);
  const b = new Build(), lit = new Build(), move = drawMandap({ ground: 0 } as World, { x: 3.5, y: 45.3, params: { kind: 'mandap', x: 3.5, y: 45.3, k: 1 / U } } as unknown as Zone, b, lit, group, mat), m = b.mesh(mat); m.name = 'Kasthamandap'; m.castShadow = m.receiveShadow = true; group.add(m); sizes.push(['Kasthamandap', b.tris]);
  { const g = new THREE.Mesh(lit.geometry(), glow); g.name = 'lit'; g.visible = false; group.add(g); }
  return { group, perch, sizes, update: (t: number) => move(t), night: (on: boolean) => group.traverse(o => { if (o.name === 'lit') o.visible = on; }) };
}
