# GTA2 dissected: every system, every number

GTA2 (DMA Design, 1999) is one compact sandbox loop repeated across three separately loaded city maps: earn a money target ($1M, $3M, $5M) by any mix of crime, gang jobs and side bonuses, while a three-gang respect triangle, a six-level wanted system and a risk-bearing score multiplier push back. Underneath sits a clean data model that is the most reusable part of the game: a 256 x 256 x 8 grid of textured cubes, rectangular zones that drive population, rotated 2D sprites with palette remaps, a 30-cycles-per-second simulation, and a per-level script that owns everything that moves. Multiplayer is that same simulation with missions stripped out, run for 2-6 players over peer-to-peer DirectPlay using input-only lockstep, which gives perfect sync and free replays but slows to the worst connection and cannot recover from a desync. The stock game offers three modes (Frag, Points, Tag) on six maps, with police capped at one wanted level on every map except Downtown. The evidence base is uneven: gang, mission, weapon, shop and wanted rules are well documented for the shipped game, but many exact constants (camera heights, blast radii, walk speed, per-kill score, respawn delay) are not public in any source the research could read, and the most number-rich source is DMA's 1998 design document, which describes intent rather than the shipped build. This report therefore tags every figure by its standing, and closes with the items that need checking in the running game or on the sites that blocked automated reading.

## How to read the evidence labels

Four kinds of claim appear below and they are not interchangeable. Unlabelled statements describe the **shipped game** as documented by fan wikis, modder tutorials, the scripting reference or the Dreamcast manual. Figures marked **design spec** come from DMA's internal "GTA2 Game Design" document dated 1 September 1998 ([design document](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)); it is a primary source full of exact numbers, but it predates release and demonstrably differs from the final game in places (it planned about fifty vehicles where 69 shipped, different shop prices, hearses, six-man SWAT crews with machine guns). Statements marked **snippet only** rest on search-result excerpts of pages that refused direct reading (StrategyWiki, gtamp.com, GTA Fandom, Grand Theft Wiki, NamuWiki), so they carry lower confidence. Anything described as **unknown** was looked for and not found. Arithmetic that this report derives from sourced figures is called out as derived.

