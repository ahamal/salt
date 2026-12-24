# Roadmap

> **Archived 2026-12-22. Kept for the record, not kept up to date.** Replaced by [GAME_PLAN.md](../GAME_PLAN.md).

Working notes for taking Salt City from a bots-only prototype to a polished online game.
Written 2026-12-06. Phase 2 has its own full specification in [PHASE2_CITY_SPEC.md](PHASE2_CITY_SPEC.md).
Reference research lives in `docs/research/` (full reports in `reports/`, the notes they were written from in `notes/`).

## How to read this

- Phases are ordered by dependency and by how much they improve the game for the effort.
  Each phase leaves the game playable; nothing here needs a long period with a broken build.
- Every step has a **Done when** line. A step is not finished until that line is true and
  `npm run build` and `npm run soak` pass.
- Steps are tagged **[sim]** (pure game logic in `src/sim/`, must stay deterministic and free of
  browser APIs), **[view]** (rendering, HUD, sound, input in `src/render/` and `src/main.ts`),
  **[net]** (networking), **[data]** (map or tuning data), **[tool]** (test and authoring tools).
- "CTW" means Grand Theft Auto: Chinatown Wars; "the classic" means GTA2. Both are sources of
  mechanics and feel only. Names, maps, characters and art stay original.

## Where the code stands today

| Area | State |
|---|---|
| World | 128 x 128 x 8 block grid, cubes plus full and half ramps, procedural island district (`src/sim/mapgen.ts`). |
| Characters | Capsule-style movement with step-up, jump, fall damage, drowning (`Sim.updateChar`). |
| Vehicles | 12 types, arcade model with grip, handbrake, ramps, airtime, sinking (`Sim.updateCar`). |
| Combat | 8 foot weapons, 3 car weapons, tank cannon, fire, mines, oil, explosions with chain reactions. |
| City life | Lane-following traffic with signals, pedestrians, police with 3 wanted levels (`src/sim/ai.ts`). |
| Bots | Same inputs as a human; hunt, collect, steal cars, drive routes, fight police (`src/sim/bots.ts`). |
| Modes | Deathmatch, Points, Tag (`Sim.updateMatch`). |
| View | Three.js, box models, particles, DOM HUD, synthesised sound, classic and mouse-aim controls. |
| Tests | Headless soak, idle-human, traffic, feel and trace scripts in `tools/`. |

Known weaknesses that later phases address: one procedural map with no identity, no interiors or
overhead structures, bots cannot jump gaps, no passengers, box art, no networking.

## Standing rules for all phases

1. **Determinism.** The simulation uses only `Sim.rng`, fixed `DT`, and no wall-clock time.
   Anything random in the view uses `Math.random` and must never feed back into the sim.
2. **Inputs are the only way in.** Humans, bots and (later) remote players all drive a character
   through the `Input` struct. No feature may reach into a character from outside the sim.
3. **Data over code.** Tuning lives in tables (`defs.ts`); maps live in data files. A change of
   feel should rarely need a logic change.
4. **Measure before tuning.** `tools/feel.ts` and friends get a new measurement whenever a
   new mechanic is added, so regressions show up as numbers.
5. **Budgets.** Simulation under 0.5 ms per tick with 8 players; render under 8 ms per frame on
   a mid-range laptop at 1080p; initial download under 1.5 MB gzipped until real art lands.
6. **Every milestone is committed** with the soak test output pasted in the commit body when
   behaviour changed.

---

# Phase 1 — Online multiplayer

Goal: 2–8 people join a match from a shared link and play any mode together, with bots filling
empty seats, and it feels responsive at 120 ms ping.

## 1.1 Architecture decisions

| Decision | Choice | Reason |
|---|---|---|
| Authority | Server-authoritative simulation | The classic's peer-to-peer lockstep ran at the pace of the worst connection and could not recover from a desync. An authoritative server tolerates loss and late joins. |
| Transport | WebSocket, binary frames | Works everywhere, including through proxies. WebTransport or WebRTC data channels are a later optimisation, not a prerequisite. |
| Host | One Cloudflare Durable Object per room, static client on Workers | A room is a natural single-threaded actor; a shared link maps to a room id; no servers to run. A plain Node process stays possible because the sim has no platform dependencies. |
| Tick rates | Sim 60 Hz, snapshots 20 Hz (30 Hz in small rooms), inputs sent 60 Hz batched every 2 ticks | Matches current feel; snapshot rate is the main bandwidth lever. |
| Client model | Prediction for the local character and the car it drives; interpolation for everything else | Local control must be instant; remote entities can be 100 ms in the past. |
| Hit registration | Server rewinds other players by the shooter's interpolation delay (cap 200 ms) for bullets; projectiles with travel time are simulated forward without rewind | Favour the shooter for hitscan-like bullets, keep rockets honest. |

