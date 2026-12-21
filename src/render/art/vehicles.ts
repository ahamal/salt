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
  bed?: boolean;
  /** What is carried behind the cab on a bare chassis: a roped canvas load, a plain box, a round tank, a rubbish hopper, a fire engine's body and ladder, a tow truck's flat back and boom. */
  load?: 'canvas' | 'box' | 'tank' | 'hopper' | 'ladder' | 'boom';
  /** Glass all the way round, with this many pillars down each side (a bus, a limousine); and a bus's own doors, cooling unit and destination board. */
  windows?: number; bus?: boolean;
  /** Stripes over bonnet, roof and boot: one down the middle, or two. */
  stripes?: 1 | 2;
  spoiler?: boolean; scoop?: boolean; ribs?: boolean;
  /** A taxi's roof sign and chequers; a light bar; white doors and roof; a band along the sides in this colour; a hatch in the roof. */
  sign?: boolean; bar?: boolean; panda?: boolean; band?: number; hatch?: boolean;
  /** A work van's roof rack and ladder; an armoured police van's ram bar, steps, slit windows and roof marks. */
  rack?: boolean; armour?: boolean;
  /** No roof: a windscreen, seats and a folded hood. Rails along the roof. A sill and a roof in colours of their own. A dark sunroof. */
  open?: boolean; rails?: boolean; sill?: number; roofCol?: number; sunroof?: boolean;
  /** On the roof: an ice-cream cone, a dish on a mast, a red cross, an amber light. A serving hatch in one side. Slits for windows. A gun on a post in the bed. */
  cone?: boolean; dish?: boolean; cross?: boolean; amber?: boolean; slits?: boolean; gun?: boolean;
}

const SEDAN = { bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03 };
export const SPECS: Record<string, CarSpec> = {
  compact: { name: 'Compact', L: 1.5, W: 0.78, H: 0.5, bonnet: 0.24, boot: 0.04, bonnetDrop: 0.06, bootDrop: 0.02, belt: 0.5, roofK: 0.8, roofShift: 0.03 },
  sedan: { name: 'Sedan', L: 1.75, W: 0.82, H: 0.5, ...SEDAN },
  taxi: { name: 'Taxi', L: 1.75, W: 0.82, H: 0.52, ...SEDAN, sign: true },
  sports: { name: 'Sports', L: 1.7, W: 0.8, H: 0.42, bonnet: 0.4, boot: 0.22, bonnetDrop: 0.05, bootDrop: 0.03, belt: 0.52, roofK: 0.58, roofShift: 0.07, stripes: 1, spoiler: true },
  muscle: { name: 'Muscle', L: 1.8, W: 0.85, H: 0.46, bonnet: 0.37, boot: 0.2, bonnetDrop: 0.04, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.06, stripes: 2, scoop: true },
  pickup: { name: 'Pickup', L: 1.85, W: 0.85, H: 0.55, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true },
  van: { name: 'Van', L: 1.95, W: 0.9, H: 0.72, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, rack: true },
  bus: { name: 'Bus', L: 3.2, W: 1.0, H: 0.85, bonnet: 0, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, bus: true, band: 0xf2f2f2, hatch: true },
  truck: { name: 'Truck', L: 2.6, W: 1.0, H: 0.8, bonnet: 0.1, boot: 0.63, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'canvas' },
  cop: { name: 'Police car', L: 1.8, W: 0.84, H: 0.5, ...SEDAN, bar: true, panda: true, roofCol: 0xf2f2f2 },
  swat: { name: 'Armed response van', L: 2.1, W: 0.95, H: 0.75, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, bar: true, panda: true, armour: true },
  // ---- the vehicles of city life (numbers 15 to 35 in the game's list)
  suv: { name: 'SUV', L: 1.9, W: 0.9, H: 0.62, bonnet: 0.27, boot: 0.03, bonnetDrop: 0.07, bootDrop: 0.02, belt: 0.5, roofK: 0.88, roofShift: 0.03, rails: true },
  convertible: { name: 'Convertible', L: 1.75, W: 0.82, H: 0.36, bonnet: 0.32, boot: 0.26, bonnetDrop: 0.03, bootDrop: 0.02, belt: 0.62, roofK: 0.66, roofShift: 0.03, open: true },
  lowrider: { name: 'Lowrider', L: 1.9, W: 0.85, H: 0.4, bonnet: 0.34, boot: 0.27, bonnetDrop: 0.03, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.04, sill: 0xe8e8e8, roofCol: 0xf5f1e6 },
  limo: { name: 'Limousine', L: 2.9, W: 0.85, H: 0.5, bonnet: 0.2, boot: 0.15, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.93, roofShift: 0.02, windows: 5, sunroof: true },
  boxtruck: { name: 'Box truck', L: 2.4, W: 1.0, H: 0.85, bonnet: 0.1, boot: 0.62, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'box' },
  tanker: { name: 'Tanker', L: 2.9, W: 1.0, H: 0.8, bonnet: 0.09, boot: 0.68, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'tank' },
  garbage: { name: 'Garbage truck', L: 2.5, W: 1.0, H: 0.9, bonnet: 0.1, boot: 0.65, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'hopper' },
  schoolbus: { name: 'School bus', L: 3.0, W: 1.0, H: 0.85, bonnet: 0.12, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, band: 0x111111 },
  icecream: { name: 'Ice-cream van', L: 1.95, W: 0.9, H: 0.75, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, band: 0xf2a7b8, cone: true },
  news: { name: 'News van', L: 1.95, W: 0.9, H: 0.72, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, band: 0x2e86c1, dish: true },
  armoured: { name: 'Armoured van', L: 2.1, W: 0.95, H: 0.78, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, band: 0x1e5631, slits: true },
  ambulance: { name: 'Ambulance', L: 2.2, W: 0.9, H: 0.75, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, band: 0xd22b2b, bar: true, cross: true },
  fire: { name: 'Fire engine', L: 2.9, W: 1.0, H: 0.82, bonnet: 0.09, boot: 0.66, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.74, roofShift: 0.05, load: 'ladder', bar: true },
  guntruck: { name: 'Gun truck', L: 1.85, W: 0.85, H: 0.55, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true, gun: true },
  tow: { name: 'Tow truck', L: 2.2, W: 0.95, H: 0.6, bonnet: 0.2, boot: 0.46, bonnetDrop: 0.06, bootDrop: 0, belt: 0.48, roofK: 0.8, roofShift: 0.03, load: 'boom', amber: true },
};

/** What a vehicle is doing this frame, as the renderer would work it out from the simulation's car. */
/** A copy of a shape reflected in the plane z = 0, its faces still the right way out. */
function mirrorZ(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.clone(); g.scale(1, 1, -1);
  const ix = g.getIndex();
  if (ix) { for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } ix.needsUpdate = true; }
  else for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, n = at.itemSize, arr = at.array as unknown as number[];
    for (let v = 0; v < at.count; v += 3) for (let k2 = 0; k2 < n; k2++) { const p1 = (v + 1) * n + k2, p2 = (v + 2) * n + k2, t = arr[p1]; arr[p1] = arr[p2]; arr[p2] = t; }
    at.needsUpdate = true;
  }
  return g;
}
export interface CarDrive {
  /** Speed along its heading, blocks a second; the wheel, -1 to 1; forward and sideways acceleration. */
  speed: number; steer: number; accel: number; lat: number;
  brake: boolean; night: boolean; siren: boolean;
  /** Somebody is at the wheel with the engine running (absent: yes). A parked car with nobody in it is still. */
  engine?: boolean;
  /** A tank's turret, against its hull (radians); a helicopter's rotor, 0 stopped to 1 at flying speed. */
  turret?: number; rotor?: number;
  /** How far the driver's door stands open, 0 shut to 1 wide; and how far a working part is raised or turned (a fire engine's ladder, a tow truck's boom, a news van's dish), 0 to 1. */
  door?: number; work?: number;
  /** The same for the door on the other side. */
  door2?: number;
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
  private bayG = new THREE.Group(); private bay: THREE.Mesh | null = null;
  private inside: THREE.Mesh | null = null; private inside2: THREE.Mesh | null = null; private doorG2: THREE.Group | null = null;
  private doorG = new THREE.Group(); private workG?: THREE.Group; private hookG?: THREE.Group; private workKind = '';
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
    // (the bonnet and the boot are level with the foot of the windows: they used to sit a step below it, by each car's bonnetDrop and bootDrop)
    const flat = bonL < 0.12, bonTop = belt, bootTop = belt, WH = 0xffffff, tz = s.tz ?? 0.86;
    // (a hatchback's short tail is body too: left out, the cabin stopped short of the car's own end, and the bumper and the tail lamps hung behind it)
    const plainBoot = bootL > 0.001 && !s.bed && !s.load;
    // where the axles are: a lorry has three, and long vehicles carry theirs further in from the ends
    const wx = L / 2 - (L < 1.6 ? 0.27 : 0.3);
    const heavy = s.load === 'canvas' || s.load === 'box' || s.load === 'tank' || s.load === 'hopper' || s.load === 'ladder';
    const axles = heavy ? [L / 2 - 0.36, -L / 2 + 0.34, -L / 2 + 0.78] : L > 2.3 ? [L / 2 - 0.55, -L / 2 + 0.62] : s.load ? [L / 2 - 0.34, -L / 2 + 0.38] : [wx, -wx];
    // a lorry's cab is lower than its load
    const cabTop = s.load && s.load !== 'ladder' && s.load !== 'boom' ? top - 0.14 : top, cabH = cabTop - 0.03 - belt, cabW = W * 0.92;
    // the bonnet slopes down to the front, and the boot a little to the back
    const SLOPE = 0, /* (the bonnet is level, as the boot is: it used to fall 0.03 to the nose) */  big = L > 2.3, DARK = 0x16181b;

