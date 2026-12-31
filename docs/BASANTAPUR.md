# Basantapur

`maps/durbar.ts` is the one Basantapur there is. It is used twice: as a place in the city, and by itself with a few streets round it for a deathmatch (`/?map=durbar&flavor=kathmandu`, 4 to 10 players, on foot). It is in plain blocks, before any detail is drawn.

**In one sentence:** a slanting street comes down past the temples from Makhan to Maru, and the palace stands in the bend of it, its courts joined by doorways, with the wide square on its south side across the main street.

## What it is made from

- Where things stand: [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors; the credits must say so).
- How they look: photographs, listed with their makers in `~/Desktop/work/kathmandu-map/basantapur/PHOTOS.md`, and one the owner gave of the palace front.
- Then tidied and made a little smaller and simpler. **Familiar before accurate, and never haphazard.**

## What the owner decided (30 December 2026)

- Streets in and out are open to the sky, never passages under houses. Only the palace and Kumari Ghar are entered by doorways.
- The main street is one straight line along the palace front, from the east road to Maru, and nothing stands in it.
- The square lies south of it, short and wide. Cover is kiosks, the curio sellers' low tables, a shrine and Kumari's chariot, in order: no loose blocks.
- Temples are not too big, and have room round them. They stand straight, but for Krishna and the bell's pati, which face the slanting street.
- The front: white from Gaddi Baithak to the great tower, with one more floor beside it; brick beyond, and a two-roofed tower at the end. Four towers round Lohan Chowk; Panch Mukhi Hanuman's five round roofs in the corner of Nasal Chowk; Mohan Chowk to the north.
- Houses round about are small and low, some with tiled roofs, none with a sharp corner. Two stand at an angle behind Shiva-Parvati.
- In the deathmatch, only a line on the ground shows where the match ends towards New Road.
- No Kot, and no walls round Taleju.

## Ours, and not so in Kathmandu

The palace is much lower than it is, and most of its roofs are flat, so that they can be run on. Nasal Chowk is wider. Where the palace's doorways are is our guess.

## Tried and turned down

A closed level with a ring of houses and doorways (27 December); one after the real plan that was tight and crooked; one tidy but not familiar. They are in git before 30 December 2026.

## Drawn in full (31 December 2026, not in any map yet)

The owner asked for the whole square at the level of detail of the Kasthamandap, people included. It is on a page of its own, `/basantapur.html` (development only), and waits for a yes before it goes into K4.

- `src/render/basantapur/`: `kit.ts` (walls, windows, struts, cloth, roofs, temples of any number of sides), `palace.ts`, `square.ts` (temples, Kumari Ghar, Taleju, paving, houses, what stands about), `people.ts`, `houses.json` (the outlines of K4's own houses round it). The page: `src/lab/basantapur.ts`.
- Plan: the palace is on its real outline (OpenStreetMap), turned straight, at one scale: a block is about 3.6 metres. The gate of Hanuman Dhoka looks west, in the corner by the white north range, and leads into the north-west corner of Nasal Chowk; the way on to the square is through the south range beside the great tower.
- Looks: photographs of each side, in `~/Desktop/work/kathmandu-map/places/by-place/basantapur/` (`palace/` and `square/`, their makers in `PHOTOS.md` there). `earthquake-damage-2015-do-not-copy/` is what fell in 2015, and is not how it stands.
- Before it can go into a map: the solids have to be made from the same measures (`maps/durbar.ts` still has the plain ones), and it has to be made lighter for phones.
- Ours: the way from Nasal Chowk to the square (no photograph or plan we have shows one), where the doors to Mul Chowk and Lohan Chowk are, the kiosks, and that Sweta Bhairav's lattice stands open.
