# Interface proposal

**How things look is no longer decided here.** The menus and the display were made again on 28 December 2026 (`src/ui/`, `src/render/hud.ts`). What this says of where things sit in a match still holds.

A proposal for Salt City's interface: the in-match display first, then the menus and the screens
around a match. Built so far, straight into the game: sections 4.1 to 4.4, the prompt and pickup
reading of 4.5, the arrow limit of 4.7, name plates in each player's colour, and the faults of
section 8. Not built: the felt effects of 4.6, fading when idle, the screens of section 7. It is written from the code as it stands
(`index.html`, `src/render/hud.ts`) and from one look at the game running.

## 1. What we are borrowing, and what we are not

**From the handheld top-down crime games** (the one named as the reference): the arrangement only.
Everything about *you* sits in one cluster in the **top right**: the weapon as a picture, its
ammunition, health, armour, the wanted stars and your money. The map sits in another corner. The
bottom of the screen and the middle are left to the game. Place names and vehicle names appear for a
moment and go. I could not load the wiki pages that describe that display, so this is from memory of
it; the one source I could read confirms that only the wanted level and the place and car names
stayed on the play screen of the two-screen version. We take the arrangement and draw it in our own
style, with our own pictures, shapes and words.

**From the article** (ten games with inventive displays), four ideas worth using:

| Idea | Where the article shows it | What it means for us |
|---|---|---|
| Show a thing only when it matters | A stamina ring that appears only while climbing; a display that hides while travelling | Bars and counters fade back when nothing is happening and come forward when they change |
| Put the reading in the world | Health on the character's back; a wristwatch that shows whether you are seen | Prompts and gauges sit on the car, the player and the pickup, not at a screen edge |
| Say it with an effect, not a meter | Injury shown by limping and sound; a meter shown by the screen's colour | Low health, police closing in and where a shot came from are felt, not read |
| Make the display belong to the place | A menu that is a device on the character's arm; a health bar shaped as the game's own emblem | Our shapes come from the logo and the street: slanted, heavy, sign-painted |

## 2. Why it looks like a developer's tool now

Named plainly, from the running game:

1. **Monospace type everywhere.** The body font is a terminal font. Small tracked capitals
   ("HEALTH", "ARMOR") are how a debug panel labels a number.
2. **Boxes.** Three corners hold a translucent rounded rectangle with a hairline border. That is the
   look of an inspector overlay.
3. **Labels and numbers for things a shape could say.** "HEALTH 100" above a bar that already shows
   it. "12 / ∞" for a pistol that never runs out.
4. **The scoreboard is a table.** Twelve rows, always open, top left. It is the largest thing on the
   screen and for most of a match most of it is zeros.
5. **Characters from the keyboard stand in for pictures.** ★ for wanted, ✕ for a hit, ∞, a middle
   dot between words.
6. **Eleven arrows of equal weight** round the edge, one per player, and they are drawn over the
   panels (one sits on the ammunition count in the screenshot).
7. **Plain sentences as prompts.** "E / Enter — get in" in grey at the bottom of the screen.
8. **The weapon is small and far from the eye.** It is the thing a player checks most and it is a
   30-pixel picture in the bottom left.
9. **Raw values leak.** A match with no limit shows "16666666:36" for the clock and "first to
   1000000000" for the target.
10. **The menu** is the best part and still carries it: monospace small print, an orange line that
    reads like a console warning ("The match servers cannot be reached from here"), greyed buttons
    that look broken instead of unavailable.

## 3. The principles

1. **One cluster for you, top right.** The eye learns one place.
2. **Pictures and shapes, then numbers, then words.** A word appears only where no picture can do it.
3. **No boxes.** Pieces sit straight on the scene, each with a hard dark edge and a short hard
   shadow so it reads over a bright roof and a dark road alike.
4. **Quiet when nothing is happening.** A piece that has not changed for four seconds drops to a
   third of its strength. It comes back the moment it changes.
5. **In the world where it can be.** If a thing is about a place on the screen, it is drawn at that
   place.
6. **One layout for mouse and for thumbs.** The top of the screen is free on a phone too, so the
   same arrangement serves both, only smaller.
7. **One colour, one meaning.** Listed in section 6.

## 4. The match display

### 4.1 Top right: you

From the corner inward:

- **The weapon card.** The weapon's own picture (the same one that stands over its crate), about
  three times its present size, tilted six degrees like the logo. Swapping weapons flips the card.
