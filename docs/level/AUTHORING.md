<!-- Read from the code on 2026-12-19 (commit cafd256) by a separate reader, for docs/LEVEL_DESIGN.md. Line numbers drift: check a figure against the file before relying on it. Values marked derived are arithmetic, not playtested. -->

# Map authoring in topdown-city-game: how a level is built, and what a hand-designed block-out lacks

All paths are under the repository root. Nothing was edited. Items marked "inferred" come from reading constants and were not run.

## 1. Pipeline

**Recipe.** `src/map/recipe.ts:5-15` defines `Recipe { id; title; status; about; standard?; players: [min, max]; build(): GameMap }` (status is current, workshop or archive; `standard` holds its streets to `src/map/standard.ts`). Each map is one file in `maps/` exporting a `Recipe`.

**Build.** A recipe normally creates `new City(W, H, LV, seed, G=3)` (`src/map/city.ts:62`), which owns a `World`, a `RoadNet` (`c.net`) and a seeded `Rng` (`c.rng`). It ends with `c.finish(counts, extraSpots)` returning a `GameMap` (`city.ts:631-682`), usually followed by `pl.finish(map)` and `tidy(map)`.
- A recipe may bypass `City` and build the `GameMap` literal by hand, as `maps/roadtest.ts:15-45` does (raw `World`, `RoadNet`, hand-listed spawns, empty spots/parking/props).

**GameMap.** `src/sim/gamemap.ts:9-17`: `{ world, nav, lanes, parking: ParkSpot[], spawns: P3[], spots: Spot[], paveCells: number[], props: PropPlace[] }`.
- `Spot = P3 & { cat: 'street'|'roof'|'high'|'car' }`.
- `ParkSpot = { x, y, z, h, type? }`.

**Compile.** `tools/compile-maps.ts:13-36` (`npm run maps`; also run by `npm run dev` and `npm run build`, `package.json`) loops `RECIPES`, then:
- runs `validateMap`, `encodeMap(r.title, map)` and `decodeMap` as a read-back check;
- writes `public/maps/<id>.map` and `public/maps/index.json` with `{ id, title, players, hidden, status, about, checksum, bytes, size }` (`hidden` is every map not listed in `maps/offered.ts`);
- exits non-zero on validator errors.

**Format.** `src/map/format.ts`: magic "BCBM", `MAP_VERSION = 3` (`:14`), then tagged chunks:

| Chunk | Contents | Lines |
|---|---|---|
| HEAD | w, h as u16; lv, ground as u8; name | `:73-77` |
| COLS | run-length columns | `:80-102` |
| SLOP | slope corner heights | `:105-114` |
| SOLD | free-form solids, JSON | `:117` |
| EDGE | edge masks and types | `:119-124` |
| PAVE | pavement cells | `:126-129` |
| PROP | props | `:132-135` |
| ZONE | zones, JSON | `:137` |
| LGRF | lane graph, JSON | `:138-143` |
| SOCK | parking, spawns, spots, JSON | `:144-148` |
| CSUM | FNV-1a checksum | `:150-153` |

- Decode demands an exact version match (`:161`) and skips unknown chunks (`:222`).
- `Nav` is rebuilt at load (`:226`).

**Load.** `src/main.ts:40-44` fetches `maps/<id>.map` and decodes it; `:49` fetches `index.json`.
- Selection (`:55-65`): `?map=<id>` wins, else the saved `settings.map` (default `'saltmarsh'`, `:32`). A hidden map loads only when named in the URL (`:58`).
- The menu picker lists non-hidden maps (`:479-480`), as does the private-match card (`:567-568`).

**Registering a new map.**
1. Add `maps/<id>.ts` and append it to `RECIPES` in `maps/index.ts:10`.
2. For online play, add the id to `MAPS` in `server/worker.ts:26` and to the `--maps` default in `server/node.ts:17`. `cleanSettings` rejects unknown ids (`src/net/lobby.ts:53`); `defaultSettings().map` is `'saltmarsh'` (`src/net/server.ts:38`).
3. If district zones should drive traffic and pedestrian mixes, add the district names to `DISTRICT_CLASS` (`src/sim/data/districts.ts:10-27`). The lookup is by zone name (`src/sim/sim.ts:375-378`).

**Player-count hints.** They live only in `Recipe.players`, copied to `index.json` (`compile-maps.ts:32`). `main.ts:47` declares the field, but no UI use was found. The lobby "Players" choice is a fixed 2/3/4/6/8 (`main.ts:575`).

