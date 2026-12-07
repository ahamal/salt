// Which pedestrians and police are pushing against something and getting nowhere, and against what?
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, PROPS, KIND_PED, KIND_COP, KIND_PLAYER } from '../src/sim/defs';
import { Edge } from '../src/sim/world';
const id = process.argv[2] ?? 'saltmarsh';
const r = RECIPES.find(x => x.id === id)!;
const sim = new Sim(decodeMap(encodeMap(r.title, r.build())), { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 5 });
const last = new Map<number, { x: number; y: number; n: number }>();
const why: Record<string, number> = {}; const ex: Record<string, string> = {};
let samples = 0, stuckSamples = 0;
const secs = Number(process.argv[3] ?? 240);
for (let i = 0; i < secs * TICK; i++) {
  sim.step(); sim.events.length = 0;
  if (i % 120 !== 0) continue;
  for (const c of sim.chars) {
    if (c.dead || c.car >= 0 || c.kind === KIND_PLAYER && false) continue;
    const want = Math.hypot(c.input.mx, c.input.my) > 0.1;
    const l = last.get(c.id);
    if (l && want) {
      samples++;
      if (Math.hypot(c.x - l.x, c.y - l.y) < 0.2) {
        l.n++;
        if (l.n >= 2) {
          stuckSamples++;
          // what is in the way, one stride ahead?
          const w = sim.world, ax = c.input.mx, ay = c.input.my, n = Math.hypot(ax, ay);
          const fx = c.x + (ax / n) * 0.35, fy = c.y + (ay / n) * 0.35;
          let cause = 'unknown';
          const rise = w.surface(fx, fy, c.z + 0.55) - c.z;
          let prop = '';
          for (const p of sim.props) if (p.st === 0 && Math.hypot(p.x - c.x, p.y - c.y) < 0.9 && Math.abs(p.z - c.z) < 0.6) prop = PROPS[p.type].name;
          const l3 = Math.floor(c.z + 0.05);
          let edge = 0;
          for (let d = 0; d < 4; d++) { const t = w.edgeAt(Math.floor(c.x), Math.floor(c.y), l3, d); if (t && t !== Edge.Ladder && t !== Edge.Door) edge = t; }
          let car = false;
          for (const k of sim.cars) if (!k.dead && Math.hypot(k.x - c.x, k.y - c.y) < 1.6) car = true;
          let other = false;
          for (const o of sim.chars) if (o !== c && !o.dead && o.car < 0 && Math.hypot(o.x - c.x, o.y - c.y) < 0.45) other = true;
          if (prop) cause = 'prop:' + prop; else if (rise > 0.36) cause = `rise ${rise.toFixed(2)}`; else if (edge) cause = 'edge:' + Edge[edge]; else if (car) cause = 'car'; else if (other) cause = 'person'; else if (rise < -0.6) cause = 'drop';
          const key = `${['player', 'ped', 'cop'][c.kind]} ${cause}`;
          why[key] = (why[key] ?? 0) + 1;
          if (!ex[key]) ex[key] = `at ${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)} heading ${(ax / n).toFixed(2)},${(ay / n).toFixed(2)} mode ${c.ai?.mode ?? '-'}`;
        }
      } else l.n = 0;
    }
    last.set(c.id, { x: c.x, y: c.y, n: l && want && Math.hypot(c.x - l.x, c.y - l.y) < 0.2 ? l.n : 0 });
  }
}
console.log(`${id}: ${samples} samples of someone trying to move, ${stuckSamples} of them stuck for 4 s or more (${((stuckSamples / samples) * 100).toFixed(1)}%)`);
for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}   e.g. ${ex[k]}`);
