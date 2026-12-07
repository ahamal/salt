// Shared constants, tuning tables and entity types for the simulation.
import type { P3 } from './nav';

/** Movement tuning (blocks, seconds). */
export const MOVE = {
  run: 3.2, sprint: 4.5, sprintSecs: 5, refillSecs: 3.5, refillDelay: 0.8, windedUntil: 0.25,
  jumpVz: 4.9, sprintJumpVz: 5.0, sprintJumpSpeed: 4.8,
  // Falls: nothing below fallSafe blocks; then fallBase damage plus fallPer for each block more; fatal past fallFatal.
  fallSafe: 2.2, fallBase: 8, fallPer: 22, fallFatal: 6, fallStun: 0.25,
  rollSecs: 0.35, rollDist: 3, rollImmune: 0.2, rollCooldown: 1.2, rollCost: 0.2,
};

/** Seconds an arrested player is held on the ground before being taken away. */
export const ARREST_T = 3.2;

export const TICK = 60;
export const DT = 1 / TICK;

// ---- weapons ------------------------------------------------------------------
export enum Wp { Pistol, SMG, Shotgun, Rocket, Flame, Molotov, Grenade, Electro }
export const WP_COUNT = 8;
export interface WDef {
  name: string; cd: number; dmg: number; speed: number; life: number; spread: number;
  pellets: number; pickup: number; max: number; range: number; noise: number;
}
export const WDEF: WDef[] = [
  { name: 'Pistol', cd: 0.3, dmg: 20, speed: 24, life: 0.42, spread: 0.02, pellets: 1, pickup: 0, max: 0, range: 9, noise: 7 },
  { name: 'SMG', cd: 0.085, dmg: 9, speed: 24, life: 0.4, spread: 0.07, pellets: 1, pickup: 90, max: 300, range: 8.5, noise: 8 },
  { name: 'Shotgun', cd: 0.85, dmg: 14, speed: 22, life: 0.22, spread: 0.24, pellets: 6, pickup: 12, max: 48, range: 4.5, noise: 9 },
  { name: 'Rocket', cd: 1.0, dmg: 130, speed: 13, life: 1.3, spread: 0, pellets: 1, pickup: 5, max: 15, range: 14, noise: 10 },
  { name: 'Flamer', cd: 0.033, dmg: 4, speed: 7.5, life: 0.45, spread: 0.16, pellets: 1, pickup: 200, max: 400, range: 3, noise: 5 },
  { name: 'Molotov', cd: 0.8, dmg: 0, speed: 7, life: 3, spread: 0, pellets: 1, pickup: 5, max: 15, range: 6, noise: 4 },
  { name: 'Grenade', cd: 0.8, dmg: 120, speed: 7, life: 1.5, spread: 0, pellets: 1, pickup: 5, max: 15, range: 6, noise: 4 },
  { name: 'Electro', cd: 0, dmg: 85, speed: 0, life: 0, spread: 0, pellets: 1, pickup: 150, max: 300, range: 4.2, noise: 5 },
];

// ---- pickups --------------------------------------------------------------------
export enum PT { Health = 10, Armor, Invuln, Invis, Double, CarMG = 20, CarMines, CarOil }
export function ptName(t: number): string {
  if (t < WP_COUNT) return WDEF[t].name;
  return ({ 10: 'Health', 11: 'Armor', 12: 'Invulnerable', 13: 'Invisible', 14: 'Double Damage', 20: 'Car Guns', 21: 'Car Mines', 22: 'Oil Slicks' } as Record<number, string>)[t] ?? '?';
}

// ---- vehicles ---------------------------------------------------------------------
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
  body?: 'suv' | 'convertible' | 'lowrider' | 'limo' | 'boxtruck' | 'tanker' | 'garbage' | 'schoolbus' | 'icecream' | 'news' | 'armoured' | 'ambulance' | 'fire' | 'guntruck' | 'tow' | 'forklift' | 'golfcart' | 'boat';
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
  // ---- city life (docs/CITY_LIFE.md part 2). Their traffic weights are per district, in DISTRICT_TRAFFIC.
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
];
/**
 * What kind of place each district is, by name, on every map. People and traffic are drawn
 * from the mix for the kind, so a street in Brickell and a street in Little Havana fill with
 * different cars and different people. See docs/CITY_LIFE.md parts 1.2 and 2.3.
 */
