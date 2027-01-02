// The landmarks of Amaravati: of each place the pieces of its accurate drawing that make it itself, where they stand (blocks from Ason's middle, as everywhere), and how much larger than life. What was left behind was left on purpose
// (docs/FINISH_KATHMANDU.md, part 7). How one is taken: src/map/marks.ts. What there is to take: npx tsx tools/marks.ts <area>.
import type { Mark } from '../src/map/marks';
import type { P } from '../src/map/outline';

const M: Mark[] = [];
const put = (id: string, area: string, from: P, at: P, take: string[], more: Partial<Mark> = {}) => M.push({ id, area, from, at, take, ...more });

// ---------------------------------------------------------------- 1. the old town
put('Seto Machhindranath', 'bazaar', [-18.6, -17.6], [-47.6, 17], ['Seto Machhindranath', 'Before the god', 'Buddha on the pillar'], { tris: 20000 });
put('Akash Bhairav', 'bazaar', [-40.6, 2.7], [-66.4, 29.6], ['Akash Bhairav'], { tris: 10000 }); put('Shiva of the shawls', 'bazaar', [-34.6, 4.8], [-57.6, 30.6], ['Shiva of the shawls'], { tris: 12000 });
put('Lunchun Lunbun Ajima', 'bazaar', [-1.5, -19.7], [-38.6, 21.4], ['Lunchun Lunbun Ajima'], { tris: 4000 });
put('Mahabouddha stupa', 'bazaar', [37.9, 9.3], [5.2, 45], ['Mahabouddha', 'Mahabouddha: the dome', 'Mahabouddha: its eyes'], { tris: 11000 });
put('Ikha Narayan', 'bazaar', [-18.9, -62.9], [-50.8, -18.9], ['Ikha Narayan', 'The standing Buddha'], { tris: 5000 }); put('The coins of Bangemudha', 'bazaar', [-21.2, -61.7], [-53.3, -17.9], ['Vaisha Dev'], { tris: 5000 });
put('Thahiti', 'northwest', [63, -57.5], [-34, -63.1], ['Thahiti', 'Thahiti: the dome', 'Fence and wheels of Thahiti'], { grow: 1.15, tris: 11000 });
put('Kathesimbhu', 'northwest', [34.3, -32], [-58.4, -46.3], ['Kathesimbhu', 'Kathesimbhu: the dome', 'Kathesimbhu: its eyes', 'Shrines and wheels of Kathesimbhu', 'Platform of Kathesimbhu'], { grow: 1.15, tris: 11000 });
put('Harati of Kathesimbhu', 'northwest', [34.1, -37.3], [-53, -46.6], ['Harati of Kathesimbhu'], { tris: 4500 });
put('Naradevi', 'northwest', [-34.2, 24.2], [-109.4, -9.2], ['Naradevi'], { tris: 9000 });
put('Itum Bahal', 'northwest', [-7, 52.1], [-89.4, 7.4], ['White stupa of Itum', 'Stone chaityas of Itum'], { tris: 8000 });
put('Yetkha Bahal', 'northwest', [-54.4, 57.5], [-126.6, 12.2], ['Yetkha', 'Yetkha: the dome', 'Lamps of Yetkha'], { tris: 5000 });
put('Raktakali', 'northwest', [-41.2, -7.4], [-114, -30.2], ['Raktakali'], { tris: 4000 });
put('Bhimsensthan', 'southwest', [-34, -141.9], [-168, 104], ['Bhimsen', 'Bhimsen’s lion'], { tris: 10000 }); put('Atko Narayan', 'southwest', [-3.5, -133], [-136, 110], ['Adko Narayan'], { tris: 6000 });
put('The bandstand of Chhetrapati', 'thamel', [-60.5, 84.5], [-77.4, -73.9], ['The bandstand'], { tris: 4500 });
put('Bir Hospital', 'newroad', [48.6, -123], [24.4, 57.4], ['Bir Hospital: the tiled wards'], { tris: 6000 });
// (Basantapur: its layout is settled; this is the same square with its detail on)
const BAS: P = [-144.1, 36.6], bas = (id: string, take: string[], tris: number, more: Partial<Mark> = {}) => put(id, 'basantapur', [0, 0], BAS, take, { tris, ...more });
bas('Gaddi Baithak', ['Gaddi Baithak', 'White wing'], 12000); bas('Hanuman Dhoka', ['Hanuman Dhoka gate', 'North range', 'Sweta Bhairav', 'Nasal Chowk, north side'], 30000, { open: true, body: 8, through: [[[40.5, 19.8], [47.6, 19.8]], [[47.6, 19.8], [47.6, 33]], [[47.6, 28], [55, 26]], [[47.6, 34], [56, 35]], [[47.6, 23], [35, 23]], [[40.5, 23], [40.5, 38]], [[35, 34.9], [47, 34.9]], [[36, 26], [41, 26]]] }); bas('Degutale', ['Degutale'], 11000, { through: [[[40.5, 19.8], [47.6, 19.8]], [[47.6, 19.8], [47.6, 33]], [[47.6, 28], [55, 26]], [[47.6, 34], [56, 35]], [[47.6, 23], [35, 23]], [[40.5, 23], [40.5, 38]], [[35, 34.9], [47, 34.9]], [[36, 26], [41, 26]]] });
bas('Nasal Chowk', ['Tribhuvan range', 'Ranges between the courts', 'South range', 'Panch Mukhi Hanuman', 'In Nasal Chowk'], 30000, { open: true, body: 8, through: [[[40.5, 19.8], [47.6, 19.8]], [[47.6, 19.8], [47.6, 33]], [[47.6, 28], [55, 26]], [[47.6, 34], [56, 35]], [[47.6, 23], [35, 23]], [[40.5, 23], [40.5, 38]], [[35, 34.9], [47, 34.9]], [[36, 26], [41, 26]]] }); bas('Basantapur tower', ['Basantapur tower'], 20000); bas('Mul Chowk', ['Mul Chowk', 'Lohan Chowk'], 40000, { open: true, through: [[[40.5, 19.8], [47.6, 19.8]], [[47.6, 19.8], [47.6, 33]], [[47.6, 28], [55, 26]], [[47.6, 34], [56, 35]], [[47.6, 23], [35, 23]], [[40.5, 23], [40.5, 38]], [[35, 34.9], [47, 34.9]], [[36, 26], [41, 26]]] });
bas('Temples of Hanuman Dhoka', ['Jagannath', 'Gopinath', 'Indrapur', 'Kageshwor', 'Krishna', 'Vishnu', 'Kal Bhairav', 'Pratap Malla’s column', 'Big bell'], 36000); bas('Maju Dega', ['Maju Dega', 'Trailokya Mohan', 'Narayan', 'Maru Ganesh', 'Laxmi Narayan Sattal', 'Shiva-Parvati', 'Houses behind Shiva-Parvati'], 43000);
bas('Kumari Ghar', ['Kumari Ghar'], 14000, { body: 9 }); bas('Taleju', ['Taleju', 'Taleju’s little temples', 'Singha Dhoka'], 30000); bas('The stalls of Basantapur', ['Curio tables', 'Kiosks', 'Kumari’s chariots'], 14000);
bas('Trees of the palace', ['The great tree in the court', 'Taleju tree', 'Garden tree', 'Tree by Kal Bhairav', 'Trishul garden'], 7000);