- **Ammunition** as one heavy number tucked under the card's lower left corner. No number at all for
  a weapon that never runs out. The number turns red and the card shakes once at a fifth left.
  Thrown weapons show as that many small pictures instead of a number, up to four.
- **Health and armour** as two short slanted bars to the left of the card, health over armour, each
  cut into ten blocks. No labels and no figure: ten blocks is the figure. Armour is not drawn at all
  when you have none. A lost block flashes white before it empties, so a hit is seen at the edge of
  the eye.
- **Wanted stars** in a row under the bars, drawn as our own badge shape, not a typed star. Only
  shown when you are wanted or have just shed a star. The wrecks you still owe to shed the next star
  sit as small pips beside the last lit star.
- **Your score and place** under that: "3rd" and the figure, small. This replaces finding your own
  row in the table.
- **Power-ups** as small round pictures under the cluster, each with a ring that drains as it runs
  out. No words.

**In a car** the card shows the car's weapon (or the car itself if it has none), the armour bar
gives way to the car's own bar in the car's colour, and the speed is dropped. Speed is felt.

### 4.2 Top left: the map

The round map moves from the bottom right to the top left, the same size as now. Bottom right is
where the right thumb lives on a phone, and on a desk it is where the eye goes least. Touching it,
or Tab, still opens the whole map. The whole map also carries the full scoreboard beside it, so one
key answers both "where" and "who is winning".

### 4.3 Top centre: the match

- **The clock**, as now but only when the match has a time limit.
- **The race under it**, in one line that replaces the table: the leader's colour, name and score,
  then yours with your place. In a team match, two bars pushing against each other. In a zone match,
  the zones as pips in the colour of who holds them.
- **Nothing else.** The full table is on Tab and at the end of the match.

### 4.4 Left edge, under the map: the news

Who got whom, three lines at most, each as *colour chip, name, the weapon's picture, colour chip,
name*, with no panel behind. A line that involves you is brighter and stays a second longer. It
moves here because the top right is taken.

### 4.5 In the world

- **Prompts on the thing.** Near a car you can take, a key cap with "E" on it floats over the car's
  door. Near a ladder, the same over the ladder. On a phone the cap is the button itself. The
  sentence at the bottom of the screen goes.
- **Pickups say what they gave** where they were: the picture and "+30" rising from the spot.
- **Other players' names** stay over their heads, with a short health bar under the name only for
  two seconds after you hit them.
- **Your own health on your ring (optional, to be tried in the lab first).** The ring at your feet
  could empty round its arc as health goes. You rejected changing that ring to show invulnerability,
  so this is offered as an experiment only, off by default.

### 4.6 Felt, not read

- **Low health:** the red edge that already flashes on a hit stays on, faintly, under three blocks,
  and beats.
- **Where it came from:** the red edge is heavier on the side the shot came from.
- **Police closing in:** at two stars and above, a slow red and blue wash on the top edge when a
  police car is within a screen of you.
- **A hit landed:** a drawn tick at the place, not a typed ✕. A kill gets a heavier one and the
  score beside your place bumps.

### 4.7 The arrows round the edge

- Show at most **four**: the nearest two, whoever last hit you, and the objective (the flag, the
  zone, the one who is IT).
- Smaller, as chevrons that hug the edge, fading with distance.
- Kept out of the three top corners' pieces, so nothing is ever drawn over the display.

### 4.8 The large words

The centred announcements keep their heavy slanted type, since that already matches the logo. Two
changes: a slanted band of the speaker's colour slides in behind them, and the word shown when you
die becomes our own. I suggest **SALTED**, which is ours and fits the name.

Place names and car names move to the lower left as a small line that slides in and out, clear of
the announcements.

## 5. Phones

The same arrangement at about two thirds the size. The bottom third belongs to the sticks and
buttons and holds no display at all. The pause button joins the map's corner. The buttons themselves
get pictures in place of the words on them (jump, roll, get in, next weapon), drawn in the same
picture set.

## 6. The look

- **Type.** Two faces and no monospace anywhere. The heavy slanted face of the logo for every number
  and every large word. For the few small words, one condensed sans face, shipped with the game so
  it is the same on every machine (Barlow Condensed is free to ship and about 30 kB for two
  weights). Numbers are fixed-width so a changing figure does not jitter.
