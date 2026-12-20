<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Why celebrated competitive maps work: sourced study

**Verification key:** **[R]** = I read the source page directly this session. **[S]** = seen only in a search-result summary, page not opened or truncated. **[M]** = my prior knowledge, not confirmed this session; treat as unverified.

## 1. de_dust2

**Johnston's own account [R]** ([Making of Dust](https://www.johnsto.co.uk/design/making-dust), [Making of Dust 2](https://www.johnsto.co.uk/design/making-dust2))
- **Origins:** He started Dust in summer 1999, aged 16, working from early Team Fortress 2 screenshots. He built it room by room with little planning and credits "incredible luck and lack of imagination".
- **First contact was timed:** He timed each team's run to the central corridor and made the distances equal, to control where first contact happens.
- **Defender geometry:** The upturned-T hallway gave CTs two defensive positions against a single T entrance, which he says paced the teams.
- **Small changes swung balance:** Moving CT spawns forward in Beta 6.1 made the map CT-favoured and was reverted in 6.5. A crack in the sniper-nest wall "backfired" and was removed. He rejected an underpass staircase because it would have become the fastest T route.
- **Bomb site move:** Jess Cliffe suggested moving site B from the underpass to CT spawn, which Johnston calls "undoubtedly crucial".
- **Structure:** Dust was "little more than a figure-of-eight that had grown a pair of arms and legs". He copied that for Dust 2 because "simplicity and concise connectivity were key".
- **Arches:** They separate areas, make chokes and cut sightlines. "Lose the arches and you get a deathmatch arena."
- **Roads:** Stone paths act as arteries from spawns to objectives.
- **Accidents:** The long CT-spawn end came from hitting the editor's size limit. The hole linking B to the A junction was a risk that "felt" right. Cliffe tuned final spawn and bomb positions.
- **Release:** March 2001 with CS 1.1, with no further layout tweaks to the original.

