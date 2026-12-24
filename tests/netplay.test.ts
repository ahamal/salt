// A match played over a network link: one server, clients fed by snapshots.
//   npx tsx tests/netplay.test.ts
import { rig } from './nethelp';
import { emptyInput, Ev, Input } from '../src/sim/defs';
import { CHAR_FIELDS, CAR_FIELDS, CI, VI, POS, recordOf } from '../src/net/protocol';
import { THIN } from '../src/net/server';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const walk = (t: number, k = 0): Input => { const i = emptyInput(); const a = t * 0.02 + k; i.mx = Math.cos(a); i.my = Math.sin(a); i.sprint = (t >> 8) % 2 === 0; i.jump = t % 120 < 3; i.fire = (t >> 6) % 3 === 0; i.enter = t % 500 < 3; i.throttle = 1; i.steer = Math.sin(a * 0.7) > 0.4 ? 1 : 0; return i; };

// ---- 1. a perfect link: the client's copy is the server's match
{
  const r = rig('saltmarsh');
  const c = r.join();
  for (let t = 0; t < 3600; t++) r.step((_, tt) => walk(tt));
  // (wait for a moment when the player is alive and a snapshot has just gone out)
  { const sv0 = r.server.sim; for (let t = 0; t < 1200 && (!sv0.playerChar(sv0.players[c.seat]) || r.server.tickN % 3 !== 0); t++) r.step((_, tt) => walk(tt)); }
  // the last tick sent a snapshot and it has arrived: compare record for record
  const sv = r.server.sim, m = c.newest()!;
  const so = sv.playerChar(sv.players[c.seat]);
  let n = 0, exact = 0, missing = 0, far = 0;
  for (const [id, rec] of m.chars) { const o = sv.charMap.get(id); n++; if (!o) { missing++; continue; } const now = recordOf(CHAR_FIELDS, o, sv); if (now.join() === rec.join()) exact++; else if (so && o.car < 0 && Math.max(Math.abs(o.x - so.x), Math.abs(o.y - so.y)) <= THIN) far++; }
  for (const [id, rec] of m.cars) { const o = sv.carMap.get(id); n++; if (!o) { missing++; continue; } const now = recordOf(CAR_FIELDS, o, sv); if (now.join() === rec.join()) exact++; else if (so && Math.max(Math.abs(o.x - so.x), Math.abs(o.y - so.y)) <= THIN) far++; }
  check('after a minute, everybody the client knows of exists on the server', missing === 0 && n > 40, `${n} bodies, ${missing} unknown to the server`);
  check('and everything near the player is exactly as the server has it', far === 0, `${exact} of ${n} exact; ${n - exact} farther off wait their turn; ${far} near ones differ`);
  // nobody within reach is missing from the client's copy
  let unseen = 0, near = 0;
  if (so) for (const o of sv.chars) if (o.car < 0 && Math.max(Math.abs(o.x - so.x), Math.abs(o.y - so.y)) < 40) { near++; if (!c.sim!.charMap.has(o.id)) unseen++; }
  check('nobody within 40 blocks is missing from the client\'s copy', unseen === 0 && near > 5, `${near} people near, ${unseen} missing`);
  const ids = c.sim!.chars.map(x => x.id);
  check('no id appears twice in the copy', new Set(ids).size === ids.length && c.sim!.chars.length === c.sim!.charMap.size && c.sim!.cars.length === c.sim!.carMap.size, `${ids.length} people, ${c.sim!.cars.length} vehicles`);
  const p = sv.players[c.seat], q = c.sim!.players[c.seat];
  check('the scoreboard matches', sv.players.every((s, i) => { const o = c.sim!.players[i]; return o.frags === s.frags && o.kills === s.kills && o.deaths === s.deaths && o.char === s.char && o.bot === s.bot; }), `seat ${c.seat}: ${q.kills} kills ${q.deaths} deaths; server ${p.kills}/${p.deaths}`);
  check('the client is in a seat a bot had, under its own name', !sv.players[c.seat].bot && sv.players[c.seat].name === 'P1' && sv.players.filter(x => x.bot).length === 7, sv.players.map(x => x.name).join(' '));
  // helpers the view calls work on a copy that is never stepped
  const own = c.ownChar();
  let threw = '';
  try { if (own) { c.sim!.lockables(own); c.sim!.lockPos(own); c.sim!.candPos(own); } for (const car of c.sim!.cars.slice(0, 5)) { c.sim!.pointInCar(car, car.x, car.y, 0); c.sim!.driverPlayer(car); } c.sim!.score(q); c.sim!.limit(); } catch (e) { threw = String(e); }
  check('the view\'s helpers run on the copy', !threw, threw || 'lockables, lockPos, candPos, pointInCar, driverPlayer, score, limit');
}

