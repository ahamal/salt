# Online play — how it works, as built

Written 2026-12-08. The plan it was built from is [MASTERPLAN.md](archive/MASTERPLAN.md) parts 3 to 5;
this file says what exists, the numbers measured, and where it differs. Code is in `src/net/`.

## 1. The shape of it

One **match server** runs the real match (`MatchServer` in `src/net/server.ts`). It owns a
`Sim`, hands seats to the people who connect, applies their inputs, steps the simulation, and
sends each client a snapshot of what is near them 20 times a second. It has no clock, no
timers and no sockets of its own: its owner gives it connections and calls `tick()` 60 times a
second. That is what lets the same class run in a Cloudflare Durable Object, a Node process, a
Web Worker and a test.

Each **client** (`NetClient` in `src/net/client.ts`) keeps a copy of the match, the *replica*: a
`Sim` made with `replica: true`, never stepped, filled from snapshots. The renderer, HUD and
sound read it exactly as they read a local match, so none of them changed.

| File | What it is |
|---|---|
| `wire.ts` | Bytes in and out |
| `protocol.ts` | `PROTO`, every message, the field tables for people and vehicles, input packing |
| `transport.ts` | `Conn`: send, close, onMessage, onClose. `wsConn` wraps a WebSocket |
| `loopback.ts` | Two `Conn`s joined in memory with delay, jitter and loss, on a tick counter |
| `server.ts` | `MatchServer` |
| `client.ts` | `NetClient`: the replica, smoothing, prediction |
| `predict.ts` | Other people and cars standing in the way of the predicted body |
| `lobby.ts` | The list of open matches, match codes, cleaning of settings |
| `server/node.ts` | A Node server: many matches, `/api/*` and `/ws/<code>` |

## 2. What travels

**Up, 30 messages a second:** the last four inputs, each 15 bytes, with the newest sequence
number, the last snapshot received, and the client's measured round trip. One lost message
loses nothing.

**Down, 20 snapshots a second,** each built for one client:

1. The client's **own body in full** (32-bit floats, about 160 bytes on foot and 275 driving),
   and which of its inputs the server has applied.
2. **Scores**, when one changes. Clocks that merely run (respawn, probation, time as IT, the
   match clock) are counted on by the client between times.
3. **People and vehicles within 44 blocks** (they leave at 50), plus every player and what they
   drive wherever they are. Each is a row of whole numbers from the tables in `protocol.ts`,
   in eight groups; only groups that differ from the last snapshot **the client acknowledged**
   are sent. A place that moved less than a block is sent as one byte an axis. City people and
   traffic more than 16 blocks off are sent every other snapshot, half each time.
4. Shots, fire, mines, oil, pickups, moving props, as short lists.
5. **Events** (the same list the HUD and sound read offline), numbered per client and resent
   until a snapshot that carried them is acknowledged. Kills, the end of the match and
   breakage go to everybody; the rest to those within 44 blocks.

Because every snapshot is worked out against one the client is known to have, a lost snapshot
costs nothing but a slightly larger next one, and nothing needs a reliable channel. The same
protocol runs over WebSockets and over lossy WebRTC.

Places are sent in hundredths of a block along the ground (so no map may be more than 655 blocks across) and 256ths in height.

## 3. What the client does with it

- **Everybody else** is drawn 7 ticks (about 117 ms) behind the newest snapshot, blended between
  the two records either side. Past the newest, a body is carried along its speed for at most 6
  ticks (vehicles) or 3 (people), then held.
- **Their own body** is moved at once: each input is acted out locally (`updateChar`, and
  `updateCar` when driving) with `sim.predicting` set, which stops every function that decides
  an outcome. When a snapshot arrives the body is set to the server's, and every input the
  server has not answered yet is run again. The difference from where it was being drawn is
  not shown as a jump: the body is drawn that far off and the offset let go over a few ticks.
  More than 2 blocks on foot or 3 in a car is taken at once (a respawn, a blast).
- **Not predicted**, and so seen after the round trip: firing, damage, pickups, getting in and
  out of vehicles, weapon switching. While the server holds the body (a door, an arrest, a
  knock-down, standing on a car roof, death) the client stops predicting and draws it from
  snapshots, eased across both ways.
