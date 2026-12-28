# Sound

A plan for every sound in both games. Written 28 December 2026. **Only the car engine has been changed so far**; the rest waits for the answers in part 7.

**In short:** keep the engine and small effects made in code. Use real recordings for guns, crashes, bells, birds and streets. Build the mixing first, so that nothing can be harsh or too loud. Then add sounds a few at a time, each one heard and judged before the next.

## 1. What there is today

Everything is made in code, in `src/render/audio.ts`. There are no sound files. Most sounds are one of two things: a **puff** (a burst of hiss) or a **beep** (one plain note).

| Sound | How it is made | What is wrong |
|---|---|---|
| Car engine | **New.** Uneven soft thumps, three gears, a rumble of road | The same for every vehicle, tank and electric tempo included |
| Helicopter | A low buzz chopped 4 to 13 times a second | Sounds like a toy, but it is not the steady whine the car had. Left alone |
| Siren | Two notes in turn, a square buzz | Harsh. One siren only, for the nearest car, with no direction |
| Pistol, SMG, shotgun | A puff each | Thin. No weight and no echo. Every shot is identical |
| Rocket, flamer, electro | A puff, a falling or rising buzz | The electro is the harshest sound in the game |
| Grenade or Molotov thrown | A small puff | Fine for now |
| Explosion | A puff and a falling low note | The best of them. No debris, no echo |
| Crash | A puff, louder when harder | No metal, no glass |
| Bullet hits | A tiny tick, or a beep when you hit somebody | Wall, car, wood and water all the same |
| Somebody hurt | A falling buzz | Like an arcade machine |
| Splash, door, glass, things broken | A puff each | Passable |
| Horn | One square note | The same for all. Only players use it: traffic never does |
| Pickup, message | Rising beeps | Pleasant, but plain |

**No sound at all:** footsteps, reloading, an empty gun, tyres, other people's engines, fire that goes on burning, people, police voices, birds, animals, places, weather, menus, the phone, winning, losing, music.

**Wrong with all of it:**

- No left or right. A shot from the left sounds the same as one from the right.
- Nothing stops many sounds adding up. In a big fight they can go past full volume and crackle.
- Repeats are identical, which is what tires the ear.
- The only setting is on or off.

### The engine, before and after

Measured, on the same 14-second drive. The owner's ears decide.

| | Old | New |
|---|---|---|
| Loudness as the ear hears it, whole drive | -40 dB | -48 dB: roughly half as loud |
| The same, at full speed | -38 dB | -47 dB |
| In the harsh range (1,000 to 5,000 Hz), at full speed | -59 dB | -66 dB |
| How much of it is one steady note, at full speed | 99% | 39% |

The numbers to turn are in one place, `ENGINE`, at the top of `src/render/audio.ts`.

## 2. What the game needs

**First** means the game feels wrong without it. **Then** and **later** follow.

### Vehicles

All engines use the new engine, with different numbers for each type.

| Vehicle | How it should sound | When |
|---|---|---|
| Car, taxi, hatchback | As now | Done |
| Motorbike, scooter | One cylinder: quick separate putts, lighter and higher. A scooter is softer | First: they are most of Kathmandu's traffic |
| Bus, truck, microbus, hill jeep | Diesel: slow, rough, a small clatter at rest, a sigh of air from the brakes of the big ones | First |
| Auto rickshaw | A small busy putter | Then |
| **Safa Tempo** | **Electric.** A soft hum, body rattles and tyres. No engine | Then |
| Tank | Very low diesel, and tracks that clank with speed | Then |
| Helicopter | Blades as soft thuds instead of a chopped buzz, and a faint turbine | Then |
| Boat | A low burble, and water along the side | Later |
| Bicycle, cycle rickshaw | Chain ticking, and a bell for a horn | Later |
| Other people's vehicles | The nearest three or four only, quiet, with direction | Then |