**Bot-only tests.**
- Headless: `new Sim(map, { ...defaultCfg(), human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 77 })` then `sim.step()` (`tests/mapfile.test.ts:28-29`).
- `npx tsx tools/levelstats.ts <map> [players] [minutes] [mode]` (`tools/levelstats.ts:1-14`).
- `npx tsx tools/pace.ts <id> [bots]`.
- `npx tsx tools/mapdump.ts <id> [step]` prints an ASCII plan, socket counts and roof reachability (`tools/mapdump.ts`).
- In the browser: `?map=<id>` and `window.__game.advance(secs)` (`main.ts:981-999`).

## 2. Authoring vocabulary

Directions are 0 N (−y), 1 E, 2 S, 3 W (`src/sim/world.ts:112-114`). `Rect` is inclusive `{x0,y0,x1,y1}`. `c.use[]` holds `USE.Free/Road/Water/Built/Walk` (`city.ts:15`); `c.base[]` is the land surface height. "RNG" below means the result depends on `c.rng` draws, so adding or removing a call shifts everything after it.

### 2.1 City (`src/map/city.ts`)

**Terrain and bookkeeping**

| Method | What it does | RNG |
|---|---|---|
| constructor `:62-70` | Whole map starts as water: dirt at level 0, water slab at level 1 | no |
| `land(r, z=G, mat=Pavement)` `:86` | Solid ground with surface at z; clears above; use=Free | no |
| `water(r)` `:95` | Back to water | no |
| `paint(r, mat)` `:105` | Retop flat ground; never over roads | no |
| `walk(r, mat, z?)` `:110` | Paint (or `land` at z) and mark `Walk` so parcels will not build there | no |
| `reserve(r)` `:114` | Free becomes Built | no |
| `stair(x, y, dir, z)` `:118` | One stair cell rising one level towards dir from ground z | no |
| `tree(x, y)` `:124` | A cube of `Mat.Tree` on the ground: solid, and not walkable (`nav.ts:93`) | no |
| `afterRoads(pave=1)` `:130` | Marks the road footprint `Road`; free cells within `pave` become pavement `Walk` | no |
| `parcels(minSize=3)` `:148` | Greedy rectangles of Free land at one height; undersized ones become Walk | no |
| `lots(r, {min,max,alley,alleyMat}, fill)` `:174` | Recursive split with optional 2-wide alleys | yes |
| `each`, `i2`, `clearAbove`, `newId`, `needLadder(id)`, `publicRoof(id)` `:72-82` | Helpers; `publicRoof` requests parapet rails | no |
| `industrial: (x,y)=>boolean` `:583` | Switches the prop mix | — |
| `noSteps: Set` `:58` | Columns that never get roof steps | — |

**Stamps**

| Method | What it places | RNG |
|---|---|---|
| `building(r, storeys, tint, {access, yard, roof})` `:203` | Solid `Mat.Wall` block. With `access:'auto'` and ≤3 storeys, a 55% chance of an outside stair flight carved from one lot edge (needs lot ≥ storeys+2 by 4); otherwise ≤4 storeys queues a ladder. ≤4 storeys gets parapets unless `roof:false` | yes |
| `tower(r, podium, total, tint)` `:239` | Podium (ladder and parapets) plus a tower inset by max(2, min side/4) | no |
| `warehouse(r, tint, name)` `:255` | Hollow shed: perimeter wall one level high, roof at z+1, `Mat.Parking` floor, a 4-wide door in the middle of both short ends. Walk-through and drive-through. Pushes an `interior` zone. Ladder queued | no |
| `sheds(r, tint)` `:275` | 3×3 one-storey boxes every 4 cells on alley ground | no |
| `containers(r, ground)` `:289` | 3×1 stacks 1–3 high on a 5×3 pitch; 72% fill; a random stair beside 1-high ones | yes |
| `house(r, tint)` `:305` | 1–2 storey house inset in grass, wooden `Edge.Fence` round the lot with a one-cell gate mid-side, maybe a tree | yes |
| `carpark(r, fill=0.5)` `:321` | Parking surface plus random `ParkSpot`s | yes |
| `deckPark(r)` `:330` | Needs ≥14×8, else falls back to `carpark`. Raised deck with Lo/Hi car ramps, second tier if wide, fixed spots | fallback only |
| `park(r, trees=0.07)` `:348` | Grass plus random trees | yes |
| `plaza(r, mat)` `:352` | Paved walk | no |
| `market(r)` `:356` | Cobble plus 2×1 half-height stalls (`Shape.Slab`, `Mat.Container`), 70% fill | yes |
| `kicker(x, y, dir, width=2)` `:368` | Lo+Hi car ramp rising one level over two cells | no |
| `ladder(x, y, dir)` `:379` | `Edge.Ladder` from the ground at (x,y) up the neighbouring column to its top | no |
| `kerbParking(chance)` `:387` | Parking bays on pavement beside prio ≤1 lanes at street level, with gate, driveway and junction exclusions | yes |
| `openPockets(cut, maxWall=4)` `:551` | Cuts covered passages into, or fills, enclosed ground pockets | no |

