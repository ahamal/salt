// Kathmandu: the map as a place to play. Its landmarks are there and can be reached on foot,
// traffic runs on its curving roads, and bot matches on it move along without jamming.
import { kathmandu } from '../maps/kathmandu';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
import { Shape } from '../src/sim/world';
import { DISTRICT_CLASS } from '../src/sim/data/districts';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const f = (n: number) => n.toFixed(2);
const bytes = encodeMap(kathmandu.title, kathmandu.build());
const load = () => decodeMap(bytes);
const map = load(), w = map.world, nav = map.nav, G = w.ground;
check('the map passes the validator', validateMap(map).length === 0, validateMap(map).slice(0, 2).join('; '));

// ---- what is on it
const places = (kind: string) => w.zones.filter(z => z.type === 'place' && z.params && z.params.kind === kind);
const named = (n: string) => w.zones.find(z => z.name === n);
for (const n of ['Boudhanath', 'Swayambhunath', 'Nyatapola', 'Taleju Temple', 'Maju Dega', 'Kasthamandap', 'Krishna Mandir', 'Rani Pokhari', 'Dharahara', 'Hanuman Dhoka', 'Kathesimbhu']) check(`${n} is on the map`, !!named(n));
check('there are stupas, temples, shrines, hospitals and police stations', places('stupa').length >= 3 && places('temple').length >= 8 && places('shrine').length >= 2 && places('hospital').length === 2 && places('police').length === 3,
  `${places('stupa').length} stupas, ${places('temple').length} temples, ${places('shrine').length} shrines, ${places('hospital').length} hospitals, ${places('police').length} police`);
{
  let slopes = 0;
  for (let i = 0; i < w.shape.length; i++) if (w.shape[i] === Shape.Slope) slopes++;
  const bent = map.lanes.segs.filter(s => s.pts);
  let bentLen = 0; for (const s of bent) bentLen += s.len;
  check('the ground slopes and every road bends', slopes > 1500 && bent.length >= 60 && bentLen > map.lanes.totalLen * 0.95, `${slopes} slope cells, ${bent.length} bent lanes ${Math.round(bentLen)} blocks long of ${Math.round(map.lanes.totalLen)}`);
  // the fabric: houses on their own odd plots, not rows on a grid
  const houses = w.solids.filter(o => o.group && o.top !== 1);
  let total = 0, onAxis = 0;
  for (const o of houses) for (let i = 0, j = o.px.length - 1; i < o.px.length; j = i++) { const ex = o.px[i] - o.px[j], ey = o.py[i] - o.py[j], L = Math.hypot(ex, ey), a = Math.abs(Math.atan2(ey, ex)) % (Math.PI / 2); total += L; if (Math.min(a, Math.PI / 2 - a) < (3 * Math.PI) / 180) onAxis += L; }
  check('the city is some hundreds of houses, each on its own plot at its own angles', houses.length > 500 && onAxis / total < 0.15, `${houses.length} houses; ${f((onAxis / total) * 100)}% of their wall length within 3 degrees of the grid`);
  const unnamed = w.zones.filter(z => z.type === 'district' && !DISTRICT_CLASS[z.name]).map(z => z.name);
  check('every district has a kind, for its people and traffic', unnamed.length === 0, unnamed.join(', '));
}

// ---- its high places can be walked to
nav.flood(nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z));
// (a turned temple says where it stands and how it is turned: the spot tried is a corner of its top platform, under the eaves)
const corner = (n: string): [number, number, number] => { const P = named(n)!.params as Record<string, number>, d = P.topHalf - 0.45, c = Math.cos(P.ang), sn = Math.sin(P.ang); return [P.cx + d * c - d * sn, P.cy + d * sn + d * c, P.zTop]; };
const nya = corner('Nyatapola'), maju = corner('Maju Dega');
for (const [name, x, y, want] of [['the top terrace of Boudhanath', 162 + 4.95, 58 + 4.95, G + 3], ['the terrace of Swayambhunath, on the hill', 20.5 + 2.3, 68.5 + 2.3, G + 9], ['the top of Nyatapola\'s platform', nya[0], nya[1], G + 5], ['the top of Maju Dega\'s platform', maju[0], maju[1], G + 4], ['the top of Dharahara', 94.5, 136.5, G + 12]] as [string, number, number, number][]) {
  // (some of these are under an eave: the ground is looked for from just above where it should be)
  const z = w.surface(x, y, want + 0.4), n = nav.nodeAt(x, y, z);
  check(`there is a way on foot to ${name}`, n >= 0 && nav.reach[n] === 1 && z === want, `height ${f(z)}, ${z - G} above the street`);
}
{
  const turned = w.zones.filter(z => z.type === 'place' && z.params && z.params.kind === 'temple' && typeof z.params.ang === 'number');
  check('the temples stand at their own angles, not square to the map', turned.length >= 8 && turned.every(z => Math.abs(z.params!.ang as number) > 0.1), turned.map(z => `${z.name} ${Math.round(((z.params!.ang as number) * 180) / Math.PI)}`).join(', '));
}