    // ---- everything in the car's own paint: one mesh
    const pb = new Build();
    const two = new Build(); // second colours, bumpers' neighbours, arches, marks: one mesh in fixed colours
    if (s.sill !== undefined) two.box(L * 0.98, 0.07, W + 0.02, 0, 0.135, 0, s.sill); else pb.box((s.load ? L - bootL : L) * 0.98, 0.07, W + 0.02, s.load ? bootL / 2 : 0, 0.135, 0, WH, { tone: 0.7 });   // the sill, a tone darker (bright metal on a lowrider)
    pb.box(midL, belt - y0, W, xMid, (belt + y0) / 2, 0, WH);
    if (!flat) pb.box(bonL, bonTop - y0, W * 0.96, L / 2 - bonL / 2, (bonTop + y0) / 2, 0, WH, { drop: SLOPE });
    if (plainBoot) pb.box(bootL, bootTop - y0, W * 0.96, xBoot, (bootTop + y0) / 2, 0, WH); // (its top level from the back window to the tail: it used to fall away by 0.02 at the back, and what lies on it did not)
    if (s.bed) {
      // an open bed: a floor, two low sides and a tailgate, dark inside
      pb.box(bootL, 0.1, W * 0.96, xBoot, y0 + 0.05, 0, WH);
      for (const z of [-1, 1]) pb.box(bootL, bootTop - y0, 0.05, xBoot, (bootTop + y0) / 2, z * (W * 0.48 - 0.025), WH);
      pb.box(0.05, bootTop - y0, W * 0.96, -L / 2 + 0.025, (bootTop + y0) / 2, 0, WH);
      two.box(bootL - 0.06, 0.012, W * 0.96 - 0.1, xBoot + 0.02, y0 + 0.106, 0, 0x2b2d31);
    }
    // a gun on a post in the bed (its barrel is short enough to stop before the back of the cab)
    if (s.gun) two.box(0.08, 0.28, 0.08, xBoot - 0.12, y0 + 0.24, 0, DARK).box(0.16, 0.1, 0.14, xBoot - 0.12, y0 + 0.42, 0, 0x2b2f17).prism(6, 0.07, 0.36, xBoot + 0.1, y0 + 0.42, 0, 0x111111, { rz: -Math.PI / 2 });
    if (s.load) {
      // what is carried stands on a bare chassis, clear of the cab
      const ll = bootL - 0.08, lx = -L / 2 + ll / 2, lb = y0 + 0.1, lh = top - lb;
      two.box(bootL + 0.1, 0.1, W * 0.7, xBoot + 0.05, y0 + 0.05, 0, PAL.trim);
      if (heavy) for (const z of [-1, 1]) two.prism(8, 0.17, 0.34, -L * 0.03, 0.2, z * (W / 2 - 0.06), 0xbfc5ca, { rz: -Math.PI / 2 }); // fuel tanks
      switch (s.load) {
        case 'canvas':
          pb.box(ll, lh, W, lx, lb + lh / 2, 0, WH, { tone: 0.9 });
          two.box(ll + 0.03, 0.045, W + 0.03, lx, top - 0.02, 0, 0xcfc8b8);                                           // a canvas top, roped down
          for (const k of [0.2, 0.5, 0.8]) two.box(0.03, 0.05, W + 0.045, -L / 2 + ll * k, top - 0.02, 0, 0x7a6a4c);
          two.prism(6, 0.07, 0.6, -L / 2 + bootL - 0.01, lb + 0.3, W * 0.33, 0xbfc5ca).prism(6, 0.085, 0.06, -L / 2 + bootL - 0.01, lb + 0.62, W * 0.33, DARK); // the exhaust stack behind the cab
          for (const k of [0.25, 0.5, 0.75]) pb.box(0.04, lh - 0.06, W + 0.022, -L / 2 + ll * k, lb + lh / 2, 0, WH, { tone: 0.78 });
          two.box(0.012, lh * 0.85, 0.02, -L / 2 - 0.004, lb + lh / 2, 0, DARK);                                      // the join of the back doors
          break;
        case 'box':
          two.box(ll, lh, W, lx, lb + lh / 2, 0, 0xe6e9ec).box(ll - 0.1, lh * 0.26, W + 0.02, lx, lb + lh * 0.5, 0, color);   // a white box with a band in the lorry's colour
          two.box(0.012, lh * 0.85, 0.02, -L / 2 - 0.004, lb + lh / 2, 0, DARK);
          break;
        case 'tank': {
          const d = Math.min(lh, W * 0.94);
          pb.prism(8, d, ll, lx, lb + d / 2, 0, WH, { rz: Math.PI / 2 });                                             // a round tank lying along the chassis
          for (const k of [-0.3, 0, 0.3]) two.prism(8, 0.18, 0.04, lx + ll * k, lb + d + 0.012, 0, DARK);              // three hatches along its top
          break;
        }
        case 'hopper':
          pb.box(ll * 0.7, lh, W, -L / 2 + ll * 0.3 + ll * 0.35, lb + lh / 2, 0, WH);                                  // the body the rubbish is pressed into
          two.box(ll * 0.3, lh * 0.66, W * 0.96, -L / 2 + ll * 0.15, lb + lh * 0.33, 0, 0x2b2f33, { dropBack: lh * 0.3 }); // and the hopper at the back, open and dark
          break;
        case 'ladder': {
          const bh = lh - 0.16;
          pb.box(ll, bh, W, lx, lb + bh / 2, 0, WH);                                                                  // the body, lower than the cab
          two.box(ll - 0.1, 0.07, W + 0.02, lx, lb + bh * 0.4, 0, 0xf0c419);                                          // a yellow stripe
          for (const k of [-0.36, 0.36]) two.box(0.05, 0.06, W * 0.5, lx + ll * k, lb + bh + 0.03, 0, DARK);          // two rests,
          // and the ladder lying on them: its own piece, hinged at its back end, so that it can be raised
          const lad = new Build(), px = -ll * 0.47;
          for (const z of [-0.13, 0.13]) lad.box(ll * 0.94, 0.035, 0.035, -px, 0, z, 0xbfc5ca);
          for (let k = 0; k < 9; k++) lad.box(0.03, 0.025, 0.26, -px - ll * 0.44 + k * ll * 0.11, 0, 0, 0xbfc5ca);
          lad.box(0.16, 0.08, 0.3, 0, -0.02, 0, DARK);                                                               // the turntable it turns on
          this.workG = new THREE.Group(); this.workG.position.set(lx + px, lb + bh + 0.078, 0); add(this.workG, lad); this.body.add(this.workG); this.workKind = 'ladder';
          break;
        }
        case 'boom':
          pb.box(ll, 0.1, W, lx, lb + 0.05, 0, WH);                                                                   // a flat back
          two.box(0.1, 0.34, 0.1, lx + ll * 0.32, lb + 0.27, 0, DARK);                                                // a post,
          { // and the boom reaching back from its top: its own piece, hinged there, with the cable and hook hanging plumb from its end
            const px = lx + ll * 0.32, py = lb + 0.4, ex = -L / 2 + 0.06 - px, ey = 0.16;
            this.workG = new THREE.Group(); this.workG.position.set(px, py, 0); add(this.workG, new Build().tube(0, 0, ex, ey, 0.08, DARK)); this.body.add(this.workG); this.workKind = 'boom';
            this.hookG = new THREE.Group(); this.hookG.position.set(ex, ey, 0); add(this.hookG, new Build().box(0.025, 0.24, 0.025, 0, -0.12, 0, 0x8d99a6).box(0.07, 0.05, 0.05, 0, -0.26, 0, 0x8d99a6)); this.workG.add(this.hookG);
          }
          break;
      }
    }
    two.box(0.06, 0.08, W * 0.98, -L / 2 - 0.012, 0.19, 0, PAL.trim);                           // rear bumper
    // (the grille stops short of the lamps: at half the width it ran 0.006 under each, its face a thousandth behind theirs)
    two.box(0.02, 0.06, W * 0.44, L / 2 + 0.004, flat ? y0 + 0.14 : bonTop - 0.07, 0, PAL.trim);
    // (no dark arch over the wheels: the wheel stands against the body's own colour)
    const glass = new Build(), roof = new Build();
    const roofCol = s.roofCol ?? WH;
    let roofX = xMid - s.roofShift, roofLen = (midL - 0.02) * s.roofK, barX = roofX, cabFront = xMid + midL / 2;
    if (s.tall) {
      // A van is one piece: one body from the back doors to the windscreen under one roof at one height, its front
      // face sloping back. The windscreen is a pane laid on that slope and the cab's side windows are panes set in
      // the sides. (It was a glass cab with a box behind it, which gave it two roofs and made it read as a lorry.)
      const h = top - belt, run = 0.2, k = 1 - run / midL, xf = xMid + midL / 2;
      pb.box(midL, h, W, xMid, belt + h / 2, 0, WH, { tx: k, dx: -run / 2 });
      const ang = Math.atan2(h, -run), nx = Math.sin(-ang) * -1, wl = Math.hypot(run, h) * 0.72;
      void nx;
      glass.box(wl, 0.02, W * 0.84, xf - run * 0.52 + 0.009 * (h / Math.hypot(run, h)), h * 0.52 + 0.009 * (run / Math.hypot(run, h)), 0, PAL.glass, { rz: ang });
      const sw = L * (s.cab ?? 0.22) * 0.7;
      glass.box(sw, h * 0.46, W + 0.012, xf - run - 0.05 - sw / 2, h * 0.6, 0, PAL.glass);                          // the cab's side windows
      two.box(0.02, h * 0.5, W * 0.7, -L / 2 - 0.003, belt + h * 0.5, 0, PAL.glass);                                 // the back doors' glass
      roofX = xMid - run / 2; roofLen = midL - run; barX = xf - run - 0.22; cabFront = xf - run * 0.3;
      const xb = roofX, backL = roofLen;
      // (door lines on a van's big plain sides are a slightly darker tone of its own paint, and thin: a black line was too strong)
      pb.box(0.01, (top - y0) * 0.8, W + 0.006, xf - run - 0.12 - sw, y0 + (top - y0) * 0.45, 0, WH, { tone: 0.82 }); // the line behind the cab door
      pb.box(0.01, (top - y0) * 0.78, 0.01, -L / 2 - 0.002, y0 + (top - y0) * 0.45, 0, WH, { tone: 0.82 });          // the join of the back doors
      if (s.rack) {
        // a ladder carried on two bars across the roof
        for (const q of [-0.26, 0.26]) two.box(0.04, 0.04, W * 0.72, xb + backL * q, top + 0.02, 0, 0x2b2f33);
        for (const z of [-0.09, 0.09]) two.box(backL * 0.7, 0.025, 0.025, xb, top + 0.052, z, 0xbfc5ca);
        for (let q = 0; q < 5; q++) two.box(0.025, 0.02, 0.18, xb - backL * 0.28 + q * backL * 0.14, top + 0.052, 0, 0xbfc5ca);
      }
      if (s.armour) {
        // armour: a ram bar across the front, and narrow slits where a van has windows
        two.box(0.05, 0.2, W * 0.74, L / 2 + 0.08, 0.26, 0, DARK).box(0.1, 0.04, 0.04, L / 2 + 0.04, 0.2, W * 0.3, DARK).box(0.1, 0.04, 0.04, L / 2 + 0.04, 0.2, -W * 0.3, DARK);
        for (const q of [-0.3, 0.02]) two.box(0.3, 0.07, W + 0.014, xb + backL * q, belt + h * 0.5, 0, PAL.glass);
      }
      // the police finish on a van: a white roof, edge to edge, as the police car has (its white doors are put on below)
      if (s.panda) two.box(roofLen + 0.004, 0.012, W + 0.004, roofX, top + 0.006, 0, 0xf2f2f2);
    } else {
      if (s.open) {
        // no roof: a windscreen leaning back, a dark well with two seats in it, and the hood folded down behind them
        glass.box(0.04, cabH * 0.85, cabW * 0.94, xMid + midL / 2 - 0.07, cabH * 0.4, 0, PAL.glass, { rz: 0.35 });
        two.box(midL - 0.2, 0.012, cabW - 0.1, xMid - 0.02, belt + 0.006, 0, 0x2b2d31);
        for (const z of [-1, 1]) two.box(0.2, 0.05, 0.24, xMid + 0.02, belt + 0.035, z * 0.17, 0x6b4a2b).box(0.05, 0.16, 0.24, xMid - 0.1, belt + 0.09, z * 0.17, 0x6b4a2b);
        two.box(0.14, 0.07, cabW * 0.96, xMid - midL / 2 + 0.09, belt + 0.035, 0, DARK);
      } else {
      glass.box(midL - 0.02, cabH, cabW, xMid, cabH / 2, 0, PAL.glass, { tx: s.roofK, tz, dx: -s.roofShift });
      roof.box(roofLen + 0.02, 0.03, cabW * tz + 0.02, roofX, cabH + 0.015, 0, roofCol);
      }
      if (s.open) { /* nothing over the seats */ } else if (s.windows) { for (let k = 1; k < s.windows; k++) roof.box(0.07, cabH, cabW + 0.014, xMid - midL / 2 + (k * midL) / s.windows, cabH / 2, 0, roofCol, { tz }); }
      else roof.box(0.05, cabH, cabW + 0.014, xMid - s.roofShift * 0.5, cabH / 2, 0, roofCol, { tz, dx: -s.roofShift * 0.5 }); // the pillar between the doors
    }
    let door: { x0: number; x1: number; hx: number; by: number; dg: Build } | null = null;
    // ---- the driver's door: its own piece on the left side, hinged at its front edge. Behind it, dark, the way in.
    if (!s.bus && !s.open && !s.armour) {
      // The door is the whole door: its panel and its window together, so that the window swings out with it.
      // (It was only the panel below the glass, which opened like a flap.)
      const db = new Build(), dg = new Build(), by = y0 + 0.05, IN = 0x231e1b, SEAT = 0x54432f, ins = new Build();
      // (what is seen through the open door is the inside, not glass: a dim wall, and the side of the driver's seat)
      if (s.tall) {
        // a van's door is as tall as its side, from the line behind the cab to the foot of the windscreen
        const h = top - belt, run = 0.2, xf = xMid + midL / 2, sw = L * (s.cab ?? 0.22) * 0.7;
        const hx = xf - run - 0.01, dl = sw + 0.11, dh = top - 0.05 - by;
        ins.box(dl - 0.04, dh - 0.04, 0.008, hx - dl / 2, by + dh / 2, -(W / 2 + 0.007), IN);                         // the way in, over the body's own window
        ins.box(dl * 0.5, dh * 0.5, 0.006, hx - dl * 0.55, by + dh * 0.33, -(W / 2 + 0.012), SEAT).box(dl * 0.16, dh * 0.34, 0.006, hx - dl * 0.72, by + dh * 0.66, -(W / 2 + 0.012), SEAT);
        db.box(dl, dh, 0.006, -dl / 2, dh / 2, 0.008, WH); // (the panel is thin and set in towards the side; the door's window and handle stay where they were, clear of the body's own glass)
        dg.box(sw, h * 0.46, 0.008, -0.04 - sw / 2, belt + h * 0.6 - by, -0.012, PAL.glass);                          // its window
        dg.box(0.05, 0.02, 0.012, -dl + 0.07, belt - by - 0.04, -0.014, DARK);                                        // its handle
        this.doorG.position.set(hx, by, -(W / 2 + 0.024));
        door = { x0: hx - dl, x1: hx, hx, by, dg };
      } else {
        const hx = cabFront - 0.05, back = s.windows ? hx - clamp(midL * 0.42, 0.3, 0.52) : xMid - s.roofShift * 0.3;
        const dl = clamp(hx - back, 0.26, 0.62), dh = belt - by;
        // The way in runs unbroken from the sill to the roof. The body's shoulder under the glass is covered here too,
        // and the door carries that shoulder away with it: left in place it read as a rail across the doorway, as if
        // only a skin had opened and the car behind it were whole.
        const lw = W * 0.04 + 0.017;
        ins.box(dl - 0.05, dh - 0.02, 0.008, hx - dl / 2, by + 0.02 + (dh - 0.02) / 2, -(W / 2 + 0.003), IN);
        ins.box(dl - 0.05, 0.008, lw, hx - dl / 2, belt + 0.001, -(W / 2 + 0.007 - lw / 2), IN);
        // (the cap along the door's top ends at the door's own face: it was left 0.012 out beyond it when the door was set in)
        db.box(dl, 0.008, W * 0.04 + 0.011, -dl / 2, dh + 0.01, (W * 0.04 + 0.015) / 2, WH);
        ins.box(dl * 0.5, dh * 0.62, 0.006, hx - dl * 0.56, by + dh * 0.42, -(W / 2 + 0.009), SEAT);                   // the seat's cushion, from the side
        db.box(dl, dh, 0.006, -dl / 2, dh / 2, 0.005, WH); // (its face 0.011 out from the side: as near level as leaves 0.004 over the bands some cars carry there)
        dg.box(0.05, 0.02, 0.012, -dl + 0.08, dh * 0.72, -0.004, DARK); // (the handle is on the door's face, not 0.003 off it)
        // its window: a pane standing on the panel and leaning in as the cab's glass does, kept behind the slope of the windscreen
        const topFront = xMid - s.roofShift + (midL - 0.02) * s.roofK / 2 - 0.03, x1 = Math.min(topFront, hx) - hx, x0 = -dl + 0.02;
        if (x1 - x0 > 0.08) {
          const zb = W * 0.04 + 0.001, zt = zb + cabW * 0.5 * (1 - tz), wh = cabH - 0.01, rx = Math.atan2(zt - zb, wh), len = Math.hypot(wh, zt - zb);
          // (its front edge slopes back with the windscreen: full length at the foot, shorter at the top, the back edge upright)
          const xb = -0.03, lb = xb - x0, lt = x1 - x0, sl = { rx, tx: lt / lb, dx: -(lb - lt) / 2 };
          dg.box(lb, len, 0.012, (x0 + xb) / 2, dh + wh / 2, (zb + zt) / 2, PAL.glass, sl);
          // and where it stood, the inside again, laid over the cab's glass, with the seat's back in it
          const gz = -(W / 2 + 0.013) + (zb + zt) / 2 + 0.009;
          two.box(lb, len, 0.004, hx + (x0 + xb) / 2, belt + wh / 2, gz, IN, sl);
          two.box(lb * 0.3, len * 0.6, 0.004, hx + x0 + lb * 0.32, belt + wh * 0.3, gz + (zt - zb) * 0.2 - 0.005, SEAT, { rx });
        }
        this.doorG.position.set(hx, by, -(W / 2 + 0.013)); // (where it always was: its window is set to clear the cab's own glass from here)
        door = { x0: hx - dl, x1: hx, hx, by, dg };
      }
      add(this.doorG, db, paint); this.doorG.name = "door"; this.body.add(this.doorG);
      // (the way in and the seat behind the door are only there to be seen while it is open: shut, the door lies level with the side, where they would show through it)
      if (ins.tris) { this.inside = add(this.body, ins); this.inside.visible = false; }
    }
    // What is painted or fixed along the sides (a band, chequers, white doors) goes on the door where the door is, so
    // that it swings out with it and none of it is left standing in the doorway.
    const side = (x0: number, x1: number, yc: number, hh: number, col: number) => {
      const plate = (a: number, c: number, z: number) => { if (c - a > 0.004) two.box(c - a, hh, 0.02, (a + c) / 2, yc, z, col); };
      if (!door || x1 <= door.x0 || x0 >= door.x1) { for (const z of [-1, 1]) plate(x0, x1, z * (W / 2 + 0.003)); return; }
      const a = Math.max(x0, door.x0), c = Math.min(x1, door.x1);
      for (const z of [-1, 1]) { plate(x0, door.x0, z * (W / 2 + 0.003)); plate(door.x1, x1, z * (W / 2 + 0.003)); }   // (cut at the same places on both sides)
      door.dg.box(c - a, hh, 0.006, (a + c) / 2 - door.hx, yc - door.by, -0.002, col);
    };
    // ---- the small things every vehicle has: mirrors, number plates, indicators, the line of a door
    for (const z of [-1, 1]) {
      if (big) two.box(0.04, 0.14, 0.05, cabFront - 0.05, belt + 0.1, z * (W / 2 + 0.05), DARK).box(0.03, 0.025, 0.16, cabFront - 0.05, belt + 0.05, z * (W / 2 - 0.005), DARK); // (the arm reaches in to the glass, which is narrower than the body)
      // (a mirror stands on the body's shoulder just ahead of the door: it was a hundredth above it, and over the door, where it stayed in the air when the door opened)
      else two.box(0.05, 0.05, 0.07, cabFront - 0.025, belt + 0.025, z * (W / 2 + 0.02), DARK);
      two.box(0.06, 0.05, 0.045, L / 2 - 0.03, (flat ? belt - 0.07 : bonTop - 0.028 - SLOPE), z * (flat ? W / 2 - 0.01 : W * 0.48), 0xff9f1c);
    }
    two.box(0.012, 0.05, 0.2, -L / 2 - 0.046, 0.19, 0, 0xf2f2f2);
    if (!s.tall && !s.windows) two.box(0.012, (belt - y0) * 0.78, W + 0.012, xMid - s.roofShift * 0.3, y0 + (belt - y0) * 0.5, 0, DARK);
    if (s.load === 'canvas' || s.load === 'box') {
      // a wind deflector on the cab roof, and three amber lights along its front edge
      roof.box(roofLen * 0.7, 0.09, cabW * tz * 0.9, roofX - 0.04, cabH + 0.07, 0, WH, { drop: 0.08, tz: 0.85 });
      for (const z of [-0.2, 0, 0.2]) two.box(0.03, 0.025, 0.05, roofX + roofLen * 0.42, cabTop + 0.012, z, 0xff9f1c);
    }
    if (s.bus) {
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
      for (let k = 0; k < 6; k++) { const cx = xMid - 0.385 + k * 0.14 + 0.035; side(cx - 0.035, cx + 0.035, y0 + (belt - y0) * 0.62, 0.055, 0x111111); }
      two.box(0.1, 0.03, 0.3, roofX, top + 0.015, 0, PAL.trim);
      this.sign = new THREE.Mesh(new Build().box(0.12, 0.07, 0.34, roofX, top + 0.06, 0, WH).geometry(), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }));
      this.lights.add(this.sign);
    }
    if (s.panda) side(xMid - midL * 0.4, xMid + midL * 0.4, y0 + (belt - y0) * 0.52, (belt - y0) * 0.66, 0xf2f2f2);                    // white doors
    // (a band along the sides runs the length of the body proper and stops where the bonnet starts: the nose is narrower and lower, and a band carried on round it would hang in the air)
    if (s.band !== undefined) { const b0 = -L / 2 + 0.06, b1 = (flat ? L / 2 : L / 2 - bonL) - 0.06; side(b0, b1, y0 + (belt - y0) * 0.7, 0.07, s.band); }
    if (s.hatch) two.box(0.34, 0.02, 0.4, roofX + L * (s.windows ? 0.24 : -0.16), top + 0.01, 0, 0x8d99a6);
    if (s.rails) for (const z of [-1, 1]) two.box(roofLen * 0.86, 0.03, 0.03, roofX, top + 0.015, z * cabW * tz * 0.42, DARK);                  // rails along the roof
    if (s.sunroof) two.box(0.5, 0.012, cabW * tz * 0.6, roofX + roofLen * 0.2, top + 0.006, 0, PAL.glass);
    if (s.cone) two.prism(6, 0.08, 0.22, roofX, top + 0.11, 0, 0xd9b382, { tx: 2.6, tz: 2.6 }).lump(0.26, 0.22, roofX, top + 0.3, 0, 0xf2a7b8);     // a cone with a scoop on it
    if (s.cone) two.box(0.5, (top - belt) * 0.5, 0.02, roofX, belt + (top - belt) * 0.52, W / 2 + 0.006, PAL.glass);                              // the hatch ice-cream is served from
    if (s.dish) { // a dish on a mast: the dish is its own piece, so that it can turn
      two.box(0.05, 0.24, 0.05, roofX, top + 0.12, 0, 0x555555);
      this.workG = new THREE.Group(); this.workG.position.set(roofX, top + 0.27, 0); add(this.workG, new Build().prism(8, 0.4, 0.035, 0.03, 0, 0, 0xe8e8e8, { rz: -0.6 }).box(0.03, 0.03, 0.03, 0.12, 0.09, 0, 0x555555)); this.body.add(this.workG); this.workKind = 'dish';
    }
    if (s.cross) two.box(0.36, 0.012, 0.12, roofX - 0.12, top + 0.006, 0, 0xd22b2b).box(0.12, 0.013, 0.36, roofX - 0.12, top + 0.0065, 0, 0xd22b2b); // a red cross on the roof
    if (s.slits) for (const q of [-0.3, 0.02]) two.box(0.3, 0.07, W + 0.014, roofX + roofLen * q, belt + (top - belt) * 0.5, 0, PAL.glass);
    if (door) add(this.doorG, door.dg);
    // the door on the other side: the same door, made again as its mirror image, for whoever gets in from there
    // (made, not the first one turned inside out with a scale of -1: that left its faces the wrong way round, and it was lit wrongly)
    if (door) {
      const twin = (m: THREE.Mesh) => new THREE.Mesh(mirrorZ(m.geometry), m.material);
      this.doorG2 = new THREE.Group(); this.doorG2.name = 'door2';
      for (const ch of this.doorG.children) this.doorG2.add(twin(ch as THREE.Mesh));
      this.doorG2.position.set(this.doorG.position.x, this.doorG.position.y, -this.doorG.position.z); this.body.add(this.doorG2);
      if (this.inside) { this.inside2 = twin(this.inside); this.inside2.visible = false; this.body.add(this.inside2); }
    }
    if (s.amber) { two.box(0.08, 0.03, 0.3, roofX, top + 0.015, 0, PAL.trim); this.lights.add(new THREE.Mesh(new Build().box(0.1, 0.06, 0.26, roofX, top + 0.06, 0, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: 0xffb020 }))); }
    if (s.bar) {
      two.box(0.1, 0.034, W * 0.62, barX, top + 0.013, 0, PAL.trim);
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
    add(this.topG, glass, this.glassMat); add(this.topG, roof, s.roofCol !== undefined ? SOLID : paint);
    // the bonnet's lid is its own piece, hinged at the back, so that a damaged car can stand it open
    this.lidG.position.set(L / 2 - bonL + 0.01, bonTop, 0); this.body.add(this.lidG);
    this.lidBase = flat ? 0 : -Math.atan(SLOPE / bonL); this.lidG.rotation.z = this.lidBase;
    this.bayG.position.copy(this.lidG.position); this.bayG.rotation.z = this.lidBase; this.body.add(this.bayG);
    if (!flat) {
      // (the lid ends short of the lamps: it ran 0.015 over them, a thousandth higher)
      const own = !!s.stripes, ll = bonL - 0.075;
      // (its top 0.005 over the bonnet: a panel in it, not a slab lying on it. The rest of its thickness is inside the body, and shows when it stands open)
      const lid = new Build().box(ll, 0.025, W * 0.9, ll / 2, -0.0075, 0, own ? color : WH, { tone: 0.94 });
      for (const z of stripeZ) lid.box(ll - 0.01, 0.01, stripeW, ll / 2, 0.006, z, STRIPE);
      if (s.scoop) lid.box(ll * 0.5, 0.05, 0.24, ll * 0.45, 0.03, 0, 0x16181b, { tx: 0.8, tz: 0.8 });
      add(this.lidG, lid, own ? SOLID : paint);
      // under it, for when it has come off: the dark of the engine bay, and the block of the engine in it
      const bay = new Build().box(ll - 0.04, 0.008, W * 0.82, ll / 2, 0.006, 0, 0x17191c).box(ll * 0.5, 0.03, W * 0.4, ll * 0.5, 0.02, 0, 0x3a3f45).box(ll * 0.2, 0.02, W * 0.16, ll * 0.5, 0.045, 0, 0x6b6e73);
      this.bay = add(this.bayG, bay); this.bay.visible = false;
    }
    this.bumper = add(this.body, new Build().box(0.06, 0.08, W * 0.98, L / 2 + 0.012, 0.19, 0, PAL.trim).box(0.012, 0.05, 0.2, L / 2 + 0.046, 0.19, 0, 0xf2f2f2));
    // panels that go a tone darker and sit out of line once the car has taken a beating
    const db = new Build().box(midL * 0.42, (belt - y0) * 0.7, 0.02, xMid + 0.05, y0 + (belt - y0) * 0.5, W / 2 + 0.006, WH, { tone: 0.62, ry: 0.03 });
    if (plainBoot) db.box(bootL * 0.8, 0.02, W * 0.5, xBoot, bootTop + 0.006, -W * 0.15, WH, { tone: 0.62, rx: 0.04 });
    add(this.dents, db, paint); this.dents.visible = false; this.body.add(this.dents);

    // ---- lights: they wrap a little on to the top so they are seen from above
    this.body.add(this.lights);
    // (on a car with a boot or a bonnet a lamp's top is 0.004 over that surface: enough to be seen from above, and level with it, not a block standing on it)
    const tailY = s.load ? y0 + 0.13 : s.tall ? belt + 0.08 : s.bed ? bootTop - 0.05 : plainBoot ? bootTop - 0.0335 : belt - 0.045;
    for (const z of [-1, 1]) {
      const hm = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); this.head.push(hm);
      this.lights.add(new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, L / 2 - 0.02, flat ? belt - 0.07 : bonTop - 0.0335 - SLOPE, z * (W * 0.48 - 0.115), 0xffffff).geometry(), hm)); // (clear of the indicator beside it)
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
    // (dented, the bonnet stands ajar; failing, well up; a wreck has lost it, and the engine shows)
    this.lidG.rotation.z = this.lidBase + [0, 6, 24, 0][n] * DEG;
    this.lidG.visible = !wreck; if (this.bay) this.bay.visible = wreck;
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
    this.doorG.rotation.y = -(d.door ?? 0) * 1.15;
    if (this.inside) this.inside.visible = (d.door ?? 0) > 0.01;
    if (this.doorG2) this.doorG2.rotation.y = (d.door2 ?? 0) * 1.15;
    if (this.inside2) this.inside2.visible = (d.door2 ?? 0) > 0.01;
    if (this.workG) {
      const k = d.work ?? 0;
      if (this.workKind === 'ladder') this.workG.rotation.z = k * 0.85;
      else if (this.workKind === 'boom') { this.workG.rotation.z = -k * 0.4; if (this.hookG) this.hookG.rotation.z = k * 0.4; }
      else if (k > 0) this.workG.rotation.y += dt * 0.9 * k;
    }
    // wheels roll with the road and the front pair turn with the wheel
    this.st = ease(this.st, d.steer, dt, 0.08);
    for (const w of this.wheels) {
      if (!wreck) w.spin.rotation.z -= (d.speed / WR) * dt * (w.side < 0 ? -1 : 1);
      w.steer.rotation.y = (w.steer.userData.base as number) + (w.front && !wreck ? -this.st * 28 * DEG : 0);
    }
    // the body leans out of a turn and dips under the brakes; a standing car is still
    this.roll = ease(this.roll, clamp(-d.lat * 0.011, -0.075, 0.075), dt, 0.12);
    this.pitch = ease(this.pitch, clamp(d.accel * 0.0045, -0.055, 0.035), dt, 0.1);
    this.bv += (-this.by * 220 - this.bv * 16) * dt; this.by += this.bv * dt;
    this.body.rotation.set(this.roll, 0, this.pitch);
    this.body.position.y = this.by - Math.abs(this.roll) * 0.1;
    // lights
    const lit = d.night && !wreck;
    this.head[0].color.setHex(lit ? PAL.headlight : PAL.headlightOff);
    this.head[1].color.setHex(lit && this.damage < 1 ? PAL.headlight : this.damage >= 1 ? 0x3a3a36 : PAL.headlightOff);
    this.tailMat.color.setHex(d.brake ? PAL.brake : lit ? PAL.tail : PAL.tailOff);
    for (const t of this.tails) t.scale.set(1, d.brake ? 1.15 : 1, d.brake ? 1.2 : 1);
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

