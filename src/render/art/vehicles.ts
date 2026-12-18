// Vehicles at the new level of detail (docs/ART_DIRECTION.md sections 8 and 9). Every ordinary
// car is the same handful of parts in different proportions: a lower body with a bonnet and a
// boot that sit lower than the cabin, a tapered glass cabin, a roof in the car's own paint,
// bumpers, and four wheels that stand a little proud of the body so they show from above.
//
// Forward is +x, up is +y. Sizes are the simulation's own (src/sim/data/vehicles.ts).
import * as THREE from 'three';
import { Build, SOLID, DEG, clamp, ease } from './shapes';
import { PAL } from './palette';
import { Figure, Look } from './people';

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
  /** A work van's roof rack and ladder; an armoured police van's ram bar, steps, slit windows and roof marks. */
  rack?: boolean; armour?: boolean;
}

const SEDAN = { bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03 };
export const SPECS: Record<string, CarSpec> = {
  compact: { name: 'Compact', L: 1.5, W: 0.78, H: 0.5, bonnet: 0.24, boot: 0.04, bonnetDrop: 0.06, bootDrop: 0.02, belt: 0.5, roofK: 0.8, roofShift: 0.03 },
  sedan: { name: 'Sedan', L: 1.75, W: 0.82, H: 0.5, ...SEDAN },
  taxi: { name: 'Taxi', L: 1.75, W: 0.82, H: 0.52, ...SEDAN, sign: true },
  sports: { name: 'Sports', L: 1.7, W: 0.8, H: 0.42, bonnet: 0.4, boot: 0.22, bonnetDrop: 0.05, bootDrop: 0.03, belt: 0.52, roofK: 0.58, roofShift: 0.07, stripes: 1, spoiler: true },
  muscle: { name: 'Muscle', L: 1.8, W: 0.85, H: 0.46, bonnet: 0.37, boot: 0.2, bonnetDrop: 0.04, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.06, stripes: 2, scoop: true },
  pickup: { name: 'Pickup', L: 1.85, W: 0.85, H: 0.55, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true },
  van: { name: 'Van', L: 1.95, W: 0.9, H: 0.72, bonnet: 0.13, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, ribs: true, rack: true },
  bus: { name: 'Bus', L: 3.2, W: 1.0, H: 0.85, bonnet: 0, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, band: 0xf2f2f2, hatch: true },
  truck: { name: 'Truck', L: 2.6, W: 1.0, H: 0.8, bonnet: 0.1, boot: 0.63, bonnetDrop: 0.12, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: true },
  cop: { name: 'Police car', L: 1.8, W: 0.84, H: 0.5, ...SEDAN, bar: true, panda: true },
  swat: { name: 'Armed response van', L: 2.1, W: 0.95, H: 0.75, bonnet: 0.13, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, bar: true, band: 0xf2f2f2, hatch: true, armour: true },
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
  private roll = 0; private pitch = 0; private by = 0; private bv = 0; private st = 0; private t = Math.random() * 10; private lidBase = 0;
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
    // the bonnet slopes down to the front, and the boot a little to the back
    const SLOPE = s.tall || s.load ? 0.05 : 0.03, big = L > 2.3, DARK = 0x16181b;

    // ---- everything in the car's own paint: one mesh
    const pb = new Build();
    const two = new Build(); // second colours, bumpers' neighbours, arches, marks: one mesh in fixed colours
    pb.box((s.load ? L - bootL : L) * 0.98, 0.07, W + 0.02, s.load ? bootL / 2 : 0, 0.135, 0, WH, { tone: 0.7 });   // the sill, a tone darker
    pb.box(midL, belt - y0, W, xMid, (belt + y0) / 2, 0, WH);
    if (!flat) pb.box(bonL, bonTop - y0, W * 0.96, L / 2 - bonL / 2, (bonTop + y0) / 2, 0, WH, { drop: SLOPE });
    if (plainBoot) pb.box(bootL, bootTop - y0, W * 0.96, xBoot, (bootTop + y0) / 2, 0, WH, { dropBack: 0.02 });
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
      pb.box(ll, top - lb, W, lx, (top + lb) / 2, 0, WH, { tone: 0.9 });
      two.box(ll + 0.03, 0.045, W + 0.03, lx, top - 0.02, 0, 0xcfc8b8);                                               // a canvas top, roped down
      for (const k of [0.2, 0.5, 0.8]) two.box(0.03, 0.05, W + 0.045, -L / 2 + ll * k, top - 0.02, 0, 0x7a6a4c);
      two.prism(6, 0.07, 0.6, -L / 2 + bootL - 0.01, lb + 0.3, W * 0.33, 0xbfc5ca).prism(6, 0.085, 0.06, -L / 2 + bootL - 0.01, lb + 0.62, W * 0.33, DARK); // the exhaust stack behind the cab
      for (const z of [-1, 1]) two.prism(8, 0.17, 0.34, -L * 0.03, 0.2, z * (W / 2 - 0.06), 0xbfc5ca, { rz: -Math.PI / 2 });                           // fuel tanks
      two.box(0.012, (top - lb) * 0.85, 0.02, -L / 2 - 0.004, (top + lb) / 2, 0, DARK);                              // the join of the back doors
      for (const k of [0.25, 0.5, 0.75]) pb.box(0.04, top - lb - 0.06, W + 0.022, -L / 2 + ll * k, (top + lb) / 2, 0, WH, { tone: 0.78 });
    }
    two.box(0.06, 0.08, W * 0.98, -L / 2 - 0.012, 0.19, 0, PAL.trim);                           // rear bumper
    two.box(0.02, 0.06, W * 0.5, L / 2 + 0.004, flat ? y0 + 0.14 : bonTop - 0.07, 0, PAL.trim); // grille
    for (const ax of axles) two.box(0.36, 0.13, W + 0.03, ax, 0.2, 0, PAL.trim);                // dark over each wheel
    const glass = new Build(), roof = new Build();
    const roofCol = s.panda ? 0xf2f2f2 : WH;
    let roofX = xMid - s.roofShift, roofLen = (midL - 0.02) * s.roofK, barX = roofX, cabFront = xMid + midL / 2;
    if (s.tall) {
      // a van: a tall box to the back, and a short glass cab whose front slopes
      const cabL = L * (s.cab ?? 0.22), backL = midL - cabL, xb = -L / 2 + backL / 2, xc = -L / 2 + backL + cabL / 2, tk = 0.62;
      pb.box(backL, top - belt, W, xb, (top + belt) / 2, 0, WH);
      glass.box(cabL, cabH, cabW, xc, cabH / 2, 0, PAL.glass, { tx: tk, tz: 0.9, dx: -cabL / 2 * (1 - tk) });
      roof.box(cabL * tk + 0.01, 0.03, cabW * 0.9 + 0.02, xc - cabL / 2 * (1 - tk), cabH + 0.015, 0, WH);
      if (s.ribs) for (const k of [0.3, 0.7]) pb.box(0.05, 0.016, W * 0.86, -L / 2 + backL * k, top + 0.008, 0, WH, { tone: 0.8 }); // ribs across the roof
      two.box(0.02, (top - belt) * 0.5, W * 0.7, -L / 2 - 0.003, belt + (top - belt) * 0.5, 0, PAL.glass);                         // the back doors' glass
      roofX = xb; roofLen = backL; barX = -L / 2 + backL - 0.2; cabFront = xc + cabL / 2;
      two.box(backL * 0.55, 0.012, W + 0.012, xb + backL * 0.18, belt + (top - belt) * 0.82, 0, DARK);               // the rail the side door slides on
      two.box(0.012, (top - y0) * 0.8, W + 0.012, xb + backL * 0.42, y0 + (top - y0) * 0.45, 0, DARK);
      two.box(0.012, (top - y0) * 0.78, 0.02, -L / 2 - 0.004, y0 + (top - y0) * 0.45, 0, DARK);                      // the join of the back doors
      if (s.rack) {
        // a roof rack with a ladder on it
        for (const z of [-1, 1]) two.box(backL * 0.86, 0.02, 0.03, xb, top + 0.06, z * W * 0.33, 0x2b2f33);
        for (const k of [-0.36, 0, 0.36]) two.box(0.03, 0.05, W * 0.7, xb + backL * k, top + 0.035, 0, 0x2b2f33);
        for (const z of [-0.16, 0.02]) two.box(backL * 0.74, 0.02, 0.02, xb, top + 0.08, z, 0xbfc5ca);
        for (let k = 0; k < 6; k++) two.box(0.02, 0.018, 0.18, xb - backL * 0.33 + k * backL * 0.132, top + 0.08, -0.07, 0xbfc5ca);
      }
      if (s.armour) {
        // armour: a ram bar, steps along the sides, slits for windows, a spotlight, and white bars on the roof to be known from the air
        two.box(0.05, 0.2, W * 0.74, L / 2 + 0.08, 0.26, 0, DARK).box(0.1, 0.04, 0.04, L / 2 + 0.04, 0.2, W * 0.3, DARK).box(0.1, 0.04, 0.04, L / 2 + 0.04, 0.2, -W * 0.3, DARK);
        two.box(L * 0.5, 0.03, W + 0.16, -L * 0.06, 0.125, 0, DARK);
        for (const k of [-0.22, 0.14]) two.box(0.3, 0.07, W + 0.014, xb + backL * k, belt + (top - belt) * 0.5, 0, PAL.glass);
        for (const z of [-1, 1]) two.box(backL * 0.5, 0.012, 0.09, xb - backL * 0.12, top + 0.006, z * 0.2, 0xf2f2f2);
        two.box(0.08, 0.06, 0.08, -L / 2 + backL - 0.05, top + 0.03, W * 0.3, 0xdfe6e9);
      }
    } else {
      glass.box(midL - 0.02, cabH, cabW, xMid, cabH / 2, 0, PAL.glass, { tx: s.roofK, tz, dx: -s.roofShift });
      roof.box(roofLen + 0.02, 0.03, cabW * tz + 0.02, roofX, cabH + 0.015, 0, roofCol);
      if (s.windows) { for (let k = 1; k < s.windows; k++) roof.box(0.07, cabH, cabW + 0.014, xMid - midL / 2 + (k * midL) / s.windows, cabH / 2, 0, roofCol, { tz }); }
      else roof.box(0.05, cabH, cabW + 0.014, xMid - s.roofShift * 0.5, cabH / 2, 0, roofCol, { tz, dx: -s.roofShift * 0.5 }); // the pillar between the doors
    }
    // ---- the small things every vehicle has: mirrors, number plates, indicators, the line of a door
    for (const z of [-1, 1]) {
      if (big) two.box(0.04, 0.14, 0.05, cabFront - 0.03, belt + 0.1, z * (W / 2 + 0.05), DARK).box(0.03, 0.02, 0.07, cabFront - 0.03, belt + 0.05, z * (W / 2 + 0.02), DARK);
      else two.box(0.05, 0.05, 0.07, cabFront - 0.09, belt + 0.035, z * (W / 2 + 0.02), DARK);
      two.box(0.06, 0.05, 0.045, L / 2 - 0.03, (flat ? belt - 0.07 : bonTop - 0.028 - SLOPE), z * (flat ? W / 2 - 0.01 : W * 0.48), 0xff9f1c);
    }
    two.box(0.012, 0.05, 0.2, -L / 2 - 0.046, 0.19, 0, 0xf2f2f2);
    if (!s.tall && !s.windows) two.box(0.012, (belt - y0) * 0.78, W + 0.012, xMid - s.roofShift * 0.3, y0 + (belt - y0) * 0.5, 0, DARK);
    if (s.load) {
      // a wind deflector on the cab roof, and three amber lights along its front edge
      roof.box(roofLen * 0.7, 0.09, cabW * tz * 0.9, roofX - 0.04, cabH + 0.07, 0, WH, { drop: 0.08, tz: 0.85 });
      for (const z of [-0.2, 0, 0.2]) two.box(0.03, 0.025, 0.05, roofX + roofLen * 0.42, cabTop + 0.012, z, 0xff9f1c);
    }
    if (s.windows) {
      // a bus: two doors on the kerb side, a cooling unit on the roof, the engine's grille at the back, and a lit board saying where it goes
      const dh = belt - y0 + cabH * 0.8;
      for (const k of [0.37, -0.04]) two.box(0.27, dh, 0.02, L * k, y0 + dh / 2 + 0.02, W / 2 + 0.006, DARK).box(0.012, dh, 0.022, L * k, y0 + dh / 2 + 0.02, W / 2 + 0.008, 0x8d99a6);
      two.box(0.85, 0.07, 0.5, -L * 0.14, top + 0.035, 0, 0xd9dde0).box(0.62, 0.012, 0.3, -L * 0.14, top + 0.076, 0, 0x2b2f33);
      two.box(0.02, 0.16, W * 0.6, -L / 2 - 0.004, y0 + 0.2, 0, DARK);
      this.lights.add(new THREE.Mesh(new Build().box(0.03, 0.08, W * 0.56, L / 2 - 0.012, top - 0.1, 0, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: 0xffb020 })));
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
    if (s.hatch) two.box(0.34, 0.02, 0.4, roofX + L * (s.windows ? 0.24 : -0.16), top + 0.01, 0, 0x8d99a6);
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
    this.lidBase = flat ? 0 : -Math.atan(SLOPE / bonL); this.lidG.rotation.z = this.lidBase;
    if (!flat) {
      const own = !!s.stripes, ll = bonL - 0.05;
      const lid = new Build().box(ll, 0.025, W * 0.9, ll / 2, 0.0125, 0, own ? color : WH, { tone: 0.94 });
      for (const z of stripeZ) lid.box(ll - 0.01, 0.01, stripeW, ll / 2, 0.03, z, STRIPE);
      if (s.scoop) lid.box(ll * 0.5, 0.05, 0.24, ll * 0.45, 0.05, 0, 0x16181b, { tx: 0.8, tz: 0.8 });
      add(this.lidG, lid, own ? SOLID : paint);
    }
    this.bumper = add(this.body, new Build().box(0.06, 0.08, W * 0.98, L / 2 + 0.012, 0.19, 0, PAL.trim).box(0.012, 0.05, 0.2, L / 2 + 0.046, 0.19, 0, 0xf2f2f2));
    // panels that go a tone darker and sit out of line once the car has taken a beating
    const db = new Build().box(midL * 0.42, (belt - y0) * 0.7, 0.02, xMid + 0.05, y0 + (belt - y0) * 0.5, W / 2 + 0.006, WH, { tone: 0.62, ry: 0.03 });
    if (plainBoot) db.box(bootL * 0.8, 0.02, W * 0.5, xBoot, bootTop + 0.006, -W * 0.15, WH, { tone: 0.62, rx: 0.04 });
    add(this.dents, db, paint); this.dents.visible = false; this.body.add(this.dents);

    // ---- lights: they wrap a little on to the top so they are seen from above
    this.body.add(this.lights);
    const tailY = s.load ? y0 + 0.13 : s.tall ? belt + 0.08 : s.bed ? bootTop - 0.05 : plainBoot ? bootTop - 0.028 : belt - 0.03;
    for (const z of [-1, 1]) {
      const hm = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); this.head.push(hm);
      this.lights.add(new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, L / 2 - 0.02, flat ? belt - 0.07 : bonTop - 0.028 - SLOPE, z * (W * 0.48 - 0.11), 0xffffff).geometry(), hm));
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
    this.lidG.rotation.z = this.lidBase + [0, 4, 25, 38][n] * DEG;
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

