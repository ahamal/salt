// Goes across a map along a line at the speed of a fast car, and says how long the longest stop was, where, and how much memory the page and its workers took.
//   PORT=5190 node tools/drive.mjs widetest 525,120 525,780 [x,y ...]      V=14 blocks a second
import { execSync } from 'node:child_process'; import { chrome, address, sleep } from './chrome.mjs';
const [map, ...pts] = process.argv.slice(2), P = pts.map(p => p.split(',').map(Number)), V = +(process.env.V ?? 14), c = await chrome();
try {
  await c.send('Page.navigate', { url: address(map, pts[0]) }); for (let i = 0; i < 200; i++) { await sleep(200); if (await c.js('!!(window.__game && window.__game.state==="play")').catch(() => false)) break; } await sleep(3000);
  if (process.env.PROF) { await c.send('Profiler.enable'); await c.send('Profiler.start'); }
  const r = JSON.parse(await c.js(`(async()=>{const g=window.__game,P=${JSON.stringify(P)},V=${V},me=g.sim.humanChar();g.settings.quality=2;let k=0,t=0,last=performance.now(),all=[],blank=0,n=0;
    await new Promise(done=>{const f=()=>{const now=performance.now(),d=now-last;last=now;n++;const a=P[k],b=P[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);t+=Math.min(d,50)/1000*V;const u=Math.min(1,t/L);me.x=me.px=a[0]+(b[0]-a[0])*u;me.y=me.py=a[1]+(b[1]-a[1])*u;me.vx=(b[0]-a[0])/L*V;me.vy=(b[1]-a[1])/L*V;me.h=Math.atan2(me.vy,me.vx);g.renderer.cam.yaw=me.h;g.renderer.cam.h=20;all.push([d,Math.round(me.x),Math.round(me.y)]);if(g.renderer.world.waiting())blank++;if(u>=1){k++;t=0;if(k>=P.length-1)return done()}requestAnimationFrame(f)};requestAnimationFrame(f)});
    all.shift();const s=all.map(a=>a[0]).sort((a,b)=>a-b),w=[...all].sort((a,b)=>b[0]-a[0]);return JSON.stringify({frames:n,median:s[s.length>>1].toFixed(1),p99:s[Math.floor(s.length*.99)].toFixed(1),over50:all.filter(a=>a[0]>50).length,worst:w.slice(0,8).map(a=>a[0].toFixed(0)+'ms at '+a[1]+','+a[2]),shareNotReady:(blank/n).toFixed(3),heap:Math.round(performance.memory.usedJSHeapSize/1e6)})})()`));
  console.log(map, JSON.stringify(r, null, 1));
  if (process.env.PROF) { const p = (await c.send('Profiler.stop')).result.profile, M = new Map(p.nodes.map(n => [n.id, n])), par = new Map(); for (const n of p.nodes) for (const d of n.children ?? []) par.set(d, n.id); const tot = {}; p.samples.forEach((s, i) => { const seen = new Set(); for (let j = s; j; j = par.get(j)) { const n = M.get(j), q = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop().split('?')[0]; if (!seen.has(q)) { seen.add(q); tot[q] = (tot[q] ?? 0) + p.timeDeltas[i] / 1000; } } }); console.log(Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([q, v]) => Math.round(v) + ' ' + q).join(' | ')); }
  // (the page's own process, workers and all, as the system counts it)
  const ps = execSync(`ps -axo pid,rss,command | grep -- "--user-data-dir=${c.dir}" | grep -v grep`).toString().trim().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).map(m => ({ rss: +m[2] / 1000, kind: /--type=(\w+-?\w*)/.exec(m[3])?.[1] ?? 'browser' })); console.log('memory, MB:', ps.filter(p => ['renderer', 'gpu-process'].includes(p.kind)).map(p => `${p.kind} ${Math.round(p.rss)}`).join(', '));
  if (c.log.length) console.log('ERRORS', [...new Set(c.log)].slice(0, 4).join('\n'));
} finally { c.close(); }
process.exit(0);
