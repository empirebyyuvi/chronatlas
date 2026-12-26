import type { Empire, TradeRoute } from "../types";

/**
 * Hand-drawn, deliberately stylised continent outlines in [longitude, latitude].
 * These are original vector approximations — no map tiles, no external geodata.
 */
export const LANDMASSES: { id: string; points: [number, number][] }[] = [
  {
    id: "north-america",
    points: [
      [-168, 65], [-163, 70], [-150, 71], [-135, 69], [-125, 71], [-112, 73], [-95, 73], [-82, 73],
      [-72, 68], [-61, 60], [-55, 52], [-60, 47], [-67, 45], [-70, 42], [-74, 39], [-76, 35], [-81, 26],
      [-84, 30], [-90, 29], [-97, 26], [-97, 20], [-92, 18], [-88, 16], [-84, 10], [-78, 8],
      [-83, 15], [-92, 16], [-105, 20], [-110, 24], [-114, 30], [-118, 33], [-123, 39], [-124, 48],
      [-131, 54], [-140, 59], [-150, 60], [-160, 60], [-166, 62],
    ],
  },
  {
    id: "greenland",
    points: [[-52, 60], [-43, 60], [-25, 68], [-19, 76], [-30, 83], [-50, 82], [-60, 76], [-57, 66]],
  },
  {
    id: "south-america",
    points: [
      [-78, 8], [-72, 12], [-62, 10], [-52, 5], [-44, -2], [-35, -7], [-37, -16], [-43, -23],
      [-48, -26], [-53, -34], [-58, -39], [-63, -43], [-68, -55], [-74, -52], [-73, -42],
      [-71, -32], [-70, -20], [-75, -15], [-81, -5], [-80, 1],
    ],
  },
  {
    id: "africa",
    points: [
      [-17, 15], [-16, 22], [-10, 29], [-2, 35], [10, 37], [20, 32], [30, 31], [34, 28],
      [36, 22], [39, 15], [43, 12], [51, 11], [44, 2], [41, -10], [35, -20], [32, -27],
      [25, -34], [18, -34], [13, -23], [9, -6], [5, 4], [-4, 5], [-12, 8],
    ],
  },
  {
    id: "eurasia",
    points: [
      [-10, 36], [-9, 43], [-2, 43], [-5, 48], [2, 51], [7, 54], [12, 55], [10, 58], [5, 59],
      [11, 63], [15, 68], [22, 70], [30, 70], [40, 68], [55, 70], [70, 73], [90, 75],
      [110, 74], [130, 71], [150, 70], [170, 67], [179, 64], [176, 60], [162, 58], [155, 52],
      [143, 46], [140, 40], [130, 35], [122, 30], [121, 22], [110, 20], [108, 11], [104, 1],
      [100, 6], [98, 12], [94, 16], [90, 22], [87, 21], [81, 16], [80, 8], [77, 8],
      [73, 16], [70, 22], [66, 25], [61, 25], [57, 23], [56, 17], [50, 15], [45, 13],
      [43, 17], [39, 22], [35, 28], [34, 31], [36, 36], [30, 41], [28, 41], [26, 40],
      [23, 38], [19, 40], [14, 38], [16, 41], [12, 44], [8, 44], [3, 43], [-1, 38], [-6, 36],
    ],
  },
  {
    id: "british-isles",
    points: [[-6, 50], [-2, 51], [0, 53], [-2, 58], [-5, 59], [-8, 55], [-10, 52], [-7, 51]],
  },
  {
    id: "australia",
    points: [[113, -22], [114, -32], [120, -34], [130, -32], [138, -35], [146, -39], [151, -33], [153, -27], [146, -19], [137, -12], [130, -12], [122, -17]],
  },
  { id: "new-zealand-n", points: [[173, -35], [176, -38], [178, -40], [175, -41], [173, -38]] },
  { id: "new-zealand-s", points: [[172, -41], [170, -44], [168, -46], [171, -45], [174, -42]] },
  { id: "japan", points: [[130, 32], [135, 34], [139, 36], [141, 40], [145, 44], [142, 42], [137, 37], [132, 34]] },
  { id: "madagascar", points: [[43, -12], [50, -16], [48, -25], [44, -22]] },
  { id: "sumatra", points: [[95, 5], [104, -2], [106, -6], [99, 0]] },
  { id: "borneo", points: [[109, 2], [117, 5], [119, -1], [114, -4], [109, -2]] },
  { id: "java", points: [[105, -6], [114, -7], [115, -9], [106, -8]] },
  { id: "new-guinea", points: [[131, -2], [141, -3], [150, -6], [147, -9], [137, -8], [132, -5]] },
  { id: "philippines", points: [[120, 18], [124, 14], [126, 9], [122, 6], [120, 11]] },
  { id: "sri-lanka", points: [[80, 9], [82, 7], [81, 6], [80, 7]] },
  { id: "iceland", points: [[-24, 64], [-14, 65], [-14, 66], [-22, 66]] },
  { id: "cuba", points: [[-84, 22], [-77, 21], [-75, 20], [-82, 21]] },
  { id: "hispaniola", points: [[-74, 20], [-68, 19], [-69, 18], [-73, 18]] },
];

