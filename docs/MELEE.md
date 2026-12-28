# Fists, the khukuri, and throwing

A plan, written 28 December 2026. **Nothing here is built.** It waits for the owner's yes to the questions in part 9.

Line numbers are from the code as it stood that day. Files marked **(busy)** had unsaved work in them from the Amaravati UI session, so their lines will move.

## 1. The plan in short

1. **One new button: hit.** You always have your fists. Three blows; the third knocks a person down. It never takes your gun out of your hand.
2. **One new button: throw.** Hold it to see where it will land, let go to throw. Grenades and petrol bombs leave the weapon list and live in a pocket of their own.
3. **The khukuri is a real weapon you find.** Carry one and the hit button uses it. You can also hold it like any other weapon.
4. **Guns stay as they are.** No gun's damage, speed or reach changes. The running tackle stays as it is.

| Part | Salt City | Amaravati |
|---|---|---|
| Fists | Yes | Yes |
| Throwing as a second slot | Yes | Yes |
| Khukuri | No. The code is shared, but none is placed on its maps | Yes, placed on Kathmandu's maps and used in the story |

No switch is needed for the khukuri. Each game has its own maps, and a weapon only turns up where a map places it.

## 2. How it works today

**The weapon list.** Eight weapons, numbered 0 to 7: pistol, SMG, shotgun, rocket, flamer, Molotov, grenade, electro ([weapons.ts:3](../src/sim/data/weapons.ts#L3)). X, Z or the wheel goes round the ones you have ([weapons.ts:79](../src/sim/weapons.ts#L79)). The pistol never runs out, though it does reload. So **nobody is ever out of ammunition**: the only moment without a shot is a reload, 0.9 seconds for the pistol.

**Throwing.** Grenade and Molotov are in that same list. To throw one you put the gun away, press fire, then find the gun again. The throw lands where the cursor is ([weapons.ts:71](../src/sim/weapons.ts#L71)), between about 1.5 and 10.5 blocks for a grenade and 8 for a Molotov. A line and a ring show where: green, or red if it would land within 2.7 blocks of you ([main.ts:690](../src/main.ts#L690) **(busy)**).

**The tackle.** Run in a fairly straight line for a second, touch somebody, and they go down for 0.8 seconds and lose 12 health. It happens by itself, once every 1.5 seconds, never to your own side ([onfoot.ts:518](../src/sim/onfoot.ts#L518)).

**What the numbers of the weapons touch.** This decides where a khukuri can go.

| Uses the number | Where | What it means |
|---|---|---|
| Pickups on every saved map | [format.ts:147](../src/map/format.ts#L147) | Never renumber the eight. Old maps would hold the wrong things |
| Health is number 10 | [weapons.ts:25](../src/sim/data/weapons.ts#L25) | 8 and 9 are free. **The khukuri takes 8**, and only one more weapon fits after it |
| Your ammunition, online | [protocol.ts:214](../src/net/protocol.ts#L214) | Grows by itself, 3 bytes for one more weapon. The online version number must go up |
| The picture and name | [icons.ts:56](../src/render/art/icons.ts#L56) | A new line in each |
| The model in the hand | [chars.ts:45](../src/render/chars.ts#L45) | A list in the same order. A new entry at the end |
| What bots think a pickup is worth | [bots.ts:71](../src/sim/ai/bots.ts#L71) | Same. Without an entry, a bot's sums go wrong |

**Two things found on the way:**

- The message a player sends online has 16 switches for buttons, and **15 are used** ([protocol.ts:41](../src/net/protocol.ts#L41)). Two new buttons would not fit. But the "special" button (drop a mine) does nothing on foot, so **throw can use that one, and hit takes the last free one.**
- `docs/STORY.md` lists "fighting by hand" as something the game already has. Today that is only the tackle.

## 3. Fists (both games)

**Press V.** Each press is one blow, and holding it down keeps hitting. Leave a gap of 0.6 seconds and the count starts again.

| Blow | Lands after | Next one after | Damage | What it does |
|---|---|---|---|---|
| First | 0.10 s | 0.32 s | 12 | A small shove |
| Second | 0.10 s | 0.32 s | 12 | A small shove |
| Third | 0.10 s | 0.55 s | 20 | Knocks them down for 0.6 s |

- **Reach:** 0.85 of a block from middle to middle. Two people touching are 0.32 apart. It covers a wide arc in front, about 50 degrees each side, because exact aim is hard from above.
- **A half step.** Each blow carries you 0.35 of a block forward. Everybody runs at the same pace, so without it a person backing away could never be hit.
- **It takes 7 blows and about 2.5 seconds** to beat a person with full health.
- **No endless knock-downs.** Somebody who has been knocked down, by a blow or a tackle, cannot be knocked down by a blow again for 2 seconds. They still take the damage.
- **A roll dodges it,** in the first 0.2 seconds, as it does a bullet.
- **Not through walls,** and not at somebody more than 0.6 of a level above or below.
- **Not while** swimming, on a ladder, rolling, knocked down, under arrest or in a vehicle. In Tag, whoever is IT still cannot attack.

**When it happens by itself.** In one case only: you press fire afresh while your gun is reloading, and somebody is within reach. Then fire is a blow. A loaded gun always shoots, even nose to nose. Otherwise the gun would seem broken at the worst moment.

**Beside the tackle.** The tackle opens and the fists follow. Nothing about the tackle changes.

**What it does to other things:**

| To | Fists | Khukuri |
|---|---|---|
| People of the city (40 health) | Third blow | Second cut |
| Someone riding a motorbike, scooter or bicycle | The third blow knocks them off | Any cut knocks them off |
| A closed car | A thud, no damage | 6 damage (a pistol bullet does 11) |
| Someone inside a closed car | Safe | Safe |
| Bins, crates, signs | The third blow breaks them | One cut breaks them |
| Fuel barrels | Nothing | Nothing. They must never go off in your face |

**The city notices, but less.** People take fright at a pistol from 7 blocks. For fists that would be 2.5, and for the khukuri 4. Hurting somebody still raises your wanted level by the same rule as now.

**How it feels from above.** On foot the camera shows about 8 or 9 blocks from top to bottom of the screen, so a person is small. Fingers and faces do not read. What reads:

- the whole body turning into the blow, with one arm thrown out long;
- the other person jumping back, with the white flash that a hit already gives;
- a short, dull thud, and a small shake of the picture on the third blow only.

## 4. The khukuri (Amaravati)

### What it is

| Fact | Source |
|---|---|
| About 40 to 45 cm long, 450 to 900 g. The blade is 26 to 38 cm | [Wikipedia](https://en.wikipedia.org/wiki/Kukri), [Nepal Traveller](https://nepaltraveller.com/sidetrack/khukuri-the-distinctive-nepalese-weapon) |
| The blade bends forward. It is narrow by the handle, wide and heavy towards the tip | [Tastes of History](https://www.tastesofhistory.co.uk/post/dispelling-some-myths-the-kukri) |
| Handle of hardwood or water-buffalo horn. The scabbard is wood, often covered in leather | [Wikipedia](https://en.wikipedia.org/wiki/Kukri) |
| Two small tools ride with it: the karda, a little knife, and the chakmak, for sharpening | [Wikipedia](https://en.wikipedia.org/wiki/Kukri), [Khukuri House](https://thekhukurihouse.com/khukuri-handling) (a maker) |
| A notch by the handle. It keeps blood and sap off the hand and marks where sharpening stops. The holy meanings given for it differ from source to source | [Wikipedia](https://en.wikipedia.org/wiki/Kukri), [Nepal Traveller](https://nepaltraveller.com/sidetrack/khukuri-the-distinctive-nepalese-weapon) |
| Villagers tuck it into the patuka, the cloth round the waist, at the front. Others wear it at the side, away from the hand that draws | [Khukuri House](https://thekhukurihouse.com/khukuri-handling) |
| First of all a tool: firewood, clearing, cooking, meat | [Forces News](https://www.forcesnews.com/services/gurkhas/kukri-your-guide-iconic-gurkha-weapon), written with help from the Gurkha Museum |
| Worshipped at Dashain | [Annapurna Express](https://theannapurnaexpress.com/story/36481/) |
| "It must draw blood before it is put away" is **a myth** | [Forces News](https://www.forcesnews.com/services/gurkhas/kukri-your-guide-iconic-gurkha-weapon), [Tastes of History](https://www.tastesofhistory.co.uk/post/dispelling-some-myths-the-kukri) |
| Waving one about in the city gets you arrested: it happened in Naxal in 2015 | [Himalayan Times](https://thehimalayantimes.com/ampArticle/139646) |

**Not certain.** Sources use opposite words for which side is sharp. Most say the inside of the bend. Check it against photographs before it is drawn. I also found no clear statement of the law on carrying one.

### Treating it with respect

- It is called **khukuri** everywhere in the game, never "kukri" or "machete".
- No limbs come off, there is no extra blood, and nobody jokes about it.
- The blood myth is not used, not even as a loading tip.
- None is placed at a temple or stupa. The art rules already say no pickup goes there.
- It is not the badge of a gangster. In the story it should first be seen doing ordinary work: cutting wood, or a kitchen.

### How it looks

- Drawn about 0.30 long before the game's usual shrinking. That is half as big again as life beside the figure, as the pistol and the others are drawn large too. On a screen 900 pixels tall it is about 25 pixels.
- **Three shapes only:** a dark handle, a narrow piece of blade, and a wide piece bent well forward. The bend is made stronger than in life, because the bend is what says khukuri. The notch and the two small tools are too small to see in the hand. They go in the picture on the pickup and the display.
- **The cut is flat and sideways,** so the blade shows its broad face to the camera. A thin pale curve follows it for a tenth of a second.
- **When it is put away,** a dark scabbard sticks out at the left hip, so you can see who has one before you get close.

### Who has it

**You find it.** Three or four lie about in a Kathmandu match, in narrow lanes and courts, back 30 seconds after being taken. You keep it until you die. If it was in your hand when you died, it is left where you fell.

I would not give one to everybody. Fists would then never be used, and it would be nothing special.

Picking one up does not take the gun out of your hand, though a new gun does do that today ([rules.ts:71](../src/sim/rules.ts#L71)).

### Numbers

34 damage a cut, one cut every 0.5 seconds, reach 1.1 blocks. A cut lands 0.12 seconds after you press. If a gun is in your hand, the first cut takes 0.15 seconds more, for drawing it. That is the reason to choose it from the list and hold it. Held that way, fire cuts too.

| Weapon | Seconds to beat 100 health | Reach in blocks | Shots or blows |
|---|---|---|---|
| Flamer | 0.79 | 3 | burns |
| Shotgun | 0.85 | 4.5 | 2 |
| SMG | 0.94 | 8.5 | 12 |
| **Khukuri, in hand** | **1.12** | **1.1** | **3** |
| Electro | 1.18 | 4.2 | a beam |
| Pistol | 1.20 | 9 | 5 |
| **Khukuri, with a gun in hand** | **1.27** | **1.1** | **3** |
| **Fists** | **2.48** | **0.85** | **7** |

The guns' times come from `tools/feel.ts`, at point blank with every shot landing. The bold ones are worked out from this plan, counted from the press. All are to be tuned by playing.

**So it is worth using** round a corner, in a doorway, in the palace courts (4 to 6 blocks across), and while the other person reloads. **It does not beat guns.** Crossing 4 blocks of open ground takes a second, and in that second a pistol has nearly won. It leaves the shotgun and the SMG as the better close weapons, but it never runs out and is much quieter.

## 5. Throwing as a second slot (both games)

### Three ways to do it

| | A. Hold and let go | B. A quick key as well | C. Take it out first |
|---|---|---|---|
| How | Hold G to aim, let go to throw. The gun never leaves your hand | One tap throws. Grenades also stay in the weapon list | G puts a grenade in your hand. Fire throws it, and the gun comes back |
| Good | One key. You see where it lands | The least change | Nearest to today |
| Bad | You cannot shoot while aiming it | Two ways to do one thing. A tap throws blind | Two presses, and an easy one to forget |

**I recommend A.** A quick tap still works: it throws at once to where the cursor is.

### How A works

- **Hold G:** the line and ring appear, just as now. You can run and jump. You cannot shoot.
- **Let go:** it is thrown. The gun is ready again after 0.3 seconds, and the next throw after 0.8, as now.
- **Change your mind:** roll. The throw is called off and you keep it. Being knocked down or getting into a car does the same.
- **Grenade or Molotov:** if you have both, X, Z or the wheel changes between them while G is held. Run out of one and it changes to the other.
- **A reload waits** while you aim a throw and until the gun is back. Otherwise you would lose nothing by throwing.
- **They leave the weapon list,** so changing guns has two fewer stops. Picking one up no longer swaps your gun.
- **When you die,** the gun in your hand is dropped as now. If that was only the pistol, your throwables are dropped instead.

**It makes grenades stronger,** because today the price of one is having no gun out. So I would also carry fewer: **up to 4 of each, 2 from a pickup.** Today it is 15 and 5. `docs/INTERFACE.md` already draws them as up to four small pictures.

### On the screen

It fits the design in `docs/INTERFACE.md` and adds no new box:

- **Under the weapon card, top right:** one small picture for each one you carry, of the kind you would throw next. Nothing if you have none.
- **While you hold G,** those pictures come forward and the gun's card dims, as it does for a reload.
- **A small khukuri** sits beside them if you carry one and it is not in your hand.
- **In the news of who got whom:** a fist, and a khukuri. The tackle has no picture of its own today and shows a skull. It should have the fist.

## 6. The controls

Keys already used in a match: W A S D and the arrows, Space, E, F, Enter, Q, R, H, J, K, X, Z, C, M, Tab, Esc, Shift, Ctrl, and 1 to 6 online. **V and G are both free.**

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| **Hit** | V | Right bumper, on foot | A fist button |
| **Throw** | Hold G, let go | Hold the left trigger, let go | Press the button, drag to aim, let go |
| Change what is thrown | X, Z or wheel while held | Y while held | Tap the gun button while held |
| Call it off | Q or right click | B | The roll button |

- **Gamepad.** The left trigger does nothing on foot today. The right bumper changes weapon, but so does Y, and the left bumper goes back. In a car both stay as they are.
- **Touch.** The throw button shows only when you have something to throw. A tap throws a middling distance ahead. Drag it like a stick to choose where. Two more round buttons near the right thumb must be tried on a real phone with the UI session. With bad placing they would cover the game or be hit by mistake.
- **Getting out of a car** with the trigger or bumper still held must not throw or hit. The button counts only once it has been let go.
- **Facing.** With the ordinary cursor you face the way you run until you shoot. A blow and a held throw must turn you to the cursor too, as fire does ([main.ts:342](../src/main.ts#L342) **(busy)**).
- **The lock-on** stays off for the khukuri and while a throw is aimed. It reaches 22 blocks, and would turn you to somebody far away.

## 7. Everything it touches

### Online

- **Your own blow is seen at once.** Your machine plays the swing and the half step without waiting. Whether it hit is the server's answer.
- **Where people were.** You see others a little in the past, and at a run that can be most of a block, which is all the reach there is. Bullets already have a cure: the server remembers where every player was for 20 ticks ([server.ts:297](../src/net/server.ts#L297)). Blows need the same. As a guard, somebody who is by now far out of reach is not hit.
- **A knock-down stops your machine guessing** where you are until you are up ([client.ts:346](../src/net/client.ts#L346)). That is one reason only the third blow does it.
- **What is new in the messages:** the last button switch, a "swing" event, a few timers in your own record, and one mark to say who carries a khukuri. The mark fits in a spare part of the weapon number.
- **The version number goes up** from 10. Pages and server must be put out together, and that needs the owner's yes.

### Bots

- **Hit** when somebody is within a block and their gun is reloading, or when they carry a khukuri. They do not chase anybody across open ground with one.
- **Throw** in the same cases as now, but without putting the gun away, and at most one every 6 seconds. Without a limit, eight bots would fill a court with fire.
- **They do not count a khukuri as a gun.** Today anything but the pistol makes a bot think it is armed ([bots.ts:81](../src/sim/ai/bots.ts#L81)).
- Easy bots hit seldom, hard ones more.

### People and police

Those who shoot back today still do. For the story, some people need to fight with their fists only. That is a new choice for a person, set by the mission. No police officer or passer-by carries a khukuri.

### Sound

All made in code, as the sounds are now: a soft rush of air for a swing, a dull thud for a fist, a short clean sound for a cut, and a small scrape when the khukuri is drawn. No screams and nothing wet.

### Movement of the body

Three blows, one cut each way, and a throw with the gun hanging in the other hand. Each is tried in the lab first. The throwing arm exists already ([people.ts:315](../src/render/art/people.ts#L315)), but it expects nothing else in the hands.

### The story

These are suggestions for the Story session, which owns the missions:

- **The robbery (0).** Fists give the player a real fight that can still be lost to six men. It must be lost by numbers, not by the buttons failing.
- **Pashupati (1).** Hitting and throwing are off. `docs/STORY.md` says nobody is attacked there.
- **The courtyards (4).** The best place for it: small courts, doorways, men with fists. A khukuri could be found here, or given earlier by somebody who uses it for work.
- **Missions need** a way to say what the player may carry, and that somebody fights by hand.

## 8. Building it, in small steps

Each step can be played and judged before the next. The display and controls files are **(busy)**, so steps 1, 2 and 4 need a word with the UI session first, or its work saved.

| Step | What you can play | Files | Tests | What could break |
|---|---|---|---|---|
| **1. Fists** | V hits, against bots, with plain sounds and rough movement | `sim/defs.ts`, `sim/sim.ts`, `sim/onfoot.ts`, new `sim/blows.ts`, `net/protocol.ts`, `render/art/people.ts`, `render/chars.ts`, `render/audio.ts`, `render/effects.ts`, `render/art/icons.ts`, `main.ts` **(busy)**, `render/hud.ts` **(busy)** | New `tests/blows.test.ts`: damage, reach, walls, own side, the 2-second rule. Then `melee`, `determinism`, `protocol`, `flicker` | Knock-downs in a loop. The tackle changing by accident |
| **2. Throwing** | Hold G, let go. On the display, on a pad and on a phone | `sim/weapons.ts`, `sim/onfoot.ts`, `sim/lockon.ts`, `sim/rules.ts`, `sim/damage.ts`, `sim/data/weapons.ts`, `sim/ai/bots.ts`, `net/protocol.ts`, `render/chars.ts`, `render/art/people.ts`, `main.ts`, `render/hud.ts`, `input/sticks.ts`, `index.html`, `ui/screens.ts` (the last five **busy**) | `throws` and the throw half of `melee` rewritten for the new button. Then `lockon`, `modes`, `protocol` | Bots that forget to throw. A throw on leaving a car. Rolling into your own fire |
| **3. Online** | Both, with a delay, against a real person | `net/server.ts`, `net/client.ts`, `net/protocol.ts` | `netplay`, `predict`, `lagcomp`, `shots`, with new cases for a blow at a moving person at 60 and 120 ms | Hits that look like misses. Being hit when you were clear |
| **4. The khukuri** | In the lab first, for a yes to its look. Then found and used in Kathmandu | `sim/data/weapons.ts`, `sim/blows.ts`, `sim/weapons.ts`, `sim/rules.ts`, `sim/damage.ts`, `sim/lockon.ts`, `net/protocol.ts`, `render/art/people.ts`, `render/art/items.ts`, `render/art/icons.ts`, `render/chars.ts`, `lab/lab.ts`, `render/hud.ts` **(busy)**. The places on the map: `map/town.ts` and `maps/durbar.ts`, **by the map session** | `blows`, `protocol`, `flicker`, `nothidden`, `city` | A pickup in the wrong place. Adding it to the list in `town.ts` would shuffle every pickup in the city, so it must be added beside the list, not in it |
| **5. Bots and people** | Bots that use all of it. People who fight by hand | `sim/ai/bots.ts`, `sim/ai/people.ts` | `people`, `modes`, and `npm run soak` before and after, comparing what kills whom | Matches getting shorter, or everybody dying by fire |
| **6. Tuning** | A few matches by the owner | The numbers only | `tools/feel.ts` taught about blows | Nothing much |

- Steps 1 and 2 each change the online messages, so **neither goes out to players before step 3 is done.**
- In step 2 bots must learn the new throw at once, or they would stop throwing until step 5.
- **The measure of success:** from a soak of bot matches, blows and cuts together make between 5% and 15% of the kills. More, and they are too strong. Fewer, and nobody has a reason to press the button.

## 9. For the owner to decide

| | Question | I recommend |
|---|---|---|
| 1 | Does everybody have a khukuri, or is it found? | **Found**, three or four in a match. Fists for everybody |
| 2 | Is it in Amaravati only? | **Yes.** Salt City gets fists and throwing |
| 3 | How do you throw? | **Hold G to aim, let go to throw,** with the gun still in your hand |
| 4 | Carry fewer grenades and Molotovs, now that they are easier to use? | **Yes: up to 4 of each**, not 15 |
| 5 | What is built first? | **Fists,** then throwing, then the khukuri |

Everything else here, the keys and the numbers above all, can be changed after playing it.
