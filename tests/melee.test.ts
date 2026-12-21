// The sprint tackle, and the path shown for a thrown weapon.   npx tsx tests/melee.test.ts
import { loadMap } from './nethelp';
import { Sim } from '../src/sim/sim';
import { defaultCfg, emptyInput, PK_GRENADE } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const map = loadMap('roadtest');

/** Two players alone on open ground, 4 blocks apart along x; the first runs at the second. */
function scene(mode: 'dm' | 'tdm', gap: number) {
  const sim = new Sim(map, { ...defaultCfg(), mode, human: false, bots: 2, seats: 2, copCap: 0, seed: 9, timeLimit: 1e9 });
  sim.seatTake(0, 'A'); sim.seatTake(1, 'B');
  if (mode === 'tdm') { sim.players[1].team = 0; }
  const w = sim.world;
  let S = { x: 0, y: 0, z: 0 };
  find: for (let y = 6; y < w.h - 6; y += 2) for (let x = 6; x < w.w - 12; x += 2) {
    const z = w.surface(x + 0.5, y + 0.5, w.ground + 0.6);
    if (Math.abs(z - w.ground) > 0.01) continue;
    let ok = true;
    for (let dx = -1; dx <= 9 && ok; dx++) for (let dy = -2; dy <= 2 && ok; dy++) if (Math.abs(w.surface(x + 0.5 + dx, y + 0.5 + dy, z + 0.6) - z) > 0.01 || w.hitMat === 5 || !sim.canStand(x + 0.5 + dx, y + 0.5 + dy, z)) ok = false;
    if (ok) { S = { x: x + 0.5, y: y + 0.5, z }; break find; }
  }
  const a = sim.playerChar(sim.players[0])!, b = sim.playerChar(sim.players[1])!;
  a.x = S.x; a.y = S.y; a.z = S.z; b.x = S.x + gap; b.y = S.y; b.z = S.z; a.invulnT = b.invulnT = 0;
  let hit = 0, down = 0;
  for (let t = 0; t < 150; t++) {
    for (const c of sim.chars) if (c !== a && c !== b && !c.dead) sim.removeChar(c);
    for (const c of sim.cars) if (!c.dead) sim.removeCar(c);
    const i = emptyInput(); i.mx = 1; a.input = i; b.input = emptyInput();
    sim.step();
    if (b.stunT > down) down = b.stunT;
    hit = 100 - b.hp;
  }
  const res = { hit, down, stamina: a.stamina, bx: b.x - (S.x + gap) };
  sim.restoreWorld();
  return res;
}
{
  // (a second at full pace in a straight line is what it takes: seven blocks is a run-up of nearly two; two blocks is not one)
  const r = scene('dm', 7);
  check('running into somebody at full pace knocks them down and hurts a little', r.down > 0.6 && r.hit > 5 && r.hit < 30, `down for ${r.down.toFixed(2)} s, ${r.hit.toFixed(0)} damage, carried ${r.bx.toFixed(2)} blocks`);
  const w = scene('dm', 2);
  check('from a start two blocks away it does not', w.down === 0 && w.hit === 0, `down ${w.down}, damage ${w.hit}`);
  const t = scene('tdm', 7);
  check('nor does running into a team-mate', t.down === 0 && t.hit === 0, `down ${t.down}, damage ${t.hit}`);
}
{
  // the path shown for a throw is the path the grenade takes
  const sim = new Sim(map, { ...defaultCfg(), human: false, bots: 1, seats: 1, copCap: 0, seed: 4, timeLimit: 1e9 });
  sim.seatTake(0, 'A');
  const c = sim.playerChar(sim.players[0])!;
  for (let t = 0; t < 30; t++) sim.step();
  for (const o of sim.chars) if (o !== c && !o.dead) sim.removeChar(o);
  for (const o of sim.cars) if (!o.dead) sim.removeCar(o);
  c.wp = Wp.Grenade; c.ammo[Wp.Grenade] = 3; c.invulnT = 99;
  const ang = 0.7;
  const before = sim.projs.length, evs = sim.events.length;
  const path = sim.throwPath(c, ang, []);
  check('asking where a throw would land throws nothing and makes no noise', sim.projs.length === before && sim.events.length === evs && c.ammo[Wp.Grenade] === 3 && path.length >= 9, `${path.length / 3} points`);
  const i = emptyInput(); i.face = ang; i.fire = true; c.input = i; c.h = ang;
  let g = null as null | { x: number; y: number; rest: boolean };
  for (let t = 0; t < 120; t++) {
    sim.step();
    for (const o of sim.chars) if (o !== c && !o.dead) sim.removeChar(o);
    for (const o of sim.cars) if (!o.dead) sim.removeCar(o);
    c.input = t === 0 ? i : emptyInput();
    const p = sim.projs.find(q => q.k === PK_GRENADE);
    if (p) { g = { x: p.x, y: p.y, rest: p.rest }; if (p.rest) break; }
  }
  const n = path.length;
  const off = g ? Math.hypot(g.x - path[n - 3], g.y - path[n - 2]) : 99;
  check('the grenade comes to rest where the path said', !!g && off < 0.3, `${off.toFixed(3)} blocks from the end of the path, ${Math.hypot(path[n - 3] - c.x, path[n - 2] - c.y).toFixed(1)} blocks away`);
  check('with any other weapon there is no path', (c.wp = Wp.Pistol, sim.throwPath(c, ang, []).length === 0), 'pistol');
}
{
  // practice with bots that stand still in an empty city, and the counts kept for the awards
  const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 3, copCap: 0, seed: 2, timeLimit: 1e9, still: true, quiet: true });
  const start = sim.players.filter(p => p.bot).map(p => { const c = sim.playerChar(p)!; return [c.x, c.y]; });
  for (let t = 0; t < 600; t++) sim.step();
  const moved = sim.players.filter(p => p.bot).map((p, i) => { const c = sim.playerChar(p); return c ? Math.hypot(c.x - start[i][0], c.y - start[i][1]) : 99; });
  check('bots told to stand still stay where they are', Math.max(...moved) < 0.05, `moved at most ${Math.max(...moved).toFixed(3)}`);
  check('and an empty city has nobody else in it', sim.chars.every(c => c.kind === 0) && sim.cars.every(c => !c.npc), `${sim.chars.length} people, ${sim.cars.filter(c => c.npc).length} cars driving`);
  const me = sim.players[0], bot = sim.players[1];
  sim.kill(sim.playerChar(bot)!, 0, 'roadkill');
  check('a kill counts towards the run and its kind', me.run === 1 && me.bestRun === 1 && me.roadkills === 1 && me.blasts === 0, `run ${me.run}, roadkills ${me.roadkills}`);
  sim.kill(sim.playerChar(me)!, 1, 'shot');
  check('dying ends the run but not the best of them', me.run === 0 && me.bestRun === 1, `run ${me.run}, best ${me.bestRun}`);
  sim.restoreWorld();
}
process.exit(failed ? 1 : 0);