## 1.2 Steps

**1.2.1 Make the sim fully serialisable [sim]**
- Replace `any`-typed AI state (`Char.ai`, `Player.brain`, ad-hoc fields on `Drive`) with typed
  structs so state can be copied and hashed.
- Add `Sim.hash()` (FNV over positions, health, rng state) and `Sim.snapshot()` /
  `Sim.restore()` for a full state copy.
- Add a determinism test: run two sims from the same seed and inputs for 5 minutes and compare
  hashes every second.
- Done when: the determinism test passes in Node and in the browser with identical hashes.

**1.2.2 Input protocol [net]**
- Pack `Input` into 6 bytes: movement as two signed bytes, facing as 16 bits, buttons as a bit
  field (fire, jump, enter, special, handbrake, horn, weapon next/prev).
- Client stamps each input with a sequence number and the last server tick it has seen.
- Server keeps a small per-player input queue (target depth 2 ticks) and repeats the last input
  when the queue is empty, logging starvation.
- Done when: a loopback harness plays a full match with 80 ms simulated delay and 2% loss with
  no stuck inputs.

**1.2.3 Snapshot format and delta compression [net]**
- Entity classes: players, cars, NPC characters, projectiles, pickups, hazards, match state.
- Quantise positions to 1/64 block (16 bits per axis is enough for 128 blocks plus height),
  angles to 8 bits, velocities to 1/16 block per second.
- Interest management: each client receives entities within 40 blocks of its camera focus, plus
  all players (for arrows and scoreboard) at reduced rate.
- Delta against the last snapshot the client acknowledged; full snapshot on join and every 5 s.
- Budget: under 12 kB/s per client in an 8-player match.
- Done when: bandwidth is measured in the harness and within budget, and a client that joins
  mid-match renders correctly within one second.

**1.2.4 Client prediction and reconciliation [net][view]**
- The client runs the same `updateChar` / `updateCar` code for its own character against the
  static world and last known dynamic obstacles.
- On each snapshot: rewind to the server state for the acknowledged input, replay unacknowledged
  inputs, and blend any error over 100 ms rather than snapping (snap if error exceeds 2 blocks).
- Car-to-car collisions are the hard case: predict against other cars as moving kinematic bodies
  and accept small corrections.
- Done when: with 120 ms ping the local player feels identical to offline in a blind A/B test of
  walking, jumping onto a roof, and a handbrake turn.

**1.2.5 Interpolation and extrapolation for remote entities [view]**
- Buffer two snapshots (100 ms at 20 Hz); interpolate position and angle; extrapolate at most
  100 ms on packet loss, then freeze.
- Events (shots, explosions, kills, pickups) are sent reliably with the tick they happened so
  effects play in the right place.
- Done when: remote cars corner smoothly at 20 Hz snapshots and nothing teleports under 5% loss.

**1.2.6 Lag-compensated combat [sim][net]**
- Server stores 12 ticks of position history for players and cars.
- For bullets, test the first substep against rewound positions; after that the projectile lives
  in present time.
- Never rewind for melee, flames, explosions or roadkill; those use present state.
- Done when: a scripted test with 150 ms ping shows hit rates within 5% of the offline rate for a
  strafing target.

**1.2.7 Rooms and lobby [net][view]**
- Room id in the URL; first player is host and owns settings (mode, limits, bots, police, map).
- Lobby screen: player list with colour and ready state, settings summary, chat, start button.
- Late join puts the player into the running match with zero score; leaving hands their slot to
  a bot that keeps their score until they return (reconnect token in `sessionStorage`).
- Bots fill up to the configured player count and leave as humans arrive.
- Done when: three browser tabs can create, join, start, finish and rematch without a reload.

**1.2.8 In-match social and information [view]**
- Text chat (Enter to type, the typist is flagged as typing so others can choose not to shoot).
- Hold-Tab scoreboard with ping; kill feed already exists.
- Spectate the killer during the respawn countdown.
- Done when: chat, scoreboard and spectate work with four clients.

