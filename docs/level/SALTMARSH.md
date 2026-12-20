# Saltmarsh: how it plays today, and the design of its replacement

Written 2026-12-19. This is the worked example for [the level design handbook](../LEVEL_DESIGN.md). Read the handbook first for the principles and the method; this file applies them to one level and records the reasoning for every decision, so that the next level can be designed the same way.

**Contents**

1. Saltmarsh as it stands
2. What the measurements show
3. The brief for the new level
4. The thinking: budget, size, shape
5. The plan, piece by piece
6. Where players come back
7. Pickups
8. Travel times
9. Modes
10. A match, minute by minute
11. What the paper plan taught
12. Risks, and the first things to try
13. How to build it
14. Pass marks
15. Decisions for the owner
16. As built: what changed, and what it measured
- Appendix A: every socket, building and way up, with coordinates
- Appendix B: files

**Conventions.** Coordinates are (x, y) in blocks. x runs east, y runs south, as in the map code. Rectangles are given as "from (x, y) to (x, y)" with both ends included. Times on foot are at a run of 3.2 blocks a second; by car at an average of 8, which allows for corners.

**Drawings** (all drawn by `tools/levelplan.ts` and `tools/leveldraw.ts`; open them beside this text):

| Drawing | Shows |
|---|---|
| [saltmarsh-today-deaths.svg](saltmarsh-today-deaths.svg) | Today: where players come back and die |
| [saltmarsh-today-use.svg](saltmarsh-today-use.svg) | Today: where players spend time; which pickups are used |
| [saltmarsh-today-nodoor-deaths.svg](saltmarsh-today-nodoor-deaths.svg), [-use.svg](saltmarsh-today-nodoor-use.svg) | The same with the hospital rule and police switched off |
| [saltmarsh-plan.svg](saltmarsh-plan.svg) | The new plan, block by block |
| [saltmarsh-graph.svg](saltmarsh-graph.svg) | The new layout as named places and travel times |
| [saltmarsh-layers.svg](saltmarsh-layers.svg) | Where a car can go, where only a person can, and the roofs |
| [saltmarsh-times.svg](saltmarsh-times.svg) | Seconds on foot to the prize from everywhere |
| [saltmarsh-heart.svg](saltmarsh-heart.svg) | Market Square close up |
| [saltmarsh-modes.svg](saltmarsh-modes.svg) | Team sides, capture zones, the tank |

![The new plan](saltmarsh-plan.svg)

---

# 1. Saltmarsh as it stands

Saltmarsh is "a port city on a river mouth". It was the project's first real city and it was built to be a place: districts with different looks, a river, a canal, landmarks. The source is `maps/saltmarsh.ts`.

| | |
|---|---|
| Grid | 192 x 192 |
| Land | 26,034 blocks: 18% buildings, 26% road, 56% other open ground |
| North bank | The Heights (a terrace one level up, west), Old Town (north middle), Market Quarter and the Commons (middle), Glass Row (east) |
| South bank | Docklands (west), Boardwalk (east), Gull Island (off the south-west, by a causeway) |
| River | 12 blocks wide, full width of the map. Crossed by three road bridges (x 60 to 64, 124 to 128, 180 to 181) and one footbridge (x 108 to 109) |
| Canal | x 76 to 79, y 48 to 95, with a sunken towpath each side. Two streets cross it; two car jumps |
| Expressway | Raised three levels down the east side, x 172 to 177, y 20 to 144, a ramp at each end and no exit between |
| Landmarks | Clock tower, the Needle, Market Hall, the Shed, two cranes, the Bowl, the Mound with a road tunnel through it, a pier |
| Special places | One hospital (85, 14) and one police station (130, 14), both on the north avenue; fire station, body shop, petrol station |
| Spawn points | 40, spread over pavements by a random farthest-point rule |
| Pickups | 117: 63 on the street, 38 on low roofs, 16 on high roofs |
| Parked cars | 148 |

**How things got where they are**

- **Roads and landmarks** were placed by hand.
- **Everything between** was filled by one rule per district, drawing random numbers: in Old Town, lots of 5 to 9 blocks with a half chance of an alley, 80% buildings of 2 to 4 storeys; in Glass Row, lots of 9 to 15 with towers and plazas; and so on.
- **Spawn points:** 40 pavement cells chosen to be far from each other. A player appears facing a random way.
- **Where a player comes back:** first, the door of the nearest hospital to where they died (the police station after an arrest), unless an enemy is within 14 blocks of it. Otherwise each spawn point is scored to be about 26 blocks from the nearest player, which is inside that player's view from a car.
- **Pickups:** 117 spots chosen to be far from each other, in four classes (street, roof, high roof, car park). The kind at each is dealt in turn from a fixed list per class. Which weapon is where is therefore an accident of the order the spots came out in.
- **Capture zones:** worked out from the spawn points: the one nearest the middle of the map and two more about 40 blocks from it.

Nothing here was placed to make two players meet, to shape the fight when they do, or to give a match a rhythm.

---

# 2. What the measurements show

All figures are from `tools/levelstats.ts`: four matches of ten minutes, bots only. Eight players unless said.

## 2.1 The main figures

| Measure | Deathmatch, 8 | 6 players | 4 players | Team deathmatch | Capture |
|---|---|---|---|---|---|
| Deaths a minute | 9.2 | 6.4 | 3.3 | 6.7 | 4.2 |
| A life, median | 32 s | 36 s | 39 s | 47 s | 68 s |
| Appearing to an enemy within 12 blocks, median | 11 s | 15 s | 17 s | 17 s | 22 s |
| Appearing to the first blow, median | 22 s | 26 s | 32 s | 30 s | 45 s |
| The same, slowest tenth | 61 s | 66 s | 95 s | 99 s | 138 s |
| Time with no enemy within 28 blocks | 34% | 43% | 55% | 52% | 65% |
| Returns at the hospital or police door | 38% | 43% | 63% | 43% | 56% |
| Share of returns in the busiest 5 of 110 squares | 51% | 56% | 78% | 55% | 84% |
| Time in a vehicle | 60% | 63% | 70% | 63% | 66% |
| Kills made from a vehicle | 14% | 15% | 16% | 16% | 22% |

Deathmatch with eight, in detail:

| | |
|---|---|
| Causes of death | Shot 25%, car explosion 24%, run over 13%, rocket 13%, arrested 12%, electro 8%, fire 3%, fall 2% |
| Deaths by district | Old Town 43%, the Heights 24%, Glass Row 17%, Docklands 7%, the Commons 5%, Market Quarter 2%, Boardwalk 2%, Gull Island 1% |
| Squares with almost no deaths | 40 of 110 |
| Killer to victim | 3.4 blocks at the median; 7.2 for the longest tenth |
| First blow to the death | 1.1 s at the median; 4.1 s for the longest tenth |
| Other players within 14 blocks of a death | None 20%, one 63%, two 15%, three or more 2% |
| Deaths within 5 s of appearing | 1.9% |
| Time on foot above the street | 11% |
| Kills made from above the street | 13% |
| Pickups taken at least once in a match | 54% (street 57%, low roofs 43%, high roofs 77%, car 52%) |
| River crossings | 1.1 per player in ten minutes |
| Time on the south bank | 9.6%; Gull Island 1.0%; the expressway 0.2%; the pier 0.1% |
| From a spawn point | Nearest weapon on the ground: 13 blocks at the median, 43 at worst. Health or armour: 18. A parked car: 10, at worst 32 |
| Longest straight open run through a street cell | 90 blocks at the median, 166 for the top tenth |
| Bots stuck for 12 s | About 2 a match, mostly round the police station and the clock square |

![Where players come back and die today](saltmarsh-today-deaths.svg)

![Where players are and what they pick up today](saltmarsh-today-use.svg)

## 2.2 Experiments

Each changes one thing on the present map.

| Change | What happened |
|---|---|
| Switch off the hospital rule | Old Town's share of deaths fell from 43% to 16%. The busiest five squares fell from 35% of deaths to 20%. Docklands rose from 7% to 22%. |
| Also switch off police | Deaths caused by another player rose from 69% to 86%. River crossings doubled to 2.4 per player. Time on the south bank rose from 10% to 30%. |
| Play only the north bank (half the land), no hospital rule, no police | Time with nobody near: 29%. Pickups used: about 80%. First blow: 21 s. |
| Play only Old Town, Market Quarter and the Commons (a quarter of the land) | Time with nobody near: 21%. Pickups used: about 90%. First blow: 18 s. Time in a vehicle: 62%, unchanged. Busiest five squares: 61% of deaths. |

## 2.3 What the figures mean

**1. One rule sends everyone to one door.** With a single hospital, half the returns land in five squares at the top of the map, and the match collects there. The drawing shows it: the rings pile up at the star, and the dots of deaths spread from it along the north avenue. Switching the rule off moves the fight without any change to the map. This is the largest single fault and it is not a fault of the layout.

**2. There is about twice as much land as eight players fill.** Spread evenly, eight players on 26,000 blocks would be 28 blocks from their nearest neighbour, before the river and the buildings are counted. A third of the time nobody is within 28 blocks. Half the pickups are never touched.

**3. Size alone does not make fights start sooner.** On a quarter of the land the time to a first blow barely moves. A player appears with a pistol, goes for a weapon, takes a car, and then looks for somebody. That sequence takes about twenty seconds whatever the distance. To shorten it, the weapon and the car must be at the player's feet and there must be somewhere obvious to go.

**4. A fight is a second long and three blocks wide.** The streets of Saltmarsh run straight for 90 to 180 blocks; no gun reaches past 17. What decides a fight is what stands within ten blocks of it, and that was left to dice.

**5. The city kills players itself.** One death in eight is an arrest: a death with nobody to thank and nothing to learn from.

**6. Cars are taxis.** Players spend 60% of their time in vehicles but make 14% of their kills from them. The car is how a bot crosses a map too big to walk. A quarter of deaths are car explosions, mostly players caught in or beside a car that was shot until it blew. That is the game's own character and worth keeping; the taxi rides are not.

**7. Roofs hold half the prizes and a tenth of the play.** 46% of pickups are above the street. 13% of kills are made from there.

**8. The far corners are scenery.** The expressway is 124 blocks with no way off and sees 0.2% of the time. Gull Island is one causeway to a loop: 1%. The pier is 36 blocks to nothing: 0.1%.

**9. Nothing happens at any particular time.** Three deaths in four have only the killer nearby. There is no place that several players want at once, so there is no moment when they meet.

## 2.4 What these figures do not show

- They are bots. A bot knows where every enemy is and goes straight there, so a person will take longer to find a fight than these figures say. A bot takes a car for any trip over 12 blocks, which inflates the time in vehicles. A bot never camps, never times a pickup and never gets lost.
- The owner's judgement is that Saltmarsh is playable and fun. Nothing here says otherwise. These figures say where the room is.
- No human match has been recorded.

## 2.5 What to keep

- The setting and its names: a port, a river mouth, the Cut, Clockgate, the Shed, the Bowl, the Needle, the cranes.
- The car jumps over the canal.
- Districts that look unlike each other.
- A sunken towpath: a route that cars cannot use.
- The body shop that repairs, the petrol station that burns.
- Cars as weapons and as hazards.

## 2.6 Faults to leave behind

