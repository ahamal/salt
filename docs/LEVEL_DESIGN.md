# Level design handbook

Written 2026-12-19. This is the reference for designing any level of Salt City. It holds what was learned from studying great multiplayer levels, how those lessons change for a game seen from overhead with cars in it, the numbers a designer needs, a method to follow step by step, and the measurements a level must pass.

It is written so that somebody who has never seen the project can design the next level from it. Where it gives a rule it gives the reason and, where there is one, the source. Where a number is a first guess it says so.

## How this fits with the other files

| File | What it holds |
|---|---|
| `docs/LEVEL_DESIGN.md` (this file) | Principles, rules, method, pass marks. Applies to every level. |
| [docs/archive/level/SALTMARSH.md](archive/level/SALTMARSH.md) | The worked example: how Saltmarsh plays today, and the complete design of its replacement, with the reasoning for every decision. |
| [docs/level/METRICS.md](level/METRICS.md) | Every number in the game a designer needs, read from the code with file and line. |
| [docs/level/AUTHORING.md](level/AUTHORING.md) | How a map is built in this code: every tool, what it places, what is missing. |
| `docs/research/reports/Level design 1` to `6` | The six research reports in full, with links, and each fact marked as read directly or not. |
| `tools/levelstats.ts` | Measures a map that exists: static figures and bot matches. |
| `tools/leveldraw.ts` | Draws what `levelstats` measured: where players come back, die, spend time, and which pickups they use. |
| `tools/levelplan.ts` | The paper plan of a level as data: draws it, walks it, checks it. |

Commands:

```bash
npx tsx tools/levelstats.ts saltmarsh 8 10 dm
```

```bash
OUT=docs/level/run.json npx tsx tools/levelstats.ts saltmarsh 8 10 dm
```

```bash
npx tsx tools/leveldraw.ts docs/level/run.json docs/level/run "Title"
```

```bash
npx tsx tools/levelplan.ts
```

`levelstats` takes a map id, the number of players, the minutes per match and the mode. Three settings change the match: `NODOOR=1` switches off the hospital respawn rule, `COPS=0` switches off police, and `AREA=x0,y0,x1,y1` plays on part of the map only.

---

# Part 1. The game a level has to serve

A level is not designed in the abstract. It is designed for one game's speeds, reaches and camera. These are Salt City's. The full sheet, with sources in the code, is in [METRICS.md](level/METRICS.md); the figures below are the ones that shape a layout. Units are blocks and seconds.

## 1.1 People

| Fact | Value | What it means for a layout |
|---|---|---|
| Run / sprint | 3.2 / 4.5 a second; a sprint lasts 5 s (22 blocks) | Ten blocks is three seconds. Plan on-foot distances at the run speed; sprinting is the player's margin, not the designer's. |
| Body | 0.4 across | A one-block gap is a doorway. |
| Step up without jumping | 0.36 | A kerb is free. |
| Jump | reaches 0.95 up; clears a gap of about 3 at a sprint | A half block (0.5) needs a jump. A full block cannot be jumped on to: it is a wall. A parked car makes a step on to a one-block ledge. |
| Gaps bots will jump | 1 block between equal roofs | A 2-block alley between roofs needs a plank if bots are to cross it. |
| Rails (0.5 high) | jumped or rolled over | A rail slows people a little, stops police and pedestrians, and stops a slow car. |
| Falls | free up to 2.2; a drop of 3 costs 26, 4 costs 48; over 6 kills | Roofs in play should be 2 storeys: stepping off is free, so the roof is a choice and not a trap. |
| Swim | 1.4 a second for 8 s (11 blocks); can climb a bank up to 1.7 above the water | Water under 11 blocks wide is a slow crossing, not a wall. A canal is a divider people can cross at a price. |
| Ladder | up 1.6 a second | Two storeys by ladder costs 1.3 s with no gun in hand. |

## 1.2 Weapons

| Weapon | Reach | Kills 100 health in | Note |
|---|---|---|---|
| Pistol (everyone has it) | 10 | 1.2 s | The starting gun. |
| SMG | 9.6 | 1.1 s | |
| Shotgun | 4.8 | 0.85 s | Two shots. |
| Flamer | about 2 | 0.7 s | Plus a burn. |
| Electro | 4.2 | 1.2 s | Chains to two more. |
| Rocket | 17, blast 2.4 | at once | Does 70% to cars: the answer to a car. Cannot be fired at a sprint. |
| Grenade, molotov | thrown about 6 | blast 2.5; fire 1.15 wide for 5.5 s | Can be lobbed on to a one-block ledge. |

What this means:

- **Nothing reaches further than 17 blocks, and most fighting weapons reach under 10.** A fight is something that happens inside a circle about ten blocks across.
- **A fight is over in about a second** once it starts. Measured on Saltmarsh, the median time from the first blow to the death is 1.1 s, and the median kill is made from 3.4 blocks. So the fight itself is short; what the level shapes is the approach.
- **A shot fired level only hits somebody within about 0.8 of the shooter's own height.** A person one level up or down is safe unless the shooter has a lock. A human locks on within 22 blocks and 9 levels. Bots never lock, and on maps without sloped ground they only shoot within 0.9 of their own level. A change of level is therefore strong cover, and against bots it is total cover until that is fixed (see Part 5).
- **What stops a shot:** solid blocks, wall edges, cars, dumpsters and planters. **What does not:** rails, fences, lamps, benches, bollards. A half-height slab probably does not either, because shots leave the gun at exactly its top. There is at present no low wall that stops bullets and can be jumped. This is the largest gap in the cover vocabulary (Part 5).

## 1.3 Cars

| Class | Top speed | To near top | Stops from top in | Turning circle at top | Width |
|---|---|---|---|---|---|
| Compact | 8.5 | 3 s | 2.6 | radius 3.5 | 0.78 |
| Saloon | 9.2 | 3.5 s | 3.0 | 4.3 | 0.82 |
| Sports | 12.5 | 3 s | 4.6 | 6.2 | 0.80 |
| Van | 7.8 | 3.9 s | 2.5 | 4.0 | 0.90 |
| Bus / lorry | 6.6 / 7.0 | 4.8 s | 2.2 | 4.5 | 1.0 |
| Tank | 4.6 | 2.4 s | 0.9 | 2.7 | 1.2 |

- **A car kills a person at a closing speed of 4.2 or more.** Any car in second gear is a weapon.
- **A car mounts a step of 0.5.** Kerbs, slabs and pavements do not stop cars. A full block does. So do bollards and planters (solid props), iron fences, walls, and a stair.
- **Rails and wooden fences break at 6 a second or more**, costing the car a fifth of its speed. A rail is soft protection: it stops a slow car and gives way to a fast one.
- **A one-block lane fits every car but the tank**, though a bus or lorry only dead straight. A U-turn needs 3 blocks for a car and 5 for a bus.
- **Water sinks a car** in 1.3 s. The driver comes up swimming.
- **A destroyed car burns for 1.7 s and explodes** with a blast 2.6 across. On Saltmarsh a quarter of all deaths are car explosions. Cars are the game's moving explosive barrels, and a level should give them places to cause trouble.
- **Getting in takes 0.22 s** at the door (0.44 s if somebody is in it). A car is almost free to take, so its nearness to a spawn matters as much as a weapon's.
- **A jump** off a one-level ramp carries a compact about 6 blocks at top speed and a sports car about 14, as an upper bound.

## 1.4 What a player sees

This is the fact that most separates this game from the ones the research is about.

| Situation | Ground in view |
|---|---|
| On foot | about 19 wide by 15 deep, a little more ahead than behind |
| In a car, stopped | about 22 by 18 |
| In a saloon at speed | about 33 by 27 |
| In a sports car at top speed | about 38 by 31, with about 26 blocks ahead: two seconds of road |

- **The camera turns.** It swings round behind the direction of travel. Compass words mean nothing to a player; names of places and the look of the ground do.
- **Arrows at the screen edge point to every other living player**, at any distance. The minimap shows 64 blocks across, with every pickup that is up and every player. So nobody is ever truly hidden, and nobody needs to search blind. What the map decides is how long the journey is and what happens on the way.
- **Under a roof, the roof is cut away** within 7 blocks of the player. Interiors work, but a roof over a play space hides it from everyone outside it.
- **Tall things hide the street** behind them from a tilted camera. The camera steepens when the player is hidden, but a fight in the shadow of a tower is harder to read.

## 1.5 The city's own life

