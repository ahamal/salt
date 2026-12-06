# Chinatown Wars turns pursuers into prey

Grand Theft Auto: Chinatown Wars (Rockstar Leeds with Rockstar North; DS March 2009, PSP October 2009, iOS January 2010, Android December 2014) refines the top-down city game by answering each weakness of the overhead view with an optional assist instead of a simpler simulation, and by rebuilding the police system so that the player fights a chase with the car instead of hiding from it. Its camera is a tilted, auto-rotating chase view with a one-button recentre and a speed-linked look-ahead; its driving adds a subtle, switchable road-alignment assist; its combat is hold-to-lock plus a separate, arc-aimed throw. Its signature rule is that **at N wanted stars the player must wreck N pursuing police vehicles by ramming or baiting them into crashes to drop to N-1 stars, and weapon kills do not count**. Rockstar Leeds president Gordon Hall said the change was made because hiding and lying low did not suit a pick-up-and-play handheld. The city is GTA IV's Liberty City minus Alderney, re-authored for the camera (street widths changed, stacked roads rethought, an arrow marking a hidden player) and saturated with countable, map-tracked activities that feed a turf-priced drug economy. Reviewers scored it 93 (DS), 90 (PSP) and 91 (iOS) on Metacritic and called its chases the best in the series, while faulting three things a successor can fix: a lock-on that grabs vehicles or bystanders, scenery that hides the player, and a short forward view at driving speed. The evidence is strong on rules, counts, prices and button mappings and almost empty on tuning constants (camera pitch, assist strength, lock-on range, timers), none of which were found in any source.

## How to read the evidence labels

No official manual, developer postmortem or conference talk was read by the researchers, and several major reviews (IGN, Eurogamer, Edge, Giant Bomb, TouchArcade) could not be opened. The report therefore keeps five grades of claim apart. Unlabelled statements were **read on the cited page**; the citation shows whether that page is a developer interview, a press review or a fan wiki, and counts and prices cited to a wiki alone should be read as fan-documented. **Single source** or **fan wiki** marks a figure that rests on one fan guide or wiki page and is contested, unusually specific or uncorroborated. **Snippet only** marks a claim seen only in a search-result excerpt of a page that was not opened. **Inference** marks the researchers' interpretation, or a design recommendation derived from the evidence. **Unknown** means no source gave the answer; these are collected in the closing table. Where sources disagree, both values appear. Every button mapping below comes from fan wikis, guides and press hands-on reports, some decoded from icon images, not from Rockstar documentation.

## A tilted chase camera, and an assist for every missing input

### Movement is screen-directional, with one held sprint button

Chinatown Wars drops the rotate-and-walk scheme of GTA 1 and 2. The control tables list four separate actions, move up, down, left and right, mapped to the D-pad on DS and to the analogue nub or D-pad on PSP; there is no turn-plus-forward pairing ([GTA Wiki controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)). Because the camera rotates to sit behind the character, the researchers infer that movement is in effect camera-relative, with "up" meaning "away from the camera"; no source states it in those words. Sprint is a held button (B on DS, Cross on PSP) and the character tires after a while; **unlimited sprint is the reward for a gold medal in the ambulance side mission** ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229)). The DS D-pad gives eight directions; whether the PSP nub gives analogue walk speed is unknown, as are stamina duration, run speed, turn rate and whether the player can strafe while holding lock-on.

GameSpot observed that the on-foot and in-vehicle layouts deliberately mirror each other: the sprint button becomes accelerate, the attack button remains attack, and enter/exit sits where console GTAs put it ([GameSpot DS review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6206274/)). Hall confirmed the intent: conventional D-pad and face-button controls, and explicitly no touch-to-move or touch steering wheel, so that the game reads as GTA ([GameSpot Q&A](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-qanda/1100-6205684/)). One context button (Y on DS, Square on PSP) is labelled "Climb/Roll", "Roll / Jump" or simply "Roll" depending on the guide ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229), [StrategyWiki](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Controls)); the inference is that it vaults when a climbable wall is ahead and rolls otherwise, but no source states the rule. The same button makes a burning player drop and put out the flames ([Gamepressure rampages](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb)).

### The camera tilts, rotates behind the player and looks ahead with speed

The view is a full-3D chase camera raised high and angled down. GameSpot placed it midway between the first GTA's straight-down view and an isometric third-person game, and noted that it zooms in and out with the on-screen action ([GameSpot hands-on](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-hands-on/1100-6203423/)). GamesRadar described an overhead chase camera sitting slightly behind the lead character that rotates on its own to keep travel heading up the screen, with a shoulder tap to recentre ([GamesRadar hands-on](https://www.gamesradar.com/grand-theft-auto-chinatown-wars-hands-on/)). This contrasts directly with GTA2, whose camera looks straight down, never rotates and changes only its height ([gta.wiki top-down perspective](https://gta.wiki/w/Top-down_perspective)). The stated reason for the angle, reported by press and a fan wiki rather than quoted from a developer, was to make best use of the small DS screen ([TechCrunch hands-on](https://techcrunch.com/?p=353232)).

The recentre input is **L on DS** according to GameSpot's review, the RARusk guide and the wiki; GamesRadar's preview says the right shoulder button, which is probably a preview-build difference or an error. On PSP it is D-pad Up in Style 1 and L plus D-pad Up in Style 2, which GameSpot found awkward because the D-pad and nub share the left thumb ([GameSpot PSP review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/)). Sources call the camera "fully rotatable", but the only documented manual input is the recentre tap; whether free orbiting exists is unknown. The researchers infer that auto-rotation is damped, not rigidly locked, because reviews describe it as slow to reposition and the game supplies a manual recentre.

Three settings tune the driving camera. "Vehicle Camera" is a look-ahead slider; one player's answer gives it a range of 0 to 10 and says higher values show more road ahead and less behind, with the car sliding down the screen as speed rises ([GameFAQs Q&A](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/answers/188710-what-does-quotvehicle-camera-look-aheadquot-under-start-system-settings-do)), while the RARusk guide guesses it controls how fast the look-ahead camera rotates; both are player observation. "Auto Reverse" flips the camera when reversing so the player sees where the car is heading ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229)). A cinematic camera is available only in vehicles; players report that it changes angle unpredictably and is good only for watching taxi rides ([GameFAQs Q&A](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/answers/76376-can-you-change-the-camera-view)). During unique stunt jumps the camera cuts to a slow-motion follow shot ([GTA Wiki stunt jumps](https://gta.wiki/wiki/Unique_Stunt_Jumps_in_GTA_Chinatown_Wars)). The mission-only sniper rifle switches to a first-person crosshair on the top screen (DS) or whole screen (PSP) ([GameSpot DS review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6206274/)). No pitch angle, height, field of view or zoom range was found anywhere.

### Occlusion was solved in the map, not the renderer, and only partly

Rockstar Leeds handled occlusion mainly by changing the city. Hall said overpasses and underpasses were rethought because the action is seen from above, that the guiding rule was never to lose sight of the player, and that **an on-screen arrow always shows where the character is when he is out of view**, with the goal of needing it as little as possible ([GameSpot Q&A](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-qanda/1100-6205684/)). A Rockstar representative told GameSpot that the city has no split-level roads and that **elevated train tracks turn transparent as the player drives beneath them** ([GameSpot hands-on](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-hands-on/1100-6203423/)). That is the only confirmed fade. Whether buildings fade or cut away is unverified, and the evidence points to no: the GTA Wiki says the character cannot be seen when under a building or structure ([GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto:_Chinatown_Wars)), and iLounge's iPhone review says tall opaque buildings and elevated infrastructure, including trains on elevated tracks, sometimes block the character, and wishes buildings went transparent ([iLounge](https://www.ilounge.com/index.php/reviews/entry/rockstar-games-grand-theft-auto-chinatown-wars)).

Reviewers flagged the result as the game's main visual flaw. GameSpot called the follow camera superb but said tall buildings obstruct the view when the camera is slow to swing round, that gunfights among trees are nearly unreadable, and that obstruction is at times unavoidable ([GameSpot DS review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6206274/)). Eurogamer, as excerpted by Kotaku, said scenery sometimes hides the protagonist even though L recentres the camera ([Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357)). The second visibility cost is forward range: GamesRadar credited the close camera for the smooth frame rate and busy streets, at the price of not seeing far ahead ([GamesRadar hands-on](https://www.gamesradar.com/grand-theft-auto-chinatown-wars-hands-on/)), and Nintendo World Report found objects hard to identify at driving speed and accidental collisions with police cars likely ([Nintendo World Report](https://www.nintendoworldreport.com/review/18232)).

