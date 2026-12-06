# GTA2 (1999, PC primarily): Weapons, Power-ups, Health/Damage, Police and Wanted System

Source access note: gta.fandom.com (HTTP 402), grandtheftwiki.com, strategywiki.org, tvtropes.org and GameFAQs could not be fetched directly. Facts attributed to StrategyWiki below come only from search-result snippets and are marked "(snippet only)". The main sources actually read in full were gta.wiki (the independent GTA Wiki), WikiGTA (en.wikigta.org), projectcerbera.com (GTA2 modding tutorials plus a hosted copy of DMA Design's official GTA2 scripting guide), a cheatbook.de-hosted weapon guide, and the OCR text of the US Dreamcast manual on archive.org (the PC manual was not found; Dreamcast wording may differ from PC).

Time base used by the engine: scripting docs treat 30 frames/cycles as one second (1800 cycles is about one minute) — [WikiGTA placement page](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2)); [Project Cerbera frenzies](https://projectcerbera.com/gta/2/tutorials/frenzies).

## On-foot weapon list: ammo, damage, fire rate, range, projectile behaviour

### Takeaway
GTA2 has ten on-foot weapon slots plus fists; the best-documented numbers are per-round damage on a scale where the player has 10 health points (pistol 1/2, Uzi 1/4, shotgun 2 1/2, explosives 10+), "rounds per ammo unit" (HUD ammo is counted in units, not bullets), and approximate fire rates from a multiplayer guide. Exact ranges, projectile speeds, blast radii and default ammo per pickup are largely undocumented in the sources reached.

### Cited Findings

Weapon slots and core stats (damage is "per round" in wiki notation; the player has 10 health points):

| Slot | Weapon | Damage/round | Rounds per ammo unit | Fire rate | Notes |
|---|---|---|---|---|---|
| - | Fists | n/a | n/a | n/a | Punches stun/knock down temporarily; nearly useless for killing |
| 1 | Pistol | 1/2 | 1 | ~1 shot/s | Weakest gun |
| 2 | Dual Pistol | 1/2 each | 2 | "2x2" (two bullets per trigger pull) | Two slightly angled shots per press; hard to aim; rare |
| 3 | S-Uzi Machine Gun | 1/4 | 10 | ~10 shots/s | Continuous fire; long range; most common weapon |
| 4 | Silenced S-Uzi | 1/4 | 10 | ~10 shots/s | Same as Uzi; bystanders do not flee, draws less police/gang attention |
| 5 | Shotgun | 2 1/2 | 1 | ~0.5 shots/s | Very short range; pellets spread, can hit several targets |
| 6 | Flamethrower | 10 (wiki) | n/a | continuous | Stream; range about half the pistol's; ignites people, damages vehicles |
| 7 | ElectroGun | n/a | n/a | continuous | Must hold on target ~2 s to kill; weak vs vehicles |
| 8 | Rocket Launcher | 10+ | 1 | ~0.5 shots/s | Explodes on impact with splash; "full range" |
| 9 | Molotov Cocktail | 10+ | 1 | "fast-thrown" | Explodes on impact; hold fire longer to throw farther |
| 10 | Grenade | 10+ | 1 | "fast-thrown" | Explodes a few seconds after landing; blast equals rocket's |

- Slot numbers, damage per round, rounds per ammo unit and the short descriptions above — [GTA Wiki (gta.wiki), Weapons in GTA 2](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Fire rates (pistol 1 shot/s, shotgun 0.5/s, machine guns 10/s, rocket launcher 0.5/s; electrogun and flamethrower continuous; thrown weapons "fast-thrown") — [Project Cerbera multiplayer strategy](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Pistol: single shots with a short gap; stronger per shot than the machine gun but slower — [Elshendee weapon guide v1.10 (cheatbook mirror)](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Dual pistol fires two angled shots per button press and is very rare — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Machine gun fires continuously until ammo is gone, with fast rate and high range; the silenced version behaves the same but nearby people do not run when it fires — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Flamethrower: continuous flame; people touching it die after several seconds ("a couple of seconds" per Project Cerbera); range is half that of the pistol; described as an instant kill against SWAT and Special Agents (i.e. it ignores body armour); usable against cars — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Shotgun: very short range, one shot at a time, spread can hit several people, usually needs several shots per enemy and is poor against armoured enemies — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm). Project Cerbera says it removes "a fair chunk of health" — [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Molotovs explode on impact and are usually a one-hit kill; holding the fire button longer throws farther (charge-to-range arc); can be lobbed "like artillery"; notably effective against tanks — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy); [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Grenades work like molotovs but detonate a few seconds after landing, so the delay can be used tactically; harder to find — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Rocket launcher usually destroys whatever it hits in one shot (most vehicles in one hit), has full range, and is better against cars than people — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- ElectroGun: same range as the flamethrower; continuous electricity that hits things in front of the player including through obstacles; the arc jumps between nearby objects and "takes a while to kill" — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- ElectroGun target must be hit continuously for two seconds to die, otherwise it escapes unharmed — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2)
- The script engine's damage categories are: BY_GUN (pistols and machine guns share one bullet type), BY_SHOTGUN, BY_FLAMETHROWER, BY_FIRE, BY_ROCKET_LAUNCHER, BY_GRENADE, BY_MOLOTOV, BY_ELECTRO_WEAPON, BY_EXPLOSION, BY_CAR_BOMB, BY_WATER_CANNON, BY_PUNCH, BY_DROWNING — [DMA scripting guide (Project Cerbera copy)](https://projectcerbera.com/gta/2/tutorials/scripting)
- Script weapon names for characters: PISTOL, MACHINE_GUN, GRENADE, MOLOTOV, ROCKET_LAUNCHER, FLAME_THROWER, ELECTRO_GUN, ELECTRO_BATON (cut), DUAL_PISTOL, SHOTGUN, SILENCED_MACHINE_GUN. NPCs hold one weapon with infinite rounds; players can hold several — [Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Ammo: pickups placed as one-off objects give the weapon's default ammo (the tutorial cites 10 for the machine gun, i.e. 10 units = 100 bullets at 10 rounds/unit); generators can specify ammo (example: flamethrower with 20) — [Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Max ammo is 99 units per weapon, so the Uzi tops out at 990 bullets (10 x 99) — StrategyWiki (snippet only) [StrategyWiki Weapons](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Weapons)
- A single shot kills most pedestrians, including gang members and cops at wanted level below 2 — StrategyWiki (snippet only) [StrategyWiki Weapons](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Weapons)
- Weapons are obtained from fixed pickups, from the car crusher, from dead gang members and law enforcers, and (vehicle weapons) from garages — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2)
- The manual names the arsenal as handgun, shotgun, sub-automatic machine gun, assault machine gun, flame thrower, rocket launcher, stun gun, molotovs and grenades, and says ammo is restocked by killing armed gang members or crushing stolen cars — [GTA2 Dreamcast manual OCR (archive.org)](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- Cut weapons: ElectroBaton (melee stun; hit player could only walk, not run) and Instant Vehicle Bomb; both remain usable via scripts — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)

Source disagreements:
- Shotgun damage: gta.wiki lists 2 1/2 per round; a search snippet reported another wiki listing 1/4 (possibly per pellet). — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Grand Theft Wiki (snippet only)](https://www.grandtheftwiki.com/Weapons_in_GTA_2)
- Flamethrower damage: gta.wiki lists "10"; a StrategyWiki snippet describes flamethrower damage as 0.125 (1/8) per hit, with the ElectroGun doing the same total but taking a little over twice as long. The 1/8-per-tick reading is more consistent with "dies after a couple of seconds". — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [StrategyWiki (snippet only)](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Weapons)
- Molotov: gta.wiki says "explodes on impact" with 10+ damage; the script engine tracks molotov damage separately from fire damage (BY_MOLOTOV vs BY_FIRE). — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- With 10 player hit points: pistol = 20 hits to kill an unarmoured player, Uzi = 40 bullets (about 4 s of fire at 10/s), shotgun = 4 blasts, any explosive = 1 hit. Ordinary pedestrians apparently have far less health (one bullet kills), so NPC health is on a separate, lower scale (the script doc's CHECK_CHARACTER_HEALTH examples use 50 for a dummy ped and 100 for a gang ped on a 0-255 scale).
- Pistol DPS (0.5/s) vs Uzi DPS (2.5/s) vs dual pistol (roughly 1/s) gives a clean progression for a clone design.
- "10+" for explosives most likely means "at least a full health bar", i.e. instant kill without armour and able to punch through one armour layer.

### Gaps
- No source reached gives numeric bullet/rocket speed, weapon range in tiles, blast radius, grenade fuse time in frames, grenade bounce behaviour, or how many tiles molotov fire spreads.
- Default ammo per pickup for each weapon is not documented beyond machine gun = 10 units; a StrategyWiki snippet hints at "x3" for flamethrower/rocket launcher but it is ambiguous (it may refer to the crusher giving three pickups).
- The 99-unit cap is from a snippet only and was not confirmed on a page read in full.
- Whether silenced weapons actually suppress wanted-level gain is asserted loosely ("may attract less police attention").

## Vehicle weapons

### Takeaway
Four purchasable car upgrades (machine guns, mines, oil slick, bomb) are fitted at garages or via pickups; three vehicles carry built-in weapons (tank cannon, fire truck water cannon/flamethrower, Armed Land Roamer turret). The player otherwise cannot shoot from a car.

### Cited Findings
- Vehicle Machine Guns: two forward-firing fixed streams, 1/4 damage per round, 20 rounds per ammo unit; rated "2x5" shots/s in a multiplayer guide; knocks out cars quickly — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Vehicle Mines: dropped behind the car, detonate on contact with any vehicle and destroy it; 10+ damage, 1 per ammo unit; can be laid rapidly — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Oil Slick: 0 damage; any car driving over it loses control, including the player's own; a purchase drops about 10 slicks; the Furore GT is claimed to be immune — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Vehicle Bomb: armed by the player, detonates on a timer (5 seconds per Project Cerbera; nearby players can hear it being set); wide splash that can destroy nearby vehicles including tanks; kills the player if they do not get clear — [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy); [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Explosion size classes in the engine: EXPLODE = same as a car reaching 100% damage; EXPLODE_SMALL = vehicle mine (smaller but still deadly); EXPLODE_LARGE = vehicle bomb — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Tank Gun: turret-mounted rocket launcher, rotatable, shells explode on impact, damage 10 — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2). Turret rotates by holding the Special button and pressing left/right — [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- Fire Truck Water Cannon: rotatable, very high fire rate, pushes people back and can eventually kill them but is very weak — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Vehicle Flamethrower: rotatable, mounted on special fire trucks (the "Fire Truck Fun!" frenzy / a mission reward truck), unlimited ammo in the frenzy — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2); [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Jeep Gun (Armed Land Roamer): single rotatable machine gun, 1/4 damage, 10 rounds per unit, each jeep comes with 20 ammo units — [gta.wiki](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Shop object types in script: BOMB_SHOP, OILSLICK_SHOP, MINES_SHOP, MACHINEGUN_SHOP, plus respray and number-plate shops — [Project Cerbera shops](https://projectcerbera.com/gta/2/tutorials/shops)
- Availability: machine guns and oil in all districts' car shops; mines only in Residential and Industrial — [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Car armour flags exist per vehicle: bulletproof, flameproof, and rocketproof (blocks direct rocket/molotov hits and small explosions, but a nearby car bomb still destroys it). Car damage is tracked 0-100%, with separate dent positions (front-left, front-right, back-left, back-right, window) — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- The Eddy (and Bulwark) survive a direct hit from any exploding weapon — [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)

### Inferences
- A car reaching 100% damage triggers a standard explosion, so chain reactions follow naturally when cars are parked close together.
- Mines are contact-triggered by vehicles only (sources say "any vehicle"), not by pedestrians.

### Gaps
- Shop prices for each upgrade and the ammo given per purchase (other than ~10 oil slicks) were not found.
- Tank shell fire rate, tank armour values, and number of rockets/molotovs to kill a tank were not found.

## Power-ups and pickups

### Takeaway
There are about 13 power-up types with fixed script IDs; only Health and Armor respawn in normal play, and timed power-up durations are poorly documented (Invulnerability is cited at one minute). Pickups are spawned by "generators" with a min/max respawn delay in engine cycles, and the car crusher converts specific car models into specific pickups.

### Cited Findings
- Full pickup ID table (COLLECT_xx): 00 Pistol, 01 S-Uzi, 02 Rocket Launcher, 03 ElectroGun, 04 Molotov, 05 Grenade, 06 Shotgun, 07 Electro Baton (unused), 08 Flamethrower, 09 Silenced S-Uzi, 10 Dual Pistol, 15 Vehicle Bomb, 16 Vehicle Oil, 17 Vehicle Mine, 18 Vehicle Machine Gun, 19 Tank Gun, 20 Water Cannon, 21 Vehicle Flamethrower, 22 Jeep Gun, 23 Instant Vehicle Bomb, 28 Multiplier +1, 29 Life +1, 30 Health, 31 Armor, 32 Get Outta Jail Free Card, 33 Cop Bribe, 34 Invulnerability, 35 Double Damage, 36 Fast Reload (double fire rate), 37 ElectroFingers, 38 Respect!, 39 Invisibility, 40 Instant Gang (multiplayer) — [WikiGTA placement page](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2)); [Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Each pickup has a static and a "moving" variant (MOVING_COLLECT_xx) — [Project Cerbera weapons](https://projectcerbera.com/gta/2/tutorials/weapons)
- Generators: defined with position, type, min delay, max delay, optional ammo; delays are in engine cycles (0-65535; 1800 is about one minute); example uses 1500/1500 (about 50 s); start OFF and are switched on by script; can be told to emit N items then shut off; max 120 generators per map — [WikiGTA placement page](https://en.wikigta.org/wiki/Object,_weapon_and_power-up_placement_(GTA2)); [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Only Armor and Health respawn in the stock game; other power-ups are gone once taken. City-placed pickups are described as generally less effective than crusher rewards — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Health: restores to full (five hearts) — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Armor: each pickup adds 10 points (equal to a whole health bar) absorbing gunfire, fire and explosions; does not protect against a car exploding with the player inside or falls from height — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Invulnerability: immunity for one minute, except electrical damage (ElectroGun/ElectroFingers), falling in water, a car exploding with the player inside, and high falls — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Script-level invincibility blocks bullets, flames, rockets and explosions, but being run over or stunned still works — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Double Damage: temporary; doubles gunfire damage only, no effect on rockets, grenades, molotovs or car bombs — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability). Project Cerbera instead says it increases damage from "any weapon" — [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy) (conflict)
- Fast Reload: temporary; doubles fire rate (x2), especially strong with vehicle machine guns — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Invisibility: temporary; hostile police and gang members cannot see the player — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- ElectroFingers: temporary; shocks pedestrians the player touches, sustained contact kills; extremely short range, rated useless in multiplayer — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Cop Bribe: clears the whole wanted level — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Get Outta Jail Free Card: consumed on arrest to avoid the bust penalties (weapons and multiplier loss); only one can be held — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Life: +1 life. Multiplier: +1 score multiplier. Respect!: raises respect with all three gangs of the district. Kill Frenzy icon: starts a timed rampage. GTA2 tokens: 50 collectible badges per the wiki — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Instant Gang (multiplayer only): four bodyguards with pistols/dual pistols; re-collecting heals/revives them, cap of four — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Script caps: lives max 99, multiplier max 99 — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Car crusher: drive a car in and get out before it is crushed; pays cash scaled by multiplier and car type; certain models also yield a pickup that rides out on a second conveyor for a limited time (riding too far into the building kills the player). The script takes an 18-model list per crusher; unmatched cars give a pistol; a weapon reward spawns three pickups, a power-up spawns one — [gta.wiki Crusher](https://gta.wiki/w/Crusher); [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Crusher reward examples (district-dependent): Cop Car = Cop Bribe (all districts); Special Agent Car = Respect; Land Roamer = Invulnerability; Armed Land Roamer = S-Uzi; Z-Type = Silenced Machine Gun; Taxi / Taxi Xpress = Double Damage; B-Type = Invulnerability (Downtown) or Invisibility; Miara/Hachura/Shark = Rocket Launcher; Beamer/Trance-AM/Minx = Flamethrower; Jagular XK / T-Rex = ElectroGun; Panto = Grenades; A-Type/Furore GT/Rumbler = Fast Reload; Aniston BD4/Morton/Jefferson = Get Outta Jail Free Card — [gta.wiki Car Crusher Bonuses](https://gta.wiki/w/Car_Crusher_Bonuses)

### Inferences
- Because armor is +10 per pickup and described as stackable, one armor pickup effectively doubles survivability against bullets/fire/explosions.
- The manual-described "restock by crushing stolen cars" loop plus "three pickups per weapon reward" means the crusher is the main renewable ammo source outside missions.

### Gaps
- Durations of Double Damage, Fast Reload, Invisibility and ElectroFingers were not found in any source reached. Only Invulnerability's one minute is cited (single wiki, no primary confirmation).
- How weapon pickups/crates look was not described in the sources reached (from general knowledge, not sourced here: pickups are rotating icon tiles rather than GTA1-style wooden crates; treat as unverified). The script docs mention a breakable CRATE scenery object but do not say it contains pickups.
- Maximum armor stack size not found.

## Player health model

### Takeaway
The player has 10 hit points displayed as five hearts (so half-heart granularity), armor adds separate 10-point layers, and death/arrest carry different penalties. Ordinary pedestrians die to one bullet.

### Cited Findings
- Health is shown as five hearts; a health pickup restores all five — [WikiGTA Health](https://en.wikigta.org/wiki/Health); [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- The player's health is 10 points; armor adds 10 per pickup — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability)
- Per-hit damage: pistol 1/2, Uzi 1/4, shotgun 2 1/2, rocket/molotov/grenade/mine/bomb 10+, tank shell 10 — [gta.wiki Weapons](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Fire/flamethrower and electricity are damage-over-time: flame contact kills after a couple of seconds; electrogun needs about 2 s of continuous contact — [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy); [gta.wiki Weapons](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Things that bypass armor/invulnerability: water (drowning is instant; the engine has a BY_DROWNING damage type), high falls, being inside an exploding car, and for invulnerability also electricity — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability); [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- NPC health scale in script: 0 dead, 50 cited for a dummy pedestrian, 100 for a gang member, 255 invincible; characters can be "stunned" (unconscious) by punches; a character can have a fire attached (IS_CHAR_ON_FIRE) — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Wasted: respawn at the nearest hospital, lose all weapons/gear, keep the bonus multiplier. Busted: respawn at the nearest police station, wanted level reset to zero, lose all weapons and half the bonus multiplier — [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- The wiki instead says a bust costs "one score multiplier" plus weapons — [gta.wiki Power-ups](https://gta.wiki/w/Invulnerability) (conflict with manual's "half")
- The manual says the player starts with five lives — [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt) (Dreamcast manual; the PC starting count was not verified and may differ)
- The script flag for "arrested" is defined as the player being thrown out of a car by police; non-player characters arrested this way are simply killed — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- Five hearts x 2 points each = 10 HP; a pistol hit removes a quarter-heart and an Uzi bullet an eighth, so hearts likely deplete in visible steps only after multiple hits.
- Being run over is a separate damage path that even script invincibility does not block.

### Gaps
- Damage values for being hit by a car at various speeds, for punches, and for standing in ground fire were not found.
- Whether police pistol/SWAT/agent/soldier bullets use the same 1/2 and 1/4 values against the player is not stated explicitly (presumably yes since NPCs use the same weapon types).

## Wanted system: six levels, triggers, responses, per-district caps, losing heat, arrest

### Takeaway
GTA2 has six wanted levels shown as cop heads; levels 1-3 are regular police who mainly try to arrest, 4 adds SWAT who shoot to kill, 5 swaps everything for Special Agents (FBI-style), and 6 swaps everything for the Army. The cap is set per district: Downtown 4, Residential 5, Industrial 6 on PC.

### Cited Findings
- Heads bob/shake when police currently know where the player is — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [WikiGTA Wanted level](https://en.wikigta.org/wiki/Wanted_level)
- Level 1: minor crimes (shooting or running over a few pedestrians, attacking a cop, blowing up a car, ramming a police car, firing near an officer). At most one police car pursues; it checks the last known location and, if it finds nothing, leaves and the level clears. Cops are slower than the player and shoot only if the player is in a vehicle — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [WikiGTA](https://en.wikigta.org/wiki/Wanted_level)
- Level 2: repeated crimes (more cars destroyed, more pedestrians, killing two officers). Up to two police cars; no longer clears just by staying unseen; cops arrest on sight and shoot only at a player in a vehicle — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2)
- Level 3: mass killing of police/pedestrians. Roadblocks appear, staffed by armoured officers with pistols; patrol cars drive at full speed, are tougher, and try to ram the player off the road. Roadblock officers shoot only at a player in a car, otherwise chase on foot to arrest — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2)
- Level 4: SWAT vans (heavily armoured) join the two police cars; each van carries four SWAT with pistols whose aim is to kill; one member drags the player out of the car while the rest shoot. Vans keep up with cop cars under AI but are very slow when the player drives one — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2)
- At level 4+ the player also earns $1 for each second spent evading police — [WikiGTA](https://en.wikigta.org/wiki/Wanted_level)
- Level 5: Special Agents replace SWAT and regular police cars; few beat cops remain. Two agents per black armoured Special Agent Car (an Eddy variant with a pop-out red light; survives explosions but dies when badly dented): one with a shotgun, one with a silenced machine gun, both in vests, shoot to kill on sight. Agent roadblocks use silenced machine guns; they pull the player out and kill them. Arrest is only possible via a stray regular cop on foot — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [gta.wiki Special Agents](https://gta.wiki/w/Special_Agents)
- Level 6: the Army replaces all police; pedestrians vanish and civilian traffic becomes rare. Soldiers with machine guns (S-Uzi) shoot on sight. Vehicles: Land Roamers (driven by armoured soldiers who chase), Armed Land Roamers, Pacifiers (APCs), Tanks. Roadblocks are made of tanks, which fire. Army vehicles cannot be resprayed — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [gta.wiki Military](https://gta.wiki/w/Military_(2D_Universe))
- Conflict on tanks: gta.wiki says cruising tanks and armed jeeps do not chase or shoot (only roadblock tanks fire); WikiGTA says GTA2 tanks do fire at the player — [gta.wiki](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [WikiGTA](https://en.wikigta.org/wiki/Wanted_level)
- Engine table by head count: 1 = slow, weak police; 2 = weak police; 3 = police; 4 = police + SWAT teams (Cop Car, SWAT Van); 5 = FBI agents (Special Agent Car); 6 = "National Guard" (Armed Land Roamer, Pacifier, Tank) — [Project Cerbera government](https://projectcerbera.com/gta/2/tutorials/government)
- Per-district cap is a script setting (DECLARE_POLICELEVEL): level 1 (Downtown) allows 4 heads, level 2 (Residential) 5, level 3 (Industrial) 6. DMA's doc lists valid values as 4, 5 or 6; a modder notes 0-6 works — [Project Cerbera government](https://projectcerbera.com/gta/2/tutorials/government); [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- PlayStation differs: Residential allows 6 (Army) on PS1 versus 5 on PC — GTA Wiki (snippet only) [Grand Theft Auto 2 (fandom)](https://gta.fandom.com/wiki/Grand_Theft_Auto_2)
- Manual framing: SWAT are called when the player causes enough damage without being caught; Special Agents track the player in Residential and Industrial; the Army comes in for the Industrial sector under martial law with a seek-and-destroy mandate — [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- Design intent for agents: pursue the player "until death – theirs or yours" (GTA2 design document, as quoted by the wiki) — [gta.wiki Special Agents](https://gta.wiki/w/Special_Agents)
- Losing wanted level: (a) respray at a Max Paynt shop for $5,000 (emergency/public-service vehicles, gang cars and army vehicles cannot be resprayed); (b) hiding until police give up, which only works at one head; (c) Cop Bribe pickup clears everything; (d) completing a mission or a Kill Frenzy clears all heads; (e) getting busted resets it — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- Busted players respawn at the closest police station — [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department)
- At level 6 the only way to be arrested (rather than killed) is to find a rare cop car and force the officers out by trying to enter it — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2)

Source disagreements on SWAT: van crew is four (wanted-level page) vs "up to six" (ACPD page); weapons are pistols (both pages) though the SWAT page also lists the S-Uzi — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department); [gta.wiki SWAT](https://gta.wiki/w/Special_Weapons_and_Tactics_(2D_Universe))

### Inferences
- The system is a tiered replacement model, not purely additive: 1-4 stack (cops, then roadblocks, then SWAT), while 5 and 6 each swap out the entire responder set. This keeps the number of distinct active unit types small.
- Level 1 is the only "decaying" level; from 2 upward heat persists until an explicit clearing action, which pushes the player toward respray shops and bribes.
- Arrest is effectively only a threat at levels 1-3; from 4 up the fail state is death.

### Gaps
- No source gives the numeric crime-score thresholds for each head (e.g. points per ped kill/cop kill and totals needed), nor the timer for level 1 decay.
- Maximum simultaneous pursuit vehicles at levels 3-6 not documented beyond "two cop cars" at 2-4.
- Whether the $5,000 respray price is the same in all districts was not checked.

## Police AI behaviour

### Takeaway
Regular cops prioritise arrest (running up to the player on foot or dragging them out of a car) and only shoot at a player in a vehicle; higher tiers shoot to kill and use one unit to extract the player from the car while others fire.

### Cited Findings
- Cop cars carry two pistol-armed officers who get out and go after the player when provoked — [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department)
- Level 1 police are deliberately slower than the player on foot and weak; by level 3 they drive at full speed and try to force the player off the road — [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2); [Project Cerbera government](https://projectcerbera.com/gta/2/tutorials/government)
- Arrest in engine terms happens when police throw the player out of a car (HAS_CHAR_BEEN_ARRESTED); on foot, level 2+ police "arrest on sight" by reaching the player — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting); [gta.wiki Wanted Level](https://gta.wiki/wiki/Wanted_Level_in_GTA_2)
- Roadblocks: cop cars plus barriers with officers standing behind who shoot when needed; size scales with road width; from level 3 — [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department)
- SWAT are slightly more accurate than regular cops and wear body armour; the flamethrower bypasses that armour — [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department); [Elshendee guide](https://www.cheatbook.de/wfiles/grandtheftauto2weapon.htm)
- Ambient police presence is tuned per map zone with ratios out of 1000 for patrolling police cars and walking policemen — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- NPC tuning knobs exposed by the engine: shooting skill (CRAP_SHOT / NORMAL_SHOT / CRACK_SHOT), bravery (COWARD / AVERAGE / LOONY), max run speed, max drive speed (sensible range 0.0-0.4), drive aggression (ignore lights and speed limits) — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Police vs gangs: no source reached states that police fight gangs in free roam; the wiki only notes police inside one HQ are coded as a gang for a single mission — [gta.wiki ACPD](https://gta.wiki/w/Anywhere_City_Police_Department)
- Wanted level can be applied to non-player characters in script (CLEAR_WANTED_LEVEL "works on non-player characters too") — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- Since NPCs can hold a wanted level, police can in principle pursue criminal NPCs (muggers, car thieves), which matches the commonly reported sight of cops chasing other peds; this is an inference from the script doc, not a cited observation.

### Gaps
- Detailed pursuit logic (search radius, line-of-sight rules, how long cops remember the player, pit-manoeuvre behaviour) is not documented in sources reached.
- Whether police open fire on armed gang members during ambient play is unconfirmed.

## Other emergency services

### Takeaway
Medics arrive in Medicars to treat/revive injured pedestrians (never the player); fire trucks exist with a weak water cannon, but sources reached do not confirm AI firefighting behaviour in GTA2.

### Cited Findings
- The Medicar replaces GTA1's ambulance; medics arrive to give first aid to wounded pedestrians but not the player — [gta.wiki Medicar (via search snippet)](https://gta.wiki/w/Medicar)
- Paramedics in the 2D games typically show up after three or more pedestrians have been killed, by the player or NPCs — [gta.wiki Paramedics (via search snippet)](https://gta.wiki/w/Paramedics)
- Special Agents share their sprite look with firemen and Zaibatsu goons, confirming firemen exist as a ped type — [gta.wiki Special Agents](https://gta.wiki/w/Special_Agents)
- "Medical emergency" bonus ($10,000) is awarded for quickly destroying a Cop Car, a Medicar and a Fire Truck — [WikiGTA Bonuses](https://en.wikigta.org/wiki/Bonuses_(GTA2))
- The fire-extinguishing water cannon is credited by the wiki as a GTA III addition — [gta.fandom Fire (via search snippet)](https://gta.fandom.com/wiki/Fire)

### Inferences
- If extinguishing fires was only added in GTA III, GTA2's AI fire trucks likely respond to explosions/fires for atmosphere (and as targets) rather than functionally putting fires out. Unconfirmed.

### Gaps
- No source reached describes GTA2 fire truck dispatch triggers, whether firemen put out burning cars, or exactly how medic revival works (time, whether revived peds resume normal behaviour).

## Explosions and fire

### Takeaway
The engine has three explosion size classes (standard car explosion, small/mine, large/car bomb) and treats fire as a status attached to a character; quantitative radii and spread rules are not documented in the sources reached.

### Cited Findings
- EXPLODE equals a car hitting 100% damage (with a visible blast ring that can be suppressed); EXPLODE_SMALL equals a mine; EXPLODE_LARGE equals a vehicle bomb; a separate wall-impact explosion mimics a rocket hitting a wall face — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- A vehicle bomb's splash can destroy nearby vehicles, including tanks — [gta.wiki Weapons](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Rocket splash damages things near the impact; grenade blast equals the rocket's — [gta.wiki Weapons](https://gta.wiki/wiki/Weapons_in_GTA_2)
- Characters can be on fire as a tracked state; fire damage (BY_FIRE) is distinct from flamethrower and molotov damage — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Flamethrower sets pedestrians alight and damages vehicles; contact kills in a couple of seconds — [gta.wiki Weapons](https://gta.wiki/wiki/Weapons_in_GTA_2); [Project Cerbera](https://projectcerbera.com/gta/2/tutorials/multiplayer-strategy)
- Kill announcer text for burning victims includes "CRISPY CRITTER!" — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- Because cars explode at 100% damage with the standard blast and that blast damages adjacent cars, traffic jams produce chain reactions; this is the mechanism behind the well-known GTA2 pile-up explosions.

### Gaps
- Blast radius in tiles for each explosion class, damage falloff, whether burning pedestrians ignite others on contact, burn duration, and how long ground fire from a molotov persists were not found in any source reached. Burning peds running around and spreading fire is widely remembered behaviour but is unsourced here.

## Scoring for kills, multipliers, bonuses

### Takeaway
Score is money; every award is multiplied by the bonus multiplier (raised by completing missions or collecting multiplier pickups, capped at 99). Named bonuses and kill-frenzy streak announcements are documented, but per-kill base values were not found.

### Cited Findings
- Points are earned for every car jacked, collision, gang member killed and crime committed, all multiplied by the Bonus Multiplier, which rises after each completed mission — [GTA2 manual OCR](https://archive.org/download/SEGADreamcastManuals_201812/Grand%20Theft%20Auto%202%20%28USA%29_djvu.txt)
- ADD_SCORE applies the current multiplier; a separate no-multiplier variant exists; multiplier max 99 — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Named bonuses: Insane Stunt Bonus $1,000 (big jump); Back to Front $1,000 (reverse for a minute at wanted level 4+); Cop Killa $5,000 (destroy 20 cop cars); Medical Emergency $10,000; Elvis Has Left the Building $32,000 (quickly kill a line of six Elvis impersonators); Expeditious Execution $100,000 (quickly kill 20 pedestrians); Wipe Out $50,000 (destroy one of every car model on the streets); Grand Theft Auto $50,000 (steal one of every model); Accuracy Bonus $5,000 (25 consecutive hits on pedestrians with bullets or rockets; a miss or wall hit resets, hitting a car does not); Genocide (kill 1,000 pedestrians, reward unknown); Car Jacka (condition unknown) — [WikiGTA Bonuses](https://en.wikigta.org/wiki/Bonuses_(GTA2))
- Car-model counts for Wipe Out / Grand Theft Auto: Downtown 19, Residential 23, Industrial 21 — [WikiGTA Bonuses](https://en.wikigta.org/wiki/Bonuses_(GTA2))
- Kill Frenzies: triggered by an on-foot icon pickup or by entering a specific parked vehicle; give an infinite-ammo weapon for the duration and restore the player's real ammo afterwards; defined by time limit and kill target; rewards can be score, lives or multiplier. Documented examples: 20 kills with molotovs in 60 s for 5,000; 20 kills with flamethrower in 60 s for $10,000; destroy 10 cop cars in a tank in 120 s for 1 life; sample brief "Kill 30 peds with a pistol in 2 minutes" — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting); [Project Cerbera frenzies](https://projectcerbera.com/gta/2/tutorials/frenzies)
- Kill-frenzy streak announcements: one message set at 30/60/90/120/150 people down giving x2 to x6, and another at 15/30/45/60/75 people down giving x2 to x6 — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Other announcer/voiced message IDs include "JOB COMPLETE!", "JOB FAILED!", "TIME'S UP, PAL!", "DEATH TO ICE-CREAM VANS!", "CRISPY CRITTER!", "DAMN SUNDAY DRIVERS!" — [DMA scripting guide](https://projectcerbera.com/gta/2/tutorials/scripting)
- Crushing a car pays an amount that depends on the car model and the multiplier — [gta.wiki Crusher](https://gta.wiki/w/Crusher)
- Staying alive at wanted level 4+ pays $1 per second — [WikiGTA](https://en.wikigta.org/wiki/Wanted_level)

### Inferences
- The two streak tables (15-step and 30-step) are probably for different frenzy types or platforms; the doc does not say which.

### Gaps
- Base points per pedestrian, gang member, cop, SWAT, agent or soldier kill, and per car destroyed, were not found. A search snippet cited 10 per pedestrian and 100 per cop, but that page covers GTA1 as well and the figures look like GTA1 values; do not treat as GTA2 data.
- Free-roam (non-frenzy) kill-combo rules beyond the named bonuses were not found.