/** A motorbike or a bicycle, and its rider: a whole person, sitting, with their hands on the bars. Every tube is laid from one named point to another, so the frame meets itself and its wheels. */
export class BikeArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private lean = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = []; private rider: Figure;
  private headMat = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private fan: THREE.Mesh; private roll = 0; private wr: number;
  private cycle: boolean;
  constructor(color: number, look: Look, kind: 'moto' | 'cycle' | 'scooter' | 'police' = 'moto') {
    const cycle = this.cycle = kind === 'cycle', scoot = kind === 'scooter';
    const add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    const CHROME = 0xbfc5ca, across = { rx: Math.PI / 2 };
    const wr = this.wr = cycle ? 0.14 : scoot ? 0.11 : 0.15, hubX = cycle ? 0.335 : scoot ? 0.39 : 0.425;
    // the points the bike is hung on: both hubs, and the head the fork turns in
    const R: [number, number] = [-hubX, wr], F: [number, number] = [hubX, wr], HD: [number, number] = cycle ? [0.215, 0.45] : scoot ? [0.27, 0.46] : [0.27, 0.5];
    this.group.add(this.lean);
    const wgeo = (cycle ? new Build().prism(8, wr * 2, 0.04, 0, 0, 0, PAL.tyre, across).prism(8, 0.21, 0.045, 0, 0, 0, CHROME, across)
      : new Build().prism(8, wr * 2, scoot ? 0.09 : 0.11, 0, 0, 0, PAL.tyre, across).prism(6, wr, scoot ? 0.095 : 0.115, 0, 0, 0, PAL.hub, across)).geometry();
    const rear = new THREE.Mesh(wgeo, SOLID); rear.position.set(R[0], R[1], 0); rear.castShadow = true; this.lean.add(rear);
    this.fork.position.set(HD[0], HD[1], 0); this.lean.add(this.fork);
    const fx = F[0] - HD[0], fy = F[1] - HD[1];
    const front = new THREE.Mesh(wgeo, SOLID); front.position.set(fx, fy, 0); front.castShadow = true; this.fork.add(front);
    this.wheels = [rear, front];
    const body = new Build(), fk = new Build();
    let seat: [number, number], barY: number, barZ: number, legs: [number, number] | null = null, barBack = 0.02;
    if (scoot) {
      // a scooter: a flat board for the feet, a body under the seat, and a shield in front of the knees
      body.box(0.36, 0.05, 0.22, -0.02, 0.15, 0, color).box(0.34, 0.24, 0.22, -0.27, 0.27, 0, color).box(0.32, 0.05, 0.2, -0.27, 0.415, 0, PAL.trim);
      body.box(0.05, 0.36, 0.24, 0.2, 0.3, 0, color, { rz: 0.12 }).tube(0.2, 0.42, HD[0], HD[1], 0.05, color);
      for (const z of [-0.055, 0.055]) fk.tube(0, 0, fx, fy, 0.035, CHROME, z);
      barY = 0.14; barZ = 0.17;
      barBack = 0.12; // (the bars are raked well back, to where somebody sitting upright can hold them)
      fk.tube(0, 0, -barBack, barY, 0.035, PAL.trim).box(0.035, 0.035, barZ * 2 + 0.05, -barBack, barY, 0, PAL.trim).box(0.2, 0.03, 0.1, fx, fy + 0.13, 0, color);
      this.fork.add(new THREE.Mesh(new Build().box(0.02, 0.06, 0.09, 0.04, 0.06, 0, 0xffffff).geometry(), this.headMat));
      this.lean.add(new THREE.Mesh(new Build().box(0.03, 0.04, 0.1, -0.45, 0.36, 0, 0xffffff).geometry(), this.tailMat));
      seat = [-0.16, 0.44]; legs = [25, -20];
    } else if (cycle) {
      const BB: [number, number] = [-0.03, 0.15], S: [number, number] = [-0.12, 0.5], t = 0.03;
      body.tube(BB[0], BB[1], S[0], S[1], t, color).tube(S[0] + 0.01, S[1] - 0.04, HD[0] - 0.01, HD[1] + 0.02, t, color).tube(BB[0], BB[1], HD[0] + 0.012, HD[1] - 0.05, t, color);
      for (const z of [-0.035, 0.035]) body.tube(BB[0], BB[1], R[0], R[1], t * 0.8, color, z).tube(S[0] + 0.01, S[1] - 0.05, R[0], R[1], t * 0.8, color, z);
      body.box(0.18, 0.035, 0.09, S[0], S[1] + 0.015, 0, 0x3a2a1c).prism(8, 0.11, 0.015, BB[0], BB[1], 0.05, CHROME, across);
      for (const z of [-0.035, 0.035]) fk.tube(0.012, -0.05, fx, fy, t * 0.8, color, z);
      fk.tube(0.012, -0.05, -0.02, 0.17, t, color);
      seat = [S[0], S[1] + 0.0325]; barY = 0.17; barZ = 0.17;
      fk.box(0.03, 0.03, barZ * 2 + 0.04, -0.02, barY, 0, PAL.trim);
    } else {
      body.box(0.3, 0.18, 0.16, -0.02, 0.24, 0, PAL.iron);                                                    // the engine
      body.box(0.3, 0.12, 0.2, 0.06, 0.42, 0, color, { tx: 0.8, tz: 0.8 });                                    // the tank
      body.box(0.36, 0.05, 0.18, -0.24, 0.42, 0, PAL.trim);                                                    // the seat
      body.box(0.26, 0.04, 0.13, -0.44, 0.375, 0, color);                                                      // the rear mudguard, carried under the back of the seat
      body.tube(0.1, 0.4, HD[0], HD[1], 0.06, PAL.iron);                                                       // the neck of the frame, from the tank to the head the fork turns in
      for (const z of [-0.07, 0.07]) body.tube(-0.1, 0.2, R[0], R[1], 0.04, PAL.iron, z);                      // the arm the back wheel is on
      body.tube(-0.05, 0.17, -0.5, 0.2, 0.055, CHROME, 0.11);                                                  // the exhaust
      for (const z of [-0.065, 0.065]) fk.tube(0, 0, fx, fy, 0.04, CHROME, z);
      fk.box(0.24, 0.03, 0.12, fx, fy + 0.17, 0, color).box(0.08, 0.1, 0.14, 0.05, 0.02, 0, PAL.trim);         // the front mudguard, and the lamp's housing
      barY = 0.1; barZ = 0.2;
      fk.tube(0, 0, -0.02, barY, 0.04, PAL.trim).box(0.04, 0.04, barZ * 2 + 0.06, -0.02, barY, 0, PAL.trim);
      this.fork.add(new THREE.Mesh(new Build().box(0.02, 0.07, 0.1, 0.1, 0.02, 0, 0xffffff).geometry(), this.headMat));
      this.lean.add(new THREE.Mesh(new Build().box(0.03, 0.04, 0.1, -0.58, 0.375, 0, 0xffffff).geometry(), this.tailMat));
      seat = [-0.17, 0.445];
      if (kind === 'police') {
        // a police bike: white panels on its sides, and a blue light on a stalk behind the rider
        body.box(0.32, 0.1, 0.17, -0.02, 0.26, 0, 0xf2f2f2).tube(-0.5, 0.39, -0.5, 0.62, 0.03, PAL.trim);
        this.lean.add(new THREE.Mesh(new Build().box(0.06, 0.06, 0.06, -0.5, 0.66, 0, 0xffffff).geometry(), new THREE.MeshBasicMaterial({ color: PAL.sirenB })));
      }
    }
    add(this.lean, body); add(this.fork, fk);
    // the rider is one of the city's people, sat on the saddle: hips on the seat, hands on the bars
    const f = this.rider = new Figure(look), rx = seat[0], ry = seat[1] - 0.26;
    f.calm = true;
    f.root.position.set(rx, ry, 0); f.s.seat = cycle ? 2 : scoot ? 3 : 1; f.s.legs = legs; f.s.grip = [HD[0] - barBack - rx, HD[1] + barY - ry, barZ];
    this.lean.add(f.root); this.tris += f.tris;
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(hubX + wr, 0.02, 0); this.fan.scale.set(0.8, 1, 0.6); this.group.add(this.fan);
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

/** A tank. Heavy shapes, each plainly what it is: cleated tracks on big wheels, a hull with a sloping front, an angular turret with a thick gun, one raised round hatch. */
export class TankArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private turret = new THREE.Group(); private rollers: THREE.Mesh[] = []; private head = new THREE.MeshBasicMaterial({ color: PAL.headlightOff });
  constructor(color: number) {
    const L = 2.3, W = 1.2, add = (p: THREE.Object3D, b: Build) => { const m = b.mesh(); p.add(m); this.tris += b.tris; return m; };
    const tone = (k: number) => new THREE.Color(color).multiplyScalar(k).getHex(), dark = tone(0.7), light = tone(1.12), TRACK = 0x16181b, along = { rz: -Math.PI / 2 }, tz = W / 2 - 0.14;
    const b = new Build();
    for (const z of [-1, 1]) {
      b.box(L * 0.84, 0.3, 0.28, 0, 0.16, z * tz, TRACK, { tx: 1.19 });                                         // a track, longer at the top than on the ground
      for (let k = 0; k < 12; k++) b.box(0.05, 0.022, 0.13, -L * 0.46 + k * (L * 0.92 / 11), 0.32, z * (tz + 0.075), 0x3a3f45); // its cleats, along the outer edge
      b.box(L * 0.86, 0.04, 0.16, 0, 0.33, z * (tz - 0.06), color);                                             // the guard over its inner half
    }
    b.box(L * 0.9, 0.16, W - 0.56, 0, 0.2, 0, dark);                                                            // the lower hull, between the tracks
    b.box(L * 0.74, 0.2, W - 0.5, -L * 0.12, 0.38, 0, color).box(L * 0.24, 0.2, W - 0.5, L * 0.37, 0.38, 0, color, { drop: 0.15 }); // the upper hull, flat on top where the turret sits, and its front sloping away
    b.box(L * 0.32, 0.07, W - 0.56, -L * 0.3, 0.495, 0, dark).box(L * 0.24, 0.015, W - 0.72, -L * 0.3, 0.538, 0, TRACK); // the engine deck and its grille
    add(this.group, b);
    for (const z of [-1, 1]) this.group.add(new THREE.Mesh(new Build().box(0.05, 0.07, 0.12, L * 0.47, 0.33, z * 0.2, 0xffffff).geometry(), this.head));
    const wgeo = new Build().prism(8, 0.27, 0.02, 0, 0, 0, 0x3a3f45, { rx: Math.PI / 2 }).prism(6, 0.11, 0.03, 0, 0, 0, dark, { rx: Math.PI / 2 }).geometry();
    for (const z of [-1, 1]) for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(-L * 0.34 + k * L * 0.17, 0.145, z * (W / 2 + 0.003)); this.group.add(w); this.rollers.push(w); }
    this.turret.position.set(-0.08, 0, 0); this.group.add(this.turret);
    const t = new Build();
    t.box(0.78, 0.25, 0.74, 0, 0.605, 0, light, { tx: 0.78, tz: 0.72, dx: -0.03 });                              // the turret
    t.box(0.34, 0.23, 0.6, 0.5, 0.595, 0, light, { drop: 0.13, tz: 0.6 });                                       // its wedge of a front
    t.box(0.28, 0.17, 0.56, -0.5, 0.6, 0, color, { tz: 0.85 });                                                  // and the overhang at its back
    t.box(0.14, 0.2, 0.32, 0.68, 0.57, 0, dark);                                                                 // the block the gun is set in
    t.prism(6, 0.13, 0.86, 1.16, 0.57, 0, dark, along).prism(6, 0.2, 0.17, 1.6, 0.57, 0, TRACK, along);          // the gun, and the brake on its muzzle
    t.prism(8, 0.27, 0.08, -0.03, 0.77, 0, color).prism(6, 0.16, 0.02, -0.03, 0.815, 0, dark);                     // one raised round hatch, in the middle of the turret's top, with nothing mounted on it
    add(this.turret, t);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.rollers) w.rotation.z -= (d.speed / 0.135) * dt;
    this.turret.rotation.y = -(d.turret ?? 0);
    this.head.color.setHex(d.night ? PAL.headlight : PAL.headlightOff);
  }
}