// ---- 2. a bad link: 80 ms each way, jitter, 3% lost
{
  const r = rig('saltmarsh');
  const c = r.join({ delay: 5, jitter: 2, loss: 0.03 });
  const served: Ev[] = [];
  const got: Ev[] = [];
  const origDeal = (r.server as any).dealEvents.bind(r.server);
  let recording = true; const tail: Ev[] = [];
  (r.server as any).dealEvents = () => { for (const e of r.server.sim.events) if (e.t === 'kill' || e.t === 'break' || e.t === 'prop' || e.t === 'over') (recording ? served : tail).push(e); origDeal(); };
  let dup = 0, worstIds = 0;
  for (let t = 0; t < 7200; t++) {
    // something has to get broken: a pane of glass and a rail, by hand, a little way in
    if (t === 900) {
      const sv = r.server.sim, w = sv.world;
      let g = -1, e = -1;
      for (let i = 0; i < w.shape.length && (g < 0 || e < 0); i++) { if (g < 0 && w.shape[i] === 20) g = i; if (e < 0 && w.edgeMask[i]) e = i; }
      const at = (i: number) => [i % w.w, Math.floor(i / w.w) % w.h, Math.floor(i / (w.w * w.h))];
      if (g >= 0) { const [x, y, l] = at(g); sv.breakGlass(x, y, l); }
      if (e >= 0) { const [x, y, l] = at(e); sv.breakEdge(x, y, l, Math.log2(w.edgeMask[e] & -w.edgeMask[e])); }
    }
    r.step((_, tt) => walk(tt, 1));
    c.frame(0.5);
    if (c.sim) {
      for (const e of c.sim.events) if (e.t === 'kill' || e.t === 'break' || e.t === 'prop' || e.t === 'over') got.push(e);
      c.sim.events.length = 0;
      if (t % 60 === 0) { const ids = c.sim.chars.map(x => x.id); if (new Set(ids).size !== ids.length) dup++; worstIds = Math.max(worstIds, c.sim.chars.length); }
    }
  }
  // let the tail arrive (what is raised from here on is not waited for)
  recording = false;
  for (let t = 0; t < 120; t++) { r.step(); if (c.sim) { for (const e of c.sim.events) if (e.t === 'kill' || e.t === 'break' || e.t === 'prop' || e.t === 'over') got.push(e); c.sim.events.length = 0; } }
  const key = (e: Ev) => JSON.stringify(e.t === 'prop' ? { t: e.t, id: e.id, st: e.st } : e);
  // everything raised before the wind-down must have arrived; nothing may arrive that was never raised, or arrive twice
  const a = served.map(key), b = got.map(key), all = [...a, ...tail.map(key)];
  let lost = 0, twice = 0;
  const left = [...b];
  for (const k of a) { const i = left.indexOf(k); if (i < 0) lost++; else left.splice(i, 1); }
  const pool = [...all];
  for (const k of b) { const i = pool.indexOf(k); if (i < 0) twice++; else pool.splice(i, 1); }
  check('with 80 ms each way, jitter and 3% loss, every kill and breakage is played exactly once', lost === 0 && twice === 0 && a.length > 10, `${a.length} raised, ${lost} lost, ${twice} repeated`);
  check('no id is ever doubled and nothing is left behind', dup === 0 && worstIds < 140, `most people held at once ${worstIds}; server has ${r.server.sim.chars.length}`);
  check('lost snapshots cost little: the next is worked out against the last one known to have arrived', c.snapsIn > 2000 && r.server.stats.full < 10, `${c.snapsIn} read of 2400 sent, ${c.snapsDropped} out of order, ${r.server.stats.full} sent against nothing`);
  check('the link is measured', c.ping >= 150 && c.ping <= 260 && c.link === 'ok', `ping ${c.ping} ms`);
  // the copy's world took the same damage as the server's
  const hash = (w: { shape: Uint8Array; edgeMask: Uint8Array }) => { let h = 0; for (let i = 0; i < w.shape.length; i++) h = (Math.imul(h, 31) + w.shape[i] * 7 + w.edgeMask[i]) | 0; return h; };
  check('what got broken is broken in the client\'s world too', hash(c.sim!.world) === hash(r.server.sim.world) && r.server.sim.broken.length > 0, `${r.server.sim.broken.length} things broken`);

  // ---- 4. somebody arrives late
  const late = r.join({ delay: 2 }, 'Late');
  for (let t = 0; t < 120; t++) r.step((i, tt) => (i === 0 ? walk(tt, 1) : null));
  check('somebody who joins later is told what is already broken', late.state === 'playing' && hash(late.sim!.world) === hash(r.server.sim.world), `${late.sim ? late.sim.broken.length : 0} things`);
  // (props whose state has just changed may not have been told yet: compare the ones that have stood as they are for half a second)
  const before = r.server.sim.props.map(p => p.st);
  for (let t = 0; t < 30; t++) r.step((i, tt) => (i === 0 ? walk(tt, 1) : null));
  const propsOff = r.server.sim.props.filter((p, i) => p.st === before[i] && before[i] !== late.sim!.props[i].st).length;
  check('and which props are already down', propsOff === 0, `${r.server.sim.props.filter(p => p.st !== 0).length} down on the server, ${propsOff} differ`);
  check('they have their own seat', late.seat !== c.seat && !r.server.sim.players[late.seat].bot && r.server.humans() === 2, `seats ${c.seat} and ${late.seat}`);

  // ---- 5. a client goes quiet, and comes back
  const seat = late.seat, token = late.token, score = r.server.sim.players[seat].kills;
  r.links[1].opts.loss = 1; // the line goes dead
  for (let t = 0; t < 660; t++) r.step((i, tt) => (i === 0 ? walk(tt, 1) : null));
  check('a client that says nothing for 10 s loses its seat to a bot', r.server.sim.players[seat].bot && r.server.humans() === 1, `seat ${seat} is ${r.server.sim.players[seat].name}`);
  const back = r.join({ delay: 2 }, 'Late', token);
  for (let t = 0; t < 60; t++) r.step((i, tt) => (i === 0 ? walk(tt, 1) : null));
  check('coming back with its token, it gets the same seat', back.seat === seat && !r.server.sim.players[seat].bot && r.server.sim.players[seat].kills >= score, `seat ${back.seat}`);

  // ---- 6. everybody leaves
  let empty = false; r.server.onEmpty = () => { empty = true; };
  c.close(); back.close();
  for (let t = 0; t < 1900; t++) r.step();
  check('a match nobody is in for 30 s says so', empty && r.server.humans() === 0, `humans ${r.server.humans()}`);
}

