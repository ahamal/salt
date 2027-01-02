# Handoff

Where the work stands and how it is done, for carrying on at another computer. Written 2026-12-24.

**Working on the city? Read [FINISH_KATHMANDU.md](FINISH_KATHMANDU.md) and [CITY.md](CITY.md) before anything else, this file included.** They say how it is being finished and what comes next, and where anything here says otherwise, they win.

What is being made is in [GAME_PLAN.md](GAME_PLAN.md), the work list in [TODO.md](TODO.md), and how the code is arranged in [HOW_IT_WORKS.md](HOW_IT_WORKS.md).

## Setting up a new computer

Needs Node 22 or later. In the project folder, once:

```bash
npm install
```

To start, each time:

```bash
npm run dev -- --port 5183 --strictPort
```

Then open `http://localhost:5183/dev.html`, which links to everything; the map of the city is `/map.html`.
It builds the maps first and stops if one has an error.

Deploying needs `npx wrangler login` on the new computer, then `npm run build` and `npx wrangler deploy`. The build also stops on a map error. Touch only the Worker named `salt`.

## Where the work stands

**The city is being finished as one map, `amaravati`, growing out of Ason** (since 2 January 2027). The brief is [FINISH_KATHMANDU.md](FINISH_KATHMANDU.md); what is done, what is next and every place in it are in [CITY.md](CITY.md). The owner has left every decision in it to whoever builds it: no place waits for a yes. **It is finished as far as the brief goes (2 January 2027)** and is what Amaravati opens with; what is left over is in CITY.md. What they have said over time is in [WHAT_THE_OWNER_SAID.md](WHAT_THE_OWNER_SAID.md).

**The older maps stay as they are**: K1 (`kathmandu`), K2 (`valley`), K3 and K4. None is built on any more. K4 is still the best list of what lies beside what. How they were made is in [archive/KATHMANDU.md](archive/KATHMANDU.md) and [archive/K4.md](archive/K4.md). Say which map a link opens. While looking round, a click on the whole map (Tab) drops the player there.

**Look around** on the front screen (`?view=1`) is the city with nobody attacking, for going over the map.

**Basantapur is a level of its own** ([BASANTAPUR.md](BASANTAPUR.md)): `maps/durbar.ts`, in the city and as `?map=durbar`. It was laid out again after the real one on 30 December 2026, with the owner; there is only this one Basantapur now.

**Nearly every landmark is drawn** ([KATHMANDU_DETAIL.md](KATHMANDU_DETAIL.md)): `/places.html?place=<area>`, with Basantapur (`/basantapur.html`) and Patan ([PATAN.md](PATAN.md), `/patan.html`) on pages of their own. They are the store the city takes from, made lighter and solid, not places to copy whole. The accurate drawings are kept under the git tag `kathmandu-as-it-is`: do not tidy them.

**Ason (`?map=ason`) and Thamel (`?map=thamel`, [THAMEL.md](THAMEL.md)) are built** and are the ones to match. What they taught is in [MAKING_A_PLACE.md](MAKING_A_PLACE.md). [AMARAVATI_DESIGNED.md](AMARAVATI_DESIGNED.md) says what each quarter should be like, but its widths and heights are out of date. What the map leaves for later (night, sound, story, phones, online) is in [FINISHING_KATHMANDU.md](FINISHING_KATHMANDU.md).

Two games are made on this one core (`src/flavor.ts`): Amaravati, which is Kathmandu and is what the page shows by itself, and Salt City, shown with `?flavor=salt`. (The first in the list is the one that needs no flag.)

**The menus and the match display were made again on 28 December 2026** (`src/ui/`): film posters on a black ground in Amaravati, a Western in Salt City. The first go was too noisy for the owner: keep it to one label a thing, nothing hanging, no banners, and no second line of words under the first. **The front screen, Online, Practice, Story and Cards are one wall** (`WALLS` in `src/ui/screens.ts`): the city's name stays, and only the cards on it fly off and on. Online (called Play before; the page is still `play` in the code) has two cards and no more: Quick match, into whatever is open, and With friends. With friends has two as well: Make a match and Join a match, which asks for the code. **Making a match is not a run of cards**: it opens the room at once (`lobby` in `screens.ts`), one page with the code, the settings as plain rows of buttons (the mode is one of them: no pictures here), the people and Start; the host changes anything while friends arrive, and they see it change. Points and Tag are offered nowhere in the menus now, though the code still has them. In practice the name makes way for a question: which mode (four of the six), then which level (Easy, Normal or Hard: by "level" the owner means how hard it is), and the match starts in the city. (Asking for the area too was one question too many: Basantapur is off the menu until it is built, and only `?map=durbar` opens it.) **Going into a match is never a cut** (`enterMatch` in `src/main.ts`, `cover`/`uncover` in `screens.ts`): the cards fly off and the screen fades out; in the dark the match is made and its streets drawn with nobody moving; then the game fades in as the camera comes down to the player (`arrive` in `renderer.ts`; not with Calm movement). Play again is the same. (A card growing to the whole screen, and the two chosen cards on black, were tried and turned down: keep it simple.) Online matches the same (`enterOnline`), and leaving one (`leaveMatch`). **Nothing on the screen changes at a stroke**: cards fly, and every other page fades out before the next fades in (`go` in `screens.ts`). The card tables are laid for Marriage, Call Break and Gin, the same in both cities, and have no rules yet. **The story saves itself** (`src/saves.ts`): three slots in the browser, each with the save before its last. Story always shows the same three cards, New game, Continue and Load, and Load always its three slots (the owner does not want cards that come and go); what needs a save is dim until there is one. Only the opening is made (a title, and the phone), so a save holds only which part comes next: missions, money and the bed at home are to be added to it. The Nepali words are to be checked by somebody who reads them well.

