<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Level-design research, second pass: top-down, vehicle, city and bot sources

Evidence tags: **[R]** = I fetched the page and read the fact there; **[S]** = seen only in a search-result snippet; **[M]** = from memory, not verified this session. Derived arithmetic is marked "derived".

Several routes failed again. Dennaton, Vlambeer, Supercell, Jaffe, Criterion and Geneshift's developer have no retrievable first-party level-design text for most of what you asked. The strongest new first-party material is on bots (Epic/Polge), track metrics, camera taxonomy, Super Animal Royale, War Robots, Twisted Treeline and Rocket League.

---

## 1. Top-down shooter level design

**Hotline Miami**
- No developer-sourced text on doors, sightlines or the look key was found. The PC Gamer "making of" (page 1) and the 80.lv piece contain nothing on level design [R]. What follows is critic and community analysis.
- Doors block bullets and sight but not movement, and a swung door knocks enemies down. Windows block movement but not sight or bullets. [R] https://critpoints.net/2016/04/23/hotline-miami-review/
- A recurring device is a distant gunman who sees you through a window, often with melee enemies as bait in front. [R, same]
- Enemies are assigned to rooms, with asynchronous patrols. Gunfire alerts other rooms, and aware enemies converge from anywhere, so a doorway becomes an exploitable choke. [R, same]
- Ranged enemies react almost on line of sight; reaction time is randomised and slower for enemies facing away or further off. [R, same]
- Shift moves the camera further out. HM2's most common complaint is being shot from off-screen across large open spaces, even while using the look key. The first game's tighter rooms are credited with keeping the player in control. [S] Steam discussion https://steamcommunity.com/app/274170/discussions/0/1735465524713605970/ ; level-editor wiki https://hotlinemiami.fandom.com/wiki/Level_Editor

**The "door problem" (general, but it applies directly to the Hotline Miami doorway exploit)**
- Players lure enemies to a doorway and fight from safety. [R] https://gamedeveloper.com/design/the-door-problem-of-combat-design
- Fixes listed: a foothold of cover just inside, a reward inside the arena, walls so no one spot sees everything, enemies leashed to islands, and one-way entries paired with loops. [R, same]

**Enter the Gungeon**
- Dodge Roll found the game "more fun and more fair" with hand-designed rooms. They built a room, replayed it, then derived floor rules. Cover is interactive (flippable tables, barrels) so that where a fight happens matters. [R] https://gamedeveloper.com/design/q-a-the-guns-and-dungeons-of-i-enter-the-gungeon-i-
- The first stage draws from nearly 300 rooms. Room types are normal, hub (larger, more exits), connector (no enemies, long and thin), reward and boss. Floor graphs are trees with deliberately added loops. Connector corridors are 4–30 units long. [R] https://www.boristhebrave.com/2019/07/28/dungeon-generation-in-enter-the-gungeon
- Nothing was found on room size versus screen size.

**Nuclear Throne / Vlambeer**
- "The Art of Screenshake" (JW Nijman) includes "Camera Lerp" and "Camera Position" steps. [S] recreation devlog https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects (404 on fetch)
- A secondary account gives "kick the camera back 6 pixels from where you are aiming" and "add 4 to the screenshake". [S] https://infovore.org/?p=5275
- Luftrausers' camera frames the action and nearby threats, not the plane. [S]; the "Scroll Back" essay classifies it as target-focus + projected-focus + cue-focus. [R]
- Level size and the generator: nothing sourced.

**Super Animal Royale (the best first-party top-down finding)**
- Before line-of-sight fog of war, "most of the fighting would end up happening on the edges of the screen which wasn't very fun". Adding line-of-sight shadows was the turning point, producing corner-rounding surprise encounters. 64 players. [R] https://mp1st.com/interviews/pixile-talks-super-animal-royale-idea-behind-the-game-competition-and-more
- The developers call line of sight foundational; a night mode uses flashlight cones. [S] https://gamerant.com/super-animal-royale-community-development-interview/

