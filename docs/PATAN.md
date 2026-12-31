# Patan Durbar Square, drawn in full

Asked for by the owner on 31 December 2026, after Basantapur: the same detail, the places round it right as well, Krishna Mandir above all. It is on a page of its own, `/patan.html` (development only), and is not in any map yet.

- `src/render/patan/`: `palace.ts`, `square.ts` (temples, Manga Hiti, the garden, Swotha, the Golden Temple, streets, houses), `stone.ts` (Krishna Mandir and the eight-sided Krishna temple), `people.ts`, `houses.json`, `trees.json`. It shares its walls, roofs and crowd with Basantapur (`src/render/basantapur/kit.ts`, `crowd.ts`). Manga Hiti is the one drawn for the lab (`src/render/dhara.ts`).
- **Plan:** all of it, streets and houses too, is the real outline from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors; the credits must say so), turned 14 degrees so that the palace lies straight, at Basantapur's scale (a block is about 3.6 metres). Measures in the code are in metres.
- **Fronts:** after the elevations and plans in the Kathmandu Valley Preservation Trust's report of 2006 and the Patan Museum's catalogue, and photographs. They are in `~/Desktop/work/kathmandu-map/places/by-place/patan-durbar-square/` (`plans/`, `square/`; makers in `PHOTOS.md`). To look at only: never copied, never published.
- **Krishna Mandir:** two plinths with lattice work; seven scalloped arches a side; a carved band; eight pavilions on each of two terraces (ribbed domes at the corners, stepped roofs between); four turrets at the foot of the ribbed tower; twenty-one gilded pinnacles in all.

## Ours, and not known to be so

- 223 of the 842 houses: where the map has no house yet along a street, one of the usual size stands (marked `f` in `houses.json`). Heights and colours of all the ordinary houses are ours.
- Bhai Dega's three roofs: no photograph was found of it as it stands now. Swotha's Radha Krishna temple is from its plan and general knowledge only.
- The two ways in, by the golden gate and by Mul Chowk's door, are real; that Sundari Chowk's door stands open is ours.
- Trees in the yards are where there is room, as the view from above has them, not tree by tree.

## Before it can go into a map

The solids have to be made from the same measures, K4's own Patan is smaller and must make room, and it has to be made lighter for phones.
