// Effects in the game: every event of the simulation, and everything that burns, smokes,
// skids or splashes from frame to frame, shown with the effects of the art direction
// (src/render/art/fx.ts). That file holds the hard caps (so many puffs, streaks, chunks, marks
// at once); nothing here adds a list of its own that can grow.
//
// The effects work in the scene's own axes (y up). The simulation's are x, y along the ground
// and z up, so a point (x, y, z) of the simulation is given to them as (x, z, y).
import * as THREE from 'three';
import type { Sim } from '../sim/sim';
import type { Car, Char, Ev, Proj } from '../sim/defs';
import { PK_FLAME, PK_ROCKET, PK_SHELL, PK_WATER } from '../sim/defs';
import { Edge, Mat } from '../sim/world';
import { Wp } from '../sim/data/weapons';
import { PropT } from '../sim/data/props';
import { CARS } from '../sim/data/vehicles';
import { FX } from './art/fx';
import { PAL } from './art/palette';
import { familyColor } from './art/icons';
import { matColor } from './worldmesh';
import type { Cars, CarView } from './cars';

const R = Math.random, rr = (a: number, b: number) => a + R() * (b - a);
const BREAKS: Record<number, 'lamp' | 'sign' | 'bin' | 'bench' | 'hydrant' | 'crate'> = { [PropT.Lamp]: 'lamp', [PropT.Sign]: 'sign', [PropT.Bin]: 'bin', [PropT.Bench]: 'bench', [PropT.Hydrant]: 'hydrant', [PropT.Crate]: 'crate' };
const WATER_RAMP = [0xf2fbff, 0xbfe3f5];

export class Effects {
  fx: FX;
  /** Hydrants that have just been knocked off and are throwing water: where, and for how much longer. */
  private jets: { x: number; y: number; z: number; t: number }[] = [];
  private arcPts: number[] = []; private arcLife = 0;
  /** Patches of fire that have already left their mark on the ground. */
  private marked = new Set<number>();
  constructor(scene: THREE.Scene, private waterY: number) {
    this.fx = new FX(scene);
    // (by day the sun drowns most of the light an effect throws on the ground: the lab's setting for day)
    this.fx.lightK = 0.35;
  }

  clear() { this.fx.clear(); this.jets = []; this.arcPts = []; this.arcLife = 0; this.marked.clear(); }

  /** The height of the ground under a point, which is where what is thrown about comes to rest. */
  private floor(sim: Sim, x: number, y: number, z: number): number {
    const g = sim.world.surface(x, y, z + 0.3);
    return g > z + 0.3 ? z : g;
  }
  /** The way from whoever did something to where it landed, along the ground (a unit vector, or nothing if they cannot be found). */
  private from(sim: Sim, by: number, x: number, y: number, out: { x: number; y: number }) {
    out.x = 0; out.y = 0;
    if (by < 0) return;
    const c = sim.chars.find(o => o.player === by);
    if (!c) return;
    const car = c.car >= 0 ? sim.charCar(c) : null, sx = car ? car.x : c.x, sy = car ? car.y : c.y, d = Math.hypot(x - sx, y - sy);
    if (d > 0.05) { out.x = (x - sx) / d; out.y = (y - sy) / d; }
  }
  private dir = { x: 0, y: 0 };

