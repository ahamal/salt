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

A file in `maps/` is a recipe. `npm run maps` runs every one, checks it (everything can be reached, no lane has a dead end, standard
streets are standard) and writes `public/maps/`. The game loads only the compiled result. After changing a recipe, run it again.

## Everyday commands

| To | Run |
|---|---|
| Start the game | `npm run dev` |
| Rebuild the maps | `npm run maps` |
| Check the types | `npm run typecheck` |
| Run the tests | `npm test`, or `npm test -- cars people` for some |

Then `/dev.html` lists everything there is to open.
