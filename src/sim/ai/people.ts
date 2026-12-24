// Pedestrians: walking the pavements, crossing, steering round things, and how each kind takes a fright (docs/archive/CITY_LIFE.md part 1).
import type { Sim } from '../sim';
import { Mat, DIRX, DIRY } from '../world';
import { clamp } from '../rng';
import { DT, Char, KIND_PED, KIND_COP, KIND_PLAYER } from '../defs';
import { CARS } from '../data/vehicles';
import { PROPS, PropT } from '../data/props';
import { PEOPLE } from '../data/people';
import { paramedicAI } from './services';
import { carComing, pedWalkable, koraPoint } from './spawn';
import { clearWalk, newWalk, walkTo } from './walk';

/** An ice-cream van's jingle: pedestrians near who are going about their business walk over to it. */
export function lurePeds(sim: Sim, x: number, y: number, r: number) {
  for (const c of sim.chars) {
    if (c.dead || c.kind !== KIND_PED || !c.ai || c.ai.mode !== 'walk') continue;
    if (Math.abs(c.x - x) > r || Math.abs(c.y - y) > r || Math.abs(c.z - sim.world.ground) > 0.6) continue;
    c.ai.lureT = 2.5; c.ai.lx = x; c.ai.ly = y;
  }
}

/** Back to what they were doing before the fright: their post if they have one, else their walk. */
export function calm(c: Char) {
  const a = c.ai;
  a.turn = 0; a.t = 0;
  if (a.post) { a.mode = 'post'; a.backT = 0; return; }
  a.mode = 'walk'; a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0;
}
export function flee(sim: Sim, c: Char, x: number, y: number, t: number) {
  const a = c.ai;
  a.mode = 'flee'; a.fx = x; a.fy = y; a.t = t;
}
export function fight(c: Char, by: number, t: number) {
  const a = c.ai;
  a.t = Math.max(a.mode === 'fight' ? a.t : 0, t);
  a.mode = 'fight'; a.target = by;
  if (!a.ws) a.ws = newWalk();
}
/** An officer on the beat sees a crime: the culprit is wanted, and this officer is after them. */
export function witness(sim: Sim, c: Char, by: number, x: number, y: number) {
  const a = c.ai, p = sim.players[by];
  if (!p || sim.cfg.copCap <= 0) return;
  if (sim.time >= (a.witT ?? 0)) { a.witT = sim.time + 4; p.heat = Math.max(p.heat + 12, 24); }
  a.target = by; a.alertT = 1.5; a.ax = x; a.ay = y;
}

/**
 * Something frightening happened at (x, y): a shot, a blast, a killing. Everybody within r
 * takes it in their own way (see PEOPLE and docs/archive/CITY_LIFE.md part 1.1). by is the player to
 * blame, when there is one: the one who gets reported, shot back at, or chased by an officer.
 */
export function scarePeds(sim: Sim, x: number, y: number, r: number, by = -1) {
  for (const c of sim.chars) {
    if (c.dead || !c.ai || c.kind === KIND_PLAYER) continue;
    if (Math.abs(c.x - x) > r || Math.abs(c.y - y) > r) continue;
    const a = c.ai;
    if (c.kind === KIND_COP) { if (a.beat && by >= 0 && a.target < 0) witness(sim, c, by, x, y); continue; }
    if (a.mode === 'fight' || a.para) continue;
    const d = Math.hypot(c.x - x, c.y - y), tm = PEOPLE[a.role ?? 0].temper;
    if (tm === 'fight' || tm === 'guard') {
      // the armed: they go for whoever is doing the shooting, if it is close enough to be their business
      if (by >= 0 && d < (tm === 'guard' ? 11 : 7)) fight(c, by, 9);
    } else if (tm === 'cower') {
      if (d < 2.5 && a.mode !== 'cower') flee(sim, c, x, y, sim.rng.range(3, 5));
      else if (a.mode !== 'flee') { a.mode = 'cower'; a.fx = x; a.fy = y; a.t = sim.rng.range(3, 6); }
    } else if (tm === 'gawk') {
      if (d < 4) flee(sim, c, x, y, sim.rng.range(2, 4));
      else if (a.mode !== 'flee') { a.mode = 'gawk'; a.fx = x; a.fy = y; a.t = sim.rng.range(4, 7); }
    } else if (tm === 'help') {
      // medics and the like duck for a moment, then go to whoever is down
      if (a.mode !== 'help') { a.mode = 'cower'; a.fx = x; a.fy = y; a.t = 1.2; }
    } else {
      flee(sim, c, x, y, sim.rng.range(4, 7));
      // the ones who report it: the culprit's heat rises as the call goes in
      if (tm === 'report' && by >= 0 && sim.time >= (a.repT ?? 0)) {
        a.repT = sim.time + 12;
        const p = sim.players[by];
        if (p && p.wanted < 2 && sim.cfg.copCap > 0) p.heat += 6;
      }
    }
  }
  for (const car of sim.cars) {
    if (!car.npc || !car.drive || car.cop) continue;
    if (Math.abs(car.x - x) > r * 0.8 || Math.abs(car.y - y) > r * 0.8) continue;
    car.drive.panicT = 5;
  }
}

