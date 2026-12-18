// Vehicles at the new level of detail (docs/ART_DIRECTION.md sections 8 and 9). Every ordinary
// car is the same handful of parts in different proportions: a lower body with a bonnet and a
// boot that sit lower than the cabin, a tapered glass cabin, a roof in the car's own paint,
// bumpers, and four wheels that stand a little proud of the body so they show from above.
//
// Forward is +x, up is +y. Sizes are the simulation's own (src/sim/data/vehicles.ts).
import * as THREE from 'three';
import { Build, SOLID, DEG, clamp, ease } from './shapes';
import { PAL } from './palette';

export interface CarSpec {
  name: string; L: number; W: number; H: number;
  /** Share of the length that is bonnet and boot, and how far each sits below the line the glass starts at. */
  bonnet: number; boot: number; bonnetDrop: number; bootDrop: number;
  /** How far up the body the glass starts (a share of the height). */
  belt: number;
  /** The roof's length against the cabin's base, and how far back it is set. */
  roofK: number; roofShift: number;
  /** A van: behind the cab the body goes straight up to the roof. `cab` is the cab's share of the length. */
  tall?: boolean; cab?: number;
  mark?: 'taxi' | 'cop' | 'sports' | 'van';
}

export const SPECS: Record<string, CarSpec> = {
  compact: { name: 'Compact', L: 1.5, W: 0.78, H: 0.5, bonnet: 0.24, boot: 0.04, bonnetDrop: 0.06, bootDrop: 0.02, belt: 0.5, roofK: 0.8, roofShift: 0.03 },
  sedan: { name: 'Sedan', L: 1.75, W: 0.82, H: 0.5, bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03 },
  taxi: { name: 'Taxi', L: 1.75, W: 0.82, H: 0.52, bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03, mark: 'taxi' },
  cop: { name: 'Police car', L: 1.8, W: 0.84, H: 0.5, bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03, mark: 'cop' },
  sports: { name: 'Sports', L: 1.7, W: 0.8, H: 0.42, bonnet: 0.4, boot: 0.22, bonnetDrop: 0.05, bootDrop: 0.03, belt: 0.52, roofK: 0.58, roofShift: 0.07, mark: 'sports' },
  van: { name: 'Van', L: 1.95, W: 0.9, H: 0.72, bonnet: 0.13, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, mark: 'van' },
};

/** What a vehicle is doing this frame, as the renderer would work it out from the simulation's car. */
export interface CarDrive {
  /** Speed along its heading, blocks a second; the wheel, -1 to 1; forward and sideways acceleration. */
  speed: number; steer: number; accel: number; lat: number;
  brake: boolean; night: boolean; siren: boolean;
}

