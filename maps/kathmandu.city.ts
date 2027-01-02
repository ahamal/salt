// Kathmandu, described: its rivers, streets, places and districts. This is the whole of what is decided by hand; src/map/town.ts makes the city from it (docs/archive/KATHMANDU.md).
// Places are in blocks, x east and y south, from the corner of the city: the map has `edge` more all round, for the hills. A road's line goes smoothly through its points. Change a line here and everything along it follows.
import type { CityPlan, Style } from '../src/map/town';

const OLD: Style = { deep: 5, wide: [4, 5.6], high: [2.6, 3, 3, 3.4], colours: ['house', 'brick', 'house', 'white', 'brick', 'house', 'grey'], paved: 'stone', court: 'brick', most: 520, long: 34 };
export const KATHMANDU: CityPlan = {
  name: 'Kathmandu', size: [440, 556], edge: 12,
  rivers: [
    { name: 'Bagmati', wide: 10, at: [[420, 162], [394, 165], [377, 173], [371, 190], [372, 215], [370, 240], [363, 264], [348, 291], [323, 322], [292, 340], [262, 350], [230, 359], [198, 361], [160, 357], [122, 363], [92, 376], [62, 390], [30, 396], [-4, 400]] },
    { name: 'Bishnumati', wide: 7, at: [[100, -4], [94, 34.7], [86, 78], [84, 142], [87, 182], [85, 226], [88, 270], [92, 330], [92, 375]] },
  ],
  streets: [
    // ---- the ring, and the ways out of it
    { name: 'Ring road', lanes: 4, loop: true, at: [[72, 100], [71, 130], [71, 162], [72, 200], [71, 240], [71, 280], [73, 326], [80, 377], [95, 426], [113, 452], [130, 479], [152, 498], [190, 512], [235, 518], [275, 508], [338, 480], [356, 442], [358, 406], [353, 350], [342, 296], [336, 262], [334, 214], [331, 176], [331, 132], [331, 106], [324, 72], [304, 39], [272, 20], [235, 15], [190, 14], [150, 15], [112, 30], [85, 68]] },
    { name: 'Boudha road', lanes: 2, at: [[331, 108], [346, 119], [374, 122], [396, 119], [408, 104], [409, 74], [396, 53], [368, 45], [340, 52], [320.5, 64.2]] },
    { name: 'Airport road', lanes: 2, at: [[334, 214], [350, 213], [366, 213], [377, 220], [381, 242], [380, 274], [373, 308], [363, 334], [353, 350]] },
    { name: 'Swayambhu road', lanes: 2, at: [[71, 142], [50, 144], [24, 143], [10, 156], [8, 184], [12, 210], [28, 222], [50, 223], [71, 222]] },
    // ---- north to south
    { name: 'Bishnumati road', lanes: 2, at: [[101, 58], [99, 80], [98, 106], [98, 130], [98, 160], [100, 194], [100, 226], [101, 264], [105, 284], [114, 308]] },
    { name: 'Thamel Marg', lanes: 2, at: [[130.7, 20], [131, 37], [131, 58], [130, 80], [131, 106], [131, 130]] },
    { name: 'Kantipath', lanes: 4, at: [[186, 58], [186, 104], [186, 130], [186, 171], [186, 205], [186, 256], [186.4, 284], [190, 293], [198.3, 297.7]] },
    { name: 'Durbar Marg', lanes: 4, at: [[228, 104], [228, 130], [228, 171], [228, 205], [228, 256], [227.6, 284], [224, 293], [215.7, 297.7]] },
    { name: 'Gyaneshwor road', lanes: 2, at: [[264, 58], [266, 130], [267, 171], [266, 205], [266, 256], [265.6, 284], [262, 309]] },
    { name: 'Dilli Bazaar road', lanes: 2, at: [[266, 233], [300, 233], [335.6, 236]] }, { name: 'Maitidevi road', lanes: 2, at: [[300, 37], [300, 58], [302, 105.6], [302, 131.5], [302, 173], [301, 206], [300, 233]] },
    // (it leaves Kantipath at Lainchaur and bends away north-east behind the palace, up to Maharajgunj, as it does)
    { name: 'Lazimpat road', lanes: 4, at: [[186, 58], [194, 47], [205, 37], [219, 26], [234, 15]] },
    { name: 'Teku road', lanes: 2, at: [[142, 265], [141, 286], [143, 318]] },
    { name: 'Kupondole road', lanes: 4, at: [[207, 318], [207, 336], [208, 396], [205, 416], [198, 436], [188, 455], [172, 481], [152, 498]] },
    { name: 'Bakhundole road', lanes: 2, at: [[130, 397.5], [130, 428], [130, 455], [130, 479]] },
    { name: 'Patan east road', lanes: 2, at: [[282, 393], [284, 427], [284, 460], [283, 484], [282.4, 505.3]] },
    { name: 'Lagankhel road', lanes: 2, at: [[240, 460], [240, 486], [240, 518]] },
    // ---- west to east
    { name: 'Lainchaur road', lanes: 2, at: [[88.9, 61.1], [101, 58], [131, 58], [186, 58], [228, 58], [264, 58], [317.2, 57.9]] },
    { name: 'Tridevi Marg', lanes: 2, at: [[70.9, 121.9], [98, 130], [131, 130], [160, 131], [186, 130], [228, 130], [266, 130], [331, 133]] },
    { name: 'Jamal', lanes: 4, at: [[186, 171], [228, 171], [267, 171], [331, 175]] },
    { name: 'Makhan road', lanes: 2, at: [[72, 190], [100, 193], [140, 193], [186, 193]] },
    { name: 'Ratna Park road', lanes: 4, at: [[186, 205], [228, 205], [266, 205], [334, 210]] },
    { name: 'New Road', lanes: 4, at: [[71, 254], [101, 264], [142, 265], [164, 265], [186, 265]] },
    { name: 'Stadium road', lanes: 4, at: [[186, 256], [228, 256], [266, 256]] },
    { name: 'Palace road', lanes: 2, at: [[186, 104], [228, 104], [266, 104], [331, 107]] },
    { name: 'Maharajgunj road', lanes: 2, at: [[105.2, 36.8], [131, 37], [186, 37], [230, 37], [302, 37]] },
    { name: 'Tripureshwor road', lanes: 2, at: [[72, 296], [106, 304], [143, 318], [175, 324], [207, 327], [238, 322], [262, 309], [318, 288], [340, 282]] },
    { name: 'Sanepa road', lanes: 2, at: [[93.5, 422], [108, 406], [132, 397], [168, 394], [208, 394], [236, 395], [262, 394], [322, 392], [356.5, 390.4]] },
    { name: 'North bank drive', lanes: 2, at: [[207, 350.4], [230, 349], [262, 339.5], [288, 328], [310, 313], [322, 299], [327, 285.4]] },
    { name: 'Riverside drive', lanes: 2, at: [[207.3, 369.4], [230, 368.6], [246, 365.8], [262, 360.6], [292, 350.5], [320, 334], [334, 323], [346.4, 316.5]] },
    { name: 'Jhamsikhel road', lanes: 2, at: [[96.5, 428], [130, 428], [165, 428], [201.2, 428]] },
    { name: 'Jawalakhel road', lanes: 2, at: [[115, 455], [130, 455], [165, 455], [188, 455]] },
    { name: 'Kumaripati road', lanes: 2, at: [[172, 481], [201, 484], [240, 486], [283, 484], [335, 483]] },
    { name: 'Jhamsikhel first street', lanes: 2, at: [[165, 394], [165, 428], [165, 455]] },
    { name: 'TU road', lanes: 2, at: [[111, 449], [92, 440], [68, 435], [44, 434], [24, 438], [11, 453], [8, 477], [14, 501], [32, 517], [58, 522], [86, 518], [114, 505], [137, 486]] },
    { name: 'Bhaktapur road', lanes: 4, at: [[356.5, 390.4], [367, 398], [375, 414], [382, 422], [389, 424]] },
    { name: 'Bhaktapur turning', lanes: 2, loop: true, at: [[407, 424], [404.4, 430.4], [398, 433], [391.6, 430.4], [389, 424], [391.6, 417.6], [398, 415], [404.4, 417.6]] },
    { name: 'Mangal Bazaar', lanes: 2, at: [[188, 455], [213, 458], [240, 460], [275, 460], [332, 460], [351.5, 459.6]] },
    { name: 'Sahid Gate circle', lanes: 2, loop: true, oneway: true, at: [[219, 306], [217.4, 300], [213, 295.6], [207, 294], [201, 295.6], [196.6, 300], [195, 306], [196.6, 312], [201, 316.4], [207, 318], [213, 316.4], [217.4, 312]] },
    // ---- on foot
    { name: 'Old trade road', foot: 4, paved: 'stone', at: [[186, 146], [171, 145], [159, 157], [148, 167], [136, 173], [128, 181], [118, 188], [110, 193]] },
    { name: 'Asan to Bagbazar', foot: 3, at: [[160, 163], [162, 176], [163, 193]] },
    { name: 'Jyatha', foot: 3, at: [[156, 154], [158, 142], [156, 131]] },
    { name: 'Thahiti lane', foot: 3, at: [[150, 154], [142, 149], [135, 146], [134, 131]] },
    { name: 'Kathesimbhu lane', foot: 3, at: [[136, 147], [124, 147], [112, 146], [99, 147]] },
    { name: 'Nardevi lane', foot: 3, at: [[111, 146], [110, 162], [120, 169], [132, 174]] },
    { name: 'Indra Chowk lane', foot: 3, at: [[128, 181], [130, 193]] },
    { name: 'Nardevi west', foot: 3, at: [[110, 162], [99, 163]] },
    { name: 'Mandala Street', foot: 3, paved: 'brick', at: [[131, 84], [142, 85.6], [152, 86.6], [168, 87], [186, 85]] },
    { name: 'Paknajol', foot: 2.4, at: [[140, 58], [139, 67], [141, 76], [143, 85.6]] }, { name: 'Chaksibari', foot: 2.6, at: [[152, 86.6], [150, 98], [153, 112], [152, 131]] }, { name: 'Saatghumti', foot: 2.6, at: [[99, 92], [116, 92], [131, 92]] }, { name: 'Thamel back lane', foot: 2.4, at: [[131, 100], [141, 102], [151, 101], [164, 109.6], [174, 109], [186, 111]] }, { name: 'Bhagwan Bahal lane', foot: 2.4, at: [[152, 86.6], [148.6, 78], [148.4, 67], [148, 58]] }, { name: 'LOD alley', foot: 2.4, at: [[148.5, 72.5], [156.4, 72.5]] }, { name: 'Garden gate lane', foot: 2.6, at: [[174.1, 78], [174.1, 86.4]] }, { name: 'Jyatha north', foot: 2.4, at: [[172, 87], [174, 98], [172, 109], [173, 131]] },
    { name: 'Dharahara lane', foot: 3, at: [[162, 284], [152, 284], [141, 284]] }, { name: 'Sundhara lane', foot: 3, at: [[170, 299], [170, 323]] },
    // to each of Basantapur's doorways (maps/durbar.ts), from the street nearest it
    { name: 'Maru Tole', foot: 3.6, at: [[100, 215.7], [106, 230], [114, 236.4]] }, { name: 'Bhimsensthan lane', foot: 3.2, at: [[101, 246.1], [109, 247], [115, 246]] }, { name: 'Yatkha lane', foot: 3.4, at: [[119.7, 193], [121.6, 201], [123.4, 213], [122, 225]] }, { name: 'Makhan Tole', foot: 5, at: [[148.1, 193], [152.6, 194.6], [156, 197], [155.6, 201]] }, { name: 'Taleju lane', foot: 3, at: [[169.7, 193], [175, 200], [174.6, 213], [174.8, 227], [174.8, 240]] },
    { name: 'Trishul lane', foot: 3, at: [[172, 215], [186, 215.1]] }, { name: 'Bell lane', foot: 2.4, at: [[123.4, 212], [129, 213.4], [135.4, 211.4]] }, { name: 'Chikanmugal', foot: 3.2, paved: 'stone', at: [[119.4, 245], [120, 254], [120.4, 265]] }, { name: 'Plaza lane', foot: 2.6, at: [[176, 240], [176.4, 249], [176, 265]] }, { name: 'New Road lane', foot: 4.2, paved: 'stone', at: [[170, 240], [187, 240]] }, { name: 'Jhochhen', foot: 3, paved: 'stone', at: [[143, 250], [140.6, 257], [140.1, 265]] }, { name: 'Freak Street', foot: 3.6, paved: 'stone', at: [[160.2, 250], [162.6, 257], [163.1, 265]] },
    { name: 'Swayambhu steps', foot: 4, paved: 'stone', at: [[62, 183], [71, 183]] }, { name: 'Hill lane north', foot: 3, at: [[40.5, 151], [40, 144]] }, { name: 'Hill lane south', foot: 3, at: [[40.5, 213], [41, 223]] },
    { name: 'Boudha gate lane', foot: 4, paved: 'stone', at: [[374, 104], [374, 122]] }, { name: 'Boudha west lane', foot: 3, at: [[356, 86], [330, 87]] }, { name: 'Boudha east lane', foot: 3, at: [[392, 86], [409, 86]] }, { name: 'Boudha north lane', foot: 3, at: [[374, 69], [374, 46]] },
    { name: 'Pashupati lane', foot: 4, paved: 'stone', at: [[332, 188], [341, 188]] }, { name: 'Upper bridge', foot: 3, paved: 'stone', at: [[361, 181], [384, 181]] }, { name: 'Lower bridge', foot: 3, paved: 'stone', at: [[361, 194], [384, 194]] },
    { name: 'Patan Dhoka', foot: 4, paved: 'brick', at: [[201, 430], [225, 431], [250, 432]] }, { name: 'Durbar lane north', foot: 3, at: [[256, 422], [256, 395]] }, { name: 'Golden Temple lane', foot: 3, at: [[268, 423], [284, 425]] }, { name: 'Durbar lane east', foot: 3, at: [[278, 443], [284, 444]] }, { name: 'Durbar lane south', foot: 3, at: [[255, 455], [255, 461]] },
    { name: 'Golden Temple south lane', foot: 3, paved: 'brick', at: [[239.7, 446.5], [240, 460]] },
    // the back of each waterfront row: past it, all is ordinary Kathmandu
    { name: 'North bank lane', foot: 2.4, at: [[207, 337], [229, 336], [258, 327.5], [283, 316.5], [303, 303], [313.5, 290.5]] }, { name: 'South bank lane', foot: 2.4, at: [[208, 381.5], [231, 380.5], [249, 377.5], [266, 371.5], [297, 361], [328, 343], [349, 327]] },
    { name: 'Park walk', foot: 2.4, paved: 'stone', at: [[333, 132], [342, 130.5], [350, 129.5], [358, 127], [362, 122.6]] }, { name: 'Park walk south', foot: 2.4, paved: 'stone', at: [[350, 129.5], [350, 138], [347, 147], [346, 156]] },
    { name: 'Airport gate', foot: 4, paved: 'paving', at: [[380, 250], [386, 250]] },
    { name: 'TU north way', foot: 5, paved: 'paving', at: [[60, 449], [60, 434.6]] }, { name: 'TU south way', foot: 5, paved: 'paving', at: [[60, 506], [60, 522]] }, { name: 'Mahapal lane', foot: 3, paved: 'stone', at: [[258, 460], [258, 485]] },
    { name: 'Yak & Yeti lane', foot: 3, paved: 'stone', at: [[230.6, 116.5], [242, 116.5]] }, // (it stands back from Durbar Marg, behind the shops)
    { name: 'Palace gate', foot: 4, paved: 'stone', at: [[228, 100], [228, 105]] }, { name: 'Clock tower lane', foot: 3, at: [[252, 184], [267, 184]] }, { name: 'Pokhari gate', foot: 3, paved: 'stone', at: [[186, 150], [193, 150]] },
  ],
  styles: {
    old: OLD,
    // round Basantapur: smaller and lower than the rest of the old town, so that the temples stand over it (some get tiled roofs: maps/durbar.ts)
    durbar: { ...OLD, high: [1.9, 2.3, 2.7], wide: [3.2, 4.4], deep: 4.4, most: 250, long: 26, colours: ['house', 'white', 'brick', 'house', 'grey', 'white', 'brick'] },
    thamel: { ...OLD, most: 260, long: 24, high: [3.4, 4, 4.6], wide: [3.8, 5], colours: ['white', 'house', 'brick', 'grey', 'house', 'brick'] },
    mixed: { ...OLD, high: [2.6, 3, 3.6], wide: [4.6, 6.4], deep: 5.5, colours: ['house', 'white', 'brick', 'house', 'grey', 'house'], paved: 'paving', court: 'stone', most: 640 },
    // the same, but no two blocks alike: round a park, open on to the street, flats on a lawn, or a plain court
    leafy: { ...OLD, vary: true, high: [2.4, 2.8, 3.2, 3.8], wide: [4.6, 6.8], deep: 5.5, colours: ['house', 'white', 'brick', 'house', 'grey', 'house'], paved: 'paving', court: 'stone', most: 1300, long: 48 },
    // the most crowded of all: small plots cut anyhow, crooked lanes, a low house against a high one, and no green
    crowded: { ...OLD, jumble: true, high: [2.2, 2.8, 3.4, 4, 4.6, 5.4], wide: [3.4, 5.2], deep: 4.6, colours: ['house', 'brick', 'white', 'grey', 'house', 'brick', 'white'], court: 'brick', most: 9000, long: 400 },
    modern: { ...OLD, high: [3.6, 4.4, 5.2, 6], wide: [6, 8], deep: 6.5, colours: ['white', 'grey', 'house', 'white', 'grey', 'brick'], paved: 'paving', court: 'paving', most: 820, long: 42 },
    // the two shopping streets: tall fronts, pale, and wide
    shops: { ...OLD, high: [4, 4.6, 5.2], wide: [5, 6.4], deep: 7, colours: ['white', 'grey', 'white', 'house', 'white', 'brick'], paved: 'paving', court: 'paving', most: 700, long: 40 },
    // the waterfront: large, tall and of glass
    future: { ...OLD, high: [6.4, 8, 9.6, 11.2], wide: [8, 10.5], deep: 8, colours: ['glass', 'white', 'grey', 'glass', 'white'], paved: 'paving', court: 'paving', most: 900, long: 44 },
    open: { ...OLD, high: [2.2, 2.6, 3], wide: [4.6, 6.4], deep: 6, colours: ['house', 'brick', 'white', 'house', 'grey', 'brick'] },
  },
  districts: [
    // the waterfront: one modern strip down both banks, east of the main road and short of Koteshwor, and nothing modern behind it or west of the road
    { name: 'North bank', style: 'future', area: [[207, 337], [229, 336], [258, 327.5], [283, 316.5], [303, 303], [312, 294], [322, 299], [310, 314], [288, 329], [262, 340], [230, 350], [207, 351]] },
    { name: 'South bank', style: 'future', area: [[207, 369], [230, 368], [246, 365], [262, 360], [292, 350], [320, 333], [328, 343], [297, 361], [266, 371.5], [249, 377.5], [231, 380.5], [208, 381.5]] },
    { name: 'Durbar Marg', style: 'shops', area: [[186, 104], [266, 104], [266, 171], [228, 171], [228, 130], [186, 130]] },
    { name: 'New Road', style: 'shops', area: [[95, 254.1], [186, 254.1], [186, 283], [95, 283]] },
    { name: 'Maharajgunj', style: 'mixed', area: [[96, 42], [112, 30], [150, 15], [190, 14], [235, 15], [272, 20], [304, 39], [302, 37], [186, 37], [104, 37]] },
    { name: 'Thamel', style: 'thamel', area: [[92, 58], [186, 58], [186, 130], [92, 130]] },
    { name: 'Old town', style: 'old', area: [[92, 130], [186, 130], [186, 193], [92, 193]] },
    { name: 'Durbar', style: 'durbar', area: [[92, 193], [186, 193], [186, 254.1], [92, 254.1]] },
    { name: 'Sundhara', style: 'mixed', area: [[95, 254], [186, 254], [190, 294], [207, 318], [207, 327], [175, 324], [143, 318], [106, 304]] },
    { name: 'Teku', style: 'mixed', area: [[95, 304], [106, 304], [143, 318], [175, 324], [207, 327], [207, 353], [198, 357], [160, 353], [122, 359], [98, 370]] },
    { name: 'Lazimpat', style: 'mixed', area: [[92, 40], [104, 37], [302, 37], [316, 58], [92, 58]] },
    { name: 'Naxal', style: 'leafy', area: [[186, 58], [316, 58], [324, 72], [331, 106], [331, 176], [186, 171]] },
    { name: 'Round Maitidevi', style: 'crowded', area: [[267, 171], [331, 175], [334, 210], [335.6, 236], [300, 233], [266, 233]] },
    { name: 'Dilli Bazaar', style: 'leafy', area: [[228, 171], [331, 175], [334, 210], [334, 256], [266, 256], [228, 256]] },
    { name: 'Kantipath side', style: 'mixed', area: [[186, 171], [228, 171], [228, 256], [186, 256]] },
    { name: 'Baneshwor', style: 'mixed', area: [[186, 256], [336, 256], [342, 284], [318, 288], [262, 309], [238, 322], [207, 327], [190, 296]] },
    { name: 'Thapathali', style: 'mixed', area: [[207, 327], [238, 322], [262, 309], [318, 288], [328, 285], [323, 300], [311, 314], [288, 329], [262, 340], [230, 350], [207, 351]] },
    { name: 'Dallu', style: 'mixed', area: [[72, 74], [92, 64], [90, 84], [82, 142], [85, 182], [83, 226], [86, 270], [90, 312], [90, 394], [80, 401.3], [73, 318], [71, 240], [71, 150]] },
    { name: 'Swayambhu foot', style: 'open', area: [[56, 145], [72, 145], [72, 221], [56, 221]] },
    { name: 'Boudha', style: 'old', area: [[332, 64], [342, 53], [368, 45], [396, 53], [409, 74], [408, 104], [396, 119], [374, 122], [346, 119], [332, 108]] },
    { name: 'Gaushala', style: 'mixed', area: [[331, 108], [346, 119], [366, 122], [366, 207], [350, 208], [334, 214]] },
    { name: 'Bakhundole', style: 'mixed', area: [[90, 384], [122, 368], [160, 362], [198, 366], [207, 366], [208, 394], [168, 394], [132, 397], [108, 406], [95, 420]] },
    { name: 'Sanepa', style: 'modern', area: [[88, 422], [106, 406], [132, 397], [168, 394], [208, 394], [201, 428], [96, 428]] },
    { name: 'Kupondole', style: 'mixed', area: [[207, 369], [230, 368], [246, 365], [262, 360], [292, 350], [320, 333], [334, 322], [347, 315], [353, 350], [357, 391], [290, 392], [208, 394]] },
    { name: 'Jhamsikhel', style: 'modern', area: [[96, 428], [201, 428], [188, 455], [115, 455]] },
    { name: 'Jawalakhel', style: 'modern', area: [[115, 455], [188, 455], [172, 481], [152, 498], [130, 479]] },
    { name: 'Patan', style: 'old', area: [[208, 394], [262, 394], [354, 365], [358, 406], [356, 442], [338, 480], [275, 508], [235, 518], [190, 512], [152, 498], [172, 481], [188, 455], [201, 428]] },
  ],
  rows: [
    { road: 'TU road', side: 1, from: 0.03, to: 0.97, style: 'open' }, { road: 'TU road', side: -1, from: 0.03, to: 0.97, style: 'open' },
    { road: 'Bhaktapur road', side: 1, from: 0.08, to: 0.8, style: 'open' }, { road: 'Bhaktapur road', side: -1, from: 0.08, to: 0.8, style: 'open' },
    { road: 'Ring road', side: 1, from: 0, to: 1, style: 'open' },
    { road: 'Swayambhu road', side: 1, from: 0.03, to: 0.97, style: 'open' }, { road: 'Swayambhu road', side: -1, from: 0.03, to: 0.97, style: 'open' },
    { road: 'Boudha road', side: 1, from: 0.03, to: 0.97, style: 'open' }, { road: 'Airport road', side: -1, from: 0.35, to: 0.95, style: 'open' },
  ],
  places: {
    'Narayanhiti Palace': [189.2, 60.2], 'Rani Pokhari': [190.4, 132.4], 'Ratna Park': [191.5, 174.9], 'Khula Manch': [191.5, 208.8], Tundikhel: [190.2, 225.4], Stadium: [189.6, 259.7], 'Sahid Gate': [197.6, 296.6],
    // behind the palace, the embassies and the tall hotels, each on the side of the Lazimpat road, and as far up it, as the real one is
    // (the hotels have their real names for now: the owner means to change them. Of them all only the Yak & Yeti, on Durbar Marg, has a pool out of doors)
    'British Embassy': [163.4, 39.6], 'French Embassy': [208.2, 39.6], 'American Embassy': [235.4, 21.4],
    'Hotel Shangri-La': [186.4, 18.9], 'Dusit Princess': [228.4, 39.8], 'Radisson Hotel': [247, 39.8],
    'Jai Nepal Cinema': [267.7, 81.6], 'Kamal Pokhari': [269.5, 142.2], 'Nag Pokhari': [276, 107.8], Maitidevi: [303.8, 183], 'Boudha Park': [345.5, 125],
    'Kathmandu Guest House': [103, 63], 'Narsingh Chowk': [136.4, 69], 'Thamel Chowk': [148.8, 83.6], 'Garden of Dreams': [160.6, 61.4],
    // (Thamel is where the nights are. As they really stand: Purple Haze, a small house just west of Thamel Marg below the Guest House; LOD, far bigger, north-east of it across the road, behind the houses, its door at the end of an alley)
    LOD: [155.2, 64], 'Purple Haze': [119, 93.4],
    Kathesimbhu: [105, 138.5], Thahiti: [128, 140], 'Ason Chowk': [146.6, 151], 'Seto Machhindranath': [118, 158], 'Kel Tole': [135, 167], 'Indra Chowk': [117, 174.5], Nardevi: [102.5, 157], 'Bir Hospital': [166.8, 154],
    Basantapur: [112, 197], Dharahara: [160.6, 269],
    'Yak & Yeti': [240.6, 110], 'Jame Masjid': [231.4, 134], Ghantaghar: [231.4, 176], 'City Hall': [231.4, 210], 'Bus Park': [231.2, 235.7], 'Singha Durbar': [269.6, 240.7],
    Swayambhu: [14, 152.5], Boudha: [347.4, 59], Pashupati: [338.4, 172], Guhyeshwari: [338.4, 152], Airport: [384.4, 222],
    'Pulchowk Campus': [212.4, 398], Zoo: [142, 459.5], 'Patan Durbar': [249.6, 421], Kumbheshwar: [259, 397.6], 'Golden Temple': [231.9, 433.9], 'Nag Bahal': [208, 440], 'Uku Bahal': [329, 436], 'Lagankhel stupa': [246, 491],
    'Tribhuvan University': [30, 444], 'New Road gate': [178, 262], 'Bhaktapur gate': [380.1, 417.4],
  },
  /** Names of parts of the city and of streets that are not places of their own: where each is written. */
  names: { 'Durbar Marg': [228, 118], 'New Road': [146, 265], Thamel: [116, 112], Maharajgunj: [272, 31], Lazimpat: [195, 47], Sanepa: [148, 412], Jhamsikhel: [148, 441], Jawalakhel: [152, 479], 'North bank': [250, 330], 'UN Park': [268, 353], 'South bank': [234, 382], Bakhundole: [160, 380], Kupondole: [328, 376], Patan: [270, 472], Naxal: [314, 118], Baneshwor: [316, 280] },
  greens: [
    // the trees of the palace
    [[190, 61], [210, 61], [210, 83.6], [190, 83.6]], [[246, 61], [261.4, 61], [261.4, 83.6], [246, 83.6]], [[190, 87.4], [223, 87.4], [223, 101], [190, 101]], [[233, 87.4], [261.4, 87.4], [261.4, 101], [233, 101]],
    // the park before Boudha, on the right as one turns off the ring road
    [[332, 108], [346, 119], [368, 122], [368, 137], [332, 137]],
    // the trees and lawns round Pulchowk
    [[205, 395], [254.3, 395], [254.3, 429.5], [198, 429.5]],
    // the hill of Swayambhu, and Pashupati's woods over the river
    [[14, 149], [54, 149], [55, 218], [14, 218]], [[376, 174], [404, 168], [410, 170], [410, 210], [382, 210], [377, 200]],
  ],
};
