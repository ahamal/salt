// The card tables, laid and waiting: Marriage, Call Break and Gin, the same in every city. There are no rules here yet. The cards are
// dealt so that every place on the table can be seen filled, and your own can be lifted and put in order.
import { Card, RANKS, SUITS, cardBack, cardFace, cardName, esc, shape } from './kit';

export type CardGame = 'Marriage' | 'Call Break' | 'Gin';
interface Laid { hand: Card[]; lifted: Set<Card>; seats: { name: string; cards: number; called: number; won: number }[]; middle: Card[]; sets: { by: string; cards: Card[] }[]; deck: number }

const order = (by: 'suit' | 'number') => (a: Card, b: Card) => { const s = SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]), n = RANKS.indexOf(b[0]) - RANKS.indexOf(a[0]); return by === 'suit' ? s || n : n || s; };

export class CardTable {
  private laid: Laid;
  constructor(readonly game: CardGame) {
    const pack = [...SUITS].flatMap(s => [...RANKS].map(r => r + s)), set = new Set<Card>();
    for (let i = pack.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pack[i], pack[j]] = [pack[j], pack[i]]; }
    // (Marriage is played with three packs, 21 cards each. One is enough to lay the table: no card of yours comes twice)
    const each = { Marriage: 21, 'Call Break': 13, Gin: 10 }[game], hand = pack.splice(0, each).sort(order('suit')), seat = (name: string, called = 0) => ({ name, cards: each, called, won: 0 });
    this.laid = game === 'Call Break'
      ? { hand, sets: [], lifted: set, middle: pack.splice(0, 3), deck: 0, seats: [seat('Moss', 3), seat('Vex', 4), seat('Dax', 2)].map(s => ({ ...s, cards: 12 })) }
      : { hand, sets: [], lifted: set, middle: pack.splice(0, 1), deck: game === 'Gin' ? 31 : 72, seats: game === 'Gin' ? [seat('Moss')] : [seat('Moss'), seat('Vex'), seat('Dax')] };
  }
  lift(c: Card) { const l = this.laid.lifted; if (!l.delete(c)) l.add(c); }
  sort(by: 'suit' | 'number') { this.laid.hand.sort(order(by)); }

  private card(k: Card | null, x: number, y: number, w: number, cls = '', at = '') {
    return `<${at ? 'button' : 'span'} class="cd ${cls}" style="left:${x.toFixed(2)}rem;top:${y.toFixed(2)}rem;width:${w}rem" ${at}>${k ? cardFace(k) : cardBack}</${at ? 'button' : 'span'}>`;
  }
  /** Your hand: one row where there is room for each card to be touched, else two. */
  private hand() {
    const at = shape(), { hand, lifted } = this.laid, [room, w, most, least, rise] = at === 'side' ? [74.4, 8.2, 6, 3.2, 9] : at === 'tall' ? [35.8, 7, 5, 4.4, 5.6] : [98, 9.8, 7, 4.4, 6.4];
    const step = (n: number) => (n > 1 ? Math.min(most, (room - w) / (n - 1)) : 0), rows = step(hand.length) >= least ? 1 : step(Math.ceil(hand.length / 2)) >= least ? 2 : 3, per = Math.ceil(hand.length / rows), top = at === 'desk' ? 3 : 1.5;
    return `<div class="zone hand">${hand.map((c, i) => this.card(c, (i % per) * step(per), top + Math.floor(i / per) * rise, w, lifted.has(c) ? 'up hot' : '', `data-do="lift:${c}" aria-label="${cardName(c)}" aria-pressed="${lifted.has(c)}"`)).join('')}</div>`;
  }
  private backs(n: number, w: number, step: number) { return Array.from({ length: n }, (_, i) => this.card(null, i * step, 0, w)).join(''); }

  html(): string {
    const at = shape(), { seats, middle, sets, deck } = this.laid, call = this.game === 'Call Break';
    const seat = (s: Laid['seats'][number], cls: string) => `<div class="seat ${cls}"><b>${esc(s.name)}</b><span>${s.cards} cards</span><span>Called ${s.called}, won ${s.won}</span></div>`;
    const w = at === 'desk' ? 8.4 : 5.4;
    const middleOf = call
      ? `${seat(seats[0], 'west')}${seat(seats[1], 'north')}${seat(seats[2], 'east')}<div class="zone trick">${['west', 'north', 'east'].map((p, i) => `<span class="spot ${p}">${cardFace(middle[i])}</span>`).join('')}<span class="spot you"><i>Yours goes here</i></span></div>
        <div class="sheet calls"><table><tr><th></th><th>You</th>${seats.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr>${[1, 2, 3, 4, 5].map(r => `<tr><th>${r}</th>${'<td></td>'.repeat(4)}</tr>`).join('')}</table></div>`
      : `<div class="zone melds">${sets.map(m => { const mw = at === 'desk' ? 7.4 : 4.6, s = mw * 0.54; return `<span class="meld" data-by="${m.by}" style="width:${mw + s * (m.cards.length - 1)}rem">${m.cards.map((c, i) => this.card(c, i * s, 0, mw)).join('')}</span>`; }).join('')}</div>
        <div class="zone pile"><span class="lbl above">The pile</span>${middle.map((c, i) => this.card(c, i * (at === 'desk' ? 5.8 : 3.8), 0, w)).join('')}</div>
        <div class="zone deck"><span class="lbl above">Deck, ${deck}</span>${this.card(null, 0.5, 0.4, w)}${this.card(null, 0, 0, w)}</div>`;
    return `<div class="weave hi"></div><div class="weave low"></div>
      <div class="top"><button class="b" data-go="cards">Leave</button><b>${this.game}</b>${call ? '' : seats.map(s => `<span class="rival"><i>${esc(s.name)}</i><span class="back9" style="width:${4.2 + (s.cards - 1) * (s.cards > 12 ? 0.6 : 1.3)}rem">${this.backs(s.cards, 4.2, s.cards > 12 ? 0.6 : 1.3)}</span></span>`).join('')}</div>
      ${middleOf}
      <div class="zone talk"><div class="words"><b>${this.game} is being made</b></div></div>
      <div class="acts"><button class="b paper" data-do="sort:suit">Suit</button><button class="b paper" data-do="sort:number">Number</button></div>
      ${this.hand()}`;
  }
}
