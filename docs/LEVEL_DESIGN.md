# Level design: Saltmarsh today, what great levels do, and what to build

Written 2026-12-19. This is the study asked for before Saltmarsh is rebuilt from scratch. It covers how Saltmarsh plays now (measured), what the best multiplayer levels have in common (researched), and a proposal for the rules, the layout and the order of work.

Every figure about Saltmarsh comes from `tools/levelstats.ts`, added with this document. Run it with `npx tsx tools/levelstats.ts saltmarsh 8 10 dm`.

## 1. The short version

Saltmarsh is a good small city and a loose arena. It was laid out as a place (districts, a river, landmarks) and then filled by dice; spawn points and pickups were scattered by the same dice. Nothing in it was placed to make two players meet, to make a fight interesting once they do, or to give the match a rhythm. The fun it has comes from the game underneath (cars, guns, roofs, explosions), not from the level.

The six findings that matter most:

1. **Everyone comes back at one door.** A rule sends the dead to the nearest hospital, and Saltmarsh has one, on the north edge. Half of all respawns land in 5 of the map's 110 squares. Old Town takes 43% of deaths; the whole south bank, 37% of the land, takes 10%.
2. **The map is about twice too big for eight.** A third of a player's time is spent with nobody else on screen (more than half with four players, and in team modes). Half the pickups are never touched in a ten-minute match.
3. **Size is not the whole story.** Played on a quarter of the map, the emptiness and the unused pickups mostly go away, but the time from spawning to the first exchange of fire barely moves (22 s to 18 s). That time is set by spawning with a pistol and no plan, not by distance.
4. **Fights happen at three blocks.** The median kill is made from 3.4 blocks away, on a map whose streets run straight for 90 to 180 blocks. What decides a fight is the cover within ten blocks, and that was left to the dice.
5. **The level kills people itself.** One death in eight is an arrest by the police, with no player to thank. Great maps do not do this.
6. **Nothing pulls the match together.** There is no place everyone wants at the same moment, so there is no rhythm: no build-up, no clash, no aftermath.

The proposal, in one line: **a ring road round four quarters with a square at the heart**, on about half the land, with spawn points and pickups placed by hand, one strong item on a clock at the centre, and a set of measured pass marks that the grey block-out must meet before any art goes on it.

Section 7 lists rule changes that should come first, because they can be proved on the present map. Section 11 lists the decisions that are the owner's.

## 2. Saltmarsh as it stands

| | |
|---|---|
| Grid | 192 x 192 blocks |
| Land | 26,034 blocks: 18% buildings, 26% road, 56% other open ground |
| Districts | Old Town, Glass Row, Market Quarter, the Commons, the Heights (north bank); Docklands, Boardwalk, Gull Island (south) |
| Crossings | River: three road bridges and one footbridge in 180 blocks. Canal: two streets and two car jumps |
| Spawn points | 40, scattered evenly over pavements by a random spread |
| Pickups | 117: 63 at street level, 38 on low roofs, 16 on high roofs |
| Special places | One hospital and one police station (both on the north avenue), fire station, body shop, petrol station |
| Speeds | On foot 3.2 blocks a second (4.5 sprinting); cars 7 to 13 |
| Reach | Shotgun 4.5 blocks, pistol 9, rocket 14; the screen shows about 28 |

How things are placed today:

- **Buildings and lots.** Roads and landmarks are by hand. Everything between is filled by one rule per district with random draws (`maps/saltmarsh.ts`).
- **Spawn points.** `City.finish` spreads 40 over every reachable pavement cell. The player gets a random facing.
- **Where a player comes back.** First choice is the hospital door (the police station after an arrest), unless an enemy is within 14 blocks of it. Otherwise the spawn point about 26 blocks from the nearest player, which is inside that player's screen.
- **Pickups.** Spots are spread at random in four classes (street, roof, high, car). The kind at each spot is dealt from a fixed list in order, so which weapon lies where is an accident. Weapons return after 20 s, health and armour 25 s, power-ups 50 s.
- **Capture zones.** Picked by rule from the spawn points nearest the middle.

So the level has no designed answer to four questions every great map answers on purpose: where do I appear, what do I see, where is the fight, and what is worth going for.

## 3. What the measurements show

Four ten-minute matches per row, bots only, eight players unless noted.