| Fault | Where | Why it is one |
|---|---|---|
| Hospital respawn | The rule, and the single hospital at (85, 14) | Collects the match in one place |
| Arrests | The rule | A death with no player behind it |
| The river | y 96 to 107, four crossings in 180 blocks | Splits the map into two that play as one and a spare |
| The expressway | x 172 to 177 | 124 blocks, no exit |
| Gull Island | South-west | One way in |
| The pier | (160 to 165, 157 to 186) | 36 blocks to a dead end |
| The Heights terrace | North-west | One level up over 50 by 36 blocks, two ramps: a second map on top of the first |
| Random pickups | Everywhere | A rocket on a roof nobody passes; invulnerability every 50 s wherever it fell |
| Random spawns | Everywhere | Up to 43 blocks from a weapon; random facing |
| District fills | Everywhere between the roads | No fight space was designed |
| Capture zones | Worked out by rule | Not the same time from each side |
| Tall glass in the middle | Glass Row, the Needle | Hides the street |

---

# 3. The brief

| | |
|---|---|
| **One sentence** | A ring road round four quarters, with a market square at the heart and the Cut running through it. |
| **Seats** | Eight, always filled with bots. |
| **Main mode** | Deathmatch. Second: capture and team deathmatch. It must also carry survivor, points and tag. |
| **Cars** | Everywhere but Old Town's alleys, the market island, the quays, the funfair boards and the towpath. |
| **The goal** | A match that has a beat. Every two minutes everyone has a reason to be in the same place, and between times every quarter is worth being in. Better than today in three ways: no time alone, a weapon and a car at your feet when you appear, and somewhere obvious to go. |
| **Limits** | About 14,000 blocks of land. A lap of the ring in 35 to 50 s. No pocket more than 25 s on foot from the prize, or 16 s by car. A basic weapon within 3 s and a car within 4 s of every pocket. |
| **The heart** | Market Square: a roundabout whose island is the market, cut in two by the Cut, with the power item on the footbridge between the halves. |
| **The quarters** | Old Town (cobbles, alleys, arm's length, no cars). Glass Row (pale paving, plazas, mid range). Docklands (concrete, container rows, corners). Boardwalk (grass, sand and planks, the open). |
| **The landmark** | The clock tower, the Needle, the cranes and the wheel, one to a quarter; from above, the four ground colours. |
| **What pulls the match together** | Double damage or invulnerability on the bridge every 110 s, called 20 s before. A tank delivered to the funfair at 4:00. |
| **Throw it away if** | After three rounds of changes: one quarter stays under a tenth of the play; the square is either empty or the only place anyone dies; players cannot say which quarter they are in. |

---

# 4. The thinking

This part records how the plan was reached, including what was considered and rejected. It follows Steps 2 to 4 of the handbook's method.

## 4.1 The budget

| Quantity | Number | Where it comes from |
|---|---|---|
| A run | 3.2 blocks a second | The game |
| A car, averaged over a street | 8 blocks a second | Saloon top speed 9.2, less for corners |
| What a player sees on foot | 19 by 15 blocks | The camera |
| What the minimap shows | 64 blocks across | The interface |
| A fight | Inside 10 blocks, over in about a second | Measured |
| Nearest enemy wanted | About 20 blocks | On the minimap always, on the screen often |
| So land | About 13,000 to 14,000 blocks | Eight players spread evenly are half the square root of (land / 8) apart |
| Pocket to a weapon | 3 s, so 10 blocks | "A few seconds" |
| Pocket to a car | 5 s, so 15 blocks | A car is as important as a weapon here |
| Place to neighbouring place | 6 to 12 s, so 20 to 40 blocks | A short walk, a shorter drive |
| Anywhere to the heart | Under 30 s on foot | War Robots found 40 s too far |
| The call before the prize | 20 s | About the walk from the outer pockets |
| A lap of the ring | 35 to 50 s | GTA2's arenas lap in under a minute |
| Fight spaces | 12 to 30 blocks across | Wider than the guns, narrower than a car's screen |

## 4.2 How big

Three sources of evidence pull in different directions.

- **Arithmetic.** Eight players, 20 blocks apart, need about 13,000 blocks.
- **The experiments.** A quarter of Saltmarsh (about 6,000 blocks) was much less empty but packed 61% of deaths into five squares, and cars had nowhere to go.
- **GTA2.** Its smallest and best-loved arena is about 4,900 blocks for six players; its largest about 9,300. On-foot speeds and guns are comparable.

The plan takes the top of that range: **a grid of 144, with land 120 by 120 (14,164 blocks, 1,770 a player).** The reasons for erring large:

1. This game has eight seats, not six.
2. Cars are faster here in proportion, and the ring needs length to be a drive: at 444 blocks it is a lap of 36 s in a sports car and 48 s in a saloon.
3. The heart is meant to concentrate play. A map that is already dense everywhere gains nothing from a centre.

The reason it may be wrong: every source that speaks of small maps says they are loved, and nothing found says a top-down arena of this size works. **So the first test of the block-out is its size.** Before any detail is added, build the bare shape (ring, cross, square, four blank quarters with a few boxes) at 144, at 120 and at 96, and measure time alone and time to a first fight on each. The plan's proportions scale; its details do not need to exist yet for that test.

## 4.3 Six shapes

Each was drawn as a bare graph and put to the handbook's ten questions.

| Shape | In a sentence | For | Against | Verdict |
|---|---|---|---|---|
| **A. Grid** (Saltmarsh today) | Blocks and streets | A car is always near | No heart, no hierarchy; every street as good as the next; nothing to remember | The thing being replaced |
| **B. Two banks** | A river with bridges | Strong for teams: bridges are the fights | In free-for-all one bank goes dead (measured: 10%). The bridges are chokepoints with nothing round them | Rejected |
| **C. Hub and spokes** | Everything through one square | A heart | Every trip passes the middle: no flank, nowhere to recover; a car on a spoke is a straight run into the fight | Rejected |
| **D. Figure of eight** | Two loops sharing a crossing | Dust's and DM6's shape; cars meet at the crossing | Only two areas; with eight players on 14,000 blocks each loop is too long to be one place | Good for six players on half the land; kept for a later, smaller map |
| **E. Islands** | Four islands and bridges | Each island a place | Water makes every bridge a chokepoint; cars are stuck on their island | Rejected |
| **F. Wheel** | A ring round four quarters with a square at the heart | One heart, a ring, four equal quarters, loops everywhere (each quarter's edge is a loop, the ring is a loop, each arm and two half-rings is a loop), every place has three ways in | Risk of sameness; risk that the arms are straight car runs into the square | **Chosen**, with two changes below |

**Two changes to the wheel.**

1. **A pinwheel, not a cross.** If the four streets met in the middle, a car could cross the heart at top speed without turning the wheel. So the arms are set off from each other: the north arm runs down the east bank of the Cut, the south arm up the west bank, and both the east and west arms meet the square at the middle of its sides. Nothing lines up through the square. The same offset gives the plan a half-turn symmetry: Glass Row matches Docklands and Old Town matches Boardwalk in time, though not at all in looks. That symmetry is what makes fair team sides possible later (section 9).
2. **The square is a roundabout.** The arms do not enter the market; they meet a one-way lane that runs round it. A car must turn to go on. The island inside the lane is for people.

**The worst thing a player can do on the wheel** (question 10): circle the square's lane in a car for ever, running down whoever goes for the prize. The answers are in the plan: the island is railed (a slow car is stopped; a fast one breaks through and most likely ends in the Cut); the towpath arrives under the lane, so a player on foot reaches the island without crossing it; and there is a rocket within thirteen seconds on average.

## 4.4 The Cut

Saltmarsh's river splits the map. The new plan keeps water as two things:

- **The sea all round** is the edge of the world. It costs nothing to build and needs no wall.
- **The Cut** is a canal three blocks wide running north to south through the middle, with a towpath one level down on each bank. It divides west from east.

Decisions about the Cut:

| Decision | Reasoning |
|---|---|
| Three blocks of water, five with the towpaths | Wide enough to stop a car; narrow enough that a compact at top speed clears it from a ramp (it flies about 6), and a person swims it in two seconds |
| A crossing every 13 to 26 blocks | Ring bridge north (y 14 to 18), car jump (38 to 39), footbridge (44 to 45), the square's north lane (58 to 60), the bridge with the prize (67 to 68), the square's south lane (83 to 85), footbridge (100 to 101), car jump (113 to 114), ring bridge south (125 to 129). No crossing is the only one. |
| Towpaths sunk one level | A full step stops a car. The towpath is the one route from the ring to the heart that no car can touch, from both north and south. |
| The towpath is a route, not a place | It holds two health pickups and nothing else: "safe and empty low ground" |
| Steps up every 12 to 16 blocks | So it is never a trench one cannot leave |
| The Cut runs through the square, open | The alternative was to cover it under the square. A covered canal would be an unreadable tunnel under the busiest place on the map. Open, it splits the island in two and gives the prize its bridge. |
| It reaches the sea at both ends | Boats can go round the map and through it. A small thing, kept because it is free. |

## 4.5 The square

The heart was designed first and in the most detail, because everything else is measured from it.

| Decision | Reasoning | Considered and rejected |
|---|---|---|
| The square is 28 by 28 over its lanes, the island 24 by 24 | From a car at speed the whole of it is on screen (33 by 27). On foot, a player on the bridge sees about half the island: enough to see who is coming, not everything. | A smaller square (16 across): everything on one screen on foot, but no room for cover between the banks |
| A one-way lane, two blocks wide, round the island | Cars are part of the square but must go round it | Streets crossing the island: a straight car run through the fight |
| The island is railed all round | A rail stops a car under 6 blocks a second and breaks for a faster one. A driver can choose to smash in, at the cost of a fifth of their speed, and with the Cut waiting in the middle. | Posts (no car ever): removes a risk worth having. An open kerb: the island becomes road. |
| The prize is on a footbridge over the Cut, 5 long and 2 wide, at y 67 to 68 | The pattern "prize on the bridge": it can be seen from both halves of the island, from both towpaths below and from the lanes. Whoever stands on it has water on two sides and two ways off. | On the island itself: nothing makes one spot there different from another. In the middle of a lane: only cars would take the risk. |
| The bridge is four blocks north of the line of Market Street, not on it | Market Street's two arms meet the square at y 71 to 72. A car that broke the rail on that line would cross the bridge at speed if it were there. Off the line, the same car ends in the Cut. A stall stands across each end of the line to make it plain that the line is closed. | The bridge on the line: more drama, and worth trying once the rest is measured (section 12) |
| Twelve stalls on the island | Cover every five to eight blocks. Each entrance has one just inside it: the foothold that stops players fighting from the doorway. | More: the handbook says start with too little |
| Steps from each half of the island down to its towpath, at y 63 and y 78 | The towpath arrives inside the island, under the lanes | |
| The island's two halves are joined three ways | The pavement on the north lane's bridge (y 60), the prize bridge, the pavement on the south lane's bridge (y 83). A loop round the Cut inside the island. | One bridge only: a chokepoint on the prize |
| Ways in | Four streets, four corners on foot from the quarters, two towpaths: ten | Fewer: with eight players and a prize every two minutes, the place must be porous |

## 4.6 The quarters

The sources agree that each area should fight at its own range (Lockout's floors, The Pit's passages). The plan gives each quarter a ground, a range, a rule about cars, a named place, a landmark, and its own strong weapons.

| | Old Town | Glass Row | Docklands | Boardwalk |
|---|---|---|---|---|
| Corner | North-west | North-east | South-west | South-east |
| Ground | Cobbles | Pale paving | Concrete | Grass, sand, planks |
| Range | Arm's length | Middle | Round corners | The open |
| Cars | One cobbled street; alleys closed by posts | Free | Free, but tight | A playground |
| Named place | Clockgate | Exchange Plaza | The Shed | The Bowl |
| Landmark | Clock tower (7 storeys, 4 by 4) | The Needle (9 storeys, 6 by 6) | Two cranes | The wheel |
| Roofs in play | The Old Town roofline | The Stack's top deck | The middle container row | The Bowl's inner stands |
| Strong weapons | Armour, flamer, molotovs | Rocket, electro, grenades | Rocket, grenades, a shotgun in the Shed | Armour, flamer, molotovs, a rocket on the pier |
| What it is for | Foot players; an ambush quarter; the safe way to the square | Mixed play in the open; the high rocket | Driving through things; fighting between rows | Cars at speed; the dare |

Why these four and in these corners:

- **Old Town opposite Boardwalk.** The tightest quarter and the most open are on a diagonal, so a player crossing the map by any route passes through two unlike quarters.
- **Glass Row and Docklands opposite each other** are the two "mixed" quarters and the two with a street loop. They are the fairest pair for team sides.
- **Old Town gets no rocket** because it has no cars to answer.
- **Boardwalk gets its rocket at the end of the pier** because the open quarter is where cars hunt, and the pier is the awkward place: three seconds out, three back, one way off. It returns more slowly (60 s).

## 4.7 Landmarks and tall things

- Each quarter's tall thing has a small footprint and stands where it hides little: the clock tower in the middle of an open plaza, the Needle in the plaza's far corner, the cranes against the west ring, the wheel against the south-east corner.
- Glass Row's tall blocks (the Glass Block, East Tower, the arcade) line its edges. Its middle is open.
- No building in Old Town or Docklands is over three storeys.

## 4.8 Things considered and left out

| Idea | Why not |
|---|---|
| The Heights terrace | A level change over a large area is a second map; it read badly and split the play |
| An expressway | A fast road with no exits is a road nobody is on |
| Gull Island | One way in |
| A long pier | The new one is 11 blocks, with a rocket and room for a boat |
| A hospital that heals | Possible later as a "dare" place; left out so nothing is confused with the old respawn rule |
| Roofs in play in Glass Row | Tall, and they would look down on the plaza from out of reach |
| A tunnel under the square | Unreadable |
| Invisibility | Arrows show every player; bots are indifferent to it; GTA2's mappers remove it |
| A second power-item place | One place is the point |

---

# 5. The plan, piece by piece

The plan is data in `tools/levelplan.ts`. Appendix A lists every building, socket and way up with coordinates. This part describes each piece and what it is for.

## 5.1 The frame

| Piece | Where | Detail |
|---|---|---|
| Sea | Everything outside (12, 12) to (131, 131) | 12 blocks of water on every side |
| Land | (12, 12) to (131, 131) | 120 by 120 |
| Quay | The outermost two blocks of land | A promenade with a rail; a fast car goes through it and into the sea |
| The ring | Four avenues, five wide: north y 14 to 18, south y 125 to 129, west x 14 to 18, east x 125 to 129 | Two lanes each way and a median. Pavement one block each side. 444 blocks round the centre line. |
| The ring's corners | (14 to 18, 14 to 18) and the three others | Square on the plan. In the block-out, curve them to a radius of about 8 so a saloon takes them flat out and a sports car must lift or slide. A car-weapon pickup lies on each. |
| The Cut | x 70 to 72, full height | Passes under the ring at both ends |
| Towpaths | x 69 and x 73, y 20 to 123, one level down | |
| The square | (57, 57) to (86, 86) including its outer pavement | See 5.2 |
| North arm: Canal Street | x 76 to 77, y 19 to 57 | Pavement at x 75 and x 78. On the east bank. |
| South arm: Wharf Street | x 65 to 66, y 86 to 124 | Pavement at x 64 and x 67. On the west bank. |
| West arm: Market Street West | y 71 to 72, x 19 to 57 | Pavement at y 70 and y 73 |
| East arm: Market Street East | y 71 to 72, x 86 to 124 | Pavement at y 70 and y 73 |

Land use on the plan: buildings and cover 23%, road 22%, pavement 12%, other open ground 43%. Of the ground a person can walk, 19% cannot be reached by a car.

## 5.2 Market Square

![Market Square](saltmarsh-heart.svg)

| Piece | Where | Detail |
|---|---|---|
| The lane | North y 58 to 59, south y 84 to 85, west x 58 to 59, east x 84 to 85 | One way, anticlockwise. Crosses the Cut on a bridge at north and south. |
| Outer pavement | The ring of cells at 57 and 86 | |
| Inner pavement | The ring at 60 and 83 | Inside the rail |
| The rail | Between the lane and the inner pavement, all round | Breaks at 6 blocks a second |
| West half of the island | (61, 61) to (68, 82) | Market paving; 8 by 22 |
| East half | (74, 61) to (82, 82) | 9 by 22 |
| The bridge | (69, 67) to (73, 68) | Planks. The power item at (71, 67.5). |
| Steps to the towpath | West half: (68, 63) and (68, 78). East half: (74, 63) and (74, 78). | |
| Stalls | Twelve, each 2 by 1 or 2 by 2, six a side | Low cover that breaks |
| Line-closing stalls | (61, 71 to 72) and (82, 71 to 72) | Across the line of Market Street |
| Parked cars | (86, 62) and (57, 81) | On the outer pavement at two corners |

**How it should play.** The call comes. Players on foot arrive by the four corners and the two towpaths; players in cars arrive on the lane and must get out to take the prize. A driver who stays in the car can circle, or break the rail. On the island the stalls are the only cover, and they break. The player who takes the prize is on a bridge with one exit each way and two flights of steps down to the towpath within six blocks. Somebody leaves; the rest are near weapons they do not have. Health is on the approaches (Lane End, Shed Lane, Exchange Walk, Bowl Walk, the towpaths), not on the island, so the hurt leave and the fresh arrive.

**What could go wrong.** It becomes the only place anyone dies (the target is 15% to 25% of deaths). Or the lane makes it a roundabout of roadkill and nobody goes on foot. Section 12 lists what to change in each case.

## 5.3 Old Town

From (20, 20) to (68, 69). Cobbles. The quarter for people on foot.

**Streets and alleys**

| Way | Where | Width | Cars |
|---|---|---|---|
| Clock Street | y 38 to 39, from the west ring to the Cut | 2 | Yes: cobbles, no traffic lane, because a street that ends in a jump is a dead end to traffic |
| Clockgate | (36, 33) to (51, 44), the clock tower in the middle at (42, 37) to (45, 40) | 16 by 12 | Yes: cars go round the tower |
| North alleys | x 30 to 31, x 52 to 53, x 62 to 63, each from the ring to Lane End | 2 | No |
| Cross alleys | y 32 and y 45 | 1 | No |
| Lane End | y 57 to 58, from the west ring to the square | 2 | No |
| Tanners' Passage | x 36 to 37, y 59 to 69 | 2 | No |
| The quay | x 67 to 68, y 20 to 56 | 2 | No |
| North Court | (40, 24) to (43, 27), with a passage south at (41 to 42, 28 to 31) | 4 by 4 | No |
| Cooper's Court | (40, 49) to (45, 52), with passages north (42 to 43, 46 to 48) and south (42 to 43, 53 to 56) | 6 by 4 | No |

**Buildings.** All two storeys but the Guild Hall (three), the Toll House (one) and the clock tower (seven). Sizes from 3 by 5 to 20 by 12. Listed in Appendix A.

**The roofline.** The roofs of North Row (all four parts), Mercer Row (both parts) and Lane End Row are in play: a run of about 75 blocks from the north-west corner, east along the ring, then south to the corner of the square. Planks cross the three north alleys at y 25, the cross alley at (57, 32), Clock Street at (57, 38 to 39) and the cross alley at (57, 45). Five ways up: a ladder at (30, 26), a ladder at (63, 22), a stair at (53, 35) from the alley beside Clockgate, a ladder at (62, 50), and a stair at (57, 57) at the square's corner. Molotovs lie on North Row's roof at (46, 22).

**Why it is laid out so**

- **One street, and it is a stunt.** A driver who enters from the west ring passes through Clockgate, round the tower, and on to a ramp over the Cut that lands on Canal Street and runs straight on into Exchange Street. There is no other way out by car but to turn round. The street is a continuous line across the north of the map for a driver with nerve, and a trap for one without.
- **The armour is under the clock,** on that one street. The dare here is the car.
- **Alleys one and two wide, courts of four to six.** A shotgun reaches 4.8, a flamer 2. The quarter is sized to those weapons.
- **The flamer is at the crossing of alleys at (52.5, 45),** on the way from Clockgate to the square, not at the end of anything.
- **The roofline goes somewhere:** from the far corner to the square's edge, above the alleys, with a stair down at the end. It is the third way to the heart from Old Town, after the alleys and the towpath.
- **Every alley mouth on to the ring, Clock Street or the square is closed to cars by posts.** A one-block alley would otherwise fit a car.

**By the numbers.** From Clockgate to the prize: 15 s on foot, 12 s by car (the long way, by the ring). Old Town is the one quarter where walking to the heart is as fast as driving.

## 5.4 Glass Row

From (74, 20) to (123, 69). Pale paving. Open, mid-range, mixed.

| Piece | Where | Detail |
|---|---|---|
| Exchange Street | y 38 to 39 from Canal Street to x 111, then x 110 to 111 south to Market Street East | With Canal Street and Market Street East it makes a loop of about 130 blocks: 16 s by car |
| Exchange Plaza | (79, 41) to (108, 56) | 30 by 16, open, seven planters as low cover. Cars may cross it. |
| The Needle | (99, 44) to (104, 49) | Nine storeys. The landmark. |
| The Stack | (95, 21) to (108, 35) | A car park: cars below, an open deck on top. Up by a car ramp at (109, 28) and stairs at (94, 35) and (109, 21). The rocket is in the middle of the deck. |
| Glass Block | (80, 21) to (91, 35) | Four storeys, out of play |
| Stack Passage | x 92 to 94, y 21 to 35 | Between the Glass Block and the Stack: a spawn pocket |
| Police station | (113, 21) to (123, 31) | Two storeys; a place, not a respawn |
| Station Yard | (113, 32) to (123, 35) | A spawn pocket |
| East Tower, Customs House | (113, 36) to (123, 47); (113, 50) to (123, 56) | Six and three storeys, on the edge |
| Exchange Walk | y 57 to 58 | The way on foot between the plaza and the arcade |
| Exchange Arcade | (87, 59) to (98, 69) and (103, 59) to (108, 69) | Three storeys |
| Exchange Mews | x 99 to 102, y 59 to 69 | The passage between the arcade's halves: a spawn pocket |
| Quay Offices | (113, 59) to (123, 69), with a recess at (119, 64) to (123, 69) | The recess is the East Quay pocket |
| The quay | x 74, y 20 to 56 | The way on foot along the Cut |

**Why it is laid out so**

- **The plaza is the fight space:** 30 by 16, wider than every gun's reach, with planters every five to eight blocks. The electro (reach 4.2) is in its middle: a short-range weapon that must be fetched across open paving.
- **The rocket is on the Stack's deck:** the "tower in the yard". It is the highest place in play on the map, seen from the whole plaza, open on every side, and reached by three ways. The rule against putting a weapon where it is strongest is bent here on purpose and paid for with exposure: the deck has no cover, molotovs and grenades can be lobbed on to it, and a car can drive up the ramp. If the deck proves too strong, the rocket moves to the plaza and the electro goes up (section 12).
- **A car can drive off the deck.** A one-way drop of one level on to the plaza or the street.
- **The loop** is a drift circuit: three right-angle corners and the square's lane.
- **The tall buildings are on the north and east edges.**

**By the numbers.** Exchange Plaza to the prize: 9 s on foot, 3 s by car. This is the quarter nearest the heart in time, because the plaza opens straight on to the square's north-east corner.

## 5.5 Docklands

From (20, 74) to (68, 123). Concrete. Car-wide lanes, things to drive through, corners.

| Piece | Where | Detail |
|---|---|---|
| Dock Road | x 36 to 37 from Market Street West south to y 107, then y 106 to 107 east to Wharf Street | With Wharf Street and Market Street West, a loop: the mirror of Exchange Street's |
| Dockside Body Shop | (20, 75) to (33, 84) | One storey; repairs a car driven into its bay |
| Bonded Store, Rope Store | (40, 75) to (50, 84); (53, 75) to (56, 84) | Two storeys |
| Shed Lane | y 85 to 86 | The way on foot from Crane Yard to the square |
| Crane Yard | (20, 87) to (34, 104) | Open concrete. Two cranes (2 by 2, six storeys) at (22, 90) and (22, 99). Two trailers as low cover. The rocket between the trailers at (29.5, 96.5). |
| The Shed | (40, 88) to (61, 103) | Three storeys, hollow. Doors four wide in the west and east walls (y 94 to 97); a door for people in the north wall at (50, 88) and the south at (50, 103). Crates inside. A shotgun on the centre line, car guns off it. |
| The Stacks | (22, 109) to (62, 122) | Three rows of containers at y 110, 115 and 120; five stacks a row, each 6 by 2, with gaps of 2; lanes three wide between rows |
| The Stacks run | The middle row | Planks over the four gaps. Ladders at each end, (23, 117) and (62, 117); a stair at (45, 117). Grenades at (42.5, 115.5). |
| The quay | x 68, y 87 to 123 | |

**Why it is laid out so**

- **The Shed is driven through.** A car on Dock Road can cut through the Shed and come out on Wharf Street by the square. Inside, the roof is cut away for whoever is in it, and they vanish from everyone outside: the map's one deliberate interior, with two doors a lorry fits.
- **The rocket is in the open yard,** between two trailers. Cars cross the yard to reach the Shed. This is the neutral answer to vehicles, in the open.
- **The container rows fight round corners.** Lanes three wide take a car, but a car in a lane is in a tube; the gaps of two between stacks let a person step out of its way. The middle row's top is the roof run: low (one storey), obvious from above (the stacks are small coloured boxes), 38 blocks long.
- **The body shop is on the loop,** so repairing is a matter of line.
- **The beach jump lands here,** in the lane between the first and second rows (y 113 to 114).

**By the numbers.** The Shed's west door to the prize: 15 s on foot, 4 s by car.

## 5.6 Boardwalk

From (74, 74) to (123, 123). Grass, sand and planks. The open.

| Piece | Where | Detail |
|---|---|---|
| Bowl Drive | x 110 to 111 from Market Street East to the south ring | A link between the cross and the ring |
| Boardwalk Gas | (88, 75) to (99, 84): kiosk at (88, 75) to (91, 78), forecourt the rest | Pumps that burn; car mines on the forecourt |
| Diner, Motel | (101, 75) to (108, 84); (113, 75) to (123, 84) | One and two storeys |
| Bowl Walk | y 85 to 86 | |
| The Bowl | (82, 91) to (101, 110) | Stands two thick (outer two storeys, inner one) round a pitch 16 by 16. A gate two wide in the middle of each side: a car fits. Stairs up to each of the four inner stands from the pitch. Armour at the centre. Molotovs on the north stand. |
| The Beach | (74, 87) to (80, 123) | Sand, seven wide, along the Cut |
| The beach jump | A run of sand at y 113 to 114 from x 108 west to a ramp at x 75 | Over the Cut into the Stacks |
| The Green | The grass south and east of the Bowl | Health in the middle of it |
| The Funfair | (113, 87) to (123, 123) | Planks, closed to cars. Six kiosks, 2 by 2. The flamer among them. The wheel at (121, 113) to (121, 121), seven storeys. |
| The Pier | (94, 131) to (97, 141) | Planks, four wide, 11 long. A rocket at the end. |

**Why it is laid out so**

- **The Bowl is an arena inside the arena.** Four gates a car fits through, a pitch with nothing on it but armour, and a ring of low stands to throw from. A player who wants the ten-second yard can have it here.
- **The grass slows cars a little** (grip 0.6 against a road's 1) and lets them slide.
- **The funfair boards are for people:** kiosks every five blocks, a flamer.
- **The pier** is the one dead end on the map: short, with the quarter's rocket at the end, and (in the block-out) a boat beside it and a ramp off the end for anyone who wants to leave by sea.
- **The tank arrives on the funfair's forecourt** at (112, 98), on Bowl Drive, in the most open quarter, where it has room and where the pier's rocket is the answer.

**By the numbers.** The Bowl's north gate to the prize: 10 s on foot, 3 s by car.

## 5.7 The layers

![Layers](saltmarsh-layers.svg)

- **By car:** the ring, the four arms, the square's lane, three quarter streets, Clock Street and Clockgate, Exchange Plaza, Crane Yard, the Shed, the lanes of the Stacks, the petrol forecourt, the Bowl's pitch, the green, the beach, the Stack's two floors. Pavements too: a kerb does not stop a car.
- **On foot only:** Old Town's alleys and courts, the market island, the three quays, the funfair boards, the footbridges, the towpaths.
- **Roofs in play:** the Old Town roofline, the Stack's deck, the middle container row, the Bowl's four inner stands.

The plan has 813 cell-edges where ground for people meets ground a car can use. Each needs posts, a full step or a rail. That is why a post edge is on the engine list.

---

# 6. Where players come back

Sixteen pockets: three in each quarter and four near the gates. Appendix A lists each with its coordinates, facing and times.

**The two rings.** The pockets fall into two groups by their time on foot to the prize.

| Ring | Pockets | Time to the prize on foot | By car |
|---|---|---|---|
| Inner, one a quarter | Cooper's Court (Old Town), Exchange Mews (Glass Row), Bonded Yard (Docklands), Diner Yard (Boardwalk) | 11 to 13 s | 6 to 15 s |
| Outer | The other twelve | 16 to 25 s | 7 to 15 s |

This was not the first intention. The first plan aimed to make every pocket the same time from the prize, as Dust 2 makes each team's run equal. It could not be done without crowding the pockets into a band round the square, and it is not what a respawning free-for-all needs. What it needs is a choice: when the prize is not due, come back anywhere quiet; when it is due, come back in the outer ring so that nobody appears beside it. The spawn chooser's term for "the power item is due and near" does that.

**What each pocket has** (walked on the plan):

- a basic weapon 0.9 to 3.4 s away (3 to 11 blocks), on the way it faces;
- a parked car 0.6 to 3.5 s away;
- another pocket no nearer than 20 blocks;
- a wall behind and two ways out.

**The slowest by car are Old Town's** (North Court 15 s, Cooper's Court 15 s), because Old Town has one street and its cars stand at Clockgate. That is intended: Old Town is where a player comes back who wants to stay on foot.

**Standing points.** Each pocket should hold two or three places to stand, a few blocks apart, so two players can come back there one after the other. The plan gives one point per pocket; the block-out adds the others.

---

# 7. Pickups

Forty-three, against 117 today. Appendix A lists each.

| Tier | Count | What |
|---|---|---|
| Power | 1 | The bridge in Market Square |
| Basic weapons | 16 | One by each pocket: nine SMGs and seven shotguns, shotguns in the tighter places |
| Health | 7 | Both towpaths; Lane End, Shed Lane, Exchange Walk, Bowl Walk; the middle of the green |
| Strong | 13 | See below |
| Car | 6 | The four corners of the ring; the petrol forecourt; inside the Shed |

**The strong pickups, and the reasoning for each**

| Pickup | Where | Returns | Why there |
|---|---|---|---|
| Armour | Under the clock, Clockgate | 35 s | On the one street in Old Town a car can use |
| Flamer | The alley crossing south-east of Clockgate | 35 s | A close weapon in the closest quarter, on the way to the square |
| Molotovs | The roof of North Row | 35 s | Thrown down from the roofline |
| Rocket | The top deck of the Stack | 40 s | The answer to a car, up a ramp, with nothing to hide behind |
| Electro | The middle of Exchange Plaza | 35 s | Short reach, fetched across open paving |
| Grenades | The passage beside the East Tower | 35 s | The quiet edge of Glass Row: something for the far side of the quarter |
| Rocket | Between the trailers in Crane Yard | 40 s | The answer to a car, in a yard cars cross |
| Grenades | On the middle container row | 35 s | The prize of the Stacks run |
| Shotgun | Inside the Shed | 20 s | On the line cars drive |
| Armour | The centre of the Bowl's pitch | 35 s | The dare |
| Flamer | Among the funfair kiosks | 35 s | A close weapon where cars cannot come |
| Molotovs | The Bowl's north stand | 35 s | Thrown down on to the pitch |
| Rocket | The end of the pier | 60 s | The open quarter's answer to cars, awkward to fetch, on a slower clock |

**Checks made on the plan**

- From anywhere on the street to the nearest rocket: 13 s on average, 29 s at worst (the far corner of Old Town, where there are no cars).
- To the nearest health: 9 s on average, 22 s at worst.
- To the nearest pickup of any kind: never more than 11 s.
- No two strong pickups share a screen.
- Thrown weapons are high; close weapons are in tight places; armour is twice in the open.
- Roughly half the pickups (the basic weapons and health near pockets) are in quiet ground and half are contested.

**The clocks.** Basic 20 s, health 25 s, strong 35 s, rockets 40 s and 60 s, car weapons 30 s, the power item every 110 s with its first appearance at 60 s. In a ten-minute match the power item appears five times. The 35 s and 110 s clocks are out of step, so sometimes a rocket is fresh as the call sounds and sometimes not.

**The power item** alternates double damage (20 s) and invulnerability (12 s). Whether invulnerability stays is a decision for the owner: GTA2's mappers say it slows a level, and twelve seconds of it in a place everyone has come to may be a fine thing or a dull one. Start with double damage only and add the other if the square needs a second flavour.

---

# 8. Travel times

![Seconds to the prize](saltmarsh-times.svg)

![The layout as a graph](saltmarsh-graph.svg)

**Between the named places, on foot, in seconds**

| | Square | Clockgate | Exchange Plaza | The Shed | The Bowl | North Gate | East Quay | South Gate | West Gate |
|---|---|---|---|---|---|---|---|---|---|
| Market Square (the bridge) | | 15 | 9 | 15 | 10 | 16 | 17 | 19 | 17 |
| Clockgate | 15 | | 18 | 19 | 26 | 17 | 32 | 30 | 15 |
| Exchange Plaza | 9 | 18 | | 25 | 14 | 12 | 14 | 27 | 26 |
| The Shed (west door) | 15 | 19 | 25 | | 18 | 31 | 30 | 14 | 12 |
| The Bowl (north gate) | 10 | 26 | 14 | 18 | | 24 | 14 | 16 | 25 |
| North Gate | 16 | 17 | 12 | 31 | 24 | | 26 | 35 | 31 |
| East Quay | 17 | 32 | 14 | 30 | 14 | 26 | | 28 | 34 |
| South Gate | 19 | 30 | 27 | 14 | 16 | 35 | 28 | | 25 |
| West Gate | 17 | 15 | 26 | 12 | 25 | 31 | 34 | 25 | |

**By car, in seconds** (to the lane beside the square, since the bridge cannot be driven)

| | Square | Clockgate | Exchange Plaza | The Shed | The Bowl | North Gate | East Quay | South Gate | West Gate |
|---|---|---|---|---|---|---|---|---|---|
| Market Square | | 12 | 3 | 4 | 3 | 5 | 5 | 5 | 5 |
| Clockgate | 12 | | 17 | 12 | 17 | 12 | 22 | 17 | 7 |
| Exchange Plaza | 3 | 17 | | 11 | 6 | 5 | 6 | 11 | 11 |
| The Shed | 4 | 12 | 11 | | 8 | 13 | 12 | 6 | 5 |
| The Bowl | 3 | 17 | 6 | 8 | | 10 | 6 | 6 | 10 |
| North Gate | 5 | 12 | 5 | 13 | 10 | | 10 | 15 | 13 |
| East Quay | 5 | 22 | 6 | 12 | 6 | 10 | | 11 | 15 |
| South Gate | 5 | 17 | 11 | 6 | 6 | 15 | 11 | | 10 |
| West Gate | 5 | 7 | 11 | 5 | 10 | 13 | 15 | 10 | |

**Reading the tables**

- **Every quarter's named place is 9 to 15 s on foot from the heart and 3 to 12 s by car.** Compare Dust 2: defenders 3 to 7 s to a target, attackers about 16 s.
- **Neighbouring quarters are 18 to 19 s apart on foot** (Clockgate to Exchange Plaza or to the Shed) or 14 s (Exchange Plaza to the Bowl); **opposite quarters 25 to 26 s.** Changing your mind about which quarter to be in costs about as much as going to the heart. That is the "rotation" cost, and it is a little more than Dust 2's eleven seconds.
- **Clockgate is far by car** from everywhere but the West Gate (7 s). Old Town is an island to drivers. That is the design; if it proves to leave Old Town empty, the fix is a second cobbled street, not a rocket.
- **Opposite gates are 25 to 35 s apart on foot,** 10 to 16 s by car. Nobody crosses the whole map on foot by choice.
- **From anywhere on the street to the prize: 17 s on average, 30 s at worst.** The call 20 s before reaches most of the map on foot and all of it by car.

---

# 9. Modes

![Sides and zones](saltmarsh-modes.svg)

## Deathmatch and points

As described. All sixteen pockets. In points, police on.

## Team deathmatch and capture

**Sides.** A in Glass Row (Station Yard, Stack Passage, Exchange Mews, East Quay). B in Docklands (Crane Yard, Far Stacks, Bonded Yard, West Gate). These two quarters are each other's image under a half turn of the plan, each with a street loop and an arm beside it.

**Zones.** Found by measurement, not by eye. The tool was made to print, for every open cell, the difference between side A's time and side B's. The line where the difference is nothing runs from north-west to south-east through the square. The three zones sit on it:

| Zone | Where | Side A | Side B | Difference |
|---|---|---|---|---|
| A | Clock Street at the alley crossing east of Clockgate, (52.5, 39) | 18.5 s | 17.8 s | 0.7 s |
| B | The bridge in Market Square, (71, 67.5) | 11.1 s | 12.9 s | 1.8 s |
| C | Outside the Bowl's west gate, on the beach, (80.5, 100.5) | 13.8 s | 14.4 s | 0.5 s |

The first choice for A was the middle of Clockgate and for C the middle of the Bowl's pitch. Measured, Clockgate was 7.7 s nearer to side B (whose West Gate pocket is on Old Town's edge) and the pitch 5.4 s nearer to side A. Moving each zone about twelve blocks along its own street fixed both. This is the same work as Johnston's with his spawn points.

**Each zone fights differently:** A in an alley crossing on the one street in the foot quarter; B on the bridge; C on open sand between the Bowl's gate and the Cut, where a car can reach it.

**If capture proves static,** make it one zone that moves A, B, C, B every 60 s.

## Survivor

One life a round. Players start one to a pocket, spread over the outer ring. The power item's clock is shortened to 45 s so that there is a reason to come in. If rounds still stall, add a closing safe area centred on the square.

## Tag

The player who is "it" needs loops and ways no car can follow: the towpaths, Old Town, the roofline. The wheel has loops everywhere. No change.

## The tank

Delivered to (112, 98) on Bowl Drive at 4:00 of a ten-minute match, announced. It is slow (4.6), cannot leave the roads and open ground, and has three rockets on the map against it, the nearest on the pier.

---

# 10. A match, minute by minute

What the design intends. The block-out will show how much of it is true.

| Time | What happens |
|---|---|
| 0:00 | Eight players appear, one to a pocket, none within twenty blocks of another. Each sees a way ahead, a weapon three seconds along it, and a car. |
| 0:00 to 0:40 | Arming. First fights between neighbours in the same quarter. |
| 0:40 | The call: "Double damage at the bridge in twenty." A mark on every screen. |
| 0:40 to 1:00 | Players choose: the alley, the towpath, the car, the roof. Those in the far corners drive. |
| 1:00 | The prize appears. Four to six players are within a screen of the square. |
| 1:00 to 1:20 | The fight for it. Somebody takes it and leaves with twenty seconds of double damage. The dead come back in the outer ring. |
| 1:20 to 2:30 | The quarters. Rockets on the Stack and in Crane Yard come up. Somebody takes the Bowl's armour. Cars lap the ring for their weapons. |
| 2:30 | The call again. |
| 2:50 | The prize. |
| 4:00 | "A tank at the funfair." Whoever is near Boardwalk goes for it; whoever is not goes for a rocket. |
| 4:40, 6:30, 8:20 | The prize, three more times. |
| About 7:00 to 9:00 | Somebody reaches ten kills. |

The beat is: quarters, call, square, scatter. About 110 seconds a bar, five bars a match, with one event that breaks the pattern.

---

# 11. What the paper plan taught

The plan was changed many times before it reached this state. Each change came from running the tool. They are listed because the next designer will meet the same kinds of fault.

| What the tool said | What was wrong | What changed |
|---|---|---|
| Pocket to prize ranged from 8.5 s to 27 s | One pocket (Rope Walk) was ten blocks from the square; one (Far Stacks) in the farthest corner | Rope Walk moved to Bonded Yard (13 s). Far Stacks moved eight blocks east (24.5 s). The aim of equal times was dropped for two rings. |
| Three pairs of pockets within 19 blocks | Gate pockets had been put beside quarter pockets | North Gate's pocket moved across the Cut to Old Town's side (North Steps). South Gate's moved west into the Stacks. West Yard was replaced by Hill Yard in the far corner. Crane Yard's moved to the yard's other end. |
| A weapon 25 blocks from North Gate's pocket | It had been placed inside a building | Caught by "pickup is not on its level". Moved. |
| Three pickups could not be reached | The Shed's inside had been drawn as solid; a stand pickup was on a gate | The Shed was given a floor and four doors. The pickup moved along the stand. |
| Thirty roof cells could not be reached | The Bowl's inner stands are four separate pieces, cut by the gates; the stairs led to the wrong cells | A stair to each piece |
| Fourteen parked cars "could not drive off" | The plan treated pavements as closed to cars. They are not: a car mounts a kerb. | Pavements opened to cars. The share of ground closed to cars fell from 36% to 19%, which is the true figure and a lower one than hoped. |
| Zone A was 7.7 s nearer one side, zone C 5.4 s nearer the other | The diagonal that looks fair is not, because one side's gate pocket sits on the edge of Old Town | The tool was made to print the difference everywhere; the zones were moved on to the line where it is nothing. |
| The worst walk to a rocket was 37 s | Two rockets, in opposite corners | A third, at the end of the pier, on a slower clock. Worst 29 s, mean 13 s. |
| Clock Street as a road failed the rule that every lane has an exit | A street that ends at a ramp is a dead end to traffic | It became cobbles a car may use, with no traffic lane. |

Two lessons from this for the method:

1. **A paper plan with a program behind it finds real faults in minutes.** Every row above would otherwise have been found in the block-out, or not at all.
2. **The plan's assumptions about the game must be checked against the game.** The pavement mistake came from a guess. The code study that produced [METRICS.md](METRICS.md) corrected it, along with the size of the screen (19 by 15 on foot, not 28).

---

# 12. Risks, and the first things to try

In the order to try them. Each is one change, doubled or halved.

| # | Risk | How it will show | First thing to try |
|---|---|---|---|
| 1 | The map is too big | Time alone over 15%; first blow over 15 s | The bare shape at 120 and at 96, before anything else is built |
| 2 | The square is the whole match | More than 30% of deaths in it; the quarters cold between calls | Lengthen the clock to 150 s. Then shorten the prize (double damage for 12 s). |
| 3 | The square is ignored | Under 10% of deaths in it; bots do not come | Teach bots the call (engine list). Then shorten the clock to 80 s. |
| 4 | The lane is a roundabout of roadkill | Most deaths in the square are "run over"; few players on the island | Replace the rail with posts on two sides. Then narrow the lane to one block. |
| 5 | Nobody breaks the rail | No car ever on the island | Fine. Or put the bridge on the line of Market Street for the daring. |
| 6 | Old Town is empty | Under 15% of deaths; bots avoid it because they prefer cars | A second cobbled street north to south through Clockgate. Then move a rocket in. |
| 7 | Old Town is a fortress | A player holds it with a shotgun and nobody can dig them out | It has no rocket by design; add grenades at its edge. Widen two alleys to three. |
| 8 | The Stack's deck rules Glass Row | Kill-to-death ratio on the deck over 2 | Swap the rocket and the electro. Then remove one stair. |
| 9 | The towpath is a trench | Deaths on it with no way out; or nobody uses it | More steps (every 8 blocks). Or a weapon on it under the square. |
| 10 | The towpath is too safe | Players run it untouched to the prize every time | A grate footbridge over it at mid-reach, so it can be shot into |
| 11 | The Bowl is ignored | Its armour is rarely taken | Move the tank's arrival into it. Put the power item's second place there. |
| 12 | Cars still do everything | Time in a vehicle over 50% | Fewer parked cars away from pockets; thin the traffic |
| 13 | Cars do nothing | Under 25%; kills from cars under 8% | More car weapons; widen the Stacks' lanes; a second street in Boardwalk |
| 14 | The quarters play alike | Kills by weapon are the same in each | Sharpen: remove SMGs from Old Town's pockets; remove shotguns from Boardwalk's |
| 15 | Players do not know where they are | A tester cannot name the quarter from a still | Stronger ground colours; a painted name at each gate; fewer buildings |
| 16 | Team sides are unequal | One side over 55% of wins in 30 matches | Move the losing side's pockets, a few blocks at a time |
| 17 | The jumps fail | A compact falls short | Lengthen the ramp to two levels, or narrow the Cut to two at the jumps |
| 18 | The Shed hides too much | Fights inside that nobody outside can follow | Take its roof off: an open frame |

---

# 13. How to build it

This maps the plan on to the tools in [AUTHORING.md](AUTHORING.md). It assumes the engine list in the handbook's Part 5 is done; where it is not, the note says what to do meanwhile.

**Before anything else**

- A new map id (for example `saltmarsh2`), added to `maps/index.ts`, and for online play to the server's two lists. Several tests name `saltmarsh`; leave the old map alone until the new one replaces it.
- Add its district names to the table that sets each district's traffic and people.
- Add it to the audit test's list by hand.

**The frame**

| Piece | Tool |
|---|---|
| Sea and land | A `City` of 144 by 144. `land` for (12, 12) to (131, 131). |
| The Cut | `water` for x 70 to 72. `walk` at one level below ground for the towpaths. |
| The ring | Four `road('avenue', …)` calls, five wide. For curved corners use `path` with a bend radius of 8 (it refuses anything under 4.5 for this width). |
| The arms and quarter streets | `road('street', …)`, two wide |
| The square's lane | `roundabout(58, 58, 85, 85)`, then replace its grass island by hand |
| Bridges | A road over cells that were never land is a bridge; add `rails` |
| Pavements | `afterRoads(1)` |
| Clock Street, the beach run | `walk` with cobble and sand: not lanes |
| Car jumps | `kicker(67, 38, east)` and `kicker(75, 113, west)`; a clear run-up before each |

**The quarters**

| Piece | Tool |
|---|---|
| Plain buildings | `building(rect, storeys, tint, { access: none })` so that no stair or ladder is added by chance |
| The Shed | `warehouse(rect, tint, 'The Shed')`: it is hollow, has a four-wide door in each short end, and adds its own interior zone. The two doors for people are single cells cleared by hand. |
| The Stack | `deckPark(rect)`: it needs at least 14 by 8 and gives ramps and fixed parking |
| Containers | Hand-placed with `building`, not `containers` (which draws at random) |
| The Bowl | By hand, as Saltmarsh's is today |
| Stalls, planters, trailers | Stalls: half-height slabs as `market` makes them, placed by hand. They may not stop shots (see the engine list); until the low wall exists, use planters, which do. |
| The pier | `walk` with wood over water, with rails |
| Police station, body shop, petrol station | The `Places` stamps |
| Posts at alley mouths | Until the post edge exists: bollard props, two to a block, pushed into the map's prop list after `finish` |
| The island's rail | `setEdge(…, Rail)` on the inner pavement's outer side |

**Levels**

| Piece | Tool |
|---|---|
| Steps to the towpath | `stair(x, y, dir, ground − 1)`, cut into the street cell beside the towpath, as Saltmarsh does |
| Ladders | `ladder(x, y, dir)` |
| Planks | Until a helper exists: `set(x, y, level, Grate)` |
| Stairs to roofs | `stair`, or a block of stairs set by hand |
| No random extras | The passes that add roof steps, planks and ladders by chance cannot be switched off today. With `access: none` and no queued ladders they add little, but check the built map against the plan. |

**Sockets**

- Call `finish` with zero for every count.
- Then set `map.spawns`, `map.spots` and `map.parking` from the plan's lists. `docs/level/data/saltmarsh-plan.json` holds them.
- Until a pickup can name its own kind, the kind is set by the order of spots within a class. Do not rely on that for more than a first look; do the engine work first.

**Order of work for the block-out**

1. The size test: frame only, at three sizes.
2. The frame and the square at the chosen size.
3. One quarter (Glass Row: the simplest).
4. The other three.
5. Sockets.
6. Measure, draw, play, change.

---

# 14. Pass marks

The handbook's table, with what the paper plan already shows.

| Measure | Saltmarsh today | Target | On paper |
|---|---|---|---|
| Time with no enemy within 28 blocks | 34% | 15% or less | Land halved; to be measured |
| Appearing to first blow, median | 22 s | 12 to 15 s | Weapon in 3 s, car in 4 s, a named place in 9 to 15 s |
| The same, slowest tenth | 61 s | 35 s or less | Worst pocket to prize 25 s |
| Busiest spawn place's share of returns | 30% | 12% or less | 16 pockets; needs the new chooser |
| Each quarter's share of deaths | 1% to 43% | 15% to 30% | Each has three pockets and two or three strong pickups |
| The square's share of deaths | | 15% to 25% | To be measured |
| Pickups taken at least once a match | 54% | 90% or more | 43 pickups; none more than 11 s from a route |
| Deaths with no player behind them | 12% | None | Needs the police dial |
| Pocket to a basic weapon, worst | 43 blocks | 10 | 11 (Stack Passage); the rest 3 to 9 |
| Pocket to a parked car, worst | 32 blocks | 15 | 11 |
| Team zones, difference between sides | Not designed | Within 2 s | 0.5, 0.7 and 1.8 s |
| Dead ends | 2 | None without a second way off | One: the pier, 11 blocks, with a boat and a ramp |
| Time in a vehicle | 60% | 35% to 50% | To be measured |
| Bots stuck | 2 a match | None | To be measured |

---

# 15. Decisions for the owner

| # | Decision | Proposed |
|---|---|---|
| 1 | Size | 144 grid, 14,000 blocks of land, with the size test run first |
| 2 | The present Saltmarsh | Keep it under its own name for free roam or larger matches; the new one becomes the default |
| 3 | Hospital respawn in matches | Off |
| 4 | Police in deathmatch, team deathmatch and capture | Off, or one star and no arrests |
| 5 | Always eight seats | Yes |
| 6 | The power item | One place, every 110 s, called 20 s before; double damage first, invulnerability to be tried |
| 7 | Invisibility | Leave out |
| 8 | The tank | Delivered at 4:00, not on the map at the start |
| 9 | Roofs in play | The four listed and no others. This settles two open questions from the art plan: fire escapes are climbable only on the roof runs, and roof furniture is solid only there. |
| 10 | Old Town closed to cars | Yes, but for one cobbled street |
| 11 | Order of work | The engine list first, proved on the present map; then the size test; then the block-out; art last |

---

# 16. As built: what changed, and what it measured

Added 2026-12-20, after the rules were written, the size test run and the map built in the game as `saltmarsh2` (`maps/saltmarsh2.ts`). The present Saltmarsh is untouched and is now titled Old Saltmarsh.

## 16.1 The rules, proved on the old map first

The engine list in the handbook's Part 5 was done before the map: hand-placed pickups and spawn points, the spawn chooser, no hospital door, no arrests outside the points mode, the timed prize and its call, bots that answer the call and shoot between levels, posts and low walls.

Old Saltmarsh under the new rules, eight bots:

| | Old rules | New rules |
|---|---|---|
| Each district's share of deaths | 1% to 43% | 3% to 28% |
| Busiest five squares' share of returns | 51% | 27% |
| Deaths with no player behind them | 12% | none |
| Hurt within 3 s of coming back | not measured | none |
| First blow after appearing | 22 s | 34 s |
| Time with no enemy within 28 blocks | 34% | 53% |
| Deaths a minute | 9.2 | 7.2 |

**The lesson.** The rules did what they were for: play spread over the whole map and nobody died to the map itself. But the old map became emptier and slower. The hospital door had been hiding its size by herding everyone into one corner. Fair spawning on a map that is too big gives a fair, empty match. This is the strongest evidence that the map had to be rebuilt and not only re-ruled.

## 16.2 The size test

The bare shape (`maps/wheel.ts`: ring, pinwheel streets, square with the prize, four quarters of plain blocks, twelve pockets) at three sizes, eight bots:

| Land across | Land | First blow | No enemy within 28 | Deaths a minute | Deaths with two or more others near |
|---|---|---|---|---|---|
| 120 | 14,200 | 17 s | 58% | 11.4 | 8% |
| 100 | 9,800 | 17 s | 49% | 11.7 | 11% |
| 80 | 6,300 | 15 s | 27% | 13.2 | 11% |

**The decision: 120, as planned.** Going from 120 to 100 buys almost nothing. Going to 80 buys real density, but at 80 the quarters are about 32 across: no room for four places that fight differently, or for cars to do more than circle. That agrees with what was read: GTA2's small arenas are about that size and are loved, and Geneshift found maps "too cramped" for vehicles. A map of 80 across is a different map (the figure of eight in 4.3), worth making later for six players.

**A correction to the pass marks.** "No enemy within 28 blocks, 15% or less" cannot be met at this size by any layout: the bare shape gives 58%. The figure of 28 came from a wrong idea of the screen. The marks that matter are the time to a first blow, deaths a minute, and how often a death has company.

## 16.3 What the build changed in the plan

| Planned | Built | Why |
|---|---|---|
| Flat footbridges over the Cut | Each is a hump: a flight of steps up at either bank, the deck a level above the street | A deck at street level fills the space over the towpath and blocks it. The prize now sits on a small rise, in plainer view. |
| The towpath runs under the square's lanes into the island | It stops at steps just outside the lanes (y 56 and 87), and the island has its own stretch | A road deck over the towpath blocks it the same way. A player crosses two blocks of lane to reach the island's rail. The towpath is still the car-proof way from the ring to the square's edge. |
| The Stack: cars below, a deck above | One raised deck with a car ramp on its west side and steps at two corners | The builder's car park is a solid deck. The rocket is on it as planned. |
| Streets stop where they meet | They overlap the road they meet | Lanes join only where roads overlap. |
| Clock Street as a street | Cobbles a car may use, no traffic lane | A lane that ends at a ramp is a dead end to traffic. |
| Police station, body shop, petrol station as plain blocks | The body shop and petrol station are the engine's own, so repairing and the burning pumps work. The police station is a plain block with a sign. | |
| Stalls and planters as low cover | A half block with a low wall round it | A half block alone does not stop a level shot. The low wall does, and is vaulted. |
| Posts where ground for people meets ground for cars | A post edge on 845 cell sides; a rail round the market island and along the Cut | As planned. |
| The plan's car at the petrol station | Left out | The station brings its own tanker. |
| Sixteen pockets with one standing point each | The same | The chooser moves a player a step aside if the point is taken. |

## 16.4 The spawn chooser, as tuned

The handbook's first weights were scaled to a screen of 28 blocks. The true figure on foot is about ten blocks ahead. As built:

- An enemy within 14 blocks rules a pocket out. The penalty for the nearest enemy falls from full at 14 to nothing at 22.
- A pocket more than 28 blocks from every enemy loses points, more the further it is. Without this, players were sent to the empty side of the map.
- At the start of a team match the distance from the enemy is not weighed, or the first side put down takes the best ground.
- In capture a side keeps to its own pockets. In team deathmatch it does so only at the start; after that players come back near friends anywhere.

## 16.5 The bots, as tuned

- A bot takes a car only for a trip of more than about 16 blocks on this map (a ninth of the map's width, between 12 and 30). Before, any trip over 12.
- A bot in a car heading for something on foot gets out when no car can reach it (posts, a rail, a step), not only when it is within four blocks. Before this the prize was taken 1.3 times in 5; after, every time.
- A bot leaves alone a car parked more than seven blocks from any lane (the cars at Clockgate): it cannot drive one out.

## 16.6 New Saltmarsh measured

Four matches of ten minutes, eight bots.

| Measure | Old Saltmarsh | New Saltmarsh | Target | |
|---|---|---|---|---|
| Deaths a minute | 9.2 | 9.8 | | |
| First blow after appearing, median | 22 s | 19 s | 12 to 15 s | Short |
| The same, slowest tenth | 61 s | 52 s | 35 s or less | Short |
| An enemy within 12 blocks after appearing, median | 11 s | 15 s | 8 to 12 s | Short |
| Each quarter's share of deaths | 1% to 43% | 22% to 28% | 15% to 30% | Met |
| Deaths within 14 blocks of the prize | none | 18% | 15% to 25% | Met |
| The prize taken | none | 5 of 5 | | |
| Pickups taken at least once a match | 54% | 86% (street 93%, roofs 64%, car 79%) | 90% | Near |
| Deaths with no player behind them | 12% | none | none | Met |
| Hurt within 3 s of coming back | not measured | 0.3% of lives | under 5% | Met |
| Deaths within 5 s of coming back | 1.9% | 1.3% | under 3% | Met |
| Kills shared among the bots (1 is even) | not measured | 0.99 | 0.9 or more | Met |
| Time in a vehicle | 60% | 56% | 35% to 50% | Short |
| Kills from above the street | 13% | 3% | 8% to 15% | Short |
| Deaths with two or more others near | 17% | 14% | | |
| Bots standing still for 12 s | 2 a match | 1.5 a match | none | Short |

Other modes:

| | Old | New |
|---|---|---|
| Team deathmatch: first blow | 30 s | 27 s |
| Capture: first blow / no enemy within 28 | 45 s / 65% | 43 s / 45% |
| Six players: first blow | 26 s | 22 s |
| Survivor: first blow | not measured | 14 s |

![Where players come back and die on the new map](saltmarsh2-built-deaths.svg)

![Where players are and what they take on the new map](saltmarsh2-built-use.svg)

## 16.6a After the second round of bot fixes

Bots that were boxed in mid-fight now walk round; the straight-walk test allows for the body's width; pickups sit in the middle of their cells; nothing stands in a way under three blocks wide; cars far from any lane are left alone.

| Measure | First build | Now |
|---|---|---|
| Deaths a minute | 9.8 | 10.6 |
| First blow, median / slowest tenth | 19 s / 52 s | 19 s / 52 s |
| Each quarter's share of deaths | 22% to 28% | 16% to 33% |
| Deaths within 14 blocks of the prize | 18% | 13% |
| Pickups taken at least once (street / roofs / car) | 93% / 64% / 79% | 93% / 75% / 67% |
| Time in a vehicle | 56% | 53% |
| Bots standing still for 12 s | 1.5 a match | 1.0 a match |

## 16.6b The look

The whole map is drawn in the lab's style: buildings fitted to their cells (`src/render/blocks.ts`), the ground with its patterns, kerbs, paint, quay walls, posts and low walls, stalls and planters (`src/render/ground.ts`), the lab's vehicles, props, pickups and effects (`src/render/cars.ts`, `props.ts`, `items.ts`, `effects.ts`), and the picture set on the interface. The prize is shown under the clock, at the bridge (or the screen's edge) and on the minimap from the call until it is taken.

## 16.7 What is still short, and what to try

1. **The first blow is at 19 s, not 12 to 15.** A bot appears, fetches a weapon, and then walks to somebody. Next to try: a second standing point in each pocket nearer its named place; a basic weapon at the pocket's mouth and not three seconds off; and the same match with people, who may simply go for the nearest arrow.
2. **Roofs are hardly used:** 3% of kills, and the molotovs and grenades on them are taken about once a match. Bots weigh a climb at five blocks a level. Either the roof prizes must be worth more (a rocket on the Old Town roofline), or the ways up must be stairs and not ladders, or this is a thing people will use and bots will not.
3. **Cars are still over half the time.** Lower than before, and now a choice more than a need, but watch it with people.
4. **Bots stand still** at the corners of the square's lane and at the foot of the Lane End steps. Some are waiting for the prize; the rest need looking at.
5. **Nothing here is from a person playing.**

---

# Appendix A. Every socket, building and way up

Copied from `docs/level/data/saltmarsh-plan-tables.md`, which `tools/levelplan.ts` writes. If the plan changes, run the tool and copy the tables again.

## Spawn pockets

| Id | Name | Quarter | At (x, y) | Faces | Side | Prize on foot | Square by car | Basic weapon | Parked car | What it is |
|---|---|---|---|---|---|---|---|---|---|---|
| O1 | North Court | Old Town | 41.5, 25.5 | S | none | 19 s | 15 s | 2.2 s | 3.5 s | a court inside North Row; one passage out, on to the alley that leads to Clockgate |
| O2 | Hill Yard | Old Town | 22, 29.5 | E | none | 24 s | 12 s | 2.1 s | 1.7 s | a yard cut from the corner of North Row, open to the ring pavement and to the alley above Clock Street |
| O3 | Cooper's Court | Old Town | 42.5, 50.5 | S | none | 13 s | 15 s | 2.2 s | 3.3 s | a court with a passage north to Clockgate and south to Lane End |
| G1 | Station Yard | Glass Row | 118, 33.5 | W | A | 20 s | 7 s | 2.0 s | 0.8 s | the yard behind the police station, open to Exchange Street and the ring |
| G2 | Stack Passage | Glass Row | 93.5, 25 | S | A | 17 s | 8 s | 3.4 s | 2.1 s | the passage between the Glass Block and the Stack, the plaza ahead and the ring behind |
| G3 | Exchange Mews | Glass Row | 100.5, 64 | N | A | 11 s | 6 s | 1.9 s | 2.8 s | a passage between the arcade blocks, plaza one end and Market Street the other |
| D1 | Crane Yard | Docklands | 21.5, 103.5 | NE | B | 22 s | 8 s | 2.7 s | 1.7 s | the far corner of the yard, the crane behind and the ring pavement beside |
| D2 | Far Stacks | Docklands | 30.5, 122.5 | E | B | 25 s | 9 s | 2.1 s | 0.6 s | behind the last container row, by the ring |
| D3 | Bonded Yard | Docklands | 41, 86 | E | B | 13 s | 6 s | 1.9 s | 1.8 s | Shed Lane under the back wall of the Bonded Store, Dock Road two steps west |
| B1 | Low Beach | Boardwalk | 77, 121 | N | none | 18 s | 8 s | 1.6 s | 1.3 s | the foot of the beach under the ring bridge |
| B2 | Under the Wheel | Boardwalk | 118.5, 117.5 | NW | none | 22 s | 10 s | 1.8 s | 2.0 s | the back of the funfair, the Wheel behind |
| B3 | Diner Yard | Boardwalk | 104.5, 87.5 | SW | none | 13 s | 6 s | 0.9 s | 1.4 s | behind the diner, facing the Bowl |
| N | North Steps | gate | 62.5, 21.5 | S | none | 16 s | 8 s | 2.2 s | 0.6 s | the head of the alley beside Quay House, the ring behind and the towpath steps beside |
| E | East Quay | gate | 121, 66.5 | W | A | 17 s | 7 s | 2.4 s | 1.2 s | a recess in the Quay Offices at the end of Market Street East |
| S | South Stacks | gate | 52.5, 123 | N | none | 21 s | 7 s | 2.9 s | 0.8 s | the lane behind the last container row, the ring behind |
| W | West Gate | gate | 22, 66.5 | E | B | 17 s | 7 s | 2.4 s | 1.2 s | a recess in the Tannery at the end of Market Street West |

## Pickups

| Kind | Tier | At (x, y) | Level | Returns | Prize-to-here on foot | Where | Why there |
|---|---|---|---|---|---|---|---|
| Power | power | 71, 67.5 | street | 110 s | 0 s | the bridge over the Cut in Market Square | the best thing on the map in its most exposed place: seen from both halves of the island, the towpaths and the lanes |
| Shotgun | basic | 41.5, 32.5 | street | 20 s | 17 s | the alley below North Court | the basic weapon for pocket O1 |
| SMG | basic | 27.5, 32.5 | street | 20 s | 21 s | the alley below Hill Yard | the basic weapon for pocket O2 |
| Shotgun | basic | 42.5, 57 | street | 20 s | 11 s | Lane End, below Cooper’s Court | the basic weapon for pocket O3 |
| SMG | basic | 112.5, 34 | street | 20 s | 18 s | the corner of Exchange Street | the basic weapon for pocket G1 |
| SMG | basic | 93.5, 36.5 | street | 20 s | 13 s | the mouth of Stack Passage | the basic weapon for pocket G2 |
| Shotgun | basic | 100.5, 58 | street | 20 s | 10 s | Exchange Walk, at the mews | the basic weapon for pocket G3 |
| SMG | basic | 26, 97 | street | 20 s | 19 s | Crane Yard, towards the trailers | the basic weapon for pocket D1 |
| Shotgun | basic | 34.5, 118 | street | 20 s | 23 s | the first lane of the Stacks | the basic weapon for pocket D2 |
| Shotgun | basic | 47, 86.5 | street | 20 s | 11 s | Shed Lane, towards the Shed door | the basic weapon for pocket D3 |
| SMG | basic | 77, 116 | street | 20 s | 16 s | the beach | the basic weapon for pocket B1 |
| Shotgun | basic | 116.5, 112.5 | street | 20 s | 21 s | the funfair boards | the basic weapon for pocket B2 |
| SMG | basic | 102, 89 | street | 20 s | 13 s | the grass north of the Bowl | the basic weapon for pocket B3 |
| SMG | basic | 62.5, 28 | street | 20 s | 14 s | the alley beside Quay House | the basic weapon for pocket N |
| SMG | basic | 116, 70 | street | 20 s | 14 s | the pavement of Market Street East | the basic weapon for pocket E |
| SMG | basic | 58, 118 | street | 20 s | 19 s | the lane between the container rows | the basic weapon for pocket S |
| Shotgun | basic | 27, 70 | street | 20 s | 14 s | the pavement of Market Street West | the basic weapon for pocket W |
| Health | basic | 69, 33 | towpath | 25 s | 13 s | the west towpath, north reach |  |
| Health | basic | 73, 110 | towpath | 25 s | 15 s | the east towpath, south reach |  |
| Health | basic | 46, 57.5 | street | 25 s | 10 s | Lane End |  |
| Health | basic | 56, 86.5 | street | 25 s | 8 s | Shed Lane |  |
| Health | basic | 94, 57.5 | street | 25 s | 9 s | Exchange Walk |  |
| Health | basic | 95, 87 | street | 25 s | 10 s | Bowl Walk |  |
| Health | basic | 95, 118 | street | 25 s | 19 s | the middle of the green |  |
| Armor | strong | 40.5, 38.5 | street | 35 s | 16 s | under the clock in Clockgate | on the one street in Old Town a car can use |
| Flamer | strong | 52.5, 45 | street | 35 s | 11 s | the crossing of the alleys south-east of Clockgate | a close-range weapon in the closest quarter, on the way to the square |
| Molotov | strong | 46, 22 | roof | 35 s | 20 s | the roof of North Row | thrown down from the roofline |
| Rocket | strong | 101.5, 28 | roof | 40 s | 18 s | the top deck of the Stack | the answer to a car, up a ramp, with nothing to hide behind |
| Electro | strong | 93, 49 | street | 35 s | 10 s | the middle of Exchange Plaza | open paving on every side |
| Grenade | strong | 118, 48.5 | street | 35 s | 17 s | the passage beside the East Tower |  |
| Rocket | strong | 29.5, 96.5 | street | 40 s | 18 s | between the trailers in Crane Yard | the answer to a car, in a yard cars cross |
| Grenade | strong | 42.5, 115.5 | roof | 35 s | 23 s | on the middle container row | the prize of the Stacks run |
| Shotgun | strong | 50.5, 95.5 | street | 20 s | 13 s | inside the Shed | on the line cars drive |
| Rocket | strong | 95.5, 140 | street | 60 s | 26 s | the end of the pier | three seconds out and three back with one way off; the open quarter is where cars hunt, so its answer is here, on a slower clock |
| Armor | strong | 91.5, 100.5 | street | 35 s | 13 s | the centre of the Bowl’s pitch | the dare: four gates a car fits through, and stands to shoot down from |
| Flamer | strong | 117, 100 | street | 35 s | 19 s | among the funfair kiosks |  |
| Molotov | strong | 88, 92.5 | roof | 35 s | 18 s | the Bowl’s north stand | thrown down on to the pitch |
| Car guns | car | 16.5, 16.5 | street | 30 s | 28 s | the north-west corner of the ring |  |
| Oil | car | 127.5, 16.5 | street | 30 s | 26 s | the north-east corner |  |
| Car guns | car | 127.5, 127.5 | street | 30 s | 27 s | the south-east corner |  |
| Mines | car | 16.5, 127.5 | street | 30 s | 29 s | the south-west corner |  |
| Mines | car | 96, 80.5 | street | 30 s | 10 s | the forecourt of Boardwalk Gas | beside pumps that burn |
| Car guns | car | 50.5, 99 | street | 30 s | 14 s | inside the Shed, off the centre line |  |

## Parked cars

| At (x, y) | For |
|---|---|
| 38, 35 | Clockgate (for O1 and O3: Old Town has one street) |
| 47, 42 | Clockgate |
| 17.5, 30 | the ring, by Hill Yard (O2) |
| 116, 34.5 | Station Yard (G1) |
| 93.5, 38.5 | Exchange Street, by Stack Passage (G2) |
| 104, 70 | Market Street East, by the mews (G3) |
| 29, 88.5 | Crane Yard (D1) |
| 30, 124 | the ring, by Far Stacks (D2) |
| 38.5, 82 | Dock Road, by Bonded Yard (D3) |
| 80, 124 | the ring, by Low Beach (B1) |
| 112, 116 | Bowl Drive, by the Wheel (B2) |
| 108, 88 | Bowl Drive, by Diner Yard (B3) |
| 62, 19 | the ring, by North Steps (N) |
| 124, 64 | the ring, by East Quay (E) |
| 54, 124 | the ring, by South Stacks (S) |
| 19, 64 | the ring, by West Gate (W) |
| 99, 23 | the Stack, lower floor |
| 103, 23 | the Stack, lower floor |
| 99, 33 | the Stack, lower floor |
| 26, 102 | Crane Yard |
| 93, 81 | Boardwalk Gas |
| 86, 62 | the square, north-east |
| 57, 81 | the square, south-west |
| 44, 96 | inside the Shed |

## Buildings and structures

| Name | Quarter | From (x, y) | To (x, y) | Size | Storeys | Roof in play | Note |
|---|---|---|---|---|---|---|---|
| North Row west | Old Town | 20, 20 | 29, 26 | 10 x 7 | 2 | yes |  |
| North Row west | Old Town | 25, 27 | 29, 31 | 5 x 5 | 2 | yes |  |
| North Row | Old Town | 32, 20 | 51, 31 | 20 x 12 | 2 | yes |  |
| North Row east | Old Town | 54, 20 | 61, 31 | 8 x 12 | 2 | yes |  |
| Quay House | Old Town | 64, 20 | 66, 31 | 3 x 12 | 2 | yes |  |
| Hill Row | Old Town | 20, 33 | 29, 37 | 10 x 5 | 2 |  |  |
| Hill Row | Old Town | 20, 40 | 29, 44 | 10 x 5 | 2 |  |  |
| Gate House | Old Town | 32, 33 | 35, 37 | 4 x 5 | 2 |  |  |
| Gate House | Old Town | 32, 40 | 35, 44 | 4 x 5 | 2 |  |  |
| Clock Tower | Old Town | 42, 37 | 45, 40 | 4 x 4 | 7 |  | landmark |
| Mercer Row | Old Town | 54, 33 | 61, 37 | 8 x 5 | 2 | yes |  |
| Mercer Row | Old Town | 54, 40 | 61, 44 | 8 x 5 | 2 | yes |  |
| Lock House | Old Town | 64, 33 | 66, 37 | 3 x 5 | 2 |  |  |
| Lock House | Old Town | 64, 40 | 66, 44 | 3 x 5 | 2 |  |  |
| West Row | Old Town | 20, 46 | 29, 56 | 10 x 11 | 2 |  |  |
| Cooper's Block | Old Town | 32, 46 | 51, 56 | 20 x 11 | 2 |  |  |
| Lane End Row | Old Town | 54, 46 | 61, 56 | 8 x 11 | 2 | yes |  |
| Sluice House | Old Town | 64, 46 | 66, 56 | 3 x 11 | 2 |  |  |
| Tannery | Old Town | 25, 59 | 35, 69 | 11 x 11 | 2 |  |  |
| Tannery | Old Town | 20, 59 | 24, 63 | 5 x 5 | 2 |  |  |
| Guild Hall | Old Town | 38, 59 | 51, 69 | 14 x 11 | 3 |  |  |
| Toll House | Old Town | 54, 59 | 56, 69 | 3 x 11 | 1 |  |  |
| Glass Block | Glass Row | 80, 21 | 91, 35 | 12 x 15 | 4 |  |  |
| The Stack | Glass Row | 95, 21 | 108, 35 | 14 x 15 | 1 |  | car park: cars below, an open deck on top reached by a ramp and two stairs |
| Police Station | Glass Row | 113, 21 | 123, 31 | 11 x 11 | 2 |  |  |
| East Tower | Glass Row | 113, 36 | 123, 47 | 11 x 12 | 6 |  |  |
| Customs House | Glass Row | 113, 50 | 123, 56 | 11 x 7 | 3 |  |  |
| The Needle | Glass Row | 99, 44 | 104, 49 | 6 x 6 | 9 |  | landmark |
| Exchange Arcade | Glass Row | 87, 59 | 98, 69 | 12 x 11 | 3 |  |  |
| Exchange Arcade | Glass Row | 103, 59 | 108, 69 | 6 x 11 | 3 |  |  |
| Quay Offices | Glass Row | 113, 59 | 123, 63 | 11 x 5 | 3 |  |  |
| Quay Offices | Glass Row | 113, 64 | 118, 69 | 6 x 6 | 3 |  |  |
| Dockside Body Shop | Docklands | 20, 75 | 33, 84 | 14 x 10 | 1 |  | drive-through repair |
| Bonded Store | Docklands | 40, 75 | 50, 84 | 11 x 10 | 2 |  |  |
| Rope Store | Docklands | 53, 75 | 56, 84 | 4 x 10 | 2 |  |  |
| Crane | Docklands | 22, 90 | 23, 91 | 2 x 2 | 6 |  | landmark |
| Crane | Docklands | 22, 99 | 23, 100 | 2 x 2 | 6 |  | landmark |
| The Shed | Docklands | 40, 88 | 61, 103 | 22 x 16 | 3 |  | interior, driven through east to west |
| Containers (15 stacks) | Docklands | 24, 110 | 61, 121 | each 6 x 2 | 1 (two are 2) | middle row | three rows at y 110, 115 and 120; stacks start at x 24, 32, 40, 48, 56; lanes three wide between rows |
| Boardwalk Gas kiosk | Boardwalk | 88, 75 | 91, 78 | 4 x 4 | 1 |  |  |
| Diner | Boardwalk | 101, 75 | 108, 84 | 8 x 10 | 1 |  |  |
| Motel | Boardwalk | 113, 75 | 123, 84 | 11 x 10 | 2 |  |  |
| The Bowl | Boardwalk | 82, 91 | 101, 110 | 20 x 20 | 2 |  | stands round a pitch; four gates a car fits through |
| The Wheel | Boardwalk | 121, 113 | 121, 121 | 1 x 9 | 7 |  | landmark |

## Ways up and down

| From street cell (x, y) | To | Kind |
|---|---|---|
| 68, 22 | towpath at 69, 22 | stair |
| 74, 22 | towpath at 73, 22 | stair |
| 68, 34 | towpath at 69, 34 | stair |
| 74, 34 | towpath at 73, 34 | stair |
| 68, 50 | towpath at 69, 50 | stair |
| 74, 50 | towpath at 73, 50 | stair |
| 68, 56 | towpath at 69, 56 | stair |
| 74, 56 | towpath at 73, 56 | stair |
| 68, 63 | towpath at 69, 63 | stair |
| 74, 63 | towpath at 73, 63 | stair |
| 68, 78 | towpath at 69, 78 | stair |
| 74, 78 | towpath at 73, 78 | stair |
| 68, 87 | towpath at 69, 87 | stair |
| 74, 87 | towpath at 73, 87 | stair |
| 68, 104 | towpath at 69, 104 | stair |
| 74, 104 | towpath at 73, 104 | stair |
| 68, 118 | towpath at 69, 118 | stair |
| 74, 118 | towpath at 73, 118 | stair |
| 30, 26 | roof at 29, 26 | ladder |
| 53, 35 | roof at 54, 35 | stair |
| 62, 50 | roof at 61, 50 | ladder |
| 57, 57 | roof at 57, 56 | stair |
| 63, 22 | roof at 64, 22 | ladder |
| 23, 117 | roof at 24, 116 | ladder |
| 62, 117 | roof at 61, 116 | ladder |
| 45, 117 | roof at 45, 116 | stair |
| 94, 35 | roof at 95, 35 | stair |
| 109, 21 | roof at 108, 21 | stair |
| 109, 28 | roof at 108, 28 | car ramp |
| 84, 96 | roof at 83, 96 | stair |
| 99, 96 | roof at 100, 96 | stair |
| 84, 105 | roof at 83, 105 | stair |
| 99, 105 | roof at 100, 105 | stair |

## Planks between roofs

| From (x, y) | To (x, y) |
|---|---|
| 30, 25 | 31, 25 |
| 52, 25 | 53, 25 |
| 62, 25 | 63, 25 |
| 57, 32 | 57, 32 |
| 57, 38 | 57, 39 |
| 57, 45 | 57, 45 |
| 30, 115 | 31, 115 |
| 38, 115 | 39, 115 |
| 46, 115 | 47, 115 |
| 54, 115 | 55, 115 |

---

# Appendix B. Files

| File | What it is |
|---|---|
| `tools/levelplan.ts` | The plan as data, and the program that draws, walks and checks it |
| `docs/level/data/saltmarsh-plan.json` | The plan's sockets, buildings and ways up, for the block-out to read |
| `docs/level/data/saltmarsh-plan.txt` | The tool's report: land, pocket times, travel tables, checks |
| `docs/level/data/saltmarsh-plan-tables.md` | Appendix A, as written by the tool |
| `docs/level/data/saltmarsh-dm8.json` | Today's Saltmarsh measured: eight bots, deathmatch, four matches |
| `docs/level/data/saltmarsh-dm8-nodoor-nocops.json` | The same with the hospital rule and police off |
| `tools/levelstats.ts`, `tools/leveldraw.ts` | The measuring and drawing tools |
| `maps/saltmarsh.ts` | The present Saltmarsh |
| [METRICS.md](METRICS.md), [AUTHORING.md](AUTHORING.md) | The game's numbers, and how a map is built, both read from the code |