**Finishing passes** (private; run by `finish`, no per-map switch)

| Pass | Rule |
|---|---|
| `roofRamps` `:435` | One stair between adjacent buildings whose roofs differ by one level; 85% per pair, random cell |
| `planks` `:464` | `Shape.Grate` bridge over a 2-cell non-road gap between equal roofs 2–4 storeys high; 12% per pair |
| `ladders` `:490` | One random ladder per queued building, from an adjacent `Walk` cell, wall ≤4 levels and solid cubes |
| `parapets` `:523` | `Edge.Rail` on `roofId` roofs where the drop to Road/Walk is ≥2, leaving ladder tops open |
| `scatterProps` `:590` | See section 3 |

### 2.2 RoadNet (`src/map/roads.ts`)

- **Kinds and priority** (`:7-8`): expressway 3, ring 3, avenue 2, street 1, oneway 1, service 0. Priority decides right of way. Kerb parking and traffic spawn avoid prio 0 (`city.ts:389`, `lanes.ts:520`).
- **`road(kind, x0,y0,x1,y1, {z, dir, piers})`** `:64`:
  - The long side is the travel direction unless `dir` is given.
  - One lane per cell of width; two-way roads keep right.
  - An odd width ≥3 leaves a `Mat.Plaza` median.
  - `oneway` and `ring` run all one way.
  - `z > ground` makes an elevated deck with concrete piers every `piers` cells (default 8, 0 for none), skipped over lanes below.
  - A crossing with a perpendicular road on the same level becomes junction cells (`:40-57`).
  - At ground level the road clears two levels above it (`:78`).
- **`ramp(kind, rect, up, zLow)`** `:107`: two-way, rises one level per two cells using Lo/Hi shapes on solid concrete. `IronFence` parapets are added at finish where there is a drop.
- **`roundabout(x0,y0,x1,y1, opts)`** `:137`: four one-way ring sides with a grass island.
- **`path(kind, pts, width, {z, closed, smooth})`** `:157`:
  - Catmull-Rom curve, or polyline with `smooth:false`.
  - Throws if the bend radius is under width/2 + 2 (`:167`).
  - Returns the sampled line.
  - Pushes a `deco` "road" zone for rendering (`:191`).
- **`rails(rect, z, type)`** `:212`: deferred; edges are placed only on level deck cells with a drop outside (`:225-237`).
- **`laneCells()`, `footprint()`, `build()`** `:31,34,242`.
- **Signals** are automatic: ≥3 exit directions and junction area ≥16 cells (`src/sim/lanes.ts:227`, bent variant `:281`).
- There is no bridge primitive. A bridge is a road over cells that were never `land`ed (the road call writes only the surface cube) plus `rails`. A tunnel is hand-set blocks (`maps/saltmarsh.ts:123-136`).
- No randomness.

### 2.3 Places (`src/map/places.ts`)

`new Places(c)`; call `pl.finish(map)` after `c.finish` to add queued props (`:97`). Each stamp takes `(r, face, name)`, where `face` is the side the front is on, and pushes a `place` zone with `params.kind`. Zones with a sign also carry `sx, sy, sz, face` (`:88-94`). Stamps are deterministic, except `motel` (it calls `c.building`) and `market` (it calls `c.carpark`).