Known faults:

- Not measured on K4: smoothness on a phone. Its pickups are spread evenly by rule, not placed.

Still to come from the owner: the story notes, a new name, comments on the artwork, and the rules of the two card games.

## Changing the first map of Kathmandu (K1)

For `kathmandu` only. The city being built is changed as [FINISH_KATHMANDU.md](FINISH_KATHMANDU.md) says.

1. Change `maps/kathmandu.city.ts`: the streets, the places and where they stand, the districts and their styles. Never a single house: houses are made from the streets.
2. `npx tsx tools/city.ts` says how many houses there are and what is against the rules of a layout.
3. Look at it on `/map.html`, which lays the city out afresh whenever the file changes. The numbers under the mouse are the file's own. **Play** there builds the map and starts at that spot.
4. Check the types and build the map (`npx tsx tools/compile-maps.ts kathmandu`), and no more: the city and flicker tests take about five minutes each, so run them only when the owner asks.

If something is wrong with the houses everywhere, the rule is in `src/map/town.ts`. A place's own shapes are in `maps/kathmandu.places.json`.

## How the owner likes to work

- **No map editor.** The owner does not use one (it was taken out on 27 December 2026). They play, send a screenshot and say what is wrong. Mend the rule behind it, so that it is mended everywhere.
- **Fast rounds.** For looks and tuning: make the change, check the types, say so in a line or two. The owner does the looking. Run the full tests for changes to the simulation or online play.
- **Do exactly what was named.** Start from the last version, change that one thing and keep the rest. "Too much of X" means less X, not a new design.
- **Commit and push only when asked**, straight to `main` (for the city, FINISH_KATHMANDU.md already says yes after each step). Name the files being committed, since several sessions may share a folder.
- **Deploying needs a yes each time.** Paid plans and spending limits are the owner's to set.
- **Plain blocks before detail.** For a real place, look at many pictures, draw it flat, then plain, then add detail.
- **Engine before content.** Prove physics and new shapes on a small map before building a city on them.
- **Plain words.** The owner is not helped by jargon.

## Rules that hold everywhere

- **Nothing flickers.** Never two surfaces in one plane. The owner reports what flickers; run `npm test -- flicker` only when asked, since it is slow and held the work up. New kinds of model are added to that test.
- **Nothing hidden.** What is in neither the game nor the dev page does not belong in the code. Run `npm test -- nothidden` after adding or removing anything.
- **One home.** If two maps need something, it goes in the shared part, never in a map.
- **Every level follows [LEVEL_DESIGN.md](LEVEL_DESIGN.md).** Read it before any level work.
- **Art follows [ART.md](ART.md).** Nothing is stretched to fit: redraw it.

## Kathmandu's look

- Photos are the starting point, not the target: make a better-looking version, with calm surfaces and strong clear colours. Study photos first, though, and keep Nepali proportions. The first New Chowk was turned down for looking western.
- In the old quarters houses share walls and fill the land between real streets; they may be angled and have four to six sides, never skewed or sharp. In the planned quarters (New Road, Durbar Marg) they stand in even rows.
- Every house has its own roof, and most are bare: no planks, since players can jump the gap.
- No clichés. No cows in squares, no prayer flags on the chowk, no heaps of flower pots, not too many small temples. Add only what the photos show or the owner asks for.
- New looks are settled in the lab before they go on a map.

## Testing notes

- In the browser console, `window.__game` has `sim`, `renderer`, `startMatch()` and `advance(seconds)`. A hidden tab hardly runs, so step it with `advance`.
- The simulation gives the same result for the same seed, so a tidy-up can be proved harmless by comparing outputs before and after.
- `npx tsx tools/cftrial.ts <address> 2 60` checks that a live server keeps time.
