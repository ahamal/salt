// Vehicles at the new level of detail (docs/archive/ART_DIRECTION.md sections 8 and 9). Every ordinary
// car is the same handful of parts in different proportions: a lower body with a bonnet and a
// boot that sit lower than the cabin, a tapered glass cabin, a roof in the car's own paint,
// bumpers, and four wheels that stand a little proud of the body so they show from above.
//
// Forward is +x, up is +y. Sizes are the simulation's own (src/sim/data/vehicles.ts).
import * as THREE from 'three';
import { Build, SOLID, DEG, clamp, ease } from './shapes';
import { PAL } from './palette';
import { settleAll } from './settle';
import { CARS, DRAWN } from '../../sim/data/vehicles';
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
  /** What is carried behind the cab on a bare chassis: a roped canvas load, a plain box, a round tank, a rubbish hopper, a fire engine's body and ladder, a tow truck's flat back and boom, painted sides with sacks between them. */
  load?: 'canvas' | 'box' | 'tank' | 'hopper' | 'ladder' | 'boom' | 'sides';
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
  /** A microbus: nose, windscreen and roof one unbroken slope, as on a fast train, and a dark band of glass down each side. */
  micro?: boolean;
  /** Kathmandu's: a bus or a lorry painted all over by hand; a jeep with a wheel on its back door. Boxy ones have a post at each corner of the glass. */
  folk?: 'bus' | 'truck'; jeep?: boolean; /** A small hatchback with a body of its own (`hatchShell`); and one that is a Kathmandu taxi, with a yellow sign at the front of its roof. */ small?: boolean; townTaxi?: boolean; posts?: boolean;
  /** Its wheels' radius and where its axles are, if not as other cars have them; the colour of its bumper. How tall the lorry itself is, under a load piled higher than it (which `piled` says it has). */
  wr?: number; axles?: number[]; bumperCol?: number; stand?: number; piled?: boolean;
  cone?: boolean; dish?: boolean; cross?: boolean; amber?: boolean; slits?: boolean; gun?: boolean;
}

const SEDAN = { bonnet: 0.3, boot: 0.26, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.66, roofShift: 0.03 };
/** The shape of each car. What it is called and how big it is are the simulation's (src/sim/data/vehicles.ts), found by its number there. */
const SHAPES: Record<string, Omit<CarSpec, 'name' | 'L' | 'W' | 'H'> & { type: number }> = {
  compact: { type: 0, bonnet: 0.24, boot: 0.04, bonnetDrop: 0.06, bootDrop: 0.02, belt: 0.5, roofK: 0.8, roofShift: 0.03 },
  sedan: { type: 1, ...SEDAN },
  taxi: { type: 2, ...SEDAN, sign: true },
  sports: { type: 3, bonnet: 0.4, boot: 0.22, bonnetDrop: 0.05, bootDrop: 0.03, belt: 0.52, roofK: 0.58, roofShift: 0.07, stripes: 1, spoiler: true },
  muscle: { type: 4, bonnet: 0.37, boot: 0.2, bonnetDrop: 0.04, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.06, stripes: 2, scoop: true },
  pickup: { type: 5, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true },
  van: { type: 6, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, rack: true },
  bus: { type: 7, bonnet: 0, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, bus: true, band: 0xf2f2f2, hatch: true },
  truck: { type: 8, bonnet: 0.1, boot: 0.63, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'canvas' },
  cop: { type: 9, ...SEDAN, bar: true, panda: true, roofCol: 0xf2f2f2 },
  swat: { type: 10, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, bar: true, panda: true, armour: true },
  // ---- the vehicles of city life (numbers 15 to 35 in the game's list)
  suv: { type: 15, bonnet: 0.27, boot: 0.03, bonnetDrop: 0.07, bootDrop: 0.02, belt: 0.5, roofK: 0.88, roofShift: 0.03, rails: true },
  convertible: { type: 16, bonnet: 0.32, boot: 0.26, bonnetDrop: 0.03, bootDrop: 0.02, belt: 0.62, roofK: 0.66, roofShift: 0.03, open: true },
  lowrider: { type: 17, bonnet: 0.34, boot: 0.27, bonnetDrop: 0.03, bootDrop: 0.03, belt: 0.52, roofK: 0.6, roofShift: 0.04, sill: 0xe8e8e8, roofCol: 0xf5f1e6 },
  limo: { type: 18, bonnet: 0.2, boot: 0.15, bonnetDrop: 0.05, bootDrop: 0.04, belt: 0.52, roofK: 0.93, roofShift: 0.02, windows: 5, sunroof: true },
  boxtruck: { type: 20, bonnet: 0.1, boot: 0.62, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'box' },
  tanker: { type: 21, bonnet: 0.09, boot: 0.68, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'tank' },
  garbage: { type: 22, bonnet: 0.1, boot: 0.65, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.72, roofShift: 0.05, load: 'hopper' },
  schoolbus: { type: 23, bonnet: 0.12, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.97, roofShift: 0, tz: 0.92, windows: 7, band: 0x111111 },
  icecream: { type: 24, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, band: 0xf2a7b8, cone: true },
  news: { type: 25, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.22, band: 0x2e86c1, dish: true },
  armoured: { type: 26, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.44, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, band: 0x1e5631, slits: true },
  ambulance: { type: 27, bonnet: 0.13, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.42, roofK: 0.6, roofShift: 0, tall: true, cab: 0.2, band: 0xd22b2b, bar: true, cross: true },
  fire: { type: 28, bonnet: 0.09, boot: 0.66, bonnetDrop: 0.07, bootDrop: 0, belt: 0.4, roofK: 0.74, roofShift: 0.05, load: 'ladder', bar: true },
  guntruck: { type: 29, bonnet: 0.27, boot: 0.41, bonnetDrop: 0.06, bootDrop: 0.03, belt: 0.5, roofK: 0.82, roofShift: 0.02, bed: true, gun: true },
  microbus: { type: 36, bonnet: 0, boot: 0, bonnetDrop: 0.07, bootDrop: 0, belt: 0.5, roofK: 0.6, roofShift: 0, tall: true, micro: true, band: 0x2471a3 },
  towntaxi: { type: 38, bonnet: 0.26, boot: 0, bonnetDrop: 0, bootDrop: 0, belt: 0.567, roofK: 0.5, roofShift: 0.05, small: true, townTaxi: true },
  hatchback: { type: 45, bonnet: 0.26, boot: 0, bonnetDrop: 0, bootDrop: 0, belt: 0.567, roofK: 0.5, roofShift: 0.05, small: true },
  paintedbus: { type: 39, bonnet: 0.022, boot: 0, bonnetDrop: 0.1, bootDrop: 0, belt: 0.52, roofK: 0.946, roofShift: 0.055, tz: 0.94, windows: 8, folk: 'bus', posts: true, roofCol: 0xd9d0b4, wr: 0.17, axles: [0.8, -0.86] },
  paintedtruck: { type: 40, bonnet: 0.2, boot: 0.5, bonnetDrop: 0.06, bootDrop: 0, belt: 0.44, roofK: 0.93, roofShift: 0.02, tz: 0.95, load: 'sides', folk: 'truck', posts: true, roofCol: 0xe6dcc0, wr: 0.17, axles: [0.95, -0.82], bumperCol: 0xd6457f },
  loadedtruck: { type: 41, bonnet: 0.2, boot: 0.5, bonnetDrop: 0.06, bootDrop: 0, belt: 0.44, roofK: 0.93, roofShift: 0.02, tz: 0.95, load: 'sides', folk: 'truck', posts: true, roofCol: 0xe6dcc0, wr: 0.17, axles: [0.95, -0.82], bumperCol: 0xd6457f, stand: 0.8, piled: true },
  hilljeep: { type: 43, bonnet: 0.27, boot: 0.02, bonnetDrop: 0.06, bootDrop: 0, belt: 0.5, roofK: 0.87, roofShift: 0.062, tz: 0.94, windows: 3, posts: true, jeep: true, wr: 0.16 },
  tow: { type: 30, bonnet: 0.2, boot: 0.46, bonnetDrop: 0.06, bootDrop: 0, belt: 0.48, roofK: 0.8, roofShift: 0.03, load: 'boom', amber: true },
};
export const SPECS: Record<string, CarSpec> = Object.fromEntries(Object.entries(SHAPES).map(([key, s]) => [key, { ...s, name: CARS[s.type].name, ...DRAWN[s.type] }]));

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

const WHEEL = 0.14;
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

type P3 = [number, number, number];
/** A flat face with its corners in order either way round, turned so that it is seen from the side away from `from` (or, with `inside`, from that side). */
function face(b: Build, pts: P3[], from: P3, color: number, tone = 1, inside = false) {
  const [p, q, r] = pts, u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const out = (u[1] * v[2] - u[2] * v[1]) * (p[0] - from[0]) + (u[2] * v[0] - u[0] * v[2]) * (p[1] - from[1]) + (u[0] * v[1] - u[1] * v[0]) * (p[2] - from[2]);
  const c = (out < 0) !== inside ? pts.slice().reverse() : pts;
  for (let i = 1; i + 1 < c.length; i += 2) { const d = c[Math.min(i + 2, c.length - 1)]; b.quad(...c[0], ...c[i], ...c[i + 1], ...d, color, tone); }
}

/** How far a wheel well stands off its wheel all round, and its outline: an arch in flat lengths, open below. */
const WELL = 0.02;
const wellSides = (x: number, r: number): [number, number, number][] => {
  const g = r + WELL, k = Math.SQRT1_2, c = g * 0.42;
  return [[1, 0, x + g], [-1, 0, g - x], [0, 1, r + g], [k, k, k * (x + g + r + c)], [-k, k, k * (-x + g + r + c)]];
};

