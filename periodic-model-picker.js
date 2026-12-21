/**
 * Antigravity Periodic Model Picker (v1.6.1)
 * Transforms Antigravity 2.0's native model selector popover into an interactive
 * 118-element Periodic Table model picker while keeping Orchestrator, Claude/GPT,
 * and native footer/submenu controls intact.
 *
 * Designed for chuanban-antigravity-theme-patch `user/custom.js` (also runs standalone
 * in preview.html and under Node test harnesses when __AG_PT_ENABLE_TEST_API__ is true).
 */
(function initPeriodicModelPicker(ctxArg, bootArg) {
  'use strict';

  var PLUGIN_VERSION = '1.6.1';
  var STORAGE_VIEW_KEY = 'ag_pt_view';
  var STORAGE_SCALE_KEY = 'ag_pt_scale_v2';
  var STORAGE_SKIN_KEY = 'ag_pt_skin';
  var STORAGE_ORCH_VIZ_KEY = 'ag_pt_orch_viz';
  var STORAGE_RECIPES_KEY = 'ag_pt_recipes_v1';
  var STORAGE_USAGE_KEY = 'ag_pt_usage_v1';
  var STORAGE_HEATMAP_KEY = 'ag_pt_heatmap';
  var STORAGE_DEX_KEY = 'ag_pt_dex_v1';
  var MAX_RECIPES = 3;
  var GLOBAL_CLEANUP_KEY = '__ag_periodic_picker_cleanup';
  var SKIN_ORDER = ['lab', 'mendeleev'];

  var g = typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {};
  var doc = typeof document !== 'undefined' ? document : null;

  // Complete 118-element IUPAC table with standard 18-column layout.
  // Rows 1-7: main table; Row 9: Lanthanides (cols 4-18); Row 10: Actinides (cols 4-18).
  // Rows 1-3, Cols 3-12 remain empty to form the Center Inspector Cavity.
  var RAW_ELEMENTS = [
    // Period 1
    [1, 'H', 'Hydrogen', '氢', '1.0080', 'nonmetal', 1, 1],
    [2, 'He', 'Helium', '氦', '4.0026', 'noble-gas', 1, 18],
    // Period 2
    [3, 'Li', 'Lithium', '锂', '6.9410', 'alkali-metal', 2, 1],
    [4, 'Be', 'Beryllium', '铍', '9.0122', 'alkaline-earth', 2, 2],
    [5, 'B', 'Boron', '硼', '10.811', 'metalloid', 2, 13],
    [6, 'C', 'Carbon', '碳', '12.011', 'nonmetal', 2, 14],
    [7, 'N', 'Nitrogen', '氮', '14.007', 'nonmetal', 2, 15],
    [8, 'O', 'Oxygen', '氧', '15.999', 'nonmetal', 2, 16],
    [9, 'F', 'Fluorine', '氟', '18.998', 'halogen', 2, 17],
    [10, 'Ne', 'Neon', '氖', '20.180', 'noble-gas', 2, 18],
    // Period 3
    [11, 'Na', 'Sodium', '钠', '22.990', 'alkali-metal', 3, 1],
    [12, 'Mg', 'Magnesium', '镁', '24.305', 'alkaline-earth', 3, 2],
    [13, 'Al', 'Aluminum', '铝', '26.982', 'post-transition', 3, 13],
    [14, 'Si', 'Silicon', '硅', '28.085', 'metalloid', 3, 14],
    [15, 'P', 'Phosphorus', '磷', '30.974', 'nonmetal', 3, 15],
    [16, 'S', 'Sulfur', '硫', '32.065', 'nonmetal', 3, 16],
    [17, 'Cl', 'Chlorine', '氯', '35.453', 'halogen', 3, 17],
    [18, 'Ar', 'Argon', '氩', '39.948', 'noble-gas', 3, 18],
    // Period 4
    [19, 'K', 'Potassium', '钾', '39.098', 'alkali-metal', 4, 1],
    [20, 'Ca', 'Calcium', '钙', '40.078', 'alkaline-earth', 4, 2],
    [21, 'Sc', 'Scandium', '钪', '44.956', 'transition-metal', 4, 3],
    [22, 'Ti', 'Titanium', '钛', '47.867', 'transition-metal', 4, 4],
    [23, 'V', 'Vanadium', '钒', '50.942', 'transition-metal', 4, 5],
    [24, 'Cr', 'Chromium', '铬', '51.996', 'transition-metal', 4, 6],
    [25, 'Mn', 'Manganese', '锰', '54.938', 'transition-metal', 4, 7],
    [26, 'Fe', 'Iron', '铁', '55.845', 'transition-metal', 4, 8],
    [27, 'Co', 'Cobalt', '钴', '58.933', 'transition-metal', 4, 9],
    [28, 'Ni', 'Nickel', '镍', '58.693', 'transition-metal', 4, 10],
    [29, 'Cu', 'Copper', '铜', '63.546', 'transition-metal', 4, 11],
    [30, 'Zn', 'Zinc', '锌', '65.38', 'transition-metal', 4, 12],
    [31, 'Ga', 'Gallium', '镓', '69.723', 'post-transition', 4, 13],
    [32, 'Ge', 'Germanium', '锗', '72.630', 'metalloid', 4, 14],
    [33, 'As', 'Arsenic', '砷', '74.922', 'metalloid', 4, 15],
    [34, 'Se', 'Selenium', '硒', '78.971', 'nonmetal', 4, 16],
    [35, 'Br', 'Bromine', '溴', '79.904', 'halogen', 4, 17],
    [36, 'Kr', 'Krypton', '氪', '83.798', 'noble-gas', 4, 18],
    // Period 5
    [37, 'Rb', 'Rubidium', '铷', '85.468', 'alkali-metal', 5, 1],
    [38, 'Sr', 'Strontium', '锶', '87.62', 'alkaline-earth', 5, 2],
    [39, 'Y', 'Yttrium', '钇', '88.906', 'transition-metal', 5, 3],
    [40, 'Zr', 'Zirconium', '锆', '91.224', 'transition-metal', 5, 4],
    [41, 'Nb', 'Niobium', '铌', '92.906', 'transition-metal', 5, 5],
    [42, 'Mo', 'Molybdenum', '钼', '95.95', 'transition-metal', 5, 6],
    [43, 'Tc', 'Technetium', '锝', '98', 'transition-metal', 5, 7],
    [44, 'Ru', 'Ruthenium', '钌', '101.07', 'transition-metal', 5, 8],
    [45, 'Rh', 'Rhodium', '铑', '102.91', 'transition-metal', 5, 9],
    [46, 'Pd', 'Palladium', '钯', '106.42', 'transition-metal', 5, 10],
    [47, 'Ag', 'Silver', '银', '107.87', 'transition-metal', 5, 11],
    [48, 'Cd', 'Cadmium', '镉', '112.41', 'transition-metal', 5, 12],
    [49, 'In', 'Indium', '铟', '114.82', 'post-transition', 5, 13],
    [50, 'Sn', 'Tin', '锡', '118.71', 'post-transition', 5, 14],
    [51, 'Sb', 'Antimony', '锑', '121.76', 'metalloid', 5, 15],
    [52, 'Te', 'Tellurium', '碲', '127.60', 'metalloid', 5, 16],
    [53, 'I', 'Iodine', '碘', '126.90', 'halogen', 5, 17],
    [54, 'Xe', 'Xenon', '氙', '131.29', 'noble-gas', 5, 18],
    // Period 6 (57-71 in Lanthanides row 9)
    [55, 'Cs', 'Cesium', '铯', '132.91', 'alkali-metal', 6, 1],
    [56, 'Ba', 'Barium', '钡', '137.33', 'alkaline-earth', 6, 2],
    [57, 'La', 'Lanthanum', '镧', '138.91', 'lanthanide', 9, 4],
    [58, 'Ce', 'Cerium', '铈', '140.12', 'lanthanide', 9, 5],
    [59, 'Pr', 'Praseodymium', '镨', '140.91', 'lanthanide', 9, 6],
    [60, 'Nd', 'Neodymium', '钕', '144.24', 'lanthanide', 9, 7],
    [61, 'Pm', 'Promethium', '钷', '145', 'lanthanide', 9, 8],
    [62, 'Sm', 'Samarium', '钐', '150.36', 'lanthanide', 9, 9],
    [63, 'Eu', 'Europium', '铕', '151.96', 'lanthanide', 9, 10],
    [64, 'Gd', 'Gadolinium', '钆', '157.25', 'lanthanide', 9, 11],
    [65, 'Tb', 'Terbium', '铽', '158.93', 'lanthanide', 9, 12],
    [66, 'Dy', 'Dysprosium', '镝', '162.50', 'lanthanide', 9, 13],
    [67, 'Ho', 'Holmium', '钬', '164.93', 'lanthanide', 9, 14],
    [68, 'Er', 'Erbium', '铒', '167.26', 'lanthanide', 9, 15],
    [69, 'Tm', 'Thulium', '铥', '168.93', 'lanthanide', 9, 16],
    [70, 'Yb', 'Ytterbium', '镱', '173.05', 'lanthanide', 9, 17],
    [71, 'Lu', 'Lutetium', '镥', '174.97', 'lanthanide', 9, 18],
    [72, 'Hf', 'Hafnium', '铪', '178.49', 'transition-metal', 6, 4],
    [73, 'Ta', 'Tantalum', '钽', '180.95', 'transition-metal', 6, 5],
    [74, 'W', 'Tungsten', '钨', '183.84', 'transition-metal', 6, 6],
    [75, 'Re', 'Rhenium', '铼', '186.21', 'transition-metal', 6, 7],
    [76, 'Os', 'Osmium', '锇', '190.23', 'transition-metal', 6, 8],
    [77, 'Ir', 'Iridium', '铱', '192.22', 'transition-metal', 6, 9],
    [78, 'Pt', 'Platinum', '铂', '195.08', 'transition-metal', 6, 10],
    [79, 'Au', 'Gold', '金', '196.97', 'transition-metal', 6, 11],
    [80, 'Hg', 'Mercury', '汞', '200.59', 'transition-metal', 6, 12],
    [81, 'Tl', 'Thallium', '铊', '204.38', 'post-transition', 6, 13],
    [82, 'Pb', 'Lead', '铅', '207.2', 'post-transition', 6, 14],
    [83, 'Bi', 'Bismuth', '铋', '208.98', 'post-transition', 6, 15],
    [84, 'Po', 'Polonium', '钋', '209', 'metalloid', 6, 16],
    [85, 'At', 'Astatine', '砹', '210', 'halogen', 6, 17],
    [86, 'Rn', 'Radon', '氡', '222', 'noble-gas', 6, 18],
    // Period 7 (89-103 in Actinides row 10)
    [87, 'Fr', 'Francium', '钫', '223', 'alkali-metal', 7, 1],
    [88, 'Ra', 'Radium', '镭', '226', 'alkaline-earth', 7, 2],
    [89, 'Ac', 'Actinium', '锕', '227', 'actinide', 10, 4],
    [90, 'Th', 'Thorium', '钍', '232.04', 'actinide', 10, 5],
    [91, 'Pa', 'Protactinium', '镤', '231.04', 'actinide', 10, 6],
    [92, 'U', 'Uranium', '铀', '238.03', 'actinide', 10, 7],
    [93, 'Np', 'Neptunium', '镎', '237', 'actinide', 10, 8],
    [94, 'Pu', 'Plutonium', '钚', '244', 'actinide', 10, 9],
    [95, 'Am', 'Americium', '镅', '243', 'actinide', 10, 10],
    [96, 'Cm', 'Curium', '锔', '247', 'actinide', 10, 11],
    [97, 'Bk', 'Berkelium', '锫', '247', 'actinide', 10, 12],
    [98, 'Cf', 'Californium', '锎', '251', 'actinide', 10, 13],
    [99, 'Es', 'Einsteinium', '锿', '252', 'actinide', 10, 14],
    [100, 'Fm', 'Fermium', '镄', '257', 'actinide', 10, 15],
    [101, 'Md', 'Mendelevium', '钔', '258', 'actinide', 10, 16],
    [102, 'No', 'Nobelium', '锘', '259', 'actinide', 10, 17],
    [103, 'Lr', 'Lawrencium', '铹', '266', 'actinide', 10, 18],
    [104, 'Rf', 'Rutherfordium', '𬬻', '267', 'transition-metal', 7, 4],
    [105, 'Db', 'Dubnium', '𬭊', '268', 'transition-metal', 7, 5],
    [106, 'Sg', 'Seaborgium', '𬭳', '269', 'transition-metal', 7, 6],
    [107, 'Bh', 'Bohrium', '𬭛', '270', 'transition-metal', 7, 7],
    [108, 'Hs', 'Hassium', '𬭶', '277', 'transition-metal', 7, 8],
    [109, 'Mt', 'Meitnerium', '鿏', '278', 'transition-metal', 7, 9],
    [110, 'Ds', 'Darmstadtium', '𫟼', '281', 'transition-metal', 7, 10],
    [111, 'Rg', 'Roentgenium', '𬬭', '282', 'transition-metal', 7, 11],
    [112, 'Cn', 'Copernicium', '鿔', '285', 'transition-metal', 7, 12],
    [113, 'Nh', 'Nihonium', '鿭', '286', 'post-transition', 7, 13],
    [114, 'Fl', 'Flerovium', '𫓧', '289', 'post-transition', 7, 14],
    [115, 'Mc', 'Moscovium', '镆', '290', 'post-transition', 7, 15],
    [116, 'Lv', 'Livermorium', '𫟷', '293', 'post-transition', 7, 16],
    [117, 'Ts', 'Tennessine', '鿬', '294', 'halogen', 7, 17],
    [118, 'Og', 'Oganesson', '鿫', '294', 'noble-gas', 7, 18]
  ];

  var ELEMENTS = RAW_ELEMENTS.map(function (row) {
    return {
      z: row[0],
      sym: row[1],
      en: row[2],
      zh: row[3],
      mass: row[4],
      cat: row[5],
      row: row[6],
      col: row[7]
    };
  });

  var ELEMENTS_BY_Z = Object.create(null);
  var ELEMENTS_BY_SYM = Object.create(null);
  var ELEMENTS_BY_NAME = Object.create(null);
  var ELEMENTS_BY_ZH = Object.create(null);
  var ENGLISH_NAME_LIST = [];

  for (var i = 0; i < ELEMENTS.length; i++) {
    var elItem = ELEMENTS[i];
    ELEMENTS_BY_Z[elItem.z] = elItem;
    ELEMENTS_BY_SYM[elItem.sym.toLowerCase()] = elItem;
    ELEMENTS_BY_NAME[elItem.en.toLowerCase()] = elItem;
    ELEMENTS_BY_ZH[elItem.zh] = elItem;
    ENGLISH_NAME_LIST.push(elItem.en.toLowerCase());
  }

  function formatAtomicMass(mass) {
    var s = String(mass === null || mass === undefined ? '' : mass).trim();
    if (!s) return '';
    if (/^\d+$/.test(s)) return '[' + s + ']';
    var num = Number(s);
    if (isFinite(num) && num > 0) {
      return num.toPrecision(5);
    }
    return s;
  }

  var AUFBAU_SUBSHELLS = [
    [1, 2],
    [2, 2],
    [2, 6],
    [3, 2],
    [3, 6],
    [4, 2],
    [3, 10],
    [4, 6],
    [5, 2],
    [4, 10],
    [5, 6],
    [6, 2],
    [4, 14],
    [5, 10],
    [6, 6],
    [7, 2],
    [5, 14],
    [6, 10],
    [7, 6]
  ];

  var SHELL_EXCEPTIONS = {
    24: [2, 8, 13, 1],
    29: [2, 8, 18, 1],
    41: [2, 8, 18, 12, 1],
    42: [2, 8, 18, 13, 1],
    44: [2, 8, 18, 15, 1],
    45: [2, 8, 18, 16, 1],
    46: [2, 8, 18, 18],
    47: [2, 8, 18, 18, 1],
    57: [2, 8, 18, 18, 9, 2],
    58: [2, 8, 18, 19, 9, 2],
    64: [2, 8, 18, 25, 9, 2],
    78: [2, 8, 18, 32, 17, 1],
    79: [2, 8, 18, 32, 18, 1],
    89: [2, 8, 18, 32, 18, 9, 2],
    90: [2, 8, 18, 32, 18, 10, 2],
    91: [2, 8, 18, 32, 20, 9, 2],
    92: [2, 8, 18, 32, 21, 9, 2],
    93: [2, 8, 18, 32, 22, 9, 2],
    96: [2, 8, 18, 32, 25, 9, 2],
    103: [2, 8, 18, 32, 32, 8, 3]
  };

  function getElectronShells(z) {
    var num = parseInt(z, 10);
    if (!num || num < 1) return [];
    if (SHELL_EXCEPTIONS[num]) return SHELL_EXCEPTIONS[num].slice();
    var rem = num;
    var shells = [];
    for (var s = 0; s < AUFBAU_SUBSHELLS.length && rem > 0; s++) {
      var n = AUFBAU_SUBSHELLS[s][0];
      var cap = AUFBAU_SUBSHELLS[s][1];
      var add = rem > cap ? cap : rem;
      shells[n - 1] = (shells[n - 1] || 0) + add;
      rem -= add;
    }
    return shells;
  }

  // Authentic visible atomic emission wavelengths (nm, 380-720nm) for elements 1-18 and iconic heavy elements
  var ELEMENT_EMISSION_NM = {
    1: [410, 434, 486, 656],
    2: [447, 471, 492, 502, 588, 668],
    3: [460, 610, 671],
    4: [457, 467, 527],
    5: [412, 494, 519, 548],
    6: [427, 477, 505, 538, 658],
    7: [400, 463, 500, 568, 648],
    8: [437, 533, 616, 645],
    9: [624, 635, 686, 704],
    10: [540, 585, 603, 614, 627, 640, 651, 693],
    11: [589, 590],
    12: [470, 517, 518, 553],
    13: [396, 466, 559, 624],
    14: [413, 505, 598, 635],
    15: [460, 525, 543, 604],
    16: [416, 469, 545, 564, 675],
    17: [479, 489, 522, 542],
    18: [416, 420, 451, 470, 697],
    19: [404, 580, 694],
    20: [423, 559, 616, 644],
    22: [453, 498, 521, 586],
    24: [425, 429, 521, 541],
    26: [438, 496, 527, 533, 619],
    27: [412, 453, 487, 548],
    28: [440, 471, 508, 548],
    29: [511, 515, 522, 578],
    30: [468, 472, 481, 636],
    36: [432, 450, 557, 587],
    37: [420, 422, 630, 707],
    38: [408, 461, 641, 688],
    47: [421, 521, 547],
    48: [468, 480, 509, 644],
    53: [467, 516, 546, 608],
    54: [450, 467, 484, 529, 687],
    55: [456, 459, 621, 672],
    56: [455, 493, 554, 614, 650],
    74: [401, 429, 484, 505, 551],
    78: [444, 506, 530, 548],
    79: [479, 523, 584, 628],
    80: [405, 436, 546, 577, 579],
    82: [406, 501, 561, 666],
    86: [435, 508, 600, 705],
    88: [434, 468, 483, 645],
    92: [424, 434, 503, 549, 592]
  };

  function wavelengthToRgb(nm) {
    var w = Number(nm);
    var r = 0;
    var g = 0;
    var b = 0;
    if (w >= 380 && w < 440) {
      r = -(w - 440) / (440 - 380);
      b = 1;
    } else if (w >= 440 && w < 490) {
      g = (w - 440) / (490 - 440);
      b = 1;
    } else if (w >= 490 && w < 510) {
      g = 1;
      b = -(w - 510) / (510 - 490);
    } else if (w >= 510 && w < 580) {
      r = (w - 510) / (580 - 510);
      g = 1;
    } else if (w >= 580 && w < 645) {
      r = 1;
      g = -(w - 645) / (645 - 580);
    } else if (w >= 645 && w <= 740) {
      r = 1;
    }
    var factor = 1;
    if (w >= 380 && w < 420) {
      factor = 0.35 + (0.65 * (w - 380)) / (420 - 380);
    } else if (w > 690 && w <= 740) {
      factor = 0.35 + (0.65 * (740 - w)) / (740 - 690);
    }
    var gamma = 0.8;
    var toByte = function (c) {
      return c <= 0 ? 0 : Math.min(255, Math.round(255 * Math.pow(c * factor, gamma)));
    };
    return 'rgb(' + toByte(r) + ', ' + toByte(g) + ', ' + toByte(b) + ')';
  }

  function getElementEmissionLines(z) {
    var num = parseInt(z, 10);
    if (!num || num < 1) return [450, 540, 620];
    if (ELEMENT_EMISSION_NM[num]) return ELEMENT_EMISSION_NM[num].slice();
    // Deterministic physically plausible spectral fingerprint for remaining elements
    var base = 408 + ((num * 37) % 92);
    var lines = [
      base,
      Math.min(698, base + 44 + ((num * 13) % 38)),
      Math.min(704, base + 108 + ((num * 23) % 52)),
      Math.min(710, base + 172 + ((num * 17) % 44))
    ];
    lines.sort(function (a, b) {
      return a - b;
    });
    return lines;
  }

  function getPrimaryEmissionColor(z) {
    var num = parseInt(z, 10);
    if (num === 10) return wavelengthToRgb(640);
    if (num === 1) return wavelengthToRgb(656);
    if (num === 6) return wavelengthToRgb(477);
    if (num === 2) return wavelengthToRgb(588);
    if (num === 11) return wavelengthToRgb(589);
    var lines = getElementEmissionLines(num);
    var pick = lines[Math.floor(lines.length / 2)] || 520;
    return wavelengthToRgb(pick);
  }

  function buildSpectrumGradient(linesNm) {
    var lines = (linesNm || []).slice().sort(function (a, b) {
      return a - b;
    });
    var bg = '#07090f';
    var stops = [bg + ' 0%'];
    var minNm = 380;
    var span = 340; // 380nm..720nm
    var halfW = lines.length >= 7 ? 0.95 : 1.35;
    for (var li = 0; li < lines.length; li++) {
      var nm = lines[li];
      var pct = Math.max(1.5, Math.min(98.5, ((nm - minNm) / span) * 100));
      var col = wavelengthToRgb(nm);
      var left = Math.max(0, pct - halfW).toFixed(2) + '%';
      var center = pct.toFixed(2) + '%';
      var right = Math.min(100, pct + halfW).toFixed(2) + '%';
      stops.push(bg + ' ' + left, col + ' ' + center, bg + ' ' + right);
    }
    stops.push(bg + ' 100%');
    return 'linear-gradient(90deg, ' + stops.join(', ') + ')';
  }

  // Exact IUPAC ground-state electron configurations with 20 experimental Aufbau exceptions
  var SUPERSCRIPT_DIGITS = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹'
  };

  function toSuperscriptNum(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return SUPERSCRIPT_DIGITS[d] || d;
    });
  }

  var AUFBAU_ORBITALS = [
    [1, 's', 2],
    [2, 's', 2],
    [2, 'p', 6],
    [3, 's', 2],
    [3, 'p', 6],
    [4, 's', 2],
    [3, 'd', 10],
    [4, 'p', 6],
    [5, 's', 2],
    [4, 'd', 10],
    [5, 'p', 6],
    [6, 's', 2],
    [4, 'f', 14],
    [5, 'd', 10],
    [6, 'p', 6],
    [7, 's', 2],
    [5, 'f', 14],
    [6, 'd', 10],
    [7, 'p', 6]
  ];

  var SUBSHELL_ORDER = { s: 0, p: 1, d: 2, f: 3 };
  var NOBLE_CORES = [
    { z: 86, label: '[Rn]', skipOrbitals: 15 },
    { z: 54, label: '[Xe]', skipOrbitals: 11 },
    { z: 36, label: '[Kr]', skipOrbitals: 8 },
    { z: 18, label: '[Ar]', skipOrbitals: 5 },
    { z: 10, label: '[Ne]', skipOrbitals: 3 }
  ];

  var CONFIG_EXCEPTIONS = {
    24: '[Ar] 3d⁵ 4s¹',
    29: '[Ar] 3d¹⁰ 4s¹',
    41: '[Kr] 4d⁴ 5s¹',
    42: '[Kr] 4d⁵ 5s¹',
    44: '[Kr] 4d⁷ 5s¹',
    45: '[Kr] 4d⁸ 5s¹',
    46: '[Kr] 4d¹⁰',
    47: '[Kr] 4d¹⁰ 5s¹',
    57: '[Xe] 5d¹ 6s²',
    58: '[Xe] 4f¹ 5d¹ 6s²',
    64: '[Xe] 4f⁷ 5d¹ 6s²',
    78: '[Xe] 4f¹⁴ 5d⁹ 6s¹',
    79: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹',
    89: '[Rn] 6d¹ 7s²',
    90: '[Rn] 6d² 7s²',
    91: '[Rn] 5f² 6d¹ 7s²',
    92: '[Rn] 5f³ 6d¹ 7s²',
    93: '[Rn] 5f⁴ 6d¹ 7s²',
    96: '[Rn] 5f⁷ 6d¹ 7s²',
    103: '[Rn] 5f¹⁴ 7s² 7p¹'
  };

  function getElectronConfig(z) {
    var num = parseInt(z, 10);
    if (!num || num < 1 || num > 118) return '';
    if (CONFIG_EXCEPTIONS[num]) return CONFIG_EXCEPTIONS[num];

    var coreLabel = '';
    var startIdx = 0;
    var rem = num;
    if (num > 10) {
      for (var ci = 0; ci < NOBLE_CORES.length; ci++) {
        if (num > NOBLE_CORES[ci].z) {
          coreLabel = NOBLE_CORES[ci].label;
          startIdx = NOBLE_CORES[ci].skipOrbitals;
          rem = num - NOBLE_CORES[ci].z;
          break;
        }
      }
    }

    var terms = [];
    for (var oi = startIdx; oi < AUFBAU_ORBITALS.length && rem > 0; oi++) {
      var orb = AUFBAU_ORBITALS[oi];
      var occ = rem > orb[2] ? orb[2] : rem;
      terms.push({ n: orb[0], l: orb[1], occ: occ });
      rem -= occ;
    }

    terms.sort(function (a, b) {
      if (a.n !== b.n) return a.n - b.n;
      return SUBSHELL_ORDER[a.l] - SUBSHELL_ORDER[b.l];
    });

    var formatted = terms.map(function (tm) {
      return tm.n + tm.l + toSuperscriptNum(tm.occ);
    });
    return coreLabel ? coreLabel + ' ' + formatted.join(' ') : formatted.join(' ');
  }

  // Pauling electronegativity for all 118 elements (0 = not applicable / unmeasured)
  var ELEMENT_ELECTRONEGATIVITY = [
    2.2, 0,
    0.98, 1.57, 2.04, 2.55, 3.04, 3.44, 3.98, 0,
    0.93, 1.31, 1.61, 1.9, 2.19, 2.58, 3.16, 0,
    0.82, 1.0, 1.36, 1.54, 1.63, 1.66, 1.55, 1.83, 1.88, 1.91, 1.9, 1.65, 1.81, 2.01, 2.18, 2.55, 2.96, 3.0,
    0.82, 0.95, 1.22, 1.33, 1.6, 2.16, 1.9, 2.2, 2.28, 2.2, 1.93, 1.69, 1.78, 1.96, 2.05, 2.1, 2.66, 2.6,
    0.79, 0.89,
    1.1, 1.12, 1.13, 1.14, 1.13, 1.17, 1.2, 1.2, 1.1, 1.22, 1.23, 1.24, 1.25, 1.1, 1.27,
    1.3, 1.5, 2.36, 1.9, 2.2, 2.2, 2.28, 2.54, 2.0, 1.62, 2.33, 2.02, 2.0, 2.2, 2.2,
    0.7, 0.9,
    1.1, 1.3, 1.5, 1.38, 1.36, 1.28, 1.13, 1.28, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  ];

  // Historical discovery year for all 118 elements (0 = known since antiquity)
  var ELEMENT_DISCOVERY_YEAR = [
    1766, 1868,
    1817, 1797, 1808, 0, 1772, 1774, 1886, 1898,
    1807, 1755, 1825, 1824, 1669, 0, 1774, 1894,
    1807, 1808, 1879, 1791, 1801, 1797, 1774, 0, 1735, 1751, 0, 0, 1875, 1886, 1250, 1817, 1826, 1898,
    1861, 1790, 1794, 1789, 1801, 1781, 1937, 1844, 1803, 1803, 0, 1817, 1863, 0, 0, 1782, 1811, 1898,
    1860, 1808,
    1839, 1803, 1885, 1885, 1945, 1879, 1901, 1880, 1843, 1886, 1878, 1843, 1879, 1878, 1907,
    1923, 1802, 1783, 1925, 1803, 1803, 1735, 0, 0, 1861, 0, 1753, 1898, 1940, 1900,
    1939, 1898,
    1899, 1829, 1913, 1789, 1940, 1940, 1944, 1944, 1949, 1950, 1952, 1952, 1955, 1958, 1961,
    1964, 1968, 1974, 1981, 1984, 1982, 1994, 1994, 1996, 2003, 1998, 2003, 2000, 2010, 2002
  ];

  var GAS_ELEMENTS = { 1: 1, 2: 1, 7: 1, 8: 1, 9: 1, 10: 1, 17: 1, 18: 1, 36: 1, 54: 1, 86: 1 };
  var LIQUID_ELEMENTS = { 35: 1, 80: 1 };

  var ELEMENT_ARCHIVE_NOTES = {
    1: { zh: '宇宙最轻元素 · 巴尔末四线光谱', en: 'Lightest element · 4-line Balmer spectrum' },
    2: { zh: '超流稀有气体 · 第一周期满壳层', en: 'Superfluid noble gas · filled 1s shell' },
    3: { zh: '最轻碱金属 · 密度最低的固态单质元素', en: 'Lightest alkali metal · lowest-density solid element' },
    6: { zh: '四价共价骨架 · 金刚石与石墨核心', en: 'Tetravalent backbone · diamond & graphite' },
    7: { zh: '三键稳态双原子气 · 地球大气占比 78%', en: 'Triple-bonded diatomic gas · 78% of Earth’s atmosphere' },
    8: { zh: '强电负性助燃元素 · 地壳中质量分数最高', en: 'Electronegative oxidizer · most abundant in Earth’s crust' },
    9: { zh: '鲍林电负性之冠（3.98）· 化学活性最强卤素', en: 'Peak Pauling electronegativity (3.98) · most reactive halogen' },
    10: { zh: '高电离能霓虹气 · 橙红特征谱线', en: 'High-ionization neon · orange-red lines' },
    11: { zh: '标志性 589nm 双黄谱线 · 典型活泼碱金属', en: 'Iconic 589 nm yellow doublet · reactive alkali metal' },
    14: { zh: '地壳第二丰富元素 · 现代半导体集成电路基石', en: 'Second most abundant crustal element · semiconductor bedrock' },
    17: { zh: '黄绿色双原子卤素 · 强氧化性与水处理消毒元素', en: 'Yellow-green halogen · strong oxidizer & purifier' },
    18: { zh: '第三周期惰性保护气体 · 大气中第三丰富气体', en: 'Period-3 noble shielding gas · third most abundant air gas' },
    22: { zh: '高比强度耐蚀过渡金属 · 航空航天结构核心', en: 'High strength-to-weight transition metal · aerospace alloy' },
    26: { zh: '核结合能峰值元素 · 恒星聚变终点与地核主体', en: 'Peak nuclear binding energy · stellar fusion endpoint' },
    29: { zh: '高导电导热紫红金属 · 人类最早冶炼的金属之一', en: 'High-conductivity metal · among earliest smelted metals' },
    47: { zh: '金属导电与光学反射率之冠 · 延展性极佳贵金属', en: 'Peak electrical & optical conductivity among metals' },
    74: { zh: '全元素最高熔点（3422°C）· 高密度难熔金属', en: 'Highest melting point of all elements (3422°C)' },
    78: { zh: '高稳定贵金属催化剂 · 极强耐腐蚀性', en: 'Chemically inert noble metal · premier catalyst' },
    79: { zh: '相对论效应铸就金黄光泽 · 延展性最高贵金属', en: 'Relativistic golden luster · most malleable noble metal' },
    80: { zh: '常温唯一液态金属 · 低熔点重金属单质', en: 'Sole metal liquid at standard room temperature' },
    92: { zh: '自然界最重原生元素之一 · 核裂变关键重核', en: 'Among heaviest primordial elements · key fission nuclide' },
    101: { zh: '1955 年伯克利合成 · 为纪念周期律发现者门捷列夫而冠名', en: 'Synthesized 1955 at Berkeley · named for Dmitri Mendeleev' },
    118: { zh: '第 7 周期末席人工超重元素 · 半衰期约 0.7 毫秒', en: 'Period-7 superheavy finale · ~0.7 ms half-life' }
  };

  // Official Gemini element model chronicles (active, retired & restricted)
  var MODEL_CHRONICLES = {
    1: {
      model: 'Gemini 4 Hydrogen',
      released: '2026-11-12',
      retired: '',
      status: 'active',
      zh: '2026-11-12 发布 · Gemini 4 轻量高速执行模型',
      en: 'Released 2026-11-12 · Fast lightweight Gemini 4 model'
    },
    2: {
      model: 'Gemini Helium',
      released: '2026-12-18',
      retired: '',
      status: 'active',
      zh: '2026-12-18 发布 · 高效轻量与高吞吐执行模型',
      en: 'Released 2026-12-18 · High-efficiency fast execution model'
    },
    6: {
      model: 'Gemini 4 Carbon',
      released: '2026-11-10',
      retired: '',
      status: 'active',
      zh: '2026-11-10 发布 · Gemini 4 长程深度推理模型',
      en: 'Released 2026-11-10 · Heavy long-horizon reasoning model'
    },
    10: {
      model: 'Gemini 4 Neon',
      released: '2026-11-18',
      retired: '',
      status: 'active',
      zh: '2026-11-18 发布 · Gemini 4 均衡前沿推理主力',
      en: 'Released 2026-11-18 · Balanced frontier reasoning model'
    },
    18: {
      model: 'Gemini 4 Argon',
      released: '2026-09-30',
      ga: '2026-10-13',
      retired: '2026-12-15',
      status: 'retired',
      successor: 'Carbon',
      zh: '2026-09-30 首发 → 2026-12-15 下线 · 由 Carbon 接替',
      en: '2026-09-30 → Retired 2026-12-15 · Succeeded by Carbon',
      zhDetail: '2026-09-30 首发（10-13 公测）→ 2026-12-15 下线，由 Carbon 接替',
      enDetail: 'Released 2026-09-30 (GA Oct 13) → Retired 2026-12-15 (succeeded by Carbon)'
    },
    22: {
      model: 'Gemini Titanium',
      released: '2026-12-16',
      retired: '',
      status: 'restricted',
      program: 'Fairwind Beacon',
      zh: '2026-12-16 发布 · Fairwind Beacon 安全防御专用',
      en: '2026-12-16 · Fairwind Beacon cyber defense',
      zhDetail: '2026-12-16 发布 · 网络安全防御专用模型，仅通过 Fairwind Beacon 定向开放（不面向公众）',
      enDetail: 'Released 2026-12-16 · Frontier cybersecurity model restricted to vetted Fairwind Beacon partners'
    }
  };

  var MENDELEEV_EPONYM_Z = 101;

  function getElementChronicle(z, lang) {
    var num = parseInt(z, 10);
    var rec = MODEL_CHRONICLES[num];
    if (!rec) return null;
    var zh = lang === 'zh';
    return {
      z: num,
      model: rec.model,
      released: rec.released,
      ga: rec.ga || '',
      retired: rec.retired || '',
      status: rec.status,
      successor: rec.successor || '',
      program: rec.program || '',
      summary: zh ? rec.zh : rec.en,
      detail: zh ? rec.zhDetail || rec.zh : rec.enDetail || rec.en
    };
  }

  function formatCompactChronicleMonth(isoDate) {
    var s = String(isoDate || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      return s.slice(0, 4) + '.' + s.slice(5, 7);
    }
    return s;
  }

  function isMendeleevEponym(z) {
    return parseInt(z, 10) === MENDELEEV_EPONYM_Z;
  }

  function formatShortChronicleSpan(released, retired) {
    var a = String(released || '');
    var b = String(retired || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b)) {
      if (a.slice(0, 4) === b.slice(0, 4)) {
        return a.slice(5, 7) + '.' + a.slice(8, 10) + '–' + b.slice(5, 7) + '.' + b.slice(8, 10);
      }
      return a.slice(2, 7).replace('-', '.') + '–' + b.slice(2, 7).replace('-', '.');
    }
    return a && b ? a + '–' + b : a || b;
  }

  function formatCompactChronicleRange(released, retired) {
    var a = String(released || '');
    var b = String(retired || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b)) {
      if (a.slice(0, 4) === b.slice(0, 4)) {
        return a.slice(0, 4) + '.' + a.slice(5, 7) + '–' + b.slice(5, 7);
      }
      return a.slice(0, 7).replace('-', '.') + '–' + b.slice(0, 7).replace('-', '.');
    }
    return a && b ? a + '–' + b : a || b;
  }

  // Historical 1869-style Russian Cyrillic element names (standard Windows Cyrillic glyphs)
  var ELEMENT_RU_NAMES = [
    'Водородъ', 'Гелий',
    'Литий', 'Бериллий', 'Боръ', 'Углеродъ', 'Азотъ', 'Кислородъ', 'Фторъ', 'Неонъ',
    'Натрий', 'Магний', 'Алюминий', 'Кремний', 'Фосфоръ', 'Сера', 'Хлоръ', 'Аргонъ',
    'Калий', 'Кальций', 'Скандий', 'Титанъ', 'Ванадий', 'Хромъ', 'Марганецъ', 'Железо', 'Кобальтъ', 'Никель', 'Медь', 'Цинкъ', 'Галлий', 'Германий', 'Мышьякъ', 'Селенъ', 'Бромъ', 'Криптонъ',
    'Рубидий', 'Стронций', 'Иттрий', 'Цирконий', 'Ниобий', 'Молибденъ', 'Технеций', 'Рутений', 'Родий', 'Палладий', 'Серебро', 'Кадмий', 'Индий', 'Олово', 'Сурьма', 'Теллуръ', 'Иодъ', 'Ксенонъ',
    'Цезий', 'Барий',
    'Лантанъ', 'Церий', 'Празеодимъ', 'Неодимъ', 'Прометий', 'Самарий', 'Европий', 'Гадолиний', 'Тербий', 'Диспрозий', 'Гольмий', 'Эрбий', 'Тулий', 'Иттербий', 'Лютеций',
    'Гафний', 'Танталъ', 'Вольфрамъ', 'Рений', 'Осмий', 'Иридий', 'Платина', 'Золото', 'Ртуть', 'Таллий', 'Свинецъ', 'Висмутъ', 'Полоний', 'Астатъ', 'Радонъ',
    'Франций', 'Радий',
    'Актиний', 'Торий', 'Протактиний', 'Уранъ', 'Нептуний', 'Плутоний', 'Америций', 'Кюрий', 'Берклий', 'Калифорний', 'Эйнштейний', 'Фермий', 'Менделевий', 'Нобелий', 'Лоуренсий',
    'Резерфордий', 'Дубний', 'Сиборгий', 'Борий', 'Хассий', 'Мейтнерий', 'Дармштадтий', 'Рентгений', 'Коперниций', 'Нихоний', 'Флеровий', 'Московий', 'Ливерморий', 'Теннессинъ', 'Оганесонъ'
  ];

  function getElementRuName(z) {
    var num = parseInt(z, 10);
    if (!num || num < 1 || num > ELEMENT_RU_NAMES.length) return '';
    return ELEMENT_RU_NAMES[num - 1] || '';
  }

  function getElementPhase(z, lang) {
    var num = parseInt(z, 10);
    var zh = lang === 'zh';
    if (GAS_ELEMENTS[num]) return zh ? '气态' : 'Gas';
    if (LIQUID_ELEMENTS[num]) return zh ? '液态' : 'Liquid';
    if (num >= 104) return zh ? '人工合成' : 'Synthetic';
    return zh ? '固态' : 'Solid';
  }

  function getElementArchiveMeta(z, lang) {
    var num = parseInt(z, 10);
    var el = ELEMENTS_BY_Z[num];
    if (!el) return null;
    var zh = lang === 'zh';
    var enVal = ELEMENT_ELECTRONEGATIVITY[num - 1];
    var yearVal = ELEMENT_DISCOVERY_YEAR[num - 1];
    var catInfo = CATEGORY_META[el.cat] || { zh: el.cat, en: el.cat };
    var curated = ELEMENT_ARCHIVE_NOTES[num];
    var note = curated
      ? zh
        ? curated.zh
        : curated.en
      : zh
        ? '第 ' + el.row + ' 周期 · ' + catInfo.zh + '，含 ' + getElectronShells(num).length + ' 层电子壳层'
        : 'Period ' + el.row + ' · ' + catInfo.en + ' with ' + getElectronShells(num).length + ' electron shells';
    return {
      z: num,
      ru: getElementRuName(num),
      config: getElectronConfig(num),
      electronegativity: enVal > 0 ? enVal.toFixed(2) : '—',
      year: yearVal > 0 ? String(yearVal) : zh ? '古代' : 'Ancient',
      phase: getElementPhase(num, lang),
      linesNm: getElementEmissionLines(num),
      primaryColor: getPrimaryEmissionColor(num),
      note: note
    };
  }

  // Common British/American chemical spelling variants
  var SPELLING_ALIASES = {
    aluminum: 13,
    aluminium: 13,
    cesium: 55,
    caesium: 55,
    sulfur: 16,
    sulphur: 16
  };
  Object.keys(SPELLING_ALIASES).forEach(function (alias) {
    var target = ELEMENTS_BY_Z[SPELLING_ALIASES[alias]];
    if (target) {
      ELEMENTS_BY_NAME[alias] = target;
      if (ENGLISH_NAME_LIST.indexOf(alias) === -1) {
        ENGLISH_NAME_LIST.push(alias);
      }
    }
  });

  // Match longer element names first so no substring shadow is possible
  ENGLISH_NAME_LIST.sort(function (a, b) {
    return b.length - a.length;
  });

  var ELEMENT_EN_REGEX = new RegExp('\\b(' + ENGLISH_NAME_LIST.join('|') + ')\\b', 'i');
  var ZH_GEMINI_ELEMENT_REGEX =
    /Gemini\s+(?:[\d.]+\s*)?([氢氦锂铍硼碳氮氧氟氖钠镁铝硅磷硫氯氩钾钙钪钛钒铬锰铁钴镍铜锌镓锗砷硒溴氪铷锶钇锆铌钼锝钌铑钯银镉铟锡锑碲碘氙铯钡镧铈镨钕钷钐铕钆铽镝钬铒铥镱镥铪钽钨铼锇铱铂金汞铊铅铋钋砹氡钫镭锕钍镤铀镎钚镅锔锫锎锿镄钔锘铹])/i;

  var CATEGORY_META = {
    'nonmetal': { zh: '非金属', en: 'Reactive Nonmetal' },
    'noble-gas': { zh: '稀有气体', en: 'Noble Gas' },
    'alkali-metal': { zh: '碱金属', en: 'Alkali Metal' },
    'alkaline-earth': { zh: '碱土金属', en: 'Alkaline Earth' },
    'metalloid': { zh: '类金属', en: 'Metalloid' },
    'halogen': { zh: '卤素', en: 'Halogen' },
    'transition-metal': { zh: '过渡金属', en: 'Transition Metal' },
    'post-transition': { zh: '贫金属', en: 'Post-Transition' },
    'lanthanide': { zh: '镧系元素', en: 'Lanthanide' },
    'actinide': { zh: '锕系元素', en: 'Actinide' }
  };

  var I18N = {
    zh: {
      title: '模型元素周期表',
      unlockedSuffix: '已解锁',
      scaleCompact: '1–18',
      scaleFull: '1–118',
      viewPeriodic: '周期表',
      viewList: '列表',
      dockTitle: '编排器与其他模型',
      badgeNew: '新',
      badgeActive: '当前使用',
      badgeUnlocked: '已解锁',
      badgeLocked: '未解锁',
      badgeRetired: '已下线',
      badgeRestricted: '受限开放',
      badgeMendeleev: '✦ 门捷列夫冠名',
      badgeOrchestrator: '编排器',
      elementSub: function (el, catLabel) {
        return '第 ' + el.z + ' 号元素 · ' + el.zh + ' (' + el.en + ') · ' + catLabel + ' · ' + formatAtomicMass(el.mass);
      },
      hintSubmenu: '左键切换模型 · 右键选择思考深度',
      hintActiveSubmenu: '当前使用 · 右键调整思考深度',
      hintDirect: '左键切换为此模型',
      hintActive: '当前正在使用此模型',
      hintLocked: '暂未在当前账户模型列表中开放',
      hintNonElement: '非元素周期表系列模型',
      effortMenuTitle: '思考深度',
      orchMenuTitle: '编排模型',
      effortDrillTitle: '选择思考深度',
      effortBack: '← 返回',
      effortLoading: '正在读取思考深度…',
      effortEmpty: '此模型暂不支持调整思考深度',
      effortDirectBtn: '切换为此模型',
      lanthanideLabel: '镧系',
      actinideLabel: '锕系',
      placeholder57: '57–71',
      placeholder89: '89–103',
      noElementSelected: '悬停任意元素查看详情',
      skinLab: '⚗ 实验室',
      skinMendeleev: '📜 1869 手稿',
      skinTitle: '切换主题皮肤（暗夜实验室 / 门捷列夫 1869 牛皮纸手稿）',
      archiveOpen: '档案',
      archiveBack: '← 模型',
      archiveTitle: '按 Tab 或点击翻转物理档案',
      archiveConfig: '排布',
      archiveEn: '电负性',
      archivePhase: '物态',
      archiveYear: '发现',
      orchToggleTitle: '点击切换：分子键合图 / 化学式',
      recipePinTitle: '钉选为快捷配方',
      recipeUnpinTitle: '取消钉选配方',
      recipeDelTitle: '左键一键切换 · 右键或点 × 移除',
      recipeRestore: '＋ 恢复默认配方',
      recipeUnavailable: '当前账户模型列表暂不可用',
      kbEnter: 'Enter 切换',
      kbEsc: 'Esc 清除',
      kbLocked: '未解锁',
      kbNoMatch: '无匹配元素或模型',
      heatmapBtn: '☢ 热力',
      heatmapTitle: '切换纯本地使用热力图（仅浏览器本地计数，不联网）',
      heatmapEmpty: '☢ 尚未记录切换 · 切几次模型即可点亮个人算力热力图',
      heatmapTotal: function (n) {
        return '本地 ' + n + ' 次';
      },
      heatmapReset: '清空',
      dexArchiveLabel: '收录',
      chronicleShipLabel: '发布',
      chronicleSpanLabel: '服役',
      chronicleRestrictedLabel: '受限',
      mendeleevArchiveLabel: '冠名',
      mendeleevArchiveVal: '门捷列夫',
      mendeleevNote: '1955 年合成 · 为纪念周期律发现者门捷列夫而冠名',
      chronicleRetiredHint: function (ch) {
        return ch.released + ' 首发 → ' + ch.retired + ' 下线 · ' + ch.successor + ' 接替';
      },
      chronicleRestrictedHint: function (ch) {
        return ch.summary;
      },
      chronicleShipTitle: function (ch, localSeen) {
        return (
          '模型编年史 · ' +
          ch.model +
          '：' +
          (ch.detail || ch.summary) +
          (localSeen && localSeen !== ch.released ? '（本地首次观测：' + localSeen + '）' : '')
        );
      },
      chronicleRetiredTitle: function (ch) {
        return '模型编年史 · ' + ch.model + '：' + (ch.detail || ch.summary);
      },
      chronicleRestrictedTitle: function (ch) {
        return '模型编年史 · ' + ch.model + '：' + (ch.detail || ch.summary);
      },
      retiredTileTitle: function (el, ch) {
        return el.z + ' ' + el.sym + ' · ' + ch.model + '（已下线 ' + ch.released + ' → ' + ch.retired + '）';
      },
      restrictedTileTitle: function (el, ch) {
        return el.z + ' ' + el.sym + ' · ' + ch.model + '（受限开放 · ' + ch.released + ' · ' + (ch.program || '定向通道') + '）';
      },
      eponymTileTitle: function (el) {
        return el.z + ' ' + el.sym + ' · ' + el.zh + ' · 门捷列夫冠名元素 (1955)';
      },
      dexFirstSeenTitle: function (d) {
        return '元素图鉴首次观测：' + d;
      },
      dexBannerPrefix: '✨ 观测到新元素合成：',
      dexBannerMore: function (n) {
        return ' 等 ' + n + ' 项';
      },
      dexDismissTitle: '收起新元素通知'
    },
    en: {
      title: 'Model Periodic Table',
      unlockedSuffix: 'Unlocked',
      scaleCompact: '1–18',
      scaleFull: '1–118',
      viewPeriodic: 'Table',
      viewList: 'List',
      dockTitle: 'Orchestrator & Other Models',
      badgeNew: 'NEW',
      badgeActive: 'Active',
      badgeUnlocked: 'Unlocked',
      badgeLocked: 'Locked',
      badgeRetired: 'Retired',
      badgeRestricted: 'Restricted',
      badgeMendeleev: '✦ Mendeleev Eponym',
      badgeOrchestrator: 'Orchestrator',
      elementSub: function (el, catLabel) {
        return 'Element #' + el.z + ' · ' + el.en + ' · ' + catLabel + ' · ' + formatAtomicMass(el.mass);
      },
      hintSubmenu: 'Left-click to select · Right-click for effort',
      hintActiveSubmenu: 'Active · Right-click to change effort',
      hintDirect: 'Left-click to select',
      hintActive: 'Currently selected model',
      hintLocked: 'Not unlocked in your current model list',
      hintNonElement: 'Non-element model series',
      effortMenuTitle: 'Reasoning Effort',
      orchMenuTitle: 'Orchestrator',
      effortDrillTitle: 'Reasoning effort',
      effortBack: '← Back',
      effortLoading: 'Loading effort levels…',
      effortEmpty: 'No effort options available',
      effortDirectBtn: 'Select this model',
      lanthanideLabel: 'La–Lu',
      actinideLabel: 'Ac–Lr',
      placeholder57: '57–71',
      placeholder89: '89–103',
      noElementSelected: 'Hover any element to inspect',
      skinLab: '⚗ Lab',
      skinMendeleev: '📜 1869 MS',
      skinTitle: 'Toggle theme skin (Lab / Mendeleev 1869 Kraft Manuscript)',
      archiveOpen: 'Data',
      archiveBack: '← Model',
      archiveTitle: 'Press Tab or click to flip Physics Archive',
      archiveConfig: 'Config',
      archiveEn: 'EN',
      archivePhase: 'Phase',
      archiveYear: 'Disc.',
      orchToggleTitle: 'Click to toggle Molecular Bond / Formula',
      recipePinTitle: 'Pin as 1-click recipe',
      recipeUnpinTitle: 'Unpin recipe',
      recipeDelTitle: 'Click to switch · Right-click or × to remove',
      recipeRestore: '+ Restore presets',
      recipeUnavailable: 'Model not available in current list',
      kbEnter: 'Enter',
      kbEsc: 'Esc',
      kbLocked: 'Locked',
      kbNoMatch: 'No matching element or model',
      heatmapBtn: '☢ Heat',
      heatmapTitle: 'Toggle pure local usage heatmap (offline localStorage only)',
      heatmapEmpty: '☢ No switches logged yet · pick models to illuminate heatmap',
      heatmapTotal: function (n) {
        return n + ' local';
      },
      heatmapReset: 'Reset',
      dexArchiveLabel: 'Seen',
      chronicleShipLabel: 'Ship',
      chronicleSpanLabel: 'Span',
      chronicleRestrictedLabel: 'Limit',
      mendeleevArchiveLabel: 'Eponym',
      mendeleevArchiveVal: 'Mendeleev',
      mendeleevNote: 'Synthesized 1955 · Named for Dmitri Mendeleev',
      chronicleRetiredHint: function (ch) {
        return ch.released + ' → Retired ' + ch.retired + ' (→ ' + ch.successor + ')';
      },
      chronicleRestrictedHint: function (ch) {
        return ch.summary;
      },
      chronicleShipTitle: function (ch, localSeen) {
        return (
          'Model Chronicle · ' +
          ch.model +
          ': ' +
          (ch.detail || ch.summary) +
          (localSeen && localSeen !== ch.released ? ' (first observed locally: ' + localSeen + ')' : '')
        );
      },
      chronicleRetiredTitle: function (ch) {
        return 'Model Chronicle · ' + ch.model + ': ' + (ch.detail || ch.summary);
      },
      chronicleRestrictedTitle: function (ch) {
        return 'Model Chronicle · ' + ch.model + ': ' + (ch.detail || ch.summary);
      },
      retiredTileTitle: function (el, ch) {
        return el.z + ' ' + el.sym + ' · ' + ch.model + ' (Retired ' + ch.released + ' → ' + ch.retired + ')';
      },
      restrictedTileTitle: function (el, ch) {
        return el.z + ' ' + el.sym + ' · ' + ch.model + ' (Restricted · ' + ch.released + ' · ' + (ch.program || 'Vetted') + ')';
      },
      eponymTileTitle: function (el) {
        return el.z + ' ' + el.sym + ' · ' + el.en + ' · Named for Dmitri Mendeleev (1955)';
      },
      dexFirstSeenTitle: function (d) {
        return 'Elemental Dex first observed: ' + d;
      },
      dexBannerPrefix: '✨ New element synthesized: ',
      dexBannerMore: function (n) {
        return ' +' + n + ' more';
      },
      dexDismissTitle: 'Dismiss discovery notice'
    }
  };

  function formatTileEffort(effort, lang) {
    var key = normalizeText(effort).replace(/[_-]+/g, ' ').toLowerCase().replace(/\s+/g, ' ');
    if (!key) return '';
    var zh = lang === 'zh';
    if (key === 'minimal' || key === '最低') return zh ? '最低' : 'Min';
    if (key === 'low' || key === '低') return zh ? '低' : 'Lo';
    if (key === 'medium' || key === '中') return zh ? '中' : 'Med';
    if (key === 'high' || key === '高') return zh ? '高' : 'Hi';
    if (key === 'extra high' || key === 'xhigh' || key === 'extra' || key === '超高') return zh ? '超高' : 'XH';
    if (key === 'max' || key === '最高') return zh ? '最高' : 'Max';
    return effort;
  }

  function normalizeEffortKey(label) {
    var clean = normalizeText(String(label || '').replace(/[✓✔]/g, ''))
      .replace(/[_-]+/g, ' ')
      .toLowerCase();
    if (!clean) return '';
    if (/^(?:最低|minimal|min)(?:\b|\s|·|\(|$)/i.test(clean)) return 'minimal';
    if (/^(?:低|low|lo)(?:\b|\s|·|\(|$)/i.test(clean)) return 'low';
    if (/^(?:中等|中|medium|med)(?:\b|\s|·|\(|$)/i.test(clean)) return 'medium';
    if (/^(?:高|high|hi)(?:\b|\s|·|\(|$)/i.test(clean)) return 'high';
    if (/^(?:超高|极高|extra\s+high|xhigh|x\s+high|xh|extra)(?:\b|\s|·|\(|$)/i.test(clean)) return 'extra-high';
    if (/^(?:最高|max|maximum)(?:\b|\s|·|\(|$)/i.test(clean)) return 'max';
    return '';
  }

  var EFFORT_DISPLAY_LABELS = {
    zh: {
      minimal: '最低',
      low: '低',
      medium: '中',
      high: '高',
      'extra-high': '超高',
      max: '最高'
    },
    en: {
      minimal: 'Minimal',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      'extra-high': 'Extra High',
      max: 'Max'
    }
  };

  function formatEffortMenuLabel(rawLabel, lang) {
    var cleaned = normalizeText(String(rawLabel || '').replace(/[✓✔]/g, ''));
    if (!cleaned) return '';
    var key = normalizeEffortKey(cleaned);
    if (!key) return cleaned;
    var loc = lang === 'zh' ? 'zh' : 'en';
    var base = EFFORT_DISPLAY_LABELS[loc][key] || cleaned;
    var mSuffix = cleaned.match(/(\s*[(（][^()（）]+[)）])\s*$/);
    return mSuffix && mSuffix[1] ? base + mSuffix[1] : base;
  }

  function effortItemsMatch(cand, target) {
    if (!cand || !target) return false;
    var candKey = cand.effortKey || normalizeEffortKey(cand.label);
    var targetKey = target.effortKey || normalizeEffortKey(target.label);
    if (candKey && targetKey) {
      return candKey === targetKey;
    }
    var candNorm = normalizeText(cand.label).toLowerCase();
    var targetNorm = normalizeText(target.label).toLowerCase();
    return Boolean(candNorm && targetNorm && candNorm === targetNorm);
  }

  function findMatchingEffortItem(items, targetItem) {
    if (!items || !items.length || !targetItem) return null;
    for (var i = 0; i < items.length; i++) {
      if (effortItemsMatch(items[i], targetItem)) return items[i];
    }
    var targetKey = targetItem.effortKey || normalizeEffortKey(targetItem.label);
    if (
      !targetKey &&
      typeof targetItem.index === 'number' &&
      targetItem.siblingCount > 0 &&
      items.length === targetItem.siblingCount &&
      items[targetItem.index]
    ) {
      return items[targetItem.index];
    }
    return null;
  }

  function getEffortLevel(label) {
    var key = normalizeEffortKey(label);
    if (key === 'minimal' || key === 'low') return 1;
    if (key === 'medium') return 2;
    if (key === 'high') return 3;
    if (key === 'extra-high' || key === 'max') return 4;
    return 0;
  }

  function formatEffortSubscript(effort) {
    var key = normalizeText(effort)
      .replace(/[_-]+/g, ' ')
      .toLowerCase()
      .replace(/^(?:thinking\s+level|reasoning\s+effort|model\s+effort|effort|level|mode)\s+/i, '')
      .replace(/\s+(?:thinking|reasoning|effort|level|mode|思考|推理|强度|深度)$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!key) return '';
    if (key === 'minimal' || key === 'min' || key === '最低') return 'm';
    if (key === 'low' || key === 'lo' || key === '低') return 'L';
    if (key === 'medium' || key === 'med' || key === '中' || key === '中等') return 'M';
    if (key === 'high' || key === 'hi' || key === '高') return 'H';
    if (
      key === 'extra high' ||
      key === 'xhigh' ||
      key === 'x high' ||
      key === 'xh' ||
      key === 'extra' ||
      key === '超高' ||
      key === 'max' ||
      key === '最高' ||
      key === '极高'
    ) {
      return 'X';
    }
    return '';
  }

  function extractEffortFromFragment(str) {
    var norm = normalizeText(str).replace(/[.。，,;；]+$/, '').trim();
    if (!norm) return '';

    var mParen = norm.match(
      /[(\uff08]\s*(Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max|最低|低|中等|中|高|超高|最高)(?:\s*(?:thinking|effort|reasoning|思考|推理))?\s*[)\uff09]/i
    );
    if (mParen && mParen[1]) return normalizeText(mParen[1]);

    var mSep = norm.match(
      /[·\-–—:]\s*(Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max|最低|低|中等|中|高|超高|最高)(?:\s*(?:thinking|effort|reasoning|思考|推理))?(?=\s|$|[.。，,;；)\uff09])/i
    );
    if (mSep && mSep[1]) return normalizeText(mSep[1]);

    var mProto = norm.match(
      /(?:^|[\W_])(?:THINKING_LEVEL|REASONING_EFFORT|EFFORT_LEVEL|EFFORT)[_-](MINIMAL|LOW|MEDIUM|HIGH|EXTRA[_-]?HIGH|XHIGH|MAX)(?=$|[\W_])/i
    );
    if (mProto && mProto[1]) return normalizeText(mProto[1]);

    var mEn = norm.match(/\b(Extra\s+High|Minimal|Low|Medium|High|XHigh|Max)(?:\s+(?:thinking|effort|reasoning))?\b/i);
    if (mEn && mEn[1]) return normalizeText(mEn[1]);

    var mZh = norm.match(
      /(?:^|[\s·\-–—:(\uff08])(最低|低|中等|中|高|超高|最高)(?:思考|推理)?(?=$|[\s)\uff09。.,，;；])/
    );
    if (mZh && mZh[1]) return normalizeText(mZh[1]);

    return '';
  }

  var NON_MODEL_ROW_REGEX =
    /^(?:查看用量|View Usage|Usage|用量|Upgrade(?:\s+to\s+AI\s+Ultra)?|升级方案|Upgrade plan|Google AI (?:Pro|Ultra)|Higher limits on AI Ultra|Available AI Credits|模型|Models?|Model Selector|Select Model|选择模型|Best of N|Manage models|Configure models|AI Credits)$/i;
  var EFFORT_ONLY_ROW_REGEX =
    /^(?:最低|低|中|高|超高|最高|Minimal|Low|Medium|High|Extra\s+High|XHigh|Max)(?:\s*\([^)]+\))?(?:\s*(?:thinking|思考))?$/i;
  var KNOWN_FAMILY_REGEX = /(?:^|\b)(?:Gemini|Claude|GPT|Orchestrator|Codex|o[134])(?:\b|$)|^编排器/i;

  function readStorage(key, fallback) {
    try {
      if (typeof localStorage !== 'undefined') {
        var val = localStorage.getItem(key);
        if (val) return val;
      }
    } catch (e) {}
    return fallback;
  }

  function writeStorage(key, val) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, val);
      }
    } catch (e) {}
  }

  function removeStorage(key) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch (e) {}
  }

  // ---- Feature #6: Custom 1-Click Chemical Recipes ----
  function makeRecipeId(rec) {
    if (!rec) return '';
    var eff = normalizeEffortKey(rec.effortKey || '');
    if (rec.kind === 'element' && rec.z) {
      return 'el:' + String(rec.z) + ':' + eff;
    }
    if (rec.kind === 'orchestrator') {
      var subPart = rec.orchSubZ
        ? 'z' + String(rec.orchSubZ)
        : normalizeText(rec.orchSubModel || '').toLowerCase();
      return 'orch:' + subPart + ':' + eff;
    }
    var mKey = normalizeText(rec.modelKey || '').toLowerCase();
    return 'dock:' + mKey + ':' + eff;
  }

  function pickRecipeIcon(rec) {
    if (rec && rec.icon) return rec.icon;
    if (rec && rec.kind === 'orchestrator') return '🧩';
    var eff = normalizeEffortKey((rec && rec.effortKey) || '');
    if (eff === 'minimal' || eff === 'low') return '⚡';
    if (eff === 'medium') return '⚖';
    if (eff === 'high') return '🔥';
    if (eff === 'extra-high' || eff === 'max') return '🧠';
    return '✦';
  }

  function sanitizeRecipe(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var kind = raw.kind === 'element' || raw.kind === 'orchestrator' || raw.kind === 'dock' ? raw.kind : '';
    if (!kind) return null;
    var zNum = kind === 'element' ? parseInt(raw.z, 10) : 0;
    if (kind === 'element' && (!zNum || !ELEMENTS_BY_Z[zNum])) return null;
    var orchSubZ = raw.orchSubZ ? parseInt(raw.orchSubZ, 10) : 0;
    if (orchSubZ && !ELEMENTS_BY_Z[orchSubZ]) orchSubZ = 0;
    var effortKey = normalizeEffortKey(raw.effortKey || '');
    var modelKey = normalizeText(raw.modelKey || '').toLowerCase();
    var orchSubModel = normalizeText(raw.orchSubModel || '');
    if (kind === 'dock' && !modelKey) return null;
    var clean = {
      kind: kind,
      z: zNum || 0,
      modelKey: modelKey,
      orchSubModel: orchSubModel,
      orchSubZ: orchSubZ || 0,
      effortKey: effortKey,
      icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : ''
    };
    clean.icon = pickRecipeIcon(clean);
    clean.id = makeRecipeId(clean);
    return clean;
  }

  function readStoredRecipesRaw() {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(STORAGE_RECIPES_KEY);
      if (raw === null || raw === undefined) return null;
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      var out = [];
      var seen = Object.create(null);
      for (var i = 0; i < parsed.length && out.length < MAX_RECIPES; i++) {
        var c = sanitizeRecipe(parsed[i]);
        if (c && !seen[c.id]) {
          seen[c.id] = true;
          out.push(c);
        }
      }
      return out;
    } catch (e) {
      return null;
    }
  }

  function saveRecipesToStorage(list) {
    var safe = [];
    var seen = Object.create(null);
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length && safe.length < MAX_RECIPES; i++) {
        var c = sanitizeRecipe(list[i]);
        if (c && !seen[c.id]) {
          seen[c.id] = true;
          safe.push(c);
        }
      }
    }
    writeStorage(STORAGE_RECIPES_KEY, JSON.stringify(safe));
    return safe;
  }

  function buildDefaultRecipes(elementMap, dockModels) {
    var list = [];
    var seen = Object.create(null);
    function pushRec(candidate) {
      if (list.length >= MAX_RECIPES) return;
      var c = sanitizeRecipe(candidate);
      if (c && !seen[c.id]) {
        seen[c.id] = true;
        list.push(c);
      }
    }
    if (elementMap && elementMap[1]) {
      pushRec({ kind: 'element', z: 1, effortKey: 'low', icon: '⚡' });
    }
    if (elementMap && elementMap[10]) {
      pushRec({ kind: 'element', z: 10, effortKey: 'extra-high', icon: '🧠' });
    }
    var hasOrch = false;
    if (dockModels && dockModels.length > 0) {
      for (var di = 0; di < dockModels.length; di++) {
        if (dockModels[di] && dockModels[di].parsed && dockModels[di].parsed.isOrchestrator) {
          hasOrch = true;
          break;
        }
      }
    }
    if (hasOrch) {
      pushRec({ kind: 'orchestrator', modelKey: 'orchestrator', effortKey: '', icon: '🧩' });
    } else if (elementMap && elementMap[6]) {
      pushRec({ kind: 'element', z: 6, effortKey: 'high', icon: '🔥' });
    }
    if (list.length < MAX_RECIPES && elementMap) {
      var zKeys = Object.keys(elementMap);
      for (var zi = 0; zi < zKeys.length && list.length < MAX_RECIPES; zi++) {
        var zk = parseInt(zKeys[zi], 10);
        if (zk && zk !== 1 && zk !== 10) {
          pushRec({ kind: 'element', z: zk, effortKey: 'high', icon: '🔥' });
        }
      }
    }
    return list;
  }

  function loadEffectiveRecipes(elementMap, dockModels) {
    var stored = readStoredRecipesRaw();
    if (stored !== null) return stored;
    return buildDefaultRecipes(elementMap, dockModels);
  }

  function togglePinRecipe(currentList, candidate) {
    var clean = sanitizeRecipe(candidate);
    if (!clean) return { list: currentList.slice(), pinned: false };
    var next = [];
    var removed = false;
    for (var i = 0; i < currentList.length; i++) {
      if (currentList[i] && currentList[i].id === clean.id) {
        removed = true;
      } else if (currentList[i]) {
        next.push(currentList[i]);
      }
    }
    if (removed) {
      return { list: saveRecipesToStorage(next), pinned: false };
    }
    while (next.length >= MAX_RECIPES) {
      next.shift();
    }
    next.push(clean);
    return { list: saveRecipesToStorage(next), pinned: true };
  }

  function resolveRecipeEntry(recipe, elementMap, dockModels) {
    if (!recipe) return null;
    if (recipe.kind === 'element') {
      return (elementMap && elementMap[recipe.z]) || null;
    }
    if (recipe.kind === 'orchestrator') {
      if (dockModels) {
        for (var i = 0; i < dockModels.length; i++) {
          if (dockModels[i] && dockModels[i].parsed && dockModels[i].parsed.isOrchestrator) {
            return dockModels[i];
          }
        }
      }
      return null;
    }
    if (recipe.kind === 'dock' && dockModels) {
      var key = normalizeText(recipe.modelKey || '').toLowerCase();
      for (var d = 0; d < dockModels.length; d++) {
        var dm = dockModels[d];
        if (!dm || !dm.parsed || dm.parsed.isOrchestrator) continue;
        var cname = normalizeText(dm.parsed.cleanName || '').toLowerCase();
        if (cname === key) return dm;
      }
      for (var d2 = 0; d2 < dockModels.length; d2++) {
        var dm2 = dockModels[d2];
        if (!dm2 || !dm2.parsed || dm2.parsed.isOrchestrator) continue;
        var cname2 = normalizeText(dm2.parsed.cleanName || '').toLowerCase();
        if (key && (cname2.indexOf(key) !== -1 || key.indexOf(cname2) !== -1)) return dm2;
      }
    }
    return null;
  }

  function isRecipeActive(recipe, resolvedEntry) {
    if (!recipe || !resolvedEntry || !resolvedEntry.isActive || !resolvedEntry.parsed) return false;
    var curEffortKey = normalizeEffortKey(resolvedEntry.parsed.effort || '');
    if (recipe.kind === 'orchestrator') {
      if (recipe.orchSubZ) {
        if (!resolvedEntry.parsed.element || resolvedEntry.parsed.element.z !== recipe.orchSubZ) return false;
      } else if (recipe.orchSubModel) {
        var subLow = normalizeText(recipe.orchSubModel).toLowerCase();
        var curLow = normalizeText(resolvedEntry.parsed.cleanName || '').toLowerCase();
        if (curLow.indexOf(subLow) === -1) return false;
      }
      if (recipe.effortKey && curEffortKey !== recipe.effortKey) return false;
      return true;
    }
    if (recipe.effortKey && curEffortKey !== recipe.effortKey) return false;
    return true;
  }

  function shortDockLabel(name) {
    var norm = normalizeText(name || '');
    var mClaude = norm.match(/\b(Opus|Sonnet|Haiku)\b/i);
    if (mClaude) {
      return mClaude[1].charAt(0).toUpperCase() + mClaude[1].slice(1).toLowerCase();
    }
    var stripped = norm.replace(/^(?:Claude|Gemini|GPT)\s+/i, '').trim();
    return stripped.length > 10 ? stripped.slice(0, 9) + '…' : stripped || norm || 'AI';
  }

  function formatRecipeChipText(recipe, resolvedEntry, lang) {
    var zh = lang === 'zh';
    var effShort = recipe.effortKey ? formatTileEffort(recipe.effortKey, lang) : '';
    if (recipe.kind === 'element') {
      var elem = ELEMENTS_BY_Z[recipe.z];
      var sym = elem ? elem.sym : '#' + recipe.z;
      return effShort ? sym + '·' + effShort : sym;
    }
    if (recipe.kind === 'orchestrator') {
      var prefix = zh ? '编排' : 'Orch';
      var subPart = '';
      if (recipe.orchSubZ && ELEMENTS_BY_Z[recipe.orchSubZ]) {
        subPart = ELEMENTS_BY_Z[recipe.orchSubZ].sym;
      } else if (recipe.orchSubModel) {
        subPart = shortDockLabel(recipe.orchSubModel);
      }
      if (subPart && effShort) return prefix + ':' + subPart + '·' + effShort;
      if (subPart) return prefix + ':' + subPart;
      if (effShort) return prefix + '·' + effShort;
      return prefix;
    }
    var baseName = (resolvedEntry && resolvedEntry.parsed && resolvedEntry.parsed.cleanName) || recipe.modelKey;
    var shortName = shortDockLabel(baseName);
    return effShort ? shortName + '·' + effShort : shortName;
  }

  function formatRecipeTooltip(recipe, resolvedEntry, lang) {
    var t = I18N[lang] || I18N.en;
    var effFull = recipe.effortKey ? formatEffortMenuLabel(recipe.effortKey, lang) : '';
    var titleName = '';
    if (recipe.kind === 'element') {
      var elem = ELEMENTS_BY_Z[recipe.z];
      titleName =
        (resolvedEntry && resolvedEntry.parsed && resolvedEntry.parsed.cleanName) ||
        (elem ? elem.z + ' ' + elem.sym + ' ' + (lang === 'zh' ? elem.zh : elem.en) : '');
    } else if (recipe.kind === 'orchestrator') {
      titleName = (lang === 'zh' ? '编排器' : 'Orchestrator') + (recipe.orchSubModel ? ' · ' + recipe.orchSubModel : '');
    } else {
      titleName = (resolvedEntry && resolvedEntry.parsed && resolvedEntry.parsed.cleanName) || recipe.modelKey;
    }
    var full = effFull ? titleName + ' · ' + effFull : titleName;
    if (!resolvedEntry) {
      return full + ' (' + t.recipeUnavailable + ')';
    }
    return full + ' · ' + t.recipeDelTitle;
  }

  // ---- Feature #5: Chemical Symbol Keyboard Summoning & Arrow Grid Roaming ----
  var KB_DIGIT_EFFORT = {
    '0': 'minimal',
    '1': 'low',
    '2': 'medium',
    '3': 'high',
    '4': 'extra-high'
  };

  var KB_LETTER_EFFORT = {
    l: 'low',
    m: 'medium',
    h: 'high',
    x: 'extra-high'
  };

  function findDockByAlias(alias, dockModels) {
    if (!alias || !dockModels || dockModels.length === 0) return null;
    var a = alias.toLowerCase();
    var isOrchAlias = a === 'or' || a === 'orc' || a === 'orch' || a === 'orchestrator';
    var isOpusAlias = a === 'op' || a === 'opu' || a === 'opus';
    var isSonnetAlias = a === 'so' || a === 'son' || a === 'sonnet';
    var isHaikuAlias = a === 'ha' || a === 'hai' || a === 'haiku';

    for (var i = 0; i < dockModels.length; i++) {
      var d = dockModels[i];
      if (!d || !d.parsed) continue;
      var cname = normalizeText(d.parsed.cleanName || '').toLowerCase();
      if (isOrchAlias && d.parsed.isOrchestrator) return d;
      if (isOpusAlias && !d.parsed.isOrchestrator && cname.indexOf('opus') !== -1) return d;
      if (isSonnetAlias && !d.parsed.isOrchestrator && cname.indexOf('sonnet') !== -1) return d;
      if (isHaikuAlias && !d.parsed.isOrchestrator && cname.indexOf('haiku') !== -1) return d;
    }
    return null;
  }

  function findUnlockedElementByPrefix(prefix, elementMap) {
    if (!prefix || !elementMap) return null;
    var p = prefix.toLowerCase();
    var exact = ELEMENTS_BY_SYM[p];
    if (exact && elementMap[exact.z]) {
      return { elMeta: exact, modelEntry: elementMap[exact.z] };
    }
    var zKeys = Object.keys(elementMap);
    var symHits = [];
    for (var i = 0; i < zKeys.length; i++) {
      var el = ELEMENTS_BY_Z[parseInt(zKeys[i], 10)];
      if (!el) continue;
      if (el.sym.toLowerCase().indexOf(p) === 0) {
        symHits.push({ elMeta: el, modelEntry: elementMap[el.z] });
      }
    }
    if (symHits.length > 0) {
      symHits.sort(function (a, b) {
        return a.elMeta.z - b.elMeta.z;
      });
      return symHits[0];
    }
    if (p.length >= 2) {
      for (var j = 0; j < zKeys.length; j++) {
        var el2 = ELEMENTS_BY_Z[parseInt(zKeys[j], 10)];
        if (el2 && el2.en.toLowerCase().indexOf(p) === 0) {
          return { elMeta: el2, modelEntry: elementMap[el2.z] };
        }
      }
    }
    return null;
  }

  function parseKeyboardSummonQuery(rawQuery, elementMap, dockModels) {
    var q = normalizeText(rawQuery || '').toLowerCase().replace(/\s+/g, '');
    if (!q) return null;

    function resolveTarget(base, allowLocked) {
      if (!base) return null;
      // 1. Exact unlocked element symbol
      var exactEl = ELEMENTS_BY_SYM[base];
      if (exactEl && elementMap && elementMap[exactEl.z]) {
        return { kind: 'element', elMeta: exactEl, modelEntry: elementMap[exactEl.z] };
      }
      // 2. Dock alias (op, opus, so, sonnet, ha, haiku, or, orch)
      var dockHit = findDockByAlias(base, dockModels);
      if (dockHit) {
        return {
          kind: dockHit.parsed && dockHit.parsed.isOrchestrator ? 'orchestrator' : 'dock',
          elMeta: (dockHit.parsed && dockHit.parsed.element) || null,
          modelEntry: dockHit
        };
      }
      // 3. Unlocked element symbol/name prefix (e.g. 'n' -> unlocked 10 Ne when 7 N is locked)
      var unlockedPref = findUnlockedElementByPrefix(base, elementMap);
      if (unlockedPref) {
        return { kind: 'element', elMeta: unlockedPref.elMeta, modelEntry: unlockedPref.modelEntry };
      }
      if (!allowLocked) return null;
      // 4. Exact locked element symbol (all 118 elements)
      if (exactEl) {
        return { kind: 'element', elMeta: exactEl, modelEntry: null };
      }
      // 5. Locked element English name prefix (length >= 3)
      if (base.length >= 3) {
        for (var ei = 0; ei < ELEMENTS.length; ei++) {
          if (ELEMENTS[ei].en.toLowerCase().indexOf(base) === 0) {
            var em = ELEMENTS[ei];
            return { kind: 'element', elMeta: em, modelEntry: (elementMap && elementMap[em.z]) || null };
          }
        }
      }
      return null;
    }

    // Rule A: Numeric effort suffix [0-4] (always unambiguous: ne4, h1, c3, op3, or4)
    var lastCh = q.charAt(q.length - 1);
    if (q.length >= 2 && KB_DIGIT_EFFORT[lastCh]) {
      var numBase = q.slice(0, -1);
      var numTarget = resolveTarget(numBase, true);
      if (numTarget) {
        numTarget.effortKey = KB_DIGIT_EFFORT[lastCh];
        numTarget.query = q;
        return numTarget;
      }
    }

    // Rule B: Exact unlocked element or dock alias (without effort suffix)
    var exactUnlocked = resolveTarget(q, false);
    if (exactUnlocked && (ELEMENTS_BY_SYM[q] || findDockByAlias(q, dockModels))) {
      exactUnlocked.effortKey = '';
      exactUnlocked.query = q;
      return exactUnlocked;
    }

    // Rule C: Letter effort suffix (l / m / h / x) when whole string is NOT an exact 118-element symbol
    // (e.g. nex, neh, hl, hm, hh, hx, ch, cx, opx, oph, soh, orx; never overrides he, cl, au, cu, cm)
    if (q.length >= 2 && KB_LETTER_EFFORT[lastCh] && !ELEMENTS_BY_SYM[q]) {
      var letBase = q.slice(0, -1);
      var letTarget = resolveTarget(letBase, false);
      if (letTarget && letTarget.modelEntry) {
        letTarget.effortKey = KB_LETTER_EFFORT[lastCh];
        letTarget.query = q;
        return letTarget;
      }
    }

    // Rule D: General target match (unlocked prefix -> locked exact symbol -> element name prefix)
    var generalTarget = resolveTarget(q, true);
    if (generalTarget) {
      generalTarget.effortKey = '';
      generalTarget.query = q;
      return generalTarget;
    }

    return null;
  }

  function findNextElementInDirection(currentZ, direction, maxRow) {
    var limitRow = maxRow >= 10 ? 10 : maxRow || 3;
    var visible = [];
    var cur = null;
    for (var i = 0; i < ELEMENTS.length; i++) {
      var el = ELEMENTS[i];
      if (el.row <= limitRow) {
        visible.push(el);
        if (el.z === currentZ) cur = el;
      }
    }
    if (visible.length === 0) return null;
    if (!cur) return visible[0];

    if (direction === 'ArrowRight' || direction === 'ArrowLeft') {
      var sameRow = visible
        .filter(function (e) {
          return e.row === cur.row;
        })
        .sort(function (a, b) {
          return a.col - b.col;
        });
      var curIdx = -1;
      for (var s = 0; s < sameRow.length; s++) {
        if (sameRow[s].z === cur.z) {
          curIdx = s;
          break;
        }
      }
      if (direction === 'ArrowRight' && curIdx >= 0 && curIdx + 1 < sameRow.length) {
        return sameRow[curIdx + 1];
      }
      if (direction === 'ArrowLeft' && curIdx > 0) {
        return sameRow[curIdx - 1];
      }
      // Wrap to adjacent non-empty row
      var rowSet = [];
      for (var r = 0; r < visible.length; r++) {
        if (rowSet.indexOf(visible[r].row) === -1) rowSet.push(visible[r].row);
      }
      rowSet.sort(function (a, b) {
        return a - b;
      });
      var rIdx = rowSet.indexOf(cur.row);
      var nextRow =
        direction === 'ArrowRight'
          ? rowSet[(rIdx + 1) % rowSet.length]
          : rowSet[(rIdx - 1 + rowSet.length) % rowSet.length];
      var nextRowEls = visible
        .filter(function (e) {
          return e.row === nextRow;
        })
        .sort(function (a, b) {
          return a.col - b.col;
        });
      return direction === 'ArrowRight' ? nextRowEls[0] : nextRowEls[nextRowEls.length - 1];
    }

    if (direction === 'ArrowDown' || direction === 'ArrowUp') {
      var rows = [];
      for (var vr = 0; vr < visible.length; vr++) {
        if (rows.indexOf(visible[vr].row) === -1) rows.push(visible[vr].row);
      }
      rows.sort(function (a, b) {
        return a - b;
      });
      var curRowIdx = rows.indexOf(cur.row);
      var step = direction === 'ArrowDown' ? 1 : -1;
      var targetRow = rows[(curRowIdx + step + rows.length) % rows.length];
      var candidates = visible.filter(function (e) {
        return e.row === targetRow;
      });
      var best = candidates[0];
      var bestDist = Math.abs(best.col - cur.col);
      for (var c = 1; c < candidates.length; c++) {
        var d = Math.abs(candidates[c].col - cur.col);
        if (d < bestDist) {
          best = candidates[c];
          bestDist = d;
        }
      }
      return best;
    }

    return cur;
  }

  // ---- Feature #7 (Local Only): Pure Local Radioactive Usage Heatmap ----
  function getUsageModelKey(modelEntry) {
    if (!modelEntry || !modelEntry.parsed) return '';
    if (modelEntry.parsed.isOrchestrator) return 'orch';
    if (modelEntry.parsed.element && modelEntry.parsed.element.z) {
      return 'el:' + String(modelEntry.parsed.element.z);
    }
    var cname = normalizeText(modelEntry.parsed.cleanName || '').toLowerCase();
    return cname ? 'dock:' + cname : '';
  }

  function readUsageStats() {
    var empty = { total: 0, counts: Object.create(null) };
    try {
      if (typeof localStorage === 'undefined') return empty;
      var raw = localStorage.getItem(STORAGE_USAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.counts || typeof parsed.counts !== 'object') {
        return empty;
      }
      var counts = Object.create(null);
      var total = 0;
      var keys = Object.keys(parsed.counts);
      for (var i = 0; i < keys.length; i++) {
        var k = String(keys[i]);
        var v = parseInt(parsed.counts[k], 10);
        if (k && isFinite(v) && v > 0) {
          counts[k] = v;
          total += v;
        }
      }
      return { total: total, counts: counts };
    } catch (e) {
      return empty;
    }
  }

  function saveUsageStats(stats) {
    var safeCounts = Object.create(null);
    var total = 0;
    if (stats && stats.counts) {
      var keys = Object.keys(stats.counts);
      for (var i = 0; i < keys.length; i++) {
        var k = String(keys[i]);
        var v = parseInt(stats.counts[k], 10);
        if (k && isFinite(v) && v > 0) {
          safeCounts[k] = v;
          total += v;
        }
      }
    }
    var payload = { total: total, counts: safeCounts, lastAt: Date.now() };
    writeStorage(STORAGE_USAGE_KEY, JSON.stringify(payload));
    return { total: total, counts: safeCounts };
  }

  function recordModelUsage(modelEntry, state) {
    var key = getUsageModelKey(modelEntry);
    if (!key) return null;
    var stats = readUsageStats();
    stats.counts[key] = (stats.counts[key] || 0) + 1;
    stats.total = (stats.total || 0) + 1;
    var saved = saveUsageStats(stats);
    if (state && typeof state.onUsageUpdated === 'function') {
      try {
        state.onUsageUpdated(saved);
      } catch (eU) {}
    }
    return saved;
  }

  function resetUsageStats(state) {
    removeStorage(STORAGE_USAGE_KEY);
    var empty = { total: 0, counts: Object.create(null) };
    if (state && typeof state.onUsageUpdated === 'function') {
      try {
        state.onUsageUpdated(empty);
      } catch (eR) {}
    }
    return empty;
  }

  function computeHeatLevels(stats) {
    var levels = Object.create(null);
    var maxCount = 0;
    if (!stats || !stats.counts) return { maxCount: 0, levels: levels };
    var keys = Object.keys(stats.counts);
    for (var i = 0; i < keys.length; i++) {
      var c = stats.counts[keys[i]] || 0;
      if (c > maxCount) maxCount = c;
    }
    if (maxCount <= 0) return { maxCount: 0, levels: levels };
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      var cnt = stats.counts[k] || 0;
      if (cnt <= 0) continue;
      var ratio = cnt / maxCount;
      var tier = ratio <= 0.25 ? 1 : ratio <= 0.55 ? 2 : ratio <= 0.82 ? 3 : 4;
      levels[k] = tier;
    }
    return { maxCount: maxCount, levels: levels };
  }

  var HEAT_SEGMENT_COLORS = [
    '#60a5fa',
    '#f59e0b',
    '#34d399',
    '#f97316',
    '#a78bfa'
  ];

  function formatUsageKeyLabel(key, lang) {
    if (key === 'orch') return lang === 'zh' ? '编排' : 'Orch';
    if (key.indexOf('el:') === 0) {
      var z = parseInt(key.slice(3), 10);
      var el = ELEMENTS_BY_Z[z];
      return el ? el.sym : '#' + z;
    }
    if (key.indexOf('dock:') === 0) {
      return shortDockLabel(key.slice(5));
    }
    return key;
  }

  function computeUsageComposition(stats, lang) {
    if (!stats || !stats.total || stats.total <= 0) {
      return { total: 0, items: [] };
    }
    var entries = [];
    var keys = Object.keys(stats.counts || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cnt = stats.counts[k] || 0;
      if (cnt > 0) {
        entries.push({ key: k, count: cnt });
      }
    }
    entries.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.key < b.key ? -1 : 1;
    });

    var top = entries.slice(0, 4);
    if (entries.length > 4) {
      var restCount = 0;
      for (var r = 4; r < entries.length; r++) restCount += entries[r].count;
      top.push({ key: '__other__', count: restCount });
    }

    var total = stats.total;
    var items = [];
    var pctSum = 0;
    for (var j = 0; j < top.length; j++) {
      var item = top[j];
      var pct = j === top.length - 1 ? Math.max(1, 100 - pctSum) : Math.max(1, Math.round((item.count / total) * 100));
      if (j < top.length - 1) pctSum += pct;
      var elCat = '';
      if (item.key.indexOf('el:') === 0) {
        var elMeta = ELEMENTS_BY_Z[parseInt(item.key.slice(3), 10)];
        if (elMeta) elCat = elMeta.cat;
      } else if (item.key.indexOf('dock:') === 0) {
        elCat = 'other';
      }
      items.push({
        key: item.key,
        label: item.key === '__other__' ? (lang === 'zh' ? '其他' : 'Other') : formatUsageKeyLabel(item.key, lang),
        count: item.count,
        pct: pct,
        cat: elCat,
        color: HEAT_SEGMENT_COLORS[j % HEAT_SEGMENT_COLORS.length]
      });
    }
    return { total: total, items: items };
  }

  // ---- Feature #8: Elemental Dex Discovery Chronicle ----
  function formatIsoDateLocal(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return String(y) + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function formatShortDexDate(isoDate, nowDate) {
    var s = String(isoDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var curYear = String((nowDate instanceof Date ? nowDate : new Date()).getFullYear());
    return s.slice(0, 4) === curYear ? s.slice(5) : s;
  }

  function readDexState() {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(STORAGE_DEX_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.seen || typeof parsed.seen !== 'object') {
        return null;
      }
      return {
        initialized: Boolean(parsed.initialized),
        seen: parsed.seen
      };
    } catch (e) {
      return null;
    }
  }

  function saveDexState(dex) {
    if (!dex) return;
    writeStorage(STORAGE_DEX_KEY, JSON.stringify({ initialized: true, seen: dex.seen || {} }));
  }

  function syncElementalDex(elementMap, nowDate) {
    var today = formatIsoDateLocal(nowDate);
    var unlockedZs = [];
    if (elementMap) {
      var zKeys = Object.keys(elementMap);
      for (var i = 0; i < zKeys.length; i++) {
        var zn = parseInt(zKeys[i], 10);
        if (zn && ELEMENTS_BY_Z[zn]) unlockedZs.push(zn);
      }
      unlockedZs.sort(function (a, b) {
        return a - b;
      });
    }

    var existing = readDexState();
    if (!existing || !existing.initialized) {
      var baseSeen = Object.create(null);
      for (var bi = 0; bi < unlockedZs.length; bi++) {
        var bCh = MODEL_CHRONICLES[unlockedZs[bi]];
        baseSeen[String(unlockedZs[bi])] = { firstSeen: bCh && bCh.released ? bCh.released : today };
      }
      var freshDex = { initialized: true, seen: baseSeen };
      if (unlockedZs.length > 0) {
        saveDexState(freshDex);
      }
      return { dex: freshDex, newlyDiscovered: [] };
    }

    var newly = [];
    var changed = false;
    for (var ui = 0; ui < unlockedZs.length; ui++) {
      var zStr = String(unlockedZs[ui]);
      if (!existing.seen[zStr]) {
        existing.seen[zStr] = { firstSeen: today };
        newly.push(ELEMENTS_BY_Z[unlockedZs[ui]]);
        changed = true;
      }
    }
    if (changed) {
      saveDexState(existing);
    }
    return { dex: existing, newlyDiscovered: newly };
  }

  function normalizeText(str) {
    return String(str || '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractSpacedText(node) {
    if (!node) return '';
    var parts = [];
    function walk(cur) {
      if (!cur) return;
      if (cur.nodeType === 3) {
        var s = normalizeText(cur.nodeValue || cur.textContent || '');
        if (s) parts.push(s);
        return;
      }
      if (cur.nodeType === 1) {
        var tag = String(cur.tagName || '').toLowerCase();
        if (tag === 'svg' || tag === 'style' || tag === 'script') return;
        if (cur.childNodes && cur.childNodes.length > 0) {
          for (var i = 0; i < cur.childNodes.length; i++) {
            walk(cur.childNodes[i]);
          }
          return;
        }
        if (cur.children && cur.children.length > 0) {
          for (var j = 0; j < cur.children.length; j++) {
            walk(cur.children[j]);
          }
          return;
        }
        var leaf = normalizeText(cur.textContent || '');
        if (leaf) parts.push(leaf);
      }
    }
    walk(node);
    if (parts.length > 0) return parts.join(' ');
    return normalizeText(node.textContent || '');
  }

  function matchElementFromName(text) {
    if (!text) return null;
    var mEn = ELEMENT_EN_REGEX.exec(text);
    if (mEn && mEn[1]) {
      return ELEMENTS_BY_NAME[mEn[1].toLowerCase()] || null;
    }
    var mZh = ZH_GEMINI_ELEMENT_REGEX.exec(text);
    if (mZh && mZh[1]) {
      return ELEMENTS_BY_ZH[mZh[1]] || null;
    }
    return null;
  }

  function detectFamily(cleanName, isOrchestrator) {
    if (isOrchestrator) return 'orchestrator';
    if (/\bGemini\b/i.test(cleanName)) return 'gemini';
    if (/\bClaude\b/i.test(cleanName)) return 'claude';
    if (/\b(?:GPT|Codex)\b/i.test(cleanName)) return 'gpt';
    return 'other';
  }

  /**
   * Parses a model selector row's text / label attribute into structured metadata.
   */
  function parseModelRowText(rawText, attrLabel) {
    var source = normalizeText(attrLabel || rawText || '');
    var rawNorm = normalizeText(rawText || '');
    var combined = rawNorm || source;

    var isOrchestrator = /^编排器(?:\s|$|\(|·)|\bOrchestrator\b/i.test(combined);
    var isNew = /(?:^|\s)(?:新|NEW)(?:\s|$)/i.test(combined);

    // Extract inline or trailing effort token
    var effort = '';
    var working = combined
      .replace(/[ⓘℹ✓✔›>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Strip detached badge tokens like trailing 新 / NEW
    working = working.replace(/(?:^|\s)(?:新|NEW)(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();

    // Check inline "· 超高" / "· Extra High" or "(Medium)" first
    var mInlineDot = working.match(/·\s*(Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max|最低|低|中|高|超高|最高)\s*$/i);
    var mParenEffort = working.match(/\((Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max|最低|低|中|高|超高|最高)(?:\s+thinking)?\)\s*$/i);
    var mStandaloneTail = working.match(
      /^(.+?)\s+(Extra\s+High|Minimal|Low|Medium|High|XHigh|Max|最低|低|中|高|超高|最高)\s*$/i
    );

    if (mInlineDot) {
      effort = normalizeText(mInlineDot[1]);
      // Keep "编排器 Gemini 4 Neon · 超高" intact as cleanName per design
    } else if (mParenEffort) {
      effort = normalizeText(mParenEffort[1]);
      working = normalizeText(working.slice(0, mParenEffort.index));
    } else if (mStandaloneTail) {
      // Ensure we didn't accidentally peel off part of a real model name
      var headCandidate = normalizeText(mStandaloneTail[1]);
      if (headCandidate.length >= 3) {
        effort = normalizeText(mStandaloneTail[2]);
        working = headCandidate;
      }
    }

    // Also strip trailing standalone effort token if a "新" badge sat before/after it in rawText
    if (!effort && source && source !== combined) {
      var mAttrEff = source.match(/\b(Extra\s+High|Minimal|Low|Medium|High|XHigh|Max)\b/i);
      if (mAttrEff) effort = mAttrEff[1];
    }

    var cleanName = normalizeText(working);
    var element = matchElementFromName(cleanName) || matchElementFromName(source);
    var family = detectFamily(cleanName, isOrchestrator);

    return {
      raw: combined,
      cleanName: cleanName,
      isOrchestrator: isOrchestrator,
      effort: effort,
      isNew: isNew,
      element: element,
      family: family
    };
  }

  function isElementInsideExcludedContainer(el) {
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest(
        '[data-markdown-root], [role="dialog"], #ag-custom-context-menu, #ag-custom-context-submenu, [data-ag-plugin-ui], [data-ag-token-ui], [data-ag-metrics-pill], #ag-sb-kebab-menu'
      )
    );
  }

  function isUtilityOrFooterText(text) {
    var t = normalizeText(text).replace(/^[^\w\u4e00-\u9fa5]+/, '').trim();
    if (!t) return true;
    if (NON_MODEL_ROW_REGEX.test(t)) return true;
    if (/^(?:查看用量|View Usage|Upgrade to AI Ultra|Google AI Pro|Google AI Ultra)/i.test(t)) return true;
    return false;
  }

  function getDirectCandidateRows(container) {
    if (!container || !container.querySelectorAll) return [];
    var selector = 'button, [role="menuitem"], [role="menuitemradio"], [role="option"], [data-model-label]';
    var nodes = Array.prototype.slice.call(container.querySelectorAll(selector));
    // Exclude nested buttons inside an outer row (e.g. an info ⓘ button inside a model row)
    return nodes.filter(function (node) {
      if (node.closest && node.closest('[data-ag-plugin-ui]')) return false;
      var parentRow = node.parentElement && node.parentElement.closest ? node.parentElement.closest(selector) : null;
      if (parentRow && container.contains(parentRow) && parentRow !== node) {
        return false;
      }
      var text = extractSpacedText(node) || normalizeText(node.getAttribute('data-model-label') || '');
      if (!text || text.length < 2 || text.length > 140) return false;
      if (isUtilityOrFooterText(text)) return false;
      return true;
    });
  }

  function classifyModelRows(rows) {
    if (!rows || rows.length < 2) return null;
    var effortCount = 0;
    var familyCount = 0;
    var parsedRows = [];

    for (var i = 0; i < rows.length; i++) {
      var rowEl = rows[i];
      var attrLabel = rowEl.getAttribute('data-model-label') || rowEl.getAttribute('aria-label') || '';
      var rawText = extractSpacedText(rowEl);
      var norm = normalizeText(rawText || attrLabel);
      if (EFFORT_ONLY_ROW_REGEX.test(norm)) {
        effortCount++;
        continue;
      }
      var parsed = parseModelRowText(rawText, attrLabel);
      if (parsed.family !== 'other' || parsed.element || KNOWN_FAMILY_REGEX.test(parsed.cleanName)) {
        familyCount++;
      }
      parsedRows.push({ el: rowEl, parsed: parsed });
    }

    // Reject effort-only submenus (e.g. Low / Medium / High / Extra High)
    if (effortCount >= 2 && familyCount < 2) return null;
    if (familyCount < 2) return null;

    return parsedRows;
  }

  function findModelSelectorPopovers(root) {
    var searchRoot = root || doc;
    if (!searchRoot || !searchRoot.querySelectorAll) return [];

    var candidates = [];
    var seen = typeof Set !== 'undefined' ? new Set() : null;

    function isHiddenOrClosed(el) {
      if (!el) return true;
      if (el.hidden) return true;
      if (el.getAttribute) {
        if (el.getAttribute('aria-hidden') === 'true') return true;
        if (el.getAttribute('data-state') === 'closed') return true;
      }
      if (el.closest && el.closest('[hidden], [aria-hidden="true"], [data-state="closed"]')) {
        return true;
      }
      if (typeof getComputedStyle === 'function') {
        try {
          if (getComputedStyle(el).display === 'none') return true;
        } catch (e) {}
      }
      return false;
    }

    function pushCandidate(el) {
      if (!el || el.nodeType !== 1) return;
      if (isElementInsideExcludedContainer(el)) return;
      if (
        (el.getAttribute &&
          (el.getAttribute('data-slot') === 'dropdown-menu-sub-content' ||
            el.getAttribute('data-ag-pt-native-sub') === '1' ||
            el.getAttribute('data-ag-pt-native-sub-popper') === '1')) ||
        (el.closest &&
          el.closest(
            '[data-slot="dropdown-menu-sub-content"], [data-ag-pt-native-sub="1"], [data-ag-pt-native-sub-popper="1"]'
          ))
      ) {
        return;
      }
      if (isHiddenOrClosed(el)) return;
      if (seen) {
        if (seen.has(el)) return;
        seen.add(el);
      } else if (candidates.indexOf(el) !== -1) {
        return;
      }
      candidates.push(el);
    }

    var baseSelectors = [
      '[role="menu"]',
      '[role="listbox"]',
      '[data-slot="dropdown-menu-content"]',
      '[data-slot="popover-content"]',
      '[data-slot="select-content"]',
      '[data-testid*="model-selector"]',
      '.agy-overlay',
      '[data-radix-popper-content-wrapper] > *'
    ];

    var found = searchRoot.querySelectorAll(baseSelectors.join(', '));
    for (var i = 0; i < found.length; i++) {
      var cand = found[i];
      // Skip trigger button itself if matched by [data-testid*="model-selector"]
      if (cand.getAttribute && cand.getAttribute('data-testid') === 'model-selector-trigger') continue;
      pushCandidate(cand);
    }

    // Check aria-controls from trigger button
    var trigger = searchRoot.querySelector ? searchRoot.querySelector('[data-testid="model-selector-trigger"]') : null;
    if (trigger) {
      var ctrlId = trigger.getAttribute('aria-controls');
      if (ctrlId && searchRoot.getElementById) {
        pushCandidate(searchRoot.getElementById(ctrlId));
      } else if (ctrlId && doc && doc.getElementById) {
        pushCandidate(doc.getElementById(ctrlId));
      }
    }

    // Filter to valid model selector popovers
    var matched = [];
    for (var j = 0; j < candidates.length; j++) {
      var el = candidates[j];
      var rows = getDirectCandidateRows(el);
      var classified = classifyModelRows(rows);
      if (classified && classified.length >= 2) {
        matched.push({ popover: el, rows: classified });
      }
    }

    // Pick innermost container when an outer wrapper also matched the exact same rows
    var innermost = matched.filter(function (entry) {
      for (var k = 0; k < matched.length; k++) {
        if (k === matched.indexOf(entry)) continue;
        var other = matched[k];
        if (entry.popover.contains(other.popover) && other.rows.length >= entry.rows.length) {
          return false;
        }
      }
      return true;
    });

    return innermost;
  }

  function detectSvgKind(svg) {
    if (!svg) return 'unknown';
    var cls = String(svg.getAttribute('class') || '').toLowerCase();
    var aria = String(svg.getAttribute('aria-label') || '').toLowerCase();
    var testId = String(svg.getAttribute('data-testid') || '').toLowerCase();
    var html = String(svg.innerHTML || '').toLowerCase();

    if (cls.indexOf('lucide-check') !== -1 || testId.indexOf('check') !== -1 || /20\s*6\s*9\s*17\s*4\s*12|m5\s*13\s*4\s*4l19\s*7/i.test(html)) {
      return 'check';
    }
    if (
      cls.indexOf('chevron') !== -1 ||
      cls.indexOf('arrow') !== -1 ||
      cls.indexOf('caret') !== -1 ||
      testId.indexOf('chevron') !== -1 ||
      /m9\s*18\s*6-6-6-6|9\s+18\s+15\s+12\s+9\s+6|6\s+9\s+12\s+15/i.test(html)
    ) {
      return 'chevron';
    }
    var hasCircle = /<circle\b/i.test(html);
    if (
      cls.indexOf('info') !== -1 ||
      cls.indexOf('help') !== -1 ||
      aria.indexOf('info') !== -1 ||
      aria.indexOf('help') !== -1 ||
      aria.indexOf('detail') !== -1 ||
      testId.indexOf('info') !== -1 ||
      cls.indexOf('circle-alert') !== -1 ||
      (svg.closest && svg.closest('[data-testid*="info"], [aria-label*="info" i]')) ||
      (hasCircle && /(?:m12\s*16v-4|m12\s*8h|12\s+16\s+12\s+12|y1="16"|y2="12"|cy="8")/i.test(html))
    ) {
      return 'info';
    }
    if (!hasCircle && /(?:l\s*6\s*-6|9\s*,?\s*6.*15\s*,?\s*12)/i.test(html)) {
      return 'chevron';
    }
    return 'brand';
  }

  function isLeadingBrandSvg(rowEl, targetSvg) {
    if (!rowEl || !targetSvg) return false;
    var foundSvg = false;
    var isLeading = false;
    var seenText = false;

    function walk(node) {
      if (!node || foundSvg) return;
      if (node === targetSvg) {
        foundSvg = true;
        isLeading = !seenText;
        return;
      }
      if (node.nodeType === 3) {
        if (normalizeText(node.nodeValue || node.textContent || '')) {
          seenText = true;
        }
        return;
      }
      if (node.nodeType === 1) {
        var tag = String(node.tagName || '').toLowerCase();
        if (tag === 'svg') return;
        if (node.childNodes && node.childNodes.length > 0) {
          for (var i = 0; i < node.childNodes.length; i++) {
            walk(node.childNodes[i]);
            if (foundSvg) return;
          }
          return;
        }
        if (node._textContent && normalizeText(node._textContent)) {
          seenText = true;
        }
        if (node.children && node.children.length > 0) {
          for (var j = 0; j < node.children.length; j++) {
            walk(node.children[j]);
            if (foundSvg) return;
          }
          return;
        }
        if (node !== rowEl && normalizeText(node.textContent || '')) {
          seenText = true;
        }
      }
    }

    walk(rowEl);
    return isLeading;
  }

  function isSingleRowWrapper(wrapperEl, rowEl, popoverEl) {
    if (!wrapperEl || wrapperEl.nodeType !== 1) return false;
    if (wrapperEl === rowEl || wrapperEl === popoverEl) return false;
    if (doc && (wrapperEl === doc.body || wrapperEl === doc.documentElement)) return false;
    if (!wrapperEl.contains || !wrapperEl.contains(rowEl)) return false;
    return getDirectCandidateRows(wrapperEl).length <= 1;
  }

  function findInfoTriggerWithinRow(rowEl, svgEl) {
    var cur = svgEl;
    while (cur && cur !== rowEl) {
      if (cur.nodeType === 1) {
        var tag = String(cur.tagName || '').toLowerCase();
        var role = cur.getAttribute ? cur.getAttribute('role') : '';
        var dataSlot = cur.getAttribute ? cur.getAttribute('data-slot') : '';
        if (
          tag === 'button' ||
          tag === 'span' ||
          role === 'button' ||
          dataSlot === 'tooltip-trigger' ||
          (cur.hasAttribute &&
            (cur.hasAttribute('data-state') ||
              cur.hasAttribute('aria-describedby') ||
              cur.hasAttribute('title') ||
              cur.hasAttribute('data-tooltip')))
        ) {
          return cur;
        }
      }
      cur = cur.parentElement;
    }
    return svgEl && svgEl.parentElement && svgEl.parentElement !== rowEl ? svgEl.parentElement : svgEl || null;
  }

  function isRecognizableModelFragment(str) {
    if (!str) return false;
    return Boolean(
      matchElementFromName(str) || KNOWN_FAMILY_REGEX.test(str) || /\b(?:Opus|Sonnet|Haiku)\b/i.test(str)
    );
  }

  function flattenReactText(node, depth) {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (depth > 4) return '';
    if (Array.isArray(node)) {
      var arrParts = [];
      var arrLimit = Math.min(node.length, 20);
      for (var i = 0; i < arrLimit; i++) {
        var part = flattenReactText(node[i], depth + 1);
        if (part) arrParts.push(part);
      }
      return normalizeText(arrParts.join(' '));
    }
    if (typeof node === 'object' && node.$$typeof && node.props && node.props.children !== undefined) {
      return flattenReactText(node.props.children, depth + 1);
    }
    return '';
  }

  function primaryMatchesEntry(primaryRaw, parsed) {
    if (!primaryRaw || !parsed) return true;
    if (parsed.element) {
      var pEl = matchElementFromName(primaryRaw);
      if (pEl && pEl.sym !== parsed.element.sym) return false;
    }
    var cleanMatch = String(parsed.cleanName || '').match(/\b(Opus|Sonnet|Haiku)\b/i);
    var rawMatch = String(primaryRaw).match(/\b(Opus|Sonnet|Haiku)\b/i);
    if (cleanMatch && rawMatch && cleanMatch[1].toLowerCase() !== rawMatch[1].toLowerCase()) {
      return false;
    }
    return true;
  }

  var STRUCTURED_EFFORT_KEY_RE =
    /^(?:effort|effortLevel|thinkingLevel|thinkingMode|thinkingEffort|reasoningEffort|modelEffort)$/i;
  var STRUCTURED_SECONDARY_EFFORT_KEY_RE =
    /^(?:offload|secondary|sub|exec(?:ut(?:ion|or))?|worker|fast|delegate|helper|fallback|routine|light|small|cheap)(?:Model)?(?:Effort|Thinking(?:Level|Mode)?|Reasoning(?:Effort)?|Level)$/i;

  function extractEffortFromObject(obj, depth) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) || obj.nodeType || depth > 2) return '';
    var keys;
    try {
      keys = Object.keys(obj);
    } catch (e) {
      return '';
    }
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!STRUCTURED_EFFORT_KEY_RE.test(k)) continue;
      var v = obj[k];
      if (typeof v === 'string' && formatEffortSubscript(v)) {
        return normalizeText(v);
      }
    }
    var nestedFields = ['modelOrAlias', 'config', 'spec', 'target'];
    for (var ni = 0; ni < nestedFields.length; ni++) {
      var nv = obj[nestedFields[ni]];
      if (nv && typeof nv === 'object') {
        var subEff = extractEffortFromObject(nv, depth + 1);
        if (subEff) return subEff;
      }
    }
    return '';
  }

  function extractModelStringFromObject(obj, depth) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) || obj.nodeType || depth > 2) return '';
    var fields = ['displayName', 'label', 'name', 'modelName', 'model', 'id', 'alias'];
    for (var fi = 0; fi < fields.length; fi++) {
      var fv = obj[fields[fi]];
      if (typeof fv === 'string') {
        var cand = normalizeText(fv.replace(/[_-]+/g, ' ').replace(/^MODEL\s+/i, ''));
        if (isRecognizableModelFragment(cand)) {
          return cand;
        }
      }
    }
    var nestedFields = ['modelOrAlias', 'config', 'spec', 'target'];
    for (var ni = 0; ni < nestedFields.length; ni++) {
      var nv = obj[nestedFields[ni]];
      if (nv && typeof nv === 'object') {
        var subModel = extractModelStringFromObject(nv, depth + 1);
        if (subModel) return subModel;
      }
    }
    return '';
  }

  function normalizeStructuredModelRef(val) {
    if (!val) return null;
    if (typeof val === 'string') {
      var rawProtoEffort = extractEffortFromFragment(val);
      var s = normalizeText(val.replace(/[_-]+/g, ' ').replace(/^MODEL\s+/i, ''));
      if (!isRecognizableModelFragment(s)) return null;
      return { raw: s, effort: rawProtoEffort || extractEffortFromFragment(s) };
    }
    if (typeof val === 'object' && !Array.isArray(val) && !val.nodeType) {
      var base = extractModelStringFromObject(val, 0);
      if (!base) return null;
      var eff = extractEffortFromObject(val, 0) || extractEffortFromFragment(base);
      return { raw: base, effort: eff };
    }
    return null;
  }

  function extractOffloadFromReactFiber(rowEl, infoTriggerEl, parentWrapperEl, parsed, popoverEl) {
    try {
      var winObj = typeof window !== 'undefined' ? window : null;
      var useSet = typeof Set !== 'undefined';
      var visited = useSet ? new Set() : [];
      var budget = { count: 0, max: 260 };
      var textHit = null;
      var structuredSecondaryHit = null;
      var secondaryEffortHit = '';
      var SKIP_KEY_RE =
        /^(?:_owner|_store|stateNode|alternate|return|child|sibling|ref|style|className|svg|d|viewBox)$|^on[A-Z]/;
      var SECONDARY_KEY_RE =
        /^(?:offload|secondary|sub|exec(?:ut(?:ion|or))?|worker|fast|delegate|helper|fallback|routine|light|small|cheap)(?:Model|ModelName|ModelId|Label|Alias|Target|Config)?$/i;

      function isComplete() {
        return Boolean(
          textHit &&
            (extractEffortFromFragment(textHit.pair.secondaryRaw) ||
              secondaryEffortHit ||
              (structuredSecondaryHit && structuredSecondaryHit.effort))
        );
      }

      function markVisited(obj) {
        if (useSet) {
          if (visited.has(obj)) return false;
          visited.add(obj);
          return true;
        }
        if (visited.indexOf(obj) !== -1) return false;
        visited.push(obj);
        return true;
      }

      function scanValue(val, depth) {
        if (isComplete() || budget.count >= budget.max || depth > 7) return;
        if (val === null || val === undefined) return;
        var t = typeof val;
        if (t === 'function' || t === 'symbol' || t === 'boolean' || t === 'number') return;
        if (t === 'string') {
          budget.count++;
          if (!textHit && val.length >= 6 && val.length <= 420) {
            var sPair = extractOffloadModelsFromText(val);
            if (sPair && primaryMatchesEntry(sPair.primaryRaw, parsed)) {
              textHit = { pair: sPair, fullText: normalizeText(val) };
            }
          }
          return;
        }
        if (t !== 'object') return;
        if (val.nodeType || val === doc || (winObj && val === winObj)) return;
        if (!markVisited(val)) return;
        budget.count++;

        if (!textHit && (Array.isArray(val) || val.$$typeof)) {
          var flat = flattenReactText(val, 0);
          if (flat && flat.length >= 6 && flat.length <= 420) {
            var fPair = extractOffloadModelsFromText(flat);
            if (fPair && primaryMatchesEntry(fPair.primaryRaw, parsed)) {
              textHit = { pair: fPair, fullText: flat };
              if (isComplete()) return;
            }
          }
        }

        if (Array.isArray(val)) {
          var arrLim = Math.min(val.length, 24);
          for (var ai = 0; ai < arrLim && !isComplete() && budget.count < budget.max; ai++) {
            scanValue(val[ai], depth + 1);
          }
          return;
        }

        var keys;
        try {
          keys = Object.keys(val);
        } catch (ek) {
          return;
        }
        for (var ki = 0; ki < keys.length && !isComplete() && budget.count < budget.max; ki++) {
          var k = keys[ki];
          if (SKIP_KEY_RE.test(k)) continue;
          var childVal;
          try {
            childVal = val[k];
          } catch (ev) {
            continue;
          }
          if (
            !secondaryEffortHit &&
            STRUCTURED_SECONDARY_EFFORT_KEY_RE.test(k) &&
            typeof childVal === 'string' &&
            formatEffortSubscript(childVal)
          ) {
            secondaryEffortHit = normalizeText(childVal);
          }
          if (SECONDARY_KEY_RE.test(k)) {
            var refObj = normalizeStructuredModelRef(childVal);
            if (refObj) {
              if (!structuredSecondaryHit) structuredSecondaryHit = refObj;
              if (refObj.effort && !secondaryEffortHit) secondaryEffortHit = refObj.effort;
            }
          }
          scanValue(childVal, depth + 1);
        }
      }

      var seeds = [];
      function addSeed(el) {
        if (el && el.nodeType === 1 && seeds.indexOf(el) === -1) {
          seeds.push(el);
        }
      }
      addSeed(infoTriggerEl);
      addSeed(rowEl);
      if (rowEl && rowEl.querySelectorAll) {
        var rowDescs = rowEl.querySelectorAll('*');
        var descLim = Math.min(rowDescs.length, 25);
        for (var rd = 0; rd < descLim; rd++) {
          addSeed(rowDescs[rd]);
        }
      }
      if (parentWrapperEl && isSingleRowWrapper(parentWrapperEl, rowEl, popoverEl)) {
        addSeed(parentWrapperEl);
        if (parentWrapperEl.children) {
          var pwLim = Math.min(parentWrapperEl.children.length, 10);
          for (var pw = 0; pw < pwLim; pw++) {
            if (parentWrapperEl.children[pw] !== rowEl) {
              addSeed(parentWrapperEl.children[pw]);
            }
          }
        }
      }

      for (var si = 0; si < seeds.length && !isComplete() && budget.count < budget.max; si++) {
        var seed = seeds[si];
        var ownKeys;
        try {
          ownKeys = typeof Object.getOwnPropertyNames === 'function' ? Object.getOwnPropertyNames(seed) : Object.keys(seed);
        } catch (eKeys) {
          ownKeys = Object.keys(seed);
        }
        for (var ok = 0; ok < ownKeys.length && !isComplete() && budget.count < budget.max; ok++) {
          var propName = ownKeys[ok];
          if (propName.indexOf('__reactProps$') === 0) {
            scanValue(seed[propName], 0);
          } else if (propName.indexOf('__reactFiber$') === 0 || propName.indexOf('__reactInternalInstance$') === 0) {
            var fiber = seed[propName];
            var hops = 0;
            while (fiber && typeof fiber === 'object' && hops < 14 && !isComplete() && budget.count < budget.max) {
              var stNode = fiber.stateNode;
              if (
                stNode &&
                stNode.nodeType === 1 &&
                stNode !== rowEl &&
                stNode !== infoTriggerEl &&
                stNode !== parentWrapperEl
              ) {
                if (
                  stNode === popoverEl ||
                  (doc && (stNode === doc.body || stNode === doc.documentElement)) ||
                  !isSingleRowWrapper(stNode, rowEl, popoverEl)
                ) {
                  break;
                }
              }
              if (fiber.memoizedProps) scanValue(fiber.memoizedProps, 0);
              if (!isComplete() && fiber.pendingProps) scanValue(fiber.pendingProps, 0);

              var sib = fiber.sibling;
              var sibCount = 0;
              while (sib && typeof sib === 'object' && sibCount < 3 && !isComplete() && budget.count < budget.max) {
                if (sib.memoizedProps) scanValue(sib.memoizedProps, 0);
                sib = sib.sibling;
                sibCount++;
              }

              var ch = fiber.child;
              var chCount = 0;
              while (ch && typeof ch === 'object' && chCount < 3 && !isComplete() && budget.count < budget.max) {
                if (ch.memoizedProps) scanValue(ch.memoizedProps, 0);
                ch = ch.sibling;
                chCount++;
              }

              fiber = fiber.return;
              hops++;
            }
          }
        }
      }

      if (textHit) {
        var resolvedSecEff =
          extractEffortFromFragment(textHit.pair.secondaryRaw) ||
          secondaryEffortHit ||
          (structuredSecondaryHit && structuredSecondaryHit.effort) ||
          '';
        return {
          pair: textHit.pair,
          secondaryEffort: resolvedSecEff,
          fullText: textHit.fullText
        };
      }
      if (structuredSecondaryHit) {
        return {
          pair: { primaryRaw: '', secondaryRaw: structuredSecondaryHit.raw },
          secondaryEffort: structuredSecondaryHit.effort || secondaryEffortHit || '',
          fullText: ''
        };
      }
      return null;
    } catch (eFiber) {
      return null;
    }
  }

  function inspectNativeRow(rowEl, parsed, triggerTextNorm, popoverEl) {
    var svgs = rowEl.querySelectorAll ? Array.prototype.slice.call(rowEl.querySelectorAll('svg')) : [];
    var brandSvg = null;
    var infoTriggerEl = null;
    var hasCheckSvg = false;
    var hasChevronSvg = false;

    for (var i = 0; i < svgs.length; i++) {
      var kind = detectSvgKind(svgs[i]);
      if (kind === 'check') {
        hasCheckSvg = true;
      } else if (kind === 'chevron') {
        hasChevronSvg = true;
      } else if (kind === 'info' && !infoTriggerEl) {
        var candidateInfo = findInfoTriggerWithinRow(rowEl, svgs[i]);
        if (candidateInfo && candidateInfo !== rowEl) {
          infoTriggerEl = candidateInfo;
        }
      } else if (kind === 'brand' && !brandSvg && isLeadingBrandSvg(rowEl, svgs[i])) {
        brandSvg = svgs[i];
      }
    }

    if (!infoTriggerEl && rowEl.querySelector) {
      var fallbackTipTrigger = rowEl.querySelector('[data-slot="tooltip-trigger"], [aria-describedby], [data-tooltip]');
      if (fallbackTipTrigger && fallbackTipTrigger !== rowEl) {
        infoTriggerEl = fallbackTipTrigger;
      }
    }

    var parentWrapperEl = isSingleRowWrapper(rowEl.parentElement, rowEl, popoverEl) ? rowEl.parentElement : null;
    if (parentWrapperEl && !infoTriggerEl && parentWrapperEl.children) {
      for (var pwi = 0; pwi < parentWrapperEl.children.length && !infoTriggerEl; pwi++) {
        var pwChild = parentWrapperEl.children[pwi];
        if (!pwChild || pwChild === rowEl) continue;
        var pwSvgs = pwChild.querySelectorAll ? pwChild.querySelectorAll('svg') : [];
        for (var psi = 0; psi < pwSvgs.length; psi++) {
          if (detectSvgKind(pwSvgs[psi]) === 'info') {
            infoTriggerEl = findInfoTriggerWithinRow(parentWrapperEl, pwSvgs[psi]) || pwChild;
            break;
          }
        }
        if (!infoTriggerEl && pwChild.querySelector) {
          var sibTrig = pwChild.querySelector(
            '[data-slot="tooltip-trigger"], [data-state], [aria-describedby], [title], [data-tooltip]'
          );
          if (sibTrig) infoTriggerEl = sibTrig;
        }
      }
    }

    var parentTooltipTriggerEl = null;
    if (
      parentWrapperEl &&
      parentWrapperEl.hasAttribute &&
      (parentWrapperEl.hasAttribute('data-state') ||
        parentWrapperEl.getAttribute('data-slot') === 'tooltip-trigger' ||
        parentWrapperEl.hasAttribute('aria-describedby'))
    ) {
      parentTooltipTriggerEl = parentWrapperEl;
    }

    var offloadDesc = '';
    var offloadSecondaryRaw = '';
    var offloadSecondaryEffort = '';
    var descSources = [rowEl, infoTriggerEl, parentWrapperEl];
    if (rowEl.querySelectorAll) {
      var allDescs = rowEl.querySelectorAll('*');
      var lim = Math.min(allDescs.length, 25);
      for (var di = 0; di < lim; di++) {
        descSources.push(allDescs[di]);
      }
    }

    for (var ds = 0; ds < descSources.length && !offloadDesc; ds++) {
      var srcEl = descSources[ds];
      if (!srcEl || !srcEl.getAttribute) continue;
      var attrCandidates = [
        srcEl.getAttribute('title'),
        srcEl.getAttribute('aria-label'),
        srcEl.getAttribute('aria-description'),
        srcEl.getAttribute('data-tooltip')
      ];
      for (var ac = 0; ac < attrCandidates.length; ac++) {
        var attrPair = attrCandidates[ac] ? extractOffloadModelsFromText(attrCandidates[ac]) : null;
        if (attrPair) {
          offloadDesc = normalizeText(attrCandidates[ac]);
          offloadSecondaryEffort = extractEffortFromFragment(attrPair.secondaryRaw);
          break;
        }
      }
      if (!offloadDesc && doc && doc.getElementById) {
        var descId = srcEl.getAttribute('aria-describedby');
        if (descId) {
          var descParts = String(descId).split(/\s+/);
          for (var dp = 0; dp < descParts.length && !offloadDesc; dp++) {
            var descEl = descParts[dp] ? doc.getElementById(descParts[dp]) : null;
            var idPair = descEl ? extractOffloadModelsFromText(descEl.textContent || '') : null;
            if (idPair) {
              offloadDesc = normalizeText(descEl.textContent || '');
              offloadSecondaryEffort = extractEffortFromFragment(idPair.secondaryRaw);
            }
          }
        }
      }
    }

    if (parsed && parsed.isOrchestrator && !offloadDesc) {
      var fiberHit = extractOffloadFromReactFiber(rowEl, infoTriggerEl, parentWrapperEl, parsed, popoverEl);
      if (fiberHit && fiberHit.pair && fiberHit.pair.secondaryRaw) {
        offloadDesc = fiberHit.fullText || '';
        offloadSecondaryRaw = fiberHit.pair.secondaryRaw;
        offloadSecondaryEffort = fiberHit.secondaryEffort || '';
        if (parsed.cleanName) {
          orchestratorSecondaryCache[parsed.cleanName] = {
            raw: fiberHit.pair.secondaryRaw,
            effort: offloadSecondaryEffort
          };
        }
      }
    }

    var isCheckedAttr =
      rowEl.getAttribute('aria-checked') === 'true' ||
      rowEl.getAttribute('aria-selected') === 'true' ||
      rowEl.getAttribute('data-state') === 'checked' ||
      rowEl.getAttribute('data-selected') === 'true';

    var textHasCheck = /[✓✔]/.test(rowEl.textContent || '');
    var triggerParsed = triggerTextNorm ? parseModelRowText(triggerTextNorm) : null;
    var matchesTrigger = false;
    if (triggerTextNorm) {
      var cleanLow = normalizeText(parsed.cleanName).toLowerCase();
      var trigRawLow = normalizeText(triggerTextNorm).toLowerCase();
      var trigCleanLow = triggerParsed ? normalizeText(triggerParsed.cleanName).toLowerCase() : '';
      if (cleanLow && (cleanLow === trigRawLow || (trigCleanLow && cleanLow === trigCleanLow))) {
        matchesTrigger = true;
      } else if (
        triggerParsed &&
        Boolean(parsed.isOrchestrator) === Boolean(triggerParsed.isOrchestrator) &&
        parsed.element &&
        triggerParsed.element &&
        parsed.element.z === triggerParsed.element.z
      ) {
        matchesTrigger = true;
      }
    }

    var isActive = isCheckedAttr || hasCheckSvg || textHasCheck || matchesTrigger;

    var hasSubmenu =
      rowEl.getAttribute('aria-haspopup') === 'menu' ||
      rowEl.getAttribute('aria-haspopup') === 'true' ||
      rowEl.hasAttribute('aria-expanded') ||
      hasChevronSvg ||
      /(?:›|>)\s*$/.test(normalizeText(rowEl.textContent || ''));

    var isDisabled =
      Boolean(rowEl.disabled) ||
      rowEl.getAttribute('aria-disabled') === 'true' ||
      rowEl.hasAttribute('data-disabled');

    return {
      el: rowEl,
      parsed: parsed,
      brandSvg: brandSvg,
      infoTriggerEl: infoTriggerEl,
      parentTooltipTriggerEl: parentTooltipTriggerEl,
      offloadDesc: offloadDesc,
      offloadSecondaryRaw: offloadSecondaryRaw,
      offloadSecondaryEffort: offloadSecondaryEffort,
      isActive: isActive,
      hasSubmenu: hasSubmenu,
      isDisabled: isDisabled
    };
  }

  function detectLang(popoverEl) {
    var htmlEl = doc && doc.documentElement;
    if (htmlEl) {
      var agLang = htmlEl.getAttribute('data-ag-lang');
      if (agLang === 'en') return 'en';
      if (agLang && agLang.indexOf('zh') === 0) return 'zh';
    }
    if (g.__ag_runtime_ui_lang === 'en') return 'en';
    if (g.__ag_runtime_ui_lang && String(g.__ag_runtime_ui_lang).indexOf('zh') === 0) return 'zh';
    var txt = popoverEl ? String(popoverEl.textContent || '') : '';
    if (/模型|查看用量|编排器|超高|升级方案/.test(txt)) return 'zh';
    return 'en';
  }

  function cloneBrandIcon(svgEl, family) {
    if (!doc) return null;
    if (svgEl && svgEl.cloneNode) {
      var clone = svgEl.cloneNode(true);
      clone.removeAttribute('id');
      clone.setAttribute('aria-hidden', 'true');
      clone.classList.add('ag-pt-brand-svg');
      return clone;
    }
    // Clean fallback inline SVG icons for Gemini / Claude / Orchestrator
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS ? doc.createElementNS(ns, 'svg') : doc.createElement('svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('ag-pt-brand-svg');
    var path = doc.createElementNS ? doc.createElementNS(ns, 'path') : doc.createElement('path');
    if (family === 'claude') {
      path.setAttribute('fill', '#d97757');
      path.setAttribute(
        'd',
        'M8 1.5l1.3 4 3.9-1.7-2.4 3.4 3.7 1.8-4.1.4.8 4.1-3.2-2.7-3.2 2.7.8-4.1-4.1-.4 3.7-1.8-2.4-3.4 3.9 1.7z'
      );
    } else if (family === 'orchestrator') {
      path.setAttribute('fill', 'currentColor');
      path.setAttribute(
        'd',
        'M8 1.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm-4.5 9a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm9 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM8 4.5v3m0 0l-4 3m4-3l4 3'
      );
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.2');
    } else {
      path.setAttribute('fill', '#60a5fa');
      path.setAttribute('d', 'M8 1c.7 3.6 3.4 6.3 7 7-3.6.7-6.3 3.4-7 7-.7-3.6-3.4-6.3-7-7 3.6-.7 6.3-3.4 7-7z');
    }
    svg.appendChild(path);
    return svg;
  }

  function createEl(tag, className, textContent) {
    var el = doc.createElement(tag);
    if (className) el.className = className;
    if (textContent !== undefined && textContent !== null) {
      el.textContent = String(textContent);
    }
    return el;
  }

  function getTriggerModelText() {
    if (!doc || !doc.querySelector) return '';
    var trigger = doc.querySelector('[data-testid="model-selector-trigger"]');
    if (trigger) {
      return extractSpacedText(trigger);
    }
    if (doc.querySelectorAll) {
      var openBtns = doc.querySelectorAll('button[aria-expanded="true"], button[data-state="open"]');
      for (var i = 0; i < openBtns.length; i++) {
        var b = openBtns[i];
        if (b.closest && b.closest('[data-ag-plugin-ui], [data-ag-pt-host]')) continue;
        var txt = extractSpacedText(b);
        if (txt && txt.length <= 60) {
          var p = parseModelRowText(txt);
          if (p && (p.element || p.family === 'claude' || p.family === 'gpt' || p.isOrchestrator)) {
            return txt;
          }
        }
      }
    }
    return '';
  }

  function findNativeHeader(popoverEl, firstRowEl) {
    if (!popoverEl || !popoverEl.querySelectorAll) return null;
    if (typeof popoverEl.querySelector === 'function') {
      var existing = popoverEl.querySelector('[data-ag-pt-native-header="1"]');
      if (existing) return existing;
    }
    var candidates = popoverEl.querySelectorAll('div, span, p, h1, h2, h3, h4, header');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.closest && el.closest('[data-ag-plugin-ui]')) continue;
      if (firstRowEl && (el === firstRowEl || el.contains(firstRowEl) || firstRowEl.contains(el))) continue;
      var txt = normalizeText(el.textContent || '');
      if (txt === '模型' || txt === 'Model' || txt === 'Models' || txt === 'Select Model' || txt === '选择模型') {
        if (el.children.length === 0) return el;
      }
    }
    return null;
  }

  function computeEffectiveMaxRow(scaleMode, elementMap) {
    if (scaleMode === 'full') return 10;
    var maxPeriod = 3;
    Object.keys(elementMap).forEach(function (zStr) {
      var entry = elementMap[zStr];
      if (!entry || !entry.elMeta) return;
      var r = entry.elMeta.row;
      if (r <= 7 && r > maxPeriod) maxPeriod = r;
      if (r >= 9) maxPeriod = 10;
    });
    return maxPeriod;
  }

  function dispatchMouseEvent(target, type, rect) {
    var cx = rect ? rect.left + rect.width / 2 : 0;
    var cy = rect ? rect.top + rect.height / 2 : 0;
    var init = {
      bubbles: true,
      cancelable: true,
      view: typeof window !== 'undefined' ? window : undefined,
      clientX: cx,
      clientY: cy,
      button: 0,
      buttons: type === 'pointerdown' || type === 'mousedown' ? 1 : 0
    };
    try {
      if (typeof PointerEvent === 'function' && type.indexOf('pointer') === 0) {
        target.dispatchEvent(
          new PointerEvent(
            type,
            Object.assign({}, init, {
              pointerId: 1,
              pointerType: 'mouse',
              isPrimary: true
            })
          )
        );
        return;
      }
    } catch (e) {}
    try {
      if (typeof MouseEvent === 'function') {
        target.dispatchEvent(new MouseEvent(type, init));
        return;
      }
    } catch (e2) {}
    try {
      if (typeof Event === 'function') {
        target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
      }
    } catch (e3) {}
  }

  function positionNativeProxy(nativeRowEl, triggerEl, popoverEl) {
    if (!nativeRowEl || !popoverEl) return null;
    if (popoverEl.querySelectorAll) {
      var prevProxies = popoverEl.querySelectorAll('[data-ag-pt-proxy-active="1"]');
      for (var p = 0; p < prevProxies.length; p++) {
        if (prevProxies[p] !== nativeRowEl) {
          prevProxies[p].removeAttribute('data-ag-pt-proxy-active');
        }
      }
    }
    try {
      if (
        triggerEl &&
        typeof triggerEl.getBoundingClientRect === 'function' &&
        typeof popoverEl.getBoundingClientRect === 'function'
      ) {
        var trigRect = triggerEl.getBoundingClientRect();
        var hostParent = nativeRowEl.offsetParent || popoverEl;
        var hostRect = hostParent.getBoundingClientRect();
        var relLeft = Math.round(trigRect.left - hostRect.left);
        var relTop = Math.round(trigRect.top - hostRect.top);
        var relW = Math.max(24, Math.round(trigRect.width));
        var relH = Math.max(24, Math.round(trigRect.height));

        nativeRowEl.style.setProperty('--ag-pt-proxy-left', relLeft + 'px');
        nativeRowEl.style.setProperty('--ag-pt-proxy-top', relTop + 'px');
        nativeRowEl.style.setProperty('--ag-pt-proxy-w', relW + 'px');
        nativeRowEl.style.setProperty('--ag-pt-proxy-h', relH + 'px');
        nativeRowEl.setAttribute('data-ag-pt-proxy-active', '1');
        return trigRect;
      }
    } catch (e) {}
    try {
      return typeof nativeRowEl.getBoundingClientRect === 'function' ? nativeRowEl.getBoundingClientRect() : null;
    } catch (e2) {}
    return null;
  }

  function clickNativeElementExactlyOnce(targetEl, targetRect) {
    if (!targetEl) return;

    // Unhide native submenu container & its popper/shell ancestors right before clicking
    var anc = targetEl;
    while (anc && anc.nodeType === 1) {
      if (anc.hasAttribute && anc.hasAttribute('data-ag-pt-native-sub')) {
        anc.removeAttribute('data-ag-pt-native-sub');
      }
      if (anc.hasAttribute && anc.hasAttribute('data-ag-pt-native-sub-popper')) {
        anc.removeAttribute('data-ag-pt-native-sub-popper');
      }
      anc = anc.parentElement;
    }

    if (typeof targetEl.setAttribute === 'function') {
      targetEl.setAttribute('data-ag-pt-clicking', '1');
    }

    var nativeClickFired = false;
    var onNativeClick = function () {
      nativeClickFired = true;
    };
    if (typeof targetEl.addEventListener === 'function') {
      targetEl.addEventListener('click', onNativeClick, true);
    }

    try {
      try {
        if (typeof targetEl.focus === 'function') {
          targetEl.focus({ preventScroll: true });
        }
      } catch (e) {}

      dispatchMouseEvent(targetEl, 'pointerenter', targetRect);
      dispatchMouseEvent(targetEl, 'pointermove', targetRect);
      dispatchMouseEvent(targetEl, 'pointerdown', targetRect);
      dispatchMouseEvent(targetEl, 'mousedown', targetRect);
      dispatchMouseEvent(targetEl, 'pointerup', targetRect);
      dispatchMouseEvent(targetEl, 'mouseup', targetRect);

      if (!nativeClickFired) {
        if (typeof targetEl.click === 'function') {
          targetEl.click();
        } else {
          dispatchMouseEvent(targetEl, 'click', targetRect);
        }
      }
    } finally {
      if (typeof targetEl.removeEventListener === 'function') {
        targetEl.removeEventListener('click', onNativeClick, true);
      }
      if (typeof targetEl.removeAttribute === 'function') {
        targetEl.removeAttribute('data-ag-pt-clicking');
      }
    }
  }

  function activateNativeRow(nativeRowEl, triggerEl, popoverEl, triggerHoverFirst) {
    if (!nativeRowEl || !popoverEl) return;
    var targetRect = positionNativeProxy(nativeRowEl, triggerEl, popoverEl);
    if (triggerHoverFirst) {
      dispatchMouseEvent(nativeRowEl, 'pointerenter', targetRect);
      dispatchMouseEvent(nativeRowEl, 'pointerover', targetRect);
      dispatchMouseEvent(nativeRowEl, 'pointermove', targetRect);
      dispatchMouseEvent(nativeRowEl, 'mouseenter', targetRect);
      dispatchMouseEvent(nativeRowEl, 'mouseover', targetRect);
    }
    clickNativeElementExactlyOnce(nativeRowEl, targetRect);
  }

  function triggerNativeSubmenuOpen(nativeRowEl, triggerEl, popoverEl) {
    if (!nativeRowEl || !popoverEl) return;
    var targetRect = positionNativeProxy(nativeRowEl, triggerEl, popoverEl);
    dispatchMouseEvent(nativeRowEl, 'pointerenter', targetRect);
    dispatchMouseEvent(nativeRowEl, 'pointerover', targetRect);
    dispatchMouseEvent(nativeRowEl, 'pointermove', targetRect);
    dispatchMouseEvent(nativeRowEl, 'mouseenter', targetRect);
    dispatchMouseEvent(nativeRowEl, 'mouseover', targetRect);

    // If the row contains a nested submenu trigger child, also hover it
    if (nativeRowEl.querySelector) {
      var nestedSub = nativeRowEl.querySelector('[aria-haspopup="menu"]');
      if (nestedSub && nestedSub !== nativeRowEl) {
        dispatchMouseEvent(nestedSub, 'pointerenter', targetRect);
        dispatchMouseEvent(nestedSub, 'pointermove', targetRect);
        dispatchMouseEvent(nestedSub, 'mouseenter', targetRect);
      }
    }
  }

  function triggerNestedSubmenuOpen(subItemEl) {
    if (!subItemEl) return;
    var subRect = null;
    try {
      if (typeof subItemEl.getBoundingClientRect === 'function') {
        subRect = subItemEl.getBoundingClientRect();
      }
    } catch (e) {}
    var nudgedRect = subRect
      ? {
          left: subRect.left + 1,
          top: subRect.top,
          width: subRect.width,
          height: subRect.height
        }
      : null;

    dispatchMouseEvent(subItemEl, 'pointerenter', subRect);
    dispatchMouseEvent(subItemEl, 'pointerover', subRect);
    dispatchMouseEvent(subItemEl, 'pointermove', subRect);
    dispatchMouseEvent(subItemEl, 'pointermove', nudgedRect);
    dispatchMouseEvent(subItemEl, 'mouseenter', subRect);
    dispatchMouseEvent(subItemEl, 'mouseover', subRect);

    if (subItemEl.querySelector) {
      var nestedSub = subItemEl.querySelector('[aria-haspopup="menu"]');
      if (nestedSub && nestedSub !== subItemEl) {
        dispatchMouseEvent(nestedSub, 'pointerenter', subRect);
        dispatchMouseEvent(nestedSub, 'pointermove', nudgedRect);
        dispatchMouseEvent(nestedSub, 'mouseenter', subRect);
      }
    }
  }

  function triggerNativeSubmenuKeyboardFallback(nativeRowEl) {
    if (!nativeRowEl) return;
    try {
      if (typeof nativeRowEl.focus === 'function') {
        nativeRowEl.focus({ preventScroll: true });
      }
    } catch (e) {}
    try {
      if (typeof KeyboardEvent === 'function') {
        nativeRowEl.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'ArrowRight',
            code: 'ArrowRight',
            bubbles: true,
            cancelable: true
          })
        );
        return;
      }
    } catch (e2) {}
    try {
      if (typeof Event === 'function') {
        var ev = new Event('keydown', { bubbles: true, cancelable: true });
        ev.key = 'ArrowRight';
        nativeRowEl.dispatchEvent(ev);
      }
    } catch (e3) {}
  }

  var EFFORT_ITEM_PREFIX_RE =
    /^(?:最低|低|中|高|超高|最高|Minimal|Low|Medium|High|Extra\s+High|XHigh|Max)(?:\b|\s|·|\(|$)/i;

  function isElementLiveInOpenMenu(el) {
    if (!el || !el.isConnected) return false;
    if (el.hidden) return false;
    if (el.getAttribute) {
      if (el.getAttribute('aria-hidden') === 'true') return false;
      if (el.getAttribute('data-state') === 'closed') return false;
      if (el.getAttribute('aria-disabled') === 'true') return false;
    }
    if (el.closest && el.closest('[hidden], [aria-hidden="true"], [data-state="closed"]')) return false;
    if (typeof getComputedStyle === 'function') {
      try {
        if (getComputedStyle(el).display === 'none') return false;
      } catch (e) {}
    }
    return true;
  }

  function findNativeSubmenu(popoverEl, allowModelSubmenu, excludeMenuEl) {
    if (!doc || !doc.querySelectorAll) return null;
    var selectors =
      '[role="menu"], [role="listbox"], [data-slot="dropdown-menu-sub-content"], [data-radix-menu-content], .agy-overlay';
    var menus = doc.querySelectorAll(selectors);
    var effortMatch = null;
    var modelMatch = null;

    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (!m || m === popoverEl) continue;
      if (excludeMenuEl && (m === excludeMenuEl || (m.contains && m.contains(excludeMenuEl)))) continue;
      if (popoverEl && m.contains && m.contains(popoverEl)) continue;
      if (m.getAttribute && m.getAttribute('data-ag-pt-host') === '1') continue;
      if (m.closest && m.closest('[data-ag-plugin-ui="1"]')) continue;
      if (m.hidden || m.getAttribute('aria-hidden') === 'true' || m.getAttribute('data-state') === 'closed') continue;
      if (m.closest && m.closest('[hidden], [aria-hidden="true"], [data-state="closed"]')) continue;
      if (typeof getComputedStyle === 'function') {
        try {
          if (getComputedStyle(m).display === 'none') continue;
        } catch (e) {}
      }

      var itemSel = 'button, [role="menuitem"], [role="menuitemradio"], [role="option"], [data-model-label]';
      var rawAll = m.querySelectorAll ? Array.prototype.slice.call(m.querySelectorAll(itemSel)) : [];
      var rawItems = rawAll.filter(function (node) {
        var pRow = node.parentElement && node.parentElement.closest ? node.parentElement.closest(itemSel) : null;
        return !(pRow && m.contains(pRow) && pRow !== node);
      });

      var effortItems = [];
      var modelItems = [];
      var modelFamilyHits = 0;

      for (var j = 0; j < rawItems.length; j++) {
        var itemEl = rawItems[j];
        var label = extractSpacedText(itemEl) || normalizeText(itemEl.getAttribute('data-model-label') || '');
        if (!label) continue;
        var isChecked =
          itemEl.getAttribute('aria-checked') === 'true' ||
          itemEl.getAttribute('aria-selected') === 'true' ||
          itemEl.getAttribute('data-state') === 'checked' ||
          /[✓✔]/.test(itemEl.textContent || '') ||
          Boolean(itemEl.querySelector && itemEl.querySelector('.lucide-check, [data-testid*="check"]'));

        if (KNOWN_FAMILY_REGEX.test(label)) modelFamilyHits++;
        if (EFFORT_ITEM_PREFIX_RE.test(label)) {
          var cleanEffortLabel = normalizeText(label.replace(/[✓✔]/g, ''));
          effortItems.push({
            el: itemEl,
            label: cleanEffortLabel,
            effortKey: normalizeEffortKey(cleanEffortLabel),
            isChecked: isChecked,
            index: effortItems.length
          });
        } else if (allowModelSubmenu && !isUtilityOrFooterText(label)) {
          var attrLbl = itemEl.getAttribute('data-model-label') || itemEl.getAttribute('aria-label') || '';
          var parsedItem = parseModelRowText(label, attrLbl);
          if (
            parsedItem.family !== 'other' ||
            parsedItem.element ||
            KNOWN_FAMILY_REGEX.test(parsedItem.cleanName)
          ) {
            var svgs = itemEl.querySelectorAll ? itemEl.querySelectorAll('svg') : [];
            var hasChev = false;
            for (var si = 0; si < svgs.length; si++) {
              if (detectSvgKind(svgs[si]) === 'chevron') {
                hasChev = true;
                break;
              }
            }
            var hasSub =
              itemEl.getAttribute('aria-haspopup') === 'menu' ||
              itemEl.getAttribute('aria-haspopup') === 'true' ||
              itemEl.hasAttribute('aria-expanded') ||
              hasChev ||
              /(?:›|>)\s*$/.test(normalizeText(itemEl.textContent || ''));
            modelItems.push({
              el: itemEl,
              label: parsedItem.cleanName,
              effort: parsedItem.effort,
              element: parsedItem.element,
              parsed: parsedItem,
              isChecked: isChecked,
              hasSubmenu: hasSub
            });
          }
        }
      }

      if (!effortMatch && effortItems.length >= 2 && modelFamilyHits < 2) {
        for (var ei = 0; ei < effortItems.length; ei++) {
          effortItems[ei].siblingCount = effortItems.length;
        }
        effortMatch = { menuEl: m, kind: 'effort', items: effortItems };
        break;
      }
      if (allowModelSubmenu && !modelMatch && modelItems.length >= 1) {
        modelMatch = { menuEl: m, kind: 'models', items: modelItems };
      }
    }
    return effortMatch || modelMatch;
  }

  function findNativeEffortSubmenu(popoverEl, excludeMenuEl) {
    return findNativeSubmenu(popoverEl, false, excludeMenuEl);
  }

  function dismissChuanbanContextMenu() {
    if (!doc || !doc.getElementById) return;
    var cm = doc.getElementById('ag-custom-context-menu');
    if (cm && cm.parentNode) cm.parentNode.removeChild(cm);
    var csm = doc.getElementById('ag-custom-context-submenu');
    if (csm && csm.parentNode) csm.parentNode.removeChild(csm);
  }

  var activeEffortMenu = null;
  var activeEffortTimers = [];
  var activeEffortDismissCleanup = null;
  var activeEffortRootShieldCleanup = null;
  var activeEffortWaitCleanup = null;
  var activeEffortTriggerEl = null;
  var activeEffortSubTriggerEl = null;

  function hideNativeSubmenuTree(subMenuEl, popoverEl) {
    if (!subMenuEl || !doc) return;
    subMenuEl.setAttribute('data-ag-pt-native-sub', '1');

    var vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
    var vh = (typeof window !== 'undefined' && window.innerHeight) || 800;
    var cur = subMenuEl.parentElement;
    var depth = 0;

    while (cur && cur.nodeType === 1 && depth < 4) {
      if (cur === doc.body || cur === doc.documentElement) break;
      if (popoverEl && (cur === popoverEl || (cur.contains && cur.contains(popoverEl)))) break;
      var curId = cur.getAttribute ? cur.getAttribute('id') : '';
      if (curId === 'root' || curId === 'app') break;
      if (
        cur.querySelector &&
        cur.querySelector('[data-testid="model-selector-trigger"], [data-testid="conversation-view"]')
      ) {
        break;
      }

      var pos = getElementPosition(cur);
      var rect = typeof cur.getBoundingClientRect === 'function' ? cur.getBoundingClientRect() : null;
      var isZeroBox = Boolean(rect && rect.width === 0 && rect.height === 0);
      var isFullscreen = Boolean(rect && rect.width >= vw * 0.85 && rect.height >= vh * 0.85);
      var isPopperWrapper = Boolean(
        (cur.hasAttribute && cur.hasAttribute('data-radix-popper-content-wrapper')) || pos === 'fixed'
      );

      if (isPopperWrapper) {
        if (!isZeroBox && !isFullscreen) {
          cur.setAttribute('data-ag-pt-native-sub-popper', '1');
        }
        break;
      }

      if (isZeroBox || isFullscreen) break;

      if (cur.parentElement === doc.body) {
        cur.setAttribute('data-ag-pt-native-sub-popper', '1');
        break;
      }

      cur.setAttribute('data-ag-pt-native-sub', '1');
      cur = cur.parentElement;
      depth++;
    }
  }

  function clearNativeSubmenuHide() {
    if (!doc || !doc.querySelectorAll) return;
    var hiddenSubs = doc.querySelectorAll('[data-ag-pt-native-sub], [data-ag-pt-native-sub-popper]');
    for (var s = 0; s < hiddenSubs.length; s++) {
      hiddenSubs[s].removeAttribute('data-ag-pt-native-sub');
      hiddenSubs[s].removeAttribute('data-ag-pt-native-sub-popper');
    }
  }

  function closeEffortContextMenu(state, opts) {
    if (activeEffortWaitCleanup) {
      try {
        activeEffortWaitCleanup();
      } catch (ew) {}
      activeEffortWaitCleanup = null;
    }

    for (var i = 0; i < activeEffortTimers.length; i++) {
      clearTimeout(activeEffortTimers[i]);
    }
    activeEffortTimers = [];

    if (activeEffortRootShieldCleanup) {
      try {
        activeEffortRootShieldCleanup();
      } catch (es) {}
      activeEffortRootShieldCleanup = null;
    }

    if (activeEffortDismissCleanup) {
      try {
        activeEffortDismissCleanup();
      } catch (e) {}
      activeEffortDismissCleanup = null;
    }

    var skipLeave = Boolean(opts && opts.skipLeave);
    if (!skipLeave) {
      if (activeEffortSubTriggerEl && activeEffortSubTriggerEl.isConnected) {
        dispatchMouseEvent(activeEffortSubTriggerEl, 'pointerleave', null);
        dispatchMouseEvent(activeEffortSubTriggerEl, 'mouseleave', null);
      }
      if (activeEffortTriggerEl && activeEffortTriggerEl.isConnected) {
        dispatchMouseEvent(activeEffortTriggerEl, 'pointerleave', null);
        dispatchMouseEvent(activeEffortTriggerEl, 'mouseleave', null);
      }
    }
    activeEffortSubTriggerEl = null;
    activeEffortTriggerEl = null;

    if (activeEffortMenu && activeEffortMenu.parentNode) {
      activeEffortMenu.parentNode.removeChild(activeEffortMenu);
    }
    activeEffortMenu = null;

    clearNativeSubmenuHide();

    if (state) {
      state.effortMenuOpen = false;
      state.effortPopoverEl = null;
    }
  }

  var activeDirectSwitchCleanup = null;

  function cancelDirectSwitch(state) {
    if (activeDirectSwitchCleanup) {
      try {
        activeDirectSwitchCleanup();
      } catch (eDs) {}
      activeDirectSwitchCleanup = null;
    }
    clearNativeSubmenuHide();
    if (state) {
      state.directSwitchBusy = false;
    }
  }

  function executeDirectSwitch(opts) {
    if (!opts || !opts.modelEntry || !opts.modelEntry.el || !opts.popoverEl) return;
    var modelEntry = opts.modelEntry;
    var popoverEl = opts.popoverEl;
    var anchorEl = opts.anchorEl || modelEntry.el;
    var state = opts.state || null;
    var effortKey = normalizeEffortKey(opts.effortKey || '');
    var orchSubModel = normalizeText(opts.orchSubModel || '');
    var orchSubZ = opts.orchSubZ ? parseInt(opts.orchSubZ, 10) : 0;
    var onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : function () {};

    closeEffortContextMenu(state);
    cancelDirectSwitch(state);

    var pulseElMeta =
      (orchSubZ && ELEMENTS_BY_Z[orchSubZ]) || (modelEntry.parsed && modelEntry.parsed.element) || null;
    var pulseLevel = getEffortLevel(effortKey || (modelEntry.parsed && modelEntry.parsed.effort) || '');
    function emitPulse() {
      if (state && typeof state.onQuantumJump === 'function') {
        try {
          state.onQuantumJump(pulseElMeta, pulseLevel);
        } catch (eP) {}
      }
    }

    var isOrch = Boolean(modelEntry.parsed && modelEntry.parsed.isOrchestrator);

    // Simple direct row activation (no specific effort or orchestrator sub-model requested)
    if (!effortKey && !orchSubModel && !orchSubZ) {
      recordModelUsage(modelEntry, state);
      emitPulse();
      activateNativeRow(modelEntry.el, anchorEl, popoverEl, false);
      onComplete(true);
      return;
    }

    // If model genuinely does not expose a native submenu, activate the main row directly
    if (!modelEntry.hasSubmenu) {
      recordModelUsage(modelEntry, state);
      emitPulse();
      activateNativeRow(modelEntry.el, anchorEl, popoverEl, false);
      onComplete(true);
      return;
    }

    var timers = [];
    var observers = [];
    var finished = false;
    if (state) state.directSwitchBusy = true;

    function stopWaiters() {
      for (var ti = 0; ti < timers.length; ti++) clearTimeout(timers[ti]);
      timers = [];
      for (var oi = 0; oi < observers.length; oi++) {
        try {
          observers[oi].disconnect();
        } catch (eO) {}
      }
      observers = [];
    }

    activeDirectSwitchCleanup = function () {
      finished = true;
      stopWaiters();
      if (modelEntry.el && modelEntry.el.isConnected) {
        dispatchMouseEvent(modelEntry.el, 'pointerleave', null);
        dispatchMouseEvent(modelEntry.el, 'mouseleave', null);
      }
    };

    function finishSwitch(ok, clickEl) {
      if (finished) return;
      finished = true;
      stopWaiters();
      activeDirectSwitchCleanup = null;
      if (state) state.directSwitchBusy = false;
      if (ok && clickEl) {
        recordModelUsage(modelEntry, state);
        emitPulse();
        var rect = typeof clickEl.getBoundingClientRect === 'function' ? clickEl.getBoundingClientRect() : null;
        clickNativeElementExactlyOnce(clickEl, rect);
        clearNativeSubmenuHide();
      } else {
        if (modelEntry.el && modelEntry.el.isConnected) {
          dispatchMouseEvent(modelEntry.el, 'pointerleave', null);
          dispatchMouseEvent(modelEntry.el, 'mouseleave', null);
        }
        clearNativeSubmenuHide();
      }
      onComplete(Boolean(ok));
    }

    function waitSub(wOpts) {
      stopWaiters();
      var subDone = false;

      function tryFind() {
        if (finished || subDone) return null;
        var found = findNativeSubmenu(popoverEl, Boolean(wOpts.allowModelSubmenu), wOpts.excludeMenuEl || null);
        if (found && found.items && found.items.length > 0) {
          hideNativeSubmenuTree(found.menuEl, popoverEl);
          if (typeof wOpts.accept === 'function' && !wOpts.accept(found)) return null;
          return found;
        }
        return null;
      }

      var immediate = tryFind();
      if (immediate) {
        subDone = true;
        wOpts.onFound(immediate);
        return;
      }

      var obsRoot = doc && (doc.body || doc.documentElement);
      if (typeof MutationObserver === 'function' && obsRoot) {
        try {
          var obs = new MutationObserver(function () {
            if (finished || subDone) return;
            var hit = tryFind();
            if (hit) {
              subDone = true;
              stopWaiters();
              wOpts.onFound(hit);
            }
          });
          obs.observe(obsRoot, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden', 'data-state', 'aria-hidden', 'style']
          });
          observers.push(obs);
        } catch (eObs2) {}
      }

      var ticks = [16, 60, 140, 260, 420];
      for (var k = 0; k < ticks.length; k++) {
        (function (ms, idx) {
          var tid = setTimeout(function () {
            if (finished || subDone) return;
            if (ms === 16 && wOpts.triggerElForKb) {
              triggerNativeSubmenuKeyboardFallback(wOpts.triggerElForKb);
            } else if (ms === 140) {
              if (typeof wOpts.retriggerHover === 'function') wOpts.retriggerHover();
              if (wOpts.triggerElForKb) triggerNativeSubmenuKeyboardFallback(wOpts.triggerElForKb);
            }
            var hit = tryFind();
            if (hit) {
              subDone = true;
              stopWaiters();
              wOpts.onFound(hit);
            } else if (idx === ticks.length - 1) {
              subDone = true;
              stopWaiters();
              wOpts.onTimeout();
            }
          }, ms);
          timers.push(tid);
        })(ticks[k], k);
      }
    }

    var targetEffortObj = { effortKey: effortKey, label: effortKey };

    if (!isOrch) {
      triggerNativeSubmenuOpen(modelEntry.el, anchorEl, popoverEl);
      waitSub({
        allowModelSubmenu: false,
        excludeMenuEl: null,
        triggerElForKb: modelEntry.el,
        retriggerHover: function () {
          triggerNativeSubmenuOpen(modelEntry.el, anchorEl, popoverEl);
        },
        accept: function (sub) {
          return Boolean(findMatchingEffortItem(sub.items, targetEffortObj));
        },
        onFound: function (sub) {
          var matched = findMatchingEffortItem(sub.items, targetEffortObj);
          if (matched && matched.el) {
            finishSwitch(true, matched.el);
          } else {
            finishSwitch(false, null);
          }
        },
        onTimeout: function () {
          finishSwitch(false, null);
        }
      });
      return;
    }

    // Orchestrator L2 (sub-model) -> optional L3 (effort)
    function pickOrchL2Item(l2Sub) {
      if (!l2Sub || l2Sub.kind !== 'models' || !l2Sub.items || !l2Sub.items.length) return null;
      var subLow = orchSubModel.toLowerCase();
      if (orchSubZ) {
        for (var i = 0; i < l2Sub.items.length; i++) {
          if (l2Sub.items[i].element && l2Sub.items[i].element.z === orchSubZ) return l2Sub.items[i];
        }
      }
      if (subLow) {
        for (var j = 0; j < l2Sub.items.length; j++) {
          var lblLow = normalizeText(l2Sub.items[j].label).toLowerCase();
          if (lblLow === subLow || lblLow.indexOf(subLow) !== -1) return l2Sub.items[j];
        }
      }
      // If only effort was requested (e.g. keyboard "or4"), prefer currently checked L2 model or Orchestrator's element
      for (var c = 0; c < l2Sub.items.length; c++) {
        if (l2Sub.items[c].isChecked) return l2Sub.items[c];
      }
      if (modelEntry.parsed && modelEntry.parsed.element) {
        for (var m = 0; m < l2Sub.items.length; m++) {
          if (l2Sub.items[m].element && l2Sub.items[m].element.z === modelEntry.parsed.element.z) {
            return l2Sub.items[m];
          }
        }
      }
      return l2Sub.items[0];
    }

    triggerNativeSubmenuOpen(modelEntry.el, anchorEl, popoverEl);
    waitSub({
      allowModelSubmenu: true,
      excludeMenuEl: null,
      triggerElForKb: modelEntry.el,
      retriggerHover: function () {
        triggerNativeSubmenuOpen(modelEntry.el, anchorEl, popoverEl);
      },
      accept: function (sub) {
        if (sub.kind === 'models') return Boolean(pickOrchL2Item(sub));
        if (effortKey) return Boolean(findMatchingEffortItem(sub.items, targetEffortObj));
        return false;
      },
      onFound: function (l2Sub) {
        if (l2Sub.kind !== 'models') {
          var directEff = findMatchingEffortItem(l2Sub.items, targetEffortObj);
          finishSwitch(Boolean(directEff && directEff.el), directEff ? directEff.el : null);
          return;
        }
        var chosenModel = pickOrchL2Item(l2Sub);
        if (!chosenModel || !chosenModel.el) {
          finishSwitch(false, null);
          return;
        }
        if (chosenModel.element) pulseElMeta = chosenModel.element;
        if (!effortKey || !chosenModel.hasSubmenu) {
          finishSwitch(true, chosenModel.el);
          return;
        }
        triggerNestedSubmenuOpen(chosenModel.el);
        waitSub({
          allowModelSubmenu: false,
          excludeMenuEl: l2Sub.menuEl,
          triggerElForKb: chosenModel.el,
          retriggerHover: function () {
            triggerNestedSubmenuOpen(chosenModel.el);
          },
          accept: function (l3Sub) {
            return Boolean(findMatchingEffortItem(l3Sub.items, targetEffortObj));
          },
          onFound: function (l3Sub) {
            var matchedL3 = findMatchingEffortItem(l3Sub.items, targetEffortObj);
            finishSwitch(Boolean(matchedL3 && matchedL3.el), matchedL3 ? matchedL3.el : null);
          },
          onTimeout: function () {
            finishSwitch(false, null);
          }
        });
      },
      onTimeout: function () {
        finishSwitch(false, null);
      }
    });
  }

  function openEffortContextMenu(ev, modelEntry, triggerEl, popoverEl, rootEl, lang, state) {
    if (!doc || !rootEl || !modelEntry || !popoverEl) return;

    closeEffortContextMenu(state);
    dismissChuanbanContextMenu();
    activeEffortTimers.push(setTimeout(dismissChuanbanContextMenu, 0));

    var t = I18N[lang] || I18N.en;
    state.effortMenuOpen = true;
    state.effortPopoverEl = popoverEl;
    activeEffortTriggerEl = modelEntry.el;

    // Shield Radix DropdownMenuContent from pointer hover/leave traffic inside rootEl
    // while .ag-pt-effort-menu is open so Level 2 & Level 3 submenus stay mounted reliably.
    var shieldEvents = ['pointermove', 'pointerover', 'pointerout', 'mouseover', 'mouseout', 'mousemove'];
    var onRootShield = function (sev) {
      if (state.effortMenuOpen && sev && typeof sev.stopPropagation === 'function') {
        sev.stopPropagation();
      }
    };
    if (typeof rootEl.addEventListener === 'function') {
      for (var sh = 0; sh < shieldEvents.length; sh++) {
        rootEl.addEventListener(shieldEvents[sh], onRootShield);
      }
      activeEffortRootShieldCleanup = function () {
        for (var rsh = 0; rsh < shieldEvents.length; rsh++) {
          rootEl.removeEventListener(shieldEvents[rsh], onRootShield);
        }
      };
    }

    var menuEl = createEl('div', 'ag-pt-effort-menu');
    menuEl.setAttribute('data-ag-plugin-ui', '1');
    menuEl.setAttribute('data-ag-no-i18n', '1');
    menuEl.setAttribute('data-ag-pt-effort-owner', modelEntry.parsed.cleanName);

    // Stop bubble-phase pointer/hover events so Radix MenuContent does not steal focus
    // or close the harvested native submenu while clicking/hovering inside .ag-pt-effort-menu.
    var stopLeakEvents = [
      'pointerdown',
      'mousedown',
      'pointerup',
      'mouseup',
      'pointermove',
      'pointerover',
      'pointerout',
      'mouseover',
      'mouseout',
      'mousemove'
    ];
    for (var se = 0; se < stopLeakEvents.length; se++) {
      menuEl.addEventListener(stopLeakEvents[se], function (leakEv) {
        if (leakEv && typeof leakEv.stopPropagation === 'function') {
          leakEv.stopPropagation();
        }
      });
    }

    var headerEl = createEl('div', 'ag-pt-effort-header');
    var headerModelEl = createEl('span', 'ag-pt-effort-model', modelEntry.parsed.cleanName);
    var headerSubEl = createEl(
      'span',
      'ag-pt-effort-sub',
      modelEntry.parsed.isOrchestrator ? t.orchMenuTitle : t.effortMenuTitle
    );
    headerEl.appendChild(headerModelEl);
    headerEl.appendChild(headerSubEl);
    menuEl.appendChild(headerEl);

    var listEl = createEl('div', 'ag-pt-effort-list');
    listEl.appendChild(createEl('div', 'ag-pt-effort-loading', t.effortLoading));
    menuEl.appendChild(listEl);

    // Compute smart root/viewport-bounded coordinates (flip left/up near edges)
    var clickX = ev && typeof ev.clientX === 'number' && ev.clientX > 0 ? ev.clientX : 0;
    var clickY = ev && typeof ev.clientY === 'number' && ev.clientY > 0 ? ev.clientY : 0;
    if ((!clickX && !clickY) && triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
      var tr = triggerEl.getBoundingClientRect();
      clickX = Math.round(tr.left + (tr.width || 0) / 2);
      clickY = Math.round(tr.top + (tr.height || 0) / 2);
    }

    function positionEffortMenu(useMeasuredSize) {
      if (!activeEffortMenu || activeEffortMenu !== menuEl || !menuEl.isConnected) return;
      var rRect =
        typeof rootEl.getBoundingClientRect === 'function'
          ? rootEl.getBoundingClientRect()
          : { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
      var curVW = (typeof window !== 'undefined' && window.innerWidth) || 1280;
      var curVH = (typeof window !== 'undefined' && window.innerHeight) || 800;

      var menuW = 196;
      var menuH = 176;
      if (useMeasuredSize) {
        var mRect =
          typeof menuEl.getBoundingClientRect === 'function' ? menuEl.getBoundingClientRect() : null;
        var measuredW = menuEl.offsetWidth || (mRect && mRect.width >= 100 ? mRect.width : 0);
        var measuredH = menuEl.offsetHeight || (mRect && mRect.height >= 60 ? mRect.height : 0);
        if (measuredW > 0) menuW = measuredW;
        if (measuredH > 0) menuH = measuredH;
      }

      var pad = 6;
      var vpMargin = 12;
      var rootW = rRect && typeof rRect.width === 'number' ? rRect.width : 0;
      var rootH = rRect && typeof rRect.height === 'number' ? rRect.height : 0;
      var rootRight =
        rRect && typeof rRect.right === 'number' && rRect.right > rRect.left ? rRect.right : rRect.left + rootW;
      var rootBottom =
        rRect && typeof rRect.bottom === 'number' && rRect.bottom > rRect.top ? rRect.bottom : rRect.top + rootH;

      var minX = vpMargin;
      var maxX = curVW - vpMargin;
      if (rootW >= menuW + pad * 2) {
        minX = Math.max(vpMargin, rRect.left + pad);
        maxX = Math.min(curVW - vpMargin, rootRight - pad);
        if (maxX - minX < menuW) {
          minX = vpMargin;
          maxX = curVW - vpMargin;
        }
      }

      var minY = vpMargin;
      var maxY = curVH - vpMargin;
      if (rootH >= menuH + pad * 2) {
        minY = Math.max(vpMargin, rRect.top + pad);
        maxY = Math.min(curVH - vpMargin, rootBottom - pad);
        if (maxY - minY < menuH) {
          minY = vpMargin;
          maxY = curVH - vpMargin;
        }
      }

      // Horizontal: prefer right of cursor; flip left if overflowing maxX
      var vx = clickX + 6;
      if (vx + menuW > maxX) {
        vx = clickX - menuW - 6;
      }
      vx = Math.max(minX, Math.min(Math.max(minX, maxX - menuW), vx));

      // Vertical: prefer below cursor; flip above if it fits, else clamp cleanly inside [minY, maxY - menuH]
      var vy = clickY + 4;
      if (vy + menuH > maxY) {
        if (clickY - menuH - 4 >= minY) {
          vy = clickY - menuH - 4;
        } else {
          vy = Math.max(minY, maxY - menuH);
        }
      }
      vy = Math.max(minY, Math.min(Math.max(minY, maxY - menuH), vy));

      menuEl.style.setProperty('left', Math.round(vx - rRect.left) + 'px');
      menuEl.style.setProperty('top', Math.round(vy - rRect.top) + 'px');
    }

    // Mount INSIDE rootEl (which is inside popoverEl) so Radix DismissableLayer
    // never treats clicks inside .ag-pt-effort-menu as outside clicks!
    rootEl.appendChild(menuEl);
    activeEffortMenu = menuEl;
    positionEffortMenu(false);

    function scheduleReposition() {
      positionEffortMenu(true);
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () {
          positionEffortMenu(true);
        });
      }
    }

    // Bind outside click & Escape dismiss listeners
    var onOutsidePointer = function (pe) {
      if (!activeEffortMenu) return;
      if (pe.target && activeEffortMenu.contains && activeEffortMenu.contains(pe.target)) return;
      closeEffortContextMenu(state);
    };
    var onEscape = function (ke) {
      if (ke.key === 'Escape') {
        ke.preventDefault();
        ke.stopPropagation();
        closeEffortContextMenu(state);
      }
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerdown', onOutsidePointer, true);
      window.addEventListener('mousedown', onOutsidePointer, true);
      window.addEventListener('keydown', onEscape, true);
      activeEffortDismissCleanup = function () {
        window.removeEventListener('pointerdown', onOutsidePointer, true);
        window.removeEventListener('mousedown', onOutsidePointer, true);
        window.removeEventListener('keydown', onEscape, true);
      };
    }

    function emitQuantumPulse(targetElMeta, effLabel) {
      if (state && typeof state.onQuantumJump === 'function') {
        try {
          state.onQuantumJump(targetElMeta || null, getEffortLevel(effLabel));
        } catch (eQ) {}
      }
    }

    function selectHarvestedEffort(item) {
      var effMeta = modelEntry && modelEntry.parsed ? modelEntry.parsed.element : null;
      if (isElementLiveInOpenMenu(item.el)) {
        recordModelUsage(modelEntry, state);
        emitQuantumPulse(effMeta, item.label);
        var itemRect = typeof item.el.getBoundingClientRect === 'function' ? item.el.getBoundingClientRect() : null;
        clickNativeElementExactlyOnce(item.el, itemRect);
        closeEffortContextMenu(state, { skipLeave: true });
        return;
      }
      // Hide menu immediately for responsive feedback while auto-reopening native submenu
      menuEl.style.setProperty('display', 'none');
      triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
      waitForNativeSubmenu({
        allowModelSubmenu: false,
        excludeMenuEl: null,
        triggerElForKb: modelEntry.el,
        ticks: [16, 60, 140, 260, 420],
        retriggerHover: function () {
          triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
        },
        accept: function (sub) {
          return Boolean(findMatchingEffortItem(sub.items, item));
        },
        onFound: function (sub) {
          var target = findMatchingEffortItem(sub.items, item);
          if (target && target.el) {
            recordModelUsage(modelEntry, state);
            emitQuantumPulse(effMeta, item.label);
            var rRect =
              typeof target.el.getBoundingClientRect === 'function' ? target.el.getBoundingClientRect() : null;
            clickNativeElementExactlyOnce(target.el, rRect);
          }
          closeEffortContextMenu(state, { skipLeave: true });
        },
        onTimeout: function () {
          // Never fall back to activateNativeRow(modelEntry.el), which resets effort to default Medium
          closeEffortContextMenu(state, { skipLeave: true });
        }
      });
    }

    var activeWaitTimers = [];
    var activeWaitObservers = [];
    var navSeq = 0;

    function clearSubmenuWaiters() {
      for (var wt = 0; wt < activeWaitTimers.length; wt++) {
        clearTimeout(activeWaitTimers[wt]);
      }
      activeWaitTimers = [];
      for (var wo = 0; wo < activeWaitObservers.length; wo++) {
        try {
          activeWaitObservers[wo].disconnect();
        } catch (eObs) {}
      }
      activeWaitObservers = [];
    }

    activeEffortWaitCleanup = function () {
      navSeq++;
      clearSubmenuWaiters();
    };

    function waitForNativeSubmenu(opts) {
      clearSubmenuWaiters();
      var seq = ++navSeq;
      var done = false;

      function cleanupSelf() {
        clearSubmenuWaiters();
      }

      function tryMatch() {
        if (done || seq !== navSeq || activeEffortMenu !== menuEl) return null;
        var found = findNativeSubmenu(popoverEl, Boolean(opts.allowModelSubmenu), opts.excludeMenuEl || null);
        if (found && found.items && found.items.length > 0) {
          if (typeof opts.accept === 'function' && !opts.accept(found)) {
            return null;
          }
          return found;
        }
        return null;
      }

      function succeed(sub) {
        if (done || seq !== navSeq || activeEffortMenu !== menuEl) return;
        done = true;
        cleanupSelf();
        if (typeof opts.onFound === 'function') opts.onFound(sub);
      }

      function fail() {
        if (done || seq !== navSeq || activeEffortMenu !== menuEl) return;
        done = true;
        cleanupSelf();
        if (typeof opts.onTimeout === 'function') opts.onTimeout();
      }

      var immediate = tryMatch();
      if (immediate) {
        succeed(immediate);
        return;
      }

      var obsRoot = doc && (doc.body || doc.documentElement);
      if (typeof MutationObserver === 'function' && obsRoot) {
        try {
          var subObs = new MutationObserver(function () {
            if (done || seq !== navSeq) {
              cleanupSelf();
              return;
            }
            var m = tryMatch();
            if (m) succeed(m);
          });
          subObs.observe(obsRoot, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden', 'data-state', 'aria-hidden', 'style']
          });
          activeWaitObservers.push(subObs);
        } catch (eMut) {}
      }

      var ticks = opts.ticks || [16, 60, 140, 260, 380];
      for (var ti = 0; ti < ticks.length; ti++) {
        (function (ms, idx) {
          var tid = setTimeout(function () {
            if (done || seq !== navSeq || activeEffortMenu !== menuEl) return;
            if (ms === 16 && opts.triggerElForKb) {
              triggerNativeSubmenuKeyboardFallback(opts.triggerElForKb);
            } else if (ms === 140) {
              if (typeof opts.retriggerHover === 'function') opts.retriggerHover();
              if (opts.triggerElForKb) triggerNativeSubmenuKeyboardFallback(opts.triggerElForKb);
            }
            var hit = tryMatch();
            if (hit) {
              succeed(hit);
            } else if (idx === ticks.length - 1) {
              fail();
            }
          }, ms);
          activeWaitTimers.push(tid);
          activeEffortTimers.push(tid);
        })(ticks[ti], ti);
      }
    }

    function buildEffortOptionButton(boundItem, onClickPick, pinCandidate) {
      var displayLabel = formatEffortMenuLabel(boundItem.label, lang);
      var effortKey = boundItem.effortKey || normalizeEffortKey(boundItem.label);
      var rowWrap = createEl('div', 'ag-pt-effort-row' + (boundItem.isChecked ? ' is-active' : ''));
      var optBtn = createEl('button', 'ag-pt-effort-item' + (boundItem.isChecked ? ' is-active' : ''));
      optBtn.type = 'button';
      optBtn.setAttribute('data-ag-pt-effort-label', displayLabel);
      if (effortKey) {
        optBtn.setAttribute('data-ag-pt-effort-key', effortKey);
      }

      var itemMain = createEl('span', 'ag-pt-effort-item-main');
      itemMain.appendChild(createEl('span', 'ag-pt-effort-item-label', displayLabel));
      if (boundItem.isChecked) {
        itemMain.appendChild(createEl('span', 'ag-pt-effort-check', '✓'));
      }
      optBtn.appendChild(itemMain);

      var lvl = getEffortLevel(boundItem.label);
      if (lvl > 0) {
        var pips = createEl('span', 'ag-pt-effort-pips');
        pips.setAttribute('data-ag-pt-level', String(lvl));
        pips.setAttribute('aria-hidden', 'true');
        for (var b = 0; b < 4; b++) {
          pips.appendChild(createEl('i', 'ag-pt-effort-pip' + (b < lvl ? ' is-on' : '')));
        }
        optBtn.appendChild(pips);
      }

      optBtn.addEventListener('mousedown', function (mev) {
        mev.preventDefault();
      });
      optBtn.addEventListener('click', function (cev) {
        cev.preventDefault();
        cev.stopPropagation();
        onClickPick(boundItem);
      });
      rowWrap.appendChild(optBtn);

      if (pinCandidate && effortKey && state && typeof state.onTogglePinRecipe === 'function') {
        var recDraft = Object.assign({}, pinCandidate, { effortKey: effortKey });
        var isPinnedNow = Boolean(state.isRecipePinned && state.isRecipePinned(recDraft));
        var pinBtn = createEl('button', 'ag-pt-effort-pin-btn' + (isPinnedNow ? ' is-pinned' : ''), '📌');
        pinBtn.type = 'button';
        pinBtn.setAttribute('data-ag-pt-action', 'pin-recipe');
        pinBtn.setAttribute('data-ag-pt-effort-key', effortKey);
        pinBtn.setAttribute('data-ag-pt-pinned', isPinnedNow ? '1' : '0');
        pinBtn.setAttribute('title', isPinnedNow ? t.recipeUnpinTitle : t.recipePinTitle);
        pinBtn.setAttribute('aria-label', isPinnedNow ? t.recipeUnpinTitle : t.recipePinTitle);
        pinBtn.addEventListener('mousedown', function (mev) {
          mev.preventDefault();
          mev.stopPropagation();
        });
        pinBtn.addEventListener('click', function (pev) {
          pev.preventDefault();
          pev.stopPropagation();
          var res = state.onTogglePinRecipe(recDraft);
          var nowPinned = Boolean(res && res.pinned);
          if (nowPinned) {
            pinBtn.classList.add('is-pinned');
          } else {
            pinBtn.classList.remove('is-pinned');
          }
          pinBtn.setAttribute('data-ag-pt-pinned', nowPinned ? '1' : '0');
          pinBtn.setAttribute('title', nowPinned ? t.recipeUnpinTitle : t.recipePinTitle);
          pinBtn.setAttribute('aria-label', nowPinned ? t.recipeUnpinTitle : t.recipePinTitle);
        });
        rowWrap.appendChild(pinBtn);
      }

      return rowWrap;
    }

    function ensureLevel2ModelItem(modelItem, parentModelSub, onReady, onFail) {
      if (
        modelItem &&
        isElementLiveInOpenMenu(modelItem.el) &&
        parentModelSub &&
        isElementLiveInOpenMenu(parentModelSub.menuEl)
      ) {
        onReady(modelItem, parentModelSub);
        return;
      }

      if (!activeEffortMenu || activeEffortMenu !== menuEl || !modelEntry.el || !modelEntry.el.isConnected) {
        if (typeof onFail === 'function') onFail();
        return;
      }

      function pickMatchFromL2(freshL2) {
        if (!freshL2 || freshL2.kind !== 'models' || !freshL2.items || freshL2.items.length === 0) return null;
        var targetName = normalizeText(modelItem.label).toLowerCase();
        for (var fi = 0; fi < freshL2.items.length; fi++) {
          if (normalizeText(freshL2.items[fi].label).toLowerCase() === targetName) return freshL2.items[fi];
        }
        if (modelItem.element && modelItem.element.sym) {
          for (var si = 0; si < freshL2.items.length; si++) {
            if (freshL2.items[si].element && freshL2.items[si].element.sym === modelItem.element.sym) {
              return freshL2.items[si];
            }
          }
        }
        return freshL2.items.length === 1 ? freshL2.items[0] : null;
      }

      triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
      waitForNativeSubmenu({
        allowModelSubmenu: true,
        excludeMenuEl: null,
        triggerElForKb: modelEntry.el,
        retriggerHover: function () {
          triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
        },
        accept: function (sub) {
          return Boolean(pickMatchFromL2(sub));
        },
        onFound: function (freshL2) {
          hideNativeSubmenuTree(freshL2.menuEl, popoverEl);
          var matchedItem = pickMatchFromL2(freshL2);
          if (matchedItem) {
            activeEffortSubTriggerEl = matchedItem.el;
            onReady(matchedItem, freshL2);
          } else if (typeof onFail === 'function') {
            onFail();
          }
        },
        onTimeout: function () {
          if (typeof onFail === 'function') onFail();
        }
      });
    }

    function selectHarvestedLevel3Effort(item, parentModelItem, parentModelSub) {
      var l3ElMeta = (parentModelItem && parentModelItem.element) || (modelEntry && modelEntry.parsed && modelEntry.parsed.element) || null;
      if (isElementLiveInOpenMenu(item.el)) {
        recordModelUsage(modelEntry, state);
        emitQuantumPulse(l3ElMeta, item.label);
        var itemRect = typeof item.el.getBoundingClientRect === 'function' ? item.el.getBoundingClientRect() : null;
        clickNativeElementExactlyOnce(item.el, itemRect);
        closeEffortContextMenu(state, { skipLeave: true });
        return;
      }
      menuEl.style.setProperty('display', 'none');
      ensureLevel2ModelItem(
        parentModelItem,
        parentModelSub,
        function (liveItem, liveL2) {
          triggerNestedSubmenuOpen(liveItem.el);
          waitForNativeSubmenu({
            allowModelSubmenu: false,
            excludeMenuEl: liveL2.menuEl,
            triggerElForKb: liveItem.el,
            ticks: [16, 60, 140, 260, 420],
            retriggerHover: function () {
              triggerNestedSubmenuOpen(liveItem.el);
            },
            accept: function (l3) {
              return Boolean(findMatchingEffortItem(l3.items, item));
            },
            onFound: function (l3) {
              var target = findMatchingEffortItem(l3.items, item);
              if (target && target.el) {
                recordModelUsage(modelEntry, state);
                emitQuantumPulse(l3ElMeta, item.label);
                var rRect =
                  typeof target.el.getBoundingClientRect === 'function' ? target.el.getBoundingClientRect() : null;
                clickNativeElementExactlyOnce(target.el, rRect);
              }
              closeEffortContextMenu(state, { skipLeave: true });
            },
            onTimeout: function () {
              closeEffortContextMenu(state, { skipLeave: true });
            }
          });
        },
        function () {
          closeEffortContextMenu(state, { skipLeave: true });
        }
      );
    }

    function appendEffortBackButton(parentModelSub) {
      var backBtn = createEl('button', 'ag-pt-effort-back', t.effortBack);
      backBtn.type = 'button';
      backBtn.addEventListener('mousedown', function (mev) {
        mev.preventDefault();
      });
      backBtn.addEventListener('click', function (cev) {
        cev.preventDefault();
        cev.stopPropagation();
        navSeq++;
        clearSubmenuWaiters();
        if (activeEffortSubTriggerEl && activeEffortSubTriggerEl.isConnected) {
          dispatchMouseEvent(activeEffortSubTriggerEl, 'pointerleave', null);
          dispatchMouseEvent(activeEffortSubTriggerEl, 'mouseleave', null);
        }
        activeEffortSubTriggerEl = null;
        renderEffortOptions(parentModelSub);
      });
      listEl.appendChild(backBtn);
    }

    function renderNestedEffortOptions(modelItem, level3Sub, parentModelSub) {
      if (!activeEffortMenu || activeEffortMenu !== menuEl) return;
      menuEl.setAttribute('data-ag-pt-menu-kind', 'effort');
      headerModelEl.textContent = modelItem.label;
      headerSubEl.textContent = t.effortMenuTitle;
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

      appendEffortBackButton(parentModelSub);

      if (!level3Sub || !level3Sub.items || level3Sub.items.length === 0) {
        listEl.appendChild(createEl('div', 'ag-pt-effort-empty', t.effortEmpty));
        scheduleReposition();
        return;
      }

      hideNativeSubmenuTree(level3Sub.menuEl, popoverEl);
      var l3PinBase = {
        kind: 'orchestrator',
        modelKey: 'orchestrator',
        orchSubModel: modelItem.label,
        orchSubZ: modelItem.element ? modelItem.element.z : 0
      };
      for (var i = 0; i < level3Sub.items.length; i++) {
        listEl.appendChild(
          buildEffortOptionButton(
            level3Sub.items[i],
            function (boundL3Item) {
              selectHarvestedLevel3Effort(boundL3Item, modelItem, parentModelSub);
            },
            l3PinBase
          )
        );
      }
      scheduleReposition();
    }

    function drillIntoModelEffort(modelItem, parentModelSub) {
      if (!activeEffortMenu || activeEffortMenu !== menuEl || !modelItem || !modelItem.el) return;
      activeEffortSubTriggerEl = modelItem.el;
      menuEl.setAttribute('data-ag-pt-menu-kind', 'effort');
      headerModelEl.textContent = modelItem.label;
      headerSubEl.textContent = t.effortMenuTitle;
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
      appendEffortBackButton(parentModelSub);
      listEl.appendChild(createEl('div', 'ag-pt-effort-loading', t.effortLoading));
      scheduleReposition();

      ensureLevel2ModelItem(
        modelItem,
        parentModelSub,
        function (liveItem, liveL2) {
          if (!activeEffortMenu || activeEffortMenu !== menuEl) return;
          triggerNestedSubmenuOpen(liveItem.el);
          waitForNativeSubmenu({
            allowModelSubmenu: false,
            excludeMenuEl: liveL2.menuEl,
            triggerElForKb: liveItem.el,
            retriggerHover: function () {
              triggerNestedSubmenuOpen(liveItem.el);
            },
            onFound: function (l3) {
              renderNestedEffortOptions(liveItem, l3, liveL2);
            },
            onTimeout: function () {
              renderNestedEffortOptions(liveItem, null, liveL2);
            }
          });
        },
        function () {
          renderNestedEffortOptions(modelItem, null, parentModelSub);
        }
      );
    }

    function renderEffortOptions(sub) {
      if (!activeEffortMenu || activeEffortMenu !== menuEl) return;
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

      if (!sub || !sub.items || sub.items.length === 0) {
        menuEl.setAttribute('data-ag-pt-menu-kind', 'empty');
        headerModelEl.textContent = modelEntry.parsed.cleanName;
        headerSubEl.textContent = t.effortMenuTitle;
        listEl.appendChild(createEl('div', 'ag-pt-effort-empty', t.effortEmpty));
        var fallbackBtn = createEl('button', 'ag-pt-effort-item', t.effortDirectBtn);
        fallbackBtn.type = 'button';
        fallbackBtn.addEventListener('mousedown', function (mev) {
          mev.preventDefault();
        });
        fallbackBtn.addEventListener('click', function (cev) {
          cev.preventDefault();
          cev.stopPropagation();
          closeEffortContextMenu(state, { skipLeave: true });
          activateNativeRow(modelEntry.el, triggerEl, popoverEl, false);
        });
        listEl.appendChild(fallbackBtn);
        scheduleReposition();
        return;
      }

      // Visually hide & make click-through the entire native submenu portal (menu + shell + popper)
      // without display:none so React keeps items mounted while never blocking our flipped menu
      hideNativeSubmenuTree(sub.menuEl, popoverEl);

      if (sub.kind === 'models') {
        menuEl.setAttribute('data-ag-pt-menu-kind', 'models');
        headerModelEl.textContent = modelEntry.parsed.cleanName;
        headerSubEl.textContent = t.orchMenuTitle;

        for (var mi = 0; mi < sub.items.length; mi++) {
          (function (boundModel) {
            var modelBtn = createEl(
              'button',
              'ag-pt-effort-item ag-pt-effort-item--model' + (boundModel.isChecked ? ' is-active' : '')
            );
            modelBtn.type = 'button';
            modelBtn.setAttribute('data-ag-pt-orch-model', boundModel.label);
            if (boundModel.hasSubmenu) {
              modelBtn.setAttribute('data-ag-pt-drill-model', boundModel.label);
              modelBtn.setAttribute('title', t.effortDrillTitle);
            }

            var mainWrap = createEl('span', 'ag-pt-effort-item-main');
            if (boundModel.element) {
              var eTag = createEl('span', 'ag-pt-effort-elem-tag', boundModel.element.sym);
              eTag.setAttribute('data-ag-pt-cat', boundModel.element.cat);
              mainWrap.appendChild(eTag);
            } else {
              var brandClone = cloneBrandIcon(null, boundModel.parsed && boundModel.parsed.family);
              if (brandClone) mainWrap.appendChild(brandClone);
            }
            mainWrap.appendChild(createEl('span', 'ag-pt-effort-item-label', boundModel.label));
            if (boundModel.isChecked) {
              mainWrap.appendChild(createEl('span', 'ag-pt-effort-check', '✓'));
            }
            modelBtn.appendChild(mainWrap);

            if (boundModel.effort || boundModel.hasSubmenu) {
              var tailWrap = createEl('span', 'ag-pt-effort-item-tail');
              if (boundModel.effort) {
                tailWrap.appendChild(
                  createEl('span', 'ag-pt-badge ag-pt-badge--effort', formatTileEffort(boundModel.effort, lang))
                );
              }
              if (boundModel.hasSubmenu) {
                var chev = createEl('span', 'ag-pt-effort-chevron', '›');
                chev.setAttribute('aria-hidden', 'true');
                tailWrap.appendChild(chev);
              }
              modelBtn.appendChild(tailWrap);
            }

            modelBtn.addEventListener('mousedown', function (mev) {
              mev.preventDefault();
            });
            modelBtn.addEventListener('click', function (cev) {
              cev.preventDefault();
              cev.stopPropagation();
              if (boundModel.hasSubmenu) {
                drillIntoModelEffort(boundModel, sub);
                return;
              }
              ensureLevel2ModelItem(
                boundModel,
                sub,
                function (liveItem) {
                  var clickRect =
                    typeof liveItem.el.getBoundingClientRect === 'function'
                      ? liveItem.el.getBoundingClientRect()
                      : null;
                  clickNativeElementExactlyOnce(liveItem.el, clickRect);
                  closeEffortContextMenu(state, { skipLeave: true });
                },
                function () {
                  closeEffortContextMenu(state, { skipLeave: true });
                }
              );
            });
            modelBtn.addEventListener('contextmenu', function (rcev) {
              if (!boundModel.hasSubmenu) return;
              rcev.preventDefault();
              rcev.stopPropagation();
              drillIntoModelEffort(boundModel, sub);
            });

            listEl.appendChild(modelBtn);
          })(sub.items[mi]);
        }

        scheduleReposition();
        return;
      }

      menuEl.setAttribute('data-ag-pt-menu-kind', 'effort');
      headerModelEl.textContent = modelEntry.parsed.cleanName;
      headerSubEl.textContent = t.effortMenuTitle;

      var l2PinBase = modelEntry.parsed.isOrchestrator
        ? { kind: 'orchestrator', modelKey: 'orchestrator' }
        : modelEntry.parsed.element
          ? { kind: 'element', z: modelEntry.parsed.element.z }
          : { kind: 'dock', modelKey: normalizeText(modelEntry.parsed.cleanName || '').toLowerCase() };

      for (var i = 0; i < sub.items.length; i++) {
        listEl.appendChild(buildEffortOptionButton(sub.items[i], selectHarvestedEffort, l2PinBase));
      }

      scheduleReposition();
    }

    // Trigger Antigravity's native hover submenu and harvest immediately on mount
    triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
    var allowModelSubmenu = Boolean(modelEntry.parsed && modelEntry.parsed.isOrchestrator);
    waitForNativeSubmenu({
      allowModelSubmenu: allowModelSubmenu,
      excludeMenuEl: null,
      triggerElForKb: modelEntry.el,
      retriggerHover: function () {
        triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
      },
      onFound: function (sub) {
        renderEffortOptions(sub);
      },
      onTimeout: function () {
        renderEffortOptions(null);
      }
    });
  }

  function getElementPosition(el) {
    if (!el) return '';
    if (typeof getComputedStyle === 'function') {
      try {
        return getComputedStyle(el).position || '';
      } catch (e) {}
    }
    if (el.style) {
      if (el.style.position) return el.style.position;
      if (typeof el.style.getPropertyValue === 'function') {
        return el.style.getPropertyValue('position') || '';
      }
    }
    return '';
  }

  function hasExplicitPopoverSemantics(el) {
    if (!el) return false;
    if (el.getAttribute) {
      var role = el.getAttribute('role');
      if (role === 'menu' || role === 'listbox') return true;
      var slot = el.getAttribute('data-slot');
      if (slot === 'popover-content' || slot === 'dropdown-menu-content') return true;
    }
    return Boolean(el.classList && el.classList.contains('agy-overlay'));
  }

  function collectShellAncestors(popoverEl) {
    var result = [];
    if (!popoverEl || !doc) return result;

    var vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
    var vh = (typeof window !== 'undefined' && window.innerHeight) || 800;
    var cur = popoverEl.parentElement;
    var depth = 0;

    while (cur && cur.nodeType === 1 && depth < 10) {
      if (cur === doc.body || cur === doc.documentElement) break;
      var curId = cur.getAttribute ? cur.getAttribute('id') : '';
      if (curId === 'root' || curId === 'app') break;
      if (
        cur.querySelector &&
        cur.querySelector('[data-testid="model-selector-trigger"], [data-testid="conversation-view"]')
      ) {
        break;
      }

      var curDisplay = '';
      if (typeof getComputedStyle === 'function') {
        try {
          curDisplay = getComputedStyle(cur).display || '';
        } catch (eDisp) {}
      }
      if (curDisplay === 'contents') {
        cur = cur.parentElement;
        depth++;
        continue;
      }

      var pos = getElementPosition(cur);
      var rect = typeof cur.getBoundingClientRect === 'function' ? cur.getBoundingClientRect() : null;
      var isZeroBox = Boolean(rect && rect.width === 0 && rect.height === 0);
      var isFullscreen = Boolean(rect && rect.width >= vw * 0.85 && rect.height >= vh * 0.85);

      var hasInlineTransform = Boolean(
        (cur.style &&
          ((typeof cur.style.getPropertyValue === 'function' && cur.style.getPropertyValue('transform')) ||
            cur.style.transform)) ||
          (cur.getAttribute && /(?:^|;)\s*transform\s*:/i.test(cur.getAttribute('style') || ''))
      );
      var isPopperWrapper = Boolean(
        (cur.hasAttribute &&
          (cur.hasAttribute('data-radix-popper-content-wrapper') ||
            cur.hasAttribute('data-floating-ui-positioner') ||
            cur.hasAttribute('data-base-ui-positioner'))) ||
          pos === 'fixed' ||
          (pos === 'absolute' && hasInlineTransform)
      );

      // Rule A: Never walk above a position:fixed / transformed position:absolute / Radix popper wrapper
      if (isPopperWrapper) {
        if (!isZeroBox && !isFullscreen) {
          result.push({ el: cur, role: 'popper' });
        }
        break;
      }

      // Rule B: Never mark non-fixed direct portal children of body as shells
      if (cur.parentElement === doc.body) {
        if (hasExplicitPopoverSemantics(cur) && !isZeroBox && !isFullscreen) {
          result.push({ el: cur, role: 'shell' });
        }
        break;
      }

      // Rule C: Inner visual wrapper between popoverEl and position:fixed / popper wrapper
      if (isZeroBox || isFullscreen) {
        break;
      }

      result.push({ el: cur, role: 'shell' });

      cur = cur.parentElement;
      depth++;
    }

    return result;
  }

  function createSvgEl(tag, attrs) {
    var ns = 'http://www.w3.org/2000/svg';
    var el = doc.createElementNS ? doc.createElementNS(ns, tag) : doc.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var k = 0; k < keys.length; k++) {
        el.setAttribute(keys[k], String(attrs[keys[k]]));
      }
    }
    return el;
  }

  var orchestratorSecondaryCache = Object.create(null);

  function extractOffloadModelsFromText(text) {
    var norm = normalizeText(text);
    if (!norm) return null;

    var mEn = norm.match(
      /([A-Za-z0-9 .·()+-]+?)\s+(?:that\s+may\s+|may\s+|can\s+)?(?:offload|delegate|route)s?\b.{0,36}?\bto\s+(.+?)(?:\.(?:\s|$)|,|;|$)/i
    );
    if (mEn) {
      var enLeft = normalizeText(mEn[1]);
      var enRight = normalizeText(mEn[2]);
      if (isRecognizableModelFragment(enLeft) && isRecognizableModelFragment(enRight)) {
        return {
          primaryRaw: enLeft,
          secondaryRaw: enRight
        };
      }
    }

    var mZh = norm.match(/可将.{0,12}?分流至\s*(.+?)\s*(?:执行|处理)的\s*(.+?)\s*编排模型/);
    if (mZh) {
      return {
        primaryRaw: normalizeText(mZh[2]),
        secondaryRaw: normalizeText(mZh[1])
      };
    }

    var stripped = norm.replace(/^(?:编排器|Orchestrator)\s*/i, '').trim();
    var parenMatch = stripped.match(/^\((.+)\)$/);
    if (parenMatch) stripped = normalizeText(parenMatch[1]);
    var parts = stripped.split(/\s*(?:\+|→|->|&|\/)\s*/);
    if (parts.length === 2) {
      var left = normalizeText(parts[0]);
      var right = normalizeText(parts[1]);
      if (isRecognizableModelFragment(left) && isRecognizableModelFragment(right)) {
        return { primaryRaw: left, secondaryRaw: right };
      }
    }

    var mSecEn = norm.match(
      /\b(?:offload|delegate|route)s?\b.{0,36}?\bto\s+(.+?)(?:\.(?:\s|$)|,|;|$)/i
    );
    if (mSecEn) {
      var secEn = normalizeText(mSecEn[1]);
      if (isRecognizableModelFragment(secEn)) {
        return { primaryRaw: '', secondaryRaw: secEn };
      }
    }

    var mSecZh = norm.match(/分流至\s*(.+?)(?:\s*(?:执行|处理)|[。，,.;]|$)/);
    if (mSecZh) {
      var secZh = normalizeText(mSecZh[1]);
      if (isRecognizableModelFragment(secZh)) {
        return { primaryRaw: '', secondaryRaw: secZh };
      }
    }

    return null;
  }

  function readCachedSecondary(cleanName) {
    var entry = cleanName ? orchestratorSecondaryCache[cleanName] : null;
    if (!entry) return { raw: '', effort: '' };
    if (typeof entry === 'string') {
      return { raw: entry, effort: extractEffortFromFragment(entry) };
    }
    return { raw: entry.raw || '', effort: entry.effort || '' };
  }

  function lookupUnlockedModelEffort(secondaryRaw, allModelEntries) {
    if (!secondaryRaw || !allModelEntries || allModelEntries.length === 0) return '';
    var secParsed = parseModelRowText(secondaryRaw);
    var tierMatch = secondaryRaw.match(/\b(Opus|Sonnet|Haiku)\b/i);
    var tierLower = tierMatch ? tierMatch[1].toLowerCase() : '';
    var cleanLower = normalizeText(secParsed.cleanName || secondaryRaw).toLowerCase();

    if (secParsed.element) {
      for (var i = 0; i < allModelEntries.length; i++) {
        var row = allModelEntries[i];
        if (!row || !row.parsed || row.parsed.isOrchestrator || !row.parsed.effort) continue;
        if (row.parsed.element && row.parsed.element.z === secParsed.element.z) {
          return row.parsed.effort;
        }
      }
      return '';
    }

    if (secParsed.family === 'claude' || tierLower) {
      var tierFallback = '';
      for (var j = 0; j < allModelEntries.length; j++) {
        var cr = allModelEntries[j];
        if (!cr || !cr.parsed || cr.parsed.isOrchestrator || !cr.parsed.effort) continue;
        var crLower = normalizeText(cr.parsed.cleanName || '').toLowerCase();
        if (crLower === cleanLower) return cr.parsed.effort;
        if (!tierFallback && tierLower && crLower.indexOf(tierLower) !== -1) {
          tierFallback = cr.parsed.effort;
        }
      }
      return tierFallback;
    }

    for (var k = 0; k < allModelEntries.length; k++) {
      var mr = allModelEntries[k];
      if (!mr || !mr.parsed || mr.parsed.isOrchestrator || !mr.parsed.effort) continue;
      if (normalizeText(mr.parsed.cleanName || '').toLowerCase() === cleanLower) {
        return mr.parsed.effort;
      }
    }
    return '';
  }

  function formatModelShortTerm(rawModelStr, fallbackEffort) {
    var norm = normalizeText(rawModelStr || '');
    var parsed = parseModelRowText(norm);
    var label = '';
    if (parsed.element) {
      label = parsed.element.sym;
    } else if (parsed.family === 'claude' || /\bClaude\b|\bOpus\b|\bSonnet\b|\bHaiku\b/i.test(norm)) {
      var mClaude = (parsed.cleanName || norm).match(/\b(Opus|Sonnet|Haiku)\b/i);
      label = mClaude ? mClaude[1].charAt(0).toUpperCase() + mClaude[1].slice(1).toLowerCase() : 'Claude';
    } else {
      label = normalizeText(
        (parsed.cleanName || norm)
          .replace(/^(?:编排器|Orchestrator)\s*/i, '')
          .replace(/^\((.+)\)$/, '$1')
          .replace(/·\s*(?:Extra\s+High|Minimal|Low|Medium|High|Extra|XHigh|Max|最低|低|中|高|超高|最高)\s*$/i, '')
      ) || 'AI';
    }
    var rawEffort = parsed.effort || extractEffortFromFragment(norm) || fallbackEffort || '';
    var sub = formatEffortSubscript(rawEffort);
    var lvl = getEffortLevel(rawEffort);
    if (!lvl && sub) {
      lvl = sub === 'm' || sub === 'L' ? 1 : sub === 'M' ? 2 : sub === 'H' ? 3 : sub === 'X' ? 4 : 0;
    }
    return {
      label: label,
      sub: sub,
      element: parsed.element || null,
      cat: parsed.element ? parsed.element.cat : 'other',
      level: lvl || 2
    };
  }

  function extractOrchestratorTerms(modelEntry, cachedSecEntry, allModelEntries) {
    if (!modelEntry || !modelEntry.parsed) return [{ label: 'ORCH', sub: '' }];
    var cachedObj =
      typeof cachedSecEntry === 'string'
        ? { raw: cachedSecEntry, effort: extractEffortFromFragment(cachedSecEntry) }
        : cachedSecEntry || { raw: '', effort: '' };
    var candidates = [modelEntry.offloadDesc, modelEntry.parsed.raw, modelEntry.parsed.cleanName];
    var primaryRaw = '';
    var secRaw = '';

    for (var i = 0; i < candidates.length; i++) {
      var pair = extractOffloadModelsFromText(candidates[i]);
      if (pair) {
        primaryRaw = pair.primaryRaw || modelEntry.parsed.cleanName;
        secRaw = pair.secondaryRaw;
        break;
      }
    }

    if (!secRaw) {
      secRaw = cachedObj.raw || modelEntry.offloadSecondaryRaw || '';
      if (secRaw) {
        primaryRaw = modelEntry.parsed.cleanName;
      }
    }

    if (secRaw) {
      var secEffort =
        extractEffortFromFragment(secRaw) ||
        cachedObj.effort ||
        modelEntry.offloadSecondaryEffort ||
        lookupUnlockedModelEffort(secRaw, allModelEntries);
      return [
        formatModelShortTerm(primaryRaw || modelEntry.parsed.cleanName, modelEntry.parsed.effort),
        formatModelShortTerm(secRaw, secEffort)
      ];
    }
    return [formatModelShortTerm(modelEntry.parsed.cleanName, modelEntry.parsed.effort)];
  }

  function buildMolecularBondSvg(primaryTerm, secondaryTerm) {
    var bondOrder = Math.max(1, Math.min(4, primaryTerm.level || 2));
    var svg = createSvgEl('svg', {
      viewBox: '0 0 132 54',
      width: '132',
      height: '54',
      'aria-hidden': 'true'
    });
    svg.classList.add('ag-pt-bond-svg');
    svg.setAttribute('data-ag-pt-bond-order', String(bondOrder));

    // Connecting covalent/resonant bond lines between (30, 27) and (102, 27)
    var bondG = createSvgEl('g');
    bondG.classList.add('ag-pt-bond-links');
    var x1 = 48;
    var x2 = 88;
    var offsets =
      bondOrder === 1
        ? [0]
        : bondOrder === 2
          ? [-3.5, 3.5]
          : [-6, 0, 6];
    for (var bi = 0; bi < offsets.length; bi++) {
      var yLine = (27 + offsets[bi]).toFixed(1);
      var lineEl = createSvgEl('line', {
        x1: x1,
        y1: yLine,
        x2: x2,
        y2: yLine,
        stroke: 'currentColor',
        'stroke-width': bondOrder >= 3 ? '1.35' : '1.5',
        'stroke-linecap': 'round',
        'stroke-opacity': bi === 1 && bondOrder >= 3 ? '0.92' : '0.68'
      });
      lineEl.classList.add('ag-pt-bond-line');
      bondG.appendChild(lineEl);
    }
    if (bondOrder >= 4) {
      // High-energy π-resonance excitation arc for Extra High
      var arcTop = createSvgEl('path', {
        d: 'M 47 18 Q 68 8 89 18',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1',
        'stroke-dasharray': '3 3',
        'stroke-opacity': '0.65'
      });
      arcTop.classList.add('ag-pt-bond-energy');
      var arcBot = createSvgEl('path', {
        d: 'M 47 36 Q 68 46 89 36',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1',
        'stroke-dasharray': '3 3',
        'stroke-opacity': '0.65'
      });
      arcBot.classList.add('ag-pt-bond-energy');
      bondG.appendChild(arcTop);
      bondG.appendChild(arcBot);
    }
    svg.appendChild(bondG);

    function drawAtomNode(term, cx, cy, r, roleClass) {
      var gNode = createSvgEl('g');
      gNode.classList.add('ag-pt-bond-node', roleClass);
      gNode.setAttribute('data-ag-pt-cat', term.cat || 'other');
      var isLongLabel = term.label && term.label.length > 2;
      if (isLongLabel) {
        var rxW = Math.min(46, Math.max(34, term.label.length * 7.2 + 10));
        var rxH = r * 1.75;
        gNode.appendChild(
          createSvgEl('rect', {
            x: (cx - rxW / 2).toFixed(1),
            y: (cy - rxH / 2).toFixed(1),
            width: rxW.toFixed(1),
            height: rxH.toFixed(1),
            rx: (rxH / 2).toFixed(1),
            fill: 'currentColor',
            'fill-opacity': '0.16',
            stroke: 'currentColor',
            'stroke-width': '1.35',
            'stroke-opacity': '0.78'
          })
        );
      } else {
        gNode.appendChild(
          createSvgEl('circle', {
            cx: cx,
            cy: cy,
            r: (r + 4.5).toFixed(1),
            fill: 'currentColor',
            'fill-opacity': '0.10'
          })
        );
        gNode.appendChild(
          createSvgEl('circle', {
            cx: cx,
            cy: cy,
            r: r,
            fill: 'currentColor',
            'fill-opacity': '0.20',
            stroke: 'currentColor',
            'stroke-width': '1.35',
            'stroke-opacity': '0.82'
          })
        );
      }
      var lblEl = createSvgEl('text', {
        x: cx,
        y: cy,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-size': isLongLabel ? '10' : r >= 15 ? '13.5' : '11.5',
        'font-weight': '800',
        fill: 'currentColor',
        'fill-opacity': '0.96'
      });
      lblEl.classList.add('ag-pt-bond-sym');
      lblEl.textContent = term.label;
      gNode.appendChild(lblEl);

      if (term.sub) {
        var bx = isLongLabel ? cx + 17 : cx + r - 1;
        var by = cy + r - 2;
        gNode.appendChild(
          createSvgEl('circle', {
            cx: bx,
            cy: by,
            r: 6.2,
            fill: 'var(--ag-pt-solid-card, #1c1e24)',
            stroke: 'currentColor',
            'stroke-width': '1',
            'stroke-opacity': '0.72'
          })
        );
        var subT = createSvgEl('text', {
          x: bx,
          y: by + 0.3,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          'font-size': '7.2',
          'font-weight': '800',
          fill: 'currentColor',
          'fill-opacity': '0.95'
        });
        subT.textContent = term.sub;
        gNode.appendChild(subT);
      }
      return gNode;
    }

    svg.appendChild(drawAtomNode(primaryTerm, 28, 27, 15.5, 'ag-pt-bond-node--primary'));
    svg.appendChild(drawAtomNode(secondaryTerm, 102, 27, 12.5, 'ag-pt-bond-node--secondary'));
    return svg;
  }

  function buildOrchestratorWatermark(terms, orchViz, lang, onToggleViz) {
    var canToggle = terms && terms.length >= 2;
    var activeViz = canToggle && orchViz !== 'formula' ? 'bond' : 'formula';
    var wrap = createEl(
      'div',
      'ag-pt-insp-watermark ag-pt-insp-watermark--formula is-unlocked' + (canToggle ? ' is-toggleable' : '')
    );
    wrap.setAttribute('data-ag-pt-orch-viz', activeViz);
    if (canToggle) {
      var tipT = I18N[lang] || I18N.en;
      wrap.setAttribute('role', 'button');
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('title', tipT.orchToggleTitle);
      wrap.addEventListener('mousedown', function (mev) {
        mev.preventDefault();
        mev.stopPropagation();
      });
      wrap.addEventListener('click', function (cev) {
        cev.preventDefault();
        cev.stopPropagation();
        if (typeof onToggleViz === 'function') onToggleViz();
      });
    } else {
      wrap.setAttribute('aria-hidden', 'true');
    }

    var formulaWrap = createEl('span', 'ag-pt-wm-formula-text');
    var formulaTokens = [];

    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (i > 0) {
        formulaWrap.appendChild(createEl('b', 'ag-pt-wm-plus', '+'));
      }
      var termEl = createEl('b', 'ag-pt-wm-term');
      termEl.appendChild(createEl('b', 'ag-pt-wm-sym', term.label));
      if (term.sub) {
        termEl.appendChild(createEl('sub', 'ag-pt-wm-sub', term.sub));
        formulaTokens.push(term.label + '_' + term.sub);
      } else {
        formulaTokens.push(term.label);
      }
      formulaWrap.appendChild(termEl);
    }

    wrap.setAttribute('data-ag-pt-formula', formulaTokens.join('+'));
    wrap.appendChild(formulaWrap);

    if (canToggle) {
      wrap.appendChild(buildMolecularBondSvg(terms[0], terms[1]));
    }
    return wrap;
  }

  function getNonElementWatermarkText(modelEntry) {
    if (modelEntry && modelEntry.parsed && modelEntry.parsed.cleanName) {
      var name = modelEntry.parsed.cleanName;
      if (modelEntry.parsed.family === 'claude' || /^Claude\b/i.test(name)) {
        var stripped = normalizeText(name.replace(/^Claude\s+/i, ''));
        if (stripped) return stripped;
      }
      return name;
    }
    return 'AI';
  }

  function probeOrchestratorOffloadTooltip(modelEntry, state, onResolved, timerBucket) {
    if (!doc || !modelEntry || !modelEntry.parsed || !modelEntry.parsed.isOrchestrator) return;
    if (state && state.effortMenuOpen) return;
    var cacheKey = modelEntry.parsed.cleanName;
    var existingCache = readCachedSecondary(cacheKey);
    if (existingCache.raw || modelEntry.offloadSecondaryRaw) return;
    if (extractOffloadModelsFromText(modelEntry.offloadDesc || modelEntry.parsed.raw)) return;
    if (modelEntry._agPtProbing) return;

    var triggers = [];
    function pushTrigger(el) {
      if (el && triggers.indexOf(el) === -1) triggers.push(el);
    }
    pushTrigger(modelEntry.infoTriggerEl);
    if (!modelEntry.hasSubmenu) {
      pushTrigger(modelEntry.parentTooltipTriggerEl);
      pushTrigger(modelEntry.el);
    }
    if (triggers.length === 0) return;

    modelEntry._agPtProbing = true;
    var done = false;
    var localTimers = [];

    function dismissTip() {
      for (var ti = 0; ti < triggers.length; ti++) {
        var tr = triggers[ti];
        dispatchMouseEvent(tr, 'pointerleave', null);
        dispatchMouseEvent(tr, 'mouseleave', null);
        dispatchMouseEvent(tr, 'pointerout', null);
        dispatchMouseEvent(tr, 'mouseout', null);
      }
    }

    function finish(foundPair, fullText) {
      if (done) return;
      done = true;
      modelEntry._agPtProbing = false;
      for (var lt = 0; lt < localTimers.length; lt++) {
        clearTimeout(localTimers[lt]);
      }
      dismissTip();
      if (foundPair) {
        var secEff = extractEffortFromFragment(foundPair.secondaryRaw);
        orchestratorSecondaryCache[cacheKey] = { raw: foundPair.secondaryRaw, effort: secEff };
        modelEntry.offloadDesc = fullText;
        modelEntry.offloadSecondaryRaw = foundPair.secondaryRaw;
        if (secEff && !modelEntry.offloadSecondaryEffort) {
          modelEntry.offloadSecondaryEffort = secEff;
        }
        if (typeof onResolved === 'function') onResolved();
      }
    }

    function checkDomTooltips() {
      if (done || !doc) return false;
      if (doc.getElementById) {
        for (var ti = 0; ti < triggers.length; ti++) {
          var tr = triggers[ti];
          var descAttr = tr.getAttribute ? tr.getAttribute('aria-describedby') : '';
          if (!descAttr) continue;
          var ids = String(descAttr).split(/\s+/);
          for (var ii = 0; ii < ids.length; ii++) {
            var dEl = ids[ii] ? doc.getElementById(ids[ii]) : null;
            if (!dEl) continue;
            var dTxt = normalizeText(dEl.textContent || '');
            var dPair = extractOffloadModelsFromText(dTxt);
            if (dPair) {
              finish(dPair, dTxt);
              return true;
            }
          }
        }
      }
      if (!doc.querySelectorAll) return false;
      var tips = doc.querySelectorAll(
        '[role="tooltip"], [data-radix-popper-content-wrapper], [data-slot="tooltip-content"], [data-slot="hover-card-content"], [data-floating-ui-portal], [data-side], .agy-overlay'
      );
      for (var i = 0; i < tips.length; i++) {
        var tip = tips[i];
        if (!tip || (tip.closest && tip.closest('[data-ag-plugin-ui="1"]'))) continue;
        if (
          tip.getAttribute &&
          (tip.getAttribute('data-ag-pt-host') === '1' || tip.getAttribute('data-ag-pt-popper') === '1')
        ) {
          continue;
        }
        var txt = normalizeText(tip.textContent || '');
        var pair = extractOffloadModelsFromText(txt);
        if (pair) {
          finish(pair, txt);
          return true;
        }
      }
      return false;
    }

    for (var ti = 0; ti < triggers.length; ti++) {
      var tr = triggers[ti];
      var rect = null;
      try {
        if (typeof tr.getBoundingClientRect === 'function') {
          rect = tr.getBoundingClientRect();
        }
      } catch (eRect) {}
      dispatchMouseEvent(tr, 'pointerover', rect);
      dispatchMouseEvent(tr, 'pointerenter', rect);
      dispatchMouseEvent(tr, 'pointermove', rect);
      dispatchMouseEvent(tr, 'mouseover', rect);
      dispatchMouseEvent(tr, 'mouseenter', rect);
    }

    if (checkDomTooltips()) return;
    var delays = [25, 100, 260, 520, 820, 1100];
    for (var d = 0; d < delays.length; d++) {
      (function (idx) {
        var tid = setTimeout(function () {
          if (done) return;
          if (!checkDomTooltips() && idx === delays.length - 1) {
            finish(null, '');
          }
        }, delays[idx]);
        localTimers.push(tid);
        if (timerBucket) timerBucket.push(tid);
      })(d);
    }
  }

  function buildEmissionSpectrumBar(elMeta) {
    var linesNm = getElementEmissionLines(elMeta.z);
    var grad = buildSpectrumGradient(linesNm);
    var bar = createEl('div', 'ag-pt-spectrum-bar');
    bar.setAttribute('aria-hidden', 'true');
    bar.setAttribute('data-ag-pt-spectrum-z', String(elMeta.z));
    bar.setAttribute('data-ag-pt-spectrum-nm', linesNm.join(','));
    bar.setAttribute('data-ag-pt-spectrum-kind', 'lines');

    var W = 380;
    var H = 120;
    var leftPad = 84;
    var spanW = 236; // Open optical-bench span between left specimen square & right Bohr nucleus

    var svg = createSvgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      preserveAspectRatio: 'none',
      'aria-hidden': 'true'
    });
    svg.classList.add('ag-pt-spectrum-svg');

    for (var i = 0; i < linesNm.length; i++) {
      var nm = linesNm[i];
      var t = Math.max(0, Math.min(1, (nm - 380) / 360));
      var lx = (leftPad + t * spanW).toFixed(1);
      var rgb = wavelengthToRgb(nm);
      // Natural optical slit intensity variation (e.g. Balmer H-beta/H-alpha slightly brighter than far-violet)
      var edgeAtten = nm < 420 ? 0.52 : nm > 685 ? 0.64 : 0.88;

      var glowLine = createSvgEl('line', {
        x1: lx,
        y1: '0',
        x2: lx,
        y2: String(H),
        stroke: rgb,
        'stroke-width': '5.5',
        'stroke-opacity': (0.11 * edgeAtten).toFixed(3)
      });
      glowLine.classList.add('ag-pt-spec-glow');

      var slitLine = createSvgEl('line', {
        x1: lx,
        y1: '0',
        x2: lx,
        y2: String(H),
        stroke: rgb,
        'stroke-width': '1.05',
        'stroke-opacity': (0.62 * edgeAtten).toFixed(3)
      });
      slitLine.classList.add('ag-pt-spec-slit');

      svg.appendChild(glowLine);
      svg.appendChild(slitLine);
    }

    bar.appendChild(svg);

    return { el: bar, gradient: grad, primaryColor: getPrimaryEmissionColor(elMeta.z), linesNm: linesNm };
  }

  function buildAtomStructureSvg(elMeta, effortLevel) {
    var svg = createSvgEl('svg', {
      viewBox: '0 0 140 140',
      width: '140',
      height: '140',
      'aria-hidden': 'true'
    });
    svg.classList.add('ag-pt-atom-svg');

    var shells = getElectronShells(elMeta.z);
    var n = shells.length;
    var energy = effortLevel > 0 ? Math.min(4, effortLevel) : 0;
    svg.setAttribute('data-ag-pt-atom-kind', 'bohr');
    svg.setAttribute('data-ag-pt-shells', shells.join('-'));
    svg.setAttribute('data-ag-pt-nucleus-sym', elMeta.sym);
    if (energy > 0) {
      svg.setAttribute('data-ag-pt-energy', String(energy));
    }

    // 1. Subtle yet detail-preserving outer electron shells & electrons (drawn first, behind nucleus)
    var radii = [];
    if (n === 1) {
      radii = [42];
    } else if (n === 2) {
      radii = [34, 54];
    } else {
      for (var ri = 0; ri < n; ri++) {
        radii.push(26 + (ri * 36) / (n - 1));
      }
    }

    var innerG = n > 1 ? createSvgEl('g') : null;
    if (innerG) innerG.classList.add('ag-pt-atom-orbit-inner');
    var outerG = createSvgEl('g');
    outerG.classList.add('ag-pt-atom-orbit-outer');

    for (var sIdx = 0; sIdx < n; sIdx++) {
      var r = radii[sIdx];
      var count = shells[sIdx] || 0;
      var isOuter = sIdx === n - 1;
      var hostG = isOuter || !innerG ? outerG : innerG;

      hostG.appendChild(
        createSvgEl('circle', {
          cx: 70,
          cy: 70,
          r: r.toFixed(1),
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': isOuter ? '0.95' : '0.7',
          'stroke-opacity': isOuter ? '0.32' : '0.19'
        })
      );

      var dotR = isOuter
        ? count <= 8
          ? 2.1
          : 1.65
        : count <= 8
          ? 1.55
          : count <= 18
            ? 1.25
            : 1.0;

      for (var k = 0; k < count; k++) {
        var theta = Math.PI + (2 * Math.PI * k) / count + sIdx * 0.32;
        var ex = (70 + r * Math.cos(theta)).toFixed(1);
        var ey = (70 + r * Math.sin(theta)).toFixed(1);
        hostG.appendChild(
          createSvgEl('circle', {
            cx: ex,
            cy: ey,
            r: dotR,
            fill: 'currentColor',
            'fill-opacity': isOuter ? '0.58' : '0.38'
          })
        );
      }
    }

    if (innerG) svg.appendChild(innerG);
    if (energy >= 4) {
      var excitedRing = createSvgEl('circle', {
        cx: 70,
        cy: 70,
        r: (radii[n - 1] + 5.5).toFixed(1),
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1',
        'stroke-dasharray': '4 5',
        'stroke-opacity': '0.45'
      });
      excitedRing.classList.add('ag-pt-atom-excited-ring');
      outerG.appendChild(excitedRing);
    }
    svg.appendChild(outerG);

    // 2. Strengthened atomic nucleus displaying the bold element symbol (on top, intact inside right edge)
    var nucGroup = createSvgEl('g');
    nucGroup.appendChild(
      createSvgEl('circle', {
        cx: 70,
        cy: 70,
        r: 24,
        fill: 'currentColor',
        'fill-opacity': '0.14'
      })
    );
    nucGroup.appendChild(
      createSvgEl('circle', {
        cx: 70,
        cy: 70,
        r: 17.5,
        fill: 'currentColor',
        'fill-opacity': '0.22',
        stroke: 'currentColor',
        'stroke-width': '1.4',
        'stroke-opacity': '0.72'
      })
    );
    var nucText = createSvgEl('text', {
      x: 70,
      y: 70,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': elMeta.sym.length === 1 ? '17' : '15',
      'font-weight': '800',
      fill: 'currentColor',
      'fill-opacity': '0.96'
    });
    nucText.classList.add('ag-pt-atom-nuc-sym');
    nucText.textContent = elMeta.sym;
    nucGroup.appendChild(nucText);
    svg.appendChild(nucGroup);

    return svg;
  }

  function applyClampShift(clampTargetEl, dx, dy) {
    if (!clampTargetEl) return;
    var rx = Math.round(dx || 0);
    var ry = Math.round(dy || 0);
    var curDx = clampTargetEl._agPtShiftX || 0;
    var curDy = clampTargetEl._agPtShiftY || 0;
    if (rx === curDx && ry === curDy) return;

    clampTargetEl._agPtShiftX = rx;
    clampTargetEl._agPtShiftY = ry;
    if (rx === 0 && ry === 0) {
      clampTargetEl.style.removeProperty('translate');
    } else {
      clampTargetEl.style.setProperty('translate', rx + 'px ' + ry + 'px');
    }
  }

  function computeAndApplyViewportClamp(clampTargetEl, deferUpwardShift) {
    if (!clampTargetEl || typeof window === 'undefined') return false;
    if (clampTargetEl.getAttribute('data-ag-pt-mode') !== 'periodic') {
      clampTargetEl.style.removeProperty('translate');
      clampTargetEl.style.removeProperty('--ag-pt-shift-x');
      clampTargetEl.style.removeProperty('--ag-pt-shift-y');
      clampTargetEl._agPtShiftX = 0;
      clampTargetEl._agPtShiftY = 0;
      return false;
    }
    if (!clampTargetEl.isConnected || typeof clampTargetEl.getBoundingClientRect !== 'function') return false;

    var rect = clampTargetEl.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return false;

    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 800;

    var curDx = clampTargetEl._agPtShiftX || 0;
    var curDy = clampTargetEl._agPtShiftY || 0;
    var rawLeft = rect.left - curDx;
    var rawRight = rect.right - curDx;
    var rawTop = rect.top - curDy;
    var rawBottom = rect.bottom - curDy;

    // Ignore Radix's initial offscreen pre-measure sentinel (e.g. translate(0, -200%))
    if (rawBottom <= -vh * 0.25 || rawTop >= vh * 1.5) {
      applyClampShift(clampTargetEl, 0, 0);
      return false;
    }

    var margin = 14;
    var dx = 0;
    var dy = 0;

    if (rawRight > vw - margin) {
      dx = vw - margin - rawRight;
    }
    if (rawLeft + dx < margin) {
      dx = margin - rawLeft;
    }
    if (!deferUpwardShift && rawBottom > vh - margin) {
      dy = vh - margin - rawBottom;
    }
    if (rawTop + dy < margin) {
      dy = margin - rawTop;
    }

    applyClampShift(clampTargetEl, dx, dy);
    return true;
  }

  function getPopperPositionSignature(popperEl) {
    if (!popperEl) return '';
    var st = popperEl.style;
    if (st && typeof st.getPropertyValue === 'function') {
      var sig =
        (st.getPropertyValue('transform') || '') +
        '|' +
        (st.getPropertyValue('top') || '') +
        '|' +
        (st.getPropertyValue('bottom') || '') +
        '|' +
        (st.getPropertyValue('left') || '') +
        '|' +
        (st.getPropertyValue('right') || '') +
        '|' +
        (st.getPropertyValue('inset') || '');
      if (sig !== '|||||') return sig;
    }
    if (popperEl.getAttribute) {
      var rawStyle = String(popperEl.getAttribute('style') || '');
      var mPos = rawStyle.match(/(?:transform|top|bottom|left|right|inset)\s*:[^;]+/gi);
      return mPos ? mPos.join(';') : '';
    }
    return '';
  }

  function clearClampTimers(clampTargetEl) {
    if (!clampTargetEl) return;
    if (clampTargetEl._agPtClampRaf && typeof cancelAnimationFrame === 'function') {
      try {
        cancelAnimationFrame(clampTargetEl._agPtClampRaf);
      } catch (e) {}
      clampTargetEl._agPtClampRaf = null;
    }
    if (clampTargetEl._agPtClampTimer) {
      clearTimeout(clampTargetEl._agPtClampTimer);
      clampTargetEl._agPtClampTimer = null;
    }
    if (clampTargetEl._agPtSettleTimer) {
      clearTimeout(clampTargetEl._agPtSettleTimer);
      clampTargetEl._agPtSettleTimer = null;
    }
  }

  function detachPopperSyncObserver(clampTargetEl) {
    if (!clampTargetEl) return;
    clearClampTimers(clampTargetEl);
    if (clampTargetEl._agPtPopperObs) {
      try {
        clampTargetEl._agPtPopperObs.disconnect();
      } catch (e) {}
      clampTargetEl._agPtPopperObs = null;
    }
    clampTargetEl._agPtPopperEl = null;
    clampTargetEl._agPtPopperPosSig = '';
    clampTargetEl._agPtDeferVertical = false;
  }

  function attachPopperSyncObserver(clampTargetEl, popperEl) {
    detachPopperSyncObserver(clampTargetEl);
    if (!clampTargetEl || !popperEl || popperEl === clampTargetEl) return;
    clampTargetEl._agPtPopperEl = popperEl;
    clampTargetEl._agPtPopperPosSig = getPopperPositionSignature(popperEl);
    if (typeof MutationObserver !== 'function') return;
    try {
      var obs = new MutationObserver(function () {
        if (!clampTargetEl || !clampTargetEl.isConnected) {
          detachPopperSyncObserver(clampTargetEl);
          return;
        }
        var nextSig = getPopperPositionSignature(popperEl);
        var posChanged = nextSig !== clampTargetEl._agPtPopperPosSig;
        clampTargetEl._agPtPopperPosSig = nextSig;

        // While deferring vertical clamp during a height resize (e.g. 1-18 -> 1-118),
        // ignore non-positional CSS variable updates (e.g. --radix-popper-available-height)
        // so we never apply a premature vertical shift before Radix updates transform!
        if (clampTargetEl._agPtDeferVertical && !posChanged) {
          return;
        }
        clampTargetEl._agPtDeferVertical = false;
        computeAndApplyViewportClamp(clampTargetEl, false);

        // Always keep a trailing settle check so multi-step Radix commits never leave stale translate
        if (clampTargetEl._agPtSettleTimer) {
          clearTimeout(clampTargetEl._agPtSettleTimer);
        }
        clampTargetEl._agPtSettleTimer = setTimeout(function () {
          clampTargetEl._agPtSettleTimer = null;
          if (!clampTargetEl || !clampTargetEl.isConnected) return;
          computeAndApplyViewportClamp(clampTargetEl, false);
        }, 120);
      });
      obs.observe(popperEl, { attributes: true, attributeFilter: ['style'] });
      clampTargetEl._agPtPopperObs = obs;
    } catch (eObs) {}
  }

  function clampPopoverToViewport(clampTargetEl, opts) {
    if (!clampTargetEl || typeof window === 'undefined') return;
    clearClampTimers(clampTargetEl);
    if (clampTargetEl.getAttribute('data-ag-pt-mode') !== 'periodic') {
      clampTargetEl._agPtDeferVertical = false;
      clampTargetEl.style.removeProperty('translate');
      clampTargetEl.style.removeProperty('--ag-pt-shift-x');
      clampTargetEl.style.removeProperty('--ag-pt-shift-y');
      clampTargetEl._agPtShiftX = 0;
      clampTargetEl._agPtShiftY = 0;
      return;
    }

    var deferVertical = Boolean(opts && opts.deferVertical && clampTargetEl._agPtPopperEl);
    clampTargetEl._agPtDeferVertical = deferVertical;

    if (deferVertical) {
      // Clear any stale vertical shift right away while keeping horizontal alignment intact;
      // let Radix/Floating UI reposition popperEl cleanly in one piece with zero double-jump,
      // then reconcile vertical viewport bounds once popperEl moves (or after settle timeout).
      if (clampTargetEl._agPtShiftY) {
        applyClampShift(clampTargetEl, clampTargetEl._agPtShiftX || 0, 0);
      }
      clampTargetEl._agPtPopperPosSig = getPopperPositionSignature(clampTargetEl._agPtPopperEl);

      var runHorizOnly = function () {
        clampTargetEl._agPtClampRaf = null;
        if (!clampTargetEl || !clampTargetEl.isConnected) return;
        computeAndApplyViewportClamp(clampTargetEl, clampTargetEl._agPtDeferVertical);
      };
      if (typeof requestAnimationFrame === 'function') {
        clampTargetEl._agPtClampRaf = requestAnimationFrame(runHorizOnly);
      } else {
        runHorizOnly();
      }
      clampTargetEl._agPtClampTimer = setTimeout(function () {
        clampTargetEl._agPtClampTimer = null;
        if (!clampTargetEl || !clampTargetEl.isConnected) return;
        clampTargetEl._agPtDeferVertical = false;
        computeAndApplyViewportClamp(clampTargetEl, false);
      }, 95);
      clampTargetEl._agPtSettleTimer = setTimeout(function () {
        clampTargetEl._agPtSettleTimer = null;
        if (!clampTargetEl || !clampTargetEl.isConnected) return;
        clampTargetEl._agPtDeferVertical = false;
        computeAndApplyViewportClamp(clampTargetEl, false);
      }, 210);
      return;
    }

    var runClamp = function () {
      clampTargetEl._agPtClampRaf = null;
      if (!clampTargetEl || !clampTargetEl.isConnected) return;
      computeAndApplyViewportClamp(clampTargetEl, false);
    };

    if (typeof requestAnimationFrame === 'function') {
      clampTargetEl._agPtClampRaf = requestAnimationFrame(runClamp);
      clampTargetEl._agPtClampTimer = setTimeout(function () {
        clampTargetEl._agPtClampTimer = null;
        runClamp();
      }, 75);
      clampTargetEl._agPtSettleTimer = setTimeout(function () {
        clampTargetEl._agPtSettleTimer = null;
        runClamp();
      }, 180);
    } else {
      runClamp();
    }
  }

  function buildCellElement(elem, entry, orchEntry, lang, isExt) {
    var t = I18N[lang] || I18N.en;
    var chronicle = MODEL_CHRONICLES[elem.z] || null;
    var isRetired = Boolean(!entry && !orchEntry && chronicle && chronicle.status === 'retired');
    var isRestricted = Boolean(!entry && !orchEntry && chronicle && chronicle.status === 'restricted');
    var isEponym = elem.z === MENDELEEV_EPONYM_Z;

    var cellEl = doc.createElement(entry ? 'button' : 'div');
    cellEl.className =
      'ag-pt-cell ' +
      (entry ? 'ag-pt-cell--unlocked' : 'ag-pt-cell--locked') +
      (entry && entry.isActive ? ' ag-pt-cell--active' : '') +
      (isRetired ? ' ag-pt-cell--retired' : '') +
      (isRestricted ? ' ag-pt-cell--restricted' : '') +
      (isEponym ? ' ag-pt-cell--eponym' : '') +
      (isExt ? ' ag-pt-ext' : '');
    if (entry) {
      cellEl.type = 'button';
      cellEl.setAttribute('title', entry.parsed.cleanName);
    } else if (isRetired) {
      cellEl.setAttribute('title', t.retiredTileTitle(elem, chronicle));
    } else if (isRestricted) {
      cellEl.setAttribute('title', t.restrictedTileTitle(elem, chronicle));
    } else if (isEponym) {
      cellEl.setAttribute('title', t.eponymTileTitle(elem));
    } else {
      cellEl.setAttribute('title', elem.z + ' ' + elem.sym + ' · ' + (lang === 'zh' ? elem.zh : elem.en));
    }
    cellEl.style.gridRow = String(elem.row);
    cellEl.style.gridColumn = String(elem.col);
    cellEl.setAttribute('data-ag-pt-z', String(elem.z));
    cellEl.setAttribute('data-ag-pt-sym', elem.sym);
    cellEl.setAttribute('data-ag-pt-cat', elem.cat);
    cellEl.setAttribute('data-ag-pt-unlocked', entry ? '1' : '0');
    if (isRetired) {
      cellEl.setAttribute('data-ag-pt-retired', '1');
    }
    if (isRestricted) {
      cellEl.setAttribute('data-ag-pt-restricted', '1');
    }
    if (isEponym) {
      cellEl.setAttribute('data-ag-pt-eponym', 'mendeleev');
    }
    if (isExt) {
      cellEl.setAttribute('data-ag-pt-ext', '1');
    }

    var zEl = createEl('div', 'ag-pt-cell-z', elem.z);
    if (entry || orchEntry || isRetired || isRestricted || isEponym) {
      var cellTop = createEl('div', 'ag-pt-cell-top');
      cellTop.appendChild(zEl);
      if (entry) {
        if (entry.isActive) {
          cellTop.appendChild(createEl('div', 'ag-pt-cell-check', '✓'));
        } else if (entry.parsed.effort) {
          cellTop.appendChild(createEl('div', 'ag-pt-cell-effort', formatTileEffort(entry.parsed.effort, lang)));
        } else if (entry.parsed.isNew) {
          cellTop.appendChild(createEl('div', 'ag-pt-cell-newdot'));
        }
      } else if (orchEntry) {
        cellTop.appendChild(createEl('div', 'ag-pt-cell-orchdot'));
      } else if (isRetired) {
        var retDot = createEl('div', 'ag-pt-cell-retdot');
        retDot.setAttribute('aria-hidden', 'true');
        cellTop.appendChild(retDot);
      } else if (isRestricted) {
        var resDot = createEl('div', 'ag-pt-cell-resdot', '◇');
        resDot.setAttribute('aria-hidden', 'true');
        cellTop.appendChild(resDot);
      } else if (isEponym) {
        var epMark = createEl('div', 'ag-pt-cell-eponym', '✦');
        epMark.setAttribute('aria-hidden', 'true');
        cellTop.appendChild(epMark);
      }
      cellEl.appendChild(cellTop);
    } else {
      cellEl.appendChild(zEl);
    }

    cellEl.appendChild(createEl('div', 'ag-pt-cell-sym', elem.sym));
    cellEl.appendChild(createEl('div', 'ag-pt-cell-name', lang === 'zh' ? elem.zh : elem.en));
    return cellEl;
  }

  function appendFBlockMarkers(container, t, isExt) {
    var ph57 = createEl('div', 'ag-pt-placeholder' + (isExt ? ' ag-pt-ext' : ''), t.placeholder57);
    ph57.style.gridRow = '6';
    ph57.style.gridColumn = '3';
    ph57.setAttribute('data-ag-pt-cat', 'lanthanide');
    if (isExt) ph57.setAttribute('data-ag-pt-ext', '1');
    container.appendChild(ph57);

    var ph89 = createEl('div', 'ag-pt-placeholder' + (isExt ? ' ag-pt-ext' : ''), t.placeholder89);
    ph89.style.gridRow = '7';
    ph89.style.gridColumn = '3';
    ph89.setAttribute('data-ag-pt-cat', 'actinide');
    if (isExt) ph89.setAttribute('data-ag-pt-ext', '1');
    container.appendChild(ph89);

    var laLabel = createEl('div', 'ag-pt-series-label' + (isExt ? ' ag-pt-ext' : ''), t.lanthanideLabel);
    laLabel.style.gridRow = '9';
    laLabel.style.gridColumn = '1 / 4';
    if (isExt) laLabel.setAttribute('data-ag-pt-ext', '1');
    container.appendChild(laLabel);

    var acLabel = createEl('div', 'ag-pt-series-label' + (isExt ? ' ag-pt-ext' : ''), t.actinideLabel);
    acLabel.style.gridRow = '10';
    acLabel.style.gridColumn = '1 / 4';
    if (isExt) acLabel.setAttribute('data-ag-pt-ext', '1');
    container.appendChild(acLabel);
  }

  var extTemplateCache = Object.create(null);

  function getStaticExtendedTemplate(lang, t) {
    var existing = extTemplateCache[lang];
    if (
      existing &&
      ((existing.childNodes && existing.childNodes.length > 0) ||
        (existing.children && existing.children.length > 0))
    ) {
      return existing;
    }
    var useFrag = typeof doc.createDocumentFragment === 'function';
    var container = useFrag ? doc.createDocumentFragment() : createEl('div');
    appendFBlockMarkers(container, t, true);
    for (var i = 0; i < ELEMENTS.length; i++) {
      var elem = ELEMENTS[i];
      if (elem.row > 3) {
        container.appendChild(buildCellElement(elem, null, null, lang, true));
      }
    }
    extTemplateCache[lang] = container;
    return container;
  }

  function appendExtendedTilesToGrid(gridEl, initialMaxRow, compactMaxRow, elementMap, orchestratorByZ, lang, t) {
    var hasHeavyEntry = false;
    for (var i = 0; i < ELEMENTS.length; i++) {
      var el = ELEMENTS[i];
      if (el.row > 3 && (elementMap[el.z] || orchestratorByZ[el.z])) {
        hasHeavyEntry = true;
        break;
      }
    }

    if (initialMaxRow === 3 && compactMaxRow === 3 && !hasHeavyEntry) {
      var cached = getStaticExtendedTemplate(lang, t);
      if (cached && typeof cached.cloneNode === 'function' && cached.nodeType === 11) {
        var cloned = cached.cloneNode(true);
        if (cloned && cloned.childNodes && cloned.childNodes.length > 0) {
          gridEl.appendChild(cloned);
          return;
        }
      }
      var children = cached ? cached.children : [];
      if (children && children.length > 0) {
        for (var c = 0; c < children.length; c++) {
          gridEl.appendChild(children[c].cloneNode(true));
        }
        return;
      }
    }

    var useFrag = typeof doc.createDocumentFragment === 'function';
    var target = useFrag ? doc.createDocumentFragment() : gridEl;
    if (initialMaxRow < 9) {
      appendFBlockMarkers(target, t, compactMaxRow < 9);
    }
    for (var j = 0; j < ELEMENTS.length; j++) {
      var elem = ELEMENTS[j];
      if (elem.row > initialMaxRow) {
        target.appendChild(
          buildCellElement(
            elem,
            elementMap[elem.z] || null,
            orchestratorByZ[elem.z] || null,
            lang,
            elem.row > compactMaxRow
          )
        );
      }
    }
    if (useFrag) {
      gridEl.appendChild(target);
    }
  }

  function enhancePopover(popoverEl, classifiedRows, state) {
    if (!doc || !popoverEl || !classifiedRows || classifiedRows.length === 0) return;

    var lang = detectLang(popoverEl);
    var t = I18N[lang] || I18N.en;
    var triggerText = getTriggerModelText();

    // Build model mapping
    var elementMap = Object.create(null); // z -> modelEntry
    var orchestratorByZ = Object.create(null); // z -> dockEntry
    var dockModels = [];
    var activeEntry = null;
    var firstUnlockedElEntry = null;

    var detailedRows = classifiedRows.map(function (item) {
      return inspectNativeRow(item.el, item.parsed, triggerText, popoverEl);
    });

    for (var i = 0; i < detailedRows.length; i++) {
      var row = detailedRows[i];
      var p = row.parsed;
      row.elMeta = p.element;

      if (p.isOrchestrator) {
        dockModels.push(row);
        if (p.element) {
          orchestratorByZ[p.element.z] = row;
        }
      } else if (p.element) {
        if (!elementMap[p.element.z]) {
          elementMap[p.element.z] = row;
          if (!firstUnlockedElEntry) firstUnlockedElEntry = row;
        } else {
          // Preserve duplicate element variants in the dock so zero rows are lost
          dockModels.push(row);
        }
      } else {
        dockModels.push(row);
      }

      if (row.isActive && !activeEntry) {
        activeEntry = row;
      }
    }

    // Sort dock models: Orchestrator rows first, preserving native order within each group
    dockModels.sort(function (a, b) {
      var ao = a.parsed.isOrchestrator ? 0 : 1;
      var bo = b.parsed.isOrchestrator ? 0 : 1;
      return ao - bo;
    });

    var unlockedCount = Object.keys(elementMap).length;
    var viewMode = state.viewMode === 'list' ? 'list' : 'periodic';
    var scaleMode = state.scaleMode === 'full' ? 'full' : 'compact';
    var skinMode = SKIN_ORDER.indexOf(state.skin) !== -1 ? state.skin : 'lab';
    var heatmapMode = Boolean(state.heatmapMode);
    if (state.orchViz !== 'formula' && state.orchViz !== 'bond') {
      state.orchViz = readStorage(STORAGE_ORCH_VIZ_KEY, 'bond') === 'formula' ? 'formula' : 'bond';
    }
    if (state.inspectorFace !== 'archive' && state.inspectorFace !== 'front') {
      state.inspectorFace = 'front';
    }

    // Sync Elemental Dex chronicle (#8): records baseline silently on first run, detects new syntheses thereafter
    var dexSync = syncElementalDex(elementMap);
    var dexState = dexSync.dex;
    if (dexSync.newlyDiscovered.length > 0) {
      if (!Array.isArray(state.recentDiscoveries)) state.recentDiscoveries = [];
      for (var nd = 0; nd < dexSync.newlyDiscovered.length; nd++) {
        var foundNew = dexSync.newlyDiscovered[nd];
        var alreadyInRecent = false;
        for (var rd = 0; rd < state.recentDiscoveries.length; rd++) {
          if (state.recentDiscoveries[rd] && state.recentDiscoveries[rd].z === foundNew.z) {
            alreadyInRecent = true;
            break;
          }
        }
        if (!alreadyInRecent) state.recentDiscoveries.push(foundNew);
      }
    }
    var activeDiscoveries = Array.isArray(state.recentDiscoveries)
      ? state.recentDiscoveries.filter(function (el) {
          return Boolean(el && elementMap[el.z]);
        })
      : [];
    var newlyDiscoveredMap = Object.create(null);
    for (var adm = 0; adm < activeDiscoveries.length; adm++) {
      newlyDiscoveredMap[activeDiscoveries[adm].z] = true;
    }

    // Mark native nodes non-destructively (never remove or reparent React nodes)
    popoverEl.setAttribute('data-ag-pt-host', '1');
    popoverEl.setAttribute('data-ag-pt-mode', viewMode);
    popoverEl.setAttribute('data-ag-pt-scale', scaleMode);
    popoverEl.setAttribute('data-ag-pt-skin', skinMode);

    var ancestors = collectShellAncestors(popoverEl);
    var clampTargetEl = popoverEl;
    var popperEl = null;
    for (var cIdx = 0; cIdx < ancestors.length; cIdx++) {
      if (ancestors[cIdx].role === 'shell') {
        clampTargetEl = ancestors[cIdx].el;
      } else if (ancestors[cIdx].role === 'popper' && !popperEl) {
        popperEl = ancestors[cIdx].el;
      }
    }

    if (clampTargetEl !== popoverEl) {
      detachPopperSyncObserver(popoverEl);
      popoverEl.removeAttribute('data-ag-pt-clamp-target');
      popoverEl.style.removeProperty('translate');
      popoverEl.style.removeProperty('--ag-pt-shift-x');
      popoverEl.style.removeProperty('--ag-pt-shift-y');
      popoverEl._agPtShiftX = 0;
      popoverEl._agPtShiftY = 0;
    }

    for (var aIdx = 0; aIdx < ancestors.length; aIdx++) {
      var anc = ancestors[aIdx];
      // Prevent any stale outer host marker from leaking compact-scale rules onto this popover
      if (anc.el.hasAttribute && anc.el.hasAttribute('data-ag-pt-host')) {
        anc.el.removeAttribute('data-ag-pt-host');
        anc.el.removeAttribute('data-ag-pt-scale');
      }
      if (anc.el !== clampTargetEl) {
        detachPopperSyncObserver(anc.el);
        anc.el.removeAttribute('data-ag-pt-clamp-target');
        anc.el.style.removeProperty('translate');
        anc.el.style.removeProperty('--ag-pt-shift-x');
        anc.el.style.removeProperty('--ag-pt-shift-y');
        anc.el._agPtShiftX = 0;
        anc.el._agPtShiftY = 0;
      }
      if (anc.role === 'popper') {
        anc.el.setAttribute('data-ag-pt-popper', '1');
        anc.el.setAttribute('data-ag-pt-mode', viewMode);
      } else {
        anc.el.setAttribute('data-ag-pt-shell', '1');
        anc.el.setAttribute('data-ag-pt-mode', viewMode);
        anc.el.setAttribute('data-ag-pt-skin', skinMode);
      }
    }

    // Clamp outermost unified visual shell (or popoverEl if no shell) so footer & table move together
    clampTargetEl.setAttribute('data-ag-pt-clamp-target', '1');
    attachPopperSyncObserver(clampTargetEl, popperEl);

    // Remove previous plugin UI inside this popover BEFORE scanning native header & building fresh DOM
    var existingRoots = popoverEl.querySelectorAll('.ag-pt-root[data-ag-plugin-ui="1"]');
    for (var ex = 0; ex < existingRoots.length; ex++) {
      if (existingRoots[ex].parentNode) {
        existingRoots[ex].parentNode.removeChild(existingRoots[ex]);
      }
    }

    var firstRowEl = detailedRows[0].el;
    for (var rIdx = 0; rIdx < detailedRows.length; rIdx++) {
      detailedRows[rIdx].el.setAttribute('data-ag-pt-native-row', '1');
    }

    var nativeHeader = findNativeHeader(popoverEl, firstRowEl);
    if (nativeHeader) {
      nativeHeader.setAttribute('data-ag-pt-native-header', '1');
    }

    var rootEl = createEl('div', 'ag-pt-root');
    rootEl.setAttribute('data-ag-plugin-ui', '1');
    rootEl.setAttribute('data-ag-no-i18n', '1');
    rootEl.setAttribute('data-ag-pt-lang', lang);
    rootEl.setAttribute('data-ag-pt-scale', scaleMode);
    rootEl.setAttribute('data-ag-pt-skin', skinMode);
    rootEl.setAttribute('data-ag-pt-heatmap', heatmapMode ? '1' : '0');

    // 1. Header Bar
    var headerEl = createEl('div', 'ag-pt-header');
    var titleWrap = createEl('div', 'ag-pt-title-wrap');
    var atomIcon = createEl('span', 'ag-pt-atom-icon', '⚛');
    atomIcon.setAttribute('aria-hidden', 'true');
    var titleEl = createEl('span', 'ag-pt-title', t.title);
    var msTitleEl = createEl('span', 'ag-pt-ms-title', 'Опытъ системы элементовъ');
    msTitleEl.setAttribute('aria-hidden', 'true');
    var msStampEl = createEl('span', 'ag-pt-ms-stamp', '1869 · СПб');
    msStampEl.setAttribute('aria-hidden', 'true');
    var counterEl = createEl('span', 'ag-pt-counter', unlockedCount + '/118 ' + t.unlockedSuffix);
    titleWrap.appendChild(atomIcon);
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(msTitleEl);
    titleWrap.appendChild(msStampEl);
    titleWrap.appendChild(counterEl);

    var controlsEl = createEl('div', 'ag-pt-controls');

    function getSkinLabel(sk) {
      if (sk === 'mendeleev') return t.skinMendeleev;
      return t.skinLab;
    }

    // Compact local usage heatmap toggle button (#7 pure localStorage)
    var btnHeatmap = createEl('button', 'ag-pt-heat-btn' + (heatmapMode ? ' is-active' : ''), t.heatmapBtn);
    btnHeatmap.type = 'button';
    btnHeatmap.setAttribute('data-ag-pt-action', 'toggle-heatmap');
    btnHeatmap.setAttribute('aria-pressed', heatmapMode ? 'true' : 'false');
    btnHeatmap.setAttribute('title', t.heatmapTitle);
    if (viewMode === 'list') {
      btnHeatmap.setAttribute('data-ag-pt-hidden', '1');
    }

    // Compact scientific skin toggle button (Lab <-> Mendeleev 1869 Kraft Manuscript)
    var btnSkin = createEl('button', 'ag-pt-skin-btn', getSkinLabel(skinMode));
    btnSkin.type = 'button';
    btnSkin.setAttribute('data-ag-pt-action', 'cycle-skin');
    btnSkin.setAttribute('data-ag-pt-skin', skinMode);
    btnSkin.setAttribute('title', t.skinTitle);
    if (viewMode === 'list') {
      btnSkin.setAttribute('data-ag-pt-hidden', '1');
    }

    // Scale segmented toggle (1-18 | 1-118)
    var scaleGroup = createEl('div', 'ag-pt-seg-group');
    scaleGroup.setAttribute('data-ag-pt-role', 'scale-toggle');
    if (viewMode === 'list') {
      scaleGroup.setAttribute('data-ag-pt-hidden', '1');
    }

    var btnCompact = createEl('button', 'ag-pt-seg-btn' + (scaleMode === 'compact' ? ' is-active' : ''), t.scaleCompact);
    btnCompact.type = 'button';
    btnCompact.setAttribute('data-ag-pt-action', 'scale-compact');
    var btnFull = createEl('button', 'ag-pt-seg-btn' + (scaleMode === 'full' ? ' is-active' : ''), t.scaleFull);
    btnFull.type = 'button';
    btnFull.setAttribute('data-ag-pt-action', 'scale-full');

    scaleGroup.appendChild(btnCompact);
    scaleGroup.appendChild(btnFull);

    // View segmented toggle (Table | List)
    var viewGroup = createEl('div', 'ag-pt-seg-group');
    viewGroup.setAttribute('data-ag-pt-role', 'view-toggle');

    var btnPeriodic = createEl(
      'button',
      'ag-pt-seg-btn' + (viewMode === 'periodic' ? ' is-active' : ''),
      t.viewPeriodic
    );
    btnPeriodic.type = 'button';
    btnPeriodic.setAttribute('data-ag-pt-action', 'view-periodic');

    var btnList = createEl('button', 'ag-pt-seg-btn' + (viewMode === 'list' ? ' is-active' : ''), t.viewList);
    btnList.type = 'button';
    btnList.setAttribute('data-ag-pt-action', 'view-list');

    viewGroup.appendChild(btnPeriodic);
    viewGroup.appendChild(btnList);

    controlsEl.appendChild(btnHeatmap);
    controlsEl.appendChild(btnSkin);
    controlsEl.appendChild(scaleGroup);
    controlsEl.appendChild(viewGroup);
    headerEl.appendChild(titleWrap);
    headerEl.appendChild(controlsEl);
    rootEl.appendChild(headerEl);

    // 2. Body (Periodic Table Frame with Lazy Coordinate Axes + Dock)
    var bodyEl = createEl('div', 'ag-pt-body');
    var tableFrame = createEl('div', 'ag-pt-table-frame');
    var groupAxisEl = createEl('div', 'ag-pt-group-axis ag-pt-ext');
    groupAxisEl.setAttribute('aria-hidden', 'true');
    var tableRow = createEl('div', 'ag-pt-table-row');
    var periodAxisEl = createEl('div', 'ag-pt-period-axis ag-pt-ext');
    periodAxisEl.setAttribute('aria-hidden', 'true');
    var gridEl = createEl('div', 'ag-pt-grid');
    gridEl.setAttribute('data-ag-pt-scale', scaleMode);

    var fullAxesMounted = false;
    function ensureFullAxes() {
      if (fullAxesMounted) return;
      fullAxesMounted = true;
      var useFrag = typeof doc.createDocumentFragment === 'function';
      var gTarget = useFrag ? doc.createDocumentFragment() : groupAxisEl;
      for (var gCol = 1; gCol <= 18; gCol++) {
        gTarget.appendChild(createEl('div', 'ag-pt-axis-num', gCol));
      }
      if (useFrag) groupAxisEl.appendChild(gTarget);

      var pTarget = useFrag ? doc.createDocumentFragment() : periodAxisEl;
      for (var pRow = 1; pRow <= 7; pRow++) {
        pTarget.appendChild(createEl('div', 'ag-pt-axis-num', pRow));
      }
      if (useFrag) periodAxisEl.appendChild(pTarget);
    }

    // Center Inspector Cavity (cols 3..12, rows 1..3)
    var inspectorEl = createEl('div', 'ag-pt-inspector');
    gridEl.appendChild(inspectorEl);

    function appendKbdHint(container, parts) {
      for (var pi = 0; pi < parts.length; pi++) {
        var part = parts[pi];
        if (typeof part === 'string') {
          container.appendChild(createEl('span', 'ag-pt-hint-txt', part));
        } else if (part && part.kbd) {
          container.appendChild(createEl('kbd', 'ag-pt-kbd', part.kbd));
        } else if (part && part.dot) {
          var dot = createEl('span', 'ag-pt-hint-dot');
          dot.setAttribute('aria-hidden', 'true');
          container.appendChild(dot);
        } else if (part && part.sep) {
          container.appendChild(createEl('span', 'ag-pt-hint-sep', '·'));
        }
      }
    }

    if (!popoverEl._agPtProbeTimers) {
      popoverEl._agPtProbeTimers = [];
    } else {
      for (var pt = 0; pt < popoverEl._agPtProbeTimers.length; pt++) {
        clearTimeout(popoverEl._agPtProbeTimers[pt]);
      }
      popoverEl._agPtProbeTimers = [];
    }

    var lastInspectedKey = '';
    var currentInspectedTarget = null;

    function triggerInspectorQuantumJump(targetElMeta, energyLevel) {
      if (!inspectorEl || !inspectorEl.isConnected) return;
      if (targetElMeta && targetElMeta.z) {
        inspectorEl.style.setProperty('--ag-pt-emit-color', getPrimaryEmissionColor(targetElMeta.z));
      }
      inspectorEl.setAttribute('data-ag-pt-quantum-jump', '1');
      if (energyLevel > 0) {
        inspectorEl.setAttribute('data-ag-pt-jump-level', String(energyLevel));
      }
      var jumpTid = setTimeout(function () {
        if (inspectorEl && inspectorEl.isConnected) {
          inspectorEl.removeAttribute('data-ag-pt-quantum-jump');
          inspectorEl.removeAttribute('data-ag-pt-jump-level');
        }
      }, 300);
      popoverEl._agPtProbeTimers.push(jumpTid);
    }

    state.onQuantumJump = function (elMeta, energyLevel) {
      state.pendingQuantumJump = {
        z: elMeta && elMeta.z ? elMeta.z : 0,
        level: energyLevel || 0,
        ts: Date.now()
      };
      triggerInspectorQuantumJump(elMeta, energyLevel);
    };

    function toggleInspectorFace() {
      if (!currentInspectedTarget) return;
      var curMeta =
        currentInspectedTarget.elMeta ||
        (currentInspectedTarget.modelEntry && currentInspectedTarget.modelEntry.parsed.element) ||
        null;
      if (!curMeta) return;
      state.inspectorFace = state.inspectorFace === 'archive' ? 'front' : 'archive';
      renderInspector(currentInspectedTarget);
    }
    state.onToggleInspectorFace = toggleInspectorFace;

    function renderInspector(target) {
      currentInspectedTarget = target;
      var elMeta = target ? target.elMeta || (target.modelEntry && target.modelEntry.parsed.element) || null : null;
      var modelEntry = target ? target.modelEntry || null : null;
      var showArchive = Boolean(elMeta && state.inspectorFace === 'archive');
      var cachedSecObj =
        modelEntry && modelEntry.parsed && modelEntry.parsed.isOrchestrator
          ? readCachedSecondary(modelEntry.parsed.cleanName)
          : { raw: '', effort: '' };
      var orchTerms =
        modelEntry && modelEntry.parsed && modelEntry.parsed.isOrchestrator
          ? extractOrchestratorTerms(modelEntry, cachedSecObj, detailedRows)
          : null;
      var orchSig = orchTerms
        ? orchTerms
            .map(function (tm) {
              return tm.label + (tm.sub ? '_' + tm.sub : '');
            })
            .join('+')
        : '';
      var curOrchViz = state.orchViz === 'formula' ? 'formula' : 'bond';
      var inspKey = !target
        ? 'EMPTY'
        : (elMeta ? String(elMeta.z) : '') +
          '|' +
          (showArchive ? 'archive' : 'front') +
          '|' +
          curOrchViz +
          '|' +
          (modelEntry
            ? modelEntry.parsed.cleanName +
              '|' +
              (modelEntry.parsed.effort || '') +
              '|' +
              (modelEntry.isActive ? '1' : '0') +
              '|' +
              orchSig
            : 'locked');
      if (inspKey === lastInspectedKey) return;
      lastInspectedKey = inspKey;

      while (inspectorEl.firstChild) inspectorEl.removeChild(inspectorEl.firstChild);

      if (!target) {
        inspectorEl.removeAttribute('data-ag-pt-cat');
        inspectorEl.removeAttribute('data-ag-pt-face');
        inspectorEl.removeAttribute('data-ag-pt-has-bond');
        inspectorEl.removeAttribute('data-ag-pt-has-flip');
        var emptyEl = createEl('div', 'ag-pt-insp-empty', t.noElementSelected);
        inspectorEl.appendChild(emptyEl);
        return;
      }

      inspectorEl.setAttribute('data-ag-pt-cat', elMeta ? elMeta.cat : 'other');
      inspectorEl.setAttribute('data-ag-pt-face', showArchive ? 'archive' : 'front');
      if (elMeta) {
        inspectorEl.setAttribute('data-ag-pt-has-flip', '1');
      } else {
        inspectorEl.removeAttribute('data-ag-pt-has-flip');
      }

      var hasBondDiagram = Boolean(
        !showArchive && modelEntry && modelEntry.parsed.isOrchestrator && orchTerms && orchTerms.length >= 2 && curOrchViz === 'bond'
      );
      if (hasBondDiagram) {
        inspectorEl.setAttribute('data-ag-pt-has-bond', '1');
      } else {
        inspectorEl.removeAttribute('data-ag-pt-has-bond');
      }

      var spectrumInfo = null;
      if (elMeta) {
        spectrumInfo = buildEmissionSpectrumBar(elMeta);
        inspectorEl.style.setProperty('--ag-pt-spectrum-grad', spectrumInfo.gradient);
        inspectorEl.style.setProperty('--ag-pt-emit-color', spectrumInfo.primaryColor);
      } else {
        inspectorEl.style.removeProperty('--ag-pt-spectrum-grad');
        inspectorEl.style.removeProperty('--ag-pt-emit-color');
      }

      if (modelEntry && modelEntry.parsed.isOrchestrator) {
        inspectorEl.appendChild(
          buildOrchestratorWatermark(orchTerms, curOrchViz, lang, function () {
            state.orchViz = state.orchViz === 'formula' ? 'bond' : 'formula';
            writeStorage(STORAGE_ORCH_VIZ_KEY, state.orchViz);
            renderInspector(target);
          })
        );
        if (
          !cachedSecObj.raw &&
          !modelEntry.offloadSecondaryRaw &&
          !extractOffloadModelsFromText(modelEntry.offloadDesc || modelEntry.parsed.raw)
        ) {
          probeOrchestratorOffloadTooltip(
            modelEntry,
            state,
            function () {
              if (currentInspectedTarget === target) {
                renderInspector(target);
              }
            },
            popoverEl._agPtProbeTimers
          );
        }
      } else if (elMeta) {
        var effLvl = modelEntry && modelEntry.parsed.effort ? getEffortLevel(modelEntry.parsed.effort) : 0;
        var atomWm = createEl('div', 'ag-pt-insp-watermark ag-pt-insp-watermark--atom' + (modelEntry ? ' is-unlocked' : ''));
        atomWm.setAttribute('aria-hidden', 'true');
        if (effLvl > 0) {
          atomWm.setAttribute('data-ag-pt-energy', String(effLvl));
        }
        atomWm.appendChild(buildAtomStructureSvg(elMeta, effLvl));
        inspectorEl.appendChild(atomWm);
      } else {
        var textWm = createEl(
          'div',
          'ag-pt-insp-watermark ag-pt-insp-watermark--text' + (modelEntry ? ' is-unlocked' : ''),
          getNonElementWatermarkText(modelEntry)
        );
        textWm.setAttribute('aria-hidden', 'true');
        inspectorEl.appendChild(textWm);
      }

      if (elMeta) {
        var flipBtn = createEl(
          'button',
          'ag-pt-insp-flip-btn' + (showArchive ? ' is-active' : ''),
          showArchive ? t.archiveBack : t.archiveOpen
        );
        flipBtn.type = 'button';
        flipBtn.setAttribute('data-ag-pt-action', 'toggle-archive');
        flipBtn.setAttribute('title', t.archiveTitle);
        flipBtn.addEventListener('mousedown', function (mev) {
          mev.preventDefault();
          mev.stopPropagation();
        });
        flipBtn.addEventListener('click', function (cev) {
          cev.preventDefault();
          cev.stopPropagation();
          toggleInspectorFace();
        });
        inspectorEl.appendChild(flipBtn);
      }

      // Left Column: Status Badge above Element Specimen Card
      var chronicle = elMeta ? getElementChronicle(elMeta.z, lang) : null;
      var isRetired = Boolean(!modelEntry && chronicle && chronicle.status === 'retired');
      var isRestricted = Boolean(!modelEntry && chronicle && chronicle.status === 'restricted');
      var isEponym = Boolean(elMeta && elMeta.z === MENDELEEV_EPONYM_Z);
      var seenRec = elMeta && dexState && dexState.seen ? dexState.seen[String(elMeta.z)] : null;

      var leftCol = createEl('div', 'ag-pt-insp-left');
      if (modelEntry) {
        if (modelEntry.isActive) {
          leftCol.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--active ag-pt-badge--status', t.badgeActive));
        } else {
          leftCol.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--unlocked ag-pt-badge--status', t.badgeUnlocked));
        }
      } else if (isRetired) {
        var retBadge = createEl('span', 'ag-pt-badge ag-pt-badge--retired ag-pt-badge--status', t.badgeRetired);
        retBadge.setAttribute('data-ag-pt-status', 'retired');
        leftCol.appendChild(retBadge);
      } else if (isRestricted) {
        var resBadge = createEl('span', 'ag-pt-badge ag-pt-badge--restricted ag-pt-badge--status', t.badgeRestricted);
        resBadge.setAttribute('data-ag-pt-status', 'restricted');
        leftCol.appendChild(resBadge);
      } else if (elMeta) {
        leftCol.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--locked ag-pt-badge--status', t.badgeLocked));
      }

      var specimen = createEl('div', 'ag-pt-insp-specimen');
      if (elMeta) {
        specimen.setAttribute('data-ag-pt-cat', elMeta.cat);
        if (modelEntry) specimen.classList.add('is-unlocked');
        if (isRetired) specimen.classList.add('is-retired');
        if (isRestricted) specimen.classList.add('is-restricted');
        if (isEponym) specimen.classList.add('is-eponym');
        specimen.appendChild(createEl('span', 'ag-pt-insp-z', elMeta.z));
        specimen.appendChild(createEl('span', 'ag-pt-insp-sym', elMeta.sym));
        specimen.appendChild(createEl('span', 'ag-pt-insp-name', lang === 'zh' ? elMeta.zh : elMeta.en));
        specimen.appendChild(createEl('span', 'ag-pt-insp-mass', formatAtomicMass(elMeta.mass)));
      } else {
        specimen.setAttribute('data-ag-pt-cat', 'other');
        specimen.classList.add('is-unlocked');
        var iconClone = cloneBrandIcon(
          modelEntry && modelEntry.brandSvg,
          modelEntry && modelEntry.parsed.family
        );
        if (iconClone) specimen.appendChild(iconClone);
        specimen.appendChild(
          createEl(
            'span',
            'ag-pt-insp-name',
            modelEntry ? modelEntry.parsed.family.toUpperCase() : 'AI'
          )
        );
      }
      leftCol.appendChild(specimen);

      // Right Metadata Column (Front Model View OR Back Physics Archive View)
      var infoCol = createEl('div', 'ag-pt-insp-info');

      if (showArchive && elMeta) {
        var arch = getElementArchiveMeta(elMeta.z, lang);
        var archWrap = createEl('div', 'ag-pt-insp-archive');

        var cfgRow = createEl('div', 'ag-pt-archive-row ag-pt-archive-row--config');
        cfgRow.appendChild(createEl('span', 'ag-pt-archive-lbl', t.archiveConfig));
        cfgRow.appendChild(createEl('span', 'ag-pt-archive-config', arch.config));
        archWrap.appendChild(cfgRow);

        var statsRow = createEl('div', 'ag-pt-archive-stats');
        var statItems = [
          { k: t.archiveEn, v: arch.electronegativity },
          { k: t.archivePhase, v: arch.phase },
          { k: t.archiveYear, v: arch.year }
        ];
        for (var sti = 0; sti < statItems.length; sti++) {
          var statChip = createEl('span', 'ag-pt-archive-stat');
          statChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', statItems[sti].k));
          statChip.appendChild(createEl('b', 'ag-pt-archive-stat-v', statItems[sti].v));
          statsRow.appendChild(statChip);
        }
        if (chronicle && chronicle.status === 'retired') {
          var retChip = createEl('span', 'ag-pt-archive-stat ag-pt-archive-dex ag-pt-archive-dex--retired');
          retChip.setAttribute('data-ag-pt-first-seen', chronicle.released);
          retChip.setAttribute('data-ag-pt-retired', chronicle.retired);
          retChip.setAttribute('title', t.chronicleRetiredTitle(chronicle));
          retChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', t.chronicleSpanLabel));
          retChip.appendChild(
            createEl('b', 'ag-pt-archive-dex-v', formatShortChronicleSpan(chronicle.released, chronicle.retired))
          );
          statsRow.appendChild(retChip);
        } else if (isRestricted && chronicle) {
          var resChip = createEl('span', 'ag-pt-archive-stat ag-pt-archive-dex ag-pt-archive-dex--restricted');
          resChip.setAttribute('data-ag-pt-first-seen', chronicle.released);
          resChip.setAttribute('data-ag-pt-restricted', '1');
          resChip.setAttribute('title', t.chronicleRestrictedTitle(chronicle));
          resChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', t.chronicleRestrictedLabel));
          resChip.appendChild(createEl('b', 'ag-pt-archive-dex-v', formatShortDexDate(chronicle.released)));
          statsRow.appendChild(resChip);
        } else if (chronicle && chronicle.released) {
          var shipChip = createEl('span', 'ag-pt-archive-stat ag-pt-archive-dex ag-pt-archive-dex--chronicle');
          shipChip.setAttribute('data-ag-pt-first-seen', chronicle.released);
          shipChip.setAttribute('title', t.chronicleShipTitle(chronicle, seenRec ? seenRec.firstSeen : ''));
          shipChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', t.chronicleShipLabel));
          shipChip.appendChild(createEl('b', 'ag-pt-archive-dex-v', formatShortDexDate(chronicle.released)));
          statsRow.appendChild(shipChip);
        } else if (seenRec && seenRec.firstSeen) {
          var dexChip = createEl('span', 'ag-pt-archive-stat ag-pt-archive-dex');
          dexChip.setAttribute('data-ag-pt-first-seen', seenRec.firstSeen);
          dexChip.setAttribute('title', t.dexFirstSeenTitle(seenRec.firstSeen));
          dexChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', t.dexArchiveLabel));
          dexChip.appendChild(createEl('b', 'ag-pt-archive-dex-v', formatShortDexDate(seenRec.firstSeen)));
          statsRow.appendChild(dexChip);
        } else if (isEponym) {
          var epChip = createEl('span', 'ag-pt-archive-stat ag-pt-archive-dex ag-pt-archive-dex--eponym');
          epChip.setAttribute('data-ag-pt-eponym', 'mendeleev');
          epChip.setAttribute('title', t.mendeleevNote);
          epChip.appendChild(createEl('b', 'ag-pt-archive-stat-k', t.mendeleevArchiveLabel));
          epChip.appendChild(createEl('b', 'ag-pt-archive-dex-v', t.mendeleevArchiveVal));
          statsRow.appendChild(epChip);
        }
        archWrap.appendChild(statsRow);

        var archiveNoteText = arch.note;
        if (chronicle && (chronicle.status === 'retired' || isRestricted)) {
          archiveNoteText = chronicle.summary;
        } else if (chronicle && chronicle.released) {
          archiveNoteText = chronicle.released + (lang === 'zh' ? ' 发布 · ' : ' · ') + arch.note;
        }
        var noteLine = createEl('div', 'ag-pt-archive-note', archiveNoteText);
        noteLine.setAttribute('title', chronicle ? chronicle.model + ' · ' + (chronicle.detail || chronicle.summary) : archiveNoteText);
        archWrap.appendChild(noteLine);

        infoCol.appendChild(archWrap);
      } else {
        var topRow = createEl('div', 'ag-pt-insp-top');

        if (modelEntry) {
          var brandWrap = createEl('span', 'ag-pt-insp-brand');
          var cloned = cloneBrandIcon(modelEntry.brandSvg, modelEntry.parsed.family);
          if (cloned) brandWrap.appendChild(cloned);
          topRow.appendChild(brandWrap);
          topRow.appendChild(createEl('span', 'ag-pt-insp-model', modelEntry.parsed.cleanName));

          if (
            modelEntry.parsed.effort &&
            modelEntry.parsed.cleanName.indexOf('· ' + modelEntry.parsed.effort) === -1
          ) {
            topRow.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--effort', modelEntry.parsed.effort));
          }
          if (modelEntry.parsed.isNew) {
            topRow.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--new', t.badgeNew));
          }
          if (isEponym) {
            var unlockedEpBadge = createEl('span', 'ag-pt-badge ag-pt-badge--eponym', t.badgeMendeleev);
            unlockedEpBadge.setAttribute('data-ag-pt-eponym-badge', 'mendeleev');
            topRow.appendChild(unlockedEpBadge);
          }
        } else if (isRetired && chronicle) {
          topRow.appendChild(createEl('span', 'ag-pt-insp-model', chronicle.model));
          var spanBadge = createEl(
            'span',
            'ag-pt-badge ag-pt-badge--chronicle',
            formatCompactChronicleRange(chronicle.released, chronicle.retired)
          );
          spanBadge.setAttribute('data-ag-pt-chronicle-badge', 'retired');
          spanBadge.setAttribute('title', t.chronicleRetiredTitle(chronicle));
          topRow.appendChild(spanBadge);
        } else if (isRestricted && chronicle) {
          topRow.appendChild(createEl('span', 'ag-pt-insp-model', chronicle.model));
          var resMonthBadge = createEl(
            'span',
            'ag-pt-badge ag-pt-badge--chronicle',
            formatCompactChronicleMonth(chronicle.released)
          );
          resMonthBadge.setAttribute('data-ag-pt-chronicle-badge', 'restricted');
          resMonthBadge.setAttribute('title', t.chronicleRestrictedTitle(chronicle));
          topRow.appendChild(resMonthBadge);
        } else if (elMeta) {
          topRow.appendChild(
            createEl('span', 'ag-pt-insp-model', lang === 'zh' ? elMeta.zh + ' (' + elMeta.en + ')' : elMeta.en)
          );
          if (isEponym) {
            var epBadge = createEl('span', 'ag-pt-badge ag-pt-badge--eponym', t.badgeMendeleev);
            epBadge.setAttribute('data-ag-pt-eponym-badge', 'mendeleev');
            topRow.appendChild(epBadge);
          }
        }

        var subLine = createEl('div', 'ag-pt-insp-sub');
        if (elMeta) {
          var catInfo = CATEGORY_META[elMeta.cat] || { zh: elMeta.cat, en: elMeta.cat };
          var ruName = getElementRuName(elMeta.z);
          if (ruName) {
            var ruSpan = createEl('span', 'ag-pt-insp-ru', ruName);
            ruSpan.setAttribute('aria-hidden', 'true');
            subLine.appendChild(ruSpan);
          }
          subLine.appendChild(
            createEl('span', 'ag-pt-insp-sub-txt', t.elementSub(elMeta, lang === 'zh' ? catInfo.zh : catInfo.en))
          );
        } else {
          subLine.textContent = t.hintNonElement;
        }

        var hintLine = createEl('div', 'ag-pt-insp-hint');
        var zh = lang === 'zh';
        if (modelEntry) {
          var rightActionText = modelEntry.parsed.isOrchestrator
            ? zh
              ? '切换编排模型'
              : 'Orchestrator'
            : modelEntry.isActive
              ? zh
                ? '调整思考深度'
                : 'Change effort'
              : zh
                ? '选择思考深度'
                : 'Effort';
          if (modelEntry.isActive && modelEntry.hasSubmenu) {
            appendKbdHint(hintLine, [
              { dot: true },
              zh ? '当前使用' : 'Active',
              { sep: true },
              { kbd: zh ? '右键' : 'Right' },
              rightActionText
            ]);
          } else if (modelEntry.hasSubmenu) {
            appendKbdHint(hintLine, [
              { kbd: zh ? '左键' : 'Left' },
              zh ? '切换模型' : 'Select',
              { sep: true },
              { kbd: zh ? '右键' : 'Right' },
              rightActionText
            ]);
          } else if (modelEntry.isActive) {
            appendKbdHint(hintLine, [{ dot: true }, t.hintActive]);
          } else {
            appendKbdHint(hintLine, [{ kbd: zh ? '左键' : 'Left' }, zh ? '切换为此模型' : 'Select model']);
          }
          if (chronicle && chronicle.released && !modelEntry.parsed.isOrchestrator) {
            hintLine.appendChild(createEl('span', 'ag-pt-hint-sep', '·'));
            var chDateEl = createEl('span', 'ag-pt-hint-chronicle', chronicle.released);
            chDateEl.setAttribute('data-ag-pt-chronicle-date', chronicle.released);
            chDateEl.setAttribute('title', t.chronicleShipTitle(chronicle, seenRec ? seenRec.firstSeen : ''));
            hintLine.appendChild(chDateEl);
          }
        } else if (isRetired && chronicle) {
          hintLine.classList.add('is-chronicle');
          hintLine.setAttribute('data-ag-pt-chronicle', 'retired');
          hintLine.setAttribute('title', t.chronicleRetiredTitle(chronicle));
          hintLine.textContent = t.chronicleRetiredHint(chronicle);
        } else if (isRestricted && chronicle) {
          hintLine.classList.add('is-chronicle');
          hintLine.setAttribute('data-ag-pt-chronicle', 'restricted');
          hintLine.setAttribute('title', t.chronicleRestrictedTitle(chronicle));
          hintLine.textContent = t.chronicleRestrictedHint(chronicle);
        } else if (isEponym) {
          hintLine.classList.add('is-eponym');
          hintLine.setAttribute('data-ag-pt-eponym-note', 'mendeleev');
          hintLine.setAttribute('title', t.mendeleevNote);
          hintLine.textContent = t.mendeleevNote;
        } else {
          hintLine.classList.add('is-muted');
          hintLine.textContent = t.hintLocked;
        }

        infoCol.appendChild(topRow);
        infoCol.appendChild(subLine);
        infoCol.appendChild(hintLine);
      }

      if (spectrumInfo) {
        inspectorEl.appendChild(spectrumInfo.el);
      }
      inspectorEl.appendChild(leftCol);
      inspectorEl.appendChild(infoCol);
    }

    var defaultTarget = null;
    if (activeEntry) {
      defaultTarget = { elMeta: activeEntry.parsed.element, modelEntry: activeEntry };
    } else if (firstUnlockedElEntry) {
      defaultTarget = { elMeta: firstUnlockedElEntry.parsed.element, modelEntry: firstUnlockedElEntry };
    } else if (dockModels[0]) {
      defaultTarget = { elMeta: dockModels[0].parsed.element, modelEntry: dockModels[0] };
    }
    renderInspector(defaultTarget);
    if (
      state.pendingQuantumJump &&
      Date.now() - state.pendingQuantumJump.ts < 650 &&
      defaultTarget &&
      defaultTarget.elMeta
    ) {
      var pq = state.pendingQuantumJump;
      state.pendingQuantumJump = null;
      triggerInspectorQuantumJump(defaultTarget.elMeta, pq.level);
    }

    // Render Periodic Table Tiles (initially only up to compactMaxRow in 1-18 mode)
    var compactMaxRow = computeEffectiveMaxRow('compact', elementMap);
    var initialMaxRow = computeEffectiveMaxRow(scaleMode, elementMap);
    var fullGridMounted = initialMaxRow >= 10;
    gridEl.setAttribute('data-ag-pt-max-row', String(initialMaxRow));
    if (fullGridMounted) {
      ensureFullAxes();
    }

    var useInitialFrag = typeof doc.createDocumentFragment === 'function';
    var initialTarget = useInitialFrag ? doc.createDocumentFragment() : gridEl;
    if (initialMaxRow >= 9) {
      appendFBlockMarkers(initialTarget, t, compactMaxRow < 9);
    }

    for (var eIdx = 0; eIdx < ELEMENTS.length; eIdx++) {
      var elem = ELEMENTS[eIdx];
      if (elem.row > initialMaxRow) continue;
      var builtCell = buildCellElement(
        elem,
        elementMap[elem.z] || null,
        orchestratorByZ[elem.z] || null,
        lang,
        elem.row > compactMaxRow
      );
      if (newlyDiscoveredMap[elem.z]) {
        builtCell.classList.add('ag-pt-cell--newly-synthesized');
        builtCell.setAttribute('data-ag-pt-newly-synthesized', '1');
      }
      initialTarget.appendChild(builtCell);
    }
    if (useInitialFrag) {
      gridEl.appendChild(initialTarget);
    }

    // Event delegation on gridEl (zero per-tile closures)
    function resolveCellFromEvent(ev) {
      if (!ev || !ev.target) return null;
      var rawTarget = ev.target;
      var el = rawTarget.nodeType === 1 ? rawTarget : rawTarget.parentElement;
      var cell = el && el.closest ? el.closest('.ag-pt-cell') : null;
      if (!cell || !gridEl.contains(cell)) return null;
      var zNum = parseInt(cell.getAttribute('data-ag-pt-z'), 10);
      var elem = ELEMENTS_BY_Z[zNum] || null;
      if (!elem) return null;
      return {
        cell: cell,
        elem: elem,
        entry: elementMap[zNum] || null
      };
    }

    function handleTileInspect(ev) {
      if (state.effortMenuOpen) return;
      var info = resolveCellFromEvent(ev);
      if (!info) return;
      renderInspector({ elMeta: info.elem, modelEntry: info.entry });
    }

    gridEl.addEventListener('mouseover', handleTileInspect);
    gridEl.addEventListener('mouseenter', handleTileInspect, true);
    gridEl.addEventListener('focusin', handleTileInspect);
    gridEl.addEventListener('focus', handleTileInspect, true);
    gridEl.addEventListener('click', function (ev) {
      var info = resolveCellFromEvent(ev);
      if (!info || !info.entry) return;
      ev.preventDefault();
      ev.stopPropagation();
      closeEffortContextMenu(state);
      recordModelUsage(info.entry, state);
      if (typeof state.onQuantumJump === 'function') {
        state.onQuantumJump(info.elem, getEffortLevel(info.entry.parsed.effort || ''));
      }
      activateNativeRow(info.entry.el, info.cell, popoverEl, false);
    });
    gridEl.addEventListener('contextmenu', function (ev) {
      var info = resolveCellFromEvent(ev);
      if (!info || !info.entry) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      renderInspector({ elMeta: info.elem, modelEntry: info.entry });
      openEffortContextMenu(ev, info.entry, info.cell, popoverEl, rootEl, lang, state);
    });

    tableRow.appendChild(periodAxisEl);
    tableRow.appendChild(gridEl);
    tableFrame.appendChild(groupAxisEl);
    tableFrame.appendChild(tableRow);

    // Elemental Dex New-Element Discovery Banner (#8)
    if (activeDiscoveries.length > 0) {
      var dexBanner = createEl('div', 'ag-pt-dex-banner');
      dexBanner.setAttribute('data-ag-pt-role', 'dex-banner');
      var firstNew = activeDiscoveries[0];
      var bannerSummary =
        t.dexBannerPrefix +
        firstNew.z +
        ' ' +
        firstNew.sym +
        ' · ' +
        (lang === 'zh' ? firstNew.zh + ' (' + firstNew.en + ')' : firstNew.en) +
        (activeDiscoveries.length > 1 ? t.dexBannerMore(activeDiscoveries.length) : '');
      var bannerBtn = createEl('button', 'ag-pt-dex-banner-main', bannerSummary);
      bannerBtn.type = 'button';
      bannerBtn.setAttribute('data-ag-pt-action', 'inspect-discovery');
      bannerBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (firstNew.row > 3 && state.scaleMode !== 'full') {
          switchScale('full');
        }
        renderInspector({ elMeta: firstNew, modelEntry: elementMap[firstNew.z] || null });
      });

      var bannerClose = createEl('button', 'ag-pt-dex-banner-close', '×');
      bannerClose.type = 'button';
      bannerClose.setAttribute('data-ag-pt-action', 'dismiss-discovery');
      bannerClose.setAttribute('title', t.dexDismissTitle);
      bannerClose.setAttribute('aria-label', t.dexDismissTitle);
      bannerClose.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        state.recentDiscoveries = [];
        if (dexBanner.parentNode) dexBanner.parentNode.removeChild(dexBanner);
        clampPopoverToViewport(clampTargetEl, { deferVertical: Boolean(popperEl) });
      });

      dexBanner.appendChild(bannerBtn);
      dexBanner.appendChild(bannerClose);
      bodyEl.appendChild(dexBanner);
    }

    bodyEl.appendChild(tableFrame);

    // Local Usage Heatmap Composition Bar (#7 pure localStorage, hidden when heatmap is OFF)
    var heatPanelEl = createEl('div', 'ag-pt-heat-panel');
    heatPanelEl.setAttribute('data-ag-pt-role', 'heat-panel');
    heatPanelEl.hidden = !heatmapMode;
    bodyEl.appendChild(heatPanelEl);

    // 3. Orchestrator & Other Models Dock + Custom 1-Click Recipes Bar
    var recipes = loadEffectiveRecipes(elementMap, dockModels);
    var dockEl = createEl('div', 'ag-pt-dock' + (dockModels.length === 0 ? ' ag-pt-dock--recipes-only' : ''));
    var dockHead = createEl('div', 'ag-pt-dock-head');
    dockHead.appendChild(
      createEl('div', 'ag-pt-dock-label', dockModels.length > 0 ? t.dockTitle : lang === 'zh' ? '快捷配方' : 'Recipes')
    );

    var recipeBarEl = createEl('div', 'ag-pt-recipe-bar');
    recipeBarEl.setAttribute('data-ag-pt-role', 'recipe-bar');

    function renderRecipeBar() {
      while (recipeBarEl.firstChild) recipeBarEl.removeChild(recipeBarEl.firstChild);

      if (recipes.length === 0) {
        var restoreBtn = createEl('button', 'ag-pt-recipe-restore', t.recipeRestore);
        restoreBtn.type = 'button';
        restoreBtn.setAttribute('data-ag-pt-action', 'restore-recipes');
        restoreBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          removeStorage(STORAGE_RECIPES_KEY);
          recipes = loadEffectiveRecipes(elementMap, dockModels);
          renderRecipeBar();
        });
        recipeBarEl.appendChild(restoreBtn);
        return;
      }

      for (var ri = 0; ri < recipes.length; ri++) {
        (function (rec) {
          var resolved = resolveRecipeEntry(rec, elementMap, dockModels);
          var activeMatch = isRecipeActive(rec, resolved);
          var pillEl = createEl(
            'div',
            'ag-pt-recipe-pill' +
              (activeMatch ? ' is-active' : '') +
              (!resolved ? ' is-unavailable' : '')
          );
          pillEl.setAttribute('data-ag-pt-recipe-id', rec.id);
          if (rec.kind === 'element' && ELEMENTS_BY_Z[rec.z]) {
            pillEl.setAttribute('data-ag-pt-cat', ELEMENTS_BY_Z[rec.z].cat);
          }

          var trigBtn = createEl('button', 'ag-pt-recipe-trigger');
          trigBtn.type = 'button';
          trigBtn.setAttribute('data-ag-pt-action', 'run-recipe');
          trigBtn.setAttribute('title', formatRecipeTooltip(rec, resolved, lang));
          if (!resolved) trigBtn.disabled = true;

          var ico = createEl('span', 'ag-pt-recipe-icon', rec.icon);
          ico.setAttribute('aria-hidden', 'true');
          trigBtn.appendChild(ico);
          trigBtn.appendChild(createEl('span', 'ag-pt-recipe-text', formatRecipeChipText(rec, resolved, lang)));

          var delBtn = createEl('button', 'ag-pt-recipe-del', '×');
          delBtn.type = 'button';
          delBtn.setAttribute('data-ag-pt-action', 'remove-recipe');
          delBtn.setAttribute('title', t.recipeUnpinTitle);
          delBtn.setAttribute('aria-label', t.recipeUnpinTitle);

          var previewRecipe = function () {
            if (state.effortMenuOpen || !resolved) return;
            renderInspector({
              elMeta: (rec.kind === 'element' && ELEMENTS_BY_Z[rec.z]) || resolved.parsed.element,
              modelEntry: resolved
            });
          };
          trigBtn.addEventListener('mouseenter', previewRecipe);
          trigBtn.addEventListener('focus', previewRecipe);
          trigBtn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (!resolved) return;
            clearKbState();
            executeDirectSwitch({
              modelEntry: resolved,
              effortKey: rec.effortKey || '',
              orchSubModel: rec.orchSubModel || '',
              orchSubZ: rec.orchSubZ || 0,
              anchorEl: pillEl,
              popoverEl: popoverEl,
              lang: lang,
              state: state
            });
          });

          var doRemove = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            var nextList = [];
            for (var k = 0; k < recipes.length; k++) {
              if (recipes[k] && recipes[k].id !== rec.id) nextList.push(recipes[k]);
            }
            recipes = saveRecipesToStorage(nextList);
            renderRecipeBar();
          };
          delBtn.addEventListener('mousedown', function (mev) {
            mev.preventDefault();
            mev.stopPropagation();
          });
          delBtn.addEventListener('click', doRemove);
          pillEl.addEventListener('contextmenu', doRemove);

          pillEl.appendChild(trigBtn);
          pillEl.appendChild(delBtn);
          recipeBarEl.appendChild(pillEl);
        })(recipes[ri]);
      }
    }

    state.isRecipePinned = function (candidate) {
      var clean = sanitizeRecipe(candidate);
      if (!clean) return false;
      for (var i = 0; i < recipes.length; i++) {
        if (recipes[i] && recipes[i].id === clean.id) return true;
      }
      return false;
    };
    state.onTogglePinRecipe = function (candidate) {
      var res = togglePinRecipe(recipes, candidate);
      recipes = res.list;
      renderRecipeBar();
      return res;
    };

    renderRecipeBar();
    dockHead.appendChild(recipeBarEl);
    dockEl.appendChild(dockHead);

    if (dockModels.length > 0) {
      var dockRow = createEl('div', 'ag-pt-dock-list');
      for (var dIdx = 0; dIdx < dockModels.length; dIdx++) {
        var dEntry = dockModels[dIdx];
        var chip = createEl('button', 'ag-pt-dock-chip');
        chip.type = 'button';
        chip.setAttribute('data-ag-pt-dock-idx', String(dIdx));
        chip.setAttribute('data-ag-pt-family', dEntry.parsed.family || 'other');
        if (dEntry.isActive) chip.classList.add('is-active');
        if (dEntry.parsed.isOrchestrator) chip.classList.add('is-orchestrator');
        if (dEntry.isDisabled) chip.disabled = true;

        var chipIcon = cloneBrandIcon(dEntry.brandSvg, dEntry.parsed.family);
        if (chipIcon) chip.appendChild(chipIcon);

        if (dEntry.parsed.element) {
          var elemTag = createEl('span', 'ag-pt-dock-elem-tag', dEntry.parsed.element.sym);
          elemTag.setAttribute('data-ag-pt-cat', dEntry.parsed.element.cat);
          chip.appendChild(elemTag);
        }

        chip.appendChild(createEl('span', 'ag-pt-dock-name', dEntry.parsed.cleanName));

        if (
          dEntry.parsed.effort &&
          dEntry.parsed.cleanName.indexOf('· ' + dEntry.parsed.effort) === -1
        ) {
          chip.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--effort', dEntry.parsed.effort));
        }
        if (dEntry.parsed.isNew) {
          chip.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--new', t.badgeNew));
        }
        if (dEntry.isActive) {
          chip.appendChild(createEl('span', 'ag-pt-dock-status', '✓'));
        } else if (dEntry.hasSubmenu) {
          chip.appendChild(createEl('span', 'ag-pt-dock-status ag-pt-dock-status--menu', '⋯'));
        }

        (function (boundDockEntry, boundChip) {
          var showDockHover = function () {
            if (state.effortMenuOpen) return;
            renderInspector({
              elMeta: boundDockEntry.parsed.element,
              modelEntry: boundDockEntry
            });
          };
          boundChip.addEventListener('mouseenter', showDockHover);
          boundChip.addEventListener('focus', showDockHover);
          boundChip.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            closeEffortContextMenu(state);
            recordModelUsage(boundDockEntry, state);
            activateNativeRow(boundDockEntry.el, boundChip, popoverEl, false);
          });
          boundChip.addEventListener('contextmenu', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            renderInspector({
              elMeta: boundDockEntry.parsed.element,
              modelEntry: boundDockEntry
            });
            openEffortContextMenu(ev, boundDockEntry, boundChip, popoverEl, rootEl, lang, state);
          });
        })(dEntry, chip);

        dockRow.appendChild(chip);
      }
      dockEl.appendChild(dockRow);
    }
    bodyEl.appendChild(dockEl);

    // 4. Keyboard Summon HUD Overlay & Arrow-Key Grid Roaming (Feature #5)
    var kbHudEl = createEl('div', 'ag-pt-kb-hud');
    kbHudEl.setAttribute('data-ag-pt-role', 'kb-hud');
    kbHudEl.setAttribute('aria-live', 'polite');
    kbHudEl.hidden = true;
    tableFrame.appendChild(kbHudEl);

    var kbBuffer = '';
    var kbCursorZ = 0;
    var kbLastMatch = null;
    var kbFocusedNode = null;

    if (popoverEl._agPtKbTimer) {
      clearTimeout(popoverEl._agPtKbTimer);
      popoverEl._agPtKbTimer = null;
    }

    function setKbFocusNode(node) {
      if (kbFocusedNode && kbFocusedNode !== node && kbFocusedNode.classList) {
        kbFocusedNode.classList.remove('ag-pt-cell--kb-focus');
      }
      kbFocusedNode = node || null;
      if (kbFocusedNode && kbFocusedNode.classList) {
        kbFocusedNode.classList.add('ag-pt-cell--kb-focus');
      }
    }

    function clearKbState() {
      if (popoverEl._agPtKbTimer) {
        clearTimeout(popoverEl._agPtKbTimer);
        popoverEl._agPtKbTimer = null;
      }
      kbBuffer = '';
      kbCursorZ = 0;
      kbLastMatch = null;
      setKbFocusNode(null);
      kbHudEl.hidden = true;
      kbHudEl.removeAttribute('data-ag-pt-kb-state');
      while (kbHudEl.firstChild) kbHudEl.removeChild(kbHudEl.firstChild);
    }

    function refreshKbHud() {
      if (!kbBuffer) {
        kbHudEl.hidden = true;
        kbHudEl.removeAttribute('data-ag-pt-kb-state');
        return;
      }
      while (kbHudEl.firstChild) kbHudEl.removeChild(kbHudEl.firstChild);
      kbHudEl.hidden = false;

      var cmdEl = createEl('span', 'ag-pt-kb-query', '› ' + kbBuffer);
      kbHudEl.appendChild(cmdEl);

      var sep = createEl('span', 'ag-pt-kb-arrow', '→');
      kbHudEl.appendChild(sep);

      var match = parseKeyboardSummonQuery(kbBuffer, elementMap, dockModels);
      kbLastMatch = match;

      if (match) {
        var effDisp = match.effortKey ? formatEffortMenuLabel(match.effortKey, lang) : '';
        var targetLabel = '';
        if (match.modelEntry) {
          targetLabel = match.modelEntry.parsed.cleanName;
          if (effDisp) targetLabel += ' · ' + effDisp;
          kbHudEl.setAttribute('data-ag-pt-kb-state', 'ready');
          kbHudEl.appendChild(createEl('span', 'ag-pt-kb-target', targetLabel));
          kbHudEl.appendChild(createEl('kbd', 'ag-pt-kbd', t.kbEnter));
        } else if (match.elMeta) {
          targetLabel =
            match.elMeta.z +
            ' ' +
            match.elMeta.sym +
            ' ' +
            (lang === 'zh' ? match.elMeta.zh : match.elMeta.en) +
            ' · ' +
            t.kbLocked;
          kbHudEl.setAttribute('data-ag-pt-kb-state', 'locked');
          kbHudEl.appendChild(createEl('span', 'ag-pt-kb-target is-muted', targetLabel));
        }
        kbHudEl.appendChild(createEl('kbd', 'ag-pt-kbd', t.kbEsc));

        // Update inspector & highlight matched tile or dock chip live
        renderInspector({ elMeta: match.elMeta, modelEntry: match.modelEntry });
        var focusTarget = null;
        if (match.kind === 'element' && match.elMeta) {
          kbCursorZ = match.elMeta.z;
          focusTarget = gridEl.querySelector ? gridEl.querySelector('[data-ag-pt-z="' + match.elMeta.z + '"]') : null;
        } else if (match.modelEntry) {
          var dockIdx = dockModels.indexOf(match.modelEntry);
          if (dockIdx >= 0 && dockEl.querySelector) {
            focusTarget = dockEl.querySelector('[data-ag-pt-dock-idx="' + dockIdx + '"]');
          }
        }
        setKbFocusNode(focusTarget);
      } else {
        kbHudEl.setAttribute('data-ag-pt-kb-state', 'miss');
        kbHudEl.appendChild(createEl('span', 'ag-pt-kb-target is-muted', t.kbNoMatch));
        kbHudEl.appendChild(createEl('kbd', 'ag-pt-kbd', t.kbEsc));
        setKbFocusNode(null);
      }
    }

    function scheduleKbTimeout() {
      if (popoverEl._agPtKbTimer) clearTimeout(popoverEl._agPtKbTimer);
      popoverEl._agPtKbTimer = setTimeout(function () {
        popoverEl._agPtKbTimer = null;
        kbBuffer = '';
        kbLastMatch = null;
        kbHudEl.hidden = true;
        kbHudEl.removeAttribute('data-ag-pt-kb-state');
      }, 4500);
    }

    function handleKeyboardCommand(ke) {
      if (!ke) return false;
      var key = ke.key;

      if (key === 'Tab') {
        if (typeof state.onToggleInspectorFace === 'function') {
          ke.preventDefault();
          ke.stopPropagation();
          state.onToggleInspectorFace();
          return true;
        }
        return false;
      }

      if (key === 'Escape') {
        if (kbBuffer || kbCursorZ > 0) {
          ke.preventDefault();
          ke.stopPropagation();
          clearKbState();
          return true;
        }
        return false;
      }

      if (key === 'Backspace') {
        if (kbBuffer.length > 0) {
          ke.preventDefault();
          ke.stopPropagation();
          kbBuffer = kbBuffer.slice(0, -1);
          if (kbBuffer.length === 0) {
            clearKbState();
          } else {
            refreshKbHud();
            scheduleKbTimeout();
          }
          return true;
        }
        return false;
      }

      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
        ke.preventDefault();
        ke.stopPropagation();
        if (kbBuffer) {
          kbBuffer = '';
          kbLastMatch = null;
          kbHudEl.hidden = true;
          kbHudEl.removeAttribute('data-ag-pt-kb-state');
        }
        var curMaxRow = computeEffectiveMaxRow(state.scaleMode, elementMap);
        var startZ =
          kbCursorZ ||
          (currentInspectedTarget && currentInspectedTarget.elMeta && currentInspectedTarget.elMeta.z) ||
          (activeEntry && activeEntry.parsed && activeEntry.parsed.element && activeEntry.parsed.element.z) ||
          1;
        var nextElem = findNextElementInDirection(startZ, key, curMaxRow);
        if (nextElem) {
          kbCursorZ = nextElem.z;
          var nextCell = gridEl.querySelector ? gridEl.querySelector('[data-ag-pt-z="' + nextElem.z + '"]') : null;
          setKbFocusNode(nextCell);
          renderInspector({ elMeta: nextElem, modelEntry: elementMap[nextElem.z] || null });
        }
        return true;
      }

      if (key === 'Enter' || (key === ' ' && !kbBuffer && kbCursorZ > 0)) {
        if (kbBuffer) {
          ke.preventDefault();
          ke.stopPropagation();
          var chosen = kbLastMatch || parseKeyboardSummonQuery(kbBuffer, elementMap, dockModels);
          if (chosen && chosen.modelEntry) {
            var anchor = kbFocusedNode || chosen.modelEntry.el;
            clearKbState();
            executeDirectSwitch({
              modelEntry: chosen.modelEntry,
              effortKey: chosen.effortKey || '',
              anchorEl: anchor,
              popoverEl: popoverEl,
              lang: lang,
              state: state
            });
          } else {
            kbHudEl.setAttribute('data-ag-pt-kb-shake', '1');
            setTimeout(function () {
              kbHudEl.removeAttribute('data-ag-pt-kb-shake');
            }, 220);
          }
          return true;
        }
        if (kbCursorZ > 0 && elementMap[kbCursorZ]) {
          ke.preventDefault();
          ke.stopPropagation();
          var cursorEntry = elementMap[kbCursorZ];
          var cursorAnchor = kbFocusedNode || cursorEntry.el;
          clearKbState();
          executeDirectSwitch({
            modelEntry: cursorEntry,
            effortKey: '',
            anchorEl: cursorAnchor,
            popoverEl: popoverEl,
            lang: lang,
            state: state
          });
          return true;
        }
        return false;
      }

      if (typeof key === 'string' && key.length === 1) {
        var isAlpha = /^[a-zA-Z]$/.test(key);
        var isEffortDigit = /^[0-4]$/.test(key);
        if (isAlpha) {
          ke.preventDefault();
          ke.stopPropagation();
          if (kbBuffer.length < 12) {
            kbBuffer += key.toLowerCase();
          }
          refreshKbHud();
          scheduleKbTimeout();
          return true;
        }
        if (isEffortDigit && kbBuffer.length > 0) {
          ke.preventDefault();
          ke.stopPropagation();
          if (kbBuffer.length < 12) {
            kbBuffer += key;
          }
          refreshKbHud();
          scheduleKbTimeout();
          return true;
        }
        if (isEffortDigit && !kbBuffer && kbCursorZ > 0 && elementMap[kbCursorZ] && ELEMENTS_BY_Z[kbCursorZ]) {
          ke.preventDefault();
          ke.stopPropagation();
          kbBuffer = ELEMENTS_BY_Z[kbCursorZ].sym.toLowerCase() + key;
          refreshKbHud();
          scheduleKbTimeout();
          return true;
        }
      }

      return false;
    }

    state.onGlobalKeyCommand = handleKeyboardCommand;

    gridEl.addEventListener('pointerdown', function () {
      if (kbBuffer || kbCursorZ > 0) clearKbState();
    });

    rootEl.appendChild(bodyEl);

    // Wire Pure Local Heatmap Overlay + Composition Strip (#7)
    function refreshHeatmapVisuals(statsOverride) {
      var stats = statsOverride || readUsageStats();
      var heatInfo = computeHeatLevels(stats);
      var showHeat = Boolean(state.heatmapMode);

      if (gridEl.querySelectorAll) {
        var allCells = gridEl.querySelectorAll('.ag-pt-cell');
        for (var ci = 0; ci < allCells.length; ci++) {
          var cEl = allCells[ci];
          var zAttr = cEl.getAttribute('data-ag-pt-z');
          var tier = showHeat && zAttr ? heatInfo.levels['el:' + zAttr] || 0 : 0;
          if (tier > 0) {
            cEl.setAttribute('data-ag-pt-heat', String(tier));
          } else {
            cEl.removeAttribute('data-ag-pt-heat');
          }
          if (zAttr && newlyDiscoveredMap[parseInt(zAttr, 10)]) {
            cEl.classList.add('ag-pt-cell--newly-synthesized');
            cEl.setAttribute('data-ag-pt-newly-synthesized', '1');
          }
        }
      }

      if (dockEl.querySelectorAll) {
        var dockChips = dockEl.querySelectorAll('.ag-pt-dock-chip');
        for (var di = 0; di < dockChips.length; di++) {
          var chipEl = dockChips[di];
          var dIdxAttr = parseInt(chipEl.getAttribute('data-ag-pt-dock-idx'), 10);
          var dModel = dockModels[dIdxAttr];
          var dKey = dModel ? getUsageModelKey(dModel) : '';
          var dTier = showHeat && dKey ? heatInfo.levels[dKey] || 0 : 0;
          if (dTier > 0) {
            chipEl.setAttribute('data-ag-pt-heat', String(dTier));
          } else {
            chipEl.removeAttribute('data-ag-pt-heat');
          }
        }
      }

      heatPanelEl.hidden = !showHeat;
      if (!showHeat) return;

      while (heatPanelEl.firstChild) heatPanelEl.removeChild(heatPanelEl.firstChild);
      var comp = computeUsageComposition(stats, lang);
      if (comp.total === 0) {
        heatPanelEl.appendChild(createEl('span', 'ag-pt-heat-empty', t.heatmapEmpty));
        return;
      }

      var barEl = createEl('div', 'ag-pt-heat-bar');
      barEl.setAttribute('aria-hidden', 'true');
      var legendEl = createEl('div', 'ag-pt-heat-legend');

      for (var bi = 0; bi < comp.items.length; bi++) {
        var seg = comp.items[bi];
        var segEl = createEl('span', 'ag-pt-heat-seg');
        segEl.style.setProperty('width', seg.pct + '%');
        segEl.style.setProperty('background', seg.color);
        barEl.appendChild(segEl);

        var legItem = createEl('span', 'ag-pt-heat-item');
        var dot = createEl('i', 'ag-pt-heat-dot');
        dot.style.setProperty('background', seg.color);
        legItem.appendChild(dot);
        legItem.appendChild(createEl('b', 'ag-pt-heat-lbl', seg.label + ' ' + seg.pct + '%'));
        legendEl.appendChild(legItem);
      }

      var metaEl = createEl('div', 'ag-pt-heat-meta');
      metaEl.appendChild(createEl('span', 'ag-pt-heat-total', t.heatmapTotal(comp.total)));
      var resetBtn = createEl('button', 'ag-pt-heat-reset', t.heatmapReset);
      resetBtn.type = 'button';
      resetBtn.setAttribute('data-ag-pt-action', 'reset-usage');
      resetBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        resetUsageStats(state);
      });
      metaEl.appendChild(resetBtn);

      heatPanelEl.appendChild(barEl);
      heatPanelEl.appendChild(legendEl);
      heatPanelEl.appendChild(metaEl);
    }

    state.onUsageUpdated = function (nextStats) {
      refreshHeatmapVisuals(nextStats);
    };
    refreshHeatmapVisuals();

    // Wire Header Segmented Toggles (in-place DOM state updates, zero rebuild)
    var listAncestors = [];

    function switchView(nextMode) {
      closeEffortContextMenu(state);
      clearKbState();
      if (state.viewMode === nextMode) return;
      state.viewMode = nextMode;
      writeStorage(STORAGE_VIEW_KEY, nextMode);

      popoverEl.setAttribute('data-ag-pt-mode', nextMode);
      for (var a = 0; a < ancestors.length; a++) {
        ancestors[a].el.setAttribute('data-ag-pt-mode', nextMode);
      }
      for (var la = 0; la < listAncestors.length; la++) {
        listAncestors[la].setAttribute('data-ag-pt-mode', nextMode);
      }

      if (nextMode === 'list') {
        btnHeatmap.setAttribute('data-ag-pt-hidden', '1');
        btnSkin.setAttribute('data-ag-pt-hidden', '1');
        scaleGroup.setAttribute('data-ag-pt-hidden', '1');
        btnPeriodic.classList.remove('is-active');
        btnList.classList.add('is-active');
      } else {
        btnHeatmap.removeAttribute('data-ag-pt-hidden');
        btnSkin.removeAttribute('data-ag-pt-hidden');
        scaleGroup.removeAttribute('data-ag-pt-hidden');
        btnPeriodic.classList.add('is-active');
        btnList.classList.remove('is-active');
        if (state.scaleMode === 'full' && !fullGridMounted) {
          ensureFullAxes();
          appendExtendedTilesToGrid(gridEl, initialMaxRow, compactMaxRow, elementMap, orchestratorByZ, lang, t);
          fullGridMounted = true;
          refreshHeatmapVisuals();
        }
      }
      clampPopoverToViewport(clampTargetEl, { deferVertical: nextMode === 'periodic' && Boolean(popperEl) });
    }

    function switchScale(nextScale) {
      closeEffortContextMenu(state);
      if (state.scaleMode === nextScale) return;
      state.scaleMode = nextScale;
      writeStorage(STORAGE_SCALE_KEY, nextScale);

      if (nextScale === 'full' && !fullGridMounted) {
        ensureFullAxes();
        appendExtendedTilesToGrid(gridEl, initialMaxRow, compactMaxRow, elementMap, orchestratorByZ, lang, t);
        fullGridMounted = true;
        refreshHeatmapVisuals();
      }

      var nextMaxRow = computeEffectiveMaxRow(nextScale, elementMap);
      popoverEl.setAttribute('data-ag-pt-scale', nextScale);
      rootEl.setAttribute('data-ag-pt-scale', nextScale);
      gridEl.setAttribute('data-ag-pt-scale', nextScale);
      gridEl.setAttribute('data-ag-pt-max-row', String(nextMaxRow));

      if (nextScale === 'compact') {
        btnCompact.classList.add('is-active');
        btnFull.classList.remove('is-active');
      } else {
        btnCompact.classList.remove('is-active');
        btnFull.classList.add('is-active');
      }
      clampPopoverToViewport(clampTargetEl, { deferVertical: Boolean(popperEl) });
    }

    function applySkin(nextSkin) {
      var valid = SKIN_ORDER.indexOf(nextSkin) !== -1 ? nextSkin : 'lab';
      state.skin = valid;
      writeStorage(STORAGE_SKIN_KEY, valid);
      rootEl.setAttribute('data-ag-pt-skin', valid);
      popoverEl.setAttribute('data-ag-pt-skin', valid);
      btnSkin.setAttribute('data-ag-pt-skin', valid);
      btnSkin.textContent = getSkinLabel(valid);
      for (var sa = 0; sa < ancestors.length; sa++) {
        if (ancestors[sa].role === 'shell') {
          ancestors[sa].el.setAttribute('data-ag-pt-skin', valid);
        }
      }
    }

    function applyHeatmapMode(nextOn) {
      state.heatmapMode = Boolean(nextOn);
      writeStorage(STORAGE_HEATMAP_KEY, state.heatmapMode ? '1' : '0');
      rootEl.setAttribute('data-ag-pt-heatmap', state.heatmapMode ? '1' : '0');
      if (state.heatmapMode) {
        btnHeatmap.classList.add('is-active');
      } else {
        btnHeatmap.classList.remove('is-active');
      }
      btnHeatmap.setAttribute('aria-pressed', state.heatmapMode ? 'true' : 'false');
      refreshHeatmapVisuals();
      clampPopoverToViewport(clampTargetEl, { deferVertical: Boolean(popperEl) });
    }

    btnHeatmap.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      applyHeatmapMode(!state.heatmapMode);
    });

    btnSkin.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var curIdx = SKIN_ORDER.indexOf(state.skin);
      var nextSkin = SKIN_ORDER[(curIdx + 1) % SKIN_ORDER.length];
      applySkin(nextSkin);
    });

    btnCompact.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      switchScale('compact');
    });
    btnFull.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      switchScale('full');
    });
    btnPeriodic.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      switchView('periodic');
    });
    btnList.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      switchView('list');
    });

    // Protect rootEl from mid-click MutationObserver rebuilds and hover leaks while effort menu is open
    var rootHoverEvents = ['pointermove', 'pointerover', 'pointerout', 'mouseover', 'mouseout', 'mousemove'];
    for (var rh = 0; rh < rootHoverEvents.length; rh++) {
      rootEl.addEventListener(rootHoverEvents[rh], function (hev) {
        if (state.effortMenuOpen && hev && typeof hev.stopPropagation === 'function') {
          hev.stopPropagation();
        }
      });
    }
    var markPointerDown = function () {
      state.pointerDownInPlugin = true;
      if (state.pointerDownTimer) {
        clearTimeout(state.pointerDownTimer);
      }
      state.pointerDownTimer = setTimeout(function () {
        state.pointerDownInPlugin = false;
        state.pointerDownTimer = null;
      }, 400);
    };
    rootEl.addEventListener('pointerdown', markPointerDown);
    rootEl.addEventListener('mousedown', markPointerDown);

    // Insert non-destructively directly before the first native model row
    var insertParent = firstRowEl.parentNode || popoverEl;
    var listAnc = insertParent;
    var listDepth = 0;
    while (listAnc && listAnc !== popoverEl && listAnc.nodeType === 1 && listDepth < 5) {
      listAnc.setAttribute('data-ag-pt-list-parent', '1');
      listAnc.setAttribute('data-ag-pt-mode', viewMode);
      listAncestors.push(listAnc);
      listAnc = listAnc.parentElement;
      listDepth++;
    }
    insertParent.insertBefore(rootEl, firstRowEl);

    clampPopoverToViewport(clampTargetEl);
  }

  function startRuntime() {
    if (!doc) return function noop() {};

    // Ensure idempotent cleanup if hot-reloaded or re-executed
    if (typeof g[GLOBAL_CLEANUP_KEY] === 'function') {
      try {
        g[GLOBAL_CLEANUP_KEY]();
      } catch (e) {}
    }

    var storedSkin = readStorage(STORAGE_SKIN_KEY, 'lab');
    var state = {
      viewMode: readStorage(STORAGE_VIEW_KEY, 'periodic') === 'list' ? 'list' : 'periodic',
      scaleMode: readStorage(STORAGE_SCALE_KEY, 'compact') === 'full' ? 'full' : 'compact',
      skin: SKIN_ORDER.indexOf(storedSkin) !== -1 ? storedSkin : 'lab',
      heatmapMode: readStorage(STORAGE_HEATMAP_KEY, '0') === '1',
      orchViz: readStorage(STORAGE_ORCH_VIZ_KEY, 'bond') === 'formula' ? 'formula' : 'bond',
      inspectorFace: 'front',
      recentDiscoveries: [],
      pendingQuantumJump: null,
      onToggleInspectorFace: null,
      onGlobalKeyCommand: null,
      onQuantumJump: null,
      onUsageUpdated: null,
      isRecipePinned: null,
      onTogglePinRecipe: null,
      directSwitchBusy: false,
      effortMenuOpen: false,
      effortPopoverEl: null,
      pointerDownInPlugin: false,
      pointerDownTimer: null
    };

    var clearPointerDown = function () {
      state.pointerDownInPlugin = false;
      if (state.pointerDownTimer) {
        clearTimeout(state.pointerDownTimer);
        state.pointerDownTimer = null;
      }
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerup', clearPointerDown, true);
      window.addEventListener('mouseup', clearPointerDown, true);
      window.addEventListener('pointercancel', clearPointerDown, true);
      window.addEventListener('blur', clearPointerDown);
    }

    var enhancedPopovers = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
    var popoverObservers = [];
    var innerRetryTimers = [];
    var scanRaf = null;
    var disposed = false;

    function isPluginNode(node) {
      if (!node || node.nodeType !== 1) return false;
      if (node.getAttribute && node.getAttribute('data-ag-plugin-ui') === '1') return true;
      if (node.classList && node.classList.contains('ag-pt-root')) return true;
      return Boolean(node.closest && node.closest('[data-ag-plugin-ui="1"]'));
    }

    function isPluginOnlyMutation(m) {
      if (!m) return true;
      if (isPluginNode(m.target)) return true;
      if (m.type === 'childList') {
        var added = m.addedNodes || [];
        var removed = m.removedNodes || [];
        if (added.length + removed.length === 0) return true;
        for (var a = 0; a < added.length; a++) {
          if (!isPluginNode(added[a])) return false;
        }
        for (var r = 0; r < removed.length; r++) {
          if (!isPluginNode(removed[r])) return false;
        }
        return true;
      }
      return false;
    }

    function attachPopoverObserver(popoverEl) {
      if (typeof MutationObserver !== 'function') return;
      if (popoverEl._agPtObserver) return;

      var innerScheduled = false;
      var innerObs = new MutationObserver(function (mutations) {
        if (disposed) return;
        var relevant = false;
        for (var i = 0; i < mutations.length; i++) {
          if (!isPluginOnlyMutation(mutations[i])) {
            relevant = true;
            break;
          }
        }
        if (!relevant || innerScheduled) return;
        innerScheduled = true;
        var retryTimer = null;
        var runInner = function () {
          innerScheduled = false;
          if (disposed || !popoverEl.isConnected) return;
          if (state.effortMenuOpen || state.directSwitchBusy || state.pointerDownInPlugin) {
            if (!retryTimer) {
              retryTimer = setTimeout(function () {
                retryTimer = null;
                runInner();
              }, 80);
              innerRetryTimers.push(retryTimer);
            }
            return;
          }
          var rows = classifyModelRows(getDirectCandidateRows(popoverEl));
          if (rows && rows.length >= 2) {
            enhancePopover(popoverEl, rows, state);
            try {
              innerObs.takeRecords();
            } catch (e) {}
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(runInner);
        } else {
          runInner();
        }
      });

      innerObs.observe(popoverEl, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-checked', 'aria-selected', 'data-state', 'data-selected']
      });
      popoverEl._agPtObserver = innerObs;
      popoverObservers.push({ el: popoverEl, obs: innerObs });
    }

    function hasActiveEnhancedHost() {
      if (!doc || !doc.querySelectorAll) return false;
      var hosts = doc.querySelectorAll('[data-ag-pt-host="1"]');
      for (var hi = 0; hi < hosts.length; hi++) {
        var h = hosts[hi];
        if (!h || !h.isConnected) continue;
        if (h.hidden) continue;
        if (h.getAttribute) {
          if (h.getAttribute('aria-hidden') === 'true') continue;
          if (h.getAttribute('data-state') === 'closed') continue;
        }
        if (h.closest && h.closest('[hidden], [aria-hidden="true"], [data-state="closed"]')) continue;
        if (typeof getComputedStyle === 'function') {
          try {
            if (getComputedStyle(h).display === 'none') continue;
          } catch (e) {}
        }
        return true;
      }
      return false;
    }

    function scanPopovers() {
      if (disposed || !doc) return;
      if (state.effortMenuOpen || hasActiveEnhancedHost()) return;
      var found = findModelSelectorPopovers(doc);
      for (var i = 0; i < found.length; i++) {
        var match = found[i];
        var pop = match.popover;
        var already = enhancedPopovers ? enhancedPopovers.has(pop) : pop.hasAttribute('data-ag-pt-host');
        if (!already) {
          if (enhancedPopovers) enhancedPopovers.add(pop);
          enhancePopover(pop, match.rows, state);
          attachPopoverObserver(pop);
        }
      }
    }

    function scheduleScan() {
      if (disposed || scanRaf) return;
      if (typeof requestAnimationFrame === 'function') {
        scanRaf = requestAnimationFrame(function () {
          scanRaf = null;
          scanPopovers();
        });
      } else {
        scanPopovers();
      }
    }

    var docObserver = null;
    if (typeof MutationObserver === 'function' && (doc.body || doc.documentElement)) {
      docObserver = new MutationObserver(function (mutations) {
        if (disposed) return;
        if (state.effortMenuOpen && state.effortPopoverEl && !state.effortPopoverEl.isConnected) {
          closeEffortContextMenu(state);
        }
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (isPluginOnlyMutation(m)) continue;
          if (m.addedNodes && m.addedNodes.length > 0) {
            scheduleScan();
            return;
          }
        }
      });
      docObserver.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
    }

    var onResize = function () {
      if (disposed || !doc || !doc.querySelectorAll) return;
      var targets = doc.querySelectorAll('[data-ag-pt-clamp-target="1"]');
      for (var i = 0; i < targets.length; i++) {
        clampPopoverToViewport(targets[i]);
      }
    };
    var onGlobalKeyDown = function (ke) {
      if (disposed || !ke || ke.ctrlKey || ke.altKey || ke.metaKey) return;
      if (state.effortMenuOpen || state.directSwitchBusy || state.viewMode !== 'periodic' || !hasActiveEnhancedHost()) {
        return;
      }
      var activeEl = doc && doc.activeElement;
      if (activeEl && activeEl.tagName) {
        var tag = String(activeEl.tagName).toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || activeEl.isContentEditable) return;
      }
      if (typeof state.onGlobalKeyCommand === 'function') {
        state.onGlobalKeyCommand(ke);
      } else if (ke.key === 'Tab' && typeof state.onToggleInspectorFace === 'function') {
        ke.preventDefault();
        ke.stopPropagation();
        state.onToggleInspectorFace();
      }
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', onResize);
      window.addEventListener('keydown', onGlobalKeyDown, true);
    }

    // Immediate initial scan in case popover is already open on hot reload
    scanPopovers();

    function cleanup() {
      if (disposed) return;
      disposed = true;

      if (scanRaf && typeof cancelAnimationFrame === 'function') {
        try {
          cancelAnimationFrame(scanRaf);
        } catch (e) {}
        scanRaf = null;
      }

      closeEffortContextMenu(state);
      cancelDirectSwitch(state);
      clearPointerDown();

      for (var rt = 0; rt < innerRetryTimers.length; rt++) {
        clearTimeout(innerRetryTimers[rt]);
      }
      innerRetryTimers = [];

      if (docObserver) {
        try {
          docObserver.disconnect();
        } catch (e2) {}
        docObserver = null;
      }

      for (var i = 0; i < popoverObservers.length; i++) {
        try {
          popoverObservers[i].obs.disconnect();
          delete popoverObservers[i].el._agPtObserver;
        } catch (e3) {}
      }
      popoverObservers = [];

      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('keydown', onGlobalKeyDown, true);
        window.removeEventListener('pointerup', clearPointerDown, true);
        window.removeEventListener('mouseup', clearPointerDown, true);
        window.removeEventListener('pointercancel', clearPointerDown, true);
        window.removeEventListener('blur', clearPointerDown);
      }
      state.onToggleInspectorFace = null;
      state.onGlobalKeyCommand = null;
      state.onQuantumJump = null;
      state.onUsageUpdated = null;
      state.isRecipePinned = null;
      state.onTogglePinRecipe = null;
      state.pendingQuantumJump = null;
      state.recentDiscoveries = [];

      if (doc && doc.querySelectorAll) {
        var roots = doc.querySelectorAll('.ag-pt-root[data-ag-plugin-ui="1"]');
        for (var r = 0; r < roots.length; r++) {
          if (roots[r].parentNode) roots[r].parentNode.removeChild(roots[r]);
        }

        var hosts = doc.querySelectorAll(
          '[data-ag-pt-host], [data-ag-pt-shell], [data-ag-pt-popper], [data-ag-pt-clamp-target], [data-ag-pt-list-parent]'
        );
        for (var h = 0; h < hosts.length; h++) {
          detachPopperSyncObserver(hosts[h]);
          if (hosts[h]._agPtClampRaf && typeof cancelAnimationFrame === 'function') {
            try {
              cancelAnimationFrame(hosts[h]._agPtClampRaf);
            } catch (eClamp) {}
            hosts[h]._agPtClampRaf = null;
          }
          if (hosts[h]._agPtClampTimer) {
            clearTimeout(hosts[h]._agPtClampTimer);
            hosts[h]._agPtClampTimer = null;
          }
          if (hosts[h]._agPtKbTimer) {
            clearTimeout(hosts[h]._agPtKbTimer);
            hosts[h]._agPtKbTimer = null;
          }
          if (hosts[h]._agPtProbeTimers) {
            for (var hpt = 0; hpt < hosts[h]._agPtProbeTimers.length; hpt++) {
              clearTimeout(hosts[h]._agPtProbeTimers[hpt]);
            }
            hosts[h]._agPtProbeTimers = null;
          }
          hosts[h].removeAttribute('data-ag-pt-host');
          hosts[h].removeAttribute('data-ag-pt-shell');
          hosts[h].removeAttribute('data-ag-pt-popper');
          hosts[h].removeAttribute('data-ag-pt-clamp-target');
          hosts[h].removeAttribute('data-ag-pt-list-parent');
          hosts[h].removeAttribute('data-ag-pt-mode');
          hosts[h].removeAttribute('data-ag-pt-scale');
          hosts[h].removeAttribute('data-ag-pt-skin');
          hosts[h].style.removeProperty('translate');
          hosts[h].style.removeProperty('--ag-pt-shift-x');
          hosts[h].style.removeProperty('--ag-pt-shift-y');
          hosts[h]._agPtShiftX = 0;
          hosts[h]._agPtShiftY = 0;
        }

        var rows = doc.querySelectorAll('[data-ag-pt-native-row]');
        for (var nr = 0; nr < rows.length; nr++) {
          rows[nr].removeAttribute('data-ag-pt-native-row');
          rows[nr].removeAttribute('data-ag-pt-proxy-active');
          rows[nr].style.removeProperty('--ag-pt-proxy-left');
          rows[nr].style.removeProperty('--ag-pt-proxy-top');
          rows[nr].style.removeProperty('--ag-pt-proxy-w');
          rows[nr].style.removeProperty('--ag-pt-proxy-h');
        }

        var headers = doc.querySelectorAll('[data-ag-pt-native-header]');
        for (var nh = 0; nh < headers.length; nh++) {
          headers[nh].removeAttribute('data-ag-pt-native-header');
        }

        var clickingNodes = doc.querySelectorAll('[data-ag-pt-clicking]');
        for (var cn = 0; cn < clickingNodes.length; cn++) {
          clickingNodes[cn].removeAttribute('data-ag-pt-clicking');
        }
      }

      if (g[GLOBAL_CLEANUP_KEY] === cleanup) {
        try {
          delete g[GLOBAL_CLEANUP_KEY];
        } catch (e4) {
          g[GLOBAL_CLEANUP_KEY] = null;
        }
      }
    }

    g[GLOBAL_CLEANUP_KEY] = cleanup;
    if (ctxArg && typeof ctxArg.onCleanup === 'function') {
      ctxArg.onCleanup(cleanup);
    }

    return cleanup;
  }

  // Expose pure/DOM test helpers when requested by automated tests
  if (g.__AG_PT_ENABLE_TEST_API__ === true) {
    g.__AG_PT_TEST_API__ = {
      PLUGIN_VERSION: PLUGIN_VERSION,
      ELEMENTS: ELEMENTS,
      ELEMENTS_BY_Z: ELEMENTS_BY_Z,
      CATEGORY_META: CATEGORY_META,
      getElectronShells: getElectronShells,
      getElectronConfig: getElectronConfig,
      getElementRuName: getElementRuName,
      getElementEmissionLines: getElementEmissionLines,
      getElementArchiveMeta: getElementArchiveMeta,
      wavelengthToRgb: wavelengthToRgb,
      parseKeyboardSummonQuery: parseKeyboardSummonQuery,
      findNextElementInDirection: findNextElementInDirection,
      makeRecipeId: makeRecipeId,
      buildDefaultRecipes: buildDefaultRecipes,
      loadEffectiveRecipes: loadEffectiveRecipes,
      togglePinRecipe: togglePinRecipe,
      formatRecipeChipText: formatRecipeChipText,
      isRecipeActive: isRecipeActive,
      getUsageModelKey: getUsageModelKey,
      readUsageStats: readUsageStats,
      recordModelUsage: recordModelUsage,
      resetUsageStats: resetUsageStats,
      computeHeatLevels: computeHeatLevels,
      computeUsageComposition: computeUsageComposition,
      syncElementalDex: syncElementalDex,
      getElementChronicle: getElementChronicle,
      isMendeleevEponym: isMendeleevEponym,
      formatAtomicMass: formatAtomicMass,
      formatTileEffort: formatTileEffort,
      normalizeEffortKey: normalizeEffortKey,
      formatEffortMenuLabel: formatEffortMenuLabel,
      formatEffortSubscript: formatEffortSubscript,
      extractEffortFromFragment: extractEffortFromFragment,
      extractOffloadModelsFromText: extractOffloadModelsFromText,
      extractOffloadFromReactFiber: extractOffloadFromReactFiber,
      getNonElementWatermarkText: getNonElementWatermarkText,
      parseModelRowText: parseModelRowText,
      matchElementFromName: matchElementFromName,
      findModelSelectorPopovers: findModelSelectorPopovers,
      findNativeSubmenu: findNativeSubmenu,
      findNativeEffortSubmenu: findNativeEffortSubmenu,
      enhancePopover: enhancePopover,
      activateNativeRow: activateNativeRow,
      startRuntime: startRuntime
    };
  }

  if (doc) {
    startRuntime();
  }
})(
  typeof ctx !== 'undefined' ? ctx : typeof boot !== 'undefined' ? boot : undefined,
  typeof boot !== 'undefined' ? boot : undefined
);
