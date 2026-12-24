# Master plan: from a bots-only game to a finished online one

> **Archived 2026-12-22. Kept for the record, not kept up to date.** Replaced by [GAME_PLAN.md](../GAME_PLAN.md). Its online parts were built: see [ONLINE.md](../ONLINE.md).

Status: parts 3 to 7 built on 2026-12-08, and the first items of part 8 (section 15 at the end
records what was built, what was measured and where it differs). The rest of part 8, and parts
9 and 10, are not started. Written 2026-12-08 against
commit `321abd0`; the plan itself is left as written.

This is the one document that orders everything still to be built. It is written to be worked
through from top to bottom by a model working alone, one stage at a time, without asking
anything. It says what exists, what to build, where it goes in the code, how to prove each
stage, and what "done" means. Read parts 0 to 3 before writing any code. Where it gives a
number, use that number; where it leaves a choice, it says so and names the default.

It replaces [ROADMAP.md](ROADMAP.md) as the ordering of work. The older documents stay as the
detailed specification of the things they describe, and this plan points into them:

| Document | What it is now |
|---|---|
| [ROADMAP.md](ROADMAP.md) | The original seven phases. Its Phase 1 is the first sketch of part 4 here; its Phases 3 to 7 are the specifications that parts 7 to 9 point to. Its "where the code stands" table is out of date. |
| [PHYSICS.md](PHYSICS.md) | How bodies meet the world, as built. Parts 7 and 8 cover slopes, diagonal walls and free-form solids. |
| [HIFI_WORLD.md](HIFI_WORLD.md), [FREEFORM.md](FREEFORM.md) | Slope cells, curved lanes, free-form solids, the street fabric and Kathmandu. Built. |
| [CITY_LIFE.md](CITY_LIFE.md) | People, vehicles and places. Built; part 7 there lists what was left. |
| [VEHICLES.md](VEHICLES.md) | Study of special vehicles with build notes. Partly built; the rest is in part 7 here. |
| [NEXT_STEPS.md](NEXT_STEPS.md), [PHASE2_CITY_SPEC.md](PHASE2_CITY_SPEC.md) | Earlier stretches of work. Built; their leftovers are in part 7 here. |

---

## 0. The goal in one paragraph

Salt City today is a complete match against bots that runs entirely in one browser tab. The
goal is a game people play together: open a link, press play, and be in a match with other
people within seconds, with bots filling the empty seats, on a phone as well as a computer,
at a cost of about a cent per match-hour to run. After that, the game gets deeper (more to do in
a fight, a chase and a car) and then better looking. The spine of the plan is online play,
because nothing else changes the game as much, and because the simulation was built from the
start to make it possible.

The parts, in the order they are built:

| Part | What | Why here |
|---|---|---|
| 3 | Groundwork in the simulation | Small changes that online play needs and that must be proved not to alter the offline game |
| 4 | Online core: protocol, match server, network client, prediction | The spine. Built and tested entirely on one machine, with no cloud account |
| 5 | Hosting: Cloudflare, a server anyone can run, and matches hosted in a browser | Three thin wrappers round the same match server |
| 6 | Front end: home, private matches, waiting room, in-match additions, practice | What a player sees of parts 4 and 5 |
| 7 | Reach: gamepad, touch, phones, install and offline play | More people can play what exists |
| 8 | Gameplay depth: the backlog from every earlier plan | More to do once people are playing |
| 9 | Look, sound and interface | Waits for the owner's word (see 1.9) |
| 10 | Keeping it running: accounts, stats, moderation | Only once there are players to need it |

---

## 1. Ground rules (read these first; they are not optional)

1. **Determinism.** The simulation (`src/sim/`) runs at 60 ticks a second from a seeded random
   generator. Nothing in `src/sim/` or `src/map/` may read the clock, `Math.random()`, the DOM,
   or anything from `src/render/` or `src/net/`. Same seed and same inputs give the same match.
   (Checked on 2026-12-08: no such call exists in either folder. Keep it so.)
2. **The offline game must not change unless a stage says it does.** Parts 3 to 6 add online
   play beside the offline game. After every stage in those parts, every existing test, soak
   and report must print exactly what it printed before (timings excepted), and every compiled
   map must be byte-identical. Section 2.4 gives the procedure. If anything differs, the change
   is wrong: find out why before moving on. Parts 7 to 9 change gameplay on purpose; there, each
   stage says what is expected to move and everything else must still match.
3. **Inputs are the only way in.** A person, a bot and a remote player all drive a character
   through the `Input` record (`src/sim/defs.ts`). No feature may reach into a character from
   outside the simulation. Anything new a player can do is a new field of `Input`.
4. **The server decides.** Online, the match server's simulation is the truth. A client may
   show its own movement early; it never decides a hit, a pickup, a death or a score.
5. **Everything a player can see must be in the snapshot.** When a stage adds state the
   renderer or HUD reads, it adds that state to the protocol tables in section 4.3 and raises
   `PROTO` by one. A feature that works offline and is invisible online is not finished.
6. **Tests.** `npm test` runs every suite in `tests/*.test.ts` in parallel. All must pass after
   every stage. New behaviour gets new checks in the same style: a `check(name, ok, detail)`
   helper that prints `PASS`/`FAIL` lines with measured numbers, and `process.exit(1)` on any
   failure. `tests/life.test.ts` shows the pattern.
7. **Type-check and build** clean after every stage: `npx tsc --noEmit`, `npm run build`.
8. **Commits.** One commit per stage (or per sub-stage if large), pushed to `origin main`. The
   message says what changed and why, in plain words, and ends with the attribution line the
   session gives. **Other sessions may be working in this same folder**: before committing, run
   `git status` and stage only the files this stage changed, by name. Never `git add -A`.
   Never discard changes you did not make.
9. **Graphics wait.** The owner's standing direction is low-poly placeholder art, and no effort
   on models or animation, until they say graphics are being updated. Part 9 is therefore not
   started by a model working alone. Interface work that online play needs (part 6) is not
   "graphics" and is built.
10. **Content rules.** Original names, maps and art only; nothing copied from any existing
    game. No real businesses, brands, teams or people. No children. Real place names are fine.
    Sacred sites on Kathmandu stay indestructible with no pickups, spawns or adverts on them.
11. **Dependencies.** The game itself keeps one runtime dependency (`three`). This plan allows
    exactly these additions, all as development dependencies: `wrangler` (Cloudflare's tool,
    stage 5.1) and `ws` (WebSocket server for Node, stage 5.2). Nothing else without a reason
    written in the commit.
12. **Code style.** Match the surrounding code: TypeScript, two-space indent, comments in plain
    English full sentences that say why. Textures are drawn in code; there are no asset files.
13. **Things only the owner can do** are listed in section 11. When a stage reaches one, finish
    everything else in the stage, say plainly what is waiting, and go on to the next stage that
    does not depend on it.

---

## 2. Where the game stands (facts you can rely on, 2026-12-08)

### 2.1 What is built

| Area | State |
|---|---|
| Simulation | One `Sim` per match (`src/sim/sim.ts`), stepped at 60 Hz. Systems are modules of functions that take the `Sim`: `onfoot`, `weapons`, `lockon`, `doors`, `driving`, `heli`, `damage`, `projectiles`, `props`, `rules`, and `ai/` (traffic, pedestrians, police, services, spawning, bots). About 0.3 to 0.4 ms a tick with 8 bots. |
| World | Block grid with ramps, stairs, slabs, grates, glass, thin edges, slope cells, diagonal walls and free-form solids (`src/sim/world.ts`). Zones name districts and places. |
| Maps | Seven recipes in `maps/`, compiled to `public/maps/*.map` (checksummed binary, 0.15 to 1.2 MB each): Saltmarsh, Miami and Kathmandu for play; Legacy, Road Test, Temple Test and Fabric Test hidden. `public/maps/` is not in git; `npm run maps` builds it. |
| On foot | Run, sprint with stamina, jump, roll and vault, ladders, falls, people solid to each other, door sequence into cars, arrest scene. |
| Vehicles | 36 kinds in `CARS` (`src/sim/data/vehicles.ts`): cars, vans, buses, trucks, bikes, a tank, a helicopter, boats, service vehicles. Collide as drawn; roll over; blasts throw them. |
| Combat | Eight weapons on foot, three car weapons, mounted guns, lock-on from the cursor, five power-ups, fire, mines, oil. Bullets are objects that travel, not instant hits. |
| City | Traffic on a lane graph with signals and curved lanes, 23 kinds of pedestrian with tempers, staff at places, police with three wanted levels shed by wrecking pursuers, ambulances and fire engines, hospitals and police stations as respawn points, body shops. |
| Bots | Play through `Input` like a person. Three skill levels already exist (`SKILL` in `src/sim/ai/bots.ts`, chosen by `cfg.difficulty`; "Bot skill" in the menu). |
| Modes | Deathmatch, Points, Tag (`src/sim/rules.ts`). |
| View | Three.js renderer, box models, particles, DOM HUD with minimap and full map, synthesised sound. Two mouse-aim control schemes. Keyboard and mouse only. |
| Tests | 22 suites in `tests/`, headless reports in `tools/` (`soak`, `pace <map> <bots>`, `traffic`, `feel`, `roadkill`, …). |
| Online | Nothing. No `src/net/`, no server, no serialisation of match state. |

### 2.2 How the offline loop is wired (`src/main.ts`)

- The page loads `maps/index.json` and one map (`decodeMap` in `src/map/format.ts`), builds a
  `Sim`, a `Renderer(canvas, sim)`, a `Hud` and a `Sound`.
