// Two connections joined in memory, with the faults of a real link on request: delay,
// jitter, loss, and messages overtaking each other. Time is a tick counter the owner
// advances, never the clock, so a test run with a seed plays out the same every time.
import type { Conn } from '../src/net/transport';
import { Rng } from '../src/sim/rng';

export interface LinkOpts { /** Ticks (1/60 s) each way. */ delay?: number; /** Extra ticks, 0..jitter, per message. */ jitter?: number; /** Chance a message is lost. */ loss?: number; seed?: number }

export class Link {
  a: Conn; b: Conn;
  now = 0;
  /** Bytes and messages carried each way, for measuring. */
  bytesAB = 0; bytesBA = 0; msgsAB = 0; msgsBA = 0;
  private q: { at: number; to: Conn; bytes: Uint8Array }[] = [];
  private rng: Rng;
  private open = true;
  constructor(public opts: LinkOpts = {}) {
    this.rng = new Rng(opts.seed ?? 1);
    const mk = (other: () => Conn, ab: boolean): Conn => ({
      send: bytes => {
        if (!this.open) return;
        if (ab) { this.bytesAB += bytes.length; this.msgsAB++; } else { this.bytesBA += bytes.length; this.msgsBA++; }
        if (this.opts.loss && this.rng.next() < this.opts.loss) return;
        const at = this.now + (this.opts.delay ?? 0) + (this.opts.jitter ? this.rng.next() * this.opts.jitter : 0);
        this.q.push({ at, to: other(), bytes: bytes.slice() });
      },
      close: () => { if (!this.open) return; this.open = false; this.q.length = 0; this.a.onClose(); this.b.onClose(); },
      onMessage: () => {}, onClose: () => {},
    });
    this.a = mk(() => this.b, true);
    this.b = mk(() => this.a, false);
  }
  /** Advance one tick and hand over whatever has arrived. (With jitter, later messages can arrive first: that is the point.) */
  step() { this.now++; this.flush(); }
  /** Hand over what is due without moving the clock on (for a message sent and answered within one tick). */
  flush() {
    if (!this.q.length) return;
    const due = this.q.filter(m => m.at <= this.now);
    if (!due.length) return;
    this.q = this.q.filter(m => m.at > this.now);
    due.sort((x, y) => x.at - y.at);
    for (const m of due) if (this.open) m.to.onMessage(m.bytes);
  }
}
