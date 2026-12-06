import { generateMap } from '../src/sim/mapgen';
import { Sim } from '../src/sim/sim';
import { defaultCfg, TICK } from '../src/sim/defs';
const map = generateMap();
const sim = new Sim(map, { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9 });
const c = sim.humanChar()!; c.invulnT = 1e9;
const car = sim.addCar(Number(process.argv[2] ?? 3), 68, 83, 2, 0); sim.enterCar(c, car);
for (let i = 0; i < 12 * TICK; i++) {
  c.input.throttle = 1; sim.cars = sim.cars.filter(o => o === car); sim.chars = [c]; sim.step();
  if (car.x > 97 && car.x < 105) console.log(`x ${car.x.toFixed(2)} y ${car.y.toFixed(2)} z ${car.z.toFixed(2)} vz ${car.vz.toFixed(2)} g ${car.grounded} sp ${Math.hypot(car.vx, car.vy).toFixed(1)} hp ${car.hp.toFixed(0)}`);
  if (car.sinkT > 0 || car.x > 105) break;
}