- Each animation frame: for every 1/60 s owed (at most 6), `applyInput(humanChar)` writes the
  keyboard and mouse into that character's `input`, then `sim.step()`. Then the camera focus is
  worked out, `hud.onEvents(sim, sim.events)`, `sound.handle(sim.events, …)`,
  `renderer.render(alpha, dt, focus)`, `hud.update(sim, renderer, dt)`, and `sim.events` is
  emptied.
- Picking who the cursor is on happens in the client (`pickUnder`, using `sim.lockables` and
  `renderer.project`) and goes to the simulation as `input.aimId`. This was designed for remote
  clients and needs no change.
- Menus are built in code in `main.ts` (`buildMenu`, `buildPause`, `buildEnd`). State is one of
  `menu`, `play`, `paused`, `end`. While the menu is up a bots-only match plays behind it.
- `window.__game` exposes `sim`, `renderer`, `settings`, `startMatch()`, `advance(seconds)`.

### 2.3 What the view reads from the simulation

This is the whole contract between the simulation and the view, and so the list of what a
network client has to be given. It was taken from the code on 2026-12-08; check it again with
`grep -oE "sim\.[a-zA-Z]+" src/render/*.ts` before relying on it.

- **Renderer**: `sim.world`, `sim.map`, `sim.chars`, `sim.cars`, `sim.projs`, `sim.fires`,
  `sim.mines`, `sim.oils`, `sim.pickups`, `sim.props`, `sim.players`, `sim.time`, `sim.human`,
  `sim.events`, and the helpers `humanChar`, `lockPos`, `candPos`, `pointInCar`, `driverPlayer`,
  `world.surface`.
- **Per person**: `id kind player x y z px py pz h vx vy dead deadT car walk rollT stunT burnT
  invulnT invisT ddT door doorT`, and from `ai` the person's kind and pose.
- **Per vehicle**: `id type color x y z px py pz h ph vx vy grounded pitch roll hp dead deadT
  driver npc fireT sinkT rotor turret siren skid wet door doorSide`.
- **HUD**: `sim.players` (scores, wanted, heat), `sim.human`, `sim.it`, `sim.time`, `sim.over`,
  `sim.cfg.mode`, `sim.score`, `sim.playerChar`, `sim.charCar`, `sim.cars`, `sim.chars`,
  `sim.pickups`, `sim.world.zones`, `sim.heliGround`, `sim.distToCar`, and the local
  character's own `hp armor ammo wp stamina` and lock fields.
- **Sound** reads only the event list.

### 2.4 Proving nothing changed

The simulation is deterministic, so "this change does not alter the offline game" can be proved
byte for byte. Before starting part 3, and again before part 7, record the baseline into a
scratch directory of your own (not inside the project):

```bash
B=<scratch>/baseline; mkdir -p $B
npm run maps 2>&1 | grep checksum > $B/maps.txt
cp public/maps/*.map $B/
for t in tests/*.test.ts; do n=$(basename $t .test.ts); npx tsx $t > $B/$n.log 2>&1; done
npx tsx tests/people.test.ts saltmarsh > $B/people-saltmarsh.log 2>&1
npx tsx tools/soak.ts > $B/soak.log 2>&1
for m in saltmarsh miami kathmandu; do npx tsx tools/pace.ts $m 8 > $B/pace-$m.log 2>&1; done
npx tsx tools/traffic.ts miami > $B/traffic-miami.log 2>&1
npx tsx tools/feel.ts > $B/feel.log 2>&1
npx tsx tools/roadkill.ts > $B/roadkill.log 2>&1
```

To compare after a change, rerun the same commands into a second directory and diff each pair
after removing timings:

```bash
norm() { sed -E 's/[0-9]+(\.[0-9]+)? ?ms(\/tick)?//g; s/built in [0-9]+ ms//' "$1"; }
diff <(norm $B/x.log) <(norm $N/x.log)
cmp $B/miami.map public/maps/miami.map
```

If another session changed maps or gameplay in the meantime, the baseline is stale: take a new
one from a clean checkout of the commit you started from, and compare your stage against that.

---

## 3. Stage G: groundwork in the simulation

Small changes that online play needs. Every one of them must leave the offline game exactly as
it is (rule 1.2), and that is the acceptance test for the whole stage.

### G1. More than one human

Today the simulation knows of at most one human: `sim.human` is an index or −1, and a few
systems ask "where is the human" or read a per-match setting that is really a per-player
choice.

- `sim.human` stays, but its meaning becomes **the player this view belongs to**. Only
  `src/render/` and `src/main.ts` may read it. Nothing in `src/sim/` may.
