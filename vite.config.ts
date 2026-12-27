// The page server, in development. Besides serving the pages it lays out Kathmandu for the map viewer (map.html), and builds the map when Play is pressed there.
// None of this is in the game that is deployed.
import { defineConfig, type Plugin } from 'vite';
import { execFile } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), DESCRIBED = /maps\/kathmandu\.|src\/map\/(town|outline|plan|groundplan)\.ts$/;
const city: Plugin = {
  name: 'city', apply: 'serve',
  configureServer(server) {
    let kept: string | null = null;
    server.watcher.add(join(root, 'maps')); server.watcher.on('change', path => { if (DESCRIBED.test(path)) { kept = null; server.ws.send({ type: 'custom', event: 'city' }); } });
    server.middlewares.use('/__city', (req, res) => {
      const send = (v: string, code = 200) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(v); };
      if ((req.url ?? '/').startsWith('/build')) {
        // (a page of some other site cannot send this header, so none can set this machine to work)
        if (req.method !== 'POST' || req.headers['x-city'] !== '1') return send('{"error":"not allowed"}', 403);
        execFile('npx', ['tsx', 'tools/compile-maps.ts', 'kathmandu'], { cwd: root }, (_, out, err) => send(JSON.stringify({ ok: out.includes('checksum'), err: err.split('\n').find(l => /Error/.test(l)) ?? 'see the server\'s own words' }))); return;
      }
      if (kept) return send(kept);
      // (laid out by itself, not in this process: it takes a few seconds, and a mistake in the description is then only an answer)
      execFile('npx', ['tsx', 'tools/city.ts', '--plan'], { cwd: root, maxBuffer: 1 << 28 }, (e, out, err) => (e ? send(JSON.stringify({ error: err.split('\n').find(l => /Error/.test(l)) ?? 'the city could not be laid out' })) : send((kept = out))));
    });
  },
};
export default defineConfig({ plugins: [city] });