/** A motorbike or a bicycle, and its rider: a whole person, sitting, with their hands on the bars. */
export class BikeArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private lean = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = []; private rider: Figure;
  private headMat = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private fan: THREE.Mesh; private roll = 0; private wr: number;
  constructor(color: number, look: Look, private cycle = false) {
    const L = cycle ? 0.95 : 1.15, wr = this.wr = cycle ? 0.14 : 0.15, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    const CHROME = 0xbfc5ca, across = { rx: Math.PI / 2 }, along = { rz: -Math.PI / 2 };
    this.group.add(this.lean);
    const wgeo = (cycle ? new Build().prism(8, wr * 2, 0.04, 0, 0, 0, PAL.tyre, across).prism(8, 0.21, 0.045, 0, 0, 0, CHROME, across).prism(6, 0.05, 0.07, 0, 0, 0, PAL.iron, across)
      : new Build().prism(8, wr * 2, 0.11, 0, 0, 0, PAL.tyre, across).prism(6, 0.15, 0.115, 0, 0, 0, PAL.hub, across).prism(6, 0.06, 0.13, 0, 0, 0, PAL.iron, across)).geometry();
    const rear = new THREE.Mesh(wgeo, SOLID); rear.position.set(-L / 2 + wr, wr, 0); rear.castShadow = true; this.lean.add(rear);
    this.fork.position.set(L / 2 - 0.2, 0.34, 0); this.lean.add(this.fork);
    const front = new THREE.Mesh(wgeo, SOLID); front.position.set(0.2 - wr, wr - 0.34, 0); front.castShadow = true; this.fork.add(front);
    this.wheels = [rear, front];
    let seat: [number, number], grip: [number, number, number];
    if (cycle) {
      // a frame of thin tubes in the bike's colour, a saddle, a chain ring, dropped bars
      add(this.fork, new Build().box(0.03, 0.4, 0.03, 0.01, 0.02, 0.04, color, { rz: -0.3 }).box(0.03, 0.4, 0.03, 0.01, 0.02, -0.04, color, { rz: -0.3 }).box(0.03, 0.03, 0.38, -0.06, 0.24, 0, PAL.trim)
        .box(0.08, 0.03, 0.03, -0.03, 0.24, 0.18, PAL.trim).box(0.08, 0.03, 0.03, -0.03, 0.24, -0.18, PAL.trim));
      add(this.lean, new Build().box(0.5, 0.035, 0.035, 0, 0.42, 0, color, { rz: 0.04 }).box(0.52, 0.035, 0.035, 0.0, 0.29, 0, color, { rz: 0.55 }).box(0.035, 0.36, 0.035, -0.17, 0.33, 0, color, { rz: 0.22 })
        .box(0.3, 0.025, 0.025, -0.28, 0.22, 0.03, color, { rz: -0.28 }).box(0.3, 0.025, 0.025, -0.28, 0.22, -0.03, color, { rz: -0.28 }).box(0.3, 0.025, 0.025, -0.27, 0.15, 0.03, color)
        .box(0.2, 0.04, 0.1, -0.2, 0.52, 0, 0x3a2a1c, { tx: 0.6 }).prism(8, 0.13, 0.02, -0.12, 0.16, 0.05, CHROME, across).box(0.16, 0.02, 0.03, -0.12, 0.16, 0.07, PAL.iron));
      seat = [-0.16, 0.54]; grip = [0.3, 0.33, 0.17];
    } else {
      add(this.fork, new Build().box(0.045, 0.4, 0.045, 0.0, 0.0, 0.07, CHROME, { rz: -0.3 }).box(0.045, 0.4, 0.045, 0.0, 0.0, -0.07, CHROME, { rz: -0.3 })
        .box(0.04, 0.04, 0.5, -0.09, 0.26, 0, PAL.trim).box(0.26, 0.03, 0.12, 0.05, -0.02, 0, color, { drop: 0.03, dropBack: 0.03 })
        .box(0.1, 0.14, 0.2, 0.0, 0.14, 0, color, { tx: 0.6, tz: 0.8 }).box(0.04, 0.05, 0.05, -0.1, 0.33, 0.2, PAL.trim).box(0.04, 0.05, 0.05, -0.1, 0.33, -0.2, PAL.trim));
      this.fork.add(new THREE.Mesh(new Build().box(0.04, 0.09, 0.12, 0.05, 0.13, 0, 0xffffff).geometry(), this.headMat));
      add(this.lean, new Build().box(0.34, 0.17, 0.16, 0, 0.22, 0, PAL.iron).box(0.16, 0.1, 0.22, 0.03, 0.3, 0, 0x2b2f33).prism(6, 0.06, 0.52, -0.26, 0.17, 0.1, CHROME, along).prism(6, 0.085, 0.14, -0.46, 0.18, 0.1, CHROME, along)
        .box(0.3, 0.13, 0.2, 0.08, 0.41, 0, color, { tx: 0.8, tz: 0.75, drop: 0.03 }).box(0.38, 0.05, 0.19, -0.2, 0.44, 0, PAL.trim, { tz: 0.85 })
        .box(0.24, 0.05, 0.14, -0.4, 0.38, 0, color, { dropBack: 0.04, tz: 0.8 }).box(0.03, 0.06, 0.16, -0.53, 0.3, 0, 0xf2f2f2)
        .box(0.1, 0.03, 0.3, -0.02, 0.17, 0, PAL.iron));
      this.lean.add(new THREE.Mesh(new Build().box(0.04, 0.05, 0.1, -L / 2 + 0.05, 0.4, 0, 0xffffff).geometry(), this.tailMat));
      seat = [-0.14, 0.465]; grip = [0.39, 0.4, 0.2];
    }
    // the rider is one of the city's people, sat on the saddle: hips on the seat, hands to the bars, feet to the pegs or pedals
    const f = this.rider = new Figure(look);
    f.root.position.set(seat[0], seat[1] - 0.26, 0); f.s.seat = cycle ? 2 : 1; f.s.grip = grip;
    this.lean.add(f.root); this.tris += f.tris;
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.scale.set(0.8, 1, 0.6); this.group.add(this.fan);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.wheels) w.rotation.z -= (d.speed / this.wr) * dt;
    this.fork.rotation.y = -d.steer * 0.4;
    this.roll = ease(this.roll, clamp(d.lat * 0.045, -0.5, 0.5), dt, 0.12);
    this.lean.rotation.x = this.roll;
    this.rider.s.speed = this.cycle ? Math.abs(d.speed) * 0.45 : 0; this.rider.update(dt);
    this.headMat.color.setHex(d.night ? PAL.headlight : PAL.headlightOff);
    this.tailMat.color.setHex(d.brake ? PAL.brake : d.night ? PAL.tail : PAL.tailOff);
    this.fan.visible = d.night && !this.cycle;
  }
}

