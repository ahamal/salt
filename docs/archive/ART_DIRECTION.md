# Salt City: art direction

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The look as it was planned and approved in December 2026. The rules in force are in [ART.md](../ART.md).

Status: **the look in the style lab was approved by the owner on 2026-12-18**, with the changes
listed in section 17.7, which have been made. The lab (`lab.html`) is now the reference: new
art is built to match it and is added to it before it is added to the game. Nothing has gone
into the game yet; section 18 is the order in which it does. Where a number in this document
differs from the lab, the lab is right (17.6 and 17.7 list the known differences).

This document is written to be worked from by a model or a person who was not in the
conversation that produced it. It says what the game looks like today, what it should look
like, how every person, vehicle, prop, effect and animation in the first art pass is built,
and how to tell when each is done. Where it gives a number, use that number in the lab first.
Where a choice is still open, section 19 lists it.

Contents

1. The look in one page
2. What the player actually sees
3. Review of the art in the game today
4. Shape rules
5. Colour rules
6. People: how they are built
7. People: animation
8. Vehicles: how they are built
9. Vehicles: movement and damage
10. Effects
11. Streets, buildings and districts
12. Props, trees and water
13. Light and time of day
14. Markers, pickups and the interface
15. How it is made in code
16. Budgets
17. The style lab and the approval step
18. The first art pass: scope, order and what "done" means
19. Open decisions for the owner
20. Rules for anyone changing the look later

---

## 1. The look in one page

**Stylised and alive, not realistic.** Salt City is a toy city seen from above: chunky, faceted,
brightly coloured, and always moving. The aim is one clear step up from today's boxes, not
three. The step is spent on outline, colour blocks and movement, never on surface detail.

Why not realism:

- **Reading the screen.** The game is played from 13 to 30 blocks up. Realistic detail turns
  to noise at that distance, and noise hides the things a player must see in a quarter of a
  second: who is a player, which way they face, what they hold, what is about to hit them.
- **The instant start.** The game opens from a link and is playable in seconds. Today the
  script is about 246 KB compressed and a city map is between 0.3 and 1.6 MB before
  compression. There are no image, model or sound files at all. Realistic art would multiply
  that many times over.
- **Phones.** A mid-range phone has to hold its frame rate on the busiest map.
- **Cost that never ends.** There are 36 vehicles and 23 kinds of people. Every one would need
  redoing at the higher standard, and every new one after that.
- **The physics is a toy.** A boxy car sliding sideways through a bin reads as fun. The same
  motion on a realistic car reads as a bug.

The five things the art must do, in order of importance:

1. **Players stand out** from the crowd, and their team or colour is known at once.
2. **Facing and intent are visible**: which way someone is looking, whether they are armed,
   reloading, down, or about to throw.
3. **Vehicle kinds are told apart at a glance**, at speed, from their roofs.
4. **The ground is legible**: road, pavement, plaza, water, and what can be driven through
   or stood on.
5. **The city feels alive**: things lean, bounce, spark, smoke and settle.

What is deliberately left out: image textures (flat colour, or small patterns drawn in code);
realistic lighting and reflections; smooth curved surfaces (faceted is the style); faces,
fingers, door handles, tyre treads; interiors.

---

## 2. What the player actually sees

Everything below follows from the camera, so these facts come first. They are read from
`src/render/renderer.ts` and measured on a running game.

**The camera.** Field of view 40 degrees. It sits behind the player, tilted 0.7 radians (40
degrees) away from straight down, and swings up towards top-down (as far as 0.14 radians) when
a building is in the way. Its height is 12.8 blocks on foot, 14.7 in a stopped car, rising to
25.6 at top speed and 32.6 in a helicopter. On a short phone screen it comes 20% closer.

**One block is about 2.4 metres.** A person is 0.78 blocks tall. A sedan is 1.75 long, 0.82
wide and 0.64 high including its wheels.

**Sizes on screen:**

| Situation | Pixels per block | A person | A sedan |
|---|---|---|---|
| Desktop window 900 high, on foot | about 85 | about 55 tall | 110 to 150 long |
| Desktop, driving at top speed | about 42 | about 27 | 55 to 75 |
| Phone in landscape, 390 high, on foot | about 45 | about 28 | 60 to 80 |
| Phone, driving at top speed | about 23 | about 15 | 30 to 40 |

(A car looks shorter when it points away from the camera than when it lies across the screen.)

**The smallest thing worth modelling.** Three pixels on a phone on foot is 0.07 blocks. So:

- Nothing smaller than **0.04 blocks** is modelled at all.
- Nothing smaller than **0.07 blocks** may carry meaning. If a player needs to notice it, it is
  at least that big in two directions and differs clearly in brightness from what is behind it.
- A vehicle must be recognisable at **40 pixels long**. At that size only its outline, its
  roof colour and one roof feature survive.

**Top first.** At 40 degrees from vertical, roughly 60% of what is seen of any object is its
top. Heads and shoulders matter more than legs. Roofs and bonnets matter more than doors. A
building is mostly its roof and one or two walls. Design the top of everything first, then the
side that faces the camera, and spend nothing on what is underneath.

**It turns.** The camera eases round behind the direction of travel, so every object is seen
from every side. Nothing can have a "back" that is left unfinished.

---

## 3. Review of the art in the game today

Looked at on 2026-12-18 on Saltmarsh, and read in `src/render/` (`models.ts`, `renderer.ts`,
`particles.ts`, `worldmesh.ts`, `deco.ts`).

### What is already right and must be kept

- **The colour of the city.** Flat, saturated building colours (18 of them), dark roads, pale
  pavements, soft sun shadows. It already reads as a toy city and not as a grey one.
- **The player's ring.** A coloured ring on the ground under every player. It is the single
  most useful marker in the game.
- **Roof parapets.** A pale rim round each roof makes buildings read as solid blocks.
- **Roof features on special vehicles.** The ice-cream van's cone, the news van's dish, the
  ambulance's cross and the fire engine's ladder all work from above. This is the right idea
  and section 8 extends it to every vehicle.
- **People are dressed as who they are.** Hard hats, sun hats, a case, a camera, a towel.
  23 kinds from six boxes each.
- **Soft things already exist in outline.** Skid marks, scorch marks, damage smoke, siren
  lights, a door that swings, a rotor that turns, a boat that rocks, a bike rider who leans.
- **The cutaway.** Roofs dissolve over the player, and a silhouette shows through walls.
- **No two faces share a plane.** `zcheck.ts` proves it for every model. Flicker is absent.

### What is weak, in order of how much it costs the game

1. **People barely move.** Two leg boxes slide back and forth. There are no arms. A roll
   spins the whole body like a wheel. Knocked down and dead are both "rotate the body 90
   degrees". Aiming, firing, reloading, throwing, climbing, swimming and getting into a car
   have no pose of their own. This is where the game looks most like a placeholder.
2. **Facing is hard to read.** A person from above is a skin-coloured square on a shirt-coloured
   rectangle. Only the gun, when there is one, shows which way they face.
3. **Every ordinary car looks the same from above.** The cabin block is dark glass on all
   sides and on top, so every roof is the same near-black, whatever the car's colour.
   Compact, sedan, taxi, sports, muscle and police car differ mostly in length by a few
   percent. The bonnet, roof and boot are one height.
4. **Wheels are boxes tucked under the body.** They do not turn or steer and are barely
   visible from above.
5. **Effects are flat coloured squares.** Smoke, fire, sparks and blood are all the same
   square, differing only in colour and size. An explosion is 22 orange squares.
6. **Props are one box with a second box on top.** A lamp post is a stick with a slab. They
   do the job but nothing about them says "this breaks" or "this stops a car".
7. **Streets are flat colour.** There are lane lines, stop lines and centre lines, but no
   crossings, kerb edge, covers, stains or patches. Large areas of pavement are blank.
8. **Buildings are blank above the first idea.** One window pattern for every building, no
   doors, no ground floor, nothing on the roofs.
9. **One time of day.** Always noon. Headlights and sirens never light anything.
10. **A wreck is the same car painted black.**

The order of work in section 18 follows this list.

---

## 4. Shape rules

These hold for everything: people, vehicles, props, buildings, effects.

1. **Faceted.** Flat faces and hard edges. A "round" thing has 6 or 8 sides (wheels, barrels,
   bollards, lamp heads, tree tops). Never more than 8. Never smooth shading.
2. **Three kinds of piece do nearly all the work:** a box; a tapered box (a box whose top is
   narrower or wider than its base); and a short prism of 6 or 8 sides. A wedge (a box with
   one sloping face) is the fourth, for windscreens and roofs. Anything that cannot be said
   in those is probably too fine.
3. **Chunky.** Proportions are exaggerated towards the top, because the top is what is seen.
   Heads are large (a person is about four heads tall). Car cabins are tall. Lamp heads,
   signs and hydrant caps are oversized.
4. **Taper, don't bevel.** A tapered cabin, a tapered torso, a lamp post that narrows. Taper
   gives a readable outline from above for no extra triangles. Bevelled edges cost
   triangles and cannot be seen.
5. **One outline, one idea.** Each kind of thing has one feature that names it, placed where
   the camera sees it: on top. The taxi's sign, the hydrant's caps, the builder's hard hat.
6. **Things stand on the ground.** Everything that touches the ground touches it visibly,
   with a shadow or a dark base. Nothing floats.
7. **No two faces in one plane.** Trim stands at least 0.02 blocks proud of what it is on.
   `window.__game.zcheck()` must return an empty list after any change to a model.
