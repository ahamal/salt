# K4: what everything is

*Put away on 2 January 2027. The city is now built by [FINISH_KATHMANDU.md](../FINISH_KATHMANDU.md) and [CITY.md](../CITY.md).*

For whoever adds the detail. K4 is in plain blocks; this says what each block stands for, and where to look before drawing it. The tables are made from the map itself (`kathmandu-map/k3/guide.py`), so if the map changes, make them again.

**Before drawing anything, open its folder.** `~/Desktop/work/kathmandu-map/places/by-place/` has one for each main place: `above.jpg` is the place from the air, and the rest are photographs. Look at both. The view from above says where things stand; a photograph says what they are made of. Then make it tidier than it is.

Positions are in the game's own numbers: add `&at=x,y` to `/?flavor=kathmandu&map=k4&view=1` to stand there.

## The rules the owner has given

- Somewhat idealised, and orderly. Not every angle of the real one: only the shapes that are interesting.
- Familiar before accurate. Nothing invented, unless it is written down here.
- Courts in the old towns, not so much in the new parts.
- Houses are thin in front and run back deep.
- Straight slopes on temple roofs, with struts under them and a bell-shaped top. Never curled eaves.
- Every house can be walked up to.

## The ground

| What you see | What it means |
|---|---|
| Grey stone | A way through the old town |
| Red brick | Where people gather: a square, a court, a temple's yard |
| Pale paving | The newer city |
| Bare earth | A field worn by use: Tundikhel, a football ground |
| Tarmac | For cars |

## The houses

A house is about 1.6 times as deep as it is wide. It was measured: of the 10,000 real ones looked at in the old core, Patan and Thamel, half are more than 1.4 times and a quarter more than 1.8. An old one is 5.7 metres in front and 8.5 deep.

| Kind | Where | What it is |
|---|---|---|
| `core`, `durbar`, `old` | `core`: Ason, Naradevi, Jaisideval. `durbar`: round Basantapur. `old`: Patan, Boudha. The first two are the narrowest in front | Newar town houses. Brick, three or four low floors, carved dark wood windows, a wide lattice window on the upper floor, a sloping tiled roof on some and a flat one on the rest. Shops at street level on the main lanes. The game's are shorter than life, on purpose |
| `thamel` | Thamel | The same narrow plots, built up in concrete: signs, balconies, wires, bars upstairs |
| `newroad` | New Road | One long white terrace down each side, four floors, all alike, shops below |
| `shops` | Durbar Marg | Smart shops, glass below and plain above |
| `mixed` | Most of the city | Plain rendered brick houses of three to five floors, flat roofs with water tanks and pillars left for another floor |
| `leafy` | Lazimpat, Naxal, Dilli Bazaar, Hadigaun | The same with gardens and walls |
| `modern` | Sanepa, Jhamsikhel, Baneshwor | Newer flats and offices, cafes |
| `crowded` | Maitidevi | Small and uneven, close together, some lanes that stop. The owner asked for it to be odd |
| `future` | The river by UN Park | Glass. Not in the real city: the owner wants something modern here |
| `open` | Along the ring road and below Swayambhu | Ordinary houses in one row |

## The courts