export type DistrictClass = 'centre' | 'beach' | 'old' | 'industrial' | 'suburb' | 'rich' | 'park' | 'airport';
export const DISTRICT_CLASS: Record<string, DistrictClass> = {
  // Miami
  'Downtown': 'centre', 'Brickell': 'centre', 'Park West': 'centre',
  'South Beach': 'beach', 'Mid-Beach': 'beach', 'South of Fifth': 'beach',
  'Little Havana': 'old', 'Wynwood': 'industrial', 'Allapattah': 'industrial', 'PortMiami': 'industrial',
  'The Roads': 'suburb', 'Coconut Grove': 'suburb',
  'Venetian Islands': 'rich', 'Star Island': 'rich', 'Fisher Island': 'rich', 'Key Biscayne': 'rich', 'Brickell Key': 'rich',
  'Virginia Key': 'park', 'Watson Island': 'park', 'Airport': 'airport',
  // Saltmarsh
  'Glass Row': 'centre', 'Boardwalk': 'beach', 'Old Town': 'old', 'Market Quarter': 'old', 'Docklands': 'industrial',
  'The Heights': 'suburb', 'The Commons': 'park', 'Gull Island': 'industrial',
};
// ---- people ----------------------------------------------------------------------
/** What somebody does when a shot is fired or somebody is hit near them. See docs/CITY_LIFE.md part 1.1. */
export type Temper = 'flee' | 'cower' | 'gawk' | 'report' | 'fight' | 'guard' | 'help';
export interface PersonDef {
  name: string;
  /** Shirt colours to draw from, and the colour of their legs. */
  shirts: number[]; legs: number;
  hat: '' | 'cap' | 'hard' | 'sun' | 'helmet' | 'officer' | 'band'; hatCol: number;
  item: '' | 'case' | 'pack' | 'camera' | 'tools' | 'board' | 'bag' | 'clip';
  /** Walking pace against an ordinary pedestrian's. */
  pace: number;
  temper: Temper;
  /** walk about, jog, stand at a post, or sit at one. */
  habit: 'walk' | 'jog' | 'stand' | 'sit';
  armed?: boolean; hp?: number;
  /** Goes about in twos. */
  pair?: boolean;
}
const ANY = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xecf0f1, 0x34495e, 0xe67e22, 0x1abc9c, 0x7f8c8d];
export const PEOPLE: PersonDef[] = [
  { name: 'Local', shirts: ANY, legs: 0x39424e, hat: '', hatCol: 0, item: '', pace: 1, temper: 'flee', habit: 'walk' },
  { name: 'Office worker', shirts: [0x2c3e50, 0x34495e, 0x1c2833, 0x566573], legs: 0x1c2833, hat: '', hatCol: 0, item: 'case', pace: 1.25, temper: 'report', habit: 'walk' },
  { name: 'Tourist', shirts: [0xff6b9d, 0xffd23f, 0x4ecdc4, 0xff9f1c, 0xa29bfe], legs: 0xe8d4b0, hat: 'sun', hatCol: 0xf5e6a3, item: 'camera', pace: 0.75, temper: 'gawk', habit: 'walk', pair: true },
  { name: 'Beachgoer', shirts: [0xff7675, 0x74b9ff, 0xffeaa7, 0x55efc4, 0xfd79a8], legs: 0xe8b796, hat: '', hatCol: 0, item: 'board', pace: 0.8, temper: 'cower', habit: 'sit' },
  { name: 'Jogger', shirts: [0xf5f1e6, 0xff7675, 0x55efc4, 0xffeaa7], legs: 0x2d3436, hat: 'band', hatCol: 0xd63031, item: '', pace: 2.5, temper: 'flee', habit: 'jog' },
  { name: 'Old-timer', shirts: [0xf5f1e6, 0xdfe6e9, 0xfab1a0, 0xc8d6e5], legs: 0x7f6a55, hat: 'sun', hatCol: 0xd9c9a3, item: '', pace: 0.6, temper: 'cower', habit: 'sit' },
  { name: 'Student', shirts: [0x6c5ce7, 0x00b894, 0xe17055, 0x0984e3, 0xfdcb6e], legs: 0x2d3e50, hat: '', hatCol: 0, item: 'pack', pace: 1.05, temper: 'flee', habit: 'walk' },
  { name: 'Shopper', shirts: ANY, legs: 0x4a4a4a, hat: '', hatCol: 0, item: 'bag', pace: 0.9, temper: 'flee', habit: 'walk' },
  { name: 'Dock worker', shirts: [0xf39c12, 0xf1c40f], legs: 0x2b3a4a, hat: 'hard', hatCol: 0xf1c40f, item: '', pace: 1, temper: 'flee', habit: 'walk' },
  { name: 'Builder', shirts: [0xf39c12, 0xe67e22], legs: 0x3b3b3b, hat: 'hard', hatCol: 0xecf0f1, item: 'tools', pace: 0.9, temper: 'flee', habit: 'stand' },
  { name: 'Mechanic', shirts: [0x2e4053, 0x34495e], legs: 0x2e4053, hat: 'cap', hatCol: 0xc0392b, item: 'tools', pace: 0.9, temper: 'flee', habit: 'stand' },
  { name: 'Air crew', shirts: [0x1b2631], legs: 0x1b2631, hat: 'officer', hatCol: 0x1b2631, item: 'case', pace: 1.2, temper: 'report', habit: 'walk' },
  { name: 'Street vendor', shirts: [0xf5f1e6], legs: 0x5d4037, hat: 'cap', hatCol: 0xf5f1e6, item: '', pace: 0.8, temper: 'cower', habit: 'stand' },
  { name: 'Skater', shirts: [0xe84393, 0x00cec9, 0xfdcb6e, 0x6c5ce7], legs: 0x2d3436, hat: 'helmet', hatCol: 0x2d3436, item: '', pace: 2.1, temper: 'flee', habit: 'jog' },
  { name: 'Islander', shirts: [0xf5f1e6, 0xf2a7b8, 0x9fe0c8, 0xa5d4f0], legs: 0xf5f1e6, hat: 'sun', hatCol: 0xf5f1e6, item: '', pace: 0.8, temper: 'report', habit: 'walk' },
  { name: 'Tough', shirts: [0x111111, 0x7b241c, 0x1b4f72, 0x145a32], legs: 0x1c1c1c, hat: 'band', hatCol: 0xc0392b, item: '', pace: 1, temper: 'fight', habit: 'walk', armed: true, hp: 70, pair: true },
  { name: 'Security guard', shirts: [0x7f8c8d], legs: 0x2c3e50, hat: 'cap', hatCol: 0x2c3e50, item: '', pace: 1, temper: 'guard', habit: 'stand', armed: true, hp: 80 },
  { name: 'Beat officer', shirts: [0x1f4fd8], legs: 0x141a24, hat: 'officer', hatCol: 0x16306e, item: '', pace: 1, temper: 'guard', habit: 'walk', armed: true, hp: 100 },
  { name: 'Doctor', shirts: [0xf5f1e6, 0x9fe0c8], legs: 0xf5f1e6, hat: '', hatCol: 0, item: 'clip', pace: 1.1, temper: 'help', habit: 'stand' },
  { name: 'Paramedic', shirts: [0x27ae60], legs: 0x1e5631, hat: '', hatCol: 0, item: 'bag', pace: 2.6, temper: 'help', habit: 'walk' },
  { name: 'Firefighter', shirts: [0xf1c40f], legs: 0x1c1c1c, hat: 'helmet', hatCol: 0xc0392b, item: '', pace: 2.4, temper: 'help', habit: 'stand' },
  { name: 'Priest', shirts: [0x111111], legs: 0x111111, hat: '', hatCol: 0, item: '', pace: 0.7, temper: 'cower', habit: 'stand' },
  { name: 'Lifeguard', shirts: [0xe8b796], legs: 0xd22b2b, hat: 'cap', hatCol: 0xd22b2b, item: '', pace: 1.2, temper: 'help', habit: 'stand' },
];
export const ROLE = { local: 0, office: 1, tourist: 2, beach: 3, jogger: 4, old: 5, student: 6, shopper: 7, docker: 8, builder: 9, mechanic: 10, crew: 11, vendor: 12,
  skater: 13, islander: 14, tough: 15, guard: 16, beat: 17, medic: 18, paramedic: 19, fire: 20, priest: 21, lifeguard: 22 };