/** A tank: a wide hull on tracks with a sloping front, and a turret with a long gun that turns apart from it. */
export class TankArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private turret = new THREE.Group(); private rollers: THREE.Mesh[] = []; private head = new THREE.MeshBasicMaterial({ color: PAL.headlightOff });
  constructor(color: number) {
    const L = 2.3, W = 1.2, add = (p: THREE.Object3D, b: Build) => { const m = b.mesh(); p.add(m); this.tris += b.tris; return m; };
    const tone = (k: number) => new THREE.Color(color).multiplyScalar(k).getHex(), dark = tone(0.72), CAMO = 0x33371a, SAND = 0x6e6a3a, TRACK = 0x16181b, along = { rz: -Math.PI / 2 };
    const b = new Build(), tz = W / 2 - 0.13;
    for (const z of [-1, 1]) {
      // each track: a dark band with its ends sloping up, treads showing where the guard stops, and plates hung along its side
      b.box(L * 0.9, 0.26, 0.26, 0, 0.14, z * tz, TRACK).box(0.2, 0.26, 0.26, L * 0.49, 0.18, z * tz, TRACK, { rz: -0.55 }).box(0.2, 0.26, 0.26, -L * 0.49, 0.18, z * tz, TRACK, { rz: 0.55 });
      for (let k = 0; k < 4; k++) for (const e of [-1, 1]) b.box(0.035, 0.02, 0.27, e * (L * 0.36 + k * 0.085), 0.275 + (k > 1 ? -0.02 * (k - 1) : 0), z * tz, 0x3a3f45);
      b.box(L * 0.64, 0.035, 0.3, -0.02, 0.3, z * tz, color, { tz: 0.9 });
      for (let k = 0; k < 4; k++) b.box(0.36, 0.13, 0.025, -L * 0.24 + k * 0.37, 0.235, z * (W / 2 + 0.005), k % 2 ? dark : color);
    }
    b.box(L * 0.9, 0.24, W - 0.52, -0.02, 0.26, 0, color).box(0.56, 0.24, W - 0.52, L * 0.34, 0.26, 0, dark, { drop: 0.19 });   // the hull, and its sloping front plate
    b.box(L * 0.62, 0.13, W - 0.4, -0.12, 0.445, 0, color, { tx: 0.92, tz: 0.9 });                                             // the deck the turret sits on
    // on the back deck: two grilles over the engine, two exhausts, two fuel drums, a box of tools
    for (const z of [-1, 1]) b.box(0.34, 0.015, 0.26, -L * 0.3, 0.515, z * 0.19, TRACK).prism(6, 0.07, 0.16, -L * 0.45, 0.46, z * 0.36, TRACK, along).prism(8, 0.2, 0.34, -L * 0.47, 0.37, z * 0.22, dark, { rx: Math.PI / 2 });
    b.box(0.3, 0.09, 0.14, L * 0.12, 0.38, -(W / 2 - 0.16), SAND);
    // camouflage: a few blots of darker green and sand on the flat tops
    b.box(0.5, 0.012, 0.36, -L * 0.1, 0.516, 0.2, CAMO, { ry: 0.5 }).box(0.36, 0.012, 0.3, L * 0.3, 0.4, -0.12, SAND, { ry: -0.3, rz: -0.33 }).box(0.6, 0.012, 0.22, L * 0.05, 0.322, tz, CAMO).box(0.5, 0.012, 0.22, -L * 0.16, 0.322, -tz, SAND);
    add(this.group, b);
    for (const z of [-1, 1]) this.group.add(new THREE.Mesh(new Build().box(0.05, 0.06, 0.1, L * 0.43, 0.34, z * 0.2, 0xffffff).geometry(), this.head));
    const wgeo = new Build().prism(8, 0.21, 0.02, 0, 0, 0, 0x3a3f45, { rx: Math.PI / 2 }).prism(6, 0.09, 0.03, 0, 0, 0, dark, { rx: Math.PI / 2 }).geometry();
    for (const z of [-1, 1]) for (let k = 0; k < 6; k++) { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(-L * 0.4 + k * L * 0.16, 0.115, z * (W / 2 + 0.003)); this.group.add(w); this.rollers.push(w); }
    this.turret.position.set(-0.08, 0, 0); this.group.add(this.turret);
    const t = new Build();
    t.prism(8, 0.78, 0.2, 0, 0.615, 0, color, { tx: 0.8, tz: 0.8 }).box(0.3, 0.16, 0.34, 0.33, 0.61, 0, dark, { drop: 0.04 });               // the turret and the gun's mantlet
    t.prism(6, 0.1, 1.1, 0.95, 0.62, 0, dark, along).prism(6, 0.15, 0.2, 0.86, 0.62, 0, color, along).prism(6, 0.15, 0.14, 1.5, 0.62, 0, TRACK, along); // the barrel, its sleeve and its muzzle
    t.prism(6, 0.24, 0.07, -0.1, 0.75, 0.14, dark).box(0.22, 0.02, 0.22, -0.2, 0.83, 0.14, color, { rz: 0.9 }).box(0.22, 0.04, 0.04, 0.02, 0.8, 0.14, TRACK); // the commander's hatch, open, and a gun on it
    t.prism(6, 0.2, 0.03, -0.02, 0.73, -0.16, dark);                                                                                              // the loader's hatch, shut
    t.box(0.2, 0.14, 0.5, -0.44, 0.6, 0, SAND).box(0.02, 0.16, 0.54, -0.55, 0.6, 0, TRACK);                                                       // kit strapped on the back
    for (const z of [-1, 1]) for (let k = 0; k < 3; k++) t.prism(6, 0.05, 0.1, 0.24 + k * 0.03, 0.66, z * (0.3 + k * 0.035), TRACK, { rz: -1.1 }); // smoke launchers
    t.box(0.015, 0.5, 0.015, -0.3, 0.95, -0.24, TRACK).box(0.4, 0.012, 0.3, -0.05, 0.722, -0.02, CAMO, { ry: 0.7 });                              // aerial, and a blot of camouflage
    add(this.turret, t);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.rollers) w.rotation.z -= (d.speed / 0.105) * dt;
    this.turret.rotation.y = -(d.turret ?? 0);
    this.head.color.setHex(d.night ? PAL.headlight : PAL.headlightOff);
  }
}

