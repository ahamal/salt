// Shots and hazards in flight: bullets, rockets, flames, thrown things, water, fire on the ground, mines and oil.
import { MOVER_SHOT, Shape } from './world';
import { DT, MOVE, PK_WATER, Proj, Mine, PK_BULLET, PK_ROCKET, PK_FLAME, PK_GRENADE, PK_MOLOTOV, PK_SHELL } from './defs';
import { CARS } from './data/vehicles';
import { PROPS, PropT, PC_VOLATILE } from './data/props';
import { scarePeds } from './ai/people';
import type { Sim } from './sim';
import { damageCar, explode, hurt, spill } from './damage';
import { pointInCar } from './doors';
import { breakGlass } from './driving';
import { breakProp, nearProps } from './props';

// ---------------------------------------------------------------- projectiles & hazards
const HG = { gx: 0, gy: 0 };
/** Is this point just under the surface of sloping ground (within a stride of it), and not inside a wall? */
function onHill(sim: Sim, x: number, y: number, z: number): boolean {
  const w = sim.world, g = w.surface(x, y, z + 0.6);
  return w.hitSloped() && g <= z + 0.6;
}
export function projHit(sim: Sim, p: Proj): boolean {
  const w = sim.world;
  if (w.solidAt(p.x, p.y, p.z)) {
    if (p.k !== PK_FLAME) breakGlass(sim, Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
    if (p.k === PK_BULLET) sim.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
    return true;
  }
  if (p.k !== PK_FLAME && p.k !== PK_WATER && projProps(sim, p)) return true;
  for (const c of sim.chars) {
    if (c.dead || c.car >= 0 || c.id === p.src) continue;
    if (Math.abs(c.x - p.x) > 0.6 || Math.abs(c.y - p.y) > 0.6) continue;
    if (Math.abs(c.z + 0.45 - p.z) > 0.75) continue;
    const rr = p.k === PK_FLAME ? 0.5 : 0.3;
    if (Math.hypot(c.x - p.x, c.y - p.y) > rr) continue;
    if (p.k === PK_WATER) {
      // knocked off their feet and pushed along, and put out if they were burning: no harm done
      if (p.hit!.includes(c.id)) continue;
      p.hit!.push(c.id);
      const sp = Math.hypot(p.vx, p.vy) || 1;
      c.vx += (p.vx / sp) * 5.5; c.vy += (p.vy / sp) * 5.5;
      c.stunT = Math.max(c.stunT, 0.9); c.burnT = 0;
      c.lastBy = p.by; c.lastByT = sim.time; // someone washed into the water or off a roof is the hose's kill
      continue;
    }
    if (p.k === PK_BULLET && c.rollT > MOVE.rollSecs - MOVE.rollImmune) continue; // dodged
    if (p.k === PK_FLAME) {
      if (p.hit!.includes(c.id)) continue;
      p.hit!.push(c.id);
      hurt(sim, c, p.dmg, p.by, 'fire');
      if (c.invulnT <= 0) { c.burnT = 2.5; c.burnBy = p.by; }
      continue;
    }
    if (p.k === PK_BULLET) {
      hurt(sim, c, p.dmg * falloff(p), p.by, 'shot');
      if (!sim.predicting) { c.vx += p.vx * 0.03; c.vy += p.vy * 0.03; }
      sim.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 1, by: p.by });
    } else hurt(sim, c, p.dmg, p.by, 'rocket');
    return true;
  }
  for (const car of sim.cars) {
    if (car.dead || car.id === p.srcCar) continue;
    if (Math.abs(car.x - p.x) > 2 || Math.abs(car.y - p.y) > 2) continue;
    if (p.z < car.z - 0.2 || p.z > car.z + 1.1) continue;
    if (!pointInCar(sim, car, p.x, p.y, p.k === PK_FLAME || p.k === PK_WATER ? 0.3 : 0.05)) continue;
    if (p.k === PK_WATER) {
      // shoved by the jet, and a car on fire is put out with a sliver of health left
      if (p.hit!.includes(-car.id - 1)) continue;
      p.hit!.push(-car.id - 1);
      const m = CARS[car.type].mass, sp = Math.hypot(p.vx, p.vy) || 1;
      car.vx += (p.vx / sp) * 0.9 / m; car.vy += (p.vy / sp) * 0.9 / m; car.sleeping = false;
      if (car.fireT >= 0) { car.fireT = -1; car.hp = Math.max(car.hp, 6); car.over = 0; }
      if (CARS[car.type].bike) spill(sim, car, 0, p.by);
      continue;
    }
    if (p.k === PK_FLAME) {
      if (p.hit!.includes(car.id)) continue;
      p.hit!.push(car.id);
      damageCar(sim, car, 2.4, p.by);
      continue;
    }
    if (p.k === PK_BULLET) {
      // (armour plate lets only a share of a bullet through)
      damageCar(sim, car, p.dmg * falloff(p) * 0.55 * (CARS[car.type].armor ?? 1), p.by);
      sim.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
    } else damageCar(sim, car, p.dmg * 0.7, p.by);
    return true;
  }
  return false;
}