8. **Sizes come from the simulation.** A model fits the collision size the simulation uses
   (`CARS[type].len/wid/hgt`, `PROPS[type].box` and `r`, a person's radius). The art never
   makes a thing look bigger or smaller than it collides.

---

## 5. Colour rules

### 5.1 Brightness layers

The screen is read by brightness before colour. Three layers, kept apart:

| Layer | What | Brightness |
|---|---|---|
| Ground | Roads, pavements, plazas, grass, water | Dark to middle, low saturation. Roads the darkest thing on screen. |
| City | Buildings, props, parked and passing traffic | Middle. Saturated but not glowing. |
| Actors | Players, shots, explosions, pickups, markers | The brightest and most saturated things on screen. |

A pedestrian belongs to the city layer, a player to the actor layer. If a new building colour
or prop competes with a player's shirt, the building colour is wrong.

### 5.2 Reserved colours

These mean one thing each and are not used for decoration anywhere near the size at which
they could be confused.

| Colour | Hex | Means |
|---|---|---|
| Signal orange | `#ff6a2b` | The interface accent. In the world: nothing but pickups' halo. |
| Team gold | `#ffd23f` family | Gold team players, their zones and marks. |
| Team blue | `#3ec1d3` family | Blue team players, their zones and marks. |
| Player colours | `#ffd23f #ff5e5b #3ec1d3 #7bd389 #c77dff #ff9f1c #f8f9fa` | One per player outside team modes. |
| Lock red to green | hue by health | The target bracket only. |
| Emergency red and blue | `#ff2222`, `#2255ff` | Sirens only. |
| Hazard yellow and black | `#f1c40f`, `#111111` | Things that explode or must not be touched: fuel barrels, tanker stripe. |
| Muzzle yellow | `#ffe08a` | Shots, tracers, flashes. |
| Fire | `#ffc247 #ff8a1f #ff5a1a` | Fire and explosions only. |
| Throw path green and red | `#7be36b`, `#ff4a3d` | The throw path only. |

### 5.3 The world palette (as it is, kept)

- **Ground:** road `#3b3d42`, parking `#4a4c52`, pavement `#8f9296`, alley `#6d6a66`, plaza
  `#b5ab98`, cobble `#8b7d6b`, grass `#4f8a3c`, sand `#cdbb8a`, dirt `#6b5a45`, water
  `#1f5f8b`, pool `#3f8fb5`.
- **Buildings:** the 18 wall colours in `BUILDING` (`src/render/worldmesh.ts`), from brick and
  stone tones to the pastels used on the beach. Roof tops are the wall colour darkened to 62%.
- **Road paint:** white `#d8d8d8`, centre yellow `#d8b400`.
- **Glass:** dark `#1b2733` on vehicles, pale `#9fd3e6` for panes in the world.
- **Rubber and iron:** `#111111`, `#2b2b2b`, `#3a3f45`.

### 5.4 New colour rules

- **Skin:** six tones, picked per person from the seed: `#f1c9a5 #e8b796 #d19a73 #b07a52
  #8a5a3a #5e3d28`. (Today everybody is `#e8b796` unless the simulation says otherwise.)
- **Hair:** six tones: `#1c1a18 #3a2a1c #6b4a2b #a8793d #c9c2b5 #8f2f1f`. Old-timers use the
  grey.
- **Shoes:** always dark, `#1c1c1c` or `#3a2a1c`.
- **A person has at most five colours:** skin, hair, top, legs, and one accent (hat or item).
- **A vehicle has at most four:** paint, glass, dark trim (bumpers, tyres, grille), and one
  accent (a stripe, a sign, a band). Lights are extra.
- **Shade by plane, not by texture.** A second, slightly darker tone of the same colour may be
  used for a lower or recessed part (the sill under a car's doors, a building's ground
  floor). Never a pattern of noise or grain.
- **Wear is a colour change, not a texture.** Damaged is darker and greyer. Burnt is
  `#1c1c1c` with `#3a2f2a` highlights.

---

## 6. People: how they are built

### 6.1 Proportions

All sizes in blocks. X is forward, Y is up, Z is to the person's left. Today's figure is 0.76
tall to the top of the head with a 0.20 by 0.34 torso; the new one keeps that outline exactly,
so nothing about collision, doors or cover changes.

| Part | Size (forward, up, across) | Where | Colour | Notes |
|---|---|---|---|---|
| Hips | 0.16 × 0.10 × 0.28 | 0.26 to 0.36 up | Legs colour | The root everything hangs from. |
| Chest | 0.20 × 0.22 × 0.34 at the shoulders, tapering to 0.30 across at the waist | 0.34 to 0.56 | Top colour | The widest thing seen from above. |
| Head | 0.19 × 0.19 × 0.19 | 0.57 to 0.76 | Skin | Set 0.01 forward of the chest. |
| Hair | 0.20 × 0.07 × 0.20 on top, and a 0.05 slab down the back of the head | top at 0.78 | Hair | Covers the top and back. The front third of the head top and the face stay skin: this is what shows facing. |
| Upper arm ×2 | 0.08 × 0.15 × 0.08 | Shoulder joint at 0.53 up, 0.20 out | Top colour (or skin for short sleeves) | |
| Forearm ×2 | 0.07 × 0.15 × 0.07, the last 0.05 is the hand | Elbow joint | Top or skin; hand always skin | The hand is part of the forearm piece, not a separate one. |
| Thigh ×2 | 0.11 × 0.14 × 0.11 | Hip joint at 0.30 up, 0.075 out | Legs colour | |
| Shin ×2 | 0.10 × 0.13 × 0.10 | Knee joint | Legs colour (or skin for shorts) | |
| Foot ×2 | 0.16 × 0.05 × 0.10 | Under the shin, 0.04 forward of it | Shoe | Points forward: the second cue for facing. |

That is 15 pieces and about 180 triangles, plus up to four more pieces for a hat and a carried
item: about 230 triangles at most.

There is no neck, no face, no fingers, no belt, no buttons. Shoulders are the top corners of
the chest; the arms hang from them with a 0.01 gap so the joint never shares a plane.

### 6.2 Reading a person from above

From the play camera a standing person shows, from most visible to least: hair and the skin
of the forehead; the shoulders and top of the chest; the arms and whatever they hold; the
front of the legs; the feet. The design puts a signal in each:

- **Hair and forehead:** which way they face.
- **Hat:** what kind of person they are.
- **Shoulders and arms:** whose they are (player colour) and what they are doing (the pose).
- **Hands:** what they hold.
- **Feet:** which way they are moving, which is not always the way they face.

### 6.3 Players

- Top colour is the player's colour, on chest and both arms. In team modes it is the team's.
- Legs `#22252b`, shoes `#1c1c1c`.
- **No vest.** A dark panel front and back was tried and dropped by the owner on 2026-12-20:
  a player wears their colour whole. (Tactical officers keep theirs.) Open decision 3 is settled.
- The **ring** on the ground stays exactly as it is.
- The **through-wall silhouette** stays, and is made from the new body's outline.
- The local player and others are built the same. The local player differs only by the
  silhouette and by being at the centre of the screen.

### 6.4 Police

- Beat officer: shirt `#1f4fd8`, legs `#141a24`, peaked cap `#16306e` with a dark brim.
- Armed response ("swat" in the code): all `#0d0f12` with a helmet, and a pale band across
  the shoulders so they are not a black blob at night.
- Always carry a visible sidearm.

### 6.5 The 23 kinds of people

Built from the same body. Each has the hat and item it has today (`src/sim/data/people.ts`),
remade as proper small shapes instead of slabs:

| Hat | Shape |
|---|---|
| Cap | A low 6-sided crown with a flat peak 0.10 forward. |
| Hard hat | A rounded (6-sided, tapered) crown with a brim all round, 0.30 across. |
| Sun hat | A wide flat brim 0.38 across with a low crown. The widest hat: reads as a disc. |
| Helmet | A taller tapered crown covering the hair, no brim. |
| Officer | A flat-topped crown wider than the head with a dark peak. |
| Headband | A thin band round the head over the hair. |

| Item | Shape and where |
|---|---|
| Case | A flat box in the right hand, swinging with the arm. |
| Pack | A box on the back, 0.10 deep, visible from above behind the shoulders. |
| Camera | A small dark box on the chest; raised to the face when gawking. |
| Tools | A red box in the right hand. |
| Board | A long flat board under the left arm. |
| Bag | A pale bag in the right hand (red for a paramedic). |
| Clipboard | A pale flat board held against the chest. |

Details by kind that are kept: the skater's board under their feet; the priest's white
collar; the reflective band on firefighters and paramedics; the doctor's white coat hem; the
lifeguard's red shorts; the security guard's badge; the beach towel.

Sleeves and legs by kind, which is new: beachgoers, lifeguards, joggers, skaters and tourists
have skin-coloured forearms and shins (short sleeves and shorts). Everybody else is covered.

### 6.6 What they hold

Every weapon has its own outline, sized up so it reads. Held in the right hand unless noted.

| Weapon | Shape | Length | Held |
|---|---|---|---|
| Pistol | An L of two boxes | 0.16 | One hand forward, other arm bent at the side |
| SMG | A box with a stub magazine below and a short barrel | 0.26 | Both hands, at chest height |
| Shotgun | A long thin box with a thicker stock | 0.40 | Both hands |
| Rocket launcher | A thick 6-sided tube, flared at the back | 0.46 | On the right shoulder, sticking out behind |
| Flamer | A short gun on a hose to a tank on the back | 0.30 | Both hands, low at the hip; the tank shows from above |
| Molotov | A small bottle with a pale rag | 0.10 | Right hand, held low; raised behind the head when about to throw |
| Grenade | A dark green 6-sided lump | 0.08 | The same |
| Electro gun | A box with two prongs and a pale blue tip | 0.28 | Both hands |

Guns are dark (`#111111`) with one lighter part so their shape reads against dark clothes.
Pedestrians who are armed show the weapon only when fighting, as now.

### 6.7 Simplified versions

- **Far (more than 22 blocks from the camera's focus) or quality setting 0:** today's six
  boxes plus hair, about 80 triangles, with the walk reduced to the leg swing.
- **In a vehicle:** the figure in an open car, on a bike or in a boat is head, chest and two
  arms only, as now, remade from the new pieces.

---

## 7. People: animation

This is the first priority of the whole art pass.

### 7.1 How it works

- **Made in code, not from files.** A pose is a set of joint angles for the 15 pieces. Every
  frame the renderer works out which poses apply, blends them, and places the pieces.
  There are no animation files, no skeleton and no skinning.
- **Driven only by what the simulation already says.** The renderer reads the character's
  state (listed with each animation below) and the frame's events. The simulation is not
  changed for the sake of animation, so determinism, the tests and online play are
  untouched. An animation must look right for a remote player whose state arrives 7 ticks
  late and interpolated; nothing may depend on having seen the start of an action.
- **Cycles follow distance, not time.** The walk phase (`c.walk`) advances with distance
  moved, so feet never slide. One full stride is 0.70 blocks walking and 1.05 sprinting.
- **Blends are short.** 0.08 to 0.12 seconds between poses. Actions that are gameplay
  (roll, tackle, knock-down) start on the frame they start in the simulation, with no
  wind-up, because the simulation has already moved the body.
- **Upper and lower body are separate.** The legs follow the direction of movement. The
  chest, arms and head follow the aim (`c.h`). This is the look of a twin-stick shooter and
  the most important single thing to get right.
- **Layers, in order:** legs (movement), body (posture), arms (weapon), then one-shot
  additions on top (recoil, flinch).

Priority marks: **P1** is in the lab and in the first pass. **P2** follows in the same pass
if P1 is approved. **P3** is later.

### 7.2 Movement

| Animation | Driven by | What happens | Pri |
|---|---|---|---|
| Idle | speed under 0.2, not swimming or down | Chest rises and falls 1.5% every 4 seconds. Weight shifts to one leg every 5 to 9 seconds (hips 0.01 sideways, one knee bends 8 degrees). Arms hang with a 2 degree sway. With a gun: the aim pose (7.3). | P1 |
| Walk | speed 0.2 to 2.2 | Thigh swings 28 degrees forward and back. Knee bends up to 35 degrees on the back swing. Arms swing 18 degrees opposite the legs, elbows 10 degrees. Body bobs 0.012 twice per stride and twists 4 degrees. | P1 |
| Run | speed 2.2 to 3.6 (the run speed is 3.2) | Thigh 45 degrees, knee to 70. Elbows bent 80 degrees, arms pump 40. Body leans 8 degrees forward and bobs 0.03. | P1 |
| Sprint | `sprinting` | Lean 16 degrees. Arms pump 55. Head down 5. Stride 1.05 blocks. | P1 |
| Winded | `winded` | Run cycle at the lower speed, shoulders heaving 3% twice a second, head down 10 degrees, arms loose. | P2 |
| Legs under an aim | velocity direction differs from `h` | Hips and legs turn to face the direction of movement, up to 90 degrees from the aim. Beyond 90 the legs face the opposite way and the cycle plays backwards (a back-pedal), with a shorter stride (0.55). The chest stays on the aim. The turn of the hips is eased over 0.1 seconds. | P1 |
| Start and stop | change in speed | The body leans 6 degrees into an acceleration and 4 degrees back on a stop, for 0.12 seconds. | P2 |
| Jump | leaves the ground with upward speed | Knees tuck 30 degrees, arms out 25 degrees to the sides. | P1 |
| Fall | off the ground, moving down faster than 3 blocks a second | Arms rise to 60 degrees, legs trail 15 degrees behind, body tilts 10 degrees forward. | P2 |
| Land | touches down | Squash: hips drop 0.05 and knees bend 40 degrees for 0.12 seconds, then rise. After a fall that stuns (`stunT` set by a fall): down on one knee and one hand for the stun. | P1 |
| Roll | `rollT` above 0 (0.35 seconds) | Tuck: knees to chest, head down, arms round the shins. One full forward turn about the side-to-side axis, travelling along `rollA`. Body centre at 0.18 up. The last 0.06 seconds unfold into a crouch, which blends to the run. Today the stiff body spins like a wheel; the tuck is the whole difference. | P1 |
| Ladder | `climb` is 1 or -1 | Faces the ladder, 0.10 off it. Hands and feet alternate, a step of 0.12 three times a second, reversed going down. | P2 |
| Swim | `drownT` above 0 | In the water to the shoulders (0.42 down, bobbing 0.03). Moving: arms sweep forward and round 1.2 times a second, a ripple ring every stroke. Still: arms scull at the sides. In the last 2 of the 8 seconds before drowning: arms thrash twice as fast and the head tips back. | P1 |
| Climb out of water | `mantleT` above 0 (0.7 seconds) | Hands on the bank, push up to the waist, one knee over, stand. The body rises with the climb as now. | P2 |
| Riding on a car roof | `onCar` set | Knees bent 20 degrees, arms out 15, leaning against the car's acceleration. | P3 |

### 7.3 Weapons

| Animation | Driven by | What happens | Pri |
|---|---|---|---|
| Aim pose | weapon in hand | One pose per weapon, from 6.6. The head turns to the aim. With a locked target the gun points at it. | P1 |
| Fire | a `shot` event from this character, or `cd` jumping up | The gun and hands kick back along the aim: pistol 0.03, SMG 0.02 per round, shotgun 0.07 with the chest rocking back 6 degrees, rocket 0.08 with a half step back. Out in 0.03 seconds, back in 0.09 (shotgun and rocket 0.18). | P1 |
| Reload | `reloadT` above 0 | The gun tips down 35 degrees. The left hand goes to the gun, down to the hip, and back to the gun, at a quarter, six tenths and nine tenths of the reload time (0.9 seconds pistol, 1.3 SMG, 1.5 shotgun). The gun comes back up in the last tenth. Readable from above as "arms in, head down". | P1 |
| Change weapon | `wp` changes | Both hands dip to the hip for 0.12 seconds and come up with the new shape. | P2 |
| Ready to throw | a thrown weapon in hand and the throw path showing | The right arm cocked back behind the head, the left arm pointing along the throw. | P1 |
| Throw | a `shot` event with a thrown weapon | The arm whips over in 0.08 seconds and follows through down across the body for 0.2. | P1 |
| Flamer and electro | firing held | No kick. A steady lean of 5 degrees into the stream, the gun shaking 0.01. | P2 |
| Tackle | a sprinting player causes another's `stunT` to start on contact | The tackler's shoulder drops and the body dives 30 degrees forward for 0.2 seconds, then recovers into the run. | P2 |

### 7.4 Being hurt

| Animation | Driven by | What happens | Pri |
|---|---|---|---|
| Flinch | a `hit` event on this character | The chest snaps 10 degrees away from the shot for 0.1 seconds. The whole figure flashes white for 60 milliseconds. | P1 |
| Knocked down | `stunT` above 0 | Thrown off their feet in the direction they were pushed (from their velocity when it began): down in 0.2 seconds, on their back or front, arms and legs loose and not symmetrical. In the last 0.4 seconds of the stun they roll to hands and knees and stand. | P1 |
| Death | `dead` | Falls in the direction of the last blow in 0.3 seconds. One of three resting poses chosen by the character's id: on the back with arms out, on the front with one arm under, on the side with knees drawn up. Settles 0.02 into a small bounce. Killed by a car: flung first, tumbling, then the pose. Killed by fire: the burning run for half a second, then down. In water: sinks. | P1 |
| Body fades | long after death | In the last 2 seconds before the body is removed it sinks 0.1 and fades out, instead of vanishing. | P2 |
| On fire | `burnT` above 0 | The run with both arms flailing overhead, direction changing. | P2 |
| Arrested | `arrestT` above 0 | Face down, hands behind the head, feet apart. The officer stands over them in the pistol pose pointing down. | P2 |
| Invulnerable, invisible | `invulnT`, `invisT` | The blink used now is kept. | kept |

### 7.5 Cars

| Animation | Driven by | What happens | Pri |
|---|---|---|---|
| Walk to the door | `door` is 1 | The normal walk. | kept |
| Open the door | `door` is 2 | Stops side-on, the near arm reaches out to the door as it swings. | P2 |
| Drag the driver out | `door` is 3 | The puller plants both feet and hauls back with both arms. The driver comes out sideways and lands in the knocked-down pose beside the car. | P2 |
| Get in | `door` is 4 | Turns, ducks the head, steps in with the near leg, and sinks into the seat as now. | P2 |
| Get out | `door` is 5 | The reverse. Bailing out of a moving car ends in the roll. | P2 |
| Driving an open car, a bike or a boat | the vehicle's `driver` | Head, chest and arms, hands on the wheel or bars. The lean into turns that bike riders have now is kept and given to open cars at half strength. A bike rider puts a foot down when stopped. | P2 |

### 7.6 The people of the city

Their states come from `c.ai` (see `docs/archive/CITY_LIFE.md`).

| Animation | Driven by | What happens | Pri |
|---|---|---|---|
| Stroll, hurry, jog | pace | The walk and run at their own pace: an old-timer's short stride (0.5) with a slight stoop; an office worker's brisk straight-backed walk; a jogger's steady run. | P1 for the three in the lab |
| Stand at a post | `mode` is `post` | Idle, with a look round (head turns up to 25 degrees) every 3 to 6 seconds. Builders and mechanics bend to their work now and then. | P2 |
| Sit | `sit` | On a bench or a towel: thighs forward, shins down (or legs out flat on a towel), hands on knees. | P2 |
| Cower | `mode` is `cower` | Crouched to 60% height, arms over the head, shaking 0.01. | P1 |
| Flee | `mode` is `flee` | The sprint with arms up and elbows out, head turning to look back. | P1 |
| Gawk | temper `gawk` | Stands facing the trouble, camera or phone raised to the face. | P2 |
| Report | temper `report` | A hand at the ear, backing away slowly. | P2 |
| Help | `kneel` | On one knee beside somebody hurt, arms working. | P2 |
| Fight, guard | `mode` is `fight` | The pistol pose. Guards rest a hand at the hip until then. | P1 |
| Skate | Skater | One foot on the board, the other pushing every second stride. | P3 |

### 7.7 What to check before building

The renderer may not have everything listed above in a convenient form. Check each of these
in the code before relying on it, and prefer deriving from what exists over adding a field:

- The direction of a hit, for the flinch and the fall (derive from the `hit` event's position
  against the character's, or from the character's velocity on the next tick).
- The moment of a tackle, for the tackler's dive (derive from `tackleCd` jumping to 1.5).
- Whether a `shot` event names the character who fired for bots, police and pedestrians, or
  only for players (it carries `seat` and `n` for players' bullets; otherwise use the nearest
  armed character to the event, or `cd`).
- How a remote player's `walk` phase arrives online (commit `10a6d05` dealt with legs keeping
  their stride; the new cycle must use the same value).

If something genuinely cannot be derived, the fix is a field the simulation already computes
being added to what is sent, with its own test, in its own commit. Not a guess in the renderer.

---

## 8. Vehicles: how they are built

### 8.1 The parts of a car

Every ordinary car is built from the same parts, so the differences between kinds are
proportions, not extra detail. Sizes are fractions of the car's own length L, width W and
height H from `src/sim/data/vehicles.ts`. The wheels' radius is 0.14 blocks.

| Part | Shape | Colour | Rule |
|---|---|---|---|
| Lower body | A box, L × 0.5H × W, with the sill (lowest 0.06) a darker tone | Paint | Sits on the wheels, 0.10 clear of the ground. |
| Bonnet | A box or wedge on the front part of the lower body, its top 0.04 to 0.10 lower than the cabin's base line | Paint | Its length is what most tells kinds apart. |
| Boot | The same at the back | Paint | Absent on a hatchback, a van, a pickup. |
| Cabin | A tapered box: its roof is 12% narrower and 20 to 35% shorter than its base | Glass | The slope of its front face is the windscreen. |
| Roof | A plate on the cabin, 0.03 thick, the size of the cabin's top | **Paint** | The single most important change. Today the roof is glass-coloured and every car is black from above. |
| Pillars | Four posts, 0.05 square, at the cabin's corners, from the body to the roof | Paint | They frame the glass. From above they are barely seen; from the side they make it a car. |
| Bumpers | A strip across the front and back, 0.04 proud, 0.08 high | Dark trim | |
| Wheels | 8-sided, radius 0.14, width 0.12, with a paler 6-sided hub disc on the outer face | `#111111`, hub `#8d99a6` | They stand **0.04 out** from the body side so that four dark nubs show from above. |
| Wheel arches | No cut. A dark patch on the body side over each wheel, 0.02 proud | Dark trim | Cutting arches costs triangles for nothing. |
| Headlights | Two boxes, 0.05 × 0.08 × 0.16, on the front corners | `#fff3c4`, unlit | Wrap 0.03 on to the top of the bonnet so they are seen from above. |
| Tail lights | Two the same at the back | `#c0392b`, unlit | Wrap on to the top of the boot or the roof's back edge. |
| Door | One panel each side that swings, as now | Paint | The line of the door is not drawn. |

A sedan built this way is about 30 pieces and 350 triangles.

### 8.2 The outline of each kind

"Roof mark" is the one feature that names the vehicle from above at 40 pixels.

| # | Vehicle | Outline | Roof mark | Accent |
|---|---|---|---|---|
| 0 | Compact | Short bonnet, tall cabin right to the back, no boot | A short, nearly square roof | |
| 1 | Sedan | Bonnet, cabin, boot in thirds | A plain roof | |
| 2 | Taxi | Sedan | A white lit sign across the roof | A checker band along each side: black squares on the yellow |
| 3 | Sports | Long low bonnet, small cabin set far back, a short tail with a spoiler | A small roof and the spoiler bar | A stripe down the middle, bonnet to tail |
| 4 | Muscle | Long bonnet with a raised scoop, short boot, wide | The scoop, and two wide stripes over bonnet and roof | |
| 5 | Pickup | Bonnet, a short cabin, an open bed with low sides | The dark open bed | Something in the bed on one in three: a crate, a barrel |
| 6 | Van | A stub of a bonnet, one tall box to the back | A long plain roof with two ribs across it | |
| 7 | Bus | A long box, flat front | A long roof with two pale hatches and a row of windows down each side | A band in a second colour along the sides |
| 8 | Truck | A cab, then a separate load box taller than the cab | The gap between cab and box | |
| 9 | Police car | Sedan | The red and blue light bar across the roof | White doors on a dark body, and a white number on the roof |
| 10 | Armed response van | Van, taller, slab-sided | Light bar, and a roof hatch | A white band |
| 11 | Tank | A wide hull on tracks, a turret and a long gun | The turret | |
| 12 | Motorbike | Two wheels, a tank, a seat, bars | The rider | |
| 13 | Bicycle | Two thin wheels and a frame | The rider | |
| 14 | Helicopter | A pod, a tail boom, skids, the rotor disc | The turning rotor | |
| 15 | SUV | A high body, the cabin reaching the back, tall | A roof rack: two rails and three bars | |
| 16 | Convertible | Sedan with no roof | **No roof**: the seats and the driver | A folded hood behind the seats |
| 17 | Lowrider | Long, very low, a small cabin | A chrome strip all round, and a roof in a second colour | |
| 18 | Limousine | A sedan stretched, six windows a side | A very long roof with a dark sunroof | |
| 19 | Scooter | A small bike with a step-through and a front shield | The rider | Pastel paint |
| 20 | Box truck | Cab and a big square box | The white box top with a coloured band | |
| 21 | Tanker | Cab and a long 8-sided tank | The round tank with three hatches | The hazard stripe |
| 22 | Garbage truck | Cab, a tall body, a hopper at the back | The hopper's dark mouth | |
| 23 | School bus | A bus with a bonnet | A yellow roof with a black stripe along each side | |
| 24 | Ice-cream van | Van | The cone and scoop | A pink band, and a serving hatch on one side |
| 25 | News van | Van | The dish on its mast | |
| 26 | Armoured van | A slab-sided box with slit windows | A plain grey roof with a hatch | A green band |
| 27 | Ambulance | Van with a square back | A red cross and the light bar | A red band |
| 28 | Fire engine | Cab, a long body, a ladder on top | The ladder and the water gun | A yellow stripe |
| 29 | Gun truck | Pickup | The gun on its post in the bed | |
| 30 | Tow truck | Cab and a flat back with a boom | The boom and an amber light | |
| 31 | Forklift | A tiny open cab under a cage, a mast and forks | The cage and the driver | |
| 32 | Golf cart | Two seats under a canopy on posts | The pale canopy | |
| 33 | Police bike | Motorbike | The rider, and a blue light on a stalk | White panels |
| 34 | Speedboat | A pointed hull, a windscreen, an outboard | The pale deck and the driver | |
| 35 | Dinghy | A short blunt hull with a tube rim | The rim | |

The eighteen special bodies in `Models.makeBody` already have the right roof marks; they are
rebuilt on the new parts and keep them.

### 8.3 Paint

- The car's colour (`car.color`) goes on lower body, bonnet, boot, roof, pillars and door.
- Two-tone kinds (taxi band, police doors, lowrider roof, bus band) use fixed second colours.
- A respray still changes the whole car.
- Parked and passing cars sit in the city layer of section 5.1: their paint is the table of
  colours they have now, which is already slightly muted. Leave it.

### 8.4 Simplified versions

- **Far (more than 30 blocks) or quality 0:** lower body, cabin, roof plate, four wheel nubs
  and the roof mark. About 120 triangles. No pillars, bumpers, hubs or arches.
- The switch between versions must not pop: both have the same outline and colours.

---

## 9. Vehicles: movement and damage

Everything here is drawn only. The simulation's car (position, heading, pitch, roll, speed)
is not changed.

### 9.1 Movement

| What | Driven by | What happens |
|---|---|---|
| Wheels roll | speed along the car's heading | They turn at speed ÷ radius. In a skid with the handbrake on, the back wheels are locked still. |
| Front wheels steer | `car.steer` | They turn up to 28 degrees, eased over 0.08 seconds. |
| Body leans in a turn | sideways acceleration (from the change in velocity) | Up to 4 degrees of roll away from the turn, on top of the simulation's roll. The wheels stay flat on the road. |
| Body dips | forward acceleration | Nose down up to 3 degrees under braking, up 2 degrees under power. Muscle cars and lowriders 1.5 times as much. |
| Bounce | landing after `airT` | The body drops 0.05 on its wheels and comes back with one overshoot, 0.3 seconds. |
| Idle | engine on, stopped | The body shakes 0.004 at 12 times a second. A bus and a truck 0.006. |
| Knock | a `crash` event | The body squashes 6% along the line of the blow for 0.1 seconds and springs back. |
| Doors | `car.door`, `car.doorSide` | As now. The far door also opens when a passenger gets in. |
| Sirens | `car.siren` | The bar alternates red and blue 6 times a second as now, and at dusk and night throws a matching patch of colour on the ground (9.3). |
| Rotors | `car.rotor` | As now. At full speed the two blades are replaced by a faint disc, so it does not strobe. |
| Bikes | turn rate | The lean that exists is kept. The front wheel and bars turn with `steer`. |
| Boats | `wet` | The rocking and wake that exist are kept. The bow lifts up to 5 degrees with speed. |
| Turrets, the dish, the ladder gun | as now | Kept. The news dish turns slowly when parked. |

### 9.2 Lights

| Light | When | Look |
|---|---|---|
| Headlights | On whenever the car is being driven at dusk or night; unlit by day | Lit: `#fff3c4` and glowing. |
| Tail lights | The same | Dim red `#7a1f1f` unlit, `#c0392b` lit. |
| Brake lights | Braking, or the handbrake | The tail lights go bright `#ff3b30` and half as big again. By day too. |
| Reversing | Moving backwards under power | One white light at the back. |
| Taxi sign | Driven | Lit white. |

### 9.3 Light on the ground

No real lamps are added (they are costly on a phone). Light on the ground is a pale shape
drawn on the road with additive blending:

- **Headlights:** a long soft fan in front of the car, 4 blocks long, at dusk and night.
- **Sirens:** a red and a blue patch either side, alternating with the bar.
- **Explosions and muzzle flashes:** a round patch for the length of the flash.

One real point light already exists for big explosions and is kept.

### 9.4 Damage

Four stages, from `car.hp` against the kind's full health.

| Stage | When | Look |
|---|---|---|
| Sound | above 60% | Clean. |
| Dented | 60% to 30% | Two or three body pieces (chosen from the car's id) go one tone darker and sit 0.02 out of line. One headlight is dark. The bonnet is raised 4 degrees. |
| Failing | 30% to 0 | Add: grey smoke from the bonnet below 40% (as now), black smoke and small flames below 20%. The bonnet stands open 25 degrees. Glass goes from dark to a pale cracked grey `#7d8a99`. One bumper hangs at an angle. |
| Wreck | `dead` | Everything `#1c1c1c` with `#3a2f2a` on the top faces. The roof is crushed 15% lower. The wheels splay outwards 15 degrees and one is missing. Doors are gone. Fire for 5 seconds as now, then embers (dull orange points that wink out over 10 seconds), then cold with a thin wisp of smoke. A scorch mark under it. |

Rolled on to its roof (`car.over`): the underside is a flat dark plate with two long ribs and
the four wheels in the air, still turning for two seconds.

There is no dented geometry and no parts flying off. Pieces change tone, shift and open.

---

## 10. Effects

Effects are where "alive" comes from, and they are cheap. Spend freely here, within the caps
in section 16.

### 10.1 The four kinds of particle

Today there is one kind: a flat square that faces the camera. The target is four, each used
for what it suits.

| Kind | What it is | Used for |
|---|---|---|
| **Puff** | A small faceted ball (an 8-faced solid), lit like everything else, that grows and then shrinks away to nothing. Not see-through. | Smoke, dust, steam, explosion bodies, water spray. |
| **Streak** | A thin bright quad stretched along its direction of travel, additive. | Tracers, sparks, embers, electricity. |
| **Flash** | A bright flat shape facing the camera for one or two frames, additive. | Muzzle flashes, the core of an explosion, hits. |
| **Chunk** | A tiny box that tumbles, falls, bounces once and lies still before fading. | Debris, glass, splinters, shell cases, litter. |

Why puffs instead of soft see-through smoke: they match the faceted look, they need no
sorting and cause no overdraw (which is what slows phones), and they take the light, so smoke
at dusk is dusk-coloured for free. The lab shows both so the owner can choose (open decision
1).

### 10.2 Shooting

| Effect | Trigger | Look |
|---|---|---|
| Muzzle flash | `shot` | A four-pointed flash, 0.30 across (shotgun 0.45, rocket 0.6), for 2 frames, plus a patch of light on the ground 1.5 blocks across. Pistol and SMG yellow-white; shotgun wider and more orange. |
| Tracer | each bullet in flight | A streak 0.5 long that fades along its tail. SMG tracers thinner. Shotgun pellets short (0.25). |
| Shell case | `shot` from pistol, SMG, shotgun | One chunk, brass (shotgun red), thrown to the right and back, bounces once. At most 40 lying about. |
| Rocket | in flight | A grey body with a flame streak and a trail of puffs that hang for a second. |
| Flamer | in flight | Puffs that go white-yellow to orange to dark as they age, growing as they travel, with a few ember streaks. A scorch mark where the flame meets the ground. |
| Molotov and grenade | in flight | The object itself tumbling; the molotov's rag trails a small flame. |
| Electro | `arc` | The jagged line drawn now, made three lines thick with a white core and a pale blue edge, one or two short branches, and a flash at each end. |
| Water jet | in flight | A stream of pale puffs, with a splash of spray where it lands. |

### 10.3 Things being hit

| What is hit | Look |
|---|---|
| A wall or the ground | A dust puff in the surface's colour and 3 small chunks. No mark left. |
| A vehicle | 4 to 6 spark streaks bouncing off, and a short ring flash. |
| Glass | The pane goes (as now) with 12 pale chunks that scatter and lie glinting for 4 seconds. |
| A person | A short dark red burst of 4 small chunks away from the shot, and the white flash of 7.4. A small dark mark on the ground under a death, as now. Kept modest: no pools, no spray on walls. (Open decision 4.) |
| A car hitting something | Sparks at the point of contact scaled by speed, a dust puff, and the knock of 9.1. |

### 10.4 Explosions

In layers, each with its own timing, so a big one is more of the same and not a different
thing. For a blast of radius r:

1. **Flash**: a white disc 1.2r across for 0.05 seconds, and the point light.
2. **Fireball**: 6 to 10 puffs bursting outwards to r, white-yellow to orange to dark red
   over 0.35 seconds.
3. **Smoke**: 5 to 8 dark puffs that rise from the fireball and drift for 2 seconds.
4. **Ring**: a thin pale ring racing outwards along the ground to 1.5r in 0.25 seconds.
5. **Debris**: 8 to 12 dark chunks thrown high, falling and bouncing.
6. **Sparks**: 10 streaks, long-lived, falling.
7. **Scorch**: the dark mark on the ground (as now), with a paler rim.
8. **Shake**: as now.

A fuel barrel adds a second, smaller blast 0.15 seconds later. A car's death is this at
radius 2 plus the wreck of 9.4.

### 10.5 Fire, smoke and tyres

| Effect | Look |
|---|---|
| Fire on the ground | Flame puffs in two colours, rising and shrinking; a dark smoke puff now and then; a flickering orange patch of light on the ground; the dark disc as now. |
| Burning car | The same from the bonnet, then from the whole car. |
| Damage smoke | Grey then black puffs from the bonnet, leaning back with the car's speed. |
| Tyre smoke | Pale puffs from the rear wheels in a skid, more with speed. |
| Skid marks | Two continuous dark strips laid down under the rear wheels, instead of today's row of dots. They fade over 9 seconds as now. At most 300 pieces. |
| Dust | On dirt, sand and gravel only: tan puffs from the wheels of anything moving fast, and from running feet at half size. |
| Exhaust | A small grey puff from the back of a truck or bus pulling away. |

### 10.6 Water

| Effect | Look |
|---|---|
| Splash | A ring of white puffs thrown up and a ring spreading on the surface. Size by what fell in. |
| Swimmer | A ripple ring every stroke. |
| Wake | Two lines of pale foam spreading in a V behind a boat, as well as the spray it has now. |
| Sinking car | Bubbles (small pale puffs) for 3 seconds where it went down. |
| Burst hydrant | A column of water 2 blocks high for 6 seconds, falling as spray, with a wet dark patch on the ground that dries over 20 seconds. |

### 10.7 Props breaking

One look per kind, so that hitting things is a pleasure (the `prop` event).

| Prop | When knocked over or broken |
|---|---|
| Lamp post | Falls flat in the direction it was hit, a burst of sparks from the head, its light goes out. |
| Sign | Bends flat. The plate spins away as a chunk. |
| Bin | Tips over and spills 6 to 8 small pale chunks of litter. |
| Bench | Splits into 4 plank chunks. |
| Hydrant | Shears off, and the water column of 10.6. |
| Crate | Bursts into 6 plank chunks. |
| Barrel | Rolls (it is pushed, as now) and now turns as it rolls. |
| Fuel barrel | The double explosion of 10.4. |
| Cone | Tumbles, as now, and now tumbles end over end. |
| Dumpster | Slides, as now. Its lid flaps up on a hard knock. |
| Planter, bollard | Do not break. A hit throws sparks and dust to say so. |

---

## 11. Streets, buildings and districts

All of this is built once, when the map loads, into the same few large meshes the world uses
now. It costs nothing per frame.

### 11.1 Streets

Added to what exists (lane lines, centre lines, stop lines):

| Mark | Where | Look |
|---|---|---|
| Kerb | Every edge between road and pavement | A pale strip 0.08 wide along the pavement's edge, and the pavement's side face a tone darker. The straight-road version of what curved roads already have. |
| Crossings | Each arm of a junction with lights | White bars 0.25 wide, 0.25 apart, across the road just behind the stop line. |
| Turn arrows | Lanes that must turn | A white arrow 0.8 long before the stop line. |
| Parking bays | Kerb parking and car parks | Thin white lines at each bay's ends. |
| Covers and drains | About one per 12 road cells, placed from the map's seed | A dark 8-sided cover 0.3 across in the lane, or a small grate at the kerb. |
| Patches | About one per 20 road cells | A rectangle of tarmac a tone darker or lighter, 1 to 2 blocks long. |
| Stains | Parking bays, bus stops, garages | A small dark blot, very low contrast. |
| Pavement joints | All pavement | A faint line every block, a tone darker, so that movement over blank pavement can be felt. |
| Kerb paint | Beside hydrants and at corners | A yellow kerb strip. |

Every mark is flat colour on the ground mesh. Contrast is kept low for everything except
crossings and arrows: the ground is the quietest layer (5.1).

### 11.2 Buildings

A building is still a box (or the freer shapes of `docs/archive/HIFI_WORLD.md`). Added:

- **A ground floor.** The lowest block of each street-facing wall is a tone darker, with a
  door (a dark panel 0.5 wide, 0.8 high, set in 0.03) and, on shop streets, a wide window and
  an awning (a sloping slab 0.5 deep in one of six awning colours). The awning is above head
  height and is decoration: nothing collides with it.
- **A window pattern by kind of building** (five patterns instead of one, all drawn in code
  on a small canvas as `windowTexture` is now): office (bands of glass with thin gaps), flats
  (separate upright windows, some with a sill), old town (small shuttered windows), industrial
  (a high row of small panes and one big door), villa (few large panes).
- **Roofs say whether they can be stood on.** A roof that can be reached is pale gravel with
  a clear rim and something that shows the way up (the stair hut, the ladder's top). A roof
  that cannot is dark tar. Nothing else changes about which is which.
- **Roof furniture** on about half of roofs: an air unit (a box with a dark grille on top), a
  vent pipe, a water tank on legs, a skylight (a pale glass slab), a stair hut. On roofs that
  can be reached they are real solid things; on roofs that cannot, decoration.
- **Lit windows at dusk and night.** About a third of windows, chosen from the map's seed,
  glow warm (13.3).

### 11.3 Districts

Each kind of district (`DistrictClass` in `src/sim/data/districts.ts`) should be recognisable
from a single screenshot. The traffic and the people already differ. The dressing adds:

| District | Walls | Ground and street | Roofs | One thing only here |
|---|---|---|---|---|
| Centre | Cool greys, blues, glass bands | Wide pavements, pale plazas, planters | Air units, helipads | Tall glass towers, bus shelters |
| Beach | The pastels | Sand, boardwalk planks, palms | Flat white roofs, parasols | Striped awnings, parasols on the sand |
| Old | Brick, ochre, faded red | Cobbles, narrow pavements | Tiled, water tanks | Washing lines between houses (decoration) |
| Industrial | Rust, grey, container colours | Stained concrete, rail tracks | Saw-tooth roofs, vents | Stacked containers, pipes, chimneys |
| Suburb | Cream and soft colours | Grass verges, hedges, driveways | Pitched tile roofs | Garden fences, post boxes |
| Rich | White and sand | Paved drives, clipped hedges | Terraces, pools | Pools, gates, tall palms |
| Park | Few buildings | Grass, paths, trees | | Round trees, a bandstand, benches in rows |
| Airport | White and grey sheds | Wide marked concrete | Flat, huge | Yellow apron markings, wind sock |
| Bazaar | Brick and carved timber | Stone paving, no kerbs | Tiered roofs | Stalls with cloth roofs, prayer flags (exist) |
| Tourist | Bright mixed signs | Narrow lanes | Roof terraces | Hanging signs and lanterns across the lane |

---

## 12. Props, trees and water

### 12.1 Props

The simulation has twelve (`src/sim/data/props.ts`) in four classes. The class must be
readable from the look:

- **Breaks when driven through** (lamp, sign, bin, bench, hydrant): slender or light-looking,
  on a thin base.
- **Stops a car** (planter, bollard): squat, heavy, concrete grey or hazard yellow, wider at
  the base than the top.
- **Can be pushed** (crate, barrel, dumpster, cone): sits flat with no base, looks loose.
- **Explodes** (fuel barrel): red with the yellow and black band, and nothing else in the
  game is those colours together.

| Prop | Shape | Triangles |
|---|---|---|
| Lamp post | A tapered 6-sided post 2.2 high on a short wider foot, a bent arm reaching 0.25 over the road, and a flat head with a pale underside that glows at night. | 60 |
| Sign | A thin post and a plate: round (blue or red rim), triangular, or oblong. The plate faces the traffic. | 30 |
| Bin | A tapered 8-sided tub, wider at the top, with a darker rim and a domed lid. | 50 |
| Bench | Two plank slabs for the seat, two for the back, on two dark end frames. | 60 |
| Hydrant | A short 8-sided body with a domed cap and two side caps, on a round foot. | 60 |
| Planter | A tapered concrete tub, wider at the base, with a faceted green shrub of two stacked lumps. | 60 |
| Bollard | A short 8-sided post, slightly tapered, with a dark band. | 30 |
| Crate | A box with a raised frame on each face and one diagonal. | 60 |
| Barrel | An 8-sided drum with two raised hoops. | 50 |
| Fuel barrel | The same in red with the yellow band and a black flame mark on top. | 50 |
| Dumpster | A box with sloping front top, two lids, four small wheels. | 60 |
| Cone | A tapered 6-sided cone on a square foot, with one white band. | 30 |

Props are drawn many at a time as now (one draw per kind of piece, however many there are).

### 12.2 Trees

Today: a box trunk and a six-sided cone, one kind everywhere. Target: three kinds, chosen by
district, each still under 60 triangles.

- **Round tree** (most districts): a trunk and two faceted lumps of leaf, the upper smaller
  and offset. Two greens.
- **Palm** (beach, rich): a thin trunk leaning a little, with six flat fronds drooping from
  the top. The fronds are seen as a star from above.
- **Conifer** (parks, hills): the cone that exists, in two tiers.

Tree tops sway 1.5 degrees, slowly, each out of step with its neighbours. They cast shadows
as now. Where a tree top hides the player it dissolves, as roofs do.

### 12.3 Water

Today: one flat blue. Target, all still flat and cheap:

- Two blues: paler near the shore and over shallows, the present colour in the deep.
- A line of pale foam 0.15 wide along every shore, moving in and out 0.05.
- Slow bands of slightly paler colour drifting across open water, so that it is seen to move.
- Pools keep their own paler blue with a tiled edge.

### 12.4 Beyond the map

The flat blue beyond the edge of the world (`#1d6fa5`) stays as open sea. The far edge of
what is drawn fades into it, instead of ending in a line.

---

## 13. Light and time of day

### 13.1 Method

One sun with one soft shadow, and one soft light from the sky, as now. No reflections, no
shine, no fog of light. Everything keeps its flat, matt surface. Time of day changes the
colours of those two lights and the sky, and turns on the things that glow.

Time of day is fixed for a match (it does not change while playing) and is a property of the
match that everybody in it shares, so that no one sees better than another. (Open decision 2.)

### 13.2 Three settings

| | Day (as now) | Dusk | Night |
|---|---|---|---|
| Sun colour | `#fff1d6` | `#ffb37a` | `#8fa8d8` (the moon) |
| Sun strength | 1.9 | 1.5 | 0.55 |
| Sun height | high | low: long shadows | high |
| Sky light, above / below | `#dfe9ff` / `#5a5348` | `#c9b8e8` / `#4a3a3a` | `#3a4a7a` / `#141a2a` |
| Sky light strength | 1.15 | 0.95 | 0.8 |
| Beyond the map | `#1d6fa5` | `#5a4a78` | `#0b1320` |
| Lamps and windows | off | on | on |
| Headlights | off | on | on |

**Night must stay playable.** It is blue and dim, not black. A person in dark clothes on a
dark road must still be seen at the edge of the screen. Rules: the sky light never goes below
0.8; players' rings and shirts are drawn slightly brighter at night; nothing a player needs
is ever shown only by a light.

### 13.3 Things that glow

At dusk and night:

- **Street lamps:** the head glows, and a warm pale disc 3 blocks across lies on the ground
  under it (a flat shape, not a real lamp). A knocked-down lamp goes dark.
- **Windows:** about a third are lit warm (`#ffd9a0`), fixed for the match.
- **Shop fronts and signs:** lit. Billboards are lit from below.
- **Traffic lights:** as now, with a small coloured patch on the road.
- **Vehicles:** section 9.2 and 9.3.
- **Fire and explosions:** light the ground round them more strongly than by day.
- **Pickups:** their glow is stronger.

### 13.4 Shadows

- The one sun shadow stays, at the quality it has.
- At quality setting 0, where shadows are off, every person and vehicle gets a soft dark
  blot under it instead, so nothing floats.

---

## 14. Markers, pickups and the interface

### 14.1 Markers in the world (kept as they are)

The player's ring, the lock bracket and its health colour, capture zone rings and discs, the
throw path and its landing ring, the helicopter's landing ring, mines and oil. These are
plain, flat and bright by design. They are information, not scenery, and are not restyled.

### 14.2 Pickups

Today: a flat tile with letters on it ("SM", "RL", "AR"). Target: the thing itself, as a
chunky model about 0.5 across, turning slowly and bobbing as the tile does now, on a soft
round glow on the ground in the colour of its family:

- **Weapons** (pale yellow glow): the weapon's own shape from 6.6, enlarged.
- **Health** (red): a white box with a red cross. **Armour** (grey-blue): a vest.
- **Powers** (their own colours): a faceted gem for invulnerable, a ghost-pale figure for
  invisible, a doubled bullet for double damage.
- **Car items** (teal): a gun barrel pair, a mine, an oil can. Larger, as now.

It still rises over a car parked on it, as now. The letters stay as a fallback at quality 0.

### 14.3 The interface

Already redone and live. For reference: salt white `#f3efe6`, signal orange `#ff6a2b`, deep
navy `#0b1320`; a heavy italic display face for titles and numbers and a monospace face for
labels; panels are dark, square-cornered and thin-lined. The logo is a white S and an orange
C on a navy plate. The art in the world must not use signal orange for anything but pickups.

---

## 15. How it is made in code

### 15.1 Ground rules

1. **Drawing only.** All of this lives in `src/render/` (and `src/lab/`). Nothing in
   `src/sim/` changes for the sake of art. Every test must pass unchanged, and the compiled
   maps must be byte-identical before and after.
2. **No asset files and no new dependencies.** Shapes are built in code. Any pattern is drawn
   on a small canvas in code, as `windowTexture` and `boardTexture` are.
3. **No flicker.** `window.__game.zcheck()` returns an empty list.
4. **Three quality settings keep working** (`Renderer.setQuality`): 2 full, 1 reduced
   resolution, 0 no shadows. Setting 0 also uses the simplified people and vehicles.
5. **Online is unaffected.** Art reads state; it never feeds back.

### 15.2 Suggested layout

| File | Holds |
|---|---|
| `src/render/art/palette.ts` | Every colour in section 5, by name. No colour is written as a number anywhere else. |
| `src/render/art/shapes.ts` | The pieces of section 4: box, tapered box, wedge, prism; and a builder that merges many coloured pieces into one mesh. |
| `src/render/art/people.ts` | The body of section 6: its pieces, hats, items, weapons. |
| `src/render/art/poses.ts` | The poses and cycles of section 7 as plain numbers, and the blending. |
| `src/render/art/vehicles.ts` | The parts of section 8 and the table of proportions per kind. |
| `src/render/art/fx.ts` | The four particle kinds of section 10 and each named effect. |
| `src/render/art/light.ts` | The three settings of section 13. |
| `src/render/models.ts` | Becomes the thin layer that asks the above for a person or a car. |
| `lab.html`, `src/lab/lab.ts` | The style lab (section 17). |

### 15.3 Keeping it fast

The cost that matters on a phone is the number of separate things drawn each frame, not the
number of triangles. Today a person is 6 or more separate meshes and a car about 14.

- **People:** each kind of piece (chest, thigh, forearm and so on) is drawn once for
  everybody on screen, with a position and colour per person. Sixty people cost about 20
  draws instead of 400 or more. The poses are worked out in code each frame: sixty people of
  15 pieces is 900 small calculations, which is nothing.
- **Vehicles:** each kind's fixed parts are merged into two meshes, one that takes the car's
  paint and one with fixed colours. Wheels are drawn all together. A car costs 3 or 4 draws
  instead of 14.
- **Props, trees, street marks, building dressing:** merged or drawn together, as now.
- **Particles:** one draw per kind (four), as now there are two.
- **Light on the ground:** one draw for all patches.

### 15.4 The order to build in

Build each thing in the lab first, get it approved there, then move it into the game. The
lab and the game share the same code in `src/render/art/`, so "moving it in" is switching
the game over to it, not writing it twice.

---

## 16. Budgets

| What | Limit |
|---|---|
| A person, near | 250 triangles |
| A person, far or at quality 0 | 80 |
| A car, near | 450 (a bus, truck or fire engine 700) |
| A car, far or at quality 0 | 150 |
| A prop | 60 |
| A tree | 60 |
| Puffs alive at once | 400 |
| Streaks and flashes alive at once | 600 |
| Chunks alive at once | 200 |
| Marks on the ground (scorch, blood, wet) | 70, as now |
| Skid pieces | 300 |
| Separate draws for all people, vehicles, props and effects, on the busiest street | under 150 |
| Script added by the whole art pass | under 60 KB compressed |
| Image, model or sound files added | none |
| Time to first frame | no slower than today on the same machine |
| Frame rate | Kathmandu's busiest street holds 60 on a desktop and does not fall below today's rate on a mid-range phone at quality 0 |

A busy street has about 60 people and 40 vehicles in view. Measure before and after every
stage of section 18, on the same seed, and write the numbers in the commit.

---

## 17. The style lab and the approval step

### 17.1 What it is

A page in this project, separate from the game: `lab.html` at the project root, with its
script in `src/lab/`. It is opened in development at `http://localhost:5183/lab.html`. It is
not linked from the game and not included in what is deployed.

It is where every change of look is tried and judged before it goes into the game, now and
later. It is also the reference: once the owner approves what it shows, pictures taken from
it go into this document, and later work is compared against them.

### 17.2 What the first version shows

A flat stage with a short stretch of road, pavement and a corner, lit as the game is. On it:

1. **People.** A player (with ring), a beat officer, a local, an office worker and a tourist,
   each beside **today's version** of the same person built by the game's own `Models.makeChar`.
2. **An animation strip.** The player looping through every P1 animation of section 7, one
   after another with its name on screen, and a control to hold any one of them.
3. **A walking circle.** The player running in a circle while aiming at a fixed point, to show
   the legs turning under the aim through forwards, sideways and backwards.
4. **Vehicles.** Sedan, taxi, police car, van, sports car and motorbike, each beside today's
   version, driving a slow figure of eight so that wheels, steering, lean, brake lights and
   the roof from every side are seen. One sedan cycles through the four stages of damage.
5. **A street corner.** Kerb, crossing, covers and patches; one building with a ground floor,
   door, awning, window pattern and roof furniture; a lamp post, bin, bench, hydrant, bollard
   and fuel barrel, beside today's versions. A button knocks each prop over.
6. **Effects.** Buttons to fire each of: pistol shots at a wall, at a car and at a person; a
   shotgun blast; a rocket and its explosion; a fire; a skid; a splash. Smoke shown both as
   puffs and as soft see-through sprites, side by side.
7. **Two trees and a strip of water** with a shore.

### 17.3 Controls

- **Camera:** the play camera on foot (the default), the play camera at driving height, and a
  free close-up that can be turned with the mouse.
- **Size:** desktop, and a phone-sized view (844 by 390), since the phone is where detail
  fails.
- **Time of day:** day, dusk, night.
- **Old and new:** show both, or new only.
- **Speed:** normal, quarter speed, and frame by frame, for judging animation.
- **A count** of triangles and draws on screen, against the budgets of section 16.

### 17.4 What the owner is asked

The lab is finished when it can answer these. Each gets a yes, a no, or "change this":

1. Do the people read as people, and can you tell which way each faces, from the play camera
   on the phone-sized view?
2. Does the player stand out from the pedestrians without the ring?
3. Do the animations look right at full speed? Which, if any, look wrong?
4. Can you name each vehicle from above at driving height?
5. Is the amount of detail right: too plain, right, or too busy?
6. Puffs or soft smoke?
7. Do dusk and night look good and stay readable?
8. Is anything here not Salt City?

### 17.5 After approval

1. Screenshots of the approved lab are saved in `docs/art/` and placed in this document
   beside the sections they illustrate.
2. The status line at the top of this document changes to "approved" with the date, and the
   numbers here are corrected to what was approved.
3. Section 18's first stage begins.

### 17.6 The lab as built (2026-12-18)

Open it with the development server running (`npx vite --port 5183 --strictPort`) at
`http://localhost:5183/lab.html`. It is not in the built game: `npm run build` leaves it out.

| File | Holds |
|---|---|
| `lab.html`, `src/lab/lab.ts` | The page, the stage, the exhibits and the controls. |
| `src/render/art/palette.ts` | The colours. |
| `src/render/art/shapes.ts` | Box, tapered box, prism and lump, gathered into one mesh. |
| `src/render/art/people.ts` | The 15-piece body, hats, items, weapons, and every pose. |
| `src/render/art/vehicles.ts` | The car parts, six cars, a motorbike, lights and damage. |
| `src/render/art/fx.ts` | Puffs, streaks, flashes, chunks, light on the ground, and the named effects. |
| `src/render/art/props.ts` | Eight props and two trees. |

Built: everything in 17.2 and 17.3, with these exceptions and differences.

- **Animations built:** idle, walk, run, sprint, legs under an aim (with back-pedal), jump and
  land, roll, the aim pose and kick for pistol, SMG, shotgun and rocket launcher, reload,
  ready to throw and throw, hit, knocked down and up, three deaths, cower, flee, swim, and an
  old person's stoop. **Not built:** winded, ladder, climbing out of water, change of weapon,
  tackle, arrest, on fire, everything to do with car doors, sitting, gawk, report, help.
- **Vehicles built:** compact, sedan, taxi, police car, sports car, van, and a motorbike with
  a fixed rider. Rolling and steering wheels, lean, dip, bounce, brake lights, headlights and
  their fan of light, the siren and its light on the ground, four stages of damage. **Not
  built:** doors that open, the other 29 vehicles, far versions.
- **Smoke puffs have 20 faces**, not 8 as section 10.1 says: an 8-faced lump reads as a gem.
- **Night is brighter than the table in 13.2:** sky light `#5a6ea8` over `#1e2740` at strength
  1.0, moon `#9fb4e0` at 0.75. At the table's values people were too dark to pick out.
- **Light on the ground is scaled by time of day:** 0.35 by day, 0.7 at dusk, 1 at night.
- **The number of draws in the lab is not the game's.** Each person is 15 separate meshes and
  each car about 14, for simplicity. Drawing each kind of piece once for everybody (15.3) is
  work for when this moves into the game.
- **Today's building in the lab is an approximation** (a plain box with the same rim and
  window layout). Today's people, vehicles and props are the real thing, made by the game's
  own code and numbers.
- **Not in the lab:** pickups as objects, district dressing, the three kinds of prop not
  listed (sign, planter, plain barrel, dumpster), the conifer.

One thing seen while building it, for the owner to judge: the dark vest of section 6.3 makes
a player less yellow from above than today's all-yellow box, most noticeably at phone size.
The ring still marks them. It may be better narrower, or dropped (open decision 3).

### 17.7 Approval, and the changes asked for (2026-12-18)

The owner approved the lab as it stood and asked for these changes, all now made:

- **Marks on the ground are never neat discs.** A scorch, a stain or a wet patch is an uneven
  blot, solid in the middle and fading to nothing at a ragged edge (`FX.scorch`).
- **A fire's light on the ground is steady, wide and faint**, falling away quickly from the
  middle, and only breathes a little (`FX.light`). It no longer flickers as a hard-edged disc
  over the scorch.
- **Smoke puffs are slightly see-through** (opacity 0.8).
- **Hair covers the whole top of the head**, comes down over the temples and has a short
  fringe. A strip of bare scalp at the front read as a huge forehead. Facing is now shown by
  the face under the fringe, the feet, and the arms. This replaces the hair row in 6.1.
- **A splash is light:** six small drops of spray, a few streaks, two thin rings.
- **The shore is not a white band:** two paler steps of blue towards the land, a strip of wet
  sand at the waterline, dry sand behind it, and foam as short broken dashes at half
  strength that wash in and out out of step. This replaces the foam line of 12.3.
- **Walls have a slight texture:** bricks in courses, each brick its own shade of the wall
  colour, with a darker gap between them. Made of colour only, no image (`bricks` in
  `src/render/art/props.ts`).
- **Fences that can be jumped:** a picket fence, an iron railing, a low brick wall and a wire
  fence, each half a block high (`makeFence`), with a player in the lab jumping each. Note
  for whoever moves this into the game: today only the rail kind of edge is half a block
  high. Fences, iron fences and walls are a full block and cannot be jumped (a jump peaks at
  0.8). A fence that can be jumped therefore needs a change to the simulation, not only to
  the drawing, and its own tests.
- **Names and arrows.** Six players in the lab carry a name. On screen: a small plate with the
  name and a bar of the player's colour, and a small arrow under it pointing down at them. Off
  screen: a larger arrow at the edge of the view pointing to where they are, with the name
  and the distance in blocks. A control switches between this, the game's design today (a
  plain coloured name, a plain triangle at the edge), and none. This design is for trying
  out; the owner has not yet chosen between them.
- **Distance without a number.** The owner would rather not read a number. A second control
  shows how far an off-screen player is by the arrow's size and strength (big and solid within
  about 12 blocks, small and faint beyond about 26), by three bars after the name (three
  filled when near, one when far), by both, or by the number for comparison. The owner tried
  bars alone and found they did not work either. A blink whose rate
  followed the distance was tried too and was too much to read. **Chosen (2026-12-18): one
  plain blink.** The arrow blinks three times a second while its player is within 12 blocks, and is
  steady otherwise. Nothing is written after the name.

