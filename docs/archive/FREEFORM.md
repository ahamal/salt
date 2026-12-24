# Free-form world: buildings at any angle, round things round, streets that wander

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The plan for buildings at any angle, since built. Its last part says what was built.

Status: built, 2026-12-08. Part 5 at the end records what was built and where it differs from the
design. Written 2026-12-07 after the first Kathmandu (`docs/archive/HIFI_WORLD.md`).

## 1. Review: why the first Kathmandu still looks like a grid

The slope work made the *ground* free (hills, domes, roofs). It did not make *walls* or
*plots* free, and those are what the eye reads as a city's pattern.

| What is square | Why, in the code |
|---|---|
| Every wall runs north-south, east-west, or at exactly 45 degrees | A wall is the side of a cell (`Shape.Cube`) or a cell cut corner to corner (`DiagXX`). There is no other kind of solid. |
| Boudha's platform is a square with square steps | `plinth()` is cubes. The dome is a height field on a one-block lattice, so its rim is jagged strips and its base is a staircase of cells. |
| Houses are rectangles in rows | `City.parcels()` cuts free land into axis-aligned rectangles and `lots()` halves them. Every stamp takes a `Rect`. |
| Lanes between houses are straight and meet at right angles | They are the gaps `lots()` leaves between rectangles. |
| Curved roads have stepped edges, and pavements follow the steps | `RoadNet.path()` bends the *lanes*, but the asphalt is whole cells, and `afterRoads()` paves the cells beside them. |
| Most of Kathmandu's roads are rectangles anyway | I laid only the Ring Road and one bazaar road as curves. |

So the engine cannot yet express "a ring of thin houses round a round stupa, with lanes leaving
at odd angles". It needs a second kind of solid, and the map builder needs a way of making
plots that are not rectangles.

## 2. The approach

Keep the cell grid for what it is good at (ground, terrain, water, the old maps) and add
**free-form solids** beside it. Then build the city's fabric from a **street graph and seeded
plots** instead of rectangles.

Rejected alternatives:
- *Smaller cells.* Still stepped, and 8 to 64 times the memory and path-finding cost.
- *Replace the grid with polygons everywhere.* Throws away two working cities and every test.
- *Draw it round but collide square.* Breaks the rule this engine was rebuilt on: what is
  drawn is what collides.

### 2.1 Solids

A solid is a **convex polygon in plan, between a bottom height and a top**. The top is one of:

| Top | Surface | Used for |
|---|---|---|
| flat | one height | houses, terraces, platforms, walls, posts |
| plane | a tilted plane (`z = a + bx + cy`) | stairs and ramps in any direction, each face of a pitched roof |
| dome | a true spheroid over a circle (`z = z1 + H * sqrt(1 - (d/R)^2)`) | stupas |
| cone | straight taper to a point or a ring | spires that are solid, tower caps |

- Round things are polygons of 16 to 32 sides (a drum, a round platform, a round tower). At
  one block being 2.4 m, a 24-gon of radius 8 is within 0.07 of a block of a true circle.
- Shapes that are not convex (an L-shaped house, a courtyard ring, a platform with corners cut)
  are several convex solids that share a `group` id, so they are drawn, hidden by the cutaway
  and named as one building.
- Stored in `World.solids`, with a per-cell index of which solids touch each cell, so a query
  only ever looks at the few solids near it. Maps with no solids pay one null check.
- Saved in a new optional map chunk (`SOLD`). Old maps have none and stay byte-identical.

### 2.2 What every system does with a solid

