# The city: where it stands

The memory of the job in [FINISH_KATHMANDU.md](FINISH_KATHMANDU.md). Read both first, and again whenever your own memory has been cut short. Keep this short and true: change it as things change, and don't add a diary.

## Now

**The owner rejected the first finished city on 2 January 2027** ("thoughtlessly stitched together"), then said: compare yours with the old drawings and get those in, use the best version, find everything that looks wrong and mend it. That was done the same day. **The owner's verdict on the result is awaited. Only the owner calls a place done.**

- **The old drawings stand whole** (`maps/amaravati.whole.ts`), at their own size with their own houses, lanes, paving and people: Swayambhu, Boudha, Basantapur, Patan, Pashupati (with its ghats and river), Narayanhiti, Durbar Marg, the zoo, the National Museum, Chabahil, Kirtipur, the university, and fifteen lesser temples. Rani Pokhari has its old banks, smaller.
- **Between them stand the real houses and lanes** of the accurate areas (`maps/amaravati.fabric.ts`), not rows of made-up ones. The old town, Thamel and Ason are made as before.
- **Gone:** thin strips of houses, cows, clothes lines, pots, tulsi stands, hay, pumps, resting places, level roofs to run along, the invented ring road and stair at Boudha, lanes ruled in parallel.
- **Put right:** old-town streets narrower (2.5 to 3.2); New Road and Makhan open into the square (`tools/check.ts` fails if they are ever shut); Balaju Park west of the Bishnumati; the airport south of Dharahara; the Bagmati on its real bend at Pashupati; green water; people on `/basantapur.html` and `/patan.html` again.
- **The test for any change:** `tools/oldnew.mjs` shows the old and the new side by side. If the new one is not at least as good, the old one goes in.
- **Still weaker than the old drawing:** Dharahara has no sunken pond (Sundhara), Kalimati's sheds are half size, Singha Durbar's lawn is emptier, Rani Pokhari is about two thirds of its size because the road on its east stands too near.
- **Worktree and branch:** `~/Desktop/work/salt-city`, branch `city`, merged.
- What is marked DONE below, and what stands under Decided and Left over, is from before this.

## The steps

| | Step | State |
|---|---|---|
| 0 | Memory: one place for it, old plans put away | DONE 2 January 2027 |
| 1 | Loading | DONE 2 January 2027. From opening the page to walking, everything in sight drawn: Ason 0.9 s (was 8.5 by the same measure), Thamel 1.3 (6.8), K4 1.1 (5.1). A trial city of 1,000 by 900 blocks, 33,000 houses (`?map=widetest`): 1.2 s, under 400 MB, longest stop driving across 23 ms. Ason rebuilt in 3 s, Thamel in 5 |
| 2 | The first stitch: Thamel, Ason and Basantapur in one walk | DONE 2 January 2027. `?map=amaravati`: 5,350 houses, opens in 1.5 s, built in 17 s. Bots crossed it for three minutes and none got stuck; traffic runs through Thamel, Thahiti, Chhetrapati and New Road |
| 3 | The rest of the city, flat | DONE 2 January 2027. 91 places, 631 streets and gullies, 15 plots with 130 joins. No two plots overlap, nothing has changed sides, and between any two great places there are a road and a way no car can follow. A stranger shown it without names said Kathmandu, and found the old town, palace, parks, both stupas and Patan |
| 4 | The whole city, standing | DONE 2 January 2027. 11,600 houses, 132 landmarks, 2,200 trees, traffic, people, 107 starting places. Walking after 1.6 to 1.9 seconds anywhere. Ring road driven at speed: no stop over a twentieth of a second. Boudha to Swayambhu walked, 957 blocks. Bots ran 450 to 800 blocks each in two minutes and none got stuck. The check for the whole map takes 15 seconds; what it still says is under Left over |
| 5 | Quarter by quarter | DONE 2 January 2027. Shown sixteen pictures of the first eight quarters without names, a stranger knew fourteen; the two it did not (the New Road gate, Sahid Gate) were turned or made larger since |
| 6 | Making it fun | DONE 2 January 2027. A match of three minutes by bots on each of the eight grounds: 38 to 60 kills, everybody on the move. 60 frames a second in a real match at twelve busy spots, slowest in a hundred 30 ms |
| 7 | The last walk | DONE 2 January 2027. All of part 11 measured on the final map: below |

