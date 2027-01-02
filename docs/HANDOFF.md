# Handoff

Where the work stands and how it is done, for carrying on at another computer. Written 2026-12-24.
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

**Kathmandu was laid out again on 27 December 2026, in plain blocks, and is waiting for the owner to look round it.** 440 by 556 blocks. No windows or detail yet. [KATHMANDU.md](KATHMANDU.md) says why it was done again, how it is made, and what is in it. The owner drives it and says what is wrong; then the layout is locked, and detail is added an area at a time on the owner's word.

The first try left out or squeezed what the owner cared for (the university, Jhamsikhel, New Road, Durbar Marg), and they said so the same day. All are back. Before leaving out or shrinking any part of the city, name it and ask.

**K4 is the map being built on: the owner walked K3 and K4 and chose it** (30 December 2026; [K4.md](K4.md), `?map=k3&view=1`, `?map=k4&view=1`): real streets, about the size of the first map (K1, `kathmandu`), small houses. K3 is the first go, kept as it was; K4 is K3 with courtyards, more temples and few dead ends. Work only on K4. **[K4_DETAIL.md](K4_DETAIL.md) says what every thing in it is**, and where its pictures are: read it before adding any detail. K1, the second (K2, `valley`) and K3 stay as they are until the owner says to delete them. Say which map a link opens. While looking round, a click on the whole map (Tab) drops the player there.

**Look around** on the front screen (`?view=1`) is the city with nobody attacking, for going over the map.

**Basantapur is a level of its own** ([BASANTAPUR.md](BASANTAPUR.md)): `maps/durbar.ts`, in the city and as `?map=durbar`. It was laid out again after the real one on 30 December 2026, with the owner; there is only this one Basantapur now.

**All of Kathmandu's places are drawn in full detail** ([KATHMANDU_DETAIL.md](KATHMANDU_DETAIL.md), 31 December 2026), asked for by the owner as a masterpiece: `/places.html?place=<area>`, with Basantapur ([BASANTAPUR.md](BASANTAPUR.md), `/basantapur.html`) and Patan ([PATAN.md](PATAN.md), `/patan.html`) on pages of their own. Each is its real plan, compared with photographs; the list says which are still guesses (`[?]`). They are to look at: none is in a map, and putting one in needs the owner's word.

**The owner found them too tight and too noisy to play in, and asked for a designed, slightly idealised Kathmandu instead** (31 December 2026). [AMARAVATI_DESIGNED.md](AMARAVATI_DESIGNED.md) is the plan for it: a new map beside K4. **Ason is built and the owner is pleased with it** (`?map=ason`, 1 January 2027). What it taught us, and the prompt for making the next place, are in [MAKING_A_PLACE.md](MAKING_A_PLACE.md). **Thamel is the second** (`?map=thamel`, [THAMEL.md](THAMEL.md)), made twice: the first try was turned down as imaginary, the second (1 January 2027) comes from about two thousand pictures and the real streets and houses, and waits for the owner's word. The flat map of the whole north-west, which the owner said yes to, is still flat elsewhere. One place at a time, and the next only on the owner's word. **Everything left to do for one finished city, in order, is in [FINISHING_KATHMANDU.md](FINISHING_KATHMANDU.md)**: first the whole map, flat. The accurate drawings are kept as they are under the git tag `kathmandu-as-it-is`: do not tidy them.

Two games are made on this one core (`src/flavor.ts`): Amaravati, which is Kathmandu and is what the page shows by itself, and Salt City, shown with `?flavor=salt`. (The first in the list is the one that needs no flag.)

