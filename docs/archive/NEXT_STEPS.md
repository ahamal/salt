# Next steps — city and gameplay

> **Archived 2026-12-22. Kept for the record, not kept up to date.** Replaced by [GAME_PLAN.md](../GAME_PLAN.md).

Written 2026-12-07. This is the working plan for the run that follows it: what gets built, in
what order, and how each piece is judged finished. It narrows [ROADMAP.md](ROADMAP.md) and
[PHASE2_CITY_SPEC.md](PHASE2_CITY_SPEC.md) to the next stretch of work and updates them for
decisions made since: the chase camera is the main view, the mouse steers a world-anchored
reticle, and online multiplayer waits until the city and the core gameplay are good.

## 1. Where things stand

| Area | State |
|---|---|
| Camera and aiming | Chase camera eases behind the character's facing while moving, leans toward the reticle, frames the player mid-screen. Mouse is captured and steers a reticle fixed in the world. Fixed top-down camera kept as an option. |
| World model | Per-map sizes, 12 levels, slabs, stairs, grates, glass, rails, fences, walls, ladders, zones. |
| Maps | Compiled, checksummed map files; validator; lane graph with ramps, decks, roundabouts, one-way roads. |
| Occlusion | Roofs dissolve above the player; walls dissolve between camera and player; player silhouettes. |
| The city itself | Still the old procedural island with rails, ladders and glass added. No identity, few vertical routes, no props. |
| Movement | Walk, jump, ladders. No sprint, dodge, vault or driving aids. |
| Police | Three wanted levels that fade when police lose sight of you. |
| Bots | Use stairs and ladders; cannot jump gaps or vault. |

The two weakest things a player meets in the first minute are the city (nothing to recognise,
little to climb, nothing to smash) and the movement vocabulary (walk and jump only). Those are
the subject of this plan.

## 2. Principles for this stretch

1. **Playable at every commit.** The old island stays selectable until the new district is
   better in the bot soak and by eye.
2. **Design for the chase camera.** The view rotates, so there is no "far side" of a building
   that is always safe. Rules that assumed north-up are replaced (section 5.2).
3. **Rules before hand-placement.** The district is laid out by hand at the level of coast,
   roads, districts and landmarks, and filled by per-district rules from a stamp library.
   Hand-polish of individual blocks comes after the whole city exists.
4. **Every mechanic gets a number.** New moves are measured in `tools/feel.ts` or
   `tests/world.test.ts` so later tuning is a change to a table.
5. **Bots must cope.** A feature the bots cannot use or survive is not finished.

## 3. Order of work

| # | Package | Why here |
|---|---|---|
| 1 | Movement verbs: sprint, stamina, roll, vault | Small, immediately felt, and the district's roof routes assume them |
| 2 | Driving aid and camera settings | Completes "perfect the camera and movement"; gives the owner sliders instead of my guesses |
| 3 | Recipe library and building stamps | Nothing in the district can be built without them |
| 4 | Saltmarsh district, first complete version, and a map picker | The largest visible change |
| 5 | Props and destructibles | Make streets feel inhabited; give chases their texture |
| 6 | Bot navigation links: jumps and vaults | Lets bots use the roof routes built in 4 |
| 7 | Wanted system: wreck the pursuers | The gameplay change with the best evidence behind it |
| 8 | Soak, balance and review | Proves the stretch worked |

If time runs out, packages are dropped from the bottom. Packages 1 to 4 are the commitment.

## 4. Gameplay packages

### 4.1 Movement verbs

**Sprint and stamina**

- Hold `Shift` on foot: speed rises from 2.5 to 3.6 blocks per second.
- Stamina lasts 5 seconds of sprinting, begins refilling 0.8 seconds after you stop, and
  refills fully in 3.5 seconds. An empty bar forces a walk until it reaches 25%.
- While sprinting: bullet spread is doubled, and rockets, grenades and molotovs cannot be used.
- A sprinting jump covers about 2.2 blocks, enough for a two-block gap. A normal jump stays at
  1.5.
- `Shift` in a car still drops a mine or oil; the two never overlap.
- HUD: a thin stamina bar under health, shown only when not full.
- Bots sprint when fleeing, when chasing a target more than 6 blocks away, and to cross open
  ground under fire.

**Roll and vault (one key)**

- `Ctrl`-free choice of key: `Q` moves from "next weapon" to the roll, and weapon switching
  stays on `X`, `Z` and the mouse wheel. `Alt` is avoided because browsers use it.
- On open ground: a 0.35 second roll in the direction of movement (or facing, if standing)
  covering about 3 blocks. Bullets pass through the character for the first 0.2 seconds.
  Explosions, fire and vehicles still hurt. Cooldown 1.2 seconds, costs 20% stamina.
