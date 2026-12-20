<!-- Read from the code on 2026-12-19 (commit cafd256) by a separate reader, for docs/LEVEL_DESIGN.md. Line numbers drift: check a figure against the file before relying on it. Values marked derived are arithmetic, not playtested. -->

# Level-design metrics sheet (Salt City)

Read-only study; no files were changed. Units are blocks and seconds, and the sim ticks at 60 Hz (`TICK`, `DT`, `src/sim/defs.ts:20-22`). Paths are relative to the repository root. Values marked "derived" are my arithmetic from the code, not playtested.

## 1. On foot

| Metric | Value | Constant | Where |
|---|---|---|---|
| Run / sprint speed | 3.2 / 4.5 b/s | `MOVE.run`, `MOVE.sprint` | src/sim/defs.ts:8 |
| Sprint duration | 5 s, so 22.5 blocks per full bar | `MOVE.sprintSecs` | defs.ts:8, onfoot.ts:327 |
| Stamina refill | 0.8 s pause, then 3.5 s empty to full; if emptied, no sprint until 25% | `refillDelay`, `refillSecs`, `windedUntil` | defs.ts:8, onfoot.ts:330-334 |
| Body radius | 0.2 (0.4 across) | `CHAR_R` | src/sim/tuning.ts:7 |
| Walk-up rise | 0.36 per stride | `CLIMB` (`STEP` 0.55 is only the probe height) | src/sim/nav.ts:14,20 |
| Rise allowed while airborne | 0.15 | `AIR_CLIMB` | nav.ts:20, onfoot.ts:39 |
| Steepest walkable slope | grade 1.0; slides down above 1.15 at up to 3.6 b/s | `MAX_GRADE_FOOT`, `SLIDE_GRADE`, `SLIDE_SPEED` | tuning.ts:18,22 |
| Jump launch | 4.9 running, 5.0 sprinting; sprint jump sets horizontal speed to 4.8 | `jumpVz`, `sprintJumpVz`, `sprintJumpSpeed` | defs.ts:9, onfoot.ts:365-368 |
| Gravity on people | 15 b/s² (literal, unnamed) | none | onfoot.ts:462 |
| Roll | 3 blocks in 0.35 s, cooldown 1.2 s, costs 0.2 stamina | `rollDist`, `rollSecs`, `rollCooldown`, `rollCost` | defs.ts:12, onfoot.ts:338-348 |
| Roll immunity | bullets only, for the first 0.2 s; not blasts or flame | `rollImmune` | projectiles.ts:44 |
| Fall damage | none up to 2.2; then 8 + 22 × (fall − 2.2); fatal above 6 | `fallSafe`, `fallBase`, `fallPer`, `fallFatal` | defs.ts:11, onfoot.ts:467-470 |
| Fall stun | 0.25 s | `fallStun` | defs.ts:11 |
| Swim speed / breath | 1.4 b/s for 8 s, so 11.2 blocks at most | `swim`, `swimSecs` | defs.ts:14, onfoot.ts:481 |
| Climb out of water | bank 0.3 to 1.7 above the water, 0.7 s, needs 0.9 headroom | `swimReach`, `swimOut` | defs.ts:14, onfoot.ts:504-517 |
| Ladder | up 1.6 b/s, down 2.4 b/s (literals) | none | onfoot.ts:451, 447 |
| Tackle | sprint at 3.6 b/s or more into someone: 12 damage, 0.8 s stun, 1.5 s cooldown, costs 0.25 stamina | none | onfoot.ts:520-531 |

Derived jump numbers (apex = vz²/30, air time = 2·vz/15):

| | Apex | Air time | Ballistic distance | Holding forward (derived) |
|---|---|---|---|---|
| Running jump | 0.80 | 0.653 s | 3.2 × 0.653 = 2.09 | about 3.1 |
| Sprint jump | 0.83 | 0.667 s | 4.8 × 0.667 = 3.20 | about 4.3 |

