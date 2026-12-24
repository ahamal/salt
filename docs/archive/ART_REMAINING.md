# Art: everything that is left

> **Archived 2026-12-22. Kept for the record, not kept up to date.** The list of art work as it stood on 2026-12-18; most of it is now in the game. The rules in force are in [ART.md](../ART.md).

Written 2026-12-18. Companion to `docs/archive/ART_DIRECTION.md` (the look and its rules). This
document lists every piece of art work not yet done, in the order it will be done, with
enough detail to build each piece without asking again. Nothing is left out on purpose: if
something is missing from here, that is a mistake to be corrected here first.

---

## Status: what is in the lab now (2026-12-18)

Blocks 1 to 10 of section 2 have been built in the lab, in yards to the east of the first
stage, each with a station in "Go to": Pickups, Line-up, Projectiles, Street 2, Ground,
Junction, Shapes, Plants, Effects 2, Vehicle states, Places. Two buttons under "Props and
car": **Pictures** (the picture set at three sizes) and **HUD** (the interface over the
stage). The check sheet has 219 items and the tests find nothing.

Code: `src/render/art/icons.ts` (pictures), `items.ts` (pickups, projectiles, car weapons),
`street.ts` (props, edges, broken states), `ground.ts` (surfaces, junction, shapes, plants,
water), `places.ts` (place dressing, beach set), new methods in `fx.ts` and new poses in
`people.ts`; `src/lab/extra.ts` (the yards) and `src/lab/hudlab.ts` (the interface page).

**Built but waiting for the owner's eye:** everything above. None of it has been judged.

**Built on 2026-12-19, after the first pass left them out:**

- People: the arrested pose (face down, hands behind the head), the dip of the hands when
  one weapon is changed for another, the lean into a start and back on a stop; the doctor's
  coat, the lifeguard's float, the vendor's apron, the mechanic's overalls.
- Vehicles: a driver's door that opens (its own piece, hinged at the front, with a dark way
  in behind it); an abandoned car; the news van's dish turning, the fire engine's ladder
  rising, the tow truck's boom lifting with its hook hanging plumb.
- A "Shore" yard: a marina with moored boats and a slip, a tree struck by a car (it shakes
  and sheds leaves), a car sinking nose first, and what lies beyond the map (the sea paling
  to a horizon and a line of low hills).
- The interface page's "Screens" button steps through nine screens: front, practice
  options, waiting room, settings, how to play, paused, the map, end of match, connection
  lost.
- A "Camera shake" switch beside the camera buttons, off to begin with.
- The new yards have been looked at by night. Place signs are now lit. People standing in
  the new yards are very dark at night, because those yards have no street lamps: that is
  a matter for the light stage (13.7), not for the figures.

**Now in the game as well:** the poses for arrest, burning, climbing out of water,
ladders, the three steps at a car door, riding a roof, winded, helping, gawking, a guard at
rest, a builder or mechanic at work and a skater are chosen from the character's state in
`src/render/chars.ts`.

Place buildings (2026-12-19): each named place that has a building now has its own, built by `hall()` in `src/render/art/places.ts` from the same parts as the flats and walk-ups (plinth, framed windows with sills and lintels, a real door and steps, courses, cornice, parapet, roof furniture, side and back windows, windows lit at night). The grey stand-in block is gone. The church is drawn by hand. The driver's door on vehicles is now the whole door with its window, and the doorway shows the inside.

**Still not built:** only the passenger doors and a van's sliding door (one driver's door
is all a car has); a bus's doors are painted on.

One thing reached the game as a side effect: the flamer and the electro gun now have their
own models in a player's hands (before, an SMG and a pistol stood in).

---

## 0. The agreed approach

1. **All shared assets go into the lab first.** Everything except buildings: people,
   weapons, pickups, vehicles and their states, street furniture, ground, plants, water,
   effects, place dressing, and the interface. These are the same on Saltmarsh and Miami.
2. **Buildings are per level.** The building *engine* and its plain parts are shared; the
   kinds, styles and district rules are a pack per city (New York style for Saltmarsh and
   Miami; a Kathmandu pack later, where the story will move).
3. **Nothing goes into the game before the owner has seen it in the lab.** People were the
   first to go in (section 1).
4. **Every item goes on the check sheet** and is scanned before it is shown.

### Standing rules (from the owner, all recorded in ART_DIRECTION 17)

- Only unambiguous parts: a part goes on only if anybody would name it at a glance.
- No more polygons for their own sake; strength comes from heavy plain shapes.
- Unambiguous does not mean bare.
- A van is one piece under one roof.
- A raised door means a raised floor.
- Where two colours meet on a face, one stands at least 0.004 proud of the other.
- Wall colours stay quiet so that a building reads as background.
- Anything that sticks out more than a quarter of a block is solid in the simulation or is
  left off.