## Finished, by part 11

Measured on this Mac on 2 January 2027, on the map that is in `main`.

| | |
|---|---|
| From opening the page to walking | 1.6 to 1.9 seconds at five places |
| Any of the 20 great places to any other, on foot and by car | yes, all (`npx tsx tools/ways.ts`) |
| Shown one picture of each without its name | 17 of 20 known, and an eighteenth named with a question mark. Not known: Jana Bahal, the New Road gate |
| The check, whole city | all well, 15 seconds (`npx tsx tools/check.ts amaravati`) |
| Frames a second in a real match at twelve busy spots, full quality | 60; the slowest in a hundred 19 to 27 ms (`tools/fps.mjs`) |
| The ring road driven at speed | one stop of 0.07 seconds |
| Three minutes of a match on each of the eight grounds | 35 to 65 kills, nobody stuck |
| What the game opens with | `amaravati` |

## The frame

Blocks. Ason's middle is 0, 0; x runs east and y south. 0.277 blocks to a metre for every place; the ground between places is pressed together.

On the map itself Ason's middle is at 405, 330 (`AT` in `maps/amaravati.ts`): add that to get the numbers of `&at=`. The map is 840 by 860.

| Put in | By its own | At |
|---|---|---|
| Ason, `maps/ason.ts` | middle | 0, 0 |
| Basantapur, `maps/durbar.ts` (`DURBAR`, 64 by 57) | north-west corner | -144.1, 36.6 |
| Thamel, `maps/thamel.ts` | middle | about -24, -151, so that Thamel Chowk falls where the flat map has it. It is wider than the flat map's Thamel: the flat map makes room |
| The flat north-west, `town.json` and `houses.json` | as it is | reaches from -377 to 98 across and -220 to 122 down. Swayambhu's top is at -315, -113 |

Where every place stands is in `maps/amaravati.net.json` (`places`: middle, and how wide and deep), and for each landmark in `maps/amaravati.marks.ts`.

## What makes it itself