- **Horns:** a car's two notes; a bike's thin beep; a bus's deep one. Painted buses and trucks in Kathmandu get a musical one.
- **Tyres:** a short chirp for a skid, never a long squeal. Gravel and mud are a crunch and a squelch.
- **Crashes:** three sizes, each a thud, metal and sometimes glass. A scrape while sliding along a wall.

### Weapons

| Weapon | Sound |
|---|---|
| Pistol | A short crack with a body to it |
| SMG | Lighter and drier: it repeats, so it must tire the ear least |
| Shotgun | A deep thump, then the pump |
| Rocket | A cough, a rush that travels, the blast |
| Flamer | One continuous roar while held, not thirty puffs a second |
| Electro | A low crackling hum. No rising shriek |
| Grenade, Molotov | Pin and bounce; glass, then a whoosh |
| Fists, khukuri | As [MELEE.md](MELEE.md) says: air, a dull thud, a short clean cut, a small scrape when drawn. Nothing wet, no screams |

Also:

- **Reloading:** magazine out, in, and ready, timed to each gun's own reload. An empty gun clicks.
- **Bullets hitting:** brick, metal, wood, glass, earth, water, a person. Each has three or four versions.
- **Explosions:** near is deep with debris falling. Far is only a low boom. For half a second after a near one, everything else dips.
- **Fire:** a quiet crackle that goes on for as long as it burns.

### People

- **Footsteps:** stone, tar, earth, grass, wood, metal roof, water. Yours are quiet. Other players' are a little louder, because hearing somebody behind you is useful.
- **Hurt:** a short breath or grunt. **Death:** a fall, not a cry. Low health is a soft heartbeat.
- **People in the street:** a murmur that grows with the crowd, a gasp when a shot is fired, running feet. Real words come later and must be recorded by Nepali speakers.
- **Police:** a radio crackle, a whistle, and a siren that is softer and has a direction.

### Menus, pickups, story, music

- **Menus:** two or three small paper and wood sounds, to suit the painted posters of the new menus. No beeps.
- **Pickups:** a family of three: weapon (metal), health (soft), power (bright).
- **Win, lose, a star gained or lost, a flag taken:** a few notes each, from the game's own music.
- **The phone:** a buzz on stone, the tick of typing, a message arriving. In the story's first mission the phone rings before he knows where it is, so it must have a direction.
- **Story scenes:** street sound drops by half when somebody talks. Voices are a separate question (part 7).
- **Music:** menu, story, chase, end of match. While simply walking or driving, there is none: the city is the music.

## 3. How each place sounds

One quiet bed of sound for each kind of place, fading into the next as you cross. On top of it are single sounds from real things you can see. **If you hear a bell, there is a bell.**

### Kathmandu

| Place | Bed | Single sounds |
|---|---|---|
| **Pashupati** | River, open air, low voices | Dawn: temple bells, crows, brass pots being washed. Evening: the aarati, with a conch, bells and singing |
| **Basantapur** | Feet on brick, pigeons, voices off tall walls | The whole flock going up. The **great bell**: it stands on our map, so let it ring when struck |
| **Asan, Indra Chowk** | Close crowd, no engines but scooters squeezing through | Sellers calling, metal shutters, a brass pot set down, small shrine bells |
| **Boudha** | Slow feet all going one way, low chanting | Prayer wheels turning, a monastery horn now and then |
| **Swayambhu** | Wind, trees | Monkeys, bells, wind on flags |
| **Thamel** | Day: scooters and shop talk. Night: thuds of music through walls | A different band behind each door |
| **Ring road, bus park** | Diesels at rest | Conductors calling where they are going and banging twice on the side of the bus |
| **Ratna Park, Tundikhel** | Wide and open, traffic at a distance | Crows, a football, whistles |
| **Patan's courts** | Very quiet | Hammering on metal. Old men singing dapha bhajan in the evening: the "evening singers" in the characters list |
| **Airport** | Wind, trolleys | A plane, taxi men shouting |
| **The rim hills** | Crickets, wind | A cock, far off |

