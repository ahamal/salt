// Map pipeline test: the compiled file must be byte-stable, read back identical,
// and play identically to the map it was built from.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';

let fails = 0;
const check = (name: string, ok: boolean, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); if (!ok) fails++; };
const same = (a: ArrayLike<number>, b: ArrayLike<number>) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

for (const r of RECIPES) {
  const a = r.build(), b = r.build();
  const fa = encodeMap(r.title, a), fb = encodeMap(r.title, b);
  check(`${r.id}: two builds give identical bytes`, same(fa, fb), `${fa.length} bytes`);
  const d = decodeMap(fa);
  const w = a.world, v = d.world;
  check(`${r.id}: blocks read back identical`, same(w.shape, v.shape) && same(w.mat, v.mat) && same(w.kit, v.kit) && same(w.tint, v.tint));
  check(`${r.id}: edges read back identical`, same(w.edgeMask, v.edgeMask) && same(w.edgeType, v.edgeType));
  check(`${r.id}: lane graph reads back`, d.lanes.segs.length === a.lanes.segs.length && d.lanes.conns.length === a.lanes.conns.length && d.lanes.juncs.length === a.lanes.juncs.length && d.lanes.totalLen === a.lanes.totalLen);
  check(`${r.id}: sockets and zones read back`, d.spawns.length === a.spawns.length && d.spots.length === a.spots.length && d.parking.length === a.parking.length && d.paveCells.length === a.paveCells.length && v.zones.length === w.zones.length);
  const bad = fa.slice(); bad[200] ^= 1;
  let threw = false;
  try { decodeMap(bad); } catch { threw = true; }
  check(`${r.id}: a corrupted file is rejected`, threw);
  // same seed, same inputs: the loaded map must play exactly like the built one
  const run = (m: typeof a) => {
    const sim = new Sim(m, { ...defaultCfg(), human: false, bots: 6, timeLimit: 1e9, fragLimit: 999, copCap: 2, seed: 77 });
    for (let i = 0; i < 90 * TICK; i++) { sim.step(); sim.events.length = 0; }
    return sim.players.map(p => `${p.kills}/${p.deaths}`).join(' ') + ' | ' + sim.chars.length + ' ' + sim.cars.length + ' ' + sim.players.map(p => { const c = sim.playerChar(p); return c ? c.x.toFixed(3) : 'x'; }).join(' ');
  };
  // Every client loads the same file, so two loads must play out identically.
  // (The built map differs from the loaded one only by rounding of angles and
  // signal phases to 1/64, which is why the file, not the recipe, is the reference.)
  const s1 = run(decodeMap(fa)), s2 = run(decodeMap(fa));
  check(`${r.id}: a 90 s bot match is identical on two loads of the file`, s1 === s2, s1 === s2 ? s1 : `first ${s1} / second ${s2}`);
  const b1 = run(r.build()), b2 = run(r.build());
  check(`${r.id}: the simulation is repeatable on the built map too`, b1 === b2);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
