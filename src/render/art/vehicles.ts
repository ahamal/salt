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
  /** Share of the length that is bonnet and boot, and how far each sits below the line the glass starts at. A bonnet of 0 is a flat front. */
  bonnet: number; boot: number; bonnetDrop: number; bootDrop: number;
  /** How far up the body the glass starts (a share of the height). */
  belt: number;
  /** The roof's length against the cabin's base, how far back it is set, and its width against the cabin's (0.86 if not given). */
  roofK: number; roofShift: number; tz?: number;
  /** A van: behind the cab the body goes straight up to the roof. `cab` is the cab's share of the length. */
  tall?: boolean; cab?: number;
  /** A pickup: the boot is an open bed. A lorry: the boot is a load box, taller than the cab, on a bare chassis. */
  bed?: boolean; load?: boolean;
  /** A bus: glass all the way round, with this many pillars down each side. */
  windows?: number;
  /** Stripes over bonnet, roof and boot: one down the middle, or two. */
  stripes?: 1 | 2;
  spoiler?: boolean; scoop?: boolean; ribs?: boolean;
  /** A taxi's roof sign and chequers; a light bar; white doors and roof; a band along the sides in this colour; a hatch in the roof. */
  sign?: boolean; bar?: boolean; panda?: boolean; band?: number; hatch?: boolean;
}

const SEDAN = { bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03 };
export const SPECS: Record<string, CarSpec> = {
  compact: { name: 'Compact', L: 1.5, W: 0.78, H: 0.5, bonnet: 0.24, boot: 0.04, bonnetDrop: 0.06, bootDrop: 0.02, belt: 0.5, roofK: 0.8, roofShift: 0.03 },
  sedan: { name: 'Sedan', L: 1.75, W: 0.82, H: 0.5, ...SEDAN },
  taxi: { name: 'Taxi', L: 1.75, W: 0.82, H: 0.52, ...SEDAN, sign: true },
  sports: { name: 'Sports', L: 1.7, W: 0.8, H: 0.42, bonnet: 0.4, boot: 0.22, bonnetDrop: 0.05, bootDrop: 0.03, belt: 0.52, roofK: 0.58, roofShift: 0.07, stripes: 1, spoiler: true },
  muscle: { name: 'Muscle', L: 1.8, W: 0.85, H: 0.46, bonnet: 0.37, boot: 0.2, bonnetDrop: 0.04, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.06, stripes: 2, scoop: true },
  pickup: { name: 'Pickup', L: 1.85, W: 0.85, H: 0.55, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true },
  van: { name: 'Van', L: 1.95, W: 0.9, H: 0.72, bonnet: 0.13, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, ribs: true },
  bus: { name: 'Bus', L: 3.2, W: 1.0, H: 0.85, bonnet: 0, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, band: 0xf2f2f2, hatch: true },
  truck: { name: 'Truck', L: 2.6, W: 1.0, H: 0.8, bonnet: 0.1, boot: 0.63, bonnetDrop: 0.12, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: true },
  cop: { name: 'Police car', L: 1.8, W: 0.84, H: 0.5, ...SEDAN, bar: true, panda: true },
  swat: { name: 'Armed response van', L: 2.1, W: 0.95, H: 0.75, bonnet: 0.13, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, bar: true, band: 0xf2f2f2, hatch: true },
};

/** What a vehicle is doing this frame, as the renderer would work it out from the simulation's car. */
export interface CarDrive {
  /** Speed along its heading, blocks a second; the wheel, -1 to 1; forward and sideways acceleration. */
  speed: number; steer: number; accel: number; lat: number;
  brake: boolean; night: boolean; siren: boolean;
  /** A tank's turret, against its hull (radians); a helicopter's rotor, 0 stopped to 1 at flying speed. */
  turret?: number; rotor?: number;
}

