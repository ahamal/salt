// The page server, in development. Besides serving the pages it keeps the map editor's work: it writes maps/kathmandu.json as shapes are changed, tells
// the editor when somebody else changes the file, and builds the map when Play is pressed. None of this is in the game that is deployed.
import { defineConfig, type Plugin } from 'vite';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { applyOps, readPlan, versions, listening, FILE, OLD, type Ops } from './tools/plan';

const plans: Plugin = {
  name: 'plans', apply: 'serve',
  configureServer(server) {
    let ask: NodeJS.Timeout | undefined, rev = '';
    const tell = () => { try { const r = readPlan().rev; if (r !== rev) { rev = r; server.ws.send({ type: 'custom', event: 'plan', data: { rev } }); } } catch { /* half written: the next change will tell */ } };
    server.watcher.add(FILE); server.watcher.on('all', (_, path) => { if (path === FILE) tell(); });
    server.middlewares.use('/__plan', (req, res) => {
      const path = decodeURIComponent((req.url ?? '/').split('?')[0]), send = (v: unknown, code = 200) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(v)); };
      const go = (body: string) => {
        try {
          if (path === '/') return send({ ...readPlan(), listening: listening() });
          if (path === '/versions') return send(versions());
          if (path.startsWith('/versions/')) { const n = path.slice(10); return versions().includes(n) ? send(JSON.parse(readFileSync(OLD + n, 'utf8'))) : send({ error: 'no such version' }, 404); }
          // (a page of some other site cannot send this header, so none can write here)
          if (req.method !== 'POST' || req.headers['x-plan'] !== '1') return send({ error: 'not allowed' }, 403);
          if (path === '/save') {
            const { ops, watch } = JSON.parse(body) as { ops: Ops; watch: boolean }, r = applyOps(ops, 'you'); send({ was: r.was, rev: r.rev }); tell();
            clearTimeout(ask); if (watch) ask = setTimeout(() => writeFileSync(OLD + 'ask.txt', new Date().toLocaleTimeString()), 60_000); return;
          }
          if (path === '/now') { mkdirSync(OLD, { recursive: true }); writeFileSync(OLD + 'now.json', body); return send({ listening: listening() }); }
          if (path === '/play') { execFile('npx', ['tsx', 'tools/compile-maps.ts', 'kathmandu'], { cwd: server.config.root }, (_, out, err) => { const bad = out.split('\n').filter(l => l.includes('ERROR')).map(l => l.replace(/^\s*ERROR /, '')); send({ ok: out.includes('checksum'), bad, err: out.includes('checksum') ? '' : err.split('\n').find(l => /Error/.test(l)) ?? 'the map could not be built' }); }); return; }
          send({ error: 'no such thing' }, 404);
        } catch (e) { send({ error: String((e as Error).message) }, 500); }
      };
      if (req.method === 'POST') { let b = ''; req.on('data', d => (b += d)); req.on('end', () => go(b)); } else go('');
    });
  },
};
export default defineConfig({ plugins: [plans], server: { watch: { ignored: ['**/maps/kathmandu-history/**'] } } });
