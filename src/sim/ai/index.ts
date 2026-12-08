// The city AI, one tick at a time: spawning, police and services, then every vehicle and person not driven by a player.
import type { Sim } from '../sim';
import { KIND_PED, KIND_COP } from '../defs';
import { CARS } from '../data/vehicles';
import { driveStep } from './drive';
import { pedAI } from './people';
import { copAI, copCarAI, copManager } from './police';
import { dispatch, svcCarAI } from './services';
import { populate } from './spawn';

// ---------------------------------------------------------------- main AI step
export function aiStep(sim: Sim) {
  if (sim.tick % 20 === 0 && !sim.cfg.quiet) populate(sim);
  if (sim.tick % 30 === 7 && sim.cfg.copCap > 0) copManager(sim);
  if (sim.tick % 40 === 11) dispatch(sim);
  for (const car of sim.cars) {
    if (car.dead || !car.npc || !car.drive || car.sinkT > 0) continue;
    if (car.cop) copCarAI(sim, car);
    else if (car.svc) svcCarAI(sim, car);
    else {
      const def = CARS[car.type];
      if (car.hp < def.hp * 0.3 || car.fireT >= 0 || car.drive.fails > 5) {
        // driver bails out of a wrecked car, or gives up on one that is hopelessly stuck
        car.npc = false; car.drive = null;
        const ped = sim.addChar(KIND_PED, car.x, car.y, car.z);
        sim.placeBeside(ped, car);
        ped.color = 0x9aa5b1; ped.speed = 2.4;
        ped.ai = { mode: 'flee', fx: car.x, fy: car.y, t: 6, dir: 0, off: 0, tx: car.x, ty: car.y, cross: 0 };
        continue;
      }
      driveStep(sim, car, car.drive, car.drive.panicT > 0 ? def.max * 0.85 : Math.min(def.max * 0.62, 5.6), true);
    }
  }
  for (const c of sim.chars) {
    if (c.dead) continue;
    if (c.kind === KIND_PED) pedAI(sim, c);
    else if (c.kind === KIND_COP) copAI(sim, c);
  }
}