const WR = 0.14;
/** A soft patch of light for the ground: bright in the middle, nothing at the edge. Drawn by adding. */
function glowGeo(seg: number, color: number, k: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(1, seg).rotateX(-Math.PI / 2);
  const n = g.getAttribute('position').count, col = new Float32Array(n * 3), c = new THREE.Color(color).multiplyScalar(k);
  col[0] = c.r; col[1] = c.g; col[2] = c.b;
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const ADD = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
/** The fan of light a pair of headlights throws on the road. */
function fanGeo(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), c = new THREE.Color(PAL.headlight).multiplyScalar(0.2);
  const pos = [0, 0, -0.3, 0, 0, 0.3, 4.2, 0, 1.5, 0, 0, -0.3, 4.2, 0, 1.5, 4.2, 0, -1.5];
  const col = [c.r, c.g, c.b, c.r, c.g, c.b, 0, 0, 0, c.r, c.g, c.b, 0, 0, 0, 0, 0, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const FAN = fanGeo(), SIREN_R = glowGeo(14, PAL.sirenR, 0.55), SIREN_B = glowGeo(14, PAL.sirenB, 0.6);

export class CarArt {
  group = new THREE.Group();
  body = new THREE.Group();
  tris = 0;
  private topG = new THREE.Group(); private lidG = new THREE.Group(); private dents = new THREE.Group();
  private wheels: { steer: THREE.Group; spin: THREE.Mesh; front: boolean; side: number }[] = [];
  private paintMat: THREE.MeshLambertMaterial; private glassMat: THREE.MeshLambertMaterial; private trim!: THREE.Mesh; private bumper!: THREE.Mesh;
  private head: THREE.MeshBasicMaterial[] = []; private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private tails: THREE.Mesh[] = []; private lights = new THREE.Group();
  private sirenR?: THREE.Mesh; private sirenB?: THREE.Mesh; private sign?: THREE.Mesh;
  private fan?: THREE.Mesh; private poolR?: THREE.Mesh; private poolB?: THREE.Mesh;
  private roll = 0; private pitch = 0; private by = 0; private bv = 0; private st = 0; private t = Math.random() * 10;
  damage = 0;

  constructor(public spec: CarSpec, public color: number) {
    const s = spec, L = s.L, W = s.W, top = 0.14 + s.H, y0 = 0.13, belt = y0 + s.belt * s.H;
    const paint = this.paintMat = new THREE.MeshLambertMaterial({ vertexColors: true, color });
    this.glassMat = new THREE.MeshLambertMaterial({ color: PAL.glass });
    const add = (parent: THREE.Object3D, b: Build, mat: THREE.Material = SOLID) => { const m = b.mesh(mat); parent.add(m); this.tris += b.tris; return m; };
    this.group.add(this.body);
    const bonL = L * s.bonnet, bootL = L * s.boot, midL = L - bonL - bootL, xMid = -L / 2 + bootL + midL / 2;
    const bonTop = belt - s.bonnetDrop, bootTop = belt - s.bootDrop, WH = 0xffffff;
    const wx = L / 2 - (L < 1.6 ? 0.27 : 0.3);

    // ---- everything in the car's own paint: one mesh
    const pb = new Build();
    pb.box(L * 0.98, 0.07, W + 0.02, 0, 0.135, 0, WH, { tone: 0.7 });                         // the sill, a tone darker
    pb.box(midL, belt - y0, W, xMid, (belt + y0) / 2, 0, WH);
    pb.box(bonL, bonTop - y0, W * 0.96, L / 2 - bonL / 2, (bonTop + y0) / 2, 0, WH);
    if (bootL > 0.1) pb.box(bootL, bootTop - y0, W * 0.96, -L / 2 + bootL / 2, (bootTop + y0) / 2, 0, WH);
    const two = new Build(); // second colours, bumpers' neighbours, arches, marks: one mesh in fixed colours
    two.box(0.06, 0.08, W * 0.98, -L / 2 - 0.012, 0.19, 0, PAL.trim);                         // rear bumper
    two.box(0.02, 0.06, W * 0.5, L / 2 + 0.004, bonTop - 0.07, 0, PAL.trim);                 // grille
    for (const sx of [-1, 1]) two.box(0.36, 0.13, W + 0.03, sx * wx, 0.2, 0, PAL.trim);       // dark over each wheel
    const glass = new Build(), roof = new Build();
    const roofCol = s.mark === 'cop' ? 0xf2f2f2 : WH;
    let roofX = xMid - s.roofShift, roofLen = (midL - 0.02) * s.roofK;
    const cabH = top - 0.03 - belt, cabW = W * 0.92;
    if (s.tall) {
      // a van: a tall box to the back, and a short glass cab whose front slopes
      const cabL = L * (s.cab ?? 0.22), backL = midL - cabL, xb = -L / 2 + backL / 2, xc = -L / 2 + backL + cabL / 2, tk = 0.62;
      pb.box(backL, top - belt, W, xb, (top + belt) / 2, 0, WH);
      glass.box(cabL, cabH, cabW, xc, cabH / 2, 0, PAL.glass, { tx: tk, tz: 0.9, dx: -cabL / 2 * (1 - tk) });
      roof.box(cabL * tk + 0.01, 0.03, cabW * 0.9 + 0.02, xc - cabL / 2 * (1 - tk), cabH + 0.015, 0, WH);
      for (const k of [0.3, 0.7]) pb.box(0.05, 0.016, W * 0.86, -L / 2 + backL * k, top + 0.008, 0, WH, { tone: 0.8 }); // ribs across the roof
      two.box(0.02, (top - belt) * 0.5, W * 0.7, -L / 2 - 0.003, belt + (top - belt) * 0.5, 0, PAL.glass);              // the back doors' glass
      roofX = xc; roofLen = cabL;
    } else {
      glass.box(midL - 0.02, cabH, cabW, xMid, cabH / 2, 0, PAL.glass, { tx: s.roofK, tz: 0.86, dx: -s.roofShift });
      roof.box(roofLen + 0.02, 0.03, cabW * 0.86 + 0.02, roofX, cabH + 0.015, 0, roofCol);
      roof.box(0.05, cabH, cabW + 0.014, xMid - s.roofShift * 0.5, cabH / 2, 0, roofCol, { tz: 0.86, dx: -s.roofShift * 0.5 }); // the pillar between the doors
    }
    // ---- what names it from above
    if (s.mark === 'taxi') {
      for (let k = 0; k < 6; k++) two.box(0.07, 0.055, W + 0.026, xMid - 0.385 + k * 0.14 + 0.035, y0 + (belt - y0) * 0.62, 0, 0x111111);
      two.box(0.1, 0.03, 0.3, roofX, top + 0.015, 0, PAL.trim);
      this.sign = new THREE.Mesh(new Build().box(0.12, 0.07, 0.34, roofX, top + 0.06, 0, WH).geometry(), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }));
      this.lights.add(this.sign);
    }
    if (s.mark === 'cop') {
      two.box(midL * 0.8, (belt - y0) * 0.66, W + 0.026, xMid, y0 + (belt - y0) * 0.52, 0, 0xf2f2f2);                  // white doors
      two.box(0.1, 0.03, W * 0.62, roofX, top + 0.015, 0, PAL.trim);
      const bar = (c: number, z: number) => { const m = new THREE.Mesh(new Build().box(0.13, 0.07, 0.22, roofX, top + 0.06, z, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: c })); this.lights.add(m); return m; };
      this.sirenR = bar(PAL.sirenR, -0.13); this.sirenB = bar(PAL.sirenB, 0.13);
      this.poolR = new THREE.Mesh(SIREN_R, ADD); this.poolB = new THREE.Mesh(SIREN_B, ADD);
      this.poolR.scale.setScalar(1.7); this.poolB.scale.setScalar(1.7);
      this.poolR.position.set(0, 0.02, -1.1); this.poolB.position.set(0, 0.02, 1.1);
      this.group.add(this.poolR, this.poolB);
    }
    if (s.mark === 'sports') {
      two.box(roofLen + 0.03, 0.01, 0.14, roofX, top + 0.005, 0, 0xf5f1e6);
      two.box(bootL - 0.04, 0.01, 0.14, -L / 2 + bootL / 2, bootTop + 0.005, 0, 0xf5f1e6);
      for (const z of [-1, 1]) pb.box(0.04, 0.08, 0.04, -L / 2 + 0.07, bootTop + 0.04, z * W * 0.34, WH, { tone: 0.8 });
      pb.box(0.09, 0.02, W * 0.92, -L / 2 + 0.06, bootTop + 0.09, 0, WH);                                              // the spoiler
    }
    add(this.body, pb, paint);
    this.trim = add(this.body, two);
    this.topG.position.y = belt; this.body.add(this.topG);
    add(this.topG, glass, this.glassMat); add(this.topG, roof, s.mark === 'cop' ? SOLID : paint);
    // the bonnet's lid is its own piece, hinged at the back, so that a damaged car can stand it open
    this.lidG.position.set(L / 2 - bonL + 0.01, bonTop, 0); this.body.add(this.lidG);
    const sporty = s.mark === 'sports';
    const lid = new Build().box(bonL - 0.05, 0.025, W * 0.9, (bonL - 0.05) / 2, 0.0125, 0, sporty ? color : WH, { tone: 0.94 });
    if (sporty) lid.box(bonL - 0.06, 0.01, 0.14, (bonL - 0.05) / 2, 0.03, 0, 0xf5f1e6);
    add(this.lidG, lid, sporty ? SOLID : paint);
    this.bumper = add(this.body, new Build().box(0.06, 0.08, W * 0.98, L / 2 + 0.012, 0.19, 0, PAL.trim));
    // panels that go a tone darker and sit out of line once the car has taken a beating
    const db = new Build().box(midL * 0.42, (belt - y0) * 0.7, 0.02, xMid + 0.05, y0 + (belt - y0) * 0.5, W / 2 + 0.006, WH, { tone: 0.62, ry: 0.03 });
    if (bootL > 0.1) db.box(bootL * 0.8, 0.02, W * 0.5, -L / 2 + bootL / 2, bootTop + 0.006, -W * 0.15, WH, { tone: 0.62, rx: 0.04 });
    add(this.dents, db, paint); this.dents.visible = false; this.body.add(this.dents);

    // ---- lights: they wrap a little on to the top so they are seen from above
    this.body.add(this.lights);
    for (const z of [-1, 1]) {
      const hm = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); this.head.push(hm);
      this.lights.add(new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, L / 2 - 0.02, bonTop - 0.028, z * (W * 0.48 - 0.11), 0xffffff).geometry(), hm));
      const tl = new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, 0, 0, 0, 0xffffff).geometry(), this.tailMat);
      tl.position.set(-L / 2 + 0.02, (s.tall ? belt + 0.08 : bootL > 0.1 ? bootTop - 0.028 : belt - 0.03), z * (W * 0.48 - 0.11));
      this.lights.add(tl); this.tails.push(tl);
    }
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.visible = false; this.group.add(this.fan);

    // ---- wheels: eight-sided, with a paler hub, and 0.04 proud of the body
    const wb = new Build().prism(8, WR * 2, 0.12, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.15, 0.02, 0, 0, 0.065, PAL.hub, { rx: Math.PI / 2 });
    const wgeo = wb.geometry();
    for (const sx of [1, -1]) for (const z of [-1, 1]) {
      const steer = new THREE.Group(), spin = new THREE.Mesh(wgeo, SOLID);
      spin.castShadow = true;
      steer.position.set(sx * wx, WR, z * (W / 2 - 0.02));
      if (z < 0) steer.rotation.y = Math.PI; // (the hub faces outwards on both sides)
      steer.userData.base = steer.rotation.y;
      steer.add(spin); this.group.add(steer);
      this.wheels.push({ steer, spin, front: sx > 0, side: z });
      this.tris += wb.tris;
    }
  }

  /** 0 sound, 1 dented, 2 failing, 3 a wreck. */
  setDamage(n: number) {
    this.damage = n;
    const wreck = n >= 3;
    this.dents.visible = n >= 1 && !wreck;
    this.lidG.rotation.z = [0, 4, 25, 38][n] * DEG;
    this.paintMat.color.setHex(wreck ? PAL.burnt : this.color);
    this.glassMat.color.setHex(wreck ? 0x0c0c0c : n >= 2 ? PAL.glassCracked : PAL.glass);
    this.trim.material = wreck ? BURNT : SOLID; this.bumper.material = wreck ? BURNT : SOLID;
    this.bumper.rotation.x = n >= 2 ? 0.22 : 0; this.bumper.position.y = n >= 2 ? -0.035 : 0;
    this.topG.scale.y = wreck ? 0.82 : 1;
    this.lights.visible = !wreck;
    this.wheels.forEach((w, i) => { w.spin.rotation.x = wreck ? w.side * 0.3 : 0; w.spin.position.y = wreck ? -0.02 : 0; w.steer.visible = !(wreck && i === 1); w.spin.material = wreck ? BURNT : SOLID; });
  }

  update(dt: number, d: CarDrive) {
    this.t += dt;
    const wreck = this.damage >= 3;
    // wheels roll with the road and the front pair turn with the wheel
    this.st = ease(this.st, d.steer, dt, 0.08);
    for (const w of this.wheels) {
      if (!wreck) w.spin.rotation.z -= (d.speed / WR) * dt * (w.side < 0 ? -1 : 1);
      w.steer.rotation.y = (w.steer.userData.base as number) + (w.front && !wreck ? -this.st * 28 * DEG : 0);
    }
    // the body leans out of a turn, dips under the brakes, and shivers at rest
    this.roll = ease(this.roll, clamp(-d.lat * 0.011, -0.075, 0.075), dt, 0.12);
    this.pitch = ease(this.pitch, clamp(d.accel * 0.0045, -0.055, 0.035), dt, 0.1);
    this.bv += (-this.by * 220 - this.bv * 16) * dt; this.by += this.bv * dt;
    const idle = wreck ? 0 : Math.sin(this.t * 75) * 0.004 * clamp(1 - Math.abs(d.speed), 0, 1);
    this.body.rotation.set(this.roll, 0, this.pitch);
    this.body.position.y = this.by + idle - Math.abs(this.roll) * 0.1;
    // lights
    const lit = d.night && !wreck;
    this.head[0].color.setHex(lit ? PAL.headlight : PAL.headlightOff);
    this.head[1].color.setHex(lit && this.damage < 1 ? PAL.headlight : this.damage >= 1 ? 0x3a3a36 : PAL.headlightOff);
    this.tailMat.color.setHex(d.brake ? PAL.brake : lit ? PAL.tail : PAL.tailOff);
    for (const t of this.tails) t.scale.set(1, d.brake ? 1.35 : 1, d.brake ? 1.25 : 1);
    if (this.fan) this.fan.visible = lit;
    if (this.sign) (this.sign.material as THREE.MeshBasicMaterial).color.setHex(lit ? 0xffffff : 0xdedede);
    if (this.sirenR && this.sirenB) {
      const on = Math.floor(this.t * 6) % 2 === 0, go = d.siren && !wreck;
      (this.sirenR.material as THREE.MeshBasicMaterial).color.setHex(go && on ? PAL.sirenR : 0x5a1616);
      (this.sirenB.material as THREE.MeshBasicMaterial).color.setHex(go && !on ? PAL.sirenB : 0x161c5a);
      this.poolR!.visible = go && on && d.night; this.poolB!.visible = go && !on && d.night;
    }
  }
  /** A knock: the body drops on its wheels and comes back. */
  bump(v = 0.6) { this.bv -= v; }
}

