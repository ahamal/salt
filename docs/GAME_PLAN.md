# Game plan

What is being made, and in what order. This is the one plan: older ones are in `docs/archive/`.
Last changed 2026-12-22.

## Decided

- An original top-down 3D city combat game, played in a browser and on phones, to be sold.
- **Two ways to play:** a story, and online matches with bots filling empty seats.
- **The story** is original and is the owner's. Its notes are still to come.
- **One big Kathmandu.** The story has the whole city; each neighbourhood is also an arena for online shootouts. The first
  Kathmandu map is deleted and the city is made again from nothing. Its look is being settled on a small map, Kathmandu Yard, first.
- **Three card games in every city: Marriage, Call Break and Gin,** as minigames that can also be opened from the home screen. (Decided 28 December 2026, in place of one for each city.)
- **Few maps.** Kathmandu Yard and The Yard are where we work. New Saltmarsh is what players are offered until Kathmandu is ready.
  Old Saltmarsh and Miami are hidden, and are deleted once the tests that run on them have moved. Road Test is for tests alone.
- **If two maps need something, it goes in the shared part, never in a map.** See [HOW_IT_WORKS.md](HOW_IT_WORKS.md).

## Proposed, not yet decided

- Three online modes in the first version (Deathmatch, Teams, Capture) and the other three put away.
- The city after it: Havana.
- A new name. "Salt City" does not fit a game set in Kathmandu.
- Selling: a free web demo with online play; one payment on phones; one price on Steam.
- Rummy 500's house rules, below.

## The order of work

Every item, stage by stage, is in [TODO.md](TODO.md).

The card game stands apart from the rest and can be made at any point. Its first version is plain: one player against one bot.

## Rummy 500: proposed rules

| Rule | Choice |
|---|---|
| Players | Two or three |
| Deal | 13 cards each for two players, 7 each for three |
| A turn | Draw from the deck or take from the discard pile, lay down sets or runs, then discard |
| Taking from deep in the pile | Every card above it comes too, and the deepest must be used at once |
| Adding to other players' sets | Allowed; whoever adds a card scores it |
| Points | 2 to 10 at face value; J, Q and K 10; ace 15, or 1 when used low in A-2-3 |
| End of a round | Somebody is out of cards, or the deck is empty; cards left in hand count against their holder |
| Length | Quick (one round) or full (to 500) |
| Jokers, and calling "Rummy!" | Left out at first |

It is played for points and for things in the story, never for chips or money.
