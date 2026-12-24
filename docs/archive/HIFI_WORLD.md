# From blocks to shapes: slopes, domes, curved roads and a proto Kathmandu

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The plan for slopes, domes, bent roads and the first Kathmandu, since built. That Kathmandu has been put aside.

Status: built, 2026-12-07 (commits `4d39195` to the one that adds this line). Section 13 at the end
records what was built and where it differs from the plan below. The plan itself is left as written.

This document is written to be implemented in one go by a model working alone. It says what
exists, what to build, exactly where it goes in the code, how to prove each step, and what
"done" means. Read it all before writing any code. Where it gives a number, use that number;
where it leaves a choice, it says so.

---

## 0. The goal in one paragraph

The world today is a grid of one-block cells (one block is about 2.4 m). A cell is solid,
half-height, a straight ramp rising toward one of four compass directions, a stair, a grate or
glass. That gives a city of boxes. To build a city like Kathmandu — temples on stepped
platforms, pagoda roofs sloping on all four sides, the great white dome at Boudha, a hill with
a stupa on top, crooked lanes, a ring road that curves — the world needs **ground that can slope
in any direction and curve smoothly**, and **roads that can bend**. This plan adds both,
without changing how anything on the existing maps behaves, and then builds a first ("proto")
Kathmandu map that uses them.

The four pieces, in order:

1. **Slope cells**: a new kind of cell whose top surface is set by a height at each of its four
   corners. One kind of cell gives domes, hip roofs, hills, terraces and gentle ground. Physics
   follows the drawn surface exactly. (Stage 1.)
2. **A library of shapes built from it**: stupa, pagoda, shikhara, stepped plinth, hill, sunken
   water spout, pond with an island temple, round tower, Newari house and courtyard, plus
   decoration that is drawn but never collides. (Stage 2.)
3. **A test map** showing every one of them, with its own test suite. (Stage 3.)
4. **Proto Kathmandu**, a third city. (Stage 4.) Then **bent and curved lanes** for traffic
   (Stage 5), and optional extras (Stage 6).

---

## 1. Ground rules (read these first; they are not optional)

1. **Determinism.** The simulation (`src/sim/`) runs at 60 ticks a second from a seeded random
   generator. Nothing in `src/sim/` may read the clock, `Math.random()`, the DOM or anything
   from `src/render/`. Same seed and same inputs must give the same match.
2. **Existing maps must not change behaviour.** Saltmarsh, Miami, Legacy Island and the road
   test contain no slope cells and no bent lanes. After every stage, every existing test, soak
   and diagnostic must print exactly what it printed before (timings excepted), and the four
   existing compiled maps (`public/maps/*.map`) must be **byte-identical**. Section 3 gives the
   procedure. If anything differs, the change is wrong: find out why before moving on.
3. **Tests.** `npm test` runs every suite in `tests/*.test.ts` in parallel (about 25 s). All
   must pass after every stage. New behaviour gets new checks in the same style: a
   `check(name, ok, detail)` helper that prints `PASS`/`FAIL` lines, and `process.exit(1)` on any
   failure. Look at `tests/life.test.ts` for the pattern.
4. **Type-check and build.** `npx tsc --noEmit` clean, `npm run build` clean, after every stage.
5. **Commits.** One commit per stage (or per sub-stage if large), pushed to `origin main`. The
   message says what changed and why, in plain words. End every message with the attribution
   line the session gives you.
6. **Code style.** Match the surrounding code: TypeScript, two-space indent, comments in plain
   English full sentences explaining why, not what. No new dependencies. No asset files:
   textures are drawn on canvases in code, as `boardTexture` in `src/render/worldmesh.ts` does.
7. **Content rules for real places.**
   - Real place names are fine (Thamel, Asan, Boudha). **No real businesses**: no real hotel,
     shop, restaurant, bank or brand names anywhere, signs included. Invent neutral names or
     leave them out.
   - **Sacred sites are treated with respect.** Temples, stupas, shrines and palaces are
     **indestructible**: no glass, no breakable edges, nothing that burns or crumbles. No
     pickups, spawn points, parking or billboards on or inside them. Sockets may be on the open
     plazas around them. No religious figures as people kinds or targets. Leave out
     Pashupatinath's cremation ghats entirely. The Kumari Ghar is shown only as a courtyard
     building with no role attached. Painted eyes on the stupa's tower are drawn simply and
     correctly, never mocked.
   - Do not copy any existing game's map, names or layout. Build from the real city.
8. **Collide as drawn.** A rule from `docs/archive/PHYSICS.md`: whatever is drawn at walking height
   must match what collides, to within a few centimetres. Decoration that does not collide must
   sit either inside a solid volume or at least 2.2 blocks above any surface someone can stand
   on (out of head height). The map audit checks this (Stage 2).

---

## 2. Where the world stands today (facts you can rely on)

**Layout.** `src/sim/` is the game with no rendering. `src/map/` builds maps. `maps/*.ts` are
map recipes. `src/render/` draws. `tests/` holds the suites, `tools/` the map compiler
(`tools/compile-maps.ts`, run by `npm run maps`, `dev` and `build`) and headless reports
(`tools/soak.ts`, `tools/pace.ts <map> <bots>`, `tools/traffic.ts`, `tools/roadkill.ts`, …).
The README's "Code layout" section lists every file.

**The block world** (`src/sim/world.ts`, class `World`):
- Size `w × h × lv` per map (Saltmarsh and Miami are 192 × 192 × 12). `ground` is the street
  surface height (3 on every map). Cell index `idx(x, y, l) = (l*h + y)*w + x`. Sim
  coordinates: x east, y south, z up; one unit is one block.
