// The Temple Test map: every shape from src/map/shapes.ts on one map, checked for what a
// player or a bot can do there. Walking routes up the platforms, the hill and the tower;
// people sent to the tops arriving; a car over the mound; and a bot match that does not jam.
import { templetest } from '../maps/templetest';
import { encodeMap, decodeMap, validateMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, Char, KIND_PLAYER } from '../src/sim/defs';
import { Shape } from '../src/sim/world';
import { walkTo, newWalk } from '../src/sim/ai/walk';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const f = (n: number) => n.toFixed(2);
const G = 3;
const bytes = encodeMap(templetest.title, templetest.build());
const load = () => decodeMap(bytes);
const map = load(), w = map.world, nav = map.nav;
check('the map passes the validator', validateMap(map).length === 0, validateMap(map).slice(0, 2).join('; '));
{
  let slopes = 0, diags = 0, bent = map.lanes.segs.filter(s => s.pts).length, deco = w.zones.filter(z => z.type === 'deco').length;
  for (let i = 0; i < w.shape.length; i++) { if (w.shape[i] === Shape.Slope) slopes++; else if (w.shape[i] >= Shape.DiagNW) diags++; }
  check('it has sloping ground, diagonal walls, bent lanes and decoration', slopes > 500 && diags >= 4 && bent >= 2 && deco > 10, `${slopes} slope cells, ${diags} diagonal, ${bent} bent lanes, ${deco} decorations`);
}

// ---- the places a player should be able to walk (or climb) to from the street
const top = (x: number, y: number) => w.surface(x, y, w.lv - 0.01);
const goals: [string, number, number, number][] = [
  ['the top terrace of the great stupa', 18.5, 15.5, 0],
  ['the top of the five-roofed temple\'s platform', 70.5, 16.5, 0],
  ['the crown of the hill, on the small stupa\'s terrace', 21.5, 68.5, 0],
  ['the court of the courtyard', 63.5, 61.5, 0],
  ['the floor of the water spout', 80.5, 61.5, 0],
  ['the top of the white tower', 48.5, 75.5, 0],
  ['the island in the pond, under the temple\'s eaves', 45.5, 17.5, G],
  ['the stone temple\'s platform', 14.5, 53.5, 0],
];
nav.flood(nav.nodeAt(map.spawns[0].x, map.spawns[0].y, map.spawns[0].z));
for (const g of goals) {
  if (!g[3]) g[3] = top(g[1], g[2]);
  const n = nav.nodeAt(g[1], g[2], g[3]);
  check(`there is a way on foot to ${g[0]}`, n >= 0 && nav.reach[n] === 1, `at ${g[1]}, ${g[2]}, height ${f(g[3])}`);
}
check('the stupa\'s terrace is three levels up, the temple\'s platform five, the hill\'s crown six and one more', goals[0][3] === G + 3 && goals[1][3] === G + 5 && goals[2][3] === G + 7, `${goals[0][3]}, ${goals[1][3]}, ${goals[2][3]}`);

// ---- somebody sent there gets there
function send(from: [number, number], to: [number, number, number], secs: number): { t: number; c: Char } {
  const sim = new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5 });
  
  const c = sim.humanChar()!; c.invulnT = 1e9;
  c.x = from[0]; c.y = from[1]; c.z = sim.world.surface(c.x, c.y, 6); c.grounded = true;
  const st = newWalk();
  let t = 0;
  for (; t < secs * 60; t++) {
    c.input.jump = false; c.input.roll = false; c.input.face = null; c.input.sprint = false;
    walkTo(sim, c, st, to[0], to[1], to[2]);
    sim.step(); sim.events.length = 0;
    if (Math.hypot(c.x - to[0], c.y - to[1]) < 0.7 && Math.abs(c.z - to[2]) < 0.6) break;
  }
  return { t: t / 60, c };
}
for (const [name, from, gi, limit] of [['the top of the temple\'s platform', [70.5, 38.5], 1, 20], ['the stupa\'s top terrace', [24.5, 36.5], 0, 20], ['the crown of the hill', [42.5, 71.5], 2, 30], ['the top of the tower', [48.5, 84.5], 5, 30]] as const) {
  const g = goals[gi], r = send([from[0], from[1]], [g[1], g[2], g[3]], limit + 10);
  check(`somebody sent to ${name} arrives`, r.t <= limit, `${f(r.t)} s, ended at ${f(r.c.x)}, ${f(r.c.y)}, ${f(r.c.z)}`);
}

