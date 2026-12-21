// Weapons and pickups: what each gun does, and the pickups that lie about the city.

export enum Wp { Pistol, SMG, Shotgun, Rocket, Flame, Molotov, Grenade, Electro }

export const WP_COUNT = 8;

export interface WDef {
  name: string; cd: number; dmg: number; speed: number; life: number; spread: number;
  pellets: number; pickup: number; max: number; range: number; noise: number;
  /** Rounds in a magazine (0: the weapon has none and never reloads), seconds to reload, and how much each shot loosens the aim (see fireChar). */
  mag: number; reload: number; bloom: number;
}

export const WDEF: WDef[] = [
  { name: 'Pistol', cd: 0.3, dmg: 20, speed: 24, life: 0.42, spread: 0.02, pellets: 1, pickup: 0, max: 0, range: 9, noise: 7, mag: 12, reload: 0.9, bloom: 0.22 },
  { name: 'SMG', cd: 0.085, dmg: 9, speed: 24, life: 0.4, spread: 0.07, pellets: 1, pickup: 90, max: 300, range: 8.5, noise: 8, mag: 30, reload: 1.3, bloom: 0.09 },
  { name: 'Shotgun', cd: 0.85, dmg: 14, speed: 22, life: 0.22, spread: 0.24, pellets: 6, pickup: 12, max: 48, range: 4.5, noise: 9, mag: 6, reload: 1.5, bloom: 0.0 },
  { name: 'Rocket', cd: 1.0, dmg: 130, speed: 13, life: 1.3, spread: 0, pellets: 1, pickup: 5, max: 15, range: 14, noise: 10, mag: 0, reload: 0, bloom: 0 },
  { name: 'Flamer', cd: 0.033, dmg: 4, speed: 7.5, life: 0.52, spread: 0.16, pellets: 1, pickup: 200, max: 400, range: 3.5, noise: 5, mag: 0, reload: 0, bloom: 0 },
  { name: 'Molotov', cd: 0.8, dmg: 0, speed: 7, life: 3, spread: 0, pellets: 1, pickup: 5, max: 15, range: 6, noise: 4, mag: 0, reload: 0, bloom: 0 },
  { name: 'Grenade', cd: 0.8, dmg: 120, speed: 7, life: 1.5, spread: 0, pellets: 1, pickup: 5, max: 15, range: 6, noise: 4, mag: 0, reload: 0, bloom: 0 },
  { name: 'Electro', cd: 0, dmg: 85, speed: 0, life: 0, spread: 0, pellets: 1, pickup: 150, max: 300, range: 4.2, noise: 5, mag: 0, reload: 0, bloom: 0 },
];

export enum PT { Health = 10, Armor, Invuln, Invis, Double, CarMG = 20, CarMines, CarOil }

export function ptName(t: number): string {
  if (t < WP_COUNT) return WDEF[t].name;
  return ({ 10: 'Health', 11: 'Armor', 12: 'Invulnerable', 13: 'Invisible', 14: 'Double Damage', 20: 'Car Guns', 21: 'Car Mines', 22: 'Oil Slicks' } as Record<number, string>)[t] ?? '?';
}