One conflict runs through the whole reference and is worth settling up front. The shipped-game wiki describes the player as having **10 health points shown as five hearts**, with a pistol round doing 1/2 a point ([gta.wiki weapons](https://gta.wiki/wiki/Weapons_in_GTA_2), [gta.wiki power-ups](https://gta.wiki/w/Invulnerability)). The design spec instead uses a **100-point scale** with 20 per bullet ([design document p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)), and the script engine exposes NPC health on a 0-255 scale ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). These are three different scales, not three measurements of one thing; the tables below keep them apart.

## Three districts, seven gangs and a money target that gates everything

### Anywhere City is three self-contained maps with rising stakes

The game is set in a retro-futuristic metropolis called Anywhere City with a deliberately vague date; sources imply anything from 1999 to 2013, and civilian cars are restyled 1960s models ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2), [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)). The protagonist is Claude Speed on PC, PlayStation and Dreamcast. The city is split into **three districts played strictly in order: Downtown, Residential, Industrial**, each a separate map with its own tile set, three gangs, one neutral save church and a higher police ceiling than the last ([gta.wiki GTA 2](https://gta.wiki/w/GTA_2)).

| District | Named neighbourhoods | Gangs | Money target | Max wanted level (PC) | Notable landmarks |
|---|---|---|---|---|---|
| Downtown | 11: Altamount, Avalon, Flotsam, Fruitbat, Funabashi, Omnitron, Shiroto, Sunnyside, Ukita, University, Zarelli | Zaibatsu, Loonies, Yakuza | $1,000,000 | 4 (SWAT) | Avalon church and cemetery, Sunnyside asylum, Funabashi casino, Zaibatsu HQ in Omnitron, J-Lab |
| Residential | 15: Arbo, Belmont, Cayman, Dominatrix, Guntersville, Largo, Mobile RV Park, Morton, Redemption, Stromberg, Tabasco, The Village, Wormley, Xanadu, Xenoton | Zaibatsu, Scientists (SRS), Rednecks | $3,000,000 | 5 (Special Agents); 6 on PS1 | Alma Mater prison, Camp Banks army base, Central Cop HQ, Disgracelands, The Mall, H2000 hydro plant, Wang Cars |
| Industrial | 15: Azeri Heights, Bayano, Escobar, Gonad, Krimea, Lattero, Lubyanka, Mad Island, Maharishi, Narayana, Petula, Pravda, Sennora, Tabernacle, Tedium | Zaibatsu, Russian Mafia, Hare Krishna | $5,000,000 | 6 (Army) | Docks, cranes, power plant, Vedic Temple, Russian HQ, two cop stations, Mad Island |

Neighbourhood lists, landmarks and caps come from the district pages ([Downtown](https://gta.wiki/w/Downtown_District), [Residential](https://gta.wiki/w/Residential_District), [Industrial](https://gta.wiki/w/Industrial_District)). Downtown mixes casinos, hotels and a university with a tangle of alleys that help or hinder escapes; Residential adds a prison, trailer park and research labs; Industrial is mostly factories and docks. Mad Island hosts an unnamed, always-hostile fourth gang with respect switched off, and is absent on PlayStation. Which gang owns which neighbourhood is mostly unknown beyond Omnitron and The Village (Zaibatsu) and Avalon (neutral).

### Seven gangs form a directed rivalry loop

Seven gangs exist, three per district, with the Zaibatsu Corporation present in all three under a different boss each time. Each gang has a colour, emblem, signature car, radio station and a boss who issues jobs by phone ([gta.wiki gangs](https://gta.wiki/w/Gangs_in_GTA_2)).

| Gang | District | Colour and emblem | Gang car | Boss | Radio | Weapon tiers (basic / angry / hate) |
|---|---|---|---|---|---|---|
| Zaibatsu | All three | Black/grey, yellow Z | Z-Type | Trey Welsh (DT), Red Valdez (Res), Uno Carb (Ind) | Futuro FM | DT: Pistol x3. Res: Pistol / Dual Pistol / Machine Gun. Ind: Pistol / Silenced MG / Rocket Launcher |
| Loonies | Downtown | Light green, winking smiley | Dementia | Elmo | Lithium FM | Pistol / Pistol / Pistol |
| Yakuza | Downtown | Deep blue, yen sign | Miara | Johnny Zoo | Funami FM | Pistol / Pistol / Pistol |
| Scientists (SRS) | Residential | Pale gold, shield | Meteor | Dr. LaBrat | Osmosis Radio | Pistol / Machine Gun / Flamethrower |
| Rednecks | Residential | Light blue, Confederate flag | Pickup | Billy Bob Bean | Rebel Radio | Pistol / Machine Gun / Molotov |
| Russian Mafia | Industrial | Red, red star | Bulwark | Jerkov | KGBH | Pistol / Shotgun / Machine Gun |
| Hare Krishna | Industrial | Orange, flower | Karma Bus | Sunbeam | Heavenly Radio | Pistol / Molotov / Flamethrower |

The weapon tiers are taken from the original district scripts ([Project Cerbera gangs](https://projectcerbera.com/gta/2/tutorials/gangs)); the gang wiki page summarises the same gangs without the pistol base tier, so the script table is the better source. The Mad Island gang uses Pistol / Shotgun / Machine Gun. The Meteor is the fastest gang car, the Z-Type second, the Bulwark the most durable.

Each gang is neutral towards one of the other two in its district and at war with the third ([gta.wiki gangs](https://gta.wiki/w/Gangs_in_GTA_2)). In script terms the rivalry is a **directed table**: a line says gang A's respect for the player rises by N when the player kills a member of gang B, and the reverse needs its own line ([Project Cerbera gangs](https://projectcerbera.com/gta/2/tutorials/gangs)). In a three-gang district this produces a rock-paper-scissors loop in which helping any gang costs standing with exactly one other. The actual who-hates-whom pairs were not on any readable page and are listed under open questions. In play, a blue information phone in each territory tells the player whom that gang hates ([gta.wiki GTA 2](https://gta.wiki/w/GTA_2)).

### Respect is a signed meter that gates jobs and arms the streets

The HUD shows one respect meter per gang in the current district, all starting neutral ([gta.wiki Respect](https://gta.wiki/w/Respect)). Respect rises when the player completes that gang's job or kills members of the gang it is at war with; it falls when the player fails its job, kills its members or destroys its major assets, and **kills with explosives drop it noticeably faster**. A Respect pickup raises standing with all three gangs, and the MADEMAN cheat maxes all meters ([gta.wiki Cheats](https://gta.wiki/w/Cheats_in_GTA_2)).

The script layer gives the only numbers. Respect is tested on a **-100 to +100 scale**, single changes are small steps of **-5 to +5**, and phone missions gate on respect levels **0 to 5** ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). Each main gang's per-kill step is set to 1, and setting it to 0 disables the system for that gang ([Project Cerbera gangs](https://projectcerbera.com/gta/2/tutorials/gangs)). How those scales map onto visible bar segments, and the exact positions that open yellow and red phones, are unknown; sources say only "some respect" and "maximum respect".

Positive respect has two payoffs: the gang offers work, and its members defend the player against police and against pistol-armed attackers ([gta.wiki Respect](https://gta.wiki/w/Respect), [WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))). Negative respect makes members open fire inside their turf, with the weapon tier escalating: basic at one or two bars negative, angry after many kills, hate when the bar flashes at the negative extreme. Gang members walk and drive only inside their own zone, and gang cars spawn only there. Downtown is deliberately forgiving because every tier is a pistol; the same system turns lethal later purely through the weapon table.

### Twenty-one phone jobs per district, none of them mandatory

Jobs are taken by answering ringing payphones in gang turf. Each gang offers **7 jobs per district**, colour-coded green (easy), yellow (needs some respect) and red (needs maximum respect), with a listing that implies a 2 / 3 / 2 split per gang ([gta.wiki Missions](https://gta.wiki/w/Missions_in_GTA_2)). The game has **67 missions in total**: Downtown 23 (a church tutorial, 21 gang jobs and a final job), Residential 22 and Industrial 22.

| District | Green payout | Yellow payout | Red payout | Sum of all 21 base payouts (derived) | Target |
|---|---|---|---|---|---|
| Downtown | $20,000 | $40,000 | $60,000 | $840,000 | $1,000,000 |
| Residential | $30,000 | $50,000 | $70,000 | $1,050,000 | $3,000,000 |
| Industrial | $40,000 | $60,000 | $80,000 | $1,260,000 | $5,000,000 |

The derived column shows the design intent: base payouts alone never reach the target, and the gap widens each district, so the multiplier and side bonuses carry the difference. Rewards are money, respect and a multiplier increase, and some jobs open new areas, vehicles or weapons ([gta.wiki GTA 2](https://gta.wiki/w/GTA_2)). Mission titles reveal the type mix: vehicle theft and delivery ("SWAT Van Swipe!", "I'd Like A Tank Please, Bob!"), assassination ("Get ZitZaki!"), sabotage of rival assets ("Destroy J-Lab!", "Power Station!"), robberies, kill quotas ("Taxi Drivers Must Die!"), cop-targeting ("Cop Car Crush!"), tailing, rescue and escort, and gang-war set pieces. Taxi fares and truck jobs exist as side activities ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)).

Because working for one gang lowers standing with its rival, finishing all 21 jobs requires repeatedly rebuilding respect by killing the third gang's enemies. The reward for managing it is the **Final Job**, which starts automatically once all 21 are done: a narrator warns that all three bosses are coming, each arrives in his gang car with a heavy weapon (S-Uzi, flamethrower, molotovs or rocket launcher depending on the boss), they may attack each other, and all three must die. It has no title card and no completion screen; it pays **+1 multiplier** and then prompts a return to the church if the money target is met ([Final Job Downtown](https://gta.wiki/w/The_Final_Job!_(Downtown_District)), [Residential](https://gta.wiki/w/The_Final_Job!_(Residential_District)), [Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District))). Whether a failed job can be retried is unknown.

### Money is score, and the multiplier is what the player really risks

Reaching the district's money target and returning to the church moves the player on; after Industrial the city falls into chaos and the player leaves for good. Points come from every car jacked, collision, kill and crime, **all scaled by the bonus multiplier**, which starts at x1, rises with completed missions, with each Final Job and with Multiplier +1 pickups (found in districts 2 and 3, snippet only), and caps at **99** in script ([Dreamcast manual](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt), [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting), [StrategyWiki gameplay](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Gameplay)). The script has a score command that applies the multiplier and a separate one that does not. The exact per-mission multiplier rule is unknown.

| Event | Respawn point | Weapons, armour, power-ups | Multiplier | Wanted level | Other |
|---|---|---|---|---|---|
| Wasted (health reaches zero) | Nearest hospital, full health | All lost (a Get Outta Jail Free card is kept, snippet only) | Kept, per the manual | Not stated | Costs a life (inferred; no source states it outright) |
| Busted (arrested) | Nearest police station | All lost | Halved per the manual (rounded down, snippet only); "one multiplier" per gta.wiki and the design spec | Reset to zero | Score, lives and respect unchanged (design spec); a Get Outta Jail Free card is consumed to avoid the penalties |

The table draws on the Dreamcast manual, [gta.wiki power-ups](https://gta.wiki/w/Invulnerability), the [design document pp.41-42](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf) and the StrategyWiki snippet. Wikipedia says both death and arrest affect the multiplier, which conflicts with the manual; treat a multiplier loss on death as unconfirmed. The asymmetry is the design point: death costs a life and the arsenal, arrest costs the arsenal and half the multiplier, so arrest is the worse outcome for a score run and the jail card is multiplier insurance. The Dreamcast manual says the player **starts with five lives**; the PC count was not verified. Lives cap at 99, and extra lives come mainly from side content. What happens at zero lives is unknown.

### One church per district sells saves at $50,000

There is exactly one save point per district, a church with a flickering neon "Jesus Saves" sign. The player walks into a marked doorway and pays a **$50,000 donation per save**, which is 5 percent of the Downtown target; without the money the player is turned away ([gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)). The church is also where a new game and every loaded save begin, and where the player moves to the next district. It sits in Avalon (Downtown), between Morton and Wormley (Residential) and in Tedium (Industrial). Three cues help find it: organ music nearby, the neon sign, and the roof antenna of any TV Van, which always points at the church. Roughly two or three missions pay for one save. Whether saving is blocked mid-mission or while wanted is unknown. The Game Boy Color version uses passwords instead.

### Side content feeds lives, money and multiplier

Each district has **20 Kill Frenzies** (60 in total) and **50 GTA2 tokens** (25 on PS1); Residential adds the Wang Cars hunt ([gta.wiki Kill Frenzies](https://gta.wiki/w/Kill_Frenzies_in_GTA_2), [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)). A frenzy starts from a green skull pickup on foot or by entering a specific parked vehicle, grants an infinite-ammo weapon for the duration and restores the player's real ammo afterwards. Objectives take the form "N targets in T seconds", where targets are pedestrians, vehicles, cops or cop cars and T is 60, 90, 120 or 180 seconds; an on-screen timer and kill counter run throughout ([WikiGTA frenzy scripting](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))).

| District | Typical tuning | Examples |
|---|---|---|
| Downtown | Hand-tuned and varied, from single-digit targets to 70 or more | Silenced S-Uzi 25 kills/60 s; Tank 20 vehicles/60 s; Rocket Launcher 10 vehicles/60 s; Fire Truck knock down 20 people/60 s; S-Uzi 70 kills/120 s; Flamethrower 60 kills/120 s; Molotovs 5 kills/60 s; Silenced S-Uzi 5 cops/60 s; Taxi run over 50 pedestrians/180 s |
| Residential | Mostly a flat 20 in 60 s, heavy on ElectroGun and cop targets | Furore GT vehicle gun 100 kills/120 s and 75 kills/90 s; tank and mine frenzies at 120 s |
| Industrial | Quotas of 30-60 in 60-120 s | Land Roamer, Jagular XK (mines) and Jefferson vehicle frenzies |

The frenzy reward is an extra life per the wiki's general page, but at script level each frenzy can pay score, lives or multiplier; documented script examples include 20 molotov kills in 60 s for 5,000, 20 flamethrower kills in 60 s for $10,000 and 10 cop cars in a tank in 120 s for one life ([gta.wiki Kill Frenzy](https://gta.wiki/w/Kill_Frenzy), [Project Cerbera frenzies](https://projectcerbera.com/gta/2/tutorials/frenzies)). Completing a frenzy also clears the wanted level. Streak announcements fire at 30/60/90/120/150 people down, or in a second message set at 15/30/45/60/75, awarding x2 through x6 ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)).

Wang Cars, in Arbo, asks the player to find eight hidden GT-A1 sports cars; entering one teleports the player back to the showroom. The dedicated page lists the completion reward as a Tank, an Armed Land Roamer, a flamethrower Fire Truck, four Furore GTs with fitted weapons and a Special Agent Car, while the main article says "three special vehicles"; the detailed page is itself flagged unverified ([gta.wiki Wang Cars](https://gta.wiki/w/Wang_Cars)). It is absent on PS1. On PC, finishing districts unlocks arcade bonus stages; gta.wiki describes two types with three arenas each (destroy ice-cream vans; a time attack in which kills add time), while WikiGTA counts nine stages lettered A to I ([gta.wiki GTA 2](https://gta.wiki/w/GTA_2), [WikiGTA terminology](https://en.wikigta.org/wiki/Modding_terminology_(GTA2))). What the tokens award is unknown.

Named score bonuses reward specific feats ([WikiGTA Bonuses](https://en.wikigta.org/wiki/Bonuses_(GTA2)), [WikiGTA wanted level](https://en.wikigta.org/wiki/Wanted_level)).

| Bonus | Condition | Award |
|---|---|---|
| Insane Stunt Bonus | Big vehicle jump | About $1,000 |
| Back to Front | Reverse for a minute at wanted level 4+ | $1,000 |
| Cop Killa | Destroy 20 cop cars | $5,000 |
| Accuracy Bonus | 25 consecutive pedestrian hits with bullets or rockets; a miss or wall hit resets, a car hit does not | $5,000 |
| Medical Emergency | Quickly destroy a cop car, a Medicar and a fire truck | $10,000 |
| Elvis Has Left the Building | Quickly kill a line of six Elvis impersonators | About $32,000 (design spec: 10,000) |
| Wipe Out | Destroy one of every street vehicle model in the district | $50,000 |
| Grand Theft Auto | Steal one of every street model (19 Downtown, 23 Residential, 21 Industrial) | $50,000 |
| Expeditious Execution | Quickly kill 20 pedestrians | $100,000 |
| Survival pay | Each second evading police at wanted level 4+ | $1 |
| Genocide | Kill 1,000 pedestrians | Unknown |

PC cheats are typed as the player name after first entering GOURANGA and confirm the system's knobs: MUCHCASH ($500,000), IAMDAVEJ ($10,000,000), GODOFGTA (all weapons), LOSEFEDS (no police), RSJABBER (invincibility), SEGARULZ (x10 multiplier), CUTIE1 (99 lives), JAILBAIT (unlimited jail cards) and ARSESTAR (keep weapons after death) ([gta.wiki Cheats](https://gta.wiki/w/Cheats_in_GTA_2)).

## Sixty-nine vehicles share one handling table and one damage rule

### The roster sorts into mass, durability and reward tiers

The shipped game has **69 vehicles plus 10 wreck models**: 10 sports cars, 19 standard cars, 12 trucks and vans, 7 public-service units (bus, two taxis, four train car types), 9 government and emergency vehicles, 7 gang cars, 3 trailers and 2 miscellaneous ([gta.wiki Vehicles](https://gta.wiki/w/Vehicles_in_GTA_2)). Colour variety comes from 37 palette remaps rather than extra art. The table below combines a player FAQ's seat counts, spawn districts and crusher rewards with script model codes ([Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html), [Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)). The crusher rewards could not be cross-checked against a second source.

| Vehicle (script code) | Seats | Where | Crusher reward and notes |
|---|---|---|---|
| A-Type (RTYPE) | 5 | Parked only, Downtown | Fast Reload |
| Aniston BD4 (AMDB4) | 4 | Downtown | Get Outta Jail Free |
| Arachnid (SPIDER) | 4 | Res, Ind | Shotgun (Res), machine gun (Ind); light |
| Armed Land Roamer (GUNJEEP) | 4 | Army chase, Wang Cars | Machine gun; turret gun with 20 ammo units |
| B-Type (STYPE) | 6 | All | Invulnerability (DT), Invisibility (Res, Ind) |
| Beamer (BMW) | 4 | Downtown | Flamethrower |
| Benson (MERC) | 4 | Residential | ElectroFingers |
| Big Bug (SAMPLE) | 4 | All | Machine gun (DT), Armor (Res, Ind) |
| Box Truck (BOXTRUCK) | 11 | Industrial | Too heavy; survives 1 rocket |
| Bug (BUG) | 4 | DT, Res | Machine gun |
| Bulwark (BUICK) | 5 | Russian turf | Shotgun; survives 1 rocket |
| Bus (BUS) | 31 | All, near bus stops | Too heavy |
| Cop Car (COPCAR) | 5 | All | Cop Bribe; among the fastest cars |
| Dementia (ISETTA) | 2 | Loonies turf | Invisibility |
| Dementia Limousine (ISETLIMO) | 10 | One mission | Too heavy |
| Eddy (EDSEL) | 4 | Res, Ind | Machine gun; survives 1 rocket |
| Fire Truck (FIRETRUK) | 2 | All, after large fires | Too heavy; water cannon, rarely a flamethrower |
| Furore GT (ZCX5) | 2 | Residential | Fast Reload |
| G4 Bank Van (BANKVAN) | 10 | All | Too heavy; survives 2 rockets |
| Garbage Truck (GTRUCK) | 10 | Industrial | Too heavy |
| GT-A1 (GT24640) | 4 | Multiplayer, Wang Cars | None |
| Hachura (STRIPETB) | 4 | Residential | Rocket Launcher |
| Hot Dog Van (HOTDOG) | 3 | Res, Ind | Too heavy |
| Ice-Cream Van (ICECREAM) | 3 | Downtown | Too heavy; jingle horn |
| Jagular XK (XK120) | 2 | Industrial | ElectroGun |
| Jefferson (JEFFREY) | 2 | Industrial | Get Outta Jail Free |
| Karma Bus (KRSNABUS) | 31 | Krishna turf | Too heavy |
| Land Roamer (JEEP) | 3 | Army chase | Invulnerability |
| Maurice (MORRIS) | 4 | Res, Ind | Machine gun (Res), Health (Ind) |
| Medicar (MEDICAR) | 5 | All, after many deaths | Too heavy |
| Meteor (STRATOS, STRATOSB) | 2 | Scientist turf | Invulnerability; gang version has turbo |
| Miara (MIURA) | 2 | Yakuza turf | Rocket Launcher |
| Michelli Roadster (T2000GT) | 2 | Downtown | Machine gun |
| Minx (DART) | 2 | DT, Ind | ElectroFingers (DT), Flamethrower (Ind) |
| Morton (MORGAN) | 2 | Residential | Get Outta Jail Free |
| Pacifier (APC) | 13 | Army chase | Too heavy; survives 1 rocket |
| Panto (FIAT) | 4 | Res, Ind | Grenades; one of the slowest |
| Pickup (PICKUP) | 2 | Redneck turf | Health |
| Romero (ALFA) | 4 | DT, Ind | Armor (DT), Molotovs (Ind) |
| Rumbler (WBTWIN) | 2 | Industrial | Fast Reload |
| Schmidt (MESSER) | 2 | DT, Res | Health (DT), machine gun (Res) |
| Shark (GRAHAM) | 5 | DT, Ind | Molotovs (DT), Rocket Launcher (Ind) |
| Special Agent Car (EDSELFBI) | 4 | Wanted level 5, Wang Cars | Respect; survives 1 rocket |
| Sports Limousine (LIMO2) | 10 | Industrial | Too heavy; survives 1 rocket |
| Spritzer (SPRITE) | 2 | Residential | Molotovs |
| Stinger (STINGRAY) | 2 | Industrial | ElectroFingers |
| Stretch Limousine (LIMO) | 10 | Residential | Too heavy; survives 1 rocket |
| SWAT Van (SWATVAN) | 21 | Wanted level 4 | Too heavy; survives 1 rocket |
| T-Rex (TBIRD) | 4 | Residential | ElectroGun |
| Tank (TANK) | 4 | Level 6 roadblocks, frenzies, Wang Cars | Too heavy; destroyed by the 4th rocket; 20 cannon rounds |
| Taxi (TAXI) | 6 | Downtown | Double Damage; earns fares |
| Taxi Xpress (STYPECAB) | 6 | Res, Ind | Double Damage; faster than Taxi |
| Tow Truck (TOWTRUCK) | n/a | Multiplayer only | No towing function |
| Train (four car types) | 32 | Stations | Cannot be jacked; can be ridden |
| Trance-AM (TRANCEAM) | 4 | Residential | Flamethrower |
| Truck Cab (TRUKCAB1), Truck Cab SX (TRUKCAB2) | 3 | DT/Ind and Res | Too heavy; couples to Tanker, Container, Transporter |
| TV Van (TVVAN) | 10 | All | Too heavy; antenna points at the church |
| U-Jerk Truck (VESPA) | 2 | All | Machine gun |
| Van (VAN) | 10 | All | Too heavy |
| Wellard (ALLARD) | 2 | Downtown | Respect |
| Z-Type (VTYPE) | 4 | Zaibatsu turf | Silenced machine gun |

Three practical tiers fall out of the table. Seat counts look like internal capacity values and sort into 2 (sports), 4-6 (saloons), 10 (vans and limos) and 13-32 (APC, SWAT van, bus, train). "Rockets survived" gives a coarse durability ladder: ordinary cars none, armoured or heavy vehicles one, the bank van two, the tank three. And crusher eligibility doubles as a mass class, since every van, truck, bus and heavy emergency vehicle is "too heavy to crush". The tank ignores everything except rockets, molotovs and car bombs. Script-only models include a Monster Bug and half-scale remote-control cars, which the design spec says can carry any car weapon and pass under other vehicles ([design document p.25](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).

### Handling is about twenty floats per car in nyc.gci

Every car is automatic, three-speed and never runs out of fuel. One file, `nyc.gci`, holds the handling of every vehicle in every level, and all players in a multiplayer game must have identical copies ([WikiGTA physics tutorial](https://en.wikigta.org/wiki/Physics_Tutorial_(GTA2))). The Romero, a mid-range saloon, is the only car whose stock row the research captured; the full table exists as a CSV linked from the [Project Cerbera handling page](https://projectcerbera.com/gta/2/tutorials/handling) but was not retrieved.

| Field | Meaning | Range | Romero |
|---|---|---|---|
| turbo | Extra thrust at high revs | 0-1 | 0 |
| value | Price or worth | 0-999999 | 50 |
| mass | Light to heavy | 1.000-35.824 | 16.500 |
| front drive bias | Labelled "steering" in the tutorial; plausibly the front/rear drive split | 0-1 | 1.000 |
| front mass bias | Share of weight at the front | 0-1 | 0.500 |
| brake friction | Braking and forward/reverse switch speed | 0-4 | 1.750 |
| turn in | Steering reaction speed | 0-1 | 0.145 |
| turn ratio | Cornering, wide to sharp | 0.001-1 | 0.450 |
| rear end stability | Unstable to stable; higher also makes the car slower | 0-4 | 1.250 |
| handbrake slide value | Handbrake strength | 0-1 | 0.180 |
| thrust | Engine force | 0-1 | 0.152 |
| max_speed | Hard top-speed cap | 0-1 | 0.245 |
| anti strength | Damage vulnerability, 0 invulnerable to 10 very weak | 0-10 | 1.000 |
| skid threshold | Lower means skid marks more often | 0-1 | 0.065 |
| gear 1 / 2 / 3 multiplier | Power per gear | 0-1 | 0.550 / 0.680 / 1.000 |
| gear 2 / 3 speed | Shift thresholds | 0-0.6 | 0.107 / 0.165 |

Each gear has its own acceleration curve, steep then flattening, and third gear is reached only if the curves overlap; the Dementia sometimes never gets there. Handling also depends on geometry stored in the style file: moving a wheel position by one pixel measurably changes the turn, with front wheels further forward tightening it and rear wheels further back widening it. Modders state plainly that the physics are only partly understood, and no source converts `max_speed` into blocks per second. In script, speeds use a fixed-point convention where 16384 equals 1.0 and normal cars run from 0 to about 0.5 ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)).

The design spec adds the intended feel ([design document pp.11-12, 23-27](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). Fast cars cannot take every corner flat out, and turning too hard for the surface slides the rear. Steering auto-centres. Holding brake and accelerator at rest produces a burnout in powerful cars. Skid marks vary by surface, with rubber on road, mud on grass and blood after running people over. Brake lights show only under real braking, and a parked car with its engine off adds a short ignition delay when stolen. A car in the air cannot be steered; its sprite scales up and its shadow shrinks to suggest height. Walls stop, bounce or scrape a car depending on angle and speed, other vehicles behave as movable walls shunted by relative mass and speed, and scenery is either immovable or has a weight threshold above which it tumbles.

### Damage accumulates to an explosion; water ends everything

The shipped script exposes car damage as a **0-100 percent value with five dent zones** (front-left, front-right, back-left, back-right, window) and three armour flags: bulletproof, flameproof and rocketproof ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). A car that reaches 100 percent explodes with the standard blast. The design spec supplies the only constants, on a different scale.

| Design-spec damage source (multiplied by the car's strength value) | Amount |
|---|---|
| Destruction threshold | 32,000 |
| Collision | 200 x mass x speed x strength |
| Each bullet or shotgun shot | 2,000 |
| On fire | 1,500 per second |
| Electro weapon | 3,000 per second |
| Falling one block | 10,000 |
| Falling onto another vehicle, or centre of an explosion | Total |
| Punch | 0 |

For a strength-1.0 car these imply (derived) 16 bullets, about 21 seconds of burning, about 11 seconds of electro fire or a four-block fall to destroy it ([design document p.36](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). The strength multiplier matches the shipped `anti strength` field's 0-10 range, but whether the shipped game kept these constants is unverified. Damage degrades performance and engine sound, kills the light in the damaged zone, and warps a damaged siren. A burning vehicle keeps taking damage until it explodes, killing occupants and nearby pedestrians and damaging nearby vehicles (snippet only, [StrategyWiki vehicles](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Vehicles)); because a blast core totals any car inside it, traffic jams chain-react. Destroyed cars become undriveable wreck models. The fire threshold, fuse time and blast radius are unknown.

Water is absolute: pedestrians die on contact and vehicles simply explode, and by design water always sits one level below ground so things fall into it rather than walk in ([design document p.7](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).

### Any door steals any car, and collisions with people are speed-tiered

The design spec's entry rules: every door of every vehicle is usable, the character picks the next free door if the driver's is blocked, and the player always ends up driving. The player can bail out at any speed at a health cost that grows with speed (25 of 100 health at double the "safe speed") and is never stunned. Pulling a driver out adds 50 wanted points and scores 100; the ejected driver may shoot or try to retake the car ([design document pp.25-30, 36, 43, 62](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). The spec made law-enforcement vehicles un-stealable while occupied; whether that shipped is unverified.

Alarms are flagged per parked car, trigger on theft or gunfire, and are cosmetic; the shipped script confirms they attract neither police nor pedestrians, and the spec gives a 30-second auto-off. Script lock states run from unlocked through locked-to-everyone, and the default for scripted cars locks out only NPC car thieves, which means ambient thieves will otherwise take any car, including the player's ([Project Cerbera vehicles](https://projectcerbera.com/gta/2/tutorials/vehicles)). Roadblock tanks are locked.

Vehicle-versus-pedestrian contact has three design-spec tiers: very low speed nudges the person aside, low to medium throws them into the air and leaves them unconscious, and high speed squashes them. Tanks, buses, trucks, fire trucks and trains squash at anything above very low speed, and any vehicle squashes an unconscious person. Train tracks are a separate hazard: track tiles use the "field" ground type, and standing on them electrocutes within roughly one to two seconds (snippet only, [NamuWiki](https://en.namu.wiki/w/GTA%202); tile type per [Project Cerbera trains](https://projectcerbera.com/gta/2/tutorials/trains)).

### Five shops and a crusher turn cash and cars into firepower

Shops are drive-in garages that do nothing if entered on foot ([gta.wiki Garages](https://gta.wiki/w/Garages_in_GTA_2)). The script names the object types BOMB_SHOP, OILSLICK_SHOP, MINES_SHOP and MACHINEGUN_SHOP plus respray shops ([Project Cerbera shops](https://projectcerbera.com/gta/2/tutorials/shops)).

| Shop | Shipped price | Effect | Design-spec draft price |
|---|---|---|---|
| Max Paynt | $5,000 | Full repair, wanted level cleared, recolour or new plates | 5,000 |
| Red Army Surplus | $5,000 | Time-delayed car bomb armed with the fire key | 10,000 |
| Hell Oil | $10,000 | 10 oil slicks | 1,000 |
| Smith & Heston's | $25,000 | Vehicle machine guns | n/a |
| Gold Mines | $50,000 | 10 mines; Residential and Industrial only | 2,000 |

Max Paynt paints in the colour of the local gang when the shop sits in or near turf, and changes only the plates if the car already has that colour. Government, law-enforcement, gang and army vehicles cannot be resprayed, nor can buses; taxis get plates only.

The crusher is the game's renewable arsenal. A car parked under the first crane is lifted in and crushed, the cube rides a conveyor past an invisible scanner into a building, and a reward emerges on a second conveyor for a limited time ([WikiGTA cranes and crushers](https://en.wikigta.org/wiki/Cranes_and_crushers_(GTA2))). The reward mapping is one script list per level with a slot per pickup type (19 slots per WikiGTA, an 18-model list per the DMA guide): **a weapon reward spawns three pickups of 5 ammo each, a power-up spawns one, and any unlisted car yields a machine gun** (WikiGTA; the DMA guide says a pistol). Crushing also pays cash scaled by car type and multiplier ([gta.wiki Crusher](https://gta.wiki/w/Crusher)). A level supports at most 10 cranes. Selling cars at docks in free play, as in the first game, was not confirmed either way.

### Trains run a scripted loop at four fixed speeds

A train is a locomotive plus carriages (up to 9 per the trains tutorial, at most 4 per the scripting reference) in any mix of coach, flatbed and boxcar, defined per station ([Project Cerbera trains](https://projectcerbera.com/gta/2/tutorials/trains), [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). Each station is a platform of pavement tiles beside the track, typically 4-6 tiles long, with an entry point about 10 blocks before the stop point and an exit point about 10 blocks after.

| Train phase | Speed (same units as car max_speed) |
|---|---|
| Stopped at the stop point | 0.000 |
| Arriving, entry point to stop point | 0.075 |
| Departing, stop point to exit point | 0.200 |
| Cruising to the next entry point | 0.400 |

Cruise speed is about 1.6 times the Romero's cap, so trains outrun ordinary saloons between stations (derived). Trains keep a safe distance from each other, cannot be hijacked in the shipped game though they can be ridden, and never respawn in a session: destroying one carriage destroys the whole train and following trains stop or crash into the wreck. Buses appear near bus stops where pedestrians queue; the FAQ gives a capacity of 31 while the script reference says buses carry up to 10 passengers. Taxis pay fares when driven; the design-spec rate is 1 point per second with a passenger, and the shipped fare is unknown. Station dwell time and how the player boards are unknown.

## Traffic, pedestrians and the player on foot

### Dummy cars follow painted arrows on a cheaper physics model

Ambient cars are called dummies. They follow direction arrows stored on road blocks, and they do not use the per-car handling table at all: a hard-coded, very agile driving mode moves them, tunable only through a global brake and traffic-speed setting ([Project Cerbera handling](https://projectcerbera.com/gta/2/tutorials/handling)). The design spec lists their repertoire: overtake slower vehicles, use correct lanes at junctions, stop at red lights, steer round or stop for obstructions, usually brake or swerve for people, pull aside for sirens, react to horns, and reverse out of jams ([design document pp.27-28](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). Horns move most traffic and pedestrians aside except police, taxis and trucks; sirens move everyone.

Population is zone-driven. The script binds each named map zone to ten values from 0 to 1000: car density, good-car ratio, bad-car ratio, police-car ratio, pedestrian density, mugger ratio, car-thief ratio, Elvis ratio, gang-member ratio and police-pedestrian ratio. Car ratios sum to 1000 with average cars as the remainder, pedestrian ratios likewise with ordinary dummies as the remainder, and all can change at runtime ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). Scripts can also suppress one car model from traffic and switch individual roads on and off.

Emergency response is spawned just off-screen. By design, police cars appear only on roads, behind the player's direction of travel along the lane arrows; a Medicar arrives after several deaths and one medic heals the injured; fire trucks arrive after large fires ([design document p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf), [Cyberly vehicle guide](https://www.cyberly.org/game-cheats/pc-walkthroughs/grand-theft-auto-2-vehicle-guide.html)). The city also misbehaves on its own: NPC drivers run lights and commit hit-and-runs that police pursue, and NPC carjackers ram traffic, ignore lights and abandon wrecks mid-road ([WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))). Spawn distances, the stock traffic cap, light timings and numeric zone densities are unknown; the only sourced cap is the community patch's multiplayer limit of 16 to 66 cars for one to six players.

### Every pedestrian is one sprite, an occupation and two perception settings

All pedestrians share one sprite set with palette remaps, and behaviour comes from an occupation plus a threat-search mode and a threat reaction ([Project Cerbera character AI](https://projectcerbera.com/gta/2/tutorials/character-ai)). Occupations include the ordinary dummy, mugger, car thief, psycho (kills at random), bank robber, two mutually hostile criminal factions, Elvis and Elvis leader, the four law tiers (police, SWAT, FBI, army), firemen and medics, drivers, guards and gang members.

| Parameter | Value |
|---|---|
| Line-of-sight search | 90-degree cone, blocked by buildings but not by cars or objects |
| Area search | About 3 blocks in every direction |
| Flee-until-safe distance | About 6 blocks from the threat |
| Guard-area coverage | About 3-6 blocks |
| Default reaction to gunfire | Everyone on screen runs, then returns |
| NPC tuning knobs | Shooting skill (three levels), bravery (three levels), max run speed, max drive speed (sensible range 0.0-0.4), drive aggression |

Objectives available to scripted characters include wander, wait, guard, kill on foot (punching if unarmed), kill by any means (taking a car if the target is off-screen), flee, go to, enter or leave a car, follow a car and drive to an area. On the script's 0-255 health scale a dummy is cited at 50 and a gang member at 100, with 255 meaning invincible; the design spec uses 50 and 100 as well, on its own scale with 20 per bullet. A snippet-only source says a single shot kills most pedestrians in the shipped game.

Shipped ambient behaviours are well attested ([WikiGTA Characters](https://en.wikigta.org/wiki/Characters_(GTA2))). Muggers punch NPCs and drain a few dollars from a player they stand beside, and gunfire scares them off. Car thieves pull drivers out, the player included. Elvis impersonators walk in single file and pay a large bonus when the whole line dies quickly. Medics give first aid to wounded pedestrians, never the player, and revived people run off at full health. Prisoners in the Residential prison are unarmed and killing them adds no wanted level. The design spec adds intent that may or may not have shipped in full: independent morale, aggressiveness and fatigue per pedestrian, groups and bus-stop queues, people panicking into traffic and causing pile-ups, coins dropped when punched, and deliberately thinner civilian density inside gang turf ([design document pp.29-30, 53](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). Dummies do not collide with each other, while the player and mission characters are slowed by crowds.

### The player on foot is fragile, slow to aim and can jump one block

Movement is rotate-and-move: the character turns in place and walks along its facing, with no strafing and no camera rotation ([gta.wiki top-down perspective](https://gta.wiki/w/Top-down_perspective)). The design spec says the jump key always works and clears a one-block gap such as rooftop to rooftop but not fences, that angled wall contact slides rather than sticks, and that the player, unlike NPCs, is never stunned ([design document pp.12, 17, 29](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)). Fists knock people down temporarily and are nearly useless for killing. The spec's fall table contradicts itself (one block is harmless on one page and costs 25 of 100 on another; three or more blocks kills). Instant deaths are water, a fast vehicle impact, being inside an exploding car and the centre of an explosion. Walk and run speeds, jump distance, punch range and enter/exit timings are unknown.

## Ten weapons, four car upgrades and thirteen power-ups

### Damage is measured against ten health points

The player holds several weapons at once and cycles between them; NPCs hold one with infinite rounds. HUD ammo counts units rather than bullets, and a snippet-only source caps every weapon at 99 units. Normal weapons cannot be fired from inside a car. The table combines per-round damage and rounds per unit from [gta.wiki weapons](https://gta.wiki/wiki/Weapons_in_GTA_2) with fire rates from a multiplayer guide ([Project Cerbera multiplayer strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)) and behaviour notes from a weapon FAQ ([Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)).

| Slot | Weapon | Damage per round (of 10 HP) | Rounds per ammo unit | Fire rate | Behaviour |
|---|---|---|---|---|---|
| - | Fists | n/a | n/a | n/a | Stun and knock down |
| 1 | Pistol | 1/2 | 1 | About 1 per second | Weakest gun |
| 2 | Dual Pistol | 1/2 each | 2 | Two bullets per press | Two slightly angled shots; rare |
| 3 | S-Uzi | 1/4 | 10 | About 10 per second | Continuous, long range, most common |
| 4 | Silenced S-Uzi | 1/4 | 10 | About 10 per second | Bystanders do not flee |
| 5 | Shotgun | 2 1/2 | 1 | About 0.5 per second | Very short range, spread hits several targets |
| 6 | Flamethrower | 10 per gta.wiki; 1/8 per hit per a snippet | n/a | Continuous | Range about half the pistol's; ignites people, damages cars; bypasses body armour |
| 7 | ElectroGun | n/a | n/a | Continuous | About 2 s of unbroken contact to kill; arcs between nearby targets and through obstacles; weak against vehicles |
| 8 | Rocket Launcher | 10+ | 1 | About 0.5 per second | Explodes on impact with splash; full range; destroys most vehicles in one hit |
| 9 | Molotov | 10+ | 1 | Fast | Explodes on impact; hold fire longer to throw farther; effective against tanks |
| 10 | Grenade | 10+ | 1 | Fast | Detonates a few seconds after landing; blast equal to the rocket's |

Two conflicts sit in this table. The shotgun is 2 1/2 per round on gta.wiki but 1/4 on another wiki (snippet only), plausibly a per-pellet figure. The flamethrower is listed as 10 on gta.wiki but 1/8 per hit in a StrategyWiki snippet; the smaller figure fits the consistent description that flame kills after a couple of seconds. From the table (derived), an unarmoured player dies to 20 pistol rounds, 40 Uzi bullets (about four seconds of fire), four shotgun blasts or one explosive, giving roughly 0.5, 2.5 and 1.25 damage per second for pistol, Uzi and shotgun. The default pickup is cited only for the machine gun, at 10 units or 100 bullets ([Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)). Weapons come from fixed pickups, the crusher, dead gang members and law enforcers. The engine tracks thirteen damage categories, with pistols and machine guns sharing one bullet type and separate types for shotgun, flamethrower, fire, rocket, grenade, molotov, electro, generic explosion, car bomb, water cannon, punch and drowning ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). Two cut weapons survive in script: an ElectroBaton and an Instant Vehicle Bomb. Projectile speeds, ranges in blocks, blast radii and the grenade fuse in cycles are all unknown.

### Car weapons and built-in turrets

| Vehicle weapon | Damage | Ammo | Behaviour |
|---|---|---|---|
| Vehicle machine guns | 1/4 per round | 20 rounds per unit | Two fixed forward streams, about 2 x 5 shots per second |
| Vehicle mines | 10+ | 10 per purchase | Dropped behind; detonate on contact with any vehicle; small explosion class |
| Oil slick | 0 | 10 per purchase | Any car crossing loses control, including the owner's |
| Vehicle bomb | 10+ | One per car | 5-second timer after arming; large explosion class that can destroy nearby tanks |
| Tank gun | 10 | 20 rounds | Rotating turret (hold Special plus left/right); shells explode on impact |
| Water cannon | Negligible | Unlimited | Rotating; pushes people back |
| Vehicle flamethrower | As flamethrower | Unlimited in its frenzy | Rotating, on special fire trucks |
| Jeep gun | 1/4 per round | 10 rounds per unit, 20 units | Single rotating machine gun on the Armed Land Roamer |

Sources are [gta.wiki weapons](https://gta.wiki/wiki/Weapons_in_GTA_2), the multiplayer strategy guide and the Dreamcast manual. The engine has three explosion classes: standard (a car reaching 100 percent damage), small (a mine) and large (a vehicle bomb), plus a wall-impact blast for rockets ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). A rocketproof car shrugs off direct rockets, molotovs and small blasts but still dies to a nearby car bomb.

### Power-ups and the health and armour model

Pickups have fixed script identifiers, each with a static and a moving variant, and are emitted by generators: a position, a type, a minimum and maximum respawn delay in cycles (0-65535; a tutorial example uses 1500, about 50 seconds), optional ammo, and an optional emit count. A map holds at most 120 generators ([WikiGTA placement](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2))). In stock single player only Health and Armor respawn ([gta.wiki power-ups](https://gta.wiki/w/Invulnerability)).

| Power-up | Effect | Duration |
|---|---|---|
| Health | Restores all five hearts (10 points) | Instant |
| Armor | Adds 10 points absorbing gunfire, fire and explosions; no help against an exploding car the player is in or high falls | Until depleted |
| Invulnerability | Immune except to electricity, water, an exploding car the player is in and high falls | One minute (single source) |
| Double Damage | Doubles gunfire only per gta.wiki; "any weapon" per Project Cerbera | Timed, unknown |
| Fast Reload | Doubles fire rate; strongest with vehicle machine guns | Timed, unknown |
| Invisibility | Hostile police and gang members cannot see the player | Timed, unknown |
| ElectroFingers | Shocks anyone touched; sustained contact kills | Timed, unknown |
| Cop Bribe | Clears the whole wanted level | Instant |
| Get Outta Jail Free Card | Consumed on arrest to avoid the penalties; only one can be held | Held |
| Life +1, Multiplier +1 | As named; both cap at 99 | Permanent |
| Respect! | Raises respect with all three gangs | Instant |
| Kill Frenzy skull | Starts a timed rampage | 60-180 s |
| Instant Gang (multiplayer) | Four bodyguards with pistols or dual pistols; re-collecting heals or revives them | Until killed |

The health model that results is simple. The player has 10 points shown as five hearts; each armour pickup adds a separate 10-point layer, effectively doubling survivability against bullets, fire and explosions; fire and electricity are damage over time; and water, long falls and an exploding car bypass everything. Script-level invincibility blocks bullets, flames, rockets and explosions but not being run over or stunned. The maximum armour stack and the damage from punches, car impacts and ground fire in the shipped game are unknown.

## Six wanted levels replace their responders as they climb

### The escalation ladder

Wanted level shows as cop heads that bob when police currently know where the player is. The cap is a per-level script setting: 4 heads Downtown, 5 Residential, 6 Industrial on PC, with PS1 allowing 6 in Residential (snippet only). Levels one to four stack; five and six each swap out the whole responder set, which keeps the number of active unit types small ([gta.wiki wanted level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2), [Project Cerbera government](https://projectcerbera.com/gta/2/tutorials/government), [gta.wiki Special Agents](https://gta.wiki/w/Special_Agents)).

| Level | Typical trigger | Responders | Behaviour |
|---|---|---|---|
| 1 | Shooting or running over a few people, attacking a cop, blowing up a car | At most one cop car; slow, weak police | Car checks the last known location and leaves if it finds nothing, clearing the level; cops shoot only at a player in a vehicle |
| 2 | Repeated crimes, killing two officers | Up to two cop cars | No longer decays by hiding; arrest on sight |
| 3 | Mass killing of police or civilians | Cop cars at full speed, tougher, ramming; roadblocks with armoured officers | Roadblock officers shoot at a player in a car, otherwise chase to arrest; roadblock size scales with road width |
| 4 | Sustained mayhem without capture | SWAT vans join the two cop cars | Four armoured SWAT per van shoot to kill; one drags the player out while the rest fire |
| 5 | Further escalation | Special Agents replace SWAT and police | Two per black armoured car, one shotgun and one silenced machine gun, kill on sight; roadblocks with silenced machine guns |
| 6 | Further escalation | Army replaces everyone | Soldiers with machine guns, Land Roamers, Armed Land Roamers, Pacifiers, tank roadblocks; pedestrians vanish and traffic thins |

Sources disagree on details. SWAT crews are four with pistols on the wanted-level page, "up to six" on the police page, and six with machine guns in the design spec. On tanks, gta.wiki says only roadblock tanks fire while cruising tanks and armed jeeps neither chase nor shoot, whereas WikiGTA says tanks do fire at the player. Each cop car carries two pistol-armed officers. Arrest, in engine terms, is police throwing the player out of a car or reaching the player on foot; NPCs "arrested" this way are simply killed ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). From level four the practical fail state is death, since only a stray regular cop can still arrest.

No source gives the shipped crime thresholds. The design spec's table is the only quantitative model: **600 wanted points make one cop head**, with the following charges ([design document p.43](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).

| Design-spec crime | Wanted points |
|---|---|
| Kill a cop | 300 |
| Kill a civilian | 100 |
| Destroy a vehicle | 100 |
| Kill a gang member | 50 |
| Pull someone from a car | 50 |
| Shoot a vehicle | 50 |
| Fire a weapon | 20 |
| Bump vehicles, scare pedestrians by driving on pavement | 0 |

Heat is lost in five ways: a $5,000 respray, hiding (which works only at one head), a Cop Bribe, completing a mission or Kill Frenzy, or being busted. Ambient police presence is tuned per zone through the police-car and police-pedestrian ratios. Because NPCs can also hold a wanted level in script, police plausibly chase criminal NPCs too, though that is an inference. Pursuit details such as search radius, memory time and maximum pursuit vehicles above level two are unknown, as is whether police fight gangs in free roam.

### What a kill is worth

Per-kill base scores for the shipped game were not found; a snippet citing 10 per pedestrian and 100 per cop appears to describe the first game and should not be used. The design spec's scoring table is the only detailed model, and it rewards method as much as target ([design document pp.62-63](https://gta.com.ua/img/news/2022/0817/gta2-official-documentation.pdf)).

| Design-spec kill | By weapon | By vehicle | On train tracks |
|---|---|---|---|
| Civilian | 200 | 100 | 500 |
| Gang member | 500 | 200 | 2,000 |
| Police | 2,000 | 1,000 | 5,000 |

The same table gives 500 for drowning anyone, 200 for an explosion kill, 100 per passenger killed in a bus, train or taxi, 5,000 for blowing up a fully loaded bus, 1,000 for delivering a car to a crane, 100 for pulling a driver out, seven times the vehicle-kill score for running a driver over with their own car, and 50,000 for 20 kills with no more than 15 game cycles (half a second) between each. That last figure doubles as evidence for the 30-cycle second.

## A block world under a rising camera, ticking thirty times a second

### The camera's height is the zoom

GTA2 uses a true perspective camera looking straight down, and it changes **height, not 2D zoom**: closest on foot, higher in a vehicle, higher again as speed rises ([gta.wiki top-down perspective](https://gta.wiki/w/Top-down_perspective)). There is no rotation. Parallax on tall buildings is a by-product of the projection: walls away from screen centre lean outward and roofs draw larger than the street. Building height is capped by the engine, slopes work so ramps produce jumps, and explosions can throw characters above the camera. The PC bindings include a manual pan (hold Left Alt plus arrows). The actual heights, field of view, speed curve and smoothing are unknown and are the single biggest gap for a clone; the matching decompilation ([gta2_re](https://github.com/CriminalRETeam/gta2_re)) would contain them.

### Each block is twelve bytes

A city is a fixed **256 x 256 x 8 grid of cubes**, about 6 MB uncompressed, with the player confined to 1-254 in x and y and 1-6 in z ([GTAMP map format](https://gtamp.com/gta2/gta2-gmp-map-file-format/), read through search summaries and cross-checked against [the GMP rotator source](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)). The file starts with the signature `GBMP` and is a list of named chunks: uncompressed or compressed map, zones, map objects, tile animations, lights and junction data. Compressed maps store each column only up to its height and deduplicate identical blocks.

| Block field | Size | Contents |
|---|---|---|
| left, right, top, bottom (side faces) | 16 bits each | Tile number in bits 0-9; bit 10 wall (blocks movement); bit 11 bullet wall (blocks bullets); bit 12 flat; bit 13 flip; bits 14-15 rotation in 90-degree steps |
| lid (roof) | 16 bits | Tile number in bits 0-9; bits 10-11 lighting filter level 0-3; bit 12 flat; bit 13 flip; bits 14-15 rotation |
| arrows | 8 bits | Low nibble green arrows, high nibble red arrows, one bit per direction |
| slope_type | 8 bits | Bits 0-1 ground type (0 air, 1 road, 2 pavement, 3 field); bits 2-7 slope type 0-63 |

Collision and bullet-blocking are per-face flags independent of whether a face is textured, and "flat" faces draw as a single transparent-capable plane, used for fences and billboards. Green arrows mark normal vehicle paths; the meaning of red arrows is unconfirmed. Rail is field-type ground with arrows plus station zones. Water is not one of the four ground types, and how it is tagged is unknown.

| Slope ids | Shape |
|---|---|
| 0 | None |
| 1-8 | Rise of one block over two (about 26.6 degrees), low and high halves in four directions |
| 9-40 | Rise of one block over eight (about 7.1 degrees), eight pieces in each of four directions |
| 41-44 | One-block 45-degree slope, four directions |
| 45-48 | Diagonal walls, corner to corner |
| 49-52 | Sloped diagonal or corner pieces |
| 53-56, 57-60, 61 | Partial half-width blocks, partial corners, centre pillar |
| 63 | Marker: the block above is the slope |

The format page says diagonals and partial blocks lack collision support, which conflicts with the common in-game experience of solid diagonal corners; treat it as uncertain. Tiles are **64 x 64 pixels, 8-bit paletted**, up to 1024 per style, each with its own palette; each district has its own style file (wil, ste, bil). Positions in the file are 16-bit fixed point with 7 fractional bits, so one block is 128 units; in scripts, 1.0 is one block.

Zones are axis-aligned rectangles with a type and a name. Types include navigation (district names, which should tile the whole map), traffic light (drawn over junctions; the engine supplies the lights), railway station, bus stop, restart (at hospitals and police stations), general trigger, information and gang ([Project Cerbera zones](https://projectcerbera.com/gta/2/tutorials/zones)). Gang territory is a gang zone plus a script record holding the gang's remap, three weapon tiers, arrow colour, phone location, respect value and car model.

### Sprites, palette remaps and coloured point lights

The block world is textured 3D; everything dynamic is a 2D paletted sprite rotated continuously at draw time, with script angles running 0-359 degrees ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). Sprites are stored once per animation frame on 256 x 256 pages, none larger than 255 pixels a side, and palette remaps provide car colours, gang uniforms and pedestrian variety (snippet-level summary of the [GTAMP style format](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format)).

There is no day/night cycle. Lighting is a fixed mode chosen in the PC video options: noon is flat and fully lit, dusk darkens the ambient level and enables coloured point lights, the look most associated with the game. gta.wiki also lists a "night" option on PC, which conflicts with the usual two-mode description; Dreamcast is dusk only and PS1 is noon only ([gta.wiki GTA 2](https://gta.wiki/w/GTA_2)). The controls are a global ambient level (0.0 black to 1.0 normal, fadeable), a global shading contrast (0-31, 15 normal), the per-lid darkness filter and point lights. Each map light is 16 bytes: colour, position, radius up to 8 blocks, intensity, shape, and on and off times for flicker. Mappers place street lights about 6 blocks apart on alternating sides, always light junctions, and tint lights to the surface beneath ([Project Cerbera lighting](https://projectcerbera.com/gta/2/tutorials/lighting)). Particle effects and the sprite delta system for doors and damage are undocumented in readable sources.

### Thirty cycles make a second, and speed is tied to frames

The simulation advances in cycles, one per frame. Scripting documentation treats **30 cycles as one second** and 1800 as a minute ([WikiGTA frenzy scripting](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))), and the frame limiter holds the game at about 30 frames per second; with the limiter off the game simply runs faster, a known enough problem that Rockstar has a [support article](https://support.rockstargames.com/articles/6RncSV84MthBcJOaVP9TV4/frame-rate-limiter-issues-in-gta-ii-for-pc) on it. One tension: a gtamp forum snippet says the multiplayer game-speed presets were originally 20, 25 and 30 frames per second for slow, normal and fast, which would make stock "normal" 25 rather than 30.

| Quantity | Unit or range |
|---|---|
| Time | Cycles; 30 per second |
| Position (script) | Floats, 1.0 = one block |
| Position (map file) | 16-bit fixed point, 128 units per block |
| Speed (script) | 16384 = 1.0; normal cars 0 to about 0.5 |
| Script counters | 16-bit signed |
| Character health (script) | 0-255 |
| Car damage (script) | 0-100 percent |
| Lives, multiplier | Cap 99 |
| Light radius | Up to about 8 blocks |
| Zone density values | 0-1000 |

The original executable was a Visual C++ 6 program; the decompilation targets PC version 10.5.

### Controls, HUD and audio

Controls are a small context-sensitive key set in which jump shares a key with handbrake, the "special" key is burp on foot and horn in a car, and one key enters and exits ([WikiGTA controls](https://en.wikigta.org/wiki/Controls_(GTA2))). Bindings are changed in the external GTA2 Manager launcher.

| Action | On foot | In vehicle |
|---|---|---|
| Forward / accelerate | Up | Up |
| Backward / brake and reverse | Down | Down |
| Turn / steer | Left, Right | Left, Right |
| Attack / fire vehicle weapon | Left Ctrl | Left Ctrl |
| Enter / exit | Enter | Enter |
| Jump / handbrake | Space | Space |
| Special (burp or fart) / horn | Tab | Tab |
| Previous / next weapon | Z / X | n/a |
| Previous / next radio station | n/a | F1 / F2 |
| Pan camera | Left Alt + arrows | Left Alt + arrows |
| System | F6 pause, F7 repeat last message, F9 show place name, F10 multiplayer chat, Esc quit | Same |

The HUD carries weapon and ammo, health hearts, cop heads, score, the red multiplier figure left of the score (snippet only), lives, three respect meters, coloured arrows, a brief line and on-demand zone names. There is no minimap: direction comes from edge arrows, one colour per gang pointing at its phone and a large pink arrow for the mission objective, with a practical limit of about 4-6 arrows at once. Briefs are a three-priority queue (normal, soon, now), big centred messages are a separate command, and the on-screen clock runs to 99:59 ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). A narrator and a preacher voice deliver warnings and save confirmations on PC, and Kill Frenzies have their own gleeful announcer; voiced message identifiers include "JOB COMPLETE!", "JOB FAILED!", "TIME'S UP, PAL!" and "CRISPY CRITTER!". Exact screen positions were not sourced.

Radio is positional and factional. Eleven stations exist and five are receivable per district: Head Radio everywhere, one district station (Rockstar Radio Downtown, KREZ Residential, Lo-Fi FM Industrial) and the three gang stations, each broadcast from an anchor point with a fixed, uneditable reception range ([Project Cerbera radio](https://projectcerbera.com/gta/2/tutorials/radio-stations)). Music plays only in vehicles; emergency vehicles play dispatcher chatter instead; on foot the player hears ambience. That ambience is built from script-placed emitters, each a position, one of about 50 types and a loop or one-shot mode, with loudness fixed per type: muffled club music, church singing, temple chants, factory hum, prison alarms and comic voice stingers leaking onto the street ([Project Cerbera sound](https://projectcerbera.com/gta/2/tutorials/sound)).

### The script owns everything that lives

Everything beyond geometry is written in a small imperative language, plain-text `.mis` compiled to `.scr` bytecode, with a reference advertising 298 commands ([DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)). A level has one main script plus at most one mission sub-script running at a time. Entities are declared first and created later. Data is 16-bit counters, some persisted in saves. Control flow includes loops that yield once per cycle and blocks that run to completion within a cycle, which makes the virtual machine a cooperative scheduler. Thread triggers start a subroutine when a character enters a car, block or area or answers a phone. Scripts can also rewrite the map at runtime: change a block's ground type, slope or tiles, remove blocks, lower an area, switch roads off.

| Script limit | Value |
|---|---|
| Parked cars | 48 on PC, 8 on PS1 |
| Thread triggers per script | About 30 |
| Saved counters | 300 |
| Generators per map | 120 |
| Cranes per level | 10 |
| Positioned radio stations | 4 |
| Concurrent phone waits | 5 |

## Multiplayer is the same city under lockstep, capped at six

### Setup runs through GTA2 Manager and DirectPlay

Multiplayer launches from the Network tab of the separate GTA2 Manager program, which offers four DirectPlay connection protocols; nearly everyone uses TCP/IP and joins by typing the host's address ([WikiGTA multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2))). The names of the other three are not given in any readable source. Internet play needs port 47624 and the range 2300-2400 forwarded for every player. Stock maps support **2-6 players**, and each ships in five versions, one per player count; the host's Start button enables only when the number of joined players matches the selected version, so there is no drop-in joining. The lobby shows the player list with pings (under 100 is considered good), a kick button, chat and the host's settings; joiners can only chat or leave. By convention the player with the best connection hosts.

| Host setting | Options and notes |
|---|---|
| Level | One of six maps; also fixes the player count |
| Game type | Frag, Points or Tag |
| Frags or points to win | Numeric target; defaults and maxima unknown |
| Time limit | Minutes |
| Cops | On or off; when on, wanted level caps at 1 on every map except Downtown District, where it caps at 4 |
| Game speed | Slow, normal, fast; originally 20, 25 and 30 frames per second (snippet only); the community patch raised normal to 30 and fast to 50 |
| Show player names | Toggle |

### Three modes change only the win metric

| Mode | Scoring | Win condition | Special rules |
|---|---|---|---|
| Frag | +1 per opponent killed; -1 for suicide, including death by police | First to the frag limit, or most frags at time-out | GTAMods says frags cannot go negative |
| Points | Normal mayhem scoring plus a per-kill bonus: 1,000 for running an opponent over, 2,000 for a weapon kill, 3,000 for a vehicle-bomb kill | First to the points limit, or most points at time-out | Points can never be lost |
| Tag | Cumulative time spent as the target | Longest total time as the target wins | The host starts as "it"; the target cannot use weapons or collect pickups, and any car it drives slowly loses hit points; whoever kills the target becomes it and loses their own weapons; if the target suicides, a new one is chosen at random |

Rules come from [WikiGTA multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2)), [GTAMods](https://gtamods.com/wiki/Multiplayer) and a gtamp FAQ snippet. Points mode rewards staying alive and farming the city as well as hunting, and the Elvis bonus is singled out as very valuable there. Tag's levers are the instructive ones: a disarmed target, a decaying vehicle that prevents camping, transfer on kill, random reassignment on suicide to close the obvious exploit, and score as time rather than kills. Whether the single-player multiplier applies in Points games, and whether Tag can end before the time limit, are unknown. Team play and racing exist only through custom map scripts.

### Six stock maps, three of them arenas

The stock maps are the three full districts plus three small arenas cut from Downtown geometry ([WikiGTA multiplayer](https://en.wikigta.org/wiki/Multiplayer_(GTA2))).

| Map | Basis | Character |
|---|---|---|
| Downtown, Residential, Industrial District | Full single-player maps | Large; mostly travel time with six players |
| Tiny Town | A small part of Funabashi, re-skinned with Industrial tiles | Smallest map; holds every weapon type, all three car weapons, and instant gang, armour, health and invulnerability |
| Face Off | Funabashi and Ukita with Residential tiles | Largest arena; all players spawn at one spot beside a single pistol |
| Hidden Surprise | Zarelli | About 22 weapon and car-weapon pickups and 6 power-ups, each item appearing 2-3 times |

Face Off's approximate pickup counts give a sense of arena density: pistol 3, dual pistol 4, S-Uzi 4, silenced S-Uzi 2, shotgun 4, flamethrower 1, ElectroGun 1, rocket launcher 2, grenades 3, molotov 1, one each of the four car weapons, and one each of electro fingers, fast reload, health, armour, invulnerability, invisibility and instant gang ([WikiGTA Face Off](https://en.wikigta.org/wiki/Face_Off)). Community remakes show what players wanted changed: an even smaller Tiny Town with instantly respawning 99-ammo pickups, and a revised Face Off that removes invulnerability, swaps invisibility for a second rocket launcher and adds a free repair shop ([Tiny Tiny Town](https://libertycity.net/files/gta-2/143745-arena-tiny-tiny-town.html), [Face Off Revised](https://libertycity.net/files/gta-2/143402-face-off-rvis.html)). The playable extents of the arenas in blocks are unknown.

### What changes from single player

Multiplayer runs the same simulation, with traffic, pedestrians, optional police and gang-zone features, on a per-map script with missions removed. Each player is declared in the script with a position, facing and one of outfits 5-11, which give each a distinct coloured arrow ([WikiGTA multiplayer level creation](https://en.wikigta.org/wiki/Creating_multiplayer_levels_(GTA2))). A four-player tutorial script spreads spawns across the full 256-block map. Weapons are placed as generators so they keep reappearing, never directly on a player start, and mappers are told to keep spawns near a road and a weapon and to use invulnerability and invisibility sparingly because they slow the pace. Respawns use restart zones, reportedly cycled in order on successive deaths (community observation, snippet only). Chat opens with F10 and leaves the typist defenceless. A map is defined by a plain-text `.mmp` file naming its map, style, script and player count.

The accepted house rules reveal the balance problems: no attacking unarmed players, no spawn kills, no kamikaze kills, no killing someone who is typing, no teaming, and bans on vehicle mines or invulnerability. Their existence implies that fresh spawns have no protection, that pickup control decides matches, and that a suicide trade is often worth the frag it costs. Respawn delay, spawn protection, generator timers on stock maps, whether weapons survive death in Frag and Points, and the scoreboard and kill-feed layout are all unknown.

### Input-only lockstep, and why desyncs are fatal

Networking is peer-to-peer DirectPlay. Each tick, machines exchange only the keys pressed plus a tick message, and every machine must hold everyone's input before simulating the next frame, so the engine has to be deterministic ([GTAMods multiplayer](https://gtamods.com/wiki/Multiplayer)). Three consequences follow. Bandwidth is trivial and replays are free: a replay is an input recording that re-runs the session. The whole game runs at the pace of the worst connection: the code was written for LANs, the playable threshold is a round trip under roughly 100-120 ms, effective latency grows with player count (roughly the sum of pings), broadband suits about three players and a LAN handles six. One fan guide reports losing about a frame per second per additional player. And any divergence is unrecoverable: a desynced player must quit, because there is no resync (gtamp FAQ, snippet only).

Known desync causes are instructive for anyone building lockstep. Mismatched game versions or data files, alt-tabbing mid-game, packet loss, and script commands that referenced "the local player" all broke sync; the Army did not work in unpatched multiplayer because tank roadblock AI targeted only the local player ([v11.44 changelog](https://libertycity.net/files/gta-2/143416-vikes-gta2-update-patch-v.11.44.html)). What happens when a player drops, any input-delay buffer and the packet format are unknown.

### The community patch and Game Hunter keep it playable

The de facto standard build is vike's unofficial patch, last released as v11.44 on 7 September 2013. Its most important change forced DirectPlay onto TCP instead of UDP, which removed loss and reordering and resolved most sync issues.

| Patch version | Notable changes |
|---|---|
| 11.0 | Per-user registry, 100-map limit removed, lobby crash fixes |
| 11.2 | TCP forced, normal speed 25 to 30 and fast 30 to 50 frames per second, chat limit removed, auto-create and auto-join command-line switches |
| 11.3 betas | Custom text and handling file per map, a car limit raised from 15 to 127 |
| 11.38 | Windowed mode, larger score limit field, one map definition for any player count |
| 11.39 | Multiple instances on one PC |
| 11.40 | Army and control-command desync fixes |
| 11.41 | Traffic scaled to player count (16, 30, 42, 52, 60, 66 cars for 1-6 players), randomised spawn order, replay fixes |
| 11.42-11.44 | Coloured lowercase chat, Windows 8 support, stunt-bonus fix in fast mode, script helpers for modders |

GTA2 Game Hunter, first released on 24 January 2005, wraps the stock multiplayer in a chat lobby and server list: it writes game settings, updates maps, verifies that everyone has identical files and launches the game ([WikiGTA Game Hunter](https://en.wikigta.org/wiki/GTA2_Game_Hunter), [Game Hunter source](https://github.com/gtampdotcom/gh)). It solves discovery and file consistency, the two operational weaknesses of lockstep, without changing the netcode. A forum snippet shows a release as recent as June 2025. gtamp.com hosts the map catalogue and the community's format documentation. Activity signals are otherwise weak: a newer service, [TWO:MP](https://two-mp.com/), showed a 64-slot counter and zero players when read, and no league or tournament pages surfaced. Rockstar released the PC game as freeware in December 2004 ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)), a month before Game Hunter first appeared.

## Conclusion

The durable lesson of GTA2 is how little machinery produces the feel. A handful of orthogonal layers (faces, per-face collision flags, ground type, routing arrows, rectangular zones with ten density numbers) describe a whole city, and one script per level animates it. The pressure systems are equally economical: a directed respect table makes three gangs into a loop, a multiplier turns arrest into a sharper threat than death, and the wanted ladder stays manageable by replacing responders instead of piling them up. For an original multiplayer game the strongest borrowings are structural rather than numeric: zone-driven population, a two-tier vehicle model with full physics only where a player is involved, the crusher's car-to-pickup economy, and Tag's anti-camping rules.

The clearest warning is the netcode. Lockstep tied to frame rate gave GTA2 exact sync and capped it at six players on a good day; a modern design wants a fixed 30 Hz simulation decoupled from rendering and an authority model that survives packet loss and late joins. The second warning is evidentiary. The numbers that most shape feel (camera height curve, movement speeds, blast radii, respawn timing, per-kill score) are precisely the ones missing from public documentation, so they should be measured in the running game or read from the decompilation rather than taken from the 1998 design spec, which is best used as a statement of intent and a source of sensible starting ratios.

## Open questions and unverified items

The first table lists gaps that need the running game, the manual or the decompilation. The second lists recollections recorded by the researchers without a source; none of them should be treated as fact until checked.

| Area | What needs checking | Where to check |
|---|---|---|
| Gangs | Exact who-hates-whom pairs per district; neighbourhood-level turf | In game (blue phones); GTA Fandom, StrategyWiki |
| Respect | Bar segment count; positions that unlock yellow and red phones; respect change per mission pass or fail | In game; district scripts |
| Missions | Whether a failed job can be retried; whether only one mission can be active; exact multiplier gain per mission | In game; StrategyWiki, GameFAQs |
| Lives | Starting lives on PC (Dreamcast manual says five); what happens at zero | PC manual on gtamp.com; in game |
| Wasted and busted | Whether death affects the multiplier; "half" versus "one step" on arrest; whether the jail card survives death | In game; StrategyWiki |
| Saving | Whether saving is blocked mid-mission or while wanted | In game |
| Side content | Token completion reward; frenzy retry rule and default reward; Wang Cars reward list; bonus stage count (six or nine) and unlock rules | In game; GTA Fandom, StrategyWiki |
| Scoring | Shipped per-kill and per-car base values; Elvis group size and time window; whether named bonuses are multiplied | In game; decompilation |
| Weapons | Ranges, projectile speeds, blast radii, grenade fuse, default ammo per pickup, the 99-unit cap; shotgun and flamethrower damage; Double Damage scope | In game; StrategyWiki, decompilation |
| Power-ups | Durations of Double Damage, Fast Reload, Invisibility and ElectroFingers; invulnerability's one minute; maximum armour stack | In game |
| Vehicles | Full nyc.gci table; fire threshold and fuse time; whether the 32,000-point damage constants shipped; car machine-gun ammo per purchase; whether occupied police cars can be stolen | Project Cerbera CSV; decompilation; in game |
| Transit | Station dwell time; boarding method; shipped taxi fares; carriage limit (4 or 9); bus capacity (10 or 31) | In game |
| Police | Shipped crime thresholds per head; level 1 decay timer; pursuit caps at levels 3-6; SWAT crew size and weapon; whether cruising tanks fire; police versus gangs | In game; decompilation |
| AI and population | Spawn and despawn distances; stock traffic and pedestrian caps; zone density values; traffic-light timings; fire truck and medic behaviour detail | District scripts; decompilation |
| Player movement | Walk and run speed, jump distance, punch range and rate, bail-out safe speed, fall damage table | In game; decompilation |
| Camera | Heights on foot and in vehicles, speed curve, field of view, smoothing; roof handling | Decompilation (gta2_re) |
| Map format | Full zone type list; slopes 49-62 in detail; red arrow meaning; how water and electrified rail are tagged; light shape byte; collision on diagonals | DMA map and style format documents on gtamp.com |
| Rendering and platform | Resolutions, renderer options, particle effects, sprite deltas; whether a PC "night" mode exists | PC manual, PCGamingWiki; in game |
| Tick rate | Whether stock "normal" network speed is 25 or 30 frames per second; whether single player and multiplayer share a rate | gtamp.com forum; in game with the cycle counter |
| HUD and audio | Exact HUD layout; announcer line list; whether gang cars force their station | Manual; in game |
| Multiplayer rules | Names of the four connection protocols; default and maximum frag, point and time limits; whether the multiplier applies in Points; whether Tag can end early; whether non-police deaths count as suicide | Manual and readme; gtamp.com FAQ |
| Multiplayer flow | Respawn delay and protection; weapon loss on death; stock generator timers; scoreboard and kill feed; what happens when a player drops; input delay | In game; gtamp.com forum |
| Community | Current Game Hunter player counts; leagues or tournaments; editor names and versions; arena dimensions in blocks | gtamp.com, Game Hunter lobby |

| Unverified recollection recorded in the notes (no source) | Status |
|---|---|
| Rivalry pairs: Downtown Yakuza hate Zaibatsu, Zaibatsu hate Loonies, Loonies hate Yakuza; Residential Zaibatsu hate Scientists, Scientists hate Rednecks, Rednecks hate Zaibatsu; Industrial Zaibatsu hate Krishna, Krishna hate Russians, Russians hate Zaibatsu | Unverified; confirm in game |
| A failed mission cannot be retaken from its phone, forfeiting that job and the Final Job | Unverified |
| Each Kill Frenzy allows one attempt only | Unverified |
| The player starts with three lives on PC | Unverified, and contradicted by the Dreamcast manual's five |
| Mission briefings scroll as pager text at the top of the screen | Unverified |
| HUD layout: respect meters top-left, cop heads top-centre, money top-right with lives and multiplier beneath, weapon icon at the left | Unverified; check a screenshot |
| Weapon pickups are rotating icon tiles rather than crates | Unverified |
| Roofs do not fade when the player walks beneath them | Unverified |
| Burning pedestrians run around and spread fire to others | Widely remembered, unsourced |