| Stamp | Creates | Sim-facing params |
|---|---|---|
| `police` `:101` | 3-storey hall, iron-fenced yard with a 2-wide gate, cop cars and bike, ladder | `rx, ry`: respawn door after arrest |
| `hospital` `:129` | Slab up to 4 storeys, canopy, ambulances, tiled healing cross | `rx, ry`: respawn door after death; `hx, hy`: heal pad (`onfoot.ts:221`) |
| `fire` `:150` | Engine house with open bays, fire engines, hose tower | `rx, ry` (no reader found in the files examined) |
| `school` `:165`, `university` `:180` | Halls, fenced yard or quad, bus, scooters, climbable clock tower | `px, py` |
| `bank` `:204`, `court` `:217`, `museum` `:244`, `dealer` `:314`, `mall` `:332` | Columns, steps, terrace; glass showroom with cars and a person-only staff door; covered 2-wide arcade | `gx, gy` (museum also `gz`) |
| `cityHall` `:231`, `church` `:256` | Stepped dome; nave with a 6-level steeple and ladder | church: `px, py` |
| `cemetery(r, gateDir)` `:270` | Iron fence, half-height stones | — |
| `gas` `:280` | Canopy, `FuelBarrel` pumps, tanker | `px, py` |
| `bodyShop` `:297` | Shed with a 3-wide door | `bx0..by1`: repair bay (`driving.ts:567`) |
| `motel` `:348`, `site` `:358`, `substation` `:379`, `depot` `:390` | Car court; grate floors on posts with crane and ladder; fenced transformers with fuel; open bus shed | site, depot: `px, py` |
| `skate(r)` `:402`, `tower(r)` `:414`, `beachBar(x,y)` `:423`, `courtYard(r)` `:458` | Banks and grind rails; tank on legs; 3×3 hut; tiled court | skate, beachBar: `px, py` |
| `billboard(x,y,dir,text,colour,ink)` `:442` | Board on a 3-high post or on a roof | — |
| `diner`, `club`, `cinema`, `market(lot)` `:462-494` | Small lot fillers | — |

- Only `rx/ry` (police, hospital), `hx/hy` and the body-shop bay were found being read by the sim. Readers of `px/py/gx/gy` were not searched for (they are presumably in the AI code): not found.
- `moor(map, x, y, h, type)` `:504` adds a boat mooring after finish.

### 2.4 Shapes (`src/map/shapes.ts`)

Small stamps with no randomness.

- **`shrine`**: a wayside shrine, a block square.
- **`deco(kind, box, params)`** and **`flags`**: drawn only, never collide.
- Hills, ponds, water spouts, courtyards, gates and temples at any angle were removed on 2026-12-22 because no map used them. They are in the project's history (commit `49558be`, `src/map/shapes.ts`), should a neighbourhood want one.

### 2.5 Kathmandu (`src/map/kathmandu.ts`, `src/map/houses.ts`)

- `Kathmandu(c, sh)`: `building`, `stupa` (returns a function that hangs its flags), `stall`, `cow`, `pipal`, `hiti`, `poles`, `lights`, `washing`, `kite`, `post`. Each puts up what is solid and says how it is drawn.
- `mandap(c, x, y)` (`src/map/mandap.ts`): the Kasthamandap, 12 blocks across its steps and 13 across its eaves, its middle at x, y; open to walk through. It replaced the stepped temple (`pagoda`, `plinth`) on 2026-12-23. `chowk(c, court)` and `dhara(c, x0, y0)` stand beside it in the lab.
- `Houses(c).row({ x, y, turn, lots, signs, bazaar })`: a straight row of houses from its front's first corner, running along `turn` degrees. A lot is `[what, storeys, wide, deep, back]`, where `what` is `flat`, `gable`, `up`, `down`, `stair` or `alley` (a straight gap `wide` across). `bazaar: true` gives the hill bazaar's fronts, with a veranda and balcony.
- `Houses(c).street({ x, y, turn, parts: [[length, bend]...], half, right, left, signs, bazaar })`: both sides of a street that curves. Each house is turned to face the street and tapers evenly, so front and back are square to its own middle line and nothing is skewed. It returns `at(along, right)`, for placing lamps, tables and people. This is the way to bend a street.
- A row takes `parts` too, to bend, and `sway` (degrees) to stand its houses a little out of line. Both return `at(along, right)`.
- `Houses(c).lane(path, half, 'flags' | 'setts')` and `.pave(at, from, to, half, stone)` lay the street's stones along its own length. `street` and alleys do this for themselves.
- Leave 2.4 blocks or less between two level roofs that should be jumped across, and test it as `tests/kyard.test.ts` does. A stair of three storeys needs a house 4.25 deep.

### 2.6 Terrain primitives

- **Levels.** `land(r, z)` gives terraces at any integer height; Saltmarsh uses G+1 and sunken towpaths at G−1 (`saltmarsh.ts:40-45`).
- **Heightfield.** `heightfield(world, x0,y0,x1,y1, h(x,y), opts)` (`src/map/heightfield.ts:26`) makes arbitrary sloping ground from `Shape.Slope` cells, with corners quantised to 1/32.
- **Grades.** Walkable to grade 1.0, cars to 0.6, sliding above 1.15 (`src/sim/tuning.ts:18-22`).
- **Raw access.** `w.set`, `w.setEdge`, `w.setSlope`, `w.addSolid`, `w.zones.push` are public and used freely by recipes (`saltmarsh.ts:105-176`).
- **Shapes** (`world.ts:7-31`): Cube, full Ramp×4, Lo/Hi half ramps, Slab (0.5 high), Stair×4, Grate, Glass, Slope, Diag×4.
- **Materials** (`world.ts:33-40`), with grip values at `:43-47`.

