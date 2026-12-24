# Physics and collision — engine notes, diagnosis and redesign

> **Archived 2026-12-22. Kept for the record, not kept up to date.** How the collision and driving engine was redesigned, with its measurements. Parts 6 to 8 describe it as built and are still the best account of it.

Written 2026-12-07, before the rework it describes. Part 1 records the engine as it stood,
part 2 every patch made to it so far, part 3 what was measured to be wrong, part 4 the
design that replaces the weak parts, part 5 the build order and tests. Part 6 is filled in
after the build with what was actually done and measured.

Units: one block is one unit; z is up; the simulation runs 60 fixed ticks a second
(`DT = 1/60`). All of this lives in `src/sim/` and uses no browser calls.

---

## 1. The engine as it stood

### 1.1 What the world is made of (`sim/world.ts`)

- A grid of columns, each a stack of blocks one unit wide and one tall. A block has a shape
  and a top material. Shapes: cube, full ramp (rises 1 over one block), half ramps (a low
  half 0 to 0.5 and a high half 0.5 to 1), slab (0.5 high), stairs (the same surface as a
  full ramp, drawn stepped), grate, glass.
- Thin **edges** sit on the boundary between two cells and take no floor space: rail (0.5
  high), fence, iron fence, wall, ladder, door.
- Queries everything else is built from:
  - `surface(x, y, zTop)`: scanning down from `zTop`, the height of the first surface. If the
    answer is above `zTop` the point is inside something solid. It looks at one level only:
    for a wall three blocks high it reports the top of the block at `zTop`'s level, not the
    top of the wall.
  - `solidAt(x, y, z)`, `ceiling`, `raycast` (steps of 0.2 along a line), `los`.
  - `edgeAt`, `edgeStops(type, base, z, mover)`, `edgeBlocks(x0, y0, x1, y1, z, mover)`.

### 1.2 The bodies

| Body | Shape used for collision | State |
|---|---|---|
| Person | circle, radius 0.2 | position, height, velocity, grounded, climbing, roll, stun |
| Car | against the world: 3 or 4 circles along the centreline, radius half the width less 0.04. Against cars and people: the drawn rectangle with corners rounded by 0.2 | position, height, heading, velocity, vertical speed, spin, pitch, roll, on-roof state |
| Prop | circle of the prop's radius; long props (bench, dumpster) a rounded bar | position, velocity (flat only) |
| Shot | a point | position, velocity, life |

### 1.3 Order of one tick (`Sim.step`)

1. Respawns, then bot and AI inputs.
2. Every person: `updateChar` (move, ground, ladders, weapons, getting into cars).
3. People against people: `collideChars`.
4. Every car: `updateCar` (engine, steering, horizontal move against the world, ground and
   falling, props).
5. Cars against cars: `collideCars`. Cars against people: `collideCarChars`.
6. Props, shots, fire and mines, pickups, wanted level, match rules.

### 1.4 A person against the world (`canMove`, `updateChar`)

- A move to a new spot is allowed if the surface under the new centre and under four points
  (east, west, north, south at the radius) is no higher than a step (0.36 on the ground, 0.15
  in the air). A side already touching a wall does not veto a move away from it.
- Thin edges: `edgeBars` treats the body as a circle against each edge line; a move is
  barred if the centre would cross or the body would go further in. `edgePush` eases a body
  that is astride an edge back out.
- If the whole move is barred, the x part alone is tried, then the y part, else the person stops.
- Ground: `surface` under the centre; step up to 0.55; otherwise fall under gravity 15, with
  fall damage past 2.2 blocks.

### 1.5 A car against the world (`updateCar`, `carFits`, `carEdgeBlocked`)

- The new pose is **tested, not resolved**: `carFits(pose)` asks whether any of the body
  circles has a blocked point at east, west, north or south of its centre. A point is blocked
  if the surface there is more than a step (0.6) above the car's own height, with an
  allowance that grows uphill when the car or the point is on a slope, and a rule that makes
  the flank of a ramp a wall.
- Thin edges are a second test of the same circles (`carEdgeBlocked`), with rails and light
  fences breaking at 6 blocks/s.
- If the full move with the new heading fits, it is taken. Otherwise, in order: the move
  with the old heading; the x part alone (the y speed is reversed at a quarter); the y part
  alone; else the car bounces back at 30% and may wriggle its heading.
- A car found inside something at the start of a tick is nudged 0.06 blocks out
  (`unstickCar`), if it is on the ground.