**1.2.9 Fair play and robustness [net]**
- Server validates input rates and ignores impossible facing changes only to the extent needed;
  since movement is server-simulated, speed hacks are impossible by construction.
- Idle kick, rate limiting, room size cap, graceful shutdown when a room is empty for 60 s.
- Structured logs for tick time, queue depth, snapshot size, disconnect reasons.
- Done when: a soak of 8 headless clients runs a 10-minute match with server tick under 2 ms p99.

**1.2.10 Deploy [net]**
- Worker serves the client bundle; `/room/:id` upgrades to a WebSocket handled by the room object.
- Preview and production environments; a version tag in the handshake so stale clients are told
  to reload.
- Done when: a link shared to another network joins a live match.

## 1.3 Risks

- **Vehicle prediction** is the most likely source of visible jitter. Mitigation: start with
  conservative correction blending; if still poor, send car state at 30 Hz for nearby cars only.
- **Durable Object CPU limits** with 60 Hz ticks. Mitigation: measure early (step 1.2.9 harness);
  fall back to 30 Hz sim with interpolation, which the fixed-step loop already supports.
- **NPC bandwidth.** Mitigation: traffic and pedestrians are simulated on the server but sent at
  10 Hz with heavier quantisation, and only near the player.

---

# Phase 2 — The city

Full specification: [PHASE2_CITY_SPEC.md](PHASE2_CITY_SPEC.md). Summary of what it delivers:

1. **World model v2**: a larger grid (192 x 192 x 12), thin edges (rails, fences, walls), slabs,
   ladders, named zones, and a compiled binary map format authored from layout scripts and
   reusable building stamps.
2. **A hand-designed district**, "Saltmarsh" (working name), with six neighbourhoods that differ in
   street pattern, ground colour, building kit, props, traffic and pickups, joined by five
   bridges, one tunnel, an elevated expressway and an elevated rail loop.
3. **Real verticality**: rooftop routes across whole blocks, switchback fire escapes, ladders,
   skybridges, sunken canals, a three-deck car park with interior ramps, roads that pass under
   and over each other.
4. **Interiors and occlusion**: warehouses, the car park, a station concourse and the tunnel,
   made readable by a roof and wall cutaway shader plus a hidden-player marker.
5. **Props and destructibles**: about a thousand lamp posts, hydrants, bins, fences, stalls,
   barrels and crates, with solid "chase furniture" placed on purpose.
6. **Lane graph v2, pedestrian graph, rail and water routes**, with a validator that proves
   every pickup and spawn is reachable and that traffic has no dead ends.
7. **Two arenas** for 2–4 players, a map picker, and navigation aids (district toasts, full map,
   route line, landmark icons).
8. **Authoring and debugging tools**: map compiler, validator, level dumps, debug overlays and
   bot-soak heatmaps.

---

# Phase 3 — Driving and movement

Goal: controls that feel modern without losing the top-down identity, using the refinements
Chinatown Wars made over rotate-and-walk controls, and vehicles with more physical character.

## 3.1 On-foot controls

**3.1.1 Camera-relative movement as the default scheme [view][sim]**
- CTW moved the character directly in the pushed direction instead of rotate-then-walk. The
  mouse-aim scheme already does this; make a keyboard-only and gamepad version where facing
  follows movement unless a target is locked or the fire button is held (then facing holds).
- Keep "Classic" as an option for players who want the old feel.
- Done when: a new player can walk a figure of eight around two lamp posts without instructions,
  and all three schemes are selectable and remembered.

**3.1.2 Sprint and stamina [sim]**
- Hold a sprint key: speed 2.5 to 3.6 blocks/s, stamina 5 s, recharge 3.5 s after a 0.8 s delay.
- Sprinting widens weapon spread and blocks firing heavy weapons.
- Bots use sprint when fleeing or closing the last 6 blocks.
- Done when: `feeltest` reports sprint speed and stamina time, and a sprint jump clears a
  two-block gap (needed by the Phase 2 rooftop routes).

**3.1.3 Roll that doubles as vault [sim]**
- One key: on open ground it is a 0.35 s roll (3 blocks, 0.2 s of immunity to bullets, not to
  explosions or cars), with a 1.2 s cooldown; facing a rail or low wall it vaults; while on
  fire it puts the fire out. This is CTW's single multi-purpose button.
