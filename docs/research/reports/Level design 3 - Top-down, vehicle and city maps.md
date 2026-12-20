<!-- Research report gathered 2026-12-19 for docs/LEVEL_DESIGN.md. Web research by a separate reader; its own notes say what was read directly and what was not. -->

# Level design study: top-down city combat with vehicles, 2-12 players plus bots

**How to read the sourcing.** [R] means I opened the page; except for the Rockstar PDF, which I read in full myself, the page text reached me through a fetch tool's summary, so check wording before quoting. [S] means I saw only a search-result snippet. [U] means I could not verify it. Several requested titles returned nothing usable; they are listed in the gaps section and nothing here rests on them.

## 1. Top-down city games with cars and guns

**GTA2 multiplayer (community wiki, the best single source found)** [R] https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2)
- Maximum 6 players. Each official map shipped in a separate version per player count.
- "It is not recommended to make large maps": they become repetitive and players waste time searching. If you struggle to fill a map, shrink it; never add buildings to fill space.
- Small buildings make a level "far easier to memorise".
- The road network should cover the whole map so "players always have easy access to a car".
- Avoid dead ends (blocked alleys, long piers); give each location several ways in and out.
- Aid navigation with landmarks, a ring road, or area names.
- Spawns: equal distance to weapons and roads, near a road and at least one weapon, in a quiet area. Never in the middle of nowhere or in the centre of a battle zone.
- Weapons: use respawning generators, in visible, logical spots ("hidden weapons often go unused"). Make the rocket launcher and flamethrower harder to reach, but not excessively. Put weak weapons (molotovs, shotgun) on high-traffic routes.
- Every attack needs a counter: vehicle machine guns are very hard to answer without vehicle mines or rockets.
- Invulnerability and invisibility slow a level down.
- Tiny Town is cited as unbalanced because one spawn had several fast cars, and so first access to the strong weapons.

**GTA2 rules and scoring** [R] https://en.wikigta.org/wiki/Multiplayer_(GTA2)
- Six maps: three city districts plus Hidden Surprise, Face Off and Tiny Town.
- Points mode: run-over kill 1,000, weapon kill 2,000, vehicle-bomb kill 3,000. The car kill is deliberately worth half a gun kill.
- Wanted level is capped at 1 in multiplayer (4 in Downtown), and police can be switched off.
- Tag mode: the target cannot use weapons and their car slowly loses health.
- Community etiquette (no spawn kills, no attacking unarmed players) shows where the design leaked.

**Finding each other.** A player retrospective recalls an arrow above the character pointing to the opponent, so two players on a whole district still met. It also notes how fragile the character was: one bullet, a run-over or water killed. [R] https://dtf.ru/5273916-gta-2-bespredel-moi-pervyi-multipleer-v-gta

**Camera.** In GTA1/2 the camera rises in vehicles and rises further with speed, and moves closer on foot. The stated drawbacks are a limited view of traffic ahead, capped building height, and tunnels that cannot be shown. [R] https://gta.wiki/w/Top-down_perspective. Chinatown Wars reviewers said that seeing a block ahead on the road is "impossible". [S] https://gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/

**Geneshift.** A 2019 update redesigned maps because they "were previously too cramped" for vehicles, and added civilians who turn hostile and drop more loot as more are killed. [R] https://gamingonlinux.com/2019/05/geneshift-gets-a-gta2-inspired-update-with-civilians-an-expanded-demo-better-maps-for-driving-and-more. A 2017 look could not find an online match ("needs more players"), which supports building around bots first. [R] https://www.gamingonlinux.com/2017/06/an-early-look-at-geneshift-the-top-down-shooter-with-vehicle-action/page=1/

## 2. What the overhead camera changes

