// Every vehicle: size, handling, toughness, what it looks like and what is special about it (docs/archive/VEHICLES.md, docs/archive/CITY_LIFE.md part 2).
import { SIZE } from '../tuning';

export interface CarDef {
  name: string; len: number; wid: number; hgt: number; max: number; accel: number; brake: number;
  turn: number; grip: number; mass: number; hp: number; colors: number[]; weight: number;
  /**
   * A two-wheeler: 1 a motorbike, 2 a bicycle. The rider sits in the open: shots and blasts
   * that hit the bike hurt them, a hard knock throws them off, and they can fire a handgun
   * while riding. There is no door and no roof to stand on.
   */
  bike?: 1 | 2;
  /**
   * A helicopter. It does not drive: once its rotor is up to speed it lifts off, hovers
   * where it is left, climbs and sinks on command, and flies over anything lower than it is.
   * It lands on any level surface, roofs included.
   */
  heli?: boolean;
  /** No roof: shots that hit the car hurt the driver too (but nothing throws them out). */
  open?: boolean;
  /** Share of a bullet's damage that gets through the bodywork (1 if absent). */
  armor?: number;
  /** What the renderer builds it as, when it is not an ordinary car shape. */
  body?: 'suv' | 'convertible' | 'lowrider' | 'limo' | 'boxtruck' | 'tanker' | 'garbage' | 'schoolbus' | 'icecream' | 'news' | 'armoured' | 'ambulance' | 'fire' | 'guntruck' | 'tow' | 'forklift' | 'golfcart' | 'boat' | 'microbus' | 'tempo' | 'towntaxi' | 'paintedbus' | 'paintedtruck' | 'cyclerickshaw' | 'hilljeep' | 'safatempo' | 'hatchback';
  /** A gun or hose on a mount that turns apart from the body, aimed by the driver: how fast it turns and how many rounds it carries (0: never runs out). */
  mount?: { kind: 'gun' | 'water'; rate: number; rounds: number };
  /** Floats: it drives on water and runs aground on anything else. */
  boat?: boolean;
}

