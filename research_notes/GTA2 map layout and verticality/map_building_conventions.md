# GTA2 map-building conventions and multiplayer map design (how mappers actually build levels)

Scope note: GTA2 (PC, 1999) only. Sources are mainly the WikiGTA modding tutorial series (2008-era, Dutch community), Project Cerbera tutorials (Ben "Cerbera" Millard and Chris "Pyro" Hockley, incl. a mirror of DMA's scripting document), and gtamp.com forum threads read through the browser pane (gtamp.com returns 403 to plain fetch). Everything is paraphrased. Where a number is not in a source it is listed under Gaps, not guessed. "Block" = one map cube; script coordinates use block units with .5 = block centre.

## Roads: widths, junctions, traffic arrows, traffic lights, parking

### Takeaway
A lane is one block wide and roads are painted from "half road" tiles mirrored to form the two directions; the block must be set to type Road and carry green arrows, which the AI follows like a conveyor belt. Every road network must be a closed loop (no dead ends), only junction blocks carry more than one arrow, and traffic-light zones go on proper junctions, away from slopes and at least a screen apart.

### Cited Findings
- Road surface is built from a "half road" tile (tile 276 in wil.sty) drawn onto ground; the opposite lane is the same tile mirrored, and bends use dedicated corner tiles (262, 265, 279) rotated/flipped — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- Freshly drawn road tiles are still block type Pavement, so peds walk there and no cars appear; every road block must be explicitly set to type Road (shown black with green arrows in block-type view) — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- The DMA editor auto-assigns arrows when a block is set to Road; corner arrows are frequently wrong and must be corrected by hand with the per-block Green L/R/U/D tick boxes — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- Mental model for arrows: a conveyor belt. A car follows the arrow of the block it is on; when a straight path runs into a block whose arrow points another way, the car turns. Plain corners need only one arrow per block; only junction blocks get multiple arrows, and junctions of any size are built the same way (extra arrows on the blocks where a choice exists) — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- The engine cannot cope with dead ends and cars cannot U-turn in tight bends, so each road's start and end must be joined into a closed circuit — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- At an uncontrolled junction a car that could go straight or turn always goes straight; turning choices only happen at junctions with a traffic-light zone — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- Road tiles with a line painted across them (stop lines) make cars pause briefly before continuing — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- Red arrows were meant for mission paths and are not used by ambient traffic — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2)). (Search snippet of a gtamp post phrases it as green = car traffic and trains, red = non-traffic/other; snippet only, not read in full.)
- Leave free space (pavement) beside roads so players can get round jams, and extra room at corners because vehicles need space to turn — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- Traffic-light zone rules: placed on a junction; must not cover slopes; must be at least one screen away from other traffic-light zones; only works on a "valid" junction; the mapper must build the signal poles as scenery or the lights float in mid-air — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- Cerbera's rule of thumb: any 4-lane road should get traffic lights; the zone is defined from the junction's top-left and bottom-right block coordinates read off the map editor — [Project Cerbera Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Signposts/poles should sit within one block of the junction, otherwise the engine-drawn lights look like they float (changelog of the GTA1-cities conversion) — [gtamp forum search result, "GTA1 Cities in GTA2" thread](https://gtamp.com/forum/search.php?keywords=traffic+lights+zone+junction&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=600)
- Light sprite placement logic is awkward with central medians and unequal-sized junctions; east/west-bound lights seem always to be drawn on the north side of the block (observation by BenMillard, 2013) — [gtamp forum search result, Epic editor thread](https://gtamp.com/forum/search.php?keywords=traffic+lights+zone+junction&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=600)
- Zebra-crossing tiles can be set to Pedestrian type and traffic still drives over them; with a custom .sty a crossing tile could be flagged as a junction/stop tile so cars stop (BenMillard, "IIRC") — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Car-park conventions from the same post: use the plain mid-road tarmac tile to avoid wiggly pavement edges in car parks; junction stop-line tiles without a centre line make neat parking bays; a car park should connect to a road (or be grassed over) rather than sit isolated — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Parked cars are scripted, not map data: `PARKED_CAR_DATA name = (X,Y,Z) remap rotation MODEL`; omitting Z drops the car on the highest solid surface; they sit idle until stolen and do not consume mission-car slots; DMA's doc states a limit of 48 parked cars (8 on PSX, "may change") — [Project Cerbera Vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Parking realism tip: deliberately mis-angle parked cars by 1-3 degrees and offset positions slightly — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Rotation example in WikiGTA: 180 = facing north; Cerbera's multiplayer template uses 0/45/90/... for peds and cars — [WikiGTA Vehicle placement](https://en.wikigta.org/wiki/Vehicle_placement_(GTA2)), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Tram/rail tracks crossing roads: traffic arrows had to be removed where a T-junction met the track because the train followed the road arrows off its route — [gtamp forum search result, Pyro post](https://gtamp.com/forum/search.php?keywords=arrows+traffic+junction+green&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=600)
- Ambient vehicles are generated by the engine on roads; only parked and mission cars are scripted — [WikiGTA Vehicle placement](https://en.wikigta.org/wiki/Vehicle_placement_(GTA2)). Cars spawn only on Road-type blocks that have green arrows (search snippet of a gtamp post; not read in full).

### Inferences
- One lane = one block: the "half road" tile is a single block and is mirrored for the other direction, so a basic two-way street is 2 blocks wide and Cerbera's "4-lane road" is 4 blocks (2 per direction). Cerbera's lighting tutorial distinguishes "4 or more lanes" from "3 or fewer", implying 1-, 2-, 3- and 4+-lane roads all occur.
- For an original format: store per-block arrow bits; require every arrow chain to be cyclic (validate "no sink blocks"); allow multi-arrow blocks only inside traffic-light rectangles if the "straight unless signalled" behaviour is to be reproduced.
- One-way streets and roundabouts are simply single-direction arrow loops under the conveyor model; nothing in the sources describes special handling.
- A "valid junction" for lights is probably a rectangular block of Road tiles where two arrow flows cross, fully covered by the zone; the sources never define it precisely.

### Gaps
- No source gives pavement width conventions (typically 1-2 blocks in the official districts by observation, but uncited).
- Traffic-light timing (cycle length) is not documented in any page read.
- "Arrow-blocker" zones: not mentioned in WikiGTA or Cerbera; no practical guidance found.
- Exact definition of a valid junction, behaviour at T-junctions with lights, roundabout practice: not documented.
- Whether arrows can be diagonal/combined for lane changes: not covered.

## Pedestrian routing

### Takeaway
Block type drives everything: peds walk on Pavement, tolerate but avoid Field, and are kept off roads simply because roads are type Road; ped and car density come from Information zones configured with MAP_ZONE in the script.

### Cited Findings
- Block-type colours in the DMA editor (key 2): red = air/wall (air not walkable), grey = Pavement (peds walk here), green = Field (walkable but peds prefer to avoid), black = Road (cars only where green arrows exist), yellow = transparent, orange = invisible solid wall (level edge) — [WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2))
- Grass/gardens are painted then set to Field specifically so ambient peds stay off them; roofs are set to Field so they are solid/walkable but unpopulated — [WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2))
- Road tiles left as Pavement get walked on by peds and get no traffic — [WikiGTA Creating roads](https://en.wikigta.org/wiki/Creating_roads_(GTA2))
- MAP_ZONE on an Information zone sets 11 values: car density, good/bad/police car ratios, ped density, mugger/car-thief/Elvis/gang/police ped ratios, gang-car ratio; densities and ratios are 0-1000; DMA's doc: density 0 = none, 500 is roughly one car per cycle and one or two peds, 1000 roughly two cars and three peds — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting), [WikiGTA Creating gangs](https://en.wikigta.org/wiki/Creating_gangs_(GTA2))
- Example values: "rich, low crime" `(1000,600,200,100, 1000,20,20,100,0,100, 0)`; "ghetto" `(1000,150,300,10, 1000,200,100,10,500,10, 400)`; Cerbera's "very busy city" `(1000,350,200,0, 1000,100,100,100,700,0, 450)` — [WikiGTA Creating gangs](https://en.wikigta.org/wiki/Creating_gangs_(GTA2)), [Project Cerbera Gangs](https://projectcerbera.com/gta/2/tutorials/gangs)
- Peds wait at stations/bus stops only where a platform zone covers Pavement blocks next to the track/road — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains), [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- Electrified rail tiles kill peds who step on them — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))

### Inferences
- A pedestrian "navmesh" in this engine is just the set of Pavement-type blocks; continuity of pavement around a block and across crossings (crossing tile typed Pedestrian) is what makes ped loops. A re-implementation can do random walks constrained to Pavement with Field as high-cost.
- Nothing "stops" peds entering water other than water not being pavement and quay edges being drops/walls.

### Gaps
- No source describes the ped wander algorithm, how they pick turns, or how they treat pavement dead ends.
- No documentation found for pedestrian crossing behaviour beyond BenMillard's recollection above.

## Height building: ground level, buildings, slopes, bridges, tunnels, rail, car parks

### Takeaway
Street level in practice is z = 2.0 in script coordinates (water lies beneath), buildings are extruded boxes with roofs typed Field, and elevation changes use the slope families (1-, 2- or 8-block-long gradients); raised roads are copied road slabs with slope ramps at each end. Rail is Field-type track with green arrows, with corners and slopes hidden under cover.

### Cited Findings
- Scripted items at street level consistently use Z = 2.0 in tutorial examples (generators, shops, parked cars at 2.0; some on raised ground at 3.0); Z = 255.0 for a PLAYER_PED means "auto-place on top surface" — [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer), [WikiGTA Object placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2)), [Project Cerbera Shops](https://projectcerbera.com/gta/2/tutorials/shops), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Using Z = 255 for a car shop puts it on the roof instead of the driveway inside, so covered locations need an explicit Z — [Project Cerbera Shops](https://projectcerbera.com/gta/2/tutorials/shops)
- A new DMA-editor map already has water under the ground slab; deleting ground blocks reveals it — [WikiGTA Water and animations](https://en.wikigta.org/wiki/Water_and_animations_(GTA2))
- Building workflow: select a footprint (tutorial example 4x8 blocks), raise the selection one layer at a time, fill sides with wall tiles and top with roof tile, add ridge/trim tiles, then set only the top layer to Field so the roof is solid — [WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2))
- Always delete hidden/covered faces and pavement trapped inside buildings; this reduces crash risk and file size — [WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2)), [Project Cerbera Optimising](https://projectcerbera.com/gta/2/tutorials/optimising)
- Design advice: avoid very large buildings (boring, force detours), leave alleys between buildings, vary tiles/shapes/sizes, do not use roof tiles as pavement — [WikiGTA Creating buildings](https://en.wikigta.org/wiki/Creating_buildings_(GTA2))
- Slope tool: seven shapes (diagonal wall, sloped inner corner, corner pillar, centred pillar, half-size block, sloped outer corner, plain slope); only the plain slope has gradient choices of 1, 2 or 8 blocks long; the arrow points to the high end — [WikiGTA Slopes](https://en.wikigta.org/wiki/Slopes_(GTA2))
- Bridge recipe: copy the road blocks at the bank, paste one level up, wall in the sides, apply a 2-block gradient pointing at the bridge centre, mirror on the far bank, fill the gap with road slab, set type Road, and delete leftover invisible pavement inside the ramps — [WikiGTA Slopes](https://en.wikigta.org/wiki/Slopes_(GTA2))
- Pillars and half-/quarter-width blocks are never solid on their own; a scripted invisible TOWER object (slope 61, thin centre tower) is used to make a pillar collide. Thin-wall slopes 53-56 cannot be solid; tower slopes are 57-61 — [WikiGTA Collision info](https://en.wikigta.org/wiki/Collision_info_(GTA2)), [Project Cerbera Objects](https://projectcerbera.com/gta/2/tutorials/objects), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Per-tile collision has three settings: None, Wall (blocks bodies, bullets pass), Wall+Bullet. Convention: fences = Wall (shoot through), small poles/signs = None so they do not snag players; check new maps in collision view because doors etc. can end up non-solid — [WikiGTA Collision info](https://en.wikigta.org/wiki/Collision_info_(GTA2))
- Fences, ladders, railings use "flat" (transparent, two-sided) faces; only one face of a block can be flat; slopes may be flat, diagonals may not — [WikiGTA Flat tiles](https://en.wikigta.org/wiki/Flat_tiles_(GTA2))
- Known glitches: a 45-degree diagonal corner on a 45-degree slope creates a phantom solid cube; a ladder with both sides flat glitches; slope type 63 above stalls produced odd collisions — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Ladders use a dedicated top-piece tile, which can be sloped for detail; trees are made bigger by stacking the flat canopy layer, and offsetting stacked layers by a block varies the shape; crates/boxes should be jumpable so they form parkour routes — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Bollards are placed on stairs in Downtown to stop cars driving up them; footbridges across streets are a memorable Downtown feature — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639)
- A misplaced spawn 3 blocks off a roof made a player fall 2 blocks and lose health at game start — i.e. a 2-block fall damages — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639)
- Rail track: use electrified rail tiles (226, 332 in wil.sty), block type Field, green arrows in travel direction; must be a closed loop; double track possible — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2)), [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Trains cannot be drawn rotated or pitched (invisible on slopes), so corners and slopes must be covered (roof/tunnel); leave an empty ring of at least one block around a corner; no S-bends; use the steepest slope so the hidden ramp is short; to climb more than one level put one flat block between two slope blocks — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2)), [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Each station needs four zones named trakNM (platform), trakNMen (entry), trakNMst (stop), trakNMex (exit), N = route, M = station, both from 0. Platform zone: on pavement beside (never on) the track, max 1 block wide, Cerbera typically 4-6 long. Stop point: where the engine halts, about 3-4 blocks beyond the platform. Entry about 10 blocks before, exit about 10 after. WikiGTA says en/st/ex are 1x1 zones — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains), [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))
- Train speeds: 0.075 between entry and stop, 0 at stop, 0.2 between stop and exit, 0.4 between exit and next entry; zone spacing therefore tunes journey time (e.g. fast underground, slow above ground) — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Limits: max 3 tracks, 5 stations per track, 12 stations total; each passenger car is 2 blocks long, a cab + 4 cars is about 10 blocks; tunnels need a TUNNEL_BLOCKER object so only trains enter. Carriage limit conflicts: DMA doc says 4 per train; Cerbera/Pyro report up to 9 working — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2)), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting); contradicted by [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- A destroyed train never respawns in multiplayer; trains queue behind each other, so use NO_TRAIN at some stations — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Garage/door clearances from DMA: a double door facing north needs 2 free blocks either side and 3 deep (6x3 area); a single door needs at least 1 free block each side and 3 in the door direction — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Stations hidden from the street go unnoticed; "peepholes" down to the subway are appreciated — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)