There are 22 shared courts with houses round them. In Kathmandu such a court is a *bahal* (an old Buddhist monastery whose court is now everybody's), a *nani* or a *chuk*. **These ones are made up**: real old Kathmandu is full of them, but none of these is a particular one. The real ones with names (Itum Bahal, Yetkha Bahal, Te Bahal, Jana Bahal, the Golden Temple) are in the list of places.

What belongs in one: brick or stone paving; a small white or stone *chaitya* near the middle in some; a well or a sunk water spout in others; washing, a parked motorbike, a hen, children, grain drying on a mat. The way in is narrow and low. Houses face the court as well as the street.

In the map file the court of block 12 is called `… block 12 court`, and what stands in it `… block 12 shrine` or `… block 12 well`.

| Its name in the map | Where | Size | In the middle |
|---|---|---|---|
| Boudha block 614 court | 455, 72 | 9 by 18 | nothing |
| Durbar block 270 court | 157, 274 | 8 by 10 | well |
| Durbar block 274 court | 137, 262 | 12 by 6 | nothing |
| Durbar block 334 court | 97, 180 | 13 by 14 | shrine |
| Durbar block 578 court | 124, 199 | 4 by 15 | nothing |
| Jaisideval block 273 court | 137, 276 | 13 by 7 | shrine |
| Jaisideval block 279 court | 100, 279 | 3 by 18 | nothing |
| Old town block 319 court | 196, 224 | 7 by 3 | nothing |
| Old town block 323 court | 176, 208 | 5 by 14 | nothing |
| Old town block 325 court | 176, 188 | 8 by 8 | shrine |
| Old town block 336 court | 96, 159 | 9 by 14 | nothing |
| Old town block 337 court | 113, 158 | 12 by 13 | well |
| Old town block 391 court | 193, 155 | 10 by 14 | nothing |
| Patan block 101 court | 277, 410 | 7 by 5 | nothing |
| Patan block 109 court | 330, 398 | 10 by 15 | well |
| Patan block 32 court | 314, 469 | 6 by 6 | nothing |
| Patan block 90 court | 266, 432 | 6 by 5 | nothing |
| Patan block 91 court | 269, 419 | 9 by 8 | nothing |
| Patan block 92 court | 251, 426 | 7 by 8 | nothing |
| Patan block 93 court | 255, 410 | 6 by 6 | nothing |
| Patan block 94 court | 236, 419 | 8 by 10 | nothing |
| Patan block 96 court | 221, 415 | 8 by 9 | shrine |

## The places

| Place | Where | What it is, and what to look for | Pictures |
|---|---|---|---|
| **Rani Pokhari** | 229, 164 | A square pond with a low wall all round, a white temple in the middle, one causeway to it from the west | `rani-pokhari` (from above, 6 photographs) |
| **Ratna Park** | 227, 204 | A wedge of trees with paths and a small round fountain | `ratna-park` (from above, 6 photographs) |
| **Tundikhel** | 231, 248 | A bare earth parade ground ringed with trees; the west edge is parked cars | `tundikhel` (from above, 6 photographs) |
| **Khula Manch** | 227, 225 | The open-air stage and its field | none |
| **Bhrikuti Mandap** | 261, 257 | The fair ground | none |
| **Bhadrakali** | 258, 281 | Two long halls on a green island among the roads. Red brick, two floors, tiled roof. Not a tiered temple | `bhadrakali` (from above, 6 photographs) |
| **Sahid Gate** | 226, 279 | A white arch with the four martyrs, on a round island | none |
| **Stadium** | 227, 302 | An athletics oval: red track, green pitch, a white roofed stand down the west side, open terraces on the rest | `stadium` (from above, 6 photographs) |
| **Bir Hospital** | 193, 209 | A white modern block, long wing to the street, older low wings behind | `bir-hospital` (from above, 6 photographs) |
| **Ghantaghar** | 261, 158 | Trichandra College: a long cross-shaped cream building, with the white clock tower in front | `ghantaghar` (from above, 5 photographs) |
| **Jame Masjid** | 261, 177 | A white mosque with green domes behind the shops of Bag Bazaar | `jame-masjid` (from above, no photographs) |
| **Bus Park** | 261, 198 | The old bus park | none |
| **City Hall** | 261, 225 | Rastriya Sabha Griha | none |
| **Dharahara** | 193, 256 | The new tower (2021), white, to the south; the brick stump of the old one kept in its own circle; a clipped garden; the round sunk court of the golden spout (Sundhara) | `dharahara` (from above, 6 photographs) |
| **Narayanhiti Palace** | 263, 104 | Terracotta brick, 1960s: low and wide, a tall middle tower with a flared roof straight over the gate, a white spire beside it. Railing in front, not a wall. Woods and a round pond north-west, an oval riding ground, guards' long houses along the east | `narayanhiti` (from above, 1 photographs) |
| **Garden of Dreams** | 215, 111 | Keshar Mahal, a cream palace round a court, and beside it the garden: an oval lily pond, white pavilions, terraces | `garden-of-dreams` (from above, 4 photographs) |
| **Kathmandu Guest House** | 177, 90 | A long brick Rana house with a garden in front, shut in by newer buildings | `kathmandu-guest-house` (from above, no photographs) |
| **LOD** | 205, 95 | One big shed-like hall with a red roof, made in an old car park, a grey block beside it. No photograph of its front found: ask the owner | `lod` (from above, no photographs) |
| **Purple Haze** | 178, 107 | A small upstairs rock bar | none |
| **Thahiti** | 182, 143 | An open square with one small white stupa inside a railing, trees, and a red Ganesh shrine | `thahiti` (from above, 6 photographs) |
| **Kathesimbhu** | 171, 154 | A copy of Swayambhu's stupa in a paved court; a painted red monastery on the north; many small stone chaityas about it | `kathesimbhu` (from above, 6 photographs) |
| **Ason Chowk** | 192, 172 | A small tight crossing of six lanes, always full. Annapurna's temple has gilt roofs; Ganesh and Narayan are smaller. Vegetables and spices on the ground, umbrellas | `ason` (from above, 6 photographs) |
| **Seto Machhindranath** | 170, 169 | A shut court (Jana Bahal) reached by a passage. The temple's roofs are gilt, with metal lattice all round it; dozens of chaityas and bronze figures | `seto-machhindranath` (from above, 5 photographs) |
| **Kel Tole** | 180, 176 | A widening of the lane outside Jana Bahal | none |
| **Indra Chowk** | 164, 184 | Akash Bhairab, a long three-storey hall with a tiled roof, black below and gilt beasts on its balcony; a stepped Shiva temple that carpet sellers use | `indra-chowk` (from above, 6 photographs) |
| **Naradevi** | 136, 168 | A three-roofed temple of dark wood and brick right on the street, tiled, the top roof gilt; its dance platform across the way | `naradevi` (from above, 6 photographs) |
| **Itum Bahal** | 137, 185 | A long open court with a stupa, and on its west the old monastery round its own court | `itum-bahal` (from above, no photographs) |
| **Yetkha Bahal** | 105, 177 | A wide court with a white stupa like Swayambhu's, plain houses round it, one very old carved one on the south | `yetkha-bahal` (from above, 6 photographs) |
| **Raktakali** | 130, 152 | A small two-roofed temple | none |
| **Mahabouddha stupa** | 189, 192 | A white stupa in a small court east of the lane | none |
| **Jaisideval** | 113, 281 | A three-roofed Shiva temple on a tall stepped base | `jaisideval` (from above, 5 photographs) |
| **Bhimsensthan** | 100, 264 | A three-roofed temple whose ground floor is shops | none |
| **Atko Narayan** | 112, 263 | A two-roofed Vishnu temple with a pillar before it | none |
| **Te Bahal** | 136, 288 | A temple in a wide old court | none |
| **Sankata** | 177, 249 | A small two-roofed temple among shops | none |
| **Mahankal** | 215, 238 | A small tiered temple in a yard open to Kantipath, red-roofed ranges on its other three sides | `mahankal` (from above, 5 photographs) |
| **Bishal Bazaar** | 177, 229 | The city's first shopping centre: a plain pale block | none |
| **Juddha statue** | 163, 247 | Juddha Shamsher, standing, on a tall base | none |
| **Central Jail** | 178, 284 | A plain model. Nothing has been looked up for it yet | none |
| **New Road gate** | 201, 242 | A plain white gate across the road | `new-road` (from above, 6 photographs) |
| **Thamel Chowk** | 185, 107 | A plain model. Nothing has been looked up for it yet | `thamel-chowk` (from above, no photographs) |
| **Narsingh Chowk** | 165, 99 | A plain model. Nothing has been looked up for it yet | none |
| **Yak & Yeti** | 266, 135 | A tall crooked brick hotel with an old white palace in front, a pool and a long garden | `yak-and-yeti` (from above, no photographs) |
| **Jai Nepal Cinema** | 282, 134 | A long gabled hall with an older front | `jai-nepal` (from above, no photographs) |
| **Nag Pokhari** | 301, 131 | A square pond with a gilt snake on a pillar in the middle | `nag-pokhari` (from above, 6 photographs) |
| **Kamal Pokhari** | 318, 139 | A pond with a small pavilion on its east side, walks round it | `kamal-pokhari` (from above, 6 photographs) |
| **Singha Durbar** | 316, 288 | A white Rana palace with tall columns, round a court. Before it a long pool between lawns, and a low white crescent with the gate in it. Ministries behind | `singha-durbar` (from above, 6 photographs) |
| **Maitidevi** | 342, 207 | A plain model. Nothing has been looked up for it yet | `maitidevi` (from above, no photographs) |
| **Convention Centre** | 363, 323 | A wide modern hall with a pagoda-roofed porch, a round fountain, lawns in a fan | `convention-centre` (from above, 6 photographs) |
| **Maitighar Mandala** | 282, 331 | A flower mandala in a drop-shaped lawn, traffic all round | `maitighar` (from above, no photographs) |
| **British Embassy** | 244, 58 | Plain model | none |
| **French Embassy** | 262, 83 | A plain model. Nothing has been looked up for it yet | none |
| **American Embassy** | 349, 51 | A plain model. Nothing has been looked up for it yet | none |
| **Hotel Shangri-La** | 286, 49 | A plain model. Nothing has been looked up for it yet | none |
| **Radisson Hotel** | 278, 78 | A plain model. Nothing has been looked up for it yet | none |
| **Dusit Princess** | 296, 72 | A plain model. Nothing has been looked up for it yet | none |
| **Teaching Hospital** | 302, 41 | A plain model. Nothing has been looked up for it yet | none |
| **Balaju Park** | 86, 36 | A pond with twenty-two carved spouts in a row below it, clipped beds, and a swimming pool | `balaju-park` (from above, 6 photographs) |
| **New Bus Park** | 133, 52 | A great yard of parked buses in rows, a white rounded terminal | `new-bus-park` (from above, no photographs) |
| **National Museum** | 39, 200 | Four separate old brick and white buildings with tiled roofs, in a garden | `national-museum` (from above, 6 photographs) |
| **Soaltee Hotel** | 51, 260 | A plain model. Nothing has been looked up for it yet | none |
| **Kalimati Market** | 73, 282 | A plain model. Nothing has been looked up for it yet | none |
| **Swayambhu** | 53, 97 | A white dome with gilt spire on a wooded hill. The long stair comes up from the east between two white spires; Hariti's gilt temple to the north-west; monasteries and shops crowd the top; monkeys | `swayambhu` (from above, 6 photographs) |
| **Boudha** | 430, 60 | Three white terraces with stepped corners, the dome, the eyes, thirteen gilt rings. The way up is on the north. Round it a paved ring, then a ring of painted four-storey houses with shops | `boudha` (from above, 6 photographs) |
| **Boudha Park** | 387, 100 | A plain model. Nothing has been looked up for it yet | none |
| **Chabahil stupa** | 357, 102 | A plain white stupa beside the main road, small temples north of it | `chabahil-stupa` (from above, 6 photographs) |
| **Pashupati** | 381, 149 | A gilt two-roofed temple in a walled court (not for non-Hindus), Nandi before its west door; stone steps down to the river with burning places; south of it the court of five white spires. The owner: nobody is attacked here | `pashupati` (from above, 6 photographs) |
| **Guhyeshwari** | 415, 137 | An open shrine in the middle of a brick court: no roof, only gilt snakes that hold up an arch | `guhyeshwari` (from above, 6 photographs) |
| **Airport** | 436, 298 | A long brick terminal, the apron with aircraft, the runway beyond | `airport` (from above, 6 photographs) |
| **Airport runway** | 455, 301 | The runway, seen from the ring road | none |
| **Aircraft Museum** | 414, 318 | An old airliner you can walk through | none |
| **Teku Dobhan** | 108, 325 | Temples where the two rivers meet | `teku-dobhan` (from above, no photographs) |
| **Tripureshwor Mahadev** | 221, 340 | A big three-roofed temple in a square brick court of lodgings, by the river | `tripureshwor-mahadev` (from above, 6 photographs) |
| **Pulchowk Campus** | 274, 364 | The engineering college: brick departments west, a bare football ground in the middle, four square hostels east | `pulchowk` (from above, no photographs) |
| **Patan Dhoka** | 289, 376 | The old town gate: a white arch with painted gods in red panels and a small arch each side. The lane goes through it | `patan-dhoka` (from above, 6 photographs) |
| **Labim Mall** | 260, 384 | A white mall with a round glass hall | `labim-mall` (from above, no photographs) |
| **Golden Temple** | 301, 383 | A small rich court: gilt front on the west, a gilt shrine in the middle, the door on the east | `golden-temple` (from above, no photographs) |
| **Kumbheshwar** | 327, 379 | One of two five-roofed temples in the valley. A spring-fed tank on its north, sheds each side | `kumbheshwar` (from above, 6 photographs) |
| **Patan Durbar** | 311, 405 | From the north: Bhimsen (gilt windows), Vishwanath (two elephants), Krishna Mandir (all stone, 21 spires), Char Narayan, King Yoganarendra on his pillar, Hari Shankar, the bell, the eight-sided stone Krishna temple; Bhai Dega to the west. The palace, brick with sloping tiled roofs, faces them: the sunk Manga spout and two pavilions, Keshav Narayan's court (golden gate), Degutale's tower, Mul Chowk, Sundari Chowk with its royal bath. The garden and tank are behind | `patan-durbar-square` (from above, 6 photographs) |
| **Nag Bahal** | 291, 389 | A plain model. Nothing has been looked up for it yet | none |
| **Rato Machhindranath** | 292, 437 | A three-roofed temple alone in a wide green yard, a long rest house on the north | `rato-machhindranath` (from above, 6 photographs) |
| **Mahabouddha** | 321, 444 | A tall narrow tower of terracotta tiles, every tile a Buddha, in a court so tight you see it only from below | `mahabouddha-patan` (from above, 6 photographs) |
| **Uku Bahal** | 324, 456 | A monastery court with a gilt front and bronze beasts | `uku-bahal` (from above, no photographs) |
| **Lagankhel stupa** | 293, 467 | A grass mound with a small white top, four little shrines at its foot | `lagankhel-stupa` (from above, 6 photographs) |
| **Patan Hospital** | 276, 457 | A plain model. Nothing has been looked up for it yet | none |
| **Pim Bahal Pokhari** | 278, 389 | A green pond with a small pavilion reached from the west | `pim-bahal` (from above, no photographs) |
| **Central Zoo** | 181, 411 | A big green pond, old trees, cages round the edge | `central-zoo` (from above, no photographs) |
| **Tribhuvan University** | 41, 391 | Brick halls in woods: an eight-sided one, the library round a court, rows of departments | `tribhuvan-university` (from above, 6 photographs) |
| **Pashupati east bank** | 410, 159 | A row of small stone Shiva shrines facing the temple across the river | `pashupati` (from above, 6 photographs) |
| **Basantapur** | 129, 227 | See [BASANTAPUR.md](../BASANTAPUR.md). Settled with the owner: do not change its layout | `basantapur` (from above, 6 photographs) |

## The parts of the city

| Part | Kind of house | Houses | Courts |
|---|---|---|---|
| Dallu | mixed | 339 |  |
| Patan | old | 281 | 9 |
| Old town | core | 252 | 6 |
| Durbar | durbar | 230 | 4 |
| Paknajol | mixed | 228 |  |
| The rest | mixed | 222 |  |
| Lagankhel | mixed | 204 |  |
| Jhamsikhel | modern | 204 |  |
| Thamel | thamel | 204 |  |
| Kantipath side | mixed | 179 |  |
| Baneshwor | modern | 171 |  |
| Maharajgunj | mixed | 147 |  |
| Dilli Bazaar | leafy | 134 |  |
| Thapathali | mixed | 133 |  |
| Teku | mixed | 125 |  |
| Lazimpat | leafy | 125 |  |
| Boudha | old | 106 | 1 |
| Nayabazar | mixed | 101 |  |
| Jaisideval | core | 99 | 2 |
| Sanepa | modern | 88 |  |
| Sundhara | mixed | 83 |  |
| Hadigaun | leafy | 80 |  |
| Swayambhu foot | open | 79 |  |
| Balkumari | mixed | 63 |  |
| Battisputali | mixed | 59 |  |
| Round Maitidevi | crowded | 58 |  |
| Durbar Marg | shops | 46 |  |
| Gaushala | mixed | 37 |  |
| New Road | newroad | 34 |  |
| Naxal | leafy | 31 |  |
| Pulchowk | mixed | 27 |  |
| Bakhundole | mixed | 18 |  |
| North bank | future | 15 |  |
| South bank | future | 3 |  |

## What is made up

- The small alleys inside the blocks, all of them, and the courts in the table above.
- Every ordinary house.
- Heights, nearly everywhere. The palace at Basantapur and the houses are much lower than life so that they can be run on.
- The glass by the river.
- LOD's front.

## Using the pictures

They are for looking at, not for putting in the game. The photographs are from Wikimedia Commons, each with its maker and licence in `SOURCES.md` in the same folder. The views from above are Esri World Imagery (© Esri, Maxar, Earthstar Geographics and others): reference only, not to be copied or published. Where things stand is from OpenStreetMap (© OpenStreetMap contributors, ODbL).
