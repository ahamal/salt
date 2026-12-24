# Special vehicles — study and implementation notes

> **Archived 2026-12-22. Kept for the record, not kept up to date.** A study of special vehicles. Several have since been built (tank, helicopter, fire engine, gun truck, boats), so where it says nothing is built, it is out of date.

Written 2026-12-07. This covers the vehicles beyond ordinary cars that the GTA series uses,
which of them would make Salt City better, and how each would be built in this codebase.
Everything here is to be built in our own form: our own names, models and rules. The series
is the reference for what is fun, not a thing to copy.

Nothing in this document is built yet. It is a plan to pick from.

## 1. How to read this

Each vehicle has the same parts:

- **Reference**: what the series does with it, in a line or two.
- **Ours**: the behaviour proposed for this game.
- **Build**: the changes, by file, in the order they would be made.
- **Tests**: what a headless check would assert.
- **Size**: S (a few hours of work in one or two files), M (touches sim, AI and view),
  L (needs a new system).
- **Online**: anything that matters once a server runs the simulation.

Section 3 is groundwork that several vehicles share. Section 4 is the vehicles, in the order
I would build them. Section 5 is what I would leave out. Section 6 is the reference digest.

## 2. What the code gives us today

These are the hooks every note below leans on. File names are under `src/`.

| Need | Where it lives now |
|---|---|
| A vehicle type | One row in `CARS` in `sim/defs.ts` (size, speed, grip, mass, health, colours, traffic weight). `bike` marks a two-wheeler. Type numbers are positions in the list; `CAR_COP`, `CAR_SWAT`, `CAR_TANK`, `CAR_MOTO`, `CAR_BICYCLE` name the special ones. |
| A gun that turns apart from the hull | The tank: `car.turret` swings toward the driver's `input.face` at `TURRET_RATE` in `updateCar`; `fireCar` fires along it. Bots aim it in `sim/bots.ts`. The mouse drives it in both control modes (`main.ts`). |
| Car weapons from pickups | `car.mg`, `car.mines`, `car.oil`, `car.cwp`; `fireCar`, `dropCarItem`. |
| Projectiles | `addProj` with kinds bullet, rocket, flame, grenade, molotov, shell; `projHit` resolves hits. |
| Fire | `ignite` makes a fire patch; `updateHazards` burns people and cars on it; a burning person has `burnT`. |
| A car driven by the city | `car.npc` with `car.drive` (lane following, `sim/ai.ts`); spawned by `spawnTraffic` using each type's `weight`. |
| A car sent after a player | `spawnCopCar` puts one on a lane 16 to 30 blocks from the target; `car.cop` holds its target, state and crew; `copDeploy` puts the crew on foot. `updateWanted` decides how many. |
| Getting in and out | `doorStep`: walk to the nearer door, open, drag the driver out, climb in. `throwOut`, `exitCar`, `spill` (bikes). |
| Water | Cells of `Mat.Water`. A car with every body circle over water sinks (`sinkT`); a person drowns (`drownT`). Nothing floats. |
| Roads | The lane graph (`sim/lanes.ts`): segments, connections, junctions with signals. The map recipe builds it. |
| Map building | `map/city.ts` stamps (roads, ramps, stairs, kickers, parking) used by `maps/saltmarsh.ts`; `tools/compile-maps.ts` compiles to `public/maps/*.map`. |
| Scoring | `addPoints` (Points mode), kill causes in `kill`/`onPlayerKilled`, messages via the `msg` event. |
| Drawing | `render/renderer.ts` `makeCar` builds each type from boxes; `handleEvents` turns sim events into effects and sound. |
| Budget | The simulation costs about 0.45 ms a tick against a 0.5 ms target (8 bots, Saltmarsh). There is very little room: see 3.6. |

## 3. Shared groundwork

Build these once; several vehicles then become small.

### 3.1 Mounted weapons as data (S)