- Per cell: `shape`, `mat` (top material), `kit`, `tint` (all `Uint8Array`), `edgeMask` and
  `edgeType` (thin edges on the cell's sides: rail, fence, iron fence, wall, ladder, door).
- `enum Shape`: `Empty 0, Cube 1, RampN..RampW 2–5` (full ramps, rise one level),
  `LoN..LoW 6–9` and `HiN..HiW 10–13` (half ramps, two blocks per level), `Slab 14`,
  `StairN..StairW 15–18` (stairs: same surface as a full ramp), `Grate 19`, `Glass 20`.
- `enum Mat`: 0–24 (`None, Dirt, Road, Pavement, Grass, Water, Parking, Alley, Plaza, Wall,
  Stairs, Tree, Container, Wood, Ramp, Sand, Cobble, Gravel, MetalDeck, RoofTar, RoofGravel,
  Tile, Ballast, GrateMesh, GlassPane`). Water is a `Slab` at level 1 (surface 1.5); a
  separate water plane is drawn at 1.5.
- Height queries, used by everything:
  - `surface(x, y, zTop)`: scanning down from `zTop`, the height of the first surface found.
    Sets `hitMat`, `hitL`. Returns 99 off the map, 0 if nothing.
  - `stackTop(x, y, zProbe)`: like `surface`, but a probe that starts inside a full block
    climbs to the top of the whole stack. Sets `hitShape` too. Used by cars.
  - `solidAt(x, y, z)`: is the point inside something solid. Used by shots and rays.
  - `ceiling(x, y, z)`: underside of the first solid above.
  - `shapeTop(shape, fx, fy)`, `rampT(shape, fx, fy)`, `isRamp`, `rampDir`, `isSolidBox`:
    shape maths on a cell's local coordinates (0–1).
  - `raycast`, `los` (refuses if the two heights differ by more than 0.9), `matAt`, `zoneAt`.
- Zones (`world.zones`) are rectangles with a type (`district`, `neighbourhood`, `interior`,
  `place`, …) and free-form `params`. Places (hospital, police, billboard, …) are zones of type
  `place` with `params.kind`.

**Who reads the shapes.** Almost every system goes through the functions above, so a new cell
kind supported there works for them automatically: people's ground and falls
(`src/sim/onfoot.ts`), shots and blasts (`projectiles.ts`, `damage.ts`), props (`props.ts`),
helicopters (`heli.ts`), doors (`doors.ts`), weapons (`weapons.ts`), the AI's walking checks
(`src/sim/ai/walk.ts`, `people.ts`, `spawn.ts`, `bots.ts`). **Three places interpret shapes
themselves** and must be changed explicitly:
1. **Cars against the world**: `cellState()` and `carContact()` in `src/sim/driving.ts`. A cell
   is "clear" (state 1), "wall" (2) or "partly wall" (3, a ramp cut by a height limit into a
   rectangle stored in `sim.cRect`). The rule: a cell is wall where it stands more than a step
   (`sim.cStep = CAR_STEP + 0.1 = 0.6`) above the ground the car stands on beside it. Contact
   is `boxVsRect` from `src/sim/collide.ts` (a rounded box against a grid-aligned rectangle with
   per-side "open" flags so a body never catches on the joins in a wall).
2. **The walking-route graph**: `Nav` in `src/sim/nav.ts`. One node per standable cell
   (`nodeOk`: a shape with nothing above it, not water, not tree). `neighbours(id)` links to the
   four neighbours using `shapeTop(s, EFX[d], EFY[d])` at the shared edge's middle, `STEP =
   0.55` for walking up, `CLIMB = 0.36` above which a rise must be hopped, drops up to 1.45 at
   cost 2.5 and up to 2.05 at cost 4.5, ladders, rails, running jumps over one-block gaps.
3. **Drawing**: `buildWorld()` in `src/render/worldmesh.ts` builds three merged meshes (`flat`,
   `walls`, `marks`) with a `Builder` class (non-indexed quads, vertex colours, flat normals)
   and per-shape code. Materials go through `cutaway()`, a shader patch that dissolves geometry
   hiding the player.

**People** (`src/sim/onfoot.ts`): a circle, radius `CHAR_R = 0.2`. `canStand` samples the
surface at the centre and four points `CHAR_R` away. `canMove` tests the circle against every
cell it touches: a cell is a wall if its surface (sampled at the circle's nearest point, a hair
inside the cell) is above `lim = z + CLIMB` (0.36 grounded, `AIR_CLIMB` 0.15 in the air). Then
thin edges (`edgeBars`). Falls: no harm below `MOVE.fallSafe = 2.2`.

**Cars** (`src/sim/driving.ts`): ground-following samples the surface under the car's circles;
pitch follows front and rear heights; contact with the world as above. Bodies are rounded boxes
(`CAR_ROUND 0.06`).

**Lanes** (`src/sim/lanes.ts`): roads are painted by `RoadNet` (`src/map/roads.ts`:
`road()` for straight axis-aligned rectangles, `ramp()`, `roundabout()`, `rails()`) as lane
cells with a compass direction. `buildLaneData()` turns runs of cells into `LaneSeg`s (straight,
axis-aligned: `dir`, `len`, `ax ay az` start, `bx by bz` end, junction links, `out`
connectors), junctions (flood-filled rectangles, signals where three or more ways meet) and
`Connector`s (point lists through junctions). `LaneGraph` adds lookups: `along`, `lateral`,
`zAt`, `onSeg`, `segAt`, `juncAt`, `nearby`, `nearestJunc`, `routeDist`, `randomPoint`.
`lightGreen(time, phase, dir)` runs two-phase signals by axis. The driving AI is
`src/sim/ai/drive.ts` (`driveStep`, `chaseStep`, `chooseConnector`). The map validator
(`validateMap` in `src/map/format.ts`) requires every lane to end at a junction and every
junction to reach every other.

**Map building** (`src/map/city.ts`, class `City`): `land`, `water`, `paint`, `walk`, `stair`,
`tree`, `parcels`, `lots`, building kinds, `kerbParking`, `finish()` (roof steps, planks,
ladders, parapets, lane graph, nav, sockets). `src/map/places.ts` (class `Places`) stamps
places with a local-coordinate helper `Loc` (front face 0 N, 1 E, 2 S, 3 W). `src/map/tidy.ts`
is the last pass (removes misplaced edges and props, fills pits, snaps signs). The format is
`src/map/format.ts`: chunks `HEAD COLS EDGE PAVE PROP ZONE LGRF SOCK CSUM`, version 3;
**unknown chunks are skipped on load**.

**Checks you will extend**: `tests/audit.test.ts` (map audit: misplaced edges, floating blocks
and props, pits, ramps whose foot is off the ground), `src/render/zcheck.ts`
(`__game.zcheck()` in the browser console: faces sharing a plane).

**City life** (`docs/archive/CITY_LIFE.md`): district classes (`DISTRICT_CLASS`, `TRAFFIC`, `PARKED`
in `src/sim/data/districts.ts`; `PEOPLE_MIX`, `STAFF` in `src/sim/data/people.ts`), places with
respawn rules (hospital, police), staff spawned at place points (`spawnStaff` in
`src/sim/ai/spawn.ts`, which today only places staff on flat street-level ground).

---

## 3. Stage 0: record the baseline (do this before touching anything)

The simulation is deterministic, so a refactor or an addition that must not change behaviour
can be proved byte for byte. Save everything first:

```bash
B=/tmp/hifi-baseline; mkdir -p $B
npm run maps 2>&1 | grep checksum > $B/maps.txt
cp public/maps/*.map $B/
for t in tests/*.test.ts; do n=$(basename $t .test.ts); npx tsx $t > $B/$n.log 2>&1; done
npx tsx tests/people.test.ts saltmarsh > $B/people-saltmarsh.log 2>&1
npx tsx tools/soak.ts > $B/soak.log 2>&1
npx tsx tools/pace.ts miami 8 > $B/pace-miami.log 2>&1
npx tsx tools/pace.ts saltmarsh 8 > $B/pace-saltmarsh.log 2>&1
npx tsx tools/traffic.ts miami > $B/traffic-miami.log 2>&1
npx tsx tools/feel.ts > $B/feel.log 2>&1
npx tsx tools/roadkill.ts > $B/roadkill.log 2>&1
```

(Use a scratch directory of your own if `/tmp` is not allowed.) To compare after a change,
rerun the same commands into a second directory and diff each pair after removing timings:

```bash
norm() { sed -E 's/[0-9]+(\.[0-9]+)? ?ms(\/tick)?//g; s/built in [0-9]+ ms//' "$1"; }
diff <(norm $B/x.log) <(norm $N/x.log)
cmp $B/miami.map public/maps/miami.map
```

New suites and maps added by this plan have no baseline; everything that existed must match.

---

## 4. Stage 1: slope cells

### 4.1 Data

- Add `Shape.Slope = 21` to `enum Shape` in `src/sim/world.ts`.
- A slope cell's top surface is set by four **corner heights**, each 0–32 in 32nds of a block
  above the cell's floor (so 0.03125 resolution, about 7.5 cm). Corners are named and packed
  into one 32-bit number, clockwise from the north-west:
  - bits 0–7: NW corner, at (x, y)
  - bits 8–15: NE corner, at (x+1, y)
  - bits 16–23: SE corner, at (x+1, y+1)
  - bits 24–31: SW corner, at (x, y+1)
- Storage: `World.corner: Uint32Array` of length `w*h*lv`, **allocated lazily** the first time
  a slope is set (`null` before), so existing maps carry no extra memory. Valid only where
  `shape === Shape.Slope`.
- `World.setSlope(x, y, l, nw, ne, se, sw, mat, tint = 0, kit = 0)`: sets shape, material,
  tint, kit and corners (each clamped to 0–32, rounded to integers).
- **Height inside the cell** at local `(fx, fy)` (0–1 each), with corners `a=NW b=NE c=SE d=SW`
  divided by 32:
  `t(fx, fy) = a(1-fx)(1-fy) + b·fx(1-fy) + c·fx·fy + d(1-fx)·fy` (bilinear).
  The surface is at `l + t`.
- **Gradient** (rise per block, needed for steepness): `∂t/∂x = (1-fy)(b-a) + fy(c-d)`,
  `∂t/∂y = (1-fx)(d-a) + fx(c-b)`. Grade = its length.
- **Bilinear extremes**: on any axis-aligned rectangle inside a cell, the maximum and minimum of
  `t` are at the rectangle's corners. Use this for "highest point in this patch" queries; it is
  exact.

### 4.2 The fall-through rule (this is what makes stacked slopes join up)

A slope cell is solid **only where its height is above zero**. Where `t(fx, fy) = 0` exactly
(a corner at 0 and the surface touching the floor), the cell is empty at that point and every
height query **carries on down** into the cell below, as if the slope cell were `Empty` there.

Why: a dome or hill taller than one level is built as columns of solid cubes topped by one
slope cell; where the surface crosses a level boundary, the upper cell has some corners at 0.
Without this rule the upper cell's flat floor would hide the lower cell's surface. With it, the
surface is continuous across levels.

### 4.3 World functions to change (all in `src/sim/world.ts`)

Write one internal helper and use it everywhere:

```ts
/** Height (0..1) of a slope cell's surface above its floor at local (fx, fy); 0 means "not here". */
slopeT(i: number, fx: number, fy: number): number
```

Then:

- `surface(x, y, zTop)`: in the scan loop, for `s === Shape.Slope` compute `t`; if `t <= 0`
  continue the loop (fall through); else set `hitMat`, `hitL` and return `l + t`. The existing
  rule "if the returned height is greater than `zTop` the position is inside solid" still holds:
  the scan starts at `floor(zTop)`, and a slope whose surface is above `zTop` within that cell
  reports that height.
- `stackTop(x, y, zProbe)`: same fall-through; `hitShape = Shape.Slope`. A slope is never "a
  full block", so the climb-the-stack loop does not apply.
- `solidAt(x, y, z)`: for a slope cell, `z < l + t` (and `t > 0`).
- `ceiling(x, y, z)`: a slope cell above the point counts as ceiling only where its `t > 0`
  (its underside is its flat floor `l`). Where `t = 0` keep looking up.
- `shapeTop(shape, fx, fy)` takes only a shape and cannot see corners. Add
  `topAt(i, fx, fy)` on `World` that handles slopes and calls `shapeTop` otherwise, and change
  every caller that has a cell index (nav, worldmesh, tidy, audit) to use it. Keep `shapeTop`
  for the old shapes.
- Add `gradAt(x, y, zTop, out: {gx, gy})`: the gradient of the surface found by `surface()`
  (zero for every old shape except ramps and stairs, where it is the ramp's rise toward its
  direction: 1 for full ramps and stairs, 0.5 for half ramps). Returns the grade.
- Add `isSlope(s)` and include `Shape.Slope` where code asks "is this a sloped surface"
  (`isRamp` stays meaning the old straight ramps; do not change its meaning, because existing
  behaviour depends on it).

### 4.4 How steep is too steep

New constants in `src/sim/tuning.ts`:

| Constant | Value | Meaning |
|---|---|---|
| `MAX_GRADE_FOOT` | 1.0 | Steepest slope a person walks up (45°, the same as a stair). |
| `MAX_GRADE_CAR` | 0.6 | Steepest slope a car drives up (half ramps are 0.5 and must stay drivable). |
| `SLIDE_GRADE` | 1.15 | A person standing on a slope cell steeper than this slides down it. |
| `SLIDE_ACC` | 9 | Downhill acceleration when sliding, blocks/s². |
| `SLOPE_SUB` | 4 | A slope cell is split into 4 × 4 patches when a car meets it. |

These apply **only to slope cells**. Old ramps and stairs keep their present rules, so existing
maps behave exactly as before.

### 4.5 People on slopes (`src/sim/onfoot.ts`)

- **Standing and ground**: already via `surface()`. No change.
- **`canMove`**: the per-cell wall test samples the surface at the circle's nearest point. For a
  slope cell that point is not necessarily the highest point the body touches. For slope cells
  only, use the highest height in the patch where the circle's bounding square overlaps the
  cell (bilinear: the highest of that rectangle's four corners) instead of the nearest-point
  sample. It is conservative by at most `CHAR_R·(1 − 1/√2) ≈ 0.06` blocks, which is fine.
- **Too steep**: at the start of `canMove`, call `gradAt` at the destination. If the
  destination is on a slope cell steeper than `MAX_GRADE_FOOT` and the move goes uphill
  (`dx·gx + dy·gy > 0`), refuse the move. (Without this, a person could climb any slope in tiny
  steps, since each step rises less than `CLIMB`.)
- **Sliding**: in `updateChar`, if grounded on a slope cell steeper than `SLIDE_GRADE`, add
  `SLIDE_ACC·DT` downhill (along `−(gx, gy)` normalised) to the velocity and stop sprinting.
  This is what stops anyone standing on the steep upper part of a dome.
- **Line of sight on sloped ground**: `world.los` refuses whenever two heights differ by more
  than 0.9, which is wrong on a hillside. Add `Sim.sees(ax, ay, az, bx, by, bz)`: if either end
  stands over a slope cell, use `los3` (the 3D ray already on `Sim`) between eye heights
  (z + 0.6); otherwise call `world.los` exactly as now. Use it in the bots' `engage`
  (`src/sim/ai/bots.ts`), the police's shooting checks (`src/sim/ai/police.ts`) and the
  fighters' check (`src/sim/ai/people.ts`). Existing maps are unchanged because the slope
  branch never runs there.

### 4.6 Cars on slopes (`src/sim/driving.ts`)

- Ground following and pitch already sample `surface()`; no change.
- `cellState(sim, cx, cy)`: add a case for a slope cell (found by `stackTop`'s `hitShape`).
  Split it into `SLOPE_SUB × SLOPE_SUB` patches. A patch is **wall** if its highest corner
  height (bilinear maximum, exact) is above `lim`, **or** if the patch's grade is above
  `MAX_GRADE_CAR` and its highest corner is above `ref + 0.05` (a steep face the car is not
  already on). Return a new state `4` meaning "patched", and record for that cell a 16-bit mask
  of which patches are wall (store masks in a new `sim.cMask: Uint16Array` alongside
  `sim.cRect`).
- `carContact`: for state 4, run `boxVsRect` once per wall patch, each patch being a rectangle
  `1/SLOPE_SUB` across. A patch side is open unless the neighbouring patch (in the same cell, or
  the matching patch of the neighbouring cell, or the whole neighbouring cell if it is state 2)
  is wall too — the same "a side that backs on to more wall never pushes" rule the code already
  applies to whole cells. Get this right or cars will catch on the seams between patches.
- `cSlope` (the "is the car on a slope" flag) should be true on slope cells too.
- Budget: only slope cells near a car are split, so the cost is small; confirm with the soak
  (section 11).

### 4.7 The walking-route graph (`src/sim/nav.ts`)

- `nodeOk`: a slope cell is a node where its centre height is above 0 and nothing solid is
  above it (as now).
- `neighbours`: use `world.topAt(id, EFX[d], EFY[d])` instead of `shapeTop(...)` for the height
  at the shared edge. Then: if either cell is a slope cell, compute the grade between the two
  cell centres along the move (height difference / 1); refuse the link if it is above
  `MAX_GRADE_FOOT` going up. Going down a too-steep slope is a drop, treated like the existing
  drops by its height.
- `nodePos` uses `topAt` for the node's centre height.

### 4.8 Other systems (check, do not assume)

Run through each and confirm it works through `surface`/`solidAt` or fix it:
- **Props** (`src/sim/props.ts`): a prop resting on a slope sits at the surface under its
  centre. Optional for Stage 1: barrels and grenades roll downhill on grades above 0.3 (add
  `0.5·g·grade` downhill acceleration while resting). If you add it, it only affects slope
  cells.
- **Helicopters** (`src/sim/heli.ts`): may land only where the grade under all skids is below
  0.25. On a steeper slope the landing counts as a hard landing.
- **Pickups and sockets**: the compiler must never put a pickup socket, spawn or parking spot
  on a slope cell steeper than 0.25. Do this in `City.finish()`'s socket gathering.
- **Spawning people** (`src/sim/ai/spawn.ts`): pedestrians appear only on flat cells (as now,
  pavement cells). Staff may now stand on raised flat ground: give place zones an optional
  `params.z` (stand height); `spawnStaff` checks the surface equals `params.z` (default the
  street height) instead of always the street height. This lets old-timers sit on a temple's
  plinth steps.
- **The cutaway**: unchanged; slope meshes use the same `cutaway()` material.

### 4.9 Drawing slope cells (`src/render/worldmesh.ts`)

- Add a **second builder for smooth surfaces**: `SmoothBuilder`, an indexed builder that merges
  vertices with the same position (key: position rounded to 1/256) and computes normals by
  averaging the faces around each vertex (`BufferGeometry.computeVertexNormals()` after
  indexing). Vertex colours as now. Material: `MeshLambertMaterial({ vertexColors: true })`
  through `cutaway(…, cut, true)`.
- **Top surface**: tessellate every slope cell into 4 × 4 small quads (two triangles each),
  each vertex at the bilinear height. Drawn and collision surfaces then agree to within about
  0.002 blocks, so "collide as drawn" holds. Because neighbouring slope cells share corner
  heights (section 5.1 guarantees it), merged vertices give smooth shading across cells: a dome
  looks like a sphere, not a polyhedron. Where `t = 0` over a whole small quad, skip it (fall
  through to the cell below, which draws its own top).
- **Sides**: where a slope cell's side faces a neighbour whose surface at that edge is lower
  (empty, a lower cell, or a lower slope), draw a vertical strip from the cell floor `l` up to
  the slope's edge profile, in four segments matching the tessellation. Flat shading for sides
  (use the existing `flat` builder).
- **Colour**: the material's top colour (`matColor`), with a little shading by height for hills
  and domes (multiply by `0.92 + 0.08·t`) so the form reads from above.
- The existing per-shape code stays for the old shapes.

### 4.10 The map format (`src/map/format.ts`)

- New optional chunk `SLOP`: `u32 count`, then `count` entries of `u32 cell index` and
  `u32 packed corners`, in increasing cell index order. Written **only if** the world has at
  least one slope cell. Read it after `COLS` (chunk order in the file: write it right after
  `COLS`).
- `MAP_VERSION` stays 3. Old files have no `SLOP` chunk and load as now; new files without
  slopes are byte-identical to before. (Do not bump the version: that would change every map's
  bytes.)
- `validateMap` needs no change.
- `tests/mapfile.test.ts` checks byte-stable builds and an identical read-back. Extend its
  read-back comparison to cover `corner` when a map has slopes.

### 4.11 Tests for Stage 1 (`tests/slopes.test.ts`)

Build tiny worlds in code, as `tests/world.test.ts` does ("test rooms"). Every check prints
measured numbers in its detail. Required checks:

1. `surface` on one slope cell equals the bilinear formula at 25 sample points (error < 1e-9).
2. `solidAt` is true just below and false just above the surface at those points.
3. **Fall-through**: a dome of radius 6 blocks, 4 levels high (built by the Stage 2 heightfield
   helper, or by hand), gives `surface` within 0.035 of the true sphere at 400 random points
   over it.
4. A person walks up a slope of grade 0.5 and reaches the top.
5. A person cannot walk up a slope of grade 1.3 (stays at the bottom after 5 s of pushing).
6. A person standing on a grade 1.4 slope slides down to its foot.
7. A car drives up a grade 0.5 slope and over its top.
8. A car is stopped by a grade 1.3 slope and never sinks into it (deepest contact < 0.03 over
   3 s of full throttle at 0°, 30° and 60° to the slope).
9. A car does not catch on the seams between slope patches when driving across a gentle hill
   (speed never drops by more than 10% on a grade-0.2 hill crossed at half speed).
10. Somebody dropped from 3 blocks above a dome lands on its surface (final z within 0.02 of
    `surface`).
11. A bullet fired at the dome stops at its surface (the hit point within 0.25 of the true
    sphere).
12. A barrel dropped on a gentle slope comes to rest on the surface.
13. The walking-route graph finds a way from the street to the top of a gentle hill, and none up
    a slope steeper than `MAX_GRADE_FOOT`.
14. Two people on a hillside 1.5 levels apart can see and shoot each other when nothing is in
    the way, and cannot through the hill.
15. A map with slopes encodes and decodes identically (corners included), and encoding twice
    gives the same bytes.

Add the suite to nothing special: `npm test` picks up any `tests/*.test.ts`.

### 4.12 Stage 1 acceptance

- All existing outputs and the four existing maps unchanged (section 3).
- `tests/slopes.test.ts` passes. `npm test`, `tsc`, `build` clean.
- Commit: "Slope cells: ground that slopes in any direction, set by a height at each corner".

---

## 5. Stage 2: the shape library

New file `src/map/shapes.ts` with a class `Shapes` (constructed with a `City`, like `Places`).
Every stamp marks the cells it uses as built (`c.use[...] = USE.Built`), gives each building a
building id (`c.newId()`, stored in `w.bId`, which the cutaway uses to hide a whole building),
and records a zone of type `place` with a `kind` (for district logic and the audit) and a name.

### 5.1 The heightfield helper (everything else is built on it)

```ts
/**
 * Raise the ground (or a roof) over a rectangle to the height h(x, y), sampled at every cell
 * corner. Columns are filled with solid cubes up to the level below the surface, and the cell
 * the surface passes through becomes a slope cell. Neighbouring cells share their corner
 * samples, so the surface is continuous. Heights are absolute (e.g. 3 = street level).
 */
heightfield(r: Rect, h: (x: number, y: number) => number, o: { mat: number; tint?: number; side?: number; id?: number; minZ?: number })
```

Algorithm, per cell `(x, y)` in `r`:
1. Sample `h` at the four corners `(x, y) (x+1, y) (x+1, y+1) (x, y+1)`; round each to 1/32.
   Sample each lattice point **once** and reuse it for all four cells that share it.
2. `lo = floor(min corner)`, `hi = ceil(max corner) - 1` (the levels the surface passes
   through).
3. Fill levels `minZ … lo − 1` (default from 0) with `Cube` of material `o.side ?? o.mat`.
4. For each level `l` from `lo` to `hi`: corners `clamp(corner − l, 0, 1) × 32`. If all four are
   32 it is a full `Cube` (material `o.mat` on top only if it is the top level); otherwise
   `setSlope(…)`. Levels above `hi` are cleared.
5. Set `c.base[cell]` to the surface at the cell centre rounded down, and `c.use` to `Built`
   (or `Walk` when `o.walkable` is set, for hills that are parkland).

A slope with all four corners in `[l, l+1]` needs one slope cell; a steeper cell whose corners
span more than one level needs a stack (lower cell partly full, upper cell partly empty). The
fall-through rule (4.2) makes the stack seamless.

### 5.2 Stamps

All sizes in blocks; "storey" means one level. Coordinates are the centre unless a `Rect` is
given. Every stamp takes a `name` and records a `place` zone with `kind` as listed.

| Stamp | Kind | What it builds |
|---|---|---|
| `plinth(r, tiers, stairs: Face[], mat)` | `plinth` | Stepped square platform: `tiers` levels, each tier one block in from the one below on every side, with a straight `stair` (Stair shapes, one per level) in the middle of each face in `stairs`. The steps of the stairs are 2 blocks wide. Every tier top is walkable. |
| `stupa(cx, cy, o)` | `stupa` | o: `terraces` (default 3), `base` (bottom terrace width, default 21), `domeR` (default 7.5), `domeH` (default 5), `harmika` (size, default 3), `spireH` (default 6). Builds a `plinth` with stairs on all four faces, then a dome as a `heightfield` of a spheroid `z = top + domeH·sqrt(1 − (d/domeR)²)` (clamped at 0) in `Mat.Whitewash`, then a solid `harmika` block (Mat.Gilt for its top) of `harmika × harmika × 2` on the crown. The spire above the harmika is decoration (5.3). The dome's steep upper part is too steep to climb by rule 4.4; its lower third is climbable from the top terrace. |
| `pagoda(cx, cy, o)` | `temple` | o: `plinthTiers` (default 5), `base` (default 13), `tiers` (roofs, default 3; Nyatapola is 5), `storeyH` (blocks of wall per storey, default 2), `eave` (overhang, default 1), `pitch` (roof grade, default 0.8). Builds a `plinth`, then for each tier a square brick storey (Mat.Brick walls, `storeyH` high), each smaller than the one below by 2 blocks, and a four-sided hip roof over it as a `heightfield` of `z = roofBase + pitch·(dist to nearest edge of the roof rect)`, capped at the next storey's floor, in Mat.Tile. Roofs extend `eave` blocks beyond the walls **over open air** (one slope cell thick, empty beneath) so people can stand under the eaves on the tier below. Use the lowest roof's `pitch = 0.6` so it can be walked on; the rest use `o.pitch`. |
| `shikhara(cx, cy, o)` | `temple` | A stone tower on a plinth (Krishna Mandir style): o: `size` (default 7), `h` (default 9). Square stone shaft whose top curves in: a `heightfield` of `z = base + h·(1 − (d/(size/2))^1.6)` over the top half. Corner pavilions as 1×1 solid blocks with small domes (heightfield) on the plinth's tier. |
| `hill(cx, cy, r, h, o)` | `hill` | A smooth hill: `z = ground + h·smoothstep(1 − d/r)` (smoothstep(u) = u²(3 − 2u)), Mat.Grass, `walkable`. Option `steps: { from: Face, width }` cuts a straight stairway up one side: cells along the stair line get `Stair` shapes one per level, with the heightfield lowered beside them so the stair sits in a cutting. |
| `hiti(r, depth)` | `hiti` | A sunken water spout: the rectangle is dug `depth` levels down (2 by default) as stepped tiers like an inverted plinth, stairs down on one face, a 1×1 water slab at the bottom against the back wall, a stone spout as decoration. Must pass the pit audit (stairs give a way out). |
| `pond(r, island)` | `pond` | A rectangular pond (Rani Pokhari style): `water()` inside a stone kerb, a square island in the middle with a small `pagoda` (one roof, no plinth tiers) and a causeway from one side. |
| `roundTower(cx, cy, r, h)` | `tower` | Dharahara style: collision is the cells whose centre is within `r` of the centre (stepped), solid `h` levels, with a spiral of `Stair` cells up the outside is **not** wanted; instead a ladder up one face and a railed viewing gallery (a ring of `Grate` cells) near the top. Drawn as a real cylinder (deco, 5.3) exactly enclosing the stepped collision, so nothing visible is ever walked into: use the cell-boundary radius `r + 0.5`. |
| `newariHouse(lot, storeys, o)` | — | A Newari brick house: `storeys` 3–5, Mat.Brick walls, a carved-window band on each upper storey (deco), a sloped tile roof (`heightfield`, pitch 0.5, one ridge along the lot's long axis) or a flat roof terrace with a rail on its open sides (half and half by the district rule). |
| `courtyard(r, o)` | — | A bahal: a ring of `newariHouse`s around an open square, entered by a one-block passage through the ring (a covered passage: solid above level 1 of the passage, open below, recorded as an `interior` zone so the cutaway opens it). A small stupa or shrine (1–3 blocks) in the middle, optional. |
| `gate(r, o)` | — | A ceremonial gate: two solid posts and a slope-roofed lintel over the road, lintel at least 3 levels up so vehicles pass under. |

### 5.3 Decoration (drawn, never collides)

Add zone type `'deco'` to `ZoneType`. Its params say what to draw; `src/render/worldmesh.ts`
draws them with small procedural meshes (lathe geometry, boxes, lines). Kinds:

| `params.kind` | Params | Drawn as |
|---|---|---|
| `spire` | `x y z h r` | 13 stacked rings tapering from radius `r` to `r/4` over height `h`, gilded, with a small parasol and pinnacle on top. |
| `eyes` | `x y z size` | The pair of painted eyes on each of the four faces of a stupa's harmika, drawn simply on a canvas texture, with the curl between them. Respectful, plain. |
| `finial` | `x y z h` | A gilded pinnacle on a pagoda's top roof. |
| `struts` | `x0 y0 x1 y1 z` | Carved timber roof struts under an eave, as thin angled boxes every 0.5 blocks along the rectangle's edge, from `z − 1` up to `z`. |
| `bells` | `x0 y0 x1 y1 z` | Small bells hanging from an eave's edge. |
| `windows` | `x0 y0 x1 y1 z face` | A carved wooden window band on a wall face: dark timber frames with lattice, flush with the wall (0.02 out, inside the 2.2-block rule only if the band is above 2.2 over the street; otherwise flush with zero depth). |
| `flags` | `x0 y0 z0 x1 y1 z1 n` | A line of `n` prayer flags (five colours repeating) on a sagging string between two points. |
| `cylinder` | `x y z0 z1 r mat` | A smooth cylinder (round tower body). |
| `parasol`, `lion`, `figure` | `x y z size` | Small guardian statues and parasols for plinth stairs, as simple stacked boxes. These sit **on top of** solid one-block statue blocks placed by the stamp, never on open floor. |

The audit (5.5) checks every deco zone: its bounding box must either lie inside solid cells, or
be at least 2.2 blocks above every standable surface under it.

### 5.4 New materials

Append to `enum Mat` (keep existing numbers; append only, so old maps are unchanged):
`Brick = 25, Whitewash = 26, Gilt = 27, Timber = 28, Stone = 29`. Add `TOP` colours in
`worldmesh.ts`: Brick `0x9c4a32`, Whitewash `0xf2efe6`, Gilt `0xc99a2e`, Timber `0x5a3b24`,
Stone `0x9e958a`, and their side colours through `matColor`. Grip (`GRIP` in `world.ts`):
Brick 0.9, Whitewash 0.75, Gilt 0.8, Timber 0.9, Stone 0.85.

### 5.5 Audit additions (`tests/audit.test.ts`)

- **Slope continuity**: for every pair of neighbouring slope cells (or a slope and a full cube)
  at the same level, the two shared corners differ by at most 1/32. A gap is a crack someone can
  fall into or a lip a car hits.
- **Slope supported**: every slope cell has a solid cell under it, or is part of an eave (a slope
  cell with empty space under it whose neighbour toward the building is solid, at most `eave`
  cells out). Free-floating slopes are errors.
- **Deco clearance** as in 5.3.
- **No sockets on steep ground**: no spawn, pickup or parking within a cell steeper than 0.25.
- **Sacred sites intact**: no `Glass`, no breakable edges (rail, fence) and no props inside any
  `place` zone of kind `stupa`, `temple`, `plinth` or `shrine`; no sockets inside them except on
  their plinth tiers' open floor for pickups explicitly allowed by the recipe (none by default).
- Existing checks must treat slope cells sensibly: "blocks hanging over nothing" must allow an
  eave (as above); "ramp whose foot is off the ground" does not apply to slopes.

### 5.6 Stage 2 acceptance

- Existing outputs and maps unchanged.
- `tests/shapes.test.ts`: each stamp built in a test room passes the audit, the walking graph
  reaches every plinth tier and terrace from the street, and a bot sent to the top tier of a
  plinth arrives within 20 s.
- Commit: "Shape library: plinths, stupas, pagodas, shikharas, hills, hitis, ponds, towers and
  Newari houses".

---

## 6. Stage 3: the test map

New recipe `maps/templetest.ts`, `id: 'templetest'`, `title: 'Temple Test'`, `hidden: true`
(compiled, not offered in the menu), 96 × 96 × 16, ground 3. Add it to `RECIPES` in
`maps/index.ts`. It must pass the validator and the audit. Contents:

| Where (rect or centre) | What |
|---|---|
| A ring road round the edge: streets `x 2–3`, `x 92–93`, `y 2–3`, `y 92–93` meeting at four corner junctions | So traffic and the validator have something to work with. |
| `(24, 24)` | `stupa` with defaults (Boudha in miniature: 3 terraces, base 21). |
| `(70, 24)` | `pagoda` with `tiers: 5, plinthTiers: 5, base: 13` (Nyatapola). Guardian statue blocks on each tier beside the front stair. |
| `(24, 70)` | `hill` radius 14, height 6, with a stair cut up its east side and a small `stupa` (base 7, one terrace, dome 3) on the crown. |
| `(70, 70)` | A square of four `newariHouse`s with a `courtyard` behind, a `hiti` in front, and a crooked two-block-wide lane that steps diagonally across the square (a staircase of offsets: one block east for every one block south, for 12 blocks). |
| `(48, 48)` | A gentle mound (hill radius 8, height 1.5) that a car can drive over. |
| Spawns, pickups, a parked car on each side street | So bots play it. |

`tests/templetest.test.ts`: the soak checks of section 11 on this map, plus: a bot reaches the
top terrace of the stupa, the top plinth tier of the pagoda, and the crown of the hill; a car
drives over the mound without stopping; nobody is stuck over 12 s more than once per 5-minute
match.

Commit: "Temple test map".

---

## 7. Stage 4: proto Kathmandu

### 7.1 What it is

A third city, `maps/kathmandu.ts`, `id: 'kathmandu'`, `title: 'Kathmandu'`, players `[2, 8]`,
**192 × 192 × 16**, ground 3. Like Miami, it is the real city's places and names, **compressed
and rearranged to fit**: the valley's highlights pulled close together. Name the compression
honestly in the file header: Boudha and a Bhaktapur square are pulled in from the east, Patan
from across the Bagmati, and everything is much smaller than real. The point is the character:
brick, timber and tile; tiered temples on stepped platforms; white domes; dense, crooked lanes
opening suddenly onto squares; a few big straight roads with traffic; rivers; a hill.

### 7.2 Layout

Coordinates are blocks; x east, y south. Rectangles are inclusive. Heights are absolute (3 is
the street). Treat positions as the plan's intent: move things a few blocks where roads,
validators or the audit require, and keep the relative geography.

**Rivers and land**
- **Bishnumati river**: runs north to south down the west side, centred on `x ≈ 42`, 4 wide,
  wandering ±2 (use a gentle sine). From the top edge to `y ≈ 156`, where it joins the Bagmati.
- **Bagmati river**: runs east to west across the south, centred on `y ≈ 160`, 6 wide, from the
  east edge to the west edge (west of the junction it carries both).
- Land north of the Bagmati and east of the Bishnumati is the city. West of the Bishnumati is
  Swayambhu and the west bank. South of the Bagmati is a strip of Patan.
- Banks are stone (`Mat.Stone`) embankments one level above the water slab, with `ghat`-like
  stepped stairs down to the water every ~30 blocks on the city side (stairs to a stone
  landing; **no cremation platforms**).

**Roads** (straight, axis-aligned in Stage 4; Stage 5 bends the Ring Road)
| Road | Rect | Kind |
|---|---|---|
| Ring Road, north | `x 46–187, y 4–5` | street (two-way) |
| Ring Road, east | `x 186–187, y 4–154` | street |
| Ring Road, south (along the Bagmati's north bank) | `x 46–187, y 151–152` | street |
| Ring Road, west (along the Bishnumati's east bank) | `x 46–47, y 4–152` | street |
| Kantipath | `x 104–108, y 4–152` | avenue |
| Durbar Marg | `x 122–126, y 30–72` | avenue (ends at Jamal junction with Kantipath via a short street `x 108–122, y 70–71`) |
| New Road | `x 80–152, y 124–128` | avenue (from Basantapur east past Kantipath to Tundikhel's east side) |
| Tripureshwor | `x 46–186, y 144–145` | street |
| Lazimpat / Lainchaur | `x 84–85, y 4–40` | street |
| Thamel loop | streets `y 24–25, x 46–104`; `y 44–45, x 46–104`; `x 64–65, y 4–45` | streets |
| Boudha road | `x 126–186, y 82–83` | street, ending at the Boudha gate |
| Bridges | Thapathali bridge: Kantipath continued south `x 104–108, y 152–170` over the Bagmati into Patan; Kalimati bridge: `y 96–97, x 24–47` over the Bishnumati to the west bank | as the roads they carry |

Every road must end at a junction (the validator); where a road would stop, extend it into a
crossing road, or end it in a small roundabout (`net.roundabout`), as Miami does.

**The old core is mostly not roads.** Between Kantipath and the Bishnumati, south of the
Thamel loop and north of New Road, there are **no lanes for traffic** except the Asan street.
It is lanes and squares on foot (and bikes may be ridden there by players), built from
`Mat.Cobble` and `Mat.Brick` paving. This is true to the city and avoids needing bent traffic
lanes in Stage 4.

**Districts and landmarks** (record a `district` zone for each name, and `neighbourhood`
zones for the smaller names)

| District | Rect | Character and landmarks |
|---|---|---|
| **Thamel** | `x 48–103, y 6–46` | Dense guesthouse streets: 4–6 storey buildings, roof terraces with rails linked by planks (great for roof running), narrow lanes, hanging signs as deco (no real names). |
| **Lazimpat** | `x 86–103, y 6–28` and `x 109–121, y 6–28` | Quieter: walled compounds with gardens, trees. |
| **Narayanhiti** | `x 128–184, y 6–40` | A walled palace compound: a long low palace building, formal gardens, a pond, gates on Durbar Marg. Park class. |
| **Durbar Marg** | `x 109–121, y 30–68` and `x 127–150, y 41–80` | Wide boulevard, modern blocks. |
| **Asan and Indra Chowk** | `x 48–103, y 48–100` | The bazaar: Newari houses 3–5 storeys shoulder to shoulder, crooked lanes 1–3 wide, small squares (toles) with a shrine or small pagoda in each. **Asan Tole** at `(84, 66)`: a small square where six lanes meet, with a small three-roof pagoda (Annapurna temple style) on a low plinth. **Kathesimbhu**: a small stupa (base 9, one terrace) in a courtyard at `(70, 54)`. **Indra Chowk** square at `(74, 86)`. The **old trade route**: a lane 2 wide running diagonally from the north-east corner of Durbar Square `(76, 100)` to Asan `(84, 66)` and on to Thamel `(88, 46)`, built as a staircase of offsets (as in the test map). |
| **Kathmandu Durbar Square** | `x 52–82, y 100–122` | Brick-paved squares. **Taleju temple** at `(76, 104)`: `pagoda` with 3 roofs on a 9-tier plinth (`base 13`), the tallest thing in the old town, on a walled platform. **Maju Dega** at `(60, 108)`: `pagoda` 3 roofs on a 9-tier plinth with stairs on all four sides — the steps where people sit (a `place` of kind `steps` with `params.z` per tier; staff: old-timers and locals sitting). **Kasthamandap** at `(55, 117)`: a wide three-storey timber pavilion (open ground floor with solid posts, upper storeys solid, sloped roofs). **Hanuman Dhoka** palace: `x 66–80, y 108–122`, brick and timber ranges around a courtyard (`courtyard` stamp, large, no shrine), one tall nine-storey tower at its south-east corner (`(80, 120)`, Nautalle style: stacked storeys each with a sloped roof). **Kumari Ghar**: a `courtyard` at `(66, 122)`, building only. Shiva-Parvati temple: a two-roof temple on a plinth at `(66, 104)`. |
| **Basantapur and Jhochhen** | `x 66–96, y 122–143` | **Basantapur Square**: an open brick square `x 70–84, y 123–132` with low market stalls (the existing `market` stalls in Mat.Brick). **Jhochhen (Freak Street)**: a lane 3 wide running south from the square to Tripureshwor, cafés as neutral buildings. |
| **New Road** | `x 84–103, y 110–143` | Shopping street, 4–6 storey modern blocks, a sunken plaza. |
| **Ratna Park and Rani Pokhari** | `x 109–121, y 72–104` | **Rani Pokhari** at `x 110–120, y 74–86`: `pond` with the island temple and a causeway from the south. **Ratna Park**: trees and paths `x 110–121, y 88–104`. |
| **Tundikhel** | `x 109–150, y 106–143` | A huge open ground (`Mat.Grass`, parade-ground flat), the **Bhadrakali** temple (small pagoda) at its south-west corner `(112, 140)`, the **Shahid Gate** (a `gate` over a small roundabout) at `(130, 142)`, **Dharahara** at `(100, 136)`: `roundTower` radius 2, 12 levels, gallery at level 13. **Sundhara**: a `hiti` at `x 94–99, y 138–142`. |
| **Teku and Thapathali** | `x 109–185, y 144–150` | Riverside: workshops and yards (industrial class), the body shop. |
| **Swayambhu** | west bank, `x 2–38, y 30–110` | A `hill` centred `(20, 68)`, radius 17, height 8 (summit at 11), its east side a long straight stairway (`steps: { from: 1, width: 3 }`) from the bank at `(37, 68)` up to the summit. On the summit: a `stupa` (base 13, 2 terraces, dome 4.5), two `shikhara`s flanking it (`(14, 64)` and `(26, 64)`, size 5, h 7), prayer flags (deco) from the spire to the trees. A ring path round the hill's foot. Park class. |
| **West bank** | `x 2–38, y 6–28` and `x 2–38, y 112–154` | Low houses, workshops, the Kalimati bridge landing. Suburb class. |
| **Boudha** | `x 152–184, y 44–86` | The **Boudhanath stupa** at `(168, 62)`: `stupa` with `terraces: 3, base: 23, domeR: 8, domeH: 5.5, harmika: 3, spireH: 7`, deco eyes on the harmika and flags from the spire to the ring of buildings. A circular plaza around it, radius 15 from the centre (rasterise: cells whose centre is within 15 are plaza), ringed by `newariHouse`s and monastery buildings (gilded roof tips as deco) whose fronts follow the circle (stepped). An arched entrance gate on the south side `(168, 78)` to the Boudha road, with a row of bollards (`PropT.Bollard`, solid) across it so no vehicle gets into the plaza. (A `novehicle` zone type exists in `ZoneType` but nothing enforces it; do not rely on it.) Tourist class. |
| **Taumadhi (Bhaktapur)** | `x 152–184, y 88–126` | A brick square with **Nyatapola** at `(166, 104)`: `pagoda` with `tiers: 5, plinthTiers: 5, base: 13`, guardian statue pairs on every tier beside the stair (statue blocks + deco figures), and the **Bhairavnath** temple (a broad three-roof temple on a low plinth) at `x 174–182, y 100–108`. Bazaar class. |
| **Patan** | south bank, `x 60–150, y 164–190` | **Patan Durbar Square** around `(110, 178)`: a `shikhara` (Krishna Mandir: size 7, h 9, on a three-tier plinth) at `(104, 176)`, a palace range `x 112–130, y 170–184` (courtyards), two pagodas. Reached by the Thapathali bridge. Bazaar class. |

**Places for the rules** (use the existing `Places` stamps from `src/map/places.ts` with
generic names; place them on the straight roads so the existing stamps fit):
- Hospitals: one on Kantipath north (`x 109–120, y 40–50`, "Hospital"), one in Patan
  (`x 132–145, y 172–180`, "Patan Hospital"). (Respawn uses them.)
- Police: one in Durbar Marg district (`x 128–140, y 66–76`, "Police Headquarters"), one at
  Basantapur (`x 86–92, y 130–136`, "Police Post"), one in Thamel (`x 52–58, y 26–32`,
  "Tourist Police").
- Fire station: Teku (`x 120–130, y 145–150`).
- Body shop and gas station: Teku and Tripureshwor.
- Schools: one in Lazimpat; a university campus west of Swayambhu's foot.
- No banks, malls or casinos by real names. No billboards on or near temples; a few on New Road
  and Kantipath only.

### 7.3 People and traffic

Add two district classes to `DistrictClass` in `src/sim/data/districts.ts` and fill **every**
table keyed by it (`TRAFFIC`, `PARKED` there, `PEOPLE_MIX` in `src/sim/data/people.ts`; the
type checker will tell you if one is missing):

- `bazaar` (Asan, Indra Chowk, Durbar Square, Taumadhi, Patan):
  - people: Local 40, Shopper 18, Old-timer 14, Street vendor 10, Student 8, Office worker 4,
    Tough 4, Tourist 2
  - traffic: Scooter 30, Motorbike 25, Bicycle 10, Compact 10, Taxi 10, Van 6, Pickup 4,
    Box truck 3, Bus 2
  - parked: Scooter 35, Motorbike 30, Bicycle 15, Compact 10, Taxi 10
- `tourist` (Thamel, Basantapur and Jhochhen, Boudha):
  - people: Tourist 34, Local 26, Shopper 14, Street vendor 10, Student 6, Tough 4, Skater 4,
    Jogger 2
  - traffic: Taxi 22, Scooter 24, Motorbike 18, Compact 14, Bicycle 8, Van 8, Sedan 6
  - parked: Scooter 30, Motorbike 25, Taxi 20, Compact 15, Bicycle 10

Use the indexes in `PEOPLE` and `CARS` (Compact 0, Sedan 1, Taxi 2, Pickup 5, Van 6, Bus 7,
Motorbike 12, Bicycle 13, Scooter 19, Box truck 20). Map the other districts to existing
classes in `DISTRICT_CLASS`: Durbar Marg, New Road and Kantipath → `centre`; Lazimpat, West
bank → `suburb`; Narayanhiti, Ratna Park and Rani Pokhari, Tundikhel, Swayambhu → `park`;
Teku and Thapathali → `industrial`.

Gathering places (zones of kind `steps` and `tables`, with `STAFF` entries): Maju Dega's
steps (old-timers and locals, sitting, `params.z` per tier), Basantapur's stalls (street
vendors standing), Boudha's plaza ring (locals and tourists walking the circle: give them a
`kora` habit — walk clockwise round the stupa on the plaza — as a new `post` variant in
`src/sim/ai/people.ts`, or leave it for later if it is the last thing standing between you and
done).

### 7.4 Sockets and balance

- Spawns: 40, spread over streets, squares, roofs and terraces (`City.finish` counts). None on
  sacred sites (1.7).
- Pickups: on squares, roof terraces in Thamel and New Road, the hill's paths, the riverbanks.
  Never on temples or stupas.
- A tank in the Teku yards; helicopters on pads in Narayanhiti's gardens, on Tundikhel, and on a
  roof in New Road.
- Boats: none (the rivers are shallow); the rivers drown as water does now.

### 7.5 Stage 4 acceptance

- The map compiles, validates, and passes the audit with 0 things wrong.
- `npm test` passes. `tests/placement.test.ts` and `tests/mapfile.test.ts` already loop over
  every recipe, so they cover the new map automatically. `tests/audit.test.ts` checks
  `['saltmarsh', 'miami']` unless given a map name: add `'kathmandu'` (and `'templetest'`) to
  that list. `tests/overlap.test.ts` takes one map name (default Saltmarsh): run it with
  `kathmandu` by hand, and add a second run inside the file if it passes.
- Soak (`npx tsx tools/pace.ts kathmandu 8`): a death at least every 10 s on average, stuck-over-
  12 s events at most 3 per match, sim cost at most 0.5 ms a tick.
- In the browser (`http://localhost:5183/?map=kathmandu`; start the dev server with
  `npx vite --port 5183 --strictPort` from the project folder), take screenshots of: Boudha from
  above, Nyatapola, Swayambhu's stairway and summit, Durbar Square, an Asan lane, Thamel's
  roofs. `__game.zcheck()` returns an empty list.