**Layout logic**
- Three routes (Long A, Mid, B Tunnels) and two sites; each site has two attacker entries ([Gaunt, Game Developer 2017](https://www.gamedeveloper.com/design/analyzing-level-layouts-to-improve-level-design-in-competitive-fps)) [R].
- Gaunt argues a third or fourth choke per site would overwhelm five defenders [R].
- The "four-square" label is my framing, not found in a source [M].

**Timing (third-party measurements, not Valve) [R]**

Route times from a [Steam community guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3845273734) (CS2, knife out, spawn not specified):

| Route | Seconds |
|---|---|
| T to Outside Long | 5.9 (6.9 with AK) |
| CT to Long Corner | 7.1 |
| CT to Mid Doors | 3.5 |
| CT to A | 3.4 |
| CT to B | 7.3 |
| T to B | 15.7 |
| T to A via Short | 16.1 |
| A to B rotation (CT) | 10.7 (12.4 with AK) |

- Defenders reach either site in 3–7 s, attackers need about 16 s, and a rotation costs about 11–12 s.
- [nades.ai](https://nades.ai/dust2/timings), from 6,253 pro rounds, gives the round clock for each first fight:
  - Long Corner vs Long Doors: CT set at 1:47, T arrives 1:45.
  - B Platform vs Upper Tunnels: CT 1:36, T 1:38.
  - Mid Doors vs T Spawn: CT 1:50, T 1:52.
- So the defender is in position roughly 2 s before the attacker in the main fights. This assumes a countdown clock, which the page does not state.
- Seven fights account for 39% of all first contacts, so opening fights are concentrated in a few spots.

**Revisions**
- **CS:GO 2017 remake:** Stated aims were player readability, movement and cover refinement, and visuals, with no major layout change [S: GameSpot/Wccftech summaries]. Vehicles, drain pipes and scaffolding clutter were removed to ease peeking and grenades ([Game Developer](https://www.gamedeveloper.com/design/dust-ii-to-dust-ii-how-valve-rebuilt-a-classic-i-counter-strike-i-map)) [R].
- **Readability critique:** FMPONE said it "needs work" because of dark, human-like vertical shapes, including a palm tree and a shape by a car ([Kotaku](https://kotaku.com/what-counter-strike-mapmakers-think-of-the-new-dust2-1819410108)) [R].
- **Mid sightline, 2021:** The T-spawn view to mid doors was blocked [S].
- **CS2:** Treated as a "touchstone" map with lighting upgrades only; out of Active Duty November 2022, back April 2024 ([Wikipedia](https://en.wikipedia.org/wiki/Dust_II)) [R]. Crate tweak near CT spawn in July 2024 [S].
- I could not open Valve's own 2017 blog post.

**Principle:** Decide where first contact happens by timing both teams to each choke. Give defenders a small head start and attackers the choice of where to commit. Keep the topology small enough to hold in the head.

## 2. Other CS maps (contrast)

Route timings come from the same Steam guide [R]; the qualitative characterisations are [M].

- **Mirage:** CT to A 6.7 s, T to A 10.7 s, rotation 12.9 s. Dust2-like three routes plus a connector. Valve's 2014 data post cited Dust2 and Mirage as the balance benchmarks ([PCGamesN](https://pcgamesn.com/how-data-drives-map-design-counter-strike-global-offensive)) [R].
- **Inferno:** T to Bottom Banana 8.1 s, T to B 17.0 s, rotation 15.5 s, the longest of the set. Tight chokes and a long rotation make it grenade-dependent and punish wrong reads [M for the utility claim].
- **Nuke:** CT to B about 15 s, T to B 20–21 s. Stacked sites. Reported 53–57% CT round wins depending on dataset [S]. Verticality is costly: the [Level Design Book](https://book.leveldesignbook.com/process/layout/flow/verticality) notes most CS levels are relatively flat because of low-sensitivity aiming, and most maps max out at three floor planes [R].
- **Train:** No timings found. About 54% CT [S]. Long lanes between train cars favour defenders [M].

## 3. Arena shooters

- **Quake 3 item timers [R]:** id's source ([g_items.c](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/g_items.c)) defines armour 25 s, megahealth 35 s (a comment shows it was once 120), powerups 120 s, ammo 40 s.
- **Why that matters:** The differing periods mean items drift in and out of sync, so control is a memory and routing contest, not just aim [my inference]. A [Dignitas guide](https://dignitas.gg/articles/how-to-master-quake-spawn-timers-controlling-mega-and-armor) describes mega and heavy armour as the two items that decide a duel, with 30 s timers; it appears to describe Quake Champions [R].
- **Q3DM17 (The Longest Yard) [R]:** About a dozen jump pads and teleporters, minimal cover, limited floor. Designer Brandon James balanced it with a far platform where snipers hit players on predictable jump arcs (Level Design Book). Movement that commits you is the price of fast travel.
- **Q3DM6 (Campgrounds):** Classified as a tri-atrium layout that "shrinks immensely when learned" [S: CPMA guide, server errored]. Item layout details are [M]; the Quake wiki pages were paywalled.
- **Deck 16 [R]:** A central multi-level hall surrounded by a U-shaped corridor, with levels joined by three slopes. The Shield Belt sits on a beam over the slime pool, so the best item is the most exposed ([Unreal Archive](https://unrealarchive.org/wikis/the-liandri-archives/DmDeck16.html)). Built in half a day [S].
- **Facing Worlds [R]:** Two towers, each with a flag room and sniper floors, joined by a bridge raised in the middle so you cannot see across. "It takes thirty seconds to figure out" ([PC Gamer](https://www.pcgamer.com/uk/the-simple-genius-of-unreal-tournament-map-facing-worlds)). Criticised as sniper- and camper-friendly [S].

## 4. Halo

**Chris Carney's Bungie.net design essay [R, full text]** ([PDF mirror](https://www.jmeiners.com/shamans/papers/art/bungie_map_design.pdf), written around Halo: Reach's Forge contest):
- **Decide first:** Player bucket (4–8, 8–12, 12–16), primary and secondary gametypes, and vehicles, which change scale more than anything else.
- **Seven elements:** Simplicity, orientation, navigation, flow, hard points, game objects, iteration.
- **Simplicity:** "Lockout, for all of its complexity, is a center square surrounded by four structures."
- **Lockout intent:** Isolated rooms joined by bridges, so you see where enemies are moving but not where they end up. Each floor has a different combat range: close at the bottom, room-to-room in the middle, tower-to-tower on top.
- **One-way paths:** They make movement predictable. Someone who drops for the Lockout shotgun will end up by the lift.
- **Hard points:** Memorable spots with "three or more ways to access" and room for layered defence.
- **Power weapons:** Do not spawn a weapon where it is best used ("Make the player earn it"). Use risk versus reward, and put team-game power weapons "at the 50 yard line", such as the Spartan Laser on Valhalla.
- **Spawns:** Check the distance from the rocket launcher to team spawns and the sightlines between hard points. A spawning player must orient "in milliseconds", hence one big landmark.
- **Failure case:** Waterworks stayed confusing even after lighting fixes.
- **Circulation:** Ascension and The Pit allow movement around the whole perimeter with varied sightlines into the centre.

**Other sources**
- **Lockout:** Inspired by Quake's DM6, three levels with every path feeding the middle ([Halopedia](https://www.halopedia.org/Lockout)) [R]. Halopedia says it had no paper sketches, but Carney's essay shows his first paper drawing, so the wiki is wrong on that.
- **The Pit [R]:** Symmetric, 4–10 players. Rockets sit in the hall linking the two bases, with camo, sword and overshield on the centre line ([Halopedia](https://www.halopedia.org/The_Pit)). All contested items are equidistant.
- **Blood Gulch [R]:** Box canyon, base at each end, 4–16 players, rooftop teleporters to midfield ([Halopedia](https://www.halopedia.org/Blood_Gulch)). Its red and blue markers were hard to read at range, and Halo 4's Ragnarok used a cliff and a shoreline instead ([Holloway, Gamasutra 2013](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow)).
- **Valhalla:** Man cannons replace teleporters; Riverworld origin as "ultimate Warthog map" [S].
- **Metrics [R]:** Halo 4 used time-to-death and time-to-engagement to size maps, and maps grew when sprint became universal (Holloway). The same article gives three entrances per CTF base and "no point where you're forced to do a 180 degree turn".
- **Not found:** A "golden path" source, or Guardian-specific designer comments. The PC Gamer Carney/Cotton oral histories were truncated.

## 5. Team Fortress 2

Valve's in-game commentary exists for Gravel Pit, Well and Hydro. I found none for 2Fort, Badlands or Dustbowl.

**Valve commentary [R]** ([Well](https://wiki.teamfortress.com/wiki/Well_developer_commentary), [Gravel Pit](https://wiki.teamfortress.com/wiki/Gravelpit_developer_commentary), [Hydro](https://wiki.teamfortress.com/wiki/Hydro_developer_commentary)):
- **Stalemates:** "Stalemates generally occur around doors." Add alternate routes with a high travel cost, and one-way exits (Bay Raitt).
- **Momentum:** The winning team gets faster respawns and forward spawn points so matches end (Andrea Wicklund).
- **Opening clash:** Middle-door timers make all classes reach the centre point together (Jamaal Bradley).
- **Sniper space:** Long sightlines, plus bypass routes that cost time, plus a matching enemy sniper deck (Dave Riller).
- **Combat spaces:** Wide, with several entrances at different heights, ramps instead of ladders, and no complex geometry. Sizes were tuned by playtest (Jim Hughes).
- **Team-neutral colour** where territory changes hands (Aaron Barber, Hydro).

**The three maps**
- **Dustbowl [R]:** Three stages of two points each, 60 s setup, +4:30 per capture, with tunnel chokes and one-way gates ([TF Wiki](https://wiki.teamfortress.com/wiki/Dustbowl)).
- **2Fort [R]:** Symmetric forts with three entrance levels (ground, battlements, sewers) and intelligence in the basement ([TF Wiki](https://wiki.teamfortress.com/wiki/2Fort)). Its stalemate reputation is [M]; the critique thread was blocked.
- **Badlands:** Height-focused five-point map with an open-roofed choke from mid to spire [S].

## 6. Measured facts and the three-lane rule

- **CS defender head start:** About 2 s at main chokes. Sites are reached in 3–9 s by CT and 11–17 s by T. Rotations take 11–15 s (Nuke not given).
- **Quake 3:** 25 / 35 / 120 s cycles.
- **TF2 Dustbowl:** 60 s setup.
- **Halo:** Three entrances per base; player buckets of 4–8, 8–12 and 12–16.
- **Not found:** Published respawn-to-action targets in seconds, or map dimensions in units. Halo 4 names the metric but gives no number.
- **Three lanes:** Pro Call of Duty players call it essential [S]. Infinity Ward's Geoff Smith said it is "not really a bad thing" but "a little dated" [S; Prima page returned 403]. Critics call it a crutch that makes maps feel alike [S]. Gaunt's point [R] is the useful one: the lane count should follow from team size and defenders per choke.

## Consolidated principles

1. **Time first contact deliberately.** Johnston; nades.ai; Well door timers.
2. **Give defenders about 2 s, not 10.** nades.ai; Johnston's Beta 6.1 revert.
3. **Small spawn shifts swing balance.** Johnston.
4. **Reduce the layout to one sentence.** Carney; Johnston; PC Gamer on Facing Worlds.
5. **Cap chokes per objective to what the team size can cover.** Gaunt.
6. **Use dividers (arches, raised bridge) to cut sightlines.** Johnston; Facing Worlds; Carney.
7. **Make the rotation cost about equal to a fight's length.** Steam timings; inference.
8. **Put the best item in the most exposed spot.** Carney; Deck 16; The Pit.
9. **Don't spawn a weapon where it is strongest.** Carney.
10. **Put contested team items on the centre line.** Carney; The Pit.
11. **Use unequal item timers to create a routing game.** Q3 source; Dignitas.
12. **Fast movement should be predictable and so punishable.** DM17; Carney's one-way paths.
13. **One-way routes shape flow and break door stalemates.** Carney; Raitt.
14. **Every long sightline needs a slower bypass and a counter-position.** Riller; DM17.
15. **Three or more entrances to any hard point.** Carney; Holloway.
16. **One large landmark for instant spawn orientation.** Carney; Holloway on Ragnarok.
17. **Silhouette readability outranks decoration.** 2017 remake; FMPONE.
18. **Limit verticality to three planes or fewer.** Level Design Book.
19. **Give each zone its own combat range.** Carney on Lockout; Johnston on close-quarters and AWP areas.
20. **The winning side should gain momentum.** Wicklund.
21. **Size the map from time-to-engagement and movement speed.** Holloway.
22. **Choose player count, mode and vehicles first.** Carney.
23. **Balance with outcome data and playtests.** Valve via PCGamesN; Carney; Hughes.
24. **Lanes are a consequence, not a rule.** Gaunt; CoD debate.

Principle 7 is partly my own inference from the timing table.
