// Districts: the kinds of neighbourhood, which named districts are which, and the traffic and parked cars each kind has.

/**
 * What kind of place each district is, by name, on every map. People and traffic are drawn
 * from the mix for the kind, so a street in Brickell and a street in Little Havana fill with
 * different cars and different people. See docs/archive/CITY_LIFE.md parts 1.2 and 2.3.
 */
export type DistrictClass = 'centre' | 'beach' | 'old' | 'industrial' | 'suburb' | 'rich' | 'park' | 'airport' | 'bazaar' | 'tourist';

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
  // Kathmandu
  'Old Bazaar': 'bazaar', 'Crooked Quarter': 'bazaar', 'Lantern Street': 'tourist', 'Stupa Gate': 'tourist',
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
  // (a bazaar's streets are scooters and motorbikes; a tourist quarter's are taxis and scooters)
  bazaar: [[19, 28], [12, 26], [13, 8], [0, 8], [38, 12], [36, 10], [37, 8], [44, 7], [45, 14], [42, 8], [43, 8], [40, 4], [41, 3], [39, 4]],
  tourist: [[38, 22], [19, 22], [12, 20], [36, 10], [37, 8], [44, 7], [45, 14], [42, 8], [43, 8], [39, 4], [40, 2], [41, 2], [13, 4]],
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
  bazaar: [[19, 35], [12, 30], [13, 12], [42, 10], [43, 8], [38, 8], [45, 16]],
  tourist: [[19, 30], [12, 25], [38, 20], [45, 18], [43, 12], [42, 10], [13, 6]],
};

/** Draw one type from a mix, given a random number in 0..1. */
export function pickMix(mix: [number, number][], r: number): number {
  let sum = 0; for (const m of mix) sum += m[1];
  let t = r * sum; for (const m of mix) { t -= m[1]; if (t <= 0) return m[0]; }
  return mix[0][0];
}
