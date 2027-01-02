# Kathmandu, laid out again

*Put away on 2 January 2027. The city is now built by [FINISH_KATHMANDU.md](../FINISH_KATHMANDU.md) and [CITY.md](../CITY.md).*

Written 27 December 2026, before the work was begun. What came of it is at the end.

## Why

The first city was a list of 5,144 separate shapes. Nothing in it knew that a house belongs to a street, so:

- 1,984 of its 3,703 buildings stood partly inside another. The script that laid them pushed filler boxes in under the houses to hide the gaps between.
- Houses on a bend came out as wedges, and rows broke off and left holes.
- Squares, lanes and river banks were drawn as true shapes and then snapped to the grid of blocks, which gave them steps and right angles.
- Some houses had a side missing. A wall was left out whenever a neighbour covered the *middle* of it, even if the ends were open.

Tidying the houses would have mended the first two only. The places themselves were right, and are kept.

## What is wanted

The whole city, in plain blocks, in order:

1. No house overlaps another, and no house has an open side.
2. No steps or right angles from the grid anywhere: streets, squares, courts, pavements and banks run in their true lines, and the paving goes right up to the walls.
3. Houses stand in rows, share their side walls, and face their street. Round a bend each is turned a little and tapered evenly.
4. Everywhere that looks as if it can be walked to, can be.
5. The places are where somebody who knows Kathmandu expects them, one from another.
6. Nobody has to use the map editor.

## How it is made

**Streets first; houses last.** Each step works on what the one before it left, so two things cannot claim the same ground.

| Step | What it does |
|---|---|
| 1. Description | `maps/kathmandu.city.ts`: the rivers, the streets as lines with a name and a width, the places and where each stands, and a style for each district. Short enough to read. This is the only thing changed by hand |
| 2. Land | The map, less the rivers, with the roads carried over them as bridges |
| 3. Streets | Every street given its width, and all of them joined into one shape |
| 4. Blocks | What is left of the land between streets and places. One too big for a row of houses round a court is cut by a straight alley, and again until it is not |
| 5. Houses | Each block cut into lots. A wide block has a row all round and a court in the middle, with an arch through to it. A thin one is cut straight across. Neighbours are cut from the same line, so they share a wall exactly |
| 6. Ground | Whatever is not house, road or water, paved or planted in its true shape |
| 7. Life | Trees, parked cars, starting points and things to pick up, put where there is room for them |

The places (Basantapur, Asan, Boudha and the rest) are lifted out of the old map whole (Basantapur has since been made anew, in `maps/durbar.ts`), and set down on the new streets.

## Changes to the engine

- **Walls.** Each side of a building is looked at all along its length, not at its middle only, and drawn wherever nothing covers it.
- **Ground.** A map can carry the true outline of each piece of its ground. The game draws those in place of the tops of the blocks. The blocks stay underneath for finding the way, and nobody sees them.
- **Banks.** Where a river cuts a block at a slant, the part that is land is a solid of its own true shape. What is walked on is what is seen.

Salt City's map carries no such outlines, and is not to change at all.

## The city

440 by 556 blocks, the last 12 on every side being open land and hills, in place of 576 by 576: 74% of the ground.

