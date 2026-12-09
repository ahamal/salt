// A player's own shots online: shown the moment the trigger is pulled, flown on the client
// along the path the server's bullets take, and never shown twice.
//   npx tsx tests/shots.test.ts
import { rig } from './nethelp';
import { emptyInput, PK_BULLET } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

for (const delay of [0, 6]) {
  const ms = Math.round(delay * 1000 / 60);
  // (nobody else about, so nothing but the test decides what happens to the player)
  const r = rig('saltmarsh', { cops: 0 });
  const c = r.join({ delay });
  const inp = emptyInput();
  let pressed = -1, seen = -1, heard = 0, most = 0, served = 0, gap = 0, gapN = 0, magLate = 0, shownShots = 0;
  const sv = r.server.sim;
  const deal = (r.server as any).dealEvents.bind(r.server);
  (r.server as any).dealEvents = () => { for (const e of sv.events) if (e.t === 'shot' && e.seat === c.seat) served++; deal(); };
  for (let t = 0; t < 1500; t++) {
    const own = c.ownChar();
    // hold the trigger for two seconds, a while in, standing still and facing one way
    const firing = t >= 600 && t < 720;
    inp.fire = firing; inp.face = firing ? 0.3 : null;
    if (firing && pressed < 0) pressed = t;
    r.step(() => inp);
    const sim = c.sim; if (!sim || !own) continue;
    const bullets = sim.projs.filter(p => p.k === PK_BULLET && p.shot !== undefined);
    if (firing && seen < 0 && bullets.length) seen = t;
    for (const e of sim.events) if (e.t === 'shot' && e.seat === c.seat) heard++;
    sim.events.length = 0;
    most = Math.max(most, bullets.length);
    // each bullet in the client's air has one of the server's close by (once the server has caught up with the shot)
    const svo = sv.playerChar(sv.players[c.seat]); const theirs = sv.projs.filter(p => p.k === PK_BULLET && !!svo && p.src === svo.id);
    if (bullets.length === 1 && theirs.length === 1) {
      // the server's is behind by the trip up: compare the lines they fly along, not where they are along them
      const a = bullets[0], b = theirs[0];
      const cross = Math.abs((b.x - a.x) * a.vy - (b.y - a.y) * a.vx) / Math.hypot(a.vx, a.vy);
      gap = Math.max(gap, cross); gapN++;
    }
    if (firing && t > pressed + 2 && own.wp === Wp.Pistol) { const svc = sv.playerChar(sv.players[c.seat]); if (svc && own.mag[Wp.Pistol] > svc.mag[Wp.Pistol]) magLate++; }
    if (t === 719) shownShots = heard;
  }
  check(`${ms} ms each way: the bullet is in the air the tick the trigger is pulled`, seen === pressed && pressed > 0, `pressed at tick ${pressed}, seen at ${seen}`);
  check(`${ms} ms: every shot is seen and heard once, not twice`, heard === served && served >= 5, `${heard} shots shown for ${served} the server fired (${shownShots} while the trigger was held)`);
  check(`${ms} ms: never more bullets in the air than one gun fires`, most <= 2, `at most ${most} at once`);
  check(`${ms} ms: the client's bullet flies along the server's line`, gapN > 10 && gap < 0.05, `apart by at most ${gap.toFixed(3)} blocks over ${gapN} ticks`);
  check(`${ms} ms: the magazine counts down ahead of the server, never behind`, magLate === 0, `${magLate} ticks behind`);
}
if (failed) { console.log(`\n${failed} failed`); process.exit(1); }
console.log('\nall passed');
