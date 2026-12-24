# Handoff

Where the work stands and how it is done, for carrying on at another computer. Written 2026-12-24.
What is being made is in [GAME_PLAN.md](GAME_PLAN.md), the work list in [TODO.md](TODO.md), and how the code is arranged in [HOW_IT_WORKS.md](HOW_IT_WORKS.md).

## Setting up a new computer

Needs Node 22 or later. In the project folder, once:

```bash
npm install
```

```bash
tar -xJf maps/kathmandu-history.tar.xz -C maps
```

The second brings back the map editor's older versions. They are kept out of git because they change with every edit; the packed copy is from the day of this handoff.

To start, each time:

```bash
npm run maps
```

```bash
npx vite --port 5183 --strictPort
```

Then open `http://localhost:5183/dev.html`, which links to everything; the map editor is `/edit.html`.
`npm run dev` does both, but stops if any map has an error, and Kathmandu has one now (see below). `npm run maps` still writes the maps when it reports an error.

Deploying needs `npx wrangler login` on the new computer, then `npm run build` and `npx wrangler deploy`. The build also stops on a map error. Touch only the Worker named `salt`.

## Where the work stands

**Kathmandu, in plain shapes, is laid out and waiting for the owner to look round it.** 576 by 576 blocks, `maps/kathmandu.json`, no windows or detail yet. The owner drives it, moves things in the editor and leaves notes; then the layout is locked, and detail is added an area at a time on the owner's word.

What is in it:

- A 4-lane ring road round Kathmandu and Patan. Outside it: Boudha, Pashupati, the airport, Swayambhu on its hill, the university, and a road towards Bhaktapur, which is not to be designed.
- Main roads through the middle have 4 lanes, other streets 2. Rivers: Bagmati, Bishnumati, Manohara.
- The latest changes: Sahid Gate is a one-way roundabout; west of the main road (Sanepa, Jhamsikhel) is modern and dense, about half the size of traditional Patan on the east; Tundikhel is halved, with a road straight to Singha Durbar and a stadium below it; the palace is moved north to make a full block for Durbar Marg, with two hotels.

Known faults:

- **A starting point off the map's edge**, at 602, 198.5 (`squ3ne6`), put there by hand in the editor. It is the one map error, and it fails the `plan` and `placement` tests. It is the owner's, so it was left: delete or move it in the editor.
- The two `predict` tests on driving with a poor connection fail, and have for a long time.
- Roads are 12% of the map, where the level guide asks for 15 to 25. More outer streets would mend it.
- Not measured on this map: smoothness on a computer or a phone, and bot matches. It has no weapons or pickups yet.

Still to come from the owner: the story notes, a new name, comments on the artwork, and a yes to the Rummy 500 rules.

## Changing the map

1. Run `npx tsx tools/plan.ts news` before answering anything about the map: what the owner changed, open notes, what is selected.
2. Change it only with `npx tsx tools/plan.ts apply ops.json "why"`, never by editing the file.
3. Ask before touching a shape marked `mine`; never touch one marked `lock`. The owner's now: `k_d` (a sheet of grass), `sv0qott` and `squ3ne6` (starting points).
4. Look at `news` as a step of its own before restoring or overwriting anything. An owner's edit was once lost by doing both together.

`tools/citygen/` holds the scripts that laid the city out: `inner.ts` (shapes `c_`), `outer.ts` (shapes `o_`), and `redo.sh`, which runs both and writes the result to a file without touching the map. They give today's city exactly. Applying the result puts back every `c_` and `o_` shape, so once the owner has edited any of those, use small `apply` changes instead. `draw.ts` makes a picture of a plan.

## How the owner likes to work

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