### 2.7 Tidy

- `tidy(map)` (`src/map/tidy.ts:11`) removes edges through blocks, on no floor, across lanes, or rails with no drop. It drops props that are inside walls, overlapping, or in parking bays. It corrects sign heights and fills one-way pits, moving any sockets in them (`:68-111`).

## 3. Sockets

### 3.1 How they are produced

`City.finish(n: SocketCounts, extraSpots)` (`city.ts:631-682`):

1. Floods `Nav` from a ground-level lane segment (`:641-642`). The `!` on `lanes.segs.find` means **a City map with no ground-level road crashes here**.
2. Collects candidates from reachable Cube or Grate tops, excluding a 2-cell border (`:646-666`):
   - **street:** ground-height cells, not Road, open sky, with material Alley, Plaza, Grass, Wood, Dirt, Cobble, Sand, Brick or Stone.
   - **car:** `Mat.Parking` cells, covered or not, including decks.
   - **spawn candidates (`pave`):** `Mat.Pavement` ground cells under open sky.
   - **roof / high:** cells above base on a column with a building id, not Stairs. Height above base ≥3 is `high`, otherwise `roof`.
   - Free-form roofs have no `bId`, so they never become candidates. A map with such roofs passes their spots in as `extraSpots`.
3. Picks with `spread(cands, n, rng, avoid)` (`city.ts:19-40`): farthest-point sampling under the metric `hypot(dx,dy) + 2|dz|`, with a random first pick when `avoid` is empty, stopping when the best remaining distance is ≤2.5.
4. Output order: `spots = [...extraSpots, ...high, ...roof, ...street, ...car]` (`:667-672`); `spawns = spread(pave, n.spawns)` (`:673`).
5. Drops unreachable parking (`:675-679`), then `scatterProps` keeps 1.6 cells clear of sockets (`:594`, `:680`).

**Props** (`scatterProps`, `:590-628`):
- Deterministic: lamps on kerb cells where `(3x+5y)%9==0`; planters on avenue medians where `(x+y)%8==0`.
- Random per cell: hydrant, bin, sign on kerbs; bench (1.2%) and **Bollard (0.8%)** on Plaza; dumpster, bin, crate on Alley and Cobble; crate, barrel, fuel barrel, cone on industrial Parking, Dirt, Wood.

**Parking:** from `carpark`, `deckPark`, `kerbParking`, the Places stamps, and direct pushes.

### 3.2 What the Sim does with them

- **Pickup type** (`src/sim/sim.ts:92-104`): the k-th spot of a category gets `tables[cat][k % len]`. The tables are hard-coded in the constructor.
- **Respawn time** (`src/sim/rules.ts:38`) is by type class: weapons 20 s; up to `PT.Armor` 25 s; up to `PT.Double` 50 s; everything else 30 s.
- **Spawns** (`sim.ts:409-446`):
  - `placeSpawn` first tries a hospital or police door (`:394-407`).
  - Otherwise each spawn is scored by distance to the nearest player (ideal about 26, penalised under 14) plus a random 0–10.
  - Facing is random (`:446`).
  - Teams play no part.
- **Capture zones** (`makeZones`, `sim.ts:258-269`): the street-level spawn nearest the map centre, plus two spawns approximating a 40-block triangle. Radius is `CAP_R = 3.5` (`src/sim/defs.ts:230`).

### 3.3 Author control today

- **Position.** After `finish()` the arrays are plain data. A recipe may push, replace or clear `map.spawns`, `map.spots`, `map.parking` and `map.props`. Examples: `roadtest.ts:44`, `pad()` and `moor()` in `saltmarsh.ts:305-333`, `Places.finish`.
  - Passing counts of 0 to `finish` and listing everything by hand gives exact positions.
  - `extraSpots` gives exact positions with a chosen category.
- **Pickup type.** Indirect only, through category and order. `extraSpots` come first in their category's count, so the first hand-placed `high` spot is `PT.Invuln`, the second `PT.Invis`, and so on.
- **Vehicle type and heading.** Yes: `ParkSpot.type` and `h`.
- **Prop type and heading.** Yes, by pushing a `PropPlace` after finish.
- **No control over:** per-spot type, respawn time, spawn facing, spawn team, capture-zone location, timed power items.

### 3.4 What must change for explicit sockets

