// Stunt ramps on the real map: every car should fly off the canal kickers and clear the water.
import { RECIPES } from '../maps/index';
import { encodeMap, decodeMap } from '../src/map/format';
import { Sim } from '../src/sim/sim';
import { defaultCfg, KIND_PLAYER } from '../src/sim/defs';
import { CARS } from '../src/sim/data/vehicles';
const r = RECIPES.find(x => x.id === 'saltmarsh')!; const bytes = encodeMap(r.title, r.build());
let fails = 0;
// [ramp x, ramp y, direction 1 east / 3 west]
for (const [rx, ry, dir] of [[73, 86, 1], [82, 52, 3]] as [number, number, number][]) {
  for (const type of [0, 1, 3, 4, 5, 6, 12]) {
    const sim = new Sim(decodeMap(bytes), { ...defaultCfg(), human: true, bots: 0, copCap: 0, timeLimit: 1e9, steerAssist: false });
    const sx = dir === 1 ? -1 : 1;
    const x0 = rx + (dir === 1 ? 0 : 2) + sx * 14, y0 = ry + 1;
    const z0 = sim.world.surface(x0, y0, 6);
    const car = sim.addCar(type, x0, y0, z0, dir === 1 ? 0 : Math.PI);
    const d = sim.addChar(KIND_PLAYER, x0, y0, z0); d.invulnT = 1e9; d.player = sim.human; sim.enterCar(d, car);
    let air = 0, peak = 0, spAt = 0, far = car.x, sunk = false, log = '';
    for (let i = 0; i < 600; i++) {
      d.input.throttle = 1; sim.cars = sim.cars.filter(o => o === car); sim.chars = sim.chars.filter(o => o === d || o.player === sim.human);
      sim.step(); sim.events.length = 0;
      if (!car.grounded) { air++; peak = Math.max(peak, car.z - z0); }
      if (Math.abs(car.x - (rx + 1)) < 1.2 && car.grounded) spAt = Math.hypot(car.vx, car.vy);
      far = dir === 1 ? Math.max(far, car.x) : Math.min(far, car.x);
      if (car.sinkT > 0) { sunk = true; break; }
      if (car.dead || (air > 10 && car.grounded && Math.abs(car.x - rx) > 6)) break;
    }
    const dist = Math.abs(far - x0);
    const ok = air > 20 && peak > 0.6 && !sunk && car.over === 0;
    if (!ok) fails++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${CARS[type].name.padEnd(9)} ramp at ${rx},${ry}: speed on ramp ${spAt.toFixed(1)}, ${(air / 60).toFixed(2)} s in the air, peak +${peak.toFixed(2)}, went ${dist.toFixed(1)} blocks${sunk ? ', SANK' : ''}${car.over ? ', ON ROOF' : ''}`);
  }
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
