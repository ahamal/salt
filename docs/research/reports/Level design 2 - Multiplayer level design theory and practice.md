<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Multiplayer level design digest (FFA/TDM, respawn, ground pickups, bots)

**Sourcing.** [R] means I fetched the page and read an extraction of it; quotes came through a page-summarising model, so re-check wording before printing. [S] means search snippet only, not opened. [U] means I could not verify it.

## 1. The Level Design Book

The book has no dedicated multiplayer chapter; the material is spread across the pages below. It has nothing on spawn logic, pickup placement or callouts, and its de_dust2 study is a stub.

- **Lanes:** too many lanes or no hierarchy makes a map "function like a maze"; "most maps use only 1-3 lanes." [R] https://book.leveldesignbook.com/process/layout/flow/circulation
- **Chokepoints:** "distribute 3-4 chokepoints across the map, one chokepoint per lane" and "It should be impossible to cover all chokepoints from a single point." [R] https://book.leveldesignbook.com/process/combat/balance
- **Balance target:** "~50% win rate" per side; perceived fairness matters more than perfect maths. [R] (same page)
- **Tuning:** on the first pass "double or halve the value"; when unsure make it stronger, or nobody uses it and you get no data. [R] (same page)
- **Cover amount:** for PvP "err on too little cover"; avoid repeated waist-high "cover boxes". [R] (same page)
- **Cover heights (Uncharted 4):** high cover is 1.75 m or more, low cover 1.0-1.25 m, and 0.5 m or less is not cover. Gears of War designers: "low cover is better than tall cover." [R] https://book.leveldesignbook.com/process/combat/cover
- **Verticality:** "Most maps tend to max-out at three different floor planes for any given area"; "Downward flow is heavier than upward flow." [R] https://book.leveldesignbook.com/process/layout/flow/verticality
- **Flow:** dead ends and slow routes are not automatically wrong; the book quotes Lunaran retracting the claim that they are "essentially illegal". [R] https://book.leveldesignbook.com/process/layout/flow
- **Typology:** multiplayer layouts are "more nonlinear, circuitous, and bidirectional"; an arena is "an open area with several lanes of circulation and some cover in the middle." Figure-8 gets one line ("classic CTF maps, Blood Gulch"). [R] https://book.leveldesignbook.com/process/layout/typology
- **Blockout:** "You can't playtest a design document… but you can playtest a blockout"; "99% of the time, your blockout will not survive a playtest"; doorways at least 2x player width, walls 150-200% of player height. Splash Damage: "if it feels long, it's too long", with a target of 8-12 seconds from spawn to objective. [R] https://book.leveldesignbook.com/process/blockout
- **Playtesting:** track play time, deaths and win percentage; heatmaps show where players move, score kills or die; "Watching their behavior is more important than their feedback." Valve runs a weekly Friday playtest. [R] https://book.leveldesignbook.com/process/blockout/playtesting
- **Wayfinding:** lists Lynch's five elements (paths, edges, districts, nodes, landmarks); players "don't look upwards unless something draws their eye." [R] https://book.leveldesignbook.com/process/blockout/wayfinding
- **Chill Out study:** rockets sit on exposed pillar platforms, the overshield in a separate room, sniper and camo in a third; holding the two strong rooms pushes enemy respawns to the weak side. [R] https://book.leveldesignbook.com/studies/mp/chill-out

## 2. Studio practice

**Halo (343, Certain Affinity)**
- Kynan Pearson: "three entrances to any one area that you could defend"; "You never want to have a map that has dead ends or areas… that go unutilized"; no point where "you're forced to do a 180 degree turn" to learn where to go. [R] https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow
- Clopper: "We don't want people arriving at one strongpoint, camping out there, and then winning." [R] (same article)
- Halo 5 weapon tiers: common weapons respawn 20 s after pickup; power weapons respawn on fixed timers with a 10 s announcement; snipers placed "equal distance from each team's spawning area." Quinn DelHoyo: players should die because "another player outsmarted them, not because the map screwed them over." [R] https://gameinformer.com/b/features/archive/2015/06/26/a-guided-tour-of-halo-5-guardians-newest-map-fathom-
- Plaza: overshield in the middle of an exposed bridge on a 2-minute timer; the sniper nest has "no chest-high cover", so control changes hands. [R] https://www.gamedeveloper.com/design/level-design-in-halo-5-multiplayer-plaza

