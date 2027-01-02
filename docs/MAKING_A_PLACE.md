# Making a place

What Ason taught us, and the prompt to make the next place as good. 1 January 2027. The owner on Ason: "this is all great". Look at it: `?flavor=kathmandu&map=ason&view=1&at=48,46`.

## What we learned

1. **Keep the real streets and the shape of the square.** Their angles are what makes a place itself. Even, tidy streets make it nowhere.
2. **Widen, never straighten.** Streets and square were opened out to play in. Ason's streets are 3.4 to 3.9 blocks, its lanes 2.2, its gullies about 1.5, its square 16 across.
3. **The land is divided, houses are not placed.** Take the whole piece between the streets and divide it right through, so that houses share walls. No gaps, no leftover scraps, no house standing in the middle of nothing.
4. **A house looks like a house.** Four or five sides, near enough symmetrical; it may be angled, never a knife or a skewed scrap. Forcing rectangles was as wrong as letting shapes run wild.
5. **Gullies come last.** One is let in only where a house has no other way to its door. Real ones first; dead ends are fine. They are never used to cut up the land.
6. **Open ground is on purpose**: a square or a courtyard, or none.
7. **One roof to a house, and no two neighbours alike.** Roofs joined together looked wrong at once. Different heights and wall colours do most of the work.
8. **Nothing is random.** Which roof, which trade, which landmark: read from the real place. Clusters appear by themselves, and it starts to look familiar.
9. **Look at photographs before drawing each kind of thing.** I drew roofs without, and had to draw them all again.
10. **The camera decides heights.** It looks from the south, and a wall hides 0.84 of its height behind it. So a house on the south side of a street has one floor over its shop.
11. **What a place is known for gives it its life**: trades by lane, the fish stone, the lamps, the palanquin. Choose the few that suit play; leave out what only makes noise from above.
12. **Flat map first, then walls.** A yes on one flat drawing saved more time than anything else. Every 3D try before it was turned down; after it, only the roofs were, and those because I had not looked at photographs.
13. **Find the faults first.** Most showed only close up: at corners, joins, roof edges, backs. Each was mended in the rule, and the important ones now stop the map from building.
14. **One place until it is right.** Then the next.

## The prompt

Put the place's name in. The idea in one line: fun first, then familiar, then accurate; and find out what makes the place itself before drawing it.

```text
Make <PLACE> for Amaravati, our game set in Kathmandu.

THE IDEA
It has to be fun to play in, and familiar. Somebody from Kathmandu should know it at a glance and smile. It does not have to be accurate. When the three disagree: fun first, then familiar, then accurate. Think of it as <PLACE> the way people remember it: a little idealised, a little cartoonish, with its real character kept.

Ason is the example to match: ?flavor=kathmandu&map=ason&view=1&at=48,46. Read docs/MAKING_A_PLACE.md and docs/LEVEL_DESIGN.md, and build on Ason's code.

1. FIND OUT WHAT MAKES <PLACE> <PLACE>
Research it before drawing anything. Look at the real map, the satellite picture and plenty of photographs, and read what people write about it. Find:
- its shape: the streets, their angles, the open space, how you come into it
- its landmarks, and the small things locals would miss if they were gone
- what is sold there, and on which street
- who is there, what they are doing, how crowded it is
- its festivals, customs, legends and stories
- what the houses, roofs and ground really look like
- what it feels like to stand there, and how that differs from Ason
Make the full list. Then distil it: which 5 to 7 things would make somebody say "that's <PLACE>"? Which of them would be fun in a game? What is real but would only be clutter? Show me both lists and what you would pick, and wait for my yes.

2. DRAW IT FLAT
One picture from above. Keep the real angles and the shape of the open space, since they are what makes it recognisable. Widen things so there is room to run, see and fight. Houses fill the land between the streets and share walls; each looks like a house, and each can be walked up to. Show me, and wait for my yes.

3. BUILD IT
Look at real photographs before you draw each thing. Give every house its own roof and its own height, of the kind really found there. Keep houses low on the south side of streets so the player is never hidden. Paving, colours and landmarks come from the real place, made calmer and cleaner.

4. BRING IT TO LIFE
Add the things we picked: the right shops on the right streets, the right people, the landmarks and stories. Something should move, and something should answer the player. Everything comes from the real place. If it is neither fun nor familiar, leave it out.

5. MAKE IT BETTER
Look at it from above, as a player, and close up. Fix what looks wrong. Then ask: is it fun to run around in? Are there places to hide, routes to choose, something to find? Would somebody from Kathmandu know it without the name? Improve whatever is weakest, and show me.

Show me the link, a few pictures, what you guessed and what is left to do, in plain words. Check types and build the map; no long tests. Commit or push only when I ask. Only this place, until we are both happy with it.

Start with 1.
```

## By kind of place

