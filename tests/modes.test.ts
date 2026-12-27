// Survivor and Capture: whole matches of bots, with the rules holding.
//   npx tsx tests/modes.test.ts
import { loadMap, rig } from './nethelp';
import { Sim } from '../src/sim/sim';
import { defaultCfg, emptyInput, CAP_SECS, DT, TEAMS } from '../src/sim/defs';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const map = loadMap('saltmarsh');

// ---------------------------------------------------------------- survivor
{
  const sim = new Sim(map, { ...defaultCfg(), mode: 'surv', human: false, bots: 6, seats: 6, roundLimit: 2, timeLimit: 1e9, seed: 21 });
  let back = 0, rounds = 0, startedFull = true, lastRound = 1, gaps = 0;
  const outAt = new Map<number, number>();
  const msgs: string[] = [];
  for (let t = 0; t < 60 * 60 * 20 && !sim.over; t++) {
    sim.step();
    for (const e of sim.events) if (e.t === 'msg' && e.player < 0 && /round/i.test(e.text)) msgs.push(e.text);
    sim.events.length = 0;
    if (sim.round !== lastRound) {
      lastRound = sim.round; rounds++; outAt.clear();
      // a new round: everybody is in it and alive
      if (!sim.players.every(p => !p.out && sim.playerChar(p))) startedFull = false;
    }
    if (sim.roundGap > 0) gaps++;
    // somebody who is out stays out: no character of theirs alive while the round they went out in is still on
    for (const p of sim.players) if (p.out && sim.playerChar(p)) back++;
  }
  const wins = sim.players.map(p => p.wins), top = Math.max(...wins);
  check('bots play survivor to a winner', sim.over && top === 2 && sim.players[sim.winner].wins === 2, `rounds won ${wins.join(' ')}, ${sim.round} rounds, ${(sim.time / 60).toFixed(1)} min`);
  check('nobody comes back while the round they went out in is on', back === 0, `${back} ticks with somebody out and alive`);
  check('every new round starts with everybody in it', startedFull && rounds === sim.round - 1 && rounds >= 1, `${rounds} new rounds`);
  check('each round goes to one player, and there is a pause between rounds', wins.reduce((a, b) => a + b, 0) <= sim.round && wins.reduce((a, b) => a + b, 0) >= sim.round - 1 && gaps > 60, `${msgs.filter(m => /takes round/.test(m)).length} rounds taken; ${msgs.slice(0, 3).join(' | ')}`);
  check('the score in survivor is rounds won', sim.score(sim.players[sim.winner]) === 2 && sim.limit() === 2, `score ${sim.score(sim.players[sim.winner])}, limit ${sim.limit()}`);
  sim.restoreWorld();
}
{
  // time runs out with two alive: the round goes to whoever of them has killed most in it
  const sim = new Sim(map, { ...defaultCfg(), mode: 'surv', human: false, bots: 3, seats: 3, roundLimit: 3, timeLimit: 1e9, seed: 2, still: true, quiet: true, copCap: 0 });
  sim.players[1].roundKills = 2;
  sim.roundT = 149.9;
  for (let t = 0; t < 30; t++) sim.step();
  check('if time runs out the round goes to the living player who has killed most in it', sim.players[1].wins === 1 && sim.players[0].wins === 0 && sim.roundGap > 0, `wins ${sim.players.map(p => p.wins).join(' ')}`);
  sim.restoreWorld();
}

