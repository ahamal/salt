# Free-form world: buildings at any angle, round things round, streets that wander

Status: design, not started. Written 2026-12-07 after the first Kathmandu (`docs/HIFI_WORLD.md`).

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
