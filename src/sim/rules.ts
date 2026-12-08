// Match rules: pickups, the wanted level, scores and how a match ends.
import { DT, Char, Pickup, Player, KIND_COP } from './defs';
import { Wp, WP_COUNT, WDEF, PT } from './data/weapons';
import type { Sim } from './sim';
import { WANTED_AT } from './tuning';


export function setIt(sim: Sim, idx: number) {
  sim.it = idx;
  const p = sim.players[idx];
  if (!p) return;
  const c = sim.playerChar(p);
  if (c) { for (let i = 1; i < WP_COUNT; i++) c.ammo[i] = 0; c.wp = Wp.Pistol; }
  sim.events.push({ t: 'msg', text: `${p.name} is IT`, player: -1 });
}

// ---------------------------------------------------------------- pickups
export function updatePickups(sim: Sim) {
  if (sim.tick % 3 !== 0) return;
  let anyGone = false;
  for (const pk of sim.pickups) {
    if (!pk.active) {
      if (!pk.temp && sim.time >= pk.at) pk.active = true;
      continue;
    }
    if (pk.temp && sim.time >= pk.at) { pk.active = false; anyGone = true; continue; }
    const carOnly = pk.type >= PT.CarMG;
    for (const p of sim.players) {
      const c = sim.playerChar(p);
      if (!c) continue;
      if (sim.cfg.mode === 'tag' && p.idx === sim.it) continue;
      const inCar = c.car >= 0;
      if (carOnly !== inCar) continue;
      if (Math.abs(c.z - pk.z) > 0.8 || Math.hypot(c.x - pk.x, c.y - pk.y) > (inCar ? 1.0 : 0.6)) continue;
      if (!collect(sim, p, c, pk)) continue;
      pk.active = false;
      if (pk.temp) anyGone = true;
      else pk.at = sim.time + (pk.type < WP_COUNT ? 20 : pk.type <= PT.Armor ? 25 : pk.type <= PT.Double ? 50 : 30);
      sim.events.push({ t: 'pickup', x: pk.x, y: pk.y, z: pk.z, pt: pk.type, player: p.idx });
      break;
    }
  }
  if (anyGone) sim.pickups = sim.pickups.filter(pk => !(pk.temp && !pk.active));
}

export function collect(sim: Sim, p: Player, c: Char, pk: Pickup): boolean {
  if (sim.predicting) return false; // a network client rerunning its own movement decides nothing
  const t = pk.type;
  if (t < WP_COUNT) {
    const d = WDEF[t];
    if (c.ammo[t] >= d.max) return false;
    const had = c.ammo[t] > 0;
    c.ammo[t] = Math.min(d.max, c.ammo[t] + (pk.temp ? pk.amount : d.pickup));
    if (!had) c.wp = t;
    return true;
  }
  switch (t) {
    case PT.Health: if (c.hp >= 100) return false; c.hp = 100; c.burnT = 0; return true;
    case PT.Armor: if (c.armor >= 100) return false; c.armor = 100; return true;
    case PT.Invuln: c.invulnT = 12; c.burnT = 0; return true;
    case PT.Invis: c.invisT = 20; return true;
    case PT.Double: c.ddT = 20; return true;
  }
  const car = sim.charCar(c);
  if (!car) return false;
  if (t === PT.CarMG) { car.mg = Math.min(400, car.mg + 150); car.cwp = 0; }
  else if (t === PT.CarMines) { car.mines = Math.min(10, car.mines + 5); if (car.mg <= 0) car.cwp = 1; }
  else { car.oil = Math.min(10, car.oil + 5); if (car.mg <= 0 && car.mines <= 0) car.cwp = 2; }
  return true;
}