- **Traffic and pedestrians** exist only near players: up to 62 cars and 91 people for a full match, appearing 16 to 43 blocks away and out of view. Their number follows the length of road. A level with less road has less traffic.
- **Police** come per wanted star. An officer who reaches a player on foot arrests them, and the arrest is a death with no killer. On Saltmarsh that is 12% of all deaths.
- **Per match, the only dials today** are police stars (0 to 3) and "quiet" (no life at all). There is no separate dial for traffic or pedestrians.

## 1.6 Bots

Bots fill every empty seat, so a level is played by bots first and most.

- A bot goes for the nearest enemy. It takes a car for any trip over 12 blocks if one is within 12.
- It will detour for a pickup by its worth: an armed bot crosses about 15 blocks for a rocket and about 18 for a power-up; an unarmed bot crosses 55.
- It does not time pickups, does not camp, does not retreat when hurt, does not fly or sail.
- It climbs ladders, hops half-steps, rolls over rails and makes one-block roof jumps.

So bots tell the truth about distances, reachability and whether a place is ever worth visiting. They say nothing about whether a player knows where they are, or whether a strong position is abused.

## 1.7 Modes

| Mode | Rule in one line | What the map must supply |
|---|---|---|
| Deathmatch | Most kills; first to 10 (5 or 20), or 10 minutes | Spawn points, pickups, parked cars |
| Team deathmatch | Two teams, team kills, first to 20 | The same, and a side for each team |
| Points | Score for kills and wrecks with a streak multiplier | The same |
| Tag | One player is "it" and scores by staying alive; cannot attack | Escape routes and loops |
| Survivor | One life a round; last alive wins the round | A spread of starts; a reason to move |
| Capture | Two teams, three zones, a point a second per zone held | Three zones, equally far from each side |

---

# Part 2. What the great levels do

Six research passes were made. Their full text is in `docs/research/reports/`. This part gives what matters, map by map, then gathers it into patterns and principles. Facts marked (unverified) were not read at the source.

## 2.1 Dust 2 (Counter-Strike)

Five against five, one side attacking two targets. The most played competitive map there is.

**The facts**