/** Simplified spheres of influence, drawn as translucent polygons on the map. */
export const EMPIRES: Empire[] = [
  {
    id: "egypt", name: "Egyptian Kingdoms", start: -3100, end: -1070, color: "#e8b464",
    center: [30, 26], note: "Nile valley kingdoms unified under a pharaoh; monumental stone architecture and a writing system.",
    polygon: [[24, 32], [34, 31], [36, 24], [34, 18], [32, 12], [25, 15], [24, 24]],
  },
  {
    id: "achae", name: "Achaemenid Persia", start: -550, end: -330, color: "#e8b464",
    center: [52, 33], note: "A road-linked empire from Anatolia to the Indus, governed through satraps.",
    polygon: [[26, 40], [42, 42], [55, 42], [70, 38], [75, 30], [62, 25], [50, 27], [44, 30], [35, 30], [28, 32]],
  },
  {
    id: "maurya", name: "Maurya Empire", start: -322, end: -185, color: "#e8b464",
    center: [80, 23], note: "Most of the Indian subcontinent under one administration; rock edicts and road building.",
    polygon: [[68, 30], [78, 31], [88, 27], [92, 22], [85, 15], [78, 8], [73, 16], [68, 24]],
  },
  {
    id: "han", name: "Han China", start: -206, end: 220, color: "#e8b464",
    center: [108, 34], note: "A centralised bureaucracy, long walls, and the eastern end of the Silk Road.",
    polygon: [[98, 40], [116, 42], [122, 36], [120, 25], [108, 20], [100, 28], [96, 36]],
  },
  {
    id: "rome", name: "Roman Empire", start: -27, end: 476, color: "#e8b464",
    center: [15, 40], note: "The Mediterranean under one legal and military system, joined by roads and sea lanes.",
    polygon: [[-9, 43], [8, 48], [18, 46], [28, 43], [36, 37], [34, 31], [22, 31], [10, 34], [-2, 36], [-9, 38]],
  },
  {
    id: "umayyad", name: "Umayyad Caliphate", start: 661, end: 750, color: "#e8b464",
    center: [45, 32], note: "An Arabic-speaking polity stretching from Iberia to Central Asia.",
    polygon: [[-9, 40], [10, 38], [32, 30], [42, 38], [62, 40], [72, 32], [60, 24], [45, 13], [35, 24], [20, 22], [0, 30], [-8, 34]],
  },
  {
    id: "abbasid", name: "Abbasid Caliphate", start: 750, end: 1258, color: "#e8b464",
    center: [48, 32], note: "Baghdad-centred networks of scholarship, translation, paper and commerce.",
    polygon: [[30, 38], [45, 40], [62, 40], [70, 30], [58, 24], [45, 14], [35, 25], [31, 30]],
  },
  {
    id: "mongol", name: "Mongol Empire", start: 1206, end: 1368, color: "#e8b464",
    center: [95, 48], note: "The largest contiguous land empire, built on horse relays and steppe diplomacy.",
    polygon: [[45, 55], [70, 58], [100, 58], [125, 55], [130, 40], [115, 30], [90, 32], [70, 35], [55, 40], [45, 48]],
  },
  {
    id: "mali", name: "Mali Empire", start: 1235, end: 1600, color: "#e8b464",
    center: [-5, 15], note: "Sahelian gold and salt trade, with Timbuktu as a centre of learning.",
    polygon: [[-17, 20], [-2, 22], [8, 16], [2, 10], [-10, 10], [-17, 14]],
  },
  {
    id: "inca", name: "Inca Empire", start: 1438, end: 1533, color: "#e8b464",
    center: [-72, -18], note: "Andean road system and administrative knotted-cord records, without a market currency.",
    polygon: [[-80, -2], [-74, -2], [-70, -12], [-66, -20], [-70, -32], [-75, -28], [-78, -16]],
  },
  {
    id: "aztec", name: "Aztec Triple Alliance", start: 1428, end: 1521, color: "#e8b464",
    center: [-99, 19], note: "A tribute alliance around the lakes of the Mexican highlands.",
    polygon: [[-105, 22], [-96, 21], [-92, 17], [-98, 15], [-104, 17]],
  },
  {
    id: "ottoman", name: "Ottoman Empire", start: 1299, end: 1922, color: "#e8b464",
    center: [33, 37], note: "Six centuries across Anatolia, the Balkans, the Levant and North Africa.",
    polygon: [[15, 45], [28, 46], [42, 42], [48, 34], [44, 28], [35, 30], [33, 22], [15, 27], [10, 35]],
  },
  {
    id: "ming", name: "Ming China", start: 1368, end: 1644, color: "#e8b464",
    center: [112, 33], note: "Restored imperial exams, a vast porcelain industry and ocean-going treasure fleets.",
    polygon: [[100, 42], [122, 41], [122, 24], [108, 20], [98, 28], [98, 36]],
  },
  {
    id: "mughal", name: "Mughal Empire", start: 1526, end: 1857, color: "#e8b464",
    center: [78, 25], note: "South Asian imperial court culture, architecture and a large textile economy.",
    polygon: [[66, 32], [82, 33], [92, 26], [88, 18], [78, 12], [70, 20]],
  },
  {
    id: "russian", name: "Russian Empire", start: 1721, end: 1917, color: "#e8b464",
    center: [85, 58], note: "A transcontinental state reaching from the Baltic to the Pacific.",
    polygon: [[25, 62], [50, 68], [90, 72], [140, 68], [170, 62], [160, 50], [120, 48], [80, 48], [50, 48], [28, 52]],
  },
];