// ---------------------------------------------------------------- 2. Thamel: the garden, and the palace it was the garden of
put('Garden of Dreams', 'kaisermahal', [1.5, 5], [46.6, -135.2], ['The lily pond', 'Balustrades', 'Stairs between urns', 'North pergola', 'The domed pavilion', 'Elephant', 'The temple front', 'The rotunda', 'The amphitheatre', 'Obelisks'], { tris: 32000, grow: 0.86 });
put('Kaiser Mahal', 'kaisermahal', [-11.7, -12.3], [38, -168], ['Kaiser Mahal'], { tris: 16000 });

// (three of its restaurants in courtyards, behind the houses south of the chowk: src/render/areas/courts)
put('Thamel House', 'courts', [0, 0], [-19.6, -101], ['Thamel House'], { tris: 16000, open: true }); put('The Courtyard', 'courts', [27.7, 0], [-18.6, -91.2], ['The Courtyard'], { tris: 16000, open: true }); put('Central Courtyard', 'courts', [55.4, 0], [-10, -99.6], ['Central Courtyard'], { tris: 16000, open: true });

// ---------------------------------------------------------------- 3. Rani Pokhari and the parks
put('Rani Pokhari', 'ranipokhari', [-11.1, -37], [67.5, -7], ['The island', 'Balgopaleshwar'], { grow: 1.1, tris: 12000, through: [[[-5, 0], [-2, 0], 1.2]] }); put('The causeway', 'ranipokhari', [-13.8, -37], [64.6, -7], ['The causeway'], { grow: 0.72, tris: 2000, through: [[[-15, 0], [1, 0], 0.9]] });
put('Ghantaghar', 'ranipokhari', [29.8, -29], [102, -8], ['Ghantaghar'], { grow: 1.3, tris: 4000 }); put('Trichandra College', 'ranipokhari', [35.6, -24.1], [114, -6], ['Trichandra College'], { tris: 9000 }); put('Durbar High School', 'ranipokhari', [-47.6, -35.4], [39, -8], ['Durbar High School'], { tris: 9000, grow: 0.9 });
put('Jame Masjid', 'ranipokhari', [31.5, -7.6], [104, 29], ['Nepali Jame Masjid'], { tris: 9000, grow: 0.9 }); put('Kashmiri Takiya', 'ranipokhari', [44, -72.6], [102, -28], ['Kashmiri Takiya', 'Slender minarets'], { tris: 9000 });
put('Khula Manch', 'tundikhel', [-26.6, -150.6], [62, 50], ['The open stage'], { grow: 1.3, tris: 1000 }); put('The soldiers’ stand', 'tundikhel', [-33.5, -48.6], [74, 112], ['The soldiers’ stand 1'], { tris: 4500 });
put('Bhrikuti Mandap', 'tundikhel', [60.5, -92.5], [120, 82], ['The great wheel', 'Legs of the great wheel', 'The horses that go round', 'The ship that swings'], { grow: 1.1, tris: 5000 }); put('City Hall', 'tundikhel', [35.1, -138.5], [105, 109], ['City Hall'], { tris: 2000 });
put('Bhadrakali', 'tundikhel', [18, -27], [100, 135], ['Bhadrakali', 'West range', 'North range', 'South range', 'Lower west', 'Lower south'], { tris: 12000, grow: 0.9, open: true }); put('Sahid Gate', 'tundikhel', [-28, -34.3], [54, 157.5], ['Sahid Gate', 'Garden of the gate', 'Pillars of the fence'], { grow: 1.3, tris: 4500 });
put('The stadium', 'tundikhel', [-29, 106], [56, 187], ['Terraces*', 'The covered stand', 'Masts of lights', 'Track and field', 'The screen'], { grow: 0.66, tris: 18000, open: true }); put('Mahankal', 'newroad', [60.7, -84.4], [42, 83], ['Mahankal'], { grow: 0.9, tris: 14000 });