- **Pace.** Every snapshot says how many of the client's inputs the server had waiting. Too
  few, and the client runs its clock 2% fast; too many, 2% slow.

## 4. Shots that land where they were aimed

Bullets travel, and a locked shot is aimed by the server, so only free-aimed bullets need
help. The server keeps 20 ticks of where every player on foot was. A bullet fired by a client
without a lock is at once carried forward over the ticks the shooter's picture was old (the
round trip, plus 8 ticks for smoothing and queueing, at most 16), each step tested against
where the others were then. Rockets, grenades, flames and roadkill use the present.

### The player's own shots are shown at once

A player on foot firing a pistol, SMG or shotgun sees and hears the shot on the tick the
trigger is pulled, not when the server's word comes back.

- **Numbered shots.** Each such shot has a number (`Char.shots`, sent in the player's own
  record). Its scatter comes from that number and the seat, not from the match's generator,
  so the client works out the same path the server will (`shotRng` in `src/sim/weapons.ts`).
- **On the client.** In the one tick it has not lived before (`sim.showShots`), `fireChar`
  makes the bullets and the `shot` event; going back over unanswered inputs it only carries
  the wait, the magazine and the reload forward, so the ammunition counter is ahead of the
  server too. The bullets are flown by `stepProj` with every outcome switched off.
- **No doubles.** The server marks a client's own numbered bullets in the snapshot and puts
  seat and number on the `shot` event; the client passes over those it has already shown.
  A shot it did not show (fired while it was not moving its own body ahead, as when standing
  on a vehicle) comes through from the server as before.
- **Not covered.** Rockets, flame, thrown weapons, the electro gun and anything fired from a
  vehicle still wait for the server. Hits, damage and sparks are always the server's.
- Protocol 8.

## 5. Measured

All over the in-memory link (`npx tsx tools/netsoak.ts <map> <clients> <ms> <loss%>`), on the
machine this was written on.

| | |
|---|---|
| Eight clients on Kathmandu, 60 ms each way, 2% loss | 12.0 kB/s down each (worst 13.1), 2.0 kB/s up in 31 messages |
| Server time for that | 0.60 ms a tick for the match and all eight clients (99th percentile 1.8) |
| Mean snapshot | 585 bytes: people 43%, own body 30%, vehicles 21% |
| Prediction error on foot | mean 0.0007 block on a perfect link; 0.006 at 120 ms each way with 3% loss |
| Prediction error driving | mean 0.0001 on a perfect link; 0.009 at 120 ms each way with 3% loss |
| A key press to a body seen moving, at 120 ms each way | 2 ticks with prediction, 23 (383 ms) without |
| Events at 80 ms each way, jitter, 3% loss | every kill and breakage played exactly once |
| Led SMG fire at a strafing target, 5 blocks | 63% hit with no delay; 64% at 170 ms round trip; 12% without the rewind |

Tests: `protocol`, `netplay`, `predict`, `lagcomp`, and `determinism` (which the rest lean on).

## 6. Where it differs from the plan

- **Up is 2 kB/s, not 1.5.** Four inputs a message; the cost that matters on Cloudflare is the
  number of messages, which is 30 a second as planned.
- **The own body is always reset and rerun**, not only when the guess was wrong. It is cheap,
  and it means a wrong guess never lingers.
- **The interest radius has no "one in four" rate for far players**: there are at most eight,
  so they are simply always sent.
- **No bot clients in the soak**: its clients are scripted hands. The bots are the server's.
- **A predicted car does not yet bump other moving cars** on the client; it is corrected when
  the server's answer comes. Stopped cars and people do stand in the way of someone on foot.
- **Joining a running match takes the bot's score**, as the plan chose.

## 7. Known limits

- A collision between two players' cars is right on the server and corrected on each client
  after the fact; at high ping it will be seen as a late shove.
- Things that only exist as effects offline (skid marks, a car's smoke) are worked out by the
  renderer from what it is sent, so they can differ a little between clients.
- A client's picture of shots is the newest snapshot carried forward, not blended, so a slow
  rocket can be seen a little ahead of the person who fired it.
- Nothing is saved: if the server stops, the match is gone.