- **The screen is the sightline.** Super Animal Royale's developers reportedly found that with full visibility most fighting happened at the edges of the screen and was not fun; line-of-sight fog made it work. [S] https://mp1st.com/interviews/pixile-talks-super-animal-royale-idea-behind-the-game-competition-and-more
- **Decide your off-screen attack policy.** One analysis lays out three options: off-screen enemies cannot attack, attack less often, or attack freely. Seeing the attacker gives more information than an arrow. This applies directly to bots. [R] https://signalsandlight.substack.com/p/how-do-enemy-attacks-work-with-the
- **Cover must look like cover.** Shadow Tactics: "what looks like cover also IS cover". [S] https://gamedeveloper.com/design/game-design-deep-dive-dynamic-detection-in-i-shadow-tactics-i-. Showgunners kept shapes boxy because walls and boxes are the universal language for cover. [S] https://80.lv/articles/from-dystopian-police-game-to-showgunners-a-design-postmortem
- **Under-decorate.** Keep detail low so players stand out, and make paths obvious. [R] https://80.lv/articles/8-secrets-of-a-great-multiplayer-map/
- **Driving camera.** A top-down racing team's rules: never let the vehicle point toward the bottom of the screen, keep the view wide but not toy-like, and zoom out when a building threatens to hide the car. [R] https://www.gamedeveloper.com/game-platforms/let-s-talk-about-top-down-view-camera-system-for-a-racing-game. A caution from a Factorio thread: at wide zoom, small obstacles become hard to spot and get crashed into. [S] https://forums.factorio.com/viewtopic.php?p=229656
- **Brawl Stars.** I found no official Supercell map-design guidance. A fan guide says to avoid one-tile gaps (characters get stuck), not to over-detail, to keep some open areas, and to limit impassable water. [R] https://gamingonphone.com/guides/brawl-stars-map-maker-guide-tips

## 3. Mixed vehicle and infantry maps

**Rockstar's GTA Online Deathmatch Creator guide** [R, read in full] https://media.rockstargames.com/rockstargames/img/global/news/upload/GTAO_Deathmatch_Creator_Guide.pdf
- At least 2 spawn points per player (24 for 12 players).
- The auto-generator's play area is a 25-100 m radius.
- Up to 40 pickups, 30-32 vehicles, 50-100 props.
- Target score 10-40 kills; time limits from 5 to 60 minutes.
- Perimeter spawns penalise death; central spawns make a nonstop kill zone, but need "somewhat protected spots".
- "Place more powerful weapons in harder-to-reach spots." Health and armour "draw a lot of attention", so put them in the open as a dare.
- Use props to "funnel movement and manipulate sight lines"; explosive barrels make pickup spots risky.
- Counterbalance: a pair of tanks offset by RPG-only weapons.
- "It's better to keep things simple"; filling the area gives "a bloated, unbalanced experience".
- Traffic is an on/off toggle that "can add a whole new level of difficulty".

**Halo**
- Sandtrap: recommended for 6-16 players. Each base has 2 Warthogs, 1 Chopper, 1 Mongoose and 1 Elephant, with a neutral Banshee, Spartan Laser and missile pod. The central spine is a vehicle ramp on top with an infantry corridor through it. The first concept was cut down because it was too large. [R] https://www.halopedia.org/Sandtrap
- Valhalla: 6-16 players. Each base has three entrances and a man cannon that throws infantry about a third of the way into the fight, added specifically so the map worked on foot. Anti-vehicle weapons sit on each base (missile pod) and on the contested central hill (Spartan Laser). Two caves give foot routes. [R] https://www.halopedia.org/Valhalla
- Rat's Nest is described as a large tunnel loop that vehicles control, with a network of rooms through the centre for infantry. [S] https://www.pcgamer.com/uk/what-made-halo-3s-high-ground-a-great-map-according-to-the-people-who-made-it
- Halo Infinite: every spawn has a ground vehicle nearby and the vehicle mix escalates through the match, with tanks arriving late as a deliberate moment. "Big" means number of options, not map size. [R] https://www.halowaypoint.com/news/inside-infinite-september-2021
- General flow rules: "three entrances to any one area that you could defend"; avoid dead ends; track time to cross the map so players are not "hunting through the map and not finding people"; make spawn areas visually distinct. [R] https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow

