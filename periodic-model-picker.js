/**
 * Antigravity Periodic Model Picker (v1.4.0)
 * Transforms Antigravity 2.0's native model selector popover into an interactive
 * 118-element Periodic Table model picker while keeping Orchestrator, Claude/GPT,
 * and native footer/submenu controls intact.
 *
 * Designed for chuanban-antigravity-theme-patch `user/custom.js` (also runs standalone
 * in preview.html and under Node test harnesses when __AG_PT_ENABLE_TEST_API__ is true).
 */
(function initPeriodicModelPicker(ctxArg, bootArg) {
  'use strict';

  var PLUGIN_VERSION = '1.4.0';
  var STORAGE_VIEW_KEY = 'ag_pt_view';
  var STORAGE_SCALE_KEY = 'ag_pt_scale';
  var GLOBAL_CLEANUP_KEY = '__ag_periodic_picker_cleanup';

  var g = typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {};
  var doc = typeof document !== 'undefined' ? document : null;

  // Complete 118-element IUPAC table with standard 18-column layout.
  // Rows 1-7: main table; Row 9: Lanthanides (cols 4-18); Row 10: Actinides (cols 4-18).
  // Rows 1-3, Cols 3-12 remain empty to form the Center Inspector Cavity.
  var RAW_ELEMENTS = [
    // Period 1
    [1, 'H', 'Hydrogen', '氢', '1.008', 'nonmetal', 1, 1],
    [2, 'He', 'Helium', '氦', '4.0026', 'noble-gas', 1, 18],
    // Period 2
    [3, 'Li', 'Lithium', '锂', '6.94', 'alkali-metal', 2, 1],
    [4, 'Be', 'Beryllium', '铍', '9.0122', 'alkaline-earth', 2, 2],
    [5, 'B', 'Boron', '硼', '10.81', 'metalloid', 2, 13],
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
    [16, 'S', 'Sulfur', '硫', '32.06', 'nonmetal', 3, 16],
    [17, 'Cl', 'Chlorine', '氯', '35.45', 'halogen', 3, 17],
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
  var ELEMENTS_BY_NAME = Object.create(null);
  var ELEMENTS_BY_ZH = Object.create(null);
  var ENGLISH_NAME_LIST = [];

  for (var i = 0; i < ELEMENTS.length; i++) {
    var elItem = ELEMENTS[i];
    ELEMENTS_BY_Z[elItem.z] = elItem;
    ELEMENTS_BY_NAME[elItem.en.toLowerCase()] = elItem;
    ELEMENTS_BY_ZH[elItem.zh] = elItem;
    ENGLISH_NAME_LIST.push(elItem.en.toLowerCase());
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
    /Gemini\s+[\d.]+\s*([氢氦锂铍硼碳氮氧氟氖钠镁铝硅磷硫氯氩钾钙钪钛钒铬锰铁钴镍铜锌镓锗砷硒溴氪铷锶钇锆铌钼锝钌铑钯银镉铟锡锑碲碘氙铯钡镧铈镨钕钷钐铕钆铽镝钬铒铥镱镥铪钽钨铼锇铱铂金汞铊铅铋钋砹氡钫镭锕钍镤铀镎钚镅锔锫锎锿镄钔锘铹])/i;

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
      badgeOrchestrator: '编排器',
      elementSub: function (el, catLabel) {
        return '第 ' + el.z + ' 号元素 · ' + el.zh + ' (' + el.en + ') · ' + catLabel + ' · ' + el.mass;
      },
      hintSubmenu: '左键切换模型 · 右键选择思考深度',
      hintActiveSubmenu: '当前使用 · 右键调整思考深度',
      hintDirect: '左键切换为此模型',
      hintActive: '当前正在使用此模型',
      hintLocked: '暂未在当前账户模型列表中开放',
      hintNonElement: '非元素周期表系列模型',
      effortMenuTitle: '思考深度',
      effortLoading: '正在读取思考深度…',
      effortEmpty: '此模型暂不支持调整思考深度',
      effortDirectBtn: '切换为此模型',
      lanthanideLabel: '镧系',
      actinideLabel: '锕系',
      placeholder57: '57–71',
      placeholder89: '89–103',
      noElementSelected: '悬停任意元素查看详情'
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
      badgeOrchestrator: 'Orchestrator',
      elementSub: function (el, catLabel) {
        return 'Element #' + el.z + ' · ' + el.en + ' · ' + catLabel + ' · ' + el.mass;
      },
      hintSubmenu: 'Left-click to select · Right-click for effort',
      hintActiveSubmenu: 'Active · Right-click to change effort',
      hintDirect: 'Left-click to select',
      hintActive: 'Currently selected model',
      hintLocked: 'Not unlocked in your current model list',
      hintNonElement: 'Non-element model series',
      effortMenuTitle: 'Reasoning Effort',
      effortLoading: 'Loading effort levels…',
      effortEmpty: 'No effort options available',
      effortDirectBtn: 'Select this model',
      lanthanideLabel: 'La–Lu',
      actinideLabel: 'Ac–Lr',
      placeholder57: '57–71',
      placeholder89: '89–103',
      noElementSelected: 'Hover any element to inspect'
    }
  };

  function formatTileEffort(effort, lang) {
    var key = normalizeText(effort).toLowerCase().replace(/\s+/g, ' ');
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
    var t = normalizeText(text);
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
      aria.indexOf('info') !== -1 ||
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

  function inspectNativeRow(rowEl, parsed, triggerTextNorm) {
    var svgs = rowEl.querySelectorAll ? Array.prototype.slice.call(rowEl.querySelectorAll('svg')) : [];
    var brandSvg = null;
    var hasCheckSvg = false;
    var hasChevronSvg = false;

    for (var i = 0; i < svgs.length; i++) {
      var kind = detectSvgKind(svgs[i]);
      if (kind === 'check') {
        hasCheckSvg = true;
      } else if (kind === 'chevron') {
        hasChevronSvg = true;
      } else if (kind === 'brand' && !brandSvg && isLeadingBrandSvg(rowEl, svgs[i])) {
        brandSvg = svgs[i];
      }
    }

    var isCheckedAttr =
      rowEl.getAttribute('aria-checked') === 'true' ||
      rowEl.getAttribute('aria-selected') === 'true' ||
      rowEl.getAttribute('data-state') === 'checked' ||
      rowEl.getAttribute('data-selected') === 'true';

    var textHasCheck = /[✓✔]/.test(rowEl.textContent || '');
    var matchesTrigger =
      Boolean(triggerTextNorm) &&
      normalizeText(parsed.cleanName).toLowerCase() === normalizeText(triggerTextNorm).toLowerCase();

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
    if (!trigger) return '';
    return normalizeText(trigger.textContent || '');
  }

  function findNativeHeader(popoverEl, firstRowEl) {
    if (!popoverEl || !popoverEl.querySelectorAll) return null;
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
      button: 0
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

  function findNativeEffortSubmenu(popoverEl) {
    if (!doc || !doc.querySelectorAll) return null;
    var selectors =
      '[role="menu"], [role="listbox"], [data-slot="dropdown-menu-sub-content"], [data-radix-menu-content], .agy-overlay';
    var menus = doc.querySelectorAll(selectors);
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (!m || m === popoverEl) continue;
      if (popoverEl && m.contains && m.contains(popoverEl)) continue;
      if (m.closest && m.closest('[data-ag-plugin-ui="1"]')) continue;
      if (m.hidden || m.getAttribute('aria-hidden') === 'true' || m.getAttribute('data-state') === 'closed') continue;
      if (m.closest && m.closest('[hidden], [aria-hidden="true"], [data-state="closed"]')) continue;
      if (typeof getComputedStyle === 'function') {
        try {
          if (getComputedStyle(m).display === 'none') continue;
        } catch (e) {}
      }

      var rawItems = m.querySelectorAll
        ? Array.prototype.slice.call(m.querySelectorAll('button, [role="menuitem"], [role="menuitemradio"], [role="option"]'))
        : [];
      var effortItems = [];
      var modelFamilyHits = 0;

      for (var j = 0; j < rawItems.length; j++) {
        var itemEl = rawItems[j];
        var label = extractSpacedText(itemEl);
        if (!label) continue;
        if (KNOWN_FAMILY_REGEX.test(label)) modelFamilyHits++;
        if (EFFORT_ITEM_PREFIX_RE.test(label)) {
          var isChecked =
            itemEl.getAttribute('aria-checked') === 'true' ||
            itemEl.getAttribute('aria-selected') === 'true' ||
            itemEl.getAttribute('data-state') === 'checked' ||
            /[✓✔]/.test(itemEl.textContent || '') ||
            Boolean(itemEl.querySelector && itemEl.querySelector('.lucide-check, [data-testid*="check"]'));
          effortItems.push({
            el: itemEl,
            label: normalizeText(label.replace(/[✓✔]/g, '')),
            isChecked: isChecked
          });
        }
      }

      if (effortItems.length >= 2 && modelFamilyHits < 2) {
        return { menuEl: m, items: effortItems };
      }
    }
    return null;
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

  function closeEffortContextMenu(state) {
    for (var i = 0; i < activeEffortTimers.length; i++) {
      clearTimeout(activeEffortTimers[i]);
    }
    activeEffortTimers = [];

    if (activeEffortDismissCleanup) {
      try {
        activeEffortDismissCleanup();
      } catch (e) {}
      activeEffortDismissCleanup = null;
    }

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

  function openEffortContextMenu(ev, modelEntry, triggerEl, popoverEl, rootEl, lang, state) {
    if (!doc || !rootEl || !modelEntry || !popoverEl) return;

    closeEffortContextMenu(state);
    dismissChuanbanContextMenu();
    activeEffortTimers.push(setTimeout(dismissChuanbanContextMenu, 0));

    var t = I18N[lang] || I18N.en;
    state.effortMenuOpen = true;
    state.effortPopoverEl = popoverEl;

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
    headerEl.appendChild(createEl('span', 'ag-pt-effort-model', modelEntry.parsed.cleanName));
    headerEl.appendChild(createEl('span', 'ag-pt-effort-sub', t.effortMenuTitle));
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

    function selectHarvestedEffort(item) {
      if (item.el && item.el.isConnected) {
        var itemRect = typeof item.el.getBoundingClientRect === 'function' ? item.el.getBoundingClientRect() : null;
        clickNativeElementExactlyOnce(item.el, itemRect);
        closeEffortContextMenu(state);
        return;
      }
      // Hide menu immediately for responsive feedback while auto-reopening native submenu
      menuEl.style.setProperty('display', 'none');
      // Auto-reopen fallback if Radix closed the native submenu in the meantime
      triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);
      var picked = false;
      function tryPickReopened() {
        if (picked) return true;
        var sub = findNativeEffortSubmenu(popoverEl);
        if (!sub) return false;
        for (var k = 0; k < sub.items.length; k++) {
          if (sub.items[k].label === item.label) {
            picked = true;
            var rRect =
              typeof sub.items[k].el.getBoundingClientRect === 'function'
                ? sub.items[k].el.getBoundingClientRect()
                : null;
            clickNativeElementExactlyOnce(sub.items[k].el, rRect);
            closeEffortContextMenu(state);
            return true;
          }
        }
        return false;
      }
      if (tryPickReopened()) return;
      var retries = [20, 60, 120, 200];
      for (var r = 0; r < retries.length; r++) {
        (function (delay) {
          activeEffortTimers.push(
            setTimeout(function () {
              if (picked) return;
              if (delay === 120) {
                triggerNativeSubmenuKeyboardFallback(modelEntry.el);
              }
              tryPickReopened();
            }, delay)
          );
        })(retries[r]);
      }
      activeEffortTimers.push(
        setTimeout(function () {
          if (picked) return;
          closeEffortContextMenu(state);
          activateNativeRow(modelEntry.el, triggerEl, popoverEl, false);
        }, 260)
      );
    }

    function renderEffortOptions(sub) {
      if (!activeEffortMenu || activeEffortMenu !== menuEl) return;
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

      if (!sub || !sub.items || sub.items.length === 0) {
        listEl.appendChild(createEl('div', 'ag-pt-effort-empty', t.effortEmpty));
        var fallbackBtn = createEl('button', 'ag-pt-effort-item', t.effortDirectBtn);
        fallbackBtn.type = 'button';
        fallbackBtn.addEventListener('mousedown', function (mev) {
          mev.preventDefault();
        });
        fallbackBtn.addEventListener('click', function (cev) {
          cev.preventDefault();
          cev.stopPropagation();
          closeEffortContextMenu(state);
          activateNativeRow(modelEntry.el, triggerEl, popoverEl, false);
        });
        listEl.appendChild(fallbackBtn);
        scheduleReposition();
        return;
      }

      // Visually hide & make click-through the entire native submenu portal (menu + shell + popper)
      // without display:none so React keeps items mounted while never blocking our flipped menu
      hideNativeSubmenuTree(sub.menuEl, popoverEl);

      for (var i = 0; i < sub.items.length; i++) {
        (function (boundItem) {
          var optBtn = createEl('button', 'ag-pt-effort-item' + (boundItem.isChecked ? ' is-active' : ''));
          optBtn.type = 'button';
          optBtn.setAttribute('data-ag-pt-effort-label', boundItem.label);
          optBtn.appendChild(createEl('span', 'ag-pt-effort-item-label', boundItem.label));
          if (boundItem.isChecked) {
            optBtn.appendChild(createEl('span', 'ag-pt-effort-check', '✓'));
          }
          optBtn.addEventListener('mousedown', function (mev) {
            mev.preventDefault();
          });
          optBtn.addEventListener('click', function (cev) {
            cev.preventDefault();
            cev.stopPropagation();
            selectHarvestedEffort(boundItem);
          });
          listEl.appendChild(optBtn);
        })(sub.items[i]);
      }

      scheduleReposition();
    }

    // Trigger Antigravity's native hover submenu (without clicking)
    triggerNativeSubmenuOpen(modelEntry.el, triggerEl, popoverEl);

    var resolved = false;
    function tryHarvest(isFinal) {
      if (resolved || activeEffortMenu !== menuEl) return;
      var sub = findNativeEffortSubmenu(popoverEl);
      if (sub && sub.items.length > 0) {
        resolved = true;
        renderEffortOptions(sub);
      } else if (isFinal) {
        resolved = true;
        renderEffortOptions(null);
      }
    }

    tryHarvest(false);
    if (!resolved) {
      var schedule = [16, 40, 80, 140, 220, 320];
      for (var si = 0; si < schedule.length; si++) {
        (function (ms, idx) {
          activeEffortTimers.push(
            setTimeout(function () {
              if (resolved || activeEffortMenu !== menuEl) return;
              if (ms === 140) {
                triggerNativeSubmenuKeyboardFallback(modelEntry.el);
              }
              tryHarvest(idx === schedule.length - 1);
            }, ms)
          );
        })(schedule[si], si);
      }
    }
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
    var shellCount = 0;

    while (cur && cur.nodeType === 1 && depth < 4) {
      if (cur === doc.body || cur === doc.documentElement) break;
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

      // Rule A: Never walk above a position:fixed element or Radix popper wrapper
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

      if (shellCount < 2) {
        result.push({ el: cur, role: 'shell' });
        shellCount++;
      }

      cur = cur.parentElement;
      depth++;
    }

    return result;
  }

  function clampPopoverToViewport(clampTargetEl) {
    if (!clampTargetEl || typeof window === 'undefined') return;
    if (clampTargetEl.getAttribute('data-ag-pt-mode') !== 'periodic') {
      clampTargetEl.style.removeProperty('--ag-pt-shift-x');
      clampTargetEl.style.removeProperty('--ag-pt-shift-y');
      return;
    }
    var runClamp = function () {
      if (!clampTargetEl || !clampTargetEl.isConnected) return;
      if (typeof clampTargetEl.getBoundingClientRect !== 'function') return;
      clampTargetEl.style.setProperty('--ag-pt-shift-x', '0px');
      clampTargetEl.style.setProperty('--ag-pt-shift-y', '0px');

      var rect = clampTargetEl.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 800;
      var margin = 14;
      var dx = 0;
      var dy = 0;

      if (rect.right > vw - margin) {
        dx = vw - margin - rect.right;
      }
      if (rect.left + dx < margin) {
        dx = margin - rect.left;
      }
      if (rect.bottom > vh - margin) {
        dy = vh - margin - rect.bottom;
      }
      if (rect.top + dy < margin) {
        dy = margin - rect.top;
      }

      clampTargetEl.style.setProperty('--ag-pt-shift-x', Math.round(dx) + 'px');
      clampTargetEl.style.setProperty('--ag-pt-shift-y', Math.round(dy) + 'px');
    };

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(runClamp);
    } else {
      runClamp();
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
      return inspectNativeRow(item.el, item.parsed, triggerText);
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
    var scaleMode = state.scaleMode === 'compact' ? 'compact' : 'full';

    // Mark native nodes non-destructively (never remove or reparent React nodes)
    popoverEl.setAttribute('data-ag-pt-host', '1');
    popoverEl.setAttribute('data-ag-pt-mode', viewMode);
    popoverEl.setAttribute('data-ag-pt-scale', scaleMode);
    // Always clamp popoverEl itself (never an outer portal/shell ancestor)
    popoverEl.setAttribute('data-ag-pt-clamp-target', '1');

    var ancestors = collectShellAncestors(popoverEl);
    for (var aIdx = 0; aIdx < ancestors.length; aIdx++) {
      var anc = ancestors[aIdx];
      anc.el.removeAttribute('data-ag-pt-clamp-target');
      anc.el.style.removeProperty('--ag-pt-shift-x');
      anc.el.style.removeProperty('--ag-pt-shift-y');
      if (anc.role === 'popper') {
        anc.el.setAttribute('data-ag-pt-popper', '1');
        anc.el.setAttribute('data-ag-pt-mode', viewMode);
      } else {
        anc.el.setAttribute('data-ag-pt-shell', '1');
        anc.el.setAttribute('data-ag-pt-mode', viewMode);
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

    // Remove previous plugin UI inside this popover before building fresh DOM
    var existingRoots = popoverEl.querySelectorAll('.ag-pt-root[data-ag-plugin-ui="1"]');
    for (var ex = 0; ex < existingRoots.length; ex++) {
      if (existingRoots[ex].parentNode) {
        existingRoots[ex].parentNode.removeChild(existingRoots[ex]);
      }
    }

    var rootEl = createEl('div', 'ag-pt-root');
    rootEl.setAttribute('data-ag-plugin-ui', '1');
    rootEl.setAttribute('data-ag-no-i18n', '1');
    rootEl.setAttribute('data-ag-pt-lang', lang);

    // 1. Header Bar
    var headerEl = createEl('div', 'ag-pt-header');
    var titleWrap = createEl('div', 'ag-pt-title-wrap');
    var atomIcon = createEl('span', 'ag-pt-atom-icon', '⚛');
    atomIcon.setAttribute('aria-hidden', 'true');
    var titleEl = createEl('span', 'ag-pt-title', t.title);
    var counterEl = createEl('span', 'ag-pt-counter', unlockedCount + '/118 ' + t.unlockedSuffix);
    titleWrap.appendChild(atomIcon);
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(counterEl);

    var controlsEl = createEl('div', 'ag-pt-controls');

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

    controlsEl.appendChild(scaleGroup);
    controlsEl.appendChild(viewGroup);
    headerEl.appendChild(titleWrap);
    headerEl.appendChild(controlsEl);
    rootEl.appendChild(headerEl);

    // 2. Body (Periodic Grid + Dock)
    var bodyEl = createEl('div', 'ag-pt-body');
    var gridEl = createEl('div', 'ag-pt-grid');
    gridEl.setAttribute('data-ag-pt-scale', scaleMode);

    // Center Inspector Cavity (cols 3..12, rows 1..3)
    var inspectorEl = createEl('div', 'ag-pt-inspector');
    gridEl.appendChild(inspectorEl);

    function renderInspector(target) {
      while (inspectorEl.firstChild) inspectorEl.removeChild(inspectorEl.firstChild);

      if (!target) {
        var emptyEl = createEl('div', 'ag-pt-insp-empty', t.noElementSelected);
        inspectorEl.appendChild(emptyEl);
        return;
      }

      var elMeta = target.elMeta || (target.modelEntry && target.modelEntry.parsed.element) || null;
      var modelEntry = target.modelEntry || null;

      // Left Specimen Card
      var specimen = createEl('div', 'ag-pt-insp-specimen');
      if (elMeta) {
        specimen.setAttribute('data-ag-pt-cat', elMeta.cat);
        if (modelEntry) specimen.classList.add('is-unlocked');
        specimen.appendChild(createEl('span', 'ag-pt-insp-z', elMeta.z));
        specimen.appendChild(createEl('span', 'ag-pt-insp-sym', elMeta.sym));
        specimen.appendChild(createEl('span', 'ag-pt-insp-name', lang === 'zh' ? elMeta.zh : elMeta.en));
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

      // Right Metadata Column
      var infoCol = createEl('div', 'ag-pt-insp-info');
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
        if (modelEntry.isActive) {
          topRow.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--active', t.badgeActive));
        } else {
          topRow.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--unlocked', t.badgeUnlocked));
        }
      } else if (elMeta) {
        topRow.appendChild(
          createEl('span', 'ag-pt-insp-model', lang === 'zh' ? elMeta.zh + ' (' + elMeta.en + ')' : elMeta.en)
        );
        topRow.appendChild(createEl('span', 'ag-pt-badge ag-pt-badge--locked', t.badgeLocked));
      }

      var subLine = createEl('div', 'ag-pt-insp-sub');
      if (elMeta) {
        var catInfo = CATEGORY_META[elMeta.cat] || { zh: elMeta.cat, en: elMeta.cat };
        subLine.textContent = t.elementSub(elMeta, lang === 'zh' ? catInfo.zh : catInfo.en);
      } else {
        subLine.textContent = t.hintNonElement;
      }

      var hintLine = createEl('div', 'ag-pt-insp-hint');
      if (modelEntry) {
        if (modelEntry.isActive && modelEntry.hasSubmenu) {
          hintLine.textContent = t.hintActiveSubmenu;
        } else if (modelEntry.hasSubmenu) {
          hintLine.textContent = t.hintSubmenu;
        } else if (modelEntry.isActive) {
          hintLine.textContent = t.hintActive;
        } else {
          hintLine.textContent = t.hintDirect;
        }
      } else {
        hintLine.textContent = t.hintLocked;
      }

      infoCol.appendChild(topRow);
      infoCol.appendChild(subLine);
      infoCol.appendChild(hintLine);

      inspectorEl.appendChild(specimen);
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

    // Render Periodic Table Tiles
    var maxRow = computeEffectiveMaxRow(scaleMode, elementMap);
    gridEl.setAttribute('data-ag-pt-max-row', String(maxRow));

    if (maxRow >= 9) {
      var ph57 = createEl('div', 'ag-pt-placeholder', t.placeholder57);
      ph57.style.gridRow = '6';
      ph57.style.gridColumn = '3';
      ph57.setAttribute('data-ag-pt-cat', 'lanthanide');
      gridEl.appendChild(ph57);

      var ph89 = createEl('div', 'ag-pt-placeholder', t.placeholder89);
      ph89.style.gridRow = '7';
      ph89.style.gridColumn = '3';
      ph89.setAttribute('data-ag-pt-cat', 'actinide');
      gridEl.appendChild(ph89);

      var laLabel = createEl('div', 'ag-pt-series-label', t.lanthanideLabel);
      laLabel.style.gridRow = '9';
      laLabel.style.gridColumn = '1 / 4';
      gridEl.appendChild(laLabel);

      var acLabel = createEl('div', 'ag-pt-series-label', t.actinideLabel);
      acLabel.style.gridRow = '10';
      acLabel.style.gridColumn = '1 / 4';
      gridEl.appendChild(acLabel);
    }

    for (var eIdx = 0; eIdx < ELEMENTS.length; eIdx++) {
      var elem = ELEMENTS[eIdx];
      if (elem.row > maxRow) continue;

      var entry = elementMap[elem.z] || null;
      var orchEntry = orchestratorByZ[elem.z] || null;
      var cellBtn = createEl('button', 'ag-pt-cell');
      cellBtn.type = 'button';
      cellBtn.style.gridRow = String(elem.row);
      cellBtn.style.gridColumn = String(elem.col);
      cellBtn.setAttribute('data-ag-pt-z', String(elem.z));
      cellBtn.setAttribute('data-ag-pt-sym', elem.sym);
      cellBtn.setAttribute('data-ag-pt-cat', elem.cat);

      if (entry) {
        cellBtn.classList.add('ag-pt-cell--unlocked');
        cellBtn.setAttribute('data-ag-pt-unlocked', '1');
        if (entry.isActive) {
          cellBtn.classList.add('ag-pt-cell--active');
        }
        cellBtn.setAttribute('title', entry.parsed.cleanName);
      } else {
        cellBtn.classList.add('ag-pt-cell--locked');
        cellBtn.setAttribute('data-ag-pt-unlocked', '0');
        cellBtn.setAttribute('title', elem.z + ' ' + elem.sym + ' · ' + (lang === 'zh' ? elem.zh : elem.en));
      }

      // Top row inside tile: atomic number + effort/check indicator
      var cellTop = createEl('div', 'ag-pt-cell-top');
      cellTop.appendChild(createEl('span', 'ag-pt-cell-z', elem.z));
      if (entry) {
        if (entry.isActive) {
          cellTop.appendChild(createEl('span', 'ag-pt-cell-check', '✓'));
        } else if (entry.parsed.effort) {
          cellTop.appendChild(createEl('span', 'ag-pt-cell-effort', formatTileEffort(entry.parsed.effort, lang)));
        } else if (entry.parsed.isNew) {
          cellTop.appendChild(createEl('span', 'ag-pt-cell-newdot'));
        }
      } else if (orchEntry) {
        cellTop.appendChild(createEl('span', 'ag-pt-cell-orchdot'));
      }

      var symEl = createEl('span', 'ag-pt-cell-sym', elem.sym);
      var subEl = createEl('span', 'ag-pt-cell-name', lang === 'zh' ? elem.zh : elem.en);

      cellBtn.appendChild(cellTop);
      cellBtn.appendChild(symEl);
      cellBtn.appendChild(subEl);

      (function (boundElem, boundEntry, boundBtn) {
        var showHover = function () {
          if (state.effortMenuOpen) return;
          renderInspector({ elMeta: boundElem, modelEntry: boundEntry });
        };
        boundBtn.addEventListener('mouseenter', showHover);
        boundBtn.addEventListener('focus', showHover);
        if (boundEntry) {
          boundBtn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            closeEffortContextMenu(state);
            activateNativeRow(boundEntry.el, boundBtn, popoverEl, false);
          });
          boundBtn.addEventListener('contextmenu', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            renderInspector({ elMeta: boundElem, modelEntry: boundEntry });
            openEffortContextMenu(ev, boundEntry, boundBtn, popoverEl, rootEl, lang, state);
          });
        }
      })(elem, entry, cellBtn);

      gridEl.appendChild(cellBtn);
    }

    bodyEl.appendChild(gridEl);

    // 3. Orchestrator & Other Models Dock
    if (dockModels.length > 0) {
      var dockEl = createEl('div', 'ag-pt-dock');
      dockEl.appendChild(createEl('div', 'ag-pt-dock-label', t.dockTitle));

      var dockRow = createEl('div', 'ag-pt-dock-list');
      for (var dIdx = 0; dIdx < dockModels.length; dIdx++) {
        var dEntry = dockModels[dIdx];
        var chip = createEl('button', 'ag-pt-dock-chip');
        chip.type = 'button';
        chip.setAttribute('data-ag-pt-dock-idx', String(dIdx));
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
          chip.appendChild(createEl('span', 'ag-pt-dock-status', '›'));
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
      bodyEl.appendChild(dockEl);
    }

    rootEl.appendChild(bodyEl);

    // Wire Header Segmented Toggles
    function switchView(nextMode) {
      closeEffortContextMenu(state);
      state.viewMode = nextMode;
      writeStorage(STORAGE_VIEW_KEY, nextMode);
      enhancePopover(popoverEl, classifiedRows, state);
    }

    function switchScale(nextScale) {
      closeEffortContextMenu(state);
      state.scaleMode = nextScale;
      writeStorage(STORAGE_SCALE_KEY, nextScale);
      enhancePopover(popoverEl, classifiedRows, state);
    }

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
      listAnc = listAnc.parentElement;
      listDepth++;
    }
    insertParent.insertBefore(rootEl, firstRowEl);

    clampPopoverToViewport(popoverEl);
  }

  function startRuntime() {
    if (!doc) return function noop() {};

    // Ensure idempotent cleanup if hot-reloaded or re-executed
    if (typeof g[GLOBAL_CLEANUP_KEY] === 'function') {
      try {
        g[GLOBAL_CLEANUP_KEY]();
      } catch (e) {}
    }

    var state = {
      viewMode: readStorage(STORAGE_VIEW_KEY, 'periodic') === 'list' ? 'list' : 'periodic',
      scaleMode: readStorage(STORAGE_SCALE_KEY, 'full') === 'compact' ? 'compact' : 'full',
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
          if (state.effortMenuOpen || state.pointerDownInPlugin) {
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

    function scanPopovers() {
      if (disposed || !doc) return;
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
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', onResize);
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
        window.removeEventListener('pointerup', clearPointerDown, true);
        window.removeEventListener('mouseup', clearPointerDown, true);
        window.removeEventListener('pointercancel', clearPointerDown, true);
        window.removeEventListener('blur', clearPointerDown);
      }

      if (doc && doc.querySelectorAll) {
        var roots = doc.querySelectorAll('.ag-pt-root[data-ag-plugin-ui="1"]');
        for (var r = 0; r < roots.length; r++) {
          if (roots[r].parentNode) roots[r].parentNode.removeChild(roots[r]);
        }

        var hosts = doc.querySelectorAll(
          '[data-ag-pt-host], [data-ag-pt-shell], [data-ag-pt-popper], [data-ag-pt-clamp-target], [data-ag-pt-list-parent]'
        );
        for (var h = 0; h < hosts.length; h++) {
          hosts[h].removeAttribute('data-ag-pt-host');
          hosts[h].removeAttribute('data-ag-pt-shell');
          hosts[h].removeAttribute('data-ag-pt-popper');
          hosts[h].removeAttribute('data-ag-pt-clamp-target');
          hosts[h].removeAttribute('data-ag-pt-list-parent');
          hosts[h].removeAttribute('data-ag-pt-mode');
          hosts[h].removeAttribute('data-ag-pt-scale');
          hosts[h].style.removeProperty('--ag-pt-shift-x');
          hosts[h].style.removeProperty('--ag-pt-shift-y');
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
      formatTileEffort: formatTileEffort,
      parseModelRowText: parseModelRowText,
      matchElementFromName: matchElementFromName,
      findModelSelectorPopovers: findModelSelectorPopovers,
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