/** Who is on the street, by kind of district: [kind of person, weight]. */
export const PEOPLE_MIX: Record<DistrictClass, [number, number][]> = {
  centre: [[0, 30], [1, 38], [2, 8], [7, 8], [6, 5], [4, 4], [15, 2]],
  beach: [[0, 22], [2, 30], [3, 16], [4, 10], [13, 6], [7, 8], [12, 3], [14, 4]],
  old: [[0, 46], [5, 18], [7, 10], [12, 4], [6, 6], [15, 8], [2, 5]],
  industrial: [[0, 30], [8, 34], [15, 16], [10, 8], [6, 6], [13, 4]],
  suburb: [[0, 44], [4, 12], [6, 12], [7, 12], [5, 8], [14, 6], [1, 6]],
  rich: [[14, 50], [4, 14], [2, 10], [0, 14], [1, 10]],
  park: [[0, 24], [4, 24], [2, 20], [13, 12], [3, 8], [6, 8]],
  airport: [[11, 40], [2, 22], [1, 18], [0, 14], [8, 6]],
};
/**
 * Who stands at each kind of place: [kind of person, how many, where]. Where is the place's
 * guard post ('g'), its people's spot ('p'), its door ('r'), or anywhere inside it ('c').
 */
export const STAFF: Record<string, [number, number, 'g' | 'p' | 'r' | 'c'][]> = {
  police: [[17, 2, 'r']], hospital: [[18, 2, 'r']], fire: [[20, 1, 'r']],
  school: [[6, 3, 'p']], university: [[6, 5, 'p']],
  bank: [[16, 1, 'g'], [1, 1, 'g']], court: [[16, 1, 'g'], [1, 2, 'g']], museum: [[16, 1, 'g'], [2, 2, 'g']], dealer: [[16, 1, 'g']], mall: [[16, 1, 'g'], [7, 3, 'g']],
  gas: [[10, 1, 'p']], bodyshop: [[10, 1, 'p']], depot: [[10, 1, 'p']], site: [[9, 2, 'p']], church: [[21, 1, 'p']],
  beachbar: [[12, 1, 'p'], [3, 2, 'p']], skate: [[13, 2, 'p']], golf: [[14, 2, 'p']],
  beach: [[3, 9, 'c'], [22, 1, 'c']], tables: [[5, 4, 'c']],
};