/** A bullet hits at full strength over the first half of its flight, then softer, down to 65% at the very end of its reach. */
function falloff(p: Proj): number {
  if (!p.max) return 1;
  const f = 1 - p.life / p.max;
  return f < 0.5 ? 1 : 1 - (f - 0.5) * 0.7;
}

export function updateProjs(sim: Sim) {
  const out: Proj[] = [];
  for (const p of sim.projs) if (!stepProj(sim, p)) out.push(p);
  sim.projs = out;
}

/** Carry one shot forward a tick. True when it is spent (it hit something, burst, or ran out). */
export function stepProj(sim: Sim, p: Proj): boolean {
  const w = sim.world;
  {
    p.px = p.x; p.py = p.y; p.pz = p.z;
    p.life -= DT;
    let dead = false;
    if (p.k === PK_GRENADE || p.k === PK_MOLOTOV) {
      if (p.rest && (w.corner || w.sN)) {
        // lying on a slope, it rolls down it
        const gr = w.gradAt(p.x, p.y, p.z + 0.3, HG);
        if (gr > 0.3 && w.hitSloped()) { p.x -= HG.gx / gr * 1.6 * DT; p.y -= HG.gy / gr * 1.6 * DT; p.z = w.surface(p.x, p.y, p.z + 0.3) + 0.05; }
      }
      if (!p.rest) {
        p.vz -= 14 * DT;
        let nx = p.x + p.vx * DT, ny = p.y + p.vy * DT;
        let bumped = false;
        // (rising ground is not a wall: something thrown at a hillside lands on it and bounces up it)
        const hill = (w.corner !== null || w.sN !== null) && onHill(sim, nx, ny, p.z);
        if (!hill) {
          if (w.solidAt(nx, p.y, p.z) || w.edgeBlocks(p.x, p.y, nx, p.y, p.z, MOVER_SHOT)) { p.vx *= -0.45; nx = p.x; bumped = true; }
          if (w.solidAt(nx, ny, p.z) || w.edgeBlocks(nx, p.y, nx, ny, p.z, MOVER_SHOT)) { p.vy *= -0.45; ny = p.y; bumped = true; }
        }
        p.x = nx; p.y = ny;
        p.z += p.vz * DT;
        if (hill) { const gh = w.surface(p.x, p.y, p.z + 0.6); if (p.z < gh + 0.05) { p.z = gh + 0.05; if (p.vz > 0) p.vz = 0; } }
        const g = w.surface(p.x, p.y, p.z + 0.3);
        if (p.z <= g + 0.05 && p.vz < 0) {
          p.z = g + 0.05;
          bumped = true;
          if (Math.abs(p.vz) < 1.5) { p.rest = true; p.vx = 0; p.vy = 0; p.vz = 0; }
          else { p.vz *= -0.42; p.vx *= 0.6; p.vy *= 0.6; }
        }
        if (p.k === PK_MOLOTOV) {
          let hitC = false;
          for (const c of sim.chars) if (!c.dead && c.car < 0 && c.id !== p.src && Math.hypot(c.x - p.x, c.y - p.y) < 0.35 && Math.abs(c.z + 0.4 - p.z) < 0.7) hitC = true;
          if (bumped || hitC) { ignite(sim, p.x, p.y, w.surface(p.x, p.y, p.z + 0.3), p.by); dead = true; }
        }
      }
      if (!dead && p.life <= 0) {
        if (p.k === PK_GRENADE) explode(sim, p.x, p.y, p.z + 0.2, 2.5, p.dmg, p.by, 'grenade');
        else ignite(sim, p.x, p.y, p.z, p.by);
        dead = true;
      }
    } else {
      if (p.k === PK_FLAME) { p.vx *= 0.955; p.vy *= 0.955; p.vz *= 0.955; }
      if (p.k === PK_WATER) {
        // the jet falls to the ground as it goes, and puts out any fire it passes over
        p.vz -= 6 * DT;
        if (sim.fires.length && sim.tick % 3 === 0) sim.fires = sim.fires.filter(f => Math.hypot(f.x - p.x, f.y - p.y) > f.r + 0.4 || Math.abs(f.z - p.z) > 1.2);
      }
      const dist = Math.hypot(p.vx, p.vy) * DT;
      const n = Math.max(1, Math.ceil(dist / 0.22));
      for (let i = 0; i < n && !dead; i++) {
        const ox = p.x, oy = p.y;
        p.x += (p.vx * DT) / n; p.y += (p.vy * DT) / n;
        if (p.k !== PK_SHELL) p.z += (p.vz * DT) / n; // shots aimed up or down
        if (p.k === PK_WATER && p.z < sim.world.surface(p.x, p.y, p.z + 0.6) + 0.1) { dead = true; break; }
        if (w.edgeBlocks(ox, oy, p.x, p.y, p.z, MOVER_SHOT)) { p.x = ox; p.y = oy; dead = true; if (p.k === PK_BULLET) sim.events.push({ t: 'hit', x: ox, y: oy, z: p.z, kind: 0, by: p.by }); }
        else if (projHit(sim, p)) dead = true;
      }
      if (dead && (p.k === PK_ROCKET || p.k === PK_SHELL)) {
        explode(sim, p.x - p.vx * 0.012, p.y - p.vy * 0.012, p.z, p.k === PK_SHELL ? 2.8 : 2.4, p.dmg, p.by, 'rocket', p.srcCar);
      } else if (!dead && p.life <= 0) {
        if (p.k === PK_ROCKET || p.k === PK_SHELL) explode(sim, p.x, p.y, p.z, 2.4, p.dmg, p.by, 'rocket', p.srcCar);
        dead = true;
      }
    }
    return dead;
  }
}