const mixp = (p: P3, q: P3, k: number): P3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
/** A patch laid on a body built of rings, one above another: between rings A and B and their corners k and k + 1, from (u0, v0) to (u1, v1) of the way across and up, standing `out` off it. `mid`: a point inside the body. `dy`: lowered by this much. */
function patchOn(b: Build, A: P3[], B: P3[], k: number, u0: number, u1: number, v0: number, v1: number, col: number, out: number, mid: P3, dy = 0) {
  const at = (u: number, v: number) => mixp(mixp(A[k], A[k + 1], u), mixp(B[k], B[k + 1], u), v), o = new THREE.Vector3(...at(0, 0));
  const n = new THREE.Vector3(...at(1, 0)).sub(o).cross(new THREE.Vector3(...at(0, 1)).sub(o)).normalize();
  if (n.dot(o.sub(new THREE.Vector3(...mid))) < 0) n.negate();
  face(b, ([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const).map(([u, v]): P3 => { const c = at(u, v); return [c[0] + n.x * out, c[1] + n.y * out - dy, c[2] + n.z * out]; }), [mid[0], mid[1] - dy, mid[2]], col);
}
/** The front half of a microbus: rings from the bumper up the nose, up the windscreen and over on to the roof. Each: how high, how far forward its flat middle and its cut corners come, and half the width of each. */
const microNose = (): P3[][] => ([[0.13, 0.945, 0.86, 0.33, 0.44], [0.24, 0.975, 0.88, 0.34, 0.44], [0.4, 0.965, 0.87, 0.34, 0.44], [0.455, 0.94, 0.86, 0.35, 0.44], [0.54, 0.79, 0.735, 0.385, 0.44], [0.82, 0.42, 0.375, 0.378, 0.43], [0.88, 0.22, 0.2, 0.33, 0.378]] as const)
  .map(([y, x, c, f, w]): P3[] => [[MICRO_B, y, w], [c, y, w], [x, y, f], [x, y, -f], [c, y, -w], [MICRO_B, y, -w]]);
/** Which part of its cabin's side a small hatchback's front door takes up, from the back (0) to the front (1). */
const HATCH_DOOR = [0.53, 0.955];
/**
 * The body of a small hatchback, the town taxi's and the private car's. `low`, four rings from the sill to the shoulder, ten corners each (tail, side, bonnet, nose and round again),
 * the last of them falling away along the bonnet; `cab`, three rings from the shoulder to the roof, eight corners each. The windscreen lies well back, the
 * sides lean in, and the tail slants.
 */
function hatchShell(belt: number): { low: P3[][]; cab: P3[][]; mid: P3 } {
  const lowRing = (h: (x: number) => number, xr: number, r: number, xcr: number, w: number, xcf: number, xf: number, f: number): P3[] => {
    const half: [number, number][] = [[xr, r], [xcr, w], [0.336, w], [xcf, w], [xf, f]];
    return [...half.map(([x, z]): P3 => [x, h(x), z]), ...half.slice().reverse().map(([x, z]): P3 => [x, h(x), -z])];
  };
  const cabRing = (y: number, xr: number, r: number, xcr: number, w: number, xcf: number, xf: number, f: number): P3[] => [[xr, y, -r], [xr, y, r], [xcr, y, w], [xcf, y, w], [xf, y, f], [xf, y, -f], [xcf, y, -w], [xcr, y, -w]];
  return {
    low: [lowRing(() => 0.12, -0.67, 0.28, -0.625, 0.35, 0.6, 0.66, 0.28), lowRing(() => 0.24, -0.695, 0.295, -0.645, 0.36, 0.615, 0.695, 0.3), lowRing(() => 0.35, -0.69, 0.295, -0.64, 0.36, 0.61, 0.685, 0.3), lowRing(x => belt - Math.max(0, x - 0.336) * 0.151, -0.675, 0.29, -0.63, 0.36, 0.595, 0.665, 0.29)],
    cab: [cabRing(belt, -0.665, 0.285, -0.62, 0.34, 0.29, 0.35, 0.285), cabRing(0.638, -0.52, 0.215, -0.485, 0.262, 0.005, 0.04, 0.215), cabRing(0.66, -0.485, 0.195, -0.46, 0.235, -0.02, 0.01, 0.195)],
    mid: [-0.1, 0.3, 0],
  };
}
/** Where that front half meets the rest of it; where its driver's door is hung. */
const MICRO_B = 0.18, MICRO_DOOR = 0.5;

/** What the painters below need to know of the car they are painting. `tipX`: how far forward the top of the windscreen is. */
interface Livery { L: number; W: number; y0: number; belt: number; top: number; cabH: number; cabW: number; tz: number; midL: number; xMid: number; cabFront: number; axles: number[]; WR: number; tipX: number }
type Side = (x0: number, x1: number, yc: number, hh: number, col: number, out?: number) => void;
const FOLK = { red: 0xd9402a, yellow: 0xf2b705, blue: 0x2467b5, sky: 0x7fa6c4, green: 0x1f8a5b, pink: 0xd6457f, cream: 0xf0e6c8, white: 0xf5f1e6 };

/** A mudguard round the top of a wheel, standing out from the side. */
function arch(b: Build, x: number, z: number, r: number, wide: number, color: number, tone = 1) {
  b.box(r * 1.1, 0.03, wide, x, r + (r + 0.035), z, color, { tone });
  for (const e of [-1, 1]) b.box(r * 0.98, 0.03, wide, x + e * r * 0.88, r + (r + 0.035) * 0.74, z, color, { rz: -e * 0.8, tone });
}

/** The front of a long-distance bus below its windscreen: five rings, one above another. Its corners are cut off, it tucks in to the bumper, stands upright where the grille is, and leans back from there to the glass. */
function busNose(L: number, W: number, y0: number, belt: number): P3[][] {
  const back = L / 2 - 0.07, w = W / 2, f = w * 0.82;
  return ([[y0, -0.025], [0.23, 0], [0.44, 0], [belt - 0.03, -0.04], [belt, -0.05]] as const).map(([y, o]): P3[] => { const x = L / 2 + o; return [[back - 0.02, y, w], [back, y, w], [x, y, f], [x, y, -f], [back, y, -w], [back - 0.02, y, -w]]; });
}

/** A long-distance bus: a pale band and a row of petals down each side, blinds over its windows, a crest over the windscreen, a ladder up the back to a rack with a load under canvas. */
function busLivery(two: Build, crown: Build, side: Side, a: Livery) {
  const { L, W, y0, belt, top, cabH, cabW, tz, midL, xMid, axles, WR, tipX } = a, F = FOLK;
  side(-L / 2 + 0.03, L / 2 - 0.075, belt - 0.03, 0.03, F.cream); side(-L / 2 + 0.03, L / 2 - 0.075, belt - 0.105, 0.1, 0xb9cbd8);
  for (let k = 0, x = -L / 2 + 0.14; x < L / 2 - 0.13; k++, x += 0.115) {
    if (axles.some(q => Math.abs(x - q) < WR + 0.06)) continue;
    if (k % 2) side(x - 0.012, x + 0.012, belt - 0.265, 0.13, 0x5aa0e0); else { side(x - 0.034, x + 0.034, belt - 0.27, 0.16, F.yellow); side(x - 0.014, x + 0.014, belt - 0.27, 0.095, 0x7a1f16, 0.006); }
  }
  // the front, from the bumper up: a black grille with a round lamp at each end, in a white line; the band across, a board in the middle of it
  // with the bus's name and an orange light at each end; then the body's own colour up to the windscreen, which is framed in it
  const fx = L / 2, gy = 0.335, wf = W * 0.8;
  two.box(0.02, 0.2, wf, fx - 0.004, gy, 0, F.white).box(0.02, 0.165, wf - 0.04, fx + 0.002, gy, 0, PAL.trim);
  for (const y of [-0.045, 0, 0.045]) two.box(0.02, 0.016, W * 0.44, fx + 0.008, gy + y, 0, 0x5a626b);
  two.prism(10, 0.12, 0.02, fx + 0.014, gy, 0, F.yellow, { rz: -Math.PI / 2 }).prism(10, 0.08, 0.02, fx + 0.02, gy, 0, F.red, { rz: -Math.PI / 2 });
  for (const z of [-1, 1]) two.prism(10, 0.135, 0.02, fx + 0.008, gy, z * W * 0.31, 0xbfc5ca, { rz: -Math.PI / 2 });
  // (what is on the part that leans back leans with it: `y` is a height, `out` how far it stands off)
  const lean = Math.atan2(0.04, belt - 0.47), on = (h: number, w: number, y: number, z: number, out: number, col: number) => two.box(0.02, h, w, fx - 0.04 * (y - 0.44) / (belt - 0.47) + (out - 0.01) * Math.cos(lean), y + (out - 0.01) * Math.sin(lean), z, col, { rz: lean });
  on(0.095, W * 0.82, belt - 0.105, 0, 0.006, 0xb9cbd8); on(0.025, W * 0.82, belt - 0.042, 0, 0.006, F.cream);
  for (const z of [-1, 1]) on(0.04, 0.09, belt - 0.105, z * W * 0.35, 0.014, 0xff9f1c);
  on(0.08, 0.4, belt - 0.105, 0, 0.014, F.blue); on(0.055, 0.37, belt - 0.105, 0, 0.02, F.yellow);
  for (const [z, w] of [[-0.13, 0.045], [-0.065, 0.055], [0.005, 0.05], [0.07, 0.045], [0.13, 0.04]]) on(0.026, w, belt - 0.105, z, 0.026, F.red);
  // the band goes on round the cut corners to meet the one along the side
  const R = busNose(L, W, y0, belt), m: P3 = [fx - 0.2, 0.36, 0], up = (k: number, y: number): P3 => { const q = (y - 0.44) / (belt - 0.47), [p, t] = [R[2][k], R[3][k]]; return [p[0] + (t[0] - p[0]) * q, y, p[2] + (t[2] - p[2]) * q]; };
  for (const [k, z] of [[1, 1], [3, -1]]) for (const [lo, hi, col] of [[belt - 0.153, belt - 0.057, 0xb9cbd8], [belt - 0.054, belt - 0.03, F.cream]]) face(two, [up(k, lo), up(k + 1, lo), up(k + 1, hi), up(k, hi)].map((c): P3 => [c[0] + 0.005, c[1], c[2] + z * 0.004]), m, col);
  // blinds: the top of every window, blue with a red edge
  const at = (k: number) => 1 + (tz - 1) * k, bl = midL * 0.84, bx = xMid - midL * 0.055;
  crown.box(bl, cabH * 0.26, cabW * at(0.64) + 0.009, bx, cabH * 0.77, 0, F.blue, { tz: at(0.9) / at(0.64) }).box(bl, cabH * 0.08, cabW * at(0.56) + 0.009, bx, cabH * 0.6, 0, F.red, { tz: at(0.64) / at(0.56) });
  // the crest: a scalloped board along the front of the roof, higher in the middle, and coloured cords inside the glass
  const cw = cabW * tz;
  crown.box(0.03, 0.07, cw, tipX - 0.01, cabH + 0.06, 0, F.sky).box(0.028, 0.13, 0.13, tipX - 0.01, cabH + 0.09, 0, F.sky, { rx: Math.PI / 4 }).box(0.036, 0.065, 0.065, tipX - 0.01, cabH + 0.095, 0, F.yellow, { rx: Math.PI / 4 });
  for (let k = 0; k < 10; k++) if (Math.abs(k - 4.5) > 1) crown.box(0.036, 0.045, 0.045, tipX - 0.01, cabH + 0.095, (k - 4.5) * cw * 0.104, F.white, { rx: Math.PI / 4 });
  for (let k = 0; k < 14; k++) if (k !== 6 && k !== 7) crown.box(0.012, 0.045, 0.035, tipX + 0.036, cabH - 0.08, (k - 6.5) * cw * 0.066, [F.pink, F.yellow, F.green, F.white][k % 4], { rz: 0.3 });
  // the rack, and what is on it: a heap under brown canvas, tied down
  const x0 = -L * 0.44, x1 = -L * 0.06, xm = (x0 + x1) / 2, rl = x1 - x0, rw = cw * 0.84;
  for (const z of [-1, 1]) { two.box(rl, 0.02, 0.022, xm, top + 0.075, z * rw / 2, PAL.trim); for (const k of [-0.48, -0.16, 0.16, 0.48]) two.box(0.022, 0.08, 0.022, xm + rl * k, top + 0.04, z * rw / 2, PAL.trim); }
  for (const x of [x0, x1]) two.box(0.022, 0.02, rw, x, top + 0.075, 0, PAL.trim);
  two.box(rl * 0.62, 0.17, rw * 0.88, x0 + rl * 0.36, top + 0.085, 0, 0x5e4a2f, { tx: 0.78, tz: 0.72, dropBack: 0.03 }).box(rl * 0.3, 0.11, rw * 0.8, x1 - rl * 0.18, top + 0.055, 0.02, 0x6d5838, { tx: 0.8, tz: 0.8 });
  two.box(0.02, 0.176, rw * 0.88 + 0.012, x0 + rl * 0.36, top + 0.086, 0, 0xc9b98f, { tz: 0.725 });
  // the ladder up its back
  for (const z of [-0.09, 0.09]) two.box(0.02, top - 0.3 + 0.06, 0.02, -L / 2 - 0.045, (top + 0.36) / 2, 0.2 + z, 0xbfc5ca);
  for (let k = 0; k < 5; k++) two.box(0.016, 0.016, 0.18, -L / 2 - 0.045, 0.36 + k * 0.14, 0.2, 0xbfc5ca);
  two.box(0.05, 0.02, 0.2, -L / 2 - 0.025, top - 0.01, 0.2, 0xbfc5ca);
}

/** A hill lorry: a boarded crown over its cab, painted doors, green mudguards, a big grille in a bright frame, cords over the windscreen. (Its bed is `paintedBed`.) */
function truckLivery(two: Build, crown: Build, side: Side, a: Livery, piled: boolean) {
  const { L, W, y0, belt, cabH, cabW, midL, xMid, cabFront, axles, WR, tipX } = a, F = FOLK, hh = belt - y0;
  side(xMid - midL / 2 + 0.03, cabFront - 0.04, y0 + hh * 0.5, hh * 0.84, 0xc9c8bd);                              // the cab's sides, pale,
  for (const k of [-0.24, 0.2]) { side(xMid + midL * k - 0.1, xMid + midL * k + 0.1, y0 + hh * 0.54, hh * 0.62, F.blue, 0.013); side(xMid + midL * k - 0.045, xMid + midL * k + 0.045, y0 + hh * 0.54, hh * 0.36, F.yellow, 0.019); side(xMid + midL * k - 0.02, xMid + midL * k + 0.02, y0 + hh * 0.54, hh * 0.18, F.red, 0.025); } // with a picture in a blue frame on each door
  for (const z of [-1, 1]) arch(two, axles[0], z * W * 0.485, WR, 0.12, F.green);
  two.box(0.03, 0.2, 0.44, L / 2 + 0.002, belt - 0.135, 0, F.yellow).box(0.03, 0.165, 0.4, L / 2 + 0.008, belt - 0.135, 0, 0x1d4a3a);  // the grille
  for (const z of [-0.12, -0.04, 0.04, 0.12]) two.box(0.03, 0.15, 0.012, L / 2 + 0.013, belt - 0.135, z, 0x3f8a6c);
  two.box(0.03, 0.05, 0.05, L / 2 + 0.018, belt - 0.12, 0, F.red, { rx: Math.PI / 4 });
  // the crown: boards all round the top of the cab, a panel in each
  const x1 = tipX + 0.06, x0 = xMid - midL / 2, cl = x1 - x0, cx = (x0 + x1) / 2, cw = cabW * 0.99, cy = cabH - 0.03, ch = 0.13;
  crown.box(cl, ch, cw, cx, cy, 0, F.yellow);
  if (!piled) crown.box(cl - 0.1, 0.012, cw - 0.12, cx, cy + ch / 2 + 0.002, 0, F.cream);
  for (const z of [-1, 1]) {
    crown.box(0.014, 0.09, cw * 0.43, x1 + 0.001, cy, z * cw * 0.24, F.white).box(0.014, 0.05, cw * 0.32, x1 + 0.006, cy, z * cw * 0.24, z < 0 ? F.pink : F.blue);
    [F.red, F.green, F.red].forEach((c, i) => crown.box(cl * 0.27, 0.08, 0.014, x0 + cl * (0.19 + i * 0.31), cy, z * (cw / 2 + 0.001), c));
  }
  crown.box(0.03, 0.1, 0.1, x1 - 0.012, cy + ch / 2 + 0.01, 0, F.red, { rx: Math.PI / 4 });
  for (let k = 0; k < 13; k++) crown.box(0.014, 0.05 + (k % 2) * 0.015, 0.045, x1 - 0.02, cy - ch / 2 - 0.022 - (k % 2) * 0.007, (k - 6) * cw * 0.073, [F.green, F.yellow, F.white, F.pink][k % 4]);
}

/** The bed of a hill lorry: boarded sides with a painted panel between each pair of stakes, and sacks up to the height of the cab; or, piled, far over it, out past the sides and forward over the cab's roof. */
function paintedBed(pb: Build, two: Build, a: { x0: number; x1: number; y: number; W: number; top: number; full: number; piled: boolean }) {
  const { x0, x1, y, W, top, full } = a, l = x1 - x0, xm = (x0 + x1) / 2, F = FOLK, h = 0.36, n = 5, SACK = [0xcdb98c, 0xb9a273, 0xd9cba6];
  two.box(l, 0.05, W * 0.96, xm, y + 0.025, 0, 0x4a3826);
  for (const z of [-1, 1]) {
    pb.box(l, h, 0.04, xm, y + h / 2, z * (W / 2 - 0.02), 0xffffff, { tone: 0.8 });
    two.box(l, 0.05, 0.02, xm, y - 0.03, z * (W / 2 - 0.012), F.blue).box(l + 0.01, 0.03, 0.055, xm, y + h, z * (W / 2 - 0.02), F.yellow);
    for (let k = 0; k <= n; k++) two.box(0.03, h - 0.02, 0.02, x0 + 0.02 + (l - 0.04) * k / n, y + h / 2, z * (W / 2 + 0.004), F.cream);
    for (let k = 0; k < n; k++) { const x = x0 + 0.02 + (l - 0.04) * (k + 0.5) / n; two.box(0.11, 0.11, 0.02, x, y + h * 0.5, z * (W / 2 - 0.003), [F.yellow, F.white, 0x3bb3a5][k % 3], { rz: Math.PI / 4 }).box(0.055, 0.055, 0.02, x, y + h * 0.5, z * (W / 2 + 0.002), [F.blue, F.red, F.white][k % 3], { rz: Math.PI / 4 }); }
  }
  for (const x of [x0 + 0.02, x1 - 0.02]) pb.box(0.04, h, W, x, y + h / 2, 0, 0xffffff, { tone: 0.72 });
  two.box(0.02, 0.18, 0.62, x0 - 0.002, y + h * 0.52, 0, F.blue).box(0.02, 0.12, 0.54, x0 - 0.007, y + h * 0.52, 0, F.yellow).box(0.02, 0.03, W, x0 + 0.004, y + h, 0, F.yellow);
  if (!a.piled) {
    // sacks, three across, each a little out of line with the next
    const r = 4, sl = (l - 0.1) / r, sw = (W - 0.1) / 3, base = y + h - 0.08;
    two.box(l - 0.09, base - y - 0.05, W - 0.09, xm, (base + y + 0.05) / 2, 0, SACK[1], { tone: 0.7 });
    for (let i = 0; i < r; i++) for (let j = 0; j < 3; j++) { const q = (i * 3 + j * 5) % 7, hh = top - base - 0.015 - q * 0.012; two.box(sl * 0.96, hh, sw * 0.96, x0 + 0.05 + sl * (i + 0.5), base + hh / 2, (j - 1) * sw, SACK[(i + j * 2) % 3], { tx: 0.8, tz: 0.78, ry: (q - 3) * 0.025 }); }
    return;
  }
  // piled: a wall of sacks bulging out over the sides, a second heap on that reaching forward over the cab, canvas over it, and odds and ends tied on
  const b0 = y + h + 0.018, mid = top + 0.075, w0 = W + 0.02, xf = 0.5, tl = xf - x0 - 0.02, tx = (xf + x0 + 0.02) / 2;
  two.box(l - 0.09, b0 - y - 0.05, W - 0.09, xm, (b0 + y + 0.05) / 2, 0, SACK[1], { tone: 0.7 });
  const rows = 4, sl = (l + 0.02) / rows, sh = (mid - b0) / 2;
  for (let v = 0; v < 2; v++) for (let i = 0; i < rows; i++) for (const z of [-1, 1]) { const q = (i * 3 + v * 2 + (z > 0 ? 4 : 0)) % 5; two.box(sl * 0.97, sh * 0.97, w0 / 2 + (q - 2) * 0.008, x0 + sl * (i + 0.5) - 0.01, b0 + sh * (v + 0.5), z * w0 / 4, SACK[(i + v + (z > 0 ? 1 : 0)) % 3], { tz: 0.92, tx: 0.94 }); }
  two.box(tl, full - mid - 0.05, W * 1.0, tx, mid + (full - mid - 0.05) / 2, 0, 0x2f6f9e, { tx: 0.88, tz: 0.76 });                                    // blue canvas over the top heap
  for (const k of [-0.36, -0.12, 0.12, 0.36]) two.box(0.022, full - mid - 0.045, W * 1.0 + 0.014, tx + tl * k, mid + (full - mid - 0.045) / 2, 0, 0xe0cf9a, { tz: 0.765, dx: -tl * k * 0.12 }); // roped down
  two.box(0.34, 0.05, 0.4, tx - tl * 0.23, full - 0.025, 0.02, 0xb5533c, { tx: 0.9, tz: 0.9 }).box(0.3, 0.05, 0.3, tx + tl * 0.24, full - 0.025, -0.06, 0xd9a441, { tx: 0.9, tz: 0.9 });                 // bundles on the very top
  for (const z of [-1, 1]) two.prism(8, 0.13, 0.2, x0 + l * (z > 0 ? 0.3 : 0.62), b0 - 0.02, z * (W / 2 + 0.05), z > 0 ? 0x2f7fc1 : 0xe0a020);     // cans hung on its sides
}

/** A hill jeep: mudguards standing out over its wheels, a step under the doors, a dark strip and a gold flash along the sides, and its spare wheel on the back door. */
function jeepTrim(pb: Build, two: Build, side: Side, a: Livery) {
  const { L, W, y0, belt, axles, WR } = a, hh = belt - y0, gold = 0xc49a3a, grey = 0x9aa0a6, b0 = -L / 2 + 0.06, b1 = L / 2 - L * 0.27 - 0.02;
  for (const x of axles) for (const z of [-1, 1]) arch(pb, x, z * W * 0.49, WR, 0.11, 0xffffff, 0.94);
  side(b0, b1, y0 + hh * 0.8, 0.026, PAL.trim);
  side(-0.42, b1, y0 + hh * 0.56, 0.018, grey); side(-0.36, b1 - 0.06, y0 + hh * 0.49, 0.022, gold);
  for (const x of [-0.12, 0.2]) { side(x - 0.05, x + 0.05, y0 + hh * 0.56, 0.018, gold, 0.006); side(x - 0.1, x, y0 + hh * 0.42, 0.018, gold); }
  for (const z of [-1, 1]) two.box(0.62, 0.03, 0.1, 0, 0.115, z * (W / 2 + 0.02), PAL.trim);
  // the front: a tall black grille of upright slots between two square lamps in black surrounds; the strip along the side carried on over the wing, an orange light in it
  two.box(0.02, 0.145, 0.43, L / 2 + 0.003, belt - 0.095, 0, PAL.trim); for (let k = -4; k <= 4; k++) two.box(0.02, 0.12, 0.012, L / 2 + 0.01, belt - 0.095, k * 0.045, 0x59616a);
  two.box(0.02, 0.018, 0.43, L / 2 + 0.012, belt - 0.03, 0, 0xbfc5ca);
  for (const z of [-1, 1]) {
    two.box(0.02, 0.125, 0.165, L / 2 + 0.001, belt - 0.095, z * 0.305, PAL.trim);
    two.box(L * 0.27 - 0.05, 0.026, 0.012, L / 2 - L * 0.135 - 0.005, y0 + hh * 0.8, z * W * 0.48, PAL.trim).box(0.06, 0.024, 0.02, L / 2 - 0.36, y0 + hh * 0.8, z * W * 0.48, 0xff9f1c);
  }
  two.prism(10, 0.31, 0.09, -L / 2 - 0.062, belt + 0.0, 0.06, PAL.tyre, { rz: Math.PI / 2 }).prism(8, 0.2, 0.02, -L / 2 - 0.106, belt, 0.06, 0xe4e6e6, { rz: Math.PI / 2 }).prism(6, 0.07, 0.03, -L / 2 - 0.108, belt, 0.06, PAL.trim, { rz: Math.PI / 2 });
}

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
  private wr = WHEEL; private signCol: [number, number] = [0xdedede, 0xffffff]; private topTrim: THREE.Mesh | null = null; private roofM!: THREE.Mesh;
  damage = 0;

  constructor(public spec: CarSpec, public color: number) {
    const s = spec, L = s.L, W = s.W, H = s.stand ?? s.H, top = 0.14 + H, y0 = 0.13, belt = y0 + s.belt * H, WR = this.wr = s.wr ?? WHEEL;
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
    const axles = s.axles ?? (heavy ? [L / 2 - 0.36, -L / 2 + 0.34, -L / 2 + 0.78] : L > 2.3 ? [L / 2 - 0.55, -L / 2 + 0.62] : s.load ? [L / 2 - 0.34, -L / 2 + 0.38] : [wx, -wx]);
    // which of them have a well cut for them: those that steer, and the back ones too where there is a plain body over them
    const wells = s.bed || s.load ? [axles[0]] : axles, wellZ = W / 2 - (WR > 0.15 ? 0.2 : 0.175);
    // a lorry's cab is lower than its load
    const cabTop = s.load && s.load !== 'ladder' && s.load !== 'boom' && s.load !== 'sides' ? top - 0.14 : top, cabH = cabTop - 0.03 - belt, cabW = W * 0.92;
    // the bonnet slopes down to the front, and the boot a little to the back
    const SLOPE = s.small ? 0.055 : 0, /* (the bonnet is level, as the boot is: it used to fall 0.03 to the nose) */  big = L > 2.3, DARK = 0x16181b;

    // ---- everything in the car's own paint: one mesh
    const pb = new Build();
    const two = new Build(); // second colours, bumpers' neighbours, arches, marks: one mesh in fixed colours
    if (s.small) { /* (its body goes down to the sill in one) */ } else if (s.sill !== undefined) two.box(L * 0.98, 0.07, W + 0.02, 0, 0.135, 0, s.sill); else pb.box((s.load ? L - bootL : L) * 0.98 - (s.folk === 'bus' ? 0.08 : s.micro ? 0.16 : 0), 0.07, W + 0.02, s.load ? bootL / 2 : s.folk === 'bus' ? -0.04 : s.micro ? -0.08 : 0, 0.135, 0, WH, { tone: 0.7 });   // the sill, a tone darker (bright metal on a lowrider)
    if (!s.micro && !s.small) pb.box(midL, belt - y0, W, xMid, (belt + y0) / 2, 0, WH);
    if (!flat && !s.small) pb.box(bonL, bonTop - y0, W * 0.96, L / 2 - bonL / 2, (bonTop + y0) / 2, 0, WH, { drop: SLOPE });
    if (s.folk === 'bus') { const R = busNose(L, W, y0, belt), m: P3 = [L / 2 - 0.2, 0.36, 0]; for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) face(pb, [R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k]], m, WH); face(pb, R[4], m, WH); }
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
        case 'sides': paintedBed(pb, two, { x0: -L / 2, x1: -L / 2 + ll, y: lb, W, top, full: 0.14 + s.H, piled: !!s.piled }); break;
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
    if (s.folk !== 'bus' && !s.micro && !s.jeep && !s.small) two.box(0.02, 0.06, W * 0.44, L / 2 + 0.004, flat ? y0 + 0.14 : bonTop - 0.07, 0, PAL.trim);
    // (no dark arch over the wheels: the wheel stands against the body's own colour)
    const doorLen = s.jeep ? 0.42 : clamp(midL * 0.42, 0.3, 0.52), HEAD = 0.055, frame = new Build(); // (frame: the posts and pillars of a boxy cabin, in the car's paint)
    const glass = new Build(), roof = new Build(), crown = new Build(); // (crown: what is painted or fixed on the cabin itself)
    const roofCol = s.roofCol ?? WH;
    let roofX = xMid - s.roofShift, roofLen = (midL - 0.02) * s.roofK, barX = roofX, cabFront = xMid + midL / 2;
    if (s.micro) {
      // the back half, a plain box with its roof edges drawn in; the front half, all one slope; the windscreen laid on that
      const R = microNose(), m: P3 = [0.35, 0.4, 0], l = MICRO_B + L / 2, xm = (MICRO_B - L / 2) / 2, on = (b: Build, i: number, k: number, u0: number, u1: number, v0: number, v1: number, col: number, out: number, dy = 0) => {
        patchOn(b, R[i], R[i + 1], k, u0, u1, v0, v1, col, out, m, dy); if (k < 2) patchOn(b, R[i], R[i + 1], 4 - k, 1 - u1, 1 - u0, v0, v1, col, out, m, dy); };   // (and the same on the other side)
      pb.box(l, 0.69, W, xm, 0.475, 0, WH, { tz: 0.43 / 0.44 }).box(l, 0.06, 0.86, xm, 0.85, 0, WH, { tz: 0.88, tx: 0.97, dx: l * 0.015 });
      for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) face(pb, [R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k]], m, WH);
      face(pb, R[6], m, WH);
      on(glass, 4, 2, 0.03, 0.97, 0.05, 0.95, PAL.glass, 0.006, belt);
      // one long dark window down each side, with thin bars in it, and one in the back
      const w0 = -L / 2 + 0.07, w1 = MICRO_DOOR - 0.4;
      glass.box(w1 - w0, 0.2, W + 0.008, (w0 + w1) / 2, 0.675 - belt, 0, PAL.glass, { tz: 0.985 });
      for (const q of [0.25, 0.5, 0.75]) two.box(0.014, 0.196, W + 0.018, w0 + (w1 - w0) * q, 0.675, 0, 0x39424c, { tz: 0.985 });
      two.box(0.02, 0.19, W * 0.74, -L / 2 - 0.003, 0.675, 0, PAL.glass);
      two.box(L * 0.42, 0.012, W + 0.01, -0.32, 0.525, 0, 0x9aa0a6);                                                   // the rail its side door slides on
      // the face: a bright grille of three bars between swept-back lamps (put on with the lights), a wide dark intake under it, a fog lamp each side
      on(two, 1, 2, 0.24, 0.76, 0.66, 1, PAL.trim, 0.005); on(two, 2, 2, 0.24, 0.76, 0, 0.85, PAL.trim, 0.005);
      for (const [y, x] of [[0.362, 0.972], [0.4, 0.97], [0.437, 0.953]]) two.box(0.02, 0.014, 0.345, x, y, 0, 0xd5dadd);
      two.prism(10, 0.07, 0.02, 0.977, 0.4, 0, 0xd5dadd, { rz: -Math.PI / 2 });
      two.box(0.02, 0.055, 0.46, 0.97, 0.265, 0, PAL.trim); for (const z of [-1, 1]) two.prism(8, 0.065, 0.02, 0.97, 0.255, z * 0.29, PAL.trim, { rz: -Math.PI / 2 });
      roofX = xm; roofLen = l; barX = xm; cabFront = 0.72;
    } else if (s.small) {
      const T = hatchShell(belt), m = T.mid, low = T.low, cab = T.cab;
      for (let i = 0; i < 3; i++) for (let k = 0; k < 10; k++) face(pb, [low[i][k], low[i][(k + 1) % 10], low[i + 1][(k + 1) % 10], low[i + 1][k]], m, WH);
      face(pb, [2, 3, 4, 5, 6, 7].map(k => low[3][k]), m, WH); face(pb, [0, 1, 2, 7, 8, 9].map(k => low[3][k]), m, WH);        // the bonnet, falling to the nose; the shoulder the cabin stands on
      const down = (q: P3): P3 => [q[0], q[1] - belt, q[2]], c: P3 = [m[0], 0.1, 0];                                              // (the cabin is drawn from its own foot)
      for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) face(frame, [cab[i][k], cab[i][(k + 1) % 8], cab[i + 1][(k + 1) % 8], cab[i + 1][k]].map(down), c, WH);
      face(frame, cab[2].map(down), c, WH);
      const pane = (k: number, u0: number, u1: number, v0: number, v1: number) => patchOn(glass, cab[0], cab[1], k, u0, u1, v0, v1, PAL.glass, 0.006, [m[0], 0.5, 0], belt);
      pane(4, 0.02, 0.98, 0.05, 0.93); pane(0, 0.05, 0.95, 0.14, 0.88);                                                           // the windscreen; the glass in the tailgate
      pane(2, 0.07, HATCH_DOOR[0] - 0.045, 0.08, 0.88); pane(6, 1.045 - HATCH_DOOR[0], 0.93, 0.08, 0.88);                          // the back windows (the front ones are the doors' own)
      // a black strip low along the sides; round the nose, a black grille between two square lamps; heavy black bumpers wrapped round both ends
      for (const [k, u0, u1] of [[1, 0, 1], [2, 0, 1], [7, 0, 1], [8, 0, 1]]) patchOn(two, low[1], low[2], k, u0, u1, 0.02, 0.26, PAL.trim, 0.006, m);
      two.box(0.02, 0.06, 0.27, L / 2 - 0.008, 0.315, 0, PAL.trim); for (const y of [-0.012, 0.012]) two.box(0.02, 0.008, 0.25, L / 2 - 0.002, 0.315 + y, 0, 0x4a5058);
      for (const z of [-1, 1]) two.box(0.09, 0.085, 0.05, -L / 2 + 0.03, 0.2, z * 0.325, PAL.trim, { ry: z * 0.7 }).box(0.02, 0.07, 0.11, -L / 2 + 0.008, 0.335, z * 0.23, PAL.trim);
      roofX = -0.235; roofLen = 0.5; barX = roofX;
    } else if (s.tall) {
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
      if (s.open) { /* nothing over the seats */ } else if (s.windows && !s.posts) { for (let k = 1; k < s.windows; k++) roof.box(0.07, cabH, cabW + 0.014, xMid - midL / 2 + (k * midL) / s.windows, cabH / 2, 0, roofCol, { tz }); }
      else if (!s.windows) roof.box(0.05, cabH, cabW + 0.014, xMid - s.roofShift * 0.5, cabH / 2, 0, roofCol, { tz, dx: -s.roofShift * 0.5 }); // the pillar between the doors
    }
    if (s.posts) {
      // a boxy cabin, framed: a post at each corner of the glass, leaning in with it, a header along the top of every window, and a pillar
      // between each window and the next, the first of them right behind the driver's door
      const gl = (midL - 0.02) / 2, gt = gl * s.roofK, fr = s.folk === 'truck' ? roof : frame, col = s.folk === 'truck' ? roofCol : WH, pw = s.folk ? 0.06 : 0.045;
      for (const e of [-1, 1]) for (const z of [-1, 1]) fr.box(pw, cabH, pw, xMid + e * (gl - pw / 2 + 0.008), cabH / 2, z * (cabW / 2 - pw / 2 + 0.008), col, { dx: e * (gt - gl) - s.roofShift, dz: z * (tz - 1) * cabW / 2 });
      if (s.folk) fr.box(0.03, cabH, 0.045, xMid + gl - 0.007, cabH / 2, 0, col, { dx: gt - gl - s.roofShift });   // and one down the middle of the windscreen
      if (s.windows) {
        const k = 1 - HEAD / cabH, wide = (q: number) => cabW * (1 + (tz - 1) * q) + 0.018, long = (q: number) => 2 * (gl + (gt - gl) * q) + 0.018;
        fr.box(long(k), HEAD, wide(k), xMid - s.roofShift * k, cabH - HEAD / 2, 0, col, { tx: long(1) / long(k), tz: wide(1) / wide(k), dx: -s.roofShift * (1 - k) });
        const x1 = cabFront - 0.05 - doorLen, x0 = xMid - gl + pw, n = s.windows - 1;
        for (let q = 0; q < n; q++) fr.box(pw, cabH, cabW + 0.014, x1 - pw / 2 - (x1 - pw / 2 - x0) * q / n, cabH / 2, 0, col, { tz });
      }
    }
    let door: { x0: number; x1: number; hx: number; by: number; dg: Build } | null = null;
    // ---- the driver's door: its own piece on the left side, hinged at its front edge. Behind it, dark, the way in.
    if (!s.bus && !s.open && !s.armour) {
      // The door is the whole door: its panel and its window together, so that the window swings out with it.
      // (It was only the panel below the glass, which opened like a flap.)
      const db = new Build(), dg = new Build(), by = y0 + 0.05, IN = 0x231e1b, SEAT = 0x54432f, ins = new Build();
      // (what is seen through the open door is the inside, not glass: a dim wall, and the side of the driver's seat)
      if (s.micro) {
        // (its front edge leans back above the waist, along the foot of the windscreen)
        const hx = MICRO_DOOR, dl = 0.34, y1 = 0.64, y2 = 0.795, sl = 0.12, lean = { tx: (dl - sl) / dl, dx: -sl / 2 };
        ins.box(dl - 0.04, y1 - by - 0.04, 0.008, hx - dl / 2, by + (y1 - by) / 2, -(W / 2 + 0.007), IN).box(dl - 0.04, y2 - y1, 0.008, hx - dl / 2, (y1 + y2) / 2 - 0.02, -(W / 2 + 0.007), IN, lean);
        ins.box(dl * 0.5, 0.24, 0.006, hx - dl * 0.55, by + 0.16, -(W / 2 + 0.012), SEAT).box(dl * 0.16, 0.2, 0.006, hx - dl * 0.72, by + 0.4, -(W / 2 + 0.012), SEAT);
        db.box(dl, y1 - by, 0.006, -dl / 2, (y1 - by) / 2, 0.008, WH).box(dl, y2 - y1, 0.006, -dl / 2, (y1 + y2) / 2 - by, 0.008, WH, lean);
        dg.box(dl - 0.06, 0.2, 0.008, -dl / 2, 0.675 - by, -0.001, PAL.glass, { tx: 0.68, dx: -0.045 });               // its window
        dg.box(0.05, 0.02, 0.012, -dl + 0.07, belt - by + 0.02, -0.004, DARK);
        this.doorG.position.set(hx, by, -(W / 2 + 0.015));
        door = { x0: hx - dl, x1: hx, hx, by, dg };
      } else if (s.small) {
        // its lower half on the side of the body, its frame and window leaning in with the cabin, and the bit of shoulder between them; seen from inside as well, when it stands open
        const T = hatchShell(belt), [u0, u1] = HATCH_DOOR, xAt = (u: number) => T.cab[0][2][0] + (T.cab[0][3][0] - T.cab[0][2][0]) * u, x0 = xAt(u0), x1 = xAt(u1), hx = x1, z0 = -W / 2, sm: P3 = [T.mid[0] - hx, T.mid[1] - by, -z0];
        const low = (b: Build, e: number, out: number, col: number, y0 = by, y1 = belt) => { const q = ([[x0 + e, y0], [x1 - e, y0], [x1 - e, y1], [x0 + e, y1]] as const).map(([x, y]): P3 => [x - (b === ins ? 0 : hx), y - (b === ins ? 0 : by), b === ins ? z0 - out : -out]); face(b, q, b === ins ? T.mid : sm, col); if (b !== ins) face(b, q.map((p): P3 => [p[0], p[1], p[2] + 0.004]), sm, 0x54504a, 1, true); };
        const high = (b: Build, e: number, v0: number, v1: number, out: number, col: number) => { const A = T.cab[0], B = T.cab[1], q = ([[1 - u1 + e, v0], [1 - u0 - e, v0], [1 - u0 - e, v1], [1 - u1 + e, v1]] as const).map(([u, v]): P3 => { const p = mixp(mixp(A[6], A[7], u), mixp(B[6], B[7], u), v); return b === ins ? [p[0], p[1] + out * 0.33, p[2] - out] : [p[0] - hx, p[1] - by + out * 0.33, p[2] - z0 - out]; }); face(b, q, b === ins ? T.mid : sm, col); if (b !== ins) face(b, q.map((p): P3 => [p[0], p[1], p[2] + 0.004]), sm, 0x2a2826, 1, true); };
        low(ins, 0.015, 0.005, IN, by + 0.015); high(ins, 0.015, 0, 0.93, 0.005, IN);
        ins.box(0.2, 0.09, 0.004, x0 + 0.15, by + 0.12, z0 - 0.011, SEAT).box(0.05, 0.12, 0.004, x0 + 0.07, by + 0.17, z0 - 0.011, SEAT);
        low(db, 0, 0.012, WH); high(db, 0, 0, 0.96, 0.012, WH);
        face(db, [[x0 - hx, belt - by, -0.012], [0, belt - by, -0.012], [0, belt - by + 0.005, 0.015], [x0 - hx, belt - by + 0.005, 0.015]], sm, WH);
        high(dg, 0.03, 0.08, 0.88, 0.018, PAL.glass);
        low(dg, 0, 0.018, PAL.trim, 0.252, 0.279); dg.box(0.055, 0.02, 0.012, x0 - hx + 0.06, belt - by - 0.045, -0.014, DARK);
        this.doorG.position.set(hx, by, z0);
        door = { x0, x1, hx, by, dg };
      } else if (s.tall) {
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
        const hx = cabFront - 0.05, back = s.windows ? hx - doorLen : xMid - s.roofShift * 0.3;
        const dl = clamp(hx - back, 0.26, 0.62), dh = belt - by;
        // The way in runs unbroken from the sill to the roof. The body's shoulder under the glass is covered here too,
        // and the door carries that shoulder away with it: left in place it read as a rail across the doorway, as if
        // only a skin had opened and the car behind it were whole.
        const lw = W * 0.04 + 0.017;
        ins.box(dl - 0.05, dh - 0.02, 0.008, hx - dl / 2, by + 0.02 + (dh - 0.02) / 2, -(W / 2 + 0.003), IN);
        ins.box(dl - 0.065, 0.008, lw, hx - dl / 2, belt + 0.001, -(W / 2 + 0.007 - lw / 2), IN);
        // (the cap along the door's top ends at the door's own face: it was left 0.012 out beyond it when the door was set in)
        db.box(dl, 0.008, W * 0.04 + 0.011, -dl / 2, dh + 0.01, (W * 0.04 + 0.015) / 2, WH);
        ins.box(dl * 0.5, dh * 0.62, 0.006, hx - dl * 0.56, by + dh * 0.44, -(W / 2 + 0.009), SEAT);                   // the seat's cushion, from the side
        db.box(dl, dh, 0.006, -dl / 2, dh / 2, 0.005, WH); // (its face 0.011 out from the side: as near level as leaves 0.004 over the bands some cars carry there)
        dg.box(0.05, 0.02, 0.012, -dl + 0.08, dh * 0.7, -0.004, DARK); // (the handle is on the door's face, not 0.003 off it)
        // its window: a pane standing on the panel and leaning in as the cab's glass does, kept behind the slope of the windscreen
        const topFront = xMid - s.roofShift + (midL - 0.02) * s.roofK / 2 - 0.03, x1 = Math.min(topFront, hx) - hx, x0 = -dl + 0.02;
        if (x1 - x0 > 0.08) {
          const zb = W * 0.04 + 0.001, wh = cabH - (s.posts && s.windows ? HEAD + 0.004 : 0.01), zt = zb + cabW * 0.5 * (1 - tz) * (wh / cabH), rx = Math.atan2(zt - zb, wh), len = Math.hypot(wh, zt - zb);
          // (its front edge slopes back with the windscreen: full length at the foot, shorter at the top, the back edge upright)
          const xb = -0.03, lb = xb - x0, lt = x1 - x0, sl = { rx, tx: lt / lb, dx: -(lb - lt) / 2 };
          dg.box(lb, len, 0.012, (x0 + xb) / 2, dh + wh / 2, (zb + zt) / 2, PAL.glass, sl);
          // and where it stood, the inside again, laid over the cab's glass, with the seat's back in it
          const gz = -(W / 2 + 0.013) + (zb + zt) / 2 + 0.0075;
          two.box(lb - 0.014, len - 0.014, 0.004, hx + (x0 + xb) / 2, belt + wh / 2, gz, IN, sl);
          two.box(lb * 0.3, len * 0.6, 0.004, hx + x0 + lb * 0.32, belt + wh * 0.3, gz + (zt - zb) * 0.2 - 0.005, SEAT, { rx });
        }
        this.doorG.position.set(hx, by, -(W / 2 + 0.013)); // (where it always was: its window is set to clear the cab's own glass from here)
        door = { x0: hx - dl, x1: hx, hx, by, dg };
      }
      for (const x of wells) { const [ox, oy, oz] = this.doorG.position.toArray(), S = wellSides(x, WR); db.cut(S, wellZ, ox, oy, oz); ins.cut(S, wellZ); }
      add(this.doorG, db, paint); this.doorG.name = "door"; this.body.add(this.doorG);
      // (the way in and the seat behind the door are only there to be seen while it is open: shut, the door lies level with the side, where they would show through it)
      if (ins.tris) { this.inside = add(this.body, ins); this.inside.visible = false; }
    }
    // What is painted or fixed along the sides (a band, chequers, white doors) goes on the door where the door is, so
    // that it swings out with it and none of it is left standing in the doorway.
    const side = (x0: number, x1: number, yc: number, hh: number, col: number, out = 0) => {
      const plate = (a: number, c: number, z: number) => { if (c - a > 0.004) two.box(c - a, hh, 0.02, (a + c) / 2, yc, z + Math.sign(z) * out, col); };
      if (!door || x1 <= door.x0 || x0 >= door.x1) { for (const z of [-1, 1]) plate(x0, x1, z * (W / 2 + 0.003)); return; }
      const a = Math.max(x0, door.x0), c = Math.min(x1, door.x1);
      for (const z of [-1, 1]) { plate(x0, door.x0, z * (W / 2 + 0.003)); plate(door.x1, x1, z * (W / 2 + 0.003)); }   // (cut at the same places on both sides)
      door.dg.box(c - a, hh, 0.006, (a + c) / 2 - door.hx, yc - door.by, -0.002 - out, col);
    };
    // ---- the small things every vehicle has: mirrors, number plates, indicators, the line of a door
    for (const z of [-1, 1]) {
      if (big) two.box(0.04, 0.14, 0.05, cabFront - 0.05, belt + 0.1, z * (W / 2 + 0.05), DARK).box(0.03, 0.025, 0.16, cabFront - 0.05, belt + 0.05, z * (W / 2 - 0.005), DARK); // (the arm reaches in to the glass, which is narrower than the body)
      // (a mirror stands on the body's shoulder just ahead of the door: it was a hundredth above it, and over the door, where it stayed in the air when the door opened)
      else two.box(0.05, 0.05, 0.07, cabFront - 0.025, belt + 0.025, z * (W / 2 + 0.02), DARK);
      if (s.folk !== 'bus' && !s.micro && !s.jeep && !s.small) two.box(0.06, 0.05, 0.045, L / 2 - 0.03, (flat ? belt - 0.07 : bonTop - 0.028 - SLOPE), z * (flat ? W / 2 - 0.01 : W * 0.48), 0xff9f1c);
    }
    two.box(0.012, 0.05, 0.2, -L / 2 - 0.046, 0.19, 0, 0xf2f2f2);
    if (!s.tall && !s.windows && !s.small) two.box(0.012, (belt - y0) * 0.78, W + 0.012, xMid - s.roofShift * 0.3 - 0.008, y0 + (belt - y0) * 0.5, 0, DARK);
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
    if (s.townTaxi) {
      const Y = 0xf5b81c, xf = roofX + roofLen / 2 + 0.01;
      two.box(0.06, 0.02, 0.24, xf - 0.06, top + 0.012, 0, PAL.trim);
      this.sign = new THREE.Mesh(new Build().box(0.05, 0.085, 0.27, xf - 0.06, top + 0.062, 0, WH).geometry(), new THREE.MeshBasicMaterial({ color: Y })); this.signCol = [Y, 0xffd34d];
      this.lights.add(this.sign);
      // TAXI, in black strokes, to be read from in front and from behind
      for (const e of [1, -1]) {
        const x = xf - 0.06 + e * 0.027, y = top + 0.062, put = (h: number, w: number, dy: number, z: number, rx = 0) => two.box(0.006, h, w, x, y + dy, -e * z, DARK, { rx: e * rx });
        put(0.01, 0.046, 0.022, -0.085); put(0.05, 0.011, 0, -0.085);
        put(0.056, 0.011, 0, -0.04, -0.34); put(0.056, 0.011, 0, -0.018, 0.34); put(0.009, 0.024, -0.008, -0.029);
        put(0.062, 0.011, 0, 0.032, 0.6); put(0.062, 0.011, 0, 0.032, -0.6);
        put(0.054, 0.011, 0, 0.085);
      }
    }
    if (s.panda) side(xMid - midL * 0.4, xMid + midL * 0.4, y0 + (belt - y0) * 0.52, (belt - y0) * 0.66, 0xf2f2f2);                    // white doors
    // (a band along the sides runs the length of the body proper and stops where the bonnet starts: the nose is narrower and lower, and a band carried on round it would hang in the air)
    if (s.band !== undefined) { const b0 = -L / 2 + 0.06, b1 = (flat ? L / 2 : L / 2 - bonL) - (s.micro ? 0.12 : 0.06); side(b0, b1, y0 + (belt - y0) * 0.7, 0.07, s.band); }
    if (s.folk || s.jeep) {
      const at: Livery = { L, W, y0, belt, top, cabH, cabW, tz, midL, xMid, cabFront, axles, WR, tipX: xMid - s.roofShift + (midL - 0.02) * s.roofK / 2 };
      if (s.folk === 'bus') busLivery(two, crown, side, at); else if (s.folk === 'truck') truckLivery(two, crown, side, at, !!s.piled); else jeepTrim(pb, two, side, at);
    }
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
    if (door) { for (const x of wells) door.dg.cut(wellSides(x, WR), wellZ, ...this.doorG.position.toArray()); add(this.doorG, door.dg); }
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
    // the wheel wells: the front wheels turn, and need somewhere to turn into. (The body was solid, and a turned wheel went into its side.)
    // A real hole is cut through everything on the side there, the door too where it reaches over the wheel, and lined.
    for (const x of wells) {
      const S = wellSides(x, WR), g = WR + WELL, c = g * 0.42, low = y0 - 0.035, out = W * 0.498, mid: P3 = [x, WR, 0];
      pb.cut(S, wellZ); two.cut(S, wellZ);
      const line: [number, number][] = [[x - g, low], [x - g, WR + c], [x - c, WR + g], [x + c, WR + g], [x + g, WR + c], [x + g, low]];
      for (const z of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const [p, q] = [line[i], line[i + 1]]; face(pb, [[...p, z * wellZ], [...q, z * wellZ], [...q, z * out], [...p, z * out]], [mid[0], mid[1], z * out], WH, 0.42, true); }
        face(pb, line.map(([a, b]): P3 => [a, b, z * wellZ]), mid, WH, 0.36);
      }
    }
    add(this.body, pb, paint);
    this.trim = add(this.body, two);
    this.topG.position.y = belt; this.body.add(this.topG);
    add(this.topG, glass, this.glassMat); this.roofM = add(this.topG, roof, s.roofCol !== undefined ? SOLID : paint);
    if (frame.tris) add(this.topG, frame, paint);
    if (crown.tris) this.topTrim = add(this.topG, crown);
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
    const wrap = s.folk === 'bus', bb = s.micro ? new Build().box(0.03, 0.03, 0.66, L / 2 - 0.02, 0.135, 0, PAL.trim).box(0.012, 0.05, 0.2, L / 2 - 0.004, 0.19, 0, 0x2471a3) : s.small ? [-1, 1].reduce((b, z) => b.box(0.05, 0.088, 0.12, L / 2 - 0.022, 0.2, z * 0.322, PAL.trim, { ry: -z * 0.84 }).box(0.012, 0.03, 0.09, L / 2 + 0.026, 0.2, z * 0.2, 0xe67e22).box(0.012, 0.014, 0.1, L / 2 + 0.026, 0.232, z * 0.21, 0xbfc5ca), new Build().box(0.05, 0.09, 0.58, L / 2, 0.2, 0, PAL.trim)).box(0.012, 0.05, 0.17, L / 2 + 0.026, 0.198, 0, 0x101010).box(0.012, 0.022, 0.13, L / 2 + 0.032, 0.198, 0, 0xf2f2f2)
      : s.jeep ? new Build() // (a plain slim bumper in the body's paint, a dark slot in it and the plate)
      .box(0.06, 0.085, W * 0.98, L / 2 + 0.01, 0.2, 0, color).box(0.02, 0.035, 0.44, L / 2 + 0.034, 0.2, 0, PAL.trim).box(0.012, 0.045, 0.18, L / 2 + 0.046, 0.2, 0, 0xf2f2f2) : new Build().box(0.06, 0.08, W * (wrap ? 0.84 : 0.98), L / 2 + 0.012, 0.19, 0, s.bumperCol ?? PAL.trim).box(0.012, 0.05, 0.2, L / 2 + 0.046, 0.19, 0, 0xf2f2f2);
    // (a hand-painted bumper: bright blocks either side of the plate, and coloured cords hung along under it)
    if (wrap) for (const z of [-1, 1]) bb.box(0.06, 0.078, 0.14, L / 2 - 0.022, 0.19, z * W * 0.462, PAL.trim, { ry: -z * 0.66 }); // (its ends turned back round the corners)
    if (s.folk) {
      for (const z of [-1, 1]) bb.box(0.01, 0.055, 0.09, L / 2 + 0.044, 0.19, z * 0.17, 0xf2b705).box(0.01, 0.04, 0.12, L / 2 + 0.044, 0.19, z * 0.35, s.folk === 'bus' ? 0xd9402a : 0xf5f1e6);
      for (let k = 0; k < 13; k++) bb.box(0.016, k % 3 === 1 ? 0.085 : 0.06, 0.02, L / 2 + 0.018, k % 3 === 1 ? 0.112 : 0.124, (k - 6) * W * (wrap ? 0.064 : 0.074), [0xf2b705, 0xd9402a, 0x2f9e6e][k % 3]);
    }
    this.bumper = add(this.body, bb);
    // panels that go a tone darker and sit out of line once the car has taken a beating
    const db = new Build().box(midL * 0.42, (belt - y0) * 0.7, 0.02, xMid + 0.05, y0 + (belt - y0) * 0.5, W / 2 + 0.006, WH, { tone: 0.62, ry: 0.05 }); // (far enough out of line that settling the car does not take it and the door for one plane, and push the door out over what is painted on it)
    if (plainBoot) db.box(bootL * 0.8, 0.02, W * 0.5, xBoot, bootTop + 0.006, -W * 0.15, WH, { tone: 0.62, rx: 0.04 });
    for (const x of wells) db.cut(wellSides(x, WR), wellZ);
    add(this.dents, db, paint); this.dents.visible = false; this.body.add(this.dents);

    // ---- lights: they wrap a little on to the top so they are seen from above
    this.body.add(this.lights);
    // (on a car with a boot or a bonnet a lamp's top is 0.004 over that surface: enough to be seen from above, and level with it, not a block standing on it)
    const tailY = s.folk === 'bus' ? belt - 0.13 : s.micro ? 0.5 : s.small ? 0.335 : s.load ? y0 + 0.13 : s.tall ? belt + 0.08 : s.bed ? bootTop - 0.05 : plainBoot ? bootTop - 0.0335 : belt - 0.045;
    for (const z of [-1, 1]) {
      const hm = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }), round = s.folk === 'bus'; this.head.push(hm);
      if (s.micro) {
        // a lamp swept back round the corner of the nose
        const R = microNose(), m: P3 = [0.35, 0.4, 0], lb = new Build(), k = z > 0 ? 1 : 3, f = (a: number, c: number): [number, number] => z > 0 ? [a, c] : [1 - c, 1 - a];
        for (const [i, v0, v1] of [[1, 0.62, 1], [2, 0, 1]]) { patchOn(lb, R[i], R[i + 1], k, ...f(i === 1 ? 0.45 : 0.2, 1), v0, v1, 0xffffff, 0.005, m); patchOn(lb, R[i], R[i + 1], 2, ...f(0, 0.2), v0, v1, 0xffffff, 0.005, m); }
        this.lights.add(new THREE.Mesh(lb.geometry(), hm));
      } else if (s.small) this.lights.add(new THREE.Mesh(new Build().box(0.03, 0.075, 0.135, L / 2 - 0.01, 0.318, z * 0.213, 0xffffff).geometry(), hm));
      else if (s.jeep) this.lights.add(new THREE.Mesh(new Build().box(0.03, 0.095, 0.135, L / 2 + 0.004, belt - 0.095, z * 0.305, 0xffffff).geometry(), hm));
      else if (round) this.lights.add(new THREE.Mesh(new Build().prism(10, 0.105, 0.03, L / 2 + 0.018, 0.335, z * W * 0.31, 0xffffff, { rz: -Math.PI / 2 }).geometry(), hm));
      else this.lights.add(new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, L / 2 - 0.02, flat ? belt - 0.07 : bonTop - 0.0335 - SLOPE, z * (W * 0.48 - 0.115), 0xffffff).geometry(), hm)); // (clear of the indicator beside it)
      const tl = new THREE.Mesh(new Build().box(0.07, 0.075, 0.17, 0, 0, 0, 0xffffff).geometry(), this.tailMat);
      tl.position.set(-L / 2 + 0.02, tailY, z * (W * 0.48 - 0.11));
      this.lights.add(tl); this.tails.push(tl);
    }
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(L / 2, 0.02, 0); this.fan.visible = false; this.group.add(this.fan);

    // ---- wheels: eight-sided, with a paler hub, and 0.04 proud of the body
    const ww = L > 2.3 ? 0.15 : 0.12;
    const wb = new Build().prism(8, WR * 2, ww, 0, 0, 0, PAL.tyre, { rx: Math.PI / 2 }).prism(6, 0.15, 0.02, 0, 0, ww / 2 + 0.0135, PAL.hub, { rx: Math.PI / 2 });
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
    if (this.topTrim) this.topTrim.material = wreck ? BURNT : SOLID;
    if (this.spec.roofCol !== undefined) this.roofM.material = wreck ? BURNT : SOLID;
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
      if (!wreck) w.spin.rotation.z -= (d.speed / this.wr) * dt * (w.side < 0 ? -1 : 1);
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
    if (this.sign) (this.sign.material as THREE.MeshBasicMaterial).color.setHex(this.signCol[lit ? 1 : 0]);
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
  private lean = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = []; private rider: Figure | null = null;
  private headMat = new THREE.MeshBasicMaterial({ color: PAL.headlightOff }); private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  private fan: THREE.Mesh; private roll = 0; private wr: number;
  private cycle: boolean;
  /** (No look, no rider: a bicycle that somebody is pushing.) */
  constructor(color: number, look: Look | null, kind: 'moto' | 'cycle' | 'scooter' | 'police' = 'moto') {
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
      body.box(0.36, 0.05, 0.235, -0.02, 0.15, 0, color).box(0.33, 0.24, 0.235, -0.275, 0.27, 0, color).box(0.32, 0.05, 0.2, -0.27, 0.415, 0, PAL.trim);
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
    if (look) {
      const f = this.rider = new Figure(look), rx = seat[0], ry = seat[1] - 0.26;
      f.calm = true;
      f.root.position.set(rx, ry, 0); f.s.seat = cycle ? 2 : scoot ? 3 : 1; f.s.legs = legs; f.s.grip = [HD[0] - barBack - rx, HD[1] + barY - ry, barZ];
      this.lean.add(f.root); this.tris += f.tris;
    }
    this.fan = new THREE.Mesh(FAN, ADD); this.fan.position.set(hubX + wr, 0.02, 0); this.fan.scale.set(0.8, 1, 0.6); this.group.add(this.fan);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.wheels) w.rotation.z -= (d.speed / this.wr) * dt;
    this.fork.rotation.y = -d.steer * 0.4;
    this.roll = ease(this.roll, clamp(d.lat * 0.045, -0.5, 0.5), dt, 0.12);
    this.lean.rotation.x = this.roll;
    if (this.rider) { this.rider.s.speed = this.cycle ? Math.abs(d.speed) * 0.45 : 0; this.rider.update(dt); }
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

