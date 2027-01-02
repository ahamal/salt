# Kathmandu: the plan for the game's map

*Put away on 2 January 2027. The city is now built by [FINISH_KATHMANDU.md](../FINISH_KATHMANDU.md) and [CITY.md](../CITY.md).*

Written 30 December 2026. This is a plan. Nothing in the game has been changed for it.

**In one sentence:** a ring road round a valley, a green strip of parks down the middle, old lanes to the west of it and avenues to the east, Patan over the river, and a great sight at each edge.

If a player can hold that sentence in their head, they can find their way. Everything below serves it.

**The three things to agree on** are at the end, under [What I need from you](#what-i-need-from-you). The rest can be read or skipped.

---

## 1. What we are making, and for whom

Two kinds of people will play this map.

- **Somebody from Kathmandu.** They should know where they are at once, and laugh when they see their own corner. They will forgive a short road. They will not forgive Thamel on the river.
- **Somebody who has never been.** They will not know what is missing. They need a city that is easy to learn, good to drive in and good to fight in.

The map is not a survey. It has to be **right in order, wrong in size**: everything the correct side of everything else, on the correct road, but closer together, with the famous things bigger than life.

It has two jobs, from the [game plan](../GAME_PLAN.md):

1. **The story** has the whole city. You drive across it, get chased across it, and learn it.
2. **Each neighbourhood is also an arena** for an online match, played by itself.

These want opposite things. A story wants distance, so that a drive feels like a drive. A match wants everybody close. The old map tried to do both with one even spread of streets, and did neither. This plan keeps them apart: **tight fighting grounds, joined by good driving roads.**

## 2. What went wrong before

| What I did | What came of it |
|---|---|
| Placed roads and places from memory | Thamel filled all the ground from Kantipath to the river. It really fills about half |
| Shrank each area by a different amount | One block stood for 3 metres in Basantapur, 15 in Thamel and 23 across the ring road. That is why it felt like patches |
| Filled every gap with houses | Streets with no purpose, and nothing to tell one from the next |
| Moved things without showing before and after | You found the changes by playing, and we went back and forth |
| Mended one spot at a time | Each fix was right and the whole was still wrong |

The new method has to make each of these impossible, not just less likely.

## 3. The method: one shrink for the whole city

The real roads, rivers and landmarks come from the [real map](../../../kathmandu-map/README.md). They are then put through **one squeeze**, the same for everything.

Think of the real map printed on rubber. We let the middle stay large and press the outskirts together. Rubber can stretch, but two places on it can never swap sides, and two roads that cross still cross. So the order of the city cannot go wrong, whatever sizes we choose.

Then comes one more step. The landmarks are swollen to a size worth playing in, and the roads beside them bend to make room.

I have tried this, to see whether it works before asking you to agree to it:

![The real city, and the same city squeezed](../kathmandu-shrink.svg)

*The right side is raw: straight out of the machine, not tidied. Kinks and loose ends in the roads are to be cleaned by hand.*

| What I measured in the trial | Result |
|---|---|
| Size | 494 by 502 blocks, about 1% more ground than the map we have |
| Landmarks tried | 54 |
| Checks that one place is still the right side of another | 2,661 |
| Of those, wrong | **None** |
| Landmarks lying over one another | None |
| How far a landmark had to be nudged to make room | About 1 block for most; 10 at the worst (Shahid Gate) |

**What the trial did not solve.** Many landmarks still touch the edge of a road, mostly by one to three blocks, and a few by more. In a few small spots the rubber was pressed so hard that it creased. Both happen where big things are packed together: round Rani Pokhari, Basantapur and Patan Durbar. Those spots need their roads drawn by hand, and I expect that to be the slowest part of the work.

### How much each part is squeezed

| Part | Real metres to one block, roughly |
|---|---|
| Basantapur and New Road | 6 to 8 |
| Thamel, Asan, the parks | 7 to 14 |
| Patan's old town | 11 to 18 |
| Singha Durbar, Pashupati, Swayambhu | 11 to 22 |
| Baneshwor, Baluwatar, Sanepa, Maharajgunj | 25 to 50 |

It changes gradually from one to the next. The last row is where the city is mostly houses, and is what we give up.

## 4. How the map plays

### Three speeds

The [level design handbook](../LEVEL_DESIGN.md) says there are three ways to be somewhere in this game: in a car, on foot and on a roof. In this city they are three different maps laid over each other.

| | Where it is best | What beats it |
|---|---|---|
| **Car** | The ring road, the avenues, the loop round the parks | Lanes too narrow to follow into |
| **Foot** | Thamel, Asan, Patan, Basantapur | Being caught in the open on Tundikhel |
| **Roof** | The old town, where houses stand shoulder to shoulder | Slow to get up, slow to leave |

This is lucky: **the real city already works this way.** West of Kantipath it is lanes. East of it, avenues. So Kantipath is the line where the game changes, and crossing it is a decision. Chased by a car, run west. Chased on foot, get east and find something to drive.

That one line should be felt everywhere: in the width of the streets, the ground underfoot, and the height of the houses.

### The driving loops

A driver needs circles, not a grid. There are three, one inside another.

| Loop | Goes | Length | A lap in an ordinary car, flat out |
|---|---|---|---|
| **The parks** | Up Kantipath, across at Rani Pokhari, down past Ratna Park, back at Shahid Gate | About 390 blocks | About 45 seconds |
| **The middle** | Kantipath, Tripureshwor, Maitighar, Putalisadak, Kamal Pokhari, Jamal | To be measured | Aim for 70 to 90 seconds |
| **The ring road** | All the way round | About 1,600 blocks | About 3 minutes |

The parks loop is a lap of a match, at the length the handbook asks for. The ring is the long drive, and the thing a lost player always finds.

Spokes join them: Lazimpat to the north, Dilli Bazaar to the east, New Baneshwor to the south-east, Kupondole to Patan, Kalimati to the south-west. Each is a real road, and each leads from the middle to one of the great sights or on towards it.

### How far things are

From Tundikhel, as measured on the trial (adding a quarter to a third for bends):

| To | On foot | By car |
|---|---|---|
| Asan | 38 s | 16 s |
| Basantapur | 41 s | 17 s |
| Singha Durbar | 40 s | 17 s |
| LOD, in Thamel | 70 s | 29 s |
| Patan Durbar | 73 s | 30 s |
| Pashupati | 85 s | 35 s |
| The airport | 87 s | 36 s |
| Swayambhu | 95 s | 40 s |
| Boudha | 121 s | 50 s |

These are good numbers for the story. Nothing is more than a minute's drive from the middle, so no mission is a chore, and Boudha still feels like going somewhere. They are also why **a match cannot use the whole city**: the handbook wants nobody more than half a minute on foot from the heart.

### Something every ten seconds

Driving at speed you pass 80 blocks in ten seconds. So on every main road there is to be **something at least every 80 blocks**: a landmark, a bend, a bridge, a roundabout or a choice. This is the rule that decides what is kept in the squeezed parts. A stretch that has nothing gets shorter until it does.

## 5. The fighting grounds

Eight places are built as arenas. Each has a different feel, so that choosing a map is a real choice.

![The eight fighting grounds](../kathmandu-grounds.svg)

| Ground | In a sentence | How it fights | Heart | Players |
|---|---|---|---|---|
| **Thamel** | Neon lanes with a club hidden at the end of an alley | Close, round corners, at night | Thamel Chowk | 6 |
| **The old town** | Six little squares tied together by one crooked bazaar street | Close; roofs matter most here | Asan | 4 |
| **Basantapur** | A palace shut in on every side, entered by doorways | Room to room | Nasal Chowk | 4 to 8 |
| **The parks** | Two avenues with open ground between, and cars on both | Open; cars against people | Ratna Park | 8 |
| **New Road** | A shopping street with a tower at one end and a palace at the other | Middle distance; shop fronts and side lanes | The foot of Dharahara | 4 |
| **Boudha** | A ring round a ring | Circling; you never see who is on the far side | The gate | 4 |
| **Swayambhu** | A hill with one long stair and two back ways | High against low | The top of the steps | 4 |
| **Patan** | Three courts in a row, and a maze behind them | Mixed; the best all-round one | Durbar Square | 6 |

The player numbers follow the handbook: about 1,000 to 1,300 blocks of ground each. So most of these are smaller matches than the handbook's eight, and only the parks has room for a full one. They are first guesses. Basantapur has been measured with bots and works with eight, because its walls make it feel larger.

### Every ground obeys the same rules

- **One heart**, with the strongest thing to pick up, in the most exposed spot.
- **Three ways into every square**, at least one too narrow for a car.
- **No road straight through a square.** Asan is the model: its real streets come in at angles, so nobody can shoot or drive across it.
- **No dead end without a second way out**, a doorway or a roof. Maitidevi's strange dead ends stay, because they are there to be strange. They hide things.
- **Squares 12 to 30 blocks across.** Smaller than that, and it is a doorway. Bigger, and it is a car park.
- **Low roofs in play, all one height.** Two or three runs in each ground, with three ways up.
- **Its own ground underfoot:** brick in Patan, worn stone in Asan, tarmac and neon in Thamel, grass in the parks. From above, the ground is how you know where you are.

### Holy places

[The story](../STORY.md) already says that nobody is attacked at Pashupati, and that it is read by somebody from Kathmandu before it is built. So **Pashupati is not an arena.** It is a story place, quiet, and the more powerful for it.

For Boudha and Swayambhu I propose that fights happen in the streets, rings and steps around them, and never on the stupa itself, which cannot be climbed or damaged. If you would rather leave those two out of matches altogether, the other six are enough to begin with.

## 6. The parts between

These are not arenas. Each gets **one job**, so that none is just filler.

| Part | What it is for |
|---|---|
| **Durbar Marg and the palace** | The smart street. Expensive cars to steal, wide and straight, with the palace gate at the end |
| **Lazimpat** | The curving escape north: embassies, hotels, high walls and nowhere to turn off |
| **Naxal and Kamal Pokhari** | Leafy, with parks and flats. Good for losing somebody |
| **Dilli Bazaar and Maitidevi** | The crowded short cut. Quick if you know it, a trap if you don't |
| **Singha Durbar** | The place you are not supposed to be. Walls, guards and police |
| **New Baneshwor** | Wide road, big buildings, heavy traffic: the chase road |
| **Tripureshwor and Teku** | The river front and the back of the city |
| **Kupondole and Pulchowk** | The bridge and the climb into Patan |
| **Jhamsikhel and Sanepa** | Cafes and quiet lanes south of the river |
| **The airport** | Where the story starts. One long open run beside the ring road |
| **The university** | Green, open and far from everything, for races and practice |
| **The zoo** | A joke waiting to happen. See [the side games](../SIDE_GAMES.md) |

**Neighbourhoods look different on purpose.** I have most of the building styles already: packed old houses, leafy blocks, modern flats, crowded and haphazard. What changes is that each is used in one part of the city and means something there.

## 7. What is true and what is a lie

### True, always

1. **Which side things are on.** Swayambhu is west, Boudha north-east, Patan south over the river.
2. **Which road leads where**, and what it crosses on the way, in order.
3. **The shape of the famous roads:** Kantipath and Durbar Marg running side by side, New Road ending at the Juddha statue, the bend at Thapathali, the slant of the street from Asan to Basantapur.
4. **What is next to what.** Paknajol lies between Thamel and the river. The Garden of Dreams is beside the palace.
5. **The look of a landmark** from above.

### Lies we tell for the game

1. **Distances.** All of them.
2. **The size of famous things.** Basantapur and Asan are far too big against the houses round them.
3. **The number of streets.** A small handful of the real ones.
4. **The width of roads.** Wide enough to slide a car round a corner.
5. **Gaps closed.** Where the real city has a long dull stretch, ours does not.
6. **Doors that don't exist.** A way through a building wherever a fight needs one.
7. **Fewer walls.** Real embassies and palaces are walls for half a kilometre. Ours have gates and gaps.

### The taxi test

Ten trips anybody in Kathmandu could describe to a driver. On our map the same directions have to work, turn by turn.

1. Airport to Thamel, by Gaushala, Gyaneshwor and Kamal Pokhari
2. Thamel to Patan Durbar, by Kantipath, Tripureshwor, Thapathali and Pulchowk
3. Ratna Park to Boudha, by Dilli Bazaar, Gaushala and Chabahil
4. Basantapur to Swayambhu, over the Bishnumati
5. Kalanki to Maitighar, by Kalimati, Teku and Tripureshwor
6. Maharajgunj to the palace, by Lazimpat
7. On foot, Rani Pokhari to Basantapur, by Asan, Indra Chowk and Makkhan
8. The palace gate to Bhadrakali, straight down past Ratna Park
9. Koteshwor to Singha Durbar, by New Baneshwor and Maitighar
10. All the way round the ring road, naming each junction

The program can check that the roads allow each trip. **You can check that it feels right**, and that matters more.

## 8. In, out, and later

**In:** all the landmarks we have, and these, which were missing or lost among the small ones: Freak Street, Maru Ganesh, Bishal Bazaar, the Juddha statue, Teku Dobhan where the rivers meet, the Aircraft Museum, the Central Jail and the steps at Arya Ghat. The jail and the airliner are gifts to a crime story.

**Out:** Bhaktapur, as you said. The road towards it leaves the ring at Koteshwor and ends at a gate, so it can be added one day. Also left out are Chandragiri, Chobhar, Kopan, Kirtipur town and Budhanilkantha.

**Squeezed until little is left:** Balaju, Gongabu, Maharajgunj, Kalanki, Koteshwor and Satdobato. Each keeps its junction, its name and one thing to know it by.

**From your notes, kept as they are:**

- Maitidevi is dense and haphazard, with odd dead ends.
- The Bus Park is small.
- The palace has its whole block.
- Jame Masjid stays and the Annapurna is gone. The real mosque is by Ghantaghar, a little further down than where I had put it, so it moves there.
- The Yak & Yeti is down its own lane, and is the only hotel with a pool.
- LOD is down an alley. Purple Haze is small.
- There are three embassies.
- Jhamsikhel, Durbar Marg, the university and New Road are all there. Last time I lost them without telling you.

**The story needs** a track north by the river from the airport to above Guhyeshwari, and steps down to the water at Pashupati. Both go into the first layout, not in afterwards.

## 9. How it gets built

Five stages. **Each ends with something you look at, and the next does not start until you say so.**

### Stage 1. The flat picture

I trace the roads properly, tidy the kinks, fit the landmarks and draw the whole city flat: the real one on the left, ours on the right. It comes with a list of everything left out.

**Drawn on 30 December 2026:** `kathmandu-map/side-by-side.html`, beside this project's folder. It waits for the owner's corrections.

*You:* draw on it, or say "this is wrong". Changing a road here costs a minute. Changing it later costs a day.

### Stage 2. The grey city

The roads, rivers, landmarks and plain houses go into the game, under a new name, beside the old map. Nothing old is deleted. You can drive the ring and walk from Rani Pokhari to Basantapur.

**Built on 30 December 2026, and waiting for the owner to drive it:** `/?map=valley&view=1`. The description is `maps/valley.city.ts`, its new landmarks `maps/valley.places.json`; the old map is as it was. After the flat picture the owner said four things, which changed it:

- **Fun before accuracy.** Roads are straights with round corners, drawn for driving. The real map says only what is next to what.
- **A landmark's building is one thing and its grounds another.** The building is what is seen; the grounds are cut down to what is good to play in. Narayanhiti is far smaller.
- **The modern waterfront is kept:** glass along both banks at UN Park, and modern blocks in Sanepa, Jhamsikhel, Jawalakhel and Baneshwor.
- **Lalitpur is larger east of the main road than west of it.**

*You:* drive it for fifteen minutes. Is it the right size? Do you get lost? If the size is wrong, one number changes it everywhere.

### Stage 3. The middle, made good

The parks, the old town, New Road and Thamel, with Basantapur fitted in. They come first because Reel One of the story happens there: the bus park, Tundikhel, Ratna Park, the lanes, Basantapur, LOD.

Cover, ways through, roofs, starting points and pickups are placed by the handbook. Bots play it, and I bring you the numbers.

*You:* play each one. A ground is **locked** when you like it.

### Stage 4. The edges

Patan, then Swayambhu and Boudha, then Pashupati and the airport for the story.

### Stage 5. The old map goes

Only when you prefer the new one. Then detail begins, an area at a time, as we have always said.

### What is kept and what is replaced

| Kept | Replaced |
|---|---|
| Every landmark already built | Where it stands |
| The way houses are made from streets | The streets |
| The building styles, including the crowded one | Which neighbourhood gets which |
| Basantapur, exactly as it is | The streets that lead up to it |
| Everything else in the game | Nothing |

## 10. How we stop going back and forth

This matters as much as the map.

1. **One picture before every change.** Before, after, and a list of everything that moved. If something moved that you did not ask about, it is on the list.
2. **Locked means locked.** Once you approve an area, it is stored as it is. A change elsewhere cannot touch it, and the program refuses if one tries.
3. **Real positions only.** Nothing is placed by hand from memory. If a place has to move away from where the squeeze puts it, the file says how far and why.
4. **A quick check every time**, taking seconds: right order, right crossings, no overlaps, every place reachable. The slow tests run only when you ask.
5. **You talk about places, not coordinates.** "Asan is too far from Rani Pokhari" is all I need.

## 11. How we know it is good

**Familiar**

- All 2,661 order checks pass, and the ten taxi trips work.
- You name ten places from an unlabelled picture. Better still, a friend from Kathmandu does, without being told what it is.

**Playable**, from the handbook's own marks:

| | Aim |
|---|---|
| From appearing to the first fight | 12 to 15 seconds |
| Hurt within 3 seconds of appearing | Under 1 time in 20 |
| Pickups used at least once in a match | 9 in 10 |
| Time spent in cars, in the grounds that have them | A third to a half |
| Fights in the heart of a ground | 15 to 25% |
| A new player can say where they are | After one match |

**Fun.** No number says this. You play it, and would rather play it than the last one.

## 12. What could go wrong

| Risk | What I would do |
|---|---|
| **The middle is too crowded.** It has the most landmarks and the most roads, and the trial creased there | Give it more room by squeezing the outskirts harder. If that is not enough, drop the smallest landmarks and show you which |
| **Too few roads.** The main roads and their pavements cover about 12% of the ground. The handbook wants 15 to 25% | Neighbourhood streets add to this. I choose them for the loops they make, not to fill space |
| **Swayambhu and Boudha feel far for a match** | They are matches of their own, so nobody travels there during one |
| **Grounds next to each other blur together** | A hard edge between them: Kantipath, a wall or a change of ground |
| **Too large for a phone** | It is the same size as now, and the city is already drawn a patch at a time. Smoothness on a phone has still never been measured, so I would do it at stage 2, before anything is built on top |
| **It is correct and dull** | Fun wins. If a true street makes a bad fight, the street changes and goes on the list of lies |

## What I need from you

1. **Is this the right shape?** The sentence at the top, and the picture in part 3.
2. **Boudha and Swayambhu:** fights around them, or no fights there at all? My choice is around them, never on them.
3. **Is there anywhere you would miss** that is on neither list in part 8?

If the first is a yes, stage 1 can begin. The other two can be answered when you see the flat picture.

---

*Roads, rivers and positions are from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. A map made from it has to carry that credit, so the game's credits will need the line too.*