**surviv.io**
- Scopes are translated to 2D as a wider view outdoors; an 8x scope lets you see and shoot players who cannot see you. The map is small enough that vehicles are not needed, and rounds are short. [R] https://pcgamer.com/the-best-battle-royale-game-might-be-the-free-browser-based-survivio
- Map dimensions and player cap: not found.

**Alien Swarm (shared top-down camera)**
- The camera sits "just over 510 units above the marine". Leave headroom above every room. No hanging wires or decorations in the camera's path. Solid props in the camera path capture the cursor so marines shoot into the air. Block players from walking on wall tops. [R] https://blackcatgames.com/asv1/mapping/Basic.htm
- Valve's wiki adds: open-top rooms, a tilted camera that makes aiming harder, and "you will look a lot at the top of walls". [S] https://developer.valvesoftware.com/wiki/Swarm_Mapping_basics (403 on fetch)

**Brawl Stars**
- Official map dimensions were not found. One itch.io comment refers to the "new map layout (21x33)" [S]. Showdown at 60x60 is [M].
- Map Maker has five placement modes: single, mirror horizontal, mirror vertical, mirror diagonal, mirror all. [S] https://brawlstars.fandom.com/wiki/Map_Maker (402 on fetch)
- Gem Grab: a centre mine produces a gem every 7 seconds, 10 gems wins, and the mine pauses at 15 loose gems. [S] https://brawlstars.fandom.com/wiki/Gem_Grab
- Community rules: avoid one-tile gaps, because characters get stuck. Vary obstacle types. Too much water makes some characters unplayable. Leave some areas open. [R] https://gamingonphone.com/guides/brawl-stars-map-maker-guide-tips
- Bushes belong around the centre, not at spawns, where they promote spawn-camping. [S] r/BrawlStarsCompetitive mapmaking guide (mirror unreachable)

**Battlerite**
- The centre orb (Energy Rune) appears on a 20-second cycle, has 60 health, and rewards the team that lands the last hit with health and energy. Contest tactics are zoning, body-blocking, stealing and bursting. [R] https://www.tentonhammer.com/guides/battlerite-energy-rune-middle-orb-guide (my memory says a 25-second respawn; treat the exact figure as uncertain)
- Stunlock's dev blog 013: the 3v3 arena was made bigger, uses diagonal elements, and each team's camera is flipped so you always start at the "bottom". Layouts were sketched as simple graphics and tested in-game. [R] https://blog.stunlock.com/dev-blog-013/

**MOBA structure**
- Twisted Treeline (Riot, first-party): 3v3 with a 15–20 minute target versus 35–45 on the main map. Towers a screen apart felt cramped, so outer towers were removed to widen the ambush-prone no-man's-land. A contested neutral was delayed to 2:30 because level-1 fights over it decided games. [R] https://www.gamedeveloper.com/design/twisted-timeline-iterative-level-design-in-a-competitive-online-game
- Dota 2 Roshan respawns 8–11 minutes after death at random, can only be damaged inside his pit, and needs most of a team. [R] https://www.hotspawn.com/dota2/guide/dota-2-objectives
- A DiGRA paper treats Roshan and Baron as the focal points around which battles form. [S] https://dl.digra.org/index.php/dl/article/download/729/729/726
- LoL dragon and Baron timings (5:00 first spawn / 5-minute respawn; 20:00 / 6-minute) are [M].

**Not found at all:** Helldivers 1 shared-screen rationale, Running With Rifles, Foxhole, Synthetik, Door Kickers, Intravenous, Bloodline Champions, .io arena sizing. A diep.io map-size page returned 404.

---

## 2. Camera-driven rules

- Itay Keren's "Scroll Back" (GDC 2015) is the canonical taxonomy. [R] https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers
  - Relevant terms: camera-window, lerp-smoothing, static/dual-forward-focus, projected-focus (follow the extrapolated position), target-focus (follow the input or aim), cue-focus (world attractors pull the camera), position-averaging, region-focus, zoom-to-fit, speedup-pull-zone.
  - Overhead examples: Rally-X is position-locked; Geometry Wars blends ship and field centre at half ship speed; Gauntlet averages players; Snapshot averages player and pointer.