/** Anything in the car park: it stands at its own middle, facing +x, and is told each frame what it is doing. */
export interface VehicleArt { group: THREE.Group; tris: number; update(dt: number, d: CarDrive): void }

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
    const bonL = L * s.bonnet, bootL = L * s.boot, midL = L - bonL - bootL, xMid = -L / 2 + bootL + midL / 2, xBoot = -L / 2 + bootL / 2;
    const flat = bonL < 0.12, bonTop = belt - s.bonnetDrop, bootTop = belt - s.bootDrop, WH = 0xffffff, tz = s.tz ?? 0.86;
    const plainBoot = bootL > 0.1 && !s.bed && !s.load;
    // where the axles are: a lorry has three, and long vehicles carry theirs further in from the ends
    const wx = L / 2 - (L < 1.6 ? 0.27 : 0.3);
    const axles = s.load ? [L / 2 - 0.36, -L / 2 + 0.34, -L / 2 + 0.78] : L > 2.3 ? [L / 2 - 0.55, -L / 2 + 0.62] : [wx, -wx];
    // a lorry's cab is lower than its load
    const cabTop = s.load ? top - 0.14 : top, cabH = cabTop - 0.03 - belt, cabW = W * 0.92;

    // ---- everything in the car's own paint: one mesh
    const pb = new Build();
    const two = new Build(); // second colours, bumpers' neighbours, arches, marks: one mesh in fixed colours
    pb.box((s.load ? L - bootL : L) * 0.98, 0.07, W + 0.02, s.load ? bootL / 2 : 0, 0.135, 0, WH, { tone: 0.7 });   // the sill, a tone darker
    pb.box(midL, belt - y0, W, xMid, (belt + y0) / 2, 0, WH);
    if (!flat) pb.box(bonL, bonTop - y0, W * 0.96, L / 2 - bonL / 2, (bonTop + y0) / 2, 0, WH);
    if (plainBoot) pb.box(bootL, bootTop - y0, W * 0.96, xBoot, (bootTop + y0) / 2, 0, WH);
    if (s.bed) {
      // an open bed: a floor, two low sides and a tailgate, dark inside, and something carried in it
      pb.box(bootL, 0.1, W * 0.96, xBoot, y0 + 0.05, 0, WH);
      for (const z of [-1, 1]) pb.box(bootL, bootTop - y0, 0.05, xBoot, (bootTop + y0) / 2, z * (W * 0.48 - 0.025), WH);
      pb.box(0.05, bootTop - y0, W * 0.96, -L / 2 + 0.025, (bootTop + y0) / 2, 0, WH);
      two.box(bootL - 0.06, 0.012, W * 0.96 - 0.1, xBoot + 0.02, y0 + 0.106, 0, 0x2b2d31);
      two.box(0.3, 0.2, 0.3, xBoot + 0.1, y0 + 0.21, -0.12, 0x9b7a4c).box(0.2, 0.14, 0.2, xBoot - 0.16, y0 + 0.18, 0.16, 0x55606a);
    }
    if (s.load) {
      // a load box on a bare chassis, standing clear of the cab
      const ll = bootL - 0.08, lx = -L / 2 + ll / 2, lb = y0 + 0.1;
      two.box(bootL + 0.1, 0.1, W * 0.7, xBoot + 0.05, y0 + 0.05, 0, PAL.trim);
      pb.box(ll, top - lb, W, lx, (top + lb) / 2, 0, WH, { tone: 0.9 }).box(ll + 0.03, 0.03, W + 0.03, lx, top - 0.015, 0, WH);
      for (const k of [0.25, 0.5, 0.75]) pb.box(0.04, top - lb - 0.06, W + 0.022, -L / 2 + ll * k, (top + lb) / 2, 0, WH, { tone: 0.78 });
    }
    two.box(0.06, 0.08, W * 0.98, -L / 2 - 0.012, 0.19, 0, PAL.trim);                           // rear bumper
    two.box(0.02, 0.06, W * 0.5, L / 2 + 0.004, flat ? y0 + 0.14 : bonTop - 0.07, 0, PAL.trim); // grille
    for (const ax of axles) two.box(0.36, 0.13, W + 0.03, ax, 0.2, 0, PAL.trim);                // dark over each wheel
    const glass = new Build(), roof = new Build();
    const roofCol = s.panda ? 0xf2f2f2 : WH;
    let roofX = xMid - s.roofShift, roofLen = (midL - 0.02) * s.roofK, barX = roofX;
    if (s.tall) {
      // a van: a tall box to the back, and a short glass cab whose front slopes
      const cabL = L * (s.cab ?? 0.22), backL = midL - cabL, xb = -L / 2 + backL / 2, xc = -L / 2 + backL + cabL / 2, tk = 0.62;
      pb.box(backL, top - belt, W, xb, (top + belt) / 2, 0, WH);
      glass.box(cabL, cabH, cabW, xc, cabH / 2, 0, PAL.glass, { tx: tk, tz: 0.9, dx: -cabL / 2 * (1 - tk) });
      roof.box(cabL * tk + 0.01, 0.03, cabW * 0.9 + 0.02, xc - cabL / 2 * (1 - tk), cabH + 0.015, 0, WH);
      if (s.ribs) for (const k of [0.3, 0.7]) pb.box(0.05, 0.016, W * 0.86, -L / 2 + backL * k, top + 0.008, 0, WH, { tone: 0.8 }); // ribs across the roof
      two.box(0.02, (top - belt) * 0.5, W * 0.7, -L / 2 - 0.003, belt + (top - belt) * 0.5, 0, PAL.glass);                         // the back doors' glass
      roofX = xb; roofLen = backL; barX = -L / 2 + backL - 0.2;
    } else {
      glass.box(midL - 0.02, cabH, cabW, xMid, cabH / 2, 0, PAL.glass, { tx: s.roofK, tz, dx: -s.roofShift });
      roof.box(roofLen + 0.02, 0.03, cabW * tz + 0.02, roofX, cabH + 0.015, 0, roofCol);
      if (s.windows) { for (let k = 1; k < s.windows; k++) roof.box(0.07, cabH, cabW + 0.014, xMid - midL / 2 + (k * midL) / s.windows, cabH / 2, 0, roofCol, { tz }); }
      else roof.box(0.05, cabH, cabW + 0.014, xMid - s.roofShift * 0.5, cabH / 2, 0, roofCol, { tz, dx: -s.roofShift * 0.5 }); // the pillar between the doors
    }
    // ---- what names it from above
    const stripeZ = s.stripes === 2 ? [-0.14, 0.14] : s.stripes === 1 ? [0] : [], stripeW = s.stripes === 2 ? 0.12 : 0.14, STRIPE = 0xf5f1e6;
    for (const z of stripeZ) { two.box(roofLen + 0.03, 0.01, stripeW, roofX, cabTop + 0.005, z, STRIPE); if (plainBoot) two.box(bootL - 0.04, 0.01, stripeW, xBoot, bootTop + 0.005, z, STRIPE); }
    if (s.sign) {
      for (let k = 0; k < 6; k++) two.box(0.07, 0.055, W + 0.026, xMid - 0.385 + k * 0.14 + 0.035, y0 + (belt - y0) * 0.62, 0, 0x111111);
      two.box(0.1, 0.03, 0.3, roofX, top + 0.015, 0, PAL.trim);
      this.sign = new THREE.Mesh(new Build().box(0.12, 0.07, 0.34, roofX, top + 0.06, 0, WH).geometry(), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }));
      this.lights.add(this.sign);
    }
    if (s.panda) two.box(midL * 0.8, (belt - y0) * 0.66, W + 0.026, xMid, y0 + (belt - y0) * 0.52, 0, 0xf2f2f2);                    // white doors
    if (s.band !== undefined) two.box(L * 0.9, 0.07, W + 0.026, -L * 0.02, y0 + (belt - y0) * 0.7, 0, s.band);
    if (s.hatch) { for (const k of s.windows ? [-0.22, 0.2] : [-0.12]) two.box(0.34, 0.02, 0.4, roofX + L * k, top + 0.01, 0, 0x8d99a6); }
    if (s.bar) {
      two.box(0.1, 0.03, W * 0.62, barX, top + 0.015, 0, PAL.trim);
      const bar = (c: number, z: number) => { const m = new THREE.Mesh(new Build().box(0.13, 0.07, 0.22, barX, top + 0.06, z, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: c })); this.lights.add(m); return m; };
      this.sirenR = bar(PAL.sirenR, -0.13); this.sirenB = bar(PAL.sirenB, 0.13);
      this.poolR = new THREE.Mesh(SIREN_R, ADD); this.poolB = new THREE.Mesh(SIREN_B, ADD);
      this.poolR.scale.setScalar(1.7); this.poolB.scale.setScalar(1.7);
      this.poolR.position.set(0, 0.02, -1.1); this.poolB.position.set(0, 0.02, 1.1);
      this.group.add(this.poolR, this.poolB);
    }
    if (s.spoiler) {
      for (const z of [-1, 1]) pb.box(0.04, 0.08, 0.04, -L / 2 + 0.07, bootTop + 0.04, z * W * 0.34, WH, { tone: 0.8 });
      pb.box(0.09, 0.02, W * 0.92, -L / 2 + 0.06, bootTop + 0.09, 0, WH);
    }
    add(this.body, pb, paint);
    this.trim = add(this.body, two);
    this.topG.position.y = belt; this.body.add(this.topG);
    add(this.topG, glass, this.glassMat); add(this.topG, roof, s.panda ? SOLID : paint);
    // the bonnet's lid is its own piece, hinged at the back, so that a damaged car can stand it open
    this.lidG.position.set(L / 2 - bonL + 0.01, bonTop, 0); this.body.add(this.lidG);
    if (!flat) {
      const own = !!s.stripes, ll = bonL - 0.05;
      const lid = new Build().box(ll, 0.025, W * 0.9, ll / 2, 0.0125, 0, own ? color : WH, { tone: 0.94 });
      for (const z of stripeZ) lid.box(ll - 0.01, 0.01, stripeW, ll / 2, 0.03, z, STRIPE);
      if (s.scoop) lid.box(ll * 0.5, 0.05, 0.24, ll * 0.45, 0.05, 0, 0x16181b, { tx: 0.8, tz: 0.8 });
      add(this.lidG, lid, own ? SOLID : paint);
    }
    this.bumper = add(this.body, new Build().box(0.06, 0.08, W * 0.98, L / 2 + 0.012, 0.19, 0, PAL.trim));
    // panels that go a tone darker and sit out of line once the car has taken a beating
    const db = new Build().box(midL * 0.42, (belt - y0) * 0.7, 0.02, xMid + 0.05, y0 + (belt - y0) * 0.5, W / 2 + 0.006, WH, { tone: 0.62, ry: 0.03 });
    if (plainBoot) db.box(bootL * 0.8, 0.02, W * 0.5, xBoot, bootTop + 0.006, -W * 0.15, WH, { tone: 0.62, rx: 0.04 });
    add(this.dents, db, paint); this.dents.visible = false; this.body.add(this.dents);

    // ---- lights: they wrap a little on to the top so they are seen from above
    this.body.add(this.lights);
    const tailY = s.load ? y0 + 0.13 : s.tall ? belt + 0.08 : s.bed ? bootTop - 0.05 : plainBoot ? bootTop - 0.028 : belt - 0.03;
    for (const z of [-1, 1]) {
      const hm = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); this.head.push(hm);
      this.lights.add(new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, L / 2 - 0.02, flat ? belt - 0.07 : bonTop - 0.028, z * (W * 0.48 - 0.11), 0xffffff).geometry(), hm));
      const tl = new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, 0, 0, 0, 0xffffff).geometry(), this.tailMat);
      tl.position.set(-L / 2 + 0.02, tailY, z * (W * 0.48 - 0.11));
      this.lights.add(tl); this.tails.push(tl);
    }
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.visible = false; this.group.add(this.fan);

    // ---- wheels: eight-sided, with a paler hub, and 0.04 proud of the body
    const ww = L > 2.3 ? 0.15 : 0.12;
    const wb = new Build().prism(8, WR * 2, ww, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.15, 0.02, 0, 0, ww / 2 + 0.005, PAL.hub, { rx: Math.PI / 2 });
    const wgeo = wb.geometry();
    axles.forEach((ax, ai) => { for (const z of [-1, 1]) {
      const steer = new THREE.Group(), spin = new THREE.Mesh(wgeo, SOLID);
      spin.castShadow = true;
      steer.position.set(ax, WR, z * (W / 2 + 0.04 - ww / 2));
      if (z < 0) steer.rotation.y = Math.PI; // (the hub faces outwards on both sides)
      steer.userData.base = steer.rotation.y;
      steer.add(spin); this.group.add(steer);
      this.wheels.push({ steer, spin, front: ai === 0, side: z });
      this.tris += wb.tris;
    } });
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