### Steering assist makes two-state steering workable

Driving is car-relative left/right steering with separate accelerate, brake/reverse and handbrake buttons. Holding accelerate and brake together performs a burnout with a brief speed boost ([GameSpot hands-on](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-hands-on/1100-6203423/)). Bailing from a moving vehicle is allowed but injures the player ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229)).

The key refinement is **Steering Assist**, a Settings toggle present on DS and PSP. Four independent descriptions agree on its character: GameSpot calls it subtle, straightening the vehicle so it sits parallel to the current road ([GameSpot DS review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6206274/)); GamesRadar describes a gentle automatic lock that pulls cars back onto the road after a turn, so the player need not keep correcting with the D-pad and can glance at the map, while still being free to drive anywhere including pavements ([GamesRadar hands-on](https://www.gamesradar.com/grand-theft-auto-chinatown-wars-hands-on/)); Engadget says it slightly locks the vehicle into a lane and helps thread between cars ([Engadget NYCC hands-on](https://www.engadget.com/2009-02-06-nycc-09-gta-chinatown-wars-hands-on.html)); Pocket Gamer found it subtler on PSP, where analogue steering felt more natural ([Pocket Gamer PSP hands-on](https://www.pocketgamer.com/gta-chinatown-wars/hands-on-with-grand-theft-auto-chinatown-wars-on-psp/)). A snippet-only review summary adds that it is barely noticeable when on but that driving, lane-splitting on a bike in particular, gets much harder without it. The researchers infer that it behaves as a weak heading magnet toward the road axis that applies after turns and yields to input; its strength, angle thresholds and any speed dependence are unknown. On iOS and Android an "Analog Driving" setting switches between analogue and digital steering ([Rockstar Support](https://support.rockstargames.com/articles/6NbrEHnszDylzgNVF1jV2Z/how-to-switch-between-digital-and-analog-driving-controls-in-chinatown-wars-on-ios-android)).

Drive-bys use the fire button and are limited to a pistol or SMG; an "Auto Drive-By" setting exists, which GameSpot calls auto-targeting for drive-bys although the guide author saw no difference with it off ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229)). What L does in a DS vehicle is unresolved: RARusk says it centres the camera, the GTA Wiki says it switches drive-by side, and StrategyWiki shows a stylus icon for centring; it may do both by context.

### Lock-on is one hold, one tap and one cycle button