### 17.8 The car park (begun 2026-12-18)

The owner asked for every vehicle in the game to be designed in the lab before anything moves
into the game. The lab has a car park (the "Car park" button) with each vehicle made so far
standing in front of today's version, in the order of the game's own list. The list of what is
made is `VEHICLES` in `src/render/art/vehicles.ts`.

- **The first 15:** compact, sedan, taxi, sports, muscle, pickup, van, bus, truck, police
  car, armed response van, tank, motorbike, bicycle, helicopter. The first eleven are one set
  of parts (`CarArt`) in different proportions, with a few switches: an open bed, a load box on
  a bare chassis, glass all round with pillars, stripes, a scoop, a spoiler, a light bar, a
  band. The tank, the two-wheelers and the helicopter each have their own small builder.
- **Two rounds of correction from the owner on this batch (2026-12-18), which set the rule for
  every vehicle:**
  1. The first attempt was too plain: slabs for the van and bus, a blocky helicopter, lumps
     for riders.
  2. The rework overshot. It piled small parts on the tank and the police van (camouflage
     blots, smoke launchers, kit boxes, side plates, roof bars, a spotlight), and the owner
     could not tell what they were or whether they were misplaced. More parts made it worse.
     The bicycle's fork leaned the wrong way and missed its wheel.
  **The rule: only unambiguous parts.** A part goes on a vehicle only if anyone would name it
  at a glance from the play camera: a wheel, a door, a ladder, a light bar, a gun barrel. If
  it needs explaining, it comes off. Fewer parts, each one certain. Do not add polygons to
  add interest.
  - Approved by the owner as they stand: truck, taxi, compact, bus.
  - On every car, kept: a bonnet sloping to the front, door mirrors, number plates, amber
    indicators, the line of a door.
  - Van: **one piece.** One body from the back doors to the windscreen, under one roof at one
    height, with a sloping front. The windscreen is a pane laid on the slope and the cab's
    side windows are panes set in the sides. It began as a glass cab with a box behind it,
    which gave it two roofs at two heights and made it read as a small lorry; the owner asked
    for one piece. Every van-shaped vehicle (police van, ambulance, ice-cream van, news van,
    armoured van) is built this way. It carries a ladder on two roof bars. Pickup: an empty bed.
  - Police van: the police car's finish (white roof, white panels along the sides, light bar),
    with a ram bar and two slit windows. The white covers the roof edge to edge: a smaller
    white panel set in from the edges read as a second, raised roof.
  - Tank. Stripping it to a slab with a turret was a second overcorrection: the owner found
    it too simple and weaker. **Unambiguous does not mean bare. Strength comes from heavy,
    plain shapes, not from small extras.** It now has cleated tracks on five big wheels, a
    darker lower hull, an upper hull with a sloping front, an engine deck with a grille, an
    angular turret with a wedge front and an overhang behind, a thick gun set in a block with
    a brake on its muzzle, and one raised round hatch on the turret's top, with nothing mounted on it
    (the machine gun beside it read as a second small turret and came off; two flat hatches
    in its place read as manhole covers and were wrong too). Every one of those can
    be named at a glance.
  - Helicopter: belly, nose, cabin, glass bubble, a white band, a tapering boom, fin and
    tailplane, engine cover, skids, nose gun, four blades with yellow tips.
  - Bikes: every tube is laid from one named point to another (hub, saddle, steering head)
    with `Build.tube`, so the frame cannot miss its wheels. Riders are whole seated people.
  **Checking for misplaced parts.** After the bicycle mistake, every vehicle was looked at one
  at a time from dead side-on and from straight above with today's versions hidden. That
  found one more fault of the same kind: the police van's white band ran on round its bonnet,
  which is narrower and lower than the body, and hung in the air. A part that runs the length
  of a vehicle must stop where the body changes width or height. Do this check for every new
  vehicle before showing it.