- Commit: "Proto Kathmandu: a third city of temples, stupas, crooked lanes and squares".

---

## 8. Stage 5: bent and curved lanes

### 8.1 Data (`src/sim/lanes.ts`)

Generalise `LaneSeg` without breaking existing maps:

```ts
export interface LaneSeg {
  // existing fields, unchanged in meaning: id, dir, len, prio, ax, ay, az, bx, by, bz,
  // from, to, fj, tj, clen, out
  /**
   * The lane's centre line as points, start to end, with heights. Absent for a straight
   * axis-aligned lane (then it is [a, b]). len is its length along the points.
   */
  pts?: { x: number; y: number; z: number }[];
}
```

- For an old segment (`pts` absent), every function must give **exactly** the same numbers as
  now. Write the polyline code so that for a two-point line along an axis the arithmetic reduces
  to the old expressions (`along = (x − ax)·DIRX + (y − ay)·DIRY`), or simply keep the old code
  path when `pts` is absent. Prefer the latter: it is the safest way to keep existing maps
  identical.
- For a polyline segment: `dir` is the compass direction nearest its overall heading (used only
  by the signal phase and turn classification fallbacks); `len` is the polyline length;
  `ax ay az` and `bx by bz` are its ends.
- `LaneGraph` keeps a cumulative-length array per polyline segment and implements:
  - `along(s, x, y)`: projection onto the nearest piece of the polyline, as distance from the
    start (searching pieces near the last answer for speed; give `Drive` a `pi` hint field).
  - `lateral(s, x, y)`: signed distance from the centre line (callers use its absolute value).
  - `zAt(s, along)`: interpolate the points' heights.
  - `pointAt(s, along)`: a new function giving `{x, y, z, hx, hy}` (position and unit heading)
    at a distance along; for old segments it is the obvious straight-line answer.
  - `segIndex` covers every cell the polyline passes within 0.5 of (rasterise each piece).
  - `randomPoint` uses `pointAt`.

