// The games made on this one core. Each is a name, a few words and the maps its players are offered; everything else is shared.
// A page shows the one named by ?flavor=<id> in its address, and the first when none is named. To rename a game, change it here.
// (Nothing is loaded from here, so the match servers can read it without the maps' own code.)
export interface Flavor {
  /** What the code and the address call it. It does not change when the title does. */
  id: string;
  /** The title players see. */
  name: string;
  /** A few words on it, for the dev page. */
  about: string;
  /** What is played at its card table. */
  cards: 'Callbreak' | '500 Rum';
  /** The word across the picture when you die. */
  died: string;
  /** The maps its players are offered, the first being the one it starts on. */
  maps: string[];
}
export const FLAVORS: Flavor[] = [
  { id: 'salt', name: 'Salt City', about: 'Four quarters round a market square', cards: '500 Rum', died: 'SALTED', maps: ['saltmarsh2'] },
  { id: 'kathmandu', name: 'Amaravati', about: 'The whole valley, in plain shapes', cards: 'Callbreak', died: 'KHATAM', maps: ['kathmandu'] },
];
/** The game a page with this address is showing. */
export const flavorOf = (search: string): Flavor => { const id = new URLSearchParams(search).get('flavor'); return FLAVORS.find(f => f.id === id) ?? FLAVORS[0]; };
/** This address, changed to show that game: the first game needs no flag. */
export const flavorUrl = (href: string, f: Flavor): URL => { const u = new URL(href); if (f === FLAVORS[0]) u.searchParams.delete('flavor'); else u.searchParams.set('flavor', f.id); return u; };