/** Traffic by kind of district: [vehicle type, weight]. Type numbers are positions in CARS. */
export const TRAFFIC: Record<DistrictClass, [number, number][]> = {
  centre: [[0, 12], [1, 22], [2, 16], [3, 5], [15, 12], [18, 3], [7, 5], [6, 5], [25, 2], [12, 4], [20, 4], [26, 1]],
  beach: [[0, 14], [1, 10], [2, 8], [3, 8], [16, 14], [4, 6], [19, 10], [13, 8], [12, 6], [24, 3], [15, 6], [18, 2], [7, 3]],
  old: [[0, 20], [1, 18], [17, 12], [4, 6], [5, 10], [6, 8], [2, 6], [13, 6], [19, 4], [7, 4], [22, 2], [12, 4]],
  industrial: [[5, 16], [6, 14], [8, 12], [20, 12], [21, 4], [0, 10], [1, 10], [17, 5], [12, 5], [22, 3], [30, 3]],
  suburb: [[0, 16], [1, 22], [15, 14], [5, 8], [13, 8], [6, 5], [22, 3], [23, 2], [2, 4], [24, 2], [12, 3], [19, 4]],
  rich: [[15, 20], [3, 12], [16, 14], [18, 8], [1, 10], [32, 6], [13, 6], [4, 6]],
  park: [[0, 14], [1, 14], [13, 14], [15, 8], [24, 5], [5, 8], [19, 6], [12, 5]],
  airport: [[2, 20], [1, 14], [6, 12], [7, 8], [18, 5], [15, 10], [20, 8], [0, 8]],
};
/** What is found parked at the kerb and in car parks, by kind of district (no lorries: they would not fit a bay). */
export const PARKED: Record<DistrictClass, [number, number][]> = {
  centre: [[0, 14], [1, 24], [15, 14], [3, 6], [4, 4], [18, 2], [12, 4], [19, 4]],
  beach: [[0, 12], [1, 10], [16, 16], [3, 10], [4, 8], [19, 12], [13, 8], [12, 6], [15, 6]],
  old: [[0, 22], [1, 18], [17, 14], [5, 10], [4, 6], [13, 8], [19, 5], [12, 4], [6, 5]],
  industrial: [[5, 22], [6, 18], [0, 14], [1, 12], [17, 6], [12, 6], [13, 4], [31, 4]],
  suburb: [[0, 16], [1, 24], [15, 16], [5, 8], [13, 10], [19, 5], [4, 4], [12, 3]],
  rich: [[15, 22], [3, 16], [16, 16], [18, 6], [4, 6], [32, 8], [1, 8]],
  park: [[0, 16], [1, 16], [13, 16], [15, 8], [19, 6], [5, 8]],
  airport: [[1, 20], [0, 14], [15, 12], [6, 10], [2, 10]],
};
/** Draw one type from a mix, given a random number in 0..1. */
export function pickMix(mix: [number, number][], r: number): number {
  let sum = 0; for (const m of mix) sum += m[1];
  let t = r * sum; for (const m of mix) { t -= m[1]; if (t <= 0) return m[0]; }
  return mix[0][0];
}
export const CAR_SUV = 15, CAR_CONVERTIBLE = 16, CAR_LOWRIDER = 17, CAR_LIMO = 18, CAR_SCOOTER = 19, CAR_BOXTRUCK = 20, CAR_TANKER = 21, CAR_GARBAGE = 22,
  CAR_SCHOOLBUS = 23, CAR_ICECREAM = 24, CAR_NEWS = 25, CAR_ARMOURED = 26, CAR_AMBULANCE = 27, CAR_FIRE = 28, CAR_GUNTRUCK = 29, CAR_TOW = 30, CAR_FORKLIFT = 31,
  CAR_GOLFCART = 32, CAR_POLICEBIKE = 33, CAR_SPEEDBOAT = 34, CAR_DINGHY = 35;
