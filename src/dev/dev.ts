// The dev page (dev.html): everything there is in the project, in one place. If a thing is not here and not in the game, it should
// not be in the project (tests/nothidden.test.ts holds us to that). Nothing on it is typed in here: maps come from
// the compiler's index, modes, vehicles and buildings from the game's own lists, and documents from the docs folder itself, so
// it cannot fall behind them. It is served in development only; the build does not include it.
import '@fontsource/barlow-condensed/700.css';
import { MODES } from '../sim/data/modes';
import { CARS } from '../sim/data/vehicles';
import { SAMPLES } from '../render/sample';
import { UNBUILT, UNBUILT_NAMES, STYLES } from '../render/art/buildings';
import { PLACES } from '../render/art/places';
import type { MapStatus } from '../map/recipe';
import { markdown, esc } from './markdown';
import { FLAVORS, flavorUrl } from '../flavor';
import { todoPage, todoSum } from './todo';

interface MapEntry { id: string; title: string; players: [number, number]; hidden: boolean; status: MapStatus; about: string; size: [number, number, number] }
const main = document.querySelector('main')!, nav = document.querySelector('nav')!, find = document.querySelector('input')!;
const maps: MapEntry[] = await (await fetch('/maps/index.json')).json();

// ---- the documents: what each is follows from the folder it is in
const files = import.meta.glob<string>('/docs/**/*.md', { query: '?raw', import: 'default' });
const docs = await Promise.all(Object.entries(files).map(async ([path, load]) => {
  const text = (await load()).replace(/<!--[\s\S]*?-->/g, ''), title = /^#\s+(.+)$/m.exec(text)?.[1] ?? path.split('/').pop()!, archived = /^> \*\*Archived[^*]*\*\*\s*(.*)$/m.exec(text)?.[1];
  const first = archived ?? text.split(/\n\s*\n/).map(p => p.trim()).find(p => p && !/^[#|>`\-*\d]/.test(p)) ?? '';
  const plain = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').replace(/\s+/g, ' ');
  return { path: path.slice(1), text, title, about: plain.length > 170 ? plain.slice(0, 167).replace(/\s\S*$/, '') + '…' : plain };
}));
const TODO = docs.find(d => d.path === 'docs/TODO.md')!;
const inFolder = (dir: string) => docs.filter(d => d.path.startsWith(dir)), guides = docs.filter(d => d.path.split('/').length === 2);

// ---- the tests and the tools: what each does is the comment it opens with
const code = async (found: Record<string, () => Promise<string>>) => Promise.all(Object.entries(found).map(async ([path, load]) => {
  const lines = (await load()).split('\n'), top = lines.slice(0, lines.findIndex(l => !l.startsWith('//'))).map(l => l.slice(2).trim()).join(' ');
  return { name: path.split('/').pop()!.replace(/(\.test)?\.ts$/, ''), about: top.split(/\s*npx tsx /)[0].replace(/^(.{40,}?[.:?]) .*$/, '$1') };
}));
const tests = await code(import.meta.glob<string>('/tests/*.test.ts', { query: '?raw', import: 'default' })), tools = await code(import.meta.glob<string>('/tools/*.ts', { query: '?raw', import: 'default' }));

const row = (name: string, about: string, links: [string, string][], tag = '') =>
  `<div class="row"><div><b>${esc(name)}</b>${tag}</div><div class="about">${esc(about)}</div><div class="go">${links.map(([t, u]) => `<a href="${esc(u)}">${t}</a>`).join('')}</div></div>`;
const chips = (names: string[]) => `<div class="chips">${names.map(n => `<span>${esc(n)}</span>`).join('')}</div>`;
const docRow = (d: (typeof docs)[number]) => row(d.title.replace(/^Salt City: /, ''), d.about, [['Read', '#' + encodeURI(d.path)]]);
const group = (title: string, note: string, rows: string[], cls = '') => rows.length ? `<div class="group"><h3 class="${cls}">${title}<small>${note}</small></h3><div class="rows">${rows.join('')}</div></div>` : '';
const section = (id: string, title: string, about: string, body: string) => `<section id="${id}"><h2>${title}</h2><p>${about}</p>${body}</section>`;

const STATUS: [MapStatus, string, string][] = [
  ['current', 'Current', 'part of the game being made'], ['workshop', 'Workshop', 'where things are tried and tested'], ['archive', 'Archive', 'still opens; the layout is no longer worked on'], ['test', 'Automatic tests', 'plain courses the tests run on; nothing to judge here'],
];
function home() {
  const mapRows = (s: MapStatus) => maps.filter(m => m.status === s).map(m => row(m.title, `${m.about} ${m.size[0]} × ${m.size[1]} blocks.`,
    [['Look round', `/?map=${m.id}&view=1`], ['Play', `/?map=${m.id}`]], m.hidden ? '' : '<span class="tag current">offered to players</span>'));
  main.innerHTML =
    section('open', 'Open', 'The game, and the pages beside it.', `<div class="rows">${[
      row('To do', todoSum(TODO.text), [['Open', '#todo']]),
      ...FLAVORS.map((f, i) => row(f.name, i ? `The same game showing its other city: ${f.about}. As it is on this computer.` : 'The game, as it is on this computer.', [['Open', flavorUrl(location.origin + '/', f).toString()]])),
      row('The live site', 'What players see. It changes only when it is deployed.', [['Open', 'https://salt.ashween.com/']]),
      row('The map of Kathmandu', 'The whole city from above and in 3D, with its names, distances and coordinates; and play from any spot.', [['Open', '/map.html'], ['How it is made', '#docs/archive/KATHMANDU.md']]),
      row('The art lab', "The game's artwork on its own: people, vehicles, buildings, effects.", [['Open', '/lab.html']]),
    ].join('')}</div>`) +
    section('maps', 'Maps', 'Every map runs on the same game. "Look round" opens it with quiet bots, no traffic and no police.',
      STATUS.map(([s, t, n]) => group(t, maps.some(m => m.status === s) ? n : '', mapRows(s), s) || `<div class="group"><h3 class="${s}">${t}<small>${n}; none yet</small></h3></div>`).join('')) +
    section('docs', 'Documents', 'The guides are kept up to date. Everything else is background.',
      group('Guides', 'start here', guides.map(docRow), 'current') + group('Appendices to level design', '', inFolder('docs/level/').map(docRow), 'current') +
      group('Archive', 'old plans and finished work', inFolder('docs/archive/').map(docRow), 'archive') + group('Research', 'studies of other games', inFolder('docs/research/').map(docRow), 'archive')) +
    section('modes', 'Game modes', 'Chosen on the home screen, on any map.', `<div class="rows">${Object.values(MODES).map(m => row(m.name, m.info, [])).join('')}</div>`) +
    section('vehicles', `Vehicles (${CARS.length})`, 'All of them stand in the <a href="/lab.html?go=Car%20park">lab\'s car park</a>; Kathmandu\'s own stand in <a href="/lab.html?go=Kathmandu%20vehicles">Kathmandu</a>.', `<div class="chips">${CARS.map(c => `<span>${esc(c.name)}</span>`).join('')}</div>`) +
    section('buildings', `Buildings (${SAMPLES.length})`, 'Drawn by the game itself, and shown in the lab.', group('Kathmandu', '<a href="/lab.html?go=Straight%20houses">see them</a>, with the <a href="/lab.html?go=Angled%20houses">angled houses</a>, the <a href="/lab.html?go=Temple%20and%20stupa">temple and stupa</a> and the <a href="/lab.html?go=Street%20things">street</a>', [chips(SAMPLES.filter(s => s.city).map(s => s.name))]) + group('Other cities', '<a href="/lab.html?go=Buildings">see them</a>', [chips(SAMPLES.filter(s => !s.city).map(s => s.name))])) +
    section('unused', `Designs not used yet (${UNBUILT.length + PLACES.length})`, 'Drawn, and in no map so far: in the lab under <a href="/lab.html?go=Not%20used%20yet">not used yet</a>.',
      `<div class="chips">${[...UNBUILT.map(k => `${UNBUILT_NAMES[k]} (${STYLES[k].join(', ')})`), ...PLACES.map(p => p.name)].map(n => `<span>${esc(n)}</span>`).join('')}</div>`) +
    section('switches', 'Switches', 'What can be added to the game\'s address, or typed in the browser\'s console.', `<div class="rows">${[
      row('?map=…&view=1', 'Open a map to look round: quiet bots, no traffic, no police.', []), row('&at=x,y&drive=1', 'After that: start at that spot, and at the wheel of a car.', []), row('?touch', 'The phone\'s buttons and sticks on a computer.', [['Open', '/?touch']]), row('?menu=practice', 'Straight to the practice menu.', [['Open', '/?menu=practice']]),
      row('?game=…', 'Join a match by its code: what a link to friends holds.', []), row('?server=…', 'Use another match server.', []),
      row('__game.advance(5)', 'Run the match on by so many seconds at once.', []), row('__game.zcheck()', 'List anything on the map that would flicker.', []),
    ].join('')}</div>`) +
    section('tests', `Tests (${tests.length})`, 'Run with <code>npm test</code>, or <code>npm test -- cars</code> for one.', `<div class="rows">${tests.map(t => row(t.name, t.about, [])).join('')}</div>`) +
    section('tools', `Tools (${tools.length})`, 'Run with <code>npx tsx tools/&lt;name&gt;.ts</code>.', `<div class="rows">${tools.map(t => row(t.name, t.about, [])).join('')}</div>`);
  filter();
}
/** Leave only what has the words typed, and hide a heading with nothing left under it. */
function filter() {
  const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), has = (e: Element) => words.every(w => e.textContent!.toLowerCase().includes(w));
  let any = false;
  for (const e of main.querySelectorAll<HTMLElement>('.row, .chips span')) { e.hidden = !has(e); e.style.display = e.hidden ? 'none' : ''; any ||= !e.hidden; }
  for (const e of main.querySelectorAll<HTMLElement>('.group, section')) e.style.display = !words.length || [...e.querySelectorAll<HTMLElement>('.row, .chips span')].some(r => !r.hidden) ? '' : 'none';
  main.querySelector('.none')?.remove(); if (words.length && !any) main.insertAdjacentHTML('beforeend', '<p class="none">Nothing here matches that.</p>');
}
function read(path: string) {
  const d = docs.find(q => q.path === path);
  main.innerHTML = d ? `<article id="doc"><p class="path"><a href="#docs">All documents</a> · ${esc(d.path)}</p>${markdown(d.text, d.path)}</article>` : `<p class="none">There is no document at ${esc(path)}. <a href="#docs">All documents</a></p>`;
  scrollTo(0, 0);
}
let shown = '';
function route() {
  const h = decodeURI(location.hash.slice(1)), todo = h === 'todo' || h === 'docs/TODO.md', doc = h.endsWith('.md') || todo;
  find.style.display = doc ? 'none' : '';
  if (todo) { todoPage(main, TODO.text); scrollTo(0, 0); } else if (doc) read(h); else { if (shown !== 'home') home(); if (h) document.getElementById(h)?.scrollIntoView(); else scrollTo(0, 0); }
  shown = doc ? h : 'home';
}
nav.innerHTML = ['todo', 'open', 'maps', 'docs', 'modes', 'vehicles', 'buildings', 'tests', 'tools'].map(s => `<a href="#${s}">${s === 'todo' ? 'To do' : s[0].toUpperCase() + s.slice(1)}</a>`).join('');
find.addEventListener('input', filter); addEventListener('hashchange', route); route();
export {};