// ---------------------------------------------------------------- 4. New Road and Dharahara
put('New Road gate', 'newroad', [41.7, -60], [25.6, 95], ['New Road Gate'], { turn: 8, tris: 4000, grow: 1.1, open: true }); put('Juddha statue', 'newroad', [-66.8, -61.2], [-66.6, 83.6], ['Juddha Shumsher'], { tris: 2000, grow: 1.15 });
put('Bishal Bazaar', 'newroad', [-59.8, -83.7], [-46, 70.6], ['Bishal Bazaar'], { tris: 4000, grow: 0.76 }); put('Dharahara', 'newroad', [31, 21.5], [4, 136], ['Dharahara', 'The old tower’s stump', 'Glass cone', 'Sundhara', 'Garden in patterns', 'General Post Office', 'The round building', 'Park rail'], { tris: 38000, grow: 0.92, open: true });
put('Central Jail', 'newroad', [19.1, 117.2], [-22, 172], ['Central Jail'], { tris: 9000 }); put('Sankata', 'newroad', [14.2, -19.9], [-4, 112], ['Sankata', 'Bhadrakali of the grindstone'], { tris: 7000 }); put('White stupa of New Road', 'newroad', [41, -26.6], [18, 112], ['White stupa', 'Ganesh by the stupa'], { tris: 8000 });
put('Te Bahal', 'southwest', [-22.5, -63.3], [-102, 166], ['Tukan Bahal’s stupa', 'Tukan Bahal’s chaityas'], { tris: 7000, grow: 1.2 });