/** Helicopter flight: climb and sink rates (blocks/s), how quickly it takes them up, seconds for the rotor to reach speed, and rounds in the nose gun. */
export const HELI = { climb: 4.2, sink: 4.6, vacc: 14, spinUp: 1.4, spinDown: 3, rounds: 300, hardLanding: 4.6 };
export const CAR_COP = 9, CAR_SWAT = 10, CAR_TANK = 11, CAR_MOTO = 12, CAR_BICYCLE = 13, CAR_HELI = 14;

// ---- inputs & entities ----------------------------------------------------------------
export interface Input {
  mx: number; my: number; face: number | null;
  fire: boolean; jump: boolean; enter: boolean; wnext: number; special: boolean;
  throttle: number; steer: number; handbrake: boolean; horn: boolean;
  /** Hold to sprint on foot (uses stamina); tap roll to dodge, vault a rail, or put out fire. */
  sprint: boolean; roll: boolean;
  /**
   * The character or car the player's cursor is on (picked on screen by the client), or -1
   * for nobody. -2 means the control scheme has no cursor, and the game picks whoever is ahead.
   */
  aimId: number; aimCar: boolean;
  /** While locked: a flick of the aim in this world direction moves the lock to the next target that way. */
  lockDir: number | null;
  /**
   * Aim up or down: the height to shoot at and how far off it is along the ground, or null
   * to shoot level. Bots and police set it to fire on something above or below them (a
   * helicopter, mostly). Players get the same from locking on.
   */
  tz: number | null; td: number;
}
export function emptyInput(): Input {
  return { mx: 0, my: 0, face: null, fire: false, jump: false, enter: false, wnext: 0, special: false, throttle: 0, steer: 0, handbrake: false, horn: false, sprint: false, roll: false, aimId: -2, aimCar: false, lockDir: null, tz: null, td: 0 };
}

export const KIND_PLAYER = 0, KIND_PED = 1, KIND_COP = 2;