/** A helicopter: a glass bubble of a nose, a cabin, a tapering tail boom and fin, skids, and four blades with yellow tips. */
export class HeliArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private rotor = new THREE.Group(); private tail = new THREE.Group(); private disc: THREE.Mesh; private bladeMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
  private red = new THREE.MeshBasicMaterial({ color: 0x5a1616 }); private t = 0;
  constructor(color: number) {
    const L = 2.3, W = 0.9, add = (p: THREE.Object3D, b: Build, m: THREE.Material = SOLID) => { const x = b.mesh(m); p.add(x); this.tris += b.tris; return x; };
    const dark = new THREE.Color(color).multiplyScalar(0.7).getHex(), SKID = 0x16181b, b = new Build();
    b.box(L * 0.5, 0.2, W * 0.7, L * 0.14, 0.35, 0, color, { tz: 0.92 });                                      // the belly
    b.box(L * 0.16, 0.2, W * 0.56, L * 0.44, 0.35, 0, color, { drop: 0.13, tz: 0.7 });                         // the nose, sloping away under the glass
    b.box(L * 0.27, 0.32, W * 0.7, L * 0.03, 0.61, 0, color, { tx: 0.86, tz: 0.78, dx: -0.02 });               // the cabin
    b.box(L * 0.3, 0.3, W * 0.66, L * 0.31, 0.6, 0, PAL.glass, { tx: 0.34, tz: 0.66, dx: -0.13 });             // the bubble
    for (const z of [-1, 1]) b.box(L * 0.52, 0.05, 0.02, L * 0.13, 0.4, z * (W * 0.345), 0xf2efe6);            // a white band along each side
    b.prism(6, 0.24, L * 0.52, -L * 0.32, 0.6, 0, color, { rz: Math.PI / 2, tx: 0.4, tz: 0.4 });               // the tail boom, tapering
    b.box(0.26, 0.46, 0.05, -L * 0.52, 0.8, 0, dark, { tx: 0.45, dx: -0.1 }).box(0.2, 0.035, 0.5, -L * 0.46, 0.63, 0, dark); // fin and tailplane
    b.box(0.56, 0.15, 0.36, L * 0.03, 0.83, 0, dark, { tx: 0.7, tz: 0.7 }).prism(6, 0.09, 0.16, L * 0.08, 0.94, 0, 0x2b2b2b); // engine cover and mast
    for (const z of [-1, 1]) {
      b.box(L * 0.56, 0.04, 0.05, L * 0.12, 0.03, z * W * 0.3, SKID);
      for (const x of [-1, 1]) b.box(0.04, 0.24, 0.04, L * 0.12 + x * L * 0.15, 0.15, z * W * 0.3, SKID); // (the struts stand under the belly's edge, so they meet it)
    }
    b.box(0.34, 0.06, 0.06, L * 0.42, 0.22, 0, 0x111111);                                                       // the nose gun
    add(this.group, b);
    this.group.add(new THREE.Mesh(new Build().box(0.05, 0.05, 0.05, -L * 0.54, 1.05, 0, 0xffffff).geometry(), this.red));
    this.rotor.position.set(L * 0.08, 1.03, 0); this.group.add(this.rotor);
    const rb = new Build().prism(6, 0.2, 0.06, 0, 0, 0, 0x2b2b2b);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.3, c = Math.cos(a), s = -Math.sin(a); rb.box(1.22, 0.022, 0.13, c * 0.7, 0, s * 0.7, 0x15181c, { ry: a }).box(0.14, 0.024, 0.13, c * 1.36, 0, s * 1.36, 0xf1c40f, { ry: a }); }
    add(this.rotor, rb, this.bladeMat);
    this.disc = new THREE.Mesh(new THREE.RingGeometry(0.15, 1.43, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15181c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    this.rotor.add(this.disc);
    this.tail.position.set(-L * 0.53, 0.84, 0.07); this.group.add(this.tail);
    add(this.tail, new Build().box(0.46, 0.06, 0.02, 0, 0, 0, 0x15181c).box(0.06, 0.46, 0.02, 0, 0, 0.001, 0x15181c), this.bladeMat);
  }
  update(dt: number, d: CarDrive) {
    const r = d.rotor ?? 0; this.t += dt;
    this.rotor.rotation.y += r * dt * 34; this.tail.rotation.z += r * dt * 50;
    // at speed the blades are half there over a faint disc, so they read as turning and do not strobe
    this.disc.visible = r > 0.5; this.bladeMat.opacity = r > 0.5 ? 0.55 : 1;
    this.red.color.setHex(Math.floor(this.t * 1.5) % 2 === 0 ? 0xff2222 : 0x5a1616);
  }
}

