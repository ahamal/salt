// The trial of a hosted match server: connect some clients over real WebSockets, play with
// scripted hands, and report whether the match keeps time.
//   npx tsx tools/cftrial.ts <http base> [clients] [seconds] [map]
//   npx tsx tools/cftrial.ts http://localhost:8788 2 60
// Works against the Cloudflare Worker (wrangler dev or deployed) and against server/node.ts.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { NetClient } from '../src/net/client';
import { wsConn } from '../src/net/transport';
import { emptyInput, Input } from '../src/sim/defs';

const [base = 'http://localhost:8788', nS = '2', secsS = '60', mapWant = 'saltmarsh'] = process.argv.slice(2);
const N = Number(nS), secs = Number(secsS);
const hands = (t: number, k: number): Input => { const i = emptyInput(); const a = t * 0.017 + k * 1.3; i.mx = Math.cos(a); i.my = Math.sin(a * 2); i.sprint = (t >> 8) % 2 === 0; i.jump = (t + k * 31) % 140 < 3; i.fire = ((t >> 6) + k) % 3 === 0; return i; };

const q = await (await fetch(`${base}/api/quick?map=${mapWant}`)).json() as { code: string; map: string; error?: string };
if (!q.code) { console.error('no match:', q.error); process.exit(1); }
console.log(`match ${q.code} on ${q.map} at ${base}`);
const r = RECIPES.find(x => x.id === q.map)!;
const bytes = encodeMap(r.title, r.build());
const clients: NetClient[] = [];
for (let i = 0; i < N; i++) {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws/${q.code}`);
  const cl = new NetClient(wsConn(ws as unknown as WebSocket), decodeMap(bytes), { name: `Trial${i + 1}`, token: "", steerAssist: true, autoTarget: false, reticle: false });
  cl.clock = () => performance.now();
  clients.push(cl);
}
// each client's clock: sixty ticks a second, at the pace the client asks for
let t = 0, owed = 0, last = performance.now();
const t0 = performance.now();
let tick0 = -1, tick0At = 0, gaps: number[] = [], lastSnaps = 0, lastSnapAt = performance.now();
const timer = setInterval(() => {
  const now = performance.now(); owed += (now - last) * 60 / 1000 * clients[0].pace; last = now;
  if (owed > 6) owed = 6;
  while (owed >= 1) { owed -= 1; t++; clients.forEach((c, i) => c.step(hands(t, i))); }
  const c = clients[0];
  if (c.sim && tick0 < 0 && c.snapsIn > 20) { tick0 = c.sim.tick; tick0At = now; }
  if (c.snapsIn !== lastSnaps) { gaps.push(now - lastSnapAt); lastSnapAt = now; lastSnaps = c.snapsIn; }
  if (now - t0 > secs * 1000) finish();
}, 4);

async function finish() {
  clearInterval(timer);
  const c = clients[0], now = performance.now();
  const span = (now - tick0At) / 1000;
  gaps.sort((a, b) => a - b);
  console.log(`  states      ${clients.map(x => `${x.state}/${x.link}${x.refused ? " refused " + x.refused : ""}`).join(" ")}`);
  if (c.sim && tick0 >= 0) console.log(`  server      ${((c.sim.tick - tick0) / span).toFixed(2)} ticks a second over ${span.toFixed(0)} s (60 is on time)`);
  console.log(`  snapshots   ${(c.snapsIn / ((now - t0) / 1000)).toFixed(1)} a second; gap between them median ${gaps[gaps.length >> 1]?.toFixed(0)} ms, 99th percentile ${gaps[Math.floor(gaps.length * 0.99)]?.toFixed(0)} ms, worst ${gaps[gaps.length - 1]?.toFixed(0)} ms`);
  console.log(`  ping        ${clients.map(x => x.ping).join(', ')} ms; prediction error mean ${(c.errSum / Math.max(1, c.errN)).toFixed(4)} block`);
  try { console.log('  the match   ' + JSON.stringify(await (await fetch(`${base}/api/where/${q.code}`)).json())); } catch { /* not every host says */ }
  for (const x of clients) x.close();
  setTimeout(() => process.exit(0), 300);
}
