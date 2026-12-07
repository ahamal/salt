# GTA: Chinatown Wars — Combat, Weapons and On-Foot Mechanics

Scope: Grand Theft Auto: Chinatown Wars only (DS March 2009; PSP October 2009; iOS January 2010; Android December 2014). Platform differences are flagged inline.

Source access notes for the report writer:
- Read in full: gta.wiki (several pages), gamepressure.com guide pages, Wikipedia, ludo.guide controls page, en.wikigta.org controls page, gta.cz police page, Pocket Gamer review, Kotaku "Frankenreview" round-up, and gta.fandom.com pages (opened in the built-in browser; plain WebFetch is refused there).
- NOT readable (HTTP 403 or tool refusal): IGN review, Eurogamer review, GameSpot review, VideoGamer review, Giant Bomb, grandtheftwiki.com, namu.wiki, TV Tropes, speedrun.com forum, GameFAQs. Anything attributed to those below is **snippet-only** (search-result summary, not the page itself) and is marked as such.
- No official manual scan was located/read. No developer interview with combat-specific commentary was found. Treat both as gaps.
- Fan wikis are the backbone of these notes. Numbers are as reported by them; where two sources disagree, both are given.

---

## 1. Weapon list, slots, ammo, damage character, switching UI

### Takeaway
Chinatown Wars has roughly 24 weapons in a one-weapon-per-category inventory (fist, melee, handgun, SMG, shotgun, assault rifle, heavy, thrown, plus mission-only specials); each category has a cheap/mid/elite tier that shares ammo, and elite tiers are gated behind a $10,000 "Fully Cocked" licence. Thrown weapons are a parallel secondary attack that can be used without putting the gun away, and weapon selection is by a touch-screen icon on DS (Select button on PSP).

### Cited Findings

Categories and roster
- The game is stated to have 24 separate weapons; the category lists on the same pages contain more entries than that when mission-only "special" items are counted, and the page does not reconcile this — [GTA Wiki (Fandom): Weapons in GTA Chinatown Wars](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars); [gta.wiki: Weapons in GTA Chinatown Wars](https://gta.wiki/w/Weapons_in_GTA_Chinatown_Wars). A search-result summary quoted other guides giving "24 weapons across 7 slots" and "23 excluding the fist" (snippet-only) — [gtabase weapons page](https://www.gtabase.com/gta-chinatown-wars/weapons/)
- Unarmed: Fist. Melee: Teaser (stun gun), Night Stick, Baseball Bat, Sword, Chainsaw. Handguns: Pistol, Twin Pistols, Revolver. Shotguns: Shotgun (pump), Stubby Shotgun, Double Barreled Shotgun. SMGs: Micro SMG, SMG. Assault rifles: Assault Rifle, Carbine Rifle. Heavy: Flame Thrower, Minigun, RPG. Thrown: Flashbangs, Molotov Cocktails, Grenades, Proximity Mines. Special (mission items): Crates, Drug Sample, Detonator, Time Bomb/Car Bomb, Sniper Rifle — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)
- The Teaser behaves like a gun but occupies the melee slot — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)
- The Sword is the game's katana equivalent — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)
- The Sniper Rifle cannot be bought or kept; it only appears in certain missions (and, per the rampage list, in some rampages) — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars); [gta.wiki: Rampages in GTA Chinatown Wars](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars)
- Each slot holds one weapon of its type; swapping guns within a type does not lose ammo (ammo is shared within the type) — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)

Per-weapon numbers (magazine / price / ammo per Ammu-Nation delivery are from the Gamepressure guide; "rating" is the in-game AmmuNation.net star rating 1–5 from the Fandom catalogue table)

