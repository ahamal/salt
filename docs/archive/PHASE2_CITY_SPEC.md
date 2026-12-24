# Phase 2 specification — the city

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The specification of the first Saltmarsh, since built and itself replaced.

Status: plan, not yet built. Written 2026-12-06. Companion to [ROADMAP.md](ROADMAP.md).
Evidence base: `docs/research/reports/GTA2 world and gameplay reference.md`,
`docs/research/reports/GTA2 map layout and verticality.md`, `docs/research/reports/Chinatown Wars controls and mechanics.md`.
"The classic" means GTA2 and "CTW" means Chinatown Wars; both inform principles only. Every
name, layout and asset here is original.

## Contents

1. Purpose, scope and success criteria
2. Design pillars
3. World model v2
4. Map authoring: recipes, stamps and the compiled format
5. The district: Saltmarsh
6. Roads, lanes and traffic data
7. Verticality
8. Interiors, occlusion and the camera
9. Water, rail and other networks
10. Props and destructibles
11. Points of interest and sockets
12. Arenas and the map picker
13. Navigation aids
14. Navigation data for bots and NPCs
15. Rendering plan
16. Tools and validation
17. Budgets
18. Work breakdown
19. Test plan and acceptance
20. Risks and open decisions
21. Appendices

---

## 1. Purpose, scope and success criteria

### 1.1 Purpose

The current map is one procedural island: a ring road, a river, and blocks filled by a random
subdivider. It plays, but nothing in it is memorable, most tall buildings are unreachable, there
is no space under anything, and bots cannot use height beyond stairs. Phase 2 replaces it with a
designed city that players learn, with vertical routes that matter in every fight and chase.

### 1.2 In scope

- A new world representation and map file format.
- One large district for 4–8 players and two arenas for 2–4.
- Roads, lanes, pedestrian routes, rail and water routes as data.
- Roof, stair, ladder and bridge networks; interiors; a tunnel; an elevated expressway.
- Props, destructibles, and deliberate chase obstacles.
- Sockets for spawns, pickups, vehicles, stunt jumps and service points.
- Occlusion handling, camera rules, district identity (colour, kit, props), navigation aids.
- Navigation data, a validator, and authoring and debugging tools.

### 1.3 Out of scope (owned by other phases)

- New movement verbs themselves (sprint, vault, mantle, ladder climbing, swimming): Phase 3.
  Phase 2 ships the geometry and navigation links they need, and a minimal ladder and vault so
  the map is traversable on day one (see 7.6).
- Lock-on and vertical targeting: Phase 4. Phase 2 guarantees sight lines and cover.
- The wanted-system redesign and police roadblocks: Phase 5. Phase 2 provides roadblock sites
  and spray-shop locations.
- Final art, textures, lighting at dusk, recorded audio: Phase 6. Phase 2 uses flat colours and
  generated pixel textures, and fixes scale so art can start afterwards.

### 1.4 Success criteria

| # | Criterion | How it is measured |
|---|---|---|
| S1 | A new player can name three places after two matches | Informal playtest; each district has a landmark visible on the minimap and in the world |
| S2 | Height is used in ordinary play | Bot soak: at least 20% of kills involve a killer or victim above street level |
| S3 | Nobody is lost or hidden | Hidden-player marker shows less than 5% of on-foot time in the soak; no report of "where am I" in playtests |
| S4 | No traps | Validator: every spawn, pickup and parking socket is reachable; no car can enter a space it cannot leave; traffic has no dead ends |
| S5 | Chases have texture | Each avenue has a hard obstacle at least every 12 blocks; each district has at least 3 alley shortcuts and 2 jumps |
| S6 | It runs | Simulation under 0.5 ms per tick with 8 players; render under 8 ms per frame; map download under 250 kB gzipped |
| S7 | Bots cope | Bot-only Deathmatch with 8 bots: a kill every 10 s or faster, no bot stuck more than 10 s |

---

## 2. Design pillars

**P1. Readability before realism.** CTW's developers rebuilt their city around one rule: never
lose sight of the player. They widened and narrowed streets, removed stacked roads, and cut
towers down to their bases, and reviewers still complained when buildings, trees and elevated
rail hid the action. We keep stacked structures because they are fun, and pay for them with a
cutaway shader, silhouettes and strict rules about where tall things may stand (section 8).

**P2. Every district is a different game.** The classic's most popular district gave each
territory its own ground texture; its least popular had uniform pavement and superblocks that
cars could not cross. Each Saltmarsh district differs in street pattern, block size, height
profile, props, traffic and which pickups it favours, so a fight in the Heights plays unlike
one in Docklands.

**P3. Height is a route, not a decoration.** In the classic, about half to two thirds of hidden
items sat above street level and were reached by chains of two to four steps (stairs, walkway,
gap, ramp). Every block here has roof access, and every district has at least one long
rooftop route. Strong pickups sit on those routes; rule-changing ones sit behind a vehicle jump.

**P4. The street is a weapon.** CTW made police chases about wrecking pursuers against scenery.
Solid obstacles, pinch points, kerbs to hop and things to smash through are placed on purpose,
not left to chance.

**P5. Loops, not dead ends.** Community map advice for the classic is consistent: ring roads,
no dead ends, memorisable landmarks, spawns near but not on weapons, a counter for every strong
position. Every road rejoins the network; every roof has two ways off.

**P6. Authored as data, checked by machine.** A map is a script of strokes and stamps compiled
to a binary file. A validator proves reachability and flow before a human ever plays it.

---

## 3. World model v2

### 3.1 What the current model cannot do

| Limit today | Consequence |
|---|---|
| 128 x 128 x 8 | Too small for six distinct districts; towers cap at five storeys |
| Street level is the lowest land | No sunken canals, cuttings or basements |
| Blocks are full cubes or ramps | No railings, fences, thin walls, kerbs or half-height cover |
| Lanes are one direction per ground cell | No road over road, no bridges above streets, no multi-level car parks with traffic |
| Navigation is 4-neighbour walking | No gaps to jump, no ladders, no vaults; paths look like staircases |
| Material and colour are per block | A wall and the roof above it cannot differ without tricks |
| No named areas | No district names, density control or mode zones |
| No props | Nothing to smash, hide behind or bait a pursuer into |

### 3.2 Grid

| Property | Value | Notes |
|---|---|---|
| District size | 192 x 192 columns | Crossing time about 21 s by car at 9 blocks/s, 77 s on foot |
| Arena size | up to 64 x 64 | See section 12 |
| Levels | 12 (indices 0–11) | One level is one storey, about 3 m |
| Sea bed | surface z = 1 | Top of level 0 |
| Water surface | z = 1.5 (visual and swim plane) | Half a level below sunken ground |
| Sunken ground | surface z = 2 | Canal towpaths, rail cutting, car-park basement |
| Street level | surface z = 3 | `GROUND` changes from 2 to 3 |
| Hill terraces | z = 4 and z = 5 | The Heights |
| Typical roofs | z = 4 to 9 | One to six storeys above the street |
| Tallest roofs | z = 12 | Nine storeys; rare, see 8.4 |

World dimensions become fields on `World` instead of module constants so arenas and districts
can coexist. Arrays are sized per map.

### 3.3 Block shapes

Existing: empty, cube, four full ramps, four low half-ramps, four high half-ramps.

Added:

| Shape | Use | Collision |
|---|---|---|
| Slab | Half-height platform: kerbs at exaggerated scale, loading docks, stage edges, low cover | Top at +0.5; characters step up, cars treat as a step they can climb only at speed over 4 blocks/s (kerb hop) |
| Stair | Same surface as a full ramp, drawn as steps | Cars are blocked (the existing step rule already stops them on 45 degree ramps) |
| Grate | Cube whose top is see-through metal mesh | Walkable; bullets and sight pass vertically (reserved for Phase 4 vertical combat); used for fire-escape landings and catwalks |
| Glass | Cube that is transparent and breakable | Blocks movement until broken by a shot or a car; then empty |

No diagonal or curved blocks in this phase. Streets stay axis-aligned; variety comes from
block sizes, offsets and stepped river banks (see 20.2 for the decision record).

### 3.4 Edges (thin features)

Each block has a four-bit mask per edge type saying which of its sides (N, E, S, W) carries a
thin feature at that level. Edges sit on the boundary between two cells and take no floor space.

| Edge type | Height | Characters | Cars | Bullets | Typical use |
|---|---|---|---|---|---|
| Rail | 0.5 | Blocked when walking; vault (Phase 3) or jump over | Blocked below 6 blocks/s; smashed above, with damage | Pass | Roof edges on main routes, bridges, piers, balconies |
| Fence | 1.0 | Blocked; climbable in Phase 3 | Chain-link and wood break at speed; iron does not | Pass | Gardens, yards, construction sites |
| Wall | 1.0 (full level) | Blocked | Blocked | Blocked | Interior partitions, parapets, alley dividers |
| Ladder | spans levels | Climb link (section 7.6) | n/a | Pass | Vertical access where stairs do not fit |
| Door | 1.0, open or closed | Opens on approach; can be scripted shut | Garage variants open for cars | Blocked when closed | Interiors, garages, spray shop |

Edges are stored in two `Uint8Array`s per map (a low nibble for presence and a type code).
Collision adds one test: a move that crosses a cell boundary checks the edge on that boundary
at the mover's level.

### 3.5 Faces and materials

Each block stores a **top material** (what you walk or drive on, which also sets grip and
footstep sound) and a **side kit index** (which wall treatment the district kit draws). Roofs
no longer inherit wall colour.

Top materials: road, road-wet (Phase 6), pavement, cobble, plaza stone, grass, dirt, sand,
gravel, wood deck, metal deck, grate, roof tar, roof gravel, tile, rail ballast, water-shallow.

Grip multipliers (starting values): road 1.0, cobble 0.9, pavement 1.0, plaza 1.0, wood 0.9,
metal 0.8, gravel 0.7, dirt 0.65, grass 0.6, sand 0.5, ballast 0.6.

### 3.6 Zones

Axis-aligned boxes (x, y, level range) with a type and parameters, stored as a list per map.