const CIV = [0xc0392b, 0x2980b9, 0x27ae60, 0x8e44ad, 0xd35400, 0x7f8c8d, 0xecf0f1, 0x2c3e50, 0x16a085, 0xb7950b];
export const CARS: CarDef[] = [
  { name: 'Compact', len: 1.5, wid: 0.78, hgt: 0.5, max: 8.5, accel: 6.5, brake: 14, turn: 2.7, grip: 9, mass: 1, hp: 100, colors: CIV, weight: 20 },
  { name: 'Sedan', len: 1.75, wid: 0.82, hgt: 0.5, max: 9.2, accel: 6, brake: 14, turn: 2.5, grip: 9, mass: 1.2, hp: 110, colors: CIV, weight: 22 },
  { name: 'Taxi', len: 1.75, wid: 0.82, hgt: 0.52, max: 9.6, accel: 6.5, brake: 14, turn: 2.5, grip: 9, mass: 1.2, hp: 110, colors: [0xf1c40f], weight: 8 },
  { name: 'Sports', len: 1.7, wid: 0.8, hgt: 0.42, max: 12.5, accel: 9.5, brake: 17, turn: 2.8, grip: 10, mass: 1, hp: 90, colors: [0xe74c3c, 0xf39c12, 0x1abc9c, 0xffffff], weight: 6 },
  { name: 'Muscle', len: 1.8, wid: 0.85, hgt: 0.46, max: 11.2, accel: 8.5, brake: 14, turn: 2.4, grip: 6.5, mass: 1.3, hp: 110, colors: [0x111111, 0x922b21, 0x1f618d], weight: 7 },
  { name: 'Pickup', len: 1.85, wid: 0.85, hgt: 0.55, max: 8.6, accel: 5.6, brake: 13, turn: 2.3, grip: 8, mass: 1.5, hp: 130, colors: CIV, weight: 10 },
  { name: 'Van', len: 1.95, wid: 0.9, hgt: 0.72, max: 7.8, accel: 4.6, brake: 12, turn: 2.1, grip: 8, mass: 1.8, hp: 150, colors: [0xecf0f1, 0x95a5a6, 0x5d6d7e], weight: 9 },
  { name: 'Bus', len: 3.2, wid: 1.0, hgt: 0.85, max: 6.6, accel: 3.2, brake: 10, turn: 1.5, grip: 8, mass: 4, hp: 250, colors: [0x2e86c1, 0xcb4335], weight: 4 },
  { name: 'Truck', len: 2.6, wid: 1.0, hgt: 0.8, max: 7.0, accel: 3.6, brake: 10, turn: 1.6, grip: 8, mass: 3.5, hp: 220, colors: [0x784212, 0x4d5656], weight: 5 },
  { name: 'Cop Car', len: 1.8, wid: 0.84, hgt: 0.5, max: 11.6, accel: 8.8, brake: 16, turn: 2.7, grip: 9.5, mass: 1.3, hp: 130, colors: [0x1b2631], weight: 4 },
  { name: 'SWAT Van', len: 2.1, wid: 0.95, hgt: 0.75, max: 9.2, accel: 5.8, brake: 13, turn: 2.1, grip: 8.5, mass: 2.5, hp: 240, colors: [0x17202a], weight: 0 },
  { name: 'Tank', len: 2.3, wid: 1.2, hgt: 0.7, max: 4.6, accel: 4.5, brake: 12, turn: 1.7, grip: 14, mass: 12, hp: 640, colors: [0x4b5320], weight: 0 },
  { name: 'Motorbike', len: 1.15, wid: 0.42, hgt: 0.45, max: 13.2, accel: 11, brake: 16, turn: 3.3, grip: 8.5, mass: 0.4, hp: 55, colors: [0x111111, 0xc0392b, 0x1f618d, 0xf39c12], weight: 6, bike: 1 },
  { name: 'Bicycle', len: 0.95, wid: 0.36, hgt: 0.4, max: 6.2, accel: 5, brake: 12, turn: 3.6, grip: 9, mass: 0.15, hp: 30, colors: [0xe74c3c, 0x2ecc71, 0x3498db, 0xecf0f1, 0xf1c40f], weight: 5, bike: 2 },
  // max: top speed in level flight; accel: how hard it pushes forward; turn: how fast it swings round, at any speed
  { name: 'Helicopter', len: 2.3, wid: 0.9, hgt: 0.85, max: 10.5, accel: 8, brake: 8, turn: 2.4, grip: 3, mass: 2.2, hp: 70, colors: [0x2c3e50, 0xb03a2e, 0x1e8449, 0xd4ac0d], weight: 0, heli: true },
  // ---- city life (docs/archive/CITY_LIFE.md part 2). Their traffic weights are per district, in DISTRICT_TRAFFIC.
  { name: 'SUV', len: 1.9, wid: 0.9, hgt: 0.62, max: 9.4, accel: 6.2, brake: 14, turn: 2.3, grip: 8.5, mass: 1.7, hp: 150, colors: [0x1c1c1c, 0xecf0f1, 0x5d6d7e, 0x7b241c, 0x1b4f72], weight: 0, body: 'suv' },
  { name: 'Convertible', len: 1.75, wid: 0.82, hgt: 0.36, max: 11.0, accel: 8.2, brake: 15, turn: 2.6, grip: 9, mass: 1.1, hp: 90, colors: [0xe74c3c, 0xf7c59f, 0xa5d4f0, 0xf5f1e6, 0xf2a7b8], weight: 0, body: 'convertible', open: true },
  { name: 'Lowrider', len: 1.9, wid: 0.85, hgt: 0.4, max: 8.6, accel: 6, brake: 12, turn: 2.2, grip: 5.8, mass: 1.3, hp: 110, colors: [0x7d3c98, 0x1e8449, 0xb03a2e, 0xd4ac0d, 0x2471a3], weight: 0, body: 'lowrider' },
  { name: 'Limousine', len: 2.9, wid: 0.85, hgt: 0.5, max: 8.4, accel: 4.8, brake: 12, turn: 1.6, grip: 8.5, mass: 2.2, hp: 170, colors: [0x111111, 0xf5f1e6], weight: 0, body: 'limo' },
  { name: 'Scooter', len: 1.0, wid: 0.36, hgt: 0.4, max: 8.5, accel: 8, brake: 14, turn: 3.6, grip: 9, mass: 0.25, hp: 35, colors: [0xa5d4f0, 0xf2a7b8, 0x9fe0c8, 0xf5e6a3, 0xecf0f1], weight: 0, bike: 1 },
  { name: 'Box truck', len: 2.4, wid: 1.0, hgt: 0.85, max: 7.4, accel: 3.8, brake: 10, turn: 1.7, grip: 8, mass: 3, hp: 190, colors: [0xecf0f1, 0xd68910, 0x2471a3], weight: 0, body: 'boxtruck' },
  { name: 'Tanker', len: 2.9, wid: 1.0, hgt: 0.8, max: 6.6, accel: 3.2, brake: 10, turn: 1.5, grip: 8, mass: 3.8, hp: 200, colors: [0xbdc3c7, 0xcb4335], weight: 0, body: 'tanker' },
  { name: 'Garbage truck', len: 2.5, wid: 1.0, hgt: 0.9, max: 6.4, accel: 3.2, brake: 10, turn: 1.6, grip: 8, mass: 4.2, hp: 260, colors: [0x1e8449, 0x566573], weight: 0, body: 'garbage' },
  { name: 'School bus', len: 3.0, wid: 1.0, hgt: 0.85, max: 6.6, accel: 3.2, brake: 10, turn: 1.5, grip: 8, mass: 3.8, hp: 240, colors: [0xf1c40f], weight: 0, body: 'schoolbus' },
  { name: 'Ice-cream van', len: 1.95, wid: 0.9, hgt: 0.75, max: 7.2, accel: 4.4, brake: 12, turn: 2.1, grip: 8, mass: 1.8, hp: 140, colors: [0xf5f1e6], weight: 0, body: 'icecream' },
  { name: 'News van', len: 1.95, wid: 0.9, hgt: 0.72, max: 8.0, accel: 4.8, brake: 12, turn: 2.1, grip: 8, mass: 1.8, hp: 140, colors: [0xecf0f1, 0x2e86c1], weight: 0, body: 'news' },
  { name: 'Armoured van', len: 2.1, wid: 0.95, hgt: 0.78, max: 6.8, accel: 3.8, brake: 12, turn: 1.9, grip: 8.5, mass: 3.2, hp: 320, colors: [0x7f8c8d], weight: 0, body: 'armoured', armor: 0.25 },
  { name: 'Ambulance', len: 2.2, wid: 0.9, hgt: 0.75, max: 10.6, accel: 7, brake: 17, turn: 2.2, grip: 9, mass: 2, hp: 150, colors: [0xf5f1e6], weight: 0, body: 'ambulance' },
  { name: 'Fire engine', len: 2.9, wid: 1.0, hgt: 0.82, max: 8.6, accel: 4.4, brake: 12, turn: 1.6, grip: 8.5, mass: 4, hp: 260, colors: [0xc0392b], weight: 0, body: 'fire', mount: { kind: 'water', rate: 3.2, rounds: 0 } },
  { name: 'Gun truck', len: 1.85, wid: 0.85, hgt: 0.55, max: 8.8, accel: 5.8, brake: 13, turn: 2.3, grip: 8, mass: 1.5, hp: 120, colors: [0x4b5320, 0x6e5a3a], weight: 0, body: 'guntruck', mount: { kind: 'gun', rate: 4.2, rounds: 200 } },
  { name: 'Tow truck', len: 2.2, wid: 0.95, hgt: 0.6, max: 7.6, accel: 4.4, brake: 12, turn: 1.9, grip: 8, mass: 2.8, hp: 190, colors: [0xd68910, 0x2e4053], weight: 0, body: 'tow' },
  { name: 'Forklift', len: 1.1, wid: 0.7, hgt: 0.6, max: 4.2, accel: 4, brake: 12, turn: 2.8, grip: 9, mass: 1.4, hp: 90, colors: [0xf39c12], weight: 0, body: 'forklift', open: true },
  { name: 'Golf cart', len: 1.1, wid: 0.6, hgt: 0.5, max: 5.2, accel: 4.4, brake: 12, turn: 2.8, grip: 8, mass: 0.5, hp: 50, colors: [0xf5f1e6, 0x9fe0c8], weight: 0, body: 'golfcart', open: true },
  { name: 'Police bike', len: 1.15, wid: 0.42, hgt: 0.45, max: 13.4, accel: 11, brake: 16, turn: 3.3, grip: 8.5, mass: 0.4, hp: 55, colors: [0x1b2631], weight: 0, bike: 1 },
  { name: 'Speedboat', len: 2.2, wid: 0.8, hgt: 0.4, max: 11.5, accel: 6.5, brake: 5, turn: 1.9, grip: 2.2, mass: 1.4, hp: 110, colors: [0xf5f1e6, 0xe74c3c, 0x2e86c1], weight: 0, body: 'boat', boat: true, open: true },
  { name: 'Dinghy', len: 1.3, wid: 0.6, hgt: 0.3, max: 6.5, accel: 5, brake: 5, turn: 2.6, grip: 2.6, mass: 0.5, hp: 60, colors: [0xf39c12, 0x7f8c8d], weight: 0, body: 'boat', boat: true, open: true },
  // ---- Kathmandu: a minibus with windows down its sides, a three-wheeler with a hood, a small white taxi,
  // a painted long-distance bus, a painted lorry and the same one loaded far too high, a cycle rickshaw, the jeep that goes up into the hills, the electric minibus on three wheels, and the taxi's small hatchback as a private car
  { name: 'Microbus', len: 1.95, wid: 0.88, hgt: 0.74, max: 8.4, accel: 5.0, brake: 12, turn: 2.2, grip: 8, mass: 1.8, hp: 150, colors: [0xf2efe6, 0xdfe6e9, 0x9fd8c0], weight: 0, body: 'microbus' },
  { name: 'Auto rickshaw', len: 1.4, wid: 0.66, hgt: 0.85, max: 5.8, accel: 4.6, brake: 12, turn: 2.3, grip: 7.5, mass: 0.7, hp: 70, colors: [0x1f8a4c], weight: 0, body: 'tempo' },
  { name: 'Town taxi', len: 1.4, wid: 0.72, hgt: 0.52, max: 8.8, accel: 6.8, brake: 14, turn: 2.8, grip: 9, mass: 0.9, hp: 90, colors: [0xf5f5f0], weight: 0, body: 'towntaxi' },
  { name: 'Painted bus', len: 3.2, wid: 1.0, hgt: 0.95, max: 7.0, accel: 3.3, brake: 10, turn: 1.5, grip: 8, mass: 4, hp: 250, colors: [0xc2401f, 0x1f7a8c, 0x2f7d4f], weight: 0, body: 'paintedbus' },
  { name: 'Painted truck', len: 2.7, wid: 1.0, hgt: 0.8, max: 7.0, accel: 3.6, brake: 10, turn: 1.6, grip: 8, mass: 3.6, hp: 230, colors: [0xd4261c, 0xe07a1f, 0x2467b5], weight: 0, body: 'paintedtruck' },
  { name: 'Overloaded truck', len: 2.7, wid: 1.0, hgt: 1.24, max: 5.4, accel: 2.4, brake: 8, turn: 1.4, grip: 7, mass: 5, hp: 250, colors: [0xe07a1f, 0xd4261c, 0x2467b5], weight: 0, body: 'paintedtruck' },
  { name: 'Cycle rickshaw', len: 1.4, wid: 0.6, hgt: 0.82, max: 4.6, accel: 3.4, brake: 10, turn: 2.6, grip: 8, mass: 0.35, hp: 45, colors: [0xc92a2a, 0xc92a2a, 0xd6457f, 0x2aa198], weight: 0, bike: 2, body: 'cyclerickshaw' },
  { name: 'Hill jeep', len: 1.8, wid: 0.84, hgt: 0.68, max: 9.0, accel: 7.2, brake: 14, turn: 2.4, grip: 9.5, mass: 1.7, hp: 170, colors: [0xf5f5f0, 0xf5f5f0, 0xb9bec2, 0x7a2a22], weight: 0, body: 'hilljeep' },
  { name: 'Safa Tempo', len: 1.66, wid: 0.74, hgt: 0.85, max: 5.4, accel: 4.2, brake: 12, turn: 2.1, grip: 7.5, mass: 1.1, hp: 100, colors: [0x1f8a4c], weight: 0, body: 'safatempo' },
  { name: 'Hatchback', len: 1.4, wid: 0.72, hgt: 0.52, max: 8.8, accel: 6.6, brake: 14, turn: 2.8, grip: 9, mass: 0.9, hp: 90, colors: [0xa8262b, 0xf5f5f0, 0x2b5c8a, 0xb9bec2, 0x2f6b4a, 0x3a3f45], weight: 0, body: 'hatchback' },
];
// (sizes are written above as they were drawn; in the game everything is SIZE of that: see sim/tuning.ts)
/** The sizes as written above, for the artwork, which is drawn at them. */
export const DRAWN = CARS.map(c => ({ L: c.len, W: c.wid, H: c.hgt }));
for (const c of CARS) { c.len *= SIZE; c.wid *= SIZE; c.hgt *= SIZE; }


export const CAR_SUV = 15, CAR_CONVERTIBLE = 16, CAR_LIMO = 18, CAR_SCOOTER = 19, CAR_TANKER = 21,
  CAR_SCHOOLBUS = 23, CAR_ICECREAM = 24, CAR_ARMOURED = 26, CAR_AMBULANCE = 27, CAR_FIRE = 28, CAR_TOW = 30, CAR_FORKLIFT = 31, CAR_POLICEBIKE = 33, CAR_MICROBUS = 36, CAR_TEMPO = 37, CAR_TOWNTAXI = 38,
  CAR_PAINTEDBUS = 39, CAR_LOADEDTRUCK = 41, CAR_CYCLERICKSHAW = 42, CAR_HILLJEEP = 43;

/** Helicopter flight: climb and sink rates (blocks/s), how quickly it takes them up, seconds for the rotor to reach speed, and rounds in the nose gun. */
export const HELI = { climb: 4.2, sink: 4.6, vacc: 14, spinUp: 1.4, spinDown: 3, rounds: 300, hardLanding: 4.6 };

export const CAR_COP = 9, CAR_SWAT = 10, CAR_TANK = 11, CAR_MOTO = 12, CAR_BICYCLE = 13;
