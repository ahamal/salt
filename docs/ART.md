# Art guide

The rules every drawing in the game follows, as they stand. The long account of how the look was arrived at, with its numbers for
people, vehicles, effects and light, is in [archive/ART_DIRECTION.md](archive/ART_DIRECTION.md); where the two differ, this one is right.

## The rules

1. **Only parts anybody could name at a glance,** as heavy plain shapes. A part that needs explaining comes off. Plain does not mean bare: strength comes from big simple shapes, not from small extras.
2. **Quiet walls.** Buildings are background. Bright colour is kept for signs, awnings, vehicles, pickups and players.
3. **No two surfaces on the same plane, anywhere.** Where two colours meet on one face, one stands at least 0.004 of a block proud (0.012 on buildings). Anything else flickers. This is kept for you: whatever is drawn is parted from what it lies on when it is made (`src/render/art/settle.ts`), so draw things in order, what goes on top last; and `npm test -- flicker` searches everything in the game and names the line of code behind any that slip through. Run it after drawing anything new.
4. **What looks solid is solid.** Anything that sticks out more than a quarter of a block is solid in the simulation or is left off, unless it is well over head height.
5. **A roof that can be reached carries nothing but paint.** Tanks, heaters and laundry go on roofs out of reach.
6. **Doors are at street level.** A raised door means a raised floor.
7. **Fronts are never stretched.** A longer wall gets more bays, not wider ones: one window to a block, one storey to a level.
8. **Marks on the ground are uneven blots,** never neat discs, and stay clear of the road paint.
9. **Temples and stupas are left in peace:** no pickup, no spawn, and nothing that breaks, on them.
10. **Names on signs are made up,** and no other game's look, names or characters are copied.
11. **A pose is worked out only from what an online player's machine is told,** so that everybody sees the same thing.

## Sizes

- A block is the unit. Roads and pavements: `src/map/standard.ts`. People and vehicles are drawn at full size and shown at `SIZE` (`src/sim/tuning.ts`).
- Gaps between buildings are at least two blocks, unless they share a wall.

## Where each thing is drawn

| What | The one place |
|---|---|
| Every building in the game | `src/render/blocks.ts`, with `src/render/kathmandu.ts` for that city's |
| What stands on roofs | `roofPart` in `src/render/art/buildings.ts` |
| Vehicles | `src/render/art/vehicles.ts` (their names and sizes: `src/sim/data/vehicles.ts`) |
| People | `src/render/art/people.ts` |
| Pickups and crates | `src/render/art/items.ts` |
| Flower pots, window boxes and what grows in them | `src/render/art/pots.ts` |
| Street furniture, trees, signs | `src/render/art/props.ts`, `street.ts`, `ground.ts` |
| Shrines, wires, lights, flags | `src/render/deco.ts` |
| The houses of a hill bazaar (verandas, shutters, balconies, bougainvillea) | `src/render/bazaar.ts`; what is solid of them: `bazaar: true` on a row in `src/map/houses.ts` |
| A chowk, after the palace courts of Patan ([its note](NEW_CHOWK.md)) | `src/render/chowk.ts`; what is solid of it: `src/map/chowk.ts` |
| The Kasthamandap | `src/render/mandap.ts`; what is solid of it: `src/map/mandap.ts` |
| Pigeons | `src/render/art/pigeons.ts` |
| A public dhunge dhara, after Manga Hiti in Patan | `src/render/dhara.ts`; what is solid of it, and its plan: `src/map/dhara.ts` |
| The stupa | `src/render/art/stupa.ts` (its sizes: `STUPA` in `src/map/kathmandu.ts`) |
| The sleeping cow, and how it moves | `src/render/art/cow.ts` |
| Explosions, fire, smoke | `src/render/art/fx.ts` |
| Colours | `src/render/art/palette.ts` |

The art lab (`/lab.html`) shows these on their own. What is under "Not used yet" is a design no map has so far; the dev page lists those too.

## How a change is made

Change it in its one place, look at it in the lab or on one of the Yards, and it is changed on every map.
