# Carjack City

An original top-down 3D city combat game for the browser: you against bots in a
living city with traffic, pedestrians and police. Steal cars, climb fire escapes
to rooftops, grab weapons and power-ups, and win one of three match modes.

The map and art are placeholders. Graphics are low-poly boxes generated in
code; there are no asset files.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints. Add `?map=miami`, `?map=saltmarsh` or `?map=kathmandu` to start on a map
(`?map=templetest` shows every temple shape on one small test map; `?map=fabrictest` a round stupa in a tangle of lanes and angled houses).

Other scripts:

- `npm test` runs every test suite in `tests/`, a few at a time, and lists any failures. `npm test -- cars people` runs just those.
- `npm run build` typechecks and makes a production build in `dist/`.
- `npm run maps` compiles the map recipes in `maps/` into `public/maps/*.map` (done automatically by `dev` and `build`).
- `npm run soak` plays bot-only matches headless in all three modes and prints stats; `npm run pace -- miami 8` measures a map's pace over four seeded matches.

## Controls

| Action | Keys |
|---|---|
| Walk / drive | `W` `S` or `↑` `↓` |
| Turn / steer | `A` `D` or `←` `→` |
| Fire | `J`, `Ctrl` or mouse click |
| Jump, or handbrake in a car | `Space` |
| Get in / out of a car | `E` or `Enter` |
| Switch weapon | `X` / `Z` or mouse wheel |
| Drop mine or oil (in a car) | `Shift` |
| Full map (the match carries on) | `Tab`, or the button on the minimap |
| Helicopter: climb / sink | `Space` / `Shift` (then `W` `S` `A` `D` to fly and turn, fire for the nose gun) |
| Horn, mute, pause | `H`, `M`, `Esc` |

The table shows the keys shared by all schemes. Two control modes are in the menu, and both aim with the mouse:

- **Reticle aim**: the mouse is captured and steers a reticle that stays put in the world as the view turns (`Esc` releases it and pauses). The character always faces the reticle.
- **Cursor aim** (default): the ordinary cursor stays free. You run the way you push and face where you run; hold fire and the character turns to shoot at the cursor. In both modes, putting the cursor on someone marks them and holding fire locks on.

In a tank the turret follows the mouse in either mode, wherever the hull is driving; on a bike the rider aims a pistol or SMG the same way.

The camera is a tilted chase view: while you are moving it eases round behind the way you face, and `C` swings it behind you.

## Modes

- **Deathmatch**: +1 per kill, −1 if you kill yourself, drown or get busted. First to the limit wins.
- **Points**: 2,000 for a kill, 1,000 for a roadkill, 3,000 for a kill by exploding car or mine, plus points for pedestrians, cops and wrecked cars. Chained kills raise a multiplier up to x5.
- **Tag**: one player is IT. IT cannot use weapons or collect pickups, and any car IT drives slowly breaks down. Only time spent as IT scores; kill IT to become IT.

## What is in the world

- Three cities, each 192 x 192 blocks: Saltmarsh, a port city on a river mouth; Miami, built from the real city's neighbourhoods; and Kathmandu, a first small one, with its stupas and tiered temples, brick bazaar, a hill to climb and a ring road that curves.
- Ground that slopes any way (hills, domes, tiled roofs), buildings at any angle and round things round, roads that bend, and lanes and plots that are grown instead of ruled, alongside the blocks and straight streets of the first two cities.
- Height matters: stairs and fire escapes lead to roofs, neighbouring roofs are linked by ramps, long falls hurt or kill, bullets stay on their own level, and water kills anyone on foot and sinks any car.
- Stunt ramps over the canal and the river.
- Eight weapons on foot (pistol, SMG, shotgun, rocket launcher, flamethrower, molotovs, grenades, electro gun), three car weapons (guns, mines, oil), five power-ups, and a tank at the docks.
- Helicopters on marked pads (four on Saltmarsh): they lift off once the rotor is up to speed, hover where they are left, fly over anything lower than they are, and land on any level ground or roof.
- Traffic that follows lanes and traffic lights, pedestrians that panic, and police with up to three wanted levels (patrol cars, armed officers, a SWAT van).

## Code layout

```
src/
  main.ts           menus, input and the game loop
  sim/              the whole game, with no rendering: what would run on a server
    sim.ts          the Sim: state, making and finding things, and the 1/60 s step
    onfoot.ts weapons.ts lockon.ts doors.ts driving.ts heli.ts
    damage.ts projectiles.ts props.ts rules.ts
                    one system each, as functions of the Sim
    tuning.ts       numbers and helpers the systems share
    defs.ts         core types: people, vehicles, shots, inputs, events, match settings
    data/           what the city is made of: weapons, vehicles, people, districts, props
    ai/             traffic, pedestrians, police, ambulances and fire engines, and the bots
    world.ts collide.ts nav.ts lanes.ts rng.ts gamemap.ts
                    the block world, shapes meeting shapes, walking routes, the lane graph,
                    the seeded random numbers, and the map as the Sim runs it
  map/              building maps: the city and road builders (straight and curved), places,
                    the height-field tool and the temple shapes built with it, the street fabric
                    (grown lanes and plots), the clean-up
                    pass, the compiled .map format, and the old procedural island
  render/           the Three.js view (renderer, models, world mesh, particles), HUD and sound
maps/               the map recipes: Saltmarsh, Miami, Kathmandu, the old island, the road test, the temple test
tests/              the test suites (npm test)
tools/              the map compiler and headless soaks and reports
docs/               design notes: physics, vehicles, city life, the roadmap, the plan for sloped
                    ground, domes and curved roads (HIFI_WORLD.md), and free-form buildings and
                    grown streets (FREEFORM.md);
                    research/ holds the reference research on the games that inspired the mechanics
```

The simulation runs at a fixed 60 ticks a second from a seeded random generator, so a match
with the same seed and inputs plays out the same every time. The tests rely on that.