- Height: the ground under the middle circles carries the car; when it runs out, the car is
  in the air under its own gravity (11) and lands when its height meets the ground under its
  middle, nose or tail.

### 1.6 Cars against cars and people

- **Car and car**: the two rounded rectangles are tested exactly (`roundBoxOverlap`). They
  are pushed apart by mass share, each only if the new spot passes `carFits`, exchange an
  impulse with 0.3 bounce, spin if hit off-centre, and take damage above 2.2 blocks/s.
- **Car and person**: the person's circle against the rounded rectangle. A fast approach is
  a roadkill; otherwise the person is pushed out if `canMove` allows.
- **Person and person**: circles pushed apart by weight (player 3, cop 2, pedestrian 1), with
  a sidestep so two people pass.

### 1.7 Props, shots, blasts

- Props that can be pushed slide with friction; their test against the world is the surface
  under their **centre** only. Breakable props break above a speed; solid ones stop a car.
- Shots are points stepped each tick; a hit on a wall, edge, prop, person or car ends them.
- A blast (`explode`) breaks glass and props, pushes pushable props, pushes and hurts people
  within sight, pushes cars by `6 × falloff / mass`, and throws light cars into the air with
  a roll. Wrecks, bodies and heavy vehicles do not move.

### 1.8 Seeing the player behind things (`render/`)

- The cutaway shader dissolves building parts above the player when a roof is overhead.
- The camera tilts toward top-down when a ray test says the player's body is hidden.
- Separately, every player's character and every player-driven car carries a "silhouette":
  a box in the player's colour drawn only where something nearer has already been drawn.
  It is decided per pixel, so any part of a car that is inside a wall lights up.

---

## 2. Patches so far

In the order they were made. Each fixed a real fault, and several were worked round by
the next one; that pattern is the reason for this rework.

| Commit | What it changed | What it left |
|---|---|---|
| `3ff6141` | Block world, circles for everything, test-and-reject movement | The model described above |
| `233c9d4` | Stunt jumps: a car in the air keeps its climb rate | — |
| `17b330f` | Props: breakable, solid, pushable, explosive | Props test the world at their centre only |
| `1133b47` | Thin edges reworked: a body astride a rail can always step off; higher jump; landing on car roofs | A second, separate collision path for edges |
| `484862f` | Car review: edges for cars, shoves respect walls, `unstickCar`, ground reach equals fit reach | Unsticking is a 0.06 nudge per tick |
| `c581086`, `df5ebed` | Cars spin when hit off-centre; car against car uses the drawn rectangle | Car against **world** still uses circles |
| `3c8b36f`, `a4b3429`, `2d6de3e` | Half-height blocks need a jump; long props are bars; pedestrians slide round props and look ahead | — |
| `b8a675c` | Gentler falls | — |
| `cb394b9` | People solid to each other; spawn spots checked; cars entered at the door; stairs stop cars | The stair rule broke wide ramps |
| `3411212` | Ramp flank needs lower ground beside it; height allowance rises with slope so buses climb | The allowance looks at one level, so a long vehicle on a ramp can enter a tall wall |
| `03841fe` | Bikes: rider exposed, thrown by knocks | — |
| `2490cb2`, `bf9fd9e`, `3e53320` | Roll and pitch in the air, roof landings; stunt controls added then removed; stairs made ramps; take-off tipping removed; lighter gravity for cars | — |

---

## 3. What is wrong, measured

`tests/solid.test.ts` drives every vehicle at walls, corners, a container yard and thin walls
from every angle, and measures each tick how far the **drawn** outline is inside a wall.

| Case | Deepest the drawn body went in |
|---|---|
| Car at a flat wall, any angle | 0.29 blocks (tank at 45°) |
| Car at the outside corner of a building | 0.50 (bus) |
| Twelve vehicles at random in a container yard, 3 minutes | 0.49; **44% of all car-ticks** had more than 0.03 inside a container |
| Person run or rolled at a wall or corner | 0.12 |
| Car at a thin wall (an edge) | 0.24 through it |
| Car pushed against a wall by a heavier car | 0.04 |
| Car thrown at a wall by a blast | 0.19 |

Causes, each traced in the code:

1. **The shape tested is not the shape drawn.** The car is drawn as a rectangle and
   collided with the world as a row of circles. The rectangle's front corners stick out past
   the last circle by up to 0.17 of a block, and more for wide vehicles.