  /** Show one event of the simulation. */
  event(e: Ev, sim: Sim, cars: Cars) {
    const fx = this.fx, w = sim.world;
    switch (e.t) {
      case 'shot': {
        if (e.wp !== Wp.Pistol && e.wp !== Wp.SMG && e.wp !== Wp.Shotgun && e.wp !== Wp.Rocket) break;
        fx.ground = this.floor(sim, e.x, e.y, e.z);
        const kind = e.wp === Wp.SMG ? 'smg' : e.wp === Wp.Shotgun ? 'shotgun' : e.wp === Wp.Rocket ? 'rocket' : 'pistol';
        fx.muzzle(e.x + Math.cos(e.h) * 0.1, e.z, e.y + Math.sin(e.h) * 0.1, e.h, kind);
        if (kind !== 'rocket') fx.shell(e.x - Math.cos(e.h) * 0.2, e.z, e.y - Math.sin(e.h) * 0.2, e.h, kind === 'shotgun');
        break;
      }
      case 'boom': {
        const g = this.floor(sim, e.x, e.y, e.z), air = e.z - g > 0.9;
        fx.ground = g;
        // (on the ground it scorches the ground; one that goes off in the air, against a wall or a helicopter, leaves no mark)
        fx.explosion(e.x, air ? e.z : g, e.y, Math.max(0.4, Math.min(3, e.r)), !air);
        break;
      }
      case 'hit': {
        const d = this.dir; this.from(sim, e.by, e.x, e.y, d);
        fx.ground = this.floor(sim, e.x, e.y, e.z);
        if (e.kind) { fx.hitPerson(e.x, e.z, e.y, d.x, d.y); break; }
        // metal or masonry: a shot that lands inside a vehicle's outline struck the vehicle
        for (const car of sim.cars) {
          if (Math.abs(car.x - e.x) > 2.2 || Math.abs(car.y - e.y) > 2.2 || e.z < car.z - 0.2 || e.z > car.z + CARS[car.type].hgt + 0.5) continue;
          if (sim.pointInCar(car, e.x, e.y, 0.2)) { fx.hitCar(e.x, e.z, e.y, -d.x, -d.y); cars.bump(e.x, e.y, e.z, 0.15); return; }
        }
        // dust of the colour of what was struck: the wall just beyond the point, or else the ground under it
        let color = 0xb0aca4;
        const cx = Math.floor(e.x + d.x * 0.08), cy = Math.floor(e.y + d.y * 0.08), l = Math.floor(e.z);
        if (w.inb(cx, cy) && l >= 0 && l < w.lv && w.shape[w.idx(cx, cy, l)]) color = matColor(w.mat[w.idx(cx, cy, l)], w.tint[w.idx(cx, cy, l)], false);
        else { w.surface(e.x, e.y, e.z + 0.3); if (w.hitMat) color = matColor(w.hitMat, 0, true); }
        fx.hitWall(e.x, e.z, e.y, -d.x, -d.y, color);
        break;
      }
      case 'crash': {
        fx.ground = this.floor(sim, e.x, e.y, e.z);
        fx.crash(e.x, e.z + 0.3, e.y, 0, 0, e.v > 7);
        cars.bump(e.x, e.y, e.z, Math.min(1.2, e.v * 0.12));
        break;
      }
      case 'wreck':
        // a vehicle finished off: its glass and bits of its trim thrown out (the blast itself is a 'boom')
        fx.ground = this.floor(sim, e.x, e.y, e.z);
        fx.crash(e.x, e.z + 0.4, e.y, 0, 0, true);
        break;
      case 'splash':
        // into the sea, or (a hydrant knocked off its base) up from the street
        if (e.z > this.waterY + 0.6) fx.splash(e.x, e.z + 0.05, e.y, 1.2);
        else fx.splash(e.x, this.waterY + 0.02, e.y, 1.5);
        break;
      case 'blood':
        fx.bloodMark(e.x, this.floor(sim, e.x, e.y, e.z), e.y, rr(0.32, 0.46));
        break;
      case 'revive': fx.sparkle(e.x, e.z + 0.2, e.y, 0x55efc4, 10); break;
      case 'pickup': fx.sparkle(e.x, e.z + 0.2, e.y, familyColor(e.pt), 8); fx.ring(e.x, e.z + 0.05, e.y, 0.2, 0.8, 0.3, familyColor(e.pt)); break;
      case 'arc': this.arcPts = e.pts; this.arcLife = 0.06; break;
      case 'prop': {
        const p = sim.props[e.id];
        if (!p || e.st === 0) break;
        fx.ground = this.floor(sim, e.x, e.y, e.z);
        // thrown the way of whatever is going fastest beside it: the car that hit it
        let dx = 0, dy = 0, best = 1;
        for (const car of sim.cars) { if (Math.abs(car.x - e.x) > 3 || Math.abs(car.y - e.y) > 3) continue; const sp = Math.hypot(car.vx, car.vy); if (sp > best) { best = sp; dx = car.vx / sp; dy = car.vy / sp; } }
        if (e.st === 1 && BREAKS[p.type]) {
          fx.propBreak(BREAKS[p.type], e.x, e.z, e.y, dx, dy);
          if (p.type === PropT.Hydrant) { if (this.jets.length >= 6) this.jets.shift(); this.jets.push({ x: e.x, y: e.y, z: e.z, t: 6 }); }
        } else if (e.st === 2 && p.type === PropT.FuelBarrel) {
          // (the blast is a 'boom' of its own: here only the torn pieces of the barrel)
          for (let i = 0; i < 3; i++) fx.chunk(e.x + rr(-0.15, 0.15), e.z + rr(0.1, 0.5), e.y + rr(-0.15, 0.15), rr(-3, 3), rr(3, 6.5), rr(-3, 3), { size: [0.25, 0.02, 0.18], color: i % 2 ? 0xd4421e : PAL.burnt, life: 4 });
        }
        break;
      }
      case 'break': {
        const bx = e.x + 0.5 + (e.kind ? [0, 0.5, 0, -0.5][e.d] : 0), by = e.y + 0.5 + (e.kind ? [-0.5, 0, 0.5, 0][e.d] : 0);
        fx.ground = e.l;
        if (!e.kind) { fx.glass(bx, e.l + 0.5, by); break; }
        // a fence or rail knocked out: its boards or bars
        const t = w.inb(e.x, e.y) ? w.edgeType[w.idx(e.x, e.y, e.l)] : 0, wood = t === Edge.Fence || t === Edge.Door;
        const col = wood ? [0x8a6b45, 0x6f5536] : t === Edge.IronFence ? [0x2b2f33] : [0x8d99a6, 0xb8bec4];
        for (let i = 0; i < 6; i++) fx.chunk(bx + rr(-0.4, 0.4), e.l + rr(0.2, 0.9), by + rr(-0.4, 0.4), rr(-2, 2), rr(1.5, 4), rr(-2, 2), { size: wood ? [0.4, 0.03, 0.1] : [0.3, 0.03, 0.03], color: col[i % col.length], life: 3.5 });
        fx.dust(bx, e.l + 0.2, by, wood ? 0xbfa682 : 0xb0aca4);
        break;
      }
    }
  }