| Measure | Deathmatch | 6 players | 4 players | Team DM | Capture |
|---|---|---|---|---|---|
| Deaths a minute | 9.2 | 6.4 | 3.3 | 6.7 | 4.2 |
| Spawn to an enemy within 12 blocks, median | 11 s | 15 s | 17 s | 17 s | 22 s |
| Spawn to first blow given or taken, median | 22 s | 26 s | 32 s | 30 s | 45 s |
| The same, slowest tenth of lives | 61 s | 66 s | 95 s | 99 s | 138 s |
| Time with no enemy on screen | 34% | 43% | 55% | 52% | 65% |
| Respawns at the hospital or police door | 38% | 43% | 63% | 43% | 56% |
| Share of respawns in the busiest 5 squares of 110 | 51% | 56% | 78% | 55% | 84% |
| Time in a vehicle | 60% | 63% | 70% | 63% | 66% |

Deathmatch with eight, in more detail:

- **Causes of death:** shot 25%, car explosion 24%, run over 13%, rocket 13%, arrested 12%, electro 8%, fire 3%, fall 2%.
- **Where:** Old Town 43%, the Heights 24%, Glass Row 17%, Docklands 7%, the Commons 5%, Market Quarter 2%, Boardwalk 2%, Gull Island 1%. Forty of 110 land squares see almost no deaths.
- **Range:** killer to victim 3.4 blocks at the median, 7.2 for the longest tenth.
- **Height:** 13% of kills are made from above street level, though 46% of pickups are on roofs.
- **Pickups taken at least once in a match:** 54% overall (street 57%, low roofs 43%, high roofs 77%, car weapons 52%).
- **From a spawn point:** the nearest weapon on the ground is 13 blocks away at the median and 43 at worst; health or armour 18; a parked car 10, at worst 32.
- **Stuck bots:** about two a match stand still for more than 12 seconds, mostly round the police station and the clock square.

### Three experiments on the present map

| Change | Result |
|---|---|
| Switch off the hospital rule | Old Town's share of deaths falls from 43% to 16%. The busiest five squares fall from 35% of deaths to 20%. Docklands rises from 7% to 22%. |
| Also switch off the police | Deaths caused by another player rise from 69% to 86%. |
| Play only the north bank (half the land) | Time with nobody on screen 34% to 29%. Pickups used: 54% to about 80%. First blow: 21 s. |
| Play only Old Town, Market and the Commons (a quarter) | Time with nobody on screen 21%. Pickups used: about 90%. First blow: 18 s. Time in a vehicle unchanged at 62%. |

### What this does and does not prove

- These are bots. They know where every enemy is and walk straight there, so a person will take longer to find a fight than these figures say, not shorter. They also take a car for almost any trip, which inflates the vehicle share.
- The owner's own judgement is that Saltmarsh is playable and fun. Nothing here contradicts that. The figures say where the room for improvement is.
- No human match has been recorded. The first tool to build is one that records them (section 10).

## 4. What great levels do

### Dust 2