### 8.2 Building curved roads (`src/map/roads.ts`)

```ts
/**
 * A road along a centre line of points (any angles, any spacing), `width` blocks wide.
 * Carriageway cells are those whose centre lies within width/2 of the centre line. Lanes are
 * the centre line offset by half a lane, one block per lane, two-way unless opts.dir.
 */
path(kind: RoadKind, pts: { x: number; y: number }[], width: number, opts: RoadOpts = {})
```

- Smooth the given points with a Catmull-Rom spline sampled every 0.5 blocks before offsetting
  lanes. Offset curves must not self-intersect: assert a minimum radius of 3 blocks.
- Paint carriageway cells as `Mat.Road`, record them in the footprint, add lane polylines.
- **Junctions**: where carriageway cells of two different roads overlap on the same level, those
  cells are junction area. Each lane is cut where it enters and leaves junction area; the pieces
  outside become segments. Connectors join each incoming lane end to each outgoing lane start
  with a cubic Bézier (control points 40% of the gap along each lane's heading), sampled every
  0.5 blocks into `Connector.pts`. Turn class by the change in heading `Δ` (radians, positive =
  clockwise from above, i.e. a right turn in sim coordinates where y points south): straight if
  `|Δ| < 0.5`, right if `Δ ≥ 0.5`, left if `Δ ≤ −0.5`, U-turn if `|Δ| > 2.6`.
- **Signals** with bent approaches: group a junction's incoming segments into two phase groups
  by heading modulo π (the first incoming segment defines group 0; others within 45° of its axis
  join it). Store `phaseGroup` on each segment; `lightGreen` takes the group instead of `dir`
  when a junction has any polyline approach. Old junctions keep the `dir` rule.
- The existing `road()`, `ramp()` and `roundabout()` are unchanged and produce plain segments.

### 8.3 Driving (`src/sim/ai/drive.ts`)

- `driveStep`: replace the straight look-ahead (`tx = seg.ax + DIRX[seg.dir]·(along + look)`)
  with `pointAt(seg, along + look)`. On a curve, slow down: `vt ≤ sqrt(4·r)` where `r` is the
  turning radius of the next 4 blocks of lane (from the heading change over that distance), with
  a floor of 3.
- Everything else (connectors, signals, yields, the obstacle and people probes) is unchanged.
- Kerb parking (`City.kerbParking`) and lane paint (`buildWorld` in `worldmesh.ts`) follow
  polylines: offsets from `pointAt`.

### 8.4 Format

`LGRF` already stores segments as JSON. A polyline segment writes its `pts` (rounded to 1/64
like other positions). Old segments have no `pts` and are written exactly as now, so old maps
stay byte-identical.

### 8.5 Use it on Kathmandu

- Replace the rectangular Ring Road with a smooth loop (`path`) of about 10 control points
  following the map's edges and the river banks.
- Add the **Asan–Indrachowk road** as a gently bending one-way street (width 3) from New Road
  north through Indra Chowk to Asan and on to Thamel's loop. Traffic in the bazaar is mostly
  scooters, as in real life.
- Bend the Boudha road and the Tripureshwor road to follow the river.

### 8.6 Tests (`tests/curves.test.ts`) and acceptance

- On a test room with a circle road of radius 12 and an S-bend: traffic drives round for
  5 minutes with no car leaving the lane by more than 1 block and none stuck over 10 s.
- A signalled junction where a curved road meets a straight one: cars stop on red, go on green,
  no collisions in 5 minutes.
- Existing maps unchanged (section 3) — this is the stage most likely to break that; check it
  first.
- Kathmandu soak as in 7.5. Commit: "Bent and curved lanes; Kathmandu's Ring Road and Asan road
  follow the city".

---

## 9. Stage 6 (optional, only if everything above is done and solid)

1. **Diagonal walls**: shapes `DiagNW, DiagNE, DiagSE, DiagSW` (the solid half named by its
   corner), full height. Needs: `surface/solidAt` (point-in-triangle), people (circle against the
   hypotenuse), cars (`boxVsRect` generalised to a triangle: separating-axis test with the
   hypotenuse normal added, same "open sides" idea for the two square sides), nav (a diagonal
   cell is never a node; neighbours across a diagonal are not linked), drawing, format (no format
   change: they are ordinary shapes in `COLS`). Use them for building corners on Kathmandu's
   crooked lanes. Write `tests/diagonal.test.ts` in the style of 4.11.
2. **Rolling props** on slopes (if not done in 4.8).
3. **The kora**: people walking clockwise round Boudha and Swayambhu.

---

## 10. Files you will touch (checklist)

| File | Change |
|---|---|
| `src/sim/world.ts` | `Shape.Slope`, `corner`, `setSlope`, `slopeT`, `topAt`, `gradAt`, `isSlope`; `surface`, `stackTop`, `solidAt`, `ceiling`; new `Mat` values; grips |
| `src/sim/tuning.ts` | slope constants |
| `src/sim/onfoot.ts` | `canMove` slope sampling and steepness; sliding in `updateChar` |
| `src/sim/driving.ts` | `cellState` patched slopes, `carContact` patch contacts, `cSlope` |
| `src/sim/nav.ts` | `topAt`, steepness on links, `nodeOk`, `nodePos` |
| `src/sim/sim.ts` | `sees()`; per-car scratch (`cMask`) |
| `src/sim/ai/bots.ts`, `police.ts`, `people.ts` | use `sim.sees` |
| `src/sim/ai/spawn.ts` | staff `params.z` |
| `src/sim/heli.ts`, `props.ts` | landing on slopes; (optional) rolling |
| `src/sim/lanes.ts`, `src/sim/ai/drive.ts`, `src/map/roads.ts` | Stage 5 |
| `src/sim/data/districts.ts`, `src/sim/data/people.ts` | `bazaar`, `tourist` classes and mixes; Kathmandu district names |
| `src/map/format.ts` | `SLOP` chunk; polyline `pts` in `LGRF` |
| `src/map/city.ts` | `heightfield`; sockets avoid steep ground; kerb parking along polylines |
| `src/map/shapes.ts` (new) | the stamps |
| `src/map/tidy.ts` | treat slopes in its checks (eaves are not floating; pits with slopes) |
| `src/render/worldmesh.ts` | `SmoothBuilder`, slope tops and sides, deco, new material colours, polyline lane paint |
| `maps/templetest.ts`, `maps/kathmandu.ts` (new), `maps/index.ts` | the maps |
| `tests/slopes.test.ts`, `shapes.test.ts`, `templetest.test.ts`, `curves.test.ts` (new); `audit`, `mapfile`, `placement`, `overlap` (extended) | tests |
| `docs/archive/PHYSICS.md` | a section on slope cells: the fall-through rule, the grade limits, sliding, how cars meet slopes |
| `README.md` | the third city; the new files in "Code layout" |

---

## 11. Verification after every stage

1. `npx tsc --noEmit` — clean.
2. `npm test` — all suites pass.
3. Section 3 comparison — every existing output and map identical.
4. `npm run build` — clean.
5. Soaks on every map that changed or was added: `npx tsx tools/pace.ts <map> 8`. Budgets: sim
   at most 0.5 ms a tick; stuck-over-12 s at most 3 per match (Saltmarsh and Miami must keep
   their present numbers exactly, since they must not change at all).
6. Browser: open the map, look at what the stage added, `__game.zcheck()` empty, no console
   errors. To drive or walk by script, step the simulation directly (`__game.sim.step()`), since
   `__game.advance()` overwrites the player's input from the keyboard each tick.

---

## 12. Pitfalls (learned the hard way on this codebase)

- **A road laid after a ramp flattens the ramp's foot** if it runs through it: `road()` clears
  blocks on its rectangle at street level. Lay roads first, or keep shapes clear of later roads.
  The same applies to slopes: build heightfields after the roads they meet.
- **District fills re-run with a different random sequence if you change which cells are free
  before them.** Anything cut into the street after the fill (like Saltmarsh's canal steps) must
  be done after `c.lots(...)` calls, or the whole district changes.
- **Random draws must stay in order.** If you skip something conditionally inside a loop that
  draws random numbers, draw first and skip after, or every later draw shifts (see
  `roofRamps()`'s billboard-post skip).
- **Pits**: any spot you can drop into on foot and not climb out of traps bots. The audit's pit
  check and `tidy`'s `fillPits` catch them; a hiti or a courtyard with only a passage in must
  have its stairs or opening.
- **Validator**: every lane must start and end at a junction. Extend dead-end roads into a cross
  road or end them in a roundabout.
- **`world.los` refuses height differences over 0.9**: on hills use `sim.sees` (4.5).
- **Faces sharing a plane flicker.** Run `__game.zcheck()` after adding any model or deco.
- **Things drawn but not built** (deco) must be above head height or inside solid: the audit
  checks it.

---

## 13. As built (2026-12-07)

Everything in stages 0 to 6 was built. The order was changed at the owner's request, so the
engine was finished and proven before any city was laid out: baseline, slope cells, diagonal
walls and rolling props, bent lanes, the shape library, the Temple Test map, Kathmandu, the
walk round the stupas.

### Results

| Check | Result |
|---|---|
| Existing maps (Saltmarsh, Miami, Legacy, Road Test) | Compiled files byte-identical; every existing test, soak and report prints what it printed before |
| Test suites | 20, all passing (`npm test`). New: `slopes`, `diagonal`, `curves`, `templetest`, `kathmandu` |
| Map audit | 0 things wrong on Saltmarsh, Miami, Temple Test and Kathmandu |
| Kathmandu, 8 bots, 4 seeds of 5 minutes | A death every 5.9 s (budget 10); 2.75 stuck-over-12-s events a match (budget 3); 0.33 ms a tick (budget 0.5) |
| Kathmandu traffic | 72% moving; 95 cars in 100 on bent lanes within 0.19 of a block of the lane's line |
| Curved-road test | 86% moving, longest stop 15 s, 1.0 bumps per 10 car-minutes against 2.7 on the straight-road map |

### Where it differs from the plan

- **Slope cells (4.1, 4.2).** Corner heights are signed (-4 to +4 blocks from the cell's
  floor), not 0 to 32, and every cell a steep surface passes through holds the same four
  corners. With corners limited to the cell, a surface crossing a level leaves a lip of up to
  the height it crosses by; this way it is exact. `docs/archive/PHYSICS.md` part 7 has the rule.
- **Steepness on foot (4.5).** Judged along the direction walked, not by the slope's grade
  alone, so steep ground can be crossed on the slant. Sliding is a pull to a set speed, not an
  acceleration.
- **Bent lanes (stage 5)** were built before the city, and Kathmandu used them from the
  start: the Ring Road is one closed curve, and a one-way road winds through the bazaar from
  New Road by Indra Chowk and Asan to Thamel. The Boudha and Tripureshwor roads were left
  straight. Junction lanes are matched by position (rightmost to rightmost), not nearest.
  A driver on a bend judges obstacles along the lane's own line. Kerb parking does not follow
  bent lanes.
- **The tower (5.2).** Dharahara is eight-sided, its corners cut with diagonal walls, and is
  drawn exactly as it collides. The plan's drawn cylinder round a stepped collision would have
  let people walk into what they see.
- **The water spout (5.2)** is one level deep, not two: the map's water is drawn as one sheet
  at height 1.5, and a deeper court would show it. Its basin is a new harmless material
  (`Mat.Pool`), since `Mat.Water` drowns.
- **Hills (5.2).** The stairway is a real even climb from foot to top (banked or cut as the
  hill needs), paved in stone, not a flight of stair blocks.
- **Pagodas (5.2).** The body steps in two blocks a roof, so five roofs need a platform 21
  wide (the plan's 13 fits three). The ground storey is never less than two levels, so people
  can walk under its eaves. Struts are left off the lowest roof and guardians stand on
  pedestals two blocks high, both so that no decoration is within reach.
- **Map height.** Temple Test and Kathmandu are 20 levels high, not 16: Nyatapola (five
  platform tiers, five storeys) needs 18.
- **Kathmandu's layout (7.2)** keeps the plan's geography and most of its coordinates, moved
  where roads, the validator or the audit needed: Boudha is centred at (164, 58) on a ring 13.5
  across with a square walk round the platform; Taleju stands on a five-tier platform 17 wide
  and Maju Dega on a four-tier one 11 wide; Swayambhu's hill is 7 high and 18 across; the west
  bank has one road (the Kalimati bridge road and a turning circle); Patan is a loop of four
  streets with Krishna Mandir, a pagoda and a palace courtyard.
- **Closed pockets.** Houses built shoulder to shoulder wall in lanes and yards. A new pass
  (`City.openPockets`) cuts a covered passage through the thinnest wall to each, never through
  a temple or a named place. Squares are laid round every landmark before the houses are.
- **Routes never cross a tiled roof**, since the only way off one is to jump.
- **Staff at a height (4.8).** A place may give `params.z`; the walk round Swayambhu uses it.

### Left out

- Sitting on a temple's steps tier by tier (Maju Dega): the squares below have people at
  tables instead.
- A university, and a school on the west bank.
- Kerbside parking along bent lanes; road surfaces that follow the curve instead of whole cells.
- Curved elevated roads (a path is at street level).

### Known rough edges

- (Fixed 2026-12-08.) Bots looping on ladders. The cause was not the stuck check, as first
  written here: a bot re-planned its route and re-chose its goal while on the ladder and at
  each end of it, so it climbed for a weapon, turned back for an enemy, and never arrived.
  Bots now finish a ladder before deciding anything, and fetch what they set off for.
- `__game.zcheck()` lists a few name boards on Kathmandu, as it does on Miami: the roof signs'
  two panels meet along an edge. None are from the new shapes.
- The dome's rim is drawn as flat-shaded strips where it is near vertical, so the shaded side
  of a stupa looks faceted close up.
- Not played by hand: every check above is a headless test or a screenshot.