- A pose is worked out only from what a network client is also told.

### What "done" means for a lab item

It is drawn in the lab at a named station; it has a name tag; it is on the check sheet with
its expected size taken from the simulation's own table where there is one; the tests find
nothing (touches nothing, floats or sinks, off-centre, wrong size, a head through a roof,
two colours on one surface); it has been looked at in the three flat views and from the
game's camera height, by day and at night; the triangle count is noted.

---

## 1. Where things stand today

| Area | In the lab | In the game |
|---|---|---|
| People: the figure, 8 looks, 6 hats, P1 animations | Yes, approved | Yes (2026-12-18), all 23 kinds dressed |
| Weapons in the hand: pistol, SMG, shotgun, rocket launcher, molotov, grenade | Yes | Yes |
| Vehicles: all 36 | Yes, checked | No. The game still draws the old ones |
| Props: lamp, bin, bench, hydrant, bollard, fuel barrel, cone, crate | Yes | No |
| Fences: picket, rail, wall, mesh at jumping height | Yes | No (needs a simulation change) |
| Trees: round, palm | Yes | No |
| Effects: muzzle flash, tracer, shell, hits, sparks, explosion, fire, smoke, splash, water jet, scorch | Yes, approved with changes | No |
| Time of day: day, dusk, night | Yes | No |
| Names and arrows over players | Yes, settled (blink when close) | No |
| Buildings: nine kinds, 19 styles | Yes | No |
| Interface | Names and arrows only | The older interface |

Check sheet: 90 items, all passing.

---

## 2. Order of work

| # | Block | Section |
|---|---|---|
| 1 | The picture set (2D icons), pickups, the two missing weapons | 3 |
| 2 | People: the full line-up, the missing poses | 4 |
| 3 | Projectiles and car weapons | 5 |
| 4 | Street furniture, edges, broken states | 6 |
| 5 | Ground, a junction, stairs and ramps | 7 |
| 6 | Plants, water, the beach | 8 |
| 7 | Effects still missing | 9 |
| 8 | Vehicle states: damage, doors, lights, flying, afloat | 10 |
| 9 | Place dressing: the 28 kinds of named place | 11 |
| 10 | The interface: a lab page | 12 |
| 11 | Into the game, stage by stage | 13 |
| 12 | Buildings: the engine, then the levels | 14 |
| 13 | Kathmandu | 15 |

Blocks 1 to 10 are lab work. One commit per block, the check sheet clean at each.

---

## 3. The picture set, pickups and the missing weapons

### 3.1 The picture set (new: the owner's direction of 2026-12-18)

One set of flat 2D pictures, drawn once and used in three places: the weapon panel of the
interface, the top of every pickup box, and the kill messages. This replaces the letters on
today's pickup tiles ("SM", "MO", "+") and replaces the plan in ART_DIRECTION 14.2 of a
separate 3D model for every pickup.

**How they are drawn.** In code on a canvas, like everything else: no image files. Each is
a bold silhouette with a dark outline 6% of its width, two or three flat colours, and one
lighter stripe as a highlight. Drawn at 128 × 128 and scaled down. Side view, pointing
right. Our own designs in our own palette.

**The 16 pictures:**

| # | Picture | What it shows | Family colour |
|---|---|---|---|
| 0 | Pistol | Short slide, grip, trigger guard | Pale yellow |
| 1 | SMG | Boxy body, long magazine, short barrel, stub stock | Pale yellow |
| 2 | Shotgun | Long barrel, pump grip, wooden stock | Pale yellow |
| 3 | Rocket launcher | Tube with a flared back, the rocket's nose showing | Pale yellow |
| 4 | Flamer | Tank, hose, nozzle with a small flame | Pale yellow |
| 5 | Molotov | Bottle with a burning rag | Pale yellow |
| 6 | Grenade | Round body, lever, pin ring | Pale yellow |
| 7 | Electro | Two-pronged gun with a spark between the prongs | Pale yellow |
| 10 | Health | White case with a red cross | Red |
| 11 | Armour | A vest | Grey-blue |
| 12 | Invulnerable | A shield | Yellow |
| 13 | Invisible | A figure in a dotted outline | Lilac |
| 14 | Double damage | Two bullets side by side | Pink |
| 20 | Car guns | A pair of barrels on a mount | Teal |
| 21 | Car mines | A disc with studs | Teal |
| 22 | Oil slicks | An oil can with a drop | Teal |