const BURNT = new THREE.MeshLambertMaterial({ color: PAL.burnt });

/** A motorbike and its rider. */
export class BikeArt {
  group = new THREE.Group();
  tris = 0;
  private lean = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = [];
  private headMat = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private fan: THREE.Mesh; private roll = 0;
  constructor(color: number, shirt: number) {
    const L = 1.15, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    this.group.add(this.lean);
    const wgeo = new Build().prism(8, 0.3, 0.1, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.13, 0.11, 0, 0, 0, PAL.hub, { rx: Math.PI / 2 }).geometry();
    const rear = new THREE.Mesh(wgeo, SOLID); rear.position.set(-L / 2 + 0.15, 0.15, 0); rear.castShadow = true; this.lean.add(rear);
    this.fork.position.set(L / 2 - 0.2, 0.34, 0); this.lean.add(this.fork);
    const front = new THREE.Mesh(wgeo, SOLID); front.position.set(0.05, -0.19, 0); front.castShadow = true; this.fork.add(front);
    this.wheels = [rear, front];
    add(this.fork, new Build().box(0.05, 0.34, 0.05, 0.0, -0.02, 0, PAL.iron, { rz: -0.3 }).box(0.05, 0.04, 0.46, -0.06, 0.18, 0, PAL.trim).box(0.2, 0.03, 0.12, 0.05, -0.03, 0, color));
    this.fork.add(new THREE.Mesh(new Build().box(0.05, 0.08, 0.1, 0.02, 0.12, 0, 0xffffff).geometry(), this.headMat));
    add(this.lean, new Build().box(0.34, 0.16, 0.15, 0, 0.21, 0, PAL.iron).box(0.36, 0.06, 0.2, -0.18, 0.46, 0, PAL.trim).box(0.3, 0.04, 0.05, -0.3, 0.17, 0.09, 0x9aa0a6)
      .box(0.3, 0.13, 0.2, 0.08, 0.4, 0, color).box(0.22, 0.04, 0.13, -0.38, 0.34, 0, color, { tone: 0.85 })
      // the rider: astride, leaning forward, hands on the bars
      .box(0.26, 0.12, 0.3, -0.1, 0.52, 0, PAL.vest).box(0.2, 0.26, 0.32, -0.12, 0.7, 0, shirt, { dx: 0.06 }).box(0.2, 0.2, 0.2, -0.02, 0.94, 0, 0x1c1c1c)
      .box(0.3, 0.06, 0.07, 0.12, 0.72, 0.17, shirt, { rz: -0.35 }).box(0.3, 0.06, 0.07, 0.12, 0.72, -0.17, shirt, { rz: -0.35 }));
    this.lean.add(new THREE.Mesh(new Build().box(0.05, 0.06, 0.1, -L / 2 + 0.06, 0.38, 0, 0xffffff).geometry(), this.tailMat));
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.scale.set(0.8, 1, 0.6); this.group.add(this.fan);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.wheels) w.rotation.z -= (d.speed / 0.15) * dt;
    this.fork.rotation.y = -d.steer * 0.4;
    this.roll = ease(this.roll, clamp(d.lat * 0.045, -0.5, 0.5), dt, 0.12);
    this.lean.rotation.x = this.roll;
    this.headMat.color.setHex(d.night ? PAL.headlight : PAL.headlightOff);
    this.tailMat.color.setHex(d.brake ? PAL.brake : d.night ? PAL.tail : PAL.tailOff);
    this.fan.visible = d.night;
  }
}
