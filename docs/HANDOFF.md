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

**Look around** on the front screen (`?view=1`) is the city with nobody attacking, for going over the map.

**Basantapur is a level of its own** ([BASANTAPUR.md](BASANTAPUR.md)): `maps/durbar.ts`, in the city and as `?map=durbar`. It waits for the owner to play it.

Two games are made on this one core (`src/flavor.ts`): Salt City, and Amaravati, which is Kathmandu and is shown with `?flavor=kathmandu`.

**The menus and the match display were made again on 28 December 2026** (`src/ui/`): film posters on a black ground in Amaravati, a Western in Salt City. The first go was too noisy for the owner: keep it to one label a thing, nothing hanging, no banners, and no second line of words under the first. The card tables are laid, Callbreak in Amaravati and 500 Rum in Salt City, and have no rules yet. The Story page has its title and one scene. The Nepali words are to be checked by somebody who reads them well.

Known faults:

- Roads are 12% of the land, where the level guide asks for 15 to 25.
- Not measured on this map: smoothness on a phone. Its pickups are spread evenly by rule, not placed.

Still to come from the owner: the story notes, a new name, comments on the artwork, and the rules of the two card games.

## Changing the map of Kathmandu

1. Change `maps/kathmandu.city.ts`: the streets, the places and where they stand, the districts and their styles. Never a single house: houses are made from the streets.
2. `npx tsx tools/city.ts` says how many houses there are and what is against the rules of a layout.
3. Look at it on `/map.html`, which lays the city out afresh whenever the file changes. The numbers under the mouse are the file's own. **Play** there builds the map and starts at that spot.
4. `npm test -- city flicker` before calling it done.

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

- **Nothing flickers.** Never two surfaces in one plane. Run `npm test -- flicker` after any drawing work, unasked. New kinds of model are added to that test.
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