### Inferences
- Ground slab top at z = 2 with water in the layer(s) below means quays are a 1-block drop to water and there is room for sewers/subways only if ground is raised; mappers wanting tunnels typically raise districts or dig the track at the water layer under cover.
- Ramps for cars are normally the 2-block gradient (2 blocks run per level) as in the bridge recipe; the 8-block gradient gives gentle hills; the 1-block (45 degree) gradient is used for stairs/roof pitches and hidden rail ramps.
- Since trains cannot render on slopes/corners, elevated rail in a GTA2-like layout is straight visible runs with boxed-in turns — a visible stylistic signature worth copying or deliberately fixing.

### Gaps
- No source states minimum headroom for cars/peds under bridges (commonly assumed 1 block of air above the road block, but uncited).
- No block-by-block tutorial for stairs, fire escapes, raised walkways or multi-storey car parks was found; only the ladder/top-piece and bollard remarks above.
- How building heights are chosen (typical storeys) is not discussed anywhere read.
- Which slope gradients cars vs peds can climb is not documented in the pages read.

## Water and map edges

### Takeaway
Water is an animated tile whose "water" flag in the style file makes it drownable; maps are ringed by an invisible solid wall, beyond which the outermost blocks repeat forever, so mappers put water, fences or buildings at the rim.