- Mouse-aim offset: the camera sits partway between player and cursor, clamped. A forum starting value is about 0.2 of the way to the cursor. [S] GDevelop/Godot forum threads, not a tuned standard.
- Sightline length is the main lever on difficulty and planning. Short sight creates anxiety; long sight lets players plan. [R] track-design article below; [S] https://gamedeveloper.com/design/better-level-design-via-line-of-sight
- Occlusion: see the Alien Swarm rules above [R].
- Not found: any sourced figure for zoom-with-speed, screen fraction ahead when driving, or colour/silhouette rules for overhead cover. GTA1/2's speed zoom is [M] only.

---

## 3. Car combat and driving arenas

**Twisted Metal**
- The team "played a ton of Mario Kart in battle mode and a ton of Doom". The levels were first planned as one big GTA-type map, then split into separate levels. [R] https://melmagazine.com/en-us/story/twisted-metal-oral-history
- Jaffe: "I entertain by putting pickups in the right part of the level." [S] GamesBeat
- The 2011 reboot's stadium has platforms that rise and fall, opening and cutting off power-ups. [S] Kotaku hands-on

**Mario Kart battle**
- Block Fort is four colour-coded forts joined by bridges, with many item boxes at ground level between the blocks. [S] https://mariowiki.com/Block_Fort
- Race tracks reused as battle arenas failed: too much space spread players out, and matches were spent searching. The MK64 arenas worked because they were small and had a mini-map. Eliminated players returned as bomb karts. [R] https://nintendoeverything.com/feature-did-mario-kart-8-ruin-battle-mode-2/
- A fan analysis says 90-degree turns force slowing and produce "siege" rather than "jousting" play. [S] (page 404)

**Rocket League**
- Field is ±4096 by ±5120 uu with a 2044 ceiling; 1 uu = 1 cm. Car max speed is 2300 uu/s. Small boost pads respawn in 4 s, big ones in 10 s. Corner ramp height is 256. [R] https://rlgym.org/Cheatsheets/game_values
- Derived: the field is roughly 82 m by 102 m for 6–8 cars, and a car crosses its length in about 4.5 s at top speed.
- Psyonix standardised arena geometry because odd walls and floors invalidated practice and bounces were unpredictable. [R] https://www.vice.com/en/article/why-rocket-league-killed-all-its-weird-maps

**Burnout Paradise**
- Critique: with every street open, the challenge became route-picking. Players checked the map two or three times a race and stopped seeing rivals. Races end at one of eight fixed finish points. Suggested fix: gate streets and add checkpoints. [R] https://gameranx.com/features/id/8256/article/burnout-paradise-and-the-problems-of-contemporary-design/
- Alex Ward acknowledged players can get lost in an open city. Every road stretch and junction carries its own challenge. [S] GamesRadar/OXM, VideoGamer
- Drive-through repair/gas/paint rationale: not found.

**Halo vehicles**
- An early Blood Gulch was "very flat, you couldn't flip the Warthog", and reaction was lukewarm. Griesemer's key insight was linking turn rate to current speed. Blood Gulch is recommended for 4–16 players. [S] Vice oral history, Engadget, Halopedia

**Track design (first-party, arcade racing designer)** [R] https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design
- Lane width is 1.6 car widths, so three cars fit across two lanes. Shoulder is 50–75% of a car width.
- Scale the track up about 33% for camera room and passing.
- Speed variation should stay within about ±30%. A straight must never let speed significantly overshoot the next corner's entry speed.
- Put easier corners before a tight one. Make corner exits wider than entries. Keep all corners on-camber for arcade play.
- Separate corners with straights and mark them with landmarks. Height change in moderation; an uphill with restricted sight followed by a downhill vista.

**Not found:** Vigilante 8, Carmageddon, Destruction Derby bowl rationale, Crash Team Racing arenas, Arena War design reasoning (only its feature list).

---

## 4. Top-down city maps

**GTA2**
- Mapping-wiki rules [R] https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2):
  - Avoid large maps; opponents and weapons become hard to find.
  - Buildings should not be so large they force long detours.
  - No dead ends; multiple entries and exits for every location.
  - Roads cover the whole map so a car is always near.
  - Spawns sit equidistant from weapons and roads, in quieter parts, never in the battle zone.
  - No weapon on a spawn point. Weapons should be visible. Popular weapons go in harder spots, unpopular ones in busy areas.
  - Invulnerability and invisibility used sparingly.
