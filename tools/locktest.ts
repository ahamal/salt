// Soft lock (auto-target): acquire, hold, release, cycle and limits.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, Wp, KIND_COP, KIND_PED } from '../src/sim/defs';
import { newWalk } from '../src/sim/ai';
import type { GameMap } from '../src/sim/mapgen';

const G = 3;
let fails = 0;
function check(name: string, ok: boolean, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; }
function make(auto = true, wall = false): { sim: Sim; c: Char } {
  const w = new World(40, 40, 8, G);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement);
  if (wall) for (let y = 14; y < 27; y++) for (let l = G; l < G + 2; l++) w.set(23, y, l, Shape.Cube, Mat.Wall, 1);
  const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 20.5, y: 20.5, z: G }], spots: [], paveCells: [], props: [] };
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, autoTarget: auto });
  const c = sim.humanChar()!; c.invulnT = 1e9;
  return { sim, c };
}
/** A target that stands still: its AI is removed so it does nothing. */
function dummy(sim: Sim, kind: number, x: number, y: number): Char {
  const o = sim.addChar(kind, x, y, G); o.hp = 1e6; o.stunT = 1e9;
  o.ai = kind === KIND_COP ? { car: -1, target: -1, walk: newWalk(), err: 0, ret: false, bustT: 0 } : { mode: 'walk', fx: x, fy: y, t: 1e9, dir: 0, off: 0 };
  return o;
}
function run(sim: Sim, c: Char, secs: number, face: number, fire: boolean, each?: (i: number) => void) {
  for (let i = 0; i < Math.round(secs * 60); i++) { c.input.face = face; c.input.fire = fire; c.input.lock = false; c.input.lockDir = null; each?.(i); sim.step(); sim.events.length = 0; }
}
const N = -Math.PI / 2, E = 0, S = Math.PI / 2, W = Math.PI;

{ // acquire and hold
  const { sim, c } = make();
  const cop = dummy(sim, KIND_COP, 24.5, 20.5);
  run(sim, c, 0.5, N, true);
  check('pressing fire snaps to the nearest enemy', c.lockId === cop.id, `lock ${c.lockId}`);
  check('the character faces the locked target, not the mouse', Math.abs(c.h - E) < 0.05, `facing ${c.h.toFixed(2)}`);
  check('and the shots land', cop.hp < 1e6, `damage ${(1e6 - cop.hp).toFixed(0)}`);
  cop.x = 20.5; cop.y = 24.5; run(sim, c, 0.1, N, true);
  check('the lock follows the target as it moves', Math.abs(c.h - S) < 0.05, `facing ${c.h.toFixed(2)}`);
  run(sim, c, 0.15, N, false); run(sim, c, 0.1, N, true);
  check('quick repeated clicks keep the lock', c.lockId === cop.id);
  run(sim, c, 0.5, N, false);
  check('letting go of fire lets go of the target', c.lockId === -1 && Math.abs(c.h - N) < 1e-6);
}
{ // the target under the aim wins over a nearer one elsewhere
  const { sim, c } = make();
  const far = dummy(sim, KIND_COP, 27.5, 20.5); dummy(sim, KIND_COP, 20.5, 23.5);
  run(sim, c, 0.3, E + 0.05, true);
  check('the enemy you are aiming at is the one locked', c.lockId === far.id, `lock ${c.lockId}`);
}
{ // moving the mouse does not break it; a kill does, until fire is pressed again
  const { sim, c } = make();
  const a = dummy(sim, KIND_COP, 24.5, 20.5), b = dummy(sim, KIND_COP, 20.5, 24.5);
  run(sim, c, 0.3, E, true);
  run(sim, c, 0.3, E - 0.9, true);
  check('moving the aim while holding fire keeps the lock', c.lockId === a.id && Math.abs(c.h - E) < 0.05, `lock ${c.lockId}`);
  sim.removeChar(a); run(sim, c, 0.5, E, true);
  check('when the target dies, holding fire does not jump to another', c.lockId === -1, `lock ${c.lockId}`);
  run(sim, c, 0.05, E, false); run(sim, c, 0.1, E, true);
  check('pressing fire again snaps to the next one', c.lockId === b.id);
}
{ // flick to switch
  const { sim, c } = make();
  const a = dummy(sim, KIND_COP, 24.5, 20.5), b = dummy(sim, KIND_COP, 24.5, 24.5), d = dummy(sim, KIND_COP, 24.5, 16.5);
  run(sim, c, 0.2, E, true);
  run(sim, c, 0.05, E, true, i => { if (i === 0) c.input.lockDir = S; });
  check('a flick moves the lock to the target in that direction', c.lockId === b.id, `lock ${c.lockId} (a ${a.id} b ${b.id} d ${d.id})`);
  run(sim, c, 0.05, E, true, i => { if (i === 0) c.input.lockDir = E; });
  check('a flick towards nobody keeps the current target', c.lockId === b.id);
}
{ // line of sight
  const { sim, c } = make(true, true);
  const cop = dummy(sim, KIND_COP, 26.5, 20.5);
  run(sim, c, 0.5, N, true);
  check('no lock through a wall', c.lockId === -1);
  cop.y = 29.5; cop.x = 22.5; run(sim, c, 0.05, N, false); run(sim, c, 0.3, N, true);
  const had = c.lockId === cop.id;
  cop.x = 26.5; cop.y = 20.5; run(sim, c, 0.6, N, true);
  check('a target that goes behind a wall is dropped', had && c.lockId === -1, `had ${had} now ${c.lockId}`);
}
{ // limits
  const { sim, c } = make();
  dummy(sim, KIND_COP, 24.5, 20.5);
  c.wp = Wp.Rocket; c.ammo[Wp.Rocket] = 5;
  run(sim, c, 0.3, N, true);
  check('rockets never lock', c.lockId === -1);
  const off = make(false); dummy(off.sim, KIND_COP, 24.5, 20.5);
  run(off.sim, off.c, 0.5, N, true);
  check('nothing locks when the match turns auto-target off', off.c.lockId === -1);
  const far = make(); dummy(far.sim, KIND_COP, 20.5, 6.5);
  run(far.sim, far.c, 0.5, S, true);
  check('nothing locks beyond weapon range', far.c.lockId === -1);
}
{ // priorities and cycling
  const { sim, c } = make();
  const ped = dummy(sim, KIND_PED, 22.5, 20.5), copA = dummy(sim, KIND_COP, 20.5, 25.5), copB = dummy(sim, KIND_COP, 14.5, 20.5);
  run(sim, c, 0.3, N, true);
  check('a nearer pedestrian is passed over for the enemy nearest the aim', c.lockId === copB.id, `lock ${c.lockId} (ped ${ped.id})`);
  run(sim, c, 0.05, N, true, i => { c.input.lock = i === 0; });
  const cycled = c.lockId;
  check('the cycle key moves to the next target', cycled === copA.id, `lock ${c.lockId}`);
  const only = make(); const p2 = dummy(only.sim, KIND_PED, 22.5, 20.5);
  run(only.sim, only.c, 0.3, N, true);
  check('a pedestrian is taken when nobody else is around', only.c.lockId === p2.id);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