Today the tank's turret is a special case on `CAR_TANK`. Make it a field on the vehicle type:

```ts
mount?: { kind: 'shell' | 'gun' | 'water' | 'flame'; rate: number; arc: number; ammo: number; cd: number; x: number };
```

- `rate` is how fast it turns, `arc` how far either side of straight ahead it may point
  (π for all round), `x` where it sits along the body.
- `updateCar` turns `car.turret` for any type with a mount, clamped to the arc.
- `fireCar` switches on `mount.kind`.
- `main.ts` and `bots.ts` already key on the tank; change both to "has a mount".
- The renderer builds a small turret group for any mounted type, as it does for the tank.

Unlocks: fire engine, gun truck, police boat, helicopter gunner.

### 3.2 Role on entry (S)

A field `onEnter?: { heal?: number; armor?: number; ammo?: [weapon, count]; heat?: number }`
applied in `enterCar` once per car (a `car.used` flag). This is the cheapest way to give a
vehicle a reason to be stolen: an ambulance heals, a police van gives armour, a patrol car
gives shotgun shells and a star.

### 3.3 Dispatch (M)

`spawnCopCar` already answers "send a vehicle of type T to a place, by road". Generalise it:

```ts
dispatch(type: number, x: number, y: number, job: { kind: 'fire' | 'medic' | 'police'; ... })
```

- The car spawns out of sight on a lane 16 to 30 blocks away, as now, with its siren on.
- A new `car.job` (alongside `car.cop`) holds what it is doing: driving there, working, leaving.
- `aiStep` gets one function per job kind. Police keep their current code.
- A cap per kind (one fire engine and one ambulance per four players) keeps cost bounded.

Unlocks: fire engine and ambulance that react to the match, and later roadblocks.

### 3.4 Passengers (M)

Cars hold one person today. Add `car.riders: number[]` (character ids) and a seat count on the
type. A rider is a character with `c.car` set and `c.seat > 0`: carried, hidden or drawn in the
back, unable to drive.

- Getting in when the car has a driver who is a friendly or neutral NPC takes a rear door.
- Riders are thrown out with the driver when the car is wrecked, and die with it when it explodes.

Unlocks: taxi fares, buses, troop carriers, and later players riding together online.

### 3.5 Things that are not cars (L, per kind)

Boats, trains and helicopters do not fit `updateCar`. Each needs its own small update and its
own list on the sim, sharing only damage, explosions and entering. Detail is in their sections.

### 3.6 Make room first (M)

The tick budget is nearly spent. Before adding systems:

- Person-to-person collision is all pairs (about 3,700 tests a tick). Put people in the same
  grid the props use.
- `spotClear` and the pickup-under-car check in the renderer scan every car. Use the grid.
- Sleep city traffic and pedestrians more than 40 blocks from any player.

Target: back under 0.35 ms before the first L item goes in.

## 4. The vehicles, in build order

### 4.1 Fire engine — S after 3.1, M with dispatch

**Reference.** Heavy and hard to shove. A water cannon that knocks people down and back
without hurting them, turned separately from the steering. Sent to large fires. A rare twin
carries a flamethrower instead.

**Ours.** A big red engine with a roof cannon aimed by the mouse.
- The jet reaches 7 blocks. A person hit is knocked down for 0.9 s and pushed 3 blocks; no damage.
- It shoves props and light vehicles, and knocks a rider off a bike.
- It puts out fire: patches, burning people and burning cars. A car on fire that is put out
  keeps a sliver of health instead of exploding. This is the one way to save a burning car.
- People knocked into water or off a roof by the jet count as kills for the driver.
- Water never runs out; the jet cannot be fired above 60% of top speed.
- The flamethrower twin is a rare spawn at the docks: same body, the mount set to flame.

