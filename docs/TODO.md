# To do: from here to iPhone and Android

Every piece of work between now and the launch, in order. A stage is finished when its "Done when" line is true, not when its boxes
are ticked. Tags say where a thing matters (web, iphone, android; none means everywhere) and `you` marks what only the owner can do or
decide. Marks: `[ ]` to do, `[~]` being done, `[x]` done. What is being made, and why, is in [GAME_PLAN.md](GAME_PLAN.md).

## 1. Settle the look on Kathmandu Yard

Everything built later copies this, so a fault fixed here is fixed once, and a fault left here is copied across a whole city.

**Done when:** you have walked all of Kathmandu Yard by day and have no more comments.

- [x] **A first Kathmandu Yard.** Old town, tourist street, bus park and stupa.
- [x] **Nothing flickers.** Fixed everywhere, with a test that keeps it so.
- [~] **Your art comments.** Give them a neighbourhood at a time, in any words; each becomes a line under "Art comments" below. `you`
- [~] **Buildings.** (In the lab, to be judged: [a chowk](NEW_CHOWK.md) after the palace courts of Patan.) Brick houses, concrete houses, roofs, doors, windows, signs: each kind judged alone in the lab, then in the street.
- [~] **Temple and stupa.** (Done: the old temple replaced by the Kasthamandap, with its pigeons; the stupa rebuilt with prayer wheels.) Your comments on both.
- [ ] **Roofs that hide lanes.** Tall tiled roofs cover the lane behind them; lower them, turn them, or see through them sooner.
- [ ] **Ground and streets.** Paving, kerbs, dust, drains, lane widths.
- [ ] **Street life.** Wires, flags, stalls, cows, shrines, plants, parked bikes.
- [ ] **Vehicles.** Microbus, judged beside the older ones (the auto rickshaw and town taxi have been redrawn; painted bus, painted and overloaded truck, cycle rickshaw, hill jeep, Safa Tempo and hatchback are new).
- [ ] **People of Kathmandu.** Clothes, hats and loads that belong here: vendors, porters, monks, students, trekkers, traffic police.
- [ ] **The main character and the rivals.** How they look from above, told apart at a glance.
- [ ] **Light.** Day, dusk and night in the tourist street, with signs and windows lit.
- [ ] **Colour check.** Players, pickups and danger stand out against brick everywhere.
- [ ] **Nepali signs checked** by somebody who reads Nepali. `you`

## 2. Prove it on real phones

Early, because what fails on a phone changes the art and the size of the city.

**Done when:** a full match on Kathmandu Yard is smooth and comfortable to play on one iPhone and one ordinary Android phone.

- [ ] **Put the current game online** so phones can open it. `you` (each deploy needs your go-ahead)
- [ ] **Play it on your iPhone and an Android phone.** What is awkward, small, slow or hot. `you`
- [ ] **Measure it.** Frames a second, loading time, memory and battery on each phone.
- [ ] **Loading time.** Under five seconds on a phone; build less at the start, and show progress.
- [ ] **New matches start slowly.** The match server unpacks the whole valley for each one: 2 to 20 seconds on this Mac. Keep one ready. Measure the live server too.
- [ ] **Steady speed.** Thirty frames a second at least on the ordinary phone, sixty on the good one.
- [ ] **Touch controls.** Sticks, aiming, driving, getting in and out, throwing: each tried with thumbs.
- [ ] **Small screens.** Text and buttons readable; clear of the notch and the home bar.
- [ ] **Interruptions.** A call, a locked screen, another app: the game pauses and comes back.
- [ ] **How big can the city be?** Load a city-sized test map on the phones before one is designed.

## 3. The core fight, made right

**Done when:** strangers play three matches in a row without being told how, and ask for another.

- [ ] **Walking, aiming, shooting** tuned on the Yard: every weapon has a use, none is always best.
- [ ] **Driving** in narrow streets: every vehicle turns, stops and squeezes as it should.
- [ ] **Hits you can feel.** Screen, sound and vibration for giving and taking damage.
- [ ] **Weapons in hand.** Held guns, firing, reloading, throwing.
- [ ] **Bots** that use lanes, roofs and cover, at three honest levels.
- [ ] **Police** tuned for Kathmandu's streets.
- [ ] **Which modes to keep.** Deathmatch, Teams and Capture proposed; the rest put away. `you`
- [x] **The two failing `predict` checks** looked into: a car covers less ground than the test expects.

## 4. One complete slice

One neighbourhood, one mission and one match, all finished to the standard of the final game. It shows what everything else costs.

**Done when:** it could be shown to a stranger as the finished game, only short.

