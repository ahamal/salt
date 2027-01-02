// How long from opening the page until one can walk, with everything in sight drawn; and, with PROF=1, where that time goes.
//   PORT=5190 node tools/prof.mjs ason 48,46 [thamel 67,68 ...]      N=3 takes the middle one of three
import { chrome, address, sleep } from './chrome.mjs';
const a = process.argv.slice(2), N = +(process.env.N ?? 1);
for (let i = 0; i < a.length; i += 2) {
  const times = [], more = [];
  for (let k = 0; k < N; k++) {
    const c = await chrome({ probe: true });
    try {
      if (process.env.PROF) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 1000 }); await c.send('Profiler.start'); }
      await c.send('Page.navigate', { url: address(a[i], a[i + 1]) });
      let w; for (let q = 0; q < 600; q++) { await sleep(100); w = await c.js('JSON.stringify(window.__walk ?? {})').catch(() => '{}'); if (JSON.parse(w).walk) break; }
      w = JSON.parse(w); times.push(w.walk ?? Infinity); more.push(w);
      if (process.env.PROF) {
        const p = (await c.send('Profiler.stop')).result.profile, M = new Map(p.nodes.map(n => [n.id, n])), par = new Map(); for (const n of p.nodes) for (const d of n.children ?? []) par.set(d, n.id); const self = {}, tot = {};
        const nm = n => n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop().split('?')[0]; p.samples.forEach((s, k2) => { const dt = p.timeDeltas[k2] / 1000; const o = nm(M.get(s)); self[o] = (self[o] ?? 0) + dt; const seen = new Set(); for (let j = s; j; j = par.get(j)) { const q = nm(M.get(j)); if (!seen.has(q)) { seen.add(q); tot[q] = (tot[q] ?? 0) + dt; } } });
        const top = (o, n) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n).map(([q, v]) => Math.round(v) + ' ' + q).join(' | ');
        console.log('SELF  ' + top(self, 16) + '\nTOTAL ' + top(tot, 46));
      }
      if (k === N - 1) { const mem = await c.js(`(()=>{const e=performance.getEntriesByType('resource'),m=performance.memory;return e.length+' files; page memory '+Math.round(m.usedJSHeapSize/1e6)+' MB, with its buffers '+Math.round(m.totalJSHeapSize/1e6)})()`); console.log(mem); if (c.log.length) console.log('ERRORS', [...new Set(c.log)].slice(0, 5).join('\n')); }
    } finally { c.close(); }
  }
  const s = [...times].sort((x, y) => x - y)[N >> 1]; console.log(`${a[i]}: walking after ${(s / 1000).toFixed(2)} s`, N > 1 ? times.map(t => (t / 1000).toFixed(2)).join(' ') : `(moved at ${((more[0].moved ?? 0) / 1000).toFixed(2)})`);
}
process.exit(0);
