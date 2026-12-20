// How a map plays, in numbers: npx tsx tools/levelstats.ts <map> [players] [minutes] [mode]
// Static measures (size, spawns, pickups, open runs) and bot matches watched for where the
// fighting is, how long it takes to find, and what is never used. See docs/LEVEL_DESIGN.md.
import { RECIPES } from '../maps/index';
import { wheel } from '../maps/wheel';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK, MOVE, Mode } from '../src/sim/defs';
import { Mat } from '../src/sim/world';
import { WP_COUNT, ptName, PT } from '../src/sim/data/weapons';

const id = process.argv[2] ?? 'saltmarsh';
const seats = Number(process.argv[3] ?? 8);
const mins = Number(process.argv[4] ?? 10);
const mode = (process.argv[5] ?? 'dm') as Mode;
// ("wheel:<land>" is the bare shape of new Saltmarsh at that size: maps/wheel.ts)
const r = id.startsWith('wheel:') ? { title: id, build: () => wheel(Number(id.slice(6))) } : RECIPES.find(x => x.id === id)!;
const bytes = encodeMap(r.title, r.build());
const built0 = r.build();
const map0 = decodeMap(bytes);
const w = map0.world, G = w.ground;
const pct = (a: number[], p: number) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f1 = (n: number) => n.toFixed(1);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const districtAt = (x: number, y: number) => { for (const z of w.zones) if (z.type === 'district' && x >= z.x0 && x <= z.x1 + 1 && y >= z.y0 && y <= z.y1 + 1) return z.name; return 'none'; };