// ---------------------------------------------------------------- wanted level
export function updateWanted(sim: Sim) {
  if (sim.tick % 10 !== 0) return;
  const cap = sim.cfg.copCap;
  for (const p of sim.players) {
    const c = sim.playerChar(p);
    if (!c || cap <= 0) { p.heat = 0; p.wanted = 0; continue; }
    if (c.arrestT > 0) continue; // nothing changes while they are held
    p.heat = Math.min(p.heat, WANTED_AT[cap - 1] + 45);
    let near = false;
    for (const o of sim.chars) if (o.kind === KIND_COP && !o.dead && Math.hypot(o.x - c.x, o.y - c.y) < 10) { near = true; break; }
    if (!near) for (const car of sim.cars) if (car.cop && !car.dead && Math.hypot(car.x - c.x, car.y - c.y) < 10) { near = true; break; }
    // Hiding only works at one star. Above that the heat cannot fall below the current
    // star's threshold: the only way down is to wreck the cars that are chasing you.
    const floor = p.wanted >= 2 ? WANTED_AT[p.wanted - 1] : 0;
    if (!near) p.heat = Math.max(floor, p.heat - 3.2 * DT * 10);
    // a star shed by wrecking is on probation: any new crime brings it straight back
    if (p.probT > 0) {
      p.probT -= DT * 10;
      if (p.heat > p.probHeat + 1 && p.wanted < cap) {
        p.wanted++; p.wrecks = 0; p.probT = 0;
        p.heat = Math.max(p.heat, WANTED_AT[p.wanted - 1] + 5);
        sim.events.push({ t: 'msg', text: 'STAR RESTORED', player: p.idx });
      } else p.probHeat = Math.min(p.probHeat, p.heat);
    }
    let wl = 0;
    for (let i = 0; i < cap; i++) if (p.heat >= WANTED_AT[i]) wl = i + 1;
    // dropping a level needs heat to fall clearly below the threshold
    if (wl < p.wanted && (p.wanted >= 2 || p.heat > WANTED_AT[p.wanted - 1] - 12)) wl = p.wanted;
    if (wl !== p.wanted) p.wrecks = 0;
    p.wanted = wl;
  }
}

// ---------------------------------------------------------------- match rules
export function score(sim: Sim, p: Player): number {
  return sim.cfg.mode === 'dm' || sim.cfg.mode === 'tdm' ? p.frags : sim.cfg.mode === 'points' ? p.points : p.tagT;
}

export function limit(sim: Sim): number {
  return sim.cfg.mode === 'dm' || sim.cfg.mode === 'tdm' ? sim.cfg.fragLimit : sim.cfg.mode === 'points' ? sim.cfg.pointLimit : sim.cfg.tagLimit;
}

export function updateMatch(sim: Sim) {
  if (sim.over) return;
  for (const p of sim.players) {
    if (p.streakT > 0) { p.streakT -= DT; if (p.streakT <= 0) p.streak = 0; }
  }
  if (sim.cfg.mode === 'tag' && sim.it >= 0) {
    const p = sim.players[sim.it];
    if (sim.playerChar(p)) p.tagT += DT;
  }
  if (sim.cfg.mode === 'tdm') {
    // a team's score is its members' frags together; the winner named is the best of the winning team
    const a = sim.teamScore(0), b = sim.teamScore(1);
    if (Math.max(a, b) >= limit(sim) || sim.time >= sim.cfg.timeLimit) {
      const team = a >= b ? 0 : 1;
      let top: Player | null = null;
      for (const p of sim.players) if (p.team === team && (!top || p.frags > top.frags)) top = p;
      sim.over = true; sim.winTeam = team; sim.winner = top ? top.idx : 0;
      sim.events.push({ t: 'over', winner: sim.winner });
    }
    return;
  }
  let best: Player | null = null;
  for (const p of sim.players) if (!best || score(sim, p) > score(sim, best)) best = p;
  if (!best) return;
  if (score(sim, best) >= limit(sim) || sim.time >= sim.cfg.timeLimit) {
    sim.over = true;
    sim.winner = best.idx;
    sim.events.push({ t: 'over', winner: best.idx });
  }
}
