# GTA2 stacks its city eight blocks high

GTA2's maps are 256 x 256 block squares, filled almost edge to edge with an orthogonal city whose street level sits at z = 2. Water frames the edges, one or two ring avenues carry the traffic, single-track rail loops add a second circulation layer, and roughly half of all collectibles sit one to four levels above the street. Height is real but cheap. Characters and cars carry a z value that is looked up from the block grid, never integrated by a 3D solver. Bullets fly on a flat plane at the shooter's height, only thrown weapons arc, and the camera is a straight-down perspective eye about seven blocks above the player that climbs with rooftops and with vehicle speed. The on-foot constants are now known from the matching decompilation: run speed is 1/16 block per tick, turning caps at 12 degrees per tick, and the jump is a nine-frame scripted hop that crosses a one-block gap but cannot climb. Falls use gravity of 0.01 block per tick squared with a cap of 0.1, and cars use 1/64 with a cap of 1/8 and a 0.7 bounce. Mapping practice is equally rule-bound: one lane is one block, traffic follows per-block arrows that must form closed loops, pedestrians walk wherever the block type says pavement, and pickups come from at most 120 script generators. Community experience adds the design lesson: small, loop-shaped, landmark-rich maps with no dead ends beat big ones, and Tiny Town's single ring road is the model. This report is a companion to "GTA2 world and gameplay reference" in the same folder, which covers the block format, vehicles, weapons, police and netcode.

## How to read the evidence labels

