// The plan the map editor works on: every kind of shape builds, shapes laid across one another never share a face, the checks find what is planted for them, a change is said in words, and the city's own plan can be played.
import { readFileSync } from 'node:fs';
import { allParts, buildPlan, changes, floors, writePlan, Floor, type Plan, type PlanShape } from '../src/map/plan';
import { checkPlan } from '../src/map/plancheck';
import { validateMap } from '../src/map/format';
import { TOP_FLAT } from '../src/sim/world';

let fails = 0;
const check = (name: string, ok: boolean, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` ${more}`}`); if (!ok) fails++; };
let n = 0; const S = (kind: PlanShape['kind'], x: number, y: number, w: number, h: number, more: Partial<PlanShape> = {}): PlanShape => ({ id: `t${n++}`, kind, x, y, w, h, ...more });
const ring = () => [S('road', 8, 8, 84, 4, { dir: 0 }), S('road', 8, 88, 84, 4, { dir: 0 }), S('road', 8, 8, 4, 84, { dir: 1 }), S('road', 88, 8, 4, 84, { dir: 1 })];
const starts = () => Array.from({ length: 8 }, (_, i) => S('start', 30 + i * 4, 80, 0, 0)), plan = (...shapes: PlanShape[]): Plan => ({ name: 'Test', size: [100, 100], shapes });

// ---- one of everything
const every = plan(...ring(), ...starts(), S('square', 20, 20, 30, 20), S('lane', 50, 30, 20, 3), S('grass', 20, 60, 10, 10), S('water', 60, 60, 10, 10, { turn: 45 }), S('building', 20, 44, 10, 5, { turn: 30, high: 4 }), S('building', 40, 44, 10, 10, { pts: [[0, 0], [1, 0], [1, 1], [0.6, 1], [0.6, 0.4], [0, 0.4]] }), S('temple', 30, 26, 6, 6, { turn: 15 }), S('temple', 40, 26, 6, 6, { open: true, steps: 0 }), S('stairs', 60, 20, 4, 1.5, { dir: 0, high: 3 }), S('building', 64, 18, 6, 6), S('tree', 25, 65, 0, 0), S('car', 50, 13.5, 0, 0), S('note', 5, 5, 0, 0, { text: 'hello' }), S('place', 20, 20, 30, 20, { name: 'Here', fight: true }));
const built = buildPlan(every), errs = validateMap(built); check('a plan with every kind of shape can be played', !errs.length, errs.join('; ')); check('and nothing is wrong with it', !checkPlan(every).faults.some(f => f.how === 'wrong'), checkPlan(every).faults.map(f => f.text).join('; '));
const w = built.world; check('a turned house is solid where it stands', w.surface(25, 46.5, 17) === 7, String(w.surface(25, 46.5, 17))); check('an outline with a bite out of it is open in the bite', w.surface(42, 52, 17) === 3 && w.surface(48, 52, 17) === 6);
check('the file reads back as it was written', JSON.stringify(JSON.parse(writePlan(every))) === JSON.stringify(every));

// ---- shapes laid across one another
let seed = 7; const rnd = (k: number) => { seed = (seed * 16807) % 2147483647; return Math.floor((seed / 2147483647) * k); }, heap = Array.from({ length: 250 }, () => S('building', rnd(120) / 2, rnd(120) / 2, 2 + rnd(12) / 2, 2 + rnd(12) / 2, { high: 2 + rnd(3) })), ps = allParts(heap); let bad = 0;
for (let i = 0; i < ps.length; i++) for (let j = 0; j < i; j++) { const a = ps[i].part, b = ps[j].part; if ((a.top ?? TOP_FLAT) !== TOP_FLAT) continue; const lap = (p: number[], q: number[]) => Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)); if (lap(a.px, b.px) > 0.05 && lap(a.py, b.py) > 0.05 && Math.abs(a.z1 - b.z1) < 0.01) bad++; }
check('no two shapes that overlap have their tops in one plane', bad === 0, `${bad} do`);

// ---- what the checks are for
const finds = (what: string, p: Plan, re: RegExp) => check(`it finds ${what}`, checkPlan(p).faults.some(f => re.test(f.text)), checkPlan(p).faults.map(f => f.text).join('; '));
finds('a road that stops at nothing', plan(...ring(), S('road', 40, 40, 30, 4, { dir: 0 })), /stops at nothing/); finds('a building in the road', plan(...ring(), S('building', 40, 7, 5, 5)), /in the road/);
finds('ground nobody can walk to', plan(...ring(), S('building', 30, 30, 12, 2), S('building', 30, 40, 12, 2), S('building', 30, 30, 2, 12), S('building', 40, 30, 2, 12)), /shut in/); finds('a gap too narrow to use', plan(...ring(), S('building', 30, 30, 6, 6), S('building', 36.5, 30, 6, 6)), /gap between/);
finds('a place with one way in', plan(...ring(), S('building', 30, 30, 20, 2), S('building', 30, 48, 20, 2), S('building', 30, 30, 2, 20), S('building', 48, 30, 2, 8), S('building', 48, 41, 2, 9), S('place', 32, 32, 16, 16, { name: 'Den', fight: true })), /Den has one way in/);
check('a road lies over a square, and a square over grass', (() => { const f = floors(plan(S('road', 10, 10, 30, 4, { dir: 0 }), S('grass', 10, 5, 20, 20), S('square', 12, 5, 5, 20))); return f.use[11 * 100 + 13] === Floor.Road && f.use[20 * 100 + 13] === Floor.Walk && f.use[20 * 100 + 25] === Floor.Grass; })());

// ---- saying what changed
const house = S('building', 10, 10, 8, 6, { name: 'Kumari Ghar' }), told = (b: PlanShape[]) => changes([house], b).map(c => c.text).join('; ');
check('a move is told', told([{ ...house, x: 13 }]) === 'Kumari Ghar moved 3 east', told([{ ...house, x: 13 }])); check('and a height, and a deletion', told([{ ...house, high: 4 }]).includes('height') && told([]) === 'Kumari Ghar deleted'); check('and nothing when nothing did', told([{ ...house }]) === '');

// ---- the city itself. (What is only against a rule is for its owner to weigh; what is broken is not.)
const city = JSON.parse(readFileSync('maps/kathmandu.json', 'utf8')) as Plan, ids = new Set(city.shapes.map(s => s.id)); check('every shape in the city has a number of its own', ids.size === city.shapes.length);
const wrong = checkPlan(city).faults.filter(f => f.how === 'wrong'); check('nothing in the city is broken', !wrong.length, wrong.map(f => f.text).join('; '));
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