- Maximum 6 players, with a separate file per player count. [R, same]
- Tiny Town is the smallest map yet holds every weapon: 15 weapon pickups and 4 power-ups, plus vehicle machine guns, mines and oil slicks. It is cut from part of the Downtown district. [R] https://en.wikigta.org/wiki/Tiny_Town
- Scoring: run-over 1,000 points, weapon kill 2,000, vehicle bomb 3,000. Tag mode exists. Wanted level is capped at 1 on small maps. [R] https://en.wikigta.org/wiki/Multiplayer_(GTA2)
- The map grid is 256x256 [S, gtamp forum]; 8 levels high is [M]. Used area of Tiny Town, Face Off and Hidden Surprise in blocks: not found (the gtamp thread returned 403). Face Off and Hidden Surprise are larger cuts of Downtown [S].

**Geneshift**
- No map-redesign devblog was retrievable (IndieDB 403). Battle royale rounds last about two minutes, deliberately "faster paced" to cut waiting and walking; dead players return as zombies and can earn a life back. [R] https://gamingonlinux.com/2018/09/top-down-shooter-geneshift-is-getting-a-battle-royale-mode-and-it-sounds-like-a-lot-of-fun
- "New vehicle friendly maps" exists only as an article title. [S]

**APB**
- 100 players per action district, each about 40 city blocks. [S] Steam page, Giant Bomb. Derived: about 2.5 players per block, split into many small matched missions.

**Crackdown**
- Agility orbs sit on rooftops and tall structures. They were scattered there after playtesters proved drawn to treasure-hunting. The producer worried they were "a bit gamey". [S] GamesRadar, CBC (403 on fetch). The count of 500 is [M].

**GTA Online Freemode Events**
- Events kick off at any moment in free roam (King of the Castle, stunt challenges). [S] PC Gamer. Cadence and design rationale: not found.

**Not found:** Chinatown Wars, Retro City Rampage, American Fugitive, Rustler, Saints Row.

---

## 5. Bots and level design

**Unreal Tournament (Steven Polge, first-party)** [R] https://unrealarchive.org/unreal-tournament/documents/reference/unrealed/unreal-tournament-ai/index.html
- Path nodes go at intersections and turns, at least 50 units clear of corners, with clear sight between connected nodes.
- No more than 700 units apart; 350 on stairs and ramps. Use the fewest nodes that fully cover the level.
- Pickups and player starts are navigation points themselves; nodes placed too close to pickups are a common cause of stuck bots.
- AmbushPoints are camping spots with a facing direction. DefensePoints have team and priority. AlternatePaths with weights make CTF bots vary their routes.
- Avoid ledge-and-wall corners. Lifts need explicit centre and exit markers.
- Test by spectating one bot, then adding more.

**UT2003 additions** [R] https://www.zx.net.nz/mirror/unreal.epicgames.com/ut2ai.htm
- Make paths as wide as possible; path width limits which characters can use them.
- Put an AssaultPath in each base entrance so attackers use all routes.
- Freelance defence scripts: fewer than 5 is worse than none.
- Jump spots only where needed. A tool makes a bot attempt every jump and logs failures.
- Vehicle road nodes are not covered.

**Counter-Strike bots (Valve wiki; fetch blocked, so snippets)** [S] https://developer.valvesoftware.com/wiki/Nav_Mesh_Editing
- Hand-tuning the generated mesh noticeably improves bots.
- Place names let bots report where events happen and feed the radar.
- Bots prefer routes through fewer areas, so merging areas makes a route more attractive.
- A damaging attribute makes bots avoid the whole area; keep such areas tight.

**Quake 3**
- Bots use fuzzy weights for how much they want each item and weapon, per-character files, and a volume-based area system. [S] https://icculus.org/gtkradiant/documentation/bot_manual/fuzzy.html ; thesis mirror returned 404.