export interface Char {
  id: number; kind: number; player: number;
  x: number; y: number; z: number; px: number; py: number; pz: number; h: number;
  vx: number; vy: number; vz: number; grounded: boolean; fallFrom: number;
  hp: number; armor: number; dead: boolean; deadT: number; car: number;
  ammo: number[]; wp: number; cd: number; speed: number;
  /** Soft lock: id of the locked character or car (-1 none), the aim angle when it was taken, and timers. */
  lockId: number; lockCar: boolean; lockLost: number; lockIdle: number; pFire: boolean;
  /** The target that pressing fire would lock on to right now (-1 none), for the preview bracket. */
  candId: number; candCar: boolean;
  /** The car whose roof the character is standing on (-1 none); it carries them along. */
  onCar: number;
  /** Which way round an obstacle the character is sliding (+1, -1, or 0 for undecided), and for how much longer that choice holds. */
  slide: number; slideT: number;
  /** Where the locked target last was, so the lock can pass to whoever is beside them when they die. */
  lockX: number; lockY: number;
  burnT: number; burnBy: number; invulnT: number; invisT: number; ddT: number; stunT: number; hitCd: number;
  lastBy: number; lastByT: number; drownT: number;
  input: Input; pEnter: boolean; pJump: boolean; pNext: number; pSpecial: boolean;
  color: number; walk: number; swat: boolean;
  /** 1 climbing a ladder, -1 climbing down, 0 not on one. */
  climb: number;
  /** Stamina 0..1, whether it ran out (must recover to 25%), and the pause before it refills. */
  stamina: number; winded: boolean; stamDelay: number; sprinting: boolean;
  /** Time left in a roll, its cooldown, and its direction. */
  rollT: number; rollCd: number; rollA: number; pRoll: boolean;
  /**
   * Getting into or out of a car, step by step: 0 not doing either, 1 walking to the door,
   * 2 opening it, 3 dragging the driver out, 4 climbing in, 5 (already aboard) getting out.
   * doorT times the current step, doorCar is the car and doorSide which side's door (+1 the
   * driver's, -1 the other, 0 when neither can be reached and the character gets in where they stand).
   */
  door: number; doorT: number; doorCar: number; doorSide: number;
  /**
   * Under arrest: seconds left face down on the ground with an officer (arrestBy) standing
   * over them at pistol point. 0 when not arrested. When it runs out the player is taken
   * away (a death with no killer). If the officer holding them is killed first, they are free.
   */
  arrestT: number; arrestBy: number;
  ai: any;
}

export interface Drive {
  mode: 'lane' | 'turn' | 'free';
  /** Lane segment being followed (-1 unknown), connector being driven (-1 none), and the next connector chosen. */
  seg: number; conn: number; ci: number; next: number;
  wp: { x: number; y: number }[]; wpi: number;
  stuckT: number; revT: number; revSteer: number; blockT: number; creepT: number; panicT: number; turnT: number; fails: number;
  /** Seconds left stopped after hitting somebody. */
  haltT: number;
  /** Driving distance from every junction to the goal junction, or null when wandering. */
  route: Float32Array | null; routeJ: number;
}

/** An ambulance or fire engine on a call: where to, who is out of it, and how long it has been at this step. */
export interface SvcState { kind: 'amb' | 'fire'; state: 'drive' | 'stop' | 'work'; tx: number; ty: number; crew: number; out: number[]; t: number; idle: number }
export interface CopState { target: number; state: 'drive' | 'stop' | 'wait' | 'idle'; crew: number; out: number[]; t: number }

export interface Car {
  id: number; type: number; color: number;
  x: number; y: number; z: number; h: number; px: number; py: number; pz: number; ph: number;
  vx: number; vy: number; vz: number; grounded: boolean;
  /**
   * How the body is turned over: pitch is nose up (+) or down, roll is tipped towards its
   * left side (+) or right, both in radians with their rates of turn. They only run free in
   * the air; on its wheels a car settles level (pitch follows the slope).
   */
  pitch: number; roll: number; pitchV: number; rollV: number;
  /** 0 on its wheels; 1 lying on its roof after rolling over, 2 after going end over end. overT is how long it has lain there. */
  over: number; overT: number;
  /** Seconds in the air this flight. */
  airT: number;
  /** An ambulance that has already given its one dose of healing. */
  used: boolean;
  /** A helicopter's rotor: 0 stopped, 1 at flying speed. */
  rotor: number;
  hp: number; driver: number; npc: boolean; drive: Drive | null; cop: CopState | null; svc: SvcState | null;
  /** All of it is over water. A boat rides there; anything else sinks. */
  wet: boolean;
  thr: number; steer: number; hb: boolean;
  /** Spin: how fast the car is being turned by a collision, radians a second. Tyres scrub it off. */
  w: number;
  /** Tank only: the way the turret points, as a world angle; it follows the driver's aim. */
  turret: number;
  fireT: number; sinkT: number; dead: boolean; deadT: number; lastBy: number; lastByT: number;
  /** True when the blow that finished the car was a collision rather than a weapon. */
  rammed: boolean;
  mg: number; mines: number; oil: number; cwp: number; cd: number; slipT: number;
  /** Somebody is at the door getting in: the car is held still while this is above zero. */
  holdT: number;
  /** Ticks since the car was last pressed against something solid; while above zero the wheel can turn it on the spot. */
  jam: number;
  /** A door standing open: which side, how far (0..1), and how much longer somebody is holding it. */
  doorSide: number; door: number; doorT: number;
  spot: number; idleT: number; sleeping: boolean; siren: boolean; horn: number; skid: number;
}