export function ignite(sim: Sim, x: number, y: number, z: number, by: number) {
  if (sim.predicting) return; // a network client rerunning its own movement decides nothing
  sim.fires.push({ x, y, z, r: 1.15, life: 5.5, by });
  sim.events.push({ t: 'boom', x, y, z, r: 1 });
  scarePeds(sim, x, y, 7);
}

export function updateHazards(sim: Sim) {
  // fire patches
  for (const f of sim.fires) {
    f.life -= DT;
    if (sim.tick % 6 !== 0) continue;
    for (const c of sim.chars) {
      if (c.dead || c.car >= 0 || c.invulnT > 0 || (sim.cfg.safe && c.player >= 0 && !sim.players[c.player].bot)) continue;
      if (Math.abs(c.z - f.z) > 0.8 || Math.hypot(c.x - f.x, c.y - f.y) > f.r) continue;
      c.burnT = 2.5; c.burnBy = f.by;
      if (c.player !== f.by) { c.lastBy = f.by; c.lastByT = sim.time; }
    }
    for (const car of sim.cars) {
      if (car.dead || Math.abs(car.z - f.z) > 0.8 || Math.hypot(car.x - f.x, car.y - f.y) > f.r + 0.5) continue;
      damageCar(sim, car, 1.6, f.by);
    }
  }
  sim.fires = sim.fires.filter(f => f.life > 0);
  // mines
  const keep: Mine[] = [];
  for (const m of sim.mines) {
    m.arm -= DT;
    let boom = false;
    if (m.arm <= 0) {
      for (const car of sim.cars) if (!car.dead && Math.abs(car.z - m.z) < 0.8 && pointInCar(sim, car, m.x, m.y, 0.25) && (car.id !== m.srcCar || m.arm < -1.5)) boom = true;
      if (!boom) for (const c of sim.chars) if (!c.dead && c.car < 0 && Math.abs(c.z - m.z) < 0.7 && Math.hypot(c.x - m.x, c.y - m.y) < 0.4) boom = true;
    }
    if (boom) explode(sim, m.x, m.y, m.z + 0.2, 2.3, 130, m.by, 'mine');
    else if (m.arm > -90) keep.push(m);
  }
  sim.mines = keep;
  // oil
  for (const o of sim.oils) {
    o.life -= DT;
    for (const car of sim.cars) {
      if (car.dead || !car.grounded || Math.abs(car.z - o.z) > 0.6) continue;
      if (Math.hypot(car.x - o.x, car.y - o.y) < 1.0 && Math.hypot(car.vx, car.vy) > 2) car.slipT = 1.4;
    }
  }
  sim.oils = sim.oils.filter(o => o.life > 0);
}

/** Shots against props: fuel goes up, crates break, big things are cover. */
export function projProps(sim: Sim, p: Proj): boolean {
  let hit = false;
  nearProps(sim, p.x, p.y, 1, q => {
    if (hit || q.st !== 0) return;
    const qd = PROPS[q.type];
    if (p.z < q.z || p.z > q.z + qd.box[1] + 0.1) return;
    if (Math.hypot(q.x - p.x, q.y - p.y) > qd.r + 0.06) return;
    if (qd.cls === PC_VOLATILE) { breakProp(sim, q, p.by); hit = true; }
    else if (q.type === PropT.Crate) { breakProp(sim, q, p.by); hit = true; }
    else if (q.type === PropT.Dumpster || q.type === PropT.Planter) hit = true; // cover
    if (hit && p.k === PK_BULLET) sim.events.push({ t: 'hit', x: p.x, y: p.y, z: p.z, kind: 0, by: p.by });
  });
  return hit;
}