/** A motorbike or a bicycle, and its rider. */
export class BikeArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private lean = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = []; private legs: THREE.Mesh[] = [];
  private headMat = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private fan: THREE.Mesh; private roll = 0; private wr: number; private t = 0;
  constructor(color: number, shirt: number, private cycle = false) {
    const L = cycle ? 0.95 : 1.15, wr = this.wr = cycle ? 0.14 : 0.15, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    this.group.add(this.lean);
    const wgeo = (cycle ? new Build().prism(8, wr * 2, 0.04, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.2, 0.045, 0, 0, 0, 0xbfc5ca, { rx: Math.PI / 2 }).prism(6, 0.05, 0.07, 0, 0, 0, PAL.iron, { rx: Math.PI / 2 })
      : new Build().prism(8, wr * 2, 0.1, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.13, 0.11, 0, 0, 0, PAL.hub, { rx: Math.PI / 2 })).geometry();
    const rear = new THREE.Mesh(wgeo, SOLID); rear.position.set(-L / 2 + wr, wr, 0); rear.castShadow = true; this.lean.add(rear);
    this.fork.position.set(L / 2 - 0.2, 0.34, 0); this.lean.add(this.fork);
    const front = new THREE.Mesh(wgeo, SOLID); front.position.set(0.2 - wr, wr - 0.34, 0); front.castShadow = true; this.fork.add(front);
    this.wheels = [rear, front];
    if (cycle) {
      // a frame of thin tubes, a saddle and bars, and somebody sitting up on it with their feet going round
      add(this.fork, new Build().box(0.035, 0.36, 0.035, 0.0, 0, 0, color, { rz: -0.3 }).box(0.035, 0.035, 0.4, -0.06, 0.2, 0, PAL.trim));
      add(this.lean, new Build().box(0.5, 0.035, 0.035, -0.02, 0.38, 0, color, { rz: 0.06 }).box(0.5, 0.035, 0.035, -0.02, 0.26, 0, color, { rz: 0.5 }).box(0.035, 0.3, 0.035, -0.2, 0.33, 0, color, { rz: 0.2 })
        .box(0.3, 0.03, 0.03, -0.33, 0.2, 0, color, { rz: -0.3 }).box(0.18, 0.04, 0.1, -0.24, 0.5, 0, 0x3a2a1c)
        .box(0.2, 0.26, 0.3, -0.2, 0.68, 0, shirt, { dx: 0.05 }).box(0.19, 0.19, 0.19, -0.13, 0.92, 0, PAL.skin[2]).box(0.2, 0.045, 0.2, -0.132, 1.03, 0, PAL.hair[0]).box(0.05, 0.14, 0.2, -0.22, 0.95, 0, PAL.hair[0])
        .box(0.3, 0.06, 0.07, 0.03, 0.66, 0.16, shirt, { rz: -0.5 }).box(0.3, 0.06, 0.07, 0.03, 0.66, -0.16, shirt, { rz: -0.5 }));
      for (const z of [-1, 1]) { const leg = add(this.lean, new Build().box(0.09, 0.3, 0.09, 0.02, -0.15, 0, PAL.vest).box(0.14, 0.04, 0.08, 0.04, -0.31, 0, PAL.shoe)); leg.position.set(-0.18, 0.52, z * 0.09); this.legs.push(leg); }
    } else {
      add(this.fork, new Build().box(0.05, 0.34, 0.05, 0.0, -0.02, 0, PAL.iron, { rz: -0.3 }).box(0.05, 0.04, 0.46, -0.06, 0.18, 0, PAL.trim).box(0.2, 0.03, 0.12, 0.05, -0.03, 0, color));
      this.fork.add(new THREE.Mesh(new Build().box(0.05, 0.08, 0.1, 0.02, 0.12, 0, 0xffffff).geometry(), this.headMat));
      add(this.lean, new Build().box(0.34, 0.16, 0.15, 0, 0.21, 0, PAL.iron).box(0.36, 0.06, 0.2, -0.18, 0.46, 0, PAL.trim).box(0.3, 0.04, 0.05, -0.3, 0.17, 0.09, 0x9aa0a6)
        .box(0.3, 0.13, 0.2, 0.08, 0.4, 0, color).box(0.22, 0.04, 0.13, -0.38, 0.34, 0, color, { tone: 0.85 })
        // the rider: astride, leaning forward, hands on the bars
        .box(0.26, 0.12, 0.3, -0.1, 0.52, 0, PAL.vest).box(0.2, 0.26, 0.32, -0.12, 0.7, 0, shirt, { dx: 0.06 }).box(0.2, 0.2, 0.2, -0.02, 0.94, 0, 0x1c1c1c)
        .box(0.3, 0.06, 0.07, 0.12, 0.72, 0.17, shirt, { rz: -0.35 }).box(0.3, 0.06, 0.07, 0.12, 0.72, -0.17, shirt, { rz: -0.35 }));
      this.lean.add(new THREE.Mesh(new Build().box(0.05, 0.06, 0.1, -L / 2 + 0.06, 0.38, 0, 0xffffff).geometry(), this.tailMat));
    }
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.scale.set(0.8, 1, 0.6); this.group.add(this.fan);
  }
  update(dt: number, d: CarDrive) {
    this.t += dt * Math.max(0.6, Math.abs(d.speed));
    for (const w of this.wheels) w.rotation.z -= (d.speed / this.wr) * dt;
    this.fork.rotation.y = -d.steer * 0.4;
    this.roll = ease(this.roll, clamp(d.lat * 0.045, -0.5, 0.5), dt, 0.12);
    this.lean.rotation.x = this.roll;
    // (a cyclist's legs go round: one up as the other goes down)
    this.legs.forEach((l, i) => { const a = this.t * 2.2 + i * Math.PI; l.rotation.z = 0.5 + Math.sin(a) * 0.45; l.position.y = 0.52 + Math.cos(a) * 0.03; });
    this.headMat.color.setHex(d.night ? PAL.headlight : PAL.headlightOff);
    this.tailMat.color.setHex(d.brake ? PAL.brake : d.night ? PAL.tail : PAL.tailOff);
    this.fan.visible = d.night && !this.cycle;
  }
}