**Build.**
1. `defs.ts`: type `Fire engine` (len 2.9, wid 1.0, mass 4, hp 260, weight 0), mount kind `water`.
2. `sim.ts`: projectile kind `PK_WATER`: short life, wide, passes through people and applies
   the knock-down once each (reuse the flame's `hit` list). In `projHit`: stun, push, clear
   `burnT`; on a car, add velocity by mass and reset `fireT` to -1 with 5 hp; on a fire patch,
   remove it.
3. `sim.ts` `kill`: if a person dies by water or fall within 3 s of a jet hit, credit the driver.
4. `ai.ts` with 3.3: when a car starts burning or a fire patch is lit within 30 blocks of a
   player, dispatch one engine. On arrival it stops 5 blocks short, turns the cannon on the
   fire for 4 s, then drives off and despawns out of sight.
5. `bots.ts`: a bot in an engine uses the jet on players near water or roof edges, else rams.
6. Renderer: long red body, white roof, cannon group, blue-white particle stream; hiss sound.

**Tests.** Jet knocks down without damage; a burning person stops burning; a burning car
survives; a person pushed into water credits the driver; a dispatched engine reaches a fire
and the fire is out within 15 s.

**Online.** The jet is many short-lived projectiles. Send it as "cannon on, angle" and
let clients draw the stream; only the server resolves hits.

### 4.2 Ambulance — S with 3.2, M with dispatch

**Reference.** Fast with good brakes. Arrives after deaths; medics revive pedestrians.
Entering one heals part of your health. A timed rescue job in later games.

**Ours.**
- Entering heals 40 health once per ambulance.
- While you drive one, any teammate or yourself standing within 2 blocks of its back doors
  heals 12 a second (matters online; with bots it is a mobile health point).
- Dispatched to where a player or three pedestrians died. Two medics get out, kneel at a body
  for 2 s, and a pedestrian gets up. Players are not revived.
- Medics are unarmed and flee gunfire. Killing one adds heat as a cop does.
- Points mode: wrecking an ambulance while its medics are working is worth a bonus and a star.

**Build.**
1. `defs.ts`: `Ambulance` (len 2.2, max 10.5, brake 18, hp 150), `onEnter: { heal: 40 }`.
2. `sim.ts`: the rear-door heal in `updateCar` for this type when a player drives it.
3. `ai.ts`: job kind `medic`: drive to the spot, deploy two `KIND_PED` medics with a `medic`
   AI mode (walk to nearest body within 6 blocks, wait, revive), collect them, leave.
4. `sim.ts`: keep dead pedestrians' bodies for 20 s (they are removed in `cleanup` now), and
   add `revive(c)`.
5. Renderer: white van, red stripe, siren pair; medics in white.

**Tests.** Entry heals once; a dispatched ambulance revives a pedestrian; medics run from shots.

### 4.3 Gun truck — S after 3.1

**Reference.** An army jeep with a rotating machine gun and limited ammunition.

**Ours.** A pickup with a pintle gun on the bed, aimed by the mouse while you drive.
- 200 rounds, 10 a second, damage 10. It cannot be refilled; the gun is the car's worth.
- All-round arc. Light body (hp 120): strong offence, weak defence.
- One spawns parked in the scrapyard and one on the island; it is never in traffic.
- Later (3.4): a second player rides the bed and works the gun while the first drives.

**Build.** One `CARS` row with a `gun` mount; `fireCar` branch; a parking spot with a fixed
type in the Saltmarsh recipe; bot aim as for the tank. Renderer: pickup body with a gun group.

**Tests.** The gun fires along the turret, not the hull; ammo runs out; a bot hits a
standing target from a moving truck.

### 4.4 Armoured van — S

**Reference.** Slow, armoured, wide turning circle, shrugs off a rocket. In later games it
drops cash when broken open.

**Ours.** A grey box van that drives a fixed loop between the bank and the docks.
- hp 320, bullets do a quarter damage, slow (max 6.5).
- Wreck it and it spills four pickups: armour, a power-up, and two weapons from the roof table.
- Stealing it instead gives you a slow, nearly bullet-proof car.
- Hitting it adds heat as a police car does; two guards get out when it is stopped (reuse `copDeploy`).
- Points mode: 4,000 for the wreck.

**Build.** A `CARS` row with `armor: 0.25` read in `damageCar`; a `route` drive mode in
`ai.ts` (a list of lane segments, looped; `newDrive` already takes a segment); spill pickups
in `explodeCar` using the temporary-pickup path that dropped weapons use.

**Tests.** Bullet damage is quartered; the wreck spills four pickups; it completes its loop
in a 5-minute soak without being stuck.

### 4.5 Taxi fares — M (needs 3.4)

**Reference.** Top-down: fares appear while you drive a taxi and pay per second of
movement, leaving when you stop. Later: a fare hails you, you deliver to a marked place, with
bonuses for a run of fares.

**Ours.** Points mode only, and optional in Deathmatch as a source of armour.
- In a taxi, a pedestrian within 10 blocks raises an arm (a marker over them). Stop beside
  them and they get in the back.
- A destination 40 to 80 blocks away shows on the minimap with a line along the road.
- Pay is by distance, plus a bonus that drains with every hard hit and with time.
- Three fares in a row without dying gives the taxi a nitro boost; five makes it bullet-proof.
- If you are shot at with a fare aboard, they bail out at the next stop under 2 blocks/s.

**Build.**
1. 3.4 passengers.
2. `ai.ts`: pedestrian mode `hail` (stand, face the taxi, walk to the door when it is under
   1 block/s within 2 blocks), then ride.
3. `sim.ts`: `player.fare = { rider, x, y, bonus, streak }`; arrive when within 2.5 blocks and stopped.
4. Destination picking: a random pavement cell next to a lane, by lane-graph distance.
5. HUD: fare panel, minimap marker; the route line needs a shortest path over the lane
   graph (Dijkstra over junctions; cache per fare).

**Tests.** A scripted taxi picks up, drives the route and is paid; the bonus drops after a crash.

### 4.6 Bus — M (needs 3.4)

**Reference.** Slow and very heavy; runs between stops where pedestrians queue; flattens
people at almost any speed; big score for wrecking a full one.

**Ours.**
- City buses already exist as traffic. Give them a route with stops in the lane graph: the
  bus pulls in, the door opens, queued pedestrians board (up to 12), others get off.
- A stolen bus keeps its passengers. They scream (sound) and get off when it stops.
- Points mode: a wrecked bus scores per passenger aboard.
- Deathmatch: the bus is the best battering ram in traffic, and now buses can climb ramps.

**Build.** Bus stops as map sockets (`map/format.ts` already carries sockets); a `route`
drive mode shared with 4.4; pedestrian mode `queue`; boarding through 3.4. A stop sign and
shelter prop.

**Tests.** A bus completes its route and its passenger count rises and falls; nobody is left
standing in the road at a stop.

### 4.7 Police escalation vehicles — M each, in this order

**Reference.** The top-down ladder swaps the whole set of responders at each level instead
of adding to it: patrol cars, then armoured vans, then unmarked agent cars, then the army
with jeeps, troop carriers and tanks. A later game adds a helicopter at three stars and a
launch that chases swimmers.

**Ours.** Three stars exist today (patrol cars, officers on foot, one armoured van). Extend to five.

1. **Police bike (star 1 to 2).** A motorbike officer: quick through traffic, weak, thrown
   by a ram. One `CARS` row with `bike: 1`; `spawnCopCar` picks it a third of the time at low
   stars. A thrown officer gets up and chases on foot.
2. **Roadblock (star 3).** Two patrol cars parked across a lane 25 to 35 blocks ahead of the
   target along the road they are on, officers behind them. Needs "the lane ahead of this
   car" from the lane graph (follow `out` connections for a given distance).
3. **Unmarked car (star 4).** Fast, plain colours, no siren until 8 blocks away. Two agents
   with SMGs. Does not show on anyone's minimap.
4. **Troop carrier and tank (star 5).** The carrier is 4.4's body with six soldiers. One
   AI-driven tank at a time, slow, using the bot turret code. At five stars, wrecking police
   vehicles still sheds a star, so the tank is the thing to bait into the canal.
5. **Helicopter (star 4+).** See 4.11.

**Build.** `WANTED_AT` and `updateWanted` grow two levels; the responder table becomes data
(`RESPONSE[star] = [{ type, count }]`). Each new vehicle is then a row plus its AI branch.

**Tests.** `wantedtest` grows a case per level: the right vehicles arrive, and wrecking N
of them still sheds a star.

### 4.8 Train on the elevated line — L

**Reference.** Rideable but not drivable. Faster than any car between stations. Standing
on the track kills. Wrecking one carriage wrecks the train for good.

**Ours.** The elevated railway in the city specification, with a three-car train.
- It runs a loop with four stations, stopping 6 s at each. Doors open; anyone may walk on.
- Riding is the fastest way across the map and puts you above the streets with a clear shot down.
- It cannot be stolen. It can be shot from, and fought on: the roof is walkable.
- Anything on the track when it arrives is hit as by a bus at full speed. A car left on the
  track is shunted off the viaduct.
- The live rail kills a person standing on the track bed for more than 1 s.
- It cannot be destroyed; a rocket only stops it for 10 s. (A wrecked train blocking the line
  for the rest of a match is a good story once and a nuisance after.)

**Build.**
1. Map: a `rail` layer in the recipe: a closed path of cells at one level, with station
   platforms and stairs. `map/format.ts` gets a rail section.
2. Sim: `trains: Train[]`, each a position along the path, a speed and a state. Cars are
   rectangles carried along the path; they are moving ground for people (the same rule as
   standing on a car roof, `c.onCar`) and solid to cars.
3. Collision: the train never yields. People and cars in its swept box take a hit and are pushed.
4. AI: bots treat stations as fast-travel nodes in the nav graph (a link with a time cost).
5. Renderer: carriages, platform, a rail mesh; minimap line.

**Tests.** The train keeps its timetable for 10 minutes; a person on the platform can board
and get off two stations later; a car on the track is pushed clear and the train is not stuck.

**Online.** Fully deterministic from the match clock: clients need no train state at all.

### 4.9 Boats — L

**Reference.** None in the top-down pair (water just kills). Later games have speedboats,
dinghies, a jetski and police launches that chase swimmers.

**Ours.** Saltmarsh has a river, a canal, an island and docks, and all of it is dead space today.
- **Speedboat**: fast, wide turning, slides. **Dinghy**: slow, tight turning, common.
- Boats moor at jetties (a new parking kind). You board from a jetty or the bank.
- A boat is the only way to the island except the bridge, and it passes under every bridge.
- You can fire handguns from a boat, as from a bike.
- Driving a boat on to land beaches it (it stops; push it back by walking into it).
- **Police launch** at two stars when the target is on the water: mounted gun (3.1).
- Swimming: instead of instant death, a person in water swims slowly for 6 s before
  drowning, so falling in next to a jetty or boat is survivable. This is a rule change that
  affects every mode; decide it separately.

**Build.**
1. Sim: `boats: Boat[]` with their own update: thrust, heavy sideways drag, no brakes,
   collision against any cell that is not water using the car circle test with the test
   inverted. Damage, explosion and sinking reuse the car code.
2. Entering: `doorStep` with a boat as the target; the "door" is the nearest bank or jetty point.
3. Map: jetties as a stamp in `city.ts`; mooring sockets; check the canal is wide enough (it
   is 4 to 5 cells; a dinghy is under 1).
4. AI: a water lane graph for traffic boats is not needed at first; two or three moored boats
   are enough. Bots use a boat only to reach the island (one nav link).
5. Renderer: hull, wake particles, bobbing.

**Tests.** A boat crosses the river and cannot leave the water; boarding from a jetty works;
a person who falls in can climb out at a jetty within the swim time.

### 4.10 Truck and trailer, tanker — L

**Reference.** A cab pulls a container, a car transporter or a tanker; slower and harder
to steer when coupled.

**Ours.** One cab, two trailers.
- **Tanker**: explodes with twice a car's blast and leaves a burning slick 6 blocks long.
  The best trap in the game: park it, shoot it as someone passes.
- **Flatbed**: a car driven up its ramp is carried. Mostly a toy; useful for stealing the tank.
- The trailer follows the cab on a hitch and jack-knifes if reversed hard.
- Uncouple with the special key; a parked trailer is a wall.

**Build.** `car.tow: number` (trailer id) and `car.towedBy`. The trailer is a car with no
engine whose front point is pulled to the cab's hitch point each tick and whose heading eases
toward the line between them. Collision treats cab and trailer as two cars that ignore each
other. The flatbed's bed is a moving ramp and roof (reuse `roofUnder`).

**Tests.** A cab and trailer take a junction without the trailer cutting through a building;
reversing does not explode the simulation (no NaN, no tunnelling); the tanker's blast is larger.

**Risk.** Articulated bodies are where simple car physics breaks. Build the tanker as a
rigid long truck first (S), and only add the hitch if the rigid version proves fun.

### 4.11 Police helicopter — L

**Reference.** Joins at three stars with a machine gun; not flyable in any top-down game.

**Ours.** Not flyable. A threat and a spotlight.
- Arrives at four stars, circles 5 levels up, keeps a light on the target: while lit, the
  target shows on every player's minimap. Being under a roof breaks the light.
- A door gunner fires bursts when the target is in the open.
- It can be shot down with a rocket or 40 bullets; it falls and explodes where it lands.
- Wrecking it counts as two police wrecks toward shedding a star.

**Build.** `helis: Heli[]`: position, heading, health, target. No collision with the world
(it flies above the top level). Line of sight uses `world.raycast` from above. Renderer: body,
rotor, a light cone decal on the ground, rotor sound that pans with it.

**Tests.** It finds and lights a target in the open, loses one indoors, and comes down when shot.

### 4.12 Smaller ideas that ride on existing code — S each

- **Remote-control car bomb.** A pickup. Using it puts a quarter-size car at your feet and
  gives you its controls for 20 s (your body stands still and can be shot). Fire detonates it.
  It passes under vans and trucks. In `sim.ts` it is a car type with tiny circles and the
  player's input routed to it; in the view the camera follows it.
- **Car bomb.** A pickup that arms the car you are in: the special key starts a 5 s fuse,
  then a blast twice the usual size. Kills with it already score highest in Points mode.
- **Ice-cream van.** Its horn is a jingle that draws pedestrians toward it within 12 blocks
  for as long as it plays. In Points mode that is bait; in any mode it is cover.
  (`scarePeds` reversed: a `lure` call that sets pedestrians' walk target.)
- **News van.** While a player drives it, the leading player shows on that driver's minimap
  wherever they are. A dish on the roof turns to point at them.
- **Limousine.** Long, slow to turn, tough. Seats four once 3.4 exists. Rare in traffic.
- **Scooter and police bike.** Rows in `CARS` with `bike: 1` and different numbers.
- **Crusher.** At the scrapyard: drive a car in, get out, and it is turned into a pickup
  that depends on the type (sports car: speed boost; police car: lose a star; van: armour).
  One zone, one timer, one table.

## 5. What I would leave out

- **Planes and flyable helicopters.** A top-down camera and a 192-block map leave no room to
  fly, and height above the rooftops cannot be read from above.
- **Tow truck with a working hook.** The hitch physics of 4.10 for very little play.
- **Garbage truck, combine, forklift, golf cart.** Reskins with nothing to do, until
  there is a mission system to give them a job.
- **Timed side jobs with medals** (paramedic waves, fire levels). They suit a
  single-player campaign. For a match-based game the vehicle should do something useful the
  moment you take it, which is why 4.1 and 4.2 put the effect on the vehicle itself.

## 6. Order and size at a glance

| # | Vehicle | Size | Needs | Why this early or late |
|---|---|---|---|---|
| 0 | Make room (3.6) | M | — | Budget is nearly spent |
| 1 | Mounted weapons as data (3.1) | S | — | Unlocks three vehicles |
| 2 | Fire engine | S, then M | 3.1, 3.3 | A new kind of weapon; saves burning cars |
| 3 | Gun truck | S | 3.1 | Cheap, changes fights at once |
| 4 | Ambulance | S, then M | 3.2, 3.3 | A reason to steal something other than the fastest car |
| 5 | Armoured van | S | route mode | A moving objective in every match |
| 6 | Car bomb, RC car, ice-cream van, news van, crusher | S each | — | Small, independent, any order |
| 7 | Police ladder to five stars | M each | 3.3 | Gives long chases a shape |
| 8 | Passengers, then taxi fares and bus routes | M | 3.4 | Mostly feeds Points mode |
| 9 | Train | L | rail layer | Changes how the map is crossed |
| 10 | Boats | L | water rules | Opens a third of Saltmarsh |
| 11 | Helicopter | L | 4.7 | The top of the wanted ladder |
| 12 | Truck and trailer | L | — | Riskiest physics for the least certain fun |

## 7. Reference digest

Where the proposals above come from. Figures are from the project's own research notes in
`docs/research/reports/` and from the public GTA wiki; where the two disagree the note says so.

- **Fire engine.** In the first two games it is among the heaviest vehicles and its water
  cannon knocks people back without damage. The cannon rotates on its own controls, and
  cannot be turned while steering in the first game. A flamethrower variant exists in the
  second game as a mission and reward vehicle. Later games use it for a firefighting job.
- **Ambulance.** In the second game it is a fast estate car that arrives after many
  pedestrian deaths; medics revive pedestrians but never the player. In Chinatown Wars
  entering one restores about a fifth of health.
- **Armed jeep.** One rotating machine gun with a limited ammunition count, part of the army
  response at the top wanted level in the second game.
- **Tank.** Slow, turret independent of steering, limited shells, crushes cars, and is hurt
  only by explosives. In Chinatown Wars it pivots on the spot.
- **Armoured van.** Slow, wide turning circle, survives at least one rocket.
- **Taxi.** In the second game fares appear while you drive and pay while you move. In
  Chinatown Wars fares hail you and are delivered to a marked place, with a bonus per run of five.
- **Bus.** Runs between stops with queues; scoring in the second game's design rewards
  wrecking a loaded one.
- **Police ladder.** The second game replaces the whole responder set at each level: patrol
  cars, armoured vans with four officers, unmarked agent cars, then the army. Chinatown Wars
  adds a helicopter at three stars and a launch after swimmers, and is the source of the
  rule this game already uses: wreck N pursuers by ramming to shed a star.
- **Train.** Rideable but not drivable in the first two games; faster than cars; the track
  electrocutes; in the second game a wrecked carriage ends the service for good.
- **Boats.** Absent from the first two games, where water kills. Present in Chinatown Wars.
- **Trucks and trailers.** Two cabs in the second game pull a tanker, a container or a car
  transporter, and handle worse when coupled.
- **Novelties.** A remote-control car that passes under other vehicles (first game); garage
  upgrades of mines, oil, guns and a timed bomb (second game, already in this game as
  pickups); a crusher that turns particular cars into particular rewards (second game); a
  television van whose aerial points at the save point (second game); an ice-cream van with
  a jingle horn (second game). The pedestrian-luring jingle and the leader-finding dish are
  our own twists on the last two.