// ---------------------------------------------------------------- pedestrians
/** Is this spot clear of street props, with room for a person to stand? */
export function spotClear(sim: Sim, x: number, y: number, z: number): boolean {
  let clear = true;
  sim.nearProps(x, y, 1.3, p => {
    if (!clear || p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - z) > 0.6) return;
    const def = PROPS[p.type];
    const long = def.box[0] > def.box[2] * 1.4, half = long ? (def.box[0] - def.box[2]) / 2 : 0;
    const ax = Math.cos(p.h), ay = Math.sin(p.h);
    const al = clamp((x - p.x) * ax + (y - p.y) * ay, -half, half);
    if (Math.hypot(x - p.x - ax * al, y - p.y - ay * al) < (long ? def.box[2] / 2 : def.r) + 0.32) clear = false;
  });
  // nor under a car that is standing there
  if (clear) for (const car of sim.cars) {
    if (car.dead || Math.abs(car.x - x) > 2.5 || Math.abs(car.y - y) > 2.5 || Math.abs(car.z - z) > 0.7 || Math.hypot(car.vx, car.vy) > 1.5) continue;
    const def = CARS[car.type], cf = Math.cos(car.h), sf = Math.sin(car.h);
    const lx = (x - car.x) * cf + (y - car.y) * sf, ly = -(x - car.x) * sf + (y - car.y) * cf;
    if (Math.abs(lx) < def.len / 2 + 0.3 && Math.abs(ly) < def.wid / 2 + 0.3) { clear = false; break; }
  }
  return clear;
}
/** Places within a pavement cell a pedestrian might aim for, as offsets from its centre, most central first. */
export const SPOTS = [[0, 0], [0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28], [0.28, 0.28], [-0.28, 0.28], [0.28, -0.28], [-0.28, -0.28]];

/**
 * Look a stride or so ahead along the way a pedestrian means to walk, and if a street
 * prop or a standing car is in the way, bend the heading to pass beside it. This is what
 * keeps people from walking into a planter and pushing at it: they see it coming.
 * Returns the heading to use, as a unit vector in out.
 */