/** A tank: a wide hull on tracks, and a turret with a long gun that turns apart from it. */
export class TankArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private turret = new THREE.Group(); private rollers: THREE.Mesh[] = [];
  constructor(color: number) {
    const L = 2.3, W = 1.2, add = (p: THREE.Object3D, b: Build) => { const m = b.mesh(); p.add(m); this.tris += b.tris; return m; };
    const dark = new THREE.Color(color).multiplyScalar(0.72).getHex(), b = new Build();
    for (const z of [-1, 1]) {
      // each track: a dark band round a row of road wheels, with a guard over it
      b.box(L * 0.96, 0.26, 0.24, 0, 0.14, z * (W / 2 - 0.12), 0x16181b).box(L * 0.9, 0.04, 0.3, 0, 0.3, z * (W / 2 - 0.13), color);
      b.box(0.14, 0.26, 0.24, L * 0.48 + 0.03, 0.17, z * (W / 2 - 0.12), 0x16181b, { rz: -0.5 }).box(0.14, 0.26, 0.24, -L * 0.48 - 0.03, 0.17, z * (W / 2 - 0.12), 0x16181b, { rz: 0.5 });
    }
    b.box(L * 0.92, 0.26, W - 0.5, 0, 0.27, 0, color).box(L * 0.7, 0.16, W - 0.36, -0.06, 0.46, 0, color, { tx: 0.86, tz: 0.9 });
    b.box(0.5, 0.2, W - 0.5, L * 0.4, 0.33, 0, dark, { tx: 0.3, dx: -0.2 });                      // the sloping front plate
    b.box(0.3, 0.02, 0.5, -L * 0.3, 0.55, 0, 0x16181b).box(0.06, 0.1, 0.06, -L * 0.44, 0.5, 0.3, 0x16181b); // engine grille, exhaust
    add(this.group, b);
    const wgeo = new Build().prism(8, 0.22, 0.02, 0, 0, 0, 0x3a3f45, { rx: Math.PI / 2 }).prism(6, 0.09, 0.025, 0, 0, 0, dark, { rx: Math.PI / 2 }).geometry();
    for (const z of [-1, 1]) for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(-L * 0.38 + k * L * 0.19, 0.13, z * (W / 2 + 0.008)); this.group.add(w); this.rollers.push(w); }
    this.turret.position.set(-0.05, 0, 0); this.group.add(this.turret);
    add(this.turret, new Build().prism(8, 0.74, 0.2, 0, 0.64, 0, color, { tx: 0.82, tz: 0.82 }).prism(6, 0.22, 0.07, -0.12, 0.775, 0.14, dark)
      .prism(6, 0.1, 1.05, 0.82, 0.65, 0, dark, { rz: -Math.PI / 2 }).prism(6, 0.15, 0.14, 1.32, 0.65, 0, 0x16181b, { rz: -Math.PI / 2 }).box(0.3, 0.14, 0.3, 0.32, 0.64, 0, dark)
      .box(0.03, 0.3, 0.03, -0.26, 0.9, -0.2, 0x16181b));
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.rollers) w.rotation.z -= (d.speed / 0.11) * dt;
    this.turret.rotation.y = -(d.turret ?? 0);
  }
}