- Uses to replace inside `src/sim/` (found with `grep -rn "humanChar\|\.human\b" src/sim`):
  `ai/spawn.ts` (traffic and pedestrians must not appear inside the human's view),
  `ai/services.ts` and `ai/police.ts` (the same for service vehicles and police). Replace each
  `hc && Math.hypot(hc.x − x, hc.y − y) < r` with a new `sim.inHumanView(x, y, r)`: true if any
  living character of a player with `bot === false` is within `r`. With one human this gives
  the same answers in the same order, so nothing changes offline.
- Per-player options. Add `Player.opts: { steerAssist: boolean; autoTarget: boolean; aimAssist:
  number }`, filled from `cfg` when the player is made. Change the three readers
  (`driving.ts` line with `sim.cfg.steerAssist`, `onfoot.ts` with `sim.cfg.autoTarget`,
  `weapons.ts` with `sim.cfg.aimAssist`) to read the acting player's `opts`. `main.ts`'s
  `applyTune` writes to the human player's `opts` as well as `cfg`.
- `cfg.viewRange` stays per match (it sets how far out the city is kept alive round every
  player).

### G2. Seats

A seat is an entry of `sim.players`. Online, people come and go while the match runs.

- `Sim.seatTake(idx, name): void` — the seat's `bot` becomes false, `name` is set, `brain` is
  cleared, the character's `input` is reset to `emptyInput()`. Score, character, car and
  wanted level are kept: the person takes over where the bot stood.
- `Sim.seatRelease(idx): void` — `bot` becomes true, the name goes back to the seat's bot
  name, `brain` is cleared so the bot starts thinking afresh. Score is kept.
- `MatchCfg.seats?: number` — total players. When absent it is `(human ? 1 : 0) + bots`, as
  now. A server makes a match with `human: false, bots: seats` and calls `seatTake` as people
  arrive, so the simulation needs no notion of a connection.
- Bot names: keep each seat's original bot name in a new `Player.botName`.

### G3. A fresh world for every match

Glass and thin edges break during a match (`breakGlass`, `breakEdge` in `driving.ts` write to
`world.shape`, `world.mat` and the edge arrays), and `main.ts` builds each new `Sim` on the
same loaded map. First find out whether a second match in the same page starts with the first
match's damage; if it does, that is a bug offline today.

- Add `Sim.broken: { kind: number; x: number; y: number; l: number; d: number }[]`, appended by
  `breakGlass` and `breakEdge` with the values needed to put each thing back (keep the old
  shape, material and edge type in the entry).
- Add `Sim.restoreWorld()`: puts everything in `broken` back, refreshes the walking graph for
  those columns, and empties the list. `main.ts` calls it on the old `Sim` before making a new
  one; a match server calls it when a match ends.
- `broken` is also what a player joining a running match is sent (4.4).

This changes behaviour only for the second and later matches in one page, and only if the bug
exists. The baseline runs one match per process, so it is unaffected.

### G4. A hash of the match, and a determinism test

- `Sim.hash(): number` — FNV-1a over: tick, the random generator's state, and for every person,
  vehicle, shot and prop its id and its position, heading, speed and health as 32-bit floats;
  and every player's score fields. No allocation: write into one reused `DataView`.
- `tests/determinism.test.ts`: for each of Saltmarsh, Miami and Kathmandu, two `Sim`s with the
  same seed and 8 bots run 5 minutes; hashes are compared every 60 ticks and must match every
  time. A third run with a different seed must differ within 10 seconds. A fourth check: one
  run with `seatTake(0)` at tick 600 driven by a scripted input list, twice, hashes equal.
- The same hash is used in 4.9 to prove a network client's prediction against the server.

Different machines are **not** required to agree: `Math.sin`, `atan2` and friends are not
guaranteed identical across browsers and processors, and the simulation uses them freely. This
is why the plan is a server that decides, not lockstep.

### G5. Stepping one body alone

Prediction (4.6) reruns the local player's own movement without stepping the match.

- Confirm that `updateChar(sim, c)` (`onfoot.ts`) and `updateCar(sim, car)` (`driving.ts`) can
  be called for one body on a `Sim` whose other bodies stand still. They already take the body
  as an argument; what matters is their side effects.
- Add `sim.predicting = false`. When true, these do nothing: `hurt`, `kill`, `damageCar`,
  `explode`, `explodeCar`, `spill`, `bust`, `breakEdge`, `breakGlass`, `breakProp`, pickup
  collection, `tryEnter` and the door steps, weapon firing (`addProj` returns without adding),
  score changes, and every `sim.events.push`. Put the test at the top of each function, not at
  the call sites, so no caller is missed. A rail or fence a predicted car would break is
  treated as not there for that contact (the real break arrives from the server).
- Add `copyChar(dst, src)` and `copyCar(dst, src)` in `src/sim/tuning.ts`: every field copied,
  `ammo` and `input` by value. Both types are flat records, so this is `Object.assign` plus
  those two.
- With `predicting` false nothing changes, so the offline game is untouched.

### G6. Acceptance

- Baseline comparison (2.4): everything identical.
- `tests/determinism.test.ts` passes. `npm test`, `tsc`, `build` clean.
- `grep -rn "\.human\b\|humanChar" src/sim` finds only the definitions in `sim.ts`.
- Commit: "Groundwork for online play: seats, per-player options, a match hash, a fresh world
  per match".

---

## 4. Stage N: the online core

Everything here runs and is tested on one machine: in Node for the tests, and in two browser
tabs through a local relay for the eye. No cloud account is needed until part 5.

### 4.1 Shape of the thing

```
        inputs (30 messages a second)                snapshots (20 a second)
client ───────────────────────────────▶ MatchServer ───────────────────────────▶ client
NetClient                               the real Sim                             NetClient
 ├ replica Sim (what the view draws)     ├ seats, bots                            (every client)
 ├ prediction of own body                ├ per-client interest and deltas
 └ smoothing of everybody else           └ event lists
```

New folder `src/net/`. Nothing in it imports from `src/render/`; `src/sim/` imports nothing
from it.

| File | What it is |
|---|---|
| `src/net/wire.ts` | `Writer` and `Reader` over a growable `Uint8Array`: `u8 i8 u16 i16 u32 f32 varint bytes str`. Little-endian. No allocation per message once warmed. |
| `src/net/protocol.ts` | `PROTO` (the protocol version), message type numbers, packing and unpacking of every message, quantisation helpers. Shared by server and client. |
| `src/net/transport.ts` | `interface Conn { send(bytes: Uint8Array): void; close(code?: number): void; onMessage: (b: Uint8Array) => void; onClose: () => void; }`. Everything above this line is ignorant of WebSockets, WebRTC and Cloudflare. |
| `src/net/loopback.ts` | A pair of `Conn`s joined in memory with settable delay, jitter, loss and reordering, driven by a tick counter (no clock), for tests and for the host's own seat in 5.3. |
| `src/net/server.ts` | `class MatchServer`: owns one `Sim`. `connect(conn)`, `tick()` (advance one simulation tick, send what is due), `humans()`, `close()`. No timers and no clock inside: whoever owns it calls `tick()`. |
| `src/net/client.ts` | `class NetClient`: owns the replica `Sim`, the connection, prediction and smoothing. `tick(input)` once per local 1/60 s, `frame(dt)` once per drawn frame. |
| `src/net/session.ts` | `interface Session` that `main.ts` drives, with `LocalSession` (today's loop, moved) and `NetSession` (wraps `NetClient`). |

### 4.2 Stage N1: the session seam in `main.ts`

Before any networking, move the offline loop behind an interface so the rest of `main.ts` does
not care where the match runs.

```ts
interface Session {
  /** The Sim the renderer and HUD read. Offline it is the match; online it is the replica. */
  sim: Sim;
  /** Advance by one 1/60 s. The caller has already written the local player's input. */
  step(): void;
  /** Once per drawn frame, before rendering. */
  frame(dt: number): void;
  /** Round-trip time in ms, or 0 offline. */
  ping: number;
  /** 'ok', 'lagging' (no snapshot for 0.5 s) or 'lost' (none for 5 s, or the socket closed). */
  link: 'ok' | 'lagging' | 'lost';
  close(): void;
}
```

`LocalSession.step()` is `sim.step()`; `frame` does nothing. `main.ts` holds `session` and uses
`session.sim` wherever it used `sim`. Acceptance: baseline identical; the game plays as before.
Commit: "A seam between the game loop and where the match runs".

### 4.3 Stage N2: the protocol

All messages are binary. The first byte is the type. `PROTO = 1` to start; any change to a
table below raises it, and a server refuses a client whose number differs (the client then
reloads the page once).

**Client to server**

| Type | Contents |
|---|---|
| `HELLO` | `PROTO` u16, name (string, at most 12 characters of `A–Z a–z 0–9 space _ -`; anything else is stripped; empty becomes "Player"), reconnect token (16 bytes, zero if none), options byte (bit 0 steering aid, bit 1 auto-target, bit 2 reticle scheme) |
| `INPUT` | newest sequence number u16; last snapshot received u16; server queue hint echo u8; count u8 (1 to 4); then that many packed inputs, newest first. Sent every second local tick, carrying the last 4 inputs, so one lost message loses nothing. |
| `PING` | client clock u32 (ms, its own counter) |
| `ADMIN` | host only: a small JSON string: `{start}`, `{settings: …}`, `{kick: seat}`, `{rematch}` |
| `BYE` | nothing |

**A packed input** (15 bytes):

| Field | Bytes | Encoding |
|---|---|---|
| buttons | 2 | bits: fire, jump, enter, special, handbrake, horn, sprint, roll, weapon next, weapon previous, `face` present, `lockDir` present, `tz` present, `aimCar`, two spare |
| `mx`, `my` | 2 | signed bytes, ×127 |
| `throttle`, `steer` | 1 | two signed 4-bit values (−1, 0, 1 today; room for analogue ×7) |
| `face` | 2 | angle as u16 over a full turn |
| `aimId` | 4 | i32 (−1 nobody, −2 no cursor) |
| `lockDir` | 1 | angle as u8 over a full turn |
| `tz` | 2 | i16 in 1/64 block |
| `td` | 1 | u8 in 1/4 block |

**Server to client**

| Type | Contents |
|---|---|
| `WELCOME` | `PROTO`, seat index, server tick u32, map id and its checksum u32, match settings (JSON string of `MatchCfg` without the seed), seat table (name, colour, bot flag for each), the `broken` list (G3), state of every prop that is not intact, reconnect token |
| `SNAP` | see below |
| `PONG` | the client's clock echoed, server tick |
| `LOBBY` | JSON: seats, who is host, settings, state `waiting` or `playing` or `ended` |
| `REFUSE` | reason byte: wrong `PROTO`, match full, kicked, match ended |

**`SNAP`**

Header: snapshot number u16; base snapshot number u16 (`0xFFFF` means "against nothing");
server tick u32; last input sequence applied for this client u16; input queue depth u8; flags
u8 (bit 0 match over).

Then sections, each a type byte and a count, in this order. A section with nothing in it is
left out.

1. **Own body** (always): the client's own character, and the vehicle it drives if any, as
   **full 32-bit floats** for position, speed, heading, spin and every field prediction reads
   (people: `x y z vx vy vz h grounded fallFrom climb stamina winded stamDelay sprinting rollT
   rollCd rollA slide slideT onCar stunT door doorT doorCar doorSide car`; vehicles: `x y z vx
   vy vz h w pitch roll pitchV rollV over grounded thr steer hb slipT jam airT rotor wet`). Also
   `hp armor wp ammo[] cd invulnT invisT ddT burnT lockId lockCar candId candCar arrestT`.
   These are not quantised, so replaying inputs from them does not start from a rounded place.
2. **Players** (when anything changed, and at least once a second): per seat `frags points tagT
   kills deaths wanted heat wrecks probT respawnT char` (character id), `bot`, ping in 4 ms
   steps; then `it`, `winner`, match `time`.
3. **People**: for each one in this client's interest set that is new or changed since the
   base: id (varint), a field mask u16, then the changed fields.
4. **Vehicles**: the same.
5. **Shots**: id-less; each is `k x y z vx vy vz` and its age in ticks. Sent whole every
   snapshot (they live a fraction of a second).
6. **Fire patches, mines, oil**: whole lists within interest, when changed.
7. **Pickups**: a bit per pickup for `active`, when any changed; temporary pickups as records.
8. **Props**: those within interest that are moving, as `id x y z h`.
9. **Gone**: ids of people and vehicles that were in the base and have left the interest set
   or ceased to exist.
10. **Events**: see 4.5.

**Quantised fields** for people and vehicles other than the client's own:

| Field | Encoding |
|---|---|
| `x`, `y` | u16 in 1/256 block (maps are at most 256 blocks across; assert it when a server loads a map) |
| `z` | i16 in 1/256 block |
| `h` | u16 over a full turn for players and vehicles, u8 for city people |
| `vx`, `vy` | i16 in 1/128 block a second |
| `pitch`, `roll`, `turret` | i8 or u8 over the range they take |
| health | u8 as a fraction of the kind's full health (the view only needs smoke and fire thresholds) |
| flags | one byte of bits: `dead grounded npc siren wet sinking burning doorOpen` and the like |
| timers the view reads (`rollT stunT burnT invisT invulnT ddT doorT fireT deadT`) | u8 in 1/30 s, clamped; sent only on change and counted down locally between snapshots |
| a person's kind, pose and look | `kind` u8, `player` i8, `role` u8, pose bits (sitting, lying, cowering, hands up) |

Write the two field tables (people, vehicles) as arrays of `{ name, bits, read, write }` in
`protocol.ts` and generate both the packer and the unpacker from them, so the two can never
disagree.

Acceptance for N2: `tests/protocol.test.ts` — every message round-trips; a packed input equals
the original to within its quantisation; a full snapshot of a live Saltmarsh match unpacks to
values within the quantisation error of the `Sim` it came from, for every field in the tables;
`PROTO` mismatch is refused. Commit: "Network protocol: inputs, snapshots and their packing".

### 4.4 Stage N3: the match server

`MatchServer` in `src/net/server.ts`.

- **Making a match**: `new MatchServer(map, settings)` builds a `Sim` with `human: false,
  bots: seats` and a seed supplied by the owner of the server (a Durable Object or Node process
  may use the clock for it; `MatchServer` itself may not).
- **States**: `waiting` (private matches only: the simulation is not stepped; the lobby is
  shown), `playing`, `ended` (results shown for 12 s, then a rematch on the next map in the
  host's rotation, or back to `waiting`). Quick-play matches go straight to `playing`.
- **Joining**: on `HELLO`, check `PROTO`; if the token matches a seat that was released in the
  last 120 s, give that seat back; else take the lowest-numbered bot seat (`seatTake`); else
  `REFUSE` full. Send `WELCOME`, then a full snapshot. A person who joins a match in play
  starts with the score the bot had. (This is the opposite of ROADMAP 1.2.7, which zeroed the
  score; inheriting the seat is simpler and a joiner is never punished for arriving late.)
- **Leaving**: on close or `BYE`, or after 10 s with no message, `seatRelease`. If no human
  remains for 30 s the match ends and the server tells its owner (`onEmpty`), which shuts it
  down. Bots never play each other on somebody's bill.
- **Inputs**: a queue per client. Each tick the server takes one input from the queue; with
  none, it repeats the last one (and counts it); with more than 5 waiting, it drops the oldest
  until 3 remain. The depth after taking goes back in every snapshot. The applied input is
  written to the seat's character `input` before `sim.step()`. Refuse nothing else: movement
  is simulated here, so a forged input can do nothing a real one cannot.
- **Snapshots**: every third tick (20 a second). For each client:
  1. **Interest set**: people and vehicles within 44 blocks of the client's focus (its
     character, or its car), measured as the larger of the x and y distances, using the
     existing `charsNear`/`carsNear` grids; plus every player's character and the vehicle each
     drives, wherever they are, at one snapshot in four (for the minimap and full map).
  2. **Rates**: players, the vehicles they drive, and anything within 14 blocks: every
     snapshot. Other city people and traffic: every second snapshot, split in two halves by
     id parity so the load is even.
  3. **Delta**: keep the last 32 snapshots sent to this client as a map from id to packed
     record. The base is the newest one the client has acknowledged (from `INPUT`); with none,
     or one older than 32, send against nothing. Compare field by field with the tables.
  4. Append events (4.5), write, send.
- **Budgets**, measured by the harness in 4.9 on Kathmandu with 8 clients: at most 16 kB a
  second down and 1.5 kB a second up per client; at most 0.25 ms of server time per client per
  snapshot.

### 4.5 Events

`sim.events` is the list the view and sound already consume (`Ev` in `defs.ts`). The server
gathers each tick's events and decides who gets each:

| Events | Who gets them |
|---|---|
| `kill`, `over`, `msg` with `player` −1, `break`, `prop` | everybody |
| `msg` with a player | that player |
| `pickup` | everybody within 44 blocks, and the collector |
| `shot boom wreck arc hit crash splash blood revive horn door` | everybody within 44 blocks of where it happened |

Each client has an event counter. An event sent to a client gets the next number and its tick.
Every snapshot carries all events numbered after the last one the client is known to have
(known from the snapshot it acknowledged). The client plays an event once, by number, and
drops repeats. So events survive loss without a second, reliable channel, and the same code
works over WebSockets and over lossy WebRTC.

`break` and `prop` events change the world, so the client applies them to its replica
(`breakGlass`/`breakEdge` with `predicting` off, and the prop's `st`) as well as showing them.

### 4.6 Stage N4: the network client, drawing from snapshots

`NetClient` in `src/net/client.ts`, and `NetSession` round it.

- **The replica**: `new Sim(map, { ...cfg, replica: true })`. With `replica` set the
  constructor makes the seat list empty, makes the pickups and props from the map exactly as
  now (their ids are the same on every machine because they come from the map in order), and
  skips parked cars, player spawning and `aiInit`. `step()` is never called on a replica. The
  renderer and HUD read it as they read any `Sim`; `replica.human` is this client's seat.
- **Applying a snapshot**: unpack against its base into the client's own ring of 32 decoded
  snapshots; for each person and vehicle keep a short history of (server tick, record) for
  smoothing; create records in `chars`/`cars` and their maps for new ids, remove the gone.
  City people need the `ai` fields the renderer reads: fill a small object from the snapshot's
  kind and pose bits (find the exact fields with `grep -n "\.ai" src/render/*.ts`).
- **Server time**: the client estimates the server's tick from `PONG`s and snapshot arrivals
  (smoothed offset; never steps backwards).
- **Smoothing everybody else** (`frame(dt)`): draw at `renderTick = serverTick − D`, where
  `D` is 6 ticks (100 ms) plus one snapshot of jitter allowance. For each body, find the two
  history entries round `renderTick` and blend position linearly and angles by the short way
  round. With no entry after `renderTick` (a late or lost snapshot), carry on from the last
  one along its speed for at most 6 ticks for vehicles and 3 for people, then hold still.
  Write the result to `x y z h` and set `px py pz ph` equal to them, so the renderer's own
  blend between "previous" and "current" does nothing for these.
- **This stage has no prediction**: the client's own character is drawn the same way, 100 ms
  and a round trip late. It will feel laggy. That is expected, and is fixed in N5.
- **Input**: `NetSession.step()` takes the local input `main.ts` wrote into the replica's own
  character, gives it the next sequence number, stores it, and sends as in 4.3.
- **Shots** are drawn from the snapshot's list, moved along their speed between snapshots.

Acceptance for N3 and N4 together (`tests/netplay.test.ts`, all in Node over `loopback`):

1. One server, one client, no delay: after 60 s of a scripted walk, the client's replica holds
   the same people and vehicles as the server's interest set, each within quantisation error.
2. The same with 80 ms each way, 20 ms jitter and 3% loss: no id is ever duplicated or left
   behind; every `kill`, `break` and `prop` event the server raised is played exactly once.
3. Eight clients on Kathmandu for 3 minutes: bandwidth and server time within the budgets of
   4.4; print the numbers.
4. A client that joins at 90 s gets `WELCOME` with the broken list, and its replica's world
   matches the server's (compare `world.shape` and the edge arrays by hash).
5. A client that stops sending for 11 s is released and its seat's bot plays on; reconnecting
   with its token inside 120 s gets the same seat and score.
6. With no humans for 30 s the server reports empty.

Commit: "Match server and network client: a match played from snapshots".

### 4.7 Stage N5: prediction and correction, on foot

- Each local tick, after sending: with `replica.predicting = true`, run `updateChar(replica,
  own)` with the input just stored, and keep the input in a ring (128 entries) by sequence
  number.
- On each snapshot: the header says which input sequence the server has applied. Set the own
  character from the snapshot's full-float block (`copyChar`), then rerun `updateChar` for
  every stored input after that sequence, in order. Before doing so, remember where the
  character was drawn; afterwards, the difference between that and the new result is the
  **error**.
- **Showing the error**: do not move the drawn character by the whole error at once. Keep an
  offset equal to the error and shrink it to nothing over 100 ms (multiply by 0.75 each tick);
  the renderer draws the predicted position plus the offset. An error over 2 blocks is taken
  at once (a respawn, a blast, a teleport by arrest).
- **When not to predict**: while the server's copy of the character has `door ≠ 0`, `arrestT >
  0`, `stunT > 0`, `dead`, or is on a car's roof (`onCar ≥ 0`), the client stops predicting and
  smooths its own character like anyone else's, starting prediction again from the next
  snapshot in which none of those hold.
- **What is predicted**: walking, sprinting and stamina, jumping, falling, rolling, vaulting,
  ladders, sliding on steep ground. **What is not**: firing (the muzzle flash and sound play at
  once from a local `shot` effect, flagged so the server's own `shot` event for this player is
  not played twice; the bullet itself appears when the server's does), damage, pickups, doors.
- **Keeping pace with the server**: the snapshot's queue depth says how many of this client's
  inputs the server had waiting. Aim for 2. Below 1 for half a second: run the local tick 2%
  fast. Above 3: 2% slow. This holds the client the right distance ahead of the server
  without any clock agreement.
- Other bodies are obstacles as last drawn: people the predicted character walks into push it
  as `collideChars` would, using a one-sided version that moves only the predicted character.

Acceptance (`tests/predict.test.ts`): with 60 ms each way and 2% loss, a scripted run (walk a
figure of eight, sprint, jump onto a one-block ledge, roll, climb a ladder, drop off a roof)
gives a mean error under 0.02 block and no error over 0.3 block except at the scripted blast;
the drawn position never jumps more than 0.15 block between frames outside the 2-block rule.
With no delay and no loss the error is exactly zero and the predicted character's fields equal
the server's every tick (compare by the G4 hash of that one body). Commit: "Your own character
moves at once online: prediction and correction on foot".

### 4.8 Stage N6: prediction for vehicles, and corrections that look right

The hard part of every driving game. Build it in this order and measure after each step.

1. **Predict the car against the world**: as N5, with `updateCar(replica, ownCar)` and
   `copyCar`. Prediction starts when the server's copy shows the player as `driver` and stops
   when it does not.
2. **Other vehicles as moving obstacles**: during replay and prediction, test the own car
   against nearby vehicles at their smoothed positions carried forward to "now" along their
   speed (smoothed bodies are drawn 100 ms in the past; a car is where it will be, not where it
   was). Resolve with the existing car-against-car contact, moving only the own car, and with
   the other treated as having its real mass.
3. **Blend, do not snap**: a car's error is shown as an offset in position and heading that
   decays over 150 ms. Snap above 3 blocks or 60°.
4. **Being hit**: when the server's car has been struck (its speed changed by more than 2
   blocks a second in one snapshot in a way the client's inputs do not explain), take the
   server's state at once and let the offset hide it, so a ram reads as a blow, not a slide.
5. **Being thrown**: a blast or a rollover sets `over` or large `vz` on the server; treat as 4.
6. **Helicopters and boats**: predicted by the same call, since `updateCar` dispatches on the
   kind. Check each separately.
7. **Bikes**: the rider's aim is the mouse; `turret`/aim is sent in the input already.
8. If driving still shows visible jitter at 120 ms round trip, raise the snapshot rate for the
   own car and vehicles within 14 blocks to 30 a second before trying anything cleverer.

Acceptance (`tests/predict.test.ts`, more cases): at 60 ms each way, a scripted lap with a
handbrake turn, a ramp jump and a scrape along a wall has mean error under 0.05 block and no
frame-to-frame jump over 0.2 block; a scripted head-on with a bot's car ends with both clients'
views of both cars within 0.3 block of the server's inside half a second. Commit: "Driving is
predicted online, and corrections are blended".

### 4.9 Stage N7: shots that land where you aimed

Bullets here travel (they are `Proj` records), and most shots are fired with a lock on a
target, which the server aims itself from `aimId`. So less is needed than in a game of instant
hits.

- The server keeps 16 ticks of past positions for every player's character and every vehicle.
- When a player fires a **bullet** (`PK_BULLET`) without a lock, the server works out how far
  behind that player's view was: `k = min(12, round(ping / 2 in ticks) + 6)`. It makes the
  bullet and at once advances it `k` ticks, testing step `j` against where each possible
  target was `k − j` ticks ago. After that the bullet lives in the present like any other.
- Never for rockets, grenades, molotovs, flames, shells, blasts or roadkill: those use the
  present. They are slow enough to be led by eye.
- A player is never hit by a rewound bullet more than 0.2 s after they have gone behind a wall
  (the cap on `k` is what guarantees it).

Acceptance (`tests/netplay.test.ts`): a scripted shooter at 150 ms round trip firing an SMG at
a bot strafing at 3 blocks a second from 6 blocks hits within 5 percentage points of the rate
measured with no delay. Commit: "Bullets land where the shooter saw the target".

### 4.10 Stage N8: seeing it work, and the measuring harness

- `tools/netsoak.ts <map> <clients> <ms> <loss%>`: one `MatchServer` and N `NetClient`s over
  loopback, clients driven by the bots' own code run client-side on the replica's view (a
  "bot client": it reads the replica, writes an `Input`). Prints: bytes a second up and down
  per client (mean and worst), server time per tick (mean and 99th percentile), prediction
  error (mean and worst), events lost (must be 0), snapshots against nothing (should be rare).
- `tools/relay.ts`: a 40-line Node WebSocket relay (uses `ws`, see 5.2) that owns one
  `MatchServer` and ticks it with `setInterval`, so two browser tabs on this machine can join
  a match at `http://localhost:5183/?server=ws://localhost:8787`. Options `--delay` and
  `--loss` to feel bad connections.
- Open two tabs, play, and screenshot both showing the same scene.

Stage N acceptance as a whole: every test above passes; baseline identical; `netsoak
kathmandu 8 60 2` within budgets; `docs/ONLINE.md` written, in the style of PHYSICS.md's "as
built" parts: what each piece does, the numbers measured, what was left.

---

## 5. Stage H: hosting

Three wrappers round `MatchServer`. Each is small because `MatchServer` has no timers, clock
or sockets of its own.

### 5.1 H1: Cloudflare (the public game)

The owner has Cloudflare and nothing else, so this is where quick play and private matches
live. Facts below were read from Cloudflare's documentation on 2026-12-08; read the current
pages again before building (the `cloudflare`, `durable-objects` and `wrangler` skills say
where), since limits and syntax change.

**Layout.** New folder `server/` with `worker.ts`, and `wrangler.jsonc` at the project root.

| Piece | What it does |
|---|---|
| Static assets | The built client (`dist/`, which includes `maps/*.map`) served by the Worker's assets binding. |
| Worker `fetch` | `GET /api/quick?map=&mode=` → asks the lobby for a match with a free human seat, or a new code; `POST /api/create` (settings in the body) → a new private code; `GET /api/list` → open matches and a count of players; `GET /ws/<code>` → forwards the WebSocket upgrade to that match's Durable Object (`idFromName(code)`). |
| `MatchRoom` Durable Object | Owns one `MatchServer`. On its first connection it fetches the map from the assets binding, decodes it, makes the match and starts the tick loop. One object per match code. |
| `Lobby` Durable Object | One object (`idFromName('lobby')`). Keeps, in memory and in its storage, the list of public matches: code, map, mode, humans, seats, last heard from. A `MatchRoom` reports to it by RPC whenever its count of humans changes and every 20 s; entries not heard from for 60 s are dropped. |

**Codes** are 5 characters from `abcdefghjkmnpqrstuvwxyz23456789` (no look-alikes), made by
the Worker with `crypto.getRandomValues`.

**The tick loop.** A running match cannot hibernate, so use the standard WebSocket API
(`server.accept()`), not the hibernation API. Cloudflare's clock only moves forward when
input or output happens, so do not time anything inside a callback. Start
`setInterval(onTimer, 16)` when the first person connects. In `onTimer`, read `Date.now()`
once, work out how many 1/60 s are owed since the match began, and call `matchServer.tick()`
that many times, at most 4 (if more are owed, drop them and move the start time: the match
slows down briefly, it never races to catch up). Clear the interval when the match reports
empty, close every socket, and let the object go idle; an idle object is not billed.

**Before building the rest, measure** (this is the trial promised to the owner): a
`MatchRoom` with 8 bots and no people on Saltmarsh, started by one request, logging every 10 s
the ticks done against the ticks owed, and the longest gap between timer callbacks. Run it
under `wrangler dev` first, then deployed (needs the owner, section 11). Pass: at least 59
ticks done per second on average and no gap over 100 ms in a 5-minute run. If it fails on
timer granularity, tick on a 33 ms interval and step twice; if it fails on CPU, raise
`limits.cpu_ms` (the default allowance per invocation is 30 s of processor time and can be set
up to 5 minutes), and if it still fails, fall back to 5.2 running in a Cloudflare Container
and say so plainly.

**Restarts.** Cloudflare may restart an object for a deploy or maintenance; the match in it
ends. Clients show "The match was interrupted" and return to the home screen with quick play
one click away. Do not try to save matches.

**Version.** The Worker and the client are deployed together. `PROTO` in `HELLO` catches a
stale tab; the client reloads once and tries again.

**Guard rails.** Reject a 9th connection to a match, a second connection with the same token,
more than 90 messages a second from one socket, and any message over 256 bytes. Keep at most
200 live matches in the lobby (refuse `create` beyond it with a "servers are full" message):
this, with the spending limit in section 11, bounds the bill.

**What it costs** (rates from Cloudflare's pricing page, 2026-11-13): an awake object is
billed as 128 MB for the time it is awake, at $12.50 per million GB-seconds, with 400,000
GB-seconds a month included in the $5 plan; incoming WebSocket messages count at 20 to 1 as
requests, at $0.15 a million with 1 million included; outgoing messages are free. One hour of
an 8-player match at 30 input messages a second each: 461 GB-seconds ($0.006) and 43,200
requests ($0.0065), about **1.2 cents**. A thousand player-hours a month is about $6 in all;
a hundred thousand about $160. On the free plan the daily allowance is about 28 match-hours
or 18 player-hours, whichever runs out first: enough for testing.

Acceptance: under `wrangler dev`, two browser tabs join one match through `/api/quick`, play,
and the match shuts itself down 30 s after both close (log line). `tests/worker.test.ts` drives
the Worker's routes with a stub environment: quick play reuses an open match, makes a new one
when full, and `create` gives distinct codes. Deploying and a test from another network wait
for the owner. Commit: "The match server on Cloudflare: one Durable Object per match, a lobby,
quick play".

### 5.2 H2: a server anyone can run

`server/node.ts`: Node, the `ws` package, one process, many matches in a `Map` by code, each
a `MatchServer` ticked from one shared 60 Hz `setInterval` driven by `performance.now()`.
`npx tsx server/node.ts --port 8787 --maps saltmarsh,miami --public` serves the same `/ws/<code>`
and `/api/*` routes as the Worker, so the client does not know the difference. The client
takes `?server=wss://host` to use a server other than the page's own.

A page served over https may only open a secure socket, so a home host needs a certificate or
a tunnel. Document in the README, in three lines, how to put Cloudflare's free tunnel in
front of the port. Matches on such servers are the host's business: nothing from them may
ever count towards any global record (part 10).

`tools/relay.ts` from N8 becomes this file. Acceptance: `tests/nodeserver.test.ts` starts it
on a free port, joins two `NetClient`s over real WebSockets from Node, plays 20 s, and checks
both replicas. Commit: "A dedicated server anyone can run".

### 5.3 H3: a match hosted in a browser, friends connected directly

For playing with friends at no hosting cost. The host's computer runs the match.

- **The match runs in a Web Worker** (`src/net/hostworker.ts`), so it keeps ticking when the
  host looks at another tab. (Timers in a page are slowed to one a second when the tab is
  hidden; a dedicated worker's are not held to that. Verify in Chrome, Firefox and Safari; if
  one of them slows the worker too, show the host "keep this tab in front" in that browser.)
  The worker owns a `MatchServer` and ticks it from `performance.now()`.
- **The host's own seat** talks to the worker through `postMessage` wrapped as a `Conn`.
- **Friends** connect by WebRTC. One data channel per friend, `ordered: false,
  maxRetransmits: 0`: lost messages are simply lost, which is what the protocol was designed
  for (acknowledged snapshots, repeated inputs, numbered events). `WELCOME` is larger than one
  packet can safely be, so split any message over 1,100 bytes into numbered pieces and resend
  `WELCOME` until the first `INPUT` arrives.
- **Introductions**: a `Signal` Durable Object per code, using the hibernation WebSocket API
  (it is idle nearly always, and a hibernating object costs nothing). It relays offers, answers
  and candidates between the host and each joiner, and nothing else. Routes `GET /sig/<code>`.
- **Finding a way through**: `stun:stun.cloudflare.com:3478` always. If the Worker has a
  Cloudflare Realtime TURN key configured (owner, section 11), `GET /api/ice` hands out
  short-lived relay credentials; relayed traffic costs $0.05 a gigabyte, which at about 20 kB
  a second per relayed player is about a third of a cent an hour. Without a key, players
  behind strict networks cannot join a browser-hosted match; tell them so in words and offer a
  Cloudflare-hosted private match in its place.
- **Limits, stated to the host in the waiting room**: the match ends if the host closes the
  tab; the host has no lag and everyone else has theirs; a phone cannot host.
- **Host migration** (handing the match to another player when the host leaves) needs the
  whole match state saved and restored. It is left out. It is listed in part 10.

Acceptance: `tests/p2p.test.ts` runs the worker's code path in Node with the loopback
transport in lossy, reordering mode and checks the chunked `WELCOME`; by hand, two browsers
on this machine connect through `wrangler dev`'s `Signal` object and play. Commit: "Host a
match in your browser: friends connect directly".

---

## 6. Stage U: the front end

Built in the game's existing menu style (`index.html`'s CSS, `buildMenu` in `main.ts`). Move
the menus out of `main.ts` into `src/ui/` (`home.ts`, `setup.ts`, `lobby.ts`, `results.ts`,
`pause.ts`) as part of this stage; `main.ts` keeps input and the loop.

### 6.1 Screens

**Home.** The wordmark, a name box (saved), and four ways in:

| Button | Does |
|---|---|
| Quick play (the big one) | `GET /api/quick`, connect, play. Lands in an open match on any map, or a new one filled with bots. No waiting room. |
| Create private match | The setup screen, then the waiting room. |
| Join with a code | A 5-character box. The link `?game=<code>` does the same without typing. |
| Practice | The game as it is today: against bots, in this browser, no connection. All of today's setup options. |

Under them, "N players in M matches" from `/api/list` (hidden when it cannot be reached). If
the server cannot be reached at all, quick play, create and join are shown disabled with one
line saying why, and practice works. The line at the bottom of today's menu ("online play is
on the way") goes.

**Private match setup.** Map, mode, match length, seats (2 to 8), fill with bots (on), bot
skill, police (off, 1, 2, 3 stars), and where it runs: "On our servers" (default) or "On this
computer" (5.3; shown only on a computer, with its three limits in small print).

**Waiting room.** The invite link with a copy button; the seats with name, colour, ping, and
"bot" for bots; the settings in one line; for the host, "Start match", "Change settings" and a
kick button per seat. People who arrive during a match join it at once and see this screen
only between matches.

**Results.** Today's table with ping added and bots marked, then "Next match in 12 s" (quick
play), or the host's "Play again" and "Change settings" (private).

### 6.2 In the match

- **Scoreboard**: held open with `` ` `` (backquote), and shown while dead. The full map stays
  on `Tab`. Name, score, kills, deaths, ping, bot mark.
- **Connection**: a small icon top right when `link` is `lagging`; a banner "Reconnecting…"
  when `lost`, with the client retrying every 2 s for 30 s using its token, then the home
  screen with the reason.
- **Pause** online: `Esc` opens the menu (resume, settings, leave match) and the match goes
  on; the character stands still. Offline it pauses as now.
- **Names over heads** for other people's characters, small, fading with distance, not for
  bots unless the scoreboard is open.
- **Who killed you**: the camera stays on the killer for the respawn wait, as the offline
  game's does for the dead player's spot today.
- **No free text chat** in this stage (it needs moderation; see part 10). Six fixed call-outs
  on the number keys 5 to 0 ("Nice one", "Sorry", "Behind you", "Truce?", "No truce",
  "Good game"), shown in the kill feed, at most one every 3 s. These are `msg` events raised by
  a new `Input` field `say` (3 bits), so they go through the rules like everything else.
- **Tab in the background**: offline the game pauses on blur, as now. Online it must not;
  inputs go to neutral and the match continues.

### 6.3 Practice

Today's game, renamed. It keeps everything it has (bot count, the three bot skills, police,
match length, any map including hidden test maps with `?map=`). Add: "Bots stand still" and
"No police, no traffic" toggles for learning the controls, and a first-run prompt on the home
screen that offers practice before quick play to anyone with no saved settings.

### 6.4 Acceptance

`tests/ui.test.ts` is not worth its cost; verify in the browser pane instead, on
`wrangler dev`: each screen screenshotted; quick play from two tabs lands in the same match;
a private match with a code; kick; rematch; the reconnect banner (stop the dev server for 5 s);
practice with the network off. No console errors. Commit per screen group.

---

## 7. Stage R: reach

### 7.1 R1: gamepad

`src/input/` gets the keyboard and mouse code moved out of `main.ts` (`keyboard.ts`), and
`gamepad.ts` beside it, both filling the same `Input`.

- Left stick moves (camera-relative), right stick aims: pushed past 0.35 it sets `face`; the
  reticle sits 5 blocks out along it. Right trigger fire, left trigger sprint, A jump or
  handbrake, B roll, X get in or out, Y next weapon, bumpers previous and next weapon, D-pad
  the call-outs, Start pause, Back scoreboard. In a car: right trigger throttle, left trigger
  brake and reverse, left stick steers, both analogue (this is what the spare range in the
  packed `throttle` and `steer` is for; `updateCar` must accept fractions, and must give the
  same result as today for −1, 0 and 1).
- Lock-on is the default with a pad: `aimId = −2` (the simulation picks whoever is ahead),
  which the code already supports.
- Rumble on `crash`, `boom` near, and being hit.
- Done when: a whole match can be played, menus included, with no keyboard.

### 7.2 R2: touch

- Left thumb: a stick that appears where the thumb lands, in the left 40% of the screen.
- Right thumb: an aim stick in the right 40%; pushing it past half-way fires. Lock-on on.
- Buttons, right side above the stick, at least 56 CSS pixels: jump or handbrake, roll, get in
  or out (shown only within reach of a vehicle or when in one), next weapon. Sprint is
  automatic when the left stick is pushed to its edge.
- In a vehicle: left stick steers, two pedals on the right (go, brake).
- HUD scaled for a small screen; the minimap opens the full map on tap.
- Fullscreen and landscape requested on first touch; a "rotate your phone" card in portrait.
- Done when: on a 390 × 844 viewport in the browser pane's mobile setting, a practice match
  can be started, a car stolen and a bot killed using only clicks and drags; every control is
  inside the safe area.

### 7.3 R3: phones keep up

- A quality setting, `Auto` by default: render resolution scale (1, 0.75, 0.6), shadows on or
  off if any are in use, particle cap, and `viewRange` for practice (28, 24, 20). Auto drops a
  step when the mean frame time over 3 s is above 22 ms and rises when below 12 ms.
- Measure with the browser pane throttled to 4× slower CPU on Kathmandu; target 30 frames a
  second at the lowest setting.
- Phones may join any match and play practice; they are never offered "On this computer".

### 7.4 R4: install and play offline

- `manifest.webmanifest` (name, colours, and the CC monogram as an SVG icon, which needs no
  image tooling) and a service worker (`public/sw.js`) that caches the built files and the
  maps by their checksums. Practice then works with no connection, and the page can be
  installed to a phone's home screen. If a store or browser insists on PNG icons, that is an
  owner step (section 11).
- A real app-store build (wrapping the web build with Capacitor) needs Xcode, Android Studio
  and store accounts: owner, section 11. Note in NETCODE.md that WebSockets and WebRTC data
  channels work inside those wrappers.

Commit per sub-stage.

---

## 8. Stage D: gameplay depth

Everything here changes gameplay on purpose. Take a fresh baseline first (2.4). Each item:
build it in the simulation through `Input`, give the bots a use for it, add its state to the
protocol (rule 1.5), add a measured check to a test suite, and run `tools/pace.ts` on all three
cities: a death at least every 10 s, stuck events at most 3 a match, at most 0.5 ms a tick.

The order is by how much a player feels it for the work. Specifications are in the documents
named; where this plan differs it says so. Status was checked by searching the code on
2026-12-08.

| # | Item | Specification | Notes for this build |
|---|---|---|---|
| D1 | **Bots fight from high ground and stop getting stuck** | NEXT_STEPS "not done"; ROADMAP 5.4 | Height kills were 5% against a 20% target: add a tactic (with a ranged weapon and a roof route within 12 blocks, go up and hold). Trace the remaining stuck events with `tools/pedstuck.ts` before changing anything. |
| D2 | **Team Deathmatch** | ROADMAP 4.8 | The first new mode, because online play with friends wants it. `Player.team`, team colours, no friendly fire by default, team scores in HUD, snapshot and results. Bots split evenly and prefer enemies. |
| D3 | **Weapon handling** | ROADMAP 4.3 | Magazines and reloads (`Input.reload`, key `R`), spread that grows with sustained fire and settles, falloff with distance. Tune so each weapon's time to kill in `tools/feel.ts` stays within 15% of today's at 6 blocks. |
| D4 | **Melee** | ROADMAP 4.4 | Fists when out of ammunition or by choice; a sprint tackle that knocks down. |
| D5 | **Throw arc** | ROADMAP 4.2 | Drawn by the client from the same function the simulation uses to throw. |
| D6 | **Swimming** | ROADMAP 3.1.5 | 8 s afloat at 1.4 blocks a second, then drowning; out by ladders, slipways, quay steps and boats. Today water kills on foot at once (`drownT`). Every map's water needs a way out within 25 blocks: add an audit check and fix the maps. |
| D7 | **Passengers and drive-bys** | ROADMAP 3.3.4, VEHICLES 3.4 | A second seat; `enter` on the far side of an occupied friendly car rides. Passengers fire sideways and forwards with one-handed weapons. Bots ride with team-mates (needs D2). |
| D8 | **More modes** | ROADMAP 4.8 | In this order: Survivor (one life a round), Capture (three zones), Stash Run, Race on the stunt ramps. Each with bots, a rules card and a soak. |
| D9 | **Police that escalate** | ROADMAP 5.2, VEHICLES 4.7 and 4.11 | Roadblocks of two cruisers at 3 stars; a police helicopter with a searchlight that marks the player for everyone; stars 4 and 5 with interceptors and an armoured vehicle. The host chooses the cap. |
| D10 | **Vehicle depth** | ROADMAP 3.2.2, 3.3.1, 3.3.3 | Burnout launch; front, rear and all-wheel drive that feel different; damage by zone that changes handling. Take in turn and measure each in `tools/feel.ts`. |
| D11 | **Special vehicles left over** | VEHICLES 4.5, 4.6, 4.8, 4.10; CITY_LIFE "not built" | Taxi fares and bus routes (need D7), the train on Saltmarsh's elevated line, truck and trailer, gas pumps that chain, the armoured van's round, firefighters who get out. |
| D12 | **More weapons and tools** | ROADMAP 4.5 | Silenced SMG, sniper rifle, remote mines, car bomb, flashbang, stun gun. Each with a counter and a bot behaviour. |
| D13 | **Frenzies, streaks and awards** | ROADMAP 4.7 | Timed events on the map during a match; end-of-match awards. |
| D14 | **Traffic and city life** | ROADMAP 5.5; FREEFORM "rough edges" | Overtaking, parking and pulling out, yielding to sirens. Kathmandu's traffic is 70% moving against a 75% target: its unsignalled T-junctions queue. |
| D15 | **Territories** | ROADMAP 5.6 | Optional per match. Last, and only if the rest is solid. |
| D16 | **Map polish** | FREEFORM "rough edges"; HIFI_WORLD 13 | Thinly built blocks on Kathmandu, hills beyond the Ring Road, the dome's flat shaded side (this one is rendering and may wait for part 9). Two small arenas for 2 to 4 players (ROADMAP Phase 2, item 7). |

Already built, and not to be built again (the older documents still list them as to do):
sprint, stamina, roll and vault; ladders; steering aid; lock-on targeting; the wanted system
built on wrecking pursuers, with probation stars; body shops; rollover; bikes, boats, the
helicopter, ambulances and fire engines; the full map; three bot skill levels.

Left out on purpose, with the reason, so nobody adds them by accident: a single-player story
and missions (the owner's direction is an online game; a story outline exists in another
thread and is not part of this plan unless the owner says so); children (by decision);
hiding from police as the main way to lose stars (CTW's lesson, see ROADMAP 5.1).

---

## 9. Stage L: look, sound and interface

Not started without the owner's word (rule 1.9). When that word comes, the specification is
ROADMAP Phase 6, in its order: decide the art direction on one page first (6.1), then
characters, vehicles, city dressing, effects, audio, and the designed HUD with a tutorial. Two
things from this plan carry into it: every model and effect must be driven by state that is in
the snapshot (rule 1.5), and the quality setting of 7.3 must have a step for every new cost.

---

## 10. Stage S: keeping it running

Only when there are players to need it. In order:

1. **Regions**: Durable Objects are made near whoever asks first. Add a location hint from the
   quick-play request and keep one lobby list per region, so quick play prefers near matches.
2. **Stats and match history** without accounts: kept in the browser.
3. **Accounts** (sign in with a provider), names reserved, stats kept on the server (D1 or a
   Durable Object's storage). Only matches on our servers count.
4. **Reporting, mute and free text chat**, together or not at all.
5. **A server browser** listing public matches and community servers that opt in.
6. **Host migration** for browser-hosted matches: `Sim.snapshot()` and `Sim.restore()` for the
   whole match (the typed AI state this needs is ROADMAP 1.2.1), sent to the next player.
7. **Replays**: a match is its seed and its inputs. Record them on the server; play back in
   the client by running the simulation. Depends on the same machine replaying (or on G4's
   hash to detect when a different machine drifts).
8. **Cosmetics**, if the game earns its keep that way. Nothing that affects play.

---

## 11. What only the owner can do

A model working alone finishes everything round these and says clearly that they are waiting.

| When | What | Why it cannot be done for them |
|---|---|---|
| 5.1 | `npx wrangler login`, then `npx wrangler deploy` | Signs in to their Cloudflare account |
| 5.1 | Choose the Workers paid plan ($5 a month) or stay on free for testing | A purchase |
| 5.1 | Set a Durable Objects spending limit in the Cloudflare dashboard | An account setting |
| 5.1 | A domain or the default `workers.dev` address | Their choice |
| 5.3 | Create a Realtime TURN key and store it as a Worker secret (optional) | A credential |
| 4, 5, 6 | Play it from two machines on different networks and say how it feels | Feel cannot be measured by script |
| 7.4 | App store accounts, Xcode and Android Studio builds | Accounts and signing |
| 9 | Say that graphics are being updated, and approve the style sheet | Standing direction |
| 8 | Whether the story outline from the other thread has any place in this game | It contradicts the recorded direction |

Defaults taken where the owner has not said (change any by saying so): 8 players a match;
joiners inherit a bot's seat and score; bots are marked as bots; no free text chat; quick play
puts people straight into running matches; private matches run on Cloudflare unless the host
picks their own computer; no ranks or unlocks.

---

## 12. Files this plan adds or changes (checklist)

| File | Stage | Change |
|---|---|---|
| `src/sim/sim.ts`, `defs.ts`, `tuning.ts` | G | `inHumanView`, `Player.opts`, `botName`, seats, `broken`, `restoreWorld`, `hash`, `predicting`, `replica`, `copyChar`, `copyCar` |
| `src/sim/ai/spawn.ts`, `services.ts`, `police.ts` | G | no reads of the one human |
| `src/sim/driving.ts`, `onfoot.ts`, `weapons.ts`, `damage.ts`, `doors.ts`, `props.ts`, `rules.ts`, `projectiles.ts` | G | per-player options; the `predicting` guard; breaks recorded |
| `tests/determinism.test.ts` | G | new |
| `src/net/*` (`wire`, `protocol`, `transport`, `loopback`, `server`, `client`, `session`, `hostworker`) | N, H | new |
| `tests/protocol.test.ts`, `netplay.test.ts`, `predict.test.ts`, `worker.test.ts`, `nodeserver.test.ts`, `p2p.test.ts` | N, H | new |
| `tools/netsoak.ts`, `tools/relay.ts` | N | new |
| `server/worker.ts`, `server/node.ts`, `wrangler.jsonc` | H | new |
| `src/main.ts` | N1, U, R | the session seam; menus and input moved out |
| `src/ui/*`, `src/input/*` | U, R | new |
| `src/render/hud.ts`, `renderer.ts` | U | scoreboard, names, connection icon, error offsets for the predicted body |
| `index.html`, `public/manifest.webmanifest`, `public/sw.js` | U, R | screens' CSS; install and offline |
| `package.json` | N, H | scripts `netsoak`, `server`, `deploy`; `wrangler` and `ws` as development dependencies |
| `docs/ONLINE.md` | N | new: as built |
| `README.md` | each | what a player and a host need to know; the new folders in "Code layout" |

---

## 13. Verification after every stage

1. `npx tsc --noEmit` — clean.
2. `npm test` — all suites pass.
3. Baseline comparison (2.4) for parts 3 to 6: identical. For part 8: only what the stage says.
4. `npm run build` — clean; the download stays under 1.5 MB gzipped without maps.
5. From N3 on: `npx tsx tools/netsoak.ts kathmandu 8 60 2` within the budgets of 4.4 and the
   error limits of 4.7 and 4.8. Paste the numbers in the commit message when they move.
6. In the browser: what the stage added, looked at; no console errors; `__game.zcheck()` empty
   if any model changed.
7. Soaks on every map for part 8: `npx tsx tools/pace.ts <map> 8`.

When a stage is done, add a dated "as built" note under it in this file: what was built, what
was measured, where it differs from the plan, what was left. Leave the plan itself as written.

---

## 14. Pitfalls (learned on this codebase, or certain to bite)

- **`__game.advance()` overwrites the player's input from the keyboard every tick.** To drive
  a character by script, write its `input` and call `sim.step()` (or `session.step()`).
- **A hidden browser pane slows animation frames.** Online, the client must cope with a burst
  of owed ticks: cap at 6 a frame as now, and let the pace control of 4.7 recover.
- **Random draws must stay in order.** Any new draw from `sim.rng` on a path the offline game
  takes changes every match after it. Groundwork stages must add none. Prediction must not
  draw at all: under `predicting`, anything that would draw (weapon spread) is skipped.
- **The replica is a `Sim` that is never stepped.** Helpers the view calls on it
  (`lockPos`, `pointInCar`, `heliGround`, `score`) must work from replicated state alone. Run
  each once on a replica in `tests/netplay.test.ts`.
- **Ids.** People and vehicles get ids from one counter that only goes up; a long match passes
  65,535. Send ids as varints, never u16.
- **Angles wrap.** Blend headings the short way round, and quantise with wrap, or a car
  facing east will spin once every time it crosses the seam.
- **The view blends "previous" to "current" by the tick fraction.** A body the network client
  places must have both set, or it will swim.
- **`world.los` refuses height differences over 0.9**; on slopes and solids use `sim.sees`.
- **Cloudflare's clock stands still inside a callback.** Never measure a duration there.
- **A Durable Object with an accepted WebSocket is billed until it closes.** Always close
  sockets and clear the interval when a match empties.
- **Secure pages need secure sockets.** `ws://` works only from `http://localhost`.
- **Shared folder.** Other sessions commit here. Pull before each stage, stage files by name,
  and if a test that passed starts failing in a file you did not touch, look at `git log`
  before looking for your own mistake.

---

## 15. As built (2026-12-08)

Parts 3 to 7 were built in one run, in the plan's order. Online play as a whole is described in
[NETCODE.md](../ONLINE.md); this section is the record against the plan.

### What exists

| Part | Built | Proved by |
|---|---|---|
| 3 Groundwork | Seats that pass between bots and people, per-player options, `inHumanView`, a fresh world per match (`Sim.broken`, `restoreWorld`), `Sim.hash`, the `predicting` guard, `replica` mode | Every test, soak and compiled map identical before and after; `tests/determinism.test.ts` |
| 4 Online core | `src/net/`: protocol, `MatchServer`, `NetClient` with smoothing and prediction on foot and driving, rewound bullets | `protocol`, `netplay`, `predict`, `lagcomp` suites; `tools/netsoak.ts` |
| 5.1 Cloudflare | `server/worker.ts`, `wrangler.jsonc`; deployed as the Worker `salt` | `tools/cftrial.ts` against the live site |
| 5.2 Own server | `server/node.ts` (`npm run server`) | Two browser tabs in one match on it |
| 5.3 Browser host | `src/net/hostworker.ts`, `src/net/p2p.ts`, the `Signal` relay object | One tab hosting, a second joining over WebRTC |
| 6 Front end | Home (name, quick play, private match, join by code, practice), private setup, waiting room, online results and menu, ping and bot marks on the scoreboard, a slow-link warning | Looked at in the browser pane, locally and on the live site |
| 7 Reach | Gamepad, touch controls, drawing quality with Auto, manifest and service worker | Touch driven by synthetic pointers in a 844 x 390 view; the rest by reading |

### Numbers

- **The Cloudflare trial passed.** On the deployed Worker, two clients on Saltmarsh for five
  minutes: 60.03 ticks a second, no ticks dropped, worst gap between timer turns 16 ms, 17 ms
  ping. Eight clients on Kathmandu for two and a half minutes: 60.11 ticks a second, none
  dropped. An empty match was gone from the lobby 30 seconds after the last client left.
  The 16 ms `setInterval` and reading `Date.now()` once a turn work as planned; no fallback was
  needed.
- Bandwidth, server time, prediction error and hit rates are in NETCODE.md part 5.

### Where it differs from the plan

- **`main.ts` kept its loop and menus.** The session seam (4.2) is a `net` variable and a branch
  in the frame loop, not a `Session` interface, and the menus were not moved to `src/ui/`. Input
  for sticks is in `src/input/sticks.ts`; the keyboard and mouse stayed where they were.
- **Platform fact learned:** a Durable Object receives binary WebSocket messages as Blobs unless
  `binaryType` is set to `'arraybuffer'` on the accepted socket.
- **A match's map checksum** is checked by the client on welcome, so a server must build its
  maps as `tools/compile-maps.ts` does (named by title). `server/node.ts` does.
- **Snapshots are stamped with the server's running tick count**, not the match's, so a match
  waiting to start is not taken for a dead link.
- **Quick play prefers the map the asker has loaded**: it joins the fullest open match anywhere,
  but will not send somebody to an empty match on another map (which would mean a page reload).
  Joining a match on another map reloads the page on that map.
- **Browser-hosted matches use two WebRTC channels** (one that loses nothing for hello, welcome
  and the lobby; one that never waits for inputs and snapshots) in place of splitting large
  messages. No TURN relay is configured, so players behind strict networks cannot join one.
- **Built later the same day from part 6:** the six fixed call-outs (keys 1 to 6, a message of
  their own to the server and a `call` event back, not an `Input` field: they are not part of
  the simulation), the camera on your killer while dead, and getting back into a match after a
  dropped link (tried every two seconds for half a minute, with the token that returns the seat).
- **Not built from part 6:** the hold-to-see scoreboard on backquote (the compact scoreboard is
  always shown, as before, now with ping and bot marks), "bots stand still" and "no traffic"
  practice toggles, the first-run prompt.
- **Not built from part 7:** rumble on a nearby blast (only on being hit); the phone frame-rate
  target was not measured; touch was never tried on a real phone.
- **Tests not written:** `worker.test.ts`, `nodeserver.test.ts`, `p2p.test.ts`. Those three
  hosts were checked by running them.

### Waiting for the owner

- **Play it from two networks.** Everything was measured by script or seen in one browser.
- **The deployment is live** at the Worker's `workers.dev` address on the free plan. Decide on
  the paid plan and a spending limit before sharing it widely; a custom domain if wanted.
- **TURN key** for browser-hosted matches across strict networks (optional).
- **A real phone and a real gamepad** have not touched it.

### Part 8, so far

| Item | State |
|---|---|
| D1 Bots on high ground | Built by another session the same day (bots jump between roofs and go up to shoot). |
| D2 Team Deathmatch | Built. `Mode` gains `tdm`; teams are the first and second halves of the seats; no harm from your own side; bots and the lock-on leave team-mates alone; the scoreboard groups the teams. Frag limits 10, 20 and 30 for the team (the plan's 15 to 50 took too long at the pace bots fight in teams: a kill every 14 s). `tests/teams.test.ts`. The other three modes were proved unchanged. |
| D3 Weapon handling | Built: magazines (pistol 12, SMG 30, shotgun 6) with reloads by themselves or on `R`, aim that loosens over a long burst and tightens in under a second, bullets at 65% by the end of their reach. Players only. Pace with 8 bots, 4 seeds of 5 minutes: a death every 7.2 s on Saltmarsh (6.7 before), 5.8 on Miami (5.7), 5.7 on Kathmandu (4.6). Point-blank time to kill is unchanged, since no magazine empties within one kill. Not built from the specification: recoil kick, tracers and impact marks. |
| D4 Melee | Part built: the sprint tackle (run into somebody at a sprint: they are down for 0.8 s and take 12; it costs a quarter of the runner's stamina and has a 1.5 s wait). Fists, bat and blade are not built: the pistol never runs out, so there is no moment that calls for them yet. `tests/melee.test.ts`. |
| D5 Throw arc | Built as a path always shown while a grenade or petrol bomb is in hand, with a ring where it comes to rest, red inside 2.7 blocks. The throw itself still happens on pressing fire, not on release: holding to aim would have needed the bots taught to let go. The path is the real flight code run on a stand-in (`throwPath`), so it is exact: 0.000 blocks off in the test. |
| D6 Swimming | Built. A player in the water swims at 1.4 blocks a second for 8 seconds of breath, with no weapon, jump or sprint. Pushing against a bank no more than 1.7 above the water, they haul themselves out in 0.7 s. This replaces the plan's ladders and slipways: every street-level quay is an exit, so no map had to change and no exit audit was needed; only open water far from any bank drowns. A player whose car sinks comes up swimming. Bots in the water make for the nearest bank. People of the city and police still go under at once. Deaths by water over 4 seeds of 5 minutes went from 11, 7 and 15 (Saltmarsh, Miami, Kathmandu) to none; pace 7.5, 6.3 and 5.5 s a death. `tests/swim.test.ts`. |
| D13 Awards (part) | End-of-match awards built: longest run of kills, most run over, most blown up, most knocked down, longest in the air in a car. Frenzies and medals are not. |
| Practice toggles (part 6) | Built: bots that stand still, and a city with no traffic, pedestrians or police. |
| D7 Passengers | Built (2026-12-09). In a team match, pressing enter at a car a team-mate is driving takes the seat beside them (`Car.rider`); in every other case the same key takes the car, as before. A passenger aims with the mouse or right stick and fires a pistol or SMG from the seat, gets out with enter, is thrown clear and hurt when the car blows up (the driver dies), comes up swimming when it sinks, and is put out on the road with the driver when an enemy takes the car. Bots get into a team-mate's car standing beside them and shoot from it; they get out if it burns or stands for six seconds. Online the seat is a field of the car, and a passenger's client is carried, not predicted. Left out: riding in bikes, boats, the tank and the helicopter; riding with strangers outside team matches; bots that stop to pick team-mates up. `tests/passengers.test.ts`. Protocol 6. |
| D8 More modes (part) | Built (2026-12-09): Survivor and Capture, each with bots, a rules line in the menu, HUD support, and `tests/modes.test.ts`. **Survivor** (`surv`): one life a round, nobody back until it is over, the last alive takes it; at two and a half minutes it goes to the living player with most kills in the round (the plan's "mark everybody on the map" was no use: other players are already pointed to by arrows); four seconds' pause, then everybody afresh; first to 2, 3 or 5 rounds. Bots value health and armour much more. **Capture** (`cap`): two teams as in Team Deathmatch; three zones A, B and C, chosen from the map's street-level spawn points as near as can be a triangle forty blocks a side round the middle; alone in a zone a team takes it in 4 s (8 from the other side); a held zone is a point a second; first team to 250, 500 or 800; everybody spawns within reach of the zones. Bots go to a zone their team does not hold (each leaning to one of its own), drive there and get out, stand in it, and fight when an enemy comes within nine blocks. Zones are rings on the ground and on the minimap. Measured with 8 bots: Capture to 150 took 1.4 to 2.3 minutes, which is why the limits were raised; Survivor rounds last 1.5 to 2 minutes. Deathmatch, Team Deathmatch, Points and Tag were proved unchanged (every test, soak and map identical). Stash Run and Race are not built. Capture on Kathmandu cost 0.56 ms a tick in one run, a little over the 0.5 budget. Protocol 7. |
| D9 to D12, D14 to D16 | Not started: police escalation, vehicle depth, the special vehicles left over, more weapons, traffic and city life, territories, map polish and arenas. |

Three faults turned up and were fixed while measuring D3: somebody getting out of a car could
be placed inside another vehicle when every spot was crowded; a respawn at a hospital or
station door did not check the door was clear; and a client's predicted body could be thrown
by a moving car drawn where it had been a moment before (only cars standing still now block
the predicted body; the server answers for the rest).

The protocol number stands at 7.
