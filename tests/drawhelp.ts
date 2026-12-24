// Lets the drawing code run without a browser: pictures painted on a canvas come out blank, shapes and colours are the real ones.
const ctx: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (_a: number, _b: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => undefined), set: () => true });
(globalThis as Record<string, unknown>).document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }), createElementNS: () => ({ style: {} }), fonts: { load: async () => [], ready: Promise.resolve() } };

// And remembers, for every piece drawn, which line of code drew it, so that a fault names its own source.
import { Build } from '../src/render/art/shapes';
import { Builder } from '../src/render/worldmesh';
Error.stackTraceLimit = 12;
const SKIP = /shapes\.ts|drawhelp\.ts|node:|flicker/;
const where = () => { const e = new Error(); return () => { const l = (e.stack ?? '').split('\n').slice(1).map(s => /([\w.-]+\.ts):(\d+)/.exec(s)).filter((m): m is RegExpExecArray => !!m && !SKIP.test(m[0])); return l.slice(0, 3).map(m => `${m[1]}:${m[2]}`).filter((v, i, a) => a.indexOf(v) === i).join(' < '); }; };
type Any = Record<string, (...a: unknown[]) => unknown> & { from?: (() => string)[] };
for (const [cls, names] of [[Build, ['add', 'quad']], [Builder, ['quad']]] as const) {
  const P = cls.prototype as unknown as Any;
  for (const n of names) { const was = P[n]; P[n] = function (this: Any, ...a: unknown[]) { (this.from ??= []).push(where()); return was.apply(this, a); }; }
  const out = cls === Build ? 'geometry' : 'mesh', was = P[out];
  P[out] = function (this: Any, ...a: unknown[]) { const g = was.apply(this, a) as { userData: Record<string, unknown>; geometry?: { userData: Record<string, unknown> } }; (g.geometry ?? g).userData.from = this.from?.slice(); return g; };
}