/**
 * An auto rickshaw: a three-wheeler with one wheel under a rounded nose, a raked windscreen, the driver on a seat in the middle
 * behind handlebars, and a bench for passengers under a canvas hood that is open at the sides and comes down round the back.
 */
export class TempoArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private body = new THREE.Group(); private front = new THREE.Group(); private bars = new THREE.Group();
  private wheels: THREE.Mesh[] = []; private driver: Figure; private t = 0; private roll = 0; private pitch = 0;
  private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  constructor(color: number) {
    const PALE = 0xf5f1e6, DARK = 0x2b2b2b, SEAT = 0x7a2f2a, CHROME = 0xbfc5ca, ALONG = { rz: -Math.PI / 2 }, across = { rx: Math.PI / 2 };
    // white, with a green hood, a green band and green mudguards (`color` is the green)
    const WHITE = 0xf2f3ee, CANVAS = color, green = color;
    color = WHITE;
    const b = new Build(), add = (to: THREE.Object3D, x: Build, m: THREE.Material = SOLID) => { to.add(x.mesh(m)); this.tris += x.tris; };
    this.group.add(this.body, this.front);

    // ---- the floor, and the nose: four rings, one above another, narrowing forward and drawn in at the top
    b.box(0.98, 0.05, 0.54, -0.15, 0.165, 0, color, { tone: 0.55 }).box(0.05, 0.2, 0.5, 0.325, 0.25, 0, color, { tone: 0.8 });
    const ring = (y: number, w: number, x1: number, w1: number, x2: number, w2: number): P3[] => [[0.3, y, w], [x1, y, w1], [x2, y, w2], [x2, y, -w2], [x1, y, -w1], [0.3, y, -w]];
    const nose = [ring(0.29, 0.25, 0.47, 0.19, 0.58, 0.09), ring(0.36, 0.285, 0.49, 0.225, 0.61, 0.11), ring(0.47, 0.29, 0.47, 0.235, 0.575, 0.12), ring(0.565, 0.285, 0.4, 0.262, 0.455, 0.15)];
    const mid: P3 = [0.4, 0.43, 0];
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) face(b, [nose[i][k], nose[i][(k + 1) % 6], nose[i + 1][(k + 1) % 6], nose[i + 1][k]], mid, color);
    face(b, nose[0], mid, DARK); face(b, nose[3], mid, color);
    for (let k = 0; k < 5; k++) { const at = (p: P3): P3 => [p[0] + 0.005, 0, p[2] * 1.018], lo = (q: number): P3 => { const [u, v] = [at(nose[1][q]), at(nose[2][q])]; return [u[0] + (v[0] - u[0]) * 0.72, 0.439, u[2] + (v[2] - u[2]) * 0.72]; }, hi = (q: number): P3 => { const v = at(nose[2][q]); return [v[0], 0.47, v[2]]; }; face(b, [lo(k), lo(k + 1), hi(k + 1), hi(k)], mid, green); }
    b.prism(10, 0.17, 0.05, 0.6, 0.425, 0, CHROME, ALONG).prism(10, 0.13, 0.03, 0.618, 0.425, 0, PAL.headlight, ALONG);     // one big lamp in a bright rim
    for (const z of [-1, 1]) b.box(0.04, 0.045, 0.06, 0.525, 0.44, z * 0.185, 0xe67e22, { ry: z * -0.8 });                  // an orange light each side of it

    // ---- the windscreen, leaning back from the top of the nose, and the board over it
    const rake = 0.3;
    b.box(0.026, 0.32, 0.53, 0.355, 0.705, 0, color, { rz: rake }).box(0.042, 0.245, 0.45, 0.355, 0.7, 0, PAL.glass, { rz: rake });
    b.box(0.03, 0.09, 0.5, 0.3, 0.885, 0, color);
    for (const z of [-1, 1]) b.tube(0.37, 0.64, 0.4, 0.7, 0.02, DARK, z * 0.29).box(0.025, 0.09, 0.06, 0.405, 0.735, z * 0.295, DARK); // mirrors

    // ---- the tub the passengers sit in: a wall round three sides, its back corners cut off
    const wall = (x: number, w: number, y0: number, y1: number, thick: number, col: number, open = -0.12) => {
      const line = (o: number): [number, number][] => [[open, w - o], [x + 0.065, w - o], [x + o, w - 0.065], [x + o, -w + 0.065], [x + 0.065, -w + o], [open, -w + o]];
      const A = line(0), B = line(thick), c: P3 = [-0.35, (y0 + y1) / 2, 0];
      for (let i = 0; i < 5; i++) {
        const [a, e, f, g] = [A[i], A[i + 1], B[i], B[i + 1]];
        face(b, [[a[0], y0, a[1]], [e[0], y0, e[1]], [e[0], y1, e[1]], [a[0], y1, a[1]]], c, col);
        face(b, [[f[0], y0, f[1]], [g[0], y0, g[1]], [g[0], y1, g[1]], [f[0], y1, f[1]]], c, col, 0.7, true);
        face(b, [[a[0], y1, a[1]], [e[0], y1, e[1]], [g[0], y1, g[1]], [f[0], y1, f[1]]], c, col);
        face(b, [[a[0], y0, a[1]], [e[0], y0, e[1]], [g[0], y0, g[1]], [f[0], y0, f[1]]], c, col, 0.6);
      }
      for (const i of [0, 5]) face(b, [[A[i][0], y0, A[i][1]], [B[i][0], y0, B[i][1]], [B[i][0], y1, B[i][1]], [A[i][0], y1, A[i][1]]], c, col);
    };
    wall(-0.672, 0.318, 0.26, 0.48, 0.022, color);
    wall(-0.678, 0.324, 0.395, 0.43, 0.012, green, -0.115);                                                                // a pale band round it
    for (const z of [-1, 1]) {
      b.box(0.15, 0.13, 0.024, -0.196, 0.205, z * 0.304, color);                                                           // its side, down to the floor ahead of the wheel
      b.box(0.24, 0.026, 0.1, -0.42, 0.287, z * 0.28, green);                                              // a mudguard over the wheel
      b.box(0.11, 0.026, 0.1, -0.571, 0.253, z * 0.28, green, { rz: 0.65 }).box(0.11, 0.026, 0.1, -0.269, 0.253, z * 0.28, green, { rz: -0.65 });
      b.tube(-0.135, 0.46, -0.135, 0.86, 0.028, DARK, z * 0.29).tube(0.31, 0.56, 0.25, 0.86, 0.028, DARK, z * 0.283);       // the posts the hood is on
    }
    b.box(0.05, 0.09, 0.4, -0.615, 0.205, 0, DARK).box(0.03, 0.04, 0.56, -0.685, 0.215, 0, CHROME);                       // under the back, and a bumper
    b.box(0.014, 0.075, 0.2, -0.682, 0.325, 0, DARK).box(0.014, 0.02, 0.14, -0.687, 0.325, 0, PALE);                      // the number plate
    b.box(0.3, 0.09, 0.38, -0.42, 0.225, 0, DARK);                                                                        // the engine, under the bench
    b.box(0.24, 0.12, 0.56, -0.43, 0.33, 0, SEAT).box(0.06, 0.25, 0.55, -0.585, 0.49, 0, SEAT, { rz: 0.12 });              // the bench and its back
    b.box(0.17, 0.2, 0.3, 0.05, 0.29, 0, DARK).box(0.2, 0.04, 0.34, 0.05, 0.4, 0, SEAT).box(0.035, 0.17, 0.32, -0.07, 0.52, 0, SEAT); // the driver's seat and its back
    b.box(0.026, 0.026, 0.58, -0.135, 0.5, 0, CHROME);                                                                    // the rail the passengers hold

    // ---- the hood: canvas over hoops. Its section is an arch; behind the door it comes down to the tub, and its back is rounded off
    // [where along, half its width, the height of its lower edge, of its shoulder, of its top]
    const hoops: [number, number, number, number, number][] = [[0.36, 0.3, 0.845, 0.875, 0.95], [0.27, 0.318, 0.83, 0.88, 0.985], [-0.27, 0.318, 0.83, 0.88, 0.985], [-0.37, 0.314, 0.465, 0.88, 0.985], [-0.55, 0.312, 0.465, 0.86, 0.965], [-0.625, 0.285, 0.465, 0.81, 0.9], [-0.664, 0.247, 0.465, 0.74, 0.81]];
    const arch = ([x, w, lo, sh, top]: typeof hoops[number], o: number): P3[] => {
      const half: [number, number][] = [[lo, w - o], [sh, w - o], [sh + (top - sh) * 0.68 - o * 0.7, w * 0.8 - o * 0.7], [top - o, w * 0.4]];
      return [...half.map(([y, z]): P3 => [x, y, z]), ...half.reverse().map(([y, z]): P3 => [x, y, -z])];
    };
    const O = hoops.map(h => arch(h, 0)), I = hoops.map(h => arch(h, 0.02)), n = O.length, core: P3 = [-0.15, 0.6, 0];
    for (const p of I[n - 1]) p[0] += 0.02;
    for (let i = 0; i + 1 < n; i++) {
      for (let k = 0; k < 7; k++) {
        face(b, [O[i][k], O[i][k + 1], O[i + 1][k + 1], O[i + 1][k]], core, CANVAS);
        face(b, [I[i][k], I[i][k + 1], I[i + 1][k + 1], I[i + 1][k]], core, CANVAS, 0.5, true);
      }
      for (const k of [0, 7]) face(b, [O[i][k], I[i][k], I[i + 1][k], O[i + 1][k]], [-0.15, 1.2, 0], CANVAS, 0.8);         // its hem
    }
    for (let k = 0; k < 7; k++) face(b, [O[0][k], O[0][k + 1], I[0][k + 1], I[0][k]], core, CANVAS, 0.8);
    face(b, O[n - 1], core, CANVAS); face(b, I[n - 1], core, CANVAS, 0.5, true);
    b.box(0.014, 0.13, 0.28, -0.668, 0.65, 0, PAL.glass);                                                                 // the little window in the back
    // the hoops themselves, showing as ridges across the canvas
    for (const x of [0.2, -0.06, -0.32]) {
      const [p, q, r] = [[0.885, 0.316], [0.953, 0.256], [0.987, 0.127]], tone = 0.8;
      for (const z of [-1, 1]) for (const [u, v] of [[p, q], [q, r]]) b.box(0.03, 0.012, Math.hypot(v[0] - u[0], v[1] - u[1]) + 0.006, x, (u[0] + v[0]) / 2, z * (u[1] + v[1]) / 2, CANVAS, { rx: z * Math.atan2(v[0] - u[0], u[1] - v[1]), tone });
      b.box(0.03, 0.012, 0.25, x, 0.985, 0, CANVAS, { tone });
    }
    add(this.body, b);
    add(this.body, new Build().box(0.016, 0.07, 0.05, -0.684, 0.33, 0.21, 0xffffff).box(0.016, 0.07, 0.05, -0.684, 0.33, -0.21, 0xffffff), this.tailMat);

    // ---- the front wheel on its fork, under a mudguard of its own; it turns, and the handlebars with it
    const R = 0.115, wgeo = new Build().prism(12, R * 2, 0.075, 0, 0, 0, PAL.tyre, across).prism(8, 0.13, 0.083, 0, 0, 0, CHROME, across).box(0.03, 0.03, 0.09, 0, 0, 0, DARK).geometry();
    const wheel = (to: THREE.Object3D, x: number, z: number) => { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(x, R, z); w.castShadow = true; to.add(w); this.wheels.push(w); };
    this.front.position.set(0.54, 0, 0);
    wheel(this.front, 0, 0);
    const f = new Build();
    f.box(0.13, 0.022, 0.12, 0, 0.255, 0, green).box(0.11, 0.022, 0.12, 0.105, 0.221, 0, green, { rz: -0.65 }).box(0.11, 0.022, 0.12, -0.105, 0.221, 0, green, { rz: 0.65 });
    for (const z of [-0.055, 0.055]) f.tube(0, R, -0.03, 0.3, 0.022, DARK, z);
    add(this.front, f);
    for (const z of [-0.285, 0.285]) wheel(this.group, -0.42, z);
    this.bars.position.set(0.225, 0.56, 0); this.body.add(this.bars);
    add(this.bars, new Build().box(0.028, 0.028, 0.3, 0, 0, 0, DARK).tube(0, 0, 0.1, -0.12, 0.035, DARK).box(0.05, 0.06, 0.09, 0.02, 0.01, 0, DARK));

    const who = this.driver = sitter({ ...DRIVER, top: 0xd8d2c0 }, 0.05, 0.42, [60, -60], [0.225, 0.56, 0.12]); this.body.add(who.root); this.tris += who.tris;
  }
  update(dt: number, d: CarDrive) {
    this.t += dt;
    for (const w of this.wheels) w.rotation.z -= (d.speed / 0.115) * dt;
    this.front.rotation.y = -d.steer * 0.6; this.bars.rotation.y = -d.steer * 0.2; // (the one front wheel turns; the two behind only roll)
    // tall and light on three wheels: it leans out of a turn, dips when it brakes, and shivers with its engine at a stand
    this.roll = ease(this.roll, clamp(-d.lat * 0.012, -0.07, 0.07), dt, 0.16);
    this.pitch = ease(this.pitch, clamp(d.accel * 0.005, -0.035, 0.03), dt, 0.14);
    this.body.rotation.set(this.roll, 0, this.pitch);
    this.body.position.y = d.engine === true ? Math.sin(this.t * 55) * 0.0025 * (1 - clamp(Math.abs(d.speed) / 3, 0, 0.7)) : 0;
    this.tailMat.color.setHex(d.brake ? PAL.brake : d.night ? PAL.tail : PAL.tailOff);
    this.driver.update(dt);
  }
}

