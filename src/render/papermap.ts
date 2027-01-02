// The city from above as a map printed on paper, for Amaravati: streets dark, houses clay, water blue and greens pale. (Salt City's maps are in the city's own colours: minimapCanvas.)
import { Mat, World } from '../sim/world';

export const PAPER = '#f1dcae';
const INK = { street: [92, 66, 48], alley: [190, 152, 108], water: [47, 142, 156], green: [199, 209, 157], house: [214, 160, 106], ground: [241, 220, 174] } as const;
export function paperMap(w: World): HTMLCanvasElement {
  const c = document.createElement('canvas'), G = w.ground; c.width = w.w; c.height = w.h;
  const g = c.getContext('2d')!, img = g.createImageData(w.w, w.h);
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const l = w.topLevel(x, y), m = w.mat[w.idx(x, y, l)];
    // (a bank built out over the water, as at Pashupati, is ground: what one would stand on there is not the water)
    const wet = m === Mat.Water && w.surface(x + 0.5, y + 0.5, w.lv - 0.2) > l + 0.62 && w.hitMat !== Mat.Water;
    const ink = wet ? INK.ground : m === Mat.Water || m === Mat.Pool ? INK.water : m === Mat.Tree || m === Mat.Grass ? INK.green : l >= G ? INK.house : m === Mat.Road || m === Mat.Parking ? INK.street : m === Mat.Alley ? INK.alley : INK.ground;
    img.data.set([...ink, 255], (y * w.w + x) * 4);
  }
  g.putImageData(img, 0, 0);
  // the houses that are true shapes and not blocks: each in outline, the lowest first
  g.lineWidth = 0.5; g.strokeStyle = '#a86f43'; g.fillStyle = `rgb(${INK.house.join()})`;
  for (const t of w.solids.filter(t => t.mat === Mat.Plain && t.z1 > G + 1).sort((p, q) => p.z1 - q.z1)) { g.beginPath(); t.px.forEach((x, i) => (i ? g.lineTo(x, t.py[i]) : g.moveTo(x, t.py[i]))); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = `rgb(${INK.green.join()})`;
  for (const t of w.solids) if (t.mat === Mat.Tree) g.fillRect(Math.floor(t.px[0]), Math.floor(t.py[0]), 1, 1);
  return c;
}
