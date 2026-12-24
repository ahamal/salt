# City life — people, vehicles and places

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The plan for people, vehicles and places, since built. Its last part says what was built.

Written 2026-12-07. The owner asked for three things, planned first and then built:

1. people of different kinds, with different personalities;
2. many more kinds of vehicle;
3. buildings that are something: a police station, hospitals, schools, a university and the rest.

This file lists every one of them, what it does, and where it goes. Part 6 is the build order.
Part 7 is filled in as the work is done: what was built, what was measured, what was left.

Low-poly throughout. The aim is that each thing can be told apart at a glance from above and
gives the place its feel; real art comes later.

Rules that hold for all of it:

- **No children.** There are schools and a school bus, and nobody under adult size in the game.
- **No real businesses, teams or people.** Places and institutions are generic ("General
  Hospital", "the University") or invented.
- **Everything is a rule in the simulation**, deterministic and testable, drawn by the renderer
  from data. Nothing is scripted per map except where a thing stands.

---

## 1. People

### 1.1 What a kind of person is

A table row (`PEOPLE` in `sim/defs.ts`): how they look, how they move, what they do when
trouble starts, and where they are found. A pedestrian carries its kind in `ai.role`.

**Looks** (all boxes): shirt colour, trouser colour, skin, and at most one hat and one thing
carried. Hats: cap, hard hat, sun hat, helmet, officer's cap. Carried: briefcase, backpack,
camera, tool box, surfboard, shopping bag, clipboard.

**Temper**, what they do when a shot is fired or somebody is hit near them:

| Temper | What happens |
|---|---|
| `flee` | Runs from the trouble (what everybody did until now) |
| `cower` | Drops to the ground and stays there until it is quiet |
| `gawk` | Backs off a little, then stands and watches; wanders toward wrecks and arrests |
| `report` | Runs, and if they saw who did it, that player's heat rises as it would for a second crime |
| `fight` | Armed. Shoots back at whoever attacked them or theirs; otherwise leaves you alone |
| `guard` | Armed and on duty at a place. Shoots at anyone who fires within sight of their post |
| `help` | Runs toward the hurt, not away: medics and firefighters |

**Habits**: walking pace; whether they stand in one place (a vendor, a guard), sit (benches,
the domino tables, sunbathers on the sand), jog (a steady run along a promenade), or go about
in twos and threes (tourists).

### 1.2 The kinds

| # | Kind | Looks | Pace | Temper | Found in |
|---|---|---|---|---|---|
| 1 | Local | Plain shirt and trousers, any colour | walk | flee | everywhere |
| 2 | Office worker | Dark suit, briefcase | brisk | report | Downtown, Brickell, Park West; Glass Row |
| 3 | Tourist | Loud shirt, shorts, camera, sun hat; in twos and threes | slow | gawk | Art Deco District, South Beach, Bayfront Park, Lincoln Road; Boardwalk |
| 4 | Beachgoer | Swimwear colours, bare legs, surfboard or towel | slow; many sit or lie on the sand | cower | Lummus Park and the sand, Key Biscayne beach |
| 5 | Jogger | Vest and shorts, headband | run | flee | Bayfront, Lummus Park, Venetian Causeway, South Pointe; the Commons |
| 6 | Old-timer | Hat, shirt in pale colours | slow; sit at the tables | cower | Domino Park, Calle Ocho, Little Havana; Old Town |
| 7 | Student | Backpack, bright top | walk | flee | the University, the School frontage, Wynwood |
| 8 | Shopper | Shopping bag | walk | flee | the Mall, Lincoln Road; Market Quarter |
| 9 | Dock worker | Hi-vis vest, hard hat | walk | flee | PortMiami, Allapattah; Docklands |
| 10 | Builder | Hi-vis vest, hard hat, tool box | walk; stands about | flee | the construction site |
| 11 | Mechanic | Overalls, cap | stands at work | flee | body shops, gas stations, the bus depot |
| 12 | Air crew | Dark uniform, cap | brisk | report | the Airport |
| 13 | Street vendor | Apron, stands by a cart | stands | cower | Calle Ocho, Lincoln Road, Bayfront; Market Quarter |
| 14 | Skater | Helmet, bright top | fast | flee | the skate park, Wynwood, South Pointe |
| 15 | Islander | White and pastel, sun hat | slow | report | Star Island, Venetian Islands, Fisher Island, Key Biscayne |
| 16 | Tough | Vest, bandana colours, pistol | walk; hangs about in twos | fight | Wynwood, Allapattah, the alleys of Little Havana; Docklands |
| 17 | Security guard | Grey uniform, cap, pistol | stands at a post | guard | the Bank, the port gate, the Mall, the dealership, the Museum |
| 18 | Beat officer | Police blue, cap, pistol | walk a beat | police (below) | round each police station, Downtown, the Art Deco District |
| 19 | Doctor / nurse | White or green, clipboard | walk | help | the Hospital frontage |
| 20 | Paramedic | Green, comes with an ambulance | run | help | wherever an ambulance is sent |
| 21 | Firefighter | Yellow and black, helmet; comes with a fire engine | run | help | wherever a fire engine is sent |
| 22 | Priest | Black, white collar | slow | cower | the Church |
| 23 | Lifeguard | Red shorts, at a stand | stands | help | the lifeguard stands |

**Beat officers** are ordinary police on foot who are simply there. They ignore a player with
no stars. If a crime happens in their sight (a shot, a hit pedestrian, a car taken from its
driver) that player gets the heat for it at once, and the officer comes for them on foot the way
a deployed officer does.

**Who is where** is a table of weights per district. A pedestrian's kind is drawn from the
weights of the district it is spawned in, so a street in Brickell and a street in Little Havana
fill with different people without any per-map script.

---

## 2. Vehicles

### 2.1 What is added

Sizes in blocks (length × width), speed in blocks a second at full throttle. "Mix" is where it
turns up in traffic or parked. "Does" is what makes it more than a different box.

| # | Vehicle | Size | Speed | Health | Mix | Does |
|---|---|---|---|---|---|---|
| 1 | SUV | 1.9 × 0.9 | 9.4 | 150 | Brickell, the islands, Coconut Grove | Heavier than a sedan: wins a shove |
| 2 | Convertible | 1.75 × 0.82 | 11.0 | 90 | Ocean Drive, the causeways | Open top: the driver can be shot like a bike's rider |
| 3 | Lowrider | 1.9 × 0.85 | 8.6 | 110 | Little Havana, Wynwood | Long and low, slides wide |
| 4 | Limousine | 2.9 × 0.85 | 8.4 | 170 | Star Island, hotels, Downtown | Long, slow to turn, tough |
| 5 | Scooter | 1.0 × 0.36 | 8.5 | 35 | Miami Beach, the University | A bike: nippy and fragile |
| 6 | Box truck | 2.4 × 1.0 | 7.4 | 190 | Wynwood, Allapattah, the port | A moving wall |
| 7 | Tanker | 2.9 × 1.0 | 6.6 | 200 | the port, gas stations, I-95 | Goes up with twice the blast and leaves the road burning |
| 8 | Garbage truck | 2.5 × 1.0 | 6.4 | 260 | every residential district, slowly | Very heavy: shoves anything aside |
| 9 | School bus | 3.0 × 1.0 | 6.6 | 240 | parked at the School and the University; one on the road | A yellow bus (no passengers) |
| 10 | Ice-cream van | 1.95 × 0.9 | 7.2 | 140 | Miami Beach, the parks | Its horn is a jingle that draws pedestrians to it |
| 11 | News van | 1.95 × 0.9 | 8.0 | 140 | Downtown; parked by the arena | While a player drives it, the leader shows on their map wherever they are |
| 12 | Armoured van | 2.1 × 0.95 | 6.8 | 320, bullets do a quarter | parked at the Bank; one on a round | Wrecked, it spills four pickups |
| 13 | Ambulance | 2.2 × 0.9 | 10.6 | 150 | parked at hospitals; sent to the hurt | Getting in heals 40, once per ambulance; siren |
| 14 | Fire engine | 2.9 × 1.0 | 8.6 | 260 | parked at fire stations; sent to fires | A water cannon aimed by the mouse: knocks people down, puts out fire |
| 15 | Gun truck | 1.85 × 0.85 | 8.8 | 120 | one at the port, one at the airport | A machine gun on the bed, aimed by the mouse, 200 rounds |
| 16 | Tow truck | 2.2 × 0.95 | 7.6 | 190 | body shops | Heavy; (no hook) |
| 17 | Forklift | 1.1 × 0.7 | 4.2 | 90 | the port, warehouses | Tiny and slow; its forks shove crates and containers' doors |
| 18 | Golf cart | 1.1 × 0.6 | 5.2 | 50 | the golf course, Fisher Island | Open like a bike: no protection |
| 19 | Police bike | 1.15 × 0.42 | 13.4 | 55 | a third of the police response at one and two stars | An officer on a motorbike: quick through traffic, thrown by a ram |
| 20 | Speedboat | 2.2 × 0.8 | 11.5 | 110 | marinas and jetties | Drives on water only; beaches if it meets land |
| 21 | Dinghy | 1.3 × 0.6 | 6.5 | 60 | marinas, the Stiltsville houses | Slow, turns tightly |

Already in the game and kept: compact, sedan, taxi, sports car, muscle car, pickup, van, bus,
truck, police car, SWAT van, tank, motorbike, bicycle, helicopter.

### 2.2 How they are told apart

Each gets its own shape in the renderer, built from boxes: the ambulance is white with a red
band and a light bar; the fire engine red with a ladder on its back and a cannon; the garbage
truck has a hopper; the tanker a round-topped tank; the ice-cream van a cone on its roof; the
news van a dish; the limousine is long with a row of windows; the convertible has no roof
and shows its driver; the forklift a mast and forks; the boats a pointed hull and a wake.

### 2.3 Traffic by district

Like people, traffic is drawn from weights per district, so the cars passing say where you are.

---

## 3. Places

### 3.1 What a place is

A building or yard with an identity. It is a stamp in `map/city.ts` that lays out the blocks,
and a zone of type `place` in the map with a `kind`, which is what the simulation and the
renderer read. Each has:

- **a shape and colour** of its own;
- **a sign on the roof** readable from above (a red cross, a shield, a flame, a book and so on);
- **what stands there**: its vehicles, its people, its pickups;
- **what it does**, where it does anything.

### 3.2 The kinds

| # | Place | Looks | Stands there | Does |
|---|---|---|---|---|
| 1 | Police station | Blue-banded block, walled yard, mast | Police cars and a police bike in the yard; beat officers; a helicopter pad | **Busted players come back here.** Armour and a shotgun in the yard. Taking a car from the yard is a crime seen |
| 2 | Hospital | White slab, red cross, covered bay | Ambulances in the bay; doctors and nurses | **Wasted players come back here.** A cross on the ground by the door heals 15 a second |
| 3 | Fire station | Red-doored engine house, hose tower | Fire engines; firefighters | Engines are sent from here to fires |
| 4 | School | Low L-shaped block, fenced yard with a court | A school bus; students at the gate (adults) | — |
| 5 | University | A quad between four halls, a clock tower, library steps | Scooters and bikes; students; a school bus | The tower is a climbable high point |
| 6 | Bank | Columns across a stone front | An armoured van; guards | The van sets out from here on its round |
| 7 | Courthouse | Wide steps, columns, a flat roof | Office workers; a guard | — |
| 8 | City Hall | A low block with a dome | Office workers | — |
| 9 | Museum | Steps up to a raised terrace, long hall | Tourists; a guard | A power-up on the terrace |
| 10 | Church | Nave, steeple, a walled cemetery beside it | A priest | The steeple is a high point; the cemetery is low cover |
| 11 | Gas station | A canopy on four posts over pumps, a kiosk | Fuel pumps (they explode), a mechanic, often a tanker | The best trap in town |
| 12 | Body shop | A shed with one wide door and a paint-striped roof | A tow truck; a mechanic | **Drive in: the car is repaired and resprayed, and if no police can see you, you lose your stars.** One use per 30 s |
| 13 | Car dealership | A glass-fronted showroom, cars on the forecourt | Sports cars, a convertible, an SUV; a guard | Break the glass to take them |
| 14 | Mall | A big low block with a car park and two entrances | Shoppers; a guard | Walk-through arcade under cover |
| 15 | Supermarket | A smaller version, on local streets | Shoppers | — |
| 16 | Diner | A small bright box with an awning | A few cars | — |
| 17 | Motel | Two storeys of rooms round a car court, outside stairs | Cars | Easy roof |
| 18 | Nightclub | A dark box with a bright front on the strip | A limousine; a queue | — |
| 19 | Cinema | A tall blank box with a canopy | — | — |
| 20 | Construction site | A frame of open floors, a crane, a hoarding fence | Builders; a forklift | Floors of grating to climb and fall through |
| 21 | Power substation | Fenced yard of transformer blocks | — | Fuel barrels among the gear: it goes up |
| 22 | Bus depot | A long open shed and a yard | Buses, a school bus; a mechanic | — |
| 23 | Skate park | Banks and ramps in a walled bowl | Skaters | Small jumps for bikes |
| 24 | Golf course | Lawns, sand traps, a flag | Golf carts | — |
| 25 | Water tower | A tank on legs | — | A landmark |
| 26 | Beach bar | A thatched roof on posts on the sand | A vendor | Cover on the open beach |
| 27 | Basketball and tennis courts | Painted ground in parks and yards | — | — |
| 28 | Marina office | A small hut at the head of the jetties | Boats | Where boats are found |

### 3.3 Where: Miami

Coordinates are block rectangles (x0, y0)–(x1, y1) in `maps/miami.ts`. Each sits in a block
between named streets, clear of what is already hand-built there.

| Place | Neighbourhood | Rectangle | Between |
|---|---|---|---|
| Police Headquarters | Downtown | 71,78 – 82,85 | Flagler Street and the river, Miami Avenue to Biscayne |
| Police station (Beach) | South of Fifth | 162,64 – 164,70 | Collins Avenue and Ocean Drive, just south of 5th |
| Police station (Grove) | Coconut Grove | 11,155 – 18,160 | Grand Avenue, Le Jeune Road |
| General Hospital | Allapattah | 34,64 – 50,70 | the Dolphin and Flagler, west of I-95 |
| Bayshore Hospital | Coconut Grove | 71,139 – 82,150 | Rickenbacker and Grand, Miami Avenue to Bayshore |
| Fire Station 1 | Brickell | 59,104 – 66,110 | Calle Ocho and Coral Way, by I-95 |
| Fire Station 2 | Wynwood | 71,26 – 74,34 | 15th and 29th Streets, Miami Avenue to 2nd |
| School | The Roads | 34,122 – 41,134 | Coral Way and Rickenbacker, 27th to 17th Avenue |
| the University | The Roads | 11,122 – 26,134 | Coral Way and Rickenbacker, Le Jeune to 27th |
| Bank | Downtown | 71,64 – 75,70 | the Dolphin and Flagler, Miami Avenue to 2nd |
| Courthouse | Downtown | 59,78 – 66,84 | Flagler and the river, I-95 to Miami Avenue |
| City Hall | Coconut Grove | 71,155 – 82,160 | Grand Avenue, Miami Avenue to Bayshore |
| Museum | Park West | 79,43 – 82,56 | 29th Street and the Dolphin, 2nd Avenue to Biscayne |
| Church and cemetery | Little Havana | 11,89 – 26,97 | the river and Calle Ocho, Le Jeune to 27th |
| Gas station | Little Havana | 45,103 – 50,108 | Calle Ocho, 17th Avenue to I-95 |
| Gas station | Wynwood | 71,14 – 74,20 | 36th and 15th Streets |
| Gas station | Coconut Grove | 34,155 – 40,160 | Grand Avenue, 27th to 17th |
| Body shop | Allapattah | 11,64 – 18,70 | the Dolphin and Flagler, Le Jeune to 27th |
| Body shop | Coconut Grove | 45,139 – 50,146 | Rickenbacker and Grand, 17th Avenue to I-95 |
| Car dealership | Brickell | 71,103 – 82,108 | Calle Ocho, Miami Avenue to Brickell Avenue |
| Mall | The Roads | 59,122 – 66,134 | Coral Way and Rickenbacker, I-95 to Miami Avenue |
| Construction site | Brickell | 71,110 – 82,114 | north of Coral Way |
| Power substation | Allapattah | 20,64 – 26,70 | the Dolphin and Flagler |
| Bus depot | Allapattah | 34,78 – 50,82 | Flagler and the river |
| Motel | Little Havana | 45,110 – 50,114 | north of Coral Way |
| Skate park | Virginia Key | 113,140 – 121,145 | south of the causeway |
| Golf course | Key Biscayne | the park south of the roundabout | carts by the ring |
| Water tower | Wynwood | 79,26 – 81,28 | — |
| Beach bars | Miami Beach | two on the sand, at y 36 and y 66 | — |
| Courts | the University, the School, South Pointe | inside their yards | — |
| Nightclubs, diners, supermarkets, cinemas | Art Deco District; Little Havana; The Roads; South Beach | by rule: one lot in every so many | — |

### 3.4 Where: Saltmarsh

The first city gets the places that do something, so its matches use the same rules.

| Place | District |
|---|---|
| Police station | Glass Row |
| Hospital | Old Town |
| Fire station | Docklands |
| Body shop | Docklands |
| Gas station | Boardwalk |

---

## 4. What the places make the game do

| Rule | Detail |
|---|---|
| Wasted | You come back at the door of the hospital that is nearest, unless an enemy is within 14 blocks of it, in which case the next one, or failing that the old rule |
| Busted | The same, at a police station |
| Hospital cross | Standing on it heals 15 a second, up to full |
| Ambulance | Getting in heals 40, once per ambulance. One is sent from the nearest hospital to where a player died or three pedestrians have fallen; two paramedics get out, kneel at a body for two seconds, and it gets up. Players are not revived |
| Fire engine | One is sent from the nearest fire station to a burning car or a fire on the ground within reach of a player. It stops short and plays its cannon on the fire; a burning car put out keeps a sliver of health |
| Body shop | Drive in under 3 blocks a second: full repair and a new colour. Stars are cleared only if no officer or police car within 12 blocks has a clear line to you. 30 s before it works again |
| Gas pumps | Fuel props under the canopy: a hard knock or a shot sets them off, and they set each other off |
| Showroom | The cars are real and locked behind glass, which a car or a shot breaks |
| Armoured van | Leaves the bank on a fixed round. Hitting it is a crime; wrecked, it drops armour, a power-up and two weapons |
| Ice-cream jingle | While the horn is held, pedestrians within 12 blocks who are not afraid walk toward the van |
| News van | Driving it puts the leading player on your map |
| Guards and toughs | Shoot back; a guard also fires on anyone who shoots within sight of the post |
| Witnesses | A `report` pedestrian who sees a crime adds a third again to the heat for it |

---

## 5. What is not in this round

- Boats need water to be drivable ground for one kind of vehicle. They are last in the build
  order and are built only if everything before them is finished and solid.
- Trains, the police ladder beyond three stars, the crusher, the tow hook and passengers are in
  `docs/archive/VEHICLES.md` and are not part of this round.
- Night, weather and interiors.

---

## 6. Build order

Each step ends with the suites passing, a soak on both maps, and a commit.

1. **Places, the look**: the `place` zone, roof signs, the stamps, and every place in 3.3 on Miami.
2. **Places, the rules**: respawn at hospital and station, the hospital cross, the body shop,
   gas pumps, the showroom, what is parked where.
3. **Vehicles**: the table, the shapes, district traffic, and what each does (open tops, the
   tanker's blast, armour and spilled pickups, the jingle, the news van, the gun truck's gun,
   the fire engine's cannon, the ambulance's heal, the police bike).
4. **People**: the table, the looks, tempers and habits, district mixes, guards, toughs, beat
   officers, the staff of each place.
5. **Dispatch**: ambulances with paramedics, fire engines with firefighters.
6. **Saltmarsh**: the five places in 3.4.
7. **Boats**, if 1 to 6 are done.

Tests added along the way: `placetest` grows a check that every place in 3.3 exists and is
reachable; a new `lifetest` covers respawn, heal, respray, each temper, the dispatches and each
vehicle's special rule.

---

## 7. As built

All seven steps are built, tested and pushed.

| Step | What landed |
|---|---|
| 1. Places, the look | 32 places on Miami, each a stamp from `src/map/places.ts`, with roof signs |
| 2. Places, the rules | Respawn at hospital or station, the healing cross, the body shop |
| 3. Vehicles | 21 new vehicles, traffic and parked cars by district, their special rules |
| Billboards | 13 on Miami, on posts by the big roads and on roofs, with invented adverts (asked for mid-way; not in the plan above) |
| 4. People | The 23 kinds in `PEOPLE` (`src/sim/defs.ts`), mixed by district (`PEOPLE_MIX`), staff by place (`STAFF`), tempers, pairs, beat officers |
| 5. Dispatch | Ambulance with two paramedics who revive pedestrians; fire engine that hoses fires out |
| 6. Saltmarsh | Police (Glass Row), infirmary (Old Town), fire station and body shop (Docklands), gas (Boardwalk) |
| 7. Boats | Speedboats and dinghies moored on both maps; they float, anything else sinks |

Where the build differs from the plan:

- Fire Station 1 is at 59,103 – 66,109, Fire Station 2 at 71,25 – 74,33, the skate park at 115,140 – 123,144.
- The news van shows the police on your minimap, not the leading player.
- A `report` pedestrian adds 6 heat per call (about four callers make one star), not a third of the crime's heat.
- An ambulance is sent to any pedestrian who is down near a player, not after three. Bodies of
  city people lie for 22 s so there is time to reach them. Doctors, firefighters and lifeguards
  at their posts also revive anybody down within 11 blocks.
- Service vehicles start by the hospital or fire station only when that is the shortest drive;
  otherwise from a lane a few streets off. One ambulance and one fire engine at a time.
- Two extra place zones on Miami hold people: Lummus Park Beach (sunbathers on towels, a
  lifeguard) and Domino Park (old-timers at the tables).
- Boats: you hop in from the jetty above, and get out only where dry ground is within reach.
  Road bridges and causeways sit on the water, so each stretch of water is its own basin.
  Police shoot at somebody in a boat; bots do not use boats.
- Saltmarsh's district fill changed round the new places, so its tank and sports car are now
  put on clear ground found near their old spots.

Not built: gas pumps that chain, the armoured van's round from the bank, the showroom glass
rule as a tested rule, firefighters getting out of the engine, children (by decision).

Measured at the end (8 bots, 4 seeds, 5 minutes): Saltmarsh a death every 6.3 s, 0.30 ms a
tick; Miami every 7.3 s, 0.34 ms a tick (budget 0.5). Over four minutes on Miami with 6 bots:
3 to 5 ambulances, 4 to 6 fire engines, 4 to 8 people revived.

Tests: `lifetest` (places, vehicles, boats) and `peopletest` (kinds by district, each temper,
staff, beat officers, ambulance, fire engine; run it with `saltmarsh` for that map).

