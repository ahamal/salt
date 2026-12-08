# Carjack City

An original top-down 3D city combat game for the browser: you against other people and
bots in a living city with traffic, pedestrians and police. Steal cars, climb fire escapes
to rooftops, grab weapons and power-ups, and win one of six match modes.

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

## Play online

The home screen offers four ways in:

- **Quick play** puts you in an open match with room, or starts one filled with bots that others can join.
- **Private match** sets up a match and gives you a link to send. It runs on the game's servers, or, on a computer, in your own browser tab with friends connecting straight to you (the match then ends when you close the tab).
- **Join** takes a match code; a link with `?game=<code>` does the same.
- **Practice** is you against bots in your own browser, with no connection needed.

Bots fill empty seats and are marked as bots. A person who joins takes over a bot's seat and score; when they leave, a bot takes it back.

There are three ways to run the match servers, all running the same code (`src/net/server.ts`):

| Where | How |
|---|---|
| Cloudflare (the public game) | `npm run build`, then `npx wrangler deploy`. One Durable Object per match, billed only while somebody is in it. `npx wrangler dev` runs the same thing on this machine. |
| A server of your own | `npm run server` (Node, port 8787; `--port`, `--maps`, and `--delay`/`--loss` to feel a bad link). Open the game with `?server=ws://localhost:8787`. A page served over https needs a secure address: put a tunnel such as `cloudflared tunnel --url http://localhost:8787` in front and use the `wss://` address it prints. |
| In a browser tab | Private match, "This computer". Nothing to install. |

How it works, and what was measured, is in [docs/NETCODE.md](docs/NETCODE.md).

Other scripts:

- `npm test` runs every test suite in `tests/`, a few at a time, and lists any failures. `npm test -- cars people` runs just those.
- `npm run build` typechecks and makes a production build in `dist/`.
- `npm run maps` compiles the map recipes in `maps/` into `public/maps/*.map` (done automatically by `dev` and `build`).
- `npm run soak` plays bot-only matches headless in all three modes and prints stats; `npm run pace -- miami 8` measures a map's pace over four seeded matches.
- `npm run netsoak -- kathmandu 8 60 2` measures what online play costs (bandwidth, server time, prediction error) for a map, a number of clients, a delay in ms and a loss in percent.
- `npx tsx tools/cftrial.ts <http address> 2 60` connects real clients to a running server and reports whether the match keeps time.

## Controls

| Action | Keys |
|---|---|
| Walk / drive | `W` `S` or `↑` `↓` |
| Turn / steer | `A` `D` or `←` `→` |
| Fire | `J`, `Ctrl` or mouse click |
| Jump, or handbrake in a car | `Space` |
| Get in / out of a car (beside a team-mate who is driving: ride with them and shoot) | `E` or `Enter` |
| Sprint (into somebody: knock them down) | `Shift` |
| Roll: dodge, vault a rail, put out fire | `Q` or right click |
| Reload (it also reloads by itself) | `R` |
| Say one of six fixed things, online | `1` to `6` |
| Switch weapon | `X` / `Z` or mouse wheel |
| Drop mine or oil (in a car) | `Shift` |
| Full map (the match carries on) | `Tab`, or the button on the minimap |
| Helicopter: climb / sink | `Space` / `Shift` (then `W` `S` `A` `D` to fly and turn, fire for the nose gun) |
| Horn, mute, pause | `H`, `M`, `Esc` |

A gamepad works throughout: left stick moves, right stick aims, right trigger fires (and accelerates when driving, with the left trigger as the brake and the right bumper to fire), `A` jumps, `B` rolls, `X` gets in and out, `Y` and the bumpers change weapon, `Start` pauses. On a touch screen the left thumb gets a stick wherever it lands and the right an aiming stick that fires when pushed past half way, with buttons above it.

The table shows the keys shared by all schemes. Two control modes are in the menu, and both aim with the mouse:

- **Reticle aim**: the mouse is captured and steers a reticle that stays put in the world as the view turns (`Esc` releases it and pauses). The character always faces the reticle.
- **Cursor aim** (default): the ordinary cursor stays free. You run the way you push and face where you run; hold fire and the character turns to shoot at the cursor. In both modes, putting the cursor on someone marks them and holding fire locks on.

In a tank the turret follows the mouse in either mode, wherever the hull is driving; on a bike the rider aims a pistol or SMG the same way.

The camera is a tilted chase view: while you are moving it eases round behind the way you face, and `C` swings it behind you.

## Modes

- **Capture**: two teams and three zones. Stand in a zone with no enemy in it to take it; every zone your team holds scores a point a second. The first team to the limit wins.
- **Survivor**: one life a round. The last player alive takes the round; first to the limit of rounds wins.
- **Team Deathmatch**: Gold against Blue. A kill scores for your team and nobody can hurt their own side. The first team to the limit wins.
- **Deathmatch**: +1 per kill, −1 if you kill yourself, drown or get busted. First to the limit wins.
- **Points**: 2,000 for a kill, 1,000 for a roadkill, 3,000 for a kill by exploding car or mine, plus points for pedestrians, cops and wrecked cars. Chained kills raise a multiplier up to x5.
- **Tag**: one player is IT. IT cannot use weapons or collect pickups, and any car IT drives slowly breaks down. Only time spent as IT scores; kill IT to become IT.

## What is in the world

- Three cities, each 192 x 192 blocks: Saltmarsh, a port city on a river mouth; Miami, built from the real city's neighbourhoods; and Kathmandu, a first small one, with its stupas and tiered temples, brick bazaar, a hill to climb and a ring road that curves.
- Ground that slopes any way (hills, domes, tiled roofs), buildings at any angle and round things round, roads that bend, and lanes and plots that are grown instead of ruled, alongside the blocks and straight streets of the first two cities.
- Height matters: stairs and fire escapes lead to roofs, neighbouring roofs are linked by ramps, long falls hurt or kill, bullets stay on their own level, and water sinks any car.
- A player in the water swims, unarmed, with eight seconds of breath, and can haul themselves out at any bank low enough to reach; a driver whose car sinks comes up swimming.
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
  net/              online play: the protocol, the match server, the client with its copy of the
                    match and prediction, the lobby list, hosting in a browser over WebRTC
  input/            gamepad and touch controls
  render/           the Three.js view (renderer, models, world mesh, particles), HUD and sound
maps/               the map recipes: Saltmarsh, Miami, Kathmandu, the old island, the road test, the temple test
server/             the match server's hosts: worker.ts for Cloudflare, node.ts for a machine of your own
tests/              the test suites (npm test)
tools/              the map compiler and headless soaks and reports
docs/               MASTERPLAN.md orders everything still to build; NETCODE.md is online play as built;
                    design notes: physics, vehicles, city life, the roadmap, the plan for sloped
                    ground, domes and curved roads (HIFI_WORLD.md), and free-form buildings and
                    grown streets (FREEFORM.md);
                    research/ holds the reference research on the games that inspired the mechanics
```

The simulation runs at a fixed 60 ticks a second from a seeded random generator, so a match
with the same seed and inputs plays out the same every time. The tests rely on that.
