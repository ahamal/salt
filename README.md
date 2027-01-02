# Salt City

An original top-down 3D city combat game for the browser: you against other people and
bots in a living city with traffic, pedestrians and police. Steal cars, climb fire escapes
to rooftops, grab weapons and power-ups, and win a match. Graphics are low-poly boxes generated in
code; there are no asset files.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints. Add `?map=<id>` to open a particular map, and `&view=1` to look round it with quiet bots; the dev page (`/dev.html`) has a link to each.

Two games are made on this one core, and the same page shows either: Amaravati (Kathmandu) by default, and Salt City with `?flavor=salt`. Each has a button on its front screen that flies to the other. A game is a name, a few words and the maps it offers, all in `src/flavor.ts`; rename one there.

## Play online

The home screen offers four ways in:

- **Quick play** puts you in an open match with room, or starts one filled with bots that others can join.
- **Private match** sets up a match and gives you a link to send. It runs on the game's servers, or, on a computer, in your own browser tab with friends connecting straight to you (the match then ends when you close the tab).
- **Join** takes a match code; a link with `?game=<code>` does the same.
- **Practice** is you against bots in your own browser, with no connection needed.

Bots fill empty seats and are marked as bots. A person who joins takes over a bot's seat and score; when they leave, a bot takes it back.

There are three ways to run the match servers, all running the same code (`src/net/server.ts`):

| Where | How |
|---|---|
| Cloudflare (the public game) | `npm run build`, then `npx wrangler deploy`. One Durable Object per match, billed only while somebody is in it. `npx wrangler dev` runs the same thing on this machine. |
| A server of your own | `npm run server` (Node, port 8787; `--port`, `--maps`, and `--delay`/`--loss` to feel a bad link). Open the game with `?server=ws://localhost:8787`. A page served over https needs a secure address: put a tunnel such as `cloudflared tunnel --url http://localhost:8787` in front and use the `wss://` address it prints. |
| In a browser tab | Private match, "This computer". Nothing to install. |

How it works, and what was measured, is in [docs/ONLINE.md](docs/ONLINE.md).

Other scripts:

- `npm test` runs every test suite in `tests/`, a few at a time, and lists any failures. `npm test -- cars people` runs just those.
- `npm run build` typechecks and makes a production build in `dist/`.
- `npm run maps` compiles the map recipes in `maps/` into `public/maps/*.map` (done automatically by `dev` and `build`).
- `npm run soak` plays bot-only matches headless and prints stats; `npm run pace -- kyard 8` measures a map's pace over four seeded matches.
- `npm run netsoak -- kyard 8 60 2` measures what online play costs (bandwidth, server time, prediction error) for a map, a number of clients, a delay in ms and a loss in percent.
- `npx tsx tools/cftrial.ts <http address> 2 60` connects real clients to a running server and reports whether the match keeps time.

## Controls

| Action | Keys |
|---|---|
| Walk / drive | `W` `S` or `↑` `↓` |
| Turn / steer | `A` `D` or `←` `→` |
| Fire | `J`, `Ctrl` or mouse click |
| Jump, or handbrake in a car | `Space` |
| Get in / out of a car (beside a team-mate who is driving: ride with them and shoot) | `E` or `Enter` |
| Roll: dodge, vault a rail, put out fire | `Q` or right click |
| Reload (it also reloads by itself) | `R` |
| Say one of six fixed things, online | `1` to `6` |
| Switch weapon | `X` / `Z` or mouse wheel |
| Drop mine or oil (in a car) | `Shift` |
| Full map (the match carries on) | `Tab`, or the button on the minimap |
| Helicopter: climb / sink | `Space` / `Shift` (then `W` `S` `A` `D` to fly and turn, fire for the nose gun) |
| Horn, mute, pause | `H`, `M`, `Esc` |

A gamepad works throughout: left stick moves, right stick aims, right trigger fires (and accelerates when driving, with the left trigger as the brake and the right bumper to fire), `A` jumps, `B` rolls, `X` gets in and out, `Y` and the bumpers change weapon, `Start` pauses. On a touch screen the left thumb gets a stick wherever it lands and the right an aiming stick that fires when pushed past half way, with buttons above it.

The table shows the keys shared by all schemes. Two control modes are in the menu, and both aim with the mouse:

- **Reticle aim**: the mouse is captured and steers a reticle that stays put in the world as the view turns (`Esc` releases it and pauses). The character always faces the reticle.
- **Cursor aim** (default): the ordinary cursor stays free. You run the way you push and face where you run; hold fire and the character turns to shoot at the cursor. In both modes, putting the cursor on someone marks them and holding fire locks on.

In a tank the turret follows the mouse in either mode, wherever the hull is driving; on a bike the rider aims a pistol or SMG the same way.

The camera is a tilted chase view: while you are moving it eases round behind the way you face, and `C` swings it behind you.

## Where things are

- **[docs/HANDOFF.md](docs/HANDOFF.md)** says where the work stands and how to carry on at another computer.
- **[docs/GAME_PLAN.md](docs/GAME_PLAN.md)** says what is being made and in what order.
- **[docs/TODO.md](docs/TODO.md)** lists every piece of work up to the launches.
- **[docs/CITY.md](docs/CITY.md)** says where the city of Amaravati stands, and [docs/FINISH_KATHMANDU.md](docs/FINISH_KATHMANDU.md) how it is being finished.
- **[docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md)** says how the code is laid out and where each thing has its one home.
- **The dev page**, `http://localhost:5183/dev.html` with the development server running, lists every map, mode, vehicle, building and document, with links to open them. It is not part of the public site.
