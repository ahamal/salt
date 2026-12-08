// The simulation repeats itself: the same seed and the same inputs give the same match, tick
// for tick. Online play rests on this (a client reruns its own movement and must get what the
// server got), and so does every "nothing changed" comparison in the docs.
//   npx tsx tests/determinism.test.ts
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, emptyInput } from '../src/sim/defs';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }
const load = (id: string) => { const r = RECIPES.find(x => x.id === id)!; return () => decodeMap(encodeMap(r.id, r.build())); };

for (const id of ['saltmarsh', 'miami', 'kathmandu']) {
  const mk = load(id);
  // (each match on its own copy of the map: matches break glass and rails)
  const run = (seed: number, secs: number, script = false) => {
    const sim = new Sim(mk(), { ...defaultCfg(), human: false, bots: 8, seed, timeLimit: 1e9, fragLimit: 1e9 });
    const out: number[] = [];
    for (let t = 0; t < secs * 60; t++) {
      if (script && t === 600) sim.seatTake(0, 'Tester');
      if (script && t >= 600) {
        // a person's hands: a figure of eight, a jump now and then, shooting half the time
        const c = sim.playerChar(sim.players[0]);
        if (c) { const i = emptyInput(); const a = t * 0.02; i.mx = Math.cos(a); i.my = Math.sin(a * 2); i.jump = t % 90 < 4; i.fire = (t >> 7) % 2 === 0; i.sprint = (t >> 8) % 2 === 0; i.enter = t % 400 < 3; i.throttle = 1; i.steer = Math.sin(a) > 0.5 ? 1 : 0; c.input = i; }
      }
      sim.step();
      if (t % 60 === 59) out.push(sim.hash());
    }
    return out;
  };
  const secs = 300;
  const a = run(77, secs), b = run(77, secs);
  let first = -1; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { first = i; break; }
  check(`${id}: two matches from one seed agree every second for ${secs} s`, first < 0, first < 0 ? `${a.length} hashes, last ${a[a.length - 1].toString(16)}` : `first differ at ${first + 1} s`);
  const c = run(78, 12);
  let same = 0; for (let i = 0; i < c.length; i++) if (c[i] === a[i]) same++;
  check(`${id}: another seed gives another match`, same < c.length, `${same} of ${c.length} hashes equal`);
  const d = run(77, 60, true), e = run(77, 60, true);
  check(`${id}: a seat taken by a person at 10 s, same hands twice, same match`, d.every((v, i) => v === e[i]), `${d.length} hashes`);
  check(`${id}: and it is not the bots' match`, d.some((v, i) => v !== a[i]), `first ${d.findIndex((v, i) => v !== a[i]) + 1} s`);
}
process.exit(failed ? 1 : 0);