/**
 * A cycle rickshaw: the front half of a bicycle, with somebody pedalling it, joined to a seat for two between a pair of wheels,
 * under a folding hood. A classic one, painted all over as they are in Thamel. Three wheels, so it does not lean as a bicycle does.
 */
export class CycleRickshawArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private body = new THREE.Group(); private fork = new THREE.Group(); private wheels: THREE.Mesh[] = []; private rider: Figure; private sway = 0; private nod = 0;
  constructor(color: number, look: Look) {
    const CHROME = 0xbfc5ca, across = { rx: Math.PI / 2 }, R = 0.155, T = 0.03, FRAME = 0x23262b;
    const add = (to: THREE.Object3D, x: Build) => { to.add(x.mesh()); this.tris += x.tris; };
    // the points it is hung on: the hubs, the cranks, the saddle, the head the fork turns in
    const F: [number, number] = [0.525, R], A: [number, number] = [-0.42, R], BB: [number, number] = [0.16, 0.16], S: [number, number] = [0.07, 0.5], HD: [number, number] = [0.405, 0.46];
    this.group.add(this.body);
    const b = new Build();
    b.tube(BB[0], BB[1], S[0], S[1], T, FRAME).tube(S[0] + 0.01, S[1] - 0.04, HD[0] - 0.01, HD[1] + 0.01, T, FRAME).tube(BB[0], BB[1], HD[0] + 0.012, HD[1] - 0.05, T, FRAME);
    b.box(0.18, 0.035, 0.1, S[0], S[1] + 0.015, 0, 0x3a2a1c).prism(8, 0.11, 0.015, BB[0], BB[1], 0.05, CHROME, across);
    for (const z of [-0.09, 0.09]) b.tube(BB[0] - 0.01, BB[1], A[0], A[1] + 0.02, 0.028, FRAME, z);
    b.box(0.03, 0.03, 0.21, BB[0] - 0.02, BB[1], 0, FRAME).box(0.035, 0.035, 0.5, A[0], A[1], 0, FRAME);                      // the axle
    b.tube(S[0] - 0.01, S[1] - 0.1, -0.2, 0.25, T * 0.9, FRAME);
    // the carriage: a body swept up from a footboard to a high back, edged in yellow and painted all over, with a buttoned seat
    const BRASS = 0xf2b705, LEATHER = 0x8a2430, CREAM = 0xf3e8cc, BLUE = 0x2467b5, GREEN = 0x1f8a5b, RED = 0xd9302a, HOOD = [0x5f76a3, 0x546a96], th = 0.016, k: P3 = [-0.42, 0.62, 0];
    /** One sheet bent along a line and as wide as w each side, seen from both faces, with an edge of its own colour. */
    const sheet = (line: [number, number][], w: number, outside: (i: number) => number, inside: number, edge: number, about: P3) => {
      const inner = line.map(([x, y]): [number, number] => { const dx = about[0] - x, dy = about[1] - y, d = Math.hypot(dx, dy); return [x + dx / d * th, y + dy / d * th]; }), e = line.length - 1;
      const rim = (i: number, from: P3) => face(b, [[...line[i], w], [...line[i], -w], [...inner[i], -w], [...inner[i], w]], from, edge);
      for (let i = 0; i < e; i++) {
        const [p, q, r, s] = [line[i], line[i + 1], inner[i], inner[i + 1]];
        face(b, [[...p, w], [...q, w], [...q, -w], [...p, -w]], about, outside(i)); face(b, [[...r, w], [...s, w], [...s, -w], [...r, -w]], about, inside, 1, true);
        for (const z of [-w, w]) face(b, [[...p, z], [...q, z], [...s, z], [...r, z]], [about[0], about[1], 0], edge);
      }
      rim(0, [(line[1][0] + line[0][0]) / 2, (line[1][1] + line[0][1]) / 2, 0]); rim(e, [(line[e - 1][0] + line[e][0]) / 2, (line[e - 1][1] + line[e][1]) / 2, 0]);
      return inner;
    };
    sheet([[-0.045, 0.27], [-0.08, 0.225], [-0.22, 0.215], [-0.29, 0.26], [-0.34, 0.31], [-0.52, 0.32], [-0.595, 0.365], [-0.675, 0.63]], 0.222, () => color, color, BRASS, [-0.35, 0.7, 0]);
    // the picture on its back: a white and blue star with a sun in it, green and yellow corners
    const pt = (t: number, z: number, o: number): P3 => [-0.595 - 0.08 * t - 0.957 * o, 0.365 + 0.265 * t - 0.289 * o, z], H = 0.277;
    const patch = (t: number, z: number, h: number, turn: number, col: number, o: number) => face(b, [0, 1, 2, 3].map(i => { const q = turn + i * Math.PI / 2; return pt(t + Math.sin(q) * h / H, z + Math.cos(q) * h, o); }), [-0.2, 0.6, 0], col);
    for (const z of [-1, 1]) { patch(0.17, z * 0.165, 0.05, 0, GREEN, 0.005); patch(0.17, z * 0.165, 0.026, 0, BRASS, 0.011); patch(0.72, z * 0.165, 0.05, 0, BLUE, 0.005); patch(0.72, z * 0.165, 0.026, 0, BRASS, 0.011); }
    patch(0.44, 0, 0.112, 0, CREAM, 0.005); patch(0.44, 0, 0.112, Math.PI / 4, BLUE, 0.011); patch(0.44, 0, 0.07, 0, BRASS, 0.017); patch(0.44, 0, 0.055, Math.PI / 4, BRASS, 0.017); patch(0.44, 0, 0.036, 0, RED, 0.023);
    // a painted tool box in the frame, under the crossbar
    b.box(0.15, 0.12, 0.05, 0.22, 0.345, 0, 0x2aa198).box(0.152, 0.035, 0.054, 0.22, 0.345, 0, BRASS);
    b.box(0.24, 0.07, 0.4, -0.42, 0.365, 0, LEATHER, { tx: 0.96, tz: 0.97 }).box(0.05, 0.19, 0.4, -0.578, 0.5, 0, LEATHER, { rz: 0.2 });
    for (const y of [0.45, 0.54]) for (const z of [-0.12, 0, 0.12]) b.box(0.014, 0.018, 0.018, -0.553 - (y - 0.5) * 0.2, y, z, BRASS, { rx: Math.PI / 4, rz: 0.2 });         // the buttons
    for (const z of [-1, 1]) {
      // the sides: deep behind, falling away in front, a green panel lined in yellow, and a rail to hold
      b.box(0.3, 0.13, 0.02, -0.47, 0.385, z * 0.225, color, { drop: 0.05 }).box(0.17, 0.07, 0.02, -0.5, 0.375, z * 0.23, BRASS).box(0.145, 0.046, 0.02, -0.5, 0.375, z * 0.236, GREEN).box(0.034, 0.034, 0.02, -0.5, 0.375, z * 0.242, CREAM, { rz: Math.PI / 4 });
      b.tube(-0.3, 0.385, -0.33, 0.47, 0.018, BRASS, z * 0.225).tube(-0.33, 0.47, -0.6, 0.485, 0.018, BRASS, z * 0.225);
      // full mudguards, following the wheel
      for (let i = 0; i < 6; i++) { const q = (i - 0.3) / 5 * Math.PI * 0.92 + 0.12, g = R + 0.026; b.box(0.014, g * 0.6, 0.05, A[0] + Math.cos(q) * g, A[1] + Math.sin(q) * g, z * 0.265, color, { rz: q }).box(0.018, g * 0.6, 0.014, A[0] + Math.cos(q) * g, A[1] + Math.sin(q) * g, z * 0.294, CREAM, { rz: q }); }
      b.box(0.02, 0.11, 0.02, A[0], R * 2 - 0.02, z * 0.226, FRAME);
    }
    // the hood: quilted blue on hoops each of its own colour, bound in red, with a red and yellow frill hanging all round it
    const w = 0.262, line: [number, number][] = [[-0.1, 0.845], [-0.17, 0.915], [-0.29, 0.96], [-0.42, 0.972], [-0.55, 0.945], [-0.65, 0.865], [-0.7, 0.75], [-0.705, 0.61]];
    const inner = sheet(line, w, i => HOOD[i % 2], 0x3a4560, RED, k);
    for (let i = 1; i < 7; i++) for (let j = -2; j <= 2; j++) { const [x, y] = line[i], dx = x - k[0], dy = y - k[1], d = Math.hypot(dx, dy); b.box(0.012, 0.016, 0.016, x + dx / d * 0.001, y + dy / d * 0.001, j * 0.1 + (i % 2 ? 0 : 0.05) * (j < 2 ? 1 : -9), CREAM, { rz: Math.atan2(dy, dx) }); } // (the stitches)
    for (const z of [-1, 1]) {
      for (const i of [0, 2, 4, 6]) b.tube(-0.44 - i * 0.012, 0.45, inner[i][0], inner[i][1] - 0.004, 0.019, [RED, BLUE, BRASS, GREEN][i / 2], z * 0.243);
      b.prism(8, 0.05, 0.02, -0.47, 0.455, z * 0.25, BRASS, across);
      for (let i = 0; i < 6; i++) { const [p, q] = [line[i], line[i + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]); const mx = (inner[i][0] + inner[i + 1][0]) / 2, my = (inner[i][1] + inner[i + 1][1]) / 2, md = Math.hypot(k[0] - mx, k[1] - my); b.box(len * 0.88, 0.04, 0.012, mx + (k[0] - mx) / md * 0.019, my + (k[1] - my) / md * 0.019, z * (w - 0.012), i % 2 ? BRASS : RED, { rz: Math.atan2(p[1] - q[1], p[0] - q[0]) }); }
    }
    for (let i = 0; i < 9; i++) b.box(0.012, 0.05, w * 0.21, line[0][0] - 0.006, line[0][1] - 0.028, (i - 4) * w * 0.222, i % 2 ? BRASS : RED);
    add(this.body, b);
    // the wheels: big and thin, with spokes
    const sp = new Build();
    const ring = 12; for (let i = 0; i < ring; i++) { const q = (i + 0.5) / ring * Math.PI * 2; sp.box(0.03, 2 * R * Math.tan(Math.PI / ring) + 0.004, 0.03, Math.cos(q) * (R - 0.015), Math.sin(q) * (R - 0.015), 0, PAL.tyre, { rz: q }); }
    for (let i = 0; i < 5; i++) sp.box(0.01, (R - 0.02) * 2, 0.012, 0, 0, 0, CHROME, { rz: i / 5 * Math.PI });
    sp.prism(6, 0.05, 0.05, 0, 0, 0, CHROME, across);
    const wgeo = sp.geometry(), wheel = (to: THREE.Object3D, x: number, y: number, z: number) => { const m = new THREE.Mesh(wgeo, SOLID); m.position.set(x, y, z); m.castShadow = true; to.add(m); this.wheels.push(m); this.tris += sp.tris; };
    for (const z of [-0.27, 0.27]) wheel(this.group, A[0], A[1], z);
    this.fork.position.set(HD[0], HD[1], 0); this.body.add(this.fork);
    const fx = F[0] - HD[0], fy = F[1] - HD[1], fk = new Build();
    wheel(this.fork, fx, fy, 0);
    for (const z of [-0.035, 0.035]) fk.tube(0.012, -0.05, fx, fy, 0.024, FRAME, z);
    fk.tube(0.012, -0.05, -0.02, 0.17, T, FRAME).box(0.03, 0.03, 0.38, -0.02, 0.17, 0, CHROME);
    for (let i = 0; i < 4; i++) { const q = 0.75 + i * 0.52, g = R + 0.022; fk.box(0.014, g * 0.54, 0.05, fx + Math.cos(q) * g, fy + Math.sin(q) * g, 0, color, { rz: q }); }
    fk.prism(8, 0.085, 0.05, 0.05, 0.09, 0, BRASS, { rz: -Math.PI / 2 }).prism(8, 0.06, 0.012, 0.078, 0.09, 0, PAL.headlight, { rz: -Math.PI / 2 }).prism(6, 0.045, 0.03, 0, 0.2, 0.06, 0xf2b705);                 // a lamp, and a bell
    add(this.fork, fk);
    const f = this.rider = new Figure(look), rx = S[0], ry = S[1] + 0.0325 - 0.26;
    f.calm = true; f.root.position.set(rx, ry, 0); f.s.seat = 2; f.s.grip = [HD[0] - 0.02 - rx, HD[1] + 0.17 - ry, 0.17];
    this.body.add(f.root); this.tris += f.tris;
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.wheels) w.rotation.z -= (d.speed / 0.155) * dt;
    this.fork.rotation.y = -d.steer * 0.45;
    this.sway = ease(this.sway, clamp(-d.lat * 0.01, -0.05, 0.05), dt, 0.16); this.nod = ease(this.nod, clamp(d.accel * 0.004, -0.03, 0.02), dt, 0.14);
    this.body.rotation.set(this.sway, 0, this.nod);
    this.rider.s.speed = Math.abs(d.speed) * 0.45; this.rider.update(dt);
  }
}

