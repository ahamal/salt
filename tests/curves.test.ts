// Bent and curved lanes: a round loop, an S-bend and a signalled crossing with a straight
// avenue, driven by ambient traffic for five simulated minutes.
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
import { lightGreen, sigDir, LanePt } from '../src/sim/lanes';
import { roadtest } from '../maps/roadtest';
import { bendtest } from '../maps/bendtest';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const f = (n: number) => n.toFixed(2);

const build = () => bendtest.build();
const built = build();
const bytes = encodeMap('Curve Test', built), bytes2 = encodeMap('Curve Test', build());
check('two builds give identical bytes', bytes.length === bytes2.length && bytes.every((b, i) => b === bytes2[i]), `${bytes.length} bytes`);
const map = decodeMap(bytes);
const g = map.lanes;
const bent = g.segs.filter(s => s.pts);
check('the file carries the bent lanes', bent.length > 8 && bent.length === built.lanes.segs.filter(s => s.pts).length, `${bent.length} of ${g.segs.length} segments`);
// (the small loop has no junction on it by design, which the validator rightly reports for a real map)
const loopSeg = (e: string) => { const m = /segment (\d+)/.exec(e); return !!m && !!g.segs[Number(m[1])].pts && g.segs[Number(m[1])].from < 0 && g.segs[Number(m[1])].to < 0; };
const errs = validateMap(map).filter(e => !loopSeg(e));
check('every lane leads on, and every junction reaches every other', errs.length === 0, errs.slice(0, 3).join('; '));
const sig = g.juncs.filter(j => j.signal && j.ins.some(i => g.segs[i].pts));
check('where the round loop crosses the avenue there are signals', sig.length >= 2, `${sig.length} signalled junctions with a bent approach`);
{
  // the lane lookups agree with each other all along a bent lane
  let worst = 0;
  const o: LanePt = { x: 0, y: 0, z: 0, hx: 0, hy: 0 };
  for (const s of bent) for (let a = 0.3; a < s.len; a += 0.9) { g.pointAt(s, a, o); worst = Math.max(worst, Math.abs(g.along(s, o.x, o.y) - a), Math.abs(g.lateral(s, o.x, o.y))); const t = g.segAt(o.x, o.y, o.z); if (t !== s) worst = Math.max(worst, 9); }
  check('a point on a bent lane is found on that lane, at that distance along', worst < 0.01, `worst ${worst.toExponential(1)}`);
}

