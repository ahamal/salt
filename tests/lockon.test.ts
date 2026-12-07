// Soft lock (auto-target): acquire, hold, release, cycle and limits.
import { World, Shape, Mat } from '../src/sim/world';
import { Nav } from '../src/sim/nav';
import { LaneGraph } from '../src/sim/lanes';
import { Sim } from '../src/sim/sim';
import { defaultCfg, Char, KIND_COP, KIND_PED } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';
import { newWalk } from '../src/sim/ai/walk';
import type { GameMap } from '../src/sim/gamemap';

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
/** Stand-in for the client: the cursor is `dist` blocks out along `face`, and is "on" the nearest lockable within half a block. */
function pick(sim: Sim, c: Char, face: number, dist: number) {
  c.input.aimId = dist > 0 ? -1 : -2; c.input.aimCar = false;
  if (dist <= 0) return;
  const rx = c.x + Math.cos(face) * dist, ry = c.y + Math.sin(face) * dist;
  let bd = 0.5;
  for (const t of sim.lockables(c)) { const d = Math.hypot(t.x - rx, t.y - ry); if (d < bd) { bd = d; c.input.aimId = t.id; c.input.aimCar = t.isCar; } }
}
function run(sim: Sim, c: Char, secs: number, face: number, fire: boolean, dist = 4, each?: (i: number) => void) {
  for (let i = 0; i < Math.round(secs * 60); i++) { c.input.face = face; pick(sim, c, face, dist); c.input.fire = fire; c.input.lockDir = null; each?.(i); sim.step(); sim.events.length = 0; }
}
const N = -Math.PI / 2, E = 0, S = Math.PI / 2;