// ---- call-outs: one of the fixed things, said to everybody, not too often
{
  const r = rig('roadtest', { seats: 3 });
  const a = r.join(), b = r.join();
  for (let t = 0; t < 30; t++) r.step();
  const heard: string[] = [];
  const listen = () => { for (const c of [a, b]) if (c.sim) { for (const e of c.sim.events) if (e.t === 'call') heard.push(`${c === a ? 'a' : 'b'} hears ${e.player}:${e.n}`); c.sim.events.length = 0; } };
  a.call(2); a.call(3); a.call(99);
  for (let t = 0; t < 30; t++) { r.step(); listen(); }
  check('a call-out reaches everybody, the caller included; a second straight after and a nonsense one are dropped', heard.sort().join(', ') === `a hears ${a.seat}:2, b hears ${a.seat}:2`, heard.join(', '));
  for (let t = 0; t < 200; t++) { r.step(); listen(); }
  b.call(5);
  for (let t = 0; t < 30; t++) { r.step(); listen(); }
  check('and another can be said three seconds on', heard.includes(`a hears ${b.seat}:5`), heard.join(', '));
  r.server.close();
}

// ---- 3. eight clients on the biggest map players are offered: what it costs
{
  const r = rig('saltmarsh2');
  for (let i = 0; i < 8; i++) r.join({ delay: 3, jitter: 1, loss: 0.01 });
  let ms = 0;
  const T = 60 * 120;
  for (let t = 0; t < T; t++) {
    r.clients.forEach((c, i) => c.step(walk(t, i)));
    for (const l of r.links) l.flush();
    const t0 = performance.now(); r.server.tick(); ms += performance.now() - t0;
    for (const l of r.links) l.step();
  }
  const secs = T / 60;
  const down = r.links.map(l => l.bytesBA / secs), up = r.links.map(l => l.bytesAB / secs);
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  check('eight clients on Saltmarsh: each is sent under 16 kB a second', Math.max(...down) < 16000, `mean ${(mean(down) / 1000).toFixed(1)} kB/s, worst ${(Math.max(...down) / 1000).toFixed(1)}`);
  check('and sends under 2.2 kB a second', Math.max(...up) < 2200, `mean ${(mean(up) / 1000).toFixed(2)} kB/s in ${(r.links[0].msgsAB / secs).toFixed(0)} messages a second`);
  check('the server keeps up with room to spare', ms / T < 4, `${(ms / T).toFixed(3)} ms a tick for the match and eight clients`);
  console.log(`      (server tick ${(ms / T).toFixed(3)} ms; snapshots against nothing ${r.server.stats.full}; inputs repeated for want of a new one ${r.server.stats.starved})`);
}
process.exit(failed ? 1 : 0);