Sizes in blocks (3.6 metres). The pictures behind each list are named in `T/areas/quarters/<number-name>/LOOKED.md` (Thamel's in `T/areas/thamel-pictures/LOOKED.md`); `T` is `~/Desktop/work/kathmandu-map`.

**The city as a whole:** two white stupas with eyes, one on a wooded hill in the west, one in a ring of houses in the east; old brick lanes that all run to one crowded crossing; the white tower over the roofs; the pond with its white temple, and the long green field below it; the gold roofs by the river where nobody raises a voice; boards and wires in Thamel; Patan across the water, redder and quieter; the valley's hills all round.

| Quarter | What makes it itself, and the ground it needs |
|---|---|
| 1 The old town | Ason's crowd (34 across); Akash Bhairav's long house with gilt beasts, and cloth hung on temple steps at Indra Chowk (9); Jana Bahal's gold temple in its court (14 by 11); brass and shawls at Kel Tole (a street 4 wide); Basantapur's stepped temples, white palace and pigeons (73 by 57); a white stupa at the end of a dark gully, Yetkha and Kathesimbhu (14) |
| 2 Thamel | In part 2 of the brief; and the Garden of Dreams behind its wall (23 by 17) |
| 3 Rani Pokhari and the parks | The pond, its temple and causeway (30 by 30); Ghantaghar (4, and tall); Tundikhel, long and empty between trees (40 by 70); the long white school across the water (23); Sahid Gate's pointed arch (12); the stadium's oval (30 by 40) |
| 4 New Road and Dharahara | The white tower, seen from everywhere (4, its park 36 by 25); the gate with three ways through (8); one straight wide street of shops (100 by 5); Juddha on his pedestal (4, room round it 8); Sankata in its small square (11); the sunken tank of Sundhara (9) |
| 5 Patan | Krishna Mandir, all of stone, and Garuda on his pillar (7); the row of temples facing the brick palace (54 by 60); the Golden Temple's court (14); Kumbheshwar's five roofs (20 by 18); Mahabouddha's spire in a court too small for it (12); Rato Machhindranath on his lawn (20); bronze |
| 6 Boudha | The white dome, its terraces and its gold spire with eyes (38); flags from the spire; the wall of prayer wheels; one ring of houses that face it (60 across); the gate and its short street (5 wide); the yellow Guru Lhakhang; maroon robes |
| 7 Swayambhu | The wooded hill (86 by 60); the dome with its round spire (22); two white towers beside it; the long stair from the east (18 up); the great thunderbolt and lions; monkeys; the view |
| 8 Pashupati | Two gold roofs (11); the steps and the clean river (10 wide); fifteen white-capped shrines in a row (25); two stone bridges; the wooded bank (34 by 66); sadhus. Quiet |
| 9 The palace side | Narayanhiti's pink tower behind its white gate and lawn (90 by 66); Durbar Marg, broad, with its jacarandas and King Mahendra (8 wide); Lal Durbar; the serpent's pillar in Nag Pokhari (20 by 16); Kamal Pokhari (26 by 18) |
| 10 The south and the river | Jaisideval on its tall steps (13); Tripureshwor inside its rest houses (18 by 21); Kalmochan's white dome (13); Bhimsensthan, shops underneath (5); stone lanes; the river with its road |
| 11 The east side | Singha Durbar: domed gate, long pool, long white front (62 by 80); the mandala on its round (13) and the great flag; the Convention Centre's tiled hats (26 by 20); tall houses round Maitighar |
| 12 Across the river | The zoo's lake behind its gate (46 by 38); Labim's open brick court (16 by 12); Pulchowk's campus green (46 by 32); walled lanes with trees |
| 13 The ends | The brick terminal and its tower, and aeroplanes in a row (56 by 64); the runway (10 by 200); Balaju's row of spouts, and Vishnu asleep (32 by 26); the university's library (60 by 46); hills |

## The plots

The flat map: [with names](../../kathmandu-map/areas/drawn/whole-city-flat.png), [without](../../kathmandu-map/areas/drawn/whole-city-flat-no-names.png). The outlines are in `maps/amaravati.net.json` (`plots`), every spot where a street crosses from one into the next in `maps/amaravati.joins.json`: street, the two plots, where, which way, how wide. Ground is in square blocks. Weight is the most a screen of it may be, in triangles.

| Plot | Ground | Reaches, from Ason | Weight |
|---|---|---|---|
| 1 The old town | 39,800 | -208, -76 to 50, 122 | 450,000 |
| 2 Thamel | 32,800 | -203, -219 to 63, -56 | 450,000 |
| 3 Rani Pokhari and the parks | 27,700 | 27, -40 to 158, 210 | 250,000 |
| 4 New Road and Dharahara | 14,700 | -82, 62 to 35, 208 | 350,000 |
| 5 Patan | 41,500 | -6, 298 to 264, 518 | 400,000 |
| 6 Boudha | 26,800 | 245, -270 to 426, -100 | 300,000 |
| 7 Swayambhu | 52,900 | -392, -283 to -201, 70 | 250,000 |
| 8 Pashupati | 17,600 | 245, -124 to 426, 38 | 250,000 |
| 9 The palace side | 62,200 | -12, -314 to 258, 14 | 200,000 |
| 10 The south and the river | 57,300 | -378, 40 to 222, 294 | 200,000 |
| 11 The east side | 23,700 | 143, -26 to 264, 252 | 200,000 |
| 12 Across the river | 43,900 | -186, 240 to 236, 464 | 200,000 |
| 13 The ends | 90,700 in three pieces | north-west, south-east, south-west | 200,000 |

## The places

92 of them. ★ marks the 20 great ones. **Care**: `full`, `light`, or `ground` (mostly open space). **Drawn in**: a folder of `src/render/areas/` unless it says otherwise. **How sure**: `BUILT` can be walked in now; `drawn` was compared with photographs; `guess` was drawn without a good one. **Photos**: how many are in `~/Desktop/work/kathmandu-map/places/by-place/`; some show a neighbour. Thamel has 1,998 more in `areas/thamel-pictures/`. **Really, from Ason**: in blocks at the one scale, before anything is pressed together. It says which side a thing is on.

When a quarter is finished, write `DONE` and the date after its name.

**1. The old town** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Ason Chowk DONE 2 January 2027 | full | maps/ason.ts | BUILT | 190 | at the middle |
| Kel Tole DONE 2 January 2027 | full | bazaar | drawn | 37 | 31 W, 18 S |
| ★ Seto Machhindranath DONE 2 January 2027 | full | bazaar | drawn | 37 | 57 W, 22 S |
| ★ Indra Chowk DONE 2 January 2027 | full | bazaar | drawn | 23 | 74 W, 44 S |
| Mahabouddha stupa DONE 2 January 2027 | light | bazaar | drawn | 5 | 1 E, 49 S |
| ★ Basantapur DONE 2 January 2027 | full | maps/durbar.ts + basantapur/ | LAYOUT BUILT, detail drawn | 239 | 131 W, 104 S |
| Thahiti DONE 2 January 2027 | light | northwest | drawn | 18 | 37 W, 93 N |
| Kathesimbhu DONE 2 January 2027 | full | northwest | drawn | 23 | 67 W, 66 N |
| Naradevi DONE 2 January 2027 | light | northwest | drawn | 18 | 134 W, 11 N |
| Itum Bahal DONE 2 January 2027 | light | northwest | drawn | 5 | 110 W, 15 S |
| Yetkha Bahal DONE 2 January 2027 | light | northwest | drawn | 18 | 157 W, 24 S |
| Raktakali DONE 2 January 2027 | light | northwest | guess | – | 144 W, 42 N |

Also here: Makhan, Bangemudha (drawn: bazaar, 10 photos), Chhetrapati (drawn: thamel, 6 photos).

**2. Thamel** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Thamel Chowk DONE 2 January 2027 | full | maps/thamel.ts | BUILT | 41 | 24 W, 214 N |
| Narsingh Chowk DONE 2 January 2027 | full | maps/thamel.ts | BUILT | 40 | 48 W, 233 N |
| Kathmandu Guest House DONE 2 January 2027 | full | maps/thamel.ts | BUILT | 7 | 71 W, 249 N |
| LOD DONE 2 January 2027 | full | maps/thamel.ts | BUILT, hall a guess | 1 | 0 E, 278 N |
| Purple Haze | light | thamel | guess | – | 50 W, 227 N |
| ★ Garden of Dreams DONE 2 January 2027 | full | kaisermahal | drawn | 39 | 66 E, 212 N |

Also here: Bhagwan Bahal (BUILT), Chhaya Center (BUILT), Mandala Street (BUILT).

**3. Rani Pokhari and the parks** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Rani Pokhari DONE 2 January 2027 | full | ranipokhari | drawn | 31 | 84 E, 13 N |
| ★ Ghantaghar DONE 2 January 2027 | full | ranipokhari | drawn | 21 | 125 E, 24 N |
| Jame Masjid DONE 2 January 2027 | light | ranipokhari | drawn | 3 | 127 E, 21 S |
| Ratna Park DONE 2 January 2027 | ground | ranipokhari | drawn | 12 | 81 E, 42 S |
| Bus Park DONE 2 January 2027 | ground | ranipokhari | drawn | 12 | 132 E, 54 S |
| Khula Manch DONE 2 January 2027 | ground | tundikhel | guess | 7 | 71 E, 78 S |
| Tundikhel DONE 2 January 2027 | ground | tundikhel | drawn | 7 | 75 E, 194 S |
| Bhrikuti Mandap DONE 2 January 2027 | ground | tundikhel | guess | 10 | 166 E, 184 S |
| City Hall DONE 2 January 2027 | light | tundikhel | drawn | 6 | 138 E, 144 S |
| Bhadrakali DONE 2 January 2027 | light | tundikhel | drawn | 7 | 124 E, 247 S |
| ★ Sahid Gate DONE 2 January 2027 | light | tundikhel | drawn | 6 | 74 E, 247 S |
| Stadium DONE 2 January 2027 | light | tundikhel | drawn | 13 | 72 E, 380 S |
| Bir Hospital DONE 2 January 2027 | light | newroad | drawn | 7 | 32 E, 62 S |
| Mahankal DONE 2 January 2027 | light | newroad | drawn | 6 | 43 E, 104 S |

Also here: Kashmiri Masjid, Durbar High School, Trichandra College (drawn: ranipokhari).

**4. New Road and Dharahara** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| New Road north side DONE 2 January 2027 | full | newroad | drawn | 7 | 20 W, 111 S |
| New Road south side DONE 2 January 2027 | full | newroad | drawn | 7 | 20 W, 127 S |
| ★ New Road gate DONE 2 January 2027 | full | newroad | drawn | 2 | 23 E, 126 S |
| Juddha statue DONE 2 January 2027 | full | newroad | drawn | 10 | 85 W, 118 S |
| Bishal Bazaar DONE 2 January 2027 | light | newroad | guess | 2 | 76 W, 93 S |
| ★ Dharahara DONE 2 January 2027 | full | newroad | drawn | 25 | 5 E, 205 S |
| Central Jail DONE 2 January 2027 | light | newroad | guess | – | 21 W, 291 S |
| Sankata DONE 2 January 2027 | light | newroad | drawn | 8 | 9 W, 164 S |
| Te Bahal DONE 2 January 2027 | light | newroad | guess | – | 132 W, 252 S |

Also here: Sundhara, General Post Office, Seto Ganesh at the gate (drawn: newroad).

**5. Patan** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Patan Durbar DONE 2 January 2027 | full | patan/ | drawn | 216 | 347 E, 1042 S |
| ★ Golden Temple DONE 2 January 2027 | full | patannorth | drawn, court a guess | 11 | 337 E, 979 S |
| Kumbheshwar DONE 2 January 2027 | full | patannorth | drawn | 16 | 376 E, 947 S |
| Nag Bahal DONE 2 January 2027 | ground | patannorth | guess | 4 | 301 E, 978 S |
| Pim Bahal Pokhari DONE 2 January 2027 | ground | patannorth | guess | 2 | 237 E, 966 S |
| Patan Dhoka DONE 2 January 2027 | light | patannorth | drawn | 7 | 243 E, 895 S |
| Mahabouddha DONE 2 January 2027 | full | patansouth | drawn | 7 | 406 E, 1179 S |
| Uku Bahal DONE 2 January 2027 | light | patansouth | drawn | 4 | 411 E, 1199 S |
| Rato Machhindranath DONE 2 January 2027 | full | patansouth | drawn | 17 | 287 E, 1136 S |
| Lagankhel stupa DONE 2 January 2027 | light | patansouth | drawn | 7 | 302 E, 1304 S |
| Patan Hospital DONE 2 January 2027 | light | patanhospital | guess | 19 | 223 E, 1196 S |

Also here: Minnath, Swotha (drawn: patansouth, patan/).

**6. Boudha** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Boudha DONE 2 January 2027 | full | boudha | drawn | 38 | 1358 E, 434 N |
| Boudha Park DONE 2 January 2027 | ground | boudha | drawn | – | 1055 E, 335 N |
| Chabahil stupa DONE 2 January 2027 | light | chabahil | drawn | 17 | 918 E, 262 N |

Also here: the monasteries round the ring, Chandra Binayak (drawn: boudha, chabahil).

**7. Swayambhu** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Swayambhu DONE 2 January 2027 | full | swayambhu | drawn | 68 | 647 W, 253 N |
| National Museum DONE 2 January 2027 | light | museum | drawn | 17 | 631 W, 60 S |

**8. Pashupati** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Pashupati DONE 2 January 2027 | full | pashupati | drawn | 79 | 983 E, 97 N |
| Pashupati east bank DONE 2 January 2027 | full | pashupati | drawn | 75 | 1017 E, 93 N |
| Guhyeshwari DONE 2 January 2027 | light | pashupati | drawn | 16 | 1120 E, 130 N |

**9. The palace side** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Narayanhiti Palace DONE 2 January 2027 | full | narayanhiti | drawn | 25 | 213 E, 255 N |
| Yak & Yeti DONE 2 January 2027 | light | narayanhiti | guess | 4 | 211 E, 126 N |
| Jai Nepal Cinema DONE 2 January 2027 | light | nagpokhari | guess | 11 | 258 E, 186 N |
| Nag Pokhari DONE 2 January 2027 | ground | nagpokhari | drawn | 24 | 331 E, 187 N |
| Kamal Pokhari DONE 2 January 2027 | ground | nagpokhari | drawn | 16 | 355 E, 104 N |
| French Embassy DONE 2 January 2027 | light | lazimpat | guess | – | 191 E, 387 N |
| British Embassy DONE 2 January 2027 | light | lazimpat | guess | – | 125 E, 415 N |
| Radisson Hotel DONE 2 January 2027 | light | lazimpat | guess | – | 217 E, 404 N |
| Hotel Shangri-La DONE 2 January 2027 | light | lazimpat | guess | – | 265 E, 552 N |
| Dusit Princess DONE 2 January 2027 | light | not drawn | not found in the code | – | 268 E, 479 N |
| American Embassy DONE 2 January 2027 | light | maharajgunj | guess | – | 649 E, 941 N |
| Teaching Hospital DONE 2 January 2027 | light | maharajgunj | guess | 10 | 484 E, 882 N |

Also here: Durbar Marg, Lal Durbar (drawn: narayanhiti); Lazimpat, Naxal, Maharajgunj as streets.

**10. The south of the old town, and the river** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| Jaisideval DONE 2 January 2027 | full | southwest | drawn | 20 | 201 W, 212 S |
| Bhimsensthan DONE 2 January 2027 | light | southwest | drawn | 10 | 220 W, 150 S |
| Atko Narayan DONE 2 January 2027 | light | southwest | guess | 1 | 169 W, 134 S |
| Tripureshwor Mahadev DONE 2 January 2027 | full | riverside | drawn | 16 | 63 E, 454 S |
| Teku Dobhan DONE 2 January 2027 | ground | teku | guess | 1 | 233 W, 496 S |
| Kalimati Market DONE 2 January 2027 | light | kalimati | drawn | 4 | 338 W, 244 S |
| Soaltee Hotel DONE 2 January 2027 | light | soaltee | guess | 4 | 573 W, 223 S |

Also here: Kalmochan (drawn: riverside), Lagan, Hyumat, Pachali Bhairav (drawn: southwest, guesses).

**11. The east side** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Singha Durbar DONE 2 January 2027 | full | singhadurbar | drawn | 15 | 312 E, 271 S |
| ★ Maitighar Mandala DONE 2 January 2027 | ground | singhadurbar | drawn | 9 | 221 E, 396 S |
| Convention Centre DONE 2 January 2027 | light | baneshwor | drawn | 7 | 687 E, 540 S |
| Maitidevi DONE 2 January 2027 | light | maitidevi | guess | 2 | 590 E, 40 S |

Also here: Supreme Court (drawn: singhadurbar), Dilli Bazaar, Baneshwor as streets.

**12. Across the river** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| Pulchowk Campus DONE 2 January 2027 | light | pulchowk | guess | 1 | 278 E, 757 S |
| Labim Mall DONE 2 January 2027 | light | pulchowk | guess | 9 | 132 E, 926 S |
| Central Zoo DONE 2 January 2027 | full | zoo | drawn | 10 | 42 W, 1050 S |

Also here: Jhamsikhel, Sanepa, Jawalakhel, Kupondole, UN Park as streets and green.

**13. The ends of the city** DONE 2 January 2027

| Place | Care | Drawn in | How sure | Photos | Really, from Ason |
|---|---|---|---|---|---|
| ★ Airport DONE 2 January 2027 | full | airport | drawn | 17 | 1243 E, 299 S |
| Airport runway DONE 2 January 2027 | ground | airport | drawn | 17 | 1315 E, 299 S |
| Aircraft Museum DONE 2 January 2027 | light | airport | drawn | 4 | 1140 E, 417 S |
| Tribhuvan University DONE 2 January 2027 | light | university | drawn | 10 | 740 W, 796 S |
| Balaju Park DONE 2 January 2027 | ground | balaju | drawn | 15 | 312 W, 806 N |
| New Bus Park DONE 2 January 2027 | light | balaju | drawn | 2 | 114 W, 787 N |

Also here: Kirtipur on its hill, seen from afar (drawn: kirtipur); Kalanki, Koteshwor, the ring road, the edge.

## Decided on the way

One line each: what, and why.

- **Houses are drawn from their measures by background workers, tile by tile (12 blocks), not stored as finished pictures.** Thamel stored would be some 80 MB and could save 0.2 s at most; drawn, it costs 1.2 MB and a change is seen at once. How: HOW_IT_WORKS.md, `src/render/tiles.ts`.
- **What is not near is walls and a lid to each house**, in its own colours, so nothing is ever blank.
- **People are only dressed within 34 blocks of the picture.** Everybody else goes on walking, unseen.
- **Online play counts in 64ths of a block** (it was hundredths), so a map may be 1,023 blocks wide. The map builder refuses a wider one.
- **`maps/list.ts` is the list of maps now**; `npm run dev` builds only those that changed.
- **How a place goes in** (`src/map/place.ts`): its file gives its ground, its shapes and its drawing about a nought of its own; `PLACES` in `maps/amaravati.ts` says where it stands; alone, its recipe adds grass and a road round it. The city lays its own floor under everything and builds nowhere on a place's ground.
- **What lies between places is never drawn by hand** (`src/map/infill.ts`): the streets are lines in `maps/amaravati.net.json`; the land between them is divided into houses by `src/map/divide.ts`, which halves it again and again square to the street, lets a gully into a block too deep for two rows, and gives slivers to a neighbour. A quarter's `Manner` says how many floors, which colours, what paving.
- **The flat map's 3,802 houses were not used, only its streets, gullies and courts**: divided afresh, the houses share their walls and leave no pits.
- **Cars run on stone and asphalt streets without road paint** (`traffic` on a way): through Thamel, Thahiti to Kantipath, Chhetrapati to the river. Not through Ason or Indra Chowk.
- **Paknajol stands a little further west and Lekhnath Marg further north** than on the flat map: Thamel needed the room.

- **The flat map is as wide as the city needs to be: 820 by 840, not 950 by 850.** The runway is pressed to 200 blocks; the ring road keeps its real shape.
- **Two footbridges over the Bagmati** (Teku, Shankhamul) so that there is a way no car can follow into Patan.
- **Landmarks are taken out of their accurate drawings piece by piece** (`maps/amaravati.marks.ts`): each names the pieces that matter, where it stands, how much larger it is and how many triangles it may have. `src/map/marks.ts` leaves its smallest parts out and reads off what is solid. `npx tsx tools/marks.ts <area>` lists what there is.
- **Houses in the newer quarters stand in rows by themselves, with green behind** (`rows` in a `Manner`). Wall to wall everywhere would be 25,000 houses and dull.

- **Trimmed once, at the end of step 4:** the ring road came in by up to 45 blocks in the west, south-west, south-east and north-west, where nothing was remembered; streets and plots there came with it. Plots and joins are fixed from now on.
- **Green is fields and trees, not lawn** (`src/render/green.ts`): mustard, paddy and vegetables behind the houses of the newer quarters, jacarandas on Durbar Marg, pines and broad trees on the hill.
- **On a map this large, people and cars are put near the players** (`src/sim/ai/near.ts`), not drawn by lot from the whole of it.
- **Changing a landmark:** its line in `maps/amaravati.marks.ts`, then `npx tsx tools/compile-maps.ts amaravati` (80 seconds for the whole city). `through` opens a way into a court; `up` stands it on a hill.

- **The life of a place is a list** (`maps/amaravati.scenes.ts`, drawn by `src/render/scenes.ts`): who sits, stands, sells and walks there, its pigeons, goods on mats, and what the shops of each street sell. Nothing of it exists until somebody comes near.
- **Three courtyard restaurants** stand behind the houses south of Thamel Chowk, off Narsingh Camp and Jyatha, not where the real ones are: that is where there was room. Drawn in `src/render/areas/courts/`.
- **Thamel's houses on the south side of its streets have two or three floors** (part 8); known corners keep theirs.

- **Open places are a list as well** (`maps/amaravati.parks.ts`): paths, rails, lamps, beds, fountains, single great trees.
- **The newspaper readers' pipal** stands by Bishal Bazaar on New Road; Patan's old men sit along the palace wall; monkeys live on both hills.
- **Pashupati's court stands three steps over its river**, the fifteen shrines two steps over the other bank, Mrigasthali behind them as a wooded hill with Gorakhnath on top. The places by the water are plain stone: nothing burns there.
- **Boudha can be climbed** by a stair on its south side; it is white stone and was not there in life (people go in by the north).
- **Buddha Park's three Buddhas** stand south of Swayambhu's hill, not west of it, where the ring road left no room.

- **Wooded hills close the valley** at its corners: Nagarjun, Gokarna, Godavari, Chobhar, and Kirtipur with its temples and stupa on top. All can be run up.
- **Narayanhiti stands close behind its gate**, so that it is seen from Durbar Marg; its garden lies behind it.
- **Buildings taken smaller than life keep their height** (`tall` in `amaravati.marks.ts`): hospital, hotels, embassies.
- **The embassies are what their outlines and pictures from above show**, inside their walls. Nothing happens there.

- **Matches are fought on eight grounds** (`GROUNDS` in `maps/amaravati.life.ts`): one starts only there, 136 places in all, the rest of the city is for going through. Pashupati has no start and nothing to pick up.
- **A low row of houses at six of them is one level roof with a stair up its front** (`runs` in `src/map/infill.ts`). Thamel has its restaurant roofs, Boudha its terraces; the parks have none.

## Left over

- **Guesses no picture settled:** Jai Nepal's front, the Radisson, Shangri-La, Dusit Princess (an empty forecourt so far), the three embassies, Lazimpat as a street, Dilli Bazaar, Maitidevi's temple, Minnath, Patan Hospital, Pachali Bhairav, Kalimati's sheds, the Soaltee, Jhamsikhel's cafés, Kupondole, UN Park, the Aircraft Museum, Kalanki, Koteshwor. Purple Haze has no house of its own.
- **The New Road gate is seen edge on**, since its road runs east and west and the camera looks from the south. Jana Bahal is hidden on its south side by the houses of its court.
- **Up to 70 small houses on one screen** in the densest lanes, where part 8 says 40. The triangles stay under the limit (375,000 of 450,000), so they were left.
- **Ten houses** have a door that looks on to a slit too narrow to walk in.
- **The parks have no roof to run along**, and Boudha has its terraces instead.
- **People of the scenes and pigeons are for show**: one walks through them. To be solved once, for the whole game.
- **The whole city takes 100 to 120 seconds to rebuild.** Ason or Thamel alone: 3 to 5 seconds. So the ten seconds of step 1 hold for a place by itself, not for the city.
- **The city's files are 64 MB**, nearly all landmarks; a player only fetches what is near. Worth packing smaller before it is put online.
- The long test suites were run once, after step 1, and not since. Starts, people and traffic have changed.

## For the owner

What somebody from Kathmandu could settle by looking: whether the houses south of New Road feel right, what stands at the Dusit, what Maitidevi's temple looks like, which way Jana Bahal faces.

Ideas, none of them begun: night and lamps (the lit windows are drawn already), sound by quarter, the landmarks' files packed smaller, a phone.
