// A match hosted in the browser: the match server, running in a Web Worker so that it keeps
// time when the host looks at another tab. The page hands it connections by number and
// passes their bytes through; the worker knows nothing of WebRTC.
//   in:  { t: 'open', map: ArrayBuffer, settings, seed }   make the match and start the clock
//        { t: 'conn', id }                                 somebody has connected
//        { t: 'msg', id, bytes }  { t: 'gone', id }        their bytes; they have gone
//        { t: 'stop' }
//   out: { t: 'ready' }  { t: 'msg', id, bytes }  { t: 'close', id }  { t: 'count', humans }  { t: 'empty' }
import { decodeMap } from '../map/format';
import { MatchServer, MatchSettings } from './server';
import type { Conn } from './transport';

const post = (m: unknown, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, transfer);
let server: MatchServer | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
const conns = new Map<number, Conn>();

self.onmessage = (e: MessageEvent) => {
  const m = e.data as { t: string; id?: number; bytes?: Uint8Array; map?: ArrayBuffer; settings?: MatchSettings; seed?: number };
  if (m.t === 'open' && !server) {
    server = new MatchServer(decodeMap(new Uint8Array(m.map!)), m.settings!, m.seed! | 0);
    server.onCount = humans => post({ t: 'count', humans });
    server.onEmpty = () => post({ t: 'empty' });
    // sixty ticks a second by the clock, catching up by at most four at a time
    let owed = 0, last = performance.now();
    timer = setInterval(() => {
      const now = performance.now(); owed += (now - last) * 60 / 1000; last = now;
      if (owed > 4) owed = 4;
      while (owed >= 1) { owed -= 1; server!.tick(); }
    }, 8);
    post({ t: 'ready' });
  } else if (m.t === 'conn' && server) {
    const id = m.id!;
    const c: Conn = { send: b => { const copy = b.slice(); post({ t: 'msg', id, bytes: copy }, [copy.buffer]); }, close: () => { if (conns.delete(id)) post({ t: 'close', id }); }, onMessage: () => {}, onClose: () => {} };
    conns.set(id, c);
    server.connect(c);
  } else if (m.t === 'msg') conns.get(m.id!)?.onMessage(m.bytes!);
  else if (m.t === 'gone') { const c = conns.get(m.id!); if (c) { conns.delete(m.id!); c.onClose(); } }
  else if (m.t === 'stop') { if (timer) clearInterval(timer); server?.close(); server = null; }
};