{ // preview, snap, hold, release
  const { sim, c } = make();
  const cop = dummy(sim, KIND_COP, 24.5, 20.5);
  run(sim, c, 0.2, E + 0.08, false);
  check('with the reticle beside an enemy, they are marked before any shot', c.candId === cop.id && c.lockId === -1, `preview ${c.candId}`);
  check('the preview does not turn the character', Math.abs(c.h - (E + 0.08)) < 1e-6);
  run(sim, c, 0.5, E + 0.08, true);
  check('pressing fire locks the marked enemy', c.lockId === cop.id);
  check('the character faces the locked target', Math.abs(c.h - E) < 0.05, `facing ${c.h.toFixed(2)}`);
  check('and the shots land', cop.hp < 1e6, `damage ${(1e6 - cop.hp).toFixed(0)}`);
  cop.x = 20.5; cop.y = 24.5; run(sim, c, 0.1, N, true);
  check('the lock follows the target and ignores the mouse while fire is held', c.lockId === cop.id && Math.abs(c.h - S) < 0.05, `facing ${c.h.toFixed(2)}`);
  run(sim, c, 0.15, S, false); run(sim, c, 0.1, S, true);
  check('quick repeated clicks keep the lock', c.lockId === cop.id);
  run(sim, c, 0.5, N, false);
  check('letting go of fire lets go of the target', c.lockId === -1 && Math.abs(c.h - N) < 1e-6);
}
{ // free aim: the reticle away from everyone
  const { sim, c } = make();
  dummy(sim, KIND_COP, 24.5, 20.5); dummy(sim, KIND_COP, 20.5, 23.5);
  run(sim, c, 0.5, N, true);
  check('firing with the reticle away from everyone is a free shot', c.lockId === -1 && c.candId === -1 && Math.abs(c.h - N) < 1e-6);
  run(sim, c, 0.05, E, false, 9); run(sim, c, 0.3, E, true, 9);
  check('an enemy across the screen from the reticle is never taken', c.lockId === -1, `lock ${c.lockId}`);
}
{ // nearest the reticle wins, not nearest the player
  const { sim, c } = make();
  const far = dummy(sim, KIND_COP, 27.5, 20.5); dummy(sim, KIND_COP, 22.5, 21.5);
  run(sim, c, 0.3, E, true, 7);
  check('of two enemies, the one nearest the reticle is locked', c.lockId === far.id, `lock ${c.lockId}`);
}
{ // a kill passes the lock to the enemy beside the one who fell
  const { sim, c } = make();
  const a = dummy(sim, KIND_COP, 24.5, 20.5), b = dummy(sim, KIND_COP, 24.5, 23.0), far = dummy(sim, KIND_COP, 20.5, 14.5);
  const ped = dummy(sim, KIND_PED, 25.0, 20.0);
  run(sim, c, 0.3, E, true);
  sim.removeChar(a); run(sim, c, 0.2, E, true);
  check('when the target dies and fire is held, the lock passes to the enemy beside them', c.lockId === b.id, `lock ${c.lockId} (b ${b.id} ped ${ped.id})`);
  sim.removeChar(b); run(sim, c, 0.3, E, true);
  check('but not to one far from where they fell, or to a bystander', c.lockId === -1, `lock ${c.lockId} (far ${far.id})`);
  const two = make(); const x = dummy(two.sim, KIND_COP, 24.5, 20.5), y = dummy(two.sim, KIND_COP, 24.5, 21.3);
  run(two.sim, two.c, 0.3, E, true); run(two.sim, two.c, 0.5, E, false);
  two.sim.removeChar(x); run(two.sim, two.c, 0.3, E, false);
  check('with fire released, nothing is locked after a kill', two.c.lockId === -1);
}
{ // flick to switch
  const { sim, c } = make();
  const a = dummy(sim, KIND_COP, 24.5, 20.5), b = dummy(sim, KIND_COP, 24.5, 24.5), d = dummy(sim, KIND_COP, 24.5, 16.5);
  run(sim, c, 0.2, E, true);
  run(sim, c, 0.05, E, true, 4, i => { if (i === 0) c.input.lockDir = S; });
  check('a flick moves the lock to the target in that direction', c.lockId === b.id, `lock ${c.lockId} (a ${a.id} b ${b.id} d ${d.id})`);
  run(sim, c, 0.05, E, true, 4, i => { if (i === 0) c.input.lockDir = E; });
  check('a flick towards nobody keeps the current target', c.lockId === b.id);
}
{ // line of sight
  const { sim, c } = make(true, true);
  const cop = dummy(sim, KIND_COP, 26.5, 20.5);
  const hp0 = cop.hp;
  run(sim, c, 0.5, E, true, 6);
  check('somebody behind a wall can still be marked and locked on to', c.lockId === cop.id, `lock ${c.lockId}`);
  check('but the shots stop at the wall', cop.hp === hp0, `hp ${hp0} -> ${cop.hp}`);
  run(sim, c, 0.5, E, false, 0);
  cop.y = 29.5; cop.x = 22.5; const at = Math.atan2(9, 2); run(sim, c, 0.05, at, false, 9.2); run(sim, c, 0.3, at, true, 9.2);
  const had = c.lockId === cop.id;
  cop.x = 26.5; cop.y = 20.5; run(sim, c, 0.6, S, true, 9);
  check('a target that goes behind a wall stays locked while fire is held', had && c.lockId === cop.id, `had ${had} now ${c.lockId}`);
  run(sim, c, 0.5, S, false, 0); run(sim, c, 0.3, E, true, 0);
  check('with no cursor the game does not pick somebody behind a wall', c.lockId === -1, `lock ${c.lockId}`);
}
{ // limits
  const { sim, c } = make();
  dummy(sim, KIND_COP, 24.5, 20.5);
  c.wp = Wp.Rocket; c.ammo[Wp.Rocket] = 5;
  run(sim, c, 0.3, E, true);
  check('rockets never lock or preview', c.lockId === -1 && c.candId === -1);
  const off = make(false); dummy(off.sim, KIND_COP, 24.5, 20.5);
  run(off.sim, off.c, 0.5, E, true);
  check('nothing locks when the match turns auto-target off', off.c.lockId === -1 && off.c.candId === -1);
  const far = make(); dummy(far.sim, KIND_COP, 20.5, 6.5);
  run(far.sim, far.c, 0.5, N, true, 11);
  check('nothing locks beyond weapon range', far.c.lockId === -1);
}
{ // hovering from one person to the next moves the indicator
  const { sim, c } = make();
  const a = dummy(sim, KIND_COP, 24.5, 20.5), ped = dummy(sim, KIND_PED, 24.5, 21.6), b = dummy(sim, KIND_COP, 20.5, 24.5);
  run(sim, c, 0.05, E, false); const h1 = c.candId;
  run(sim, c, 0.05, Math.atan2(1.1, 4), false, Math.hypot(1.1, 4)); const h2 = c.candId;
  run(sim, c, 0.05, S, false); const h3 = c.candId;
  run(sim, c, 0.05, N, false); const h4 = c.candId;
  check('the indicator moves to whoever the cursor is on, pedestrians included', h1 === a.id && h2 === ped.id && h3 === b.id, `${h1} ${h2} ${h3}`);
  check('and goes away when the cursor is on nobody', h4 === -1);
  run(sim, c, 0.3, E, true, 2.5);
  check('a cursor a block and a half short of somebody marks nobody', c.lockId === -1 && c.candId === -1);
  const kb = make(); const k1 = dummy(kb.sim, KIND_COP, 25.5, 21.0); dummy(kb.sim, KIND_COP, 20.5, 23.5);
  run(kb.sim, kb.c, 0.3, E, true, 0);
  check('keyboard aiming (no cursor) locks the enemy ahead, not one to the side', kb.c.lockId === k1.id);
}
{ // keys only, running with no aim direction sent at all
  const { sim, c } = make();
  const cop = dummy(sim, KIND_COP, 25.5, 21.0); dummy(sim, KIND_COP, 20.5, 24.5);
  c.h = E;
  const keys = (secs: number, fire: boolean) => { for (let i = 0; i < Math.round(secs * 60); i++) { c.input.face = null; c.input.aimId = -2; c.input.fire = fire; c.input.mx = 0; c.input.my = 0; sim.step(); sim.events.length = 0; } };
  keys(0.2, false);
  check('keys only: the enemy ahead is marked before any shot', c.candId === cop.id && c.lockId === -1, `preview ${c.candId}`);
  keys(0.3, true);
  check('keys only: fire locks and turns the character on to them', c.lockId === cop.id && Math.abs(c.h - Math.atan2(0.5, 5)) < 0.05, `facing ${c.h.toFixed(2)}`);
  sim.removeChar(cop); keys(0.2, true);
  check('keys only: a kill passes the lock to the enemy beside them only if close', c.lockId === -1);
}
{ // keys only: a broad arc ahead, the most nearly straight-ahead enemy first
  const mk = () => { const m = make(); m.c.h = E; return m; };
  const keys = (sim: Sim, c: Char, secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) { c.input.face = null; c.input.aimId = -2; c.input.fire = false; sim.step(); sim.events.length = 0; } };
  let m = mk(); const side = dummy(m.sim, KIND_COP, 20.5 + 6 * Math.cos(0.7), 20.5 + 6 * Math.sin(0.7)); keys(m.sim, m.c, 0.1);
  check('keys only: an enemy 40 degrees off straight ahead is marked', m.c.candId === side.id);
  m = mk(); dummy(m.sim, KIND_COP, 14.5, 20.5); keys(m.sim, m.c, 0.1);
  check('keys only: an enemy behind is not', m.c.candId === -1);
  m = mk(); const beside = dummy(m.sim, KIND_COP, 20.5 + 2 * Math.cos(1.4), 20.5 + 2 * Math.sin(1.4)); keys(m.sim, m.c, 0.1);
  check('keys only: somebody right beside you is marked even well off to the side', m.c.candId === beside.id);
  m = mk(); const ahead = dummy(m.sim, KIND_COP, 27.5, 20.5); dummy(m.sim, KIND_COP, 20.5 + 4 * Math.cos(0.8), 20.5 + 4 * Math.sin(0.8)); keys(m.sim, m.c, 0.1);
  check('keys only: straight ahead beats nearer but off to the side', m.c.candId === ahead.id);
}
{ // cars: any car can be marked and locked, parked ones included
  const { sim, c } = make();
  const car = sim.addCar(1, 25.5, 20.5, G, Math.PI / 2);
  const hover = (secs: number, fire: boolean) => { for (let i = 0; i < Math.round(secs * 60); i++) { c.input.face = E; c.input.aimId = car.id; c.input.aimCar = true; c.input.fire = fire; sim.step(); sim.events.length = 0; } };
  hover(0.1, false);
  check('a parked car under the cursor is marked', c.candId === car.id && c.candCar);
  const hp0 = car.hp; hover(1.0, true);
  check('fire locks on to it and the shots hit', c.lockId === car.id && c.lockCar && car.hp < hp0, `hp ${hp0} -> ${car.hp.toFixed(0)}`);
  car.hp = 1; hover(1.0, true);
  check('once it is burning the lock lets go', car.fireT >= 0 || car.dead ? c.lockId === -1 : false, `lock ${c.lockId}`);
}
{ // height: a target on a roof above, and one in the street below
  const build = (w: World) => { for (let y = 17; y < 24; y++) for (let x = 24; x < 30; x++) for (let l = G; l < G + 2; l++) w.set(x, y, l, Shape.Cube, Mat.Wall, 1); };
  const mk = () => { const w = new World(40, 40, 8, G); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) for (let l = 0; l < G; l++) w.set(x, y, l, Shape.Cube, Mat.Pavement); build(w);
    const map: GameMap = { world: w, nav: new Nav(w), lanes: new LaneGraph({ segs: [], conns: [], juncs: [] }, w.w), parking: [], spawns: [{ x: 20.5, y: 20.5, z: G }], spots: [], paveCells: [], props: [] };
    const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, autoTarget: true }); const c = sim.humanChar()!; c.invulnT = 1e9; return { sim, c }; };
  {
    const { sim, c } = mk();
    // on the edge of a roof two levels up, 4 blocks away
    const cop = dummy(sim, KIND_COP, 24.4, 20.5); cop.z = G + 2; cop.grounded = true;
    const hp0 = cop.hp;
    run(sim, c, 1.0, E, true, 3.9);
    check('somebody on a roof above can be locked on to', c.lockId === cop.id, `lock ${c.lockId}`);
    check('and the shots go up to them', cop.hp < hp0, `hp ${hp0} -> ${cop.hp}`);
  }
  {
    const { sim, c } = mk();
    c.x = 24.4; c.y = 20.5; c.z = G + 2; c.grounded = true;
    const cop = dummy(sim, KIND_COP, 20.5, 20.5);
    const hp0 = cop.hp;
    run(sim, c, 1.0, Math.PI, true, 3.9);
    check('from a roof, somebody in the street below is shot at downwards', c.lockId === cop.id && cop.hp < hp0, `lock ${c.lockId}, hp ${hp0} -> ${cop.hp}`);
  }
  {
    const { sim, c } = make();
    const far = dummy(sim, KIND_COP, 20.5 + 15, 20.5);
    run(sim, c, 0.4, E, true, 15);
    check('somebody beyond the weapon\'s range can be locked on to', c.lockId === far.id, `lock ${c.lockId}`);
  }
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