2. **Each circle is sampled at four points.** A block corner that comes in between two
   sample points is not seen until it is 0.12 deep. The same applies to people.
3. **The radius is shaved by 0.04** on top of that.
4. **Movement is tested and rejected, never resolved.** A pose is either allowed or not.
   Anything that gets a car into a wall by another route (a turn on the spot, a landing, a
   shove) is repaired only by a 0.06 nudge per tick, and only on the ground.
5. **Height is judged against the car's own height plus an allowance.** `surface` reports
   one level, so a car that is a little raised (on a kerb, a ramp, in the air) sees a
   one-block wall as a step. The slope allowance added for buses made this worse.
6. **Props** test the world at their centre, so a shoved dumpster goes half into a wall.
7. **The silhouette** is per pixel, so every one of the faults above shows up as a patch of
   the player's colour on the wall.

---

## 4. The design

### 4.1 Principles

1. **One shape per body, and it is the drawn shape.** A car is its rectangle with the corners
   rounded a little (the rounding lets it slide; see part 6 for the size settled on).
   A person is a circle of 0.2. A prop is its circle.
2. **The world answers with solid rectangles, exactly.** For a given mover, each cell is
   either open, or solid over an axis-aligned rectangle (the whole cell for a wall, the high
   part of the cell for a ramp met from the side or from behind).
3. **Contacts are resolved, not vetoed.** Find how deep and in which direction the body is
   in each solid; push it out; take away the speed going in. Sliding along walls and round
   corners falls out of this without special cases.
4. **Everything that moves a body goes through the same resolver**: its own motion, a shove
   from another car, a blast, a landing.
5. **A fallback that cannot make things worse**: if a body cannot be resolved (squeezed
   between two walls), it goes back to where it was at the start of the step and stops.

### 4.2 What counts as solid for a car

A car's wheels climb a step of at most 0.6. So a cell is a wall where it stands more than
0.6 above **the ground the car is standing on next to it**. Not above the car's centre height:
that is the mistake in cause 5.

- `World.stackTop(x, y, zProbe)`: like `surface`, but if the probe starts inside a cube it
  climbs to the top of the whole stack. A three-block wall reports three blocks.