**Titanfall** [R] https://news.xbox.com/en-us/2014/02/18/games-titanfall-ai/
- AI grunts give new players "something to shoot at", make the battlefield feel alive, create a larger-scale battle, and "are always spawning in and filling up the map". Skilled players use them as bait.

---

## 6. Numbers

| Item | Value | Tag |
|---|---|---|
| GTA2 Tiny Town pickups | 15 weapons + 4 power-ups, max 6 players | R |
| GTA2 grid | 256x256 | S |
| APB district | 100 players / ~40 blocks | S |
| Rocket League field | ~82 x 102 m, 6–8 cars, ~4.5 s to cross | R + derived |
| Rocket League pads | 4 s small, 10 s big | R |
| War Robots maps | 800 / 1000 / 1200 m square, 12 players, 10 min | R |
| War Robots time to centre | ~40 s on the largest map, judged too big; up to 4 of 10 minutes spent walking | R |
| War Robots free-for-all | 6 players, 12 perimeter spawns, spawn farthest from enemies | R |
| Twisted Treeline | 3v3, 15–20 min target | R |
| Battlerite orb | ~20 s cycle, 60 HP | R (figure uncertain) |
| Brawl Gem Grab | gem every 7 s, 10 to win | S |
| Roshan | 8–11 min respawn | R |
| Geneshift BR round | ~2 min | R |
| Cover spacing (general) | 2–3 m minimum; main paths ~5 m, side ~3 m | R |
| Track lane | 1.6 car widths; shoulder 0.5–0.75 | R |
| UT node spacing | ≤700 units; 350 on ramps | R |
| Alien Swarm camera | ~510 units up | R |

War Robots source: https://gamedeveloper.com/design/designing-maps-that-complement-game-mechanics. General metrics: "In Pursuit of Better Levels", https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic (first half read only).

---

## Transferable rules for a top-down city arena with cars

Each rule is my synthesis; the bracket names the supporting source and its tag.

**Size and density**
1. Size the map by time-to-contact, not area. If the walk from spawn to the fight approaches 40 s, the map is too big. [War Robots, R]
2. Err small. Large maps make opponents and weapons hard to find, and reused race tracks failed as battle arenas for that reason. [GTA2 wiki, R; Mario Kart, R]
3. Keep the full weapon set even on the smallest map; Tiny Town carries 19 pickups for 6 players. [GTA2 wiki, R]
4. If the map must be larger than 8 players can fill, fill it with AI that keeps spawning, rather than shrinking the fiction. [Titanfall, R]

**Blocks, roads and loops**
5. No dead ends. Every place has at least two exits. [GTA2 wiki, R]
6. Keep buildings small enough that going around is never a long detour. [GTA2 wiki, R]
7. Roads reach everywhere, so a car is always close. [GTA2 wiki, R]
8. Build the floor graph as loops with a few larger hub spaces joined by thin connectors. [Gungeon generator, R]
9. Use right-angle turns and tight blocks where you want cars to slow and fights to become sieges; use open bowls where you want jousting. [Block Fort fan analysis, S]
10. Ring-road lanes are 1.6 car widths; shoulders half to three-quarters of a car. [track design, R]
11. Keep driving speed within about ±30% around the ring; never let a straight overshoot the next corner's entry speed, and precede a tight corner with easier ones. [track design, R]
12. Make corner exits wider than entries, and mark each corner with a landmark. [track design, R]
13. Keep road geometry consistent across the map so driving skill transfers; avoid one-off kerbs and slopes that launch cars unpredictably. [Rocket League, R]
14. Do not leave every street equally good. Totally open networks turn driving into map-reading; use gates, one-ways or clear arterials. [Burnout critique, R]

