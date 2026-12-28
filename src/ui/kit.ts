// What every menu is made of: the colours, the painted titles, the woven edge of Amaravati and the playing cards.
export const C = {
  soot: '#1d120c', paper: '#fbeccb', marigold: '#ffb020', steel: '#b9cad1', // the same in every city
  sindoor: '#c22a18', brick: '#7d2114', // Amaravati
  storm: '#0d4551', salt: '#f6f2e6', rock: '#b9431c', dust: '#e3bb7d', // Salt City
};
/** Words made safe to put in a page: players choose their own names. */
export const esc = (s: unknown) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Which of the three shapes the screen is: a computer's, a phone's on its side, or a phone's upright. */
export const shape = (): 'desk' | 'side' | 'tall' => (innerHeight > innerWidth * 1.1 ? 'tall' : innerHeight < 500 ? 'side' : 'desk');

export interface Lettering {
  /** The colours of the face, the rim round it and the side that goes back. */
  face?: string; rim?: string; back?: string;
  /** How wide the letters are, in percent. */
  wide?: number;
  /** In Salt City's own letters. */
  slab?: boolean;
  /** How much smaller on a phone, on its side and upright. */
  side?: number; tall?: number;
  /** The most room it may take across, in rem: longer words are made smaller. */
  max?: number;
}
/** A painted title: a face, a pale rim, and a side that goes back and down. `h` is the size of its letters in tenths of a rem. fitTitles() must follow once it is on the page. */
export function title(words: string, h: number, o: Lettering = {}): string {
  const at = shape(), k = at === 'side' ? o.side ?? 0.6 : at === 'tall' ? o.tall ?? 0.62 : 1;
  const face = o.face ?? (o.slab ? C.salt : C.marigold), rim = o.rim ?? (o.slab ? C.storm : C.paper), back = o.back ?? (o.slab ? C.rock : C.brick);
  const line = (x: number, y: number, fill: string, w: number) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="100" fill="${fill}" stroke="${fill}" stroke-width="${w}" stroke-linejoin="miter" stroke-miterlimit="3" style="font-family:${o.slab ? "'Alfa Slab One'" : "'Anek Devanagari'"};font-weight:${o.slab ? 400 : 800};font-stretch:${o.wide ?? 108}%">${esc(words)}</text>`;
  const out = [line(10, 17.6, C.soot, 11.25)];
  for (let i = 12; i > 0; i -= 1.67) out.push(line(i * 0.45, i, back, 7.5));
  out.push(line(0, 0, rim, 5), line(0, 0, face, 0));
  return `<svg class="t" role="img" aria-label="${esc(words)}" data-h="${h * k}" data-slab="${o.slab ? 1 : ''}" data-max="${o.max ?? ''}">${out.join('')}</svg>`;
}
const pen = document.createElement('canvas').getContext('2d')!;
/**
 * Give each painted title the size of its own letters. (A line of type has empty ground over and under it, so the drawn height is
 * asked of a canvas.)
 */
export function fitTitles(page: HTMLElement) {
  page.querySelectorAll<SVGSVGElement>('.t').forEach(e => {
    const b = e.getBBox(), words = e.getAttribute('aria-label')!;
    pen.font = e.dataset.slab ? "400 100px 'Alfa Slab One'" : "800 100px 'Anek Devanagari'";
    const m = pen.measureText(words), up = m.actualBoundingBoxAscent + 6, down = m.actualBoundingBoxDescent + 20, wide = b.width + 16;
    let u = Number(e.dataset.h) / 1000;
    if (e.dataset.max) u = Math.min(u, Number(e.dataset.max) / wide);
    e.setAttribute('viewBox', `${b.x - 5} ${-up} ${wide} ${up + down}`);
    e.style.height = (up + down) * u + 'rem'; e.style.width = wide * u + 'rem'; e.style.marginLeft = -4 * u + 'rem';
  });
}

/**
 * Amaravati's mark: three roofs, a spire and narrow walls, one solid block of black on a round sun. After the picture of Taleju the owner chose, set by one
 * rule: every roof has the same gentle straight slope and is two thirds as wide as the one under it; the walls are half as wide as the lowest, and they stop just short of the name, with a small gap of sun between. Nothing is drawn inside, and there is no base.
 */
export const temple = () => `<svg class="temple" viewBox="-290 -290 580 580" aria-hidden="true"><clipPath id="sun"><circle r="290"/></clipPath><circle r="290" fill="${C.marigold}"/><g clip-path="url(#sun)"><path transform="translate(0 36)" fill="${C.soot}" d="M0 -222L10 -178L18 -152L102 -114L98 -104L52 -80L162 -30L157 -18L84 10L240 80L234 94L118 132L118 200L-118 200L-118 132L-234 94L-240 80L-84 10L-157 -18L-162 -30L-52 -80L-98 -104L-102 -114L-18 -152L-10 -178Z"/></g></svg>`;
const rect = (x: number, y: number, w: number, h: number, f: string, o = '') => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${f}" ${o}/>`;
/** The woven edge of Amaravati: stepped diamonds. */
function weave(x: number, y: number, w: number, h: number, ground: string): string {
  const u = h / 6; let out = rect(x, y, w, h, ground);
  for (let X = x; X < x + w; X += h) for (const [cx, cy, W, H, f] of [[2, 0.5, 2, 5, C.marigold], [1, 1.5, 4, 3, C.marigold], [0.4, 2.4, 5.2, 1.2, C.marigold], [2, 2, 2, 2, C.soot], [2.6, 2.6, 0.8, 0.8, ground]] as [number, number, number, number, string][]) if (X + (cx + W) * u <= x + w + 0.01) out += rect(X + cx * u, y + cy * u, W * u, H * u, f);
  return out;
}
/** One square of the weave, for a style sheet to repeat. */
export const weaveUrl = () => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34">${weave(0, 0, 34, 34, C.sindoor)}</svg>`)}")`;

// ---------------------------------------------------------------- playing cards
/** A card is its number and its suit: 'TH' is the ten of hearts. */
export type Card = string;
export const RANKS = '23456789TJQKA', SUITS = 'SHCD';
const PIPS: Record<string, string> = {
  H: 'M0 9C-3 5-10 0-10-5C-10-10-3-11 0-6C3-11 10-10 10-5C10 0 3 5 0 9Z', D: 'M0-11L8 0L0 11L-8 0Z',
  S: 'M0-11C3-6 10-2 10 3C10 8 4 8 1.5 5L3 11H-3L-1.5 5C-4 8-10 8-10 3C-10-2-3-6 0-11Z', C: 'M0-11A5 5 0 0 1 4-3A5 5 0 1 1 1.5 5L3 11H-3L-1.5 5A5 5 0 1 1-4-3A5 5 0 0 1 0-11Z',
};
/** A card face up, its corner big enough to be read when the rest is covered. */
export function cardFace(k: Card): string {
  const v = k[0] === 'T' ? '10' : k[0], f = k[1] === 'H' || k[1] === 'D' ? C.sindoor : C.soot, pip = (x: number, y: number, s: number) => `<path d="${PIPS[k[1]]}" fill="${f}" transform="translate(${x} ${y}) scale(${s})"/>`;
  return `<svg viewBox="0 0 100 142">${rect(2, 3, 100, 142, C.soot, 'rx="5" opacity=".45"')}${rect(0, 0, 100, 142, '#fff8e6', `rx="5" stroke="${C.soot}" stroke-width="1.6"`)}<text x="9" y="35" font-size="40" fill="${f}" style="font-family:'Anek Devanagari';font-weight:800;font-stretch:${v.length > 1 ? 75 : 90}%">${v}</text>${pip(24, 57, 1.61)}${pip(63, 97, 3.57)}</svg>`;
}
export const cardBack = `<svg viewBox="0 0 100 142">${rect(2, 3, 100, 142, C.soot, 'rx="5" opacity=".45"')}${rect(0, 0, 100, 142, C.paper, `rx="5" stroke="${C.soot}" stroke-width="1.6"`)}${rect(4, 4, 92, 134, C.sindoor)}${[0.14, 0.5, 0.86].map(q => weave(7.7, 134 * q - 5, 84.6, 20, C.brick)).join('')}</svg>`;
/** A card said in words, for somebody who hears the page. */
export const cardName = (k: Card) => `${({ A: 'ace', T: '10', J: 'jack', Q: 'queen', K: 'king' } as Record<string, string>)[k[0]] ?? k[0]} of ${({ S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' } as Record<string, string>)[k[1]]}`;