| Weapon | Magazine | Price | Ammo per order | In-game rating | Character (guide's assessment) |
|---|---|---|---|---|---|
| Pistol | 17 | $200 | 68 | 1 | Medium range, low power, cheap, biggish clip |
| Twin Pistols | 34 | $450 | 24 (as printed in guide; looks like a typo, unverified) | 2 | Double fire rate, same per-shot power, less accurate |
| Revolver | 6 | $1,200 | 102 | 3 | Good range and power, slow, small clip |
| Micro SMG | 50 | $350 | 150 | 2 | Fine vs. pedestrians, weak vs. cars, empties fast |
| SMG | 30 | $1,500 | 120 | 3 | Harder hitting and more controllable than Micro SMG, smaller magazine; good from vehicles |
| Shotgun (pump) | 1 | $600 (Gamepressure) vs. $300 (Fandom catalogue) | 16 | 2 | Deadly point-blank, good vs. cars, reload after every shot |
| Stubby Shotgun | 2 | $800 | 32 | 3 | Wide spread, two quick shots, short/medium range |
| Double Barreled Shotgun | 2 | $1,000 | 32 | 4 | Narrow spread, best range/accuracy/power of the shotguns; fast vehicle killer |
| Assault Rifle | 30 | $2,500 | 120 | 3 | Long range, strong vs. people; not enough for cars/helicopters |
| Carbine Rifle | 50 | $3,500 | 150 | 4 | Similar power, much higher fire rate, bigger clip |
| Flame Thrower | 500 | $6,000 | 3,000 | 3 | Short range area denial; burns the user unless fireproof upgrade is owned |
| RPG | 1 | $8,000 | 8 | 4 | Anti-vehicle/helicopter; poor value per rocket |
| Minigun | 200 | $10,000 | 300 | 5 | Very high fire rate, effective on nearly everything, expensive to feed |
| Flashbangs | – | $150 | 8 | 1 | Brief stun |
| Molotovs | – | $300 | 8 | 2 | Area fire; also the tool for burning security cameras |
| Grenades | – | $350 | 8 | 3 | Longer throw than molotov; ~2 s fuse and bounces |
| Proximity Mines | – | $500 | 8 | 4 | Triggers on anything entering range (including the player) or after ~6 s |
| Teaser | 100-point charge meter | $300 | – | 1 | Continuous shock; recharges when idle |
| Body Armor | – | $500 | – | n/a | – |

Sources for the table: [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3); [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net). Pistol price conflict: a search-result summary quoted Giant Bomb as saying $100 (snippet-only) — [Giant Bomb](https://www.giantbomb.com/games/3030-21100/); contradicted by the $200 in both sources above.

Melee specifics
- Fists: tapping attack three times in rhythm produces a roundhouse kick; sprint + attack together produces a jump/leap kick, which also works while holding other weapons — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3); [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- Baseball bat: every hit knocks the target down, but about three more hits are needed to kill — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Night stick: faster swing than the bat but no knockdown, so victims can run; obtained from police — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Chainsaw: can hit several enemies at once; guide advises rhythmic taps/short bursts rather than holding the button — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Sword: a single slash can kill, including groups; rated the best melee weapon by the guide — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Teaser: fires a wire that attaches to the target and delivers a continuous shock while fire is held; charge meter starts at 100, drains in use and refills when idle; a target shocked long enough catches fire and dies, which gives an immediate one-star wanted level — [GTA Wiki (Fandom): Stun Gun](https://gta.fandom.com/wiki/Stun_Gun)

Thrown and heavy specifics
- Molotovs are aimed more at people on foot than vehicles; an unarmoured vehicle takes a few bottles — [GTA Wiki (Fandom): Molotov Cocktails](https://gta.fandom.com/wiki/Molotov_Cocktails)
- Flashbangs temporarily stun anyone nearby — [GTA Wiki (Fandom): Flashbangs](https://gta.fandom.com/wiki/Flashbangs)
- RPG: hold the target button to lock on before firing — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Shotguns and twin pistols have limited range, so the user ends up close to exploding cars — [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Drive-bys are limited to a pistol or SMG; L switches drive-by side — [ludo.guide controls](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6); [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)

Switching / UI
- DS: weapon selection is on the touch screen (tap the gun icon); PSP: Select button — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars); [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- DS touch screen shows weapons and money on the right-hand side; on PSP the equipped weapon and equipped thrown weapon are shown together in the upper right of the single screen — [ludo.guide controls](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6)
- Thrown weapons act as a secondary attack usable via the touch screen without switching away from the gun — [gta.wiki: GTA Chinatown Wars](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- Gamepressure also says holding the right trigger switches to the next weapon — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3); this conflicts with R being the target button in the controls tables ([GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)) and is probably a translation error. Unverified.

### Inferences
- The design is "one gun per class, three tiers per class, shared ammo pool per class": buying lots of the cheap tier is an ammo-efficient way to feed the elite tier (a search summary attributes this tip to Grand Theft Wiki, snippet-only).
- The in-game 1–5 star rating is the only "damage stat" the game exposes; no source gave hit-point damage, fire rate, or range in units.
- There is no radial weapon wheel in the modern sense; DS uses a touch panel and PSP a button-opened selector. Having the thrown weapon on its own input (parallel to the gun) is the notable piece of UI design.

### Gaps
- No numeric damage, rate of fire, range or lock-on distance per weapon was found in any readable source.
- Which weapons are strict one-hit kills is only described qualitatively (sword; shotgun point-blank).
- Maximum carried ammo per class not found.
- Exact number of "slots" (6 vs 7) is not consistently stated.
- Mobile weapon-select UI details not found.

---

## 2. Targeting: lock-on, target switching, free aim, thrown weapons, sniping

### Takeaway
Gun combat is built on a hold-to-lock auto-target (R) with a cycle button (L) and manual left/right target switching; melee locks on automatically; thrown weapons are free-aimed in any direction and distance (touch screen on DS/mobile, analog stick on PSP). The lock-on is the most-criticised part of the game: it sometimes picks vehicles or bystanders over the obvious threat.

### Cited Findings
- Controls (DS / PSP style 1 / PSP style 2): Target = R on all; Cycle targets = L on all; Manually switch targets = L + D-pad left/right (DS), D-pad left/right (PSP style 1), L + analog left/right (PSP style 2); Attack/fire = A (DS) / Circle (PSP) — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- WikiGTA's DS table describes R as "auto-aim" and the D-pad as "free-aim" (i.e., without lock held, shots go where the character faces) — [WikiGTA: Controls](https://en.wikigta.org/wiki/Controls_(GTA_Chinatown_Wars))
- A search summary reported that one ROM-site controls listing gives L as "target people", conflicting with R above (snippet-only, low reliability) — [ROMLibrary listing](https://romlibrary.com/games/grand-theft-auto-chinatown-wars-eu)
- The lock-on is described as basic with variable results; it sometimes locks onto vehicles instead of enemies. Melee weapons lock on automatically — [GTA Wiki (Fandom): GTA Chinatown Wars](https://gta.fandom.com/wiki/Grand_Theft_Auto:_Chinatown_Wars); [gta.wiki](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- Thrown projectile aiming: DS = touch the lower screen to place a pointer, release to throw; PSP style 1 = L + analog stick to aim, Circle to throw; PSP style 2 = analog stick to aim, Circle to throw — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars); CVG as quoted in [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)
- On DS, iOS and Android the touch screen lets molotovs/flashbangs be thrown at a chosen distance in any direction; on PSP they are thrown with the normal attack button — [GTA Wiki (Fandom): Molotov Cocktails](https://gta.fandom.com/wiki/Molotov_Cocktails); [GTA Wiki (Fandom): Flashbangs](https://gta.fandom.com/wiki/Flashbangs)
- The same aim input is used in vehicles to aim projectiles / rotate a turret (L + D-pad left/right or touch screen on DS) — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- RPG requires holding the target button to lock on — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Centre camera = L on DS (same button as cycle targets), D-pad up on PSP style 1, L + D-pad up on PSP style 2 — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- Sniper rifle is a mission/rampage-only weapon preceded by an assembly minigame (see section 7) — [GTA Wiki (Fandom): Weapons](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)

### Inferences
- Because DS has no second stick, "aim" is effectively binary: lock (R) or shoot along facing. Target quality therefore depends entirely on the target-selection heuristic, which is exactly where reviewers found fault.
- L doing double duty (centre camera when not locked, cycle target when locked) fits the reports of the camera moving unexpectedly during targeting.
- The thrown-weapon system is the only true free-aim with distance control, and it is on a separate input from the gun; this is the more interesting mechanic for a twin-stick-capable original game.

### Gaps
- No readable source describes the lock-on indicator's appearance, whether it changes colour with target health, lock-on range per weapon, or the priority rules (nearest vs. facing vs. hostile-first). The brief's "health colour" question is unanswered.
- Whether the player can fire while sprinting, and any accuracy/spread rules for moving vs. standing, were not found.
- Sniping-mode view and controls (scope view, zoom) not described in any readable source.
- iOS/Android targeting scheme (tap-to-target? auto-target?) not found.

---

## 3. Defensive moves: roll, cover, blocking, melee combos, stealth

### Takeaway
The only confirmed defensive move is a roll on its own face button; melee has a small move set (single hit, three-hit roundhouse, sprint+attack jump kick). No readable source describes a cover system, melee blocking, or stealth takedowns in Chinatown Wars.

### Cited Findings
- Roll = Y (DS) / Square (PSP) — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars). StrategyWiki labels the same button "Roll / Jump"; WikiGTA labels Y simply "Jump" — [StrategyWiki: Controls](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Controls); [WikiGTA: Controls](https://en.wikigta.org/wiki/Controls_(GTA_Chinatown_Wars))
- A search summary cited a fan guide giving B + Y as a "diving roll" (snippet-only; original page not read) — [GameFAQs board thread](https://gamefaqs.gamespot.com/boards/950922-grand-theft-auto-chinatown-wars/45033472)
- When on fire, pressing Y makes the player drop and put the flames out — [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Roundhouse = tap attack three times; Jump kick = sprint + attack (B + A on DS, Cross + Circle on PSP) — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- Melee weapons auto-lock onto a target — [gta.wiki](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- The mission "Under the Gun" is a fighting tutorial with Ling Shan and also introduces dumpster searching — [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars); [GTA Wiki (Fandom): Dumpsters](https://gta.fandom.com/wiki/Dumpsters)

### Inferences
- The Y/Square button is context-sensitive: roll in open ground / during combat, hop or vault when an obstacle is in front. This explains the three different labels for one button.
- Roll doubling as "extinguish self" makes it a general-purpose panic button.
- The absence of cover or block in every controls table read suggests neither exists as a dedicated mechanic; survival is movement, roll and armour.

### Gaps
- No source confirmed or denied a cover system, melee block, or stealth kills; absence from control lists is the only evidence.
- Whether the roll grants invulnerability frames or breaks enemy aim is not documented.
- Roll distance, recovery time and cooldown not found.

---

## 4. Traversal: sprint, stamina, jumping, climbing, swimming, verticality

### Takeaway
On-foot traversal is light: sprint with a fatigue limit (removable via a side-mission reward), a context jump/vault that handles fence-hopping, and unlimited swimming. Nothing read suggests ladders or significant rooftop play; the fixed-pitch rotatable camera even hides the player under structures.

### Cited Findings
- Sprint = B (DS) / Cross (PSP); sprinting causes fatigue; infinite sprint is unlocked by a gold medal in the Paramedic (ambulance) missions — [ludo.guide controls](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6); [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars). Corroborated by a search summary of the iGrandTheftAuto checklist (snippet-only) — [iGrandTheftAuto 100% checklist](https://www.igrandtheftauto.com/gtacw/guides/100-percent-completion-checklist)
- Movement is D-pad on DS (digital, 8-way) and analog stick on PSP; PSP offers two control styles, one of which moves with the D-pad — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)
- Game Informer's review singles out fence-hopping (with carjacking and cab hailing) as handled cleanly — Game Informer as quoted in [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)
- Jump is on Y per WikiGTA and StrategyWiki ("Roll / Jump") — [WikiGTA](https://en.wikigta.org/wiki/Controls_(GTA_Chinatown_Wars)); [StrategyWiki](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Controls)
- Swimming: the player can swim and may stay in the water indefinitely (no stamina/drowning timer, unlike Vice City Stories or GTA IV); there is no diving — [GTA Wiki (Fandom): Swimming](https://gta.fandom.com/wiki/Swimming)
- Swimming with a wanted level of two stars or more brings a Coast Guard launch after the player — [GTA Wiki (Fandom): Wanted Level in GTA Chinatown Wars](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- Driving a car into water triggers a "save yourself" escape minigame: break the window and swim out before the car sinks; the opening mission "Yu Jian" uses this — [StrategyWiki: Minigames](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Minigames); [GTA Wiki (Fandom): Swimming](https://gta.fandom.com/wiki/Swimming)
- Entering a vehicle = X / Triangle; holding it hails a taxi (or whistle into the DS microphone); bailing from a fast vehicle is possible but injures the player — [GTA Wiki (Fandom): Controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars); [ludo.guide](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6)
- The mission "Stealing the Show" has the player riding on the back of a moving delivery truck and throwing cargo off it — [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars); Pocket Gamer also mentions hurling boxes at pursuing vehicles — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)
- Camera: a rotatable aerial camera angled down at the action (not pure top-down); the player becomes invisible when passing under buildings/structures — [GTA Wiki (Fandom): GTA Chinatown Wars](https://gta.fandom.com/wiki/Grand_Theft_Auto:_Chinatown_Wars); [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)

### Inferences
- On-foot play is essentially planar. Verticality exists in the world model (bridges, elevated structures, a twin-pistol pickup on a lake island) but no source describes climbing ladders, fire escapes or rooftop routes as player mechanics.
- Unlimited swimming means water is a slow-but-safe escape route rather than a hazard, with the Coast Guard as the counter-pressure.

### Gaps
- No source states whether the player can climb onto vehicles, climb ladders, or reach rooftops on foot.
- Falling damage: not described anywhere readable.
- Sprint duration before fatigue, and the fatigue penalty, are not quantified.
- Maximum vault/climb height not found.

---

## 5. Health and armour model

### Takeaway
Classic two-bar model with no regeneration: a green health arc and a blue armour arc around the radar, refilled only by pickups, food, saving, ambulances, scratch-card prizes and police vehicles. Three gold-medal side-mission rewards permanently modify it (double armour capacity, fire immunity, infinite sprint).

### Cited Findings
- HUD: health is a green semicircular bar on the left half of the radar ring and armour a blue one on the right half (GTA IV style). On DS this sits on the touch screen; an option can also show health/armour on the top screen — [GTA Wiki (Fandom): Health](https://gta.fandom.com/wiki/Health); [ludo.guide](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6)
- Health sources: first-aid pickups (green cross) restore 100%; entering an ambulance restores 20%; scratch-card food prizes restore 100% (sandwich/burger) or 50% (fries); sleeping/saving at a safehouse restores some; a hot dog from a street stand restores some — [Gamepressure: Health, Armor and Weapons](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0); [GTA Wiki (Fandom): Health](https://gta.fandom.com/wiki/Health)
- Green dumpsters can contain a burger or hot dog that heals to full (or mouldy versions that do nothing) — [GTA Wiki (Fandom): Dumpsters](https://gta.fandom.com/wiki/Dumpsters)
- Armour sources: world pickups; Ammu-Nation scratch cards; buying it on AmmuNation.net for $500 (unlocked after "Carpe 'Dime'"); hijacking a police van — the NOOSE Enforcer gives full armour on entry — [Gamepressure](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0); [GTA Wiki (Fandom): Body Armor](https://gta.fandom.com/wiki/Body_Armor); [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net)
- Armour is described as reverting to pre-GTA IV behaviour (a general buffer in front of health) — [GTA Wiki (Fandom): Body Armor](https://gta.fandom.com/wiki/Body_Armor)
- Upgrades: Vigilante (police car missions) reward doubles the armour bar's capacity ("bullet shield"); Firefighter reward makes the player immune to flames, which the guide says is needed to use the flamethrower without burning yourself; Paramedic gold gives infinite sprint — [Gamepressure: Health, Armor and Weapons](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb); [ludo.guide](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6)
- Fire: a burning player can press the roll button to drop and extinguish — [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Explosions: exploding cars are a hazard to players using short-range weapons; proximity mines trigger on the player too — [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb); [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Water: no drowning timer on foot — [GTA Wiki (Fandom): Swimming](https://gta.fandom.com/wiki/Swimming)

### Inferences
- No source mentions passive health regeneration, and the wiki's Health article credits GTA V with introducing regeneration, so Chinatown Wars almost certainly has none.
- The game layers many small, diegetic heal sources (food, ambulances, saving, scratch cards, dumpsters) instead of regeneration; armour is tied to police vehicles, which creates a risk/reward loop during chases.

### Gaps
- Numeric health/armour totals and per-weapon damage against them not found.
- Hospital respawn rules (cost, weapon loss on Wasted/Busted) not found in readable sources.
- Hot dog price and exact heal amount not found.
- Falling and vehicle-impact damage rules not found.

---

## 6. Acquiring weapons

### Takeaway
Weapons come primarily from an in-PDA web shop (AmmuNation.net) that delivers a crate to the nearest safehouse, with stock unlocked by story progress and a $10,000 premium licence; free alternatives are red weapon dumpsters, world pickups, DIY molotovs at petrol stations, and enemy/police drops.

### Cited Findings
- AmmuNation.net replaces physical gun shops. It unlocks after the mission "Pimp His Ride" and is opened from the PDA (pause screen), not from the safehouse laptop. Categories: Handguns, Submachine Guns, Shotguns, Assault Rifles, Heavy Weapons, Projectiles, plus Miscellaneous (Teaser, Body Armor, licence) — [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net)
- Order flow: pick category, pick item (money deducted, item goes to basket), confirm basket. Two emails follow: order confirmation, then delivery notice. A white "A" appears on the radar at the nearest safehouse; a branded box with a blue blip sits there, and walking into it equips everything ordered (including armour) at once — [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net)
- Unlock order by mission: Pistol and Teaser ("Pimp His Ride"); Micro SMG ("Whack the Racers"); Shotgun, Flashbangs, Body Armor ("Carpe 'Dime'"); Twin Pistols and Stubby Shotgun ("Copter Carnage"); Molotovs ("Trail Blazer"); Assault Rifle and Grenades ("Street of Rage"); Flame Thrower ("Scrambled"); RPG ("Evidence Dash"); Minigun ("Rat Race" plus the licence) — [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net)
- "Fully Cocked License": $10,000, available after "The Offshore Offload"; gates the Revolver, SMG, Double Barreled Shotgun, Carbine Rifle, Proximity Mines (and Minigun) — [GTA Wiki (Fandom): AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net); [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- A GameStop pre-order code unlocked all Ammu-Nation weapons early and gave $10,000 — [gta.wiki](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- Liberty City Gun Club (near Francis International Airport): a physical location where some weapons can be bought and where five timed shooting courses (one per firearm class) award medals; gold in all five gives a discount on Ammu-Nation purchases. Scoring: red hostile dummies (which shoot back) +500, blue friendly dummies −1,000, yellow bonus target +2,000, and +100 per second left if all reds are cleared. Story missions list "Liberty City Gun Club: Grenades / MP5 / Pump Shotgun" as rewards, i.e. courses unlock progressively — [GTA Wiki (Fandom): Liberty City Gun Club](https://gta.fandom.com/wiki/Liberty_City_Gun_Club); [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars)
- Dumpsters: introduced in "Under the Gun". Red dumpsters are Triad emergency weapon caches containing one of: Pistol, Micro SMG, Shotgun, Stubby Shotgun, Assault Rifle, 3 Flashbangs, 3 Grenades, or a Sword. Green dumpsters contain junk, $10, food (full heal) or small amounts of drugs. After searching, a dumpster stays open and empty for a while before refilling — [GTA Wiki (Fandom): Dumpsters](https://gta.fandom.com/wiki/Dumpsters)
- A specific red dumpster behind Hsin's penthouse provides the Sword in "By Myriads of Swords"; a bin in southern Algonquin offers a sword after "Under the Gun" (per guide) — [GTA Wiki (Fandom): Dumpsters](https://gta.fandom.com/wiki/Dumpsters); [Gamepressure](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0)
- World pickups: chainsaw at construction sites; baseball bat at sports fields/parks; twin pistols on a small island in a lake in northern Algonquin; Micro SMG in northern Algonquin; shotgun in Broker; grenades scattered around — [Gamepressure](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0)
- Night stick comes from police — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Molotovs can be made at any filling station marked on the radar; the guide puts the yield at roughly 15 for about $200 versus $300 for 8 online — [GTA Wiki (Fandom): Molotov Cocktails](https://gta.fandom.com/wiki/Molotov_Cocktails); [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Rampages hand the player a specific weapon with ample ammo for the duration — [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- After "Carpe 'Dime'" the player can steal gang Burrito vans for drugs — [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars)

### Inferences
- Mail-order delivery makes re-arming a planned, between-fights activity, while dumpsters and pickups cover mid-session emergencies. The crate-at-safehouse design also avoids building shop interiors.
- The licence is a mid-game money sink that converts drug-trade profit into combat power.

### Gaps
- Ammo-truck / security-van robberies yielding weapons, and weapons found in drug-dealer or warehouse-raid crates, were not confirmed by any readable source (warehouse raiding exists as a feature but its loot table was not read).
- Delivery delay (time between order and box appearing) not quantified.
- Gun Club medal score thresholds table was truncated before it could be read.
- Whether enemies drop their guns as pickups is not explicitly stated.

---

## 7. Combat-adjacent minigames and their PSP/mobile adaptations

### Takeaway
On DS, several combat-supporting actions are short stylus minigames (dumpster search, molotov filling, sniper assembly, bomb/van defusal, escaping a sinking car). PSP replaced stylus gestures with analog-stick/shoulder-button or QTE-style inputs, generally judged less precise; iOS/Android re-adapted them for capacitive touch on top of the PSP content.

### Cited Findings
- Only two weapons have minigames: sniper rifle (assembly) and molotov (making) — [GTA Wiki (Fandom): Weapons](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)
- Dumpster search (DS): trash bags appear on the touch screen and are grabbed and flung out with the stylus until the item is revealed, while the top screen shows Huang doing it; cockroaches crawl out and can be squashed (counted in stats). Started/cancelled with Select — [StrategyWiki: Minigames](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Minigames); [GTA Wiki (Fandom): Dumpsters](https://gta.fandom.com/wiki/Dumpsters); [ludo.guide](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-6)
- Molotov making (DS): timed; aim the fuel nozzle into a bottle with the stylus, then stuff a rag in; make as many as possible before time runs out — [StrategyWiki: Minigames](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Minigames); [GTA Wiki (Fandom): Molotov Cocktails](https://gta.fandom.com/wiki/Molotov_Cocktails)
- Molotov making (PSP): uses a button combination instead of the stylus — [GTA Wiki (Fandom): Molotov Cocktails](https://gta.fandom.com/wiki/Molotov_Cocktails). A search summary of GameSpot's PSP review says the analog-stick version feels less accurate, spilling more fuel and yielding fewer molotovs, while hot-wiring and dumpster searching (analog stick + shoulder buttons) still work well enough (snippet-only) — [GameSpot review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/)
- Sniper rifle: built from parts on the touch screen before sniping missions; may also need repair at other times — [StrategyWiki: Minigames](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Minigames). PSP version (snippet-only): each part is shown in turn and the stick is rotated as arrows indicate — [GameSpot review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/); a speedrun forum post describes quarter-circle stick motions after opening the case (snippet-only) — [speedrun.com forum](https://www.speedrun.com/gtacw/forums/hgwqe)
- Sinking-car escape: smash the window and swim out before the car sinks — [StrategyWiki: Minigames](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Minigames)
- Defusal: the mission "Bomb Disposal" has the player disarm bombs in three vans — [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars)
- Other stylus actions noted by reviewers: cutting into a police van with a blowtorch, scanning the sea for sunken cargo, scratch cards, tattooing — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)
- PSP generally converts touch minigames to simpler QTE-style inputs; iOS/Android are based on the PSP version with minigames re-adapted for capacitive touch — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars); [gta.wiki](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- Pocket Gamer judged the touch features integrated rather than bolted on — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)

### Inferences
- The minigames are short interrupts that give physicality to resupply; their quality depended on direct-pointing input and degraded when mapped to sticks/QTEs.
- For a non-touch original game, the transferable idea is "brief, skill-scaled resupply action" (yield depends on performance, as with molotov count), not the specific gestures.

### Gaps
- Molotov minigame time limit and cost not confirmed beyond the guide's "about 15 for $200".
- iOS/Android-specific gesture details for dumpster, molotov and sniper assembly were not found.
- Whether the world keeps running (player vulnerable) during minigames was not stated.

---

## 8. Enemy, gang and police AI on foot

### Takeaway
Police escalation is well documented: nightsticks and arrest at one star, lethal force from two, NOOSE with Micro SMGs and a helicopter at three, FIB at four, more aggressive at five, army with assault rifles and firing tanks at six — and stars are shed by wrecking pursuing cars rather than by hiding. Gang and pedestrian on-foot behaviour is barely documented in readable sources.

### Cited Findings
- 1 star: any patrol chases and tries to arrest on sight; foot officers use the nightstick; cars follow at relatively low speed. Triggers include attacking civilians, damaging vehicles, hitting a police car, firing a weapon in public, carjacking/stealing a parked car, driving with an alarm sounding, and running a toll booth — [GTA Wiki (Fandom): Wanted Level in GTA Chinatown Wars](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- 2 stars: officers shoot to kill more often; cars actively chase, overtake and try to run the player off the road; Coast Guard launch pursues swimmers. Triggered by wounding/killing an officer, a random drug-deal bust, or continued collateral damage — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- 3 stars: police helicopter, roadblocks of cruisers, and NOOSE tactical units in heavy Enforcer vans (harder to disable), armed with Micro SMGs — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- 4 stars: more Enforcers and cruisers plus FIB Ranchers (faster, slightly easier to disable), FIB agents using Micro SMGs — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars). The gta.cz article instead places the FBI at 5 stars — [gta.cz](https://www.gta.cz/eng/chinatown-wars/article/about-police-in-chinatown-wars/)
- 5 stars: larger numbers, more aggressive on foot and on the road — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- 6 stars: army; soldiers on foot carry assault rifles and Rhino tanks use their turrets, with no regard for collateral damage; tanks are best defeated by luring them into water — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)
- Losing stars: stars decay over time out of sight, can be cleared at a Pay 'n' Spray out of police view, or removed by disabling as many police cars as the current star count (ram them or make them crash). Destroying them with weapons counts as retaliation and does not count. After a short delay the level drops and the player is on "probationary" (flashing) stars for a period. At one star, switching vehicles out of sight also works — [GTA Wiki (Fandom)](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars); [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)
- One solid hit that crashes a police car ends that car's pursuit — [gta.cz](https://www.gta.cz/eng/chinatown-wars/article/about-police-in-chinatown-wars/)
- Police are not over-zealous: accidental minor contact with a patrol car is ignored — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)
- Killing someone with the Teaser gives an instant one-star level — [GTA Wiki (Fandom): Stun Gun](https://gta.fandom.com/wiki/Stun_Gun)
- Friendly AI: rampages supply one or more Triad henchmen who fight alongside the player; some rampages put a gunman in the back seat while the player drives — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Gangsters carry pistols but not twin pistols; night-stick hits do not knock pedestrians down, letting them flee — [Gamepressure: Arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)
- Gun Club target dummies marked red shoot back, used as stand-ins for hostile AI in training — [GTA Wiki (Fandom): Liberty City Gun Club](https://gta.fandom.com/wiki/Liberty_City_Gun_Club)
- Destroying security cameras (with molotov or grenade) lowers the chance of being busted in drug deals and improves prices — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)

### Inferences
- The wanted system rewards aggression with vehicles (takedowns) rather than gunplay, which pushes police encounters toward driving and keeps on-foot shootouts mostly for gang missions and rampages.
- Enemy variety on foot is weapon-tier based (nightstick, pistol, Micro SMG, assault rifle) rather than behaviour based, as far as sources show.

### Gaps
- No readable source describes gang-member AI on foot (whether they use cover, flank, rush with melee, flee at low health), gang hostility on turf, or how pedestrians react to gunfire.
- Arrest ("Busted") trigger conditions and penalties not found.
- Enemy accuracy/damage scaling by type not found.

---

## 9. Rampages, scoring, medals and replayability

### Takeaway
Rampages are 90-second score attacks with a fixed weapon and AI allies; points come from gang kills and vehicle kills, with a chain multiplier for rapid consecutive kills, graded bronze/silver/gold per rampage. The same three-medal grading is applied to replayable story missions (by time), Gun Club courses and service side-missions, with gold in the latter giving permanent on-foot perks.

### Cited Findings
- Count: 30 rampages on DS and mobile, 35 on PSP (five PSP-exclusive). They appear as white skull pickups and must be collected on foot outside a mission; vehicle-based ones start by entering a nearby parked pickup — [gta.wiki: Rampages in GTA Chinatown Wars](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Every listed rampage has a 1:30 time limit — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars)
- Objective: reach a target score by killing rival gang members and destroying their vehicles with the supplied weapon, alongside Triad henchmen — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars)
- Weapons used across rampages: Assault Rifle, Carbine Rifle, Chainsaw, Flamethrower (paired with grenades or molotovs), Pump/Double Barreled/Stubby Shotgun, Sword, RPG, Minigun, Twin Pistols, Micro SMG, SMG, Sniper Rifle, Grenades, Fists; plus "driver with a shooter in the back seat" variants — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Scoring: consecutive quick kills ("chain kills") raise a multiplier and give large score boosts; grouping enemies helps. One drive-by rampage is quoted at 25 points per ordinary gangster and 100 per gang boss car — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Chain detail (snippet-only, and the original guide author hedges it): the chain ends after roughly 3–5 seconds without a kill, chain points are multiplied by its final length, and killing police or non-gang cars does not extend it; proximity mines help keep a chain alive — [ludo.guide rampage pages](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-71)
- Example thresholds (bronze / silver / gold), DS and PSP: Twin Pistols at Firefly Island 900 / 2,750 / 4,800; Assault Rifle at Northwood 1,000 / 3,065 / 5,525; RPG at The Meat Quarter 1,340 / 3,200 / 4,100; Fists at Boulevard bronze 300, gold 1,800; back-seat-shooter rampages bronze 400, gold 1,250; flamethrower rampages bronze 990, gold 3,000; Minigun at Beach Gate bronze 1,340, gold 4,800 — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Mobile ports lower many targets for touch controls, e.g. Firefly Island Twin Pistols 900 / 2,700 / 3,600 and Northwood Assault Rifle 1,000 / 2,000 / 3,000 — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars)
- Retry and feedback: after completing or failing, the rampage can be restarted immediately at its spawn point; the pickup icon changes to show the best result (none/bronze/silver/gold). Bronze on all is required for 100%; payout scales with result — [gta.wiki: Rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars); [Gamepressure: Rampages part 1](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)
- Rampages give an assigned weapon and bonus multipliers for fast kills — [gta.wiki: GTA Chinatown Wars](https://gta.wiki/w/Grand_Theft_Auto:_Chinatown_Wars)
- Mission replay (snippet-only): story missions are replayed from the whiteboard in a safehouse, are timed, and award bronze/silver/gold by completion time; a fan guide says replays give no reward beyond the medal — [GameFAQs Mission Replay Guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/57086)
- Gun Club courses use the same medal structure with a time bonus of 100 points per second remaining — [GTA Wiki (Fandom): Liberty City Gun Club](https://gta.fandom.com/wiki/Liberty_City_Gun_Club)
- Gold-medal perks (snippet-only for the exact wording): Vigilante = double armour capacity; Firefighter = fireproof on foot; Paramedic = infinite sprint. 100% does not require golds and gives no reward — [iGrandTheftAuto 100% checklist](https://www.igrandtheftauto.com/gtacw/guides/100-percent-completion-checklist); corroborated by [Gamepressure](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0)
- Mission count: 65 in total (58 main, 5 PSP extras, 2 downloadable via Social Club) — [GTA Wiki (Fandom): Missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars)

### Inferences
- A consistent three-tier medal layer across rampages, missions, courses and service jobs is the game's replay engine; bronze is the completion bar and gold is mastery, with only a few golds granting gameplay perks.
- Fixed 90-second length, instant retry at the spawn point and an icon that shows best medal make rampages a tight "one more go" loop.
- The chain multiplier rewards routing and crowd-grouping weapons (flamethrower, explosives, sword/chainsaw) over raw accuracy.

### Gaps
- Exact chain multiplier formula and timeout are unverified (single hedged fan source, snippet-only).
- Full silver thresholds for all rampages and the per-kill base points per weapon were not collected.
- Mission replay medal thresholds and Social Club leaderboard details not read directly.

---

## 10. Reviewer and developer commentary on top-down combat feel

### Takeaway
Critics loved the game overall (Eurogamer 10/10 on DS) but consistently described on-foot combat as the weakest, "fiddly" part: lock-on that does not reliably pick or cycle to the obvious target, thrown weapons that demand too many simultaneous inputs, and a camera that lets scenery hide the player. Praise went to responsiveness, the integration of touch actions, and chase-driven mayhem rather than to gunplay.

### Cited Findings
- Eurogamer (as excerpted by Kotaku): combat can be fiddly; the lock-on does not always cycle to the obvious target; throwing molotovs/grenades seems to need more fingers than the reviewer has; scenery sometimes hides Huang even though L re-centres the camera — [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)
- Eurogamer scored the DS version 10/10 and framed it as GTA as it first was, with later refinements — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)
- Pocket Gamer: on-foot controls (run button, lock-on in combat, X to jump in and out of passing vehicles) respond with alacrity but on-foot play is on the fiddly side; the one weakness is targeting among multiple enemies in larger gang firefights — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)
- Game Informer (via Kotaku): controls map closely to the console games; carjacking, fence-hopping and cab-hailing are handled cleanly; the restricted overhead view does not hurt driving even at speed — [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)
- CVG (via Kotaku): throwing is done by positioning a pointer on the lower screen — [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)
- Fan-wiki consensus: lock-on yields variable results and sometimes grabs vehicles instead of enemies; the camera angle makes the character unseeable under structures — [GTA Wiki (Fandom): GTA Chinatown Wars](https://gta.fandom.com/wiki/Grand_Theft_Auto:_Chinatown_Wars)
- Snippet-only (pages not readable): VideoGamer called the lock-on slightly fiddly but learnable and the on-foot camera movement odd — [VideoGamer review](https://www.videogamer.com/reviews/20091019170733-grand-theft-auto-chinatown-wars-review/); a Kotaku preview said the overhead camera could pan over a nearby building and block the view — [Kotaku preview](https://kotaku.com/ten-minutes-with-grand-theft-auto-chinatown-wars-5148231); a MobyGames user review called lock-on very erratic, picking pedestrians or cars over nearby thugs — [MobyGames reviews](https://www.mobygames.com/game/39788/grand-theft-auto-chinatown-wars/reviews/)
- Digit's PSP review found the game a bit too easy — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)
- Pocket Gamer praised police chases for their escalating mayhem and said evasion is a major source of fun — [Pocket Gamer review](https://www.pocketgamer.com/gta-chinatown-wars/review/)

### Inferences
- The recurring complaints share one root: with a single digital direction input, the game must guess the intended target, and it guesses by rules players found opaque (vehicles and civilians are eligible). An original game with twin-stick or mouse aim avoids this; if lock-on is kept, hostile-first priority, exclusion of neutral objects, and a clear visible target marker are the lessons.
- A camera that auto-rotates during action plus tall geometry in an angled view creates occlusion; cut-away/fade of occluders or a steeper pitch during combat are the obvious mitigations.
- Reviewers' enthusiasm centred on driving and the takedown-based wanted system, implying that in this game combat "feel" came more from vehicles and systemic chaos than from shooting.

### Gaps
- IGN, Eurogamer, GameSpot, Edge and TouchArcade reviews could not be opened; only second-hand excerpts are cited.
- No developer interview commentary (Rockstar Leeds) on targeting, camera or combat design was found.
- No source discusses how mobile touch controls changed combat feel beyond lowered rampage targets.
