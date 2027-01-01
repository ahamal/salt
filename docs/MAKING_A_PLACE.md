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
12. **Flat map first, then walls.** A yes on one flat drawing saved more time than anything else. Nine tries in 3D before it were thrown away.
13. **Find the faults first.** Most showed only close up: at corners, joins, roof edges, backs. Each was mended in the rule, and the important ones now stop the map from building.
14. **One place until it is right.** Then the next.

## The prompt

Put the place's name in, and take out what does not apply.

```text
Make <PLACE> in Amaravati as good as Ason.

Read first: CLAUDE.md, docs/HANDOFF.md, docs/MAKING_A_PLACE.md, docs/LEVEL_DESIGN.md, docs/ART.md. Then open Ason (?flavor=kathmandu&map=ason&view=1&at=48,46) and read how it is made: maps/ason.ts, src/map/{packed,rooftops,paving,ason}.ts, src/render/{ason,asontrades,asonlife}.ts. Make this place only, as a map of its own. Change no other map.

Aim: somebody from Kathmandu knows it at a glance, and it is good to play in. Familiar before accurate; playable before both.

STEP 1. STUDY IT. Write nothing yet.
- The real streets, outlines and lanes from OpenStreetMap (keep the credit).
- At least 30 photographs, each checked to be of this very place: from the ground, from a roof, old and new, no earthquake damage. And the satellite picture. They are for reference only and are never published.
- What it is known for: landmarks, trades and where each is, people, festivals, customs, legends, what is underfoot. Say where you read it.
- What kind of place it is: old bazaar, palace square, temple or stupa ground, river bank, tourist streets, modern avenue, park. Packed houses and gullies belong to the old town only. For the other kinds, say what takes their place.
Give me one page: what makes it itself (at most 7 things), what you would leave out, and anything you could not find out.

STEP 2. ONE FLAT MAP. Stop and wait for my yes.
- Keep the real street angles and the shape of the square. Widen them for play; do not straighten or even them out.
- Divide the whole land between the streets into houses that share walls. Four or five sides, house-like, some very thin, none sharp or skewed, no scraps, no gaps.
- Every house can be walked up to. Add a gully only where there is no other way, after the houses, real ones first. Dead ends are fine.
- Open ground only where it is meant.
- Colour what is real, what you added and what you guessed. Check it yourself before I see it.

STEP 3. RAISE IT.
- One roof to each house, of the kind the real house there has (tiled with a ridge and gables, flat terrace, metal sheets, or whatever this place has). Write down what you guessed.
- No two that touch have the same height or wall colour. A house on the south side of a street has one floor over its shop.
- Landmarks drawn from photographs of each, from the same side as the photograph.
- Paving as it really is there, turning with the street, calm from above. Bricks small.
- What is shared with Ason goes into shared files. Copy nothing.

STEP 4. GIVE IT ITS LIFE.
- Shops by what is really sold on each street, no two neighbours alike.
- From the page in step 1, add the few things that are truly this place's and suit play. At least one that moves, and one that answers the player.
- People who belong there, as thick or as thin as it really is. Nobody walks through a stall or a landmark.
- Nothing invented, no clichés, nothing that only adds noise from above.

STEP 5. FIND THE FAULTS BEFORE I DO.
- Look from above, from where the player stands, and close up at corners, roof joins, edges, backs, gully ends and the outer row. Ask of each picture: what is wrong here?
- Mend the rule, not the one house. Make the map refuse to build if roofs have holes or a house is swallowed.
- Count: houses a person can reach (all), starting places that work (all), frames a second.
- Put it beside a photograph from the same spot, and say what still differs.

THEN SHOW ME: the link, three pictures (from above, the middle, close up), what you guessed, what is not done, and one question. Short and in plain words.

Rules: type check and map build only, no test suites unless I ask. Commit, push and deploy only when I ask, naming the files. Never drop a part of the city without telling me. If I say something must never happen, make it a check. Do not start another place.
```

## By kind of place

| Kind | What takes the place of packed houses and gullies |
|---|---|
| Old bazaar: Indra Chowk, Kel Tole, Bangemudha, Naradevi | As Ason |
| Palace squares: Basantapur, Patan Durbar | Temples on their plinths and the gaps between them; houses only round the edge. Draw the big temples first |
| Stupas: Boudha, Swayambhu | The ring and the way people walk round it; the houses face inward. At Swayambhu, the hill and its steps |
| River and temples: Pashupati, Teku | The bank, its steps and the crossings |
| Thamel | Packed, but taller and newer: signs, cafés on roofs, shop boards |
| New Road, Durbar Marg, Putalisadak | Straight, wide and planned. Here even rows are right: what matters is the line of fronts, the arcades and the gates |
| Parks and open ground: Tundikhel, Ratna Park | Edges, trees, railings and who uses it |

## For whoever builds the next one

- **First job: make Ason's parts shared.** `src/map/packed.ts`, `rooftops.ts` and `paving.ts` already are. The fronts, walls, roofs and floor in `src/render/ason.ts` and the trades in `asontrades.ts` are still Ason's own, and so are parts of `maps/ason.ts` (heights, colours, which trade goes where, the order of the floor).
- **Dividing the land** was done by a program of its own, and is the slowest part to get right. It is not in the project: `~/Desktop/work/kathmandu-map/areas/trials/land-divided/cut.ts`, which is tied to Ason and has to be made general. Ason's result, with its streets, is `maps/ason.land.json`.
- In the same folder: `roof-kinds.py` reads roofs off the satellite picture, `reach.ts` counts the houses a person can reach, and `old-house-rule/` is the first, wrong rule (it made everything rectangular).
- Scale: 0.277 blocks to a metre, so a block is about 3.6 m. Ason's houses cover 4 to 9 square blocks, 6 in the middle.
- People and pigeons still go through each other. That is to be solved once for the whole game.