- **All 36 are now made** (2026-12-18), the last 21 in one pass at the standard above and each
  put through the check sheet before being shown:
  - Fifteen more are the same car parts (`CarArt`) with switches: SUV (roof rails),
    convertible (no roof: a windscreen, two seats, a folded hood), lowrider (a white roof and a
    bright sill), limousine (five windows a side, a sunroof), box truck, tanker (a round tank
    with three hatches), garbage truck (a body and a dark hopper), school bus (a bonnet and a
    black band), ice-cream van (a cone and a serving hatch), news van (a dish on a mast),
    armoured van (slit windows), ambulance (a red cross and a light bar), fire engine (a
    ladder on a lower body), gun truck (a gun on a post in the bed), tow truck (a flat back, a
    post and a boom).
  - The scooter and the police bike are the bike builder with two more kinds. The forklift, the
    golf cart and the two boats have a small builder each, and each carries a seated driver
    from `people.ts` (`sitter`, riding kind 3).
  - What the check found in this pass, fixed before showing: the forklift's forks hung below
    the plate that carries them; the dinghy's driver's feet went through its hull; the gun
    truck's barrel ran into the back of its cab; the scooter's rider could not reach the bars.

### 17.10 Buildings (2026-12-18)

The second thing the owner asked for before anything moves into the game. Two streets of
buildings stand along the north side of the lab (the "Buildings" button): the tall kinds on
the far side of a road and the low kinds on the near side. They are made by
`makeBuilding(kind, seed)` in `src/render/art/buildings.ts`.