/** A helicopter: a pod with a glass nose, a tail boom and fin, skids, and rotors that blur into a disc at speed. */
export class HeliArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private rotor = new THREE.Group(); private tail = new THREE.Group(); private blades: THREE.Mesh; private disc: THREE.Mesh; private red: THREE.MeshBasicMaterial; private t = 0;
  constructor(color: number) {
    const L = 2.3, W = 0.9, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    const b = new Build(), dark = new THREE.Color(color).multiplyScalar(0.75).getHex();
    b.box(L * 0.42, 0.5, W * 0.8, L * 0.1, 0.5, 0, color, { tx: 0.8, tz: 0.74 });                                  // the pod
    b.box(L * 0.22, 0.4, W * 0.7, L * 0.37, 0.46, 0, PAL.glass, { tx: 0.35, tz: 0.7, dx: -0.1 });                  // glass nose
    for (const z of [-1, 1]) b.box(L * 0.2, 0.2, 0.02, L * 0.14, 0.56, z * (W * 0.37), PAL.glass, { rx: z * 0.12 }); // side windows
    b.box(L * 0.5, 0.14, 0.16, -L * 0.3, 0.6, 0, color, { rz: 0.05, tx: 1, tz: 0.6 });                              // tail boom
    b.box(0.2, 0.46, 0.05, -L * 0.5, 0.82, 0, dark, { tx: 0.5, dx: -0.06 }).box(0.24, 0.04, 0.4, -L * 0.44, 0.66, 0, dark); // fin and tailplane
    b.box(0.5, 0.14, 0.4, L * 0.06, 0.8, 0, dark, { tx: 0.7, tz: 0.7 }).prism(6, 0.1, 0.14, L * 0.08, 0.92, 0, 0x2b2b2b); // engine hump and mast
    for (const z of [-1, 1]) {
      b.box(L * 0.52, 0.04, 0.05, L * 0.1, 0.03, z * W * 0.44, 0x16181b).box(0.12, 0.04, 0.05, L * 0.1 + L * 0.28, 0.06, z * W * 0.44, 0x16181b, { rz: 0.5 });
      for (const x of [-1, 1]) b.box(0.04, 0.26, 0.04, L * 0.1 + x * L * 0.14, 0.15, z * W * 0.4, 0x16181b, { rx: z * -0.2 });
    }
    b.box(0.36, 0.07, 0.07, L * 0.42, 0.24, 0, 0x111111);                                                           // nose gun
    add(this.group, b);
    this.red = new THREE.MeshBasicMaterial({ color: 0x5a1616 });
    this.group.add(new THREE.Mesh(new Build().box(0.05, 0.05, 0.05, -L * 0.5, 1.06, 0, 0xffffff).geometry(), this.red));
    this.rotor.position.set(L * 0.08, 0.99, 0); this.group.add(this.rotor);
    this.blades = add(this.rotor, new Build().box(2.86, 0.025, 0.15, 0, 0, 0, 0x15181c).box(0.15, 0.025, 2.86, 0, 0.001, 0, 0x15181c).prism(6, 0.2, 0.05, 0, 0, 0, 0x2b2b2b));
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1.43, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15181c, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
    this.rotor.add(this.disc);
    this.tail.position.set(-L * 0.5, 0.82, 0.06); this.group.add(this.tail);
    add(this.tail, new Build().box(0.5, 0.06, 0.02, 0, 0, 0, 0x15181c).box(0.06, 0.5, 0.02, 0, 0, 0.001, 0x15181c));
  }
  update(dt: number, d: CarDrive) {
    const r = d.rotor ?? 0; this.t += dt;
    this.rotor.rotation.y += r * dt * 34; this.tail.rotation.z += r * dt * 50;
    // at speed the blades are a blur: a faint disc, and the blades themselves barely there
    this.disc.visible = r > 0.5; (this.blades.material as THREE.Material).visible = true; this.blades.scale.set(1, 1, 1);
    this.blades.visible = r <= 0.5 || Math.floor(this.t * 30) % 2 === 0;
    this.red.color.setHex(d.night && Math.floor(this.t * 1.5) % 2 === 0 ? 0xff2222 : 0x5a1616);
  }
}