if (process.env.DBG) { const j = g.juncs[5]; for (const i of j.ins) { const a = g.segs[i]; console.log(`  in ${i}${a.pts ? 'b' : ''} dir ${a.dir} grp ${a.grp} end ${f(a.bx)},${f(a.by)} -> ` + a.out.map(c => { const k = g.conns[c], t = g.segs[k.to]; return `${k.to}@${f(t.ax)},${f(t.ay)} turn ${k.turn}${k.yields ? ' y' : ''}`; }).join(' | ')); } }
const sim = new Sim(map, { ...defaultCfg(), human: false, bots: 8, copCap: 0, timeLimit: 1e9, fragLimit: 999 });
sim.over = true; // the bots stand still and only anchor the traffic
const MIN = Number(process.argv[2] ?? 5);
const still = new Map<number, number>();
let carSecs = 0;
let total = 0, moving = 0, worstStill = 0, worstOff = 0, offCar = '', onBent = 0, reds = 0, entries = 0, crashes = 0;
const wasConn = new Map<number, number>();
const offs: number[] = [];
const seenSmall = new Set<number>(), seenS = new Set<number>(), seenRing = new Set<number>();
for (let i = 0; i < MIN * 60 * TICK; i++) {
  sim.step();
  for (const e of sim.events) if (e.t === 'crash') { crashes++; if (process.env.DBG) console.log(`  crash at ${f(e.x)},${f(e.y)} t ${f(sim.time)} v ${f(e.v)}`); }
  sim.events.length = 0;
  for (const car of sim.cars) {
    if (!car.npc || car.dead || !car.drive) continue;
    const d = car.drive;
    // going through a signalled junction: was the light green when it set off across?
    const was = wasConn.get(car.id) ?? -1;
    if (d.conn >= 0 && was < 0) {
      const c = g.conns[d.conn], j = c.junc >= 0 ? g.juncs[c.junc] : null;
      if (j && j.signal) { entries++; if (!lightGreen(sim.time, j.phase, sigDir(g.segs[c.from]))) reds++; }
    }
    wasConn.set(car.id, d.conn);
    if (i % 6 !== 0) continue;
    if (d.mode === 'lane' && d.seg >= 0 && d.conn < 0 && g.segs[d.seg].pts) {
      const s = g.segs[d.seg], a = g.along(s, car.x, car.y);
      onBent++;
      if (a > 1.5 && a < s.len - 1.5) { const off = Math.abs(g.lateral(s, car.x, car.y)); offs.push(off); if (off > worstOff) { worstOff = off; offCar = `car ${car.id} at ${f(car.x)}, ${f(car.y)} on segment ${s.id}`; } }
      const r = Math.hypot(car.x - 76, car.y - 56), R = Math.hypot(car.x - 56, car.y - 56);
      if (Math.abs(r - 12) < 1) seenSmall.add(car.id);
      if (Math.abs(R - 40) < 2.5) seenRing.add(car.id);
      if (car.x > 20 && car.x < 50 && R < 36) seenS.add(car.id);
    }
    if (i % 60 === 0) {
      total++; carSecs++;
      const sp = Math.hypot(car.vx, car.vy);
      if (sp >= 0.3) { moving++; still.set(car.id, 0); }
      else { const s = (still.get(car.id) ?? 0) + 1; still.set(car.id, s); if (s > worstStill) worstStill = s; }
    }
  }
}
if (process.env.DBG) for (const c of sim.cars) if (c.npc && !c.dead && (still.get(c.id) ?? 0) > 20) console.log(`  stuck: car ${c.id} type ${c.type} at ${f(c.x)},${f(c.y)} h ${f(c.h)} mode ${c.drive!.mode} seg ${c.drive!.seg} conn ${c.drive!.conn} next ${c.drive!.next} blockT ${f(c.drive!.blockT)} fails ${c.drive!.fails}`);
if (process.env.DBG) for (const j of g.juncs) console.log(`  junction ${j.id} ${j.x0},${j.y0}-${j.x1},${j.y1} signal ${j.signal} ins ${j.ins.map(i => i + (g.segs[i].pts ? 'b' : '')).join(',')} outs ${j.outs.join(',')}`);
console.log(`${MIN} min simulated, ${sim.cars.filter(c => c.npc && !c.dead).length} traffic cars at end, ${onBent} samples on bent lanes`);
check('over 75% of traffic is moving', moving / total > 0.75, `${f((moving / total) * 100)}%`);
check('nobody stands still for more than 30 s (a red light is 10)', worstStill <= 30, `longest stop ${worstStill} s`);
// (a car held up behind another pulls out to creep round it, as on any road, so the odd sample is well off the line)
offs.sort((p, q) => p - q);
const p99 = offs[Math.floor(offs.length * 0.99)] ?? 9;
check('cars keep to their bent lanes: 99 samples in 100 within half a block, none more than two blocks off', p99 < 0.5 && worstOff < 2 && onBent > 2000, `99th percentile ${f(p99)}, worst ${f(worstOff)}${offCar ? ', ' + offCar : ''}`);
check('traffic uses the round loop, the S-bend and the small loop', seenRing.size > 5 && seenS.size > 2 && seenSmall.size > 0, `${seenRing.size}, ${seenS.size} and ${seenSmall.size} different cars`);
check('cars set off across the signalled crossings on green', entries > 20 && reds <= entries * 0.05, `${reds} of ${entries} on red`);
// Traffic bumps now and then at any junction. The yardstick is the straight-road test map: bent roads must be no worse.
const yard = (() => {
  const m = decodeMap(encodeMap('Road Test', roadtest.build()));
  const s2 = new Sim(m, { ...defaultCfg(), human: false, bots: 8, copCap: 0, timeLimit: 1e9, fragLimit: 999 });
  s2.over = true;
  let c = 0, secs = 0;
  for (let i = 0; i < MIN * 60 * TICK; i++) { s2.step(); for (const e of s2.events) if (e.t === 'crash') c++; s2.events.length = 0; if (i % 60 === 0) secs += s2.cars.filter(k => k.npc && !k.dead).length; }
  return (c / secs) * 600;
})();
const rate = (crashes / carSecs) * 600;
check('and bump into things no more often than traffic on straight roads does', rate <= yard, `${f(rate)} bumps per 10 car-minutes, against ${f(yard)} on the straight-road map`);
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
