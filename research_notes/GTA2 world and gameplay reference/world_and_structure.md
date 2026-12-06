# GTA2 (1999) single-player world and game structure

Research note on source access: gta.fandom.com, grandtheftwiki.com, strategywiki.org and tvtropes.org all refused automated fetches (HTTP 402/403). Almost everything below comes from gta.wiki (a GTA wiki mirror/fork), Wikipedia, projectcerbera.com (GTA2 scripting tutorials quoting the original district scripts) and wikigta.org. Where a fact comes only from a search-result snippet rather than a page I read in full, it is marked "(snippet only)". The official manual text was not retrieved.

## Setting and tone: Anywhere City, time period, the three districts

### Takeaway
GTA2 is set in a single retro-futuristic metropolis, "Anywhere City", with a deliberately vague date (anywhere from 1999 to 2013), split into three separately loaded districts played in order: Downtown, Residential, Industrial. Each district is its own map with 11-15 named neighbourhoods, three gangs, and escalating police response.

### Cited Findings
- The city is a retrofuturistic metropolis called Anywhere City / "Anywhere, USA"; no fixed year. Sources variously imply "three weeks into the future", 2013, or about 1999 (in-game references to the coming millennium) — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- The wiki's reading is an unspecified year between 1999 and 2013 (Y2K references vs. July 2013 on police records from the official website); civilian cars are modified 1960s-style models — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Protagonist is Claude Speed on PC/PS1/Dreamcast; the Game Boy Color version lets the player choose a character — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Three districts, played in sequence: Downtown, Residential, Industrial — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- **Downtown**: four sections (neutral, Yakuza, Zaibatsu, Loonie territory) and 11 neighbourhoods: Altamount, Avalon, Flotsam, Fruitbat, Funabashi, Omnitron, Shiroto, Sunnyside, Ukita, University, Zarelli. Avalon is neutral; Zaibatsu HQ is in Omnitron. Landmarks: Avalon Church and Cemetery (the save church), City University, Sunnyside Asylum, Funabashi Casino, Zaibatsu HQ, J-Lab (Yakuza drug lab). Character: casinos, hotels, a university, a big mental institution, and a tangle of back alleys and narrow streets that help or hinder police escapes — [gta.wiki Downtown District](https://gta.wiki/w/Downtown_District)
- **Residential**: 15 neighbourhoods: Arbo, Belmont, Cayman, Dominatrix, Guntersville, Largo, Mobile RV Park, Morton, Redemption, Stromberg, Tabasco, The Village, Wormley, Xanadu, Xenoton. The Village is Zaibatsu-owned; Xenoton holds the H2000 hydroelectric power station. Landmarks: Alma Mater Prison, Camp Banks Army Base, Central Cop HQ, Disgracelands, Plaza de Panique, RV Opry, Scientist Research Center, The Mall, The Ol' Banjo. Contents: houses, warehouses, strip clubs, a prison, a trailer park, research labs, a garage that fits vehicle mines — [gta.wiki Residential District](https://gta.wiki/w/Residential_District)
- **Industrial**: 15 neighbourhoods: Azeri Heights, Bayano, Escobar, Gonad, Krimea, Lattero, Lubyanka, Mad Island, Maharishi, Narayana, Petula, Pravda, Sennora, Tabernacle, Tedium. Mostly factories with some flats. Landmarks include Army Base, several docks (Azeri Heights, Lubyanka, Tedium), Brown-Eye Sewage Plant, Construction Yard, DeCon Labs, House Of Guns, Krishna Cranes / Krishna Krushers, Russian Cranes, Russian HQ, Power Plant / Power Core, Tower Square, Vedic Temple, Zaibatsu Cranes, two cop stations. Mad Island hosts an unnamed fourth gang that is always hostile; Mad Island is absent on PlayStation — [gta.wiki Industrial District](https://gta.wiki/w/Industrial_District)
- Police escalation cap differs by district: Downtown max 4 cop heads (SWAT); Residential max 5 on PC (FBI/"Special Agents") but 6 on PS1 (Army); Industrial max 6 (Army with armed/unarmed Land Roamers, Tanks, Pacifiers) — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Districts are unlocked strictly in order: Residential after finishing Downtown, Industrial after Residential — [gta.wiki Residential District](https://gta.wiki/w/Residential_District), [gta.wiki Industrial District](https://gta.wiki/w/Industrial_District)

### Inferences
- The design pattern is "three self-contained maps with rising stakes": same systems, but each district raises the police ceiling, gang weapon tier, mission payout and money target.
- Each district has one neutral zone (e.g. Avalon, which contains the church/spawn) so the player starts and saves in a place no gang owns.

### Gaps
- Which gang owns which neighbourhood is not stated by the sources I could read (only Omnitron/The Village = Zaibatsu, Avalon = neutral, Sunnyside = Loonies by asylum association, Mobile RV Park = Rednecks by trailer-park association).
- Map dimensions: not sourced here. (Unverified recollection: GTA2 maps are 256x256 tiles; confirm against a mapping/technical source.)
- No readable source for overall tone/art-direction commentary beyond "retrofuturistic".

## Gangs: districts, territories, cars, weapons, bosses, rivalries

### Takeaway
Seven gangs, three per district; the Zaibatsu Corporation is in all three with a different boss each time. Each gang has a colour, emblem, signature car, radio station, a boss who gives missions by phone, and a three-step weapon escalation tied to how much they dislike the player.

### Cited Findings
- Seven gangs; three per district. Downtown: Zaibatsu, Loonies, Yakuza. Residential: Zaibatsu, Scientists (SRS), Rednecks. Industrial: Zaibatsu, Russian Mafia, Hare Krishna — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Each gang is neutral towards one of the other two gangs in its district and at war with the other — [gta.wiki Gangs in GTA 2](https://gta.wiki/w/Gangs_in_GTA_2)
- Per-gang details — [gta.wiki Gangs in GTA 2](https://gta.wiki/w/Gangs_in_GTA_2):

| Gang | District | Turf / base | Colour, emblem | Gang car | Boss (mission giver) | Radio | Character |
|---|---|---|---|---|---|---|---|
| Zaibatsu Corporation | All three | Omnitron HQ (Downtown), The Village (Residential) | Black/grey, yellow "Z" | Z-Type (2nd-fastest gang car) | Trey Welsh (Downtown), Red Valdez (Residential), Uno Carb (Industrial) | Futuro FM | Outwardly legitimate megacorp; narcotics, contract killing, shady politics |
| Loonies | Downtown | Around Sunnyside asylum | Light green, winking smiley | Dementia (microcar) | Elmo | Lithium FM | Escaped/"insane" asylum gang |
| Yakuza | Downtown | J-Lab drug lab | Deep blue, yen sign | Miara | Johnny Zoo | Funami FM | Drug production |
| Scientists (SRS) | Residential | Scientist Research Center | Pale gold, shield | Meteor (fastest gang car) | Dr. LaBrat | Osmosis Radio | Secret research institute: weapons, cloning, genetics, robotics; street members apparently clones |
| Rednecks | Residential | Trailer park in the north-west (Mobile RV Park) | Light blue, Confederate flag | Pickup | Billy Bob Bean | Rebel Radio / KING | Elvis-obsessed; explosives, vehicles, moonshine |
| Russian Mafia | Industrial | Seaport/docks | Red, red star | Bulwark (station wagon, most durable gang car) | Jerkov | KGBH | Contract killing, gun running |
| Hare Krishna | Industrial | Around the Vedic Temple | Orange, flower | Karma Bus | Sunbeam | Heavenly Radio | Not overtly criminal; proselytising |

- Gang-member weapons by anger tier, from the original district scripts (basic / angry / hate) — [Project Cerbera gangs tutorial](https://projectcerbera.com/gta/2/tutorials/gangs):
  - Downtown: Yakuza, Zaibatsu, Loonies all Pistol / Pistol / Pistol.
  - Residential: Rednecks Pistol / Machine Gun / Molotov; Scientists Pistol / Machine Gun / Flamethrower; Zaibatsu Pistol / Dual Pistol / Machine Gun.
  - Industrial: Krishna Pistol / Molotov / Flamethrower; Zaibatsu Pistol / Silenced Machine Gun / Rocket Launcher; Russians Pistol / Shotgun / Machine Gun.
  - Extra scripted "gangs" with the respect system turned off: Residential prison (almagang, unarmed) and police gang (poligang, pistols); Industrial Mad Island gang (islagang, Pistol / Shotgun / Machine Gun, own car model).
- Boss loadouts when they appear in the final jobs: Johnny Zoo — Miara + S-Uzi; Trey Welsh — Z-Type + S-Uzi; Elmo — black Dementia + Flamethrower; Billy Bob Bean — Pickup + Molotovs; Dr. LaBrat — black Meteor + Flamethrower; Red Valdez — Z-Type + Rocket Launcher; Sunbeam — Karma Bus + Flamethrower; Uno Carb — Z-Type + Rocket Launcher; Jerkov — Bulwark + S-Uzi — [Final Job Downtown](https://gta.wiki/w/The_Final_Job!_(Downtown_District)), [Final Job Residential](https://gta.wiki/w/The_Final_Job!_(Residential_District)), [Final Job Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District))
- In script terms rivalry is directional: a "kill reaction" line says gang A's respect for the player rises by N when the player shoots a member of gang B; the reverse relation needs its own line — [Project Cerbera gangs tutorial](https://projectcerbera.com/gta/2/tutorials/gangs)
- Gang cars only spawn inside the matching named gang zone on the map — [Project Cerbera gangs tutorial](https://projectcerbera.com/gta/2/tutorials/gangs)

### Inferences
- Source disagreement on weapon tiers: the gta.wiki gang page summarises e.g. Rednecks as "Machine Guns upgrading to Molotovs" and Russians as "Shotguns upgrading to Machine Guns", omitting the pistol base tier. The script table (three tiers starting at Pistol) is the more primary source.
- Because rivalry is a directed "who gains respect when whom is shot" table, a three-gang district naturally forms a rock-paper-scissors loop: helping any one gang costs you with exactly one other.

### Gaps
- The exact who-hates-whom pairs were not on any page I could read. (Unverified recollection, needs confirmation: Downtown Yakuza hate Zaibatsu, Zaibatsu hate Loonies, Loonies hate Yakuza; Residential Zaibatsu hate Scientists, Scientists hate Rednecks, Rednecks hate Zaibatsu; Industrial Zaibatsu hate Krishna, Krishna hate Russians, Russians hate Zaibatsu.)
- Neighbourhood-level territory maps per gang not found.

## Respect system

### Takeaway
The HUD shows one respect bar per gang in the current district, starting neutral; killing a gang's enemies or completing its jobs pushes the bar up, killing its members or failing its jobs pushes it down. Positive respect gates the harder phone tiers; negative respect makes the gang shoot on sight in its turf with progressively heavier weapons.

### Cited Findings
- A respect meter for each of the district's three gangs is on the HUD, all starting neutral; three coloured lights (green/yellow/red) indicate which phone tiers are currently open to the player — [gta.wiki Respect](https://gta.wiki/w/Respect)
- Gains: completing a gang's mission; killing members of the gang it is at war with. Losses: failing its mission; killing its members; destroying a gang's major assets. Kills with explosives drop respect noticeably faster — [gta.wiki Respect](https://gta.wiki/w/Respect)
- A respect pickup exists that boosts gang respect — [gta.wiki Respect](https://gta.wiki/w/Respect)
- Neutral-to-positive respect allows that gang's missions; a gang that dislikes the player will not offer work. Positive respect also means the gang protects the player from police while wanted — [gta.wiki Respect](https://gta.wiki/w/Respect)
- Negative respect: members open fire when the player is in their territory; in Residential and Industrial they switch to their deadliest weapons at very low respect (e.g. Scientists: machine guns then flamethrowers) — [gta.wiki Respect](https://gta.wiki/w/Respect)
- Script-level mechanics: each gang has a per-kill respect step (set to 1 for all main gangs; 0 disables the system); weapon tiers are "basic" when the bar is at one or two bars negative, "angry" after the player has killed many members, and "hate" when the bar is flashing at the negative extreme — [Project Cerbera gangs tutorial](https://projectcerbera.com/gta/2/tutorials/gangs)
- Tier access: green phones are the easy jobs; yellow need some respect; red need maximum respect — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Working for a gang lowers standing with its chief rival, locking the player out of the rival's jobs and making its members hostile — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- A blue information phone in each gang's territory tells the player which gang that gang hates — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Cheat MADEMAN sets max respect with all gangs — [gta.wiki Cheats in GTA 2](https://gta.wiki/w/Cheats_in_GTA_2)

### Inferences
- The fastest way to open a gang's phones without doing missions is to go kill its enemy gang's members (each kill = +1 step with the hater, -1 step with the victim gang). This creates the core loop: farm one gang's enemies, do its jobs, then repair relations with the next gang by killing the third.
- Downtown is intentionally forgiving (pistols at every anger tier); the same system becomes lethal later purely through the weapon table.

### Gaps
- No source gave the numeric range of the bar (number of segments each side) or the exact bar positions that unlock yellow and red. Sources only say "some respect" and "maximum respect".
- Exact respect change for mission pass/fail not found.

## Missions: payphones, tiers, types, counts, rewards, final stage

### Takeaway
Each gang offers 7 jobs per district via ringing payphones in its turf, colour-coded green (easy), yellow (medium), red (hard) with fixed base payouts that rise per district; 21 gang jobs per district plus an automatic "Final Job" in which all three bosses hunt the player. Missions are optional — the real gate to the next district is the money target.

### Cited Findings
- 67 missions total: Downtown 23 (1 tutorial + 21 gang jobs + final job), Residential 22, Industrial 22 (21 + final job each). 7 jobs per gang per district; Zaibatsu therefore has 21 across the game — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)
- Base payouts by phone colour — Downtown: green $20,000, yellow $40,000, red $60,000. Residential: $30,000 / $50,000 / $70,000. Industrial: $40,000 / $60,000 / $80,000 — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)
- The listing implies a 2 green / 3 yellow / 2 red split per gang (6 green, 9 yellow, 6 red per district) — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)
- Mission rewards are money, respect and a multiplier increase; some jobs also open up new areas, vehicles or weapons — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- None of the missions is mandatory to complete the game; they are a way to earn money — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)
- Mission titles indicate the type mix (all end in "!"): vehicle theft/delivery ("SWAT Van Swipe!", "Bank Van Theft!", "Grand Theft Auto!", "I'd Like A Tank Please, Bob!"), assassination ("Get ZitZaki!", "Sunbeam Contract!", "Karma Assassins!"), sabotage of rival assets ("Destroy J-Lab!", "Power Station!", "Deconstruction Yard!"), robberies ("Bank Robbery!", "Big Bank Job!"), kill-quota jobs ("Taxi Drivers Must Die!", "Yutes Must Die!"), cop-targeting ("Cop Car Crush!", "Officer Down!"), tailing ("Follow That Traitor!"), rescue/escort ("Rooftop Rescue!", "Super Grass Rescue!"), gang-war set pieces ("Gang War A-Go-Go!", "Redneck Attack!") — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)
- Besides gang jobs, the player can do taxi fares and semi-truck jobs as side activities — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Downtown's church has its own ringing phone giving a short tutorial, and spawns a starter car (Schmidt) in the driveway — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- **Final Job (each district)**: starts automatically once all 21 gang jobs (7 per gang) are done. The narrator warns that all three bosses are coming for the player; each arrives in his gang car with a heavy weapon, they may also attack each other, and all three must die. No mission-title card or "mission complete" screen. Reward: +1 score multiplier, then a prompt to return to the church if the money target has been met — [Final Job Downtown](https://gta.wiki/w/The_Final_Job!_(Downtown_District)), [Final Job Residential](https://gta.wiki/w/The_Final_Job!_(Residential_District)), [Final Job Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District))
- After the Industrial bosses die the city goes into a chaos state and the player is told to return to the church to leave Anywhere City for good (game ending) — [Final Job Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District))
- Some mission names differ by platform (e.g. "Who's Mad?" on PC is "Who's Behind You!" on PlayStation) and some missions are missing from the Game Boy Color version — [gta.wiki Missions in GTA 2](https://gta.wiki/w/Missions_in_GTA_2)

### Inferences
- Since doing a gang's jobs tanks respect with its rival, completing all 21 jobs in one district requires repeatedly rebuilding respect; the Final Job is the reward for players who manage all three strings.
- The listed payouts are almost certainly base values that the score multiplier scales (see next section) — the multiplier-building emphasis in guides only makes sense if so. Not directly confirmed by a page I read.
- Payout design is simple and legible: +$20k per colour step, +$10k per district.

### Gaps
- Failure rules (can a failed job be retried? is the phone lost?) were not described in accessible sources. (Unverified recollection: a failed mission cannot be retaken from that phone, so a single failure forfeits that job's reward and the Final Job; confirm.)
- Whether the Final Job is skippable — sources imply yes (missions optional; money target is the gate), but no page said so in those words.
- Whether mission start is by walking onto a ringing phone and whether only one mission can be active at once — not explicitly sourced.

## Progression: money targets, multiplier, bonuses, lives, Wasted and Busted

### Takeaway
Each district has a money (score) target — $1,000,000, $3,000,000, $5,000,000 — and reaching it then returning to the church moves the player on. Money is score; a persistent score multiplier scales earnings and is the main thing put at risk by getting arrested.

### Cited Findings
- Money targets: $1,000,000 to leave Downtown for Residential; $3,000,000 to leave Residential for Industrial; $5,000,000 to finish Industrial and the game. In each case the player is told to return to the Jesus Saves church to move on — [Final Job Downtown](https://gta.wiki/w/The_Final_Job!_(Downtown_District)), [Final Job Residential](https://gta.wiki/w/The_Final_Job!_(Residential_District)), [Final Job Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District))
- Points/money come from any crime (destroying cars, selling vehicles, etc.), with missions paying far more than ambient crime — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Multiplier increases: completing missions (per the general description) and +1 for each Final Job — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2), [Final Job Downtown](https://gta.wiki/w/The_Final_Job!_(Downtown_District))
- Multiplier is the red number to the left of the score and starts at x1; being busted without a Get Outta Jail Free card halves it, rounded down (x3 becomes x1); a multiplier +1 power-up exists in districts 2 and 3; finishing the six green-phone jobs in Downtown is a notable early multiplier boost (snippet only) — [StrategyWiki Gameplay](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Gameplay)
- Wasted (health reaches zero by any cause other than arrest): respawn outside a hospital at full health, without weapons, armour or power-ups, except that a Get Outta Jail Free card is kept (snippet only) — [StrategyWiki Gameplay](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Gameplay)
- Death or arrest costs the player all collected equipment and affects the multiplier — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Extra lives are awarded by side content (most side missions give a life or money) — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Scripted reward types available to bonus events are score, lives, or multiplier — [WikiGTA scripting kill frenzies](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))
- Named score bonuses — [WikiGTA Bonuses (GTA2)](https://en.m.wikigta.org/wiki/Bonuses_(GTA2)):
  - Insane Stunt Bonus: about $1,000 for a big vehicle jump.
  - Back to Front Bonus: $1,000 for driving in reverse for a minute at wanted level 4+.
  - Cop Killa: $5,000 for destroying 20 cop cars.
  - Medical Emergency: $10,000 for quickly destroying a cop car, an ambulance and a fire truck.
  - Elvis Has Left the Building: about $32,000 for quickly killing a line of six Elvis impersonators.
  - Expeditious Execution: $100,000 for quickly killing 20 pedestrians.
  - Genocide: kill 1,000 pedestrians (amount unknown).
  - Wipe Out: $50,000 for destroying at least one of every street vehicle model in the district.
  - Grand Theft Auto: $50,000 for stealing at least one of every street vehicle model (19 models Downtown, 23 Residential, 21 Industrial).
  - Accuracy Bonus: $5,000 for 25 consecutive pedestrian hits with bullets/rockets; the streak resets on a miss or wall hit, but not on hitting a car or on being busted/wasted.
  - Car Jacka: theft-related, condition unknown.
- Cheats confirm the system's knobs: SEGARULZ sets a x10 multiplier, CUTIE1 gives 99 lives, JAILBAIT gives unlimited Get Outta Jail Free cards, ARSESTAR keeps weapons after death — [gta.wiki Cheats in GTA 2](https://gta.wiki/w/Cheats_in_GTA_2)

### Inferences
- The asymmetry is deliberate: dying costs a life and your arsenal; getting busted costs your arsenal and half your multiplier — so arrest is the worse outcome for a high-score run, and the Get Outta Jail Free card is insurance specifically for the multiplier.
- Source tension: Wikipedia says both arrest and death "impact" the multiplier, while the StrategyWiki snippet only attributes halving to arrest. Treat "death also reduces the multiplier" as unconfirmed.
- With a $1M target and $20-60k base job payouts (21 jobs totalling $840k base Downtown), the target is only comfortably reachable via the multiplier or side bonuses.

### Gaps
- Starting number of lives and what happens at zero lives (game over, reload last save) not found in accessible sources. (Unverified recollection: the player starts with 3 lives... some sources say otherwise; confirm with the manual.)
- Exact multiplier rule per mission (every mission +1? only certain tiers?) and any multiplier cap not found.
- Whether the bonus dollar values above are themselves multiplied is not stated.

## Saving: the "Jesus Saves" church

### Takeaway
There is exactly one save point per district, a church with a neon "Jesus Saves" sign; saving costs $50,000 each time, and the church is also the spawn/load point and the place where the player moves on to the next district.

### Cited Findings
- Each save costs $50,000 as a "donation"; the player must hold at least that amount. GTA2 is the only game in the series to charge per save — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- Roughly two or three missions earn enough for a save — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- The player saves by walking into a marked doorway. With enough money the game saves and a preacher voice proclaims another soul saved (voice line on PC only); without it the player is turned away with a "no donation, no salvation" line — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- Finding it: big neon sign whose letters flicker (sometimes reading just "U Save"); organ music is audible nearby; the antenna on top of a TV Van always points toward the church — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves), [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Locations: Avalon in Downtown (large church complex with graveyards, tutorial phone, hidden Machine Gun by a fence); between Morton and Wormley in Residential; Tedium in Industrial (Machine Gun in the hallway to the save point) — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- The church is where a new game and every loaded save begin — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- Game Boy Color has no save: a password is issued after each completed mission — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- PlayStation's Residential church surroundings differ (a car crusher replaces the adjacent Grand Central train station) — [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)

### Inferences
- The save fee is a real trade-off against the money target early on (5% of the Downtown goal per save), pushing players to save between jobs rather than constantly.
- Saving is impossible mid-mission in practice because you must physically travel to the church; no source stated a formal rule.

### Gaps
- Whether saving is blocked during an active mission or while wanted — not sourced.
- Whether the PS1 version saves at the church to memory card with the same fee — not confirmed.

## Side content: Kill Frenzies, tokens, Wang Cars, bonus stages, cheats

### Takeaway
Each district has 20 Kill Frenzies and 50 GTA2 tokens (25 on PS1); Residential adds the Wang Cars hidden-car hunt; on PC, finishing districts unlocks separate arcade bonus stages. All of it feeds lives, money and multiplier.

### Cited Findings
- **Kill Frenzies**: 20 per district, 60 total. Two trigger forms: a green skull pickup on foot (grants a specific weapon) or a specific parked vehicle that starts the frenzy on entry — [gta.wiki Kill Frenzies in GTA 2](https://gta.wiki/w/Kill_Frenzies_in_GTA_2), [gta.wiki Kill Frenzy](https://gta.wiki/w/Kill_Frenzy)
- Objectives are "N targets in T seconds" where targets are pedestrians, vehicles, cops, or cop cars, restricted to the given weapon/vehicle. Time limits are 60, 90, 120 or 180 seconds. Representative Downtown examples: Silenced S-Uzi 25 kills/60s; Tank 20 vehicles/60s; Rocket Launcher 10 vehicles/60s; Fire Truck knock down 20 people/60s; S-Uzi 70 kills/120s; Flamethrower 60 kills/120s; Molotovs 5 kills/60s; Silenced S-Uzi 5 cops/60s; Taxi run over 50 pedestrians/180s — [gta.wiki Kill Frenzies in GTA 2](https://gta.wiki/w/Kill_Frenzies_in_GTA_2)
- Residential frenzies almost all use a flat target of 20 in 60s (exceptions: Furore GT vehicle-gun 100 kills/120s and 75 kills/90s, tank and mine ones at 120s), with heavy use of the ElectroGun and cop/cop-car targets. Industrial raises targets to 30-60 with 60-120s limits and adds Land Roamer, Jagular XK (mines) and Jefferson vehicle frenzies — [gta.wiki Kill Frenzies in GTA 2](https://gta.wiki/w/Kill_Frenzies_in_GTA_2)
- Kill Frenzy reward: an extra life per the wiki's general page; at script level each frenzy can pay score, lives or multiplier (tutorial example: $50,000). The engine tracks passed and failed frenzy counters — [gta.wiki Kill Frenzy](https://gta.wiki/w/Kill_Frenzy), [WikiGTA scripting kill frenzies](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))
- Engine timing: 30 ticks = 1 second (1800 = 1 minute) — [WikiGTA scripting kill frenzies](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))
- **Tokens**: spinning GTA2-logo badges, 50 per district on PC/Dreamcast, 25 per district on PS1 — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- **Wang Cars** (Residential only, Arbo, west of Arbo train station): find eight hidden GT-A1 sports cars; getting into one teleports the player back to the showroom. Finding all eight spawns reward vehicles in the lot: a Tank, an armed Land Roamer, a Fire Truck with a flamethrower instead of a water cannon, four Furore GTs (two with mines, one oil slicks, one machine gun) and a Special Agent Car with machine gun. Not available on PS1 (sign, ramps and routes removed). Page is flagged as unverified — [gta.wiki Wang Cars](https://gta.wiki/w/Wang_Cars); the main article instead says "three special vehicles" — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- **Bonus stages** (PC only per gta.wiki): unlocked by completing districts; two types with three arenas each — destroy ice cream vans, and a time-attack where killing pedestrians/gang members adds time — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Bonus stages are opened by reaching the target score in each area; in the time-attack type the timer resets and a x1-x6 multiplier climbs as kills continue (snippet only) — [StrategyWiki Bonus Stages](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Bonus_Stages)
- **Cheats (PC)**: typed as the player name after first entering GOURANGA. Examples: MUCHCASH ($500,000), IAMDAVEJ ($10,000,000), GODOFGTA (all weapons), LOSEFEDS (no police), RSJABBER (invincibility except water/exploding car), MADEMAN (max respect), CUTIE1 (99 lives), SEGARULZ (x10 multiplier), TUMYFROG / UKGAMER / GINGERRR (level unlocks), plus novelty ones (LASVEGAS all-Elvis peds, NEKKID, FISHFLAP mini cars, BUCKFAST all muggers). Console code lists differ (PS1: BIGSCORE, IGNITION; Dreamcast: SESAME, INFINITY) — [gta.wiki Cheats in GTA 2](https://gta.wiki/w/Cheats_in_GTA_2)
- Garages in Residential can fit vehicle weapons such as mines; EATSOUP ("free shopping") implies paid shops — [gta.wiki Residential District](https://gta.wiki/w/Residential_District), [gta.wiki Cheats in GTA 2](https://gta.wiki/w/Cheats_in_GTA_2)
- Multiplayer (PC): up to six players via Internet/LAN/serial/modem — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)

### Inferences
- Kill Frenzy tuning by district shows a design progression: Downtown is varied and hand-tuned (targets 4 to 80), Residential is formulaic (20 in 60s) but swaps in cop targets, Industrial doubles the quotas.
- Source disagreement on Kill Frenzy reward (always a life vs. configurable score/life/multiplier) and on Wang Cars rewards (three vs. eight vehicles); the scripting source and the dedicated Wang Cars page are more specific but neither is authoritative.

### Gaps
- What collecting all 50 tokens awards — not found.
- Whether a failed Kill Frenzy can be retried — not found. (Unverified recollection: each frenzy is one attempt only.)
- Exact unlock rules and lettering of the bonus stages, and whether Dreamcast has them, not confirmed from a full page.
- Shop types and prices (car resprays, bomb shops, weapon fits, crushers) not researched in depth here.

## HUD and feedback: arrows, pager, announcer, radio

### Takeaway
Sources accessible to me confirm the respect meters, coloured gang arrows pointing at phones, a narrator ("The Guider") and preacher voice, and the radio system (11 stations, 5 per district, gang stations audible only around their turf). Detailed HUD layout, pager behaviour and announcer line lists were not obtainable.

### Cited Findings
- HUD carries gang respect meters, and compass arrows that point to key locations — [gta.wiki HUD](https://gta.wiki/w/HUD)
- Each gang has an arrow colour and a target location (typically its phone) defined in the script; arrow colour indices 1-7 map to Loonie, Yakuza, Zaibatsu, Redneck, Scientist, Krishna, Russian colours; a large pink arrow is the mission-objective arrow — [Project Cerbera gangs tutorial](https://projectcerbera.com/gta/2/tutorials/gangs)
- Arrows for the Zaibatsu point to the nearest Zaibatsu phone where a job is available at the player's current respect (snippet only) — search result citing [gta.wiki](https://gta.wiki/w/GTA_2)
- Wanted level is shown as cop heads (max 4/5/6 by district) — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- The multiplier is the red number left of the score (snippet only) — [StrategyWiki Gameplay](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Gameplay)
- A narrator character, "The Guider", delivers warnings such as the Final Job announcement; the narrator is absent on PS1 and Game Boy Color — [Final Job Industrial](https://gta.wiki/w/The_Final_Job!_(Industrial_District)), [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Voice feedback examples: Kill Frenzies have a dedicated voice that reads the objective in a gleeful tone (e.g. the fire-engine one, telling the player to knock down 20 people in 60 seconds); the church has "saved"/"damnation" preacher lines — [gta.wiki Kill Frenzies in GTA 2](https://gta.wiki/w/Kill_Frenzies_in_GTA_2), [gta.wiki Jesus Saves](https://gta.wiki/w/Jesus_Saves)
- Kill Frenzies display an on-screen timer and a kill counter — [WikiGTA scripting kill frenzies](https://en.m.wikigta.org/wiki/Scripting_Kill_Frenzies_(GTA2))
- Radio: 11 stations in total, 5 receivable in each district; the player can change station in most vehicles (F1 on PC); gang stations only come in within certain areas; emergency vehicles play police-band chatter instead — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2), [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Station list: Head Radio (everywhere), Rockstar Radio, KREZ, Lo-Fi FM, Futuro FM (Zaibatsu, all three districts), Funami FM (Yakuza), Lithium FM (Loonies), Rebel Radio/KING (Rednecks), Osmosis Radio (Scientists), Heavenly Radio (Krishna), KGBH (Russians) — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2), [gta.wiki Gangs in GTA 2](https://gta.wiki/w/Gangs_in_GTA_2)

### Inferences
- With Head Radio and Futuro FM everywhere plus two local gang stations, each district's fifth slot is one of the three commercial stations (Rockstar Radio, KREZ, Lo-Fi FM) — one per district. Which goes where was not confirmed.
- Radio doubles as territory feedback: hearing a gang's station tells you whose turf you are in.

### Gaps
- Pager/message bar: no accessible source described it. (Unverified recollection: mission briefings and tips scroll as text at the top of the screen, bosses' briefings are subtitled text only, and green phones in each gang's colour are marked by arrows at screen edge.)
- Full announcer line list ("Wasted!", "Busted!", frenzy pass/fail calls, multiplier/extra-life calls) not sourced.
- Exact HUD layout (lives, health hearts, armour, weapon icon/ammo, zone-name popup) not sourced.

## Lighting: noon vs. dusk

### Takeaway
There is no day/night cycle; lighting is a fixed mode. PC lets the player choose in video options; consoles are locked to one mode.

### Cited Findings
- No in-game clock. On PC the mode is chosen in Options > Video Settings > Time Set — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Per platform: PC offers noon, dusk and night (per this wiki); Dreamcast is dusk only; PS1 and Game Boy Color are day only — [gta.wiki GTA 2](https://gta.wiki/w/GTA_2)
- Wikipedia shows the Windows version in "dusk" mode — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Map lights are authored objects (the modding tutorials have separate "Lights" and "Lighting" pages), i.e. dusk depends on hand-placed coloured light sources — [Project Cerbera GTA2 index](https://projectcerbera.com/gta/2/)

### Inferences
- The gta.wiki claim of a third "night" mode on PC conflicts with the common description of PC having just two modes (noon and dusk); treat "night" as doubtful/possibly a wiki error or mod feature.
- Noon = flat full-bright rendering (cheaper, used on PS1); dusk = darkened ambient plus dynamic coloured point lights (street lamps, headlights, sirens, explosions), which is the look most associated with the game.

### Gaps
- Technical details of dusk lighting (ambient level, light radius/intensity values, performance cost) not researched.
