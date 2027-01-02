# Finish Kathmandu

**Where any other document or note says something else, this one wins.**

The owner's brief for finishing the whole city without being asked anything. Read this and [CITY.md](CITY.md) at the start, and both again every time your memory of this work has been cut short. Together they are the whole memory of the job.

**To start it** (the owner), in a new session in the `salt` folder:

```text
/loop Finish the whole map of Kathmandu in this game, end to end, without asking me anything. Make it the city as somebody fond of it remembers it: fast to load, fun to play in, recognised at a glance. Not the accurate map.

Read docs/FINISH_KATHMANDU.md (how) and docs/CITY.md (where things stand) first, and both again whenever your memory has been cut short. Then take the first unfinished step in CITY.md, finish it until its "done when" is true, write down where things stand, show me two or three pictures, and go straight on to the next. Don't redo what is marked done, and look at real pictures before drawing any place. You are finished when part 11 is true.

Every decision is yours: when something is unclear, choose, write it down and carry on. You may use subagents and workflows, download reference photos, work in a worktree, and commit, merge and push to main after each finished step. Don't deploy, spend money, or delete maps, photos or anybody's work.
```

If it ever stops, send the same message again. It carries on from CITY.md.

1. [What I want](#1-what-i-want)
2. [What made Ason and Thamel work](#2-what-made-ason-and-thamel-work)
3. [What has kept going wrong](#3-what-has-kept-going-wrong)
4. [Why the pieces never fitted together](#4-why-the-pieces-never-fitted-together)
5. [What is there already](#5-what-is-there-already)
6. [The work, in order](#6-the-work-in-order)
7. [One quarter, from start to finish](#7-one-quarter-from-start-to-finish)
8. [The numbers](#8-the-numbers)
9. [Decided, so that you needn't ask](#9-decided-so-that-you-neednt-ask)
10. [How to work](#10-how-to-work)
11. [Finished means](#11-finished-means)

---

## 1. What I want

So here's the thing. It feels like we're dealing with amnesia with the entire map. A lot of places are done and redone. A lot of maps were created and recreated. "Narrow streets", then "wide enough to play in", has been said way too many times. Things get built out of imagination, they drift too far, only then is the internet searched for pictures, and then they're rebuilt. That has been done way too many times too. Too eager to build, not enough memory of what's been said.

So listen to this very carefully. **We're going to finish the map of Kathmandu, end to end, everything, without my input.**

We don't want accuracy. We want familiarity and playability. People should instantly recognise it when they see it, and want to run around in it. We've built a lot of pieces already, perhaps enough to complete Kathmandu. The stitching is what's missing. And the pieces are a bit too accurate: not really playable, with too much meaningless clutter, because of how Kathmandu is.

**Hold on to this picture all the way through: Kathmandu as it is remembered by a person who is fond of the city. Not the accurate map.** Things got better the moment I said that. When such a person draws it:

- the places that matter come out **bigger**;
- the parts that don't matter are **left out**;
- the streets come out **more aligned** than they really are;
- and what they loved is there: the crowd at Ason, the boards in Thamel, the restaurant in a courtyard that you'd never find twice.

Whenever something is in doubt, ask what that person would draw.

**If it isn't adding character, it isn't important, and it probably takes away from the game.** The accurate Pashupati and Boudha show what happens otherwise. Random houses everywhere, dirty water and the rest are all true, and all noise. They kill the emphasis: nobody can tell what to look at. So everything has to earn its place by making somewhere more itself, or more fun to play in. The rest stays out, however real it is.

When two things pull apart, this is the order:

1. It loads fast and runs smoothly.
2. It is fun to play in.
3. It is familiar.
4. It is calm to look at.
5. It is accurate.

Run this like the head of a studio. You decide, you write the decision down, you keep going. Breadth before depth: one whole city that is good everywhere beats three perfect squares. If something has to give, give up how much care the outer city gets. Never the loading, and never the great places.

## 2. What made Ason and Thamel work

Ason and then Thamel got good once these were in place. Every place gets all of them, in this order:

1. **Ask what makes it itself.** What makes Thamel Thamel? Not a list of everything there. The few things without which it would be somewhere else.
2. **Look at actual pictures** instead of working from imagination. Many of them, from the street and from above, before drawing each kind of thing.
3. **Look at the actual map**, at how the roads are laid out: their real angles, where they meet, how a square opens out.
4. **Look at the actual houses**: where they stand, how narrow they are in front and how deep they go, how they touch.
5. **Understand why it is like that.** The land between the streets was one piece, divided among families again and again. So houses share walls and nothing is left over. A gully is whatever was left for reaching a door. Open ground is a square or a courtyard, there on purpose, or it isn't there.
6. **Then draw it from fond memory.** Bigger, less, and more aligned. Small wobbles in a street go; its big angles stay, because they are what makes Ason Ason. When I saw the north-west drawn that way I said yes at once.

The answer to the first question looks like this:

| | What makes it itself |
|---|---|
| **Ason** | Six streets meeting at odd angles; the gilded temple of Annapurna; a crowd round sellers sitting on the ground; each lane with its own trade; the stone where the fish fell; old brick houses leaning in |
| **Thamel** | A narrow street under boards up to the top floors; goods hung out down to the road; tangles of wire; restaurants on the roofs, where the nightlife is; restaurants in courtyards behind the houses; the Guest House behind its gate; trekkers |

The roads and gullies got good once they were traced from the real ones. Every gully that was made up, or cut in to break up a block, looked wrong.

Whenever one of these was skipped, the place was built again. Ason took at least six goes and Thamel two.

## 3. What has kept going wrong

| What happened | How often | What to do instead |
|---|---|---|
| A new map was started | Five cities, K1 to K4 and a trial | One map, `amaravati`, and it is the last. Nothing finished is started again. It is mended where it stands |
| A new plan was written | Five of them, 2,000 lines | No new plans. This file says how, CITY.md says where things stand |
| Everything real went in | The accurate Pashupati, Boudha and the rest | Only what adds character comes across (the table in part 7). One thing leads the eye |
| Places grew as detail was added | Ason grew until it covered the spot where Indra Chowk stands on K4 | Every place has a plot with fixed edges, and detail grows inward (part 4) |
| Building began before looking | Ason, Basantapur, Thamel | No drawing code for a quarter until its page of what the pictures show is written (part 7) |
| One remark was applied everywhere | "Don't overcorrect", more than anything else I've said | Part 8 settles wide or narrow, tall or low, busy or calm. Stay inside it and don't argue it again |
| It was polished before it was walked in | Thamel: hours of polish, then five faults found in minutes of walking | Walk it with the game's own camera first. Polish second |
| Something nobody asked for turned up | Houses you could see through | No new mechanics, and the camera is not touched |
| Small changes took minutes | Checks, pictures, notes after every one | The limits in part 10 |
| Two chats wrote over each other | Twice in one night | Look at what changed in a file before copying over it |

## 4. Why the pieces never fitted together

Nobody had put these numbers side by side. Everything drawn in detail (Ason, Thamel, Basantapur, Patan and all 33 other areas) is at **one scale: 0.277 blocks to a metre, so a block is 3.6 metres.** K4, the city they were meant to go into, is squeezed two to five times tighter.

| From Ason to | Real, at the scale everything is drawn in | On K4 | On the north-west map I said yes to |
|---|---|---|---|
| Dharahara | 205 blocks | 85 | |
| Thamel Chowk | 215 | 63 | 140 |
| Swayambhu | 695 | 177 | 334 |
| Patan Durbar | 1,098 | 246 | |
| Boudha | 1,426 | 256 | |

So nothing we have drawn can ever fit in K4, and a city at full size would be 2,000 blocks across and mostly dull. The north-west map found the answer without saying so:

**Places keep their full size, or come out bigger. The ground between them is pressed together.** It is the fond memory again, in numbers.

- **Inside a quarter**, distances are about two thirds to three quarters of the real ones.
- **Between quarters**, keep only as much as holds something to remember on the way. The dull stretches go.
- **Nothing changes sides.** What is east of something stays east of it, and the rivers stay between what they are between.
- **The middle of a great place grows.** Ason's open square was about 6 blocks across in the accurate drawing and is 16 now.
- **Squeeze emptiness, never a place.** If it doesn't fit, move it along. Don't shrink it.

### Every place has a plot, and keeps to it

Places get bigger once detail goes in. Streets are widened to play in, a temple wants room round it, a courtyard is added, and the edge creeps outward until it stands on the neighbour. Do all the growing once, on the flat map, where it costs minutes:

- **Draw the flat map at its final widths.** Streets, squares and the clear ground round great places are already as wide as part 8 wants them. Nothing waits to be widened later.
- **Give each of the 13 quarters its plot**, and each place inside it an outline of its own. A plot is an outline with room to spare inside it. A fifth for a great place, a tenth for an ordinary one, taken up by plain houses that can go.
- **Fix the joins**: every spot where a street crosses the plot's edge, with its place, its direction and its width. Two neighbours share a join, and that is what makes them fit.
- **Leave no ground without an owner.** The plots cover the whole city and touch each other. What lies between two great places, the ordinary streets where a player spends most of the time, belongs to one quarter or the other and is built with it. A blank patch is ground nobody was given.
- **Mark the line between quarters** with something real: a wide road, a bridge, a gate, a change of ground. Colours and kinds of house change there, or over the last few houses before it, never in the middle of a row.
- **From then on detail grows inward.** When something needs room, plain houses give way first, then whatever adds the least. The edge and the joins don't move, and a neighbour is never pushed. It works: Thamel's streets were widened by a third and the map didn't grow by a block, because the houses behind them gave way.
- **Weight is part of the plot.** Each has its share of triangles too. Something new comes in, something else goes out.

Plots change only once after they are drawn: when the plain city is trimmed at the end of step 4, before any detail. If a great place truly can't be itself inside its plot, that is the time to say so.

There is one frame for everything: Ason's middle is nought, x runs east and y south, in blocks. CITY.md says where each finished place sits in it. K4 is only good for which places exist and what lies beside what.

## 5. What is there already

Use it. Don't draw it again. `T` is `~/Desktop/work/kathmandu-map`.

| What | Where | Good to know |
|---|---|---|
| The real map of the whole city | `T/areas/osm/all.pkl` | 233,000 buildings and 18,700 streets and paths, from Swayambhu to past the airport and down to Patan. Nothing needs inventing |
| The flat map of the north-west, which I said yes to | `T/areas/trials/north-west/`: `town.json`, `houses.json`. Pictures: `T/areas/drawn/north-west-from-memory-2.png`, `north-west-real-houses.png` | 3,802 houses, real gullies, 30 courtyards to come upon. `places.md` says what is in each |
| How that map was made | the same folder: `memory.py`, `hidden.py`, `gullies.py`, `town.py` | `T/k3/layout.py` bends the whole real city smoothly through fixed points: give it new ones |
| Ground for one quarter from the real map | `T/areas/trials/thamel/`: `real.py`, `land.ts`, `draw.py` | Takes two minutes for Thamel. Compare only neighbours and it will take seconds |
| Ason, Thamel, Basantapur, built | `maps/ason.ts`, `maps/thamel.ts`, `maps/durbar.ts` | Ason is the one to match. Basantapur's layout is settled with me: dress it, don't move it |
| Nearly every landmark, drawn | `src/render/areas/`, `basantapur/`, `patan/`. Look at them on `/places.html?place=<area>` | 342 named models. Each area knows its middle in latitude and longitude. They can't be walked on yet, and most are too heavy |
| Photographs | `T/places/by-place/` (1,740), `T/areas/thamel-pictures/` (1,998) | Look here before the internet |
| People, vehicles, shop goods | 60 kinds of street people in `art/citizens.ts`; `asontrades.ts`; `areas/thamel/street.ts` | |
| What each quarter should be like | [AMARAVATI_DESIGNED.md](AMARAVATI_DESIGNED.md), parts 9 to 14 | Its widths and heights are out of date: part 8 here wins. Its rule against wires and signs holds everywhere but Thamel |

## 6. The work, in order

Each step leaves something that works, is written into CITY.md, and is committed and pushed. Don't begin one before the last meets its "done when". If something in it still fails after two honest goes, write it under "Left over" with the reason and go on. That goes for part 11 too.

### Step 0. Memory

No building. Read this file, CITY.md, [WHAT_THE_OWNER_SAID.md](WHAT_THE_OWNER_SAID.md) and [MAKING_A_PLACE.md](MAKING_A_PLACE.md). Nothing else until a step needs it.

If this file, CITY.md, WHAT_THE_OWNER_SAID.md and MAKING_A_PLACE.md aren't committed yet, commit them before anything else, by name. A worktree only has what is committed, and without them you'd be working with no memory at all.

Then end the amnesia. Move KATHMANDU.md, KATHMANDU_PLAN.md, K4.md and K4_DETAIL.md to `docs/archive/` and mend the links to them. Cut FINISHING_KATHMANDU.md down to what this job leaves out: night, weather, sound, story, phones, online play. Mend HANDOFF.md where it says things that are no longer so: that K4 is the map being built on, that houses are square and in orderly rows, that each place waits for my word. Put one line in CLAUDE.md that sends whoever works on the city here and to CITY.md before anything else.

**Done when** a stranger who reads only CLAUDE.md would find the next thing to do within two minutes.

### Step 1. Loading, before anything is added

We're both slowed down by loading, on every single change, and a bigger city makes it worse. Measured on 2 January 2027 on this Mac, from opening the page to walking: **K4 6.8 seconds, Thamel 7.2, Ason 12.6.**

| Where it goes | Cost | What to do |
|---|---|---|
| The check that keeps surfaces from flickering, `art/settle.ts` | 7.4 of Ason's 12.6 seconds. It was 25 of Thamel's 33 | Once, when the map is built. Never in the browser |
| Every house is drawn at the start, near or far, `buildBlocks` in `blocks.ts` | Over 2 seconds for one quarter | Draw in tiles, nearest first, and let go of what is far behind |
| The path-finder's working memory, `sim/nav.ts` | 23 bytes for every cell of the city, 100 MB on K4, for a search that touches a few thousand | Keep only what a search is using. Work out where one can stand when the map is built (0.8 seconds on K4) |
| Unpacking the map, first use of each material, setting up sound | 1.2, 0.8 and about 0.5 seconds | Unpack by tile, warm materials up behind the cover, sound after the first picture |
| While developing: 175 loose script files, and every map rebuilt by `npm run dev` | 1 to 3 seconds, and minutes | Build only what changed |

Progressive loading, baked: near tiles first and in full, far ones simple, never a blank. "Baked" can mean finished tiles stored when the map is built, or tiles made in the background as one comes near. Try both on Thamel and keep whichever shows the first picture sooner. Two facts to weigh: Thamel's drawing already runs outside the browser, in 3 seconds; and its 560 houses are about 1.8 million triangles, so a whole city as heavy as that is out of the question either way.

Two limits to lift on the way: free-shaped walls are numbered in 16 bits (`sList` in `sim/world.ts`), so a map can hold 65,535 of them and goes wrong silently after that; K4 has 15,140. And online play sends where everybody is in 16 bits (`POS` in `net/protocol.ts`), which stops at 655 blocks: east or south of that, players and things would all be put on one line. Look for other limits of the kind, for props as well. And bring the tools of part 7 into `tools/`, as it says there.

Time it from opening the page until what is near is drawn and a key moves the player. `prof.mjs` stops a little sooner, and so do the three times above.

**Done when**, on this Mac:
- Ason, Thamel and K4 go from opening the page to walking in under 3 seconds;
- a trial city of 1,000 by 900 blocks, full of plain houses, does too, in under 600 MB, and can be driven across with no stop longer than a twentieth of a second;
- changing one place and seeing it takes under 10 seconds;
- Ason and Thamel look as they did.

If two honest tries can't hold a city that size, make the city smaller, not the loading slower.

### Step 2. The first stitch

Start `amaravati`, in `maps/amaravati.ts`, with its data in `.json` files beside it. `T` isn't in git, so whatever the game is built from has to be copied into `maps/`. It grows out of Ason. Its ground is the north-west map I've already said yes to. Put Ason, Basantapur and Thamel in at full size, and raise the houses between them, plain, with Ason's parts. Where the flat map and a built place disagree, the built place wins and the flat map makes room. My yes was to how that map feels, not to every lane on it: what turns out to be filler when you join things up can go.

Settle here, once, how a place goes into the city, because every later one goes in the same way. A place is a file of its own, drawn about its own middle. The city only says where it stands. So one file serves both: `?map=ason` still opens Ason alone, which is quick to work on, and the city shows the same Ason in its place. Nothing is ever copied into the city and changed there.

This is nearer than it looks. Ason and Thamel are both worked out from their own middle and put in place by one pair of numbers, `X` and `Y`, which their drawing code is handed as well. K4 already takes Basantapur in as a piece (`layCity`, in `maps/k4.ts`). What has to change in `maps/ason.ts` and `maps/thamel.ts`:

- They build a whole world each. They should hand over their shapes and drawn parts for a given `X` and `Y`, and the city builds one world out of all of them.
- **Leave their surroundings behind.** The road called "Round the outside" and the grass under everything are there only because each stands alone. In the city they would run a ring road through the old town.
- **Mark only their own walls.** Both set `skinned` on every plain wall in the whole map, which means "something else draws this". In the city that would make every other quarter's houses invisible and still solid.
- Their streets stop at their own edge. They must run on into the flat map's streets, at the same width and direction.

This is the proof of everything else, and the first time our best pieces will ever have stood together.

**Done when** I could run from Thamel Chowk through Thahiti and Ason to Indra Chowk and Basantapur, and drive back up Kantipath, with no gap, no seam and nowhere to get stuck, on roads that traffic, bots and police follow from one place into the next, and step 1's numbers still hold.

### Step 3. The rest of the city, flat

**First, for every quarter, write down what makes it itself**: five to seven things, a line each, from a first look at its pictures, and how much ground each of them needs. Do the same once for the city as a whole: what makes Kathmandu Kathmandu? These lists decide which places come out bigger, what is left out and how large each plot is. They go into CITY.md with the plots. Without them you'd be sizing plots blind, and that is how places end up outgrowing them.

Then carry the same map east and south in the same way: real streets, drawn from fond memory, then real gullies, then houses. One picture from above with everything on it, each place at its full size and every street at its final width. Draw every plot and every join on it, and write them into CITY.md: they are what the rest of the work is built on. About 950 by 850 blocks should hold it. Smaller is better.

Check it yourself before building on it. Every place of CITY.md is there. Each is on the right side of its neighbours and of the rivers. No two plots overlap. Part 8 holds. There is a road loop for cars, and between any two great places both a road and a way no car can follow. Then show it without names to a helper who knows nothing of this, and ask what city it is and where its old town, palace, parks and stupas are. Mend what that shows, once, and go on.

**Done when** it passes, and the picture is in `T/areas/drawn/` and linked from CITY.md.

### Step 4. The whole city, standing

All of it, plain but complete: ground, roads, bridges, rivers, hills, parks, every house in its quarter's colours, every landmark in its place in a light version, traffic, people, starting points, names on the map. From here on there is always one whole city and it only gets better. If the work stops at any moment, I have a city.

Make two tools first, since they save the most work here. One makes a landmark solid from its own drawing: what it covers at knee, chest and roof height, its steps as steps. The other makes its light version, by leaving out its smallest parts. Ninety landmarks by hand would be ninety chances to get stuck.

**Then trim it, once, before any detail goes in.** A flat map can't tell you what is dull; walking it can. Go through the plain city and take out filler: a street that does the same job as the one beside it, a block that is only more houses, a stretch where nothing is remembered and nothing happens. Close the gap by moving the neighbours together, and bring the plots and joins in CITY.md up to date. From here they are fixed.

Don't overdo it. Ordinary streets between places aren't filler: they are what makes arriving somewhere feel like arriving. Every place in CITY.md stays, and so does a second way round. If in doubt, leave it in.

**Done when** the check in part 7 passes for the whole map, it has been trimmed, and you have driven the ring and walked from Boudha to Swayambhu with the game's own camera.

### Step 5. Quarter by quarter

By part 7, in this order, which is the order people meet them in:

1. **The old town**: Rani Pokhari to Ason, Kel Tole, Indra Chowk, Makhan, Basantapur. This walk is better than anything else in the city. Then the squares north and west of it.
2. **Thamel**, joined on, with the Garden of Dreams. The houses on the south side of its streets come down (part 8), and it gets the courtyard restaurants it still lacks: CITY.md says which.
3. **Rani Pokhari and the parks.**
4. **New Road and Dharahara.**
5. **Patan.**
6. **Boudha.**
7. **Swayambhu.**
8. **Pashupati.**
9. **The palace side**: Narayanhiti, Durbar Marg, Lazimpat.
10. **The south of the old town, and the river.**
11. **The east side**: Singha Durbar, Maitighar, Baneshwor.
12. **Across the river**: Pulchowk, Jhamsikhel, the zoo.
13. **The ends**: the airport, the university, Balaju, the ring road, and what you see at the edge.

The first eight get full care. The rest get the great place among them done well and everything else plain and right.

### Step 6. Making it fun

By part 3 of [LEVEL_DESIGN.md](LEVEL_DESIGN.md), with what the game already has. Eight fighting grounds: the old town, Thamel, the parks, Basantapur, New Road, Patan, Boudha, Swayambhu. Each has three ways in, one that no car can use; things to hide behind that belong there; a loop; one run over low roofs; starting places; something worth finding. A chase on foot through the courts, and one by car round the parks. Traffic, police and bots that find their way everywhere.

**Done when** bots have played a match on each ground without getting stuck, and you have played each as a player.

### Step 7. The last walk

All of it once more as a stranger would meet it, from the airport to Swayambhu. Mend the worst twenty things. Then part 11.

## 7. One quarter, from start to finish

1. **Remember.** Its rows in CITY.md, its piece of AMARAVATI_DESIGNED part 11, its drawings on `/places.html`, and anything already noted about it.
2. **Ask what makes it itself, and look.** Start from the answer written in step 3, and let more pictures correct it. The photographs on the disk first. The internet only for what they don't show, or where there are fewer than ten good ones. From the street, from above, from several sides. Never pictures of earthquake damage. Then write `LOOKED.md` in its folder, one page: the five to seven things that make it itself, each with the picture that shows it; what is real but only clutter; its colours, ground, houses and trades; and what isn't known. If that page is already there, don't look again.
3. **Ground.** Streets, squares, gullies and houses from the flat map, inside the plot, meeting every join. Every house and wall solid.
4. **Landmarks.** The ones already drawn, made lighter and solid. Take what makes the place itself and leave the rest of the accurate drawing behind (the table below). Give each great place a ring of calm: clear ground, then one row of plain, low houses that face it. Draw new only what is missing, and only from pictures.
5. **Houses.** One small set of parts for the quarter, six or seven kinds. Difference comes from height, colour and roof.
6. **Life.** Its one loud thing (part 8), the right people, the shops that are really there, and one or two things to come upon. What is neither fun nor familiar stays out.
7. **Play.** What step 6 will need: ways in, cover, a loop, a low roof.
8. **Walk it.** As a player, with the game's own camera, at ten spots in one browser session, and once by car. Cross every join into the next quarter and back: the seams are where a city comes apart. Run the check. Write the faults down, worst first, and mend them. Look once more. Stop.
9. **A stranger's eye.** Show two pictures without names to a helper who has read none of this: "Which city is this, and which place in it? What tells you? What did you look at first? What looks wrong?" If they can't tell, one of the five to seven things is missing: put it in. If they looked at something else before the great place, there is too much round it: take something out. Once.
10. **Write it down, commit, push.**

**What comes across from the accurate drawings:**

| | Comes across | Stays behind |
|---|---|---|
| **Everywhere** | Temples, stupas, palaces, towers, gates, statues; steps, ponds, old stone taps, big trees; carved windows and doors; what is sold, and by whom | Ordinary houses at their real angles, tanks, wires, rubbish, dirt, loose flags, flocks, hundreds of people at once, the far city behind |
| **Pashupati** | The gilded temple and its great bull, the steps down both banks, the two stone bridges, the row of fifteen stone shrines, the wooded hill, sadhus, bells | The houses crowding in behind it, the grey water. The river is clean |
| **Boudha** | The white stupa on its terraces, the eyes, the wall of prayer wheels, people walking round it, one calm ring of houses that face it, the gate | All the town beyond the ring, but for one quiet lane of monasteries |
| **Swayambhu** | The dome and its eyes, the long stair, the wooded hill, monkeys, the view | The buildings packed round the dome, and most of the houses at the foot |
| **Any other place** | Its five to seven things | Whatever didn't make that list |

The stranger has to be a real one. Your own helpers are shown notes that name Ason and Thamel. So copy the pictures to a new folder outside `~/Desktop/work`, call them `1.jpg`, `2.jpg`, and ask from there: `claude -p "Look at 1.jpg. Which city is this, and which place in it? ..." --allowedTools Read`. If that says it isn't signed in, don't ask me: use an ordinary helper, give it the numbered pictures and nothing else, tell it not to go by any notes it was given, and count an answer only if it can point to what in the picture tells it. The same goes for step 3 and part 11.

**Two rounds at most** at 8 and at 9. What is left goes under "Left over" in CITY.md, and you go on.

**The check** is one script, under 15 seconds for a quarter. Two parts of it exist, for Thamel only: `stuck.ts` and `reach.ts`. Step 1 brings them into `tools/` and step 2 writes the rest. It says whether every house and landmark is solid; whether there is anywhere to fall in with no way out; whether anything passes through anything else, wires, boards and trees as well; whether every house can be walked up to; whether every street meets its join and nothing has crossed the plot's edge; and whether part 8 holds.

**Tools that work today**, in `T/areas/trials/thamel/`. They only look at port 5183 and the main folder, so from a worktree they'd show you the old game. In step 1, move them to `tools/` and let them be told the map, the folder and the port. Node is at `~/.nvm/versions/node/v22.22.1/bin`.

| | |
|---|---|
| Look at a map | `http://localhost:5183/?flavor=kathmandu&map=<id>&view=1&at=<x>,<y>` |
| Build one map | `npx tsx tools/compile-maps.ts <id>` |
| Take pictures without a window | `AT=67,68 WAIT=6000 node shootj.mjs thamel street=play above=67,61,26,0.74,3`. `play` is the game's own camera; the numbers are x, y, how far off, lean, height. They land in `shots/` |
| Where loading time goes | `AT=67,68 node prof.mjs thamel` |
| Places with no way out | `npx tsx stuck.ts` |
| What can be walked to | `npx tsx reach.ts` |

**What to give a helper who builds a quarter:**

```text
You are building one quarter of a game's Kathmandu: <QUARTER>.
Read docs/FINISH_KATHMANDU.md parts 1, 2, 4, 7 and 8, and <QUARTER>'s rows in docs/CITY.md. Read anything else only if those name it.
Your files: <FILES>. Touch no others.
Your plot: <OUTLINE, JOINS, TRIANGLES>. Nothing you do moves them. If you need room, plain houses give way.
Already there: <DRAWINGS, PHOTOGRAPHS, LOOKED.md>.
Done means: <THE CHECK PASSES, TEN PICTURES FROM THE GAME'S CAMERA, LOOKED.md WRITTEN>.
Answer in under 200 words: what is built, what you guessed, what is left over, the check's numbers, where the pictures are.
```

## 8. The numbers

These end the arguments about narrow and wide. They come from what I've said yes to. Inside them, choose. Don't go outside.

**Ways**, in blocks, wall to wall. A block is 3.6 metres; a person is 0.4 across, a car 0.8.

| Way | Wide |
|---|---|
| Ring road, Kantipath, Durbar Marg | 6 to 8 |
| New Road, Tridevi Marg | 4.8 to 5.5 |
| Any other road for cars | 4.6 to 6 |
| Market street: Ason's six, the old road to Indra Chowk | 3.4 to 4.2 |
| Ordinary street in the old town, Thamel, Patan | 2.8 to 3.4 |
| Lane | 2.2 to 2.8 |
| Gully | 1.5 to 1.8. In Thamel 1.8 |
| Small square, middle square | 8 to 12, 12 to 18. Ason is 16 |
| The open ground of a great place: Basantapur, Patan, Boudha | 20 to 30 |

**Heights.** The camera looks from the south, and a house hides most of its own height behind it. So only the houses on the **south side** of a street have to be low: two floors, or three where the street is 3 blocks wide or more. Ason works this way. The other sides stay as tall as the real ones, because tall houses full of boards are what makes Thamel Thamel. Three floors are about 3.1 blocks, four about 4. Landmarks are as tall as they need to be.

**Distance.** In the middle of the city, something worth stopping for every 20 to 40 blocks. Further out, something to know the spot by every 60 to 80.

**On one screen:**

| What | At most |
|---|---|
| Houses | 20. In the old town, Thamel and Patan 40 |
| Landmarks | 1 great one, 2 lesser. The great one has the strongest shape and the strongest colour |
| Wall colours | 3, from the quarter's set |
| People walking | 6 to 12. At Ason 30 to 40 |
| Roofs with anything on them | 1 in 4. Nothing loose, nothing flat lying about |
| Triangles in view | 450,000 |

An ordinary house is about 1,000 triangles near and 50 far. Thamel's are about 3,300, and only Thamel's may be.

**One loud thing to a quarter.** Clutter is many good things at once, so each quarter gets one and everywhere else is calm. No wires, loose flags or rows of tanks anywhere they aren't named here, and one board to a shop.

| Quarter | Its loud thing |
|---|---|
| Ason | The crowd and the market |
| Indra Chowk | Beads and shawls |
| Basantapur | Pigeons before Kasthamandap |
| Thamel | Boards and wires, and cafés on a few roofs |
| New Road | White arcades and gold shops |
| Rani Pokhari and the parks | Water and big trees |
| Patan | Bronze, and the workshops that make it |
| Boudha, Swayambhu | Prayer flags |
| Pashupati | None. It is quiet |
| Durbar Marg | Jacaranda |

## 9. Decided, so that you needn't ask

| Question | Decided |
|---|---|
| Which map | `amaravati`, out of Ason. K1 to K4 stay as they are |
| Camera, controls, weapons, modes | Not touched. Nothing see-through |
| Which places | All 92 in CITY.md and the ones named under its tables. Bhaktapur stays out |
| A place with no good picture | Plain and calm, and marked a guess. Never a made-up landmark |
| Something real that adds nothing | Left out. Rivers and ponds are clean |
| Names | Real ones for streets, squares, temples and public buildings. Made-up ones on shops, bars, hotels and restaurants |
| Holy places | Never altered, never joked about. No fighting, pickups or starts inside Pashupati or on a stupa |
| Embassies | Only what anybody sees from the street |
| Night, rain, sound, story, saving, online play, phones | Not this job. Leave room for them |
| The map the game opens with | `amaravati`, once part 11 is met. The old ones still open by their address |
| Other people's photographs and satellite pictures | To look at only. Never in the game or the repository. OpenStreetMap's credit stays |
| Anything not here | What would somebody from Kathmandu remember? Do that, write it under "Decided on the way", go on |

**You may** commit and push to `main` after each finished step or quarter, download photographs to look at, use as many helpers as part 10 allows, and run a page server of your own.
**You may not** deploy, spend money, delete maps, photographs or anybody's work, or touch `src/ui`, sound, fighting moves or cards.

## 10. How to work

**You will forget. Plan for it.**
- Whatever isn't in CITY.md is lost. Write there before anything long, after every step, and before you stop: what's done, what's next, what was decided, what's left over. Ten lines, not a diary.
- Don't wait to be cut off. Bring CITY.md up to date at the end of every piece of work, while there is still room to do it well, and again before anything that will read or print a lot.
- After your memory is cut short: this file, CITY.md, then the first unfinished thing. Never start again on something marked done.
- No other new documents, apart from one `LOOKED.md` a quarter.

**Keep your own head clear.** This session decides; helpers look and build. Give the looking at pictures, the reading of long files and the building of each quarter to a helper with the brief from part 7. They answer in under 200 words and leave the rest in files.

**One writer to a file.** Up to three quarters at once, each in its own worktree with its own files. What they share (`src/map`, `blocks.ts`, `worldmesh.ts`, the tools) you change yourself, between quarters.

**My game keeps running.** The page server on port 5183 is mine: never stop it. Two folders, each with its own job:
- **The main folder** (`~/Desktop/work/salt`) is where I play and where the live CITY.md is. Write CITY.md there and nowhere else, and commit it there by itself. Step 0 is only documents, so do it there too.
- **A worktree of your own** is where everything else is built, with a server on another port. Write its path and its branch under "Now" in CITY.md, so that you find it again.

When a step is finished: in the worktree, `git rebase main`; in the main folder, `git merge --ff-only <branch>` and build the map, so that I see it; then `git push git@github.com:ahamal/salt.git HEAD:main`. (Git may say `main` is ahead of `origin/main`. That is only an old note: compare with `git ls-remote`.) If the merge is refused because another chat changed the same file, leave my folder alone and say so in CITY.md. Other chats have unfinished work there, in `src/ui`, `src/lab` and some docs. It isn't yours to commit or copy over. In HANDOFF.md, commit only your own lines.

**Small things stay small.**

| | At most |
|---|---|
| A small change, made and seen | A minute |
| Pictures | One browser session for all of them, under a minute |
| The check | 15 seconds a quarter |
| Long test suites | None, but for one run in the background after step 1, because that step changes what online play stands on |

**Mend the rule, not the house.** If one house is wrong, whatever makes houses is wrong.

**Two goes, then another way.** If the same thing fails twice, don't try it a third time. Change the approach, or choose the plainer thing, and write down why.

**Stay inside what was asked.** No new mechanics, no new map, no new plan. A good idea goes under "For the owner" in CITY.md.

**Let me see how it's going, without stopping.**
- After each finished step or quarter, report in the chat and carry straight on: what's done, what's next, anything you guessed, two or three pictures, and a link that opens the game there. Five lines at most.
- Keep "Now" at the top of CITY.md true. Whenever it changes, write it in the main folder, commit it by itself and push, even in the middle of a long step, so that the file I open is never days old.

**Don't end your turn to ask me something or to tell me how it's going.** Ending it stops the work. End it when part 11 is met, or when you truly can't go on, and then say in CITY.md what is in the way. If you were started with `/loop`, a turn may also end after a finished step, with the next one already set to begin.

## 11. Finished means

All of this is true:

- [ ] From opening the page to walking in the city takes under 3 seconds on this Mac.
- [ ] One can walk and drive between any two of the 20 great places (★ in CITY.md) without a blank patch, a seam or anywhere to get stuck.
- [ ] Every row in CITY.md is done, or says in a few words what's left over.
- [ ] Shown one picture of each great place without its name, a helper who has read none of this knows at least 16 of the 20.
- [ ] The check passes for the whole city.
- [ ] It holds 60 frames a second at full quality at its ten busiest spots.
- [ ] `amaravati` is what the game opens with. Everything is committed and pushed, and the main folder builds.

Then tell me, in plain words and briefly: the link, ten pictures, what you guessed, what's left over, and what you'd do next.