| System | Rule |
|---|---|
| Height queries (`surface`, `stackTop`, `solidAt`, `ceiling`) | The answer is the highest of the grid's answer and each solid the point is inside (in plan) whose bottom is not above the probe. Everything that already goes through these works: falls, shots, props, helicopters, ground-following. |
| People | The body is a circle against the polygon's edges, exactly, where the solid stands more than a step above their feet. They slide along a wall at any angle (the diagonal-wall code, generalised). Tops are walked on; a plane top steeper than 1 in 1 is not climbed, a dome's steep part is slid off (the existing slope rules, fed by the solid's own gradient). |
| Cars | `boxVsPoly`: the triangle contact I wrote for diagonal walls, for any convex polygon. An edge shared with a neighbouring solid of the same height never pushes (worked out when the map is built), so a row of houses is one wall with no seams. |
| Shots and sight | A ray against the solids near it, exact at the wall face, not sampled every 0.2. |
| Walking routes | The route graph stays one node a cell. A cell is a node if a person fits at its middle; two neighbours are linked if a person can walk the line between them. A roof is a node at its own height. Lanes are therefore at least **2 blocks** wide, so the cells down a lane at any angle always connect. |
| Ladders, rails, doors | Stay on the grid. A free-form building that needs a way up gets a stair solid (a plane top) against its wall, at whatever angle the wall is. |
| Drawing | Each solid is drawn as itself: walls with the window texture running along them, the top as a fan, a dome as a smooth cap. One merged mesh, through the same cutaway. |
| Audit | A solid must stand on ground or on another solid; no two solids may overlap except by sharing a wall; every lane and yard must be reachable. |

### 2.3 Roads that look curved

Physics already follows the curve. The picture does not. A curved road's asphalt, kerb line and
pavement are drawn as **smooth ribbons** along the road's own line, laid over ground cells that
are all plain paving. Buildings are set back from the road's line by distance, not by cells, so
frontages follow the bend.

### 2.4 Making the fabric: streets first, then plots

A new builder, `src/map/fabric.ts`, replaces `parcels()` and `lots()` for free-form districts.

1. **Street graph.** Roads and lanes are lines of points with a width: traffic roads (existing
   `path()`), and **lanes** for people and bikes (new: 2 to 3 blocks wide, no traffic lanes).
   A district's lanes are grown, not drawn: from seeds on its squares and main roads, each
   lane sets off in a random direction, wanders (a small random turn every few blocks), forks
   now and then, and stops when it meets another street or the district's edge. Seeded, so the
   same map every time.
2. **Open ground.** Squares are polygons or circles, not rectangles.
3. **Plots.** Scatter points over what is left, a set distance apart (about 4 blocks in the
   bazaar, 7 in Thamel). Each point's plot is the ground nearer to it than to any other point
   (its Voronoi cell: always convex, never a rectangle), cut back by every street and square
   near it. Tiny slivers are dropped and become yard.
4. **Houses.** Each plot becomes one solid, its walls on the plot's edges (touching its
   neighbours, as the old town's houses do), 3 to 5 storeys, with a flat top or a pitched roof
   of plane-topped solids. A share of plots are left as small yards and courts.
5. **Rings and rows.** Where houses face something (the ring round Boudha, a square's sides),
   plots are wedges or strips facing it, thin and tight, broken by the lanes that leave.

### 2.5 Kathmandu rebuilt on it

- **Boudha**: a stepped round platform (three terraces, each a 20-sided polygon, with stair
  solids on four sides), a round drum, a true hemisphere, the gilded crown and spire. A ring of
  thin houses pressed together round a circular paved walk, and five or six narrow lanes leaving
  at uneven angles into a tangle of plots.
- **The old town** (Asan, Indra Chowk, Durbar Square, Patan, the Bhaktapur square): grown lanes
  and Voronoi plots; squares of irregular shape where lanes meet; temples keep their square
  plans (they are square in life) but stand at whatever angle their square gives them.
- **Thamel**: the same method with bigger plots and straighter lanes.
- **Roads**: every road a curve. Kantipath and Durbar Marg bend a little; New Road is the one
  dead-straight street, as it is in the city. The valley's edge is hills, not a line of trees.
- **Swayambhu, the pond, the tower**: round where they are round.

### 2.6 What does not change

- Saltmarsh, Miami and the test maps: no solids, same bytes, same test output.
- The simulation stays deterministic and free of the renderer.
- Sacred places stay indestructible, with nothing to pick up on them.

## 3. Build order (engine first, then a test map, then the city)

| # | Stage | Proof |
|---|---|---|
| 0 | Baseline of every existing output | reproducible |
| 1 | Solids in the world: storage, index, height queries, map chunk | `solids.test`: heights exact on flat, plane, dome and cone tops; file round trip |
| 2 | People, shots, props against solids | never inside a wall at any angle (under 0.012 of a block); slides along it; bullet stops at the face |
| 3 | Cars against solids | under 0.035 of a block at 8 angles; no catching along a row of 20 houses at mixed angles |
| 4 | Walking routes over and between solids | routes through a 2-block lane at 0, 17, 33 and 45 degrees; up a stair solid on to a roof |
| 5 | Drawing solids and road ribbons | screenshots; no faces sharing a plane |
| 6 | The fabric builder: grown lanes, plots, houses, rings | every plot reachable; no solids overlapping; same seed gives the same bytes |
| 7 | A hidden test map: a round stupa in a ring of houses with lanes out, a bent row, a tangle | bots reach the stupa's top terrace and a roof; a death at least every 15 s; under 0.5 ms a tick |
| 8 | Kathmandu rebuilt | the existing Kathmandu checks, plus: under 15% of wall length within 3 degrees of the grid axes in the old town |

Budgets for Kathmandu stay as they are: a death at least every 10 s, at most 3 stuck events a
match, under 0.5 ms a tick.

## 4. Risks

- **Cost.** Dense plots mean thousands of solids. The per-cell index keeps each query to a
  handful, but this is the stage most likely to need a second pass for speed.
- **Bots in tight lanes.** One node a cell is coarse for a 2-block lane on the slant. If bots
  jam, the fix is a finer route grid in free-form districts only.
- **Cars in the old town.** Lanes 2 blocks wide take a scooter, not a bus. Traffic stays on
  the roads; lanes are for people and bikes, which matches the city.
- **Roofs.** Pitched roofs on arbitrary convex plots are simple (planes rising from each wall
  to a ridge point); they will not be architecturally exact.

## 5. As built (2026-12-08)

All nine stages were built, engine first: solids in the world, then people, cars and routes
against them, drawing, the fabric builder, a test map, and Kathmandu rebuilt on it.

### Results

| Check | Result |
|---|---|
| Existing maps (Saltmarsh, Miami, Legacy, Road Test) | Compiled files byte-identical; every existing test and soak prints what it printed before. Miami costs the same per tick. |
| Test suites | 22, all passing. New: `solids` (the engine), `fabric` (the test map) |
| Map audit | 0 things wrong on all five audited maps, now including: no house inside another, no house without ground |
| A person against a wall at 17, 33 and 61 degrees | goes in 0.000 of a block, and slides along it |
| A car against walls at eight angles | goes in 0.026 at most |
| A car scraping a bending row of twenty houses | loses no more speed than along a straight wall |
| In a two-minute bot match on the test map | nobody on foot and no vehicle is ever inside a house wall |
| Fabric Test map | 232 houses of 4 to 12 sides; 8% of wall length within 3 degrees of the grid; a death every 4.4 s; no stuck bots; 0.26 ms a tick |
| Kathmandu | 643 houses, 12% of wall length within 3 degrees of the grid; every traffic lane bends; a death every 5.3 s; 1.25 stuck events a match; 0.40 ms a tick; 70% of traffic moving |

### What Kathmandu is now

- **Boudha** is round: three many-sided terraces with steps on the four quarters, a drum, a
  true half-sphere, the gilded crown and spire, in a ring of thin wedge houses broken by five
  lanes that leave at uneven angles. People walk round it clockwise.
- **Swayambhu**'s stupa is round too, on its hill.
- **Every road is a curve**, drawn as a smooth ribbon with a kerb line. New Road is the one
  straight street.
- **Squares and parks are polygons of whatever shape they are**, not rectangles.
- **Every district is grown**: lanes wander and fork from the roads, and each house stands on
  its own plot, pressed against its neighbours. Thamel and the modern streets are concrete and
  flat-roofed; the old town is brick with tiled roofs; Lazimpat, the west bank and the Teku
  yards are buildings standing free in their plots.

### Where it differs from the design

- **Tops.** There is no separate cone: a tent top on a round plan is one. A tent is also the
  tiled roof of a house (one solid a house, not a roof of several).
- **Stairs to roofs** are a strip of the house's own plot along its street side, rising to
  the roof. Routes are planned only over roofs that have one; any other roof can be run
  across but is not a place a bot is sent, since there is no walking off it.
- **Walled-in scraps** between plots are built over (`Fabric.seal`): a blind infill with a
  roof nobody stands on. Kathmandu has about 800 such cells.
- **Shots and sight** still sample the world every fifth of a block; the exact ray against a
  wall face was not needed (a bullet stops within 0.15 of the face).
- **House fronts** along a curved road are a few straight walls (the road is taken in
  two-block pieces), not a curve of slivers.
- **Short road ends** left where one road runs a little past another are dropped by the lane
  builder, so a recipe need not end every road to the half block.
- **The temples stand at any angle** (added 2026-12-08): `plinthAt`, `pagodaAt` and `shikharaAt`
  in `src/map/shapes.ts` build the platform, storeys and roofs from solids. Their steps stand
  out from the platform at 0.8 of a stair's steepness, and routes are planned over the top
  tier only. Kathmandu's eight temples are turned between 8 and 33 degrees. The courtyards,
  the pond's island temple and the white tower are still on the grid.
- **The valley's edge is still a line of trees.** The Ring Road runs too near the map's edge
  to put hills outside it.
- **Plot size is one size citywide** (about 4.5 blocks apart), since plots from separate
  scatters would overlap where districts meet. Districts differ in height, material and
  whether the house fills its plot.

### Rough edges

- Traffic on Kathmandu is 70% moving: unsignalled T-junctions on to the avenues queue.
- Some blocks are thinly built where roads and lanes leave little room for plots.
- Pickups and spawns are on the ground only; none are placed on free-form roofs.
- A dome's shaded side is flat grey: smooth shading has nothing to catch the light there.
- Not played by hand: every check is a headless test or a screenshot.

### Playability pass (2026-12-08)

- **Rooftops.** A house's steps now run the whole width of its plot along its street side,
  with a level landing at the top, and a house too tall for its plot to carry steps is built
  lower. `Fabric.seal` then works out which flat roofs form a network joined to the street
  both ways (by steps, across to neighbours of the same height, down to ones low enough to
  step off) and routes are planned over those only. Kathmandu: 61 houses with steps, 40
  roofs on the routes (it was 3).
- **Pickups on roofs.** `Fabric.roofs` lists a spot on each such roof; Kathmandu puts 26
  pickups on them. None are left on the fenced institutions' roofs.
- **Thin blocks.** A second, closer scatter (`Fabric.infill`) builds smaller houses in the
  gaps the first left. Kathmandu: 677 houses (it was 641).
- **Signals** wherever a road meets an avenue, not only at the largest crossings: 20
  signalled junctions on Kathmandu (it was 3).
- **Off the routes.** Somebody who has run on to a tiled roof, where no route goes, is found
  the nearest route up to three cells away, so a bot there walks back instead of standing.
- A flight of steps stops rising at the floor it leads to (a plane top may carry a cap).

Measured on Kathmandu after it: a death every 5.2 s, 2.3 stuck events a match, 0.37 ms a
tick, audit clean. Traffic is 64% moving at any moment: the signals bound how long anything
waits (27 s at most) but a car at a red light counts as stopped.

### Roofs for bots (2026-12-08)

- **Running jumps.** The pathfinder links one flat roof to another across a lane where a
  sprinting jump carries (`Nav.jumpLink`): the roof ends, there is a real gap, and the roof
  opposite, at this height or lower, runs on under where the jump comes down. A sprinting jump
  is always the same throw, so the walker lines up, runs at the edge, jumps at the last step
  and trims the landing in the air. A route point reached this way carries `j`.
- **High ground.** A bot with a gun and nobody within nine blocks goes up to the nearest roof
  there is a way on to, shoots at whoever comes within range below, and works along the roofs
  towards the nearest enemy. With nobody to shoot at it stays a few seconds and comes down.
  Maps with no free-form roofs are untouched.
- **Roofs on the routes** are now surveyed counting the jumps, and again without them: a roof
  that can be walked on to can always be walked off.
- **Gaps between houses.** `Fabric.seal` goes over the ground at a quarter of a block and
  builds over every spot a body could drop into and not walk out of, however narrow. Among
  flat-roofed houses the fill comes up level with the tallest neighbour (more roof, and often
  a way across); among tiled ones it is the blind pillar it was.
- Three faults this turned up, fixed for every map: a bot kept walking to a pickup it could no
  longer use, got back into a car that would not move, or stood in a doorway-sized notch
  being routed from the far side of the wall.

Measured (8 bots, four five-minute matches each): Kathmandu a death every 4.6 s, 0.8 stuck
events a match, bots on a roof for about a tenth of their time on foot, 7 to 11% of kills
involving height. Fabric Test: every 4.5 s, 1.0 stuck, a quarter of their time on roofs, 16
to 22% of kills. Jumps are rarer on Kathmandu (11 places) than on Fabric Test (25) because
most of its house-to-house gaps are now walked across.
