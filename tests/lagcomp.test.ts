// A bullet fired by somebody whose view is behind lands where they saw the target.
//   npx tsx tests/lagcomp.test.ts
import { rig } from './nethelp';
import { emptyInput } from '../src/sim/defs';
import { Wp, WDEF } from '../src/sim/data/weapons';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

/**
 * A shooter standing still, firing an SMG at a target 5 blocks off who runs side to side.
 * The shooter aims as a good player does: at where they see the target, led by the time the
 * bullet takes to get there. Returns shots fired and shots that hit.
 */
function trial(delay: number, rewind: boolean): { shots: number; hits: number; rate: number } {
  const r = rig('roadtest', { seats: 2, cops: 0 });
  r.server.rewind = rewind;
  const a = r.join({ delay }), b = r.join({ delay: 0 });
  for (let t = 0; t < 60; t++) r.step();
  const sv = r.server.sim, w = sv.world;
  let shots = 0, hits = 0;
  const deal = (r.server as any).dealEvents.bind(r.server);
  (r.server as any).dealEvents = () => { for (const e of sv.events) if (e.t === 'shot') shots++; deal(); };
  // open level ground: a clear line 5 blocks along x, and room to run 4 blocks either way across it
  let S: { x: number; y: number; z: number } | null = null;
  find: for (let y = 6; y < w.h - 6; y += 2) for (let x = 6; x < w.w - 14; x += 2) {
    const z = w.surface(x + 0.5, y + 0.5, w.ground + 0.6);
    if (Math.abs(z - w.ground) > 0.01) continue;
    let ok = true;
    for (let dx = 0; dx <= 6 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) { const g = w.surface(x + 0.5 + dx, y + 0.5 + dy, z + 0.6); if (Math.abs(g - z) > 0.01 || w.hitMat === 5 || !sv.canStand(x + 0.5 + dx, y + 0.5 + dy, z)) ok = false; }
    if (ok && w.los(x + 0.5, y + 0.5, z, x + 5.5, y + 0.5, z)) { S = { x: x + 0.5, y: y + 0.5, z }; break find; }
  }
  if (!S) throw new Error('no open ground on the test map');
  const spot = S;
  sv.cfg.copCap = 0;
  for (let t = 0; t < 60 * 40; t++) {
    const sh = sv.playerChar(sv.players[a.seat]), tg = sv.playerChar(sv.players[b.seat]);
    if (sh && tg) {
      if (t === 0) { tg.y = spot.y; sv.players[a.seat].opts.aimAssist = 0; sv.players[a.seat].opts.autoTarget = false; }
      // the shooter is pinned to the spot and never runs dry; the target cannot die and only moves across the line of fire
      sh.wp = Wp.SMG; sh.ammo[Wp.SMG] = 999; sh.hp = 100; sh.invulnT = 1; sh.x = spot.x; sh.y = spot.y; sh.z = spot.z; sh.vx = 0; sh.vy = 0;
      tg.hp = 1e6; tg.invulnT = 0; tg.x = spot.x + 5; tg.z = spot.z;
      sv.onHurt = (c, _d, by, cause) => { if (c === tg && by === a.seat && cause === 'shot') hits++; };
    }
    // nobody else on the street
    for (const c of sv.chars) if (c !== sh && c !== tg && !c.dead) sv.removeChar(c);
    for (const c of sv.cars) if (!c.dead) sv.removeCar(c);
    r.step(i => {
      const inp = emptyInput();
      if (i === 0) {
        const me = a.ownChar(), him = a.sim ? a.sim.playerChar(a.sim.players[b.seat]) : null;
        if (me && him && t > 90) {
          const lead = Math.hypot(him.x - me.x, him.y - me.y) / WDEF[Wp.SMG].speed;
          inp.face = Math.atan2(him.y + him.vy * lead - me.y, him.x + him.vx * lead - me.x); inp.fire = true; inp.aimId = -1;
        }
      } else inp.my = Math.floor(t / 70) % 2 === 0 ? 1 : -1; // up for a second and a bit, down for the same
      return inp;
    });
    a.frame(0.5); b.frame(0.5);
  }
  return { shots, hits, rate: hits / Math.max(1, shots) };
}

const pc = (v: number) => (v * 100).toFixed(0) + '%';
const base = trial(0, true);
const lagOn = trial(5, true);  // 170 ms there and back, on top of the client's own smoothing delay
const lagOff = trial(5, false);
check('with no delay, a led aim at a strafing target hits a fair share', base.rate > 0.2 && base.shots > 100, `${base.hits} of ${base.shots} (${pc(base.rate)})`);
check('at 170 ms round trip the hit rate is within 8 points of that', Math.abs(lagOn.rate - base.rate) < 0.08, `${lagOn.hits} of ${lagOn.shots} (${pc(lagOn.rate)})`);
check('and without carrying the bullet back to what the shooter saw, it is clearly worse', lagOff.rate < lagOn.rate - 0.06, `${lagOff.hits} of ${lagOff.shots} (${pc(lagOff.rate)})`);
process.exit(failed ? 1 : 0);