- **Air control:** in the air, input adds 3.2 × 1.5 = 4.8 b/s² with no speed cap (onfoot.ts:374-375), which is where the "holding forward" column comes from.
- **Widest gap, same level:** design for 3 blocks or less at a sprint. Bots plan roof jumps of at most about 2.9 blocks at the same level (nav.ts:234-236), and only 1-block gaps on plain grid maps (nav.ts:325-333).
- **Jumping down:** a sprint jump landing 1 lower carries 3.97; landing 2 lower carries 4.55.
- **Highest ledge by jumping:** 0.80 + 0.15 = 0.95 running, 0.98 sprinting. A half block (0.5) needs a jump; a full block cannot be jumped onto.
- **Car as a step:** a roof is car z + 0.14 + `hgt` (`ROOF_BASE`, tuning.ts:35; onfoot.ts:172). A compact's roof at 0.64 plus a jump reaches about 1.59, so a parked car gets you onto a 1-block ledge.
- **Fall table:** 3 blocks → 25.6; 4 → 47.6; 5 → 69.6; 6 → 91.6; above 6 → dead. Armour does not absorb falls (damage.ts:231), and water landings do no damage.
- **Falls count from the peak:** stepping off a 2-block roof is free; jumping off it is a 2.8 fall, about 21 damage.
- **Rails:** 0.5 high. A roll passes through (onfoot.ts:119), and a jump clears one once the feet are 0.25 up (world.ts:514). Fences, iron fences and walls (height 1) are never cleared on foot.
- **Narrowest gap:** 0.4 physically. Bot routing needs about 0.45 to 0.5 width (nav.ts:70, 189) and 0.9 headroom (nav.ts:71).
- **Police and pedestrians cannot jump or roll** (walk.ts:60), so a rail, a 0.5 step or a gap stops them on foot.

## 2. Weapons

Table at `src/sim/data/weapons.ts:15-22`. Reach = speed × life. Time to kill assumes every shot hits at full damage. Armour absorbs 1:1 (damage.ts:231), so 100 armour means 200 total.

| Weapon | Damage | Rate | Reach (`range` field) | TTK 100 / 200 | Mag / reload | Spread (rad) | Speed |
|---|---|---|---|---|---|---|---|
| Pistol | 20 | 3.33/s | 10.1 (9) | 5 shots 1.2 s / 10 shots 2.7 s | 12 / 0.9 s, endless ammo | 0.02 | 24 |
| SMG | 9 | 10/s (0.085 rounds to 6 ticks) | 9.6 (8.5) | 12 shots 1.1 s / 23 shots 2.2 s | 30 / 1.3 s | 0.07 | 24 |
| Shotgun | 6 × 14 = 84 | 1.18/s | 4.8 (4.5) | 2 shots 0.85 s / 3 shots 1.7 s | 6 / 1.5 s | 0.24 | 22 |
| Rocket | 130 hit + blast | 1/s | 16.9 (14) | direct hit kills 200 | none | 0 | 13 |
| Flamer | 4 per puff, 30 puffs/s, plus burn 26/s for 2.5 s | 30/s | about 2 (3), derived | about 0.7 s / 1.4 s (derived) | none | 0.16 | 7.5, decaying |
| Molotov | fire patch | 1.25/s | thrown, about 0.73 blocks per unit of speed | burn only | none | 0 | 7 (1.75 to 11.2 when aimed) |
| Grenade | 120 blast | 1.25/s | thrown, 1.5 s fuse, bounces | kills 100 hp only within 0.42 | none | 0 | 7 |
| Electro | 85/s beam | continuous | 4.2, cone 0.75 rad | 1.18 s / 2.35 s | 150 ammo = 5 s | n/a | instant |

- **Bullet falloff:** full damage for the first half of the flight, falling to 65% at the end (projectiles.ts:91-95). Bullet speed varies ±10% (weapons.ts:175).
- **Player spread:** table value × (0.65 + bloom × 1.1), doubled while sprinting (weapons.ts:157,176). Bloom recovers at 1.6/s (weapons.ts:30).
- **No heavy weapons while sprinting:** rocket, grenade and molotov cannot be fired at a sprint (onfoot.ts:486-487).
- **Electro chain:** up to two more targets within 2.5 at 60% (weapons.ts:204-229).
- **Double damage** multiplies by 2 (weapons.ts:151).

Blasts (`explode`, damage.ts:158-220). Damage = base × max(0.25, 1 − d/r), so the rim still does 25%. A blast reaches ±1.7 vertically, and a wall blocks it beyond 1 block (damage.ts:185-187).

| Source | Radius | Base damage | Where |
|---|---|---|---|
| Rocket | 2.4 | 130 | projectiles.ts:165 |
| Tank shell | 2.8 on impact (2.4 on timeout) | 160, 1.3 s between shots | weapons.ts:249-251, projectiles.ts:165-167 |
| Grenade | 2.5 | 120 | projectiles.ts:143 |
| Mine | 2.3 | 130; arms in 0.8 s, lasts 90 s; trips on a car or on a person within 0.4 | projectiles.ts:200-210, weapons.ts:291 |
| Car wreck | 2.6 | 125 | damage.ts:138 |
| Tanker | 4.4 | 180, plus 7 fire patches | damage.ts:133-137 |
| Fuel barrel | 2.2 | 110 | props.ts:55 |
| Molotov fire | 1.15 for 5.5 s | re-lights a 2.5 s burn at 26/s (65 per ignition); 16/s to cars | projectiles.ts:177, 184-197; onfoot.ts:231 |
| Oil slick | 1.0 for 25 s | cars above 2 b/s lose grip for 1.4 s | projectiles.ts:213-219 |

