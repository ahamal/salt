// Runs the test suites (every tests/*.test.ts, or just the ones named) a few at a time, each in
// its own process, and prints one line per suite with the failures under it.
//   npm test                 all of them
//   npm test -- cars people  just these
import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const want = process.argv.slice(2);
const all = readdirSync(dir).filter(f => f.endsWith('.test.ts')).map(f => f.slice(0, -'.test.ts'.length)).sort();
const unknown = want.filter(w => !all.includes(w));
if (unknown.length) { console.error(`no such suite: ${unknown.join(', ')} (there are: ${all.join(', ')})`); process.exit(2); }
const suites = want.length ? want : all;
const width = Math.max(...suites.map(s => s.length));

function runOne(name: string): Promise<{ name: string; ok: boolean; out: string; secs: number }> {
  const t0 = Date.now();
  return new Promise(resolve => {
    const p = spawn(process.execPath, ['--import', 'tsx', join(dir, `${name}.test.ts`)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (out += d));
    p.on('close', code => resolve({ name, ok: code === 0, out, secs: (Date.now() - t0) / 1000 }));
  });
}

const queue = [...suites];
const results: Awaited<ReturnType<typeof runOne>>[] = [];
const workers = Math.max(1, Math.min(suites.length, Math.floor(cpus().length / 2)));
await Promise.all(Array.from({ length: workers }, async () => {
  for (let s = queue.shift(); s; s = queue.shift()) {
    const r = await runOne(s);
    results.push(r);
    const fails = r.out.split('\n').filter(l => l.startsWith('FAIL'));
    console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name.padEnd(width)}  ${r.secs.toFixed(0).padStart(4)} s${r.ok ? '' : '\n' + (fails.length ? fails : r.out.trim().split('\n').slice(-12)).map(l => '        ' + l).join('\n')}`);
  }
}));
const bad = results.filter(r => !r.ok);
console.log(bad.length ? `\n${bad.length} of ${results.length} suites failed: ${bad.map(r => r.name).join(', ')}` : `\nall ${results.length} suites passed`);
process.exit(bad.length ? 1 : 0);