**Battlefield 6.** "Size for me is the secondary factor"; a close-quarters map "can't be too big because then you lose density"; infantry plus tanks implies a mid-sized map; a large map can hold a close-quarters village at its centre. [R] https://comicbook.com/gaming/news/battlefield-6-multiplayer-interview-map-sizes-guns-levolution-more-addressed/. "Scale is not everything." [R] https://www.videogameschronicle.com/features/as-the-battlefield-6-open-beta-kicks-off-its-designers-tell-us-what-makes-the-perfect-map

**Rocket League.** Psyonix standardised all public arenas because players had built prediction over "hundreds or thousands of hours"; the odd-shaped maps were rejected. [R] https://www.vice.com/en/article/why-rocket-league-killed-all-its-weird-maps. Car top speed is 2300 units/s with 1 unit = 1 cm (23 m/s), and the back of each net is ±6000 units from centre, so the pitch is roughly 100 m end to end, crossed in about 5 seconds. [S] https://rlgym.org/Cheatsheets/game_values

## 4. Small city design

- **Speed sets size.** Nathan Cheever (Mafia 3): the main driver is "the speed players can move through it from one end to the other". Cities with vehicles need more ground, and cross streets and corners spaced farther apart. He plans in combat cells of 50-100 m, with a player in the centre spotting enemies up to 50 m away. Water is a cheap edge. Roughly half of Mafia 3's arena-scale locations went unused by missions. [R] https://80.lv/articles/veteran-game-world-designer-explains-why-bigger-game-worlds-aren-t-always-better
- **Lynch's five elements.** Paths, edges, districts, nodes and landmarks, with landmarks tiered primary, secondary and tertiary; scale, slope and sound also help navigation. [R] https://80.lv/articles/planning-of-video-game-cities/
- **Applied to Breath of the Wild.** Paths matter because they connect nodes; "few come to a random dead end"; edges separate districts; "landmarks lend importance to nodes, but nodes give meaning to landmarks". Nintendo traded realism for legibility. [R] https://www.gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design
- **What players actually use.** A small study (3 participants) found players described routes by landmarks and edges, not unnamed paths, and that NPCs became a navigation category of their own. In a top-down rotating view, cardinal directions were hard to use. [R] https://cs.wellesley.edu/~pmwh/mvmap/papers/open_world_elements/open_world_elements.html
- **Burnout Paradise.** Five districts, an event at nearly every junction, and races ending at eight landmark locations at the map's edges. [S] https://giantbomb.com/wiki/Locations/Paradise_City
- **Size versus player count.** I found no authoritative formula. One community heuristic gives a square of side about 100 x sqrt(players), roughly 350 units for 12; treat it as a guess. [S] https://sourceforge.net/p/mchungergen/wiki/Arena%20Size. The practitioner advice is to measure time-to-engagement in playtests.

## 5. Ambient AI

- GTA simulates traffic only in a bubble of "never more than a few blocks", and it is thinner on foot and thicker when driving. The author argues streets should be pre-filled at respawn so a car is always available. [R] https://www.shamusyoung.com/twentysidedtale/?p=26762
- GTA2 capped wanted level at 1 and Rockstar made traffic a per-match toggle (both above): shipped games treat ambient AI as a dial per mode and map.
- Geneshift's civilians are a risk/reward loot source, not just set dressing (above).
- Predictable NPCs work as landmarks (Wellesley study above).
- I found no designer source on police in PvP beyond the GTA2 cap.

## Design rules for a top-down city combat map, 2-12 players plus bots