- **Cars in blasts:** hit out to r + 0.7 at 95% damage; anything under mass 3 is thrown into the air (damage.ts:196-219).
- **Shots against cars:** bullets do 55% (times the car's `armor` factor), rockets 70% plus the blast (projectiles.ts:82-84).

Lock-on and aim assist:

| Metric | Value | Constant | Where |
|---|---|---|---|
| Lock reach | 22 blocks, 9 levels up or down; holds through walls | `LOCK_REACH`, `LOCK_HEIGHT` | tuning.ts:67, lockon.ts:38 |
| Lock breaks | beyond 25 blocks or 10 levels, or 0.3 s after releasing fire | none | lockon.ts:139-142 |
| Lock passes on after a kill | within 4 blocks | `LOCK_CHAIN` | tuning.ts:69 |
| Keys-only pick | 0.9 rad cone, or anywhere in front within 3 | `KEY_CONE`, `KEY_NEAR` | tuning.ts:65 |
| No lock for | rocket, grenade, molotov, or from a car | none | lockon.ts:126 |
| Aim-assist cone | 0.06 rad with mouse, 0.17 otherwise (default 0.16) | `aimAssist` | main.ts:96, defs.ts:257 |
| Aim-assist limits | weapon range + 1, same level ±0.8, needs line of sight | none | weapons.ts:113-123 |

What stops a shot:

| Thing | Stops shots? | Where |
|---|---|---|
| Solid blocks, free-form solids, slopes | Yes | world.ts:457-470 |
| Wall and Door edges | Yes | world.ts:510 |
| Rail, Fence, IronFence, Ladder edges | No | world.ts:510 |
| Glass block | Stops the shot and breaks (not for flame); blasts break glass within r and ±1 level | projectiles.ts:22-25, damage.ts:162-166 |
| Cars | Yes, from 0.2 below to 1.1 above the wheels | projectiles.ts:59-86 |
| Dumpster, Planter | Yes (cover) | projectiles.ts:233 |
| Crate, fuel barrel | Absorb one shot (crate breaks, barrel explodes) | projectiles.ts:231-232 |
| Lamp, sign, bin, bench, hydrant, bollard, barrel, cone | No | projectiles.ts:224-237 |

- **A Slab is probably not cover:** shots leave at feet + 0.5 (weapons.ts:92), and a slab is solid only below +0.5 (world.ts:467). Derived, so check in play.
- **Vertical reach of a level shot:** it hits feet from 0.7 below to 0.8 above the shooter's feet (projectiles.ts:31). Someone a full level up or down is safe from an unlocked shot.
- **Shooting up or down:** a locked bullet is angled at the target, up to ±3 rise per block (weapons.ts:171). Human rockets always fly level (weapons.ts:180).
- **Thrown weapons:** leave with 4.2 upward speed under gravity 14 (weapons.ts:185, projectiles.ts:117). That is about 1.1 above the feet at the peak, enough to lob onto a 1-block ledge.

## 3. Health, armour, pickups, spawning

| Metric | Value | Where |
|---|---|---|
| Player health / armour | 100 / 100 | sim.ts:123, rules.ts:58-59 |
| Pedestrian / officer health | 40 / 100 (SWAT adds 100 armour and an SMG) | sim.ts:123, police.ts:77 |
| Pickup radius | 0.6 on foot, 1.0 in a car, same level ±0.8; car pickups only from a car, the rest only on foot | rules.ts:27-34 |
| Respawn: weapons | 20 s | rules.ts:38 |
| Respawn: health, armour | 25 s | rules.ts:38 |
| Respawn: invulnerable, invisible, double damage | 50 s | rules.ts:38 |
| Respawn: car guns, mines, oil | 30 s | rules.ts:38 |
| Dropped weapon / armoured-van loot | lies for 20 s / 45 s | damage.ts:291, 145 |
| Power-up durations | invulnerable 12 s, invisible 20 s, double damage 20 s | rules.ts:60-62 |
| Car pickups | +150 gun rounds (max 400), +5 mines (max 10), +5 oil (max 10) | rules.ts:66-68 |
| Respawn delay | 3 s; after arrest 3.2 s held, then 1.4 s | damage.ts:286, 353; defs.ts:18 |
| Spawn invulnerability | 2.5 s | sim.ts:447 |
| Hospital cross | heals 15 hp/s within 1.1 | onfoot.ts:220-221 |
| Ambulance | +40 hp once to whoever takes it | doors.ts:297 |

Pickup types cycle through fixed lists by spot category (sim.ts:93-98):
- **street:** SMG, shotgun, health, armour, molotov, grenade.
- **roof:** rocket, flamer, electro, armour, grenade, health, molotov, double damage.
- **high:** invulnerable, invisible, double damage, rocket, electro, flamer.
- **car:** guns, mines, oil.

Spawn rule (sim.ts:394-451):
1. Nearest hospital door to where you died (police station if arrested), unless an enemy is within 14 or the door is blocked.
2. Otherwise each spawn point is scored by distance d to the nearest living player: d − 40 if d < 14, else −|d − 26|. Add a random 0 to 10, and subtract 25 if the spot is occupied.

So spawns aim for about 26 blocks from the nearest player.

## 4. Vehicles

Data at `src/sim/data/vehicles.ts:32-44`. The derived columns use the handling model below.

| Class | Len × wid | Top | Accel | To 90% / 95% | Stop from top | Radius: min / half / top | HP | Mass |
|---|---|---|---|---|---|---|---|---|
| Compact | 1.5 × 0.78 | 8.5 | 6.5 | 3.0 / 3.9 s | 2.6 | 0.81 / 1.6 / 3.5 | 100 | 1 |
| Sedan | 1.75 × 0.82 | 9.2 | 6 | 3.5 / 4.6 | 3.0 | 0.88 / 1.8 / 4.3 | 110 | 1.2 |
| Sports | 1.7 × 0.8 | 12.5 | 9.5 | 3.0 / 3.9 | 4.6 | 0.79 / 2.3 / 6.2 | 90 | 1 |
| Muscle | 1.8 × 0.85 | 11.2 | 8.5 | 3.0 / 4.0 | 4.5 | 0.92 / 2.3 / 6.0 | 110 | 1.3 |
| Van | 1.95 × 0.9 | 7.8 | 4.6 | 3.9 / 5.1 | 2.5 | 1.05 / 1.9 / 4.0 | 150 | 1.8 |
| Bus | 3.2 × 1.0 | 6.6 | 3.2 | 4.8 / 6.2 | 2.2 | 1.47 / 2.2 / 4.5 | 250 | 4 |
| Truck | 2.6 × 1.0 | 7.0 | 3.6 | 4.5 / 5.8 | 2.5 | 1.38 / 2.2 / 4.6 | 220 | 3.5 |
| Cop car | 1.8 × 0.84 | 11.6 | 8.8 | 3.0 / 4.0 | 4.2 | 0.81 / 2.2 / 5.7 | 130 | 1.3 |
| Tank | 2.3 × 1.2 | 4.6 | 4.5 | 2.4 / 3.1 | 0.9 | 1.29 / 1.35 / 2.7 | 640 | 12 |
| Motorbike | 1.15 × 0.42 | 13.2 | 11 | 2.8 / 3.6 | 5.4 | 0.67 / 2.1 / 5.7 | 55 | 0.4 |

Handling model (`updateCar`, driving.ts:455-486):
- **Acceleration:** dv/dt = accel × (1 − v/max), so top speed is approached and never quite reached. Time to a fraction f is (max/accel) × ln(1/(1 − f)).
- **Damage:** below 30% hp, top speed is × 0.7 (driving.ts:456).
- **Reverse:** tops out at 0.45 × max.
- **Braking:** throttle against motion decelerates at `brake`; distance is v²/(2 × brake). The handbrake adds 0.75 × brake (driving.ts:467).
- **Coasting:** speed decays at 0.6/s with a driver, 2.2/s empty.
- **Steering:** yaw rate = turn × clamp(v/2.2, 0, 1) × (1 − 0.3 × clamp((v − 6)/7, 0, 1)) (driving.ts:476). Radius is v/rate, so below 2.2 b/s the radius is a constant 2.2/turn.
- **Grip:** sideways speed decays as exp(−grip × surface × t). Surfaces: road 1, cobble 0.9, gravel 0.7, dirt 0.65, grass 0.6, sand 0.5 (world.ts:43-47).
- **Handbrake:** grip × 0.22 above 2 b/s and turn rate × 1.4 above 3 b/s (driving.ts:470, 477).
- **Boxed in:** the car can still turn at 0.9 rad/s (`WRIGGLE`, tuning.ts:31).

| Metric | Value | Constant | Where |
|---|---|---|---|
| Step a car mounts | 0.5 (0.6 with tolerance): Slab kerbs are driven over | `CAR_STEP` | tuning.ts:15, driving.ts:159 |
| Steepest slope (slope cells, free-form) | grade 0.6 | `MAX_GRADE_CAR` | tuning.ts:20, driving.ts:111 |
| Old-style ramps and stairs | driveable under their own rules | none | tuning.ts:16, sim.ts:166 |
| Rail and Fence | broken at 6 b/s or more; costs 20% speed and 6 hp each | none | driving.ts:256, 612 |
| IronFence, Wall, Door edges | always stop cars | `EDGE_H` | world.ts:511 |
| Glass | smashed above 3 b/s; costs 15% speed and 4 hp | none | driving.ts:595-598 |
| Wall crash | above 2.8 closing speed: (v − 2.8)^1.3 × 3.5 damage | none | driving.ts:494-497 |
| Car-to-car | above 2.2 closing speed, shared by mass | none | driving.ts:696-704 |
| Car gravity | 11 b/s² | `CAR_GRAVITY` | tuning.ts:26 |
| Landing | free up to 6.5 b/s downward (a drop of about 1.9); then (v − 6.5) × 7 damage | none | driving.ts:633 |
| Bad landing | roll over 0.8 rad or pitch over 0.9 rad: 22 + 3v damage; past 2.0 rad it is on its roof | `LAND_ROLL`, `LAND_PITCH`, `OVER` | tuning.ts:11, driving.ts:629-648 |
| Water | sinks once the whole car is over water; gone at 1.3 s; a player driver surfaces swimming | none | driving.ts:421-445, 549-553 |
| Destroyed | 0 hp → burns 1.7 s → explodes; 0.25 to 0.7 s if a blast finished it | none | damage.ts:49, 218 |
| On its roof | catches fire after 1.6 s, explodes 2.2 s later | `ROOF_FIRE` | tuning.ts:11, driving.ts:412 |
| Wreck removed | after about 8 s | none | sim.ts:494 |

Roadkill (driving.ts:750-760) needs car speed above 3 and closing speed above 2.4:
- **Player-driven:** damage is 24 × closing speed (bikes × 0.7, bicycles × 0.3). That kills 100 hp at 4.2 or more and 200 at 8.3 or more.
- **Mass 3 or more** (bus, truck, tank): kills outright.
- **Traffic and police:** only (v − 2) × 18, unless a heavy vehicle hits at over 4.5.

Props against cars (src/sim/data/props.ts:18-29, props.ts:124-166):
- **Break at speed:** sign and bin 2, bench 2.5, lamp and hydrant 3, fuel barrel 5 (explodes), crate 6.
- **Solid:** planter and bollard stop a car dead.
- **Pushed:** barrel, dumpster, cone.

Doors (tuning.ts:14, doors.ts):

| Metric | Value | Constant | Where |
|---|---|---|---|
| Reach to start getting in | 1.2 from the body, same level ±0.8 | none | doors.ts:256-264 |
| Walk to the door | up to 3 s | none | doors.ts:141 |
| Empty car | 0.1 open + 0.12 climb in = 0.22 s at the door | `OPEN_T`, `IN_T` | tuning.ts:14 |
| Occupied car | 0.1 + 0.22 + 0.12 = 0.44 s | `PULL_T` | tuning.ts:14 |
| Getting out | 0.2 s | `EXIT_T` | tuning.ts:14 |
| Bailing out above 4.5 b/s | (v − 4.5) × 4 damage and 0.5 s stun | none | doors.ts:115 |
| Hijack limits | traffic at 5 b/s or less; a player's car at 2.2 or less | none | doors.ts:177-180 |

Jumps off a kicker (derived):
- **How flight starts:** a car leaves the ground when the ground under its middle drops more than 0.2 (driving.ts:516-527). It keeps its climb rate, capped at 9 b/s.
- **Formulas:** air time = 2·vz/11; distance = v × air time; vz is at most slope × v and at most 9.
- **Half ramp (0.5):** 8.5 b/s → about 6.6 blocks; 11.2 → 11.4; 12.5 → 14.2.
- **Full ramp (1.0):** 6 b/s → 6.5 blocks; 8.5 → 13.1; 11.2 or more hits the cap at about 18 to 20.
- **Caveat:** the climb rate is smoothed over a few ticks (driving.ts:518), so a one-block ramp gives somewhat less. Treat these as upper bounds.

Lane width and turning (derived):
- **1-block lane:** fits everything up to 0.9 wide. Bus and truck (1.0) fit only dead straight; the tank (1.2) does not fit.
- **U-turn kerb to kerb** (2 × √((Rmin + wid/2)² + (len/2)²)): motorbike about 2.1, compact 2.8, sports 2.9, sedan 3.1, muscle 3.2, van 3.6, tank 4.4, truck 4.6, bus 5.1.

## 5. Camera and screen

| Metric | Value | Where |
|---|---|---|
| Field of view | 40° vertical; near 0.5, far 260 | src/render/renderer.ts:105 |
| Height on foot | 12.8 | renderer.ts:400 |
| Height in a car | 14.7 + min(10.9, 0.9 × speed), maxing at 25.6 from 12.1 b/s; helicopter +7 | renderer.ts:400 |
| Height multipliers | player "distance" setting; × 0.8 when the window is under 520 px tall | renderer.ts:400 |
| Camera distance | 1.15 × height | renderer.ts:439 |
| Tilt | 0.7 rad from straight down, steepening in steps to 0.14 when blocked | renderer.ts:52, 443-459 |
| Look point | 6% of distance ahead of the player, plus 0.12 × velocity on foot or 0.32 × velocity in a car | renderer.ts:389, 395-396, 466 |
| Rotation | Yes: a chase camera that eases behind the direction of travel (at most 1.1 rad/s on foot, 2.0 in a car) | renderer.ts:402-434 |

Visible ground at 16:9 and default tilt (derived). The view is a trapezoid, narrower at the bottom.

| Situation | Depth (behind + ahead of look point) | Width near / middle / far |
|---|---|---|
| On foot | 15.5 (5.4 + 10.1) | 15.5 / 19.0 / 29.2 |
| On foot, tilted to top-down | 10.8 | about 19 to 21 |
| Car stopped | 17.8 (6.2 + 11.6) | 17.8 / 21.9 / 33.6 |
| Compact at 8.5 | 27.0 (9.4 + 17.6) | 27 / 33 / 51 |
| Sports at 12.5 | 30.9 (10.7 + 20.2) | 31 / 38 / 58.5 |
| Phone landscape, on foot (19.5:9, × 0.8) | 12.4 | about 18.6 at the middle |

- **Look-ahead at speed:** with the velocity lead, a sports car at top speed sees about 26 blocks ahead, roughly 2.1 s. A compact at top speed gets about 2.4 s.
- **Phone portrait:** not playable; a "turn your phone" overlay covers the game (index.html:185).
- **Internal view width:** `viewW` (renderer.ts:471) uses height, not distance, so it reads about 16.6 on foot.

Occlusion:
- **Tilt-up:** two rays from the player's head to the camera; if a solid blocks them the camera steepens. Grates and glass do not count (renderer.ts:254-271).
- **Cutaway:** under a roof, everything above player height + 0.95 dissolves within 7 blocks (or the interior zone's `radius`). "Under a roof" means a ceiling within 9 above and either an `interior` zone or 5 of 9 sample points covered (renderer.ts:472-492, worldmesh.ts:175-181).
- **Line-to-camera cut:** `uLineR` is set to 1.9, but I found no use of it in the shader. That cut looks inactive.

`viewRange`:
- **Values:** 28 in every real match (main.ts:96, server.ts:46); the default in defs.ts:257 is 19.
- **What it governs:** only where city life appears and disappears (spawn.ts, police.ts:21, services.ts:26). Nothing in src/render reads it.

HUD (src/render/hud.ts):
- **Arrows:** every other living, visible player who is off screen gets an edge arrow in their colour. There is no range limit; the arrow is larger within 30 blocks (hud.ts:295-330).
- **Name tags:** shown for players on screen.
- **Minimap:** 176 px covering 64 blocks (±32), turning with the camera (hud.ts:336-375).
- **Minimap shows:** all active pickups by colour class, all visible players, capture zones, and police not chasing you while you are wanted.
- **Full map:** opens with Tab.

## 6. World grid

| Item | Detail | Where |
|---|---|---|
| Block | 1 × 1 × 1; a level is 1 block high | src/sim/world.ts:1-2 |
| Map size | per map; saltmarsh, miami and kathmandu are 192 × 192 with ground level 3; kathmandu has 20 levels | maps/saltmarsh.ts:12, maps/kathmandu.ts:30 |
| Cube | full block | world.ts:9 |
| Ramps | full (rise 1 per block), half (Lo and Hi, rise 0.5) | world.ts:11-14 |
| Slab | half height: kerbs, docks, the water surface | world.ts:16 |
| Stairs | same surface as a full ramp | world.ts:18 |
| Grate | solid; the camera sees through it | world.ts:20 |
| Glass | solid until shot, blasted or rammed | world.ts:22 |
| Slope | free corner heights, in 1/32 block steps | world.ts:28, 135 |
| Diagonal walls | half-cell wedges | world.ts:30 |
| Free-form solids | convex polygons with flat, tilted, dome or tent tops | world.ts:70-90 |

Edges (world.ts:52-54, 508-515):

| Edge | Height | People | Cars | Shots |
|---|---|---|---|---|
| Rail | 0.5 | blocked; roll or jump over | blocked; broken at 6 b/s | pass |
| Fence | 1 | blocked | blocked; broken at 6 b/s | pass |
| IronFence | 1 | blocked | blocked | pass |
| Wall | 1 | blocked | blocked | blocked |
| Door | 1 | pass | blocked | blocked |
| Ladder | 1 | climbable | pass | pass |

- **Water:** drowns players after 8 s and others at once, and sinks cars. `Pool` is harmless shallow water (world.ts:38).
- **Tree and water cells** are not walkable for routing (nav.ts:93).
- **Tile roofs** can be walked on but bots never route over them (nav.ts:84).
- **Zone types** (world.ts:58-62): district, neighbourhood, traffic, pedestrian, interior, novehicle, hazard, mode, police, audio, place, deco.
- **Zone types the code reads:** only `district` (traffic and people mix, HUD name), `neighbourhood` (HUD), `interior` (cutaway) and `place` (hospital, police, body shop and so on). I found no reader for the rest.

## 7. Ambient life

All counts are for the whole match, kept around the players, not per player. With `viewRange` 28 the "+ (viewRange − 19)" terms add 9.

| Metric | Value | Where |
|---|---|---|
| Traffic cap by player count (1 to 7+) | 16, 28, 38, 46, 52, 58, 62; never more than lane length / 45 | src/sim/ai/spawn.ts:204-208 |
| Pedestrian cap | 14 + 11 × players (capped at 7) | spawn.ts:207 |
| Traffic appears | 19 to 43 from the nearest player, and at least 28 from any human | spawn.ts:24-25 |
| Traffic removed | beyond 47 | spawn.ts:223 |
| Pedestrians appear | 16 to 37 from the nearest player, and at least 25 from any human | spawn.ts:80-81 |
| Pedestrians removed | beyond 43 (staff of places beyond 59) | spawn.ts:233 |
| Abandoned cars removed | beyond 40, or idle 45 s and beyond 18 | spawn.ts:225-227 |
| Parking refilled | every 5 s, if no player within 24 | spawn.ts:242-253 |
| Traffic speed | min(0.62 × top, 5.6); 0.85 × top in a panic; junction turns 2.2 to 4.4 | ai/index.ts:31, drive.ts:130-131 |
| Pedestrian speed | 0.9 × pace; fleeing 2.4 | people.ts:220, 207 |

Police:

| Metric | Value | Where |
|---|---|---|
| `copCap` | the most stars anyone can get, 0 to 3; 0 turns police off | rules.ts:75-80, main.ts:485 |
| Star thresholds | heat 20, 70, 150 (`WANTED_AT`) | tuning.ts:62 |
| Units | one pursuing unit per star; 6 police vehicles at most in the match | police.ts:44, 52 |
| Unit types | car with 2 officers; a third of responses at 1 to 2 stars are a bike; the first unit at 3 stars is a SWAT van with 4 | police.ts:27-30, 52 |
| Units appear | 16 to 30 from the target, out of human view | police.ts:20-21 |
| Officers on foot | 2.95 b/s (SWAT 3.1); shoot only at 2 stars or more, within 8, with sight | police.ts:75, 191 |
| Arrest on foot | officer within 0.7 on the same level for 0.75 s | police.ts:187-189 |
| Arrest in a car | car under 2 b/s (tank 3.2) and officer within 0.6 of it for 0.7 s | police.ts:180-182 |
| After arrest | held 3.2 s, then a death with no killer | defs.ts:18, damage.ts:347-354 |
| Heat decay | 3.2/s with no police within 10, and only at one star | rules.ts:82-87 |
| Shedding stars | wreck N pursuers at N stars; 10 s probation | damage.ts:101-107, tuning.ts:70 |
| Body shop | clears stars if no officer within 12 has sight; once per 30 s | driving.ts:562-584 |

Heat gained:
- **Hurting people:** 0.12 per damage to a pedestrian, 0.5 per damage to an officer (damage.ts:229).
- **Kills:** pedestrian +14, officer +70, player +12 (damage.ts:265-266, 296).
- **Police cars:** 0.25 per damage (damage.ts:29).
- **Taking cars:** traffic car +6, police car +45 (doors.ts:220, 227).

Per-match settings (`MatchCfg`, defs.ts:237-254): mode, the limits, bots or seats, `copCap`, `difficulty`, `viewRange`, `quiet` (no traffic or pedestrians) and `still`. Traffic and pedestrian density are not separately configurable.

## 8. Bots (src/sim/ai/bots.ts)

| Rule | Detail | Where |
|---|---|---|
| Thinking | every 0.22 to 0.32 s | bots.ts:85 |
| Skill (easy / normal / hard) | aim error 0.2 / 0.11 / 0.05 rad; reaction 0.6 / 0.35 / 0.18 s | bots.ts:64-68 |
| Target | nearest enemy; +14 distance if invulnerable; invisible ignored beyond 4 | bots.ts:94-104 |
| Engage | within 11 with sight; fires within weapon range + 0.5 | bots.ts:294-309 |
| Preferred distance | flamer 2, shotgun 2.6, electro 3, rocket 6, others 4.5; strafes | bots.ts:407-415 |
| Pickup score | worth − distance × 2.4 (1.6 if unarmed) − height difference × 5; not while an enemy is within 10 and the bot is armed | bots.ts:114, 144 |
| Weapon worth | `PK_VALUE`: SMG 32, shotgun 30, rocket 62, flamer 46, molotov 20, grenade 26, electro 52; × 0.6 if armed, +26 if unarmed; only below half a pickup of ammo | bots.ts:69, 126 |
| Other worth | health (100 − hp) × 0.9 below 70 hp; armour 34 below 50; power-ups 44; car guns 26, mines 14, oil 6 | bots.ts:124-130 |
| Giving up on a pickup | after about 14 s: 40 s ban, then permanent | bots.ts:151-155 |
| Taking a car | goal over 12 away: nearest empty car within 12, same level ±0.6, at least 35% hp; 5 s to get in | bots.ts:236-249 |
| Leaving a car | stuck 5 s, hp under 16, on fire, near the target or pickup | bots.ts:254-270 |
| Roofs | armed, hunting, enemy over 9 away: nearest reachable flat roof within 22 and a path of 34 or less; holds 2.5 to 4.5 s, longer with a target in sight | bots.ts:178-224 |
| Fleeing | only "it" in tag flees; no retreat on low health | bots.ts:156, 418-435 |
| Dodging | rolls sideways when burning, or half the time after losing over 8 hp | bots.ts:571 |

- **A rocket's pull, derived:** an armed bot will cross about 15 blocks for one (62 × 0.6 / 2.4); an unarmed bot about 55.
- **Roof eligibility:** flat free-form tops at least 1.8 above ground, not flagged `roof`, reachable on foot from the first spawn (bots.ts:42-48).
- **Roof size, caveat:** the code tests "area < 12" on an un-halved shoelace sum (bots.ts:51-52), so the real cut-off is about 6 square blocks.

Limitations:
- Bots do not fly or sail (bots.ts:241).
- Maps with no free-form solids have no "high ground" (bots.ts:42).
- On maps without slope cells they only shoot targets within ±0.9 of their own level (world.ts:559, bots.ts:307).
- They never lock on.
- In water they swim for the nearest bank within 14 with no route (bots.ts:518-536).
- They do climb ladders, hop 0.5 steps, roll over rails and take planned running jumps (walk.ts:86-116).

## 9. Match modes

Limits are short / medium / long (main.ts:94-95, server.ts:44-45). Time limit is 300 / 600 / 900 s for all modes.

| Mode | Rule | Limit | Map data used |
|---|---|---|---|
| `dm` | Most frags; a death with no killer costs one | 5 / 10 / 20 | spawns, pickup spots, parking, hospital and police doors |
| `tdm` | Two teams (first half of the seats against the rest); team frags; no friendly fire | 10 / 20 / 30 | same |
| `points` | Score for kills and wrecks with a streak multiplier up to × 5 | 15,000 / 30,000 / 60,000 | same |
| `tag` | Whoever is "it" scores a second per second alive; cannot attack or collect; a car they drive loses 3.5 hp/s; their killer becomes "it" | 60 / 90 / 150 s | same |
| `surv` | One life per round; last alive takes it; rounds last 150 s with a 4 s gap | 2 / 3 / 5 rounds | same |
| `cap` | Two teams, three zones of radius 3.5; a held zone earns 1 point/s | 250 / 500 / 800 | zones made from spawns |

- **Capture timing:** 4 s to take a neutral zone, 8 s from the enemy; you must be within ±1.6 of the zone's height (rules.ts:122-137; `CAP_SECS`, `CAP_R`, defs.ts:230).
- **Zones are not authored:** they are picked from ground-level spawn points. One is the spawn nearest the map centre, plus two that make a triangle of about 40 blocks a side (sim.ts:258-269).
- **Capture spawns:** limited to points within 55 of the zones' centre and more than 5.5 from any zone, when at least 6 qualify (sim.ts:416-421).
- **Survivor on time-out:** most round kills wins, then most health plus armour (rules.ts:144-173; `ROUND_SECS`, `ROUND_GAP`).
- **Points awards** are at damage.ts:128, 265-266, 309.

## Not determined

- Whether a car climbs a full (grade 1) old-style ramp cleanly at speed; I only confirmed the code intends ramps and stairs to be driveable.
- Real jump distances with air control and real kicker distances; the figures above are computed, not measured.
- Whether a Slab actually fails to stop level shots in play.