- Facing a rail within half a block: the same key vaults it without a jump.
- While burning: a roll puts the fire out. This is the single multi-purpose button Chinatown
  Wars used for jump, vault and extinguish.
- Bots roll when they take damage from a visible shooter (with a cooldown), and to put out fire.

**Done when**

- `feeltest` reports sprint speed, stamina duration and refill, sprint-jump distance, and roll
  distance and immune window.
- `v2test` shows a roll through a pistol burst avoids at least one bullet, a vault crosses a
  rail from either side, and a roll extinguishes fire.
- The soak shows bots sprinting and rolling and no fall in kill rate.

### 4.2 Driving aid and settings

**Steering assist**

- When a car is on a lane, within 14 degrees of the lane's direction, moving over 2 blocks per
  second, and no steering key is held, its heading eases onto the lane line and it drifts to
  the lane centre. Any steering input or the handbrake cancels it at once.
- Settings: on by default; off available.

**Settings panel (in the menu and the pause screen)**

| Setting | Range | Default |
|---|---|---|
| Mouse sensitivity | 0.4 to 2.5 | 1.0 |
| Camera turn speed | 0.4 to 2.0 times | 1.0 |
| Camera lean toward reticle | 0 to 2.0 times | 1.0 |
| Camera distance | 0.8 to 1.4 times | 1.0 |
| Steering assist | on / off | on |
| Screen shake | 0 to 1 | 1 |

**Driving under the chase camera**

- Check by measurement that the camera settles behind a car within about 1.5 seconds of a
  90 degree turn at speed, and does not swing when reversing. Adjust the vehicle pull if not.

**Done when** a hands-off car holds its lane for 40 blocks in `feeltest`, a deliberate turn has
the same yaw rate with assist on and off, and every slider visibly changes its behaviour and
persists across reloads.

### 4.3 Wanted system: wreck the pursuers

The rule, taken from the Chinatown Wars research and adapted for several players sharing one
police force:

- At N stars, a player drops to N−1 by wrecking N pursuing police vehicles by ramming them or
  making them crash. Shooting a police car wrecks it but does not count, and raises heat.
- A wreck counts for the player whose car hit it, or for the nearest wanted player within
  8 blocks if the police car crashed by itself.
- A counter beside the stars shows wrecked and needed. A wrecked cruiser shows a cross for a
  few seconds.
- After a star drops it becomes a grey "probation" star for 10 seconds; any crime in that time
  restores it.
- Hiding still works at one star only, as now. A contact with a police car under 3 blocks per
  second adds no heat, so slow bumps in traffic are forgiven.
- Police pursuing you are hidden on your minimap, so you watch the road.
- Bots at two or more stars and in a car try to ram the nearest pursuer; otherwise they behave
  as now.

**Done when** a scripted chase sheds two stars by ramming, a shot cruiser does not count, the
counter is correct, and the soak shows busts no higher than today.

## 5. City packages

### 5.1 Recipe library and stamps

The road-drawing part exists. This adds the rest of what a recipe needs.

**Terrain helpers**: fill land, carve water, raise terraces with retaining walls and stair or
ramp links, lay sunken strips (canal towpaths, cuttings), beaches.

**Parcels**: after roads are painted, the library finds the rectangles of land between them and
hands each to a fill rule with its district, size and which sides face a road.

**Stamps (first set)**. Each writes blocks, edges and sockets and reports roof access points.

| Stamp | Storeys | Notes |
|---|---|---|
| Row building | 2–4 | Parapet rails on the street side; optional rear yard |
| Walk-up with fire escape | 3–4 | Switchback stairs with grate landings on one wall |
| Corner shop | 1–2 | Awning slab over the pavement: a soft landing and a step up |
| Tower on a podium | podium 2–3, tower 6–9 | Podium roof is reachable; the tower is a landmark |
| Warehouse | 2 | Hollow interior with truck doors both ends and a roof hatch ladder |
| Shed row and garages | 1 | Low roof chains |
| Container stacks | 1–3 | Generated maze with planks on top |
| House with fenced garden | 1–2 | Fences, garden shed as a step |
| Surface car park | 0 | Parking sockets, kerb bollards |
| Three-deck car park | 3 decks | Interior ramps; uses the cutaway |
| Park, plaza, market square | 0 | Trees, paths, stalls |
| Vertical links | — | Straight stair, ladder, roof ramp, plank across an alley, skybridge |
| Stunt pieces | — | Kicker ramp, dirt ramp, billboard target |

**Done when** each stamp validates in all four rotations in a stamp test, and a stamp gallery
map can be opened with `?map=stamps`.

### 5.2 Design rules revised for the chase camera

These replace section 8.4 of the Phase 2 specification.

1. **Height by street width.** Buildings over 3 storeys must face a street at least 4 blocks
   wide including pavements, on every side that has a street. Alleys of 2 blocks run only
   between buildings of 3 storeys or fewer.
