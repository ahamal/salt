<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Level-design depth report: spawns, cover, pacing, measurement, process

**Provenance tags.** [RD] = page or source fetched and read this session. For web pages, "read" means through the fetch tool's extraction, so quotes are close paraphrase; four PDFs (Cardamone, Togelius StarCraft, Cachia, Carney) plus Ambinder's slides were text-extracted locally and read raw. [SN] = search-result snippet only. [MU] = from memory, unverified. "Synthesis" marks my own recommendation, not a sourced fact.

---

## 1. Spawn systems

### 1.1 What real games do

**Quake III Arena** — `g_client.c` [RD] https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/g_client.c
- The active path is `SelectRandomFurthestSpawnPoint(avoidPoint)`; the "nearest" and "random" selectors are dead code.
- It skips any spot whose player-hull box contains a client (`SpotWouldTelefrag`).
- It ranks the remaining spots by distance from the avoid point (the client's current origin, i.e. where they died), farthest first, capped at 64.
- It picks uniformly at random from the farthest half: `rnd = random() * (numSpots / 2)`.
- There are no distance thresholds, no line-of-sight check, no enemy-position term, and no spawn protection in this file. `G_KillBox` runs on spawn (telefrag).
- Failure case: only the dying player's own position is considered, so you can spawn beside a third party. The random-over-half pick is what stops it being predictable.

**Unreal Tournament** — not verified. The UT99 `DeathMatchPlus` archive timed out and the UT2004 GitHub path returned 404. [MU]: UT rates each PlayerStart from a large base score plus a random term, subtracts for nearby players (more if a trace shows line of sight), and penalises the last-used start. Treat that structure and any constants as unverified.

**Halo 3** — fan measurements (Fyrewulff, hosted on halo.bungie.org) [RD] https://halo.bungie.org/misc/fyrewulff_spawnsystem. Only the base value is attributed to a Bungie Weekly Update; the rest are the author's estimates.

| Term | Weight | Range / timing |
|---|---|---|
| Spawn point base | 1000 | — |
| Spawn zone (Slayer) | about +300 | zone membership |
| Ally | about +500 | about 5 Forge tiles |
| Enemy | about −500 | about 5 tiles |
| Just-died player | about −700 | recovers +100/s; about 4–4.5 tiles |
| Own flag at home | about +700 | about 3–3.5 tiles |

- A 7-second memory applies to enemy presence, teammate presence and teammate death near a spawn; dying within 7 s of spawning at a spot sends you elsewhere.
- No line-of-sight or geometry test: players are spheres, so an enemy behind a wall still pushes a spawn down. LOS was reportedly rejected as costly and exploitable.
- Hard-coded emergency spawns are used only when everything is blocked; if those are blocked too, the player gets a black screen.
- Recommended spawn counts: 2v2 10 minimum / 25 optimal; 4v4 Slayer 40 / 55–60; 4v4 objective 50 / 70; 8v8 75–80 / 90–100.
- Failure cases listed: spawns packed too close cause unpredictable re-weighting (Blackout); zones on small Slayer maps invite spawn camping; host migration can flip zones.

**Halo Reach** — ForgeHub wiki [RD] https://archive.forgehub.com/wiki/halo-reach-forge-spawning. No absolute numbers, only ordering.
- Weakest to strongest: teammate (stacks) < weak/anti respawn zone < enemy (varies by weapon and LOS) < dead teammate/self < respawn zone.
- A normal respawn zone overrides danger: players spawn inside it regardless.
- A weak zone is half a normal zone; anti is equal and opposite to weak.
- Projectiles such as rockets carry a negative influence that precedes them.

**Halo 4** — solo fan measurements (Audley Enough blog, 2012) [RD] https://mtaudleyenough.blogspot.com/2012

| Term | Value | Condition |
|---|---|---|
| Respawn zone | +1375 | — |
| Weak zone / anti / anti-weak | +100 / −200 / −50 | — |
| Nearby enemy | −1950 | within 9 Forge units (27 m) |
| Nearby ally | +275 | within 12 FU |
| Enemy line of sight | −340 | geometry blocks it |
| Allied line of sight | −75 | — |
| Death | −180 peak | full within 3 FU, about −50 at 9 FU, radius 12 FU, lasts 7 s |

The shift from Halo 3 is notable: enemy proximity went from a soft −500 to a near-veto, and LOS became an explicit term. Halo 5 and Infinite spawn weights were not researched.

**Call of Duty**
- MW3 (2011), Mark Rubin quoted [RD] https://mp1st.com/news/how-modern-warfare-3s-spawn-logic-works-face-off-weekends-july-content-and-much-more: a fixed set of spawns per map, each weighted by enemy locations, friendly locations and visibility to killstreaks; the highest score wins. He called it "really simplistic".
- Black Ops 2, Vonderhaar via Gameranx [RD] https://gameranx.com/updates/id/10642/article/black-ops-2-intelligent-spawn-system-detailed/: a "bad spawn" is one where you take or deal damage within 3 seconds of spawning. Those outcomes are recorded server-side so the spot is less likely to be reused. This is the most useful published definition of spawn failure found.
- Spawn flips, community guide [RD] https://mitchcactus.co/blog/call-of-duty/call-of-duty-spawn-flips-how-to-master-them/: flips happen when a team pushes past a "spawn line", spreads out, wipes the enemy, or blocks the nearest spawns. No thresholds are given.
- Squad/group spawns in MW2019 and Vanguard were widely criticised as unpredictable [SN].
- No data-mined weights were found. I recall CoD4's `_spawnlogic.gsc` being public in the mod tools, but could not locate it [MU].

**Other games**
- Overwatch 2 [SN, from Blizzard patch-note summaries]: respawn went from 10 s to 12 s. Wave respawn groups anyone dying within 6 s of a wave starting, and a solo wave-starter respawns 2 s faster. During one 2023 event mode (Starwatch: Galactic Rescue), respawn was lengthened by 2 s while a team's forward spawn was active, because forward spawns favoured the leader too much.
- Battlefield [SN, forum reports only]: you cannot spawn on a squadmate flagged "in combat". No official spawn-protection figure found.
- Apex Control [SN]: respawns come in waves at a zone the player chooses; players complain of camping at spawn.
- Splatoon spawn shields, TF2 spawn rooms, Fortnite respawn: nothing verifiable retrieved.
- Splash Damage (Dirty Bomb), via Level Design Book [RD] https://book.leveldesignbook.com/process/blockout: target 8–12 seconds from spawn to objective; "if it feels long, it's too long."

### 1.2 Lessons across systems
1. Every system is "score all points, take the best", except Q3's rank-and-randomise.
2. Enemy proximity is the dominant negative and trends toward a veto (Halo 3 −500, Halo 4 −1950).
3. Death memory is short and decaying: 7 s in Halo 3 and Halo 4.
4. Teammate attraction is modest (+275 to +500) and causes the classic failure of spawning a player onto a teammate who is losing a fight.
5. Zones (team anchors) are stronger than any dynamic term, and flips are their failure mode.
6. The only published outcome metric is BO2's damage-within-3-seconds rule.

### 1.3 Recommended scoring function (synthesis)

Units: R = longest weapon range (14 units); S = one screen width. With an overhead camera, "visible" means inside an enemy's viewport, which matters more than first-person line of sight.

**Hard filters** (relax in this order if no candidates remain):
1. Spot occupied or blocked (Q3 telefrag test).
2. A car's projected path crosses the spot within 1.5 s.
3. Any enemy within 1.5 R (21 units).
4. Spot is inside an enemy's viewport with an unobstructed line.

**Score** = 1000 base, plus:

| Term | 8-player FFA | 4v4 | Shape | Derived from |
|---|---|---|---|---|
| Nearest enemy | −900 | −900 | linear from 1.5 R to 1.0 S | Halo 3/4 |
| Each further enemy | −300 | −300 | same falloff, cap 3 | Halo stacking |
| Enemy has clear line within 1.5 S | −350 each | −350 each | binary | Halo 4 −340 |
| Recent death nearby (any player) | −500 | −700 | radius 0.5 S; recovers 100/s over 7 s | Halo 3 |
| Your own last death spot | −300 | −300 | radius 0.75 S, 7 s | Q3 avoid point |
| Your killer | −300 | −150 | within 1 S, 5 s | anti-revenge |
| This spot used recently | −300 | −300 | recovers over 7 s | Halo 3 |
| "Bad spawn" memory | −400 | −400 | set if last spawner here took or dealt damage within 3 s; fades over 20 s | BO2 |
| Teammate nearby, not in combat | n/a | +275 each, cap 2 | within 1 S; zero if damaged in last 3 s | Halo 4, Battlefield |
| Own-side anchor zone | n/a | +300 | zone membership | Halo 3 |
| Active objective zone | −400 inside | −400 inside; +200 in a ring 1–1.5 S from it | — | Halo objective weighting, Dirty Bomb 8–12 s |
| Power pickup up, or due within 10 s | −200 | −200 | within 0.5 S | Halo 4 author's guess |
| Random jitter | ±100 | ±75 | uniform | Q3 |

**Selection.** Choose at random among candidates within 150 points of the best (maximum 3).

**Anchor flip (4v4).** Flip when at least 3 of 4 enemies have been inside your anchor zone for 3 s. Enforce a minimum of 8 s between flips and announce it to both teams.

**Protection.** Start with 1.5 s of invulnerability that ends on first shot or after moving 3 units. No source supports a specific number; Q3 and Halo ship none.

**Spawn count.** At least 24 points for 8-player FFA and 40 or more for 4v4, scaled from the Halo 3 guidance, spaced so two players can pass between adjacent points.

**Acceptance metric.** Bad-spawn rate (damage taken or dealt within 3 s of spawning). Aim for under 5% in bot soaks; the threshold is mine, the metric is BO2's.

---

## 2. Cover and combat space

### 2.1 Sourced rules

**Level Design Book, cover page** [RD] https://book.leveldesignbook.com/process/combat/cover
- Uncharted 4 height bands (Emilia Schatz): high cover 1.75 m or more; low cover 1.0–1.25 m; 0.5 m or less is not cover. Anything in between is deliberately avoided so cover reads unambiguously.
- "Less cover is better": cover blocks sightlines, and players cannot defend against what they cannot see.
- Epic's Gears map theory, as quoted there: "In general, low cover is better than tall cover." Low cover keeps flanks visible; tall walls confine play to the wall's ends.
- Directional cover leaves blind spots and suits a front line. Freestanding cover produces circling duels and suits a last stand.
- Moving cover must be slow (a payload cart) or huge (a train).
- Shooter arenas place a no-man's-land in the middle, with a side path as the optional flank.
- Avoid "cover boxes": repeated waist-high rectangles.

**Level Design Book, map balance** [RD] https://book.leveldesignbook.com/process/combat/balance
- Use less cover for PvP than for PvE.
- 3–4 chokepoints per map, one per lane; no single position should cover all of them.
- Rate each position by utility, cost to reach or hold, and information; a spot that is strong, cheap and well-informed becomes a dominant strategy.
- Counters need at least three options.
- On a first tuning pass, double or halve values.
- Target a win rate near 50% per side.

**Pete Ellis (Killzone Mercenary), MapCore** [SN — the page returned 403] https://www.mapcore.org/articles/development/creating-a-single-player-combat-space-r80
- Maximum cover-to-cover move for assault troopers: 10 m.
- Enemies retreat to a mid-range of about 15 m; melee range is about 5 m.
- Killzone 3's combat distance of over 25 m was cut to 15 m on PS Vita because enemies were unreadable on the small screen. This is directly relevant to an overhead camera: engagement distance is capped by what reads on screen.
- An open area deeper than the AI's cover-seek distance pins the fight in place.

**Entrances**
- Halo designers, in a Game Developer article [RD] https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow: three entrances to any area you could defend. Pair each strongpoint with a counter-strongpoint. No route should require a 180-degree turn to discover. Avoid dead ends.
- Carney [RD, PDF] https://www.jmeiners.com/shamans/papers/art/bungie_map_design.pdf: hard points have "three or more ways to access" and room for a layered defence. Do not spawn a power weapon where it is ideal to use. Put team power weapons on the "50 yard line". One-way paths force predictable circulation on small maps.

**Max Pears** [RD] https://www.gamedeveloper.com/design/level-design-for-combat: main doors and corridors about double the size of side ones (a 1 m difference is not visually distinct); keep a consistent buffer between cover so routes are readable; put cover at doorways. No numeric spacing in the text.

**Blockout metrics** [RD] https://book.leveldesignbook.com/process/blockout: walls 150–200% of character height; doorways and halls at least twice character width.

**Arena shapes** [RD] https://book.leveldesignbook.com/process/layout/typology: combat bowl / "ring around the rosie" (small open area, central full cover, circling flow); figure-8 (classic CTF); three-lane; arena with several lanes and cover in the middle. Donut and pinwheel are not defined there. Carney's Ascension/The Pit pattern is a perimeter loop with sightlines into the centre.

### 2.2 Rules for short range (3–14 units) and an overhead camera (synthesis)

1. **Sightline breaks.** No uninterrupted line longer than about 1.5 R (21 units) in on-foot spaces, since beyond weapon range a sightline gives information but no threat. Streets may run longer because cars need them.
2. **Cover spacing.** Gaps between cover of 0.5–0.75 R (7–10 units), crossable in about 1–1.5 s of sprint. This is the Killzone 10 m rule rescaled to a 14-unit weapon.
3. **Cover types.** Two readable classes only, following Uncharted's banding. From above, "height" must read as footprint and shadow, so use a distinct colour or outline for shoot-over versus full block.
4. **Cover quantity.** Start sparse (PvP rule) and add only where telemetry shows a kill zone. Prefer low or directional cover on fronts and one full-block piece at the centre of a bowl.
5. **Entrances.** Three per holdable space; two for connectors; none with one. One entrance should be a flank that costs time or exposure (the Gears idea of a risky flank, from a search snippet only).
6. **Space size.** A fight space should be 1.5–2.5 R across (20–35 units), so two players at opposite edges are just out of range and must commit.
7. **No dominant position.** No spot should have weapon-range coverage of more than two entrances to the same space, or more than one chokepoint.
8. **Cars.** Any on-foot cover line needs a car-proof element (bollard, kerb, wall) at least every car length, or cars erase the cover game.
9. **Screen cap.** Keep typical engagements inside about 0.5 S so both fighters are on both screens (the Vita lesson).
10. **Hard points.** 3–5 per map, each visible from at least one other, each a candidate for a zone, power pickup or team spawn (Carney).

---

## 3. Pacing and convergence

### 3.1 Sourced intervals

| Mechanic | Interval | Source | Tag |
|---|---|---|---|
| Quake 3 powerup (quad etc.) respawn | 120 s; first spawn 45 ± 15 s after map start | `g_items.c` | RD |
| Quake 3 armor / health / ammo / holdable / mega | 25 / 35 / 40 / 60 / 35 s (mega comment shows former 120) | `g_items.c` | RD |
| QuakeWorld armors | 20 s | quakeworld.nu wiki | RD |
| QuakeWorld Quad | 60 s respawn, 30 s duration | quakeworld.nu wiki | RD |
| QuakeWorld Pent / Ring | 5 min respawn, 30 s duration | quakeworld.nu wiki | RD |
| Halo Infinite power weapons | 2:00–3:00 by map, fixed clock, timer visible to all | fan guide plus 2021 announcement | SN |
| Halo 2 power weapons | will not respawn while one is in use | Rampancy analysis | SN |
| CoD Hardpoint | 60 s per hill, fixed order, 5 hills, to 250 points | several guides | SN |
| CoD Hardpoint rotation habit | pros rotate with about 35 s left | SI pro tips | SN |
| Overwatch 2 respawn | 12 s (was 10), wave window 6 s | Blizzard patch notes | SN |
| BO2 bad-spawn window | 3 s | Gameranx | RD |
| Dirty Bomb spawn-to-objective | 8–12 s | Level Design Book | RD |
| PUBG final circle | 180 s wait, then 15 s countdown | PUBG wiki | SN |
| PUBG Savage | zone timing adapts to players remaining | PC Gamer | SN |
| LoL dragon / baron timers, Splatoon Rainmaker, Halo 3 rocket/sniper timers | — | not retrieved | MU |

Source URLs: https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/g_items.c and https://quakeworld.nu/wiki/Items

### 3.2 How these create rhythm
- **Fixed clocks create appointments.** Q3's 120 s powerup and Halo's 2–3 min weapons give a predictable pull that skilled players time; Infinite made the timer visible so the appointment is public.
- **Staggered first spawn.** Q3 delays the first powerup 30–60 s so the opening is not a single rush.
- **Rotation relocates the fight.** Hardpoint's 60 s fixed order means the last 20–35 s of each hill is a positioning race for the next. The map must offer a route between consecutive hills that takes less time than that window.
- **Team pacing is geometry.** It depends on travel time from spawn to chokepoints (Level Design Book, pacing page [RD] https://book.leveldesignbook.com/process/preproduction/pacing). The same page advises alternating highs and lows because sustained intensity numbs.
- **Leader-favouring mechanics need a counterweight.** Overwatch added 2 s of respawn to the team holding a forward spawn in one event mode because it was "too advantageous for the team with the lead". Apex's Mobile Respawn Beacon marks its carrier on the map in real time [SN].
- **Risk for power.** Carney: make the player earn the item; place it where it is exposed, not where it is strong.

### 3.3 Recommended starting intervals (synthesis)

| Element | Start value | Reasoning |
|---|---|---|
| Major power pickup | every 120 s on a fixed clock; announced 10–15 s ahead; first at 45–60 s | Q3 and Halo |
| Minor pickups (armor/health class) | 25–35 s | Q3 |
| Zone rotation | 60 s per zone, fixed order, next zone shown 10 s ahead | Hardpoint |
| Zone-to-zone travel | 10–20 s on foot, under 8 s by car | must fit inside the rotation race |
| Respawn delay | 3–5 s FFA; 5–8 s team; lengthen by 2 s for the team holding forward ground | Halo about 5 s, Overwatch |
| Spawn to first contact | 8–12 s | Dirty Bomb |
| Leader mark (FFA) | reveal the leader on everyone's map once ahead by a set margin | no source found; pure design proposal |
| Last-man-standing closing ring | adapt shrink timing to players remaining | PUBG Savage |

---

## 4. Measuring maps

### 4.1 Industry practice

**Halo 3, Wired 2007** [RD via mirror] https://wirednews.pages.dev/2007/08/ff-halo-2
- More than 3,000 hours of play by about 600 players; sessions every other week from autumn 2006 with about 20 players each. Halo 2: 2,300 hours by 400 players in under two months.
- Tracked: player positions at fixed timestamps, death locations and causes, weapon and vehicle use, and a pop-up rating every few minutes.
- Unhealthy patterns and fixes:
  - Position dots scattered after 30 minutes meant players were lost; terrain was changed to block backtracking.
  - On Valhalla, deaths clustered at one base, showing a side advantage; terrain was changed.
  - Suicides concentrated on one vehicle exposed a turret-angle bug.

**Valve, Ambinder GDC 2009 slides** [RD, PDF] https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf
- "Game designs are hypotheses, playtests are experiments."
- Stat collection covers deaths, level times and friendly fire, analysed with t-tests and regressions; the example is a death-concentration heatmap of TF2's Dustbowl.
- Stated weaknesses: averages hide extremes, stats lack context, they require rigour, and you can see illusory patterns.
- Direct observation: what people do matters more than what they say; observers bias results.

**TF2 public stats** [SN]: Robin Walker said the death maps mostly confirmed what the team knew but sometimes exposed uneven use of map areas; one Gold Rush hallway showed as among the deadliest spots in the game.

**Level Design Book, playtesting** [RD] https://book.leveldesignbook.com/process/blockout/playtesting: basic stats are play time, deaths and win percentage. The multiplayer questions it poses are whether a weapon is over-used outside its role and whether too many players die just outside spawn. A healthy pattern is spread; unexpected clumping signals imbalance (Rob Meyer's example used a 20-player test).

**Not retrieved:** the Game Analytics book chapter (Drachen and Schubert, "Spatial Game Analytics", ch. 17 — existence confirmed [SN], content paywalled), Ubisoft's DNA Viewer, CS:GO data posts, and Riot/Respawn telemetry talks. No source gave a minimum sample size.

### 4.2 Academic bot-based evaluation

**Cardamone, Yannakakis, Togelius, Lanzi 2011** [RD, PDF] http://julian.togelius.com/Cardamone2011Evolving.pdf
- Fitness: f = T_f + S.
  - T_f is average fighting time in milliseconds, measured from when a player starts fighting an opponent until that player is killed, averaged over all bots.
  - S is the count of free cells (0–4096 on a 64×64 grid). S contributed under 20% of fitness in the best maps and exists to stop degenerate tiny maps.
- Rationale: long fights imply escape routes, hiding places and reachable health.
- Setup: Cube 2, four bots, 10-minute matches simulated in about 10 s; population 50, 50 generations, 10 runs, about 6 hours per run.
- Spawns and items were not evolved: the grid is cut into blocks, and each block with enough free cells gets two spawn points and one item.
- Results: best fitness about 22,900 (All-White), 22,500 (Grid), 15,800 (All-Black), 13,200 (Random-Digger). That implies roughly 18–20 s of average fighting time in the best maps (my inference from f minus S).
- Authors' stated limits: the fitness depends on the default bots' opaque control logic; it was not validated with user studies; bot behaviour does not match human styles.

**Lanzi, Loiacono, Stucchi 2014** — via Cachia et al. [RD] and a 2023 survey [RD, PDF] https://arxiv.org/pdf/2311.04710
- Balance is measured as the entropy of the kill distribution: K_r = −Σ (K_i/K) · log_B(K_i/K), where B is the number of bots and K_i is each bot's kills. A value of 1.0 means perfectly even.
- Maps were evolved so two bots of different skill or weapon came out even, in three scenarios. The original paper was not read.

**Ølsted, Ma, Risi 2015** — via the same survey [RD]. Human votes were the fitness, in a bomb-defusal game. Almost every player agreed maps improved, but they felt "quite flat" beside Counter-Strike or Call of Duty maps. The paper itself returned 403; its specific design rules are unverified.

**Cachia, Liapis, Yannakakis 2015** [RD, PDF] https://cdn.aaai.org/ojs/12799/12799-52-16316-1-2-20201228.pdf
- Per-spawn "safe area" A_i, and its balance across spawns (one minus mean pairwise relative difference).
- Exploration effort E_i: flood-fill coverage needed to reach all other spawns from spawn i, and its balance.
- Pickup distribution: f_p = 1 − |2·P_s/P − 1|, which is maximal when half the pickups are in safe areas near spawns and half are far from all spawns.

**Togelius et al. 2010, StarCraft** [RD, PDF] http://julian.togelius.com/Togelius2010Multiobjective.pdf
- Base space: fraction of the 5×5 cells around a base that are passable and reachable within 5 A* steps. Maps scoring below 0.5 are discarded.
- Base distance: minimum base-to-base distance divided by (map width + height). Below 0.5 is penalised.
- Resource fairness: ratio of the minimum to maximum distance to the nearest resource; resource ownership; resource safety (spread of path lengths from a resource to all bases); and 1 − (max − min).
- Choke points: average narrowest gap along shortest base-to-base paths.
- Path overlap: average number of times a cell is used on base-to-resource paths, a proxy for where forces will meet.
- Finding: chokes and ownership were trivially easy to optimise and work better as constraints than objectives.

**de Donato, Lanzi, Loiacono 2026** [RD, abstract only] https://arxiv.org/abs/2605.30570: MAP-Elites over FPS maps, separating topological metrics (layout only) from emergent metrics (which need gameplay).

**Limits of bot evaluation versus humans**
- Results are specific to the bot's logic.
- Bots do not camp, time items or learn spawns the way humans do.
- Bot-optimised maps read as flat and unreadable to humans; orientation, which Carney ranks second of his elements, is invisible to bots.
- Perceived fairness differs from measured fairness.
- Easy-to-optimise metrics get gamed, as the StarCraft choke result shows.

### 4.3 Metric list for this game

Ranges are sourced where marked; the rest are starting hypotheses.

| Metric | Healthy | Unhealthy | Basis |
|---|---|---|---|
| Bad-spawn rate (damage within 3 s of spawn) | under 5% | over 10%, or concentrated on a few points | BO2 definition; threshold mine |
| Kills within 1 S of any spawn | low and even | a hot ring just outside spawn | Level Design Book |
| Team win rate per side | 45–55% | outside that | Level Design Book, about 50% |
| Kill-distribution entropy (equal-skill bots) | above 0.9 | below 0.8 | Lanzi/Cachia formula; threshold mine |
| Death heatmap symmetry (mirrored maps) | mirror-similar | skewed to one base | Halo 3 Valhalla |
| Kill/death ratio by cell | 0.7–1.4 | any cell above 2 with volume | no dominant position; threshold mine |
| Average fighting time | compare between layouts; longer is better up to a point | very short (ambush or spawn kills) | Cardamone |
| Time from spawn to first engagement | 8–12 s median | under 4 s or over 20 s | Dirty Bomb |
| Traffic share per lane or entrance | none under 10% or over 50% | a dead lane or a single funnel | Walker's "uneven use"; thresholds mine |
| Dwell-time heatmap | no persistent dark areas | dead space (rework it) | Halo designers |
| Position scatter at t = 30 s after spawn | clustered toward hard points | diffuse wandering | Halo 3 jungle fix |
| Pickup share split, safe vs contested | about 50/50 | all one side | Cachia f_p |
| Spawn-safe-area balance | above 0.8 | below 0.6 | Cachia; threshold mine |
| Power-pickup share by team or leader | under 60% to one side | above 75% (snowball) | mine |
| Car-kill share by cell | spread out | one street dominates | mine |

**Sample size.** No source gives a minimum. As a working rule, compare layouts with 10 or more seeds of 10-minute bot matches each (Cardamone used 10 runs), and do not read a kill/death cell with fewer than about 30 events. Treat all bot numbers as regression tests, not proof of fun.

---

## 5. Process

### 5.1 Studio practice
- **Valve** (Level Design Book citing Phil Co and Ambinder) [RD]: cabals of 6–8 on a weekly cycle — Friday playtest with outside testers, Monday meeting to set goals. The stated goal of playtesting is fun, not bug testing or balancing.
- **Riot, Valorant** ("The Birth of Ascent") [RD] https://playvalorant.com/en-us/news/dev/the-birth-of-ascent/
  - Incubation: a proposal with a design goal, clear constraints, a unique visual experience, top-down plans and often a playable simple 3D model.
  - Greybox: several months to several years, played several times a week. Exit only when everyone is confident in the direction and the map plays really well.
  - Block-in: about 2 months. Art production: 6 months or more.
  - Breeze's first 2–3 greybox months were called make-or-break [SN].
- **Bungie, Carney** [RD, PDF]: decide three things first — player-count bucket (4–8, 8–12 or 12–16), primary and secondary gametype, and vehicles yes or no. Then 5–10 paper ideas before any 3D. The Cage was assembled in Forge "over the course of a few days" once the layout was settled. His seven elements are simplicity, orientation, navigation, flow, hard points, game objects, iteration. He warns that failing the first three costs you for the rest of the project (Waterworks took "several man years" and still confused players).
- **Halo 2** [SN, PC Gamer]: a matrix of small, medium and large maps, each assigned a primary and secondary gametype.
- **Microsoft user research for Halo 3** [RD]: lab sessions every other week with about 20 players.
- **Level Design Book, blockout** [RD]: playtest as soon as the first room exists; "99% of the time, your blockout will not survive a playtest"; blockout is cheap and art is expensive. Neon White shipped about 100 levels and scrapped about twice that.
- **TF2Maps** [SN — the site blocked fetching]: maps go into impromptu tests through a bot and into scheduled gamedays; an in-game feedback plugin records location-tagged notes and a demo; alpha stage means gameplay-ready with no art, tested heavily. Each version is a response to a feedback set.
- **FMPONE/Volcano, Crown** [SN]: the community asked for a new mid connector because rotation times were too long, and the designers added it.
- Treyarch and Respawn multiplayer process, Naughty Dog block mesh, 3kliksphilip's guide, and Dan Taylor's ten principles: not retrieved in usable form.

### 5.2 Design-doc templates found
Excerpts from original Bungie and Certain Affinity documents, published by Halo Waypoint [RD] https://www.halowaypoint.com/news/digsite-deep-dive:
- **Certain Affinity "Permafrost 2.0":** map type (outdoor, asymmetric); preferred players (8–12); gametypes; vehicles per side; turrets; devices; powerups; default weapons; a one-paragraph concept including the problem it fixes ("less campable than Zanzibar").
- **Halo 3 multiplayer docs (Pump Haus, Blam Mountain, Shaft):** overview; time of day; weather; spatial organisation; orientation; device machines or hazard zones; player count.

**One-page pitch for this game** (synthesis from Carney, Riot and the Halo docs):
1. One-sentence shape (Carney's simplicity test: "a hill with a tower").
2. Player bucket, and primary and secondary mode.
3. Cars: yes or no, and which streets.
4. Design goal, and the problem it solves relative to an existing map.
5. Constraints: size in screens, spawn-to-contact target.
6. The orientation landmark.
7. Hard points (3–5) and sightlines between them.
8. Circulation loop sketch.
9. Power pickup and zone locations with timers.
10. Spawn anchors.
11. Kill criteria.

### 5.3 Stages, durations and kill criteria (synthesis; sourced durations noted)

| Stage | Output | Time | Gate |
|---|---|---|---|
| Brief | one-page pitch | hours | shape passes the one-sentence test |
| Paper | 5–10 plans (Carney) | 1–2 days | one plan has a loop, 3–5 hard points, and no hard point with fewer than 3 entrances |
| Greybox v1 | walkable blockout | a few days (Carney's Forge figure) | run it solo: no 180-degree discoveries, no dead ends |
| Bot soak | telemetry from section 4.3 | hours | bad-spawn rate, lane share and side balance inside range |
| Human playtests | weekly or more (Valve weekly; Riot several per week) | weeks to months | orientation after respawn; the fight moves |
| Block-in | art direction | about 2 months at Riot scale | no layout changes pending |

**Kill or restart a layout if, after three iterations:**
- players still get lost after respawn (Carney: this cannot be patched with lighting);
- one position holds the map uncontested;
- a lane stays under 10% of traffic;
- side win rate stays outside 45–55%;
- spawn-to-contact cannot be brought inside 8–12 s without breaking spawn safety.

---

## 6. What could not be verified

- **Unreal Tournament spawn rating:** no source read; structure and constants are memory only.
- **CoD spawn weights:** nothing data-mined found. Only Rubin's qualitative description and BO2's 3-second rule are sourced; the CoD4 script recollection is unverified.
- **Halo 3, Reach and 4 weights:** fan estimates, not Bungie or 343 figures (except the 1000 base, which the fan attributes to Bungie). Halo 5 and Infinite spawn logic was not researched.
- **Splatoon, TF2 spawn rooms, Fortnite, official Battlefield rules:** nothing usable. Overwatch and Apex figures are snippets.
- **Epic's Gears and UT3 map theory pages:** returned 403 and archive.org is unreachable from this tool. Only the Level Design Book's quotation is sourced.
- **Pete Ellis's numbers:** snippet only. Bobby Ross's guide is image-only. Dan Taylor's ten principles, Jim Brown, Ben Bauer, and the Gears/Uncharted/Last of Us/Division GDC talks were not read.
- **Arena-shape rules (donut, pinwheel) and cover-per-area ratios:** no numeric source found. All spacing numbers in section 2.2 are my rescaling.
- **Pacing figures:** Halo 3-era weapon timers, LoL objectives, Splatoon Rainmaker and battle-royale design rationale are unverified; Hardpoint's 60 s and 250 are snippet-level (official pages timed out). No designer statement on why a given interval works was found.
- **Telemetry:** the Game Analytics chapter, DNA Viewer, CS:GO and Riot/Respawn talks were not read. No sourced minimum sample size or healthy numeric ranges exist beyond the roughly 50% win rate and 8–12 s; the other thresholds in 4.3 are mine.
- **Papers:** Lanzi 2014 and Ølsted 2015 are known only through secondary descriptions.
- **Process:** TF2Maps detail is snippet-only; Treyarch, Respawn, Naughty Dog and the Counter-Strike layout guides were not found.

