// Pictures of a map, taken with a Chrome of its own. In one session, as many as are asked for.
//   PORT=5190 OUT=folder node tools/shoot.mjs ason street=play above=48,46,26,0.74,3 walk=@60,40
// `play` is the game's own camera where the player stands; `@x,y` puts the player there first; five numbers are a camera set by hand: x, y, how far off, how far it leans, and the height it looks at. AT: where to start. HUD=1 keeps the display on. `js:...` runs something and says what came of it.
import { mkdirSync, writeFileSync } from 'node:fs'; import { chrome, address, sleep } from './chrome.mjs';
const [map, ...views] = process.argv.slice(2), OUT = process.env.OUT ?? 'shots'; mkdirSync(OUT, { recursive: true });
const c = await chrome({ size: (process.env.SIZE ?? '1500,1100').split(',').map(Number) });
try {
  await c.send('Page.navigate', { url: address(map, process.env.AT) });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await c.js('!!(window.__game && window.__game.state==="play")').catch(() => false)) break; }
  await c.js('window.__game.settings.quality = 2; window.__game.renderer.setQuality(2); 1'); await sleep(+(process.env.WAIT ?? 1500));
  if (!process.env.HUD) await c.js(`{ const s = document.createElement('style'); s.textContent = 'body > *:not(canvas):not(#view) { visibility: hidden !important } #hud, #hud * { visibility: hidden !important }'; document.head.append(s); } 1`);
  const still = async () => { for (let i = 0; i < 60; i++) { await sleep(150); if (!await c.js('window.__game.renderer.world.waiting?.() ?? 0')) break; } await sleep(700); };
  for (const v of views) {
    const k = v.indexOf('='), name = v.slice(0, k), at = v.slice(k + 1);
    if (at.startsWith('js:')) { console.log(name, await c.js(at.slice(3))); continue; }
    if (at === 'play' || at[0] === '@') { await c.js('window.__game.renderer.debugCam = null; 1'); if (at[0] === '@') { await c.js(`window.__game.drop(${at.slice(1)}); 1`); await sleep(900); } }
    else { const [x, y, h, tilt, z] = at.split(',').map(Number); await c.js(`window.__game.renderer.debugCam = { x: ${x}, y: ${y}, h: ${h}, tilt: ${tilt ?? 0}, z: ${z ?? 3} }; 1`); }
    await still(); writeFileSync(`${OUT}/${name}.jpg`, await c.shot());
  }
  console.log(await c.js(`(async()=>{const r=window.__game.renderer,I=r.three.info;let n=0,t0=performance.now();await new Promise(d=>{const f=()=>{if(++n>=60)d();else requestAnimationFrame(f)};requestAnimationFrame(f)});return JSON.stringify({fps:Math.round(60000/(performance.now()-t0)),calls:I.render.calls,triangles:I.render.triangles})})()`));
  if (c.log.length) console.log('ERRORS', [...new Set(c.log)].slice(0, 5).join('\n'));
} finally { c.close(); }
process.exit(0);
