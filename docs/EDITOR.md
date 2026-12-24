# The map editor

How the city is laid out by hand, and how the owner and Claude work on it together. Open it at [/edit.html](/edit.html), from the dev page. It works only while the dev server is running, and is no part of the deployed game.

The whole city is one list of plain shapes in `maps/kathmandu.json`. The editor changes that file, and the map **Kathmandu** is built from it. Nothing has windows or decoration yet: detail is drawn over these shapes once the layout is settled, and takes its places and sizes from them.

## Moving about

| To | Do |
|---|---|
| Move the view | Drag empty ground, or hold Space and drag. The arrow keys work when nothing is selected. |
| Zoom | Scroll |
| Turn the 3D picture | Drag with the right mouse button, or hold Control and drag |
| See only the plan, only 3D, or both | The buttons at the top |

## Changing things

Click a shape to select it, then drag it. A shape that is not selected never moves, so the view can be dragged from anywhere.

| To | Do |
|---|---|
| Resize | Drag a white corner or side |
| Turn | Drag the yellow dot, or press `.` for a quarter turn. Shift turns by single degrees. |
| Raise or lower a building | Drag the yellow arrow in 3D, or press `]` and `[` |
| Change one part of a larger thing | Double-click the part. Kumari Ghar, for one, is several shapes that move together. |
| Select several | Shift-click each, or hold Shift and drag a box round them |
| Copy | Command-D, or hold Option and drag |
| Move by a little | Arrow keys; with Shift, five times as far |
| Delete, undo, redo | Delete, Command-Z, Shift-Command-Z |
| Keep something as it is | Lock, on the right |
| Make a row of houses | Draw one long building, then press Cut into houses |
| Bend a road | Select it and drag the yellow dot halfway along it. Each bend then has a white dot to move; Option-click a white dot to take it out. |
| Build a shape that is not a box | Free shape: click each corner, then double-click |

A road has 2 lanes (a street, two blocks wide) or 4 (a main road, four blocks); pick which on the right. A lane of traffic is one block wide on both. A bent road can be made **One way**; one that closes on itself is then a roundabout. Each has a pavement either side, and both ends must meet another road. A lane is for people on foot: it can be any width, and no traffic uses it. Everything is saved as it is changed.

## Trying it

**Play on foot** and **Play in a car** build the map and start at the middle of the view, or the nearest place somebody fits. **Measure** gives the seconds between two places, running and driving. **Player's view** draws frames round the mouse: what somebody sees on foot and at the wheel, and how far most guns reach.

## Layout, on the right

Worked out after each change from the rules in [LEVEL_DESIGN.md](LEVEL_DESIGN.md). Red is broken: a road that stops at nothing, a building in the road, ground nobody can walk to. Yellow is against a rule and may be meant. A place name with **Fights here** ticked is held to the rules for a place to fight in: 12 to 30 blocks across, three ways in, and no road through it.

## Working with Claude

- Write in the chat whenever something is too large to do by hand. Claude first reads what was changed since it last looked, the open notes, what is selected and where the view is, so "make this bigger" is enough.
- Leave notes on the map (`K`) for things to be done later in one go.
- What Claude changes appears in the open editor, outlined in green, and one button undoes all of it.
- Shapes changed by hand are marked as the owner's. Claude asks before changing them, and never changes a locked one.
- With **Have Claude look a minute after I stop editing** ticked, Claude looks for faults unasked. It can be ticked only while a chat is listening.

For Claude: `npx tsx tools/plan.ts news` before anything else, `apply` to make a change (never edit the file by hand: `apply` keeps the older version and guards the owner's shapes), `check` for faults, `watch` to listen.

## Where things are kept

| What | Where |
|---|---|
| The city | `maps/kathmandu.json`, a line to a shape |
| Older versions, and a list of who changed what | `maps/kathmandu-history/`, on this computer only (a packed copy for moving computers is `maps/kathmandu-history.tar.xz`); also under Older versions in the editor |
| What a shape is, and how it becomes solid | `src/map/plan.ts`, used by the editor and the game alike |
| The layout checks | `src/map/plancheck.ts` |
| The editor | `src/edit/`, and `vite.config.ts`, which does the saving |

The city lies round one ring road of 4 lanes, with Boudha, Pashupati, the airport and the university just outside it and green beyond. The whole map is 576 by 576 blocks. The game cannot go past 655 as it stands (`POS` in `src/net/protocol.ts`).