**Sightlines and camera**
15. Never let a threat shoot from beyond the screen. Cap weapon range and open-space length to what the camera shows, including look-ahead. [HM2 complaints, S]
16. Use line-of-sight shadows from buildings. Without them, top-down fights drift to the screen edge. [Super Animal Royale, R]
17. Give distinct roles to see-through barriers (fences, glass: sight and bullets, no movement) and solid ones (doors, walls). [Hotline Miami review, R]
18. Break every plaza so that no single spot sees all of it. [door problem, R]
19. Give each fight space a foothold of cover just inside its entrances, and a reward inside, so players do not fight from the doorway. [door problem, R]
20. Keep overhead clutter out of the camera path, and make tall props non-blocking for the aim cursor. [Alien Swarm, R]
21. Treat wall tops and roofs as primary art and readability surfaces; they are what the camera mostly sees. [Alien Swarm, S]
22. Offset the camera toward aim on foot and toward projected position when driving, with a clamp. [Scroll Back, R; forum values, S]
23. Scale the playfield up about a third beyond what feels right on paper, for camera room and passing. [track design, R]
24. Cover must be wide enough to dodge splash; space cover 2–3 m apart at minimum; never leave one-tile gaps. [War Robots, R; "Better Levels", R; Brawl guide, R]

**Pickups, objectives and spawns**
25. Place weapons where they can be seen. Strong ones go in exposed or awkward spots; weak ones on busy routes. [GTA2 wiki, R]
26. Pickup placement is the designer's main pacing tool; put vehicle pickups on the driving line. [Jaffe, S; Rocket League pad timers, R]
27. Put one timed, contested reward in the centre on a short cycle (20–30 s for a boost, minutes for a game-changer). It must be takeable only by committing to the spot. [Battlerite, R; Roshan, R]
28. Do not let a decisive neutral be contestable in the first seconds; delay its first spawn. [Twisted Treeline, R]
29. Put rooftop rewards where they can be seen from the street, to pull players up ladders. [Crackdown, S]
30. Spawns sit in quiet areas, equidistant from a road and a weapon, never in the battle zone, with no concealment that helps campers. [GTA2 wiki, R; Brawl community guide, S]
31. In free-for-all, provide about twice as many spawn points as players and pick the one farthest from enemies. [War Robots, R]
32. Score vehicle kills differently from weapon kills so the mix of cars and pedestrians is a choice. [GTA2 multiplayer, R]

**Bots**
33. Mark camping spots with facing, defence points with priority, and weighted alternate routes into every objective so bots do not all take the shortest path. [Polge, R]
34. Make every bot path as wide as possible and avoid ledge-and-wall corners; pickups are bot destinations, so keep navigation around them clean. [Polge, R]
35. Name places on the map; the same labels serve bot callouts, the minimap and players. Then test by spectating one bot before adding more. [Valve wiki, S; Polge, R]

---

## What remains unverified or unfound

- **Hotline Miami**: no developer statement on room/door design, sightlines or the look key. Everything is critic or community analysis.
- **Nuclear Throne**: camera values and level size. The talk's camera steps are known by name only.
- **Brawl Stars**: official tile dimensions (21x33 is one forum comment; 60x60 is memory). No Supercell talk found.
- **Battlerite**: orb cycle is from one guide and conflicts with my memory; arena dimensions not found.
- **LoL dragon/Baron timings**: memory only. No Riot statement on why timed neutrals force fights; the claim rests on a DiGRA snippet and guides.
- **GTA2**: used area of the three small multiplayer maps in blocks; the 8-level height.
- **Geneshift**: the map-redesign devblogs were not retrievable.
- **Twisted Metal**: only one snippet quote from Jaffe on pickups; nothing on arena size or rooftops.
- **Block Fort**: the "why it works" analysis is one fan post seen as a snippet.
- **Burnout Paradise**: no Criterion source on junctions, shortcuts or drive-throughs.
- **Halo, Crackdown, APB, GTA Online events, CS bots, Quake 3 bots**: snippet-level only; primary pages blocked or missing.
- **No source at all**: Helldivers 1, Running With Rifles, Foxhole, Synthetik, Door Kickers, Intravenous, Bloodline Champions, .io sizing, Vigilante 8, Carmageddon, Destruction Derby, Crash Team Racing, Arena War rationale, Chinatown Wars, Retro City Rampage, American Fugitive, Rustler, Saints Row.
- **No sourced numbers** for zoom-with-speed, screen fraction ahead when driving, tiles on screen in comparable games, or colour/silhouette rules for overhead cover. These will have to come from your own playtests.
- Rules 9, 15, 21, 26, 29, 30 (bush part) and 35 (naming part) lean on snippet-only evidence.
