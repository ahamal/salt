# GTA2 (1999, PC) Multiplayer: how it works, how it plays, and how the community still runs it

Research note on source access (read first): gtamp.com, the community's primary site (FAQ, forum, Game Hunter changelog, map catalogue), refused automated fetches (HTTP 403), as did PCGamingWiki and gta.fandom.com; web.archive.org was unreachable. Facts attributed to gtamp.com below come from search-result excerpts of those pages, not a full read, and are marked "(snippet)". Fully read pages: WikiGTA (multiplayer, level-creation, map pages, Game Hunter), the libertycity.net mirror of the v11.44 patch changelog, GTAMods wiki, the Game Hunter GitHub repo page, a "smooth multiplayer" fan guide, and two-mp.com. The official manual/readme text was not found. Anything in "Inferences" is my reasoning, not a sourced fact.

## Setup: GTA2 Manager, network dialog, connection types, max players, host options

### Takeaway
Multiplayer is launched from the separate GTA2 Manager program's Network tab, uses DirectPlay with four selectable connection protocols (TCP/IP is what almost everyone uses), supports 2-6 players on stock maps, and has a simple host-controlled lobby with chat, ping display and a kick button.

### Cited Findings
- GTA2 Manager's Network tab offers four connection protocols; most games use "Internet TCP/IP connection for DirectPlay". Joiners type the host's IP into the "Protocol Connection" box. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Internet play requires every player to forward TCP/UDP port 47624 and TCP/UDP range 2300-2400 (the standard DirectPlay ports); firewalls may need disabling. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Player count: stock multiplayer maps support 2-6 players; custom maps/scripts can be 1-6. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- The `PlayerCount` field in a multiplayer map definition accepts 1 to 6, and the script supports 1 to 6 player peds. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Each stock map ships in five versions, one per player count (i.e. 2, 3, 4, 5, 6 players); the host's Start button is only enabled when the number of joined players matches the selected map version. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Lobby elements: player list, ping beside each player (under 100 considered good), Reject (kick), Start, Cancel, Game Speed, chat Send box, Level, Game type, Frags/Points to win, Time Limit (minutes), Cops on/off. Joiners cannot change settings; they can only chat or leave. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- A "show player names" option toggles in-game name display. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Convention: the player with the best connection hosts. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- GTAMods describes setup as still hard for most users, especially behind routers and firewalls. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- Players behind CGNAT or without forwarded ports may need a VPN (gtamp FAQ, snippet). — [gtamp.com GTA2 multiplayer FAQ](https://gtamp.com/gta2/gta2-multiplayer-faq)

### Inferences
- The four protocols are almost certainly the standard DirectPlay service providers of the era (IPX, TCP/IP, modem, serial), as the task brief assumes, but no source I could read names all four explicitly.
- Requiring an exact player count per map version means there is no drop-in/late-join in the stock game: the lobby must fill to the map's count before Start.

### Gaps
- Exact names of the four connection options and any modem/serial specifics: official manual/readme not found; WikiGTA only says "four".
- Whether the original retail build exposed any host options beyond those listed (e.g. a separate "police" level): not found.

## Game modes: Frag (deathmatch), Points, Tag — exact rules

### Takeaway
Three modes share the same sandbox; only the win metric changes. Frag counts kills (suicide costs one), Points counts score with fixed per-kill bonuses by kill method (1,000 / 2,000 / 3,000) and can never decrease, and Tag is a timed "be the hunted" mode where the target is disarmed and the longest-time-as-target wins.