// ---------------------------------------------------------------- 5. Patan
const PAT: P = [178, 380], pat = (id: string, take: string[], tris: number, more: Partial<Mark> = {}) => put(id, 'patan', [0, -3], PAT, take, { tris, grow: 1.2, ...more });
pat('Krishna Mandir', ['Krishna Mandir', 'Garuda’s pillar'], 38000); pat('Bhimsen of Patan', ['Bhimsen', 'Mani Gupha', 'Vishwanath'], 21000); pat('Temples of Patan', ['Char Narayan', 'Small shrines', 'Yoganarendra Malla’s pillar', 'Hari Shankar', 'Row of rest houses', 'Taleju’s bell', 'The fountain'], 30000); pat('Chyasin Dega', ['Krishna’s eight-sided temple'], 20000); pat('Bhai Dega', ['Bhai Dega', 'Mahadev by the crossing'], 10000);
pat('Palace of Patan', ['Keshav Narayan Chowk', 'Nasal Chowk and Taleju', 'Gates by Degutale'], 40000, { open: true, through: [[[3, -3.6], [-7, -3.6]], [[1, 7], [-7, 7]], [[0, -11], [-7, -11]], [[1.3, 17], [-7, 17]]] }); pat('Degutale of Patan', ['Degutale'], 16000, { through: [[[3, -3.6], [-7, -3.6]], [[1, 7], [-7, 7]], [[0, -11], [-7, -11]], [[1.3, 17], [-7, 17]]] }); pat('Mul Chowk of Patan', ['Mul Chowk', 'Sundari Chowk'], 38000, { open: true, through: [[[3, -3.6], [-7, -3.6]], [[1, 7], [-7, 7]], [[0, -11], [-7, -11]], [[1.3, 17], [-7, 17]]] }); pat('Mani Mandap', ['Mani Mandap', 'The other mandap'], 4000); pat('Bahadur Shah’s wing', ['Bahadur Shah’s wing'], 14000, { open: true, through: [[[3, -3.6], [-7, -3.6]], [[1, 7], [-7, 7]], [[0, -11], [-7, -11]], [[1.3, 17], [-7, 17]]] }); pat('Stalls of Patan', ['Curio tables'], 4000);
pat('Garden of Patan', ['Garden pavilion'], 3000);
put('Swotha', 'patan', [-1.2, -54], [188, 334], ['Swotha: Radha Krishna', 'Swotha: Narayan', 'Swotha: Garuda'], { tris: 7000, grow: 1.1 });
put('Golden Temple', 'patannorth', [37.1, 25.8], [160, 334], ['The Golden Temple', 'Gate lamps'], { tris: 34000, grow: 1.25, open: true, through: [[[-1, -2], [9, -2]]] }); put('Kumbheshwar', 'patannorth', [45, -28], [200, 328], ['Kumbheshwar', 'The long rest house', 'Bagalamukhi', 'Small shrines of the court', 'Konti Hiti'], { tris: 32000, grow: 1.2, open: true });
put('Nag Bahal', 'patannorth', [11.5, 17.5], [140, 342], ['The shrine in the yard', 'Chaityas of Nag Bahal', 'The gilded Buddha', 'Nag Bahal’s spouts'], { tris: 8000 }); put('Pim Bahal', 'patannorth', [-69.8, 64.9], [111, 353], ['Pim Bahal stupa', 'Pim Bahal dome', 'Its eyes'], { tris: 5000 }); put('Patan Dhoka', 'patannorth', [-92.5, 1.4], [104, 324.3], ['Patan Dhoka'], { turn: 12, tris: 3500, grow: 1.1, open: true });
put('Mahabouddha', 'patansouth', [43.5, -38.8], [212, 436], ['Mahabouddha'], { tris: 30000, grow: 1.35 }); put('Uku Bahal', 'patansouth', [47.8, -12.9], [218, 456], ['Uku Bahal'], { tris: 19000, open: true, through: [[[-0.6, -1.7], [-0.6, 8]]] });
put('Rato Machhindranath', 'patansouth', [-70.7, -78], [134, 426], ['Rato Machhindranath', 'Beasts on pillars', 'Shrines on the lawn', 'The stupa by it'], { tris: 30000, grow: 1.25 }); put('Minnath', 'patansouth', [-31.6, -67.3], [158, 431], ['Minnath'], { tris: 14000, grow: 1.1 });
put('Lagankhel stupa', 'patansouth', [-59.3, 88.1], [139, 486], ['Lagankhel stupa', 'Flags of Lagankhel'], { tris: 14000, grow: 1.1 }); put('Patan Hospital', 'patanhospital', [-4.4, 1.4], [96, 448], ['The ranges'], { tris: 9000, grow: 0.5 });