Gun combat is hold-to-lock auto-targeting. The player holds R to lock onto the nearest enemy and presses attack (A on DS, Circle on PSP); the same applies to melee weapons, which the wiki says lock on automatically ([Engadget NYCC hands-on](https://www.engadget.com/2009-02-06-nycc-09-gta-chinatown-wars-hands-on.html), [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Tapping L while R is held cycles targets; manual left/right switching is L plus D-pad on DS, D-pad left/right on PSP Style 1, and L plus nub on PSP Style 2 ([GTA Wiki controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars)). GamesRadar's preview says the right shoulder itself cycles targets, which conflicts with the wikis. Without the lock held, shots go where the character faces, which one fan wiki labels "free-aim" ([WikiGTA controls](https://en.wikigta.org/wiki/Controls_(GTA_Chinatown_Wars))). The RPG must be locked before firing, and the RPG and minigun can lock onto and shoot down police helicopters ([Gamepressure arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3), [RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229)). No dedicated cover system, block or stealth move appears in any controls table; a hands-on mission has the player pinned behind a wall and dashing between pieces of scenery, so cover is environmental only, and its absence as a mechanic is inferred, not confirmed.

Lock-on is the most criticised part of the game. The GTA Wiki calls it basic and inconsistent, **sometimes grabbing vehicles instead of enemies**. Eurogamer (via Kotaku) said it does not always cycle to the obvious target, and Pocket Gamer named targeting among multiple enemies in large gang firefights as the game's one weakness ([Pocket Gamer DS review](https://www.pocketgamer.com/gta-chinatown-wars/review/)). A snippet-only user review calls it erratic, picking pedestrians or cars over nearby thugs. Lock-on range, priority rules beyond "nearest", and how the lock is drawn were not found. The original iPhone release shipped with no targeting system at all: the character attacks in the direction he faces with the game adjusting aim near a target, and Pocket Gamer, which suggested tap-to-target, made this its main complaint ([Pocket Gamer iPhone review](https://www.pocketgamer.com/grand-theft-auto-chinatown-wars-iphone/review/)).

### Thrown weapons are a parallel attack with a visible, colour-coded arc

Thrown weapons sit on their own input and never require putting the gun away. On DS the player touches the projectile icon below the weapon icon, concentric circles appear, and a drag sets direction and force through 360 degrees; release throws. **The arc is red when the landing point is dangerously close and green when safe**, and a marker on the top screen shows the landing point ([RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229), [Game Vortex](https://www.gamevortex.com/gamevortex/soft_rev.php/4540)). On PSP Style 1 the player holds L and pushes the nub to show the arc, then holds and releases Circle, a longer hold throwing farther. Hall, quoted second-hand by the GTA Wiki from an interview the researchers did not read, said throws were made a secondary attack so that a player mid-gunfight could lob a molotov without switching weapons. The DS method drew complaints: GameSpot found touch-screen throwing and weapon switching "a little unwieldy", and Eurogamer joked that throwing needs more fingers than the reviewer has; GameSpot judged both much improved on PSP, where throws are easy even while driving fast.

### Layouts and settings

| Action | DS | PSP Style 1 (default) | PSP Style 2 |
|---|---|---|---|
| Move / steer | D-pad | Analogue nub | D-pad |
| Sprint / accelerate | B | Cross | Cross |
| Roll, jump, climb / brake-reverse | Y | Square | Square |
| Enter (hold: hail taxi) / exit or bail | X | Triangle | Triangle |
| Attack / drive-by, fire turret | A | Circle | Circle |
| Lock on / handbrake | R (hold) | R | R |
| Cycle targets (with lock held) | L | L | L |
| Manual target switch | L + D-pad left/right | D-pad left/right | L + nub left/right |
| Centre camera | L | D-pad Up | L + D-pad Up |
| Aim thrown weapon or turret | Touch drag; turret also L + D-pad | L + nub | Nub alone |
| Cinematic camera (vehicle) | Touch-screen toggle | D-pad Right | L + D-pad Down |
| Radio | Touch screen | D-pad Left | D-pad Up (wiki; unverified) |
| Horn / siren | D-pad Down | D-pad Down | Not stated |
| Jump kick | B + A | Cross + Circle | Cross + Circle |
| Roundhouse | A three times | Circle three times | Circle three times |
| Burnout | B + Y | Cross + Square | Cross + Square |
| Context action (dumpsters, side jobs) | Select | Hold Select | Hold Select |
| Weapon select | Touch weapon icon (pauses game) | Select (tap) | Select (tap) |
| Pause / PDA | Start or tap radar | Start | Start |

Sources: [GTA Wiki controls](https://gta.fandom.com/wiki/Controls_for_GTA_Chinatown_Wars), [RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229), [StrategyWiki](https://strategywiki.org/wiki/Grand_Theft_Auto:_Chinatown_Wars/Controls). The DS also uses the microphone to whistle for taxis.

| Platform | Settings listed under System > Settings |
|---|---|
| DS | Music Volume, SFX Volume, Brightness, Auto Save, Steering Assist, Auto Drive-By, Vehicle Camera (look-ahead), Auto Reverse, Top Screen Radar, Top Screen Health, Top Screen GPS, Rotating Radar, Auto Switch Weapons, Animate Cutscene Text, Microphone Sensitivity (default 2) |
| PSP | PDA Theme, Music Volume, SFX Volume, Auto Save, Control Layout, Steering Assist, Auto Drive-By, Vehicle Camera, Auto Reverse, Hide Radar, World GPS, Rotating Radar, Auto Switch Weapons, Animate Cutscene Text |
| iOS / Android | Analog Driving on/off confirmed; full list not found |

Source: [RARusk guide](https://gamefaqs.gamespot.com/ds/950922-grand-theft-auto-chinatown-wars/faqs/65229). "Top Screen GPS" (DS) and "World GPS" (PSP) draw the route directly on the street, which reviewers preferred to glancing at the map. No on-foot auto-aim toggle and no sensitivity setting appear in either list.

The mobile version uses a left virtual stick or directional buttons with right-side action buttons that change between on-foot and driving. Engadget found the touch controls responsive but screen-covering and wondered at the lack of tilt steering ([Engadget iPhone review](https://www.engadget.com/2010-01-20-review-grand-theft-auto-chinatown-wars.html)). Pocket Gamer preferred the default button configuration to the analogue-stick scheme, said driving never felt fully tight, found some buttons very small and options several menu layers deep, and noticed leftover prompts for a PSP Circle button. Layout specifics (two steering arrows on the left, two function buttons, scalable and movable buttons) are snippet only. An update on 18 December 2014 added wireless controller support on iOS, the same day the Android version launched ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)); the exact gamepad mapping is unknown.

### What to adopt, what to avoid

Adopt the mirrored layout, in which one button means "go faster" on foot and in a car, one means attack, one means enter/exit and one shoulder means lock or handbrake; reviewers credited it for the game feeling instantly familiar, and Nintendo World Report gave the controls 10 out of 10. Adopt the three-part answer to the overhead view's short sightline: tilt, damped auto-rotation with a recentre key, and a speed-linked look-ahead exposed as a slider, plus an auto-reverse flip. Adopt a weak, switchable road-alignment assist for keyboard steering, since every source describes it as subtle and optional and it is what made digital steering pleasant. Adopt the parallel throw input with a landing marker and a self-harm colour warning; the researchers' inference is that it maps directly to a mouse drag or right stick. Avoid the DS mistakes: do not put weapon switching or throwing on an input that takes a hand off movement, and do not overload one key the way PSP's Select was. If lock-on is kept at all, the evidence says to exclude vehicles and neutrals, prefer hostiles, and show a clear target marker, and a mouse or twin-stick aim removes the guessing altogether (inference). Avoid relying on map layout alone for occlusion: add the building and canopy fade that Chinatown Wars lacked, keep the hidden-player arrow as a fallback, and treat trees and elevated rail as the worst offenders.

## Six stars, shed by wrecking the cars that chase you

### About seventy vehicles cover every archetype

The gta.wiki table lists **70 models in 10 categories**; GTABase lists 69, and a developer claim relayed by the wiki of "over 100 vehicles" probably counts paint variants and is unreliable ([gta.wiki vehicles](https://gta.wiki/w/Vehicles_in_GTA_Chinatown_Wars), [GTABase](https://www.gtabase.com/gta-chinatown-wars/vehicles)).

| Category | Count | Examples |
|---|---|---|
| Sports, super, race | 11 | Banshee, Comet, Infernus, Turismo, Formula R, Go Kart |
| Basic cars | 9 | Admiral, Blista Compact, Sultan, Limo, Hearse |
| Muscle | 8 | Buccaneer, Dukes, Sabre GT, Stallion, Hellenbach |
| SUV and van | 5 | Bobcat, Burrito, Cavalcade, Patriot |
| Motorcycles | 4 | Angel, Chopper, NRG 900, Sanchez |
| Emergency | 7 | Police Patrol, Ambulance, Fire Truck, FIB Rancher, NOOSE Enforcer, Rhino |
| Commercial, industrial | 9 | Bulldozer, Flatbed, Tanker, Yankee, Recovery |
| Public service | 3 | Bus, Cabbie, Baggage Handler |
| Boats | 10 | Jetmax, Reefer, Speeder, Wet Ski, Coast Guard Launch |
| Helicopters (NPC only) | 4 | Police Maverick, Sparrow, Defender |

The player cannot fly anything; helicopters are pursuit and mission vehicles only ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Role vehicles start side jobs: stealing a police car, ambulance, cab, fire truck or noodle van offers the matching job ([GameSpot PSP review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/)). Entering a Police Patrol car gives 5 shotgun shells and usually one star (single guide), and the NOOSE Enforcer gives full armour on entry ([GTA Wiki body armor](https://gta.fandom.com/wiki/Body_Armor)). Delivery vans carrying drugs or weapons roam the streets and can be hijacked and driven to a "secluded" safehouse to keep the cargo. The Rhino tank runs on real tracks, so it is slower than earlier GTA tanks but can pivot on the spot; a pristine one catches fire after 7 RPG hits or 3 hits from another Rhino's cannon (fan wiki) ([gta.wiki Rhino](https://gta.wiki/w/Rhino)). Bikes are fast, fragile and crash-prone. Per-vehicle statistics were not found.

The driving model is fast, forgiving and arcade-like by design. Hall wanted the spirit of GTA 1 and 2, such as barrelling down a pavement at speed ([GameSpot Q&A](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-qanda/1100-6205684/)). Reviewers found steering less floaty than console GTAs (Nintendo World Report) and cars controllable at top speed through dense traffic ([Game Informer](https://www.gameinformer.com/games/grand_theft_auto_chinatown_wars/b/nintendo_ds/archive/2009/09/22/review.aspx)). Pocket Gamer noted that traffic leaves just enough room to pass at cruising speed, but that clipping one car in a fast chase tends to cascade into chaos ([Pocket Gamer DS review](https://www.pocketgamer.com/gta-chinatown-wars/review/)). Damage is visual and per-model: doors and bonnets break off their hinges and lights smash; cars can be flipped or set alight. Sitting too long in a submerged vehicle kills the player, and a car driven into water triggers a break-the-window escape minigame. Numbers for hit points, fire timers and collision thresholds are unknown.

### Parked cars cost a minigame scaled to their value

Moving cars are jacked instantly, as in earlier GTAs. Parked cars trigger one of three short minigames tiered by car class.

| Tier | Vehicles | Task | Timing rule |
|---|---|---|---|
| Screwdriver | Old cars and trucks | Insert in the ignition and turn ("a few turns" per Wikipedia; three turns in different directions per one guide) | Timed (wiki) |
| Hot-wire | Average cars; the most common | Unscrew the steering-column panel, twist two wires together | Timed (wiki) |
| Immobiliser | Luxury cars | Plug in the PDA and match a code on a grid; a wrong match restarts | No time limit per the wiki; played against a countdown per Pocket Gamer |

Sources: [GTA Wiki carjacking](https://gta.fandom.com/wiki/Carjacking), [ludo.guide part 12](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-12), [Pocket Gamer best bits](https://www.pocketgamer.com/articles/012476/gta-chinatown-wars-the-best-bits/). The alarm sounds if the player fails to start the engine in the allotted time or leaves before finishing, and Game Vortex describes an alarm meter that fills while working. **Driving with the alarm sounding is a one-star crime**, as is a witnessed theft ([GTA Wiki wanted level](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)). Hall explained the purpose: players will not hot-wire every car because it is an action game, a junker needs a quick jab while an exotic in a wealthy district needs skill, and a player on the run chooses between doing it fast and grabbing a car already being driven. GameSpot found the minigames quick, rarely hard enough to block progress, and mandatory only once. On PSP they became nub rotations and button prompts shown in a comic-panel inset; iOS and Android returned to touch. Time limits in seconds and the grid size are unknown.

Storage and services are cheap. Of 21 safehouses, 14 have a garage, which holds one vehicle (the one-vehicle limit is snippet only). An Auto Merchant in BOABO opens after the mission "The Wheelman" and sells 23 unlockable vehicles, from a Hearse at $300 through sports cars at $700 to $1,400, to the Formula R at $5,000 and the Rhino at $10,000 ([gta.wiki Auto Merchant](https://gta.wiki/wiki/Auto_Merchant)). **Pay 'n' Spray costs $200**, works only out of police sight, clears the wanted level at once, advances the clock two hours, and exists at six locations ([gta.wiki Pay 'n' Spray](https://gta.wiki/w/Pay_%27n%27_Spray)). A car bomb can be fitted there for $500 after "Operation Northwood" (single guide). The $200 respray compares with GTA2's $5,000, which fits the inference that Chinatown Wars treats the respray as a convenience and not the main escape.

### The wanted rule: N stars, N wrecked police vehicles

The system has six stars. Each level has a matching number of police vehicles to take out: one at one star, two at two, and so on ([GTA Wiki wanted level](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars)). GameSpot's worked example is that destroying three cop cars at three stars drops the player to two ([GameSpot PSP review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/)), and Wikipedia states that six must be destroyed at six stars to reach five. A guide gives cumulative totals to clear entirely from each level of **1, 3, 6, 10, 15 and 21**, which are the triangular numbers the rule implies ([Gamepressure police](https://gamepressure.com/grandtheftautochinatownwars/dealing-with-the-police/z71ac2)). Nintendo World Report's looser wording, that each star corresponds to one car to disable, is less well attested than the N-per-level rule.

A vehicle is taken out by ramming it at high speed or by baiting it into crashing, for example by near-missing an obstacle so the pursuer hits it. **Using weapons on a pursuing police vehicle counts as retaliation: it does not count toward the quota and raises the level.** GameSpot is explicit that the car must be wrecked without killing the officers and that getting out with a rocket launcher is the wrong approach. A guide adds that explosives backfire by intensifying the chase and recommends causing a multi-car pile-up. Heavier responders are harder: NOOSE Enforcers are hard to disable, FIB Ranchers slightly easier but much faster, and Rhinos nearly impossible except by luring them into water. One reviewer singled out wrecking police cars against bridge abutments as especially fun ([GameCritics](https://gamecritics.com/mike-bracken/grand-theft-auto-chinatown-wars-review/)).

Feedback is on screen. A police car that crashes hard enough is marked with a red cross, the area by the stars shows how many have been wrecked and how many are still needed, the radar flickers red and blue while wanted, and **nearby police cars are not shown on the radar**; these details rest on one fan wiki ([WikiGTA wanted level](https://en.wikigta.org/wiki/Wanted_level)). A preview describes a police-car icon under the stars ([Kikizo hands-on](https://games.kikizo.com/features/gta-chinatown-wars-handson-p4.asp)). GTA IV's on-radar search area is not used (snippet only). After the quota is met there is a slight delay before the level drops, then a probationary period on flashing stars (one wiki page says greyed) during which a new crime restores the level. The mechanic is taught in the early mission "Pursuit Farce". Whether progress resets when the level rises mid-chase, whether cumulative light hits count, and all timers are unknown.

The older exits remain, so the takedown rule is an added option and not a replacement. Stars decay over time when out of trouble; Pay 'n' Spray and reaching a safehouse end the chase; one star can also be lost by staying out of sight briefly or by switching vehicles when no officers are near. Hall put it simply: at two or more stars the player either escapes or rams the police until they cannot move. A guide recommends respray or hideout at six stars instead of fighting. The fan wiki notes that this is not GTA IV's search-radius system and is closer to the persistent level of the 3D-era games. Star caps of 5 and 6 unlock after specific story missions (single guide).

| Stars | Typical triggers | Responders and behaviour | Vehicles to wreck to drop one star |
|---|---|---|---|
| 1 | Attacking civilians; damaging vehicles; hitting a police car; firing in public; carjacking or stealing a parked car; alarm sounding; running a toll; killing with the Teaser | Patrols chase and try to arrest; foot officers use nightsticks; cars follow at relatively low speed; rarely more than one or two cars | 1 |
| 2 | Wounding or killing an officer; a drug-deal raid; continued collateral damage | Officers shoot to kill more often; cars overtake and try to run the player off the road; a Coast Guard launch pursues swimmers | 2 |
| 3 | Continued retaliation and damage | Police Maverick helicopter with machine guns; roadblocks of cruisers; NOOSE teams with Micro SMGs in Enforcer vans | 3 |
| 4 | As above | More Enforcers and cruisers; FIB Ranchers with one Micro SMG agent each | 4 |
| 5 | As above | Larger numbers, more aggressive on foot and on the road | 5 |
| 6 | As above | Army: soldiers with assault rifles and Rhino tanks that fire their cannon, with no regard for collateral damage | 6 |

Source: [GTA Wiki wanted level](https://gta.fandom.com/wiki/Wanted_Level_in_GTA_Chinatown_Wars). Two conflicts: a Czech fan article places the FBI at five stars instead of four ([gta.cz](https://www.gta.cz/eng/chinatown-wars/article/about-police-in-chinatown-wars/)), and a snippet-only wiki line says a single firearm attack on an officer gives three stars immediately, against the wiki's two-star entry. A guide says a tank hit usually kills in one shot. Pocket Gamer observed that police are vigilant but not over-zealous, ignoring a minor accidental bump. There are 12 police stations on the map (single guide). Units spawned per level, spike strips (no source mentions them) and whether roadblock cars count toward the quota are unknown.

### Why Rockstar Leeds changed it, and why it works

Hall's reasoning is the best-sourced developer statement in the notes. Earlier games had the player escaping or lying low, which did not fit the experience; the team wanted players actively engaging police as much as possible, in the manner of a film chase with cars flying over kerbs and flipping into walls, buildings and each other until the cruisers are too damaged to continue. The aim was fast, intense action that lets the player laugh and move on to the next mission, because handheld players are not a captive audience on a couch ([GameSpot Q&A](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-qanda/1100-6205684/)).

Reviewers agreed. GameSpot said the system turns the old one on its head and produces better chases than any previous GTA; Nintendo World Report called it the best evasion system yet and likened it to a Need for Speed minigame; Game Informer wrote that pursuers become prey. The researchers draw three inferences. First, the rule creates its own difficulty curve: the quota grows exactly as the responders get heavier, so low and middle levels are fought with driving and high levels are escaped by respray or safehouse. Second, excluding weapon kills keeps it a driving-skill contest; hitting a cop car is both the crime and the cure, so skill decides whether a chase escalates or ends. Third, it suits the camera: ramming nearby cars works within a short view distance, whereas out-running pursuers needs long sightlines. Civilian traffic and solid street geometry become the tools for wrecking pursuers.

Failure is asymmetric. Being busted confiscates armour, all weapons and any drugs being carried, and fails the current mission ([GTA Wiki busted](https://gta.fandom.com/wiki/Busted)); one guide adds a $100 fine and a six-hour hold, and a snippet-only source conflicts by saying only the drawn weapon is lost. Being wasted reportedly keeps weapons and drugs (snippet only). Officers arrest by pulling the player from a car, knocking him down, or throwing him off a bike, and a cop opening the car door is the warning sign. The inference is that this asymmetry pushes players to resist arrest, reinforcing the engage-the-police design.

### What to adopt, what to avoid

Adopt the takedown rule as written, since its two halves are both well sourced: a visible per-star quota equal to the star count, and no credit for weapon kills. Keep the passive exits (decay out of sight, a cheap respray, safehouse), because the developers and guides both treat them as the practical escape at the top levels. Adopt the wrecked-car marker and the quota counter, hide pursuers from the radar, and include the probation window so that one more crime re-arms the chase. Adopt value-tiered parked-car theft only as a seconds-long risk choice with an alarm, and keep moving-car jacking instant. Adopt the asymmetric arrest penalty if arrest should be the sharper threat. Avoid two things reviewers documented: narrow streets and an overhead view made accidental police collisions common, so a minor-bump tolerance like the one Pocket Gamer observed is needed, and the look-ahead camera matters most here. For a multiplayer game, the notes contain no evidence of how the rule behaves with several human players sharing one set of police, so quota ownership needs original design.

## Twenty-odd weapons, a mail-order shop and a medal on everything

### One weapon per class, three tiers, shared ammunition

The wikis state that the game has **24 weapons**, though their own category lists run longer once mission-only items are counted, and guides variously describe six or seven slots ([GTA Wiki weapons](https://gta.fandom.com/wiki/Weapons_in_GTA_Chinatown_Wars)). The classes are fist, melee (Teaser, night stick, baseball bat, sword, chainsaw), handguns, SMGs, shotguns, assault rifles, heavy weapons and thrown weapons, plus mission specials such as the sniper rifle. Each slot holds one weapon of its type and ammunition is shared within the type, so swapping guns loses nothing ([Gamepressure arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3)). The only "damage stat" the game exposes is a one-to-five star rating in its shop; no source gives damage, fire rate or range.

| Weapon | Magazine | Price | Ammo per order | Shop rating | Character |
|---|---|---|---|---|---|
| Pistol | 17 | $200 | 68 | 1 | Cheap, medium range, low power |
| Twin Pistols | 34 | $450 | 24 as printed (looks like a typo) | 2 | Double fire rate, less accurate |
| Revolver | 6 | $1,200 | 102 | 3 | Powerful, slow, small clip |
| Micro SMG | 50 | $350 | 150 | 2 | Fine against people, weak against cars |
| SMG | 30 | $1,500 | 120 | 3 | Harder hitting; good from vehicles |
| Shotgun (pump) | 1 | $600 (guide) or $300 (wiki catalogue) | 16 | 2 | Deadly point-blank; reload every shot |
| Stubby Shotgun | 2 | $800 | 32 | 3 | Wide spread, two quick shots |
| Double Barreled Shotgun | 2 | $1,000 | 32 | 4 | Best range and power of the shotguns |
| Assault Rifle | 30 | $2,500 | 120 | 3 | Long range, strong against people |
| Carbine Rifle | 50 | $3,500 | 150 | 4 | Much higher fire rate, bigger clip |
| Flame Thrower | 500 | $6,000 | 3,000 | 3 | Short-range area denial; burns the user without the fireproof perk |
| RPG | 1 | $8,000 | 8 | 4 | Anti-vehicle and anti-helicopter |
| Minigun | 200 | $10,000 | 300 | 5 | Effective on nearly everything, costly to feed |
| Flashbangs | n/a | $150 | 8 | 1 | Brief stun |
| Molotovs | n/a | $300 | 8 | 2 | Area fire; also burns security cameras |
| Grenades | n/a | $350 | 8 | 3 | Longer throw; about a 2-second fuse, bounces |
| Proximity Mines | n/a | $500 | 8 | 4 | Trigger on anything in range, the player included, or after about 6 seconds |
| Teaser | 100-point charge | $300 | n/a | 1 | Continuous shock; recharges when idle |
| Body Armor | n/a | $500 | n/a | n/a | n/a |

Sources: [Gamepressure arms](https://www.gamepressure.com/grandtheftautochinatownwars/arms/z81ac3) for magazines, prices and order sizes, and [GTA Wiki AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net) for ratings; these are fan-guide figures. A snippet-only source gives the pistol as $100. Melee has texture: the bat knocks targets down on every hit but needs about three more to kill, the night stick is faster with no knockdown, the chainsaw hits several enemies at once, and a single sword slash can kill a group. The Teaser fires a wire and shocks while fire is held, and a target shocked long enough catches fire and dies, which gives an instant star ([GTA Wiki stun gun](https://gta.fandom.com/wiki/Stun_Gun)).

### The shop is a website that delivers a crate

AmmuNation.net replaces physical gun shops. It unlocks after "Pimp His Ride" and is opened from the PDA. The flow is category, item, basket, confirm; two emails follow, a white "A" appears on the radar at the nearest safehouse, and **walking into the delivered box equips everything ordered at once**, armour included ([GTA Wiki AmmuNation.net](https://gta.fandom.com/wiki/AmmuNation.net)). Stock unlocks mission by mission, from pistol and Teaser up to the minigun, and a **$10,000 "Fully Cocked License"** gates the elite tier (revolver, SMG, double-barreled shotgun, carbine, proximity mines and minigun). The delivery delay is unknown. A physical Liberty City Gun Club near the airport runs five timed shooting courses, one per firearm class, scored at +500 for a hostile red dummy (which shoots back), -1,000 for a friendly blue one, +2,000 for a yellow bonus target and +100 per second left; gold in all five gives a discount, put at 25 percent by the wiki's completion page ([GTA Wiki Gun Club](https://gta.fandom.com/wiki/Liberty_City_Gun_Club)).

Free supply covers emergencies. Red dumpsters are weapon caches holding one of a pistol, Micro SMG, shotgun, stubby shotgun, assault rifle, three flashbangs, three grenades or a sword; green dumpsters hold junk, $10, food that heals fully, or small amounts of drugs; a searched dumpster stays empty for a while before refilling ([GTA Wiki dumpsters](https://gta.fandom.com/wiki/Dumpsters)). Molotovs are made at petrol stations in a timed fill-the-bottle minigame whose yield depends on performance, roughly 15 for about $200 against $300 for 8 online (single guide). On PSP the stick version was judged less accurate, yielding fewer bottles (snippet only). The researchers infer that mail order makes re-arming a planned between-fights activity, removes the need for shop interiors, and that the licence converts drug profit into combat power.

### Defence is a roll, traversal is light, health never regenerates

The only confirmed defensive move is the roll. Whether it grants invulnerability or breaks enemy aim, and its distance and recovery, are unknown; a snippet-only fan guide mentions a "diving roll" on sprint plus roll. Melee has three moves: a single hit, a three-tap roundhouse, and a sprint-plus-attack jump kick that also works while holding other weapons. Traversal consists of sprint with fatigue, a context vault that Game Informer praised as clean fence-hopping, and swimming with no stamina or drowning timer and no diving ([GTA Wiki swimming](https://gta.fandom.com/wiki/Swimming)). Hall said there are plenty of instances where players run up stairs and onto rooftops to find hidden items, attack enemies or reach a sniping position, but no source describes ladders, climbing onto vehicles or falling damage.

Health follows the classic two-bar model. A green health arc and a blue armour arc each take half of the ring around the radar ([GTA Wiki health](https://gta.fandom.com/wiki/Health)); a snippet-only source says the health arc turns red and blinks when low. Sources restore health instead of time: first-aid pickups restore 100 percent, entering an ambulance 20 percent, scratch-card food 100 or 50 percent, plus hot-dog stands, dumpster food and saving ([Gamepressure health](https://www.gamepressure.com/grandtheftautochinatownwars/health-armor-and-weapons/z51ac0)). Armour comes from pickups, the shop at $500, scratch cards and the NOOSE van. No source mentions passive regeneration and the researchers infer there is none by default, though the wiki's completion page lists a gold Noodle Run reward of health regeneration below 25 percent.

### Rampages are ninety-second score attacks; medals are the replay engine

Rampages number **30 on DS and mobile and 35 on PSP**. They are white skull pickups collected on foot outside missions; **every listed rampage has a 1:30 limit**, hands the player a fixed weapon with ample ammunition and one or more Triad allies, and asks for a target score from killing rival gang members and destroying their vehicles ([gta.wiki rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars)). Rapid consecutive kills build a chain multiplier. One drive-by rampage is quoted at 25 points per gangster and 100 per boss car. The chain detail, that it ends after roughly 3 to 5 seconds without a kill and multiplies by its final length, is snippet only and hedged by its own author. After success or failure the rampage restarts immediately at its spawn point, and the pickup icon changes to show the best medal.

| Rampage (weapon, place) | Bronze | Silver | Gold | Mobile targets |
|---|---|---|---|---|
| Twin Pistols, Firefly Island | 900 | 2,750 | 4,800 | 900 / 2,700 / 3,600 |
| Assault Rifle, Northwood | 1,000 | 3,065 | 5,525 | 1,000 / 2,000 / 3,000 |
| RPG, The Meat Quarter | 1,340 | 3,200 | 4,100 | Not given |
| Flamethrower rampages | 990 | 1,900 (snippet) | 3,000 | Not given |
| Fists, Boulevard | 300 | Not collected | 1,800 | Not given |
| Back-seat shooter rampages | 400 | 750 (snippet, Riding Shotgun) | 1,250 | Not given |
| Minigun, Beach Gate | 1,340 | Not collected | 4,800 | Not given |

Sources: [gta.wiki rampages](https://gta.wiki/w/Rampages_in_GTA_Chinatown_Wars), [Gamepressure rampages](https://www.gamepressure.com/grandtheftautochinatownwars/rampages-part-1/z71acb). The mobile ports lowered many targets for touch controls. The same bronze, silver and gold grading runs across Gun Club courses, service jobs and replayed story missions (the last by completion time; snippet only). A few golds grant permanent perks.

| Activity (gold) | Permanent reward |
|---|---|
| Paramedic | Infinite sprint |
| Vigilante | Double armour capacity |
| Firefighter | Fireproof on foot |
| Taxi | Bulletproof cabs |
| Noodle Run | Health regeneration below 25 percent |
| Excess Delivery | Drug bag size 100 |
| Gun Club | 25 percent Ammu-Nation discount |

Source: [GTA Wiki 100% completion](https://gta.wiki/w/100%25_Completion_in_GTA_Chinatown_Wars). Bronze on everything suffices for 100 percent per the GTA Wiki; another guide says gold (snippet only).

### What to adopt, what to avoid

Adopt the inventory shape of one weapon per class with tiers sharing an ammunition pool, since it keeps selection small. Adopt the fixed-length score attack with a supplied weapon, AI allies, a chain multiplier, instant restart and a pickup icon that displays the best medal; the fixed 1:30, instant retry and medal icon are all well sourced, and the lowered mobile targets show that thresholds must be tuned per input device. Adopt a single medal vocabulary across every activity, with bronze as completion and a handful of golds granting perks. Adopt diegetic healing and delivery-to-base resupply if shop interiors are not worth building, and the performance-scaled resupply idea behind the molotov minigame, not its gestures. Avoid treating the damage and price figures as balanced data: they are fan-guide numbers with at least one apparent typo and one price conflict. Avoid expecting the roll to carry combat: reviewers praised the chases, not the gunplay, and called on-foot fighting fiddly, so a game with better aiming input should give shooting more attention than Chinatown Wars did.

## A city re-authored for the overhead view

### Same boroughs, regularised streets, no stacked roads

The map is GTA IV's Liberty City without Alderney: Algonquin, Bohan, Broker and Dukes, plus Happiness Island and the two other river islands. Hall said dropping the out-of-state borough let the team put more effort into the recognisable areas, that it has the same topography "minus one borough", and that it was built in 3D from the ground up and is not a foot-by-foot recreation ([GameSpot Q&A](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-qanda/1100-6205684/)). The whole city is open from the start ([WikiGTA](https://en.wikigta.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Size claims are loose and partly conflicting: "nearly double" the Liberty City Stories map per a Nintendo World Report preview, "almost as large" as GTA IV's per a blog relaying Nintendo Power, and "scaled-down" per Wikipedia. No source gives dimensions.

Two adaptations are developer-stated: certain streets were widened and narrowed to suit small-screen action, and overpasses and underpasses were rethought so the player is not lost from view. A preview reports Rockstar saying highways were removed for gameplay and camera reasons ([Kikizo hands-on](https://games.kikizo.com/features/gta-chinatown-wars-handson-p4.asp)). A longer list comes from a fan wiki read only through an automated summary and should be treated as probable, not confirmed: streets made more grid-like, bridges and overpasses brought to ground level, road tunnels merged into surface roads, buildings shifted out from under overpasses, some elevated tracks moved away from above roads, and **skyscrapers modelled only as their lower portions** ([GTA Wiki Liberty City](https://gta.wiki/wiki/Liberty_City_in_GTA_Chinatown_Wars)). GTA IV's Liberty City has 56 named neighbourhoods across these four boroughs; a Chinatown Wars-specific count is not confirmed.

Districts get identity cheaply. Hall's examples are flashing billboards in Star Junction, rooftop lettering in Hove Beach modelled as 3D geometry, and exotic cars parked in wealthy Algonquin that demand the hardest theft minigame. The gameplay meaning of a district comes mainly from gang ownership: ten criminal organisations hold named turf, and an in-game Turf Map shows who controls what and what each gang sells and wants. Two functioning toll booths, on the East Borough Bridge at Charge Island and on the Dukes Bay Bridge, charge **$5**; on DS the player tosses coins into a basket on the touch screen, on other platforms drives through slowly, and running the booth earns a star ([GTA Wiki tollbooths](https://gta.wiki/wiki/Tollbooths)). The GPS routes along the shortest legal path, which implies direction data on the road graph. Destructible street furniture beyond stunt billboards and toll barriers (the latter snippet only) is unconfirmed, and lane counts, one-way prevalence and traffic-light behaviour are unknown.

### Height exists, and it is the main source of complaints

The world is true 3D with stairs, rooftops, ramps and elevated rail, and collectibles use height: security cameras are mounted on walls, rooftops and in alleys. Interiors are not walkable spaces. iLounge reports that entering buildings switches to flat 2D views, and the safehouse is a menu-like illustrated room with interactive objects (stash box, laptop, save couch, mission-replay board, door) ([GTA Wiki safehouses](https://gta.wiki/wiki/Safehouses_in_GTA_Chinatown_Wars)). GameSpot's verdict was that the city's verticality adds to the sense of scale but occasionally hurts gameplay. Building heights were not documented.

There are **30 unique stunt jumps**, available from the first mission. Each is a ramp aimed at a Rusty Brown's Ring Donuts billboard, and **the jump counts only if the vehicle smashes through the billboard**. Ramps are improvised from ordinary props, not bespoke pieces: rocks, dumpsters, dirt piles, stairs, shipping containers, a fallen billboard, low rooftops, construction sites and car parks. They are spread over 23 neighbourhoods, seven with two each and sixteen with one, and pay nothing beyond completion progress ([GTA Wiki stunt jumps](https://gta.wiki/wiki/Unique_Stunt_Jumps_in_GTA_Chinatown_Wars)). The researchers note that the billboard gives each jump a visible goal, an unambiguous success test and a persistent "done" marker.

### Navigation makes the map legend a destination list

On DS the touch screen is a live PDA. The GPS map accepts tap-to-set waypoints (double-tap, per one review), locations can be saved as favourites, newly discovered places such as petrol stations are added to the map as found, and the route appears on both the full map and the radar and can be switched off ([GTA Wiki GPS](https://gta.wiki/wiki/GPS), [Game Vortex](https://www.gamevortex.com/gamevortex/soft_rev.php/4540)). A pre-release description has the route as yellow or blue arrows; Kotaku's PSP impressions describe coloured lines on the roads. Dealers are listed once met, found cameras can be tracked from the GPS menu, safehouse icons are blue when purchasable and green when owned, and rampage skulls show medal state. That selecting a landmark's distance readout auto-creates a waypoint is snippet only. Pocket Gamer judged that the DS's always-visible map and PDA is the one thing no other version replicates, while the PSP's wider screen shows much more of the city ([Pocket Gamer comparison](https://www.pocketgamer.com/grand-theft-auto-chinatown-wars-iphone/grand-theft-auto-chinatown-wars-iphone-vs-psp-vs-ds/)). GTA2, by contrast, has no minimap at all and steers the player with edge arrows.

### Countable reasons to visit every district

| Point of interest or activity | Count | Notes |
|---|---|---|
| Safehouses | 21 | 7 earned, 14 bought; Algonquin 10, Broker 6, Dukes 3, Bohan 2 |
| Garages | 14 | One car each (snippet only for the limit) |
| "Secluded" safehouses | 6 (GTA Wiki) or 7 (Gamepressure) | Needed to search hijacked vans |
| Drug dealers | 80 | Star Junction 6, Northwood 5; about 30 are alone in their district |
| Security cameras | 100 | Destroyed only by molotov or grenade; each swivels to face the player |
| Unique stunt jumps | 30 | 23 neighbourhoods |
| Rampages | 30 (35 PSP) | Mostly one per neighbourhood |
| Time trials | 26 (30 PSP) | |
| Street races | 8 | |
| Riding Shotgun | 5 (8 PSP) | |
| Random-encounter missions | 14 | Across 8 characters |
| Missions | 65 in total | 58 main, 5 PSP extras, 2 via Social Club |
| Pay 'n' Sprays | 6 | Bohan 1, Broker 1, Dukes 1, Algonquin 3 |
| Police stations | 12 | Single guide |
| Functioning toll booths | 2 | $5 each |
| Lions of Fo | 2 | Unlock bonus missions |
| Radio stations | 5 (DS), 11 (PSP, mobile) | Instrumental mixes, no DJs |

Sources: [GTA Wiki 100% completion](https://gta.wiki/w/100%25_Completion_in_GTA_Chinatown_Wars), [GTA Wiki safehouses](https://gta.wiki/wiki/Safehouses_in_GTA_Chinatown_Wars), [GTA Wiki drug dealing](https://gta.wiki/wiki/Drug_Dealing), [GTA Wiki missions](https://gta.fandom.com/wiki/Missions_in_GTA_Chinatown_Wars). There is no reward for 100 percent beyond a message. Hall estimated the story at 20 to 30 hours and under a third of the game; reviewers reported shorter stories, from under 10 hours to about 25. The researchers' inference is that density works out at roughly one of each collectible type per neighbourhood, and that every collectible is coupled to a system: cameras feed the economy, dealers feed the map, safehouses feed storage, golds grant perks.

### Cel-shading, a bounded view and cheap life

The DS version renders cel-shaded polygons with black outlines, a series first, on an engine built for the DS; the PSP drops the cel-shading in gameplay and adds lighting effects, and the iOS shading style is disputed between sources ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Whether DS pedestrians are sprites or 3D models is contradictory: a preview says sprites, iLounge says people are flat on iPhone, a reader comment says 3D. Reviewers reported a smooth 30 frames per second (a reviewer figure, not a developer one) with no pop-in, and both GamesRadar and Nintendo World Report credited the overhead view, which removes the need to draw distant objects. The code base is put at over 900,000 hand-optimised lines by one set of sources and about 800,000 by earlier ones; development took nearly two years with a team almost double any previous Rockstar Leeds project.

Life comes from systemic touches tied to clock and weather. Hall described a 24-hour clock with the sun casting moving shadows, storms with thunder during which pedestrians open umbrellas and drivers switch on headlights, and pedestrians who follow daily routines with unscripted AI. Time is also a resource: saving advances the clock six hours, a respray two, and drug tip-offs expire after two game days. The radio was chosen to be rhythmic and score-like, and the story is told in text with comic-panel stills because players may be in public without headphones; Nintendo World Report scored sound 7, its lowest category. The length of a game day, any wet-road grip change, and engine budgets are unknown.

### What to adopt, what to avoid

Adopt the principle that the city is authored for the camera: Hall's two confirmed moves, varying street width for the action and eliminating situations where the player disappears, are worth more than the unverified wiki detail. Truncating towers and flattening stacked roads are plausible techniques but rest on a summarised fan page. Adopt the billboard stunt jump, ramps made from everyday props, the growing legend that doubles as a waypoint list, the route drawn on the street, and collectibles that each feed a system and a map blip. Adopt the bounded-view performance trade that reviewers credited, spending the budget on density near the player; outlines for legibility at small sizes is an inference from the PSP dropping them at higher resolution. Adopt cutting area before cutting density, which Hall endorsed explicitly. Avoid assuming layout alone solves occlusion, since trees, towers and elevated rail still drew complaints. Avoid toll booths or pinch points with no tolerance for error near police. Avoid long compulsory cross-map drives without relief, which is the subject of the next section.

## Two-player modes, a clean screen and an economy that makes the map matter

### Six modes for two players, filled out with AI

Multiplayer exists only on DS and PSP and is for **two players**; iOS and Android have none ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). The reliable reading is local wireless only: Engadget, Nintendo World Report and Game Vortex all say so, against a line in two fan sources that mentions Wi-Fi play, and Nintendo Life's claims of four players and a post-story unlock are unsupported and likely errors ([Engadget](https://www.engadget.com/2009-02-09-gta-chinatown-wars-features-wi-fi-connection-but-offline-multip.html)). The entry sits in the PDA menu. This is far narrower than GTA2's two-to-six-player lockstep game.

| Mode | Rules | Host options | Content count |
|---|---|---|---|
| Single Race | Head-to-head race | Track, vehicle, laps, Death Race on/off | 20 courses |
| Season | Championship of 5 races; most points wins the cup | Season, vehicle, laps, Death Race on/off | 4 seasons |
| Death Race (toggle) | Laps are earned by killing the opponent instead of driving them; upgrade pickups on the course | n/a | n/a |
| Stash Dash | Both players go for one slow van; deliver it for cash while the other attacks; damage to the van reduces the payout | Scenario, target money | Not given |
| Defend the Base (co-op) | Protect the base's vehicles from escalating waves of AI gang members until the timer ends | Scenario, game time, friendly fire on/off | 8 scenarios |
| Liberty City Survivor | One-on-one deathmatch | Scenario, target kills (2 to 20) | 5 scenarios |
| Gang Bang | Disputed: a turf war with AI squads (GTA Base); attack or defend objectives (GTA Wiki); destroy the opponent's base first (pre-release report); a race through random objectives (Game Vortex) | Scenario | Not given |

Sources: [GTA Base multiplayer](https://gtabase.com/gta-chinatown-wars/multiplayer/), [GTA Wiki multiplayer](https://gta.wiki/wiki/Multiplayer_in_GTA_Chinatown_Wars), [Game Vortex](https://www.gamevortex.com/gamevortex/soft_rev.php/4540). Time limits, respawn rules, weapon and pickup lists, track names and whether traffic and police are present are unknown; one unverified pre-release report says deathmatch includes AI police. Online features were asynchronous only: stat upload to Rockstar Games Social Club, friends, messaging, and trading of items, drugs and GPS favourites, all shut down in May 2014. Syncing unlocked a special dealer selling at half street value once all 100 cameras were destroyed. Reviewers called multiplayer "more of a bonus" limited by being local only (Nintendo World Report), though a snippet-only GameSpot line calls it arguably more fun than the campaign. No developer commentary on mode design was found. The researchers infer that the modes were assembled from single-player systems and that AI squads and waves, not more humans, make two-player sessions feel populated.

### The action screen stays clean; everything else lives in a device

On DS, information that sat on earlier games' HUDs moves to the bottom screen as a fictional PDA, while **only the wanted level and place and vehicle names stay on the action screen** ([GTA Wiki HUD](https://gta.wiki/wiki/Heads-Up_Display)). The touch screen carries the radar ringed by health and armour, weapon icons, money and a PDA button; settings can move the radar, health and GPS route to the top screen. On PSP the minimap moves onto the action screen (radar lower-left, clock and weapons upper-right, prompts along the bottom per one guide) and the PDA becomes a pause menu laid out like Sony's XMB, with Rockstar's stated goal that hands never leave the controls ([Kotaku PSP impressions](https://kotaku.com/gta-chinatown-wars-psp-impressions-minus-the-stylus-s-5352678)). Exact positions of money, ammunition and clock per platform were not otherwise found.

| PDA entry (DS, flat list) | Function | PSP group |
|---|---|---|
| Email | Story messages, drug tip-offs, delivery notices | Communications |
| Contacts | People on the map | Communications |
| GPS | Map, waypoints, favourites | Out & About |
| Brief | Current objective text | Out & About |
| Stats | Progress; Social Club | Personal |
| Music Player | Radio stations | Personal |
| Ammu-Nation | Weapon ordering (after "Pimp His Ride") | Business |
| Trade Info | Trade Tips, Inventory, Turf Map (after "Tricks of the Triad") | Business |
| Multiplayer | Mode menu | Multiplayer |
| System | Settings; create, delete, load, save | System |

Source: [Ludo guide part 7](https://www.ludo.guide/guide/grand-theft-auto-chinatown-wars/grand-theft-auto-chinatown-wars-part-7). Missions arrive as email in place of voiced calls, and touch icons are sized for fingers. On iOS, squeezing the dual-screen design onto one touch screen produced clutter and layered menus, which Pocket Gamer and iLounge both criticised.

### Failure costs seconds

Chinatown Wars removes most of GTA's dead time. After failing a mission the player restarts immediately, with an optional **Trip Skip** that jumps past the opening drive when the objective is far away ([GTA Wiki features](https://gta.wiki/wiki/Grand_Theft_Auto:_Chinatown_Wars/Features)); which missions are eligible is not specified. It is the first GTA to let any completed mission be replayed, from the safehouse (a whiteboard per two sources, fridge photos per another). A Rockstar representative said missions cap at about 10 minutes for portable play ([GameSpot hands-on](https://www.gamespot.com/articles/grand-theft-auto-chinatown-wars-hands-on/1100-6203423/)). Taxis can be hailed anywhere after "Pursuit Farce"; a map opens to pick the destination and the ride can be watched or skipped, though cabs are unreliable during a chase ([Gamepressure cabs](https://www.gamepressure.com/grandtheftautochinatownwars/cabs/za1ac5)). Saving at a safehouse restores health, clears the wanted level and advances the clock six hours, and can also be done from the PDA System menu; compare GTA2's single church per district charging $50,000 a save. Features unlock one at a time through named early missions instead of a tutorial level. Game Vortex called it one of the most forgiving games in the series with objectives always clear, although Pocket Gamer estimated that about 5 percent of mission failures came from poor signposting or objectives hidden behind buildings. Mid-mission checkpoints and autosave behaviour are unknown.

### The drug trade turns turf into a price board

The economy is a buy-low, sell-high commodity game with six goods in three price tiers: downers and weed at about $20 or less, acid and ecstasy at about $200 to $500, coke and heroin often over $1,000 a bag ([GTA Wiki drug dealing](https://gta.wiki/wiki/Drug_Dealing)). Each gang sells one drug cheaply and pays over the odds for another.

| Gang | Sells cheaply | Pays well for |
|---|---|---|
| Triads | Downers | Heroin |
| Hustlers (African Americans) | Downers | Acid |
| Jamaicans (Yardies) | Weed | Downers |
| Midtown Gangsters | Heroin | Acid |
| Irish American Killers | Acid | Ecstasy |
| Angels of Death | Coke | Ecstasy |
| Spanish Lords | Coke | Ecstasy |
| Mob | Ecstasy | Coke |
| Russian Mafia | Ecstasy | Coke |

The 80 dealers are each fixed to a neighbourhood. The carry bag holds **50 bags, rising to 100** after both delivery side-mission sets; the safehouse stash box is unlimited, shared across safehouses and safe from confiscation. Dealers email tip-offs of temporary bargains or premiums that **expire two game days after sending** and can arrive during missions, when trading is disabled. Police can raid a deal for an instant two-star level, larger deals are raided more often, and a bust confiscates the bag. The 100 security cameras are the collectible that feeds the loop: each one destroyed slightly lowers purchase prices, **up to about 40 percent in total**, and lowers raid chance, although the cameras' own wiki page mentions only the reduced bust chance. Green and red arrows flag profit and loss on a deal. Exact price ranges per territory, the fluctuation algorithm and raid percentages are unknown.

The main money sink is property: the 14 purchasable safehouses cost **$7,000 to $15,000 each and $134,000 in total** ([GTA Base properties](https://gtabase.com/gta-chinatown-wars/properties/)), alongside the $10,000 weapons licence and the vehicle merchant. Scratch cards cost roughly $4 to $15, with sources disagreeing on the list, and one top prize is a hotel-suite safehouse. Hall said the trading system could stand alone as a game; Nintendo Life counted it a highlight, while Nintendo World Report found the rewards significant but the travel tedious. The researchers infer, without a source saying so outright, that the economy saturates, since the sinks are small against goods worth over $1,000 a bag.

### Reception: acclaimed, with consistent complaints

Metacritic stands at **93 (DS), 90 (PSP) and 91 (iOS)**, with Eurogamer awarding 10/10 and GameSpot 9.5; Nintendo World Report's sub-scores were Graphics 9, Sound 7, Control 10, Gameplay 9 and Lastability 9. Sales lagged the reviews: **89,000 US copies in its first NPD period** and 163,000 by the end of April 2009, against analyst expectations of 200,000 or more in the first month ([Game Developer](https://www.gamedeveloper.com/game-platforms/npd-i-gta-chinatown-wars-i-continues-steady-sales-in-2nd-month)). No lifetime figure was found.

| Praised | Criticised |
|---|---|
| The takedown wanted system and its chases | Lock-on picks vehicles or bystanders and cycles poorly |
| Familiar, mirrored button layout; subtle assists | Scenery, trees and elevated structures hide the player |
| Follow camera, most of the time | Short forward view; objects hard to read at speed; accidental police hits |
| PDA, GPS on the street, retry and Trip Skip | DS touch switching and throwing interrupt play; PSP input sharing |
| A full 3D city at a steady frame rate | Local-only multiplayer |
| Drug trade giving the map a purpose | Drug trade travel becoming a grind |
| Built for the handheld, not ported | Instrumental radio, no voice acting; cluttered iOS menus and no iOS targeting |

Sources: [GameSpot DS review](https://www.gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6206274/), [Nintendo World Report](https://www.nintendoworldreport.com/review/18232), [Pocket Gamer DS review](https://www.pocketgamer.com/gta-chinatown-wars/review/), [Pocket Gamer iPhone review](https://www.pocketgamer.com/grand-theft-auto-chinatown-wars-iphone/review/), [Kotaku Frankenreview](https://kotaku.com/frankenreview-grand-theft-auto-chinatown-wars-5173357), [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars).

### What to adopt, what to avoid

Adopt the friction removers as a set, because reviewers valued them together: instant retry, Trip Skip, replay of completed content, travel on demand, and resupply by delivery. Adopt the clean action view with the radar ring carrying health and armour and a grouped pause-menu "device" for everything else; the PSP arrangement is the single-screen version, and the iOS reviews show the cost of too many always-on buttons and deep menus. Adopt the trade loop's three interlocking parts, a faction table with one cheap and one premium good each, time-limited tip-offs, and raid risk scaled to deal size, plus a collectible that permanently improves margins; add larger sinks than Chinatown Wars had, since saturation is a reasonable inference. From multiplayer, adopt parameterised host options (one scenario plus one or two numeric targets), Stash Dash's damage-reduces-payout rule, which keeps the chaser useful throughout, and AI squads and waves to fill a small lobby. Avoid copying the multiplayer scope: it was two-player, local, thinly documented and treated by critics as a bonus, and Gang Bang's rules cannot even be established. Avoid compulsory minigame interruptions at awkward moments, which reviewers noted on DS.

## Conclusion

What separates Chinatown Wars from GTA2 is less any single feature than a consistent stance: keep the simulation, and add a removable aid wherever the overhead view or a small input set would otherwise make it hard. Tilt, rotation and look-ahead compensate for sightline; road alignment compensates for coarse steering; lock-on compensates for the absent aim stick; the arrow compensates for occlusion; retry and Trip Skip compensate for map size. A web game with a mouse, a keyboard and a programmable renderer needs fewer of these crutches than a DS did, and that changes which ideas matter most. Lock-on and layout-only occlusion were the weakest parts of the original and are the easiest to replace with direct aim and geometry fading, while the steering assist, the look-ahead slider and the parallel throw arc transfer almost unchanged.

The wanted rule is the piece with no modern substitute, and it carries a design warning as well as an invitation. It works because it is one legible number tied to one physical act that the camera can frame, and because the passive exits were left in place. The notes say nothing about how it behaves with many human players and shared police, which is exactly where an online game must go beyond the source. Nearly every tuning constant is also missing, so the numbers that shape feel will have to be found by playtest; what the evidence supplies is the set of rules worth tuning.

## Open questions not answered by the notes

| Area | What was not found | Why it matters |
|---|---|---|
| Camera | Pitch angle, height, field of view, zoom range; whether zoom tracks vehicle speed or "action" | Core feel; must be tuned by eye |
| Camera | Whether free manual orbit exists beyond the recentre tap; any snap-to-north | Decides the control budget for camera input |
| Occlusion | Whether any building or roof fade exists on any platform (only rail-track transparency is confirmed) | Confirms whether fading is an improvement or a copy |
| On-foot movement | Stamina duration, run speed, turn rate, analogue walk speed, strafing while locked, free jump | Movement tuning |
| Steering assist | Strength, angle thresholds, speed or off-road dependence | The assist's whole character |
| Vehicle Camera setting | Whether the slider sets look-ahead distance or rotation speed (two player accounts differ) | Which parameter to expose |
| DS in-vehicle L button | Centre camera, switch drive-by side, or both by context | Layout mirroring |
| Lock-on | Range, priority rules, indicator appearance, any health colour, firing while sprinting | Needed if lock-on is offered at all |
| Roll | Invulnerability, distance, recovery, cooldown; the "diving roll" input | Defensive balance |
| Cover, block, stealth | Confirmed absence (only inferred from control lists) | Scope of on-foot combat |
| Weapons | Damage, fire rate, range, maximum carried ammunition, exact slot count; correct Twin Pistols order size and pump shotgun price | Balance data |
| Wanted system | Speed or damage threshold for a "disable"; whether light hits accumulate; whether roadblock cars count; whether the counter resets when the level rises | Exact takedown rule |
| Wanted system | Decay time per star, delay before the drop, probation length; units spawned per level; spike strips | Chase pacing |
| Wanted system | Stars for attacking an officer (2 per wiki, 3 per snippet); FIB arrival at 4 or 5 stars | Escalation table |
| Busted and wasted | Extent of weapon loss on arrest; hospital fee, respawn point and time skip on death | Failure penalties |
| Car theft | Time limits in seconds, alarm duration, immobiliser grid size, whether the immobiliser is timed | Minigame tuning |
| Vehicles | Per-vehicle speed, mass and durability; fire-to-explosion timer; behaviour of flipped cars; one-car garage limit (snippet only) | Handling tiers |
| Traffic and pedestrians | Traffic-law behaviour, reactions to gunfire, gang hostility rules on turf, gang AI on foot | Ambient simulation |
| City | Map dimensions; building heights; Chinatown Wars-specific counts of bridges, tunnels and neighbourhoods; which fan-wiki layout changes are accurate | Level design reference |
| City | Destructible street furniture beyond billboards and toll barriers; lane counts and one-way streets | Chase furniture |
| Time and weather | Length of a game day; weather list; any wet-road grip change; fog and lightning | Systems scope |
| Rendering | Whether DS pedestrians are sprites or 3D; iOS shading style; polygon, entity and draw-distance budgets | Art and performance targets |
| Rampages | Chain multiplier formula and timeout; base points per kill; full silver thresholds | Score-attack design |
| Shop | Delivery delay; molotov minigame time limit and cost; Gun Club medal thresholds | Resupply pacing |
| Multiplayer | Time limits, respawn rules, weapons and pickups, track and scenario names, presence of traffic and police, Gang Bang's actual rules, PSP connection type | Mode design reference |
| Interface | Screen positions of money, ammunition and clock; objective text placement; what HUD customisation allowed; full mobile settings and gamepad mapping | HUD layout |
| Pace | Which missions allow Trip Skip; mid-mission checkpoints; autosave; taxi fares | Convenience features |
| Economy | Price ranges per drug per territory; fluctuation algorithm; raid chance by deal size; scratch-card list and prices | Trade-loop tuning |
| Reception and development | Lifetime sales; full text of IGN, Eurogamer, Edge, Giant Bomb and TouchArcade reviews; any developer postmortem on controls, camera, police AI or multiplayer | Verification of second-hand claims |