/** Routes are stylised great-circle-ish polylines; the map splits them at the dateline. */
export const TRADE_ROUTES: TradeRoute[] = [
  {
    id: "silk", name: "Silk Road", start: -130, end: 1450,
    note: "Caravan relays carrying silk, horses, glass, paper and ideas between China and the Mediterranean.",
    points: [[108, 34], [94, 40], [76, 39], [67, 39], [62, 37], [44, 33], [36, 36], [29, 41], [12, 42]],
  },
  {
    id: "incense", name: "Incense Route", start: -700, end: 300,
    note: "Frankincense and myrrh moved from southern Arabia through Petra to Mediterranean ports.",
    points: [[49, 15], [44, 20], [38, 26], [35, 30], [34, 31]],
  },
  {
    id: "amber", name: "Amber Road", start: -500, end: 400,
    note: "Baltic amber travelled south through river valleys to the Adriatic.",
    points: [[21, 56], [18, 52], [14, 48], [13, 46]],
  },
  {
    id: "sahara", name: "Trans-Saharan Routes", start: 700, end: 1700,
    note: "Camel caravans exchanged West African gold and salt, books and scholars across the desert.",
    points: [[-3, 17], [-1, 22], [-4, 29], [-5, 34], [3, 35], [15, 30], [31, 30]],
  },
  {
    id: "monsoon", name: "Indian Ocean Monsoon Network", start: 200, end: 1600,
    note: "Seasonal winds linked East Africa, Arabia, India, South-East Asia and China.",
    points: [[-5, -8], [40, -10], [45, 13], [75, 11], [90, 8], [102, 2], [113, 23]],
  },
  {
    id: "hanse", name: "Hanseatic League", start: 1200, end: 1700,
    note: "Merchant towns pooled shipping and legal privileges around the Baltic and North Sea.",
    points: [[31, 58], [24, 57], [12, 54], [4, 52], [0, 51]],
  },
  {
    id: "spice", name: "Spice Route to Venice", start: 1300, end: 1700,
    note: "Pepper, cloves and nutmeg passed through many hands from the Moluccas to European tables.",
    points: [[127, -3], [102, 2], [80, 8], [75, 11], [45, 13], [40, 20], [32, 30], [12, 45]],
  },
  {
    id: "atlantic", name: "Atlantic Trade Winds", start: 1500, end: 1880,
    note: "Ocean crossings linked Europe, Africa and the Americas — including the forced transport of enslaved people.",
    points: [[-9, 39], [-17, 15], [-40, 5], [-70, 18], [-80, 25], [-40, 38], [-9, 39]],
  },
  {
    id: "galleon", name: "Manila Galleon", start: 1565, end: 1815,
    note: "Annual Pacific crossings exchanged Chinese silk and porcelain for American silver.",
    points: [[121, 14], [145, 20], [175, 30], [-165, 32], [-130, 25], [-100, 17]],
  },
  {
    id: "cable", name: "Telegraph & Cable Network", start: 1866, end: 2025,
    note: "Submarine cables compressed news and prices from weeks into minutes.",
    points: [[-10, 52], [-35, 48], [-53, 47], [-74, 40], [-70, 18], [-40, -5], [-10, -20], [15, -34], [50, -20], [75, 10], [103, 1], [121, 14]],
  },
  {
    id: "container", name: "Container Shipping Lanes", start: 1956, end: 2025,
    note: "Standardised boxes made global supply chains cheap enough to be invisible.",
    points: [[121, 31], [104, 1], [80, 6], [45, 13], [32, 30], [4, 51]],
  },
];
