# GTA2 (1999, PC) — Vehicles, Driving, Traffic and Pedestrian Behaviour

Source key and reliability (read first):

- **DD** = DMA Design's internal "GTA2 Game Design" document (cover date 1/9/98, © 1997-1999 Take 2, 85 pages, leaked/published 2022): https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf . Primary source, full of exact numbers, but it is a **pre-release design spec**. Several items demonstrably differ from the shipped game (prices, "approximately fifty" vehicles vs 69 shipped, hearses, combine harvester, etc.). Treat DD numbers as "designer intent", not verified shipped behaviour. Page numbers cited as DD p.N.
- **WikiGTA** (en.wikigta.org) = modding tutorials and character pages; describes the shipped game and its data files.
- **Project Cerbera** (projectcerbera.com/gta/2) = mapper/scripter tutorials by an experienced GTA2 modder; describes shipped-engine behaviour as observed through scripting.
- **Cyberly vehicle guide** = a player FAQ mirrored at cyberly.org; shipped-game observations (seats, crusher rewards, durability in rocket hits).
- **gta.wiki / Grand Theft Wiki** = fan wikis (shipped game).
- Items marked *(search snippet only)* were seen only in search-result excerpts because the page returned HTTP 403 to direct fetch (StrategyWiki, Grand Theft Wiki, NamuWiki, GameFAQs); lower confidence.

---

## 1. Full vehicle list, categories, gangs, relative performance, passengers, special vehicles

### Takeaway
The shipped game has 69 vehicles (plus 10 wreck models): roughly 10 sports cars, 19 standard cars, 12 trucks/vans, 7 public-transport units (bus, 2 taxis, 4 train car types), 9 government/emergency vehicles, 7 gang cars (one per gang) and 3 trailers. Per-vehicle numeric stats live in `nyc.gci`; public web pages give only qualitative rankings plus seat counts, crusher rewards and "rockets survived", so a full numeric stat table was not obtained.

### Cited Findings

