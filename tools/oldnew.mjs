// An old drawing beside what the city has of it, from the same side and height: PORT=5190 OUT=folder node tools/oldnew.mjs area:x,y:X,Y:far:name ...   (x,y: the spot in the area, in its own blocks; X,Y: the spot in the city, from Ason)
import { mkdirSync, writeFileSync } from 'node:fs'; import { chrome, address, sleep, PORT } from './chrome.mjs';
const OUT = process.env.OUT ?? 'shots', TILT = 0.8; mkdirSync(OUT, { recursive: true });
for (const a of process.argv.slice(2)) {
  const [area, f, t, far, name] = a.split(':'), [x, y] = f.split(',').map(Number), [X, Y] = t.split(',').map(Number), c = await chrome({ size: [900, 620] });
  try {
    await c.send('Page.navigate', { url: `http://localhost:${PORT}/places.html?place=${area}` }); for (let i = 0; i < 80; i++) { await sleep(300); if (await c.js('!!window.cam').catch(() => false)) break; }
    await c.js(`Object.assign(window.cam, { x: ${x}, y: ${y}, far: ${far}, round: 0, down: ${90 - (TILT * 180) / Math.PI}, up: 2 }); document.querySelectorAll('#bar,#stats,select').forEach(e => e.style.display = 'none'); 1`); await sleep(1800); writeFileSync(`${OUT}/${name}-old.jpg`, await c.shot());
    await c.send('Page.navigate', { url: address('amaravati', `${X + 405},${Y + 330}`) }); for (let i = 0; i < 100; i++) { await sleep(300); if (await c.js('!!(window.__game && window.__game.state==="play")').catch(() => false)) break; }
    await c.js(`window.__game.renderer.debugCam = { x: ${X + 405}, y: ${Y + 330}, h: ${far}, tilt: ${TILT}, z: 2 }; { const s = document.createElement('style'); s.textContent = 'body > *:not(canvas):not(#view) { visibility: hidden !important } #hud, #hud * { visibility: hidden !important }'; document.head.append(s); } 1`); await sleep(1200); for (let i = 0; i < 60; i++) { await sleep(150); if (!await c.js('window.__game.renderer.world.waiting?.() ?? 0')) break; } await sleep(600); writeFileSync(`${OUT}/${name}-new.jpg`, await c.shot());
  } finally { c.close(); }
}
process.exit(0);