// ---------------------------------------------------------------- capture
{
  // the rule, by hand: alone in a zone takes it; with an enemy in it, nothing moves
  const sim = new Sim(map, { ...defaultCfg(), mode: 'cap', human: false, bots: 4, seats: 4, timeLimit: 1e9, seed: 5, still: true, quiet: true, copCap: 0 });
  const z = sim.zones[0];
  const a = sim.playerChar(sim.players[0])!, e = sim.playerChar(sim.players[2])!;
  const d = (i: number, j: number) => Math.hypot(sim.zones[i].x - sim.zones[j].x, sim.zones[i].y - sim.zones[j].y);
  check('a capture match has three zones on the street, well apart', sim.zones.length === 3 && Math.min(d(0, 1), d(0, 2), d(1, 2)) > 20 && Math.max(d(0, 1), d(0, 2), d(1, 2)) < 70 && sim.zones.every(q => Math.abs(q.z - sim.world.ground) < 0.05), `distances ${d(0, 1).toFixed(0)}, ${d(0, 2).toFixed(0)}, ${d(1, 2).toFixed(0)}`);
  const put = () => { for (const p of sim.players) { const c = sim.playerChar(p); if (c && c !== a && c !== e) { c.x = z.x + 40; c.y = z.y; } } a.x = z.x; a.y = z.y; a.z = z.z; a.invulnT = e.invulnT = 99; };
  e.x = z.x + 30; e.y = z.y;
  let t = 0;
  for (; t < 600 && z.owner !== 0; t++) { put(); sim.step(); sim.events.length = 0; }
  check('standing alone in a zone takes it', z.owner === 0 && Math.abs(t * DT - CAP_SECS) < 0.2, `after ${(t * DT).toFixed(2)} s`);
  const pts = sim.teamPts[0];
  for (let k = 0; k < 120; k++) { put(); sim.step(); }
  check('a zone that is held scores a point a second', Math.abs(sim.teamPts[0] - pts - 2) < 0.05 && sim.teamScore(0) === Math.floor(sim.teamPts[0]), `${(sim.teamPts[0] - pts).toFixed(2)} points in 2 s`);
  const prog = z.prog;
  for (let k = 0; k < 120; k++) { put(); e.x = z.x + 1; e.y = z.y; e.z = z.z; sim.step(); }
  check('with both sides in it, a zone stays as it is', z.prog === prog && z.owner === 0, `progress ${z.prog}`);
  for (let k = 0; k < 600 && z.owner !== 1; k++) { put(); a.x = z.x + 30; e.x = z.x + 1; e.y = z.y; e.z = z.z; sim.step(); sim.events.length = 0; }
  check('the other side, left alone in it, takes it back in twice the time', z.owner === 1 && z.prog === -1, `owner ${z.owner}`);
  sim.restoreWorld();
}
{
  // a whole match of bots
  const sim = new Sim(map, { ...defaultCfg(), mode: 'cap', human: false, bots: 8, seats: 8, capLimit: 200, timeLimit: 1e9, seed: 13 });
  const tally = [0, 0]; const held = new Set<number>(); let own = 0, kills = 0;
  for (let t = 0; t < 60 * 60 * 15 && !sim.over; t++) {
    sim.step();
    for (const ev of sim.events) if (ev.t === 'kill' && ev.killer >= 0) { kills++; if (sim.players[ev.killer].team === sim.players[ev.victim].team) own++; }
    sim.events.length = 0;
    sim.zones.forEach((z, i) => { if (z.owner >= 0) { tally[z.owner] += DT; held.add(i); } });
  }
  const a = sim.teamScore(0), b = sim.teamScore(1);
  check('bots play capture to a winner', sim.over && Math.max(a, b) >= 200 && sim.winTeam === (a >= b ? 0 : 1), `${TEAMS[0].name} ${a}, ${TEAMS[1].name} ${b}, in ${(sim.time / 60).toFixed(1)} min with ${kills} kills`);
  check('the points are the seconds zones were held', Math.abs(tally[0] - sim.teamPts[0]) < 0.5 && Math.abs(tally[1] - sim.teamPts[1]) < 0.5, `counted ${tally.map(v => v.toFixed(1)).join(' and ')}`);
  check('every zone was taken by somebody, and both sides scored', held.size === 3 && Math.min(a, b) > 0, `${held.size} zones held at some time; scores ${a} and ${b}`);
  check('and nobody killed their own side', own === 0, `${own} of ${kills}`);
  sim.restoreWorld();
}
{
  // online: a client's copy has the zones, who holds them, and the points
  const r = rig('saltmarsh', { mode: 'cap', seats: 6, cops: 0 });
  const c = r.join({ delay: 3 });
  for (let t = 0; t < 60 * 50; t++) r.step(() => emptyInput());
  const sv = r.server.sim, cs = c.sim!;
  check('online, the client has the same zones as the server, held by the same sides', cs.zones.length === 3 && cs.zones.every((z, i) => z.x === sv.zones[i].x && z.y === sv.zones[i].y && z.owner === sv.zones[i].owner), `owners ${cs.zones.map(z => z.owner).join(' ')} against ${sv.zones.map(z => z.owner).join(' ')}`);
  check('and the same points, give or take the second in flight', Math.abs(cs.teamScore(0) - sv.teamScore(0)) <= 2 && Math.abs(cs.teamScore(1) - sv.teamScore(1)) <= 2 && cs.teams && cs.players[c.seat].team === sv.players[c.seat].team, `${cs.teamScore(0)}-${cs.teamScore(1)} against ${sv.teamScore(0)}-${sv.teamScore(1)}`);
  r.server.close();
}
{
  const r = rig('saltmarsh', { mode: 'surv', seats: 4, cops: 0 });
  const c = r.join({ delay: 3 });
  let sawOut = false;
  for (let t = 0; t < 60 * 200 && !(sawOut && r.server.sim.round > 1); t++) { r.step(() => emptyInput()); if (c.sim && c.sim.players.some(p => p.out)) sawOut = true; }
  for (let t = 0; t < 40; t++) r.step(() => emptyInput()); // (let the news arrive)
  const sv = r.server.sim, cs = c.sim!;
  check('online, the client knows the round, who is out and who has won rounds', sawOut && cs.round === sv.round && cs.players.every((p, i) => p.wins === sv.players[i].wins), `round ${cs.round}, wins ${cs.players.map(p => p.wins).join(' ')}`);
  r.server.close();
}
// ---------------------------------------------------------------- tag: bots and cars
{
  // One that wanted something neither near enough to drive to nor (as it thought) near enough to walk to got into the same car and out of it for minutes on end.
  const sim = new Sim(loadMap('saltmarsh2'), { ...defaultCfg(), mode: 'tag', human: false, bots: 8, difficulty: 2, copCap: 3, seed: 77, tagLimit: 1e9, timeLimit: 1e9 });
  const n = sim.players.map(() => 0), was = sim.players.map(() => false);
  for (let t = 0; t < 60 * 180; t++) {
    sim.step(); sim.events.length = 0;
    for (const p of sim.players) { const c = sim.playerChar(p); if (c && c.car >= 0 !== was[p.idx]) { was[p.idx] = c.car >= 0; n[p.idx]++; } }
  }
  check('nobody spends the match getting in and out of cars', Math.max(...n) < 60, `times in or out in three minutes: ${n.join(' ')}`);
}
process.exit(failed ? 1 : 0);