### Cited Findings
- Water tile is 608, animated through frames 608-619 at frame rate 2, repeat 0 (loop); only the base tile is placed on the map. The style file marks these tiles as water, which is what makes falling in lethal; other animations have no gameplay effect — [WikiGTA Water and animations](https://en.wikigta.org/wiki/Water_and_animations_(GTA2))
- River recipe: delete ground blocks to expose the base water, then face the exposed bank sides with quay-wall tiles; plan a road crossing so there is a bridge — [WikiGTA Water and animations](https://en.wikigta.org/wiki/Water_and_animations_(GTA2))
- Water is recommended as a natural map boundary and for variety — [WikiGTA Water and animations](https://en.wikigta.org/wiki/Water_and_animations_(GTA2))
- The level edge is an invisible solid wall (orange in block-type view) that must be kept intact; if anything leaves the map the game becomes unstable; keep it even where players "cannot" reach (rocket blasts throw bodies over buildings) — [WikiGTA Level edge](https://en.wikigta.org/wiki/Level_edge_(GTA2))
- Beyond the wall the edge blocks are repeated endlessly, so there is no void but anything at the rim (e.g. a fence) tiles out to infinity; put logical obstacles (buildings, fences, water) in front of the edge so players do not walk into "nothing" — [WikiGTA Level edge](https://en.wikigta.org/wiki/Level_edge_(GTA2))
- Navigation (district-name) zones should extend right to the map edge even over water so the player is always inside a named area — [Project Cerbera Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Gang zones must not touch the map edge (keep one cell in) or they are invalid — [Project Cerbera Gangs](https://projectcerbera.com/gta/2/tutorials/gangs)
- Community water maps: "Water Town" is islands joined by thin roads where falling in is easy and tanks require stunts; long piers are discouraged as dead ends in multiplayer — [gtamp.com maps list](https://gtamp.com/maps/), [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Scenery outside the playable edge (e.g. a church beyond the south-east edge of Tiny Hidden Surprise Arena) is used as backdrop — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Arena maps add an invisible ceiling to stop bodies flying far and speed up play (Pure Zooka Arena) — [gtamp.com maps list](https://gtamp.com/maps/)

### Inferences
- For a small original district inside a larger grid: surround with water plus an invisible wall a few blocks out; make rim blocks uniform (open water) so the infinite repeat reads as sea.

### Gaps
- No practical tutorial for docks, piers, cranes-at-docks layout or boats as scenery beyond the remarks above.
- Exact edge-wall thickness/position (which rows/columns) not stated in the pages read.

## Lighting, animated tiles and ambient sound

### Takeaway
Dusk mode needs many hand-placed coloured lights: street lights about six blocks apart on alternating sides, placed above the kerb, with junctions always lit and traffic-light junctions left to their own glow. Ambient sound is point emitters with very different ranges, so areas need several.

### Cited Findings
- Light parameters: radius 0-7.999 blocks (Cerbera says 0-8), intensity 0-255, RGB 0-255 each, on-delay/off-delay 0-255 cycles (0/0 = steady; about 20 is a decent flash speed), random 0-255; in multiplayer keep on+random and off+random under 255, and very short delays caused desync — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting), [Project Cerbera Lights](https://projectcerbera.com/gta/2/tutorials/lights)
- Do lighting last, after the landscape is final; start with big roads — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Do not place map lights where traffic-light zones will be; the signals illuminate those junctions themselves — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Street lights go directly above the kerb; space them about six blocks apart on alternate sides so same-side lights are about twelve apart; avoid dense placement because it kills contrast — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Junction rule: at an unsignalled T-junction put one light opposite the side road and one on the side road at the stop position, even if this breaks the alternating rhythm; well-lit junctions contrast with dark alleys — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Different presets are recommended for roads of 4+ lanes vs 3 or fewer lanes (values are in screenshots, not text) — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Area lighting: floodlights for industrial yards, small lamp posts near fences; tint lights to match what they light (green on fields, blue on water, green/brown for polluted water) — [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- WikiGTA: plain white is discouraged as a default; bright colours for neon, red for gloom, yellow for sober; many lights are needed or dusk is pitch black; lights may be placed in any block including inside buildings — [WikiGTA Lighting](https://en.wikigta.org/wiki/Lighting_(GTA2))
- Script environment: `SET_AMBIENT_LEVEL (level, time)` with 0.0 black to 1.0 normal (Cerbera's template uses 0.75 and says reduce after adding lights; DMA example 0.40); `SET_SHADING_LEVEL` 0-31 with 15 normal (template uses 20) controls building-side shading — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Animated tiles: defined as base tile + frame list + frame rate + repeat count; suggested decorative animations are tiles 728, 742, 754, 825 (825-830 are billboard tiles used on half-width blocks); conveyor tiles 745-748 at rate 2 — [WikiGTA Water and animations](https://en.wikigta.org/wiki/Water_and_animations_(GTA2)), [WikiGTA Slopes](https://en.wikigta.org/wiki/Slopes_(GTA2)), [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2))
- Ambient sound: `SOUND name = (X,Y,Z) TYPE PLAY_FOREVER|PLAY_INSTANT`. Useful audible types: WATERFALL, CRICKETS, JAZZ_CLUB, STRIP_CLUB, COUNTRY_CLUB, NIGHT_CLUB, BAR, BAR_2, CHURCH_SINGING, KRISHNA_CHANT, TEMPLE_CHANT, TEMPLE_2, BOWLING_ALLEY, GENERATOR_RUMBLE, INDUSTRIAL_LOW/HIGH, PYLON, FAN_NOISE, POWER_PLANT, VAT, CLOCK_TOWER, PRISON_RIOT, FUNNY_FARM. Several listed types (WIND, SHOPPING_MALL, CROWD_NOISE, PRISON etc.) were inaudible in the author's tests — [Project Cerbera Sound](https://projectcerbera.com/gta/2/tutorials/sound)
- Volumes/ranges vary a lot; PYLON and FAN_NOISE cover a tiny area; cover a district with several emitters; add CRICKETS to open grass; put CHURCH_SINGING exactly at the church door — [Project Cerbera Sound](https://projectcerbera.com/gta/2/tutorials/sound), [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)

### Inferences
- A 6-block alternating rhythm with radius up to 8 means adjacent pools just overlap along a road while alleys fall dark — the intended look.

### Gaps
- Cerbera's exact radius/intensity/colour presets for wide vs narrow roads are only in images; not recoverable from text.
- Typical light Z height and any cap on light count per map were not found.

## Zones in practice

### Takeaway
Zones are named rectangles; smaller zones override larger ones and equal-size zones must not overlap. Navigation zones tile the whole map to its edges, restart zones are small (up to about 4 blocks a side) at hospitals/police stations, bus stops are 1x2 on pavement, and rail/gang zones rely on strict naming.

### Cited Findings
- Overlap rule: zones may overlap and the smaller takes priority; equal-size zones may not overlap. Local Navigation zones override Navigation zones for sub-areas — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- Navigation zones should reach the map edges (including over water) and need unique names; width/height often need +1 to make neighbours meet — [Project Cerbera Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Official districts hold roughly 10-15 named neighbourhoods each (Downtown 10, Residential 15, Industrial 14) on a 256x256 map — [gta.wiki Residential District](https://gta.wiki/w/Residential_District)
- Restart zones: every level needs at least one; the player respawns at the zone centre; every hospital and police station should have one; avoid 1-block zones but keep them to about 4 blocks per side at most; avoid the "special" restart types — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2)), [Project Cerbera Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Arrest Restart: exactly 1x1 and on a road (player is dropped from a cop car); without one, busted players use a normal Restart zone — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- Police Station / Fire Station / Hospital zones make the respective service respond faster/more often in that area — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- Bus Stop zone: 1x2 blocks on pavement directly beside a road; buses have no fixed route, appear when the player is near and stop at each stop they pass; a bus holds 10 passengers — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2)), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Gang zones: cover exactly the turf; must contain at least one complete road loop or gang cars may not spawn; first four characters of the name identify the gang (e.g. zaibgang, redngang); a gang can have several zones; an Information zone is laid over it for densities; "invisible" gangs use icon id 8/respect 0; in multiplayer gang weapons do not escalate with respect — [WikiGTA Creating gangs](https://en.wikigta.org/wiki/Creating_gangs_(GTA2)), [Project Cerbera Gangs](https://projectcerbera.com/gta/2/tutorials/gangs)
- In multiplayer, gang arrows are confusable with player arrows, so set arrow colour 0 / position 0,0,0 / respect 0 unless it is a team mode — [Project Cerbera Gangs](https://projectcerbera.com/gta/2/tutorials/gangs)
- Multiplayer spawns are script PLAYER_PED positions (up to 6), not zones; respawns after death use Restart zones. Use outfits 5-11 so players get coloured arrows — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Radio stations: max four per level (one global, three gang-tied), fixed ranges — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- The newest community editor validates DMA's documented zone rules: missing restart zone, ground not covered by any navigation zone, overlapping equal-size navigation zones, gang-name problems, and keeps zones sorted as the game expects — [gtamp forum, New GTA2 Map Editor](https://gtamp.com/forum/viewtopic.php?t=1454)
- The DMA editor's "add zone" crashes on XP/Vista; the historical workaround was an empty template map with 175 pre-made zones or Delfi's Zone Editor — [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2)), [Project Cerbera Tools](https://projectcerbera.com/gta/2/tutorials/editors)

### Inferences
- For a medium district (say 100x100 blocks) 4-6 navigation zones of roughly 30-60 blocks a side matches the official density of about 10-15 names per 256x256.
- Restart zones double as anti-frustration respawns in multiplayer; several spread around the map (one per hospital/police building) is the intended pattern.

### Gaps
- Typical gang-zone and information-zone dimensions on the official maps were not found as numbers.
- Traffic-light zone size limits and timing: not documented (see Roads).

## Objects, props, generators and machinery

### Takeaway
Props and pickups live in the script, not the map; weapons are GENERATORs with min/max delay in game cycles (about 1800 per minute by the wiki's figure) and an ammo count, capped at 120 per level. Crushers, cranes, conveyors, doors and car shops have fixed footprints and several hard limits.

### Cited Findings
- Prop behaviour (script object names): BIN and MOVING_BIN solid/immovable; BIN_LID knocked only by player; BENCH pushable only by car; ROADBLOCK knockable only by car; CONE knocked by anyone; CRATE, BOXES, RUBBISH break when walked/driven over; HARDBOX, NEWSDIS (news stand), OILDRUM, TYRE, PACKAGE, HYDRANT_LID pushable on foot or by car; HYDRANT fixed but jumpable; BOLLARD fixed concrete post that blocks cars and can be jumped; BUSH (potted plant) fixed; FOOTY kickable ball; POWERGEN destructible generator (becomes POWERGEN_DEAD); INVISIBLE_DESTRUCTIBLE is an invisible destructible blocker — [Project Cerbera Objects](https://projectcerbera.com/gta/2/tutorials/objects), [WikiGTA Object placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2))
- Functional invisibles: TOWER (collision for thin pillar blocks), TUNNEL_BLOCKER (only trains pass), CAR_CROSSING (cars stop a few blocks before it, like a light), TRAFFIC_LIGHT (always red), INVISIBLE_TARGET — [Project Cerbera Objects](https://projectcerbera.com/gta/2/tutorials/objects)
- Phones: PHONE plus RED/YELLOW/GREEN gang phones; gang-info phone position is the gang's arrow target — [Project Cerbera Objects](https://projectcerbera.com/gta/2/tutorials/objects), [WikiGTA Creating gangs](https://en.wikigta.org/wiki/Creating_gangs_(GTA2))
- Lamp posts, trees, fences, signs, traffic-light poles are map tiles/blocks (flat faces, thin slopes), not script objects; thin gateway/lamp-post blocks are fine left walk-through — [WikiGTA Collision info](https://en.wikigta.org/wiki/Collision_info_(GTA2)), [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- GENERATOR syntax: `(X,Y,Z) rotation TYPE mindelay maxdelay ammo`; delays in cycles, mindelay 0-65535, equal values give a fixed interval; generators start OFF and need SWITCH_GENERATOR ON (or a count); several may share one position; ammo omitted for power-ups — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting), [Project Cerbera Weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Timing: about 1800 cycles per minute (30 per second); hard cap of 120 generators per level — [WikiGTA Object placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2))
- Delay/ammo values seen in tutorials: shotgun 3000-3600 cycles with 15 ammo (about 1m40-2m); flamethrower 1500/1500 with 20 ammo (50 s); arena style 0/0 with 99 ammo (instant respawn, max ammo) — [WikiGTA Object placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2)), [Project Cerbera Weapons](https://projectcerbera.com/gta/2/tutorials/weapons), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Pickup codes: COLLECT_00 pistol, 01 machine gun, 02 rocket launcher, 03 electro gun, 04 molotov, 05 grenade, 06 shotgun, 08 flamethrower, 09 silenced MG, 10 dual pistol, 15 vehicle bomb, 16 oil, 17 mines, 18 vehicle MG, 28 multiplier, 29 life, 30 health, 31 armour, 32 jail card, 33 cop bribe, 34 invulnerability, 35 double damage, 36 fast reload, 37 electrofingers, 38 respect, 39 invisibility, 40 instant gang (multiplayer only). COLLECT_19 crashes unless in a tank — [Project Cerbera Weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- One-off (non-respawning) pickups via OBJ_DATA get default ammo (e.g. 10 for machine gun) — [Project Cerbera Weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Car shops are OBJ_DATA CAR_SHOP objects with a type (MACHINEGUN_SHOP, BOMB_SHOP, MINES_SHOP, OILSLICK_SHOP, BUSY_CAR_SHOP = plates, or a colour number = respray) placed in a drive-through bay; examples space bays 2 blocks apart at z 2.0; the building must be roofed so the colour swap is hidden, rotation always 0, and signage must make shops findable — [WikiGTA Creating car shops](https://en.wikigta.org/wiki/Creating_car_shops_(GTA2)), [Project Cerbera Shops](https://projectcerbera.com/gta/2/tutorials/shops)
- Crusher: `CRUSHER name = (X,Y)` occupies a plus-shaped 5-block footprint (one block each way from centre; corners filled with diagonals to form an octagon in the official maps); nothing may be built above it and players must not be able to stand on the base — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2)), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Crane: a 2-block-high pillar in the map, boom added by script; cannot be under a lid; max 10 cranes per map; keep cranes apart; FIRST crane drops cars into the crusher (car rotation 0 or 180), SECOND crane moves the wreck to a conveyor — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2)), [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Conveyor: `CONVEYOR name = (centre) (width,height) speedX speedY`; visually animated tiles 745-748 at frame rate 2; run it at least 2 blocks inside a building so items appear/vanish out of sight; a DESTRUCTOR area at the end deletes anything entering; a scanner (DECLARE_CRANE_POWERUP) before the destructor triggers a reward generator on a second belt — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2))
- Crusher rewards: one global car list (18 models per DMA doc, 19 per WikiGTA) maps car model to reward (weapons arrive as three pickups of 5 ammo; unlisted cars give machine gun) — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2)); count contradicted by [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Doors: DOOR_DATA SINGLE (1 block) or DOUBLE (2 blocks), on a block face, with a trigger rectangle; open rules ANY_PLAYER, ANY_CAR, ONE_CAR, ONE_MODEL, ONE_CHAR_ON_FOOT, ANY_PLAYER_ONE_CAR; close rules NEVER, TIME_DELAY (0-255), WHEN_CLEAR, WHEN_OPEN_RULE_FAILS; garage doors are one-way (car pulled in, ped walks out) — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Scripts can alter the map live: CHANGE_BLOCK SIDE/LID/TYPE, ADD_NEW_BLOCK, REMOVE_BLOCK (DO_DROP/DONT_DROP), LOWER_LEVEL — used for destructible walls, opening gates, collapsing bridges — [DMA scripting doc mirror](https://projectcerbera.com/gta/2/tutorials/scripting)
- Community set pieces: destroy a generator building to open doors; working conveyors on a ship arena; turret and monster truck (Cherry Town); "tank reachable only by stunt jump" as a risk/reward prize — [gtamp.com maps list](https://gtamp.com/maps/), [gtamp forum search result, GTA1 Cities thread](https://gtamp.com/forum/search.php?keywords=traffic+lights+zone+junction&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=600)
- WRECK car models crash the game if destroyed by weapons; train models as parked cars crash — [Project Cerbera Vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)

### Inferences
- A sensible default pickup table for a GTA2-feel game: strong weapons 50-120 s respawn with 15-20 ammo; arena modes instant respawn with 99 ammo; health/armour similar to strong weapons.
- "Min/max delay" gives designers a jitter window so respawns cannot be timed exactly — an anti-camping lever.

### Gaps
- No source read gives the delay/ammo values used in the three official district scripts.
- Gun turrets ("TOWER" in the object list is only an invisible collision helper; TANKTOP is a turret sprite): no documentation found for player-usable or AI turrets, nor for moving platforms.
- Limits on total script objects were not found (only 120 generators, 48 parked cars, 10 cranes).

## Multiplayer map design advice from the community

### Takeaway
The community prefers small, memorisable, purposeful maps with a readable loop road, landmarks, no dead ends, balanced spawns near (not on) weapons, strong weapons made slightly harder to reach, and counters for every dominant weapon; invulnerability/invisibility are widely removed.

### Cited Findings
- Size: large maps are discouraged (repetitive, players spend time searching); if a map is hard to fill, cut the dull parts and stitch the good parts together; never add buildings just to fill space — every structure should be a fight area, escape route, shortcut or blockade — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Readability: small buildings so the layout can be memorised; a road network reaching every area so everyone can get a car; landmarks, an easy-to-find ring road, zone names, and ship a street map with the download — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Dead ends (blocked alleys, long piers) are bad; if a weapon sits somewhere enclosed give that place several entrances/exits — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)); echoed by BenMillard ("avoid dead ends; give multiple options") — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000) and valps (large dead-end alleys waste time in multiplayer) — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639)
- Spawns: balance distance to weapons, roads and vehicles for every player (Tiny Town is cited as unbalanced); not in the middle of nowhere and not in the main battle zone (spawn-killing); ideal is a quiet spot near a road and at least one weapon; never put a weapon exactly on a player start (a weapon on a restart zone is fine) — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Cerbera's starter template: 6 players in a ring about 1-1.5 blocks around a central rocket launcher, each facing inward, each with a personal parked car (Z-Type) in their colour beside them, and $50,000 start money for car shops — [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Weapons: place in logical, visible spots (hidden ones go unused); make popular weapons (flamethrower, rocket launcher) somewhat harder to reach; put weak ones (molotov, shotgun) on busy routes; always supply counters (vehicle machine guns need mines or rockets available) — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Counter-view: experienced players ask mappers not to include weak weapons at all because they clutter weapon switching — [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000); this conflicts with the WikiGTA advice above
- Weapon tier list from a veteran guide: rocket launcher, flamethrower, electro gun and vehicle mines 5/5; vehicle machine guns, molotovs, double damage, fast reload 4/5; machine gun, grenades, instant gang 3/5; pistol 1/5; electrofingers useless. Opening play is "grab a fast car, then rockets or vehicle guns", and first kill tends to snowball — [Project Cerbera Multiplayer Strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Preferred cars: Stinger (most controllable, fast), GT-A1 (fastest, twitchy), Jefferson (narrow, good with vehicle guns), Furore, Eddy and Bulwark (survive a direct explosive hit), Sports Limo (carries a whole instant gang) — [Project Cerbera Multiplayer Strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- "Lamer" behaviours the community resents: spawn-killing, hiding, mines under bridges, abusing invulnerability/invisibility — [Project Cerbera Multiplayer Strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Power-ups: use invulnerability and invisibility sparingly since they slow a level; popular revisions remove them (Face Off Revised removed invulnerability, swapped invisibility for a rocket launcher, made instant gang respawn instantly, added a free repair shop near the vehicle gun; Hidden Surprise TDM removed mines and invisibility) — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)), [gtamp.com maps list](https://gtamp.com/maps/)
- Verticality/coverage fixes praised in Hidden Surprise TDM: ramps added so high weapon spots are reached faster, and strong weapons moved into previously unused corners so the whole map is played — [gtamp.com maps list](https://gtamp.com/maps/)
- Why Residential beats Downtown (forum analysis): distinct pavement and road textures per area tell you where you are; clear landmarks (mall, prison, long bridge, tower); fewer "road traps" (loops forcing detours around car-impassable complexes); better vehicles; Downtown criticised for uniform white pavement, giant filler "monoblock" buildings, empty plazas, big dead-end alleys, a spawn that drops the player 2 blocks, and a flamethrower pickup one block under the ground — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639)
- Polish points from the same thread and BenMillard's review: pavements should have border tiles where they meet buildings; texture edging consistent; varied window layouts; rooftop gardens; graffiti in hidden corners; no double kerbs — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639), [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Official multiplayer maps: the three districts plus Hidden Surprise, Face Off and Tiny Town; Tiny Town is the smallest, based on a piece of Downtown's Funabashi re-skinned with Industrial tiles, and has every weapon — [WikiGTA Multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2)), [WikiGTA Tiny Town](https://en.wikigta.org/wiki/Tiny_Town)
- Community favourites and why (from catalogue descriptions): Tiny Town and many derivatives (Tiny Tiny Town Arena with instant 99-ammo pickups; Zaibatsu/Yakuza/Loony reskins adding jumps and hidden armoured cars); Face Off Revised; Hidden Surprise TDM; Block Fort (Mario Kart 64 arena, unlimited vehicle guns/rockets); Pure Zooka Arena (bare square, rockets only, invisible ceiling, less predictable respawns, a smaller 2-player variant); MultiSlayer City (large, GTA1 tiles, many tanks); Jailbreak; Ror Central District (very small dense city with sewers, footbridges, alleys and rooftops interlinked, electrified cables as hazard, limited to light weapons); Water Town (thin roads over water) — [gtamp.com maps list](https://gtamp.com/maps/), [gtamp forum, Ror - Central District](https://gtamp.com/forum/viewtopic.php?t=1374)
- Most-downloaded on a general mod site: Capital City (large, 1-6 players, airport and cargo ship as scenery), DaVe's map pack (Capture the Van, Fortress, Island Hopper, Scavenger, SWAT, The Rock, Tower Arena), Death Match Town (6 players) — [LibertyCity top GTA2 maps](https://libertycity.net/files/gta-2/mods/new-maps/top-files/)
- Multiplayer rules context: frag, points and tag modes; up to 6 players; wanted level capped at 1 in multiplayer except Downtown (4); scripts set DECLARE_POLICELEVEL — [WikiGTA Multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2)), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- For Tag mode a map variant spawning the host at the centre is recommended — [gtamp forum, Ror - Central District](https://gtamp.com/forum/viewtopic.php?t=1374)
- Gangs work in multiplayer levels; "instant gang" pickups at map corners (Block Fort Tag) are a popular twist — [WikiGTA Creating gangs](https://en.wikigta.org/wiki/Creating_gangs_(GTA2)), [gtamp.com maps list](https://gtamp.com/maps/)

### Inferences
- The most-played community maps skew far smaller than a district: arenas and "Tiny" variants dominate the catalogue, so for 2-6 players a compact map (on the order of Tiny Town, a fragment of one neighbourhood) is the community norm; a "medium" district should still be traversable by car in well under a minute.
- Design recipe implied by the above: one obvious ring road + cross streets, 3-5 visually distinct sub-areas (pavement/road texture change), a landmark per area, top-tier weapons on rooftops/islands reached by ramps or jumps with 2+ exits, weak-but-useful pickups on the ring, parked fast cars at every spawn, a repair/weapon car shop near the centre, hazards (water, electrified rail) bordering shortcuts.
- Anti-camping tools available in this design language: multiple entrances, randomised generator delays, no invulnerability, counters placed near dominant weapons, restart zones spread out.

### Gaps
- No source gives a numeric map size per player count (blocks per player); none found in the forum search either.
- No documented vehicle-spawn density guidance for multiplayer (beyond per-spawn cars and the 48 parked-car limit).
- No poll or ranking of custom maps was found; popularity above is inferred from catalogue prominence and download counts on one site. Hidden Surprise and Face Off layouts were not described in any source read.

## Tools and workflow

### Takeaway
The classic chain is DMA's Map Editor (.gmp) + a text script (.mis) compiled to .scr + an .mmp descriptor, supplemented by Delfi's and T.M.'s community tools; in late 2026 a new community editor (B-$hep) and patches to the DMA editor appeared.

### Cited Findings
- DMA/Rockstar "GTA2 Map Editor": 3D block editor; view modes 1 textures, 2 block types (with arrows), 3 collision, 4 default tiles; block types Air/Road/Pavement/Field/Building; slope window; lights (Alt+L, dusk preview); animations; zones; "Save Compressed"; "Mark unused tiles"; autosave/backups. Known problems: unstable, tile selector blank on NT-based Windows, top-down view broken on XP, zone creation crashes on XP/Vista, built-in help useless — [WikiGTA GTA2 Editor](https://en.wikigta.org/wiki/GTA2_Editor), [WikiGTA Zones](https://en.wikigta.org/wiki/Zones_(GTA2))
- October 2026 community patches to the DMA editor fix the high-resolution open crash, maximised-window problems and the white-tile selector bug — [gtamp forum, official GTA2 Map Editor patches](https://gtamp.com/forum/viewtopic.php?t=1449)
- Script side: write .mis in a text editor (Delfi's MIS Pad), compile to .scr with DMA's compiler (miss2); .scr files are a fixed size of about 80 kB — [Project Cerbera Tools](https://projectcerbera.com/gta/2/tutorials/editors), [Project Cerbera Optimising](https://projectcerbera.com/gta/2/tutorials/optimising), [gtamp forum, New GTA2 Map Editor](https://gtamp.com/forum/viewtopic.php?t=1454)
- Delfi's tools: GMP Optimiser, Zone Editor, STY Tool (tiles/sprites/fonts), GXT Editor, MIS Pad — [Project Cerbera Tools](https://projectcerbera.com/gta/2/tutorials/editors)
- Epic GTA2 Map Editor (T.M., 2010-2014, v0.6.6602): not a block editor; views maps with unlimited zoom and night lighting, shows script objects (cars, objects, chars, trains, doors, triggers, cranes) in place and lets you drag them, edits zones, decompiles .scr to .mis, renders whole-map images/minimaps, launches the map in GTA2, optimises/compresses GMP and SCR, exports 3D models — [gtamp forum, Epic GTA2 Map Editor first post](https://gtamp.com/forum/search.php?keywords=Epic+GTA2+Map+Editor+features&terms=all&sf=firstpost&sr=posts&sk=t&sd=a&ch=3500)
- New "GTA2 Map Editor 0.9 beta" (B-$hep, Oct 2026): full block editing with real style tiles, slopes and ready-made ramps, quick buttons for Air/Road (with lane arrows)/Pavement/Field/Building, light editor, animation editor, zone editing with rule warnings, one-click "test in GTA2", an in-editor walk test, undo/redo; not yet: map objects/parked cars/pickups display, traffic-light zone checks — [gtamp forum, New GTA2 Map Editor](https://gtamp.com/forum/viewtopic.php?t=1454)
- Multiplayer packaging: an .mmp text file names GMPFile, STYFile, SCRFile, Description and (for older game versions) PlayerCount; with Vike's community patch (v11.3+, current 11.44) one .mmp/.scr serves 1-6 players because unused PLAYER_PEDs are ignored; originally one .mmp per player count was required — [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer), [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Scripts that touch a player ped who is not present crash the game, so guard per-player code (template uses CHECK_CHARACTER_HEALTH) — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)), [Project Cerbera Multiplayer](https://projectcerbera.com/gta/2/tutorials/multiplayer)
- Optimising: uncompressed .gmp is over 6 MB; save compressed then run GMP Optimiser/Epic; "remove hidden tiles" can strip side faces where slopes meet, so re-check slopes — [Project Cerbera Optimising](https://projectcerbera.com/gta/2/tutorials/optimising), [gtamp.com maps list](https://gtamp.com/maps/)
- Workflow order recommended across sources: plan rail early; build landscape; set block types/arrows; zones; lights last; then script objects, generators, cars; test in game with coordinates displayed; review by playing with others and screenshotting issues — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2)), [Project Cerbera Lighting](https://projectcerbera.com/gta/2/tutorials/lighting), [gtamp forum, BenMillard feedback post](https://gtamp.com/forum/search.php?keywords=Zebra+crossings+CRICKETS&terms=all&sf=all&sr=posts&sk=t&sd=d&ch=6000)
- Style choice: wil.sty (Downtown) is the easiest tile set to build with, bil.sty (Industrial) the hardest; 114 of 991 wil tiles go unused in the official Downtown map — [gtamp forum, "What is wrong with Downtown District?"](https://gtamp.com/forum/viewtopic.php?p=13639)

### Inferences
- A modern map format for this project should carry what GTA2 split across three files: block grid (.gmp), tile/animation/collision flags (.sty), and placed entities + generators + zone parameters (.scr); the community's biggest pain was that entities were invisible in the block editor.
- Built-in validators (arrow loops closed, restart zone present, nav zones cover map, equal-size zone overlap, generator count) would replace most of the community's tribal knowledge.

### Gaps
- DMA's original map-editor help text and the tutorial thread for the Epic editor (gtamp t=583) were not read.
- GitHub READMEs of GTA2 viewers/editors and gtaforums.com threads were not consulted (time budget; WebSearch/WebFetch were rate-limited for part of the session).
- gtamods.com wiki GTA2 pages were not consulted.