// ---- traffic on the curving roads
{
  const sim = new Sim(load(), { ...defaultCfg(), human: false, bots: 8, copCap: 0, timeLimit: 1e9, fragLimit: 999, seed: 3 });
  sim.over = true; // the bots stand still and only anchor the traffic
  const g = sim.map.lanes;
  let total = 0, moving = 0, onBent = 0, worst = 0;
  const still = new Map<number, number>(), offs: number[] = [];
  for (let i = 0; i < 180 * TICK; i++) {
    sim.step(); sim.events.length = 0;
    if (i % 60 !== 0) continue;
    for (const car of sim.cars) {
      if (!car.npc || car.dead || !car.drive) continue;
      total++;
      const sp = Math.hypot(car.vx, car.vy);
      if (sp >= 0.3) { moving++; still.set(car.id, 0); } else { const s = (still.get(car.id) ?? 0) + 1; still.set(car.id, s); worst = Math.max(worst, s); }
      const d = car.drive;
      if (d.mode === 'lane' && d.seg >= 0 && d.conn < 0 && g.segs[d.seg].pts) { onBent++; const s = g.segs[d.seg], a = g.along(s, car.x, car.y); if (a > 1.5 && a < s.len - 1.5) offs.push(Math.abs(g.lateral(s, car.x, car.y))); }
    }
  }
  offs.sort((p, q) => p - q);
  const p95 = offs[Math.floor(offs.length * 0.95)] ?? 9;
  // (stopped includes waiting at a red light or to turn on to an avenue; this is a check against gridlock, not a target)
  check('traffic is not jammed: most of it is moving, and nothing stands for a minute', moving / total > 0.6 && worst < 60, `${f((moving / total) * 100)}% of ${total} samples; longest stop ${worst} s`);
  check('cars on the Ring Road and the bazaar road keep to their lanes', onBent > 150 && p95 < 0.5, `${onBent} samples on bent lanes, 95 in 100 within ${f(p95)} of the line`);
}

// ---- the walk round the stupas
for (const [name, px, py, cx, cy] of [['Boudhanath', 162, 73, 162, 58], ['Swayambhunath', 36.5, 68.5, 20.5, 68.5]] as const) {
  const sim = new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5 });
  const c = sim.humanChar()!; c.invulnT = 1e9; c.x = px; c.y = py; c.z = sim.world.surface(px, py, 8);
  const turn = new Map<number, number>(), last = new Map<number, number>();
  for (let i = 0; i < 60 * TICK; i++) {
    sim.step(); sim.events.length = 0;
    if (i % 30 === 0) for (const o of sim.chars) if (o.ai && o.ai.kora && !o.dead && Math.hypot(o.x - cx, o.y - cy) < 30) {
      const a = Math.atan2(o.y - cy, o.x - cx), p = last.get(o.id);
      if (p !== undefined) { const d = a - p; turn.set(o.id, (turn.get(o.id) ?? 0) + Math.atan2(Math.sin(d), Math.cos(d))); }
      last.set(o.id, a);
    }
  }
  const turns = [...turn.values()].map(v => v / (Math.PI * 2));
  // (the angle grows clockwise seen from above, since y runs south)
  check(`people walk round ${name} clockwise`, turns.length >= 6 && turns.every(t => t > 0.15), `${turns.length} walkers, ${turns.map(f).join(' ')} times round in a minute`);
}

// ---- bot matches
{
  let deaths = 0, stuck = 0, ms = 0;
  const seeds = [11, 22, 33, 44];
  for (const seed of seeds) {
    const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 8, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed });
    const last = sim.players.map(() => ({ x: 0, y: 0, t: 0 }));
    const t0 = Date.now();
    for (let i = 0; i < 300 * TICK; i++) {
      sim.step();
      for (const e of sim.events) if (e.t === 'kill') deaths++;
      sim.events.length = 0;
      if (i % 60 === 0) for (const p of sim.players) {
        const c = sim.playerChar(p), l = last[p.idx];
        if (!c) { l.t = 0; continue; }
        if (Math.hypot(c.x - l.x, c.y - l.y) < 0.5) { l.t++; if (l.t === 12) stuck++; } else { l.t = 0; l.x = c.x; l.y = c.y; }
      }
    }
    ms += Date.now() - t0;
  }
  const n = seeds.length, per = (300 * n) / Math.max(1, deaths), cost = ms / (n * 300 * 60);
  console.log(`bot matches, 8 bots, ${n} seeds of 5 min: a death every ${f(per)} s, ${f(stuck / n)} stuck-over-12-s events a match, ${cost.toFixed(3)} ms a tick`);
  check('bots fight here: a death at least every 10 s', per <= 10, `one every ${f(per)} s`);
  check('stuck for over 12 s: no more than 3 times a match', stuck / n <= 3, `${f(stuck / n)} a match`);
  // (the budget is 0.5 ms measured alone; the suites run side by side, so the check here allows for that)
  check('the simulation costs under 0.5 ms a tick, allowing for other suites running', cost < 0.9, `${cost.toFixed(3)} ms`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
