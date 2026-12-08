// Playing with friends with the match on one person's computer. The host's page runs the
// match in a Web Worker (hostworker.ts) and friends connect to it directly over WebRTC; a
// small relay on the site (the Signal object in server/worker.ts) only introduces them.
//
// Each friend has two channels to the host: one that loses nothing and keeps order, for the
// few messages that must arrive (hello, welcome, the lobby), and one that never waits for a
// lost message, for inputs and snapshots, which is what keeps it quick. The protocol was
// built to survive loss on the second (see docs/NETCODE.md).
import type { Conn } from './transport';
import type { MatchSettings } from './server';
import { C_INPUT, C_PING, S_SNAP, S_PONG } from './protocol';

const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] };
const fast = (b: Uint8Array) => b[0] === C_INPUT || b[0] === C_PING || b[0] === S_SNAP || b[0] === S_PONG;

/** Wait until every route this side can offer has been found (or two and a half seconds have passed), so the offer can go in one message. */
function gathered(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(res => {
    const t = setTimeout(res, 2500);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}

/** Two data channels as one connection. */
function channelConn(pc: RTCPeerConnection, sure: RTCDataChannel, quick: RTCDataChannel): Conn {
  let closed = false;
  const c: Conn = {
    send: b => { const ch = fast(b) ? quick : sure; if (ch.readyState === 'open') { try { ch.send(b as unknown as ArrayBuffer); } catch { /* the channel is full or closing: this one is lost */ } } },
    close: () => { if (closed) return; closed = true; try { pc.close(); } catch { /* closed */ } },
    onMessage: () => {}, onClose: () => {},
  };
  const gone = () => { if (closed) return; closed = true; c.onClose(); try { pc.close(); } catch { /* closed */ } };
  for (const ch of [sure, quick]) {
    ch.binaryType = 'arraybuffer';
    ch.onmessage = e => { if (e.data instanceof ArrayBuffer) c.onMessage(new Uint8Array(e.data)); };
    ch.onclose = gone;
  }
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') gone(); });
  return c;
}

export interface Hosted { /** The host's own connection to their match. */ conn: Conn; /** Friends connected right now. */ peers(): number; close(): void }

/**
 * Host a match here. `sigUrl` is the relay's address for this match (with the host's key in
 * it); friends who open the match's link are introduced through it and then talk directly.
 */
export function hostMatch(map: ArrayBuffer, settings: MatchSettings, sigUrl: string, onProblem: (text: string) => void): Promise<Hosted> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./hostworker.ts', import.meta.url), { type: 'module' });
    const local = new Map<number, Conn>();       // connections as this page holds them, by number
    const pcs = new Map<number, RTCPeerConnection>();
    let nextId = 1, sig: WebSocket | null = null, closed = false;
    const toWorker = (id: number): Conn => {
      const c: Conn = {
        send: b => { const copy = b.slice(); worker.postMessage({ t: 'msg', id, bytes: copy }, [copy.buffer]); },
        close: () => { if (local.delete(id)) worker.postMessage({ t: 'gone', id }); },
        onMessage: () => {}, onClose: () => {},
      };
      local.set(id, c);
      worker.postMessage({ t: 'conn', id });
      return c;
    };
    worker.onmessage = e => {
      const m = e.data as { t: string; id?: number; bytes?: Uint8Array };
      if (m.t === 'ready') {
        const own = toWorker(0);
        connectRelay();
        resolve({ conn: own, peers: () => pcs.size, close });
      } else if (m.t === 'msg') local.get(m.id!)?.onMessage(m.bytes!);
      else if (m.t === 'close') { const c = local.get(m.id!); if (c) { local.delete(m.id!); c.onClose(); } }
    };
    worker.onerror = e => { reject(new Error(e.message || 'The match could not be started here.')); };
    worker.postMessage({ t: 'open', map, settings, seed: (Math.random() * 2 ** 31) | 0 }, [map]);

    function connectRelay() {
      if (closed) return;
      sig = new WebSocket(sigUrl);
      sig.onmessage = e => { let m: any; try { m = JSON.parse(String(e.data)); } catch { return; } void onSignal(m); };
      // the relay is only needed for introductions: if it drops, people already here play on, and it is tried again
      sig.onclose = () => { if (!closed) setTimeout(connectRelay, 3000); };
      sig.onerror = () => onProblem('The link to the introductions relay dropped. People already in the match are not affected.');
    }
    async function onSignal(m: { t: string; id: number; sdp?: string }) {
      if (m.t === 'peer') {
        // somebody has opened the link: offer them a connection
        const pc = new RTCPeerConnection(ICE);
        pcs.set(m.id, pc);
        const sure = pc.createDataChannel('sure', { ordered: true });
        const quick = pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 });
        const viaWorker = toWorker(nextId++);
        const ch = channelConn(pc, sure, quick);
        ch.onMessage = b => viaWorker.send(b);
        viaWorker.onMessage = b => ch.send(b);
        ch.onClose = () => { pcs.delete(m.id); viaWorker.close(); };
        viaWorker.onClose = () => { pcs.delete(m.id); ch.close(); };
        await pc.setLocalDescription(await pc.createOffer());
        await gathered(pc);
        sig?.send(JSON.stringify({ t: 'offer', to: m.id, sdp: pc.localDescription!.sdp }));
      } else if (m.t === 'answer') {
        const pc = pcs.get(m.id);
        if (pc && m.sdp) await pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
      } else if (m.t === 'gone') {
        const pc = pcs.get(m.id);
        if (pc && pc.connectionState !== 'connected') { pcs.delete(m.id); pc.close(); }
      }
    }
    function close() {
      if (closed) return; closed = true;
      worker.postMessage({ t: 'stop' });
      for (const pc of pcs.values()) pc.close();
      try { sig?.close(); } catch { /* closed */ }
      setTimeout(() => worker.terminate(), 200);
    }
  });
}

/** Join a match hosted in somebody's browser: be introduced through the relay, then connect to them directly. */
export function joinPeer(sigUrl: string): Promise<Conn> {
  return new Promise((resolve, reject) => {
    const sig = new WebSocket(sigUrl);
    const pc = new RTCPeerConnection(ICE);
    let sure: RTCDataChannel | null = null, quick: RTCDataChannel | null = null, done = false;
    const fail = (why: string) => { if (done) return; done = true; try { sig.close(); pc.close(); } catch { /* closed */ } reject(new Error(why)); };
    const timer = setTimeout(() => fail('Could not connect to the host. Their network or yours may not allow direct connections.'), 20000);
    pc.ondatachannel = e => {
      if (e.channel.label === 'sure') sure = e.channel; else quick = e.channel;
      if (!sure || !quick) return;
      const s = sure, q = quick;
      const ready = () => {
        if (done || s.readyState !== 'open' || q.readyState !== 'open') return;
        done = true; clearTimeout(timer);
        try { sig.close(); } catch { /* closed */ }
        resolve(channelConn(pc, s, q));
      };
      s.onopen = ready; q.onopen = ready; ready();
    };
    sig.onmessage = async e => {
      let m: any; try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.t === 'offer' && m.sdp) {
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc);
        sig.send(JSON.stringify({ t: 'answer', sdp: pc.localDescription!.sdp }));
      } else if (m.t === 'nohost') fail('The host is not there. The match may have ended.');
    };
    sig.onerror = () => fail('Could not reach the introductions relay.');
    sig.onclose = () => { if (!done) setTimeout(() => fail('The host did not answer.'), 8000); };
  });
}
