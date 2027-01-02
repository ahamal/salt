// Nothing in the project is hidden: whatever is not in the game and not on the dev page should not be here at all.
// It fails on code no page reaches, on anything exported or written as a method that nothing uses, on a map that is not on the
// list, and on a file among the documents that no document shows.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, normalize, dirname } from 'node:path';
import { RECIPES } from '../maps/index';
import { OFFERED } from '../maps/offered';

let fails = 0;
const check = (name: string, bad: string[]) => { console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${name}`); for (const b of bad) console.log(`FAIL      ${b}`); if (bad.length) fails++; };
const walk = (dir: string): string[] => readdirSync(dir).filter(n => n !== '.DS_Store').flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = ['src', 'maps', 'server', 'tools', 'tests'].flatMap(walk).filter(f => f.endsWith('.ts')), text = new Map(files.map(f => [f, readFileSync(f, 'utf8')]));
/** The code without its comments: a name in a comment is not a use of it. */
const code = new Map([...text].map(([f, s]) => [f, s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')]));

// ---- code that neither the game, its servers nor the dev pages reach
const imports = (f: string) => [...text.get(f)!.matchAll(/(?:from|import|new URL)\s*\(?\s*'(\.[^']+)'/g)].map(m => normalize(join(dirname(f), m[1]))).map(p => (p.endsWith('.ts') ? p : p + '.ts')).filter(p => text.has(p));
const reached = new Set<string>(), todo = ['src/main.ts', 'server/worker.ts', 'server/node.ts', 'src/dev/dev.ts', 'src/lab/lab.ts', 'src/viewer/viewer.ts', ...files.filter(f => f.startsWith('tools/'))];
while (todo.length) { const f = todo.pop()!; if (!reached.has(f)) { reached.add(f); todo.push(...imports(f)); } }
check('every file of code is part of the game, its servers, a tool or a dev page', files.filter(f => !reached.has(f) && !f.startsWith('tests/') && !f.endsWith('.d.ts')));

// ---- names that nothing uses. (A Worker's classes and their methods are called by Cloudflare; the console's switches are on the dev page; a test may ask a client for its own character.)
const OUTSIDE = new Set(['MatchRoom', 'Lobby', 'Signal', 'fetch', 'webSocketMessage', 'webSocketClose', 'alarm', 'advance', 'zcheck', 'ownChar']);
const own = files.filter(f => !f.startsWith('tests/')), words = new Map<string, number>();
for (const f of own) for (const m of code.get(f)!.matchAll(/[A-Za-z_$][\w$]*/g)) words.set(m[0], (words.get(m[0]) ?? 0) + 1);
const unused: string[] = [];
for (const f of own.filter(q => !q.startsWith('tools/'))) {
  const s = code.get(f)!, names = new Set<string>();
  for (const m of s.matchAll(/^export (?:async )?(?:function|class|interface|type|enum) (\w+)/gm)) names.add(m[1]);
  for (const m of s.matchAll(/^export const ([^;]*)/gm)) for (const n of m[1].matchAll(/(?:^|,\s*)(\w+)(?::[^=,]+)?\s*=/g)) names.add(n[1]);
  for (const m of s.matchAll(/^  (?:private |static |async |get )*([A-Za-z_]\w*)\([^\n]*\{/gm)) if (!/^(constructor|if|for|while|switch|function|catch|return)$/.test(m[1])) names.add(m[1]);
  for (const n of names) if ((words.get(n) ?? 0) <= 1 && !OUTSIDE.has(n)) unused.push(`${f}: ${n}`);
}
check('nothing is exported, or written as a method, that nothing uses', unused);

// ---- maps
check('every map file is on the list, and so on the dev page', readdirSync('maps').filter(n => /^[a-z0-9]+\.ts$/.test(n) && !['index.ts', 'list.ts', 'offered.ts'].includes(n) && !RECIPES.some(r => r.id === n.slice(0, -3))));
check('every map players are offered exists', OFFERED.filter(id => !RECIPES.some(r => r.id === id)));
if (existsSync('public/maps')) check('no compiled map is left over from one that is gone', readdirSync('public/maps').filter(n => n.endsWith('.map') && !RECIPES.some(r => r.id === n.slice(0, -4))));

// ---- documents: the dev page lists every .md; anything else must be a picture one of them shows
const docs = walk('docs'), shown = new Set(docs.filter(f => f.endsWith('.md')).flatMap(f => [...readFileSync(f, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)].map(m => normalize(join(dirname(f), decodeURI(m[1]))))));
check('every file among the documents is a document, or a picture that one shows', docs.filter(f => !f.endsWith('.md') && !shown.has(f)));

// ---- tests and tools say what they are, since that is what the dev page shows of them
check('every test and tool opens by saying what it does', files.filter(f => (/^tests\/.*\.test\.ts$/.test(f) || f.startsWith('tools/')) && !text.get(f)!.startsWith('// ')));

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