export interface Proj {
  k: number; x: number; y: number; z: number; px: number; py: number; pz: number;
  vx: number; vy: number; vz: number; life: number;
  by: number; src: number; srcCar: number; dmg: number; hit: number[] | null; rest: boolean;
}
export const PK_BULLET = 0, PK_ROCKET = 1, PK_FLAME = 2, PK_GRENADE = 3, PK_MOLOTOV = 4, PK_SHELL = 5, /** a fire engine's jet: knocks down, puts out, does no damage */ PK_WATER = 6;

export interface FirePatch { x: number; y: number; z: number; r: number; life: number; by: number }
export interface Mine { x: number; y: number; z: number; by: number; arm: number; srcCar: number }
export interface Oil { x: number; y: number; z: number; life: number }

export interface Pickup {
  id: number; x: number; y: number; z: number; type: number; active: boolean; at: number;
  temp: boolean; amount: number;
}

export interface Player {
  idx: number; name: string; color: number; bot: boolean; char: number;
  frags: number; points: number; tagT: number; kills: number; deaths: number;
  heat: number; wanted: number;
  /** Pursuing police cars wrecked towards shedding the current star; probation seconds left on the last shed star, and the heat it was shed at. */
  wrecks: number; probT: number; probHeat: number;
  respawnT: number; streak: number; streakT: number;
  /** Where and how they last died (for coming back at a hospital or a police station), and seconds until a body shop will serve them again. */
  dx: number; dy: number; dcause: string; sprayT: number;
  brain: any;
}

