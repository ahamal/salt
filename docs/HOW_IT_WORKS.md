# How it works

Everything runs on one game. A map is only a layout: what stands where. Driving, weapons, people, police, bots, vehicles, pickups, the
minimap, the match display and the menus are shared by every map, old ones too.

## The two rules

1. **If two maps need it, it goes in the shared part, never in a map.**
2. **If it is not in the game and not on the dev page, it is not in the project.** Nothing is kept hidden or "just in case": what is
   deleted stays in the project's history. `npm test -- nothidden` fails on anything that breaks this.

## Where each thing has its one home

| To change | Go to | And it changes |
|---|---|---|
| A mode's name, description, or whether it exists | `src/sim/data/modes.ts` | Menus, match display, lobby, servers, dev page |
| The games made on this one core: each one's name, its words, and the maps it offers its players | `src/flavor.ts` | Menus and both servers (list a map under a game, run `npm run maps`, and it appears there). The page shows the first game, or the one named by `?flavor=<id>` |
| A menu, the interval, the end of a match, settings | `src/ui/screens.ts`, one function a page | Both games. Everything can be reached with a mouse, a thumb, the arrow keys and a controller: keep it so |
| The names on Kathmandu's maps in a match | `maps/kathmandu.city.ts` (districts, places, names); which are written is in `src/render/placenames.ts` | The name under the small map, and the whole map |
| A map's label and description | `status` and `about` in its file in `maps/` | Dev page |
| The width of roads and pavements | `src/map/standard.ts` | Maps marked `standard`. Buildings do not move by themselves: a map that no longer fits fails to compile and says where |
| A vehicle's name, size, speed, strength | `src/sim/data/vehicles.ts` | The drive and the drawing |
| A vehicle's shape | `src/render/art/vehicles.ts` | Game and lab |
| How any building looks | `src/render/blocks.ts`, `src/render/kathmandu.ts` | Every map and the lab |
| What Kathmandu's streets are made of (stupa, stalls, cows, poles, spout, washing) | `src/map/kathmandu.ts` | Every map of the city, and the lab |
| Kathmandu's streets, places and districts | `maps/kathmandu.city.ts` | The map, the map page |
| How a city is laid out from its streets: blocks, houses, courts, alleys, hills | `src/map/town.ts` | Every map made from a description |
| Ground drawn in its true shapes, kerbs, junctions and river banks | `src/map/groundplan.ts`, drawn by `src/render/ground.ts` | Every map made from a plan |
| Rows of square houses at any angle, with roofs that join | `src/map/houses.ts` | Every map of the city, and the lab |
| Players' names and the arrows to them | `src/render/plates.ts` | Game and lab |
| Which kinds of building the lab and dev page show | `SAMPLES` in `src/render/sample.ts` | Lab and dev page |
| How far surfaces stand clear of each other, so that nothing flickers | `src/render/art/settle.ts` | Everything drawn; `npm test -- flicker` checks it |
| Quarters drawn in tiles: what is near is drawn in full by workers in the background, what is further off as plain walls and lids | `src/render/tiles.ts` (which, and when), `tileworker.ts`, `drawtile.ts` (how one is drawn), `src/map/tiles.ts` (what a map says of them) | Every map that calls `addTile`: Ason, Thamel, the city |
| How ordinary houses look, a set of parts to a quarter | `SETS` in `src/render/plain.ts` | Every map with plain houses |
| What is begun before the game has been read: the map's download and the workers | `src/early.ts` | The page |
| How much of a map is drawn at once | `PATCH` and `view` in `src/render/worldmesh.ts` | The game draws a map in patches 48 blocks square, and makes and shows only those the camera looks at. The lab and the tests build the whole map |
| Weapons and pickups | `src/sim/data/weapons.ts` | Everywhere |
| Traffic in each kind of district | `src/sim/data/districts.ts` | Every map with that kind of district |
| Rules about art | [ART.md](ART.md) | |

## What is still separate, on purpose

- **Layouts.** Where roads run, what stands where, spawns and pickups belong to each map.
- **How objects are placed.** By hand on The Yard and Kathmandu Yard; by rule on Old Saltmarsh and Miami.
- **What each building is.** Said by the map on the Yards and new Saltmarsh; worked out by the game on the others.

## The code