**Counts and categories**
- 69 vehicles total, grouped as: Sports/Muscle (10): Aniston BD4, Benson, Furore GT, Hachura, Jefferson, Michelli Roadster, Rumbler, Stinger, Trance-AM, Wellard. Standard (19): A-Type, Arachnid, B-Type, Beamer, Big Bug, Bug, Eddy, Jagular XK, Maurice, Minx, Morton, Panto, Romero, Schmidt, Shark, Spritzer, Sports Limousine, Stretch Limousine, T-Rex. Trucks/Vans (12): Box Truck, G4 Bank Van, Garbage Truck, Hot Dog Van, Ice-Cream Van, Pickup, Tow Truck, Truck Cab, Truck Cab SX, TV Van, U-Jerk Truck, Van. Public service (7): Bus, Taxi, Taxi Xpress, Train (locomotive), Train FB (flatbed), Box Car, Train Cab (coach). Government/Emergency (9): Armed Land Roamer, Cop Car, Fire Truck, Land Roamer, Medicar, Pacifier, Special Agent Car, SWAT Van, Tank. Gang (7): Bulwark, Dementia, Karma Bus, Meteor, Miara, Pickup (gang variant), Z-Type. Trailers (3): Container, Tanker, Transporter. Misc (2): Dementia Limousine, GT-A1. — [gta.wiki Vehicles in GTA 2](https://gta.wiki/w/Vehicles_in_GTA_2)
- The design doc planned "approximately fifty" vehicles, most with palette remaps for colour variety, each with unique handling. — [DD p.23](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

**Gang ↔ vehicle mapping (default gang car)**
- Zaibatsu → Z-Type (VTYPE); Loonies → Dementia (ISETTA); Yakuza → Miara (MIURA); SRS Scientists → Meteor (turbo variant STRATOSB); Rednecks → Pickup (usually blue); Russian Mafia → Bulwark (BUICK); Hare Krishnas → Karma Bus (KRSNABUS). — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html); [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)
- Gangs by district (Zaibatsu in all three; Loonies and Yakuza Downtown; Rednecks and Scientists Residential; Russians and Krishnas Industrial) is implied by where each gang car is listed as spawning/crushable. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Design intent: gang vehicles "always contain weapons". — [DD p.27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

**Per-vehicle table (script code; seats as listed by the FAQ; district; crusher reward; notes)** — all from [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html), script codes cross-checked with [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)

| Vehicle (code) | Seats | Where | Crusher reward / notes |
|---|---|---|---|
| A-Type (RTYPE) | 5 | Parked only, Downtown | Fast Reload (DT) |
| Aniston BD4 (AMDB4) | 4 | Downtown | Get Out of Jail Free (DT) |
| Arachnid (SPIDER) | 4 | Res, Ind | Shotgun (Res), Machine gun (Ind); light — throws other cars but is damaged by fast crashes |
| Armed Land Roamer (GUNJEEP) | 4 | Res/Ind army chase; Wang Cars reward | Machine gun; always carries a jeep-mounted gun with 20 rounds |
| B-Type (STYPE) | 6 | All | Invulnerability (DT), Invisibility (Res, Ind) |
| Beamer (BMW) | 4 | Downtown | Flamethrower (DT) |
| Benson (MERC) | 4 | Residential | Electrofingers |
| Big Bug (SAMPLE) | 4 | All | Machine gun (DT), Armor (Res, Ind) |
| Box Truck (BOXTRUCK) | 11 | Industrial | Too heavy to crush; survives 1 rocket undamaged |
| Bug (BUG) | 4 | DT, Res | Machine gun |
| Bus (BUS) | 31 | All, near bus stops | Too heavy to crush |
| Cop Car (COPCAR) | 5 | All (police stations) | Cop Bribe (all districts); among the fastest cars |
| Dementia (ISETTA) | 2 | Loonies turf | Invisibility (DT) |
| Dementia Limousine (ISETLIMO) | 10 | One mission only | Too heavy to crush |
| Eddy (EDSEL) | 4 | Res, Ind | Machine gun; very durable (survives a rocket), decent speed |
| Fire Truck (FIRETRUK) | 2 | All; appears after large fires | Too heavy; usually water cannon, sometimes a flamethrower variant |
| Furore GT (ZCX5) | 2 | Residential | Fast Reload |
| G4 Bank Van (BANKVAN) | 10 | All | Too heavy; survives 2 rockets undamaged |
| GT-A1 (GT24640) | 4 | Multiplayer; the 8 hidden "Wang Cars" (Res) | — |
| Garbage Truck (GTRUCK) | 10 | Industrial | Too heavy |
| Hachura (STRIPETB) | 4 | Residential | Rocket launcher |
| Hot Dog Van (HOTDOG) | 3 | Res, Ind | Too heavy; nothing can be bought from it |
| Ice Cream Van (ICECREAM) | 3 | Downtown | Too heavy; horn plays a jingle |
| Jagular XK (XK120) | 2 | Industrial | Electrogun |
| Jefferson (JEFFREY) | 2 | Industrial | Get Out of Jail Free |
| Karma Bus (KRSNABUS) | 31 | Krishna turf | Too heavy; no special durability |
| Land Roamer (JEEP) | 3 | Res/Ind army chase | Invulnerability; unarmed |
| Maurice (MORRIS) | 4 | Res, Ind | Machine gun (Res), Health (Ind) |
| Medicar (MEDICAR) | 5 | All; appears after many deaths | Too heavy |
| Meteor (STRATOS / STRATOSB turbo) | 2 | Scientists turf | Invulnerability (Res); gang version has turbo |
| Miara (MIURA) | 2 | Yakuza turf | Rocket launcher (DT) |
| Michelli Roadster (T2000GT) | 2 | Downtown | Machine gun |
| Minx (DART) | 2 | DT, Ind | Electrofingers (DT), Flamethrower (Ind) |
| Morton (MORGAN) | 2 | Residential | Get Out of Jail Free |
| Pacifier (APC) | 13 | Res/Ind army chase | Too heavy; survives a rocket |
| Panto (FIAT) | 4 | Res, Ind | Grenades; one of the slowest cars |
| Pickup (PICKUP) | 2 | Parked (RV park) / Redneck turf | Health (Res) |
| Romero (ALFA) | 4 | DT, Ind | Armor (DT), Molotovs (Ind) |
| Rumbler (WBTWIN) | 2 | Industrial | Fast Reload |
| Bulwark (BUICK) | 5 | Russian turf | Shotgun (Ind); survives a rocket |
| Schmidt (MESSER) | 2 | DT, Res | Health (DT), Machine gun (Res) |
| Shark (GRAHAM) | 5 | DT, Ind | Molotovs (DT), Rocket launcher (Ind) |
| Special Agent Car (EDSELFBI) | 4 | Res/Ind at wanted level 5; Wang Cars reward | Respect; black Eddy variant, survives a rocket |
| Sports Limousine (LIMO2) | 10 | Industrial | Too heavy; survives a rocket |
| Spritzer (SPRITE) | 2 | Residential | Molotovs |
| Stinger (STINGRAY) | 2 | Industrial | Electrofingers |
| Stretch Limousine (LIMO) | 10 | Residential | Too heavy; survives a rocket |
| SWAT Van (SWATVAN) | 21 | All at wanted level 4 | Too heavy; survives a rocket |
| T-Rex (TBIRD) | 4 | Residential | Electrogun |
| Tank (TANK) | 4 | Roadblocks at wanted level 6, kill frenzies, Wang Cars reward | Too heavy; takes 4 rockets; immune to everything except rockets, molotovs and car bombs; always has 20 cannon rounds; roadblock tanks are locked |
| Taxi (TAXI) | 6 | Downtown | Double Damage; earns fares |
| Taxi Xpress (STYPECAB) | 6 | Res, Ind | Double Damage; faster than Taxi |
| Tow Truck (TOWTRUCK) | — | Multiplayer only | No towing function |
| Train | 32 | Stations, all districts | Cannot be jacked; can be ridden |
| Trance-AM (TRANCEAM) | 4 | Residential | Flamethrower |
| Truck Cab (TRUKCAB1) | 3 | DT, Ind (parked in Res) | Too heavy; couples to Tanker / Container / Transporter |
| Truck Cab SX (TRUKCAB2) | 3 | Residential | Same |
| TV Van (TVVAN) | 10 | All | Too heavy; roof antenna points at the district's church (save point) |
| U-Jerk Truck (VESPA) | 2 | All | Machine gun |
| Van (VAN) | 10 | All | Too heavy |
| Wellard (ALLARD) | 2 | Downtown | Respect |
| Z-Type (VTYPE) | 4 | Zaibatsu turf | Silenced machine gun (all districts) |

- Script-only models: MONSTER (Monster Bug), HOTDOG_D1–D4 dummies, WRECK0–WRECK9 wreckage (cannot be driven or occupied; destroying them with weapons crashes the game). Emergency-flagged models: GUNJEEP, COPCAR, FIRETRUK, JEEP, MEDICAR, APC, EDSELFBI, SWATVAN, TANK. Public-transport-flagged: BUS, TAXI, STYPECAB. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)
- 37 car remap colours (indices 0–36; -1 = model default) are available to scripts. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)