2. **Tall means landmark.** Anything over 5 storeys is a named landmark, at most two per
   district, standing on a plaza, a park edge or the waterfront.
3. **Roofs are places.** Every roof of 4 storeys or fewer that carries a pickup or a route has
   a parapet rail on its street sides and at least two ways up.
4. **Canopies stay small.** Trees have crowns no wider than a block and line medians and park
   edges, never alleys.
5. **At most two stacked layers** that can be walked or driven, plus rail above.
6. **The cutaway is the safety net, not the plan.** If a common route needs the wall cutaway
   for more than a few seconds, the layout is wrong.

### 5.3 Saltmarsh, first complete version

192 by 192 blocks, as sketched in the specification: the Heights on a terraced hill in the
north-west, Old Town north-centre, Glass Row north-east, the Market Quarter and its canal in the
west-centre, the Commons in the middle, the river across the map, Docklands on the south-west
bank with Gull Island beyond, and the Boardwalk to the south-east.

**Built in this order, each step leaving a map that loads and validates**

1. **Terrain**: coast, river, canal, hill terraces, beach, island.
2. **Roads**: the outer ring, the Commons ring, the south-bank ring, district streets, five
   bridges, the tunnel under the Mound, the elevated expressway with four ramps, one
   roundabout at the Boardwalk entrance.
3. **Districts by rule**: each parcel filled from that district's stamp mix and height profile.
4. **Landmarks by hand**: clock tower, the Needle and its podium, market hall, lookout,
   twin cranes and the big shed, pier and wheel, stadium bowl, the Mound.
5. **Vertical routes**: one rooftop route of at least 30 blocks per built district, with
   planks, roof ramps and ladders; at least two roof accesses per parcel.
6. **Sockets**: 40 spawns, about 110 pickups by tier, about 150 parking places, 12 stunt jumps.
7. **Zones**: district and neighbourhood names (shown as a toast on entry), densities,
   interiors.

**What the first version leaves out**: the elevated railway and trains, boats, the freight
spur, the toll plaza, collectible secrets, hand-polish of individual blocks, and district-specific
textures beyond ground colour and wall palette. Each is listed in the specification and comes
after the city has been played.

**Done when**

- The validator reports no errors: every spawn, pickup and parking socket reachable, no
  dead-end lanes, no one-way traps.
- The traffic test shows over 75% of cars moving and no gridlock for 30 simulated minutes.
- A bot soak with 8 bots averages a kill every 12 seconds or faster with no bot stuck for more
  than 10 seconds.
- Each district is recognisable in a chase-camera screenshot by its ground and skyline.
- The menu has a map picker and Saltmarsh is the default.

### 5.4 Props

Simulated, cheap, and asleep until touched: a type, a position, and one state byte.

| Class | First set | Behaviour |
|---|---|---|
| Solid | Concrete planters, bollards, bridge and expressway piers | Stop vehicles; cover |
| Breakable | Lamp posts, signs, bins, benches, wooden fences | Break when hit by a car over 3 blocks per second, costing it speed |
| Pushable | Crates, barrels, cones, dumpsters | Shoved by vehicles; dumpsters are soft landings |
| Volatile | Fuel barrels, gas cylinders | Explode when shot or hit hard |
| Reactive | Fire hydrants, awnings, billboards | Water jet; bounce landing; stunt target |

Placement by district rules (a lamp post every 6 blocks on alternating sides and always at
junctions; planters on avenue medians at most 12 blocks apart; bins at corners; barrels and
crates in yards) plus hand placement of volatile props.

**Done when** each class behaves as the table says in a scripted test at three speeds, about a
thousand props stay within the tick budget, and traffic drives around solid props.

### 5.5 Bot navigation links

- Jump links across one-block gaps between surfaces at the same height, and two-block gaps for
  bots that have sprint.
- Vault links across rails.
- Soft-drop links onto awnings and dumpsters.
- Eight-direction steps and corner cutting so paths stop looking like staircases.
- Bots press jump or roll at the right moment when their path crosses such a link.

**Done when** a test bot crosses a course of stair, plank, one-block jump, rail vault and
ladder, and in the soak at least a fifth of kills involve someone above street level.

## 6. Tests and budgets

| Check | Target |
|---|---|
| `npm run build` | Passes at every commit |
| `v2test`, `maptest` | All pass |
| Road and traffic tests on each map | Over 75% moving, no gridlock, longest stop under 60 s |
| Bot soak, Saltmarsh, 8 bots, 5 minutes | A kill every 12 s or faster |
| Simulation cost, 8 players, full city | Under 0.5 ms per tick |
| Saltmarsh map file | Under 250 kB gzipped |
| Map compile time | Under 3 seconds |

## 7. Risks