- [ ] **Your story.** The notes, in any form. `you`
- [ ] **Story plan.** Ten to fifteen missions, who is in them, where each happens.
- [ ] **What a mission can ask for.** Follow, chase, deliver, defend, escape, fetch, race: the pieces missions are built from.
- [ ] **How the story is told.** Drawn faces with speech, pictures, or scenes in the game. `you`
- [ ] **One mission,** from its first word to its reward.
- [ ] **One neighbourhood** to full finish, used by the mission and by an online match.
- [ ] **Saving.** Progress kept on the device, and safe when the game is updated.
- [ ] **Failing and trying again** without walking back across the city.
- [ ] **Show it to five people** and watch them without helping. `you`

## 5. Build Kathmandu

**Led by [FINISH_KATHMANDU.md](FINISH_KATHMANDU.md) and [CITY.md](CITY.md) since 2 January 2027**: what is done and what is next is there, and the list below is older.

One big city for the story. Each neighbourhood is also an arena with its own edges for online shootouts.

**Done when:** every neighbourhood passes the level design tests alone, and the whole city can be crossed without a dull stretch.

- [ ] **City plan on paper.** Neighbourhoods, ring road, river, hills, how they join; approved before building. `you`
- [ ] **How a neighbourhood closes** for a match, and how the city opens for the story.
- [ ] **The whole city in plain blocks,** driven and walked, before any art.
- [ ] **Old town.** Squares, lanes, courtyards, temples.
- [ ] **Tourist street.** Signs, bars, rooftops.
- [ ] **Stupa quarter.** The ring of houses, monasteries, rooftop cafes.
- [ ] **Riverside.** Steps, bridges, temples by the water, treated with respect.
- [ ] **Bus park and ring road.** Room for vehicles and chases.
- [ ] **Any others the story needs.** `you`
- [ ] **Places that do something.** Garage, hospital, police station, tea shops, hideout.
- [ ] **Traffic and crowds** that differ from one neighbourhood to the next.
- [ ] **Drawing only what is near,** so the city stays fast on phones.
- [ ] **Each neighbourhood measured** as an arena: spawns, pickups, fights, fairness.
- [x] **Old maps cleared.** Five deleted; Old Saltmarsh and Miami hidden from players.
- [ ] **Move the last tests** off Old Saltmarsh and Miami, and delete both.
- [x] **Crooked lanes in the old town.** Rows of square houses at angles, with a run over the roofs. In the south of Kathmandu Yard.
- [ ] **Saltmarsh taken off** the players' list when Kathmandu goes on it.

## 6. The whole story

**Done when:** it can be played from beginning to end, and testers want to know what happens next.

- [ ] **All missions** built.
- [ ] **Characters** drawn and written.
- [ ] **Side things to do.** Races, deliveries, finds on rooftops.
- [ ] **Money and rewards.** What is earned and what it buys, inside the game only.
- [ ] **Learning by playing.** The first missions teach the controls.
- [ ] **Difficulty.** Easy enough to finish, hard enough to care.
- [ ] **Words checked,** in English, and in Nepali if we offer it. `you`

## 7. Cards: Marriage, Call Break and Gin, in both cities

Stands apart from the rest, so it can be made at any time.

**Done when:** you choose to play it on your phone for its own sake.

- [ ] **Agree the rules** in the game plan. `you`
- [ ] **A plain version,** you against one bot.
- [ ] **Bots with character:** the hoarder, the fast finisher, the careful one.
- [ ] **As many players as each game wants:** Marriage up to five, Call Break four, Gin two.
- [x] **The tables.** Cards, hands and card backs, laid out for all three games; readable on a phone.
- [x] **On the home screen.**
- [ ] **At tables in the story.**
- [ ] **No betting of any kind,** not even pretend: it raises the age rating.

## 8. Online

**Done when:** eight people in different countries finish a match without noticing the network.

- [ ] **Neighbourhood arenas** in quick play and private matches.
- [ ] **Phones and computers together,** with fair aiming help for touch.
- [ ] **Names.** Rude names filtered, and a way to report and block a player: the App Store requires both.
- [ ] **Fixed phrases only,** no free chat. (It is so today; keep it.)
- [ ] **Dropped connections.** Coming back to the same seat after a tunnel or a call.
- [ ] **Cheating.** The server keeps deciding everything; limits on odd behaviour.
- [ ] **Load test** with many matches at once, and what it costs a month.
- [ ] **Spending limit and paid plan** on Cloudflare. `you`
- [ ] **Old versions.** A phone that has not updated is told so, and is not broken.

## 9. Screens, sound and polish

**Done when:** nothing on screen or in the ear feels like a placeholder.