/** A helicopter: a glass bubble of a nose, a cabin, a tapering tail boom and fin, skids, and four blades with yellow tips. */
export class HeliArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private rotor = new THREE.Group(); private tail = new THREE.Group(); private disc: THREE.Mesh; private bladeMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
  private red = new THREE.MeshBasicMaterial({ color: 0x5a1616 }); private navR = new THREE.MeshBasicMaterial({ color: 0x7a1f1f }); private navG = new THREE.MeshBasicMaterial({ color: 0x1f5a2a }); private t = 0;
  constructor(color: number) {
    const L = 2.3, W = 0.9, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    const dark = new THREE.Color(color).multiplyScalar(0.7).getHex(), SKID = 0x16181b, WHITE = 0xf2efe6, b = new Build(), along = { rz: -Math.PI / 2 };
    b.box(L * 0.5, 0.2, W * 0.7, L * 0.14, 0.35, 0, color, { tz: 0.92 });                                              // the belly
    b.box(L * 0.16, 0.2, W * 0.56, L * 0.44, 0.35, 0, color, { drop: 0.13, tz: 0.7 });                                 // the nose, sloping away under the glass
    b.box(L * 0.27, 0.32, W * 0.7, L * 0.03, 0.61, 0, color, { tx: 0.86, tz: 0.78, dx: -0.02 });                       // the cabin
    b.box(L * 0.3, 0.3, W * 0.66, L * 0.31, 0.6, 0, PAL.glass, { tx: 0.34, tz: 0.66, dx: -0.13 });                     // the bubble
    b.box(L * 0.3, 0.012, 0.06, L * 0.27, 0.72, 0, color, { rz: -0.42 });                                               // the frame down the middle of the glass
    for (const z of [-1, 1]) b.box(L * 0.14, 0.16, 0.02, L * 0.04, 0.63, z * W * 0.33, PAL.glass, { rx: z * 0.17 }).box(L * 0.52, 0.05, 0.02, L * 0.13, 0.4, z * (W * 0.345), WHITE); // door windows, a white band
    b.prism(6, 0.24, L * 0.52, -L * 0.32, 0.6, 0, color, { rz: Math.PI / 2, tx: 0.4, tz: 0.4 });                        // the tail boom, tapering
    b.box(0.06, 0.02, 0.2, -L * 0.36, 0.6, 0, WHITE).box(0.06, 0.02, 0.17, -L * 0.42, 0.6, 0, WHITE);
    b.box(0.26, 0.46, 0.05, -L * 0.52, 0.8, 0, dark, { tx: 0.45, dx: -0.1 }).box(0.2, 0.035, 0.5, -L * 0.46, 0.63, 0, dark, { tx: 0.7 }); // fin and tailplane
    for (const z of [-1, 1]) b.box(0.16, 0.12, 0.03, -L * 0.46, 0.64, z * 0.25, dark);
    b.box(0.03, 0.14, 0.03, -L * 0.55, 0.5, 0, SKID, { rz: -0.5 });                                                     // the tail skid
    b.box(0.56, 0.15, 0.36, L * 0.03, 0.83, 0, dark, { tx: 0.7, tz: 0.7 }).prism(6, 0.09, 0.16, L * 0.08, 0.94, 0, 0x2b2b2b); // engine cover and mast
    for (const z of [-1, 1]) {
      b.prism(6, 0.08, 0.18, -L * 0.1, 0.8, z * 0.17, 0x2b2b2b, along);                                                 // exhausts
      b.box(L * 0.56, 0.04, 0.05, L * 0.12, 0.03, z * W * 0.46, SKID).box(0.16, 0.04, 0.05, L * 0.12 + L * 0.31, 0.065, z * W * 0.46, SKID, { rz: 0.5 });
      for (const x of [-1, 1]) b.box(0.04, 0.3, 0.04, L * 0.12 + x * L * 0.15, 0.15, z * W * 0.4, SKID, { rx: z * -0.25 });
    }
    b.box(0.34, 0.06, 0.06, L * 0.42, 0.22, 0, 0x111111).prism(6, 0.1, 0.06, L * 0.3, 0.22, 0, 0x2b2b2b);              // nose gun and searchlight
    add(this.group, b);
    this.group.add(new THREE.Mesh(new Build().box(0.05, 0.05, 0.05, -L * 0.54, 1.05, 0, 0xffffff).geometry(), this.red));
    this.group.add(new THREE.Mesh(new Build().box(0.05, 0.04, 0.03, L * 0.1, 0.48, -W * 0.36, 0xffffff).geometry(), this.navR), new THREE.Mesh(new Build().box(0.05, 0.04, 0.03, L * 0.1, 0.48, W * 0.36, 0xffffff).geometry(), this.navG));
    this.rotor.position.set(L * 0.08, 1.03, 0); this.group.add(this.rotor);
    const rb = new Build().prism(6, 0.2, 0.06, 0, 0, 0, 0x2b2b2b);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.3, c = Math.cos(a), s = -Math.sin(a); rb.box(1.22, 0.022, 0.13, c * 0.7, 0, s * 0.7, 0x15181c, { ry: a }).box(0.14, 0.024, 0.13, c * 1.36, 0, s * 1.36, 0xf1c40f, { ry: a }); }
    add(this.rotor, rb, this.bladeMat);
    this.disc = new THREE.Mesh(new THREE.RingGeometry(0.15, 1.43, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15181c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    this.rotor.add(this.disc);
    this.tail.position.set(-L * 0.53, 0.84, 0.07); this.group.add(this.tail);
    add(this.tail, new Build().box(0.46, 0.06, 0.02, 0, 0, 0, 0x15181c).box(0.06, 0.46, 0.02, 0, 0, 0.001, 0x15181c).prism(6, 0.08, 0.04, 0, 0, 0, 0x2b2b2b, { rx: Math.PI / 2 }), this.bladeMat);
  }
  update(dt: number, d: CarDrive) {
    const r = d.rotor ?? 0; this.t += dt;
    this.rotor.rotation.y += r * dt * 34; this.tail.rotation.z += r * dt * 50;
    // at speed the blades are half there over a faint disc, so they read as turning and do not strobe
    this.disc.visible = r > 0.5; this.bladeMat.opacity = r > 0.5 ? 0.55 : 1;
    this.red.color.setHex(Math.floor(this.t * 1.5) % 2 === 0 ? 0xff2222 : 0x5a1616);
    this.navR.color.setHex(d.night ? 0xff3b30 : 0x7a1f1f); this.navG.color.setHex(d.night ? 0x3bff6a : 0x1f5a2a);
  }
}

