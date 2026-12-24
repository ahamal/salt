// Kathmandu's part of the lab: a small map of its own with one of everything the city is built from, set out in rows. Nothing is
// drawn here: the pieces are put up by the same code a map uses (map/kathmandu.ts, map/houses.ts, map/shapes.ts) and drawn by the
// game's own drawing of a map (render/worldmesh.ts), so whatever is changed there is changed here.
import { City } from '../map/city';
import { Shapes } from '../map/shapes';
import { Houses } from '../map/houses';
import { Kathmandu } from '../map/kathmandu';
import { chowk } from '../map/chowk';
import { dhara } from '../map/dhara';
import { mandap } from '../map/mandap';
import { tidy } from '../map/tidy';
import { Mat } from '../sim/world';
import { buildWorld } from '../render/worldmesh';
import { settleAll } from '../render/art/settle';
import { Build } from '../render/art/shapes';
import { potted, windowBox, type Plant } from '../render/art/pots';
import { SAMPLES } from '../render/sample';
import { fake, type LabApi } from './extra';
import { KIND_PED } from '../sim/defs';

const W = 66, H = 126, G = 3;
/** Where the map's corner stands in the lab. */
const OX = -34 - W, OZ = -34;
/** The middle of the road the vehicles stand on, in the lab. */
export const KTM_ROAD = { x: OX + 33, z: OZ + 54 };