**By time of day**, once the game has one:

- **Before dawn:** cocks, crickets, distant dogs, the first bells.
- **Night:** street dogs answering each other from one district to the next. One dog, then four, then quiet.
- **Rain:** on tin, on tar, on leaves, and gutters afterwards. It needs weather first, which is not built.

**Three details to get right:**

- **Horns.** The valley has had a no-horn rule since April 2017, and in December 2026 the authorities were still asking drivers to obey it. So: short, frequent, ordinary taps, not a wall of noise. A wink at the rule would be true to life.
- **Generators.** Daily load-shedding ended in Kathmandu in 2016. A street full of generators belongs to the years before that. For today, use it as an event: the power goes, music stops, there is a moment's quiet, and two or three generators cough into life. Power cuts did come back in December 2026.
- **Tempos.** The old smoky diesel ones were replaced by the electric Safa Tempo. They should be among the quietest things on the road.

**Not to be used:** sitar music over everything, "om" on a loop, singing bowls as decoration, a gong for each new place. The funerals at Pashupati are never used for effect. Real prayers are used only where they are really said, and somebody from Kathmandu listens before it goes out.

### Salt City

A port town on a salt marsh, so it is made of wind, water and metal.

| Place | Bed | Single sounds |
|---|---|---|
| Glass Row | Wind between towers, air conditioning | Crossing signals, a far siren |
| Boardwalk | Surf, planks underfoot | Gulls, an arcade |
| Old Town, Market Quarter | Voices, plates, radios in windows | A shutter, a street musician |
| Docklands, Gull Island | Hum of machines, slapping water | A ship's horn, chains, a crane |
| The Heights | Leaves, sprinklers | A dog, a lawnmower |
| The Commons | Birds, frogs from the marsh | A ball, children far off |

The ice-cream van's horn already calls people to it, so it should play a jingle of our own.

## 4. How it should work

**Four groups, and one safety stop at the end:**

```
effects ──┐
engine ───┤
places ───┼── limiter ── master volume ── speakers
music ────┘
```

The limiter turns the whole mix down for a moment if it would go past full volume. That alone ends the crackle in big fights.

- **Distance.** The ear is at the player, not up at the camera. Full volume within 3 blocks, silent by 24 as now. Far sounds also grow duller. Explosions and sirens carry to about 45.
- **Direction.** Left and right as seen **on the screen**, because the camera turns. Never more than 70% to one side: a sound in one ear only is unpleasant in headphones. Up and down the screen cannot be told by ear, so it is not attempted.
- **Roofs and walls.** Later: a sound from inside or behind a building is duller.
- **How many at once.** 24 on a computer, 16 on a phone. When full, the least important stops. No more than four of the same sound together.
- **What matters most,** in order:
  1. Talk, and the phone
  2. What you do, and what hurts you
  3. Other players: their shots and steps
  4. Explosions, crashes, sirens
  5. Traffic and people
  6. The place itself
- **Never twice the same.** Each repeated sound has three or four versions, or a small random change of pitch and loudness.
- **Making room.** Places and music dip under talk and big explosions, then come back slowly.
- **Online.** Sounds come from the same events as now, so most need nothing new sent. Reloads and footsteps can be worked out from what each player is seen doing.
- **Loading.** The game starts with no sound files and loads them afterwards. If one is missing, today's made sound plays instead.
- **iPhones.** The silent switch mutes web sound. Leave it so: a person who has silenced their phone means it.

**Settings.** A Sound page exists in the new menus with one switch. It would have five rows, in the look the UI session has made: **All sound, Effects, Engine, Places, Music**. M still silences everything. Nothing should be known by ear only: anything that matters in play also shows on the screen, for people who cannot hear it or play muted.

## 5. Where sounds come from