- **North:** Maharajgunj and Lazimpat, under the top of the ring road.
- **The palace** has its whole block, from Kantipath to Gyaneshwor road: walls, a gate in each side, woods, a pond, the main house and the houses of its grounds. The avenue still leads up to its south gate.
- **Behind the palace (Lazimpat and Maharajgunj), after the real map:** Kantipath ends at Lainchaur, and the Lazimpat road bends away from it north-east, up to the ring road. West of it, the British Embassy; east of it, right behind the palace, the French, then the **Dusit Princess** and the **Radisson**; up the road, the **Shangri-La**; at the top, the American Embassy. (Three embassies are enough: the owner said so.) The hotels have their real names for now; **the owner means to change them later**. No two are of one shape, and **none has a pool out of doors but the Yak & Yeti**, which stands back from Durbar Marg behind a row of shops, down a lane of its own. Below it, on the road, where the Hotel Annapurna was, is the **Jame Masjid** (the owner asked for a masjid there in place of the hotel): a prayer hall under a green dome, two minarets on the road, and a gate through to a court with a pool for washing. **Jai Nepal**, the cinema, is across the road east of the palace.
- **Between the parks and Pashupati (Naxal and Dilli Bazaar):** no two blocks alike (`vary` in a style). Some are houses round a park with a stone seat in it, some have one side open to the street, some have a garden between two rows, one in each district is flats on a lawn. In among them **Nag Pokhari**, **Kamal Pokhari** and the temple square of **Maitidevi**.
- **Round Maitidevi** (the four blocks between Gyaneshwor road and the ring road): very dense and haphazard, as the owner asked (`jumble` in a style). Small uneven plots, crooked narrow lanes, dead ends (some turn a corner first and stop at a wall), low houses against high ones, no parks.
- **Before Boudha:** a small park on the right as one turns off the ring road, with a chautari in the middle and a walk through to Guhyeshwari's gate.
- **Middle, north to south:** Narayanhiti and its lawn; Palace road; Rani Pokhari, Ratna Park, Khula Manch and Tundikhel, the stadium, Sahid Gate. **Durbar Marg** starts at the palace gate and runs down the east of them, its first block all tall fronts and hotels. Kantipath runs down the west.
- **West of Kantipath:** Thamel, where the nights are: tight, all narrow lanes, its chowks only small junctions and never open squares, with **Purple Haze**, a small house with a purple sign just west of Thamel Marg, below the Guest House, and **LOD**, the biggest house in Thamel, north-east of it over the road, shut in behind other houses and entered down an alley (as the real two stand); then the old town (Thahiti, Kathesimbhu, Asan, Indra Chowk), then Basantapur and the palace, shut in and entered by doorways ([BASANTAPUR.md](../BASANTAPUR.md)), then **New Road**, with pale shop fronts on both sides and its gate at the Kantipath end, and Dharahara.
- **East:** the hotels; **Singha Durbar**, the largest building in the city, with gardens before it and two courts behind. The road along the foot of Tundikhel runs straight up to its gate, which is what one sees at the end of it.
- **Bus Park**, east of Tundikhel: the old one, small (20 by 17: the owner found the first far too big), with five buses that can be driven away.
- **Ratna Park to Pashupati:** still plain streets. A square with a festival chariot was tried here and turned down: it is not what people of Kathmandu know the place for. What goes in is to be real.
- **Over the Bishnumati:** Swayambhu on its hill.
- **North-east and east, outside the ring road:** Boudha; Pashupati on the Bagmati; the airport, shorter; the Bhaktapur road, as far as its gate.
- **Over the Bagmati (Lalitpur), after the real map:** the main road bends away south-west from the bridge to the ring road, so the west is a wedge and the east is about twice its size.
  - The waterfront: one modern row, tall and of glass, along each bank of the river. Only east of the main road, and short of Koteshwor; a lane runs behind it, and past the lane all is ordinary Kathmandu. UN Park is the green along the water. (A pagoda tower, a wood and a garden of steel trees were tried and turned down.)
  - West of the road: Sanepa, **Jhamsikhel** and Jawalakhel, modern, on a grid of streets, with the zoo.
  - East of it: Pulchowk among its lawns and trees, just past the waterfront; then old Patan and its square, Kumbheshwar, the Golden Temple and Lagankhel.
- **South-west, outside the ring road:** **Tribhuvan University**, with its loop road.

Left out: the Manohara river, Kalimati and Kalanki, the walled villas of Sanepa, and the empty land between far-off places.

## The editor

It becomes a viewer: the whole city from above and in 3D, with its names and distances, and Play from any spot. It no longer changes the map.

## How it is checked

- A test on the finished city: no two buildings overlap, none is thinner than a person, every one has all its sides, every court has a way in, every place and starting point can be walked to, and no gap is left that is too narrow to get through but looks wide enough.
- The flicker test, and every other suite.
- Salt City compared with how it was, to the last corner.
- Every district looked at in the game from above and from the street.
- Bots playing on it: do they move, meet, drive and get stuck?

## Not in this

Windows, roofs, signs and stalls. This is the layout. Detail goes on once it is liked.

## What came of it

Done on 27 December 2026. The first try was 408 by 408, and lost too much: see the end.

| | Before | Now |
|---|---|---|
| Ordinary houses | 2,940 | about 2,370 |
| Buildings that stand in another | 1,984 | none, but for two towers of the old palace that rise out of its wings |
| Open sides, of some 55,000 places looked at | not counted | none |
| What is decided by hand | 5,144 shapes | one page of streets and places |
| Ground covered | 576 by 576 | 440 by 556 |

What was found, and changed from the plan, on the way:

- **Hills in place of the sea.** The old map ended in open water, a few blocks beyond Boudha. The valley has a rim now, in steps, and green country beyond it.
- **Houses that touch differ** in colour, and never stand level, so that each can be told from the next before there are windows.
- **Things to pick up:** 72, spread evenly, so that a match can be played. Which goes where is still to be designed.
- **The small map** shows the houses of a city laid out this way.
- The other maps are as they were, to the last corner.

Bots played ten matches on it, three minutes each, in every mode but points. They were stuck for less than one second in a hundred, but for Capture, where they stand in a zone on purpose.

Still against the rules of a layout, and left for the owner to weigh: the courts of the old palace are smaller than a place to fight in should be, as they were; and a few gaps beside places are too narrow to walk through.

### What the first try lost

The owner looked at it and found a chunk of the city gone. The university had been left out. The south was squeezed to under half its depth, so that Jhamsikhel was one road. Durbar Marg ran past the side of the palace, and not up to its gate. New Road had lost its gate and its shops. Maharajgunj and the Bhaktapur road were gone too, and nobody had been told. All were put back the same day, and the old town was left as it was.