- [x] **Match display.** Weapon and health, map, names, pickups.
- [x] **Home screen.** Play, Story and Cards as posters, and a plane to the other city.
- [x] **How to play,** in pictures, for touch, keyboard and gamepad.
- [x] **Settings.** Controls, picture, sound, and a page for everybody.
- [x] **Pause, end of match, waiting and reconnecting.**
- [ ] **Buttons with pictures** on the touch controls.
- [ ] **Sound effects.** All of today's are beeps and noise made by code; replace them with real ones.
- [ ] **Vehicles and streets by ear.** Engines, horns, crowds, temple bells, rain.
- [ ] **Music.** Menu, driving, fighting, story; made for us or properly licensed. `you`
- [ ] **Vibration** on phones and gamepads.
- [ ] **For everybody.** Colour-blind safe teams, larger text, less shaking, left-handed controls.
- [ ] **Weather and festivals,** if there is time: monsoon rain, Tihar lights.

## 10. Name, money and law

Start the name and the accounts early: they take waiting, not work.

**Done when:** there is nothing left that could stop a store from accepting it.

- [ ] **A new name,** checked against stores, trade marks and web addresses. `you`
- [ ] **How it is sold.** Proposed: free web demo and online play, one payment on phones. `you`
- [ ] **A person or a company?** Decides the name on the stores, and Google's testing rule below. Ask an accountant. `you`
- [ ] **Privacy policy** on the web and inside the game: both stores need it.
- [ ] **What we collect,** as little as possible, written down for the stores' privacy forms.
- [ ] **No accounts needed to play.** If accounts are ever added, they must be deletable inside the game.
- [ ] **Age rating** questions answered for both stores. Expect a teen or adult rating, for guns and blood. `you`
- [ ] **Respect.** Real temples, faiths and people of Kathmandu shown with care; read over by people from there. `you`
- [ ] **Rights.** Fonts, sounds, music and code libraries all listed and allowed.
- [ ] **Nothing of anybody else's.** No real brands, and no other game's name in the store pages.

## 11. Web launch

**Done when:** a stranger can open one link, on anything, and be playing within a minute.

- [ ] **The web address** for the new name. `you` `web`
- [ ] **What the web version includes** and where it points people to the stores. `you` `web`
- [ ] **Smaller download.** The game's code is over a megabyte before compression; split it and load what is needed. `web`
- [ ] **Every browser.** Chrome, Safari, Firefox and Edge, on computer and phone. `web`
- [ ] **Knowing when it breaks.** Errors reported to us without personal details.
- [ ] **A page about the game.** Pictures, a short film, links, a way to hear news. `web`
- [ ] **Small public test,** then fix what comes up. `web`
- [ ] **Launch on the web.** `you` `web`

## 12. iPhone launch

**Done when:** it is for sale on the App Store.

- [ ] **Apple developer account** (paid yearly). `you` `iphone`
- [ ] **The iPhone app.** The game packed inside, playing without a connection. Apple refuses apps that are only a repackaged website (rule 4.2), so it needs to feel made for the phone. `iphone`
- [ ] **Built with Xcode 26 or later,** as Apple requires now. `iphone`
- [ ] **iPhone things.** Vibration, Game Center, gamepads, full screen, silent switch. `iphone`
- [ ] **iPad.** Its layout, or iPhone only. `you` `iphone`
- [ ] **The payment** through Apple's own system, with "restore purchase". `iphone`
- [ ] **Store page.** Icon, name, words, screenshots, short film. `iphone`
- [ ] **TestFlight** with friends, then strangers. `you` `iphone`
- [ ] **Privacy and age forms.** `you` `iphone`
- [ ] **Send for review,** and answer what Apple asks. `you` `iphone`
- [ ] **Launch.** `you` `iphone`

## 13. Android launch

**Done when:** it is for sale on Google Play.

- [ ] **Google Play developer account.** `you` `android`
- [ ] **Twelve testers for fourteen days.** A new personal account must do this before it may publish. Find them early. `you` `android`
- [ ] **The Android app,** the same game packed inside. `android`
- [ ] **Android 16 (API level 36),** as Google requires for new apps. `android`
- [ ] **Many phones.** Cheap, middling and new; odd screen shapes; the back button. `android`
- [ ] **The payment** through Google Play. `android`
- [ ] **Store page.** Icon, words, screenshots, feature picture. `android`
- [ ] **Data safety and age forms.** `you` `android`
- [ ] **Send for review.** `you` `android`
- [ ] **Launch to a few countries first,** then everywhere. `you` `android`

## 14. After launch

**Done when:** it never is; but the first month needs watching.

- [ ] **Watch** crashes, reviews and server costs every day at first.
- [ ] **First fixes** ready within days.
- [ ] **Answer reviews.** `you`
- [ ] **Steam,** as its own launch.
- [ ] **The next city.** Havana proposed. `you`

## Art comments

Your comments, one line each, with where to see it. New ones go at the top. (None written down yet.)
