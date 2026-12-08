// What stands in the way of the player's own body while the client moves it ahead of the
// server: other people and vehicles, as the client last drew them. On the server two bodies
// that meet are both moved; here only the player's own is, by the share it would have taken.
// (Mirrors collideChars in sim/onfoot.ts and collideCarChars in sim/driving.ts.)
import type { Sim } from '../sim/sim';
import { Car, Char, KIND_COP, KIND_PLAYER } from '../sim/defs';
import { CARS } from '../sim/data/vehicles';
import { CHAR_R, CORNER, ROOF_BASE, ROOF_STEP } from '../sim/tuning';
import { canMove, slideRound } from '../sim/onfoot';

const mass = (c: Char) => (c.kind === KIND_PLAYER ? 3 : c.kind === KIND_COP ? 2 : 1);
const solid = (c: Char) => !c.dead && c.car < 0 && c.rollT <= 0 && c.climb === 0 && c.door !== 4;

export function predictContacts(sim: Sim, c: Char) {
  if (!solid(c)) return;
  const R = CHAR_R * 2;
  const n = sim.charsNear(c.x, c.y, 1.2, sim.nearC);
  for (let j = 0; j < n; j++) {
    const b = sim.nearC[j];
    if (b === c || !solid(b) || Math.abs(b.z - c.z) > 0.7) continue;
    const ex = b.x - c.x, ey = b.y - c.y, d = Math.hypot(ex, ey);
    if (d >= R) continue;
    const lo = c.id < b.id ? c : b;
    let nx = d > 1e-4 ? ex / d : Math.cos(lo.id * 2.4) * (lo === c ? 1 : -1), ny = d > 1e-4 ? ey / d : Math.sin(lo.id * 2.4) * (lo === c ? 1 : -1);
    const share = (R - d) * mass(b) / (mass(c) + mass(b));
    if (canMove(sim, c, c.x - nx * share, c.y - ny * share)) { c.x -= nx * share; c.y -= ny * share; }
    slideRound(sim, c, -nx, -ny, 1);
  }
  const m = sim.carsNear(c.x, c.y, 5, sim.nearV);
  for (let q = 0; q < m; q++) {
    const car: Car = sim.nearV[q];
    if (car.dead || car.sinkT > 0 || (c.door === 4 && c.doorCar === car.id)) continue;
    const def = CARS[car.type], reach = def.len / 2 + 0.5;
    if (Math.abs(c.x - car.x) > reach || Math.abs(c.y - car.y) > reach) continue;
    if (c.z >= car.z + ROOF_BASE + def.hgt - ROOF_STEP || car.z - c.z > 0.7) continue;
    const cf = Math.cos(car.h), sf = Math.sin(car.h);
    const lx = (c.x - car.x) * cf + (c.y - car.y) * sf, ly = -(c.x - car.x) * sf + (c.y - car.y) * cf;
    const hl = def.len / 2 - CORNER, hw = def.wid / 2 - CORNER, rr = CHAR_R + CORNER;
    const qx = Math.max(-hl, Math.min(hl, lx)), qy = Math.max(-hw, Math.min(hw, ly));
    let ex = lx - qx, ey = ly - qy, pen: number;
    const d = Math.hypot(ex, ey);
    if (d > 1e-6) { if (d >= rr) continue; ex /= d; ey /= d; pen = rr - d; }
    else { const px = hl - Math.abs(lx), py = hw - Math.abs(ly); if (px < py) { ex = lx >= 0 ? 1 : -1; ey = 0; pen = px + rr; } else { ex = 0; ey = ly >= 0 ? 1 : -1; pen = py + rr; } }
    const nx = ex * cf - ey * sf, ny = ex * sf + ey * cf;
    // Only a car standing still is trusted to be where it is drawn. One on the move is drawn
    // a moment in the past: pushing the body out of where it was would throw it somewhere the
    // server never put it. What a moving car does to somebody is for the server to say.
    if (Math.hypot(car.vx, car.vy) > 0.6) continue;
    // (and never more than a stride at a time: if the body is deep inside, it is eased out)
    pen = Math.min(pen, 0.12);
    const px = c.x + nx * pen, py = c.y + ny * pen;
    if (canMove(sim, c, px, py)) { c.x = px; c.y = py; }
    slideRound(sim, c, nx, ny);
  }
}
