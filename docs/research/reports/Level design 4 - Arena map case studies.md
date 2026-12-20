<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Arena map case studies: research report

**Evidence tags.** [R] = page fetched and read this session (through a summarising fetch tool, so re-check any number before printing it). [S] = search-snippet only. [M] = from memory, unverified.

**Access limits.** Liquipedia, Fandom wikis (Quake, CoD, Battlefield, CS), tf2maps.net, the Valve Developer Wiki, MapCore, ESReality and web.archive.org all refused fetches. The PC Gamer and GamesRadar articles came back truncated. The Quake, CoD and Battlefield sections therefore lean on [M] more than I would like.

---

## 1. Quake duel/FFA

### Timers and the control concept
- Quake 3 source constants: armour 25 s, health 35 s. [S, ioquake3 `g_items.c` via search]
- Mega 35 s (Q3Radiant manual default) [S]. Weapons 5 s in FFA/duel, 30 s in team DM; powerups 120 s. [M]
- QuakeWorld: all armours 20 s; mega returns 20 s after its bonus health has decayed away; quad lasts 30 s on a 60 s cycle; pent and ring 5 min. [R, https://quakeworld.nu/wiki/Items]
- QW armour values: GA 100/30%, YA 150/60%, RA 200/80%. [R, same]
- Quake Champions: mega and heavy armour both 30 s. The Dignitas guide teaches the tens-digit trick (0↔3, 1↔4, 2↔5) and calling the next spawn aloud. [R, https://dignitas.gg/articles/how-to-master-quake-spawn-timers-controlling-mega-and-armor]
- "In control" means keeping your own stack full while denying the opponent a fair fight. The limiting factor is task saturation: too many timers for the time available. [R, Dignitas]
- Design implication: two major items, far enough apart that one player cannot hold both cheaply, with a third lesser armour for the out-of-control player. That reading is mine; the "item triangle" as a named concept was not found in any source I could open. [M]

### Spawn rules
- QW spawn modes are documented in detail. KTX avoids the same spawn twice in a row. On a 6-spawn map the repeat chance is about 16% (KTPro), 0% (KTX) or 2.8% (KTX2). [R, https://www.quakeworld.nu/wiki/Spawn_modes]
- The "respawn at one of the farthest half of spawns from the killer" rule for Q3/QL duel is only asserted second-hand on a Xonotic forum. [S]
- Xonotic exposes the same idea as `g_spawn_furthest` (1.0 = always farthest, 0.5 = half random). [S]

### ztndm3 / ztn3tourney1 Blood Run
- **Layout:** small, tight three-level knot of corridors around an RA room and a central T-junction. [R/M]
- **Facts:** by ztn (Sten Uusvali); QW release 1997-12-07; rated small; played 1on1, 2on2 and FFA. [R, https://www.quakeworld.nu/wiki/Ztndm3]
- **QW items:** Quad 1, MH 1, RA 1, YA 1, GA 2, LG 1, RL 2, GL 1. [R, but the wiki table was flattened by the fetch; low confidence apart from "two RLs and a GL", which the prose confirms]
- **Control points:** GL (near RA and MH) and upper RL (near YA). [R]
- **Spawns:** several sit close together in the RA room. From the T-junction you can hear every spawn except the one behind GL. Spawn frags are a standing complaint. [R]
- **Dominant position and counter:** whoever holds the centre can spam grenades and rockets down every path to RA. The out-of-control player uses the long corridors, which favour LG. [R]
- **Revisions:**
  - ztndm3q moves the mega into the long LG–YA hallway and swaps GA for a second YA, mirroring the Q3 version; the wiki describes the result as slower and sneakier. [R]
  - The Q3 tourney edition (2001) removed the quad. [S, lvlworld readme]
  - A later QL update changed the spawns again; a community visualisation maps which are still spawn-fraggable. [S, esreality]
- **Not found:** spawn count and loop timings.
- **Lesson:** separating the mega from the RA is the single change that turned a spam map into a duel standard.

### Aerowalk
- **Layout:** medium, vertical, three-tier atrium with teleporters, built for 1on1. [R, https://www.quakeworld.nu/wiki/Aerowalk]
- **Facts:** by Preacher, 21 Feb 1998; inspired by giggler5; three named control points (RA, YA, Mega); teleporters reward shot placement. [R]
- **Q3 port revision (Centaura, v3.01, 2–4 players):** [R, https://lvlworld.com/readme/id:923]
  - Railgun moved from the bottom pit to the top teleport ledge, to pull traffic upward.
  - RA steps reclined so the RA jump is much harder.
  - YA under the RA replaced by a 50 health, because the YA plus mega cycle let one player sustain indefinitely.
  - YA kept on the GL side so armour is not all on one side.
  - Lower doors removed so rockets and grenades can reach the low RL area.
- **Lesson:** make the top armour cost an execution skill and an exposure; never put a second armour directly beneath it.

### DM4 The Bad Place
- **Layout:** small; one three-floor central room holding most weapons; side rooms each with a teleporter. [R, https://www.quakeworld.nu/wiki/Dm4]
- **RA room:** the only RA and the only real control point. The wiki says close games are decided by the quality of a player's RA spawns. It has just one secure spawn. [R]
- **Mega room:** one entrance. Camping it slows the game but is very risky. [R]
- **Pace:** fast, but spawn fragging can slow it. [R]
- **Lesson:** a single dominant armour makes spawn luck decisive. Accept that only if you want a rush map.

### DM6 The Dark Zone
- **Layout:** figure-eight seen from above; two clearly split floors. [R, https://www.quakeworld.nu/wiki/Dm6]
- **Ends:** RA room at one end with three entrances; GA staircase at the other with two corridors and a teleporter. [R]
- **Items by room:** [R]
  - RA room: RA and RL.
  - RL+Mega room: second RL and MH.
  - Upper main: GL.
  - GA stair: GA, SNG and the map's only rocket ammo pack.
  - Secret: LG and Ring.
- **Teleporter chain:** LG secret → Lower Main → GA stairs ⇄ Mega/RL. The exits are arranged so holding "back" chains you onward. [R]
- **Control:** only two items to time (RA and mega), so the wiki recommends it for teaching map lock. Top players extend control to the LG and the single rocket pack. [R]
- **Legacy:** Halopedia names it as the direct inspiration for Lockout, with three levels all feeding back to the middle. [R]
- **Lesson:** ammo scarcity is a control lever in its own right.

### Q3DM6 Campgrounds and Q3DM17 Longest Yard
No readable source was available; everything here is [M].
- **Q3DM6:** two large halls plus a pillar room. RA sits on the exposed central bridge, Quad on the pillar-room floor, railgun on a raised ledge, and two YAs sit at opposite ends. Best at 4–8 FFA or 4v4 TDM. The transferable idea is that the best armour sits on the most visible bridge and the quad in the lowest, most enclosed room.
- **Q3DM17:** floating platforms in a void linked by jump pads and accelerator pads. The railgun is on a remote platform with total sightlines, countered by its own isolation and by knockback into the void.

---

## 2. Unreal Tournament

### DM-Deck16][
- **Layout:** multi-level main hall whose levels are tied by three slopes, wrapped by a U-shaped corridor, with slime below. [S, Liandri Archives]
- **Facts:** by Elliot "Myscha" Cannon; 2–16 players. [R, https://unrealarchive.org/wikis/the-liandri-archives/DM-Deck16II.html]
- **Weapons:** Bio 1, Shock 2, Pulse 1, Ripper 1, Minigun 1, Flak 2, Rocket 2, Sniper 2, Redeemer 1. [R]
- **Pickups:** [R]
  - Shield Belt on a narrow ledge under the central bridge, ringed by 4 vials.
  - UDamage on a box under the sniper ledge.
  - Body Armor on a box in front of the left lift.
  - Thigh Pads on the bio ledge.
  - Jump Boots in an alcove by the slime pool.
  - 12 vials and 4 health packs.
- **Redeemer:** reachable only by a lift-jump from the Shock area, or by a teleporter on the lowest floor behind the Rocket Launcher. [R]
- **Placement logic:** every top item sits under or below a power position. The belt is below the bridge, the amp below the sniper ledge, and the superweapon is behind an execution or a trip to the floor.
- **Deck17:** differences not documented in any source I could open.

### DM-Morpheus
- **Layout:** three skyscraper tops (tallest NW, middle S, shortest NE) in very low gravity. [R, https://unrealarchive.org/wikis/the-liandri-archives/DM-Morpheus.html]
- **Facts:** by Dave Ewing; 3–6 players. [R]
- **One prize per roof:** Redeemer on NW (tallest), Invisibility on S, Body Armor on NE. [R]
- **Other items:** 2 health packs per tower; Rocket Launchers on the NW upper platform and on the lower road. [R]
- **Catch-up:** the lower road is the safest place from snipers but holds almost nothing, and a jump pad returns you to the towers. [R]
- **Counter to the sniper perch:** the Shock Rifle, which itself spawns in an exposed spot. [R]
- No Shield Belt or UDamage is listed on the page. [R]

### DM-Curse
Page 404. Not verified.

### UT timers and community rules
- UT99 pickup timers (belt about 60 s, armour about 30 s, amp about 2 min) are [M].
- The Unreal Wiki's DM guide recommends belt and armour respawn of about 50–60 s. [R, https://unrealarchive.org/wikis/unreal-wiki/Legacy:Mapping_For_DM.html]
- Other rules from the same guide: [R]
  - PlayerStarts at about 1.5× the maximum player count (7–8 for a 5-player map).
  - Do not cluster strong items; build hot spots that still force movement.
  - Use pickup sounds as position information.
  - Flow dictates architecture.

---

## 3. Halo

Per-map weapon respawn timers are not on Halopedia for any Halo 2 or Halo 3 map I opened. The only numeric timers found are for Chill Out.

### Chill Out (Halo CE)
- **Layout:** asymmetric cluster of rooms with a broken bridge, no bases. [R, https://www.halopedia.org/Chill_Out]
- **Facts:** 2–8 players; designer Stephen Okasaki. [R]
- **Timers:** rockets and camo 120 s; overshield 60 s; other weapons 30 s. [R]
- **Famous position:** rockets held in the pink hallway by the teleporter. [R]
- **Lesson:** two powerups on different clocks (60 and 120) coincide every second cycle, which gives the match a rhythm.

### Lockout (Halo 2)
- **Layout:** central platform ringed by four buildings in a rough figure-eight, three levels, linked by ramps and gravity lifts. [R, https://www.halopedia.org/Lockout]
- **Facts:** 2–8 players; asymmetric. [R]
- **Design history:** [R]
  - Designer Chris Carney.
  - Smallest of nine arena maps; first imagined as a 1v1 map.
  - Designed directly in 3D with no paper plan.
  - Inspired by Quake's DM6; the shotgun hall is borrowed from a Marathon map.
- **Weapons:** sniper on top of Sniper Tower; BRs on the lift tower and BR tower; sword and shotgun low. [R]
- **Positions and counters:** [R]
  - Sniper Tower is countered from BR tower, by a crouch-jump from below, and by explosive barrels that kill the sniper.
  - The lift is countered by an ambush at the drop holes.
  - The shotgun room is countered by grenades.
- **Blackout (Halo 3) revisions:** [R, https://www.halopedia.org/Blackout]
  - Several jumps removed.
  - The Library window removed.
  - No line of fire from BR-tower bottom to sniper-tower bottom.
  - Bottom passage misaligned to cut long fights.
  - BR tower given windows.
  - Recommended count raised to 4–12.

### Midship (Halo 2)
- **Layout:** small, near-symmetric room with two decks, a central bridge and a carbine tower. [R, https://www.halopedia.org/Midship]
- **Facts:** 2–8 players; first map designed for Halo 2. [R]
- **Design history:** Hoberman first tried the smallest possible map ("Cyclone", 2–4 players), judged it too small on paper and scrapped it. Midship's first sketch was for 2v2. [R]
- No weapon counts on the page.

### Guardian (Halo 3)
- **Layout:** four outer areas (Sniper Tower S1–S3, Blue Room, Yellow Lift, Green) meeting at a two-level circular centre. [R, https://www.halopedia.org/Guardian_(map)]
- **Facts:** 2–6 players; designer Steve Cotton. Frank O'Connor said it was never meant to replace Lockout but shares its scale. [R]
- **Items:** [R]
  - Sniper Tower: sniper at the bottom; overshield and carbine in S2.
  - Centre: gravity hammer on the lower floor; the top floor is open with no cover and no weapons.
  - Bottom Blue: shotgun in a dead-end hall.
  - Yellow: active camo on the curved walkway.
  - Green: bubble shield on a stump.
- **Man cannons (three, all one-way):** Bottom Blue → Sniper Tower; Yellow walkway → centre; Green → the camo spawn. [R]
- **Lift:** Yellow gravity lift with drop holes either side. [R]
- **Matchmaking revision:** two Maulers removed; flare swapped for a power drain. [R]
- **Lesson:** the empty top-centre is a crossing, not a position. The prizes are underneath it or at the ends.

### The Pit (Halo 3)
- **Layout:** mirror-symmetric training yard: two bases, each with a three-level sniper tower, joined by four parallel connections. [R, https://www.halopedia.org/The_Pit]
- **Facts:** 4–10 players; designers Cotton and Carney. [R]
- **The four connections:** Rocket Hall, Camo Hall, Sword Room and Overshield Alley (three entrances). [R]
- **Per side:** sniper, shotgun, Brute Shot, regenerator, turret. [R]
- **Neutral:** one rockets, one sword, one overshield, one camo. [R]
- **Design history:** the first block-out was rooftop running. It was judged a disaster and the middle street became a wall. Flag placement was borrowed from Zanzibar. [R]
- **Pit Stop revision (2008):** blocked spawning in the room above the flag. [R]
- **Lesson:** four neutral prizes in four parallel lanes means no team can contest everything, so each opening is a choice.

### Narrows (Halo 3)
- **Layout:** symmetric bridge with an open upper deck, a covered lower deck and one man cannon per base firing to the opposite base. [R, https://www.halopedia.org/Narrows]
- **Facts:** 2–8 players. [R]
- **Man cannon risks:** fixed arc, mid-air collisions kill, and campers wait at the landing. [R]
- **Revisions:** [R]
  - Dec 2007: top-bridge Maulers cut and moved.
  - Aug 2008: shotgun and camo removed; rockets moved from top-centre to bottom-centre; bubble shield moved to top-centre.
- **Lesson:** putting rockets on the low, covered route gives the exposed top route a reason to be empty and the low route a reason to be fought over.

### Blood Gulch (Halo CE)
- **Layout:** enclosed canyon, a base at each end, open field between. [R, https://www.halopedia.org/Blood_Gulch]
- **Facts:** 4–16 players. [R]
- **Teleporters:** one on each base roof, exiting mid-field. [R]
- **Asymmetries:** Blue has a sniping ledge near Red; Red has side tunnel access. [R]
- **Coagulation revision:** bases excavated for more room; a Banshee added per base. [R]

### Valhalla (Halo 3)
- **Layout:** river valley, two beacon-tower bases, two hills in the middle. [R, https://www.halopedia.org/Valhalla]
- **Facts:** 6–16 players; Steve Cotton's five-minute napkin sketch. Goal: Blood Gulch's base-to-base play, but crossable on foot. [R]
- **Man cannons:** the large front one throws you about a third of the way into the field; small side ones reach a nearby cliff. They replace teleporters, at the cost of being helpless in flight. [R]
- **Bases:** three entrances each. [R]
- **Items:** [R]
  - Spartan Laser on the higher central hill; turret on the lower hill.
  - Per base: sniper, Missile Pod and power drain on the roof.
  - Shotgun in each cave.
- **Vehicles:** default Banshee, Warthog, Wraith and 2 Mongooses per base. Matchmaking drops the Wraith. [R]
- **Vehicle counters:** Laser (neutral, exposed hill), Missile Pod (per base, for Banshees), power drain. [R]
- **Beta revision:** base trip mines removed for killing friendlies. [R]

### Standoff (Halo 3)
- **Layout:** cliff-edged peninsula with two large, labyrinthine bunkers facing across a rock-filled dip. [R, https://www.halopedia.org/Standoff]
- **Facts:** 4–12 players. [R]
- **Middle:** one Spartan Laser. [R]
- **Per team:** [R]
  - Rockets, cut to one magazine for balance.
  - Active camo beside the rockets.
  - One Warthog parked out front.
  - A roof turret.
- **No sniper rifles on the map.** [R]
- **Bases:** each has a switch that opens its own windows and back door, and it cannot be reset. [R]
- **Vehicle counters:** Brute Shot flip, plasma pistol, power drain, rockets, and rocks that punish cutting through the middle. [R]

### Sandtrap (Halo 3)
- **Layout:** long-axis dune map with a base at each end and a central two-floor spine (vehicle ramp on top, infantry corridor through). [R, https://www.halopedia.org/Sandtrap]
- **Facts:** 6–16 players; designer Justin Hayward, aiming at the ultimate Warthog map that still suited infantry. Carney took over the layout. [R]
- **Vehicles per base:** Elephant (mobile base), Chopper, Mongoose, 2 Warthogs. One neutral Banshee by the crashed Phantom. [R]
- **Boundary:** minefield. Towers cut from about a dozen to six. [R]
- **Sand Tarp variant:** Elephants removed; Prowler swapped for a Warthog; extra turret per base. [R]

---

## 4. Call of Duty small maps

### Nuketown (Black Ops, 2010)
- **Layout:** two mirrored two-storey houses with back yards, facing across a road with a bus and a van as mid cover. [R, https://en.wikipedia.org/wiki/Nuketown]
- Described as very small. [R]
- **Origin:** an email suggesting a small map based on nuclear test towns, built by Adam Hoggatt. [S]
- **Reception:** praised as the fairest map for its symmetry, and criticised (Play magazine) as predictable within fifteen seconds and unsuited to TDM. [R]
- **Structure:** two long side sightlines plus upstairs windows over the middle; spawns flip between yards when one house is overrun. [M]

### Shipment (CoD4, 2007)
- **Layout:** small square with four container blocks forming a cross intersection; angled containers on the walls. [R, https://en.wikipedia.org/wiki/Shipment_(Call_of_Duty)]
- **Size:** crossable in about ten seconds. [R]
- **Origin:** by Geoff Smith; designed for split-screen; shipped by accident. The article notes a possible, speculative link to fy_iceworld. [R]
- **What breaks:** players are killed on spawning. [R]
- **2019 revision:** fixes to reduce spawn-killing, plus more verticality. [R]

### Rust, Hijacked, Raid, Standoff, Firing Range
No source opened; all [M].
- **Rust:** square yard around one central tower. The tower is the power position and is exposed from every side.
- **Hijacked:** yacht with two end cabins and an open mid deck, plus a below-deck tunnel that prevents a hard spawn trap. Activision's guide calls the cabins the most contested points. [S]
- **Raid and Standoff:** the reference three-lane 6v6 maps. One study notes Raid's rounded shape leads to fuller use of the map. [R, https://sites.google.com/view/samsmalllvldesign/call-of-duty-multiplayer-level-design-case-study]
- **Firing Range:** a central tower overlooks three lanes and is countered by multiple entries and wall penetration.

### Stated rules
- Treyarch's Matt Scronce: "Every lane needs a purpose." [R, https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/]
- From the same interview: [R]
  - Every power position gets an opposing power position.
  - Cover on one side is matched on the other.
  - No single spot may see the whole map.
  - A player should know where they are on spawn.
- Geoff Smith tracks the distances at which players first meet. [R, https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow]

**Why loved, what breaks:** time-to-contact is a few seconds, the map is learnt in one match, and outcomes feel fair in symmetric cases. The failure is always the same: spawn points inside enemy sightlines with no third exit.

---

## 5. Counter-Strike

### Inferno
- **Design history:** [R, https://en.wikipedia.org/wiki/Inferno_(Counter-Strike)]
  - Built in two weeks by Chris "Narby" Auty in 2001.
  - CS:Source moved the CT spawn from a narrow alley to an open court.
  - The October 2016 update widened narrow paths and improved visibility to give Ts more options.
  - CS2 adjusted Banana.
- **Structure:** few chokepoints but many angles; a T entering B must check seven common spots. [R, https://dignitas.gg/articles/what-makes-a-map-ct-sided-the-factors-that-define-map-design]
- **Balance:** one of the most even win rates in CS:GO. [R, Wikipedia]

### Mirage
- **Layout:** two sites with two entrances each, tied by mid; described as three-lane. [R, https://en.wikipedia.org/wiki/Mirage_(Counter-Strike)]
- **Origin:** community map de_cpl_strike, remade by Valve in June 2013. [R]

### Nuke
- **Balance:** persistently CT-sided, described as a fortress for defenders. [R, https://en.wikipedia.org/wiki/Nuke_(Counter-Strike)]
- **2016 revision:** aimed at readability and clearer room identity for callouts. [R]
- The stacked sites with vents are [M].

### Overpass
- Called strongly CT-sided, with quick rotations. [S]

### Timing rules
- One MapCore designer's targets: about 10 s for a rushing CT to meet a rushing T at a site choke, and about 15 s rotation between sites. This is a working number, not Valve's. [S]
- On Train a rotating CT reaches lower B a little over 5 s before the T. [R, Dignitas]

### fy_iceworld, fy_pool_day, aim_map
- "fy" means fight yard: simple, symmetric, with weapons on the ground and contact within seconds. [S]
- fy_pool_day is credited to Squall. [S]
- fy_iceworld's earliest known copy is in an August 2001 map pack, and its authorship is disputed. [S]
- They endure because there is no economy, no learning curve and no walking.

---

## 6. Team Fortress 2

| Map | Health | Ammo | Capture time (×1) | Source |
|---|---|---|---|---|
| Viaduct | 4 medium | 6 medium | 12 s in the wiki table (conflicts with a 2010 changelog entry, 6 s → 3 s) | [R, https://wiki.teamfortress.com/wiki/Viaduct] |
| Harvest | 4 small, 4 medium | 8 medium | 16 s | [R, https://wiki.teamfortress.com/wiki/Harvest] |
| Badlands | 14 small, 4 medium | 20 small, 2 medium | last 4 s, second 16 s, mid 20 s | [R, https://wiki.teamfortress.com/wiki/Badlands_(Control_Point)] |
| Process | 7 small, 8 medium | 12 small, 8 medium | last 4 s, second 14 s, mid 22 s | [R, https://wiki.teamfortress.com/wiki/Process] |

### Viaduct
- Point on a summit under a rail bridge. [R]
- Three exits from the transition building, to Stairs, Valley and Hill. [R]
- No health on the point itself. [S, tf2maps guide]

### Harvest
- Roofless centre shed open at both ends. [R]
- Two-storey farmhouse per team with a roof over the point; three doors on the mid side, two on the spawn side. [R]
- Began as an Arena map. [R]

### Badlands
- Mid on a rail bridge with three paths per team plus a valley under it. [R]
- Second point on a rock spire. [R]
- Forward spawns: one unlocks on taking mid; the foremost, in the House, unlocks on taking the enemy's second point. [R]
- 2016–17 revisions: last-point capture raised from 1 s to 2 s; attackers' spawn advantage on last cut by 1 s. [R]

### Process
- Same forward-spawn ladder as Badlands. [R]
- The alpha changelog is a rare record of stated reasons: [R]
  - Removed a second rollout to mid, to ease pacing and give Medics room.
  - Removed one mid exit, to reduce flanks.
  - Reverted a ledge at second because snipers covered half of mid from it.
  - Added a room above last to stop height camping.

### Rules
- Respawn waves are 10 s on most maps, so a real wait of 10–20 s. Wave time is shortened for the team holding more points. Packs respawn in about 10 s. [R, https://wiki.teamfortress.com/wiki/Respawn]
- tf2maps KOTH guide: [S]
  - Put health and ammo in a staging area just before the point, not on it.
  - A defender who dies must not be able to respawn and return before the capture completes.
- Other tf2maps guidance: [S]
  - Mostly small packs, with a few mediums in central spots.
  - Full kits only with a clear reason.
  - Smaller kits the closer you are to heavy fighting.
  - Few packs near spawn.
  - Ammo favours defenders.
- One measured detour: 4–6 s to drop off a point for a medium kit and return. [R, https://cordonationhammer.blogspot.com/2015/08/health-and-ammo-placement-objectives.html]
- Valve Mapper's Reference numbers (player hull, class speeds, sentry range of about 1100 units, pack percentages) could not be opened. Do not print them without checking. [M]

---

## 7. Battlefield

### Operation Metro (BF3)
- Described as the smallest and most linear map in the base game, full of chokepoints. [S]
- Rush has four stages. [S]
- Popular because it is constant infantry contact with no vehicles and no long walks. [S]
- DICE's own successor (BFV Operation Underground) added flank routes, which implies the original stalemated. [S]
- The specific ticket-hall stair and escalator choke is [M].

### Grand Bazaar (BF3)
- A central infantry alley (the "Alley of Death") and an open vehicle boulevard around it. [R, https://www.ea.com/games/battlefield/battlefield-6/news/cairo-bazaar-developer-map-guide]
- Niklas Åstrand says the original side alleys were added to prevent balance problems and give infantry a way past the main alley. [R]
- BF6 remake changes: [R]
  - Extra alleyways and overhead cover out of each HQ, to avoid spawn-trap bottlenecks.
  - Cover added to the previously very open boulevard, which was brutal in Rush.
  - Destructible walls used as pressure-release valves on chokepoints.
  - Mines named as the main counter to fast vehicle lanes.

### Strike at Karkand (BF2)
- Designer David Spinnier wanted an asymmetric, defence-focused battlefield: infantry defenders against heavy armour. [S]
- Narrow streets make vehicles dangerous to drive. [S]
- A third of the city sits lower, so ramps and stairs matter. [S]
- No aircraft on any size. [S]

---

## 8. Published numeric rules of thumb

| Rule | Source | Tag |
|---|---|---|
| PlayerStarts at about 1.5× max players | Unreal Wiki | R |
| Belt/armour respawn about 50–60 s | Unreal Wiki | R |
| Power weapons/powerups: 1 on small maps, 3 on medium, 5–7 on large | ForgeHub collaborative guide, https://archive.forgehub.com/goto/post?id=919000 | R |
| No more than about 10 BRs on a map; place them in neutral areas, not at every spawn | ForgeHub | R |
| Recent teammate death suppresses nearby spawns for about 20 s (Halo 3) | ForgeHub | R |
| Spawns face a path or objective, never a wall | ForgeHub | R |
| KOTH hill lasts at least 90 s; game length 2/3–3/4 of the time limit | ForgeHub (one poster) | R |
| Any defensible area needs three entrances | Game Developer, citing Halo 4 designers | R |
| No player should need a 180° turn to find the route | Game Developer | R |
| CS: about 10 s to first choke contact, about 15 s rotation | MapCore thread | S |
| Main route about 2× the width of a side route | Game Developer, "Level Design for Combat" | S |
| KOTH: no die-respawn-return before the capture completes | tf2maps | S |
| TF2 respawn wave 10 s; pack respawn about 10 s | TF2 wiki | R |
| Do not make a map "item-runnable" (all top items in seconds) | Quake3World | S |
| Ammo away from its weapon forces movement | Quake3World | S |
| Too many chokes per objective overwhelms a 5-player defence | Game Developer, Dust II analysis | R |

Not found anywhere: published corridor widths in player-widths, sightline maxima, or health-per-area figures.

---

## (a) Comparison table

Entries in parentheses are [M]. "n/f" = not found.

| Map | Players | Nodes | Levels | Major items | Timers |
|---|---|---|---|---|---|
| ztndm3 (QW) | 2–4 | (~6) | 3 | RA, YA, MH, Quad, 2 RL | armour 20 s, quad 60 s |
| Aerowalk | 2–4 | (~6) | 3 | RA, YA, MH, 2 RL, RG (Q3) | 20 s QW; 25/35 s Q3 |
| DM4 | 2–4 | centre + side rooms | 3 | RA, MH, Quad, 2 RL | 20 s |
| DM6 | 2–4 | 6 | 2 | RA, GA, MH, 2 RL, Ring | 20 s; ring 5 min |
| Q3DM6 | (4–8) | (3 halls) | (2–3) | (RA, Quad, RG, 2 YA) | 25 s; (120 s) |
| Q3DM17 | (4–8) | (4 platforms) | (3) | (RG, Quad, MH, RA) | 25/35 s; (120 s) |
| Deck16][ | 2–16 | hall + U-corridor | 3+ | Belt, Amp, Redeemer, Armor | (60/120 s) |
| Morpheus | 3–6 | 3 towers + road | 4 | Redeemer, Invis, Armor | n/f |
| Chill Out | 2–8 | ~7 rooms | 2 | Rockets, Camo, OS | 120/120/60 s |
| Lockout | 2–8 | 5 | 3 | Sniper, Sword, Shotgun | n/f |
| Midship | 2–8 | (5) | 2 | (Sword, Shotgun) | n/f |
| Guardian | 2–6 | 5 | 2–3 | Sniper, Hammer, OS, Camo | n/f |
| The Pit | 4–10 | 2 bases + 4 lanes | 3 | Rockets, Sword, OS, Camo, 2 Snipers | n/f |
| Narrows | 2–8 | 2 bases + 2 decks | 3 | Rockets, 2 Snipers, OS | n/f |
| Blood Gulch | 4–16 | 2 bases + field | 1 | Snipers, Rockets, vehicles | n/f |
| Valhalla | 6–16 | 2 bases, 2 hills, 2 caves | 2 | Laser, 2 Snipers, 2 Missile Pods; 11 vehicles | n/f |
| Standoff | 4–12 | 2 bunkers + mid | 2 | Laser, 2 Rockets, 2 Camo; 2 Warthogs | n/f |
| Sandtrap | 6–16 | 2 bases + spine | 2 | Laser, Rockets; 2 Elephants | n/f |
| Nuketown | (6v6) | 2 houses, 2 yards, street | 2 | none | — |
| Shipment | (6v6) | 4 blocks | 1 | none | ~10 s to cross |
| Inferno/Mirage | 5v5 | 2 sites + mid | 2 | economy | (round 1:55) |
| Viaduct | (12v12) | point, 2 houses, 2 yards | 3 | 4 medium health, 6 medium ammo | wave 10 s |
| Harvest | (12v12) | shed, 2 farmhouses | 2–3 | 4 small + 4 medium health | cap 16 s |
| Badlands | (6v6–12v12) | 5 points | 3 | 18 health, 22 ammo | caps 4/16/20 s |
| Process | (6v6–12v12) | 5 points | 3 | 15 health, 20 ammo | caps 4/14/22 s |
| Metro | (up to 64) | (3 sections) | 2 | — | — |
| Grand Bazaar | (up to 64) | alley + ring | 1–2 | IFVs | — |

---

## (b) Patterns

1. **Prize on the bridge.** The best armour or weapon sits on the most exposed crossing. Seen in Q3DM6 (RA, [M]), Badlands mid, Viaduct. Use it when you want the strongest item to cost exposure.
2. **Prize under the bridge.** Deck16 belt, Guardian hammer, Narrows rockets after 2008. Use it to pull players off the dominant high route.
3. **Split the stack.** Mega far from top armour. ztndm3q, Aerowalk v3.01. Use it in any duel or small FFA to stop one player sustaining.
4. **Third armour for the loser.** YA on the far side: Aerowalk's GL-side YA, DM6's GA. Always include one in 1v1.
5. **Skill-gated pickup.** Aerowalk RA jump, Deck16 Redeemer lift-jump. Use it for the single strongest item.
6. **Dead-end power room.** DM4 mega room, Guardian shotgun hall, Lockout shotgun room. The reward is real and the camper is trapped; a grenade is the counter.
7. **Three-entrance hard point.** DM6 RA room, Overshield Alley, Valhalla bases, Viaduct exits. This is the default for anything defensible.
8. **Figure-eight through one centre.** DM6, Lockout, Guardian. Use it for 2–8 players when you want constant re-contact.
9. **Empty centre as crossing.** Guardian's top middle has no cover or items. It stops the middle becoming the camp.
10. **One-way drop.** Badlands battlements, Lockout and Guardian lift holes. Fast commitment with no return.
11. **One-way launcher with a helpless arc.** Valhalla, Narrows and Guardian man cannons. Speed is paid for with vulnerability and a predictable landing.
12. **Teleporter chain.** DM6, DM4. Use it on small maps to break map lock and reposition a fresh spawn.
13. **Roof teleporter or cannon out of base.** Blood Gulch, Valhalla. Gets infantry into a vehicle map on foot.
14. **Neutral anti-vehicle weapon on an exposed hill.** Valhalla and Standoff Laser. Vehicle control is contested, not owned.
15. **Per-base counter to the other side's vehicle.** Valhalla Missile Pod versus Banshee; power drain and plasma pistol in Standoff. Every vehicle should have a counter at each base.
16. **Infantry alley beside vehicle boulevard.** Grand Bazaar, Sandtrap spine, Karkand. Use it for any mixed map.
17. **Pressure-release flank on a choke.** Grand Bazaar side alleys, Hijacked under-deck. Its absence is Metro's problem.
18. **Forward spawn ladder.** Badlands, Process. The spawn advances with territory; tune the last-point advantage in seconds.
19. **Staging-area supplies.** Viaduct. Health before the point, not on it.
20. **Central medium, peripheral smalls.** Process, Badlands, Harvest.
21. **Mirrored power positions.** Nuketown houses, Pit towers, Harvest roofs. Every perch has an equal opposite.
22. **Parallel neutral lanes with one prize each.** The Pit's four halls. Forces a split at the opening.
23. **Offset powerup clocks.** Chill Out 60/120. Periodic double-spawn moments.
24. **Ammo as control.** DM6's single rocket pack; ammo placed away from its weapon.
25. **Reduced-ammo power weapon.** Standoff rockets at one magazine. Tune by ammunition before removing the weapon.
26. **Remove sightlines in the remake.** Blackout, Process B4. Long cross-map lines are the first cut.
27. **Single-tower yard.** Rust and Firing Range [M], Morpheus. The power position is visible from everywhere.
28. **Ten-second yard.** Shipment, fy_iceworld. Only for modes where spawn deaths are acceptable; needs spawn protection or flipping.
29. **Safe but empty low ground.** Morpheus road. A recovery route with nothing to hold.
30. **Base door switch.** Standoff. The defender's choice changes the geometry and is not reversible.

---

## (c) What could not be verified

- **Quake 3/QL item layouts** for Q3DM6, Q3DM17, QL Blood Run and QL Aerowalk. Everything about them is from memory.
- **Spawn-point counts** for every Quake map. Not stated in any source opened.
- **The Q3/QL duel spawn rule** (farthest half from the killer). Second-hand forum claim only.
- **Loop timings in seconds** for any Quake map.
- **The "item triangle"** as a named, sourced concept.
- **QuakeWorld item tables.** The fetch flattened the wiki table and returned an identical count row for ztndm3 and DM4 and a near-identical one for Aerowalk. Treat counts other than those confirmed in prose as unreliable.
- **Dignitas 30 s timers.** I attribute them to Quake Champions; the article summary did not name the game.
- **UT99 pickup timers, DM-Curse entirely, and Deck17's differences.**
- **Halo 2/3 weapon respawn timers.** None found. A 2015 Bungie.net forum post lists them but needs JavaScript.
- **Bungie designer commentary.** Weekly updates, podcasts and any GDC talk were not located. The PC Gamer oral history (https://www.pcgamer.com/the-story-of-halo-2s-iconic-multiplayer-maps-tight-deadlines-a-tiny-team-and-a-visit-from-napoleon-dynamite/) was truncated. Designer facts here come via Halopedia's citations.
- **Midship and Sandtrap weapon lists; Blood Gulch vehicle counts.**
- **Rust, Hijacked, Raid, Standoff, Firing Range.** No source read. Dimensions for every CoD map and the spawn-flip logic were also not found.
- **CS site timings** per map, Nuke's and Overpass's layouts, and the fy_/aim_ authorship.
- **TF2 numbers** from the Valve Mapper's Reference and tf2maps guides. KOTH respawn times and the Viaduct capture-time discrepancy are unresolved.
- **Operation Metro's layout and Karkand's flanks.** Snippets and memory only.
- **Numeric rules** for corridor width, sightline maximum and health per area. None found published.
- **Joel "wviperw" McDonald's Competitive Level Design Guide.** It is cited by the Quake3World item-placement thread (https://quake3world.com/forum/viewtopic.php?p=989410) as the most thorough Quake treatment. It was not retrieved and is the best next lead.