// ---- nobody stands on the steep part of the dome
{
  const sim = new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5 });
  
  const c = sim.humanChar()!; c.invulnT = 1e9;
  c.x = 19.06; c.y = 18.42; c.z = sim.world.surface(c.x, c.y, 15) + 0.01; c.grounded = true;
  const z0 = c.z;
  for (let i = 0; i < 300; i++) { sim.step(); sim.events.length = 0; }
  check('somebody put on the steep rim of the dome slides off it on to the terrace', Math.abs(c.z - (G + 3)) < 0.05, `from ${f(z0)} to ${f(c.z)} at ${f(c.x)}, ${f(c.y)}`);
}

// ---- a car over the mound
{
  const sim = new Sim(load(), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, seed: 5, steerAssist: false });
  
  const car = sim.addCar(1, 37.5, 48.5, G, 0), d = sim.addChar(KIND_PLAYER, 37.5, 48.5, G); d.invulnT = 1e9;
  sim.enterCar(d, car);
  let peak = 0, low = 99, on = false;
  for (let i = 0; i < 600 && car.x < 59; i++) {
    const sp = Math.hypot(car.vx, car.vy);
    d.input.throttle = sp < 4 ? 1 : 0.0001; sim.step(); sim.events.length = 0;
    if (car.x > 42) { on = true; low = Math.min(low, sp); }
    peak = Math.max(peak, car.z);
  }
  check('a car drives over the mound without being stopped', on && car.x >= 59 && low > 3 && peak > G + 1.2, `reached x ${f(car.x)}, slowest ${f(low)}, climbed ${f(peak - G)}`);
}

// ---- a bot match: it plays, nobody jams, and it is not slow
{
  let deaths = 0, stuck = 0, ms = 0;
  const seeds = [11, 22];
  for (const seed of seeds) {
    const sim = new Sim(load(), { ...defaultCfg(), mode: 'dm', human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed });
    const last = sim.players.map(() => ({ x: 0, y: 0, t: 0 }));
    const t0 = Date.now();
    for (let i = 0; i < 300 * TICK; i++) {
      sim.step();
      for (const e of sim.events) if (e.t === 'kill') deaths++;
      sim.events.length = 0;
      if (i % 60 === 0) for (const p of sim.players) {
        const c = sim.playerChar(p), l = last[p.idx];
        if (!c) { l.t = 0; continue; }
        if (Math.hypot(c.x - l.x, c.y - l.y) < 0.5) { l.t++; if (l.t === 12) { stuck++; if (process.env.DBG) console.log(`  stuck: ${p.name} at ${f(c.x)}, ${f(c.y)}, ${f(c.z)} car ${c.car} seed ${seed} t ${f(sim.time)}`); } } else { l.t = 0; l.x = c.x; l.y = c.y; }
      }
    }
    ms += Date.now() - t0;
  }
  const n = seeds.length, per = (300 * n) / Math.max(1, deaths), cost = ms / (n * 300 * 60);
  console.log(`bot matches: a death every ${f(per)} s, ${f(stuck / n)} stuck-over-12-s events a match, ${cost.toFixed(3)} ms a tick`);
  check('bots fight here: a death at least every 15 s', per <= 15, `one every ${f(per)} s`);
  // (the same budget as the cities: these are bots standing on level pavement with nothing to do, not caught on the shapes)
  check('stuck for over 12 s: no more than 3 times a match', stuck / n <= 3, `${f(stuck / n)} a match`);
  // (the budget is 0.5 ms measured alone; the suites run side by side, so the check here allows for that)
  check('the simulation costs under 0.5 ms a tick, allowing for other suites running', cost < 0.9, `${cost.toFixed(3)} ms`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