/** Somebody sitting in a seat: their hips on it, their feet on the floor in front, their hands on a wheel if there is one. Points are measured in the vehicle. */
function sitter(look: Look, x: number, seatTop: number, legs: [number, number], wheel?: [number, number, number]): Figure {
  const f = new Figure(look), y = seatTop - 0.26;
  f.root.position.set(x, y, 0); f.s.seat = 3; f.s.legs = legs; f.calm = true;
  if (wheel) f.s.grip = [wheel[0] - x, wheel[1] - y, wheel[2]];
  return f;
}
const DRIVER: Look = { top: 0x9aa5b1, legs: 0x2a2f38, skin: PAL.skin[2], hair: PAL.hair[1] };

/** A forklift: a small body with a weight at the back, a mast and two forks in front, and a cage over the driver. */
export class ForkliftArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private wheels: THREE.Mesh[] = []; private driver: Figure;
  constructor(color: number) {
    const DARK = 0x2b2b2b, b = new Build();
    b.box(0.52, 0.2, 0.6, -0.08, 0.22, 0, color);                                                               // the body
    b.box(0.18, 0.3, 0.62, -0.43, 0.27, 0, DARK);                                                               // the weight at the back
    b.box(0.24, 0.12, 0.4, -0.16, 0.38, 0, color, { tone: 0.8 }).box(0.05, 0.2, 0.36, -0.27, 0.54, 0, 0x3a2a1c); // the seat and its back
    for (const z of [-0.16, 0.16]) b.box(0.05, 0.96, 0.05, 0.2, 0.54, z, DARK);                                  // the mast
    b.box(0.05, 0.05, 0.37, 0.2, 1.0, 0, DARK).box(0.03, 0.26, 0.42, 0.24, 0.165, 0, DARK); // (the plate the forks are on comes down to them)
    for (const z of [-0.14, 0.14]) b.box(0.34, 0.03, 0.08, 0.42, 0.06, z, 0x9aa0a6);                             // the forks
    for (const x of [-0.3, 0.12]) for (const z of [-0.27, 0.27]) b.box(0.04, 0.7, 0.04, x, 0.67, z, DARK);       // the cage, clear of the driver's head
    b.box(0.5, 0.03, 0.62, -0.09, 1.035, 0, DARK);
    b.tube(0.12, 0.32, 0.05, 0.58, 0.03, DARK).box(0.03, 0.13, 0.13, 0.05, 0.6, 0, DARK);                        // the wheel on its column
    const m = b.mesh(); this.group.add(m); this.tris += b.tris;
    const wgeo = new Build().prism(8, 0.22, 0.1, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.1, 0.105, 0, 0, 0, 0xf1c40f, { rx: Math.PI / 2 }).geometry();
    for (const x of [0.08, -0.3]) for (const z of [-0.3, 0.3]) { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(x, 0.11, z); w.castShadow = true; this.group.add(w); this.wheels.push(w); }
    const f = this.driver = sitter(DRIVER, -0.14, 0.44, [80, -75], [0.05, 0.6, 0.07]); this.group.add(f.root); this.tris += f.tris;
  }
  update(dt: number, d: CarDrive) { for (const w of this.wheels) w.rotation.z -= (d.speed / 0.11) * dt; this.driver.update(dt); }
}

