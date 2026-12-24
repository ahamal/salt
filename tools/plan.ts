// The city's plan (maps/kathmandu.json) from the command line: what the owner has changed in the map editor since it was last looked at, what is wrong with the layout, and changes made to it safely.
//   npx tsx tools/plan.ts news                what changed since the last look, open notes, what is picked in the editor, and faults
//   npx tsx tools/plan.ts check               the faults alone
//   npx tsx tools/plan.ts apply ops.json "why" [--ok id,id]   change it: { "set": [shapes], "del": [ids], "size": [w, h] }, any of them left out. A shape set by hand or locked is refused unless named after --ok
//   npx tsx tools/plan.ts watch               say so whenever the owner stops editing and has asked for that in the editor
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, appendFileSync, renameSync, unlinkSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { changes, writePlan, called, type Plan, type PlanShape } from '../src/map/plan';
import { checkPlan } from '../src/map/plancheck';

const at = (p: string) => fileURLToPath(new URL(`../maps/${p}`, import.meta.url));
export const FILE = at('kathmandu.json'), OLD = at('kathmandu-history/');
export interface Ops { set?: PlanShape[]; del?: string[]; /** A new size for the whole map. */ size?: [number, number] }
export const revOf = (text: string) => createHash('sha1').update(text).digest('hex').slice(0, 12);
export function readPlan(): { plan: Plan; rev: string } { const text = readFileSync(FILE, 'utf8'); return { plan: JSON.parse(text), rev: revOf(text) }; }
const stamp = () => { const d = new Date(), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`; };
/** The older versions, newest first. */
export const versions = () => (existsSync(OLD) ? readdirSync(OLD).filter(n => /^\d{4}-.*\.json$/.test(n)).sort().reverse() : []);
/**
 * Change the file, and leave a copy of how it was: before every change of Claude's, and one at most every three minutes of the owner's own. All the reading and
 * writing is done at one go, so that two who change different shapes at once both keep their work.
 */
export function applyOps(ops: Ops, by: 'you' | 'claude', why = ''): { was: string; rev: string; said: string[] } {
  mkdirSync(OLD, { recursive: true });
  const { plan, rev: before } = readPlan(), was = plan.shapes, list = was.slice(), del = new Set(ops.del ?? []);
  for (const s of ops.set ?? []) { const i = list.findIndex(o => o.id === s.id); if (i >= 0) list[i] = s; else list.push(s); }
  const now = list.filter(s => !del.has(s.id)), said = changes(was, now).map(c => c.text), v = versions();
  if (by === 'claude' || !v.length || Date.now() - statSync(OLD + v[0]).mtimeMs > 180_000) { writeFileSync(`${OLD}${stamp()} before ${by === 'claude' ? 'Claude' : 'you'}.json`, writePlan(plan)); for (const n of versions().slice(400)) unlinkSync(OLD + n); }
  const text = writePlan({ ...plan, size: ops.size ?? plan.size, shapes: now }); writeFileSync(FILE + '.new', text); renameSync(FILE + '.new', FILE);
  if (said.length) appendFileSync(OLD + 'log.txt', `${stamp()} ${by}${why ? ` (${why})` : ''}: ${said.join('; ')}\n`);
  return { was: before, rev: revOf(text), said };
}

const LISTEN = OLD + 'listening';
/** Whether somebody is listening for the editor's asking (watch, below). */
export const listening = () => existsSync(LISTEN) && Date.now() - statSync(LISTEN).mtimeMs < 15_000;
const seen = () => (existsSync(OLD + 'seen.json') ? (JSON.parse(readFileSync(OLD + 'seen.json', 'utf8')) as Plan) : null), see = () => { mkdirSync(OLD, { recursive: true }); writeFileSync(OLD + 'seen.json', readFileSync(FILE)); };
function faults(plan: Plan) { const { faults: f, sums } = checkPlan(plan); console.log(`\n${f.length ? 'Faults' : 'No faults'}: ${sums.land} blocks laid out, ${Math.round((sums.road / Math.max(1, sums.land)) * 100)}% of it road, ${sums.places} named places`); for (const q of f) console.log(`  ${q.how === 'wrong' ? 'WRONG' : 'look '} ${q.text} [${q.x.toFixed(1)}, ${q.y.toFixed(1)}] ${q.ids.join(' ')}`); }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [, , what, ...rest] = process.argv, { plan } = readPlan();
  if (what === 'news') {
    const old = seen(), diff = old ? changes(old.shapes, plan.shapes) : [];
    console.log(old ? (diff.length ? 'Changed since the last look:' : 'Nothing changed since the last look.') : 'First look.'); for (const d of diff) console.log(`  ${d.text}  [${d.ids.join(' ')}]`);
    const notes = plan.shapes.filter(s => s.kind === 'note' && !s.done); if (notes.length) { console.log('\nOpen notes:'); for (const n of notes) console.log(`  ${n.id} by ${n.by ?? 'you'} at ${n.x}, ${n.y}: ${n.text}`); }
    if (existsSync(OLD + 'now.json')) { const now = JSON.parse(readFileSync(OLD + 'now.json', 'utf8')) as { picked: string[]; x: number; y: number; at: string }; console.log(`\nIn the editor (${now.at}): looking at ${now.x}, ${now.y}; picked: ${now.picked.map(id => plan.shapes.find(s => s.id === id)).filter(s => !!s).map(s => `${called(s, plan.shapes)} [${s.id}]`).join(', ') || 'nothing'}`); }
    faults(plan); see();
  } else if (what === 'check') faults(plan);
  else if (what === 'apply') {
    const ops = JSON.parse(readFileSync(rest[0], 'utf8')) as Ops, ok = new Set((rest[rest.indexOf('--ok') + 1] ?? '').split(',')), all = rest.includes('--ok'), shut = [...(ops.set ?? []).map(s => s.id), ...(ops.del ?? [])].map(id => plan.shapes.find(s => s.id === id)).filter((s): s is PlanShape => !!s && !!(s.mine || s.lock) && !(all && ok.has(s.id)));
    if (shut.length) { console.error('Not done. These are the owner\'s own work; ask first:'); for (const s of shut) console.error(`  ${s.id} ${called(s, plan.shapes)}${s.lock ? ' (locked)' : ''}`); process.exit(1); }
    const fresh = !!seen() && changes(seen()!.shapes, plan.shapes).length > 0; if (fresh) console.log('(The owner has changed things since the last look: run news.)');
    const r = applyOps(ops, 'claude', rest[1]?.startsWith('--') ? '' : rest[1]); for (const s of r.said) console.log(`  ${s}`); if (!fresh) see(); faults(readPlan().plan);
  } else if (what === 'watch') {
    mkdirSync(OLD, { recursive: true }); const ASK = OLD + 'ask.txt'; let last = existsSync(ASK) ? statSync(ASK).mtimeMs : 0;
    setInterval(() => { writeFileSync(LISTEN, ''); const t = existsSync(ASK) ? statSync(ASK).mtimeMs : 0; if (t > last) { last = t; console.log(`The owner has stopped editing: ${readFileSync(ASK, 'utf8')}. Look with: npx tsx tools/plan.ts news`); } }, 3000);
  } else { console.error('news, check, apply or watch'); process.exit(2); }
}