**Special vehicles**
- Normal weapons cannot be fired from inside vehicles; exceptions are special vehicles (fire engine, tank, etc.) and purchased car weapons. — [DD p.25](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Fire-truck water cannon is designed to knock back and stun peds and works on the same principle as the flamethrower; damage table gives "hit by water cannon: no health loss". — [DD p.34, p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Fire Truck normally carries a water cannon; some carry a flamethrower instead. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Law-enforcement escalation vehicles: Cop Car (levels 1–3), SWAT Van from wanted level 4, Special Agent Car (two agents, shotguns / silenced MGs) at level 5, army (Land Roamers, Pacifiers, Tanks) at level 6. — [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2)); [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Trailers: a Truck Cab can be spawned with TANKER, TRUKTRNS (car transporter flatbed) or TRUKCONT (container) attached; the Transporter can carry cars on top and matters mainly in crane missions. Setting the "trailer" slot to MINI_CAR makes a half-scale remote-control car. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles); [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- RC cars are just scaled-down normal vehicle sprites; they can carry any car weapon (bomb, mines), pass under other vehicles, but collide with peds, walls and other RC cars. — [DD p.25](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

### Inferences
- The FAQ "seats" numbers (Bus 31, Train 32, SWAT Van 21, Pacifier 13, Box Truck 11) look like internal passenger-capacity values rather than visible door counts; they roughly correspond to "driver + capacity". Use them as relative capacity tiers: 2 (sports), 4–6 (saloons), 10 (vans/limos), 13–31 (APC/SWAT/bus).
- "Rockets survived undamaged" is a usable coarse durability tier: normal cars 0, armoured/heavy (Eddy, Bulwark, limos, SWAT Van, Pacifier, Box Truck, Special Agent Car) 1, Bank Van 2, Tank ~3 (destroyed by the 4th).
- Crusher eligibility doubles as a mass class: every van/truck/bus/emergency heavy is "too heavy to crush".

### Gaps
- No complete per-vehicle numeric table (mass, thrust, max_speed, etc.) was obtained. Project Cerbera hosts a CSV of the original `nyc.gci` values (`nyc.gci.zip`, 13 kB, linked from https://projectcerbera.com/gta/2/tutorials/handling) — not downloaded here. Only the Romero's row is reproduced below.
- Grand Theft Wiki's full vehicle/crusher table and StrategyWiki's vehicle page returned 403; could not cross-check the crusher rewards above against a second source.
- Machine-gun ammo count for car-mounted guns not found.

---

## 2. Driving model and handling data (`nyc.gci`)

### Takeaway
Each vehicle is defined by ~20 floats in `data/nyc.gci`: mass, drive bias, mass bias, brake friction, turn-in, turn ratio, rear-end stability, handbrake slide, thrust, max speed, anti-strength (damage multiplier), skid threshold and three-gear multipliers/shift speeds. Cars are automatic 3-speed with unlimited fuel; AI traffic ignores these per-car values and uses a hard-coded, more agile simplified model.

### Cited Findings

**nyc.gci fields (with documented ranges and the Romero's stock values)** — [WikiGTA Physics Tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2))

| Field | Meaning (per tutorial) | Range | Romero |
|---|---|---|---|
| model | model ID | — | 0 |
| turbo | 0/1; adds extra thrust | 0–1 | 0 |
| value | price / worth | 0–999999 | 50 |
| mass | light → heavy | 1.000–35.824 | 16.500 |
| front drive bias | tutorial labels it "steering: middle → front" | 0–1 | 1.000 |
| front mass bias | share of weight at the front | 0–1 | 0.500 |
| brake friction | braking / speed of forward↔reverse switch | 0–4 | 1.750 |
| turn in | steering reaction speed | 0–1 | 0.145 |
| turn ratio | cornering: wide → sharp | 0.001–1 | 0.450 |
| rear end stability | unstable → stable | 0–4 | 1.250 |
| handbrake slide value | handbrake strength | 0–1 | 0.180 |
| thrust | engine force | 0–1 | 0.152 |
| max_speed | hard top-speed cap | 0–1 | 0.245 |
| anti strength | damage vulnerability (0 = invulnerable, 10 = very weak) | 0–10 | 1.000 |
| skid threshhold | lower = skid marks more often | 0–1 | 0.065 |
| gear1 multiplier | (tutorial: reverse/1st) | 0–1 | 0.550 |
| gear2 multiplier | 2nd-gear power | 0–1 | 0.680 |
| gear3 multiplier | 3rd-gear power | 0–1 | 1.000 |
| gear2 speed | speed at which 2nd engages | 0–0.6 | 0.107 |
| gear3 speed | speed at which 3rd engages | 0–0.6 | 0.165 |

- The tutorial's labels for the gear fields are internally inconsistent (it calls gear2 speed "reverse speed in 2nd gear"); treat the gear-speed fields as shift thresholds. Values are written with an `f` prefix and 3 decimals. — [WikiGTA Physics Tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2))
- All players in a multiplayer game must have identical `nyc.gci` files. — [WikiGTA Physics Tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2)) *(via search excerpt of the companion page)*

**How the fields interact (modder observations)** — [Project Cerbera Handling](https://projectcerbera.com/gta/2/tutorials/handling)
- One `nyc.gci` covers every car in every level.
- Each gear has its own acceleration curve, steep at first then flattening. Third-gear top speed is only reachable if the gear curves overlap; the Dementia sometimes never reaches 3rd because its overlap is tiny.
- Acceleration/top speed are governed by: Thrust (engine power), Turbo (extra power at high revs), per-gear multipliers (raise power and speed together), Rear Stability (higher values make the car slower), and `max_speed` (hard cap).
- Wheel positions and collision box (stored in the .sty sprite/car data, not the gci) also change handling: front wheels further forward → tighter turn and lower speed; rear wheels further back → wider turn and higher speed; a 1-pixel wheel move makes a measurable difference.
- AI drivers use a hard-coded basic mode that ignores each vehicle's handling and makes cars very agile; a shared global setting plus brake power influence it.
- The author states the physics are only partly understood.

**Design-document driving rules** — [DD pp.23–27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Automatic gears and unlimited fuel for all cars.
- Faster vehicles cannot take every corner at top speed: turning too fast for the surface makes the rear slide out. Skid marks vary by surface: black rubber on road, mud on grass, blood after running over peds.
- Holding brake + accelerator while stationary revs the engine and produces a wheelspin/burnout in powerful cars.
- Player steering auto-centres.
- Engine supports two-wheel and four-wheel drive. Design template per car: engine power (small/average/large), mass (light/average/heavy), drive (front/rear/all), engine position (front/mid/rear), shell strength (weak/average/strong), acceleration, top speed, reverse speed, braking, turning, grip (each 3 tiers), capacity. Rules: all front-wheel-drive cars have front engines; best handling = rear-wheel drive + rear engine.
- Turbo intended for at least one vehicle, kicking in once a good speed is reached (shipped: Meteor turbo variant).
- Brake lights on only when actually braking (not when coasting); in reverse they light when "forward" is pressed. Headlights are on for any car with engine running; stealing a parked, engine-off car adds a short ignition delay and sound.
- While airborne (off ramps/roofs) the player has no control; gravity/slowdown applies; sprite is scaled up to suggest height, and the shadow moves out and shrinks.

**Collisions** — [DD pp.11–12](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Walls are immovable: the car stops dead, bounces, or scrapes along (with sparks) depending on angle and speed.
- Other vehicles act as "movable walls": shunted according to relative mass and speed and what is behind them.
- Objects are either immovable (trees, bollards — treated as walls) or movable with an individual weight threshold (cones, bins, boxes, benches tumble; hydrants knocked off by fast cars spout water).
- Landing from a fall damages the car in proportion to height; landing on peds squashes them; landing on another vehicle or in water destroys the car.

### Inferences
- Romero is a mid-range saloon, so mass ≈16.5, thrust ≈0.15, max_speed ≈0.245, turn ratio 0.45 are reasonable "average car" baselines; the mass range tops out at ~35.8 (likely tank/train class).
- "front drive bias" most plausibly encodes FWD (1.0) ↔ RWD/mid (0.0) traction split despite the tutorial's "steering" label, matching the DD's front/rear/all drive taxonomy. Unconfirmed.
- Units of max_speed are internal (likely blocks per frame); no source converts them to mph/kph or blocks per second.

### Gaps
- Stock values for every car other than Romero (see CSV pointer in section 1 Gaps).
- No documented formula for acceleration, tyre friction, or handbrake behaviour; no real-unit speed conversions.
- No explicit documentation found on how handbrake turning differs between FWD and RWD cars in the shipped game.
- OpenGTA2 / other re-implementation source code was not consulted (time budget); it may contain a reverse-engineered physics model.

---

## 3. Vehicle damage, fire, explosions, water, crushing

### Takeaway
Design spec: each vehicle has a damage counter 0–32,000 (0 = perfect, 32,000 = explodes) scaled by a per-car strength multiplier; collisions add `200 × mass × speed × strength`, bullets add 2,000, fire 1,500/s. Damage is shown on five body regions, degrades performance and lights, then leads to fire and an explosion that kills occupants and damages anything nearby; water destroys any vehicle instantly.

### Cited Findings
- Vehicle damage value runs 0 → 32,000; at 32,000 the car explodes. Collision damage = 200 × vehicle mass × vehicle speed × vehicle strength. Strength 0 = invincible, 10 = extremely weak (matches the shipped `anti strength` 0–10 field). — [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf); [WikiGTA Physics Tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2))
- Other damage sources (each multiplied by strength): punch 0; each bullet / shotgun pellet-shot 2,000; on fire 1,500 per second; taser/electro weapon 3,000 per second; falling one block 10,000; falling onto another vehicle = total; centre of an explosion = total. — [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Implied arithmetic from that table for a strength-1.0 car: 16 bullets from pristine, ~21 s of burning, ~11 s of electro weapon, or a 4-block fall would destroy it. — derived from [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Visible damage zones: front-left, front-right, windscreen, rear-left, rear-right. Damage affects performance and engine audio; a damaged zone's head/brake light stops working; a damaged emergency vehicle's siren sounds warped; after crashes a horn may stick on. — [DD pp.24, 28](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Each vehicle type can carry its own "explosion" value setting blast size and duration (e.g. by material or cargo). — [DD p.24](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- A burning vehicle keeps taking damage without further hits until destroyed unless a fire truck extinguishes it; the explosion kills the driver and nearby pedestrians and damages nearby vehicles. — StrategyWiki GTA2 Vehicles *(search snippet only)*: https://strategywiki.org/wiki/Grand_Theft_Auto_2/Vehicles
- Being inside a car when it explodes is instant death for any character; being at the centre of an explosion removes all health. — [DD pp.29, 36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Water: peds sink and die on contact; vehicles "simply explode". Maps must never let anything walk into water — it is always one level below so things fall in. Two water types: channelled and static. — [DD p.7](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Destroying one train carriage destroys the entire train; trains never respawn within a session, and following trains stop or crash into the wreck. — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Shipped-game durability observations: Tank needs 4 rockets and ignores everything except rockets, molotovs and car bombs; Bank Van shrugs off 2 rockets; Eddy, Bulwark, limos, SWAT Van, Pacifier, Box Truck, Special Agent Car shrug off 1. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Wrecks: destroyed cars are replaced by wreck models (WRECK0–9) which cannot be driven or entered. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)
- Max Paynt respray fully repairs the car. Design-doc pricing idea was -10 points per 1% repaired; shipped is a flat $5,000. — [gta.wiki Garages](https://gta.wiki/w/Garages_in_GTA_2); [DD p.62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

### Inferences
- Chain explosions follow naturally from "centre of explosion = total damage" applied to neighbouring vehicles: any car inside the blast core detonates in turn. No source gives the blast radius or the delay between catching fire and exploding.
- Fire start threshold is not stated; with 1,500/s burn, a car that ignites at e.g. 75–90% damage would blow in roughly 2–5 seconds, consistent with the "get out now" window players remember — unverified.

### Gaps
- Exact damage threshold at which a car catches fire; exact fuse time; blast radius in blocks; falloff of explosion damage — no source found.
- Whether the shipped game retained the 32,000 / 2,000 / 1,500 constants is unverified (they are from the 1998 spec).
- Crusher damage/"being crushed" from the driver's perspective: no source describes what happens to an occupant.

---

## 4. Entering/exiting, carjacking, alarms, locks, doors, running people over, electrocution

### Takeaway
Any vehicle can be stolen through any door (the game picks the next free door if the driver's is blocked); the player can bail out of a moving car at a health cost; alarms are cosmetic. Collisions with peds are speed-tiered (nudge → knocked unconscious → squashed), heavy vehicles always squash, and train tracks electrocute.

### Cited Findings
- All doors of every vehicle are usable by player and NPCs; if the driver's door is blocked the character automatically uses the next most appropriate door; door opening is checked against buildings and certain objects. The player always becomes driver regardless of door used. — [DD pp.25, 29, 30](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Groups use all doors (four peds returning to a car use four doors); taxi passengers use rear doors. — [DD p.30](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Doors are never locked while a vehicle is moving; the player can exit at any time, including at speed — the faster, the more damage. Table value: exiting at double the "safe speed" costs 25 health (of 100). The player is never stunned. — [DD pp.26, 29, 36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Pulling a driver out adds 50 wanted points and scores 100 points; ejected drivers may fight back — shooting or trying to take the car back; better cars were meant to be harder to steal (driver less likely to stop, more aggressive). — [DD pp.25, 30, 43, 62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Law-enforcement vehicles were specified as un-stealable while occupants are alive. — [DD p.27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Alarms: level designers flag individual parked cars. Triggered when someone tries to steal the unoccupied car, an explosion occurs nearby, or it is hit hard; lights flash and a siren sounds; purely cosmetic; auto-off after 30 seconds. — [DD pp.24, 27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Shipped scripting confirms: `GIVE_CAR_ALARM` — alarm sounds if the car is stolen or shot. The alarm is temporary and does not attract cops or peds. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles); StrategyWiki *(search snippet only)*: https://strategywiki.org/wiki/Grand_Theft_Auto_2/Vehicles
- Lock states available to scripts: NO_LOCK, UNLOCKED, LOCKED (everyone incl. player), LOCKED_PERMANENTLY, LOCKOUT_THIEF_ONLY (default for script-created cars — NPC car thieves cannot take it), LOCKOUT_PLAYER. — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)
- Roadblock tanks are locked; the FAQ says repeatedly pressing Enter eventually gets in. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Vehicle-vs-ped tiers: very low speed → ped nudged / jumps aside; low–medium → thrown in the air, unconscious on landing; high speed → squashed. "High speed" should be reachable by nearly every car. Tanks, buses, trucks, fire trucks and trains squash at anything above very low speed. Any vehicle at any speed squashes an unconscious ped. Per-car-type flag decides "splat" vs "throw". — [DD pp.11, 25](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Damage table: hit by car at slow speed = 0 health lost; at high speed = all health. — [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Running over drivers/pedestrians can raise wanted level even with no cop watching. — StrategyWiki *(search snippet only)*: https://strategywiki.org/wiki/Grand_Theft_Auto_2/Vehicles
- Wanted points (600 points = one cop head): fire a weapon 20; kill a civilian 100; kill a cop 300; kill a gang member 50; pull someone from a car 50; shoot a vehicle 50; destroy a vehicle 100; bumping vehicles 0; scaring peds by driving on pavement 0. — [DD p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Train tracks are electrified: NPCs wandering onto them are seen being electrocuted; death takes roughly 1–2 seconds of contact and an on-screen "Shocking" message appears for the player. — NamuWiki GTA 2 *(search snippet only, machine-translated)*: https://en.namu.wiki/w/GTA%202
- Scoring recognises "on train tracks" as a distinct kill type: civilian 500, gang member 2,000, police 5,000 (versus 100 / 200 / 1,000 for vehicle kills). — [DD p.62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Track tiles are marked with the "field" tile type in the map. — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)

### Inferences
- Electrocution is implemented as a ground-surface property (the "field" type) rather than a train collision, so it can be reused for any hazardous floor.
- Because LOCKOUT_THIEF_ONLY is the default for mission cars, ambient car-thief peds will otherwise steal any car, including the player's parked one.

### Gaps
- Exact "safe speed" for bailing out, and enter/exit animation durations — not found.
- Whether cop cars are in practice stealable while occupied in the shipped game — not verified (DD says no).
- Proportion of parked cars that are alarmed/locked in the stock maps — not found.

---

## 5. Garages and car shops, crusher, cranes

### Takeaway
Five drive-in shop types exist with fixed prices: Max Paynt $5,000 (repair + clear wanted + recolour/plates), Red Army Surplus $5,000 (car bomb), Hell Oil $10,000 (10 oil slicks), Smith & Heston's $25,000 (car machine guns), Gold Mines $50,000 (10 mines; not in Downtown). Crushers convert light cars into weapon/power-up pickups by a per-model table; heavy vehicles are rejected.

### Cited Findings
- Prices/effects: Smith and Heston's $25,000 → vehicle machine guns; Gold Mines $50,000 → 10 mines dropped behind (Residential and Industrial only); Max Paynt $5,000 → repair + wanted level cleared; Hell Oil $10,000 → 10 oil slicks dumped behind; Red Army Surplus $5,000 → time-delayed car bomb armed with the fire key from inside. — [gta.wiki Garages in GTA 2](https://gta.wiki/w/Garages_in_GTA_2)
- Max Paynt colour depends on the garage: shops in/near gang turf paint in that gang's colour; if the car already has that colour only the plates change. Government, law-enforcement and gang vehicles cannot be resprayed; buses are exempt too; taxis get a plate change only. — [gta.wiki Garages in GTA 2](https://gta.wiki/w/Garages_in_GTA_2)
- Design intent: every spray shop has one associated colour applied to any remappable car; no response if entered on foot; only one car bomb per vehicle. Early draft costs differ from shipped: bomb 10,000, mine 2,000, oil slick 1,000, respray 5,000. — [DD pp.8–9, 62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Crusher pipeline: car parked under crane 1 → lifted into crusher → crushed → crane 2 moves the cube to conveyor 1 → passes an invisible scanner → vanishes into a building → reward emerges on conveyor 2 → if uncollected it rolls into a second building and is destroyed. — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2))
- Reward mapping is a script car-list with 19 slots, in order: S-Uzi machine gun, rocket launcher, electrogun, molotovs, grenades, shotgun, electro baton, flamethrower, silenced S-Uzi, health, armor, get-out-of-jail-free, cop bribe, invulnerability, double damage, fast reload, electrofingers, respect, invisibility. Weapons appear as 3 pickups of 5 ammo each; power-ups as a single pickup; any car not listed yields the machine gun. Only one list per level (all crushers in a level pay the same); max 10 cranes per level. — [WikiGTA Cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2))
- Actual stock per-car rewards: see the table in section 1 (e.g. Cop Car → Cop Bribe everywhere; Z-Type → silenced MG; B-Type → Invulnerability Downtown / Invisibility elsewhere; taxis → Double Damage; Wellard/Special Agent Car → Respect). Vans, trucks, buses, limos, emergency heavies and the tank are "too heavy to crush". — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- The Redneck crusher at the Mobile RV Park gives no reward. — Grand Theft Wiki Crusher *(search snippet only)*: https://www.grandtheftwiki.com/Crusher
- Cranes: pivoting, slightly extending arm; base is collidable, arm is not. Design scoring: delivering a car to a crane = 1,000 points, varying with vehicle and damage; a planned "Grand Theft Auto" bonus for delivering one of each car type to a crane; docks concept with a car-sized crate for pick-up/drop-off. — [DD pp.8, 9, 62, 63](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Wang Cars (Residential): 8 hidden GT-A1 cars; collecting all unlocks reward vehicles including Tank, Special Agent Car and Armed Land Roamer. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)

### Inferences
- The crusher is effectively a "car → weapon vending" economy: cheap common cars give basic guns, rare/gang/cop cars give rare power-ups, and the heavy class is excluded for balance.
- Shipped prices form a clear ladder (5k / 5k / 10k / 25k / 50k) scaled to late-game money multipliers.

### Gaps
- Selling/exporting cars at docks for cash in free play (as in GTA1) — no evidence it exists in shipped GTA2 outside missions; could not confirm either way.
- Car machine-gun ammo count; bomb timer length; oil-slick and mine effect radius/duration — not found.
- Which shop sits at which named location per district (only district location names were retrieved).

---

## 6. Public transport: trains, buses, taxis

### Takeaway
Trains run a scripted loop between station zones at four fixed speeds and can be ridden but (per the FAQ) not hijacked; buses stop at bus stops where peds queue; taxis can be driven for fares. All three hold passengers who score if killed.

### Cited Findings
- Train speeds by phase: 0.000 stopped at the stop point; 0.200 departing (stop → exit point); 0.400 cruising (exit → next entry point); 0.075 arriving (entry → stop point). These are in the same unit scale as car `max_speed` (Romero cap = 0.245). — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains); [WikiGTA Physics Tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2))
- Station layout conventions: platform = pavement tiles beside (not on) the track, typically 4–6 tiles long × 1 wide; stop point ~3–4 tiles past the platform start depending on train length; entry point ~10 blocks before, exit point ~10 blocks after. Zones named `trakRS`, `trakRSen`, `trakRSst`, `trakRSex` (R = route, S = station). — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- A train = locomotive + up to 9 carriages in any mix of passenger coach, freight flatbed and boxcar, defined per station with `SET_STATION_INFO`; trains keep a safe distance from each other (too many trains causes queuing); corners need a clear block around them; trains are invisible on slopes (engine glitch). — [Project Cerbera Trains](https://projectcerbera.com/gta/2/tutorials/trains)
- Trains hold 32, stop at stations in all three districts, cannot be jacked, and can be ridden around the city. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Design scoring listed "stealing train: 1,000" and kill frenzies for train drivers, i.e. drivable trains were considered in 1998. — [DD pp.62, 65](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf); contradicted for the shipped game by [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- Ped use of transit (design): stations get busier just before a train arrives; queues form at bus stops; peds hailing taxis stand at the kerb. — [DD p.30](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Buses appear near bus stops in every district, capacity 31; shipped game shows peds waiting at bus stops. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html); [gta.wiki Pedestrians](https://gta.wiki/w/Pedestrians)
- Taxis: Taxi (Downtown) and faster Taxi Xpress (Residential/Industrial), 6 seats; the player earns money carrying fares. Design rate: 1 point per second while carrying a passenger. — [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html); [DD p.62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Scoring for transit carnage (design): each passenger killed in a bus/train/taxi 100; blowing up a fully loaded bus 5,000; bus-queue bonus requires killing every queuer within a time limit of the first kill. — [DD pp.62–63](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Taxis and trucks (and police) are the vehicles that do NOT yield to a horn. — [DD p.27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

### Inferences
- Train cruise speed 0.400 is ~1.6× the Romero's top speed, i.e. trains outrun ordinary saloons between stations.
- The entry/stop/exit zone triple is a simple, reusable pattern for any rail or tram system.

### Gaps
- Station dwell time; how the player boards (door proximity vs. enter key) and whether the player can ride as a bus/taxi passenger — not documented in sources reached.
- Exact taxi fare amounts in the shipped game.
- Number of stations and lines per district.

---

## 7. Traffic AI

### Takeaway
Ambient ("dummy") cars follow lane/direction arrows painted on road tiles, obey lights, overtake, yield to sirens and horns, brake for peds, and can reverse out of jams; density and car "quality" are set per map zone, and emergency/police vehicles are spawned just off-screen on roads. AI uses simplified physics rather than the per-car handling data.

### Cited Findings
- Dummy-car behaviour list: overtake slower vehicles; turn at junctions using correct lanes; stop at red lights; steer round or stop for blocking vehicles; normally stop/swerve for peds in the road; try to clear the way for emergency vehicles with sirens on; react to horns (usually moving aside); reverse and make turns when needed. — [DD p.28](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Horn: most peds and vehicles move aside if possible, except law-enforcement vehicles, taxis and trucks. Siren: all peds and all vehicles move aside if possible. — [DD p.27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Per-zone control of car density and car "quality" (bad/medium/good); expensive cars more common in financial/wealthy zones; unpopular cars more common and more often parked; zones are editor-drawn rectangles that can also set ped density and gang ownership. — [DD pp.10, 23, 25, 26–27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Police cars spawn off-screen on roads only (never if the player stays on pavement-only routes), and when the player is on a road they spawn off-screen opposite to the road-arrow direction the player is travelling (i.e. coming toward/behind along the lane logic). — [DD p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Ambulances are created just off-screen when needed; one medic gets out and heals injured peds; fire engines arrive to put out car fires. — [DD p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Shipped game: Medicars arrive when peds are hurt and treat everyone except the player; Medicar "appears after many deaths", Fire Truck "after large fires". — [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2)); [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)
- NPC drivers themselves commit occasional crimes (running reds, hit-and-runs, joyriding) which police will pursue, so sirens are not always about the player. — [DD p.41](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- NPC carjackers drive recklessly: ramming cars, ignoring lights and pedestrians, and dumping wrecked cars mid-road to steal another. — [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))
- Scripts can suppress one car model at a time from ambient traffic (`SUPPRESS_THIS_CAR_MODEL`). — [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)
- AI cars use a hard-coded agile handling mode independent of nyc.gci; a global brake-power/traffic-speed setting can be tuned (one mod lowers brake power and raises traffic speed). — [Project Cerbera Handling](https://projectcerbera.com/gta/2/tutorials/handling)
- Scoring distinguishes peds killed "accidentally by dummy car" (200) and "accidentally by police" (500), confirming AI traffic and police can and do run people over. — [DD p.62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Panicking peds are designed to run into the road, get hit and cause pile-ups. — [DD p.30](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Dummy cars use bridges like any other road. — [DD p.7](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

### Inferences
- Traffic is a spawn-at-screen-edge / despawn-off-screen population keyed to zone density values rather than persistent simulated cars; only scripted and player-touched cars persist. (Consistent with "generated offscreen on roads" for police; not explicitly stated for civilians.)
- "Road rage" in GTA2 is expressed through ejected drivers attacking or re-stealing their car and through car-thief/joyrider peds, not through a dedicated angry-driver chase state.

### Gaps
- No source found for explicit "road rage" behaviour, for numeric car-density values per zone, for the maximum number of simultaneous traffic cars, or for spawn/despawn distances.
- Traffic-light cycle timings — not found.
- How long AI waits before reversing/abandoning a jam — not found.

---

## 8. Pedestrian AI

### Takeaway
Every ped is the same sprite with remaps, driven by an "occupation" (dummy, mugger, car thief, psycho, Elvis, gang member, cop tiers, medic/fireman, guard, etc.) plus threat-search and threat-reaction settings. Civilians have half the player's health, flee gunfire then return, form groups and queues, and are healed by medics; Elvis lines give a big bonus when wiped out quickly.

### Cited Findings

**Types / occupations (shipped script enums)** — [Project Cerbera Character AI](https://projectcerbera.com/gta/2/tutorials/character-ai)
- DUMMY (ordinary ped), REFUGEES, STAND_STILL_BLOKE; CRIMINAL, CARTHIEF, MUGGER (steals cash and runs), PSYCHO (kills at random), BANK_ROBBER; CRIMINAL_TYPE1 / CRIMINAL_TYPE2 (two factions that attack each other); ELVIS and ELVIS_LEADER; POLICE, SWAT, FBI, ARMY; FIREMAN and other emergency crew; DRIVER, TANK_DRIVER, ROAD_BLOCK_TANK_MAN; GUARD, GUARD_AGAINST_PLAYER; SPECIAL_GROUP_MEMBER; DRONE (mirrors player actions); gang-member types.

**Perception and reactions** — [Project Cerbera Character AI](https://projectcerbera.com/gta/2/tutorials/character-ai)
- Threat search modes: none; LINE_OF_SIGHT = 90° cone blocked by buildings but not by cars/objects; AREA = roughly 3 cells in every direction around the ped; each also in a "player only" variant.
- Threat reactions: none; REACT_AS_NORMAL (occupation default, e.g. guards attack); RUN_AWAY (flee, resume normal once far enough).
- Default ambient behaviour: any ped on screen when a gun is fired runs away, then returns.
- Flee-until-safe objective ends at about 6 blocks from the threat; GUARD_AREA covers roughly 3–6 blocks.
- Objectives include wander, wait, guard spot/area, kill on foot (punches if unarmed), kill by any means (will take a car if target is off-screen), flee, go to, enter car as driver/passenger, leave car, follow car (in car or on foot with offset), drive to area, destroy car/object; patrol points loop back and forth.

**Health and damage (design spec)** — [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Player, gang members and all police tiers: 100 health. Ordinary dummies: 50.
- Punch -10; pistol/shotgun/MG bullet -20; on fire -10/s; taser -10/s; water cannon 0; slow car hit 0; fast car hit = death; explosion centre = death; falling one block -25 (but the collisions section says 1 block = no damage, 2 blocks = 16%, 3+ = death — the doc contradicts itself, [DD p.12](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).
- Wounded peds may bleed and limp; peds walking over corpses leave bloody footprints briefly. — [DD p.29](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

**Ambient behaviours (design spec)** — [DD pp.29–30](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Each ped has independent intelligence, aggressiveness, morale, health, fatigue and shooting skill.
- Muggers pick a random victim, punch them and run; an aggressive victim may punch or shoot back.
- Some dummies drop coins when punched (10 points per coin for the first three punches; ~100 when punched to death — [DD p.63](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).
- Psychopaths run around shooting; this draws police.
- Car thieves/joyriders steal cars (including mission cars); some step into the road to stop a moving car and take it; peds with distant goals may steal a car to get there.
- Fear: peds identify threats (hostile gangs, the player, psychos) and flee; panic can send them into traffic.
- Peds scared by cars driving where they should not be (pavements, parks, precincts). — [DD p.23](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Groups: couples, families, "mini-gangs"; waiting in groups at lights before crossing; queues at bus stops, cinemas, ice-cream vans; parades/demonstrations.
- Route-finding uses paths, parks, alleys and bridges; peds enter and drive their own cars.
- Dummy peds do not collide with each other; player/mission/gang peds are slowed by ped collisions. — [DD p.12](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Ped density and type mix are per-zone (busy shopping streets vs. sparse gang areas); civilian density is deliberately lowered in gang turf. — [DD pp.29, 53](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

**Shipped-game descriptions** — [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))
- Pickpockets/muggers also target the player: no health damage, but money drains the longer they stay adjacent (never more than a few dollars); firing a gun scares them off.
- Car-jackers pull drivers out (including, per the page, disregarding the player) and drive recklessly, abandoning wrecks mid-road.
- Elvis look-alikes walk in a single-file line; killing the whole group at once triggers the "Elvis has left the building!" bonus.
- Medics arrive by Medicar, give first aid to wounded peds (never the player); revived peds run off at full health; medics try to retake a stolen Medicar.
- Cops carry pistols, patrol on foot and in cars, arrest by reaching the player and shoot if they cannot; SWAT (armoured, 4 per van) from level 4; FBI pairs with shotguns/silenced MGs at 5; soldiers with MGs at 6.
- Gang members walk and drive only within their turf; a gang that dislikes the player attacks with progressively heavier weapons; one that respects the player will defend them against pistol-armed attackers. Killing a member lowers that gang's respect and raises its rival's.
- Prisoners (Residential district prison) are unarmed, sometimes fight back, and killing them adds no wanted level.
- Carjackers wear green sweaters; muggers red with white sleeves; peds, gang members and cops occasionally brawl among themselves. — fan summary *(search snippet only)*: https://wikipedia.com/wiki/Claude_Speed
- "Stand in one place too long and you get mugged." — PC Gamer retrospective *(search snippet only)*: https://www.pcgamer.com/reinstall-grand-theft-auto-2

**Design-vs-shipped differences worth flagging**
- Design: Elvis bonus = 10,000 points for killing "Elvis"; also a planned "Sushi" bonus for a group of photographers killed within 2 seconds, a streaker, a "Terminator" ped. — [DD pp.62–63, 79](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf). Shipped Elvis is a line of impersonators that must all be killed quickly — [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2)).
- Design: medics do not heal gang members; dead (not injured) peds collected by a hearse. — [DD p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf). No hearse appears in the shipped vehicle list — [gta.wiki Vehicles](https://gta.wiki/w/Vehicles_in_GTA_2).
- Design: SWAT van carries 6 (2 front, 4 rear) with machine guns; shipped wiki says 4 with pistols. — [DD p.42](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf) vs [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2)).
- Kill scoring (design): civilian by weapon 200, by vehicle 100; gang member 500 / 200; police 2,000 / 1,000; drowning anyone 500; explosion 200; running a driver over with their own car = 7× the normal vehicle-kill score; multi-kill bonuses e.g. 20 kills with ≤0.5 s (15 game cycles) between each = 50,000. — [DD pp.62–63](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)

### Inferences
- "15 cycles (0.5 sec)" implies a 30 Hz game-logic tick in the design; useful for converting other per-frame values.
- A compact AI model reproduces the feel: occupation → default (search mode, reaction), with flee radius ≈ 6 blocks and awareness radius ≈ 3 blocks.
- Muggers and pickpockets are the same occupation (MUGGER) seen from victim-NPC vs. player perspective: punch NPCs, drain cash from the player.

### Gaps
- Size of an Elvis group, time window and shipped bonus amount — not confirmed by any fetched source.
- Ped spawn/despawn distances, max simultaneous ped count, and numeric zone densities — not found.
- How many peds a medic can revive, and whether fully dead peds are revivable — unclear.
- Whether the 50/100 health split and -20 per bullet shipped unchanged — unverified.
- Fireman on-foot behaviour beyond "fire engines put out car fires" — not documented.

---

## 9. Player on foot

### Takeaway
The on-foot player has 100 health in the design spec, can jump one-block gaps (but not fences), is never stunned, takes punch damage of 10, and dies instantly from water, fast vehicle impacts, explosion centres, long falls and electrified track. Being arrested costs weapons and a multiplier step but not lives or score.

### Cited Findings
- Player health 100 (same as gang members and police); punches deal 10; bullets 20; fire and taser 10/s; water cannon harmless. — [DD p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Falls: forward speed drops to zero while falling. One version of the table: 1 block = no damage, 2 blocks = 16%, 3+ blocks = death; the damage list instead says 1 block = 25 points. — [DD pp.12, 36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Jump key always works; the player can clear a one-block gap (e.g. rooftop to rooftop) but not fences; "jumping" at a truck makes the character crawl underneath. — [DD p.17](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- The player is never stunned (unlike NPCs, who can be knocked unconscious by cars). — [DD p.29](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Reasons to be on foot: reach ped-only areas (bollards, stairs, rooftops, stations), change vehicles, use most weapons (normal weapons cannot be fired from cars). — [DD pp.25, 29](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Wall collisions: head-on stops the ped; angled contact slides along the wall to avoid GTA1's "sticky walls". — [DD p.12](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Instant deaths: contact with water; fast vehicle impact; being inside an exploding car; centre of an explosion. — [DD pp.7, 29, 36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Electrified rail kills within ~1–2 seconds. — NamuWiki *(search snippet only)*: https://en.namu.wiki/w/GTA%202
- Arrest ("Busted"): lose all weapons and one multiplier step (unless holding Get Out of Jail Free), lose all power-ups; score, lives and gang respect unchanged; respawn at nearest off-screen police restart point. — [DD pp.41–42](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)
- Unarmed NPCs told to kill will punch; pistol-armed attackers are deterred if a friendly gang is nearby. — [Project Cerbera Character AI](https://projectcerbera.com/gta/2/tutorials/character-ai); [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))

### Inferences
- With 100 health and 20 per bullet, the player survives 4 bullets and dies on the 5th without armour; civilians (50) die on the 3rd.
- Being run over is binary by speed tier for NPCs; the player presumably follows the same "slow = nothing, fast = dead" rule.

### Gaps
- Walk/run speed in blocks per second, jump distance/height in pixels, punch range and rate — no numeric source found.
- Shipped-game health representation (HUD hearts), lives count, armour value, and "Wasted" respawn rules were not confirmed from a fetched source.
- Whether the shipped player can be knocked down by cars at low speed — not confirmed.