**The menus and the match display were made again on 28 December 2026** (`src/ui/`): film posters on a black ground in Amaravati, a Western in Salt City. The first go was too noisy for the owner: keep it to one label a thing, nothing hanging, no banners, and no second line of words under the first. **The front screen, Online, Practice, Story and Cards are one wall** (`WALLS` in `src/ui/screens.ts`): the city's name stays, and only the cards on it fly off and on. Online (called Play before; the page is still `play` in the code) has two cards and no more: Quick match, into whatever is open, and With friends. With friends has two as well: Make a match and Join a match, which asks for the code. **Making a match is not a run of cards**: it opens the room at once (`lobby` in `screens.ts`), one page with the code, the settings as plain rows of buttons (the mode is one of them: no pictures here), the people and Start; the host changes anything while friends arrive, and they see it change. Points and Tag are offered nowhere in the menus now, though the code still has them. In practice the name makes way for a question: which mode (four of the six), then which level (Easy, Normal or Hard: by "level" the owner means how hard it is), and the match starts in the city. (Asking for the area too was one question too many: Basantapur is off the menu until it is built, and only `?map=durbar` opens it.) **Going into a match is never a cut** (`enterMatch` in `src/main.ts`, `cover`/`uncover` in `screens.ts`): the cards fly off and the screen fades out; in the dark the match is made and its streets drawn with nobody moving; then the game fades in as the camera comes down to the player (`arrive` in `renderer.ts`; not with Calm movement). Play again is the same. (A card growing to the whole screen, and the two chosen cards on black, were tried and turned down: keep it simple.) Online matches the same (`enterOnline`), and leaving one (`leaveMatch`). **Nothing on the screen changes at a stroke**: cards fly, and every other page fades out before the next fades in (`go` in `screens.ts`). The card tables are laid for Marriage, Call Break and Gin, the same in both cities, and have no rules yet. **The story saves itself** (`src/saves.ts`): three slots in the browser, each with the save before its last. Story always shows the same three cards, New game, Continue and Load, and Load always its three slots (the owner does not want cards that come and go); what needs a save is dim until there is one. Only the opening is made (a title, and the phone), so a save holds only which part comes next: missions, money and the bed at home are to be added to it. The Nepali words are to be checked by somebody who reads them well.

Known faults:

- Roads are 12% of the land, where the level guide asks for 15 to 25.
- Not measured on this map: smoothness on a phone. Its pickups are spread evenly by rule, not placed.

Still to come from the owner: the story notes, a new name, comments on the artwork, and the rules of the two card games.

## Changing the map of Kathmandu

1. Change `maps/kathmandu.city.ts`: the streets, the places and where they stand, the districts and their styles. Never a single house: houses are made from the streets.
2. `npx tsx tools/city.ts` says how many houses there are and what is against the rules of a layout.
3. Look at it on `/map.html`, which lays the city out afresh whenever the file changes. The numbers under the mouse are the file's own. **Play** there builds the map and starts at that spot.
4. Check the types and build the map (`npx tsx tools/compile-maps.ts kathmandu`), and no more: the city and flicker tests take about five minutes each, so run them only when the owner asks.

If something is wrong with the houses everywhere, the rule is in `src/map/town.ts`. A place's own shapes are in `maps/kathmandu.places.json`.

## How the owner likes to work

- **No map editor.** The owner does not use one (it was taken out on 27 December 2026). They play, send a screenshot and say what is wrong. Mend the rule behind it, so that it is mended everywhere.
- **Fast rounds.** For looks and tuning: make the change, check the types, say so in a line or two. The owner does the looking. Run the full tests for changes to the simulation or online play.
- **Do exactly what was named.** Start from the last version, change that one thing and keep the rest. "Too much of X" means less X, not a new design.
- **Commit and push only when asked**, straight to `main`. Name the files being committed, since several sessions may share a folder.
- **Deploying needs a yes each time.** Paid plans and spending limits are the owner's to set.
- **Plain blocks before detail.** For a real place, study the whole square, block it out at the size the camera shows, get a yes, then add detail.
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
- Houses are square and joined in orderly rows, never skewed or scattered. To curve a street, turn each house and taper it evenly. Alleys stay straight.
- Roofs are plain: no decorations, and no planks, since players can jump the gap.
- No clichés. No cows in squares, no prayer flags on the chowk, no heaps of flower pots, not too many small temples. Add only what the photos show or the owner asks for.
- New looks are settled in the lab before they go on a map.

## Testing notes

- In the browser console, `window.__game` has `sim`, `renderer`, `startMatch()` and `advance(seconds)`. A hidden tab hardly runs, so step it with `advance`.
- The simulation gives the same result for the same seed, so a tidy-up can be proved harmless by comparing outputs before and after.
- `npx tsx tools/cftrial.ts <address> 2 60` checks that a live server keeps time.