| Need | Changes |
|---|---|
| Pickup type and respawn at a cell | Add `type?` and `respawn?` to `Spot` (`gamemap.ts:9`). Emit them in `encodeMap` SOCK (`format.ts:147`); decode already passes JSON through (`:221`). Sim constructor uses `s.type ?? table` (`sim.ts:100-104`). Add `respawn` to `Pickup` (`defs.ts:184-187`) and use it in `rules.ts:38`. Add a City helper, for example `c.pickup(x,y,z,type,respawn)` |
| Spawn with facing and team | Add a `Spawn = P3 & { h?, team? }` type for `GameMap.spawns` (`gamemap.ts:12`). Emit in `format.ts:146`. `spawnPlayer` filters the pool by `p.team` and sets `c.h` (`sim.ts:416`, `:446`). Bots read `map.spawns` at `src/sim/ai/bots.ts:41` and `:424-425` |
| Capture zones | New `GameMap.capZones?: {x,y,z,r}[]` in SOCK or a new chunk. `makeZones` uses them when present (`sim.ts:258`). The `:418-421` logic that keeps spawns near zones still applies |
| Timed power item | New socket kind with a first-spawn delay and period, a `Pickup` field for the next time, and a HUD announcement. The snapshot sends only active bits (`server.ts:496-501`), so a countdown shown on clients needs the time on the wire or computed from the synced match time |

**Versioning.**
- Optional JSON fields in SOCK do not break old readers, and unknown chunks are skipped, so `MAP_VERSION` need not change for reading. Bump it anyway if old game code must refuse new files (`format.ts:161` is strict equality).
- The network constraint matters more. Server and client each build pickups and capture zones locally from the map, in map order. Only active bits and owner/progress are sent (`server.ts:400`, `:496-501`; `client.ts:213`, `:241-247`).
- The map checksum is compared at join (`client.ts:129`), which catches different files but not different code reading the same file.
- So any change to how the Sim derives pickup types or zones needs a `PROTO` bump (`src/net/protocol.ts:15`, now 8).
- Spawn facing and team are server-only, since replicas spawn nothing (`sim.ts:108`), so they have no wire impact.
- `tests/mapfile.test.ts:21` checks only socket counts; extend it for the new fields.

## 4. Zones

- **Type** (`world.ts:58-67`): `Zone { type, name, x0,y0,x1,y1, l0,l1, params? }`. `zoneAt` returns the first match in array order (`:569-575`).
- **Types with code behind them:**
  - `district`: HUD, minimap labels (`src/render/hud.ts:386-390`), traffic and pedestrian class by name.
  - `neighbourhood`: HUD only.
  - `place`: sim services, roof signs, billboards.
  - `interior`: cutaway.
  - `deco`: drawing only.
- **Declared but with no reader found:** `traffic`, `pedestrian`, `novehicle`, `hazard`, `mode`, `police`, `audio`.
- **HUD** (`hud.ts:271-281`): every 20 frames it looks up the district and neighbourhood. On change, except the first time, it shows the neighbourhood name large with the district small, or the district alone, for 2.4 s.
- **Cutaway** (`src/render/renderer.ts:472-493`): geometry over the player dissolves when there is a ceiling within 9 above and either the player is in an `interior` zone or ≥5 sample points around them are covered.
  - `params.radius` sets the dissolve radius (default 7).
  - A roofed space therefore works without a zone. The zone makes it reliable for narrow passages and sets the radius.
  - `warehouse`, `courtyard` and `openPockets` add their own interior zones.

## 5. What blocks what

**Cells.**
- Cube, Glass and Grate are full solids.
- Characters step up 0.36 without jumping (`CLIMB`, `src/sim/nav.ts:20`).
- Jump apex is about 0.8 (vz 4.9, gravity 15; `defs.ts:9`, `src/sim/onfoot.ts:200`). So a Slab (0.5) is hopped on to, and a full cube (1.0) is not reachable by jumping (inferred). The only mantle found is climbing out of water (`onfoot.ts:512`).
- Cars climb steps up to 0.5 (`CAR_STEP`, `tuning.ts:15`; `src/sim/driving.ts:34-77`). A Slab is drivable, a cube is a wall, Lo/Hi half ramps are drivable, and full-grade Stairs block cars (`driving.ts:68-75`).

**Edges** (`world.ts:52-54`, `:508-515`). There is one edge type per cell per level, shared by all its sides (`world.ts:173`).

