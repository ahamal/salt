// A connection, as the match server and the client see one: bytes go in, bytes come out, and
// it can close. WebSockets, WebRTC data channels, a Web Worker's messages and the in-memory
// pair used by the tests all fit behind this, and nothing above it knows which it has.
export interface Conn {
  send(bytes: Uint8Array): void;
  close(code?: number): void;
  /** Set by whoever holds the connection. */
  onMessage: (bytes: Uint8Array) => void;
  onClose: () => void;
}

/** A browser or Node WebSocket as a Conn. Messages sent before it opens wait for it. */
export function wsConn(ws: WebSocket): Conn {
  const wait: Uint8Array[] = [];
  const c: Conn = {
    send(b) { if (ws.readyState === 1) ws.send(b as unknown as ArrayBuffer); else if (ws.readyState === 0) wait.push(b); },
    close(code) { try { ws.close(code); } catch { /* already closed */ } },
    onMessage: () => {}, onClose: () => {},
  };
  ws.binaryType = 'arraybuffer';
  ws.addEventListener('open', () => { for (const b of wait) ws.send(b as unknown as ArrayBuffer); wait.length = 0; });
  ws.addEventListener('message', e => { if (e.data instanceof ArrayBuffer) c.onMessage(new Uint8Array(e.data)); });
  ws.addEventListener('close', () => c.onClose());
  ws.addEventListener('error', () => c.onClose());
  return c;
}