**Call of Duty (Treyarch)**
- Matt Scronce: "Every lane needs a purpose"; a power position should face "an opposing power position"; cover should be mirrored for the opponent. A map is ready when no single position reveals the whole map. [R] https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/
- Criticism: three-lane called a "design crutch"; Infinite Ward left it in MW2019 and drew complaints; spawn failures in BO6 and MW3 led to maps being pulled. [S] https://www.pcgamer.com/au/games/call-of-duty/black-ops-6-spawns-are-even-worse-than-usual/

**Titanfall (Respawn)**
- Geoff Smith on Runoff: "multiple layers of paths", Titans below and pilots above; chokepoints are hard to make with high mobility. [R] https://www.pcgamer.com/titanfall-expedition-dlc-map-runoff-revealed
- Smith on MW2's Storm: paths "really long with almost no exits" to slow flanking; landmarks work like a mall's anchor stores. [R] (Architecture of Flow, above)
- AI grunts, Abbie Heppe: "It gave players who are newer something to shoot at and gave them a way to help their team." They are worth fewer points than players. [R] https://news.xbox.com/en-us/2014/02/18/games-titanfall-ai/
- Titanfall 2 moved towards three-lane maps to cut chaos. [S]
- I found no GDC talk on Titanfall multiplayer maps. [U]

**Valorant (Riot)**
- "Push each map in a specific direction" with one design goal. Points of interest "help players build an easy mental map"; "fighting enemies rather than fighting the layout." Split's tower was cut back because it "pulled too much combat away" from the sites. [R] https://playvalorant.com/en-us/news/dev/the-creation-of-split
- Process: "fail fast, playing new iterations of the map several times a week"; Ascent was in greybox "close to three years"; block-in takes about 2 months, art up to 6 months or more. [R] https://playvalorant.com/en-us/news/dev/the-birth-of-ascent/
- Fracture uses a warm and a cool biome "for callouts and memorizing each side." [R] https://playvalorant.com/en-us/news/dev/controlled-ruptures-making-valorant-s-fracture/

**Overwatch (Blizzard)**
- Aaron Keller: Push maps are "more porous, meaning it's easier for flanking." Dion Rogers: "Switchbacks are like chokes." [R] https://overwatch.blizzard.com/en-us/news/23785339/uniting-gameplay-and-style-behind-overwatch-2-s-complex-map-design/
- Keller on "not oppressive high ground" and limiting overbearing sightlines. [S]

**Battlefield (Visceral/DICE)**
- Evan Champlin (Hardline): looping vehicle flow with long open stretches, plus "interconnected infantry passes that allowed you to circumvent that." [S] https://www.pcgamer.com/battlefield-hardline-interview-jets-are-out-increased-player-speed-is-in (the page truncated when fetched)

**Splatoon**
- I found only the GDC 2018 franchise talk, which does not cover stage layout. [U] https://gdcvault.com/play/1024999/-Splatoon-and-Splatoon-2

## 3. Spawn systems

- **Count:** "Twice as many PlayerStarts as the maximum number of players"; minimum 8 even for 1v1. [R] https://unrealarchive.org/wikis/unreal-wiki/Legacy:Placing_PlayerStart.html
- **Count (Ben Burkart, Gearbox):** 2-3x the player count, unmarked, facing a weapon or an interesting direction. [R] https://80.lv/articles/8-secrets-of-a-great-multiplayer-map/
- **Placement:** no line of sight between starts where possible; back to a wall or corner; move any group of starts one camper can watch; face the nearest weapon; in deathmatch keep starts "equidistant from any power-ups." [R] (Unreal Wiki, above)
- **Timing:** Double Domination starts should be 3 to 9 s from a control point. [R] (Unreal Wiki) Dave Johnston (Dust): no more than "a few seconds" from spawn to a weapon; time both teams to neutral ground "as close to identical as possible." [R] https://www.johnsto.co.uk/design/common-sense/
- **Spawn view:** "Whenever you place any spawn point the first thing you need to do is stand on it"; give "at least one path as the focus." (Raymond Benefield) [R] https://www.gamedeveloper.com/design/level-design-lesson-10-spawn-perspectives
- **Halo 3 weighting (fan reverse-engineering):** base weight 1000 is the only official number. Estimates: enemy nearby -500, own death -700 recovering 100 per second, ally +500, team zone +300, with a 7 s memory. The author reports no line-of-sight check, and that you usually die twice at a spot before being moved. [R] https://halo.bungie.org/misc/fyrewulff_spawnsystem
- **Halo Reach (fan guide):** influence strength in order is teammates, weak/anti zones, enemies (varies by weapon and line of sight), own or teammate deaths, then normal zones. Anti zones stop base-switching. [R] https://archive.forgehub.com/wiki/halo-reach-forge-spawning
- **Activision patent US10226701:** precompute, per node pair, the minimum distance an enemy must travel to gain line of sight; spawn at the candidate with the largest such distance; optionally weight by enemy count and weapon type. [R] https://www.patentarcade.com/video-game-patent/US10226701/system-and-method-for-identifying-spawn-locations-in-a-video-game
- **Spawn-to-contact time:** Pearson wants a breather, "but not so long that you're hunting through the map and not finding people." [R] The only figures I found ("under about fifteen seconds… feels alive", past forty feels empty) come from a non-practitioner blog with no data. [R, weak] https://geekvibesnation.com/battlefield-player-count-vs-map-density/
- I found no Bungie or 343 GDC talk on "influence" spawning. [U]