1. Size the map by time-to-contact. Start small and shrink anything you cannot fill. (WikiGTA, Battlefield)
2. Plan in 50-100 m combat cells; a deathmatch area of 25-100 m radius is Rockstar's own range. (Cheever, Rockstar)
3. For low player counts, shrink the playable area (separate layouts per count, as GTA2 did) or fill with bots.
4. Show where opponents are (arrow or edge indicator) whenever the map exceeds a few screens. (GTA2)
5. Roads reach everywhere, with a ring road and no dead ends; every location has two or more exits, and defensible spots have three. (WikiGTA, Halo)
6. Every spawn is near a road, a car and a basic weapon, in a quiet pocket, facing the action. At least 2 spawns per player. (WikiGTA, Rockstar)
7. Balance car access per spawn; one spawn with the fast cars breaks the map. (Tiny Town)
8. Power weapons go in visible but exposed or awkward places; weak weapons go on main routes; nothing is hidden. (WikiGTA, Rockstar)
9. Put health and armour in open ground as a dare. (Rockstar)
10. Every vehicle threat has a counter on the map. Place anti-vehicle weapons at bases and on the contested centre. (Halo, WikiGTA)
11. Give infantry places cars cannot go that still lead somewhere: alleys, interiors, a foot corridor through the central structure. (Sandtrap, Rat's Nest)
12. Give vehicles a loop to control, and space cross streets wider on driving roads than in foot areas. (Rat's Nest, Cheever)
13. Score or tune run-overs below gun kills. (GTA2: 1,000 vs 2,000)
14. Escalate vehicles over the match; the heavy one arrives late and is contested. (Halo Infinite)
15. Raise and pull back the camera with vehicle speed, and keep road obstacles large enough to read at that zoom. (GTA2, Factorio caution)
16. Use line-of-sight fog so fights do not sit at the screen edge. Set an explicit rule for bots firing from off screen. (Super Animal Royale, Signals and Light)
17. Cover is boxy, looks like cover and is cover. Avoid one-tile gaps and under-decorate. (Shadow Tactics, Showgunners, Brawl fan guide)
18. Keep buildings small and roofs simple; height and tunnels read badly from above. (WikiGTA, gta.wiki)
19. Use a few districts with hard edges (water, rail, walls) and tiered landmarks at nodes; name the areas. Do not rely on compass directions. (Lynch via Dimopoulos, Wellesley)
20. Keep the base layout stable so players' learning carries over; vary pickups and vehicles, not geometry. (Rocket League)
21. Make traffic, pedestrians and police per-mode dials, with police capped low in PvP. (GTA2, Rockstar)
22. Pre-fill streets near spawns so a car is always within reach. (Shamus Young)
23. Use chokepoints and explosive props sparingly to make flow; do not clutter. (Rockstar)
24. Test with bots first, then live players; record time-to-engagement and map-crossing time. (Rockstar, Halo)

## Gaps: what I could not verify

- **No usable source found:** Hotline Miami, Running With Rifles, Foxhole, Alien Swarm, Helldivers 1, Enter the Gungeon, surviv.io / Zombs Royale, League/Dota lanes, Retro City Rampage, Rustler, Vigilante 8, Blood Gulch, drift-corner and jump-ramp design.
- **GTA1/2:** nothing on kill frenzies, trains or weapon crates in multiplayer. The "map too big for few players" complaint appears only as the wiki's advice against large maps, not in any retrospective.
- **Brawl Stars:** no official Supercell principles, tile dimensions or symmetry rules; the competitive map-making thread on Reddit would not load.
- **Blocked pages (403):** the MY.GAMES top-down shooter level design article, the Halo "Sense of Scale" postmortem, Wireframe's city-metrics and CityCraft pieces, and the gtamp.com forum. The PC Gamer Halo 2 oral history was truncated.
- **Twisted Metal:** only snippet-level remarks on pickups; no arena sizes.
- **Sunset Overdrive:** only that two cities were scrapped; the details are in the GDC Vault talk.
- **City block and street-width numbers for games:** none found.