  /** What a vehicle gives off this frame: the smoke of its damage, fire, skid marks, dust, a wake. (x, y, z) is where it is drawn. */
  car(car: Car, v: CarView, sim: Sim, x: number, y: number, z: number, dt: number) {
    const fx = this.fx, def = CARS[car.type], c = Math.cos(car.h), s = Math.sin(car.h), sp = Math.hypot(car.vx, car.vy);
    const nose = def.heli || def.bike || def.boat ? 0 : def.len * 0.32, top = z + 0.14 + def.hgt * 0.75;
    fx.ground = z;
    // (the light a fire throws is left out in the air and on the water)
    if (car.dead) {
      // a wreck burns for a few seconds, then smokes for a while longer
      if (car.deadT < 6 && car.sinkT <= 0) fx.damage(3, x + c * nose, top, y + s * nose, dt);
      else if (car.deadT < 22 && car.sinkT <= 0) fx.smoke(x + c * nose, top, y + s * nose, dt, { dark: true, rate: 4, size: 0.26 });
    } else {
      if (v.stage > 0) fx.damage(v.stage, x + c * nose, top, y + s * nose, dt);
      if (car.fireT >= 0) fx.fire(x + rr(-0.3, 0.3) * def.len, z + 0.3, y + rr(-0.3, 0.3) * def.wid, 0.35, dt);
    }
    if (car.sinkT > 0) fx.bubbles(x, this.waterY + 0.02, y, dt * 2);
    if (car.dead || def.heli) return;
    if (def.boat) {
      // a boat on the water leaves a wake when it moves
      if (car.wet && sp > 1 && R() < Math.min(1, sp * 4 * dt)) fx.wake(x - c * def.len * 0.45, this.waterY + 0.02, y - s * def.len * 0.45, car.h, sp);
      return;
    }
    if (!car.grounded) return;
    const rx = x - c * def.len * 0.32, ry = y - s * def.len * 0.32;
    if (car.skid && sp > 2) {
      // a strip under each rear tyre for every third of a block skidded, laid from where the last one ended
      const d = Math.hypot(rx - v.skidX, ry - v.skidY);
      if (d > 1.2) { v.skidX = rx; v.skidY = ry; }
      else if (d >= 0.3) { fx.skid((rx + v.skidX) / 2, z, (ry + v.skidY) / 2, Math.atan2(ry - v.skidY, rx - v.skidX), def.bike ? 0 : def.wid * 0.76, d + 0.04); v.skidX = rx; v.skidY = ry; }
    } else { v.skidX = rx; v.skidY = ry; }
    // dust behind the wheels on loose ground
    if (sp > 3 && R() < 14 * dt) {
      sim.world.surface(rx, ry, z + 0.3);
      const m = sim.world.hitMat;
      if (m === Mat.Sand || m === Mat.Dirt || m === Mat.Gravel) fx.dust(rx - s * rr(-0.4, 0.4) * def.wid, z, ry + c * rr(-0.4, 0.4) * def.wid, m === Mat.Sand ? 0xcdbb8a : m === Mat.Dirt ? 0x9a7f5c : 0xa8a49c);
    }
  }

