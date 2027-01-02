// How smoothly a real match runs at spots of a map, at full quality, with bots, people and traffic about: frames a second, the slowest frames, what is drawn.
//   PORT=5190 node tools/fps.mjs amaravati 405,333 345,358 ...
import { chrome, sleep } from './chrome.mjs';
const [map, ...at] = process.argv.slice(2), c = await chrome({ size: [1500, 950] });
try {
  await c.send('Page.navigate', { url: `http://localhost:${process.env.PORT ?? 5190}/?flavor=kathmandu&map=${map}&at=${at[0]}` });
  for (let i = 0; i < 150; i++) { await sleep(200); if (await c.js('!!(window.__game && window.__game.state==="play")').catch(() => false)) break; }
  await c.js('window.__game.settings.quality = 2; window.__game.renderer.setQuality(2); 1');
  for (const p of at) {
    await c.js(`window.__game.drop(${p});1`); await sleep(6000);
    console.log(p, await c.js(`(async()=>{const g=window.__game,r=g.renderer,d=[];let last=performance.now();await new Promise(ok=>{const f=()=>{const t=performance.now();d.push(t-last);last=t;if(d.length>=240)ok();else requestAnimationFrame(f)};requestAnimationFrame(f)});d.shift();const s=[...d].sort((a,b)=>a-b),I=r.three.info.render;return 'fps '+Math.round(1000*d.length/d.reduce((a,b)=>a+b,0))+', slowest in a hundred '+s[Math.floor(s.length*.99)].toFixed(0)+' ms, '+I.calls+' calls, '+Math.round(I.triangles/1000)+'k triangles, '+g.sim.chars.length+' people, '+g.sim.cars.length+' cars'})()`));
  }
  if (c.log.length) console.log('ERRORS', [...new Set(c.log)].slice(0, 5).join('\n'));
} finally { c.close(); }
process.exit(0);