| Edge | Height | Characters | Cars | Shots |
|---|---|---|---|---|
| Rail | 0.5 | Cleared from 0.25 up, so jumpable; nav treats it as a +1.5 cost roll-over | Blocked; broken at ≥6 blocks/s (`driving.ts:256`) | Pass |
| Fence | 1.0 | Blocked | Broken at ≥6 | Pass |
| IronFence | 1.0 | Blocked | Blocked, unbreakable | Pass |
| Wall | 1.0 | Blocked | Blocked | **Blocked** |
| Door | 1.0 | Pass | Blocked | Blocked |
| Ladder | — | Climb link | — | Pass |

No map tool places `Edge.Wall` or `Edge.Door`; no use was found outside world, nav, tidy and the renderer.

**Props** (`src/sim/data/props.ts`).
- Characters collide with everything except cones (`src/sim/props.ts:169-181`).
- `Planter` and `Bollard` are `PC_SOLID` with no break path, so they stop cars (`props.ts:124-150`).
- Shots are stopped only by Dumpster and Planter; crates and fuel barrels are hit and break (`src/sim/projectiles.ts:223-235`).

**People in, cars out: existing options.**
- Stairs or any 1-level rise without a car ramp.
- A one-cell gap: cars are about 0.8–0.9 wide (`src/sim/data/vehicles.ts:32-38`), and the dealer's staff door relies on this (`places.ts:320`). Bikes were not checked.
- An IronFence with a gap. The built-in gates are 2 wide, which cars fit.
- A sunken or raised level reached by `c.stair`.
- A line of Bollard props pushed into `map.props` by hand: radius 0.14, so about two per cell are needed to close a gap to cars.
- There is no bollard edge type, no bollard-row helper, and the `novehicle` zone is unimplemented.

**Low cover that stops bullets and can be jumped: effectively missing.**
- The muzzle is at feet + 0.5 (`src/sim/weapons.ts:90-92`) and a Slab's top is exactly +0.5 (`solidAt` uses `z < l + 0.5`, `world.ts:467`), so a slab at the shooter's level appears not to stop shots (inferred; verify).
- Rail and Fence pass shots. `Edge.Wall` stops shots but cannot be jumped.
- Planter (radius 0.3, height 0.5) is the only jumpable shot-stopper, and it is a point, not a wall.

**Breakables.**
- `Shape.Glass`: shots (except flame), explosions and cars above speed 3 (`driving.ts:321-343`, `:595`).
- Rail and Fence edges: cars.
- Props of class `PC_BREAK`, Crate and FuelBarrel (explodes).
- Breaks are recorded in `sim.broken` for late joiners (`sim.ts:289`).

## 6. Roofs

**Heights.** Level indices run 0..lv−1 with G=3. Saltmarsh has lv=12; Kathmandu Yard has 18. Category `roof` is 1–2 above base and `high` is ≥3 (`city.ts:663-664`).

**Ways up.**
- `building()` own stair flight: ≤3 storeys, 55% chance.
- Auto ladders: one per queued building, wall ≤4 levels, placed at random (`city.ts:490-520`).
- Explicit `c.ladder(x, y, dir)`.
- `roofRamps` and `planks`: random, see 2.1.
- `c.stair`, hand-set stairs, containers' random stair, `deckPark` ramps, `kicker`.
- Free-form: `fab.house({stair:true})` and plinth steps.

**Nav rules** (`src/sim/nav.ts`).
- Ladder link cost 1 + 2 per level (`:282-291`).
- Drops: ≤0.57 walked; ≤1.45 cost 2.5; ≤2.05 cost 4.5 (`fallSafe` is 2.2); deeper only down a ladder (`:312-321`).
- A rail blocks any drop beyond a step (`:313`).
- Grid jump link (`:325-336`): across exactly one gap cell (a drop over 1.45, or water) to a surface within ±0.3 of the same height, with clear headroom and no fence on the landing. Cost 3.4. This is what makes 2-cell... no: a **1-cell** gap between equal roofs is jumpable for bots, while the 2-cell gaps need a plank.
- Free-form roofs: `jumpLink` (`:213-258`) handles running jumps of variable width between flat solids, from sprint-jump physics. Tiled or `roof:true` solids are never routed over.
- Sockets on roofs must be reachable both for `finish` and for `validateMap`.

## 7. Limits, costs and test constraints

**Size limits.**
- HEAD stores w and h as u16 and lv as u8 (`format.ts:74`).
- Prop positions are u16 at 1/128 and network positions are u16 at 1/128 (`protocol.ts:29-30`), so **x and y must be under 512**.
- Prop z is u8 at 1/8, so under 32.
- `bId` is Uint16 (65535 buildings).
- Slope corners span ±4 blocks.
- Solids per cell are capped at 255 and solid indices are Uint16 (`world.ts:190`, `:222`).