/** A golf cart: two seats on a low floor, under a canopy on four posts. */
export class CartArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private wheels: THREE.Mesh[] = []; private driver: Figure;
  constructor(color: number) {
    const PALE = 0xf5f1e6, DARK = 0x2b2b2b, b = new Build();
    b.box(1.08, 0.08, 0.56, 0, 0.17, 0, color);                                                                 // the floor
    b.box(0.24, 0.2, 0.56, 0.38, 0.31, 0, color, { drop: 0.1 });                                                // the front
    b.box(0.3, 0.16, 0.52, -0.16, 0.29, 0, color).box(0.3, 0.04, 0.5, -0.16, 0.39, 0, PALE).box(0.05, 0.2, 0.5, -0.3, 0.5, 0, PALE); // the bench
    b.box(0.22, 0.12, 0.56, -0.39, 0.27, 0, color);                                                             // the deck behind it
    for (const x of [0.28, -0.42]) for (const z of [-0.26, 0.26]) b.box(0.03, 0.8, 0.03, x, 0.6, z, DARK);      // four posts
    b.box(0.9, 0.03, 0.6, -0.07, 1.015, 0, PALE);                                                               // and the canopy on them, above the driver's head
    b.tube(0.3, 0.38, 0.18, 0.52, 0.03, DARK).box(0.03, 0.12, 0.12, 0.17, 0.53, 0.06, DARK);                    // the wheel
    const m = b.mesh(); this.group.add(m); this.tris += b.tris;
    const wgeo = new Build().prism(8, 0.2, 0.09, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.1, 0.095, 0, 0, 0, PAL.hub, { rx: Math.PI / 2 }).geometry();
    for (const x of [0.36, -0.36]) for (const z of [-0.27, 0.27]) { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(x, 0.1, z); w.castShadow = true; this.group.add(w); this.wheels.push(w); }
    const f = this.driver = sitter({ ...DRIVER, top: 0x9fe0c8, hat: 'cap', hatCol: 0xf5f1e6 }, -0.14, 0.41, [55, -50], [0.17, 0.53, 0.06]); f.root.position.z = 0.06; this.group.add(f.root); this.tris += f.tris;
  }
  update(dt: number, d: CarDrive) { for (const w of this.wheels) w.rotation.z -= (d.speed / 0.1) * dt; this.driver.update(dt); }
}