Five kinds of evidence appear below and they are not equally strong. **CODE** means a constant read from the CriminalRETeam matching decompilation of GTA2 PC v10.5 ([gta2_re](https://github.com/CriminalRETeam/gta2_re)). The files were read through a summarising tool, so constant values are reliable but control flow is paraphrased and should be re-checked in the file before being treated as exact. **DOC** means editor, tutorial or wiki documentation. **MAP-IMAGE** means a position estimated from WikiGTA's 768-pixel district maps at 3 pixels per block, accurate to about +/- 5 blocks. **SNIPPET** means a fact seen only in a search-result summary. **INFERENCE** means arithmetic or interpretation by the researchers. Coordinates are (x, y) in blocks with x running west to east and y north to south. Fixed-point values are converted to blocks (raw 16384 = 1.0), angles to degrees, and every per-second figure assumes 30 ticks per second and is therefore derived.

## Three square districts: water on the rim, ring avenues inside

### Each district fills the grid and saves its corners for set pieces

Every district's built area nearly fills the 256 x 256 square. Water appears as fringes on some edges plus one or two destination areas, never as a river through the middle, so bridges are rare landmarks, not chokepoints (INFERENCE from the maps). The positions below are MAP-IMAGE estimates from the WikiGTA road and satellite maps ([Downtown](https://static.wikigta.org/en/images/5/56/Downtown_District_map.png), [Residential](https://static.wikigta.org/en/images/0/02/Residential_District_map.png), [Industrial](https://static.wikigta.org/en/images/c/c4/Industrial_District_map.png)).

| District | Water (MAP-IMAGE) | Main road structure (MAP-IMAGE) | Rail (DOC) | Signature corners |
|---|---|---|---|---|
| Downtown | Broken strip on the north edge (x 55-256, y 0-25), south-west and south-centre edge, small east inlets near x 214, y 140-180 | Two divided avenues drawn as squares, about x 55-176, y 50-155 and x 121-219, y 113-216, overlapping at Avalon; each 100-120 blocks a side | 7 stations, 2 loops sharing Avalon | Loonie asylum (north-west), Zarelli peninsula (north-east), Ukita (south-west) |
| Residential | North strip with a dam, west edge from y 85 down, large south-west body holding a walled island, south strip, east patches | Thick outer ring about x 15-225, y 85-240; central cross from an east-west avenue near y 150 and north-south avenues near x 118 and x 143 | 3 stations, 3 lines | Redneck trailer park (north-west), walled Village (north-east), research centre (south-east), island (south-west) |
| Industrial | North-west corner coast with islets (x 0-70, y 0-60), north edge to about x 200; two ponds in the south-east | Nested rectangles: a divided ring about x 21-222, y 55-154, an inner rectangle about x 78-175, y 80-150 full of short streets, a lower ring to about y 211 | 7 stations, 2 loops plus an east-edge line | Mad Island (north-west), sewage plant (north-east), Krishna temple gardens (south-east) |

One source conflict concerns Downtown's water. gta.wiki says Downtown has no water access and that a player thrown into its water stands on it ([gta.wiki Downtown](https://gta.wiki/w/Downtown_District)). The road map shows water, and guides place pickups at the Flotsam docks and on an Ukita quay ([Cyberly power-up guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-powerup-guide.html)). The likely reconciliation, that Downtown's water is decorative, is unverified.

Water is a destination where it appears. Residential's north strip is a hydro-electric station with a dam road, and the district's one long bridge between Redneck and Zaibatsu land is remembered because bridges are scarce ([gta.wiki Residential](https://gta.wiki/w/Residential_District), [GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)). Industrial's coast is a working waterfront: three named dock areas plus Mad Island, with multi-part piers climbed by car ramps and one "warehouse island" reached only by roof jumps ([gta.wiki Special Tokens](https://gta.wiki/w/Special_Tokens), [Cyberly power-up guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-powerup-guide.html)). Map edges close three ways: open water, solid building mass, or in Industrial a rail line down the east edge at about x 250 (INFERENCE).

### Rings carry traffic; superblocks and dead ends cause the complaints

All three networks are orthogonal but deliberately irregular: wide ring avenues with a mesh of narrower streets, stubs and courtyards inside. Pixel estimates put thick avenues at 3-4 blocks wide, thin streets at 1-2, ordinary city blocks at 10-25 blocks a side, and Downtown's largest superblocks at 30-50 (INFERENCE from MAP-IMAGE). City blocks routinely hide an interior courtyard or alley entered from one side ([Cyberly power-up guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-powerup-guide.html)).

Veteran mappers rank the three clearly ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)). Downtown is "a confusing constant wrong-way trap": about four road loops force detours around building complexes that cars cannot cross, only two road surface types are used, pavement is uniformly white, and large dead-end alleys hold little or nothing. Residential is the community favourite because the ring-plus-cross avenues sit "in strategic positions" and each area has its own pavement colour. Industrial reads as well as Residential but has a hard-to-read central maze. No source describes one-way streets, roundabouts or road tunnels in the shipped districts.

### Rail is a second circulation layer and a footpath to the roofs

The cities hold **17 stations on 8 single-track lines**, each a closed circuit with trains running one way ([gta.wiki Subway](https://gta.wiki/w/Subway_in_GTA_2); the wiki flags this page as unverified).

| District | Lines and stations (DOC) | Notes |
|---|---|---|
| Downtown | West loop Avalon, Funabashi, Ukita, University; east loop Avalon, Zarelli, Omnitron, Altamount | Avalon joins both; tracks wander through blocks; electrified only at tunnel mouths |
| Residential | Morton-Wormley, Morton-Arbo, Arbo-Wormley | Large rectangular loops partly shadowing the ring road; some track below street level |
| Industrial | West loop Bayano (93, 160), Tedium (42, 59), Sennora (2, 167); central loop Bayano (100, 164), Tabernacle (202, 143), Krimea (143, 162); east line Pravda (249, 14), Maharishi (247, 184) | Station z is 3 on the two loops and 2 on the east line; Bayano has one platform per loop |

Since street level is z = 2, Industrial's two loops run one level above the street and the east line at ground level (INFERENCE). Track is walkable connective tissue: guides send the player along tracks, over metal platforms above them and up station stairs to roofs ([Cyberly power-up guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-powerup-guide.html), [Cyberly weapon guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-weapon-guide.html)). How much of each line is elevated, at grade or tunnelled is not documented.

### Territories are sectors around a neutral centre, told apart by the ground

Token coordinates give the area positions ([gta.wiki Special Tokens](https://gta.wiki/w/Special_Tokens)); ground textures come from the forum analysis ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)).

| District | Area positions from token coordinates | Ground identity | Landmarks |
|---|---|---|---|
| Downtown | Loonies north-west (x 9-84, y 5-57); Zarelli north (x 99-251, y 3-14); Avalon centre (x 67-161, y 66-138); Zaibatsu/Omnitron east (x 184-251, y 59-131); Altamount south of centre; Ukita south-west (x 29-129, y 233-252) | Only the small Loonie area differs (red pavement, grass) | Cathedral and cemetery, university, asylum, casino, Zaibatsu HQ, J-Lab |
| Residential | RV Park north-west (x 14-82, y 4-79); Village north-east (x 168-253, y 2-54); Xenoton north; Mall south of centre (x 147-176, y 178-182); Morton south-west; research centre south-east (x 190-241, y 234-251) | Dark green pavement north, yellow south, dirt and sand in the Redneck area, unique Village textures | Trailer park, gated Village, hydro station, mall, prison, army base, clock tower |
| Industrial | Mad Island north-west (x 4-37, y 22-34); Russian HQ north-centre (x 95-146, y 29-37); Krimea across the middle (x 78-210, y 66-104); Narayana south-east (x 122-237, y 201-246) | Blue pavement centre, yellow Krishna area, light red Russian area, grey sand on Mad Island | Power station, Vedic temple, Russian Cross, silos, three crane sets, container yards |

Downtown is criticised for empty plazas and monolithic filler buildings ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)). Each named neighbourhood gets roughly one hospital and one car shop, and often a police station. The district church sits near the centre and next to rail (INFERENCE from the guides). Districts hold 10, 15 and 14 named neighbourhoods respectively ([gta.wiki Residential](https://gta.wiki/w/Residential_District)).

**What this means for an original design.** Fill the play square and put water on two or three edges, where it doubles as boundary and destination. Build one obvious ring avenue with a cross through it, keep every superblock crossable by car or give it a foot shortcut, and make every dead end pay off. Give each territory its own ground and road texture before spending effort on buildings, because the community treats this as the main orientation aid and no minimap exists. Reserve corners for distinct compounds, place the respawn point centrally beside a transit hub, and treat rail as a slower diagonal route that also lifts players to roof level.

## Three arenas cut from Downtown: one loop, dense middle

All three multiplayer arenas were "sliced out of Downtown" and retextured, with simpler geometry than the finished district ([GTAMP forum: Tiny Town and Face Off](https://gtamp.com/forum/viewtopic.php?p=13687)). Sizes below assume the arena images share the districts' 3 pixels per block scale, which is unconfirmed; no source gives true dimensions.

| Arena | Source area and tiles (DOC) | Image size and layout (MAP-IMAGE) | Pickups (DOC) |
|---|---|---|---|
| Tiny Town | Part of Funabashi, Industrial tiles; smallest | About 92 x 53 blocks, playable core about 45-55 x 25-30. A rounded-rectangle ring road around five central buildings, a second loop off the south side, a small loop at the east end, one stub south-west; water west and north | Every weapon: 2 pistols, dual pistol, 2 machine guns, shotgun, 2 molotov spots, flamethrower, electrogun, rocket launcher, grenades, 3 vehicle weapons, 4 power-ups |
| Hidden Surprise | Zarelli, Downtown's north-east corner | About 121 x 61 blocks. A west ring around one large block, a central ring with a smaller ring nested inside, a tall narrow east loop; plazas on a northern strip against water | 2 pistols, 3 dual pistols, 3 machine guns, 2 silenced, 3 shotguns, 2 rocket launchers, 2 grenades, one each of flamethrower, electrogun, molotov; 4 vehicle weapons; 5 power-up types |
| Face Off | Funabashi and Ukita, Residential tiles; largest | About 122 x 76 blocks. A long northern ring with a second ring east of it, two or three spurs down to a southern road, small loops in both southern corners, green ground between | 3 pistols, 4 dual pistols, 4 machine guns, 2 silenced, 4 shotguns, 2 rocket launchers, 3 grenades, one each of flamethrower, electrogun, molotov; 4 vehicle weapons; 7 power-up types |

Sources: [WikiGTA Tiny Town](https://en.wikigta.org/wiki/Tiny_Town), [Hidden Surprise](https://en.wikigta.org/wiki/Hidden_Surprise), [Face Off](https://en.wikigta.org/wiki/Face_Off), with satellite images for [Tiny Town](https://static.wikigta.org/en/images/0/0e/Tiny_Town_satellite.png), [Hidden Surprise](https://static.wikigta.org/en/images/3/31/Hidden_Surprise_satellite.png) and [Face Off](https://static.wikigta.org/en/images/3/32/Face_Off_satellite.png).

On the same scale assumption arena roads are 2-3 blocks wide and Tiny Town's ring is about 150 blocks around, well under a minute per lap by car (INFERENCE). Pre-release Tiny Town had a depression, a bump and two dead-end roads; the dead ends were joined into loops for release. All Face Off players spawn at one spot beside a single pistol, which explains the community's "no spawn kill" etiquette ([WikiGTA Multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2))). A SNIPPET, not found on the page when read, says Tiny Town's player 2 starts near several fast cars while player 1 does not, that the rocket launcher sits at dead ends, and that the flamethrower is visible from the road below but harder to reach. WikiGTA's mapping guide separately cites Tiny Town as an unbalanced-spawn example ([WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))).

Why Tiny Town plays well is partly inference. Its small size, full weapon set and removed dead ends are documented. That its ring and second loop make every route re-cross the others, and that the ring suits cars while the interior suits players on foot, are the researchers' reading; no source states them. No text source describes the arenas' vertical features.

**What this means for an original design.** Start with a ring road of roughly 150 blocks around a walkable core of five or so small buildings, add one secondary loop, and keep the whole footprint near 50 x 30 blocks for two to six players. Stock every weapon class so each has a counter. Put the strongest items where reaching them exposes the player, and balance spawn distance to cars and weapons, because the stock arenas visibly do not.

## Half the prizes sit above the street

### Token heights show verticality rising district by district

Street level is z = 2. Script tutorials place street-level items at Z = 2.0 (DOC, [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)), and nearly all street and dockside tokens carry z 2 (INFERENCE). The table tallies the third coordinate of each PC token; the source page does not explain that number, so reading it as height is an inference ([gta.wiki Special Tokens](https://gta.wiki/w/Special_Tokens)).

| Token z | Downtown | Residential | Industrial |
|---|---|---|---|
| 1 | 0 | 1 | 0 |
| 2 (street) | 26 | 21 | 16 |
| 3 | 9 | 11 | 17 |
| 4 | 5 | 7 | 8 |
| 5 | 7 | 6 | 5 |
| 6 | 3 | 4 | 4 |
| Share above street | 48% | 56% | 68% |

Reachable roofs therefore sit one to four levels above the street; taller buildings exist as backdrop, but typical and maximum building heights per area are not stated anywhere (INFERENCE and gap).

### A fixed vocabulary of ways up

Routes come from the Cyberly [power-up](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-powerup-guide.html) and [weapon](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-weapon-guide.html) guides, read through a summarising tool, so treat them as patterns and not exact directions.

| Access type | Examples | What it tests |
|---|---|---|
| Exterior stairs, named by compass side | Police station roofs in Tedium, Pravda and Narayana; a Belmont motel roof | Finding the stairs |
| Stairs, walkway, gap chain | J-Lab: west stairs, second stairs, jump a gap; University: stairs, platform, hallway, jump | One jump |
| Footbridges at roof level | Altamount street footbridges; a platform from a neighbouring building to the Avalon hospital roof | Route knowledge |
| Car ramp at speed | Escobar: drive south flat out, hit a ramp, land on a tower; Wormley mall: ramp to roof, second ramp, then a jump | Car choice and speed |
| Hidden ramp, tuned speed | Largo car shop roof needs a medium-speed car; another needs a fast one | Discovery |
| Drivable roofs and decks | Residential mall roof reached by driving up stairs; a pillared deck over the RV Park | Driving precision |
| Pits and drops | A rocket launcher in a pit between a hospital and a bank; drop-down gaps | Commitment |

Most routes are two to four steps and test one skill. Branching buildings are rare highlights: one Altamount building has stairs on three sides, platforms and a courtyard gap, with health, armor, weapons and power-ups on different branches, and a veteran calls it the best place for havoc in Downtown ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)). Downtown is the only district that puts bollards on some stairs to keep cars off them, which implies cars climb stairs elsewhere.

### Reward tiers map onto access tiers

| Tier | Where | What |
|---|---|---|
| 1 | Street-level courtyards and hospitals | Health, armor and machine gun, repeatedly clustered together |
| 2 | Alleys and dead ends | Silenced machine gun, grenades, fast reload, jail card |
| 3 | Awkward corners (pit, cemetery edge, third pier, pond footbridge) | Rocket launchers |
| 4 | Stairs-and-roof routes | Strong items, police-station roof rewards |
| 5 | Car jumps and jump chains | Invulnerability, extra lives, multipliers, many tokens |

The tiering is the researchers' reading of the guides, not a stated design rule. Two shipped defects are instructive: a flamethrower placed one block below ground, hence unreachable, and a multiplayer spawn above a two-block drop that costs health at match start ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)).

**What this means for an original design.** Budget about half of all pickups above street level, mostly one or two levels up, with a few at the top of the reachable range. Let players see the prize from the street before they find the way up. Keep routes short, one skill each, and build one or two branching "playground" buildings per map. Tie reward strength to access difficulty, and validate every pickup and spawn against the ground height under it.

## On foot: fixed speeds and a scripted hop

All constants in this section are CODE from [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp), [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp), [Ped.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Ped.cpp) and [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp); per-second values are derived.

| Quantity | Value per tick | Derived at 30 Hz |
|---|---|---|
| Player top speed (also forced during a jump) | 1/16 block | 1.875 blocks/s |
| Player acceleration | 1/256 block per tick | Full speed in 16 ticks, about 0.53 s |
| NPC walk / run / collision shuffle | 1/64, 3/64, 1/32 block | 0.47, 1.41, 0.94 blocks/s |
| Player turn-rate cap | 12 degrees | 360 degrees/s |
| Player turn acceleration | 5 degrees per tick (3 while attack is held without forward) | Cap reached in 3 ticks |
| Turn while jumping | Cap 6 degrees, acceleration 1 degree | 180 degrees/s |
| NPC turning | 6-degree steps; limit 12 degrees when faster than 1/32, 24 when slower, 45 when stopped | |
| World collision probe | Radius 0.125 block, offset 0.2 | |

Releasing both turn keys zeroes turn speed at once, so there is no turning inertia. Pressing the opposite direction flips the facing 180 degrees. No player walk speed or strafe was seen, though the player state handler was only read in summary. Ped defaults also hold a "run speed" of 0.8 whose meaning is unknown. A SNIPPET of memory-editing threads corroborates the run speed (default 1024 raw, which is 1/16) and notes that a hacked-up speed outruns the camera ([gtamp memory addresses](https://gtamp.com/forum/viewtopic.php?p=8406)).

### The jump is an animation, not an arc

Jump fires on the key-down edge of the handbrake/jump key; no must-be-moving or on-ground test was seen. `DoJump` sets velocity to full run speed and records the starting floor height, so a standing jump still launches forward and there is no vertical-only jump.

| Jump frame | Effect (CODE, control flow paraphrased) |
|---|---|
| 0-4 | z rises by about 0.05 block per frame |
| 5 | Apex hold; frame delay set to 3 |
| 6-7 | z moves down by half the remaining gap to ground |
| 8 | Land; z snapped to ground but never below the take-off height |

Player frame delay is 2 and other peds use 1. The sprite scales up to about 1.36x at the apex. While jumping, the "block below is air, so fall" check is suppressed, electrified-floor shock is skipped, some sprite collision is skipped, and a ped overlapping a car is drawn passing over it. Peak height is about 0.25 block if the increment applies once per frame, or about 0.5 if it applies every tick; this is unresolved. Either way a jump cannot climb onto a higher block. Estimated duration is 16-22 ticks, about 1.0-1.4 blocks of travel, consistent with the documented one-block gap (INFERENCE).

### Height is looked up, and falling is a timer

Ped z is re-derived from the map each tick. On a slope it equals the slope surface, and off a slope it truncates to the block level. Slope surface height rises linearly along the slope axis, with a scale of 1.0 for one-block gradients, 0.4985 for two-block and 0.1272 for eight-block. No slope speed penalty for peds was found. The player's step-forward test always passes, so walls stop the player through face collision bits, not step height (INFERENCE). There is no ledge-stop for the player: walking onto air starts a fall. NPCs at an edge jump if the tile below carries arrows and otherwise fall, and may leave pavement only when jumping, dead or flagged.

| Fall quantity | Value (CODE) | Derived |
|---|---|---|
| Gravity | 0.01 block/tick squared | 9 blocks/s squared |
| Terminal fall speed | 0.1 block/tick | 3 blocks/s, reached after 10 ticks |
| Edge nudge on entry | 1/16 block toward the tile centre if within 10/64 of an edge | |
| Landing window | Ground z up to ground z + 1/8 | |
| Damage frames | Fall-animation frames 10-13 deal 4 damage per tick shown | |
| Lethal frames | Frames 14-16 switch to the lethal-fall animation; landing in it kills unless invulnerable | |

Lethality is therefore decided by how long the fall animation has run, not by measured height. If the animation advances every 2 ticks, damage starts near 1.5 blocks fallen and death near 2.4. If it advances every tick, the thresholds would be about 0.6 and 0.95 blocks, which contradicts observed play, so the 2-tick reading is more plausible but unverified (INFERENCE). It agrees with the forum report that a two-block drop costs health and with the design spec's rule that three or more blocks kills; the companion report notes that the spec contradicts itself on one block. The health scale behind "4 damage" was not read. A non-lethal landing on a car, object or ped triggers another jump, so the ped bounces off. No logic for standing on or being carried by a car or train roof was found in the parts read.

**What this means for an original design.** Copy the shape, not only the numbers: instant-stop turning at up to 360 degrees per second, a half-second ramp to about 1.9 blocks per second, and a committed forward hop of just over one block that suppresses ground checks and can be steered at half rate. Make every level change on foot a walkable slope. Decide fall damage by height directly, using roughly one block safe, two blocks hurt, three blocks dead, since the original's animation timer is an implementation accident. Keep falls slow at 3 blocks per second; the floaty drop is part of the look.

## Vehicles follow the ground and fall without tumbling

All CODE from [CarPhysics.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/CarPhysics.cpp) and [Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp), control flow paraphrased; the last third of CarPhysics.cpp was not read.

| Vehicle quantity | Value | Derived or note |
|---|---|---|
| Maximum z | 8 - 1/64 | |
| Air gravity | 1/64 block/tick squared | About 14 blocks/s squared |
| Terminal fall speed | 1/8 block/tick | 3.75 blocks/s after 8 ticks |
| Step up | Ground 0.5 or more above the car is a higher level; 1.0 or more is a wall | Under 0.5 is climbed instantly |
| Step down | Ground 0.5 or more below hands over to air | |
| Slope climb | z change = travel along the slope axis x 1.0, 0.4985 or 0.1272 | Purely geometric |
| Downhill force | 0.04 scaled by mass, on one-block (45-degree) slopes only | Off when braking or handbraking; none for trains |
| Landing bounce | z velocity x -0.7; zeroed below 1/32 | |
| World impact damage | Base 15 | No height scaling seen |
| Landing on another car | Bounce at 0.7; damage = mass x z speed x 50 | Otherwise car-to-car base is 50 |
| On top of sprites | z raised to the highest sprite z + 0.2 | "Crushing" mode |

Cars become airborne when no sprite corner touches ground and the surface is not a slope. Ramp jumps come for free: leaving a slope top with the ground at least half a block lower starts air state, with vertical velocity seeded from the current climb rate, so a faster approach up a steeper ramp gives more lift (INFERENCE). A one-block drop from rest takes about 12 ticks, 0.4 seconds. There is no pitch, roll or flip state anywhere in the code read. Driving under bridges works because ground lookup searches downward from the car's own z and sprite collisions are filtered by z overlap. Trains use a separate routine that follows railway blocks only. Whether a car can rest on another car's roof is not shown.

**What this means for an original design.** A kinematic height-follower is enough: snap to ground within half a block, go ballistic beyond it, bounce at 0.7 and never rotate out of plane. The half-block step rule is what makes kerbs trivial and one-block ledges into walls. Use two-block gradients as the standard car ramp and reserve 45-degree slopes for places where roll-back matters. Height-scaled landing damage is absent in the code read, although the companion report records a design-document figure for falling one block, so choose deliberately.

## Bullets stay flat, grenades arc, water and rails kill

### Projectiles treat height three different ways

CODE from [Weapon.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Weapon.cpp) and [Object_5C.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Object_5C.cpp).

| Projectile | Height behaviour | Constants |
|---|---|---|
| Bullets | Spawn at the shooter's z; movement vector is 2D with no pitch and no z velocity | Muzzle offset 0.25 block; a 0.25-high probe halfway to the muzzle cancels shots fired while pressed against a wall; dual pistols at +/-3 degrees; shotgun 5 pellets at 0, +/-3, +/-6 degrees |
| Rockets and vehicle weapons | Spawn at the ped's or car's z, same flat model | Rocket reload 50 ticks (pistol 20, dual 10, shotgun 40, machine gun 2) |
| Grenades and molotovs | Spawn at ped z + 0.5 with true z motion | Speed: grenade 0.01 + (strength/60) x 0.12, molotov 0.02 + (strength/60) x 0.1 block/tick, plus 0.0508 if the thrower is moving; grenade fuse (96 - charge)/8, and a full charge of 96 detonates in hand |
| 3D objects in general | Gravity grows z acceleration by 1/2048 per airborne tick; bounce restitution 0.7; stop when z speed is above -0.1; z capped at 8 - 1/64; a block above zeroes z speed | |

Because bullets never pitch, a shot from a roof passes over everything below, and players cannot shoot between levels (INFERENCE from the code). Two throw parameters, -1/512 and 0.1, are probably initial z acceleration and z speed, but that mapping gives an implausibly long arc against the fuse and is uncertain. Per-tile collision has three settings: none, wall (blocks bodies, bullets pass) and wall plus bullet. By convention fences are shoot-through walls and small poles have no collision ([WikiGTA Collision info](https://en.wikigta.org/wiki/Collision_info_(GTA2))). Bullet speed and range live in a file that was not read.

### Water is a tile flag with no depth

Water is a property of the lid tile graphic, marked in the style file, not a block type ([map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)). A ped touching it enters a sinking state with a **10-tick** timer, about a third of a second, and dies at zero; leaving a car that is in water drowns the ped at once ([char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)). A car with all four corners over water stops, has its z frozen, shrinks by 2 units per tick with a splash each tick, and is then removed, killing everyone inside. Corners still on land each receive an impulse of (corner - centre)/50, so a car half over the edge is tugged, not sunk ([Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp)). Two sources differ on presentation: the design document cited in the companion report says vehicles explode in water, while the decompiled code shows the halt-shrink-remove sequence. Whether the water check is skipped mid-jump is unconfirmed, as is the exact drowning condition.

### Electrified rails are a shock meter

Each tick a ped stands on an electrified floor, not jumping and not in a vehicle, a counter gains 3; it decays by 1 per tick otherwise, and at the default threshold of 100 the ped enters an electrocuted state ([char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)). That is about 34 ticks, 1.1 seconds, of continuous contact. Crossing one rail tile at run speed adds 48, two adjacent tracks add 96, just under the threshold, and jumping adds nothing (INFERENCE). Sources conflict on lethality. The wiki says the tiles kill pedestrians ([WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))). The code as summarised shows a stun that ends after 100 ticks, with a death cause recorded but no lethal step seen. Downtown's tracks are electrified only at tunnel mouths ([GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639)).

**What this means for an original design.** Flat bullets are a level-design rule as much as a physics one: height is cover, and rooftop players can only be answered by climbing, by explosives or by thrown weapons that clear a one-block wall. Decide early whether to keep that, because it shapes every roof. Make water instant, depthless and one level below the ground, and let a jump be the only way across a one-block channel. A shock meter that tolerates one crossing but not loitering is a better hazard than an instant kill.

## The camera is an eye seven blocks up

All CODE from [Camera.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Camera.cpp); the view sizes and angles are derived.

| Camera quantity | Value |
|---|---|
| Default zoom | 0.8875 (dead-player zoom constant 3.555) |
| Camera z target, on foot and in cars | max(target z - 2, 1) |
| Eye height | 8 blocks above the camera z value |
| Visible half-width | (7 + camera z) / zoom / 2 blocks; half-height is 0.75 of that |
| Speed lift in vehicles | speed = velocity x 16; if above 1.5, camera z += speed (trains use a fixed 8) |
| Look-ahead in vehicles | 240 px or 180 px by heading quadrant; x 0.75 for cabs with trailers; x (1 - suspicion/128), down to 0.5 while chased; none for trains, tanks or peds |
| x/y smoothing | Acceleration 1/64 block/tick squared, max speed camera z x 3/16 block/tick |
| z smoothing | Constants 1/128, 5/8, 1/640, 5/64 (asymmetric; parameter order unconfirmed) |
| Zoom smoothing | Step 1/64, max 1/16 |
| Manual pan | 5 px/tick rising by 5 to 20; capped at 300 px in x and 220 px in y; suppresses movement that tick |
| Limits | Pending z clamped 0-14; culling margin 0.75 block |
| Shake | amount/64 on x, y and z; sign flips and decays by 0.75 each application |

At street level the on-foot view is about 9 blocks wide by 6.8 tall at 4:3, from an eye 7 blocks above the player, with a field of view near 59 by 46 degrees (INFERENCE). The camera does not rise for the first step up, then climbs one block per block, so on a z = 7 roof the view is about 13.5 blocks wide and the eye is 6 blocks above the player. A car at 0.1 block per tick just trips the speed lift for +1.6; at 0.3 the lift is +4.8 and the view is about 14 blocks wide. The lift is a step in the target that the slow z smoothing hides, which produces the lazy drift. Nothing in the camera code handles roofs hiding the player, and the map renderer was not read.

**What this means for an original design.** Use a real perspective camera whose height is the only zoom. Show about 9 blocks across on foot and about 14 at speed, lead vehicles by roughly a third of the screen and shrink that lead under pursuit, and smooth height far more slowly than position. Raising the camera with the player's floor keeps roofs readable. Occlusion under overhangs is unsolved in the sources, so plan your own answer.

## Building the map: one-block lanes, closed loops and script limits

### Roads and traffic work like a conveyor belt

A lane is one block. Roads are painted from a half-road tile mirrored for the opposite direction, so a basic two-way street is 2 blocks wide and a "4-lane road" is 4 (INFERENCE from [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))). Painted road is still pavement until the block type is set to Road and given green arrows.

| Rule (DOC) | Detail |
|---|---|
| Arrows | A car follows the arrow of the block it is on; plain corners need one arrow, and only junction blocks carry several |
| Closed loops | The engine cannot handle dead ends and cars cannot U-turn in tight bends; every road must join into a circuit |
| Uncontrolled junctions | A car that can go straight always does; turning choices happen only inside traffic-light zones |
| Stop lines | Tiles with a line across make cars pause briefly |
| Traffic-light zones | On a valid junction only, never over slopes, at least one screen from another; poles are scenery the mapper must build within a block of the junction |
| Rule of thumb | Any 4-lane road gets lights ([Project Cerbera Zones](https://projectcerbera.com/gta/2/tutorials/zones)) |
| Margins | Leave pavement beside roads to pass jams, and extra room at corners |
| Rail crossings | Remove road arrows where track meets a junction, or the train follows the road |
| Parked cars | Scripted with position, remap, rotation and model; limit 48 (8 on PlayStation) ([DMA scripting doc](https://projectcerbera.com/gta/2/tutorials/scripting)) |

Red arrows were meant for mission paths and ambient traffic ignores them. A SNIPPET adds that cars spawn only on Road blocks with green arrows. Light timing, the exact definition of a valid junction and pavement-width conventions are undocumented.

### Pedestrians follow block types

Peds walk on Pavement, tolerate but avoid Field, and stay off roads only because roads are typed Road. Gardens are typed Field to keep crowds off, and roofs are typed Field so they are solid but unpopulated ([WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2))). Density comes from information zones carrying eleven values from 0 to 1000; DMA's guide says 500 gives roughly one car and one or two peds per cycle and 1000 roughly two cars and three peds ([DMA scripting doc](https://projectcerbera.com/gta/2/tutorials/scripting)). Peds wait only where a platform or bus-stop zone covers pavement beside the track or road. The wander algorithm is not documented.

### Height, bridges, rail and edges

| Element | Convention (DOC unless marked) |
|---|---|
| Ground | Street items at Z = 2.0; a new editor map already has water under the ground slab, so a quay is a one-block drop (INFERENCE) |
| Buildings | Extrude a footprint one layer at a time, type the top layer Field, delete hidden faces; avoid very large buildings and leave alleys |
| Slopes | Gradients 1, 2 or 8 blocks long; pillars and thin blocks are never solid without a scripted invisible tower |
| Bridges | Copy the road one level up, a 2-block gradient ramp on each bank, road slab between, type Road, delete pavement left inside the ramps |
| Fences, ladders, grids | Flat, transparent, two-sided faces; one flat face per block; crates should be jumpable to form routes |
| Rail track | Field-type blocks with green arrows on electrified rail tiles; closed loop; corners and slopes must be roofed because trains cannot be drawn turning or pitched; one empty block around corners; no S-bends |
| Stations | Platform zone on pavement beside the track, at most 1 block wide, typically 4-6 long; stop point 3-4 blocks beyond; entry about 10 blocks before and exit about 10 after |
| Rail limits | 3 tracks, 5 stations per track, 12 stations per map; a cab plus four 2-block cars is about 10 blocks; carriage limit is 4 in DMA's guide but up to 9 reported working ([Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)) |
| Doors | A double garage door needs 2 free blocks each side and 3 deep; a single needs 1 each side and 3 deep |
| Map edge | An invisible solid wall that must stay intact; beyond it the outermost blocks repeat forever, so rim tiles should be uniform water or mass ([WikiGTA Level edge](https://en.wikigta.org/wiki/Level_edge_(GTA2))) |
| Zones at the edge | Navigation zones reach the edge even over water; gang zones stay one cell in and must contain a complete road loop |

No block-by-block recipe for DMA's stairs, fire escapes or walkways was found. Because peds cannot climb and the jump is under a block high, stairs are almost certainly ordinary one- or two-block gradient slopes with stair or grid textures; this is inference from the movement code, not inspection of the shipped maps. Train speeds by phase are in the companion report. Restart zones belong at every hospital and police station, at most about 4 blocks a side, and multiplayer spawns are up to six scripted player positions ([WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))).

### Lighting and sound

| Lighting item | Value (DOC) |
|---|---|
| Light parameters | Radius 0-7.999 blocks (one tutorial says 0-8), intensity and RGB 0-255, on/off delay 0-255 cycles, random 0-255 |
| Street lights | Directly above the kerb, about 6 blocks apart on alternating sides (12 on the same side) |
| Junctions | Always lit; leave signalled junctions to the traffic lights' own glow |
| Ambient level | 0.0 black to 1.0 normal; a template uses 0.75, DMA's example 0.40 |
| Building shading | 0-31 with 15 normal; a template uses 20 |
| Multiplayer caution | Keep on + random and off + random under 255; very short delays caused desync |

Lighting goes last, tinted to what it lights, with dark alleys left as contrast ([Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)). Ambient sound emitters vary widely in range, so an area needs several ([Project Cerbera Sound](https://projectcerbera.com/gta/2/tutorials/sound)).

### Pickups are generators with a hard cap

A generator is a position, rotation, type, minimum and maximum delay in cycles (0-65535) and an ammo count. Generators start off, several can share a position, and a level holds **at most 120** ([WikiGTA Object placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2))).

| Example or limit (DOC) | Value |
|---|---|
| Shotgun, tutorial | 3000-3600 cycles, 15 ammo |
| Flamethrower, tutorial | 1500 fixed, 20 ammo |
| Arena style | 0/0 delay, 99 ammo |
| Parked cars | 48 |
| Cranes | 10 |
| Crusher | Plus-shaped 5-block footprint, nothing above; reward list of 18 cars (DMA) or 19 (WikiGTA) |
| Radio stations | 4 per level |

The delay values in the official district scripts were not found. Scripts can also add, remove or change blocks live, for destructible walls and gates ([DMA scripting doc](https://projectcerbera.com/gta/2/tutorials/scripting)). The recommended order is rail first, then landscape, block types and arrows, zones, lights, and script entities last.

**What this means for an original design.** Store per-block ground type and arrow bits, and validate them automatically: every arrow chain cyclic, multi-arrow blocks only inside signalled junctions, a respawn zone present, names covering the whole map, pickup heights matching the ground. Keep entities visible in the editor, since their invisibility was the community's worst pain. The min-max respawn window is an anti-camping lever worth keeping. The roofed rail corners are an engine limit, so an original game can show trains turning or keep the boxed-in look as style.

## What the community learned about multiplayer maps

| Topic | Advice | Source |
|---|---|---|
| Size | Small beats large; cut dull parts; every structure must be a fight area, escape, shortcut or blockade | [WikiGTA multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)) |
| Readability | Small memorisable buildings, an easy-to-find ring road reaching every area, landmarks, zone names | Same |
| Dead ends | Avoid blocked alleys and long piers; give enclosed weapon spots several exits | Same; [GTAMP forum](https://gtamp.com/forum/viewtopic.php?p=13639) |
| Spawns | Equal distance to weapons, roads and cars; quiet spot near a road and one weapon; never a weapon exactly on a start | Same |
| Starter template | Six players in a ring 1-1.5 blocks around a central rocket launcher, each with a personal car and $50,000 | [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer) |
| Weapons | Visible, logical spots; strong ones harder to reach; always supply counters | WikiGTA |
| Power-ups | Use invulnerability and invisibility sparingly; popular revisions remove them | [gtamp maps list](https://gtamp.com/maps/) |
| Verticality | Hidden Surprise TDM added ramps to speed access to high spots and moved strong weapons into unused corners | Same |
| Arena tricks | Invisible ceiling to stop bodies flying far; instant 99-ammo respawns | Same |

One conflict: WikiGTA advises putting weak weapons on busy routes, while an experienced reviewer asks mappers to leave weak weapons out because they clutter weapon switching (gtamp forum post by BenMillard, read through forum search). A veteran guide rates the rocket launcher, flamethrower, electrogun and vehicle mines 5/5 and the pistol 1/5, and lists spawn-killing, hiding, mines under bridges and invulnerability abuse as resented behaviours ([Project Cerbera Multiplayer Strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)). The community catalogue is dominated by Tiny Town variants and bare arenas, so compact maps are the norm for two to six players; that reading comes from catalogue prominence, not a poll. No source gives a numeric map size per player.

**What this means for an original design.** Target a map that a car laps in well under a minute, with three to five visually distinct sub-areas. Put top-tier weapons on roofs or islands that have two exits and a fast way up, staples on the ring, a parked fast car at every spawn and a counter near every dominant weapon. Avoid bridges that invite mine camping, and leave out invulnerability unless a mode needs it. Since bots come first in this project, the closed-loop arrow network and pavement typing give bots usable navigation data without extra authoring.

## Conclusion

The research changes the picture of GTA2's third dimension from "a 3D city" to "a stack of 2D layers joined by slopes". Almost every vertical behaviour reduces to a lookup of the ground under a point, a half-block tolerance and a handful of constants. That is why the feel is reproducible, and why rooftops play as separate arenas: the flat-bullet rule isolates them and the camera rises to meet them. The layout findings point the same way. The parts players remember are loops, distinct ground and short climbs with visible prizes, and the parts they resent are filler mass, uniform paving and long dead ends.

For an original game the priority order follows: fix the constants that define feel, test them on a Tiny Town-scale ring map, and only then scale to a district. The remaining unknowns are narrow and mostly checkable in the decompilation or by measuring the running game.

## Open questions not answered by the notes

| Topic | What is missing | Where it could be found |
|---|---|---|
| Jump | Whether the 0.05 rise applies per frame or per tick, hence peak height (0.25 or 0.5) and exact duration | Frame-delay handling in char.cpp |
| Fall damage | Ticks per fall-animation frame, hence true damage and death heights; health scale of "4 damage" | char.cpp, Ped.cpp |
| Player movement | Walk toggle, backward movement and strafing in the player state handler; meaning of the 0.8 "run speed" | char.cpp player state |
| Roof riding | Whether a ped can stand on or be carried by a car or train | Unread parts of Ped.cpp and char.cpp |
| Projectiles | Bullet and rocket speed, lifetime and range; bullet-wall flag handling; meaning of the two throw parameters | ObjectDefinitions.cpp, Object_5C.cpp |
| Vehicles | Value of dt per tick; resting on another car's roof; unread tail of CarPhysics.cpp | CarPhysics.cpp |
| Water | Exact drowning condition; whether water is checked mid-jump; why Downtown water is described as solid | Car.cpp, char.cpp, in-game test |
| Electrified rail | Whether shock ever kills; which tiles count | char.cpp, floor-type function |
| Camera | Parameter order of the z smoothing; whether the 0-14 clamp applies in normal play; roof hiding or fading | fix16.cpp, MapRenderer.cpp |
| Districts | Bridge counts; elevated versus tunnelled rail; Downtown and Residential station coordinates; building heights; territory boundaries | Original map files, WikiGTA Locations maps |
| Roads | One-way streets, lane counts, pavement widths, junction definition, light timing, arrow-blocker zones | Map files, DMA map-format document |
| Stairs | Block recipe, width and slope ids of DMA's stairs and fire escapes | Original map files |
| Arenas | True dimensions, spawn positions per player count, pickup positions, vertical features | Arena map and script files |
| Pickups | Generator delays and ammo in the official scripts; kill-frenzy and stunt-jump locations | Decompiled official scripts |
| Multiplayer sizing | Blocks per player, vehicle density guidance, any ranking of custom maps | Not found in any source |
| Lighting | Cerbera's wide-road and narrow-road presets (only in screenshots); light height and count limits | Tutorial images |