**Memory.** World is 6 bytes per cell. Nav allocates about 30 bytes per cell of W·H·LV (`nav.ts:48-50`): 192×192×12 is about 13 MB for Nav.

**File sizes** (`public/maps/index.json`): saltmarsh 638 kB, Solids and curved lanes are JSON and heavy.

**Sim cost and budgets.** The per-map suites accept under 0.9 ms per tick (`tests/kyard.test.ts`). Traffic count scales with `lanes.totalLen / 45` (`src/sim/ai/spawn.ts:207`).

**`validateMap`** (`format.ts:230-257`):
- at least one spawn, and the first spawn on walkable ground;
- every spawn, spot and non-boat parking spot reachable on foot from spawn 0;
- boat moorings on water;
- every lane segment has an exit and junctions at both ends (so **no dead-end roads**; cul-de-sacs must loop);
- every junction has ways in and out;
- all junctions mutually reachable.
- A map with zero lanes passes the validator, but `City.finish` cannot build one (section 3.1).

**Tests that enumerate `RECIPES`**, so a new map is automatically subject to them:
- `tests/mapfile.test.ts:12-39`: two builds byte-identical (so use only `c.rng`, never `Math.random` or `Date`); round-trip equality; corrupted file rejected; a 90 s six-bot match identical across two loads and across two builds.
- `tests/placement.test.ts:11-73` (all but `roadtest`): parked vehicles on level ground and not overlapping props, each other or edges; spawns on level ground and not in props or under cars; pickups on level ground (a raised slab is allowed), not in props, not sharing a spot; props on level ground, not overlapping, not in lanes.

**Other tests.**
- `tests/audit.test.ts` has a list of the maps it looks over: add a new one to it.
- Several suites hard-code `saltmarsh` or `miami` (`tests/jumps.test.ts:7`, `tests/life.test.ts:12`). Rebuilding Saltmarsh under the same id will disturb them.
- Roads: curved paths throw on tight bends (`roads.ts:167`). Signals need junction area ≥16.

## 8. Gaps for a hand-authored arena

1. **Explicit sockets.** No pickup type or respawn per spot, no spawn facing or team, no authored capture zones, no timed power item (section 3.4). Type control today is an ordering trick.
2. **Road-free or road-light maps.** `City.finish` requires a ground-level lane (`city.ts:641`), and dead-end roads fail validation. An on-foot arena must be hand-assembled like `roadtest`, losing the finishing passes and socket candidates.
3. **Deterministic finishing.** `roofRamps` (85%), `planks` (12%) and `ladders` (random cell) cannot be switched off or pinned per map. Every stamp that draws from `c.rng` shifts all later draws, so editing one lot reshuffles the map. No per-feature sub-seeds.
4. **No explicit plank, catwalk or bridge call**, and no "ladder here, up to level N" for non-building columns. They are possible with raw `w.set(…, Shape.Grate)` and `w.setEdge`, but there are no helpers.
5. **Low cover.** No jumpable bullet-stopping wall. Slab likely passes shots at muzzle height, `Edge.Wall` is full height, and there is no half-wall edge or cover prop with length.
6. **Vehicle exclusion.** No bollard edge or row helper, `novehicle` zones are unread, and the built-in gates are 2 wide.
7. **Doors and interiors.** `Edge.Door` and `Edge.Wall` exist in collision but no tool places them. Only `warehouse`, the mall arcade, the dealer and the body shop are enterable; there are no multi-room interiors and no interior stairs helper.
8. **One edge type per cell per level**, so a rail and a fence cannot meet on one cell.
9. **Roof sockets on free-form solids** are not candidates and must be fed in by hand.
10. **Player-count hints are unused in the UI.** There is no per-map default for seats, bots, traffic or police, no list of supported modes, and no thumbnail. The server map lists are hard-coded in two files.
11. **No visual editor or ASCII-plan importer.** Maps are code with inclusive rectangles. `tools/mapdump.ts` is the only quick preview, and `--watch` does not rebuild (`compile-maps.ts:42`).
12. **Mode anchors and declared zone types** (`mode`, `hazard`, `traffic`, `pedestrian`) have no implementation. Traffic and pedestrian mix depend on a district-name table in sim code.
13. **Spawn rules in the spec are not enforced.** Spawn candidates are only open-sky `Mat.Pavement` cells; there are no line-of-sight or distance-to-power-item rules, and no spawn-pocket concept.
14. **The audit test must be extended by hand** for a new id.