**The first attempt was too bland.** Six kinds, one design each, plain walls, and balconies
that were a slab with a dark band along it. The owner asked for more detail, more
variation, and proper balconies, and for a New York walk-up with fire escapes. He liked the
wall colours as they were: quiet, so that a building reads as background. That is the rule
the rebuild keeps.

**Quiet walls, lively parts.** The walls stay in muted colours. The life comes from parts
anybody would name at a glance, and there are many more of them:

- **Windows:** glass in a paler frame, with a sill and a bar down the middle; and by style,
  shutters, a window box of flowers, an air unit hanging out. On the walk-up, tall sash
  windows under a stone lintel.
- **Doors:** a leaf in a frame on a step, some with a light over them; a stoop of steps with
  iron rails where the door is above the street.
- **Balconies:** one to a room, each a glazed door, a slab, and a rail of thin bars.
- **Fire escapes:** a railed iron landing at each floor, a stair with treads and a handrail
  zig-zagging between them, a ladder hanging from the lowest.
- **Shop fronts:** a window, a door with a pane, an awning plain or striped, and a name board
  with a row of pale letters.
- **Ledges:** a plinth, a ledge at each floor, a cornice at the top (on the walk-up a heavy
  dark one on brackets), rainwater pipes down the corners.
- **On flat roofs,** a few from a list, placed by the seed: an air unit, a stair hut, a water
  tank on legs, vents, a skylight, an aerial, a dish, solar panels, a hoarding.