// ---------------------------------------------------------------- 6. Boudha
const BOU: P = [354, -190], BG = 1.35; put('Boudha', 'boudha', [-0.5, -1.2], BOU, ['The terraces', 'The dome', 'The eyes', 'The spire', 'A little stupa', 'Little eyes', 'Stepped stupa', 'Corner stupa', 'Elephant', 'Ajima’s shrine', 'Hall of the great wheel', 'The wall of wheels'], { tris: 54000, grow: BG });
put('Flags of Boudha', 'boudha', [-0.5, -1.2], BOU, ['Prayer flags'], { tris: 14000, grow: BG, loose: true }); put('The gate of Boudha', 'boudha', [-5.7, 22.2], [354, -154.6], ['The gate', 'Standing Buddhas by the gate'], { tris: 1300, grow: 1.5, open: true });
put('Guru Lhakhang', 'boudha', [3.3, -17.5], [358, -226], ['Guru Lhakhang'], { tris: 6000 }); put('A monastery of Boudha', 'boudha', [2.1, -39.4], [346, -238], ['Thrangu Tashi Choling'], { tris: 4600 }); put('Sherpa monastery', 'boudha', [-52.2, 15.9], [322, -214], ['Sherpa monastery'], { tris: 6000 });
put('Chabahil stupa', 'chabahil', [2.3, -0.3], [264, -174], ['The foot', 'The dome', 'The eyes', 'The spire', 'Old chaityas', 'Prayer flags'], { tris: 15000, grow: 1.35 }); put('Chandra Binayak', 'chabahil', [-32.9, -23.7], [265, -190], ['Chandra Binayak'], { tris: 6700 });

/** How high the top of Swayambhu's hill is. */
export const TOP = 8;
// ---------------------------------------------------------------- 7. Swayambhu (on its hill, which the city makes: HILL in amaravati.ts)
put('Swayambhu', 'swayambhu', [0, 0], [-319, -124], ['The dome', 'The eyes', 'Over the eyes', 'The foot of it', 'Pratappur', 'Anantapur', 'The thunderbolt', 'Lion at the stair', 'Harati', 'Votive chaityas'], { tris: 56000, up: TOP, grow: 1.3 }); put('Flags of Swayambhu', 'swayambhu', [0, 0], [-319, -124], ['Prayer flags'], { tris: 9000, up: TOP, grow: 1.3, loose: true });
put('The gate of Swayambhu', 'swayambhu', [65.4, 16.9], [-268, -98.6], ['The gate'], { tris: 1500, grow: 1.4, open: true });
put('National Museum', 'museum', [-4, 0], [-296, -22], ['The old arsenal', 'The gallery of 1943', 'The Buddha gallery', 'The basin'], { tris: 14000, grow: 0.85 });