| Zone type | Parameters | Used by |
|---|---|---|
| District | id, display name, palette id | HUD toasts, minimap tint, kit selection, spawn balancing |
| Neighbourhood | display name | HUD toasts, callouts in the kill feed ("near Tannery Yard") |
| Traffic | density 0–1, vehicle mix id, speed cap | Traffic spawner |
| Pedestrian | density 0–1, ped mix id | Pedestrian spawner |
| Interior | ceiling level, fade radius | Cutaway shader, camera height, audio reverb |
| No-vehicle | — | Bots and police never drive in; cars entering are slowed by bollards (data check) |
| Hazard | kind (rail line, deep water, electrified) | Sim damage rules |
| Mode | kind (capture point, race gate, tag safe-run, frenzy site), index | Match rules |
| Police | station, roadblock site, spray shop | Phase 5 |
| Audio | ambience id | Phase 6 |

### 3.7 Storage and cost

For the district: 192 x 192 x 12 = 442,368 blocks. Per block: shape (1 byte), top material
(1), side kit (1), tint (1), two edge bytes: 6 bytes, about 2.7 MB in memory, far less on disk
because columns are run-length encoded (most columns are "solid to street level, then one
building run"). Target file size is under 250 kB gzipped including graphs, props and sockets.

### 3.8 Collision changes

- `World.surface` keeps its contract (first surface at or below a height) and gains slab and
  grate handling.
- New `World.edgeBlocks(x0, y0, x1, y1, z, mover)` for boundary crossings.
- Overhead query `World.ceiling(x, y, z)` returns the height of the first solid above a point,
  used by the cutaway, the camera, jumps (head bump) and thrown weapons.
- Vehicle fit test uses the same four-point circles plus edge tests on the cells they span.

---

## 4. Map authoring: recipes, stamps and the compiled format

### 4.1 Decision

Maps are written as **recipes**: TypeScript files that call a small drawing library, compiled
at build time into a binary `.map` file that the game loads. There is no visual editor in this
phase.

Why: recipes are diffable and reviewable, parameterised stamps keep a large city consistent,
the same code can stamp a building forty times with variations, and the validator can run in
CI. An in-browser editor that edits the compiled map and writes overrides back is a later
option (20.5).

### 4.2 Recipe layers, applied in order

1. **Terrain**: sea, land outline, river and canal courses, hill terraces with retaining walls,
   beaches.
2. **Networks**: road strokes (kind, polyline of grid points, level profile), rail strokes,
   pedestrian strokes (footbridges, stair streets, promenades), water lanes.
3. **Parcels**: the compiler subtracts networks from land and yields parcels (city blocks);
   the recipe assigns each parcel a district and a fill rule or explicit stamps.
4. **Stamps**: buildings and set pieces placed at grid positions with rotation and parameters.
5. **Links**: roof ramps, planks, ladders, skybridges and jump markers that connect stamps.
6. **Props and sockets**: scatter rules per district plus hand placements.
7. **Zones**: districts, neighbourhoods, densities, interiors, mode zones.
8. **Overrides**: last-word block edits for one-off fixes.

### 4.3 Stamp library

A stamp is a function `(ctx, x, y, rot, params) => StampResult` that writes blocks, edges and
props, and returns sockets (pickup, spawn, cover, ladder base, roof access points). Stamps must
be valid in all four rotations and declare their footprint so the compiler can check overlaps.

Initial catalogue (details in Appendix B):

| Family | Stamps | Count |
|---|---|---|
| Row buildings | terrace, corner shop, walk-up with fire escape, warehouse loft | 4 |
| Towers | podium tower, slab tower, stepped tower (all truncated, see 8.4) | 3 |
| Industry | warehouse (interior), shed row, tank farm, container stack (1–3 high, generated), crane | 5 |
| Civic | station (elevated), police station, hospital, town hall, lookout pavilion | 5 |
| Leisure | pier, funfair kiosks, bandstand, stadium stand, market hall (interior) | 5 |
| Housing | house with fenced garden, garage block, stair-street terrace | 3 |
| Parking | surface lot, three-deck car park (interior ramps), kerbside bays | 3 |
| Infrastructure | bridge spans (road, foot, rail), expressway pier, tunnel portal, canal lock, retaining wall, toll plaza | 7 |
| Vertical links | straight stair, switchback fire escape (2–5 storeys), ladder, roof ramp, plank, skybridge, awning (soft landing) | 7 |
| Stunt | kicker ramp, dirt ramp, tilted container, loading-dock launch, billboard target | 5 |

### 4.4 Compiled format

One file, little-endian, versioned:

| Chunk | Contents |
|---|---|
| HEAD | magic, version, name, size, level count, street level, seed, checksum |
| COLS | run-length encoded columns: shape, top material, side kit, tint |
| EDGE | sparse edge records (cell index, level, mask, type) |
| ZONE | zone list |
| LANE | lane graph (section 6) |
| PEDG | pedestrian graph |
| RAIL / WATR | rail and water routes |
| NAVL | navigation links (jumps, ladders, vaults, drops, doors) |
| PROP | prop placements (type, position, rotation, variant) |
| SOCK | sockets: spawns, pickups by tier, vehicles, stunt jumps, service points |
| MINI | pre-rendered minimap image at 1 pixel per block, plus per-level masks |

The loader builds the runtime `World`, graphs and the navigation grid in under 150 ms. The
checksum goes into the network handshake so every client provably has the same map.

---

## 5. The district: Saltmarsh

Working name for a port city on a river mouth. 192 x 192 columns; each character in the sketch
below is 8 x 8 columns.

```
     0         1         2
     012345678901234567890123
 0   ~~~~~~~~~~~~~~~~~~~~~~~~
 1   ~~HHHHHHOOOOOOOGGGGGG#~~      H  The Heights (terraced hill)
 2   ~HHHHHHHOOOOOOOGGGGGG#~~      O  Old Town
 3   ~HHHHHHHOOOOOOOGGGGGG#~~      G  Glass Row
 4   ~HHHHHHHOOOOOOOGGGGGG#~~      M  Market Quarter
 5   ~HHHHHHHOOOOOOOGGGGGG#~~      C  The Commons (park and lake)
 6   ~HHHHHHMMMCCCCCGGGGGG#~~      D  Docklands
 7   ~HHHHHMMM:CCCCCGGGGGG#~~      B  Boardwalk
 8   ~~HHHMMMM:CCCCCGGGGGG#~~      I  Gull Island (dock island)
 9   ~~MMMMMMM:CCCCCGGGGGG#~~      #  elevated expressway
10   ~~MMMMMMM:CCCCCGGGGG#~~~      :  canal (sunken)
11   ~~MMMMMMM:MMMMGGGGGG#~~~      =  river
12   ====+=====+=====+==#====      +  bridge
13   ====+=====+=====+==#====      |  pier
14   ~DDDDDDDDDDDBBBBBBB#~~~~
15   ~DDDDDDDDDDDBBBBBBB#BB~~
16   ~DDDDDDDDDDDBBBBBBBBBB~~
17   ~DDDDDDDDDDDBBBBBBBBBB~~
18   ~DDDDDDDDDDBBBBBBBBBB~~~
19   ~~DDDDDDD~~~BBBB|BBB~~~~
20   ~~~+~~~~~~~~~~~~|~~~~~~~
21   ~~III~~~~~~~~~~~|~~~~~~~
22   ~~III~~~~~~~~~~~~~~~~~~~
23   ~~~~~~~~~~~~~~~~~~~~~~~~
```

Water frames the city and the river divides it once. That follows the classic, where water
edged the districts and bridges were few and important, and gives the south bank a distinct
identity that must be reached on purpose.

### 5.1 District sheet

| | Old Town | Glass Row | Market Quarter | The Heights | Docklands | Boardwalk | The Commons |
|---|---|---|---|---|---|---|---|
| Role | Rooftop brawling | Long sight lines, car combat | Close-quarters maze | High ground, ambush | Vehicle playground, cover | Open, fast, showy | Neutral middle |
| Street pattern | Tight grid, one-way pairs | Wide avenues, few streets | Irregular, canal-split | Switchbacks and stair streets | Yards and service roads | Promenade and ring | Paths only, one tunnel beneath |
| Typical parcel | 14 x 10 | 22 x 18 | 12 x 12 | 16 x 12 | 30 x 24, crossable | 20 x 14 | 40 x 48 |
| Street level | 3 | 3 | 3 (towpaths 2) | 4 and 5 | 3 (cutting 2) | 3 (beach 2.5 slabs) | 3 (mound to 5) |
| Roof heights (storeys) | 2–4 | 3–9 | 1–3 | 1–2 | 1–3, cranes 6 | 1–2, wheel 7 | — |
| Ground colour | warm cobble | pale stone | red brick paving | green-grey asphalt, grass | oil-dark concrete | sand and boardwalk timber | grass |
| Building kit | brick walk-ups | glass and steel | timber and awnings | rendered houses | corrugated metal | painted wood | pavilions |
| Signature props | fire escapes, bins, laundry lines | bollards, planters, fountains | stalls, crates, barrels | fences, hedges, garden sheds | containers, forklifts, fuel tanks | kiosks, deckchairs, lamp strings | trees, benches, statues |
| Traffic | medium, slow | heavy, fast | light, vans | light, family cars | trucks, vans | light, sports cars, bikes | none |
| Pedestrians | heavy | heavy at plazas | very heavy | light | light, workers | heavy | medium |
| Pickup bias | SMG, shotgun, molotov; rockets on roofs | rockets, sniper spots, car guns | shotgun, flamethrower, grenades | electro gun, armour, invisibility | car mines, oil, grenades, heavy vehicles | fast cars, stunt rewards, double damage | health, armour; invulnerability on the mound |
| Landmark | Clock tower (z 10) | The Needle (z 12), skybridge pair | Market hall roof, canal lock | Lookout pavilion on the bluff | Twin cranes, the big shed | Ferris wheel, pier | Bandstand, lake, the Mound |

### 5.2 Neighbourhood list

Each district has three or four named neighbourhoods, used in HUD toasts and for callouts.

| District | Neighbourhoods |
|---|---|
| Old Town | Clockgate, Cooper's Rows, Lantern Yard, North Steps |
| Glass Row | The Needle, Exchange Plaza, Stack (the car park), Skybridge |
| Market Quarter | Cutside (canal), The Hall, Tannery Yard, Fishmarket |
| The Heights | Bluff Top, Terrace Rise, Orchard Loop |
| Docklands | West Quay, Container Field, The Shed, Rail Yard, Gull Island |
| Boardwalk | Promenade, Funfair Pier, The Bowl (stadium), Dune End |
| The Commons | Lakeside, The Mound, Bandstand Lawn |

### 5.3 Connections across barriers

| Link | Type | Width | Notes |
|---|---|---|---|
| West Bridge | Road bridge, avenue | 2+2 lanes | Solid piers at both ends: chase furniture. Toll plaza on the south end (11.6) |
| Iron Bridge | Road bridge, street | 1+1 lanes, footways with rails | Truss overhead: an occluder handled by cutaway |
| Foot Bridge | Pedestrian, 2 wide | — | Bollards stop cars; bikes fit (Phase 3) |
| Expressway Bridge | Elevated, z = 6 | 3+3 lanes | Crosses high; no access from the river banks |
| Causeway | Low road to Gull Island | 1+1 lanes, no rails | Easy to be rammed off |
| Commons Tunnel | Road tunnel under the Mound | 1+1 lanes, 40 long | Interior zone; the only fast east–west link north of the river besides the avenue |
| Canal footbridges | Four small arched bridges | 2 wide | Stair ramps each side; boats pass beneath (Phase 3) |
| Pier | Timber, 6 wide, 28 long | Vehicles allowed | A dead end by design, with a stunt jump off the end onto a moored barge to keep the loop rule |

### 5.4 Landmarks and sight lines

Rule: from any street cell, at least one landmark must be within 48 blocks, and every landmark
has a unique silhouette on the minimap. Landmarks are also the tallest things in their
district and stand on plazas or water edges so their height hides little (8.4).

| Landmark | District | Height (z) | Gameplay hook |
|---|---|---|---|
| Clock tower | Old Town | 10 | Interior stair to a belfry: sniper spot with one ladder as the counter-route |
| The Needle | Glass Row | 12 | Unreachable top; podium roof at z 6 holds a top-tier pickup |
| Skybridge pair | Glass Row | 6 | Two glass bridges over the avenue; glass breaks |
| Market hall | Market Quarter | 5 | Large interior with stalls; roof lantern windows drop into it |
| Canal lock | Market Quarter | 2–3 | Stepped water levels; a jump for boats (Phase 3) |
| Lookout pavilion | The Heights | 6 | Overlooks Old Town roofs; a 2-level drop to an awning gets you down fast |
| Twin cranes | Docklands | 9 | Ladder to a cab; boom is a walkway over the water |
| The big shed | Docklands | 5 | Drive-through warehouse interior |
| Ferris wheel | Boardwalk | 10 | Scenery; base is cover |
| Stadium bowl | Boardwalk | 5 | Open arena floor: the natural place for frenzy events |
| The Mound | The Commons | 5 | Grass hill above the tunnel; invulnerability pickup on top, visible from everywhere |

### 5.5 Flow design

- **Three rings.** An outer ring (expressway on the east, riverside avenue on the south of the
  north bank, hill road on the west, north avenue) of about 520 blocks; a middle ring around
  the Commons; and a south-bank ring through Docklands and Boardwalk. Any two points are joined
  by at least two routes that do not share a bridge.
- **Crossable superblocks.** Docklands parcels are large, but every one has at least two
  drivable ways through its yard. The classic's superblocks that cars could not cross were its
  most criticised feature.
- **Spawn-to-fight time.** From any spawn socket, a staple weapon is within 10 blocks and a
  parked vehicle within 14. The median path distance between two random spawns should be about
  70 blocks, so with 8 players the nearest enemy is usually within 30.
- **Hot and quiet areas.** The Commons, the Market hall and the Stadium are meant to be hot:
  several routes converge and the best pickups are close. The Heights and Gull Island are
  quiet: fewer routes, strong defensive positions, and a longer trip to anywhere.

---

## 6. Roads, lanes and traffic data

### 6.1 Road kinds

| Kind | Lanes | Carriageway width | Footway | Median | Speed cap for traffic | Where |
|---|---|---|---|---|---|---|
| Expressway | 3+3 | 6 plus 1 shoulder each side | none | 1, solid barrier | 9 | East side, elevated at z 6 |
| Avenue | 2+2 | 4 | 2 each side | 1, planters and gaps | 6.5 | North avenue, riverside, Glass Row |
| Street | 1+1 | 2 | 1–2 each side | none | 5.5 | Everywhere |
| One-way street | 2 same direction | 2 | 1 each side | none | 5.5 | Old Town pairs |
| Alley | 1 shared | 2 | none | none | no traffic | Old Town, Market |
| Service road | 1+1, unmarked | 3 | none | none | 4, trucks | Docklands yards |
| Promenade | none (vehicles allowed, no traffic) | 5 | whole surface | none | — | Boardwalk |

One lane is one block wide, as now. Avenue medians have a gap every 10–14 blocks so a car can
cross, and a solid planter otherwise (chase furniture).

### 6.2 Lane graph v2

Lanes stop being a per-cell direction and become a graph, so one map position can carry a road
at street level and another on a bridge above it.

```
LaneSeg  { id, kind, ax, ay, az, bx, by, bz, width, speed, flags, next[], prevInter, nextInter }
Connector{ id, inter, fromSeg, toSeg, path[] (2–4 points), turn (left|straight|right|u), yieldsTo[] }
Inter    { id, box, level, control (signal|priority|free), phases[], connectors[] }
```

- Segments are straight and axis-aligned; a level change is a segment with different `az` and
  `bz` (a ramp). Flags: one-way, bridge, tunnel, ramp, expressway, bus, parking-left,
  parking-right, no-stopping.
- Connectors are generated by the compiler from the geometry of each intersection, replacing
  the runtime corner calculation in `planTurn`. `yieldsTo` lists conflicting connectors so left
  turns wait for oncoming traffic.
- A spatial index (cell and level band to segment ids) answers "which lane is under this car".
- Route planning stays intersection-to-intersection Dijkstra, now with one-way edges, turn
  costs, and a penalty for bridges under attack (Phase 5).

### 6.3 Intersection control

| Control | Where | Behaviour |
|---|---|---|
| Signal | Avenue with avenue, avenue with busy street (about 22 in the district) | Two or three phases; 8 s green, 1 s all-red; protected left phase where an avenue has turn bays |
| Priority | Street onto avenue, T-junctions | Minor road yields via `yieldsTo` |
| Free | Alley mouths, yard gates | Vehicles creep and yield to anything moving |
| Roundabout | One, at the Boardwalk entrance | One-way ring segments, entries yield |

Signals are offset along the avenues so a car driving at the speed cap meets a green wave in
one direction.

### 6.4 Parking and vehicle sockets

- Kerbside bays on streets (flagged lane edges): parked cars spawn in bays, not in lanes.
- Surface lots, the three-deck car park, yard corners and driveways in the Heights.
- Target: about 160 parking sockets, of which 60% are filled at match start, chosen by
  district vehicle mix. Special sockets: a tank at the Docklands rail yard, an armoured van
  at the police station, sports cars on the Promenade, a bus at the depot.

### 6.5 Expressway rules

- Four ramps (north end, Glass Row, south bank, Boardwalk), each a half-gradient ramp six
  blocks long with rails.
- Piers under the deck every 8 blocks: solid, and the classic place to wreck a pursuer.
- No pedestrians spawn on it; a character can reach it by ramp or by a ladder at two piers.
- Falling off the deck onto the street is a three-level drop: fatal on foot, heavy damage in a
  car unless it lands on an awning or a truck (soft landing props, section 10).

### 6.6 Pedestrian graph

Nodes at pavement corners, crossings, stair heads, plaza centres and station doors; edges carry
width and a kind (pavement, crossing, stair, plaza, promenade, interior). Pedestrians follow
edges with lateral offsets instead of the current cell walk, cross only at crossing edges
(signals give them a walk phase), and avoid Hazard zones. Density comes from Pedestrian zones.

### 6.7 Chase furniture rules

1. Every avenue has a solid obstacle within one block of the lane edge at least every 12
   blocks: planters, bridge piers, statue plinths, subway-style stair heads, kiosk bases.
2. Every bridge approach has piers or abutments wide enough to catch a car that drifts.
3. Every district has at least three alley shortcuts a compact car fits through and a bus does
   not, and at least two kerb-hop shortcuts across plazas or lots.
4. Roadblock sites (Police zones) are placed where a detour exists within 20 blocks, so a
   roadblock redirects a chase but never ends it.

---

## 7. Verticality

### 7.1 Height bands

| Band | Surface z | Storeys above street | How you get there | What lives there |
|---|---|---|---|---|
| Sunken | 2 | −1 | Stairs, ramps, falling | Towpaths, rail cutting, basement deck; escape routes under bridges |
| Street | 3 | 0 | — | Staples: health, armour, SMG, shotgun |
| Low roofs | 4–5 | 1–2 | One stair, one ladder, or a jump from a vehicle roof | Mid-tier weapons, cover, drop-ins |
| Mid roofs | 6–7 | 3–4 | Fire escape or a chain from low roofs | Rockets, flamethrower, electro gun, sniper spots |
| High roofs | 8–9 | 5–6 | Chain of at least three steps, or interior stair | Power-ups; long sight lines |
| Towers | 10–12 | 7–9 | Mostly none | Landmarks; two exceptions with interior stairs |

### 7.2 Roof access rules

1. Every parcel with buildings has at least **two** independent roof access points (so a roof
   is never a trap or an uncontested fort).
2. No roof holding a pickup has only one way up. At least one of the ways is not a ladder, so
   a defender cannot simply shoot down a single shaft.
3. Each district has one **rooftop highway**: a continuous roof route at least 30 blocks long,
   crossing at least one street by plank or skybridge, with exits every 10 blocks.
4. Height differences along a route are one level per step unless a stair is provided.
5. Roof edges on highways have rails on the street side except at marked jump points, so
   running along a roof does not mean falling off it.

### 7.3 Vertical connectors

| Connector | Footprint | Rise | Notes |
|---|---|---|---|
| Straight stair | 1 x n | n levels | Existing |
| Switchback fire escape | 2 x 3, against a wall | 2–5 levels | Grate landings each level; bullets pass through the landings (Phase 4); the standard Old Town access |
| Interior stair | inside a stamp | any | Clock tower, car park, station |
| Ladder | edge | 1–4 levels | Slow, exposed, cannot fire while climbing |
| Roof ramp | 1 x 1 | 1 level | Existing roof-to-roof link |
| Plank | 1 x 2–3 | 0 | Narrow bridge across an alley; no rails |
| Skybridge | 2 x 6–10 | 0 | Enclosed, glass sides (breakable); Glass Row |
| Awning / canopy | 1–2 x n | drop target | Landing on one from up to 4 levels cancels fall damage and bounces you to the street |
| Vehicle step | — | 1 level | A van or truck roof next to a low roof is a step; deliberate parking sockets create these |
| Car ramp | 2 x 2 | 1 level | Half-gradient; multi-storey decks, loading docks, stunt launches |

### 7.4 Gaps and jumps

| Gap | Who can cross | Marking |
|---|---|---|
| 1 block | Running jump (today's 1.5 block jump) | None needed |
| 2 blocks | Sprint jump (Phase 3, target 2.2 blocks); until then a plank is placed | Painted edge on the launch roof |
| 3–4 blocks (an alley or street) | Plank, skybridge, or a drop to an awning and climb | — |
| Street-wide by vehicle | Stunt jump | Billboard target |

Every jump link is recorded in the navigation links chunk with the required speed, so bots and
the validator know about it.

### 7.5 Falling

| Drop | On foot | In a car |
|---|---|---|
| Up to 1.5 levels | No damage | No damage |
| 1.5 to 3 levels | 15 to 70 damage, brief stagger | Light to moderate damage |
| Over 3 levels | Fatal | Heavy damage; may flip (Phase 3) |
| Onto an awning, dumpster, hay cart, container of sand, or deep water | No damage | — |

These match today's thresholds; soft-landing props are new and are placed under every
intended drop route.

### 7.6 Minimal traversal shipped with Phase 2

So the new map works before Phase 3 lands:

- **Ladders**: walking into a ladder edge moves the character vertically at 1.5 levels/s;
  jump lets go.
- **Rail hop**: the existing jump clears a Rail edge. (Phase 3 replaces this with a vault.)
- Planks are placed across all 2-block gaps on required routes; Phase 3's sprint jump lets
  some be removed.

### 7.7 Set pieces that use height

- **Stack (three-deck car park)**: basement at z 2, decks at z 3, 4, 5 and an open roof at z 6;
  internal half-gradient ramps at alternating ends; a pedestrian stair core; a kicker on the
  roof aimed at the plaza fountain; a skybridge to the Exchange podium.
- **Cutside canal**: water at z 1.5, towpaths at z 2 on both sides, street at z 3; four
  footbridges; stairs every 20 blocks; a low tunnel where the avenue crosses. A second, hidden
  street running through the Market.
- **Terrace Rise**: three terraces at z 3, 4, 5 joined by one switchback road for cars and
  five stair streets for people; retaining walls give 1-level drops onto garden sheds.
- **Container Field**: stacks one to three high laid out as a maze with planks on top; the
  layout is generated from a seed in the recipe so it can be re-rolled per season.
- **Twin cranes**: ladder to z 9; the boom is a 14-block catwalk with grate flooring that ends
  over the water.
- **Clock tower**: four interior flights to a belfry with openings on all sides.

---

## 8. Interiors, occlusion and the camera

### 8.1 The problem

With a camera looking straight down, three things hide the action: (a) a roof or deck above
the player; (b) tall walls that, through perspective, lean over the streets beside them and
cover other players near the edge of the screen; (c) canopies such as trees and rail viaducts.
In CTW only the overhead rail tracks are confirmed to turn transparent; no building fade or
cutaway could be confirmed on any platform. It relied on city layout, a camera recentre and an
arrow, and reviewers named occlusion as its main visual flaw.
We have shaders, so we fix it in the renderer and still follow the layout rules.

### 8.2 Cutaway for overhead structures

- The world mesh is built in chunks of 16 x 16 columns, each split into level bands.
- All world materials share two uniforms: the focus position (the local player) and a cut
  height.
- When `World.ceiling` finds a solid within 8 levels above the player, the player is "under
  cover" and the cut height is set to the player's head height plus 0.3; otherwise it is
  infinite.
- Fragments above the cut height and within a radius (7 blocks, feathered over 2) of the focus
  are discarded with an ordered-dither pattern, so the roof appears to dissolve in a circle
  around the player and the floor, walls up to head height, and other players inside are
  visible.
- Interior zones can widen the radius (the big shed uses 12) so a whole room opens at once.
- Characters and vehicles above the cut (people on the roof you are under) are drawn as
  outlines only, so you know they are there.

### 8.3 Silhouettes for lean occlusion

- Players, their vehicles, and police pursuing the local player are drawn a second time with
  the depth test inverted, as a flat tinted silhouette, so they show through walls that lean
  over them. Pedestrians and ambient traffic are not, to keep the screen calm.
- If the local player's own character is silhouetted for more than 0.3 s (for example under a
  viaduct outside the cut radius during look-ahead), a small arrow marker is added, as CTW did.

### 8.4 Layout rules that reduce the need

1. **Truncated towers.** Anything above z 9 is a landmark on a plaza or water edge with at
   least 4 blocks of open ground on its south and east sides.
2. **Field of view.** Camera FOV drops from 50 to 40 degrees with height raised to match the
   same ground coverage, which shortens the lean of every wall by about a fifth.
3. **Canopies.** Trees are trunks with small crowns no wider than one block; lines of trees
   stand on medians and park edges, never over footways used as routes.
4. **Viaducts.** The rail line runs over medians, the river bank and yard edges, not over
   footways. Where it must cross a street it does so at right angles.
5. **No stacked surprises.** At most two walkable or drivable layers overlap anywhere, plus
   rail above.

### 8.5 Interior catalogue

| Interior | District | Size | Vehicles | Exits | Purpose |
|---|---|---|---|---|---|
| The big shed | Docklands | 22 x 14 | Drive-through | 2 truck doors, 2 side doors, roof hatch | Car fights under cover; catwalk above |
| Market hall | Market | 18 x 12 | No | 4 doors, 2 roof lanterns | Dense stalls, close combat |
| Stack car park | Glass Row | 20 x 16 x 4 decks | Yes | 2 vehicle, 2 stair cores, skybridge | Multi-level driving |
| Commons Tunnel | Commons | 40 x 4 | Yes | 2 portals, 1 service stair to the Mound | Chokepoint with an escape |
| Station concourses | 6 stations | 6 x 4 each | No | Stairs both sides | Platform access |
| Clock tower | Old Town | 4 x 4 x 6 | No | Door, belfry openings, ladder | Sniper nest with counters |
| Spray shops | 4 | 4 x 3 | Yes | 1 door | Phase 5 service point |
| Warehouse lofts | Docklands, Old Town | 8 x 6 | No | 2 doors, skylight | Pickup rooms |
| Police station yard | Glass Row | 10 x 8 | Yes | Gate | Armoured van; hostile in Phase 5 |

Rules: every interior has at least two exits on different sides; nothing with a pickup is a
single-door room; doors are at least 2 wide for people and 3 for vehicles; interior ceilings
are at least 2 levels high where vehicles drive.

### 8.6 Camera rules

- North-up, straight down, as now. A rotating chase camera in the style of CTW is recorded as
  an open decision (20.1) and is not part of Phase 2.
- Height follows the player's surface height with a 4 per second ease, so climbing a fire
  escape raises the camera smoothly.
- Interior zones may set a lower camera (8 instead of 10 on foot) for readability.
- Look-ahead stays vehicle-only. On roof edges, the camera biases 1.5 blocks toward the street
  side so you can see what you would jump into.

---

## 9. Water, rail and other networks

### 9.1 Water

- Deep water (river, harbour, sea) and shallow water (beach edge, canal lock sills).
- Until Phase 3's swimming: deep water still kills after 0.3 s, as now. The map nevertheless
  ships with exits (ladders on quay walls every 24 blocks or less, slipways, beach) so the
  swimming rule can switch on without map changes.
- Water lanes for boats (Phase 3) are authored now: a loop round the harbour, the river, and
  the canal as a one-way pair.
- Quay edges have bollards and rails at intervals, with deliberate open stretches where cars
  can be pushed in.

### 9.2 Rail

- An elevated loop at z 7 of about 420 blocks with six stations: Clockgate, Exchange, Bowl,
  Quayside, Cutside and Bluff Foot.
- Track is a Hazard zone: being hit by a train is fatal; the track itself is walkable and is a
  legitimate rooftop highway between stations (the classic used rail the same way).
- One three-car train to start: 6 blocks/s cruise, 4 s station stops, a simple block signal so a
  second train can be added. Players can stand on platforms, board through doors when stopped,
  and ride on the roof.
- Stations are stamps with stairs on both sides of the street, a concourse interior and a
  platform with rails except at the doors.
- Viaduct piers every 8 blocks are solid chase furniture.

### 9.3 A freight spur

A ground-level track in a cutting (z 2) through Docklands with two level crossings. A slow
freight train crosses on a timer and closes the crossings: a moving wall that splits chases.
Optional for the first cut; the cutting and crossings are built either way.

---

## 10. Props and destructibles

### 10.1 Model

Props are simulation entities, but cheap: a type, a position, a rotation, and one byte of state
(intact, broken, moved). They sleep until touched. Broken state is part of the deterministic
simulation and is the only thing sent over the network. Broken props are restored after 90 s
when no player is within 20 blocks.

### 10.2 Classes

| Class | Examples | Hit by a car | Hit by bullets or blast | On foot |
|---|---|---|---|---|
| Solid | Bridge piers, concrete planters, statue plinths, bollards (steel), expressway piers, quay bollards | Full crash | Unaffected | Cover |
| Breakable light | Lamp posts, parking meters, signs, bins, benches, wooden fences, deckchairs, café tables | Breaks above 3 blocks/s; costs the car 5–15% speed and light damage | Breaks from explosions | Blocks until broken |
| Breakable heavy | Bus shelters (glass), phone boxes, market stalls, kiosks, scaffolding, chain-link fence | Breaks above 6 blocks/s; costs 25–40% speed and moderate damage | Glass from bullets; rest from explosions | Cover until broken |
| Pushable | Crates, barrels, cones, dumpsters, pallets, shopping trolleys | Pushed with mass; dumpsters are heavy | Crates break; dumpsters do not | Dumpsters are soft landings and cover |
| Volatile | Fuel barrels, gas cylinders, fuel pumps, the tank farm valves | Explodes above 5 blocks/s | Explodes | A reason to watch where you fight |
| Reactive | Fire hydrants (water jet lifts light cars and pushes people for 8 s), awnings (bounce), billboards (stunt targets, break once), toll barriers, crossing gates | Varies | Varies | Varies |
| Scenery | Laundry lines, lamp strings, flags, small plants | None | None | None (view only, not in the sim) |

### 10.3 Density and budgets

About 1,100 simulated props in the district (cap 1,400) and up to 2,000 scenery-only items.
Placement is by district scatter rules (for example "a lamp post every 6 blocks on alternating
sides of every street, always at junctions", which matches the classic's lighting convention)
plus hand placement for chase furniture and volatile props.

### 10.4 Rules

- Nothing breakable blocks a required route for more than one hit.
- Volatile props never sit within 3 blocks of a spawn socket.
- Every solid obstacle near a lane has a visual tell (colour band, height) so players read it
  as solid at speed. Reviewers of CTW noted that from above it was hard to tell what some
  objects were at speed; solidity must be legible.
- Props respect edges: a fence is an edge, a fence post is not a prop.

---

## 11. Points of interest and sockets

### 11.1 Spawn sockets

- 40 in the district, at least 5 per district, on footways or plazas, never inside an
  interior, never within 6 blocks of a top-tier pickup, never within line of sight of another
  spawn socket closer than 12 blocks.
- Each has a facing that looks toward open space, a staple pickup within 10 blocks and a
  parking socket within 14.
- The spawn chooser keeps its current rule (about 26 blocks from the nearest enemy, never
  under 14) and gains a district balance term so a full match does not cluster in one area.

### 11.2 Pickup sockets by tier

| Tier | Contents | Count | Placement rule | Respawn |
|---|---|---|---|---|
| Staple | Health, armour, SMG, shotgun | 44 | Street-level courtyards, alleys, plaza edges; visible from a road | 20–25 s |
| Mid | Molotov, grenades, flamethrower, car guns, mines, oil | 30 | One step off the street: a low roof, a towpath, a yard, an interior | 25–30 s |
| Strong | Rocket launcher, electro gun, sniper rifle (Phase 4) | 20 | On a rooftop highway or a mid roof with two accesses | 30–40 s |
| Rule-changing | Invulnerability, invisibility, double damage | 9 | Behind a stunt jump, on a crane, on the Mound, at the end of a chain of three or more steps | 60–90 s |
| Vehicle-only | Car guns, mines, oil, repair | 14 | On drive-through lines: yards, car-park decks, the shed | 30 s |

This is the classic's placement gradient made explicit: staples at street level and at
service buildings, mid-tier in alleys, strong weapons on stairs-and-roof routes, rule-changers
behind car jumps. Community advice adds: every dominant item needs a counter nearby, and
invulnerability and invisibility should be few.

### 11.3 Stunt jumps

Twelve, two per district outside the Commons plus two crossing the river.

- Each has a launch built from ordinary props (a tilted container, a loading dock, a dirt
  pile, a car-park kicker), a marked run-up, a clear landing, and a **billboard target** that
  must be smashed for the jump to count. CTW's billboards gave each jump a visible goal, an
  unambiguous success test and a "done" marker; we reuse the idea with our own boards.
- Reward per match: points in Points mode, a brief speed boost in others, and the billboard
  stays broken for 60 s.
- Each jump is recorded with its minimum launch speed, measured by an extension of
  `tools/feel.ts` for every vehicle class, and listed in Appendix D.

### 11.4 Service points

| Point | Count | Function (phase that activates it) |
|---|---|---|
| Spray shop | 4 | Clear wanted level and repair, out of police sight (5) |
| Repair bay | 3 | Vehicle-only repair pickup (2) |
| Police station | 1 | Armoured van socket; hostile yard (5) |
| Hospital | 1 | Health cluster at the entrance (2) |
| Weapon vendor carts | 6 | Territory vendors (5, optional) |
| Frenzy sites | 5 | Timed event locations: Stadium, Market hall, Container Field, Clockgate square, Exchange Plaza (4) |

### 11.5 Secrets

Thirty collectible tokens for solo exploration and for a per-match "token rush" side
objective, at least two thirds above or below street level, each needing a chain of two to
four steps. They double as a tour of every vertical route in the city.

### 11.6 The toll plaza

On the south end of West Bridge: two booths with barriers. Driving through slowly costs a small
score fee in Points mode (nothing in other modes); smashing a barrier is free but gives police
heat. It gives the bridge an identity and a decision at a chokepoint, and the booths are solid
chase furniture. If it tests as an irritant it becomes scenery.

### 11.7 Mode anchors

- **Tag**: three "run loops" (ring routes of 120–160 blocks with jumps and tunnel sections)
  marked for the bot that is IT.
- **Race and Death Race**: four checkpoint circuits (Riverside, Harbour, Hill Climb, Grand
  Tour) that string together the stunt jumps.
- **Capture**: three zones (Stadium floor, Exchange Plaza, Market hall).
- **Stash Run**: eight drop points, at least one per district.

---

## 12. Arenas and the map picker

### 12.1 Why arenas

A 192-block district is too big for two to four players. The classic's most loved map was its
smallest: one ring road with a second small loop, every weapon, and no dead ends.

### 12.2 Arena A: "Backlot" (64 x 48, 2–4 players)

- A film-studio backlot: one ring road (1+1 lanes) with a figure-of-eight crossover through
  the middle, so there are two loops.
- Four facade blocks with roofs at z 4–5 linked by planks into a rooftop ring above the road
  ring.
- A water tank set in one corner (hazard), a container yard in another (cover), a sound stage
  interior in the middle (cutaway).
- Every weapon appears once; one rule-changer (double damage) on the sound-stage roof, reached
  by two routes; car weapons on the crossover.
- Six spawn sockets spread evenly; eight parked cars; light traffic (4 cars), no police by
  default.

### 12.3 Arena B: "Stacks" (48 x 48, 2–4 players, on foot)

- A container terminal with no drivable loop: three height tiers of containers, cranes, and
  catwalks; forklifts as the only vehicles.
- Built to test and show off vertical combat; fall damage and water on two sides.
- Intended for Deathmatch, Survivor and Tag.

### 12.4 Map picker

- Menu and lobby show each map with a thumbnail (the MINI chunk), recommended player count
  and supported modes.
- Bots, traffic and pedestrian caps scale with map area as well as player count.
- Maps are loaded on demand; the compiled district is the only large one.

---

## 13. Navigation aids

| Aid | Behaviour |
|---|---|
| District and neighbourhood toasts | Name appears for 2 s on entry; neighbourhoods in smaller type |
| Minimap v2 | 64-block window as now; tinted by district; current level emphasised and other levels dimmed; landmark glyphs; stairs and ladders as small ticks; interiors drawn as outlines |
| Full map | Hold a key: the whole city at 4 pixels per block without pausing; shows players (subject to invisibility), active rule-changing pickups, frenzy sites and your waypoint |
| Legend as destination list | In the full map, selecting an icon type (health, vehicle, spray shop, a player) routes to the nearest one. This is CTW's best navigation idea: the legend doubles as a set of one-touch waypoints |
| Route line | Drawn on the road surface and minimap from the lane graph when driving, and from the pedestrian graph on foot; recomputed every second |
| Hidden-player arrow | Section 8.3 |
| Height hints | An up or down chevron on player arrows and pickup icons when the target is on a different level |
| Ground identity | District ground colours (5.1) so a glance at the floor tells you where you are |

---

## 14. Navigation data for bots and NPCs

### 14.1 Walking

- The navigation grid stays one node per walkable surface cell, extended to 8 neighbours
  (diagonals allowed when both orthogonal neighbours are walkable), with string-pulling so
  paths cut corners naturally instead of stair-stepping.
- Edge features are respected: a Rail is a vault link (cost 1.5), a Fence a climb link (cost 4,
  Phase 3), a Wall is impassable.
- Clearance: a node needs one empty level above it; nodes under two levels of clearance are
  tagged "low" (no jumping).

### 14.2 Links (the NAVL chunk)

| Link | Cost model | Bot requirement |
|---|---|---|
| Jump (1-block gap) | Distance plus 1 | Run-up of 1 block in line |
| Sprint jump (2-block gap) | Distance plus 2 | Phase 3 sprint; otherwise ignored |
| Drop (up to 1.5 levels) | 2.5 | None |
| Soft drop (onto awning or dumpster, any height up to 4) | 3 | Line up within 0.4 blocks |
| Ladder | 2 per level | Cannot fire; avoided while under fire |
| Door | 1 | Waits if closed and scripted |
| Vehicle step | 3 | Only if a van or truck is parked on the socket right now (checked at plan time) |
| Train ride | Schedule-based | Phase 5 |

Links are generated by the compiler from geometry (every pair of roof edges 1 or 2 blocks
apart at the same height with clear air between is a jump candidate) and then filtered by
recipe markers, so designers can forbid ugly ones and add intended ones.

### 14.3 Cover and vantage points

Stamps and props emit **cover points** (a position, the directions it protects, low or high)
and **vantage points** (a position with a sight-line score computed by the compiler by
sampling visible street cells). Bots use them in Phase 5; in Phase 2 they are emitted, stored
and drawn in the debug overlay so the map can be reviewed for balance.

### 14.4 Driving

- Bots and police plan on the lane graph (6.2). Off-road driving uses a coarse "drivable"
  grid derived from the walking grid with a clearance of one block each side, replacing the
  current trick of driving along a walking path.
- Each interior that admits vehicles lists its vehicle doors so a bot never drives into a room
  it cannot leave.
- Stunt jumps are optional lane-graph edges with a minimum speed; a bot takes one only if its
  car's top speed clears the recorded requirement by 10%.

### 14.5 Reachability classes

The compiler floods the walking graph from street level and labels every node:
`street` (no links needed), `stairs` (stairs only), `agile` (needs a jump, ladder or vault),
`vehicle` (needs a vehicle step or stunt jump), `unreachable`. Sockets declare the class they
expect; a mismatch is a validator error. Bots at Easy skill only path to `street` and `stairs`.

---

## 15. Rendering plan

### 15.1 Meshing

- Chunks of 16 x 16 columns, each with up to three level bands (sunken and street, low and mid,
  high), built once at load: 144 chunk columns for the district.
- Greedy meshing of coplanar faces with the same material to cut triangle count by roughly
  half against today's per-face quads.
- Per-vertex ambient occlusion baked from neighbouring blocks (a cheap, large gain in depth
  for a top-down view).
- Edges (rails, fences, walls) are instanced quads per chunk.
- Target: under 350,000 triangles for the whole district, under 120,000 in view.

### 15.2 Materials and textures

- One texture atlas of generated 16-pixel tiles per top material and per side kit (brick,
  glass, timber, render, metal, concrete), nearest-neighbour filtered. Generated in code for
  now so there are still no asset files; Phase 6 replaces the atlas, not the mesh.
- Vertex colour carries district tint and per-building variation.
- A single world shader (extended Lambert) with the cutaway uniforms from 8.2.
- Glass is a separate transparent pass; broken glass swaps to an empty mesh and spawns shards.

### 15.3 Props, signals and water

- Props are instanced per type; broken state swaps the instance to a "debris" variant.
- Signals remain instanced boxes with per-instance colour.
- Water becomes a simple shader plane with scrolling normals and a depth tint near quays;
  shallow water is lighter.

### 15.4 Lighting

- One directional light with a shadow map that follows the camera, as now, at 2048 px with a
  tighter frustum sized to the view.
- Interiors get a dimmer ambient and a few warm point lights (max four active) so cutaway
  rooms read as indoors.

### 15.5 Culling and draw calls

- Frustum culling per chunk; with a top-down camera this removes most of the city.
- Budget: 120 draw calls in view (today about 70), including entities.

---

## 16. Tools and validation

### 16.1 Map compiler (`tools/compile-maps.ts`)

Runs a recipe, writes the `.map`, prints a summary (counts of buildings, props, sockets,
lane length, link counts), and fails on validator errors. Wired into `npm run build` and a
watch mode for the dev server.

### 16.2 Validator checks

**Errors (build fails)**

1. Any spawn, pickup, parking or service socket whose navigation class differs from the one it
   declares, or is unreachable.
2. A lane segment with no outgoing connector, or an intersection a vehicle can enter but not
   leave.
3. A drivable enclosed area with fewer than two vehicle exits ("car trap"), or a walkable
   roof or interior with fewer than two exits where a pickup is present.
4. Overlapping stamp footprints, props inside solids, sockets inside props.
5. More than two walkable or drivable layers overlapping (8.4 rule 5).
6. A building above z 9 without the required open margin (8.4 rule 1).
7. A required route crossing a gap wider than the current jump distance without a plank.
8. A water edge stretch longer than 24 blocks without an exit.

**Warnings (reported, build continues)**

9. A street cell with no landmark within 48 blocks.
10. An avenue stretch over 12 blocks without chase furniture.
11. A district with fewer than its quota of spawns, staples, alley shortcuts or jumps.
12. A spawn socket with no staple within 10 blocks or no parking within 14.
13. A vantage point with a sight-line score above the cap that has fewer than two counter
    routes.
14. Pedestrian graph components not connected to the main one.

### 16.3 Inspection tools

- `tools/mapdump.ts` gains per-level text and PNG output and a lane-graph SVG.
- A debug overlay in the game (toggled with a key in dev builds): lane segments and
  connectors, navigation nodes by class, links, zones, sockets by tier, cover and vantage
  points, chunk bounds.
- A free camera in dev builds (fly, zoom, snap to level).
- A stamp gallery page that renders every stamp in every rotation.

### 16.4 Soak heatmaps

`tools/soak.ts` gains a recorder: positions sampled each second, kills, deaths, pickups
taken, time on each level, bot stuck events. Output is a set of PNG heatmaps over the minimap
and a table per district. This is how hot and quiet areas (5.5) and success criteria S2 and S7
are checked, and how pickup placement is tuned.

### 16.5 Jump measurement

`tools/feel.ts` gains a pass that drives each vehicle class over each stunt jump from its
marked run-up and records success, landing spot and damage, producing Appendix D.

---

## 17. Budgets

| Item | Budget | Today |
|---|---|---|
| Map file (gzipped) | 250 kB | generated at load |
| Map load and mesh build | 600 ms on a mid-range laptop | about 200 ms |
| Memory for world arrays | 4 MB | 0.4 MB |
| Simulation tick, 8 players, full population | 0.5 ms average, 2 ms worst | 0.16 ms with 6 |
| Path searches | 2 per tick, 3,000 node expansions each | 2,500 budget, unmetered count |
| Simulated props | 1,400 | 0 |
| Traffic / pedestrians at 8 players | 70 / 110 | 62 / 91 |
| Triangles in view | 120,000 | about 43,000 |
| Draw calls in view | 120 | about 70 |
| Frame time at 1080p | 8 ms | unmeasured |
| Client bundle growth for this phase | 60 kB gzipped | — |

---

## 18. Work breakdown

Sizes are relative: S is a small, self-contained change; M touches several modules; L is a
multi-step piece with its own tests. Each milestone ends with a commit, a passing build and
soak, and an entry in the changelog section of this file.

### M2.1 World model v2 (L)

1. Make world dimensions per-instance; remove module-level `W`, `H`, `LV` from call sites.
2. Raise street level to 3; add sunken level; update `mapgen.ts` so the current map still
   generates (regression baseline).
3. Add Slab, Stair, Grate, Glass shapes with collision and meshing.
4. Add edge arrays and `edgeBlocks`; integrate into character and vehicle movement.
5. Split top material from side kit; add the grip table.
6. Add zones and the `ceiling` query.
- Done when: the old map plays identically (soak numbers within noise), and a test room
  containing every new shape and edge behaves as the tables in section 3 say.

### M2.2 Compiler, format and loader (L)

1. Drawing library: terrain, strokes, parcels, stamps, overrides.
2. Binary writer and reader with checksum; loader builds `World`.
3. Port the current procedural island to a recipe to prove the pipeline.
4. `mapc` with summary and watch mode.
- Done when: the game boots from a `.map` file and the checksum is stable across runs.

### M2.3 Lane graph v2 and traffic port (L)

1. Segment, connector and intersection types; compiler generation from road strokes.
2. Port `driveStep`, cop driving and bot driving to segments and connectors.
3. Signals with phases and offsets; priority and roundabout rules; yields.
4. Kerbside parking bays.
5. Extend `tools/traffic.ts` for multi-level roads.
- Done when: traffic flows on a test map with a bridge over a road, a roundabout, one-way
  pairs and an expressway ramp, with over 75% of cars moving and no gridlock in 30 minutes.

### M2.4 Navigation v2 (M)

1. 8-neighbour moves and string pulling.
2. Links chunk: jumps, drops, soft drops, ladders, doors; minimal ladder traversal (7.6).
3. Reachability classes; drivable grid for off-road.
4. Bot use of jump and ladder links.
- Done when: a bot crosses a test course of stairs, plank, 1-block jump, ladder and soft drop.

### M2.5 Occlusion and camera (M)

1. Chunked meshing with level bands; greedy meshing; baked ambient occlusion.
2. Cutaway uniforms and dither discard; interior zone radius.
3. Silhouette pass and hidden-player arrow.
4. FOV change, height easing, roof-edge bias.
- Done when: walking through the test warehouse, under a viaduct and behind a 9-storey tower
  never hides the player or an enemy player, confirmed by screenshots.

### M2.5b Chase camera option (M)

Added 2026-12-06 after the owner chose to support both cameras. Depends on M2.5.

1. Camera mode setting: "Top-down" (default, fixed north-up) and "Chase" (tilted 40 degrees,
   heading eased toward the player's facing on foot and the car's heading when driving, with a
   recentre key and an option to hold the heading still while firing).
2. Camera-relative movement for keyboard-only, gamepad and touch schemes. The simulation is
   unchanged: it already takes a world-space move vector and a facing angle. Mouse aim stays
   tied to the top-down camera.
3. Cutaway extended for a tilted view: besides the overhead cut, dissolve walls inside a cone
   between the camera and the player (and silhouettes for everything else, as in 8.3).
4. HUD variants: minimap that can rotate with the camera or stay north-up (a setting), player
   arrows and route line computed in camera space, name tags unchanged.
5. View-dependent culling and population: the visible ground is a trapezoid that reaches
   further ahead; chunk culling and the spawn "out of view" test use the real frustum
   footprint instead of a radius.
6. Fairness: tune height and tilt so the visible ground area is within 15% of the top-down
   view at the same speed; record both in `tools/feel.ts`.
7. Separate tuning sets per camera for look-ahead, zoom with speed, shake and aim assist.
- Done when: a full match is playable in either mode with keyboard only; the player is never
  hidden in the test warehouse, under the viaduct or behind the tower in either mode; and the
  visible-area figures are within the fairness bound.

### M2.6 Stamps, first pass (L)

1. Vertical links family and row buildings.
2. Parking family including the three-deck car park.
3. Infrastructure family: bridges, expressway piers and ramps, tunnel portal, retaining walls.
4. Industry and housing families.
5. Stamp gallery page.
- Done when: every stamp in Appendix B validates in all four rotations.

### M2.7 Props (M)

1. Prop entity, classes, collision, break and push rules, respawn.
2. Instanced rendering with debris variants; effects and sounds.
3. District scatter rules; chase-furniture placement helpers.
4. Traffic and bot awareness (avoid solids, ignore light breakables).
- Done when: the prop table in 10.2 is verified by a scripted car at three speeds per class,
  and a soak with 1,100 props stays in the tick budget.

### M2.8 Saltmarsh: terrain and networks (L)

1. Coastline, river, canal, hill terraces, beach.
2. All road strokes, bridges, tunnel, expressway and ramps; rail viaduct and stations.
3. Pedestrian strokes; water lanes.
4. Parcels assigned to districts; zones.
- Done when: the city is drivable end to end with placeholder parcel fills, the validator
  passes network checks, and the macro layout matches section 5.

### M2.9 Saltmarsh: districts (L, one sub-milestone each)

Order: Old Town, Docklands, Glass Row, Market Quarter, Boardwalk, The Heights, The Commons.
For each: stamps placed, rooftop highway built, landmark built, props scattered and
hand-placed, sockets placed, validator clean, a ten-minute bot soak reviewed with heatmaps.
- Done when: each district meets its row in 5.1 and its quotas in Appendix A.

### M2.10 Rail (M)

1. Train entity on a route with stops and doors; riding and roof riding; hazard rule.
2. Station stamps wired to the pedestrian graph.
3. Optional freight spur with crossing gates.
- Done when: the train runs for 30 minutes without drift, kills on contact, and can be ridden
  between all six stations.

### M2.11 Points of interest, jumps and navigation aids (M)

1. Stunt jumps with billboard targets and measurement tool.
2. Service points, secrets, toll plaza, mode anchors.
3. Toasts, minimap v2, full map with legend routing, route line, height hints.
- Done when: Appendix D is generated and every jump is cleared by at least three vehicle
  classes; the full map routes to the nearest health pickup.

### M2.12 Arenas, picker, balance pass (M)

1. Backlot and Stacks recipes.
2. Map picker in menu; population scaling by area.
3. Balance pass on all three maps from heatmaps; fix validator warnings.
4. Performance pass against section 17.
- Done when: all success criteria in 1.4 are met and recorded.

### Suggested order and parallelism

M2.1 then M2.2 are strictly first. After them, M2.3, M2.4 and M2.5 are independent of each
other; M2.5b follows M2.5. M2.6 and M2.7 need M2.2. M2.8 needs M2.3 and M2.6; M2.9 needs M2.4, M2.5, M2.7 and
M2.8. M2.10 and M2.11 can interleave with M2.9. M2.12 is last.

---

## 19. Test plan and acceptance

### 19.1 Automated

| Test | Asserts |
|---|---|
| Regression soak on the legacy map after M2.1 | Kill rate and traffic flow within 10% of the pre-change baseline |
| Shape and edge room | Each row of the tables in 3.3 and 3.4 |
| Validator on every map | Zero errors; warnings listed in the commit |
| Traffic test, 30 simulated minutes | Over 75% moving, no car stopped more than 60 s outside a signal queue, zero gridlocks |
| Bot soak per map, 10 minutes, 8 bots, three seeds | Kill interval under 10 s; no stuck event over 10 s; at least 20% of kills involve height |
| Navigation audit | Every socket path-reachable from every spawn for its declared class |
| Jump audit | Appendix D generated; every jump cleared by three or more classes |
| Determinism | Two runs from the same seed produce identical hashes each second |
| Performance | Tick time and mesh build time within section 17 |

### 19.2 Manual review per district

A checklist walked once with the free camera and once in play:

1. Can I name where I am from the ground alone?
2. From each spawn: is a weapon in sight within three seconds, and a car within six?
3. Is there a roof route, and can I get off it two ways?
4. Under every roof and deck: can I see myself and anyone near me?
5. Is there something to wreck a pursuer on along each main road?
6. Does any spot feel unbeatable? What is its counter, and is it obvious?

### 19.3 Acceptance

Phase 2 is accepted when the criteria in 1.4 hold on Saltmarsh and both arenas, the validator
reports zero errors, and the manual checklist has no "no" answers left open.

---

## 20. Risks and open decisions

### 20.1 Camera rotation (decided 2026-12-06: support both)

CTW used a tilted camera that swings behind the player, which suits direct movement but makes
aim directions shift under a mouse and makes a shared mental map harder in multiplayer.
Decision: the fixed north-up view stays the default, and a chase camera ships as an option in
milestone M2.5b, right after the cutaway work it depends on. Mouse aim is offered only with the
fixed camera.

### 20.2 Axis-aligned streets only (decided for Phase 2)

Diagonal blocks would make the city look less like a grid, but they complicate collision,
lanes, meshing and every stamp. Variety comes from block sizes, offsets, terraces and water.
Revisit after the district ships.

### 20.3 Map size (default 192; fallback 160)

If the tick or bandwidth budgets fail with 8 players, shrink the Heights and Docklands by 16
columns each. The recipe is parameterised so this is a data change.

### 20.4 Swimming timing

The map ships with water exits either way. If Phase 3 slips, deep water stays lethal; quay
rails are slightly denser in that case (a recipe flag).

### 20.5 Editor

If recipe iteration proves slow for hand placement of props and sockets, add a minimal
in-game editor (place, move, delete sockets and props; export overrides) after M2.9's first
district. Not planned otherwise.

### 20.6 Prop cost over the network

1,100 props are static data, but a large explosion can break twenty at once. Mitigation: state
changes are batched per tick as a bitset delta per chunk.

### 20.7 Risk table

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Lane graph port breaks traffic and bot driving for a long time | Medium | High | Port behind a flag; keep the cell-arrow path until the traffic test passes on v2 |
| Cutaway looks noisy or hides too much | Medium | Medium | Tune radius and feather; fall back to silhouettes only for viaducts |
| Hand-building seven districts takes longer than planned | High | Medium | Ship Old Town, Docklands and the networks first with simpler fills elsewhere; districts are independent sub-milestones |
| Bots handle links poorly and fall off roofs | Medium | Medium | Rails on highways (7.2 rule 5); Easy bots avoid `agile` nodes; heatmap review |
| Rooftops dominate combat | Medium | Medium | Two-access rule, grate landings, grenades already cross levels, Phase 4 vertical targeting |
| Too big for 4 players | Low | Medium | Arenas; population and spawn balancing by area |

---

## 21. Appendices

### Appendix A. District quotas

| | Old Town | Glass Row | Market | Heights | Docklands | Boardwalk | Commons |
|---|---|---|---|---|---|---|---|
| Spawn sockets | 7 | 6 | 6 | 5 | 7 | 6 | 3 |
| Staple pickups | 8 | 7 | 7 | 5 | 7 | 6 | 4 |
| Mid pickups | 6 | 4 | 6 | 3 | 6 | 4 | 1 |
| Strong pickups | 5 | 4 | 3 | 2 | 3 | 2 | 1 |
| Rule-changing pickups | 1 | 2 | 1 | 1 | 2 | 1 | 1 |
| Vehicle-only pickups | 1 | 3 | 1 | 1 | 5 | 3 | 0 |
| Parking sockets | 22 | 34 | 14 | 18 | 36 | 30 | 6 |
| Roof access points | 24 | 14 | 12 | 8 | 12 | 8 | 2 |
| Rooftop highway length (blocks) | 60 | 34 | 30 | 30 | 44 | 30 | — |
| Alley or yard shortcuts | 6 | 3 | 5 | 3 | 6 | 3 | 2 |
| Stunt jumps | 2 | 2 | 2 | 2 | 2 | 2 | 0 (plus 2 over the river) |
| Interiors | 2 | 3 | 2 | 0 | 3 | 1 | 1 |
| Ladders | 10 | 8 | 8 | 6 | 16 | 8 | 4 |
| Secrets | 5 | 4 | 5 | 4 | 5 | 4 | 3 |
| Simulated props (approx.) | 180 | 150 | 220 | 130 | 190 | 170 | 60 |

### Appendix B. Stamp catalogue (first pass)

| Stamp | Footprint | Heights | Parameters | Emits |
|---|---|---|---|---|
| Terrace | 4–6 x 8 | 2–3 | length, storeys, rear yard | roof access socket, cover points |
| Corner shop | 6 x 6 | 2 | awning sides | awning soft landing, staple socket |
| Walk-up | 6 x 10 | 3–4 | fire escape side, roof hut | fire escape, strong socket, vantage |
| Warehouse loft | 8 x 6 | 2 | skylight, door sides | interior, mid socket |
| Podium tower | 12 x 12 | podium 3, tower 7–9 | plaza side | podium roof route, landmark glyph |
| Slab tower | 8 x 16 | 6–8 | skybridge side | skybridge anchor |
| Stepped tower | 12 x 12 | 3 / 5 / 7 | step direction | three roof tiers linked by roof ramps |
| Warehouse | 14–22 x 10–14 | 2–3 | truck doors, catwalk | interior zone, vehicle doors, catwalk route |
| Shed row | 4 x n | 1 | count | low roof chain |
| Tank farm | 10 x 10 | 2 | tank count | volatile props, ladders |
| Container stack | generated | 1–3 | seed, density, lanes kept clear | planks, cover, mid sockets |
| Crane | 3 x 3 base, boom 14 | 9 | boom direction | ladder, catwalk, rule-changing socket |
| Station | 10 x 8 over a street | platform 7 | stair sides | concourse interior, pedestrian nodes |
| Police station | 14 x 12 | 3 | yard side | police zone, armoured van socket |
| Hospital | 14 x 12 | 4 | entrance side | health cluster |
| Town hall / clock tower | 10 x 10 | 4, tower 10 | — | interior stair, belfry vantage |
| Lookout pavilion | 6 x 6 | 1 on a z 5 terrace | — | awning drop, vantage |
| Pier | 6 x 28 | deck 3 | kiosks | promenade surface, jump launch |
| Funfair kiosks | 3 x 3 | 1 | variant | breakable heavy props |
| Bandstand | 5 x 5 | slab | — | cover, frenzy anchor |
| Stadium stand | 8 x 24 | stepped 1–3 | side | stair seating, vantage |
| Market hall | 18 x 12 | 2, lantern roof | door sides | interior zone, stalls |
| House with garden | 8 x 10 | 1–2 | fence type, shed | fences, garden shed step |
| Garage block | 3 x n | 1 | count | low roof, parking sockets |
| Stair-street terrace | 6 x 12 across a terrace wall | 1 level change | — | stair street, pedestrian edge |
| Surface lot | any | 0 | bays | parking sockets |
| Three-deck car park | 20 x 16 | decks 3–6, basement 2 | ramp ends, skybridge side | interior, lane segments, kicker |
| Bridge span (road / foot / rail) | width x length | deck level | pier spacing | piers (solid), rails |
| Expressway pier and ramp | 8 wide | deck 6 | ramp side | lane segments, piers |
| Tunnel portal | 4 x 3 | — | direction | interior zone start |
| Canal lock | 4 x 8 | water 1.5 to 2 | — | boat jump (Phase 3), footway |
| Retaining wall | 1 x n | 1 level | stairs every n | drop edges |
| Toll plaza | 8 x 4 | — | booths | reactive props, zone |
| Fire escape | 2 x 3 | 2–5 | side | grate landings, links |
| Ladder, roof ramp, plank, skybridge, awning | small | — | — | links |
| Kicker, dirt ramp, tilted container, dock launch | 2–3 x 2–4 | 0.5–1 | direction | stunt launch |
| Billboard target | 1 x 3 | at roof or street | — | reactive prop |

### Appendix C. Prop catalogue (first pass)

| Prop | Class | Radius or box | Break speed | Notes |
|---|---|---|---|---|
| Lamp post | Breakable light | 0.12 | 3 | Falls in the direction of travel; light goes out |
| Signal pole | Breakable light | 0.12 | 4 | Signal keeps working (state is in the lane graph) |
| Parking meter, sign | Breakable light | 0.1 | 2 | — |
| Bin | Breakable light | 0.25 | 2 | Scatters litter |
| Bench, café table, deckchair | Breakable light | 0.6 x 0.3 | 2 | — |
| Wooden fence panel | Edge, breakable | — | 3 | — |
| Chain-link fence | Edge, breakable heavy | — | 6 | — |
| Iron fence | Edge, solid | — | — | — |
| Bus shelter | Breakable heavy | 2 x 0.8 | 6 | Glass breaks from bullets |
| Phone box, kiosk | Breakable heavy | 0.8 | 6 | — |
| Market stall | Breakable heavy | 2 x 1 | 5 | Scatters crates |
| Scaffolding bay | Breakable heavy | 2 x 1, 2 levels | 7 | Collapse drops anyone on it |
| Crate, pallet | Pushable, breakable | 0.4 | — | Breaks from gunfire |
| Barrel | Pushable | 0.3 | — | — |
| Fuel barrel, gas cylinder | Volatile | 0.3 | 5 | Blast radius 2 |
| Fuel pump | Volatile | 0.5 | 4 | Blast radius 3 |
| Dumpster | Pushable heavy | 1.2 x 0.7 | — | Soft landing; cover |
| Traffic cone, trolley | Pushable light | 0.2 | — | — |
| Hydrant | Reactive | 0.15 | 3 | Jet for 8 s |
| Awning | Reactive | 1 x n | — | Bounce landing |
| Billboard | Reactive | 3 wide | by vehicle only | Stunt target |
| Toll barrier, crossing gate | Reactive | 2 x 0.2 | 4 | Heat when broken |
| Concrete planter, bollard, pier, plinth | Solid | varies | — | Chase furniture |
| Hay cart, sand skip | Solid, soft top | 1.2 x 0.8 | — | Soft landing |

### Appendix D. Stunt jump register (to be generated)

Columns: id, district, launch type, run-up length, gap, height change, minimum launch speed,
vehicle classes that clear it, landing damage per class, billboard position.
Filled by `tools/feel.ts` in M2.11.

### Appendix E. Glossary

| Term | Meaning |
|---|---|
| Block | One grid cell at one level; 1 unit wide, 1 unit tall |
| Column | The stack of blocks at one map position |
| Edge | A thin feature on the boundary between two cells (rail, fence, wall, ladder, door) |
| Stamp | A reusable, parameterised piece of map: a building or set piece |
| Recipe | The script that draws a map from strokes, stamps and rules |
| Socket | A named position where the game may place something: a spawn, pickup, vehicle, jump or service |
| Link | A navigation connection that is not ordinary walking: jump, drop, ladder, door |
| Chase furniture | Solid obstacles placed so that pursuers can be made to crash |
| Rooftop highway | A long continuous roof route with regular exits |
| Cutaway | Dissolving geometry above the player so interiors and covered streets are visible |
| Silhouette | A flat outline of a player or vehicle drawn through occluding walls |

### Changelog

- 2026-12-06: first version of this specification.
- 2026-12-06: camera decision recorded (both modes); milestone M2.5b added.
- 2026-12-06: **M2.1 done** (world model v2). Per-map sizes, street level 3 with a sunken level
  and half-height water, Slab / Stair / Grate / Glass blocks, Rail / Fence / Iron fence / Wall /
  Ladder / Door edges, top material split from side kit, grip table, zones, `ceiling` query.
  Checked by `npm run v2test` (31 checks) and the legacy-map soak (42 deaths per 5 minutes in
  bot Deathmatch, against 36 before; stunt jumps unchanged). Deviations from section 3, to
  revisit: (a) cars mount slabs at any speed, because a speed gate also stopped slow cars on
  half ramps; (b) broken glass and edges do not yet come back after 90 s; (c) doors are static
  (open for people, shut for cars); (d) characters step up 0.55 instead of 0.32 so slabs work,
  which also lets them step onto the low end of half ramps from the side. The legacy island
  now carries rails on two bridges, 23 ladders and glass shelters so the features are in play.
- 2026-12-06: **M2.2 done in part** (compiler, format, loader). The game now boots from
  `public/maps/legacy.map`, written by `npm run maps` (also run by `dev` and `build`). The file
  is chunked and checksummed (HEAD, COLS, EDGE, LANE, PAVE, ZONE, INTR, SOCK, CSUM): 223 kB raw,
  14 kB gzipped for the legacy island. `npm test -- mapfile` proves builds are byte-stable, files
  read back identical, corruption is rejected, and two loads of a file play a 90 s bot match
  identically. A first validator (socket reachability, dead-end lanes, intersection exits)
  runs in the compiler and already caught a blocked parking socket. **Not done yet:** the
  drawing library (terrain, strokes, parcels, stamps) — the only recipe so far wraps the legacy
  generator; the library is built alongside M2.3 (road strokes), M2.6 (stamps) and M2.8
  (terrain). NAVL, PROP, RAIL, WATR and MINI chunks arrive with their milestones. Watch mode
  only reports changes; it does not hot-reload.
- 2026-12-07: **M2.3 done** (lane graph v2). `src/sim/lanes.ts` holds lane segments, junctions
  and connectors with heights; segments split where the slope changes so ramps and decks carry
  correct heights, and a road between two junctions is one routing edge. Traffic, police and
  bot driving, road markings, signals, the map file (LGRF chunk, format version 2) and the
  validator all use the graph. `src/map/roads.ts` is the first part of the recipe drawing
  library: level roads with medians, one-way roads, ramps with parapets, elevated decks with
  piers, roundabouts and rails. `maps/roadtest.ts` exercises all of it (open with
  `?map=roadtest`). `tests/lanes.test.ts`, 30 simulated minutes: 81% of traffic moving, no
  gridlock, longest stop 21 s, and hundreds of cars over the deck, under it, round the
  roundabout and along the one-way pair with none going the wrong way. Changes made to get
  there: traffic is capped at one car per 45 blocks of lane; drivers slow for tight junctions;
  a driver whose car is hopelessly stuck abandons it. **Not done from 6.2–6.4:** protected
  left-turn phases and green waves, kerbside parking bays, the pedestrian graph (6.6).
- 2026-12-07: **M2.5b brought forward in part** at the owner's request. A "Chase" camera option
  (tilted about 40 degrees, swings round behind the direction of travel, `C` recentres, `V`
  switches camera in play) sits beside the default top-down view. New "Direct" control scheme
  (push a direction and run that way, relative to the camera; hold fire to keep facing and
  strafe) is now the default; Classic works under both cameras; Mouse aim falls back to Direct
  under the chase camera. The minimap and the arrows to other players rotate with the chase
  camera. Players and player-driven cars draw a tinted silhouette through anything that hides
  them (8.3, done for both cameras). Particles face the camera. **Still to do from M2.5b:** the
  wall cutaway between camera and player (needs M2.5), frustum-based culling and population
  for the longer forward view, the visible-area fairness measurement, and separate tuning sets.
- 2026-12-07: **M2.5 done in part** (occlusion and camera). A cutaway shader on all world
  materials dissolves, with a dither, (a) a disc of everything overhead when the player is
  under a roof or deck, sized by interior zones, and (b) under the chase camera, a tube of
  wall between the camera and the player. Things standing on a dissolved roof are hidden;
  buildings get a plain floor so an opened wall shows ground. Field of view is 40 degrees from
  a higher camera, which shortens wall lean. Checked by eye under the road test map's deck in
  both cameras and behind a tall building with the chase camera. **Not done:** chunked and
  greedy meshing, baked ambient occlusion, outlines (instead of hiding) for things above the
  cut, the hidden-player arrow, and the roof-edge camera bias.
- 2026-12-07: **Camera direction changed by the owner: the chase camera is now the focus and
  the default; fixed top-down is the secondary option.** The chase camera has its own heading
  with an eased turn rate (it starts and stops gently) instead of being locked to the
  character. With mouse aim (now the default scheme, working under both cameras by casting the
  cursor onto the ground at the player's height) it eases toward the aim direction: about
  0.45 rad/s standing with the cursor far to one side, about 1.6 rad/s running, and no turn at
  all from strafing or backing up. With keys only it eases toward the direction of travel,
  with sidesteps damped and backing up ignored. In vehicles the pull grows with speed. Traffic
  and pedestrians now appear beyond a view range of 28 blocks under the chase camera (19
  top-down). Consequence for the city design: sections 8.4 and 8.6 assumed a north-up view;
  building heights and street widths should now be judged from the chase camera.
- 2026-12-07: owner's refinements. The chase camera turns **only while the player is moving**,
  easing toward the character's facing, and settles quickly on stopping (about 0.1 rad of
  ease-out). No mouse-look mode. Under the fixed top-down camera, mouse-aim movement is
  relative to the character: up runs toward the cursor, down backs away, left and right
  sidestep around it.
- 2026-12-07: **Captured-mouse reticle** for mouse aim under the chase camera. A free cursor is
  a screen position, so when the camera eased toward the aim the aim moved away again and the
  two never settled. Now the mouse is captured (pointer lock) and the game draws a reticle that
  is stored as a direction and distance from the character in the world (1.5 to 11 blocks).
  Mouse travel moves it in screen space; camera rotation does not. Measured with simulated
  mouse input: reticle pushed 273 px right of centre, no change while standing, then while
  running the camera eased round and the reticle drifted back to 17 px from centre in 2.4 s
  with the aim angle unchanged. Esc releases the mouse and pauses. If capture is refused, the
  free-cursor aim still works. Top-down keeps the free cursor.
- 2026-12-07: owner found the chase camera too fast. Turn rate is now capped at 1.1 rad/s on
  foot (2.0 in vehicles) with a slower ease-in; measured about 0.4 rad/s in the first half
  second of a run against 1.6 before. The view also leans up to 1.6 blocks toward the reticle
  so the camera follows the aim position as well as its angle (my reading of the owner's
  "not following position"; to be confirmed).
- 2026-12-06: the six-page plan in `NEXT_STEPS.md` was carried out in full (movement verbs,
  steering aid and settings, Saltmarsh as the default map, props, bot jump and vault links,
  wreck-the-pursuers wanted system). Measurements, the rules as built and what fell short are
  in section 9 of that file. Short of target: height kills 5% (target 20%), traffic 68% moving
  (target 75%).
