// A match server and some clients over in-memory links, to measure what online play costs.
//   npx tsx tools/netsoak.ts [map] [clients] [ms each way] [loss %] [seconds]
// The clients are hands on a script (run in a figure of eight, sprint, jump, shoot), not bots
// that think; everybody else in the match is the server's bots.
import { rig } from '../tests/nethelp';
import { emptyInput, Input } from '../src/sim/defs';

const [mapId = 'kathmandu', nS = '8', msS = '60', lossS = '2', secsS = '180'] = process.argv.slice(2);
const N = Number(nS), delay = Math.round(Number(msS) * 60 / 1000), loss = Number(lossS) / 100, secs = Number(secsS);
const hands = (t: number, k: number): Input => { const i = emptyInput(); const a = t * 0.017 + k * 1.3; i.mx = Math.cos(a); i.my = Math.sin(a * 2); i.sprint = (t >> 8) % 2 === 0; i.jump = (t + k * 31) % 140 < 3; i.fire = ((t >> 6) + k) % 3 === 0; i.roll = (t + k * 17) % 420 > 416; return i; };

const r = rig(mapId);
for (let i = 0; i < N; i++) r.join({ delay, jitter: delay ? Math.max(1, delay >> 2) : 0, loss });
const times: number[] = [];
for (let t = 0; t < secs * 60; t++) {
  r.clients.forEach((c, i) => c.step(hands(t, i)));
  for (const l of r.links) l.flush();
  const t0 = performance.now(); r.server.tick(); times.push(performance.now() - t0);
  for (const l of r.links) l.step();
  if (t % 3 === 0) for (const c of r.clients) c.frame(0.5);
}
times.sort((a, b) => a - b);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const down = r.links.map(l => l.bytesBA / secs), up = r.links.map(l => l.bytesAB / secs);
const st = r.server.stats;
console.log(`${mapId}, ${N} clients, ${msS} ms each way, ${lossS}% loss, ${secs} s`);
console.log(`  server      ${mean(times).toFixed(3)} ms a tick (99th percentile ${times[Math.floor(times.length * 0.99)].toFixed(2)}, worst ${times[times.length - 1].toFixed(1)})`);
console.log(`  down        ${(mean(down) / 1000).toFixed(1)} kB/s a client (worst ${(Math.max(...down) / 1000).toFixed(1)})`);
console.log(`  up          ${(mean(up) / 1000).toFixed(2)} kB/s a client in ${(r.links[0].msgsAB / secs).toFixed(0)} messages a second`);
console.log(`  snapshots   ${st.snaps} sent, ${st.full} against nothing; mean ${(st.bytes / st.snaps).toFixed(0)} bytes`);
console.log(`  by part     own ${(st.own / st.bytes * 100).toFixed(0)}%  scores ${(st.players / st.bytes * 100).toFixed(0)}%  people ${(st.chars / st.bytes * 100).toFixed(0)}%  vehicles ${(st.cars / st.bytes * 100).toFixed(0)}%  shots, fire, pickups, props ${(st.rest / st.bytes * 100).toFixed(0)}%  events ${(st.events / st.bytes * 100).toFixed(0)}%`);
console.log(`  inputs      repeated for want of a new one ${st.starved} times (${(st.starved / (secs * 60 * N) * 100).toFixed(2)}% of ticks)`);
console.log(`  prediction  mean error ${mean(r.clients.map(c => c.errSum / Math.max(1, c.errN))).toFixed(4)} block, worst ${Math.max(...r.clients.map(c => c.errMax)).toFixed(2)}; ping measured ${Math.round(mean(r.clients.map(c => c.ping)))} ms`);
