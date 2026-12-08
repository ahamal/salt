// Team Deathmatch: two teams, nobody hurts their own side, a team's frags are its score.
//   npx tsx tests/teams.test.ts
import { loadMap } from './nethelp';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TEAMS } from '../src/sim/defs';
import { Wp } from '../src/sim/data/weapons';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const map = loadMap('saltmarsh');
const mk = (seed: number, extra = {}) => new Sim(map, { ...defaultCfg(), mode: 'tdm', human: false, bots: 8, seats: 8, fragLimit: 30, timeLimit: 1e9, seed, ...extra });

{
  const sim = mk(3);
  const t = sim.players.map(p => p.team);
  check('eight players are four against four, the first seats together', t.join('') === '00001111', t.join(''));
  check('each wears their team\'s colours', sim.players.every(p => TEAMS[p.team].colors.includes(p.color)) && new Set(sim.players.filter(p => p.team === 0).map(p => p.color)).size === 4, sim.players.map(p => p.color.toString(16)).join(' '));
  check('team-mates are team-mates, opponents are not, and nobody is their own', sim.sameTeam(0, 1) && !sim.sameTeam(0, 4) && !sim.sameTeam(2, 2) && !sim.sameTeam(-1, 0), 'sameTeam');
  // no friendly fire
  const a = sim.playerChar(sim.players[0])!, b = sim.playerChar(sim.players[1])!, e = sim.playerChar(sim.players[4])!;
  a.invulnT = b.invulnT = e.invulnT = 0;
  sim.hurt(b, 60, 0, 'shot'); sim.hurt(e, 60, 0, 'shot');
  check('a shot from a team-mate does nothing; the same shot hurts an opponent', b.hp === 100 && e.hp === 40, `team-mate ${b.hp}, opponent ${e.hp}`);
  sim.restoreWorld();
}
{
  // another mode has no teams
  const sim = new Sim(map, { ...defaultCfg(), mode: 'dm', human: false, bots: 6, seed: 3 });
  check('outside a team match nobody has a team', sim.players.every(p => p.team === -1) && !sim.sameTeam(0, 1), sim.players.map(p => p.team).join(' '));
}
{
  // a whole match of bots: nobody kills their own side, the scores add up, and it ends at the limit
  const sim = mk(11, { fragLimit: 15 });
  let own = 0, kills = 0;
  for (let t = 0; t < 60 * 60 * 12 && !sim.over; t++) {
    sim.step();
    for (const ev of sim.events) if (ev.t === 'kill' && ev.killer >= 0) { kills++; if (sim.players[ev.killer].team === sim.players[ev.victim].team) own++; }
    sim.events.length = 0;
  }
  const a = sim.teamScore(0), b = sim.teamScore(1);
  check('bots play a team match to the end', sim.over && Math.max(a, b) >= 15, `${TEAMS[0].name} ${a}, ${TEAMS[1].name} ${b}, after ${(sim.time / 60).toFixed(1)} min and ${kills} kills`);
  check('and never kill one of their own', own === 0, `${own} of ${kills}`);
  check('the winning team is the one with more frags, and the winner named is its best', sim.winTeam === (a >= b ? 0 : 1) && sim.players[sim.winner].team === sim.winTeam && sim.players.filter(p => p.team === sim.winTeam).every(p => p.frags <= sim.players[sim.winner].frags), `team ${sim.winTeam}, ${sim.players[sim.winner].name}`);
  check('a team\'s score is its members\' frags', a === sim.players.filter(p => p.team === 0).reduce((n, p) => n + p.frags, 0), `${a}`);
  void Wp;
  sim.restoreWorld();
}
process.exit(failed ? 1 : 0);