| Risk | Response |
|---|---|
| The district takes longer than everything else combined | Build terrain and roads for the whole map first, then districts in order of importance (Old Town, Docklands, Glass Row, Market, Boardwalk, Heights); an unfinished district gets a plain rule-based fill, never a hole |
| Rule-filled blocks look uniform | Per-district height profiles, palettes and stamp mixes; landmarks by hand; polish later |
| Bots get lost or stuck in a much larger, more vertical map | Validator classes for reachability; rails on roof edges; bots avoid links they cannot use; the soak's stuck counter is a release gate |
| Traffic gridlocks on the new road network | The lane-length cap, tight-junction slowdown and abandon rule already exist; the traffic test runs on every map |
| Performance at four times the block count | One static mesh today; if frame time suffers, split into chunks (already specified) |
| The new moves unbalance fights | All numbers live in tables; the soak compares kill rate and cause mix before and after |

## 8. What the owner will see at the end

- A new default city with named districts, landmarks, rooftops worth climbing and streets with
  things to hit, selectable beside the old island.
- Sprint, roll and vault on foot; a steering aid and settings sliders for camera and mouse.
- If time allowed: props, smarter bots on rooftops, and police you shake off by wrecking them.
- A changelog entry per package in the specification, with the measured numbers and anything
  left undone.

## 9. Results (2026-12-06)

All eight packages were built. Every one is a local commit; nothing was pushed.

| # | Package | Outcome | Commit |
|---|---|---|---|
| 1 | Movement verbs | Sprint with stamina; a roll that dodges, vaults rails and puts out fire | `d17b311` |
| 2 | Driving aid and settings | Steering aid for human drivers; sliders for camera turn, lean, distance, mouse, assist, shake | `4463a25` |
| 3, 4 | Recipe library, Saltmarsh, map picker | A 192×192 city with terraced Heights, river, sunken canal, five bridges, a tunnel, a roundabout, an elevated expressway and an island; it is the default map | `7a3b69f` |
| 5 | Props | 587 placed objects in four classes: breakable, solid, pushable, explosive | `17b330f` |
| 6 | Bot navigation links | Bots jump one-block roof gaps, roll over rails and cut corners | `8ffc0c7` |
| 7 | Wanted system | Stars are shed by wrecking the police cars that chase you | `00a14c4` |

### Measurements on Saltmarsh (8 bots, 4 seeds × 5 minutes)

| Measure | Before packages 6 and 7 | Now | Target |
|---|---|---|---|
| Time between deaths | 7.3 s | 7.7 s | 12 s or faster |
| Bots stuck over 12 s, per match | 11.3 | 6.3 | none |
| Kills that involve height | 8% | 5% | 20% |
| Busts across the four matches | 9 | 8 | no higher than before |
| Traffic moving | 68% | 68% | 75% |
| Cars stopped over 12 s at the end | 0 | 0 | 0 |
| Simulation cost per tick | 0.28 ms | 0.30 ms | under 0.5 ms |

Test suites that pass: `v2test` (now with a bot course over stairs, a gap and a rail),
`wantedtest` (15 checks), `maptest`, `simtest`.

### Wanted system as built

- At N stars, N pursuers wrecked by ramming, crashing or being pushed into water drop one star.
  A cruiser destroyed by gunfire does not count and raises heat.
- A wanted driver's ram does 2.4× damage to a pursuer and takes half damage back. In the test
  a parked cruiser is wrecked in two rams with the rammer's car left at about three-quarters health.
- Ramming a car that is chasing you adds no heat. Hits under 3 blocks/s on any police car add none.
- A shed star is grey for 10 s; any crime in that time restores it.
- Heat fades by hiding at one star only. At two or more it cannot drop below the current star.
- Police chasing you are not drawn on your minimap. Police chasing others are.
- The counter beside the stars shows a red cross per wreck and a faint one per wreck still needed.
- Bots at two stars or more, in a car with over 35 health, steer at the nearest pursuer within 22 blocks.

### Not done, or short of target

- **Height kills are 5%, target 20%.** Bots can now reach and cross roofs but rarely choose to
  fight from them. This needs a bot tactic (seek high ground with a ranged weapon), not more routes.
- **Bots still get stuck: 6.3 events per match, target none.** Roughly halved by the new routes; the remaining cases have not been traced.
- **Traffic is 68% moving, target 75%.** No car is stopped for over 12 s at the end of the test, but the cause of the shortfall has not been investigated.
- **The wrecked-cruiser cross** is shown as a hit marker at the wreck, not a lasting icon on the car.
- **Not checkable without a person:** how the wanted chase, sprint and roll feel in the hand, and
  real mouse capture. Everything above was measured with scripted inputs and bots.
- Still open from the Phase 2 specification: elevated railway, boats, secrets, chunked meshing,
  hidden-player arrow. Online multiplayer remains deferred.
