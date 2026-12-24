// The people of the city: each kind, who is found where, and who belongs to each place (docs/archive/CITY_LIFE.md part 1).
import { DistrictClass } from './districts';

/** What somebody does when a shot is fired or somebody is hit near them. See docs/archive/CITY_LIFE.md part 1.1. */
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
  bazaar: [[0, 40], [7, 18], [5, 14], [12, 10], [6, 8], [1, 4], [15, 4], [2, 2]],
  tourist: [[2, 34], [0, 26], [7, 14], [12, 10], [6, 6], [15, 4], [13, 4], [4, 2]],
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
  // the walk round a stupa: people going round it clockwise, as is done
  kora: [[0, 5, 'c'], [2, 2, 'c'], [5, 2, 'c']],
};