(The numbers are the game's own pickup numbers.)

Also in the set, for the interface: a wanted star (filled and empty), a skull for kill
messages, a car and a person for "run over" and "killed by", a flag for capture, a crown
for the leader, a heart and a shield for the bars.

**In the lab:** a sheet (button "Pictures") showing all of them at 128, 48 and 24 pixels on
dark and on light, to prove they read small.

### 3.2 Pickups

A pickup is a low box about 0.5 across (0.75 for car items, as now) with the picture on its
top face and a rim in the family colour. It turns and bobs as today's tile does, sits on a
soft round glow in the family colour, and still rises over a car parked on it.

- The box: 0.5 × 0.16 × 0.5, dark navy sides, a rim 0.03 wide in the family colour, the
  picture on a pale face on top.
- Glow: a soft blot on the ground, 0.7 across, in the family colour, steady, faint.
- **In the lab:** all 16 in a row at a "Pickups" station, turning; one sitting under a
  parked car to show the rise.
- **Check sheet:** 2 items (small box, large box).

### 3.3 The two missing weapons in the hand

| Weapon | Shape | Held |
|---|---|---|
| Flamer | A fat tube 0.3 long with a nozzle, a small tank under it, a hose to a tank on the back | Two hands, low at the hip, like the SMG but lower |
| Electro | A stubby body with two prongs 0.1 long at the front and a coil round the middle | Two hands, like the SMG |

Each needs an entry in the hold table (where it sits, where each hand goes, no kick), and
the steady 5 degree lean and 0.01 shake while firing (ART_DIRECTION 7.3, marked P2).
**Check sheet:** 2 items (group "Holding").

---

## 4. People

### 4.1 The full line-up

All 25 in a row at the "People" station, each with a name tag, each on the check sheet:
player, officer, tactical officer, and the 23 kinds.

| # | Kind | Hat | Carries | Marks |
|---|---|---|---|---|
| 0 | Local | none | nothing | |
| 1 | Office worker | none | case | |
| 2 | Tourist | sun hat | camera | short sleeves, shorts |
| 3 | Beachgoer | none | board | short sleeves, bright shorts |
| 4 | Jogger | headband | nothing | short sleeves, shorts |
| 5 | Old-timer | sun hat | nothing | grey hair, stoop |
| 6 | Student | none | pack | |
| 7 | Shopper | none | bag | |
| 8 | Dock worker | hard hat | nothing | short sleeves |
| 9 | Builder | hard hat | tools | short sleeves |
| 10 | Mechanic | cap | tools | |
| 11 | Air crew | officer's cap | case | |
| 12 | Street vendor | cap | nothing | short sleeves |
| 13 | Skater | helmet | nothing | short sleeves; a board under the feet |
| 14 | Islander | sun hat | nothing | short sleeves |
| 15 | Tough | headband | pistol when fighting | |
| 16 | Security guard | cap | pistol when fighting | badge |
| 17 | Beat officer | officer's cap | pistol when fighting | |
| 18 | Doctor | none | clipboard | white legs |
| 19 | Paramedic | none | red bag | pale band |
| 20 | Firefighter | helmet | nothing | pale band |
| 21 | Priest | none | nothing | white collar |
| 22 | Lifeguard | cap | nothing | bare chest, red shorts |

Already built in the game but never shown: tools, bag, board, clipboard; the pale band,
collar and badge. Each of the four carried items is to be checked for floating or passing
through the leg while walking.

Still to design: the doctor's white coat (today only white legs), the lifeguard's whistle
or float (today nothing says lifeguard but red shorts), the vendor's apron, the mechanic's
overalls (one colour top and legs is all there is now).

### 4.2 Animations not yet built

From ART_DIRECTION section 7. P1 is done. Everything below is not.

**Movement**

| Animation | Driven by | What happens |
|---|---|---|
| Winded | `winded` | Run at the lower speed, shoulders heaving, head down 10 degrees, arms loose |
| Start and stop | change in speed | Lean 6 degrees into a start, 4 back on a stop, for 0.12 s |
| Fall | off the ground, dropping faster than 3 a second | Arms up 60 degrees, legs trailing, body tilted forward |
| Hard landing | a fall that stuns | Down on one knee and one hand for the stun |
| Ladder | `climb` | Facing the ladder, hands and feet alternating, three steps a second, reversed going down |
| Climb out of water | `mantleT` | Hands on the bank, push up to the waist, one knee over, stand |
| Riding a car roof | `onCar` | Knees bent, arms out, leaning against the car's acceleration |

**Weapons**

| Animation | Driven by | What happens |
|---|---|---|
| Change weapon | `wp` changes | Both hands dip to the hip for 0.12 s and come up with the new shape |
| Flamer and electro firing | fire held | No kick; a steady lean and a small shake |
| Tackle | sprinting into somebody | Shoulder drops, body dives 30 degrees for 0.2 s, back into the run |
| Reload for other players | needs the server to say so | Same reload as your own (see 13.1) |

**Being hurt**

| Animation | Driven by | What happens |
|---|---|---|
| Body fades | 2 s before removal | Sinks 0.1 and fades instead of vanishing |
| On fire | `burnT` | The run with both arms flailing overhead |
| Arrested | `arrestT` | Face down, hands behind the head; today it is the plain knocked-down pose |

**Cars**

| Animation | Driven by | What happens |
|---|---|---|
| Open the door | `door` 2 | Stops side-on, near arm reaches to the door |
| Drag the driver out | `door` 3 | Plants both feet and hauls back; the driver lands knocked down |
| Get in | `door` 4 | Turns, ducks, steps in with the near leg; today it only shrinks |
| Get out | `door` 5 | The reverse; bailing from a moving car ends in the roll |
| Driving an open car, bike or boat | the vehicle's driver | Hands on the wheel or bars, leaning into turns. Built for the lab's vehicles; not in the game |

**The people of the city**

| Animation | Driven by | What happens |
|---|---|---|
| Stand at a post | `mode` post | A look round every 3 to 6 s; builders and mechanics bend to their work |
| Sit on a bench | `sit` at a bench | Thighs forward, shins down, hands on knees. (Sitting on a towel with legs out is built) |
| Gawk | temper `gawk` | Facing the trouble, camera raised to the face |
| Report | temper `report` | A hand at the ear, backing away |
| Help | `kneel` | On one knee beside somebody hurt, arms working; today it is the cower pose |
| Guard at rest | guard, not fighting | A hand at the hip |
| Skate | Skater | One foot on the board, the other pushing every second stride |

**In the lab:** each of these added to the animation strip with its name and note.

---

## 5. Projectiles and car weapons

| Item | Shape | Size | Notes |
|---|---|---|---|
| Rocket | Olive body, dark nose, four fins | 0.3 long | Smoke trail and a flame at the tail (effects, 9) |
| Tank shell | Brass, pointed | 0.2 long | A streak, mostly |
| Grenade in flight | The grenade from the hand | 0.08 | Tumbling; a blinking red point in the last half second |
| Molotov in flight | The bottle, rag alight | 0.1 | Tumbling, a small flame trailing |
| Mine | A dark disc with studs and a red light | 0.36 across, 0.08 high | The light blinks; it sits flat on the road |
| Oil slick | An irregular dark blot with a rainbow edge | 1.2 across | Flat on the road, like the scorch marks |
| Car machine gun | A pair of barrels on a low mount | 0.5 long | Sits on the bonnet or roof; a place for it on each of the 36 |

The lab shows each on its own and, for the car gun, mounted on a sedan, a van, a pickup and
a sports car to prove one mount fits them all. **Check sheet:** 6 items.

---

## 6. Street furniture, edges and broken states

### 6.1 Props still to draw

Sizes are the simulation's (`src/sim/data/props.ts`), length × height × width.

| Prop | Size | Design |
|---|---|---|
| Sign | 0.08 × 1.4 × 0.08 | A post with a plate: five plates (stop, no entry, one way, parking, a street name) |
| Planter | 0.58 × 0.5 × 0.58 | A concrete box with a shrub; cannot be moved |
| Barrel | 0.45 × 0.7 × 0.45 | Grey steel, two hoops; rolls when pushed |
| Dumpster | 1.5 × 0.8 × 0.8 | Green, a sloped lid in two halves, small wheels, side bars |

Also needed, not in the props table because the world draws them:

| Item | Design |
|---|---|
| Traffic light | A pole at the corner with an arm over the road and a head of three lamps facing each approach; today a single floating cube that turns red or green. Red, amber, green |
| Billboard | Two posts and a board 3 wide, with the text and colours the map gives it; lit from below at night |
| Place sign | The name board over a named place's door (police, hospital, bank and the rest): the word in a plain face on a band in the place's colour |
| Bus stop | A post with a round plate and a small shelter with a bench |
| Parking meter, post box, phone box, newspaper box | One each; small things that make a pavement read as a pavement |
| Manhole and drain covers | Flat, dark, on the road and at the kerb |

### 6.2 Edges

The simulation has six edge types. Each needs its drawing in the new style.

| Edge | Height | Design |
|---|---|---|
| Rail | 0.5 | Two bars on posts; the jumpable one |
| Fence | 1.0 | Wooden boards, or wire mesh by district |
| Iron fence | 1.0 | Upright bars with a top rail and points |
| Wall | 1.0 | Brick or block with a cap |
| Ladder | a storey | Two rails and rungs, standing 0.1 off the wall, with a hoop at the top |
| Door | a storey | A leaf in a frame; opening and shut |

The lab's four fences are at 0.5 (jumping height). The game's fence, iron fence and wall
are 1.0 and cannot be jumped. Making some fences jumpable is a change to the simulation
(13.6).

### 6.3 Broken states

Every prop that breaks needs a broken drawing and the pieces that fly (ART_DIRECTION 10.7).

| Prop | Broken |
|---|---|
| Lamp post | Snaps 0.3 up; the post falls along the car's direction; the head's light goes out with sparks |
| Sign | Bends flat at the base |
| Bin | Tips, lid off, litter scattered |
| Bench | Two halves, slats loose |
| Hydrant | Sheared off; a jet of water 2 high that lasts, wetting the ground |
| Crate | Six planks |
| Fuel barrel | Explodes; a scorched shell left |
| Planter, bollard | Do not break |
| Barrel, dumpster, cone | Do not break; they are pushed |

**In the lab:** the "Props and car" control already knocks props over; it gains every prop
above and a "break" button for each. **Check sheet:** about 20 items.

---

## 7. Ground

### 7.1 Surfaces

The game has these ground materials. Each needs a colour, a side colour and, where it
helps, a faint pattern (joints, planks, cobbles) drawn as thin lines, not as a picture.

| Surface | Pattern |
|---|---|
| Road | Plain; patches and stains, faint |
| Pavement | Joints a block apart |
| Parking | Bay lines |
| Alley | Plain, darker, stains |
| Plaza | Large square slabs |
| Cobble | Small offset stones |
| Gravel | Speckle |
| Grass | Two tones in soft patches |
| Sand | Plain, a wet darker band at the water |
| Dirt | Plain |
| Wood deck | Planks |
| Metal deck | Plates with rivets |
| Roof tar | Plain, dark |
| Roof gravel | Speckle |
| Tile | Rows |
| Ballast (rail bed) | Speckle, dark |
| Grate | A mesh you see through |
| Glass | Pale, with a highlight streak |
| Brick, whitewash, gilt, timber, stone | Wall and temple materials; each a colour and a course line |
| Pool | Pale blue water in a white rim |
| Container | Ribbed sides, six colours, door bars at one end |

**In the lab:** a "Ground" station with a swatch of each, 3 × 3 blocks, labelled, with a
figure standing on each for scale and contrast.

### 7.2 A junction

One four-way junction built as the game would lay it out, to show street marks together:
kerbs, a crossing on each arm, stop lines, turn arrows, a centre line, lane dashes, parking
bays on one arm, kerb paint (yellow no-parking, red at the hydrant), two covers and a
drain, traffic lights at the corners, and cars waiting at them.

### 7.3 Shapes

| Shape | What to show |
|---|---|
| Stairs | A flight between two levels, with treads drawn, and a rail |
| Ramp | A straight ramp with its yellow edge, and a car on it |
| Half block, kerb step | The step a person climbs without jumping |
| Slope cells | A small hill and a hip roof, to show the smooth shading |
| Curved road | One bend with its marks following it |
| Bridge and underpass | A road over a road, with the cutaway when the player is underneath |

---

## 8. Plants, water and the beach

| Item | Design |
|---|---|
| Conifer | The game's tree today is a cone on a box; redrawn as two stacked faceted cones on a trunk |
| Round tree | Built |
| Palm | Built |
| Shrub | A low faceted lump, three sizes |
| Hedge | A long box of leaf, clipped; an edge type in rich districts |
| Flower bed | A low border with dots of three colours |
| Tree knocked by a car | Leaves shake and a few fall (trees do not break) |
| The sea | Deeper colour away from the shore, the broken foam line already approved, a slow swell |
| Beach | Sand, the wet band, towels, parasols, loungers (11) |
| Pier | Wooden deck on posts, a rail, a lamp, a boat tied up |
| Boat ramp and marina | A slip into the water; boats moored |
| Pool | White rim, pale water, a ladder |
| River or canal edge | A stone bank with a rail |
| Beyond the map | What is seen past the edge: open sea with a horizon tone, or low hills |

---

## 9. Effects still missing

Built on the four particle kinds that exist (puff, streak, flash, chunk).

| Effect | When | What |
|---|---|---|
| Flamer jet | Firing the flamer | A cone of orange puffs turning to dark smoke at 3 blocks, lighting the ground |
| Electric arc | Firing the electro | A jagged pale line from the gun to the target, redrawn every frame, forking once; sparks at the far end |
| Rocket trail | A rocket in flight | A flame at the tail and a line of pale puffs |
| Molotov and grenade in flight | Thrown | A small flame; a blinking point |
| Glass breaking | A glass block or a car window shot | Pale chunks falling, a tinkle of streaks |
| Blood mark | Somebody killed | An irregular dark red blot that fades (the same treatment as scorch marks: not a neat disc) |
| Burning person | `burnT` | Flame puffs rising from the body, dark smoke above |
| Double damage glow | `ddT` | A pink shimmer rising from the figure |
| Revive and pickup sparkle | Those events | Green or family-coloured points rising |
| Tyre smoke | A skid | Pale puffs from the rear tyres |
| Skid marks | A skid | Two dark lines that fade over 20 s |
| Dust | Driving on dirt, sand or gravel | Tan puffs behind the wheels |
| Exhaust | Idling and pulling away | A faint puff at the tailpipe |
| Damage smoke, burning car | Damage stages | White wisps, then grey, then black with flame (shown on one sedan; needed on all) |
| Wake | A boat moving | A widening V of pale foam |
| Sinking car | A car in water | Bubbles, then gone |
| Burst hydrant | A hydrant broken | The jet, and wet ground |
| Car hitting something | A crash | Sparks and a puff at the point, glass if hard |
| Prop pieces | Each break in 6.3 | The chunks named there |
| Horn, door, call | Those events | Nothing drawn; listed so that nobody looks for them |

**In the lab:** a button for each at the "Effects" station; the particle count shown, with
the caps of ART_DIRECTION 16 held.

---

## 10. Vehicle states

All 36 models exist. What is missing is everything they do.

| State | What to show in the lab |
|---|---|
| Four damage stages and the wreck | On one of each body family: car, van, truck, bus, bike, tank, helicopter, boat. Dents as darker panels, a hanging bumper, smoke, flame, then the black shell |
| Doors | Driver's door opening and shutting on a sedan, a van's sliding door, a bus's folding doors, the pickup's tailgate left alone |
| Headlights, tail lights, brake lights, reversing lights | On every model at night: prove each has them in the right place |
| Sirens | Police car, police bike, armed van, ambulance, fire engine: the bar flashing, and the coloured light it throws on the ground at night |
| Taxi sign | Lit at night, off when carrying somebody |
| Helicopter | Rotors turning at flying speed, lifting off, tilting forward, its shadow and landing ring |
| Boats | Riding the swell, bow up at speed, the wake |
| Bikes | Leaning into a turn with the rider |
| Tank | Turret turning apart from the hull; the gun kicking back on a shot |
| News van dish, fire engine ladder and water gun, tow truck boom | Each moving |
| Ice cream van, bus | Windows lit at night |
| Roofs | Seen from the game's height: every roof distinct enough to name the car |
| Driver and passengers | Seen through the glass: the new figure seated, in the driver's colour |
| Mounted car gun | From section 5 |
| Parked and abandoned | Lights off, a door ajar for an abandoned one |

---

## 11. Place dressing

The game has 28 kinds of named place. A place is a building or a lot with a sign and a few
things that say what it is. The building comes from the level's pack; the dressing below is
shared and is props.

| Place | Dressing |
|---|---|
| Police station | Blue lamp at the door, parked police cars, a flag |
| Hospital | Red cross sign, an ambulance bay with a canopy |
| Fire station | Wide red doors, a hose tower, a bell |
| School | A yard with a hoop, a bus bay, a flag |
| University | A lawn, a clock, bicycle racks |
| Bank | Columns, a cash machine |
| Court | Wide steps, columns |
| City hall | A clock, flags, a plaza |
| Museum | Banners, a statue |
| Church | A cross, a bell, arched windows |
| Cemetery | Headstones in rows, an iron fence, a gate |
| Gas station | A canopy on four posts, two pump islands, a price sign, a shop |
| Body shop | Roller doors, a car on a lift, tyres stacked, a spray booth sign |
| Car dealer | A row of cars with flags on a line above them, a glass front |
| Mall | A wide glass entrance, a sign tower, trolley bays |
| Motel | A sign on a tall pole, numbered doors, a small pool |
| Building site | A fence of boards, a crane, a cabin, sand heaps, a skip |
| Substation | Transformers behind mesh, warning signs |
| Bus depot | Bus bays, a shelter, a ticket hut |
| Skate park | A half pipe, a rail, a box |
| Radio tower | A lattice mast with red lights |
| Beach bar | A thatched hut, stools, parasols, a board of drinks |
| Golf course | A green with a flag, a bunker, golf carts |
| Night club | A canopy, a rope line, a lit sign |
| Diner | The lab's corner cafe |
| Market | Stalls with striped covers, crates of fruit |
| Cinema | A marquee with bulbs, posters |
| Billboard | In 6.1 |

Beach set, for Miami: towel (built in the game), parasol (built for the cafe), lounger,
lifeguard tower, volleyball net, surfboards stood in the sand, a shower post.

**In the lab:** a "Places" station with each set laid out on a small lot, labelled.

---

## 12. The interface

To be designed on a lab page and approved before it goes in. Rules from ART_DIRECTION 14.3
stand: salt white, signal orange, deep navy; a heavy italic face for titles and numbers; a
monospace face for labels; dark, square-cornered, thin-lined panels.

### 12.1 In a match

| Element | Today | To design |
|---|---|---|
| Weapon panel | The weapon's name and ammo in words, bottom left | The weapon's picture (3.1), the rounds in the magazine and in reserve, a reload sweep; the next and previous weapon as small pictures |
| Health and armour | Two bars with labels | Bars with a heart and a shield; a flash and shake when hit; low health pulsing |
| Stamina | Not shown | A thin bar under the player or at the panel, seen only while it is being used |
| Power timers | A line of text ("INVULNERABLE 1") | The power's picture with a ring that empties |
| Scoreboard | Names and scores, top left | Kept; the leader marked; teams grouped; your own row lit |
| Timer and wanted stars | Top centre | Kept; stars as pictures, blinking while the level is about to drop |
| Minimap | Round, bottom right | New colours to match the ground; pictures for pickups, places and players; a north mark; capture zones |
| Kill messages | Text | Killer, a picture of how (weapon, car, fire, water, fall), victim; in their colours |
| Target bracket and its health colour | Kept as it is | |
| Names and arrows | Old arrows | The lab's: steady, blinking three times a second inside 12 blocks |
| Throw path, capture rings, landing ring | Kept as they are | |
| Pickup message | Text | The picture and the amount ("+90") rising from the pickup |
| Hurt, from which side | Camera shake | A red arc at the edge of the screen towards the shooter |
| Announcements | "DEATHMATCH · GO" | Kept in the display face; the same for round start, lead taken, last minute, winner |
| Getting in a car | Nothing | A small prompt at a car you can take |
| Calls ("Nice one") | Text | A bubble over the player's name |
| Touch controls | Sticks and buttons | Restyled to the panels; the weapon button showing the weapon's picture |
| Network marks | Ping and a problem mark | Kept; restyled |

### 12.2 Screens

Front screen (done, kept); practice options; waiting room; settings (the feel sliders);
how to play; pause; the map; end of match (the table, the winner, play again); connection
lost. Each to be looked at once against the panels' rules and corrected where it differs.

### 12.3 In the lab

A "HUD" button that lays the whole in-match interface over the lab's stage with dummy
values, with controls to step through the eight weapons, drop health, start a reload, gain
a power, take a kill, and switch to the phone layout.

---

## 13. Into the game

Each stage: build, measure (draws, triangles, frame time, on the busiest street), run every
test, play a bot match, and only then commit. Deploying is the owner's call each time.

### 13.1 People: what stage 1 still owes

- Two browser tabs against a real match server, to watch a remote player (cannot be done
  from the development machine; needs a deploy).
- The server telling clients when another player is reloading (one more flag in the
  character record).
- The poses of 4.2.
- A look on a real phone.

### 13.2 Pickups, weapons, names and arrows

Small, all near the player. Replace the lettered tiles with the boxes of 3.2; the two new
weapons in the hand; the lab's names and arrows in place of the old arrows.

### 13.3 Vehicles

Replace `makeCar` with the lab's models for all 36. Wheels that roll and steer; lean, dip
and bounce from the simulation's own speed and steering; lights; sirens; the four damage
stages and the wreck from the car's health; doors from the door steps; the new figure as
driver; rotors, turrets and booms from their state. A car is to cost no more than 4 draws.
The game's flicker check and the lab's check sheet both clean.

### 13.4 Effects

Replace every plain square particle. Each simulation event gets its effect: shot, boom,
hit, crash, splash, blood, revive, break, prop, wreck, pickup, arc. The caps hold over a
two-minute bot match.

### 13.5 Props, edges, plants

Replace the prop boxes, the edge drawings and the trees. Broken states from the prop's
state. Traffic lights on poles.

### 13.6 Changes outside the drawing

These touch the simulation or the network and so need their own care and tests.

| Change | Why |
|---|---|
| A jumpable fence | The lab's fences are 0.5; the game's are 1.0 |
| Other players' reloads sent to clients | To show them |
| Fire escapes that can be climbed, if wanted | A ladder edge per landing |
| Solid stoops, raised floors, pitched roofs | Section 14 |
| A day and night setting per match | Light, 13.7 |

### 13.7 Light

Day, dusk and night as a setting of the match. Lamps, lit windows, headlights and sirens on
the ground. Blot shadows at the lowest quality. Done when a whole match at night can be
played without losing sight of an enemy who is on screen.

### 13.8 Ground and streets

Surface colours and patterns; kerbs, crossings, arrows, bays, covers; water and shore.
Drawn from what the maps already hold, so no map changes.

### 13.9 The interface

From the approved lab page.

---

## 14. Buildings and levels

### 14.1 The engine (shared)

`makeBuilding` takes a kind, a seed and a fixed footprint. It is to take a width, a depth
and a number of floors, and repeat its bays to fit. Each kind states the smallest and
largest lot it suits. Shared parts stay shared: windows, doors, stoops, balconies, fire
escapes, cornices, pipes, awnings, shop fronts, name boards, roof furniture.

Still missing from the New York pack: corner buildings, L-shaped buildings, a building
with a passage through it, a multi-storey car park, a tower over 8 floors, landmarks.

### 14.2 Skinning the present maps

Dress the solid boxes Saltmarsh and Miami already have: each building picks a kind and
style from its district, size and seed. Parts that need solid shape are left off. No map
changes, no new checksums. This shows the look in the game and what a full city costs.

### 14.3 New stamps, on a test map

Typed lots in the map generator, each writing both the solid shape and a record (kind,
style, seed) for the renderer:

| Stamp | Solid shape it adds |
|---|---|
| Terrace row (walk-ups, townhouses) | Lots wall to wall; stoops as stair cells; a raised ground floor; the fenced strip |
| House with a garden | A pitched or hipped roof as slope cells; a picket fence; a garage |
| Villa | A terrace level; a pool; a patio |
| Warehouse | A loading dock platform with steps; a saw-tooth roof |
| Shop parade | Awnings (not solid); a parapet |
| Corner cafe | A terrace with tables as props |
| Office | A set-back top; a roof with rails where it is a public place |

Proved on a small test map before any city is touched.

### 14.4 District rules

Which kinds, styles and colours go in each kind of district: centre, beach, old, industrial,
suburb, rich, park, airport. Miami's fronts in the seaside pastels the palette already has.

### 14.5 Regenerating Saltmarsh and Miami

Rerun both recipes with the new stamps. New checksums; navigation, spawn points, parking
spots and pickups all move; the map and determinism tests get new baselines; the bots are
soak-tested on the new maps.

### 14.6 Decisions the owner has still to make

- Fire escapes: decoration, or climbable to the roof?
- Roof furniture: solid cover, or small and passable?
- Jumpable fences: yes or no, and which kinds?

---

## 15. Kathmandu

Where the story will move. The same engine, a pack of its own, designed in the lab first.

| Kind | What makes it read |
|---|---|
| Newari brick house | Red brick, dark carved wooden windows with one wide bay in the middle floor, low doors, a tiled roof with deep eaves on struts |
| Modern concrete house | A painted frame in pastel colours, a shop shutter at the street, balconies on every floor, a flat roof with a black water tank, solar panels, rebar left standing |
| Shop-house row | Roller shutters, crowded signboards, goods on the pavement, wires overhead |
| Courtyard block | Houses round a shared yard with a small shrine, entered by a low passage |
| Pagoda temple | A stepped brick plinth, two or three tiered roofs, a gilt pinnacle |
| Landmarks | Stupa, shrines, rest houses, stone water spouts: designed by hand |

The proto Kathmandu map already holds the solid shapes for the temple kinds. Beyond
buildings the pack needs its own mix of vehicles (motorbikes, microbuses, small taxis,
three-wheelers, decorated trucks), people, and street dressing (prayer flags, wires,
vendors' carts, street dogs, cows). Its lots are cut from crooked lanes and courtyards, not
a grid, so its generator rules are its own.

---

## 16. Not art, but touched by it

- **Sound.** New animations (steps, reloads, landings, doors) will make missing sounds
  more noticeable. Nothing here covers them.
- **Reference pictures.** `docs/art/` was to hold a screenshot of each approved lab
  station. None has been saved.
- **Budgets.** ART_DIRECTION 16 gives them; none has been measured in the game beyond
  people (1.6 ms a frame for 32).
- **The deployed build's size.** To be measured again after each stage.
- **Phones.** No stage has been looked at on a real phone.
- **The lowest quality setting.** Every new thing needs its cheaper form: fewer particles,
  blot shadows, pickups' glow off.

---

## 17. Counts

| Block | New things |
|---|---|
| Pictures | 16, plus about 10 for the interface |
| Pickups | 2 boxes, 16 faces |
| Weapons in the hand | 2 |
| People | 25 in the line-up; about 25 animations |
| Projectiles and car weapons | 7 |
| Props and street items | about 14, plus 8 broken states |
| Edges | 6 |
| Ground surfaces | 26 |
| Plants and water | about 14 |
| Effects | about 20 |
| Vehicle states | about 15, across 36 vehicles |
| Place sets | 28, plus the beach set |
| Interface elements | about 18, and 9 screens |