  /** What somebody gives off this frame: flames if they are on fire, pink points of light while their shots count double. */
  person(c: Char, x: number, y: number, z: number, dt: number) {
    if (c.dead) return;
    if (c.burnT > 0) { this.fx.ground = z; this.fx.burning(x, z, y, dt); }
    if (c.ddT > 0 && R() < 14 * dt) this.fx.sparkle(x, z + 0.5, y, 0xff4fa0);
  }

  /** What a shot in flight gives off: a rocket's trail, a flamer's fire, a hose's water. */
  shot(p: Proj, x: number, y: number, z: number, dt: number) {
    const fx = this.fx;
    if (p.k === PK_ROCKET || p.k === PK_SHELL) fx.rocketTrail(x, z, y, Math.atan2(p.vy, p.vx), dt);
    else if (p.k === PK_FLAME) {
      // each lick of flame the simulation has in the air is a few glowing puffs that swell as they go and darken as they die
      if (R() < 50 * dt) fx.puff(x, z, y, { vx: p.vx * 0.35 + rr(-0.4, 0.4), vy: rr(-0.1, 0.5), vz: p.vy * 0.35 + rr(-0.4, 0.4), life: rr(0.2, 0.3), size: rr(0.12, 0.2) + Math.max(0, 0.45 - p.life) * 0.5, grow: 2.2, ramp: PAL.fire, drag: 1.2, hot: true });
      if (R() < 2 * dt) fx.puff(x, z + 0.3, y, { vx: p.vx * 0.1, vy: rr(1, 1.6), vz: p.vy * 0.1, life: rr(0.9, 1.3), size: 0.24, grow: 1.4, ramp: PAL.smoke });
      if (R() < 0.25) fx.light(x, z - 0.4, y, 1.6, 0xff9440, 0.3);
    } else if (p.k === PK_WATER) {
      if (R() < 60 * dt) fx.puff(x, z, y, { vx: p.vx * 0.3 + rr(-0.3, 0.3), vy: rr(-0.2, 0.4), vz: p.vy * 0.3 + rr(-0.3, 0.3), life: rr(0.2, 0.32), size: rr(0.1, 0.17), grow: 0.8, ramp: WATER_RAMP, grav: 4, drag: 0.4 });
    }
  }

  /** A patch of fire on the ground (a molotov's): it burns, and the first time it is seen it scorches where it lies. */
  patch(x: number, y: number, z: number, r: number, dt: number) {
    const key = Math.round(x * 4) + Math.round(y * 4) * 4096 + Math.round(z * 2) * 16777216;
    if (!this.marked.has(key)) { if (this.marked.size > 200) this.marked.clear(); this.marked.add(key); this.fx.scorch(x, z, y, r * 0.9, 0x1a1816, 25, 0.5); }
    this.fx.ground = z;
    this.fx.fire(x, z, y, r, dt);
  }

  /** Each frame, after everything above: arcs and jets that are still going, then move and draw every effect. */
  update(dt: number, camera: THREE.Camera) {
    const fx = this.fx;
    if (this.arcLife > 0 && dt > 0) {
      this.arcLife -= dt;
      const p = this.arcPts;
      for (let i = 0; i + 5 < p.length; i += 3) { fx.ground = p[i + 5] - 0.5; fx.arc(p[i], p[i + 2], p[i + 1], p[i + 3], p[i + 5], p[i + 4]); }
    }
    for (const j of this.jets) { j.t -= dt; if (dt > 0) fx.jet(j.x, j.z + 0.1, j.y, dt); }
    if (this.jets.length && this.jets[0].t <= 0) this.jets.shift();
    // (the view's shake is worked out by the renderer, from how far off each thing was)
    fx.update(dt, camera);
  }
}