- Its designer, Dave Johnston, describes the first Dust as "little more than a figure-of-eight that had grown a pair of arms and legs" and says he copied that for Dust 2 because "simplicity and concise connectivity were key" ([Making of Dust](https://www.johnsto.co.uk/design/making-dust), [Making of Dust 2](https://www.johnsto.co.uk/design/making-dust2)).
- Three routes (Long, Mid, Tunnels), two targets, a middle that touches both. Each target has two ways in for the attackers. An analysis argues that a third or fourth would overwhelm five defenders ([Gaunt](https://www.gamedeveloper.com/design/analyzing-level-layouts-to-improve-level-design-in-competitive-fps)).
- He timed each team's run to the central corridor and made them equal. Moving one team's spawn forward in a beta tipped the balance and was undone. He refused a staircase because it would have become the fastest route.
- Of the arches that separate its areas: "Lose the arches and you get a deathmatch arena." They cut sightlines and make each area a place.
- Stone paths lead from the spawns to the targets like arteries.
- Timings measured by others: defenders reach a target in 3 to 7 s, attackers in about 16 s, moving between targets costs about 11 s. At the main meeting points the defender is in place about 2 s before the attacker ([nades.ai](https://nades.ai/dust2/timings), from 6,253 professional rounds). Seven places account for 39% of all opening fights.
- Valve's 2017 rebuild left the layout alone. The work was on seeing players clearly: cars, pipes and scaffolding were removed ([Game Developer](https://www.gamedeveloper.com/design/dust-ii-to-dust-ii-how-valve-rebuilt-a-classic-i-counter-strike-i-map)). A mapmaker's criticism of the rebuild was a palm tree shaped like a person.

**The lessons**

1. The shape fits in the head. Anyone can draw it after one match.
2. Somebody decided where the first fight happens and how many seconds each side has. It was measured, and tuned by moving a spawn a few steps.
3. Changing your mind has a known price: eleven seconds.
4. Fights happen in a few places, not everywhere.
5. Readability outlasts decoration.

**What does not carry over.** Dust 2 has rounds, sides and no respawn. Salt City's main mode has none of those. The idea that carries is not "three lanes"; it is that time is the material a level is made of.

## 2.2 Quake duel and deathmatch maps

Small arenas for two to eight players with respawns and items on timers. The nearest thing in the research to Salt City's deathmatch.

**The facts**

- Items return on fixed clocks. In Quake 3: armour 25 s, mega health 35 s, power-ups 120 s, with the first power-up delayed 30 to 60 s after the start ([id's source](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/g_items.c)). In QuakeWorld: armours 20 s, quad damage every 60 s lasting 30 s ([QuakeWorld wiki](https://quakeworld.nu/wiki/Items)).
- "Being in control" means holding the strong items and denying the other player a fair fight. What limits it is attention: too many clocks to keep.
- **DM6** is a figure of eight on two floors. Only two items to time. The red armour room has three entrances. The map's only pack of rocket ammunition is at the far end from the rockets: scarcity of ammunition is itself a lever. A chain of teleporters moves a fresh player away from trouble ([wiki](https://www.quakeworld.nu/wiki/Dm6)).
- **DM4** has one dominant armour, and the wiki says close games are decided by the luck of spawning near it. Its mega health room has one entrance: strong, slow and very risky ([wiki](https://www.quakeworld.nu/wiki/Dm4)).
- **Blood Run (ztndm3)**: whoever holds the centre can lob explosives down every path. The revision that made it a standard moved the mega health away from the red armour, so one player could not hold both ([wiki](https://www.quakeworld.nu/wiki/Ztndm3)).
- **Aerowalk**, revised for Quake 3: the railgun was moved up to pull traffic upward; the steps to the red armour were tilted so the jump is hard; a second armour beneath it was replaced by a small health because the pair let one player sustain for ever ([readme](https://lvlworld.com/readme/id:923)).
- Quake 3 picks a respawn at random from the farther half of the spawn points measured from where the player died. Nothing else: no enemy positions, no line of sight.
- QuakeWorld's rule sets avoid the same spawn twice in a row.

**The lessons**

1. Strong items are split apart so that no one place holds two.
2. There is always something lesser for the player who is losing.
3. The best item costs exposure or skill to take.
4. Clocks of different lengths drift in and out of step, so the match has moments when two things come up together.
5. A room with one way in is a fair gamble only if what is in it is worth the trap.
6. Where a player comes back decides close games. It must not be luck.

## 2.3 Unreal Tournament

- **Deck 16**: a main hall on several levels inside a U-shaped corridor. The shield belt is on a narrow ledge under the central bridge; the damage amplifier under the sniper ledge; the superweapon behind a difficult jump or a trip to the lowest floor ([Unreal Archive](https://unrealarchive.org/wikis/the-liandri-archives/DM-Deck16II.html)). Every top item sits under or below a strong position.
- **Morpheus**: three towers, one prize on each, and a road beneath that is safe from snipers and holds nothing. A jump pad puts you back. The low ground is a way to recover, not a place to hold.
- **Facing Worlds**: "It takes thirty seconds to figure out" ([PC Gamer](https://www.pcgamer.com/uk/the-simple-genius-of-unreal-tournament-map-facing-worlds)). The bridge between the towers is raised in the middle so one end cannot see the other.
- The Unreal mapping guide: 1.5 to 2 times as many starts as players and never fewer than 8; starts out of sight of each other, back to a wall, facing a weapon; do not cluster strong items; "flow dictates architecture".

## 2.4 Halo, small maps

**Chris Carney's essay** ([text](https://www.jmeiners.com/shamans/papers/art/bungie_map_design.pdf)) is the best single statement of the craft. Decide three things first: how many players (4 to 8, 8 to 12, 12 to 16), which modes, and whether there are vehicles, which change the scale more than anything. Then seven elements: simplicity, orientation, navigation, flow, hard points, game objects, iteration. He warns that failing the first three cannot be repaired later: one map took years of work and still confused players.

- **Lockout**: "for all of its complexity, is a center square surrounded by four structures." Isolated rooms joined by bridges, so you see where an enemy is going but not where they end up. Each floor fights at a different range. Inspired by Quake's DM6.
- **Guardian**: four outer areas meeting at a round centre on two levels. The top of the centre is open with no cover and no weapons: a crossing, not a position. The prizes are under it or at the ends. Three one-way launchers ([Halopedia](https://www.halopedia.org/Guardian_(map))).
- **The Pit**: two mirrored bases joined by four parallel passages, with one neutral prize in each (rockets, sword, overshield, camouflage). No team can contest all four, so the opening is a choice. Its first version let players run over the rooftops; it was "a disaster" and the middle became a wall ([Halopedia](https://www.halopedia.org/The_Pit)).
- **Chill Out**: rockets and camouflage every 120 s, overshield every 60 s. Two clocks that meet every second cycle give the match a beat ([Halopedia](https://www.halopedia.org/Chill_Out)).
- **Narrows**, revised: the rockets were moved from the open top of the bridge to the covered bottom, so the exposed route is a crossing and the low route is fought over.
- **Hard points**: memorable places with "three or more ways to access" and room for a defence in depth.
- **Power weapons**: "Make the player earn it." Never where it is best used. In team games, "at the 50 yard line".
- **Orientation**: a player who has just appeared must know where they are "in milliseconds", hence one large landmark.

**Halo's spawn rules**, measured by players (only the base figure is Bungie's own): every spawn point starts at 1000. An enemy within about 5 tiles takes off about 500; a friend adds about 500; somebody having just died there takes off about 700, recovering 100 a second; and there is a 7-second memory. Halo 4 made an enemy within 27 metres nearly a veto (−1950) and added a term for an enemy having a line of sight (−340). Halo 3 had no line-of-sight test: it was judged costly and exploitable. Recommended spawn counts were far higher than elsewhere: 40 to 60 points for four against four.

**The measure Halo 4 used to size maps** was time to engagement, and the failure it names is players "hunting through the map and not finding people" ([The Architecture of Flow](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow)). The same article: three entrances to any area you could defend; no place where a player must turn right round to find the way; no dead ends; no strongpoint where a player can arrive, camp and win.

## 2.5 Halo, vehicle maps

- **Valhalla** (6 to 16 players): two bases, two hills between. Each base has three entrances and a launcher that throws a person a third of the way down the field, added so the map worked on foot. The laser that kills vehicles is on the higher central hill, neutral and exposed. Each base holds a counter to the other side's aircraft. Two caves are routes on foot ([Halopedia](https://www.halopedia.org/Valhalla)).
- **Sandtrap** (6 to 16): the centre is a spine with a ramp for vehicles on top and a corridor for people through it. The first concept was cut down for being too large ([Halopedia](https://www.halopedia.org/Sandtrap)).
- **Standoff**: the rockets were cut to one magazine for balance: tune a strong weapon by its ammunition before removing it.
- **Blood Gulch**: an early flat version in which the jeep could not flip drew a lukewarm reaction (unverified). Bumps are part of driving.
- **Halo Infinite**: every spawn has a ground vehicle near, and the heavy vehicles arrive late in the match as an event. "Big" means the number of options, not the area ([Waypoint](https://www.halowaypoint.com/news/inside-infinite-september-2021)).

**The lesson for vehicles.** A vehicle is kept strong and fair by three things together: places it cannot go that still lead somewhere, a counter that is neutral and exposed, and a counter near each start.

## 2.6 The smallest maps (Call of Duty, Counter-Strike fight yards)

- **Shipment**: four blocks of containers making a cross, crossed on foot in about ten seconds. Built for split-screen and shipped by accident. Loved. Its failure is always the same: players killed as they appear ([Wikipedia](https://en.wikipedia.org/wiki/Shipment_(Call_of_Duty))).
- **Nuketown**: two mirrored houses facing over a road with a bus and a van between. Praised as fair; criticised as understood in fifteen seconds.
- **fy_iceworld** and its kind: symmetric yards with weapons on the ground and contact in seconds. They endure because there is no walking and nothing to learn.
- Treyarch's stated rules: every lane has a purpose; every strong position faces another; cover on one side is matched on the other; a map is ready when no single spot reveals all of it; a player knows where they are on appearing ([Xbox Wire](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/)).
- The best published definition of a bad spawn: one where the player gives or takes damage within three seconds of appearing (Black Ops 2). The game records those and uses the spot less.

**The lesson.** Small is loved because the time from appearing to fighting is a few seconds. What breaks small maps is spawning, never size.

## 2.7 Team Fortress 2 and Battlefield

- Valve's commentary: "Stalemates generally occur around doors"; add another route with a high cost in time, and one-way exits. Time the opening so everyone meets in the middle. The winning side gets faster respawns and forward spawns so that matches end.
- Mapping community rules for health: place it in a staging area just before the objective, not on it; small packs near the fighting, larger ones further back; a detour for health should cost 4 to 6 s.
- **Process**, a map with a published change log: a ledge was removed because snipers covered half the middle from it; a room was added above the last point to stop camping from height.
- **Grand Bazaar** (Battlefield 3): a central alley for infantry and an open boulevard for vehicles around it. Its designer says the side alleys were added to give people a way past the main alley. The remake added cover to the boulevard, more alleys out of each base, and walls that break as "pressure-release valves" ([EA](https://www.ea.com/games/battlefield/battlefield-6/news/cairo-bazaar-developer-map-guide)).
- **Operation Metro**: all chokepoints and no flanks; popular for constant contact, and its own successor added flank routes (unverified).
- Battlefield 6's designers: "Size for me is the secondary factor"; a close-quarters map "can't be too big because then you lose density".

## 2.8 The nearest relatives: top-down games with cars

**GTA2's multiplayer.** Six players at most. Its three arenas were cut from one district. The smallest and most loved, Tiny Town, is about 92 by 53 blocks with a playable core of about 50 by 30: a rounded ring road about 150 blocks round, five small buildings in the middle, a second loop, and every weapon in the game (15 weapon pickups, 4 power-ups). Before release it had two dead-end roads; they were joined into loops. The largest, Face Off, is about 122 by 76 (see `docs/research/reports/GTA2 map layout and verticality.md`).

The mapping community's rules ([WikiGTA](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))):

- "It is not recommended to make large maps": players waste time searching. If you cannot fill a map, shrink it; never add buildings to fill space.
- Small buildings make a level "far easier to memorise" and are never a long detour.
- Roads reach the whole map so "players always have easy access to a car".
- No dead ends; several ways in and out of every place.
- A ring road, landmarks and names of areas help players find their way.
- Starts: the same distance from weapons and roads, near a road and one weapon, in a quiet place, never in the middle of a fight. Tiny Town is called unbalanced because one start had the fast cars.
- Weapons: where they can be seen ("hidden weapons often go unused"); the rocket launcher and flamethrower harder to reach but not absurdly; weak weapons on busy routes.
- Every attack needs a counter: a car's machine gun is very hard to answer without mines or rockets.
- Invulnerability and invisibility slow a level down; the popular revisions remove them.
- The police were capped at one star in multiplayer. A kill with a car scored 1,000, with a weapon 2,000, with a car bomb 3,000.

**Rockstar's own guide** for making deathmatches in GTA Online ([PDF](https://media.rockstargames.com/rockstargames/img/global/news/upload/GTAO_Deathmatch_Creator_Guide.pdf)): at least two spawn points per player; a play area of 25 to 100 metres radius; up to 40 pickups; spawns at the edge punish dying, spawns at the centre make a constant melee and need "somewhat protected spots"; "Place more powerful weapons in harder-to-reach spots"; health and armour "draw a lot of attention", so put them in the open; "It's better to keep things simple"; filling the area gives "a bloated, unbalanced experience"; traffic is a switch.

**Geneshift**, a top-down shooter with cars, redesigned its maps because they "were previously too cramped" for vehicles. So there is a floor as well as a ceiling.

**Super Animal Royale** (top-down, 64 players): before the developers added shadows cast by walls, "most of the fighting would end up happening on the edges of the screen which wasn't very fun" ([interview](https://mp1st.com/interviews/pixile-talks-super-animal-royale-idea-behind-the-game-competition-and-more)). Salt City shows everyone at all times; this is the argument for buildings that break up open ground.

**Hotline Miami 2**'s most common complaint is being shot from off the screen across large open spaces (seen in discussion only). The first game's tighter rooms are credited with keeping the player in control.

**Alien Swarm**'s mapping rules for an overhead camera: keep things out of the camera's path; no hanging decoration; "you will look a lot at the top of walls".

## 2.9 Driving

- **Mario Kart's battle mode.** Race tracks reused as battle arenas failed: too much space spread players out and matches were spent searching. The older arenas worked because they were small ([Nintendo Everything](https://nintendoeverything.com/feature-did-mario-kart-8-ruin-battle-mode-2/)). Block Fort is four coloured forts joined by bridges with the items on the ground between.
- **Twisted Metal**'s team "played a ton of Mario Kart in battle mode", and first planned one big city before splitting it into separate arenas ([oral history](https://melmagazine.com/en-us/story/twisted-metal-oral-history)). Its director on pickups: "I entertain by putting pickups in the right part of the level" (seen in summary only).
- **Rocket League**'s pitch is about 82 by 102 metres for six to eight cars, crossed in about 4.5 s. The studio standardised every arena because odd shapes made what players had learned useless ([Vice](https://www.vice.com/en/article/why-rocket-league-killed-all-its-weird-maps)).
- **Burnout Paradise**, criticised: with every street open, driving became map-reading; players checked the map two or three times a race.
- **Track design** from an arcade racing designer ([article](https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design)): a lane is 1.6 car widths; scale the track up a third for the camera and for passing; keep speed within about 30% round the lap; never let a straight carry a car much faster than the next corner allows; easier corners before a tight one; exits wider than entries; a landmark at each corner.
- **War Robots** found a map on which the walk to the centre took 40 s to be too big: up to four minutes in ten were spent walking ([article](https://gamedeveloper.com/design/designing-maps-that-complement-game-mechanics)).

## 2.10 Things on a clock

- **Battlerite**: an orb at the centre of the arena on a cycle of about 20 s; whoever lands the last hit on it is rewarded. It makes two teams who would circle each other meet.
- **League of Legends' Twisted Treeline**: a contested neutral objective was delayed to 2:30 because fights over it in the first seconds decided games ([Riot](https://www.gamedeveloper.com/design/twisted-timeline-iterative-level-design-in-a-competitive-online-game)).
- **Call of Duty's Hardpoint**: a zone that moves every 60 s in a fixed order; the last 20 to 35 s of each is a race to the next (seen in summary only).
- **Halo Infinite** shows the countdown for power weapons to everyone, two to three minutes apart (seen in summary only). Halo 5 announces one ten seconds before.
- **Dirty Bomb's** rule of thumb: 8 to 12 s from spawn to objective; "if it feels long, it's too long" ([The Level Design Book](https://book.leveldesignbook.com/process/blockout)).

## 2.11 How levels are measured and made

- **Halo 3**: 3,000 hours of play by 600 players, recorded: positions, deaths and causes, weapons, vehicles. Dots scattered after 30 minutes meant players were lost. Deaths clustered at one base on Valhalla showed a side advantage; the ground was reshaped.
- **Valve**: "Game designs are hypotheses, playtests are experiments." A weekly playtest. What people do matters more than what they say. Averages hide extremes.
- **The Level Design Book**: "You can't playtest a design document… but you can playtest a blockout"; "99% of the time, your blockout will not survive a playtest"; on a first tuning pass "double or halve the value"; when unsure make a thing stronger, or nobody uses it and you learn nothing.
- **Riot**: one design goal per map. Ascent stayed a grey block-out for close to three years, played several times a week. A tower on Split was cut back because it "pulled too much combat away" from the targets. Players should be "fighting enemies rather than fighting the layout".
- **Research on judging maps with bots.** One study evolved maps to maximise how long a fight lasts from first contact to the death, on the reasoning that long fights mean escape routes, cover and reachable health ([Cardamone and others, 2011](http://julian.togelius.com/Cardamone2011Evolving.pdf)). Another measures balance as how evenly kills are shared among equal bots. Another asks that half the pickups be in safe ground near spawns and half far from all of them. The authors' own caution: results depend on the bots, and maps tuned for bots read as flat to people.

## 2.12 Patterns

Each is a thing that recurs across the maps above. "Here" says how it applies to Salt City.

| # | Pattern | Seen in | Here |
|---|---|---|---|
| 1 | **Prize on the bridge.** The best item on the most exposed crossing. | Quake 3's Campgrounds, Halo 5's Plaza, Deck 16 | The timed power item goes on a footbridge in the middle. |
| 2 | **Prize under the bridge.** The item below the strong position, to pull players off it. | Deck 16, Guardian, Narrows | A weapon on the towpath beneath a busy bridge. |
| 3 | **Split the stack.** Two strong items never in one place. | Blood Run, Aerowalk | Armour and rockets in different quarters. |
| 4 | **Something for the loser.** A lesser item far from the strong ones. | DM6, Aerowalk | Basic weapons and health in quiet ground near every spawn. |
| 5 | **Earned by skill.** The single best thing behind a hard jump. | Aerowalk, Deck 16 | A car jump or a roof jump to a prize; never the only way to a staple. |
| 6 | **The one-door room.** A real reward in a place with one way out. | DM4, Guardian, Lockout | Sparingly: the end of a pier, with a second way off (a boat, a jump). |
| 7 | **Three ways in.** Anything worth holding has three entrances. | DM6, Valhalla, The Pit | Every named place. |
| 8 | **Figure of eight through one centre.** | DM6, Lockout, Dust | Loops that share the heart, so players meet again and again. |
| 9 | **The empty crossing.** The middle has no cover and no item; it is passed through. | Guardian | An alternative to pattern 1. Choose one for a map and say which. |
| 10 | **One-way drop.** Fast, with no way back. | Lockout, Badlands | Stepping off a 2-storey roof; a car driving off a car-park deck. |
| 11 | **Launcher with a helpless arc.** Speed paid for by being a target. | Valhalla, Narrows | The car jump over water: fast across, and committed to the line. |
| 12 | **A way out of the base on foot.** | Blood Gulch, Valhalla | A car at every spawn does this job. |
| 13 | **The neutral answer to vehicles, in the open.** | Valhalla, Standoff | Rockets where everyone can see who takes them. |
| 14 | **A counter at each start.** | Valhalla | Something that hurts a car within a few seconds of every spawn: a grenade, a car of your own. |
| 15 | **Alley beside boulevard.** | Grand Bazaar, Sandtrap | The rule of two routes: a road, and a way no car can follow. |
| 16 | **The release valve.** A second route past a chokepoint. | Grand Bazaar, Hijacked | No bridge is the only way over. |
| 17 | **Supplies before the fight, not in it.** | Viaduct | Health on the approaches to the heart, not at it. |
| 18 | **Mirrored strong positions.** | Nuketown, The Pit | Every roof in play can be reached from another or thrown on to. |
| 19 | **One prize per lane.** | The Pit | One strong item per quarter, different in each. |
| 20 | **Clocks out of step.** | Chill Out, Quake 3 | Strong weapons every 35 to 40 s, the power item every 110 to 120 s. |
| 21 | **Scarce ammunition.** | DM6, Standoff | Tune rockets by rounds per pickup before removing them. |
| 22 | **The remake removes sightlines.** | Blackout, Process | Here: the remake removes straight car runs through places where people stand. |
| 23 | **The tower in the yard.** One strong place seen from everywhere. | Rust, Morpheus | A car-park deck with the rocket on it, open on every side. |
| 24 | **The ten-second yard.** | Shipment, iceworld | A small enclosed arena inside the map (a stadium, a shed) for those who want it. |
| 25 | **Safe and empty low ground.** | Morpheus | The towpath: safe from cars, holds little. |
| 26 | **The forward spawn.** | Badlands, Process | Team modes only: the side that holds the middle spawns nearer, with a longer wait. |
| 27 | **The late arrival.** | Halo Infinite | The tank is delivered at a set time, announced. |
| 28 | **The dare.** Health or armour in open ground. | Rockstar's guide | Armour in the middle of a pitch that cars can enter. |
| 29 | **The ring.** A road all the way round. | Tiny Town, every GTA2 arena | The driving loop, and the thing a lost player finds. |
| 30 | **The pickup on the racing line.** | Rocket League, Twisted Metal | Car weapons at the corners of the ring. |

## 2.13 Principles

Twenty rules, each with why it holds and how to test it.

1. **One sentence.** If the layout cannot be said in a sentence, players cannot hold it in their heads. *Test:* a stranger draws the map after one match.
2. **Decide players, modes and vehicles first.** They set the scale. *Test:* the brief states them.
3. **Size comes from time.** The time from appearing to fighting, and the time to cross. *Test:* measured, not judged by eye.
4. **Err small.** Every source on small maps says density is what is loved; every source on big ones says searching is what is hated. *Test:* time with nobody near.
5. **The first fight is placed.** Know where a player who has just appeared will meet somebody, and after how long. *Test:* median and slowest-tenth time to first blow.
6. **Dividers make places.** A map without them is one room. *Test:* each area has a name and a boundary a player can point to.
7. **Each place fights differently.** Range, cover and what is strong there. *Test:* kills by weapon differ between areas.
8. **Three ways into anything worth holding, and no dead ends** without a reason and a second way out. *Test:* count them on the plan.
9. **No place sees or covers everything.** *Test:* kill-to-death ratio by area stays under about 2.
10. **The best item is in the most exposed place.** *Test:* whoever takes it is seen by at least two approaches.
11. **Never put a weapon where it is strongest.** *Test:* rockets are not on the roof that overlooks the road.
12. **Strong items are split; the loser has something.** *Test:* no two strong pickups within one screen.
13. **Everyone knows the clock.** Timed things are announced. *Test:* a new player goes to the right place at the right time.
14. **A player who appears is safe, armed in seconds, and knows where they are.** *Test:* damage within three seconds of appearing is under 5% of lives; a weapon is within three seconds.
15. **Every strong thing has an answer on the map.** *Test:* for each of car, tank, roof and power-up, name the counter and how far it is.
16. **The map never kills by itself.** *Test:* deaths with no player behind them are near zero.
17. **Every route has a purpose.** If nobody would choose it, remove it. *Test:* traffic share per route; none under a tenth.
18. **Readable before beautiful.** Players, cover and ways through are seen at a glance. *Test:* a still screenshot; can the tester say where they are and where they can go?
19. **The match has a beat.** Something pulls everyone together at intervals. *Test:* deaths per ten seconds rise and fall with the clock.
20. **Proved grey, with numbers, then made beautiful.** *Test:* the pass marks are met before any art.

---

# Part 3. Rules for this game

Part 2 is other people's games. This part turns it into rules for one seen from overhead, with cars, short guns, bots, and a city round it. Each rule is a starting value. Where the block-out says otherwise, the block-out wins and this document is corrected.

## 3.1 Translating the lessons

Four things do not carry over as they stand.

**The screen is the sightline.** In a first-person map a long street is a lane for snipers. Here nobody on foot sees more than about ten blocks ahead and few guns reach that far. A long straight street is not dangerous because of guns. It is dangerous because of cars: a sports car at top speed is 26 blocks away when it comes on to a driver's screen, and when it comes on to a pedestrian's screen (ten blocks ahead) it arrives in 0.8 s. So:

- What "sightline" means in the sources, read here as "straight run a car can make".
- What "cover" means against that threat is anything a car cannot pass: a post, a full step, a wall, a gap one block wide with a turn in it.
- What "cover" means against guns is still a solid thing to stand behind, but it only matters within ten blocks.

**Three layers, not three lanes.** There are three ways to be somewhere: on foot, in a car, on a roof.

| | Beats | Loses to | The level must give it |
|---|---|---|---|
| Car | A person in the open | A person in an alley, on a roof, or with a rocket; another car | Loops, room to turn, things to hit, a prize on the driving line |
| Foot | A car that has stopped or cannot follow; a roof it can throw on to | A car in the open; a roof it cannot reach | Ways through that no car can follow, cover at fight range |
| Roof | A person below (thrown weapons, a view) | Being slow to reach and slow to leave; a rocket; being ignored | A few low runs, three ways up each, something worth the climb |

Between any two important places there should be a road and a way on foot that no car can follow. That pair is this game's lane.

**Height reads badly from above.** Roofs at different heights look alike. Tall things hide the street. So: few roofs in play, all the same low height, joined into runs, with everything else that is tall kept out of the way.

**Ground is the skyline.** From overhead a player reads what they stand on before anything else. Cobbles, pale paving, concrete, grass, sand and planks do what a skyline does in first person. One ground per district, and the district's edge is where the ground changes.

## 3.2 Size

**The rule.** Size a level so that, with every seat filled, the nearest enemy is usually on the minimap and often on the screen, and so that nobody is more than half a minute on foot from the middle.

**Starting numbers for eight players:**

| Measure | Start at | Reason |
|---|---|---|
| Land | 10,000 to 14,000 blocks | Nearest enemy about 18 to 21 blocks if spread evenly. Saltmarsh today has 26,000 and is empty a third of the time. |
| Longest dimension | 110 to 130 blocks of land | Edge to middle in about 20 s on foot, 7 s by car. |
| Worst walk to the centre | under 30 s | War Robots found 40 s too far. |
| A lap of the ring by car | 35 to 50 s | GTA2's arenas lap in well under a minute. |
| Road as a share of land | 15% to 25% | Enough that a car is always near; traffic follows road length. |

**How it scales.** Land per player, not land, is the thing to hold. For six seats, about three quarters of the land. Do not design one map for four and twelve: GTA2 shipped a version per player count, and Rockstar's and Halo's guides both start from the player count. Keep every seat filled with bots so a map is always played at the number it was drawn for.

**What the evidence does and does not say.** Playing Saltmarsh on a quarter of its land cut the time alone from 34% to 21% and raised pickup use from 54% to about 90%, but put 61% of deaths in five squares of 110 and did not shorten the time to a first fight. Tiny Town's whole footprint is about 4,900 blocks for six; Face Off's is about 9,300. So the range above is on the generous side of what is known to work, and the first test of any block-out is its size: try it a quarter smaller before detailing it.

## 3.3 Structure

**Build from named places and the ways between them.**

- A level has 8 to 13 named places. Fewer and it is one room; more and nobody learns it.
- Each has at least three ways in, at least one of which no car can use.
- Ways between neighbouring places are 20 to 40 blocks: 6 to 12 s on foot.
- Every way is part of a loop. A dead end is allowed only if it is short (under 4 s), holds something, and has a second way off.
- There is a hierarchy: one heart, a ring of four to six places round it, and the edge. A player should always be able to say whether they are going in or out.
- There is one road all the way round. It is the driving loop and the thing a lost player finds.

**Dividers.** Use water, a change of level, a long building or a wall to cut the map into areas. A good divider:

- can be crossed at several known points, never one;
- costs something to cross elsewhere (a swim, a jump, a climb);
- does not split the map into halves that play as two maps. Saltmarsh's river has four crossings in 180 blocks, and with the hospital rule on, the south bank sees a tenth of the play.

A crossing every 20 to 25 blocks is a starting value.

**No straight car run through a place where people stand.** Offset the streets that meet at a square, as on a pinwheel, or put the square inside a roundabout. A street that runs straight through the middle of a fight space turns it into a road.

## 3.4 Fight spaces and cover

A fight space is anywhere two players are meant to meet: a square, a yard, a crossing of alleys.

| Rule | Start at | Reason |
|---|---|---|
| Size | 12 to 30 blocks across | Wider than the reach of the staple guns, so two players at opposite edges must commit; no wider than a car's screen. |
| Entrances | 3 or more | Carney; Halo 4. |
| What is inside | A reason to enter (a pickup) and a foothold of cover just inside each entrance | Otherwise players fight from the doorway ("the door problem"). |
| Cover spacing | 5 to 8 blocks between pieces | About two seconds apart at a run: a rescaling of the ten-metre rule from Killzone to guns that reach ten blocks. |
| Amount of cover | Start with too little | "Less cover is better" for players against players: you cannot defend against what you cannot see. Add where the heat map shows a killing ground. |
| Kinds of cover | Two only, told apart at a glance: low (shoot over, jump over) and full (blocks everything) | Uncharted's rule that nothing should be ambiguous. From above, the two must differ in colour and footprint, not height. |
| Gaps | Never a gap one block wide between two pieces of cover unless it is meant as a doorway | People catch on them; cars wedge in them. |
| Longest open run on foot | about 20 blocks without something to stand behind | Beyond the reach of any gun, open ground is only a place to be run over. |
| Against cars | Every fight space has ground a car cannot reach, and that ground touches every entrance | Or cars erase the fight. |

**Each area has its own range.** Decide for each district whether it fights at arm's length (alleys of one and two blocks, courts of five to seven), at mid range (plazas of twelve to twenty with scattered low cover), round corners (rows of large objects with car-wide lanes between), or in the open (grass, sand, a stadium). Then give it the weapons that suit and one that does not.

## 3.5 Roads and driving

| Rule | Start at | Reason |
|---|---|---|
| Ring | Two lanes each way with a median (5 blocks) | Room to pass and to weave; a median gives pedestrians a halfway point. |
| Streets | One lane each way (2 blocks) | A car fits a lane with a fifth to spare. |
| Corners of the ring | Radius about 8 | A saloon takes it flat out (it turns in 4.3 at top speed); a sports car (6.2) must lift or slide. Speed stays within a third round the lap. |
| Longest straight | About 100 blocks | A sports car reaches top speed in 30 to 40; beyond that a straight teaches nothing. |
| Every road loops | Always | The map validator refuses a lane with no exit. A run-up to a jump is paved ground, not a traffic lane. |
| Not every street equal | A ring, a cross, and little else | Burnout Paradise: a fully open grid turns driving into map-reading. |
| A landmark at each corner | One per corner | So a driver knows which corner it is. |
| Pickups for cars | On the driving line, at corners | Taking one should be a matter of line, not of stopping. |
| Jumps | Two or three, each with a clear run-up of 25 blocks or more and a landing 8 long | A compact needs top speed to clear 6 blocks. Test every jump with the slowest car meant to make it. |
| Things to hit | Rails that break, stalls, glass, fuel pumps | Cars are the moving explosives. |
| Drive-throughs | A body shop that repairs, a shed, a stadium gate | A reason to drive into a place and out the other side. |

## 3.6 Roofs and levels

- **At most three levels anywhere:** one below the street (a towpath), the street, and roofs two storeys up. The Level Design Book's finding for first-person maps holds more strongly from above.
- **Two or three roof runs a map,** not roofs everywhere. A run is four or more buildings joined by planks or one-block gaps, 30 to 60 blocks long, going somewhere useful.
- **Three ways up each run:** a ladder, a stair, and one more. A ladder costs 1.3 s for two storeys with no gun in hand; a stair is slower to reach and lets you fight.
- **One thing on each run worth the climb,** in view from the street. Thrown weapons belong on roofs; rockets do not (rule 11 of Part 2).
- **Roofs not in play are out of reach,** and look it: taller, or a different colour.
- **Tall landmarks stand at the edges** of districts or outside the ring, never between the camera and a fight space, and have small footprints.
- **Nothing in play under a roof** unless it is a deliberate interior with two large doors. The cutaway works, but the players inside vanish from everyone else's view.
- **The level below the street is a route, not a place:** safe from cars, with little in it, and steps up every 15 to 20 blocks.

## 3.7 Where players come back

The single largest fault found on Saltmarsh was a spawn rule. Spawning is a design job, not a default.

**Spawn pockets.** A pocket is a small place made for appearing in. It:

- is off the road, with a wall behind;
- faces an open way, towards the nearest named place, never a wall;
- has a basic weapon within 3 s (10 blocks), in view;
- has a parked car within 5 s (15 blocks);
- has two ways out;
- cannot be seen from another pocket (on foot a screen is 19 by 15, so 20 blocks apart is enough);
- holds two or three standing points a few blocks apart, so that two players can come back there in turn.

**How many.** Two pockets per player: 16 for 8. Rockstar and the Unreal guide say twice the player count; Halo's community guides ask for far more points, which the standing points within each pocket supply.

**Where.** In two rings: an inner ring about 11 to 14 s from the heart, one in each district, and an outer ring 16 to 25 s out. Never within 30 blocks of the heart. Never in the heart's approaches.

**Choosing a pocket.** Score every pocket and take one of the best three at random. A starting set of weights, built from Halo's and Black Ops 2's:

| Term | Free-for-all | Teams | Shape |
|---|---|---|---|
| Base | 1000 | 1000 | |
| Nearest enemy | −900 | −900 | Full within 21 blocks, falling to nothing at 40 |
| Each further enemy (up to 3) | −300 | −300 | The same falloff |
| An enemy who could see it | −350 each | −350 each | Within their screen with nothing solid between |
| Somebody died near it lately | −500 | −700 | Within 10 blocks; fades over 7 s |
| Where you just died | −300 | −300 | Within 15 blocks; 7 s |
| Your killer near it | −300 | −150 | Within 20 blocks; 5 s |
| Used lately | −300 | −300 | Fades over 7 s |
| The last player to appear here was in a fight within 3 s | −400 | −400 | Fades over 20 s |
| A friend near, not fighting | none | +275 each, up to 2 | Within 20 blocks |
| Your side's home district | none | +300 | |
| The power item is up, or due within 15 s, and near | −200 | −200 | Within 20 blocks of it: use the outer ring when the item is due |
| Chance | ±100 | ±75 | |

**As built and tuned** (2026-12-20; see [SALTMARSH.md](archive/level/SALTMARSH.md) 16.4). The distances in the table were first scaled to a screen of 28 blocks and proved too far apart: players were sent to the empty side of the map. In the code now, an enemy within 14 blocks rules a pocket out; the penalty for the nearest enemy falls from full at 14 to nothing at 22; and a pocket more than 28 blocks from every enemy loses points. At the start of a team match distance from the enemy is not weighed.

**Refuse outright** a pocket that is occupied, has a car about to cross it, or has an enemy within 21 blocks, relaxing in that order only if nothing is left.

**Protection.** Today a player is invulnerable for 2.5 s after appearing. Keep it, ended early by firing.

**The measure of success** is Black Ops 2's: the share of lives in which the player gives or takes damage within 3 s of appearing. Aim for under 5%. On Saltmarsh today 1.9% of deaths come within 5 s of appearing, so spawn killing is not the fault there; distance and sameness are.

**In matches, nobody comes back at a hospital door.** That rule sends everyone to one place.

## 3.8 Pickups

**How many.** About 5 per player: 40 to 45 for 8. Rockstar caps a deathmatch at 40. Saltmarsh has 117 and half are never touched in a match.

**Three tiers and a fourth for cars.**

| Tier | What | Where | Returns | How many (8 players) |
|---|---|---|---|---|
| Basic | SMG, shotgun, health | One weapon by every pocket, on the way it faces. Health on the routes on foot, on the approaches to the heart and not in it. | 20 to 25 s | 16 weapons, 6 to 8 health |
| Strong | Rocket, flamer, electro, grenades, molotovs, armour | Two or three a district, different in each, in view from the street, each awkward: a low roof, the middle of a yard, the end of a pier. Never where it is best used. | 35 to 40 s; rockets 40 to 60 | 12 or so |
| Power | Double damage, invulnerability | One place, the most exposed crossing at the heart. | Every 110 to 120 s, first at 60 s, called 20 s before | 1 place |
| Car | Car guns, mines, oil | On the driving line: the corners of the ring, a forecourt, a drive-through. | 30 s | 5 or 6 |

**Rules of placement.**

1. Every pickup can be seen from a route. "Hidden weapons often go unused."
2. No two strong pickups on one screen.
3. Strong pickups are spread so that every district has a reason to be visited. On the heat map, each district should hold 15% to 30% of the play.
4. The answer to a car (a rocket) is never more than about 15 s from anywhere a car can hunt, and is not needed where cars cannot go.
5. Armour and health in the open are dares; say what the danger is (a car can reach it; a roof overlooks it).
6. Thrown weapons go high; close weapons go in tight places on the way to somewhere, not at the end.
7. Half the pickups are in quiet ground near pockets and half are contested: the split one study found best.
8. Tune a strong weapon by its rounds and its clock before removing it.
9. Whether invisibility belongs at all is doubtful: it means nothing to arrows and little to bots, and the GTA2 community's revisions remove it.

**Bots and pickups.** A bot's pull towards a pickup is its worth less 2.4 a block. A power-up pulls an armed bot about 18 blocks. So a bot will not come to the heart for the power item from across the map unless it is taught the clock (Part 5).

## 3.9 Rhythm

A deathmatch with no shared moment is the same minute played ten times. Give it a beat.

| Thing | Start at | Reason |
|---|---|---|
| The power item | Every 110 to 120 s; first at 60 s | Quake 3's 120 s with a delayed first; Chill Out's two clocks. Delayed so the opening is not one rush (Twisted Treeline). |
| The call | 20 s before, with a mark on the screen and the minimap | Roughly the time on foot from the outer pockets to the heart. Shorter and it only reaches those already near; longer and it is forgotten. |
| Strong weapons | 35 to 40 s | Out of step with the power item, so now and then two things are up at once. |
| The heavy vehicle | Delivered once, at about 4:00 of a 10-minute match, announced | Halo Infinite. A tank that sits on the map from the start belongs to whoever spawns nearest. |
| Leader marked | When one player is well ahead, show them to all | No source; a proposal to try. Arrows already show everyone, so the mark is a matter of emphasis. |
| Capture | Three fixed zones today | If it proves static, try one zone that moves every 60 s in a fixed order (Hardpoint). |
| Survivor | A reason to leave cover as the round runs down | A shrinking safe area, or the power item on a shorter clock. |

## 3.10 Knowing where you are

Kevin Lynch's five elements of a city that can be learned, as they apply from overhead:

| Element | In a first-person city | Here |
|---|---|---|
| Paths | Streets | The ring, the cross, and two or three named streets. Different in width and surface so they are told apart. |
| Edges | Walls, water | Water round the map; a canal; the ring itself. |
| Districts | Skyline, architecture | Ground material and colour. One per district. |
| Nodes | Squares, junctions | The named places. Each one open, distinct in shape, with something in the middle. |
| Landmarks | Towers seen from afar | Things with a distinct footprint and colour from above: a round tower, a stadium, a wheel, a row of cranes. One at each corner of the ring. |

Rules:

- **Name 8 to 13 places** and show the name when a player enters. The names serve the minimap, the calls ("double damage at the bridge in twenty") and, later, bots.
- **The two halves of a symmetrical plan must look nothing alike.** Valorant's maps use a warm half and a cool half. Symmetry in time, not in looks.
- **A player who has just appeared sees a way to go.** Stand on every spawn point and look.
- **Under-decorate.** Riot keeps a band clear of detail at the height of a player. From above that means: clean ground in fight spaces, and nothing the colour or size of a person.
- **Do not rely on the compass.** The camera turns.

## 3.11 The city's life as a dial

- **Police.** In deathmatch, team deathmatch and capture, no arrests. Either no police, or one star and they only shoot. GTA2 capped them at one star in multiplayer. Keep the full police for the points mode, which is about them.
- **Traffic.** Lighter in matches than in free roam, and thin in districts meant for people. Traffic gives every player a car within seconds and is a hazard of its own; too much and it is the match.
- **Pedestrians.** Keep them. They are the "something to shoot at" that Titanfall added for new players, they make cars dangerous to drive carelessly (heat), and they make a district feel like one.
- Each mode should set these three for itself, and a map should be able to thin traffic by district.

## 3.12 Designing for bots

- Every pickup and pocket must be reachable on foot from the street. The plan tool checks it.
- Bots jump one-block gaps only. Bridge anything wider that is meant as a route.
- A bot takes the shortest way. If one route is always shortest the others go unused by bots; give alternates a pickup.
- Bots take a car for any trip over 12 blocks when one is near. In a small map this may still be most trips. Watch the share of time in cars; if a level meant for mixed play is 60% driving, the cars are too handy or the trips too long.
- Until bots can shoot up and down a level, any change of level is a wall to them. Do not judge a towpath or a roof run from bot matches before that is fixed.
- Name the places. The same names can later tell bots where to defend and where to go when the call comes.

---

# Part 4. Method

How to design a level, in order. Each step has something to hand over and a test for moving on. The order matters: Carney's warning is that a map which fails on simplicity, orientation and navigation cannot be rescued later.

## Step 1. The brief (an hour)

One page. It answers:

1. **One sentence** for the shape.
2. **Seats**, and the main and second mode.
3. **Cars:** which, and whether any district is closed to them.
4. **The design goal:** the one thing this level is for, and what it does better than the last.
5. **The limits:** land, lap time, worst walk to the centre, time to a first fight.
6. **The heart:** what it is and what sits in it.
7. **The districts:** three to five, each with a ground, a range and a role.
8. **The landmark** a player sees first.
9. **What pulls the match together,** and how often.
10. **What would make you throw the layout away.**

*Hand over:* the page. *Move on when:* the sentence is one sentence.

## Step 2. The budget (an hour)

From Part 1 and Part 3, turn the brief into numbers before drawing anything:

- land, and so the grid;
- the lap of the ring in seconds, and so its length;
- pocket to heart in seconds, and so the radius;
- place to place in seconds, and so the spacing of named places;
- the reach of the guns, and so the size of fight spaces;
- the widths: ring, street, alley, canal.

*Hand over:* a table of ten or so numbers. *Move on when:* each has a reason.

## Step 3. The shape (half a day)

Draw five to ten different shapes as bare graphs: named places as circles, ways as lines. Do not draw buildings. Carney asks for five to ten ideas on paper before any 3D.

Score each against the same questions:

| Question | Why |
|---|---|
| Can it be said in a sentence? | Principle 1 |
| Is there one heart? | Rhythm needs a place |
| Does every place have three ways in? | Principle 8 |
| Is every way part of a loop? | No dead ends |
| Is there a ring for cars? | Driving, and finding your way |
| Is there a way on foot between neighbours that no car can use? | The three layers |
| Does any straight car run pass through a place where people stand? | Section 3.3 |
| Are the districts the same in time and different in looks? | Fair and learnable |
| Does it still work with the heart removed? | It should not; if it does, the heart is decoration |
| What is the worst thing a player can do on it? | Find the dominant strategy now |

The worked example in [SALTMARSH.md](archive/level/SALTMARSH.md) part 3 compares six shapes this way.

*Hand over:* the chosen graph and the reasons the others lost. *Move on when:* the shape survives the last question.

## Step 4. The plan, as data (two or three days)

Put the shape on the grid as rectangles: water, land, roads, pavements, buildings with heights, cover, ways up and down, pockets, pickups, parked cars. Use `tools/levelplan.ts` as the pattern: the plan is data, and a program draws it, walks it and checks it.

Work in this order:

1. Water and land.
2. The ring and the roads. Check the lap.
3. The heart, in detail. It is the hardest part; do it first.
4. The dividers and their crossings.
5. The districts' named places and streets.
6. Buildings as plain blocks, leaving the ways on foot.
7. Roof runs and the level below the street.
8. Pockets. Stand on each (in the head) and say what it faces.
9. Pickups, tier by tier.
10. Parked cars.

After each, run the tool. It reports:

- land and its shares (buildings, road, open ground, ground no car can reach);
- from every pocket: seconds to the prize on foot, to the square by car, to a basic weapon, to a parked car; and the distance to the next pocket;
- seconds between every pair of named places, on foot and by car;
- the worst and mean time from anywhere to a rocket, to health, to the prize;
- for team modes, each zone's time from each side;
- faults: a pocket or pickup not on its level, anything that cannot be reached, a parked car that cannot drive off, pockets within a screen of each other.

Change the plan until the report says what the budget said. Moving a pocket five blocks or a zone to the next junction is the work at this stage; it is the work Johnston did when he moved a spawn.

*Hand over:* the plan data, the drawings, the report. *Move on when:* no faults, and every number is inside its budget or the budget has been changed on purpose.

**What the paper plan cannot tell you:** whether fights are good, whether cover is right, whether a position is abused, whether a player knows where they are, how bots behave. It tells you only that the level is possible.

## Step 5. The block-out (days, then weeks)

Build the plan in the game under a new map id, in flat colour and plain boxes. No art. [AUTHORING.md](level/AUTHORING.md) lists every tool and what it does.

Rules:

- **Every block placed by hand.** The district fills, and the passes that add random ladders, planks and roof steps, are for dressing a finished layout. A hand-made level must be the same every time it is built.
- **Sockets by hand.** Pass zero for every random socket count and list pockets, pickups and parking yourself.
- **A new id.** Several tests name `saltmarsh`; a rebuild under the old id disturbs them.
- **Grey means grey.** Ground colours per district, yes, because they are part of knowing where you are. Buildings, no.

Then, in a loop:

1. Run `levelstats` for the main mode at eight seats, four matches of ten minutes. Then the other modes.
2. Draw the heat maps.
3. Compare with the pass marks (Step 6).
4. Play it yourself for fifteen minutes. Watch somebody else play it for fifteen minutes and say nothing.
5. Change one thing. Double it or halve it. Write down what and why.
6. Run again.

*Hand over:* a block-out that meets the pass marks and that its owner would rather play than the last level. *Move on when:* three runs in a row need no change to the layout.

## Step 6. The pass marks

Measured by `levelstats` with eight bots. The targets are first guesses set from Saltmarsh's own measurements and the few published figures; correct them when human matches are recorded.

| Measure | Saltmarsh today | Target | Source of the target |
|---|---|---|---|
| Time with no enemy within 28 blocks | 34% | Not a pass mark: the bare shape of a map this size gives 58% whatever the layout (SALTMARSH.md 16.2). Read it only to compare two builds of one map. | |
| Appearing to first blow, median | 22 s | 12 to 15 s | Dirty Bomb's 8 to 12 s to objective, plus time to arm |
| The same, slowest tenth | 61 s | 35 s or less | War Robots' 40 s |
| Appearing to an enemy within 12 blocks, median | 11 s | 8 to 12 s | Dirty Bomb |
| Damage within 3 s of appearing | not yet measured | under 5% of lives | Black Ops 2's definition |
| Deaths within 5 s of appearing | 1.9% | under 3% | This project |
| Busiest spawn place's share of returns | 30% | 12% or less | Two pockets per player |
| Each district's share of deaths | 1% to 43% | 15% to 30% | Halo 3's reading of heat maps |
| The heart's share of deaths | none | 15% to 25% | This project |
| Busiest 5 squares of 16 blocks, share of deaths | 35% | 25% to 40% on a map half the size | This project |
| Pickups taken at least once a match | 54% | 90% or more | "Dead space, rework it" |
| Deaths with no player behind them | 12% (arrests) | none in deathmatch | Principle 16 |
| Kills shared among equal bots (evenness, 0 to 1) | not yet measured | 0.9 or more | Lanzi's measure |
| Team win rate per side | not yet measured | 45% to 55% over 30 matches | The Level Design Book |
| From first blow to death, median | 1.1 s | Longer than today on the same weapons | Cardamone's measure |
| Pocket to a basic weapon, worst | 43 blocks | 10 blocks | "A few seconds" |
| Pocket to a parked car, worst | 32 blocks | 15 blocks | GTA2 mapping rules |
| Time in a vehicle | 60% | 35% to 50% | A choice, not a need |
| Kills from above the street | 13% | 8% to 15% | Roofs matter but do not rule |
| Bots stuck for 12 s | 2 a match | none | |
| Dead ends | 2 | none without a second way off | |

**How to read heat maps.**

- *Where players come back:* an even scatter over all the pockets. A cluster is a spawn rule fault.
- *Where players die:* several warm areas, one in each district and one at the heart. One hot spot is a killing ground: find what makes it (a spawn, a single route, a position). A cold district has no reason to be visited: move a strong pickup there.
- *Where players are:* if it follows the roads and nothing else, the level is being driven and not played; look at pocket-to-weapon and pocket-to-place distances.
- *Pickups used:* anything hollow is either unseen, unreachable, or not worth its detour.

**How many matches.** No source gives a figure. Use four matches of ten minutes per setting to see a pattern, and ten or more to compare two layouts. Do not read a square with fewer than about thirty deaths in it.

**What bots cannot tell you.** Whether a player is lost; whether a strong position is abused; whether the level is fun. Bots know where everyone is, never camp and never learn. Treat every bot figure as a regression test.

## Step 7. Recording people

Before judging any block-out by its owner's own play, record that play: positions every second, every death with its cause and place, every pickup, every spawn. The same drawings then show bots and people side by side. Halo 3's team found their own maps' faults this way, not by opinion. This tool does not exist yet (Part 5).

## Step 8. When to throw a layout away

After three rounds of changes, start again from Step 3 if:

- players still do not know where they are after appearing;
- one position holds the map;
- a district stays under a tenth of the play whatever is put in it;
- one side keeps winning a team mode;
- the time to a first fight cannot be brought down without spawning players into fights.

A block-out is cheap. Ascent was one for three years. A level with art on it is not cheap, and that is the reason for the order.

## Step 9. Art, last

Once the layout is locked: ground, then props and plants, then buildings for this level, then light. Nothing in the art pass may change what blocks movement, shots or cars. Anything that does goes back to Step 5.

---

# Part 5. What the engine needs first

These are things the method assumes and the code does not yet have. Each can be built and proved on the present Saltmarsh before a new level is drawn, which is the project's standing order of work: engine before content. Detail is in [AUTHORING.md](level/AUTHORING.md) section 3.4 and 8.

| # | Need | Why | Where it lands |
|---|---|---|---|
| 1 | A pickup with a chosen kind and its own clock at a chosen cell | Placement by hand | A kind and a time on each spot; the match setup reads them in place of its fixed lists |
| 2 | A spawn point with a facing, an optional side, and standing points | Spawn pockets | The spawn list; the spawn chooser |
| 3 | The spawn chooser of section 3.7 | The largest single fault found | One function; record "fought within 3 s" per pocket |
| 4 | No hospital door in matches | It sends everyone to one place | A match setting |
| 5 | One power item on a clock, called beforehand, marked on screen and minimap | Rhythm | A new kind of socket; the time must reach network clients |
| 6 | Bots that know the clock | They will not come otherwise | When the call sounds, the item's worth to a bot ignores distance |
| 7 | Bots that shoot up and down a level | Until then a towpath or a roof is a wall to them | Already done for maps with sloped ground; extend it |
| 8 | Capture zones and team sides named by the map | They are picked by rule today | The map's sockets |
| 9 | Police, traffic and pedestrians set per mode; traffic thinned per district | The map must never kill by itself | Match settings; a zone type that already exists unread |
| 10 | Posts: an edge people and shots pass and cars do not | Closing ground to cars today takes two bollard props per block | A new edge type, or a helper that lays bollards along a line |
| 11 | A low wall that stops shots and can be jumped | There is none. Stalls and half-blocks probably do not stop shots | A new edge type about 0.6 high |
| 12 | Planks, ladders and roof steps placed exactly, and the random passes switched off | A hand-made level must not change when a lot is edited | Helpers and a switch |
| 13 | A timed arrival of a vehicle | The late tank | A socket with a time |
| 14 | Recording human matches, and drawing them | Bots are not people | A log of positions, deaths, pickups and spawns; `leveldraw` already draws the result |
| 15 | Per-map defaults: seats, modes offered, traffic | The player-count hint is unused | The map index |
| 16 | A measure of "fought within 3 s of appearing" and of evenness of kills in `levelstats` | Two of the pass marks | The tool |

Any change to how pickups or zones are worked out from the map alters what every machine computes for itself, so the network protocol number must rise with it.

**Done on 2026-12-20:** items 1 to 9 (traffic per district excepted), 10, 11, 13 and 16. Still to do: 12 (the builder's chance passes are switched off by hand in `maps/saltmarsh2.ts`), 14 (recording people) and 15.

---

# Part 6. Checklists

## Before drawing

- [ ] One sentence.
- [ ] Seats, main mode, second mode.
- [ ] Which districts take cars.
- [ ] Land, lap, worst walk, time to a first fight: each a number with a reason.
- [ ] What pulls the match together, and how often.

## The shape

- [ ] One heart.
- [ ] 8 to 13 named places.
- [ ] Three ways into each, one of them closed to cars.
- [ ] Every way on a loop.
- [ ] A ring.
- [ ] No straight car run through a fight space.
- [ ] Districts alike in time, unlike in looks.

## The plan

- [ ] Road 15% to 25% of land.
- [ ] A crossing of every divider each 20 to 25 blocks.
- [ ] Fight spaces 12 to 30 across, with a reason to enter and cover inside each entrance.
- [ ] At most three levels; two or three roof runs; three ways up each.
- [ ] Tall things at the edges.
- [ ] Two pockets per player, in two rings, none within 30 blocks of the heart or a screen of another.
- [ ] Each pocket: wall behind, open way ahead, weapon in 3 s, car in 5 s, two ways out.
- [ ] About five pickups per player in four tiers.
- [ ] No two strong pickups on one screen. Each district has two or three, all different.
- [ ] A rocket within about 15 s of anywhere a car hunts.
- [ ] The power item on the most exposed crossing.
- [ ] Team zones the same time from each side, to within 2 s.
- [ ] The plan tool reports no faults.

## The block-out

- [ ] A new map id. Every block by hand. No art.
- [ ] Every pass mark in Step 6 measured.
- [ ] Heat maps drawn and read.
- [ ] Played for fifteen minutes; watched for fifteen.
- [ ] One change at a time, written down.

## Before art

- [ ] Three runs with no change to the layout.
- [ ] The owner prefers it to the last level.
- [ ] Human matches recorded and drawn.

---

# Words used

| Word | Meaning here |
|---|---|
| Block | The unit of the grid: one cell, one storey. |
| Heart | The place in the middle where the timed item appears. |
| Named place | A square, yard or crossing with a name, three ways in and something in it. |
| Pocket | A small place made for players to come back in. |
| Prize | The power item. |
| Ring | The road all the way round. |
| Roof run | A chain of low roofs joined by planks, meant to be travelled. |
| Way on foot | A route no car can follow. |
| Call | The announcement before a timed thing appears. |
| Pass mark | A measured figure a block-out must reach. |
| Screen | What a player sees: about 19 by 15 blocks on foot, 33 by 27 from a car at speed. |

# What was not found

- Any designer's writing on levels for a game seen from overhead with cars and guns together. The rules in Part 3 for that are this project's own.
- Any published figure for land per player, for the screen share a driver needs ahead, or for cover spacing in a top-down game.
- Any first-hand account of level design for Hotline Miami, Nuclear Throne, Brawl Stars, Twisted Metal's arenas or Burnout Paradise's roads. What is quoted from those is from critics or summaries and is marked.
- Halo's and Call of Duty's real spawn weights. The Halo figures are players' measurements.
- A minimum number of matches for a heat map to be trusted.

Every starred or "start at" figure in this handbook is therefore a hypothesis. The method in Part 4 exists to test them.