Dave Johnston built Dust and Dust 2 as a teenager and has written about both. The points that carry over ([Making of Dust](https://www.johnsto.co.uk/design/making-dust), [Making of Dust 2](https://www.johnsto.co.uk/design/making-dust2)):

- **It fits in the head.** He describes Dust as little more than a figure of eight with arms and legs, and says simplicity and concise connections were the key. Three routes, two targets, one middle that touches both.
- **First contact is timed, not left to chance.** He timed each team's run to the central corridor and made them equal. Moving one team's spawn forward in a beta tipped the balance and had to be undone. A staircase was refused because it would have become the fastest route.
- **Dividers make the map.** Of the arches between areas he says that without them you have a deathmatch arena. They cut sightlines and make each area its own place.
- **Paths lead somewhere.** Stone roads run from the spawns to the targets like arteries.

Third-party timings (a [community guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3845273734) and [nades.ai](https://nades.ai/dust2/timings), not Valve): defenders reach a site in 3 to 7 seconds, attackers in about 16, a rotation between sites costs about 11. At the main chokes the defender is set about two seconds before the attacker arrives. Seven spots account for 39% of all opening fights. When Valve rebuilt the map in 2017 the layout was left alone; the work went on making players easier to see and removing clutter ([Game Developer](https://www.gamedeveloper.com/design/dust-ii-to-dust-ii-how-valve-rebuilt-a-classic-i-counter-strike-i-map)).

The lesson is not "three lanes". It is that somebody decided where the first fight would be, how many seconds each side would have, and how much it would cost to change your mind.

### Halo

Chris Carney's essay for Bungie ([text](https://www.jmeiners.com/shamans/papers/art/bungie_map_design.pdf)) is the best single statement of the craft:

- **Decide first:** how many players, which modes, and whether there are vehicles, which change the scale more than anything else.
- **Simplicity:** Lockout, for all its complexity, is a centre square surrounded by four structures.
- **Each area has its own fighting range.** On Lockout: close at the bottom, room to room in the middle, tower to tower on top.
- **Hard points** are memorable spots with three or more ways in.
- **Make the player earn it.** Never put a weapon where it is best used. In team games the strong weapon goes on the halfway line.
- **Orientation in an instant.** A player who has just appeared must know where they are at once, hence one large landmark.

Halo 4's designers sized maps from two measured times, time to death and time to engagement, and name the failure plainly: players hunting through the map and not finding people ([The Architecture of Flow](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow)). Halo 3's team found from a heat map of deaths that one base on Valhalla was getting more kills, and reshaped the ground.

For vehicles, [Sandtrap](https://www.halopedia.org/Sandtrap) and [Valhalla](https://www.halopedia.org/Valhalla) show the pattern: the centre is a ramp for vehicles on top with a corridor for people through it; anti-vehicle weapons sit at each base and on the contested middle; there are routes on foot that vehicles cannot follow.

### Arena shooters

- **Quake 3** sets different clocks on its strong items (armour 25 s, mega health 35 s, power-ups 120 s in [id's source](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/g_items.c)). The match becomes a contest of memory and routes as well as aim.
- **Deck 16** puts its best item on a beam over a pool of slime: the best thing is in the most exposed place ([Unreal Archive](https://unrealarchive.org/wikis/the-liandri-archives/DmDeck16.html)).
- **Facing Worlds** takes thirty seconds to understand ([PC Gamer](https://www.pcgamer.com/uk/the-simple-genius-of-unreal-tournament-map-facing-worlds)).

### Team Fortress 2, Valorant, Call of Duty

- Valve's commentary: stalemates happen at doors, so add another route with a cost in time; time the opening so everyone reaches the middle together.
- Riot on [Split](https://playvalorant.com/en-us/news/dev/the-creation-of-split): players should be fighting enemies rather than fighting the layout. A tower was cut back because it pulled too much combat away from the targets. Ascent stayed a grey block-out for close to three years.
- Treyarch: a map is ready when no single position reveals all of it, and every strong position faces another.

### Spawning and pickups

- At least twice as many spawn points as players ([Rockstar's creator guide](https://media.rockstargames.com/rockstargames/img/global/news/upload/GTAO_Deathmatch_Creator_Guide.pdf), the Unreal wiki). Out of sight of each other, back to a wall, facing a weapon or a path.
- Johnston: no more than a few seconds from a spawn to a weapon.
- "Stand on every spawn point" and look at what the player sees ([Benefield](https://www.gamedeveloper.com/design/level-design-lesson-10-spawn-perspectives)).
- Halo weights a spawn down where an enemy is near and where the player has just died.
- Pickups are how a designer moves people. Strong ones pull players into unused areas; ones nobody can see pull nobody ([Benefield](https://www.gamedeveloper.com/design/level-design-lesson-21-incentive-weighting)). Halo 5 announces a power weapon ten seconds before it appears.
- Rockstar: health and armour "draw a lot of attention", so put them in the open as a dare; strong weapons go in harder places; keep it simple, because filling an area gives "a bloated, unbalanced experience".

### Process

Every source says the same thing in different words. Block it out in grey, play it, measure where people go and die, change it, and do not decorate until it works. "You can't playtest a design document" ([The Level Design Book](https://book.leveldesignbook.com/process/blockout)). On a first pass, double a value or halve it.

### The lessons, gathered

1. The layout can be said in one sentence.
2. The first fight is placed and timed on purpose.
3. Dividers cut the map into areas, each with its own range.
4. Every area worth holding has three ways in; there are no dead ends without a reason.
5. The best item is in the most exposed place, on a clock that everyone knows.
6. A player who has just appeared is safe, armed in seconds, and knows where they are.
7. Every strong thing has an answer on the map.
8. The map never kills a player by itself.
9. The size comes from the time it takes to find a fight, not from what looks right.
10. It is proved in grey, with numbers, before it is made beautiful.

## 5. What changes when the camera is overhead and there are cars

None of the sources above is about a top-down game. Four things have to be translated.

**The screen is the sightline.** In a first-person map a long street is a sniper lane. Here nobody sees more than about 14 blocks in any direction and no gun reaches further. A straight road is not a sightline for guns. It is a sightline for cars: a car at 12 blocks a second crosses from the edge of the screen to the player in a little over a second. So the long straight streets of Saltmarsh are its dangerous lanes, and "cover" against them is anything a car cannot pass: a bollard, a stair, an alley two blocks wide, a kerb with a tree.

**Three layers, not three lanes.** The game has three ways to be somewhere: on foot, in a car, on a roof. Each should beat one and lose to one. A car beats a person in the open. A person beats a car from an alley or a roof, or with a rocket. A roof is strong but slow to reach, and what is on it is on show. Between any two important places there should be a road and a way on foot that no car can follow, as on Sandtrap. That is this game's version of a lane.

**Height reads badly from above.** The research is consistent ([gta.wiki](https://gta.wiki/w/Top-down_perspective), the GTA2 mapping wiki): tall buildings hide the street, and roofs at different heights are hard to tell apart. Saltmarsh puts 46% of its pickups on roofs for 13% of its kills. Roofs should be few, low, joined into runs, and obvious.

**Ground colour is the skyline.** From overhead a player cannot see a tower's shape, only its footprint. What they can read at a glance is what they are standing on. Cobbles, planks, concrete and grass, one per quarter, do the job that a skyline does in first person. The camera can turn, so compass words mean little; names of places do the work.

From the games nearest to this one:

- The GTA2 mapping community's advice ([WikiGTA](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))): large maps are a mistake because players spend the time searching; shrink a map you cannot fill; roads reach everywhere so a car is always to hand; no dead ends; spawn near a road and a weapon in a quiet spot; weak weapons on busy routes, strong ones harder to reach but never hidden; power-ups that make a player invulnerable or invisible slow a level down.
- GTA2 capped the police at one star in multiplayer, and scored a kill with a car at half a kill with a gun.
- Rockstar treats traffic as a switch per match.
- Halo Infinite brings the heaviest vehicle late, as an event.
- Nathan Cheever (Mafia 3) sizes a city from how fast players cross it and plans in fighting areas 50 to 100 metres across.

## 6. Saltmarsh measured against the lessons

| Lesson | Saltmarsh today |
|---|---|
| One sentence | "A port city on a river mouth, eight districts." It describes a place, not a way to play. |
| First fight placed and timed | Left to the spawn rule. First blow at 22 s with bots that know where everyone is; a minute for the slowest tenth. |
| Dividers, each area its own range | The river divides too well: four crossings in 180 blocks, and the south half is empty. District fills differ in looks more than in how they fight. |
| Three ways in, no dead ends | Gull Island (one causeway), the Funfair Pier (36 blocks, one way), and an expressway 124 blocks long with no exit. |
| Best item exposed, on a clock | Dealt from a list on to random roofs. Invulnerability returns every 50 s wherever it fell. |
| Safe, armed, oriented on arrival | Random facing; weapon up to 43 blocks away; chosen inside another player's screen; half the time, the same door as last time. |
| Every strong thing has an answer | By luck. The tank is on the far island; rockets are wherever the list put them. |
| The map never kills | 12% of deaths are arrests. |
| Sized from time to a fight | 3,250 blocks of land per player; a third of the time alone. |
| Proved in grey with numbers | Built with its buildings on from the first day; no measure of play until now. |

What is good and should survive the rebuild:

- The setting and the names: a port, a river mouth, the Cut, the Shed, the Bowl, Clockgate.
- The car jumps over the canal, and the tunnel under the Mound.
- Districts that look different from each other.
- Cars as weapons and as hazards. A quarter of deaths are car explosions; that is the game's own character and the level should feed it.

## 7. Rules to change before any map is drawn

These are engine changes. Each can be made and proved on the present Saltmarsh, which fits the standing rule of engine before content.

1. **Spawn pockets, placed by hand.** A map names its spawn points, each with a facing and an optional team. A pocket is off the road, has a wall behind it, faces a visible path, and has a basic weapon and a parked car on screen.
2. **A better choice of pocket.** Score each one: far from every enemy (best at 32 to 45 blocks, just off screen, never inside a person's view), not the one last used, not near where the player just died, and for teams, near friends. The player faces the way the pocket says.
3. **No hospital door in a match.** Keep it for a future free-roam mode.
4. **Pickups placed by hand, in three tiers.** The map says what lies where and how often it returns.
5. **One power item on a clock.** It appears at a named place every 90 to 120 seconds, with a call ten seconds before and a mark on the screen. This is the single change most likely to give matches a rhythm.
6. **Police, traffic and people as dials per mode.** In deathmatch, team deathmatch and capture: no arrests. Either no police at all, or one star and they only shoot.
7. **Capture zones and team sides named by the map.**
8. **Always eight seats.** Bots fill what people do not, so the map is sized for one number.
9. **A late arrival.** The tank does not sit on the map from the start. It is delivered to an open place at a set time, announced.

## 8. The new Saltmarsh

![Proposed layout](level/saltmarsh-proposal.svg)

**In one sentence: a ring road round four quarters, with a square at the heart and the Cut running through it.**

### Size

About 144 x 144 blocks with roughly 13,000 blocks of land, half of today's. The reasoning:

- With eight players spread over 13,000 blocks, the nearest enemy is about 20 blocks away on average: on screen, or just off it. Today it is 28 before the river and the buildings are counted.
- The quarter-map experiment reached 21% of time alone on 6,000 blocks, but packed 60% of deaths into five squares. Half is the middle course, and the centre item should do the rest.
- A car needs room. The ring is about 400 blocks round: a lap of about 45 seconds in a saloon, 32 in a sports car. Edge to edge is 14 seconds by car and 40 on foot.

This is a starting value. The block-out will say whether it should be 128 or 160.

### Structure

- **The ring.** A wide avenue all the way round, just inside the water. It is the driving game: four long sides, four corners shaped for a slide, the car weapons lying on the racing line at the corners. The water outside is the edge of the world and costs nothing.
- **The cross.** Two streets through the middle divide the land into four quarters and meet the ring at four gates: North Gate, East Quay, South Pier, West Hill.
- **The heart.** Market Square, where the cross meets, with the Cut beside it. About 20 blocks across, so the square and all its approaches fit one screen. Six ways in: four streets, the towpath steps, the footbridge. One street runs along its edge so a car can charge through; bollards keep the other half for people. Stalls give low cover that breaks. The power item appears in the middle.
- **Four quarters, four ranges.** Each has one named place at its centre, a ground colour of its own, and its own way of fighting.

| Quarter | Ground | Fights at | Cars | Carries |
|---|---|---|---|---|
| Old Town (Clockgate) | Cobbles | Arm's length: alleys one and two blocks wide, courts of five to seven | One street only | Shotgun, flamer, molotovs |
| Glass Row (Exchange Plaza) | Pale paving | Middle range: open plazas with planters, a two-level car park | Free | SMG, electro; rockets on top of the car park |
| Docklands (the Shed) | Concrete | Corners and rows: containers in lanes three blocks wide, a shed to drive through | Free, but tight | Grenades, car guns, mines |
| Boardwalk (the Bowl) | Grass, sand, planks | In the open: a green, a beach, the Bowl with its stands | A playground: jumps, the pier | Armour on the pitch as a dare; the tank arrives here |

- **Routes on foot.** From every quarter's centre there is a way to the heart and to each neighbour that no car can follow: an alley, an arcade, the sunken towpath, a stair. About 30 blocks each, nine or ten seconds.
- **Two roof runs, and no other roofs in play.** The Old Town roofline from Clockgate towards the square, and the container stacks and the Shed roof in Docklands. Two storeys at most. Each has three ways up and one thing worth the climb, in plain view. Tall buildings (the Needle, the clock tower, the cranes, the wheel) stand at the edge of a quarter or outside the ring, where they mark the place without hiding the street.
- **No dead ends.** The pier is short, and ends in a boat and a jump. The island is gone, or becomes a second ring corner reached two ways.

### Spawn pockets

Sixteen for eight players: three in each quarter and one near each gate. Each is 35 to 45 blocks from the heart (eight to twelve seconds), has an SMG or shotgun within 10 blocks and a parked car within 15, and none can be seen from another. The times from each pocket to the heart are made equal to within two seconds, which is the Dust 2 lesson applied to a game with no round start.

### Pickups

About 45 in place of 117.

| Tier | What | Where | Returns |
|---|---|---|---|
| Basic | SMG, shotgun, health | On the routes on foot, one by every spawn pocket. About 20. | 20 s |
| Strong | Rocket, flamer, electro, grenades, molotovs, armour | Two a quarter, visible from the street, each a little awkward: a low roof, the middle of a yard, the end of the pier. Never where it is best used. | 30 to 40 s |
| Power | Double damage, invulnerability | One place: the middle of Market Square. | Every 90 to 120 s, called 10 s before |
| Car | Car guns, mines, oil | The four corners of the ring and the petrol station, on the driving line. | 30 s |

Rockets, the answer to a car, are in two quarters and never more than 15 seconds from anywhere.

### Team modes

- **Sides.** One team starts in Glass Row, the other in Docklands, on a diagonal.
- **Capture.** Zones on the other diagonal: A at Clockgate, B in Market Square, C at the Bowl. Both teams are then the same time from all three, to within a second, though the two ends look nothing alike.
- **Survivor.** Players start spread round the ring, one to a pocket.

### What a player meets

Appear in a court in Old Town, facing the alley to the square, a shotgun three seconds ahead and a car at the kerb. The call says the power item is ten seconds off. Run the alley (safe from cars, tight) or take the car round the ring (fast, in the open) or go over the roofs (a view, and a rocket on the way). Arrive with four or five others. Somebody leaves with double damage; the rest scatter to rearm. Two minutes later it happens again.

## 9. Pass marks

The grey block-out is done when it meets these with eight bots, and the owner says it plays better than today's. The targets are starting values, to be corrected once human matches are recorded.

| Measure | Today | Target |
|---|---|---|
| Time with no enemy on screen | 34% | 15% or less |
| Spawn to first blow, median | 22 s | 12 to 15 s |
| The same, slowest tenth | 61 s | 35 s or less |
| Busiest spawn place's share of respawns | about 30% (the hospital door) | 12% or less |
| Each quarter's share of deaths | 1% to 43% | 15% to 30% |
| Market Square's share of deaths | not applicable | 15% to 25% |
| Pickups taken at least once a match | 54% | 90% or more |
| Deaths with no player behind them (arrests) | 12% | none |
| Spawn to a basic weapon, worst case | 43 blocks | 10 blocks |
| Spawn to a parked car, worst case | 32 blocks | 15 blocks |
| Pocket to the heart, spread between pockets | not designed | within 2 s |
| Bots stuck for 12 s | 2 a match | none |
| Time in a vehicle | 60% | 35% to 50% (a choice, not a need) |
| Dead ends | two (the island, the pier) | none |

## 10. Order of work

1. **Rules and sockets (engine).** The changes in section 7, with tests. Proved on the present Saltmarsh by putting hand-placed pockets and pickups on it and running the numbers again.
2. **Tools.** `levelstats` becomes the gate: add checks on each pocket (weapon, car, what it faces, whether another pocket is in view) and on dead ends. Add a recorder for human matches, and a heat map drawn over the full-map view, so the owner's own games can be read the same way.
3. **The block-out.** New Saltmarsh in flat colour and plain boxes, every block placed by hand. Dice are for dressing only, later. Bots overnight, the owner for fifteen minutes, one change at a time, doubled or halved.
4. **Lock the layout,** then the art: ground, props and plants from the lab, then buildings for this level.
5. **Miami and Kathmandu** follow the same pattern: an arena of this size class with its own one-sentence shape, cut from or built beside the larger city.

## 11. Decisions for the owner

1. **Size.** Half the land for eight seats (proposed), or keep the present footprint and rely on the other changes.
2. **The big city.** Retire the present Saltmarsh, or keep it for a free-roam mode or larger matches.
3. **Hospital respawn.** Off in matches (proposed).
4. **Police in matches.** Off, or one star with no arrests (either is better than today; off is proposed for deathmatch, team deathmatch and capture).
5. **Always eight seats** filled with bots (proposed).
6. **Power-ups.** One timed place with a call (proposed). Whether invisibility stays at all: it means little against bots and the GTA2 mapping advice is that it slows a level.
7. **The tank as a timed arrival** (proposed).
8. **Roofs.** Two runs only (proposed). This also settles the open questions from the art plan: fire escapes climb only on the roof runs, and roof furniture is solid only there.

## 12. Sources and limits

Research was done by three separate readers on 2026-12-19. Their notes mark what was read directly and what was seen only in a search summary. Read directly: Johnston's two essays, Carney's Bungie essay, Rockstar's Deathmatch Creator guide, the Quake 3 source, The Level Design Book, "The Architecture of Flow", the Valve commentary pages, Riot's map articles, the WikiGTA mapping guide and the Halopedia map pages. The Dust 2 timings are third-party measurements. The Halo spawn weights known publicly are fan estimates.

Not found: any designer's writing on levels for a top-down game with cars; any published figure for area per player or for a target time from spawning to a fight. The targets in section 9 are therefore this project's own, set from its own measurements, and should be treated as a first guess.
