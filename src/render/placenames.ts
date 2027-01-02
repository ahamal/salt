// The names of Kathmandu for the match display, out of the city's own description (maps/kathmandu.city.ts, valley.city.ts or k4.city.ts): which part of it
// a spot is in, and what is written on the whole map.
import { KATHMANDU } from '../../maps/kathmandu.city';
import { VALLEY } from '../../maps/valley.city';
import { K4 } from '../../maps/k4.city';
import AMARAVATI from '../../maps/amaravati.names.json';
import type { CityPlan } from '../map/town';

export interface PlaceNames { /** What to call this spot. */ at(x: number, y: number): string; /** What is written on the whole map, and where its middle is. */ written: { name: string; x: number; y: number }[] }
/** A few parts of the city are described by what they lie beside: what somebody standing there would say. */
const SAID: Record<string, string> = { Durbar: 'Basantapur', 'Swayambhu foot': 'Swayambhu', 'Kantipath side': 'Kantipath', 'The rest': 'Amaravati' };
/** The places written on the whole map, each with the way from its corner to its middle. */
const WRITTEN: Record<string, [number, number]> = { 'Narayanhiti Palace': [17, 20], Swayambhu: [26, 30], Boudha: [27, 27], Pashupati: [12, 16], Airport: [16, 28], 'Ason Chowk': [12, 9], Basantapur: [32, 28], Dharahara: [8, 8], 'Singha Durbar': [30, 14], 'Patan Durbar': [10, 20], 'Tribhuvan University': [30, 34], Zoo: [12, 10], 'Central Zoo': [16, 12] };
/** The same for the third and fourth maps, whose places are smaller and mostly of their real shapes. */
const WRITTEN3: typeof WRITTEN = { 'Narayanhiti Palace': [25, 14], Swayambhu: [23, 12], Boudha: [23, 23], Pashupati: [10, 15], Airport: [9, 34], 'Ason Chowk': [9, 8], Basantapur: [32, 28], Dharahara: [10, 7], 'Singha Durbar': [17, 20], 'Patan Durbar': [14, 16], 'Tribhuvan University': [13, 11], 'Central Zoo': [11, 11] };
const PARTS = ['Durbar Marg', 'New Road', 'Thamel', 'Maharajgunj', 'Sanepa', 'Jhamsikhel'];

const within = (area: readonly (readonly [number, number])[], x: number, y: number) => { let is = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [ax, ay] = area[i], [bx, by] = area[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; };
const namesOf = (city: CityPlan, places = WRITTEN): PlaceNames => {
  // (the description leaves out the open land round the city, which is added when it is laid out: src/map/town.ts)
  const E = city.edge;
  const spots = Object.entries(city.places).filter(([n]) => places[n]).map(([name, [x, y]]) => ({ name, x: x + E + places[name][0], y: y + E + places[name][1] }));
  return {
    written: [...spots, ...PARTS.filter(n => city.names?.[n]).map(name => ({ name, x: city.names![name][0] + E, y: city.names![name][1] + E }))],
    at(x, y) {
      // (beyond the parts that have an outline, the nearest place; on the road out in the hills, the city itself)
      const part = city.districts.find(d => within(d.area, x - E, y - E)); if (part) return SAID[part.name] ?? part.name;
      let best = 'Amaravati', least = 55; for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y); if (d < least) { least = d; best = s.name; } }
      return best;
    },
  };
};
/** Amaravati's own: each name with how far it carries. Of those that reach a spot, the one it is deepest in is said; past them all, the nearest. */
const named = (d: typeof AMARAVATI, X: number, Y: number): PlaceNames => ({
  written: d.labels.filter(l => 'big' in l && l.big).map(l => ({ name: l.n, x: l.x + X, y: l.y + Y })),
  at: (x, y) => { let best = d.city, least = 1.6; for (const l of d.labels) { const k = Math.hypot(l.x + X - x, l.y + Y - y) / l.r; if (k < least) { least = k; best = l.n; } } return best; },
});
/** The names on this map. */
export const placeNames = (map: string): PlaceNames => map === 'amaravati' ? named(AMARAVATI, AMARAVATI.at[0], AMARAVATI.at[1]) : map === 'k3' || map === 'k4' ? namesOf(K4, WRITTEN3) : namesOf(map === 'valley' ? VALLEY : KATHMANDU);