/**
 * A Safa Tempo: an electric minibus on three wheels, white with a green band. A cab with a flat front and a steeply raked windscreen,
 * a taller box behind it with windows, and the one front wheel out ahead under a green mudguard.
 */
export class SafaTempoArt implements VehicleArt {
  group = new THREE.Group();
  tris = 0;
  private body = new THREE.Group(); private front = new THREE.Group(); private wheels: THREE.Mesh[] = []; private roll = 0; private pitch = 0;
  private tailMat = new THREE.MeshBasicMaterial({ color: PAL.tailOff });
  constructor(green: number) {
    const WHITE = 0xf2f3ee, DARK = 0x24272b, b = new Build(), across = { rx: Math.PI / 2 }, ALONG = { rz: -Math.PI / 2 };
    const add = (to: THREE.Object3D, x: Build, m: THREE.Material = SOLID) => { to.add(x.mesh(m)); this.tris += x.tris; };
    this.group.add(this.body, this.front);
    // ---- the cab: four rings, one above another; the last leans far back, and that slope is the windscreen
    const ring = (y: number, w: number, x1: number, w1: number, x2: number, w2: number): P3[] => [[0.2, y, w], [x1, y, w1], [x2, y, w2], [x2, y, -w2], [x1, y, -w1], [0.2, y, -w]];
    const cab = [ring(0.21, 0.325, 0.56, 0.31, 0.61, 0.25), ring(0.4, 0.34, 0.6, 0.325, 0.65, 0.26), ring(0.53, 0.34, 0.6, 0.325, 0.65, 0.26), ring(0.92, 0.32, 0.31, 0.31, 0.36, 0.245)], mid: P3 = [0.3, 0.5, 0];
    const patch = (i: number, k: number, u0: number, u1: number, v0: number, v1: number, col: number, out: number) => patchOn(b, cab[i], cab[i + 1], k, u0, u1, v0, v1, col, out, mid);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) face(b, [cab[i][k], cab[i][k + 1], cab[i + 1][k + 1], cab[i + 1][k]], mid, WHITE);
    face(b, cab[3], mid, WHITE);
    for (let k = 0; k < 5; k++) { patch(1, k, 0, 1, 0.12, 0.72, green, 0.006); patch(1, k, 0, 1, 0.86, 0.94, DARK, 0.006); }                       // the band, and a thin dark line over it
    patch(2, 2, 0.02, 0.98, 0.07, 0.88, DARK, 0.005); patch(2, 2, 0.055, 0.945, 0.11, 0.84, PAL.glass, 0.011);                                    // the windscreen in its rubber
    for (const k of [0, 4]) { const f = k === 0 ? (u: number) => u : (u: number) => 1 - u; patch(2, k, f(0.3), f(0.92), 0.1, 0.8, DARK, 0.005); patch(2, k, f(0.35), f(0.86), 0.14, 0.75, PAL.glass, 0.011); patch(0, k, f(0.24), f(0.27), 0.05, 1, DARK, 0.005); } // the cab's side windows and the edge of its door
    for (const z of [-1, 1]) {
      b.prism(10, 0.13, 0.05, 0.635, 0.315, z * 0.2, DARK, ALONG).prism(10, 0.09, 0.03, 0.655, 0.315, z * 0.2, PAL.headlight, ALONG).box(0.03, 0.035, 0.06, 0.648, 0.475, z * 0.2, 0xe67e22);
      b.tube(0.5, 0.6, 0.53, 0.68, 0.02, DARK, z * 0.345).box(0.03, 0.1, 0.05, 0.54, 0.73, z * 0.355, DARK);                                      // mirrors
    }
    b.box(0.02, 0.06, 0.2, 0.652, 0.455, 0, DARK).box(0.02, 0.02, 0.15, 0.658, 0.455, 0, WHITE);                                                 // the number plate
    // ---- the box: taller than the cab, its roof edges drawn in
    const x0 = -0.82, x1 = 0.24, xm = (x0 + x1) / 2, l = x1 - x0, W = 0.72;
    b.box(l, 0.62, W, xm, 0.59, 0, WHITE).box(l, 0.09, W, xm, 0.945, 0, WHITE, { tx: 0.94, tz: 0.86, dx: -0.01 });
    b.box(l - 0.04, 0.09, 0.5, xm, 0.235, 0, DARK);                                                                                              // the frame under it
    for (const z of [-1, 1]) {
      const o = z * W / 2;
      b.box(l - 0.004, 0.078, 0.014, xm, 0.455, o, green); for (const y of [0.395, 0.515]) b.box(l - 0.1, 0.012, 0.012, xm, y, o, DARK);
      for (const x of [-0.56, -0.1]) b.box(0.38, 0.22, 0.012, x, 0.72, o, DARK).box(0.34, 0.18, 0.024, x, 0.72, o, PAL.glass).box(0.016, 0.18, 0.034, x, 0.72, o, 0x9aa0a6);   // two sliding windows
    }
    b.box(0.014, 0.078, W - 0.006, x0, 0.455, 0, green).box(0.012, 0.5, 0.34, x0, 0.6, 0, DARK).box(0.024, 0.2, 0.28, x0, 0.73, 0, PAL.glass).box(0.024, 0.22, 0.28, x0, 0.47, 0, WHITE).box(0.034, 0.02, 0.06, x0, 0.56, 0.09, 0xbfc5ca); // the door in the back
    b.box(0.06, 0.03, 0.36, x0 - 0.02, 0.25, 0, 0x5a626b);                                                                                       // and the step under it
    add(this.body, b);
    const t = new Build(); for (const z of [-1, 1]) t.box(0.02, 0.1, 0.05, x0 - 0.004, 0.36, z * 0.3, 0xffffff); add(this.body, t, this.tailMat);
    // ---- wheels: the one in front turns, on its fork, under its mudguard
    const R = 0.13, wgeo = new Build().prism(12, R * 2, 0.09, 0, 0, 0, PAL.tyre, across).prism(8, 0.14, 0.1, 0, 0, 0, 0xbfc5ca, across).box(0.03, 0.03, 0.108, 0, 0, 0, DARK).geometry();
    const wheel = (to: THREE.Object3D, x: number, z: number) => { const w = new THREE.Mesh(wgeo, SOLID); w.position.set(x, R, z); w.castShadow = true; to.add(w); this.wheels.push(w); };
    this.front.position.set(0.69, 0, 0); wheel(this.front, 0, 0);
    for (const z of [-0.3, 0.3]) wheel(this.group, -0.45, z);
    const f = new Build();
    f.box(0.15, 0.024, 0.17, 0, 0.283, 0, green).box(0.12, 0.024, 0.17, 0.118, 0.245, 0, green, { rz: -0.65 }).box(0.1, 0.024, 0.17, -0.11, 0.25, 0, green, { rz: 0.65 });
    for (const z of [-0.062, 0.062]) f.tube(0, R, -0.03, 0.27, 0.024, DARK, z);
    add(this.front, f);
  }
  update(dt: number, d: CarDrive) {
    for (const w of this.wheels) w.rotation.z -= (d.speed / 0.13) * dt;
    this.front.rotation.y = -d.steer * 0.55;
    this.roll = ease(this.roll, clamp(-d.lat * 0.012, -0.065, 0.065), dt, 0.18); this.pitch = ease(this.pitch, clamp(d.accel * 0.004, -0.03, 0.025), dt, 0.14);
    this.body.rotation.set(this.roll, 0, this.pitch);
    this.tailMat.color.setHex(d.brake ? PAL.brake : d.night ? PAL.tail : PAL.tailOff);
  }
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
      b.box(0.62, 0.012, W * 0.6, -0.42, 0.266, 0, 0x2b2d31);                                                                 // the well the driver sits in
      b.box(0.04, 0.16, W * 0.7, -0.06, 0.33, 0, PAL.glass, { rz: 0.4 });                                                      // the windscreen
      b.box(0.22, 0.1, 0.52, -0.5, 0.31, 0, 0x6b4a2b).box(0.03, 0.12, 0.12, -0.2, 0.42, 0.07, DARK).tube(-0.14, 0.27, -0.2, 0.4, 0.03, DARK); // a seat, and the wheel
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
const LIST: { key: string; name: string; type: number; /** Belongs to one city only. */ city?: 'kathmandu'; color: number; make: (color: number) => VehicleArt }[] = [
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
  { key: 'microbus', name: SPECS.microbus.name, type: 36, city: 'kathmandu', color: 0xf2efe6, make: c => new CarArt(SPECS.microbus, c) },
  { key: 'tempo', name: 'Auto rickshaw', type: 37, city: 'kathmandu', color: 0x1f8a4c, make: c => new TempoArt(c) },
  { key: 'towntaxi', name: SPECS.towntaxi.name, type: 38, city: 'kathmandu', color: 0xf5f5f0, make: c => new CarArt(SPECS.towntaxi, c) },
  { key: 'paintedbus', name: SPECS.paintedbus.name, type: 39, city: 'kathmandu', color: 0xc2401f, make: c => new CarArt(SPECS.paintedbus, c) },
  { key: 'paintedtruck', name: SPECS.paintedtruck.name, type: 40, city: 'kathmandu', color: 0xd4261c, make: c => new CarArt(SPECS.paintedtruck, c) },
  { key: 'loadedtruck', name: SPECS.loadedtruck.name, type: 41, city: 'kathmandu', color: 0xe07a1f, make: c => new CarArt(SPECS.loadedtruck, c) },
  { key: 'cyclerickshaw', name: 'Cycle rickshaw', type: 42, city: 'kathmandu', color: 0xc92a2a, make: c => new CycleRickshawArt(c, { top: 0x7fa3b8, legs: 0x4a4436, skin: PAL.skin[3], hair: PAL.hair[0], hat: 'cap', hatCol: 0xb5533c }) },
  { key: 'hilljeep', name: SPECS.hilljeep.name, type: 43, city: 'kathmandu', color: 0xf5f5f0, make: c => new CarArt(SPECS.hilljeep, c) },
  { key: 'safatempo', name: 'Safa Tempo', type: 44, city: 'kathmandu', color: 0x1f8a4c, make: c => new SafaTempoArt(c) },
  { key: 'hatchback', name: SPECS.hatchback.name, type: 45, city: 'kathmandu', color: 0xa8262b, make: c => new CarArt(SPECS.hatchback, c) },
];
/** Every vehicle in the game. (Each is settled as a whole when it is made: art/settle.ts.) */
export const VEHICLES: typeof LIST = LIST.map(v => ({ ...v, make: c => { const a = v.make(c); settleAll(a.group); return a; } }));