// ---------------------------------------------------------------- static
{
  let land = 0, road = 0, built = 0, water = 0, open = 0;
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const t = w.topLevel(x, y), m = w.mat[w.idx(x, y, t)];
    if (m === Mat.Water || t < G - 1) { water++; continue; }
    land++;
    if (built0.world.bId[w.i2(x, y)] || t >= G + 1 && m === Mat.Wall) built++;
    else if (m === Mat.Road) road++;
    else open++;
  }
  console.log(`== ${id}: ${w.w} x ${w.h} blocks; land ${land} (${(land / (w.w * w.h) * 100).toFixed(0)}%), of it buildings ${(built / land * 100).toFixed(0)}%, road ${(road / land * 100).toFixed(0)}%, other open ground ${(open / land * 100).toFixed(0)}%`);
  console.log(`   land per player at ${seats} players: ${(land / seats).toFixed(0)} blocks; edge to edge on foot ${(Math.sqrt(land) / MOVE.run).toFixed(0)} s running, ${(Math.sqrt(land) / MOVE.sprint).toFixed(0)} s sprinting`);
  // open runs: from every street-level open cell, how far one can see along the four axes
  const clear = (x: number, y: number) => w.inb(x, y) && w.topLevel(x, y) === G - 1 && w.mat[w.idx(x, y, G - 1)] !== Mat.Water;
  const runs: number[] = [];
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    if (!clear(x, y)) continue;
    let best = 0;
    for (const [dx, dy] of [[1, 0], [0, 1]]) { let n = 1; for (let k = 1; clear(x + dx * k, y + dy * k); k++) n++; for (let k = 1; clear(x - dx * k, y - dy * k); k++) n++; best = Math.max(best, n); }
    runs.push(best);
  }
  console.log(`   longest straight open run through a street-level cell: median ${pct(runs, 0.5)}, 90th ${pct(runs, 0.9)}, longest ${pct(runs, 0.999)} blocks (a pistol reaches 9, a rocket 14; a player on foot sees about 19 x 15)`);
  const sp = map0.spawns, spots = map0.spots;
  const nn = sp.map(s => Math.min(...sp.filter(o => o !== s).map(o => dist(s, o))));
  console.log(`   spawns ${sp.length}: nearest other spawn median ${f1(pct(nn, 0.5))}, smallest ${f1(Math.min(...nn))}`);
  const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), mode: 'dm', human: false, bots: 0, quiet: true } as any);
  const weapons = sim.pickups.filter(p => p.type < WP_COUNT), heal = sim.pickups.filter(p => p.type === PT.Health || p.type === PT.Armor);
  const toW = sp.map(s => Math.min(...weapons.map(p => dist(s, p) + Math.abs(p.z - s.z) * 4)));
  const toWg = sp.map(s => Math.min(...weapons.filter(p => Math.abs(p.z - G) < 0.1).map(p => dist(s, p))));
  const toH = sp.map(s => Math.min(...heal.map(p => dist(s, p))));
  console.log(`   from a spawn to the nearest weapon (as the crow flies, a level counted as 4 blocks): median ${f1(pct(toW, 0.5))}, worst ${f1(Math.max(...toW))}; nearest on the ground: median ${f1(pct(toWg, 0.5))}, worst ${f1(Math.max(...toWg))}; nearest health or armour: median ${f1(pct(toH, 0.5))}`);
  const by: Record<string, Record<string, number>> = {};
  for (const p of sim.pickups) { const d = districtAt(p.x, p.y); (by[d] ??= {})[ptName(p.type)] = ((by[d] ??= {})[ptName(p.type)] ?? 0) + 1; }
  console.log('   pickups by district:'); for (const d in by) console.log(`     ${d}: ${Object.entries(by[d]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const lv: Record<string, number> = {}; for (const s of spots) { const k = s.z - G < 0.1 ? 'ground' : s.z - G < 3 ? 'roof 1-2 up' : 'roof 3+ up'; lv[k] = (lv[k] ?? 0) + 1; }
  console.log('   pickups by height:', JSON.stringify(lv), 'spawn districts:', JSON.stringify(sp.reduce((a, s) => { const d = districtAt(s.x, s.y); a[d] = (a[d] ?? 0) + 1; return a; }, {} as Record<string, number>)));
}

// ---------------------------------------------------------------- matches
const CELL = 16, GW = Math.ceil(w.w / CELL), GH = Math.ceil(w.h / CELL);
const killGrid = new Float64Array(GW * GH), timeGrid = new Float64Array(GW * GH), bornGrid = new Float64Array(GW * GH);
const doors = w.zones.filter(z => z.type === 'place' && z.params && (z.params.kind === 'hospital' || z.params.kind === 'police') && typeof z.params.rx === 'number').map(z => ({ x: z.params!.rx as number, y: z.params!.ry as number }));
let bornAtDoor = 0, born = 0;
const seeds = [11, 22, 33, 44];
const causes: Record<string, number> = {}, killDistrict: Record<string, number> = {}, timeDistrict: Record<string, number> = {};
const toContact: number[] = [], toHurt: number[] = [], lives: number[] = [], killDist: number[] = [], gap: number[] = [], lifeMove: number[] = [];
let kills = 0, deaths = 0, carTicks = 0, aliveTicks = 0, carKills = 0, highKills = 0, noContact = 0, lifeCount = 0, alone = 0;
const fightLen: number[] = [], crowd: number[] = [];
let spawnKills = 0, roofTicks = 0, swimTicks = 0, victimInCar = 0, badSpawns = 0, even = 0, nearPrize = 0, prizeTaken = 0;
// (written out with OUT=file.json, for tools/leveldraw.ts)
const deathPts: number[] = [], bornPts: number[] = [], fine = new Float64Array(Math.ceil(w.w / 4) * Math.ceil(w.h / 4));
const takenAll = new Map<string, number>();
// Saltmarsh only: who uses the river crossings and the far corners
const cross: Record<string, number> = {}; let farTicks: Record<string, number> = {};
let used = new Map<string, number>(); let pickupTotal = 0; const usedCat: Record<string, [number, number]> = {};
for (const seed of seeds) {
  const gm = decodeMap(bytes);
  // AREA=x0,y0,x1,y1 plays the match on part of the map only: spawn points and pickups outside it are left out
  if (process.env.AREA) { const [ax0, ay0, ax1, ay1] = process.env.AREA.split(',').map(Number); const inA = (o: { x: number; y: number }) => o.x >= ax0 && o.x <= ax1 && o.y >= ay0 && o.y <= ay1; gm.spawns = gm.spawns.filter(inA); gm.spots = gm.spots.filter(inA); }
  // PRIZE=x,y,z puts the timed power item there (maps made for it say where themselves)
  if (process.env.PRIZE) { const [x, y, z] = process.env.PRIZE.split(',').map(Number); gm.power = { x, y, z, name: 'the prize', kinds: [PT.Double], every: 110, first: 60 }; }
  const sim = new Sim(gm, { ...defaultCfg(), mode, human: false, bots: seats, timeLimit: 1e9, fragLimit: 1e9, pointLimit: 1e12, tagLimit: 1e9, capLimit: 1e9, roundLimit: 1e9, copCap: Number(process.env.COPS ?? 2), seed });
  const n = sim.players.length;
  const st = sim.players.map(() => ({ char: -1, born: 0, contact: -1, hurt: -1, x: 0, y: 0, moved: 0, lastKill: -1, eng: 0, lastHurt: -99 }));
  const taken = new Map<number, number>();
  sim.onHurt = (c, _d, by) => {
    if (c.player < 0 || by < 0 || by === c.player) return;
    for (const i of [c.player, by]) { const s = st[i]; if (s && s.hurt < 0 && s.char >= 0) s.hurt = sim.time - s.born; }
    const v = st[c.player]; if (sim.time - v.lastHurt > 4) v.eng = sim.time; v.lastHurt = sim.time;
  };
  for (let i = 0; i < mins * 60 * TICK; i++) {
    sim.step();
    if (process.env.NODOOR) for (const p of sim.players) p.dcause = '';
    for (const e of sim.events) {
      if (e.t === 'pickup' && sim.prize && Math.abs(e.x - sim.prize.x) < 0.01 && Math.abs(e.y - sim.prize.y) < 0.01) prizeTaken++;
      if (e.t === 'pickup') { const pk = sim.pickups.find(p => Math.abs(p.x - e.x) < 0.01 && Math.abs(p.y - e.y) < 0.01 && Math.abs(p.z - e.z) < 0.01 && !p.temp); if (pk) taken.set(pk.id, (taken.get(pk.id) ?? 0) + 1); }
      if (e.t !== 'kill') continue;
      deaths++; causes[e.cause] = (causes[e.cause] ?? 0) + 1;
      const vp = sim.players[e.victim];
      const vx = vp.dx, vy = vp.dy;
      killGrid[Math.floor(vy / CELL) * GW + Math.floor(vx / CELL)]++;
      const d = districtAt(vx, vy); killDistrict[d] = (killDistrict[d] ?? 0) + 1;
      deathPts.push(vx, vy);
      if (sim.prize && Math.hypot(sim.prize.x - vx, sim.prize.y - vy) < 14) nearPrize++;
      if (sim.time - st[e.victim].born < 5) spawnKills++;
      { let nearby = 0; for (const q of sim.players) { const qc = sim.playerChar(q); if (qc && q.idx !== e.victim && Math.hypot(qc.x - vx, qc.y - vy) < 14) nearby++; } crowd.push(nearby); }
      if (e.killer >= 0 && e.killer !== e.victim) {
        kills++;
        const k = sim.playerChar(sim.players[e.killer]);
        if (k) { killDist.push(Math.hypot(k.x - vx, k.y - vy)); if (k.car >= 0) carKills++; if (k.z > G + 0.6) highKills++; }
        fightLen.push(sim.time - st[e.victim].eng);
        const s = st[e.killer]; if (s.lastKill >= 0) gap.push(sim.time - s.lastKill); s.lastKill = sim.time;
      }
    }
    sim.events.length = 0;
    if (i % 6 !== 0) continue;
    const cs = sim.players.map(p => sim.playerChar(p));
    for (let k = 0; k < n; k++) {
      const c = cs[k], s = st[k];
      if (!c) { if (s.char >= 0) { lives.push(sim.time - s.born); lifeMove.push(s.moved); lifeCount++; if (s.contact < 0) noContact++; else toContact.push(s.contact); if (s.hurt >= 0) toHurt.push(s.hurt); s.char = -1; } continue; }
      if (c.id !== s.char) { s.char = c.id; s.born = sim.time; s.contact = -1; s.hurt = -1; s.x = c.x; s.y = c.y; s.moved = 0; if (sim.time > 1) { born++; bornGrid[Math.floor(c.y / CELL) * GW + Math.floor(c.x / CELL)]++; if (doors.some(d => Math.hypot(d.x - c.x, d.y - c.y) < 3)) bornAtDoor++; bornPts.push(c.x, c.y); } }
      const dm = Math.hypot(c.x - s.x, c.y - s.y), wasY = s.y; if (dm < 8) s.moved += dm; s.x = c.x; s.y = c.y;
      if (id === 'saltmarsh' && (wasY < 101.5) !== (c.y < 101.5) && dm < 8 && dm > 0) { const k2 = c.x < 90 ? 'West Bridge' : c.x < 118 ? 'footbridge' : c.x < 150 ? 'Iron Bridge' : 'Shore Road and expressway'; cross[k2] = (cross[k2] ?? 0) + 1; }
      aliveTicks++; if (c.car >= 0) carTicks++; else if (c.z > G + 0.6) roofTicks++; else if (c.z < G - 0.6) swimTicks++;
      fine[Math.floor(c.y / 4) * Math.ceil(w.w / 4) + Math.floor(c.x / 4)]++;
      if (id === 'saltmarsh') { const k3 = c.z > G + 2.5 && c.x >= 171 && c.x <= 178 && c.car >= 0 ? 'expressway' : c.y > 160 && c.x < 60 ? 'Gull Island and causeway' : c.y > 158 && c.x > 150 ? 'Funfair Pier' : c.y >= 108 ? 'south bank' : ''; if (k3) farTicks[k3] = (farTicks[k3] ?? 0) + 1; }
      timeGrid[Math.floor(c.y / CELL) * GW + Math.floor(c.x / CELL)]++;
      const dn = districtAt(c.x, c.y); timeDistrict[dn] = (timeDistrict[dn] ?? 0) + 1;
      let near = 1e9; for (let j = 0; j < n; j++) if (j !== k && cs[j] && (!sim.teams || sim.players[j].team !== sim.players[k].team)) near = Math.min(near, Math.hypot(cs[j]!.x - c.x, cs[j]!.y - c.y));
      if (near > 28) alone++;
      if (s.contact < 0 && near < 12) s.contact = sim.time - s.born;
    }
  }
  badSpawns += sim.badSpawns;
  { const ks = sim.players.map(p => p.kills), K = ks.reduce((a, b) => a + b, 0); if (K > 0) even += -ks.reduce((a, k) => a + (k > 0 ? (k / K) * Math.log(k / K) / Math.log(ks.length) : 0), 0); }
  for (const p of sim.pickups) if (!p.temp) {
    pickupTotal++; const t = taken.get(p.id) ?? 0; { const key = `${p.x},${p.y},${p.z},${p.type}`; takenAll.set(key, (takenAll.get(key) ?? 0) + t); } used.set(ptName(p.type), (used.get(ptName(p.type)) ?? 0) + t);
    const cat = Math.abs(p.z - G) < 0.1 ? (p.type >= PT.CarMG ? 'car' : 'ground') : p.z - G < 3 ? 'roof 1-2 up' : 'roof 3+ up';
    const u = (usedCat[cat] ??= [0, 0]); u[1]++; if (t > 0) u[0]++;
  }
}
const N = seeds.length, T = N * mins;
console.log(`\n== ${mode}, ${seats} players, ${N} matches of ${mins} min`);
console.log(`deaths per minute ${f1(deaths / T)} (per player: one every ${f1(T * 60 * seats / deaths)} s); kills by another player ${(kills / deaths * 100).toFixed(0)}%`);
console.log('causes', JSON.stringify(Object.fromEntries(Object.entries(causes).sort((a, b) => b[1] - a[1]))));
console.log(`a life: median ${f1(pct(lives, 0.5))} s, 90th ${f1(pct(lives, 0.9))} s; distance covered in it: median ${f1(pct(lifeMove, 0.5))} blocks`);
console.log(`spawn to an enemy within 12 blocks: median ${f1(pct(toContact, 0.5))} s, 75th ${f1(pct(toContact, 0.75))} s, 90th ${f1(pct(toContact, 0.9))} s; lives with no such meeting ${(noContact / Math.max(1, lifeCount) * 100).toFixed(0)}%`);
console.log(`spawn to first blow given or taken: median ${f1(pct(toHurt, 0.5))} s, 90th ${f1(pct(toHurt, 0.9))} s`);
console.log(`time with no enemy within 28 blocks (nobody on screen): ${(alone / aliveTicks * 100).toFixed(0)}%`);
console.log(`one player's kills come ${f1(pct(gap, 0.5))} s apart (median); killer to victim: median ${f1(pct(killDist, 0.5))} blocks, 90th ${f1(pct(killDist, 0.9))}`);
console.log(`from the first blow of a fight to the death that ends it: median ${f1(pct(fightLen, 0.5))} s, 90th ${f1(pct(fightLen, 0.9))} s; other players within 14 blocks of a death: none ${(crowd.filter(x => x === 0).length / crowd.length * 100).toFixed(0)}%, one ${(crowd.filter(x => x === 1).length / crowd.length * 100).toFixed(0)}%, two ${(crowd.filter(x => x === 2).length / crowd.length * 100).toFixed(0)}%, three or more ${(crowd.filter(x => x >= 3).length / crowd.length * 100).toFixed(0)}%`);
console.log(`deaths within 5 s of coming back: ${(spawnKills / deaths * 100).toFixed(1)}%; time on foot above street level ${(roofTicks / aliveTicks * 100).toFixed(0)}%, below it (towpath, water) ${(swimTicks / aliveTicks * 100).toFixed(0)}%`);
if (id === 'saltmarsh') { const tc = Object.values(cross).reduce((a, b) => a + b, 0); console.log(`river crossings per player per 10 min: ${f1(tc / (N * seats) * 10 / mins)}; by way: ${Object.entries(cross).map(([k, v]) => `${k} ${(v / tc * 100).toFixed(0)}%`).join(', ')}`); console.log('share of time:', Object.entries(farTicks).map(([k, v]) => `${k} ${(v / aliveTicks * 100).toFixed(1)}%`).join(', ')); }
console.log(`hurt within 3 s of coming back: ${(badSpawns / Math.max(1, lifeCount) * 100).toFixed(1)}% of lives; kills shared among the players (1 is perfectly even): ${(even / N).toFixed(2)}`);
if (map0.power || process.env.PRIZE) console.log(`the power item: taken ${f1(prizeTaken / N)} times a match; deaths within 14 blocks of it ${(nearPrize / deaths * 100).toFixed(0)}%`);
console.log(`time in a vehicle ${(carTicks / aliveTicks * 100).toFixed(0)}%; kills from a vehicle ${(carKills / Math.max(1, kills) * 100).toFixed(0)}%; kills from above street level ${(highKills / Math.max(1, kills) * 100).toFixed(0)}%`);
const share = (o: Record<string, number>) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / t * 100).toFixed(0)}%`).join(', '); };
console.log('deaths by district:', share(killDistrict));
console.log('time by district:  ', share(timeDistrict));
console.log('pickups taken at least once in a match:', Object.entries(usedCat).map(([k, [a, b]]) => `${k} ${a}/${b} (${(a / b * 100).toFixed(0)}%)`).join(', '));
console.log('times taken per match, by kind:', [...used.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f1(v / N)}`).join(', '));
const grid = (g: Float64Array, label: string) => {
  const tot = g.reduce((a, b) => a + b, 0), top = [...g].sort((a, b) => b - a);
  let landCells = 0, empty = 0;
  for (let i = 0; i < g.length; i++) { const cx = (i % GW) * CELL + CELL / 2, cy = Math.floor(i / GW) * CELL + CELL / 2; const t = w.topLevel(Math.min(w.w - 1, cx | 0), Math.min(w.h - 1, cy | 0)); if (w.mat[w.idx(Math.min(w.w - 1, cx | 0), Math.min(w.h - 1, cy | 0), t)] !== Mat.Water) { landCells++; if (g[i] / tot < 0.002) empty++; } }
  console.log(`${label} (each figure is a ${CELL}-block square, in tenths of a percent of the whole; top 5 squares hold ${((top[0] + top[1] + top[2] + top[3] + top[4]) / tot * 100).toFixed(0)}%, ${empty} of ${landCells} land squares hold under 0.2%)`);
  for (let y = 0; y < GH; y++) { let line = '  '; for (let x = 0; x < GW; x++) line += String(Math.round(g[y * GW + x] / tot * 1000)).padStart(4); console.log(line); }
};
console.log(`respawns at a hospital or police station door: ${(bornAtDoor / Math.max(1, born) * 100).toFixed(0)}% (the map has ${doors.length} such doors and ${map0.spawns.length} spawn points)`);
grid(bornGrid, 'where players come back');
grid(killGrid, 'where players die');
grid(timeGrid, 'where players are');