/** The vehicles made so far, in the order of the game's own list, with the number each has there and a colour to show it in. */
export const VEHICLES: { key: string; name: string; type: number; color: number; make: (color: number) => VehicleArt }[] = [
  ...(['compact', 'sedan', 'taxi', 'sports', 'muscle', 'pickup', 'van', 'bus', 'truck', 'cop', 'swat'] as const).map((key, type) => ({
    key, name: SPECS[key].name, type, color: [0x27ae60, 0xc0392b, 0xf1c40f, 0xe74c3c, 0x1f618d, 0xd35400, 0xecf0f1, 0x2e86c1, 0x784212, 0x1b2631, 0x17202a][type], make: (c: number) => new CarArt(SPECS[key], c) as VehicleArt })),
  { key: 'tank', name: 'Tank', type: 11, color: 0x4b5320, make: c => new TankArt(c) },
  { key: 'moto', name: 'Motorbike', type: 12, color: 0xc0392b, make: c => new BikeArt(c, 0x9aa5b1) },
  { key: 'bicycle', name: 'Bicycle', type: 13, color: 0x2ecc71, make: c => new BikeArt(c, 0x3498db, true) },
  { key: 'heli', name: 'Helicopter', type: 14, color: 0xb03a2e, make: c => new HeliArt(c) },
];