**Nine kinds, 19 styles.** A building's kind fixes its footprint; its seed picks its style
(the seed's remainder by the number of styles), its floors, its colours, which side the
door is on, and what is on the roof.

| Kind | Styles |
|---|---|
| Office (5 × 5, 5 to 8 floors) | Ribbon glass: a band of glass round each floor. Stone grid: framed windows, a ledge at every floor, columns at the door. Glass tower: all glass in a grid of pale bars, the top floors set back, a mast. |
| Flats (5 × 4, 3 to 5) | Balconies to the end rooms. Shutters and window boxes. |
| New York walk-up (4.2 × 4, 4 or 5) | Red brick, sash windows under stone lintels, a bracketed cornice, air units, a fire escape up the middle, a water tank. With a stoop; or over a shop. |
| Townhouse (2.8 × 4, 3 over a base) | A brownstone: a stoop to a raised main floor, tall windows. Or with a bay up two floors beside the door. They stand wall to wall. |
| Shops (6 × 3.5) | A parade of three with rooms above. Or single storey, each shop's name board standing above the roof. |
| Cafe (4 × 3.5, 1) | Glass on two sides, a big sign on the roof, a terrace with tables, stools and parasols. |
| Warehouse (7 × 5) | Saw-tooth roof and one roller door. Or a loading dock: a raised platform, two roller doors, steps, a canopy on posts, a hoarding. |
| House (3.6 × 3, 1) | Gable roof. Hipped roof with a porch. Gable with a garage and a dormer. All behind a strip of garden and a picket fence. |
| Villa (5 × 4, 2) | A railed terrace over the garage, walls of glass, a patio with a pool and a parasol. Or the same with a pergola on the terrace. |

At night some windows are lit, a different set for each seed.

Every style is on the check sheet (19 items). The tests found nothing after two faults were
fixed: a warehouse door frame that went 0.02 below the ground, and, found by eye, a villa
whose garage lay across its glass wall. A house with a garage on one side is moved over so
that it still stands at its own middle.

**Flicker (2026-12-18).** The owner saw the glass tower's ledge flicker: the ledge band and
the top of the glass block lay on one surface, and the screen cannot tell which of two such
faces is in front. The check sheet now tests for it: two box faces of different colours on
one plane, overlapping by more than a sliver, where no other piece covers them. Besides the
tower it found window boxes level with their sills, door frames level with the plinth, the
single-storey shops' name boards level with the parapet, the old street building's shop
glass, and the armed van's light bar. All fixed. The rule: where two colours meet on a face,
one stands at least 0.004 proud of the other.

**A raised door means a raised floor (2026-12-18).** The first townhouses and stooped
walk-ups had steps up to a door that stood 0.3 above the street while the windows and floor
lines beside it stayed at street level, which the owner saw as strange at once. Now the
whole floor is raised: the building is drawn with its ground floor at 0 and lifted (`raise`),
and its base and steps are drawn below 0. The townhouse follows the New York brownstone: a
darker base 0.5 high with small barred windows, a long stoop with iron rails, a stone hood
over the door, three windows across (tall on the main floor), an iron fence closing the
strip beside the steps, and a dark cornice on brackets. The walk-up with a stoop is raised the
same way: the same base, barred windows, stoop, hood and fence. The walk-up over a shop
keeps its shop and its door at street level.

**Terraces touch.** New York walk-ups and townhouses stand wall to wall with no gap.

Not done yet: district dressing (which kinds, styles and colours go in which kind of
district), corner and L-shaped buildings, and landmarks.

### 17.11 Stage 1 in the game: people and their animation (2026-12-18)

The figures approved in the lab now draw everybody on foot in the game: players, police and
all 23 kinds of people. `src/render/chars.ts` dresses each one (`lookFor`) and poses them each
frame (`poseChar`) from the character's state in the simulation. The simulation is not
touched.

**One rule: a pose is worked out only from what a network client is also told about other
people.** So somebody else's player moves the same as your own. That decides where each
thing comes from:

| Pose | Read from |
|---|---|
| Walk, run, sprint, back-pedal, strafe | velocity against facing; the sprint flag |
| Jump and fall | not on the ground (and not climbing, swimming or riding a roof) |
| Roll | roll time; its direction is the way they are moving |
| Knocked down, getting up | stun time |
| Face down under arrest | the arrest flag |
| Dead | the dead flag; thrown away from whoever did it |
| Swim | the swim flag |
| Weapon in hand | the weapon number (players); police always; people of the city only while they fight |
| Recoil, and letting go of a throw | the `shot` event: a player by their number, anybody else by standing where it came from |
| Flinch and white flash | health lower than last frame, away from whoever did it |
| Cower, sit | the flags for those; sitting is on the ground with the legs out, on their towel |
| Flee, arms up | the mode where it is known; on a client, an ordinary walker moving at a run |
| Stoop | the old-timer |
| Getting into a car | ducks down into the seat over the last step |

Dress: a player wears their colour and the dark vest; an officer the cap, a tactical officer
the helmet and vest; each kind of person their hat, what they carry (case, pack, camera,
tools, bag, board, clipboard), short sleeves or shorts where it suits, and the mark of their
trade (the pale band of the emergency crews, the priest's collar, the guard's badge).

**Measured** in a practice match with 32 people in view: the whole of a frame's drawing work
on the processor is 1.6 ms with them and 1.4 ms with them hidden. People further than 14
blocks from the camera are posed every other frame. A figure gives back its shapes when the
person leaves the view.

**Not done yet in this stage:** reloading is shown only for your own player (a client is not
told when somebody else reloads); ladders and climbing out of water have no pose of their
own; the driver seen through a car's windows is still the old box figure (that is stage 3);
two browser tabs against a real match server have not been looked at, because the match
server cannot be reached from the development machine.

### 17.9 The check sheet (2026-12-18)

The owner should not have to find misplaced parts one at a time. The lab has a button,
"Check every item", that draws every item alone, flat from the side, the front and above
with no perspective, with the ground and its middle line drawn in. Beside each it prints what
a set of plain tests found (`src/lab/audit.ts`):

- a part that touches no other part;
- a thing that floats above the ground or sinks into it;
- a thing that is off its middle, or has a part on one side with no match on the other;
- a vehicle that is not the length, width or height the simulation gives it.

The list of items is `ITEMS` in `src/lab/lab.ts`: 8 people, 6 hats, 6 weapons in the hand, all 36
vehicles, 8 props, 4 fences, 2 trees, the first sample building and the 19 building styles of 17.10. **Anything new is added to that list,
and is looked at on the sheet, before it is shown to the owner.** The play camera hides these
faults; the flat views do not.

What the first full pass found, all fixed:

| Item | Fault |
|---|---|
| Tank | The turret and the engine deck hovered 0.04 above the hull. The hull's top had been lowered all over to slope its front. |
| Helicopter | The skids and their struts stood beside the belly, touching nothing. |
| Motorbike | The fork was not joined to the frame; the rear mudguard hung between the seat and the wheel. |
| Bus, truck | The door mirrors floated off the cab. |
| Tourist | The camera hung in the air in front of the chest. It is now against the chest on a strap. |
| Iron railing | One upright bar stood outside the end post. |
| Palm | The trunk's three lengths did not meet: it leaned in steps. |
| Fuel barrel | The black stripes stuck out past the barrel as ticks. |
| Road arrow | Its head was drawn backwards, so it read as a fork and not an arrow. |
| Crossings | The stop line was on the far side of the crossing, in the wrong lane. |

**Second full pass (2026-12-18, after all 36 vehicles).** The owner pointed at the golf cart
and the forklift: the driver's head went straight through the canopy and through the cage
roof. The tests had not caught it, because every part was touching something. A test was
added for it (a head passing through anything that is not part of the person) and proved
against both faults before they were fixed. Also fixed in this pass:

| Item | Fault |
|---|---|
| Golf cart, forklift | Canopy and cage roof at chest height. Both now stand above the driver's head. |
| School bus, lorries, vans | A short bonnet set low and sloping steeply under a tall cab read as a duck's bill. Bonnets under tall cabs are now higher and slope gently (one slope, 0.03, for every vehicle). |
| Vans | The door lines were black and too strong. They are a slightly darker tone of the van's own paint, and thin. |
| Bench | Its ends were solid dark slabs. They are two legs and a bar. |
| Picket fence | Its posts sat to one side of its line. |

All 71 items were then gone through on the sheet again, three flat views each.

The tests see boxes, not meaning. They will not notice a part that is joined but in the wrong
place (the stop line, the arrow), which is why each item is also looked at by eye on the
sheet. Parts that are on one side by design are noted beside the item (a bus's doors, a
truck's exhaust stack, a motorbike's exhaust, a bicycle's chain ring).

Still to do from 17.5: pictures of the approved lab have not been saved into `docs/art/`.
Until they are, the lab page itself is the reference.

---

## 18. The first art pass: scope, order and what "done" means

The order agreed, with what each stage includes. One commit per stage or part of a stage,
each with before and after measurements.

**Stage 0. The lab.** Section 17. Done when the owner has answered the eight questions.

**Stage 1. People and their animation.** (In the game: see 17.11.) The new body for players, police and all 23 kinds;
every P1 animation; then P2. Done when: every state in section 7 marked P1 has its own pose
in the game; a remote player online animates the same as a local one (checked in two
browser tabs); the busiest street is within budget; `zcheck` is clean; all tests pass.

**Stage 2. Effects.** The four particle kinds; every effect in section 10; prop breaks. Done
when: no effect in the game is a plain square; an explosion has all eight layers; the caps
hold in a long fight (checked by counting alive particles over a two-minute bot match).

**Stage 3. Vehicles.** The new parts for all 36; roofs in paint; wheels that roll and steer;
lean, dip and bounce; brake lights; the four damage stages and the wreck. Done when: each of
the 36 can be named from a screenshot at driving height by somebody who has the table in 8.2;
a car costs no more than 4 draws.

**Stage 4. Light.** Dusk and night; lamps, windows, headlights, sirens on the ground; the blot
shadows at quality 0. Done when: a full match at night can be played without losing sight of
an enemy who is on screen.

**Stage 5. Streets, buildings and districts.** Kerbs, crossings and street marks; ground
floors, doors, awnings, window patterns, roof furniture; trees and water; district dressing.
Done when: a screenshot from each kind of district can be told from the others.

**Stage 6. Finer detail, last.** Pickups as objects; the P3 animations; far versions tuned;
whatever the earlier stages showed to be missing.

After every stage: the three questions of section 20, the measurements of section 16, a build,
a deploy, and a look on a real phone.

---

## 19. Open decisions for the owner

These are choices of taste that the lab is meant to settle. Each has a recommendation.

1. **Smoke as faceted puffs or as soft see-through sprites.** Recommended: puffs. They suit
   the look and are cheaper on phones. The lab shows both.
2. **Night: a setting per map, a choice when making a match, or random.** Recommended: a
   choice when making a private match, and by rotation in public ones, the same for everybody
   in the match.
3. **The dark vest on players.** Settled 2026-12-20: dropped by the owner. Recommended was: yes. It is the cue that separates players from
   pedestrians when the ring is hidden by a car or a kerb.
4. **How much blood.** Recommended: as little as now, a small burst and a small mark. It
   keeps the tone a toy city.
5. **Outlines.** A dark line drawn round every person and vehicle would help reading further,
   at some cost and a more cartoon look. Recommended: no, and look again after stage 1 if
   people are still hard to pick out on a phone.
6. **Hair and skin variety.** Recommended: yes, six of each, picked from the seed.
7. **Whether the people of the city should be slightly smaller or duller than players.**
   Recommended: the same size, and their clothes kept in the city layer's brightness, which
   they mostly already are.

---

## 20. Rules for anyone changing the look later

1. **Try it in the lab first.** Nothing changes how the game looks without being seen in the
   lab beside what it replaces, from the play camera, at phone size.
2. **Ask the three questions.** Can the screen still be read instantly? Does the page still
   load in a few seconds? Does it still run on a phone? If any answer is no, the change took
   something away, however good it looks close up.
3. **Judge from the play camera.** Never from a close-up. If a detail cannot be seen at
   phone size on foot, it does not exist; take it out.
4. **Add movement before adding detail.** A thing that leans, bounces or settles looks better
   than the same thing with twice the triangles.
5. **Keep the layers apart.** Ground quiet, city in the middle, actors brightest. No new
   colour near the reserved ones.
6. **One idea per thing, on top.**
7. **Drawing only.** If a change to the look seems to need a change to the simulation, stop
   and raise it; it is a different kind of change and has its own tests.
8. **Measure.** Triangles, draws, script size and frame rate, before and after, in the commit.
9. **Do not drift from the approved lab.** A new vehicle, person or prop is built from the
   same pieces, at the same level of detail, in the same palette, and is added to the lab
   beside its neighbours before it is added to the game.
