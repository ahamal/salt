// A Chrome of its own, out of sight and with a fresh profile, for the tools that look at the game (look.mjs, prof.mjs). PORT says which page server (5183 is the owner's own).
import { spawn } from 'node:child_process'; import { tmpdir } from 'node:os'; import { mkdtempSync, rmSync } from 'node:fs'; import WebSocket from 'ws';
export const PORT = process.env.PORT ?? 5183, sleep = ms => new Promise(r => setTimeout(r, ms));
/** The address of a map to look round, starting at x,y. */
export const address = (map, at, more = '') => `http://localhost:${PORT}/?flavor=kathmandu&map=${map}&view=1${at ? `&at=${at}` : ''}${more}`;
/** Run in the page before anything of its own: holds the forward key from the start, and notes when the player first moves with all that is in sight drawn. */
const PROBE = `(()=>{const t={};window.__walk=t;let p=null;const key=k=>window.dispatchEvent(new KeyboardEvent(k,{code:'KeyW',key:'w',bubbles:true}));
  const f=()=>{const g=window.__game;if(g&&g.sim&&!t.walk){const c=g.sim.humanChar&&g.sim.humanChar();if(c&&g.state==='play'){key('keydown');if(!p)p=[c.x,c.y];else if(Math.hypot(c.x-p[0],c.y-p[1])>0.15){t.moved??=performance.now();if(!(g.renderer.world.waiting?.())){t.walk=performance.now();key('keyup');}}}}requestAnimationFrame(f)};requestAnimationFrame(f)})()`;
export async function chrome({ probe = false, size = [1500, 1100] } = {}) {
  const dir = mkdtempSync(tmpdir() + '/chrome-'), port = 9333 + Math.floor(Math.random() * 2000);
  const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=${size}`, '--hide-scrollbars', '--mute-audio', '--no-first-run', '--use-angle=metal', '--enable-precise-memory-info', 'about:blank'], { stdio: 'ignore' });
  const close = () => { p.kill(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true }); } catch {} }, 500); };
  try {
    let t; for (let i = 0; i < 60 && !t; i++) { await sleep(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
    const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 1 << 29 }); await new Promise(r => ws.on('open', r)); let id = 0; const wait = new Map(), log = [];
    ws.on('message', m => { const d = JSON.parse(m); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') log.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') log.push(d.params.args.map(a => a.value ?? a.description).join(' ')); });
    const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result?.value; };
    await send('Runtime.enable'); await send('Page.enable'); if (probe) await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
    return { send, js, log, close, dir, shot: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64') };
  } catch (e) { close(); throw e; }
}