/** A boat: a hull that comes to a point at the bow, a motor hung on the back, and somebody in it. The speedboat has a deck and a windscreen; the dinghy is open with a rim round it. */
export class BoatArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private driver: Figure;
  constructor(color: number, private dinghy = false) {
    const DARK = 0x2b2b2b, PALE = 0xe8e2d0, b = new Build();
    if (dinghy) {
      const L = 1.3, W = 0.6, rim = new THREE.Color(color).multiplyScalar(0.72).getHex();
      b.box(L * 0.66, 0.16, W, -L * 0.17, 0.08, 0, color).box(L * 0.34, 0.16, W, L * 0.33, 0.08, 0, color, { nose: 0.45 });   // the hull, blunt at the bow
      b.box(L * 0.62, 0.012, W * 0.62, -L * 0.15, 0.166, 0, 0x2b2d31);                                                         // its open floor
      for (const z of [-1, 1]) b.box(L * 0.66, 0.05, 0.07, -L * 0.17, 0.185, z * (W / 2 - 0.035), rim);                        // the rim
      b.box(0.07, 0.05, W, -L / 2 + 0.035, 0.185, 0, rim).box(0.1, 0.06, W * 0.86, -0.2, 0.23, 0, 0x8a6b45);                   // the stern, and a bench across the rim
      b.box(0.1, 0.24, 0.12, -L / 2 + 0.03, 0.26, 0, DARK);                                                                    // the motor
      this.driver = sitter({ ...DRIVER, top: 0xe67e22 }, -0.2, 0.26, [88, -40]);
    } else {
      const L = 2.2, W = 0.8;
      b.box(L * 0.62, 0.24, W, -L * 0.19, 0.12, 0, color).box(L * 0.38, 0.24, W, L * 0.31, 0.12, 0, color, { nose: 0.12 });    // the hull, coming to a point
      b.box(L * 0.6, 0.02, W * 0.86, -L * 0.19, 0.25, 0, PALE).box(L * 0.36, 0.02, W * 0.86, L * 0.3, 0.25, 0, PALE, { nose: 0.1 }); // the deck
      b.box(0.62, 0.012, W * 0.62, -0.42, 0.266, 0, 0x2b2d31);                                                                 // the well the driver sits in
      b.box(0.04, 0.16, W * 0.7, -0.06, 0.33, 0, PAL.glass, { rz: 0.4 });                                                      // the windscreen
      b.box(0.22, 0.1, 0.5, -0.5, 0.31, 0, 0x6b4a2b).box(0.03, 0.12, 0.12, -0.2, 0.42, 0.07, DARK).tube(-0.14, 0.27, -0.2, 0.4, 0.03, DARK); // a seat, and the wheel
      b.box(0.14, 0.3, 0.18, -L / 2 + 0.05, 0.25, 0, DARK);                                                                    // the motor
      this.driver = sitter({ ...DRIVER, top: 0x2e86c1, shortSleeves: true }, -0.5, 0.36, [82, -75], [-0.2, 0.42, 0.07]);
      this.driver.root.position.z = 0.07;
    }
    const m = b.mesh(); this.group.add(m); this.tris += b.tris;
    this.group.add(this.driver.root); this.tris += this.driver.tris;
  }
  update(dt: number) { this.driver.update(dt); }
}