## 4. Pickups

- **Best weapon, worst position:** I did not find the maxim stated verbatim in a primary source. [U] The practice is visible in Chill Out and Plaza (above), and in Scronce's opposing power positions.
- **Incentive weighting (Benefield):** "Players are drawn to incentives like lions are drawn to meat"; map each pickup's radius of pull and shade the heavy areas; an "armory" is fine only if the rest of the map offsets it. [R] https://www.gamedeveloper.com/design/level-design-lesson-21-incentive-weighting
- **Traffic control (Benefield):** incentives pull players onto unused routes, deterrents push them off overused ones, and neither works if players cannot see them. [R] https://www.gamedeveloper.com/design/level-design-lesson-7-combat-congestion-and-traffic
- **Health and ammo:** use "breadcrumb trails" to motivate movement. [R] https://book.leveldesignbook.com/learning/projects/classic-combat
- **Quake duel:** major items (red armor, mega health) sit in vulnerable spots on opposite sides, away from spawns. Timers vary by game (20-30 s; quad about 2 min). [S]
- **Caveat:** pickups "reinforce camping" and help experienced players snowball. [R] https://www.alteredgamer.com/game-development/60255-game-design-theory-multiplayer-level-design

## 5. Flow and structure

- **Exits:** three entrances per defensible area (Pearson, above). Valve's wiki says "at least 2 ways in and out of every room/area." [S; the page returned 403]
- **Routes:** find the map's "spine"; "If the map is too complex, remove routes"; "why would someone want to go to this part of the map?"; "If an area is not visible then no one will use it." (Johnston) [R]
- **Loops:** fights "moving from the center, flowing around the space, then coming back to the center." (Clopper) [R]
- **Orientation:** Lynch's elements via the Level Design Book; two visual themes (Split, Fracture); team colours and giant letters (Halo 5). A Wellesley study confirmed only two of Lynch's five elements in open-world games. [S] https://cs.wellesley.edu/~pmwh/mvmap/papers/open_world_elements/open_world_elements.html
- **Visual clarity:** Riot keeps a "Clean Zone" from about 1 to 9 ft free of detail. [R] Burkart: under-decorate. [R]
- **Symmetry:** suits objective modes (Pearson); it "can feel artificial" and needs differentiating art (Level Design Book). [R]
- "Negative space" as a named concept did not appear in anything I read. [U]

## 6. Pacing, player count, bots

- I found no practitioner source giving area per player. [U] Designers use crossing time instead: 343 has standards for "the time it takes from one corner of a map to the other", and Halo 4 maps grew when sprint was added. [R]
- Smith's first check is "the distances at which people meet" and whether players find each other. [R]
- Bots (Unreal docs and wiki): bots want "the most powerful item that's closest" by the shortest route, so stronger pickups pull them into unused areas; they treat spawn points and item spawns as safe; spectating a bots-only match is the main check. [S] https://unrealarchive.org/wikis/unreal-wiki/Legacy:Basic_Bot_Pathing.html
- Nothing I found is specific to top-down cameras; every source is first- or third-person. [U]

## 7. Process and metrics

