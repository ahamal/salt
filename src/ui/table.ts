// The card tables, laid and waiting: Callbreak for four in Amaravati, 500 Rum against the house in Salt City. There are no rules here
// yet. A pack is dealt so that every place on the table can be seen filled, and your cards can be lifted and put in order.
import type { Flavor } from '../flavor';
import { Card, RANKS, SUITS, cardBack, cardFace, cardName, esc, shape } from './kit';

interface Laid { hand: Card[]; lifted: Set<Card>; seats: { name: string; cards: number; called: number; won: number }[]; middle: Card[]; sets: { by: string; cards: Card[] }[]; deck: number }

const order = (by: 'suit' | 'number') => (a: Card, b: Card) => { const s = SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]), n = RANKS.indexOf(b[0]) - RANKS.indexOf(a[0]); return by === 'suit' ? s || n : n || s; };

export class CardTable {
  private laid: Laid;
  constructor(private game: Flavor['cards']) {
    const pack = [...SUITS].flatMap(s => [...RANKS].map(r => r + s));
    const take = (want: Card[]) => want.map(c => pack.splice(pack.indexOf(c), 1)[0]);
    // (two sets already down in 500 Rum, so that the places for them can be seen in use)
    const sets = game === '500 Rum' ? [{ by: 'You', cards: take(['9H', 'TH', 'JH', 'QH']) }, { by: 'The house', cards: take(['4C', '4D', '4S']) }] : [];
    for (let i = pack.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pack[i], pack[j]] = [pack[j], pack[i]]; }
    const hand = pack.splice(0, 13).sort(order('suit'));
    this.laid = game === 'Callbreak'
      ? { hand, sets, lifted: new Set(), middle: pack.splice(0, 3), deck: 0, seats: [{ name: 'Moss', cards: 12, called: 3, won: 0 }, { name: 'Vex', cards: 12, called: 4, won: 0 }, { name: 'Dax', cards: 12, called: 2, won: 0 }] }
      : { hand, sets, lifted: new Set(), middle: pack.splice(0, 6), deck: pack.length - 10, seats: [{ name: 'The house', cards: 10, called: 0, won: 0 }] };
  }
  lift(c: Card) { const l = this.laid.lifted; if (!l.delete(c)) l.add(c); }
  sort(by: 'suit' | 'number') { this.laid.hand.sort(order(by)); }

  private card(k: Card | null, x: number, y: number, w: number, cls = '', at = '') {
    return `<${at ? 'button' : 'span'} class="cd ${cls}" style="left:${x.toFixed(2)}rem;top:${y.toFixed(2)}rem;width:${w}rem" ${at}>${k ? cardFace(k) : cardBack}</${at ? 'button' : 'span'}>`;
  }
  /** Your hand: one row where there is room for each card to be touched, else two. */
  private hand() {
    const at = shape(), { hand, lifted } = this.laid, [room, w, most, least, rise] = at === 'side' ? [74.4, 8.2, 6, 4.4, 9] : at === 'tall' ? [35.8, 7, 5, 4.4, 5.6] : [98, 9.8, 7, 4.4, 6.4];
    const step = (n: number) => (n > 1 ? Math.min(most, (room - w) / (n - 1)) : 0), rows = step(hand.length) < least ? 2 : 1, per = Math.ceil(hand.length / rows), top = at === 'desk' ? 3 : 1.5;
    return `<div class="zone hand">${hand.map((c, i) => this.card(c, (i % per) * step(per), top + Math.floor(i / per) * rise, w, lifted.has(c) ? 'up hot' : '', `data-do="lift:${c}" aria-label="${cardName(c)}" aria-pressed="${lifted.has(c)}"`)).join('')}</div>`;
  }
  private backs(n: number, w: number, step: number) { return Array.from({ length: n }, (_, i) => this.card(null, i * step, 0, w)).join(''); }

  html(): string {
    const at = shape(), { seats, middle, sets, deck } = this.laid, call = this.game === 'Callbreak';
    const seat = (s: Laid['seats'][number], cls: string) => `<div class="seat ${cls}"><b>${esc(s.name)}</b><span>${s.cards} cards</span><span>Called ${s.called}, won ${s.won}</span></div>`;
    const w = at === 'desk' ? 8.4 : 5.4;
    const middleOf = call
      ? `${seat(seats[0], 'west')}${seat(seats[1], 'north')}${seat(seats[2], 'east')}<div class="zone trick">${['west', 'north', 'east'].map((p, i) => `<span class="spot ${p}">${cardFace(middle[i])}</span>`).join('')}<span class="spot you"><i>Yours goes here</i></span></div>
        <div class="sheet calls"><table><tr><th></th><th>You</th>${seats.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr>${[1, 2, 3, 4, 5].map(r => `<tr><th>${r}</th>${'<td></td>'.repeat(4)}</tr>`).join('')}</table></div>`
      : `<div class="zone melds">${sets.map(m => { const mw = at === 'desk' ? 7.4 : 4.6, s = mw * 0.54; return `<span class="meld" data-by="${m.by}" style="width:${mw + s * (m.cards.length - 1)}rem">${m.cards.map((c, i) => this.card(c, i * s, 0, mw)).join('')}</span>`; }).join('')}</div>
        <div class="zone pile"><span class="lbl above">The pile</span>${middle.map((c, i) => this.card(c, i * (at === 'desk' ? 5.8 : 3.8), 0, w)).join('')}</div>
        <div class="zone deck"><span class="lbl above">Deck, ${deck}</span>${this.card(null, 0.5, 0.4, w)}${this.card(null, 0, 0, w)}</div>`;
    return `<div class="weave hi"></div><div class="weave low"></div>
      <div class="top"><button class="b" data-go="home">Leave</button><b>${this.game}</b>${call ? '' : `<span class="back9">${this.backs(seats[0].cards, 4.2, 1.3)}</span>`}</div>
      ${middleOf}
      <div class="zone talk"><div class="words"><b>${this.game} is being made</b></div></div>
      <div class="acts"><button class="b paper" data-do="sort:suit">Suit</button><button class="b paper" data-do="sort:number">Number</button></div>
      ${this.hand()}`;
  }
}