| Way | Quality | Download | Cost | Rights | Best for |
|---|---|---|---|---|---|
| **Made in code** | Good for engines, hums and swishes. Poor for guns, animals, voices | None | Time only | Ours | Engines, blades, electro, fists, menus |
| **Free libraries** | Good to very good | About 8 KB a second | Free | Must be read, one by one | Guns, crashes, glass, footsteps |
| **Recorded for us** | The best, and true | The same | A phone or small recorder, and a few days in Kathmandu | Ours, with people's consent | Bazaar, bells, conductors, tempos |
| **Bought** | Very good | The same | About $100 a library | Clear, once read | Filling gaps |

**Size.** Aim for **2.5 MB in all**: about 1 MB of effects, 1 MB for the places of one city, and 0.5 MB for music to begin with. Each game loads only its own city. MP3 or AAC files are the safest for all phones; this is to be tried on a real iPhone before converting everything.

### Candidates

Nothing has been downloaded. "Read" means the licence page was read on 28 December 2026.

| Source | What | Licence | Use it? |
|---|---|---|---|
| [Nepal (PS Sounds)](https://freesound.org/people/soundandmelodies/packs/35781), by Sangam Panta on Freesound | Kathmandu before dawn with cocks and distant dogs; Patan Durbar Square; Lalitpur street with horns and a metal workshop; Machhendranath temple singing; the inside of a bus | **Read on three of them: CC0,** free for any use. The others must be opened one by one | **Yes, first.** Real, local, free. Credit him anyway |
| [Sonniss GDC bundle](https://sonniss.com/gdc-bundle-license) | Several GB of professional effects: guns, cars, crashes | **Read:** games allowed, no credit needed. Not to be given away as sound files, and not to be used with AI | **Yes,** for guns and crashes |
| [Freesound](https://freesound.org/help/faq/), in general | Everything, of mixed quality | **Read:** each sound has its own. CC0 yes. "Attribution" yes, with a credit. **"NonCommercial" no** | Yes, with care |
| Kenney: [impacts](https://kenney.nl/assets/impact-sounds), [interface](https://kenney.nl/assets/interface-sounds) | Small clean knocks, clicks and footsteps | Reported as CC0. The site would not open for checking | Probably, as stand-ins |
| [Tek Chok Ling Nunnery / Nepal](https://www.asoundeffect.com/sound-library/tek-chok-ling-nunnery-nepal/) | 79 recordings, over 3 hours: nunnery prayers, Kathmandu streets, mountains | $99, "royalty-free". Full terms not seen | Only if a gap is left |
| [Quiet American](https://quietamerican.org/field_nepal.html) | About 100 recordings, Nepal, 2001 | None stated | **No,** unless he says yes |
| [BBC archive](https://sound-effects.bbcrewind.co.uk/) | 33,000 effects | Reported as personal and educational use only | **No** |

Every file kept is written down in one list with its maker, link, licence and date. That list is also what the "Rights" line in [TODO.md](TODO.md) asks for.

**Music** needs its own care. Well-known Nepali songs, including ones that everybody sings, usually belong to somebody. So: a piece written for us by a Nepali musician, or our own simple one. Never a famous song without paper.

## 6. Building it, in small steps

Each can be heard and judged before the next. "Busy" files are being edited by another session, so those steps wait for its work to be saved, or are agreed with it first.

| Step | What you will hear | Files | Tests |
|---|---|---|---|
| **1. The engine** | Done. Pick from three versions | `render/audio.ts` | `nothidden` |
| **2. The mix** | Nothing crackles, left and right work, no two shots alike, softer electro and siren | `render/audio.ts`, and `main.ts` **(busy)**: one line, to tell it which way the camera faces | New `tests/sound.test.ts`: left is left when the camera turns, the limit on sounds at once, what gives way to what |
| **3. Engines by type** | Motorbike, diesel, electric tempo, tank, better helicopter | `render/audio.ts`, `sim/data/vehicles.ts` (one word for each vehicle), `main.ts` **(busy)**: pass the vehicle's type | `sound`, `cars` |
| **4. First recordings** | Guns, reloads, crashes, glass, explosions | New `public/sounds/`, new `render/samples.ts`, `render/audio.ts` | `sound`: every file is in the rights list, and the total is under the limit |
| **5. Feet and hits** | Footsteps by ground, bullets by what they strike, tyres | `render/audio.ts`, `sim/projectiles.ts` (what was hit), `main.ts` **(busy)** | `sound`, `shots`, `determinism`, `protocol` |
| **6. Basantapur** | One place done properly: pigeons, feet, voices, the great bell | New `render/places.ts`, `render/audio.ts`. Anything on the map is asked of the map session | `sound`, `nothidden`. Then a listen by somebody from Kathmandu |
| **7. The streets** | Horns, traffic near you, sirens with direction, conductors, dogs | `render/places.ts`, `sim/ai/traffic.ts` (when a driver hoots) | `sound`, `determinism` |
| **8. The rest of both cities** | Every place in part 3 | `render/places.ts` | `sound` |
| **9. Settings** | Five volumes | `settings.ts`, `ui/screens.ts` **(both busy, the UI session's)** | `nothidden` |
| **10. Phone, menus, music** | The story's first mission, the menus, a theme | `render/audio.ts`, `ui/` **(busy)**, the story's files when there are any | `sound` |

- Melee's first step also adds sounds to `render/audio.ts`. It should not run at the same time as steps 2 to 5 here.
- Step 5 changes what is sent online if "what was hit" is added to the message. It can go out together with melee's change, so that players update once.
- After step 4, try it on a real phone. Sound must not cost any smoothness.
- Rain waits for weather. Dawn and night sounds wait for a time of day.

## 7. For the owner to decide

| | Question | I recommend |
|---|---|---|
| 1 | Which engine: Warm, Old taxi or Quiet? | **Warm** for cars. Old taxi then becomes the microbus and the bus |
| 2 | Real recordings, or all made in code? | **Both.** Engines in code, the rest recorded |
| 3 | May I download the free ones to try? | **Yes:** first the Nepal set, and only the ones marked CC0. I name each file and size before fetching it |
| 4 | Can you, or somebody you know, record in Kathmandu? | **Yes.** An hour each in Asan, Pashupati at dawn and the bus park, on a good phone. Nothing in a library will be as true |
| 5 | Music while driving? | **None to begin with.** Later, a radio in taxis and microbuses |
| 6 | Do people in the story speak aloud? | **Not yet.** Written words, with the place's sound behind them. Voices when the story is settled |

## Sources for the facts about Kathmandu

- No-horn rule: [in force, April 2017](https://kathmandupost.com/valley/2017/04/15/no-horn-regulation-comes-into-effect), [asked for again, December 2026](https://kathmandupost.com/national/2026/12/18/kathmandu-authorities-urge-drivers-to-stop-unnecessary-honking)
- Load-shedding: [ended, 2016](https://www.spotlightnepal.com/2026/11/22/nepals-energy-sector-ten-years-from-darkness-to-light/), [power cuts again, December 2026](https://kathmandupost.com/money/2026/12/20/frequent-power-cuts-hit-kathmandu-amid-grid-upgrades)
- Safa Tempo: [Down To Earth](https://www.downtoearth.org.in/news/clean-drive-27297)
- Evening aarati at Pashupati: [Nepal Tourism Board](https://ntb.gov.np/things-to-do/pashupatinath-bagmati-aarati)
- Dapha singing: [Dapha music](https://www.wikipedia.org/wiki/Dapha_music)

These were read as search summaries, not page by page. **Not checked,** and to be put right by somebody who knows: conductors banging on the bus, musical horns on painted trucks, hammering in Patan's courts, and what is heard at Swayambhu, Boudha, Thamel and the airport.
