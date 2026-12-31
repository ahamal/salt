# Basantapur

## The level for a deathmatch, in blocks (27 December 2026)

`maps/durbar.ts` is Basantapur as it stands in Kathmandu's map, and by itself as a small map of its own: `/?map=durbar&flavor=kathmandu`. For 4 to 8 players, on foot. It is in plain blocks, for the owner to play before anything is drawn.

> **30 December 2026: laid out again after the real one.** The owner walked the old level in the city and wanted it familiar: open streets and not doorways under houses, and things where they are in Kathmandu. `maps/durbar.ts` now follows OpenStreetMap and photographs, tidied. A slanting street comes from Makhan past the temples to Maru; the palace is white to the south and west; Mohan Chowk runs north from it; Taleju has no walls. What the owner asked for on top: temples a little smaller, straight and with room round them; the square short and wide (23 by 13), with kiosks and low tables and no loose blocks; the side to New Road open, and in the deathmatch only a line on the ground there; no Kot. Two versions were turned down on the way: one tight and haphazard, one tidy but not familiar. **What follows is about the level as it was before, kept for its measurements.**

**In one sentence:** a palace shut in on every side, where two loops of courts cross in Nasal Chowk, and every way from one place to the next is a doorway under a building.

What was asked for: that it be shut in, as the real one is, with doorways that lead into the chowks and not open streets. Before this one could stroll through it, and Nasal Chowk was a passage five blocks wide.

| From the handbook ([LEVEL_DESIGN.md](LEVEL_DESIGN.md)) | Here |
|---|---|
| 8 to 13 named places | 11: the Kot, Hanuman Dhoka, Taleju, Trishul Chowk, Maru, Dakh, Nasal, Mul and Lohan Chowk, Kumari Ghar, Basantapur square; and the garden lane |
| Two loops through one centre | West: Nasal, Dakh, Maru, the square. East: Nasal, Mul, the garden lane, Lohan |
| Three ways or more into anything worth holding | Nasal has five; no two doorways face each other across it |
| The best item in the most exposed place | Double damage on the platform where kings were crowned, every 115 seconds |
| Strong items apart, never two on a screen | Rockets by Maru, electro among the temples, fire in Lohan, armour by Taleju and at the square, grenades in the Kot's gallery |
| Each place fights in its own way | Round corners among the temples; at arm's length in the small courts; the square is the one open floor |
| Roofs low enough to step off, three ways up | The palace roofs are all 2.2 high and joined; stairs in Nasal, before Taleju and in the square |

Measured with bots, four matches of five minutes:

| | Asked for | 8 players | 6 players |
|---|---|---|---|
| Hurt within 3 seconds of coming back | under 5% | 2.1% | 1.9% |
| Coming back to the first blow | 12 to 15 s, on a larger map | 8 s | 10 s |
| Kills by another player | all | 99% | 100% |
| Kills shared evenly (1 is perfect) | 0.9 | 0.97 | 0.97 |
| Things picked up at least once | 90% | 94% | 99% |
| Kills from above the street | 8 to 15% | 12% | 17% |
| Deaths round the power item | 15 to 25% | 29% | 41% |

The last is over: with few players the middle draws them all. Watch it when people play. Bots cannot say whether it is fun.

**Ours, and not so in Kathmandu:** the palace is lower than it is, so that its roofs can be played on; Sundari Chowk is left out; the row of houses all round is closed, where streets really come in.

---

# The first plan, in blocks

This is the earlier, wider plan (`maps/basantapur.ts`), kept for the lab and for what it says of each place.


The old palace square of Kathmandu, whole. It stands as plain blocks in the lab (`/lab.html?go=Whole%20square`, every place named), and on its own map to walk and
fight in (`/?map=basantapur&view=1`, built by `maps/basantapur.ts`), **to be approved before anything is drawn**. Only the Kasthamandap is drawn as it will be.

![The plan](basantapur-plan.svg)

## How it is laid out

- **Set straight and thinned out, not surveyed.** The places lie about each other as they do in Kathmandu, but everything is square to the map. The small temples of Maru (Narayan, Maru Ganesh
  and a Shiva temple) are left out, and houses stand only along the outer edge and the two streets, joined in rows.
- **What matters is big.** Kumari Ghar is a wide court of eight blocks by six; Shiva-Parvati is a long house on a terrace eleven blocks wide.
- **Sized to the camera.** Half the first try. A temple fits in one view, from its steps to its point. The Kasthamandap stands at seven tenths of the size it was drawn at.
- Tried and turned down: only nine places with one big palace court (too much taken out). The detail of the palace stays.
- The first positions were read from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors), and this plan is worked out from them; the credits should say so. Heights are judged from photographs.

## What each place is for in play

| Place | In play |
|---|---|
| **Basantapur square** | The big open floor. Dangerous to cross; cover comes later, from the curio sellers' tables |
| **Kumari Ghar** | A wide court with two doors: to the square and to Maru. (Her living house: worth deciding whether anybody fights in it) |
| **Gaddi Baithak** and the white wing | A long blank front that shuts the square's north side |
| **Basantapur tower** | Seen from everywhere. The way from the square into the palace runs past its foot |
| **Nasal Chowk** | The palace's main court, with five ways out and a stair to the roofs |
| **Lohan Chowk, Mul Chowk** | Tight courts with passages through; Mul leads to Taleju's side |
| **Dakh Chowk** and the west court | The hidden way through the middle of the palace |
| **Hanuman Dhoka square** | North of the golden gate: six temples (Krishna, Saraswati, Indrapur, Kageshwor, Jagannath, Gopinath), Kal Bhairav, the bell, the drums and the king's column: close fighting round corners |
| **The Kot** | See below |
| **Taleju** | The highest ground, in a walled court. As it is the holiest place here, no start on it |
| **Shiva-Parvati, Maju Dega, Trailokya Mohan** | One line of stepped temples down the west side. Anybody can climb them |
| **The Kasthamandap** | The west end, open to run through |
| **The palace garden** | The quiet way round the east side |
| **New Road** | The one wide street with traffic: about 22 blocks of it, white fronts, its gate at the far end. At the square it bends north. Its south side is low, so that it does not hide the street |
| **Freak Street** | A lane three blocks wide running south from the square, about 22 blocks of it, for people on foot |
| **The back yard** | Ours, not a real place: it fills the corner between the two streets, 25 blocks by 12, with ways out to New Road, Freak Street and the south road |

Against `docs/LEVEL_DESIGN.md`: neighbouring places are 4 to 10 seconds apart (it asks for 6 to 12). Still short of it: it asks for fight spaces 12 blocks across, and the palace courts are 4 to 6; and there
are no pickups or cars yet, so it has not been measured with bots.

## The Kot

The armoury yard where the massacre of 1846 took place. No plan or good picture of the inside was found, so **what is inside it is ours**. Accounts say that people were let in and not out, and that some got
away over the walls and roofs. So: a walled yard, one gate to the square and a passage to the road behind, a gallery along the north side that looks down on all of it, and from the
gallery a stair to the roofs. Its south side is low, so that it does not hide who stands behind it.

## Changed for play

- The passages through Dakh, Lohan and Mul Chowk are open. Mohan, Sundari, Masan and Lam Chowk are shut: solid blocks.
- The road round the outside is not real: it stands for the rest of the city. New Road Gate stands nearer the square than it does in Kathmandu.

New Road to the far north-west: about 23 seconds at a run.
