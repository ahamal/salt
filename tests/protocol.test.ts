// The network protocol packs and unpacks to the same thing.   npx tsx tests/protocol.test.ts
import { Reader, Writer } from '../src/net/wire';
import { packInput, unpackInput, roundInput, INPUT_BYTES, packEvent, unpackEvent, CHAR_FIELDS, CAR_FIELDS, recordOf, diffMask, writeGroups, readGroups, packOwnChar, unpackOwnChar, packOwnCar, unpackOwnCar, cleanName, CI, VI, POS } from '../src/net/protocol';
import { emptyInput, Ev, Char, Car } from '../src/sim/defs';
import { Sim } from '../src/sim/sim';
import { defaultCfg } from '../src/sim/defs';
import { loadMap } from './nethelp';

let failed = 0;
function check(name: string, ok: boolean, detail: string) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`); if (!ok) failed++; }

// --- wire
{
  const w = new Writer(4);
  w.u8(200).i8(-5).u16(65535).i16(-1234).u24(0xabcdef).u32(4000000000).i32(-7).f32(1.5).varint(0).varint(127).varint(128).varint(3000000).str('héllo');
  const r = new Reader(w.done());
  const got = [r.u8(), r.i8(), r.u16(), r.i16(), r.u24(), r.u32(), r.i32(), r.f32(), r.varint(), r.varint(), r.varint(), r.varint(), r.str()];
  check('every wire type round-trips, through a buffer that had to grow', JSON.stringify(got) === JSON.stringify([200, -5, 65535, -1234, 0xabcdef, 4000000000, -7, 1.5, 0, 127, 128, 3000000, 'héllo']) && r.left === 0, `${got.length} values`);
}
// --- inputs
{
  const i = emptyInput();
  Object.assign(i, { mx: 0.6, my: -0.8, face: 2.5, fire: true, jump: true, enter: false, wnext: -1, special: true, throttle: 1, steer: -1, handbrake: true, horn: false, sprint: true, roll: false, aimId: 70123, aimCar: true, lockDir: -1.2, tz: 5.25, td: 7.5 });
  const w = new Writer(); packInput(w, i);
  const o = unpackInput(new Reader(w.done()));
  const near = (a: number, b: number, e: number) => Math.abs(a - b) <= e;
  const ok = w.n === INPUT_BYTES && near(o.mx, i.mx, 0.005) && near(o.my, i.my, 0.005) && near(o.face!, i.face!, 0.0002) && o.fire && o.jump && !o.enter && o.wnext === -1 && o.special && o.throttle === 1 && o.steer === -1 && o.handbrake && !o.horn && o.sprint && !o.roll && o.aimId === 70123 && o.aimCar && near(o.lockDir!, i.lockDir!, 0.02) && o.tz === 5.25 && o.td === 7.5;
  check('a packed input is the input, to within its rounding', ok, `${w.n} bytes`);
  const e = emptyInput(); const w2 = new Writer(); packInput(w2, e); const o2 = unpackInput(new Reader(w2.done()));
  check('an idle input stays idle, with no aim, no lock and no cursor', o2.face === null && o2.lockDir === null && o2.tz === null && o2.aimId === -2 && o2.mx === 0 && o2.throttle === 0, JSON.stringify(o2).slice(0, 60));
  const r1 = roundInput(i), r2 = roundInput(r1);
  check('rounding an input twice changes nothing more', JSON.stringify(r1) === JSON.stringify(r2), 'stable');
}
// --- events
{
  const evs: Ev[] = [
    { t: 'shot', x: 10.5, y: 20.25, z: 3, wp: 2, h: 1 }, { t: 'boom', x: 1, y: 2, z: 3, r: 2.5 }, { t: 'kill', killer: 3, victim: -1, cause: 'roadkill' },
    { t: 'msg', text: 'BUSTED', player: 2 }, { t: 'wreck', x: 5, y: 6, z: 3, player: 1 }, { t: 'pickup', x: 5, y: 6, z: 3, pt: 9, player: 0 }, { t: 'arc', pts: [1, 2, 3, 4, 5, 6] },
    { t: 'hit', x: 1, y: 1, z: 1, kind: 1, by: 4 }, { t: 'crash', x: 1, y: 1, z: 1, v: 7.5 }, { t: 'splash', x: 1, y: 2, z: 1.5 }, { t: 'blood', x: 1, y: 2, z: 3 }, { t: 'revive', x: 1, y: 2, z: 3 },
    { t: 'horn', x: 1, y: 2, z: 3 }, { t: 'door', x: 1, y: 2, z: 3 }, { t: 'break', kind: 1, x: 100, y: 191, l: 5, d: 2 }, { t: 'prop', id: 900, st: 2, x: 4, y: 5, z: 3 }, { t: 'over', winner: 6 }, { t: 'call', player: 3, n: 5 },
  ];
  const w = new Writer(); for (const e of evs) packEvent(w, e);
  const r = new Reader(w.done()); const back = evs.map(() => unpackEvent(r));
  // (numbers come back rounded as the wire rounds them: compare field by field, loosely)
  const alike = (a: any, b: any): boolean => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => typeof a[k] === 'number' ? Math.abs(a[k] - b[k]) < 0.01 : Array.isArray(a[k]) ? a[k].join() === b[k].join() : a[k] === b[k]);
  check('every kind of event round-trips', back.every((e, i) => alike(e, evs[i])) && r.left === 0, `${evs.length} kinds, ${w.n} bytes`);
}
// --- records of a live match
{
  const sim = new Sim(loadMap('saltmarsh'), { ...defaultCfg(), human: false, bots: 8, seed: 5 });
  for (let t = 0; t < 1200; t++) sim.step();
  let worst = 0, n = 0, bytes = 0;
  const w = new Writer();
  for (const c of sim.chars) {
    const rec = recordOf(CHAR_FIELDS, c, sim);
    w.reset(); writeGroups(w, CHAR_FIELDS, rec, 255); bytes += w.n;
    const back = readGroups(new Reader(w.done()), CHAR_FIELDS, null, 255);
    if (back.join() !== rec.join()) worst = 99;
    if (c.car < 0) worst = Math.max(worst, Math.abs(back[CI.x] / POS - c.x), Math.abs(back[CI.y] / POS - c.y), Math.abs(back[CI.z] / 256 - c.z));
    n++;
  }
  for (const c of sim.cars) {
    const rec = recordOf(CAR_FIELDS, c, sim);
    w.reset(); writeGroups(w, CAR_FIELDS, rec, 255); bytes += w.n;
    const back = readGroups(new Reader(w.done()), CAR_FIELDS, null, 255);
    if (back.join() !== rec.join()) worst = 99;
    worst = Math.max(worst, Math.abs(back[VI.x] / POS - c.x), Math.abs(back[VI.y] / POS - c.y));
    n++;
  }
  check('every person and vehicle of a live match packs and unpacks to itself, placed to within 1/256 of a block', worst <= 1 / 256 + 1e-9, `${n} bodies, ${bytes} bytes in full, worst ${worst.toFixed(5)}`);
  // a change in one group is sent as that group alone
  const c = sim.cars.find(x => !x.dead)!;
  const a = recordOf(CAR_FIELDS, c, sim); c.x += 1; const b = recordOf(CAR_FIELDS, c, sim);
  const mask = diffMask(CAR_FIELDS, b, a);
  w.reset(); writeGroups(w, CAR_FIELDS, b, mask);
  const back = readGroups(new Reader(w.done()), CAR_FIELDS, a, mask);
  check('a vehicle that only moved is sent as its place alone', mask === 1 && w.n === 6 && back.join() === b.join(), `mask ${mask}, ${w.n} bytes`);
  // the player's own body in full
  const pc = sim.playerChar(sim.players.find(p => sim.playerChar(p))!)!;
  pc.x = 12.3456789; pc.vx = -3.21987; pc.stamina = 0.4321; pc.ammo[2] = 77; pc.lockId = 4242; pc.climb = -1;
  w.reset(); packOwnChar(w, pc);
  const oc = { ammo: new Array(8).fill(0), mag: new Array(8).fill(0) } as unknown as Char; unpackOwnChar(new Reader(w.done()), oc);
  check('the player\'s own character crosses in full (32-bit floats)', oc.x === Math.fround(pc.x) && oc.vx === Math.fround(pc.vx) && oc.stamina === Math.fround(pc.stamina) && oc.ammo[2] === 77 && oc.lockId === 4242 && oc.climb === -1 && oc.id === pc.id, `${w.n} bytes`);
  const car = sim.cars[0]; car.w = 0.777; car.jam = 12;
  w.reset(); packOwnCar(w, car);
  const ov = {} as Car; unpackOwnCar(new Reader(w.done()), ov);
  check('and their own vehicle', ov.x === Math.fround(car.x) && ov.w === Math.fround(0.777) && ov.jam === 12 && ov.id === car.id, `${w.n} bytes`);
}
check('names are cleaned', cleanName('  <b>Zed!!</b>  ') === 'bZedb' && cleanName('') === 'Player' && cleanName('a very long name indeed') === 'a very long', `${cleanName('  <b>Zed!!</b>  ')} / ${cleanName('')} / ${cleanName('a very long name indeed')}`);
process.exit(failed ? 1 : 0);
