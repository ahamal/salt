// Patan Durbar Square drawn in full, with what is round it, on its real outline (docs/PATAN.md). On a page of its own (patan.html) until it is liked; not in any map yet.
import * as THREE from 'three';
import { Build } from '../art/shapes';
import { mesh, type Ink, type Perch } from '../basantapur/kit';
import { drawPalace } from './palace';
import { drawGround, drawHiti, drawTemples, drawThings, drawTown } from './square';

export function drawPatan(town = true) {
  const group = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), perch: Perch[] = [], sizes: [string, number][] = [];
  const piece = (name: string, draw: (k: Ink) => void) => { const k = { b: new Build(), lit: new Build() }; draw(k); sizes.push([name, mesh(k, group, name, mat, glow)]); };
  drawGround(piece); drawPalace(piece, perch); drawTemples(piece, perch); drawThings(piece); if (town) drawTown(piece); const hiti = drawHiti(group, mat, glow); sizes.push(['Manga Hiti', hiti.tris]);
  return { group, perch, sizes, update: (t: number) => hiti.update(t), night: (on: boolean) => group.traverse(o => { if (o.name === 'lit') o.visible = on; }) };
}