export const AVOID = { x: 0, y: 0 };
export function steerAround(sim: Sim, c: Char, dx: number, dy: number, keepToPavement: boolean, out: { x: number; y: number }) {
  out.x = dx; out.y = dy;
  const LOOK = 1.15;
  // the nearest thing ahead: how far along our line it is, and how far to the side
  let bestAhead = 9, bestLat = 0, bestR = 0, bestX = 0, bestY = 0;
  const consider = (ox: number, oy: number, r: number) => {
    const rx = ox - c.x, ry = oy - c.y;
    const ahead = rx * dx + ry * dy, lat = -rx * dy + ry * dx;
    const R = r + 0.34; // our own half-width plus a little air
    if (ahead < -0.15 || ahead > LOOK + r || Math.abs(lat) >= R) return;
    if (ahead < bestAhead) { bestAhead = ahead; bestLat = lat; bestR = R; bestX = ox; bestY = oy; }
  };
  sim.nearProps(c.x, c.y, 1.6, p => {
    if (p.st !== 0 || p.type === PropT.Cone || Math.abs(p.z - c.z) > 0.6) return;
    const def = PROPS[p.type];
    if (def.box[0] > def.box[2] * 1.4) {
      // a long thing (bench, dumpster): the part of it nearest to us
      const half = (def.box[0] - def.box[2]) / 2, ax = Math.cos(p.h), ay = Math.sin(p.h);
      const al = clamp((c.x - p.x) * ax + (c.y - p.y) * ay, -half, half);
      consider(p.x + ax * al, p.y + ay * al, def.box[2] / 2);
      // and its two ends, so we aim to clear the whole of it
      consider(p.x + ax * half, p.y + ay * half, def.box[2] / 2); consider(p.x - ax * half, p.y - ay * half, def.box[2] / 2);
    } else consider(p.x, p.y, def.r);
  });
  for (const car of sim.cars) {
    if (car.dead || Math.abs(car.x - c.x) > 3 || Math.abs(car.y - c.y) > 3 || Math.abs(car.z - c.z) > 0.7) continue;
    if (Math.hypot(car.vx, car.vy) > 1.5) continue; // moving traffic is the crossing logic's business
    const def = CARS[car.type], cf = Math.cos(car.h), sf = Math.sin(car.h);
    const hl = def.len / 2, hw = def.wid / 2;
    // the nearest point of its body, and the two corners at the end nearer to us
    const lx = (c.x - car.x) * cf + (c.y - car.y) * sf, ly = -(c.x - car.x) * sf + (c.y - car.y) * cf;
    const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw);
    consider(car.x + cf * qx - sf * qy, car.y + sf * qx + cf * qy, 0.05);
    const ex = lx >= 0 ? hl : -hl;
    consider(car.x + cf * ex - sf * hw, car.y + sf * ex + cf * hw, 0.05); consider(car.x + cf * ex + sf * hw, car.y + sf * ex - cf * hw, 0.05);
  }
  const a = c.ai;
  if (a.avT > 0) a.avT -= DT;
  if (bestAhead > 8) return;
  // pass on the side it is not on; dead ahead, keep whichever side we last chose, else one fixed per person
  const px = -dy, py = dx; // our left
  let side = a.avT > 0 && a.av ? a.av : Math.abs(bestLat) > 0.06 ? (bestLat > 0 ? -1 : 1) : (c.id & 1 ? 1 : -1);
  if (keepToPavement) {
    // do not step off the kerb to get round it, if the other side stays on the pavement
    // (judged at the spot we would actually pass through: just clear of the thing, on that side of it)
    const ok = (sd: number) => pedWalkable(sim, Math.floor(bestX + px * sd * bestR), Math.floor(bestY + py * sd * bestR));
    if (!ok(side)) { if (ok(-side)) side = -side; else return; }
  }
  a.av = side; a.avT = 0.8;
  // steer harder the nearer it is and the more squarely it blocks us
  const need = (bestR - Math.abs(bestLat) * (Math.sign(bestLat) === -side ? 1 : -1)) / bestR;
  const k = clamp(need, 0.25, 1.6) * clamp(1.5 - bestAhead / LOOK, 0.5, 1.5);
  const nx = dx + px * side * k, ny = dy + py * side * k, nl = Math.hypot(nx, ny) || 1;
  out.x = nx / nl; out.y = ny / nl;
}

