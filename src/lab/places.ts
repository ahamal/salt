// The areas of Kathmandu drawn in full, one at a time (places.html?place=boudha): docs/KATHMANDU_DETAIL.md. Development only.
import { B, drawArea, type Area } from '../render/areas/engine';
import type { Site } from '../render/areas/engine';
import { show, type Crowd, type Views } from './place';

const FILES = import.meta.glob<{ default: Area }>('../render/areas/*/index.ts'), nameOf = (f: string) => f.split('/').at(-2)!, q = new URLSearchParams(location.search), name = q.get('place') ?? 'boudha';
const { default: area } = await FILES[Object.keys(FILES).find(f => nameOf(f) === name) ?? Object.keys(FILES)[0]]();
document.title = area.title; Object.assign(window, { UNIT: B }); const views: Views = Object.fromEntries(Object.entries(area.views).map(([k, [x, y, far, ...r]]) => [k, [x * B, y * B, far * B, ...r]])) as Views;
type People = { people(area: Area, site: Site): ReturnType<Crowd['people']> }; const folk = Object.values(import.meta.glob<People>('../render/areas/people.ts', { eager: true }))[0]; let site: Site;
const pick = document.createElement('select'); pick.style.cssText = 'position:fixed;left:8px;top:8px;font:inherit;padding:6px;background:#14100c;color:#f3efe6;border:0;border-radius:4px'; for (const f of Object.keys(FILES)) { const o = document.createElement('option'); o.value = nameOf(f); o.textContent = nameOf(f); o.selected = nameOf(f) === name; pick.append(o); } pick.onchange = () => { location.search = `?place=${pick.value}`; }; if (!q.has('sheet')) document.body.append(pick);
show(views, town => { const p = drawArea(area, town); site = p.site; Object.assign(window, { LIFT: (x: number, y: number) => (area.height ? area.height(x / B, y / B) / 1.6 : 0) }); return p; }, folk && { people: g => { const f = folk.people(area, site); void g; return f; } });