### Cited Findings
- Frag game: +1 frag per opponent killed; suicide (including being killed by cops) costs 1 frag. Win by having most frags when time expires or by reaching the frag limit first. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- GTAMods states frags cannot go negative. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer) (not strictly contradicting WikiGTA's -1 for suicide; together they imply a floor at 0, but neither says so outright)
- Points game: same play, winner decided by points; win by most points at time-out or reaching the points limit. Points cannot be lost. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Points per opponent kill by method: running over = 1,000; killing with a weapon = 2,000; killing with a vehicle bomb = 3,000. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Points also accrue from normal single-player-style play (mayhem), with kills being a bonus on top. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- The "Elvis has left the building!" bonus (killing a whole line of Elvis impersonators) is called very rewarding in Points mode; no value given. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Tag: the host starts as "it" (the target). Everyone else tries to kill the target. The target cannot use weapons or collect pick-ups, and any car the target drives slowly loses hit points. Whoever kills the target becomes the new target. If the target suicides, a new target is chosen at random. The player who was the target for the longest total time wins. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- gtamp's FAQ describes Tag consistently: the fugitive has no weapons and cannot collect them; the killer loses their weapons and becomes the fugitive (snippet). — [gtamp.com interactive FAQ](https://gtamp.com/GTA2/gta2faq.html)
- GTAMods frames "it" as a penalised state with the longest-"it" player winning at time-out. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- One low-quality search result listed GTA2 modes as "Deathmatch, Team Deathmatch, Tag and Race"; this contradicts every GTA2-specific source and should be disregarded for the stock game (team and race play exist only as custom-map scripting). — contradicted by [WikiGTA](https://en.wikigta.org/wiki/Multiplayer_(GTA2)) and [GTAMods](https://gtamods.com/wiki/Multiplayer)

### Inferences
- Tag's design levers worth copying: target is disarmed, target's vehicle decays (prevents hiding in one car forever), tag transfers on kill, random reassignment on suicide (removes the suicide-to-keep-it exploit), score is cumulative time not kills.
- Because Points never decrease and mayhem also scores, Points mode rewards staying alive and farming the city as well as hunting players; Frag mode punishes recklessness via the suicide penalty.

### Gaps
- Whether the single-player score multiplier (and its reset on death/arrest) applies in multiplayer Points games: not stated in any source read.
- Exact Elvis bonus value in multiplayer, and whether kill-frenzy tokens exist on multiplayer maps: not found.
- Whether Tag has a score/time target that ends the match early, or only the time limit: not stated.
- Whether a death caused by a non-player (cops, traffic, falling) counts identically to self-inflicted suicide in all cases: WikiGTA gives cops as the example only.

## Host settings

### Takeaway
The host sets map (which also fixes player count), mode, frag/points target, time limit in minutes, cops on/off and game speed; nothing else is exposed in the stock lobby.

### Cited Findings
- Host-settable fields: Level, Game type (frag/points/tag), Frags/Points to win, Time Limit (minutes), Cops toggle, Game Speed. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- With cops on, maximum wanted level in multiplayer is 1 on every map except Downtown District, where it is 4. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Game speed presets are slow/normal/fast, originally fixed at 20, 25 and 30 FPS (forum post, snippet). — [gtamp forum, vike's patch thread](https://gtamp.com/forum/viewtopic.php?p=1866)
- The community patch raised normal from 25 to 30 FPS and fast from 30 to 50 FPS (v11.2beta05). — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Patch v11.38 enlarged the score/frag limit field to allow higher targets. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- The Army did not work properly in unpatched multiplayer (tank roadblock AI targeted only the local player); fixed in v11.40. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)

### Inferences
- Game speed is literally simulation frame rate, so "faster" means more ticks per second for everyone, which also tightens the latency budget per tick.
- The wanted cap of 1 keeps police as a nuisance/hazard rather than a match-deciding force on small maps.

### Gaps
- Default and maximum values for frag limit, point limit and time limit: not found.
- Whether wanted cap is a host setting or baked into each map's script (the per-map difference suggests the script): unconfirmed.

## Official multiplayer maps and popular community maps

### Takeaway
Six stock maps: the three full single-player districts plus three small purpose-built arenas cut from Downtown geometry (Tiny Town, Hidden Surprise, Face Off). The small maps concentrate every weapon into a tiny area; Tiny Town is the smallest and the community's reference arena, spawning many remakes.

### Cited Findings
- The six maps: Downtown District, Residential District, Industrial District, Hidden Surprise, Face Off, Tiny Town. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Tiny Town: the smallest level; based on a small part of Funabashi (Downtown) but re-skinned with Industrial District tiles; contains every weapon type (pistol, dual pistol, S-Uzi, shotgun, flamethrower, electrogun, rocket launcher, grenades, molotovs, vehicle machine guns, vehicle mines, vehicle oil slicks) plus instant gang, armor, health and invulnerability power-ups. — [WikiGTA Tiny Town](https://en.wikigta.org/wiki/Tiny_Town)
- Face Off: based on Funabashi and Ukita (Downtown) with Residential tiles; described as the largest multiplayer map after the three districts. All players spawn at the same spot beside a single pistol (hence the name); advice is to skip the pistol scramble and run for a nearby machine gun. — [WikiGTA Face Off](https://en.wikigta.org/wiki/Face_Off)
- Face Off pickup counts (approximate; the page's table is ambiguous): pistol 3, dual pistol 4, S-Uzi 4, silenced S-Uzi 2, shotgun 4, flamethrower 1, electrogun 1, rocket launcher 2, grenades 3, molotov 1; vehicle mines, oil, machine guns and vehicle bomb 1 each; electro fingers, fast reload, health, armor, invulnerability, invisibility, instant gang 1 each. — [WikiGTA Face Off](https://en.wikigta.org/wiki/Face_Off)
- Hidden Surprise: based on Zarelli (north-east Downtown); roughly 22 weapon/car-weapon pickups and 6 power-ups; includes fast reload, double damage, armor, invisibility, instant gang; each item appears 2-3 times. — [WikiGTA Hidden Surprise](https://en.wikigta.org/wiki/Hidden_Surprise)
- A gtamp forum post argues from the PSX data that earlier builds had a differently laid-out Hidden Surprise and a larger Face Off (snippet; unverified). — [gtamp forum](https://gtamp.com/forum/viewtopic.php?p=13687)
- Community variants illustrate what players wanted changed: "Tiny Tiny Town Arena" (even smaller, instantly respawning 99-ammo pickups); "Face Off Revised" (invulnerability removed, invisibility swapped for a rocket launcher, free repair shop added). — [libertycity.net Tiny Tiny Town](https://libertycity.net/files/gta-2/143745-arena-tiny-tiny-town.html); [libertycity.net Face Off Revised](https://libertycity.net/files/gta-2/143402-face-off-rvis.html)
- Custom maps add modes the stock game lacks: racing, Cannonball-Run style, team deathmatch, and a Downtown co-op campaign. — [GTAMods Wiki](https://gtamods.com/wiki/Multiplayer); [gtamp forum co-op thread](https://gtamp.com/forum/viewtopic.php?t=1391)
- gtamp.com hosts the community's multiplayer map catalogue; Game Hunter auto-updates maps. — [gtamp.com maps](https://gtamp.com/maps); [Game Hunter GitHub](https://github.com/gtampdotcom/gh)
- A download site labels Capital City, "Map Pack by DaVe" and Military Base as popular custom maps (download-site label, not play data). — [libertycity.net GTA2 new maps](https://libertycity.net/files/gta-2/mods/new-maps/)

### Inferences
- The house rules that ban invulnerability and vehicle mines, plus the "Revised" map removing invulnerability, indicate these were considered the most unbalancing stock pickups.
- Small-map appeal is density: with max 6 players, a full district is mostly empty travel time, while Tiny Town guarantees constant contact.

### Gaps
- Map dimensions in blocks for the three arenas (all GTA2 maps are stored in a 256x256 grid, but the playable extents of the arenas were not given by any source read).
- Actual play-frequency ranking of maps: no data found; "Tiny Town is most popular" is community lore I could not source to statistics.
- Vehicle lists and spawn-point coordinates for stock maps: not found.

## How multiplayer differs from single player (spawns, pickups, HUD, world population)

### Takeaway
Multiplayer runs the same simulation as single player (traffic, pedestrians, cops, gang-zone features like Instant Gang) on a per-map script with missions removed; weapons come from perpetually respawning generators; each player has a distinct colour and arrow. Many HUD/respawn specifics are poorly documented.

### Cited Findings
- Each player is defined in the map script with a position, facing and a distinct outfit; outfits 5-11 are recommended because they give each player a distinct coloured arrow rather than the large single-player purple one. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Example spawn spacing from a 4-player tutorial script: (126.5, 54.5), (55.5, 203.5), (165.5, 100.5), (128.0, 207.5) in map-block coordinates, i.e. spread across a full 256-block map. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Weapons are placed mostly as GENERATORs so they keep reappearing throughout the match; mappers are told never to place a weapon directly on a player start (a weapon on a restart zone is fine), and to keep spawns within reasonable distance of a road and a weapon. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Respawn uses restart zones; a GTAForums thread says the game cycles through the list of restart zones on successive deaths (community observation, not documentation; snippet). — [GTAForums: character respawn zones](https://gtaforums.com/topic/895325-character-respawn-zones/)
- Newly spawned players are evidently vulnerable: "no spawn-kills" is a common house rule. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Ambient traffic exists in multiplayer and was a known weak point: the community patch scales the car limit with player count (16, 30, 42, 52, 60, 66 cars for 1-6 players) and randomises spawn order to stop some players being starved of cars. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Police are present if enabled (wanted cap 1; 4 on Downtown). — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Instant Gang (summons gang followers), Invulnerability, Invisibility, Electro Fingers, Fast Reload, Double Damage, Armor and Health power-ups all appear on stock multiplayer maps. — [WikiGTA Face Off](https://en.wikigta.org/wiki/Face_Off); [WikiGTA Hidden Surprise](https://en.wikigta.org/wiki/Hidden_Surprise)
- In-game chat exists (opened with F10 per the house rule about announcing weapon pickups); players typing are defenceless, hence the "no type-kills" rule. The patch made chat lowercase and coloured to match the sender's player colour. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2)); [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- F8 is disabled in multiplayer by the patch. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- A player punched during their spawn by a higher-numbered player could lose control of their ped (bug fixed in v11.41), confirming melee and a spawn sequence exist. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Power-ups like invulnerability and invisibility are said to slow a level's pace and should be used sparingly by mappers. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))

### Inferences
- Multiplayer content is entirely script-driven: there is no separate "multiplayer ruleset" for world population; a map author decides traffic, gangs, generators and vehicles in the .scr, which is why custom modes (race, co-op, team) are possible.
- Weapons are almost certainly lost on death as in single player (and explicitly on becoming "it" in Tag), but I found no source stating this for Frag/Points.

### Gaps
- Respawn delay length, any spawn protection, and whether weapons/armor are kept on death: not documented in sources read.
- Generator respawn timers on stock maps (the GENERATOR command takes min/max delay parameters, but stock values were not found).
- Kill-feed wording, scoreboard layout, and whether off-screen arrows point to other players in the stock game: not confirmed. A modern fan clone's README mentions arrows to other players, which is not evidence for the original.
- Whether gang respect, phones/missions or kill frenzies function on the three district multiplayer maps: not found (missions are presumably stripped).

## Tactics and meta

### Takeaway
Documented meta knowledge is thin in readable sources; what exists is encoded in house rules and scoring. Vehicle bombs are the highest-value kill, running people over the lowest; invulnerability and vehicle mines are the most-banned items; teaming, spawn-killing, type-killing and kamikaze kills are the recognised degenerate behaviours.

### Cited Findings
- Scoring ranks kill methods: roadkill 1,000 < weapon 2,000 < vehicle bomb 3,000. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- Common optional rule sets agreed before a match: no rules; no attacking unarmed players (armed players announce via chat); no spawn-kills; no suicide-kills (trading your life for a kill); no type-kills; no team kills; no teaming; banned items such as vehicle mines or invulnerability; general fair play. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))
- On Face Off, the shared spawn makes the opening a scramble; the recommended opener is to ignore the lone pistol and take the nearby S-Uzi or silenced S-Uzi. — [WikiGTA Face Off](https://en.wikigta.org/wiki/Face_Off)
- Community map edits swap invisibility for an extra rocket launcher and add a free repair shop next to the vehicle machine-gun pickup, suggesting rockets and armed cars are valued and car attrition matters. — [libertycity.net Face Off Revised](https://libertycity.net/files/gta-2/143402-face-off-rvis.html)
- The Tag target's car slowly loses health, a built-in anti-camping measure. — [WikiGTA Multiplayer (GTA2)](https://en.wikigta.org/wiki/Multiplayer_(GTA2))

### Inferences
- The existence of a "no suicide-kills" rule alongside a -1 frag suicide penalty implies kamikaze trades (e.g. point-blank rockets, car bombs) are net-neutral or positive often enough to be annoying.
- "No attacking unarmed players" implies the gap between armed and freshly respawned players is large, i.e. pickup control drives the match.

### Gaps
- No readable source ranked weapons (rocket launcher vs flamethrower vs electrogun), described tank availability on stock maps, or documented oil/mine tactics in detail. The gtamp forum would be the place; it was inaccessible. Treat any specific "dominant weapon" claim as unsourced.

## Netcode

### Takeaway
GTA2 uses peer-to-peer DirectPlay with a deterministic, input-only lockstep: each tick only keypresses plus a tick message are exchanged and every machine must have everyone's input before simulating the next frame. This gives exact sync when it works, but the whole game slows to the worst connection and any divergence is an unrecoverable desync.

### Cited Findings
- Sync uses a tick system like GTA1's: only player key inputs and a tick message are sent to advance one frame, so the engine must be deterministic. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- The game "just sends the keys pressed" and has to wait for every key before moving to the next frame or it would desync (forum post, snippet). — [gtamp forum](https://gtamp.com/forum/viewtopic.php?p=10467)
- The network code delays the game until everyone has received all packets; the frame rate cannot exceed what network latency allows; the code was designed for LANs (FAQ, snippet). — [gtamp.com GTA2 multiplayer FAQ](https://gtamp.com/gta2/gta2-multiplayer-faq)
- Playability threshold: packet round trip under roughly 100-120 ms; the game can skip frames under high latency; with more players the effective latency is roughly the sum of pings; broadband is fine for up to about three players, LAN handles six. — [GTAMods Wiki: Multiplayer](https://gtamods.com/wiki/Multiplayer)
- A fan guide reports the game locked at 30 FPS with speed tied to frame rate, losing roughly 1 FPS per additional player (about 26-27 FPS with three), so the game visibly slows as players are added. — [GTA 2 smooth multiplayer guide](https://sites.google.com/view/gamefixweb/projects/gta-2-smooth-multiplayer) (single anecdotal source)
- Desyncs cannot be eliminated, only reduced: never alt-tab or alt-enter mid-game; all players must run the same GTA2 version with identical files; heavy packet loss causes some desyncs; more players means more chance someone desyncs; once desynced you must quit, there is no resync (FAQ, snippet). — [gtamp.com GTA2 multiplayer FAQ](https://gtamp.com/gta2/gta2-multiplayer-faq)
- The patch forced DirectPlay to TCP instead of UDP to stop packet loss/out-of-order delivery, which resolved most sync issues; remaining desync sources were specific script commands (SET_ALL_CONTROLS_STATUS, SET_ENTER_CONTROL_STATUS, WARP_FROM_CAR_TO_POINT, ROAD_BLOCK_TANK_MAN, SYNC_BLOCK_MAN) and some simulated vehicles, several later fixed in v11.40. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Other desync causes fixed by the patch: buses misbehaving when more than 390 map definition files were installed; inconsistent replay recording settings (replays are now always recorded "to help with desync"). — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Replays are input recordings (.rep) that can be replayed for a multiplayer session via command line, consistent with a deterministic simulation. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- A gtamp poster suggested client/server instead of DirectPlay peer-to-peer as a possible improvement (snippet), confirming the stock topology is P2P. — [gtamp forum](https://gtamp.com/forum/viewtopic.php?p=10467)

### Inferences
- "Lockstep" is not a word the sources use; it is the accurate technical label for the wait-for-all-inputs behaviour they describe.
- Design lesson: input-only lockstep makes bandwidth trivial and replays free, but demands bit-identical data files, a fixed tick rate, no local-only state leaking into the sim (the patch's fixes for commands that referenced "the local player" are exactly this class of bug), and it scales latency with player count.

### Gaps
- What happens in-game when a player drops or times out (does the match continue, does a ped vanish, how long is the stall): not found.
- Any configurable input delay/buffer in frames: not found.
- Exact per-tick packet format and tick-to-frame ratio: not found (the gtamp reverse-engineering thread likely covers it; inaccessible).

## Community: Game Hunter, gtamp.com, patches, freeware release, tools, activity today

### Takeaway
The scene centres on gtamp.com and its GTA2 Game Hunter lobby (chat plus server list wrapped around the stock DirectPlay multiplayer), with vike's unofficial v11.44 patch (final release 2013-09-07) as the de facto standard build. Game Hunter was still receiving updates in mid-2025; I found no reliable current player counts or evidence of formal leagues.

### Cited Findings
- GTA2 Game Hunter (GH) was first released 24 January 2005 by Sektor; shows online players (with nationality), hosted games and a chat box; hosts can password-protect games; same port requirements as normal play. — [WikiGTA GTA2 Game Hunter](https://en.wikigta.org/wiki/GTA2_Game_Hunter)
- GH adds a central chat lobby and server list, writes game settings to the registry, updates maps, verifies everyone has the same files, and launches GTA2; it is written in VB6 and its source is public. — [Game Hunter GitHub](https://github.com/gtampdotcom/gh)
- GH is described elsewhere as a mix of IRC chat client and master server (snippet). — [GTA Wiki: GTA2 Game Hunter](https://gta.fandom.com/wiki/GTA2_Game_Hunter)
- Latest GH version seen: v1.5993 dated 2025-06-24 (default sound alerts; option to disable UPnP) (forum, snippet). — [gtamp forum GH thread](https://gtamp.com/forum/viewtopic.php?p=13679)
- The patch added -c (auto-create) and -j (auto-join) command-line switches so a lobby tool can launch straight into a network game, and v11.2 was released to pair with GH 1.5. — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- vike's patch timeline: 11.0 (registry moved to per-user, 100-map limit removed, lobby crash fixes), 11.2 (TCP forced, speeds raised, lobby/ping fixes, chat limit removed), 11.3 betas (custom text/GCI per map, car "ped" limit 15 to 127, density 500 to 400), 11.38 (windowed mode, PlayerCount line optional so one map definition allows any player count), 11.39 (multiple instances on one PC), 11.40 (Army and control-command desync fixes), 11.41 (traffic scaling, replay fixes), 11.42 (chat cosmetics), 11.43 (Windows 8), 11.44 on 2013-09-07 (stunt-bonus fix in fast mode, script peek/poke and sin/cos helpers for modders). — [v11.44 changelog mirror](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)
- Multiplayer maps are defined by a plain-text .mmp file (map .gmp, style .sty, compiled script .scr, description, player count) placed in the data folder; scripts are written in GTA2's mission script language and compiled. — [WikiGTA Creating multiplayer levels](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))
- Other community projects: gta2gamer (older matchmaking tool), GTADS (unfinished, aimed at avoiding port forwarding), and TWO:MP (two-mp.com), a newer GTA2 multiplayer service with accounts and a server browser that showed a 64-slot counter and zero players when read. — [GTAMods Wiki](https://gtamods.com/wiki/Multiplayer); [two-mp.com](https://two-mp.com/)
- An open reimplementation effort (reG2) has a pull request covering server recordings, rejoins and kill cam for network games (title only seen). — [reG2 PR #34](https://github.com/reG2-project/reG2/pull/34)
- Activity signals are weak: a Steam group "GTA 2 Multiplayer" (founded 2009) showed 7 members; no tournament or league pages surfaced in search. — [Steam group](https://steamcommunity.com/groups/gta2multiplayer)

### Inferences
- GH solves discovery and file-consistency (critical for lockstep) but does not change the netcode, so the 6-player cap and latency behaviour are unchanged for the mainstream community.
- Continued GH releases through 2025 imply at least a small persistent player base, most likely tens of regulars at peak rather than hundreds; this is a guess, not a measured figure.

### Gaps
- Typical concurrent players in GH as of 2026: no source found; needs a live look at the GH lobby or gtamp forum.
- Rockstar's freeware release of GTA2 (commonly dated to 2004 under "Rockstar Classics") and its later withdrawal: I could not read a source confirming date or details in this session, so it is unsourced here.
- Tournaments/leagues: none found; absence in search is not proof none exist on the gtamp forum or Discord.
- Map editor names and versions (community editors exist, plus DMA's official editor and script compiler): not confirmed from a readable source this session.
- Whether TWO:MP is a mod of the original executable or a reimplementation, and its real player cap: the page does not say.
