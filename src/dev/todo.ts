// The to-do list as a page. The list itself is docs/TODO.md, and is changed there: this only reads it and lays it out, with how
// far each stage has got and a choice of what to show.
import { markdown, esc } from './markdown';

interface Item { state: ' ' | '~' | 'x'; html: string; tags: string[] }
interface Stage { title: string; note: string; items: Item[] }
const STATE = { ' ': ['', 'To do'], '~': ['now', 'Being done'], x: ['done', 'Done'] } as const;

function parse(text: string): Stage[] {
  return text.split(/^## /m).slice(1).map(part => {
    const [title, ...rest] = part.split('\n'), items: Item[] = [], note: string[] = [];
    for (const l of rest) {
      const m = /^- \[([ ~x])\] (.*)$/.exec(l);
      if (!m) { note.push(l); continue; }
      const tags: string[] = [], words = m[2].replace(/\s*`(you|web|iphone|android)`/g, (_, t) => { tags.push(t); return ''; });
      items.push({ state: m[1] as Item['state'], html: markdown(words, 'docs/TODO.md').replace(/^<p>|<\/p>$/g, ''), tags });
    }
    return { title, note: note.join('\n'), items };
  });
}
const count = (s: Stage[]) => { const all = s.flatMap(q => q.items); return { done: all.filter(i => i.state === 'x').length, all: all.length }; };
/** One line on where the list stands, for the front page. */
export function todoSum(text: string): string {
  const stages = parse(text), c = count(stages), at = stages.find(s => s.items.some(i => i.state !== 'x'));
  return `Everything from here to the iPhone and Android launch. ${c.done} of ${c.all} done. Now: ${at?.title ?? 'finished'}.`;
}

const PICKS: [string, string, (i: Item) => boolean][] = [
  ['all', 'Everything', () => true], ['open', 'Not done', i => i.state !== 'x'], ['you', 'Needs you', i => i.tags.includes('you') && i.state !== 'x'],
  ['web', 'Web', i => i.tags.includes('web')], ['iphone', 'iPhone', i => i.tags.includes('iphone')], ['android', 'Android', i => i.tags.includes('android')],
];
const NAMES: Record<string, string> = { you: 'you', web: 'web', iphone: 'iPhone', android: 'Android' };
let pick = 'all';
export function todoPage(main: HTMLElement, text: string) {
  const stages = parse(text), c = count(stages), now = stages.findIndex(s => s.items.some(i => i.state !== 'x')), show = PICKS.find(p => p[0] === pick)![2];
  main.innerHTML = `<section><h2>To do</h2><p>From here to the iPhone and Android launch, in order. A stage is finished when its "Done when" line is true.</p>
    <div class="bar" role="img" aria-label="${c.done} of ${c.all} done"><i style="width:${(100 * c.done) / Math.max(1, c.all)}%"></i></div><p>${c.done} of ${c.all} done</p>
    <div class="picks">${PICKS.map(([id, name, f]) => `<button data-id="${id}" aria-pressed="${id === pick}">${name} (${stages.flatMap(s => s.items).filter(f).length})</button>`).join('')}</div></section>`
    + stages.map((s, n) => {
      const items = s.items.filter(show), d = s.items.filter(i => i.state === 'x').length;
      if (s.items.length ? !items.length : pick !== 'all') return '';
      return `<details class="stage" ${pick !== 'all' || n === now || !s.items.length ? 'open' : ''}><summary><h2>${esc(s.title)}${n === now ? '<span class="tag workshop">now</span>' : ''}</h2><span>${s.items.length ? `${d} of ${s.items.length}` : ''}</span></summary>
        <div class="why">${markdown(s.note, 'docs/TODO.md')}</div><ul>${items.map(i => `<li class="${STATE[i.state][0]}"><span class="box ${STATE[i.state][0]}" role="img" aria-label="${STATE[i.state][1]}">${i.state === 'x' ? '✓' : ''}</span><div>${i.html}${i.tags.map(t => `<span class="tag ${t === 'you' ? 'you' : 'plat'}">${NAMES[t]}</span>`).join('')}</div></li>`).join('')}</ul></details>`;
    }).join('');
  for (const b of main.querySelectorAll<HTMLButtonElement>('.picks button')) b.onclick = () => { pick = b.dataset.id!; todoPage(main, text); main.querySelector<HTMLButtonElement>(`.picks button[data-id=${pick}]`)!.focus(); };
}