/** The vehicles made so far, in the order of the game's own list, with the number each has there and a colour to show it in. */
export const VEHICLES: { key: string; name: string; type: number; color: number; make: (color: number) => VehicleArt }[] = [
  ...(['compact', 'sedan', 'taxi', 'sports', 'muscle', 'pickup', 'van', 'bus', 'truck', 'cop', 'swat'] as const).map((key, type) => ({
    key, name: SPECS[key].name, type, color: [0x27ae60, 0xc0392b, 0xf1c40f, 0xe74c3c, 0x1f618d, 0xd35400, 0xecf0f1, 0x2e86c1, 0x784212, 0x1b2631, 0x17202a][type], make: (c: number) => new CarArt(SPECS[key], c) as VehicleArt })),
  { key: 'tank', name: 'Tank', type: 11, color: 0x4b5320, make: c => new TankArt(c) },
  { key: 'moto', name: 'Motorbike', type: 12, color: 0xc0392b, make: c => new BikeArt(c, { top: 0x2c3e50, legs: 0x22252b, skin: PAL.skin[1], hair: PAL.hair[0], hat: 'helmet', hatCol: 0x1c1c1c }) },
  { key: 'bicycle', name: 'Bicycle', type: 13, color: 0x2ecc71, make: c => new BikeArt(c, { top: 0x3498db, legs: 0x2d3436, skin: PAL.skin[3], hair: PAL.hair[0], shortSleeves: true, shorts: true, hat: 'cap', hatCol: 0xf5f1e6 }, true) },
  { key: 'heli', name: 'Helicopter', type: 14, color: 0xb03a2e, make: c => new HeliArt(c) },
];