```
src/
  main.ts           input, joining matches and the game loop
  settings.ts       what a player has chosen, kept between visits
  ui/               every screen that is not the match: screens.ts (the pages), kit.ts (titles, colours, cards), table.ts (the card tables), ui.css
  sim/              the whole game with no drawing: what also runs on a server
    data/           modes, weapons, vehicles, people, districts, props
    ai/             traffic, pedestrians, police, emergency services, bots
  map/              tools for building maps, and the compiled map format
  net/              online play
  input/            gamepad and touch
  render/           the view, the match display, sound; art/ holds the drawings
  lab/              the art lab
  dev/              the dev page
  viewer/           the map of Kathmandu (map.html)
maps/               one file a map, and the list of them (index.ts)
server/             the match server's hosts: Cloudflare (worker.ts), any machine (node.ts)
tests/              the test suites
tools/              the map compiler, and scripts that measure and draw
docs/               six guides and the to-do list; level/ holds two appendices; archive/ and research/ the past
```

The simulation runs at 60 ticks a second from a seeded random generator, so the same seed and inputs play out the same every time. The
tests rely on that.

## A map, from file to game

A file in `maps/` is a recipe, listed in `maps/list.ts`. `npm run maps` runs those that have changed, or whose parts have, checks each (everything can be reached, no lane has a dead end, standard
streets are standard) and writes `public/maps/`: the map, which the game reads whole, and for one drawn in tiles a folder of small files, which the workers read as they need them. Where one can walk, and which surfaces have to be
moved apart so that nothing flickers, are worked out here once and never in the game. After changing a recipe, run it again.

**The city** (`maps/amaravati.ts`) is put together from lists, each a file of its own: the streets, rivers, squares and plots (`amaravati.net.json`), the landmarks (`amaravati.marks.ts`), the open places with their paths and lamps (`amaravati.parks.ts`), who is where and what is sold (`amaravati.scenes.ts`), trees, starts, things to find and what is parked (`amaravati.life.ts`), the names (`amaravati.names.json`). Ason and Thamel are files of their own and only stood in it (`src/map/place.ts`).
- What lies between places is worked out (`src/map/infill.ts`): ordinary streets, houses, yards, fields, roofs to run along.
- A landmark is taken out of its accurate drawing in `src/render/areas/` piece by piece, its smallest parts left out, and made solid from the drawing itself (`src/map/marks.ts`). What has been worked out is kept until the drawing changes.
- To look it over: `tools/check.ts` (nothing hollow, nowhere to be shut in), `tools/ways.ts` (every great place from every other), `tools/play.ts` (bots), `tools/about.ts` (people and cars about), `tools/fps.mjs` (a real match), `tools/shoot.mjs` (pictures), `tools/marks.ts <area>` (what there is to take).

## Everyday commands

| To | Run |
|---|---|
| Start the game | `npm run dev` |
| Rebuild the maps | `npm run maps` |
| Build one map | `npx tsx tools/compile-maps.ts ason` |
| Is every house solid, can everything be reached, is there anywhere to be shut in | `npx tsx tools/check.ts ason` |
| How long until one can walk, and where the time goes | `PORT=5190 PROF=1 node tools/prof.mjs ason 48,46` |
| Pictures, without a window | `PORT=5190 OUT=shots node tools/shoot.mjs ason street=play above=48,46,26,0.74,3 walk=@60,40` |
| Stutter and memory, driving across | `PORT=5190 node tools/drive.mjs k4 300,300 300,100` |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test`, or `npm test -- cars people` for some |

Then `/dev.html` lists everything there is to open.

## Places that stand whole in the city

The old drawings (`/places.html`, `/basantapur.html`, `/patan.html`) go into Amaravati as they are, at their own size, with their own houses, lanes, paving, trees and people. Nothing of them is enlarged or thinned out: only what is near is loaded.

- `maps/amaravati.whole.ts` lists them: which patch of which area, and where it stands. `heart` is the open ground that is the place's own; with `near`, only the houses within so many blocks of it come along and the city closes in behind them. `warp` brings uneven ground (Pashupati's ghats); `up` and `flat` set one on a hill.
- `maps/amaravati.fabric.ts` lists what fills the quarters between: the real houses and lanes of the same areas, kept off the city's roads, rivers and places.
- `src/map/whole.ts` cuts a patch out; `src/map/marks.ts` turns what is drawn by hand into files and solids; `src/render/real.ts` draws the real houses, tile by tile, by the code of the old pages.
- To compare: `PORT=5190 OUT=folder node tools/oldnew.mjs boudha:0,0:354,-190:60:boudha` takes the old and the new from the same side and height. **If the new one is not at least as good, the old one goes in.**