if (process.env.OUT) {
  const cls: number[] = [];
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const t = w.topLevel(x, y), m = w.mat[w.idx(x, y, t)];
    cls.push(m === Mat.Water || t < G - 1 ? 0 : built0.world.bId[w.i2(x, y)] || (t >= G + 1 && m === Mat.Wall) ? 2 + Math.min(7, t - G + 1) : m === Mat.Road ? 1 : m === Mat.Grass || m === Mat.Tree ? 10 : m === Mat.Sand || m === Mat.Dirt ? 11 : m === Mat.Wood ? 12 : m === Mat.Cobble ? 13 : m === Mat.Parking ? 14 : 15);
  }
  const fs = await import('node:fs');
  fs.writeFileSync(process.env.OUT, JSON.stringify({ id, mode, seats, mins, matches: N, w: w.w, h: w.h, cls, spawns: map0.spawns, doors, deaths: deathPts.map(v => +v.toFixed(1)), born: bornPts.map(v => +v.toFixed(1)), fine: [...fine], pickups: [...takenAll.entries()].map(([k, v]) => { const [x, y, z, type] = k.split(',').map(Number); return { x, y, up: z - G, type, name: ptName(type), taken: v / N }; }), zones: w.zones.filter(z => z.type === 'district' || z.type === 'neighbourhood').map(z => ({ type: z.type, name: z.name, x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1 })) }));
  console.log('wrote', process.env.OUT);
}
