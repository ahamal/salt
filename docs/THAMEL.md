# Thamel

The second piece of the designed Amaravati. Made again from scratch on 1 January 2027, after the first try was turned down ("the main street is a bit too big", "feels like some other place", "your assumptions is where it's deviating"). Look at it: `?flavor=kathmandu&map=thamel&view=1&at=67,68`.

**Nothing in it was drawn from a description.** About two thousand pictures were gathered first, and what they show is written down in `~/Desktop/work/kathmandu-map/areas/thamel-pictures/LOOKED.md`. They are for looking at only.

## What is where (`at=` is blocks from the map's corner)

| Place | `at=` | Made after |
|---|---|---|
| Thamel Chowk: rounded café with umbrellas, orange mart, lemon-yellow house | `67,68` | streets-more 065, from-above 078 |
| Chaksibari and the guest house: gate, garden, old yellow house, hotel under its red roof | `41,40` | guest-house 002, 005, 011, 017 |
| Mandala Street and its little court | `55,45` | mandala-street 001, 007, 018 |
| Saat Ghumti | `22,26` | the real zigzag |
| Two courtyard restaurants: band, two fires. A stair in each goes up to a bar on the roof | `48,38` `36,31` | courtyard-restaurants |
| The old monastery (Bhagwan Bahal) | `98,32` | bhagwan-bahal 001, 003, 010 |
| The great brick centre (Chhaya) | `116,38` | chhaya-center 003, 005, 038 |
| The lane to the club (LOD) | `93,22` | lod 001, 008 |

Eleven roofs are restaurants, of eight kinds (`src/render/thamelroofs.ts`), besides the mart's red one. Every other roof is bare or nearly so.

## How it is made

- **Ground**: `~/Desktop/work/kathmandu-map/areas/trials/thamel`. `real.py` takes the real streets and houses (© OpenStreetMap contributors), `land.ts` evens them, draws the houses up to the street and to each other, and writes `maps/thamel.land.json`. `draw.py` draws the flat map. `reach.ts` says what can be walked to, `shootj.mjs` takes pictures.
- **Widths** are about a third more than the real ones, for playing in: 2.5 to 3.4 blocks, 1.8 for a gully. At real width the owner found them "all a bit too narrow"; at 3.2 to 4.6 blocks, the first try, "a bit too big".
- **No pits.** Ground between houses that has no way out is built over (`pits` in `maps/thamel.ts`), and an outline is cleaned of spikes, without which a house is not solid and one falls in through its roof.
- **What stands where**: `src/map/thamel.ts`. **Fronts, boards, roofs**: `src/render/thamel.ts`. **Roof restaurants**: `thamelroofs.ts`. **Courts, wires, people**: `thamelyards.ts`.
- **The camera** is the one every map has. A see-through hole in the houses round the player was tried and turned down ("looks super weird", "this shouldn't exist"): do not bring it back.
- **Speed.** Drawn in pieces of 12 blocks; each house casts the shadow of a plain box, not of every brick. Its walls are not looked over for surfaces in one plane (`settle`): that was 25 of the 33 seconds it took to load. So draw them in clear layers.

## Guessed, or not as it is

- Every name on a board is made up. The club is called LOUD and the brick centre THE CENTER.
- No picture shows the outside of the club's hall. It is a plain dark building. Where it stands is a guess too.
- Which trade is in which shop, and which ordinary house looks how, follow the mixture in the pictures, not each real house.
- The first court is across from the guest house and the second is by the bend of Chaksibari, near where the real ones are; what is in them follows pictures, where each thing stands does not.
- Streets left out on purpose: Paknajol in the west and everything south of Tridevi Marg.

## Left to do

- People and pigeons walk through each other, as at Ason: to be solved once for the whole game.
- There is no night in the game yet.
- Not tried in a real match.
- With the ordinary camera the roof of a house in front can fill a good part of the picture.
