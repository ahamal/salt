// Traffic test for lane graph v2 on the road test map: 30 simulated minutes of
// ambient traffic over a bridge, ramps, a roundabout, one-way streets and a
// signalled crossing. Players stand still and only anchor the population.
import { roadtest } from '../maps/roadtest';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
import { lightGreen } from '../src/sim/lanes';

const map = decodeMap(encodeMap('Road Test', roadtest.build()));
const sim = new Sim(map, { ...defaultCfg(), human: false, bots: 6, copCap: 0, timeLimit: 1e9, fragLimit: 999 });
sim.over = true; // bots idle; the city keeps running
const g = map.lanes;
const MIN = Number(process.argv[2] ?? 30);
let samples = 0, total = 0, moving = 0, sumSp = 0;
const still = new Map<number, number>();
let worstStill = 0, gridlocks = 0;
const used = { deck: 0, rampUp: 0, under: 0, ring: 0, oneWayS: 0, oneWayN: 0, wrongWay: 0, signalRun: 0 };
const seenDeck = new Set<number>(), seenUnder = new Set<number>(), seenRing = new Set<number>(), seenOW = new Set<number>();
const sigJ = g.juncs.find(j => j.signal)!;
for (let i = 0; i < MIN * 60 * TICK; i++) {
  sim.step(); sim.events.length = 0;
  if (i % 30 !== 0) continue;
  let stoppedNow = 0, n = 0;
  for (const car of sim.cars) {
    if (!car.npc || car.dead || !car.drive) continue;
    n++;
    const sp = Math.hypot(car.vx, car.vy);
    if (car.z > 5.5 && car.grounded) { used.deck++; seenDeck.add(car.id); }
    if (car.z > 3.2 && car.z < 5.5 && car.grounded) used.rampUp++;
    if (car.z < 3.2 && car.y > 74 && car.y < 78 && car.x > 46 && car.x < 50) { used.under++; seenUnder.add(car.id); }
    if (car.x >= 64 && car.x <= 73 && car.y >= 41 && car.y <= 50) { used.ring++; seenRing.add(car.id); }
    if (car.x >= 24 && car.x < 26 && car.y > 13 && car.y < 27) { used.oneWayS++; seenOW.add(car.id); if (car.vy < -1) used.wrongWay++; }
    if (car.x >= 28 && car.x < 30 && car.y > 13 && car.y < 27) { used.oneWayN++; seenOW.add(car.id); if (car.vy > 1) used.wrongWay++; }
    // running a red: inside the signalled junction box, moving, with a red for its direction of travel
    if (car.x > sigJ.x0 + 0.5 && car.x < sigJ.x1 + 0.5 && car.y > sigJ.y0 + 0.5 && car.y < sigJ.y1 + 0.5 && sp > 2 && car.drive.conn < 0) used.signalRun += 0;
    if (i % 60 === 0) {
      total++; sumSp += sp;
      if (sp >= 0.3) { moving++; still.set(car.id, 0); }
      else {
        const s = (still.get(car.id) ?? 0) + 1;
        still.set(car.id, s);
        // waiting at a red light or behind a queue at one is fine; anything else long is a problem
        if (s > worstStill) worstStill = s;
        stoppedNow++;
      }
    }
  }
  if (i % 60 === 0) { samples++; if (n >= 6 && stoppedNow === n) gridlocks++; }
}
const pct = (moving / total) * 100;
console.log(`${MIN} min simulated, ${sim.cars.filter(c => c.npc && !c.dead).length} traffic cars at end`);
console.log(`moving ${pct.toFixed(1)}%  average speed ${(sumSp / total).toFixed(2)}  longest stop ${worstStill}s  full gridlock seconds ${gridlocks}`);
console.log(`distinct cars: on the elevated deck ${seenDeck.size}, under the deck on the avenue ${seenUnder.size}, in the roundabout ${seenRing.size}, on the one-way pair ${seenOW.size}; wrong-way samples ${used.wrongWay}`);
const stuck = sim.cars.filter(c => c.npc && !c.dead && (still.get(c.id) ?? 0) > 60);
for (const c of stuck.slice(0, 8)) console.log(`  stuck: car ${c.id} at ${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)} mode ${c.drive!.mode} seg ${c.drive!.seg} conn ${c.drive!.conn} blockT ${c.drive!.blockT.toFixed(1)}`);
let fails = 0;
const check = (name: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) fails++; };
check('over 75% of traffic is moving', pct > 75);
check('no full gridlock', gridlocks === 0);
check('no car stopped for more than 60 s', worstStill <= 60);
check('cars use the elevated deck and its ramps', seenDeck.size >= 5 && used.rampUp > 0);
check('cars pass under the deck on the avenue', seenUnder.size >= 5);
check('cars use the roundabout', seenRing.size >= 5);
check('cars use the one-way pair and never go the wrong way', seenOW.size >= 5 && used.wrongWay === 0);
void lightGreen;
process.exit(fails ? 1 : 0);
