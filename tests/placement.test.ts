// Placement: nothing the map puts down may sit on, in or across something else.
// Checks every parking spot (with the largest vehicle it can hold), spawn point, pickup and prop.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Shape, isRamp } from '../src/sim/world';
import { CARS } from '../src/sim/data/vehicles';
import { PROPS, PropT } from '../src/sim/data/props';
const only = process.argv[2];
let fails = 0;
const f = (n: number) => n.toFixed(1);
for (const r of RECIPES) {
  if (only ? r.id !== only : r.id === 'roadtest') continue;
  const map = decodeMap(encodeMap(r.title, r.build()));
  const w = map.world;
  const bad: Record<string, string[]> = {};
  const add = (k: string, s: string) => (bad[k] ??= []).push(s);
  // what stands at a point for something whose base is at z: '' if it is plain level ground
  const ground = (x: number, y: number, z: number): string => {
    // (on a free-form roof: level if the roof is flat and at this height)
    if (w.sN !== null) { const gs = w.surface(x, y, z + 0.6), o = w.hitSolid; if (o) return o.top !== 0 ? 'a sloping roof' : Math.abs(gs - z) > 0.05 ? `a roof ${f(Math.abs(gs - z))} ${gs > z ? 'higher' : 'lower'}` : ''; }
    const g = w.stackTop(x, y, z + 0.6);
    if (w.hitL < 0) return 'nothing under it';
    const sh = w.hitShape;
    if (isRamp(sh)) return sh >= Shape.StairN ? 'stairs' : 'a ramp';
    if (Math.abs(g - z) > 0.05) return g > z ? (sh === Shape.Slab ? 'a raised slab' : `a block ${f(g - z)} higher`) : `a drop of ${f(z - g)}`;
    return '';
  };
  const edgeNear = (x: number, y: number, z: number, r: number): boolean => {
    const l = Math.floor(z + 0.05);
    for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++)
      for (let d = 0; d < 4; d++) { const t = w.edgeAt(cx, cy, l, d); if (!t || t === 5) continue; const lx = d === 1 ? cx + 1 : d === 3 ? cx : Math.max(cx, Math.min(cx + 1, x)), ly = d === 2 ? cy + 1 : d === 0 ? cy : Math.max(cy, Math.min(cy + 1, y)); if (Math.hypot(lx - x, ly - y) < r) return true; }
    return false;
  };
  // the footprint of the largest vehicle a spot can hold (its own type, or the widest and longest of the random ones)
  const size = (type: number | undefined) => type !== undefined && type >= 0 ? [CARS[type].len, CARS[type].wid, CARS[type].name] as const : [1.95, 0.9, 'a van'] as const;
  const foot = (s: { x: number; y: number; h: number }, len: number, wid: number): [number, number][] => {
    const c = Math.cos(s.h), sn = Math.sin(s.h), pts: [number, number][] = [];
    for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const lx = (i / 4) * (len / 2), ly = (j / 2) * (wid / 2); pts.push([s.x + c * lx - sn * ly, s.y + sn * lx + c * ly]); }
    return pts;
  };
  map.parking.forEach((s, i) => {
    const [len, wid, name] = size(s.type);
    const what = new Set<string>();
    for (const [x, y] of foot(s, len, wid)) { const g = ground(x, y, s.z); if (g) what.add(g); }
    if (what.size) add('a parked vehicle is on something that is not level ground', `${name} at ${f(s.x)},${f(s.y)}: ${[...what].join(', ')}`);
    for (const p of map.props) if (Math.abs(p.z - s.z) < 0.8) { const c = Math.cos(s.h), sn = Math.sin(s.h), dx = p.x - s.x, dy = p.y - s.y; const lx = dx * c + dy * sn, ly = -dx * sn + dy * c, pr = Math.min(PROPS[p.type].box[0], PROPS[p.type].box[2]) / 2; if (Math.abs(lx) < len / 2 + pr && Math.abs(ly) < wid / 2 + pr) add('a parked vehicle is on a prop', `${name} at ${f(s.x)},${f(s.y)} on ${PROPS[p.type].name} at ${f(p.x)},${f(p.y)}`); }
    for (let j = i + 1; j < map.parking.length; j++) { const o = map.parking[j]; const [ol, ow] = size(o.type); if (Math.abs(o.z - s.z) < 0.8 && Math.hypot(o.x - s.x, o.y - s.y) < Math.min((len + ol) / 2, Math.max((wid + ow) / 2, Math.min(len, ol) / 2 + Math.min(wid, ow) / 2)) - 0.05 && Math.hypot(o.x - s.x, o.y - s.y) < 1.2) add('two parking spots overlap', `at ${f(s.x)},${f(s.y)} and ${f(o.x)},${f(o.y)}`); }
    for (const sp of map.spawns) if (Math.abs(sp.z - s.z) < 0.8 && Math.hypot(sp.x - s.x, sp.y - s.y) < wid / 2 + 0.3) add('a spawn point is under a parked vehicle', `at ${f(sp.x)},${f(sp.y)}`);
    if (edgeNear(s.x, s.y, s.z, wid / 2 - 0.05)) add('a parked vehicle is across a rail, fence or wall', `${name} at ${f(s.x)},${f(s.y)}`);
  });
  for (const sp of map.spawns) {
    const g = ground(sp.x, sp.y, sp.z); if (g) add('a spawn point is not on level ground', `at ${f(sp.x)},${f(sp.y)},${f(sp.z)}: ${g}`);
    for (const p of map.props) if (Math.abs(p.z - sp.z) < 0.6 && Math.hypot(p.x - sp.x, p.y - sp.y) < PROPS[p.type].r + 0.2) add('a spawn point is in a prop', `at ${f(sp.x)},${f(sp.y)} in ${PROPS[p.type].name}`);
  }
  for (const k of map.spots) {
    const g = ground(k.x, k.y, k.z); if (g && g !== 'a raised slab') add('a pickup is not on level ground', `at ${f(k.x)},${f(k.y)},${f(k.z)}: ${g}`);
    for (const p of map.props) if (Math.abs(p.z - k.z) < 0.6 && Math.hypot(p.x - k.x, p.y - k.y) < PROPS[p.type].r + 0.15) add('a pickup is in a prop', `at ${f(k.x)},${f(k.y)} in ${PROPS[p.type].name}`);
    for (const o of map.spots) if (o !== k && Math.abs(o.z - k.z) < 0.6 && Math.hypot(o.x - k.x, o.y - k.y) < 0.6 && (o.x < k.x || (o.x === k.x && o.y < k.y))) add('two pickups share a spot', `at ${f(k.x)},${f(k.y)}`);
  }
  map.props.forEach((p, i) => {
    const pr = Math.min(PROPS[p.type].r, 0.4);
    const what = new Set<string>();
    for (const [dx, dy] of [[0, 0], [pr, 0], [-pr, 0], [0, pr], [0, -pr]]) { const g = ground(p.x + dx, p.y + dy, p.z); if (g) what.add(g); }
    if (what.size) add('a prop is not on level ground', `${PROPS[p.type].name} at ${f(p.x)},${f(p.y)},${f(p.z)}: ${[...what].join(', ')}`);
    for (let j = i + 1; j < map.props.length; j++) { const o = map.props[j]; if (Math.abs(o.z - p.z) < 0.6 && Math.hypot(o.x - p.x, o.y - p.y) < (PROPS[p.type].r + PROPS[o.type].r) * 0.8) add('two props overlap', `${PROPS[p.type].name} and ${PROPS[o.type].name} at ${f(p.x)},${f(p.y)}`); }
    if (w.laneDir[w.i2(Math.floor(p.x), Math.floor(p.y))] >= 0 && p.z === w.ground && p.type !== PropT.Cone) add('a prop stands in a traffic lane', `${PROPS[p.type].name} at ${f(p.x)},${f(p.y)}`);
  });
  const keys = Object.keys(bad);
  console.log(`\n${r.id}: ${map.parking.length} parking spots, ${map.spawns.length} spawns, ${map.spots.length} pickups, ${map.props.length} props`);
  if (!keys.length) console.log('PASS  nothing is placed on, in or across anything else');
  for (const k of keys) { fails++; console.log(`FAIL  ${k}: ${bad[k].length}`); for (const s of bad[k].slice(0, 6)) console.log(`        ${s}`); if (bad[k].length > 6) console.log(`        ... and ${bad[k].length - 6} more`); }
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