- **Shape.** Everything leans six degrees, the angle of the logo. Bars are parallelograms cut into
  blocks. Corners are square or cut, never rounded.
- **Edge.** Each piece has a 2-pixel dark outline and a short hard shadow down and right, like a
  sticker. This replaces every panel.
- **Colour.** The present palette, with one job each:

  | Colour | Job |
  |---|---|
  | Bone white `#f3efe6` | Numbers, words, the weapon card's edge |
  | Hot orange `#ff6a2b` | You: your row, your score, the button to press |
  | Red `#ff5e5b` | Health, and anything running out |
  | Steel blue `#9fb0c3` | Armour, and anything unavailable |
  | Yellow `#ffd23f` | Wanted stars |
  | Deep navy `#0b1320` | Outlines, shadows, the menu's ground |

  Wanted stars are orange now, which is also "you". They move to yellow.
- **Pictures.** Everything from the one picture set in `src/render/art/icons.ts`. Three are missing
  and need drawing: the wanted badge, the hit tick, and the key cap. No character from the keyboard
  is used as a picture.
- **Movement.** A piece slides in from its own edge in 150 ms. A number that changes swells by a
  fifth for 120 ms. Nothing loops except the low-health beat and the police wash.

## 7. The screens around a match

- **Front menu.** Keep the arrangement: the logo, three ways to play, the city behind. Change the
  small print to the new face. A way to play that cannot be used right now keeps its full colour
  with a small tag on it ("offline"), and the orange sentence goes. The name and match-code fields
  move inside "Play with friends", where they are used.
- **How to play.** Replace the two columns of key names with a drawn keyboard and mouse with the
  used keys lit, and a drawn phone for touch. Six things to learn, one picture each.
- **Settings.** Same controls, new face, and grouped under three headings: sound, picture, controls.
- **Pause.** A slanted band across the middle with three large choices, the match frozen and dimmed
  behind, instead of a card.
- **End of the match.** The winner's own figure, drawn large on a block, with the two behind on
  lower blocks. Awards as a row of cards with a picture each. The full table below, and one large
  button to go again.
- **Waiting for players and reconnecting.** The same slanted band with one line and a moving mark,
  instead of small orange text under the clock.

## 8. Faults found on the way

These are faults, not design, and can be fixed at any time:

1. A match with no time limit shows a clock of "16666666:36"; a match with no target shows "first to
   1000000000".
2. The edge arrows are drawn over the display.
3. Bots share names in a twelve-player match (two each of Vex, Rook and Jinx).
4. "Armor" on the display, "armour" everywhere else.

## 9. Order of work

There is one display, the game's. (The lab had a mock-up of its own; it fell behind and is deleted. The lab shows players' names
with the game's own code, `src/render/plates.ts`.) The order it was built in:

1. **The look:** the top-right cluster, the new type and the edge treatment,
   on foot and in a car, over a bright scene and a dark one.
2. **Into the game:** the cluster, the map's move, the one-line race, the news on the left, the
   arrow limit. `src/render/hud.ts` and the styles in `index.html`. The four faults go here too.
3. **In the world:** prompts on the thing, pickup readings, the directional red edge, the police
   wash. This touches `src/render/renderer.ts` for the positions.
4. **Phones:** the same pieces at their smaller size, pictures on the buttons.
5. **The screens:** menu, how to play, settings, pause, end of match.

Steps 1 and 2 give most of the change. Each later step stands on its own and can be dropped.

## 10. To decide

1. **The map's corner.** Top left, as proposed, or bottom left as in the reference. Bottom left
   collides with the left thumb on a phone, so it would mean two layouts.
2. **The scoreboard.** One line with the table on Tab, as proposed, or a short three-row table kept
   on screen.
3. **A shipped typeface**, or stay on faces every machine already has (less sure to look the same).
4. **"SALTED"** for the death word, or another.
5. **Health on the ring**: try it in the lab, or leave the ring alone.

## The cards' pictures

Every card is a small scene, posed with the game's own cars, people and places, lit by one low sun and printed in a few flat colours (`src/ui/img/c-*.webp`, 680 by 680; the middle four fifths are what an upright card shows, and the lower middle what a wide one does). **No icon in a circle on a plain ground:** the owner turned that down on 28 December 2026 as looking machine-made. A new card gets a scene of its own: somebody doing the thing. The scripts that pose and draw them are with the other posters' in the design notes (`design-language/paint/cards`), outside this folder.