| Kind | What takes the place of packed houses and gullies |
|---|---|
| Old bazaar: Indra Chowk, Kel Tole, Bangemudha, Naradevi | As Ason |
| Palace squares: Basantapur, Patan Durbar | Temples on their plinths and the gaps between them; houses only round the edge. Draw the big temples first |
| Stupas: Boudha, Swayambhu | The ring and the way people walk round it; the houses face inward. At Swayambhu, the hill and its steps |
| River and temples: Pashupati, Teku | The bank, its steps and the crossings |
| Thamel | Packed, but taller and newer: signs, cafés on roofs, shop boards. Done: [THAMEL.md](THAMEL.md) |
| New Road, Durbar Marg, Putalisadak | Straight, wide and planned. Here even rows are right: what matters is the line of fronts, the arcades and the gates |
| Parks and open ground: Tundikhel, Ratna Park | Edges, trees, railings and who uses it |

## How Thamel was made, and made again

Thamel was built twice and then mended three times. The order that worked, and what each step put right:

**The first try, turned down.** It was built from written descriptions, a flat map that had run several streets together, and guesses. Streets were up to twice too wide, houses one to four floors, stone slabs everywhere, one or two boards to a shop, the guest house the wrong colour, something on nearly every roof. "It doesn't feel like Thamel, feels like some other place."

**The second, from the beginning:**

1. **Pictures.** About two thousand, in folders by place: streets, fronts, signs, roofs, night, each landmark, from above. Searches bring in other cities and made-up pictures: those were set aside.
2. **Looking, and writing down only what they show**, with the number of the picture, the widths measured off the real houses, and a list of what is not known (`LOOKED.md`).
3. **A table of what was built beside what is real.** It showed at once why the first try felt wrong.
4. **The real ground.** Streets and about 560 houses based on OpenStreetMap, evened a little, houses drawn up to the street and to each other, the known places given their room. A flat map to look at.
5. **What makes it Thamel, in the order it strikes the eye**: boards on every floor, the narrow slot of a street, wires, goods hung out, asphalt, then the fronts.
6. **The places everybody knows**, each from its own pictures: the chowk's corner houses, the guest house, Mandala Street, Chhaya Center, Bhagwan Bahal, the courtyard restaurants. Then the roofs, where a few are whole restaurants and the rest nearly bare.
7. **The game's picture beside the photograph**, from about the same spot, and the differences mended.

**After the owner had walked in it:**

| What they said | What was wrong | What was done |
|---|---|---|
| "What is this transparent thing that follows me?" | Houses were opened up round the player, asked about only in passing | Taken out |
| "A bit too narrow", "we need playability too" | Streets at their real width | About a quarter to a third wider |
| "Places I'd fall into and get stuck" | Two houses were drawn but not solid; gaps between houses had no way out | Outlines cleaned, gaps built over |
| "Wires are going inside the houses", "get into boards" | Wires ran straight from pole to pole; boards were hung without looking | Wires only over open street; no board where a wire, pole, balcony or other board is |
| "Random boards on the roofs" | Loose tin sheets and stains | Taken off |
| "Takes so long to load" | A check for flickering surfaces took 25 of 33 seconds | Left out for these houses: under 6 seconds |

**So, next time:**

- Do steps 1 to 4 before any 3D. Skipping them cost the whole first try.
- Start streets a quarter to a third wider than life.
- Before showing it: is every house solid, is there a way out of every gap, does anything pass through anything else, how long does it load?
- Give the link once it can be walked in. The five faults above were found in minutes of walking, after hours of looking at pictures of it.
- Anything that changes how a player sees or moves is asked about by itself, in plain words.

## For whoever builds the next one

- **What is shared**: `src/map/packed.ts`, `rooftops.ts`, `paving.ts` and, since Thamel, `quarter.ts` (heights, colours, the order of the floor, handing it all out in parcels). Roofs, flagstones and bricks are drawn by `render/ason.ts` for both, each with its own colours. Fronts are each place's own: `render/ason.ts` and `asontrades.ts`, `render/thamel.ts`. `maps/ason.ts` still has copies of what is now in `quarter.ts`.
- **Dividing the land** was done by a program of its own, and is the slowest part to get right. It is not in the project: `~/Desktop/work/kathmandu-map/areas/trials/land-divided/cut.ts`, which is tied to Ason and has to be made general. Ason's result, with its streets, is `maps/ason.land.json`.
- In the same folder: `roof-kinds.py` reads roofs off the satellite picture, `reach.ts` counts the houses a person can reach, and `old-house-rule/` is the first, wrong rule (it made everything rectangular).
- Scale: 0.277 blocks to a metre, so a block is about 3.6 m. Ason's houses cover 4 to 9 square blocks, 6 in the middle.
- **Learned at Thamel, the hard way**: gather the pictures first, hundreds of them, write down only what they show, and ask about the rest. A place drawn from descriptions was turned down whole. Take the real streets and houses from OpenStreetMap as they are and measure the widths (`areas/trials/thamel/real.py`, `land.ts`); this also does away with dividing the land by hand.
- **Tall houses on narrow streets**: no see-through houses. That was tried at Thamel and turned down. Show the owner any change to the camera or to how a player sees before building on it.
- **Work in a copy of the project** with a page server of its own, so that the owner's game keeps running; before copying back, see what other chats have changed in the same files meanwhile.
- Look at it at full quality: when the start is slow the game lowers its own quality and leaves the shadows out.
- People and pigeons still go through each other. That is to be solved once for the whole game.