- Halo 3 user research: over 3,000 hours from about 600 players (Halo 2: 2,300 hours, 400 players), around 20 people per session. They logged position, deaths, weapon fire and vehicles. A death heatmap of Valhalla showed one base getting more kills, so the terrain was reshaped. [R, via a mirror of the Wired article] https://wirednews.pages.dev/2007/08/ff-halo-2
- Pearson: "use the metrics based on playtests to refine the map and define the areas that might have been weaker." Clopper: early on "there aren't a lot of performance metrics." Smith: "hours and hours of playtime." [R]
- Rob Meyer: data should "reinforce your expectations, to have a healthy spread", and flag "clumping that might be unhealthy." [R]
- Johnston: watch someone play for about 15 minutes. [R]
- Overwatch's Rialto: how players felt did not match the data. [S]

## 8. Failure modes

| Failure | Source rule it breaks |
|---|---|
| Too mazelike | More than 3 lanes or no hierarchy; "remove routes" |
| Too open | Cover not mirrored; oppressive sightlines (Scronce, Keller) |
| Dominant sniper lane or position | One point covers all chokepoints or reveals the map |
| Dead zones | No reason to go there, or not visible |
| Camped strongpoint | Fewer than 3 entrances; cannot be cleared (Smith, Clopper) |
| Spawn traps | Starts visible from one spot; no enemy or death weighting |
| Symmetrical confusion | No colour or theme split between halves |
| Disorientation | No landmarks; spawn facing a wall; forced 180-degree turns |
| Central congestion | One route between incentives (Benefield) |
| Snowballing | Power pickup inside a power position; no announced timers |

## Checklist: 26 measurable tests

Thresholds marked * are my proposed starting values, not sourced figures. The rest trace to the sources above.

1. Spawn points are at least 2x the maximum player count, and never fewer than 8.
2. No spawn point has line of sight to another spawn point.
3. No single standing position sees more than 2 spawn points*.
4. Every spawn view shows at least one open path and does not face a wall.
5. Every spawn is within about 3-5 s* of a basic weapon ("a few seconds").
6. Median spawn-to-first-contact is 8-20 s*, and the 90th percentile is under 40 s*.
7. Under 5%* of deaths happen within 3 s* of spawning.
8. No player respawns within the same area as their last death while other spawns are available (the Halo death penalty).
9. No enemy has line of sight to a chosen spawn at the moment of spawning, in at least 95%* of spawns.
10. In TDM, both teams' travel time to the map centre and to each power pickup matches within 1 s.
11. Team win rate per side is 45-55%* over at least 30 matches* (book target is about 50%).
12. Every defensible area has at least 3 entrances; every other room has at least 2.
13. There are no dead ends longer than a few seconds' run unless they hold an incentive.
14. The map has 1-3 primary lanes and 3-4 chokepoints, one per lane.
15. No single position sees all chokepoints, or more than about 25%* of the playable area.
16. No area has more than 3 floor planes.
17. Every power position has an opposing position or an uncovered approach, and holders are killed there regularly (hold time is bounded*).
18. No top-tier pickup sits inside a top-tier position; the pickup spot is exposed from at least 2 directions.
19. Power pickups are on fixed, announced timers, roughly equidistant from the team spawn areas.
20. The pickup incentive map has no cell with zero pull, and no single cluster holds most of the weight.
21. On the traffic heatmap, no region over 5%* of the playable area gets under 1%* of player-time.
22. On the kill/death heatmap, no single cell holds more than about 15%* of kills; kills are spread across at least 3 areas.
23. The longest uninterrupted sightline does not exceed the effective range of the standard weapon*.
24. Corner-to-corner crossing time is fixed as a standard and re-measured whenever movement speed changes.
25. Testers can name their location from a still screenshot in at least 80%* of trials; the two halves differ in colour or theme.
26. In a bots-only match, bots reach every pickup and every area with no stuck or oscillating paths, and their heatmap is compared against the human one.

## Gaps to know about

- Valve's Deathmatch Map Design Theory, the Quake 3 item placement guide and the Patreon duel-loops post all blocked fetching.
- The GamesRadar pro-player Call of Duty piece and the Hardline interview truncated.
- I found no primary GDC talk transcripts for Halo spawning, Titanfall maps, Overwatch or Splatoon stage design.
- The Halo spawn numbers are fan estimates apart from the base weight of 1000.
- Spawn-to-contact targets and area per player have no solid practitioner figures; treat the starred thresholds as hypotheses to calibrate in your own playtests.