export function pedAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  if (c.car >= 0) return;
  if (c.burnT > 0) {
    if (sim.tick % 20 === c.id % 20) a.bh = sim.rng.range(-Math.PI, Math.PI);
    c.speed = 2.6;
    inp.mx = Math.cos(a.bh ?? 0); inp.my = Math.sin(a.bh ?? 0);
    return;
  }
  inp.fire = false; inp.face = null; inp.tz = null;
  if (a.para) { paramedicAI(sim, c); return; }
  if (a.mode === 'fight') { fightAI(sim, c); return; }
  if (a.mode === 'help') { helpAI(sim, c); return; }
  if (a.mode === 'cower') {
    // down on the spot, head in hands, until it has been quiet for a while
    a.t -= DT; inp.mx = 0; inp.my = 0;
    if (a.t <= 0) calm(c);
    return;
  }
  if (a.mode === 'gawk') {
    // stand off at a few paces and watch: back away if it comes close
    a.t -= DT;
    const gx = a.fx - c.x, gy = a.fy - c.y, gd = Math.hypot(gx, gy) || 1;
    inp.face = Math.atan2(gy, gx);
    c.speed = 1.8;
    if (gd < 5.5) { steerAround(sim, c, -gx / gd, -gy / gd, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
    if (a.t <= 0) calm(c);
    return;
  }
  if (a.mode === 'flee') {
    a.t -= DT;
    c.speed = 2.4;
    let ang = Math.atan2(c.y - a.fy, c.x - a.fx) + (a.turn ?? 0);
    if (Math.hypot(c.vx, c.vy) < 0.5 && sim.tick % 15 === c.id % 15) a.turn = (a.turn ?? 0) + (sim.rng.chance(0.5) ? 1.1 : -1.1);
    // do not run into water
    const nx = c.x + Math.cos(ang) * 0.7, ny = c.y + Math.sin(ang) * 0.7;
    if (sim.world.matAt(nx, ny, c.z) === Mat.Water) { a.turn = (a.turn ?? 0) + 1.2; ang += 1.2; }
    // nor off the pavement into the path of a moving car: turn along the kerb instead
    else if (pedWalkable(sim, Math.floor(c.x), Math.floor(c.y)) && !pedWalkable(sim, Math.floor(nx), Math.floor(ny)) && carComing(sim, nx, ny, c.z, 7)) { a.turn = (a.turn ?? 0) + (c.id & 1 ? 1.3 : -1.3); ang += c.id & 1 ? 1.3 : -1.3; }
    steerAround(sim, c, Math.cos(ang), Math.sin(ang), false, AVOID);
    inp.mx = AVOID.x; inp.my = AVOID.y;
    if (a.t <= 0) calm(c);
    return;
  }
  c.speed = 0.9 * (a.pace ?? 1);
  if (a.mode === 'post') { postAI(sim, c); return; }
  // called over by a jingle: walk to it and stand about a couple of paces off
  if (a.lureT > 0) {
    a.lureT -= DT;
    const lx = a.lx - c.x, ly = a.ly - c.y, ld = Math.hypot(lx, ly);
    if (ld > 2.2) { steerAround(sim, c, lx / ld, ly / ld, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
    if (a.lureT <= 0) { a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    return;
  }
  // one of a pair: keep at the other's shoulder for as long as they are just walking
  if (a.follow != null) {
    const L = sim.charMap.get(a.follow);
    if (!L || L.dead || !L.ai || L.ai.mode !== 'walk' || Math.hypot(L.x - c.x, L.y - c.y) > 7) { a.dir = L && L.ai ? L.ai.dir ?? a.dir : a.dir; a.follow = null; a.tx = Math.floor(c.x) + 0.5; a.ty = Math.floor(c.y) + 0.5; a.cross = 0; }
    else {
      const side = c.id & 1 ? 1 : -1, lh = Math.atan2(L.vy, L.vx), mv = Math.hypot(L.vx, L.vy) > 0.2;
      const gx = mv ? L.x - Math.cos(lh) * 0.3 - Math.sin(lh) * 0.42 * side : c.x, gy = mv ? L.y - Math.sin(lh) * 0.3 + Math.cos(lh) * 0.42 * side : c.y;
      const fx = gx - c.x, fy = gy - c.y, fd = Math.hypot(fx, fy);
      if (fd > 1) c.speed *= 1.5;
      if (fd > 0.2) { steerAround(sim, c, fx / fd, fy / fd, false, AVOID); inp.mx = AVOID.x; inp.my = AVOID.y; } else { inp.mx = 0; inp.my = 0; }
      return;
    }
  }
  const dx = a.tx - c.x, dy = a.ty - c.y;
  const d = Math.hypot(dx, dy);
  // Move on to the next pavement cell on arriving, on standing still too long, or after
  // three seconds of trying: a lamp post or planter may be sitting right where we were headed,
  // and circling it for ever is how pedestrians used to get stuck.
  a.tt = (a.tt ?? 0) + DT;
  if (d < 0.25 || a.tt > 3 || (a.stall = (a.stall ?? 0) + (Math.hypot(c.vx, c.vy) < 0.2 ? DT : -a.stall)) > 1.5) {
    a.stall = 0; a.tt = 0;
    const cx = Math.floor(c.x), cy = Math.floor(c.y);
    if (a.cross > 0) a.cross--;
    // a neighbouring cell is open if it is pavement and no rail, fence or wall stands on the line between
    const tryDir = (dir: number) => pedWalkable(sim, cx + DIRX[dir], cy + DIRY[dir]) && !sim.world.edgeBlocks(cx + 0.5, cy + 0.5, cx + DIRX[dir] + 0.5, cy + DIRY[dir] + 0.5, c.z, 0);
    let dir = a.dir;
    if (a.cross > 0) { /* keep going straight across the road */ }
    else if (!tryDir(dir) || sim.rng.chance(0.06)) {
      const opts: number[] = [];
      for (const k of [(dir + 1) & 3, (dir + 3) & 3]) if (tryDir(k)) opts.push(k);
      // sometimes cross a road if there is pavement on the far side
      let crossed = false;
      if (!tryDir(dir) && sim.rng.chance(0.35)) {
        for (let k = 1; k <= 6; k++) {
          const xx = cx + DIRX[dir] * k, yy = cy + DIRY[dir] * k;
          if (!sim.world.inb(xx, yy)) break;
          if (pedWalkable(sim, xx, yy)) { if (k > 1 && !carComing(sim, cx + 0.5 + DIRX[dir] * k * 0.5, cy + 0.5 + DIRY[dir] * k * 0.5, c.z, 6 + k)) { a.cross = k; crossed = true; } break; }
          if (sim.world.mat[sim.world.idx(xx, yy, sim.world.ground - 1)] !== Mat.Road || sim.world.shape[sim.world.idx(xx, yy, sim.world.ground)]) break;
        }
      }
      if (!crossed) {
        if (opts.length) dir = sim.rng.pick(opts);
        else if (tryDir((dir + 2) & 3)) dir = (dir + 2) & 3;
        else { inp.mx = 0; inp.my = 0; return; }
      }
    }
    a.dir = dir;
    const px = dir === 0 || dir === 2 ? a.off : 0, py = dir === 1 || dir === 3 ? a.off : 0;
    a.tx = cx + DIRX[dir] + 0.5 + px; a.ty = cy + DIRY[dir] + 0.5 + py;
    // If a planter, bench or lamp post is standing where we were about to aim, aim for a clear
    // part of that cell instead. If the cell has none, it is blocked: turn and try another way.
    if (!spotClear(sim, a.tx, a.ty, c.z)) {
      let found = false;
      for (const sp of SPOTS) {
        const tx = cx + DIRX[dir] + 0.5 + sp[0], ty = cy + DIRY[dir] + 0.5 + sp[1];
        if (spotClear(sim, tx, ty, c.z)) { a.tx = tx; a.ty = ty; found = true; break; }
      }
      if (!found) { a.dir = (dir + (sim.rng.chance(0.5) ? 1 : 3)) & 3; a.tx = cx + 0.5; a.ty = cy + 0.5; }
    }
    return;
  }
  // head for the next cell, bending round anything standing in the way
  // (not on the last half-step: there we just arrive)
  // (looked afresh every third tick, staggered between people; a heading barely changes in between)
  if (d <= 0.45) { inp.mx = dx / d; inp.my = dy / d; a.sx = undefined; }
  else if (a.sx === undefined || (sim.tick + c.id) % 3 === 0) {
    steerAround(sim, c, dx / d, dy / d, !(a.cross > 0), AVOID);
    inp.mx = a.sx = AVOID.x; inp.my = a.sy = AVOID.y;
  } else { inp.mx = a.sx; inp.my = a.sy; }
}

/** Somebody with a spot of their own: stand or sit there, shift about a little, walk back when moved off it. */
export function postAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  if (a.kora) {
    // walking round a stupa, keeping it on the right hand: clockwise seen from above
    const P = a.kora as Record<string, number>;
    const [tx, ty] = koraPoint(P, Math.atan2(c.y - P.cy, c.x - P.cx) + 0.28);
    const dd = Math.hypot(tx - c.x, ty - c.y) || 1;
    inp.mx = (tx - c.x) / dd; inp.my = (ty - c.y) / dd; inp.face = null;
    // (wherever they have got to is where they come back to after a fright)
    a.hx = a.ox = c.x; a.hy = a.oy = c.y;
    return;
  }
  const d = Math.hypot(a.hx - c.x, a.hy - c.y);
  // those who help: look now and then for somebody lying near who could be brought round
  if (PEOPLE[a.role ?? 0].temper === 'help' && (sim.tick + c.id) % 30 === 0) {
    const o = findBody(sim, c.x, c.y, 11);
    if (o) { o.ai.claim = c.id; a.mode = 'help'; a.pt = o.id; a.t = 0; if (!a.ws) a.ws = newWalk(); return; }
  }
  if (d > (a.back ? 0.2 : 0.6)) {
    a.back = true;
    a.backT = (a.backT ?? 0) + DT;
    // cannot get back to it: this is the spot now
    if (a.backT > 12) { a.hx = c.x; a.hy = c.y; a.backT = 0; a.sit = false; a.towel = 0; }
    if (!a.ws) a.ws = newWalk();
    walkTo(sim, c, a.ws, a.hx, a.hy, c.z);
    return;
  }
  a.back = false; a.backT = 0;
  inp.mx = 0; inp.my = 0; inp.face = a.face;
  // the ones standing shift their feet: a few steps to another spot near where they were put
  const every = a.roam > 2 ? 150 : 420;
  if (!a.sit && (sim.tick + c.id * 37) % every === 0 && sim.rng.chance(0.6)) {
    const x = a.ox + sim.rng.range(-a.roam, a.roam), y = a.oy + sim.rng.range(-a.roam, a.roam);
    if (Math.abs(sim.world.surface(x, y, c.z + 0.6) - c.z) < 0.05 && sim.canStand(x, y, c.z) && sim.spotClear(x, y, c.z, c, 0.45) && sim.world.matAt(x, y, c.z) !== Mat.Road && clearWalk(sim, c.x, c.y, c.z, x, y)) {
      a.hx = x; a.hy = y; a.face = Math.atan2(a.oy - y, a.ox - x) + sim.rng.range(-0.8, 0.8);
    }
  }
}

/** A pedestrian lying dead near here who could still be brought round, and whom nobody is yet seeing to. */
export function findBody(sim: Sim, x: number, y: number, r: number): Char | null {
  let best: Char | null = null, bd = r;
  for (const o of sim.chars) {
    if (!o.dead || o.kind !== KIND_PED || !o.ai || o.ai.gone || o.deadT > 14 || o.deadT < 0.8 || o.ai.noRevive) continue;
    if (o.ai.claim != null) { const h = sim.charMap.get(o.ai.claim); if (h && !h.dead && (h.ai.pt === o.id)) continue; }
    const d = Math.hypot(o.x - x, o.y - y);
    if (d < bd && Math.abs(o.z - sim.world.ground) < 0.6 && sim.world.matAt(o.x, o.y, o.z) !== Mat.Water) { bd = d; best = o; }
  }
  return best;
}

/** Going to somebody who is down, kneeling by them, and bringing them round. */
export function helpAI(sim: Sim, c: Char): boolean {
  const a = c.ai, inp = c.input;
  const o = sim.charMap.get(a.pt);
  if (!o || !o.dead || o.deadT > 19) { a.pt = -1; a.kneel = false; if (!a.para) calm(c); return false; }
  const d = Math.hypot(o.x - c.x, o.y - c.y);
  c.speed = 2.5;
  if (d > 0.75) { a.kneel = false; a.t = 0; walkTo(sim, c, a.ws, o.x, o.y, o.z); a.ht = (a.ht ?? 0) + DT; if (a.ht > 14) { o.ai.noRevive = true; a.ht = 0; } return true; }
  inp.mx = 0; inp.my = 0; inp.face = Math.atan2(o.y - c.y, o.x - c.x);
  a.kneel = true; a.t += DT; a.ht = 0;
  if (a.t > 2.2) { sim.revive(o); a.pt = -1; a.kneel = false; a.t = 0; if (!a.para) calm(c); return false; }
  return true;
}

/** The armed ones (toughs, guards) once roused: close to pistol range of the player who started it and shoot. */
export function fightAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input;
  a.t -= DT;
  const tp = sim.players[a.target], tc = tp ? sim.playerChar(tp) : null;
  const d = tc ? Math.hypot(tc.x - c.x, tc.y - c.y) : 99;
  if (!tc || tc.dead || tc.arrestT > 0 || a.t <= 0 || d > 17 || (a.post && Math.hypot(a.ox - c.x, a.oy - c.y) > 14)) { a.target = -1; calm(c); return; }
  c.speed = 2.3;
  inp.mx = 0; inp.my = 0;
  const see = Math.abs(tc.z - c.z) < 2.5 && sim.sees(c.x, c.y, c.z, tc.x, tc.y, tc.z);
  if (see && d < 9) {
    a.t = Math.max(a.t, 4);
    if (sim.tick % 20 === c.id % 20) a.err = sim.rng.range(-0.2, 0.2);
    inp.face = Math.atan2(tc.y - c.y, tc.x - c.x) + (a.err ?? 0);
    inp.tz = tc.z + 0.45; inp.td = d; // up or down at somebody on steps or a roof
    inp.fire = (sim.tick + c.id * 7) % 48 < 3;
    if (d > 5.5 && !a.post) walkTo(sim, c, a.ws, tc.x, tc.y, tc.z);
    else if (d < 2.6) { inp.mx = -(tc.x - c.x) / d * 0.7; inp.my = -(tc.y - c.y) / d * 0.7; }
  } else if (!a.post || Math.hypot(a.ox - tc.x, a.oy - tc.y) < 10) walkTo(sim, c, a.ws, tc.x, tc.y, tc.z);
}

/** Hurt by somebody: the armed turn on them, the rest run. */
export function pedHurt(sim: Sim, c: Char, by: number) {
  const a = c.ai;
  if (!a) return;
  if (c.kind === KIND_COP) { if (a.beat && by >= 0) witness(sim, c, by, c.x, c.y); return; }
  if (a.para) return;
  if (PEOPLE[a.role ?? 0].armed && by >= 0) { fight(c, by, 12); return; }
  if (a.mode !== 'flee') flee(sim, c, c.x - Math.cos(c.h), c.y - Math.sin(c.h), 6);
}

/** An officer with nobody to chase walks a beat round the station. */
export function beatAI(sim: Sim, c: Char) {
  const a = c.ai, inp = c.input, G = sim.world.ground;
  if (sim.nearestAnchorDist(c.x, c.y) > 50 + (sim.cfg.viewRange - 19)) { a.gone = true; sim.removeChar(c); return; }
  c.speed = 0.9;
  if (a.alertT > 0) { a.alertT -= DT; inp.face = Math.atan2(a.ay - c.y, a.ax - c.x); return; }
  const d = Math.hypot(a.wx - c.x, a.wy - c.y);
  // a pause at each end of a stretch, then off to another spot within a street or so of the station
  if (d < 0.4) { if (a.pause == null) a.pause = sim.rng.range(1, 3.5); a.pause -= DT; if (a.pause > 0) return; }
  else if ((a.wt += DT) < 12) { walkTo(sim, c, a.walk, a.wx, a.wy, G); return; }
  a.pause = null; a.wt = 0;
  for (let tries = 0; tries < 5; tries++) {
    const x = Math.floor(a.hx + sim.rng.range(-8, 8)) + 0.5, y = Math.floor(a.hy + sim.rng.range(-8, 8)) + 0.5;
    if (!pedWalkable(sim, Math.floor(x), Math.floor(y)) || !sim.spotClear(x, y, G)) continue;
    a.wx = x; a.wy = y;
    return;
  }
}