// ---------------------------------------------------------------- 8. Pashupati
// (the ghats themselves are the city's own steps down to its river: GHATS in amaravati.ts)
const PAS: P = [-45, 10], PA: P = [283, -58]; put('Pashupatinath', 'pashupati', PAS, PA, ['Pashupatinath', 'The bull', 'Kings on pillars', 'Kirtimukh Bhairav', 'A dark pagoda', 'The sixty-four lingas'], { tris: 24000, grow: 1.25 }); put('The west gate of Pashupati', 'pashupati', PAS, PA, ['The west gate'], { tris: 5200, grow: 1.25, open: true });
put('The fifteen shrines', 'pashupati', [-28, 18], [313, -52], ['The stone shrines', 'The stair of the shrines'], { tris: 18000, grow: 1.25 });
put('Panch Dewal', 'pashupati', [-70.2, 36.7], [272, -26], ['The great one of five', 'One of five'], { tris: 9000, grow: 1.2 }); put('Guhyeshwari', 'pashupati', [82, -13], [346, -80], ['Guhyeshwari', 'Guhyeshwari’s range*', 'Guhyeshwari’s gate'], { tris: 26000, open: true });

// ---------------------------------------------------------------- 9. the palace side
const NAR: P = [-16.3, -10.4], NA: P = [98, -127.6]; put('Narayanhiti Palace', 'narayanhiti', NAR, NA, ['The palace', 'East range'], { tris: 26000, grow: 1.05 }); put('The gate of Narayanhiti', 'narayanhiti', NAR, NA, ['The gate'], { tris: 7000, grow: 1.05, open: true });
put('Lal Durbar', 'narayanhiti', [24, 30], [124, -94], ['Lal Durbar', 'The halls behind'], { tris: 15000 }); put('King Mahendra', 'narayanhiti', [-32.1, 100.5], [88, -33], ['King Mahendra'], { tris: 1500 }); put('Jai Nepal Cinema', 'nagpokhari', [-74.2, -35.6], [146, -108], ['Jai Nepal'], { tris: 2000 });
put('Nag Pokhari', 'nagpokhari', [-2.7, -40.7], [182, -112], ['Its rail', 'The serpent’s pillar'], { tris: 9000, open: true }); put('Kamal Pokhari', 'nagpokhari', [37.5, 44.1], [190, -53], ['Pavilion on the pier'], { tris: 2300, grow: 1.1 });
put('Radisson Hotel', 'lazimpat', [21, 66.4], [137, -233], ['The Radisson'], { tris: 9000, grow: 0.46 }); put('Hotel Shangri-La', 'lazimpat', [70.3, -66.7], [140, -277], ['Shangri-La'], { tris: 5000, grow: 0.8 }); put('Teaching Hospital', 'maharajgunj', [-85, 24.2], [200, -290], ['Teaching Hospital'], { tris: 9000, grow: 0.3 });

// ---------------------------------------------------------------- 10. the south, and the river
put('Jaisideval', 'southwest', [-14.1, -80.1], [-148, 136], ['Jaisideval', 'The great linga', 'Small shrine by the steps'], { tris: 14000, grow: 1.25 }); put('Tripureshwor Mahadev', 'riverside', [-16.9, -20.2], [44, 223], ['The court', 'Tripureshwor Mahadev', 'Corner shrine', 'The gilt bull on his pillar', 'The trident'], { tris: 30000, open: true, through: [[[0, -5], [0, -13], 1.6], [[0, 5], [0, 13], 1.6]] });
put('Kalmochan', 'riverside', [20.9, 18.8], [66, 225], ['Kalmochan', 'Shrines round Kalmochan', 'Jung Bahadur on his pillar'], { tris: 10000 }); put('Teku Dobhan', 'teku', [-5, -6], [-134, 225], ['Jagannath', 'The white tower', 'A second tower', 'A king on a pillar', 'Peepal', 'Trident'], { tris: 10000 });
put('Pachali Bhairav', 'southwest', [-7.3, 109], [-100, 224], ['Pachali Bhairav', 'The pipal over him', 'Pachali’s rest house', 'Pachali’s second rest house'], { tris: 7000 }); put('Kalimati Market', 'kalimati', [6, -6], [-222, 168], ['Shed*'], { tris: 12000, grow: 0.46 }); put('Soaltee Hotel', 'soaltee', [15.7, -0.5], [-296, 148], ['The wings'], { tris: 9000, grow: 0.3 });

