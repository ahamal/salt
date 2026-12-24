# The New Chowk: a palace court of Patan, plainly built

A design note. It stands in the lab under **New Chowk** (`/lab.html?go=New%20Chowk`) and on no map yet: it is there to be judged.

## The first try, and why it was wrong

The first version (23 December 2026) was turned down: "too western, and nothing like a Nepali chowk". It was right to be. It had been drawn from
written descriptions and from one modern building, and it showed:

| What was built | What it looked like |
|---|---|
| A round window in a pointed gable | A church |
| Tall narrow windows, slate-blue roofs | Northern Europe |
| Six separate houses round an open space | A plaza. A chowk is a closed room |
| Bare pale timber, rows of shop glass | A new shopping street |

**The lesson: look at photographs of the real place first, and keep its proportions. Be free with detail, never with shape.**

## What makes a chowk a chowk

From photographs of Mul Chowk and Keshav Narayan Chowk, Patan:

1. **One building, closed.** Four long low wings joined at the corners round a square court. You come in under it, by a low passage.
2. **One roof all the way round,** of weathered brown tile, sloping in to the court and out to the street.
3. **A deep eave on close slanting struts,** and a band of shadow under it.
4. **Long and low.** Two storeys, much wider than high. A heavy dark beam runs the whole way round between them.
5. **Winged windows.** Wider than high, few, nearly black, with the head and the sill running far out to both sides. Plain brick between.
6. **A pillared hall in the middle of a wing,** never along the whole of it: squat dark pillars with wide heads, a pale wall in the shade behind.
7. **The great window over it,** three lattices in one frame, leaning out.
8. **Gold in two places:** the shrine door, under its half-round, and the little shrine in the court. (And the topmost roof.)
9. **A pagoda grows out of the wing with the shrine door;** a square room with a roof of its own stands up at each end of that wing.
10. **A floor of red brick,** a stone step all round to sit on, a line of stone let into the brick.

## What is new in it

Only what is left out. Each carved thing (pillar, bracket, strut, lattice, half-round) is one plain shape of the right size in the right place. And a
little colour where people live: painted doors and shop shutters, marigolds on some of the sills.

## Sizes (blocks)

The court is 16 by 12, the wings 4 thick; the wall 2.8 high, its ground floor 1.25; the roof rises 0.55 in 1; the eaves reach 0.6 out. A hall is 4.9 wide in five
bays and 1 deep, a passage 1.8 wide. A chowk can be put round any court: `chowk()` in `src/map/chowk.ts` puts up what is solid, `src/render/chowk.ts` draws it from the same measures.

## Looked at

- Photographs, Wikimedia Commons: [Mul Chowk](https://commons.wikimedia.org/wiki/File:Mul_Chowk,_Patan_Durbar_Square_01.jpg), [Keshav Narayan Chowk](https://commons.wikimedia.org/wiki/File:Keshav_narayan_chwok_patan_Durbar_GP_(35).JPG)
- [Newar window](https://en.wikipedia.org/wiki/Newar_window), Wikipedia: the kinds of window and the floor each belongs to
- [The architecture of Patan](https://www.nepaltraveller.com/sidetrack/3397), Nepal Traveller
