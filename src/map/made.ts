// What a thing that is built was made from: a file and every file it reads, as one number, so that it is only built again when something in it has changed. For the map builder and what it keeps (tools/compile-maps.ts, marks.ts).
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url)), sha = (s: string) => createHash('sha1').update(s).digest('hex');
const known = new Map<string, { hash: string; uses: string[] }>();
function file(p: string) {
  let k = known.get(p); if (k) return k; const text = readFileSync(p, 'utf8'); known.set(p, k = { hash: sha(text), uses: [] });
  if (p.endsWith('.ts')) for (const m of text.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) { if (/import type [^;]*$/.test(text.slice(text.lastIndexOf('\n', m.index) + 1, m.index))) continue; const q = resolve(dirname(p), m[1]), f = [q, `${q}.ts`].find(x => /\.(ts|json)$/.test(x) && existsSync(x)); if (f) k.uses.push(f); }
  return k;
}
export function madeFrom(roots: string[]): string { const seen = new Set<string>(), go = (p: string) => { if (seen.has(p)) return; seen.add(p); for (const u of file(p).uses) go(u); }; roots.forEach(r => go(join(ROOT, r))); return sha([...seen].sort().map(p => p.slice(ROOT.length) + file(p).hash).join('\n')).slice(0, 16); }