- For a cell B and a car: `ref` is the ground under the nearest point of the car's centreline
  to B (in the air: the car's own height if that is higher). The cell is solid where its
  height exceeds `ref + 0.6`.
  - Cube, slab, grate, glass: one height, so the whole cell or none of it.
  - Ramp or stairs: height runs from low to high along one axis, so the solid part is the
    rectangle from where it passes `ref + 0.6` to the high end. Met from the foot, nothing is
    solid. Met from the side, the high part is. Met from behind, the back face is.
- This one rule replaces the slope allowance, the ramp-flank rule and the stair rule. A
  slope of up to one-in-one never rises more than 0.6 between the centreline and the edge of
  a car, so anything that can be driven up is open by construction, for any length of vehicle.
- A deck overhead is not found, because the probe starts at the car's own level.
- Glass still breaks under a car above 3 blocks/s, before contacts are taken.

### 4.3 Contacts

`roundBoxContact(core rectangle A, radius rA, core rectangle B, radius rB)` returns depth,
normal and contact point. Two rounded shapes touch when their cores come within `rA + rB`.
The existing car-against-car test becomes a call to it.

- Car against a solid rectangle: A is the car's core, `rA = 0.12`; B is the rectangle, `rB = 0`.
- **Seams.** A wall is many cells in a row. A car sliding along it must not catch on the
  joins. A contact is dropped when the nearest point of the cell lies on a side whose
  neighbour is also solid: that neighbour owns the contact. Only exposed faces collide.
- Thin edges are the same call with a rectangle of no width. Rails and light fences still
  give way above 6 blocks/s.
- A person is `rA = 0.2` with a core of no size: the same code.

### 4.4 Moving a car (`moveCar`)

1. Split the tick so no part moves more than 0.12 of a block (two parts at top speed).
2. Each part: advance position and heading, then up to six times: gather contacts, take the
   deepest, push the car out along its normal, and if it was moving into the contact:
   - remove that part of the velocity, with a bounce of 0.2;
   - remember the closing speed as the impact (it drives damage, and throws bike riders);
   - turn the car a little by where it was hit (a clipped corner swings the nose away, which
     is what makes scraping along a wall feel right).
3. Still more than 0.02 inside something after six passes: back to the pose at the start of
   the part, speed and spin zeroed.
4. The engine's "wriggle" for a boxed-in car is no longer needed: turning the wheel pushes
   the body off the wall.

Shoves use the same thing: `collideCars` and solid props move the car, then call the resolver.

### 4.5 People and props

- `canMove` keeps its rules (step height, moving away from a wall is always allowed) but the
  four sample points become an exact circle-against-cell test. Corners are no longer missed.
- Pushed props use the same circle test at their own radius instead of their centre.

### 4.6 Blasts that throw things

One impulse rule in `explode` for everything in reach and in sight:

| Body | Push | Lift |
|---|---|---|
| Person (alive) | as now, away from the blast | knocked into the air when close; falls and lands with ordinary fall damage |
| Body (dead) | away | thrown and comes down |
| Car, wreck included | away, by mass | anything but a tank or a bus leaves the ground when close; spins and can turn over |
| Loose prop | away, by mass | thrown; hurts what it lands on |
| Fixed prop | breaks as now | — |

For wrecks and bodies to move, dead cars and dead people keep running the movement part of
their update until they come to rest. An exploding car throws its own wreck a little.

### 4.7 Silhouettes

- Removed from cars and from other players. Showing enemies through walls is a wallhack,
  and on cars it mostly showed collision faults.
- Kept for the local player's character only, and switched on by the camera's own ray test
  ("is the middle of the body hidden?") with a short fade, not per pixel. A foot against a
  wall no longer lights up.
- The cutaway and the camera tilt stay as they are; they are what actually keeps the player
  in view.

### 4.8 Cost

The old test made 12 to 16 surface look-ups per pose and up to six poses per tick on a
collision. The new one looks at the cells under the body's bounding box (6 to 16) once per
pass, with the solid rectangle of each cell cached for the pass. Sleeping cars are skipped as
now. Target: no more than the current 0.45 ms a tick.

---

## 5. Build order and tests

1. `World.stackTop`; `roundBoxContact`; car-against-car moved on to it (no behaviour change).
2. Solid rectangles per cell for a car; contact gathering with the seam rule; thin edges.
3. `moveCar` and the resolver; delete `carCircles`-based `carFits`, `carPointBlocked`,
   `carGround`, `carEdgeBlocked`, `unstickCar`; keep `carFits` as "no contact at this pose".
4. Shoves and props through the resolver.
5. People and props: exact circle test.
6. Blasts: lift for people, bodies, wrecks and props.
7. Silhouettes.
8. Tests: `solidtest` (new, every case in part 3 must come in under 0.03, the yard under
   0.06), then every existing suite, `jumptest`, the bot soak and the traffic test, then a
   look in the browser.

---

## 6. As built (2026-12-07)

Everything in part 5 was built. Differences from the design, and the measurements.

### What changed in the code

| File | Change |
|---|---|
| `sim/collide.ts` (new) | `boxOverlap`, `roundBoxContact` (any two rounded boxes), `boxVsRect` (a rounded box against a grid-square rectangle or a fence, with the open-sides rule for seams) |
| `sim/world.ts` | `stackTop`: the top of a whole wall, not of one block of it |
| `sim/sim.ts` | `cellState`, `carContact`, `resolveCar`, `shiftCar` replace `carPointBlocked`, `carGround`, `carEdgeBlocked`, `carCanShift`, `unstickCar` and the test-and-reject move. `carFits` is now "no contact at this pose". `canMove` tests the circle exactly and people slide round outside corners. `roundBlocked` for props. `explode` lifts people, bodies, cars, wrecks and loose props; dead cars and bodies keep moving until at rest |
| `render/renderer.ts` | Car silhouettes removed; a character's silhouette is shown for the local player only, after their body has been hidden from the camera for a quarter of a second |

### Differences from the design

- **Corner rounding is 0.06, not 0.12.** At 0.12 the drawn corner showed 0.05 past the
  collision shape, which the test caught. At 0.06 it is 0.025. Car against car keeps 0.2.
- **The reference ground has one more rule than planned.** Lower ground under part of the
  car counts only when the car or that part is on a slope. Off a ledge the body overhangs at
  the height of its middle, so the top of a wall on the level below is ground to drive on to,
  not a wall in mid-air.
- **People keep test-and-reject**, as designed, but needed one addition: at the outside
  corner of a wall both straight fallbacks fail, so the step is turned to run along the corner.
  Without it bots stuck on foot rose from 4.5 to 7.3 per match; with it, 4.8.
- **People slide round cars** they walk into, as they already did round benches. This was not
  in the design: tracing the stuck bots that were left showed nearly all of them walking
  into the side of a stopped car. With it, stuck events fell to 2.8 per match.
- **The boxed-in "wriggle" was kept** in a simpler form: a car pressed against something can
  still be turned by its wheel at a crawl, and the resolver pushes the body off the wall as it turns.
- **Thrown props do no damage** when they land on someone. Left out to keep this change to
  movement only.

### Measurements

`tests/solid.test.ts`, deepest the drawn body went into something solid:

| Case | Before | After |
|---|---|---|
| Car at a flat wall, any angle, 7 vehicle types | 0.289 | 0.027 |
| Car at the outside corner of a building | 0.496 | 0.027 |
| Twelve vehicles at random in a container yard, 3 minutes | 0.485; 44% of car-ticks over 0.03 | 0.034; 0.03% of car-ticks over 0.03 |
| Person run or rolled at a wall or corner | 0.119 | 0.000 |
| Car at a thin wall | 0.244 through | 0.027 |
| Car crushed against a wall by a heavier one | 0.040 | 0.016 |
| Car thrown at a wall by a blast | 0.190 | 0.025 |

Blasts, from the same test: a person rises 0.67 of a block and lands 1.9 away; a body
likewise; a car 1.7 blocks from a blast rises 0.53; a wreck is thrown 1.2 blocks and comes to
rest; loose barrels rise 0.45 to 0.6; a dumpster thrown at a wall stops with its body
against it.

Bot soak on Saltmarsh (8 bots, 4 seeds of 5 minutes), before and after:

| Measure | Before | After |
|---|---|---|
| Simulation cost per tick | 0.449 ms | 0.381 ms |
| Bots stuck over 12 s, per match | 4.5 | 2.8 |
| Time between deaths | 7.2 s | 6.7 s |
| Traffic stopped at any moment | 23% | 24% |

All other suites pass unchanged: `cartest`, `phystest`, `v2test`, `wantedtest`, `locktest`,
`maptest`, `jumptest`, `overlaptest`.

### Known limits

- The residual 0.027 is the corner rounding and is by design.
- A car squeezed between two walls narrower than itself is put back where it was and
  stopped. It does not deform or get crushed.
- Wrecks are still not solid to other cars or to people (they never were). That is the
  largest remaining gap between what is drawn and what collides.
- People pushed by a car into a wall stay where they are if there is nowhere to go; they
  are not crushed.
- Not checked by hand: how scraping along a wall and the new deflection feel at the wheel.

## 7. Sloping ground and diagonal walls (2026-12-07)

Added for the Kathmandu work (`docs/archive/HIFI_WORLD.md`). Maps that use neither are untouched:
every test, soak and compiled map from before reads byte for byte the same.

### Slope cells

A slope cell (`Shape.Slope`) has a height at each of its four corners, stored in 32nds of a
block from 4 below its floor to just under 4 above (`World.corner`, set with `setSlope`). The
surface between the corners is the smooth blend of the four (bilinear), so neighbouring cells
that share their corner heights join with no crack.

- **One surface through several levels.** A steep surface (a dome's side) passes through
  more than one level in a single cell. Every cell it passes through is a slope cell holding
  the same four corners, measured from its own floor. Each is solid only where the surface is
  inside it: below its floor, the query carries on into the cell below; above its top, the cell
  above takes over. So `surface`, `stackTop`, `solidAt` and `ceiling` all see one unbroken
  surface, and a dome four levels high has no steps in it (measured: error under 1e-14).
  This replaces the plan's first idea (corner heights limited to 0..1 in each cell), which
  leaves a lip wherever the surface crosses a level.
- **`heightfield`** (`src/map/heightfield.ts`) builds all of it from a height function sampled
  at the cell corners.
- **Steepness** is the surface's rise per block (`gradAt`). Numbers in `tuning.ts`:

| Number | Value | Meaning |
|---|---|---|
| `MAX_GRADE_FOOT` | 1.0 | The steepest climb a person walks, measured along the way they are walking, so a steeper bank can still be crossed on the slant. |
| `SLIDE_GRADE` | 1.15 | On ground steeper than this a person cannot stand: they slide downhill at up to `SLIDE_SPEED` (3.6 blocks a second). |
| `MAX_GRADE_CAR` | 0.6 | The steepest ground a car drives on. |
| `ROLL_GRADE` | 0.3 | Loose props (barrels, crates) and grenades at rest roll down anything steeper. |

- **People**: the body's test against a neighbouring slope cell takes the highest point of the
  part of that cell under the body, not the nearest point.
- **Cars**: a slope cell is split into 4 x 4 patches. A patch is wall where it stands more than
  the car's step above the ground the car is on, or is steeper than `MAX_GRADE_CAR` and above
  the car's ground. Runs of wall patches are rectangles for the same contact code as blocks,
  with the same rule that a side backing on to more wall never pushes. Measured: a car driven
  at a too-steep bank at 0, 30 and 60 degrees goes in 0.002 to 0.025 of a block; crossing a
  gentle hill its speed varies by under 5%.
- **Shots** fired with nothing aimed at, from sloping ground, run along the slope. Bots and
  police on a hillside see each other by a line through the air from eye to eye
  (`Sim.sees`), since two people on a slope are rarely at one height.
- **Routes**: a column of slope cells is one node, the cell the surface is in at its middle.
  A link is refused where the climb along it is steeper than a person manages; ground too
  steep to stand on is no node; a tiled roof is never a node (there is no way off it but to
  jump); somebody standing on the fringe of a steep slope takes the nearest node beside them.
- **Drawing**: each column's surface is drawn once, 4 x 4 quads a cell, as a smooth mesh that
  shares its corners (so a dome is shaded as a dome). The collision surface and the drawn one
  differ by under 0.01 of a block. The smooth mesh takes shadows and casts none.

### Diagonal walls

`Shape.DiagNW/NE/SE/SW`: a full-height block cut corner to corner, the solid half named by
its corner. Point queries test which side of the diagonal a point is on. People are tested as
a circle against the triangle, and slide along the slanting face. Cars use `boxVsTri`
(`collide.ts`), the triangle counterpart of `boxVsRect`: its two square sides are closed where
the cell beyond is wall, and a block whose neighbour is a diagonal wall treats the side they
share as closed too, so a wall of blocks and diagonals has no seams. Measured: a car driven at
a diagonal wall at four angles goes in 0.002 to 0.026; scraping along one costs no more speed
than along a straight wall. No walking route passes through a diagonal wall's cell.

### Bent lanes

A lane segment with `pts` follows a line of points (`RoadNet.path`). Where it is found on the
lane (`along`, `lateral`, `pointAt`, `headingAt`) is by projection on to that line; straight
segments take the old arithmetic unchanged. A junction that a bent lane meets has its
connectors, its two signal phases and its right of way worked out from headings, lane for
lane. A driver on a bent lane slows for bends by how far the lane swings over the next four
blocks, and judges what is in the way along the lane's own line, so a car in the next lane on
a bend is not mistaken for one ahead.

### Known limits

- A car on a side slope does not lean: it pitches with the ground fore and aft only.
- Cars and people are not pulled downhill by a gentle slope (as on the old ramps).
- A curved road's surface is still whole cells of road, so its edges are stepped; the lane
  paint follows the true curve.
- Kerbside parking is not laid along bent lanes.

## 8. Free-form solids (2026-12-08)

See `docs/archive/FREEFORM.md`. A solid (`World.solids`) is a convex polygon in plan, solid from its
foot to a top that is flat, a tilted plane, a true dome or a tent. Maps with none are untouched.

- **Height queries** take the higher of the blocks and the solids over a point. A solid whose
  foot is above the probe is overhead, not underfoot. `hitSolid` says when a solid answered;
  `hitSloped()` says whether the ground found is sloping (a slope cell or a solid whose top is
  not flat), and the slope rules of part 7 apply to both.
- **People**: a circle against the solid's outline wherever it stands more than a stride above
  their feet at the point nearest them. They slide along the wall. The low end of a ramp is
  walked on to; its high side is a wall.
- **Cars**: `boxVsPoly`. A side that backs on to a neighbouring solid from the ground to above
  a vehicle's height is closed and never pushes. A ramp or dome is driven on to only if, a
  third of a block in from where the car touches it, it is still within what the wheels mount.
- **Routes**: in a cell that a solid touches, the node is whatever is stood on at the cell's
  middle, if a body fits there; a link is walked in fifth-of-a-block paces with room either
  side. Lanes must be two blocks wide. Somebody standing in the open part of a cell a wall
  cuts through takes the nearest node beside them.
- **Measured**: a person 0.000 into a wall at 17, 33 and 61 degrees; a car 0.026 at eight
  angles; no speed lost scraping a bending row of twenty houses; nobody inside a wall in a
  two-minute bot match.