export function addKathmandu(L: LabApi): [string, number, number, ('drive' | 'foot')?][] {
  const c = new City(W, H, 16, 5, G), sh = new Shapes(c), k = new Kathmandu(c, sh), hs = new Houses(c);
  for (const f of ['roofRamps', 'planks', 'ladders']) (c as unknown as Record<string, () => void>)[f] = () => {};
  const R = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 }), label = (t: string, x: number, y: number, kind: '' | 'head' = '') => L.label(t, OX + x, OZ + y, kind);
  c.land(R(2, 2, 63, 123)); c.street('x', 52, 2, 63); c.afterRoads(); c.walk(R(3, 3, 62, 50), Mat.Cobble);
  label('KATHMANDU: every piece of the city, drawn by the game itself', 33, 58.6, 'head');

  // the back row: what stands alone
  const flags = k.stupa(30, 12, 'Stupa'); label('Stupa', 30, 20.2);
  // the straight houses, one of each kind the game draws
  let x = 41;
  for (const s of SAMPLES.filter(q => q.city === 'kathmandu' && q.art === 'concrete')) { k.building({ name: s.name, r: R(x, 18 - s.d, x + s.w - 1, 17), h: s.h, art: 'concrete', front: 2, tint: s.tint ?? 0, roof: 'flat', play: s.play, signs: s.signs }); label(s.name, x + s.w / 2, 18.8); x += s.w + 3; }
  x = 4;
  for (const s of SAMPLES.filter(q => q.city === 'kathmandu' && q.art === 'newari')) { k.building({ name: s.name, r: R(x, 32 - s.d, x + s.w - 1, 31), h: s.h, art: 'newari', front: 2, tint: s.tint ?? 0, roof: s.roof as 'x', play: s.play, signs: s.signs }); label(s.name, x + s.w / 2, 32.8); x += s.w + 2; }
  // the houses that stand at any angle: each kind of lot in one row, and three rows turned from one another to bend a lane
  const lots: [string, Parameters<Houses['row']>[0]['lots'][number]][] = [['Flat roof', ['flat', 3, 3.8, 4.4]], ['Tiled ridge', ['gable', 3, 3.6, 4.3, 0.15]], ['Tin, up a storey', ['up', 3, 3.2, 4.3]], ['Four storeys', ['flat', 4, 3.6, 4.4]], ['Tin, down', ['down', 4, 3.2, 4.3, 0.15]], ['Flat roof', ['flat', 3, 3.4, 4.4]], ['Stone stair', ['stair', 3, 1.9, 4.4]]];
  hs.row({ x: 61, y: 32, turn: 180, lots: lots.map(q => q[1]), signs: ['पसल'] });
  { let at = 61; for (const [name, lot] of lots) { label(name, at - lot[2] / 2, 32.8); at -= lot[2]; } }
  const bend = ['THANGKA', 'खाजा घर', 'KHUKURI'];
  {
    // (one row, bending a little this way and that, every house turned with it; the lane before it is paved the way it runs)
    const at = hs.row({ x: 31.6, y: 44.3, turn: 172, parts: [[8, 9], [6, -3], [9, 10], [5, -4]], sway: 1.5, signs: bend, lots: [['flat', 3, 4.2, 4.2], ['gable', 3, 3.4, 4.1], ['alley', 0, 1.4, 4], ['gable', 3, 4.0, 4.2], ['flat', 3, 3.6, 4.3], ['up', 3, 3.4, 4.2], ['alley', 0, 1.4, 4], ['flat', 3, 4.1, 4.2]] });
    hs.pave((s, right) => at(s, right - 1.3), 0, 25.4, 1.3, 'setts');
    const p = at(7.55, 1.2), q = at(9.05, 1.2); k.washing(p.x, p.y, q.x, q.y, 1); const r = at(14, 2.4); k.kite(r.x + 3, r.y - 2, 7, r.x, r.y, 0);
  }
  label('A bent lane: each house turned a little with it, setts laid along it; washing, a kite', 17.5, 47.6);
  // what stands in the streets
  k.pipal(38, 42); label('Pipal tree on its stone seat', 38, 44.2);
  k.hiti(42.6, 41.6, Math.PI / 2); label('Water spout', 42.6, 43.8);
  k.cow(46.4, 42.4, 0.5); label('Sleeping cow', 46.4, 43.4);
  k.stall(R(49, 42, 51, 42)); label('Market stall', 50.5, 43.8);
  sh.shrine(55, 42, 'Shrine'); label('Wayside shrine', 55.5, 43.8);
  k.post(58, 42.4, 0.06, 2.8, Mat.Timber); k.post(61.6, 42.4, 0.06, 2.8, Mat.Timber); sh.flags(58, 42.4, G + 2.8, 61.6, 42.4, G + 2.8, 7); label('Prayer flags', 59.8, 43.8);
  flags();
  { // every plant, in a pot three times the usual size, and a window box
    const b = new Build(); (['marigold', 'geranium', 'daisy', 'fern', 'shrub'] as Plant[]).forEach((p, i) => { potted(b, OX + 37 + i * 1.3, 0, OZ + 46.6, 0.55, p, i + 1); label(p[0].toUpperCase() + p.slice(1), 37 + i * 1.3, 47.4); });
    for (const [i, k] of [0, 1, 2].entries()) windowBox(b, OX + 44.2 + i * 1.1, 0.02, OZ + 46.6, 0.8, 0, k); label('Window boxes', 45.3, 47.4); L.scene.add(b.mesh());
  }
  k.poles([[4, 51.78], [15, 51.78], [26, 51.78], [37, 51.78], [48, 51.78], [61, 51.78]]); label('Poles and wires', 9.5, 50.6);
  for (const [i, lx] of [51.5, 54.5, 57.5].entries()) { k.post(lx, 51.2, 0.06, 3, Mat.Timber); k.lights(lx, 51.2, 56.3, i); } label('Strings of lights', 54.5, 50.6);

  // an old hill bazaar, after Bandipur: a street of flagstones, kept for people on foot, that winds; houses down both sides turned to follow it, and a straight alley through each side
  {
    c.walk(R(3, 60, 62, 87), Mat.Grass);   // (a grassy hillside: the only stone is the street and its alleys)
    const at = hs.street({ x: 11, y: 75.6, turn: -8, parts: [[5, 4], [7, 13], [6, 3], [5, -4], [8, -15], [5, -2], [6, 7]], half: 2.4, bazaar: true, signs: ['HILL TOP CAFE', 'चिया घर', 'OLD BAZAAR INN', 'गेस्ट हाउस', 'SUNRISE LODGE', 'पसल', 'TEA & MAPS', 'ढाका टोपी'],
      right: [['gable', 3, 3.6, 5], ['gable', 4, 4.2, 5], ['gable', 3, 3.4, 5], ['gable', 3, 4.0, 5], ['alley', 0, 1.6, 5], ['gable', 4, 3.5, 5], ['gable', 3, 4.1, 5], ['gable', 3, 3.3, 5], ['gable', 4, 4.0, 5], ['gable', 3, 3.6, 5]],
      left: [['gable', 3, 4.0, 5], ['gable', 3, 3.4, 5], ['gable', 4, 4.2, 5], ['gable', 3, 3.5, 5], ['gable', 3, 4.1, 5], ['alley', 0, 1.6, 5], ['gable', 4, 3.6, 5], ['gable', 3, 4.0, 5], ['gable', 3, 3.4, 5], ['gable', 4, 3.8, 5]] });
    for (const s of [6, 14, 24, 34]) { const p = at(s, s % 4 ? 0.7 : -0.7); k.lamp(p.x, p.y); }
    for (const [i, [s, o, h]] of [[9.5, -1.4, 0.2], [11.6, -1.5, -0.3], [19, 1.4, 0.5], [28, -1.4, 0.1], [30.2, -1.5, -0.4], [37, 1.4, 0.3]].entries()) { const p = at(s, o); k.cafe(p.x, p.y, p.h + h, i); }
    for (const [i, [s, o, h]] of [[7.4, 0.3, 2.8], [8, 0.9, 2.9], [16.4, -0.4, 0.3], [23, 1.3, 1.2], [26.6, 0.2, 3], [32, 0.6, 1.6], [35.6, -1.2, -0.6]].entries()) { const p = at(s, o); L.figure(fake(KIND_PED, i * 3, 0xe67e22, i + 40), OX + p.x, OZ + p.y, h); }
    label('A hill bazaar: a street that curves, each house turned to face it; straight alleys', 33, 86.6);
  }

  // a chowk (docs/NEW_CHOWK.md), after the palace courts of Patan: one building round a square court
  {
    c.walk(R(3, 90, 62, 122), Mat.Stone); c.walk(R(3, 90, 62, 92), Mat.Grass);
    chowk(c, { x0: 25, y0: 99, x1: 40, y1: 110 });
    k.stall(R(12, 117, 14, 117)); k.stall(R(46, 117, 48, 117)); dhara(c, 48, 95); mandap(c, 11.5, 103);
    for (const [i, [x, y, h]] of [[31, 104.4, 0.3], [35.2, 102, -2.2], [28, 108.6, 1.2], [32.4, 117, 1.5], [38, 116.8, 2.8], [25.6, 117.2, 0.2]].entries()) L.figure(fake(KIND_PED, i * 3 + 1, 0xe67e22, i + 60), OX + x, OZ + y, h);
    L.figure(fake(KIND_PED, 4, 0xe67e22, 77), OX + 53.8, OZ + 98.7, -1.2)?.root.position.setY(-1.65); L.figure(fake(KIND_PED, 8, 0xe67e22, 78), OX + 56.6, OZ + 102, 2.4)?.root.position.setY(-1.65);
    label('Kasthamandap, and its pigeons', 11.5, 113.4); label('Public dhunge dhara, after Manga Hiti', 54.5, 112.2); label('NEW CHOWK: one building round a court, after the palace courts of Patan', 33, 91.4, 'head');
  }

  const map = c.finish({ spawns: 0, street: 0, roof: 0, high: 0, car: 0 }); map.props = []; map.parking = []; tidy(map);
  const m = buildWorld(map); settleAll(m.group); m.water.visible = false;
  // (a map stands in the middle of its own sea and hills, which here would lie over the rest of the lab: they stood in the car park)
  m.group.getObjectByName('ground:horizon')!.removeFromParent();
  m.group.position.set(OX, -G, OZ); L.scene.add(m.group);
  m.group.traverse(o => { if (o.name === 'lit') L.nightOnly.push(o); });
  L.ticks.push((_, t) => m.update(t));
  return [['Street things', OX + 48, OZ + 43], ['A bent lane', OX + 18, OZ + 45], ['Hill bazaar', OX + 31, OZ + 75, 'drive'], ['New Chowk', OX + 33, OZ + 106, 'drive'], ['Kasthamandap', OX + 11.5, OZ + 103, 'drive'], ['Dhunge dhara', OX + 54.5, OZ + 101.5, 'drive'], ['Angled houses', OX + 50, OZ + 31, 'drive'], ['Straight houses', OX + 14, OZ + 31, 'drive'], ['Stupa', OX + 30, OZ + 14, 'drive'], ['Town houses', OX + 48, OZ + 18, 'drive']];
}
