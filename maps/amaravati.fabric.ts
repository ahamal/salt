// What lies between the great places in the newer and the southern quarters: the REAL houses and lanes of the accurate areas, at their own size, each patch laid so that something in it falls on its own spot in the city. The city's roads, its
// places and its rivers go first; no house stands in one of them. (The old town is made from its real streets in amaravati.ts, and Thamel and Ason are places of their own.) Written 2 January 2027, in place of rows of made-up houses.
import type { P } from '../src/map/outline';

export interface Fabric { area: string; /** What spot of the area (its own blocks) lies where in the city. */ from: P; at: P; /** Which part of the city it may fill, in the city's blocks. */ box: [number, number, number, number]; /** Which of the thirteen plots. */ plots: string[] }
export const FABRIC: Fabric[] = [
  { area: 'boudha', from: [0, 0], at: [354, -190], box: [290, -249, 416, -130], plots: ['6'] }, { area: 'chabahil', from: [2, 0], at: [264, -174], box: [246, -262, 312, -101], plots: ['6'] },
  { area: 'swayambhu', from: [0, 0], at: [-322.5, -113], box: [-390, -209, -200, -34], plots: ['7'] }, { area: 'museum', from: [-4, 0], at: [-296, -22], box: [-360, -80, -201, 36], plots: ['7'] },
  { area: 'nagpokhari', from: [-3, -41], at: [182, -112], box: [140, -144, 258, 2], plots: ['9', '3'] }, { area: 'narayanhiti', from: [24, 30], at: [124, -94], box: [56, -127, 175, -12], plots: ['9', '3'] },
  { area: 'lazimpat', from: [21, 66], at: [137, -233], box: [16, -311, 214, -190], plots: ['9'] }, { area: 'maharajgunj', from: [-85, 24], at: [200, -290], box: [158, -314, 258, -223], plots: ['9'] },
  { area: 'ranipokhari', from: [36, -24], at: [114, -6], box: [92, -40, 158, 60], plots: ['3'] }, { area: 'tundikhel', from: [35, -138], at: [105, 109], box: [86, 88, 156, 210], plots: ['3'] },
  { area: 'newroad', from: [14, -20], at: [-4, 112], box: [-82, 99, 34, 208], plots: ['4'] },
  { area: 'southwest', from: [-14, -80], at: [-148, 136], box: [-206, 117, -62, 212], plots: ['10', '4'] }, { area: 'riverside', from: [-17, -20], at: [44, 223], box: [-7, 205, 130, 250], plots: ['10'] }, { area: 'teku', from: [-5, -6], at: [-134, 225], box: [-197, 200, -60, 260], plots: ['10'] },
  { area: 'kalimati', from: [6, -6], at: [-222, 168], box: [-286, 119, -200, 226], plots: ['10'] }, { area: 'soaltee', from: [16, 0], at: [-296, 148], box: [-346, 66, -240, 226], plots: ['10', '7'] },
  { area: 'maitidevi', from: [2, -3], at: [206, 22], box: [156, -26, 259, 78], plots: ['11', '9'] }, { area: 'singhadurbar', from: [10, -46], at: [191, 112], box: [144, 42, 264, 214], plots: ['11'] }, { area: 'baneshwor', from: [3, -16], at: [244, 195], box: [180, 147, 306, 252], plots: ['11', '13b'] },
  { area: 'pulchowk', from: [12, -43], at: [126, 292], box: [23, 246, 206, 420], plots: ['12', '5'] }, { area: 'zoo', from: [24, 8], at: [29, 388], box: [-70, 311, 84, 449], plots: ['12', '5'] },
  { area: 'patannorth', from: [12, 18], at: [131, 341], box: [86, 262, 231, 402], plots: ['5', '12'] }, { area: 'patansouth', from: [44, -39], at: [212, 436], box: [76, 368, 250, 508], plots: ['5'] },
  { area: 'balaju', from: [94, 39], at: [-62, -285], box: [-216, -304, 60, -165], plots: ['13a'] }, { area: 'airport', from: [-8, -48], at: [343, 147], box: [240, 10, 322, 284], plots: ['13b'] },
];