/** The vehicles made so far, in the order of the game's own list, with the number each has there and a colour to show it in. */
export const VEHICLES: { key: string; name: string; type: number; color: number; make: (color: number) => VehicleArt }[] = [
  ...(['compact', 'sedan', 'taxi', 'sports', 'muscle', 'pickup', 'van', 'bus', 'truck', 'cop', 'swat'] as const).map((key, type) => ({
    key, name: SPECS[key].name, type, color: [0x27ae60, 0xc0392b, 0xf1c40f, 0xe74c3c, 0x1f618d, 0xd35400, 0xecf0f1, 0x2e86c1, 0x784212, 0x1b2631, 0x17202a][type], make: (c: number) => new CarArt(SPECS[key], c) as VehicleArt })),
  { key: 'tank', name: 'Tank', type: 11, color: 0x4b5320, make: c => new TankArt(c) },
  { key: 'moto', name: 'Motorbike', type: 12, color: 0xc0392b, make: c => new BikeArt(c, { top: 0x2c3e50, legs: 0x22252b, skin: PAL.skin[1], hair: PAL.hair[0], hat: 'helmet', hatCol: 0x1c1c1c }) },
  { key: 'bicycle', name: 'Bicycle', type: 13, color: 0x2ecc71, make: c => new BikeArt(c, { top: 0x3498db, legs: 0x2d3436, skin: PAL.skin[3], hair: PAL.hair[0], shortSleeves: true, shorts: true, hat: 'cap', hatCol: 0xf5f1e6 }, 'cycle') },
  { key: 'heli', name: 'Helicopter', type: 14, color: 0xb03a2e, make: c => new HeliArt(c) },
  { key: 'suv', name: SPECS.suv.name, type: 15, color: 0x5d6d7e, make: c => new CarArt(SPECS.suv, c) },
  { key: 'convertible', name: SPECS.convertible.name, type: 16, color: 0xe74c3c, make: c => new CarArt(SPECS.convertible, c) },
  { key: 'lowrider', name: SPECS.lowrider.name, type: 17, color: 0x7d3c98, make: c => new CarArt(SPECS.lowrider, c) },
  { key: 'limo', name: SPECS.limo.name, type: 18, color: 0x111111, make: c => new CarArt(SPECS.limo, c) },
  { key: 'scooter', name: 'Scooter', type: 19, color: 0xa5d4f0, make: c => new BikeArt(c, { top: 0xf2a7b8, legs: 0x2d3e50, skin: PAL.skin[0], hair: PAL.hair[3], hat: 'helmet', hatCol: 0xf5f1e6 }, 'scooter') },
  { key: 'boxtruck', name: SPECS.boxtruck.name, type: 20, color: 0xd68910, make: c => new CarArt(SPECS.boxtruck, c) },
  { key: 'tanker', name: SPECS.tanker.name, type: 21, color: 0xbdc3c7, make: c => new CarArt(SPECS.tanker, c) },
  { key: 'garbage', name: SPECS.garbage.name, type: 22, color: 0x1e8449, make: c => new CarArt(SPECS.garbage, c) },
  { key: 'schoolbus', name: SPECS.schoolbus.name, type: 23, color: 0xf1c40f, make: c => new CarArt(SPECS.schoolbus, c) },
  { key: 'icecream', name: SPECS.icecream.name, type: 24, color: 0xf5f1e6, make: c => new CarArt(SPECS.icecream, c) },
  { key: 'news', name: SPECS.news.name, type: 25, color: 0xecf0f1, make: c => new CarArt(SPECS.news, c) },
  { key: 'armoured', name: SPECS.armoured.name, type: 26, color: 0x7f8c8d, make: c => new CarArt(SPECS.armoured, c) },
  { key: 'ambulance', name: SPECS.ambulance.name, type: 27, color: 0xf5f1e6, make: c => new CarArt(SPECS.ambulance, c) },
  { key: 'fire', name: SPECS.fire.name, type: 28, color: 0xc0392b, make: c => new CarArt(SPECS.fire, c) },
  { key: 'guntruck', name: SPECS.guntruck.name, type: 29, color: 0x4b5320, make: c => new CarArt(SPECS.guntruck, c) },
  { key: 'tow', name: SPECS.tow.name, type: 30, color: 0xd68910, make: c => new CarArt(SPECS.tow, c) },
  { key: 'forklift', name: 'Forklift', type: 31, color: 0xf39c12, make: c => new ForkliftArt(c) },
  { key: 'golfcart', name: 'Golf cart', type: 32, color: 0x9fe0c8, make: c => new CartArt(c) },
  { key: 'policebike', name: 'Police bike', type: 33, color: 0x1b2631, make: c => new BikeArt(c, { top: 0x1f4fd8, legs: 0x141a24, skin: PAL.skin[2], hair: PAL.hair[0], hat: 'helmet', hatCol: 0xf2f2f2 }, 'police') },
  { key: 'speedboat', name: 'Speedboat', type: 34, color: 0xe74c3c, make: c => new BoatArt(c) },
  { key: 'dinghy', name: 'Dinghy', type: 35, color: 0xf39c12, make: c => new BoatArt(c, true) },
];