- Done when: rolling through a pistol burst avoids at least one shot in a scripted test, and
  vaulting a rail works from both sides.

**3.1.4 Climb, ladder, mantle [sim]** (depends on Phase 2 edges and ladders)
- Mantle onto a one-block ledge from a standing start (0.5 s, interruptible by damage).
- Ladders: enter by walking into them, climb at 1.5 levels/s, cannot fire, can drop off.
- Climb onto car roofs and train roofs; riding a moving roof is allowed.
- Done when: every ladder and mantle point in the Phase 2 validator is traversed by a test bot.

**3.1.5 Swimming [sim]**
- CTW let the player swim without limit; the classic drowned instantly. Take the middle: 8 s of
  swimming at 1.4 blocks/s, a stamina ring, then drowning; exits are ladders and slipways.
- Weapons cannot be used in water. Cars still sink; the driver surfaces and swims.
- Done when: falling off any pier in the Phase 2 map is survivable by reaching an exit.

## 3.2 Driving controls and assists

**3.2.1 Steering assist [sim]**
- When the car is within 12 degrees of the lane direction and no steering input is held, ease
  the heading onto the lane line (CTW's road alignment). Off by default for mouse-aim players,
  on for keyboard, switchable in settings; never active above a handbrake input.
- Done when: a hands-off car at 8 blocks/s stays in lane for 40 blocks, and assist never fights
  a deliberate turn (measured: steering input of 1.0 produces the same yaw rate with assist on).

**3.2.2 Burnout, reverse camera, look-ahead setting [sim][view]**
- Throttle plus brake at rest spins the wheels and builds a launch boost (CTW's burnout).
- Camera look-ahead strength becomes a 0–10 setting; reversing flips the look-ahead.
- Done when: settings exist and persist; burnout launch is 15% faster to 60% of top speed.

**3.2.3 Analogue input and gamepad [view]**
- Analogue steering and throttle from sticks and triggers; rumble on impacts.
- Done when: a full match is playable on a controller with no keyboard.

## 3.3 Vehicle physics depth

**3.3.1 Weight transfer, drift and surface grip [sim]**
- Add a simple slip-angle model per axle: front-drive understeers on throttle, rear-drive kicks
  out; grip table by surface (road, wet road, grass, sand, metal deck, wood).
- Done when: `feeltest` shows distinct turn radius and drift angle for front, rear and
  all-wheel-drive cars at the same speed.

**3.3.2 Roll, pitch and flipping [sim][view]**
- Track roll and pitch; a car that lands badly or is hit side-on at speed can roll, land on its
  roof, and must be abandoned (it burns after 4 s). CTW chases relied on cars tumbling.
- Done when: a side impact above 9 blocks/s relative speed flips a compact in the test rig and
  never flips a bus.

**3.3.3 Zonal damage [sim][view]**
- Five zones (front, rear, left, right, engine). Engine damage cuts power, a wrecked front axle
  pulls steering to one side, bodywork deforms visibly, doors and bumpers detach.
- Done when: damage state is visible at a glance and changes handling measurably.

**3.3.4 Passengers and drive-bys [sim]**
- Second seat: a player can ride and fire sideways or forwards with one-handed weapons; the
  driver can fire a pistol or SMG sideways. Bots can be passengers.
- Done when: two humans in one car can both score kills in a network match.

**3.3.5 New vehicle classes [sim][data]**
- Motorbike (fast, riders fall off on impact), boat (uses water lanes, needed by Phase 2's
  harbour), train (Phase 2 rail), fire engine with water cannon that pushes characters.
- Done when: each class has a row in the handling table and a `feeltest` section.

---

# Phase 4 — Combat and scoring

Goal: fights that read clearly from above and reward skill, with a targeting option for players
without a mouse, and more ways to score.

**4.1 Lock-on targeting done better than its model [sim][view]**
- CTW held a button to lock and tapped another to cycle, and reviewers complained that it
  picked vehicles or bystanders and would not move to the obvious threat. Our version:
  priority is armed enemy players, then police attacking you, then other hostiles; empty
  vehicles and passers-by are never chosen automatically; the lock prefers targets inside a
  60 degree cone of facing and breaks on loss of line of sight for 0.6 s.
- A reticle on the target shows its health as a colour ring. Lock-on is the default on gamepad
  and touch, optional on keyboard, unavailable with mouse aim.
- Locking allows strafing: movement no longer changes facing.
- Done when: in a scripted crowd scene the lock selects the armed enemy in 20 of 20 trials.

**4.2 Thrown-weapon arc [view][sim]**
- Holding the throw button shows the landing arc; it is red when the landing point is inside
  the blast radius of the thrower and green otherwise (CTW's indicator). Release throws.
- Done when: the arc matches the actual landing point within 0.3 blocks in tests.

**4.3 Weapon handling [sim]**
- Magazines and reloads for guns, spread that blooms with sustained fire and recovers,
  per-weapon recoil kick, distinct tracers and impact marks, falloff by distance.
- Done when: the time-to-kill table in `feeltest` includes reload time and spread at 3, 6 and 9
  blocks for each weapon.

**4.4 Melee [sim]**
- Fists by default (three-tap combo, sprint attack knocks down), bat and blade pickups,
  melee auto-faces the nearest enemy within 1.2 blocks.
- Done when: an unarmed player can kill an unaware armed player from behind in under 2 s.

**4.5 More weapons and tools [sim][data]**
- Silenced SMG (no pedestrian panic, no heat), dual pistols, sniper rifle with a long
  look-ahead scope view from rooftops, remote mines, a car bomb you arm and walk away from,
  flashbang (whites out the victim's screen, bots lose aim), stun gun.
- Done when: each has a counter listed in the tuning notes and a bot behaviour.

**4.6 Vertical combat [sim]** (depends on Phase 2)
- A character standing within one block of a ledge may target and hit one level down within
  5 blocks, and be hit back; thrown weapons already cross levels. This makes rooftops strong
  but answerable.
- Done when: a rooftop sniper can be killed from the street by grenade and from a neighbouring
  roof by gunfire in tests.

**4.7 Frenzies, streaks and medals [sim][view]**
- Timed frenzy events appear on the map during a match (fixed weapon, 60–90 s, chain
  multiplier), modelled on rampages and kill frenzies; winner takes bonus score.
- Streak callouts, end-of-match awards (longest streak, most roadkills, biggest jump), and
  bronze, silver, gold medals for solo challenges.
- Done when: a frenzy can start, be contested by two players, and pay out correctly.

**4.8 New modes [sim]**
- Team Deathmatch, Capture (hold three zones), Stash Run (carry a package to drop points while
  marked, after CTW's Stash Dash), Survivor (last one alive, one life per round), Race and
  Death Race on checkpoint routes that use the stunt jumps.
- Done when: each mode has bot support, a rules card in the menu, and a soak test.

---

# Phase 5 — Bots, traffic and police

**5.1 Wanted system built around wrecking police cars [sim][view]**
- Adopt CTW's rule as the main way down: at N stars, wrecking N pursuing police vehicles by
  ramming or by making them crash drops you to N-1; shooting them does not count and raises
  heat. A counter beside the stars shows wrecked versus needed, and a wrecked cruiser shows a
  cross. Dropped stars become grey "probation" stars for 10 s during which any crime restores
  them. Hiding out of sight still works but slowly, and only at one star.
- The developers chose this because hiding did not suit a fast action game; the same holds for
  short online matches.
- Two things the source game does not answer and we must design: (a) quota ownership with
  several wanted players sharing one police force — rule: a wreck counts for the player whose
  car caused the crash, or the nearest wanted player within 8 blocks if a cruiser crashes on
  its own; (b) accidental bumps, which reviewers found too easy on narrow streets — rule: a
  contact with a police car below 3 blocks/s relative speed adds no heat.
- Pursuing police cars are hidden from the minimap, as in the source, so you must look at the
  road; police pursuing someone else are shown.
- Done when: a scripted chase sheds three stars by baiting cruisers into bridge supports.

**5.2 Escalation ladder [sim]**
- 1 star: a patrol car follows and officers try to arrest on foot. 2: active ramming and
  shooting, a boat if you swim. 3: roadblocks of two cruisers, an armoured van, a helicopter
  with a searchlight that marks you for everyone. 4: unmarked fast interceptors. 5: an
  armoured vehicle. Host chooses the cap.
- Done when: each tier is reachable in the soak test and police never block a bridge forever.

**5.3 Spray shop and safe points [sim][data]**
- Driving into a spray shop out of police sight clears the wanted level and repairs the car for
  a score cost; police who see you enter keep chasing.
- Done when: bots use spray shops when above two stars and within 25 blocks of one.

**5.4 Bot skills [sim]**
- Use jump links, ladders and vaults from the Phase 2 nav data; take cover at marked points;
  throw grenades onto roofs and around corners; retreat to health when low; use stunt ramps as
  shortcuts; team play in team modes; lead moving targets with rockets.
- Personalities (rusher, sniper, driver, collector) and a wider skill range.
- Done when: bot-only Deathmatch on the new district averages a kill every 8 s with 8 bots and
  no bot is stationary for more than 10 s outside combat.

**5.5 Traffic and pedestrians [sim]**
- Overtaking on multi-lane roads, parking and pulling out, bus routes, yielding to sirens,
  ambulances and fire engines that respond to casualties and fires, road rage after a bump,
  pedestrians with daily routes, umbrellas in rain, crowds at landmarks, muggers.
- Done when: the traffic test shows over 75% of cars moving and zero gridlocks in 30 minutes.

**5.6 Optional hostile territories [sim][data]**
- Neighbourhoods owned by a faction that turns hostile if you fight there, and that sells one
  pickup type cheaply at a street vendor. This borrows the idea that territory should have a
  gameplay consequence, without any story.
- Done when: it can be toggled per match and bots respect it.

---

# Phase 6 — Look, sound and interface

**6.1 Art direction decision [view]**
- Choose and document one style: flat-shaded low-poly with dark outlines (close to CTW's
  cel-shaded look, cheap to produce and very readable from above) is the recommendation.
- Done when: a one-page style sheet fixes palette, outline weight, texel density and scale.

**6.2 Characters [view]**
- Rigged low-poly characters with walk, run, sprint, roll, vault, climb, fire, melee, enter
  and exit vehicle, fall, swim and die animations; player colours on clothing.
- Done when: every sim state has a matching animation and transitions do not pop.

**6.3 Vehicles [view]**
- A model per vehicle class with separate wheels, doors, bumpers, damage states, lights and
  sirens; paint from the palette.
- Done when: all Phase 3 damage zones show on the model.

**6.4 City dressing [view]**
- Textured building kits per district, signs, awnings, rooftop clutter, animated billboards,
  window lights; dusk and night with street lamps, headlights, neon and muzzle-flash lighting;
  rain with wet-road grip and reflections; a short day cycle per match.
- Done when: each district is recognisable from a single screenshot.

**6.5 Effects [view]**
- Soft round particles, debris, glass, sparks, tyre smoke, water wakes and splashes, persistent
  wrecks and scorch marks, slow-motion camera on stunt jumps (as CTW did), kill cam.

**6.6 Audio [view]**
- Recorded effects per weapon and vehicle class, positional mixing, radio stations in cars,
  ambient beds per district, announcer voice, music for menus and results.

**6.7 Interface [view]**
- A designed HUD; a non-pausing full map on a held key with the legend acting as a destination
  list (tap an icon type to route to the nearest, CTW's best navigation idea); route line on
  the road and minimap; hidden-player arrow; target reticle; damage direction indicator.
- First-run tutorial as a two-minute guided brawl; rules cards per mode.

---

# Phase 7 — Quality, reach and longevity

**7.1 Input reach [view]**: gamepad, touch (virtual stick, context buttons, lock-on by default,
finger-sized targets), remappable keys, left-handed presets.

**7.2 Accessibility [view]**: colour-blind-safe player colours with shapes, shake and flash
toggles, text scale, hold-versus-toggle options, subtitles for announcer lines.

**7.3 Testing and tooling [tool]**: unit tests for sim rules, golden-hash determinism tests in
CI, automated bot soaks per map with thresholds, a replay recorder and viewer (inputs plus
seed), a performance HUD and budget alarms.

**7.4 Live service basics [net]**: accounts, stats, match history, cosmetics, a server browser,
quick play, regional rooms, reporting and mute.

**7.5 Content cadence [data]**: a second district, community arena submissions through the map
validator, rotating featured modes.

---

# Cross-phase dependency notes

- Phase 2's edges, ladders and jump links are prerequisites for 3.1.3, 3.1.4, 4.6 and 5.4.
- Phase 2's lane graph v2 is a prerequisite for 3.2.1 (steering assist), 5.2 (roadblocks) and
  6.7 (route line).
- Phase 1 can proceed in parallel with Phase 2 as long as the map format change lands before
  snapshot quantisation is frozen (map size affects position bits).
- Real art (Phase 6) should not start until Phase 2's scale and block rules are frozen.
