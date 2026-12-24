// A dedicated server anyone can run: many matches in one Node process.
//   npx tsx server/node.ts [--port 8787] [--maps saltmarsh2] [--delay 0] [--loss 0]
// It serves the same addresses as the Cloudflare Worker (server/worker.ts), so the game does
// not know the difference: GET /api/quick, POST /api/create, GET /api/list, and a WebSocket
// at /ws/<code>. --delay (ms each way) and --loss (percent) make the link bad on purpose, to
// feel what a poor connection does.
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { RECIPES } from '../maps/index';
import { OFFERED } from '../maps/offered';
import { encodeMap, decodeMap } from '../src/map/format';
import { MatchServer, MatchSettings } from '../src/net/server';
import { LobbyList, makeCode, validCode, cleanSettings } from '../src/net/lobby';
import type { Conn } from '../src/net/transport';

const arg = (name: string, dflt: string) => { const i = process.argv.indexOf('--' + name); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt; };
const PORT = Number(arg('port', '8787')), DELAY = Number(arg('delay', '0')), LOSS = Number(arg('loss', '0')) / 100;
const MAPS = arg('maps', OFFERED.join(',')).split(',').filter(id => RECIPES.some(r => r.id === id));
if (!MAPS.length) { console.error('no known maps asked for'); process.exit(2); }

// Each match plays on its own copy of the map (matches break glass and rails), decoded from bytes built once.
// (Named as tools/compile-maps.ts names them, so the checksum is the one the game has.)
const bytes = new Map<string, Uint8Array>();
for (const id of MAPS) { const r = RECIPES.find(x => x.id === id)!; const t0 = Date.now(); bytes.set(id, encodeMap(r.title, r.build())); console.log(`map ${id} built in ${Date.now() - t0} ms`); }

interface Match { server: MatchServer; settings: MatchSettings; open: boolean }
const matches = new Map<string, Match>();
const lobby = new LobbyList();
const nowS = () => Date.now() / 1000;

function open(code: string, settings: MatchSettings, isOpen: boolean): Match {
  const server = new MatchServer(decodeMap(bytes.get(settings.map)!), settings, (Math.random() * 2 ** 31) | 0);
  const m: Match = { server, settings, open: isOpen };
  const say = () => lobby.report({ code, map: settings.map, mode: server.settings.mode, humans: server.humans(), seats: settings.seats, open: isOpen }, nowS());
  server.onCount = say;
  server.onEmpty = () => { server.close(); matches.delete(code); lobby.report({ code, map: settings.map, mode: settings.mode, humans: -1, seats: 0, open: isOpen }, nowS()); console.log(`match ${code} closed (empty); ${matches.size} running`); };
  matches.set(code, m); say();
  console.log(`match ${code} opened on ${settings.map} (${settings.mode}, ${isOpen ? 'open' : 'private'}); ${matches.size} running`);
  return m;
}
function newCode(): string { for (;;) { const c = makeCode(Math.random); if (!matches.has(c)) return c; } }

const http = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const json = (code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }); res.end(JSON.stringify(body)); };
  if (req.method === 'OPTIONS') return json(204, {});
  if (url.pathname === '/api/list') return json(200, lobby.summary(nowS()));
  if (url.pathname === '/api/quick') {
    const want = url.searchParams.get('map') ?? undefined, mode = url.searchParams.get('mode') ?? undefined;
    const prefer = url.searchParams.get('prefer') ?? undefined;
    const found = lobby.quick(nowS(), want && MAPS.includes(want) ? want : undefined, mode, prefer);
    if (found) return json(200, { code: found.code, map: found.map });
    if (matches.size >= 200) return json(503, { error: 'The servers are full. Try again in a minute.' });
    const settings = cleanSettings({ map: want ?? prefer, mode }, MAPS, true);
    const code = newCode(); open(code, settings, true);
    return json(200, { code, map: settings.map });
  }
  if (url.pathname === '/api/create' && req.method === 'POST') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      if (matches.size >= 200) return json(503, { error: 'The servers are full. Try again in a minute.' });
      let s: any = {}; try { s = JSON.parse(body || '{}'); } catch { /* defaults */ }
      const settings = cleanSettings(s, MAPS, false);
      const code = newCode(); open(code, settings, false);
      json(200, { code, map: settings.map });
    });
    return;
  }
  if (url.pathname.startsWith('/api/where/')) { const m = matches.get(url.pathname.slice(11)); return m ? json(200, { map: m.settings.map }) : json(404, { error: 'No such match.' }); }
  json(404, { error: 'not found' });
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
http.on('upgrade', (req, sock, head) => {
  const m = /^\/ws\/([a-z0-9]+)$/.exec(new URL(req.url ?? '/', 'http://x').pathname);
  const match = m && validCode(m[1]) ? matches.get(m[1]) : undefined;
  if (!match) { sock.write('HTTP/1.1 404 Not Found\r\n\r\n'); sock.destroy(); return; }
  wss.handleUpgrade(req, sock, head, ws => match.server.connect(conn(ws)));
});

/** A socket as the match server sees it, with the link made worse on request. */
function conn(ws: WebSocket): Conn {
  let n = 0, since = Date.now();
  const late = (f: () => void) => { if (LOSS && Math.random() < LOSS) return; if (DELAY) setTimeout(f, DELAY); else f(); };
  const c: Conn = {
    send: b => late(() => { if (ws.readyState === ws.OPEN) ws.send(b); }),
    close: code => { try { ws.close(code); } catch { /* closed */ } },
    onMessage: () => {}, onClose: () => {},
  };
  ws.on('message', (data: Buffer, isBinary: boolean) => {
    if (!isBinary) return;
    // more than 90 messages a second is not a game client
    const t = Date.now(); if (t - since > 1000) { since = t; n = 0; } if (++n > 90) { ws.close(1008); return; }
    const b = new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice();
    late(() => c.onMessage(b));
  });
  ws.on('close', () => c.onClose());
  ws.on('error', () => c.onClose());
  return c;
}

// one clock for every match: sixty ticks a second, catching up by at most four at a time
let owed = 0, last = performance.now();
setInterval(() => {
  const t = performance.now(); owed += (t - last) * 60 / 1000; last = t;
  if (owed > 4) owed = 4;
  while (owed >= 1) { owed -= 1; for (const m of matches.values()) m.server.tick(); }
}, 8);

http.listen(PORT, () => console.log(`Salt City server on port ${PORT}: maps ${MAPS.join(', ')}${DELAY ? `, ${DELAY} ms delay each way` : ''}${LOSS ? `, ${LOSS * 100}% loss` : ''}`));