// ---------------------------------------------------------------- 11. the east side
put('Singha Durbar', 'singhadurbar', [10.4, -46.1], [191, 112], ['The west front'], { tris: 42000, grow: 1.35 }); put('The ranges of Singha Durbar', 'singhadurbar', [22.7, -46.1], [208, 112], ['The other ranges'], { tris: 18000, grow: 1.1, open: true }); put('The gate of Singha Durbar', 'singhadurbar', [-47, -46.4], [161, 112], ['The west gate'], { tris: 7000, grow: 1.2, open: true }); put('The long pool', 'singhadurbar', [-8, -46.1], [175, 112], ['The long pool', 'The basin'], { tris: 2800, grow: 0.9 });
put('Supreme Court', 'singhadurbar', [-43, 2.3], [178, 164], ['The Supreme Court'], { tris: 9000, turn: 90, grow: 0.72 }); put('Maitighar Mandala', 'singhadurbar', [-62.8, 79.2], [158, 194], ['The mandala'], { tris: 2400, grow: 1.5 }); put('The great flag', 'singhadurbar', [-66.5, 77.9], [150, 189.5], ['The great flag'], { tris: 400, grow: 1.2 });
put('Convention Centre', 'baneshwor', [3.3, -15.7], [244, 195], ['The Convention Centre'], { tris: 12000, grow: 0.6 }); put('Maitidevi', 'maitidevi', [1.5, -2.8], [206, 22], ['The temple of Maitidevi', 'The rest house', 'Bhairav’s small house', 'Lamp stands', 'Prayer wheels'], { tris: 10000, grow: 1.1 });

// ---------------------------------------------------------------- 12. across the river
put('Pulchowk Campus', 'pulchowk', [12.4, -42.9], [126, 292], ['The campus'], { tris: 6000 }); put('The library of Pulchowk', 'pulchowk', [35.8, -61.3], [146, 291], ['The library'], { tris: 3000 }); put('Labim Mall', 'pulchowk', [-33.4, 73], [58, 338], ['Labim Mall'], { tris: 7000, grow: 0.5 });
put('Ashoka stupa of Pulchowk', 'pulchowk', [-62, 73.6], [72, 322], ['Ashoka’s stupa'], { tris: 2900 }); put('The gate of the zoo', 'zoo', [24.4, 7.7], [29.4, 388], ['The gate'], { tris: 300, grow: 1.4, open: true });

// ---------------------------------------------------------------- 13. the ends of the city
put('Airport', 'airport', [-8, -47.8], [341, 92], ['International Terminal', 'Offices and the tower', 'Arrivals'], { tris: 9000, grow: 0.8 }); put('Aeroplanes', 'airport', [31.3, -73.9], [372, 92], ['An aeroplane'], { tris: 12000, grow: 0.62 }); put('Aircraft Museum', 'airport', [-93.3, 109.3], [318, 152], ['The museum aeroplane'], { tris: 1500, grow: 1.2 });
put('Tribhuvan University', 'university', [-52.1, -7.9], [-286, 336], ['The library'], { tris: 5000 }); put('The ring of departments', 'university', [-13, -12.2], [-260, 340], ['The ring of departments'], { tris: 9000, grow: 0.8, open: true, through: [[[0, 0], [0, 16], 1.6]] }); put('Balaju Park', 'balaju', [-84, -26], [-162, -279], ['The bath', 'Vishnu asleep', 'Shitala'], { tris: 12000, grow: 1.3 });
export const MARKS = M;