// ---- props ---------------------------------------------------------------------------
export enum PropT { Lamp, Sign, Bin, Bench, Hydrant, Planter, Bollard, Crate, Barrel, FuelBarrel, Dumpster, Cone }
export const PC_SOLID = 0, PC_BREAK = 1, PC_PUSH = 2, PC_VOLATILE = 3;
export interface PropDef {
  name: string; cls: number;
  /** Collision radius, height, and box size for drawing (length, height, width). */
  r: number; box: [number, number, number]; color: number;
  /** Car speed needed to break it, the fraction of speed the car loses, and damage to the car. */
  breakAt: number; slow: number; dmg: number;
  /** Mass relative to a compact car, for pushables. */
  mass: number;
}
export const PROPS: PropDef[] = [
  { name: 'Lamp post', cls: PC_BREAK, r: 0.1, box: [0.1, 2.2, 0.1], color: 0x3a3f45, breakAt: 3, slow: 0.12, dmg: 5, mass: 0 },
  { name: 'Sign', cls: PC_BREAK, r: 0.08, box: [0.08, 1.4, 0.08], color: 0x8d99a6, breakAt: 2, slow: 0.05, dmg: 2, mass: 0 },
  { name: 'Bin', cls: PC_BREAK, r: 0.2, box: [0.36, 0.5, 0.36], color: 0x2e5a3a, breakAt: 2, slow: 0.06, dmg: 2, mass: 0 },
  { name: 'Bench', cls: PC_BREAK, r: 0.3, box: [0.9, 0.35, 0.35], color: 0x7a5a36, breakAt: 2.5, slow: 0.08, dmg: 3, mass: 0 },
  { name: 'Hydrant', cls: PC_BREAK, r: 0.14, box: [0.22, 0.5, 0.22], color: 0xc0392b, breakAt: 3, slow: 0.1, dmg: 4, mass: 0 },
  { name: 'Planter', cls: PC_SOLID, r: 0.3, box: [0.58, 0.5, 0.58], color: 0x8f9296, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Bollard', cls: PC_SOLID, r: 0.14, box: [0.22, 0.6, 0.22], color: 0xd9a514, breakAt: 0, slow: 0, dmg: 0, mass: 0 },
  { name: 'Crate', cls: PC_PUSH, r: 0.32, box: [0.6, 0.6, 0.6], color: 0x9b7a4c, breakAt: 6, slow: 0.1, dmg: 3, mass: 0.25 },
  { name: 'Barrel', cls: PC_PUSH, r: 0.24, box: [0.45, 0.7, 0.45], color: 0x55606a, breakAt: 0, slow: 0, dmg: 0, mass: 0.2 },
  { name: 'Fuel barrel', cls: PC_VOLATILE, r: 0.24, box: [0.45, 0.7, 0.45], color: 0xd4421e, breakAt: 5, slow: 0, dmg: 0, mass: 0.2 },
  { name: 'Dumpster', cls: PC_PUSH, r: 0.5, box: [1.5, 0.8, 0.8], color: 0x2f6f4f, breakAt: 0, slow: 0, dmg: 0, mass: 1.6 },
  { name: 'Cone', cls: PC_PUSH, r: 0.14, box: [0.25, 0.4, 0.25], color: 0xff7a1a, breakAt: 0, slow: 0, dmg: 0, mass: 0.03 },
];
/** A prop as placed in a map. */
export interface PropPlace { type: number; x: number; y: number; z: number; h: number }
/** A prop in play: st 0 intact, 1 broken, 2 gone. */
export interface Prop extends PropPlace { id: number; st: number; vx: number; vy: number; /** upward speed while thrown through the air */ vz: number; hx: number; hy: number; t: number; fuse: number; by: number; cell: number; moved: boolean }

export type Mode = 'dm' | 'points' | 'tag';
export interface MatchCfg {
  mode: Mode; fragLimit: number; pointLimit: number; tagLimit: number; timeLimit: number;
  bots: number; copCap: number; difficulty: number; seed: number; playerName: string; human: boolean; aimAssist: number;
  /** How far the human can see along the ground; traffic and pedestrians appear beyond it. */
  viewRange: number;
  /** Ease a human driver's car onto its lane when they are not steering. */
  steerAssist: boolean;
  /** Lock-on: pressing fire snaps to the enemy beside the reticle and holds it while fire stays pressed. */
  autoTarget: boolean;
}
export function defaultCfg(): MatchCfg {
  return { mode: 'dm', fragLimit: 10, pointLimit: 30000, tagLimit: 90, timeLimit: 600, bots: 5, copCap: 2, difficulty: 1, seed: 1234, playerName: 'You', human: true, aimAssist: 0.16, viewRange: 19, steerAssist: true, autoTarget: true };
}

export type Ev =
  | { t: 'shot'; x: number; y: number; z: number; wp: number; h: number }
  | { t: 'boom'; x: number; y: number; z: number; r: number }
  | { t: 'kill'; killer: number; victim: number; cause: string }
  | { t: 'msg'; text: string; player: number }
  | { t: 'wreck'; x: number; y: number; z: number; player: number }
  | { t: 'pickup'; x: number; y: number; z: number; pt: number; player: number }
  | { t: 'arc'; pts: number[] }
  | { t: 'hit'; x: number; y: number; z: number; kind: number; by: number }
  | { t: 'crash'; x: number; y: number; z: number; v: number }
  | { t: 'splash'; x: number; y: number; z: number }
  | { t: 'blood'; x: number; y: number; z: number }
  | { t: 'revive'; x: number; y: number; z: number }
  | { t: 'horn'; x: number; y: number; z: number }
  | { t: 'door'; x: number; y: number; z: number }
  /** A glass block (kind 0) or a thin edge (kind 1) was broken. */
  | { t: 'break'; kind: number; x: number; y: number; l: number; d: number }
  /** A prop changed state (0 intact again, 1 broken, 2 gone). */
  | { t: 'prop'; id: number; st: number; x: number; y: number; z: number }
  | { t: 'over'; winner: number };

export type { P3 };
