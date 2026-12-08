// Swimming: a player in the water swims, climbs out at a low bank, and drowns only when
// their breath runs out.   npx tsx tests/swim.test.ts
import { loadMap } from './nethelp';
import { Sim } from '../src/sim/sim';
import { defaultCfg, emptyInput, MOVE, KIND_PED } from '../src/sim/defs';
import { Mat } from '../src/sim/world';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const map = loadMap('saltmarsh');
const mk = (bots = 1, human = true) => new Sim(map, { ...defaultCfg(), human, bots, copCap: 0, seed: 6, timeLimit: 1e9, quiet: true });
const sim0 = mk();
const w = sim0.world;
const water = (x: number, y: number) => { w.surface(x, y, w.ground + 0.6); return w.hitMat === Mat.Water; };
const level = (x: number, y: number) => w.surface(x, y, w.ground + 0.6);

// a spot in the water one block from a street-level quay to the east, and a spot in open water with no land within 14 blocks
let quay: { x: number; y: number } | null = null, open: { x: number; y: number } | null = null;
for (let y = 8; y < w.h - 8 && (!quay || !open); y++) for (let x = 8; x < w.w - 8 && (!quay || !open); x++) {
  if (!water(x + 0.5, y + 0.5)) continue;
  if (!quay && water(x - 0.5, y + 0.5) && water(x - 1.5, y + 0.5) && !water(x + 1.5, y + 0.5) && Math.abs(level(x + 1.5, y + 0.5) - w.ground) < 0.01 && sim0.canStand(x + 1.5, y + 0.5, w.ground) && sim0.canStand(x + 2.5, y + 0.5, w.ground)) quay = { x: x + 0.5, y: y + 0.5 };
  if (!open) { let far = true; for (let r = 1; r <= 14 && far; r++) for (let k = 0; k < 16 && far; k++) { const a = k / 16 * Math.PI * 2; if (!water(x + 0.5 + Math.cos(a) * r, y + 0.5 + Math.sin(a) * r)) far = false; } if (far) open = { x: x + 0.5, y: y + 0.5 }; }
}
if (!quay || !open) { console.log('FAIL  the map has a quay and open water to test at'); process.exit(1); }
const WZ = level(quay.x, quay.y);

{
  // swim a straight line: how fast, and that they are alive after five seconds
  const sim = mk(0); const c = sim.humanChar()!;
  c.x = open.x; c.y = open.y; c.z = WZ; c.grounded = true; c.invulnT = 0; c.drownT = 0.01; // (already in the water)
  const i = emptyInput(); i.mx = 1; i.fire = true; i.jump = true; i.sprint = true;
  let shots = 0;
  for (let t = 0; t < 300; t++) { c.input = { ...i, jump: t % 20 < 10 }; sim.step(); for (const e of sim.events) if (e.t === 'shot') shots++; sim.events.length = 0; }
  const d = c.x - open.x;
  check('a player in the water swims, at swimming pace', !c.dead && Math.abs(d / 5 - MOVE.swim) < 0.15, `${(d / 5).toFixed(2)} blocks a second, alive after 5 s with ${(MOVE.swimSecs - c.drownT).toFixed(1)} s of breath left`);
  check('and cannot shoot, jump or sprint there', shots === 0 && c.z < WZ + 0.05 && !c.sprinting, `${shots} shots, height ${c.z.toFixed(2)}`);
  for (let t = 0; t < 240 && !c.dead; t++) { c.input = { ...i }; sim.step(); sim.events.length = 0; }
  check('with no bank in reach, their breath runs out', c.dead && sim.players[0].dcause === 'water', `dead after ${c.drownT.toFixed(1)} s`);
  sim.restoreWorld();
}
{
  // at the quay: push at it and climb out
  const sim = mk(0); const c = sim.humanChar()!;
  c.x = quay.x; c.y = quay.y; c.z = WZ; c.grounded = true;
  const i = emptyInput(); i.mx = 1;
  let outAt = -1, mantled = false;
  for (let t = 0; t < 300; t++) { c.input = { ...i }; sim.step(); sim.events.length = 0; if (c.mantleT > 0) mantled = true; if (outAt < 0 && c.drownT === 0 && Math.abs(c.z - w.ground) < 0.01 && c.grounded && c.mantleT === 0) { outAt = t; break; } }
  check('swimming into a quay, they haul themselves out on to it', outAt > 0 && outAt < 180 && mantled && !c.dead, `on dry land after ${(outAt / 60).toFixed(1)} s, at ${c.x.toFixed(1)},${c.y.toFixed(1)} height ${c.z.toFixed(2)}`);
  for (let t = 0; t < 60; t++) { c.input = { ...i }; sim.step(); }
  check('and walk on, breath back', !c.dead && c.x > quay.x + 2 && c.drownT === 0, `x ${c.x.toFixed(1)}`);
  sim.restoreWorld();
}
{
  // a bot dropped in the water gets itself out
  const sim = mk(1, false); const c = sim.playerChar(sim.players[0])!;
  c.x = quay.x - 3; c.y = quay.y; c.z = WZ; c.grounded = true;
  let out = -1;
  for (let t = 0; t < 600 && !c.dead; t++) { sim.step(); sim.events.length = 0; if (c.drownT === 0 && c.grounded && c.mantleT === 0 && !water(c.x, c.y)) { out = t; break; } }
  check('a bot in the water swims for the bank and climbs out', out > 0 && !c.dead, out > 0 ? `out after ${(out / 60).toFixed(1)} s` : `dead ${c.dead}, breath used ${c.drownT.toFixed(1)}`);
  sim.restoreWorld();
}
{
  // a car driven into the water sinks, and its driver comes up swimming
  const sim = mk(0); const c = sim.humanChar()!;
  const car = sim.addCar(1, quay.x - 2, quay.y, WZ, 0);
  sim.enterCar(c, car);
  let swam = false;
  for (let t = 0; t < 240; t++) { c.input = emptyInput(); sim.step(); sim.events.length = 0; if (c.car < 0 && c.drownT > 0 && !c.dead) { swam = true; break; } }
  check('a car in the water sinks and its driver comes up swimming', swam && car.dead, `driver ${c.dead ? 'dead' : 'alive'}, car ${car.dead ? 'gone' : 'afloat'}`);
  sim.restoreWorld();
}
{
  // somebody from the city still goes under at once
  const sim = mk(0);
  const p = sim.addChar(KIND_PED, open.x, open.y, WZ);
  p.ai = { mode: 'flee', fx: 0, fy: 0, t: 1, dir: 0, off: 0, tx: 0, ty: 0, cross: 0 };
  for (let t = 0; t < 40; t++) sim.step();
  check('people of the city cannot swim', p.dead, `dead ${p.dead}`);
  sim.restoreWorld();
}
process.exit(failed ? 1 : 0);
