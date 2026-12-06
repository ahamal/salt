# GTA2 (1999, PC) — third dimension: on-foot movement, vehicles in z, water, projectiles, camera

Reading guide (applies to every section):

- **(a) CODE** = read from the CriminalRETeam/gta2_re matching decompilation (GTA2 PC v10.5). Symbol names are the RE team's labels, the trailing hex is the address in the original exe. I read these files through a summarising fetch tool, in 100k-character windows, so I saw the logic paraphrased, not every line. Constant definitions are reliable; control-flow detail is "as summarised" and should be re-checked in the file before being treated as exact. Several files were only partly read (noted under Gaps).
- **(b) DOC** = editor/wiki documentation.
- **(c) INFERENCE** = my arithmetic or interpretation. Kept in the Inferences blocks.
- Units: `Fix16` has 14 fractional bits (raw 16384 = 1.0 block); `Fix16(n)` is integer n, `Fix16(raw, 0)` is a raw value. `Ang16` is 4 units per degree (1440 = full circle). All "per tick" values are per simulation cycle; conversions to per-second assume the 30 cycles/s already established for this project.
- Source file URLs (all under https://github.com/CriminalRETeam/gta2_re/blob/master/Source/): Camera.cpp, char.cpp, Ped.cpp, Player.cpp, CarPhysics.cpp, Car.cpp, map_0x370.cpp, Object_5C.cpp, Weapon.cpp, fix16.cpp.

## Character movement: speeds, turning, jumping, slopes, ledges, falling

### Takeaway
The player runs at a fixed 1/16 block per tick (about 1.9 blocks/s), reached by adding 1/256 per tick; turning is an angular velocity capped at 12 degrees/tick. Jumping is not a physics arc but a 9-frame animation that forces run speed, lifts z by about 0.05 per frame for five frames and then eases back to ground; falling is a separate state with gravity 0.01 block/tick^2 capped at 0.1 block/tick, and fall lethality is decided by how long the fall animation has been running, not by measured height.

### Cited Findings

Speeds (CODE)
- Player/char top speed constant: `gRunOrJumpSpeed_6FD7D0 = 4 * (1/64)` = 0.0625 block/tick; the Char constructor sets `field_3C_run_or_jump_speed` to it. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Player on foot (`Char::state_0_54DDF0`): velocity moves toward `field_3C_run_or_jump_speed` in steps of `kFpOne256th_6FD99C` (1/256) per update; pressing the opposite direction flips rotation by 180 degrees rather than walking backwards slowly. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- NPC movement state machine (`Char::TickMovementStateMachine_54C900`): walk = `kFpOne64th` (1/64 block/tick), run = `kFpThreeSixtyFourths_6FD7CC` (3/64), collision-repulsion shuffle = `k_CollisionRepulsionSpeed_6FD7BC` (1/32), stand = 0. Road-crossing, train-boarding and goto-area peds also use 3/64. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Ped defaults in `Ped::Reset_45AFC0`: `field_1F4_walk_speed = 1/32`, `field_1F0_max_speed = 1/16`, `field_1F8_run_speed = 0.8` (raw 0x3333; field naming is the RE team's guess, and 0.8 is clearly not a block/tick speed, so its meaning is unknown). — [Ped.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Ped.cpp)
- Independent corroboration from memory-editing community: the on-foot speed value is 1024 by default ("run"), 512 = fast walk, 1800 = super sprint; and raising speed too far makes the player outrun the camera. 1024/16384 = 1/16, matching the code constant. (Search-result summary of gtamp.com threads; I could not open the threads themselves.) — [gtamp.com memory addresses thread](https://gtamp.com/forum/viewtopic.php?p=8406), [gtamp.com walk hack thread](https://gtamp.com/forum/viewtopic.php?p=10014)

Turning (CODE)
- Player turn is an angular velocity `field_8_turn_speed` (Ang16). Holding left/right adds/subtracts `field_A_turn_accel` each tick, clamped to +/-`kMaxTurnSpeed_6FE700 = Ang16(48)` (12 degrees/tick). Releasing both keys zeroes turn speed immediately (no inertia). — [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- Normal turn accel as set in `InitPlayerPed_565490` evaluates to 20 units (5 degrees/tick^2); while attack is held without forward it becomes `kAttackTurnAccel_6FE488 = Ang16(12)` (3 degrees) for finer aim. — [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- While jumping (`field_64_jumping`): accel is `kJumpTurnAccel_6FE74C = Ang16(4)` (1 degree) and the clamp is `kMaxJumpTurnSpeed_6FE450 = Ang16(24)` (6 degrees/tick). So the player can steer in mid-air at half the maximum rate with a much softer ramp. — [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- `field_C_move_direction` is +1 (forward), -1 (back) or 0. — [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- NPC turning: `TurnTowardsAngle_54CAE0` steps 6 degrees/tick (`kAng6`); `GetNextRotationToward_550F60` limits turn to 12 degrees when moving faster than 1/32, 24 degrees when slower, 45 degrees when stopped; a turn is "done" within 12 degrees. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)

Jump (CODE)
- Input: jump fires on the key-down edge of the handbrake/jump key, requires that the ped is not already in `Jumping_15` and has not just left a vehicle. No "must be moving" or "must be on ground" test is visible in Player.cpp. — [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- `Char::DoJump_5454D0`: if not immobilised, sets state `Jumping_15`, animation `Jumping_5`, frame 0, **sets velocity = `gRunOrJumpSpeed` (1/16)**, and records `field_8C_jump_base_z = floor(sprite z)`. If called while already jumping at frame >= 5 it rewinds to frame 5 (extends the airborne phase; used when bouncing off things). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Jump animation (`UpdateAnimState_546360`), frames 0-8; frame delay 2 for the player, 1 for other peds:
  - frames 0-4: z += `kFpPoint05_6FDAE4` (raw 0x333, about 0.05 block) each, then snapped;
  - frame 5: frame delay set to 3, sprite-scale counter set to 12 (apex hold);
  - frames 6-7: z moves down by half the remaining gap to ground z (`FindGroundZForCoord`);
  - frame 8: land; state back to standing; z snapped to ground, **but if the result is below `jump_base_z` it is raised back to `jump_base_z`**.
  - The sprite is scaled up during the jump: `1 + counter * 0.03` for counter < 12, then `1 + (25 - counter) * 0.03` down again (peak about 1.36x). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- While `Jumping_15`: velocity is held at run speed, sprite collision checks are skipped in at least one state handler, electrified-floor shock is skipped, and if the ped overlaps a car whose z >= ped z the ped is forced to the top draw layer (drawn passing over the car). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Non-player peds end the jump at frame 7 and then go to falling if over air. NPCs are made to jump automatically when blocked by an object/car if their `jump_over_mode` allows or `field_5C_jump_over_timer > 0` (set to 10 by heavy objects, mass >= 0.5); objects deeper than 0.5 and parked cars set `bNoJump`. Default ped mode is `cannot_jump_1`. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp), [Ped.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Ped.cpp)

Slopes, step-up, z selection (CODE)
- Ped z is not integrated; each tick `Char::ManageZCoordAndSlopes_548590` re-derives it from the map: start from sprite z (minus 1 if a "gradient slope below" flag is set), call `UpdateZFromSlopeAtCoord_4E5BF0`; if on a slope, set `bOnSlope` and use the slope surface height; if just left a slope, round z to nearest whole block (up if fraction > 0.5); otherwise truncate z. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Slope surface height = `zpos_lower + frac(axis) * scale`, axis picked by slope direction (N: 1-frac(y), S: frac(y), W: 1-frac(x), E: frac(x)); scale is 1.0 for 1-block gradients, `kGradientScaleSize2 = 0x1FE8` (0.4985) for 2-block, `kGradientScaleSize8 = 0x824` (0.1272) for 8-block; a result of exactly 0 becomes 1/64. Ground on a normal block = block z + 1. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- No slope speed multiplier for peds was found: horizontal speed is unchanged on slopes (in the parts of char.cpp read). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Step tests use the fractional part of z to decide which block layer to test next: `CanMoveOntoSlope_54C1A0` — target AIR is acceptable only if frac(z) < 0.1 (retry one layer lower); frac <= 0.5 blocked; above 0.5 retry one layer higher. `CanStepForward_54FEC0` — frac < 0.5 retry lower, > 0.5 retry higher; **always true for players**. `CanStepForwardWithRegionCheck_54ECB0` uses 0.3. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- NPCs may step onto ROAD/FIELD only if `bMayLeavePavement` (jumping, dead, player, or drone); PAVEMENT always allowed. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)

Ledges and falling (CODE)
- Ledge: each tick the block under the ped is read (at z if on a slope or z has a fraction, else z-1). If it is AIR and the ped is not jumping, the ped enters `immobilized_8 / falling_19` with animation `Normal_Fall_11`. No edge-stop or balance behaviour for the player. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- NPCs in `state_1_5504F0` reaching an edge: they jump if the tile below has any arrows (`HasBlockAnyArrows_492140`), otherwise they fall. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Fall state (`state_8_5520A0`, `falling_19`): on entry `fall_speed = current velocity`, `fall_z_speed = 0`, plus a +/-1/16 block nudge toward the tile centre if the ped is within 10/64 of a tile edge. Per tick: `fall_z_speed += kFpPoint01 (0.01)` while it is below `kFpPoint1_6FD824 (0.1)`; `z -= fall_z_speed`; horizontal fall speed decreases by 0.2 while above 1.0 (as summarised; effectively never true at foot speeds). Lands when ground z <= z < ground z + 1/8. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Fall damage is tied to the fall animation frame (frame delay 1, frames 0-16, stops at 16): frames 10-13 call `TakeDamage(4)` on every tick they are shown; frames 14-16 switch the animation to `Lethal_Fall_12`. Landing in `Lethal_Fall_12` kills the ped (plays voice 27) unless invulnerable; a non-lethal landing plays voice 26. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Landing on things: a non-lethal landing where a sprite (car/object/ped) is present calls `DoJump` again (the ped bounces off rather than standing on it); a lethal landing onto a sprite sets `knocked_fatal_26`. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Standing on car/train roofs: no roof-standing or "carried by vehicle" logic was found in char.cpp, Ped.cpp (first 100k), or Car.cpp. The only ped-over-car logic is the draw-layer override while jumping. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp), [Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp)

### Inferences
- Run speed 1/16 block/tick = 1.875 blocks/s at 30 Hz; NPC walk 1/64 = 0.47 blocks/s; NPC run 3/64 = 1.41 blocks/s. Player accelerates 0 to full in 16 ticks (about 0.53 s). There is no separate player "walk" speed in the code read; the player only eases up to run speed.
- Turn rate cap 12 degrees/tick = 360 degrees/s; reached in 3 ticks at 5 degrees/tick^2. Mid-air: 6 degrees/tick (180 degrees/s) reached in 6 ticks.
- Jump height: five frames of +0.05 gives a peak of roughly +0.25 block (if the increment is applied once per frame) — a cosmetic hop, well under one block, so jumping cannot climb onto a higher block. If the increment is applied every tick with frame delay 2 the peak would be about +0.5; unresolved.
- Jump duration for the player, assuming "frame delay 2" means two ticks per frame: frames 0-4 about 10 ticks, frame 5 about 3 ticks, frames 6-8 about 3-9 ticks: roughly 16-22 ticks (0.55-0.75 s). At 1/16 block/tick that is about 1.0-1.4 blocks of forward travel, consistent with the documented "can jump a one-block gap". Because `DoJump` forces velocity to run speed, a standing jump still launches forward at full speed; there is no vertical-only jump.
- During a jump the "block below is AIR, so fall" check is suppressed, which is what lets the ped cross a gap; the landing clamp to `jump_base_z` means a jump never ends lower than it started within the animation — the fall state takes over afterwards if the landing tile is air.
- Fall physics in real units: gravity 0.01 block/tick^2 = 9 blocks/s^2; terminal velocity 0.1 block/tick = 3 blocks/s, reached after 10 ticks (0.55 block fallen). Slow, floaty terminal speed is part of the look.
- Fall damage thresholds expressed as height (derived, depends on whether animation frames advance every tick or every 2 ticks): if 2 ticks per frame, damage starts at tick 20 (about 1.5 blocks fallen), 4 points per tick, and the fall becomes lethal at tick 28 (about 2.4 blocks). That lines up with the design-spec rule already recorded (1 block safe, 2 blocks hurt, 3+ dead). If 1 tick per frame the thresholds would be about 0.6 and 0.95 blocks, which contradicts observed play, so the 2-tick reading is more plausible. Treat as unverified.
- Because the player's `CanStepForward` returns true unconditionally, the player is stopped by wall/face collision flags rather than by step-height logic; z simply snaps to whatever the map says is the ground at the new x,y (within the same block layer).

### Gaps
- `Char::state_0_54DDF0` (player state handler) was only seen in summary; exact handling of backwards movement, strafing (none seen) and whether there is any walk/run toggle is unconfirmed.
- Exact per-tick semantics of `field_71_frame_delay`, hence exact jump duration/height and fall-damage heights.
- Ped health scale (what TakeDamage(4) means as a percentage) not read.
- Whether the shipped game lets a ped remain standing on a car/train roof: not found in code read; Ped.cpp chars 100k-461k and char.cpp 130k-200k were not fully covered for this question.
- gtamp.com threads could not be opened directly (earlier 403); speed-value claim comes from search summaries.

## Collision model: block faces, z-level selection, flat tiles, bullets and thrown weapons

### Takeaway
Collision is 2D per z layer: movement is tested against per-face wall bits of the current and neighbouring blocks at the mover's integer z, and "which level am I on" is simply the stored z plus a ground lookup that searches downward from it. Bullets and rockets fly on a fixed z plane with no pitch; only objects flagged for 3D movement (thrown grenades/molotovs, debris) have a z velocity, gravity and bounce.

### Cited Findings
- Face words carry a wall bit `0x400`; `IsTileBlockedForSprite_4E1E00` tests the target tile's faces plus the N/S/E/W and corner neighbours against the sprite's collision mask, using a bounding-box or vertical-line test. `GetEffectiveBlock_4DFE60` treats partial blocks as empty for some queries and tridiagonal blocks as solid. `IsMoveOntoSlopeTileBlocked_4E0130` decides step-up/step-down legality in the four directions on slopes. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- Z-level selection: `FindGroundZBelowCoord_4E4D40(x, y, z)` — if z is inside a gradient slope block whose surface is at or below z, use that surface; otherwise search downward from z-1 for the first non-air block and return its top (block z + 1, or slope surface). Returns 1 if nothing is found. `FindGroundZForCoord_4E5B60(x, y)` (no z) returns the top of the highest non-air block in the column — used for jump landing. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- A block counts as solid-above (`CheckColumnHasSolidAbove_4E7FC0`) when its lid is not flagged `flat`, its slope type is outside the diagonal-wall..partial-centre range, and it is not a gradient slope. So flat lids, diagonals and partial blocks are not "roof" for that test. Gradient slopes are slope bits in (0, 0xB4), slope index = byte >> 2. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- Ped vs world probe sizes: `gFP16_CollisionCheckRadius_6FDACC = 0.125` block, `gCharB4_WorldCollisionOffset_6FD8D8 = 0.2`; NPCs probe 0.5 block to either side to veer off walls and 3/16 ahead (0.5 when fleeing). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Line of sight (`IsProbePathClear_4E5640`) is 3D-aware: it steps a probe sprite from start to end; going up fails above z = 7 and checks the block at z + 0.5; going down uses `FindGroundZBelowCoord`; each step also runs the sprite-region collision test. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- Bullets: `spawn_bullet_5DCF60` creates the bullet at the shooter's x,y and the ped's z (`get_cam_z()`), rotation = aim angle. Movement vector is 2D (`Fix16_Point`); no z velocity and no pitch anywhere in Weapon.cpp. A probe sprite with collision height 0.25 is tested halfway between shooter and muzzle; if it hits a wall the bullet is discarded (prevents shooting through a wall you are pressed against). — [Weapon.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Weapon.cpp)
- Muzzle offsets: pistol/dual pistol/flamethrower 0.25 block forward; dual pistols fire two bullets at +/-3 degrees; shotgun 5 pellets at 0, +/-3, +/-6 degrees; rocket spawns at ped position/z. Vehicle weapons spawn at the car's z. Reload ticks: pistol 20, dual 10, shotgun 40, SMG 2, rocket 50. — [Weapon.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Weapon.cpp)
- Thrown weapons: spawn at ped z + 0.5 (`kFP16Half_706DA8`), with two extra launch parameters `-1/512` and `0.1`. Horizontal speed: grenade `0.01 + (strength/60) * 0.12`, molotov `0.02 + (strength/60) * 0.1` block/tick, plus 0.0508 if the thrower is moving. Grenade fuse = `(96 - charge) / 8`; a full charge of 96 detonates in hand. — [Weapon.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Weapon.cpp)
- Object physics: objects use a 2D path unless `field_58_uses_3d_movement` is set. 3D objects: gravity constant `kObjectGravity_6F8DA8 = Fix16(0xFFFFFFF8, 0)` (raw -8 = -1/2048) is added to `z_accel` each airborne tick and `z_accel` is added to `z_speed`; on landing, if `z_speed >= -0.1` it stops, else bounces with restitution 0.7 (`kFpPoint7`); z is clamped to `kMaxZ_6F8BFC = 0x1FF00` (8 - 1/64); hitting a block above zeroes z speed. An object with no block below and not on a slope becomes airborne with z_speed = gravity. — [Object_5C.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Object_5C.cpp)
- Electro-baton beam range 3 blocks; shocker chain search +/-2 blocks in x,y and +/-1 in z. — [Weapon.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Weapon.cpp)
- Flat tiles (DOC): black-background tiles flagged "flat" render with transparency and are visible from both sides; used for fences, metal grids and stairs. Only one face of a cube can be flat; slopes can be flat, diagonal walls cannot. Pillars (centre/corner partial blocks) "are always unsolid". Half-sized blocks are used for billboards. — [WikiGTA Flat tiles](https://en.wikigta.org/wiki/Flat_tiles_(GTA2)), [WikiGTA Slopes](https://en.wikigta.org/wiki/Slopes_(GTA2))

### Inferences
- Because bullets keep the shooter's z and never pitch, you cannot shoot up or down between levels; a bullet fired on a roof passes over everything below and only hits sprites/walls whose z range overlaps its plane. The 0.25 collision height of the probe suggests bullets are thin slabs in z.
- Thrown-weapon launch parameters (-1/512, 0.1) are most likely initial `z_accel` = -1/512 block/tick^2 and initial `z_speed` = +0.1 block/tick. If so (and ignoring the tiny extra -1/2048 per tick jerk), time to return to launch height is about 2 * 0.1 * 512 = 102 ticks... which looks too long against a fuse of at most 12 ticks, so the mapping of these two numbers is uncertain. What is certain: grenades/molotovs start half a block above the thrower, travel 0.01-0.13 block/tick horizontally, are the only weapons with real z motion, and bounce at 0.7 restitution. Starting +0.5 above the thrower plus an upward arc is what lets them clear one-block-high fences/walls; they cannot clear tall walls because a block above/in the path stops them.
- Collision between entities at different heights is filtered by z overlap of sprites (the car code keeps a "collision prism" of z +/- half-height for trains), not by a full 3D solver.

### Gaps
- Bullet speed, lifetime/range per weapon live in object definitions (ObjectDefinitions.cpp), not read.
- The exact "bullet wall" vs "wall" flag handling for projectiles was not in the parts read (Object_5C.cpp 100k-133k and the sprite collision code were not read).
- How flat tiles collide (wall bit vs bullet-wall bit) is not documented on the wiki page and was not confirmed in code. Earlier project notes cover the flags in the map format.
- No source found describing fire-escape/stair construction in the shipped maps (which slope ids, widths). WikiGTA only says stairs are made with flat tiles; structure of DMA's own stairs is unverified.

## Vehicles in 3D: slopes, air, landing, edges, stacking

### Takeaway
Cars carry a continuous z (`cp3`), follow the ground within a +/-0.5 block tolerance, and become airborne when the ground drops by 0.5 or more; airborne gravity is 1/64 block/tick^2 with a downward cap of 1/8 block/tick, and landings bounce at 0.7 restitution. There is no roll/pitch/flip simulation; only 45-degree (1-block) slopes apply a downhill force.

### Cited Findings (all CODE, [CarPhysics.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/CarPhysics.cpp) unless noted)
- Max z: `kMaxZ_6FDF34 = 8 - 1/64`.
- Gravity (`ProcessGroundCollisionAndSurfaceType_55B970`): if `IsInAir` and `air_z_vel > -1/8`, `air_z_vel -= 1/64` (`kFP16One64th_6FE1AC`) per tick. Surface becomes `air_surface_6` when no sprite corner touches ground and the surface is not a slope.
- Vertical update (`UpdateZPhysics_55AD90`):
  - airborne: `z = cp3 + air_z_vel * dt`, clamped below by `FindGroundZBelowCoord` and above by kMaxZ;
  - grounded: `ground = FindGroundZForCoord`; if ground >= cp3 + 0.5 it is treated as a higher level (look for ground below z instead; if still >= cp3 + 1 keep cp3, i.e. it is a wall, not a step); if ground <= cp3 - 0.5 (or slightly lower in certain slope cases) the slope-correction path runs and may hand over to air; small differences snap.
  - water surfaces 7/8 freeze z.
- Slopes (`ComputeSlopeCorrection_55AB50`): z change = horizontal displacement along the slope axis * gradient scale (1.0, `kSlopeGradient2_6FE064 = 0x1FE8` = 0.4985, `kSlopeGradient8_6FE350 = 0x824` = 0.1272), so cars are moved up/down geometrically.
- Downhill force (`HandleGravityOnSlope_55AA00`): applies only when gradient length == 1 (45-degree slopes), and not when handbrake or footbrake is on, not for trains; force 0.04 (`kFpPoint04`) scaled by mass, toward the low side. No such force on the 2-block and 8-block gradients.
- Landing/bounce (`HandleWorldCollision_55FD00`): when in air and z velocity <= 0, `air_z_vel = -0.7 * air_z_vel` (`kFpPoint7`); if |air_z_vel| < 1/32 it is zeroed. World impact damage base 15 via `ApplyImpactForcesAndDamage_55FA60`; a minimum damage of 1 is forced in one resting-in-air case.
- Car on car at different heights (`HandleCarCollision_55FF20`): if this car is in air and the two sprites' z differ, bounce `air_z_vel = -0.7 * air_z_vel` and damage = `mass * |z_vel| * 50`; otherwise car-car damage base 50. So landing on another car bounces and damages by fall speed.
- "Crushing" mode: when a car is on top of sprites, z is raised to max(sprite z) + 0.2 (`crush_max_z`).
- `ComputeZPosition_559E90` reports z + 1 (capped) while z velocity is positive (used for draw/collision layer while rising).
- Cab and trailer: both run z physics; the higher z wins for both.
- Trains use a separate z routine that follows railway blocks only (`UpdateZPosition_55B4F0`, FIELD blocks with green arrows via `GetRailwayZBelowCoord_4E6400`). — also [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp)
- `CanCarCollideWithSprite_43AAF0` has no explicit z-difference threshold; trains on different tracks never collide; train carriages spawn with a no-collide flag. — [Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp)
- No pitch/roll state, flipping or landing-orientation code was found in CarPhysics.cpp (first 100k) or Car.cpp.

### Inferences
- Gravity 1/64 block/tick^2 = 14 blocks/s^2 at 30 Hz, terminal fall 1/8 block/tick = 3.75 blocks/s, reached after 8 ticks. Cars fall faster than peds (0.01/tick^2, cap 0.1).
- Ramp jumps come for free: leaving the top of a slope with the ground >= 0.5 below sets air state; `air_z_vel` is seeded from the slope correction divided by dt (the car's current climb rate), so a faster approach up a steeper slope gives more lift. Air time off a 1-block drop with zero initial z velocity is about 12 ticks (8 ticks to fall 0.56, then 0.125/tick), i.e. about 0.4 s.
- Falling off a roof edge: the car keeps its horizontal velocity, drops under the capped gravity, bounces once or twice (0.7, cut-off at 1/32) and takes ordinary world-impact damage; there is no height-scaled landing damage except when landing on another car.
- Driving under bridges/elevated rail works because ground lookup searches downward from the car's own z, and sprite collision is filtered by z overlap; a step of >= 0.5 block up is a wall, < 0.5 is climbed instantly.
- Speed loss uphill is not an explicit term for shallow slopes; on 45-degree slopes the 0.04 downhill force is the only slope effect. Any other slowdown is just the path being longer.

### Gaps
- CarPhysics.cpp chars 100k-143k were not read (may hold remaining collision helpers).
- What `dt` is numerically per tick (assumed 1 step per cycle) was not confirmed.
- Whether a car can come to rest on another car's roof in practice (code only shows bounce + crush offset).

## Water

### Takeaway
Water is a property of the lid tile graphic (the style file marks tiles as water), not a block type or depth; there is no swimming, floating or shallow water. A ped on water sinks and dies in 10 ticks; a car whose four corners are all over water stops, shrinks, kills everyone inside and is removed.

### Cited Findings
- Identification: `GetSurfaceTypeBelowCoord_4E52A0` reads the block at z-1 and asks the style (`gGtx->IsWaterTile_462FB0(lid tile index)`); true gives surface type 7. Car surface enum includes `remapped_water_tile` 7, `water_surface_8`, `water_tile_9`. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp), [CarPhysics.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/CarPhysics.cpp)
- Car entering water: per-corner water mask; if all four corners are on water (mask 15) surface = `water_surface_8`; otherwise each corner still on land gets an impulse `(corner - centre) / 50` (the car is tugged/tilts toward the water edge rather than sinking). On water surfaces z is frozen (no falling through). — [CarPhysics.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/CarPhysics.cpp)
- Car sinking: `Car::ManageDrowning_43E560` (called every car update while physics exists): if `IsDrowning`, reset any explosion countdown to 50, call `DestroyWhileSinking_43DD60`, emit a water splash each tick. `DestroyWhileSinking`: stop movement, increase sprite zoom state, sink attached cars (trailers), `CarShrinkSprite(2, 2)` each tick; when fully shrunk: award destruction score/respect, assign killer, `KillContainedPeds_43DB80` (driver and passengers die; they do not bail out), mark engine damaged, set z = 0, despawn and free physics. — [Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp)
- A constant `kDrowningMaxSpeed_677794 = 0.05` exists in Car.cpp; its use was not seen. — [Car.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Car.cpp)
- Ped on water: checked every tick in the walking/standing/falling states via `Sprite::IsOnWater_59E1D0`; calls `PutOutFire()` then `DrownPed_5459E0`: state `immobilized_8 / sinking_20`, water splash, voice event 28, death cause `drowned_5` credited to a recent attacker (timer 50). Sinking state: timer starts at 10 and decrements each tick, splash every tick, sprite shrinks by 1/32 every other tick, at 0 the ped is killed and z set to 0. Exiting a car that is in water drowns the ped immediately. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Objects on water: horizontal and vertical speed zeroed; `HandleWaterDeath_528900` shrinks the sprite by 1/32 with a 1-in-4 chance per tick, then sets z 0 and removes it. — [Object_5C.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Object_5C.cpp)
- Not to be confused: object type `water_hitting_198` (fire-truck water cannon stream) extinguishes fire and does 2x (player) / 5x (NPC) multiplier damage. — [Ped.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Ped.cpp)

### Inferences
- Ped death by water takes about 0.33 s (10 ticks) from first contact; there is no grace period, so the jump (which suppresses several ground checks) is the only way across a one-block water gap. Whether the water check itself is skipped during the jump animation was not confirmed.
- Car sink time depends on sprite size divided by the 2-units-per-tick shrink; visually around a second. The car is not "instantly" destroyed in code terms: it halts, shrinks, then is removed; occupants die only at the end of the shrink, with no opportunity to exit alive (exiting drowns).
- Nothing floats and there are no boats as drivable vehicles in the physics code read; water level is just the lid of an ordinary block (usually at ground level), so "depth" does not exist.

### Gaps
- `IsDrowning_421100` body (exact condition, likely surface == water for N ticks or speed below `kDrowningMaxSpeed`) not read.
- How `IsWaterTile` is populated (style file tile range/flag) not read here.

## Camera

### Takeaway
The camera is a perspective top-down camera whose height is a z value: target z = max(target z - 2, 1), i.e. it rises 1:1 with the player above the third level, and in vehicles it rises further by 16x the car's speed (in blocks/tick) once that exceeds 1.5. Position is eased with a velocity-limited approach, and vehicles get a look-ahead offset of 180-240 screen pixels in the direction of travel, shrunk while police are chasing.

### Cited Findings (all CODE, [Camera.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Camera.cpp))
- Camera state: `CameraPos { x, y, z, zoom }`; default zoom `kDefaultZoom_6766D4 = 0x38CC` (0.8875); dead-player zoom constant `0xE333` (3.555). Default screen 640x480; `ui_scale = width / 640`.
- Projection scale (`UpdateBoundaries_435B90`): `screen_scale.x = width * zoom`, `screen_scale.y = 640 * zoom`. Visible world half-width `v = (7 + camZ) * (1/zoom) * 0.5`, half-height `0.75 * v`, clamped to the map; a padded rectangle adds 0.75 block on each side (sprite culling margin).
- Depth scaling used for offsets: world offset = pixels * `(8 + camZ - spriteZ) / screen_scale.y` — i.e. the eye sits 8 blocks above the camera's z value and things scale with 1/distance.
- On foot (`UpdateFollowPedCamera_436540`): target x,y = ped position (or the car while entering/exiting); target z = `max(z - 2, 1)`; zoom = default (or the dead zoom when state is dead); then manual pan offset applied.
- In a car (`UpdateFollowCarCamera_4364A0`): target x,y = car; z = `max(carZ - 2, 1)`; zoom default; then `ApplyCarVelocityCameraOffset_436200`:
  - `speed = |linear velocity| * 16` (trains use a fixed 0.5 * 16 = 8);
  - if speed > 1.5: `camZ += speed`;
  - look-ahead (not for trains or tanks): distance 240 px if heading is within 45-135 or 225-315 degrees, else 180 px; x0.75 for truck cabs with trailers; multiplied by `1 - suspicion/128` (suspicion capped at 64 for this, so down to 0.5x); converted to world units by `dist * (8 - spriteZ + camZ) / screen_scale.y` and applied along the velocity direction.
  - `suspicion` increments each tick while the driver is being chased (cap 80), otherwise decrements to 0.
- Smoothing (`Camera::Update_435FF0`, mode `smooth_1`): x and y use `SmoothApproach` with acceleration step 1/64 block/tick^2 and max speed `camZ * 3/16` block/tick; z uses `SmoothApproachClamped` with constants (1/128, 5/8, 1/640, 5/64) — asymmetric up/down limits; zoom uses step 1/64, max 1/16. The approach function accelerates velocity toward the target and snaps when it would overshoot. Mode `snap_2` copies the target (debug).
- Limits: `ClampTargetZ_435840` clamps pending z to 0..14 (`kMaxCamZ_676898`); debug elevation offset 0..20 in steps of 0.5 (PageUp/PageDown only with debug keys; Home resets). — also [Player.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Player.cpp)
- Manual panning (`HandlePanning_436710`; held "special 2" key, which also suppresses movement input that tick): pan offset accumulates per direction at 5 px/tick rising by 5 each tick to 20 px/tick, capped at 300 px in x and 220 px in y; converted to world units by the same depth scale.
- Shake: `amount * 1/64` added to x, y and z, sign flipped and scaled by 0.75 each application.

### Inferences
- On-foot view at ground level (ped z about 2, camZ = 1): half-width = 8 / 0.8875 / 2 = 4.5 blocks, so about 9 blocks wide by 6.8 tall at 4:3. The camera does not rise for the first step up (z 2 to 3 both give camZ 1), then rises one block per block climbed; on a z = 7 roof camZ = 5 and the view is about 13.5 blocks wide. Standing on a roof therefore shows the roof at the same apparent size as the street was, with the street smaller.
- Effective eye height above the player on foot is 8 + camZ - z, i.e. 7 blocks at street level and 6 on any roof at z >= 3. Field of view from `screen_scale.y = 640 * 0.8875 = 568 px` focal length: about 59 degrees horizontal, 46 degrees vertical at 640x480.
- Speed zoom: a car at 0.1 block/tick (3 blocks/s) gives speed 1.6, just over the threshold, camZ +1.6; at 0.3 block/tick camZ +4.8 (view about 14 blocks wide). The zoom-out is a step discontinuity at 1.5 in the target, hidden by the z smoothing (slow constants 1/128 and 1/640 per tick^2), which is why the camera drifts up and down lazily.
- Camera x/y max follow speed at street level is 3/16 block/tick (5.6 blocks/s) — below fast car speeds, but the limit grows with camZ, which itself grows with speed. On foot the cap is three times the run speed, matching the forum remark that a hacked-up foot speed outruns the camera.
- No look-ahead on foot; only vehicles get it. The 240 vs 180 px split presumably gives more lead along one screen axis; which heading corresponds to which axis depends on the angle convention (not verified).
- Occlusion: nothing in Camera.cpp handles roofs hiding the player. The game is drawn with perspective so walls lean away from screen centre and the followed target stays near centre; the map renderer was not checked for roof hiding.

### Gaps
- Parameter order of `SmoothApproachClamped_4F75D0` (which of 5/8, 1/640, 5/64 is accel vs up/down limit) not confirmed; the function body was not in fix16.cpp.
- Whether `ClampTargetZ` (0..14) is applied in normal follow mode or only in debug free-move.
- MapRenderer.cpp not read: any roof fade/hide, draw distance in z, or level-based culling is unverified.

## Stairs, fire escapes, elevated rail, electrified rails and other tile hazards

### Takeaway
Documentation confirms the building blocks (flat transparent tiles for stairs/grids, gradient slopes, FIELD blocks with green arrows for track, platform zones one block wide beside the track, electrified rail tiles that hurt peds), and code confirms the rail hazard is a per-tick shock counter that jumping avoids. I found no source that documents how DMA's own stairs and fire escapes are assembled.

### Cited Findings
- Track (DOC): track blocks are type "field" with green arrows giving train direction; track must be a closed loop; corners need a one-block empty ring and must be covered because trains cannot be drawn turning; sloped track must also be covered because trains cannot be drawn ascending/descending; use the steepest slope and put one level block between successive slopes when climbing more than one block. — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))
- Stations (DOC): platform zone sits beside the track, at most 1 block wide, any length; plus 1x1 stop, entry (slow-down) and exit (speed-up) zones named trakNN / trakNNst / trakNNen / trakNNex; each passenger car is 2 blocks long, a cab plus four cars is about 10 blocks; limits 3 tracks, 5 stations per track, 12 stations total; tunnels need a TUNNEL_BLOCKER object so only trains enter. — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))
- Electrified rails (DOC): each style has electrified rail tiles "that kill pedestrians who walk on them" (wil.sty tiles 226 and 332; 332 can be made flat). — [WikiGTA Creating a subway](https://en.wikigta.org/wiki/Creating_a_subway_(GTA2))
- Electrified rails (CODE): each tick a ped is on a floor for which `IsElectrifiedFloorType_491F80` is true, and is not jumping and not in a vehicle, `field_210_shock_counter += 3`; when the counter reaches `field_212_electrocution_threshold` (default 100) the ped enters `immobilized_8 / electrocuted_27`; otherwise the counter decays by 1 per tick. Death cause is tagged `electrocuted_2` with a 50-tick killer credit. The electrocuted state increments a timer and returns the ped to walking after 100 ticks (as summarised). — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp), [Ped.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Ped.cpp)
- Trains in code follow only railway blocks for z (FIELD + green arrows) and use a fixed camera speed value of 8 for a followed train. — [map_0x370.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/map_0x370.cpp), [Camera.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/Camera.cpp)
- Conveyor support exists on the character (`field_4C_conveyor_dx/dy`), i.e. tiles/objects can carry peds horizontally. — [char.cpp](https://github.com/CriminalRETeam/gta2_re/blob/master/Source/char.cpp)
- Stairs/grids (DOC): made with flat (transparent) tiles; slopes can carry flat tiles. — [WikiGTA Flat tiles](https://en.wikigta.org/wiki/Flat_tiles_(GTA2))
- Bridges (DOC): two facing ramps with road between; set block type to road and remove the invisible pavement pieces inside the ramps. — [WikiGTA Slopes](https://en.wikigta.org/wiki/Slopes_(GTA2))

### Inferences
- Time to electrocution from stepping on a rail: about 34 ticks (1.1 s) of continuous contact (100 / 3), with partial exposure bleeding off at 1 per tick. Crossing a single rail tile at run speed takes 16 ticks (+48, no effect); two tracks side by side (32 ticks, +96) is just under the threshold, three is over. Jumping across accrues nothing. The wiki says rails "kill"; the code summary shows a stun state that later recovers, with a death cause recorded — the lethal step (damage during the electrocuted state, or being hit by the train while stunned) was not seen, so treat lethality as unconfirmed in code.
- Since peds have no climbing ability and jump height is about a quarter block, every change of level on foot must be a walkable gradient slope: stairs and fire escapes are almost certainly ordinary 2-block-gradient (about 26 degree) or 45 degree slope blocks textured with stair/grid tiles (often flat/transparent), one block wide per block of walkway, gaining one level per 1 or 2 blocks of run. Elevated platforms are reached the same way. This is inference from the movement code plus the flat-tile doc, not from an inspection of the shipped maps.
- Peds waiting on a platform are spawned by the platform zone and board via the dedicated train states (`Entering_train`, `leaving_train` in char.cpp), so NPC access to the platform by stairs is not required for trains to have passengers.

### Gaps
- No readable source (wiki, forum, or code) describing the exact block recipe of DMA's stairs/fire escapes, their width, or which slope ids they use; would need inspection of the original .gmp files or DMA's map-format doc, neither accessed.
- Elevated track block level in the shipped districts not found.
- `IsElectrifiedFloorType_491F80` body (which tile/spec values count) not read; other tile hazards (if any) beyond water and electrified floor not found.
- Flat-tile collision semantics for railings (walk-through vs wall, bullet-pass) not confirmed here.
